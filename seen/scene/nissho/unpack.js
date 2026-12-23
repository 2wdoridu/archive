// people.pack·animals.pack 을 풀어 *.json 이 가리키는 배치로 되돌린다(담는 쪽은 build/pack.mjs).
// 면은 "앞 삼각형들의 어느 변에 붙는가 + 나머지 한 점"으로, 점은 그 변 맞은편으로 미루어 본 값과의 차이로 적혀 있다.
export const MTF = 48;
export function walk(ni, nv, edge, vert, far, emit) {   // 면을 되살리며 점마다 미루어 볼 세 점(a+b-c)을 함께 구한다
  const nt = ni / 3, F = new Int32Array(48), R = new Int32Array(MTF).fill(-1), pa = new Int32Array(nv).fill(-1), pb = new Int32Array(nv), pc = new Int32Array(nv); let fh = 0, next = 0, vi = 0, xi = 0;
  const get = () => { const c = vert[vi++]; let v, k; if (c === 0) { v = next++; k = MTF - 1; } else if (c <= MTF) { k = c - 1; v = R[k]; } else { v = next - 1 - far[xi++]; k = MTF - 1; } for (; k > 0; k--) R[k] = R[k - 1]; R[0] = v; return v; };
  const push = (a, b, c) => { const o = fh * 3; F[o] = a; F[o + 1] = b; F[o + 2] = c; fh = (fh + 1) & 15; };
  for (let t = 0; t < nt; t++) { const e = edge[t]; let a, b, c;
    if (e < 16) { const o = ((fh - 1 - e) & 15) * 3; a = F[o]; b = F[o + 1]; const d = F[o + 2], n = next; c = get(); if (c === n && next > n) { pa[c] = a; pb[c] = b; pc[c] = d; } }
    else { a = get(); b = get(); c = get(); }
    emit(t * 3, a, b, c); push(b, a, c); push(a, c, b); push(c, b, a); }   // 마지막에 넣은 변부터 찾는다
  return [pa, pb, pc]; }
export function guess(pa, pb, pc, a, K, i, c, flat) { const p = pa[i]; return p < 0 ? (i ? a[(i - 1) * K + c] : 0) : flat ? (a[p * K + c] + a[pb[i] * K + c]) >> 1 : a[p * K + c] + a[pb[i] * K + c] - a[pc[i] * K + c]; }
export function unpack(src, meta) {
  let size = 0; const all = Object.values(meta).flatMap(w => w.parts); for (const p of all) size = Math.max(size, p.idx + p.ni * (p.wide ? 4 : 2), p.sw === undefined ? 0 : p.sw + p.nv * 4, p.tan === undefined ? 0 : p.tan + p.nv * 4);
  const ab = new ArrayBuffer(Math.ceil(size / 4) * 4); let at = 0; const take = n => src.subarray(at, at += n), u32 = () => { const b = take(4); return b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24; };
  for (const p of all) { const nvert = u32(), nfar = u32(), edge = take(p.ni / 3), vert = take(nvert), fb = take(nfar * 3), far = new Int32Array(nfar); for (let i = 0; i < nfar; i++) far[i] = fb[i] | fb[i + nfar] << 8 | fb[i + 2 * nfar] << 16;
    const I = p.wide ? new Uint32Array(ab, p.idx, p.ni) : new Uint16Array(ab, p.idx, p.ni), G = walk(p.ni, p.nv, edge, vert, far, (o, a, b, c) => { I[o] = a; I[o + 1] = b; I[o + 2] = c; }), [pa, pb, pc] = G;
    const dec = (a, two, flat) => { const n = p.nv, lo = take(n * 4), hi = two ? take(n * 4) : null; for (let c = 0; c < 4; c++) for (let i = 0, k = c * n; i < n; i++, k++) { const z = hi ? lo[k] | hi[k] << 8 : lo[k], q = pa[i]; a[i * 4 + c] = ((z >>> 1) ^ -(z & 1)) + (q < 0 ? (i ? a[(i - 1) * 4 + c] : 0) : flat ? (a[q * 4 + c] + a[pb[i] * 4 + c]) >> 1 : a[q * 4 + c] + a[pb[i] * 4 + c] - a[pc[i] * 4 + c]); } };
    dec(new Uint16Array(ab, p.pos, p.nv * 4), true, false); dec(new Int8Array(ab, p.nor, p.nv * 4), false, true); dec(new Uint8Array(ab, p.col, p.nv * 4), false, true); if (p.tan !== undefined) dec(new Int8Array(ab, p.tan, p.nv * 4), false, true); if (p.si !== undefined) { dec(new Uint8Array(ab, p.si, p.nv * 4), false, true); dec(new Uint8Array(ab, p.sw, p.nv * 4), false, true); } }
  return ab;
}

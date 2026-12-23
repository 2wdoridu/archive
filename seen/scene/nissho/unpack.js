// people.pack 을 people.bin 과 같은 배치로 되돌린다
export function unpack(src, meta) {
  let size = 0; for (const w of Object.values(meta)) for (const p of w.parts) size = Math.max(size, p.idx + p.ni * (p.wide ? 4 : 2), p.sw === undefined ? 0 : p.sw + p.nv * 4, p.tan === undefined ? 0 : p.tan + p.nv * 4);
  const ab = new ArrayBuffer(Math.ceil(size / 4) * 4); let at = 0;
  const dec = (a, stride, bytes) => { const n = a.length; let k = at;
    for (let c = 0; c < stride; c++) { let p = 0; for (let i = c; i < n; i += stride, k++) { let z = src[k]; if (bytes > 1) z |= src[k + n] << 8; if (bytes > 2) z |= src[k + 2 * n] << 16 | src[k + 3 * n] << 24; p = (p + ((z >>> 1) ^ -(z & 1))) | 0; a[i] = p; } }
    at += n * bytes; };
  for (const w of Object.values(meta)) for (const p of w.parts) { dec(new Uint16Array(ab, p.pos, p.nv * 4), 4, 2); dec(new Uint8Array(ab, p.nor, p.nv * 4), 4, 1); dec(new Uint8Array(ab, p.col, p.nv * 4), 4, 1); dec(p.wide ? new Uint32Array(ab, p.idx, p.ni) : new Uint16Array(ab, p.idx, p.ni), 3, p.wide ? 4 : 2); if (p.tan !== undefined) dec(new Uint8Array(ab, p.tan, p.nv * 4), 4, 1); if (p.si !== undefined) { dec(new Uint8Array(ab, p.si, p.nv * 4), 4, 1); dec(new Uint8Array(ab, p.sw, p.nv * 4), 4, 1); } }
  return ab;
}

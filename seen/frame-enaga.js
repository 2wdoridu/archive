// 닛쇼 고개 카드 테두리. 타로카드처럼 좌우 대칭인 틀에, 아르누보(무하) 식 굵은 윤곽선과 마가목 덩굴이 네 변을 끊기지 않고 돈다.
// 위 가운데 둥근 후광과 아치 양 어깨에 흰머리오목눈이가 앉고, 아래 왼쪽은 열매를 문 옆모습, 오른쪽은 날갯짓하는 모습이다. data.js 에 frame: "enaga" 라고 적은 항목만 쓴다.
// u: 카드 폭 340px 기준 배율, p: 테두리 띠의 폭. 새의 원점은 발끝, 단위 1 = 몸 반지름
function drawEnaga(svg, W, H, p) {
  const u = W / 340, f = n => +n.toFixed(2), x0 = p, y0 = p, x1 = W - p, y1 = H - p, iw = x1 - x0, cx = W / 2, PI = Math.PI;
  const INK = "#40372e", PAPER = "#f4eddd", GOLD = "#b99a5b", RED = "#b5493b", LEAF = "#8b9b78", LEAF2 = "#a9b494";
  const lw = Math.max(1, .95 * u);
  // ── 창: 위가 낮은 아치
  const ah = iw * .175, top = y0 + 2 * u, r = 7 * u;
  const A = [[x0, y0 + ah], [x0, y0 + ah * .34], [cx - iw * .27, top], [cx, top]];
  const bez = (P, t) => { const m = 1 - t; return [0, 1].map(k => m * m * m * P[0][k] + 3 * m * m * t * P[1][k] + 3 * m * t * t * P[2][k] + t * t * t * P[3][k]); };
  const c3 = P => `M${f(P[0][0])} ${f(P[0][1])} C${P.slice(1).map(q => q.map(f).join(" ")).join(" ")}`;
  const mx = P => P.map(([a, b]) => [W - a, b]), B = mx(A).reverse();
  const win = `${c3(A)} C${B.slice(1).map(q => q.map(f).join(" ")).join(" ")} V${f(y1 - r)} Q${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)} H${f(x0 + r)} Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)} Z`;
  const rr = (d, R) => `<rect x="${f(d)}" y="${f(d)}" width="${f(W - 2 * d)}" height="${f(H - 2 * d)}" rx="${f(Math.max(2, R - d))}"`;
  // ── 띠의 한가운데 선(왼쪽 절반): 아래 가운데 → 왼쪽 → 위 가운데. s 는 길이, 돌려주는 값은 자리와 방향
  const c = p * .55, R = Math.max(p * .5, 40 - c), LB = cx - c - R, LS = H - 2 * c - 2 * R, Q = R * PI / 2, L = LB * 2 + LS + Q * 2;
  const rail = s => { if (s < LB) return [cx - s, H - c, PI]; s -= LB;
    if (s < Q) { const a = s / R; return [c + R - R * Math.sin(a), H - c - R + R * Math.cos(a), PI + a]; } s -= Q;
    if (s < LS) return [c, H - c - R - s, PI * 1.5]; s -= LS;
    if (s < Q) { const a = s / R; return [c + R - R * Math.cos(a), c + R - R * Math.sin(a), PI * 1.5 + a]; } s -= Q; return [c + R + s, c, PI * 2]; };
  const n = Math.max(7, Math.round(L / (p * 1.75))), amp = p * .22, off = s => amp * Math.sin(s / L * n * PI);
  const at = s => { const [x, y, a] = rail(s), o = off(s); return [x - Math.sin(a) * o, y + Math.cos(a) * o]; };
  const N = n * 14, line = q => "M" + Array.from({ length: N + 1 }, (_, i) => { const s = i / N * L, [x, y, a] = rail(s), o = off(s) * q; return `${f(x - Math.sin(a) * o)} ${f(y + Math.cos(a) * o)}`; }).join(" L");
  // 굵기가 변하는 띠(붓으로 그은 줄기). pts 는 점들, w(t) 는 그 자리의 폭
  const ribbon = (pts, w, fill, sw = lw * .7) => { const m = pts.length - 1, a = [], b = []; pts.forEach(([x, y], i) => { const q = pts[Math.min(m, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, h = w(i / m) / 2; a.push(`${f(x - dy / l * h)} ${f(y + dx / l * h)}`); b.unshift(`${f(x + dy / l * h)} ${f(y - dx / l * h)}`); }); return `<path d="M${a.concat(b).join(" L")} Z" fill="${fill}" stroke="${INK}" stroke-width="${f(sw)}" stroke-linejoin="round"/>`; };
  const along = P => Array.from({ length: 29 }, (_, i) => bez(P, i / 28));
  const teardrop = (len, w, fill) => `<path d="M0 0 C${f(len * .22)} ${f(-w)} ${f(len * .68)} ${f(-w * .92)} ${f(len)} ${f(-w * .10)} C${f(len * .74)} ${f(w * .74)} ${f(len * .30)} ${f(w * .80)} 0 0 Z" fill="${fill}" stroke="${INK}" stroke-width="${f(lw * .62)}" stroke-linejoin="round"/><path d="M${f(len * .10)} 0 Q${f(len * .5)} ${f(-w * .16)} ${f(len * .84)} ${f(-w * .08)}" fill="none" stroke="${INK}" stroke-opacity=".6" stroke-width="${f(lw * .4)}"/>`;
  const berry = (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="${RED}" stroke="${INK}" stroke-width="${f(lw * .55)}"/><circle cx="${f(x - q * .3)}" cy="${f(y - q * .32)}" r="${f(q * .24)}" fill="#f0c9b6"/>`;
  // 마가목 깃꼴잎: 잎자루 양쪽에 작은 잎이 짝지어 달리고 끝에 하나
  const pinnate = (x, y, ang, len, pairs = 4, bend = .12) => { const mid = t => [len * t, -len * bend * Math.sin(t * PI)]; let g = "";
    for (let i = 0; i < pairs; i++) { const t = .20 + i / pairs * .74, [a, b] = mid(t), l = len * (.36 - .15 * Math.abs(i / (pairs - 1) - .35)); for (const q of [-1, 1]) g += `<g transform="translate(${f(a)} ${f(b)}) rotate(${q * (58 - i * 5)}) scale(1 ${q})">${teardrop(l, l * .23, (i + (q > 0)) % 2 ? LEAF : LEAF2)}</g>`; }
    const [a, b] = mid(1); return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M0 0 Q${f(len * .5)} ${f(-len * bend * 1.9)} ${f(a)} ${f(b)}" fill="none" stroke="${INK}" stroke-width="${f(lw * .9)}" stroke-linecap="round"/>${g}<g transform="translate(${f(a)} ${f(b)}) rotate(8)">${teardrop(len * .32, len * .078, LEAF)}</g></g>`; };
  // 열매송이: 가는 자루가 갈라지고 끝마다 열매. 흰 꽃: 꽃잎 다섯
  const umbel = (x, y, ang, z) => { const S = [[.42, -.52], [.50, .50], [.72, -.22], [.76, .26], [.98, -.52], [1.04, .02], [.98, .52], [1.26, -.24], [1.28, .28]]; return `<g transform="translate(${f(x)} ${f(y)}) rotate(${ang})">${S.map(([a, b]) => `<path d="M0 0 Q${f(a * z * .5)} ${f(b * z * .2)} ${f(a * z)} ${f(b * z)}" fill="none" stroke="${INK}" stroke-width="${f(lw * .5)}"/>`).join("")}${S.map(([a, b]) => berry(a * z, b * z, z * .205)).join("")}</g>`; };
  const bloom = (x, y, z) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map(q => `<path transform="rotate(${q})" d="M0 0 C${f(z * .3)} ${f(-z * .62)} ${f(z * 1.02)} ${f(-z * .5)} ${f(z)} 0 C${f(z * 1.02)} ${f(z * .5)} ${f(z * .3)} ${f(z * .62)} 0 0 Z" fill="#fffaf0" stroke="${INK}" stroke-width="${f(lw * .5)}"/>`).join("")}<circle r="${f(z * .27)}" fill="${GOLD}" stroke="${INK}" stroke-width="${f(lw * .45)}"/></g>`;
  // 겹줄기가 만드는 눈 모양 칸마다 잎 둘 사이로 열매·꽃·새싹을 차례로 넣는다
  let sprigs = "";
  for (let k = 0; k < n; k++) { const s = (k + .5) / n * L, [x, y, a] = rail(s); let e = "";
    if (k % 3 === 0) e = [[0, -1], [0, 1]].map(([, q]) => `<g transform="translate(${f(-p * .26)} 0) rotate(${q * 16}) scale(1 ${q})">${teardrop(p * .56, p * .085, q > 0 ? LEAF : LEAF2)}</g>`).join("");
    else if (k % 3 === 1) e = berry(-p * .15, 0, p * .085) + berry(p * .15, 0, p * .085) + berry(0, 0, p * .10);
    else e = bloom(0, 0, p * .165);
    const [jx, jy, ja] = rail(k / n * L), bud = k ? `<g transform="translate(${f(jx)} ${f(jy)}) rotate(${f(ja * 180 / PI)})">${[-1, 1].map(q => `<g transform="rotate(${q * 62}) scale(1 ${q})">${teardrop(p * .30, p * .062, LEAF)}</g>`).join("")}</g>` : "";
    sprigs += `${bud}<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a * 180 / PI)})">${e}</g>`; }
  const strand = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w + lw * 1.1)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linejoin="round"/>`;
  const half = strand(line(-1), p * .035, LEAF) + strand(line(1), p * .062, GOLD) + sprigs;
  const both = g => `${g}<g transform="translate(${f(W)} 0) scale(-1 1)">${g}</g>`;
  // ── 새
  const bird = (x, y, R, { look = 0, nap = false, tail = 0, tilt = 0 } = {}) => { const e = look * .22, eye = s => nap ? `<path d="M${f(e + s * .29 - .11)} -1.15 q.11 .11 .22 0" fill="none" stroke="#26211c" stroke-width=".07" stroke-linecap="round"/>` : `<circle cx="${f(e + s * .28)}" cy="-1.17" r=".095" fill="#26211c"/><circle cx="${f(e + s * .28 + .03)}" cy="-1.205" r=".03" fill="#fff"/>`;
    const wing = s => `<path d="M${s * .82} -1.14 C${s * 1.12} -.88 ${s * 1.04} -.42 ${s * .62} -.14 C${s * .68} -.50 ${s * .64} -.86 ${s * .82} -1.14 Z" fill="#54483f" stroke="${INK}" stroke-width=".05"/><path d="M${s * .87} -1.0 C${s * 1.0} -.82 ${s * .98} -.62 ${s * .87} -.46 C${s * .83} -.66 ${s * .81} -.84 ${s * .87} -1.0 Z" fill="#c9a196"/>`;
    return `<g class="enaga" transform="translate(${f(x)} ${f(y)}) rotate(${tilt}) scale(${f(R)})">${tail ? `<path d="M${tail * .28} -.42 C${tail * .62} .10 ${tail * .70} .62 ${tail * 1.22} 1.16 C${tail * 1.16} .70 ${tail * 1.06} .02 ${tail * .74} -.56 Z" fill="#40372e" stroke="${INK}" stroke-width=".05"/><path d="M${tail * .60} -.30 C${tail * .82} .18 ${tail * .92} .58 ${tail * 1.13} .96" stroke="#f4eddd" stroke-width=".055" fill="none"/>` : ""}
      <path d="M0 -1.88 C.62 -1.90 1 -1.42 1 -.88 C1 -.30 .58 .02 0 .02 C-.58 .02 -1 -.30 -1 -.88 C-1 -1.42 -.62 -1.90 0 -1.88 Z" fill="#fffdf8" stroke="${INK}" stroke-width=".10"/><path d="M-.80 -.42 C-.50 -.02 .50 -.02 .80 -.42 C.52 -.20 -.52 -.20 -.80 -.42 Z" fill="#dcd6c8"/>${wing(-1)}${wing(1)}
      ${eye(-1)}${eye(1)}<path d="M${f(e - .07)} -1.07 Q${f(e)} -1.13 ${f(e + .07)} -1.07 L${f(e + look * .03)} -.94 Z" fill="#26211c"/><path d="M-.24 0 v.12 M-.15 0 v.12 M.15 0 v.12 M.24 0 v.12" stroke="${INK}" stroke-width=".06" stroke-linecap="round"/></g>`; };
  // 옆모습: 긴 꼬리를 치켜들고 열매를 물었다(dir 1 이면 오른쪽을 본다)
  const side = (x, y, R, dir) => `<g class="enaga" transform="translate(${f(x)} ${f(y)}) scale(${f(R * dir)} ${f(R)})">
      <path d="M-.52 -.92 C-1.0 -1.12 -1.42 -1.42 -1.92 -1.98 C-1.98 -1.82 -1.94 -1.68 -1.84 -1.54 C-1.46 -1.06 -1.0 -.68 -.58 -.52 Z" fill="#40372e" stroke="${INK}" stroke-width=".06" stroke-linejoin="round"/><path d="M-.70 -.80 C-1.08 -1.0 -1.42 -1.28 -1.78 -1.68" fill="none" stroke="#f4eddd" stroke-width=".06"/>
      <path d="M-.20 -.04 L-.26 .14 M.12 -.02 L.10 .15" stroke="${INK}" stroke-width=".07" stroke-linecap="round"/>
      <path d="M-.80 -.74 C-.84 -1.22 -.42 -1.80 .24 -1.88 C.80 -1.94 1.12 -1.52 1.04 -1.10 C.98 -.46 .60 .02 .02 .02 C-.42 .02 -.76 -.28 -.80 -.74 Z" fill="#fffdf8" stroke="${INK}" stroke-width=".10"/><path d="M-.62 -.36 C-.32 .04 .44 .02 .78 -.44 C.44 -.18 -.24 -.16 -.62 -.36 Z" fill="#dcd6c8"/>
      <path d="M.22 -1.18 C-.14 -1.36 -.58 -1.20 -.80 -.90 C-.92 -.74 -1.02 -.62 -1.12 -.54 C-.74 -.40 -.18 -.46 .10 -.74 C.24 -.88 .28 -1.04 .22 -1.18 Z" fill="#54483f" stroke="${INK}" stroke-width=".06"/><path d="M.12 -1.14 C-.14 -1.22 -.44 -1.12 -.60 -.94 C-.34 -.86 -.02 -.90 .12 -1.14 Z" fill="#c9a196"/><path d="M-.92 -.58 C-.60 -.54 -.26 -.60 -.04 -.76" fill="none" stroke="#f4eddd" stroke-width=".045"/>
      <circle cx=".60" cy="-1.32" r=".10" fill="#26211c"/><circle cx=".63" cy="-1.36" r=".032" fill="#fff"/><path d="M1.03 -1.28 L1.24 -1.17 L1.03 -1.10 Z" fill="#26211c"/><circle cx="1.33" cy="-1.12" r=".15" fill="${RED}" stroke="${INK}" stroke-width=".06"/><circle cx="1.29" cy="-1.17" r=".035" fill="#f0c9b6"/></g>`;
  // 날갯짓: 두 날개를 활짝 편 앞모습
  const flap = (x, y, R, tilt) => { const w = q => `<g transform="scale(${q} 1)"><path d="M.66 -1.22 C.96 -1.72 1.36 -2.12 1.88 -2.30 C1.92 -2.12 1.90 -2.02 1.84 -1.92 C1.96 -1.90 1.98 -1.76 1.86 -1.62 C1.96 -1.56 1.92 -1.40 1.76 -1.30 C1.82 -1.20 1.74 -1.06 1.56 -1.00 C1.56 -.88 1.42 -.76 1.22 -.74 C1.06 -.62 .86 -.62 .74 -.66 Z" fill="#54483f" stroke="${INK}" stroke-width=".07" stroke-linejoin="round"/><path d="M.78 -1.20 C.98 -1.56 1.22 -1.82 1.50 -1.98 C1.46 -1.62 1.24 -1.22 .84 -.94 Z" fill="#c9a196"/><path d="M1.84 -1.92 L1.32 -1.42 M1.86 -1.62 L1.26 -1.24 M1.76 -1.30 L1.16 -1.06 M1.56 -1.00 L1.04 -.90" stroke="#f4eddd" stroke-width=".045" fill="none"/></g>`;
    return `<g class="enaga" transform="translate(${f(x)} ${f(y)}) rotate(${tilt}) scale(${f(R)})">${w(-1)}${w(1)}<path d="M-.16 -.20 L-.34 .86 Q0 1.02 .34 .86 L.16 -.20 Z" fill="#40372e" stroke="${INK}" stroke-width=".06"/><path d="M-.22 .80 L-.10 -.1 M.22 .80 L.10 -.1" stroke="#f4eddd" stroke-width=".055"/>
      <path d="M0 -1.88 C.60 -1.90 .96 -1.44 .94 -.92 C.92 -.36 .52 .02 0 .02 C-.52 .02 -.92 -.36 -.94 -.92 C-.96 -1.44 -.60 -1.90 0 -1.88 Z" fill="#fffdf8" stroke="${INK}" stroke-width=".10"/><path d="M-.74 -.46 C-.46 -.04 .46 -.04 .74 -.46 C.48 -.22 -.48 -.22 -.74 -.46 Z" fill="#dcd6c8"/>
      ${[-1, 1].map(q => `<circle cx="${q * .28 - .12}" cy="-1.24" r=".10" fill="#26211c"/><circle cx="${f(q * .28 - .09)}" cy="-1.28" r=".032" fill="#fff"/>`).join("")}<path d="M-.20 -1.12 L-.04 -1.12 L-.13 -1.02 Z" fill="#26211c"/><path d="M-.20 -.98 L-.04 -.98 L-.13 -.90 Z" fill="${RED}"/><path d="M-.36 -.10 l-.05 .17 M-.24 -.06 l-.03 .17 M.24 -.06 l.03 .17 M.36 -.10 l.05 .17" stroke="${INK}" stroke-width=".06" stroke-linecap="round"/></g>`; };
  // ── 어깨: 아치를 따라 흐르는 채찍 곡선과 새
  const T = .27, [bx, by] = bez(A, T), bR = 13 * u;
  // 후광에서 흘러나와 아치를 타고 옆 띠로 이어지는 세 갈래 곡선(무하의 머리카락 선)
  const flow = [[0, 3.0, GOLD], [3.4, 2.1, LEAF2], [6.4, 1.5, GOLD]].map(([d, w, col], i) => ribbon(along([[cx - 17 * u, top - (d * .45 + 1) * u], [cx - iw * .26, top - (d * .62 + 1.5) * u], [x0 + (1 - d * .5) * u, y0 + ah * .30 - d * 1.0 * u], [x0 - (d * .55 + .5) * u, y0 + ah * (1.22 + i * .16)]]), t => w * u * (.35 + .65 * Math.sin(Math.min(1, t * 1.1) * PI)), col)).join("");
  const [lx, ly] = bez(A, .50), shoulder = `${pinnate(bx - 3 * u, by - 12 * u, -122, 24 * u, 5)}${pinnate(bx + 6 * u, by - 13 * u, -34, 25 * u, 5)}${flow}${umbel(lx + 2 * u, ly - 1 * u, 62, 6.2 * u)}${pinnate(lx + 1 * u, ly - 1.5 * u, 148, 15 * u, 3, -.12)}`;
  // 아래 모서리: 띠에서 장면 안쪽으로 자라 들어온 가지
  const foot = `${ribbon(along([[x0 + 46 * u, H - c], [x0 + 16 * u, y1 + 2 * u], [x0 - 1 * u, y1 - 12 * u], [x0 - c * .5, y1 - 58 * u]]), t => 2.8 * u * (.3 + .7 * Math.sin(PI * t)), GOLD)}${pinnate(x0 + 3 * u, y1 - 20 * u, -52, 22 * u, 5)}${pinnate(x0 + 14 * u, y1 - 4 * u, -14, 22 * u, 5, .16)}${umbel(x0 + 7 * u, y1 - 9 * u, -36, 7.6 * u)}${bloom(x0 + 2 * u, y1 - 2 * u, 5 * u)}${bloom(x0 - 2.5 * u, y1 - 13 * u, 3.8 * u)}`;
  // ── 후광
  const hr0 = 19 * u, hy = Math.max(y0 + 10 * u, hr0 * 1.18 + 3 * u), hr = 19 * u, ring = (q, a) => `<circle cx="${f(cx)}" cy="${f(hy)}" r="${f(q)}" ${a}/>`;
  const petals = Array.from({ length: 24 }, (_, i) => `<path transform="translate(${f(cx)} ${f(hy)}) rotate(${i * 15})" d="M${f(hr * .76)} 0 Q${f(hr * .86)} ${f(-hr * .085)} ${f(hr * .96)} 0 Q${f(hr * .86)} ${f(hr * .085)} ${f(hr * .76)} 0 Z" fill="${i % 2 ? RED : LEAF}" stroke="${INK}" stroke-width="${f(lw * .4)}"/>`).join("");
  const beads = Array.from({ length: 40 }, (_, i) => `<circle cx="${f(cx + Math.cos(i * PI / 20) * hr * 1.10)}" cy="${f(hy + Math.sin(i * PI / 20) * hr * 1.10)}" r="${f(hr * .034)}" fill="${PAPER}"/>`).join("");
  const halo = ring(hr * 1.18, `fill="${GOLD}" stroke="${INK}" stroke-width="${f(1.3 * lw)}"`) + ring(hr, `fill="${PAPER}" stroke="${INK}" stroke-width="${f(.6 * lw)}"`) + beads + petals + ring(hr * .72, `fill="#c9d6d2" stroke="${INK}" stroke-width="${f(lw)}"`);
  // ── 아래 가운데: 좌우 덩굴이 만나는 매듭
  const ky = H - c, knot = both(`<g transform="translate(${f(cx)} ${f(ky)}) rotate(188)">${teardrop(p * .72, p * .17, LEAF)}</g><g transform="translate(${f(cx)} ${f(ky)}) rotate(214)">${teardrop(p * .52, p * .14, LEAF2)}</g>`) + berry(cx - p * .13, ky + p * .05, p * .105) + berry(cx + p * .13, ky + p * .05, p * .105) + berry(cx, ky - p * .12, p * .115);
  svg.setAttribute("viewBox", `0 0 ${f(W)} ${f(H)}`);
  svg.innerHTML = `<defs><filter id="litho" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .28  0 0 0 0 .20  0 0 0 .10 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
  <path d="M0 0 H${f(W)} V${f(H)} H0 Z ${win}" fill="${PAPER}" fill-rule="evenodd"/>
  <path d="M0 0 H${f(W)} V${f(H)} H0 Z ${win}" fill="#000" fill-rule="evenodd" filter="url(#litho)"/>
  ${rr(p * .07, 40)} fill="none" stroke="${INK}" stroke-width="${f(1.5 * lw)}"/>${rr(p * .14, 40)} fill="none" stroke="${GOLD}" stroke-width="${f(.8 * lw)}"/>
  <path d="${win}" fill="none" stroke="${INK}" stroke-width="${f(3.2 * lw)}"/><path d="${win}" fill="none" stroke="${GOLD}" stroke-width="${f(1.7 * lw)}"/>
  ${both(half)}${both(shoulder)}${both(foot)}${knot}
  ${bird(bx, by - .8 * u, bR, { look: .8, tail: -1, tilt: -8 })}${bird(W - bx, by - .8 * u, bR, { look: -.8, tail: 1, tilt: 8 })}
  ${side(x0 + 31 * u, y1 - 1.5 * u, 13 * u, 1)}${flap(x1 - 31 * u, y1 - 13 * u, 12.5 * u, 7)}
  ${halo}${bird(cx, hy + 10.6 * u, 11.2 * u, { nap: true })}`;
}

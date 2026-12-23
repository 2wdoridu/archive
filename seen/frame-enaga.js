// 닛쇼 고개 카드 테두리. 흰 종이에 가는 먹선, 마가목 가지에 앉은 흰머리오목눈이(시마에나가), 아래에는 삿포로에서 구시로까지의 길.
// data.js 에 frame: "enaga" 라고 적은 항목만 쓴다. u: 카드 폭 340px 기준 배율. 새의 원점은 발끝, 단위 1 = 몸 반지름
function drawEnaga(svg, W, H, p) {
  const u = W / 340, f = n => +n.toFixed(2), x0 = p, y0 = p, x1 = W - p, y1 = H - p, r = 5 * u;
  const INK = "#3d3a36", BARK = "#6d625a", RED = "#c4493c", LEAF = "#7f8f74";
  const win = `M${f(x0 + r)} ${f(y0)} H${f(x1 - r)} Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)} V${f(y1 - r)} Q${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)} H${f(x0 + r)} Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)} V${f(y0 + r)} Q${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)} Z`;
  // look: 얼굴이 향하는 쪽(-1 왼쪽 ~ 1 오른쪽), nap: 눈을 감음, tail: 꼬리가 뻗는 쪽
  const bird = (x, y, R, { look = 0, nap = false, tail = 1, tilt = 0 } = {}) => {
    const e = look * .2, eye = s => nap
      ? `<path d="M${f(e + s * .27 - .1)} -1.17 q.1 .1 .2 0" fill="none" stroke="#26231f" stroke-width=".06" stroke-linecap="round"/>`
      : `<circle cx="${f(e + s * .27)}" cy="-1.19" r=".088" fill="#26231f"/><circle cx="${f(e + s * .27 + .03)}" cy="-1.225" r=".028" fill="#fff"/>`;
    const wing = s => `<path d="M${s * .84} -1.12 C${s * 1.1} -.86 ${s * 1.02} -.42 ${s * .66} -.16 C${s * .70} -.50 ${s * .66} -.86 ${s * .84} -1.12 Z" fill="#4b433e"/><path d="M${s * .87} -1.0 C${s * 1.0} -.82 ${s * .98} -.62 ${s * .88} -.48 C${s * .84} -.66 ${s * .82} -.84 ${s * .87} -1.0 Z" fill="#c79c92"/>`;
    return `<g class="enaga" transform="translate(${f(x)} ${f(y)}) rotate(${tilt}) scale(${f(R)})">
      <path d="M${tail * .30} -.34 L${tail * .92} 1.02 Q${tail * 1.04} 1.14 ${tail * 1.10} .98 L${tail * .66} -.46 Z" fill="#37312d"/><path d="M${tail * .62} -.40 L${tail * 1.09} .96" stroke="#f3f0ea" stroke-width=".05" fill="none"/>
      <path d="M0 -1.88 C.62 -1.90 1.0 -1.42 1.0 -.88 C1.0 -.30 .58 .02 0 .02 C-.58 .02 -1.0 -.30 -1.0 -.88 C-1.0 -1.42 -.62 -1.90 0 -1.88 Z" fill="url(#puff)" stroke="${INK}" stroke-opacity=".38" stroke-width=".045"/>
      ${wing(-1)}${wing(1)}
      <path d="M-.34 -.30 q.06 .08 .12 0 M-.02 -.20 q.06 .08 .12 0 M.26 -.34 q.06 .08 .12 0" fill="none" stroke="#b9b6b0" stroke-width=".045" stroke-linecap="round"/>
      ${eye(-1)}${eye(1)}<path d="M${f(e - .065)} -1.10 Q${f(e)} -1.15 ${f(e + .065)} -1.10 L${f(e + look * .03)} -.98 Z" fill="#2b2723"/>
      <path d="M-.24 -.02 v.13 M-.16 -.02 v.13 M.16 -.02 v.13 M.24 -.02 v.13" stroke="#5a4a42" stroke-width=".055" stroke-linecap="round"/></g>`; };
  const quad = (P, t) => { const m = 1 - t; return [0, 1].map(k => m * m * P[0][k] + 2 * m * t * P[1][k] + t * t * P[2][k]); };
  // 가지: 뿌리 쪽이 굵고 끝이 가는 먹 붓질
  const limb = (P, w) => { const n = 16, a = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = quad(P, t), [c, d] = quad(P, t + .01), l = Math.hypot(c - x, d - y) || 1, h = w * (1 - .72 * t) / 2; a.push(`${f(x - (d - y) / l * h)} ${f(y + (c - x) / l * h)}`); b.unshift(`${f(x + (d - y) / l * h)} ${f(y - (c - x) / l * h)}`); } return `<path d="M${a.concat(b).join(" L")} Z" fill="${BARK}"/>`; };
  const berries = (x, y, k) => [[0, 5], [-3.4, 7.6], [3.2, 8], [-.4, 10.4], [-5, 11.4], [4.6, 12]].map(([a, b]) => `<path d="M${f(x)} ${f(y)} L${f(x + a * u * k)} ${f(y + b * u * k)}" stroke="${BARK}" stroke-width="${f(.45 * u)}"/><circle cx="${f(x + a * u * k)}" cy="${f(y + b * u * k)}" r="${f(1.75 * u * k)}" fill="${RED}"/>`).join("");
  const leaf = (x, y, a, L) => { let g = `<path d="M0 0 H${L}" stroke="${LEAF}" stroke-width=".6"/>`; for (let i = 0; i < 4; i++) { const q = 3 + i * (L - 4) / 4; for (const s of [-1, 1]) g += `<path transform="translate(${f(q)} 0) rotate(${s * 52})" d="M0 0 Q2.6 -1.5 5.4 0 Q2.6 1.5 0 0 Z" fill="${LEAF}"/>`; } g += `<path transform="translate(${L} 0)" d="M0 0 Q2.6 -1.5 5.4 0 Q2.6 1.5 0 0 Z" fill="${LEAF}"/>`; return `<g transform="translate(${f(x)} ${f(y)}) rotate(${a}) scale(${f(u)})">${g}</g>`; };
  // 왼쪽 위 가지에 셋이 붙어 앉고, 오른쪽 아래 모서리에 하나가 창틀에 서서 위를 본다
  const A = [[x0 - 8 * u, y0 + 40 * u], [x0 + 50 * u, y0 + 33 * u], [x0 + 122 * u, y0 + 41 * u]], T = [[...quad(A, .62)], [x0 + 92 * u, y0 + 48 * u], [x0 + 104 * u, y0 + 60 * u]], on = t => { const [x, y] = quad(A, t); return [x, y - 1.2 * u]; };
  const R = 9.6 * u, [ax, ay] = on(.20), [bx, by] = on(.345), [cx, cy] = on(.49), [ex, ey] = quad(A, 1), [tx, ty] = quad(T, 1);
  const ry = H - p * .5, rx0 = 62 * u, rx1 = W - 62 * u, mid = rx0 + (rx1 - rx0) * .46;   // 실제 경도 비율로 놓은 닛쇼 고개 자리
  const route = `M${f(rx0)} ${f(ry)} C${f(rx0 + 30 * u)} ${f(ry - 4 * u)} ${f(mid - 34 * u)} ${f(ry + 4 * u)} ${f(mid)} ${f(ry)} S${f(rx1 - 34 * u)} ${f(ry + 3 * u)} ${f(rx1)} ${f(ry)}`;
  const town = (x, name, a) => `<text x="${f(x)}" y="${f(ry + 2.6 * u)}" text-anchor="${a}" font-size="${f(7.4 * u)}" letter-spacing="${f(1.2 * u)}" fill="${INK}" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif">${name}</text>`;
  svg.setAttribute("viewBox", `0 0 ${f(W)} ${f(H)}`);
  svg.innerHTML = `<defs>
    <radialGradient id="puff" cx=".42" cy=".34" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#fbfaf7"/><stop offset="1" stop-color="#dcdad6"/></radialGradient>
    <filter id="washi" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".018 .22" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .38  0 0 0 0 .32  0 0 0 .16 -.03"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
  <path d="M0 0 H${f(W)} V${f(H)} H0 Z ${win}" fill="#f6f4ee" fill-rule="evenodd"/>
  <path d="M0 0 H${f(W)} V${f(H)} H0 Z ${win}" fill="#000" fill-rule="evenodd" filter="url(#washi)"/>
  <path d="${win}" fill="none" stroke="${INK}" stroke-opacity=".72" stroke-width="${f(.8 * u)}"/>
  ${limb(A, 3.4 * u)}${limb(T, 1.7 * u)}
  ${leaf(ex, ey, 14, 15)}${leaf(...quad(A, .80), -38, 13)}${leaf(tx, ty, 58, 12)}${berries(...quad(A, .90), .95)}${berries(tx - 5 * u, ty - 4 * u, .8)}
  ${bird(ax, ay, R, { look: .6, tail: -1, tilt: 3 })}${bird(cx, cy, R, { look: -.7, tail: 1, tilt: -3 })}${bird(bx, by, R * 1.04, { nap: true, tail: 1 })}
  ${bird(x1 - 17 * u, y1, 8.6 * u, { look: -.9, tail: 1, tilt: -4 })}
  <path d="${route}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="${f(.8 * u)}" stroke-dasharray="${f(.1 * u)} ${f(3 * u)}" stroke-linecap="round"/>
  <circle cx="${f(rx0)}" cy="${f(ry)}" r="${f(1.7 * u)}" fill="${INK}"/><circle cx="${f(rx1)}" cy="${f(ry)}" r="${f(1.7 * u)}" fill="${INK}"/>
  <circle cx="${f(mid)}" cy="${f(ry)}" r="${f(2.6 * u)}" fill="${RED}"/>
  ${town(rx0 - 7 * u, "札幌", "end")}${town(rx1 + 8 * u, "釧路", "start")}`;
}

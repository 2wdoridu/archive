// 이따금 지나가는 동물. 여우 → 사슴 → 곰이 한 마리씩 나오고, 한 마리가 나가면 GAP 초 뒤에 다음이 온다. 동물마다 동작이 셋이고 나올 때마다 다음 동작으로 바뀐다.
//   여우 0 가운데에서 카메라 보기 · 1 그냥 지나가기 · 2 웅크렸다 크게 점프
//   사슴 0 돌아보고 풀 뜯기 · 1 그냥 지나가기 · 2 놀라서 껑충껑충
//   곰   0 일어나 손 흔들기 · 1 숨바꼭질 · 2 춤
import { unpack } from "./unpack.js";
const FIRST = 15, GAP = 30;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hold = (u, a, b, f) => ease(a, a + f, u) * (1 - ease(b - f, b, u));   // a 에서 켜지고 b 에서 꺼진다
export async function loadAnimals({ THREE, scene, clothMat, slope, url, wild }) {
  const [meta, raw] = await Promise.all([fetch(url("art/animals.json")).then(r => r.json()), fetch(url("art/animals.pack")).then(r => new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())]);
  const bin = unpack(new Uint8Array(raw), meta), zoo = {};
  for (const [w, d] of Object.entries(meta)) {
    const g = new THREE.Group(), B = {}, list = d.bones.map(b => { const o = B[b.n] = new THREE.Bone(), pa = d.bones.find(q => q.n === b.p); o.position.set(...b.a.map((v, i) => v - (pa ? pa.a[i] : 0))); o.userData.home = o.position.clone(); (pa ? B[b.p] : g).add(o); return o; });
    g.updateMatrixWorld(true); const sk = new THREE.Skeleton(list);
    for (const p of d.parts) {
      const geo = new THREE.BufferGeometry(), q = new Uint16Array(bin, p.pos, p.nv * 4), n = new Int8Array(bin, p.nor, p.nv * 4), P = new Float32Array(p.nv * 3), N = new Float32Array(p.nv * 3);
      for (let i = 0; i < p.nv; i++) for (let c = 0; c < 3; c++) { P[i * 3 + c] = q[i * 4 + c] / 65535 * p.size + p.lo[c]; N[i * 3 + c] = n[i * 4 + c] / 127; }
      geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3)); geo.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(bin, p.col, p.nv * 4), 4, true));
      geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(bin, p.si, p.nv * 4), 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(bin, p.sw, p.nv * 4), 4, true));
      geo.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(bin, p.idx, p.ni) : new Uint16Array(bin, p.idx, p.ni), 1));
      const m = clothMat(p.mat); m.userData = { size: { value: 1 }, lo: { value: new THREE.Vector3() } };
      const o = new THREE.SkinnedMesh(geo, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; g.add(o); o.bind(sk, new THREE.Matrix4());
    }
    // 다리: 발 자리를 정하고 관절 각도를 푼다(앞다리는 앞으로, 뒷다리는 뒤로 꺾임)
    const legs = ["F-1", "F1", "B-1", "B1"].filter(k => B[k + "U"]).map(k => { const u = d.bones.find(b => b.n === k + "U"), l = d.bones.find(b => b.n === k + "D"), v = (a, b) => [b[1] - a[1], b[2] - a[2]], a = v(u.a, u.b), b = v(l.a, l.b);
      return { U: B[k + "U"], D: B[k + "D"], a0: Math.atan2(a[1], a[0]), b0: Math.atan2(b[1], b[0]), L1: Math.hypot(...a), L2: Math.hypot(...b), f: v(u.a, l.b), sg: k[0] === "F" ? 1 : -1, ph: { "B-1": 0, "F-1": 0.25, "B1": 0.5, "F1": 0.75 }[k] }; });
    g.rotation.order = "YXZ"; g.visible = false; scene.add(g); zoo[w] = { g, B, legs };
  }
  const STANCE = 0.62;
  // air: { w: 떠 있는 정도 0~1, F·B: 앞·뒷발의 [앞뒤, 위로] 자리 }, low: 몸을 낮추는 길이, back: 발은 그대로 두고 몸만 뒤로 빼는 길이
  // 여우가 웅크리고 뛰어오를 때는 앞다리 팔꿈치가 뒤로 접힌다(걸을 때는 발목이 앞으로 꺾인다). 다리가 곧게 펴진 순간에 바뀌므로 튀지 않는다
  const step = (A, dist, amt, S, lift, bob, air = null, low = 0, back = 0) => { const fold = A === zoo.fox && (air || back > 0); const cyc = dist * STANCE / S, aw = air ? air.w : 0; A.B.body.position.y = A.B.body.userData.home.y + bob * amt * (1 - aw) * Math.cos(cyc * Math.PI * 4) - low;
    for (const l of A.legs) { const p = ((cyc + l.ph) % 1 + 1) % 1, w = (p - STANCE) / (1 - STANCE), dz = p < STANCE ? S * (0.5 - p / STANCE) : S * (ease(0, 1, w) - 0.5), up = p < STANCE ? 0 : lift * Math.sin(w * Math.PI);
      const pose = air && (l.sg > 0 ? air.F : air.B), DZ = dz * amt * (1 - aw) + (pose ? pose[0] * aw : 0), UP = up * amt * (1 - aw) + (pose ? pose[1] * aw : 0);
      const y = l.f[0] + UP - (A.B.body.position.y - A.B.body.userData.home.y), z = l.f[1] + DZ + back, sg = fold ? -1 : l.sg, r = cl(Math.hypot(y, z), 0.05, (l.L1 + l.L2) * 0.9995), t = Math.atan2(z, y), c = Math.acos(cl((l.L1 ** 2 + r * r - l.L2 ** 2) / (2 * l.L1 * r), -1, 1));
      // 아래를 보는 각은 ±π 근처라 앞쪽(+z)으로 꺾으려면 각을 줄인다
      const a = t - sg * c, ky = Math.cos(a) * l.L1, kz = Math.sin(a) * l.L1, b = Math.atan2(z * r / Math.hypot(y, z) - kz, y * r / Math.hypot(y, z) - ky); l.U.rotation.x = a - l.a0; l.D.rotation.x = (b - l.b0) - (a - l.a0); } };
  // 걸어와 멈췄다 다시 간다: [지나온 거리, 걷는 정도 0~1, 멈춘 뒤 흐른 시간]
  const trip = (u, d1, d2, v, rest) => { const R = 0.7, t1 = d1 / v + R / 2, t2 = t1 + rest; if (u < t1 - R) return [v * u, 1, -1]; if (u < t1) { const q = u - t1 + R; return [v * (t1 - R) + v * (q - q * q / (2 * R)), ease(0, 1, 1 - q / R), -1]; } if (u < t2) return [d1, 0, u - t1]; const q = u - t2; if (q < R) return [d1 + v * q * q / (2 * R), ease(0, 1, q / R), -1]; return [d1 + v * (q - R / 2), 1, -1]; };
  const end = (d1, d2, v, rest) => (d1 + d2) / v + 0.7 + rest, mix = (a, b, k) => a + (b - a) * k;
  const { fox, deer, bear } = zoo;
  // 뛰어오른 동안(q 0~1)의 네 발 자리와 몸 기울기. L 은 다리 길이에 맞춘 크기
  const leap = (q, L) => ({ w: hold(q, 0, 1, 0.14), F: [L * mix(0.18, 0.62, ease(0.25, 0.85, q)), L * mix(0.62, 0.12, ease(0.45, 1, q))], B: [L * mix(-0.72, 0.30, ease(0.45, 1, q)), L * mix(0.10, 0.42, ease(0.1, 0.6, q))] });
  const pounce = q => ({ ...leap(q, 0.24), F: [0.24 * mix(0.50, 0.80, ease(0.1, 0.6, q)), 0.24 * mix(0.50, 0.16, ease(0.35, 0.95, q))] });   // 여우: 앞발을 앞으로 뻗으며 뛴다
  // 몸통 가운데(높이 h)를 축으로 기울인다. 앞이 들리면 음수
  const put = (A, dir, x, y, z, pit, h) => { A.g.position.set(x - dir * h * Math.sin(pit), y + h * (1 - Math.cos(pit)), z); A.g.rotation.set(pit, dir * Math.PI / 2, 0); };
  const rest = (B, ...names) => { for (const n of names) B[n].rotation.set(0, 0, 0); };

  // ── 여우: 두 사람 앞을 지난다. 나올 때마다 오가는 방향이 바뀐다
  const foxTail = (B, t, up = 0) => { B.tail.rotation.set(0.10 + up, 0.16 * Math.sin(t * 2.6), 0); B.tip.rotation.set(0.16 * Math.sin(t * 2.6 - 0.9), 0.26 * Math.sin(t * 2.6 - 0.9), 0); };
  const J = { in: 5.0, v: 1.25, wait: 1.35, fly: 0.80, len: 1.65, h: 0.66, out: 2.1 };   // 점프: 들어온 거리, 속도, 웅크린 시간, 뜬 시간, 뛴 거리, 높이, 달아나는 속도
  J.t1 = J.in / J.v + 0.35; J.t2 = J.t1 + J.wait; J.t3 = J.t2 + J.fly;
  const foxes = [
    { len: end(5.6, 5.6, 0.95, 4.2), run(u, t, dir) { const [s, g, q] = trip(u, 5.34, 5.86, 0.95, 4.2), look = q < 0 ? 0 : hold(q, 0.1, 4.2, 0.6), B = fox.B; fox.g.position.set(dir * (s - 5.6), 0, 0.86); fox.g.rotation.set(0, dir * Math.PI / 2, 0); step(fox, s, g, 0.30, 0.045, 0.006); wild.seen = look;
        B.neck.rotation.set(-0.12 * look + 0.05 * g * Math.sin(s * 13), -dir * 0.62 * look, 0); B.head.rotation.set(0.05 - 0.10 * look, -dir * 0.80 * look, 0.24 * dir * hold(q, 1.5, 3.4, 0.35) * look);
        B.tail.rotation.set(0.10 + 0.22 * look, 0.16 * Math.sin(t * 2.6), 0); B.tip.rotation.set(0.16 * Math.sin(t * 2.6 - 0.9), 0.26 * Math.sin(t * 2.6 - 0.9), 0); const f = Math.max(0, Math.sin(q * 9)) * hold(q, 2.2, 2.9, 0.1); B["ear1"].rotation.z = -0.35 * f; B["ear-1"].rotation.z = 0; } },
    { len: 11.2 / 1.2, run(u, t, dir) { const s = 1.2 * u, B = fox.B, w = Math.sin(s * 13); put(fox, dir, dir * (s - 5.6), 0, 0.86, 0, 0.3); step(fox, s, 1, 0.32, 0.055, 0.009); wild.seen = 0.45 * hold(u, 3.7, 5.8, 0.6);
        B.neck.rotation.set(0.06 + 0.05 * w, 0, 0); B.head.rotation.set(0.04 - 0.04 * w, 0, 0); rest(B, "ear1", "ear-1"); foxTail(B, t * 1.6, 0.12); } },
    { len: J.t3 + (11.2 - J.in - J.len) / J.out, run(u, t, dir) { const B = fox.B, q = cl((u - J.t2) / J.fly, 0, 1), fly = q > 0 && q < 1, after = Math.max(0, u - J.t3), c = u - J.t1;
        const [s0, g0] = trip(Math.min(u, J.t2 - 1e-4), J.in, 9, J.v, 99), s = u < J.t2 ? s0 : J.in + J.len * q + J.out * after, g = u < J.t2 ? g0 : ease(0, 0.12, after);
        const back = 0.07 * hold(c, 0.15, J.wait, 0.22), low = 0.075 * hold(c, 0.15, J.wait, 0.22) + 0.02 * hold(after, 0, 0.30, 0.13) * (after > 0), wig = hold(c, 0.45, J.wait - 0.15, 0.15) * Math.sin(c * 17);   // 뛰기 전에 엉덩이를 씰룩인다
        const pit = -0.42 * Math.cos(q * Math.PI) * hold(q, 0, 1, 0.18); put(fox, dir, dir * (s - 5.6 - back), 4 * J.h * q * (1 - q), 0.86, pit, 0.3); step(fox, s, g, 0.36, 0.06, 0.012, fly ? pounce(q) : null, low, back); B.body.rotation.y = 0.06 * wig;
        wild.seen = 0.9 * hold(u, J.t1 - 0.5, J.t3 + 0.7, 0.5); B.neck.rotation.set(0.16 * hold(c, 0.15, J.wait, 0.25), 0, 0); B.head.rotation.set(-0.14 * hold(c, 0.15, J.wait, 0.25), 0, 0); rest(B, "ear1", "ear-1"); foxTail(B, t, 0.30 * hold(u, J.t1, J.t3, 0.3)); B.tail.rotation.y += 0.25 * wig; } },
  ];

  // ── 사슴: 울타리 뒤를 왼쪽에서 오른쪽으로 지난다
  const D = { in: 5.6, v: 0.85, wait: 1.9, fly: 0.70, ground: 0.17, len: 1.75, h: 0.52 };   // 껑충: 뜬 시간, 땅을 딛는 시간, 한 번에 가는 거리, 높이
  D.t1 = D.in / D.v + 0.35; D.t2 = D.t1 + D.wait; D.P = D.fly + D.ground;
  const DZ = -2.78, deerAt = (s, y, pit) => { const x = -7.6 + s; put(deer, 1, x, slope(x, DZ) - 0.01 + y, DZ, pit, 0.8); deer.g.scale.setScalar(0.92); };
  const deers = [
    { len: end(5.6, 9.6, 0.85, 8.5), run(u, t) { const [s, g, q] = trip(u, 5.6, 9.6, 0.85, 8.5), x = -7.6 + s, z = -2.78, look = q < 0 ? 0 : hold(q, 0.1, 3.9, 0.8), eat = q < 0 ? 0 : hold(q, 4.1, 8.3, 0.9), B = deer.B; deer.g.position.set(x, slope(x, z) - 0.01, z); deer.g.rotation.set(0, Math.PI / 2, 0); deer.g.scale.setScalar(0.92); step(deer, s, g, 0.62, 0.10, 0.012);
        B.neck.rotation.set(0.05 * g * Math.sin(s * 6.3) + 1.55 * eat, -0.55 * look, 0); B.head.rotation.set(0.35 * eat + 0.05 * eat * Math.sin(t * 7), -0.85 * look, 0); B.tail.rotation.x = -0.5 * Math.max(0, Math.sin(t * 5)) * (1 - g);
        const f = Math.max(0, Math.sin(t * 8)) * (q > 0 ? hold(q, 1.4, 2.4, 0.2) : 0); B["ear1"].rotation.y = 0.5 * f; B["ear-1"].rotation.y = -0.5 * Math.max(0, Math.sin(t * 8 + 2)) * look; } },
    { len: 15.2 / 0.9, run(u, t) { const s = 0.9 * u, B = deer.B, look = hold(u, 5.6, 8.4, 0.8); deerAt(s, 0, 0); step(deer, s, 1, 0.62, 0.10, 0.012);
        B.neck.rotation.set(0.06 * Math.sin(s * 6.3), -0.30 * look, 0); B.head.rotation.set(0, -0.55 * look, 0); B.tail.rotation.x = -0.25 * Math.max(0, Math.sin(t * 4)); rest(B, "ear1", "ear-1"); } },
    { len: D.t2 + Math.ceil((15.2 - D.in) / D.len) * D.P, run(u, t) { const B = deer.B, c = u - D.t1, w = Math.max(0, u - D.t2), n = Math.floor(w / D.P), q = cl((w - n * D.P) / D.fly, 0, 1), up = u >= D.t2, fly = up && q < 1, gnd = up ? cl((w - n * D.P - D.fly) / D.ground, 0, 1) : 0;
        const s = up ? D.in + D.len * (n + 0.88 * q + 0.12 * gnd) : trip(Math.min(u, D.t2 - 1e-4), D.in, 9, D.v, 99)[0], g = up ? 0 : trip(Math.min(u, D.t2 - 1e-4), D.in, 9, D.v, 99)[1], alert = hold(c, 0.05, D.wait, 0.12);
        const coil = up ? 0 : hold(c, D.wait - 0.45, D.wait, 0.20), back = 0.17 * coil, low = 0.025 * coil + 0.03 * Math.sin(gnd * Math.PI), pit = fly ? -0.26 * Math.cos(q * Math.PI) * hold(q, 0, 1, 0.18) : 0;
        deerAt(s - back * 0.92, fly ? 4 * D.h * q * (1 - q) : 0, pit); step(deer, s, g, 0.62, 0.10, 0.012, fly ? leap(q, 0.62) : null, low, back);
        B.neck.rotation.set(-0.16 * alert + 0.05 * g * Math.sin(s * 6.3) + 0.16 * Math.sin(q * Math.PI) * fly, -0.50 * alert, 0); B.head.rotation.set(0, -0.85 * alert, 0); B.tail.rotation.x = -1.0 * hold(u, D.t1 + 0.1, 99, 0.2); B["ear1"].rotation.set(0, 0.35 * alert * Math.sin(t * 13), 0); B["ear-1"].rotation.set(0, -0.35 * alert * Math.sin(t * 13), 0); } },
  ];

  // ── 곰: 먼 덤불 뒤. h 는 올라온 정도(0 숨음, 1 다 일어남)
  const BZ = -5.5, BK = 0.8, bearAt = (x, h, roll = 0) => { bear.g.position.set(x, slope(x, BZ) + 0.20 - 1.25 * (1 - h), BZ); bear.g.scale.setScalar(BK); bear.g.rotation.set(0, 0.16, roll); };
  const arm = (B, sd, up, wave = 0) => { B["A" + sd].rotation.z = sd * mix(-0.55, 1.30, up); B["H" + sd].rotation.z = sd * (0.62 * up + wave); };
  const bears = [
    { len: 11.5, run(u, t) { rest(bear.B, "H-1"); const x = -2.12, z = -5.5, K = 0.8, r = hold(u, 0, 11.5, 1.7), pk = 0.45 * hold(u, 0, 3.4, 0.8) * (1 - ease(2.2, 3.2, u)), wv = hold(u, 5.0, 8.8, 0.7), B = bear.B; bear.g.position.set(x, slope(x, z) + 0.20 - 1.25 * (1 - r) - pk * K, z); bear.g.scale.setScalar(K); bear.g.rotation.set(0, 0.16, 0.03 * Math.sin(t * 1.3));
        B.head.rotation.set(0.04, 0.42 * Math.sin((u - 2.2) * 1.5) * hold(u, 2.2, 5.0, 0.6), 0.16 * wv); B["A1"].rotation.z = -0.55 * (1 - wv) + 1.30 * wv; B["H1"].rotation.z = (0.62 + 0.36 * Math.sin(t * 7.5)) * wv; B["A-1"].rotation.z = 0.6; } },
    { len: 10.6, run(u, t) { const B = bear.B, a = hold(u, 0, 2.3, 0.45), b = hold(u, 3.0, 5.3, 0.45), c = hold(u, 6.2, 10.6, 0.40), x = u < 2.65 ? -2.2 : u < 5.75 ? -1.86 : -2.12;   // 숨어 있을 때만 자리를 옮긴다
        bearAt(x, 0.80 * a + 0.78 * b + c); const up = hold(u, 6.5, 9.6, 0.35); arm(B, 1, up, 0.22 * up * Math.sin(t * 9)); arm(B, -1, up, 0.22 * up * Math.sin(t * 9));
        B.head.rotation.set(0.04, 0.40 * Math.sin((u - 0.6) * 3.2) * hold(u, 0.5, 2.0, 0.3) - 0.40 * Math.sin((u - 3.6) * 3.2) * hold(u, 3.5, 5.0, 0.3), 0.14 * Math.sin(t * 4.5) * up); } },
    { len: 13, run(u, t) { const B = bear.B, r = hold(u, 0, 13, 1.4), d = hold(u, 1.5, 11.5, 0.8), w = (u - 1.5) * Math.PI * 1.1, sw = Math.sin(w), hop = Math.abs(sw);   // 좌우로 몸을 흔들며 두 팔을 번갈아 든다
        bearAt(-2.12 + 0.13 * sw * d, r + 0.05 * hop * d, -0.13 * sw * d); arm(B, 1, d * (0.5 + 0.5 * sw), 0.18 * d * Math.sin(w * 2)); arm(B, -1, d * (0.5 - 0.5 * sw), 0.18 * d * Math.sin(w * 2)); B.head.rotation.set(0.04, 0.12 * sw * d, 0.20 * sw * d); } },
  ];

  // 차례표: i 번째 등장 = { a: 동물, v: 동작, at: 나오는 시각, len: 나와 있는 시간 }. 필요한 만큼만 이어 붙인다
  const cast = [[fox, foxes], [deer, deers], [bear, bears]], plan = [], first = wild.first || [0, 0, 0];
  const show = i => { while (plan.length <= i) { const n = plan.length, p = plan[n - 1], a = n % 3, v = (first[a] + Math.floor(n / 3)) % 3; plan.push({ a, v, at: p ? p.at + p.len + GAP : FIRST, len: cast[a][1][v].len }); } return plan[i]; };
  const next = t => { let i = 0; while (show(i).at + show(i).len <= t) i++; return i; };   // t 에 나와 있거나 다음에 나올 차례
  // 다음 동물까지 기다리는 시간을 sec 초 줄인다. 동물이 나와 있는 동안에는 아무 일도 하지 않고 false 를 돌려준다
  let skip = 0, clock = 0;
  wild.show = show;
  wild.wait = () => Math.max(0, show(next(clock)).at - clock);
  wild.hurry = sec => { const w = wild.wait(); if (w <= 0) return false; const d = Math.min(sec, w); skip += d; clock += d; return true; };
  wild.act = now => {
    const t = clock = now + skip, i = next(t), e = show(i), u = t - e.at; wild.seen = 0;
    cast.forEach(([A], a) => { A.g.visible = a === e.a && u >= 0; });
    if (u >= 0) { const [A, acts] = cast[e.a]; A.B.body.rotation.y = 0; acts[e.v].run(u, t, Math.floor(i / 3) % 2 ? -1 : 1); }
  };
}

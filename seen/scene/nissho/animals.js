// 이따금 지나가는 동물. 146초를 한 바퀴로 여우 → 사슴 → 곰이 한 마리씩 나온다. 한 마리가 나가고 다음까지 약 30초.
import { unpack } from "./unpack.js";
const LOOP = 146, FOX = 15, DEER = 62, BEAR = 119;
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
    g.visible = false; scene.add(g); zoo[w] = { g, B, legs };
  }
  const STANCE = 0.62;
  const step = (A, dist, amt, S, lift, bob) => { const cyc = dist * STANCE / S; A.B.body.position.y = A.B.body.userData.home.y + bob * amt * Math.cos(cyc * Math.PI * 4);
    for (const l of A.legs) { const p = ((cyc + l.ph) % 1 + 1) % 1, w = (p - STANCE) / (1 - STANCE), dz = p < STANCE ? S * (0.5 - p / STANCE) : S * (ease(0, 1, w) - 0.5), up = p < STANCE ? 0 : lift * Math.sin(w * Math.PI);
      const y = l.f[0] + up * amt - (A.B.body.position.y - A.B.body.userData.home.y), z = l.f[1] + dz * amt, r = cl(Math.hypot(y, z), 0.05, (l.L1 + l.L2) * 0.9995), t = Math.atan2(z, y), c = Math.acos(cl((l.L1 ** 2 + r * r - l.L2 ** 2) / (2 * l.L1 * r), -1, 1));
      // 아래를 보는 각은 ±π 근처라 앞쪽(+z)으로 꺾으려면 각을 줄인다
      const a = t - l.sg * c * 1, ky = Math.cos(a) * l.L1, kz = Math.sin(a) * l.L1, b = Math.atan2(z * r / Math.hypot(y, z) - kz, y * r / Math.hypot(y, z) - ky); l.U.rotation.x = a - l.a0; l.D.rotation.x = (b - l.b0) - (a - l.a0); } };
  // 걸어와 멈췄다 다시 간다: [지나온 거리, 걷는 정도 0~1, 멈춘 뒤 흐른 시간]
  const trip = (u, d1, d2, v, rest) => { const R = 0.7, t1 = d1 / v + R / 2, t2 = t1 + rest; if (u < t1 - R) return [v * u, 1, -1]; if (u < t1) { const q = u - t1 + R; return [v * (t1 - R) + v * (q - q * q / (2 * R)), ease(0, 1, 1 - q / R), -1]; } if (u < t2) return [d1, 0, u - t1]; const q = u - t2; if (q < R) return [d1 + v * q * q / (2 * R), ease(0, 1, q / R), -1]; return [d1 + v * (q - R / 2), 1, -1]; };
  const end = (d1, d2, v, rest) => (d1 + d2) / v + 0.7 + rest;
  const { fox, deer, bear } = zoo;
  // 다음 동물까지 기다리는 시간을 sec 초 줄인다. 동물이 나와 있는 동안에는 아무 일도 하지 않고 false 를 돌려준다
  const starts = [FOX, DEER, BEAR, LOOP + FOX]; let skip = 0, clock = 0;
  wild.wait = () => Object.values(zoo).some(a => a.g.visible) ? 0 : starts.find(s => s > clock % LOOP) - clock % LOOP;
  wild.hurry = sec => { const w = wild.wait(); if (w <= 0) return false; const d = Math.min(sec, w); skip += d; clock += d; return true; };
  wild.act = now => {
    const t = clock = now + skip;
    const k = Math.floor(t / LOOP), u0 = t - k * LOOP; wild.seen = 0;
    { // 여우: 두 사람 앞을 지나다 가운데에서 카메라를 본다. 다음 바퀴에는 반대로 간다
      const u = u0 - FOX, dir = k % 2 ? -1 : 1, on = u >= 0 && u < end(5.6, 5.6, 0.95, 4.2); fox.g.visible = on;
      if (on) { const [s, g, q] = trip(u, 5.34, 5.86, 0.95, 4.2), look = q < 0 ? 0 : hold(q, 0.1, 4.2, 0.6), B = fox.B; fox.g.position.set(dir * (s - 5.6), 0, 0.86); fox.g.rotation.y = dir * Math.PI / 2; step(fox, s, g, 0.30, 0.045, 0.006); wild.seen = look;
        B.neck.rotation.set(-0.12 * look + 0.05 * g * Math.sin(s * 13), -dir * 0.62 * look, 0); B.head.rotation.set(0.05 - 0.10 * look, -dir * 0.80 * look, 0.24 * dir * hold(q, 1.5, 3.4, 0.35) * look);
        B.tail.rotation.set(0.10 + 0.22 * look, 0.16 * Math.sin(t * 2.6), 0); B.tip.rotation.set(0.16 * Math.sin(t * 2.6 - 0.9), 0.26 * Math.sin(t * 2.6 - 0.9), 0); const f = Math.max(0, Math.sin(q * 9)) * hold(q, 2.2, 2.9, 0.1); B["ear1"].rotation.z = -0.35 * f; B["ear-1"].rotation.z = 0; } }
    { // 사슴: 울타리 뒤를 지나다 이쪽을 보고, 풀을 뜯고, 다시 간다
      const u = u0 - DEER, on = u >= 0 && u < end(5.6, 9.6, 0.85, 8.5); deer.g.visible = on;
      if (on) { const [s, g, q] = trip(u, 5.6, 9.6, 0.85, 8.5), x = -7.6 + s, z = -2.78, look = q < 0 ? 0 : hold(q, 0.1, 3.9, 0.8), eat = q < 0 ? 0 : hold(q, 4.1, 8.3, 0.9), B = deer.B; deer.g.position.set(x, slope(x, z) - 0.01, z); deer.g.rotation.y = Math.PI / 2; deer.g.scale.setScalar(0.92); step(deer, s, g, 0.62, 0.10, 0.012);
        B.neck.rotation.set(0.05 * g * Math.sin(s * 6.3) + 1.55 * eat, -0.55 * look, 0); B.head.rotation.set(0.35 * eat + 0.05 * eat * Math.sin(t * 7), -0.85 * look, 0); B.tail.rotation.x = -0.5 * Math.max(0, Math.sin(t * 5)) * (1 - g);
        const f = Math.max(0, Math.sin(t * 8)) * (q > 0 ? hold(q, 1.4, 2.4, 0.2) : 0); B["ear1"].rotation.y = 0.5 * f; B["ear-1"].rotation.y = -0.5 * Math.max(0, Math.sin(t * 8 + 2)) * look; } }
    { // 곰: 먼 덤불 뒤에서 일어나 둘러보고 앞발을 흔든 뒤 앉는다
      const u = u0 - BEAR, on = u >= 0 && u < 11.5, x = -2.12, z = -5.5, K = 0.8; bear.g.visible = on;
      if (on) { const r = hold(u, 0, 11.5, 1.7), pk = 0.45 * hold(u, 0, 3.4, 0.8) * (1 - ease(2.2, 3.2, u)), wv = hold(u, 5.0, 8.8, 0.7), B = bear.B; bear.g.position.set(x, slope(x, z) + 0.20 - 1.25 * (1 - r) - pk * K, z); bear.g.scale.setScalar(K); bear.g.rotation.set(0, 0.16, 0.03 * Math.sin(t * 1.3));
        B.head.rotation.set(0.04, 0.42 * Math.sin((u - 2.2) * 1.5) * hold(u, 2.2, 5.0, 0.6), 0.16 * wv); B["A1"].rotation.z = -0.55 * (1 - wv) + 1.30 * wv; B["H1"].rotation.z = (0.62 + 0.36 * Math.sin(t * 7.5)) * wv; B["A-1"].rotation.z = 0.6; } }
  };
}

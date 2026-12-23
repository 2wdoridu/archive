// 닛쇼 고개 v02 — 실제 입체. 사람은 build/ 에서 빚은 메시(art/people.*), 나머지는 여기서 만든다.
// 단위 미터, 바닥 y=0, 카메라 쪽 +z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const Q = new URLSearchParams(location.search), canvas = document.querySelector("canvas"), W = 1080, H = 1440;
const LITE = matchMedia("(pointer: coarse)").matches;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// scene.js 를 부를 때 붙인 ?v= 를 딸린 파일에도 그대로 붙인다(새 파일과 옛 파일이 섞이지 않게)
const VER = new URL(import.meta.url).search, url = f => new URL(f + VER, import.meta.url).href, { unpack } = await import(url("unpack.js"));
const [meta, packed, letters, skyTex, badgeTex] = await Promise.all([
  fetch(url("art/people.web.json")).then(r => r.json()), fetch(url("art/people.pack")).then(r => new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), fetch(url("art/letters.json")).then(r => r.json()),
  new THREE.TextureLoader().loadAsync(url("art/sky.webp")), new THREE.TextureLoader().loadAsync(url("art/badge.png"))]);
const bin = unpack(new Uint8Array(packed), meta);
skyTex.colorSpace = badgeTex.colorSpace = THREE.SRGBColorSpace;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: Q.has("still"), powerPreference: "high-performance" });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
const fit = () => { const css = canvas.clientWidth || W, w = Math.round(Math.min(LITE ? 1080 : 1620, css * Math.min(devicePixelRatio || 1, LITE ? 2 : 2.5))); renderer.setSize(w, Math.round(w * H / W), false); };
fit(); addEventListener("resize", fit);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 9000);
const HOME = V3(0, 1.90, 7.0), LOOK = V3(0.0, 1.30, 0), SUN = V3(-0.62, 0.78, 0.62).normalize(), HAZE = new THREE.Color("#bcd8ea");
const uTime = { value: 0 }, uRustle = { value: 0 }, uWind = { value: 0 };   // uWind: 바람 세기 0.18~1. uRustle: 화면을 톡 쳤을 때 덤불과 풀이 부스럭거리는 정도
// ?zoom=0.9 장면을 작게, ?down=0.08 화면 높이의 그 비율만큼 아래로(SEEN 상세 카드의 테두리 장식 자리). 강릉 장면과 같은 뜻
{ const z = parseFloat(Q.get("zoom")), d = parseFloat(Q.get("down")); if (z > 0) cam.zoom = z; if (d) cam.setViewOffset(W, H, 0, -d * H, W, H); cam.updateProjectionMatrix(); }

// ── 빛: 왼쪽 앞 위의 해, 하늘에서 오는 푸른 빛, 바닥에서 튀는 빛, 뒤에서 윤곽을 살리는 빛
{
  const e = new THREE.Scene();
  e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.80,.90,1.0),vec3(.32,.52,.90),smoothstep(0.,.8,n.y));c=mix(vec3(.36,.31,.29),c,smoothstep(-.12,.06,n.y));
      c+=vec3(1.,.93,.8)*3.5*smoothstep(.80,.97,dot(n,normalize(vec3(-.62,.78,.62))));gl_FragColor=vec4(c,1.);}` })));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, 0.03).texture; scene.environmentIntensity = 0.62;
}
const sun = new THREE.DirectionalLight("#fff0d8", 3.3); sun.position.copy(SUN).multiplyScalar(8).add(V3(0, 1, 0)); sun.target.position.set(0, 0.9, -0.6); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 2.7, bottom: -2.7, near: 1, far: 18 }); sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096); sun.shadow.normalBias = 0.008; sun.shadow.bias = -0.0002; sun.shadow.radius = 3.5;
const rim = new THREE.DirectionalLight("#cfe4ff", 0.9); rim.position.set(3, 3.2, -4); scene.add(sun, sun.target, rim);

// ── 재질. 천의 결은 셰이더 안에서 만든 요철(그림 파일 없음)
const NOISE = `float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
\n`;
const KIND = {
  skin: { o: { roughness: 0.5, sheen: 0.5, sheenRoughness: 0.5, sheenColor: "#ff9f7a" }, h: "0.", skin: 1 },
  hair: { o: { roughness: 0.55, specularIntensity: 0.6 }, h: "0.", hair: 1 },
  brow: { o: { roughness: 0.6 }, h: "0." },
  cotton: { o: { roughness: 0.88, sheen: 0.35, sheenRoughness: 0.7, sheenColor: "#9aa0ad" }, h: ".00012*nn(vObj*700.)" },
  // 옥스포드: 색실과 흰 실이 바구니처럼 엇갈린 빳빳한 천. tone 은 실 색이 섞여 보이는 정도
  oxford: { o: { roughness: 0.86, sheen: 0.15, sheenRoughness: 0.8, sheenColor: "#aab2c2" }, h: ".00016*nn(vObj*620.)", tone: ".84+.34*nn(vObj*vec3(430.,250.,430.))" },
  knit: { o: { roughness: 0.92, sheen: 0.3, sheenRoughness: 0.8, sheenColor: "#ffffff" }, h: ".00016*nn(vObj*vec3(700.,380.,700.))" },
  fleece: { o: { roughness: 1, sheen: 0.9, sheenRoughness: 0.55, sheenColor: "#3f414c" }, h: ".00045*nn(vObj*330.)" },
  nylon: { o: { roughness: 0.68, sheen: 0.35, sheenRoughness: 0.5, sheenColor: "#9fc0ac" }, h: "0." },
  fur: { o: { roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: "#8a6a50" }, h: ".0030*nn(vObj*vec3(150.,150.,60.))" },
  suede: { o: { roughness: 0.78 }, h: ".00015*nn(vObj*500.)" },
  rubber: { o: { roughness: 0.6 }, h: ".0001*nn(vObj*400.)" }, gloss: { o: { roughness: 0.3 }, h: "0." }, ink: { o: { roughness: 0.42 }, h: "0." }, metal: { o: { roughness: 0.32, metalness: 0.9 }, h: "0." },
};
// 바람. 9초마다 한 번 크게 불고(첫 바람은 장면이 뜨고 2초 뒤) 그 사이에는 잔잔하다. blown 은 그때까지 바람이 지나간 거리
const GW = 2 * Math.PI / 9, gust = t => (0.5 + 0.5 * Math.cos(GW * (t - 1.9))) ** 3, blown = t => { const a = GW * (t - 1.9); return 0.5 * t + 2 * (0.3125 * t + (0.46875 * Math.sin(a) + 0.09375 * Math.sin(2 * a) + 0.0104167 * Math.sin(3 * a)) / GW); };
// 바람에 부푸는 옷자락과 머리카락. uFlow = [여기부터 위는 가만히, 가장 많이 움직이는 아래 끝, 폭(미터), 어긋남]. 몸 바깥쪽으로만 움직여 속옷이나 살을 뚫지 않는다
const FLOW = { left: { shirt: [1.10, 0.62, 0.014], buttons: [1.10, 0.62, 0.014], label: [1.10, 0.62, 0.014], stitch: [1.10, 0.62, 0.014], pants: [0.62, 0.05, 0.007], hair: [0, 0, 0.009] }, right: { jacket: [1.28, 0.78, 0.013], zip: [1.28, 0.78, 0.013], teeth: [1.28, 0.78, 0.013], logo: [1.28, 0.78, 0.013], shorts: [0.92, 0.58, 0.012], hair: [0, 0, 0.009] } };
const flowGLSL = hair => `uniform float uTime,uWind;uniform vec4 uFlow;
float flowH(vec3 q){float w=1.-smoothstep(uFlow.y,uFlow.x,q.y),a=atan(q.x,q.z),p=uFlow.w${hair ? "+aTan.w*9." : ""};w*=w;return w*uFlow.z*(.22+uWind)*(.5+.30*sin(a*5.+q.y*9.-uTime*5.2+p)+.20*sin(a*2.+q.y*4.-uTime*3.1+p*2.));}
vec3 flowD(vec3 q){return vec3(q.x,0.,q.z)/max(.04,length(q.xz))${hair ? "+vec3(.8,0.,0.)" : ""};}\n`;
function clothMat(kind, map) {
  const k = KIND[kind], m = new THREE.MeshPhysicalMaterial({ ...k.o, map: map || null });
  m.onBeforeCompile = s => {
    s.uniforms.uSize = s.uniforms.uSizeF = m.userData.size; s.uniforms.uLo = m.userData.lo;
    s.vertexShader = "attribute vec4 aCol;uniform float uSize;uniform vec3 uLo;varying vec4 vC;varying vec3 vObj;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=aCol;vObj=position*uSize+uLo;");
    s.fragmentShader = "uniform mat3 normalMatrix;uniform float uSizeF;varying vec4 vC;varying vec3 vObj;\n" + NOISE + `float hgt(vec3 q){return ${k.h.replaceAll("vObj", "q")};}\n` + s.fragmentShader
      .replace("#include <map_fragment>", "#include <map_fragment>\n vec3 lin=pow(vC.rgb,vec3(2.2));" + (k.tone ? `lin*=mix(1.,${k.tone},clamp(1.6-length(fwidth(vObj))*330.,0.,1.));` : "") + "diffuseColor.rgb*=lin;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n { float fw=clamp(1.4-length(fwidth(vObj))*260.,0.,1.); if(fw>0.){const vec2 e=vec2(.0009,0.);float h0=hgt(vObj);vec3 g=normalMatrix*(vec3(hgt(vObj+e.xyy),hgt(vObj+e.yxy),hgt(vObj+e.yyx))-h0)/e.x*uSizeF;normal=normalize(normal-fw*(g-normal*dot(g,normal)));} }`)
      .replace("#include <aomap_fragment>", `{ float ao=${kind === "gloss" ? "mix(vC.a,1.,.65)" : k.skin ? "mix(vC.a,1.,.35)" : "vC.a"}; vec3 aoc=${k.skin ? "pow(vec3(ao),vec3(.75,1.15,1.3))" : "vec3(ao)"}; reflectedLight.indirectDiffuse*=aoc*mix(.75,1.12,ao); reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(vec3(1.),aoc,.45); reflectedLight.directSpecular*=ao;
        ${k.skin ? "float wrap=1.-abs(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse+=lin*vec3(.16,.055,.03)*(.35+wrap)*ao;" : ""} }`);
  };
  // 머리카락: 결 방향(aTan)을 따라 가는 골을 내고, 윤기가 결에 수직인 띠로 흐르게 한다
  if (k.hair) { const base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s);
    s.vertexShader = "attribute vec4 aTan;attribute float aU;varying vec4 vT;varying float vU;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=vec4(normalMatrix*aTan.xyz,aTan.w);vU=aU;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec4 vT;varying float vU;vec3 hT;
      float strand(float u,float id,vec3 k){return .5+(nn(vec3(u*7.+id*31.,id*9.,2.))-.5)*.60*k.x+(nn(vec3(u*17.+id*17.,id*5.,7.))-.5)*.34*k.y+(nn(vec3(u*41.,id*3.,11.))-.5)*.2*k.z;}
      float lobe(vec3 T,vec3 H,float e){float d=dot(T,H);return smoothstep(-1.,0.,d)*pow(max(0.,1.-d*d),e*.5);}
      void RE_Direct_Hair(const in IncidentLight L,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial mt,inout ReflectedLight r){
        float nl=dot(n,L.direction),df=clamp(nl*.8+.2,0.,1.); r.directDiffuse+=df*L.color*BRDF_Lambert(mt.diffuseColor);
        vec3 H=normalize(L.direction+v); float g=smoothstep(-.05,.35,nl);
        r.directSpecular+=L.color*g*(vec3(.95,.92,.90)*lobe(normalize(hT+n*.10),H,90.)*.022+mix(vec3(.5),mt.diffuseColor*9.,.6)*lobe(normalize(hT-n*.12),H,18.)*.022); }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Hair
      void main() {`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { hT=normalize(vT.xyz-normal*dot(vT.xyz,normal)); vec3 B=cross(normal,hT); float du=.010;vec3 k=clamp(1.5-fwidth(vU)*vec3(7.,17.,41.)*2.2,0.,1.);float fd=1.,a=strand(vU,vT.w,k),b=strand(vU+du,vT.w,k); normal=normalize(normal-B*(b-a)/du*.085*fd); hT=normalize(hT-normal*dot(hT,normal)+normal*(a-.5)*.22); diffuseColor.rgb*=mix(1.,.62+.76*a,fd); }`); }; }
  { const base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); if (!m.userData.flow) return; s.uniforms.uTime = uTime; s.uniforms.uWind = uWind; s.uniforms.uFlow = m.userData.flow;
    s.vertexShader = s.vertexShader.replace("void main() {", flowGLSL(k.hair) + "void main() {").replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      vec3 fq=position*uSize+uLo,fd=flowD(fq);float fh=flowH(fq);{const vec2 e=vec2(.005,0.);vec3 g=(vec3(flowH(fq+e.xyy),flowH(fq+e.yxy),flowH(fq+e.yyx))-fh)/e.x;objectNormal=normalize(objectNormal-g*dot(fd,objectNormal));}`)
      .replace("vC=aCol;", "transformed+=fd*fh/uSize;vC=aCol;"); }; }
  m.customProgramCacheKey = () => "cloth-" + kind + !!map + !!m.userData.flow; return m;
}

// ── 사람
const teeText = (() => { const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1024, 1024); x.fillStyle = "#23252b"; x.font = "700 62px Helvetica, Arial, sans-serif"; x.textAlign = "center"; x.fillText("MANAGEMENT", 560, 520); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const folk = {};
for (const [who, d] of Object.entries(meta)) {
  const g = new THREE.Group(), head = new THREE.Group(), pivot = new THREE.Vector3(...d.neck); head.position.copy(pivot); g.add(head);
  for (const p of d.parts) {
    if (!p.ni) continue;
    const geo = new THREE.BufferGeometry(), P = new Uint16Array(bin, p.pos, p.nv * 4), N = new Int8Array(bin, p.nor, p.nv * 4);
    geo.setAttribute("position", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(P, 4), 3, 0, true));
    geo.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true));
    geo.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(bin, p.col, p.nv * 4), 4, true));
    if (p.tan !== undefined) { geo.setAttribute("aTan", new THREE.BufferAttribute(new Int8Array(bin, p.tan, p.nv * 4), 4, true)); geo.setAttribute("aU", new THREE.InterleavedBufferAttribute(geo.attributes.position.data, 1, 3, true)); }
    geo.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(bin, p.idx, p.ni) : new Uint16Array(bin, p.idx, p.ni), 1));
    if (p.uv === "tee") { const uv = new Float32Array(p.nv * 2); for (let i = 0; i < p.nv; i++) { const x = P[i * 4] / 65535 * p.size + p.lo[0], y = P[i * 4 + 1] / 65535 * p.size + p.lo[1]; uv.set(N[i * 4 + 2] > 20 ? [(x + 0.17) / 0.34, (y - 0.83) / 0.34] : [0, 0], i * 2); } geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); }
    geo.boundingSphere = new THREE.Sphere(V3(0.5, 0.5, 0.5), 1);
    const m = clothMat(p.mat === "hair" && p.tan === undefined ? "brow" : p.mat, p.uv ? teeText : null); m.userData = { size: { value: p.size }, lo: { value: V3(...p.lo) } };
    const fl = !(p.name === "teeth" && p.mat !== "metal") && FLOW[who][p.name]; if (fl) { let [a, b, amp] = fl; if (p.name === "hair") { let lo = 65535, hi = 0; for (let i = 1; i < P.length; i += 4) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } a = p.lo[1] + hi / 65535 * p.size; b = p.lo[1] + lo / 65535 * p.size; } m.userData.flow = { value: new THREE.Vector4(a, b, amp, who === "left" ? 0 : 2.4) }; }
    const o = new THREE.Mesh(geo, m); o.name = p.name; o.scale.setScalar(p.size); o.position.set(...p.lo); if (p.head) o.position.sub(pivot);
    o.castShadow = !/eyes|smile|brows|mouth|tongue|teeth/.test(p.name); o.receiveShadow = true; (p.head ? head : g).add(o);
  }
  g.position.set(...d.at); g.rotation.y = d.turn; scene.add(g); folk[who] = { g, head };
}

// ── 그림(캔버스) 재질
const tex = (w, h, draw, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const std = o => new THREE.MeshStandardMaterial(o);
const mesh = (geo, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// ── 바닥: 어긋나게 깐 보도블록
{
  const N = 2048, cols = 10, rows = 20, bw = N / cols, bh = N / rows, blocks = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) blocks.push([c * bw + (r % 2) * bw / 2, r * bh, rnd(), rnd()]);
  const each = f => blocks.forEach(b => { f(b[0], b); if (b[0] + bw > N) f(b[0] - N, b); });
  const pal = ["#a88f83", "#b9a392", "#8f7a73", "#c6b29f", "#9c8780", "#ae988b"], grit = Array.from({ length: 52000 }, () => [rnd() * N, rnd() * N, rnd(), rnd()]);
  const map = tex(N, N, x => { x.fillStyle = "#5d564f"; x.fillRect(0, 0, N, N); each((X, b) => { x.fillStyle = pal[b[2] * 6 | 0]; x.beginPath(); x.roundRect(X + 4, b[1] + 4, bw - 8, bh - 8, 7); x.fill(); });
    for (const [a, b, c, d] of grit) { x.fillStyle = c < 0.6 ? `rgba(62,50,52,${0.15 + d * 0.3})` : `rgba(238,226,212,${0.12 + d * 0.3})`; x.beginPath(); x.arc(a, b, 1.2 + d * 3.2, 0, 7); x.fill(); } });
  const bump = tex(N, N, x => { x.fillStyle = "#000"; x.fillRect(0, 0, N, N); each((X, b) => { for (let i = 0; i < 4; i++) { const v = 90 + i * 30 + b[3] * 24 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.roundRect(X + 4 + i * 2, b[1] + 4 + i * 2, bw - 8 - i * 4, bh - 8 - i * 4, 7); x.fill(); } });
    for (const [a, b, c, d] of grit) { x.fillStyle = c < 0.6 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.18)"; x.beginPath(); x.arc(a, b, 1.2 + d * 3, 0, 7); x.fill(); } }, false);
  const SX = 44, SZ = 14, T = 2.2; for (const t of [map, bump]) t.repeat.set(SX / T, SZ / T);
  const m = std({ map, bumpMap: bump, bumpScale: 5, roughness: 0.86 });
  const feet = []; for (const [w, o] of Object.entries(folk)) for (const [x, z] of w === "left" ? [[-0.24, 0.04], [0.19, 0.02]] : [[-0.20, 0.06], [0.23, 0.02]]) { const p = V3(x, 0, z).applyEuler(o.g.rotation).add(o.g.position); feet.push(new THREE.Vector4(p.x, p.z, 0.13, 0.75)); } feet.push(new THREE.Vector4(0, -0.42, 0.24, 0.6));
  m.onBeforeCompile = s => { s.uniforms.uFeet = { value: feet }; s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = "varying vec3 vW;uniform vec4 uFeet[5];\n" + NOISE + s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      float big=nn(vec3(vW.xz*.9,1.))*.6+nn(vec3(vW.xz*2.7,4.))*.4; diffuseColor.rgb*=mix(.74,1.14,big);
      float moss=smoothstep(-1.55,-2.25,vW.z+.5*(nn(vec3(vW.xz*7.,2.))-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.03)*(.5+nn(vec3(vW.xz*60.,2.))),moss*.85);`)
      .replace("#include <aomap_fragment>", "float oc=1.;for(int i=0;i<5;i++){vec2 q=vW.xz-uFeet[i].xy;oc*=1.-uFeet[i].w*exp(-dot(q,q)/(uFeet[i].z*uFeet[i].z));}reflectedLight.indirectDiffuse*=oc;reflectedLight.directDiffuse*=mix(1.,oc,.5);"); };
  const o = mesh(new THREE.PlaneGeometry(SX, SZ), m, 0, 0, -2.45 + SZ / 2); o.rotation.x = -Math.PI / 2; o.castShadow = false;
}

// ── 간판: 사진에서 딴 글자를 두께 있게 세운다
const PPM = 345, UP = 0.33, sy = y => (1060 - y) / PPM + UP;
{
  const g = new THREE.Group(); g.position.set(0, 0, -0.42); scene.add(g);
  const green = std({ color: "#0d4a33", roughness: 0.42, bumpMap: tex(256, 256, x => { x.fillStyle = "#888"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1800; i++) { const v = rnd() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},.16)`; x.beginPath(); x.arc(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 0, 7); x.fill(); } }, false), bumpScale: 0.6 });
  const white = std({ roughness: 0.62, map: tex(1024, 512, (x, w, h) => { x.fillStyle = "#eae7dd"; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const X = rnd() * w, Y = rnd() * h * 0.7, l = 40 + rnd() * 190, q = x.createLinearGradient(0, Y, 0, Y + l); q.addColorStop(0, `rgba(120,105,80,${0.04 + rnd() * 0.10})`); q.addColorStop(1, "rgba(120,105,80,0)"); x.fillStyle = q; x.fillRect(X, Y, 1 + rnd() * 3, l); } }) });
  const ink = std({ color: "#15161b", roughness: 0.5 });
  const outline = i => { const s = new THREE.Shape(), X = [266 - i, 220 - i, 176 - i].map(v => v / PPM), Y = [292 + i, 363 - i, 420 - i, 477 - i].map(sy); s.moveTo(-X[0], Y[0]); s.lineTo(-X[0], Y[1]); s.lineTo(-X[1], Y[1]); s.lineTo(-X[1], Y[2]); s.lineTo(-X[2], Y[2]); s.lineTo(-X[2], Y[3]); s.lineTo(X[2], Y[3]); s.lineTo(X[2], Y[2]); s.lineTo(X[1], Y[2]); s.lineTo(X[1], Y[1]); s.lineTo(X[0], Y[1]); s.lineTo(X[0], Y[0]); s.closePath(); return s; };
  const ex = (s, depth, b = 0.006) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3 });
  const frame = outline(0); frame.holes.push(new THREE.Path(outline(8).getPoints().reverse()));
  mesh(ex(frame, 0.17), green, 0, 0, -0.085, g); const pl = ex(outline(7), 0.13, 0.002); { const p = pl.attributes.position, u = pl.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.6 + 0.5, (p.getY(i) - 1.9) / 0.6); } mesh(pl, white, 0, 0, -0.065, g);
  const bx = (w, h, d, m, x, y, z, r = 0.008) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z, g);
  bx(0.292, sy(569), 0.20, green, 0, sy(569) / 2, 0);                                         // 기둥
  bx(0.292, 0.125, 0.23, green, 0, sy(285), 0); bx(0.292, sy(461) - sy(512), 0.225, green, 0, (sy(461) + sy(512)) / 2, 0);
  const ty = (sy(505) + sy(571)) / 2; bx(1.125, 0.196, 0.15, green, 0, ty, 0.02); bx(1.085, 0.158, 0.16, white, 0, ty, 0.02, 0.004);
  // 글자: 바깥 선과 안쪽 구멍을 가려 묶는다
  const inside = (p, c) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > p[1]) !== (c[j][1] > p[1]) && p[0] < (c[j][0] - c[i][0]) * (p[1] - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
  const put = (cs, z, dep) => { const dp = cs.map((c, i) => cs.filter((o, j) => j !== i && inside(c[0], o)).length), vs = c => c.map(([x, y]) => new THREE.Vector2(x, y + 1060 / PPM + UP));
    cs.forEach((c, i) => { if (dp[i] % 2) return; const s = new THREE.Shape(vs(c)); cs.forEach((o, j) => { if (dp[j] === dp[i] + 1 && inside(o[0], c)) s.holes.push(new THREE.Path(vs(o))); }); mesh(new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0008, bevelSegments: 2 }), ink, 0, 0, z, g); }); };
  put(letters.big, 0.066, 0.014); put(letters.en, 0.066, 0.008); put(letters.town, 0.100, 0.006);
  const b = mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 48), [std({ color: "#c9a35c" }), std({ map: badgeTex, roughness: 0.6 }), std({ color: "#c9a35c" })], (765 - 847) / PPM, ty, 0.104, g); b.rotation.set(Math.PI / 2, Math.PI / 2, 0);
}

// ── 울타리: 나무 기둥과 가로대, 검은 쇠살
const FZ = -2.35;
{
  const grain = (a, b) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const X = rnd() * w, o = 0.05 + rnd() * 0.22; x.strokeStyle = rnd() < 0.6 ? `rgba(${b},${o})` : `rgba(235,215,190,${o * 0.6})`; x.lineWidth = 0.6 + rnd() * 2.2; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + rnd() * 8 - 4, h * 0.3, X + rnd() * 8 - 4, h * 0.7, X + rnd() * 6 - 3, h); x.stroke(); } };
  const s0 = seed, map = tex(256, 1024, grain("#8a7060", "48,34,28")); seed = s0; const bump = tex(256, 1024, grain("#999", "20,20,20"), false), wood = std({ map, bumpMap: bump, bumpScale: 2.5, roughness: 0.9 });
  const iron = std({ color: "#17181b", roughness: 0.45, metalness: 0.35 }), xs = [-14.6, -12.5, -10.4, -8.3, -6.2, -4.1, -2.0, -0.92, 1.18, 2.35, 4.4, 6.5, 8.6, 10.7, 12.8, 14.9];
  for (const x of xs) { mesh(new RoundedBoxGeometry(0.15, 1.14, 0.15, 3, 0.014), wood, x, 0.55, FZ); }
  const rail = new RoundedBoxGeometry(0.075, 32, 0.12, 3, 0.012); { const u = rail.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 20); }
  const r = mesh(rail, wood, 0, 0.99, FZ); r.rotation.z = Math.PI / 2;
  for (const y of [0.80, 0.13]) mesh(new THREE.BoxGeometry(32, 0.032, 0.036), iron, 0, y, FZ + 0.012);
  const n = 284, im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.67, 0.016), iron, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeTranslation((i - n / 2 + 0.5) * 0.112, 0.465, FZ + 0.012)); im.castShadow = im.receiveShadow = true; scene.add(im);
}

let drift = () => {};
// ── 비탈: 잎을 하나하나 붙인 덤불, 풀, 들꽃
const slope = (x, z) => { const t = Math.max(0, FZ - 0.35 - z); return -0.02 - 0.10 * t - 0.028 * t * t; };
// blade: 풀잎처럼 뿌리는 두고 끝만 눕는다(폭은 키에 비례)
const sway = (m, amt, blade = false) => { m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.uniforms.uRustle = uRustle; s.uniforms.uWind = uWind; s.vertexShader = "uniform float uTime,uRustle,uWind;\n" + s.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);vec3 ip=instanceMatrix[3].xyz;
    float w=sin(uTime*1.4+ip.x*1.1+ip.z*.6)+.5*sin(uTime*3.1+ip.x*3.7+ip.y*5.);w=w*(.5+2.2*uWind)+uWind*1.6+uRustle*4.*sin(uTime*17.+ip.x*7.+ip.y*9.);w*=${amt}${blade ? "*position.y*position.y*length(instanceMatrix[1].xyz)" : ""};mvPosition.x+=w;mvPosition.y-=abs(w)*.3;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`); }; return m; };
{
  const gnd = new THREE.PlaneGeometry(60, 16, 90, 40); gnd.rotateX(-Math.PI / 2); gnd.translate(0, 0, FZ - 8.1); { const p = gnd.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, slope(p.getX(i), p.getZ(i)) - 0.03); gnd.computeVertexNormals(); }
  mesh(gnd, std({ color: "#3d5a22", roughness: 1 })).castShadow = false;
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.27, 0.28, 0.08, 0.29, 0.62, 0.06, 0, 1, -0.10, -0.29, 0.62, 0.06, -0.27, 0.28, 0.08], 3)); leaf.setIndex([0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4]); leaf.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0, 0.2, 1, -0.4, 0, 1, -0.4, 0, 1], 3));
  const bushes = [];
  const bush = (x, z, r, h, tone) => bushes.push([x, slope(x, z) + h * 0.45, z, r, h * 0.6, tone]);
  for (let i = 0; i < 46; i++) { const x = -7 + i * 0.31 + rnd() * 0.3, right = Math.max(0, Math.min(1, (x - 0.7) / 1.0)); bush(x, -3.5 - rnd() * 1.2, 0.36 + rnd() * 0.22, 0.75 + rnd() * 0.35 + right * 0.55, rnd()); }
  for (let i = 0; i < 30; i++) { const x = 0.95 + rnd() * 4.4; bush(x, -4.3 - rnd() * 1.4, 0.5 + rnd() * 0.3, 1.75 + rnd() * 0.65 + Math.min(1, (x - 0.9) * 0.6) * 0.45, rnd()); }
  for (let i = 0; i < 40; i++) bush(-9 + rnd() * 18, -5.5 - rnd() * 5, 0.7 + rnd() * 0.5, 1.2 + rnd() * 0.7, rnd());
  const per = LITE ? 420 : 1350, count = b => Math.round(per * Math.min(2.4, Math.max(0.6, b[3] * (b[4] + b[3]) / 0.42))), im = new THREE.InstancedMesh(leaf, sway(std({ roughness: 0.62, side: THREE.DoubleSide }), "0.008"), bushes.reduce((a, b) => a + count(b), 0)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), Zp = V3(0, 0, 1), d = V3(), pos = V3();
  let k = 0; const A = new THREE.Color("#2f5320"), B = new THREE.Color("#8fae3f"), C2 = new THREE.Color("#4d7f38");
  for (const b of bushes) for (let i = 0, n = count(b), [x, y, z, r, h, tone] = b; i < n; i++) {
    d.set(rnd() * 2 - 1, rnd() * 2 - 0.9, rnd() * 2 - 0.7); if (d.lengthSq() > 1.1) d.normalize(); d.normalize();
    const lump = 0.76 + 0.26 * Math.abs(Math.sin(d.x * 5 + tone * 9) * Math.sin(d.y * 6 + tone * 5) * Math.cos(d.z * 4)) + rnd() * 0.10; pos.set(x + d.x * r * lump, y + d.y * h * lump, z + d.z * r * lump);
    const nrm = d.clone().add(V3(rnd() - 0.5, rnd() - 0.1, rnd() - 0.5).multiplyScalar(0.9)).normalize(); q.setFromUnitVectors(Zp, nrm).multiply(new THREE.Quaternion().setFromAxisAngle(Zp, rnd() * 6.28)); const s = 0.046 + rnd() * 0.036; M.compose(pos, q, V3(s, s, s)); im.setMatrixAt(k, M);
    c.copy(A).lerp(tone < 0.5 ? B : C2, Math.max(0, Math.min(1, (d.y * 0.5 + 0.45) * (lump - 0.45) * 1.5 + rnd() * 0.25))); im.setColorAt(k++, c); }
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  const core = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), std({ color: "#2a451c", roughness: 1 }), bushes.length); bushes.forEach(([x, y, z, r, h], i) => core.setMatrixAt(i, M.compose(V3(x, y, z), new THREE.Quaternion(), V3(r * 0.7, h * 0.72, r * 0.7)))); scene.add(core);
  // 풀
  const bl = new THREE.BufferGeometry(); bl.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.5, 0.10, 0.36, 0.5, 0.10, 0, 1, 0.38], 3)); bl.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.9, 0.4], 3)); bl.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const n = LITE ? 7000 : 15000, gr = new THREE.InstancedMesh(bl, sway(std({ roughness: 0.7, side: THREE.DoubleSide }), "0.085", true), n), E = new THREE.Euler(), G1 = new THREE.Color("#4d7a22"), G2 = new THREE.Color("#b5cc52");
  for (let i = 0; i < n; i++) { const near = i < n * 0.16, x = -7 + rnd() * 14, z = near ? FZ + 0.10 - rnd() * 0.2 : FZ - 0.12 - Math.pow(rnd(), 1.3) * 1.8, h = near ? 0.05 + rnd() * 0.10 : (0.16 + rnd() * 0.34); q.setFromEuler(E.set((rnd() - 0.5) * 0.6, rnd() * 6.28, (rnd() - 0.5) * 0.5)); gr.setMatrixAt(i, M.compose(V3(x, near ? 0 : slope(x, z), z), q, V3(0.010 + rnd() * 0.010, h, h))); gr.setColorAt(i, c.copy(G1).lerp(G2, rnd())); }
  gr.receiveShadow = true; gr.frustumCulled = false; scene.add(gr);
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), sway(std({ roughness: 0.7 }), "0.011"), 220); for (let i = 0; i < 220; i++) { const x = -5 + rnd() * 10, z = FZ - 0.3 - rnd() * 1.1, s = 0.010 + rnd() * 0.012; fl.setMatrixAt(i, M.compose(V3(x, slope(x, z) + 0.28 + rnd() * 0.34, z), q.identity(), V3(s, s * 0.7, s))); fl.setColorAt(i, c.set(["#f2c230", "#f2c230", "#e7a7bd", "#ffffff", "#b58ac9"][rnd() * 5 | 0])); } fl.frustumCulled = false; scene.add(fl);
  // 바람에 날아가는 잎. 두 사람 앞뒤로만 지나가고, 처음에는 모두 화면 왼쪽 밖에 있다가 첫 바람에 들어온다
  const nf = LITE ? 18 : 26, fly = new THREE.InstancedMesh(leaf, std({ roughness: 0.6, side: THREE.DoubleSide }), nf), F = Array.from({ length: nf }, (_, i) => ({ x: rnd() * 7, z: i % 3 ? -0.75 - rnd() * 1.2 : 0.85 + rnd() * 1.1, y: 0.35 + rnd() * 2.1, v: 0.8 + rnd() * 0.45, p: rnd() * 6.28, s: 0.050 + rnd() * 0.026 }));
  F.forEach((_, i) => fly.setColorAt(i, c.set(["#7ea23a", "#a9bd4a", "#d9b440", "#5f8a35", "#cf8a3a"][i % 5]))); fly.castShadow = true; fly.frustumCulled = false; scene.add(fly);
  drift = t => { const D = blown(t); F.forEach((f, i) => { const x = -9 + (f.x + D * f.v) % 14; q.setFromEuler(E.set(D * 2.6 * f.v + f.p, D * 1.7 + f.p * 2, f.p + 0.7 * Math.sin(t * 2.3 + f.p))); fly.setMatrixAt(i, M.compose(V3(x, Math.max(0.05, f.y + 0.20 * Math.sin(t * 1.3 + f.p) + 0.06 * Math.sin(t * 3.9 + f.p * 3)), f.z), q, V3(f.s, f.s, f.s))); }); fly.instanceMatrix.needsUpdate = true; };
  // 길 굽음 표지
  const st = new THREE.Group(); st.position.set(-1.42, 0, FZ - 0.75); scene.add(st); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 12), std({ color: "#d9d9d6" }), 0, 0.1, 0, st);
  mesh(new RoundedBoxGeometry(0.17, 0.22, 0.012, 3, 0.005), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? std({ roughness: 0.5, map: tex(170, 220, x => { x.fillStyle = "#f4f2ee"; x.fillRect(0, 0, 170, 220); x.fillStyle = "#d3202c"; x.beginPath(); x.moveTo(95, 25); x.lineTo(145, 25); x.lineTo(80, 110); x.lineTo(145, 195); x.lineTo(95, 195); x.lineTo(28, 110); x.fill(); }) }) : std({ color: "#ddd" })), 0, 0.47, 0.018, st);
}

// ── 먼 풍경: 숲 비탈 → 도카치 평야의 밭 → 아지랑이
{
  const g = new THREE.PlaneGeometry(9000, 7000, 180, 220); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, h1 = (x, z) => Math.sin(x * 0.0061 + 1.3) * Math.cos(z * 0.0047 + x * 0.002) * 0.5 + Math.sin(x * 0.017 + z * 0.011) * 0.25 + Math.sin(x * 0.041 - z * 0.03) * 0.12;
  for (let i = 0; i < p.count; i++) { const u = (3500 - p.getZ(i)) / 7000, z = -14 - 6800 * u ** 2.6, x = p.getX(i) * (0.03 + 0.97 * u ** 1.3), t = -z;
    let y = -4 - 118 * (1 - Math.exp(-t / 210)); y += h1(x, z) * 26 * Math.exp(-(((t - 330) / 260) ** 2)) * Math.min(1, t / 90);
    const L = Math.exp(-(((x + 330 + t * 0.10) / 270) ** 2)) * Math.exp(-(((t - 1050) / 300) ** 2)); y += L * (74 + 22 * h1(x * 2.4, z * 2)); const L2 = Math.exp(-(((x + 900) / 520) ** 2)) * Math.exp(-(((t - 2100) / 420) ** 2)); y += L2 * (105 + 30 * h1(x * 1.3, z)); p.setXYZ(i, x, y, z); }
  g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE } }, vertexShader: "varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: NOISE + `uniform vec3 uSun,uHaze;varying vec3 w,n;
    void main(){ vec3 N=normalize(n); float t=-w.z, hi=smoothstep(-112.,-96.,w.y);
      vec2 q=mat2(.94,.34,-.34,.94)*w.xz; vec2 cs=vec2(150.,250.); q.x+=step(.5,fract(floor(q.y/cs.y)*.5))*60.; vec2 id=floor(q/cs),f=fract(q/cs); float r=hh(vec3(id,1.)),r2=hh(vec3(id,7.));
      vec3 c=r<.24?vec3(.34,.50,.16):r<.46?vec3(.55,.62,.24):r<.62?vec3(.72,.64,.34):r<.78?vec3(.24,.42,.17):r<.9?vec3(.46,.58,.30):vec3(.44,.52,.24); c*=.88+.24*r2; c*=.96+.06*sin(q.x*.9)*smoothstep(1200.,200.,t);
      float aa=fwidth(q.y/cs.y)*1.2; float ln=max(smoothstep(.055+aa,.03,f.y)*step(.35,r2),smoothstep(.05+fwidth(f.x),.03,f.x)*step(.62,r)); c=mix(c,vec3(.09,.20,.11),ln*.9*exp(-t/2600.));
      float wood=smoothstep(.66,.72,nn(vec3(w.xz*.004,3.))); float fn=nn(w*vec3(.35,.35,.35))*.6+nn(w*1.1)*.4; vec3 forest=mix(vec3(.05,.13,.06),vec3(.20,.34,.12),fn); c=mix(c,forest,max(hi,wood*.85));
      float sh=.42+.75*max(dot(N,uSun),0.); c*=sh*1.12;
      float cl=smoothstep(.50,.66,nn(vec3(w.xz*.0021,9.))); c*=mix(1.,.72,cl*(1.-hi*.4));
      float hz=1.-exp(-t/5200.); hz=mix(hz,1.,smoothstep(4200.,6700.,t)); c=mix(c,mix(vec3(.36,.60,.78),pow(uHaze,vec3(1.)),smoothstep(900.,5200.,t)),hz*.90); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace("#include", "\n#include").replace("fragment>", "fragment>\n"), toneMapped: false });
  scene.add(new THREE.Mesh(g, m));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: skyTex }, uHaze: { value: HAZE } }, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D t;uniform vec3 uHaze;varying vec3 d;void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z),e=asin(n.y);vec2 u=vec2(a/2.61799+.5,(e+.034907)/.46361);vec3 c=texture2D(t,clamp(vec2(1.-abs(1.-abs(u.x)),u.y),.001,.999)).rgb;c=mix(uHaze,c,smoothstep(-.004,.03,n.y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  dome.renderOrder = -1; scene.add(dome);
}

// ── 시점: 강릉 장면과 같다. 마우스가 있을 때만 기울고 가만두면 멈춰 있다. 이 장면만 따로 열면 끌어서 옆까지 돌 수 있고, 두 번 누르면 처음 자리로
const R = HOME.clone().sub(LOOK), rad = R.length(), pit0 = Math.asin(R.y / rad), cl = (v, a = 1) => Math.max(-a, Math.min(a, v));
const tgt = { x: 0, y: 0 }, held = { x: 0, y: 0 }, cur = { x: 0, y: 0 }; const zoomK = { to: 1, now: 1 }; let drag = null;   // zoomK: 각도 폭 배율(SEEN 상세가 보내 준다)
const LIM = 1.0;   // 끌어서 도는 최대 각도(라디안)
const place = (yaw, pit) => { const p = pit0 + pit, d = rad * (1 - 0.04 * Math.abs(yaw)); cam.position.set(LOOK.x + d * Math.cos(p) * Math.sin(yaw), LOOK.y + d * Math.sin(p), LOOK.z + d * Math.cos(p) * Math.cos(yaw)); cam.lookAt(LOOK); };
const wild = { seen: 0, act: null, first: Q.get("act")?.split(",").map(Number) || [0, 0, 0].map(() => Q.has("still") ? 0 : Math.floor(Math.random() * 3)) };   // first: 여우·사슴·곰의 첫 동작(0~2). 볼 때마다 다르게, ?act=2,0,1 로 정할 수 있다. seen: 여우가 앞에 있을 때 두 사람이 살짝 내려다보는 정도
const pose = (t, yaw, pit) => { uTime.value = t; uWind.value = 0.18 + 0.82 * gust(t); drift(t); wild.act?.(t); let i = 0; for (const { g, head } of Object.values(folk)) { const f = t + i * 1.9; g.scale.set(1, 1 + 0.0022 * Math.sin(f * 1.7), 1); g.rotation.z = 0.006 * Math.sin(f * 0.8); head.rotation.set(-pit * 0.35 + 0.16 * wild.seen + 0.012 * Math.sin(f * 0.9), cl(yaw, 0.5) * 0.28, 0.022 * Math.sin(f * 0.8 + 0.6)); i++; } };
const wildReady = import(url("animals.js")).then(m => m.loadAnimals({ THREE, scene, clothMat, slope, url, wild })).then(() => { renderer.compileAsync?.(scene, cam); });   // 첫 동물이 나올 때 멈칫하지 않게 미리 준비한다
if (Q.has("still")) {
  await wildReady;
  const n = k => Q.get(k)?.split(",").map(Number), v = n("v") || [0, 0]; place(v[0], v[1]); pose(parseFloat(Q.get("t")) || 0, v[0], v[1]);
  if (n("cam")) { cam.position.set(...n("cam")); if (n("fov")) { cam.fov = n("fov")[0]; cam.updateProjectionMatrix(); } cam.lookAt(...n("look")); }
  if (Q.has("hide")) scene.traverse(o => { if (Q.get("hide").split(",").includes(o.name)) o.visible = false; });
  renderer.render(scene, cam);
} else {
  const aim = e => { const r = canvas.getBoundingClientRect(); tgt.x = cl((e.clientX - r.left) / r.width * 2 - 1); tgt.y = cl((e.clientY - r.top) / r.height * 2 - 1); };
  addEventListener("pointermove", e => { if (drag) { held.x = cl(drag.hx - (e.clientX - drag.x) / canvas.clientWidth * 1.9, LIM); held.y = cl(drag.hy + (e.clientY - drag.y) / canvas.clientHeight * 0.8, 0.22); } else if (e.pointerType === "mouse") aim(e); });
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, hx: held.x, hy: held.y }; canvas.setPointerCapture(e.pointerId); });
  for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, e => { drag = null; if (e.pointerType !== "mouse") held.x = held.y = 0; });
  canvas.addEventListener("dblclick", () => { held.x = held.y = 0; });
  document.documentElement.addEventListener("pointerleave", () => { tgt.x = tgt.y = 0; });
  addEventListener("message", e => { if (e.origin === location.origin && e.data?.type === "tilt") { tgt.x = cl(e.data.x); tgt.y = cl(e.data.y); if (e.data.k) zoomK.to = e.data.k; } });
  // SEEN 상세가 휴대폰에서 꽉 찬 화면일 때만 보낸다. 톡 칠 때마다 다음 동물이 5초 빨리 온다
  addEventListener("message", e => { if (e.origin === location.origin && e.data?.type === "tap" && !calm && wild.hurry?.(5)) uRustle.value = 1; });
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let last = performance.now(), t = 0;
  const tick = now => { if (LITE && now - last < 30) { requestAnimationFrame(tick); return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!calm) t += dt; uRustle.value = uRustle.value < 0.01 ? 0 : uRustle.value * Math.exp(-dt * 3.2);
    const k = 1 - Math.exp(-dt * 3.7); zoomK.now += (zoomK.to - zoomK.now) * k; const x = held.x + tgt.x * 0.07 * zoomK.now, y = held.y - tgt.y * 0.02 * zoomK.now; cur.x += (cl(x, LIM) - cur.x) * k; cur.y += (y - cur.y) * k;
    place(cur.x, Math.max(-0.12, cur.y)); pose(t, cur.x, cur.y); renderer.render(scene, cam); if (!window.__ready) { window.__ready = true; parent !== window && parent.postMessage({ type: "ready" }, location.origin); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
window.__stage = { scene, cam, renderer, folk, THREE, wild, uRustle }; if (Q.has("still")) window.__ready = true;

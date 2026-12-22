// Cảnh bay vượt: nhân vật lao trong đường hầm kính giữa vũ trụ; máy quay bắt đầu sau lưng rồi vòng ra trước mặt.
// Nhân vật đứng yên ở gốc, đường hầm và sao chạy ngược lại — độ cong tính trong shader nên không phải dựng lại hình.
import * as THREE from "three";
import { buildMascot, jump, perform } from "./mascots.js";
import { dress } from "./clothes.js";

const LEN = 90, GATE = 11;
const bendAt = (t) => [Math.sin(t * 0.9) * 0.006 + Math.sin(t * 2.1) * 0.002, Math.cos(t * 0.75) * 0.0045];
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** `ms` thời gian bay, `onGate(k)` mỗi khi lao qua một cổng, `onEnd` khi tới nơi. Trả về hàm dừng. */
export function warp(canvas, { id, item, ms, gates, onGate, onEnd }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }), scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); scene.background = new THREE.Color("#140a3c"); scene.fog = new THREE.Fog("#140a3c", 30, 95);
  scene.add(new THREE.HemisphereLight("#dbe6ff", "#7a4ad0", 2.1)); const sun = new THREE.DirectionalLight("#fff0d0", 2.6); scene.add(sun);
  const bend = { value: new THREE.Vector2() }, time = { value: 0 }, run = { value: 0 };
  const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { bend, time, run },
    vertexShader: "uniform vec2 bend; varying vec2 vUv; varying float vZ; varying vec3 vN; varying vec3 vE; void main(){ vUv=uv; vec3 p=position; vZ=p.z; p.xy+=bend*p.z*p.z; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }",
    fragmentShader: "uniform float run; uniform float time; varying vec2 vUv; varying float vZ; varying vec3 vN; varying vec3 vE; void main(){ float a=vUv.x*6.2831853; float rim=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.); float s=vZ+run; float hoop=smoothstep(.93,1.,sin(s*1.142)*.5+.5); float swirl=smoothstep(.55,1.,sin(a*3.+s*.34)*.5+.5); float dash=smoothstep(.985,1.,sin(a*14.)*.5+.5)*smoothstep(.2,.9,sin(s*.8+floor(vUv.x*14.)*2.1)*.5+.5); vec3 c=mix(vec3(.30,.16,.95),vec3(.10,.72,1.),sin(s*.05+a)*.5+.5); vec3 o=c*(.16+rim*.5)+c*swirl*.34+vec3(1.,.72,.95)*hoop*.30+vec3(.8,.97,1.)*dash*.9; float far=smoothstep(45.,8.,abs(vZ)); gl_FragColor=vec4(o*far,1.); }" });
  const tubeGeo = new THREE.CylinderGeometry(3, 3, LEN, 72, 160, true).rotateX(Math.PI / 2); scene.add(new THREE.Mesh(tubeGeo, glass));
  // Cổng vàng: mỗi step một cổng.
  const gold = new THREE.MeshStandardMaterial({ color: "#ffc63d", emissive: "#ff8a1f", emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.3 }), gateGeo = new THREE.TorusGeometry(2.78, 0.17, 16, 72), bulb = new THREE.SphereGeometry(0.2, 18, 12), bulbMat = new THREE.MeshBasicMaterial({ color: "#fff6cf" });
  const rings = Array.from({ length: 8 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(gateGeo, gold)); for (let i = 0; i < 10; i += 1) { const b = new THREE.Mesh(bulb, bulbMat); b.position.set(Math.cos(i * 0.628) * 2.62, Math.sin(i * 0.628) * 2.62, 0); g.add(b); } scene.add(g); return g; });
  // Vệt sáng lao ngược và hành tinh bên ngoài ống.
  const N = 420, streak = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 2.4), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 }), N), seeds = Array.from({ length: N }, (_, i) => { const a = i * 2.399963, r = i % 4 ? 5 + ((i * 7.13) % 22) : 1.5 + ((i * 3.7) % 1); return [Math.cos(a) * r, Math.sin(a) * r, (i * 17.31) % LEN]; }); const tint = ["#ffffff", "#8fe6ff", "#ffb3e6", "#ffe08a"].map((c) => new THREE.Color(c)); seeds.forEach((_, i) => streak.setColorAt(i, tint[i % 4])); streak.frustumCulled = false; scene.add(streak);
  const load = new THREE.TextureLoader(), planets = ["planet-1", "planet-2", "planet-3", "twins", "bug", "pilot", "gap", "flash"].map((n, i) => { const map = load.load(`/edu/world/${n}.webp`); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.scale.setScalar(i < 3 ? 6 : 8); const a = i * 2.2 + 0.4; s.userData = { x: Math.cos(a) * (9 + (i % 3) * 2.5), y: Math.sin(a) * (8 + (i % 2) * 2), z: i * 11.3 }; scene.add(s); return s; });
  const soft = (stops) => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, v]) => g.addColorStop(o, v)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (map, s, opacity = 1) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity, fog: false })); o.scale.setScalar(s); scene.add(o); return o; };
  const halo = add(soft([[0, "rgba(255,250,220,1)"], [0.22, "rgba(255,214,110,.85)"], [0.5, "rgba(255,130,60,.32)"], [1, "rgba(255,90,60,0)"]]), 6.4), dawn = add(soft([[0, "#ffffff"], [0.3, "rgba(255,240,190,.9)"], [1, "rgba(255,190,90,0)"]]), 10);
  // Đuôi lửa: ba dải thuôn sau lưng.
  const tails = [["#ff8a2e", 0.62, 7], ["#ffd65c", 0.42, 5.4], ["#ffffff", 0.2, 3.8]].map(([c, r, l]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); scene.add(m); return m; });
  const m = buildMascot(id); dress(m, item); const body = new THREE.Group(); m.position.y = -0.62; body.add(m); scene.add(body);
  const mat = new THREE.Matrix4(); let raf = 0, dead = false, first = 0, last = 0, dist = 0, passed = 0, hopped = false;
  const size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; gl.setSize(w, h, false); eye.aspect = w / h; eye.fov = w < h ? 70 : 52; eye.updateProjectionMatrix(); };
  const fit = new ResizeObserver(size); fit.observe(canvas); size();
  const total = gates * GATE + 6;
  const draw = (now) => {
    if (dead) return; first ||= now; const at = now - first, t = at / 1000, dt = Math.min(0.033, (now - last) / 1000 || 0.016), p = Math.min(1, at / ms); last = now;
    const was = dist; dist = total * (p < 0.5 ? 2 * p * p * 0.86 + 0.14 * p : 1 - (2 * (1 - p) ** 2 * 0.86 + 0.14 * (1 - p))); const speed = Math.min(1, (dist - was) / dt / 40), [bx, by] = bendAt(t); bend.value.set(bx, by); time.value = t; run.value = dist;
    const curve = (z) => [bx * z * z, by * z * z];
    rings.forEach((g, i) => { const z = i * GATE - (dist % GATE) - 22, k = Math.round((dist + z) / GATE); g.visible = k >= 1 && k <= gates; const [x, y] = curve(z); g.position.set(x, y, z); g.rotation.z = t * 0.7; g.scale.setScalar(z < 0 && z > -7 ? 1 + 0.16 * Math.sin((-z / 7) * Math.PI) : 1); });
    const through = Math.min(gates, Math.floor(dist / GATE)); while (passed < through) { passed += 1; onGate?.(passed); body.userData.kick = 1; }
    seeds.forEach(([x, y, z0], i) => { const z = LEN / 2 - ((z0 + dist * (i % 4 ? 1.35 : 1.8)) % LEN), [cx, cy] = curve(z); mat.makeScale(1, 1, 0.3 + speed * 2.6).setPosition(x + cx, y + cy, z); streak.setMatrixAt(i, mat); }); streak.instanceMatrix.needsUpdate = true;
    planets.forEach((s) => { const z = 46 - ((s.userData.z + dist * 0.8) % 92), [cx, cy] = curve(z); s.position.set(s.userData.x + cx, s.userData.y + cy, z); });
    body.userData.kick = Math.max(0, (body.userData.kick || 0) - dt * 2.4); const kick = body.userData.kick;
    // Bay nghiêng theo khúc cua, xoay một vòng giữa đường.
    const roll = smooth(0.56, 0.72, p) * Math.PI * 2; body.position.set(Math.sin(t * 1.7) * 0.28, Math.sin(t * 2.3) * 0.16, 0); body.rotation.set(0.42 * (1 - smooth(0.86, 1, p)), 0, -bx * 34 + roll, "ZXY"); body.scale.setScalar(1.12 + kick * 0.1);
    if (p > 0.86 && !hopped) { hopped = true; jump(m, 0.5); }
    perform(m, t, dt, { gesture: p < 0.86 ? "fly" : "cheer", mood: "joy" });
    const back = [0, 0.15, -1.1]; halo.position.set(body.position.x + back[0], body.position.y + back[1], back[2]); halo.scale.setScalar(5.6 + kick * 3 + Math.sin(t * 17) * 0.25); tails.forEach((c, i) => { c.position.set(body.position.x, body.position.y + 0.05, -0.35); c.rotation.set(-0.06, 0, 0); c.scale.set(1 + kick * 0.5, 1 + kick * 0.5, 0.25 + speed * 1.1 + Math.sin(t * 40 + i) * 0.06); });
    dawn.position.set(...curve(44), 44); dawn.scale.setScalar(8 + smooth(0.6, 1, p) * 60);
    // Sau lưng → sườn → trước mặt.
    const a = Math.PI * (1 - smooth(0.12, 0.5, p)) + 0.34 * Math.sin(t * 0.9) * smooth(0.5, 0.7, p), far = 5.6 - smooth(0.12, 0.3, p) * 1.0 + smooth(0.3, 0.5, p) * 0.9 - smooth(0.86, 1, p) * 1.3; const side = Math.min(2.35, Math.abs(Math.sin(a)) * far) * Math.sign(Math.sin(a)); eye.position.set(side, 0.75 + Math.sin(a) * 0.35, Math.cos(a) * far); eye.position.x += Math.sin(t * 31) * 0.02 * speed + kick * Math.sin(t * 60) * 0.05; eye.lookAt(body.position.x * 0.6, 0.1, 0); eye.rotateZ(-bx * 16); sun.position.copy(eye.position).add(new THREE.Vector3(1.5, 3, 0));
    gl.render(scene, eye);
    if (p < 1) raf = requestAnimationFrame(draw); else onEnd?.();
  };
  raf = requestAnimationFrame(draw);
  return () => { dead = true; cancelAnimationFrame(raf); fit.disconnect(); scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); gl.dispose(); gl.forceContextLoss(); };
}

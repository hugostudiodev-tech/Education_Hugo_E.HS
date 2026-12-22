// The film and the voyage of Hugo Lab: a drop falls, a galaxy opens, twelve comets burst into twelve friends, they fly
// into a phone, light a fire there, visit three planets above it and wait at a gate. `film.js` directs the opening;
// after it the page's scroll is the throttle. Additive sprites and small shaders only, no post-processing.
import * as THREE from "three";
import { buildMascot, COLORS, jump, kick, perform, ZODIAC } from "./mascots";
import { direct, FILM } from "./film";
import { createLens } from "./lens";
import { beat } from "./voices";

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const PLANETS = [
  { at: [0, 17, -46], r: 1.45, colors: ["#ff8f3c", "#ffe08a", "#c2387a"] },
  { at: [0, 34, -52], r: 1.45, colors: ["#1fbf8f", "#d6ff9c", "#0f5f9e"] },
  { at: [0, 51, -58], r: 1.45, colors: ["#b14bff", "#ffb3ec", "#3a1fb0"] },
];
const PHONE = -36, GATE = new THREE.Vector3(0, 69, -64);
const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;

function glow(size = 128, stops = [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.55)"], [0.45, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]]) {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([at, color]) => g.addColorStop(at, color)); x.fillStyle = g; x.fillRect(0, 0, size, size); return new THREE.CanvasTexture(c);
}
const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };


export function createGalaxy(canvas, { still = false, onCue = () => {}, onEnd = () => {} } = {}) {
  let W = innerWidth, H = innerHeight; const phone = Math.min(W, H) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.6); renderer.setPixelRatio(dpr); renderer.setClearColor("#05031a");
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 160), random = seeded(12), dot = glow(), time = { value: 0 }, lens = createLens(renderer, phone ? 2 : 4), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const hemi = new THREE.HemisphereLight("#cfd8ff", "#5a2fc0", 1.35), key = new THREE.DirectionalLight("#fff0dc", 2.7), fireLight = new THREE.PointLight("#ff8a2e", 0, 9, 1.6); scene.add(hemi, key, key.target, fireLight);

  /* Nebula: painted once into a small panorama, then only a textured shell. */
  const paper = new THREE.WebGLRenderTarget(phone ? 1024 : 2048, phone ? 512 : 1024, { depthBuffer: false, type: THREE.HalfFloatType });
  { const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 u;${NOISE}
    void main(){float a=(u.x-.5)*6.28318,b=(u.y-.5)*3.14159;vec3 d=vec3(cos(b)*sin(a),sin(b),-cos(b)*cos(a));
      vec3 q=vec3(fbm(d*2.1),fbm(d*2.1+5.2),fbm(d*2.1+9.7));float f=fbm(d*2.4+q*2.2),g=fbm(d*4.6+q*1.6+3.);
      float band=exp(-pow((d.y+.42*d.x+.14*sin(a*2.))*1.9,2.)),ridge=1.-abs(2.*fbm(d*3.3+q*2.6)-1.);ridge=pow(max(0.,ridge),5.);
      vec3 c=vec3(.0016,.0018,.009)+vec3(.012,.006,.05)*band;
      c+=vec3(.36,.035,.42)*pow(smoothstep(.4,.82,f),2.)*(.12+1.1*band);c+=vec3(.01,.2,.38)*pow(smoothstep(.42,.8,g),2.)*(.16+.95*band);c+=vec3(1.,.3,.1)*pow(smoothstep(.48,.82,f*g*2.1),2.)*band*.8;c+=vec3(.5,.62,1.)*ridge*band*.16;
      c*=mix(1.,.1,pow(smoothstep(.44,.72,fbm(d*4.1-q*1.3)),1.4)*band);
      gl_FragColor=vec4(c,1.);}` })), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); renderer.setRenderTarget(paper); renderer.render(new THREE.Scene().add(quad), flat); renderer.setRenderTarget(null); quad.geometry.dispose(); quad.material.dispose(); }
  const shell = new THREE.Mesh(new THREE.SphereGeometry(120, 40, 24).scale(-1, 1, 1), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { map: { value: paper.texture }, open: { value: 1 }, tint: { value: new THREE.Color("#ffffff") }, dye: { value: 0 } }, vertexShader: "varying vec2 u;varying float back;void main(){u=uv;back=acos(clamp(-normalize(position).z,-1.,1.))/3.14159;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D map;uniform float open,dye;uniform vec3 tint;varying vec2 u;varying float back;void main(){float e=open*1.25-back,ring=exp(-pow(e*26.,2.))*(1.-open);vec3 sky=texture2D(map,u).rgb;sky=mix(sky,dot(sky,vec3(.4,.35,.45))*tint*1.7,dye)*.72;gl_FragColor=vec4(sky*smoothstep(0.,.14,e)+vec3(.12,.4,.62)*ring*smoothstep(0.,.05,open),1.);}" })); shell.renderOrder = -10; scene.add(shell);

  let far; { const n = phone ? 900 : 1800, p = new Float32Array(n * 3), c = new Float32Array(n * 3), tone = new THREE.Color(); for (let i = 0; i < n; i += 1) { const u = random() * 2 - 1, a = random() * 6.283, q = Math.sqrt(1 - u * u) * 110; p.set([Math.cos(a) * q, u * 110, Math.sin(a) * q], i * 3); tone.set(["#ffffff", "#bcd4ff", "#ffe0b8"][i % 3]).multiplyScalar(0.25 + random() ** 3 * 0.75).toArray(c, i * 3); }
    far = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(p, 3)).setAttribute("color", new THREE.BufferAttribute(c, 3)), new THREE.PointsMaterial({ size: 4.4 * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); far.renderOrder = -9; far.frustumCulled = false; shell.add(far); }

  /* Spiral galaxy: every star keeps its own orbit, the inner ones faster. */
  const N = phone ? 15000 : 34000, arm = new Float32Array(N * 3), tint = new Float32Array(N * 3), warm = new THREE.Color("#ffd9a0"), rose = new THREE.Color("#ff6fb8"), ice = new THREE.Color("#6fb6ff"), c0 = new THREE.Color();
  for (let i = 0; i < N; i += 1) { const r = 0.5 + random() ** 1.6 * 13, k = i % 4, a = (k / 4) * Math.PI * 2 + r * 0.52 + (random() - 0.5) * (0.35 + 1.5 / r) * 1.1; arm.set([r, a, (random() - 0.5) * (0.24 + 1.6 * Math.exp(-r * 0.6))], i * 3); c0.copy(warm).lerp(k % 2 ? rose : ice, clamp(r / 6 + (random() - 0.5) * 0.3, 0, 1)).multiplyScalar(0.35 + random() ** 4 * 3.4).toArray(tint, i * 3); }
  const starry = new THREE.BufferGeometry(); starry.setAttribute("position", new THREE.BufferAttribute(arm, 3)); starry.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
  const px = { value: 1 }, spiral = new THREE.Points(starry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time, px, map: { value: dot }, grow: { value: 1 } }, vertexShader: "attribute vec3 tint;uniform float time,px,grow;varying vec3 c;void main(){float a=position.y+time*.42/(1.2+position.x);vec4 v=modelViewMatrix*vec4(vec3(cos(a+(1.-grow)*3.)*position.x,position.z,sin(a+(1.-grow)*3.)*position.x)*grow,1.);float tw=.75+.25*sin(time*2.+position.y*40.);c=tint*tw*min(1.,grow*1.6);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*(.05+.06*fract(position.y*17.))/-v.z,1.2,26.);}", fragmentShader: "uniform sampler2D map;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(map,gl_PointCoord).a*1.25,1.);}" })); spiral.frustumCulled = false; spiral.position.set(0, -0.4, -7); spiral.rotation.set(0.72, 0, 0.3); spiral.scale.setScalar(1.25); scene.add(spiral);
  const arms = new THREE.Mesh(new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time, grow: { value: 1 } }, vertexShader: "varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float time,grow;varying vec2 q;${NOISE.replace("i<5", "i<4")}
    void main(){float r=length(q)/max(grow,.02),a=atan(q.y,q.x)-time*.05+(1.-grow)*3.;float w=a*2.-r*.98;vec3 n=vec3(cos(a)*r,sin(a)*r,0.)*.62;float f=fbm(n+4.),arm=pow(max(0.,.5+.5*cos(w+(f-.5)*2.4)),2.6),lane=pow(max(0.,.5+.5*cos(w+.95+(f-.5)*2.6)),7.);
      float fall=exp(-r*.24)*smoothstep(14.,8.,r);vec3 c=mix(vec3(1.,.56,.2),mix(vec3(1.,.13,.42),vec3(.1,.35,1.),smoothstep(3.2,8.5,r)),smoothstep(.4,3.6,r));float knot=pow(fbm(n*2.6+9.),4.)*9.*arm;
      vec3 o=c*(arm*(.25+1.4*f*f)+.1)*fall*.62+vec3(1.,.16,.36)*knot*fall*.7;o*=1.-lane*.82*smoothstep(.5,1.6,r);o+=vec3(1.,.68,.36)*exp(-r*1.9)*1.15;gl_FragColor=vec4(o*min(1.,grow*1.5),1.);}` })); spiral.add(arms);
  const sprite = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
  const core = sprite("#ffb877", 4.5, 0.3), halo = sprite("#6a35ff", 26, 0.2); core.position.copy(spiral.position); halo.position.copy(spiral.position); scene.add(halo, core);


  /* Lit gas at different depths, so the sky moves apart as the ship passes. */
  const mist = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false }); { const m = new THREE.ShaderMaterial({ vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 u;${NOISE}void main(){vec2 d=u-.5;float f=fbm(vec3(u*4.,2.)+fbm(vec3(u*3.,7.))*1.7);float a=smoothstep(.5,.08,length(d))*pow(smoothstep(.3,.85,f),1.6);gl_FragColor=vec4(vec3(a),1.);}` }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); renderer.setRenderTarget(mist); renderer.render(new THREE.Scene().add(q), new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(null); m.dispose(); q.geometry.dispose(); }
  const gas = Array.from({ length: phone ? 12 : 20 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist.texture, color: ["#ff2f9a", "#2f6bff", "#18b8d8", "#8a3dff", "#ff7a2e"][i % 5], transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, rotation: random() * 6 })), k = i % 4, side = i % 2 ? 1 : -1; s.position.set(side * (5 + random() * 7), [0, 17, 34, 52][k] + (random() - 0.5) * 16, [-14, -50, -58, -66][k] - random() * 10); s.scale.setScalar(11 + random() * 11); scene.add(s); return s; });

  /* Dust all around the ship; the faster it goes, the longer each grain is drawn. */
  const G = phone ? 460 : 900, BOX = 34, grain = new Float32Array(G * 6), end = new Float32Array(G * 2); for (let i = 0; i < G; i += 1) { const p = [random() * BOX, random() * BOX, random() * BOX]; grain.set([...p, ...p], i * 6); end[i * 2 + 1] = 1; }
  const dust = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(grain, 3)).setAttribute("end", new THREE.BufferAttribute(end, 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { cam: { value: new THREE.Vector3() }, pull: { value: new THREE.Vector3(0, 0, 0.05) }, loud: { value: 1 } }, vertexShader: `attribute float end;uniform vec3 cam,pull;varying float f;void main(){vec3 p=mod(position-cam,${BOX}.)-${BOX / 2}.;float d=length(p);f=smoothstep(2.4,5.,d)*smoothstep(${BOX / 2}.,9.,d)*(1.-end*.85);gl_Position=projectionMatrix*viewMatrix*vec4(p+cam+pull*end,1.);}`, fragmentShader: "uniform float loud;varying float f;void main(){gl_FragColor=vec4(vec3(.5,.7,1.)*f*f*loud*1.6,1.);}" })); dust.frustumCulled = false; scene.add(dust);

  /* Fire, water, steam, sparks and comet tails are one cloud of particles. */
  const SP = phone ? 700 : 1100, sp = Array.from({ length: SP }, () => ({ life: 0 })), sPos = new Float32Array(SP * 3).fill(999), sCol = new Float32Array(SP * 3), sBig = new Float32Array(SP), cloud = new THREE.BufferGeometry(); let nextSpark = 0;
  for (const [n, a, k] of [["position", sPos, 3], ["color", sCol, 3], ["big", sBig, 1]]) cloud.setAttribute(n, new THREE.BufferAttribute(a, k));
  const sparks = new THREE.Points(cloud, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px, map: { value: dot } }, vertexShader: "attribute vec3 color;attribute float big;uniform float px;varying vec3 c;void main(){c=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*big/-v.z,1.,180.);}", fragmentShader: "uniform sampler2D map;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(map,gl_PointCoord).a,1.);}" })); sparks.frustumCulled = false; sparks.renderOrder = 6; scene.add(sparks);
  const puff = (p, v, colors, { big = 0.3, grow = 0, fade = 0.8, fall = 0, drag = 1.6 } = {}) => { sp[nextSpark] = { life: 1, fade, p: p.clone(), v, colors, big, grow, fall, drag }; nextSpark = (nextSpark + 1) % SP; };
  const paints = {}, tone = (hex) => (paints[hex] ||= new THREE.Color(hex)), any = (n) => (Math.random() - 0.5) * 2 * n;
  const burst = (at, color, n = 60, force = 3.4) => { for (let i = 0; i < n; i += 1) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u); puff(at, new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q).multiplyScalar(force * (0.35 + Math.random() * 0.75)), [tone("#ffffff"), tone(color)], { fade: 0.6 + Math.random() * 0.8, drag: 1.9 }); } };
  const flame = (at, size = 1) => puff(v2.copy(at).add(v1.set(any(0.16 * size), any(0.05), any(0.14 * size))), new THREE.Vector3(any(0.2), (1.1 + Math.random() * 1.1) * size, any(0.2)), [tone("#ffd873"), tone("#ff7a1e"), tone("#8a1408")], { big: 0.55 * size, grow: -0.42 * size, fade: 0.45 + Math.random() * 0.4, drag: 0.4 });
  const water = (at, dir) => puff(at, dir.clone().add(v1.set(any(0.35), any(0.35), any(0.3))), [tone("#e8fbff"), tone("#4fb8ff"), tone("#1b5fd0")], { big: 0.24, fade: 0.9, fall: 6.5, drag: 0.1 });
  const steam = (at, n = 1) => { for (let i = 0; i < n; i += 1) puff(v2.copy(at).add(v1.set(any(0.35), any(0.2), any(0.3))), new THREE.Vector3(any(0.35), 0.9 + Math.random() * 0.8, any(0.2)), [tone("#8f8ba6"), tone("#2c2a3a")], { big: 0.4, grow: 1.1, fade: 1.2 + Math.random(), drag: 0.7 }); };

  /* The twelve. A bubble each for the waiting room at the gate. */
  const film = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time }, vertexShader: "varying vec3 n,v,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);p=position;gl_Position=projectionMatrix*m;}", fragmentShader: "uniform float time;varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.7);vec3 c=.55+.45*cos(6.283*(f*.9+p.y*.35+time*.06)+vec3(0.,2.1,4.2));vec3 h=normalize(v+normalize(vec3(-.5,.9,.6)));c*=c;gl_FragColor=vec4(c*f*1.1+vec3(1.4)*pow(max(dot(normalize(n),h),0.),60.)*.6,1.);}" });
  const soap = new THREE.SphereGeometry(1.02, 26, 18), pad = new THREE.CircleGeometry(0.62, 30).rotateX(-Math.PI / 2), padInk = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time }, vertexShader: "varying vec2 q;void main(){q=position.xz/.62;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float time;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(vec3(.12,.36,1.)*1.6*(exp(-pow((r-.82)*12.,2.))*.9+.28*(1.-r)),1.);}" });
  const cast = {}; ZODIAC.forEach((id, i) => { const g = new THREE.Group(), body = buildMascot(id), bubble = new THREE.Mesh(soap, film), disc = new THREE.Mesh(pad, padInk); bubble.renderOrder = 4; bubble.position.y = 0.62; g.add(body, bubble, disc); g.visible = false; scene.add(g); cast[id] = { id, i, g, body, bubble, disc, show: false, act: null, says: 0, spin: 0, bubbled: 0, dizzy: 0, want: {}, pad: 0 }; });
  const crew = ZODIAC.map((id) => cast[id]);
  /** Puts somebody on stage for this frame. */
  const put = (c, x, y, z, turn = 0, want = {}, size = 1) => { c.show = true; c.g.position.set(x, y, z); c.turn = turn; c.want = want; c.size = size; };

  /* The phone that is a room: a frame with a window, and the inside of a box behind it. */
  const wide = () => W / H >= 0.85, room = new THREE.Group(); room.position.z = PHONE; scene.add(room); let RW = 0, RH = 0; const DEEP = 11;
  const rounded = (w, h, r, Path = THREE.Shape) => { const p = new Path(), x = w / 2, y = h / 2; p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.quadraticCurveTo(x, -y, x, -y + r); p.lineTo(x, y - r); p.quadraticCurveTo(x, y, x - r, y); p.lineTo(-x + r, y); p.quadraticCurveTo(-x, y, -x, y - r); p.lineTo(-x, -y + r); p.quadraticCurveTo(-x, -y, -x + r, -y); return p; };
  const shellInk = new THREE.MeshStandardMaterial({ color: "#2a2150", roughness: 0.25, metalness: 0.4, emissive: "#3b2a86", emissiveIntensity: 0.5 }), wall = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { time, warm: { value: 0 }, size: { value: new THREE.Vector2(1, 1) } }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float time,warm;uniform vec2 size;varying vec3 p;void main(){float y=p.y/size.y+.5;vec3 c=mix(vec3(.09,.05,.27),vec3(.2,.1,.5),y);c+=vec3(.95,.38,.1)*warm*(.5+.1*sin(time*9.)+.06*sin(time*23.))*exp(-length((p-vec3(0.,.2,-1.)*size.y*.5)/vec3(size.x,size.y,8.))*2.6);
      vec2 g=abs(fract((p.xy+vec2(0.,p.z))*.9)-.5);c+=vec3(.3,.25,.7)*.16*(smoothstep(.485,.5,g.x)+smoothstep(.485,.5,g.y));gl_FragColor=vec4(c*c*.9,1.);
      }` });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.85, 0.24, 48), new THREE.MeshStandardMaterial({ color: "#6d56d8", roughness: 0.5 })), logs = new THREE.Group(); [0.5, -0.6, 1.7].forEach((a) => logs.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.55, 4, 10).rotateZ(Math.PI / 2).rotateY(a).translate(0, 0.08, 0), new THREE.MeshStandardMaterial({ color: "#8a5636", roughness: 0.8 })))); room.add(floor, logs);
  const shelves = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.09, 0.8), floor.material); room.add(m); return m; }), shelfY = (row) => (wide() ? 0.75 + row * 1.25 : 2.32 + row * 0.86);
  const hearth = new THREE.Vector3(), stand = { x: 0, y: 0, z: -8.6 };
  const furnish = () => {
    room.children.filter((o) => o.userData.shell).forEach((o) => { room.remove(o); o.geometry.dispose(); }); [RW, RH] = wide() ? [15, 8.4] : [4.5, 9.4];
    const s = rounded(RW + 0.5, RH + 0.5, 0.75); s.holes.push(rounded(RW - 0.1, RH - 0.1, 0.55, THREE.Path)); const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.3), shellInk), box = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, DEEP).translate(0, 0, -DEEP / 2 - 0.05), wall), back = new THREE.Mesh(new THREE.BoxGeometry(RW + 0.4, RH + 0.4, DEEP).translate(0, 0, -DEEP / 2 - 0.12), shellInk);
    back.material = shellInk; [frame, box].forEach((o) => { o.userData.shell = true; room.add(o); }); back.geometry.dispose(); wall.uniforms.size.value.set(RW, RH);
    shelves.forEach((m, i) => { m.scale.x = wide() ? 6 : 4.1; m.position.set(wide() ? 2.5 : 0, shelfY(i) - 0.045, -10.35); }); stand.x = wide() ? 2.5 : 0; stand.y = wide() ? -1.5 : 0.62; floor.position.set(stand.x, stand.y - 0.12, stand.z); logs.position.set(stand.x - 0.1, stand.y, stand.z + 0.25); hearth.copy(logs.position).add(room.position);
  };

  /* Planets */
  const planets = PLANETS.map((d, k) => {
    const g = new THREE.Group(); g.position.set(...d.at); scene.add(g); const [a, b, c] = d.colors.map((x) => new THREE.Color(x));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(d.r, 48, 32), new THREE.ShaderMaterial({ uniforms: { time, a: { value: a }, b: { value: b }, c: { value: c }, seed: { value: k * 9.3 } }, vertexShader: "varying vec3 p,n,v;void main(){p=normalize(position);n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", fragmentShader: `uniform float time,seed;uniform vec3 a,b,c;varying vec3 p,n,v;${NOISE.replace("i<5", "i<3")}
      void main(){vec3 q=p*vec3(1.6,3.4,1.6)+seed;float w=fbm(q+vec3(time*.05,0.,0.)),s=.5+.5*sin(p.y*9.+w*6.+seed);vec3 col=mix(c,a,smoothstep(.1,.75,w+.25*s));col=mix(col,b,smoothstep(.62,.95,s*w*1.7));
      vec3 N=normalize(n);float l=smoothstep(-.35,.95,dot(N,normalize(vec3(-.55,.6,.65))));float f=pow(1.-max(dot(N,normalize(v)),0.),2.4);gl_FragColor=vec4(col*(.03+.85*l)+b*f*.8,1.);
      }` })); g.add(ball);
    const air = sprite(d.colors[1], d.r * 5, 0.36); air.position.z = -0.6; g.add(air); const ring = new THREE.Group(); g.add(ring); let tiles = null, count = 0;
    count = 9; tiles = new THREE.InstancedMesh([new THREE.CylinderGeometry(0.15, 0.15, 0.07, 18), new THREE.OctahedronGeometry(0.13, 0).scale(1, 1.3, 1), new THREE.BoxGeometry(0.16, 1, 0.16).translate(0, 0.5, 0)][k], new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, flatShading: k === 1, emissive: d.colors[2], emissiveIntensity: 0.15 }), count); for (let i = 0; i < count; i += 1) tiles.setColorAt(i, new THREE.Color(k === 2 ? COLORS[ZODIAC[i % 12]] : k ? ["#7fffd4", "#8fe0ff", "#d6ff9c"][i % 3] : "#ffe08a")); tiles.frustumCulled = false; ring.add(tiles);
    return { ...d, g, ball, ring, tiles, count, won: 0, ok: false };
  }), o3 = new THREE.Object3D();

  /* The gate */
  const gate = new THREE.Group(); gate.position.copy(GATE); scene.add(gate);
  const well = new THREE.Mesh(new THREE.CircleGeometry(2.05, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time }, vertexShader: "varying vec2 q;void main(){q=position.xy/2.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float time;varying vec2 q;void main(){float r=length(q),a=atan(q.y,q.x);float s=.5+.5*sin(a*3.+log(r+.02)*7.+time*2.2),k=.5+.5*sin(a*5.-log(r+.02)*9.-time*1.4);vec3 c=mix(vec3(.2,.06,.5),vec3(.15,.75,1.),s)*(.25+.5*k)+vec3(1.,.55,.85)*pow(s*k,3.)*.45;c+=vec3(1.,.93,.85)*exp(-r*5.)*1.6;c*=c*1.5;gl_FragColor=vec4(c,smoothstep(1.,.82,r)*.95);}" })); gate.add(well);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 12, 90), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(2.4) })); gate.add(rim); const lamps = Array.from({ length: 4 }, (_, i) => new THREE.Vector3(Math.cos(Math.PI * (0.2 + i * 0.2)) * 2.1, Math.sin(Math.PI * (0.2 + i * 0.2)) * 2.1, 0.2).multiplyScalar(0.54).add(GATE)); [well, rim].forEach((o) => o.scale.setScalar(0.54)); 

  const comets = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.07).translate(-0.5, 0, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { o: { value: 0 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float o;varying vec2 u;void main(){float w=1.-abs(u.y-.5)*2.;gl_FragColor=vec4(mix(vec3(.5,.6,1.),vec3(1.),u.x)*pow(u.x,3.)*w*o*3.,1.);}" })); m.visible = false; m.userData = { life: 0, v: new THREE.Vector3() }; scene.add(m); return m; });
  const shoot = (from = null) => { const m = comets.find((x) => x.userData.life <= 0); if (!m) return; m.position.copy(new THREE.Vector3(from ? from.x : Math.random() * 1.6 - 0.8, from ? from.y : 0.35 + Math.random() * 0.6, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(17).add(camera.position)); const a = -0.5 - Math.random() * 0.5, dir = Math.random() < 0.5 ? 1 : -1; m.userData.v.set(Math.cos(a) * dir * 17, Math.sin(a) * 17, 0); m.rotation.z = Math.atan2(m.userData.v.y, m.userData.v.x); m.scale.set(4.4, 1, 1); m.userData.life = 1; m.visible = true; };

  /* Places. Everyone has a cell of their own: four across, three high, nobody in front of anybody. */
  const SEATS = ["aries", "geminus", "leo", "virgo", "taurus", "cancer", "capricornus", "libra", "scorpius", "sagittarius", "aquarius", "pisces"], seat = (id, out = new THREE.Vector3()) => { const i = SEATS.indexOf(id), col = i % 4, row = Math.floor(i / 4); return wide() ? out.set((col - 1.5) * 1.72, (row - 1) * 1.72 - 0.3, 0) : out.set((col - 1.5) * 1.17, (row - 1) * 1.46 - 0.15, 0); }, SIZE = () => (wide() ? 0.9 : 0.74);
  let stops = [], vias = [];
  const plan = () => {
    furnish(); const tall = !wide(), S = (x, y, z, lx, ly, lz) => ({ at: new THREE.Vector3(x, y, z), to: new THREE.Vector3(lx, ly, lz) });
    const low = clamp((W / H - 0.46) * 10, 0, 1); // short phones: step back and lift the cast above the words
    stops = [tall ? S(0, 0.6, 12.6 + low * 2, 0, -1.55 - low * 0.9, 0) : S(0, 0.4, 11.4, -3.1, 0.35, 0), S(0, 0, PHONE + 0.35, 0, 0, PHONE - 9), ...PLANETS.map(({ at: [x, y, z] }, i) => { const s = i % 2 ? -1 : 1; return tall ? S(x, y + 1, z + 13.4, x, y - 1.8, z) : S(x - s * 1, y + 1, z + 10.5, x + s * 2.7, y + 0.5, z); }), tall ? S(0, GATE.y + 0.6, GATE.z + 14.4 + low * 2.5, 0, GATE.y - 3.05 - low * 0.4, GATE.z) : S(0, GATE.y + 0.6, GATE.z + 13, 0, GATE.y - 2.95, GATE.z)];
    vias = [new THREE.Vector3(0, 1.2, -10), new THREE.Vector3(1, 2, -14), new THREE.Vector3(5, 26, -34), new THREE.Vector3(-5, 43, -40), new THREE.Vector3(4, 60, -46)];
  };
  plan();
  let goal = 0, now = 0, warp = 0, warping = null, last = performance.now(), frame = 0, slow = 0, dead = false, hidden = false, shake = 0, flash = 0, twist = 0, tale = -1, burn = 0, turn = 0, turnGoal = 0, gag = 2, star = null, arrived = 0, held = false; const pointer = { x: 0, y: 0, at: 0 }, eye = { x: 0, y: 0 }, spot = new THREE.Vector3(), look = new THREE.Vector3(), slot = new THREE.Vector3(), before = new THREE.Vector3(), pace = new THREE.Vector3();
  const route = (value) => { const i = clamp(Math.floor(value), 0, stops.length - 2), f = clamp(value - i, 0, 1), e = i ? f * f * (3 - 2 * f) : f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2, a = stops[i], b = stops[i + 1], q = 1 - e; spot.copy(a.at).multiplyScalar(q * q).addScaledVector(vias[i], 2 * q * e).addScaledVector(b.at, e * e); look.lerpVectors(a.to, b.to, i === 0 ? smoothstep(e, 0, 0.45) : smoothstep(e, 0.12, 0.8)); if (i === 0 && e > 0) look.z = Math.min(look.z, spot.z - 8); };
  const lively = (c, t, base) => { const a = c.act; if (a && t < a.until) return { ...base, ...a, gaze: a.gaze || base.gaze }; c.act = null; return base; };
  const act = (id, want, secs = 1.6) => { cast[id].act = { ...want, until: time.value + secs }; };
  const api = { cast, crew, put, seat, SIZE, wide, burst, puff, flame, water, steam, tone, jump, kick, act, sprite, scene, camera, lerp, clamp, smoothstep, still, shake: (v) => { shake = Math.max(shake, v); }, flash: (v) => { flash = Math.max(flash, v); }, twist: (v) => { twist = v; }, spot, look, stops: () => stops, sky: { shell, arms, gas, spiral, core, halo, far, dust, hemi, key }, onCue: (...a) => onCue(...a), time };

  /* Small comedies while nobody touches anything. */
  const GAGS = [{ gesture: "wave", mood: "joy" }, { gesture: "think", mood: "calm" }, { gesture: "cheer", mood: "joy", hop: 0.5 }, { gesture: "shrug", mood: "sad" }, { mood: "doze", gesture: "droop", lean: 0.16 }, { gesture: "type", mood: "proud" }, { gesture: "flail", mood: "wow", hop: 0.35 }, { gesture: "point", mood: "joy" }];
  const idle = (list, t, dt) => { gag -= dt; if (gag > 0 || still) return; gag = 0.9 + Math.random() * 1.3; const id = list[Math.floor(Math.random() * list.length)], c = cast[id]; if (c.act) return; const g = GAGS[Math.floor(Math.random() * GAGS.length)]; act(id, g, 1.5 + Math.random()); if (g.hop) jump(c.body, g.hop); star = c; };

  const step = (stamp) => {
    if (dead) return; frame = requestAnimationFrame(step); const real = (stamp - last) / 1000, dt = Math.min(0.045, Math.max(0.001, real)); last = stamp; if (hidden) return;
    if (real < 0.5) { slow = slow * 0.97 + (real > 0.027 ? 1 : 0) * 0.03; if (slow > 0.62 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); size(); slow = 0; } }
    time.value += dt; const t = time.value, ease = (r) => 1 - Math.exp(-r * dt); crew.forEach((c) => { c.show = false; c.bubbled = 0; c.pad = 0; c.char = 0; });
    now = still ? goal : now + clamp((goal - now) * ease(5.2), -dt * 1.1, dt * 1.1); eye.x += (pointer.x - eye.x) * ease(5); eye.y += (pointer.y - eye.y) * ease(5);
    if (warping) { warp = Math.min(1, warp + dt / 1.15); if (warp >= 1) { const done = warping; warping = null; done(); } } const rush = warp ** 3; let fov = 48;
    const watching = t - pointer.at < 3.5, gaze = (c) => (watching || !star || star === c ? eye : { x: clamp((star.g.position.x - c.g.position.x) * 0.7, -1, 1), y: clamp((star.g.position.y - c.g.position.y) * 0.5, -1, 1) });

    if (tale >= 0) { gate.visible = false; planets.forEach((p) => { p.g.visible = false; }); if (!held) tale += dt; fov = direct(tale, dt, api) || 48; if (tale >= FILM) { tale = -1; onEnd(); } }
    else {
      route(now); spot.z -= rush * (wide() ? 9 : 11);
      if (now < 1.6) {
        const u = clamp(now, 0, 1), fly = smoothstep(u, 0.02, 0.3), gone = u > 0.8; if (u < 0.02) idle(ZODIAC, t, dt);
        crew.forEach((c, i) => { if (gone) return; seat(c.id, slot); slot.y += Math.sin(t * 1.5 + slot.x * 1.1) * 0.07 * (still ? 0 : 1); const s = SIZE(); let s2 = s;
          if (fly > 0) { const a = (i / 12) * Math.PI * 2 + t * 0.5, k = 1 + (i % 3) * 0.3, dive = smoothstep(u, 0.6, 0.8); v1.set(spot.x + Math.cos(a) * 1.5 * k * (wide() ? 1.9 : 0.95) * (1 - dive), spot.y + Math.sin(a) * 1.9 * k * (wide() ? 0.75 : 1.1) * (1 - dive), Math.max(PHONE - 2, spot.z - 9 - (i % 4) * 1.1 - dive * 6)); slot.lerp(v1, fly); s2 = lerp(s, 0.72 * (1 - dive * 0.75), fly); }
          put(c, slot.x, slot.y, slot.z, fly > 0.1 ? Math.PI * fly + Math.sin(t * 2 + i) * 0.4 : eye.x * 0.3, fly > 0.1 ? { gesture: "fly", mood: "joy", lean: Math.sin(t * 1.7 + i) * 0.3, pitch: 0.7 * fly } : lively(c, t, { mood: i % 3 ? "happy" : "calm", gaze: gaze(c) }), s2); c.pad = 1 - fly; if (fly > 0.3 && Math.random() < 0.2) puff(c.g.position, new THREE.Vector3(any(0.2), any(0.2), 2), [tone("#ffffff"), tone(COLORS[c.id])], { big: 0.22, fade: 0.7 }); });
      }
      if (now > 0.45 && now < 1.75) lesson(t, dt, smoothstep(now, 0.7, 0.95));
      planets.forEach((p, i) => { const near = Math.abs(now - (i + 2)); p.g.visible = near < 0.95 && !(i === 2 && now > 4.3); if (p.g.visible) visit(p, i, t, dt); });
      gate.visible = now > 4.15; if (gate.visible) waiting(t, dt, rush);
      const here = Math.round(now); if (Math.abs(now - here) < 0.06 && here !== arrived) { arrived = here; onCue("arrive", here); } if (now > 1.12 || now < 0.6) burn = 0;
    }
    room.visible = tale < 0 && now > 0.05 && now < 1.95; const inside = smoothstep(now, 0.86, 1) * (1 - smoothstep(now, 1.04, 1.2)); dust.visible = inside < 0.9;
    if (tale < 0) { const home = now < 0.9; spiral.visible = core.visible = halo.visible = home; if (home) { spiral.material.uniforms.grow.value = arms.material.uniforms.grow.value = 1; core.material.opacity = 0.2; halo.material.opacity = 0.12; } shell.material.uniforms.open.value = 1; shell.material.uniforms.dye.value *= 0.95; gas.forEach((m) => { m.material.opacity = 0.15; }); far.material.opacity = 1; hemi.intensity = 1.35; key.intensity = 2.7; dust.material.uniforms.loud.value = 1; }

    shake *= Math.exp(-5 * dt); camera.position.copy(spot); if (!still) camera.position.add(v1.set(eye.x * 0.35 + Math.sin(t * 0.31) * 0.08 + any(shake), eye.y * 0.2 + Math.cos(t * 0.27) * 0.07 + any(shake), 0)); if (tale < 0 && inside > 0) camera.position.lerp(spot, inside * 0.7);
    camera.lookAt(look); if (tale < 0) twist *= Math.exp(-4 * dt); camera.rotateZ(twist); camera.fov = fov + rush * 60; camera.updateProjectionMatrix(); v1.copy(camera.position).sub(before).divideScalar(dt).clampLength(0, 90); before.copy(camera.position); pace.lerp(v1, ease(8));
    shell.position.copy(camera.position); shell.rotation.y = Math.sin(t * 0.02) * 0.1; key.position.copy(camera.position).add(v1.set(-3, 5, 1)); key.target.position.copy(look);
    dust.material.uniforms.cam.value.copy(camera.position); dust.material.uniforms.pull.value.copy(pace).multiplyScalar(0.07).add(v1.set(0, 0, 0.05 - rush * 24));

    crew.forEach((c) => { c.g.visible = c.show; if (!c.show) { c.was = false; return; } const u = c.body.userData; if (!c.was) { c.was = true; c.g.updateWorldMatrix(true, true); c.body.getWorldPosition(u.was); u.sway.set(0, 0, 0); u.swayV.set(0, 0, 0); }
      c.spin *= Math.exp(-1.5 * dt); if (Math.abs(c.spin) > 5) c.dizzy = 1.6; c.dizzy = Math.max(0, c.dizzy - dt); if (Math.abs(c.spin) > 0.6) c.body.rotation.y += c.spin * dt; else { const d = ((((c.turn - c.body.rotation.y + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI; c.body.rotation.y += d * ease(9); }
      { const b = still ? 0.5 : beat() + (c.i % 2 ? 0.06 : 0), hit = Math.max(0, Math.cos(b * Math.PI * 2)) ** 3 * (still ? 0 : 0.055); c.g.scale.set(c.size * (1 + hit * 0.6), c.size * (1 - hit), c.size * (1 + hit * 0.6)); c.g.rotation.z = (c.roll || 0) + (still ? 0 : Math.sin(b * Math.PI) * 0.045); } c.roll = 0; c.bubble.visible = c.bubbled > 0.02; if (c.bubbled) c.bubble.scale.setScalar(c.bubbled * (1 + Math.sin(t * 1.7 + c.i) * 0.012)); c.disc.visible = c.pad > 0.02; if (c.disc.visible) c.disc.scale.setScalar(c.pad * (1 - Math.min(0.5, Math.max(0, u.torso.position.y - u.lift) * 0.4)));
      perform(c.body, t, dt, { ...c.want, talk: t < c.says, char: c.char || 0, ...(c.dizzy > 0 && Math.abs(c.spin) < 5 ? { dizzy: 1, mood: "wow", lean: Math.sin(t * 9) * 0.2 } : {}) }); });

    sp.forEach((s, i) => { if (s.life <= 0) { sPos[i * 3 + 1] = 9999; return; } s.life -= dt / s.fade; s.v.multiplyScalar(Math.exp(-s.drag * dt)); s.v.y -= s.fall * dt; s.p.addScaledVector(s.v, dt); s.p.toArray(sPos, i * 3); const a = Math.max(0, s.life), n = s.colors.length - 1, f = (1 - a) * n, k = Math.min(n, Math.floor(f)), c1 = s.colors[k], c2 = s.colors[Math.min(n, k + 1)], w = f - k; sCol[i * 3] = lerp(c1.r, c2.r, w) * a; sCol[i * 3 + 1] = lerp(c1.g, c2.g, w) * a; sCol[i * 3 + 2] = lerp(c1.b, c2.b, w) * a; sBig[i] = Math.max(0.02, s.big + s.grow * (1 - a)); }); for (const n of ["position", "color", "big"]) cloud.attributes[n].needsUpdate = true;
    comets.forEach((m) => { const u = m.userData; if (u.life <= 0) return; u.life -= dt * 0.95; m.position.addScaledVector(u.v, dt); m.material.uniforms.o.value = Math.sin(clamp(u.life, 0, 1) * Math.PI); m.visible = u.life > 0; }); if (!still && tale < 0 && inside < 0.1 && Math.random() < dt * 0.14) shoot();
    flash *= Math.exp(-6 * dt); lens.render(scene, camera, { speed: Math.min(3, pace.length() * 0.06) + rush * 6 + shake * 6, flash, time: t });
  };

  /* In the phone: Leo is cold. A right answer lights the fire, the fire finds his mane, Aquarius comes running. */
  function lesson(t, dt, here) {
    const y = stand.y, z = PHONE + stand.z, x0 = stand.x, leo = cast.leo, aq = cast.aquarius, s = wide() ? 1.02 : 0.8; let lx = 0.86, lw = { gesture: "warm", mood: "sad", lean: Math.sin(t * 34) * 0.02, gaze: { x: -0.7, y: -0.6 } }, lt = -0.55, ax = null, aw = {}, at = 0; if (burn > 0) burn += dt; const b = burn;
    if (b > 0) { flame(v1.copy(hearth).setY(hearth.y + 0.16).clone(), b < 0.5 ? 1.5 : 0.9); fireLight.position.copy(hearth).y += 0.7; fireLight.intensity = 14 + Math.sin(t * 21) * 3; wall.uniforms.warm.value += (1 - wall.uniforms.warm.value) * 0.05;
      const mane = slot.set(x0 + lx, y + 1, z - 0.1); lw = { gesture: "warm", mood: "joy", gaze: { x: -0.6, y: -0.4 } };
      if (b > 2 && b < 6.4) { const f = b - 2.5; if (b < 2.5) lw = { gesture: "warm", mood: "wow", gaze: { x: 0, y: 1 } }; else { lx = 0.86 + Math.sin(f * 5.4) * (b < 4.4 ? 0.62 : 0.1) * Math.min(1, f * 2); lt = Math.cos(f * 5.4) * 1.1; lw = { gesture: "flail", mood: "wow", walk: b < 4.4 ? 1.6 : 0.6, gaze: { x: 0, y: 1 } }; if (b < 4.4) onCue("panic", Math.floor(f / 0.9)); } leo.char = 1; mane.x = x0 + lx; if (b < 5.5) for (let i = 0; i < 2; i += 1) { const a = Math.random() * Math.PI; flame(new THREE.Vector3(mane.x + Math.cos(a) * 0.5 * s, y + (0.75 + Math.sin(a) * 0.55) * s, z - 0.12), 0.75); } }
      if (b >= 5.5 && b < 9) { leo.char = b < 7.4 ? 1 : 0; lt = -0.3; lx = 0.86; lw = b < 7.6 ? { gesture: "droop", mood: "sad", gaze: { x: -0.8, y: 0.2 }, lean: 0.05 } : { gesture: "cheer", mood: "joy" }; if (Math.random() < 0.25) steam(new THREE.Vector3(x0 + lx, y + 1.2 * s, z)); }
      if (b > 3.6) { const far = wide() ? 4.6 : 2.9, u = clamp((b - 3.6) / 0.85, 0, 1); ax = lerp(-far, -0.92, u); aw = u < 1 ? { gesture: "run", mood: "angry", walk: 1.8 } : { gesture: "point", mood: "angry" }; at = u < 1 ? 1.2 : 0.9; if (b > 4.6 && b < 6.2) { aw = { gesture: "push", mood: "wow", lean: -0.55 }; at = 0.5; for (let i = 0; i < 3; i += 1) water(new THREE.Vector3(x0 - 0.62, y + 0.95, z + 0.3), new THREE.Vector3(3.5, 0.9, -0.2)); if (b > 5.1) steam(mane.clone().setY(y + 1), 1); } if (b >= 6.2) { aw = { gesture: b < 7.6 ? "shrug" : "cheer", mood: b < 7.6 ? "proud" : "joy" }; at = 0.25; } }
      for (const [k, when] of [["leo", 2.5], ["aquarius", 3.6], ["hiss", 5.15], ["laugh", 7.6]]) if (b - dt < when && b >= when) { onCue(k); if (k === "leo") { jump(leo.body, 0.35); burst(mane, "#ff7a1e", 40, 3); } if (k === "laugh") { jump(leo.body, 0.6); jump(aq.body, 0.6); } }
      if (b > 9 && ax !== null) { lw = lively(leo, t, { gesture: "warm", mood: "happy", gaze: eye }); aw = lively(aq, t, { mood: "happy", gaze: eye }); at = 0.3; lt = -0.35; }
    } else { fireLight.intensity = 0; wall.uniforms.warm.value *= 0.94; lw = lively(leo, t, lw); }
    if (here <= 0) return;
    // The other ten watch from two shelves at the back and take part with their whole bodies.
    crew.filter((c) => c !== leo && c !== aq).forEach((c, i) => { const col = i % 5, row = Math.floor(i / 5), sx = x0 + (col - 2) * (wide() ? 1.15 : 0.79), sy = shelfY(row), fuss = b > 2.4 && b < 5.2 ? { gesture: i % 3 ? "flail" : "cover", mood: "wow" } : b > 7.6 && b < 9.4 ? { gesture: "cheer", mood: "joy" } : b > 0 && b < 1.6 ? { gesture: "cheer", mood: "joy" } : { mood: i % 2 ? "happy" : "calm" }; put(c, sx, sy, PHONE - 10.35, 0, lively(c, t, { ...fuss, gaze: { x: clamp((x0 + lx - sx) * 0.7, -1, 1), y: -0.9 } }), (wide() ? 0.55 : 0.42) * Math.max(0.01, here)); if (b > 7.6 && b < 9 && !c.body.userData.hop && Math.random() < 0.06) jump(c.body, 0.4); });
    put(leo, x0 + lx, y, z, lt, lw, s * Math.max(0.01, here)); if (ax !== null) put(aq, x0 + ax, y, z + 0.05, at, aw, s);
  }

  /* On a planet: all twelve march round it. Planet 0 lays its stepping stones one by one, 1 rains gems, 2 raises the week's columns. */
  function visit(p, i, t, dt) {
    const k = p.won, party = p.ok && k < 4; p.won += p.ok ? dt : 0; p.walk = (p.walk || 0) + (party || still ? 0 : dt * 0.17); p.ball.rotation.y += dt * 0.06; const near = clamp((0.95 - Math.abs(now - (i + 2))) * 3, 0.01, 1);
    crew.forEach((c, n) => { const a = p.walk + (n / 12) * Math.PI * 2; if (party && !c.body.userData.hop && Math.random() < 0.05) jump(c.body, 0.45); put(c, p.at[0] + Math.sin(a) * p.r, p.at[1] + Math.cos(a) * p.r, p.at[2], party || c.act ? 0 : 1.05, lively(c, t, party ? { gesture: i === 1 ? "fly" : "cheer", mood: "joy" } : c.act ? { mood: "happy" } : { gesture: "run", mood: n % 3 ? "happy" : "calm", walk: 0.4 }), 0.45 * near); c.roll = -a; });
    if (i === 1 && party && Math.random() < 0.7) puff(v2.set(p.at[0] + any(2.4), p.at[1] + 3.4, p.at[2] + 0.6), new THREE.Vector3(any(0.2), -1.5, 0), [tone("#eafff6"), tone(["#7fffd4", "#8fe0ff", "#d6ff9c"][Math.floor(Math.random() * 3)])], { big: 0.3, fade: 1.8, fall: 1.6, drag: 0.1 });
    for (let n = 0; n < p.count; n += 1) { const a = (n / 8 - 0.5) * 1.12, q = p.r * 1.3, on = p.ok ? smoothstep(k * 5 - n, 0, 2) : 0, pop = p.ok ? Math.exp(-Math.max(0, k * 5 - n) * 0.5) * (on > 0 ? 1 : 0) : 0; o3.position.set(Math.sin(a) * q, i === 2 ? -0.35 : Math.sin(n * 1.1) * 0.28, Math.cos(a) * q); o3.rotation.set(i ? 0 : 0.5, a, 0); o3.scale.setScalar(1);
      if (i === 0) { o3.position.y += pop * 0.4; o3.scale.setScalar(0.35 + 0.65 * on + pop * 0.5); } else if (i === 1) { o3.position.y += Math.sin(t * 2 + n) * 0.07 + (party ? Math.abs(Math.sin(k * 5 + n)) * 0.25 : 0); o3.rotation.y = t * 1.4 + n; } else o3.scale.y = lerp(0.06, 0.14 + 0.36 * Math.abs(Math.sin(n * 1.7)), p.ok ? smoothstep(k, 0, 1.6) : 0) + (party ? 0.08 * Math.sin(t * 7 + n) : 0) + 0.03;
      o3.updateMatrix(); p.tiles.setMatrixAt(n, o3.matrix); } p.tiles.instanceMatrix.needsUpdate = true;
  }

  /* At the gate: all twelve wait round it, in bubbles that do not touch. */
  function waiting(t, dt, rush) {
    turn += (turnGoal - turn) * ease2(dt); if (!still) turnGoal += dt * 0.09; const come = smoothstep(now, 4.3, 4.92), rx = wide() ? 3.6 : 1.98, ry = wide() ? 1.95 : 1.92, s = wide() ? 0.6 : 0.45; if (come <= 0) return; if (now > 4.95) idle(ZODIAC, t, dt);
    crew.forEach((c, i) => { const a = turn + (i / 12) * Math.PI * 2 + rush * 5, far = 1 - come, q = 1 - rush * 0.95; slot.set(Math.sin(a) * rx * q + (i % 2 ? 9 : -9) * far, Math.cos(a) * ry * q - 0.6 * s - 5 * far, 0.2).add(GATE); put(c, slot.x, slot.y, slot.z, eye.x * 0.4, lively(c, t, { gesture: rush ? "cheer" : "swim", mood: i % 3 ? "happy" : "calm", gaze: gaze2(c) }), s * (1 - rush * 0.7)); c.bubbled = come; c.roll = Math.sin(t * 0.7 + i) * 0.12; });
    for (let i = 0; i < 4; i += 1) if (Math.random() < 0.8) flame(lamps[i], 0.42);
  }
  const ease2 = (dt) => 1 - Math.exp(-5 * dt), gaze2 = (c) => (star && star !== c ? { x: clamp(star.g.position.x - c.g.position.x, -1, 1), y: clamp(star.g.position.y - c.g.position.y, -1, 1) } : eye);

  function size() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; camera.aspect = W / H; renderer.setSize(W, H, false); lens.size(Math.round(W * dpr), Math.round(H * dpr)); px.value = H * dpr * 0.9; plan(); }
  const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), hitAt = new THREE.Vector3(), aim = (x, y) => new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1);
  size(); plan(); frame = requestAnimationFrame(step);

  return {
    /** Section number with fractions in between: 0 the cast, 1 the phone, 2-4 planets, 5 the gate. */
    travel(value) { goal = clamp(value, 0, stops.length - 1); },
    /** Black screen, waiting for the drop. */
    hold() { tale = 0; held = true; }, play() { tale = 0; held = false; now = goal = 0; }, skip() { if (tale >= 0) { tale = -1; onEnd(); } }, get playing() { return tale >= 0; },
    look(x, y) { pointer.x = clamp((x / W) * 2 - 1, -1, 1); pointer.y = clamp(1 - (y / H) * 2, -1, 1); pointer.at = time.value; },
    spin(dx) { if (now > 4.5) turnGoal += dx * 0.0075; },
    say(id, secs) { cast[id].says = time.value + secs; },
    /** A poke. Each poke gets a bigger answer: a wave, a jump, then a spin that makes them dizzy. */
    tap(x, y) {
      ray.setFromCamera(aim(x, y), camera); let best = null; crew.forEach((c) => { if (!c.show) return; ball.center.copy(c.g.position); ball.center.y += 0.62 * c.size; ball.radius = 0.8 * c.size; const h = ray.ray.intersectSphere(ball, hitAt); if (h) { const d = h.distanceTo(camera.position); if (!best || d < best.d) best = { d, c }; } });
      if (!best) { shoot(aim(x, y)); return null; } const { c } = best; star = c; c.pokes = time.value - (c.poked || -9) < 2.2 ? (c.pokes || 0) + 1 : 0; c.poked = time.value; kick(c.body, -3.4); burst(ball.center.copy(c.g.position).setY(c.g.position.y + 0.8 * c.size), COLORS[c.id], 18, 2.2);
      if (c.pokes >= 2) { c.spin = 17; act(c.id, { gesture: "flail", mood: "wow" }, 2.4); } else if (c.pokes === 1) { jump(c.body, 0.4); act(c.id, { gesture: "cheer", mood: "joy" }, 1.5); } else act(c.id, { gesture: "wave", mood: "joy" }, 1.6);
      crew.forEach((o) => { if (o !== c && o.show && !o.act && Math.random() < 0.35) act(o.id, { gesture: c.pokes >= 2 ? "cover" : "point", mood: c.pokes >= 2 ? "wow" : "joy", gaze: { x: clamp(c.g.position.x - o.g.position.x, -1, 1), y: clamp(c.g.position.y - o.g.position.y, -1, 1) } }, 1.3); });
      return c.id;
    },
    /** On every note a friend plays: a hop and a puff of their colour. */
    nod(id) { const c = cast[id]; if (!c.show) return; kick(c.body, -2.6); burst(ball.center.copy(c.g.position).setY(c.g.position.y + 1.25 * c.size), COLORS[id], 5, 1.5); },
    /** Stardust under a dragging finger. */
    glitter(x, y) { ray.setFromCamera(aim(x, y), camera); ray.ray.at(15, hitAt); burst(hitAt, ["#ffe2a8", "#8fd8ff", "#ff9ad5"][Math.floor(Math.random() * 3)], 5, 0.7); },
    /** Starts the little show of stop `i`: 0 lights the fire in the phone, 1-3 belong to the planets. */
    show(i) { if (i === 0) { burn = 0.001; flash = 0.35; burst(hearth, "#ffb347", 50, 3.2); act("leo", { gesture: "cheer", mood: "joy" }, 0.9); jump(cast.leo.body, 0.5); return; } const p = planets[i - 1]; p.ok = true; p.won = 0; crew.forEach((c) => jump(c.body, 0.7)); burst(new THREE.Vector3(p.at[0], p.at[1] + p.r + 0.6, p.at[2] + 0.4), p.colors[1], phone ? 60 : 100, 4); },
    warp(done) { if (still) { done(); return; } if (!warping) { warp = 0.001; warping = done; } },
    seek(s) { tale = s; }, size, sleep(v) { hidden = v; last = performance.now(); },
    get speed() { return { dpr, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, now, tale }; },
    destroy() { dead = true; cancelAnimationFrame(frame); scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); paper.dispose(); mist.dispose(); lens.destroy(); renderer.dispose(); },
  };
}

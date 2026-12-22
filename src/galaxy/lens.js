// The camera lens: everything is drawn into a float picture first, its bright parts bleed into a soft glow at a quarter
// and an eighth of the size, then a film curve, a colour fringe at speed and a vignette. Two small blurs keep phones cool.
import * as THREE from "three";

const VERT = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
export function createLens(renderer, samples) {
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), stage = new THREE.Scene().add(quad), opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }), half = [1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, opt));
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
  const bright = pass({ map: { value: null }, px: { value: new THREE.Vector2() } }, "uniform sampler2D map;uniform vec2 px;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(map,u+o*px).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.8,2.2,l),1.);}");
  const blur = pass({ map: { value: null }, dir: { value: new THREE.Vector2() } }, "uniform sampler2D map;uniform vec2 dir;varying vec2 u;void main(){vec3 c=texture2D(map,u).rgb*.2270;c+=(texture2D(map,u+dir*1.385).rgb+texture2D(map,u-dir*1.385).rgb)*.3162;c+=(texture2D(map,u+dir*3.231).rgb+texture2D(map,u-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}");
  const out = pass({ map: { value: main.texture }, a: { value: half[0].texture }, b: { value: half[2].texture }, speed: { value: 0 }, flash: { value: 0 }, time: { value: 0 } }, `uniform sampler2D map,a,b;uniform float speed,flash,time;varying vec2 u;
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 d=u-.5;float r=dot(d,d);vec2 s=d*r*min(speed,4.)*.02;vec3 c=vec3(texture2D(map,u-s).r,texture2D(map,u).g,texture2D(map,u+s).b);c+=texture2D(a,u).rgb*.34+texture2D(b,u).rgb*.42;c=clamp(c,0.,40.);c=c*(1.+flash*1.6)+vec3(.55,.6,1.)*flash*.22;c=film(c*.74);c*=1.-r*1.05;c=pow(c,vec3(1./2.2));
    c+=(fract(sin(dot(u*vec2(913.,771.)+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c,1.);}`);
  const draw = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(stage, flat); };
  const spread = (from, a, b) => { blur.uniforms.map.value = from.texture; blur.uniforms.dir.value.set(1 / a.width, 0); draw(blur, b); blur.uniforms.map.value = b.texture; blur.uniforms.dir.value.set(0, 1 / a.height); draw(blur, a); };
  return {
    size(w, h) { main.setSize(w, h); half.forEach((t, i) => { const k = i < 2 ? 4 : 10; t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); }); bright.uniforms.px.value.set(1 / w, 1 / h); },
    render(scene, camera, { speed = 0, flash = 0, time = 0 }) {
      renderer.setRenderTarget(main); renderer.render(scene, camera); bright.uniforms.map.value = main.texture; draw(bright, half[0]); spread(half[0], half[0], half[1]); spread(half[0], half[2], half[3]); spread(half[2], half[2], half[3]);
      Object.assign(out.uniforms.speed, { value: speed }); out.uniforms.flash.value = flash; out.uniforms.time.value = time % 7; draw(out, null);
    },
    destroy() { [main, ...half].forEach((t) => t.dispose()); [bright, blur, out].forEach((m) => m.dispose()); quad.geometry.dispose(); },
  };
}

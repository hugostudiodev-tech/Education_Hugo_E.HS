// Viên Ngọc: kim cương giác cúp tròn, dò tia thật. Mỗi điểm ảnh bắn một tia vào khối lồi 81 mặt, khúc xạ, phản xạ toàn phần
// tới 9 lần rồi thoát ra môi trường đèn studio; ba kênh màu ba chiết suất nên có tán sắc như đá thật.
import * as THREE from "three";

const rad = Math.PI / 180, planes = [];
const face = (slope, phi, px, py) => { const n = [Math.sin(slope) * Math.cos(phi), Math.cos(slope), Math.sin(slope) * Math.sin(phi)]; planes.push(new THREE.Vector4(...n, Math.sin(slope) * px + Math.cos(slope) * py)); };
const G = 0.035, T = 0.56, top = G + (1 - T) * Math.tan(35 * rad);
planes.push(new THREE.Vector4(0, 1, 0, top));
for (let i = 0; i < 8; i += 1) { const a = i * 45 * rad; face(35 * rad, a, 1, G); face(21 * rad, a + 22.5 * rad, T * 0.925, top); face(Math.PI - 41 * rad, a, 1, -G); }
for (let i = 0; i < 16; i += 1) { const a = (i * 22.5 + 11.25) * rad; face(42 * rad, a, 1, G); face(Math.PI - 42.4 * rad, a, 1, -G); }
for (let i = 0; i < 24; i += 1) face(Math.PI / 2, i * 15 * rad, 1, 0);

const frag = `
uniform vec4 P[${planes.length}]; uniform float turn; uniform float tilt; varying vec2 vP;
float soft(vec3 d, vec3 c, float a, float b){ return smoothstep(a, b, dot(d, normalize(c))); }
vec3 sky(vec3 d){
  vec3 c = mix(vec3(.02,.09,.30), vec3(.16,.55,1.), smoothstep(-1., .9, d.y));
  c += vec3(1.,1.,1.)*3.2*soft(d, vec3(-.55,.75,.5), .90, .93) + vec3(.75,.93,1.)*2.4*soft(d, vec3(.75,.5,.45), .93, .95);
  c += vec3(.55,.85,1.)*1.5*soft(d, vec3(.1,.95,-.3), .86, .92) + vec3(1.,.78,.95)*1.3*soft(d, vec3(-.85,.05,.35), .95, .97);
  c += vec3(.45,.8,1.)*1.1*soft(d, vec3(.45,-.35,.85), .95, .97) + vec3(1.)*1.8*soft(d, vec3(-.2,.25,.95), .975, .985);
  float bars = step(.62, fract(atan(d.z,d.x)*2.6)); return c*(.72+.42*bars);
}
float leave(vec3 o, vec3 d, out vec3 n){ float t=1e9; for(int i=0;i<${planes.length};i++){ float k=dot(d,P[i].xyz); if(k>1e-5){ float x=(P[i].w-dot(o,P[i].xyz))/k; if(x<t){ t=x; n=P[i].xyz; } } } return t; }
bool enter(vec3 o, vec3 d, out float t, out vec3 n){ float a=-1e9,b=1e9; for(int i=0;i<${planes.length};i++){ float k=dot(d,P[i].xyz), h=P[i].w-dot(o,P[i].xyz); if(abs(k)<1e-6){ if(h<0.) return false; } else { float x=h/k; if(k<0.){ if(x>a){ a=x; n=P[i].xyz; } } else b=min(b,x); } } t=a; return a<b && a>-1e8; }
float fres(float c, float r){ float f=(1.-r)/(1.+r); f*=f; return f+(1.-f)*pow(1.-c,5.); }
void main(){
  float ct=cos(tilt), st=sin(tilt), cr=cos(turn), sr=sin(turn);
  mat3 X=mat3(1.,0.,0., 0.,ct,st, 0.,-st,ct), Y=mat3(cr,0.,-sr, 0.,1.,0., sr,0.,cr), R=X*Y, I=transpose(R);
  vec3 o=I*vec3(vP,6.), d=I*vec3(0.,0.,-1.), n; float t;
  if(!enter(o,d,t,n)){ gl_FragColor=vec4(0.); return; }
  vec3 p=o+d*t; float F=fres(abs(dot(d,n)),2.4); vec3 rgb=sky(R*reflect(d,n))*F; float through=0.;
  for(int c=0;c<3;c++){
    float ior=2.36+float(c)*.045; vec3 q=p, v=refract(d,n,1./ior); float w=1.-F, sum=0., len=0.;
    for(int b=0;b<9;b++){ vec3 m; float s=leave(q+v*1e-4,v,m); q+=v*(s+1e-4); len+=s; vec3 out_=refract(v,-m,ior); float r=1.;
      if(dot(out_,out_)>.01){ r=fres(abs(dot(out_,m)),ior); vec3 e=sky(R*out_); sum+=w*(1.-r)*(c==0?e.r:c==1?e.g:e.b); if((R*out_).z<-.35) through+=w*(1.-r)/3.; }
      w*=r; v=reflect(v,m); if(w<.01) break; }
    float tint=c==0?.34:c==1?.10:.02; sum*=exp(-len*tint*.55);
    if(c==0) rgb.r+=sum; else if(c==1) rgb.g+=sum; else rgb.b+=sum;
  }
  rgb=1.-exp(-rgb*2.1); float lum=dot(rgb,vec3(.3,.5,.2));
  float a=clamp(mix(.62+lum*.6, .30+lum*.75, clamp(through*1.3,0.,1.)),0.,1.);
  gl_FragColor=vec4(pow(rgb,vec3(1./2.0)),a);
}`;
/** Một tấm phẳng vẽ viên đá tại [x, y], bán kính `s`, xoay `turn` (45° là một vòng lặp). */
export function diamond(g, x, y, s, turn, tilt = 0.42) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1 * s, 2.1 * s), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { P: { value: planes }, turn: { value: turn }, tilt: { value: tilt } }, vertexShader: `varying vec2 vP; void main(){ vP=position.xy/${s.toFixed(4)}-vec2(0.,.27); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: frag }));
  m.position.set(x, y, 0); g.add(m); return m;
}

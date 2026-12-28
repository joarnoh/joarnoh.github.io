// Nabewerking: omgevingsschaduw in hoeken, scherptediepte, gloed en filmische kleur.
import * as THREE from '../lib/three.module.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = 'uniform sampler2D tD;uniform vec2 nf;float lin(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
export class Post {
  constructor(gl) {
    this.gl = gl; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const M = (u, fs) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 v;' + fs, depthTest: false, depthWrite: false });
    this.ao = M({ tD: null, nf: new THREE.Vector2(), pr: new THREE.Vector2(), px: new THREE.Vector2() }, DEPTH + `uniform vec2 pr,px;
      vec3 P(vec2 u){float z=lin(u);return vec3((u*2.-1.)*pr*z,-z);}
      void main(){float z=lin(v);if(z>70.){gl_FragColor=vec4(1.);return;}vec3 p=P(v);vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float r=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))*6.283,o=0.,R=.55;for(int i=0;i<11;i++){float t=(float(i)+.5)/11.;float w=r+t*21.;vec2 u=v+vec2(cos(w),sin(w))*sqrt(t)*R/(z*pr*2.);vec3 q=P(u)-p;float l=length(q);o+=max(0.,dot(N,q)/(l+.001)-.12)*smoothstep(R*1.6,R*.3,l);}
        float k=clamp(1.-o/11.*2.7,0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(35.,70.,z)));}`);
    this.down = M({ t: null, px: new THREE.Vector2(), th: 0 }, `uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture2D(t,v+(vec2(x,y)*2.-1.)*px).rgb,vec3(6.));gl_FragColor=vec4(max(c*.25-th,0.),1.);}`);
    this.blur = M({ t: null, d: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    // light shafts: walk from every pixel towards the sun and count how much open sky is in between
    this.ray = M({ tD: null, tS: null, nf: new THREE.Vector2(), sun: new THREE.Vector2(), as: 1, st: 1 }, DEPTH + `uniform sampler2D tS;uniform vec2 sun;uniform float as,st;void main(){vec2 d=(sun-v)*.92;float l=length(d*vec2(as,1.)),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583)))),w=1.,o=0.,t=0.;vec2 u=v+d*j/float(TAPS);for(int i=0;i<TAPS;i++){vec2 c=clamp(u,vec2(.002),vec2(.998));float s=step(90.,lin(c));vec3 q=texture2D(tS,c).rgb;o+=s*w*smoothstep(.25,1.1,dot(q,vec3(.3,.59,.11)));t+=w;w*=.955;u+=d/float(TAPS);}gl_FragColor=vec4(o/t*exp(-l*1.15)*st);}`);
    this.mix = M({ tC: null, tD: null, tA: null, tS: null, tB: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), focus: 10, dof: 0, ex: 1, time: 0, tR: null, sc: new THREE.Vector3(1, .8, .5), sun: new THREE.Vector3(), pr: new THREE.Vector2(), lens: 0, grade: 0 }, DEPTH + `uniform sampler2D tC,tA,tS,tB,tR;uniform vec3 sc,sun;uniform vec2 pr;uniform vec2 px;uniform float focus,dof,ex,time,lens,grade;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec2 e=v-.5;float rr=dot(e*vec2(1.,.72),e*vec2(1.,.72))*lens;vec2 u=.5+e*(1.+rr*1.15)/(1.+lens*.24);vec2 ca=e*rr*.034;vec3 c=vec3(texture2D(tC,u+ca).r,texture2D(tC,u).g,texture2D(tC,u-ca).b);float z=lin(u);
        float a=(texture2D(tA,u+px*vec2(1.,.5)).r+texture2D(tA,u+px*vec2(-1.,-.5)).r+texture2D(tA,u+px*vec2(-.5,1.)).r+texture2D(tA,u+px*vec2(.5,-1.)).r)*.25;c*=a;
        float coc=clamp(abs(1./focus-1./max(z,.3))*focus*.75-.16,0.,1.)*dof+smoothstep(45.,150.,z)*.22;c=mix(c,texture2D(tS,u).rgb,clamp(coc,0.,1.));
        vec3 r=normalize(vec3((u*2.-1.)*pr,-1.));float f=pow(max(dot(r,sun),0.),6.)*(1.-exp(-min(z,90.)*.016));c=mix(c,sc*1.05,f*.34);c+=sc*texture2D(tR,u).r*.62;c+=texture2D(tB,u).rgb*.36;vec2 w=v-.5;c*=1.-dot(w,w)*.42;c=aces(c*ex/.6);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.05,.86,grade));c=mix(c,c*vec3(.93,.905,.87),grade);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5)-.5)*mix(.014,.034,lens);gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h, s, full) { this.free(); this.full = full; this.black ||= (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })(); this.white ||= (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })(); const T = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.w = w; this.h = h; this.main = T(w, h, { samples: s, depthBuffer: true }); this.main.depthTexture = new THREE.DepthTexture(w | 0, h | 0, THREE.UnsignedIntType); this.rA = T(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.s1 = T(w / 3, h / 3); this.s2 = T(w / 3, h / 3); this.b1 = T(w / 6, h / 6); this.b2 = T(w / 6, h / 6); this.rR = T(w / 4, h / 4); }
  free() { for (const k of ['main', 'rA', 's1', 's2', 'b1', 'b2', 'rR']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null; } }
  pass(m, rt, u) { for (const k in u) { const x = m.uniforms[k]; if (Array.isArray(u[k])) x.value.set(...u[k]); else x.value = u[k]; } this.q.material = m; this.gl.setRenderTarget(rt); this.gl.render(this.sc, this.cam); }
  render(scene, cam, { focus, dof, time, sun, glow, lens, grade }) {
    const gl = this.gl, { w, h, main } = this, nf = [cam.near, cam.far], ty = Math.tan(cam.fov * Math.PI / 360);
    gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam); const tm = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping; const D = main.depthTexture;
    if (this.full) this.pass(this.ao, this.rA, { tD: D, nf, pr: [ty * cam.aspect, ty], px: [1 / w, 1 / h] });
    this.pass(this.down, this.s1, { t: main.texture, px: [.75 / w, .75 / h], th: 0 }); this.pass(this.blur, this.s2, { t: this.s1.texture, d: [3 / w, 0] }); this.pass(this.blur, this.s1, { t: this.s2.texture, d: [0, 3 / h] });
    this.pass(this.down, this.b1, { t: this.s1.texture, px: [1.5 / w, 1.5 / h], th: .85 }); for (const k of this.full ? [1, 2] : [1.5]) { this.pass(this.blur, this.b2, { t: this.b1.texture, d: [6 * k / w, 0] }); this.pass(this.blur, this.b1, { t: this.b2.texture, d: [0, 6 * k / h] }); }
    const S = this.S ||= new THREE.Vector3(); S.copy(sun).transformDirection(cam.matrixWorldInverse); const on = S.z < -.12, sx = S.x / -S.z / (ty * cam.aspect) * .5 + .5, sy = S.y / -S.z / ty * .5 + .5, st = on ? Math.min(1, (-S.z - .12) * 2.2) : 0; this.ray.defines = { TAPS: this.full ? 28 : 16 }; if (this.rt !== this.full) { this.rt = this.full; this.ray.needsUpdate = true; }
    if (on) this.pass(this.ray, this.rR, { tD: D, tS: this.s1.texture, nf, sun: [sx, sy], as: cam.aspect, st });
    this.pass(this.mix, null, { lens, grade, tR: on ? this.rR.texture : this.black, sc: glow, sun: S, pr: [ty * cam.aspect, ty], tC: main.texture, tD: D, tA: this.full ? this.rA.texture : this.white, tS: this.s1.texture, tB: this.b1.texture, nf, px: [1.5 / w, 1.5 / h], focus, dof, ex: gl.toneMappingExposure, time: time % 10 * 60 | 0 }); gl.toneMapping = tm;
  }
}

// Water on the car: standing beads, rivulets that run down the panels, and a windscreen with working wipers.
import * as T from 'three';
import { clamp, lerp, rng } from './util.js';
import { LAMP } from './night.js';

/** one tile of drops: rg = surface normal, b = drop, a = random number per drop (thins them out) */
let dropT = null;
function dropTexture() {
  if (dropT) return dropT; const N = 512, d = new Uint8Array(N * N * 4), R = rng(41), L = []; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; }
  const fit = (x, y, r) => L.every(o => { let dx = Math.abs(o.x - x), dy = Math.abs(o.y - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); return dx * dx + dy * dy > (o.r + r + 1.5) ** 2 * 1.1; });
  for (const [n, a, b] of [[16, 13, 19], [46, 7.5, 12], [150, 4.2, 7], [430, 2.2, 3.8]]) for (let k = 0, t = 0; k < n && t < n * 30; t++) { const r = a + R() * (b - a), x = R() * N, y = R() * N; if (!fit(x, y, r)) continue; L.push({ x, y, r }); k++; const id = 20 + R() * 235 | 0, ex = .84 + R() * .16, ey = 1, w1 = R() * 6.3, w2 = .05 + R() * .07, m = Math.ceil(r + 2);
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const px = (Math.floor(x) + i + N) % N, py = (Math.floor(y) + j + N) % N, ux = (i - (x % 1)) / (r * ex), uy = (j - (y % 1)) / (r * ey), an = Math.atan2(uy, ux), q = Math.hypot(ux, uy) / (1 + w2 * Math.sin(an * 2 + w1) + w2 * .6 * Math.sin(an * 3 - w1)), cov = clamp((1 - q) * r + .5, 0, 1); if (cov <= 0) continue; const s = Math.min(1, q) ** 1.6, l = Math.hypot(ux, uy) || 1, o = (py * N + px) * 4; d[o] = 128 + ux / l * s * 120 * cov; d[o + 1] = 128 + uy / l * s * 120 * cov; d[o + 2] = 255 * cov; d[o + 3] = id; } }
  dropT = new T.DataTexture(d, N, N, T.RGBAFormat); dropT.wrapS = dropT.wrapT = T.RepeatWrapping; dropT.magFilter = T.LinearFilter; dropT.minFilter = T.LinearMipmapLinearFilter; dropT.generateMipmaps = true; dropT.anisotropy = 4; dropT.needsUpdate = true; return dropT;
}
/** x amount 0..1, y how far the water has run (m), z direction it runs in, w unused; colour of the light seen through a drop */
export const RAIN = { tDrop: { value: null }, uRn: { value: new T.Vector4() }, uRc: { value: new T.Color() }, uCut: { value: new T.Vector3(1e3, 0, 1) } };
const GLSL = /* glsl */`uniform sampler2D tDrop; uniform vec4 uRn; uniform vec3 uRc;
float rh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
/* one rivulet per column: a drop runs along a fixed crooked path and leaves a thinning trail. returns normal.xy, amount */
vec3 rivulet(vec2 p,float w,float len,float seed){ float cx=p.x/w,id=floor(cx),h=rh(vec2(id,seed)); if(h>uRn.x*.80) return vec3(0.); float h2=rh(vec2(id,seed+7.)); float dir=uRn.z; float y=p.y/len*dir+uRn.y/len*(.45+1.1*h2)+h2*9.; float iy=floor(y),f=y-iy; /* 0 at the head, 1 far behind it */
  float hh=rh(vec2(id+iy*17.,seed+3.)); float path=.5+.11*sin(p.y*13.+h*40.)+.045*sin(p.y*47.+h2*30.)+.028*sin(p.y*119.+h*9.); float d=(fract(cx)-path)*w; float run=.65+.35*hh; float r=.0040*(.55+.45*h2); float tr=r*mix(.85,.32,smoothstep(0.,run,f)); float head=length(vec2(d,(f*len-.004)*.62))/ (r*1.45); float a=max(1.-smoothstep(.80,1.,head),(1.-smoothstep(tr*.72,tr,abs(d)))*(1.-smoothstep(run*.8,run,f))); if(hh<.18) a=0.;
  return vec3(clamp(d/max(tr,.0006),-1.,1.)*.95,head<1.?clamp((f*len-.004)*dir/(r*1.6),-1.,1.)*.8:0.,a); }
`;
/** beads and rivulets on lacquer, gloss trim and glass; call inside onBeforeCompile */
export function wetShell(s, glass = false) {
  RAIN.tDrop.value ||= dropTexture(); Object.assign(s.uniforms, RAIN, { uLpV: LAMP.uLpV, uLpC: LAMP.uLpC });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRo,vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRo=position; vRm=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRo,vRm; uniform mat3 normalMatrix; uniform vec3 uLpV,uLpC; uniform vec3 uCut;\n' + GLSL).replace('#include <clearcoat_normal_fragment_maps>', /* glsl */`#include <clearcoat_normal_fragment_maps>
    if(vRo.y>uCut.x&&abs(vRo.x-uCut.y)<uCut.z) discard; /* seen from the driver's seat: the outer pillars give way to the cabin's own */
    float rM=0.,rE=0.,rS=0.,rI=0.; vec2 rN=vec2(0.); if(uRn.x>.01){ vec3 rn=normalize(vRm),ra=abs(rn); float rD=length(vViewPosition); if(rD<16.){ vec3 gX=dFdx(vRo),gY=dFdy(vRo); vec2 rp,rx,ry; vec3 A,B; if(ra.y>.62){ rp=vRo.xz; rx=gX.xz; ry=gY.xz; A=vec3(1.,0.,0.); B=vec3(0.,0.,1.); } else if(ra.x>ra.z){ rp=vRo.zy; rx=gX.zy; ry=gY.zy; A=vec3(0.,0.,1.); B=vec3(0.,1.,0.); } else { rp=vRo.xy; rx=gX.xy; ry=gY.xy; A=vec3(1.,0.,0.); B=vec3(0.,1.,0.); }
      float sc=${glass ? '2.7' : '2.25'}; vec4 dr=textureGrad(tDrop,rp*sc,rx*sc,ry*sc); float on=smoothstep(-.02,.02,uRn.x*1.02-dr.a)*step(.05,dr.a+dr.b); vec2 nn=(dr.rg-.502)*2.1*on; float am=dr.b*on;
      if(ra.y<.80){ vec3 r1=rivulet(rp,.052,.34,1.); vec3 r2=rivulet(rp+.031,.085,.52,5.); if(r2.z>r1.z) r1=r2; r1.z*=1.-smoothstep(7.,15.,rD); rS=r1.z*smoothstep(.55,.0,abs(r1.x+.25)); nn=mix(nn,r1.xy,r1.z); am=max(am,r1.z); }
      /* drops striking the upper surfaces: a bright point that opens into a ring */
      if(ra.y>.35&&uRn.x>.7){ for(int k=0;k<2;k++){ vec2 q=vRo.xz/(.105+.05*float(k))+float(k)*3.7,ci=floor(q); float h=rh(ci+float(k)*9.),tt=uRn.w*(1.5+h)+h*7.,ph=fract(tt),h3=rh(ci+floor(tt)*1.7),h4=rh(ci+floor(tt)*2.9+4.); vec2 c=vec2(.3+.4*h3,.3+.4*h4); float dd=length(fract(q)-c),rr=.05+.24*ph; rI=max(rI,(1.-smoothstep(.0,.045,abs(dd-rr)))*(1.-ph)*(1.-ph)*step(.35,h4)); } rI*=1.-smoothstep(6.,12.,rD); }
      float fdR=1.-smoothstep(9.,16.,rD); am*=fdR; nn*=fdR; rM=am; rN=nn; rE=smoothstep(.55,.95,length(nn)); vec3 po=normalMatrix*(A*nn.x+B*nn.y); normal=normalize(normal+po*1.15*am);
      #ifdef USE_CLEARCOAT
      clearcoatNormal=normalize(clearcoatNormal+po*1.15*am);
      #endif
    } }`).replace('#include <opaque_fragment>', /* glsl */`if(uLpC.r>.004){ /* the street lamp the car is passing: soft light and a long highlight sliding over the body */ vec3 pV=-vViewPosition,L=uLpV-pV; float d2=dot(L,L); L/=sqrt(d2); vec3 vD=normalize(vViewPosition),H=normalize(L+vD); float at=52./(d2+12.); float nh=max(dot(normal,H),0.); outgoingLight+=uLpC*at*(diffuseColor.rgb*max(dot(normal,L),0.)*.9+vec3(.9*pow(nh,900.)*6.+.34*pow(nh,70.)+.075*pow(nh,11.))); }
    outgoingLight+=uRc*rI*.40; if(rM>.001){ float up=smoothstep(-.35,.80,-rN.y); outgoingLight*=1.-rM*(.18+.42*rE); outgoingLight+=uRc*rM*(${glass ? '.02+.26*up*(1.-.7*rE)' : '.17*up*(1.-.8*rE)'}+1.05*smoothstep(.40,.08,length(rN-vec2(-.24,.40)))*(1.-rS)+.46*rS); diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a,.62),rM${glass ? '' : '*0.'}); }
    #include <opaque_fragment>`);
}

/** rain on the inside view of the windscreen, wiped clear by two wipers. gl(x,y) gives a point on the glass in cabin coordinates. */
const TM = 1.15, SW = 1.72, LW = .50, PV = [.50, -.08];
export class Screen {
  constructor(gl, y0, y1, w0, w1) { const sl = (gl(0, y0)[2] - gl(0, y1)[2]) / (y1 - y0);
    RAIN.tDrop.value ||= dropTexture(); this.g = new T.Group(); const P = [], Q = [], I = [], nx = 28, ny = 12, K = Math.hypot(1, sl); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, y = lerp(y0, y1, v), x = lerp(-1, 1, i / nx) * lerp(w0, w1, v); P.push(...gl(x, y)); Q.push(x, (y - y0) * K); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); this.u = { ...RAIN, uT: { value: 0 }, uC: { value: 2.3 }, uTh: { value: 0 }, uFill: { value: new T.Color() } };
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vP=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: GLSL + /* glsl */`varying vec2 vP; uniform float uT,uC;
      float since(vec2 pv){ vec2 d=vP-pv; float r=length(d); if(r>${LW.toFixed(3)}||r<.05||d.y<0.) return 30.; float a=atan(d.y,-d.x); if(a>${SW.toFixed(3)}) return 30.; float t1=acos(1.-2.*a/${SW.toFixed(3)})/6.28318*${TM.toFixed(3)},t2=${TM.toFixed(3)}-t1; return uT>t2?uT-t2:uT>t1?uT-t1:uT+uC-t2; }
      void main(){ float s=min(since(vec2(${PV[0]},0.)),since(vec2(${PV[1]},0.))); float dry=s>=30.?1.:smoothstep(0.,3.4,s); 
      vec4 d=texture2D(tDrop,vP*4.6); vec4 e=texture2D(tDrop,vP.yx*3.1+.37); float lim=uRn.x*(s>=30.?.92:dry*.80); float a1=d.b*smoothstep(-.02,.02,lim-d.a), a2=e.b*smoothstep(-.02,.02,lim*.55-e.a); vec2 n=(d.rg-.502)*2.; float a=a1; if(a2>a1){ n=(e.gr-.502)*2.; a=a2; }
      vec3 r=rivulet(vP,.075,.42,2.),q=rivulet(vP+.04,.11,.60,8.); if(q.z>r.z) r=q; r.z*=s>=30.?1.:smoothstep(.5,1.6,s); if(r.z>.01){ n=mix(n,r.xy,r.z); a=max(a,r.z); }
      float l=length(n), up=smoothstep(-.7,.7,-n.y); vec3 c=uRc*mix(.16,1.30,up)*(1.-.62*smoothstep(.55,1.,l)); c+=uRc*1.5*smoothstep(.36,.10,length(n-vec2(-.28,.42)))+uRc*.5*step(.5,r.z)*smoothstep(.5,.1,abs(n.x+.3))*step(abs(n.y),.05); float al=a*(.38+.50*smoothstep(.15,.9,l)); /* smear left by the blade */ al+=.05*uRn.x*(s<30.?1.-smoothstep(0.,.5,s):.4)*(1.-al); if(al<.004) discard;
      gl_FragColor=vec4(mix(uRc,c,clamp(a*1.5,0.,1.)),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const me = new T.Mesh(g, this.m); me.renderOrder = 8; me.frustumCulled = false; this.g.add(me);
    // blades: laid on the glass by the vertex shader
    const p0 = gl(0, y0), p1 = gl(0, y1), dz = (p1[2] - p0[2]) / (y1 - y0), cv = gl(1, y0)[2] - p0[2], V = [], X = []; const rib = (k, r0, r1, w, o, h) => { const b = V.length / 3; for (let i = 0; i <= 8; i++) for (const q of [-1, 1]) for (const t of [0, 1]) { V.push(lerp(r0, r1, i / 8), o + q * w, t * h); } for (let i = 0; i < 8; i++) { const a = b + i * 4; for (const [x, y] of [[0, 2], [1, 3], [0, 1], [2, 3]]) X.push(a + x, a + y, a + 4 + x, a + 4 + x, a + y, a + 4 + y); } for (let i = 0; i < 36; i++) K1.push(k); }; const K1 = [];
    for (const k of [0, 1]) { rib(k, .04, LW, .0032, 0, .006); rib(k, -.012, .30, .0048, .010, .013); } const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(V, 3)); bg.setAttribute('k', new T.Float32BufferAttribute(K1, 1)); bg.setIndex(X);
    this.bm = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.u, vertexShader: `attribute float k; uniform float uTh; varying float vz; void main(){ float px=k<.5?${PV[0]}:${PV[1]}; vec2 a=vec2(-cos(uTh),sin(uTh)),b=vec2(a.y,-a.x); vec2 q=vec2(px,.004)+a*position.x+b*position.y; float y=q.y/${K.toFixed(3)}; vz=position.z; vec3 p=vec3(q.x,${y0.toFixed(4)}+y,${p0[2].toFixed(4)}+${cv.toFixed(4)}*q.x*q.x+${dz.toFixed(4)}*y); p+=vec3(0.,${(-dz / K).toFixed(4)},${(1 / K).toFixed(4)})*(.004+position.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader: 'varying float vz; uniform vec3 uFill; void main(){ gl_FragColor=vec4(uFill*(.020+vz*2.2),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.blade = new T.Mesh(bg, this.bm); this.blade.frustumCulled = false; this.g.add(this.blade); this.t = 0; this.g.visible = false;
  }
  update(dt, amount, dryNow, hemi) { this.g.visible = amount > .01; if (!this.g.visible) { this.t = 0; return; } const C = this.u.uC.value = dryNow ? 6 : amount > .7 ? 2.1 : 5; this.t = (this.t + dt) % C; const t = this.t; this.u.uT.value = t; this.u.uTh.value = t < TM ? SW * (.5 - .5 * Math.cos(t / TM * 6.28318)) : 0; this.u.uFill.value.copy(hemi.color).multiplyScalar(hemi.intensity); }
  dispose() { this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}

/** outside cameras: a few drops and runs on the lens, away from the middle of the picture; and splashes on the road around the car */
export class Lens {
  constructor(scene) {
    RAIN.tDrop.value ||= dropTexture(); const g = new T.PlaneGeometry(2, 2); this.u = { ...RAIN, uA: { value: 1 }, uK: { value: 0 } };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: GLSL + `varying vec2 vQ; uniform float uA,uK; void main(){ vec2 p=vQ*vec2(uA,1.)*.20; float edge=smoothstep(.30,1.0,length(vQ*vec2(.95,.85)))*uK; vec4 d=texture2D(tDrop,p*3.4+vec2(.13,floor(uRn.w*.11)*.37)); float a=d.b*smoothstep(-.02,.02,edge*.46-d.a); vec2 n=(d.rg-.502)*2.; vec3 r=rivulet(p*1.1,.085,.40,3.); r.z*=smoothstep(.35,.9,abs(vQ.x))*uK; if(r.z>.01){ n=mix(n,r.xy,r.z); a=max(a,r.z*.85); } if(a<.01) discard; float l=length(n),up=smoothstep(-.7,.7,-n.y); vec3 c=uRc*mix(.18,1.35,up)*(1.-.6*smoothstep(.55,1.,l)); c+=uRc*1.4*smoothstep(.36,.10,length(n-vec2(-.28,.42))); gl_FragColor=vec4(c,a*(.30+.50*smoothstep(.15,.9,l)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.lens = new T.Mesh(g, m); this.lens.frustumCulled = false; this.lens.renderOrder = 30; this.lens.visible = false; scene.add(this.lens);
    const N = 420, q = new T.InstancedBufferGeometry(), sd = new Float32Array(N * 3), R = rng(9); q.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); q.setIndex([0, 2, 1, 1, 2, 3]); for (let i = 0; i < N * 3; i++) sd[i] = R(); q.setAttribute('sd', new T.InstancedBufferAttribute(sd, 3)); q.instanceCount = N;
    this.su = { uRn: RAIN.uRn, uRc: RAIN.uRc, o: { value: new T.Vector3() }, nx: { value: new T.Vector3(1, 0, 0) }, ny: { value: new T.Vector3(0, 0, 1) }, hw: { value: new T.Vector2(-4, 4) } };
    this.spl = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.su, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: `attribute vec3 sd; uniform vec4 uRn; uniform vec3 o,nx,ny; uniform vec2 hw; varying vec2 u; varying float a; void main(){ float t=uRn.w*(1.9+sd.z)+sd.x*13.,p=fract(t),c=floor(t); float h1=fract(sin(c*12.9+sd.x*311.)*43758.5),h2=fract(sin(c*78.2+sd.y*173.)*43758.5); u=position.xz; a=(1.-p)*(1.-p); float r=.012+.085*p*(.5+sd.y); vec3 w=o+nx*(mix(hw.x,hw.y,h1)+position.x*r)+ny*(-9.+31.*h2*h2+position.z*r); w.y+=.014; vec4 v=viewMatrix*vec4(w,1.); a*=1.-smoothstep(12.,24.,-v.z); gl_Position=projectionMatrix*v; }`, fragmentShader: `uniform vec3 uRc; varying vec2 u; varying float a; void main(){ float r=length(u); float k=smoothstep(1.,.86,r)*smoothstep(.52,.80,r)+.5*smoothstep(.22,.0,r); if(k*a<.02) discard; gl_FragColor=vec4(uRc*1.15,k*a*.75);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.spl.frustumCulled = false; this.spl.renderOrder = 4; this.spl.visible = false; scene.add(this.spl);
  }
  update(raining, outside, aspect, phys, dry, heavy) {
    this.lens.visible = raining && outside && !dry; this.u.uA.value = aspect; this.u.uK.value = heavy ? .62 : 1; const q = phys.qc, on = raining && !dry && q.road && phys.surface === 0 && phys.q?.[0]?.gh !== undefined; this.spl.visible = !!on; if (!on) return;
    const [a, b, c, d] = phys.q.map(e => e.gh), s = Math.sin(phys.yaw), k = Math.cos(phys.yaw), L = phys.L, sl = ((a + b) - (c + d)) / 2 / L, ro = ((a + c) - (b + d)) / 2 / (2 * phys.tr); const f = q.tx * s + q.tz * k > 0 ? 1 : -1; this.su.o.value.set(phys.x, (a + b + c + d) / 4, phys.z); this.su.ny.value.set(s, sl, k); this.su.nx.value.set(k, ro, -s); this.su.hw.value.set(-(q.half + q.lat * f) * .98, (q.half - q.lat * f) * .98); }
}

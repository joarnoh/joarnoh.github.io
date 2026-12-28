// Soft particles in one draw call: smoke, dust, fire, sparks and mist. Everything lives in a fixed pool, so nothing is created while playing.
import * as THREE from '../lib/three.module.min.js';
import { canvasTex } from './geom.js';
const N = 520;
const V = new THREE.Vector3();
function atlas() { // four pictures: two smoke clouds, flame, streak
  return canvasTex((g, n) => {
    g.clearRect(0, 0, n, n); const h = n / 2;
    for (let k = 0; k < 2; k++) { g.save(); g.beginPath(); g.rect(k * h, 0, h, h); g.clip(); g.translate(k * h + h / 2, h / 2); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, d = Math.random() ** .7 * h * .27, x = Math.cos(a) * d, y = Math.sin(a) * d, r = h * (.08 + Math.random() * .15), q = g.createRadialGradient(x, y, 0, x, y, r), l = 165 + Math.random() * 90 | 0; q.addColorStop(0, `rgba(${l},${l},${l},.3)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = q; g.fillRect(-h / 2, -h / 2, h, h); } g.restore(); }
    g.save(); g.beginPath(); g.rect(0, h, h, h); g.clip(); g.translate(h / 2, h * 1.5); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, d = Math.random() * h * .24, x = Math.cos(a) * d, y = Math.sin(a) * d, r = h * (.07 + Math.random() * .15), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,250,235,.4)'); q.addColorStop(.5, 'rgba(255,190,120,.2)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(-h / 2, -h / 2, h, h); } g.restore();
    const q = g.createRadialGradient(0, 0, 0, 0, 0, h * .45); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,240,210,.7)'); q.addColorStop(1, 'rgba(255,200,140,0)'); g.save(); g.translate(h * 1.5, h * 1.5); g.scale(1, .16); g.fillStyle = q; g.fillRect(-h / 2, -h * 3, h, h * 6); g.restore();
  }, 512);
}
export class Puffs {
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1), g = this.geo = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.P = A('iP', 4); this.D = A('iD', 4); this.C = A('iC', 4); this.p = Array.from({ length: N }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, l: 1, s0: 1, s1: 1, a: 1, r: 0, w: 0, drag: 0, g: 0, r0: 1, g0: 1, b0: 1, add: 0, pic: 0, fade: .1, floor: -9 })); this.i = 0; this.live = 0; g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas() }, fogC: { value: new THREE.Color('#888') }, fogR: { value: new THREE.Vector2(30, 200) } },
      vertexShader: 'attribute vec4 iP,iD,iC;varying vec2 u;varying vec4 c;varying vec2 k;varying float fz;void main(){float s=sin(iD.x),o=cos(iD.x);vec2 q=mat2(o,s,-s,o)*(position.xy*vec2(1.,iD.w));vec4 m=viewMatrix*vec4(iP.xyz,1.);float near=clamp((-m.z-.25)/1.1,0.,1.);m.xy+=q*iP.w;fz=-m.z;float a=iD.z;u=(uv+vec2(mod(a,2.),floor(a/2.)))*.5;u.y=1.-u.y;c=vec4(iC.rgb,iC.a*near);k=vec2(iD.y,0.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 fogC;uniform vec2 fogR;varying vec2 u;varying vec4 c;varying vec2 k;varying float fz;void main(){vec4 t=texture2D(map,u);float a=t.a*c.a;if(a<.004)discard;float f=smoothstep(fogR.x,fogR.y,fz);vec3 q=mix(c.rgb*t.rgb,fogC,f*(1.-k.x));gl_FragColor=vec4(q*a,a*(1.-k.x));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.c = new THREE.Color();
  }
  // o: size from/to, life, alpha, colour, drag, gravity, additive share, picture, stretch
  add(p, v, o) {
    let k = this.i; for (let n = 0; n < 8 && this.p[k].on && this.p[k].l > 6; n++) k = (k + 1) % N; this.i = (k + 1) % N; const q = this.p[k]; this.c.set(o.c || '#fff'); const b = o.b || 1;
    q.on = true; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.t = 0; q.l = o.l; q.s0 = o.s; q.s1 = o.e ?? o.s; q.a = o.a ?? 1; q.r = o.r ?? Math.random() * 6.28; q.w = o.w ?? (Math.random() - .5) * 1.4; q.drag = o.d ?? 2; q.g = o.g || 0; q.r0 = this.c.r * b; q.g0 = this.c.g * b; q.b0 = this.c.b * b; q.add = o.add || 0; q.pic = o.pic ?? (Math.random() < .5 ? 0 : 1); q.fade = o.f ?? .08; q.sy = o.sy || 1; q.floor = o.floor ?? -9;
  }
  update(dt) {
    let n = 0; const P = this.P.array, D = this.D.array, C = this.C.array;
    for (const q of this.p) {
      if (!q.on) continue; q.t += dt; if (q.t >= q.l) { q.on = false; continue; } const k = q.t / q.l, m = Math.exp(-q.drag * dt); q.vx *= m; q.vy = q.vy * m - q.g * dt; q.vz *= m; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.floor) { q.y = q.floor; q.vy *= -.3; } q.r += q.w * dt;
      const s = q.s0 + (q.s1 - q.s0) * (1 - (1 - k) * (1 - k)), a = q.a * Math.min(1, q.t / (q.fade * q.l + .001)) * Math.min(1, (1 - k) * (q.l > 6 ? 5 : 1.6)); let j = n * 4;
      P[j] = q.x; P[j + 1] = q.y; P[j + 2] = q.z; P[j + 3] = s; D[j] = q.r; D[j + 1] = q.add; D[j + 2] = q.pic; D[j + 3] = q.sy; C[j] = q.r0; C[j + 1] = q.g0; C[j + 2] = q.b0; C[j + 3] = a; n++;
    }
    this.live = n; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.P, this.D, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  clear() { for (const q of this.p) q.on = false; }
}

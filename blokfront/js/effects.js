// Tracers, debris, bullet marks, brass, muzzle fire, explosions, smoke clouds and dropped items. All pooled.
import * as THREE from '../lib/three.module.min.js';
import { canvasTex } from './geom.js';
import { gearGeo, gearMat } from './gear.js';
import { Puffs } from './puffs.js';
const EU = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const rr = (a, b) => a + Math.random() * (b - a), CHIPS = 260, HOLES = 110;
// colour of dust and splinters per material
const MATTER = { wood: ['#b89a72', '#8a6a42', .7], concrete: ['#a9a59d', '#8d8880', 1], metal: ['#6a6660', '#8f8c86', .4], mud: ['#4a3b2c', '#3a2d20', .5], sand: ['#c4a27a', '#a8875e', 1.1], gravel: ['#968a78', '#6f675a', 1], snow: ['#eef3f7', '#dfe6ec', 1] };

export class Effects {
  constructor(scene) {
    this.scene = scene; const g = this.group = new THREE.Group(); scene.add(g);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
    this.tr = inst(new THREE.BoxGeometry(.016, .016, 1), new THREE.MeshBasicMaterial({ color: '#ffdf9a', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), 32); this.trD = []; this.trI = 0;
    this.pm = inst(new THREE.TetrahedronGeometry(.62), new THREE.MeshLambertMaterial(), CHIPS); this.pD = []; this.pI = 0; for (let i = 0; i < CHIPS; i++) this.pm.setColorAt(i, C.set('#fff'));
    const hole = canvasTex((q, n) => { q.clearRect(0, 0, n, n); const c = n / 2, e = q.createRadialGradient(c, c, 0, c, c, c); e.addColorStop(0, 'rgba(8,8,8,1)'); e.addColorStop(.2, 'rgba(12,11,10,.98)'); e.addColorStop(.27, 'rgba(70,64,58,.75)'); e.addColorStop(.5, 'rgba(60,54,48,.32)'); e.addColorStop(1, 'rgba(50,44,38,0)'); q.fillStyle = e; q.fillRect(0, 0, n, n); q.strokeStyle = 'rgba(20,18,16,.7)'; for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, l = c * rr(.35, .8); q.lineWidth = rr(.6, 2); q.beginPath(); q.moveTo(c + Math.cos(a) * c * .18, c + Math.sin(a) * c * .18); q.lineTo(c + Math.cos(a + .2) * l * .7, c + Math.sin(a + .2) * l * .7); q.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); q.stroke(); } }, 64);
    this.hm = inst(new THREE.PlaneGeometry(.15, .15), new THREE.MeshLambertMaterial({ map: hole, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false }), HOLES); this.hI = 0; for (let i = 0; i < HOLES; i++) this.hm.setColorAt(i, C.set('#fff'));
    const burn = canvasTex((q, n) => { q.clearRect(0, 0, n, n); q.translate(n / 2, n / 2); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, l = n * rr(.12, .48), e = q.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); e.addColorStop(0, 'rgba(10,9,8,.34)'); e.addColorStop(1, 'rgba(10,9,8,0)'); q.strokeStyle = e; q.lineWidth = rr(3, 14); q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * l, Math.sin(a) * l); q.stroke(); } }, 128);
    this.bm = inst(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: burn, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), 8); this.bI = 0;
    this.cs = inst(new THREE.CylinderGeometry(.0055, .006, .036, 7), new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: .3, metalness: 1 }), 60); this.cD = []; this.cI = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.translate(64, 64); q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { q.rotate(.52); const l = 30 + Math.random() * 32, e = q.createLinearGradient(0, 0, l, 0); e.addColorStop(0, 'rgba(255,240,190,.9)'); e.addColorStop(.4, 'rgba(255,160,50,.6)'); e.addColorStop(1, 'rgba(210,50,0,0)'); q.fillStyle = e; q.beginPath(); q.moveTo(0, -6); q.lineTo(l, 0); q.lineTo(0, 6); q.fill(); } const ft = new THREE.CanvasTexture(c); this.fl = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(2.2, 1.9, 1.5) })); m.visible = false; g.add(m); return m; }); this.fI = 0;
    this.light = new THREE.PointLight('#ffb45a', 0, 15, 1.6); g.add(this.light); this.lt = 0; this.pf = new Puffs(); g.add(this.pf.mesh); this.lum = 1; this.free = {};
  }
  // smoke and dust take the light of the map
  tone(m) { this.pf.mat.uniforms.fogC.value.set(m.fog[0]); this.pf.mat.uniforms.fogR.value.set(m.fog[1], m.fog[2]); this.lum = m.smoke || .8; }
  // items are reused instead of made again
  mesh(kind) { const L = this.free[kind] ||= []; let m = L.find(q => !q.parent); if (!m) { m = new THREE.Mesh(gearGeo(kind), gearMat()); m.castShadow = true; m.scale.setScalar(kind === 'pack' ? 1 : 1.35); L.push(m); } m.visible = true; m.rotation.set(0, 0, 0); this.scene.add(m); return m; }
  tracer(a, b) { const l = a.distanceTo(b); if (l < 1) return; const t = this.trD[this.trI % 32] ||= { a: new THREE.Vector3(), d: new THREE.Vector3() }; this.trI++; t.a.copy(a); t.d.copy(b).sub(a).normalize(); t.l = l; t.t = 0; t.on = true; }
  chips(p, n, col, count = 6, speed = 3, size = .03) { for (let i = 0; i < count; i++) { const k = this.pI++ % CHIPS, d = this.pD[k] ||= { p: new THREE.Vector3(), v: new THREE.Vector3() }; d.p.copy(p); d.v.set((Math.random() - .5) * speed + n.x * speed * .8, Math.random() * speed * .7 + n.y * speed * .6, (Math.random() - .5) * speed + n.z * speed * .8); d.t = 0; d.l = .4 + Math.random() * .7; d.s = size * (.4 + Math.random()); d.r = Math.random() * 6; d.on = true; this.pm.setColorAt(k, C.set(col)); } this.pm.instanceColor.needsUpdate = true; }
  puff(p, n, col, count, speed, size) { this.chips(p, n, col, count, speed, size * .6); }
  dust(p, col, n = 2, size = .5, a = .3) { for (let i = 0; i < n; i++) this.pf.add(p, W.set(rr(-.3, .3), rr(.1, .4), rr(-.3, .3)), { s: size * .3, e: size * rr(.9, 1.5), l: rr(.5, 1), a, c: col, b: this.lum, d: 2.4 }); }
  impact(p, n, k) {
    const [dust, chip, big] = MATTER[k] || MATTER.concrete; W.copy(n).multiplyScalar(k === 'metal' ? .8 : 1.7);
    for (let i = 0; i < 3; i++) this.pf.add(p, V.set(W.x + rr(-.5, .5), W.y + rr(-.2, .7), W.z + rr(-.5, .5)), { s: .07, e: rr(.3, .62) * big, l: rr(.35, .85), a: .5 * big, c: dust, b: this.lum, d: 4 });
    if (k === 'metal') for (let i = 0; i < 8; i++) this.pf.add(p, V.set(n.x * 3 + rr(-3, 3), n.y * 3 + rr(-1, 3.4), n.z * 3 + rr(-3, 3)), { s: .05, e: .015, l: rr(.12, .4), a: 1, c: '#ffc27a', b: 3, d: 1, g: 9, add: 1, pic: 2, f: .01 });
    this.chips(p, n, chip, k === 'metal' ? 1 : k === 'wood' ? 5 : 4, 2.6, k === 'wood' ? .034 : .024);
  }
  blood(p, n) { for (let i = 0; i < 3; i++) this.pf.add(p, V.set(n.x * .9 + rr(-.5, .5), rr(-.1, .5), n.z * .9 + rr(-.5, .5)), { s: .06, e: rr(.2, .38), l: rr(.22, .42), a: .55, c: '#5e0d0a', b: this.lum, d: 5 }); this.chips(p, n, '#5a0c09', 3, 1.7, .016); }
  hole(p, n, k) { const i = this.hI++ % HOLES; Q.setFromUnitVectors(Z, n); Q.multiply(Q2.setFromAxisAngle(Z, Math.random() * 6)); M.compose(V.copy(p).addScaledVector(n, .01), Q, S.setScalar((k === 'metal' ? .5 : k === 'wood' ? .6 : .9) * rr(.8, 1.3))); this.hm.setMatrixAt(i, M); this.hm.setColorAt(i, C.set(k === 'wood' ? '#e8cfa6' : k === 'metal' ? '#9a9da0' : '#ffffff')); this.hm.instanceMatrix.needsUpdate = this.hm.instanceColor.needsUpdate = true; }
  flame(p, s = .5) { const m = this.fl[this.fI++ % 8]; m.position.copy(p); m.scale.setScalar(s * (.8 + Math.random() * .5)); m.material.rotation = Math.random() * 6; m.visible = true; m.t = .05; this.pf.add(p, W.set(rr(-.2, .2), .25, rr(-.2, .2)), { s: .08, e: .4, l: .55, a: .2, c: '#c9c6c0', b: this.lum, d: 3 }); }
// ring and drops where a foot meets water
  pond() {
    if (!this.rings) { const t = canvasTex((g, n) => { g.clearRect(0, 0, n, n); g.lineWidth = n * .05; g.strokeStyle = 'rgba(235,240,245,.8)'; g.beginPath(); g.arc(n / 2, n / 2, n * .42, 0, 7); g.stroke(); g.lineWidth = n * .025; g.strokeStyle = 'rgba(20,16,12,.7)'; g.beginPath(); g.arc(n / 2, n / 2, n * .36, 0, 7); g.stroke(); }, 128), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.t = 9; this.scene.add(m); return m; }); this.ringI = 0; }
  }
  splash(p, k = 1) {
    this.pond(); for (const d of [0, .09]) { const m = this.rings[this.ringI++ % 14]; m.position.set(p.x, .014, p.z); m.t = -d; m.k = k; } this.dust(p.setY(p.y + .05), '#b8b4aa', k > .8 ? 2 : 1, .16 * k);
  }
  ripple(dt) { if (this.rings) for (const m of this.rings) { if (m.t > 1) { m.visible = false; continue; } m.t += dt * 1.35; const u = Math.max(0, m.t); m.visible = m.t > 0; m.scale.setScalar(.12 + Math.sqrt(u) * 1.15 * m.k); m.material.opacity = .34 * (1 - u) ** 1.6; } }
  dot() { const t = canvasTex((g, n) => { g.clearRect(0, 0, n, n); const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,255,255,.95)'); q.addColorStop(.3, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }, 64), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.visible = false; m.renderOrder = 6; this.scene.add(m); return m; }
  casing(p, v, floor) { const c = this.cD[this.cI++ % 60] ||= { p: new THREE.Vector3(), v: new THREE.Vector3() }; c.p.copy(p); c.v.copy(v); c.f = floor + .008; c.r = Math.random() * 6; c.w = 14 + Math.random() * 14; c.y = Math.random() * 6; c.n = 0; c.done = false; }
  flash(p, i = 9, t = .06) { this.light.position.copy(p); this.li = i; this.lt = this.lT = t; }
  burst(p) { this.flash(p, 160, .22); for (let i = 0; i < 5; i++) this.pf.add(p, W.set(0, 0, 0), { s: .5, e: rr(2, 4), l: .16, a: 1, c: '#fff8ea', b: 5, add: 1, pic: 2, f: .01 }); for (let i = 0; i < 26; i++) this.pf.add(p, W.set(rr(-9, 9), rr(-2, 9), rr(-9, 9)), { s: .07, e: .02, l: rr(.2, .6), a: 1, c: '#fff1cf', b: 4, d: 2.5, g: 8, add: 1, pic: 2, f: .01 }); for (let i = 0; i < 7; i++) this.pf.add(p, W.set(rr(-1, 1), rr(.2, 1.2), rr(-1, 1)), { s: .3, e: rr(1.2, 2), l: rr(.9, 1.8), a: .4, c: '#d6d6d2', b: this.lum, d: 2 }); }
  explode(p, k = 'concrete') {
    const [dust, chip] = MATTER[k] || MATTER.concrete; this.flash(p, 130, .32); W.set(0, 1, 0);
    for (let i = 0; i < 12; i++) this.pf.add(p, V.set(rr(-5, 5), rr(0, 6), rr(-5, 5)), { s: .5, e: rr(1.3, 2.5), l: rr(.16, .34), a: 1, c: i % 3 ? '#ff9a3c' : '#ffe0a0', b: i % 3 ? 3 : 5, d: 7, add: .85, pic: 2, f: .02 });
    for (let i = 0; i < 16; i++) this.pf.add(p, V.set(rr(-3.6, 3.6), rr(.4, 5), rr(-3.6, 3.6)), { s: .5, e: rr(1.8, 3.4), l: rr(1.2, 2.9), a: .62, c: i % 2 ? '#3a3632' : '#55504a', b: this.lum, d: 2.8, g: -.35 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, s = rr(4, 8); this.pf.add(p, V.set(Math.cos(a) * s, rr(.2, 1.1), Math.sin(a) * s), { s: .4, e: rr(1.4, 2.3), l: rr(.8, 1.7), a: .5, c: dust, b: this.lum, d: 3.2 }); }
    for (let i = 0; i < 34; i++) this.pf.add(p, V.set(rr(-11, 11), rr(1, 12), rr(-11, 11)), { s: .09, e: .02, l: rr(.3, .95), a: 1, c: '#ffb765', b: 4, d: 1.6, g: 12, add: 1, pic: 2, f: .01 });
    this.chips(p, W, chip, 34, 9, .075); const i = this.bI++ % 8; Q.setFromAxisAngle(V.set(1, 0, 0), -Math.PI / 2); Q.multiply(Q2.setFromAxisAngle(Z, Math.random() * 6)); M.compose(S.set(p.x, p.y - .13, p.z), Q, V.setScalar(rr(.85, 1.15))); this.bm.setMatrixAt(i, M); this.bm.instanceMatrix.needsUpdate = true;
  }
  smoke(s) { const n = this.lite ? 20 : 34; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * s.r * .78, y = rr(-.7, 1.4), T = 3.2; this.pf.add(V.copy(s.p).setY(s.p.y - .7), W.set(Math.cos(a) * d * T, (y + .7) * T * .8, Math.sin(a) * d * T), { s: .7, e: rr(3.1, 4.5), l: s.t * rr(.86, 1), a: this.lite ? .62 : .5, c: i % 2 ? '#c9ccca' : '#b4b8b6', b: this.lum, d: T, w: rr(-.16, .16), f: .05 }); } }
  update(dt) { this.ripple(dt);
    let ch = false; for (let i = 0; i < 32; i++) { const t = this.trD[i]; if (!t?.on) continue; ch = true; t.t += dt * 260; const len = Math.min(7, t.l * .5); if (t.t - len > t.l) { t.on = false; this.tr.setMatrixAt(i, ZERO); continue; } const a = Math.max(0, t.t - len), b = Math.min(t.l, t.t); Q.setFromUnitVectors(Z, t.d); M.compose(V.copy(t.a).addScaledVector(t.d, (a + b) / 2), Q, S.set(1, 1, Math.max(.01, b - a))); this.tr.setMatrixAt(i, M); }
    if (ch) this.tr.instanceMatrix.needsUpdate = true; ch = false;
    for (let i = 0; i < CHIPS; i++) { const p = this.pD[i]; if (!p?.on) continue; ch = true; p.t += dt; if (p.t > p.l) { p.on = false; this.pm.setMatrixAt(i, ZERO); continue; } p.v.y -= 12 * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < .02) { p.p.y = .02; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6; } Q.setFromEuler(EU.set(p.r + p.t * 9, p.r * 2, p.t * 6)); M.compose(p.p, Q, S.setScalar(p.s * Math.min(1, (p.l - p.t) * 6))); this.pm.setMatrixAt(i, M); }
    if (ch) this.pm.instanceMatrix.needsUpdate = true;
    for (const m of this.fl) if (m.visible && (m.t -= dt) <= 0) m.visible = false;
    ch = false; for (let i = 0; i < 60; i++) { const c = this.cD[i]; if (!c || c.done) continue; ch = true; c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt); c.r += c.w * dt; if (c.p.y < c.f) { c.p.y = c.f; if (++c.n === 1) this.onBrass?.(c.p); if (c.n > 2 || Math.abs(c.v.y) < .5) { c.done = true; c.r = Math.PI / 2; } c.v.y *= -.34; c.v.x *= .5; c.v.z *= .5; c.w *= .5; } M.compose(c.p, Q.setFromEuler(EU.set(c.r, c.y, 0, 'YXZ')), S.setScalar(1.25)); this.cs.setMatrixAt(i, M); } if (ch) this.cs.instanceMatrix.needsUpdate = true;
    this.lt -= dt; this.light.intensity = this.lt > 0 ? this.li * this.lt / this.lT : 0; this.pf.update(dt);
  }
  clear() { for (const c of this.cD) if (c) c.done = true; for (const t of this.trD) if (t) t.on = false; for (const p of this.pD) if (p) p.on = false; for (const m of this.fl) m.visible = false; this.pf.clear(); for (const m of [this.tr, this.pm, this.hm, this.cs, this.bm]) { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; } this.lt = 0; }
}

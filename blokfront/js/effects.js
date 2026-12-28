// Kogelsporen, brokstukken, kogelgaten, granaten, ontploffingen en munitiepakketten.
import * as THREE from '../lib/three.module.min.js';
import { boxes, material } from './geom.js';
const EU = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class Effects {
  constructor(scene) {
    this.scene = scene; const g = this.group = new THREE.Group(); scene.add(g);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
    this.tr = inst(new THREE.BoxGeometry(.022, .022, 1), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), 32); this.trD = []; this.trI = 0;
    this.pm = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 260); this.pD = []; this.pI = 0; for (let i = 0; i < 260; i++) this.pm.setColorAt(i, C.set('#fff'));
    this.hm = inst(new THREE.PlaneGeometry(.11, .11), new THREE.MeshBasicMaterial({ color: '#17181b', transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), 70); this.hI = 0;
    this.cs = inst(new THREE.CylinderGeometry(.0055, .006, .036, 7), new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: .3, metalness: 1 }), 60); this.cD = []; this.cI = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.translate(64, 64); q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { q.rotate(.52); const l = 30 + Math.random() * 32, e = q.createLinearGradient(0, 0, l, 0); e.addColorStop(0, 'rgba(255,240,190,.9)'); e.addColorStop(.4, 'rgba(255,160,50,.6)'); e.addColorStop(1, 'rgba(210,50,0,0)'); q.fillStyle = e; q.beginPath(); q.moveTo(0, -6); q.lineTo(l, 0); q.lineTo(0, 6); q.fill(); } const ft = new THREE.CanvasTexture(c); this.fl = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(2.2, 1.9, 1.5) })); m.visible = false; g.add(m); return m; }); this.fI = 0;
    this.light = new THREE.PointLight('#ffb45a', 0, 14, 1.6); g.add(this.light); this.lt = 0;
    this.boom = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffb648', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.boom.visible = false; g.add(this.boom);
    this.nadeGeo = boxes([[0, 0, 0, .16, .18, .16, '#3f7a3a'], [0, .12, 0, .08, .08, .08, '#33363c'], [.06, .1, 0, .03, .14, .05, '#c7ccd1']]);
    this.packGeo = boxes([[0, .16, 0, .46, .3, .3, '#5d7a43'], [0, .32, 0, .48, .05, .32, '#465c33'], [0, .2, -.155, .2, .1, .02, '#ffd21f'], [0, .2, .155, .2, .1, .02, '#ffd21f']]);
  }
  mesh(kind) { const m = new THREE.Mesh(kind === 'nade' ? this.nadeGeo : this.packGeo, material('model')); m.castShadow = true; this.scene.add(m); return m; }
  tracer(a, b) { const l = a.distanceTo(b); if (l < 1) return; this.trD[this.trI++ % 32] = { a: a.clone(), d: b.clone().sub(a).normalize(), l, t: 0 }; }
  puff(p, n, col, count = 6, speed = 3, size = .06) { for (let i = 0; i < count; i++) { const k = this.pI++ % 260; this.pD[k] = { p: p.clone(), v: new THREE.Vector3((Math.random() - .5) * speed + n.x * speed * .7, Math.random() * speed * .8 + n.y * speed * .5, (Math.random() - .5) * speed + n.z * speed * .7), t: 0, l: .35 + Math.random() * .45, s: size * (.5 + Math.random()), r: Math.random() * 6 }; this.pm.setColorAt(k, C.set(col)); } this.pm.instanceColor.needsUpdate = true; }
  hole(p, n) { Q.setFromUnitVectors(Z, n); M.compose(V.copy(p).addScaledVector(n, .012), Q, S.setScalar(.8 + Math.random() * .5)); this.hm.setMatrixAt(this.hI++ % 70, M); this.hm.instanceMatrix.needsUpdate = true; }
  flame(p, s = .5) { const m = this.fl[this.fI++ % 8]; m.position.copy(p); m.scale.setScalar(s * (.8 + Math.random() * .5)); m.material.rotation = Math.random() * 6; m.visible = true; m.t = .05; }
  casing(p, v, floor) { this.cD[this.cI++ % 60] = { p: p.clone(), v, f: floor + .008, r: Math.random() * 6, w: 14 + Math.random() * 14, y: Math.random() * 6, n: 0 }; }
  flash(p, i = 9, t = .06) { this.light.position.copy(p); this.li = i; this.lt = this.lT = t; }
  explode(p) { this.boom.position.copy(p); this.boom.visible = true; this.bt = 0; this.flash(p, 70, .35); const U = V.set(0, 1, 0).clone(); this.puff(p, U, '#ff8a2c', 26, 9, .2); this.puff(p, U, '#4a4540', 26, 7, .26); this.puff(p, U, '#ffd35a', 14, 11, .12); }
  update(dt) {
    for (let i = 0; i < 32; i++) { const t = this.trD[i]; if (!t) continue; t.t += dt * 210; const len = Math.min(7, t.l * .5); if (t.t - len > t.l) { this.trD[i] = null; this.tr.setMatrixAt(i, ZERO); continue; } const a = Math.max(0, t.t - len), b = Math.min(t.l, t.t); Q.setFromUnitVectors(Z, t.d); M.compose(V.copy(t.a).addScaledVector(t.d, (a + b) / 2), Q, S.set(1, 1, Math.max(.01, b - a))); this.tr.setMatrixAt(i, M); }
    this.tr.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 260; i++) { const p = this.pD[i]; if (!p) continue; p.t += dt; if (p.t > p.l) { this.pD[i] = null; this.pm.setMatrixAt(i, ZERO); continue; } p.v.y -= 11 * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < .03) { p.p.y = .03; p.v.y *= -.3; p.v.x *= .7; p.v.z *= .7; } Q.setFromAxisAngle(Z, p.r + p.t * 7); M.compose(p.p, Q, S.setScalar(p.s * (1 - p.t / p.l * .8))); this.pm.setMatrixAt(i, M); }
    this.pm.instanceMatrix.needsUpdate = true;
    for (const m of this.fl) if (m.visible && (m.t -= dt) <= 0) m.visible = false;
    let ch = false; for (let i = 0; i < 60; i++) { const c = this.cD[i]; if (!c || c.done) continue; ch = true; c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt); c.r += c.w * dt; if (c.p.y < c.f) { c.p.y = c.f; if (++c.n === 1) this.onBrass?.(c.p); if (c.n > 2 || Math.abs(c.v.y) < .5) { c.done = true; c.r = Math.PI / 2; } c.v.y *= -.34; c.v.x *= .5; c.v.z *= .5; c.w *= .5; } M.compose(c.p, Q.setFromEuler(EU.set(c.r, c.y, 0, 'YXZ')), S.setScalar(1.25)); this.cs.setMatrixAt(i, M); } if (ch) this.cs.instanceMatrix.needsUpdate = true;
    this.lt -= dt; this.light.intensity = this.lt > 0 ? this.li * this.lt / this.lT : 0;
    if (this.boom.visible) { this.bt += dt * 3.6; this.boom.scale.setScalar(.4 + this.bt * 4.2); this.boom.material.opacity = Math.max(0, .85 * (1 - this.bt)); if (this.bt > 1) this.boom.visible = false; }
  }
  clear() { this.cD = []; for (const m of this.fl) m.visible = false; this.trD = []; this.pD = []; for (const m of [this.tr, this.pm, this.hm, this.cs]) { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; } this.boom.visible = false; this.lt = 0; }
}

// Tracers, debris, bullet marks, brass, muzzle fire, explosions, smoke clouds and dropped items. All pooled.
import * as THREE from '../lib/three.module.min.js';
import { canvasTex } from './geom.js';
import { gearGeo, gearMat } from './gear.js';
import { Puffs } from './puffs.js';
const EU = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const rr = (a, b) => a + Math.random() * (b - a), CHIPS = 260, HOLES = 90, SPEED = 380;
// colour of dust and splinters per material
const MATTER = { wood: ['#d9c7a6', '#cbb184', .85], concrete: ['#a9a59d', '#8d8880', 1], metal: ['#6a6660', '#8f8c86', .4], mud: ['#4a3b2c', '#3a2d20', .5], sand: ['#c4a27a', '#a8875e', 1.1], gravel: ['#968a78', '#6f675a', 1], snow: ['#eef3f7', '#dfe6ec', 1] };

export class Effects {
  constructor(scene) {
    this.scene = scene; const g = this.group = new THREE.Group(); scene.add(g);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
    // bullets in flight: a hot point with a tail that thins out, seen from every side; the picture runs along the path
    const streak = canvasTex((q, n) => { const d = q.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n, v = 1 - (y + .5) / n, w = .10 + .32 * v * v, k = Math.exp(-(((u - .5) / w) ** 2) * 3) * v ** 2.6 * Math.min(1, (1 - v) * 22), core = Math.exp(-(((u - .5) / (w * .42)) ** 2) * 3) * v ** 3; d.data.set([255 * k, 255 * k * (.62 + .38 * core), 255 * k * (.34 + .66 * core), 255], (y * n + x) * 4); } q.putImageData(d, 0, 0); }, 64);
    const ga = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), gb = ga.clone().rotateZ(Math.PI / 2), gx = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['uv', 2]]) gx.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...ga.attributes[k].array, ...gb.attributes[k].array]), s)); gx.setIndex([...ga.index.array, ...[...gb.index.array].map(v => v + 4)]);
    this.tr = inst(gx, new THREE.MeshBasicMaterial({ map: streak, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), 48); this.tr.renderOrder = 5; this.trD = []; this.trI = 0; this.trN = 0; this.wait = []; for (let i = 0; i < 48; i++) this.tr.setColorAt(i, C.set('#fff'));
    this.pm = inst(new THREE.TetrahedronGeometry(.62), new THREE.MeshBasicMaterial(), CHIPS); this.pD = []; this.pI = 0; for (let i = 0; i < CHIPS; i++) this.pm.setColorAt(i, C.set('#fff'));
    // bullet holes: torn pale fibres in wood, a bright dented ring in metal, a small crater in the ground and stone
    const ring = (q, c, R, st) => { const e = q.createRadialGradient(c, c, 0, c, c, R); for (const [t, s] of st) e.addColorStop(t, s); q.fillStyle = e; q.beginPath(); q.arc(c, c, R, 0, 7); q.fill(); };
    const blob = (q, c, r, k, n = 26) => { q.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = r * (1 - k + Math.random() * k * 2); q[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * d, c + Math.sin(a) * d); } q.closePath(); q.fill(); };
    const wood = canvasTex((q, n) => { q.clearRect(0, 0, n, n); const c = n / 2; ring(q, c, c * .55, [[0, 'rgba(30,18,8,.55)'], [.5, 'rgba(60,38,18,.22)'], [1, 'rgba(60,38,18,0)']]);
      for (let i = 0; i < 40; i++) { const a = rr(-.5, .5) * (i % 6 ? 1 : 3) + (i % 2 ? Math.PI : 0), l = c * rr(.20, i % 9 ? .36 : .72), w = rr(1.6, 5.2), s = Math.random(); q.save(); q.translate(c, c); q.rotate(a); q.fillStyle = 'rgba(28,16,7,.55)'; q.beginPath(); q.moveTo(c * .1, -w + 1.6); q.lineTo(l, 1.6); q.lineTo(c * .1, w + 1.6); q.fill(); q.fillStyle = `rgb(${172 + s * 48},${128 + s * 52},${76 + s * 48})`; q.beginPath(); q.moveTo(c * .08, -w); q.lineTo(l, rr(-1, 1)); q.lineTo(c * .08, w); q.fill(); q.restore(); }
      q.fillStyle = '#4a2f18'; blob(q, c, c * .19, .22); q.fillStyle = '#080503'; blob(q, c, c * .145, .16); }, 128);
    const steel = canvasTex((q, n) => { q.clearRect(0, 0, n, n); const c = n / 2; ring(q, c, c * .8, [[0, 'rgba(20,20,22,.7)'], [.55, 'rgba(26,26,28,.4)'], [1, 'rgba(26,26,28,0)']]); q.fillStyle = '#70757a'; blob(q, c, c * .42, .13, 18); q.fillStyle = '#9ca1a5'; q.beginPath(); q.ellipse(c - 2, c - 3, c * .33, c * .32, 0, 0, 7); q.fill(); q.fillStyle = '#5c6064'; q.beginPath(); q.ellipse(c + 1, c + 2, c * .29, c * .28, 0, 0, 7); q.fill(); q.fillStyle = '#060607'; blob(q, c, c * .20, .08); }, 128);
    const soil = canvasTex((q, n) => { q.clearRect(0, 0, n, n); const c = n / 2; ring(q, c, c * .98, [[0, 'rgba(16,12,9,.85)'], [.3, 'rgba(24,18,13,.62)'], [.55, 'rgba(60,50,40,.26)'], [1, 'rgba(60,50,40,0)']]); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, d = c * rr(.28, .85), s = Math.random(); q.fillStyle = s > .5 ? 'rgba(118,100,80,.6)' : 'rgba(18,13,9,.6)'; q.beginPath(); q.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, rr(.8, 3.2) * (1.3 - d / c), 0, 7); q.fill(); } q.fillStyle = '#060504'; blob(q, c, c * .17, .25); }, 128);
    this.hm = [[wood, .105], [steel, .058], [soil, .15]].map(([map, s]) => { const m = inst(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false }), HOLES); for (let i = 0; i < HOLES; i++) m.setColorAt(i, C.set('#fff')); m.count = 0; m.n = 0; return m; });
    const burn = canvasTex((q, n) => { q.clearRect(0, 0, n, n); q.translate(n / 2, n / 2); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, l = n * rr(.12, .48), e = q.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); e.addColorStop(0, 'rgba(10,9,8,.34)'); e.addColorStop(1, 'rgba(10,9,8,0)'); q.strokeStyle = e; q.lineWidth = rr(3, 14); q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * l, Math.sin(a) * l); q.stroke(); } }, 128);
    this.bm = inst(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: burn, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), 8); this.bI = 0; this.stuck = [];
    this.cs = inst(new THREE.LatheGeometry([[0, 0], [.0056, 0], [.0058, .0012], [.0046, .0020], [.0046, .0034], [.0056, .0046], [.0055, .036], [.0049, .036], [.0047, .020], [0, .020]].map(p => new THREE.Vector2(...p)), 10).translate(0, -.018, 0), new THREE.MeshStandardMaterial({ color: '#c0924a', roughness: .34, metalness: 1 }), 60); this.cD = []; this.cI = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.translate(64, 64); q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const a = [0, 1.9, 3.7, 5.1][i % 4] + (Math.random() - .5) * 1.3, d = Math.random() ** .8 * 40, x = Math.cos(a) * d, y = Math.sin(a) * d * .8, l = 8 + (1 - d / 44) * 22 * Math.random(), e = q.createRadialGradient(x, y, 0, x, y, l), h = d < 14; e.addColorStop(0, h ? 'rgba(255,244,214,.34)' : 'rgba(255,186,92,.22)'); e.addColorStop(.5, h ? 'rgba(255,196,96,.18)' : 'rgba(236,112,34,.10)'); e.addColorStop(1, 'rgba(200,50,0,0)'); q.fillStyle = e; q.beginPath(); q.arc(x, y, l, 0, 7); q.fill(); }
    const ft = new THREE.CanvasTexture(c); this.fl = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(2.2, 1.9, 1.5) })); m.visible = false; g.add(m); return m; }); this.fI = 0;
    this.light = new THREE.PointLight('#ffc07a', 0, 16, 1.6); g.add(this.light); this.lt = 0; this.pf = new Puffs(); g.add(this.pf.mesh); this.lum = 1; this.shade = .7; this.free = {};
  }
  // smoke and dust take the light of the map
  tone(m) { this.pf.mat.uniforms.fogC.value.set(m.fog[0]); this.pf.mat.uniforms.fogR.value.set(m.fog[1], m.fog[2]); this.lum = m.smoke || .8; }
  // items are reused instead of made again
  mesh(kind) { const L = this.free[kind] ||= []; let m = L.find(q => !q.parent); if (!m) { m = new THREE.Mesh(gearGeo(kind), gearMat()); m.castShadow = true; m.scale.setScalar(kind === 'pack' ? 1 : 1.35); L.push(m); } m.visible = true; m.rotation.set(0, 0, 0); this.scene.add(m); return m; }
  // k 1 = glowing tracer, 0 = ordinary round (a short faint glint), 2 = wake of a heavy round that hangs in the damp air
  tracer(a, b, k = 1, own) { const l = a.distanceTo(b); if (l < 1.5) return; const i = this.trI++ % 48, t = this.trD[i] ||= { a: new THREE.Vector3(), d: new THREE.Vector3() }; t.a.copy(a); t.d.copy(b).sub(a).normalize(); t.l = l; t.t = 0; t.k = k; t.on = true; this.tr.setColorAt(i, k === 1 ? own && own !== '#ffb060' ? C.set(own).multiplyScalar(6) : C.setRGB(6.2, 3.5, 1.7) : k === 2 ? C.setRGB(.10, .11, .12) : C.setRGB(1.35, 1.1, .82)); this.tr.instanceColor.needsUpdate = true; if (k === 2) this.tracer(a, b, 0); }
  // what a round does where it lands happens when it gets there
  land(d, fn) { const t = d / SPEED; if (t < .02) fn(); else if (this.wait.length < 60) this.wait.push({ t, fn }); }
  // how bright it is at a spot: open sky plus the lamps
  light1(p, n) { return this.bright ? Math.min(1.25, this.bright(p, n)) : this.lum; }
  chips(p, n, col, count = 6, speed = 3, size = .03) { for (let i = 0; i < count; i++) { const k = this.pI++ % CHIPS, d = this.pD[k] ||= { p: new THREE.Vector3(), v: new THREE.Vector3() }; d.p.copy(p); d.v.set((Math.random() - .5) * speed + n.x * speed * .8, Math.random() * speed * .7 + n.y * speed * .6, (Math.random() - .5) * speed + n.z * speed * .8); d.t = 0; d.l = .4 + Math.random() * .7; d.s = size * (.4 + Math.random()); d.x = 1; d.z = 1; d.r = Math.random() * 6; d.on = true; this.pm.setColorAt(k, C.set(col).multiplyScalar(this.shade * rr(.7, 1.15))); } this.pm.instanceColor.needsUpdate = true; }
  puff(p, n, col, count, speed, size) { this.chips(p, n, col, count, speed, size * .6); }
  dust(p, col, n = 2, size = .5, a = .3) { for (let i = 0; i < n; i++) this.pf.add(p, W.set(rr(-.3, .3), rr(.1, .4), rr(-.3, .3)), { s: size * .3, e: size * rr(.9, 1.5), l: rr(.5, 1), a, c: col, b: this.lum, d: 2.4 }); }
  splinters(p, n, count) { for (let i = 0; i < count; i++) { const j = this.pI; this.chips(p, n, Math.random() < .5 ? '#ecd2a4' : '#cda368', 1, 3.6, .036); const d = this.pD[j % CHIPS]; d.x = .22; d.z = rr(1.1, 2.6); } }
  impact(p, n, k) {
    if (k === 'water') { this.splash(W.copy(p), 1); for (let i = 0; i < 16; i++) this.pf.add(p, V.set(rr(-.8, .8), rr(1.8, 6), rr(-.7, .7)), { s: .055, e: .035, l: rr(.35, .8), a: .9, c: '#dfe3e4', b: this.lum, d: .6, g: 11, f: .02 }); return; }
    const [dust, chip, big] = MATTER[k] || MATTER.concrete, up = n.y > .6, L = this.shade = this.light1(p, n), soft = k === 'mud' || k === 'sand' || k === 'gravel' || k === 'snow';
    // a quick narrow jet back along the wall, then a slower cloud that hangs
    for (let i = 0; i < (this.lite ? 4 : 6); i++) { const s = rr(2.6, 7.5) * (k === 'metal' ? .5 : 1); this.pf.add(p, V.set(n.x * s + rr(-.7, .7), n.y * s + rr(-.4, .8), n.z * s + rr(-.7, .7)), { s: .035, e: rr(.20, .44) * big, l: rr(.22, .46), a: .82 * Math.min(1, big + .2), c: chip, b: L, d: 9 }); }
    W.copy(n).multiplyScalar(k === 'metal' ? .5 : 1); for (let i = 0; i < 2; i++) this.pf.add(p, V.set(W.x + rr(-.4, .4), W.y + rr(-.1, .5), W.z + rr(-.4, .4)), { s: .07, e: rr(.5, .95) * big, l: rr(.9, 1.8), a: .44 * big, c: dust, b: L, d: 3.2 });
    if (k === 'metal') { for (let i = 0; i < 16; i++) this.pf.add(p, V.set(n.x * rr(2, 6) + rr(-3.4, 3.4), n.y * 4 + rr(-1, 3.6), n.z * rr(2, 6) + rr(-3.4, 3.4)), { s: rr(.032, .07), e: .012, l: rr(.14, .55), a: 1, c: i % 3 ? '#ffb45e' : '#fff0c8', b: 5, d: 1.4, g: 10, add: 1, pic: 2, f: .01 }); if (Math.random() < .3) { V.copy(p).addScaledVector(n, rr(4, 9)); V.x += rr(-6, 6); V.y += rr(0, 5); V.z += rr(-6, 6); this.tracer(p, V, 1); } return; }
    if (k === 'wood') this.splinters(p, n, this.lite ? 6 : 13);
    else if (soft) { for (let i = 0; i < (this.lite ? 6 : 11); i++) this.pf.add(p, V.set(n.x * 1.5 + rr(-.8, .8), up ? rr(2.4, 6.2) : rr(.2, 1.4), n.z * 1.5 + rr(-.6, .6)), { s: .06, e: rr(.11, .24), l: rr(.35, .75), a: .92, c: chip, b: L, d: 1.6, g: 10, f: .02 }); this.chips(p, n, chip, 10, 3.6, .028); }
    else this.chips(p, n, chip, 11, 3.8, .025);
  }
  blood(p, n) { this.shade = this.lum; for (let i = 0; i < 3; i++) this.pf.add(p, V.set(n.x * .9 + rr(-.5, .5), rr(-.1, .5), n.z * .9 + rr(-.5, .5)), { s: .06, e: rr(.2, .38), l: rr(.22, .42), a: .55, c: '#5e0d0a', b: this.lum, d: 5 }); this.chips(p, n, '#5a0c09', 3, 1.7, .016); }
  hole(p, n, k, big = 1, on = null) { if (k === 'water') return; const m = this.hm[k === 'wood' ? 0 : k === 'metal' ? 1 : 2], i = m.n++ % HOLES; Q.setFromUnitVectors(Z, n); Q.multiply(Q2.setFromAxisAngle(Z, Math.random() * 6.283)); M.compose(V.copy(p).addScaledVector(n, .008), Q, S.setScalar(rr(.8, 1.25) * big)); m.setMatrixAt(i, M); for (let q = this.stuck.length; q--;) if (this.stuck[q].m === m && this.stuck[q].i === i) this.stuck.splice(q, 1); if (on) { on.updateMatrixWorld(true); this.stuck.push({ m, i, on, a: on.rotation.y, L: new THREE.Matrix4().copy(on.matrixWorld).invert().multiply(M) }); } m.setColorAt(i, C.setScalar(this.light1(p, n) * .85)); m.instanceColor.needsUpdate = true; m.count = Math.min(HOLES, m.n); m.instanceMatrix.needsUpdate = true; }
  // marks on something that can turn, such as a door, turn with it
  follow() { for (const q of this.stuck) { const a = q.on.rotation.y; if (a === q.a) continue; q.a = a; q.on.updateMatrixWorld(true); q.m.setMatrixAt(q.i, M.multiplyMatrices(q.on.matrixWorld, q.L)); q.m.instanceMatrix.needsUpdate = true; } }
  // a scorch mark lies on the floor under the blast, never in the air, and is no larger than the flat piece it lies on
  scorch(p, big) {
    const F = this.floor; if (!F) return; const y = F(p.x, p.z, p.y); if (y === null || p.y - y > 1.7) return; let r = 1.7 * big; for (;; r *= .72) { if (r < .4) return; let flat = true; for (let i = 0; i < 12 && flat; i++) { const t = i * .5236, q = i % 2 ? .55 : .95, h = F(p.x + Math.cos(t) * r * q, p.z + Math.sin(t) * r * q, p.y); if (h === null || Math.abs(h - y) > .03) flat = false; } if (flat) break; }
    const i = this.bI++ % 8; Q.setFromAxisAngle(V.set(1, 0, 0), -Math.PI / 2); Q.multiply(Q2.setFromAxisAngle(Z, Math.random() * 6)); M.compose(S.set(p.x, y + .02, p.z), Q, V.setScalar(r / 1.7)); this.bm.setMatrixAt(i, M); this.bm.instanceMatrix.needsUpdate = true;
  }
  // smoke that rolls out of the barrel, drifts off and catches the light, plus a few burning grains
  muzzle(p, d, k = 1, aim = 0) {
    const n = this.lite ? 1 : 2; for (let i = 0; i < n; i++) { const v = rr(1.6, 4.6) * k; this.pf.add(p, W.set(d.x * v + rr(-.35, .35), d.y * v + rr(.05, .45), d.z * v + rr(-.35, .35)), { s: .07 * k, e: rr(.55, 1.05) * k, l: rr(.8, 1.8), a: (.34 - aim * .13) * Math.min(1.5, k), c: i % 2 ? '#d8d3ca' : '#c4c0b8', b: this.lum * .85, d: 4.2, g: -.12, f: .06 }); }
    this.pf.add(p, W.set(d.x * 2, d.y * 2, d.z * 2), { s: .26 * k, e: .66 * k, l: .07, a: .75, c: '#ffb469', b: 1.8, add: 1, pic: 2, f: .01 });
    for (let i = 0; i < (this.lite ? 3 : 7) * k; i++) { const v = rr(6, 17); this.pf.add(p, W.set(d.x * v + rr(-2.6, 2.6), d.y * v + rr(-1.6, 2.6), d.z * v + rr(-2.6, 2.6)), { s: rr(.016, .040), e: .008, l: rr(.08, .30), a: 1, c: i % 3 ? '#ffb765' : '#fff0cc', b: 5, d: 3.5, g: 7, add: 1, pic: 2, f: .01 }); }
  }
  flame(p, s = .5) { const m = this.fl[this.fI++ % 8]; m.position.copy(p); m.scale.setScalar(s * (1.05 + Math.random() * .6)); m.material.rotation = Math.random() * 6; m.visible = true; m.t = .05; this.pf.add(p, W.set(rr(-.2, .2), .25, rr(-.2, .2)), { s: .08, e: .4, l: .55, a: .2, c: '#c9c6c0', b: this.lum, d: 3 }); }
// ring and drops where a foot meets water
  pond() {
    if (!this.rings) { const t = canvasTex((g, n) => { g.clearRect(0, 0, n, n); g.lineWidth = n * .05; g.strokeStyle = 'rgba(235,240,245,.8)'; g.beginPath(); g.arc(n / 2, n / 2, n * .42, 0, 7); g.stroke(); g.lineWidth = n * .025; g.strokeStyle = 'rgba(20,16,12,.7)'; g.beginPath(); g.arc(n / 2, n / 2, n * .36, 0, 7); g.stroke(); }, 128), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.t = 9; this.scene.add(m); return m; }); this.ringI = 0; }
  }
  splash(p, k = 1) {
    this.pond(); for (const d of [0, .09]) { const m = this.rings[this.ringI++ % 14]; m.position.set(p.x, .014, p.z); m.t = -d; m.k = k; } this.dust(p.setY(p.y + .05), '#b8b4aa', k > .8 ? 2 : 1, .16 * k);
  }
  ripple(dt) { if (this.rings) for (const m of this.rings) { if (m.t > 1) { m.visible = false; continue; } m.t += dt * 1.35; const u = Math.max(0, m.t); m.visible = m.t > 0; m.scale.setScalar(.12 + Math.sqrt(u) * 1.15 * m.k); m.material.opacity = .34 * (1 - u) ** 1.6; } }
  dot() { const t = canvasTex((g, n) => { g.clearRect(0, 0, n, n); const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,255,255,.95)'); q.addColorStop(.3, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }, 64), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.visible = false; m.renderOrder = 6; this.scene.add(m); return m; }
  // r, l: how thick and long this case is, compared with a rifle case
  casing(p, v, floor, r = 1, l = 1) { const c = this.cD[this.cI++ % 60] ||= { p: new THREE.Vector3(), v: new THREE.Vector3() }; c.p.copy(p); c.v.copy(v); c.f = floor + .008; c.r = Math.random() * 6; c.w = 14 + Math.random() * 14; c.y = Math.random() * 6; c.n = 0; c.done = false; c.sr = r; c.sl = l; }
  flash(p, i = 9, t = .06) { this.light.position.copy(p); this.li = i; this.lt = this.lT = t; }
  burst(p) { this.flash(p, 160, .22); for (let i = 0; i < 5; i++) this.pf.add(p, W.set(0, 0, 0), { s: .5, e: rr(2, 4), l: .16, a: 1, c: '#fff8ea', b: 5, add: 1, pic: 2, f: .01 }); for (let i = 0; i < 26; i++) this.pf.add(p, W.set(rr(-9, 9), rr(-2, 9), rr(-9, 9)), { s: .07, e: .02, l: rr(.2, .6), a: 1, c: '#fff1cf', b: 4, d: 2.5, g: 8, add: 1, pic: 2, f: .01 }); for (let i = 0; i < 7; i++) this.pf.add(p, W.set(rr(-1, 1), rr(.2, 1.2), rr(-1, 1)), { s: .3, e: rr(1.2, 2), l: rr(.9, 1.8), a: .4, c: '#d6d6d2', b: this.lum, d: 2 }); }
  explode(p, k = 'concrete') {
    const [dust, chip] = MATTER[k] || MATTER.concrete; this.flash(p, 130, .32); W.set(0, 1, 0);
    for (let i = 0; i < 12; i++) this.pf.add(p, V.set(rr(-5, 5), rr(0, 6), rr(-5, 5)), { s: .5, e: rr(1.3, 2.5), l: rr(.16, .34), a: 1, c: i % 3 ? '#ff9a3c' : '#ffe0a0', b: i % 3 ? 3 : 5, d: 7, add: .85, pic: 2, f: .02 });
    for (let i = 0; i < 16; i++) this.pf.add(p, V.set(rr(-3.6, 3.6), rr(.4, 5), rr(-3.6, 3.6)), { s: .5, e: rr(1.8, 3.4), l: rr(1.2, 2.9), a: .62, c: i % 2 ? '#3a3632' : '#55504a', b: this.lum, d: 2.8, g: -.35 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, s = rr(4, 8); this.pf.add(p, V.set(Math.cos(a) * s, rr(.2, 1.1), Math.sin(a) * s), { s: .4, e: rr(1.4, 2.3), l: rr(.8, 1.7), a: .5, c: dust, b: this.lum, d: 3.2 }); }
    for (let i = 0; i < 34; i++) this.pf.add(p, V.set(rr(-11, 11), rr(1, 12), rr(-11, 11)), { s: .09, e: .02, l: rr(.3, .95), a: 1, c: '#ffb765', b: 4, d: 1.6, g: 12, add: 1, pic: 2, f: .01 });
    this.chips(p, W, chip, 34, 9, .075); this.scorch(p, rr(.85, 1.1));
  }
  // a heavy shell in wet ground: flash, a tall fountain of earth, clods that rain down, then smoke that drifts away
  shell(p, k = 1, far = 0, mark = false) {
    this.flash(p, 420, .30); const q = this.lite ? .55 : 1, n = v => Math.round(v * q), lum = this.lum;
    for (let i = 0; i < n(18); i++) this.pf.add(p, V.set(rr(-6, 6), rr(2, 12), rr(-5, 5)), { s: .7 * k, e: rr(2, 3.8) * k, l: rr(.14, .34), a: 1, c: i % 3 ? '#ff9a3c' : '#ffe6b0', b: 5, d: 7, add: .9, pic: 2, f: .01 });
    for (let i = 0; i < n(46); i++) { const a = Math.random() * 6.283, u = Math.random(), v = rr(.6, 6.5) * (1.1 - u * .75) * k; this.pf.add(p, V.set(Math.cos(a) * v, (5 + u * 19) * Math.sqrt(k), Math.sin(a) * v), { s: rr(.5, .9) * k, e: rr(2.2, 4.4) * k, l: rr(1.3, 2.7), a: rr(.5, .8), c: ['#3b3025', '#4a3d2e', '#5a4b39', '#332a21'][i % 4], b: lum, d: 1.25, g: 10 }); }
    for (let i = 0; i < n(16); i++) { const a = i / 16 * 6.283, v = rr(4, 9) * k; this.pf.add(p, V.set(Math.cos(a) * v, rr(.3, 1.6), Math.sin(a) * v), { s: .5 * k, e: rr(2.4, 4.2) * k, l: rr(1.2, 2.6), a: .5, c: '#6b5b47', b: lum, d: 2.6 }); }
    for (let i = 0; i < n(9); i++) this.pf.add(p, V.set(rr(-1, 1), rr(1.5, 4.5), rr(-1, 1)), { s: 1.1 * k, e: rr(4.2, 7) * k, l: rr(4.5, 8), a: .55, c: i % 2 ? '#57504a' : '#6e665c', b: lum, d: .9, g: -.25 });
    for (let i = 0; i < n(40); i++) this.pf.add(p, V.set(rr(-13, 13), rr(3, 18), rr(-13, 13)), { s: .10 * k, e: .02, l: rr(.4, 1.3), a: 1, c: i % 3 ? '#ffa24a' : '#fff0c4', b: 5, d: 1.3, g: 12, add: 1, pic: 2, f: .01 });
    if (far < 60) { W.set(0, 1, 0); this.chips(p, W, '#3a2d20', this.lite ? 20 : 46, 13, .11); }
    if (mark) this.scorch(p, rr(1.1, 1.4));
  }
  smoke(s) { const n = this.lite ? 20 : 34; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * s.r * .78, y = rr(-.7, 1.4), T = 3.2; this.pf.add(V.copy(s.p).setY(s.p.y - .7), W.set(Math.cos(a) * d * T, (y + .7) * T * .8, Math.sin(a) * d * T), { s: .7, e: rr(3.1, 4.5), l: s.t * rr(.86, 1), a: this.lite ? .62 : .5, c: i % 2 ? '#c9ccca' : '#b4b8b6', b: this.lum, d: T, w: rr(-.16, .16), f: .05 }); } }
  update(dt) { this.ripple(dt); this.follow();
    for (let i = this.wait.length; i--;) { const q = this.wait[i]; if ((q.t -= dt) <= 0) { this.wait.splice(i, 1); q.fn(); } }
    let ch = false; for (let i = 0; i < 48; i++) {
      const t = this.trD[i]; if (!t?.on) continue; ch = true; t.t += dt; let a, b, w;
      if (t.k === 2) { const u = t.t / .55; if (u >= 1) { t.on = false; this.tr.setMatrixAt(i, ZERO); continue; } a = 1; b = t.l; w = .02 + u * .05; this.tr.setColorAt(i, C.setScalar(.10 * (1 - u) ** 2)); this.tr.instanceColor.needsUpdate = true; }
      else { const g = t.t * SPEED + 1.5, len = Math.min(t.k ? 9 : 4.5, t.l * .6); if (g - len > t.l) { t.on = false; this.tr.setMatrixAt(i, ZERO); continue; } a = Math.max(0, g - len); b = Math.min(t.l, g); w = t.k ? .042 : .024; }
      V.copy(t.a).addScaledVector(t.d, (a + b) / 2); if (this.eye) w = Math.min(.24, Math.max(w, this.eye.distanceTo(V) * (t.k === 1 ? .0042 : .0026))); Q.setFromUnitVectors(Z, t.d); M.compose(V, Q, S.set(w, w, Math.max(.05, b - a))); this.tr.setMatrixAt(i, M);
    }
    if (ch) this.tr.instanceMatrix.needsUpdate = true; ch = false;
    for (let i = 0; i < CHIPS; i++) { const p = this.pD[i]; if (!p?.on) continue; ch = true; p.t += dt; if (p.t > p.l) { p.on = false; this.pm.setMatrixAt(i, ZERO); continue; } p.v.y -= 12 * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < .02) { p.p.y = .02; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6; } Q.setFromEuler(EU.set(p.r + p.t * 9, p.r * 2, p.t * 6)); M.compose(p.p, Q, S.set(p.x || 1, p.x || 1, p.z || 1).multiplyScalar(p.s * Math.min(1, (p.l - p.t) * 6))); this.pm.setMatrixAt(i, M); }
    if (ch) this.pm.instanceMatrix.needsUpdate = true;
    for (const m of this.fl) if (m.visible && (m.t -= dt) <= 0) m.visible = false;
    ch = false; for (let i = 0; i < 60; i++) { const c = this.cD[i]; if (!c || c.done) continue; ch = true; c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt); c.r += c.w * dt; if (c.p.y < c.f) { c.p.y = c.f; if (++c.n === 1) this.onBrass?.(c.p); if (c.n > 2 || Math.abs(c.v.y) < .5) { c.done = true; c.r = Math.PI / 2; } c.v.y *= -.34; c.v.x *= .5; c.v.z *= .5; c.w *= .5; } M.compose(c.p, Q.setFromEuler(EU.set(c.r, c.y, 0, 'YXZ')), S.set(c.sr * 1.15, c.sl * 1.15, c.sr * 1.15)); this.cs.setMatrixAt(i, M); } if (ch) this.cs.instanceMatrix.needsUpdate = true;
    this.lt -= dt; this.light.intensity = this.lt > 0 ? this.li * this.lt / this.lT : 0; this.pf.update(dt);
  }
  clear() { this.stuck.length = 0; for (const c of this.cD) if (c) c.done = true; for (const t of this.trD) if (t) t.on = false; this.wait.length = 0; for (const m of this.hm) m.n = m.count = 0; for (const p of this.pD) if (p) p.on = false; for (const m of this.fl) m.visible = false; this.pf.clear(); for (const m of [this.tr, this.pm, this.cs, this.bm]) { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; } this.lt = 0; }
}

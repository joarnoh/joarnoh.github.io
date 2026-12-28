// Armen en wapen in eerste persoon: heup, vizier, sprint, slide, terugslag, herladen en wisselen.
import * as THREE from '../lib/three.module.min.js';
import { canvasTex } from './geom.js';
import { OUTFITS, WEAPONS } from './config.js';
import { gearGeo, gearMat } from './gear.js';
import { gunGeo, gunMats, cloth, allMats, environment, hand, reticle } from './guns.js';

const shell = new THREE.LatheGeometry([[0, 0], [.0052, 0], [.0052, .0012], [.0043, .0018], [.0043, .003], [.0052, .004], [.0048, .028], [.0032, .033], [.0032, .04], [.0026, .04]].map(p => new THREE.Vector2(...p)), 14).rotateX(-Math.PI / 2);
const brass = new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: .28, metalness: 1 });
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const HOME = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), GRAB = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.3).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)), P1 = id => id === 'klik' ? .75 : 1;
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));

export class ViewModel {
  constructor(gl) {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, .01, 10);
    this.hemi = new THREE.HemisphereLight('#dcecff', '#b8a894', 2.6); this.sun = new THREE.DirectionalLight('#fff0d6', 2.6); this.sun.position.set(-.6, 1.4, .8);
    this.fill = new THREE.DirectionalLight('#dfeaff', 1.5); this.fill.position.set(-.7, .5, 1.2); this.scene.add(this.hemi, this.sun, this.sun.target, this.fill);
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.scene.add(this.g);
    const M = gunMats(); this.scene.environment = environment(gl);
    Object.assign(this.sun.shadow.camera, { left: -.55, right: .55, top: .55, bottom: -.55, near: .1, far: 3 }); this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .0015; this.sun.castShadow = true; this.sun.target.position.set(.05, -.15, -.4);
    this.body = new THREE.Mesh(undefined, M); this.mag = new THREE.Mesh(undefined, M); this.bolt = new THREE.Mesh(undefined, M); this.cover = new THREE.Mesh(undefined, M); this.cover.visible = false; // feed cover of the machine gun
    this.armR = new THREE.Group(); this.armL = new THREE.Group();
    this.g.add(this.body, this.mag, this.bolt, this.cover, this.armR, this.armL);
    this.armF = new THREE.Group(); this.armF.rotation.order = 'YXZ'; this.armF.visible = false; this.item = new THREE.Mesh(gearGeo('frag'), gearMat()); this.item.castShadow = this.item.receiveShadow = true; this.armF.add(this.item); this.scene.add(this.armF);
    this.glass = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#9fd0ff', transparent: true, opacity: .07, depthWrite: false }));
    this.g.add(this.glass);
    this.ret = new THREE.Mesh(new THREE.PlaneGeometry(.026, .026), reticle()); this.ret.renderOrder = 5; this.scene.add(this.ret);
    // flame out of the barrel: a burst facing you plus crossed tongues of fire along the barrel
    const burst = canvasTex((g, n) => { g.clearRect(0, 0, n, n); const c = n / 2; g.translate(c, c); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 15; i++) { g.rotate(Math.PI * 2 / 15 + (Math.random() - .5) * .3); const l = c * (.42 + Math.random() * .55), q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,238,180,.95)'); q.addColorStop(.35, 'rgba(255,164,52,.7)'); q.addColorStop(1, 'rgba(200,46,6,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(l * .5, -13 * Math.random(), l, 0); g.quadraticCurveTo(l * .5, 13 * Math.random(), 0, 9); g.fill(); } const q = g.createRadialGradient(0, 0, 0, 0, 0, c * .42); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(.4, 'rgba(255,214,120,.8)'); q.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, c * .42, 0, 7); g.fill(); });
    const tongue = canvasTex((g, n) => { g.clearRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const y = n / 2 + (Math.random() - .5) * 46, l = n * (.45 + Math.random() * .5), w = 8 + Math.random() * 20, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,244,206,.55)'); q.addColorStop(.3, 'rgba(255,186,72,.42)'); q.addColorStop(.7, 'rgba(240,92,18,.22)'); q.addColorStop(1, 'rgba(180,30,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, n / 2 - 7); g.bezierCurveTo(l * .3, y - w * 1.5, l * .7, y - w * .7, l, y + (Math.random() - .5) * 40); g.bezierCurveTo(l * .7, y + w * .7, l * .3, y + w * 1.5, 0, n / 2 + 7); g.fill(); } });
    const FM = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); this.flash = new THREE.Group(); this.flash.add(new THREE.Mesh(new THREE.PlaneGeometry(.21, .21), FM(burst))); const tg = new THREE.PlaneGeometry(.3, .15).translate(.14, 0, 0).rotateY(Math.PI / 2); for (const a of [0, 1.05, 2.1]) { const m = new THREE.Mesh(tg, FM(tongue)); m.rotation.z = a; this.flash.add(m); } this.flash.visible = false; this.g.add(this.flash); this.flT = .06; this.flS = 1;
    this.glow = new THREE.PointLight('#ffb35c', 0, 2.2, 1.4); this.scene.add(this.glow);
    const puff = canvasTex((g, n) => { g.clearRect(0, 0, n, n); for (let i = 0; i < 14; i++) { const x = n / 2 + (Math.random() - .5) * n * .4, y = n / 2 + (Math.random() - .5) * n * .4, q = g.createRadialGradient(x, y, 0, x, y, n * .28); q.addColorStop(0, 'rgba(225,222,216,.2)'); q.addColorStop(1, 'rgba(225,222,216,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } }, 128);
    this.smoke = Array.from({ length: 12 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.v = new THREE.Vector3(); this.scene.add(m); return m; }); this.sm = 0;
    this.shells = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(shell, brass); m.visible = false; m.v = new THREE.Vector3(); m.w = new THREE.Vector3(); this.scene.add(m); return m; }); this.si = 0;
    this.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh && [this.body, this.mag, this.bolt, this.cover].includes(o)) o.castShadow = o.receiveShadow = true; });
    this.hp = new THREE.Vector3(); this.hm = new THREE.Vector3(); Object.assign(this, { ads: 0, spr: 0, sld: 0, bob: 0, kick: 0, kv: 0, rise: 0, rv: 0, swX: 0, swY: 0, eq: 1, land: 0, lv: 0, fl: 0, lit: 1, roll: 0, amp: 0, nade: 0 });
  }
  outfit(id, team) {
    const o = { ...OUTFITS[id] }, v = team || o.accent; if (team) o.shirt = '#424a34';
    const [wool, leather] = cloth();
    for (const [g, side] of [[this.armR, 'right'], [this.armL, 'left'], [this.armF, 'left']]) { const H = hand(side, o.shirt, v); g.clear(); if (g === this.armF) g.add(this.item); for (const [geo, m] of [[H.glove, leather], [H.sleeve, wool]]) { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); } }
  }
  // now = straight away (spawn); otherwise the old weapon is put away first
  gun(id, skin, now) {
    if (!now && this.def && this.id !== id) { this.next = [id, skin]; return; } this.next = null; this.rack = now ? 1 : 0;
    const G = gunGeo(id, skin); this.id = id; this.def = G.def; this.w = WEAPONS[id];
    this.body.geometry = G.body; this.mag.geometry = G.mag; this.bolt.geometry = G.bolt; this.cover.visible = !!G.cover; if (G.cover) this.cover.geometry = G.cover; this.cover.position.set(0, 0, 0); this.cover.rotation.set(0, 0, 0);
    this.flash.position.set(...this.def.muzzle); this.flash.position.z -= .012;
    this.glass.visible = this.def.holo; this.glass.position.set(0, this.def.sight, this.def.sz); this.glass.scale.setScalar(this.def.glass); this.ret.scale.setScalar(id === 'wesp' ? .62 : 1); this.eq = 0; this.fl = 0;
  }
  resize(aspect) { this.aspect = aspect; this.cam.aspect = aspect; this.cam.fov = aspect < 1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(.36) / Math.max(.5, aspect))) : 50; this.cam.updateProjectionMatrix(); this.side = clamp(aspect * .95, .5, 1); }
  fire() {
    const w = this.w, k = w.recoil[0] * 90; this.kv += 1.1 + k * .75; this.rv += .5 + k * .9; this.roll = (Math.random() - .5) * .08; this.flT = this.fl = w.pellets || w.scope ? .085 : .055; this.flS = 1.45 * (this.id === 'kestrel' ? .55 : w.pellets ? 1.5 : w.scope ? 1.3 : P1(this.id)) * (.8 + Math.random() * .45); this.flash.rotation.z = Math.random() * 6; this.cyc = 1; this.puffs(w.pellets || w.scope ? 3 : 1);
    if (!w.scope && !w.pellets) this.eject(); else this.late = .32;
  }
  puffs(n) { this.g.updateMatrixWorld(); for (let i = 0; i < n; i++) { const m = this.smoke[this.sm++ % 12]; m.position.set(...this.def.muzzle).applyMatrix4(this.g.matrixWorld); m.v.set((Math.random() - .5) * .12, .05 + Math.random() * .08, -.35 - Math.random() * .4).applyQuaternion(this.g.quaternion); m.t = 0; m.l = .35 + Math.random() * .35; m.material.rotation = Math.random() * 6; m.visible = true; } }
  // left hand: lets go, takes the magazine out, comes back with a fresh one, slaps it in and racks the bolt
  magSwap(r, P, scope) {
    const d = this.def, m = d.magAt, l = d.lh, k = P ? [.004, m[1] - .055, m[2] + .02] : [.004, m[1] - .085, m[2] - .012], off = [-.16, m[1] - .47, m[2] + .2], rack = d.rack ? [d.rack[0], d.rack[1], d.rack[2]] : P ? [-.012, .078, .03] : scope ? [-.05, .01, -.12] : [-.052, .022, -.045];
    const K = P ? [[0, l, 0], [.1, [k[0] - .05, k[1] - .16, k[2] + .02], .8], [.18, k, 1], [.22, k, 1], [.36, off, 1], [.46, off, 1], [.6, [k[0] - .01, k[1] - .13, k[2] + .025], 1], [.67, k, 1], [.71, [k[0], k[1] - .035, k[2]], 1], [.735, k, 1], [.82, rack, .25], [.86, rack, .25], [.91, [rack[0], rack[1], rack[2] + .05], .25], [1, l, 0]]
      : [[0, l, 0], [.13, k, 1], [.18, k, 1], [.22, [k[0], k[1] - .045, k[2] + .01], 1], [.33, off, 1], [.43, off, 1], [.57, [k[0] - .012, k[1] - .12, k[2] + .03], 1], [.64, k, 1], [.68, [k[0], k[1] - .045, k[2]], 1], [.71, k, 1], [.8, [rack[0] - .03, rack[1] - .02, rack[2]], .7], [.845, rack, .7], [.88, [rack[0] - .012, rack[1] - .01, rack[2]], .7], [1, l, 0]];
    let i = 0; while (i < K.length - 2 && r > K[i + 1][0]) i++; const [t0, a, g0] = K[i], [t1, b, g1] = K[i + 1], u = ease(clamp((r - t0) / (t1 - t0))); this.hp.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
    const from = P ? .22 : .18, to = P ? .67 : .64, held = r > from && r < to; this.hm.set(0, 0, 0); if (held) this.hm.set(this.hp.x - k[0], this.hp.y - k[1], this.hp.z - k[2]); const out = held ? clamp(-this.hm.y / .3) : 0; if (held) { const c = Math.cos(out * .5), n = Math.sin(out * .5), y = k[1], z = k[2]; this.hm.y += y - (y * c - z * n); this.hm.z += z - (y * n + z * c); }
    const rk = P ? [.86, .91, .97] : [.84, .89, .93]; return { p: this.hp, g: g0 + (g1 - g0) * u, m: this.hm, mr: out * .5, show: true, bolt: scope ? Math.sin(span(r, .82, .96) * Math.PI) : r > rk[0] ? span(r, rk[0], rk[1]) * (1 - span(r, rk[1], rk[2])) : 0, jolt: [to - .015, .07], pull: [from, .07] };
  }
  // machine gun: open the cover, swap the bag with its belt, lay the belt in, close the cover, pull the handle
  beltSwap(r) {
    const d = this.def, m = d.magAt, l = d.lh, k = [-.012, m[1] - .098, m[2] + .004], off = [-.2, m[1] - .52, m[2] + .2], top = [-.045, .062, .02], up = [-.055, .175, -.02], lay = [-.07, .035, -.13], pull = [.015, .115, -.1];
    const K = [[0, l, 0], [.07, top, .5], [.09, top, .5], [.155, up, .4], [.23, k, 1], [.255, k, 1], [.36, off, 1], [.43, off, 1], [.55, [k[0] - .03, k[1] - .14, k[2] + .03], 1], [.61, k, 1], [.64, k, 1], [.69, lay, .6], [.735, [lay[0] + .03, lay[1] + .035, lay[2]], .6], [.775, up, .4], [.815, [top[0], top[1] + .01, top[2]], .4], [.835, top, .4], [.885, pull, .3], [.93, [pull[0], pull[1], pull[2] + .06], .3], [1, l, 0]];
    let i = 0; while (i < K.length - 2 && r > K[i + 1][0]) i++; const [t0, a, g0] = K[i], [t1, b, g1] = K[i + 1], u = ease(clamp((r - t0) / (t1 - t0))); this.hp.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
    const held = r > .255 && r < .61; this.hm.set(0, 0, 0); if (held) this.hm.set(this.hp.x - k[0], this.hp.y - k[1], this.hp.z - k[2]); const q = held ? clamp(-this.hm.y / .4) * .3 : 0;
    this.open = span(r, .09, .16) * (1 - span(r, .77, .83)); return { p: this.hp, g: g0 + (g1 - g0) * u, m: this.hm, mr: q, show: true, bolt: span(r, .885, .925) * (1 - span(r, .935, .955)), jolt: r > .7 ? [.825, .05] : [.6, .05], pull: [.25, .06] };
  }
  // shotgun: four shells pushed in one by one, then a pump
  shellIn(r) {
    const d = this.def, l = d.lh, port = [-.004, -.045, -.085], off = [-.13, -.42, .08], n = 4, u = clamp((r - .08) / .72) * n, i = Math.min(n - 1, u | 0), v = u - i; let a = l, b = off, k, g = 1, show = false; const mix = (A, B, t) => this.hp.set(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
    if (r < .08) { k = ease(r / .08); mix(l, off, k); g = k; } else if (r < .8) { if (v < .52) mix(off, port, ease(v / .52)); else if (v < .7) mix(port, [port[0], port[1] + .012, port[2] - .035], ease((v - .52) / .18)); else mix([port[0], port[1] + .012, port[2] - .035], i === n - 1 ? l : off, ease((v - .7) / .3)); show = v < .68; g = i === n - 1 && v > .7 ? 1 - ease((v - .7) / .3) : 1; } else { this.hp.set(...l); g = 0; }
    const bolt = r > .84 ? Math.sin(span(r, .84, .97) * Math.PI) : 0; if (r >= .8) this.hp.z += bolt * .085; this.hm.set(this.hp.x + .004, this.hp.y + .028, this.hp.z + .055); return { p: this.hp, g: g * .75, m: this.hm, mr: 0, show, bolt, jolt: [.08 + (i + .6) / n * .72, .05] };
  }
  eject() { const s = this.shells[this.si++ % 10]; this.g.updateMatrixWorld(); s.position.set(...this.def.eject).applyMatrix4(this.g.matrixWorld); s.quaternion.copy(this.g.quaternion); s.scale.setScalar(this.id === 'donder' ? 1.9 : this.id === 'naald' ? 1.5 : this.id === 'klik' ? .95 : 1.15); s.v.set(.85 + Math.random() * .5, 1 + Math.random() * .45, .1 + Math.random() * .25); s.w.set(9, 14 * Math.random(), 11); s.visible = true; s.t = 0; }
  landed(v) { this.lv -= Math.min(2.2, v * .16); }
  // free left hand in front of the camera: grenade, injector or plate. returns how far the weapon is out of the way
  useItem(u, dt) {
    const F = this.armF; if (!u) { F.visible = false; return 0; } const t = u.t, k = u.k, I = this.item, heal = k === 'med' || k === 'plate'; if (this.ik !== k) { this.ik = k; I.geometry = gearGeo(k); }
    const K = k === 'med' ? [[0, -.2, -.5, -.3, .2, .5, 0], [.34, -.07, -.13, -.4, .15, .35, .1], [.62, -.06, -.12, -.4, .1, .3, .15], [.95, .05, -.145, -.38, -.1, -.5, -1.15], [1.22, .075, -.175, -.375, -.12, -.6, -1.3], [1.42, .072, -.172, -.375, -.12, -.6, -1.3], [1.6, .0, -.2, -.34, .1, 0, -.4], [1.9, -.2, -.55, -.25, .3, .4, 0]]
      : k === 'plate' ? [[0, -.2, -.55, -.35, .3, .5, 0], [.42, -.05, -.17, -.42, .1, .25, .05], [.78, -.03, -.15, -.42, .05, .1, 0], [1.08, .0, -.3, -.2, -.5, 0, 0], [1.16, .0, -.36, -.13, -.65, 0, 0], [1.35, .0, -.36, -.13, -.65, 0, 0], [1.75, -.2, -.6, -.2, 0, .3, 0]]
      : [[0, -.2, -.48, -.28, .2, .4, 0], [.17, -.1, -.13, -.38, .1, .3, .12], [.27, -.09, -.12, -.37, .05, .25, .16], [.4, -.3, .1, -.1, .8, .6, .25], [.5, -.05, .03, -.5, -.55, .1, -.05], [.62, .06, -.2, -.5, -1.1, -.2, -.2], [.86, .0, -.6, -.3, -1.2, 0, 0]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], m = ease(clamp((t - a[0]) / (b[0] - a[0]))), L = n => a[n] + (b[n] - a[n]) * m, w = this.side; F.visible = true; F.position.set(L(1) * w, L(2), L(3)); F.rotation.set(L(4), L(5), L(6));
    I.visible = heal ? t < (k === 'plate' ? 1.2 : 9) : !u.done; if (k === 'plate') { I.position.set(.0, .07, -.05); I.rotation.set(.1, Math.PI + .15, 0); } else if (k === 'med') { I.position.set(.004, .004, -.01); I.rotation.set(1.45, 0, .1); } else { I.position.set(.0, .012, -.012); I.rotation.set(.12, .5, .05); }
    const end = k === 'med' ? 1.9 : k === 'plate' ? 1.75 : .86; return span(t, 0, .2) * (1 - span(t, end - .24, end));
  }

  // s: {ads, sprint, slide, crouch, speed, ground, dx, dy, reload(0..1 of -1), lit}
  update(s, dt) {
    if (!this.def) return;
    const w = this.w, busy = s.reload >= 0;
    this.ads = clamp(this.ads + (s.ads ? dt : -dt) / w.adsT); const A = ease(this.ads);
    this.spr = damp(this.spr, s.sprint ? 1 : 0, 11, dt); this.sld = damp(this.sld, s.slide ? 1 : 0, 12, dt);
    if (this.next) { this.eq -= dt / .21; if (this.eq <= 0) { const n = this.next; this.def = null; this.gun(n[0], n[1]); return this.update(s, .001); } } else this.eq = Math.min(1, this.eq + dt / .36);
    this.kv += (-260 * this.kick - 24 * this.kv) * dt; this.kick += this.kv * dt; this.rv += (-210 * this.rise - 20 * this.rv) * dt; this.rise += this.rv * dt;
    this.lv += (-160 * this.land - 17 * this.lv) * dt; this.land += this.lv * dt; this.roll = damp(this.roll, 0, 12, dt);
    this.swX = damp(this.swX, clamp(-s.dx * .9, -.09, .09), 12, dt); this.swY = damp(this.swY, clamp(-s.dy * .9, -.07, .07), 12, dt);
    const mv = s.ground ? clamp(s.speed / 5.4) : 0; this.amp = damp(this.amp, mv, 8, dt); this.bob = s.gait ?? this.bob + dt * (3 + s.speed * 1.4); const t = this.bob; this.fall = damp(this.fall || 0, s.ground ? 0 : clamp((s.vy || 0) * .02, -.09, .07), 9, dt);
    const calm = 1 - A * .88, bx = Math.sin(t) * .013 * this.amp * calm, by = -Math.abs(Math.cos(t)) * .015 * this.amp * calm + Math.sin(performance.now() * .0016) * .0022 * calm;
    const P = w.side, q = this.side, L = (a, b, k) => a + (b - a) * k;
    // houdingen
    let x = L(P ? .115 : .135, 0, A) * L(q, 1, A), y = L(P ? -.135 : -.165, -this.def.sight, A), z = L(P ? -.36 : -.33, w.scope ? -.2 : P ? -.4 : -.3 - this.def.sz, A), rx = 0, ry = L(.03, 0, A), rz = 0;
    const S = this.spr * (1 - A) * (busy ? .15 : 1) * (1 - this.sld);
    x += S * -.03 * q; y += S * (P ? -.02 : -.045) + Math.sin(t) * .02 * S; z += S * -.06; rx += S * (P ? .3 : .2) + Math.sin(t * 2) * .02 * S; ry += S * .74 + Math.cos(t) * .07 * S; rz += S * .16;
    const D = this.sld * (1 - A); x += D * -.09 * q; y += D * -.02; rx += D * .12; ry += D * .62; rz += D * .42;
    rz += this.sld * A * .12;
    const E = 1 - ease(clamp(this.eq)); y -= E * .3; rx -= E * (this.next ? .5 : .95); rz += E * (this.next ? .5 : -.25); ry += E * (this.next ? .4 : -.2); y += this.fall * calm * .6; rx -= this.fall * .9 * calm;
    const N = this.useItem(s.use, dt); y -= N * .2; rz -= N * .3; x += N * .075; rx -= N * .34; ry += N * .2;
    // reload: the weapon rolls towards the free hand so the magazine well stays in view
    let bolt = 0, H = null;
    if (this.rack > 0 && this.eq >= 1 && !busy) { this.rack -= dt / .5; const r = clamp(1 - this.rack); if (!P && !this.def.pump && !w.scope) { bolt = r > .35 ? span(r, .35, .6) * (1 - span(r, .66, .76)) : 0; } }
    if (busy) {
      const r = s.reload, tilt = span(r, 0, .13) * (1 - span(r, .84, 1)), jolt = (t, w) => r > t && r < t + w ? Math.sin((r - t) / w * Math.PI) : 0;
      rx += tilt * (P ? .42 : .34); rz -= tilt * (P ? .42 : .52); ry -= tilt * (P ? .05 : .12); y += tilt * (P ? .075 : .085); x -= tilt * (P ? .03 : .055); z -= tilt * .03;
      H = this.def.pump ? this.shellIn(r) : w.belt ? this.beltSwap(r) : this.magSwap(r, P, w.scope); bolt = H.bolt; const hit = H.jolt ? jolt(...H.jolt) : 0; y += hit * .016; rx += hit * .045; rz += jolt(.86, .08) * .05; if (H.pull) { y -= jolt(...H.pull) * .012; rx -= jolt(...H.pull) * .05; }
    }
    if (this.late > 0) { this.late -= dt; if (this.late <= 0) this.eject(); }
    this.cyc = Math.max(0, (this.cyc || 0) - dt / (w.scope ? .62 : w.pellets ? .46 : .07)); const cy = this.cyc > 0 ? Math.sin(Math.min(1, (1 - this.cyc) * 1.15) * Math.PI) : 0; bolt = Math.max(bolt, (w.scope || w.pellets) ? (this.cyc < .8 ? cy : 0) : cy);
    if (w.scope) { rz += cy * .1 * (this.cyc < .8 ? 1 : 0); }
    const kz = Math.max(-.02, this.kick) * L(1, .55, A), kr = this.rise * L(1, .28, A);
    this.g.position.set(x + bx + this.swX * .35 * calm, y + by + this.land * .16 + this.swY * .3 * calm + kr * .012, z + kz * .85);
    this.g.rotation.set(rx + kr * .62 + this.swY * L(.8, .2, A) + this.land * .3, ry + this.swX * L(1, .25, A), rz + this.roll * L(1, .4, A) - this.swX * .6 * calm);
    this.bolt.position.z = bolt * (this.def.pump ? .085 : P ? .04 : w.scope ? .07 : .05);
    if (this.def.hinge) { // the cover turns around the pin at its front; while firing it shivers a little
      if (!busy) this.open = damp(this.open || 0, 0, 14, dt); const an = -(this.open || 0) * 1.25 - cy * .012, [, hy, hz] = this.def.hinge, co = Math.cos(an), si = Math.sin(an); this.cover.rotation.x = an; this.cover.position.set(0, hy - (hy * co - hz * si), hz - (hy * si + hz * co)); if (!H) this.mag.position.y = 0;
    }
    // hands
    const lh = this.def.lh, bh = this.def.pump ? this.bolt.position.z : 0; this.armR.position.set(0, -.034 + this.def.grip[0], .008 - this.def.grip[1]);
    if (P) HOME.setFromEuler(EU.set(.15, -.25, -.35)); else HOME.identity();
    if (H) { this.armL.position.copy(H.p); this.armL.quaternion.slerpQuaternions(HOME, GRAB, H.g); this.mag.position.copy(H.m); this.mag.rotation.set(H.mr, 0, H.mz || 0); this.mag.visible = H.show; }
    else { this.armL.position.set(lh[0], lh[1], lh[2] + bh); this.armL.quaternion.copy(HOME); if (N > .3) this.armL.position.y -= (N - .3) * .5; this.mag.position.set(0, w.belt ? cy * .0035 : 0, 0); this.mag.rotation.set(0, 0, 0); this.mag.visible = !this.def.pump; }
    this.fl -= dt; const lit = this.fl > 0, fk = lit ? this.fl / this.flT : 0; this.flash.visible = lit; if (lit) { this.flash.children.forEach(m => { m.material.opacity = Math.min(1, fk * 1.6); }); this.flash.scale.setScalar(this.flS * (1.25 - fk * .35)); }
    this.glow.intensity = fk * this.flS * 2.4; if (this.glow.intensity) this.glow.position.set(...this.def.muzzle).applyQuaternion(this.g.quaternion).add(this.g.position);
    for (const m of this.smoke) if (m.visible) { m.t += dt; const k = m.t / m.l; if (k >= 1) { m.visible = false; continue; } m.position.addScaledVector(m.v, dt); m.v.multiplyScalar(1 - dt * 3); m.v.y += dt * .1; m.scale.setScalar(.035 + k * .13); m.material.opacity = .24 * (1 - k) ** 1.5; }
    const vis = this.def.holo ? clamp((this.ads - .55) * 2.4) : 0; this.ret.visible = vis > 0 && !busy; this.ret.material.opacity = vis; this.ret.position.set(0, 0, -.3);
    this.lit = damp(this.lit, s.lit ? 1 : .22, 7, dt); const dull = this.dull || 1; this.sun.intensity = 3.4 * this.lit * dull; this.hemi.intensity = .35 + .35 * this.lit; this.fill.intensity = .5 + this.lit; for (const m of allMats()) m.envMapIntensity = (.5 + .6 * this.lit) * (dull < 1 ? .72 : 1);
    this.hide = w.scope && this.ads > .82; this.g.visible = !this.hide;
    for (const c of this.shells) if (c.visible) { c.t += dt; c.v.y -= 5.6 * dt; c.position.addScaledVector(c.v, dt); c.rotation.x += c.w.x * dt; c.rotation.y += c.w.y * dt; c.rotation.z += c.w.z * dt; if (c.t > .8) c.visible = false; }
  }
}

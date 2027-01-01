// Armen en wapen in eerste persoon: heup, vizier, sprint, slide, terugslag, herladen en wisselen.
import * as THREE from '../lib/three.module.min.js';
import { canvasTex } from './geom.js';
import { OUTFITS, WEAPONS } from './config.js';
import { gearGeo, gearMat } from './gear.js';
import { gunGeo, gunMats, cloth, allMats, environment, reticle, shade, wetGun, fixedMats, plainMats, paintGun, beltAt, PITCH, LINKS, beltLen, faceWorld } from './guns.js';
import { tune, pickOf, SLOTS } from './parts.js';
import { armMats } from './arms.js';
import { Hand, OPEN, grasp, solidOf, lerpPose } from './hands.js';
import { HOLDS } from './holds.js';
import { label } from './emplace.js';
import { grips, MOVES, knob, lift } from './grips.js';

const shell = new THREE.LatheGeometry([[0, 0], [.0052, 0], [.0052, .0012], [.0043, .0018], [.0043, .003], [.0052, .004], [.0048, .028], [.0032, .033], [.0032, .04], [.0026, .04]].map(p => new THREE.Vector2(...p)), 14).rotateX(-Math.PI / 2);
const straight = new THREE.LatheGeometry([[0, 0], [.0056, 0], [.0058, .0012], [.0047, .0020], [.0047, .0034], [.0056, .0046], [.0055, .0225], [.0050, .0225], [.0048, .010], [0, .010]].map(p => new THREE.Vector2(...p)), 18).rotateX(-Math.PI / 2);
const BRASS = { klik: [.86, .84], swallow: [1.04, .98], tokyo: [.86, .84], donder: [1.9, 1.5], naald: [1.15, 1.35], valk: [1.15, 1.35], condor: [1.9, 2.3], anvil: [1.1, 1.25] };
const brass = new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: .28, metalness: 1 });
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const P1 = id => id === 'klik' ? .75 : 1, A1 = new THREE.Vector3(), B1 = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QI = new THREE.Quaternion(), QL = new THREE.Quaternion(), X1 = new THREE.Vector3(), Y1 = new THREE.Vector3(), Z1 = new THREE.Vector3(), M1 = new THREE.Matrix4(), LAG = [.0, .06, .12, .18, .03], EL = { wide: new THREE.Vector3(-.52, -.42, -.16), pl: new THREE.Vector3(-.36, -.44, -.02), pr: new THREE.Vector3(.38, -.42, .10), left: new THREE.Vector3(-.19, -.56, -.13), right: new THREE.Vector3(.29, -.41, .20), free: new THREE.Vector3(-.26, -.62, -.02), high: new THREE.Vector3(-.52, -.33, -.06) }, ELB = new THREE.Vector3();
const BEAM = { red: '#ff2010', green: '#30ff40', blue: '#3a6cff' };
const O3 = [0, 0, 0], SH4 = [0, -.1, .05];
const MOUTH = .100, BELT = LINKS, BM = new THREE.Matrix4(), BP = new THREE.Vector3(), BQ = new THREE.Quaternion(), BS = new THREE.Vector3(), BZ = new THREE.Vector3(0, 0, 1), BC = new THREE.Color();
const clip = new THREE.CylinderGeometry(.0056, .0056, .012, 10, 1, true, 0, 4.4).rotateX(-Math.PI / 2), iron = new THREE.MeshStandardMaterial({ color: '#3a3d40', roughness: .42, metalness: .9, side: THREE.DoubleSide });
const RIGHT = [[0, 'R', 0, O3, 0], [.05, 'R', 0, O3, 0], [.20, 'K', 'bolt', [.012, 0, .012], .5], [.24, 'K', 'bolt', O3, 0], [.78, 'K', 'bolt', O3, 0], [.82, 'K', 'bolt', [.012, -.005, .012], .5], [1, 'R', 0, O3, 0]];
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));

const l7 = new THREE.Vector3();
export class ViewModel {
  constructor(gl) {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, .01, 10);
    this.hemi = new THREE.HemisphereLight('#dcecff', '#b8a894', 2.6); this.sun = new THREE.DirectionalLight('#fff0d6', 2.6); this.sun.position.set(-.6, 1.4, .8);
    this.fill = new THREE.DirectionalLight('#dfeaff', 1.5); this.fill.position.set(-.7, .5, 1.2); this.scene.add(this.hemi, this.sun, this.sun.target, this.fill);
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.scene.add(this.g);
    const M = gunMats(); this.scene.environment = environment(gl); this.look = new THREE.Quaternion(); this.scene.onBeforeRender = () => faceWorld(this.look); this.scene.onAfterRender = () => faceWorld(null);
    Object.assign(this.sun.shadow.camera, { left: -.55, right: .55, top: .55, bottom: -.55, near: .1, far: 3 }); this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .0015; this.sun.castShadow = true; this.sun.target.position.set(.05, -.15, -.4);
    this.body = new THREE.Mesh(undefined, M); this.mag = new THREE.Mesh(undefined, M); this.bolt = new THREE.Mesh(undefined, M); this.cover = new THREE.Mesh(undefined, M); this.cover.visible = false; this.lid = new THREE.Mesh(undefined, M); this.lid.visible = false; this.mag.add(this.lid); this.print = new THREE.Mesh(...label(512, 256, .112, .056, g => { g.fillStyle = '#c3c86a'; g.font = '700 58px "Arial Narrow",Arial,sans-serif'; g.fillText('100 CARTRIDGES', 14, 62); g.fillText('7.62 MM LINKED', 14, 128); g.font = '600 38px "Arial Narrow",Arial,sans-serif'; g.fillText('BALL 4  TRACER 1', 14, 184); g.fillText('LOT BY 12 30 26', 14, 232); })); this.print.visible = false; this.print.receiveShadow = true; this.mag.add(this.print); this.tip = new THREE.Vector3(); this.sel = new THREE.Mesh(undefined, M); this.sel.visible = false; // feed cover of the machine gun
    this.bmat = fixedMats(null); this.bl = new THREE.InstancedMesh(shell, this.bmat, BELT); this.bt = new THREE.InstancedMesh(new THREE.LatheGeometry([[.0034, .0150], [.0031, .0205], [.0021, .0262], [0, .0318]].map(p => new THREE.Vector2(p[0] * 1.1, p[1] * 1.1)), 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b3261a', roughness: .5 }), BELT); for (const m of [this.bl, this.bt]) { m.visible = false; m.castShadow = m.receiveShadow = true; this.mag.add(m); }
    this.more = new THREE.Mesh(undefined, M); this.hang = new THREE.Mesh(undefined, plainMats()); this.hang.rotation.order = 'ZXY'; this.lamp = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ toneMapped: false })); this.lamp.visible = this.more.visible = this.hang.visible = false; this.torchOn = false;
    this.optic = new THREE.Mesh(undefined, M); this.beam = new THREE.Mesh(undefined, M); this.text = new THREE.Mesh(); this.hR = new Hand('right'); this.hL = new Hand('left'); this.hF = new Hand('left'); this.poseR = [...OPEN]; this.poseL = [...OPEN];
    this.trg = new THREE.Mesh(undefined, M); this.chg = new THREE.Mesh(undefined, M); this.trg.visible = this.chg.visible = false; this.g.add(this.trg, this.chg, this.sel, this.more, this.hang, this.lamp, this.body, this.mag, this.bolt, this.cover, this.beam, this.hR.root, this.hR.arm, this.hL.root, this.hL.arm);
    this.ray = new THREE.Mesh(new THREE.CylinderGeometry(.0011, .0011, 1, 6, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .2 })); this.ray.visible = false; this.scene.add(this.ray);
    this.armF = new THREE.Group(); this.armF.rotation.order = 'YXZ'; this.armF.visible = false; this.item = new THREE.Mesh(gearGeo('frag'), gearMat()); this.item.castShadow = this.item.receiveShadow = true; this.armF.add(this.item, this.hF.root); this.scene.add(this.armF, this.hF.arm);
    this.glass = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshPhysicalMaterial({ color: '#0a1016', transparent: true, opacity: .13, roughness: .02, metalness: 0, clearcoat: 1, clearcoatRoughness: .01, depthWrite: false }));
    this.g.add(this.glass);
    this.ret = new THREE.Mesh(new THREE.PlaneGeometry(.026, .026), reticle()); this.ret.renderOrder = 5; this.scene.add(this.ret);
    // flame out of the barrel: a burst facing you plus crossed tongues of fire along the barrel
    // no star: a ball of burning gas with a white heart and a torn, uneven rim. Two pictures, turned and stretched differently every shot
    const ball = seed => canvasTex((g, n) => { let a0 = seed; const R = () => (a0 = a0 * 16807 % 2147483647) / 2147483647; g.clearRect(0, 0, n, n); const c = n / 2; g.translate(c, c); g.globalCompositeOperation = 'lighter';
      const dab = (x, y, r, k, st) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${st[0]},${k})`); q.addColorStop(.45, `rgba(${st[1]},${k * .45})`); q.addColorStop(1, `rgba(${st[1]},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      const arms = Array.from({ length: 5 }, (_, i) => [i * 1.257 + R() * .9, .45 + R() * .5]);
      for (const [a, l] of arms) for (let i = 0; i < 46; i++) { const t = R(), d = t * l * c * .86, w = (1 - t) * .16 + .05, x = Math.cos(a) * d + (R() - .5) * c * w * 2.2, y = Math.sin(a) * d + (R() - .5) * c * w * 2.2; dab(x, y, c * (.05 + (1 - t) * .15 * R()), .16 * (1 - t * .6), t < .3 ? ['255,236,190', '255,170,80'] : ['255,170,84', '226,84,22']); }
      for (let i = 0; i < 60; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * c * .42; dab(Math.cos(a) * d, Math.sin(a) * d, c * (.06 + R() * .14), .13, ['255,226,170', '255,150,60']); } dab(0, 0, c * .36, .95, ['255,252,240', '255,214,140']); }, 256);
    const haze = canvasTex((g, n) => { g.clearRect(0, 0, n, n); const c = n / 2, q = g.createRadialGradient(c, c, 0, c, c, c); q.addColorStop(0, 'rgba(255,214,150,.55)'); q.addColorStop(.25, 'rgba(255,176,96,.22)'); q.addColorStop(.6, 'rgba(255,140,60,.05)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }, 128);
    const tongue = canvasTex((g, n) => { g.clearRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const y = n / 2 + (Math.random() - .5) * 46, l = n * (.45 + Math.random() * .5), w = 8 + Math.random() * 20, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,244,206,.55)'); q.addColorStop(.3, 'rgba(255,186,72,.42)'); q.addColorStop(.7, 'rgba(240,92,18,.22)'); q.addColorStop(1, 'rgba(180,30,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, n / 2 - 7); g.bezierCurveTo(l * .3, y - w * 1.5, l * .7, y - w * .7, l, y + (Math.random() - .5) * 40); g.bezierCurveTo(l * .7, y + w * .7, l * .3, y + w * 1.5, 0, n / 2 + 7); g.fill(); } });
    const FM = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); this.flash = new THREE.Group(); this.balls = [ball(71), ball(4211)].map((t, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.23, .23), FM(t)); m.position.z = -.004 * i; this.flash.add(m); return m; }); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(.85, .85), FM(haze)); this.halo.material.depthTest = false; this.flash.add(this.halo); const tg = new THREE.PlaneGeometry(.3, .15).translate(.14, 0, 0).rotateY(Math.PI / 2); for (const a of [0, 1.05, 2.1]) { const m = new THREE.Mesh(tg, FM(tongue)); m.rotation.z = a; this.flash.add(m); } this.flash.visible = false; this.g.add(this.flash); this.flT = .06; this.flS = 1;
    this.glow = new THREE.PointLight('#ffc890', 0, 2.6, 1.3); this.scene.add(this.glow);
    const puff = canvasTex((g, n) => { g.clearRect(0, 0, n, n); for (let i = 0; i < 14; i++) { const x = n / 2 + (Math.random() - .5) * n * .4, y = n / 2 + (Math.random() - .5) * n * .4, q = g.createRadialGradient(x, y, 0, x, y, n * .28); q.addColorStop(0, 'rgba(225,222,216,.2)'); q.addColorStop(1, 'rgba(225,222,216,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } }, 128);
    this.smoke = Array.from({ length: 12 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.v = new THREE.Vector3(); this.scene.add(m); return m; }); this.sm = 0;
    this.shells = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(shell, brass); m.visible = false; m.v = new THREE.Vector3(); m.w = new THREE.Vector3(); this.scene.add(m); return m; }); this.si = 0;
    this.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh && [this.body, this.trg, this.chg, this.mag, this.lid, this.bolt, this.cover, this.optic, this.beam, this.more, this.hang, this.sel].includes(o)) o.castShadow = o.receiveShadow = true; });
    this.hp = new THREE.Vector3(); this.hm = new THREE.Vector3(); Object.assign(this, { ads: 0, spr: 0, sld: 0, bob: 0, kick: 0, kv: 0, rise: 0, rv: 0, swX: 0, swY: 0, eq: 1, land: 0, lv: 0, fl: 0, lit: 1, roll: 0, amp: 0, nade: 0, ry: 0, side1: 0 });
  }
  outfit(id, team) {
    const o = { ...OUTFITS[id] }, v = team || o.accent; if (team) o.shirt = '#424a34';
    const [wool, leather] = cloth();
    for (const h of [this.hR, this.hL, this.hF]) { h.dress(leather, wool, OUTFITS[id].glove || '#6b5638', o.shirt, v, o.skin, !!o.roll); }
  }
  // now = straight away (spawn); otherwise the old weapon is put away first
  gun(id, skin, now) {
    if (!now && this.def && this.id !== id) { this.next = [id, skin]; return; } this.next = null; this.rack = now ? 1 : 0;
const fit = this.fit?.(id) || {}, G = this.G = gunGeo(id, skin, fit.sight, fit.laser, fit, !!fit.lite); this.id = id; this.def = G.def; this.w = tune(id, fit); this.camo = pickOf(id, 'camo', fit); const lk = pickOf(id, 'light', fit); this.torch = lk === 'none' ? null : SLOTS.light[1][lk][2]; this.more.visible = !!G.more; if (G.more) this.more.geometry = G.more; this.hang.visible = !!G.hang; if (G.hang) { this.hang.geometry = G.hang; this.hang.position.set(...G.def.hang); } if (this.torch) { this.lamp.position.set(...G.def.torch); this.lamp.position.z += .0046; this.lamp.scale.setScalar(G.def.torchR * .86); } this.ba = !!this.w.scope && !this.w.semi; // worked by hand after every shot
  this.grip = grips(id, G.def.S, pickOf(id, 'grip', fit)); this.mv = MOVES[id]; this.via = globalThis.RAWGRIP ? null : HOLDS[id]?.via;
    this.sel.visible = !!G.sel; if (G.sel) { this.sel.geometry = G.sel; this.sel.position.set(...this.def.sel); this.sel.rotation.x = this.def.selA[this.semis?.[this.id] ? 0 : 1]; }
    this.body.geometry = G.body; for (const k of ['trg', 'chg']) { this[k].visible = !!G[k]; if (G[k]) this[k].geometry = G[k]; } this.sq = 0; this.mag.geometry = G.mag; this.bolt.geometry = G.bolt; this.cover.visible = !!G.cover; if (G.cover) this.cover.geometry = G.cover; this.lid.visible = !!G.lid; this.print.visible = !!G.lid; if (G.lid) { this.lid.geometry = G.lid; this.print.position.set(-.046, -.080, -.0885).multiplyScalar(G.def.S); } for (const m of [this.cover, this.mag, this.bolt]) { m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.quaternion.identity(); }
    const on = { g: this.g, bolt: this.bolt, cover: this.cover }; this.optic.visible = !!G.optic; if (G.optic) this.optic.geometry = G.optic; on[this.def.sightOn].add(this.optic); this.beam.visible = !!G.beam; if (G.beam) this.beam.geometry = G.beam; this.laser = G.beam ? fit.laser : null; if (this.laser) this.ray.material.color.set(BEAM[this.laser]); this.text.removeFromParent(); this.text = G.text; on[G.text.userData.on].add(G.text);
    this.flash.position.set(...this.def.muzzle); this.flash.position.z -= .012; on[this.def.sightOn].add(this.glass); reticle(fit.shape, fit.color);
    this.glass.visible = this.def.holo; this.glass.position.set(0, this.def.sight, this.def.sz); this.glass.scale.setScalar(this.def.glass || 1); this.ret.scale.setScalar(this.def.kind === 'dot' ? .8 : this.def.kind === 'mini' ? .8 : 1); this.eq = 0; this.fl = 0;
  }
  resize(aspect) { this.aspect = aspect; this.cam.aspect = aspect; this.cam.fov = aspect < 1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(.36) / Math.max(.5, aspect))) : 50; this.cam.updateProjectionMatrix(); this.side = clamp(aspect * .95, .5, 1); }
  fire() {
    if (this.G?.round) { this.pull = 1; this.shot = (this.shot || 0) + 1; this.link(); }
    const w = this.w, k = w.recoil[0] * 90; this.kv += 1.1 + k * .75; this.rv += .5 + k * .9; this.roll = (Math.random() - .5) * .08; this.flT = this.fl = w.pellets || w.scope ? .085 : .055; this.flS = 1.45 * (this.id === 'kestrel' || this.id === 'valk' ? .8 : w.pellets ? 1.5 : w.scope ? 1.3 : P1(this.id)) * (.8 + Math.random() * .45) * w.flash; if (w.quiet) this.puffs(2); this.flash.rotation.z = Math.random() * 6; this.balls.forEach((m, i) => { m.rotation.z = Math.random() * 6; m.scale.set(.75 + Math.random() * .6, .75 + Math.random() * .6, 1); m.visible = i === 0 || Math.random() < .6; }); this.ry += (Math.random() - .5) * (.5 + k * .35); this.cyc = 1; this.puffs(w.pellets || w.scope ? 3 : 1);
    if (!this.ba && !w.pellets) this.eject(); else this.late = this.ba ? .5 : .32;
  }
  // in the film layer fire may be brighter than white, so it glows; drawn straight on the screen it may not
  film(on) { this.hdr = on ? 1.35 : 1; }
  // where the end of the barrel is in the world, d metres in front of you
  mouth(cam, d, out) { this.g.updateMatrixWorld(); out.set(...this.def.muzzle).applyMatrix4(this.g.matrixWorld).project(this.cam); const t = Math.tan(cam.fov * Math.PI / 360) * d; return out.set(out.x * t * cam.aspect, out.y * t, -d).applyMatrix4(cam.matrixWorld); }
  puffs(n) { this.g.updateMatrixWorld(); for (let i = 0; i < n; i++) { const m = this.smoke[this.sm++ % 12]; m.position.set(...this.def.muzzle).applyMatrix4(this.g.matrixWorld); m.v.set((Math.random() - .5) * .12, .05 + Math.random() * .08, -.35 - Math.random() * .4).applyQuaternion(this.g.quaternion); m.t = 0; m.l = .35 + Math.random() * .35; m.material.rotation = Math.random() * 6; m.visible = true; } }
  // position between two moments of a list [time, ...numbers]
  track(K, r, out) { let i = 0; while (i < K.length - 2 && r > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = ease(clamp((r - a[0]) / (b[0] - a[0]))); for (let k = 1; k < a.length; k++) out[k - 1] = a[k] + (b[k] - a[k]) * u; return out; }
  // moves a part around the middle of its own seat
  seat(m, piv, x, y, z, rx, rz) { m.rotation.set(rx, 0, rz); m.updateMatrix(); A1.set(...piv).applyQuaternion(m.quaternion); m.position.set(piv[0] + x - A1.x, piv[1] + y - A1.y, piv[2] + z - A1.z); }
  part(k) { return k === 'mag' ? this.mag : k === 'bolt' ? this.bolt : k === 'cover' ? this.cover : k === 'chg' ? this.chg : null; }
  // a hand at one moment: its grip, carried along by the part it holds
  hold(k, on, off, P, Q) { const g = this.grip[k]; P.copy(g.p); Q.copy(g.q); if (on === 'belt') { P.add(this.tip); if (off) { P.x += off[0]; P.y += off[1]; P.z += off[2]; } return g.a; } if (on === 'lid') this.lidHand(P, Q); const m = this.part(on === 'lid' ? 'mag' : on || (k === 'L' && this.def.pump ? 'bolt' : '')); if (m) { P.applyQuaternion(m.quaternion).add(m.position); Q.premultiply(m.quaternion); } if (off) { P.x += off[0]; P.y += off[1]; P.z += off[2]; } return g.a; }
  // the lid of the can turns round its hinge on the left; a hand on it goes along but keeps its wrist straight
  lidHand(P, Q) { const [hx, hy] = this.def.lidAt, a = this.lid.rotation.z, c = Math.cos(a), s = Math.sin(a), x = P.x - hx, y = P.y - hy; P.x = hx + x * c - y * s; P.y = hy + x * s + y * c; Q.premultiply(QL.setFromAxisAngle(BZ, a * .30)); }
  turnLid(a) { const [hx, hy] = this.def.lidAt, c = Math.cos(a), s = Math.sin(a); this.lid.rotation.z = a; this.lid.position.set(hx - hx * c + hy * s, hy - hx * s - hy * c, 0); }
  reach(h, K, r, pose) {
    let i = 0; while (i < K.length - 2 && r > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = ease(clamp((r - a[0]) / (b[0] - a[0]))), pa = this.hold(a[1], a[2], a[3], A1, QA), pb = this.hold(b[1], b[2], b[3], B1, QB); h.root.position.lerpVectors(A1, B1, u); h.root.quaternion.slerpQuaternions(QA, QB, u);
    // a hand does not slide in a straight line: it swings out round the weapon, and the fingers follow one after the other
    const far = A1.distanceTo(B1), side = h === this.hL ? -1 : 1; let o = a[4] + (b[4] - a[4]) * u; const t = clamp((r - a[0]) / (b[0] - a[0])); const via = K === this.mv?.hand ? this.via?.L?.[i] : K === this.mv?.right ? this.via?.R?.[i] : null; if (via) { const k = Math.sin(u * Math.PI); h.root.position.x += via[0] * k; h.root.position.y += via[1] * k; h.root.position.z += via[2] * k; o = clamp(o + via[3] * k); } else if (!this.noArc && a[1] !== b[1] && far > .02) { const k = Math.sin(u * Math.PI) * Math.min(.030, far * .20); h.root.position.x += side * k; h.root.position.y -= k * .25; h.root.position.z += k * .35; }
    for (let n = 0; n < 21; n++) { const f = Math.min(4, n >> 2), v = ease(clamp(t * 1.24 - LAG[f])), q = pa[n] + (pb[n] - pa[n]) * v; pose[n] = q + (OPEN[n] - q) * (o + (a[4] + (b[4] - a[4]) * v - o) * .8 * (via ? 0 : 1)); } h.set(pose);
  }
  // holding on: the fingers live a little, let go for a moment now and then to take a better hold, and open when you are startled
  still(h, k, pose, dt) {
    const a = this.hold(k, 0, null, h.root.position, h.root.quaternion), L = h === this.hL, t = this.age, g = L ? this.regrip || 0 : 0, loose = g > 0 ? Math.sin((1 - g) * Math.PI) * .34 : 0, st = (this.startle || 0) * (L ? .5 : 0);
    for (let n = 0; n < 21; n++) { const f = Math.min(4, n >> 2), j = n < 16 ? n & 3 : n - 17, live = j > 0 ? Math.sin(t * (1.1 + f * .23) + f * 1.9 + (L ? 2 : 0)) * .012 : 0, op = clamp(loose * (1 - .16 * f) + st * .55), trig = !L && f === 0 && k === 'R' && !!this.grip.sq, to = trig ? a[n] + (this.grip.sq[n] - a[n]) * (this.sq || 0) : a[n] - Math.abs(live); pose[n] = damp(pose[n], to + (OPEN[n] - a[n]) * op, st > .1 ? 40 : trig ? 60 : 22, dt); }
    if (L && loose > 0 && !this.def.pump) { h.root.position.x -= loose * .012; h.root.position.y -= loose * .010; } h.set(pose);
  }
  // hit, or a blast close by: the arms jerk, the weapon dips and comes back
  flinch(x, k = 1) { this.rv -= 1.5 * k; this.ry += (x || (Math.random() - .5)) * 2.4 * k; this.lv -= .5 * k; this.roll += (x || .4) * -.10 * k; this.startle = Math.min(1, (this.startle || 0) + .8 * k); }
  // the forearm runs from the wrist to an elbow that stays beside the body
  forearm(h, elbow, space) { const w = h.root.position, q = h.root.quaternion; A1.copy(elbow); if (space) A1.sub(space.position).applyQuaternion(QI.copy(space.quaternion).invert()); Z1.subVectors(A1, w).normalize(); X1.set(1, 0, 0).applyQuaternion(q); X1.addScaledVector(Z1, -X1.dot(Z1)).normalize(); Y1.crossVectors(Z1, X1); h.arm.position.copy(w); h.arm.quaternion.setFromRotationMatrix(M1.makeBasis(X1, Y1, Z1)); }
  // shotgun: shells one by one, each pushed up into the tube
  shells4(r) {
    const n = 4, u = clamp((r - .07) / .72) * n, i = Math.min(n - 1, u | 0), v = u - i, K = [[0, -.17, -.40, .20, .5, 0], [.44, -.004, -.060, .055, .22, 0], [.52, 0, -.046, .040, .16, 0], [.68, 0, -.006, -.018, .0, 0], [1, 0, -.006, -.018, 0, 0]], T = this.track(K, v, this.tr ||= []); this.seat(this.mag, this.def.magAt, ...T); this.mag.visible = r > .02 && r < .79 && v < .66;
    const back = v > .70 ? ease((v - .70) / .30) : 0, far = [-.166 * back, -.394 * back, .218 * back], H = i === n - 1 && v > .70 ? [[0, 'M', 'mag', O3, .5], [1, 'L', 0, O3, 0]] : null, t0 = clamp(r / .07);
    if (r < .07) this.reach(this.hL, [[0, 'L', 0, O3, 0], [1, 'M', 'mag', O3, .2]], t0, this.poseL); else if (H) { const u = (v - .70) / .30, k = Math.sin(u ** 1.6 * Math.PI); this.reach(this.hL, H, u, this.poseL); const w = this.sh4 || SH4; this.hL.root.position.x += k * w[0]; this.hL.root.position.y += k * w[1]; this.hL.root.position.z += k * w[2]; } else if (r < .79) this.reach(this.hL, [[0, 'M', 'mag', far, v > .66 && v < .95 ? .45 : 0], [1, 'M', 'mag', far, 0]], v > .66 && v < .95 ? 0 : 1, this.poseL); else this.still(this.hL, 'L', this.poseL, .1);
  }
  eject() { const s = this.shells[this.si++ % 16]; s.material = brass; this.g.updateMatrixWorld(); s.position.set(...this.def.eject).applyMatrix4(this.g.matrixWorld); s.quaternion.copy(this.g.quaternion); { const [r, l] = BRASS[this.id] || [1.05, 1.05]; s.geometry = this.w.side || this.id === 'swallow' || this.id === 'tokyo' ? straight : shell; s.scale.set(r, r, l); }; s.v.set(.85 + Math.random() * .5, 1 + Math.random() * .45, .1 + Math.random() * .25); s.w.set(9, 14 * Math.random(), 11); s.visible = true; s.t = 0; }
  // ---- belt of the machine gun: every shot pulls it one round further, out of the bag and into the feed
  // the empty link drops out on the right
  link() { const s = this.shells[this.si++ % 16]; this.g.updateMatrixWorld(); s.material = iron; s.geometry = clip; s.scale.setScalar(1); s.position.set(this.def.eject[0], this.def.eject[1] + .014, this.def.eject[2] - .03).applyMatrix4(this.g.matrixWorld); s.quaternion.copy(this.g.quaternion); s.v.set(.55 + Math.random() * .4, .35 + Math.random() * .4, -.05 + Math.random() * .2); s.w.set(16, 9, 22 * Math.random()); s.visible = true; s.t = 0; }
  belt(s, dt, busy) {
    const B = this.bl; if (!this.G.round) { B.visible = this.bt.visible = false; return; } if (B.geometry !== this.G.round) { B.geometry = this.G.round; } B.visible = this.bt.visible = true; const S = this.def.S, L = beltLen;
    this.pull = Math.max(0, (this.pull || 0) - dt / .066); const pull = this.pull, slide = pull < 1 ? pull * pull * (3 - 2 * pull) : 1;
    // the hanging part has weight: it lags behind when you turn or walk and is snatched up by every shot
    this.bx = this.bx || 0; this.bvx = (this.bvx || 0) + (-190 * this.bx - 9 * (this.bvx || 0) + this.swX * 26 + Math.sin(this.bob) * this.amp * 1.6) * dt; this.bx = clamp(this.bx + this.bvx * dt, -.012, .012);
    const left = s.ammo === undefined ? 99 : busy && s.reload > this.mv.full ? 100 : s.ammo, now = this.shot = this.shot || 0, t = performance.now() * .001;
    for (let i = 0; i < BELT; i++) {
      const id = now + i, d = (i + slide) * PITCH + this.late0, on = i < left && d < L; if (!on) { BM.makeScale(0, 0, 0); B.setMatrixAt(i, BM); this.bt.setMatrixAt(i, BM); continue; }
      const [x, y, a] = beltAt(d), free = Math.sin(clamp((d - .035) / .115) * Math.PI), h1 = Math.sin(id * 12.9), h2 = Math.sin(id * 7.7 + 2), wave = Math.sin(d * 62 - t * 58) * this.whip * free;
      BP.set((x + this.bx * free + wave * .0040 + h1 * .0004) * S, (y + wave * .0016 + (this.whip || 0) * h2 * .0007) * S, (-.1285 + h2 * .0007 + wave * h1 * .0010) * S); BQ.setFromAxisAngle(BZ, a + h1 * .06 + wave * .22); BM.compose(BP, BQ, BS.set(1, 1, 1)); B.setMatrixAt(i, BM); const k = y < -.028 ? .55 : 1, w = .80 + .20 * h1; B.setColorAt(i, BC.setRGB(k * w, k * w * (h2 > .3 ? .94 : 1), k * w * .96));
      // one in five is a tracer with a painted tip, so you see the belt travel
      if (((id % 5) + 5) % 5) { BM.makeScale(0, 0, 0); } this.bt.setMatrixAt(i, BM);
    }
    this.whip = damp(this.whip || 0, pull > 0 ? 1 : 0, pull > 0 ? 40 : 7, dt); B.instanceMatrix.needsUpdate = this.bt.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; for (const m of this.bmat) m.envMapIntensity = 1.5 * (.4 + .6 * this.lit) * ((this.dull || 1) < .3 ? .3 : 1);
  }
  landed(v) { this.lv -= Math.min(2.2, v * .16); }
  // free left hand in front of the camera: grenade, injector or plate. returns how far the weapon is out of the way
  useItem(u, dt) {
    const F = this.armF; if (!u) { F.visible = this.hF.arm.visible = false; return 0; } const t = u.t, k = u.k, I = this.item, heal = k === 'med' || k === 'plate'; if (this.ik !== k) { this.ik = k; I.geometry = gearGeo(k); }
    const K = k === 'med' ? [[0, -.2, -.5, -.3, .2, .5, 0], [.34, -.07, -.13, -.4, .15, .35, .1], [.62, -.06, -.12, -.4, .1, .3, .15], [.95, .05, -.145, -.38, -.1, -.5, -1.15], [1.22, .075, -.175, -.375, -.12, -.6, -1.3], [1.42, .072, -.172, -.375, -.12, -.6, -1.3], [1.6, .0, -.2, -.34, .1, 0, -.4], [1.9, -.2, -.55, -.25, .3, .4, 0]]
      : k === 'plate' ? [[0, -.2, -.55, -.35, .3, .5, 0], [.42, -.05, -.17, -.42, .1, .25, .05], [.78, -.03, -.15, -.42, .05, .1, 0], [1.08, .0, -.3, -.2, -.5, 0, 0], [1.16, .0, -.36, -.13, -.65, 0, 0], [1.35, .0, -.36, -.13, -.65, 0, 0], [1.75, -.2, -.6, -.2, 0, .3, 0]]
      : [[0, -.2, -.48, -.28, .2, .4, 0], [.17, -.1, -.13, -.38, .1, .3, .12], [.27, -.09, -.12, -.37, .05, .25, .16], [.4, -.3, .1, -.1, .8, .6, .25], [.5, -.05, .03, -.5, -.55, .1, -.05], [.62, .06, -.2, -.5, -1.1, -.2, -.2], [.86, .0, -.6, -.3, -1.2, 0, 0]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], m = ease(clamp((t - a[0]) / (b[0] - a[0]))), L = n => a[n] + (b[n] - a[n]) * m, w = this.side; F.visible = this.hF.arm.visible = true; F.position.set(L(1) * w, L(2), L(3)); F.rotation.set(L(4), L(5), L(6));
    I.visible = heal ? t < (k === 'plate' ? 1.2 : 9) : !u.done; if (k === 'plate') { I.position.set(0, .115, -.030); I.rotation.set(.1, Math.PI + .15, 0); } else if (k === 'med') { I.position.set(0, 0, 0); I.rotation.set(Math.PI / 2, 0, .1); } else { I.position.set(0, 0, 0); I.rotation.set(.12, .5, .05); }
    const g = (this.gg ||= {})[k] ||= k === 'plate' ? grasp('left', [0, -.022, -.020], [0, .55, -.83], [.35, .80, .5], solidOf([[0, .060, .034, .10, .085, .0125, .1, .006]], 1), { th: [.9, 0], palm: [-.004, -.0125, -.088], start: { all: [.2, .3, .2] } }) : grasp('left', k === 'med' ? [0, -.0150, .008] : [0, -.0315, .004], k === 'med' ? [.10, 1, 0] : [.1, 1, .12], [.82, 0, -.57], solidOf([k === 'med' ? [0, 0, 0, .0145, .0145, .075, 0, .0135] : k === 'frag' ? [0, 0, 0, .0300, .0315, .0300, 0, .0285] : [0, 0, 0, k === 'smoke' ? .029 : .0225, .050, k === 'smoke' ? .029 : .0225, 0, .020]], 1), { th: [.55, 0], thMax: [1.1, .9, .8] });
    const op = !heal && u.done ? 1 : k === 'plate' && t > 1.2 ? 1 : 0, A = this.poseF ||= [...g.a]; for (let n = 0; n < 21; n++) A[n] = damp(A[n], g.a[n] + (OPEN[n] * .7 - g.a[n]) * op, 24, dt); this.hF.set(A); this.hF.root.position.copy(g.p); this.hF.root.quaternion.copy(g.q);
    { const H = this.hF, P = H.root.position.clone(), Q = H.root.quaternion.clone(); H.root.position.applyQuaternion(F.quaternion).add(F.position); H.root.quaternion.premultiply(F.quaternion); this.forearm(H, EL.free, null); H.root.position.copy(P); H.root.quaternion.copy(Q); }
    const end = k === 'med' ? 1.9 : k === 'plate' ? 1.75 : .86; return span(t, 0, .2) * (1 - span(t, end - .24, end));
  }

  // s: {ads, sprint, slide, crouch, speed, ground, dx, dy, reload(0..1 of -1), lit}
  // the light of the map falls on the weapon from where the sun really stands, and its sky and ground are what the metal reflects
  meet(q, world, eye) {
    this.look.copy(q); this.scene.environment = world.dome.env || environment(); const d = (this.sd ||= new THREE.Vector3()).copy(world.sunDir).applyQuaternion((this.iq ||= new THREE.Quaternion()).copy(q).invert());
    d.z += .35; d.x -= .12; if (d.z < .1) d.z = .1; d.y = Math.max(d.y, .45); this.sun.position.copy(this.sun.target.position).addScaledVector(d.normalize(), 1.6); this.sun.color.copy(world.sun.color);
    // the nearest lamp that can see you shines on the weapon as well
    if ((this.mt = (this.mt || 0) + 1) % 8 === 1) { let b = 0, L = null; for (const l of world.map.lamps) { const d = Math.hypot(l[0] - eye.x, l[1] - eye.y, l[2] - eye.z), k = d < l[5] ? l[4] * (1 - d / l[5]) ** 1.5 : 0; if (k > b && world.sees(eye, l7.set(l[0], l[1] - .12, l[2]))) { b = k; L = l; } } this.lk = Math.min(1.6, b); if (L) { this.ld = (this.ld || new THREE.Vector3()).set(L[0] - eye.x, L[1] - eye.y, L[2] - eye.z).normalize(); this.lc = (this.lc || new THREE.Color()).set(L[3]); } }
    const k = this.ls = (this.ls || 0) + (this.lk - (this.ls || 0)) * .12, w = Math.min(1, k * 1.6), F = this.fill; F.color.set('#dfeaff'); F.position.set(-.7, .5, 1.2); if (k > .02 && this.ld) { F.color.lerp(this.lc, w); l7.copy(this.ld).applyQuaternion(this.iq); l7.z += .3; F.position.lerp(l7.multiplyScalar(1.4), w); F.intensity += k * (world.map.dark ? 2.6 : 1.2); }
  }
  update(s, dt) {
    if (!this.def) return; wetGun(s.rain ? s.rain * (s.lit2 ?? 1) : 0);
    const w = this.w, busy = s.reload >= 0; this.age = (this.age || 0) + dt; this.startle = Math.max(0, (this.startle || 0) - dt * 2.6); if (this.regrip > 0) this.regrip = Math.max(0, this.regrip - dt / .55); this.nextGrip = (this.nextGrip ?? 7) - dt; if (this.nextGrip < 0) { this.nextGrip = 8 + Math.random() * 9; if (!busy && !s.ads && !(this.cyc > 0) && !s.use) this.regrip = 1; }
    this.ads = clamp(this.ads + (s.ads ? dt : -dt) / w.adsT); const A = ease(this.ads);
    this.spr = damp(this.spr, s.sprint ? 1 : 0, 11, dt); this.sld = damp(this.sld, s.slide ? 1 : 0, 12, dt);
    if (this.next) { this.eq -= dt / .21; if (this.eq <= 0) { const n = this.next; this.def = null; this.gun(n[0], n[1]); return this.update(s, .001); } } else this.eq = Math.min(1, this.eq + dt / .36);
    // springs: the weapon is thrown back, comes forward a touch too far and settles
    for (let q = Math.max(1, Math.ceil(dt / .009)), h = dt / q; q > 0; q--) { this.kv += (-300 * this.kick - 17 * this.kv) * h; this.kick += this.kv * h; this.rv += (-230 * this.rise - 14.5 * this.rv) * h; this.rise += this.rv * h; this.ry += (-200 * this.side1 - 13 * this.ry) * h; this.side1 += this.ry * h; }
    this.lv += (-160 * this.land - 17 * this.lv) * dt; this.land += this.lv * dt; this.roll = damp(this.roll, 0, 12, dt);
    this.swX = damp(this.swX, clamp(-s.dx * .9, -.09, .09), 12, dt); this.swY = damp(this.swY, clamp(-s.dy * .9, -.07, .07), 12, dt);
    const mv = s.ground ? clamp(s.speed / 5.4) : 0; this.amp = damp(this.amp, mv, 8, dt); this.bob = s.gait ?? this.bob + dt * (3 + s.speed * 1.4); const t = this.bob; this.fall = damp(this.fall || 0, s.ground ? 0 : clamp((s.vy || 0) * .02, -.09, .07), 9, dt);
    const calm = 1 - A * .88, bx = Math.sin(t) * .013 * this.amp * calm, by = -Math.abs(Math.cos(t)) * .015 * this.amp * calm + Math.sin(performance.now() * .0016) * .0022 * calm;
    const P = w.side, q = this.side, L = (a, b, k) => a + (b - a) * k;
    // houdingen
    let x = L(P ? .108 : .135, 0, A) * L(q, 1, A), y = L(P ? -.128 : -.165, -this.def.sight, A), z = L(P ? -.40 : -.33, this.def.zoom ? -.2 : P ? -.4 : -.3 - this.def.sz, A), rx = 0, ry = L(.03, 0, A), rz = 0;
    const S = this.spr * (1 - A) * (busy ? .15 : 1) * (1 - this.sld);
    x += S * -.03 * q; y += S * (P ? -.02 : -.045) + Math.sin(t) * .02 * S; z += S * -.06; rx += S * (P ? .3 : .2) + Math.sin(t * 2) * .02 * S; ry += S * .74 + Math.cos(t) * .07 * S; rz += S * .16;
    const D = this.sld * (1 - A); x += D * -.09 * q; y += D * -.02; rx += D * .12; ry += D * .62; rz += D * .42;
    rz += this.sld * A * .12;
    const E = 1 - ease(clamp(this.eq)); y -= E * .3; rx -= E * (this.next ? .5 : .95); rz += E * (this.next ? .5 : -.25); ry += E * (this.next ? .4 : -.2); y += this.fall * calm * .6; rx -= this.fall * .9 * calm;
    const N = this.useItem(s.use, dt); y -= N * .2; rz -= N * .3; x += N * .075; rx -= N * .34; ry += N * .2;
    // reload: the weapon rolls towards the free hand so the magazine well stays in view
    let bolt = 0, H = null;
    if (this.rack > 0 && this.eq >= 1 && !busy) { this.rack -= dt / .5; const r = clamp(1 - this.rack); if (!P && !this.def.pump && !this.ba) { bolt = r > .35 ? span(r, .35, .6) * (1 - span(r, .66, .76)) : 0; } }
    if (busy) {
      const r = s.reload, tilt = span(r, 0, .13) * (1 - span(r, .84, 1)), jolt = (t, w) => r > t && r < t + w ? Math.sin((r - t) / w * Math.PI) : 0;
      rx += tilt * (P ? .42 : .34); rz -= tilt * (P ? .42 : .52); ry -= tilt * (P ? .05 : .12); y += tilt * (P ? .150 : .112); x -= tilt * (P ? .03 : .055); z -= tilt * .03;
      H = this.mv; const lock = s.empty ? 1 : 0; if (!H) { bolt = r > .84 ? Math.sin(span(r, .84, .97) * Math.PI) : 0; const i = Math.min(3, (r - .07) / .18 | 0), h = jolt(.07 + (i + .52) * .18, .045); y += h * .010; rx += h * .03; }
      else { const b = H.bolt(r); bolt = b === null ? lock : H.keep && lock && r < H.keep ? 1 + .14 * b : b; this.chg.position.z = b && this.chg.visible ? b * .042 * this.def.S : 0; for (const [t, d, k] of H.hit) { const h = jolt(t, d) * k; y += h * .015; rx += h * .045; rz += h * .03; z += h * .006; } const p = jolt(...H.pull); y -= p * .012; rx -= p * .05; rz += Math.sin(clamp((r - .2) / .4) * Math.PI) * .05; if (H.turn) { const [a, c, e, f, k] = H.turn, q = span(r, a, c) * (1 - span(r, e, f)) * k; rz += q; x -= q * .085; y -= q * .02; ry += q * .16; } if (H.open) this.open = span(r, H.open[0], H.open[1]) * (1 - span(r, H.open[2], H.open[3])); }
    }
    if (!busy && s.empty && (this.mv?.lock || P)) bolt = 1; // the last round leaves the action open
    if (this.late > 0) { this.late -= dt; if (this.late <= 0) this.eject(); }
    this.cyc = Math.max(0, (this.cyc || 0) - dt / (this.ba ? 1.02 : w.pellets ? .46 : .07)); const ct = 1 - this.cyc, bt = this.ba && this.cyc > 0 && !busy ? (ct - .24) / .54 : busy && this.ba ? (s.reload - .80) / .135 : 0, cy = this.cyc > 0 ? Math.sin(Math.min(1, ct * 1.15) * Math.PI) : 0; if (this.ba) bolt = busy ? bolt : knob(bt); else bolt = Math.max(bolt, w.pellets ? (this.cyc < .8 ? cy : 0) : cy);
    if (this.ba && this.cyc > 0) { rz += cy * .09; rx += cy * .03; y -= cy * .01; }
    const kz = Math.max(-.012, this.kick) * L(1, .55, A), kr = this.rise * L(1, .28, A);
    this.g.position.set(x + bx + this.swX * .35 * calm, y + by + this.land * .16 + this.swY * .3 * calm + kr * .012, z + kz * .85);
    this.g.rotation.set(rx + kr * .62 + this.swY * L(.8, .2, A) + this.land * .3, ry + this.side1 * L(1, .3, A) + this.swX * L(1, .25, A), rz + this.roll * L(1, .4, A) - this.swX * .6 * calm);
    const bz = bolt * (this.def.pump ? .085 : P ? .034 : w.scope ? .075 : .05); if (this.ba) { const a = lift(bt) * .95, by = .045 * this.def.S; this.bolt.rotation.set(0, 0, a); this.bolt.position.set(Math.sin(a) * by, by - Math.cos(a) * by, bz); } else this.bolt.position.set(0, 0, bz); this.bolt.quaternion.setFromEuler(this.bolt.rotation);
    if (this.def.hinge) { // the cover turns around the pin at its front; while firing it shivers a little
      if (!busy) this.open = damp(this.open || 0, 0, 14, dt); const an = -(this.open || 0) * 1.25 - cy * .012, [, hy, hz] = this.def.hinge, co = Math.cos(an), si = Math.sin(an); this.cover.rotation.x = an; this.cover.position.set(0, hy - (hy * co - hz * si), hz - (hy * si + hz * co)); this.cover.quaternion.setFromEuler(this.cover.rotation);
    }
    if (!busy) this.chg.position.z = 0;
    // the trigger goes back under the finger and springs forward again
    { const on = !busy && (this.fl > 0 || this.cyc > (this.ba ? .86 : .3)); this.sq = damp(this.sq || 0, on ? 1 : 0, on ? 70 : 16, dt); if (this.trg.visible) { const a = -.30 * this.sq, [py, pz] = this.def.trig, c = Math.cos(a), n = Math.sin(a); this.trg.rotation.x = a; this.trg.position.set(0, py - (py * c - pz * n), pz - (py * n + pz * c)); this.trg.quaternion.setFromEuler(this.trg.rotation); } }
    // magazine and hands
    if (busy && H) { const T = this.track(H.mag, s.reload, this.tr ||= []); this.seat(this.mag, this.def.magAt, ...T); this.mag.visible = true; } else if (!this.def.pump) { this.mag.position.set(0, w.belt ? cy * .0035 : 0, 0); this.mag.quaternion.identity(); this.mag.visible = true; } else if (!busy) this.mag.visible = false;
    if (this.def.lidAt) { // lid, and how far the end of the new belt has come
      this.turnLid(busy && H ? H.lid(s.reload) : damp(this.lid.rotation.z, .24, 14, dt)); const q = busy && s.reload > H.full ? 1 - H.reach(s.reload) : 0, S = this.def.S; this.late0 = q * MOUTH; const [x, y] = beltAt(this.late0 * .70 + .034), [x0, y0] = beltAt(.079); this.tip.set((x - x0) * S, (y - y0 + Math.sin(Math.min(1, q * 1.4) * Math.PI) * .010) * S, 0);
    } else this.late0 = 0;
    if (busy && H) this.reach(this.hL, H.hand, s.reload, this.poseL); else if (busy) this.shells4(s.reload); else { this.still(this.hL, 'L', this.poseL, dt); if (N > .02) { this.hL.root.position.y -= N * .5; this.hL.root.position.x -= N * .12; } }
    if (busy && H?.right) this.reach(this.hR, H.right, s.reload, this.poseR); else if (this.ba && this.cyc > 0) this.reach(this.hR, RIGHT, ct, this.poseR); else { this.still(this.hR, busy || S > .4 ? 'Rx' : 'R', this.poseR, dt);  }
    const pi = this.w.side && !busy, wd = !!this.def.lidAt && !busy; { const e = 1 - Math.exp(-13 * dt); (this.eR ||= EL.right.clone()).lerp(pi ? EL.pr : EL.right, e); (this.eL ||= EL.left.clone()).lerp(pi ? EL.pl : wd ? EL.wide : EL.left, e); } this.forearm(this.hR, this.eR, this.g); // elbows move over, they never jump
    A1.copy(this.hL.root.position).applyQuaternion(this.g.quaternion).add(this.g.position); this.forearm(this.hL, ELB.copy(this.eL).lerp(EL.high, ease(clamp((A1.y + .17) / .17))), this.g);
    this.belt(s, dt, busy); paintGun(this.camo);
    // the charm is a small pendulum: it hangs down whatever the weapon does, lags behind and dances with every shot
    if (this.hang.visible) { const g = this.g.rotation, a = this.hz = this.hz || 0, b = this.hxr = this.hxr || 0; this.hvz = (this.hvz || 0) + (-120 * (a + g.z * .9) - 5 * (this.hvz || 0) - this.swX * 90 + Math.sin(this.bob) * this.amp * 16) * dt; this.hvx = (this.hvx || 0) + (-120 * (b + g.x * .9) - 5 * (this.hvx || 0) + this.kv * 9 + Math.cos(this.bob * 2) * this.amp * 9) * dt; this.hz = clamp(a + this.hvz * dt, -1.1, .55); this.hxr = clamp(b + this.hvx * dt, -1.2, 1.2); this.hang.rotation.set(this.hxr, 0, this.hz); }
    if (this.sel.visible) this.sel.rotation.x = damp(this.sel.rotation.x, this.def.selA[this.semis?.[this.id] ? 0 : 1], 26, dt);
    this.lamp.visible = !!this.torch && this.torchOn; if (this.lamp.visible) this.lamp.material.color.set(this.torch).multiplyScalar(this.hdr > 1 ? 3.2 : 1);
    // where the laser points compared with the middle of the screen
    this.devX = this.g.rotation.x; this.devY = this.g.rotation.y - L(.03, 0, A);
    this.fl -= dt; const lit = this.fl > 0, fk = lit ? this.fl / this.flT : 0; this.flash.visible = lit; if (lit) { this.flash.children.forEach(m => { m.material.opacity = Math.min(1, fk * 1.6) * (m === this.halo ? .34 * (1 - this.ads * .6) : 1); m.material.color.setScalar(this.hdr); }); this.flash.scale.setScalar(this.flS * (1.2 - fk * .35) * (1 - this.ads * .42)); }
    this.glow.intensity = fk * this.flS * 1.9; if (this.glow.intensity) { this.glow.position.set(...this.def.muzzle); this.glow.position.x -= .05; this.glow.position.y += .085; this.glow.position.z += .03; this.glow.position.applyQuaternion(this.g.quaternion).add(this.g.position); }
    for (const m of this.smoke) if (m.visible) { m.t += dt; const k = m.t / m.l; if (k >= 1) { m.visible = false; continue; } m.position.addScaledVector(m.v, dt); m.v.multiplyScalar(1 - dt * 3); m.v.y += dt * .1; m.scale.setScalar(.035 + k * .13); m.material.color.setScalar(((this.dull || 1) < .3 ? .16 : (this.dull || 1) < 1 ? .62 : .8) + this.glow.intensity * .25); m.material.opacity = .24 * (1 - k) ** 1.5; }
    const vis = this.def.holo ? clamp((this.ads - .55) * 2.4) : 0; this.ret.visible = vis > 0 && !busy; this.ret.material.opacity = vis; this.ret.position.set(0, 0, -.3);
    this.lit = damp(this.lit, s.lit ? 1 : .22, 7, dt); const dull = this.dull || 1; this.sun.intensity = 3.4 * this.lit * dull; this.hemi.intensity = (.35 + .35 * this.lit) * (dull < .3 ? .55 : 1); this.fill.intensity = (.5 + this.lit) * (dull < .3 ? .45 : 1); const ev = (.45 + .75 * this.lit) * (dull < .3 ? 2.1 : 1); for (const m of allMats()) m.envMapIntensity = ev * 1.15; for (const m of armMats()) m.envMapIntensity = ev * 1.5;
    this.hide = !!this.def.zoom && this.ads > .82; this.g.visible = !this.hide; this.g.updateMatrixWorld(true); shade(this.G, this.g.matrixWorld);
    for (const c of this.shells) if (c.visible) { c.t += dt; c.v.y -= 5.6 * dt; c.position.addScaledVector(c.v, dt); c.rotation.x += c.w.x * dt; c.rotation.y += c.w.y * dt; c.rotation.z += c.w.z * dt; if (c.t > .8) c.visible = false; }
  }
  // thin line of light from the box to a place on the screen (x, y from -1 to 1)
  shine(x, y) { const r = this.ray; if (!this.laser || this.hide || !this.g.visible) { r.visible = false; return; } A1.set(...this.def.beam).applyMatrix4(this.g.matrixWorld); const t = Math.tan(this.cam.fov * Math.PI / 360) * 9; B1.set(x * t * this.cam.aspect, y * t, -9).sub(A1); r.visible = true; r.position.copy(A1); r.scale.y = B1.length(); r.quaternion.setFromUnitVectors(Y1.set(0, 1, 0), B1.normalize()); }
}

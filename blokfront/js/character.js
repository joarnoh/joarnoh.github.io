// Operator model: one smooth skinned mesh per outfit (one draw call), posed every frame with two-bone IK.
import * as THREE from '../lib/three.module.min.js';
import { rgb, material } from './geom.js';
import { Solid, skin, smin, cap } from './solid.js';
import { OUTFITS, SIZE } from './config.js';
import { worldGun, holdOf } from './guns.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), len = Math.hypot;
const TEAM = { '#2f78e6': ['#3f526e', '#344459', '#3f7fd8'], '#e5432f': ['#7a4a3c', '#643b30', '#d8492f'] };
// bones: 0 pelvis, 1 torso, 2 head, 3/4 upper arm L/R, 5/6 forearm, 7/8 thigh, 9/10 shin
const UA = .27, FA = .29, TH = .43, SH = .43;
const cache = {};

function build(id, team, far) {
  const key = id + team + (far ? '~' : ''); if (cache[key]) return cache[key]; const o = OUTFITS[id], T = TEAM[team];
  const S1 = rgb(T ? T[0] : o.shirt), S2 = rgb(T ? T[1] : o.shirt2), P1 = rgb(o.pants), P2 = rgb(o.pants2), SK = rgb(o.skin), VE = rgb(o.vest), GL = rgb(o.glove || '#26282b'), BT = rgb(o.boot || '#2a2622'), BA = rgb(T ? T[2] : o.accent);
  const out = { p: [], n: [], u: [], c: [], s: [], i: [] };
  const push = (g, bone, flip) => { const a = g.attributes, b = out.p.length / 3, m = flip ? -1 : 1, n = a.position.count; for (let i = 0; i < n; i++) { out.p.push(a.position.getX(i) * m, a.position.getY(i), a.position.getZ(i)); out.n.push(a.normal.getX(i) * m, a.normal.getY(i), a.normal.getZ(i)); out.c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); out.u.push(0, 0); out.s.push(bone, 0, 0, 0); } const ix = g.index ? g.index.array : [...Array(n).keys()]; for (let i = 0; i < ix.length; i += 3) flip ? out.i.push(b + ix[i], b + ix[i + 2], b + ix[i + 1]) : out.i.push(b + ix[i], b + ix[i + 1], b + ix[i + 2]); };
  const camo = (a, b) => (p, k) => { const v = Math.sin(p[0] * 31 + Math.sin(p[1] * 27) * 1.6) * Math.cos(p[1] * 24 + p[2] * 35 + Math.sin(p[0] * 40)), c = v > .12 ? b : a; return c.map(q => q * k); };
  const soft = (f, lo, hi, s, col, bone, both) => { const g = skin(f, lo, hi, far ? s * 1.9 : s, col); push(g, bone); if (both !== undefined) push(g, both, true); };
  const hard = (fn, bone, both) => { const s = new Solid(!!far, true); fn(s); const g = s.build(['a']); push(g, bone); if (both !== undefined) push(g, both, true); };
  const E = (x, y, z, a, b, c, X, Y, Z) => { const k = len((x - X) / a, (y - Y) / b, (z - Z) / c); return (k - 1) * Math.min(a, b, c); };
  const shirt = camo(S1, S2), pants = camo(P1, P2), flat = c => (p, k) => c.map(q => q * k);

  // pelvis and belt
  soft((x, y, z) => smin(E(x, y, z, .142, .13, .108, 0, .0, .005), smin(cap(x, y, z, [-.075, -.02, 0], [-.095, -.09, 0], .078, .076), cap(x, y, z, [.075, -.02, 0], [.095, -.09, 0], .078, .076), .03), .05), [-.22, -.22, -.17], [.22, .16, .17], .021, (p, k) => (p[1] > .035 && p[1] < .085 ? rgb('#1e1f20') : pants(p, 1)).map(q => q * k), 0);
  // torso with neck
  soft((x, y, z) => { let d = E(x, y, z, .165, .24, .112, 0, .17, .0); d = smin(d, E(x, y, z, .195, .17, .122, 0, .33, .0), .06); d = smin(d, cap(x, y, z, [-.165, .405, .005], [.165, .405, .005], .066, .066), .07); return smin(d, cap(x, y, z, [0, .43, .008], [0, .56, -.012], .056, .054), .035); }, [-.27, -.1, -.17], [.27, .6, .17], .024, (p, k) => (p[1] > .5 ? SK : shirt(p, 1)).map(q => q * k), 1);
  // plate carrier, pouches, straps and pack
  hard(s => {
    const c = o.vest, d = o.pouch || o.vest, K = '#1d1f20', b = { bevel: .012, wear: .04 };
    s.front([[-.135, .06, .03], [.135, .06, .03], [.145, .27, .03], [.095, .39, .02], [-.095, .39, .02], [-.145, .27, .03]], .05, .098, 'a', c, b); s.front([[-.145, .04, .03], [.145, .04, .03], [.15, .3, .03], [.1, .42, .02], [-.1, .42, .02], [-.15, .3, .03]], .05, -.15, 'a', c, b);
    for (const x of [-.178, .178]) s.side([[-.1, .05, .02], [.105, .05, .02], [.105, .2, .02], [-.1, .2, .02]], .03, 'a', c, { x, bevel: .009, wear: .04 });
    for (const x of [-.092, 0, .092]) { s.front([[x - .038, .065, .008], [x + .038, .065, .008], [x + .037, .2, .008], [x - .037, .2, .008]], .045, .142, 'a', d, { bevel: .008, wear: .05 }); s.front([[x - .034, .15, .005], [x + .034, .15, .005], [x + .034, .212, .008], [x - .034, .212, .008]], .012, .183, 'a', c, { bevel: .003, wear: .1 }); }
    for (const y of [.235, .262, .289]) s.front([[-.115, y, .002], [.115, y, .002], [.115, y + .013, .002], [-.115, y + .013, .002]], .006, .146, 'a', d, { bevel: .002, wear: .15 }); s.front([[.045, .3, .004], [.1, .3, .004], [.1, .335, .004], [.045, .335, .004]], .006, .146, 'a', T ? T[2] : o.accent, { bevel: .002, wear: 0 });
    for (const x of [-.108, .108]) s.side([[-.13, .33, .02], [-.09, .45, .03], [.05, .455, .03], [.125, .34, .02], [.1, .34, .02], [.04, .425, .03], [-.075, .425, .03], [-.105, .33, .02]], .05, 'a', c, { x, bevel: .008, wear: .05 });
    if (o.pack !== false) { s.front([[-.12, .05, .03], [.12, .05, .03], [.115, .36, .05], [-.115, .36, .05]], .1, -.25, 'a', d, { bevel: .024, wear: .05 }); s.front([[-.085, .08, .02], [.085, .08, .02], [.08, .22, .02], [-.08, .22, .02]], .04, -.285, 'a', c, { bevel: .013, wear: .06 }); }
    s.front([[-.16, .24, .008], [-.11, .24, .008], [-.11, .36, .008], [-.16, .36, .008]], .04, .125, 'a', K, { bevel: .007, wear: .12 }); s.turn([[0, .005], [.16, .003], [.16, 0]], 'a', K, { axis: 'y', x: -.15, y: .36, f: .14, seg: 8 });
  }, 1);
  // head: face, goggles, ears
  const mask = o.face === 'mask';
  soft((x, y, z) => { let d = E(x, y, z, .083, .112, .098, 0, .13, .004); d = smin(d, E(x, y, z, .062, .06, .07, 0, .065, -.028), .04); d = smin(d, cap(x, y, z, [0, .13, -.095], [0, .098, -.108], .011, .016), .018); d = smin(d, E(x, y, z, .012, .03, .02, Math.sign(x || 1) * .086, .118, .01), .01); return smin(d, cap(x, y, z, [0, .0, .008], [0, .07, .008], .052, .052), .03); }, [-.12, -.05, -.14], [.12, .27, .13], .0125, (p, k) => { const e = Math.abs(Math.abs(p[0]) - .031), eye = p[2] < -.07 && Math.abs(p[1] - .137) < .012 && e < .015; const c = mask && (p[1] < .108 || p[1] > .168 || p[2] > -.03) ? rgb(o.hair) : eye ? rgb('#17130f') : p[1] > .19 || (p[2] > .02 && p[1] > .06) ? rgb(o.hair) : p[1] < .087 && p[1] > .078 && p[2] < -.07 && Math.abs(p[0]) < .024 ? SK.map(v => v * .5) : !mask && o.beard && p[1] < .1 && p[1] > .01 ? rgb(o.hair) : SK; return c.map(q => q * k); }, 2);
  const HC = o.hatc, dome = (r, y0) => (x, y, z) => -smin(-E(x, y, z, r, r * 1.02, r * 1.13, 0, .135, .008), y - y0 - Math.max(0, -z - .02) * .35 + Math.max(0, z) * .55, .02);
  if (o.hat === 'helmet') { soft(dome(.126, .128), [-.15, .03, -.17], [.15, .29, .18], .0135, camo(rgb(HC), rgb(o.hatc2 || HC)), 2); hard(s => { const K = '#191b1c'; for (const x of [-.12, .12]) { s.side([[-.075, .125, .02], [.05, .13, .02], [.045, .165, .01], [-.07, .165, .01]], .012, 'a', K, { x, bevel: .004 }); s.turn([[x < 0 ? -.014 : 0, 0], [x < 0 ? -.014 : 0, .034], [x < 0 ? -.004 : .004, .042], [x < 0 ? .012 : .016, .042], [x < 0 ? .012 : .016, 0]].map(q => q), 'a', o.gear || K, { axis: 'x', x: x < 0 ? -.108 : .1, y: .1, f: -.01, seg: 18, wear: .1 }); } s.front([[-.02, .2, .004], [.02, .2, .004], [.016, .235, .006], [-.016, .235, .006]], .025, .118, 'a', K, { bevel: .004 }); }, 2); }
  if (o.hat === 'cap' || o.hat === 'boonie') { soft(dome(.108, .16), [-.14, .1, -.15], [.14, .27, .15], .0125, flat(rgb(HC)), 2); hard(s => { if (o.hat === 'cap') for (const [x, w, d] of [[0, .08, 0], [-.05, .045, .008], [.05, .045, .008]]) s.side([[.07, .19 - d], [.135, .186 - d, .01], [.18 - d * 2, .176 - d, .01], [.181 - d * 2, .169 - d, .004], [.13, .177 - d, .01], [.07, .178 - d]], w, 'a', HC, { x, bevel: .003, wear: .02 }); else s.turn([[0, .1], [-.006, .13], [-.018, .175], [-.012, .178], [.004, .13], [.012, .1]], 'a', HC, { axis: 'y', y: .172, f: -.006, seg: 26, wear: .02 }); }, 2); }
  if (o.hat === 'hood') soft((x, y, z) => Math.max(smin(E(x, y, z, .125, .145, .135, 0, .14, .02), E(x, y, z, .13, .07, .12, 0, .0, .03), .06), -E(x, y, z, .082, .115, .14, 0, .115, -.11)), [-.16, -.09, -.15], [.16, .32, .2], .0145, flat(rgb(HC)), 2);
  if (o.goggles) { soft((x, y, z) => { const a = Math.abs(x); return smin(E(a, y, z, .04, .031, .03, .034, .138, -.088), cap(x, y, z, [-.03, .138, -.098], [.03, .138, -.098], .018, .018), .02); }, [-.1, .09, -.14], [.1, .19, -.04], .0095, (p, k) => (p[2] < -.106 && Math.abs(p[1] - .138) < .02 ? rgb(o.lens || '#d98a2b') : rgb('#17191a')).map(q => q * k), 2); }
  // arms: sleeve, team band, glove
  soft((x, y, z) => smin(E(x, y, z, .068, .075, .068, 0, -.01, 0), cap(x, y, z, [0, -.02, 0], [0, -UA, 0], .056, .046), .03) + Math.sin(y * 70 + x * 20) * .0018, [-.09, -.35, -.09], [.09, .09, .09], .021, (p, k) => (p[1] < -.085 && p[1] > -.135 ? BA : shirt(p, 1)).map(q => q * k), 3, 4);
  soft((x, y, z) => { let d = cap(x, y, z, [0, .0, 0], [0, -.2, 0], .047, .036); d = smin(d, cap(x, y, z, [0, -.215, 0], [0, -.275, -.004], .036, .041), .012); d = smin(d, cap(x, y, z, [-.022, -.305, -.012], [.022, -.305, -.012], .027, .026), .02); d = smin(d, cap(x, y, z, [.03, -.25, -.02], [.034, -.295, -.036], .014, .012), .012); return d + (y > -.19 ? Math.sin(y * 85) * .0012 : 0); }, [-.08, -.36, -.09], [.08, .07, .08], .017, (p, k) => (p[1] < -.195 ? GL : shirt(p, 1)).map(q => q * k), 5, 6);
  // legs: trousers, knee pads, boots
  soft((x, y, z) => cap(x, y, z, [0, .0, 0], [0, -TH, 0], .081, .058) + Math.sin(y * 48 + z * 25) * .0022, [-.12, -.52, -.12], [.12, .11, .12], .024, pants, 7, 8);
  soft((x, y, z) => { let d = cap(x, y, z, [0, .0, 0], [0, -.31, .008], .062, .047); d = smin(d, E(x, y, z, .046, .062, .032, 0, -.012, -.058), .008); d = smin(d, cap(x, y, z, [0, -.3, .012], [0, -.385, .016], .05, .049), .01); d = smin(d, cap(x, y, z, [0, -.405, .02], [0, -.412, -.12], .046, .04), .03); return Math.max(d, -(y + SH + .012)); }, [-.09, -.47, -.19], [.09, .09, .1], .0185, (p, k) => (p[1] < -.425 ? rgb('#121110') : p[1] < -.275 ? BT : p[2] < -.052 && p[1] > -.085 && p[1] < .06 ? rgb('#1f2122') : pants(p, 1)).map(q => q * k), 9, 10);
  hard(s => { s.side([[-.045, -.03, .01], [.04, -.03, .01], [.035, -.19, .012], [-.03, -.19, .012]], .04, 'a', '#1b1d1e', { x: .1, bevel: .008, wear: .1 }); s.side([[-.055, .0, .006], [-.02, -.03, .006], [.0, .03, .006], [-.03, .045, .006]], .024, 'a', '#141516', { x: .108, bevel: .005, wear: .2 }); s.box(.0, -.09, 0, .19, .025, .18, 'a', '#1b1d1e', { bevel: .006 }); }, 8);
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', out.p, 3], ['normal', out.n, 3], ['uv', out.u, 2], ['color', out.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.s, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.s.map((_, i) => i % 4 ? 0 : 1), 4)); g.setIndex(out.i);
  return cache[key] = g;
}
export const warmOutfit = (id, team) => { build(id, team); build(id, team, true); };

const SPOT = {};
function spotMat() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), e = g.createRadialGradient(32, 32, 2, 32, 32, 32); e.addColorStop(0, 'rgba(10,8,5,.75)'); e.addColorStop(.45, 'rgba(10,8,5,.42)'); e.addColorStop(1, 'rgba(10,8,5,0)'); g.fillStyle = e; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a, b, t) => a + (b - a) * t;
const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), IDENT = [new THREE.Matrix4()], t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ');

export class Character {
  constructor(outfit, team, weapon, skinId) {
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.bones = Array.from({ length: 11 }, () => new THREE.Bone());
    this.root.scale.setScalar(SIZE.scale); this.near = build(outfit, team); this.far = build(outfit, team, true); const m = this.mesh = new THREE.SkinnedMesh(this.near, material('model')); m.frustumCulled = false; for (const b of this.bones) m.add(b); m.bind(new THREE.Skeleton(this.bones, this.bones.map(() => IDENT[0].clone())), new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; this.root.add(m);
    this.skin = skinId; this.setGun(weapon); this.reset(); this.dead = null; this.lp = V(); this.phase = Math.random() * 6;
  }
  reset() { this.c = this.sl = this.air = this.kick = this.rl = this.sp = this.run = 0; this.mx = 0; this.mz = -1; this.first = true; }
  setGun(id) { if (this.gid === id) return; this.gid = id; if (this.gun) this.root.remove(this.gun); this.gun = worldGun(id, this.skin); this.gun.rotation.order = 'YXZ'; this.gun.castShadow = this.live !== false; this.root.add(this.gun); this.hold = holdOf(id); }
  setLive(on) { this.live = on; this.mesh.castShadow = this.gun.castShadow = on; if (!on && !this.spot) { this.spot = new THREE.Mesh(SPOT.g ||= new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), SPOT.m ||= spotMat()); this.spot.position.y = .035; this.spot.renderOrder = 2; this.root.add(this.spot); } if (this.spot) this.spot.visible = !on; }
  // out of sight: nothing is drawn or posed
  hide(on) { if (this.hid === on) return; this.hid = on; this.mesh.visible = this.gun.visible = !on; if (this.spot) this.spot.visible = !on && !this.live; }
  // simpler body beyond about twenty metres
  detail(d) { const g = d > (this.live ? 21 : 12) - (this.mesh.geometry === this.far ? 2 : 0) ? this.far : this.near; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  dispose() { this.mesh.skeleton.dispose(); }
  shot() { this.kick = 1; }
  // world position of the barrel, or the given fallback when not posed
  muzzle(o) { if (this.hid || this.dead) return o; this.root.updateMatrixWorld(true); return o.set(0, .05, -this.hold.mz0).applyMatrix4(this.gun.matrixWorld); }

  bone(i, from, to, fwd) { Y.subVectors(from, to).normalize(); X.crossVectors(Y, fwd).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); const b = this.bones[i]; b.quaternion.setFromRotationMatrix(M); b.position.copy(from); }
  // from joint a to target t over a joint that bends towards pole
  ik(i, j, a, t, l1, l2, pole, fwd) {
    t1.subVectors(t, a); let d = t1.length(); const max = l1 + l2 - .004; if (d > max) { t1.multiplyScalar(max / d); d = max; } t1.divideScalar(d || 1); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize(); t3.copy(a).addScaledVector(t1, x).addScaledVector(t2, h); t4.copy(a).addScaledVector(t1, d); this.bone(i, a, t3, fwd || BACK); this.bone(j, t3, t4, fwd || BACK);
  }
  // s: {p, yaw, pitch, speed, crouch, slide, ground, reload}
  pose(s, dt) {
    if (this.dead) return; const r = this.root, dx = s.p.x - this.lp.x, dz = s.p.z - this.lp.z, moved = len(dx, dz); this.lp.copy(s.p); r.position.copy(s.p); r.rotation.set(0, s.yaw, 0); if (this.hid) return;
    if (moved > .002 && moved < 1 && !this.first) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), k = 1 - Math.exp(-14 * dt); this.mx += ((dx * c - dz * n) / moved - this.mx) * k; this.mz += ((dx * n + dz * c) / moved - this.mz) * k; } this.first = false;
    const v = Math.min(9, s.speed / SIZE.scale); this.sp = damp(this.sp, v, 11, dt); this.c = damp(this.c, s.crouch ? 1 : 0, 12, dt); this.sl = damp(this.sl, s.slide ? 1 : 0, 13, dt); this.air = damp(this.air, s.ground ? 0 : 1, 12, dt); const pk = this.pk = damp(this.pk || 0, s.pk || 0, 14, dt), HX = pk * .17; this.kick = damp(this.kick, 0, 15, dt); this.rl = damp(this.rl, s.reload ? 1 : 0, 9, dt); this.run = damp(this.run, v > 4.5 ? 1 : 0, 9, dt); this.age = (this.age || 0) + dt;
    const go = Math.min(1, this.sp / 1.2), A = (.16 + .062 * this.sp) * go, w = Math.PI * this.sp / (2 * Math.max(.16, A)); this.phase += Math.min(16, w) * dt; const ph = this.phase, sl = this.sl, c = this.c, run = this.run, br = Math.sin(this.age * 1.7) * .006;
    const hip = mix(mix(.9, .56, c), .34, sl) - Math.abs(Math.cos(ph)) * .035 * go * (1 - sl) + this.air * .03, lean = c * .3 + run * .3 + go * .06 - sl * .62, sway = Math.sin(ph) * .05 * go * (1 - sl), HZ = c * .07 + sl * .1;
    const B = this.bones; B[0].position.set(HX, hip, HZ); B[0].rotation.set(-lean * .4 , sway * 1.6, Math.sin(ph) * .03 * go - pk * .16);
    EU.set(-lean, -sway * 2.2 - .28 * (1 - run), -pk * .5); q1.setFromEuler(EU); const T = t(HX, hip + .06, HZ); B[1].position.copy(T); B[1].quaternion.copy(q1); const at = (x, y, z, o) => o.set(x, y, z).applyQuaternion(q1).add(T);
    at(0, .53 + br, -.005, B[2].position); B[2].rotation.order = 'YXZ'; B[2].rotation.set(s.pitch * .75 - .04, 0, -pk * .22);
    // weapon in the shoulder, lowered while sprinting
    const g = this.gun, H = this.hold, pit = s.pitch * (1 - run * .7) - run * .55 - this.rl * .35, yw = run * .62; at(.105 - (H.side ? .1 : 0) - run * .06, .36 - run * .13, 0, g.position); g.rotation.set(pit, yw, this.rl * -.4 - pk * .3); const reach = H.side ? .47 : .27; q1.setFromEuler(g.rotation); g.position.add(t4.set(0, .0, -reach + this.kick * .045).applyQuaternion(q1));
    const RH = t5.set(.0, -.045, .012).applyQuaternion(q1).add(g.position), dip = this.rl * (.5 + .5 * Math.sin(this.age * 5.2)), LH = t6.set(H.x + (H.side ? -.03 : -.012), mix(H.y - .035, H.my - .1 - dip * .22, this.rl), mix(H.z, H.mz + .02 + dip * .1, this.rl)).applyQuaternion(q1).add(g.position);
    q1.copy(B[1].quaternion); this.ik(4, 6, at(.2, .405, .005, t7), RH, UA, FA, P1.set(.75, -.8, .35)); this.ik(3, 5, at(-.2, .405, .005, t7), LH, UA, FA, P1.set(-.8, -.75, .1));
    // feet: planted while on the ground, lifted while swinging forward
    for (const e of [-1, 1]) {
      const u = (((ph + (e > 0 ? Math.PI : 0)) / (Math.PI * 2)) % 1 + 1) % 1, st = u < .5 ? 1 - u * 4 : -1 + (u - .5) * 4, up = u < .5 ? 0 : Math.sin((u - .5) * 6.283) * (.09 + .11 * run) * go, wide = .115 + c * .03;
      const F = t5.set(e * wide + this.mx * st * A, .43 * 0 + up + .012, this.mz * st * A + (1 - go) * (e * .1 + c * e * .16) + .02); if (sl > .01) F.lerp(t6.set(e * .13, e > 0 ? .1 : .03, e > 0 ? -.62 : -.36), sl); if (this.air > .01) F.lerp(t6.set(e * .13, .16 + (e > 0 ? .1 : 0), e * -.12), this.air * (1 - sl));
      const J = t7.set(e * .098 + HX, hip - .05, HZ); this.ik(e > 0 ? 8 : 7, e > 0 ? 10 : 9, J, F, TH, SH, P1.set(e * .18, 0, -1), BACK);
    }
  }
  // knocked over: falls away from the shot and stays down for a moment
  break(dir, floor) { this.dead = { t: 0, a: Math.atan2(dir.x, dir.z), y: floor, s: .85 + Math.random() * .3, tw: (Math.random() - .5) * .9, from: this.bones.map(b => [b.position.clone(), b.quaternion.clone()]) }; if (this.spot) this.spot.visible = false; this.hide(false); }
  tickBreak(dt) {
    const d = this.dead; d.t += dt * d.s; const k = Math.min(1, d.t / .55), e = k * k * (1.35 - .35 * k), r = this.root; q1.setFromAxisAngle(t1.set(Math.cos(d.a), 0, -Math.sin(d.a)), e * 1.5); q1.multiply(t8.setFromAxisAngle(t2.set(0, 1, 0), this.yaw0 ?? (this.yaw0 = r.rotation.y))); q1.multiply(t8.setFromAxisAngle(t2.set(0, 1, 0), d.tw * e)); r.quaternion.copy(q1);
    r.position.y += (d.y + .1 * e - r.position.y) * Math.min(1, dt * 14) - (d.t > 2.6 ? dt * .5 : 0); const B = this.bones, f = d.from, w = Math.min(1, d.t * 3), S = Math.sin(d.t * 9) * Math.exp(-d.t * 3); for (const [i, x] of [[3, -.9], [4, .8], [5, -.5], [6, .45]]) { B[i].quaternion.copy(f[i][1]).multiply(t8.setFromAxisAngle(t2.set(0, 0, 1), x * w + S * .2)); } for (const i of [5, 6]) { t1.set(0, -UA, 0).applyQuaternion(B[i - 2].quaternion).add(B[i - 2].position); B[i].position.copy(t1); }
    B[2].quaternion.copy(f[2][1]).multiply(t8.setFromAxisAngle(t2.set(1, 0, 0), .5 * w)); const g = this.gun; g.position.y -= dt * 1.2 * (d.t < .5 ? 1 : 0); g.rotation.z += dt * (d.t < .5 ? 4 : 0); return d.t < 3.3;
  }
  heal() { this.dead = null; this.yaw0 = undefined; this.reset(); this.gun.scale.setScalar(1); this.hide(false); if (this.spot) this.spot.visible = !this.live; }
}
const BACK = V(0, 0, 1), P1 = V(), t5 = V(), t6 = V(), t7 = V(), t8 = new THREE.Quaternion(), t0 = V(), t = (x, y, z) => t0.set(x, y, z);

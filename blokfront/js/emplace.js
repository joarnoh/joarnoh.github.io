// Fixed machine guns behind the windows: tripod, cradle, the gun itself with its belt, and the rules for aiming one.
import * as THREE from '../lib/three.module.min.js';
import { Solid } from './solid.js';
import { fixedMats } from './guns.js';
import { material } from './geom.js';
import { bakedHand } from './hands.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KINDS = ['coat', 'poly', 'steel', 'dark'];
export const MG = { name: 'Mounted HMG', dmg: 36, rpm: 540, spread: .0055, ads: .0055, recoil: [.0030, .0026], range: [45, 95, .8], sound: 'lmg', yaw: .78, up: .34, down: -.30, bore: 1.42, sight: .1535, back: .66, stand: .92, auto: true };
const PH = '#4d524e', PH2 = '#3d423f', K = '#141517', ST = '#7d8186', OD = '#474b35', BR = '#b08a3e', CU = '#a8613a';

// a part built along its own axis and then laid in place from a to b
function limb(s, a, b, fn) {
  const t = new Solid(s.lo, s.rough), d = V().subVectors(b, a), L = d.length(); fn(t, L); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), v = V();
  for (const k in t.g) { const A = t.g[k], B = s.g[k] || (s.g[k] = { p: [], n: [], u: [], c: [], w: [] }); for (let i = 0; i < A.p.length; i += 3) { v.fromArray(A.p, i).applyQuaternion(q).add(a); B.p.push(v.x, v.y, v.z); v.fromArray(A.n, i).applyQuaternion(q); B.n.push(v.x, v.y, v.z); } for (let i = 0; i < A.u.length; i++) B.u.push(A.u[i]); for (let i = 0; i < A.c.length; i++) B.c.push(A.c[i]); for (let i = 0; i < A.w.length; i++) B.w.push(A.w[i]); }
}
const bolt = (s, x, y, f, r = .006, side = 1) => { s.turn(side > 0 ? [[0, r * 1.35], [.0022, r * 1.35], [.0022, r], [.006, r * .92], [.006, 0]] : [[-.006, 0], [-.006, r * .92], [-.0022, r], [-.0022, r * 1.35], [0, r * 1.35]], 'steel', '#5d6165', { axis: 'x', x, y, f, seg: 6, wear: .35 }); };

// three legs, a post and a turning ring; stands on the floor, the ring is at height 0
function base(s) {
  const h = MG.bore - .14; s.turn([[-.34, 0], [-.34, .030], [-.33, .034], [-.10, .034], [-.09, .046], [-.03, .046], [-.024, .058], [-.004, .060], [0, .052], [0, 0]], 'coat', PH, { axis: 'y', seg: 28, wear: .3 }); s.turn([[-.024, .062], [-.018, .064], [-.010, .064], [-.006, .062]], 'steel', ST, { axis: 'y', seg: 28, wear: .3 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * 6.283 + Math.PI, c = Math.sin(a), n = Math.cos(a), H = V(c * .040, -.15, n * .040), F = V(c * .60, -h + .045, n * .60), M = V().lerpVectors(H, F, .52);
    limb(s, H, V().lerpVectors(H, F, .60), (t, L) => { t.turn([[0, 0], [0, .024], [.012, .026], [.05, .0255], [L - .06, .0255], [L - .055, .031], [L - .012, .031], [L - .006, .027], [L, .026], [L, 0]], 'coat', PH, { axis: 'y', seg: 20, wear: .3 }); });
    limb(s, V().lerpVectors(H, F, .55), F, (t, L) => { t.turn([[0, 0], [0, .0185], [L, .0185], [L, 0]], 'steel', '#6b6f73', { axis: 'y', seg: 18, wear: .25 }); for (let k = 1; k < 7; k++) t.turn([[L * .1 + k * .052, .0188], [L * .1 + k * .052 + .002, .0170], [L * .1 + k * .052 + .008, .0170], [L * .1 + k * .052 + .010, .0188]], 'dark', K, { axis: 'y', seg: 14 }); });
    // spade foot with a spike
    s.turn([[0, 0], [0, .058], [.006, .062], [.012, .058], [.020, .030], [.05, .024], [.05, 0]], 'coat', PH2, { axis: 'y', x: c * .62, y: -h, f: -n * .62, seg: 22, wear: .5 });
    // clamp lever on the sliding leg, stay towards the post
    const P = V().lerpVectors(H, F, .58), side = V(n, 0, -c); limb(s, V().copy(P).addScaledVector(side, .024), V().copy(P).addScaledVector(side, .075).setY(P.y + .03), (t, L) => t.turn([[0, 0], [0, .007], [L - .02, .0055], [L - .012, .010], [L - .003, .010], [L, 0]], 'steel', ST, { axis: 'y', seg: 12, wear: .3 }));
    limb(s, V(c * .03, -.325, n * .03), M, (t, L) => { t.turn([[0, 0], [0, .010], [L, .010], [L, 0]], 'coat', PH2, { axis: 'y', seg: 12, wear: .3 }); });
    s.turn([[-.012, 0], [-.012, .022], [.012, .022], [.012, 0]], 'steel', '#5d6165', { axis: 'y', x: M.x, y: M.y, f: -M.z, seg: 14, wear: .3 });
  }
  s.turn([[-.36, 0], [-.36, .024], [-.345, .028], [-.335, .0]], 'steel', '#5d6165', { axis: 'y', seg: 18, wear: .3 });
}
// the fork that turns: two cheeks, the axle, and the wheel for fine aim
function yoke(s) {
  const b = { bevel: .004, wear: .3 }; s.turn([[0, 0], [0, .050], [.022, .050], [.030, .044], [.030, 0]], 'coat', PH, { axis: 'y', seg: 26, wear: .3 }); s.box(0, .038, 0, .150, .018, .10, 'coat', PH, b);
  for (const x of [-.068, .068]) { s.side([[-.052, .032, .006], [.052, .032, .006], [.036, .110, .012], [.026, .165, .022], [-.026, .165, .022], [-.036, .110, .012]], .014, 'coat', PH, { x, ...b, holes: [[[-.018, .060, .008], [.018, .060, .008], [.013, .100, .008], [-.013, .100, .008]]] }); bolt(s, x + (x > 0 ? .007 : -.007), .140, 0, .013, x); for (const f of [-.036, .036]) bolt(s, x + (x > 0 ? .007 : -.007), .046, f, .0055, x); }
  // elevating screw with hand wheel under the rear
  limb(s, V(0, .02, .16), V(0, .095, .20), (t, L) => { t.turn([[0, 0], [0, .009], [L, .009], [L, 0]], 'steel', ST, { axis: 'y', seg: 14 }); for (let k = 0; k < 9; k++) t.turn([[.006 + k * .008, .009], [.008 + k * .008, .0108], [.010 + k * .008, .009]], 'steel', ST, { axis: 'y', seg: 14 }); }); s.turn([[0, 0], [0, .036], [.003, .040], [.011, .040], [.014, .036], [.014, 0]], 'dark', K, { axis: 'y', x: 0, y: .012, f: -.156, seg: 24, wear: .5 }); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; s.turn([[.001, .004], [.013, .004]], 'dark', K, { axis: 'y', x: Math.cos(a) * .040, y: .012, f: -.156 + Math.sin(a) * .040, seg: 6 }); } s.box(0, .024, -.10, .030, .014, .13, 'coat', PH, b);
}
// the gun; the origin is the axle, the bore runs through (0, 0)
function gun(s) {
  const b = { bevel: .0025, wear: .3 }, L = 'coat';
  // housing: riveted side plates, floor, end frame
  s.side([[-.400, -.066, .004], [.190, -.066, .004], [.190, .052, .004], [-.400, .052, .004]], .072, L, PH, b);
  for (const x of [-.0395, .0395]) { s.side([[-.395, -.062, .004], [.185, -.062, .004], [.185, .046, .004], [-.395, .046, .004]], .006, L, PH, { x, ...b, holes: x > 0 ? [[[-.02, .004, .004], [.088, .004, .004], [.088, .034, .004], [-.02, .034, .004]]] : [] }); for (const [f, y] of [[-.38, .034], [-.38, -.05], [-.30, -.05], [-.22, -.05], [-.14, -.05], [-.06, -.05], [.03, -.05], [.11, -.05], [.172, -.05], [.172, .034], [.172, -.008], [.125, .034], [-.30, .034], [-.22, .034], [-.38, -.008]]) bolt(s, x + Math.sign(x) * .003, y, f, .0042, x); }
  s.side([[-.018, .005], [.086, .005], [.086, .033], [-.018, .033]], .004, 'dark', '#08090a', { x: .037 }); s.box(.0375, .019, .03, .006, .020, .06, 'steel', '#8d9195', { wear: .4 }); // ejection slot and bolt
  // charging handle in its slot on the right
  s.side([[-.29, .006, .003], [-.09, .006, .003], [-.09, .018, .003], [-.29, .018, .003]], .003, 'dark', K, { x: .044 }); s.box(.049, .012, -.115, .012, .016, .034, 'steel', '#5d6165', b); s.pin(-.115, .012, .009, .052, .098, 'poly', K); s.pin(-.115, .012, .0115, .094, .100, 'poly', K);
  // feed cover: hinge, ribs, latch
  s.side([[-.200, .050, .003], [.176, .050, .003], [.182, .062, .006], [.170, .084, .008], [-.150, .084, .008], [-.196, .070, .006]], .076, L, PH, b); s.side([[-.130, .084], [.140, .084], [.130, .0905, .003], [-.120, .0905, .003]], .040, L, PH, b); for (const x of [-.027, .027]) s.side([[-.150, .083], [.160, .083], [.154, .0875, .002], [-.144, .0875, .002]], .006, L, PH, { x, ...b }); s.pin(.178, .058, .0075, -.044, .044, 'steel', '#5d6165'); s.box(0, .074, -.205, .034, .012, .026, 'dark', K, b); s.pin(-.212, .074, .005, -.026, .026, 'steel', ST);
  // feed tray on both sides with rollers, bracket for the box
  s.box(-.056, .046, .025, .042, .006, .112, L, PH, b); s.box(-.050, .078, .025, .026, .007, .112, L, PH, b); for (const f of [-.022, .072]) s.turn([[-.078, 0], [-.078, .006], [-.040, .006], [-.040, 0]], 'steel', ST, { axis: 'x', y: .046, f, seg: 12 }); s.box(.052, .050, .025, .026, .005, .10, L, PH, b);
  s.box(-.062, -.052, .025, .040, .010, .13, L, PH2, b); s.box(-.094, -.080, .025, .010, .070, .13, L, PH2, b); s.box(-.176, -.158, .025, .168, .008, .19, L, PH2, b); s.box(-.094, -.130, .025, .008, .06, .19, L, PH2, b);
  // end plate, buffer, spade grips with a double trigger
  s.front([[-.046, -.074, .006], [.046, -.074, .006], [.046, .058, .006], [-.046, .058, .006]], .014, -.414, L, PH, b); s.turn([[-.452, 0], [-.452, .018], [-.448, .021], [-.414, .021], [-.414, 0]], 'dark', K, { y: -.012, seg: 20, wear: .4 }); for (const y of [-.060, .040]) s.box(0, y, -.424, .150, .015, .020, L, PH, b);
  for (const x of [-.066, .066]) { s.turn([[-.072, 0], [-.072, .012], [-.066, .0145], [-.040, .0150], [-.015, .0165], [.012, .0160], [.036, .0145], [.044, .0125], [.044, 0]], 'poly', '#26201b', { axis: 'y', x, y: -.004, f: -.436, seg: 20, wear: .08 }); for (let i = 0; i < 9; i++) s.turn([[-.058 + i * .0108, .0148], [-.0565 + i * .0108, .0172], [-.0525 + i * .0108, .0172], [-.051 + i * .0108, .0148]], 'poly', '#201b17', { axis: 'y', x, y: -.004, f: -.436, seg: 18 }); }
  s.side([[-.442, .008, .003], [-.428, .008, .003], [-.428, .030, .004], [-.442, .030, .004]], .062, 'steel', '#6b6f73', { bevel: .002, wear: .5 }); for (const x of [-.022, .022]) s.box(x, .019, -.446, .020, .030, .006, 'steel', '#6b6f73', { bevel: .002, wear: .6 });
  // barrel jacket with rows of holes
  s.turn([[.186, 0], [.186, .040], [.200, .042], [.214, .042], [.222, .036], [.226, .0325], [.470, .0325], [.476, .036], [.496, .036], [.500, .033], [.500, .019]], L, PH, { seg: 36, wear: .3 }); const rows = 8; for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) { const a = (r + (i % 2) * .5) / rows * 6.283, f = .250 + i * .040, cx = Math.cos(a), cy = Math.sin(a); limb(s, V(cx * .0318, cy * .0318, -f), V(cx * .0334, cy * .0334, -f), (t, l) => { t.turn([[0, .0105], [l, .0105], [l, .0088]], L, PH2, { axis: 'y', seg: 14, wear: .5 }); t.turn([[l * .55, .0088], [l * .55, 0]], 'dark', '#050506', { axis: 'y', seg: 14 }); }); }
  // heavy barrel, muzzle with slots, carrying handle
  s.turn([[.480, .0185], [.560, .0185], [.572, .0175], [.990, .0150], [.996, .0175], [1.004, .0205], [1.030, .0215], [1.120, .0235], [1.128, .0225], [1.128, .0135], [1.05, .0100], [1.05, 0]], 'steel', '#5b5f64', { seg: 32, wear: .22 }); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .5, cx = Math.cos(a), cy = Math.sin(a); s.side([[1.040, cy * .0205 - .0035, .002], [1.105, cy * .0220 - .0035, .002], [1.105, cy * .0220 + .0035, .002], [1.040, cy * .0205 + .0035, .002]], .0035, 'dark', '#060607', { x: cx * .0215 }); }
  s.turn([[.512, .0185], [.512, .0265], [.530, .0265], [.530, .0185]], 'steel', '#55585c', { seg: 24, wear: .3 }); limb(s, V(.012, .022, -.521), V(.046, .070, -.521), (t, l) => t.turn([[0, 0], [0, .0055], [l, .0055], [l, 0]], 'steel', '#5d6165', { axis: 'y', seg: 12 })); s.turn([[.468, 0], [.468, .012], [.474, .0142], [.562, .0142], [.568, .012], [.568, 0]], 'poly', '#26201b', { x: .046, y: .076, seg: 18, wear: .1 });
  // sights: ring with a drum at the back, hooded post in front
  const Y = MG.sight; s.box(0, .098, -.160, .044, .016, .060, L, PH, b); for (const x of [-.020, .020]) s.side([[-.186, .100, .003], [-.134, .100, .003], [-.150, Y - .012, .004], [-.172, Y - .012, .004]], .006, L, PH, { x, ...b }); s.turn([[-.1655, .0165], [-.1655, .0195], [-.1560, .0195], [-.1560, .0165], [-.1590, .0100], [-.1625, .0100], [-.1655, .0165]], 'dark', K, { y: Y, seg: 30, wear: .5 }); s.pin(-.161, .120, .0100, .020, .038, 'dark', K); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; s.pin(-.161 + Math.cos(a) * .0100, .120 + Math.sin(a) * .0100, .0014, .023, .038, 'dark', K); }
  s.box(0, .092, .146, .030, .016, .044, L, PH, b); s.side([[.132, .098, .002], [.160, .098, .002], [.150, Y - .016, .002], [.142, Y - .016, .002]], .010, L, PH, b); s.box(0, Y - .009, .146, .0024, .018, .004, 'steel', '#c9ccd0', {}); s.turn([[.138, .0205], [.138, .0225], [.154, .0225], [.154, .0205], [.138, .0205]], 'dark', K, { y: Y, seg: 30, wear: .5 });
  // ammunition box with an open lid and stencil bars
  // hollow, so the belt can lie folded inside; the back has a cut-out through which the shooter sees how much is left
  s.box(-.180, -.148, .025, .150, .008, .174, 'coat', OD, { bevel: .003, wear: .35 }); s.box(-.180, -.142, .025, .140, .004, .164, 'dark', '#0a0b09'); for (const x of [-.2525, -.1075]) s.side([[-.062, -.152, .006], [.112, -.152, .006], [.112, 0, .003], [-.062, 0, .003]], .005, 'coat', OD, { x, bevel: .0015, wear: .4 }); s.box(-.180, -.076, .1095, .150, .152, .005, 'coat', OD, { bevel: .0015, wear: .35 });
  s.front([[-.255, -.152, .004], [-.105, -.152, .004], [-.105, 0, .003], [-.118, 0, .003], [-.124, -.062, .010], [-.236, -.062, .010], [-.242, 0, .003], [-.255, 0, .003]], .005, -.062, 'coat', OD, { bevel: .0015, wear: .45 });
  for (const y of [-.130, -.082]) s.side([[-.066, y - .005, .002], [.116, y - .005, .002], [.116, y + .005, .002], [-.066, y + .005, .002]], .156, 'coat', OD, { x: -.180, bevel: .002, wear: .45 });
  s.side([[-.064, 0, .002], [.114, 0, .002], [.114, .148, .004], [-.064, .148, .004]], .005, 'coat', OD, { x: -.262, bevel: .0016, wear: .45 }); s.side([[-.03, .03, .002], [.08, .03, .002], [.08, .034, .002], [-.03, .034, .002]], .002, 'steel', '#b7a23a', { x: -.2588 }); s.box(-.2585, -.07, .025, .006, .05, .024, 'steel', '#5d6165', b); s.box(-.2575, -.062, .062, .0012, .010, .040, 'coat', '#b7a23a', { wear: 0 }); s.box(-.2575, -.082, .062, .0012, .010, .040, 'coat', '#b7a23a', { wear: 0 });
}
// one cartridge with its link
function round(s) { s.turn([[-.050, 0], [-.050, .0096], [-.0485, .0100], [-.0465, .0100], [-.0455, .0086], [-.0440, .0098], [.018, .0094], [.028, .0066], [.036, .0063], [.036, 0]], 'steel', BR, { seg: 14, wear: 0 }).turn([[.034, .0060], [.050, .0050], [.064, .0022], [.067, 0]], 'steel', CU, { seg: 14, wear: 0 }); s.turn([[-.020, .0098], [-.020, .0108], [-.008, .0108], [-.008, .0098]], 'steel', '#4d5054', { seg: 14 }); s.turn([[.006, .0096], [.006, .0106], [.016, .0104], [.016, .0092]], 'steel', '#4d5054', { seg: 14 }); s.box(.012, 0, -.002, .012, .0022, .030, 'steel', '#4d5054', {}); }

// the way of the belt: folded to and fro in the box, out over the edge and into the feed. Measured in equal steps, so every link keeps its distance.
const ROWS = [-.073, -.054, -.035, -.016], LEFT = -.236, RIGHT = -.122, LINK = .0212, WAY = (() => {
  const P = []; ROWS.forEach((y, r) => { const go = r % 2 === ROWS.length % 2, a = go ? RIGHT : LEFT, b = go ? LEFT : RIGHT, last = r === ROWS.length - 1, end = last ? -.222 : b; for (let k = 0; k <= 12; k++) P.push([a + (end - a) * k / 12, y]); if (!last) { const m = (y + ROWS[r + 1]) / 2, h = (ROWS[r + 1] - y) / 2, o = Math.sign(b - a) * .006; for (let k = 1; k < 6; k++) { const q = k / 6 * Math.PI; P.push([b + Math.sin(q) * o, m - Math.cos(q) * h]); } } });
  const c = new THREE.CubicBezierCurve3(V(-.222, -.016, 0), V(-.262, .030, 0), V(-.205, .150, 0), V(-.030, .064, 0)); for (let k = 1; k <= 40; k++) { const q = c.getPoint(k / 40); P.push([q.x, q.y]); }
  const D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = D[D.length - 1], n = 400, out = new Float32Array((n + 1) * 2); let k = 1; for (let i = 0; i <= n; i++) { const d = i / n * L; while (k < P.length - 1 && D[k] < d) k++; const u = (d - D[k - 1]) / (D[k] - D[k - 1] || 1); out[i * 2] = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u; out[i * 2 + 1] = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u; } return { out, n, L };
})(), N = Math.floor(WAY.L / LINK);
const TINT = new THREE.Color(); let set = null;
export function mgParts() {
  if (set) return set; const make = (fn, lo) => { const s = new Solid(!!lo); fn(s); const g = s.build(KINDS); if (lo) g.clearGroups(); g.computeBoundingSphere(); return g; }; set = { base: make(base), yoke: make(yoke), gun: make(gun), round: make(round), lo: [base, yoke, gun].map(f => make(f, true)) }; set.mBase = fixedMats(set.base, .011); set.mYoke = fixedMats(set.yoke, .005); set.vGun = fixedMats(set.gun, .0052); set.mRound = fixedMats(null); return set;
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = V(), T2 = V(), ONE = V(1, 1, 1);
const mesh = (g, mats) => { const gg = new THREE.Mesh(g, mats); gg.castShadow = gg.receiveShadow = true; gg.userData.keep = true; return gg; };

export class Emplacement {
  constructor(o, i) {
    const P = mgParts(); this.i = i; this.o = o; this.yaw0 = o.yaw; this.yaw = 0; this.pitch = -.04; this.ty = 0; this.tp = -.04; this.heat = 0; this.locked = false; this.kick = 0; this.feed = 0; this.beat = 0; this.past = 0; this.by = null; this.hot = { value: 0 };
    this.p = V(o.x, o.y + MG.bore, o.z); const R = this.root = new THREE.Group(); R.position.copy(this.p); R.rotation.y = o.yaw; R.userData.keep = true;
    const near = this.near = new THREE.Group(), far = this.far = new THREE.Group(); R.add(near, far); const mg = P.vGun.slice(); this.steel = P.vGun[2].clone(); this.steel.onBeforeCompile = p => { P.vGun[2].onBeforeCompile(p); p.uniforms.uHot = this.hot; p.fragmentShader = 'uniform float uHot;\n' + p.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hz=smoothstep(-.24,-.42,gP.z)*(1.-smoothstep(-.70,-1.02,gP.z)*.7);totalEmissiveRadiance+=vec3(1.9,.26,.03)*uHot*uHot*hz;'); }; this.steel.customProgramCacheKey = () => 'wornhot'; mg[2] = this.steel;
    const fit = (g, m) => mesh(g, m), H = .14; const b = fit(P.base, P.mBase); b.position.y = -H; near.add(b); this.turn = new THREE.Group(); near.add(this.turn); const y = fit(P.yoke, P.mYoke); y.position.y = -H; this.turn.add(y); this.tilt = new THREE.Group(); this.turn.add(this.tilt); this.body = fit(P.gun, mg); this.tilt.add(this.body);
    this.belt = new THREE.InstancedMesh(P.round, P.mRound, N); this.belt.frustumCulled = false; this.belt.userData.keep = true; this.belt.castShadow = false; this.belt.receiveShadow = true; this.tilt.add(this.belt); this.links();
    const lm = material('gun'); const fb = fit(P.lo[0], lm), fy = fit(P.lo[1], lm), fg = fit(P.lo[2], lm); fb.position.y = -H; this.fturn = new THREE.Group(); fy.position.y = -H; this.ftilt = new THREE.Group(); this.ftilt.add(fg); this.fturn.add(fy, this.ftilt); far.add(fb, this.fturn); far.visible = false;
  }
  // every shot pulls the whole belt one link further: the layers in the box slide to and fro and new links keep coming from the bottom
  links() {
    const W = WAY.out, n = WAY.n; for (let i = 0; i < N; i++) {
      const id = (i - this.past) % 997, u = Math.min(1, (i + this.feed) / N) * n, k = Math.min(n - 1, u | 0), f = u - k, x0 = W[k * 2], y0 = W[k * 2 + 1], x1 = W[k * 2 + 2], y1 = W[k * 2 + 3], y = y0 + (y1 - y0) * f, box = y < -.005 && x0 < -.1, j = this.kick * (box ? .0016 : .0030);
      T.set(x0 + (x1 - x0) * f + Math.sin(id * 7.3 + this.beat * 5) * j * .6, y + Math.sin(id * 4.1 + this.beat * 9) * j, -.022 + Math.sin(id * 12.9) * .0012); M.compose(T, Q.setFromEuler(E.set(0, 0, Math.atan2(y1 - y0, x1 - x0) + (box ? Math.sin(id * 3.7) * .05 : 0), 'XYZ')), ONE); this.belt.setMatrixAt(i, M); this.belt.setColorAt(i, TINT.setScalar(box ? Math.max(.22, 1 + (y + .016) * 13) * .9 : 1));
    }
    E.order = 'YXZ'; this.belt.instanceMatrix.needsUpdate = this.belt.instanceColor.needsUpdate = true;
  }
  hands(col, sleeve) {
    if (this.hand?.userData.k !== col + sleeve) { if (this.hand) this.tilt.remove(this.hand); const g = this.hand = new THREE.Group(); g.userData.k = col + sleeve; const hm = material('model'); for (const s of [-1, 1]) { const h = new THREE.Mesh(bakedHand(s > 0 ? 'right' : 'left', col), hm); h.userData.keep = true; h.position.set(s * .066, -.010, .436); h.rotation.set(0, 0, 0); g.add(h); } this.tilt.add(g); } this.hand.visible = true; }
  noHands() { if (this.hand) this.hand.visible = false; }
  // direction in world terms, kept inside what the window allows
  clamp(yaw, pitch) { let y = yaw - this.yaw0; y = Math.atan2(Math.sin(y), Math.cos(y)); return [Math.max(-MG.yaw, Math.min(MG.yaw, y)), Math.max(MG.down, Math.min(MG.up, pitch))]; }
  point(yaw, pitch) { const [y, p] = this.clamp(yaw, pitch); this.ty = y; this.tp = p; return [this.yaw0 + y, p]; }
  at(out, x, y, z) { Q.setFromEuler(E.set(this.pitch, this.yaw0 + this.yaw, 0, 'YXZ')); return out.set(x, y, z).applyQuaternion(Q).add(this.p); }
  eye(o) { return this.at(o, 0, MG.sight, MG.back); }
  mouth(o) { return this.at(o, 0, 0, -1.16); }
  from(o) { return this.at(o, 0, .02, -.55); } // where the rounds are counted from: past the window sill
  spot(o) { const a = this.yaw0 + this.yaw; return o.set(this.p.x + Math.sin(a) * MG.stand, this.o.y, this.p.z + Math.cos(a) * MG.stand); }
  fired() { this.kick = 1; this.heat = Math.min(1.02, this.heat + .0135); if (this.heat >= 1) this.locked = true; }
  tick(dt, cam) {
    const k = this.by ? 1 : 1 - Math.exp(-dt * 5); if (!this.by) { this.ty *= Math.exp(-dt * .6); } this.yaw += (this.ty - this.yaw) * k; this.pitch += (this.tp - this.pitch) * k; this.heat = Math.max(0, this.heat - dt * (this.locked ? .20 : this.kick > .1 ? 0 : .13)); if (this.locked && this.heat < .3) this.locked = false; this.hot.value = Math.max(0, (this.heat - .35) / .65);
    const d = cam ? this.p.distanceTo(cam) : 0, lo = d > 15, was = this.kick; this.kick *= Math.exp(-dt * 24); if (was > .02) { this.feed += dt * 9; while (this.feed >= 1) { this.feed--; this.past++; } this.beat += dt * 9; this.links(); } this.root.visible = d < 75; this.near.visible = !lo; this.far.visible = lo;
    (lo ? this.fturn : this.turn).rotation.y = this.yaw; const q = lo ? this.ftilt : this.tilt; q.rotation.x = this.pitch; q.position.set(0, 0, 0); (lo ? this.ftilt : this.body).position.z = this.kick * .010;
  }
  dispose() { this.belt.dispose(); this.steel.dispose(); }
}

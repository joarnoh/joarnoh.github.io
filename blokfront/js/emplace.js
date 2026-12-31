// Fixed machine guns behind the windows: tripod, cradle, the gun itself with its belt, and the rules for aiming one.
import * as THREE from '../lib/three.module.min.js';
import { Solid } from './solid.js';
import { fixedMats, cloth } from './guns.js';
import { material } from './geom.js';
import { Hand, grasp, lerpPose, solidOf } from './hands.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KINDS = ['coat', 'poly', 'steel', 'dark'];
export const MG = { name: 'Mounted HMG', dmg: 36, rpm: 540, spread: .0055, ads: .0055, recoil: [.0030, .0026], range: [45, 95, .8], sound: 'lmg', yaw: .78, up: .34, down: -.30, bore: 1.42, sight: .1080, back: .66, stand: .92, auto: true, belt: 100, reload: 7.2 };
const PH = '#b19c74', PH2 = '#9a865f', SL = '#454b43', SL2 = '#363b35', K = '#141517', ST = '#7d8186', OD = '#37432f', CB = '#8f7550', BR = '#c39640', CU = '#a85f3c';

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
// The gun in the parts that move by themselves; the origin is the axle, the bore runs through (0, 0).
// Housing: a long plain box with rivets, open on top under the cover
const TOP = .058;
function gun(s) {
  const b = { bevel: .0022, wear: .28 }, L = 'coat';
  s.side([[-.400, -.066, .003], [.190, -.066, .003], [.190, .046, .003], [-.400, .046, .003]], .066, L, SL, b);
  for (const x of [-.0375, .0375]) { s.side([[-.402, -.068, .003], [.188, -.068, .003], [.188, .052, .003], [-.402, .052, .003]], .009, L, SL, { x, ...b, holes: x > 0 ? [[[-.03, .000, .004], [.100, .000, .004], [.100, .034, .004], [-.03, .034, .004]]] : [[[-.040, .030, .003], [.075, .030, .003], [.075, .0475, .003], [-.040, .0475, .003]]] }); for (const [f, y] of [[-.385, .036], [-.385, -.052], [-.30, -.052], [-.215, -.052], [-.13, -.052], [-.045, -.052], [.04, -.052], [.125, -.052], [.172, -.040], [.172, .034], [-.30, .036], [-.215, .036]]) s.turn(x > 0 ? [[0, .0052], [.0016, .0044], [.0024, .0024], [.0026, 0]] : [[-.0026, 0], [-.0024, .0024], [-.0016, .0044], [0, .0052]], 'steel', '#4a5250', { axis: 'x', x: x + Math.sign(x) * .0043, y, f, seg: 14, wear: .35 }); }
  // what you see with the cover open: rails, feed pawls, the back of the bolt
  s.box(0, .0475, .020, .056, .003, .300, 'dark', '#0c0d0e', { wear: 0 }); for (const x of [-.021, .021]) s.box(x, .0510, .015, .006, .006, .290, 'steel', '#6d7276', { bevel: .0012, wear: .4 }); s.box(0, .0515, -.060, .024, .008, .130, 'steel', '#83888c', { bevel: .0016, wear: .4 }); s.box(0, .0515, .070, .016, .005, .070, 'steel', '#565b5f', { bevel: .001 }); for (const f of [.004, .040]) s.box(-.014, .0550, f, .012, .006, .010, 'steel', '#8d9296', { bevel: .0012, wear: .5 }); s.pin(.006, .0535, .0030, -.026, .026, 'steel', ST);
  // plate behind the cover: guard rails with the folding sight in between, paint marks, latch
  s.side([[-.404, .044, .003], [-.158, .044, .003], [-.158, TOP + .008, .003], [-.404, TOP + .008, .003]], .084, L, SL, b); for (const x of [-.0170, .0170]) s.side([[-.352, TOP + .006, .003], [-.226, TOP + .006, .003], [-.236, TOP + .017, .006], [-.342, TOP + .017, .006]], .0045, L, SL, { x, ...b, wear: .45 }); s.box(0, TOP + .0095, -.290, .026, .004, .112, 'dark', '#141717', { wear: .1 }); s.turn([[0, 0], [0, .0072], [.004, .0072], [.006, .0058], [.006, 0]], 'steel', '#4c5557', { axis: 'y', y: TOP + .008, f: -.374, seg: 20, wear: .4 }); for (const x of [-.032, .032]) for (const f of [-.392, -.300, -.170]) s.turn([[0, .0046], [.0016, .0036], [.0020, 0]], 'steel', '#4a5250', { axis: 'y', x, y: TOP + .008, f, seg: 14, wear: .4 });
  // ejection opening with the bolt, slot of the cocking handle
  s.side([[-.028, .001], [.098, .001], [.098, .033], [-.028, .033]], .004, 'dark', '#08090a', { x: .035 }); s.box(.0360, .018, .036, .006, .020, .078, 'steel', '#83888c', { wear: .4 }); s.side([[-.300, .006, .003], [-.070, .006, .003], [-.070, .018, .003], [-.300, .018, .003]], .003, 'dark', K, { x: .0420 });
  // tan feed guide: a wide tray with turned-up edges and claws over the tips of the rounds
  s.plan([[-.118, -.052, .006], [-.034, -.048, .003], [-.034, .076, .003], [-.118, .082, .006]], .0045, L, PH, { y: .0395, ...b }); s.side([[.074, .034, .003], [.082, .034, .003], [.082, .080, .003], [.074, .080, .003]], .070, L, PH, { x: -.076, ...b }); for (const x of [-.100, -.076, -.052]) s.side([[.034, .0755, .002], [.080, .0755, .002], [.080, .0800, .002], [.034, .0800, .002]], .013, L, PH, { x, ...b, wear: .4 }); s.side([[-.056, .034, .003], [-.049, .034, .003], [-.049, .054, .004], [-.056, .054, .004]], .078, L, PH, { x: -.076, ...b }); s.turn([[-.050, 0], [-.050, .0055], [.074, .0055], [.074, 0]], 'steel', '#7b7f83', { x: -.119, y: .0400, seg: 16, wear: .4 });
  // tan bracket and the cardboard-coloured tray that carries the can
  s.box(-.058, -.036, .020, .036, .012, .110, L, PH, b); s.box(-.081, -.096, .020, .012, .130, .110, L, PH, b); s.box(-.232, -.1615, .024, .290, .007, .190, L, PH, b); for (const [f, y] of [[-.020, -.060], [.060, -.060], [-.020, -.130], [.060, -.130]]) bolt(s, -.088, y, f, .0046, -1); s.side([[-.071, -.160, .003], [.119, -.160, .003], [.119, -.078, .004], [-.071, -.078, .004]], .004, L, CB, { x: -.3735, bevel: .001, wear: .3 }); s.side([[-.071, -.160, .003], [.119, -.160, .003], [.119, -.090, .004], [-.071, -.090, .004]], .004, L, CB, { x: -.0930, bevel: .001, wear: .3 }); s.front([[-.375, -.160, .003], [-.092, -.160, .003], [-.092, -.092, .004], [-.150, -.070, .020], [-.310, -.070, .020], [-.375, -.078, .004]], .004, -.0735, L, CB, { bevel: .001, wear: .3 }); s.front([[-.375, -.160, .003], [-.092, -.160, .003], [-.092, -.078, .004], [-.375, -.078, .004]], .004, .1175, L, CB, { bevel: .001, wear: .3 });
  // round housing of the mount on the right, two tan pads at the rear
  s.turn([[.044, 0], [.044, .040], [.052, .046], [.094, .046], [.100, .041], [.103, .030], [.103, 0]], L, PH, { axis: 'x', y: -.020, f: .040, seg: 34, wear: .3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; s.pin(.040 + Math.cos(a) * .033, -.020 + Math.sin(a) * .033, .0042, .099, .1045, 'steel', '#5d6165'); } for (const x of [-.128, .128]) { s.side([[-.392, -.052, .010], [-.376, -.052, .008], [-.376, .034, .008], [-.392, .034, .010]], .060, L, '#bda880', { x, bevel: .006, wear: .12 }); s.box(x * .72, -.016, -.366, .070, .018, .012, L, PH2, b); }
  // end plate, buffer, spade grips with a double trigger
  s.front([[-.046, -.074, .006], [.046, -.074, .006], [.046, .052, .006], [-.046, .052, .006]], .014, -.414, L, SL, b); s.turn([[-.452, 0], [-.452, .018], [-.448, .021], [-.414, .021], [-.414, 0]], 'dark', K, { y: -.012, seg: 26, wear: .4 }); for (const y of [-.060, .040]) s.box(0, y, -.424, .150, .015, .020, L, SL, b);
  for (const x of [-.066, .066]) { s.turn([[-.072, 0], [-.072, .012], [-.066, .0145], [-.040, .0150], [-.015, .0165], [.012, .0160], [.036, .0145], [.044, .0125], [.044, 0]], 'poly', '#1c1d1e', { axis: 'y', x, y: -.004, f: -.436, seg: 24, wear: .08 }); for (let i = 0; i < 9; i++) s.turn([[-.058 + i * .0108, .0148], [-.0565 + i * .0108, .0172], [-.0525 + i * .0108, .0172], [-.051 + i * .0108, .0148]], 'poly', '#161718', { axis: 'y', x, y: -.004, f: -.436, seg: 20 }); }
  s.side([[-.442, .008, .003], [-.428, .008, .003], [-.428, .030, .004], [-.442, .030, .004]], .062, 'steel', '#6b6f73', { bevel: .002, wear: .5 }); for (const x of [-.022, .022]) s.box(x, .019, -.446, .020, .030, .006, 'steel', '#6b6f73', { bevel: .002, wear: .6 });
  // front block with the hinge, hump of the front sight between two ears
  s.front([[-.044, -.056, .010], [.044, -.056, .010], [.044, .034, .010], [.032, .054, .010], [-.032, .054, .010], [-.044, .034, .010]], .030, .186, L, SL, b); s.pin(.178, .060, .0070, -.046, -.030, 'steel', '#4c5557'); s.pin(.178, .060, .0070, .030, .046, 'steel', '#4c5557'); for (const x of [-.0385, .0385]) s.side([[.164, .040, .003], [.196, .040, .003], [.190, .064, .008], [.168, .066, .008]], .010, L, SL, { x, ...b });
  s.side([[.200, .030, .003], [.246, .030, .003], [.240, .056, .010], [.222, .074, .006], [.206, .066, .010]], .022, L, SL, b); for (const x of [-.0135, .0135]) s.side([[.204, .050, .003], [.240, .046, .003], [.236, .088, .008], [.226, .104, .010], [.212, .100, .010]], .0045, L, SL, { x, ...b, wear: .5 }); s.side([[.218, .070], [.226, .070], [.2235, MG.sight], [.2205, MG.sight]], .0026, 'steel', '#a9aeb2', { bevel: .0003 });
  // sleeve round the barrel: a tube with real holes
  const H = []; for (let r = 0; r < 8; r++) for (let i = 0; i < 3; i++) { const q = .0090, a = (r + (i % 2) * .5) / 8 * 6.283 - 2.75, f = .252 + i * .036; if (Math.abs(a) > 2.85) continue; H.push([[f - q, a - q / .035, q * .97], [f + q * 1.25, a - q / .035, q * .97], [f + q * 1.25, a + q / .035, q * .97], [f - q, a + q / .035, q * .97]]); } s.turn([[.200, 0], [.200, .040], [.216, .041], [.226, .038], [.228, .0360]], L, SL, { seg: 40, wear: .3 }); s.wrap({ f0: .226, f1: .358, r: .0355, t: .0050, holes: H, bevel: .0010, wear: .45, seg: 44, inner: '#121516' }, L, SL); s.turn([[.354, .0215], [.354, .0375], [.357, .0390], [.372, .0390], [.376, .0365], [.376, .0215]], L, SL, { seg: 40, wear: .4 });
}
// the barrel jumps back at every shot
function barrel(s) { s.turn([[.200, .0195], [.380, .0195], [.384, .0215], [.402, .0215], [.408, .0200], [.560, .0190], [1.060, .0152], [1.066, .0160], [1.108, .0160], [1.112, .0148]], 'steel', '#4b5356', { seg: 36, wear: .16 }); s.turn([[1.112, .0148], [1.1125, .0100], [1.108, .0082], [1.060, .0078], [1.060, 0]], 'dark', '#0a0b0b', { seg: 28 }); s.turn([[.386, .0214], [.388, .0226], [.391, .0226], [.393, .0214]], 'dark', K, { seg: 30 }); }
// feed cover: a long flat lid on a hinge at the front. Origin = hinge
const HINGE = [0, .060, .178];
function cover(s) {
  const b = { bevel: .0024, wear: .28 }, F = f => f - HINGE[2], y = -HINGE[1]; s.side([[F(-.156), y + .053, .002], [F(.166), y + .053, .002], [F(.172), y + .060, .004], [F(.160), y + .071, .006], [F(-.150), y + .071, .003], [F(-.156), y + .067, .003]], .082, 'coat', SL, b); s.pin(0, 0, .0075, -.029, .029, 'steel', '#4c5557'); s.side([[F(.120), y + .068, .003], [F(.158), y + .067, .003], [F(.150), y + .076, .006], [F(.126), y + .076, .004]], .050, 'coat', SL, b);
  for (const x of [-.033, .033]) for (const f of [-.130, -.040, .060, .130]) s.turn([[0, .0050], [.0016, .0040], [.0022, 0]], 'steel', '#4a5250', { axis: 'y', x, y: y + .071, f: F(f), seg: 14, wear: .4 }); s.turn([[0, 0], [0, .0068], [.003, .0068], [.005, .0050], [.005, 0]], 'steel', '#59615f', { axis: 'y', x: .012, y: y + .071, f: F(-.060), seg: 18, wear: .4 }); s.side([[F(-.168), y + .056, .003], [F(-.150), y + .056, .003], [F(-.150), y + .068, .003], [F(-.168), y + .066, .003]], .030, 'dark', K, { bevel: .0015, wear: .4 }); s.pin(F(-.163), y + .061, .0036, -.024, .024, 'steel', ST);
  // underside: frame, feed lever, springs
  s.side([[F(-.140), y + .0520], [F(.150), y + .0520], [F(.150), y + .0535], [F(-.140), y + .0535]], .070, 'dark', '#101213', { bevel: 0, wear: 0 }); for (const x of [-.034, .034]) s.box(x, y + .0500, F(.005), .006, .009, .300, 'steel', '#4c5154', { bevel: .001, wear: .3 }); s.plan([[-.020, F(-.120), .004], [-.008, F(-.120), .004], [.014, F(.050), .006], [.012, F(.120), .004], [-.002, F(.120), .004], [.002, F(.050), .006]], .005, 'steel', '#7d8286', { y: y + .0490, bevel: .001, wear: .4 }); s.box(-.006, y + .0480, F(.030), .046, .007, .026, 'steel', '#90959a', { bevel: .0014, wear: .5 }); for (const f of [-.090, .090]) s.box(.018, y + .0490, F(f), .010, .005, .034, 'steel', '#666b6f', { bevel: .001 });
}
// sight that lies down between its rails and stands up while you aim. Origin = its axle
const LEAF = [0, .068, -.262]; function leaf(s) { const h = MG.sight - LEAF[1]; s.front([[-.0125, 0, .001], [.0125, 0, .001], [.0125, h + .012, .004], [-.0125, h + .012, .004]], .0032, -.0016, 'dark', '#191c1d', { bevel: .0006, wear: .4, holes: [Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * 6.283) * .0052, h + Math.sin(i / 14 * 6.283) * .0052]), [[-.0065, .006, .001], [.0065, .006, .001], [.0065, h - .009, .001], [-.0065, h - .009, .001]]] }); s.pin(0, 0, .0034, -.0155, .0155, 'steel', ST); s.turn([[.0125, 0], [.0125, .0046], [.0195, .0046], [.0195, 0]], 'steel', '#5d6165', { axis: 'x', y: h, seg: 14, wear: .4 }); }
// cocking handle on the right
function handle(s) { s.box(.0455, .012, -.095, .010, .014, .034, 'steel', '#4c5557', { bevel: .002, wear: .4 }); s.turn([[.050, 0], [.050, .0095], [.056, .0125], [.150, .0125], [.156, .0100], [.156, 0]], 'poly', '#141617', { axis: 'x', y: .012, f: -.095, seg: 24, wear: .1 }); for (let i = 0; i < 7; i++) s.turn([[.064 + i * .012, .0126], [.0655 + i * .012, .0136], [.0685 + i * .012, .0136], [.070 + i * .012, .0126]], 'poly', '#101213', { axis: 'x', y: .012, f: -.095, seg: 20 }); }
// ammunition can of green steel, open on top. x from -.366 to -.100
const CX = -.233, CW = .262, RIM = .030, F0 = -.064, F1 = .112;
function can(s) {
  const o = { bevel: .0014, wear: .4 }, fm = (F0 + F1) / 2, d = F1 - F0; s.box(CX, -.1535, fm, CW, .006, d, 'coat', OD, o); s.box(CX, -.148, fm, CW - .012, .003, d - .012, 'dark', '#0a0c0a', { wear: 0 });
  for (const f of [F0, F1]) s.front([[CX - CW / 2, -.156, .004], [CX + CW / 2, -.156, .004], [CX + CW / 2, RIM, .002], [CX - CW / 2, RIM, .002]], .0042, f - .0021, 'coat', OD, o); s.side([[F0, -.156, .004], [F1, -.156, .004], [F1, RIM, .002], [F0, RIM, .002]], .0042, 'coat', OD, { x: CX - CW / 2, ...o }); s.side([[F0, -.156, .004], [F1, -.156, .004], [F1, RIM - .004, .002], [F0, RIM - .004, .002]], .0042, 'coat', OD, { x: CX + CW / 2, ...o });
  // pressed edge round the top, ribs, latch
  for (const f of [F0 - .002, F1 + .002]) s.box(CX, RIM - .006, f, CW + .008, .010, .005, 'coat', OD, { bevel: .0018, wear: .6 }); s.box(CX - CW / 2 - .002, RIM - .006, fm, .005, .010, d + .004, 'coat', OD, { bevel: .0018, wear: .6 }); for (const f of [F0 - .0015, F1 + .0015]) s.box(CX, -.136, f, CW - .02, .006, .003, 'coat', OD, { bevel: .0012, wear: .5 }); s.box(CX + CW / 2 + .004, -.040, fm, .004, .075, .030, 'steel', '#4d564e', { bevel: .001, wear: .5 }); s.pin(fm, -.002, .004, CX + CW / 2 + .001, CX + CW / 2 + .011, 'steel', ST);
}
// its lid, hinged on the left. Origin = hinge
const LID = [CX - CW / 2 - .002, RIM + .001];
function lid(s) { const fm = (F0 + F1) / 2, d = F1 - F0, o = { bevel: .0016, wear: .45 }; s.box(CW / 2 + .004, .0045, fm, CW + .012, .004, d + .012, 'coat', OD, o); for (const f of [F0 - .005, F1 + .005]) s.box(CW / 2 + .004, -.0020, f, CW + .012, .012, .0030, 'coat', OD, o); s.box(CW + .0085, -.0020, fm, .0030, .012, d + .010, 'coat', OD, o); s.box(CW / 2, .0075, fm, .150, .0035, .092, 'coat', OD, o); s.box(CW / 2, .0030, fm, CW - .012, .002, d - .012, 'dark', '#11150f', { wear: 0 });
  // carrying handle, lying flat
  for (const f of [fm - .036, fm + .036]) s.box(CW / 2, .0110, f, .010, .008, .008, 'steel', '#4d564e', { bevel: .0012, wear: .5 }); s.box(CW / 2 + .012, .0125, fm, .012, .005, .080, 'steel', '#3b463d', { bevel: .0018, wear: .5 }); s.pin(fm + d / 2 + .004, .002, .0035, -.006, .010, 'steel', ST); s.pin(fm - d / 2 - .004, .002, .0035, -.006, .010, 'steel', ST); }
// everything at rest, for far away
function whole(s) { gun(s); barrel(s); const put = (fn, x, y, f) => { const t = new Solid(s.lo, s.rough); fn(t); for (const k in t.g) { const A = t.g[k], B = s.g[k] || (s.g[k] = { p: [], n: [], u: [], c: [], w: [] }); for (let i = 0; i < A.p.length; i += 3) B.p.push(A.p[i] + x, A.p[i + 1] + y, A.p[i + 2] - f); for (const q of ['n', 'u', 'c', 'w']) for (const v of A[q]) B[q].push(v); } }; put(cover, ...HINGE); put(handle, 0, 0, 0); put(can, 0, 0, 0); put(lid, ...LID, 0); }
// one cartridge with its link
function round(s) { s.turn([[-.050, 0], [-.050, .0096], [-.0485, .0100], [-.0465, .0100], [-.0455, .0086], [-.0440, .0098], [.018, .0094], [.028, .0066], [.036, .0063], [.036, 0]], 'steel', BR, { seg: 14, wear: 0 }).turn([[.034, .0060], [.050, .0050], [.064, .0022], [.067, 0]], 'steel', CU, { seg: 14, wear: 0 }); s.turn([[-.020, .0098], [-.020, .0108], [-.008, .0108], [-.008, .0098]], 'steel', '#1b1d1f', { seg: 14 }); s.turn([[.006, .0096], [.006, .0106], [.016, .0104], [.016, .0092]], 'steel', '#1b1d1f', { seg: 14 }); s.box(.012, 0, -.002, .012, .0022, .030, 'steel', '#1b1d1f', {}); }

// The way of the belt, for every number of layers that is left in the can: to and fro, over the edge on the right and flat across the guide into the feed.
const ROWS = [-.110, -.087, -.064, -.041, -.018], LEFT = -.345, RIGHT = -.130, LINK = .0212, FEED = [-.020, .0560], WAYS = ROWS.map((_, m) => {
  const P = [], R = ROWS.slice(0, m + 1); R.forEach((y, r) => { const right = (R.length - 1 - r) % 2 === 0, a = right ? LEFT : RIGHT, b = right ? RIGHT : LEFT, last = r === R.length - 1, end = last ? RIGHT - .012 : b; for (let k = 0; k <= 12; k++) P.push([a + (end - a) * k / 12, y]); if (!last) { const h = (R[r + 1] - y) / 2, o = Math.sign(b - a) * .007; for (let k = 1; k < 6; k++) { const q = k / 6 * Math.PI; P.push([b + Math.sin(q) * o, y + h - Math.cos(q) * h]); } } });
  const y0 = R[R.length - 1], c = new THREE.CubicBezierCurve3(V(RIGHT - .012, y0, 0), V(RIGHT + .004, y0 + .004, 0), V(RIGHT - .030, .0560, 0), V(-.094, .0560, 0)); const rim = []; for (let k = 1; k <= 24; k++) { const q = c.getPoint(k / 24); P.push([q.x, q.y]); } for (let k = 1; k <= 8; k++) P.push([-.094 + (FEED[0] + .094) * k / 8, .0560 - Math.sin(k / 8 * Math.PI) * .0016]);
  const D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = D[D.length - 1], n = 400, out = new Float32Array((n + 1) * 2); let k = 1; for (let i = 0; i <= n; i++) { const d = i / n * L; while (k < P.length - 1 && D[k] < d) k++; const u = (d - D[k - 1]) / (D[k] - D[k - 1] || 1); out[i * 2] = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u; out[i * 2 + 1] = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u; } return { out, n, L, cap: Math.floor(L / LINK) };
}), N = WAYS[WAYS.length - 1].cap;
const TINT = new THREE.Color(); let set = null;
// yellow-green stencil on the side of the can, and paint marks on the housing
export function label(w, h, W, H, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g); const r = g.getImageData(0, 0, w, h); for (let i = 3; i < r.data.length; i += 4) { const q = Math.sin(i * 12.9898) * 43758.5; r.data[i] *= .62 + .38 * (q - Math.floor(q)); } g.putImageData(r, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })]; }
export function mgParts() {
  if (set) return set; const make = (fn, lo) => { const s = new Solid(!!lo); s.tight = true; fn(s); const g = s.build(KINDS); if (lo) g.clearGroups(); g.computeBoundingSphere(); return g; }; set = { lo: [base, yoke, whole].map(f => make(f, true)), round: make(round), mRound: fixedMats(null) };
  for (const [k, f, c] of [['base', base, .011], ['yoke', yoke, .005], ['gun', gun, .0056], ['barrel', barrel, .008], ['cover', cover, .0050], ['leaf', leaf, .003], ['handle', handle, .004], ['can', can, .0060], ['lid', lid, .0060]]) { set[k] = make(f); set[k].m = fixedMats(set[k], c); }
  set.stencil = label(512, 200, .215, .084, g => { g.fillStyle = '#c3c86a'; g.font = '700 40px "Arial Narrow",Arial,sans-serif'; g.fillText('100 CARTRIDGES', 16, 52); g.fillText('CAL .50 LINKED', 16, 100); g.font = '600 26px "Arial Narrow",Arial,sans-serif'; g.fillText('BALL 4  TRACER 1', 16, 142); g.fillText('LOT BY 12 30 26', 16, 178); }); set.marks = label(128, 64, .034, .017, g => { g.fillStyle = '#5fc9b4'; g.font = '700 50px Arial,sans-serif'; g.fillText('23', 34, 50); }); return set;
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = V(), T2 = V(), ONE = V(1, 1, 1), NONE = V(0, 0, 0), EZ = V(0, 0, 1), EX = V(1, 0, 0);
const mesh = (g, mats) => { const gg = new THREE.Mesh(g, mats); gg.castShadow = gg.receiveShadow = true; gg.userData.keep = true; return gg; };
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, span = (t, a, b) => ease((t - a) / (b - a));

/* ---- putting in a new belt, second by second, after the recording: cover up, empty can off, full can on, lid open, belt across, cover down, lid down, cock ---- */
const OPENED = 1.68, AJAR = .24, WIDE = 1.95;
export const RL = {
  cover: t => t < 5.02 ? OPENED * span(t, .52, .92) + .07 * Math.sin(Math.max(0, Math.min(1, (t - .92) / .3)) * 3.14) : OPENED * (1 - span(t, 5.08, 5.38) ** 1.4),
  lid: t => t < 1.05 ? AJAR : t < 1.30 ? AJAR * (1 - span(t, 1.05, 1.25)) : t < 3.0 ? 0 : t < 5.5 ? WIDE * span(t, 3.10, 3.48) + .06 * Math.sin(Math.max(0, Math.min(1, (t - 3.48) / .3)) * 3.14) : AJAR + (WIDE - AJAR) * (1 - span(t, 5.62, 5.92)),
  can: (t, p) => { const a = span(t, 1.42, 1.98), b = 1 - span(t, 2.12, 2.92), k = t < 2.05 ? a : b, up = t < 2.05 ? Math.sin(Math.min(1, a * 1.15) * 1.57) * .20 : Math.sin(b * 3.14 * .62) * .20; p.x = -.62 * k; p.y = up - .10 * k * k; p.z = .34 * k; p.r = (t < 2.05 ? .62 : -.35) * k; return t < 2.05 || t > 2.12; },
  reach: t => t < 3.62 ? 0 : span(t, 3.72, 4.50) * .93 + span(t, 4.58, 4.80) * .07, full: 2.05, in: 4.8, back: t => (t < 6.42 ? span(t, 6.12, 6.30) - span(t, 6.32, 6.40) : span(t, 6.50, 6.66) - span(t, 6.68, 6.76)) * .150,
  sound: [[.10, 'cloth', .8], [.50, 'cover', 1], [1.05, 'cover', .6], [1.40, 'magout', .9], [1.62, 'cloth', .9], [2.30, 'cloth', .8], [2.90, 'magin', 1], [2.95, 'land', .5], [3.12, 'cover', .7], [3.70, 'belt', 1], [4.10, 'belt', .9], [4.62, 'magin', .8], [5.36, 'cover', 1.1], [5.40, 'tap', 1], [5.90, 'cover', .6], [6.12, 'bolt', 1], [6.50, 'bolt', 1]],
  // how far you lean over to the can: [left, up, back, turn, down, tilt]
  look: t => { const a = span(t, .25, 1.35) * (1 - span(t, 4.55, 5.25)), b = span(t, 4.85, 5.2) * (1 - span(t, 5.45, 5.9)), c = span(t, 5.85, 6.15) * (1 - span(t, 6.75, 7.15)), w = Math.sin(t * 2.3) * .012 + Math.sin(t * 3.7 + 1) * .008; return [-.105 * a + .035 * c, .085 * a + .05 * b + .02 * c, .05 * a + .03 * b, .30 * a + .06 * b - .22 * c + w * (a + b + c), -.33 * a - .16 * b - .20 * c + w * .7 * (a + c), .13 * a - .05 * c + w * .5]; },
};
// hands. at = what the palm touches, n = where the palm faces, d = where the fingers point
const FIST = [0, 1.05, 1.15, .75], CUP = [0, .62, .72, .45], REST = [0, .30, .36, .24], air = () => 9, key = (side, at, n, d, f, th = [.5, 0, .35, .4, .35]) => grasp(side, at, n, d, air, { fix: [f, f, f, f], thumb: th });
let KEYS = null; function keys() {
  if (KEYS) return KEYS; const spade = s => { const box = solidOf([[s * .066, -.016, -.436, .0155, .056, .0155, 0, .0155]], 1); return grasp(s > 0 ? 'right' : 'left', [s * .0775, -.012, .446], [-s * .75, 0, -.66], [s * .56, .05, -.83], box, { th: [.55, -.1], thMax: [.7, .8, .8] }); };
  const cv = a => { const r = .322, c = Math.cos(a), s = Math.sin(a); return [0, HINGE[1] + .004 + s * r, -HINGE[2] + c * r]; }, L = [], R = [], l = (t, k, m = '') => L.push([t, k, m]), r = (t, k, m = '') => R.push([t, k, m]), lidP = a => [LID[0] + Math.cos(a) * (CW + .006), LID[1] + Math.sin(a) * (CW + .006)];
  // left: grip, cover, can away, new can, lid, belt, lid, grip
  l(0, spade(-1)); l(.08, spade(-1)); l(.46, key('left', [-.018, .064, .172], [.1, -.25, -.95], [.55, .72, -.25], CUP), 'c'); l(.92, key('left', [-.018, .064, .172], [.1, -.25, -.95], [.55, .72, -.25], CUP), 'c'); l(1.05, key('left', [CX + .06, .105, .02], [.1, -1, -.1], [.75, -.1, -.65], REST));
  l(1.38, key('left', [CX + .008, .050, -.024], [0, -1, .02], [.35, -.05, -.94], FIST), 'k'); l(2.98, key('left', [CX + .008, .050, -.024], [0, -1, .02], [.35, -.05, -.94], FIST), 'k'); l(3.12, key('left', [LID[0] + CW + .004, LID[1] + .000, .000], [-.90, -.10, -.42], [.10, .30, -.95], CUP), 'l'); l(3.48, key('left', [LID[0] + CW + .004, LID[1] + .000, .000], [-.90, -.10, -.42], [.10, .30, -.95], CUP), 'l');
  l(3.70, key('left', [RIGHT - .006, .066, .020], [.25, -.93, -.25], [.45, -.30, -.84], CUP), 'b'); l(4.50, key('left', [RIGHT - .006, .066, .020], [.25, -.93, -.25], [.45, -.30, -.84], CUP), 'b'); l(4.66, key('left', [-.046, .074, .030], [.12, -.98, -.15], [.42, -.12, -.90], [0, .16, .2, .14])); l(4.86, key('left', [-.046, .066, .030], [.12, -.98, -.15], [.42, -.12, -.90], [0, .16, .2, .14])); l(5.20, key('left', [LID[0] - .02, .27, .10], [.6, -.5, -.6], [.3, .5, -.8], REST)); l(5.60, key('left', [LID[0] + CW * .9, LID[1] + .012, -.012], [.25, -.97, 0], [.40, -.10, -.91], REST), 'l'); l(5.94, key('left', [LID[0] + CW * .9, LID[1] + .012, -.012], [.25, -.97, 0], [.40, -.10, -.91], REST), 'l'); l(6.45, spade(-1)); l(9, spade(-1));
  // right: grip, a push on the cover, the cocking handle twice
  r(0, spade(1)); r(4.62, spade(1)); r(5.04, key('right', [.018, .074, .150], [-.1, -1, .1], [-.30, .12, -.94], REST), 'c'); r(5.38, key('right', [.018, .074, .150], [-.1, -1, .1], [-.30, .12, -.94], REST), 'c'); r(5.48, key('right', [.012, .098, .150], [-.1, -1, .05], [-.30, .05, -.95], REST)); r(5.58, key('right', [.012, .074, .150], [-.1, -1, .05], [-.30, .05, -.95], REST)); r(6.06, key('right', [.104, .0125, .082], [0, .12, 1], [-.12, .98, -.1], FIST, [.4, 0, .5, .6, .5]), 'h'); r(6.78, key('right', [.104, .0125, .082], [0, .12, 1], [-.12, .98, -.1], FIST, [.4, 0, .5, .6, .5]), 'h'); r(7.14, spade(1)); r(9, spade(1)); return KEYS = { L, R };
}
const CAN = { x: 0, y: 0, z: 0, r: 0 }, QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), PA = V(), PB = V(), X1 = V(), Y1 = V(), Z1 = V(), MB = new THREE.Matrix4(); let skinM = null;

export class Emplacement {
  constructor(o, i) {
    const P = mgParts(); this.i = i; this.o = o; this.yaw0 = o.yaw; this.yaw = 0; this.pitch = -.04; this.ty = 0; this.tp = -.04; this.heat = 0; this.locked = false; this.kick = 0; this.feed = 0; this.beat = 0; this.past = 0; this.by = null; this.hot = { value: 0 }; this.ammo = MG.belt; this.rl = -1; this.rs = 0; this.aim = 0; this.up = 0;
    this.p = V(o.x, o.y + MG.bore, o.z); const R = this.root = new THREE.Group(); R.position.copy(this.p); R.rotation.y = o.yaw; R.userData.keep = true;
    const near = this.near = new THREE.Group(), far = this.far = new THREE.Group(); R.add(near, far); const mb = P.barrel.m.slice(); this.steel = mb[2].clone(); this.steel.onBeforeCompile = p => { P.barrel.m[2].onBeforeCompile(p); p.uniforms.uHot = this.hot; p.fragmentShader = 'uniform float uHot;\n' + p.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hz=smoothstep(-.24,-.42,gP.z)*(1.-smoothstep(-.70,-1.02,gP.z)*.7);totalEmissiveRadiance+=vec3(1.9,.26,.03)*uHot*uHot*hz;'); }; this.steel.customProgramCacheKey = () => 'wornhot'; mb[2] = this.steel;
    const H = .14, part = (k, m = P[k].m) => mesh(P[k], m); const b = part('base'); b.position.y = -H; near.add(b); this.turn = new THREE.Group(); near.add(this.turn); const y = part('yoke'); y.position.y = -H; this.turn.add(y); this.tilt = new THREE.Group(); this.turn.add(this.tilt); this.body = new THREE.Group(); this.tilt.add(this.body);
    this.bar = part('barrel', mb); this.cov = part('cover'); this.cov.position.set(HINGE[0], HINGE[1], -HINGE[2]); this.leaf = part('leaf'); this.leaf.position.set(LEAF[0], LEAF[1], -LEAF[2]); this.hdl = part('handle'); this.body.add(part('gun'), this.bar, this.cov, this.leaf, this.hdl); { const m = new THREE.Mesh(...P.marks); m.rotation.x = -Math.PI / 2; m.position.set(.004, TOP + .0086, .196); m.userData.keep = true; this.body.add(m); }
    this.box = new THREE.Group(); this.lidG = part('lid'); this.lidG.position.set(LID[0], LID[1], 0); this.box.add(part('can'), this.lidG); { const m = new THREE.Mesh(...P.stencil); m.position.set(CX, -.030, -F0 + .0030); m.receiveShadow = true; m.userData.keep = true; this.box.add(m); } this.tilt.add(this.box);
    this.belt = new THREE.InstancedMesh(P.round, P.mRound, N); this.belt.frustumCulled = false; this.belt.userData.keep = true; this.belt.castShadow = false; this.belt.receiveShadow = true; this.tilt.add(this.belt); this.rest(); this.links();
    const lm = material('gun'); const fb = mesh(P.lo[0], lm), fy = mesh(P.lo[1], lm), fg = mesh(P.lo[2], lm); fb.position.y = -H; this.fturn = new THREE.Group(); fy.position.y = -H; this.ftilt = new THREE.Group(); this.ftilt.add(fg); this.fturn.add(fy, this.ftilt); far.add(fb, this.fturn); far.visible = false;
  }
  // every shot pulls the whole belt one link further. The layers in the can get fewer as the rounds go
  links() {
    const R = this.rl >= 0, t = this.rl, have = R ? t >= RL.full ? MG.belt : 0 : this.ammo, m = Math.max(0, WAYS.findIndex(w => w.cap >= Math.min(have, N))), W = WAYS[m], out = W.out, n = W.n, inn = R && t >= RL.full ? RL.reach(t) : 1, exit = .150, late = (1 - inn) * exit, on = have > 0 && (!R || t > 3.0 || t < RL.full); let hide = this.box.visible ? 0 : 1;
    [CAN.x, CAN.y, CAN.z] = this.off; const cs = Math.cos(this.box.rotation.z), sn = Math.sin(this.box.rotation.z);
    for (let i = 0; i < N; i++) {
      const d = (i + this.feed) * LINK + (W.L - W.cap * LINK) - late; if (!on || hide || i >= W.cap || i < W.cap - have || d < 0) { M.compose(T.set(0, -.12, 0), Q.identity(), NONE); this.belt.setMatrixAt(i, M); continue; }
      const id = (i - this.past) % 997, u = Math.min(1, d / W.L) * n, k = Math.min(n - 1, u | 0), f = u - k, x0 = out[k * 2], y0 = out[k * 2 + 1], x1 = out[k * 2 + 2], y1 = out[k * 2 + 3], y = y0 + (y1 - y0) * f, box = y < .010 && x0 < RIGHT + .01, j = this.kick * (box ? .0014 : .0032), pull = R && inn < 1 && !box ? Math.sin(inn * 3.14) * .018 : 0;
      T.set(x0 + (x1 - x0) * f + Math.sin(id * 7.3 + this.beat * 5) * j * .6, y + Math.sin(id * 4.1 + this.beat * 9) * j + pull, -.018 + Math.sin(id * 12.9) * .0012); if (CAN.x || CAN.y) { const px = T.x - CX, py = T.y; T.x = CX + px * cs - py * sn + CAN.x; T.y = px * sn + py * cs + CAN.y; T.z += CAN.z; } M.compose(T, Q.setFromEuler(E.set(0, 0, Math.atan2(y1 - y0, x1 - x0) + (box ? Math.sin(id * 3.7) * .05 : 0), 'XYZ')), ONE); this.belt.setMatrixAt(i, M); this.belt.setColorAt(i, TINT.setScalar(box ? Math.max(.24, 1 + (y + .018) * 9) * .92 : 1));
    }
    E.order = 'YXZ'; this.belt.instanceMatrix.needsUpdate = true; if (this.belt.instanceColor) this.belt.instanceColor.needsUpdate = true;
  }
  // the can turns round its own middle
  seatCan(x, y, z, r) { this.off = [x, y, z]; this.box.rotation.z = r; this.box.position.set(x + CX - CX * Math.cos(r), y - CX * Math.sin(r), z); }
  // all loose parts where they belong
  rest() { this.cov.rotation.x = 0; this.lidG.rotation.z = AJAR; this.seatCan(0, 0, 0, 0); this.box.visible = true; this.hdl.position.z = 0; }
  get busy() { return this.rl >= 0; }
  reload() { if (this.rl >= 0 || this.ammo >= MG.belt) return false; this.rl = 0; this.rs = 0; this.rest(); return true; }
  stopReload() { if (this.rl < 0) return; this.ammo = this.rl >= RL.in ? MG.belt : 0; this.rl = -1; this.rest(); this.links(); }
  loading(dt, say) {
    const t = this.rl += dt; while (this.rs < RL.sound.length && t >= RL.sound[this.rs][0]) { const [, k, v] = RL.sound[this.rs++]; say?.(k, v); }
    if (t >= RL.in) this.ammo = MG.belt; if (t >= MG.reload) { this.rl = -1; this.feed = 0; this.rest(); this.links(); return; }
    this.cov.rotation.x = -RL.cover(t); this.lidG.rotation.z = RL.lid(t); this.box.visible = RL.can(t, CAN); this.seatCan(CAN.x, CAN.y, CAN.z, CAN.r); this.hdl.position.z = RL.back(t); this.links();
  }
  // both hands with sleeves; they hold the spades, and do the work while a belt goes in
  hands(col, shirt, band, skin, roll) {
    const k = [col, shirt, band, skin, roll].join(); if (!this.hR) { this.hR = new Hand('right'); this.hL = new Hand('left'); this.pR = []; this.pL = []; } if (this.hk !== k) { this.hk = k; if (!skinM) { const [w, l] = cloth(), m = (o, r) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, normalMap: o.normalMap, normalScale: o.normalScale.clone() }); skinM = [m(l, .8), m(w, .95)]; } for (const h of [this.hR, this.hL]) { h.dress(skinM[0], skinM[1], col, shirt, band, skin, roll); for (const q of [h.mesh, h.fore]) q.userData.keep = true; this.tilt.add(h.root, h.arm); } } this.show = true; this.grip();
  }
  noHands() { this.show = false; if (this.hR) for (const h of [this.hR, this.hL]) h.root.visible = h.arm.visible = false; }
  // where a point goes that is fixed to a moving part
  ride(m, p, q) {
    if (m === 'c') { QA.setFromAxisAngle(EX, this.cov.rotation.x); p.sub(this.cov.position).applyQuaternion(QA).add(this.cov.position); q.premultiply(QA); }
    else if (m === 'l') { QA.setFromAxisAngle(EZ, this.lidG.rotation.z); p.sub(this.lidG.position).applyQuaternion(QA).add(this.lidG.position); q.premultiply(QB.setFromAxisAngle(EZ, this.lidG.rotation.z * .55)); }
    else if (m === 'k') { QA.setFromAxisAngle(EZ, this.box.rotation.z); p.x -= CX; p.applyQuaternion(QA); p.x += CX; p.x += this.off[0]; p.y += this.off[1]; p.z += this.off[2]; q.premultiply(QA); if (!this.box.visible) p.add(T2.set(-.62, .02, .34)); }
    else if (m === 'b') { const u = RL.reach(this.rl); p.x += u * .100; p.y += Math.sin(Math.min(1, u) * 3.14) * .026; } else if (m === 'h') p.z += this.hdl.position.z;
  }
  grip() {
    if (!this.hR) return; const K = keys(), t = Math.max(0, this.rl), kick = this.kick * .010;
    for (const [h, L, P, s] of [[this.hR, K.R, this.pR, 1], [this.hL, K.L, this.pL, -1]]) {
      h.root.visible = h.arm.visible = this.show; if (!this.show) continue; let i = 0; while (i < L.length - 2 && L[i + 1][0] <= t) i++; const [ta, a, ma] = L[i], [tb, b, mb] = L[i + 1], u = ease((t - ta) / (tb - ta)); PA.copy(a.p); const q0 = h.root.quaternion.copy(a.q); this.ride(ma, PA, q0); PB.copy(b.p); T2.set(0, 0, 0); const q1 = this.q1 ||= new THREE.Quaternion(); q1.copy(b.q); this.ride(mb, PB, q1); q0.slerp(q1, u); h.root.position.copy(PA).lerp(PB, u); if (ma !== mb || !ma && i > 1) h.root.position.y += Math.sin(u * 3.14) * .022; h.root.position.z += kick; lerpPose(a.a, b.a, u, P); h.set(P);
      // the elbow: low and beside you, higher when the hand reaches up
      const w = h.root.position; Z1.set(s * .30, -.30 + Math.max(0, w.y) * .5, .98).sub(w).normalize(); X1.set(1, 0, 0).applyQuaternion(h.root.quaternion); X1.addScaledVector(Z1, -X1.dot(Z1)).normalize(); Y1.crossVectors(Z1, X1); h.arm.position.copy(w); h.arm.scale.z = 1.7; h.arm.quaternion.setFromRotationMatrix(MB.makeBasis(X1, Y1, Z1));
    }
  }
  look() { return this.rl >= 0 ? RL.look(this.rl) : null; }
  // direction in world terms, kept inside what the window allows
  clamp(yaw, pitch) { let y = yaw - this.yaw0; y = Math.atan2(Math.sin(y), Math.cos(y)); return [Math.max(-MG.yaw, Math.min(MG.yaw, y)), Math.max(MG.down, Math.min(MG.up, pitch))]; }
  point(yaw, pitch) { const [y, p] = this.clamp(yaw, pitch); this.ty = y; this.tp = p; return [this.yaw0 + y, p]; }
  at(out, x, y, z) { Q.setFromEuler(E.set(this.pitch, this.yaw0 + this.yaw, 0, 'YXZ')); return out.set(x, y, z).applyQuaternion(Q).add(this.p); }
  eye(o) { return this.at(o, 0, MG.sight, MG.back); }
  mouth(o) { return this.at(o, 0, 0, -1.14); }
  from(o) { return this.at(o, 0, .02, -.55); } // where the rounds are counted from: past the window sill
  spot(o) { const a = this.yaw0 + this.yaw; return o.set(this.p.x + Math.sin(a) * MG.stand, this.o.y, this.p.z + Math.cos(a) * MG.stand); }
  fired() { this.kick = 1; this.heat = Math.min(1, this.heat + .010); this.ammo = Math.max(0, this.ammo - 1); if (!this.ammo && this.by && !this.by.me) this.reload(); }
  tick(dt, cam, say) {
    const k = this.by ? 1 : 1 - Math.exp(-dt * 5); if (!this.by) { this.ty *= Math.exp(-dt * .6); this.aim = 0; } this.yaw += (this.ty - this.yaw) * k; this.pitch += (this.tp - this.pitch) * k; this.heat = Math.max(0, this.heat - dt * (this.kick > .1 ? 0 : .10)); this.hot.value = Math.max(0, (this.heat - .55) / .75);
    const d = cam ? this.p.distanceTo(cam) : 0, lo = d > 15, was = this.kick; this.kick *= Math.exp(-dt * 24); if (dt > 0 && this.rl >= 0) this.loading(dt, say); else if (was > .02) { this.feed += dt * 9; while (this.feed >= 1) { this.feed--; this.past++; } this.beat += dt * 9; this.links(); } this.root.visible = d < 75; this.near.visible = !lo; this.far.visible = lo;
    this.up += ((this.rl >= 0 ? 0 : this.aim) - this.up) * Math.min(1, dt * 16); this.leaf.rotation.x = (1 - this.up) * 1.50; if (this.show) this.grip();
    (lo ? this.fturn : this.turn).rotation.y = this.yaw; const q = lo ? this.ftilt : this.tilt; q.rotation.x = this.pitch; q.position.set(0, 0, 0); if (this.rl < 0) { const j = this.kick; this.body.position.set(Math.sin(this.beat * 40) * j * .0012, Math.sin(this.beat * 53) * j * .0014, j * .011); this.box.position.y = Math.sin(this.beat * 47) * j * .0012; this.lidG.rotation.z = AJAR + Math.abs(Math.sin(this.beat * 31)) * j * .035; } else this.body.position.set(0, 0, 0); this.bar.position.z = this.kick * .030; if (lo) this.ftilt.position.z = this.kick * .010;
  }
  dispose() { this.belt.dispose(); this.steel.dispose(); if (this.hR) for (const h of [this.hR, this.hL]) h.mesh?.geometry.dispose(); }
}

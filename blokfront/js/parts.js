// Everything that can be put on a weapon in the armoury: what it looks like in the game, what it does, and on which weapon it fits.
import { WEAPONS } from './config.js';
const K = '#121315', K2 = '#1c1e21';
// slot: [title, { key: [name, what it does] }]
export const SLOTS = {
  muzzle: ['Muzzle', { none: ['Standard', ''], sil: ['Suppressor', 'Enemies hardly hear you and see no flash. A little less range.'], comp: ['Compensator', 'Much less sideways kick, a little louder flash.'], brake: ['Muzzle brake', 'Much less upward kick.'], hide: ['Flash hider', 'Almost no flash in your own view.'] }],
  grip: ['Under the barrel', { none: ['None', ''], vert: ['Vertical grip', 'Less upward kick.'], ang: ['Angled grip', 'You aim faster, less sideways kick.'], pod: ['Bipod', 'Very steady while you crouch and stand still. Slower to aim.'] }],
  light: ['Flashlight', { none: ['None', ''], white: ['White', 'Lights up dark rooms. Switch it with L.', '#f4f8ff'], warm: ['Warm', 'Softer light. Switch it with L.', '#ffd9a0'], red: ['Red', 'Dim light that keeps your eyes used to the dark. Switch it with L.', '#ff4a38'] }],
  mag: ['Magazine', { none: ['Standard', ''], ext: ['Extended', 'Half as many rounds extra. Reloads slower.'], fast: ['Fast', 'Reloads a fifth faster.'] }],
  stock: ['Stock', { none: ['Standard', ''], pad: ['Recoil pad', 'Less kick, slightly slower on your feet.'], lite: ['Stripped', 'You move and aim faster, more kick.'] }],
  trigger: ['Trigger', { none: ['Standard', ''], fast: ['Light trigger', 'Fires a little faster, more kick.'] }],
  ammo: ['Ammunition', { none: ['Standard', ''], far: ['Long range', 'Keeps its power further away, more kick.'], near: ['Close range', 'Hits harder nearby, loses power sooner.'] }],
  tracer: ['Tracers', { none: ['Amber', '', '#ffb060'], green: ['Green', '', '#58ff6a'], red: ['Red', '', '#ff4030'], blue: ['Blue', '', '#5aa0ff'] }],
  camo: ['Camouflage', { none: ['None', ''], wood: ['Woodland', ''], digi: ['Digital', ''], snow: ['Arctic', ''], city: ['Urban', ''], tiger: ['Tiger', ''], shard: ['Splinter', ''], ember: ['Magma', ''] }],
  charm: ['Charm', { none: ['None', ''], tag: ['Dog tag', ''], dice: ['Dice', ''], star: ['Star', ''], ball: ['Eight ball', ''] }],
};
// what does not fit: the suppressed rifle already has one, a pistol has no stock, and so on
const NOT = { kestrel: { muzzle: ['comp', 'brake', 'hide'] }, donder: { grip: ['vert', 'ang', 'pod'], mag: ['ext'] }, naald: { grip: ['vert', 'ang'] }, condor: { grip: ['vert', 'ang'] }, valk: { grip: ['vert', 'ang'] }, klik: { grip: ['vert', 'ang', 'pod'], stock: ['pad', 'lite'] }, anvil: { mag: ['ext'], grip: ['vert', 'pod'] }, tokyo: { grip: ['pod'] }, swallow: { grip: ['pod'] } };
export const choices = (id, slot) => Object.keys(SLOTS[slot][1]).filter(k => !NOT[id]?.[slot]?.includes(k));
export const pickOf = (id, slot, a) => choices(id, slot).includes(a?.[slot]) ? a[slot] : 'none';
// only what is known and fits; everything standard is left out
export function clean(id, a) { const o = {}; if (!a || typeof a !== 'object') return o; if (typeof a.sight === 'string') o.sight = a.sight; if (['red', 'green', 'blue'].includes(a.laser)) o.laser = a.laser; for (const s in SLOTS) { const k = pickOf(id, s, a); if (k !== 'none') o[s] = k; } return o; }
export const hushed = (id, a) => pickOf(id, 'muzzle', a) === 'sil';

// ---- numbers
const memo = {};
export function tune(id, a) {
  const c = clean(id, a), key = id + JSON.stringify(c); if (memo[key]) return memo[key]; const b = WEAPONS[id], w = { ...b, recoil: [...b.recoil], range: [...b.range], quiet: hushed(id, a), flash: 1, steady: 1 };
  const kick = (u, s = u) => { w.recoil[0] *= u; w.recoil[1] *= s; };
  if (c.laser) w.spread *= .75;
  if (c.muzzle === 'sil') { w.range[0] *= .9; w.range[1] *= .9; w.adsT *= 1.06; w.flash = .12; kick(.95); } if (c.muzzle === 'comp') { kick(.95, .58); w.flash = 1.15; } if (c.muzzle === 'brake') { kick(.76, .95); w.flash = 1.25; } if (c.muzzle === 'hide') { kick(.97); w.flash = .3; }
  if (c.grip === 'vert') { kick(.85, .95); w.adsT *= 1.04; } if (c.grip === 'ang') { kick(.97, .86); w.adsT *= .86; } if (c.grip === 'pod') { w.steady = .42; w.adsT *= 1.12; w.move *= .98; }
  if (c.mag === 'ext') { w.mag = Math.round(b.mag * 1.5); w.reload *= 1.14; w.move *= .98; } if (c.mag === 'fast') w.reload *= .8;
  if (c.stock === 'pad') { kick(.86); w.move *= .98; } if (c.stock === 'lite') { kick(1.16); w.move *= 1.04; w.adsT *= .9; }
  if (c.trigger === 'fast') { w.rpm *= 1.08; kick(1.06); }
  if (c.ammo === 'far') { w.range[0] *= 1.3; w.range[1] *= 1.3; kick(1.08); } if (c.ammo === 'near') { w.dmg = Math.round(b.dmg * 1.09); w.range[0] *= .78; w.range[1] *= .78; }
  w.trace = SLOTS.tracer[1][pickOf(id, 'tracer', a)][2]; return memo[key] = w;
}

// ---- looks. Sizes in weapon space: x right, y up, f forward
// where the front end is: [thickness of what sits there, how far a device reaches back over it]
const END = { wesp: [.0165, .040], kestrel: [.0190, .040], donder: [.0215, .030], naald: [.0190, .052], klik: [.0135, .004], anvil: [.0175, .070], swallow: [.0170, .034], tokyo: [.0170, .018], valk: [.0175, .045], condor: [.0270, .085] };
// the front of the weapon that the left hand holds: half width, middle height, bottom, middle, front end
const FORE = { wesp: [.0265, .047, .0095, .235, .345], kestrel: [.0225, .050, .0085, .235, .375], tokyo: [.0215, .044, .0215, .235, .300], swallow: [.0265, .055, .0190, .240, .310], anvil: [.0270, .020, -.0360, .300, .420], donder: [.0200, .052, .0, .350, .520], naald: [.0205, .012, -.0125, .300, .400], valk: [.0240, .048, .0100, .235, .345], condor: [.0255, .042, .0050, .300, .400], klik: [.0130, .0, -.0060, .060, .100] };
export const foreOf = id => FORE[id];
export function lengthen(id, a) { const m = pickOf(id, 'muzzle', a); return m === 'none' ? 0 : m === 'sil' ? (id === 'condor' ? .200 : id === 'klik' ? .125 : id === 'donder' ? .175 : .150) : m === 'comp' ? .034 : m === 'brake' ? .044 : .030; }
export function extras(s, id, a, d, end) {
  const P = k => pickOf(id, k, a), my = d.muzzle[1], mf = -d.muzzle[2], [hx, hy, bot, mid, front] = FORE[id], add = lengthen(id, a), m = P('muzzle');
  if (m !== 'none') {
    const [r0, back] = END[id], f0 = mf - back, f1 = mf + add;
    if (m === 'sil') {
      const r = r0 + .0022, L = f1 - f0; s.turn([[f0, 0], [f0, r - .0035], [f0 + .004, r - .001], [f0 + .020, r - .001], [f0 + .022, r], [f1 - .012, r], [f1 - .010, r - .0012], [f1 - .003, r - .0012], [f1, r - .0035], [f1, .0062], [f1 - .020, .0052], [f1 - .020, 0]], 'coat', '#26282b', { y: my, seg: 34, wear: .22 });
      for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; s.box(Math.cos(t) * (r - .0004), my + Math.sin(t) * (r - .0004), f0 + .011, .0026, .0026, .015, 'dark', K2, { bevel: .0006 }); } for (const q of [.32, .36, .74]) s.turn([[f0 + L * q, r + .0001], [f0 + L * q + .0004, r + .0007], [f0 + L * q + .0022, r + .0007], [f0 + L * q + .0026, r + .0001]], 'dark', K, { y: my, seg: 34 });
    } else if (m === 'comp') {
      s.turn([[f0, 0], [f0, r0 + .001], [f0 + .003, r0 + .0028], [f1 - .004, r0 + .0028], [f1, r0], [f1, .0075], [f1 - .012, .0062], [f1 - .012, 0]], 'steel', '#3f4246', { y: my, seg: 30, wear: .35 }); const n = 3; for (let i = 0; i < n; i++) { const f = f1 - .012 - i * .0125; for (const t of [.9, 1.5708, 2.24]) s.box(Math.cos(t) * (r0 + .0022), my + Math.sin(t) * (r0 + .0022), f, .0052, .0034, .0070, 'dark', '#050506', { wear: 0 }); }
    } else if (m === 'brake') {
      s.side([[f0, my - r0 - .001, .004], [f1, my - r0 - .001, .005], [f1, my + r0 + .001, .005], [f0, my + r0 + .001, .004]], (r0 + .004) * 2, 'steel', '#44474b', { bevel: .003, wear: .4 }); for (const o of [-1, 1]) for (let i = 0; i < 3; i++) { const f = f1 - .010 - i * .0145; s.side([[f - .0045, my - r0 * .62, .001], [f + .0030, my - r0 * .62, .001], [f + .0045, my + r0 * .62, .001], [f - .0030, my + r0 * .62, .001]], .003, 'dark', '#050506', { x: o * (r0 + .0034), bevel: .0004, wear: 0 }); } s.turn([[f1 - .002, 0], [f1 + .0006, 0], [f1 + .0006, .0070], [f1 - .002, .0070]], 'dark', '#040405', { y: my, seg: 22 });
    } else {
      s.turn([[f0, 0], [f0, r0 + .0006], [f0 + .012, r0 + .0006], [f0 + .014, r0 - .003], [f0 + .020, r0 - .003]], 'steel', '#3b3e42', { y: my, seg: 28, wear: .3 }); for (let i = 0; i < 4; i++) { const t = i / 4 * 6.283 + .785, R = r0 - .0045; s.box(Math.cos(t) * R, my + Math.sin(t) * R, (f0 + .018 + f1) / 2, .0062, .0062, f1 - f0 - .016, 'steel', '#3b3e42', { bevel: .0016, wear: .4 }); } s.turn([[f0 + .018, 0], [f0 + .022, .0068], [f1 - .004, .0068], [f1 - .004, 0]], 'dark', '#070708', { y: my, seg: 18 });
    }
  }
  const g = P('grip');
  if (g === 'vert') { const y = bot + .001; s.box(0, y - .003, mid, .030, .009, .046, 'dark', K2, { bevel: .002, wear: .3 }); s.side([[mid - .0165, y - .006, .003], [mid + .0165, y - .006, .003], [mid + .0145, y - .030, .010], [mid + .0165, y - .074, .010], [mid + .0130, y - .084, .005], [mid - .0130, y - .084, .005], [mid - .0165, y - .074, .010], [mid - .0145, y - .030, .010]], .0285, 'poly', '#1f2123', { bevel: .009, wear: .06 }); for (let i = 0; i < 7; i++) for (const x of [-.0145, .0145]) s.box(x, y - .024 - i * .0072, mid, .0014, .0030, .020, 'dark', '#141517', { bevel: .0005, wear: 0 }); }
  if (g === 'ang') { const y = bot + .001; s.side([[mid - .055, y, .002], [mid + .052, y, .002], [mid + .050, y - .008, .004], [mid + .010, y - .013, .010], [mid - .030, y - .033, .008], [mid - .044, y - .033, .006], [mid - .055, y - .012, .006]], .0285, 'poly', '#1f2123', { bevel: .006, wear: .08, holes: [[[mid - .042, y - .008, .003], [mid - .018, y - .008, .003], [mid - .030, y - .022, .004], [mid - .040, y - .022, .004]]] }); for (const f of [-.048, .044]) s.pin(mid + f, y - .004, .0028, -.0148, .0148, 'steel', '#6a6e72'); }
  if (g === 'pod') { const y = bot - .002, f = front - .070, l = .150; s.box(0, y - .003, f, .034, .012, .034, 'dark', K2, { bevel: .003, wear: .35 }); for (const o of [-1, 1]) { s.turn([[f + .006, 0], [f + .006, .0050], [f + l * .55, .0050], [f + l * .56, .0040], [f + l - .012, .0040], [f + l - .012, 0]], 'coat', '#2c2f32', { x: o * .0140, y: y - .012, seg: 14, wear: .4 }); s.turn([[f + l - .014, 0], [f + l - .014, .0060], [f + l, .0068], [f + l + .003, .0050], [f + l + .003, 0]], 'dark', K, { x: o * .0140, y: y - .012, seg: 14 }); s.turn([[f + l * .54, .0050], [f + l * .54, .0062], [f + l * .59, .0062], [f + l * .59, .0050]], 'steel', '#777b80', { x: o * .0140, y: y - .012, seg: 14 }); s.pin(f, y - .010, .0040, o > 0 ? .010 : -.021, o > 0 ? .021 : -.010, 'steel', '#7a7e82'); } }
  if (P('light') !== 'none') { const [x, y, f] = torchAt(id, a), L = id === 'klik' ? .050 : .072, r = id === 'klik' ? .0105 : .0120, o = { x, y, seg: 26 }; s.turn([[f, 0], [f, r - .002], [f + .003, r - .0008], [f + L * .55, r - .0008], [f + L * .60, r + .0014], [f + L - .003, r + .0024], [f + L, r + .0016], [f + L, r - .0010], [f + L - .005, r - .0016]], 'coat', '#1e2022', { ...o, wear: .3 }); for (let i = 0; i < 5; i++) s.turn([[f + .010 + i * .0052, r - .0008], [f + .011 + i * .0052, r + .0002], [f + .013 + i * .0052, r + .0002], [f + .014 + i * .0052, r - .0008]], 'dark', K, o); s.turn([[f + L - .0052, 0], [f + L - .0052, r - .0014]], 'lens', '#e9f2ff', o); if (id === 'klik') s.box(0, y + r + .002, f + L * .45, .016, .008, .030, 'dark', K2, { bevel: .0015 }); else s.box(x + r * .9, y, f + L * .34, .014, .012, .026, 'dark', K2, { bevel: .002, wear: .3 }); }
  if (P('stock') === 'pad' && end) { const { f, y0, y1, x } = end; s.side([[f + .004, y0 + .002, .003], [f - .013, y0 - .001, .006], [f - .016, (y0 + y1) / 2, .02], [f - .013, y1 + .001, .006], [f + .004, y1 - .002, .003]], x * 2 + .003, 'dark', '#151617', { bevel: .005, wear: 0 }); for (let i = 0, n = Math.floor((y1 - y0 - .014) / .0085); i < n; i++) s.box(0, y0 + .011 + i * .0085, f - .0145, x * 2 - .004, .0032, .0035, 'dark', '#0a0b0b', { wear: 0 }); }
  if (P('mag') === 'fast' && id === 'donder') for (let i = 0; i < 5; i++) { const f = -.045 + i * .0235, o = { axis: 'y', x: -.0305, f, seg: 14 }; s.turn([[-.008, 0], [-.008, .0098], [.044, .0098], [.044, 0]], 'poly', '#a02a20', o); s.turn([[-.020, 0], [-.020, .0106], [-.017, .0106], [-.0165, .0100], [-.008, .0100]], 'steel', '#c8963a', o); if (!i) s.side([[-.060, .002, .003], [.064, .002, .003], [.064, .030, .003], [-.060, .030, .003]], .004, 'dark', K2, { x: -.0215, bevel: .001 }); }
}
// where the lamp sits: on the left of the front, under the barrel of the pistol
export function torchAt(id, a) { const [hx, hy, bot, , front] = FORE[id]; return id === 'klik' ? [0, a?.laser && a.laser !== 'none' ? -.0330 : -.0120, .052] : [-(hx + .0150), hy + .006, front - .062]; }
// a pull loop, so that a new magazine is out of the pouch faster
export function loop(s, box) { const { x, y, f, l } = box; s.side([[f - l * .42, y + .012, .003], [f - l * .42, y - .020, .010], [f + l * .42, y - .020, .010], [f + l * .42, y + .012, .003]], .012, 'poly', '#8a7a55', { x, bevel: .002, wear: 0, holes: [[[f - l * .22, y - .002, .003], [f - l * .22, y - .012, .005], [f + l * .22, y - .012, .005], [f + l * .22, y - .002, .003]]] }); }
// small things on a cord; the knot is at the origin
export function charm(s, k) {
  s.turn([[-.030, 0], [-.030, .0009], [.001, .0009], [.001, 0]], 'poly', '#2a2620', { axis: 'y', seg: 8 }); s.turn([[-.0315, .0016], [-.0315, .0030], [-.0300, .0030], [-.0300, .0016], [-.0315, .0016]], 'steel', '#b9bdc1', { axis: 'y', seg: 14 });
  if (k === 'tag') { s.side([[-.0085, -.060, .007], [.0085, -.060, .007], [.0085, -.032, .007], [-.0085, -.032, .007]], .0016, 'steel', '#c3c7ca', { bevel: .0005, wear: .3 }); for (let i = 0; i < 4; i++) for (const x of [-.0010, .0010]) s.box(x, -.040 - i * .0045, 0, .0004, .0012, .011 - i * .0014, 'dark', '#4a4d50', { wear: 0 }); }
  if (k === 'dice') { s.box(0, -.0400, 0, .0150, .0150, .0150, 'poly', '#c8281e', { bevel: .0022, wear: 0 }); const D = (x, y, f, w, h, l) => s.box(x, -.0400 + y, f, w, h, l, 'poly', '#f4f2ea', { bevel: .0003, wear: 0 }); for (const o of [-1, 1]) { for (const [y, f] of o < 0 ? [[-.004, -.004], [0, 0], [.004, .004]] : [[-.004, -.004], [.004, .004], [-.004, .004], [.004, -.004]]) D(o * .0075, y, f, .0008, .0026, .0026); for (const [x, y] of o < 0 ? [[0, 0]] : [[-.004, .004], [.004, -.004]]) D(x, y, o * .0075, .0026, .0026, .0008); } }
  if (k === 'star') { const P = []; for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283, r = i % 2 ? .0052 : .0125; P.push([Math.sin(t) * r, -.0430 + Math.cos(t) * r, .0008]); } s.side(P, .0040, 'steel', '#e0ac2c', { bevel: .0012, wear: .1 }); }
  if (k === 'ball') { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; P.push([-.0405 - Math.cos(t) * .0100, Math.max(0, Math.sin(t) * .0100)]); } s.turn(P, 'lens', '#0b0c0d', { axis: 'y', seg: 24 }); for (const o of [-1, 1]) { s.turn(o > 0 ? [[0, 0], [0, .0050], [.0010, .0046], [.0010, 0]] : [[-.0010, 0], [-.0010, .0046], [0, .0050], [0, 0]], 'poly', '#f2f0e8', { axis: 'x', x: o * .0090, y: -.0405, seg: 18 }); for (const y of [.0014, -.0012]) s.turn([[-.0004, .0008], [-.0004, .0018], [.0004, .0018], [.0004, .0008]], 'dark', '#101112', { axis: 'x', x: o * .0101, y: -.0405 + y, seg: 12 }); } }
}
export const charmAt = id => id === 'klik' ? [-.0145, .004, .045] : id === 'anvil' ? [-.0290, .040, .030] : [-(id === 'donder' || id === 'naald' ? .0215 : .0265), id === 'naald' ? .036 : .034, id === 'donder' ? .090 : .085];
// patterns painted over the metal and the plastic: [kind, size, four colours]
export const CAMO = { none: [0, 1, '#000', '#000', '#000', '#000'], wood: [1, 26, '#4a5236', '#2b3322', '#6b5b3f', '#171a14'], digi: [2, 26, '#a3946c', '#7a6d4d', '#5b573f', '#c2b48c'], snow: [1, 24, '#d9dde0', '#aab2b8', '#7c868e', '#eef1f3'], city: [2, 26, '#6d7378', '#3b4044', '#9aa0a5', '#1d2022'], tiger: [3, 22, '#b87a2c', '#17140f', '#d29a4a', '#2a2118'], shard: [4, 30, '#3f5a4e', '#1e2a2c', '#7b8c62', '#111718'], ember: [5, 24, '#17181a', '#ff5a1c', '#2a1410', '#0c0d0e'] };
// short text for the account server
export const pack = att => Object.fromEntries(Object.entries(att).filter(([id]) => WEAPONS[id]).map(([id, a]) => { const c = clean(id, a); return [id, Object.entries(c).map(([k, v]) => k + ':' + v).join(',')]; }).filter(([, v]) => v));
export const unpack = d => Object.fromEntries(Object.entries(d || {}).filter(([id]) => WEAPONS[id]).map(([id, v]) => [id, typeof v === 'string' ? clean(id, Object.fromEntries(v.split(',').map(p => p.split(':')))) : clean(id, v)]));

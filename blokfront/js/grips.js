// Where every hand goes on every weapon, and how a reload runs. Sizes in weapon space before scaling: x right, y up, f forward.
import { Vector3, Quaternion } from '../lib/three.module.min.js';
import { HOLDS } from './holds.js';
import { grasp, solidOf, OPEN, FLAT } from './hands.js';
import { foreOf, ownOf } from './parts.js';
const TRIG = { // things the hands close around: [x, y, f, half sizes, pitch, rounding]
  wesp: { grip: [0, -.060, -.018, .0155, .052, .0215, .34, .007], trig: [0, -.024, .053], fore: [[0, .043, .26, .0265, .0335, .1, 0, .006]], mag: [[0, -.100, .1285, .0118, .078, .0290, -.2, .003], [0, -.186, .148, .0135, .006, .032, -.34, .002]] },
  kestrel: { grip: [0, -.060, -.018, .0155, .052, .0215, .34, .007], trig: [0, -.024, .053], fore: [[0, .044, .28, .0225, .036, .12, 0, .006]], mag: [[0, -.100, .1285, .0118, .078, .0290, -.2, .003], [0, -.186, .148, .0135, .006, .032, -.34, .002]] },
  tokyo: { grip: [0, -.052, -.022, .0150, .05, .0220, .42, .008], trig: [0, -.016, .057], fore: [[0, .044, .255, .0215, .0225, .07, 0, .008]], mag: [[0, -.105, .1525, .0125, .096, .0190, -.23, .003]] },
  swallow: { grip: [0, -.052, -.022, .0155, .05, .0225, .42, .008], trig: [0, -.016, .057], fore: [[0, .055, .26, .0265, .036, .07, 0, .006]], mag: [[0, -.105, .1535, .0138, .096, .0230, -.19, .003]] },
  anvil: { grip: [0, -.060, -.018, .0155, .052, .0215, .34, .007], trig: [0, -.024, .055], fore: [[0, .014, .34, .0275, .026, .1, 0, .005], [0, -.024, .37, .0235, .012, .13, .05, .004]], mag: [[-.0435, -.0825, .135, .0725, .0595, .0465, 0, .003]] },
  donder: { grip: [0, -.046, -.066, .0175, .062, .0215, .74, .010], trig: [0, -.017, .055], fore: [[0, .022, .352, .0225, .0225, .078, 0, .0215]], mag: [[0, .002, .064, .0088, .0088, .030, 0, .0085]] },
  naald: { grip: [0, -.056, -.052, .020, .056, .0225, .44, .011], trig: [0, -.040, .056], fore: [[0, .010, .29, .0205, .0225, .13, 0, .010]], mag: [[0, -.052, .145, .0135, .036, .0385, -.05, .003]] },
  valk: { grip: [0, -.060, -.018, .0155, .052, .0215, .34, .007], trig: [0, -.024, .053], fore: [[0, -.050, .262, .0148, .046, .0148, 0, .014]], mag: [[0, -.096, .1385, .0140, .080, .0385, -.02, .003]] },
  condor: { grip: [0, -.060, -.018, .0160, .052, .0215, .34, .007], trig: [0, -.024, .053], fore: [[0, .040, .300, .0255, .0345, .13, 0, .006]], mag: [[0, -.078, .150, .0195, .046, .0600, 0, .003]] },
  klik: { grip: [0, -.050, -.042, .0136, .050, .0245, .26, .008], trig: [0, -.008, .029], fore: [], mag: [[0, -.047, -.045, .0102, .050, .0165, .31, .003], [0, -.1015, -.055, .0155, .005, .029, .2, .002]] },
};
const cache = {};
export function grips(id, S, below = ownOf(id, 'grip')) {
  const own = below === ownOf(id, 'grip'), ck = id + (own ? '' : below); if (cache[ck]) return cache[ck]; const T = TRIG[id], P = {}, s = v => v.map(q => q * S), at = (x, y, f) => [x * S, y * S, -f * S];
  // right hand: the web high behind the grip, middle to little finger around it, index finger on the trigger
  const g = T.grip, a = g[6], ca = Math.cos(a), sa = Math.sin(a), ph = id === 'donder' || id === 'naald' ? .16 : .72, fw = [0, -sa, -ca], cp = Math.cos(ph), sp = Math.sin(ph), n = [-cp, sp * fw[1], sp * fw[2]], d = [sp, cp * fw[1], cp * fw[2]];
  const top = { klik: -.030, donder: -.050, naald: -.060, swallow: -.041, tokyo: -.041 }[id] ?? -.046, u = (top - g[1]) / ca, f0 = g[2] + u * sa, v = -g[5] * (ph < .5 ? .30 : .80), grip = solidOf([g, [T.trig[0], T.trig[1], T.trig[2], .0035, .013, .0045, 0, .002]], S), guard = solidOf([g, [T.trig[0], T.trig[1], T.trig[2], .0035, .013, .0045, 0, .002]], S);
  P.R = grasp('right', at(g[3] * (ph < .5 ? 1 : .72), top - v * sa, f0 + v * ca), n, d, grip, { th: [1.1, -.05], thMax: [.9, .9, .8], start: { 0: [.02, .25, .2] }, max: { 0: [.95, 1.2, .8] } });
  P.R.to = [[0, -.0030, T.trig[1] + (id === 'klik' ? .0005 : .0020), T.trig[2] + (id === 'klik' ? .0135 : .0140)]]; if (id === 'donder') P.R.p.z -= .022 * S; if (id === 'naald') P.R.p.z -= .010 * S;
  P.Rx = { ...P.R, a: P.R.a.map((q, i) => i > 0 && i < 4 ? [.06, .16, .1][i - 1] : q) }; // finger straight along the frame while reloading
  const fore = solidOf(T.fore, S), mag = solidOf(T.mag, S), under = (y, f, o = {}) => grasp('left', at(.004, y, f), [.22, .97, 0], [.80, 0, -.60], fore, { th: [.25, .1], thMax: [1, .9, .7], ...o });
  if (id === 'wesp') P.L = under(.0095, .232); if (id === 'kestrel') P.L = under(.0085, .224); if (id === 'swallow') P.L = under(.0190, .246); if (id === 'tokyo') P.L = under(.0215, .246); if (id === 'anvil') P.L = under(-.0365, .335); if (id === 'naald') P.L = under(-.0125, .262); if (id === 'donder') P.L = under(-.0005, .345);
  if (id === 'valk') P.L = grasp('left', at(-.0152, -.052, .264), [.97, 0, -.24], [-.24, 0, -.97], fore, { th: [.75, 0], thMax: [.9, .8, .7] }); if (id === 'condor') P.L = under(.0045, .270);
  const side = (y, f, x, ph2 = .22, o = {}) => { const k = T.mag[0][6], c = Math.cos(k), q = Math.sin(k), w = [0, -q, -c], A = Math.cos(ph2), B = Math.sin(ph2); return grasp('left', at(-x, y, f), [A, B * w[1], B * w[2]], [-B, A * w[1], A * w[2]], mag, { th: [.75, .0], thMax: [.8, .8, .7], ...o }); };
  if (id === 'wesp' || id === 'kestrel') P.M = side(-.106, .118, .0122);
  if (id === 'valk') P.M = side(-.108, .128, .0144);
  if (id === 'swallow') P.M = side(-.112, .144, .0142); if (id === 'tokyo') P.M = side(-.108, .146, .0130);
  if (id === 'naald') P.M = grasp('left', at(-.002, -.0905, .142), [.12, 1, 0], [.86, 0, -.5], mag, { th: [.35, .1], thMax: [1.1, .9, .7] });
  if (id === 'condor') P.M = grasp('left', at(-.002, -.1260, .146), [.12, 1, 0], [.86, 0, -.5], mag, { th: [.35, .1], thMax: [1.1, .9, .7] });
  if (id === 'klik') P.M = grasp('left', at(-.002, -.1075, -.052), [.05, .98, .2], [.80, 0, -.60], mag, { th: [.35, .1], thMax: [1.1, .9, .7], palm: [-.004, -.0155, -.066] });
  if (id === 'anvil') P.M = grasp('left', at(-.062, -.1435, .134), [.22, .97, 0], [.86, 0, -.50], mag, { th: [.3, .1], thMax: [1, .9, .7] });
  if (id === 'donder') P.M = grasp('left', at(-.006, -.0215, .060), [.25, .95, .0], [.62, 0, -.78], mag, { th: [.75, .0], thMax: [1.1, .9, .7], palm: [-.014, -.0125, -.098], start: { all: [.35, .4, .25] } });
  // pressing the bolt catch, racking a slide, the cocking handle and the bolt knob
  const slap = OPEN.map((q, i) => i > 15 ? [.15, .1, .1, .1, .1][i - 16] : q * .55);
  // the cocking handle: first two fingers in front of it, the thumb behind. `to` tells the fitting tool where the tips belong: finger, x, y, f
  const pinch = { fix: [[0, .75, .85, .45], [0, .80, .90, .50], [0, .85, .95, .55], [0, .90, 1, .55]], thumb: [.45, 0, .30, .35, .30] };
  if (id === 'wesp' || id === 'kestrel') { P.B = grasp('left', at(-.052, .076, -.052), [.90, -.42, .12], [.36, .55, -.75], () => 9, pinch); P.B.to = [[0, -.0285, .0735, -.0430], [1, -.0300, .0660, -.0400], [4, -.0270, .0735, -.0745]]; }
  if (id === 'valk') { P.B = grasp('left', at(-.062, .072, .258), [.92, -.30, .10], [.30, .40, -.86], () => 9, pinch); P.B.to = [[0, -.0400, .0725, .2815], [1, -.0420, .0640, .2810], [4, -.0385, .0710, .2420]]; }
  if (id === 'swallow' || id === 'tokyo') { const y = id === 'swallow' ? .0654 : .0725, x = id === 'swallow' ? -.0470 : -.0390; P.B = grasp('left', at(x - .024, y + .002, .258), [.92, -.30, .10], [.30, .40, -.86], () => 9, pinch); P.B.to = [[0, x, y + .001, .2785], [1, x - .002, y - .008, .2780], [4, x, y, .2440]]; }
  if (id === 'klik') { const sl = solidOf([[0, .049, -.040, .0128, .0165, .045, 0, .003]], S); P.L = grasp('left', at(-.0300, -.050, -.016), [.80, .10, .58], [.56, -.20, -.80], solidOf([[0, -.045, -.034, .0250, .046, .0400, .26, .014]], S), { th: [.05, .1], thumb: [.12, .05, .10, .12, .1], palm: [.002, -.0165, -.056] }); P.B = grasp('left', at(-.004, .0700, -.040), [.12, -.99, 0], [.96, .10, -.10], sl, { palm: [0, -.0135, -.080], th: [.45, 0], thMax: [1.1, .9, .8] }); P.B.to = [[0, .0215, .0480, -.0600], [1, .0215, .0465, -.0410], [2, .0215, .0465, -.0220], [4, -.0235, .0500, -.0560]]; }
  if (id === 'anvil') {
    P.C = grasp('left', at(-.0250, .0800, .072), [.80, -.60, 0], [.30, .40, -.87], solidOf([[0, .072, .055, .0262, .0145, .115, 0, .004]], S), { palm: [0, -.0145, -.074], th: [.45, 0], thMax: [1.1, .9, .8] });
    P.T = grasp('left', at(-.066, .054, .112), [.40, -.90, -.12], [.55, .10, -.80], () => 9, { fix: [[0, .55, .60, .35], [0, .55, .60, .35], [0, .6, .65, .4], [0, .65, .7, .4]], thumb: [.4, 0, .3, .3, .3] });
    P.D = grasp('left', at(-.080, -.0145, .128), [.18, -.98, 0], [.80, .10, -.58], solidOf([[-.0915, -.0205, .135, .0255, .0035, .048, 0, .002]], S), { palm: [0, -.0145, -.084], th: [.4, 0], thMax: [.8, .7, .6], start: { all: [.12, .2, .15] }, max: { all: [.7, .8, .6] } });
    P.U = grasp('left', at(-.014, .0830, .100), [.12, -.98, -.12], [.66, -.05, -.74], () => 9, { fix: [[0, .55, .60, .35], [0, .55, .60, .35], [0, .6, .65, .4], [0, .65, .7, .4]], thumb: [.4, 0, .3, .3, .3] });
    P.K = grasp('right', at(.060, .0105, .150), [-.96, 0, -.28], [-.25, .20, -.95], solidOf([[.046, .0105, .150, .0055, .0078, .013, 0, .003]], S), { palm: [-.004, -.0115, -.098], th: [.7, 0], start: { all: [.25, .3, .2] }, max: { all: [1.1, 1.2, .8] } }); P.K.to = [[0, .0530, .0110, .1710], [4, .0520, .0110, .1280]];
  }
  if (id === 'naald') P.K = grasp('right', at(.0815, .045, -.014), [-.93, -.36, 0], [-.10, .25, -.96], solidOf([[.0625, .040, -.012, .009, .0105, .0105, 0, .009]], S), { palm: [-.016, -.0120, -.100], th: [.8, 0], thMax: [1.2, .9, .8], start: { all: [.2, .3, .2] } });
  if (id === 'condor') P.K = grasp('right', at(.060, .0560, .060), [-.96, 0, -.28], [-.25, .20, -.95], solidOf([[.046, .0560, .060, .0055, .0078, .014, 0, .003]], S), { palm: [-.004, -.0115, -.098], th: [.7, 0], start: { all: [.25, .3, .2] }, max: { all: [1.1, 1.2, .8] } }); if (id === 'condor') P.K.to = [[0, .0530, .0560, .0825], [4, .0520, .0560, .0375]];
  // a grip under the barrel: the left hand goes round it, or lies against its slope
  if (!own) { const [, , y, f] = foreOf(id, { grip: below }), front = id === 'valk' ? [[0, .046, .250, .0240, .0360, .1, 0, .006]] : id === 'anvil' ? [T.fore[0]] : T.fore; if (below === 'none' || below === 'pod') { if (id === 'valk' || id === 'anvil') P.L = grasp('left', at(.004, y - .0005, id === 'anvil' ? .335 : .245), [.22, .97, 0], [.80, 0, -.60], solidOf(front, S), { th: [.25, .1], thMax: [1, .9, .7] }); } else if (below === 'vert') P.L = grasp('left', at(-.0152, y - .046, f + .002), [.97, 0, -.24], [-.24, 0, -.97], solidOf([[0, y - .044, f, .0148, .040, .0155, 0, .013]], S), { th: [.75, 0], thMax: [.9, .8, .7] }); else P.L = grasp('left', at(.004, y - .0175, f + .004), [.22, .97, 0], [.80, 0, -.60], solidOf([...front, [0, y - .009, f, .0142, .0085, .050, .10, .005]], S), { th: [.25, .1], thMax: [1, .9, .7] }); }
  // worked out beforehand on the real shape of the weapon: palm and fingers on the surface, nothing through it (test/fit.py)
  const B = globalThis.RAWGRIP ? null : { ...HOLDS[id], ...(own ? null : HOLDS[id + '+' + below]) }; for (const k in B) if (P[k]) { const v = B[k]; P[k] = { p: new Vector3(v[0], v[1], v[2]), q: new Quaternion(v[3], v[4], v[5], v[6]).normalize(), a: v.slice(7) }; }
  if (B && B.trig) P.sq = B.trig; // the first finger with the trigger pulled
  if (B) P.Rx = { ...P.R, a: P.R.a.map((q, i) => i > 0 && i < 4 ? [.06, .16, .1][i - 1] : q) };
  return cache[ck] = P;
}
/* ---- movements ---- */
// hand: [time, grip, moves along with, offset, how far the fingers are open]; magazine: [time, x, y, z, tilt, roll] from its seat
const O = [0, 0, 0];
const MAG0 = [[0, 0, 0, 0, 0, 0], [.175, 0, 0, 0, 0, 0], [.215, 0, -.055, .006, .03, 0], [.345, -.20, -.46, .24, .75, .25], [.435, -.20, -.46, .24, .75, .25], [.555, -.022, -.150, .040, .30, .06], [.605, -.003, -.074, .010, .08, .01], [.640, 0, 0, 0, 0, 0], [.652, 0, .003, 0, 0, 0], [.668, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]];
// pulled back, held for a moment, let go: it flies forward by its own spring while the hand stays behind
const draw = (a, b, c) => r => r < a ? 0 : r < b ? at01(r, a, b) : r < c ? 1 : Math.max(0, 1 - (r - c) / .010);
// magazine out, a fresh one up to the well, pushed home, a pull to feel that it holds; then the cocking handle. on: the part the handle belongs to, z: how far it travels
const charge = (on, z) => ({
  hand: [[0, 'L', 0, O, 0], [.045, 'L', 0, [-.035, -.035, .03], .55], [.100, 'M', 'mag', [-.05, -.012, .02], .75], [.135, 'M', 'mag', O, 0], [.612, 'M', 'mag', O, 0], [.640, 'M', 'mag', [-.05, .0, .02], .7], [.708, 'B', on, [-.030, .008, -.004], .45], [.738, 'B', on, O, 0], [.8020, 'B', on, O, 0], [.8022, 'B', 'gun', [0, 0, z], 0], [.828, 'B', 'gun', [-.034, .004, z + .012], .5], [.890, 'L', 0, [-.060, -.030, .040], .6], [.965, 'L', 0, O, 0], [1, 'L', 0, O, 0]],
  mag: [[0, 0, 0, 0, 0, 0], [.152, 0, 0, 0, 0, 0], [.190, 0, -.055, .006, .03, 0], [.305, -.20, -.46, .24, .75, .25], [.385, -.20, -.46, .24, .75, .25], [.495, -.022, -.150, .040, .30, .06], [.542, -.003, -.074, .010, .08, .01], [.572, 0, 0, 0, 0, 0], [.582, 0, .003, 0, 0, 0], [.592, 0, 0, 0, 0, 0], [.602, 0, -.002, 0, 0, 0], [.612, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]],
  bolt: draw(.742, .790, .802), keep: .802, hit: [[.565, .06, 1], [.745, .055, -.5], [.804, .055, .9]], pull: [.148, .06],
  sound: [[.150, 'magout'], [.265, 'cloth'], [.420, 'cloth'], [.562, 'magin'], [.594, 'tap'], [.742, 'bolt']],
});
const at01 = (r, a, b) => { const x = Math.max(0, Math.min(1, (r - a) / (b - a))); return x * x * (3 - 2 * x); };
export const MOVES = {
  get tokyo() { return MOVES.swallow; },
  wesp: charge('chg', .042 * 1.12), kestrel: charge('chg', .042 * 1.12), valk: charge('bolt', .05), swallow: charge('bolt', .05),
  condor: { hand: [[0, 'L', 0, O, 0], [.06, 'L', 0, [-.03, -.05, .02], .5], [.115, 'M', 'mag', [-.02, -.05, .02], .7], [.155, 'M', 'mag', O, 0], [.655, 'M', 'mag', O, 0], [.70, 'M', 'mag', [-.03, -.05, .0], .7], [.80, 'L', 0, O, 0], [1, 'L', 0, O, 0]],
    right: [[0, 'R', 0, O, 0], [.735, 'R', 0, O, 0], [.795, 'K', 'bolt', [.02, 0, .012], .5], [.812, 'K', 'bolt', O, 0], [.872, 'K', 'bolt', O, 0], [.892, 'K', 'bolt', [.02, 0, .012], .5], [1, 'R', 0, O, 0]],
    mag: MAG0, bolt: r => r < .815 ? 0 : r < .864 ? (r - .815) / .049 : Math.max(0, 1 - (r - .876) / .012), turn: [.715, .790, .885, .965, .80], hit: [[.633, .08, 1.3], [.884, .06, .9]], pull: [.170, .08] },
  naald: { hand: [[0, 'L', 0, O, 0], [.06, 'L', 0, [-.03, -.05, .02], .5], [.115, 'M', 'mag', [-.02, -.05, .02], .7], [.155, 'M', 'mag', O, 0], [.655, 'M', 'mag', O, 0], [.70, 'M', 'mag', [-.03, -.05, .0], .7], [.80, 'L', 0, O, 0], [1, 'L', 0, O, 0]],
    right: [[0, 'R', 0, O, 0], [.725, 'R', 0, O, 0], [.785, 'K', 'bolt', [.012, .0, .012], .5], [.80, 'K', 'bolt', O, 0], [.935, 'K', 'bolt', O, 0], [.95, 'K', 'bolt', [.012, -.005, .012], .5], [1, 'R', 0, O, 0]],
    mag: MAG0, bolt: r => knob((r - .80) / .135), hit: [[.633, .06, 1], [.855, .04, .5]], pull: [.170, .06] },
  klik: { hand: [[0, 'L', 0, O, 0], [.06, 'L', 0, [-.05, -.03, .02], .5], [.115, 'M', 'mag', [-.02, -.05, .02], .7], [.150, 'M', 'mag', O, 0], [.625, 'M', 'mag', O, 0], [.655, 'M', 'mag', [-.03, -.045, .02], .6], [.728, 'B', 'bolt', [-.012, .034, .0], .5], [.760, 'B', 'bolt', O, 0], [.8180, 'B', 'bolt', O, 0], [.8182, 'B', 'gun', [0, 0, .034], 0], [.842, 'B', 'gun', [-.020, .030, .050], .5], [.905, 'L', 0, [-.055, .010, .030], .6], [.97, 'L', 0, O, 0], [1, 'L', 0, O, 0]],
    mag: [[0, 0, 0, 0, 0, 0], [.165, 0, 0, 0, 0, 0], [.205, 0, -.085, .030, 0, 0], [.31, -.16, -.42, .22, .4, .2], [.39, -.16, -.42, .22, .4, .2], [.51, -.012, -.150, .052, .08, .03], [.555, 0, -.095, .034, 0, 0], [.592, 0, 0, 0, 0, 0], [.602, 0, .003, 0, 0, 0], [.614, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]],
    bolt: draw(.766, .806, .818), keep: .818, hit: [[.585, .07, 1.1], [.768, .05, -.4], [.820, .05, .8]], pull: [.160, .06], sound: [[.162, 'magout'], [.27, 'cloth'], [.43, 'cloth'], [.582, 'magin'], [.602, 'tap'], [.764, 'bolt']] },
  // the same order as on the tripod: cover up, empty can off, full can on, lid open, belt across, cover down, lid down, cock twice
  anvil: { hand: [[0, 'L', 0, O, 0], [.045, 'C', 'cover', [-.05, .05, 0], .6], [.072, 'C', 'cover', O, 0], [.090, 'C', 'cover', O, 0], [.108, 'C', 'gun', [-.07, .06, -.01], .6], [.160, 'D', 'lid', [-.02, .03, 0], .4], [.185, 'M', 'mag', [-.05, -.03, .02], .6], [.205, 'M', 'mag', O, 0], [.415, 'M', 'mag', O, 0], [.430, 'D', 'lid', [-.03, .03, 0], .5], [.440, 'D', 'lid', O, .1], [.486, 'D', 'lid', O, .1], [.506, 'T', 'belt', [-.03, .015, 0], .6], [.518, 'T', 'belt', O, 0], [.545, 'T', 'belt', [-.012, .012, 0], 0], [.628, 'U', 'gun', [0, .012, 0], .1], [.664, 'U', 'gun', O, 0], [.674, 'U', 'gun', O, 0], [.712, 'C', 'gun', [-.05, .09, -.01], .5], [.738, 'C', 'cover', O, 0], [.756, 'C', 'cover', O, 0], [.778, 'D', 'lid', [-.01, .03, 0], .3], [.788, 'D', 'lid', O, 0], [.826, 'D', 'lid', O, 0], [.885, 'L', 0, O, 0], [1, 'L', 0, O, 0]],
    right: [[0, 'R', 0, O, 0], [.820, 'R', 0, O, 0], [.846, 'K', 'bolt', [.02, 0, .01], .5], [.856, 'K', 'bolt', O, 0], [.940, 'K', 'bolt', O, 0], [.952, 'K', 'bolt', [.02, 0, .01], .5], [1, 'R', 0, O, 0]],
    mag: [[0, 0, 0, 0, 0, 0], [.208, 0, 0, 0, 0, 0], [.228, -.012, -.040, 0, 0, .06], [.280, -.26, -.50, .20, .3, .35], [.296, -.26, -.50, .20, .3, .35], [.372, -.045, -.120, .030, .1, .10], [.396, -.010, -.034, .004, 0, .03], [.410, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]],
    bolt: r => { const p = (a, b, c, d) => r < a ? 0 : r < b ? (r - a) / (b - a) : Math.max(0, 1 - (r - c) / (d - c)); return r < .895 ? p(.858, .876, .880, .890) : p(.900, .918, .924, .934); }, open: [.074, .130, .712, .752], hit: [[.404, .04, 1], [.748, .04, 1], [.820, .03, .4], [.884, .03, .5], [.930, .03, .6]], pull: [.208, .04],
    lid: r => r < .150 ? .24 : r < .415 ? .24 * (1 - at01(r, .150, .172)) : r < .7 ? 1.95 * at01(r, .440, .484) + .06 * Math.sin(Math.max(0, Math.min(1, (r - .484) / .04)) * Math.PI) : .24 + 1.71 * (1 - at01(r, .790, .822)), full: .288, reach: r => r < .518 ? 0 : at01(r, .518, .628) * .93 + at01(r, .640, .664) * .07,
    sound: [[.014, 'cloth'], [.072, 'cover'], [.150, 'cover'], [.204, 'magout'], [.235, 'cloth'], [.320, 'cloth'], [.402, 'magin'], [.440, 'cover'], [.518, 'belt'], [.572, 'belt'], [.644, 'magin'], [.746, 'cover'], [.752, 'tap'], [.820, 'cover'], [.858, 'bolt'], [.900, 'bolt']] },
};
// turning, pulling, pushing and turning back a bolt knob: how far back it is and how far it is lifted
export function knob(t) { if (t <= 0 || t >= 1) return 0; return t < .2 ? 0 : t < .45 ? (t - .2) / .25 : t < .55 ? 1 : t < .8 ? 1 - (t - .55) / .25 : 0; }
export function lift(t) { if (t <= 0 || t >= 1) return 0; return t < .2 ? t / .2 : t < .8 ? 1 : 1 - (t - .8) / .2; }

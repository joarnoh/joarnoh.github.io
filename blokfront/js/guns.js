// Wapenmodellen: afgeronde profielen met fysieke materialen. Oorsprong = bovenkant greep, f = naar voren.
import * as THREE from '../lib/three.module.min.js';
import { material, canvasTex } from './geom.js';
import { Solid, skin, smin, cap } from './solid.js';
import { GUNSKINS } from './config.js';
import { rgb } from './geom.js';

const KINDS = ['coat', 'poly', 'steel', 'dark', 'lens'], K = '#121315', K2 = '#1c1e21', ST = '#8d9195';
const BORE = .045;
const FURN = { wesp: '#2b2d30', kestrel: '#57483d', donder: '#4c2c18', naald: '#444536', klik: '#1d1f21' }; // kleur van greep en kolf bij de gewone skin

/* ---- onderdelen die meerdere wapens delen ---- */
function receiver(s, a) {
  // bovenhuis
  s.side([[-.047, .021], [.156, .021], [.156, .07, .004], [.146, .075, .003], [-.047, .075, .004]], .036, 'coat', a, { bevel: .005 });
  s.side([[-.05, .028, .004], [-.02, .028, .004], [-.02, .072, .003], [-.05, .072, .003]], .041, 'coat', a, { bevel: .003 });
  // onderhuis met magazijnschacht
  s.side([[-.05, .024, .002], [-.052, .004, .006], [-.03, -.012, .005], [.08, -.013, .003], [.084, -.052, .004], [.09, -.058, .002], [.152, -.052, .003], [.157, .024, .003]], .031, 'coat', a, { bevel: .003 });
  s.side([[.084, -.056, .002], [.153, -.05, .002], [.154, -.041, .002], [.085, -.047, .002]], .036, 'coat', a, { bevel: .002 });
  for (const x of [-.0162, .0162]) { for (let i = 0; i < 3; i++) s.side([[.098 + i * .017, -.036, .003], [.109 + i * .017, -.035, .003], [.109 + i * .017, .004, .003], [.098 + i * .017, .004, .003]], .002, 'coat', a, { x, bevel: .0008 }); }
  // trekkerbeugel, trekker
  s.side([[.014, -.01], [.09, -.01], [.09, -.046, .006], [.034, -.046, .012], [.014, -.02, .006]], .012, 'coat', a, { bevel: .002, holes: [[[.022, -.013, .003], [.083, -.013, .003], [.083, -.041, .005], [.037, -.041, .01], [.022, -.022, .006]]] });
  s.side([[.046, -.008], [.056, -.008], [.054, -.022, .006], [.06, -.036, .003], [.056, -.038, .002], [.047, -.024, .008]], .007, 'dark', K);
  // uitwerpopening, hulpknop, stofklep
  s.side([[.022, .036, .003], [.092, .036, .003], [.092, .062, .003], [.022, .062, .003]], .002, 'dark', '#060607', { x: .0178, bevel: .0005 });
  s.side([[.02, .029, .002], [.094, .029, .002], [.094, .035, .002], [.02, .035, .002]], .005, 'coat', a, { x: .0185 });
  s.turn([[0, 0], [0, .009], [.03, .009], [.034, .0075], [.034, 0]], 'coat', a, { x: .018, y: .052, f: -.03, wear: .15 }); s.turn([[0, .0085], [.006, .0085], [.006, 0]], 'steel', ST, { x: .018, y: .052, f: -.037 });
  s.side([[.004, .046], [.018, .04], [.018, .068], [.004, .06]], .006, 'coat', a, { x: .019 });
  // pennen, veiligheid, magazijnknop
  for (const [f, y] of [[-.036, .008], [.143, .009], [.034, .004], [.058, .004]]) { s.pin(f, y, f > .02 && f < .1 ? .0026 : .0042, -.0172, .0172, 'steel', '#5b5e62'); }
  s.pin(.006, .006, .0055, -.0185, .0185, 'dark', K2); s.side([[-.004, .008, .002], [.01, .004, .002], [.022, .01, .002], [.01, .013, .003]], .004, 'dark', K2, { x: -.0185 });
  s.pin(.098, .012, .006, .012, .0185, 'dark', K2); s.side([[.088, .004, .003], [.108, .004, .003], [.108, .02, .003], [.088, .02, .003]], .003, 'coat', a, { x: .0165 });
  s.side([[.066, .016, .003], [.09, .02, .003], [.09, .006, .003], [.082, .006, .003], [.078, .012, .002]], .004, 'dark', K2, { x: -.017 });
  // spanhendel
  s.side([[-.062, .068, .003], [.0, .068], [.0, .075], [-.062, .076, .003]], .016, 'dark', K2); s.box(0, .072, -.058, .048, .007, .011, 'dark', K2); s.box(-.021, .072, -.05, .008, .007, .022, 'dark', K2);
  s.rail(-.045, .155, 0, .0745, [0, 1], 'coat', a);
  s.turn([[-.012, 0], [-.012, .019], [0, .019], [0, 0]], 'steel', '#55585c', { y: BORE - .006, f: -.048, seg: 16 });
}
function grip(s, c, groove) {
  const g = groove ? [[.022, -.012, .003], [.02, -.022, .006], [.012, -.034, .005], [.013, -.046, .007], [.003, -.056, .005], [.005, -.069, .007], [-.006, -.08, .005], [-.005, -.094, .007], [-.014, -.11, .004]] : [[.022, -.012, .003], [.018, -.03, .008], [.011, -.044, .004], [.012, -.052, .004], [-.013, -.11, .005]];
  s.side([...g, [-.056, -.103, .006], [-.05, -.085, .012], [-.034, -.045, .015], [-.033, -.022, .012], [-.046, -.006, .006]], .031, 'poly', c, { bevel: .0095, wear: .05 });
  for (const x of [-.0156, .0156]) for (let i = 0; i < 9; i++) { const y = -.036 - i * .007, f = -.006 - i * .0026; s.side([[f - .015, y - .0045], [f + .013, y], [f + .013, y + .0022], [f - .015, y - .0023]], .0012, 'poly', c, { x, bevel: .0004, wear: 0 }); }
}
function curvedMag(s, c, ribs) {
  const c0 = t => [.12 + t * t * .034, -.018 - t * .165], L = [], R = [], a = t => { const ang = t * .36; return [Math.cos(ang) * .0285, Math.sin(ang) * .0285]; };
  for (let i = 0; i <= 8; i++) { const t = i / 8, [f, y] = c0(t), [p, q] = a(t); L.push([f - p, y - q]); R.push([f + p, y + q]); }
  s.side([...L, ...R.reverse()], .0225, 'poly', c, { bevel: .003, wear: .12 });
  if (!s.lo) for (const x of [-.0117, .0117]) for (const k of ribs) { const A = [], B = []; for (let i = 2; i <= 8; i++) { const t = i / 8, [f, y] = c0(t), [p, q] = a(t); A.push([f + p * (k - .1), y + q * (k - .1)]); B.push([f + p * (k + .1), y + q * (k + .1)]); } s.side([...A, ...B.reverse()], .0024, 'poly', c, { x, bevel: .0009, wear: .2 }); }
  const [f, y] = c0(1), [p, q] = a(1); s.side([[f - p * 1.12, y - q * 1.12 + .004], [f + p * 1.12, y + q * 1.12 + .004], [f + p * 1.12 + .003, y + q * 1.12 - .009, .003], [f - p * 1.12 + .003, y - q * 1.12 - .009, .003]], .026, 'poly', c, { bevel: .002 });
}
function tube(s, a) { s.turn([[-.19, 0], [-.19, .013], [-.187, .0145], [-.05, .0145], [-.05, .0165], [-.042, .0165]], 'coat', a, { y: BORE - .006, wear: .1 }); for (let i = 0; i < 5; i++) s.pin(-.075 - i * .021, BORE - .021, .0032, -.004, .004, 'dark', K); }
function barrel(s, f0, f1, r = .0085) { s.turn([[f0, r + .003], [f0 + .05, r + .003], [f0 + .056, r], [f1, r]], 'steel', '#4b4e52', { y: BORE }); }
function holo(s, y, f) { // vizier met open venster, midden op hoogte y
  s.side([[f - .05, y - .042, .003], [f + .046, y - .042, .003], [f + .046, y - .024, .003], [f - .05, y - .024, .004]], .036, 'dark', K2, { bevel: .003 });
  s.side([[f - .05, y - .026, .003], [f + .005, y - .026], [f + .005, y - .021, .002], [f - .046, y - .021, .004]], .042, 'dark', K, { bevel: .0015 });
  const o = (w, h, r) => [[-w, y - h, r], [w, y - h, r], [w, y + h, r], [-w, y + h, r]];
  s.front([[-.0285, y - .026, .003], [.0285, y - .026, .003], [.0285, y + .016, .009], [.021, y + .026, .008], [-.021, y + .026, .008], [-.0285, y + .016, .009]], .042, f - .004, 'dark', K, { holes: [[[-.0225, y - .0195, .003], [.0225, y - .0195, .003], [.0225, y + .013, .008], [.017, y + .0205, .006], [-.017, y + .0205, .006], [-.0225, y + .013, .008]]], bevel: .002 });
  s.side([[f - .006, y - .03, .003], [f + .042, y - .03, .003], [f + .042, y + .012, .012], [f + .024, y + .02, .01], [f + .002, y + .012, .012]], .004, 'dark', K2, { x: .0295, bevel: .0014 }); s.side([[f - .006, y - .03, .003], [f + .042, y - .03, .003], [f + .042, y + .012, .012], [f + .024, y + .02, .01], [f + .002, y + .012, .012]], .004, 'dark', K2, { x: -.0295, bevel: .0014 });
  for (const q of [-.034, -.014]) { s.turn([[0, 0], [0, .0062], [.003, .0062], [.004, .005], [.004, 0]], 'dark', K, { axis: 'x', x: .018, y: y - .031, f: f + q, seg: 18, wear: .3 }); s.turn([[-.004, 0], [-.004, .005], [-.003, .0062], [0, .0062], [0, 0]], 'dark', K, { axis: 'x', x: -.018, y: y - .031, f: f + q, seg: 18, wear: .3 }); s.box(.0222, y - .031, f + q, .001, .0014, .008, 'steel', '#777'); s.box(-.0222, y - .031, f + q, .001, .0014, .008, 'steel', '#777'); }
  s.pin(f - .038, y - .037, .0045, .012, .024, 'steel', '#6c7074'); s.pin(f + .03, y - .037, .0045, .012, .024, 'steel', '#6c7074');
}
function reddot(s, y, f) { // buisvizier waar je doorheen kijkt
  s.turn([[-.046, .0205], [-.046, .0225], [-.044, .0235], [-.028, .0235], [-.026, .021], [.026, .021], [.028, .0235], [.05, .0235], [.052, .0225], [.052, .0205], [-.046, .0205]], 'dark', K2, { y, f, seg: 32, wear: .12 });
  for (let i = 0; i < 6; i++) s.turn([[-.041 + i * .0022, .0239], [-.04 + i * .0022, .0239]], 'steel', '#3c3f43', { y, f, seg: 32 });
  s.turn([[0, 0], [0, .0095], [.004, .0095], [.004, .0085], [.013, .0085], [.014, .007], [.014, 0]], 'dark', K, { axis: 'y', y: y + .019, f: f - .002, seg: 20, wear: .3 }); s.turn([[0, 0], [0, .0095], [.013, .0095], [.015, .008], [.015, 0]], 'dark', K, { axis: 'x', x: .019, y, f: f - .002, seg: 20, wear: .3 });
  s.side([[f - .02, y - .042, .002], [f + .02, y - .042, .002], [f + .014, y - .018, .003], [f - .014, y - .018, .003]], .02, 'dark', K2); s.box(0, y - .04, f, .032, .009, .04, 'dark', K); s.pin(f, y - .039, .005, .012, .025, 'steel', '#6c7074');
}
function flipSight(s, f, y, h, c = K2) { s.box(0, y + .005, f, .024, .01, .026, 'dark', c); s.side([[f - .008, y + .008, .002], [f + .009, y + .008, .002], [f + .005, y + h, .003], [f - .004, y + h, .003]], .02, 'dark', c, { holes: [[[f - .002, y + .014, .001], [f + .003, y + .014, .001], [f + .002, y + h - .008, .001], [f - .001, y + h - .008, .001]]] }); }
function boltCarrier(s) { s.side([[.024, .038, .002], [.09, .038, .002], [.09, .06, .002], [.024, .06, .002]], .003, 'steel', '#a9adb1', { x: .0176, bevel: .001 }); s.box(.0192, .049, .06, .002, .006, .04, 'steel', '#6f7377'); }

const DEF = {
  // korte karabijn met railhandbeschermer en buisvizier
  wesp(a, b) { return {
    body(s) {
      receiver(s, a); grip(s, b); tube(s, a);
      s.side([[-.118, .06, .004], [-.13, .068, .006], [-.243, .066, .004], [-.25, .06, .004], [-.252, -.058, .004], [-.238, -.066, .004], [-.226, -.034, .01], [-.158, -.012, .008], [-.15, .012, .006], [-.118, .016, .004]], .036, 'poly', b, { bevel: .006, holes: [[[-.236, .012, .004], [-.236, -.034, .004], [-.222, -.022, .006], [-.168, -.001, .004], [-.164, .012, .003]]] });
      s.side([[-.25, .064, .003], [-.258, .06, .004], [-.26, -.06, .004], [-.25, -.063, .003]], .038, 'dark', K, { bevel: .003, wear: 0 }); for (let i = 0; i < 10; i++) s.box(0, -.052 + i * .0115, -.2605, .034, .004, .002, 'dark', '#0b0b0c', { wear: 0 });
      s.side([[-.13, .012, .003], [-.18, .01, .003], [-.182, .002, .004], [-.14, .002, .004]], .012, 'dark', K2);
      const slot = []; for (let i = 0; i < 5; i++) for (const y of [.036, .058]) slot.push([[.176 + i * .036, y - .0045, .004], [.2 + i * .036, y - .0045, .004], [.2 + i * .036, y + .0045, .004], [.176 + i * .036, y + .0045, .004]]);
      s.side([[.158, .018, .003], [.36, .018, .003], [.36, .072, .003], [.158, .072, .003]], .038, 'coat', a, { bevel: .005, holes: slot });
      s.turn([[.156, .0275], [.168, .0275], [.17, .025]], 'steel', '#3c3f43', { y: BORE, seg: 28 }); s.rail(.162, .358, 0, .0715, [0, 1], 'coat', a); s.rail(.162, .358, 0, .0185, [0, -1], 'coat', a); s.rail(.168, .352, .0188, .047, [1, 0], 'coat', a, .017); s.rail(.168, .352, -.0188, .047, [-1, 0], 'coat', a, .017);
      barrel(s, .16, .45); s.side([[.372, .034, .002], [.402, .034, .002], [.402, .058, .003], [.392, .063, .002], [.389, .098, .002], [.381, .098, .002], [.376, .064, .002], [.372, .06, .002]], .02, 'coat', K2, { bevel: .003 });
      s.turn([[.45, .0085], [.45, .0108], [.456, .0108], [.458, .0098], [.492, .0098], [.494, .011], [.5, .011], [.5, .006], [.47, .006]], 'steel', '#3b3e42', { y: BORE, seg: 20 }); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; s.box(Math.cos(t) * .0096, BORE + Math.sin(t) * .0096, .475, .0022, .0022, .026, 'dark', '#050505', { wear: 0 }); }
      s.turn([[.31, 0], [.31, .0125], [.315, .0135], [.352, .0135], [.356, .015], [.378, .015], [.378, .0125], [.374, .012], [.374, 0]], 'dark', K2, { x: 0, y: -.006, seg: 24, wear: .2 }); s.turn([[0, 0], [0, .012]], 'lens', '#cfe6f5', { y: -.006, f: .3745, seg: 24 }); s.box(0, .007, .335, .018, .014, .03, 'dark', K);
      reddot(s, .125, .075);
    }, mag: s => curvedMag(s, '#3b3e42', [-.62, 0, .62]), bolt: boltCarrier, magAt: [0, -.03, -.125], muzzle: [0, BORE, -.5], sight: .125, sz: -.075, lh: [0, BORE, -.27], eject: [.03, .05, -.06], S: 1.12, glass: .0205 }; },
  // geluidgedempt geweer met bronskleurige delen en open vizier
  kestrel(a, b) { return {
    body(s) {
      receiver(s, a); grip(s, b, true); tube(s, a);
      s.side([[-.112, .02, .004], [-.108, .058, .008], [-.122, .071, .008], [-.262, .069, .006], [-.27, .06, .004], [-.274, -.05, .006], [-.262, -.062, .008], [-.25, -.05, .008], [-.2, -.014, .012], [-.15, .006, .008]], .04, 'poly', b, { bevel: .009, holes: [[[-.254, .006, .006], [-.254, -.03, .006], [-.24, -.028, .006], [-.186, .006, .004]]] });
      s.side([[-.268, .064, .004], [-.281, .058, .006], [-.285, -.046, .006], [-.27, -.054, .004]], .042, 'dark', K, { bevel: .005, wear: 0 }); s.side([[-.14, .016, .003], [-.19, .0, .003], [-.194, -.008, .004], [-.15, .002, .004]], .014, 'dark', K2); s.pin(-.235, .035, .005, -.0212, .0212, 'steel', '#55585c'); for (const x of [-.0202, .0202]) s.side([[-.25, .046, .004], [-.135, .05, .004], [-.135, .054, .003], [-.25, .054, .003]], .0016, 'poly', b, { x, bevel: .0006, wear: .3 });
      const slot = []; for (let i = 0; i < 7; i++) slot.push([[.176 + i * .031, .0595, .003], [.196 + i * .031, .0595, .003], [.199 + i * .031, .0665, .003], [.179 + i * .031, .0665, .003]]);
      s.side([[.158, .016, .004], [.392, .018, .004], [.392, .072, .004], [.158, .073, .004]], .04, 'coat', a, { bevel: .007, holes: slot });
      s.turn([[.156, .0285], [.17, .0285], [.172, .026]], 'steel', '#36393d', { y: BORE, seg: 28 }); s.rail(.16, .39, 0, .0725, [0, 1], 'coat', a); s.rail(.2, .39, 0, .0165, [0, -1], 'coat', a);
      for (const x of [-.0215, .0215]) for (let i = 0; i < 4; i++) { const f = .212 + i * .033; s.side([[f, .03, .003], [f + .031, .03, .003], [f + .031, .053, .003], [f, .053, .003]], .0065, 'poly', b, { x, bevel: .002, wear: .14 }); s.side([[f + .005, .0355, .002], [f + .026, .0355, .002], [f + .026, .038, .002], [f + .005, .038, .002]], .0015, 'poly', b, { x: x * 1.16, bevel: .0005 }); s.side([[f + .005, .045, .002], [f + .026, .045, .002], [f + .026, .0475, .002], [f + .005, .0475, .002]], .0015, 'poly', b, { x: x * 1.16, bevel: .0005 }); }
      for (const f of [.17, .2, .362, .38]) for (const x of [-.02, .02]) s.pin(f, .042, .0034, x - .0014, x + .0014, 'steel', '#5b5e62');
      // schuine voorgreep
      s.side([[.385, .011, .003], [.262, .011, .003], [.262, .004, .003], [.278, -.004, .004], [.288, -.034, .005], [.3, -.036, .005], [.318, -.018, .008], [.385, .002, .004]], .024, 'poly', b, { bevel: .005, holes: [[[.3, .002, .003], [.302, -.018, .004], [.318, -.008, .004], [.342, .002, .003]]] });
      flipSight(s, .372, .081, .036); flipSight(s, -.028, .081, .016);
      s.turn([[.39, .013], [.41, .013], [.412, .017], [.424, .017], [.426, .0205], [.43, .0215], [.446, .0215], [.448, .0205], [.45, .0215], [.52, .0215], [.522, .0205], [.524, .0215], [.575, .0215], [.577, .0205], [.579, .0215], [.622, .0215], [.627, .0195], [.627, .0075], [.6, .006]], 'coat', a, { y: BORE, seg: 36, wear: .08 }); for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283; s.box(Math.cos(t) * .0215, BORE + Math.sin(t) * .0215, .485, .0018, .0018, .034, 'dark', '#070708', { wear: 0 }); }
      holo(s, .1225, .07);
    }, mag: s => curvedMag(s, '#26282b', [-.5, .1, .6]), bolt: boltCarrier, magAt: [0, -.03, -.125], muzzle: [0, BORE, -.63], sight: .1225, sz: -.07, lh: [0, .036, -.235], eject: [.03, .05, -.06], S: 1.12, glass: .021 }; },
  donder(a, b) { return {
    body(s) {
      s.side([[-.06, .062, .012], [-.075, .035, .01], [-.05, .002, .008], [.0, -.008, .004], [.15, -.006, .004], [.156, .014, .004], [.156, .064, .004], [.1, .07, .006], [-.03, .07, .01]], .038, 'coat', a, { bevel: .007 });
      s.side([[.018, -.004], [.092, -.004], [.09, -.036, .01], [.03, -.036, .012]], .011, 'coat', a, { bevel: .002, holes: [[[.026, -.008, .003], [.084, -.008, .003], [.083, -.031, .008], [.034, -.031, .01]]] }); s.side([[.046, -.004], [.056, -.004], [.055, -.018, .006], [.06, -.028, .003], [.055, -.029, .002], [.047, -.018, .006]], .007, 'steel', '#777a7e');
      s.side([[-.045, .054, .01], [-.09, .046, .02], [-.13, .04, .02], [-.285, .034, .006], [-.292, -.07, .006], [-.27, -.076, .01], [-.13, -.03, .03], [-.105, -.05, .012], [-.128, -.088, .008], [-.096, -.1, .012], [-.05, -.045, .02], [-.012, -.012, .008], [-.03, .0, .004]], .037, 'poly', b, { bevel: .0125, wear: .03 }); s.side([[-.287, .036, .003], [-.302, .032, .005], [-.31, -.07, .006], [-.293, -.075, .004]], .038, 'dark', K, { bevel: .006, wear: 0 });
      s.turn([[.15, .0135], [.62, .0118], [.626, .0125], [.63, .0118], [.63, .0098], [.56, .0095]], 'steel', '#43464a', { y: .052, seg: 28 }); s.turn([[.15, .0125], [.55, .0125], [.552, .014], [.572, .014], [.576, .011], [.576, 0]], 'steel', '#4b4e52', { y: .021, seg: 24 }); s.side([[.535, .008, .004], [.555, .008, .004], [.555, .064, .006], [.535, .064, .006]], .02, 'coat', a, { bevel: .003 });
      for (let i = 0; i < 9; i++) s.box(0, .0695, .2 + i * .048, .005, .009, .004, 'steel', '#43464a'); s.box(0, .075, .4, .008, .0028, .45, 'steel', '#383b3f'); s.turn([[0, 0], [0, .003], [.005, .0025], [.005, 0]], 'steel', '#d8b45a', { axis: 'y', y: .0765, f: .618, seg: 12 });
      s.side([[.03, .028, .004], [.1, .028, .004], [.1, .054, .004], [.03, .054, .004]], .002, 'dark', '#060607', { x: .0188, bevel: .0005 }); s.box(.019, .041, .066, .002, .02, .06, 'steel', '#9da1a5'); for (const [f, y] of [[-.03, .012], [.11, .006], [.13, .03]]) s.pin(f, y, .0034, -.0196, .0196, 'steel', '#6a6d71');
      s.rail(-.02, .15, 0, .0695, [0, 1], 'coat', a); holo(s, .119, .06);
      s.box(-.0215, .03, .07, .005, .03, .13, 'dark', K2); for (let i = 0; i < 5; i++) { s.turn([[-.028, 0], [-.028, .0085], [.018, .0085], [.018, 0]], 'poly', '#a3271a', { axis: 'y', x: -.0315, y: .032, f: .022 + i * .024, seg: 14 }); s.turn([[-.03, 0], [-.03, .0092], [-.018, .0092], [-.018, 0]], 'steel', '#d2a23f', { axis: 'y', x: -.0315, y: .031, f: .022 + i * .024, seg: 14 }); }
    }, mag: s => { s.turn([[-.024, 0], [-.024, .0085], [.022, .0085], [.022, 0]], 'poly', '#a3271a', { y: .002, f: .07, seg: 14 }); s.turn([[-.03, 0], [-.03, .0092], [-.018, .0092], [-.018, 0]], 'steel', '#d2a23f', { y: .002, f: .07, seg: 14 }); },
    bolt: s => { const p = [[.27, .0145], [.274, .021]]; for (let i = 0; i < 9; i++) p.push([.282 + i * .015, .0235], [.288 + i * .015, .0235], [.29 + i * .015, .0212], [.295 + i * .015, .0212]); p.push([.424, .021], [.428, .0145]); s.turn(p, 'poly', b, { y: .022, seg: 28, wear: .04 }); },
    magAt: [0, 0, -.07], muzzle: [0, .052, -.63], sight: .119, sz: -.06, lh: [0, .024, -.345], eject: [.03, .04, -.065], pump: true, S: 1.08, glass: .021 }; },
  naald(a, b) { return {
    body(s) {
      s.side([[-.29, .046, .008], [-.3, -.06, .008], [-.275, -.068, .012], [-.2, -.04, .03], [-.13, -.03, .02], [-.118, -.06, .02], [-.1, -.108, .01], [-.058, -.112, .012], [-.03, -.05, .02], [-.004, -.026, .01], [.1, -.03, .008], [.2, -.022, .01], [.4, -.004, .012], [.404, .026, .008], [.15, .03, .004], [-.05, .032, .006], [-.09, .02, .02], [-.13, .036, .02]], .042, 'poly', b, { bevel: .0125, wear: .04, holes: [[[-.075, .004, .014], [-.115, .004, .014], [-.118, -.016, .012], [-.088, -.03, .012], [-.068, -.022, .012]]] });
      s.side([[-.14, .044, .008], [-.262, .052, .008], [-.262, .074, .012], [-.15, .068, .012]], .034, 'poly', b, { bevel: .011, wear: .03 }); for (const f of [-.17, -.24]) s.turn([[.03, .005], [.056, .005]], 'steel', '#7b7f83', { axis: 'y', f, seg: 12 }); s.side([[-.295, .046, .004], [-.316, .042, .006], [-.324, -.058, .008], [-.3, -.066, .004]], .044, 'dark', K, { bevel: .007, wear: 0 });
      s.turn([[-.06, 0], [-.06, .015], [-.05, .019], [.17, .019], [.176, .0165], [.24, .0155], [.3, .0128], [.74, .0112]], 'coat', a, { y: BORE, seg: 32, wear: .06 }); if (!s.lo) for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + .5; s.box(Math.cos(t) * .0118, BORE + Math.sin(t) * .0118, .5, .003, .003, .34, 'dark', '#0a0a0b', { wear: 0 }); }
      s.turn([[.735, .0115], [.737, .0165], [.752, .0175], [.754, .014], [.763, .014], [.765, .0175], [.778, .0175], [.78, .014], [.789, .014], [.791, .0175], [.806, .0165], [.808, .013], [.808, .007], [.76, .0065]], 'steel', '#3f4246', { y: BORE, seg: 24 });
      s.side([[.02, .04, .004], [.095, .04, .004], [.095, .058, .004], [.02, .058, .004]], .003, 'dark', '#060607', { x: .0178, bevel: .0008 }); s.side([[.02, -.028], [.092, -.028], [.09, -.056, .01], [.034, -.056, .014]], .012, 'coat', a, { bevel: .002, holes: [[[.028, -.031, .003], [.085, -.031, .003], [.083, -.051, .008], [.038, -.051, .012]]] }); s.side([[.05, -.026], [.06, -.026], [.057, -.04, .006], [.062, -.049, .003], [.057, -.05, .002], [.05, -.038, .006]], .007, 'steel', '#8b8f93');
      s.rail(-.04, .16, 0, .062, [0, 1], 'coat', a);
      // richtkijker
      const y = .112; s.turn([[-.095, .017], [-.095, .0205], [-.092, .0215], [-.058, .0215], [-.054, .019], [-.04, .0155], [.02, .0155], [.022, .018], [.055, .018], [.057, .0155], [.12, .0155], [.15, .0245], [.156, .026], [.205, .026], [.21, .025], [.21, .022], [.2, .022]], 'dark', K2, { y, f: .03, seg: 36, wear: .07 }); s.turn([[0, 0], [0, .0222]], 'lens', '#33558a', { y, f: .231, seg: 30 }); s.turn([[0, .0172], [0, 0]], 'lens', '#101a28', { y, f: -.06, seg: 30 });
      for (const o of [{ axis: 'y', y: y + .012 }, { axis: 'x', x: .012, y }]) s.turn([[0, 0], [0, .0125], [.009, .0125], [.01, .0115], [.02, .0115], [.022, .01], [.022, 0]], 'dark', K, { ...o, f: .068, seg: 26, wear: .3 }); for (const f of [.012, .125]) { s.turn([[-.008, .0155], [-.008, .02], [.008, .02], [.008, .0155]], 'coat', a, { y, f, seg: 24, wear: .12 }); s.box(0, .083, f, .026, .028, .016, 'coat', a); s.pin(f, .078, .004, .01, .0175, 'steel', '#8b8f93'); }
      for (const x of [-.021, .021]) { s.turn([[.27, 0], [.27, .0055], [.39, .0055], [.392, .0085], [.41, .0085], [.41, 0]], 'steel', '#3f4246', { x, y: .0, seg: 14 }); } s.box(0, .004, .392, .046, .016, .022, 'coat', a);
    }, mag: s => { s.side([[.105, -.02], [.18, -.018], [.184, -.082, .005], [.11, -.088, .005]], .026, 'coat', a, { bevel: .003 }); s.side([[.106, -.08, .003], [.186, -.075, .003], [.186, -.087, .003], [.106, -.093, .003]], .03, 'dark', K2, { bevel: .002 }); },
    bolt: s => { s.turn([[-.06, 0], [-.06, .011], [-.05, .0125], [.0, .0125], [.0, 0]], 'steel', '#a4a8ac', { y: BORE, f: -.03, seg: 20 }); s.turn([[0, 0], [0, .0048], [.034, .0042], [.038, .006], [.046, .0105], [.054, .0105], [.06, .006], [.06, 0]], 'steel', '#8b8f93', { axis: 'x', x: .012, y: .04, f: -.012, seg: 18 }); },
    magAt: [0, -.03, -.145], muzzle: [0, BORE, -.81], sight: .112, lh: [0, .02, -.3], eject: [.03, .05, -.05], S: 1.05, grip: [-.012, -.03] }; },
  // pistool met polymeer frame
  klik(a, b) { return {
    body(s) {
      s.side([[-.07, .033, .005], [-.066, .024, .004], [-.05, .016, .012], [-.053, -.008, .02], [-.064, -.05, .02], [-.08, -.088, .008], [-.076, -.096, .004], [-.032, -.106, .004], [-.024, -.098, .006], [-.014, -.05, .02], [-.001, -.012, .008], [.0, -.014, .003], [.008, -.034, .012], [.022, -.037, .008], [.052, -.036, .007], [.057, -.004, .006], [.066, .008, .006], [.128, .013, .004], [.131, .033, .003]], .029, 'poly', b, { bevel: .0055, wear: .06, holes: [[[.008, .002, .005], [.049, .006, .005], [.047, -.03, .007], [.018, -.031, .012], [.009, -.018, .008]]] });
      s.side([[.018, .006], [.03, .008], [.029, -.006, .006], [.034, -.02, .004], [.029, -.023, .003], [.019, -.008, .008]], .008, 'dark', K); s.side([[.025, .004], [.029, .004], [.033, -.017, .003], [.03, -.018, .002], [.025, -.006, .004]], .0035, 'dark', '#2c2e31');
      // ruwe greepvlakken
      for (const x of [-.0147, .0147]) { s.side([[-.018, .002, .008], [-.047, .006, .008], [-.053, -.03, .01], [-.071, -.082, .006], [-.034, -.09, .006], [-.022, -.045, .012]], .0016, 'dark', '#26282b', { x, bevel: .0007, wear: 0 }); if (!s.lo) for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const y = -.004 - i * .0066, f = -.0245 - i * .0024 - j * .0056 + (i > 7 ? 0 : .001); s.box(x + Math.sign(x) * .0009, y, f, .0011, .003, .0032, 'dark', '#1b1d1f', { bevel: .0004, wear: 0 }); } }
      for (let i = 0; i < 8; i++) s.box(0, -.03 - i * .0065, -.0175 - i * .0014 + .001, .017, .0025, .004, 'poly', b, { wear: 0 });
      s.pin(.046, .015, .0024, -.0152, .0152, 'steel', '#8b8f93'); s.pin(.012, .016, .002, -.015, .015, 'steel', '#6b6f73'); s.side([[.03, .022, .002], [.05, .022, .002], [.05, .028, .002], [.03, .028, .002]], .003, 'steel', '#4a4d51', { x: -.0152 }); s.side([[-.028, .023, .002], [.0, .023, .002], [.0, .029, .002], [-.022, .03, .002]], .003, 'steel', '#34373b', { x: -.0152 }); s.pin(-.005, -.008, .0045, -.0165, -.012, 'dark', K);
      for (const f of [.08, .092, .104, .116]) s.box(0, .0125, f, .021, .003, .005, 'poly', b);
      s.turn([[.04, .0085], [.136, .0085], [.1375, .0075], [.1375, .0048], [.11, .0046]], 'steel', '#7f8387', { y: .052, seg: 26 }); s.rod(.12, .1365, .0045, 'steel', '#94989c', { y: .0385, seg: 16 }); s.box(0, .053, .035, .018, .02, .045, 'steel', '#7f8387');
    }, mag: s => { s.side([[-.021, .0], [-.05, .004], [-.079, -.09], [-.034, -.1]], .02, 'steel', '#5e6266', { bevel: .003 }); s.side([[-.083, -.09, .003], [-.028, -.102, .003], [-.026, -.11, .003], [-.082, -.099, .003]], .031, 'dark', K2, { bevel: .003 }); },
    bolt: s => {
      s.front([[-.0135, .0325], [.0135, .0325], [.0135, .062, .004], [.0095, .068, .003], [-.0095, .068, .003], [-.0135, .062, .004]], .092, .044, 'coat', a, { bevel: .0014, wear: .3, holes: [[[-.0088, .0355], [.0088, .0355], [.0088, .0605, .006], [-.0088, .0605, .006]]] });
      s.front([[-.0135, .0325], [.0135, .0325], [.0135, .062, .004], [.0095, .068, .003], [-.0095, .068, .003], [-.0135, .062, .004]], .081, -.069, 'coat', a, { bevel: .0014, wear: .3 }); s.side([[.01, .0325], [.046, .0325], [.046, .05], [.01, .05]], .027, 'coat', a, { bevel: .001 }); s.box(-.0115, .056, .028, .004, .02, .037, 'coat', a); s.box(0, .055, .028, .018, .022, .034, 'steel', '#90949a');
      if (!s.lo) for (const x of [-.0137, .0137]) for (let i = 0; i < 8; i++) s.side([[-.063 + i * .0045, .037], [-.0605 + i * .0045, .037], [-.0605 + i * .0045, .0615], [-.063 + i * .0045, .0615]], .0016, 'coat', a, { x, bevel: .0006, wear: .5 });
      s.side([[-.063, .067], [-.05, .067], [-.052, .0745, .002], [-.061, .0745, .002]], .004, 'dark', K, { x: -.0062 }); s.side([[-.063, .067], [-.05, .067], [-.052, .0745, .002], [-.061, .0745, .002]], .004, 'dark', K, { x: .0062 }); s.box(0, .069, -.0565, .016, .003, .012, 'dark', K); s.side([[.122, .067], [.132, .067], [.13, .0745, .001], [.126, .0745, .001]], .0035, 'dark', K); s.pin(-.0632, .0735, .0008, -.0075, -.0045, 'steel', '#fff'); s.turn([[0, 0], [0, .0014]], 'lens', '#ff6a3a', { y: .0725, f: .1215, seg: 10 });
    }, magAt: [0, -.06, .03], muzzle: [0, .052, -.14], sight: .0738, sz: .05, lh: [-.012, -.052, .02], eject: [.02, .06, -.03], pistol: true, S: 1.25, grip: [.012, -.012] }; },
};

/* ---- materialen ---- */
let mats, env;
function grain() { // fijne korrel met krasjes: hoogtekaart naar normaalkaart, plus ruwheidskaart
  const n = 256, H = new Float32Array(n * n); let r = 5; const q = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n * n; i++) H[i] = q() * .5; for (let k = 0; k < 90; k++) { let x = q() * n, y = q() * n; const a = q() * 6.28, l = 8 + q() * 50, d = -.6 * q(); for (let t = 0; t < l; t++) { H[((y | 0) & 255) * n + ((x | 0) & 255)] += d; x += Math.cos(a); y += Math.sin(a); } }
  const at = (x, y) => H[(y & 255) * n + (x & 255)], N = new Uint8Array(n * n * 4), R = new Uint8Array(n * n * 4), low = Array.from({ length: 5 }, () => [1 + (q() * 4 | 0), 1 + (q() * 4 | 0), q() * 6]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1), l = Math.hypot(dx, dy, 1.6); N.set([128 - dx / l * 127, 128 - dy / l * 127, 128 + 1.6 / l * 127, 255], o); let s = 0; for (const [a, b, c] of low) s += Math.sin(x / n * 6.283 * a + c) * Math.sin(y / n * 6.283 * b + c * 2); const v = 205 + s * 22 + q() * 26 - (at(x, y) < 0 ? 45 : 0); R.set([255, Math.max(90, Math.min(255, v)), 255, 255], o); }
  return [N, R].map(d => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
}
export function gunMats() {
  if (mats) return mats; const [normalMap, roughnessMap] = grain(), m = (roughness, metalness, k, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, normalMap, roughnessMap, normalScale: new THREE.Vector2(k, k), ...o });
  return mats = [m(.56, .55, .35), m(.78, .04, .75), m(.4, .95, .22), m(.72, .25, .45), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .85 })];
}
export const cloth = () => cloth.m || (cloth.m = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, normalMap: weave(), normalScale: new THREE.Vector2(.7, .7) }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, normalMap: gunMats()[1].normalMap, normalScale: new THREE.Vector2(.9, .9) })]);
function weave() { const n = 128, N = new Uint8Array(n * n * 4), h = (x, y) => { const a = x & 7, b = y & 7, o = ((x >> 3) + (y >> 3)) & 1; return o ? Math.sin(a / 8 * Math.PI) : Math.sin(b / 8 * Math.PI) * .8; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = h(x + 1, y) - h(x - 1 & 127, y), dy = h(x, y + 1) - h(x, y - 1 & 127), l = Math.hypot(dx, dy, 1.2); N.set([128 - dx / l * 127, 128 - dy / l * 127, 128 + 1.2 / l * 127, 255], (y * n + x) * 4); } const t = new THREE.DataTexture(N, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 2.4); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
export const allMats = () => [...gunMats(), ...cloth()];

// zachte studio-omgeving voor weerspiegelingen
export function environment(gl) {
  if (env) return env; const s = new THREE.Scene(), P = new THREE.PMREMGenerator(gl);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;vec3 c=y>0.?mix(vec3(.62,.72,.82),vec3(.25,.4,.65),y):mix(vec3(.34,.3,.25),vec3(.1,.09,.08),-y);gl_FragColor=vec4(c,1.);}' })));
  const lamp = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i * .96, i * .9), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(-4, 6, 3, 5, 2.4, 9); lamp(5, 3, -4, 1.4, 5, 7); lamp(0, 7, -3, 7, 1, 6); lamp(-6, 0, -3, 1, 3, 3);
  env = P.fromScene(s, .03).texture; P.dispose(); return env;
}

/* ---- opvragen ---- */
const cache = {}, scaleDef = (d, S) => { const v = a => a && a.map(q => q * S); return { ...d, muzzle: v(d.muzzle), sight: d.sight * S, sz: (d.sz || 0) * S, lh: v(d.lh), eject: v(d.eject), magAt: v(d.magAt), grip: v(d.grip || [0, 0]), glass: (d.glass || 0) * S, holo: !!d.glass }; };
function make(id, sk) { const s = GUNSKINS[sk] || GUNSKINS.staal; return DEF[id](s.a, sk === 'staal' || !GUNSKINS[sk] ? FURN[id] : s.b); }
export function gunGeo(id, sk) {
  const key = id + sk; if (cache[key]) return cache[key]; const d = make(id, sk), g = fn => { const s = new Solid(false); fn(s); return s.build(KINDS).scale(d.S, d.S, d.S); };
  return cache[key] = { body: g(d.body), mag: g(d.mag), bolt: g(d.bolt), def: scaleDef(d, d.S) };
}
const low = {};
export function worldGun(id, sk) { // lichte versie voor bots
  const key = id + sk; if (!low[key]) { const d = make(id, sk), s = new Solid(true); d.body(s); d.mag(s); d.bolt(s); low[key] = s.build(KINDS).scale(d.S, d.S, d.S); low[key].clearGroups(); }
  const m = new THREE.Mesh(low[key], material('model')); m.castShadow = true; return m;
}
// where the hands go, in weapon space
export function holdOf(id) { const d = make(id, 'staal'), S = d.S; return { x: d.lh[0] * S, y: d.lh[1] * S, z: d.lh[2] * S, my: d.magAt[1] * S, mz: d.magAt[2] * S, side: !!d.pistol, mz0: -d.muzzle[2] * S + .05 }; }
export function gunMesh(id, sk) { const G = gunGeo(id, sk), g = new THREE.Group(); for (const k of ['body', 'mag', 'bolt']) { const m = new THREE.Mesh(G[k], gunMats()); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }

/* ---- handen: vingers, duim en handpalm lopen in elkaar over ---- */
const chain = (x, y, z, P, r0, r1) => { let d = 9; for (let i = 0; i < P.length - 1; i++) { const a = r0 + (r1 - r0) * i / (P.length - 1), b = r0 + (r1 - r0) * (i + 1) / (P.length - 1); d = smin(d, cap(x, y, z, P[i], P[i + 1], a, b), .002); } return d; };
const HAND = {
  right: { fingers: [[[.031, .018, .022], [.03, .024, -.012], [.026, .022, -.04], [.021, .014, -.058]], [[.033, -.008, .014], [.033, -.013, -.018], [.012, -.017, -.04], [-.014, -.017, -.037], [-.026, -.015, -.014]], [[.033, -.03, .02], [.033, -.036, -.008], [.012, -.04, -.03], [-.013, -.04, -.027], [-.026, -.037, -.006]], [[.031, -.051, .028], [.031, -.057, .004], [.012, -.061, -.016], [-.011, -.061, -.014], [-.022, -.057, .004]]],
    thumb: [[.016, .012, .046], [-.012, .018, .04], [-.027, .02, .016], [-.027, .018, -.012]], palm: [[[.026, .008, .034], [.026, -.052, .044], .019, .017], [[.012, .008, .046], [.014, -.05, .056], .018, .019]], wrist: [[.018, -.03, .054], [.045, -.062, .112], .023, .0265], arm: [[.04, -.056, .1], [.135, -.17, .42]] },
  left: { fingers: [-.038, -.0155, .007, .028].map((z, i) => { const l = [0, .004, .002, -.005][i]; return [[-.026, -.034, z], [.002, -.045, z - .003], [.027, -.035, z - .005], [.0365, -.009, z - .005], [.031, .012 + l, z - .004]]; }),
    thumb: [[-.028, -.034, .034], [-.041, -.012, .02], [-.041, .006, -.004], [-.034, .02, -.024]], palm: [[[-.024, -.043, -.026], [-.026, -.047, .036], .017, .02], [[-.006, -.05, -.022], [-.012, -.054, .034], .014, .016]], wrist: [[-.022, -.052, .04], [-.052, -.09, .105], .022, .0265], arm: [[-.047, -.083, .093], [-.17, -.21, .42]] },
};
const hands = {};
export function hand(side, sleeve, band) {
  const key = side + sleeve + band; if (hands[key]) return hands[key]; const h = HAND[side], G = rgb('#7a6140'), G2 = rgb('#624c31'), L = rgb(sleeve), fr = [.0112, .0116, .011, .0098];
  const f = (x, y, z) => { let d = 9, k = 0; for (const p of h.fingers) { d = smin(d, chain(x, y, z, p, fr[k], fr[k] * .82), .0022); k++; } let b = 9; for (const [a, c, r, s] of h.palm) b = smin(b, cap(x, y, z, a, c, r, s), .016); b = smin(b, chain(x, y, z, h.thumb, .0145, .0105), .009); b = smin(b, cap(x, y, z, h.wrist[0], h.wrist[1], h.wrist[2], h.wrist[3]), .022); d = smin(d, b, .008); return d + (Math.sin(x * 420 + y * 260) * Math.sin(z * 380 - y * 210)) * .00035; };
  const hi = side === 'right' ? [.085, .045, .15] : [.06, .045, .145], lo = side === 'right' ? [-.05, -.1, -.08] : [-.09, -.13, -.065];
  // vingertoppen en knokkels in een donkerder leer
  const glove = skin(f, lo, hi, .0027, (p, ao) => { let t = 0; for (const q of h.fingers) { const e = q[q.length - 1]; t = Math.max(t, 1 - Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) / .019); } const c = t > .05 ? G2 : G, n = .9 + .1 * Math.sin(p[0] * 900) * Math.sin(p[2] * 700); return c.map(v => v * ao * n); });
  const [a, b] = h.arm, D = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = D.length(); D.divideScalar(len); const U = new THREE.Vector3(0, 1, 0).cross(D).normalize(), W = D.clone().cross(U), S = band ? rgb(band) : L, col = [];
  // mouw met plooien
  const p = [], n = [], u = [], c = [], ix = [], nu = 40, nv = 64, R = (t, q) => .031 + t * .022 + (t < .05 ? -.003 * (1 - t / .05) : 0) + (t > .02 ? 1 : 0) * (.0022 * Math.sin(t * 58 + Math.sin(q * 2 + t * 9) * 1.7) * (.35 + .65 * Math.sin(q + t * 6) ** 2) * (1 - t * .5) + .0014 * Math.sin(q * 3 + t * 31));
  const P = (i, j) => { const t = j / nv, q = i / nu * 6.2832, r = R(t, q), s = t * len; return new THREE.Vector3(a[0], a[1], a[2]).addScaledVector(D, s).addScaledVector(U, Math.cos(q) * r).addScaledVector(W, Math.sin(q) * r); };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = P(i, j), du = P(i + .5, j).sub(P(i - .5, j)), dv = P(i, Math.min(nv, j + .5)).sub(P(i, Math.max(0, j - .5))), m = du.cross(dv).normalize(), t = j / nv, q = i / nu * 6.2832, k = Math.max(.45, Math.min(1.12, 1 + (R(t, q) - .031 - t * .022) * 95)), z = t > .035 && t < .085 ? S : L; p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); u.push(i / nu * 2.2, t * 3.6); c.push(z[0] * k, z[1] * k, z[2] * k); if (j < nv && i < nu) { const o = j * (nu + 1) + i; ix.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); } }
  const sl = new THREE.BufferGeometry(); for (const [k, A, w] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) sl.setAttribute(k, new THREE.Float32BufferAttribute(A, w)); sl.setIndex(ix);
  return hands[key] = { glove, sleeve: sl };
}

let ret;
export function reticle() {
  if (ret) return ret;
  const t = canvasTex((g, s) => { g.clearRect(0, 0, s, s); const c = s / 2; g.strokeStyle = g.fillStyle = '#ff1f1f'; g.shadowColor = '#ff1f1f'; g.shadowBlur = 14; g.lineWidth = 9; g.beginPath(); g.arc(c, c, s * .33, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, 11, 0, 7); g.fill(); g.lineWidth = 8; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(c + x * s * .33, c + y * s * .33); g.lineTo(c + x * s * .43, c + y * s * .43); g.stroke(); } });
  return ret = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
}

// What sits on the end of the barrel, as you see it in the game. Openings are real holes in a tube with a wall thickness, so light falls through them.
// s = Solid, y = height of the barrel, f0..f1 = where it sits, r = radius, c = colour
const STEEL = '#3b3e42', SOOT = '#1c1b1a', DARK = '#070708', TAU = 6.283185;
const flat = (n, k) => (f, a, r) => { const m = ((a + TAU / n / 2) % (TAU / n)) - TAU / n / 2; return Math.min(r, r * k / Math.cos(m)); }; // flats for a wrench
const notched = (n, d, w = .5) => (f, a, r) => r - (((a / TAU * n) % 1) < w ? d : 0);
// the front: rounded rim, funnel worn black by powder, and the dark bore
export function crown(s, y, f1, r, b, c = STEEL, depth = .022) {
  s.turn([[f1 - .0035, r], [f1 - .0010, r], [f1 - .0003, r - .0004], [f1, r - .0012], [f1, b + .0016]], 'steel', c, { y, seg: 36, wear: .3 }); s.turn([[f1, b + .0016], [f1 - .0016, b + .0002], [f1 - .0050, b]], 'steel', SOOT, { y, seg: 32 }); s.turn([[f1 - .0050, b], [f1 - depth, b * .96], [f1 - depth, 0]], 'dark', DARK, { y, seg: 24 });
}
// ring that is crushed when the piece is screwed on, and a collar with flats
function collar(s, y, f0, f1, r, c) { const w = Math.min(.0022, (f1 - f0) * .22); s.turn([[f0, r * .60], [f0, r * .84], [f0 + w * .3, r * .90], [f0 + w * .7, r * .90], [f0 + w, r * .84], [f0 + w, r * .6]], 'steel', '#6b6f74', { y, seg: 30, wear: .3 }); const a = f0 + w + .0003; s.form([[a, r * .6], [a, r * .95], [a + .0006, r], [f1 - .0006, r], [f1, r * .95], [f1, r * .7]], flat(2, .86), 'steel', c, { y, seg: 48, wear: .35 }); }
export function bare(s, y, f1, r = .0085, c = STEEL) { const L = .0135; s.turn([[f1 - L - .003, r + .0004], [f1 - L - .0008, r + .0004], [f1 - L, r - .0009]], 'steel', c, { y, seg: 34, wear: .2 }); s.thread(f1 - L, f1 - .0014, r - .0006, 'steel', '#5a5e63', { y }); crown(s, y, f1, r - .0012, .0046, '#5a5e63'); }
// closed flash hider: rounded slots all round, none at the bottom
export function cage(s, y, f0, f1, r, { n = 6, c = STEEL, len = 1 } = {}) {
  if (s.lo || s.rough) return void s.turn([[f0, r * .8], [f0, r], [f1, r], [f1, r * .5]], 'steel', c, { y }); const L = f1 - f0, a = f0 + L * .26, b = a + L * .07;
  collar(s, y, f0, a, r, c); s.turn([[a, r * .95], [a + .0006, r * .84], [b - .0006, r * .84], [b, r * .95]], 'steel', c, { y, seg: 34 });
  const H = []; for (let i = 0; i < n; i++) { const t = Math.PI / 2 + (i - (n - 1) / 2) * (TAU / (n + (n > 5 ? .6 : 1))), w = Math.min(.24, .0021 / r * 1.0); H.push([[b + L * .07, t - w, .0019], [f1 - L * .11, t - w, .0019], [f1 - L * .11, t + w, .0019], [b + L * .07, t + w, .0019]]); }
  s.wrap({ f0: b, f1, r, t: r * .27, holes: H, y, bevel: .0007, wear: .32 }, 'steel', c); s.turn([[b - .001, r * .75], [b + .0025, r * .72], [b + .0025, .0058]], 'steel', SOOT, { y, seg: 26 }); s.turn([[b + .0025, .0058], [b - .012, .0045], [b - .012, 0]], 'dark', DARK, { y, seg: 22 });
  s.turn([[f1 - .0030, r + .0001], [f1 - .0027, r - .0004], [f1 - .0023, r - .0004], [f1 - .0020, r + .0001]], 'dark', '#0d0d0e', { y, seg: 34 });
}
// open flash hider: prongs with rounded roots
export function prongs(s, y, f0, f1, r, { n = 3, c = STEEL } = {}) {
  if (s.lo || s.rough) return void s.turn([[f0, r * .8], [f0, r], [f1, r], [f1, r * .5]], 'steel', c, { y }); const L = f1 - f0, a = f0 + Math.min(.013, L * .3), b = a + .0032; collar(s, y, f0, a, r, c); s.turn([[a, r * .95], [a + .0008, r * .82], [b - .0008, r * .82], [b, r * .95]], 'steel', c, { y, seg: 34 });
  const N = []; for (let i = 0; i < n; i++) N.push({ a: -Math.PI + TAU * (i + .5) / n, w: n === 3 ? .74 : .52, f: b + L * .13 }); s.wrap({ f0: b, f1, r: f => r - Math.max(0, f - f1 + .006) * .10, t: r * .34, notch: N, y, bevel: .0009, wear: .38 }, 'steel', c);
  s.turn([[b - .001, r * .7], [b + L * .06, r * .66], [b + L * .06, .0058]], 'steel', SOOT, { y, seg: 26 }); s.turn([[b + L * .06, .0058], [b - .010, .0045], [b - .010, 0]], 'dark', DARK, { y, seg: 22 });
}
// compensator: drilled holes on top, long cuts at the sides, a solid nose
export function compensator(s, y, f0, f1, r, { c = '#3f4246' } = {}) {
  if (s.lo || s.rough) return void s.turn([[f0, r * .8], [f0, r], [f1, r], [f1, r * .5]], 'steel', c, { y }); const L = f1 - f0, a = f0 + Math.min(.011, L * .24), b = a + .0022, round = (f, t, q) => [[f - q, t - q / r, q * .98], [f + q, t - q / r, q * .98], [f + q, t + q / r, q * .98], [f - q, t + q / r, q * .98]];
  collar(s, y, f0, a, r * .94, c); s.turn([[a, r * .88], [b, r * .97]], 'steel', c, { y, seg: 34 }); const H = [], q = .0021, u = b + .0052, k = f1 - .0075, m = 4; for (let i = 0; i < m; i++) for (const t of [-.52, 0, .52]) H.push(round(u + (k - u) * (i + (t ? .5 : 0)) / (m - .5), Math.PI / 2 + t, t ? q * .84 : q));
  for (const t of [.02, Math.PI - .02]) for (let i = 0; i < 2; i++) { const w = (k - u + .004) / 2, g = u - .002 + i * (w + .0012); H.push([[g, t - .24, .0016], [g + w - .0024, t - .24, .0016], [g + w - .0008, t + .24, .0016], [g + .0016, t + .24, .0016]]); }
  s.wrap({ f0: b, f1: f1 - .0032, r, t: r * .30, holes: H, y, bevel: .0005, wear: .34 }, 'steel', c); s.turn([[b, r * .7], [f1 - .004, r * .7]], 'dark', '#0c0c0d', { y, seg: 26 });
  s.turn([[f1 - .0032, r * .7], [f1 - .0032, r - .0006], [f1 - .0026, r - .0010]], 'steel', c, { y, seg: 36 }); crown(s, y, f1, r - .0010, .0062, c); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + .3, R = (r + .0062) / 2 + .0004; s.turn([[f1 + .0001, .0011], [f1 - .0010, .0010], [f1 - .0010, 0]], 'dark', DARK, { x: Math.cos(t) * R, y: y + Math.sin(t) * R, seg: 10 }); }
}
// muzzle brake: three wide windows through both sides that lean back, and small holes on top
export function brake(s, y, f0, f1, r, { c = '#44474b', n = 3, taper = .0006 } = {}) {
  if (s.lo || s.rough) return void s.turn([[f0, r * .8], [f0, r], [f1, r], [f1, r * .5]], 'steel', c, { y }); const L = f1 - f0, a = f0 + Math.min(.012, L * .20), b = a + .0025, R = f => r + taper * (f - f0) / L; collar(s, y, f0, a, r * .92, c); s.turn([[a, r * .86], [a + .0009, r * .82], [b - .0009, r * .82], [b, r * .97]], 'steel', c, { y, seg: 34 });
  const H = [], g0 = b + .0045, g1 = f1 - .0060, p = (g1 - g0) / n, sl = p * .20; for (let i = 0; i < n; i++) for (const t of [0, Math.PI]) { const u = g0 + p * i + sl * .2, v = g0 + p * (i + 1) - p * .32, o = t ? -1 : 1; H.push([[u + sl, t - .62, .0016], [v + sl, t - .62, .0016], [v - sl * .2, t, .001], [v + sl, t + .62, .0016], [u + sl, t + .62, .0016], [u - sl * .2, t, .001]]); }
  for (let i = 0; i < n; i++) for (const t of [-.24, .24]) { const f = g0 + p * (i + .42), q = .0011; H.push([[f - q, Math.PI / 2 + t - q / r, q], [f + q, Math.PI / 2 + t - q / r, q], [f + q, Math.PI / 2 + t + q / r, q], [f - q, Math.PI / 2 + t + q / r, q]]); }
  s.wrap({ f0: b, f1: f1 - .003, r: R, t: r * .26, holes: H, y, bevel: .0006, wear: .4, inner: '#111214' }, 'steel', c);
  // walls between the windows
  for (let i = 0; i <= n; i++) { const f = i ? g0 + p * i - p * .16 : b + .002; s.turn([[f - p * .10, .0066], [f - p * .10, r * .80], [f + p * .10, r * .80], [f + p * .10, .0066]], 'steel', SOOT, { y, seg: 30 }); } s.turn([[f1 - .0050, r * .7], [f1 - .0030, r + taper - .0002]], 'steel', c, { y, seg: 36 }); crown(s, y, f1, r + taper - .0002, .0070, c, .010);
  s.pin(f0 + (a - f0) * .62, y - r * .30, .0019, -r * .86, r * .86, 'steel', '#2a2c2f');
}
// suppressor: only the outside. look 0 = plain with rings, 1 = long flutes, 2 = spiral flutes
export function can(s, y, f0, f1, r, { c = '#26282b', mat = 'coat', look = 0, neck = 0 } = {}) {
  const L = f1 - f0; if (s.lo || s.rough) return void s.turn([[f0, 0], [f0, r * .7], [f0 + L * .1, r], [f1 - .003, r], [f1, r * .9], [f1, .007], [f1 - .02, .006], [f1 - .02, 0]], mat, c, { y }); if (neck) s.turn([[f0 - neck, r * .52], [f0 - neck, r * .62], [f0, r * .62]], 'steel', '#36393d', { y, seg: 32, wear: .2 });
  // lock ring with deep notches, a knurled band and a seam
  const a = f0 + .0045, b = a + .0115, k = b + .0090; s.turn([[f0, 0], [f0, r * .66], [f0 + .0010, r * .74], [a, r * .84]], 'steel', '#33363a', { y, seg: 40, wear: .3 }); s.form([[a, r * .70], [a, r * .95], [a + .0008, r * .985], [b - .0008, r * .985], [b, r * .95], [b, r * .8]], notched(12, r * .10, .34), 'steel', '#2f3236', { y, seg: 144, wear: .4 });
  s.turn([[b, r * .9], [b + .0009, r * .9]], 'dark', DARK, { y, seg: 36 }); s.knurl(b + .0009, k, r * .995, mat, c, { y, wear: .3 }); s.turn([[k, r * .9], [k + .0008, r * .9], [k + .0008, r * .96]], 'dark', DARK, { y, seg: 36 });
  const u = k + .0008, v = f1 - .0145, M = v - u, base = [[u, r * .965], [u + .0010, r]];
  if (look === 1) { // rounded grooves along the first part, then a smooth body with weld lines
    const g = u + .006, h = u + M * .40, n = 14, rows = [...base]; for (let i = 0; i <= 14; i++) rows.push([g + (h - g) * i / 14, r]); const d = .0017; s.form([...rows, [h + .003, r]], (f, t, q) => { const e = Math.min(f - g, h - f); if (e < 0) return q; const m = Math.abs(((t / TAU * n) % 1) - .5) * 2, w = .56 * Math.sqrt(Math.min(1, e / .0035)); return m < w ? q - d * Math.sqrt(1 - (m / Math.max(w, .01)) ** 2) * Math.min(1, e / .0025 + .1) : q; }, mat, c, { y, seg: 168, wear: .16 });
    const p = [[h + .003, r]]; for (const z of [.52, .68, .84]) { const f = u + M * z; p.push([f - .0011, r], [f - .0008, r + .00035], [f - .0003, r + .0001], [f, r - .0004], [f + .0003, r + .0001], [f + .0008, r + .00035], [f + .0011, r]); } p.push([v - .0008, r], [v, r - .0009]); s.turn(p, mat, c, { y, seg: 48, wear: .16 });
  } else if (look === 2) { // slow spiral
    const n = 9, m = 44, rows = [...base]; for (let i = 0; i <= m; i++) rows.push([u + .004 + (M - .008) * i / m, r]); rows.push([v - .0008, r], [v, r - .0009]); s.form(rows, (f, t, q) => { const e = Math.min(f - u - .004, v - .004 - f); if (e < 0) return q; const m = Math.abs((((t + (f - f0) * 26) / TAU * n) % 1 + 1) % 1 - .5) * 2, w = .46 * Math.sqrt(Math.min(1, e / .005)); return m < w ? q - .0015 * Math.sqrt(1 - (m / Math.max(w, .01)) ** 2) * Math.min(1, e / .003) : q; }, mat, c, { y, seg: 162, wear: .16, twist: 26, from: f0 });
  } else { const p = [...base]; for (const z of [.12, .135, .15, .46, .72, .735, .75]) { const f = u + M * z; p.push([f - .0009, r], [f - .0005, r - .0008], [f + .0005, r - .0008], [f + .0009, r]); } p.push([v - .0008, r], [v, r - .0009]); s.turn(p, mat, c, { y, seg: 48, wear: .18 }); }
  // front cap: seam, six spanner notches in the edge, a sunk face with small holes, sooty mouth
  s.turn([[v, r], [v, r * .92], [v + .0009, r * .92], [v + .0009, r]], 'dark', DARK, { y, seg: 36 }); s.form([[v + .0009, r * .93], [v + .0014, r - .0004], [f1 - .0075, r - .0004]], (f, t, q) => q, 'steel', '#2d3034', { y, seg: 48, wear: .2 }); s.form([[f1 - .0075, r - .0004], [f1 - .0020, r - .0004], [f1 - .0004, r - .0014], [f1, r - .0026], [f1, r * .70]], notched(6, r * .11, .17), 'steel', '#2d3034', { y, seg: 144, wear: .3 }); s.turn([[f1 - .0075, r - .0004], [f1 - .0075, r * .7]], 'steel', '#1b1c1e', { y, seg: 36 });
  s.turn([[f1, r * .70], [f1 - .0014, r * .66], [f1 - .0014, .0088]], 'steel', '#232528', { y, seg: 36, wear: .1 }); for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + .785; s.turn([[f1 - .0013, .0011], [f1 - .0026, .0010], [f1 - .0026, 0]], 'dark', DARK, { x: Math.cos(t) * (r * .33 + .0044), y: y + Math.sin(t) * (r * .33 + .0044), seg: 10 }); } s.turn([[f1 - .0014, .0088], [f1 - .0006, .0082], [f1 - .0024, .0064], [f1 - .0060, .0060]], 'steel', SOOT, { y, seg: 32 }); s.turn([[f1 - .0060, .0060], [f1 - .024, .0056], [f1 - .024, 0]], 'dark', DARK, { y, seg: 24 });
}
// big arrow-shaped brake: seen from above it is a row of swept wings with open air in between
export function arrow(s, y, f0, f1, { c = '#4b4e52' } = {}) {
  if (s.lo || s.rough) { s.box(0, y, (f0 + f1) / 2 + .015, .044, .030, f1 - f0 - .03, 'steel', c); return; } const a = f0 + .022, H = .034; s.turn([[f0, .0150], [f0 + .0015, .0195], [a - .002, .0195], [a, .0180], [a + .012, .0180]], 'steel', c, { y, seg: 40, wear: .3 }); for (const f of [f0 + .0060, f0 + .0150]) { s.box(0, y - .0205, f, .020, .010, .0072, 'steel', c, { bevel: .0016, wear: .4 }); s.pin(f, y - .0215, .0027, -.0112, .0112, 'steel', '#24262a'); } s.box(0, y - .0212, f0 + .0105, .0022, .012, .021, 'dark', DARK, { bevel: .0002, wear: 0 });
  // solid middle with the wings; the gaps are cut out of the outline
  const b = a + .004, e = f1 - .008, P = [[.0110, b, .002]], n = 3, p = (e - b) / n; for (let i = 0; i < n; i++) { const u = b + p * i, w = .0225 + i * .0012; P.push([.0110, u + p * .34, .0025], [w, u + p * .02, .0012], [w + .0030, u + p * .34, .0016], [.0125, u + p * .92, .0025]); } P.push([.0140, e - .001, .002], [.0140, f1 - .004, .003]); const pts = [...P, ...P.slice().reverse().map(([x, f, r]) => [-x, f, r])]; s.plan(pts, H * .74, 'steel', c, { y, bevel: .0014, wear: .4 });
  // plates that close the top and the bottom
  for (const o of [-1, 1]) { s.plan([[.0130, a + .002, .003], [.0225, b + p * .10, .004], [.0245, e - p * .52, .004], [.0150, f1 - .003, .004], [-.0150, f1 - .003, .004], [-.0245, e - p * .52, .004], [-.0225, b + p * .10, .004], [-.0130, a + .002, .003]], .0042, 'steel', c, { y: y + o * H * .43, bevel: .0013, wear: .45 }); for (let i = 0; i < n; i++) s.plan([[-.008, b + p * (i + .42), .0012], [.008, b + p * (i + .42), .0012], [.008, b + p * (i + .54), .0012], [-.008, b + p * (i + .54), .0012]], .0006, 'dark', '#0c0c0d', { y: y + o * (H * .43 + .0021), bevel: .0002, wear: 0 }); }
  s.turn([[f1 - .006, .0135], [f1 - .003, .0140]], 'steel', c, { y, seg: 36 }); crown(s, y, f1, .0138, .0078, c, .030);
}

// Road network: splines -> evenly spaced samples with height, banking, bridges, tunnels, and a fast lookup.
import { clamp, lerp, smooth, noise } from './util.js';
import { baseHeight, shore, WORLD } from './landform.js';

export const STEP = 4;
const DEF = [
  { id: 'ring', name: 'Ring Highway', type: 'hwy', closed: true, half: 11.6, cap: 46, win: 170, vs: 60, grade: .045, clear: 13, pts: [[2100, -1500], [2085, -600], [2070, 250], [2085, 1100], [2030, 1800], [1650, 2240], [900, 2330], [100, 2290], [-700, 2340], [-1500, 2270], [-2050, 1880], [-2230, 1200], [-2190, 400], [-2230, -400], [-2180, -1200], [-1900, -1880], [-1300, -2200], [-500, -2290], [300, -2230], [1100, -2280], [1750, -2070]] },
  { id: 'valley', name: 'Valley Road', type: 'road', closed: true, half: 3.95, vs: 52, win: 46, grade: .065, clear: 6.5, pts: [[-1200, -560], [-850, -760], [-420, -800], [0, -700], [420, -760], [820, -720], [1130, -470], [1240, -120], [1180, 260], [1240, 620], [1050, 960], [660, 1090], [260, 1230], [-180, 1190], [-560, 1330], [-960, 1240], [-1190, 930], [-1130, 560], [-1290, 260], [-1240, -40], [-1400, -300]] },
  { id: 'forest', name: 'Forest Road', type: 'road', half: 3.7, vs: 40, win: 34, grade: .085, clear: 5, from: 'valley', to: 'ring', pts: [[-1190, 930], [-1420, 960], [-1640, 860], [-1830, 980], [-1800, 1230], [-1560, 1290], [-1420, 1450], [-1590, 1640], [-1800, 1720], [-1720, 1930], [-1460, 1890], [-1280, 1720], [-1070, 1800], [-1090, 2020], [-1000, 2310]] },
  { id: 'pass', name: 'Storfjell Pass', type: 'road', half: 3.7, vs: 46, win: 26, grade: .09, clear: 5, from: 'valley', to: 'ring', pts: [[-420, -800], [-440, -960], [-560, -1100], [-520, -1230], [-330, -1240], [-200, -1160], [-60, -1190], [-40, -1300], [-190, -1360], [-370, -1380], [-420, -1480], [-300, -1550], [-120, -1500], [60, -1450], [160, -1520], [120, -1640], [-20, -1690], [-60, -1790], [70, -1850], [260, -1790], [430, -1690], [560, -1560], [700, -1600], [830, -1500], [760, -1370], [860, -1260], [1040, -1290], [1180, -1200], [1230, -1050], [1420, -990], [1640, -1070], [1860, -1010], [2092, -980]] },
  { id: 'east', name: 'Eastlink', type: 'road', half: 3.95, vs: 52, win: 46, grade: .06, clear: 6, from: 'valley', to: 'ring', pts: [[1235, -100], [1420, -140], [1620, -60], [1830, -110], [2074, -60]] },
  { id: 'west', name: 'Westlink', type: 'road', half: 3.95, vs: 52, win: 46, grade: .06, clear: 6, from: 'valley', to: 'ring', pts: [[-1360, -200], [-1520, -270], [-1720, -210], [-1950, -300], [-2215, -250]] },
  { id: 'fjord', name: 'Fjordvegen', type: 'road', half: 3.95, vs: 50, win: 40, grade: .07, clear: 6, from: 'ring', to: 'ring', pts: [[1040, 2325], [1070, 2480], [1000, 2640], [860, 2760], [780, 2890], [620, 2965], [420, 2960], [220, 2938], [20, 2905], [-180, 2872], [-400, 2850], [-640, 2862], [-880, 2885], [-1130, 2870], [-1390, 2850], [-1620, 2810], [-1810, 2690], [-1850, 2500], [-1780, 2330], [-1700, 2180]] },
  { id: 'coast', name: 'Kystvegen', type: 'road', half: 3.95, vs: 46, win: 34, grade: .07, clear: 7, from: 'ring', to: 'ring', pts: [[2050, 1720], [2200, 1830], [2400, 1840], [2590, 1740], [2660, 1540], [2640, 1340], [2710, 1140], [2740, 900], [2680, 660], [2700, 400], [2650, 120], [2700, -140], [2650, -420], [2730, -700], [2690, -980], [2600, -1230], [2640, -1480], [2500, -1700], [2260, -1810], [1970, -1760]] },
  { id: 'south', name: 'Fjordbrua', type: 'road', half: 3.95, vs: 60, win: 44, grade: .075, clear: 17, from: 'fjord', to: 'ring', pts: [[780, 2890], [800, 2990], [790, 3130], [770, 3290], [690, 3440], [480, 3510], [210, 3520], [-90, 3485], [-380, 3480], [-690, 3450], [-980, 3440], [-1290, 3370], [-1600, 3300], [-1900, 3290], [-2210, 3230], [-2480, 3180], [-2640, 3000], [-2620, 2780], [-2710, 2500], [-2600, 2230], [-2660, 1960], [-2540, 1700], [-2380, 1560], [-2170, 1560]] },
  { id: 'vidda', name: 'Viddavegen', type: 'road', half: 3.7, vs: 40, win: 24, grade: .095, clear: 5, from: 'ring', to: 'ring', pts: [[-2215, -330], [-2350, -410], [-2400, -240], [-2390, -40], [-2490, 60], [-2590, -40], [-2560, -230], [-2590, -420], [-2510, -590], [-2540, -780], [-2690, -850], [-2830, -760], [-2960, -900], [-2990, -1170], [-3160, -1330], [-3130, -1560], [-2950, -1720], [-3010, -1960], [-3190, -2130], [-3120, -2380], [-2900, -2480], [-2740, -2650], [-2560, -2520], [-2420, -2620], [-2470, -2800], [-2330, -2920], [-2160, -2840], [-2010, -2560], [-1830, -2610], [-1690, -2480], [-1560, -2330], [-1480, -2120]] },
];

// centripetal Catmull-Rom: no overshoot when control points are unevenly spaced
function cr2(p0, p1, p2, p3, t) { const d = (a, b) => Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]) ** .5, 1e-3), t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), u = t1 + (t2 - t1) * t, o = []; for (let k = 0; k < 2; k++) { const L = (a, b, ta, tb) => (a * (tb - u) + b * (u - ta)) / (tb - ta), A1 = L(p0[k], p1[k], 0, t1), A2 = L(p1[k], p2[k], t1, t2), A3 = L(p2[k], p3[k], t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); o.push(L(B1, B2, t1, t2)); } return o; }
function resample(P, closed) {
  const n = P.length, g = i => closed ? P[(i + n) % n] : (i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i]);
  const fine = []; for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 40; k++) { const t = k / 40; fine.push(cr2(g(i - 1), g(i), g(i + 1), g(i + 2), t)); } fine.push(closed ? fine[0] : P[n - 1]);
  let L = 0; const S = [0]; for (let i = 1; i < fine.length; i++) { L += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]); S.push(L); }
  const m = Math.round(L / STEP), out = []; let j = 0; for (let i = 0; i < m + (closed ? 0 : 1); i++) { const s = i * L / m; while (j < S.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1); out.push([lerp(fine[j][0], fine[j + 1][0], t), lerp(fine[j][1], fine[j + 1][1], t)]); }
  return { pts: out, step: L / m, len: L };
}

export class Roads {
  constructor() {
    this.list = []; this.by = {};
    for (const d of DEF) this.add(d);
    this.hash(); this.junctions(); this.rails();
  }
  add(d) {
    let P = d.pts.map(p => p.slice()); const joins = [];
    // snap connector ends onto the main road centre line
    for (const [k, i] of [['to', P.length - 1], ['from', 0]]) if (d[k]) { const q = this.nearestOn(this.by[d[k]], P[i][0], P[i][1]); const M = this.by[d[k]]; P[i] = [M.x[q], M.z[q]]; const o = P[i ? i - 1 : 1], nx = M.nx[q], nz = M.nz[q], s = Math.sign((o[0] - P[i][0]) * nx + (o[1] - P[i][1]) * nz) || 1; const ex = [P[i][0] + nx * s * (M.half + 34), P[i][1] + nz * s * (M.half + 34)]; if (i) P.splice(i, 0, ex); else P.splice(1, 0, ex); joins.push({ end: i ? 1 : 0, road: M, q, side: s }); }
    const R = resample(P, d.closed), n = R.pts.length, A = () => new Float32Array(n), r = { ...d, n, step: R.step, len: R.len, joins, x: A(), z: A(), y: A(), tx: A(), tz: A(), nx: A(), nz: A(), k: A(), bank: A(), g: A(), bridge: new Uint8Array(n), tunnel: new Uint8Array(n), railL: new Uint8Array(n), railR: new Uint8Array(n), open: new Uint8Array(n) };
    const I = i => d.closed ? (i + n) % n : clamp(i, 0, n - 1);
    for (let i = 0; i < n; i++) { r.x[i] = R.pts[i][0]; r.z[i] = R.pts[i][1]; }
    for (let i = 0; i < n; i++) { const a = I(i - 1), b = I(i + 1), l = Math.hypot(r.x[b] - r.x[a], r.z[b] - r.z[a]) || 1; r.tx[i] = (r.x[b] - r.x[a]) / l; r.tz[i] = (r.z[b] - r.z[a]) / l; r.nx[i] = r.tz[i]; r.nz[i] = -r.tx[i]; r.g[i] = baseHeight(r.x[i], r.z[i]); } // n = left of travel (+X when heading +Z)
    for (let i = 0; i < n; i++) { const a = I(i - 2), b = I(i + 2); r.k[i] = (r.tx[a] * r.tz[b] - r.tz[a] * r.tx[b]) / (4 * R.step); } // >0 bends right
    const blur = (src, w) => { const o = new Float32Array(n), m = Math.max(1, Math.round(w / R.step)); let s = 0, c = 0; for (let j = -m; j <= m; j++) { s += src[I(j)]; } c = 2 * m + 1; for (let i = 0; i < n; i++) { o[i] = s / c; s += src[I(i + m + 1)] - src[I(i - m)]; } return o; };
    let h = blur(blur(r.g, d.win), d.win * .6);
    if (d.cap) for (let i = 0; i < n; i++) if (h[i] > d.cap) h[i] = d.cap + (h[i] - d.cap) * .06;
    const wet = new Uint8Array(n); for (let i = 0; i < n; i++) { if (shore(r.x[i], r.z[i]) < 14) wet[i] = 1; }
    const fix = joins.map(j => [j.end ? n - 1 : 0, j.road.y[j.q]]), G = d.grade * R.step;
    for (let i = 0; i < n; i++) if (wet[i]) h[i] = Math.max(h[i], d.clear);
    for (let it = 0; it < 6; it++) {
      for (const [i, y] of fix) for (let q = 0; q < 6; q++) h[i ? i - q : q] = y;
      for (let i = 0; i < n; i++) if (wet[i]) h[i] = Math.max(h[i], d.clear);
      const lo = d.closed ? -n : 0; // raise-only pass keeps bridges, then clamp slopes symmetrically
      for (let i = 1; i < (d.closed ? 2 * n : n); i++) { const a = I(i - 1), b = I(i); h[b] = clamp(h[b], h[a] - G, wet[b] ? 1e9 : h[a] + G); }
      for (let i = (d.closed ? 2 * n : n) - 2; i >= 0; i--) { const a = I(i + 1), b = I(i); h[b] = clamp(h[b], h[a] - G, wet[b] ? 1e9 : h[a] + G); }
      if (it < 5) h = blur(h, 22);
    }
    h = blur(blur(h, d.vs), d.vs * .6);
    for (let i = 0; i < n; i++) if (!wet[i] && shore(r.x[i], r.z[i]) < 90) h[i] = Math.max(h[i], 5);
    for (const [i, y] of fix) { const d1 = i ? -1 : 1; for (let q = 0; q < 6; q++) h[i + d1 * q] = y; const g2 = G * .9; for (let q = 6; q < n; q++) { const j = i + d1 * q, p = h[j - d1], c = clamp(h[j], p - g2, p + g2); if (c === h[j]) break; h[j] = c; } }
    if (!d.closed) { const o = blur(h, 14); for (let i = 0; i < n; i++) h[i] = lerp(h[i], o[i], smooth(5, 10, Math.min(i, n - 1 - i))); }
    r.y = h; const kb = blur(r.k, 16);
    for (let i = 0; i < n; i++) { let b = clamp(kb[i] * (d.type === 'hwy' ? 26 : 5.5), -.065, .065); if (!d.closed) b *= smooth(2, 14, Math.min(i, n - 1 - i)); r.bank[i] = b; r.k[i] = kb[i]; }
    for (const [i] of fix) void i;
    // tunnels: long stretches deep below the natural surface
    const deep = new Uint8Array(n); for (let i = 0; i < n; i++) deep[i] = d.type === 'hwy' && r.g[i] - h[i] > 17 ? 1 : 0;
    this.runs(deep, d.closed, (a, l) => { if (l * R.step > (d.type === 'hwy' ? 70 : 60)) for (let i = 0; i < l; i++) r.tunnel[I(a + i)] = 1; });
    for (let i = 0; i < n; i++) if ((d.type === 'hwy' && h[i] - Math.max(r.g[i], -1) > 8) || wet[i]) r.bridge[i] = 1;
    this.runs(r.bridge, d.closed, (a, l) => { if (l < 6) for (let i = 0; i < l; i++) r.bridge[I(a + i)] = 0; });
    // close small gaps between bridge parts
    const inv = r.bridge.map(v => 1 - v); this.runs(inv, d.closed, (a, l) => { if (l < 7 && a > 0) for (let i = 0; i < l; i++) r.bridge[I(a + i)] = 1; });
    this.list.push(r); this.by[d.id] = r;
  }
  runs(f, closed, cb) { const n = f.length; let s = 0; if (closed) { while (s < n && f[s]) s++; if (s === n) return cb(0, n); } for (let i = 0; i < n;) { if (!f[(s + i) % n]) { i++; continue; } let l = 0; while (i + l < n && f[(s + i + l) % n]) l++; cb((s + i) % n, l); i += l; } }
  nearestOn(r, x, z) { let b = 0, bd = 1e18; for (let i = 0; i < r.n; i++) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
  hash() {
    this.cell = 24; this.hw = Math.ceil(WORLD * 2 / this.cell); const T = this.grid = new Map();
    this.list.forEach((r, ri) => { const m = r.closed ? r.n : r.n - 1, R = r.half + 6; for (let i = 0; i < m; i++) { const x0 = Math.floor((r.x[i] - R + WORLD) / this.cell), x1 = Math.floor((r.x[i] + R + WORLD) / this.cell), z0 = Math.floor((r.z[i] - R + WORLD) / this.cell), z1 = Math.floor((r.z[i] + R + WORLD) / this.cell); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = b * this.hw + a; let l = T.get(k); if (!l) T.set(k, l = []); l.push(ri, i); } } });
  }
  /** Nearest road surface around (x,z). y picks the right deck when roads stack. */
  query(x, z, y = null, out = {}) {
    out.road = null; const l = this.grid.get(Math.floor((z + WORLD) / this.cell) * this.hw + Math.floor((x + WORLD) / this.cell)); if (!l) return out;
    let best = 1e9;
    for (let q = 0; q < l.length; q += 2) {
      const r = this.list[l[q]], i = l[q + 1], j = (i + 1) % r.n, dx = r.x[j] - r.x[i], dz = r.z[j] - r.z[i], L2 = dx * dx + dz * dz, t = clamp(((x - r.x[i]) * dx + (z - r.z[i]) * dz) / L2, 0, 1);
      const px = r.x[i] + dx * t, pz = r.z[i] + dz * t, d = Math.hypot(x - px, z - pz), ry = r.y[i] + (r.y[j] - r.y[i]) * t; let e = d - this.halfAt(r, i, t); if (e > 6) continue;
      if (y !== null && Math.abs(ry - y) > 5) continue; if (r.joins.length && e < 0) e += .01; if (e < 0) e = -1 + d * .001 + (r.type === 'hwy' ? -.5 : 0) + (r.joins.length ? .2 : 0);
      if (e < best) { best = e; const nx = lerp(r.nx[i], r.nx[j], t), nz = lerp(r.nz[i], r.nz[j], t); out.road = r; out.i = i; out.t = t; out.lat = (x - px) * nx + (z - pz) * nz; out.half = this.halfAt(r, i, t); out.y = ry; out.bank = lerp(r.bank[i], r.bank[j], t); out.h = ry - clamp(out.lat, -out.half, out.half) * out.bank * -1; out.tx = r.tx[i]; out.tz = r.tz[i]; out.nx = nx; out.nz = nz; out.k = r.k[i]; }
    }
    return out;
  }
  halfAt(r, i, t = 0) { // connectors flare out where they meet the main road
    let h = r.half; for (const j of r.joins) { const s = (j.end ? r.n - 1 - i - t : i + t) * r.step - j.road.half; if (s < 16) h += 9 * (1 - clamp(s, 0, 16) / 16) ** 2; } return h;
  }
  junctions() { for (const r of this.list) for (const j of r.joins) { const M = j.road, w = Math.ceil(17 / M.step); for (let k = -w; k <= w; k++) M.open[(j.q + k + M.n) % M.n] |= (j.side > 0 ? 1 : 2); } }
  rails() {
    for (const r of this.list) for (let i = 0; i < r.n; i++) for (const [side, arr] of [[1, r.railL], [-1, r.railR]]) {
      const w = r.half + 9, gx = r.x[i] + r.nx[i] * side * w, gz = r.z[i] + r.nz[i] * side * w, drop = r.y[i] - baseHeight(gx, gz); let on = 0;
      if (r.bridge[i]) on = 2; else if (r.tunnel[i]) on = 3; else if (r.type === 'hwy') on = 1;
      else if (drop > 2.6 || (side * r.k[i] > 0 && Math.abs(r.k[i]) > 1 / 260)) on = 1; // outside of the bend or a drop
      if (r.open[i] & (side > 0 ? 1 : 2)) on = 0; if (!r.closed && r.joins.some(j => (j.end ? r.n - 1 - i : i) * r.step < j.road.half + 24)) on = 0; arr[i] = on;
    }
    // tidy: grow and drop tiny pieces
    for (const r of this.list) for (const a of [r.railL, r.railR]) { const c = a.slice(); for (let i = 0; i < r.n; i++) if (c[i] === 1) for (let k = -3; k <= 3; k++) { const j = r.closed ? (i + k + r.n) % r.n : clamp(i + k, 0, r.n - 1); if (!a[j] && !(r.open[j] & (a === r.railL ? 1 : 2)) && !r.joins.some(q => (q.end ? r.n - 1 - j : j) * r.step < q.road.half + 24)) a[j] = 1; } this.runs(a, r.closed, (s, l) => { if (l < 9) for (let i = 0; i < l; i++) if (a[(s + i) % r.n] === 1) a[(s + i) % r.n] = 0; }); }
  }
}
export const railOff = 1.0;

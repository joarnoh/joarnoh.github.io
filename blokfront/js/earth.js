// Shape of land with trenches in it. One formula gives the height everywhere: the picture, the walking, the bullets and every object on it use the same one,
// so nothing floats and nothing has a gap.
const h1 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v; };
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = v => { v = cl(v); return v * v * (3 - 2 * v); };
export const LIP = .10; // how far a wall leans back
export class Land {
  // paths: { p: [[x, z], ...], w: half the width, h0, h1: height of the floor at both ends, step: side with fire steps as [x, z] towards the enemy }
  constructor({ wide, half, top, paths, rooms, pits, craters }) {
    Object.assign(this, { wide, half, top, paths, rooms, pits, craters }); this.o = {};
    this.seg = []; for (const q of paths) { let L = 0; const l = q.p.slice(1).map((b, i) => Math.hypot(b[0] - q.p[i][0], b[1] - q.p[i][1])); q.L = l.reduce((a, b) => a + b, 0); q.p.slice(1).forEach((b, i) => { const a = q.p[i], dx = (b[0] - a[0]) / l[i], dz = (b[1] - a[1]) / l[i]; let nx = -dz, nz = dx, f = 0; if (q.step) { f = nx * q.step[0] + nz * q.step[1]; if (f < 0) { nx = -nx; nz = -nz; f = -f; } } this.seg.push({ q, x: a[0], z: a[1], dx, dz, l: l[i], at: L, nx, nz, f, x0: Math.min(a[0], b[0]) - q.w - 3, x1: Math.max(a[0], b[0]) + q.w + 3, z0: Math.min(a[1], b[1]) - q.w - 3, z1: Math.max(a[1], b[1]) + q.w + 3 }); L += l[i]; }); }
    this.trim();
  }
  // slivers of earth that are too thin to stand are dug away, so no spikes stay between two trenches
  trim() { const S = .2, W = this.wide + 1, H = this.half + 1, nx = Math.ceil(2 * W / S), nz = Math.ceil(2 * H / S), D = new Float32Array(nx * nz), o = {}, T = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = this.dig(i * S - W, j * S - H, o).d; for (let j = 2; j < nz - 2; j++) for (let i = 2; i < nx - 2; i++) { const d = D[j * nx + i]; if (d <= 0 || d >= .22) continue; let ok = false; for (let v = -2; v <= 2 && !ok; v++) for (let u = -2; u <= 2; u++) if (D[(j + v) * nx + i + u] >= .22) { ok = true; break; } if (!ok) T.push([d, i * S - W, j * S - H]); } T.sort((a, b) => b[0] - a[0]); const add = []; for (const [d, x, z] of T) { if (add.some(p => Math.hypot(p.x - x, p.z - z) < p.r - .06)) continue; add.push({ x, z, r: d + .2, h: this.dig(x, z, o).f, bare: 1 }); } this.pits = [...this.pits, ...add]; this.thin = add.length; }
  // distance to the nearest edge (below zero = inside a trench), and the floor there
  dig(x, z, o = this.o) {
    let d = 9, f = 0, inn = 99, led = 0;
    for (const s of this.seg) { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const ax = x - s.x, az = z - s.z, t = Math.max(0, Math.min(s.l, ax * s.dx + az * s.dz)), ex = ax - s.dx * t, ez = az - s.dz * t, e = Math.hypot(ex, ez) - s.q.w; if (e > d && e > 0) continue; const q = s.q; let h = q.h1 ? q.h1 * Math.max(0, s.at + t - (q.hold ?? 1.35)) / (q.L - (q.hold ?? 1.35)) : 0, k = 0; if (q.step && s.f > .5) { const w = ex * s.nx + ez * s.nz; k = w > q.w - .58 ? 2 : w > q.w - .98 ? 1 : 0; h += k === 2 ? 1.0 : k ? .5 : 0; } if (e < d) { d = e; if (e > 0) { f = h; led = k; } } if (e <= 0 && h < inn) { inn = h; led = k; } }
    for (const r of this.rooms) { const e = Math.max(Math.abs(x - r.x) - r.w / 2, Math.abs(z - r.z) - r.d / 2); if (e < d) { d = e; if (e > 0) f = 0; } if (e <= 0) { inn = 0; led = 0; } }
    for (const r of this.pits) { const e = Math.hypot(x - r.x, z - r.z) - r.r; if (e < d) { d = e; if (e > 0) f = r.h || 0; } if (e <= 0 && (r.h || 0) < inn) { inn = r.h || 0; led = 0; } }
    o.d = d; o.f = d <= 0 ? inn : f; o.led = led; return o;
  }
  // the land itself: rolling, with shell holes, spoil thrown up along the trenches and a mound over every dugout
  crown(x, z, d) {
    let y = this.top + (vn(x * .22 + 40, z * .22) - .5) * .34 + (vn(x * .9, z * .9 + 7) - .5) * .12 + .16 * sm(d / .5) * (1 - sm((d - .9) / 1.4));
    for (const c of this.craters) { const t = Math.hypot(x - c.x, z - c.z) / c.r; if (t < 1.6) y += t < 1 ? -c.h * (1 - t * t) ** 1.25 : .16 * Math.sin((t - 1) / .6 * Math.PI); }
    y = this.field(x, z, y);
    for (const r of this.rooms) { const e = Math.max(Math.abs(x - r.x) - r.w / 2, Math.abs(z - r.z) - r.d / 2, 0); if (e < 2.6) y += (this.top + .12 - y) * (1 - sm((e - 1) / 1.6)); } return y;
  }
  // in front of a fire step the ground stays low, so that you can shoot over it
  field(x, z, y) { for (const s of this.seg) { if (!s.q.step || s.f <= .5 || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const ax = x - s.x, az = z - s.z, t = ax * s.dx + az * s.dz, w = ax * s.nx + az * s.nz - s.q.w; if (t < -.3 || t > s.l + .3 || w < -.1 || w > 3) continue; const k = 1 - sm((w - 1.5) / 1.5), m = this.top - .2; if (y > m) y += (m - y) * k; } return y; }
  // height of the ground, exactly as it is drawn
  y(x, z) { const o = this.dig(x, z); if (o.d <= 0) return o.f + (o.led ? -.03 : (vn(x * 1.3, z * 1.3) - .5) * .045 + (vn(x * 4, z * 4) - .5) * .02 - .012); const t = this.crown(x, z, o.d) + (vn(x * 3.1, z * 3.1 + 9) - .5) * .05; return o.d >= LIP ? t : o.f + (t - o.f) * o.d / LIP; }
  // lowest ground under something round: what stands there is set on this, so no edge hangs in the air
  low(x, z, r = .3) { let m = this.y(x, z); for (let i = 0; i < 8; i++) m = Math.min(m, this.y(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r)); return m; }
  slope(x, z, e = .12) { return [(this.y(x - e, z) - this.y(x + e, z)) / (2 * e), (this.y(x, z - e) - this.y(x, z + e)) / (2 * e)]; }
  // where a bullet really meets the ground, near the spot where it met the rough blocks
  meet(o, d, t) { let a = Math.max(0, t - .7), p = a; for (let q = a; q < t + .9; q += .035) { const x = o.x + d.x * q, z = o.z + d.z * q; if (o.y + d.y * q < this.y(x, z)) { let lo = p, hi = q; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (o.y + d.y * m < this.y(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; } return lo; } p = q; } return null; }
}
// boxes that follow the land closely enough to walk on; equal neighbours become one box
export function boxes(L, add) {
  const S = 4, nx = L.wide * 2 * S, nz = L.half * 2 * S, A = new Int16Array(nx * nz), o = {};
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) / S - L.wide, z = (j + .5) / S - L.half; L.dig(x, z, o); if (o.d < .06) A[j * nx + i] = Math.round(o.f * 10); else { const a = (Math.floor(i / 2) + .5) / 2 - L.wide, b = (Math.floor(j / 2) + .5) / 2 - L.half, e = L.dig(a, b, {}); A[j * nx + i] = Math.round(L.crown(a, b, Math.max(.3, e.d)) / .16) * 1.6 * 1; } }
  const used = new Uint8Array(nx * nz); let n = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const h = A[j * nx + i]; if (used[j * nx + i] || h < 1) continue; let a = i; while (a + 1 < nx && !used[j * nx + a + 1] && A[j * nx + a + 1] === h) a++; let b = j; grow: while (b + 1 < nz) { for (let q = i; q <= a; q++) if (used[(b + 1) * nx + q] || A[(b + 1) * nx + q] !== h) break grow; b++; } for (let v = j; v <= b; v++) for (let q = i; q <= a; q++) used[v * nx + q] = 1; add((i + a + 1) / 2 / S - L.wide, (j + b + 1) / 2 / S - L.half, (a - i + 1) / S, h / 10, (b - j + 1) / S); n++; }
  return n;
}
// runs along every edge and hands out straight pieces: from, to, direction into the earth, length so far
export function edges(L, fn) {
  const lines = [], ok = (x, z, nx, nz) => { const d = L.dig(x, z).d; return Math.abs(d) < .05 && L.dig(x + nx * .14, z + nz * .14).d > .04 && Math.abs(x) < L.wide - .1 && Math.abs(z) < L.half - .1; };
  for (const q of L.paths) { if (q.bare) continue; for (const s of [1, -1]) { const P = []; const N = q.p.slice(1).map((b, i) => { const a = q.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l * s, l]; }); N.forEach(([nx, nz, l], i) => { const a = q.p[i], b = q.p[i + 1], n = Math.ceil(l / .1); for (let k = 0; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n + nx * q.w, a[1] + (b[1] - a[1]) * k / n + nz * q.w, nx, nz]); const m = N[i + 1]; if (m) { const t0 = Math.atan2(nz, nx); let dt = Math.atan2(m[1], m[0]) - t0; dt = Math.atan2(Math.sin(dt), Math.cos(dt)); const c = Math.ceil(Math.abs(dt) / .3); for (let k = 1; k < c; k++) { const t = t0 + dt * k / c; P.push([b[0] + Math.cos(t) * q.w, b[1] + Math.sin(t) * q.w, Math.cos(t), Math.sin(t)]); } } });
    for (const [e, i] of [[q.p[0], 0], [q.p[q.p.length - 1], 1]]) if (s > 0) { const [nx, nz] = N[i ? N.length - 1 : 0], t0 = Math.atan2(nz, nx), g = i ? -1 : 1, C = []; for (let k = 0; k <= 12; k++) { const t = t0 + g * Math.PI * k / 12; C.push([e[0] + Math.cos(t) * q.w, e[1] + Math.sin(t) * q.w, Math.cos(t), Math.sin(t)]); } lines.push(C); } lines.push(P); } }
  for (const r of L.rooms) for (const [nx, nz, l, w] of [[1, 0, r.d, r.w], [-1, 0, r.d, r.w], [0, 1, r.w, r.d], [0, -1, r.w, r.d]]) { const P = [], n = Math.ceil(l / .1); for (let k = 0; k <= n; k++) { const t = -l / 2 + l * k / n; P.push([r.x + nx * w / 2 + (nz ? t : 0), r.z + nz * w / 2 + (nx ? t : 0), nx, nz]); } lines.push(P); }
  for (const r of L.pits) { if (r.bare) continue; const P = []; for (let k = 0; k <= 40; k++) { const t = k / 40 * 6.2832; P.push([r.x + Math.cos(t) * r.r, r.z + Math.sin(t) * r.r, Math.cos(t), Math.sin(t)]); } lines.push(P); }
  let run = 0; for (const P of lines) { let a = null, s = 0; const end = i => { if (a !== null && i - a >= 1) { const p = P[a], q = P[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > .12) fn(p, q, l, run + Math.floor(s / 5.5)); s += l; } }; for (let i = 0; i <= P.length; i++) { const p = P[i], good = p && ok(...p); if (!good) { if (a !== null) end(i - 1); a = null; continue; } if (a === null) { a = i; continue; } const f = P[a], l = Math.hypot(p[0] - f[0], p[1] - f[1]), turn = f[2] * p[2] + f[3] * p[3]; if (l > 2 || turn < .93) { end(l > 2 ? i : turn < .93 && i - 1 > a ? i - 1 : i); a = l > 2 ? i : i - 1 > a ? i - 1 : i; } } run += 7; }
}

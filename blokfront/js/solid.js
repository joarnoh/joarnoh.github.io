// Gereedschap voor gedetailleerde modellen: afgeschuinde profielen, draaivormen, rails en zachte SDF-vormen.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';

const V3 = THREE.Vector3;
// hoekpunten [x,y,r] met afgeronde hoeken
function trace(S, pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[(i + n - 1) % n], c = pts[i], q = pts[(i + 1) % n], r = c[2] || 0;
    const t = (a, l) => { const d = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, k = Math.min(l, d * .49) / d; return [c[0] + (a[0] - c[0]) * k, c[1] + (a[1] - c[1]) * k]; };
    if (r) { const a = t(p, r), b = t(q, r); i ? S.lineTo(...a) : S.moveTo(...a); S.quadraticCurveTo(c[0], c[1], ...b); } else i ? S.lineTo(c[0], c[1]) : S.moveTo(c[0], c[1]);
  }
  S.closePath(); return S;
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

// zachte normalen over kleine hoeken, scherp over grote
function crease(P, limit = .74) {
  const n = P.length / 9, F = new Float32Array(n * 3), map = new Map(), N = new Float32Array(P.length), a = new V3(), b = new V3(), c = new V3();
  const key = i => ((Math.round(P[i] * 2e4) + 65536) * 131072 + Math.round(P[i + 1] * 2e4) + 65536) * 131072 + Math.round(P[i + 2] * 2e4) + 65536;
  for (let t = 0; t < n; t++) {
    const o = t * 9; a.fromArray(P, o); b.fromArray(P, o + 3).sub(a); c.fromArray(P, o + 6).sub(a); b.cross(c); const l = b.length() || 1; F.set([b.x / l, b.y / l, b.z / l], t * 3);
    for (let k = 0; k < 3; k++) { const q = key(o + k * 3); let m = map.get(q); if (!m) map.set(q, m = []); m.push(t, l); }
  }
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const o = t * 9 + k * 3, m = map.get(key(o)), fx = F[t * 3], fy = F[t * 3 + 1], fz = F[t * 3 + 2]; let x = 0, y = 0, z = 0;
    for (let j = 0; j < m.length; j += 2) { const u = m[j] * 3; if (F[u] * fx + F[u + 1] * fy + F[u + 2] * fz > limit) { x += F[u] * m[j + 1]; y += F[u + 1] * m[j + 1]; z += F[u + 2] * m[j + 1]; } }
    const l = Math.hypot(x, y, z) || 1; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l;
  }
  return N;
}

// verzamelt vormen per materiaal. f = naar voren (-z), y = omhoog, x = rechts
// equal corners are kept once and most numbers in a few bytes: a third to a tenth of the memory, on the video card too
export function pack(p, n, u, c, w, groups) {
  const N = p.length / 3, idx = new Uint32Array(N), P = [], Q = [], U = [], C = [], W = [], map = new Map(); let k = 0; const i16 = v => Math.round(Math.max(-1, Math.min(1, v)) * 127), u16 = v => Math.round(Math.max(0, Math.min(1, v)) * 65535);
  for (let i = 0; i < N; i++) {
    const a = i * 3, x = p[a], y = p[a + 1], z = p[a + 2], nx = i16(n[a]), ny = i16(n[a + 1]), nz = i16(n[a + 2]), r = u16(c[a]), g = u16(c[a + 1]), b = u16(c[a + 2]), e = w ? Math.round(w[i] * 255) : 0;
    const key = ((Math.round(x * 5e4) + 5e5) * 1048576 + Math.round(y * 5e4) + 5e5) * 2 ** 12 + (((nx + 128) * 7 ^ (ny + 128) * 13 ^ (nz + 128) * 29 ^ r ^ b ^ e) & 4095); let L = map.get(key), j = -1;
    if (L !== undefined) for (j = L; j >= 0; j = P[j * 4 + 3]) { const q = j * 4, m = j * 3; if (Math.abs(P[q + 2] - z) < 2e-5 && Math.abs(P[q] - x) < 3e-5 && Math.abs(P[q + 1] - y) < 3e-5 && Q[q] === nx && Q[q + 1] === ny && Q[q + 2] === nz && C[m] === r / 65535 && C[m + 1] === g / 65535 && C[m + 2] === b / 65535 && W[j] === e) break; }
    if (j < 0) { j = k++; P.push(x, y, z, L === undefined ? -1 : L); map.set(key, j); Q.push(nx, ny, nz, 0); U.push(u[i * 2], u[i * 2 + 1]); C.push(r / 65535, g / 65535, b / 65535); W.push(e); }
    idx[i] = j;
  }
  const g = new THREE.BufferGeometry(), pos = new Float32Array(k * 3); for (let i = 0; i < k; i++) { pos[i * 3] = P[i * 4]; pos[i * 3 + 1] = P[i * 4 + 1]; pos[i * 3 + 2] = P[i * 4 + 2]; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(Q), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(U), 2)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(C), 3)); if (w) { const e = new Uint8Array(k * 4); for (let i = 0; i < k; i++) e[i * 4] = W[i]; g.setAttribute('worn', new THREE.BufferAttribute(e, 4, true)); }
  g.setIndex(new THREE.BufferAttribute(k < 65536 ? Uint16Array.from(idx) : idx, 1)); for (const q of groups) g.addGroup(...q); return g;
}
export class Solid {
  constructor(lo, rough) { this.lo = lo; this.rough = rough; this.g = {}; }
  put(mat, col, P, wear = 0) {
    const thin = i => { const o = i - i % 9, d = (a, b) => Math.hypot(P[o + a] - P[o + b], P[o + a + 1] - P[o + b + 1], P[o + a + 2] - P[o + b + 2]), x = d(0, 3), y = d(3, 6), z = d(6, 0), s = (x + y + z) / 2; return 2 * Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z))) / Math.max(x, y, z, 1e-9) < .0026; }; const round = this.round; this.round = false; const G = this.g[mat] || (this.g[mat] = { p: [], n: [], u: [], c: [], w: [] }), N = crease(P), q = rgb(col);
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2]; G.p.push(x, y, z); G.n.push(nx, ny, nz);
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), s = 9; ax >= ay && ax >= az ? G.u.push(z * s, y * s) : ay >= az ? G.u.push(x * s, z * s) : G.u.push(x * s, y * s);
      const m = Math.max(ax, ay, az), h = Math.sin(x * 911 + y * 377 + z * 523) * 43758.5, r = h - Math.floor(h), e = wear && m < .93 ? wear * (.35 + r * .65) : 0;
      const t = e * (this.lo ? 1 : .22); G.w.push(!this.lo && wear && !round && m < .95 && thin(i) ? wear < .1 ? wear * 3.5 : .30 + Math.min(.5, wear) * .75 : 0); G.c.push(q[0] + (.34 - q[0]) * t, q[1] + (.34 - q[1]) * t, q[2] + (.33 - q[2]) * t);
    }
    return this;
  }
  // zijprofiel [[f,y,r]...] met dikte w
  side(pts, w, mat, col, { x = 0, holes = [], bevel = .0018, wear = .16 } = {}) { return this.ext(pts, w, mat, col, holes, bevel, wear, (a, b, d) => [x + d, b, -a]); }
  // vooraanzicht [[x,y,r]...] uitgerekt over lengte l vanaf f0
  front(pts, l, f0, mat, col, { holes = [], bevel = .0015, wear = .16 } = {}) { return this.ext(pts, l, mat, col, holes, bevel, wear, (a, b, d) => [a, b, -(f0 + l / 2) - -d]); }
  ext(pts, w, mat, col, holes, bevel, wear, place) {
    const B = this.lo ? 0 : Math.min(bevel, w * .3);
    const S = trace(new THREE.Shape(), area(pts) < 0 ? [...pts].reverse() : pts); if (!this.lo) for (const h of holes) S.holes.push(trace(new THREE.Path(), area(h) > 0 ? [...h].reverse() : h));
    const g = new THREE.ExtrudeGeometry(S, { depth: w - B * 2, bevelEnabled: B > 0, bevelThickness: B, bevelSize: B, bevelOffset: -B, bevelSegments: this.rough ? 1 : 2, curveSegments: this.lo ? 1 : this.rough ? 2 : 5, steps: 1 }), A = g.index ? g.toNonIndexed().attributes.position.array : g.attributes.position.array, P = new Array(A.length);
    for (let i = 0; i < A.length; i += 3) { const q = place(A[i], A[i + 1], A[i + 2] - (w - B * 2) / 2); P[i] = q[0]; P[i + 1] = q[1]; P[i + 2] = q[2]; }
    g.dispose(); return this.put(mat, col, P, wear);
  }
  // draaivorm: profiel [[langs,straal]...]; as 'f' (loop) of 'x' (pennen) of 'y'
  turn(prof, mat, col, { x = 0, y = 0, f = 0, axis = 'f', seg = 24, wear = 0, rot = 0 } = {}) {
    const n = this.lo ? 7 : this.rough ? Math.min(seg, 12) : axis === 'f' && seg > 15 ? Math.max(30, seg) : seg, P = [], at = (a, r, k) => { const t = k / n * Math.PI * 2 + rot, u = Math.cos(t) * r, v = Math.sin(t) * r; return axis === 'f' ? [x + u, y + v, -(f + a)] : axis === 'x' ? [x + a, y + u, -f + v] : [x + v, y + a, -f + u]; };
    for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) { const [a, r] = prof[i], [b, s] = prof[i + 1], A = at(a, r, k), B = at(b, s, k), C = at(b, s, k + 1), D = at(a, r, k + 1); if (axis === 'f') { if (s > 1e-6) P.push(...A, ...B, ...C); if (r > 1e-6) P.push(...A, ...C, ...D); } else { if (s > 1e-6) P.push(...A, ...C, ...B); if (r > 1e-6) P.push(...A, ...D, ...C); } }
    this.round = true; return this.put(mat, col, P, wear);
  }
  rod(f0, f1, r, mat, col, o = {}) { const c = Math.min(r * .25, .0016); return this.turn([[f0, 0], [f0, r - c], [f0 + c, r], [f1 - c, r], [f1, r - c], [f1, 0]], mat, col, o); }
  // a pin or screw with a real head: a six-sided socket in the larger ones, a hollow end in the small ones
  pin(f, y, r, x0, x1, mat, col) { const c = r * .25; if (!this.lo && !this.rough && r < .0085) {
      const n = 18, hex = r >= .0029, P = [], D = [], d = r * (hex ? .55 : .45), rr = k => { const t = k / n * 6.2832; if (!hex) return r * .46; const m = (t % 1.0472) - .5236; return r * .53 / Math.cos(m) * .8661 + r * .02; }, pt = (x, q, k) => { const t = k / n * 6.2832; return [x, y + Math.cos(t) * q, -f + Math.sin(t) * q]; };
      const quad = (L, a, b, e, g, o) => o > 0 ? L.push(...a, ...e, ...b, ...a, ...g, ...e) : L.push(...a, ...b, ...e, ...a, ...e, ...g);
      for (let k = 0; k < n; k++) { quad(P, pt(x0 + c, r, k), pt(x1 - c, r, k), pt(x1 - c, r, k + 1), pt(x0 + c, r, k + 1), 1); for (const o of [-1, 1]) { const e = o > 0 ? x1 : x0; quad(P, pt(e - o * c, r, k), pt(e, r - c, k), pt(e, r - c, k + 1), pt(e - o * c, r, k + 1), o); quad(P, pt(e, r - c, k), pt(e, rr(k), k), pt(e, rr(k + 1), k + 1), pt(e, r - c, k + 1), o); quad(D, pt(e, rr(k), k), pt(e - o * d, rr(k) * .9, k), pt(e - o * d, rr(k + 1) * .9, k + 1), pt(e, rr(k + 1), k + 1), o); quad(D, pt(e - o * d, rr(k) * .9, k), pt(e - o * d, 0, 0), pt(e - o * d, 0, 0), pt(e - o * d, rr(k + 1) * .9, k + 1), o); } }
      const ok = L => { const q = []; for (let i = 0; i < L.length; i += 9) { const a = L.slice(i, i + 9), s = (u, v) => Math.abs(a[u] - a[v]) + Math.abs(a[u + 1] - a[v + 1]) + Math.abs(a[u + 2] - a[v + 2]); if (s(0, 3) > 1e-9 && s(3, 6) > 1e-9 && s(6, 0) > 1e-9) q.push(...a); } return q; };
      this.put('dark', '#0b0c0d', ok(D)); this.round = true; return this.put(mat, col, P, .2); }
    return this.turn([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], mat, col, { axis: 'x', f, y, seg: 14, wear: .2 }); }
  box(x, y, f, w, h, l, mat, col, o) { return this.side([[f - l / 2, y - h / 2, .001], [f + l / 2, y - h / 2, .001], [f + l / 2, y + h / 2, .001], [f - l / 2, y + h / 2, .001]], w, mat, col, { x, bevel: .0012, ...o }); }
  // montagerail; up = [x,y] richting waarin de tanden wijzen
  // seen from above: outline [[x,f,r]...] with height h around y
  plan(pts, h, mat, col, { y = 0, x = 0, holes = [], bevel = .0015, wear = .16 } = {}) { return this.ext(pts, h, mat, col, holes, bevel, wear, (a, b, d) => [x + a, y + d, -b]); }
  // a shape turned round an axis whose radius may change with the angle: flats, notches, flutes. rows [[along, radius]...], fn(along, angle, radius) => radius
  form(rows, fn, mat, col, { x = 0, y = 0, f = 0, axis = 'f', seg = 48, wear = 0, twist = 0, from = 0 } = {}) {
    if (this.lo || this.rough) return this.turn(rows, mat, col, { x, y, f, axis }); const P = [], at = (a, r, k) => { const t = (k % seg) / seg * 6.283185 - twist * (a - from), q = r < 1e-6 ? 0 : fn(a, t, r), u = Math.cos(t) * q, v = Math.sin(t) * q; return axis === 'f' ? [x + u, y + v, -(f + a)] : axis === 'x' ? [x + a, y + u, -f + v] : [x + v, y + a, -f + u]; };
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < seg; k++) { const [a, r] = rows[i], [b, s] = rows[i + 1], A = at(a, r, k), B = at(b, s, k), C = at(b, s, k + 1), D = at(a, r, k + 1); if (axis === 'f') { if (s > 1e-6) P.push(...A, ...B, ...C); if (r > 1e-6) P.push(...A, ...C, ...D); } else { if (s > 1e-6) P.push(...A, ...C, ...B); if (r > 1e-6) P.push(...A, ...D, ...C); } }
    this.round = true; return this.put(mat, col, P, wear);
  }
  // diamond pattern pressed into a round part
  knurl(f0, f1, r, mat, col, o = {}) { if (this.rough) return this.turn([[f0, r], [f1, r]], mat, col, o); const p = .0011, m = Math.max(2, Math.round((f1 - f0) / p)), n = Math.max(16, Math.round(r * 6.283 / .0013) & ~1), rows = Array.from({ length: m + 1 }, (_, i) => [f0 + (f1 - f0) * i / m, r]); return this.form(rows, (a, t, q) => { const i = Math.round((a - f0) / (f1 - f0) * m), k = Math.round(t / 6.283185 * n); return i === 0 || i === m ? q - .0005 : q - ((i + k) & 1 ? .00055 : 0); }, mat, col, { seg: n, ...o }); }
  // screw thread
  thread(f0, f1, r, mat, col, o = {}) { if (this.lo || this.rough) return this.turn([[f0, r], [f1, r]], mat, col, o); const n = Math.round((f1 - f0) / .0010), p = []; for (let i = 0; i < n; i++) p.push([f0 + (f1 - f0) * i / n, r - .0006], [f0 + (f1 - f0) * (i + .5) / n, r]); p.push([f1, r - .0006]); return this.turn(p, mat, col, { seg: 30, ...o }); }
  // a tube of sheet with thickness t and real openings. holes [[along, angle, corner]...], notch { a, w, f } runs out of the front edge
  wrap({ f0, f1, r, t = .0022, holes = [], notch = [], x = 0, y = 0, wear = .3, bevel = .0005, seg = 34, inner = '#0a0b0c' }, mat, col) {
    const R = typeof r === 'function' ? r : () => r, Rm = R((f0 + f1) / 2), E = Math.PI * Rm; if (this.lo || this.rough) return this.turn([[f0, R(f0) * .8], [f0, R(f0)], [f1, R(f1)], [f1, R(f1) * .4]], mat, col, { x, y });
    const o = [[f0, -E], [f1, -E]]; for (const n of [...notch].sort((a, b) => a.a - b.a)) { const u = (n.a - n.w / 2) * Rm, v = (n.a + n.w / 2) * Rm, q = (v - u) * .48; o.push([f1, u, .0008], [n.f, u, q], [n.f, v, q], [f1, v, .0008]); } o.push([f1, E], [f0, E]);
    const S = trace(new THREE.Shape(), area(o) < 0 ? o.reverse() : o); for (const h of holes) { const p = h.map(([f, a, c]) => [f, a * Rm, c]); S.holes.push(trace(new THREE.Path(), area(p) > 0 ? p.reverse() : p)); }
    const g = new THREE.ExtrudeGeometry(S, { depth: t - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5, steps: 1 }), A = g.index ? g.toNonIndexed().attributes.position.array : g.attributes.position.array, m = 6.2832 / seg * Rm, O = [], I = [];
    const add = (a, b, c) => { const s = (p, q) => Math.abs(p[1] - q[1]) > m, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], x1 = s(a, b), x2 = s(b, c), x3 = s(c, a), n = x1 + x2 + x3; if (!n) { const L = Math.max(a[2], b[2], c[2]) < bevel * .5 ? I : O; for (const [f, w, d] of [a, b, c]) { const q = w / Rm, k = R(f) - t + d; L.push(x + Math.cos(q) * k, y + Math.sin(q) * k, -f); } return; }
      if (n === 3) { const p = mid(a, b), q = mid(b, c), w = mid(c, a); add(a, p, w); add(p, b, q); add(w, q, c); add(p, q, w); return; } if (n === 1) { if (x1) { const p = mid(a, b); add(a, p, c); add(p, b, c); } else if (x2) { const p = mid(b, c); add(a, b, p); add(a, p, c); } else { const p = mid(c, a); add(a, b, p); add(p, b, c); } return; }
      if (!x1) { const p = mid(b, c), q = mid(c, a); add(a, b, p); add(a, p, q); add(q, p, c); } else if (!x2) { const p = mid(a, b), q = mid(c, a); add(a, p, q); add(p, b, c); add(p, c, q); } else { const p = mid(a, b), q = mid(b, c); add(p, b, q); add(a, p, q); add(a, q, c); } };
    const fix = v => Math.abs(Math.abs(v) - E) < bevel * 1.6 ? Math.sign(v) * E : v; for (let i = 0; i < A.length; i += 9) add([A[i], fix(A[i + 1]), A[i + 2] + bevel], [A[i + 3], fix(A[i + 4]), A[i + 5] + bevel], [A[i + 6], fix(A[i + 7]), A[i + 8] + bevel]); g.dispose();
    this.put('dark', inner, I); return this.put(mat, col, O, wear);
  }
  // cut diamonds on a flat side: corner [f,y], step along the rows and down, on side x (its sign is the way out)
  check(f, y, nu, nv, x, mat, col, { du = [-.0026, 0], dv = [-.0006, -.0026], h = .0009 } = {}) { if (this.lo || this.rough) return this; const P = [], o = Math.sign(x), v = (i, j, u) => [x + o * u, y + du[1] * i + dv[1] * j, -(f + du[0] * i + dv[0] * j)], T = (a, b, c) => ((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])) * o > 0 ? P.push(...a, ...b, ...c) : P.push(...a, ...c, ...b); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = v(i, j, 0), b = v(i + 1, j, 0), c = v(i + 1, j + 1, 0), d = v(i, j + 1, 0), m = v(i + .5, j + .5, h); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) T(p, q, m); } return this.put(mat, col, P); }
  rail(f0, f1, x, y, up, mat, col, w = .021) {
    const sx = up[0], sy = up[1], tx = -sy, ty = sx, P = [], h = .0052, base = .0035;
    const quad = (a, b, c, d) => P.push(...a, ...c, ...b, ...a, ...d, ...c), pt = (t, u, f) => [x + tx * t + sx * u, y + ty * t + sy * u, -f];
    const bar = (a, b, w0, w1, u0, u1, e = 0) => { const c = [[-w0, u0, 0], [w0, u0, 0], [w1, u1, e], [-w1, u1, e]].map(([t, u, e]) => [pt(t / 2, u, a + e), pt(t / 2, u, b - e)]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(c[i][0], c[i][1], c[j][1], c[j][0]); } quad(c[0][0], c[1][0], c[2][0], c[3][0]); quad(c[1][1], c[0][1], c[3][1], c[2][1]); };
    bar(f0, f1, w * .74, w * .74, 0, base); const p = this.lo ? .03 : .01; for (let f = f0; f < f1 - p * .5; f += p) { bar(f, f + p * .54, w * .74, w, base, base + h * .45); if (this.lo) bar(f, f + p * .54, w, w * .8, base + h * .45, base + h); else { bar(f, f + p * .54, w, w * .85, base + h * .45, base + h * .84); bar(f, f + p * .54, w * .85, w * .76, base + h * .84, base + h, .0007); } }
    return this.put(mat, col, P, .1);
  }
  build(kinds) { // een geometrie met een groep per materiaal
    const p = [], n = [], u = [], c = [], w = [], B = [], g = new THREE.BufferGeometry(); let o = 0;
    kinds.forEach((k, i) => { const G = this.g[k]; if (!G) return; for (const [d, s] of [[p, G.p], [n, G.n], [u, G.u], [c, G.c], [w, G.w]]) for (let j = 0; j < s.length; j++) d.push(s[j]); g.addGroup(o, G.p.length / 3, i); B.push([o, G.p.length / 3, i]); o += G.p.length / 3; }); if (this.tight) { this.g = Object.fromEntries(Object.keys(this.g).map(k => [k, 1])); return pack(p, n, u, c, this.lo ? null : w, B); }
    for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3], ...(this.lo ? [] : [['worn', w, 1]])]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
  }
}

/* ---- SDF: capsules die vloeiend in elkaar overlopen, omgezet naar een glad oppervlak ---- */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export function cap(px, py, pz, a, b, ra, rb) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], qx = px - a[0], qy = py - a[1], qz = pz - a[2], h = Math.max(0, Math.min(1, (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(qx - bx * h, qy - by * h, qz - bz * h) - (ra + (rb - ra) * h); }
export function skin(sdf, lo, hi, s, color) {
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), D = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i, j, k)] = sdf(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const I = new Int32Array(nx * ny * nz).fill(-1), p = [], n = [], c = [], u = [], x = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, t = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const h = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * h; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * h; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * h; t++; }
    const P = [lo[0] + (i + X / t) * s, lo[1] + (j + Y / t) * s, lo[2] + (k + Z / t) * s]; I[id(i, j, k)] = p.length / 3; p.push(...P);
    const e = s * .6, N = [0, 1, 2].map(a => { const A = [...P], B = [...P]; A[a] += e; B[a] -= e; return sdf(...A) - sdf(...B); }), l = Math.hypot(...N) || 1; N.forEach((w, a) => N[a] = w / l); n.push(...N);
    let ao = 0; for (const h of [.006, .014]) ao += Math.max(0, h - sdf(P[0] + N[0] * h, P[1] + N[1] * h, P[2] + N[2] * h)) / h; const q = color(P, Math.max(.25, 1 - ao * .62)); c.push(...q); u.push((P[0] + P[1]) * 9, P[2] * 9);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[id(i, j, k)] < 0; for (let d = 0; d < 3; d++) { const e = [0, 0, 0]; e[d] = 1; if (a === (D[id(i + e[0], j + e[1], k + e[2])] < 0)) continue; const U = [0, 0, 0], W = [0, 0, 0]; U[(d + 1) % 3] = 1; W[(d + 2) % 3] = 1; const Q = (f, g) => I[id(i - U[0] * f - W[0] * g, j - U[1] * f - W[1] * g, k - U[2] * f - W[2] * g)], [A, B, C, F] = [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)]; a ? x.push(A, B, C, A, C, F) : x.push(A, C, B, A, F, C); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); g.setIndex(x); return g;
}

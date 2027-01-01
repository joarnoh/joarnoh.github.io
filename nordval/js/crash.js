// Car-to-car crashes: oriented boxes, real contact points, mutual impulses with angular terms, and a two-axle sliding model for hit cars.
// Runs inside the fixed 120 Hz step, so both cars always see the same impulse exactly once. No allocation per step.
import { clamp, lerp, smooth } from './util.js';
const G = 9.81, AX = new Float64Array(4), AZ = new Float64Array(4), PN = new Float64Array(4), VN = new Float64Array(4);

/** Overlap of two boxes {x,z,ux,uz,hw,hd}. Writes normal (from b to a), depth and contact point into o. */
export function overlap(a, b, o, rvx = 0, rvz = 0) {
  const dx = a.x - b.x, dz = a.z - b.z, R = a.hw + a.hd + b.hw + b.hd; if (dx * dx + dz * dz > R * R) return false;
  const closing = rvx * dx + rvz * dz < 0 && rvx * rvx + rvz * rvz > 9; let best = 1e9, nx = 0, nz = 0, dep = 0, bk = 0;
  for (let k = 0; k < 4; k++) {
    const ax = k === 0 ? a.ux : k === 1 ? a.uz : k === 2 ? b.ux : b.uz, az = k === 0 ? a.uz : k === 1 ? -a.ux : k === 2 ? b.uz : -b.ux;
    const ra = a.hw * Math.abs(a.ux * ax + a.uz * az) + a.hd * Math.abs(a.uz * ax - a.ux * az), rb = b.hw * Math.abs(b.ux * ax + b.uz * az) + b.hd * Math.abs(b.uz * ax - b.ux * az), d = dx * ax + dz * az, p = ra + rb - Math.abs(d); if (p <= 0) return false;
    // At speed the face that was crossed last is the one that was really hit; at rest the shallowest one is.
    const s = d < 0 ? -1 : 1, vn = -(rvx * ax + rvz * az) * s, score = closing ? (vn > .3 ? p / vn : 1e6 + p) : p; AX[k] = ax * s; AZ[k] = az * s; PN[k] = p; VN[k] = vn; if (score < best) { best = score; nx = ax * s; nz = az * s; dep = p; bk = k; }
  }
  if (!dep) return false;
  // Cars have rounded corners: when only a corner is caught, the push turns sideways and the car glances off instead of stopping dead.
  if (closing) { const k = bk ^ 1, p2 = PN[k], t = 1 - p2 / .62; if (t > 0 && VN[k] > -6) { let ex = nx * (1 - .94 * t) + AX[k] * .94 * t, ez = nz * (1 - .94 * t) + AZ[k] * .94 * t; const l = Math.hypot(ex, ez); ex /= l; ez /= l; dep = Math.min(dep / Math.max(.2, ex * nx + ez * nz), p2 / Math.max(.05, ex * AX[k] + ez * AZ[k])); nx = ex; nz = ez; } }
  let n = 0, px = 0, pz = 0;
  for (let q = 0; q < 2; q++) { const A = q ? b : a, B = q ? a : b; for (let k = 0; k < 4; k++) { const e = k & 1 ? 1 : -1, f = k & 2 ? 1 : -1, x = A.x + A.ux * A.hw * e + A.uz * A.hd * f, z = A.z + A.uz * A.hw * e - A.ux * A.hd * f, rx = x - B.x, rz = z - B.z; if (Math.abs(rx * B.ux + rz * B.uz) < B.hw + .03 && Math.abs(rx * B.uz - rz * B.ux) < B.hd + .03) { px += x; pz += z; n++; } } }
  if (n) { px /= n; pz /= n; } else { px = b.x + dx * .5; pz = b.z + dz * .5; }
  o.nx = nx; o.nz = nz; o.dep = dep; o.px = px; o.pz = pz; return true;
}

/** One contact between bodies {vx,vz,w,x,z,im,ii}. n points from b to a. Returns closing speed; o.j / o.jt receive the impulses. */
export function solve(a, b, o) {
  const { nx, nz, px, pz } = o, ax = px - a.x, az = pz - a.z, bx = px - b.x, bz = pz - b.z;
  // separate at once, shared by inverse mass
  const im = a.im + b.im, push = o.dep + .004; a.x += nx * push * a.im / im; a.z += nz * push * a.im / im; b.x -= nx * push * b.im / im; b.z -= nz * push * b.im / im;
  const rvx = a.vx + a.w * az - b.vx - b.w * bz, rvz = a.vz - a.w * ax - b.vz + b.w * bx, vn = rvx * nx + rvz * nz; o.j = o.jt = 0; if (vn >= 0) return 0;
  const an = az * nx - ax * nz, bn = bz * nx - bx * nz, kn = im + an * an * a.ii + bn * bn * b.ii, c = -vn, e = c < 1.2 ? 0 : lerp(.35, .25, smooth(4, 26, c)), j = (1 + e) * c / kn;
  const tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, at = az * tx - ax * tz, bt = bz * tx - bx * tz, kt = im + at * at * a.ii + bt * bt * b.ii, sc = Math.abs(vt) / (c + Math.abs(vt) + 1e-6), mu = lerp(.42, .13, smooth(.55, .92, sc)); // sheet metal grabs in a square hit and slides in a scrape
  const jt = clamp(-vt / kt, -mu * j, mu * j), ix = j * nx + jt * tx, iz = j * nz + jt * tz;
  a.vx += ix * a.im; a.vz += iz * a.im; a.w += (an * j + at * jt) * a.ii; b.vx -= ix * b.im; b.vz -= iz * b.im; b.w -= (bn * j + bt * jt) * b.ii; o.j = j; o.jt = jt; o.ix = ix; o.iz = iz; o.vt = vt; return c;
}

/** Tyres of a car nobody steers: each axle resists sideways motion with Coulomb friction, rolls freely lengthways and is braked by `brk`. */
export function slide(c, dt, mu0, brk) {
  if (c.back) { c.lat = 0; return; } // under control again: traffic.js steers it
  const s = c.ux, k = c.uz, mu = mu0 * (1 - .55 * c.slip), N = G * .5; c.slip = Math.max(0, c.slip - dt / .9); const pit = c.pit > 0 ? (c.pit -= dt, .22) : 1; let u = c.vx * s + c.vz * k, w = c.vx * k - c.vz * s, r = c.w, fu = 0, fw = 0, m = 0;
  for (let q = -1; q < 2; q += 2) { const lat = w + r * c.arm * q; const mq = q < 0 ? mu * pit : mu; let a = -clamp(lat / .9, -1, 1) * mq * N, l = -clamp(u / .7, -1, 1) * Math.min(brk, mq) * N; const h = Math.hypot(a, l), M = mq * N; if (h > M) { a *= M / h; l *= M / h; } fu += l; fw += a; m += a * c.arm * q; }
  u += fu * dt; w += fw * dt; r += m / c.k2 * dt; r *= 1 - .35 * dt; if (Math.abs(u) < .06 && Math.abs(w) < .06 && Math.abs(r) < .04) u = w = r = 0; c.vx = u * s + w * k; c.vz = u * k - w * s; c.w = r; c.lat = w;
}

/** Damped spring for the visible body: pitch and roll kicked by impacts, back to rest in about 0.4 s. */
export function rock(o, dt) { const W = 15, Z = .34; let t = Math.min(dt, .05); while (t > 0) { const h = Math.min(t, 1 / 120); t -= h; o.kpv += (-W * W * o.kp - 2 * Z * W * o.kpv) * h; o.krv += (-W * W * o.kr - 2 * Z * W * o.krv) * h; o.kp = clamp(o.kp + o.kpv * h, -.13, .13); o.kr = clamp(o.kr + o.krv * h, -.17, .17); } }
export function jolt(o, dvx, dvz, sx, cz) { const f = dvx * sx + dvz * cz, l = dvx * cz - dvz * sx; o.kpv = clamp(o.kpv - f * .22, -2.2, 2.2); o.krv = clamp(o.krv + l * .30, -2.9, 2.9); } // nose dives when stopped, body leans toward the blow

export class Crash {
  constructor(world, traffic) { this.w = world; this.t = traffic; this.P = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, ii: 0 }; this.S = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, ii: 0 }; this.o = {}; this.A = { x: 0, z: 0, ux: 0, uz: 1, hw: 0, hd: 0 }; this.B = { x: 0, z: 0, ux: 0, uz: 1, hw: 0, hd: 0 }; this.L = []; this.q = {}; }
  wake(c) { if (c.dyn) return; c.dyn = true; c.w = 0; c.rest = 0; c.age = 0; c.wound = 0; c.yaw = c.yaw ?? Math.atan2(c.ux, c.uz); c.yaw = Math.atan2(c.ux, c.uz); }
  /** collect the bodies that can matter this frame */
  begin(p, lead) { const L = this.L; L.length = 0; for (const c of this.t.cars) if (c.on && Math.abs(c.x - p.x) < 60 && Math.abs(c.z - p.z) < 60) { if (!c.dyn && lead) { c.x -= c.vx * lead; c.z -= c.vz * lead; } L.push(c); } for (const c of this.t.cops || []) { c.inL = c.on && Math.abs(c.x - p.x) < 60 && Math.abs(c.z - p.z) < 60; if (c.inL) L.push(c); } for (const c of this.t.parked) if (Math.abs(c.x - p.x) < 45 && Math.abs(c.z - p.z) < 45 && Math.abs(c.y - p.y) < 3) L.push(c); }
  hurt(c, dvx, dvz) { const dv = Math.hypot(dvx, dvz); this.wake(c); c.back = false; c.wound += dv; c.rest = 0; c.slip = Math.min(1, c.slip + dv / 7); jolt(c, dvx, dvz, c.ux, c.uz); }
  step(dt, p) {
    const L = this.L, o = this.o, P = this.P, A = this.A, B = this.B, mu = .92 * (1 - .22 * (this.w.tex?.uWet.value || 0));
    for (const c of L) { if (c.dyn) { slide(c, dt, c.offr ? .62 : mu, c.brk ?? .5); c.yaw += c.w * dt; c.ux = Math.sin(c.yaw); c.uz = Math.cos(c.yaw); } c.x += c.vx * dt; c.z += c.vz * dt; }
    // player against every car nearby
    for (const c of L) {
      if (Math.abs(c.y - p.y) > 2.2) continue; const b = p.box(); A.x = b.x; A.z = b.z; A.ux = b.ux; A.uz = b.uz; A.hw = b.hw; A.hd = b.hd; if (!overlap(A, c, o, p.vx - c.vx, p.vz - c.vz)) continue;
      P.x = p.x; P.z = p.z; P.vx = p.vx; P.vz = p.vz; P.w = p.r; P.im = 1 / p.m; P.ii = 1 / (p.Iz * 1.25); const v = solve(P, c, o); p.x = P.x; p.z = P.z; if (v > 0) { p.vx = P.vx; p.vz = P.vz; p.r = clamp(P.w, -4.5, 4.5); const dx = o.ix / p.m, dz = o.iz / p.m; p.jolt(dx, dz); if (v > .5) { this.hurt(c, -o.ix * c.im, -o.iz * c.im); const al = (o.px - c.x) * c.ux + (o.pz - c.z) * c.uz, sd = Math.abs(o.nx * c.uz - o.nz * c.ux); if (al < -.35 * c.hw && sd > .6 && v > .9 && c.vx * c.vx + c.vz * c.vz > 60) { c.pit = 1.1; c.slip = 1; c.w *= 1.35; } } /* pushed at the rear quarter: the back axle lets go and the car spins out */ const sc = Math.abs(o.vt); if (v > 1.1) p.events.push({ t: 'hit', v, dv: Math.hypot(dx, dz), dx, dz, x: o.px, z: o.pz, nx: o.nx, nz: o.nz, vt: sc, car: 1, wx: (p.vx + c.vx) / 2, wz: (p.vz + c.vz) / 2 }); else if (sc > 3) p.events.push({ t: 'scrape', v: sc, x: o.px, z: o.pz, nx: o.nx, nz: o.nz }); } else if (Math.hypot(p.vx - c.vx, p.vz - c.vz) > 4) p.events.push({ t: 'scrape', v: 4, x: o.px, z: o.pz, nx: o.nx, nz: o.nz });
    }
    // hit cars against other cars
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.dyn) continue; for (let j = 0; j < L.length; j++) { const b = L[j]; if (a === b || (b.dyn && j < i) || Math.abs(a.y - b.y) > 2.2 || !overlap(a, b, o, a.vx - b.vx, a.vz - b.vz)) continue; const v = solve(a, b, o); if (v > .5) { this.hurt(a, o.ix * a.im, o.iz * a.im); this.hurt(b, -o.ix * b.im, -o.iz * b.im); if (v > 1.5) p.events.push({ t: 'hit', v: v * .7, dv: 0, x: o.px, z: o.pz, nx: o.nx, nz: o.nz, vt: Math.abs(o.vt), car: 1, far: 1, wx: a.vx, wz: a.vz }); } } }
  }
  /** once per frame: barriers, trees, houses and slopes for cars that were hit */
  statics(p) {
    const S = this.S, o = this.o, B = this.B; S.vx = S.vz = S.w = S.im = S.ii = 0;
    for (const c of this.L) {
      if (!c.dyn || (!c.vx && !c.vz)) continue; const hitS = () => { S.x = o.px; S.z = o.pz; const v = solve(c, S, o); if (v > .8) { this.hurt(c, o.ix * c.im, o.iz * c.im); if (v > 2.5) p.events.push({ t: 'hit', v: v * .6, dv: 0, x: o.px, z: o.pz, nx: o.nx, nz: o.nz, vt: Math.abs(o.vt), car: 1, far: 1, wx: c.vx, wz: c.vz }); } };
      const q = this.w.roads.query(c.x, c.z, c.y, this.q); if (q.road) { const r = q.road, lim = r.half + .96, f = q.lat > 0 ? r.railL[q.i] : r.railR[q.i], med = r.type === 'hwy' && !r.open[q.i]; let d = 0, sx = 0, dm = 0; const sd = q.lat > 0 ? 1 : -1, ms = c.side ?? sd; for (let k = 0; k < 4; k++) { const e = k & 1 ? 1 : -1, g = k & 2 ? 1 : -1, x = c.x + c.ux * c.hw * e + c.uz * c.hd * g, z = c.z + c.uz * c.hw * e - c.ux * c.hd * g, lat = q.lat + (x - c.x) * q.nx + (z - c.z) * q.nz; if (f && Math.abs(q.lat) < lim && lat * sd - lim > d) { d = lat * sd - lim; o.px = x; o.pz = z; sx = -sd; } if (med && .33 - lat * ms > dm) { dm = .33 - lat * ms; if (dm > d) { d = dm; o.px = x; o.pz = z; sx = ms; } } } if (med) c.side = ms; if (d > 0 && d < 4) { o.nx = q.nx * sx; o.nz = q.nz * sx; o.dep = Math.min(d, .3); hitS(); } }
      for (const s of this.w.st.near(c.x, c.z)) { if (s.car || (s.y1 !== undefined && (c.y > s.y1 || c.y + 1.2 < s.y0))) continue; if (s.r !== undefined) { B.x = s.x; B.z = s.z; B.ux = c.ux; B.uz = c.uz; B.hw = B.hd = s.r * .85; if (overlap(c, B, o, c.vx, c.vz)) hitS(); } else if (s.hw !== undefined && overlap(c, s, o, c.vx, c.vz)) hitS(); }
      if (Math.abs(q.road ? q.lat : 99) > 4) this.w.forest.trunks(c.x, c.z, (x, z, r, y) => { if (Math.abs(y - c.y) > 5) return; B.x = x; B.z = z; B.ux = c.ux; B.uz = c.uz; B.hw = B.hd = r; if (overlap(c, B, o, c.vx, c.vz)) hitS(); }, c.back);
    }
  }
}
export const body = (o, m, info) => Object.assign(o, { m, im: 1 / m, k2: ((info.xf - info.xr) ** 2 + (2 * info.halfw) ** 2) / 12, arm: (info.axF - info.axR) / 2, slip: 0, w: 0, vx: 0, vz: 0, kp: 0, kr: 0, kpv: 0, krv: 0, lat: 0, wound: 0, rest: 0, age: 0, dyn: false });
export const inertia = o => { o.ii = 1 / (o.m * o.k2); return o; };

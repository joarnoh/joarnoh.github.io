// Vehicle dynamics: 4-corner suspension, slip-angle tyres with a friction circle, gearbox, nitro, contacts.
import { clamp, lerp, smooth, damp, noise } from './util.js';
import { groundAt } from './world.js';
import { railOff } from './roads.js';
import { overlap, rock, jolt } from './crash.js';

export const DT = 1 / 120; const G = 9.81;

export class CarPhysics {
  constructor(world, spec, info) { this.w = world; this.set(spec, info); this.q = [{}, {}, {}, {}]; this.qc = {}; this.reset({ x: 0, y: 0, z: 0, yaw: 0 }); this.assist = 1; this.events = []; }
  set(s, info) {
    this.s = s; this.i = info; const m = this.m = s.mass, a = info.axF, b = -info.axR; this.L = a + b; const f = s.front; this.a = this.L * (1 - f); this.b = this.L * f; this.zoff = a - this.a; // cg offset from model origin
    this.hcg = s.cg ?? .46; this.tr = info.track; const w0 = 2 * Math.PI * s.freq; this.k = m * w0 * w0 / 4; this.c = 2 * s.damp * m * w0 / 4; this.Iz = m * (this.L * .5) ** 2 * 1.05; this.Ip = m * 1.75; this.Ir = m * .42; this.hw = info.halfw; this.hf = info.xf; this.hr = -info.xr; this.rw = info.rw;
    const vt = s.top / 3.6, P = s.kw * 1000 * .86; this.drag = P / vt ** 3 * .93; this.roll = .012 * m * G; this.gears = s.gears; const v1 = s.first / 3.6; const n = this.gears; this.ratio = []; for (let g = 0; g < n; g++) { const v = v1 * (vt * 1.04 / v1) ** (n > 1 ? (g / (n - 1)) ** .92 : 0); this.ratio.push(v); } // speed at redline per gear
  }
  reset(p) { this.x = p.x; this.z = p.z; this.yaw = p.yaw; const g = groundAt(this.w, p.x, p.z, p.y, {}); this.y = g.gh; this.vx = this.vz = this.vy = this.r = 0; this.pitch = this.rollA = this.pr = this.rr = 0; this.st = this.sd = this.sv = this.aid = 0; this.gear = 1; this.rpm = this.s.idle; this.nitro = 1; this.boost = 0; this.slipF = this.slipR = this.spin = 0; this.wheelW = [0, 0, 0, 0]; this.sus = [0, 0, 0, 0]; this.comp = [0, 0, 0, 0]; this.shiftT = 0; this.thr = this.brk = 0; this.speed = 0; this.air = 0; this.safe = { ...p }; this.safeT = 0; this.surface = 0; this.rev = false; this.nitroOn = false; this.hand = 0; this.ax = this.ay = 0; this.steerVis = 0; this.inTunnel = 0; this.slip = 0; this.kp = this.kr = this.kpv = this.krv = 0; }
  /** called for every impact: tyres lose grip for a moment and the body rocks */
  jolt(dx, dz) { const d = Math.hypot(dx, dz); if (d < .25) return; this.slip = Math.min(1, this.slip + d / 9); jolt(this, dx, dz, Math.sin(this.yaw), Math.cos(this.yaw)); }
  step(inp) {
    const s = this.s, dt = DT, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); // forward (sy,cy), left (cy,-sy)
    let u = this.vx * sy + this.vz * cy, w = this.vx * cy - this.vz * sy; const spd = Math.abs(u); this.speed = u;
    // --- driver inputs
    let thr = inp.throttle, brk = inp.brake; if (this.rev) { if (thr > .05 && u > -1.2) this.rev = false; else[thr, brk] = [inp.brake, inp.throttle]; } else if (brk > .05 && u < .6 && thr < .05) { this.rev = true;[thr, brk] = [inp.brake, 0]; }
    this.thr = damp(this.thr, thr, 14, dt); this.brk = damp(this.brk, brk, 18, dt); this.hand = inp.hand;
    this.slip = Math.max(0, this.slip - dt / .75); const mu0 = s.grip * (1 - .5 * this.slip), muNow = mu0 * this.surfMu(); const ayMax = muNow * G * 1.12, dGrip = Math.atan(this.L * ayMax / Math.max(u * u, 9)) + .055 + Math.max(0, 11.5 - s.stiffF) * .012; let dMax = Math.min(s.lock, dGrip * (inp.analog ? 1.10 : 1.06) + (this.hand ? .16 : 0)); const beta = spd > 4 ? Math.atan2(w, spd) : 0;
    // the driver turns the wheel: a key or thumb is on/off, the hands are not. Critically damped, a little slower at speed, quicker back to centre.
    { const go = Math.abs(inp.steer) > Math.abs(this.sd) - .001 && inp.steer * this.sd >= 0, wn = inp.analog ? 70 : go ? 9 - 1.5 * clamp(spd / 55, 0, 1) : 12; this.sv += (wn * wn * (inp.steer - this.sd) - 2 * wn * this.sv) * dt; this.sd = clamp(this.sd + this.sv * dt, -1, 1); }
    // steering aid for keys and touch: on a road it keeps the nose along the bend, as hands resting on a real wheel do; the driver always has the last word
    let help = 0; const Q = this.qc; if (this.assist && !inp.analog && !this.hand && u > 8 && Q.road && Math.abs(Q.lat) < Q.half + 1.5 && Math.abs(this.slipR) < .22) { const R = Q.road, n = R.n, dr = Math.sin(this.yaw) * Q.tx + Math.cos(this.yaw) * Q.tz > 0 ? 1 : -1, la = Math.round(u * .34 / R.step); let j = Q.i + dr * la; j = R.closed ? (j + n) % n : clamp(j, 0, n - 1); const vy = this.yaw + beta, he = Math.atan2(R.tx[j] * dr * Math.cos(vy) - R.tz[j] * dr * Math.sin(vy), R.tx[j] * dr * Math.sin(vy) + R.tz[j] * dr * Math.cos(vy)); if (Math.abs(he) < .55) help = clamp((-R.k[j] * dr * u + 1.7 * he - this.r) * .30 + Math.atan(-R.k[j] * dr * this.L), -.66 * dMax, .66 * dMax); if (help * this.sd < 0) help *= Math.max(0, 1 - 1.6 * Math.abs(this.sd)); }
    this.aid += (help - this.aid) * (1 - Math.exp(-9 * dt)); let tgt = clamp(this.sd * dMax + this.aid, -dMax, dMax); if (spd > 6 && u > 0) { const c = clamp(beta, -.6, .6) * (.55 + .25 * this.assist); tgt = clamp(tgt + c, -s.lock, s.lock); } // natural self-aligning counter steer
    this.st += clamp((tgt - this.st) * (1 - Math.exp(-(inp.analog ? 110 : 38) * dt)), -(inp.analog ? 9 : this.hand ? 3 : 1.5) * dt, (inp.analog ? 9 : this.hand ? 3 : 1.5) * dt);
    // --- suspension
    const W = [[this.tr, this.a], [-this.tr, this.a], [this.tr, -this.b], [-this.tr, -this.b]]; let Fz = [0, 0, 0, 0], sum = 0, tp = 0, tr = 0, contact = 0, gsum = 0, asphalt = 0; const gh = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) { const [lx, lz] = W[i], px = this.x + cy * lx + sy * lz, pz = this.z - sy * lx + cy * lz, q = groundAt(this.w, px, pz, this.y, this.q[i]); let h = q.gh; if (q.surf) { const b = q.surf === 1 ? .045 : .02; h += b * (noise(px * .9, pz * .9) + .6 * noise(px * 2.3, pz * 2.3)); } else asphalt++; gh[i] = h;
      const yb = this.y + this.sus0(lx, lz), c = h - yb + this.rest(i), v = (c - this.comp[i]) / dt; this.comp[i] = c; let f = 0; if (c > 0) { const N = i < 2 ? this.b / this.L : this.a / this.L, k = this.k * N * 2; f = k * c + clamp(v, -4, 4) * this.c * N * 2; const over = c - .19; if (over > 0) f += over * k * 9; f = clamp(f, 0, this.m * G * 3.2); contact++; } Fz[i] = f; this.sus[i] = clamp(c - this.rest(i), -.12, .11); sum += f; tp -= f * lz; tr += f * lx; gsum += h; }
    this.surface = asphalt >= 2 ? 0 : 1; this.contact = contact; if (contact) this.air = 0; else this.air += dt;
    // --- tyres
    const Ff = Fz[0] + Fz[1], Fr = Fz[2] + Fz[3], down = s.aero * u * u; let Fxf = 0, Fxr = 0, Fyf = 0, Fyr = 0; const muF = mu0 * this.axMu(0) , muR = mu0 * (this.assist && !inp.analog && !this.hand ? Math.max(s.rearGrip + .06, 1.10) : s.rearGrip) * this.axMu(2), capF = muF * (Ff + down * .42), capR = muR * (Fr + down * .58);
    const drive = this.engine(u, dt, inp); const fs = s.awd; let dF = drive * fs, dR = drive * (1 - fs); const tc = this.assist; const sl = Math.abs(this.slipR || 0), lim = lerp(1.35, .97, tc) * (this.hand || sl > .24 ? 1 : 1 - .26 * tc * clamp((sl - .035) / .08, 0, 1)); /* eases the throttle when the tail starts to move; a slide you asked for stays yours */ if (contact) { const spinR = Math.abs(dR) / Math.max(capR, 1); this.spin = damp(this.spin, clamp((spinR - .92) * 2.2, 0, 1) * (spd < 40 ? 1 : .4), 10, dt); dF = clamp(dF, -capF * .95, capF * .95); dR = clamp(dR, -capR * lim, capR * lim); }
    const bias = .62, B = this.brk * s.brake * this.m * G; let bF = Math.min(B * bias, capF * .98), bR = Math.min(B * (1 - bias), capR * lerp(.93, .74, tc)); const sg = u > .15 ? 1 : u < -.15 ? -1 : u / .15; Fxf = dF - bF * sg; Fxr = dR - bR * sg; if (this.hand) Fxr = -capR * .62 * sg;
    const vl = Math.max(spd, 2.2), dir = u >= -.3 ? 1 : -1; const aF = Math.atan2(w + this.a * this.r, vl) - this.st * dir, aR = Math.atan2(w - this.b * this.r, vl); this.slipF = aF; this.slipR = aR;
    const fy = (al, B, C) => Math.sin(C * Math.atan(B * al)); const latF = Math.sqrt(Math.max(1 - (Fxf / Math.max(capF, 1)) ** 2 * .82, .10)), latR = Math.sqrt(Math.max(1 - Math.min(Math.abs(Fxr) / Math.max(capR, 1), 1.2) ** 2 * .72, .12)) * (this.hand ? .62 : 1);
    Fyf = -capF * fy(aF, s.stiffF, 1.42) * latF; Fyr = -capR * fy(aR, s.stiffR, 1.38) * latR;
    // --- integrate in the car frame
    const cs = Math.cos(this.st), sn = Math.sin(this.st); const slF = contact ? ((gh[0] + gh[1] - gh[2] - gh[3]) / (2 * this.L)) : 0, slL = contact ? ((gh[0] + gh[2] - gh[1] - gh[3]) / (4 * this.tr)) : 0; const on = contact ? 1 : 0;
    const res = this.drag * u * spd + on * this.roll * Math.tanh(u) * (1 + (this.surface ? 7 : 0)) + (this.surface && on ? .35 * this.m * .02 * u * spd * .4 : 0); let Fu = on * (Fxf * cs - Fyf * sn * dir + Fxr) - res - this.m * G * Math.sin(Math.atan(slF)) * on, Fw = on * (Fyf * cs + Fxf * sn + Fyr) - this.m * G * Math.sin(Math.atan(slL)) * on;
    let au = Fu / this.m, aw = Fw / this.m; if (spd < .5 && this.thr < .02 && !this.rev && Math.abs(au) < 2.4 && on) { u *= .9; au = 0; if (this.brk > .1 || spd < .15) { u = 0; } }
    let Mz = on * (this.a * (Fyf * cs + Fxf * sn) - this.b * Fyr); Mz -= this.r * this.Iz * (contact ? .35 + (inp.analog || this.hand ? .5 : .9) * this.assist : .1); let r = this.r + Mz / this.Iz * dt;
    if (contact && spd < 6) { const kin = u * Math.tan(this.st) / this.L, t = 1 - smooth(2, 6, spd); r = lerp(r, kin, t * .35); w = lerp(w, kin * this.b, t * .35); }
    this.ax = damp(this.ax, au, 12, dt); this.ay = damp(this.ay, aw, 12, dt); u += au * dt; w += aw * dt; this.r = clamp(r, -4.5, 4.5);
    this.vx = u * sy + w * cy; this.vz = u * cy - w * sy; this.yaw += this.r * dt; this.x += this.vx * dt; this.z += this.vz * dt;
    // --- body heave, pitch and roll (weight transfer acts through the springs)
    this.vy += (sum / this.m - G) * dt; this.vy = clamp(this.vy, -45, 14); this.y += this.vy * dt; const hh = this.hcg, hr = Math.min(hh * s.body, .56 * this.tr / s.grip); tp -= on * this.m * au * hh * s.dive; tr += on * this.m * aw * hr; this.pr += tp / this.Ip * dt; this.rr += tr / this.Ir * dt; this.pr *= 1 - 1.2 * dt; this.rr *= 1 - 2.2 * dt; this.pitch += this.pr * dt; this.rollA += this.rr * dt;
    if (!contact) { this.pr = damp(this.pr, -this.pitch * 1.2, 2, dt); this.rr = damp(this.rr, -this.rollA * 2, 3, dt); } if (Math.abs(this.pitch) > .62) { this.pitch = clamp(this.pitch, -.62, .62); this.pr *= -.2; } if (Math.abs(this.rollA) > .5) { this.rollA = clamp(this.rollA, -.5, .5); this.rr *= -.2; }
    const mg = Math.max(...gh.map((h, i) => h - (W[i][0] * Math.sin(this.rollA) - W[i][1] * Math.sin(this.pitch)))) ; if (contact && this.y < mg - .16) { this.y = mg - .16; if (this.vy < 0) this.vy = 0; } if (this.y < gsum / 4 - 1.2) { this.y = gsum / 4; this.vy = 0; }
    // --- wheels
    const we = u / this.rw; for (let i = 0; i < 4; i++) { const rear = i > 1; let t = we; if (rear && this.hand) t = 0; else if (rear ? s.awd < 1 : s.awd > .3) t += this.spin * 45 * Math.sign(drive || 1) * (rear ? 1 : .5); if (this.brk > .95 && !this.assist) t *= .3; this.wheelW[i] = damp(this.wheelW[i], t, 25, dt); }
    this.steerVis = this.st; this.collide();
    // --- energy
    if (this.nitroOn) this.nitro = Math.max(0, this.nitro - dt / 4.2); else this.nitro = Math.min(1, this.nitro + dt * (.055 + (Math.abs(aR) > .18 && spd > 9 ? .16 : 0)));
    this.boost = damp(this.boost, this.nitroOn ? 1 : 0, this.nitroOn ? 7 : 4, dt); if (this.y < -1.4 && this.w.terrain.height(this.x, this.z) < -.9) this.events.push({ t: 'water' });
    this.safeT += dt; if (this.safeT > 1 && !this.surface && contact === 4 && spd > 3) { this.safeT = 0; const q = this.q[0]; if (q.road) this.safe = { x: this.x, y: this.y, z: this.z, yaw: this.yaw }; }
  }
  rest() { return .085; }
  sus0(lx, lz) { return lx * Math.sin(this.rollA) - lz * Math.sin(this.pitch); }
  axMu(i) { let m = 0; for (const k of [i, i + 1]) { const s = this.q[k].surf; m += s === 0 ? 1 - .20 * this.w.tex.uWet.value : s === 2 ? .74 : .60 * this.s.offroad; } return m / 2; }
  surfMu() { return this.q[0].surf === undefined ? 1 : this.axMu(0); }
  engine(u, dt, inp) {
    const s = this.s, v = Math.abs(u); if (this.rev) { this.gear = -1; const vm = 14; this.rpm = damp(this.rpm, clamp(s.idle + v / vm * (s.red - s.idle), s.idle, s.red), 10, dt); this.nitroOn = false; return -this.thr * this.m * 4.2 * clamp(1.15 - v / vm, 0, 1); } if (this.gear < 1) this.gear = 1;
    const wheelRpm = g => v / this.ratio[g - 1] * s.red; let r = wheelRpm(this.gear); this.shiftT = Math.max(0, this.shiftT - dt); this.shiftHold = Math.max(0, (this.shiftHold || 0) - dt);
    if (this.contact && this.shiftHold <= 0 && !s.electric) { const up = lerp(.66, .985, this.thr), n = this.gears; if (r > s.red * up && this.gear < n && this.spin < .5) { this.gear++; this.shiftT = s.shift; this.shiftHold = .45; this.events.push({ t: 'up' }); } else if (this.gear > 1 && wheelRpm(this.gear - 1) < s.red * lerp(.50, .80, this.thr)) { this.gear--; this.shiftHold = .30; this.shiftT = s.shift * .5; this.events.push({ t: 'down' }); } } r = wheelRpm(this.gear);
    const launch = this.thr * .42 * (1 - smooth(0, 9, v)); const tgt = clamp(Math.max(r + this.spin * s.red * .22, s.idle + launch * s.red * (this.brk > .5 || v < 6 ? 1 : .5)), s.idle, s.red * 1.01); this.rpm = damp(this.rpm, tgt, this.shiftT > 0 ? 22 : 13, dt);
    this.nitroOn = inp.nitro && this.nitro > .02 && this.thr > .1 && this.contact > 0 && (this.nitroLock ? !(this.nitroLock = this.nitro < .15) : true); if (this.nitro <= .02) this.nitroLock = true;
    const x = this.rpm / s.red, P = s.kw * 1000 * .86 * (s.electric ? 1 : clamp(s.curve[0] + s.curve[1] * x + s.curve[2] * x * x, .15, 1.02)), F = Math.min(P / Math.max(v, 3), s.kw * 1000 * .86 / s.vLow); let out = this.thr * F; if (this.shiftT > 0) out *= .12; if (this.thr < .05 && v > 2) out -= this.m * (s.electric ? .9 : .45) * Math.min(1, x); if (this.nitroOn || this.boost > .02) out += this.boost * this.thr * (this.m * 5.6 * (1 - .55 * smooth(0, s.top / 3.6 * 1.18, v))); return out;
  }
  // ---------- contacts
  hit(nx, nz, depth, px, pz, e = .12, mu = .25, ov = null) { // push car along n, impulse at world point
    this.x += nx * depth; this.z += nz * depth; const rx = px - this.x, rz = pz - this.z, vx = this.vx + this.r * rz - (ov ? ov.vx : 0), vz = this.vz - this.r * rx - (ov ? ov.vz : 0), vn = vx * nx + vz * nz; if (vn >= 0) return 0; const im = 1 / this.m, ii = 1 / (this.Iz * 1.6), rn = rz * nx - rx * nz, om = ov ? 1 / ov.m : 0, j = -(1 + e) * vn / (im + om + rn * rn * ii); this.vx += j * nx * im; this.vz += j * nz * im; this.r += rn * j * ii;
    this.jolt(j * nx * im, j * nz * im); const tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = clamp(-vt / (im + om), -mu * j, mu * j); this.vx += jt * tx * im; this.vz += jt * tz * im; const rt = rz * tx - rx * tz; this.r += rt * jt * ii * .4; if (ov) { ov.jx = -(j * nx + jt * tx); ov.jz = -(j * nz + jt * tz); } if (-vn > .6) this.events.push({ t: 'hit', v: -vn, dv: j * im, dx: j * nx * im, dz: j * nz * im, x: px, z: pz, nx, nz, vt: Math.abs(vt), mu, wx: this.vx, wz: this.vz }); else if (Math.abs(vt) > 3) this.events.push({ t: 'scrape', v: Math.abs(vt), x: px, z: pz, nx, nz }); return -vn;
  }
  box() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), o = (this.hf - this.hr) / 2 - this.zoff; return { x: this.x + s * o, z: this.z + c * o, ux: s, uz: c, hw: (this.hf + this.hr) / 2, hd: this.hw }; }
  collide() {
    const b = this.box(), roads = this.w.roads, cor = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, d]) => [b.x + b.ux * b.hw * a - b.uz * b.hd * d , b.z + b.uz * b.hw * a + b.ux * b.hd * d * -1]);
    const c = roads.query(this.x, this.z, this.y, this.qc); if (c.road) { const r = c.road, lim = r.half + railOff - .04, inside = Math.abs(c.lat) < lim, hwy = r.type === 'hwy'; let wL = 0, wR = 0; for (const [px, pz] of cor) { const lat = c.lat + (px - this.x) * c.nx + (pz - this.z) * c.nz, side = lat > 0 ? 1 : -1, al = (px - this.x) * c.tx + (pz - this.z) * c.tz, ii = r.closed ? (c.i + Math.round(al / r.step) + r.n) % r.n : clamp(c.i + Math.round(al / r.step), 0, r.n - 1), f = side > 0 ? r.railL[ii] : r.railR[ii]; if (Math.abs(this.y - c.y) > 3) continue;
        const L2 = f === 2 ? r.half + .24 : f === 3 ? r.half + 1.35 : lim; if (f && (inside || f > 1)) { const d = Math.abs(lat) - L2; if (d > 0 && d < 5) { if (side > 0 ? d > wL : d > wR) { side > 0 ? wL = d : wR = d; const v = this.hit(-c.nx * side, -c.nz * side, d, px, pz, .10, .10); if (v > 0) this.align(c, r); } } } else if (f === 1 && !inside) { const d = lim + .15 - Math.abs(lat); if (d > 0 && d < 3 && Math.sign(lat) === Math.sign(c.lat)) this.hit(c.nx * side, c.nz * side, d, px, pz, .1, .12); }
        if (hwy && !r.open[c.i]) { const cs = c.lat > 0 ? 1 : -1, d = .33 - lat * cs; if (d > 0 && d < 3) { const v = this.hit(c.nx * cs, c.nz * cs, d, px, pz, .1, .08); if (v > 0) this.align(c, r); } } } }
    const test = o => { if (o.car) return; if (o.y1 !== undefined && (this.y > o.y1 || this.y + 1.2 < o.y0)) return; if (o.r !== undefined) this.circle(b, o.x, o.z, o.r, o); else this.obb(b, o); }; for (const o of this.w.st.near(this.x, this.z)) test(o); if (this.surface || Math.abs(this.qc.lat ?? 99) > 4) this.w.forest.trunks(this.x, this.z, (x, z, r, y) => { if (Math.abs(y - this.y) < 5) this.circle(b, x, z, r); });
  }
  align(c, r) { const h = Math.atan2(c.tx, c.tz); let d = (this.yaw - h) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; this.r = lerp(this.r, -d * 3.2, .22); void r; }
  circle(b, x, z, r) { const dx = x - b.x, dz = z - b.z, u = dx * b.ux + dz * b.uz, v = dx * b.uz - dz * b.ux; if (Math.abs(u) > b.hw + r || Math.abs(v) > b.hd + r) return; const cu = clamp(u, -b.hw, b.hw), cv = clamp(v, -b.hd, b.hd); let nu = cu - u, nv = cv - v, d = Math.hypot(nu, nv), dep; if (d > r) return; if (d < 1e-4) { const pu = b.hw - Math.abs(u), pv = b.hd - Math.abs(v); if (pu < pv) { nu = -Math.sign(u); nv = 0; dep = pu + r; } else { nu = 0; nv = -Math.sign(v); dep = pv + r; } } else { nu /= d; nv /= d; dep = r - d; } this.hit(nu * b.ux + nv * b.uz, nu * b.uz - nv * b.ux, dep, b.x + cu * b.ux + cv * b.uz, b.z + cu * b.uz - cv * b.ux, .08, .35); }
  obb(b, o) { if (o.hw === undefined || (o.y !== undefined && Math.abs(o.y - this.y) > 2.5)) return; const c = this._o ||= {}; if (overlap(b, o, c, this.vx, this.vz)) this.hit(c.nx, c.nz, c.dep, c.px, c.pz, .15, .3); }
}

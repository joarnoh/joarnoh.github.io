// Bot-AI: kijken, reageren, richten, schieten in salvo's, zijwaarts bewegen en routes lopen over het navigatienet.
import * as THREE from '../lib/three.module.min.js';
import { WEAPONS, LEVELS, GEAR } from './config.js';
import { Nerve } from './nerve.js';
const V = new THREE.Vector3(), E = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Brain {
  constructor(game, f, level) { this.g = game; this.f = f; this.L = typeof level === 'object' ? level : LEVELS[level]; this.skill = rnd(.85, 1.2); this.N = new Nerve(this, this.L.dmg); this.reset(); }
  reset() { Object.assign(this, { path: [], pi: 0, target: null, seen: 0, think: rnd(0, .2), last: null, lastT: 0, strafe: 1, sT: 0, burst: 0, wait: 0, ex: 0, ey: 0, eT: 0, stuck: 0, tries: 0, freeT: 0, goalT: 0, crouchT: 0, alert: 0, idle: 0, gearT: rnd(3, 9) }); this.sp = this.f.p.clone(); this.N?.born(); }
  hear(p) { if (this.mate) return; if (this.post && this.hold && !this.target) { this.look = Math.atan2(-(p.x - this.f.p.x), -(p.z - this.f.p.z)); this.alert = 5; return; } if (!this.target) { this.last = p.clone(); this.lastT = 6; this.path = []; } }
  hurtBy(a, d = 0) { this.N.scare(.12 + d * .0075, a?.p, 'hit'); if (!this.target && a) { this.alert = 1.2; this.hear(a.p); this.look = Math.atan2(-(a.p.x - this.f.p.x), -(a.p.z - this.f.p.z)); } }

  perceive() {
    const g = this.g, f = this.f; let best = null, bs = 1e9; const eye = f.eye(E); if (f.blind > .45) { this.target = null; return; }
    for (const o of g.fighters) {
      if (!o.alive || o.team === f.team || o.civ || o.surr || o.safe > 0) continue;
      const dx = o.p.x - f.p.x, dz = o.p.z - f.p.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(-dx, -dz) - f.yaw));
      if (off > (this.target === o || this.alert > 0 ? 2.6 : 1.05) && d > 3) continue;
      if (g.raid && !this.mate && d > (this.alert > 0 || this.target === o ? 40 : 26)) continue;
      const s = d - (o === this.target ? 6 : 0); if (s > bs) continue;
      if (g.hazy(eye, V.set(o.p.x, o.p.y + o.h * .7, o.p.z))) continue;
      if (g.world.sees(eye, V.set(o.p.x, o.p.y + o.h * .62, o.p.z)) || g.world.sees(eye, V.set(o.p.x + o.ox, o.p.y + o.h * .92, o.p.z + o.oz))) { best = o; bs = s; }
    }
    if (best !== this.target) { if (best) { const N = this.N, d = best.p.distanceTo(f.p); this.seen = this.alert > 0 || this.lastT > 0 ? 0 : -rnd(.04, .30) * (1.4 - N.nerve); if (d < 6 && this.alert <= 0) N.scare(.14, best.p); if (Math.random() < .5) { N.say('contact'); this.shout(best); } this.burst = 0; this.wait = 0; this.ex = rnd(-1, 1) * .16; this.ey = rnd(-1, 1) * .08; } else if (this.target) { this.last = this.target.p.clone(); this.lastT = 7; this.path = []; } this.target = best; }
    if (best) best.spotted = Math.max(best.spotted, .3);
  }

  // others of the team within earshot turn to where the enemy was seen
  shout(o) { const g = this.g, f = this.f, r = g.raid ? 8 : 15; for (const q of g.fighters) if (q !== f && q.brain && q.alive && !q.surr && q.team === f.team && !q.brain.target && !q.brain.mate && q.p.distanceTo(f.p) < r && Math.random() < .5 - this.N.fear * .3) q.brain.hear(o.p); }

  goal() {
    const w = this.g.world, n = w.nav; let to;
    if (this.post || this.mate) { // missions: guards keep their place, team mates stay with a player
      if (this.post) to = this.lastT > 0 && this.last && !this.hold ? this.last : this.post.p;
      else { const L = this.g.fighters.filter(o => o.human && o.alive && !o.gone), b = L[this.f.id % (L.length || 1)] || this.f, k = this.f.id % 2 ? 1 : -1; this.boss = b; to = V.set(b.p.x + Math.cos(b.yaw) * k * .7 + Math.sin(b.yaw) * 1.7, b.p.y, b.p.z - Math.sin(b.yaw) * k * .7 + Math.cos(b.yaw) * 1.7).clone(); }
      this.path = w.path(this.f.p, to); this.pi = this.tries ? 0 : 1; this.goalT = this.mate ? 1.1 : 14; return;
    }
    let hill = false; const S = this.g.teamScore, mine = this.f.team, gap = this.g.mode.hill ? S[1 - mine] - S[mine] : 0; // whoever is behind goes for the centre with more people, whoever is ahead spreads out
    if (this.g.mode.hill && Math.random() < Math.min(.95, Math.max(.45, .68 + gap * .011)) && Math.hypot(this.f.p.x, this.f.p.z) > 5) { const a = rnd(0, 6.28), r = rnd(2.5, this.g.mode.hill - .8); to = V.set(Math.cos(a) * r, 0, Math.sin(a) * r).clone(); hill = true; }
    else if (this.lastT > 0 && this.last) to = this.last;
    else if (Math.random() < .55) { // richting een tegenstander, maar niet precies
      const es = this.g.fighters.filter(o => o.alive && o.team !== this.f.team);
      if (es.length) { const o = es[Math.random() * es.length | 0]; to = V.set(o.p.x + rnd(-9, 9), o.p.y, o.p.z + rnd(-9, 9)).clone(); }
    }
    this.push = hill;
    if (!to) { const hi = n.high ||= n.good.filter(i => n.Y[i] > 2); to = hi.length && Math.random() < .3 ? hi[Math.random() * hi.length | 0] : n.good[Math.random() * n.good.length | 0]; }
    this.path = w.path(this.f.p, to); this.pi = this.tries ? 0 : 1; this.goalT = 14;
  }

  update(dt) {
    const f = this.f, g = this.g, w = WEAPONS[f.weapon], L = this.L, N = this.N, F = N.fear; if (f.surr) { f.want.x = f.want.z = 0; f.jump = f.trigger = f.ads = f.sprint = false; f.crouch = true; f.pitch *= .9; return; } f.want.x = f.want.z = 0; f.jump = false; f.trigger = false;
    this.think -= dt; this.lastT -= dt; this.goalT -= dt; this.alert -= dt;
    if (this.think <= 0) { this.think = rnd(.11, .19); this.perceive(); }
    const t = this.target; let mx = 0, mz = 0, yaw = f.yaw, pitch = 0, sprint = false;

    if (t && t.alive) {
      this.seen += dt; f.eye(E); const d = Math.hypot(t.p.x - E.x, t.p.z - E.z);
      this.eT -= dt; if (this.eT <= 0) { this.eT = rnd(.18, .42); const e = L.err * this.skill * (1 + F * 1.7) * (1 + (t.v.length() > 4.8 ? .5 : 0)) * Math.max(.35, 1.5 - this.seen * .4); this.tx = rnd(-e, e); this.ty = rnd(-e, e) * .6; }
      this.ex += ((this.tx || 0) - this.ex) * Math.min(1, dt * 6); this.ey += ((this.ty || 0) - this.ey) * Math.min(1, dt * 6);
      yaw = Math.atan2(-(t.p.x + t.ox * .7 - E.x), -(t.p.z + t.oz * .7 - E.z)) + this.ex; pitch = Math.atan2(t.p.y + t.h * .66 - E.y, d) + this.ey;
      const off = Math.abs(wrap(yaw - f.yaw));
      this.wait -= dt;
      if (this.seen > L.react * this.skill * (1 + F * .6) && off < (F > .8 ? .34 : .14) && this.wait <= 0 && d < (w.pellets ? 17 : 75) && !g.friendInLine(f)) { f.trigger = true; if (this.burst <= 0) this.burst = w.auto ? rnd(...L.burst) * (F > .7 ? 2.2 : 1) | 0 : 1; }
      // zijwaarts bewegen en afstand houden
      this.sT -= dt; if (this.sT <= 0 || f.blocked) { this.sT = rnd(.5, 1.5); this.strafe = Math.random() < .15 ? 0 : Math.random() < .5 ? 1 : -1; if (d < 14 && Math.random() < .12) f.jump = true; if (Math.random() < .22) this.crouchT = rnd(.6, 1.4); }
      const ux = (t.p.x - f.p.x) / (d || 1), uz = (t.p.z - f.p.z) / (d || 1), fwd = this.post ? 0 : d > w.near + 4 ? .7 : d < w.near - 3 ? -.7 : 0;
      mx = -uz * this.strafe * .85 + ux * fwd; mz = ux * this.strafe * .85 + uz * fwd; f.ads = d > 9;
      // Control: whoever is on the way to the centre keeps going while shooting, instead of stopping at the first enemy
      if (this.push && g.mode.hill && d > 4 && !g.inHill(f.p) && this.pi < this.path.length) { const n = g.world.nav, i = this.path[this.pi], x = n.X[i] - f.p.x, z = n.Z[i] - f.p.z, l = Math.hypot(x, z) || 1; if (l < .5 && Math.abs(n.Y[i] - f.p.y) < 1.3) this.pi++; else if (f.blocked && n.Y[i] > f.p.y + .56) f.jump = true; mx = x / l + mx * .3; mz = z / l + mz * .3; this.crouchT = 0; }
    } else {
      f.ads = false; this.burst = 0;
      const still = this.mate ? this.boss && this.boss.p.distanceTo(f.p) < 2.6 : this.post && this.lastT <= 0 && Math.hypot(this.post.p.x - f.p.x, this.post.p.z - f.p.z) < 1; if (still) { this.path = []; yaw = this.mate ? this.boss.yaw + (f.id % 2 ? .5 : -.5) : this.post.yaw + Math.sin(g.time * .5 + f.id * 2) * .45; }
      if (!still && !(this.rest > g.raid?.t) && (this.pi >= this.path.length || this.goalT <= 0)) { if (this.lastT > 0 && this.last && Math.hypot(this.last.x - f.p.x, this.last.z - f.p.z) < 2.5) this.lastT = 0; if (!(this.idle > g.time) && g.budget-- > 0) { this.goal(); this.idle = this.path.length ? 0 : g.time + .25; } } // no way there: let the others go first
      const n = g.world.nav;
      if (this.pi < this.path.length) {
        let i = this.path[this.pi], dx = n.X[i] - f.p.x, dz = n.Z[i] - f.p.z, d = Math.hypot(dx, dz);
        if (d < .42 && Math.abs(n.Y[i] - f.p.y) < 1.3) { this.pi++; }
        if (d > .01) { mx = dx / d; mz = dz / d; }
        this.held = f.blocked ? (this.held || 0) + dt : 0; if (f.blocked && (n.Y[i] > f.p.y + .56 || this.held > .2)) { f.jump = true; this.held = 0; } // a ledge between two points of the route: over it
        const q = this.path[Math.min(this.path.length - 1, this.pi + 3)]; yaw = Math.atan2(-(n.X[q] - f.p.x), -(n.Z[q] - f.p.z));
        sprint = this.path.length - this.pi > 7 && this.lastT <= 0 && F < .3; if (this.mate && this.path.length - this.pi < 2) yaw = this.boss.yaw;
      } else if (!still) yaw += Math.sin(g.time * .9 + f.id) * dt;
      if (this.alert > 0 && this.look !== undefined) yaw = this.look; else if (F > .25) yaw += Math.sin(g.time * 1.7 + f.id * 3) * F * .7; // looks over both shoulders
      if (F > .3 && !this.mate) { mx *= .62; mz *= .62; }
      if (f.ammo < w.mag * .45) g.reload(f);
    }
    // fear has the last word about the legs
    const m = this.m ||= {}; Object.assign(m, { x: mx, z: mz, yaw, sprint, crouch: false, fire: false, cower: false }); const taken = N.update(dt, t, m); mx = m.x; mz = m.z; sprint = m.sprint; if (taken && !(m.fire && t)) { yaw = m.yaw; if (!t) pitch = 0; f.trigger = false; f.ads = false; } f.cower = m.cower; f.fear = N.fear; if (f.surr) return;
    if (f.hp < 35) { mx *= .8; mz *= .8; sprint = false; }
    if (!taken || N.at) this.gear(dt, t);
    // vastgelopen: nieuwe route
    this.stuck += dt; if (this.stuck > 1.1) { if (taken && (mx || mz) && this.sp.distanceTo(f.p) < .45) { N.mode = ''; N.cd = 2; } if ((mx || mz) && this.sp.distanceTo(f.p) < .45) { f.jump = true; this.path = []; this.lastT = 0; this.strafe *= -1; this.tries = (this.tries || 0) + 1; if (this.tries > 1) { this.freeT = .35; this.freeA = Math.random() * 6.28; } } else this.tries = 0; this.sp.copy(f.p); this.stuck = 0; }
    if ((this.freeT -= dt) > 0) { mx = Math.cos(this.freeA); mz = Math.sin(this.freeA); } // even los van de hoek stappen
    this.crouchT -= dt; f.crouch = !!t && this.crouchT > 0 && !taken || m.crouch;
    const turn = L.turn * dt, dy = wrap(yaw - f.yaw); f.yaw = wrap(f.yaw + Math.max(-turn, Math.min(turn, dy * Math.min(1, dt * 14)))); f.pitch += (pitch - f.pitch) * Math.min(1, dt * 10);
    // elkaar niet in de weg lopen
    for (const o of g.fighters) if (o !== f && o.alive) { const dx = f.p.x - o.p.x, dz = f.p.z - o.p.z, d = Math.hypot(dx, dz); if (d < .85 && d > .01 && Math.abs(f.p.y - o.p.y) < 1.5) { mx += dx / d * .8; mz += dz / d * .8; } }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    f.want.x = mx; f.want.z = mz; f.sprint = sprint;
  }
  // grenades towards the last known spot, healing and plates when it is quiet, smoke when in trouble
  gear(dt, t) {
    const f = this.f, g = this.g; if ((this.gearT -= dt) > 0 || f.use || f.rl >= 0) return; this.gearT = rnd(.5, 1.1);
    if (!t) {
      if (f.tac === 'med' && f.tacN > 0 && f.hp < 55 && f.hurtT > 1) { g.use(f, 'med'); this.gearT = 5; return; } if (f.tac === 'plate' && f.tacN > 0 && f.armor <= 0 && f.hurtT > 2.5) { g.use(f, 'plate'); this.gearT = 7; return; }
      if (this.last && this.lastT > 3.5) { const d = Math.hypot(this.last.x - f.p.x, this.last.z - f.p.z), k = f.tac === 'flash' && f.tacN > 0 && Math.random() < .6 ? 'flash' : f.nades > 0 ? 'frag' : null; if (k && d > 8 && d < 21 && Math.random() < .3 + this.L.dmg * .35 && !g.fighters.some(o => o !== f && o.alive && o.team === f.team && o.p.distanceTo(this.last) < 7)) { this.aimAt = { x: this.last.x, z: this.last.z, y: this.last.y }; g.use(f, k, this.aimAt); this.gearT = rnd(8, 16); } }
    } else if (f.tac === 'smoke' && f.tacN > 0 && f.hp < 45 && Math.random() < .5) { const d = Math.hypot(t.p.x - f.p.x, t.p.z - f.p.z), k = Math.min(.5, 5 / (d || 1)); g.use(f, 'smoke', { x: f.p.x + (t.p.x - f.p.x) * k, z: f.p.z + (t.p.z - f.p.z) * k, y: f.p.y }); this.gearT = rnd(9, 14); }
  }
  fired() { if (--this.burst <= 0) this.wait = rnd(...this.L.pause) * (this.N.fear > .7 ? .5 : 1 + this.N.fear * .5) * (WEAPONS[this.f.weapon].auto ? 1 : 1.3); }
}

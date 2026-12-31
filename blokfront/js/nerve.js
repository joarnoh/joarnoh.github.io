// Nerves of the bots: courage, fear, and what people do with it. Kept apart from the shooting in bots.js.
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pick = a => a[Math.random() * a.length | 0];
const LINES = {
  hit: ["I'm hit!", "I've been hit!", "Agh, I'm bleeding!"], pinned: ["I'm pinned down!", 'Too much fire!', "I can't get my head up!"], run: ['Get me out of here!', 'Falling back!', "I can't do this!"],
  down: ['Man down!', "We've lost one!", 'No, no, no!'], contact: ['Contact!', 'There he is!', 'Enemy, right there!'], nade: ['Grenade!', 'Grenade, move!'], reload: ['Reloading, cover me!', "I'm out!"],
  give: ["Don't shoot! I give up!", "Okay, okay! I'm done!", "Please, don't shoot!"], got: ['Got one!', 'He went down!'], what: ['What was that?', 'Did you hear that?'], calm: ['Okay. Breathe.', 'Still in one piece.'],
};
export class Nerve {
  constructor(brain, dmg) { this.b = brain; this.dmg = dmg; this.born(); }
  // everyone is made differently: courage follows the level of the bots, and some freeze where others run
  born() { const k = this.b.mate ? .85 : .16 + this.dmg * .62; this.nerve = clamp(k + rnd(-.2, .2), .08, .97); this.kind = Math.random(); this.rest(); }
  rest() { Object.assign(this, { fear: 0, since: 9, src: null, stun: 0, duck: 0, mode: '', left: 0, node: -1, cd: rnd(0, 2), froze: 0, asked: 0, nade: 0, at: false, sayT: 0, quiet: 0 }); }
  get level() { return this.fear; }
  say(k) { this.b.g.say(this.b.f, pick(LINES[k]), k); }
  // something frightening: how bad, and where it came from
  scare(x, p, k) {
    const f = this.b.f; if (f.surr || !f.alive) return; const calm = this.since > 2.5, d = x * (1.42 - this.nerve); this.fear = Math.min(1, this.fear + d); this.since = 0; if (p) (this.src ||= p.clone()).copy(p);
    if (calm && d > .06) { this.stun = Math.max(this.stun, rnd(.10, .38) * (1.35 - this.nerve)); this.duck = Math.max(this.duck, rnd(.4, 1)); if (!this.b.target && k !== 'hit') f.char.flinch('chest', Math.random() < .5 ? -1 : 1, false); }
    if (this.fear > .72 && this.kind > .72 && this.froze <= 0 && this.b.g.time > 0) { this.froze = 12; this.stun = rnd(.7, 1.5); this.duck = this.stun + .6; } // rooted to the spot
    if (k === 'hit') this.say('hit'); else if (k === 'down') this.say('down'); else if (this.fear > .6 && Math.random() < .3) this.say('pinned'); else if (calm && k === 'blast' && Math.random() < .5) this.say('what');
  }
  proud() { this.fear = Math.max(0, this.fear - .3); if (Math.random() < .5) this.say('got'); }
  // a place nearby where the threat cannot see you; far = as far away as possible, for running
  shelter(P, far) {
    const { g, f } = this.b, w = g.world, n = w.nav, L = [], lo = far ? 8 : 0, hi = far ? 24 : 9.5, ex = P.x, ez = P.z, d0 = Math.hypot(ex - f.p.x, ez - f.p.z);
    for (const i of n.good) { const d = Math.hypot(n.X[i] - f.p.x, n.Z[i] - f.p.z); if (d < lo || d > hi || Math.abs(n.Y[i] - f.p.y) > (far ? 3.4 : 1.2)) continue; const e = Math.hypot(n.X[i] - ex, n.Z[i] - ez); if (e < d0 - (far ? 0 : 2.5) || e < 3) continue; L.push([far ? -e + d * .3 + Math.random() * 6 : d - e * .25 + Math.random() * 2.5, i]); }
    L.sort((a, b) => a[0] - b[0]); const A = this.A ||= P.clone(), B = this.B ||= P.clone(); A.set(ex, P.y + 1.55, ez);
    for (let k = 0; k < Math.min(L.length, 16); k++) { const i = L[k][1]; if (!w.sees(A, B.set(n.X[i], n.Y[i] + 1.0, n.Z[i]))) return i; } return far && L.length ? L[0][1] : -1;
  }
  go(mode, P, t) {
    const b = this.b; if (b.g.budget-- <= 0) return false; const i = this.shelter(P, mode === 'run'); if (i < 0) return false; const path = b.g.world.path(b.f.p, i); if (!path.length || path.length > (mode === 'run' ? 60 : 26)) return false;
    this.mode = mode; this.path = path; this.pi = path.length > 1 ? 1 : 0; this.left = t; this.at = false; this.trip = 5; if (mode === 'run') this.say('run'); else if (b.f.rl >= 0 && Math.random() < .5) this.say('reload'); return true;
  }
  stop() { const b = this.b; this.mode = ''; this.cd = rnd(3, 7) * (.7 + this.nerve * .6); if (this.src) { b.last = this.src.clone(); b.lastT = 5; b.path = []; } }
  // guards who stand alone and face a rifle may give up
  yields(t) {
    const { g, f } = this.b; if (!g.raid || this.b.mate || !g.host || this.fear < .8 || (this.asked -= .15) > 0) return false; this.asked = .6; const o = t || g.fighters.find(q => q.team === 0 && q.alive && !q.gone && q.p.distanceTo(f.p) < 8); if (!o || o.p.distanceTo(f.p) > 9 || Math.abs(o.p.y - f.p.y) > 1.5) return false;
    if (g.fighters.some(q => q !== f && q.team === f.team && q.alive && !q.surr && q.p.distanceTo(f.p) < 9)) return false; if (!t && !g.world.sees(o.eye(this.A ||= o.p.clone()), (this.B ||= o.p.clone()).set(f.p.x, f.p.y + 1.1, f.p.z))) return false;
    if (Math.random() > .62 * (1.2 - this.nerve)) return false; g.raid.yield(f); g.net?.send('y', f.id); this.say('give'); return true;
  }
  // called every step. Fills m = { x, z, yaw, sprint, crouch, fire } and says whether fear has taken over the legs
  update(dt, t, m) {
    const b = this.b, { f, g } = b, near = this.fear > .02 && (this.nearT = (this.nearT || 0) - dt) <= 0; this.since += dt; this.cd -= dt; this.froze -= dt; this.sayT -= dt;
    if (near) { this.nearT = .5; this.mates = g.fighters.filter(q => q !== f && q.alive && q.team === f.team && !q.surr && q.p.distanceTo(f.p) < 7).length; }
    this.fear = Math.max(f.hp < 40 ? .34 * (1.35 - this.nerve) : 0, this.fear - dt * (.05 + .10 * this.nerve) * (this.since < 1.5 ? .25 : 1) * (this.mates ? 1.5 : 1)); if (this.fear < .12 && this.was > .55) { this.was = 0; if (Math.random() < .5) this.say('calm'); } this.was = Math.max(this.was || 0, this.fear);
    const F = this.fear, P = t ? t.p : this.src;
    // a grenade rolls up: away from it, whatever else was going on
    if ((this.nade -= dt) <= -.2) { this.nade = 0; const q = g.nades.find(n => n.k !== 'flash' && n.k !== 'smoke' && n.t < 2.2 && n.t > .15 && n.m.position.distanceTo(f.p) < 6); if (q) { if (this.seenN !== q) { this.seenN = q; this.nd = rnd(.12, .4) * (1.3 - this.nerve); if (Math.random() < .7) this.say('nade'); } else if ((this.nd -= .2) <= 0) { this.nade = Math.min(1.3, q.t + .15); this.from = q.m.position.clone(); } } }
    if (this.nade > 0 && this.from) { const x = f.p.x - this.from.x, z = f.p.z - this.from.z, d = Math.hypot(x, z) || 1; m.x = x / d; m.z = z / d; m.yaw = Math.atan2(-m.x, -m.z); m.sprint = true; this.fear = Math.min(1, F + dt * .25); return true; }
    if (this.stun > 0) { this.stun -= dt; m.x = m.z = 0; m.crouch = this.duck > 0; this.duck -= dt; if (this.src && !t) m.yaw = Math.atan2(-(this.src.x - f.p.x), -(this.src.z - f.p.z)); return true; }
    this.duck -= dt; if (this.duck > 0) m.crouch = true;
    if (this.asked > 0 || F > .8) if (g.think !== 0 && (this.askT = (this.askT || 0) - dt) <= 0) { this.askT = .15; if (this.yields(t)) return true; }
    if (!this.mode && this.cd <= 0 && P) {
      const pressed = this.since < 2.2 && F > .34 + this.nerve * .34, dry = t && f.rl >= 0 && this.nerve < .92, weak = t && f.hp < 38 && this.nerve < .9;
      if (F > .82 && this.kind < .5 && this.since < 2) { if (!this.go('run', P, rnd(2.6, 4.6))) this.cd = .7; } else if (pressed || dry || weak) { if (!this.go('hide', P, rnd(1.3, 2.8) * (1 + F * .8))) this.cd = .8; }
    }
    if (!this.mode) return false;
    const n = g.world.nav, d = t ? Math.hypot(t.p.x - f.p.x, t.p.z - f.p.z) : 99; if ((this.trip -= dt) < 0 && !this.at || this.at && t && d < 7 && f.rl < 0) { this.stop(); return false; } // cornered: fight
    if (!this.at) {
      const i = this.path[this.pi]; if (i === undefined) { this.at = true; } else {
        const x = n.X[i] - f.p.x, z = n.Z[i] - f.p.z, q = Math.hypot(x, z); if (q < .42 && Math.abs(n.Y[i] - f.p.y) < 1.3) this.pi++; m.x = q > .01 ? x / q : 0; m.z = q > .01 ? z / q : 0; if (f.blocked && n.Y[i] > f.p.y + .56) f.jump = true;
        // the brave walk back while shooting, the frightened turn their back and run
        const back = this.mode === 'hide' && t && f.rl < 0 && this.nerve > .5 && F < .75; if (back) { m.fire = true; m.sprint = false; } else { m.yaw = Math.atan2(-m.x, -m.z); m.sprint = f.hp > 30; m.crouch = false; } return true;
      }
    }
    // behind cover: low, weapon close, listening. Reload, breathe, look out again
    this.left -= dt * (this.since > 1 ? 1 : .35); m.x = m.z = 0; m.crouch = true; m.cower = F > .3; if (P) m.yaw = Math.atan2(-(P.x - f.p.x), -(P.z - f.p.z)) + Math.sin(g.time * 2.1 + f.id) * .25 * F; if (f.ammo < f.w.mag * .7) g.reload(f); if (t && !m.cower) m.fire = true;
    if (this.left <= 0 && f.rl < 0 && !f.use) { this.fear = Math.max(0, F - .15); this.stop(); } return true;
  }
}

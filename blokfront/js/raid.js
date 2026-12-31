// Missions: go through a estate room by room. Doors, charges, hostages and ten missions that keep getting harder.
import * as THREE from '../lib/three.module.min.js';
import { MODELS, Mod } from './models.js';
import { BOT_NAMES } from './config.js';
import * as snd from './audio.js';
export const MISSIONS = [['Knock knock', 'Five armed men on the estate. Clear every building.'], ['Someone home', 'One hostage somewhere. Shoot nobody without a weapon.'], ['Locked in', 'Some doors are locked. Kick them in.'], ['Two at the table', 'Two hostages in two buildings, guards outside.'], ['Hard entry', 'The first steel door. Use a charge.'], ['Body armour', 'They wear plates now.'], ['Crossfire', 'More guns, less time to think.'], ['Three lives', 'Three hostages, guarded closely.'], ['Fortress', 'Steel doors and thirteen defenders.'], ['Last call', 'Everything they have. No mistakes.']];
const N = MISSIONS.length, V = () => new THREE.Vector3(), A = V(), pick = a => a[Math.random() * a.length | 0], ease = (a, n) => a[Math.min(a.length, Math.max(1, n)) - 1];
const FOES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 15], HOST = [0, 1, 1, 2, 1, 2, 2, 3, 2, 3];
export const isRaid = L => L?.mode === 'raid';
// what the game is started with: the number of the mission travels in the place of the match length
export const cfgOf = L => isRaid(L) ? { ...L, map: 'house', time: Math.min(N, Math.max(1, L.mission | 0 || 1)) } : L;
export const levelOf = n => { const k = (n - 1) / (N - 1); return { name: 'Mission ' + n, react: .95 - .65 * k, err: .085 - .055 * k, dmg: .5 + .52 * k, turn: 4.5 + 6.5 * k, burst: [2 + Math.round(3 * k), 5 + Math.round(6 * k)], pause: [.45 - .3 * k, .9 - .55 * k] }; };
// players first, then team mates, hostiles and hostages: [connection, name, team, weapon, finish, outfit]
export function rosterOf(n, humans, help = true) {
  const r = [...humans], names = [...BOT_NAMES].sort(() => Math.random() - .5), guns = n < 3 ? ['swallow', 'donder', 'wesp'] : n < 6 ? ['swallow', 'wesp', 'kestrel', 'donder'] : ['kestrel', 'wesp', 'valk', 'anvil', 'donder', 'swallow', 'tokyo'];
  if (help) while (r.length < 3) r.push([null, names.pop(), 0, pick(['kestrel', 'wesp', 'swallow']), 'staal', 'bouw']);
  for (let i = 0; i < ease(FOES, n); i++) r.push([null, 'Hostile', 1, pick(guns), 'staal', n > 6 ? 'ninja' : pick(['straat', 'ninja'])]); for (let i = 0; i < ease(HOST, n); i++) r.push([null, 'Hostage', 2, 'klik', 'staal', 'civ']); return r;
}

let geo, mats; const TINT = { wood: '#7d7166', lock: '#5d5148', steel: '#69737a' };
export class Raid {
  constructor(game, n) {
    this.g = game; this.n = n; this.won = false; this.over = 0; this.why = ''; this.t = 0; const m = game.world.map; let sd = 91 + n * 577; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    if (!geo) { const s = new Mod(false); MODELS.door[0](s); geo = s.build(['a', 'g', 'e']); mats = {}; for (const k in TINT) mats[k] = new THREE.MeshStandardMaterial({ vertexColors: true, color: TINT[k], roughness: k === 'steel' ? .45 : .7, metalness: k === 'steel' ? .55 : 0 }); }
    const steel = n < 5 ? 0 : n < 7 ? 2 : n < 9 ? 4 : 6, lock = n < 3 ? 0 : Math.min(12, n * 2 - 2), order = m.doors.map((_, i) => i).sort(() => r() - .5);
    this.doors = m.doors.map((d, i) => { const at = order.indexOf(i), kind = at < steel ? 'steel' : at < steel + lock ? 'lock' : 'wood', root = new THREE.Group(), q = new THREE.Mesh(geo, mats[kind].clone()); d.kind = kind; const l = game.world.lumAt(d.x, (d.y || 0) + 1.2, d.z); q.material.color.multiply(A.set(...l).clampScalar(.25, 1.25) && new THREE.Color(A.x, A.y, A.z)); q.scale.set(d.w - .02, .93, 1); q.castShadow = q.receiveShadow = true; root.add(q); root.position.set(d.ax === 'x' ? d.x - d.w / 2 + .01 : d.x, (d.y || 0) + .02, d.ax === 'x' ? d.z : d.z + d.w / 2 - .01); const base = d.ax === 'x' ? 0 : Math.PI / 2; root.rotation.y = base; game.scene.add(root); game.world.shut(i, true); return { i, d, kind, root, base, open: false, a: 0, to: 0, v: 0, hits: 0, fuse: 0 }; });
    this.box = new THREE.Mesh(new THREE.BoxGeometry(.16, .30, .05), new THREE.MeshStandardMaterial({ color: '#c9b98a', roughness: .8 })); this.box.visible = false; game.scene.add(this.box);
  }
  dispose() { for (const d of this.doors) { this.g.scene.remove(d.root); d.root.children[0].material.dispose(); this.g.world?.map.doors && this.g.world.shut(d.i, false); } this.g.scene.remove(this.box); for (const m of this.drops || []) this.g.scene.remove(m); }
  get civs() { return this.g.fighters.filter(f => f.civ); }
  get foes() { return this.g.fighters.filter(f => f.team === 1 && f.alive && !f.surr).length; }
  // everybody gets a place in the house: first the hostages, each with a guard, then the rest spread over the rooms
  post(f) {
    const g = this.g, w = g.world, Z = w.map.zoneA, R = w.map.rooms.filter(r => Math.hypot((r.x0 + r.x1) / 2 - Z[0], (r.z0 + r.z1) / 2 - Z[1]) > 22), n = w.nav, seat = (r, far) => { const L = n.good.filter(i => Math.abs(n.Y[i] - (r.y || 0)) < .3 && n.X[i] > r.x0 + .3 && n.X[i] < r.x1 - .3 && n.Z[i] > r.z0 + .3 && n.Z[i] < r.z1 - .3 && Math.hypot(n.X[i] - r.dx, n.Z[i] - r.dz) > far && !g.fighters.some(o => o !== f && o.home && o.home.distanceTo(A.set(n.X[i], n.Y[i], n.Z[i])) < 1.3)); return L.length ? w.node(pick(L)) : null; };
    if (!this.plan) { // hostages in different buildings; guards go round the buildings, so that none is empty
      const mix = L => L.slice().sort(() => Math.random() - .5), by = {}; for (const r of mix(R)) (by[r.b || ''] ||= []).push(r); const B = mix(Object.values(by)); for (const L of B) if (L.some(r => r.y > 2)) { const up = L.filter(r => r.y > 2), low = L.filter(r => !(r.y > 2)); L.length = 0; if (Math.random() < .5) L.push(up.shift()); while (up.length || low.length) { if (low.length) L.push(low.shift()); if (up.length) L.push(up.shift()); } } // floors take turns
      B.sort((a, b) => (b.length > 6) - (a.length > 6)); const hide = B.map(L => L.find(r => !/hall/i.test(r.n))).filter(Boolean).slice(0, 3), foe = hide.slice(0, ease(HOST, this.n)), turn = [...B].sort((a, b) => b.length - a.length); for (let i = 0; foe.length < 40 && i < 12; i++) for (const L of turn) { if (L.length > 6) foe.push(L[i * 2 % L.length], L[(i * 2 + 1) % L.length]); else if (i < L.length || i % 2) foe.push(L[i % L.length]); }
      this.plan = { civ: hide, foe, yard: mix((w.map.yard || []).filter(q => Math.hypot(q[0] - Z[0], q[1] - Z[1]) > 34)), c: 0, k: 0, j: 0 };
    }
    const P = this.plan; let r, p = null, out = false; if (f.civ) { r = P.civ[P.c++ % P.civ.length]; p = seat(r, 1.8) || seat(r, .5); }
    else { out = P.yard.length && P.j++ % 3 === 2; if (out) { const [x, z] = P.yard[(P.y = (P.y || 0) + 1) % P.yard.length], i = w.near(V().set(x, 0, z)); p = i >= 0 ? w.node(i) : null; } for (let i = 0; !p && i < 12; i++) { r = P.foe[P.k++ % P.foe.length]; p = seat(r, /hall/i.test(r.n) ? 4 : 1.7); } }
    p ||= w.node(pick(n.good)); f.home = p.clone(); f.p.copy(p); f.yaw = out ? Math.atan2(p.x, p.z) + Math.PI : Math.atan2(-(r?.dx - p.x || 0), -(r?.dz - p.z || 1)); if (!out && Math.random() < .2) f.yaw += 1.4; if (f.civ) f.yaw += Math.PI * .5;
    if (f.brain) { f.brain.post = { p, yaw: f.yaw }; f.brain.hold = Math.random() < .45 + this.n * .03; }
  }
  // the door or hostage in front of a player
  near(f) {
    const g = this.g; let b = null, bd = 1.75; f.dir(A); const X = A.x, Z = A.z, l = Math.hypot(X, Z) || 1;
    for (const d of this.doors) { if (d.open || d.fuse > 0) continue; const x = d.d.x - f.p.x, z = d.d.z - f.p.z, q = Math.hypot(x, z) + (Math.abs((d.d.y || 0) - f.p.y) > 1.3 ? 9 : 0); if (q < bd && (x * X + z * Z) / l / q > .35) { b = d; bd = q; } }
    for (const c of g.fighters) if (c.alive && (c.civ && !c.free || c.surr && !c.tied)) { const x = c.p.x - f.p.x, z = c.p.z - f.p.z, q = Math.hypot(x, z) + (Math.abs(c.p.y - f.p.y) > 1.3 ? 9 : 0); if (q < bd && (q < .8 || (x * X + z * Z) / l / q > .3)) { b = c; bd = q; } } return b;
  }
  label(o, f) { return o.surr ? 'Arrest him' : o.civ ? 'Secure the hostage' : o.kind === 'steel' ? 'Place a charge' : f.crouch && o.kind === 'wood' ? 'Open quietly' : 'Kick the door in'; }
  act(f, o) {
    if (f.busyT > this.t) return; f.busyT = this.t + .45;
    if (o.surr) { this.arrest(o, f); this.g.net?.send('t', o.id); return; }
    if (o.civ) { this.free(o, f); this.g.net?.send('c', o.id); return; }
    const mode = o.kind === 'steel' ? 2 : f.crouch && o.kind === 'wood' ? 0 : 1; this.use(o.i, mode, f); this.g.net?.send('d', o.i, mode, f.id);
  }
  // a hostile gives up: the weapon falls, hands behind the head
  yield(f) {
    if (f.surr || !f.alive) return; const g = this.g, c = f.char; f.surr = true; f.trigger = f.ads = false; f.rl = -1; f.use = null; if (f.brain) { f.brain.target = null; f.brain.path = []; } if (!c.full) return;
    const m = new THREE.Mesh(c.full, c.gun.material), a = f.yaw + 1.2, x = f.p.x - Math.sin(f.yaw) * .55, z = f.p.z - Math.cos(f.yaw) * .55; m.rotation.set(0, a, Math.PI / 2, 'YXZ'); m.position.set(x, g.world.floor(x, z, f.p.y + .3) + .04, z); m.castShadow = m.receiveShadow = true; g.scene.add(m); (this.drops ||= []).push(m); g.at('land', m.position, .5, 16, 'wood');
  }
  arrest(c, f) { if (c.tied || !c.surr) return; c.tied = true; if (f) { f.score += 150; if (f.me) { snd.play('buy', .8); snd.play('cloth', .8); } } this.g.hud.note('Suspect in custody'); }
  free(c, f) { if (c.free) return; c.free = true; if (f) { f.score += 100; if (f.me) { snd.play('buy', .8); snd.play('cloth', .8); } } this.g.hud.note('Hostage secured'); }
  // mode 0 = quietly, 1 = kick, 2 = charge
  use(i, mode, f) {
    const d = this.doors[i], g = this.g; if (!d || d.open || d.fuse > 0) return; const s = d.d.ax === 'x' ? Math.sign(f.p.z - d.d.z) || 1 : Math.sign(f.p.x - d.d.x) || 1, P = A.set(d.d.x, (d.d.y || 0) + 1.1, d.d.z); d.side = s;
    if (mode === 2) { d.fuse = 2.1; d.by = f; this.box.visible = true; this.box.position.set(d.d.x + (d.d.ax === 'x' ? 0 : s * .07), (d.d.y || 0) + 1.05, d.d.z + (d.d.ax === 'x' ? s * .07 : 0)); this.box.rotation.y = d.d.ax === 'x' ? 0 : Math.PI / 2; g.at('tap', P, 1, 15); g.at('pin', P, .9, 15); if (f.me) g.hud.note('Charge set, step back'); return; }
    if (mode === 1) { if (f.me) { g.shake = .035; f.cool = Math.max(f.cool, .28); } g.at('land', P, 1, 40, 'wood'); g.at('impact', P, 1, 40, 'wood'); g.fx.impact(P.clone(), V().set(d.d.ax === 'x' ? 0 : s, 0, d.d.ax === 'x' ? s : 0), 'wood'); this.noise(d, 13, f); if (d.kind === 'lock' && ++d.hits < 2) { d.v = 1.6; if (f.me) g.hud.note('It gives way, once more'); return; } }
    else { g.at('cloth', P, .8, 6); g.at('tap', P, .4, 6); }
    this.swing(d, s, mode === 1 ? 15 : 3.2);
  }
  swing(d, s, v) { d.open = true; d.to = s * 1.72; d.v = s * v; d.fast = v > 5; this.g.world.shut(d.i, false); }
  noise(d, r, f) { for (const o of this.g.fighters) if (o.brain?.post && o.alive && Math.hypot(o.p.x - d.d.x, (o.p.y - (d.d.y || 0)) * 1.6, o.p.z - d.d.z) < r && Math.random() < .5 + this.n * .05) o.brain.hear(A.set(d.d.x, d.d.y || 0, d.d.z)); }
  blast(d) {
    const g = this.g, P = V().set(d.d.x, (d.d.y || 0) + 1.1, d.d.z); this.box.visible = false; d.fuse = 0; if (g.view !== 'cam') g.fx.explode(P, 'metal'); g.at('boom', P, 1.1, 120); g.fright(P, 15, .7); const q = g.me.p.distanceTo(P); if (q < 12) g.shake = Math.min(.08, g.shake + (12 - q) * .008); this.swing(d, d.side, 22);
    for (const o of g.fighters) { if (!o.alive || !o.own) continue; const l = o.p.distanceTo(P); if (o.team === 1 && l < 7.5) o.blind = Math.max(o.blind, 1.1 - l * .06); if (l < 2.6 && !o.civ) g.damage(o, 95 * (1 - l / 3), d.by, 'granaat', false); } this.noise(d, 16);
  }
  tick(dt) {
    this.t += dt; const g = this.g, eye = g.cam.position;
    for (const d of this.doors) { d.root.visible = Math.abs(d.d.x - eye.x) + Math.abs(d.d.z - eye.z) < 62;
      if (d.fuse > 0) { const o = d.fuse; d.fuse -= dt; if (Math.ceil(o * 2) !== Math.ceil(d.fuse * 2)) g.at('tick', A.set(d.d.x, (d.d.y || 0) + 1, d.d.z), .8, 14); if (d.fuse <= 0) this.blast(d); }
      if (d.open ? Math.abs(d.to - d.a) > .002 || Math.abs(d.v) > .02 : Math.abs(d.a) > .001 || Math.abs(d.v) > .01) { const h = Math.min(dt, .033); d.v += ((d.to - d.a) * (d.open ? d.fast ? 60 : 12 : 260) - d.v * (d.open ? d.fast ? 7 : 6 : 16)) * h; d.a += d.v * h; if (d.open && Math.abs(d.a) > 1.95) { d.a = Math.sign(d.a) * 1.95; d.v *= -.35; } d.root.rotation.y = d.base + d.a; }
    }
    if (!g.host) return;
    // hostiles open doors on their way; nobody but a player touches steel
    for (const f of g.fighters) { if (!f.brain || !f.alive || f.brain.pi >= f.brain.path.length) continue; for (const d of this.doors) if (!d.open && Math.abs((d.d.y || 0) - f.p.y) < 1.3 && Math.hypot(d.d.x - f.p.x, d.d.z - f.p.z) < 1.05) { if (d.kind === 'steel' || f.team === 0) { f.brain.path = []; f.brain.lastT = 0; f.brain.rest = this.t + 2.5; } else if ((f.brain.doorT = (f.brain.doorT || 0) + dt) > .35) { f.brain.doorT = 0; this.use(d.i, 1, f); if (d.kind === 'lock') { d.hits = 2; this.use(d.i, 1, f); } g.net?.send('d', d.i, 3, f.id); } } }
    if (this.over) { if ((this.over -= dt) <= 0) { this.over = 0; g.finish(); } return; } if (g.state !== 'play' || g.over || this.done) return;
    const c = this.civs; if (c.some(q => !q.alive)) return this.end(false, 'A hostage was killed'); if (!g.fighters.some(f => f.human && f.alive && !f.gone)) return this.end(false, 'The team is down');
    if (!this.foes && c.every(q => q.free)) this.end(true, 'House clear');
  }
  end(won, why) { this.done = true; this.won = won; this.why = why; this.over = won ? 1.6 : 2.2; this.g.hud.round(won ? 'House clear' : 'Mission failed', won ? MISSIONS[this.n - 1][0] : why, won ? 'good' : 'bad'); snd.play('round', .8); if (won) for (const f of this.g.fighters) if (f.human && f.alive) f.score += 100 + this.n * 25; }
  // from the host: over, won, reason
  follow([, over, w]) { if (over && !this.done) { this.done = true; this.won = w === 0; this.why = this.won ? 'House clear' : 'Mission failed'; } }
  info() { return [this.n, this.done ? 1 : 0, this.won ? 0 : 1, 0]; }
  // the last few are hard to find on so much land: name the building they are in
  where() {
    const o = this.g.fighters.find(f => f.team === 1 && f.alive && !f.surr); if (!o) return ''; let b = null, bd = 9;
    for (const r of this.g.world.map.rooms) { if (Math.abs(o.p.y - (r.y || 0)) > 1.7 && !(r.y > 2 && o.p.y > 1.7)) continue; const d = Math.hypot(Math.max(r.x0 - o.p.x, 0, o.p.x - r.x1), Math.max(r.z0 - o.p.z, 0, o.p.z - r.z1)); if (d < bd) { bd = d; b = r; } }
    return !b ? ', outside' : b.y > 2 ? `, upstairs in the ${b.b}` : `, ${bd < .3 ? 'in' : 'near'} the ${b.b}`;
  }
  status() { const c = this.civs, left = c.filter(q => !q.free).length, f = this.foes; return this.done ? this.why : f && left ? `Find ${left} hostage${left > 1 ? 's' : ''}, ${f} hostile${f > 1 ? 's' : ''} left` : f ? `${f} hostile${f > 1 ? 's' : ''} left${f < 4 ? this.where() : ''}` : left ? `Secure ${left} hostage${left > 1 ? 's' : ''}` : 'House clear'; }
}
export const prompt = (g, f) => { const o = g.raid?.near(f); return o ? g.raid.label(o, f) : ''; };

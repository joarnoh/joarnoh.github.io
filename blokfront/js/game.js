// De wedstrijd: spelers, schieten, scoren, dood, killcam en respawn.
import { MOVES } from './grips.js';
import * as THREE from '../lib/three.module.min.js';
import { World, RADIUS } from './world.js';
import { getMap } from './maps.js';
import { bounce, Character } from './character.js';
import { Effects } from './effects.js';
import { Fall, TRAINED, REST } from './fall.js';
import { Brain, wrap } from './bots.js';
import { WEAPONS, PRIMARIES, MODES, LEVELS, OUTFITS, GUNSKINS, BOT_NAMES, PTS, SIZE, GEAR, USE } from './config.js';
import { input, poll, dropAds } from './input.js';
import { save, addXP, store } from './save.js';
import * as snd from './audio.js';
import { tune, pickOf, hushed } from './parts.js';
import { Emplacement, MG } from './emplace.js';
import { Air } from './airstrike.js';
import { Artillery } from './artillery.js';
import { WX, fits, draw } from './climate.js';
import { Raid, rosterOf, levelOf, prompt } from './raid.js';

export const TEAM = ['#2f78e6', '#e5432f'];
const CASE = { klik: [.95, .62], swallow: [1.12, .72], tokyo: [.95, .62], donder: [1.9, 1.75], naald: [1.12, 1.5], valk: [1.12, 1.45], condor: [1.9, 2.6], anvil: [1, 1.3], wesp: [.9, 1.2], kestrel: [.9, 1.2] };
const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), N = V(), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
const H = SIZE.h, HC = SIZE.low, EYE = SIZE.eye, HZ = 30, RING = 170, THROW = Object.keys(USE);
const TICK = 1 / 120; // bodies and grenades always move in steps of this length, whatever the screen does; the picture shows the moment in between
const WID = Object.keys(WEAPONS), WAT = Object.fromEntries(WID.map((k, i) => [k, i]));
const RUN = 6.1, WALK = 4, LOW = 2, AIM = 2.6; // metres per second

class Fighter {
  constructor(o) {
    Object.assign(this, { p: V(), v: V(), r: V(), l: V(), lg: 0, rg: 0, want: { x: 0, z: 0 }, yaw: 0, pitch: 0, h: H, ground: true, hp: 100, alive: false, kills: 0, deaths: 0, score: 0, assists: 0, cool: 0, rl: -1, bloom: 0, spotted: 0, safe: 0, stepD: 0, hurtT: 9, by: new Map(), stepY: 0, slide: 0, slideCd: 0, use: null, tac: 'flash', tacN: 0, armor: 0, blind: 0, gait: 0, pk: 0, pkTo: 0, pkL: 0, ox: 0, oz: 0 }, o);
    this.arm(this.primary);
  }
  // the numbers of the weapon in hand, with the parts that you put on it
  spec(id) { return this.me ? tune(id, save.att[id]) : WEAPONS[id]; }
  get w() { return this.spec(this.weapon); }
  arm(id) { this.weapon = id; const w = this.w; this.bag = this.bag || {}; if (!this.bag[id]) this.bag[id] = { ammo: w.mag, spare: w.spare }; }
  get ammo() { return this.bag[this.weapon].ammo; } set ammo(v) { this.bag[this.weapon].ammo = v; }
  get spare() { return this.bag[this.weapon].spare; } set spare(v) { this.bag[this.weapon].spare = v; }
  eyeH() { return this.h - EYE; }
  eye(o) { if (this.mount) return this.mount.eye(o); return o.set(this.p.x + this.ox, this.p.y + this.eyeH() - Math.abs(this.pk) * .05, this.p.z + this.oz); }
  // one or more fixed steps are done: remember where the last one began
  keep() { this.l.set(this.p.x, this.p.y - this.stepY, this.p.z); this.lg = this.gait; }
  // where the body is drawn: k of the way through the running step. A jump to another place is not smeared out
  draw(k) { const l = this.l, p = this.p, y = p.y - this.stepY; if (Math.abs(p.x - l.x) + Math.abs(y - l.y) + Math.abs(p.z - l.z) > 1.2) this.keep(); this.r.set(l.x + (p.x - l.x) * k, l.y + (y - l.y) * k, l.z + (p.z - l.z) * k); this.rg = this.lg + (this.gait - this.lg) * k; }
  dir(o) { const c = Math.cos(this.pitch); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
}

const DOOR = [.0275, .040]; // the two faces of a door leaf; the panels stand out on one side
const FUSE = { frag: 2, flash: 1.35, smoke: 1.3 }, HEAR = V();

const LQ = new THREE.Quaternion(), LE = new THREE.Euler(0, 0, 0, 'YXZ'), LP = new THREE.Vector3();
export class Game {
  constructor(app) { this.app = app; this.scene = app.scene; this.cam = app.cam; this.vm = app.vm; this.hud = app.hud; this.fx = new Effects(this.scene); this.fx.eye = app.cam.position; const LQ = []; this.fx.bright = (p, n) => { const w = this.world; if (!w) return .7; w.lamp(p.x + n.x * .1, p.y + n.y * .1, p.z + n.z * .1, n.x, n.y, n.z, LQ); return this.fx.lum * (.35 + .75 * w.open(p.x + n.x * .3, p.y + .1, p.z + n.z * .3)) + (LQ[0] + LQ[1] + LQ[2]) * .22; }; this.fx.pond(); this.fx.floor = (x, z, y) => { const w = this.world; if (!w || w.map.earth || Math.abs(x) > w.wide || Math.abs(z) > w.half) return null; return w.floor(x, z, y + .05, .01); }; this.air = new Air(this); this.art = new Artillery(this); this.fx.onBrass = p => { if (Math.random() < .55) this.at('brass', p, .8, 9, this.world.under(p.x, p.z, p.y)); }; this.state = 'menu'; this.fighters = []; this.nades = []; this.packs = []; this.smokes = []; this.time = 0; this.budget = 0; }

  // builds the map in small steps, so the loading screen keeps moving; without a callback it runs in one go
  async prepare(id, say) {
    if (this.world?.map.id === id && !this.world.stale) return; const w = World.steps(getMap(id), this.app.gl, this.app.quality() === 'low', this.app.touch() ? 256 : 1024), run = this.building = {}; let r, t = performance.now();
    while (!(r = w.next()).done) if (performance.now() - t > 24) { say?.(r.value); await new Promise(q => setTimeout(q, 0)); if (this.building !== run) { r.value; return false; } t = performance.now(); }
    this.useWorld(r.value); return true;
  }
  loadMap(id) {
    if (this.world?.map.id === id && !this.world.stale) return; this.building = null; const w = World.steps(getMap(id), this.app.gl, this.app.quality() === 'low', this.app.touch() ? 256 : 1024); let r; while (!(r = w.next()).done); this.useWorld(r.value);
  }
  useWorld(w) {
    if (this.world) { this.scene.remove(this.world.group); for (const e of this.guns || []) { this.scene.remove(e.root); e.dispose(); } this.world.dispose(); }
    this.guns = (w.map.guns || []).map((o, i) => { const e = new Emplacement(o, i); this.scene.add(e.root); return e; });
    const m = w.map; this.world = w; if (m.artillery) snd.need('art'); for (const o of w.group.children) if (o.userData.tex || o.isInstancedMesh) { o.updateMatrixWorld(true); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; } this.scene.add(this.world.group); this.fx.clear(); this.air0(); this.app.applyQuality();
  }
  // A browser runs code slowly the first time. Do the heavy things once behind the loading screen: finding routes, a falling body, explosions
  *rehearse() {
    const W = this.world, n = W.nav, F = this.fx, up = V().set(0, 1, 0), c = V(); if (!n) return;
    for (let i = 0; i < 48; i++) { W.path(W.node(n.good[Math.random() * n.good.length | 0]), n.good[Math.random() * n.good.length | 0]); if (i % 6 === 5) yield; }
    for (const k of ['leg', 'chest', 'head']) { const f = new Fall(REST, [1, 0, 1], .4, [0, 1], 1, TRAINED[k], (f, i, r) => { const p = f.p, j = i * 3; if (i % 3 === 0) f.fl[i] = W.floor(p[j], p[j + 2], p[j + 1] + .12, .04); W.free(p[j], p[j + 2], p[j + 1] - r * .4, p[j + 1] + r * .4, r * .8); }); for (let i = 0; i < 160; i++) { f.step(1 / 90); if (i % 20 === 19) yield; } }
    c.copy(this.cam.position); c.y -= 30; for (let r = 0; r < 3; r++) { F.explode(c, 'mud'); F.shell(c, 1); F.burst(c); F.blood(c, up); F.muzzle(c, up); F.tracer(c, V().copy(c).addScaledVector(up, 9), r); for (const k of ['mud', 'wood', 'metal', 'concrete', 'water']) { F.impact(c, up, k); F.hole(c, up, k); } yield; for (let i = 0; i < 24; i++) { F.update(1 / 60); if (i % 8 === 7) yield; } } F.clear();
  }
  // sky, haze and light that bounces back, from the weather of this moment
  air0() { const m = this.world.map, l = m.light; this.scene.background = this.world.dome.mesh ? null : this.world.dome.cube; this.scene.backgroundIntensity = 1; this.scene.environment = this.world.dome.env; this.scene.fog = new THREE.Fog(...m.fog); this.fx.tone(m); bounce.lo.value.set(l.ground).multiplyScalar(l.hemi * .17); bounce.hi.value.set(l.sky).multiplyScalar(l.hemi * .075); }

  touch() { return this.app.touch(); }
  setLive(on) { this.live = on; this.fx.light.visible = on; for (const f of this.fighters) f.char.setLive(on); }
  start(cfg) {
    const { map, mode, bots, time } = cfg; this.clean(); this.loadMap(map); if (!this.world.nav) this.world.buildNav(); { const k = fits(map, cfg.wx) ? cfg.wx : draw(map); this.wx = k; if (this.world.climate(k, this.app.gl, this.app.touch() ? 256 : 512)) { this.air0(); this.app.bake = true; } }
    const m = this.mode = MODES[mode]; this.modeId = mode; this.level = bots; this.L = m.raid ? levelOf(time) : LEVELS[m.practice ? 'easy' : bots]; this.length = m.practice ? Infinity : m.rounds || (m.raid ? 1200 : time * 60); this.round = 1; this.phase = 'live'; this.phT = 0; this.winner = -1; this.owner = -1; this.hillT = 0; this.white = 0; this.left = this.length; this.time = 0; this.over = false; this.shown = false; this.skip = false; this.held = false; this.slow = 1; this.net = this.app.net.on ? this.app.net : null; this.host = !this.net || this.net.isHost;
    let roster = cfg.roster; // [verbinding, naam, team, wapen, wapenskin, outfit]
    if (!roster) { const names = [...BOT_NAMES].sort(() => Math.random() - .5), bot = t => roster.push([null, names.pop(), t, Math.random() < .45 ? 'kestrel' : pick(PRIMARIES), pick(['staal', 'staal', 'staal', 'zand']), pick(Object.keys(OUTFITS))]); roster = [['me', save.name || 'Player', 0, save.weapon, save.gunskin, save.outfit]]; if (m.raid) roster = rosterOf(time, roster); else { for (let i = 0; i < m.allies; i++) bot(0); for (let i = 0; i < m.enemies; i++) bot(m.teams ? 1 : i + 1); } }
    this.raid = m.raid ? new Raid(this, time) : null; for (const e of roster) this.add(e);
    this.teamScore = [0, 0]; this.ring = Array.from({ length: RING }, () => ({ t: -1, d: new Float32Array(28 * 9) })); this.ri = 0; this.rt = 0; this.shots = [];
    { const has = ['weapon', 'klik'].some(k => { const id = k === 'weapon' ? this.me.weapon : k, c = pickOf(id, 'light', save.att[id]); return c !== 'none' && (this.world.map.dark || this.app.quality() !== 'low'); }); if (has && !this.spot) { const L = this.spot = new THREE.SpotLight('#ffffff', 0, 46, .36, .75, 1.25); this.scene.add(L, L.target); } else if (!has && this.spot) { this.scene.remove(this.spot, this.spot.target); this.spot.dispose(); this.spot = null; } this.vm.torchOn = !!this.world.map.dark; }
    this.vm.dull = this.world.map.dark ? .2 : this.world.map.dull ? .55 : 1; this.vm.outfit(this.me.outfit, m.teams ? TEAM[this.me.team] : null); this.heads = 0; this.streak = 0; this.best = 0; this.combo = null; this.view = 'me'; this.shake = 0; this.lean = 0; this.eyeY = H - EYE; this.fov = save.set.fov;
    for (const f of this.fighters) if (f.own) this.spawn(f);
    { const n = this.world.nav, G = n.good; for (let i = 0; i < 6 && G.length; i++) this.world.path(this.world.node(G[(i * 97) % G.length]), G[(i * 389 + 50) % G.length]); } // the first search on a new map is the slow one: do it before the countdown
    this.warmed = 0; this.singles = this.vm.semis = {}; this.state = 'count'; this.count = 3.2; this.lastTick = 4; this.hold = false; this.hud.wait(''); this.hud.begin(this); snd.ambient(this.world.map.ambient); this.hud.note(WX[this.wx].name);
  }
  add([peer, name, team, primary, skin, outfit]) {
    const me = peer === (this.net ? this.net.me : 'me'), f = new Fighter({ id: this.fighters.length, me, peer, human: !!peer, name, team, primary, skin, outfit, own: me || (!peer && this.host), civ: this.mode.raid && team === 2, buf: [], off: 0, tac: me ? save.gear : pick(Object.keys(GEAR)) });
    f.char = new Character(outfit, this.mode.teams ? TEAM[team] || null : null, f.weapon, skin); if (f.civ) f.char.empty = true; f.char.root.visible = false; f.char.setLive(this.live); this.scene.add(f.char.root); this.fighters.push(f); if (me) this.me = f; else if (f.own && !f.civ) { f.brain = new Brain(this, f, this.L); if (this.mode.raid && !team) f.brain.mate = true; } return f;
  }
  // speler komt tijdens de wedstrijd binnen of vertrekt
  join(e) { const f = this.add(e); this.hud.note(f.name + ' joined'); if (f.own) this.spawn(f); }
  dropout(f) { if (f.mount) this.leave(f, true); f.gone = true; f.alive = false; f.char.root.visible = false; this.hud.note(f.name + ' left'); }
  // an empty case leaves the ejection port to the right
  // one round in four glows, as in a real belt; heavy rifles leave a wake
  lead(f, w) { return w.scope ? 2 : f.mount || w.belt ? ((f.trc = (f.trc || 0) + 1) % 3 ? 0 : 1) : w.auto ? ((f.trc = (f.trc || 0) + 1) % 4 ? 0 : 1) : 0; }
  brass(f) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), p = V().set(f.p.x - n * .32 + c * .2, f.p.y - f.stepY + f.h - .4, f.p.z - c * .32 - n * .2), k = 1.4 + Math.random(), v = V().set(c * k + n * .3 + f.v.x * .6, 1.5 + Math.random() * .9, -n * k + c * .3 + f.v.z * .6); const [r, l] = CASE[f.weapon] || [1, 1]; this.fx.casing(p, v, this.world.floor(p.x, p.z, f.p.y + .1, .05), r, l); }
  brassAt(e) { const p = e.at(V(), .07, .02, -.03), q = e.at(V(), 1, .2, -.03).sub(e.at(V(), 0, 0, -.03)), k = 1.1 + Math.random() * .7; this.fx.casing(p, V().set(q.x * k, .5 + Math.random() * .5, q.z * k), this.world.floor(p.x, p.z, e.o.y + .1, .05), 1.15, 1.5); }
  netShot(f, p) { const b = V().copy(p); f.eye(A); f.dir(D); const mz = V().copy(A).addScaledVector(D, .7); mz.y -= .13; if (f.mount) { f.mount.mouth(mz); f.mount.fired(); } f.char.shot(); if (f.mount || !this.net?.quiet(f.peer, f.weapon)) f.spotted = 1.6; this.shots.push({ t: this.time, a: mz, b, id: f.id }); if (this.shots.length > 500) this.shots.shift(); if (this.view !== 'cam') { this.fx.tracer(mz, b, this.lead(f, WEAPONS[f.weapon])); this.fx.puff(b, N.copy(D).negate(), '#e8e2d4', 3, 2.4, .055); this.fx.flame(f.mount ? A.copy(mz) : f.char.muzzle(A.copy(mz)), .5); if (f.p.distanceTo(this.cam.position) < 18) this.brass(f); if (f.p.distanceTo(this.cam.position) < 25) this.fx.flash(mz, 12); } this.gunAt(f); this.whizz(mz, b); }
  netNade(f, p, v, k = 'frag') { const m = this.fx.mesh(k); m.position.copy(p); this.nades.push({ m, k, v: V().copy(v), t: (FUSE[k] || 2) - .1, by: f, ghost: true }); }
  gunAt(f) { const q = !f.mount && (f.human && !f.own ? this.net?.quiet(f.peer, f.weapon) : hushed(f.weapon)); this.at('shotAt', f.p, q ? 1.05 : 1.5, q ? 60 : 175, f.mount ? 'lmg' : WEAPONS[f.weapon].sound, q ? { hush: 1 } : undefined); }
  // rounds that pass close by, or strike the wall beside them, wear bots down
  graze(a, b, by, dmg) { const X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, L = X * X + Y * Y + Z * Z || 1; for (const o of this.fighters) { if (!o.brain || !o.alive || o.surr || o.team === by.team) continue; const y = o.p.y + o.h * .7, t = clamp(((o.p.x - a.x) * X + (y - a.y) * Y + (o.p.z - a.z) * Z) / L, 0, 1), d = Math.hypot(a.x + X * t - o.p.x, a.y + Y * t - y, a.z + Z * t - o.p.z); if (d < 1.7 && t > .02) o.brain.N.scare((dmg > 90 ? .16 : .055) * (1.25 - d * .5), by.p, 'near'); } }
  // a bang nearby
  fright(p, r, k) { for (const o of this.fighters) if (o.brain && o.alive && !o.surr) { const d = o.p.distanceTo(p); if (d < r) o.brain.N.scare(k * (1 - d / r), p, 'blast'); } }
  // what somebody shouts, readable when it is close enough to hear
  say(f, text, k) { const c = this.me; if (!save.set.talk || this.view === 'cam' || !f.alive || this.sayT > this.time && k !== 'give') return; const d = f.p.distanceTo(c.p); if (d > (k === 'give' ? 24 : 17) || Math.abs(f.p.y - c.p.y) > 3.5 || f.brain && f.brain.N.sayT > 0 && k !== 'give') return; if (f.brain) f.brain.N.sayT = 5; this.sayT = this.time + 1.9; this.hud.talk(f.name, text, f.team === c.team); }
  // a round that passes close to your head cracks
  whizz(a, b) { if (this.view === 'cam') return; const c = this.cam.position; N.subVectors(b, a); const l = N.length(); if (l < 2) return; N.divideScalar(l); const t = B.subVectors(c, a).dot(N); if (t < 2 || t > l) return; B.copy(a).addScaledVector(N, t); const d = B.distanceTo(c); if (d < 1.7) this.at('crack', B, .5 * (1 - d / 2.4), 9); }
  clean() { this.air.clear(); this.art.clear(); this.raid?.dispose(); this.raid = null; for (const e of this.guns || []) { e.by = null; e.heat = 0; e.locked = false; e.noHands(); }
    for (const f of this.fighters) { this.scene.remove(f.char.root); f.char.dispose(); } for (const x of [...this.nades, ...this.packs]) this.scene.remove(x.m); this.fighters = []; this.nades = []; this.packs = []; this.smokes = []; this.fx.clear(); this.me = null; }

  // take a fixed gun or let go of it
  nearGun(f) { let b = null, d = 1.35; for (const e of this.guns) { if (e.by || Math.abs(f.p.y - e.o.y) > .6) continue; e.spot(A); const q = Math.hypot(f.p.x - A.x, f.p.z - A.z); if (q < d && Math.cos(f.yaw - e.yaw0) > -.2) { d = q; b = e; } } return b; }
  man(f, e) { f.mount = e; e.by = f; f.rl = -1; f.use = null; f.v.set(0, 0, 0); f.crouch = false; f.slide = 0; f.pkTo = 0; f.pk = f.ox = f.oz = 0; f.h = H; [f.yaw, f.pitch] = e.point(e.yaw0 + e.yaw, e.pitch); e.spot(f.p); f.stepY = 0; f.cool = .35; if (f.me) { dropAds(); this.ads = 0; const o = OUTFITS[f.outfit], T = this.mode.teams ? TEAM[f.team] : null; e.hands(o.glove || '#6b5638', T ? '#424a34' : o.shirt, T || o.accent, o.skin, !!o.roll); snd.play('holster', .6); snd.play('tap', .7); this.hud.note(input.touch ? 'Tap the gun button to let go' : 'Press E to let go'); } }
  leave(f, quiet) { const e = f.mount; if (!e) return; f.mount = null; e.by = null; e.stopReload(); e.noHands(); f.cool = Math.max(f.cool, .3); f.v.set(0, 0, 0); this.eyeY = f.me ? H - EYE : this.eyeY; if (f.me && !quiet) snd.play('holster', .5); }
  // another player over the network
  seat(f, on) { if (on && !f.mount) { let b = null, d = 1.8; for (const e of this.guns) { if (e.by) continue; const q = Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z) + Math.abs(f.p.y - e.o.y); if (q < d) { d = q; b = e; } } if (b) { f.mount = b; b.by = f; } } else if (!on && f.mount) { f.mount.by = null; f.mount.stopReload(); f.mount = null; } if (f.mount) f.mount.point(f.yaw, f.pitch); }
  // start with a view: when a wall is right in front, turn to the most open side that still points forward
  look(f, p) {
    const free = y => { A.set(p.x, p.y + 1.6, p.z); let d = 60; for (const o of [-.22, 0, .22]) d = Math.min(d, this.world.ray(A, B.set(-Math.sin(y + o), 0, -Math.cos(y + o)), 60).t); return d; };
    const y0 = f.yaw; let bs = Math.min(free(y0), 14); if (bs >= 9) return;
    for (let k = 1; k < 16; k++) { const o = (k + 1 >> 1) * (k % 2 ? 1 : -1) * Math.PI / 8, s = Math.min(free(y0 + o), 14) - Math.abs(o) * 1.6; if (s > bs + .5) { bs = s; f.yaw = y0 + o; } }
  }
  spawn(f) {
    if (f.mount) this.leave(f, true);
    const n = this.world.nav, m = this.world.map; let best = null, bs = -1e9;
    let pool = n.good;
    if (this.mode.teams) {
      let s = f.team ? -1 : 1; const foes = this.fighters.filter(o => o.alive && o.team !== f.team && o.p.z * s > this.world.map.zoneA[1] - 13).length; if (foes >= 3) s = -s;
      pool = n.good.filter(i => Math.abs(n.X[i] - m.zoneA[0] * s) < m.zoneR[0] && Math.abs(n.Z[i] - m.zoneA[1] * s) < m.zoneR[1] && n.Y[i] < .5);
    } else pool = n.good.filter(i => n.Y[i] < 1);
    for (let k = 0; k < 14; k++) {
      const i = pick(pool), p = this.world.node(i); let s = Math.random() * 3;
      for (const o of this.fighters) if (o !== f && o.alive) { const d = o.p.distanceTo(p); if (o.team === f.team) { if (d < 2) s -= 40; } else { s += Math.min(0, d - 24) * 1.5; if (d < 45 && this.world.sees(A.set(p.x, 1.6, p.z), B.set(o.p.x, o.p.y + 1.5, o.p.z))) s -= 22; } }
      if (s > bs) { bs = s; best = p; }
    }
    const post = this.raid && f.team > 0; if (post) { best = f.p; } f.p.copy(best); f.v.set(0, 0, 0); f.yaw = Math.atan2(best.x, best.z); if (this.mode.teams) f.yaw = best.z > 0 ? 0 : Math.PI; f.pitch = 0; if (!post) this.look(f, best);
    Object.assign(f, { hp: 100, alive: true, h: H, crouch: false, slide: 0, rl: -1, cool: .2, bloom: 0, safe: 1.6, ground: true, nades: 2, hurtT: 9, bag: {}, surr: false, tied: false, fear: 0, cower: false, stepY: 0, use: null, tacN: GEAR[f.tac].n, armor: 0, blind: 0, pk: 0, pkTo: 0, pkL: 0, ox: 0, oz: 0 }); f.by.clear();
    if (post) { this.raid.post(f); f.safe = 0; f.crouch = !!f.civ; if (f.civ) f.h = HC; else if (this.raid.n > 5) f.armor = Math.min(50, (this.raid.n - 5) * 12); f.nades = this.raid.n > 7 ? 1 : 0; }
    f.arm(f.primary); if (f.me) f.arm('klik'), f.arm(f.primary);
    f.char.heal(); f.char.setGun(f.weapon); f.char.root.visible = !f.me; f.brain?.reset();
    if (f.me) { this.view = 'me'; this.vm.theirs = false; this.vm.gun(f.weapon, f.skin, true); this.white = 0; this.eyeY = H - EYE; dropAds(); this.hud.alive(this); this.ads = 0; }
  }

  /* ---------- hoofdlus ---------- */
  update(dt) {
    if (this.state === 'menu') return;
    if (this.hold) { this.hold = this.state === 'count' && !!this.app.net.waits(dt); const n = this.app.net.isHost ? this.app.net.late().length : 0; this.hud.wait(this.hold ? n ? `Waiting for ${n} player${n > 1 ? 's' : ''}` : 'Waiting for the others' : ''); }
    if (this.state === 'count' && !this.hold) { this.count -= dt; const c = Math.ceil(this.count - .2); if (c !== this.lastTick) { this.lastTick = c; if (c > 0) snd.play('tick'); else snd.play('go'); this.hud.count(c); } if (this.count <= 0) this.state = 'play'; }
    if (this.state === 'end') { this.slow = Math.max(.12, this.slow - dt * 1.4); this.endT -= dt; if (this.endT <= 0 && !this.shown) { this.shown = true; this.app.showResults(this.result); return; } dt *= this.slow; }
    this.time += dt; this.budget = 2;
    if (this.state === 'play') { if (this.phase === 'live') this.left -= dt; if (this.left <= 0) { this.left = 0; if (this.host && !this.mode.rounds) { if (this.raid) { this.raid.why = 'Out of time'; this.raid.done = true; } this.finish(); } } if (this.mode.rounds) this.roundTick(dt); if (this.mode.hill) this.hillTick(dt); }
    const frozen = this.state === 'count'; this.acc = Math.min(.1, (this.acc || 0) + dt); let ticks = 0; while (this.acc >= TICK) { this.acc -= TICK; ticks++; } this.part = this.acc / TICK;
    if (this.world.map.storm) { const k = 1 + (this.world.bolt || 0) * 1.6; this.scene.backgroundIntensity = k; this.world.dome.flash?.(k); } poll(); this.raid?.tick(dt); this.air.tick(dt); this.art.tick(dt);
    for (const f of this.fighters) {
      if (!f.own) { if (!f.gone) { this.net.move(f, dt); this.peek(f, dt); const s = Math.hypot(f.v.x, f.v.z); if (f.alive && f.ground && s > .5 && s < 12 && !f.slide) this.stride(f, s * dt / (s > 5 ? 1.82 : f.crouch ? 1.02 : 1.38), f.crouch); f.spotted -= dt; f.keep(); f.draw(1); } continue; }
      if (!f.alive) { if (!f.me && !this.mode.rounds && !this.raid && this.state === 'play' && (f.dead += dt) > 4.2) this.spawn(f); continue; }
      f.cool -= dt; f.safe -= frozen ? 0 : dt; f.spotted -= dt; f.hurtT += dt; f.slideCd -= dt; f.blind = Math.max(0, f.blind - dt * .36); f.bloom = Math.max(0, f.bloom - dt * 4.5);
      if (f.hurtT > 4.5 && f.hp < (this.raid ? 60 : 100)) f.hp = Math.min(100, f.hp + dt * (this.raid ? 12 : 28));
      if (f.me) this.control(f, dt, frozen); else if (f.civ) f.crouch = !f.free; else if (!frozen && this.state !== 'end') f.brain.update(dt); else { f.want.x = f.want.z = 0; f.trigger = false; }
      for (let i = 0; i < ticks; i++) { f.keep(); this.motion(f, TICK); } f.draw(this.part); this.peek(f, dt);
      if (f.rl >= 0) { f.rl += f.brain && f.fear > .55 ? dt * .78 : dt; if (f.rl >= f.w.reload) { const w = f.w, n = Math.min(w.mag - f.ammo, f.spare); f.ammo += n; if (f.me && !this.mode.practice) f.spare -= n; f.rl = -1; } else if (f.me) this.reloadSounds(f); }
      if (f.use) this.useTick(f, dt);
      if (f.trigger && !frozen) this.fire(f);
    }
    if (this.lateB > 0 && (this.lateB -= dt) <= 0 && this.me.alive) this.brass(this.me);
    this.nadeTick(ticks); if (this.packs.length) this.packTick(dt); for (let i = this.smokes.length; i--;) if ((this.smokes[i].t -= dt) <= 0) this.smokes.splice(i, 1); if (this.state === 'play' || this.state === 'end') this.record(dt);
    if (!this.me.alive) this.deadTick(dt);
    this.visuals(dt); this.torch(dt); this.fx.update(dt); this.hud.update(this, dt);
    if (this.combo && (this.combo.t -= dt) <= 0) this.combo = null;
  }

  /* ---------- rounds and control point ---------- */
  phaseInfo() { if (this.raid) return this.raid.info(); return [this.round, this.phase === 'live' ? 0 : 1, this.winner, this.owner]; }
  follow(s) { if (this.raid) { this.raid.follow(s); return; } const [n, over, w, o] = s; this.owner = o | 0; if (!this.mode.rounds) return; if (n > this.round) this.nextRound(n | 0); if (over && this.phase === 'live') this.endRound(w | 0, true); }
  alive() { const n = [0, 0], hp = [0, 0]; for (const f of this.fighters) if (!f.gone && f.alive) { n[f.team]++; hp[f.team] += f.hp; } return { n, hp }; }
  roundTick(dt) {
    if (!this.host) return;
    if (this.phase === 'live') { const { n, hp } = this.alive(); if (n[0] && n[1] && this.left > 0) return; this.endRound(n[0] === n[1] ? hp[0] === hp[1] ? -1 : hp[0] > hp[1] ? 0 : 1 : n[0] > n[1] ? 0 : 1); }
    else if ((this.phT -= dt) <= 0) { if (Math.max(...this.teamScore) >= this.mode.limit || this.round >= this.mode.limit * 2 + 1) this.finish(); else this.nextRound(this.round + 1); }
  }
  endRound(w, silent) { this.phase = 'over'; this.phT = 3.6; this.winner = w; if (w >= 0 && !silent) this.teamScore[w]++; const mine = w === this.me.team; this.hud.round(w < 0 ? 'Round drawn' : mine ? 'Round won' : 'Round lost', w < 0 ? 'Nobody scores' : `${w ? 'Red' : 'Blue'} team takes round ${this.round}`, w < 0 ? '' : mine ? 'good' : 'bad'); snd.play('round', .8); if (w >= 0 && mine) this.me.score += 50; }
  nextRound(n) {
    this.round = n; this.phase = 'live'; this.winner = -1; this.left = this.mode.rounds; for (const x of [...this.nades, ...this.packs]) this.scene.remove(x.m); this.nades = []; this.packs = []; this.smokes = []; this.air.clear(); this.endCam(); this.fx.clear();
    for (const f of this.fighters) if (f.own && !f.gone) this.spawn(f); this.state = 'count'; this.count = 3.2; this.lastTick = 4; this.combo = null; this.hud.round('Round ' + n, `${this.teamScore[0]} to ${this.teamScore[1]}`, ''); input.queue.length = 0;
  }
  hillTick(dt) {
    if ((this.hillT += dt) < 1) return; this.hillT -= 1; if (!this.host) return; const n = [0, 0]; for (const f of this.fighters) if (f.alive && !f.gone && this.inHill(f.p)) n[f.team]++;
    this.owner = n[0] && n[1] ? 2 : n[0] ? 0 : n[1] ? 1 : -1; if (this.owner !== 0 && this.owner !== 1) return; this.teamScore[this.owner]++; for (const f of this.fighters) if (f.alive && f.team === this.owner && this.inHill(f.p)) f.score += 5; if (this.teamScore[this.owner] >= this.mode.limit) this.finish();
  }
  inHill(p) { return Math.hypot(p.x, p.z) < this.mode.hill; }
  // is the line between two points blocked by smoke
  hazy(a, b) { for (const s of this.smokes) { const r = s.r * Math.min(1, s.a - s.t < 1.4 ? (s.a - s.t) / 1.4 : 1) * Math.min(1, s.t / 2); if (r < .8) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz || 1, k = clamp(((s.p.x - a.x) * dx + (s.p.y - a.y) * dy + (s.p.z - a.z) * dz) / L, 0, 1), d = Math.hypot(a.x + dx * k - s.p.x, a.y + dy * k - s.p.y, a.z + dz * k - s.p.z); if (d < r * .8 && L > 2.2) return true; } return false; }

  /* ---------- equipment ---------- */
  use(f, k, aim) {
    if (f.use || !f.alive || this.state !== 'play') return; const n = k === 'frag' ? f.nades : f.tac === k ? f.tacN : 0, no = t => { if (f.me) { snd.play('dry', .7); this.hud.note(t); } };
    if (n <= 0) return no(k === 'frag' ? 'No grenades left' : `No ${GEAR[k].name.toLowerCase()} left`); if (k === 'med' && f.hp >= 100) return no('Health is full'); if (k === 'plate' && f.armor >= 50) return no('Plate already fitted');
    f.use = { k, t: 0, aim }; f.rl = -1; f.cool = Math.max(f.cool, .1); if (f.me) { dropAds(); snd.play('holster', .5); }
  }
  useTick(f, dt) {
    const u = f.use, [end, at] = USE[u.k]; u.t += dt; f.ads = false; const heal = u.k === 'med' || u.k === 'plate';
    if (!u.pin && u.t > .2) { u.pin = 1; if (f.me) snd.play(heal ? 'cloth' : 'pin', .8); } if (heal && !u.go && u.t > at - .3) { u.go = 1; if (u.k === 'med') f.me ? snd.play('inject', .9) : this.at('inject', f.p, .5, 9); }
    if (!u.done && u.t >= at) {
      u.done = 1; if (u.k === 'frag') f.nades--; else f.tacN--;
      if (u.k === 'med') { f.hp = Math.min(100, f.hp + 75); f.blind = 0; if (f.me) this.hud.note('Health restored'); } else if (u.k === 'plate') { f.armor = 50; if (f.me) { snd.play('tap', .9); this.hud.note('Plate fitted'); } } else this.toss(f, u.k, u.aim);
    }
    if (u.t >= end) f.use = null;
  }
  toss(f, k, aim) {
    const m = this.fx.mesh(k); f.eye(A); f.dir(D); const v = V(); if (aim) { const dx = aim.x - A.x, dz = aim.z - A.z, d = Math.hypot(dx, dz) || 1; let bp = .3, be = 99; for (let p = -.2; p < 1; p += .05) { const vy = Math.sin(p) * 15 + 3.4, T = (vy + Math.sqrt(vy * vy + 36 * Math.max(.1, A.y - aim.y))) / 18, e = Math.abs(Math.cos(p) * 15 * T * 1.12 - d); if (e < be) { be = e; bp = p; } } D.set(dx / d * Math.cos(bp), Math.sin(bp), dz / d * Math.cos(bp)); }
    m.position.copy(A).addScaledVector(D, .35); m.position.y -= .06; v.copy(D).multiplyScalar(15); v.y += 3.4; if (!aim) { v.x += f.v.x * .5; v.z += f.v.z * .5; }
    this.nades.push({ m, k, v, t: FUSE[k], by: f }); this.net?.send('g', f.id, ...[m.position.x, m.position.y, m.position.z, v.x, v.y, v.z].map(q => Math.round(q * 100) / 100), THROW.indexOf(k)); if (!f.me) this.at('pin', f.p, .5, 12); else snd.play('jump', .4);
  }
  // blind everyone of ours who had the flash in view
  dazzle(p, by) { for (const f of this.fighters) { if (!f.own || !f.alive) continue; f.eye(A); const d = A.distanceTo(p); if (d > 26 || !this.world.sees(A, p) || this.hazy(A, p)) continue; f.dir(D); const face = D.dot(B.subVectors(p, A).divideScalar(d || 1)), k = clamp((1.25 - d / 26) * (face > .25 ? 1 : face > -.2 ? .55 : .22), 0, 1) * (by && by.team === f.team && by !== f ? .5 : 1); f.blind = Math.max(f.blind, k); if (f.me && this.view !== 'cam') { this.white = Math.max(this.white, k); snd.deafen(k); } } }

  control(f, dt, frozen) {
    const w = f.w, S = save.set, zoom = this.ads > .5 ? S.adsSens * (this.vm.def?.zoom === 'x6' ? .25 : this.vm.def?.zoom ? .46 : .85) : 1;
    let k = zoom;
    if (input.touch) { // a finger reports in jumps; hand the movement out over the next few pictures
      this.px = (this.px || 0) + input.dx; this.py = (this.py || 0) + input.dy; const u = 1 - Math.exp(-dt * 38); input.dx = this.px * u; input.dy = this.py * u; this.px -= input.dx; this.py -= input.dy;
    }
    if (input.touch && S.assist) { const t = this.assist(f); if (t) { k *= .55; const s = clamp(dt * 1.6, 0, .05); if (Math.abs(input.dx) + Math.abs(input.dy) > .0005 || input.fire) { f.yaw += t.y * s; f.pitch += t.p * s; } } }
    f.yaw = wrap(f.yaw - input.dx * k); f.pitch = clamp(f.pitch - input.dy * k * (S.invert ? -1 : 1), -1.5, 1.5); this.ldx = input.dx; this.ldy = input.dy; input.dx = input.dy = 0;
    const q = input.queue.splice(0); if (frozen || this.state === 'end') { f.want.x = f.want.z = 0; f.trigger = false; f.ads = false; f.sprint = false; f.jump = false; return; }
    for (const a of q) {
      if (a === 'air') { if (!this.raid) this.air.call(f); continue; }
      if (a === 'light') { if (this.vm.torch) { this.vm.torchOn = !this.vm.torchOn; snd.play('tap', .7); } else this.hud.note('No flashlight on this weapon'); continue; }
      if (a === 'mode') { if (!f.mount) this.mode1(f); continue; }
      if (a === 'use' || a === 'jump' && f.mount) { if (f.mount) this.leave(f); else if (this.raid?.near(f)) this.raid.act(f, this.raid.near(f)); else { const e = this.nearGun(f); if (e) this.man(f, e); } continue; } if (f.mount) { if (a === 'reload' && f.mount.reload()) dropAds(); continue; }
      if (a === 'reload') this.reload(f); if (a === 'nade') this.use(f, 'frag'); if (a === 'gear') this.use(f, f.tac);
      if (a === 'swap') this.swap(f, WEAPONS[f.weapon].side ? f.primary : 'klik'); if (a === 'primary') this.swap(f, f.primary); if (a === 'side') this.swap(f, 'klik');
      if (a === 'crouch') { if (f.sprinting && f.ground && f.slideCd <= 0) this.slide(f); else if (f.slide > 0) f.slide = 0; else f.crouch = !f.crouch; }
      if (a === 'jump') { if (f.slide > 0) { f.slide = 0; } if (f.crouch) f.crouch = false; }
    }
    this.hint = prompt(this, f); this.reach = f.mount || this.hint || this.nearGun(f);
    if (f.mount) { [f.yaw, f.pitch] = f.mount.point(f.yaw, f.pitch); f.want.x = f.want.z = 0; f.jump = f.sprint = f.sprinting = false; f.pkTo = 0; const e = f.mount; f.ads = input.ads && !e.busy; e.aim = f.ads ? 1 : 0; f.trigger = input.fire && !e.busy && e.ammo > 0; if (input.fire && !e.ammo && !e.busy && f.cool <= 0) { snd.play('dry'); f.cool = .3; e.reload(); dropAds(); } this.held = input.fire; return; }
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), l = Math.max(1, Math.hypot(input.x, input.z));
    f.want.x = (input.x * c + input.z * s) / l; f.want.z = (-input.x * s + input.z * c) / l;
    f.pkTo = this.reach && input.lean > 0 && !input.touch ? 0 : input.lean; if (Math.abs(f.pk) > .2) { f.want.x *= .6; f.want.z *= .6; } f.jump = input.jump; f.ads = input.ads && f.rl < 0 && !f.use; const sp = input.sprint && input.z < -.35;
    if (sp && !this.wasSp && f.crouch && !f.slide) f.crouch = false; this.wasSp = sp;
    f.sprint = sp && !f.crouch && !f.ads && !input.fire;
    let fire = input.fire; if (S.autofire && input.touch && !fire && this.aimed && this.aimed.team !== f.team && !this.aimed.civ && f.rl < 0) fire = true;
    const semi = (!w.auto || this.single(f)) && this.held && !(S.autofire && input.touch); this.held = fire; f.trigger = fire && !semi;
    // an empty weapon is reloaded without a second pull of the trigger
    if (!fire && f.ammo <= 0 && f.spare > 0 && f.rl < 0 && f.cool <= 0 && !f.use && f.alive) this.reload(f);
    if (fire && f.ammo <= 0 && f.rl < 0 && f.cool <= 0) { if (f.spare > 0) this.reload(f); else if (!semi) { snd.play('dry'); f.cool = .3; } }
  }
  // single shots or full auto, remembered per weapon for as long as the match lasts
  single(f) { return !!(f.me && this.singles?.[f.weapon]); }
  mode1(f) { const w = f.w; if (!w.auto) { this.hud.note('This weapon only fires single shots'); return; } const m = this.singles ||= {}; m[f.weapon] = !m[f.weapon]; this.vm.semis = m; this.vm.rv += .22; this.vm.roll += .05; this.held = true; snd.play('tap', .8); this.hud.note(m[f.weapon] ? 'Semi: one shot per click' : 'Auto: hold to keep firing'); }
  // peek: the upper body moves sideways past a corner, never into a wall
  peek(f, dt) {
    if (f.mount) { f.pk = f.ox = f.oz = 0; return; }
    const to = f.sprinting || f.slide > 0 || !f.ground ? 0 : f.pkTo; f.pk += (to - f.pk) * (1 - Math.exp(-dt * 12)); if (Math.abs(f.pk) < .004 && !to) { f.pk = f.ox = f.oz = 0; f.pkL = 0; return; }
    const k = Math.sign(f.pk) || 1, x = Math.cos(f.yaw) * k, z = -Math.sin(f.yaw) * k; A.set(f.p.x, f.p.y + f.eyeH() - .04, f.p.z); const room = clamp(this.world.ray(A, D.set(x, 0, z), .75).t - .2, 0, .5); f.pkL = room < f.pkL ? room : f.pkL + (room - f.pkL) * Math.min(1, dt * 14);
    const m = Math.abs(f.pk) * f.pkL; f.ox = x * m; f.oz = z * m;
  }
  slide(f) { f.slide = .78; f.slideCd = 1.15; const l = Math.hypot(f.v.x, f.v.z) || 1; f.sx = f.v.x / l; f.sz = f.v.z / l; f.crouch = true; snd.play('slide', .8, 0, this.world.under(f.p.x, f.p.z, f.p.y)); }
  assist(f) { // zachte hulp bij touch: dichtstbijzijnde zichtbare vijand vlak bij het richtpunt
    let b = null, bd = .13; f.eye(A);
    for (const o of this.fighters) { if (!o.alive || o.team === f.team || o.civ) continue; const dx = o.p.x - A.x, dz = o.p.z - A.z, d = Math.hypot(dx, dz); if (d > 45) continue; const y = wrap(Math.atan2(-dx, -dz) - f.yaw), p = Math.atan2(o.p.y + o.h * .68 - A.y, d) - f.pitch, a = Math.hypot(y, p); if (a < bd && !this.hazy(A, o.p) && this.world.sees(A, B.set(o.p.x, o.p.y + o.h * .7, o.p.z))) { b = { y: y * 5, p: p * 4 }; bd = a; } }
    return b;
  }

  motion(f, dt) {
    if (f.mount) { f.mount.spot(f.p); f.v.set(0, 0, 0); f.ground = true; f.h = H; f.stepY = 0; return; }
    const w = f.w, mv = Math.hypot(f.want.x, f.want.z);
    if (f.slide > 0) { f.slide -= dt; if (f.slide <= 0 || !f.ground && f.slide < .5) { f.slide = 0; f.crouch = false; } }
    const low = f.crouch || f.slide > 0, th = low ? HC : H;
    if (th > f.h) { const nh = Math.min(H, f.h + dt * 5); if (this.world.free(f.p.x, f.p.z, f.p.y + .01, f.p.y + nh)) f.h = nh; else if (f.me && !f.slide) f.crouch = true; } else f.h = Math.max(th, f.h - dt * 6);
    f.sprinting = f.sprint && mv > .3 && f.slide <= 0;
    let sp = (f.sprinting ? RUN : low ? LOW : f.ads ? AIM : WALK) * w.move * (f.me ? 1 : .94) * (f.use ? .8 : 1);
    if (f.slide > 0) { const k = 2.6 + 5.6 * (f.slide / .78); f.v.x = f.sx * k; f.v.z = f.sz * k; }
    else { const a = Math.min(1, dt * (f.ground ? mv ? 9 : 12 : 2.2)); f.v.x += (f.want.x * sp - f.v.x) * a; f.v.z += (f.want.z * sp - f.v.z) * a; }
    f.jcd = (f.jcd || 0) - dt;
    if (f.jump && f.ground && f.jcd <= 0 && f.h > 1.5) { f.v.y = 6.9; f.ground = false; f.jcd = .38; if (f.me) snd.play('jump', .8); }
    f.v.y -= 19.5 * dt; const vy = f.v.y, g = f.ground; this.world.move(f, dt); f.stepY *= Math.exp(-14 * dt);
    if (!g && f.ground && vy < -4) { const k = this.world.under(f.p.x, f.p.z, f.p.y); if (!f.me) this.at('land', f.p, .5, 16, k); else { snd.play('land', Math.min(1, -vy / 11), 0, k); this.vm.landed(-vy); this.land = Math.min(.2, -vy * .014); } }
    // one footstep per stride; the camera and the weapon bob on the same count
    const s = Math.hypot(f.v.x, f.v.z); if (f.ground && s > .5 && !f.slide) this.stride(f, s * dt / (s > 5 ? 1.82 : low ? 1.02 : 1.38), low);
  }
  stride(f, d, low) { const a = Math.floor(f.gait + .5); f.gait += d; if (Math.floor(f.gait + .5) === a) return; const run = f.sprinting, k = this.world.under(f.p.x, f.p.z, f.p.y), v = (low ? .12 : run ? .62 : .36) * (.86 + Math.random() * .28); if (k === 'water') this.fx.splash(A.set(f.p.x, f.p.y, f.p.z), run ? 1 : .55); if (f.me) snd.play('step', v * .55, a % 2 ? .1 : -.1, k, { run }); else this.at('step', f.p, v, 21, k, { run }); if (run && (k === 'sand' || k === 'snow' || k === 'gravel') && f.p.distanceTo(this.cam.position) < 16) this.fx.dust(A.set(f.p.x, f.p.y + .05, f.p.z), k === 'snow' ? '#eef2f5' : this.world.map.dust || '#b9a78c', 1, .32); }
  // geluid op een plek in de wereld
  at(name, p, vol, range, arg, o) { const c = this.cam.position, d = c.distanceTo(p); if (d > range) return; const r = wrap(Math.atan2(-(p.x - c.x), -(p.z - c.z)) - this.cam.rotation.y), wall = d > 3 && !this.world.sees(c, HEAR.set(p.x, p.y + 1.3, p.z)); snd.play(name, vol * (1 - d / range) ** (name === 'shotAt' ? 1.15 : 1.6) * (wall ? name === 'shotAt' ? .85 : .7 : 1), -Math.sin(r) * Math.min(.85, d / 6), arg, { ...o, dist: d, delay: d > 6 ? d / 343 : 0, low: wall ? name === 'shotAt' ? Math.max(1900, 5600 - d * 60) : Math.max(700, 2600 - d * 30) : 0 }); }

  reload(f) { const w = f.w; if (f.rl >= 0 || f.use || f.ammo >= w.mag || f.spare <= 0) return; f.rl = 0; f.rs = 0; if (f.me) dropAds(); }
  reloadSounds(f) { const t = f.rl / f.w.reload, m = f.weapon === 'donder' ? [[.2, 'shellin'], [.38, 'shellin'], [.56, 'shellin'], [.74, 'shellin'], [.86, 'pump']] : MOVES[f.weapon]?.sound ? MOVES[f.weapon].sound : [[.19, 'magout'], [.3, 'cloth'], [.63, 'magin'], [.7, 'tap'], [.86, 'bolt']]; while (f.rs < m.length && t > m[f.rs][0]) snd.play(m[f.rs++][1], .85, 0, { klik: 1.18, naald: .88, condor: .74, valk: .9, kestrel: .95, anvil: .82, swallow: 1.08, tokyo: 1.16 }[f.weapon]); }
  swap(f, id) { if (f.weapon === id || f.use) return; f.arm(id); f.rl = -1; f.cool = .56; f.char.setGun(id); if (f.me) { this.vm.gun(id, f.skin); dropAds(); snd.play('holster', .8); setTimeout(() => { if (f.alive && f.weapon === id) snd.play('swap', .8); }, 210); this.ads = 0; } }

  friendInLine(f) { f.eye(A); f.dir(D); for (const o of this.fighters) if (o !== f && o.alive && (o.team === f.team || o.civ || o.surr)) { B.set(o.p.x - A.x, 0, o.p.z - A.z); const d = B.length(); if (d < 14 && B.dot(D) > 0 && Math.abs(B.x * D.z - B.z * D.x) < .5) return true; } return false; }
  // straal tegen alle spelers: hoofd en lijf als dozen
  trace(o, d, max, self) {
    let hit = null, t = max; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    const slab = (x, y0, y1, z, r) => { const a = (x - r - o.x) * ix, b = (x + r - o.x) * ix, c = (y0 - o.y) * iy, e = (y1 - o.y) * iy, f = (z - r - o.z) * iz, g = (z + r - o.z) * iz, n = Math.max(0, Math.min(a, b), Math.min(c, e), Math.min(f, g)), m = Math.min(t, Math.max(a, b), Math.max(c, e), Math.max(f, g)); return n <= m ? n : -1; };
    for (const e of this.fighters) { if (e === self || !e.alive) continue; const h = e.h, n = e.p.y + h * .785; let q = slab(e.p.x + e.ox, n, e.p.y + h + .04, e.p.z + e.oz, .25); if (q >= 0) { t = q; hit = { f: e, head: true, t }; } if (e.pk) { q = slab(e.p.x + e.ox * .6, e.p.y + h * .45, n, e.p.z + e.oz * .6, .36); if (q >= 0) { t = q; hit = { f: e, head: false, t }; } } q = slab(e.p.x, e.p.y, e.pk ? e.p.y + h * .5 : n, e.p.z, .4); if (q >= 0) { t = q; hit = { f: e, head: false, t }; } }
    return hit;
  }

  // remembers where on the body a shot went in
  mark(h, o, d) {
    const e = h.f, x = Math.cos(e.yaw), z = -Math.sin(e.yaw), l = d.x * d.x + d.z * d.z || 1, t = ((e.p.x - o.x) * d.x + (e.p.z - o.z) * d.z) / l, X = o.x + d.x * t - e.p.x - e.ox * .5, Z = o.z + d.z * t - e.p.z - e.oz * .5, s = X * x + Z * z, y = (o.y + d.y * h.t - e.p.y) / e.h;
    e.hitP = { t: this.time, side: s < 0 ? -1 : 1, part: h.head ? 'head' : y < .47 ? 'leg' : Math.abs(s) > .19 ? 'arm' : y < .60 ? 'belly' : 'chest' }; if (!e.me && e.own) e.char.flinch(e.hitP.part, e.hitP.side, d.x * Math.sin(e.yaw) + d.z * Math.cos(e.yaw) < 0);
  }
  fire(f) {
    if (f.cool > 0 || f.rl >= 0 || f.use) return; const e0 = f.mount, w = e0 ? MG : f.w; if (e0 && (e0.busy || !e0.ammo)) return; if (!e0 && f.ammo <= 0) { this.reload(f); return; }
    if (f.me && f.slide <= 0 && f.sprinting) return;
    f.cool = 60 / w.rpm + (w.auto && f.cool > -.04 && !(f.me && this.single(f)) ? f.cool : 0); // what a picture came too late is made up for, so the rate is right at every frame rate
    if (e0) { e0.fired(); } else f.ammo--; f.safe = 0; const hush = !e0 && (f.me ? w.quiet : hushed(f.weapon)), calm = !e0 && f.me && w.steady < 1 && f.crouch && f.ground && Math.hypot(f.v.x, f.v.z) < .4 ? w.steady : 1; if (!hush) f.spotted = 1.6; f.brain?.fired(); f.char.shot();
    f.eye(A); const base = f.dir(V()), aim = f.me ? this.ads : f.ads ? 1 : 0, mv = Math.min(1, Math.hypot(f.v.x, f.v.z) / 5.4);
    const spread = f.me ? w.spread * (this.vm.laser ? .75 : 1) * (1 - aim) * (.55 + mv * .7 + (f.ground ? 0 : .8) + f.bloom * .5 - (f.crouch ? .2 : 0)) + w.ads * aim * (1 + mv) : w.pellets ? w.spread : .012;
    f.bloom = Math.min(1.6, f.bloom + .22);
    const mz = V().copy(A).addScaledVector(base, .7); mz.x += Math.cos(f.yaw) * .16 * (1 - aim); mz.z -= Math.sin(f.yaw) * .16 * (1 - aim); mz.y -= .13; if (e0) { e0.mouth(mz); if (f.me && aim < .9) { const c = this.cam.position, o = V().copy(c).addScaledVector(base, 1.35), far = this.world.ray(o, base, 90).t; e0.from(A); base.set(o.x + base.x * far - A.x, o.y + base.y * far - A.y, o.z + base.z * far - A.z).normalize(); } else e0.from(A); }
    const hits = new Map(); const show = this.view === 'me' || this.view === 'down';
    for (let i = 0; i < (w.pellets || 1); i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread; D.copy(base); const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw); N.set(rx, 0, rz).cross(base); D.addScaledVector(N, Math.sin(a) * r); D.x += rx * Math.cos(a) * r; D.z += rz * Math.cos(a) * r; D.normalize();
      const W = this.world.ray(A, D, 130), Fi = show ? this.world.fine(A, D, W) : null; if (Fi) W.t = Fi.t; const h = this.trace(A, D, W.t, f), t = h ? h.t : W.t, end = V().copy(A).addScaledVector(D, t);
      if (show) this.fx.tracer(mz, end, this.lead(f, w), f.me && !e0 ? w.trace : 0); if (this.shots.length > 500) this.shots.shift(); if (i < 3) { this.shots.push({ t: this.time, a: mz, b: end, id: f.id }); if (!i) this.net?.shot(f, end); }
      if (h) { if (h.f.team === f.team || (h.f.civ || h.f.surr) && !f.human) continue; const fall = t < w.range[0] ? 1 : t > w.range[1] ? w.range[2] : 1 + (w.range[2] - 1) * (t - w.range[0]) / (w.range[1] - w.range[0]); let d = w.dmg * fall * (h.head ? 1.6 : 1); const e = hits.get(h.f) || { d: 0, head: false }; this.mark(h, A, D); e.d += d; e.head ||= h.head; hits.set(h.f, e); if (show) this.fx.blood(end, N.copy(D).negate()); if (!i && !f.me) this.at('flesh', end, .5, 16); }
      else if (W.axis >= 0 && show) { if (Fi) N.set(...Fi.n); else N.set(0, 0, 0).setComponent(W.axis, W.sign); const k = Fi ? Fi.k : W.id < 0 ? this.world.under(end.x, end.z, end.y) : this.world.sideOf(W.id); const n = N.clone(), q = w.dmg > 90 ? 1.7 : w.pellets ? .8 : 1; const dr = this.doorOf(W.id); this.fx.land(t, () => { if (dr) this.markDoor(dr, end, n, k, q); else this.fx.hole(end, n, k, q); this.fx.impact(end, n, k); if (i < 2) this.at('impact', end, .5, 26, k); }); }
      if (!i) this.graze(A, end, f, w.dmg);
      if (!f.me && i < 2) this.whizz(mz, end);
    }
    for (const [e, h] of hits) this.damage(e, h.d * (f.me ? 1 : (f.brain?.mate ? .9 : this.L.dmg) * (e.human ? 1 : .62)), f, e0 ? 'anvil' : f.weapon, h.head);
    if (f.me) { snd.play('shot', .85, 0, w.sound, hush ? { hush: 1 } : undefined); if (e0) { this.fx.flame(mz, 1.05); this.fx.muzzle(mz, base, 1.5, aim); } else { this.vm.fire(); const big = (w.pellets ? 1.7 : w.scope ? 1.5 : f.weapon === 'klik' || w.sound === 'buzz' ? .75 : 1) * (w.flash < .2 ? .24 : Math.min(1.15, .4 + w.flash * .6)); f.dir(D); this.fx.muzzle(this.vm.mouth(this.cam, .95, A), D, big, aim); } const k = (1 - aim * .25) * calm; this.rec = (this.rec || 0) + w.recoil[0] * k; f.pitch = Math.min(1.5, f.pitch + w.recoil[0] * k); f.yaw += (Math.random() - .5) * 2 * w.recoil[1] * k; this.shake = Math.min(.03, this.shake + w.recoil[0] * .35 * calm); if (e0 || w.flash > .4) this.fx.flash(mz, 20 * (e0 ? 1 : Math.min(1.2, w.flash)), .07); if (e0) this.brassAt(e0); else if (!w.pellets && (!w.scope || w.semi)) this.brass(f); else this.lateB = .34; }
    else { this.gunAt(f); if (show) { this.fx.flame(e0 ? A.copy(mz) : f.char.muzzle(A.copy(mz)), f.weapon === 'kestrel' || f.weapon === 'valk' ? .3 : .55); if (f.p.distanceTo(this.cam.position) < 18) this.brass(f); if (f.p.distanceTo(this.cam.position) < 25) this.fx.flash(mz, 12); } for (const o of this.fighters) if (o.brain && o.alive && o.team !== f.team && !o.brain.target && Math.random() < .12 && o.p.distanceTo(f.p) < (hush ? 7 : 20)) o.brain.hear(f.p); }
    if (f.me) for (const o of this.fighters) if (o.brain && o.alive && o.team !== f.team && Math.random() < .3 && o.p.distanceTo(f.p) < (hush ? 7 : 22)) o.brain.hear(f.p);
  }

  damage(e, d, by, weapon, head) {
    if (!e.alive || e.safe > 0 || this.state !== 'play' || this.phase !== 'live') return; d = Math.round(d); if (d <= 0) return;
    if (!e.own) { if (by?.own) { this.net.send('h', by.id, e.id, d, head ? 1 : 0, weapon); if (by.me) this.tally(e, Math.min(d, Math.max(1, e.hp)), head); } return; } if (e.me && this.mode.practice) d = Math.ceil(d * .7);
    if (e.armor > 0) { const a = Math.min(e.armor, Math.ceil(d * .7)); e.armor -= a; d -= a; if (e.me && e.armor <= 0) this.hud.note('Plate broken'); } const real = Math.min(d, Math.ceil(e.hp)); e.hp -= d; e.hurtT = 0; if (by && by !== e) e.by.set(by.id, (e.by.get(by.id) || 0) + real); e.brain?.hurtBy(by, real);
    if (by?.me && e !== by) this.tally(e, real, head);
    if (e.me) { snd.play('hurt', .8); this.shake = Math.min(.06, this.shake + d * .0007); if (by) this.hud.from(by.p); this.vm.flinch(by && by !== e ? Math.sin(Math.atan2(by.p.x - e.p.x, by.p.z - e.p.z) - e.yaw) : 0, Math.min(1.1, .25 + d * .016)); }
    if (e.hp <= 0) this.kill(e, by, weapon, head);
  }
  tally(e, real, head) { if (!this.combo) this.combo = { d: 0, kills: 0, pts: 0 }; Object.assign(this.combo, { name: e.name, t: 2.4 }); this.combo.d += real; snd.play(head ? 'head' : 'hit', .7); this.hud.hit(e.hp - (e.own ? 0 : real) <= 0, head); }
  // a door that was hit, if it was one, and the hole in its own face, so that it turns along when the door opens
  doorOf(id) { const q = id >= 0 && this.raid && this.world.solids[id]?.door; return q ? this.raid.doors.find(d => d.d === q) : null; }
  markDoor(d, p, n, k, q) { if (d.open) return; const x = d.d.ax === 'x', s = Math.sign(x ? n.z : n.x); if (!s) return; const e = p.clone(); if (x) e.z = d.d.z + s * DOOR[s > 0 ? 0 : 1]; else e.x = d.d.x + s * DOOR[s > 0 ? 0 : 1]; this.fx.hole(e, n, k, q, d.root); }
  // which part of the body was hit, seen from the wounded one
  wound(e, dir, weapon, head) {
    const h = e.hitP && this.time - e.hitP.t < .3 ? e.hitP : null, r = Math.random(), back = -(dir.x * Math.sin(e.yaw) + dir.z * Math.cos(e.yaw)) > .25; let part = head ? 'head' : h ? h.part : r < .45 ? 'chest' : r < .65 ? 'belly' : r < .85 ? 'leg' : 'arm', side = h?.side || (r * 7 % 1 < .5 ? -1 : 1); if (weapon === 'granaat' || weapon === 'lucht') part = 'chest';
    if (back && (part === 'chest' || part === 'belly' || part === 'arm')) part = 'back'; if (part === 'leg' && (back || r < .15)) part = 'calf'; return { part, side };
  }
  kill(e, by, weapon, head) { const help = [...e.by].filter(([id, d]) => d >= 35 && id !== by?.id).map(q => q[0]).slice(0, 4); this.net?.send('k', e.id, by ? by.id : -1, weapon, head ? 1 : 0, help); this.applyKill(e, by, weapon, head, help); }
  applyKill(e, by, weapon, head, help) {
    if (this.state === 'end') return; e.diedAt = this.time; if (e.surr && by?.me) this.hud.note('He had surrendered');
    if (e.mount) this.leave(e, true); e.alive = false; e.hp = 0; e.use = null; e.armor = 0; e.dead = 0; e.deaths++; e.rl = -1;
    if (by && by !== e) {
      if (!e.civ && !e.surr) by.kills++; const pts = e.civ ? -200 : e.surr ? -150 : PTS.kill + (head ? PTS.head : 0); by.score = Math.max(0, by.score + pts); if (this.mode.teams && !this.raid && !this.mode.rounds && !this.mode.hill) this.teamScore[by.team]++;
      if (by.me && !this.raid && weapon !== 'lucht') this.air.count(by); if (by.me && !e.civ) { this.combo ||= { name: e.name, d: 100, kills: 0, pts: 0 }; this.combo.t = 2.4; this.combo.kills++; this.combo.pts += pts; if (head) { this.heads++; this.combo.head = true; } this.streak++; this.best = Math.max(this.best, this.streak); snd.play('kill', .9); }
    } else if (by === e) e.score = Math.max(0, e.score - 50);
    for (const id of help) { const f = this.fighters[id]; if (f && f !== by) { f.score += PTS.assist; f.assists++; if (f.me) this.hud.note('Assist +' + PTS.assist); } }
    this.hud.feed(by, e, weapon, head, this.mode.teams);
    if (by?.brain && by !== e) by.brain.N.proud(); if (!e.civ && this.mode.teams) for (const o of this.fighters) if (o.brain && o !== e && o.alive && !o.surr && o.team === e.team) { const d = o.p.distanceTo(e.p); if (d < 13 && Math.abs(o.p.y - e.p.y) < 3 && (d < 4 || this.world.sees(o.eye(B), N.set(e.p.x, e.p.y + .8, e.p.z)))) o.brain.N.scare(.34 * (1 - d / 22), by && by !== e ? by.p : null, 'down'); }
    const dir = by ? A.subVectors(e.p, by.p).setY(0).normalize() : A.set(0, 0, 0);
    if (e.me) {
      this.streak = 0; snd.play('die'); this.killer = by; this.deadT = 0; this.dieAt = this.time; this.view = 'down'; e.ads = false; dropAds(); this.hud.died(by, weapon, head); this.combo = null; e.trigger = false;
    } else { if (this.view !== 'cam') { e.char.root.visible = true; const w = this.wound(e, dir, weapon, head); e.char.break({ dir: { x: dir.x || Math.sin(e.yaw), z: dir.z || Math.cos(e.yaw) }, v: e.v, world: this.world, part: w.part, side: w.side, blast: weapon === 'granaat' ? 3.4 : weapon === 'lucht' ? 4.6 : WEAPONS[weapon]?.pellets ? 1.1 : 0 }); } this.at('die', e.p, .35, 25); }
    if (Math.random() < .7 && this.packs.length < 8 && !this.mode.rounds && !e.civ) { const m = this.fx.mesh('pack'), y = this.world.floor(e.p.x, e.p.z, e.p.y + .1); m.position.set(e.p.x, y, e.p.z); this.scene.add(m); this.packs.push({ m, t: 22 }); }
    const lim = this.host && !this.mode.rounds && !this.mode.hill ? this.mode.limit : 0; if (lim && (this.mode.teams ? Math.max(...this.teamScore) >= lim : by && by.kills >= lim)) this.finish();
  }

  nadeTick(ticks) {
    if (!this.nades.length) return; const dt = TICK;
    for (const n of [...this.nades]) {
      if (!n.p) { n.p = n.m.position.clone(); n.o = n.p.clone(); } const p = n.p; let sp = n.v.length();
      for (let i = 0; i < ticks && n.t > 0; i++) { n.o.copy(p);
      n.t -= dt; n.v.y -= 18 * dt; sp = n.v.length();
      if (sp > .05) { D.copy(n.v).divideScalar(sp); const r = this.world.ray(p, D, sp * dt + .1); if (r.axis >= 0) { p.addScaledVector(D, Math.max(0, r.t - .1)); const a = 'xyz'[r.axis]; if (Math.abs(n.v[a]) > 1.5) this.at('bounce', p, .7, 25); n.v[a] *= -.42; for (const b of 'xyz') if (b !== a) n.v[b] *= .72; } else p.addScaledVector(n.v, dt); }
      if (p.y < .09) p.y = .09; n.m.rotation.x += sp * dt * 2; n.m.rotation.z += sp * dt; }
      n.m.position.lerpVectors(n.o, p, this.part);
      if (n.t <= 0) {
        this.scene.remove(n.m); this.nades.splice(this.nades.indexOf(n), 1); const c = p.clone(); c.y += .15;
        if (n.k === 'flash') { c.y += .2; if (this.view !== 'cam') this.fx.burst(c); this.at('bang', c, 1.1, 80); this.dazzle(c, n.by); this.fright(c, 12, .5); continue; }
        if (n.k === 'smoke') { const s = { p: V().set(c.x, c.y + 1.1, c.z), r: 4.1, t: 15, a: 15 }; this.smokes.push(s); this.fx.smoke(s); this.at('hissing', c, 1, 30); continue; }
        if (this.view !== 'cam') this.fx.explode(c, this.world.under(c.x, c.z, c.y)); this.at('boom', c, 1.3, 120); if (!n.ghost) this.fright(c, 15, .7); const q = this.me.p.distanceTo(c); if (q < 14) { this.shake = Math.min(.09, this.shake + (14 - q) * .008); if (this.me.alive) this.vm.flinch(0, (14 - q) / 11); }
        if (!n.ghost) for (const e of this.fighters) { if (!e.alive || e.team === n.by.team && e !== n.by) continue; const d = B.set(e.p.x, e.p.y + e.h * .5, e.p.z).distanceTo(c); if (d < 6.5 && (d < 1.2 || this.world.sees(c, B))) this.damage(e, 135 * (1 - d / 6.5) ** .8 * (e === n.by ? .6 : 1), n.by, 'granaat', false); }
      }
    }
  }
  packTick(dt) {
    for (const k of [...this.packs]) { k.t -= dt; k.m.rotation.y += dt * 1.4; k.m.visible = this.view !== 'cam'; const f = this.me; let gone = k.t <= 0;
      if (f.alive && Math.hypot(f.p.x - k.m.position.x, f.p.z - k.m.position.z) < 1.1 && Math.abs(f.p.y - k.m.position.y) < 1.4) { gone = true; for (const id in f.bag) f.bag[id].spare = Math.min(f.spec(id).spare, f.bag[id].spare + f.spec(id).mag); if (f.nades < 2) f.nades++; if (f.tacN < GEAR[f.tac].n) f.tacN++; snd.play('pick'); this.hud.note('Ammo picked up'); }
      if (gone) { this.scene.remove(k.m); this.packs.splice(this.packs.indexOf(k), 1); } }
  }

  /* ---------- killcam ---------- */
  record(dt) {
    this.rt -= dt; if (this.rt > 0) return; this.rt = 1 / HZ; const s = this.ring[this.ri = (this.ri + 1) % RING]; s.t = this.time;
    for (let i = 0, o = 0; i < this.fighters.length; i++, o += 9) { const f = this.fighters[i], d = s.d; d[o] = f.r.x; d[o + 1] = f.r.y; d[o + 2] = f.r.z; d[o + 3] = f.yaw; d[o + 4] = f.pitch; d[o + 5] = Math.hypot(f.v.x, f.v.z); d[o + 6] = f.h; d[o + 7] = (f.alive ? 1 : 0) | (f.crouch ? 2 : 0) | (f.slide > 0 ? 4 : 0) | (f.ground ? 8 : 0) | (f.rl >= 0 ? 16 : 0) | (f.ads ? 32 : 0) | (f.sprinting ? 64 : 0) | (f.use ? 256 : 0) | (f.pk < -.3 ? 512 : 0) | (f.pk > .3 ? 1024 : 0); d[o + 8] = WAT[f.weapon]; }
  }
  sample(t) { let a = null, b = null; for (let k = 0; k < RING; k++) { const s = this.ring[(this.ri - k + RING) % RING]; if (s.t < 0) break; if (s.t <= t) { a = s; break; } b = s; } a ??= b; b ??= a; return a && { a, b, k: a === b ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1) }; }
  deadTick(dt) {
    this.deadT += dt;
    if (this.state === 'end') return;
    if (this.view === 'down' && this.deadT > 1.25) { if (this.killer && !this.killer.me) { this.view = 'cam'; this.kt = Math.max(.1, this.dieAt - 3.1); if (this.dot) this.dot.visible = false; this.vm.theirs = true; this.vm.gun(this.killer.weapon, save.gunskin, true); this.vm.shine(9, 9); this.fx.clear(); for (const f of this.fighters) f.char.heal(); this.hud.killcam(true); } else if (this.deadT > 2) { this.again(); return; } else this.hud.killcam(false); }
    const q = input.queue.splice(0); if ((q.includes('jump') || this.skip) && this.deadT > 1.3) { this.skip = false; if (this.view === 'spec') this.spec(1); else this.again(); return; } this.skip = false;
    if (this.view === 'spec') { if (!this.mate || !this.mate.alive || this.mate.gone) this.spec(0); return; }
    if (this.view === 'cam') { const was = this.kt; this.kt += dt; for (const s of this.shots) if (s.t > was && s.t <= this.kt) { this.fx.tracer(s.a, s.b); if (s.id === this.killer.id) { this.vm.fire(); snd.play('shot', .45, 0, WEAPONS[this.killer.weapon].sound); } } if (this.kt > this.dieAt + .45) this.again(); }
  }
  again() { if (this.mode.rounds || this.raid) { this.endCam(); this.view = 'spec'; this.mate = null; this.spec(0); } else this.respawn(); }
  spec(step) { const L = this.fighters.filter(f => !f.me && f.alive && !f.gone && f.team === this.me.team); const i = L.indexOf(this.mate); this.mate = L[(Math.max(0, i) + step) % L.length] || null; this.hud.spectate(this.mate?.name || null, L.length); }
  respawn() { this.endCam(); this.spawn(this.me); }
  endCam() { if (this.view === 'cam') { this.fx.clear(); for (const f of this.fighters) { f.char.heal(); f.char.root.visible = f.alive && !f.me; f.char.setGun(f.weapon); } } this.hud.killcam(null); }

  /* ---------- beeld ---------- */
  visuals(dt) {
    const me = this.me, cam = this.cam, S = save.set; this.shake = Math.max(0, this.shake - dt * .11); this.land = (this.land || 0) * Math.exp(-9 * dt);
    const base = this.app.vfov(S.fov); let fov = base;
    if (this.view === 'cam') {
      const s = this.sample(this.kt); if (!s) return; const { a, b, k } = s, ids = WID, L = (i, o) => a.d[i * 9 + o] + (b.d[i * 9 + o] - a.d[i * 9 + o]) * k;
      this.fighters.forEach((f, i) => { const fl = a.d[i * 9 + 7], yaw = a.d[i * 9 + 3] + wrap(b.d[i * 9 + 3] - a.d[i * 9 + 3]) * k; const vis = !!(fl & 1); f.char.root.visible = vis && f !== this.killer;
        if (f === this.killer) { this.kpk = (this.kpk || 0) + ((fl & 1024 ? 1 : fl & 512 ? -1 : 0) - (this.kpk || 0)) * Math.min(1, dt * 12); cam.position.set(L(i, 0) + Math.cos(yaw) * this.kpk * .45, L(i, 1) + L(i, 6) - EYE, L(i, 2) - Math.sin(yaw) * this.kpk * .45); cam.rotation.set(L(i, 4), yaw, -this.kpk * .16); const sp = L(i, 5), gid = ids[a.d[i * 9 + 8]]; this.kads = clamp((this.kads || 0) + (fl & 32 ? dt : -dt) * 5, 0, 1); fov = base + (Math.max(34, WEAPONS[gid].zoom) - base) * this.kads; this.vm.update({ ads: !!(fl & 32) && !WEAPONS[gid].scope, sprint: !!(fl & 64), slide: false, speed: sp, ground: !!(fl & 8), dx: 0, dy: 0, reload: fl & 16 ? .4 : -1, lit: true }, dt); }
        else { f.char.setGun(ids[a.d[i * 9 + 8]]); f.char.pose({ p: A.set(L(i, 0), L(i, 1), L(i, 2)), yaw, pitch: L(i, 4), speed: L(i, 5), crouch: fl & 2, slide: fl & 4, ground: fl & 8, reload: fl & 16, pk: fl & 1024 ? 1 : fl & 512 ? -1 : 0 }, dt); } });
      this.scoped = false; this.setFov(fov); return;
    }
    for (const f of this.fighters) { if (f.me) continue; const c = f.char; if (c.dead) { if (!c.tickBreak(dt)) c.root.visible = false; } else if (f.alive) c.pose({ p: A.copy(f.r), yaw: f.yaw, pitch: f.pitch, speed: Math.hypot(f.v.x, f.v.z), crouch: f.crouch, slide: f.slide > 0, ground: f.ground, reload: f.rl >= 0, use: !!f.use, mount: !!f.mount, free: !!f.free, surr: !!f.surr, fear: f.fear || 0, cower: !!f.cower, lame: f.hp < 35, alert: f.ads || !!f.brain?.target || f.brain?.alert > 0 || f.hurtT < 3, pk: f.pk * f.pkL * 2 }, dt); if (f.mount || f.civ || f.surr) c.gun.visible = false; else if (!c.hid) c.gun.visible = true; }
    if (this.view === 'spec') { const m = this.mate; this.scoped = false; this.setFov(base); if (!m) { cam.rotation.set(-.35, cam.rotation.y + dt * .06, 0); return; } this.sy = this.sy === undefined ? m.yaw : this.sy + wrap(m.yaw - this.sy) * Math.min(1, dt * 7); this.spx = (this.spx || 0) + (m.pitch * .6 - (this.spx || 0)) * Math.min(1, dt * 6); A.set(m.r.x, m.r.y + m.h - .12, m.r.z); D.set(Math.sin(this.sy) * .93 + Math.cos(this.sy) * .3, .2, Math.cos(this.sy) * .93 - Math.sin(this.sy) * .3).normalize(); cam.position.copy(A).addScaledVector(D, Math.max(.35, Math.min(2.7, this.world.ray(A, D, 3).t - .25))); cam.rotation.set(this.spx - .1, this.sy, 0); return; }
    if (this.view === 'down') { const k = Math.min(1, this.deadT * 2.4), e = k * k; cam.position.set(me.r.x, me.r.y + this.eyeY * (1 - e) + .3 * e, me.r.z); cam.rotation.set(me.pitch * (1 - e) + .1 * e, me.yaw, .9 * e); this.scoped = false; this.setFov(base); return; }
    for (const e of this.guns) e.tick(dt, cam.position, (k, v) => e === me.mount ? snd.play(k, v) : this.at(k, e.p, v, 18));
    // eigen ogen
    if (me.mount) { const e = me.mount; this.ads = clamp((this.ads || 0) + (me.ads ? dt : -dt) * 6, 0, 1); if (this.rec > 0) { const r = Math.min(this.rec, dt * (.05 + this.rec * 5) * (me.trigger ? .25 : 1)); this.rec -= r; me.pitch -= r * .75; } [me.yaw, me.pitch] = e.point(me.yaw, me.pitch); e.yaw = e.ty; e.pitch = e.tp; e.tick(0, cam.position); e.eye(cam.position); const z = this.ads, q = e.look(), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), side = q ? q[0] : 0, back = -.085 * (1 - z) + (q ? q[2] : 0); cam.position.x += cy * side + sy * back; cam.position.z += cy * back - sy * side; cam.position.y += .165 * (1 - z) + (q ? q[1] : 0); const j = () => (Math.random() - .5) * this.shake * .8; cam.rotation.set(me.pitch + j() + (q ? q[4] : 0), me.yaw + j() + (q ? q[3] : 0), q ? q[5] : j() * .6); this.setFov(base + (base * .62 - base) * z * z * (3 - 2 * z)); this.scoped = ''; this.lit = true; if (this.dot) this.dot.visible = false; this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .14; me.dir(D); e.from(A); const W = this.world.ray(A, D, 90), h = this.trace(A, D, W.t, me); this.aimed = h && !this.hazy(A, h.f.p) ? h.f : null; if (this.aimed) this.aimed.spotted = Math.max(this.aimed.spotted, .4); snd.inside(this.world.roofed(me.p)); } this.white = Math.max(0, this.white - dt * (this.white > .6 ? .42 : .3)); return; }
    const w = me.w; this.ads = clamp((this.ads || 0) + (me.ads ? dt : -dt) / w.adsT, 0, 1); const e = this.ads * this.ads * (3 - 2 * this.ads);
    if (this.rec > 0) { const r = Math.min(this.rec, dt * (.05 + this.rec * 5) * (me.trigger ? .25 : 1)); this.rec -= r; me.pitch -= r * .75; }
    this.eyeY += (me.eyeH() - this.eyeY) * Math.min(1, dt * 18); const sp = Math.hypot(me.v.x, me.v.z), bt = me.rg * Math.PI, bob = me.ground && !me.slide ? Math.min(1, sp / RUN) * (1 - e * .8) : 0;
    const bc = S.cam ? 1 : 0, str = (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) / RUN, side = (me.slide > 0 ? .07 : 0) - bc * str * .035; this.lean += (side - this.lean) * Math.min(1, dt * 10); const sh = this.shake, j = () => (Math.random() - .5) * sh;
    cam.position.set(me.r.x + me.ox, me.r.y + this.eyeY - this.land + Math.abs(Math.cos(bt)) * (.026 + bc * .016) * bob - Math.abs(me.pk) * .05, me.r.z + me.oz); cam.rotation.set(clamp(me.pitch + j() + bc * Math.cos(bt * 2) * .0026 * bob * (1 - e), -1.55, 1.55), me.yaw + j() + bc * Math.sin(bt) * .0034 * bob * (1 - e), this.lean - me.pk * .16 + j() + Math.sin(bt) * (.004 + bc * .006) * bob);
    const spFov = me.sprinting || me.slide > 0 ? 5 : 0; this.sf = (this.sf || 0) + (spFov - (this.sf || 0)) * Math.min(1, dt * 8);
    const zm = this.vm.def?.zoom; fov = base + this.sf + ((zm === 'x6' ? 12.4 : zm ? 24.4 : base * (w.scope ? 54 : w.zoom) / 70) - base) * e; this.setFov(fov);
    this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .14; me.eye(A); this.lit = this.world.ray(A, this.world.sunDir, 80).t >= 79; me.dir(D); const W = this.world.ray(A, D, 90), h = this.trace(A, D, W.t, me); this.aimed = h && !this.hazy(A, h.f.p) ? h.f : null; snd.inside(this.world.roofed(A)); if (me.hp < 30 && me.alive && (this.hb = (this.hb || 0) + 1) % 6 === 0) snd.play('heart', .5 * (1 - me.hp / 40)); if (this.aimed) this.aimed.spotted = Math.max(this.aimed.spotted, .4); }
    this.scoped = zm && this.ads > .82 ? zm : '';
    this.vm.update({ ads: me.ads, sprint: me.sprinting, slide: me.slide > 0, speed: sp, ground: me.ground, dx: this.ldx || 0, dy: this.ldy || 0, reload: me.rl < 0 ? -1 : me.rl / w.reload, lit: this.lit, use: me.use, gait: me.rg * Math.PI, vy: me.v.y, empty: me.ammo === 0, ammo: me.ammo, rain: this.world.weather?.group.visible === false ? 0 : this.world.rain, lit2: this.world.roofed(cam.position) ? 0 : 1 }, dt); this.laser(me); this.white = Math.max(0, this.white - dt * (this.white > .6 ? .42 : .3));
  }
  // the flashlight shines from the weapon, a little to the left, on what lies ahead
  torch(dt) {
    const L = this.spot; if (!L) return; const vm = this.vm, on = vm.torch && vm.torchOn && this.view === 'me' && this.me.alive && !this.me.mount, to = on ? 1 : 0; this.tk = (this.tk || 0) + (to - (this.tk || 0)) * Math.min(1, dt * 26); L.intensity = this.tk < .01 ? 0 : 62 * this.tk; if (!L.intensity) return; L.color.set(vm.torch || '#fff'); const c = this.cam; LQ.setFromEuler(LE.set(vm.devX || 0, vm.devY || 0, 0)); D.set(0, 0, -1).applyQuaternion(LQ).applyQuaternion(c.quaternion); L.position.set(-.05, -.12, 0).applyQuaternion(c.quaternion).add(c.position); L.target.position.copy(c.position).addScaledVector(D, 12); L.target.updateMatrixWorld();
  }
  // the dot of the laser lies where the weapon points, on a wall or on a person
  laser(me) {
    const c = this.vm.laser, d = this.dot ||= this.fx.dot(); if (!c || !me.alive) { d.visible = false; this.vm.shine(9, 9); return; } const cam = this.cam; cam.updateMatrixWorld(); LQ.setFromEuler(LE.set(this.vm.devX, this.vm.devY, 0)); D.set(0, 0, -1).applyQuaternion(LQ).applyQuaternion(cam.quaternion); A.copy(cam.position);
    const W = this.world.ray(A, D, 90), h = this.trace(A, D, W.t, me), t = h ? h.t : W.t; d.visible = t < 89; d.position.copy(A).addScaledVector(D, t - .03 - t * .006); d.scale.setScalar(.030 + t * .0088 * cam.fov / 66); d.material.color.set({ red: '#ff2010', green: '#20ff38', blue: '#3a6cff' }[c]).multiplyScalar(2.6); LP.copy(d.position).project(cam); this.vm.shine(LP.x, LP.y);
  }
  cull(cam, live) {
    if (this.state === 'menu' || !this.fighters.length) return; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); FR.setFromProjectionMatrix(PV); this.cf = (this.cf || 0) + 1;
    for (const f of this.fighters) {
      const c = f.char, r = c.root; if (!r.visible || c.dead) continue; const d = r.position.distanceTo(cam.position); SP.center.set(r.position.x, r.position.y + 1.05, r.position.z); SP.radius = 1.35; c.detail(d); let seen = FR.intersectsSphere(SP) || (live && d < 14);
      if (seen && d > 6 && !live) { if ((this.cf + f.id) % 5 === 0 || c.los === undefined) { const x = (r.position.z - cam.position.z) / d * .55, z = -(r.position.x - cam.position.x) / d * .55; c.los = 0; for (const [y, k] of [[1.8, 0], [1.1, 1], [1.1, -1], [.35, 0]]) if (this.world.sees(cam.position, A.set(r.position.x + x * k, r.position.y + y, r.position.z + z * k))) { c.los = 1; break; } if (c.los) c.lt = this.time; } seen = c.los || this.time - (c.lt || -9) < .4; }
      c.hide(!seen);
    }
  }
  setFov(f) { if (Math.abs(f - this.cam.fov) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }

  rank() { return this.fighters.filter(f => !f.gone).sort((a, b) => b.kills - a.kills || b.score - a.score || a.deaths - b.deaths); }
  finish(quit) {
    if (this.over) return; this.over = true; this.state = 'end'; this.endT = quit ? 0 : 1.9; this.shown = false; if (!quit && this.view === 'cam') { this.endCam(); this.view = 'down'; } const m = this.mode, r = this.rank(), me = this.me; let win, draw = false, title;
    if (this.raid) { win = this.raid.won; title = win ? 'Mission complete' : this.raid.why || 'Mission failed'; if (win && !quit) save.raid = Math.max(save.raid, Math.min(11, this.raid.n + 1)); } else if (m.practice) { win = null; title = 'Training done'; } else if (m.teams) { const [a, b] = this.teamScore; win = this.me.team ? b > a : a > b; draw = a === b; title = draw ? 'Draw' : a > b ? 'Blue wins' : 'Red wins'; } else { win = r[0] === me; title = win ? 'You win' : r[0].name + ' wins'; }
    const k = m.practice ? .5 : 1, xp = quit && !m.practice ? Math.round(me.score * .5) : Math.round((me.score + (win ? 250 + (this.raid?.n || 0) * 30 : 80)) * k), coins = Math.round((me.kills * 5 + (quit ? 0 : win ? 50 : 10)) * k), from = { level: save.level, xp: save.xp };
    save.coins += coins; const s = save.stats; if (!m.practice) { s.matches++; if (win && !quit) s.wins++; } s.kills += me.kills; s.deaths += me.deaths; s.heads += this.heads; const up = addXP(xp); store();
    this.result = { raid: this.raid ? { n: this.raid.n, foes: this.raid.foes, civ: this.raid.civs.filter(c => c.free).length, of: this.raid.civs.length, t: 1200 - this.left } : null, title: quit && !m.practice ? 'Match left' : title, win: quit ? null : win, draw, xp, coins, up, from, rank: r, teams: m.teams, score: this.teamScore, heads: this.heads, best: this.best }; me.trigger = false;
    if (!quit) { snd.play(win || win === null ? 'win' : 'lose'); this.hud.banner(title); this.hud.ended(); } else { this.shown = true; this.app.showResults(this.result); }
  }
  toMenu() { this.endCam(); this.clean(); this.state = 'menu'; }
}

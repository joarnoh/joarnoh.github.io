// De wedstrijd: spelers, schieten, scoren, dood, killcam en respawn.
import * as THREE from '../lib/three.module.min.js';
import { World, RADIUS } from './world.js';
import { getMap } from './maps.js';
import { Character } from './character.js';
import { Effects } from './effects.js';
import { Brain, wrap } from './bots.js';
import { WEAPONS, PRIMARIES, MODES, LEVELS, OUTFITS, GUNSKINS, BOT_NAMES, PTS } from './config.js';
import { input, poll, dropAds } from './input.js';
import { save, addXP, store } from './save.js';
import * as snd from './audio.js';

export const TEAM = ['#2f78e6', '#e5432f'];
const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), N = V(), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
const H = 1.8, HC = 1.2, HZ = 30, RING = 170;

class Fighter {
  constructor(o) {
    Object.assign(this, { p: V(), v: V(), want: { x: 0, z: 0 }, yaw: 0, pitch: 0, h: H, ground: true, hp: 100, alive: false, kills: 0, deaths: 0, score: 0, assists: 0, cool: 0, rl: -1, bloom: 0, spotted: 0, safe: 0, stepD: 0, hurtT: 9, by: new Map(), stepY: 0, slide: 0, slideCd: 0 }, o);
    this.arm(this.primary);
  }
  arm(id) { this.weapon = id; const w = WEAPONS[id]; this.bag = this.bag || {}; if (!this.bag[id]) this.bag[id] = { ammo: w.mag, spare: w.spare }; }
  get ammo() { return this.bag[this.weapon].ammo; } set ammo(v) { this.bag[this.weapon].ammo = v; }
  get spare() { return this.bag[this.weapon].spare; } set spare(v) { this.bag[this.weapon].spare = v; }
  eyeH() { return this.h - .18; }
  eye(o) { return o.set(this.p.x, this.p.y + this.eyeH(), this.p.z); }
  dir(o) { const c = Math.cos(this.pitch); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
}

export class Game {
  constructor(app) { this.app = app; this.scene = app.scene; this.cam = app.cam; this.vm = app.vm; this.hud = app.hud; this.fx = new Effects(this.scene); this.fx.onBrass = p => { if (Math.random() < .6) this.at('brass', p, .55, 7); }; this.state = 'menu'; this.fighters = []; this.nades = []; this.packs = []; this.time = 0; this.budget = 0; }

  loadMap(id) {
    if (this.world?.map.id === id) return;
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); }
    const m = getMap(id); this.world = new World(m, this.app.gl, this.app.quality() === 'low', this.app.touch() ? 512 : 1024); this.scene.add(this.world.group); this.scene.background = this.world.dome.cube; this.scene.environment = this.world.dome.env; this.scene.fog = new THREE.Fog(...m.fog); this.fx.clear(); this.app.applyQuality();
  }

  setLive(on) { this.live = on; this.fx.light.visible = on; for (const f of this.fighters) f.char.setLive(on); }
  start(cfg) {
    const { map, mode, bots, time } = cfg; this.clean(); this.loadMap(map); if (!this.world.nav) this.world.buildNav();
    const m = this.mode = MODES[mode]; this.modeId = mode; this.level = bots; this.length = m.practice ? Infinity : time * 60; this.left = this.length; this.time = 0; this.over = false; this.shown = false; this.skip = false; this.held = false; this.slow = 1; this.net = this.app.net.on ? this.app.net : null; this.host = !this.net || this.net.isHost;
    let roster = cfg.roster; // [verbinding, naam, team, wapen, wapenskin, outfit]
    if (!roster) { const names = [...BOT_NAMES].sort(() => Math.random() - .5), bot = t => roster.push([null, names.pop(), t, Math.random() < .45 ? 'kestrel' : pick(PRIMARIES), pick(Object.keys(GUNSKINS)), pick(Object.keys(OUTFITS))]); roster = [['me', save.name || 'Player', 0, save.weapon, save.gunskin, save.outfit]]; for (let i = 0; i < m.allies; i++) bot(0); for (let i = 0; i < m.enemies; i++) bot(m.teams ? 1 : i + 1); }
    for (const e of roster) this.add(e);
    this.teamScore = [0, 0]; this.ring = Array.from({ length: RING }, () => ({ t: -1, d: new Float32Array(16 * 9) })); this.ri = 0; this.rt = 0; this.shots = [];
    this.vm.dull = this.world.map.grade ? .5 : 1; this.vm.outfit(this.me.outfit, m.teams ? TEAM[this.me.team] : null); this.heads = 0; this.streak = 0; this.best = 0; this.combo = null; this.view = 'me'; this.shake = 0; this.lean = 0; this.eyeY = H - .18; this.fov = save.set.fov;
    for (const f of this.fighters) if (f.own) this.spawn(f);
    this.state = 'count'; this.count = 3.2; this.lastTick = 4; this.hud.begin(this); snd.ambient(this.world.map.ambient);
  }
  add([peer, name, team, primary, skin, outfit]) {
    const me = peer === (this.net ? this.net.me : 'me'), f = new Fighter({ id: this.fighters.length, me, peer, human: !!peer, name, team, primary, skin, outfit, own: me || (!peer && this.host), buf: [], off: 0 });
    f.char = new Character(outfit, this.mode.teams ? TEAM[team] : null, f.weapon, skin); f.char.root.visible = false; f.char.setLive(this.live); this.scene.add(f.char.root); this.fighters.push(f); if (me) this.me = f; else if (f.own) f.brain = new Brain(this, f, this.mode.practice ? 'easy' : this.level); return f;
  }
  // speler komt tijdens de wedstrijd binnen of vertrekt
  join(e) { const f = this.add(e); this.hud.note(f.name + ' joined'); if (f.own) this.spawn(f); }
  dropout(f) { f.gone = true; f.alive = false; f.char.root.visible = false; this.hud.note(f.name + ' left'); }
  // an empty case leaves the ejection port to the right
  brass(f) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), p = V().set(f.p.x - n * .32 + c * .2, f.p.y - f.stepY + f.h - .34, f.p.z - c * .32 - n * .2), k = 1.4 + Math.random(), v = V().set(c * k + n * .3 + f.v.x * .6, 1.5 + Math.random() * .9, -n * k + c * .3 + f.v.z * .6); this.fx.casing(p, v, this.world.floor(p.x, p.z, f.p.y + .1, .05)); }
  netShot(f, p) { const b = V().copy(p); f.eye(A); f.dir(D); const mz = V().copy(A).addScaledVector(D, .7); mz.y -= .13; f.char.shot(); f.spotted = 1.6; this.shots.push({ t: this.time, a: mz, b, id: f.id }); if (this.shots.length > 500) this.shots.shift(); if (this.view !== 'cam') { this.fx.tracer(mz, b); this.fx.puff(b, N.copy(D).negate(), '#e8e2d4', 3, 2.4, .055); this.fx.flame(f.char.muzzle(A.copy(mz)), .5); if (f.p.distanceTo(this.cam.position) < 18) this.brass(f); if (f.p.distanceTo(this.cam.position) < 25) this.fx.flash(mz, 4); } this.at('shot', f.p, .6, 70, WEAPONS[f.weapon].sound); }
  netNade(f, p, v) { const m = this.fx.mesh('nade'); m.position.copy(p); this.nades.push({ m, v: V().copy(v), t: 1.9, by: f, ghost: true }); }
  clean() { for (const f of this.fighters) this.scene.remove(f.char.root); for (const x of [...this.nades, ...this.packs]) this.scene.remove(x.m); this.fighters = []; this.nades = []; this.packs = []; this.fx.clear(); this.me = null; }

  spawn(f) {
    const n = this.world.nav, m = this.world.map; let best = null, bs = -1e9;
    let pool = n.good;
    if (this.mode.teams) {
      let s = f.team ? -1 : 1; const foes = this.fighters.filter(o => o.alive && o.team !== f.team && o.p.z * s > 15).length; if (foes >= 3) s = -s;
      pool = n.good.filter(i => Math.abs(n.X[i] - m.zoneA[0] * s) < m.zoneR[0] && Math.abs(n.Z[i] - m.zoneA[1] * s) < m.zoneR[1] && n.Y[i] < .5);
    } else pool = n.good.filter(i => n.Y[i] < 1);
    for (let k = 0; k < 14; k++) {
      const i = pick(pool), p = this.world.node(i); let s = Math.random() * 3;
      for (const o of this.fighters) if (o !== f && o.alive) { const d = o.p.distanceTo(p); if (o.team === f.team) { if (d < 2) s -= 40; } else { s += Math.min(0, d - 24) * 1.5; if (d < 45 && this.world.sees(A.set(p.x, 1.6, p.z), B.set(o.p.x, o.p.y + 1.5, o.p.z))) s -= 22; } }
      if (s > bs) { bs = s; best = p; }
    }
    f.p.copy(best); f.v.set(0, 0, 0); f.yaw = Math.atan2(best.x, best.z); if (this.mode.teams) f.yaw = best.z > 0 ? 0 : Math.PI; f.pitch = 0;
    Object.assign(f, { hp: 100, alive: true, h: H, crouch: false, slide: 0, rl: -1, cool: .2, bloom: 0, safe: 1.6, ground: true, nades: 2, hurtT: 9, bag: {}, stepY: 0 }); f.by.clear();
    f.arm(f.primary); if (f.me) f.arm('klik'), f.arm(f.primary);
    f.char.heal(); f.char.setGun(f.weapon); f.char.root.visible = !f.me; f.brain?.reset();
    if (f.me) { this.view = 'me'; this.vm.gun(f.weapon, f.skin); this.eyeY = H - .18; dropAds(); this.hud.alive(this); this.ads = 0; }
  }

  /* ---------- hoofdlus ---------- */
  update(dt) {
    if (this.state === 'menu') return;
    if (this.state === 'count') { this.count -= dt; const c = Math.ceil(this.count - .2); if (c !== this.lastTick) { this.lastTick = c; if (c > 0) snd.play('tick'); else snd.play('go'); this.hud.count(c); } if (this.count <= 0) this.state = 'play'; }
    if (this.state === 'end') { this.slow = Math.max(.12, this.slow - dt * 1.4); this.endT -= dt; if (this.endT <= 0 && !this.shown) { this.shown = true; this.app.showResults(this.result); return; } dt *= this.slow; }
    this.time += dt; this.budget = 2;
    if (this.state === 'play') { this.left -= dt; if (this.left <= 0) { this.left = 0; if (this.host) this.finish(); } }
    const frozen = this.state === 'count';
    poll();
    for (const f of this.fighters) {
      if (!f.own) { if (!f.gone) { this.net.move(f, dt); f.spotted -= dt; } continue; }
      if (!f.alive) { if (!f.me && this.state === 'play' && (f.dead += dt) > 4.2) this.spawn(f); continue; }
      f.cool -= dt; f.safe -= frozen ? 0 : dt; f.spotted -= dt; f.hurtT += dt; f.slideCd -= dt; f.bloom = Math.max(0, f.bloom - dt * 4.5);
      if (f.hurtT > 4.5 && f.hp < 100) f.hp = Math.min(100, f.hp + dt * 28);
      if (f.me) this.control(f, dt, frozen); else if (!frozen && this.state !== 'end') f.brain.update(dt); else { f.want.x = f.want.z = 0; f.trigger = false; }
      this.motion(f, dt);
      if (f.rl >= 0) { f.rl += dt; if (f.rl >= WEAPONS[f.weapon].reload) { const w = WEAPONS[f.weapon], n = Math.min(w.mag - f.ammo, f.spare); f.ammo += n; if (f.me && !this.mode.practice) f.spare -= n; f.rl = -1; } else if (f.me) this.reloadSounds(f); }
      if (f.trigger && !frozen) this.fire(f);
    }
    if (this.lateB > 0 && (this.lateB -= dt) <= 0 && this.me.alive) this.brass(this.me);
    this.nadeTick(dt); this.packTick(dt); if (this.state === 'play' || this.state === 'end') this.record(dt);
    if (!this.me.alive) this.deadTick(dt);
    this.visuals(dt); this.fx.update(dt); this.hud.update(this, dt);
    if (this.combo && (this.combo.t -= dt) <= 0) this.combo = null;
  }

  control(f, dt, frozen) {
    const w = WEAPONS[f.weapon], S = save.set, zoom = this.ads > .5 ? S.adsSens * (w.scope ? .34 : .85) : 1;
    let k = zoom;
    if (input.touch && S.assist) { const t = this.assist(f); if (t) { k *= .55; const s = clamp(dt * 1.6, 0, .05); if (Math.abs(input.dx) + Math.abs(input.dy) > .0005 || input.fire) { f.yaw += t.y * s; f.pitch += t.p * s; } } }
    f.yaw = wrap(f.yaw - input.dx * k); f.pitch = clamp(f.pitch - input.dy * k * (S.invert ? -1 : 1), -1.5, 1.5); this.ldx = input.dx; this.ldy = input.dy; input.dx = input.dy = 0;
    const q = input.queue.splice(0); if (frozen || this.state === 'end') { f.want.x = f.want.z = 0; f.trigger = false; f.ads = false; f.sprint = false; f.jump = false; return; }
    for (const a of q) {
      if (a === 'reload') this.reload(f); if (a === 'nade') this.throw(f);
      if (a === 'swap') this.swap(f, WEAPONS[f.weapon].side ? f.primary : 'klik'); if (a === 'primary') this.swap(f, f.primary); if (a === 'side') this.swap(f, 'klik');
      if (a === 'crouch') { if (f.sprinting && f.ground && f.slideCd <= 0) this.slide(f); else if (f.slide > 0) f.slide = 0; else f.crouch = !f.crouch; }
      if (a === 'jump') { if (f.slide > 0) { f.slide = 0; } if (f.crouch) f.crouch = false; }
    }
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), l = Math.max(1, Math.hypot(input.x, input.z));
    f.want.x = (input.x * c + input.z * s) / l; f.want.z = (-input.x * s + input.z * c) / l;
    f.jump = input.jump; f.ads = input.ads && f.rl < 0; const sp = input.sprint && input.z < -.35;
    if (sp && !this.wasSp && f.crouch && !f.slide) f.crouch = false; this.wasSp = sp;
    f.sprint = sp && !f.crouch && !f.ads && !input.fire;
    let fire = input.fire; if (S.autofire && input.touch && !fire && this.aimed && this.aimed.team !== f.team && f.rl < 0) fire = true;
    const semi = !w.auto && this.held && !(S.autofire && input.touch); this.held = fire; f.trigger = fire && !semi;
    if (fire && f.ammo <= 0 && f.rl < 0 && f.cool <= 0) { if (f.spare > 0) this.reload(f); else if (!semi) { snd.play('dry'); f.cool = .3; } }
  }
  slide(f) { f.slide = .78; f.slideCd = 1.15; const l = Math.hypot(f.v.x, f.v.z) || 1; f.sx = f.v.x / l; f.sz = f.v.z / l; f.crouch = true; snd.play('slide', .8); }
  assist(f) { // zachte hulp bij touch: dichtstbijzijnde zichtbare vijand vlak bij het richtpunt
    let b = null, bd = .13; f.eye(A);
    for (const o of this.fighters) { if (!o.alive || o.team === f.team) continue; const dx = o.p.x - A.x, dz = o.p.z - A.z, d = Math.hypot(dx, dz); if (d > 45) continue; const y = wrap(Math.atan2(-dx, -dz) - f.yaw), p = Math.atan2(o.p.y + o.h * .68 - A.y, d) - f.pitch, a = Math.hypot(y, p); if (a < bd && this.world.sees(A, B.set(o.p.x, o.p.y + o.h * .7, o.p.z))) { b = { y: y * 5, p: p * 4 }; bd = a; } }
    return b;
  }

  motion(f, dt) {
    const w = WEAPONS[f.weapon], mv = Math.hypot(f.want.x, f.want.z);
    if (f.slide > 0) { f.slide -= dt; if (f.slide <= 0 || !f.ground && f.slide < .5) { f.slide = 0; f.crouch = false; } }
    const low = f.crouch || f.slide > 0, th = low ? HC : H;
    if (th > f.h) { const nh = Math.min(H, f.h + dt * 5); if (this.world.free(f.p.x, f.p.z, f.p.y + .01, f.p.y + nh)) f.h = nh; else if (f.me && !f.slide) f.crouch = true; } else f.h = Math.max(th, f.h - dt * 6);
    f.sprinting = f.sprint && mv > .3 && f.slide <= 0;
    let sp = (f.sprinting ? 8 : low ? 2.7 : f.ads ? 3.5 : 5.3) * w.move * (f.me ? 1 : .9);
    if (f.slide > 0) { const k = 4.5 + 7.2 * (f.slide / .78); f.v.x = f.sx * k; f.v.z = f.sz * k; }
    else { const a = Math.min(1, dt * (f.ground ? mv ? 12 : 14 : 2.6)); f.v.x += (f.want.x * sp - f.v.x) * a; f.v.z += (f.want.z * sp - f.v.z) * a; }
    f.jcd = (f.jcd || 0) - dt;
    if (f.jump && f.ground && f.jcd <= 0 && f.h > 1.5) { f.v.y = 7.3; f.ground = false; f.jcd = .32; if (f.me) snd.play('jump', .8); }
    f.v.y -= 20 * dt; const vy = f.v.y, g = f.ground; this.world.move(f, dt); f.stepY *= Math.exp(-14 * dt);
    if (!g && f.ground && vy < -4) { if (f.me) { snd.play('land', Math.min(1, -vy / 14)); this.vm.landed(-vy); this.land = Math.min(.2, -vy * .014); } }
    const s = Math.hypot(f.v.x, f.v.z); if (f.ground && s > 1 && !f.slide) { f.stepD += s * dt; const L = f.sprinting ? 2.9 : 2.2; if (f.stepD > L) { f.stepD = 0; const k = this.world.map.step, v = low ? .25 : f.sprinting ? .9 : .55; if (f.me) snd.play('step', v * .55, 0, k); else this.at('step', f.p, v * .9, 16, k); } }
  }
  // geluid op een plek in de wereld
  at(name, p, vol, range, arg) { const c = this.cam.position, d = c.distanceTo(p); if (d > range) return; const r = wrap(Math.atan2(-(p.x - c.x), -(p.z - c.z)) - this.cam.rotation.y); snd.play(name, vol * (1 - d / range) ** 1.6, -Math.sin(r) * Math.min(.85, d / 6), arg); }

  reload(f) { const w = WEAPONS[f.weapon]; if (f.rl >= 0 || f.ammo >= w.mag || f.spare <= 0) return; f.rl = 0; f.rs = 0; if (f.me) dropAds(); }
  reloadSounds(f) { const t = f.rl / WEAPONS[f.weapon].reload, m = f.weapon === 'donder' ? [[.2, 'shellin'], [.38, 'shellin'], [.56, 'shellin'], [.74, 'shellin'], [.86, 'pump']] : [[.19, 'magout'], [.3, 'cloth'], [.63, 'magin'], [.7, 'tap'], [.86, 'bolt']]; while (f.rs < m.length && t > m[f.rs][0]) snd.play(m[f.rs++][1], .85, 0, { klik: 1.18, naald: .88, kestrel: .95 }[f.weapon]); }
  swap(f, id) { if (f.weapon === id) return; f.arm(id); f.rl = -1; f.cool = .35; f.char.setGun(id); if (f.me) { this.vm.gun(id, f.skin); dropAds(); snd.play('swap'); this.ads = 0; } }

  friendInLine(f) { f.eye(A); f.dir(D); for (const o of this.fighters) if (o !== f && o.alive && o.team === f.team) { B.set(o.p.x - A.x, 0, o.p.z - A.z); const d = B.length(); if (d < 14 && B.dot(D) > 0 && Math.abs(B.x * D.z - B.z * D.x) < .5) return true; } return false; }
  // straal tegen alle spelers: hoofd en lijf als dozen
  trace(o, d, max, self) {
    let hit = null, t = max; const slab = (x, y0, y1, z, r) => { let n = 0, f = t; for (const [a, b, p, q] of [[x - r, x + r, o.x, d.x], [y0, y1, o.y, d.y], [z - r, z + r, o.z, d.z]]) { const i = 1 / (q || 1e-9), u = (a - p) * i, v = (b - p) * i; n = Math.max(n, Math.min(u, v)); f = Math.min(f, Math.max(u, v)); } return n <= f ? n : -1; };
    for (const e of this.fighters) { if (e === self || !e.alive) continue; const h = e.h, n = e.p.y + h * .77; let q = slab(e.p.x, n, e.p.y + h + .04, e.p.z, .23); if (q >= 0) { t = q; hit = { f: e, head: true, t }; } q = slab(e.p.x, e.p.y, n, e.p.z, .36); if (q >= 0) { t = q; hit = { f: e, head: false, t }; } }
    return hit;
  }

  fire(f) {
    if (f.cool > 0 || f.rl >= 0) return; const w = WEAPONS[f.weapon]; if (f.ammo <= 0) { this.reload(f); return; }
    if (f.me && f.slide <= 0 && f.sprinting) return;
    f.cool = 60 / w.rpm; f.ammo--; f.safe = 0; f.spotted = 1.6; f.brain?.fired(); f.char.shot();
    f.eye(A); const base = f.dir(V()), aim = f.me ? this.ads : f.ads ? 1 : 0, mv = Math.min(1, Math.hypot(f.v.x, f.v.z) / 7);
    const spread = f.me ? w.spread * (1 - aim) * (.55 + mv * .7 + (f.ground ? 0 : .8) + f.bloom * .5 - (f.crouch ? .2 : 0)) + w.ads * aim * (1 + mv) : w.pellets ? w.spread : .012;
    f.bloom = Math.min(1.6, f.bloom + .22);
    const mz = V().copy(A).addScaledVector(base, .7); mz.x += Math.cos(f.yaw) * .16 * (1 - aim); mz.z -= Math.sin(f.yaw) * .16 * (1 - aim); mz.y -= .13;
    const hits = new Map(); const show = this.view === 'me' || this.view === 'down';
    for (let i = 0; i < (w.pellets || 1); i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread; D.copy(base); const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw); N.set(rx, 0, rz).cross(base); D.addScaledVector(N, Math.sin(a) * r); D.x += rx * Math.cos(a) * r; D.z += rz * Math.cos(a) * r; D.normalize();
      const W = this.world.ray(A, D, 130), h = this.trace(A, D, W.t, f), t = h ? h.t : W.t, end = V().copy(A).addScaledVector(D, t);
      if (show) this.fx.tracer(mz, end); if (this.shots.length > 500) this.shots.shift(); if (i < 3) { this.shots.push({ t: this.time, a: mz, b: end, id: f.id }); if (!i) this.net?.shot(f, end); }
      if (h) { if (h.f.team === f.team) continue; const fall = t < w.range[0] ? 1 : t > w.range[1] ? w.range[2] : 1 + (w.range[2] - 1) * (t - w.range[0]) / (w.range[1] - w.range[0]); let d = w.dmg * fall * (h.head ? 1.6 : 1); const e = hits.get(h.f) || { d: 0, head: false }; e.d += d; e.head ||= h.head; hits.set(h.f, e); if (show) this.fx.puff(end, N.copy(D).negate(), h.head ? '#ffd35a' : '#e5432f', 4, 2.4, .06); }
      else if (W.axis >= 0 && show) { N.set(0, 0, 0).setComponent(W.axis, W.sign); this.fx.hole(end, N); this.fx.puff(end, N, W.axis === 1 && end.y < .05 ? this.world.map.fog[0] : '#e8e2d4', 4, 2.6, .055); }
    }
    for (const [e, h] of hits) this.damage(e, h.d * (f.me ? 1 : LEVELS[this.mode.practice ? 'easy' : this.level].dmg * (e.human ? 1 : .62)), f, f.weapon, h.head);
    if (f.me) { snd.play('shot', .75, 0, w.sound); this.vm.fire(); const k = 1 - aim * .25; this.rec = (this.rec || 0) + w.recoil[0] * k; f.pitch = Math.min(1.5, f.pitch + w.recoil[0] * k); f.yaw += (Math.random() - .5) * 2 * w.recoil[1] * k; this.shake = Math.min(.03, this.shake + w.recoil[0] * .35); this.fx.flash(mz, 7); if (!w.pellets && !w.scope) this.brass(f); else this.lateB = .34; }
    else { this.at('shot', f.p, .6, 70, w.sound); if (show) { this.fx.flame(f.char.muzzle(A.copy(mz)), f.weapon === 'kestrel' ? .3 : .55); if (f.p.distanceTo(this.cam.position) < 18) this.brass(f); if (f.p.distanceTo(this.cam.position) < 25) this.fx.flash(mz, 4); } for (const o of this.fighters) if (o.brain && o.alive && o.team !== f.team && !o.brain.target && Math.random() < .12 && o.p.distanceTo(f.p) < 20) o.brain.hear(f.p); }
    if (f.me) for (const o of this.fighters) if (o.brain && o.alive && o.team !== f.team && Math.random() < .3 && o.p.distanceTo(f.p) < 22) o.brain.hear(f.p);
  }

  damage(e, d, by, weapon, head) {
    if (!e.alive || e.safe > 0 || this.state === 'end' || this.state === 'count') return; d = Math.round(d); if (d <= 0) return;
    if (!e.own) { if (by?.own) { this.net.send('h', by.id, e.id, d, head ? 1 : 0, weapon); if (by.me) this.tally(e, Math.min(d, Math.max(1, e.hp)), head); } return; } if (e.me && this.mode.practice) d = Math.ceil(d * .7);
    const real = Math.min(d, Math.ceil(e.hp)); e.hp -= d; e.hurtT = 0; if (by && by !== e) e.by.set(by.id, (e.by.get(by.id) || 0) + real); e.brain?.hurtBy(by);
    if (by?.me && e !== by) this.tally(e, real, head);
    if (e.me) { snd.play('hurt', .8); this.shake = Math.min(.06, this.shake + d * .0007); if (by) this.hud.from(by.p); }
    if (e.hp <= 0) this.kill(e, by, weapon, head);
  }
  tally(e, real, head) { if (!this.combo) this.combo = { d: 0, kills: 0, pts: 0 }; Object.assign(this.combo, { name: e.name, t: 2.4 }); this.combo.d += real; snd.play(head ? 'head' : 'hit', .7); this.hud.hit(e.hp - (e.own ? 0 : real) <= 0, head); }
  kill(e, by, weapon, head) { const help = [...e.by].filter(([id, d]) => d >= 35 && id !== by?.id).map(q => q[0]).slice(0, 4); this.net?.send('k', e.id, by ? by.id : -1, weapon, head ? 1 : 0, help); this.applyKill(e, by, weapon, head, help); }
  applyKill(e, by, weapon, head, help) {
    if (this.state === 'end') return; e.diedAt = this.time;
    e.alive = false; e.hp = 0; e.dead = 0; e.deaths++; e.rl = -1;
    if (by && by !== e) {
      by.kills++; const pts = PTS.kill + (head ? PTS.head : 0); by.score += pts; if (this.mode.teams) this.teamScore[by.team]++;
      if (by.me) { this.combo ||= { name: e.name, d: 100, kills: 0, pts: 0 }; this.combo.t = 2.4; this.combo.kills++; this.combo.pts += pts; if (head) { this.heads++; this.combo.head = true; } this.streak++; this.best = Math.max(this.best, this.streak); snd.play('kill', .9); }
    } else if (by === e) e.score = Math.max(0, e.score - 50);
    for (const id of help) { const f = this.fighters[id]; if (f && f !== by) { f.score += PTS.assist; f.assists++; if (f.me) this.hud.note('Assist +' + PTS.assist); } }
    this.hud.feed(by, e, weapon, head, this.mode.teams);
    const dir = by ? A.subVectors(e.p, by.p).setY(0).normalize() : A.set(0, 0, 0);
    if (e.me) {
      this.streak = 0; snd.play('die'); this.killer = by; this.deadT = 0; this.dieAt = this.time; this.view = 'down'; e.ads = false; dropAds(); this.hud.died(by, weapon, head); this.combo = null; e.trigger = false;
    } else { if (this.view !== 'cam') { e.char.root.visible = true; e.char.break(dir, this.world.floor(e.p.x, e.p.z, e.p.y + .1)); } this.at('die', e.p, .35, 25); }
    if (Math.random() < .7 && this.packs.length < 8) { const m = this.fx.mesh('pack'), y = this.world.floor(e.p.x, e.p.z, e.p.y + .1); m.position.set(e.p.x, y, e.p.z); this.scene.add(m); this.packs.push({ m, t: 22 }); }
    const lim = this.host ? this.mode.limit : 0; if (lim && (this.mode.teams ? Math.max(...this.teamScore) >= lim : by && by.kills >= lim)) this.finish();
  }

  throw(f) {
    if (f.nades <= 0 || f.cool > 0 && f.rl < 0 && f.cool > .15) { if (f.nades <= 0) snd.play('dry'); return; }
    f.nades--; f.cool = .45; f.rl = -1; const m = this.fx.mesh('nade'); f.eye(A); f.dir(D); m.position.copy(A).addScaledVector(D, .3); const v = V().copy(D).multiplyScalar(15); v.y += 3.4; v.x += f.v.x * .5; v.z += f.v.z * .5; this.nades.push({ m, v, t: 2, by: f, r: 0 }); this.net?.send('g', f.id, ...[m.position.x, m.position.y, m.position.z, v.x, v.y, v.z].map(q => Math.round(q * 100) / 100)); if (f.me) { this.vm.throwNade(); snd.play('pin'); }
  }
  nadeTick(dt) {
    for (const n of [...this.nades]) {
      n.t -= dt; n.v.y -= 18 * dt; const sp = n.v.length(), p = n.m.position;
      if (sp > .05) { D.copy(n.v).divideScalar(sp); const r = this.world.ray(p, D, sp * dt + .1); if (r.axis >= 0) { p.addScaledVector(D, Math.max(0, r.t - .1)); const a = 'xyz'[r.axis]; if (Math.abs(n.v[a]) > 1.5) this.at('bounce', p, .7, 25); n.v[a] *= -.42; for (const b of 'xyz') if (b !== a) n.v[b] *= .72; } else p.addScaledVector(n.v, dt); }
      if (p.y < .09) p.y = .09; n.m.rotation.x += sp * dt * 2; n.m.rotation.z += sp * dt;
      if (n.t <= 0) {
        this.scene.remove(n.m); this.nades.splice(this.nades.indexOf(n), 1); const c = p.clone(); c.y += .15; if (this.view !== 'cam') this.fx.explode(c); this.at('boom', c, 1.3, 90); const q = this.me.p.distanceTo(c); if (q < 14) this.shake = Math.min(.09, this.shake + (14 - q) * .008);
        if (!n.ghost) for (const e of this.fighters) { if (!e.alive || e.team === n.by.team && e !== n.by) continue; const d = B.set(e.p.x, e.p.y + e.h * .5, e.p.z).distanceTo(c); if (d < 6.5 && (d < 1.2 || this.world.sees(c, B))) this.damage(e, 135 * (1 - d / 6.5) ** .8 * (e === n.by ? .6 : 1), n.by, 'granaat', false); }
      }
    }
  }
  packTick(dt) {
    for (const k of [...this.packs]) { k.t -= dt; k.m.rotation.y += dt * 1.4; k.m.visible = this.view !== 'cam'; const f = this.me; let gone = k.t <= 0;
      if (f.alive && Math.hypot(f.p.x - k.m.position.x, f.p.z - k.m.position.z) < 1.1 && Math.abs(f.p.y - k.m.position.y) < 1.4) { gone = true; for (const id in f.bag) f.bag[id].spare = Math.min(WEAPONS[id].spare, f.bag[id].spare + WEAPONS[id].mag); if (f.nades < 2) f.nades++; snd.play('pick'); this.hud.note('Ammo picked up'); }
      if (gone) { this.scene.remove(k.m); this.packs.splice(this.packs.indexOf(k), 1); } }
  }

  /* ---------- killcam ---------- */
  record(dt) {
    this.rt -= dt; if (this.rt > 0) return; this.rt = 1 / HZ; const s = this.ring[this.ri = (this.ri + 1) % RING]; s.t = this.time;
    this.fighters.forEach((f, i) => s.d.set([f.p.x, f.p.y + f.stepY * -1, f.p.z, f.yaw, f.pitch, Math.hypot(f.v.x, f.v.z), f.h, (f.alive ? 1 : 0) | (f.crouch ? 2 : 0) | (f.slide > 0 ? 4 : 0) | (f.ground ? 8 : 0) | (f.rl >= 0 ? 16 : 0) | (f.ads ? 32 : 0) | (f.sprinting ? 64 : 0), Object.keys(WEAPONS).indexOf(f.weapon)], i * 9));
  }
  sample(t) { let a = null, b = null; for (let k = 0; k < RING; k++) { const s = this.ring[(this.ri - k + RING) % RING]; if (s.t < 0) break; if (s.t <= t) { a = s; break; } b = s; } a ??= b; b ??= a; return a && { a, b, k: a === b ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1) }; }
  deadTick(dt) {
    this.deadT += dt;
    if (this.state === 'end') return;
    if (this.view === 'down' && this.deadT > 1.25) { if (this.killer && !this.killer.me) { this.view = 'cam'; this.kt = Math.max(.1, this.dieAt - 3.1); this.vm.gun(this.killer.weapon, save.gunskin); this.fx.clear(); for (const f of this.fighters) f.char.heal(); this.hud.killcam(true); } else if (this.deadT > 2) { this.respawn(); return; } else this.hud.killcam(false); }
    const q = input.queue.splice(0); if ((q.includes('jump') || this.skip) && this.deadT > 1.3) { this.skip = false; this.respawn(); return; } this.skip = false;
    if (this.view === 'cam') { const was = this.kt; this.kt += dt; for (const s of this.shots) if (s.t > was && s.t <= this.kt) { this.fx.tracer(s.a, s.b); if (s.id === this.killer.id) { this.vm.fire(); snd.play('shot', .4, 0, WEAPONS[this.killer.weapon].sound); } } if (this.kt > this.dieAt + .45) this.respawn(); }
  }
  respawn() { this.endCam(); this.spawn(this.me); }
  endCam() { if (this.view === 'cam') { this.fx.clear(); for (const f of this.fighters) { f.char.heal(); f.char.root.visible = f.alive && !f.me; f.char.setGun(f.weapon); } } this.hud.killcam(null); }

  /* ---------- beeld ---------- */
  visuals(dt) {
    const me = this.me, cam = this.cam, S = save.set; this.shake = Math.max(0, this.shake - dt * .11); this.land = (this.land || 0) * Math.exp(-9 * dt);
    const base = this.app.vfov(S.fov); let fov = base;
    if (this.view === 'cam') {
      const s = this.sample(this.kt); if (!s) return; const { a, b, k } = s, ids = Object.keys(WEAPONS), L = (i, o) => a.d[i * 9 + o] + (b.d[i * 9 + o] - a.d[i * 9 + o]) * k;
      this.fighters.forEach((f, i) => { const fl = a.d[i * 9 + 7], yaw = a.d[i * 9 + 3] + wrap(b.d[i * 9 + 3] - a.d[i * 9 + 3]) * k; const vis = !!(fl & 1); f.char.root.visible = vis && f !== this.killer;
        if (f === this.killer) { cam.position.set(L(i, 0), L(i, 1) + L(i, 6) - .18, L(i, 2)); cam.rotation.set(L(i, 4), yaw, 0); const sp = L(i, 5), gid = ids[a.d[i * 9 + 8]]; this.kads = clamp((this.kads || 0) + (fl & 32 ? dt : -dt) * 5, 0, 1); fov = base + (Math.max(34, WEAPONS[gid].zoom) - base) * this.kads; this.vm.update({ ads: !!(fl & 32) && !WEAPONS[gid].scope, sprint: !!(fl & 64), slide: false, speed: sp, ground: !!(fl & 8), dx: 0, dy: 0, reload: fl & 16 ? .4 : -1, lit: true }, dt); }
        else { f.char.setGun(ids[a.d[i * 9 + 8]]); f.char.pose({ p: A.set(L(i, 0), L(i, 1), L(i, 2)), yaw, pitch: L(i, 4), speed: L(i, 5), crouch: fl & 2, slide: fl & 4, ground: fl & 8, reload: fl & 16 }, dt); } });
      this.scoped = false; this.setFov(fov); return;
    }
    for (const f of this.fighters) { if (f.me) continue; const c = f.char; if (c.dead) { if (!c.tickBreak(dt)) c.root.visible = false; } else if (f.alive) c.pose({ p: A.set(f.p.x, f.p.y - f.stepY, f.p.z), yaw: f.yaw, pitch: f.pitch, speed: Math.hypot(f.v.x, f.v.z), crouch: f.crouch, slide: f.slide > 0, ground: f.ground, reload: f.rl >= 0 }, dt); }
    if (this.view === 'down') { const k = Math.min(1, this.deadT * 2.4), e = k * k; cam.position.set(me.p.x, me.p.y - me.stepY + this.eyeY * (1 - e) + .3 * e, me.p.z); cam.rotation.set(me.pitch * (1 - e) + .1 * e, me.yaw, .9 * e); this.scoped = false; this.setFov(base); return; }
    // eigen ogen
    const w = WEAPONS[me.weapon]; this.ads = clamp((this.ads || 0) + (me.ads ? dt : -dt) / w.adsT, 0, 1); const e = this.ads * this.ads * (3 - 2 * this.ads);
    if (this.rec > 0) { const r = Math.min(this.rec, dt * (.05 + this.rec * 5) * (me.trigger ? .25 : 1)); this.rec -= r; me.pitch -= r * .75; }
    this.eyeY += (me.eyeH() - this.eyeY) * Math.min(1, dt * 18); const sp = Math.hypot(me.v.x, me.v.z), bt = this.vm.bob, bob = me.ground && !me.slide ? Math.min(1, sp / 8) * (1 - e * .8) : 0;
    const bc = S.cam ? 1 : 0, str = (me.v.x * Math.cos(me.yaw) - me.v.z * Math.sin(me.yaw)) / 8, side = (me.slide > 0 ? .07 : 0) - bc * str * .035; this.lean += (side - this.lean) * Math.min(1, dt * 10); const sh = this.shake, j = () => (Math.random() - .5) * sh;
    cam.position.set(me.p.x, me.p.y - me.stepY + this.eyeY - this.land + Math.abs(Math.cos(bt)) * (.045 + bc * .03) * bob, me.p.z); cam.rotation.set(clamp(me.pitch + j() + bc * Math.cos(bt * 2) * .0045 * bob * (1 - e), -1.55, 1.55), me.yaw + j() + bc * Math.sin(bt) * .006 * bob * (1 - e), this.lean + j() + Math.sin(bt) * (.006 + bc * .011) * bob);
    const spFov = me.sprinting || me.slide > 0 ? 7 : 0; this.sf = (this.sf || 0) + (spFov - (this.sf || 0)) * Math.min(1, dt * 8);
    fov = base + this.sf + ((w.scope ? w.zoom : base * w.zoom / 74) - base) * e; this.setFov(fov);
    this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .14; me.eye(A); this.lit = this.world.ray(A, this.world.sunDir, 80).t >= 79; me.dir(D); const W = this.world.ray(A, D, 90), h = this.trace(A, D, W.t, me); this.aimed = h?.f || null; if (this.aimed) this.aimed.spotted = Math.max(this.aimed.spotted, .4); }
    this.scoped = !!w.scope && this.ads > .82;
    this.vm.update({ ads: me.ads, sprint: me.sprinting, slide: me.slide > 0, speed: sp, ground: me.ground, dx: this.ldx || 0, dy: this.ldy || 0, reload: me.rl < 0 ? -1 : me.rl / w.reload, lit: this.lit }, dt);
  }
  cull(cam, live) {
    if (this.state === 'menu' || !this.fighters.length) return; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); FR.setFromProjectionMatrix(PV); this.cf = (this.cf || 0) + 1;
    for (const f of this.fighters) {
      const c = f.char, r = c.root; if (!r.visible || c.dead) continue; const d = r.position.distanceTo(cam.position); SP.center.set(r.position.x, r.position.y + .95, r.position.z); SP.radius = 1.25; let seen = FR.intersectsSphere(SP) || (live && d < 14);
      if (seen && d > 6 && !live) { if ((this.cf + f.id) % 5 === 0 || c.los === undefined) { const x = (r.position.z - cam.position.z) / d * .55, z = -(r.position.x - cam.position.x) / d * .55; c.los = 0; for (const [y, k] of [[1.65, 0], [1, 1], [1, -1], [.35, 0]]) if (this.world.sees(cam.position, A.set(r.position.x + x * k, r.position.y + y, r.position.z + z * k))) { c.los = 1; break; } if (c.los) c.lt = this.time; } seen = c.los || this.time - (c.lt || -9) < .4; }
      c.hide(!seen);
    }
  }
  setFov(f) { if (Math.abs(f - this.cam.fov) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }

  rank() { return this.fighters.filter(f => !f.gone).sort((a, b) => b.kills - a.kills || b.score - a.score || a.deaths - b.deaths); }
  finish(quit) {
    if (this.over) return; this.over = true; this.state = 'end'; this.endT = quit ? 0 : 1.9; this.shown = false; if (!quit && this.view === 'cam') { this.endCam(); this.view = 'down'; } const m = this.mode, r = this.rank(), me = this.me; let win, draw = false, title;
    if (m.practice) { win = null; title = 'Training done'; } else if (m.teams) { const [a, b] = this.teamScore; win = this.me.team ? b > a : a > b; draw = a === b; title = draw ? 'Draw' : a > b ? 'Blue wins' : 'Red wins'; } else { win = r[0] === me; title = win ? 'You win' : r[0].name + ' wins'; }
    const k = m.practice ? .5 : 1, xp = quit && !m.practice ? Math.round(me.score * .5) : Math.round((me.score + (win ? 250 : 80)) * k), coins = Math.round((me.kills * 5 + (quit ? 0 : win ? 50 : 10)) * k), from = { level: save.level, xp: save.xp };
    save.coins += coins; const s = save.stats; if (!m.practice) { s.matches++; if (win && !quit) s.wins++; } s.kills += me.kills; s.deaths += me.deaths; s.heads += this.heads; const up = addXP(xp); store();
    this.result = { title: quit && !m.practice ? 'Match left' : title, win: quit ? null : win, draw, xp, coins, up, from, rank: r, teams: m.teams, score: this.teamScore, heads: this.heads, best: this.best }; me.trigger = false;
    if (!quit) { snd.play(win || win === null ? 'win' : 'lose'); this.hud.banner(title); this.hud.ended(); } else { this.shown = true; this.app.showResults(this.result); }
  }
  toMenu() { this.endCam(); this.clean(); this.state = 'menu'; }
}

// Shells that nobody controls: most come down behind the lines, some in the open ground. Whoever sits in a trench is safe from the splinters.
import * as THREE from '../lib/three.module.min.js';
import * as snd from './audio.js';
const V = () => new THREE.Vector3(), A = V(), B = V(), rr = (a, b) => a + Math.random() * (b - a), WARN = 1.35, REACH = 6;
// soft round pictures for light and smoke in the sky; they ignore the haze, because a flash shines through it
const pics = {}; const pic = k => pics[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); if (k === 'glow') { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,240,210,.75)'); r.addColorStop(.4, 'rgba(255,200,140,.18)'); r.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } else { let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = 10 + R() * 18, r = g.createRadialGradient(x, y, 0, x, y, q); r.addColorStop(0, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } } return new THREE.CanvasTexture(c); })();
const LIGHTS = 46, PUFFS = 34;
export class Artillery {
  constructor(game) {
    this.g = game; const make = (n, k, add) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pic(k), fog: false, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); s.visible = false; s.q = { t: 1, l: 0, v: V() }; game.scene.add(s); return s; });
    this.L = make(LIGHTS, 'glow', true); this.P = make(PUFFS, 'puff', false); this.li = this.pi = 0; this.todo = []; this.clear();
  }
  // one light or puff: from size a to b, l seconds, at most o visible, moving with v
  spark(add, p, { a = 1, b = a, l = .15, o = 1, c = '#ffffff', v, rot = 0, sx = 1 }) { const A2 = add ? this.L : this.P, s = A2[add ? this.li++ % LIGHTS : this.pi++ % PUFFS]; s.position.copy(p); s.material.color.set(c); if (add) s.material.color.multiplyScalar(2.2); s.material.rotation = rot; Object.assign(s.q, { t: 0, l, a, b, o, sx }); v ? s.q.v.copy(v) : s.q.v.set(0, 0, 0); s.visible = true; return s; }
  glow(dt) { for (const A2 of [this.L, this.P]) for (const s of A2) { if (!s.visible) continue; const q = s.q; q.t += dt; const k = q.t / q.l; if (k >= 1) { s.visible = false; continue; } s.position.addScaledVector(q.v, dt); const z = q.a + (q.b - q.a) * (1 - (1 - k) ** 2); s.scale.set(z * q.sx, z, 1); s.material.opacity = q.o * (A2 === this.L ? 1 - k : Math.min(1, k * 14) * (1 - k) ** 1.2); } }
  later(t, fn) { this.todo.push({ t, fn }); }
  /* ---- the battle around you: none of this can hurt anybody ---- */
  // anti-aircraft fire: glowing rounds climb out of the haze, then black bursts high up
  flak() {
    const g = this.g, c = g.cam.position, a = rr(0, 6.283), d = rr(46, 92), n = 5 + (Math.random() * 6 | 0), X = c.x + Math.sin(a) * d, Z = c.z + Math.cos(a) * d, b = a + rr(-.5, .5), lum = g.world.map.dark ? .16 : g.fx.lum;
    for (let i = 0; i < n + 3; i++) this.later(i * .11, () => { const p = V().set(c.x + Math.sin(b) * (d + 34), 4, c.z + Math.cos(b) * (d + 34)), v = V().set(X + rr(-6, 6), 60, Z + rr(-6, 6)).sub(p).normalize().multiplyScalar(74); this.spark(true, p, { a: 2.4, b: 1.4, l: .95, o: 1, c: '#ffb066', v }); if (i % 2 === 0) g.at('shotAt', p.setY(3), .5, 260, 'lmg'); });
    for (let i = 0; i < n; i++) this.later(.8 + i * rr(.16, .26), () => { const p = V().set(X + rr(-15, 15), rr(34, 58), Z + rr(-15, 15)); this.spark(true, p, { a: 24, b: 12, l: .20, o: 1, c: '#ffd9a0' }); this.spark(false, p, { a: 4.5, b: rr(12, 19), l: rr(6, 10), o: .96, c: new THREE.Color('#2e2c2a').multiplyScalar(.5 + lum), v: B.set(1.4, .1, .4), rot: rr(0, 6) }); g.at('flak', p, .85, 210); });
  }
  // bullets that were meant for somebody else: they strike the edge of the trench, bags and boards around you
  stray() {
    const g = this.g, w = g.world, c = g.cam.position, s = Math.random() < .5 ? -1 : 1, n = 2 + (Math.random() * 5 | 0), k = Math.random() < .65 ? 'lmg' : 'rifle', O = V().set(c.x + rr(-34, 34), rr(4.2, 6.5), c.z + s * rr(44, 70)), tx = c.x + rr(-13, 13), tz = c.z + rr(-13, 13), gap = k === 'lmg' ? .085 : rr(.14, .3);
    for (let i = 0; i < n; i++) this.later(i * gap, () => {
      const q = V().set(tx + rr(-1.6, 1.6), rr(2, 3.3), tz + rr(-1.6, 1.6)), D = V().subVectors(q, O).normalize(), h = w.ray(O, D, 150), Fi = w.fine(O, D, h); if (Fi) h.t = Fi.t; const e = V().copy(O).addScaledVector(D, h.t); if (g.view !== 'cam') g.fx.tracer(O, e, i % 3 ? 0 : 1); if (i < 3) g.at('shotAt', O, .55, 240, k); g.whizz(O, e);
      if (h.axis < 0 || h.t > 149 || e.distanceTo(c) < 2.2 || g.view === 'cam') return; const N = Fi ? V().set(...Fi.n) : V().setComponent(h.axis, h.sign), m = Fi ? Fi.k : h.id < 0 ? w.under(e.x, e.z, e.y) : w.sideOf(h.id); g.fx.land(h.t, () => { g.fx.hole(e, N, m, 1); g.fx.impact(e, N, m); g.at('impact', e, .62, 34, m); if (Math.random() < .22) g.at('crack', e, .22, 26); }); });
  }
  battle(dt) {
    const g = this.g; for (const q of [...this.todo]) if ((q.t -= dt) <= 0) { this.todo.splice(this.todo.indexOf(q), 1); q.fn(); }
    if ((this.sk -= dt) <= 0) { this.sk = Math.random() < .3 ? rr(1.2, 2.5) : rr(5, 11); this.flak(); } if ((this.st -= dt) <= 0) { this.st = Math.random() < .4 ? rr(.3, .9) : rr(1.4, 4.2); this.stray(); }
    // a fire fight somewhere else along the front
    if ((this.ff -= dt) <= 0) { this.ff = rr(.8, 3.4); const a = rr(0, 6.283), d = rr(70, 150), n = 1 + (Math.random() * 7 | 0), k = ['lmg', 'rifle', 'sniper', 'battle'][Math.random() * 4 | 0], c = g.cam.position; for (let i = 0; i < n; i++) this.later(i * (k === 'lmg' ? .09 : rr(.2, .5)), () => { const p = V().set(c.x + Math.sin(a) * d, 3, c.z + Math.cos(a) * d); g.at('shotAt', p, .5, 260, k); if (i % 2 === 0) this.spark(true, p.setY(rr(2.5, 5)), { a: 7, b: 4, l: .08, o: .85, c: '#ffc98a' }); }); }
  }
  clear() { this.list = []; this.sk = 3; this.st = 2; this.ff = .5; this.todo.length = 0; for (const s of [...this.L, ...this.P]) s.visible = false; this.next = 5; this.roll = 1.5; this.inside = 14; }
  get on() { return !!this.g.world?.map.artillery && ['count', 'play'].includes(this.g.state); }
  // a shell on its way to x, z; loud ones are announced by their whistle
  fall(x, z, hurt) { const w = this.g.world, out = Math.abs(x) > w.wide || Math.abs(z) > w.half, y = out ? w.map.earth?.top || 0 : 30 - w.ray(A.set(x, 30, z), B.set(1e-4, -1, 1e-4), 31).t; const yy = w.map.earth ? w.map.earth.land.y(x, z) : y; this.list.push({ p: V().set(x, yy, z), t: WARN, hurt, out }); this.g.at('whis', A.set(x, y + 3, z), out ? .55 : 1, 90); }
  tick(dt) {
    this.glow(dt); if (!this.on) return; const g = this.g, w = g.world; this.battle(dt);
    // the front in the distance: only heard
    if ((this.roll -= dt) <= 0) { this.roll = Math.random() < .4 ? rr(.25, .8) : rr(1.8, 6); snd.play('artFar', rr(.10, .34), rr(-.9, .9)); const a = rr(0, 6.283), c = g.cam.position; this.spark(true, A.set(c.x + Math.sin(a) * 105, 7, c.z + Math.cos(a) * 105), { a: 40, b: 60, l: rr(.26, .5), o: .62, c: '#ffbf80', sx: 1.7 }); } // and a glow on the horizon
    // near, but outside the field: seen, heard and felt
    if ((this.next -= dt) <= 0) { this.next = Math.random() < .45 ? rr(.5, 1.7) : rr(4, 9); const s = Math.random() < .5 ? -1 : 1, side = Math.random() < .72, d = rr(4, 38); this.fall(side ? s * (w.wide + d) : rr(-w.wide, w.wide), side ? rr(-w.half, w.half) : s * (w.half + d), false); }
    // on the open ground between the trenches; the host decides where
    if (g.host && g.state === 'play' && g.phase === 'live' && (this.inside -= dt) <= 0) { this.inside = Math.random() < .35 ? rr(.8, 2) : rr(7, 16); for (let i = 0; i < 12; i++) { const x = rr(-w.wide + 1.5, w.wide - 1.5), z = rr(-1, 1) * (Math.random() < .75 ? 14 : 36); if (w.floor(x, z, 9, .5) < .7) continue; this.fall(x, z, true); g.net?.send('b', Math.round(x * 10) / 10, Math.round(z * 10) / 10); break; } }
    for (const k of [...this.list]) if ((k.t -= dt) <= 0) { this.list.splice(this.list.indexOf(k), 1); this.hit(k); }
  }
  hit(k) {
    const g = this.g, c = k.p.clone(); c.y += .3; const d = c.distanceTo(g.cam.position); if (g.view !== 'cam') g.fx.shell(c, k.out ? 2.1 : 1.6, d, !k.out && !g.world.map.earth); this.spark(true, B.copy(c).setY(c.y + 1.5), { a: k.out ? 34 : 22, b: 12, l: .28, o: .95, c: '#ffcf98' }); g.at('art', c, k.out ? 1.25 : 1.4, 190); if (d < 70) g.shake = Math.min(.075, g.shake + (70 - d) ** 2 * .000015);
    if (k.hurt) for (const e of g.fighters) { if (!e.alive || !e.own || e.gone) continue; const l = B.set(e.p.x, e.p.y + e.h * .6, e.p.z).distanceTo(c); if (l < REACH && (l < 1.3 || g.world.sees(c, B))) g.damage(e, Math.min(150, 170 * (1 - l / REACH) ** .8), null, 'lucht', false); }
  }
}

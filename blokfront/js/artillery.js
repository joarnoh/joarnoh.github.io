// Shells that nobody controls: most come down behind the lines, some in the open ground. Whoever sits in a trench is safe from the splinters.
import * as THREE from '../lib/three.module.min.js';
import * as snd from './audio.js';
const V = () => new THREE.Vector3(), A = V(), B = V(), rr = (a, b) => a + Math.random() * (b - a), WARN = 1.35, REACH = 6;
export class Artillery {
  constructor(game) { this.g = game; this.clear(); }
  clear() { this.list = []; this.next = 5; this.roll = 1.5; this.inside = 14; }
  get on() { return !!this.g.world?.map.artillery && ['count', 'play'].includes(this.g.state); }
  // a shell on its way to x, z; loud ones are announced by their whistle
  fall(x, z, hurt) { const w = this.g.world, out = Math.abs(x) > w.wide || Math.abs(z) > w.half, y = out ? w.map.earth?.top || 0 : 30 - w.ray(A.set(x, 30, z), B.set(1e-4, -1, 1e-4), 31).t; this.list.push({ p: V().set(x, y, z), t: WARN, hurt, out }); this.g.at('whis', A.set(x, y + 3, z), out ? .55 : 1, 90); }
  tick(dt) {
    if (!this.on) return; const g = this.g, w = g.world;
    // the front in the distance: only heard
    if ((this.roll -= dt) <= 0) { this.roll = Math.random() < .4 ? rr(.25, .8) : rr(1.8, 6); snd.play('artFar', rr(.10, .34), rr(-.9, .9)); }
    // near, but outside the field: seen, heard and felt
    if ((this.next -= dt) <= 0) { this.next = Math.random() < .45 ? rr(.5, 1.7) : rr(5, 12); const s = Math.random() < .5 ? -1 : 1, side = Math.random() < .72, d = rr(4, 38); this.fall(side ? s * (w.wide + d) : rr(-w.wide, w.wide), side ? rr(-w.half, w.half) : s * (w.half + d), false); }
    // on the open ground between the trenches; the host decides where
    if (g.host && g.state === 'play' && g.phase === 'live' && (this.inside -= dt) <= 0) { this.inside = Math.random() < .35 ? rr(.8, 2) : rr(9, 20); for (let i = 0; i < 12; i++) { const x = rr(-w.wide + 1.5, w.wide - 1.5), z = rr(-1, 1) * (Math.random() < .75 ? 14 : 36); if (w.floor(x, z, 9, .5) < .7) continue; this.fall(x, z, true); g.net?.send('b', Math.round(x * 10) / 10, Math.round(z * 10) / 10); break; } }
    for (const k of [...this.list]) if ((k.t -= dt) <= 0) { this.list.splice(this.list.indexOf(k), 1); this.hit(k); }
  }
  hit(k) {
    const g = this.g, c = k.p.clone(); c.y += .3; const d = c.distanceTo(g.cam.position); if (g.view !== 'cam') g.fx.shell(c, k.out ? 2.1 : 1.6, d, !k.out); g.at('art', c, k.out ? 1.25 : 1.4, 190); if (d < 70) g.shake = Math.min(.075, g.shake + (70 - d) ** 2 * .000015);
    if (k.hurt) for (const e of g.fighters) { if (!e.alive || !e.own || e.gone) continue; const l = B.set(e.p.x, e.p.y + e.h * .6, e.p.z).distanceTo(c); if (l < REACH && (l < 1.3 || g.world.sees(c, B))) g.damage(e, Math.min(150, 170 * (1 - l / REACH) ** .8), null, 'lucht', false); }
  }
}

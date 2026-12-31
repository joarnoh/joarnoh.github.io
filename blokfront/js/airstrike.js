// Fifteen kills earn one airstrike: red smoke on the spot you point at, a jet comes over and drops a row of bombs that starts there and runs away from you.
import * as THREE from '../lib/three.module.min.js';
import * as snd from './audio.js';
export const NEED = 15, BOMBS = 8, STEP = 3.3, PASS = 3.5, SPEED = 125, HIGH = 30, REACH = 7;
const V = () => new THREE.Vector3(), A = V(), B = V(), DOWN = new THREE.Vector3(1e-4, -1, 1e-4), rr = (a, b) => a + Math.random() * (b - a);

// a small ground attack plane: slim body, swept wings, two tails; nose towards -z
function plane() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#59616a' }), d = new THREE.MeshLambertMaterial({ color: '#23282d' }), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 1), fog: false });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.userData.keep = true; g.add(q); return q; };
  const flat = (pts, h) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
  add(new THREE.LatheGeometry([[0, -7.6], [.22, -6.9], [.55, -5.4], [.80, -3], [.92, 0], [.88, 3.4], [.70, 5.6], [.62, 6.2], [0, 6.2]].map(p => new THREE.Vector2(...p)), 14).rotateX(Math.PI / 2).scale(1, .86, 1), m);
  for (const s of [-1, 1]) { add(flat([[s * .6, -2.4], [s * 5.6, 2.2], [s * 5.6, 3.3], [s * .6, 3.2]].sort(() => 0), .14), m, 0, -.10, 0); add(flat([[s * .5, 4.2], [s * 2.5, 6.0], [s * 2.5, 6.8], [s * .5, 6.1]], .10), m, 0, .05, 0); const t = add(new THREE.BoxGeometry(.10, 1.9, 1.5), m, s * .95, 1.05, 5.2); t.rotation.set(-.45, 0, -s * .30); add(new THREE.BoxGeometry(.62, .72, 3.6), m, s * .85, -.18, -.6); add(new THREE.BoxGeometry(.50, .56, .1), d, s * .85, -.18, -2.42); add(new THREE.CylinderGeometry(.36, .30, .5, 12).rotateX(Math.PI / 2), d, s * .42, 0, 6.3); add(new THREE.CircleGeometry(.27, 12), hot, s * .42, 0, 6.58); }
  add(new THREE.SphereGeometry(.52, 12, 8).scale(.8, .7, 2.3), d, 0, .58, -3.7); g.traverse(o => { o.frustumCulled = false; }); g.visible = false; return g;
}

export class Air {
  constructor(game) { this.g = game; this.list = []; this.jet = plane(); game.scene.add(this.jet); const geo = new THREE.LatheGeometry([[0, -.62], [.10, -.45], [.13, -.1], [.11, .35], [.05, .55], [.13, .62], [0, .62]].map(p => new THREE.Vector2(...p)), 8), mat = new THREE.MeshLambertMaterial({ color: '#2d332c' }); this.bombs = Array.from({ length: BOMBS }, () => { const m = new THREE.Mesh(geo, mat); m.visible = false; game.scene.add(m); return m; }); }
  clear() { this.list.length = 0; this.jet.visible = false; for (const b of this.bombs) b.visible = false; }
  // one more kill for this player
  count(f) { snd.need('jet'); f.airK = (f.airK || 0) + 1; if (f.airK % NEED === 0) { f.air = (f.air || 0) + 1; this.g.hud.note(this.g.touch() ? 'Airstrike ready, tap the plane' : 'Airstrike ready, press T'); snd.play('radio', 1); snd.play('buy', .7); } else if (f.airK % NEED === NEED - 5) this.g.hud.note('5 kills to an airstrike'); }
  call(f) {
    const g = this.g, w = g.world, no = t => { snd.play('dry', .7); g.hud.note(t); }; if (g.state !== 'play' || g.phase !== 'live') return; if (!f.air) return no(`Airstrike after ${NEED - (f.airK || 0) % NEED} more kills`); if (this.list.length) return no('Another airstrike is on its way');
    f.eye(A); f.dir(B); const r = w.ray(A, B, 125); if (r.axis < 0) return no('Point at the spot you want to hit'); if (r.t < 13) return no('Too close, point further away'); A.addScaledVector(B, r.t); const l = Math.hypot(B.x, B.z) || 1; f.air--;
    const x = Math.max(-w.wide + 1, Math.min(w.wide - 1, A.x)), z = Math.max(-w.half + 1, Math.min(w.half - 1, A.z)); this.start(f, x, z, B.x / l, B.z / l); g.net?.send('a', f.id, ...[x, z, B.x / l, B.z / l].map(v => Math.round(v * 100) / 100));
  }
  start(f, x, z, dx, dz) {
    const g = this.g, w = g.world, P = []; for (let i = 0; i < BOMBS; i++) { const o = (i - 1) * STEP, bx = x + dx * o + rr(-.7, .7), bz = z + dz * o + rr(-.7, .7); if (Math.abs(bx) > w.wide + 4 || Math.abs(bz) > w.half + 4) { P.push(null); continue; } const t = w.ray(A.set(bx, HIGH - 2, bz), DOWN, HIGH).t; P.push({ p: V().set(bx, HIGH - 2 - t, bz), done: false }); }
    const y = HIGH - 2 - w.ray(A.set(x, HIGH - 2, z), DOWN, HIGH).t; this.list.push({ f, x, y, z, dx, dz, t: 0, s: 0, P, heard: false }); snd.play('radio', 1); const me = g.me; g.hud.note(f === me ? 'Airstrike on its way' : g.mode.teams && f.team === me.team ? `${f.name} called an airstrike` : 'Enemy airstrike, take cover');
  }
  tick(dt) {
    const g = this.g, show = g.view !== 'cam';
    for (const k of [...this.list]) {
      k.t += dt; if (show && k.t < PASS + .5 && (k.s -= dt) <= 0) { k.s = .07; g.fx.pf.add(A.set(k.x, k.y + .12, k.z), B.set(rr(-.3, .3), rr(1.3, 2.4), rr(-.3, .3)), { s: .16, e: rr(1.0, 1.9), l: rr(1.3, 2.3), a: .62, c: '#c22a1e', b: Math.max(.5, g.fx.lum), d: .7 }); }
      if (!k.heard && k.t > PASS - 2.2) { k.heard = true; const c = g.cam.position; snd.play('jet', Math.max(.55, 1 - Math.hypot(c.x - k.x, c.z - k.z) / 160)); }
      const s = (k.t - PASS) * SPEED, on = show && Math.abs(s) < 260; this.jet.visible = on; if (on) { this.jet.position.set(k.x + k.dx * s, HIGH + Math.max(0, s) * .10, k.z + k.dz * s); this.jet.rotation.set(Math.max(0, Math.min(.12, s * .002)), Math.atan2(-k.dx, -k.dz), 0); const c = this.jet.position.distanceTo(g.cam.position); if (c < 60) g.shake = Math.min(.03, g.shake + dt * .12); }
      k.P.forEach((b, i) => { if (!b || b.done) { this.bombs[i].visible = false; return; } const left = PASS + .25 + i * .13 - k.t, m = this.bombs[i]; m.visible = show && left < .62; if (m.visible) { m.position.set(b.p.x - k.dx * left * 34, b.p.y + (HIGH - b.p.y) * Math.min(1, left / .62), b.p.z - k.dz * left * 34); m.rotation.set(0, Math.atan2(-k.dx, -k.dz), 0); m.rotateX(-Math.PI / 2 - .9); } if (left <= 0) { b.done = true; m.visible = false; this.hit(k, b.p, i); } });
      if (k.t > PASS + 3) { this.list.splice(this.list.indexOf(k), 1); this.jet.visible = false; }
    }
  }
  hit(k, p, i) {
    const g = this.g, c = p.clone(); c.y += .35; g.fright(p, 20, .9); if (g.view !== 'cam') { g.fx.explode(c, g.world.under(p.x, p.z, p.y + .05)); if (!g.fx.lite) g.fx.pf.add(c, B.set(0, 2.2, 0), { s: 1.2, e: 6.5, l: 2.6, a: .5, c: '#3d3833', b: g.fx.lum, d: 1.4, g: -.3 }); } g.at('boom', c, 1.35, 170); const q = g.me.p.distanceTo(c); if (q < 26) g.shake = Math.min(.085, g.shake + (26 - q) * .0028);
    if (!k.f.own) return; for (const e of g.fighters) { if (!e.alive || e.gone || (e.team === k.f.team && e !== k.f)) continue; const d = B.set(e.p.x, e.p.y + e.h * .55, e.p.z).distanceTo(c); if (d < REACH && (d < 1.4 || g.world.sees(c, B))) g.damage(e, Math.min(190, 210 * (1 - d / REACH) ** .8) * (e === k.f ? .6 : 1), k.f, 'lucht', false); }
  }
}

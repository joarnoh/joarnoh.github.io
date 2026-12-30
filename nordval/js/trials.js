// Things to win: time trials with medals, and points for drifting and close passes in free driving.
import * as T from 'three';
import { clamp, lerp } from './util.js';

// a and b: start and finish as a share of the road. Times in seconds for gold, silver and bronze.
export const TRIALS = [
  { id: 'meadow', name: 'Meadow Sprint', road: 'valley', a: .055, b: .33, cp: 4, gold: 0, sub: 'Fast bends between the farms' },
  { id: 'granskog', name: 'Granskog Rally', road: 'forest', a: .02, b: .965, cp: 6, gold: 0, sub: 'Tight corners under the trees' },
  { id: 'storfjell', name: 'Storfjell Climb', road: 'pass', a: .012, b: .975, cp: 8, gold: 0, sub: 'Hairpins over the mountain' },
  { id: 'loop', name: 'Valley Loop', road: 'valley', a: .10, b: 1.095, cp: 8, gold: 0, sub: 'One full lap with the river crossing' },
  { id: 'blast', name: 'Highway Blast', road: 'ring', a: .125, b: .62, cp: 6, gold: 0, sub: 'Flat out past the viaducts' },
];
const G = { meadow: 45, granskog: 95, storfjell: 160, loop: 156, blast: 112 }; for (const t of TRIALS) { t.gold = G[t.id]; t.silver = Math.round(t.gold * 1.16); t.bronze = Math.round(t.gold * 1.42); }
export const fmt = t => { const c = Math.max(0, Math.floor(t * 100 + 1e-6)); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
export const medal = (t, s) => !(s > 0) ? '' : s <= t.gold ? 'gold' : s <= t.silver ? 'silver' : s <= t.bronze ? 'bronze' : 'none';

export class Trials {
  constructor(world, scene, on) {
    this.w = world; this.on = on; this.run = null; this.group = new T.Group(); this.group.visible = false; scene.add(this.group);
    for (const t of TRIALS) { const r = world.roads.by[t.road]; t.km = (t.b - t.a) * r.len / 1000; }
    const cloth = txt => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#eef0ea'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#10181a'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) { g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(1024 - 32 - i * 32, j * 32, 32, 32); } g.font = '700 74px "Saira Semi Condensed",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '14px'; g.fillText(txt, 512, 52); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
    const post = new T.MeshStandardMaterial({ color: 0x23282b, roughness: .5, metalness: .6 }), pg = new T.CylinderGeometry(.09, .11, 6.2, 10); pg.translate(0, 3.1, 0);
    const arch = txt => { const g = new T.Group(), m = new T.MeshStandardMaterial({ map: cloth(txt), roughness: .8, side: T.FrontSide }), b = new T.PlaneGeometry(1, 1.15), f = new T.Mesh(b, m), k = new T.Mesh(b, m), l = new T.Mesh(pg, post), r = new T.Mesh(pg, post); f.rotation.y = Math.PI; f.position.set(0, 5.5, -.03); k.position.set(0, 5.5, .03); for (const o of [l, r, f]) o.castShadow = true; g.add(f, k, l, r); g.userData = { f, k, l, r }; this.group.add(g); return g; };
    this.aS = arch('START'); this.aF = arch('FINISH');
    // checkpoint: two slim lit posts on the verge
    const pm = this.pm = new T.MeshStandardMaterial({ color: 0x1a1d1f, emissive: 0xffa21f, emissiveIntensity: 2.4, roughness: .4 }), sg = new T.CylinderGeometry(.07, .07, 2.6, 10); sg.translate(0, 1.3, 0); this.cps = [0, 1].map(() => { const g = new T.Group(); g.add(new T.Mesh(sg, pm), new T.Mesh(sg, pm)); this.group.add(g); return g; });
  }
  place(g, r, i, arch) { i = ((i % r.n) + r.n) % r.n; const h = r.half + 1.6, x = r.x[i], z = r.z[i], y = r.y[i]; g.position.set(x, y, z); g.rotation.y = Math.atan2(r.tx[i], r.tz[i]); const H = s => this.w.terrain.height(x + r.nx[i] * s * h, z + r.nz[i] * s * h) - y, solid = r.bridge[i] || r.tunnel[i]; const a = solid ? 0 : clamp(H(1), -1.2, .8), b = solid ? 0 : clamp(H(-1), -1.2, .8); if (arch) { const u = g.userData; u.l.position.set(h, a - .2, 0); u.r.position.set(-h, b - .2, 0); u.f.scale.x = u.k.scale.x = h * 2; } else { g.children[0].position.set(h - .7, a - .15, 0); g.children[1].position.set(-h + .7, b - .15, 0); } }
  start(t) {
    const r = this.w.roads.by[t.road], a = Math.round(t.a * r.n), b = Math.round(t.b * (r.closed ? r.n : r.n - 1)), n = b - a; this.run = { t, r, a, b, s: 0, time: 0, state: 'count', c: 3.6, shown: 4, cp: 0, sp: [], cpI: Array.from({ length: t.cp }, (_, k) => Math.round(n * (k + 1) / (t.cp + 1))), n, away: 0, safe: a }; this.group.visible = true; this.place(this.aS, r, a + 3, true); this.place(this.aF, r, b, true); this.marks(); return this.pose(a);
  }
  pose(i) { const r = this.run.r; i = ((i % r.n) + r.n) % r.n; const l = r.type === 'hwy' ? -7 : -1.85; return { x: r.x[i] + r.nx[i] * l, z: r.z[i] + r.nz[i] * l, y: r.y[i] + l * r.bank[i], yaw: Math.atan2(r.tx[i], r.tz[i]) }; }
  marks() { const q = this.run; this.cps.forEach((g, k) => { const i = q.cpI[q.cp + k]; g.visible = i !== undefined; if (g.visible) this.place(g, q.r, q.a + i, false); }); }
  stop() { this.run = null; this.group.visible = false; }
  get waiting() { return this.run?.state === 'count'; }
  /** next thing to drive to, for the mini-map */
  target() { const q = this.run; if (!q || q.state === 'done') return null; const i = (q.a + (q.cpI[q.cp] ?? q.n)) % q.r.n; return { x: q.r.x[i], z: q.r.z[i] }; }
  step(dt, p, best) {
    const q = this.run; if (!q || q.state === 'done') return; const r = q.r;
    if (q.state === 'count') { q.c -= dt; const k = Math.ceil(q.c); if (k !== q.shown && k <= 3) { q.shown = k; this.on('count', k); } if (q.c > 0) return; q.state = 'go'; }
    q.time += dt; const at = k => { let i = q.a + k; return r.closed ? ((i % r.n) + r.n) % r.n : clamp(i, 0, r.n - 1); }; let b = q.s, bd = 1e18; for (let k = Math.max(0, q.s - 8); k <= Math.min(q.n + 6, q.s + 14); k++) { const i = at(k), d = (r.x[i] - p.x) ** 2 + (r.z[i] - p.z) ** 2; if (d < bd) { bd = d; b = k; } }
    const near = bd < (r.half + 26) ** 2 && Math.abs(r.y[at(b)] - p.y) < 14; if (near) { q.s = b; q.away = 0; } else { const was = q.away; q.away += dt; if (was < 2 && q.away >= 2) this.on('away'); }
    const j = at(q.s), f = p.vx * r.tx[j] + p.vz * r.tz[j]; q.back = f < -4 && !p.rev ? (q.back || 0) + dt : 0; if (q.back > 1.5) { q.back = -4; this.on('wrong'); }
    if (near && q.cp < q.cpI.length && q.s >= q.cpI[q.cp]) { q.sp.push(q.time); q.safe = q.a + q.cpI[q.cp]; const d = best?.sp?.[q.cp]; q.delta = d ? q.time - d : null; q.dT = 3; q.cp++; this.marks(); this.on('cp', q); }
    if (q.dT > 0) q.dT -= dt; if (near && q.s >= q.n && q.cp >= q.cpI.length) { q.state = 'done'; this.on('done', q); }
  }
}

/** points for style in free driving: drifts and close passes build one chain, a crash throws it away */
export class Skill {
  constructor(on) { this.on = on; this.reset(); }
  reset() { this.pts = 0; this.t = 0; this.mul = 1; this.dr = 0; this.label = ''; this.near = new WeakMap(); }
  step(dt, p, cars, crashed) {
    const sp = Math.hypot(p.vx, p.vz); if (crashed) { if (this.pts > 150) this.on('lost', this.pts); this.pts = 0; this.t = 0; this.mul = 1; this.dr = 0; return; }
    const a = Math.abs(p.slipR); if (p.contact > 0 && !p.surface && sp > 9 && p.speed > 4 && a > .17 && a < 1.4) { this.dr += dt; if (this.dr > .22) { this.pts += (a - .08) * sp * dt * 34; this.t = 1.7; this.mul = Math.min(5, 1 + Math.floor(this.dr / 1.5)) ; this.label = 'Drift'; } } else this.dr = Math.max(0, this.dr - dt * .8);
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); if (sp > 17) for (const c of cars) { if (!c.on || c.dyn) continue; const dx = c.x - p.x, dz = c.z - p.z; if (dx * dx + dz * dz > 900) { this.near.delete(c); continue; } const al = dx * fx + dz * fz, la = Math.abs(dx * fz - dz * fx) - p.hw - c.hd, was = this.near.get(c); this.near.set(c, al); if (was > 0 && al <= 0 && la < 1.15 && la > -.2 && Math.hypot(p.vx - c.vx, p.vz - c.vz) > 8) { this.pts += 180 + (1.15 - la) * 160; this.t = 2.4; this.label = 'Close pass'; } }
    if (this.pts > 0) { this.t -= dt; if (this.t <= 0) { const v = Math.round(this.pts * this.mul); if (v >= 120) this.on('bank', v); this.pts = 0; this.mul = 1; this.dr = 0; } }
  }
  get value() { return Math.round(this.pts * this.mul); }
}
void lerp;

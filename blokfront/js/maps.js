// Four shoot houses of OSB and timber on wet earth. Everything is made of straight blocks; half() bouwt een helft en spiegelt die 180 graden,
// zodat beide teams precies dezelfde routes en dekking hebben.
import { Land, boxes, edges } from './earth.js';
class Kit {
  constructor() { this.items = []; this.props = []; this.lamps = []; this.guns = []; this.s = 1; }
  // lamp that lights up its surroundings; f = how much of it flickers
  light(x, y, z, c = '#ffd9a0', i = 1.4, r = 7, f = 0, dir) { this.lamps.push([x * this.s, y, z * this.s, c, i, r, f, dir && [dir[0] * this.s, dir[1], dir[2] * this.s, dir[3]]]); return this; }
  // model with an invisible collision box (w, h, d); r = quarter turns
  put(t, x, y, z, w, h, d, r = 0, o = {}) { const { snd = 'metal', ...q } = o; if (w) this.hide(x, y, z, r % 2 ? d : w, h, r % 2 ? w : d, '#8a8a86', { snd }); return this.prop(t, x, y, z, { ry: r * Math.PI / 2, ...q }); }
  // flat picture on a wall facing n, e, s or w, or on the ground
  pic(t, m, x, y, z, side, s = 1, o = {}) { const g = side === 'g', a = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side] || 0, n = .025; return this.prop(t, x + (side === 'e' ? n : side === 'w' ? -n : 0), g ? y + .012 : y, z + (side === 's' ? n : side === 'n' ? -n : 0), { m, s, ry: a, flat: g, ly: 0, ...o }); }
  sign(m, x, y, z, side, s = 1) { const X = side === 'n' || side === 's', q = { s: .05, n: -.05, e: .05, w: -.05 }[side]; this.deco(x + (X ? 0 : q / 2), y - .27 * s, z + (X ? q / 2 : 0), X ? 2.08 * s : .05, .54 * s, X ? .05 : 2.08 * s, '#2a2c2e'); return this.pic('sign', m, x + (X ? 0 : q), y, z + (X ? q : 0), side, s); }
  // loose sand, snow or leaves along an edge, so two kinds of ground flow over into each other
  drift(x, z, L, w, along, c, y = .035) { return this.prop('drift', x, y, z, { L, w, ry: along === 'x' ? 0 : Math.PI / 2, c }); }
  line(a, b, sag = .5, r, c) { const s = this.s; this.props.push({ t: 'wire', x: a[0] * s, y: a[1], z: a[2] * s, x2: b[0] * s, y2: b[1], z2: b[2] * s, sag, r, c }); return this; }
  prop(t, x, y, z, o = {}) { this.props.push({ t, x: x * this.s, y, z: z * this.s, ...o, ry: (o.ry || 0) + (this.s < 0 ? Math.PI : 0) }); return this; }
  hide(x, y, z, w, h, d, c, o) { return this.add(x, y, z, w, h, d, c, 'plain', { hidden: true, ...o }); }
  add(x, y, z, w, h, d, c, tex = 'plain', o = {}) { this.items.push({ x: x * this.s, y, z: z * this.s, w, h, d, c, tex, solid: true, ...o }); return this; }
  deco(x, y, z, w, h, d, c, tex = 'plain', o = {}) { return this.add(x, y, z, w, h, d, c, tex, { solid: false, ...o }); }
  half(fn) { for (const s of [1, -1]) { this.s = s; fn(s > 0); } this.s = 1; }
  floor(x, z, w, d, c, tex, lift = 0) { return this.deco(x, -.5, z, w, .5 + lift, d, c, tex, { floor: true }); }

  // muur langs x (k = z) of z (k = x) van a tot b; op: [[midden, breedte, onder, boven]]
  wall(ax, k, a, b, h, { y = 0, c = '#ddd', tex = 'plain', t = .6, op = [], cap, solid = true } = {}) {
    const seg = (p, q, yy, hh) => { if (q - p < .02 || hh < .02) return; ax === 'x' ? this.add((p + q) / 2, yy, k, q - p, hh, t, c, tex, { solid }) : this.add(k, yy, (p + q) / 2, t, hh, q - p, c, tex, { solid }); };
    let cur = a;
    for (const [m, w, lo = 0, hi = 2.4] of [...op].sort((p, q) => p[0] - q[0])) {
      seg(cur, m - w / 2, y, h); seg(m - w / 2, m + w / 2, y, lo); seg(m - w / 2, m + w / 2, y + hi, h - hi); cur = m + w / 2;
    }
    seg(cur, b, y, h);
    if (cap) { const L = b - a; ax === 'x' ? this.deco((a + b) / 2, y + h, k, L + .1, .16, t + .16, cap) : this.deco(k, y + h, (a + b) / 2, t + .16, .16, L + .1, cap); }
    return this;
  }
  // trap vanaf voet (x,z); richting dx,dz
  stairs(x, z, dx, dz, w, H, c, tex = 'plain', run = .6, top) {
    const n = Math.round(H / .35);
    for (let i = 0; i < n; i++) { const m = (i + .5) * run; this.add(x + dx * m, 0, z + dz * m, dx ? run : w, H * (i + 1) / n, dz ? run : w, c, tex, top ? { top } : {}); }
    return this;
  }
  // houten skeletwand: balkjes met OSB-platen. open = zijde waar je de balken ziet (-1, 0 of 1)
  frame(ax, k, a, b, h, { y = 0, op = [], open = 0, c = '#f0d9b8', band } = {}) {
    const X = ax === 'x', at = (l, yy, out, L, H, D, col, tex, o) => X ? this.add(l, y + yy, k + out, L, H, D, col, tex, o) : this.add(k + out, y + yy, l, D, H, L, col, tex, o), no = { solid: false }, P = '#f4e6cc';
    const O = op.map(([m, w, lo = 0, hi = 2.4]) => [m, w, lo, Math.min(hi, h)]).sort((p, q) => p[0] - q[0]), rect = (p, q, lo, hh) => {
      if (q - p < .03 || hh < .03) return; at((p + q) / 2, lo, 0, q - p, hh, .2, '#f2cf93', 'plain', { hidden: true, snd: 'wood' });
      for (const s of [-1, 1]) { if (s !== open) at((p + q) / 2, lo + (lo ? 0 : .012), s * .077, q - p, hh - .012, .02, c, 'osb', no); if (band && hh > h - .1 && s !== open) at((p + q) / 2, h - .62, s * .09, q - p, .3, .008, band, 'osb', no); }
    };
    let cur = a; for (const [m, w, lo = 0, hi = 2.4] of O) { rect(cur, m - w / 2, 0, h); rect(m - w / 2, m + w / 2, 0, lo); rect(m - w / 2, m + w / 2, hi, h - hi); cur = m + w / 2; } rect(cur, b, 0, h);
    const inOp = l => O.find(([m, w]) => Math.abs(l - m) < w / 2 - .01), stud = (l, lo, hi) => at(l, lo, 0, .045, hi - lo, .132, P, 'pine', { solid: false, dim: open ? .8 : 1 });
    const n = open ? Math.max(1, Math.round((b - a - .045) / .6)) : 1; for (let i = 0; i <= n; i++) { const l = a + .0225 + (b - a - .045) * i / n, q = inOp(l); if (!q) stud(l, .045, h - .09); else { if (q[2]) stud(l, .045, q[2] - .045); if (h - (q[3] ?? 2.4) > .3) stud(l, (q[3] ?? 2.4) + .19, h - .09); } }
    cur = a; for (const [m, w, lo = 0, hi = 2.4] of O) {
      if (!lo) { at((cur + m - w / 2) / 2, 0, 0, m - w / 2 - cur, .045, .132, P, 'pine', no); cur = m + w / 2; }
      for (const s of [-1, 1]) { at(m + s * (w / 2 - .012), lo, 0, .024, hi - lo, .19, P, 'pine', no); if (open) stud(m + s * (w / 2 + .035), .045, h - .09); }
      if (hi < h) at(m, hi, 0, w, .024, .19, P, 'pine', no); if (lo) at(m, lo - .02, 0, w + .1, .035, .24, P, 'pine', no); if (open && hi < h) for (const s of [-.04, .04]) at(m, hi + .024, s, w + .12, .165, .04, P, 'pine', no);
    }
    at((cur + b) / 2, 0, 0, b - cur, .045, .132, P, 'pine', no); { let u = a; const top = (p, q) => { if (q - p < .05) return; at((p + q) / 2, h - .09, 0, q - p, .045, .132, P, 'pine', no); at((p + q) / 2, h - .045, 0, q - p + .02, .05, .15, P, 'pine', no); }; for (const [m, w, , hi] of O) if (hi >= h) { top(u, m - w / 2); u = m + w / 2; } top(u, b); }
    return this;
  }
  bags(x, z, along, L, rows, y = 0) { // gestapelde zandzakken
    const X = along === 'x', C = this.sack || ['#a8977a', '#9c8b6c', '#b3a283', '#948465']; this.add(x, y, z, X ? L : .42, rows * .148 + .02, X ? .42 : L, '#a8977a', 'plain', { hidden: true, snd: 'sand' });
    for (let r = 0; r < rows; r++) { const n = Math.round(L / .5), cross = r % 3 === 2; for (let i = 0; i < n + (r % 2 ? 0 : 0); i++) { const l = (i + .5 + (r % 2 ? .25 : -.05)) / n * L - L / 2, h = Math.abs(Math.sin(i * 12.9 + r * 78.2 + x * 3 + z)) * 43758.5 % 1; if (l > L / 2 - .1) continue; for (const o of cross ? [0] : [-.1, .1]) this.prop('bag', x + (X ? l : o), y + .078 + r * .148, z + (X ? o : l), { ry: (X ? 0 : Math.PI / 2) + (cross ? .1 : 0) + (h - .5) * .3, rz: (h - .5) * .1, s: 1 + h * .08, sx: cross ? .95 : 1, c: C[(i + r * 3) % 4] }); } }
    return this;
  }
  // fixed machine gun behind a window, looking out along yaw (0 = towards -z); sandbags lie on its feet
  mg(x, z, yaw, y = 0) { this.hide(x, y, z, .46, 1.12, .46, '#3b3f3c', { snd: 'metal' }); const s = this.s; this.guns.push({ x: x * s, y, z: z * s, yaw: yaw + (s < 0 ? Math.PI : 0) }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + Math.PI + yaw; this.prop('bag', x + Math.sin(a) * .56, y + .078, z + Math.cos(a) * .56, { ry: a, rz: .05, s: 1, c: ['#a8977a', '#9c8b6c', '#b3a283'][i] }); } return this; }
  tyres(x, z, n) { this.add(x, 0, z, .66, n * .215, .66, '#232426', 'plain', { hidden: true }); for (let i = 0; i < n; i++) this.prop('tyre', x + Math.sin(i * 5 + x) * .03, .11 + i * .215, z + Math.cos(i * 7 + z) * .03, { ry: i }); return this; }
  mark(m, x, y, z, ry, s, c) { return this.prop('mark', x, y, z, { m, ry, s, c }); }
  crate(x, y, z, s = 1.2, c = '#f0dfc2', tex = 'ply') {
    this.add(x, y, z, s, s, s, c, tex); const e = .1, k = s / 2;
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.deco(x + a * (k - e / 2 + .02), y + .001, z + b * (k - e / 2 + .02), e, s + .03, e, '#e9d6b4', 'pine');
    for (const a of [-1, 1]) { this.deco(x, y + s - e + .03, z + a * (k - e / 2 + .02), s, e, e, '#e9d6b4', 'pine'); this.deco(x + a * (k - e / 2 + .02), y + s - e + .03, z, e, e, s, '#e9d6b4', 'pine'); }
    return this;
  }
  barrel(x, z, c = '#8c4030', y = 0) { this.add(x, y, z, .6, .88, .6, c, 'plain', { hidden: true, snd: 'metal' }); return this.prop('drum', x, y, z, { c, ry: x * 3 + z }); }
  tree(x, z, c = '#c9d3a0', s = 1.25) { this.hide(x, 0, z, .5, 3, .5, '#5a4a38'); this.hide(x, 4, z, 3.4, .4, 3.4, '#64803f', { solid: false }); return this.prop('tree', x, 0, z, { s, ry: x + z, c }); }
  // street lamp; the arm points along ry (0 = towards -z)
  lamp(x, z, ry = 0, o = {}) { this.hide(x, 0, z, .24, 4.4, .24, '#33373d', { snd: 'metal' }); this.light(x - Math.sin(ry) * 1.25, 4.9, z - Math.cos(ry) * 1.25, o.c || '#ffcf8f', o.i || 2.2, o.r || 9, o.f || 0, DOWN); return this.prop('lampost', x, 0, z, { ry }); }
  barrier(x, z, along = 'x', L = 2.4, c = '#b9b6ae', y = 0) {
    const X = along === 'x'; this.hide(x, y, z, X ? L : .62, .4, X ? .62 : L, c); this.hide(x, y + .4, z, X ? L : .3, .68, X ? .3 : L, c);
    return this.prop('jersey', x, y, z, { ry: X ? Math.PI / 2 : 0, sz: L / 2.4, sy: 1.25, c });
  }
  car(x, z, c, r = 0, t = 'car') { // r = quarter turns, front towards -z
    const q = (w, h, d, y, o) => { const a = [[0, o], [o, 0], [0, -o], [-o, 0]][r % 4]; this.hide(x + a[0], y, z + a[1], r % 2 ? d : w, h, r % 2 ? w : d, c, { snd: 'metal' }); };
    if (t === 'van') { q(1.98, 1.08, 4.9, 0, 0); q(1.94, 1.04, 4.0, 1.08, .42); } else { q(1.84, .98, 4.25, 0, 0); q(1.5, .44, 2.3, .98, .3); }
    return this.prop(t, x, 0, z, { ry: r * Math.PI / 2, c });
  }
  fence(x, z, along, n) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 2.4; along === 'x' ? this.prop('fence', x + o, 0, z, {}) : this.prop('fence', x, 0, z + o, { ry: Math.PI / 2 }); } for (let i = 0; i <= n; i++) { const o = (i - n / 2) * 2.4; this.deco(along === 'x' ? x + o : x, 0, along === 'x' ? z : z + o, .06, 2.2, .06, '#7d8386', 'metal'); } const L = n * 2.4; this.deco(x, 2.12, z, along === 'x' ? L : .045, .045, along === 'x' ? .045 : L, '#7d8386', 'metal'); return this.hide(x, 0, z, along === 'x' ? L : .1, 2.2, along === 'x' ? .1 : L, '#777', { snd: 'metal' }); }
  // open shipping container you can walk through, or a closed one
  container(x, z, c, along = 'x', L = 6, y = 0, open = true) {
    const X = along === 'x', h = 2.6, w = 2.6;
    const q = (a, yy, b, l, hh, t, o, col = c, tex = 'ribs') => X ? this.add(x + a, y + yy, z + b, l, hh, t, col, tex, o) : this.add(x + b, y + yy, z + a, t, hh, l, col, tex, o), nd = { solid: false };
    if (open) { q(0, 0, -w / 2, L, h, .16); q(0, 0, w / 2, L, h, .16); q(0, h, 0, L, .16, w + .16); q(0, .0, 0, L, .03, w - .1, nd, '#8a7458', 'plank'); for (const s of [-1, 1]) for (const e of [-1, 1]) q(e * (L / 2 + .58), .08, s * (w / 2 + .12), 1.15, h - .16, .06, nd); } else q(0, 0, 0, L, h, w);
    for (const e of [-1, 1]) for (const s of [-1, 1]) q(e * L / 2, 0, s * w / 2, .16, h + .06, .2, nd, '#4a4d4f', 'metal'); for (const s of [-1, 1]) { q(0, h - .02, s * (w / 2 + .03), L, .14, .12, nd, '#4a4d4f', 'metal'); q(0, 0, s * (w / 2 + .03), L, .14, .12, nd, '#4a4d4f', 'metal'); }
    if (!open) for (const s of [-.5, -.15, .15, .5]) q(L / 2 + .03, .1, s, .05, h - .2, .05, nd, '#8e9294', 'metal'); return this;
  }
  house(x, z, w, d, { h = 3.2, floors = 1, c = '#b9ab95', c2 = c, roof = '#77787a', tex = 'stucco', doors = {}, up = {}, win = {}, parapet = 1, gap = {}, base, bt = 'concrete', t = .5, trim = '#5a4a3a', lining = '#b8b0a2', ground = 'tiles', gc = '#c9c3b8', leaf = '#6d4f38', shut, pipes = true } = {}) {
    const S = { n: ['x', z - d / 2 + t / 2, x - w / 2, x + w / 2, x], s: ['x', z + d / 2 - t / 2, x - w / 2, x + w / 2, x], w: ['z', x - w / 2 + t / 2, z - d / 2 + t, z + d / 2 - t, z], e: ['z', x + w / 2 - t / 2, z - d / 2 + t, z + d / 2 - t, z] };
    const T = h + .3;
    for (let f = 0; f < floors; f++) {
      const y = f * T;
      for (const k in S) {
        const [ax, q, a, b, m] = S[k], op = [], out = k === 'n' || k === 'w' ? -1 : 1;
        for (const [o, ww = 2.4, hi = 2.4] of (f ? up[k] : doors[k]) || []) op.push([m + o, ww, 0, hi]);
        for (const o of win[k] || []) if (!op.some(p => Math.abs(p[0] - m - o) < p[1] / 2 + .95)) op.push([m + o, 1.7, 1.05, 2.25]);
        this.wall(ax, q, a, b, h, { y, c: f ? c2 : c, tex, t, op }); const cut = ax === 'x' ? t : 0; this.wall(ax, q - out * (t / 2 + .008), a + cut, b - cut, h, { y, c: lining, tex: tex === 'ribs' ? 'ribs' : 'plaster', t: .016, op, solid: false }); this.wall(ax, q - out * (t / 2 + .02), a + cut, b - cut, .14, { y, c: trim, tex: 'pine', t: .03, op: op.filter(p => !p[2]), solid: false });
        const at = (al, yy, l, hh, dep, off, col, tx) => ax === 'x' ? this.deco(al, y + yy, q + off, l, hh, dep, col, tx) : this.deco(q + off, y + yy, al, dep, hh, l, col, tx);
        for (const [p, ww, lo, hi] of op) { // frame through the whole wall, sill outside, lintel
          for (const s of [-1, 1]) at(p + s * (ww / 2 - .035), lo, .07, hi - lo, t + .08, 0, trim, 'pine'); at(p, hi - .07, ww, .07, t + .08, 0, trim, 'pine');
          if (lo) { at(p, lo - .09, ww + .3, .09, .24, out * (t / 2 + .08), '#a7a39a', 'concrete'); at(p, lo - .02, ww, .04, t + .02, 0, trim, 'pine'); if (tex !== 'ribs') at(p, hi, ww + .3, .2, .06, out * (t / 2 + .02), '#9d988e', 'concrete'); if (shut) for (const s of [-1, 1]) { const X = p + s * (ww / 2 + .03), Z = q + out * (t / 2 + .03); ax === 'x' ? this.prop('shutter', X, y + lo - .05, Z, { c: shut, ry: (s > 0 ? 0 : Math.PI) - s * .12 * out }) : this.prop('shutter', Z, y + lo - .05, X, { c: shut, ry: (s > 0 ? -Math.PI / 2 : Math.PI / 2) + s * .12 * out }); } }
          else if (ww < 3.1 && leaf) { const H = p - ww / 2 + .08, i = q - out * t / 2; ax === 'x' ? this.prop('door', H, y, i, { c: leaf, ry: out * 1.72 }) : this.prop('door', i, y, H, { c: leaf, ry: out > 0 ? Math.PI + .16 : .16 * -1 }); }
        }
      }
      this.deco(x, y - (f ? .0 : .5), z, w - t * 1.8, f ? .02 : .53, d - t * 1.8, f ? '#a98c6c' : gc, f ? 'plank' : ground);
      this.add(x, f * T + h, z, w + .24, .3, d + .24, f === floors - 1 ? roof : '#a39d92', 'concrete'); this.deco(x, f * T + h - .012, z, w - t * 1.8, .012, d - t * 1.8, '#d2ccbf', 'plaster');
    }
    if (parapet) for (const k in S) { const [ax, q, a, b, m] = S[k], op = (gap[k] || []).map(([o, ww]) => [m + o, ww, 0, 9]); this.wall(ax, q, a, b, parapet, { y: floors * T, c: c2, tex, t: .35, op }); this.wall(ax, q, a, b, .07, { y: floors * T + parapet, c: '#a7a39a', tex: 'concrete', t: .45, op: op.map(p => [p[0], p[1], 0, 9]), solid: false }); }
    if (base) for (const k in S) { const [ax, q, a, b, m] = S[k], out = k === 'n' || k === 'w' ? -1 : 1; this.wall(ax, q + out * (t / 2 + .025), a - (ax === 'z' ? t : 0), b + (ax === 'z' ? t : 0), .55, { c: base, tex: bt, t: .05, solid: false, op: (doors[k] || []).map(([o, ww = 2.4]) => [m + o, ww, 0, 9]) }); }
    if (pipes) for (const [a, b] of [[-1, 1], [1, -1]]) for (let f = 0; f < floors; f++) this.prop('pipe', x + a * (w / 2 + .09), f * T, z + b * (d / 2 - .35), { ry: a > 0 ? -Math.PI / 2 : Math.PI / 2, ly: 1.6 });
    return this;
  }
  // rand van de map plus een onzichtbare hoge muur
  ring(H, h, colors, tex, L = 7, cap) {
    for (const side of [0, 1, 2, 3]) for (let i = 0, n = Math.round(2 * H / L); i < n; i++) {
      const l = 2 * H / n, a = -H + (i + .5) * l, c = colors[(i + side) % colors.length], q = (side % 2 ? 1 : -1) * (H + .5);
      side < 2 ? this.add(a, 0, q, l, h, 1, c, tex) : this.add(q, 0, a, 1, h, l, c, tex); const B = H + .5 - .54; side < 2 ? this.deco(a, 0, (side % 2 ? 1 : -1) * B, l, .5, .09, '#8f8b83', 'concrete') : this.deco((side % 2 ? 1 : -1) * B, 0, a, .09, .5, l, '#8f8b83', 'concrete');
      if (cap) side < 2 ? this.deco(a, h, q, l, .3, 1.3, cap, 'concrete') : this.deco(q, h, a, 1.3, .3, l, cap, 'concrete');
    }
    return this;
  }

  /* ---- parts of a shoot house ---- */
  // room of studs and OSB; doors, windows and gaps per side as [offset, width]; roof = boards on joists
  room(x, z, w, d, { h = 3, doors = {}, win = {}, roof = false, inside = true, y = 0, lamp, band, mark, c } = {}) {
    const op = (k, m) => [...(doors[k] || []).map(([o, ww = 2.2, hi = 2.35]) => [m + o, ww, 0, hi]), ...(win[k] || []).map(([o, ww = 1.5, lo = 1.1, hi = 2.05]) => [m + o, ww, lo, hi])], I = inside ? 1 : 0, q = c ? { c } : {};
    this.frame('x', z - d / 2, x - w / 2, x + w / 2, h, { y, op: op('n', x), open: I, band, ...q }); this.frame('x', z + d / 2, x - w / 2, x + w / 2, h, { y, op: op('s', x), open: -I, band, ...q });
    this.frame('z', x - w / 2, z - d / 2 + .1, z + d / 2 - .1, h, { y, op: op('w', z), open: I, band, ...q }); this.frame('z', x + w / 2, z - d / 2 + .1, z + d / 2 - .1, h, { y, op: op('e', z), open: -I, band, ...q });
    if (roof) { this.add(x, y + h, z, w + .3, .05, d + .3, '#ead7b8', 'osb'); const X = w <= d, L = X ? w : d, n = Math.max(2, Math.round((X ? d : w) / .8)); for (let i = 0; i <= n; i++) { const o = -((X ? d : w) / 2 - .05) + i / n * ((X ? d : w) - .1); X ? this.deco(x, y + h - .19, z + o, L, .19, .045, '#f4e6cc', 'pine', { dim: .8 }) : this.deco(x + o, y + h - .19, z, .045, .19, L, '#f4e6cc', 'pine', { dim: .8 }); } }
    if (lamp !== undefined) { this.prop('bulkhead', x + (lamp ? .0 : 0), y + h - .32, z - d / 2 + .14, { ry: Math.PI }); this.light(x, y + h - .5, z - d / 2 + .6, '#ffdca8', 1.7, 7.5, lamp || 0); }
    if (mark) this.mark(mark, x + w * .27, y + 1.75, z + d / 2 + .13, 0, 1); return this;
  }
  // platform on two OSB walls (or resting on what stands beside it), with railings of OSB; rail = { n: [[offset, width of the gap]] }, false = none
  deck(x, z, w, d, H, rail = {}, T = '#c8a878', under = false) {
    if (under) for (const q of [-1, 1]) this.frame('z', x + q * (w / 2 - .12), z - d / 2 + .1, z + d / 2 - .1, H - .45, { op: q > 0 ? [] : [[z, 2.4, 0, 2.2]] });
    const W = '#f4e6cc'; this.hide(x, H - .45, z, w, .45, d, T, { snd: 'wood' }); this.deco(x, H - .05, z, w + .1, .05, d + .1, '#e6dccb', 'plank'); const n = Math.round(w / .6); for (let i = 0; i <= n; i++) this.deco(x - w / 2 + .05 + i / n * (w - .1), H - .25, z, .045, .2, d - .1, W, 'pine', { dim: .8 }); for (const s of [-1, 1]) this.deco(x, H - .45, z + s * (d / 2 - .2), w, .2, .14, W, 'pine');
    for (const [k, ax, q, a, b, m] of [['n', 'x', z - d / 2 + .1, x - w / 2, x + w / 2, x], ['s', 'x', z + d / 2 - .1, x - w / 2, x + w / 2, x], ['w', 'z', x - w / 2 + .1, z - d / 2 + .2, z + d / 2 - .2, z], ['e', 'z', x + w / 2 - .1, z - d / 2 + .2, z + d / 2 - .2, z]]) if (rail[k] !== false) this.frame(ax, q, a, b, 1, { y: H, band: 0, op: (rail[k] || []).map(([o, ww]) => [m + o, ww, 0, 9]) }); return this;
  }
  low(ax, q, a, b, h = 1.15, open = 1) { return this.frame(ax, q, a, b, h, { open }); }
  boards(x, z, s = 0) { this.prop('pallet', x, 0, z, { ry: s }); return this.prop('pallet', x + .05, .125, z + .04, { ry: s + .12 }); } // loose pallets as stepping stones in the mud
}
const DOWN = [0, -1, 0, .28];
const WP = '#f4e6cc', TEAMC = a => a ? '#4f7fc9' : '#cf5a42';
// bare earth, tall boundary of studs and plywood, masts outside; W = half the width, H = half the length
function yard(k, W, H) {
  k.deco(0, -.5, 0, H * 2 + 10, .5, H * 2 + 10, '#ffffff', 'mud', { floor: true, fine: true });
  k.half(a => {
    k.frame('x', H + .15, -W - .2, W + .2, 4.6, { open: -1, c: '#e9d6bc' }); k.frame('z', W + .15, -H - .2, 0, 4.6, { open: -1, c: '#e9d6bc' }); k.frame('z', W + .15, 0, H + .2, 4.6, { open: -1, c: '#e9d6bc' });
    k.prop('mast', -W - 2.4, 0, H * .3, { ry: -Math.PI / 2, ly: 6 }); k.prop('mast', W + 2.4, 0, H * .72, { ry: Math.PI / 2, ly: 6 });
  });
}
// where a team starts, at the short end: a wall with three doorways, sandbags and the store of the building site
function camp(k, a, W, Z) {
  const T = TEAMC(a), n = a ? 'A' : 'B', q = W * .66; k.frame('x', Z, -W, W, 3.4, { band: T, op: [[-q, 3.2, 0, 2.7], [0, 3.8, 0, 2.7], [q, 3.2, 0, 2.7], [-q / 2, 1.8, 1.1, 2.1], [q / 2, 1.8, 1.1, 2.1]] });
  k.mark(n + '1', -3.4, 1.7, Z - .14, Math.PI, 1); k.mark(n + '2', W - 2, 1.7, Z - .14, Math.PI, 1); k.mark(n + '1', 3.4, 1.7, Z + .14, 0, 1); k.bags(-6.4, Z + 4.6, 'x', 3.6, 7); k.bags(6.4, Z + 4.6, 'x', 3.6, 7); k.frame('z', 0, Z + 5.4, Z + 8.6, 2.5, { open: 1 });
  k.crate(W - 2, 0, Z + 6.4, 1.4); k.crate(W - 3.4, 0, Z + 6.9, 1.2); k.crate(W - 2.2, 1.4, Z + 6.5, 1.1); k.crate(-W + 1.6, 0, Z + 2.6, 1.3); k.tyres(-W + 1.2, Z + 8.6, 4); k.put('osbstack', -W + 5.6, 0, Z + 8.8, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('spool', -W + 2.4, 0, Z + 6, .8, 1.1, 1.1, 1, { snd: 'wood' });
  k.put('generator', 5, 0, Z + 9, 1.75, 1.05, .95, 0, { c: a ? '#7d8a5a' : '#9a7a3a' }); k.put('toilet', W - 1.2, 0, Z + 9.4, 1.12, 2.3, 1.12, 3, { c: a ? '#4a6f8a' : '#7f4a3c', snd: 'metal' }); k.prop('bucket', -2.9, 0, Z - 1.1, { c: '#d8d4c8' }); k.prop('cone', 2.7, 0, Z + 1.6, {}); k.prop('cone', -2.5, 0, Z - 1.3, {}); k.boards(1.4, Z + 3, .2); k.boards(-1.6, Z + .4, 1.4); k.boards(8.4, Z + 8, .4);
  k.prop('bulkhead', -3.4, 2.75, Z - .15, { ry: 0 }); k.light(-3.4, 2.7, Z - .6, '#ffd9a0', 1.3, 6.5); k.prop('bulkhead', 3.4, 2.75, Z + .15, { ry: Math.PI }); k.light(3.4, 2.7, Z + .6, '#ffd9a0', 1.3, 6.5); k.sign('RANGE IS HOT', q, 3.02, Z - .12, 'n', .9); k.sign('SAFETY FIRST', -q / 2, 2.75, Z + .12, 's', .9);
  for (const [x, f] of [[-7, 'n'], [W * .4, 'n'], [-W * .9, 's'], [8, 's']]) k.pic('decal', 'leak', x, 2.7, Z + (f === 'n' ? -.12 : .12), f, 1.3); k.pic('decal', 'tyre', 3, 0, Z + 4, 'g', 4, { sy: 1.4 });
}
const lampAt = (k, x, z, r, f = 0, i = 1.7, R = 8) => { k.prop('worklight', x, 0, z, { ry: r }); k.light(x - Math.sin(r) * .7, 1.85, z - Math.cos(r) * .7, '#ffe9c4', i, R, f, [-Math.sin(r) * .97, -.24, -Math.cos(r) * .97, .05]); };
const FIR = { c1: '#4d4a38', c2: '#3c4030', tex: 'ground', trees: 130, rise: .07, kind: 'fir' };

/* ============ 1. Timber Yard: raised deck in the middle, rooms all around it, rain ============ */
function arena() {
  const k = new Kit(), W = 17, H = 48; yard(k, W, H);
  k.half(a => {
    const T = TEAMC(a); camp(k, a, W, 37);
    k.stairs(10.9, 3.4, -1, 0, 3, 3.15, '#e8d8bf', 'osb', .6, 'plank'); k.frame('x', 5.35, -5.5, 5.5, 1, { y: 3.15, band: 0 }); k.frame('z', 5.35, -5.25, 1.8, 1, { y: 3.15 }); k.deco(0, 2.62, 5.5, 11.1, .53, .05, T, 'ply'); k.crate(-2.2, 3.15, 1.6, 1.3);
    // left lane: a room with a gun looking down the lane, then a half open workshop
    k.room(-11, 15.6, 9, 9, { doors: { e: [[1.6, 2.2]], s: [[1.5, 2.2]] }, win: { n: [[-2, 2.2, 1.1, 2.25], [2]], e: [[-2]], w: [[0]] }, roof: true, lamp: .8, mark: '2' }); k.mg(-13, 11.72, 0);
    k.room(-11.4, 29, 8, 7.4, { doors: { e: [[-1, 2.4]], n: [[1.4, 2.4]] }, win: { e: [[2]], s: [[0]] }, mark: '3' });
    // right lane: long and straight, with cover to work forward from
    k.room(9.4, 26.4, 7, 8.4, { doors: { w: [[2, 2.2]], n: [[-1.8, 2.2]], e: [[1, 2.2]], s: [[1, 2.2]] }, win: { n: [[1.2, 2.2, 1.1, 2.25]], w: [[-2]] }, roof: true, lamp: 0, mark: 'C' }); k.mg(10.6, 22.82, 0);
    k.frame('x', 13.2, 6, 11.4, 2.6, { open: 1, op: [[8.8, 1.6, 1.1, 2.05]] }); k.low('x', 9, 12.6, 16.8, 1.15, 1); k.bags(14.6, 18.4, 'x', 3, 6); k.low('z', 15, 27, 30.4, 1.15, 1); k.bags(14.8, 34, 'x', 2.6, 6);
    // middle lane
    k.low('x', 12, -3.4, 1.4, 1.15, 1); k.bags(2.4, 17.6, 'x', 4, 7); k.frame('x', 21.6, -5.6, 2, 2.6, { open: 1, op: [[-2, 2.6, 0, 2.6]] }); k.frame('z', 2, 21.6, 25.4, 2.6, { open: -1, op: [[23.6, 1.6, 1.1, 2.05]] }); k.low('z', -4, 28.4, 33, 1.15, 1); k.bags(1.6, 31, 'x', 3.4, 6); k.low('x', 9, -16.4, -12.4, 1.15, 1); k.bags(-9.2, 7.4, 'x', 3, 6);
    k.crate(9.5, 0, -1.6, 1.3); k.tyres(8.4, -2.9, 5); k.crate(13.4, 0, 1.4, 1.4); k.crate(14.7, 0, 2.2, 1.2); k.crate(-14.8, 0, 3.4, 1.3); k.crate(5.2, 0, 18, 1.3); k.barrel(-7.4, 5.6, '#4c6f8f'); k.barrel(-8.1, 4.9, '#a8552f'); k.barrel(15.8, 23.6, '#6d7440'); k.barrel(-5.4, 26, '#8d8f8c'); k.tyres(-15.8, 23.4, 4); k.tyres(4.4, 34.8, 3); k.tyres(15.8, 7.2, 4); k.put('spool', 4.4, 0, 13.6, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('lumber', 15.8, 0, 12.6, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('toolcart', -7.2, 0, 13, .5, .9, .78, 1); k.put('boxes', 8, 0, 28.8, 1.3, .85, .7, 0, { snd: 'wood' });
    for (const [x, z, r] of [[-13.6, 17.8, 2.6], [11.6, 29.4, -2.4], [2.6, 9.4, 3.4], [-13.4, 31, .8], [12.4, 15.6, 1.2]]) k.prop('target', x, 0, z, { ry: r }); k.boards(-5.4, 11.6, .4); k.boards(12.6, 20.4, 1.3); k.boards(-1.4, 25.4, .1); k.prop('ladder', 5.72, 0, 28, { ry: Math.PI / 2, rz: .1, sy: .78 }); k.prop('bucket', 5.2, 0, 24.6, { c: '#c9a53a' }); k.prop('bucket', -5.8, 0, 18.8, { c: '#b0432f' }); k.mark('1', 8.8, 1.6, 13.04, Math.PI, 1);
    lampAt(k, -4.6, 19.6, 2.5); lampAt(k, 14.2, 5.4, .7, .9); lampAt(k, -15.4, 22, 2.2); lampAt(k, 4, 27.6, .5);    lampAt(k, -8.4, 17.2, 2.5);  k.prop('cloth', 5.42, 3.1, 3.2, { ry: Math.PI / 2, sx: 3, sy: 2.4, c: a ? '#3f5f8a' : '#8a4334' }); k.line([-8.5, 3, 11.4], [-4.9, 3.4, 5.3], .5); k.line([6.2, 3, 22.4], [2, 2.6, 21.7], .3); k.pic('decal', 'tyre', -8, 0, 2.6, 'g', 4, { ry: 1.2 }); k.pic('decal', 'stripes', 0, 2.88, 5.53, 's', 2.4, { sy: .5 });
  });
  k.add(0, 0, 0, 3, 2.7, 3, '#efe2cd', 'osb');
  k.hide(0, 2.7, 0, 11, .45, 11, '#c8a878'); k.deco(0, 3.1, 0, 11.1, .05, 11.1, '#e6dccb', 'plank'); for (let i = 0; i <= 18; i++) k.deco(-5.45 + i * .6055, 2.9, 0, .045, .2, 10.9, WP, 'pine', { dim: .8 }); for (const z of [-4.8, 0, 4.8]) k.deco(0, 2.7, z, 11, .2, .14, WP, 'pine');
  return { id: 'arena', name: 'Timber Yard', desc: 'Three long lanes under a raised deck, steady rain', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, zoneA: [0, H - 5.6], zoneR: [W - 2, 4.4], lobby: { x: 4, z: 19.8, yaw: .35 }, ambient: 'rain', weather: 'rain', wind: .45, wcol: '#c3ccd4', step: 'mud', lamps: k.lamps, dust: '#4a3c2e', creep: .8, smoke: .62, dull: 1, tufts: 170, water: [.40, 11], terrain: FIR,
    sky: { top: '#6b7078', low: '#c9cacb', glow: '#fff0d8', clouds: .7, over: 1 }, fog: ['#b9bbbc', 36, 220], light: { sky: '#d5dae0', ground: '#6e5c49', hemi: 2.6, sun: '#ffeed8', power: 2.5, dir: [.62, .7, .42] }, look: { gain: [.95, .955, .95], lift: [.004, .008, .012], sat: .9, con: 1.015, ex: 1 } };
}

/* ============ 2. The Maze: room after room, close quarters, low sun after the rain ============ */
function maze() {
  const k = new Kit(), W = 18.5, H = 48.5, C = 7.4; yard(k, W, H); let sd = 41; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; const lines = [];
  // grid of cells seven wide and six deep; what stands between two cells is drawn once and repeated for the other side
  const wall = (ax, q, a, b, e) => { const m = (a + b) / 2, t = r(), op = e.door ? [[m + e.o, e.w, 0, e.h > 2.8 ? 2.35 : 9]] : e.win ? [[m - 1.4, 1.5, 1.1, 2.05], [m + 1.4, 1.5, 1.1, 2.05]] : []; k.frame(ax, q, a, b, e.h, { op, open: e.open }); };
  k.half(a => {
    camp(k, a, W, 37.6); sd = 41;
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) {
      const x = i * C, z = (j + .5) * C, kind = () => { const t = r(); return { door: t < .66, win: t >= .66 && t < .84, o: (r() - .5) * 3.2 | 0, w: r() < .3 ? 2.8 : 2.2, h: r() < .3 ? 2.6 : 3, open: r() < .5 ? 1 : -1 }; };
      if (i < 2) { const e = kind(); if (r() > .13) wall('z', x + C / 2, z - C / 2 + .1, z + C / 2 - .1, e); } if (j < 4) { const e = kind(), keep = r() > .13; if (i === 2 || !i && !j) { if (i && j < 3) j % 2 ? k.low('x', z + C / 2, x - C / 2, x - .3, 1.15, 1) : k.bags(x + 1.9, z + C / 2, 'x', 3, 6); } else if (keep) wall('x', z + C / 2, x - C / 2, x + C / 2, e); }
      const t = r(), big = r(); if (t < .42 && i !== 2 && !(i === 0 && j === 0)) { k.add(x, 3, z, C + .2, .05, C + .2, '#ead7b8', 'osb'); for (let n = 0; n <= 9; n++) k.deco(x - C / 2 + .1 + n / 9 * (C - .2), 2.81, z, .045, .19, C, WP, 'pine', { dim: .8 }); k.prop('pendant', x, 2.62, z, {}); k.light(x, 2.55, z, '#ffd9a4', 1.9, 8, big > .72 ? .9 : 0, DOWN); }
      if (i === 2 && j === 4) { r(); r(); r(); r(); r(); continue; } const px = x + (r() < .5 ? -2.3 : 2.3), pz = z + (r() < .5 ? -2.3 : 2.3); if (big < .22) k.crate(px, 0, pz, 1.3); else if (big < .4) k.tyres(px, pz, 4); else if (big < .55) k.bags(x, pz, 'x', 2.6, 6); else if (big < .68) k.barrel(px, pz, ['#4c6f8f', '#a8552f', '#6d7440'][n3(r)]); else if (big < .84) k.low('z', x, z - 1.7, z + 1.7, 1.15, 1); else k.put('table', px, 0, pz, 1.6, .78, .85, 0, { snd: 'wood' });
      if (r() < .4) k.prop('target', x - (px - x) * .9, 0, z - (pz - z) * .9, { ry: r() * 6 }); if (r() < .3) k.boards(x + 1, z + .4, r());
    }
    // the right lane stays open over its whole length; a gun at its end and one in the middle look down it
    k.frame('x', C * 4, C * 1.5, W, 3, { open: -1, op: [[13, 2.2, 1.1, 2.25], [16.6, 2.2, 0, 2.35]] }); k.mg(13, C * 4 + .62, 0); k.frame('x', C, -C / 2, C / 2, 3, { open: 1, op: [[-1.7, 2.2, 1.1, 2.25], [1.8, 2.2, 0, 2.35]] }); k.mg(-1.7, C + .62, 0);
    lampAt(k, 17.2, 4.6, .9); lampAt(k, 12, 22, 2.8, .8); k.mark('2', C * 1.5 + .14, 1.7, 11.4, Math.PI / 2, 1.1); k.mark('3', C * 1.5 + .14, 1.7, 25.6, Math.PI / 2, 1.1);
  });
  return { id: 'maze', name: 'The Maze', desc: 'Room after room with one long lane, low sun', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, zoneA: [0, H - 5.6], zoneR: [W - 2, 4.2], lobby: { x: 13.4, z: 9.6, yaw: .1 }, ambient: 'wind', weather: null, wet: .72, wind: .3, step: 'mud', lamps: k.lamps, dust: '#5a4632', creep: .8, smoke: .7, tufts: 120, water: [.41, 23], terrain: { ...FIR, c1: '#665c40', c2: '#4b4a32' },
    sky: { top: '#5f7fa8', low: '#f2cfa0', glow: '#ffc27a', clouds: .62 }, fog: ['#e2c6a0', 40, 230], light: { sky: '#c4d2e6', ground: '#8a6a48', hemi: 2.3, sun: '#ffc98a', power: 4.6, dir: [-.72, .40, .50] }, look: { gain: [1.02, .985, .93], lift: [.006, .005, .006], sat: .95, con: 1.02, ex: .98 } };
}
const n3 = r => r() * 3 | 0;

/* ============ 3. High Deck: two buildings with a floor on top, a bridge between them, morning fog ============ */
function tower() {
  const k = new Kit(), W = 17, H = 48; yard(k, W, H);
  k.half(a => {
    const T = TEAMC(a); camp(k, a, W, 37);
    // the building: three rooms below, an open floor with half walls above
    const X = -8, Z = 13, w = 18, d = 13; k.room(X, Z, w, d, { h: 3, doors: { e: [[-2.5, 2.4]], s: [[5, 2.4]], n: [[-5, 2.4]], w: [[2, 2.4]] }, win: { e: [[2.5]], s: [[-4], [0]], n: [[1], [5]] }, band: T, mark: a ? 'A2' : 'B2' }); k.frame('z', X + 1, Z - d / 2 + .1, Z + 1.5, 2.9, { op: [[Z - 3, 2.2, 0, 2.35]], open: 1 }); k.frame('x', Z + 1.5, X - w / 2 + .1, X + 1, 2.9, { op: [[X - 5, 2.2, 0, 2.35]], open: -1 });
    k.hide(X, 3, Z, w + .2, .2, d + .2, '#c8a878', { snd: 'wood' }); k.deco(X, 3.15, Z, w + .3, .05, d + .3, '#e6dccb', 'plank'); k.deco(X, 3.0, Z, w, .03, d, '#ead7b8', 'osb'); for (let i = 0; i <= 22; i++) k.deco(X - w / 2 + .1 + i / 22 * (w - .2), 2.81, Z, .045, .19, d - .2, WP, 'pine', { dim: .8 });
    for (const [x, z] of [[X - 4.5, Z - 2.5], [X + 5, Z], [X - 4.5, Z + 4]]) { k.prop('pendant', x, 2.62, z, {}); k.light(x, 2.55, z, '#ffd9a4', 1.9, 8, x > X ? 0 : z > Z ? .8 : 0, DOWN); }
    // upper floor: railings, a small room, gaps for stairs and bridge
    k.frame('x', Z - d / 2 + .1, X - w / 2, X + w / 2, 1.05, { y: 3.2, op: [[X + 2, 1.8, 0, 9]] }); k.frame('x', Z + d / 2 - .1, X - w / 2, X + w / 2, 1.05, { y: 3.2, op: [[X - 6.5, 2.4, 0, 9]] }); k.frame('z', X - w / 2 + .1, Z - d / 2 + .2, Z + d / 2 - .2, 1.05, { y: 3.2 }); k.frame('z', X + w / 2 - .1, Z - d / 2 + .2, Z + d / 2 - .2, 1.05, { y: 3.2 });
    k.room(X + 4.2, Z + 2.6, 7, 6, { y: 3.2, h: 2.6, doors: { w: [[0, 2.2]], n: [[-1, 2.2]] }, win: { s: [[1.4, 1.4, .95, 1.9]], e: [[0, 2.2, 1.1, 2.2]] }, roof: true, lamp: 0 }); k.mg(X + 7.08, Z + 2.6, -Math.PI / 2, 3.2); k.crate(X - 5, 3.2, Z - 2, 1.2); k.tyres(X - 2, Z - 5, 0); k.bags(X - 3, Z + 3.4, 'x', 3, 5, 3.2);
    k.stairs(X - 6.5, Z + d / 2 + 5.3, 0, -1, 2.4, 3.2, '#e8d8bf', 'osb', .58, 'plank'); k.put('table', X - 5, 0, Z - 3, 1.6, .78, .85, 0, { snd: 'wood' }); k.crate(X + 6, 0, Z + 4.4, 1.3); k.barrel(X - 7.6, Z + 5.2, '#4c6f8f'); k.prop('target', X + 3, 0, Z + 4.4, { ry: 1 }); k.prop('target', X - 1, 0, Z + 4, { ry: -1 });
    // long lane beside the building, then the yard in front of the camp
    k.room(10.4, 28.6, 8, 8, { doors: { w: [[0, 2.4]], n: [[2, 2.4]], s: [[-1, 2.4]] }, win: { n: [[-1.6, 2.2, 1.1, 2.25]], e: [[0]] }, roof: true, lamp: 0, mark: '3' }); k.mg(8.8, 25.22, 0);
    k.room(-11, 30.4, 8, 7, { doors: { e: [[1, 2.4]], n: [[1.6, 2.4]] }, win: { e: [[-1.6]], s: [[0]] }, mark: '1' });
    k.low('x', 8.2, 5, 9.4, 1.15, 1); k.bags(13.8, 12.4, 'x', 4, 7); k.frame('x', 17.4, 4.6, 10.4, 2.6, { open: 1, op: [[7.4, 2.4, 0, 2.6]] }); k.low('z', 14, 18.4, 22.6, 1.15, -1); k.bags(3.4, 21.8, 'x', 3.6, 6); k.low('x', 27, -3.4, 2, 1.15, 1); k.bags(-2.6, 33, 'x', 3.6, 6); k.bags(4.6, 5.2, 'z', 3, 6);
    k.crate(15.6, 0, 6.2, 1.4); k.crate(14.4, 0, 5.4, 1.2); k.crate(12.4, 0, 16.6, 1.3); k.crate(-15.2, 0, 1.8, 1.3); k.crate(3.8, 0, 30.6, 1.4); k.crate(-4.2, 0, 24.4, 1.2); k.tyres(4.4, 11.4, 4); k.tyres(15.8, 23.8, 5); k.tyres(-15.8, 25.8, 4); k.barrel(11.6, 2.8, '#4c6f8f'); k.barrel(12.4, 3.3, '#a8552f'); k.barrel(-6, 28, '#8d8f8c'); k.put('spool', 15.6, 0, 15, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('lumber', 15.7, 0, 33.6, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('toolcart', 4.8, 0, 19.6, .5, .9, .78, 1);
    for (const [x, z, r] of [[8.6, 14.8, .6], [12.6, 30.6, 2.6], [-9, 32, -.6]]) k.prop('target', x, 0, z, { ry: r }); k.boards(3.6, 8, .2); k.boards(9, 20.6, 1.1); k.boards(-.8, 24.6, .5); lampAt(k, 15.8, 9.4, 1.2); lampAt(k, 3.2, 25.2, 2.4); lampAt(k, -15.6, 21.8, -2.2, .85);
    // arm of the bridge towards this building
    k.deck(X + 2, 4, 2.6, 5, 3.2, { n: false, s: false });
  });
  // bridge over the middle with a covered place below
  k.deck(0, 0, 14.6, 3, 3.2, { n: [[6, 2.4]], s: [[-6, 2.4]] }); for (const s of [1, -1]) { k.frame('x', s * 3.6, s > 0 ? -2 : -7, s > 0 ? 7 : 2, 2.6, { open: s, op: [[s * 2.4, 2.4, 0, 2.6]] }); k.add(s * 6.9, 0, 0, .2, 2.75, 2.8, '#efe2cd', 'osb'); }
  k.crate(0, 0, 0, 1.4); k.light(0, 2.44, 0, '#ffd9a4', 1.6, 7, 0, DOWN); k.prop('pendant', 0, 2.5, 0, {});
  return { id: 'tower', name: 'High Deck', desc: 'Two-storey buildings, a bridge and a long lane in the fog', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, zoneA: [0, H - 5.6], zoneR: [W - 2, 4.4], lobby: { x: .8, z: 22.4, yaw: .12 }, ambient: 'wind', weather: null, wet: .85, wind: .25, step: 'mud', lamps: k.lamps, dust: '#4a3c2e', creep: .8, smoke: .7, tufts: 170, water: [.42, 37], terrain: FIR,
    sky: { top: '#93a4b4', low: '#dfe0dc', glow: '#ffe9c4', clouds: .5, over: .8 }, fog: ['#ccd0cf', 14, 92], light: { sky: '#d8dfe6', ground: '#75634f', hemi: 2.7, sun: '#ffe6c0', power: 3.0, dir: [.52, .52, -.68] }, look: { gain: [.98, .985, .985], lift: [.012, .014, .016], sat: .86, con: 1, ex: 1 } };
}

/* ============ 4. Night Shift: open lumber hall under floodlights, rain ============ */
function night() {
  const k = new Kit(), W = 18, H = 48, WARM = '#ffd29a', COOL = '#dfe9ff'; yard(k, W, H); const flood = (x, z, r, c = COOL) => { k.hide(x, 0, z, .3, 4.4, .3, '#33373d', { snd: 'metal' }); k.prop('lampost', x, 0, z, { ry: r }); k.light(x - Math.sin(r) * 1.25, 4.9, z - Math.cos(r) * 1.25, c, 3.6, 15, 0, DOWN); };
  k.half(a => {
    camp(k, a, W, 37);
    // half of the hall: a tall gable wall that carries the roof, trusses, stacks of timber
    k.frame('z', 12.1, -7.5, 7.5, 5.2, { open: -1, op: [[0, 4.6, 0, 3]] }); k.deco(0, 5.2, 7.6, 24.6, .3, .16, WP, 'pine'); for (let i = 0; i <= 12; i++) k.deco(-12 + i * 2, 5.5, 4.1, .06, .22, 8.6, WP, 'pine', { rot: ['x', .13], dim: .8 }); k.add(0, 5.72, 4.1, 25.4, .06, 8.7, '#e2cfae', 'osb', { rot: ['x', .13], solid: false }); k.frame('x', 7.6, -11.4, -4.2, 2.6, { open: -1, op: [[-8, 2.4, 0, 2.6]] }); k.low('x', 7.6, 4.2, 11.4, 1.15, -1);
    k.put('lumber', -7.6, 0, 3.4, 1.1, .55, 3, 1, { snd: 'wood' }); k.put('lumber', -7.6, .55, 3.4, 1.1, .55, 3, 1, { snd: 'wood' }); k.put('lumber', 6.6, 0, 3.8, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('lumber', 6.6, .55, 3.8, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('osbstack', 2, 0, 4.6, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('osbstack', 2, .32, 4.6, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('toolcart', -2.4, 0, 6.4, .5, .9, .78, 0); k.crate(10.2, 0, 1.6, 1.4); for (const x of [-7.6, 7.6]) { k.prop('pendant', x, 4.6, 3.8, {}); k.light(x, 4.53, 3.8, WARM, 2.6, 11, x > 0 ? .7 : 0, DOWN); }
    // rooms and trenches
    k.room(-11.4, 15.4, 9, 8.6, { doors: { e: [[1.6, 2.4]], s: [[2, 2.4]], w: [[0, 2.2]] }, win: { e: [[-2]], n: [[-2, 2.2, 1.1, 2.25], [2]] }, roof: true, lamp: 0, mark: '2' }); k.mg(-13.4, 11.72, 0); k.room(10.6, 27.4, 8, 8, { doors: { w: [[1.5, 2.4]], n: [[-1.8, 2.4]], s: [[1, 2.4]] }, win: { e: [[0]], w: [[-2]], n: [[1.4, 2.2, 1.1, 2.25]] }, roof: true, lamp: .85, mark: 'C' }); k.mg(12, 24.02, 0); k.room(-10.6, 30, 8, 7, { doors: { n: [[-1, 2.4]], e: [[0, 2.4]] }, win: { s: [[0]] }, mark: '3' });
    k.deck(14.2, 12.4, 5.6, 5, 2.8, { w: [[0, 2]], s: false }, undefined, true); k.stairs(14.2, 19.7, 0, -1, 2.4, 2.8, '#e8d8bf', 'osb', .6, 'plank'); k.crate(15.6, 2.8, 11, 1.1); k.bags(4, 13.6, 'x', 4, 7); k.bags(-2.6, 19.4, 'x', 4, 6); k.bags(5.2, 21.6, 'x', 3.4, 6); k.bags(-14.6, 8.8, 'x', 3.4, 6); k.low('z', 3, 26, 31, 1.15, 1); k.low('x', 24, -4.4, .4, 1.15, 1); k.frame('x', 17.2, 1.6, 7.6, 2.6, { open: 1, op: [[4.6, 2.4, 0, 2.6]] }); k.bags(-1.6, 33, 'x', 3.4, 6);
    k.crate(15.6, 0, 3, 1.3); k.crate(-15.6, 0, 4.6, 1.4); k.crate(-15.4, 0, 23.4, 1.3); k.crate(9.4, 0, 11.6, 1.2); k.tyres(8.4, 14.6, 5); k.tyres(-5.4, 12.2, 4); k.tyres(16.4, 33.4, 4); k.barrel(9.6, 9.4, '#4c6f8f'); k.barrel(-5.6, 22.4, '#a8552f'); k.barrel(-4.8, 22.9, '#6d7440'); k.barrel(6, 34, '#8d8f8c'); k.put('generator', -14.8, 0, 21.4, 1.75, 1.05, .95, 0, { c: '#9a7a3a' }); k.put('spool', 5.4, 0, 24.6, .8, 1.1, 1.1, 0, { snd: 'wood' });
    for (const [x, z, r] of [[-9, 13.4, 1], [9, 29.6, 2], [-8.6, 31.8, .4], [2, 10, 3]]) k.prop('target', x, 0, z, { ry: r }); k.boards(1.4, 9.4, .2); k.boards(-3.4, 15.4, 1.1); k.boards(7, 19.4, .6);
    flood(-5.2, 26.4, 0); flood(16.8, 23.4, .5, WARM); flood(-16.8, 10, -Math.PI / 2, WARM); flood(16.8, 6.4, Math.PI / 2); lampAt(k, -1, 11.6, .4, 0, 2.6, 11); lampAt(k, 6.4, 30.4, 2.6, .9, 2.4, 10); lampAt(k, -4, 34.6, 1.9, 0, 2.6, 11); k.light(0, 4.6, 43, COOL, 3, 15); k.light(-12, 4.6, 43, WARM, 2.4, 11); k.light(12, 4.6, 43, WARM, 2.4, 11); k.line([-5.2, 4.6, 26], [-4, 5.3, 7.6], 1.2);
  });
  return { id: 'night', name: 'Night Shift', desc: 'Lumber hall with a lane on each side, night rain', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, zoneA: [0, H - 5.6], zoneR: [W - 2, 4.4], lobby: { x: -4.4, z: 24.2, yaw: -.28 }, ambient: 'rain', weather: 'rain', wind: .5, wcol: '#8b98aa', step: 'mud', lamps: k.lamps, dust: '#3a3026', creep: .8, smoke: .45, dull: 1, dark: 1, tufts: 120, water: [.41, 51], terrain: { ...FIR, c1: '#23251f', c2: '#1b1f1a' },
    sky: { top: '#0d131d', low: '#343e4d', glow: '#8fa6c8', clouds: .6, over: 1 }, fog: ['#1f2731', 20, 120], light: { sky: '#6f86a8', ground: '#2c2620', hemi: 2.1, sun: '#a9c0e6', power: 1.7, dir: [-.4, .8, -.45] }, look: { gain: [.97, .99, 1.04], lift: [.003, .006, .012], sat: .92, con: 1.02, ex: 1.42 } };
}

/* ============ 5. The estate: missions. Seven buildings behind closed doors on a walled piece of land, evening sun ============ */
function house() {
  const k = new Kit(), W = 38, H = 56, WL = '#ece6da', TR = '#f3efe6', doors = [], rooms = [];
  k.deco(0, -.5, 0, H * 2 + 10, .5, H * 2 + 10, '#8a9a62', 'ground', { floor: true, fine: true }); const AS = '#8d8d8c', GR = '#a3967c';
  k.floor(0, 38.3, 7, 35.6, AS, 'asphalt', .018); k.floor(0, 16.6, 27, 8, AS, 'asphalt', .015); k.floor(.5, 9.3, 1.8, 6.6, '#b9b3a6', 'paving', .02); k.floor(.5, -17, 6.4, 5.6, '#c2bbad', 'paving', .02); k.floor(-16.6, 9, 6.8, 2.2, '#b9b3a6', 'paving', .02); k.floor(15.7, 15.2, 4.5, 4.6, GR, 'dirt', .012);
  k.floor(13, -11.2, 4, 47.2, GR, 'dirt', .012); k.floor(5.4, -35.4, 19.2, 4.6, GR, 'dirt', .014); k.floor(-12, -29, 1.8, 17.6, '#b9b3a6', 'paving', .02); k.floor(-18, -29, 12, 1.8, '#b9b3a6', 'paving', .022); k.floor(18, -23, 6, 2.4, GR, 'dirt', .016);
  // garden walls
  for (const [ax, q, a, b] of [['x', H + .1, -W, W], ['x', -H - .1, -W, W], ['z', W + .1, -H, H], ['z', -W - .1, -H, H]]) k.wall(ax, q, a, b, 2.5, { c: '#a8644c', tex: 'brick', t: .3, cap: '#b9b2a6' });
  const T = .24, I = .14;
  // openings: door [middle, width] or window [middle, width, from, to]; what = door kind for the list of doors
  const trim = (ax, q, m, w, lo, hi, t) => { const at = (l, y, L, h, d, c = TR) => ax === 'x' ? k.deco(l, y, q, L, h, d, c, 'pine') : k.deco(q, y, l, d, h, L, c, 'pine'); for (const s of [-1, 1]) at(m + s * (w / 2 + .03), lo ? lo - .05 : 0, .08, hi - lo + (lo ? .12 : .06), t + .05); at(m, hi, w + .14, .08, t + .05); if (lo) at(m, lo - .06, w + .22, .06, t + .16); };
  let S = { h: 2.72, c: '#d8cbb2', tex: 'stucco', ic: WL, it: 'plaster' }, B = 'house';
  const wall = (ax, q, a, b, t, ds = [], ws = [], out = 0) => {
    const op = [...ds.map(([m, w = 1.1, hi = 2.16]) => [m, w, 0, hi]), ...ws.map(([m, w = 1.6, lo = 1, hi = 2.15]) => [m, w, lo, hi])]; k.wall(ax, q, a, b, S.h, { c: out ? S.c : S.ic, tex: out ? S.tex : S.it, t, op });
    if (out) k.wall(ax, q - out * (t / 2 + .008), a + .1, b - .1, S.h, { c: S.ic, tex: S.it, t: .016, op, solid: false }); for (const [m, w, lo, hi] of op) trim(ax, q, m, w, lo, hi, t);
    for (const s of out ? [-out] : [-1, 1]) k.wall(ax, q + s * (t / 2 + .022), a + .1, b - .1, .11, { c: TR, tex: 'pine', t: .02, op: op.filter(o => !o[2]), solid: false });
    for (const [m, w = 1.1, hi, no] of ds) if (!no) doors.push({ ax, x: ax === 'x' ? m : q, z: ax === 'x' ? q : m, w, ext: !!out });
  };
  
  // a hall from the front door to the back door, with a door halfway; every room has its own door on it
  wall('x', 5.88, -8, 8, T, [[.5]], [[-5.6, 2], [-3, 1.2], [4.6, 2]], 1); wall('x', -13.88, -8, 8, T, [[.5]], [[-4.6, 2], [2.4, 1.2]], -1);
  wall('z', -7.88, -13.76, 5.76, T, [[-2.5]], [[4.6, 1.4], [-5.4, 1.4], [-11, 1.6]], -1); wall('z', 7.88, -13.76, 5.76, T, [[-9.5]], [[3.5, 1.8], [-5.6, 1.6], [-12, 1.2]], 1);
  wall('z', -1.2, -13.76, 5.76, I, [[2.5], [-6.5], [-9.5]]); wall('z', 1.2, -13.76, 5.76, I, [[4.5], [-.5], [-4.5], [-11.5]]); wall('x', -2.4, -1.13, 1.13, I, [[.5]]);
  wall('x', -1, -7.76, -1.27, I, [[-4.5, 1.6, 2.2, 1]]); wall('x', -8, -7.76, -1.27, I); wall('x', 1, 1.27, 7.76, I); wall('x', -3, 1.27, 7.76, I, [[5.5]]); wall('z', 4.4, -2.93, .93, I); wall('x', -8, 1.27, 7.76, I);
  const room = (n, x0, x1, z0, z1, dx, dz, lamp = 'pendant') => { rooms.push({ n, b: B, x0, x1, z0, z1, dx, dz }); const x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = Math.min(3.4, S.h), L = Math.max(x1 - x0, z1 - z0) > 11 ? [-.27, .27] : [0]; for (const o of L) { const X = x + (x1 - x0 > z1 - z0 ? o * (x1 - x0) : 0), Z = z + (x1 - x0 > z1 - z0 ? 0 : o * (z1 - z0)); k.prop(lamp, X, lamp === 'tube' ? y - .08 : y - .54, Z, {}); k.light(X, y - .6, Z, '#ffd9a6', L.length > 1 ? 2.5 : 1.7, L.length > 1 ? 12 : 8.5, 0, DOWN); } };
  // a building: four outside walls with their doors and windows, floor, ceiling. d and w: openings per side
  const shell = (x0, x1, z0, z1, d = {}, w = {}, fc = '#a7a39a', ft = 'concrete') => { const o = T / 2; wall('x', z1 - o, x0, x1, T, d.s, w.s, 1); wall('x', z0 + o, x0, x1, T, d.n, w.n, -1); wall('z', x0 + o, z0 + T, z1 - T, T, d.w, w.w, -1); wall('z', x1 - o, z0 + T, z1 - T, T, d.e, w.e, 1); k.floor((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - .2, z1 - z0 - .2, fc, ft, .03); k.add((x0 + x1) / 2, S.h, (z0 + z1) / 2, x1 - x0 + .2, .14, z1 - z0 + .2, '#e4dfd2', S.it); };
  // pitched roof along z, or a flat one with a raised edge
  const gable = (x, z, w, d, rise, c, wc, wt) => { const y = S.h + .14, run = w / 2 + .5, A = Math.atan2(rise, run), l = Math.hypot(run, rise) + .1; for (const s of [-1, 1]) { k.deco(x + s * run / 2, y + rise / 2 + .04, z, l, .09, d + 1.1, c, 'ribs', { rot: ['z', -s * A] }); k.deco(x + s * (run + .02), y - .14, z, .12, .16, d + 1.1, TR, 'pine'); } k.deco(x, y + rise + .02, z, .5, .08, d + 1.1, '#43474b', 'metal'); k.hide(x, y, z, w * .55, rise * .55, d, '#555', {}); const n = Math.round(rise / .16); for (const e of [-1, 1]) for (let i = 0; i < n; i++) k.deco(x, y + i * rise / n, z + e * (d / 2 - .1), Math.max(.1, (run - .25) * 2 * (1 - i / n) - .3), rise / n + .002, .18, wc, wt); };
  const flat = (x0, x1, z0, z1, c = '#77787a') => { const y = S.h + .14; k.deco((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, .03, z1 - z0, c, 'concrete'); for (const [ax, q, a, b] of [['x', z1 - .1, x0 - .1, x1 + .1], ['x', z0 + .1, x0 - .1, x1 + .1], ['z', x0 + .1, z0 + .2, z1 - .2], ['z', x1 - .1, z0 + .2, z1 - .2]]) k.wall(ax, q, a, b, .55, { y, c: S.c, tex: S.tex, t: .24, cap: '#a7a39a' }); };
  room('Living room', -7.7, -1.3, -.9, 5.7, -1.2, 2.5); room('Kitchen', -7.7, -1.3, -7.9, -1.1, -1.2, -6.5, 'tube'); room('Hall', -1.1, 1.1, -2.3, 5.7, .5, 5.8); room('Back hall', -1.1, 1.1, -13.7, -2.5, .5, -13.8); room('Study', 1.3, 7.7, 1.1, 5.7, 1.2, 4.5); room('Bathroom', 1.3, 4.3, -2.9, .9, 1.2, -.5, 'tube'); room('Wardrobe', 4.5, 7.7, -2.9, .9, 5.5, -3); room('Bedroom', 1.3, 7.7, -7.9, -3.1, 1.2, -4.5); room('Main bedroom', -7.7, -1.3, -13.7, -8.1, -1.2, -9.5); room('Workshop', 1.3, 7.7, -13.7, -8.1, 1.2, -11.5, 'tube');
  for (const z of [-4.4, -11.9]) { k.prop('pendant', 0, 2.18, z, {}); k.light(0, 2.12, z, '#ffd9a6', 1.2, 6, 0, DOWN); }
  // floors, ceiling and roof
  k.floor(0, -4, 15.8, 19.8, '#b98d5e', 'plank', .03); k.floor(-4.5, -4.5, 6.3, 6.8, '#d9d4c8', 'tiles', .04); k.floor(2.8, -1, 2.95, 3.8, '#cfd8d8', 'tiles', .04); k.floor(4.5, -10.9, 6.4, 5.6, '#a7a39a', 'concrete', .04);
  k.add(0, 2.72, -4, 16.2, .14, 20.2, '#efebe2', 'plaster'); const A = Math.atan2(2.3, 8.6), L = Math.hypot(8.6, 2.3) + .1; for (const s of [-1, 1]) { k.deco(s * 4.28, 3.92, -4, L, .09, 21.4, '#54585c', 'ribs', { rot: ['z', -s * A] }); k.deco(s * 8.62, 2.72, -4, .12, .16, 21.4, '#e9e4d8', 'pine'); } k.deco(0, 5.05, -4, .5, .08, 21.4, '#43474b', 'metal'); k.hide(0, 2.86, -4, 9, 1.1, 20, '#555', { solid: true });
  for (const z of [6, -14]) for (let i = 0; i < 14; i++) k.deco(0, 2.86 + i * .155, z - Math.sign(z) * .12, (7.75 - i * .58) * 2, .156, .2, '#d8cbb2', 'stucco'); k.put('roofac', 5, 2.9, -9, 0, 0, 0, 0);
  // roller shutters are down at the front, so nobody can see who is standing where
  for (const [x, w] of [[-5.6, 2], [-3, 1.2], [4.6, 2]]) { k.add(x, 1, 5.94, w, 1.15, .05, '#d9d6cc', 'ribs', { snd: 'metal' }); k.deco(x, 2.0, 6.04, w + .1, .2, .16, '#c9c5ba', 'metal'); }
  // Furniture stands with its back to a wall and never within a good step of a door. r: back to 0 = +z, 1 = +x, 2 = -z, 3 = -x
  const W1 = { snd: 'wood' }, SO = { snd: 'mud' };
  // living room: sofa looks at the television
  k.put('tvunit', -7.5, 0, 1.9, 1.8, 1.3, .44, 3, W1); k.put('sofa', -4.5, 0, 1.9, 1.9, .82, .85, 1, { c: '#6f7f86', ...SO }); k.put('coffee', -6.0, 0, 1.9, 1.1, .42, .6, 1, W1); k.prop('rug', -5.9, .032, 1.9, { ry: Math.PI / 2 }); k.put('shelf', -6.7, 0, -.68, 1.95, 2.05, .44, 2, W1); k.put('sofa', -5.6, 0, 5.28, 1.9, .82, .85, 0, { c: '#7d6a5c', ...SO }); k.put('pot', -7.35, 0, 5.35, .5, .7, .5, 0, { c: '#8a5b44' }); k.put('nightstand', -3, 0, 5.52, .46, .5, .4, 0, W1);
  // kitchen: worktop, stove and fridge in one line, table in the middle
  k.put('counter', -6.4, 0, -7.55, 2.6, .98, .7, 2, W1); k.put('stove', -4.74, 0, -7.57, .62, .95, .66, 2); k.put('cooler', -4.0, 0, -7.55, .76, 1.92, .68, 2); k.put('table', -4.9, 0, -4.5, 1.6, .74, .85, 0, W1); for (const [x, z, r] of [[-5.3, -3.78, 0], [-4.5, -3.78, 0], [-5.3, -5.24, 2], [-4.5, -5.24, 2]]) k.put('chair', x, 0, z, .44, .95, .44, r, W1);
  // hall
  k.prop('rug', 0, .032, 2.2, { ry: Math.PI / 2 }); k.prop('rug', 0, .032, -8, { ry: Math.PI / 2 });
  // study: desk at the window, books, a sofa to read on
  k.put('desk', 7.36, 0, 3.5, 1.7, .76, .75, 1, W1); k.put('chair', 6.55, 0, 3.4, .44, .95, .44, 3, W1); k.put('shelf', 3.2, 0, 1.33, 1.95, 2.05, .44, 2, W1); k.put('shelf', 5.3, 0, 1.33, 1.95, 2.05, .44, 2, W1); k.put('sofa', 4.6, 0, 5.28, 1.9, .82, .85, 0, { c: '#56614f', ...SO }); k.prop('rug', 4.4, .032, 3.5, {});
  // bathroom
  k.put('bath', 3.4, 0, -2.52, 1.7, .56, .75, 2, { snd: 'concrete' }); k.put('wc', 3.95, 0, -1.1, .42, .78, .62, 1, { snd: 'concrete' }); k.put('basin', 3.2, 0, .66, .96, .88, .5, 0, W1);
  // walk-in wardrobe behind the bedroom
  k.put('wardrobe', 7.44, 0, -1.95, 1.6, 2.1, .6, 1, W1); k.put('wardrobe', 7.44, 0, -.3, 1.6, 2.1, .6, 1, W1); k.put('shelf', 5.6, 0, .68, 1.95, 2.05, .44, 0, W1);
  // bedroom
  k.put('dbed', 6.66, 0, -5.6, 1.7, .66, 2.1, 1, SO); for (const z of [-4.45, -6.75]) k.put('nightstand', 7.52, 0, z, .46, .5, .4, 1, W1); k.put('desk', 3.2, 0, -7.52, 1.7, .76, .75, 2, W1); k.put('chair', 3.3, 0, -6.72, .44, .95, .44, 0, W1); k.prop('rug', 4.4, .032, -5.6, { ry: Math.PI / 2 });
  // main bedroom
  k.put('dbed', -6.66, 0, -11, 1.7, .66, 2.1, 3, SO); for (const z of [-9.85, -12.15]) k.put('nightstand', -7.52, 0, z, .46, .5, .4, 3, W1); for (const x of [-6.6, -4.96]) k.put('wardrobe', x, 0, -8.4, 1.6, 2.1, .6, 0, W1); k.put('tvunit', -2.4, 0, -13.5, 1.8, 1.3, .44, 2, W1); k.put('sofa', -1.75, 0, -11.9, 1.9, .82, .85, 1, { c: '#7d6a5c', ...SO }); k.prop('rug', -4.2, .032, -11, { ry: Math.PI / 2 });
  // workshop with its own door to the garden
  k.put('counter', 3.2, 0, -8.45, 2.6, .98, .7, 0, W1); k.put('toolcart', 5.2, 0, -8.42, .78, .9, .5, 0); k.put('shelf', 4.3, 0, -13.45, 1.95, 2.05, .44, 2, W1); k.put('shelf', 6.4, 0, -13.45, 1.95, 2.05, .44, 2, W1); k.put('lumber', 4.9, 0, -11.1, 1.1, .55, 3, 1, W1); k.barrel(7.35, -11.6, '#4c6f8f');
  for (const [x, z] of [[-3.4, 8.8], [4.6, 8.6]]) k.put('planter', x, 0, z, 1.5, .64, 1.5, 0, { c: '#a49b8c', snd: 'concrete' }); k.put('bench', 4.6, 0, -19.4, 1.7, .9, .6, 0, { snd: 'wood' }); k.put('bin', -9.2, 0, 7, .55, .95, .55, 0);
  for (const [x, z, r] of [[1.45, 6.14, 0], [1.45, -14.14, Math.PI], [-8.14, -1.55, -Math.PI / 2], [8.14, -8.35, Math.PI / 2]]) { k.prop('bulkhead', x, 2.3, z, { ry: r + Math.PI }); k.light(x + Math.sin(r) * .5, 2.25, z + Math.cos(r) * .5, '#ffd9a0', 1.3, 6); }
  const SO2 = c => ({ c, ...SO }), CO = { snd: 'concrete' }, bulb = (x, y, z, r) => { k.prop('bulkhead', x, y, z, { ry: r + Math.PI }); k.light(x + Math.sin(r) * .5, y - .05, z + Math.cos(r) * .5, '#ffd9a0', 1.4, 7); };

  // ---- guest house, west: a passage from the front door to the back door, two rooms on each side
  B = 'guest house'; S = { h: 2.72, c: '#b9c4c6', tex: 'stucco', ic: WL, it: 'plaster' };
  shell(-34, -20, 2, 16, { e: [[9.5]], w: [[9.5]] }, { e: [[4.6, 1.6], [13.4, 2]], w: [[4.8, 1], [13.2, 1.6]], s: [[-23.2, 2], [-30, 1.6]], n: [[-23.6, 1.8]] }, '#b98d5e', 'plank');
  wall('x', 10.3, -33.76, -20.24, I, [[-23.5], [-30.5]]); wall('x', 8.3, -33.76, -20.24, I, [[-25.5], [-31.5]]); wall('z', -27, 10.37, 15.76, I, [[12.5]]); wall('z', -28.4, 2.24, 8.23, I);
  room('Passage hall', -33.7, -20.3, 8.4, 10.2, -20.1, 9.5); room('Sitting room', -26.9, -20.3, 10.4, 15.7, -23.5, 10.3); room('Kitchenette', -33.7, -27.1, 10.4, 15.7, -30.5, 10.3, 'tube'); room('Guest bedroom', -28.3, -20.3, 2.3, 8.2, -25.5, 8.3); room('Washroom', -33.7, -28.5, 2.3, 8.2, -31.5, 8.3, 'tube');
  k.floor(-30.45, 13, 6.4, 5.6, '#d9d4c8', 'tiles', .04); k.floor(-31.1, 5.1, 5.2, 5.6, '#cfd8d8', 'tiles', .04); k.prop('rug', -23.4, .032, 13.1, {}); k.prop('rug', -24, .032, 5, { ry: Math.PI / 2 });
  k.put('sofa', -23.4, 0, 15.28, 1.9, .82, .85, 0, SO2('#7a4f42')); k.put('coffee', -23.4, 0, 13.4, 1.1, .42, .6, 0, W1); k.put('tvunit', -20.52, 0, 12.9, 1.8, 1.3, .44, 1, W1); k.put('shelf', -26.65, 0, 14.6, 1.95, 2.05, .44, 3, W1);
  k.put('counter', -32.2, 0, 15.38, 2.6, .98, .7, 0, W1); k.put('stove', -30.5, 0, 15.4, .62, .95, .66, 0); k.put('cooler', -29.7, 0, 15.38, .76, 1.92, .68, 0); k.put('table', -28.4, 0, 14.3, 1.6, .74, .85, 1, W1); k.put('chair', -29.2, 0, 14.0, .44, .95, .44, 3, W1);
  k.put('dbed', -21.36, 0, 5.6, 1.7, .66, 2.1, 1, SO); for (const z of [4.45, 6.75]) k.put('nightstand', -20.5, 0, z, .46, .5, .4, 1, W1); k.put('wardrobe', -27.95, 0, 4, 1.6, 2.1, .6, 3, W1); k.put('desk', -25.2, 0, 2.66, 1.7, .76, .75, 2, W1);
  k.put('bath', -29.6, 0, 2.66, 1.7, .56, .75, 2, CO); k.put('wc', -33.4, 0, 3.4, .42, .78, .62, 3, CO); k.put('basin', -28.75, 0, 5, .96, .88, .5, 1, W1); k.put('shelf', -33.5, 0, 6, 1.95, 2.05, .44, 3, W1);
  gable(-27, 9, 14, 14, 2.2, '#7a4038', '#b9c4c6', 'stucco'); bulb(-19.86, 2.3, 10.1, Math.PI / 2); bulb(-34.14, 2.3, 8, -Math.PI / 2);

  // ---- barn, east: one high hall with an open gate, two stores at the back
  B = 'barn'; S = { h: 4.4, c: '#93493a', tex: 'plank', ic: '#c9ac84', it: 'plank' };
  shell(18, 34, 4, 26, { w: [[15.2, 3.6, 3.3, 1]], s: [[31.5]], n: [[20.5]] }, { w: [[21.5, 1.6], [7, 1.2]], e: [[13.5, 1.8], [21.5, 1.8]], n: [[30, 1.6]], s: [[22.4, 1.8]] });
  wall('x', 10, 18.24, 33.76, I, [[23.5], [29.5]]); wall('z', 26.4, 4.24, 9.93, I);
  room('Barn', 18.3, 33.7, 10.1, 25.7, 18, 15.2, 'tube'); room('Tack room', 18.3, 26.3, 4.3, 9.9, 23.4, 10); room('Feed store', 26.5, 33.7, 4.3, 9.9, 29.4, 10);
  k.car(29.6, 20.6, '#5d6f4a', 0, 'van'); k.put('forklift', 21.2, 0, 23, 1.3, 2.1, 2.6, 0); k.put('lumber', 24.8, 0, 19.4, 1.1, .55, 3, 1, W1); k.crate(20.2, 0, 11.4, 1.3); k.crate(21.5, 0, 11.2, 1.1); k.crate(20.3, 1.3, 11.3, 1); k.crate(32.6, 0, 11.4, 1.3); k.crate(25.6, 0, 24.7, 1.3); k.crate(26.9, 0, 24.8, 1.1); k.put('spool', 28.8, 0, 13.6, .8, 1.1, 1.1, 0, W1); k.barrel(33.2, 17, '#4c6f8f'); k.barrel(33.2, 17.8, '#8c4030'); k.boards(23.6, 14.4, .3);
  k.put('shelf', 23.6, 0, 4.54, 1.95, 2.05, .44, 2, W1); k.put('counter', 25.95, 0, 6.6, 2.6, .98, .7, 1, W1); k.put('toolcart', 18.6, 0, 8.6, .78, .9, .5, 3); k.put('lumber', 31, 0, 5.2, 1.1, .55, 3, 1, W1); k.crate(33, 0, 8.8, 1.2); k.crate(27.3, 0, 5, 1.2); k.crate(27.3, 0, 6.3, 1);
  for (const z of [10.1, 15.2, 20.4, 25.6]) k.deco(26, 4.05, z, 15.5, .3, .2, '#8a6c48', 'pine'); for (const z of [13.2, 17.2]) k.deco(17.94, 0, z, .1, 3.4, .16, TR, 'pine'); for (const [q, o] of [[12.4, 1], [18, -1]]) { k.add(17.86, .05, q, .09, 3.2, 1.75, '#843f32', 'plank'); k.deco(17.8, 1.6, q, .05, .16, 1.7, TR, 'pine'); k.deco(17.8, .1, q, .05, .16, 1.7, TR, 'pine'); k.deco(17.8, 3.04, q, .05, .16, 1.7, TR, 'pine'); }
  gable(26, 15, 16, 22, 3.6, '#4b4f53', '#93493a', 'plank'); bulb(17.86, 3.7, 15.2, -Math.PI / 2); bulb(31, 2.5, 26.14, 0); bulb(20.6, 2.5, 3.86, Math.PI);

  // ---- warehouse, north: loading hall with a gate, offices and two locked stores
  B = 'warehouse'; S = { h: 3.7, c: '#6f828e', tex: 'ribs', ic: '#dcdcd6', it: 'plaster' };
  shell(-16, 14, -52, -38, { s: [[-11.5], [5, 3.6, 3, 1]], e: [[-48.5]] }, { s: [[-7.6, 2], [11, 1.6]], w: [[-41.4, 1.6]], n: [[2, 1.8, 1.7, 2.6], [9, 1.8, 1.7, 2.6]] });
  wall('z', -4, -51.76, -38.24, I, [[-41.5], [-48.5]]); wall('x', -45, -15.76, -4.07, I, [[-12.5]]); wall('z', -10, -51.76, -45.07, I);
  room('Loading hall', -3.9, 13.7, -51.7, -38.3, 5, -38, 'tube'); room('Office', -15.7, -4.1, -44.9, -38.3, -12, -38, 'tube'); room('Cold store', -15.7, -10.1, -51.7, -45.1, -13, -45, 'tube'); room('Arms store', -9.9, -4.1, -51.7, -45.1, -4, -48.6, 'tube');
  for (const x of [-.5, 3.5, 7.5]) for (const z of [-46.2, -48.2, -50.2]) if (x < 7 || z < -48) for (const o of [-1, 1]) k.put('shelf', x + o * .24, 0, z, 1.95, 2.05, .44, o > 0 ? 3 : 1, W1);
  k.put('forklift', 8.4, 0, -45.2, 1.3, 2.1, 2.6, 1); k.crate(12.6, 0, -39.6, 1.4); k.crate(12.7, 0, -41.1, 1.2); k.crate(12.6, 1.4, -39.7, 1.1); k.crate(10.9, 0, -39.4, 1.1); k.crate(-2.9, 0, -39.4, 1.3); k.crate(-2.9, 0, -51, 1.2); k.boards(6.2, -42.4, .2); k.barrel(13.2, -51.2, '#4c6f8f'); k.barrel(12.4, -51.3, '#8c4030');
  k.put('desk', -7.2, 0, -44.46, 1.7, .76, .75, 2, W1); k.put('chair', -7.2, 0, -43.6, .44, .95, .44, 0, W1); k.put('desk', -9.6, 0, -44.46, 1.7, .76, .75, 2, W1); k.put('chair', -9.6, 0, -43.6, .44, .95, .44, 0, W1); k.put('shelf', -15.5, 0, -43.4, 1.95, 2.05, .44, 3, W1); k.put('table', -7.4, 0, -40.6, 1.6, .74, .85, 0, W1); k.put('sofa', -15.28, 0, -39.9, 1.9, .82, .85, 3, SO2('#4a5560')); k.put('locker', -4.42, 0, -43.7, 1.6, 1.9, .5, 1);
  k.put('cooler', -15.3, 0, -51.3, .76, 1.92, .68, 2); k.put('cooler', -14.5, 0, -51.3, .76, 1.92, .68, 2); k.put('cooler', -13.7, 0, -51.3, .76, 1.92, .68, 2); k.crate(-10.8, 0, -51, 1.2); k.crate(-10.8, 0, -49.7, 1); k.put('shelf', -10.36, 0, -47, 1.95, 2.05, .44, 1, W1);
  k.put('locker', -7.4, 0, -51.4, 1.6, 1.9, .5, 2); k.put('milcrate', -9.2, 0, -46.4, 1.2, .6, .7, 1, W1); k.put('milcrate', -9.2, 0, -48, 1.2, .6, .7, 1, W1); k.put('milcrate', -9.2, .6, -46.5, 1.2, .6, .7, 1, W1); k.put('table', -6, 0, -45.7, 1.6, .74, .85, 0, W1);
  flat(-16, 14, -52, -38); k.put('roofac', -9, S.h + .17, -48, 0, 0, 0, 0); k.put('roofac', 8, S.h + .17, -45, 0, 0, 0, 0); bulb(-10.9, 2.6, -37.86, 0); bulb(5, 3.35, -37.86, 0); bulb(14.14, 2.6, -46.9, Math.PI / 2); k.deco(5, 3.02, -37.7, 4.2, .3, .3, '#8c9298', 'metal');

  // ---- garage, north-east
  B = 'garage'; S = { h: 2.9, c: '#a8644c', tex: 'brick', ic: '#d9d5c9', it: 'plaster' };
  shell(21, 33, -32, -20, { w: [[-22.5]], n: [[24.5]] }, { w: [[-29.6, 1.2]], e: [[-24, 1.8]] }); wall('x', -27.6, 21.24, 32.76, I, [[24.5]]);
  room('Garage', 21.3, 32.7, -27.5, -20.3, 21, -23, 'tube'); room('Tool store', 21.3, 32.7, -31.7, -27.7, 24.4, -27.6, 'tube');
  k.car(29.6, -23.9, '#7c2f2a', 2); for (const x of [25, 30]) { k.deco(x, 0, -19.94, 3.4, 2.4, .08, '#c9c6bc', 'ribs'); k.deco(x, 2.4, -19.9, 3.7, .18, .16, TR, 'pine'); } k.put('counter', 25, 0, -27.12, 0, 0, 0, 0); k.put('toolcart', 21.7, 0, -20.7, .78, .9, .5, 0); k.put('shelf', 32.5, 0, -30, 1.95, 2.05, .44, 1, W1); k.put('counter', 28.6, 0, -31.36, 2.6, .98, .7, 2, W1); k.barrel(22, -31.3, '#4c6f8f'); k.crate(31.9, 0, -28.4, 1); k.tyres(32.2, -21, 4); k.tyres(26.6, -27, 3);
  flat(21, 33, -32, -20); bulb(20.86, 2.5, -24.1, -Math.PI / 2); bulb(25.1, 2.5, -32.14, Math.PI);

  // ---- garden shed, north-west, and the gatehouse at the entrance
  B = 'garden shed'; S = { h: 2.72, c: '#8d7a5c', tex: 'plank', ic: '#c9ac84', it: 'plank' };
  shell(-33, -24, -33, -25, { e: [[-28.5]] }, { s: [[-28.4, 1.8]], w: [[-29, 1.6]] }, '#9d7a50', 'plank'); room('Garden shed', -32.7, -24.3, -32.7, -25.3, -24, -29); k.put('counter', -30.6, 0, -32.36, 2.6, .98, .7, 2, W1); k.put('shelf', -27.4, 0, -32.5, 1.95, 2.05, .44, 2, W1); k.put('lumber', -29.6, 0, -26, 1.1, .55, 3, 1, W1); k.crate(-32, 0, -30.6, 1.1); k.put('spool', -25, 0, -31.9, .8, 1.1, 1.1, 0, W1); gable(-28.5, -29, 9, 8, 1.6, '#4b5a48', '#8d7a5c', 'plank'); bulb(-23.86, 2.3, -27.9, Math.PI / 2);
  B = 'gatehouse'; S = { h: 2.72, c: '#d8cbb2', tex: 'stucco', ic: WL, it: 'plaster' };
  shell(-14, -7, 39, 46, { e: [[41.5]] }, { e: [[44, 1.6]], s: [[-10.5, 1.8]], n: [[-10.5, 1.8]] }, '#a7a39a', 'tiles'); room('Gatehouse', -13.7, -7.3, 39.3, 45.7, -7, 41, 'tube'); k.put('desk', -7.66, 0, 44, 1.7, .76, .75, 1, W1); k.put('chair', -8.5, 0, 44, .44, .95, .44, 3, W1); k.put('locker', -13.5, 0, 44.8, 1.6, 1.9, .5, 3); k.put('sofa', -13.3, 0, 42, 1.9, .82, .85, 3, SO2('#4a5560')); k.put('shelf', -12.3, 0, 39.46, 1.95, 2.05, .44, 2, W1); flat(-14, -7, 39, 46); bulb(-6.86, 2.3, 42.1, Math.PI / 2);

  // ---- the land in between. South: the van you came with, wrecks and walls along the drive
  k.car(5.2, 50.6, '#1f2933', 0, 'van'); k.car(-4.9, 52, '#1f2933', 1, 'van'); k.barrier(1.9, 44.6, 'x', 2.4); k.barrier(-2, 43.4, 'x', 2.4); k.barrier(-1.6, 32.4, 'x', 2.4); k.barrier(2.2, 31, 'x', 2.4); k.car(1.7, 24.4, '#7c8a92', 0); k.car(9.4, 17.4, '#a6a19a', 1); k.car(-10, 15.2, '#5c6a72', 3);
  const low = (ax, q, a, b, op) => k.wall(ax, q, a, b, 1.05, { c: '#9b9385', tex: 'brick', t: .34, cap: '#b9b2a6', op: op.map(([m, w]) => [m, w, 0, 9]) });
  low('z', 6.2, 26, 48, [[38, 3.4], [30, 2]]); low('z', -6.2, 24, 38, [[31, 3]]); low('x', 22.4, -30, -14, [[-22, 3]]); low('x', 30, 12, 34, [[20, 3], [29, 2.4]]); low('x', -21.6, -14, 10, [[.5, 3], [-9.5, 2.4]]); low('z', 16.6, -30, -4, [[-23, 3.2], [-10, 3]]); low('z', -17, -20, 0, [[-11, 3], [-3, 2]]);
  for (const [x, z, r] of [[4.2, 11.4, 0], [-3.6, 11.4, 0], [10.4, 8.2, 0], [10.6, 1, 1], [10.6, -5, 1], [-13, -6, 1], [-13, 2, 1], [-17.4, 5, 1], [-17.4, 13.6, 1], [22, 38, 0], [26, 38, 0], [16, 44, 1], [-22, 30, 0], [-26, 30, 0], [-20, 40, 1], [-30, 47, 0], [27, -12, 0], [31, -12, 0], [-4, -26, 0], [4, -27.6, 0]]) k.put('hedge', x, 0, z, 2.4, 1.05, .8, r, { snd: 'mud' });
  // orchard in the west, wood in the south corners
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.tree(-34 + i * 4.6 + (j % 2) * 1.3, -19 + j * 6.2 + (i % 2) * 1.1, '#c9d3a0', 1.05); for (const [x, z, q] of [[-33, 24, 1.3], [-28, 36, 1.25], [-34, 41, 1.35], [-24, 49, 1.3], [-17, 52, 1.2], [-20, 33, 1.15], [33, 33, 1.3], [27, 45, 1.3], [34, 51, 1.35], [20, 50, 1.25], [13, 35, 1.2], [35, 42, 1.2], [35, -2, 1.3], [22, -8, 1.2], [30, -5, 1.25], [-22, -42, 1.3], [-31, -45, 1.35], [-34, -53, 1.3], [-24, -52, 1.25], [20, -48, 1.3], [31, -44, 1.3], [35, -52, 1.3], [-10, -31, 1.15], [8, -31.5, 1.1]]) k.tree(x, z, '#c9d3a0', q);
  // yard of the warehouse, stacks of timber, a lookout of sandbags
  k.container(-24, -39, '#7a4a3a', 'x', 6); k.container(24, -39.6, '#3f5f7a', 'x', 6); k.container(30.6, -48.4, '#6b6f56', 'z', 6, 0, false); k.put('dumpster', -18.4, 0, -46, 1.9, 1.3, 1.4, 1, { c: '#3f5a46' }); k.put('generator', 16, 0, -44.4, 1.75, 1.05, .95, 1); k.put('lumber', 9, 0, -26.4, 1.1, .55, 3, 1, W1); k.put('lumber', 9, .55, -26.4, 1.1, .55, 3, 1, W1); k.put('osbstack', -6, 0, -34.6, 2.44, .32, 1.22, 0, W1); k.put('spool', 17.8, 0, -35.4, .8, 1.1, 1.1, 0, W1); k.crate(19.4, 0, -16.4, 1.3); k.crate(20.7, 0, -16.2, 1.1); k.crate(-9.4, 0, -18.4, 1.2); k.car(12.8, -30, '#6d655a', 2, 'van'); k.boards(-19, -25.6, .5);
  k.bags(-1.6, -30.4, 'x', 3.6, 6); k.bags(-3.5, -29.2, 'z', 2.4, 6); k.bags(24, 33.6, 'x', 3.6, 6); k.bags(-25, 43.4, 'x', 3.6, 6); k.bags(13, -18.6, 'x', 3, 6); k.bags(-21, 20.4, 'z', 3, 6); k.put('spool', 11.4, 0, 27, .8, 1.1, 1.1, 1, W1); k.crate(12.2, 0, 40, 1.3); k.crate(30.4, 0, 28.4, 1.2); k.put('lumber', 12.6, 0, 23.4, 1.1, .55, 3, 0, W1); k.put('hydrant', -5.2, 0, 21.6, .3, .75, .3, 0); k.put('dumpster', 15.6, 0, 9.8, 1.9, 1.3, 1.4, 1, { c: '#3f5a46' });
  for (const [x, z, r] of [[-5, 47, Math.PI / 2], [5, 34, -Math.PI / 2], [-5, 24, Math.PI / 2], [15.4, 21.6, Math.PI / 2], [-15.4, 19.8, -Math.PI / 2], [15.6, -14, Math.PI / 2], [15.4, -33.2, Math.PI], [-14.4, -23.4, -Math.PI / 2], [-19, -36, 0]]) k.lamp(x, z, r, { i: 2 });
  const YARD = [[-1, 28], [9.6, 33], [-10, 28], [-15, 20.4], [14.8, 26], [11.8, 4], [-14.6, -2], [-26, -13], [12, -20], [-1, -28.6], [-8, -34], [19, -30], [24, 1], [-22, 26], [26, 35], [6, -34], [22, -14], [-20, -37], [-37, 9], [16.4, -47]];
  return { id: 'house', name: 'Maple Estate', desc: 'Seven buildings behind closed doors', half: H, wide: W, doors, rooms, yard: YARD, hidden: true, items: k.items, props: k.props, guns: k.guns, zoneA: [0, 51.4], zoneR: [6, 3], lobby: { x: 2.6, z: 14.6, yaw: .25 }, ambient: 'wind', weather: null, wet: .25, wind: .35, step: 'mud', lamps: k.lamps, dust: '#6a5c42', creep: .25, smoke: .75, tufts: 620, water: [0, 1], terrain: { ...FIR, c1: '#6b7048', c2: '#4e5838' },
    sky: { top: '#5f7a9c', low: '#efc79c', glow: '#ffbd78', clouds: .55 }, fog: ['#d9c3a6', 40, 230], light: { sky: '#c2cfe2', ground: '#7d7050', hemi: 2.3, sun: '#ffc790', power: 4.2, dir: [.62, .42, .66] }, look: { gain: [1.01, .985, .94], lift: [.006, .006, .007], sat: .95, con: 1.02, ex: 1.02 } };
}

/* ============ 6. No Man's Land: two trench systems in shelled woodland, joined by saps and shell holes ============ */
function trench() {
  const k = new Kit(); k.sack = ['#80705a', '#6f614c', '#8a7a62', '#665943']; const W = 18, H = 48, TOP = 2.6; let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const paths = [], rooms = [], pits = [], craters = [], both = fn => { for (const s of [1, -1]) fn(s, a => a.map(([x, z]) => [x * s, z * s])); };
  both((s, m) => {
    const way = (p, w = 1.25, o = {}) => paths.push({ p: m(p), w, ...o }), en = [0, -s];
    // front line: bays and traverses, so that no shot and no splinter runs along it
    way([[-16, 18.4], [-12.6, 18.8], [-11, 15.6], [-7.2, 15.2], [-5.6, 18.6], [-1.6, 19], [0, 16.2], [4, 15.8], [5.6, 18.8], [9.6, 19.2], [11.2, 16.2], [16, 15.8]], 1.35, { step: en, front: 1 });
    // second line
    way([[-16, 33], [-12.4, 31.2], [-8.4, 33.4], [-4.2, 32], [0, 33], [4.2, 31], [8.4, 33.2], [12.4, 31.4], [16, 32.8]], 1.3, { step: en });
    // ways between the lines
    way([[-12.6, 18.8], [-14, 22.2], [-10.8, 25.2], [-13.4, 28.4], [-12.4, 31.2]]); way([[-1.6, 19], [.8, 22.4], [-2.4, 25.8], [.4, 29.4], [0, 33]]); way([[9.6, 19.2], [12.8, 22.4], [9.8, 25.8], [12.6, 28.8], [12.4, 31.4]]);
    way([[-10.8, 25.2], [-6.6, 24.2], [-2.4, 25.8], [3.2, 25.4], [9.8, 25.8]], 1.2);
    way([[-12.4, 31.2], [-13.6, 35.6], [-10.6, 39], [-11.4, 43.5]]); way([[0, 33], [2.2, 37], [-.4, 40.6], [0, 43.5]]); way([[12.4, 31.4], [10.2, 36], [13, 39.4], [11.4, 43.5]]);
    way([[-12.6, 44.6], [12.6, 44.6]], 2.5);
    // saps into no man's land; both sides meet on the middle line
    way([[-14, 18.5], [-15, 13.4], [-12, 9.4], [-14.4, 5], [-12, 0]]); way([[13, 16], [14.8, 11.2], [11.4, 7.2], [14.2, 3.2], [12, 0]]); way([[0, 16.2], [-1.8, 12.4], [1.2, 8.4], [-.8, 4.2], [0, 0]]); way([[12, 0], [7.8, -1.4], [3.6, .7], [0, 0]], 1.2);
    // ramps of earth up to the open ground
    for (const p of [[[-9, 15.3], [-9.2, 9.8]], [[7.4, 18.9], [7.6, 12.8]], [[-6.2, 32.4], [-7, 38]], [[6, 32.2], [6, 26.9]], [[2.4, .6], [5.4, 5.8]], [[-15, 11.4], [-10.4, 5.2]]]) way(p, 1.15, { h1: TOP - .1, bare: 1 });
    rooms.push({ x: -7.2 * s, z: 28.1 * s, w: 4.6, d: 3 }, { x: 4.9 * s, z: 22.1 * s, w: 4, d: 2.7 }, { x: 6.4 * s, z: 37.4 * s, w: 4.2, d: 3.6 });
    way([[-6.5, 24.2], [-6.5, 27]], 1); way([[-9, 28.5], [-12.9, 28.5]], 1); way([[4.5, 21.2], [4.5, 18.4]], 1); way([[5.5, 23], [5.5, 25]], 1); way([[4.8, 37.5], [2.1, 37]], 1); way([[8.6, 37.4], [10.6, 36.8]], 1);
    // raised pits for a machine gun, just ahead of the front line
    pits.push({ x: -5 * s, z: 13 * s, r: 1.7, h: 1.4, gun: 1 }, { x: 11.6 * s, z: 13.2 * s, r: 1.7, h: 1.4, gun: 1 }); way([[-6.4, 15.4], [-5.2, 13.6]], 1, { hold: .8, h1: 1.4 }); way([[11.7, 16], [11.6, 13.8]], 1, { hold: .8, h1: 1.4 });
    for (const [x, z, R, h] of [[-5.4, 6.4, 3.4, 1.5], [6.6, 9.2, 3, 1.3], [-9.6, 1.2 + 2, 2, .8], [9, 4.2, 2.4, 1], [3.4, 12.6, 1.9, .8], [-3.8, 10, 1.6, .7], [-16.4, 8, 1.8, .8], [-9.4, 21.6, 2, .9], [15.6, 20.6, 2, .8], [-1.4, 28.4, 1.3, .6], [15.8, 27, 2.2, 1], [-16.4, 26, 1.9, .9], [7.6, 28.8, 1.6, .7], [-4.4, 36.4, 2.2, 1], [15.8, 37.2, 2, .8], [-16, 38.6, 1.8, .7], [4.8, 41.4, 1.4, .5]]) craters.push({ x: x * s, z: z * s, r: R, h });
  }); pits.push({ x: 0, z: 0, r: 3.7, bare: 1 });
  const L = new Land({ wide: W, half: H, top: TOP, paths, rooms, pits, craters }), g = (x, z) => L.y(x, z), D = (x, z) => L.dig(x, z).d;
  boxes(L, (x, z, w, h, d) => k.hide(x, 0, z, w, h, d, '#75674f', { snd: 'mud', earth: true }));
  k.deco(0, -1.2, 0, 4, .1, 4, '#5a4a38', 'mud', { floor: true });
  // ---- walls: boards on posts or roofing sheets follow every bend; the pieces overlap at the posts
  const P = ['#a39c90', '#878178', '#b3aa9b', '#77726a', '#968d80'], hooks = [], posts = [], rnd2 = n => { const v = Math.sin(n * 91.7 + 3) * 43758.5; return v - Math.floor(v); };
  edges(L, (a, b, l, run) => {
    const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, nx = a[2] + b[2], nz = a[3] + b[3], q = Math.hypot(nx, nz), ux = nx / q, uz = nz / q, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, th = Math.atan2(-dz, dx), kind = rnd2(run), y0 = Math.min(g(a[0] - ux * .12, a[1] - uz * .12), g(b[0] - ux * .12, b[1] - uz * .12)) - .1, y1 = Math.min(...[[mx, mz], a, b].map(p => [p[0] + ux * .22, p[1] + uz * .22]).filter((p, i) => !i || D(...p) > .12).map(p => g(...p))) - .03, R = { rot: ['y', th] };
    const box = (o, y, w, h, d, c, t) => k.deco(mx - ux * o, y, mz - uz * o, w, h, d, c, t, R); if (y1 - y0 < .5 || D(mx + ux * .22, mz + uz * .22) < .1) return;
    if (kind < .74) { let y = y0; while (y < y1 - .05) { const h = Math.min(y1 - y, .23 + r() * .07); box(.035 + r() * .012, y, l + .07, h - .008, .04, P[y - y0 < .3 ? 3 : y - y0 < .55 ? 1 : r() * 5 | 0], 'old'); y += h; } } else { box(.03, y0, l + .06, y1 - y0, .03, ['#8d8a84', '#7e776f', '#94877b'][r() * 3 | 0], 'ribs'); box(.06, y0 + (y1 - y0) * .72, l + .06, .09, .05, P[r() * 5 | 0], 'old'); }
    const post = (x, z) => { if (posts.some(p => Math.hypot(p[0] - x, p[1] - z) < .75)) return false; posts.push([x, z]); return true; }; const px = a[0] - ux * .10, pz = a[1] - uz * .10; if (post(px, pz)) k.deco(px, y0, pz, .095, y1 - y0 + .05 + r() * .13, .095, P[r() * 5 | 0], 'old', R); if (post(b[0] - ux * .10, b[1] - uz * .10)) k.deco(b[0] - ux * .10, y0, b[1] - uz * .10, .09, y1 - y0 + .04 + r() * .06, .09, P[r() * 5 | 0], 'old', R); hooks.push([px - ux * .13, pz - uz * .13, y0, y1, ux, uz]);
  });
  // ---- fire steps of planks, exactly over the steps in the earth
  for (const s of L.seg) { if (!s.q.step || s.f <= .5) continue; const th = Math.atan2(-s.dz, s.dx), n = Math.max(1, Math.round(s.l / 2)); for (let i = 0; i < n; i++) { const t = (i + .5) * s.l / n, l = s.l / n + .01; for (const [o, y, d] of [[s.q.w - .78, .5, .42], [s.q.w - .30, 1.0, .60]]) { const x = s.x + s.dx * t + s.nx * o, z = s.z + s.dz * t + s.nz * o; if (D(x + s.nx * (.98 - .5) * (y > .6 ? .5 : 0), z) > .4) continue; const e = L.dig(x, z); if (e.led === 0) continue; k.deco(x, 0, z, l, y, d, '#8f877a', 'old', { rot: ['y', th] }); } } }
  // ---- sandbags along the edge that faces the enemy: high parts to hide behind, low parts to shoot over
  const sack = (x, z, a, rows, i) => { const y = L.low(x, z, .3) - .03, nx = Math.sin(a), nz = Math.cos(a); for (let q = 0; q < rows; q++) for (const o of rows > 2 && q === rows - 1 ? [0] : [-.1, .1]) k.prop('bag', x + nx * o + Math.cos(a) * (q % 2 ? .22 : 0), y + .078 + q * .148, z + nz * o - Math.sin(a) * (q % 2 ? .22 : 0), { ry: a + (r() - .5) * .16, rz: (r() - .5) * .07, s: 1 + r() * .08, c: k.sack[(i + q * 3) % 4] }); k.hide(x, y, z, .5, rows * .148 + .02, .5, '#80705a', { snd: 'sand' }); };
  for (const s of L.seg) { if (!s.q.front || s.f <= .5) continue; const n = Math.floor(s.l / .5); for (let i = 0; i < n; i++) { const t = (i + .5) * s.l / n, x = s.x + s.dx * t + s.nx * (s.q.w + .52), z = s.z + s.dz * t + s.nz * (s.q.w + .52), d = D(x, z); if (d < .3 || d > .75 || Math.abs(x) > W - .4) continue; sack(x, z, Math.atan2(-s.dz, s.dx), i % 6 < 4 ? 3 : 1, i); } }
  for (const p of pits) if (p.gun) { const f = p.z > 0 ? -1 : 1; for (let i = 0; i < 17; i++) { const t = i / 17 * 6.283, c = Math.cos(t), z = Math.sin(t); if (D(p.x + c * (p.r + .5), p.z + z * (p.r + .5)) < .3) continue; const front = z * f > .8; sack(p.x + c * (p.r + .5), p.z + z * (p.r + .5), Math.PI / 2 - t, front ? 1 : 3, i); } k.mg(p.x, p.z + f * .75, f < 0 ? 0 : Math.PI, 1.4); }
  // ---- dugouts: logs, a ceiling of boards, earth and bags on top, frames in the doorways
  for (const R of rooms) { const y = TOP - .02; for (let x = -R.w / 2 + .1; x <= R.w / 2; x += .6) k.deco(R.x + x, y - .2, R.z, .19, .19, R.d + .5, '#7f776b', 'old'); k.deco(R.x, y - .01, R.z, R.w + .7, .06, R.d + .7, '#8a8173', 'old'); k.hide(R.x, y, R.z, R.w + .8, .62, R.d + .8, '#75674f', { snd: 'mud', earth: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.deco(R.x + a * (R.w / 2 - .14), -.05, R.z + b * (R.d / 2 - .14), .17, y - .1, .17, '#746c61', 'old'); k.prop('lantern', R.x, y - .48, R.z, {}); k.light(R.x, y - .4, R.z, '#ffb765', 1.7, 7, .22); }
  const inRoom = (i, s, L2) => { const R = rooms[i]; for (const [t, x, z, w, h, d, q, o] of L2) k.put(t, R.x + x * s, 0, R.z + z * s, w, h, d, s < 0 ? (q + 2) % 4 : q, { snd: 'wood', ...o }); };
  for (const s of [1, -1]) { const b = s > 0 ? 0 : 3; inRoom(b, s, [['bed', 1.83, .48, .85, 1.9, 1.95, 0], ['table', .2, 1.02, 1.6, .74, .85, 0], ['milcrate', -1.82, -1.05, .8, .78, .8, 0, { s: .8, c: '#6d7350' }]]); inRoom(b + 1, s, [['desk', -1.12, .93, 1.7, .76, .75, 0], ['shells', -1.48, -.92, .95, .3, .8, 0], ['milcrate', 1.55, -.9, .8, .78, .8, 0, { s: .8, c: '#5f6648' }]]); inRoom(b + 2, s, [['table', -.8, 1.32, 1.6, .74, .85, 0], ['chair', -.8, .6, .44, .95, .44, 2], ['shelf', 0, -1.55, 1.95, 2.05, .44, 2], ['milcrate', 1.62, 1.35, .8, .78, .8, 0, { s: .8, c: '#6d7350' }]]); }
  // ---- floor: duckboards one after another, now and then a pallet
  const laid = []; for (const q of paths) { if (q.bare || q.h1) continue; for (const s of L.seg) { if (s.q !== q) continue; const n = Math.max(1, Math.floor(s.l / 2.02)); for (let i = 0; i < n; i++) { const t = (i + .5) * s.l / n, o = q.step && s.f > .5 ? -.42 : 0, x = s.x + s.dx * t + s.nx * o, z = s.z + s.dz * t + s.nz * o; if (laid.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.9) || Math.abs(x) > W - 1) continue; const u = r(), a = Math.atan2(s.dx, s.dz); if (u > .88) continue; laid.push([x, z]); k.prop(u < .70 ? 'duck' : 'pallet', x, L.low(x, z, .5) + .012, z, { ry: a + (r() - .5) * .08, c: u < .70 ? '#7a756c' : '#5d5850' }); } } }
  // lanterns hang on the posts of the wall
  const lamps = []; for (const [x, z, y0, y1, ux, uz] of hooks) { if (lamps.length > 40 || y1 - y0 < 1.9 || L.dig(x, z).f > .1 || lamps.some(p => Math.hypot(p[0] - x, p[1] - z) < 8.5) || rooms.some(R => Math.abs(R.x - x) < 4 && Math.abs(R.z - z) < 3.5)) continue; lamps.push([x, z]); const y = y0 + 1.72; k.prop('lantern', x, y - .05, z, {}); k.deco(x + ux * .07, y + .30, z + uz * .07, .2, .025, .025, '#24272a', 'metal', { rot: ['y', Math.atan2(-uz, ux)] }); k.light(x - ux * .1, y + .1, z - uz * .1, '#ffb765', 1.1, 5.6, .25); }
  both(s => {
    const at = (t, x, z, w, h, d, q = 0, o = {}) => k.put(t, x * s, L.low(x * s, z * s, Math.max(w, d) * .4), z * s, w, h, d, s < 0 ? (q + 2) % 4 : q, o), wood = { snd: 'wood' };
    // the rear: stores against the back wall, never in front of a way out
    at('milcrate', -6, 46.4, 1, .98, 1, 0, { c: '#6d7350', ...wood }); at('milcrate', -4.9, 46.4, 1, .98, 1, 0, { c: '#5f6648', ...wood }); k.put('milcrate', -5.5 * s, .97, 46.4 * s, 1, .98, 1, 0, { c: '#747a58', ...wood }); at('shells', -3.4, 46.5, .95, .3, .8, 0); at('shells', 3.2, 46.5, .95, .3, .8, 0); at('lumber', 6.4, 46.4, 1.1, .55, 3, 1, wood); for (const [x, c] of [[9.4, '#4d5a44'], [10.1, '#6b4a34'], [-9.4, '#4d5a44']]) k.barrel(x * s, 46.5 * s, c); at('spool', -11.6, 46.2, .8, 1.1, 1.1, 0, wood);
    for (const [x, z, n] of [[4.8, 42.9, 5], [-5.8, 42.8, 4]]) { const y = L.low(x * s, z * s, .5); for (let i = 0; i < n; i++) k.prop('pallet', x * s, y + i * .128, z * s, { ry: (r() - .5) * .12, c: '#5f594f' }); k.hide(x * s, y, z * s, 1.2, n * .128, 1.05, '#a98556', wood); }
    // a farmhouse that was: broken brick walls standing in the earth, rubble around them
    const brick = (x, z, w, h, d) => { const y = L.low(x * s, z * s, Math.max(w, d) * .55) - .25; k.add(x * s, y, z * s, w, h + .25, d, '#a8644c', 'brick'); }; for (const [x, z, w, h, d] of [[-7.4, 11.6, 1.0, 2.7, .36], [-6.4, 11.6, 1.0, 1.9, .36], [-7.72, 10.5, .36, 2.1, 1.9], [-7.72, 9.0, .36, 1.1, 1.2], [9.4, 11.4, 1.2, 1.5, .36], [9.98, 10.4, .36, 2.3, 1.7]]) if (D(x * s, z * s) > .5) brick(x, z, w, h, d);
    for (let i = 0; i < 70; i++) { const q = i % 2, x = (q ? -6.8 : 9.2) + (r() - .5) * 4.6, z = (q ? 10.6 : 10.8) + (r() - .5) * 4, S = .07 + r() ** 2 * .2; if (D(x * s, z * s) > .25) k.prop('rock', x * s, L.low(x * s, z * s, S) + S * .2, z * s, { ry: r() * 6, s: S, c: r() < .65 ? '#a8604a' : '#a39a8c' }); }
    // a truck that never got away, sunk into the mud
    { const x = 15.4, z = 24, y = L.low(x * s, z * s, 1.8) - .22; if (D(x * s, z * s) > 1.2) { k.prop('van', x * s, y, z * s, { ry: s > 0 ? .06 : Math.PI + .06, c: '#5c5244', rz: .04 }); k.hide(x * s, y, z * s, 2, 2.1, 4.8, '#5c5244'); } }
    // wire: belts without gaps between the pieces, with ways through where the ramps are
    for (const p of [[[-4.4, 12], [-2.9, 7.6]], [[4.6, 11.6], [5.4, 7.2]], [[-16.8, 3], [-16.4, 17]], [[16.8, 2.4], [16.6, 14.6]], [[-9.2, 23], [-4.2, 21.6]], [[13.9, 25], [14, 30]], [[-16.9, 21], [-16.6, 30]], [[7.4, 22.6], [8, 24.4]]]) { const [a, b] = p, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.4)), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (let i = 0; i < n; i++) { const x = (a[0] + dx * (i + .5) * l / n) * s, z = (a[1] + dz * (i + .5) * l / n) * s; if (D(x, z) < .8 || D(x + dx * 1.2, z + dz * 1.2) < .5 || D(x - dx * 1.2, z - dz * 1.2) < .5) continue; k.prop('barb', x, L.low(x, z, 1.1) - .02, z, { ry: Math.atan2(-dz, dx), sx: l / n / 2.4 }); for (const o of [-.8, 0, .8]) k.hide(x + dx * o, L.low(x, z, .9), z + dz * o, .8, 1.05, .8, '#6a5a4c', { snd: 'metal' }); } }
    // trees: shattered between the lines, living firs further back
    const T = []; for (let i = 0; i < 700; i++) { const x = (r() * 2 - 1) * (W - .7), z = 2 + r() * 44, near = z < 17, d = D(x * s, z * s), fir = !near && r() < .55; if (d < (fir ? 3 : .95) || T.some(p => Math.hypot(p[0] - x, p[1] - z) < (near ? 2.6 : 2.1)) || rooms.some(R => Math.abs(R.x - x * s) < R.w / 2 + 1.6 && Math.abs(R.z - z * s) < R.d / 2 + 1.6) || Math.abs(x) > 13 && z > 21 && z < 27 && x > 0 || near && r() < .55) continue; T.push([x, z]); const y = L.low(x * s, z * s, .35) - .12, S = fir ? .7 + r() * .55 : .8 + r() * .55; k.hide(x * s, y, z * s, fir ? .4 : .44, 3.4, fir ? .4 : .44, '#4a4038', { snd: 'wood' }); k.prop(fir ? 'fir' : 'snag', x * s, y, z * s, { s: S, sy: .85 + r() * .4, ry: r() * 6, c: ['#ffffff', '#dfe6e0', '#c9d4cc'][r() * 3 | 0] }); }
  });
  for (let i = 0; i < 2600; i++) { const x = (r() * 2 - 1) * (W + 3), z = (r() * 2 - 1) * (H + 3), d = D(x, z); if (d < .16 || r() < .62 * Math.max(0, 1 - Math.abs(z) / 22)) continue; const S = .55 + r() * .8; r() < .82 ? k.prop('tuft', x, L.low(x, z, .16) - .02, z, { ry: r() * 6, s: S, sy: .7 + r() * .7, c: ['#a89a72', '#8d8460', '#b3a57e', '#7a7452'][i % 4] }) : k.prop('rock', x, L.low(x, z, .08) + .01, z, { ry: r() * 6, s: .04 + r() ** 3 * .18, c: '#8c8070' }); }
  return { id: 'trench', name: 'No Man\u2019s Land', desc: 'Two trench systems in deep mud and mist, under shell fire', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, earth: { land: L, rooms, top: TOP, c: '#cdbda8' }, artillery: 1, mist: 1, zoneA: [0, 44.6], zoneR: [12, 2], lobby: { x: 6, z: 44.4, yaw: 1.57 }, ambient: 'wind', weather: null, wet: 1, wind: .5, step: 'mud', lamps: k.lamps, dust: '#4a3a2a', creep: 1.2, smoke: .6, dull: 1, tufts: 0, water: [.47, 19], terrain: { ...FIR, c1: '#5a4f3a', c2: '#454030', base: TOP - .25, trees: 260 },
    sky: { top: '#747b80', low: '#c4beb2', glow: '#f2dcb8', clouds: .75, over: 1 }, fog: ['#b3ada2', 5, 64], light: { sky: '#cfd3d6', ground: '#6e5a45', hemi: 2.6, sun: '#ffe3bd', power: 2.6, dir: [-.55, .48, .62] }, look: { gain: [.99, .965, .915], lift: [.008, .008, .008], sat: .78, con: 1.05, ex: 1 } };
}

const build = { arena, maze, tower, night, trench, house }, done = {};
export const MAP_IDS = ['arena', 'maze', 'tower', 'night', 'trench'];
export const getMap = id => done[id] || (done[id] = build[id]());

// bovenaanzicht als canvas; dient als menuplaatje en als radarkaart
const shots = {}, WOOD = { osb: '#cf9f5f', pine: '#e8c48a', ply: '#d9b27a', mud: '#3a3833', asphalt: '#3c3d3f', paving: '#7d7a73', snow: '#9fb0bf', sand: '#c39a68', tiles: '#8d877c' };
export function topView(id, size = 256) {
  if (shots[id]) return shots[id];
  const m = getMap(id), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), s = size / (m.half * 2), o = m.half;
  for (const b of m.items.filter(b => !(b.h <= .25 && b.y > 4) && !(m.rooms && b.y > 2.5) && !b.door).sort((a, b) => (a.y + a.h) - (b.y + b.h))) {
    const t = b.y + b.h; g.fillStyle = b.earth ? b.h > 2.4 ? '#75674f' : b.h > 1.5 ? '#655842' : '#54483a' : WOOD[b.tex] || b.c;
    const x = (b.x - b.w / 2 + o) * s, y = (b.z - b.d / 2 + o) * s, w = b.w * s, h = b.d * s;
    if (b.rot) continue; if (t > .5 && b.solid) { g.save(); g.fillStyle = 'rgba(20,24,34,.28)'; g.fillRect(x + t * .7, y + t * .7, w, h); g.restore(); }
    g.fillRect(x, y, w, h);
    if (t > .8 && w > 5 && h > 5) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w, 1.5); g.fillRect(x, y, 1.5, h); }
  }
  return shots[id] = c;
}

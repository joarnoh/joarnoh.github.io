// Four shoot houses of OSB and timber on wet earth. Everything is made of straight blocks; half() bouwt een helft en spiegelt die 180 graden,
// zodat beide teams precies dezelfde routes en dekking hebben.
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

/* ============ 5. The house: missions. Rooms behind closed doors, a garden, evening sun ============ */
function house() {
  const k = new Kit(), W = 17, H = 30, WL = '#ece6da', TR = '#f3efe6', doors = [], rooms = [];
  k.deco(0, -.5, 0, W * 2 + 10, .5, H * 2 + 10, '#8a9a62', 'ground', { floor: true, fine: true }); k.floor(.5, 13.2, 1.8, 14.2, '#b9b3a6', 'paving', .02); k.floor(-11.6, 14, 4.6, 15.6, '#8d8d8c', 'asphalt', .015); k.floor(0, 25.6, W * 2, 8.8, '#8d8d8c', 'asphalt', .018); k.floor(.5, -17, 6.4, 5.6, '#c2bbad', 'paving', .02);
  // garden walls
  for (const [ax, q, a, b] of [['x', H + .1, -W, W], ['x', -H - .1, -W, W], ['z', W + .1, -H, H], ['z', -W - .1, -H, H]]) k.wall(ax, q, a, b, 2.5, { c: '#a8644c', tex: 'brick', t: .3, cap: '#b9b2a6' });
  // openings: door [middle, width] or window [middle, width, from, to]; what = door kind for the list of doors
  const trim = (ax, q, m, w, lo, hi, t) => { const at = (l, y, L, h, d, c = TR) => ax === 'x' ? k.deco(l, y, q, L, h, d, c, 'pine') : k.deco(q, y, l, d, h, L, c, 'pine'); for (const s of [-1, 1]) at(m + s * (w / 2 + .03), lo ? lo - .05 : 0, .08, hi - lo + (lo ? .12 : .06), t + .05); at(m, hi, w + .14, .08, t + .05); if (lo) at(m, lo - .06, w + .22, .06, t + .16); };
  const wall = (ax, q, a, b, t, ds = [], ws = [], out = 0) => {
    const op = [...ds.map(([m, w = 1.1, hi = 2.16]) => [m, w, 0, hi]), ...ws.map(([m, w = 1.6, lo = 1, hi = 2.15]) => [m, w, lo, hi])]; k.wall(ax, q, a, b, 2.72, { c: out ? '#d8cbb2' : WL, tex: out ? 'stucco' : 'plaster', t, op });
    if (out) k.wall(ax, q - out * (t / 2 + .008), a + .1, b - .1, 2.72, { c: WL, tex: 'plaster', t: .016, op, solid: false }); for (const [m, w, lo, hi] of op) trim(ax, q, m, w, lo, hi, t);
    for (const s of out ? [-out] : [-1, 1]) k.wall(ax, q + s * (t / 2 + .022), a + .1, b - .1, .11, { c: TR, tex: 'pine', t: .02, op: op.filter(o => !o[2]), solid: false });
    for (const [m, w = 1.1, hi, no] of ds) if (!no) doors.push({ ax, x: ax === 'x' ? m : q, z: ax === 'x' ? q : m, w, ext: !!out });
  };
  const T = .24, I = .14;
  // a hall from the front door to the back door, with a door halfway; every room has its own door on it
  wall('x', 5.88, -8, 8, T, [[.5]], [[-5.6, 2], [-3, 1.2], [4.6, 2]], 1); wall('x', -13.88, -8, 8, T, [[.5]], [[-4.6, 2], [2.4, 1.2]], -1);
  wall('z', -7.88, -13.76, 5.76, T, [[-2.5]], [[4.6, 1.4], [-5.4, 1.4], [-11, 1.6]], -1); wall('z', 7.88, -13.76, 5.76, T, [[-9.5]], [[3.5, 1.8], [-5.6, 1.6], [-12, 1.2]], 1);
  wall('z', -1.2, -13.76, 5.76, I, [[2.5], [-6.5], [-9.5]]); wall('z', 1.2, -13.76, 5.76, I, [[4.5], [-.5], [-4.5], [-11.5]]); wall('x', -2.4, -1.13, 1.13, I, [[.5]]);
  wall('x', -1, -7.76, -1.27, I, [[-4.5, 1.6, 2.2, 1]]); wall('x', -8, -7.76, -1.27, I); wall('x', 1, 1.27, 7.76, I); wall('x', -3, 1.27, 7.76, I, [[5.5]]); wall('z', 4.4, -2.93, .93, I); wall('x', -8, 1.27, 7.76, I);
  const room = (n, x0, x1, z0, z1, dx, dz, lamp = 'pendant') => { rooms.push({ n, x0, x1, z0, z1, dx, dz }); const x = (x0 + x1) / 2, z = (z0 + z1) / 2; k.prop(lamp, x, lamp === 'tube' ? 2.64 : 2.18, z, {}); k.light(x, 2.12, z, '#ffd9a6', 1.7, 8.5, 0, DOWN); };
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
  // outside: the van you came with, cover on the way to the house, garden
  k.car(-4.6, 24.6, '#1f2933', 1, 'van'); k.car(-11.6, 15.4, '#7c8a92', 2); k.car(11, 26.6, '#a6a19a', 1); k.barrier(5.4, 21.6, 'x', 2.4); k.barrier(1.6, 22.4, 'x', 2.4);
  for (const [x, z, r] of [[4.2, 11.4, 0], [9.2, 11.4, 0], [-3.6, 11.4, 0], [12.4, 3, 1], [12.4, -2, 1], [-13.4, -6, 1]]) k.put('hedge', x, 0, z, 2.4, 1.05, .8, r, { snd: 'mud' }); for (const [x, z] of [[-3.4, 8.8], [4.6, 8.6]]) k.put('planter', x, 0, z, 1.5, .64, 1.5, 0, { c: '#a49b8c', snd: 'concrete' });
  k.put('bench', 4.6, 0, -19.4, 1.7, .9, .6, 0, { snd: 'wood' }); k.put('dumpster', -12.6, 0, -13, 1.9, 1.3, 1.4, 1, { c: '#3f5a46' }); k.crate(9.8, 0, -16, 1.2); k.crate(-6, 0, -18.4, 1.2); k.put('spool', 12.6, 0, -11, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('bin', -9.2, 0, 7, .55, .95, .55, 0); k.put('hydrant', 14.4, 0, 21, .3, .75, .3, 0); k.lamp(-14.6, 21.4, Math.PI / 2, { i: 2 }); k.lamp(14.8, 12, -Math.PI / 2 + Math.PI, { i: 2 });
  for (const [x, z] of [[-13.6, -20], [12.8, -22.4], [13.8, 7.6], [-14.6, 3]]) k.tree(x, z, '#c9d3a0', 1.25); for (const [x, z, r] of [[1.45, 6.14, 0], [1.45, -14.14, Math.PI], [-8.14, -1.55, -Math.PI / 2], [8.14, -8.35, Math.PI / 2]]) { k.prop('bulkhead', x, 2.3, z, { ry: r + Math.PI }); k.light(x + Math.sin(r) * .5, 2.25, z + Math.cos(r) * .5, '#ffd9a0', 1.3, 6); }
  return { id: 'house', name: 'Maple Street 17', desc: 'Ten rooms behind closed doors', half: H, wide: W, doors, rooms, hidden: true, items: k.items, props: k.props, guns: k.guns, zoneA: [0, 24.5], zoneR: [9, 3.4], lobby: { x: 2.6, z: 14.6, yaw: .25 }, ambient: 'wind', weather: null, wet: .25, wind: .35, step: 'mud', lamps: k.lamps, dust: '#6a5c42', creep: .25, smoke: .75, tufts: 260, water: [0, 1], terrain: { ...FIR, c1: '#6b7048', c2: '#4e5838' },
    sky: { top: '#5f7a9c', low: '#efc79c', glow: '#ffbd78', clouds: .55 }, fog: ['#d9c3a6', 40, 230], light: { sky: '#c2cfe2', ground: '#7d7050', hemi: 2.3, sun: '#ffc790', power: 4.2, dir: [.62, .42, .66] }, look: { gain: [1.01, .985, .94], lift: [.006, .006, .007], sat: .95, con: 1.02, ex: 1.02 } };
}

/* ============ 6. No Man's Land: two lines of trenches in shelled farmland, deep mud, artillery ============ */
function trench() {
  const k = new Kit(); k.sack = ['#80705a', '#6f614c', '#8a7a62', '#665943']; const W = 17, H = 48, TOP = 1.9, nx = W * 2, nz = H * 2, E = new Float32Array(nx * nz).fill(TOP); let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, at = (x, z) => x < -W || x >= W || z < -H || z >= H ? TOP : E[Math.floor(z + H) * nx + Math.floor(x + W)];
  const put = (x, z, h) => { if (x >= -W && x < W && z >= -H && z < H) E[Math.floor(z + H) * nx + Math.floor(x + W)] = h; };
  // everything is dug twice: once for each side, turned half a turn
  const dig = (x0, x1, z0, z1, h = 0) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { put(x + .5, z + .5, h); put(-x - .5, -z - .5, h); } };
  const walks = []; const run = (x0, x1, z0, z1) => { dig(x0, x1, z0, z1); walks.push([x0, x1, z0, z1]); };
  const crater = (x, z, R, deep = 3) => { for (const s of [1, -1]) for (let j = -R - 1; j <= R + 1; j++) for (let i = -R - 1; i <= R + 1; i++) { const cx = s * (x + .5) + i, cz = s * (z + .5) + j, d = Math.hypot(i, j), n = Math.min(deep, Math.floor(R + .5 - d)); if (n > 0 && at(cx, cz) > 1) put(cx, cz, Math.min(at(cx, cz), TOP - .38 * n)); } };
  // craters first, so that trenches cut through them
  crater(-7, 5, 3); crater(6, 6, 4, 4); crater(-12, 13, 2, 2); crater(12, 14, 2, 2); crater(-2, 12, 2, 2); crater(6, 23, 2, 2); crater(-13, 22, 2, 2); crater(-6, 28, 3); crater(14, 31, 2, 2); crater(-10, 38, 2, 2); crater(6, 39, 2, 2); crater(8, 1, 2, 2); crater(3, 10, 1, 1); crater(-4, 6, 1, 1);
  // the rear, then the supply trenches, the second line, the ways forward and the front line with its bays
  dig(-16, 16, 41, 47); run(-13, -11, 36, 41); run(-1, 1, 36, 41); run(11, 13, 36, 41);
  run(-15, -5, 34, 36); run(-7, -5, 31, 34); run(-5, 3, 31, 33); run(1, 3, 33, 36); run(3, 14, 34, 36); run(-1, 1, 33, 36);
  run(-14, -12, 27, 34); run(-14, -9, 25, 27); run(-11, -9, 20, 25); run(-3, -1, 26, 31); run(-3, 2, 24, 26); run(0, 2, 20, 24); run(11, 13, 28, 34); run(8, 13, 26, 28); run(8, 10, 20, 26);
  run(-16, -7, 18, 20); run(-9, -7, 15, 18); run(-7, -2, 15, 17); run(-4, -2, 17, 20); run(-2, 5, 18, 20); run(3, 5, 15, 18); run(5, 10, 15, 17); run(8, 10, 17, 20); run(10, 16, 18, 20);
  // saps through no man's land; they meet in the big shell hole in the middle
  run(-16, -14, 9, 18); run(-14, -11, 9, 11); run(-13, -11, 0, 9); run(14, 16, 10, 18); run(11, 14, 10, 12); run(11, 13, 0, 10); run(3, 11, -1, 1); run(0, 2, 9, 18); run(-2, 0, 9, 11); run(-2, 0, 3, 9); dig(-3, 3, 0, 3);
  // dugouts
  dig(4, 9, 29, 33); dig(3, 4, 31, 33); dig(8, 9, 28, 29); dig(-8, -3, 21, 24); dig(-9, -8, 22, 24); dig(-3, -2, 23, 25);
  // ways up: slots with steps
  const ups = [[-6, 12, -1], [6, 12, -1], [-15, 20, 1], [13, 20, 1], [-4, 36, 1], [8, 36, 1], [-10, 11, 0]].filter(u => u[2]); for (const [x, z] of ups) dig(x, x + 2, z, z + 3);
  k.deco(0, -.5, 0, H * 2 + 10, .5, H * 2 + 10, '#d9cbb8', 'mud', { floor: true, fine: true });
  // blocks for walking and shooting: neighbouring cells of one height become one block
  const used = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const h = E[j * nx + i]; if (used[j * nx + i] || h < .05) continue; let a = i; while (a + 1 < nx && !used[j * nx + a + 1] && Math.abs(E[j * nx + a + 1] - h) < .01) a++; let b = j; grow: while (b + 1 < nz) { for (let q = i; q <= a; q++) if (used[(b + 1) * nx + q] || Math.abs(E[(b + 1) * nx + q] - h) > .01) break grow; b++; } for (let v = j; v <= b; v++) for (let q = i; q <= a; q++) used[v * nx + q] = 1; k.add((i + a + 1) / 2 - W, 0, (j + b + 1) / 2 - H, a - i + 1, h, b - j + 1, '#cdbda8', 'mud', { earth: true }); }
  // walls of the trenches: boards on posts, old roofing sheets, woven branches, or bare earth
  const P = ['#5f5344', '#4d4439', '#6b5e4c', '#463d34', '#57503f'], face = (ax, q, a, b, s) => { const X = ax === 'x', L = b - a, m = (a + b) / 2, o = q + s * .05, box = (l, y, w, h, d, off, c, t) => X ? k.deco(l, y, o + s * off, w, h, d, c, t) : k.deco(o + s * off, y, l, d, h, w, c, t), kind = r();
    if (kind < .56) { let y = .02; while (y < 1.62) { const h = .20 + r() * .07; box(m + (r() - .5) * .04, y, L - r() * .10, h, .035, (r() - .5) * .02, P[r() * 5 | 0], 'pine'); y += h + .012 + r() * .03; } } else if (kind < .74) { for (let x = a; x < b - .1; x += 1) box(Math.min(x + .5, b - .5), .02 + r() * .06, 1.06, 1.62 + r() * .14, .02, (r() - .5) * .02, ['#7d5f4a', '#6b5a4e', '#8a6248'][r() * 3 | 0], 'ribs'); } else if (kind < .9) { for (let y = .03; y < 1.6; y += .095) box(m, y, L, .072, .045, (Math.round(y * 10.5) % 2 ? .012 : -.012), P[(y * 31 | 0) % 5], 'pine'); }
    if (kind < .9) { const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) box(Math.max(a + .06, Math.min(b - .06, a + L * i / n)), 0, .11, 1.86 + r() * .22, .10, .06, P[r() * 5 | 0], 'pine'); } };
  const wallOf = (lo, hi) => lo < .05 && hi > 1.4; for (let j = 0; j <= nz; j++) for (const s of [1, -1]) { let a = null; for (let i = 0; i <= nx; i++) { const u = i < nx ? at(i - W + .5, j - H - .5) : 9, v = i < nx ? at(i - W + .5, j - H + .5) : 9, ok = i < nx && (s > 0 ? wallOf(v, u) : wallOf(u, v)); if (ok && a === null) a = i; if (a !== null && (!ok || i - a >= 6)) { face('x', j - H, a - W, i - W, s); a = ok ? i : null; } } }
  for (let i = 0; i <= nx; i++) for (const s of [1, -1]) { let a = null; for (let j = 0; j <= nz; j++) { const u = j < nz ? at(i - W - .5, j - H + .5) : 9, v = j < nz ? at(i - W + .5, j - H + .5) : 9, ok = j < nz && (s > 0 ? wallOf(v, u) : wallOf(u, v)); if (ok && a === null) a = j; if (a !== null && (!ok || j - a >= 6)) { face('z', i - W, a - H, j - H, s); a = ok ? j : null; } } }
  // steps up, fire steps, duckboards and pallets
  const DW = '#8a7355'; for (const s of [1, -1]) { k.s = s; for (const [x, z, d] of ups) { k.stairs(x + 1, d < 0 ? z + 3 : z, 0, d, 1.9, TOP, DW, 'plank', .6); }
    for (const [x0, x1, z] of [[-14, -9, 18], [-7, -4, 15], [-2, 0, 18], [2, 3, 18], [5, 8, 15], [10, 14, 18]]) { k.add((x0 + x1) / 2, 0, z + .42, x1 - x0, .5, .72, DW, 'plank'); for (let x = x0 + .2; x < x1; x += 1.2) k.deco(x, 0, z + .8, .1, .5, .06, '#5d4c39', 'pine'); }
    // sandbags on the edge, with gaps to shoot through
    for (const [x, z, a, L, n] of [[-13, 17.5, 'x', 2, 3], [-10.2, 17.5, 'x', 1.6, 2], [-5.9, 14.5, 'x', 1.6, 3], [-3.2, 14.5, 'x', 1.4, 2], [-1.4, 17.5, 'x', 1.4, 3], [3, 17.4, 'x', 1, 2], [5.6, 14.5, 'x', 1.4, 3], [8.6, 14.5, 'x', 2, 2], [11, 17.5, 'x', 1.6, 3], [13.6, 17.5, 'x', 1.6, 2], [-2.6, 7, 'z', 2.4, 2], [2.6, 12, 'z', 2.4, 2], [-10.4, 5, 'z', 2.4, 3], [10.4, 5.6, 'z', 2.4, 2], [-3.4, 1.6, 'z', 2, 2]]) if (at(s * x, s * z) > 1.8) k.bags(x, z, a, L, n, TOP); k.bags(-9.6, 41.5, 'z', 1.6, 6); k.bags(9.6, 41.6, 'z', 1.8, 6); k.bags(-1.9, 43.6, 'x', 3, 6); k.bags(4.6, 44.6, 'x', 3, 5);
    // dugouts: beams, a roof of earth, bags on top
    for (const [x0, x1, z0, z1] of [[4, 9, 29, 33], [-8, -3, 21, 24]]) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; for (let x = x0 + .1; x <= x1; x += .62) k.deco(x, 2.0, cz, .2, .2, d + .8, '#5d4c39', 'pine'); k.add(cx, 2.2, cz, w + 1.6, .55, d + 1.4, '#c4b39c', 'mud'); for (const q of [-1, 1]) { k.bags(cx, cz + q * (d / 2 + .3), 'x', w + .6, 2, 2.72); k.bags(cx + q * (w / 2 + .4), cz, 'z', d - .4, 2, 2.72); for (let x = x0 + .5; x < x1; x++) { const z = q < 0 ? z0 - .3 : z1 + .3; if (at(s * x, s * z) > 1.8) k.bags(x, z, 'x', 1, 2, TOP); } for (let z = z0 + .5; z < z1; z++) { const x = q < 0 ? x0 - .3 : x1 + .3; if (at(s * x, s * z) > 1.8) k.bags(x, z, 'z', 1, 2, TOP); } } for (const x of [x0 + .16, x1 - .16]) for (const z of [z0 + .16, z1 - .16]) k.deco(x, 0, z, .18, 2.05, .18, '#54463a', 'pine'); k.prop('lantern', cx, 1.72, cz, {}); k.light(cx, 1.7, cz, '#ffb765', 1.5, 6.5, .25); }
    k.put('bed', 8.5, 0, 31.6, .85, 1.9, 1.95, 0, { snd: 'wood' }); k.put('table', 6, 0, 29.55, 1.6, .74, .85, 0, { snd: 'wood' }); k.put('milcrate', 4.6, 0, 29.6, 1, .98, 1, 0, { s: .8, c: '#6d7350', snd: 'wood' }); k.put('shells', -7.4, 0, 21.5, .95, .3, .8, 0); k.put('milcrate', -4, 0, 21.6, 1, .98, 1, 0, { c: '#5f6648', snd: 'wood' }); k.put('desk', -5.6, 0, 21.5, 1.7, .76, .75, 2, { snd: 'wood' });
    for (const [x0, x1, z0, z1] of walks) { const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0; for (let l = 1; l < L; l += 2.02) { const u = r(), x = X ? x0 + l : (x0 + x1) / 2, z = X ? (z0 + z1) / 2 : z0 + l, j = (r() - .5) * .16; if (u < .62) k.prop('duck', x + (X ? 0 : j), .02 + r() * .015, z + (X ? j : 0), { ry: (X ? Math.PI / 2 : 0) + j * .5, rz: (r() - .5) * .05 }); else if (u < .76) k.prop('pallet', x, .012, z, { ry: r() * .5 + (X ? 1.57 : 0), c: '#b39a78' }); } }
    // pallets here and there: lying, stacked, leaning against the wall
    for (const [x, z, n, a] of [[-14.2, 43.4, 4, .1], [13.6, 45, 5, .3], [-6, 45.6, 3, 1.4], [2.2, 1.6, 1, .6], [-15.1, 19, 1, .2], [4.2, 16, 1, 1.5]]) { for (let i = 0; i < n; i++) k.prop('pallet', x + (r() - .5) * .08, i * .13, z, { ry: a + (r() - .5) * .14 }); if (n > 2) k.hide(x, 0, z, 1.15, n * .13, 1.15, '#a98556', { snd: 'wood' }); } for (const [x, z, a] of [[-4.6, 31.18, 0], [12.4, 34.2, 0], [-11.2, 26.8, Math.PI], [9.2, 27.8, Math.PI]]) k.prop('pallet', x, .5, z, { ry: a, rx: 1.35 });
    // the rear: stores, tent, barrels, light
    k.crate(-14.6, 0, 45.4, 1.3); k.crate(-13.2, 0, 45.8, 1.1); k.put('milcrate', 7.4, 0, 46, 1, .98, 1, 0, { c: '#6d7350', snd: 'wood' }); k.put('milcrate', 8.6, 0, 46.1, 1, .98, 1, 0, { c: '#5f6648', snd: 'wood' }); k.put('milcrate', 8, .98, 46, 1, .98, 1, 0, { c: '#747a58', snd: 'wood' }); k.put('shells', 6, 0, 46.2, .95, .3, .8, 0); k.put('shells', 4.8, 0, 46.2, .95, .3, .8, 0); k.barrel(14.8, 42.4, '#4d5a44'); k.barrel(15.3, 43.1, '#6b4a34'); k.barrel(-15.2, 42.2, '#4d5a44'); k.put('lumber', 11.4, 0, 45.6, 1.1, .55, 3, 1, { snd: 'wood' }); k.prop('bucket', -3.6, 0, 45.8, { c: '#6b7078' });
    for (const [x, z, c] of [[-12, 41.6, 1], [0, 41.6, 1], [12, 41.6, 1]]) { k.prop('lantern', x + 1.2, 1.5, z - .5, {}); k.light(x + 1.2, 1.5, z - .2, '#ffb765', 1.1, 5.5, .2); } for (const [x, z] of [[-9.8, 19.7], [4.8, 15.4], [-1.8, 24.3], [9.8, 26.3], [-5.3, 33.6], [-12.9, 9.3], [12.9, 10.3]]) { k.prop('lantern', x, 1.35, z, {}); k.light(x, 1.35, z, '#ffb765', 1.0, 5, .3); }
    // no man's land and the ground between the lines: shattered trunks, living firs at the sides, wire, rubble of a farm
    const clear = (x, z, q = 1) => { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (at(s * x + i, s * z + j) < 1.8) return false; return true; }, spots = [];
    const tree = (t, x, z, size, col) => { if (!clear(x, z, t === 'fir' ? 2 : 1) || spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.8)) return; spots.push([x, z]); k.hide(x, TOP, z, .42, 3, .42, '#4a4038', { snd: 'wood' }); k.prop(t, x, TOP - .1, z, { s: size, sy: .8 + r() * .5, ry: r() * 6, rz: (r() - .5) * .12, c: col }); };
    for (let i = 0; i < 90; i++) { const x = (r() * 2 - 1) * (W - .8), z = 3 + r() * 11; if (r() < .30) tree('snag', x, z, .75 + r() * .5); } for (let i = 0; i < 420; i++) { const x = (r() * 2 - 1) * (W - .8), z = 20 + r() * 21, e = Math.abs(x) > 14; if (r() < (e ? .9 : .4)) r() < .4 ? tree('snag', x, z, .8 + r() * .5) : tree('fir', x, z, .62 + r() * .5, ['#ffffff', '#dfe6e0', '#c9d4cc'][r() * 3 | 0]); }
    for (const [x, z, a, n] of [[-9.6, 12.6, 0, 1], [-5.2, 10.4, .1, 2], [5.4, 11.2, -.08, 2], [9.4, 9.0, .1, 1], [-8.4, 1.4, 0, 1], [6.6, 2.2, .12, 1], [-15, 6, 1.5, 1], [15.2, 5, 1.6, 2], [-5, 21.3, 0, 0], [5.6, 19, .05, 1], [-15.4, 30, 1.5, 2], [15.6, 25, 1.6, 2]]) for (let i = 0; i < n; i++) { const X = x + Math.cos(a) * 2.4 * i, Z = z - Math.sin(a) * 2.4 * i; if (!clear(X, Z, 0)) continue; const v = Math.abs(Math.sin(a)) > .7; k.prop('barb', X, TOP - .04, Z, { ry: a }); k.hide(X, TOP, Z, v ? .5 : 2.4, .95, v ? 2.4 : .5, '#6a5a4c', { snd: 'metal' }); }
    // corner of a farmhouse that is no longer there
    for (const [x, z, w, h, d] of [[-10, 7.2, 3, 2.3, .36], [-10.9, 7.2, 1.2, 3.1, .36], [-11.32 + 2.98, 6.4, .36, 1.2, 1.9]]) if (s > 0 || 1) k.add(x + 1.2, TOP - .1, z, w, h, d, '#a8644c', 'brick'); for (let i = 0; i < 40; i++) { const x = -8.8 + (r() - .5) * 4.6, z = 7 + (r() - .5) * 3.4; if (at(s * x, s * z) > 1.8) k.prop('rock', x, TOP, z, { ry: r() * 6, s: .06 + r() * .16, c: r() < .6 ? '#a8604a' : '#a39a8c' }); }
  } k.s = 1;
  // dead grass and stones on the land above
  for (let i = 0; i < 1500; i++) { const x = (r() * 2 - 1) * (W - .3), z = (r() * 2 - 1) * (H - .3); if (at(x, z) < 1.8 || r() < .45 * Math.max(0, 1 - Math.abs(z) / 20)) continue; r() < .8 ? k.prop('tuft', x, TOP - .02, z, { ry: r() * 6, s: .6 + r() * .9, sy: .6 + r() * .7, c: ['#c2b184', '#a3956a', '#cbb58a', '#8c8258'][i % 4] }) : k.prop('rock', x, TOP + .01, z, { ry: r() * 6, s: .04 + r() ** 3 * .2, c: '#9c8f7e' }); }
  for (let i = 0; i < 7; i++) k.line([-16.8, 2.9 + (i % 2) * .2, -44 + i * 14], [-16.8, 3 + (i % 3) * .1, -32 + i * 14], .5);
  return { id: 'trench', name: 'No Man\u2019s Land', desc: 'Two trench lines in deep mud, with shells coming down', half: H, wide: W, items: k.items, props: k.props, guns: k.guns, earth: { E, nx, nz, top: TOP, c: '#cdbda8' }, artillery: 1, mist: 1, zoneA: [0, H - 3.6], zoneR: [14, 2.6], lobby: { x: -1, z: 43.2, yaw: .5 }, ambient: 'wind', weather: null, wet: .8, wind: .5, step: 'mud', lamps: k.lamps, dust: '#4a3a2a', creep: 1.1, smoke: .6, dull: 1, tufts: 0, water: [.60, 19], terrain: { ...FIR, c1: '#5a4f3a', c2: '#454030', base: 1.8, trees: 240 },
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
    const t = b.y + b.h; g.fillStyle = b.earth ? b.h > 1.8 ? '#75674f' : '#5f523f' : WOOD[b.tex] || b.c;
    const x = (b.x - b.w / 2 + o) * s, y = (b.z - b.d / 2 + o) * s, w = b.w * s, h = b.d * s;
    if (b.rot) continue; if (t > .5 && b.solid) { g.save(); g.fillStyle = 'rgba(20,24,34,.28)'; g.fillRect(x + t * .7, y + t * .7, w, h); g.restore(); }
    g.fillRect(x, y, w, h);
    if (t > .8 && w > 5 && h > 5) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w, 1.5); g.fillRect(x, y, 1.5, h); }
  }
  return shots[id] = c;
}

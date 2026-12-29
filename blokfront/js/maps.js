// Four shoot houses of OSB and timber on wet earth. Everything is made of straight blocks; half() bouwt een helft en spiegelt die 180 graden,
// zodat beide teams precies dezelfde routes en dekking hebben.
class Kit {
  constructor() { this.items = []; this.props = []; this.lamps = []; this.s = 1; }
  // lamp that lights up its surroundings; f = how much of it flickers
  light(x, y, z, c = '#ffd9a0', i = 1.4, r = 7, f = 0) { this.lamps.push([x * this.s, y, z * this.s, c, i, r, f]); return this; }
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
  frame(ax, k, a, b, h, { y = 0, op = [], open = 0, c = '#f0d9b8', band, brace } = {}) {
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
    if (brace) for (const l of brace) { const L = 2.35, s = open || 1; at(l, .98 - L / 2 + .0, s * .82, .045, L, .09, P, 'pine', { solid: false, rot: [X ? 'x' : 'z', (X ? -1 : 1) * s * .62 * 1] }); at(l, 0, s * 1.5, .3, .05, .5, P, 'pine', no); }
    return this;
  }
  bags(x, z, along, L, rows, y = 0) { // gestapelde zandzakken
    const X = along === 'x', C = ['#a8977a', '#9c8b6c', '#b3a283', '#948465']; this.add(x, y, z, X ? L : .42, rows * .148 + .02, X ? .42 : L, '#a8977a', 'plain', { hidden: true, snd: 'sand' });
    for (let r = 0; r < rows; r++) { const n = Math.round(L / .5), cross = r % 3 === 2; for (let i = 0; i < n + (r % 2 ? 0 : 0); i++) { const l = (i + .5 + (r % 2 ? .25 : -.05)) / n * L - L / 2, h = Math.abs(Math.sin(i * 12.9 + r * 78.2 + x * 3 + z)) * 43758.5 % 1; if (l > L / 2 - .1) continue; for (const o of cross ? [0] : [-.1, .1]) this.prop('bag', x + (X ? l : o), y + .078 + r * .148, z + (X ? o : l), { ry: (X ? 0 : Math.PI / 2) + (cross ? .1 : 0) + (h - .5) * .3, rz: (h - .5) * .1, s: 1 + h * .08, sx: cross ? .95 : 1, c: C[(i + r * 3) % 4] }); } }
    return this;
  }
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
  lamp(x, z, ry = 0, o = {}) { this.hide(x, 0, z, .24, 4.4, .24, '#33373d', { snd: 'metal' }); this.light(x - Math.sin(ry) * 1.25, 4.9, z - Math.cos(ry) * 1.25, o.c || '#ffcf8f', o.i || 2.2, o.r || 9, o.f); return this.prop('lampost', x, 0, z, { ry }); }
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
  // standing platform on posts, with railings of OSB; rail = { n: [[offset, width of the gap]] }, false = none
  deck(x, z, w, d, H, rail = {}, T = '#c8a878') {
    const W = '#f4e6cc'; this.hide(x, H - .45, z, w, .45, d, T, { snd: 'wood' }); this.deco(x, H - .05, z, w + .1, .05, d + .1, '#e6dccb', 'plank'); const n = Math.round(w / .6); for (let i = 0; i <= n; i++) this.deco(x - w / 2 + .05 + i / n * (w - .1), H - .25, z, .045, .2, d - .1, W, 'pine', { dim: .8 }); for (const s of [-1, 1]) this.deco(x, H - .45, z + s * (d / 2 - .2), w, .2, .14, W, 'pine');
    const px = Math.max(1, Math.round(w / 4)), pz = Math.max(1, Math.round(d / 4)); for (let i = 0; i <= px; i++) for (let j = 0; j <= pz; j++) if (i === 0 || i === px || j === 0 || j === pz) this.add(x - w / 2 + .15 + i / px * (w - .3), 0, z - d / 2 + .15 + j / pz * (d - .3), .16, H - .45, .16, W, 'pine');
    for (const [k, ax, q, a, b, m] of [['n', 'x', z - d / 2 + .1, x - w / 2, x + w / 2, x], ['s', 'x', z + d / 2 - .1, x - w / 2, x + w / 2, x], ['w', 'z', x - w / 2 + .1, z - d / 2 + .2, z + d / 2 - .2, z], ['e', 'z', x + w / 2 - .1, z - d / 2 + .2, z + d / 2 - .2, z]]) if (rail[k] !== false) this.frame(ax, q, a, b, 1, { y: H, band: 0, op: (rail[k] || []).map(([o, ww]) => [m + o, ww, 0, 9]) }); return this;
  }
  low(ax, q, a, b, h = 1.15, open = 1) { return this.frame(ax, q, a, b, h, { open }); }
  boards(x, z, s = 0) { this.prop('pallet', x, 0, z, { ry: s }); return this.prop('pallet', x + .05, .125, z + .04, { ry: s + .12 }); } // loose pallets as stepping stones in the mud
}
const WP = '#f4e6cc', TEAMC = a => a ? '#4f7fc9' : '#cf5a42';
// bare earth, tall boundary of studs and plywood, masts outside
function yard(k, H) {
  k.deco(0, -.5, 0, H * 2 + 10, .5, H * 2 + 10, '#ffffff', 'mud', { floor: true, fine: true });
  k.half(a => {
    k.frame('x', H + .15, -H - .2, H + .2, 4.6, { open: -1, c: '#e9d6bc' }); k.frame('z', H + .15, -H - .2, H + .2, 4.6, { open: -1, c: '#e9d6bc' }); const n = Math.round(H / 7); for (let i = -n; i <= n; i++) { const v = i / n * (H - 5), e = H - .8; k.deco(v, .02, e, .09, .045, 1.8, WP, 'pine'); k.deco(v, 1.25, e + .1, .045, 3.05, .09, WP, 'pine', { rot: ['x', .56] }); k.deco(e, .02, v, 1.8, .045, .09, WP, 'pine'); k.deco(e + .1, 1.25, v, .09, 3.05, .045, WP, 'pine', { rot: ['z', -.56] }); }
    k.prop('mast', -H - 2.4, 0, H * .5, { ry: -Math.PI / 2, ly: 6 }); k.prop('mast', H + 2.4, 0, H * .7, { ry: Math.PI / 2, ly: 6 });
  });
}
// where a team starts: a wall with doorways, sandbags and the store of the building site
function camp(k, a, H, doors) {
  const T = TEAMC(a), o = H - 28, W = 17.7 + o; k.frame('x', W, -H, H, 3.4, { band: T, op: doors || [[-H * .64, 4, 0, 2.7], [0, 5, 0, 2.7], [H * .6, 3.6, 0, 2.7], [-H * .3, 1.8, 1.1, 2.1], [H * .3, 1.8, 1.1, 2.1]] });
  k.mark(a ? 'A1' : 'B1', -4.6, 1.7, W - .14, Math.PI, 1.1); k.mark(a ? 'A2' : 'B2', H * .45, 1.7, W - .14, Math.PI, 1.1); k.mark(a ? 'A1' : 'B1', 4.6, 1.7, W + .14, 0, 1.1); k.bags(-9, 23 + o, 'x', 4.5, 7); k.bags(9, 23 + o, 'x', 4.5, 7); k.frame('z', 0, 23.6 + o, 27.4 + o, 2.5, { open: 1, brace: [24.6 + o] });
  k.crate(H - 5, 0, 24 + o, 1.4); k.crate(H - 3.4, 0, 24.3 + o, 1.3); k.crate(H - 4.3, 1.4, 24.1 + o, 1.1); k.crate(-H + 4, 0, 21 + o, 1.3); k.tyres(-H + 5.6, 20.6 + o, 4); k.tyres(-H + 1.4, 26.4 + o, 3);
  k.put('osbstack', -17.6, 0, 26.2 + o, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('spool', -14.4, 0, 25.2 + o, .8, 1.1, 1.1, 1, { snd: 'wood' }); k.put('generator', 17.4, 0, 26.1 + o, 1.75, 1.05, .95, 0, { c: a ? '#7d8a5a' : '#9a7a3a' }); k.put('toilet', -H + 1.3, 0, 23 + o, 1.12, 2.3, 1.12, 1, { c: a ? '#4a6f8a' : '#7f4a3c', snd: 'metal' }); k.put('lumber', H - 2.1, 0, 20.6 + o, 1.1, .55, 3, 0, { snd: 'wood' });
  k.put('pallet', 13.4, 0, 25.2 + o, 0, 0, 0, 0, { ry: .3 }); k.put('pallet', 13.45, .125, 25.25 + o, 0, 0, 0, 0, { ry: .22 }); k.put('pallet', 13.4, .25, 25.2 + o, 1.2, .1, 1.1, 0, { snd: 'wood' }); k.prop('bucket', -3.9, 0, W - 1.1, { c: '#d8d4c8' }); k.prop('cone', 2.9, 0, 19.4 + o, {}); k.prop('cone', -2.7, 0, W - 1.3, {}); k.boards(1.4, 21.4 + o, .2); k.boards(-1.6, W + .4, 1.4);
  k.prop('bulkhead', -3.4, 2.75, W - .15, { ry: 0 }); k.light(-3.4, 2.7, W - .6, '#ffd9a0', 1.3, 6.5); k.prop('bulkhead', 3.4, 2.75, W + .15, { ry: Math.PI }); k.light(3.4, 2.7, W + .6, '#ffd9a0', 1.3, 6.5); k.sign('RANGE IS HOT', H * .82, 2.7, W - .12, 'n', 1); k.sign('SAFETY FIRST', -H * .42, 2.65, W + .12, 's', .9);
  for (const [x, s] of [[-7, 'n'], [H * .74, 'n'], [-H * .8, 's'], [10, 's']]) k.pic('decal', 'leak', x, 2.7, W + (s === 'n' ? -.12 : .12), s, 1.5); k.pic('decal', 'tyre', 6, 0, 22 + o, 'g', 4, { sy: 1.4 });
}
const lampAt = (k, x, z, r, f = 0, i = 1.7, R = 8) => { k.prop('worklight', x, 0, z, { ry: r }); k.light(x - Math.sin(r) * .7, 1.85, z - Math.cos(r) * .7, '#ffe9c4', i, R, f); };
const FIR = { c1: '#4d4a38', c2: '#3c4030', tex: 'ground', trees: 130, rise: .07, kind: 'fir' };

/* ============ 1. Timber Yard: raised deck in the middle, rooms all around it, rain ============ */
function arena() {
  const k = new Kit(), H = 38; yard(k, H);
  k.half(a => {
    const T = TEAMC(a); camp(k, a, H);
    for (const s of [1, -1]) { k.add(4.8 * s, 0, 4.8, 1.1, 2.7, 1.1, '#efe2cd', 'osb'); for (const i of [-1, 1]) for (const j of [-1, 1]) k.deco(4.8 * s + i * .54, 0, 4.8 + j * .54, .1, 2.7, .1, WP, 'pine'); }
    k.stairs(10.9, 3.4, -1, 0, 3, 3.15, '#e8d8bf', 'osb', .6, 'plank'); k.frame('x', 5.35, -5.5, 5.5, 1, { y: 3.15, band: 0 }); k.frame('z', 5.35, -5.25, 1.8, 1, { y: 3.15 }); k.deco(0, 2.62, 5.5, 11.1, .53, .05, T, 'ply'); k.crate(-2.2, 3.15, 1.6, 1.3);
    // rooms round the middle
    k.room(-15, 12, 9, 8, { doors: { e: [[-1.5, 2.2]], s: [[1.5, 2.2]], w: [[2, 2.2]] }, win: { n: [[-2], [2]], e: [[2]] }, roof: true, lamp: .8, mark: '2' });
    k.room(14.5, 14.5, 8, 9, { doors: { w: [[2, 2.2]], n: [[-1.5, 2.2]], e: [[-1, 2.2]] }, win: { w: [[-2]], n: [[2]], s: [[0]] }, roof: true, lamp: 0, mark: 'C' });
    k.room(-30, 19, 12, 9, { doors: { e: [[1, 2.4]], s: [[-2, 2.4]], n: [[3, 2.4]] }, win: { e: [[-2.4]], n: [[-2]] }, roof: true, lamp: 0, mark: '3' });
    k.room(28.5, 13, 9, 10, { doors: { w: [[-2, 2.2]], n: [[1, 2.2]], s: [[-1, 2.2]] }, win: { w: [[2]], e: [[0]] }, mark: '1' });
    // tower with stairs at the side
    k.add(-31.6, 0, 2.6, 6.8, 2.72, 6.4, '#eee0ca', 'osb'); k.add(-31.6, 2.72, 2.6, 7, .08, 6.6, '#e6dccb', 'plank'); for (let i = 0; i < 6; i++) { k.deco(-28.17, 0, -.55 + i * 1.26, .05, 2.72, .1, WP, 'pine'); k.deco(-34.8 + i * 1.28, 0, 5.83, .1, 2.72, .05, WP, 'pine'); k.deco(-34.8 + i * 1.28, 0, -.63, .1, 2.72, .05, WP, 'pine'); } k.mark('1', -28.12, 1.4, 4.0, Math.PI / 2, 1.3); k.stairs(-31.6, 10.6, 0, -1, 3, 2.8, '#e8d8bf', 'osb', .6, 'plank'); k.frame('z', -28.4, -.5, 3, 1, { y: 2.8, band: 0 }); k.frame('x', -.5, -35, -28.3, 1, { y: 2.8, op: [[-33, 1.5, 0, 9]] });
    // lanes: half walls, sandbags, crates
    k.low('z', 6.4, 9.6, 14.6, 1.15, -1); k.low('z', -5.4, 15, 21, 1.15, 1); k.frame('x', 20.5, -8, 5, 2.6, { open: 1, op: [[-1.5, 2.6, 0, 2.6]], brace: [-6, 3] }); k.bags(-22.6, 11.5, 'z', 4.5, 7); k.bags(21.4, 5.6, 'x', 4, 6); k.bags(24, 20.5, 'x', 3.5, 6); k.frame('z', -22.8, 18.6, 25, 2.6, { open: 1, op: [[21.6, 2.4, 0, 2.6]] }); k.frame('x', 22.6, 20.4, 28, 2.6, { open: -1, op: [[25, 1.6, 1.1, 2.05]] }); k.low('x', 7.2, -26, -20.5, 1.15, 1);
    k.crate(9.5, 0, -1.6, 1.3); k.tyres(8.4, -2.9, 5); k.crate(20.2, 0, 1.2, 1.4); k.crate(21.4, 0, 2.2, 1.2); k.crate(33.6, 0, 20.4, 1.4); k.crate(-18.5, 0, 3.4, 1.3); k.barrel(-8, 6.6, '#4c6f8f'); k.barrel(-8.8, 7.1, '#a8552f'); k.barrel(22.8, 9.2, '#6d7440'); k.barrel(-19, 24.8, '#8d8f8c'); k.barrel(35, 6.4, '#4c6f8f'); k.tyres(4, 25.6, 3); k.tyres(-25.6, 14.8, 4); k.tyres(35.4, 2.8, 4); k.put('spool', 10.6, 0, 23.4, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('lumber', 35.6, 0, 11, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('toolcart', -11.2, 0, 14.4, .5, .9, .78, 1); k.put('boxes', 31.8, 0, 16.6, 1.3, .85, .7, 0, { snd: 'wood' });
    for (const [x, z, r] of [[-17.4, 9.4, 2.6], [30.2, 9.6, -2.4], [2.6, 9.4, 3.4], [-26.4, 21.6, .8], [12.4, 17.6, 1.2]]) k.prop('target', x, 0, z, { ry: r }); k.boards(-9.4, 11.6, .4); k.boards(19.8, 11, 1.3); k.boards(-20.4, 15.4, .1); k.prop('ladder', 18.36, 0, 17.6, { ry: Math.PI / 2, rz: .1, sy: .78 }); k.prop('bucket', 20.2, 0, 14.6, { c: '#c9a53a' }); k.prop('bucket', -20.4, 0, 9.6, { c: '#b0432f' });
    lampAt(k, -8.4, 17.2, 2.5); lampAt(k, 20.6, 8.4, .7, .9); lampAt(k, -24, 2.4, 1.2); k.prop('cloth', 5.42, 3.1, 3.2, { ry: Math.PI / 2, sx: 3, sy: 2.4, c: a ? '#3f5f8a' : '#8a4334' }); k.line([-10.5, 3, 9], [-4.9, 3.4, 5.3], .5); k.line([10.5, 3, 11], [6, 3.4, 5.3], .4); k.line([18.5, 3, 17], [24, 3, 16], .4); k.pic('decal', 'tyre', -8, 0, 2.6, 'g', 4, { ry: 1.2 }); k.pic('decal', 'stripes', 0, 2.88, 5.53, 's', 2.4, { sy: .5 });
  });
  k.add(0, 0, 0, 3, 2.7, 3, '#efe2cd', 'osb'); for (const i of [-1, 1]) for (const j of [-1, 1]) k.deco(i * 1.49, 0, j * 1.49, .1, 2.7, .1, WP, 'pine');
  k.hide(0, 2.7, 0, 11, .45, 11, '#c8a878'); k.deco(0, 3.1, 0, 11.1, .05, 11.1, '#e6dccb', 'plank'); for (let i = 0; i <= 18; i++) k.deco(-5.45 + i * .6055, 2.9, 0, .045, .2, 10.9, WP, 'pine', { dim: .8 }); for (const z of [-4.8, 0, 4.8]) k.deco(0, 2.7, z, 11, .2, .14, WP, 'pine');
  return { id: 'arena', name: 'Timber Yard', desc: 'Raised deck, rooms all around, steady rain', half: H, items: k.items, props: k.props, zoneA: [0, H - 6], zoneR: [H - 3, 4.4], lobby: { x: -9, z: 23.6, yaw: -.6 }, ambient: 'rain', weather: 'rain', wind: .45, wcol: '#c3ccd4', step: 'mud', lamps: k.lamps, dust: '#4a3c2e', creep: .8, smoke: .62, dull: 1, tufts: 170, water: [.40, 11], terrain: FIR,
    sky: { top: '#6b7078', low: '#c9cacb', glow: '#fff0d8', clouds: .7, over: 1 }, fog: ['#b9bbbc', 36, 220], light: { sky: '#d5dae0', ground: '#6e5c49', hemi: 2.6, sun: '#ffeed8', power: 2.5, dir: [.62, .7, .42] }, look: { gain: [.95, .955, .95], lift: [.004, .008, .012], sat: .9, con: 1.015, ex: 1 } };
}

/* ============ 2. The Maze: room after room, close quarters, low sun after the rain ============ */
function maze() {
  const k = new Kit(), H = 36, C = 7.4; yard(k, H); let sd = 41; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; const lines = [];
  // grid of cells seven wide and six deep; what stands between two cells is drawn once and repeated for the other side
  const wall = (ax, q, a, b, e) => { const m = (a + b) / 2, t = r(), op = e.door ? [[m + e.o, e.w, 0, e.h > 2.8 ? 2.35 : 9]] : e.win ? [[m - 1.4, 1.5, 1.1, 2.05], [m + 1.4, 1.5, 1.1, 2.05]] : []; k.frame(ax, q, a, b, e.h, { op, open: e.open }); };
  k.half(a => {
    camp(k, a, H, [[-21.5, 3.4, 0, 2.7], [-7.4, 3, 0, 2.7], [7.4, 3, 0, 2.7], [21.5, 3.4, 0, 2.7], [0, 1.8, 1.1, 2.1]]); sd = 41;
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) {
      const x = i * C, z = (j + .5) * C, kind = () => { const t = r(); return { door: t < .66, win: t >= .66 && t < .84, o: (r() - .5) * 3.2 | 0, w: r() < .3 ? 2.8 : 2.2, h: r() < .3 ? 2.6 : 3, open: r() < .5 ? 1 : -1 }; };
      if (i < 3) { const e = kind(); if (r() > .13) wall('z', x + C / 2, z - C / 2 + .1, z + C / 2 - .1, e); } if (j < 2) { const e = kind(); if (r() > .13) wall('x', z + C / 2, x - C / 2, x + C / 2, e); }
      const t = r(), big = r(); if (t < .42 && !(i === 0 && j === 0)) { k.add(x, 3, z, C + .2, .05, C + .2, '#ead7b8', 'osb'); for (let n = 0; n <= 9; n++) k.deco(x - C / 2 + .1 + n / 9 * (C - .2), 2.81, z, .045, .19, C, WP, 'pine', { dim: .8 }); k.prop('pendant', x, 2.62, z, {}); k.light(x, 2.3, z, '#ffd9a4', 1.9, 8, big > .72 ? .9 : 0); }
      const px = x + (r() < .5 ? -2.3 : 2.3), pz = z + (r() < .5 ? -2.3 : 2.3); if (big < .22) k.crate(px, 0, pz, 1.3); else if (big < .4) k.tyres(px, pz, 4); else if (big < .55) k.bags(x, pz, 'x', 2.6, 6); else if (big < .68) k.barrel(px, pz, ['#4c6f8f', '#a8552f', '#6d7440'][n3(r)]); else if (big < .84) k.low('z', x, z - 1.7, z + 1.7, 1.15, 1); else k.put('table', px, 0, pz, 1.6, .78, .85, 0, { snd: 'wood' });
      if (r() < .4) k.prop('target', x - (px - x) * .9, 0, z - (pz - z) * .9, { ry: r() * 6 }); if (r() < .3) k.boards(x + 1, z + .4, r());
    }
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const z = (j + .5) * C, x = s * (C * 3.5); if (!(s > 0 && j === 1)) k.frame('z', x, z - C / 2 + (j ? .1 : 0), z + C / 2 - .1, 3, { open: -s, op: j === 1 ? [[z, 2.6, 0, 2.35]] : [[z, 1.6, 1.1, 2.05]] }); } k.frame('x', C * 3, -C * 3.5, C * 3.5, 3, { open: -1, op: [[-C * 2, 2.6, 0, 2.35], [0, 3, 0, 2.35], [C * 2, 2.6, 0, 2.35], [-C, 1.6, 1.1, 2.05], [C, 1.6, 1.1, 2.05]] });
    // outside lane
    k.crate(30.4, 0, 9, 1.4); k.crate(31.6, 0, 3, 1.3); k.bags(29.6, 15, 'x', 3.4, 6); k.bags(-30, 6, 'x', 3.4, 6); k.tyres(-31.6, 12.4, 4); k.barrel(-28, 17.4, '#8d8f8c'); k.put('spool', 28, 0, 20.4, .8, 1.1, 1.1, 1, { snd: 'wood' }); lampAt(k, 28.4, 6.2, .6); lampAt(k, -28, 19.6, 2.2); k.mark('2', C * 3.5 + .14, 1.7, 13, Math.PI / 2, 1.2); k.mark('3', -C * 3.5 - .14, 1.7, 9, -Math.PI / 2, 1.2);
  });
  return { id: 'maze', name: 'The Maze', desc: 'Room after room, close quarters, low sun', half: H, items: k.items, props: k.props, zoneA: [0, H - 6], zoneR: [H - 3, 4.2], lobby: { x: -8.6, z: 30.2, yaw: -.4 }, ambient: 'wind', weather: null, wet: .72, wind: .3, step: 'mud', lamps: k.lamps, dust: '#5a4632', creep: .8, smoke: .7, tufts: 120, water: [.41, 23], terrain: { ...FIR, c1: '#665c40', c2: '#4b4a32' },
    sky: { top: '#5f7fa8', low: '#f2cfa0', glow: '#ffc27a', clouds: .62 }, fog: ['#e2c6a0', 40, 230], light: { sky: '#c4d2e6', ground: '#8a6a48', hemi: 2.3, sun: '#ffc98a', power: 4.6, dir: [-.72, .40, .50] }, look: { gain: [1.02, .985, .93], lift: [.006, .005, .006], sat: .95, con: 1.02, ex: .98 } };
}
const n3 = r => r() * 3 | 0;

/* ============ 3. High Deck: two buildings with a floor on top, a bridge between them, morning fog ============ */
function tower() {
  const k = new Kit(), H = 38; yard(k, H);
  k.half(a => {
    const T = TEAMC(a); camp(k, a, H);
    // the building: three rooms below, an open floor with half walls above
    const X = -17, Z = 8, w = 18, d = 13; k.room(X, Z, w, d, { h: 3, doors: { e: [[-2.5, 2.4]], s: [[5, 2.4]], n: [[-5, 2.4]], w: [[2, 2.4]] }, win: { e: [[2.5]], s: [[-4], [0]], n: [[1], [5]] }, band: T, mark: a ? 'A2' : 'B2' }); k.frame('z', X + 1, Z - d / 2 + .1, Z + 1.5, 2.9, { op: [[Z - 3, 2.2, 0, 2.35]], open: 1 }); k.frame('x', Z + 1.5, X - w / 2 + .1, X + 1, 2.9, { op: [[X - 5, 2.2, 0, 2.35]], open: -1 });
    k.hide(X, 3, Z, w + .2, .2, d + .2, '#c8a878', { snd: 'wood' }); k.deco(X, 3.15, Z, w + .3, .05, d + .3, '#e6dccb', 'plank'); k.deco(X, 3.0, Z, w, .03, d, '#ead7b8', 'osb'); for (let i = 0; i <= 22; i++) k.deco(X - w / 2 + .1 + i / 22 * (w - .2), 2.81, Z, .045, .19, d - .2, WP, 'pine', { dim: .8 });
    for (const [x, z] of [[X - 4.5, Z - 2.5], [X + 5, Z], [X - 4.5, Z + 4]]) { k.prop('pendant', x, 2.62, z, {}); k.light(x, 2.3, z, '#ffd9a4', 1.9, 8, x > X ? 0 : z > Z ? .8 : 0); }
    // upper floor: railings, a small room, gaps for stairs and bridge
    k.frame('x', Z - d / 2 + .1, X - w / 2, X + w / 2, 1.05, { y: 3.2, op: [[X + 2, 1.8, 0, 9]] }); k.frame('x', Z + d / 2 - .1, X - w / 2, X + w / 2, 1.05, { y: 3.2, op: [[X - 6.5, 2.4, 0, 9]] }); k.frame('z', X - w / 2 + .1, Z - d / 2 + .2, Z + d / 2 - .2, 1.05, { y: 3.2 }); k.frame('z', X + w / 2 - .1, Z - d / 2 + .2, Z + d / 2 - .2, 1.05, { y: 3.2, op: [[Z - 4.5, 2.6, 0, 9]] });
    k.room(X + 4.2, Z + 2.6, 7, 6, { y: 3.2, h: 2.6, doors: { w: [[0, 2.2]], n: [[-1, 2.2]] }, win: { s: [[1.4, 1.4, .95, 1.9]], e: [[0, 1.6, .95, 1.9]] }, roof: true, lamp: 0 }); k.crate(X - 5, 3.2, Z - 2, 1.2); k.tyres(X - 2, Z - 5, 0); k.bags(X - 3, Z + 3.4, 'x', 3, 5, 3.2);
    k.stairs(X - 6.5, Z + d / 2 + 5.3, 0, -1, 2.4, 3.2, '#e8d8bf', 'osb', .58, 'plank'); k.put('table', X - 5, 0, Z - 3, 1.6, .78, .85, 0, { snd: 'wood' }); k.crate(X + 6, 0, Z + 4.4, 1.3); k.barrel(X - 7.6, Z + 5.2, '#4c6f8f'); k.prop('target', X + 3, 0, Z + 4.4, { ry: 1 }); k.prop('target', X - 1, 0, Z + 4, { ry: -1 });
    // yard side
    k.room(15, 14, 9, 8, { doors: { w: [[0, 2.4]], n: [[2, 2.4]] }, win: { n: [[-2]], e: [[0]], s: [[0]] }, roof: true, lamp: 0, mark: '3' }); k.room(29, 9, 9, 9, { doors: { w: [[-2, 2.4]], s: [[1, 2.4]], n: [[1, 2.4]] }, win: { w: [[2]] }, mark: '1' });
    k.low('x', 9.5, 3, 9, 1.15, 1); k.low('z', 22.6, 14, 20, 1.15, 1); k.frame('x', 21.5, 2, 12, 2.6, { open: 1, op: [[8, 2.4, 0, 2.6]], brace: [4] }); k.frame('z', -31, 14, 22, 2.6, { open: -1, op: [[18, 2.4, 0, 2.6]] }); k.bags(21.5, 4, 'z', 4, 7); k.bags(6, 17, 'x', 3.6, 6); k.bags(-31, 6, 'x', 3.6, 6); k.crate(9.6, 0, 5.8, 1.4); k.crate(10.9, 0, 5.4, 1.2); k.crate(-32, 0, 10.6, 1.4); k.crate(33.4, 0, 19, 1.4); k.tyres(-3.4, 14.4, 4); k.tyres(24.4, 22, 4); k.barrel(20, 9.8, '#a8552f'); k.barrel(20.8, 10.4, '#6d7440'); k.barrel(-29, 25, '#8d8f8c'); k.put('lumber', 35.6, 0, 3, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('osbstack', 4.6, 0, 24.6, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('spool', -24, 0, 22, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('boxes', 17.6, 0, 16.6, 1.3, .85, .7, 0, { snd: 'wood' });
    k.boards(2, 13, .3); k.boards(-4, 19.4, 1); k.boards(25, 13, .2); lampAt(k, 2.6, 7.2, 1.2); lampAt(k, 24, 5.2, .5, .9); lampAt(k, -28.6, 16.8, 2.4); k.line([X + w / 2, 5.8, Z + 3], [10.5, 3, 12], .8); k.line([X - 4, 4.3, Z + d / 2], [-10, 3.4, 27.7], .6); k.prop('cloth', X - 1, 3.1, Z + d / 2 + .12, { sx: 3.4, sy: 2.2, c: a ? '#3f5f8a' : '#8a4334' });
  });
  // bridge over the middle, with a covered place below
  k.deck(0, 0, 16.4, 3, 3.2, { e: false, w: false }); for (const s of [1, -1]) { k.add(s * 8.6, 2.75, s * .0, 1.6, .45, 3, '#e6dccb', 'plank'); k.deco(s * 8.6, 0, 1.3, .16, 2.75, .16, WP, 'pine'); k.deco(s * 8.6, 0, -1.3, .16, 2.75, .16, WP, 'pine'); k.frame('x', s * 3.4, -4, 4, 2.6, { open: s, op: [[0, 2.4, 0, 2.6]] }); k.add(s * 8.0, 2.75, -s * 2.4, 2.6, .45, 3.4, '#e6dccb', 'plank'); }
  k.crate(0, 0, 0, 1.4); k.light(0, 2.4, 0, '#ffd9a4', 1.6, 7); k.prop('pendant', 0, 2.5, 0, {});
  return { id: 'tower', name: 'High Deck', desc: 'Two-storey buildings, a bridge and morning fog', half: H, items: k.items, props: k.props, zoneA: [0, H - 6], zoneR: [H - 3, 4.4], lobby: { x: 6, z: 25, yaw: .7 }, ambient: 'wind', weather: null, wet: .85, wind: .25, step: 'mud', lamps: k.lamps, dust: '#4a3c2e', creep: .8, smoke: .7, tufts: 170, water: [.42, 37], terrain: FIR,
    sky: { top: '#93a4b4', low: '#dfe0dc', glow: '#ffe9c4', clouds: .5, over: .8 }, fog: ['#ccd0cf', 14, 92], light: { sky: '#d8dfe6', ground: '#75634f', hemi: 2.7, sun: '#ffe6c0', power: 3.0, dir: [.52, .52, -.68] }, look: { gain: [.98, .985, .985], lift: [.012, .014, .016], sat: .86, con: 1, ex: 1 } };
}

/* ============ 4. Night Shift: open lumber hall under floodlights, rain ============ */
function night() {
  const k = new Kit(), H = 36, WARM = '#ffd29a', COOL = '#dfe9ff'; yard(k, H); const flood = (x, z, r, c = COOL) => { k.hide(x, 0, z, .3, 4.4, .3, '#33373d', { snd: 'metal' }); k.prop('lampost', x, 0, z, { ry: r }); k.light(x - Math.sin(r) * 1.25, 4.9, z - Math.cos(r) * 1.25, c, 3.6, 15); };
  k.half(a => {
    camp(k, a, H);
    // half of the hall: posts, roof trusses, stacks of timber
    for (const x of [-11.6, -4, 4, 11.6]) { k.add(x, 0, 7.6, .26, 5.2, .26, WP, 'pine'); k.deco(x, 4.4, 5.6, .09, .12, 4.4, WP, 'pine', { rot: ['x', -.42] }); } k.deco(0, 5.2, 7.6, 24.6, .3, .16, WP, 'pine'); for (let i = 0; i <= 12; i++) k.deco(-12 + i * 2, 5.5, 4.1, .06, .22, 8.6, WP, 'pine', { rot: ['x', .13], dim: .8 }); k.add(0, 5.72, 4.1, 25.4, .06, 8.7, '#e2cfae', 'osb', { rot: ['x', .13], solid: false }); k.frame('x', 7.6, -11.4, -4.2, 2.6, { open: -1, op: [[-8, 2.4, 0, 2.6]] }); k.low('x', 7.6, 4.2, 11.4, 1.15, -1);
    k.put('lumber', -7.6, 0, 3.4, 1.1, .55, 3, 1, { snd: 'wood' }); k.put('lumber', -7.6, .55, 3.4, 1.1, .55, 3, 1, { snd: 'wood' }); k.put('lumber', 6.6, 0, 3.8, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('lumber', 6.6, .55, 3.8, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('osbstack', 2, 0, 4.6, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('osbstack', 2, .32, 4.6, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('toolcart', -2.4, 0, 6.4, .5, .9, .78, 0); k.crate(10.2, 0, 1.6, 1.4); for (const x of [-7.6, 7.6]) { k.prop('pendant', x, 4.6, 3.8, {}); k.light(x, 4.3, 3.8, WARM, 2.6, 11, x > 0 ? .7 : 0); }
    // rooms and trenches
    k.room(-24, 9, 10, 9, { doors: { e: [[-2, 2.4]], s: [[2, 2.4]], w: [[1, 2.4]] }, win: { e: [[2]], n: [[-2], [2]] }, roof: true, lamp: 0, mark: '2' }); k.room(19.5, 12.5, 8, 8, { doors: { w: [[1.5, 2.4]], n: [[-1, 2.4]], e: [[0, 2.4]] }, win: { s: [[0]], w: [[-2]] }, roof: true, lamp: .85, mark: 'C' }); k.room(-8, 16.4, 9, 7, { doors: { n: [[-2, 2.4]], e: [[0, 2.4]], s: [[2, 2.4]] }, win: { w: [[0]] }, mark: '3' });
    k.deck(30, 6, 7, 6, 2.8, { w: [[0, 2]], s: false, n: [[0, 0]], e: [[0, 0]] }); k.stairs(30, 13.6, 0, -1, 2.6, 2.8, '#e8d8bf', 'osb', .6, 'plank'); k.crate(31.6, 2.8, 4.6, 1.2); k.bags(27, 19, 'x', 4, 7); k.bags(5.4, 14, 'z', 4, 7); k.bags(-17, 20.6, 'x', 4, 6); k.bags(-32, 2.6, 'x', 3.6, 6); k.low('z', 13.6, 15, 21, 1.15, 1); k.low('x', 11, 4, 9.6, 1.15, 1); k.frame('z', -29.8, 15.6, 22, 2.6, { open: 1, op: [[19, 2.4, 0, 2.6]] }); k.crate(24.6, 0, 3, 1.3); k.crate(-16.4, 0, 4.6, 1.4); k.crate(-31.4, 0, 17, 1.3); k.tyres(15.4, 5, 5); k.tyres(-14.6, 12.2, 4); k.tyres(32, 21, 4); k.barrel(14.2, 9.6, '#4c6f8f'); k.barrel(-19, 15.4, '#a8552f'); k.barrel(-18.2, 15.9, '#6d7440'); k.barrel(24.6, 18.4, '#8d8f8c'); k.put('generator', -28, 0, 14.6, 1.75, 1.05, .95, 1, { c: '#9a7a3a' }); k.put('spool', 9, 0, 19.6, .8, 1.1, 1.1, 0, { snd: 'wood' });
    for (const [x, z, r] of [[-22, 7, 1], [18, 14.6, 2], [-6, 18, .4], [2, 10, 3]]) k.prop('target', x, 0, z, { ry: r }); k.boards(1.4, 9.4, .2); k.boards(-13, 8.4, 1.1); k.boards(12, 13, .6);
    flood(-13.4, 23.2, 0); flood(13.6, 23.4, .3, WARM); flood(-33.6, 9, -Math.PI / 2, WARM); flood(25.8, 1.2, Math.PI / 2); lampAt(k, -3, 11.6, .4, 0, 2.6, 11); lampAt(k, 10.4, 17.2, 2.6, .9, 2.4, 10); lampAt(k, -20, 18.4, 1.9, 0, 2.6, 11); lampAt(k, 23, 21.6, .2, 0, 2.6, 11); k.light(0, 4.6, 31, COOL, 3, 15); k.light(-20, 4.6, 31, WARM, 2.6, 13); k.light(20, 4.6, 31, WARM, 2.6, 13); k.line([-13.4, 4.6, 23], [-4, 5.3, 7.6], 1); k.line([13.6, 4.6, 23.2], [11.6, 5.3, 7.6], 1);
  });
  return { id: 'night', name: 'Night Shift', desc: 'Lumber hall under floodlights, night rain', half: H, items: k.items, props: k.props, zoneA: [0, H - 6], zoneR: [H - 3, 4.4], lobby: { x: -9, z: 24.4, yaw: -.5 }, ambient: 'rain', weather: 'rain', wind: .5, wcol: '#8b98aa', step: 'mud', lamps: k.lamps, dust: '#3a3026', creep: .8, smoke: .45, dull: 1, dark: 1, tufts: 120, water: [.41, 51], terrain: { ...FIR, c1: '#23251f', c2: '#1b1f1a' },
    sky: { top: '#0d131d', low: '#343e4d', glow: '#8fa6c8', clouds: .6, over: 1 }, fog: ['#1f2731', 20, 120], light: { sky: '#6f86a8', ground: '#2c2620', hemi: 2.1, sun: '#a9c0e6', power: 1.7, dir: [-.4, .8, -.45] }, look: { gain: [.97, .99, 1.04], lift: [.003, .006, .012], sat: .92, con: 1.03, ex: 1.18 } };
}

const build = { arena, maze, tower, night }, done = {};
export const MAP_IDS = ['arena', 'maze', 'tower', 'night'];
export const getMap = id => done[id] || (done[id] = build[id]());

// bovenaanzicht als canvas; dient als menuplaatje en als radarkaart
const shots = {}, WOOD = { osb: '#cf9f5f', pine: '#e8c48a', ply: '#d9b27a', mud: '#3a3833', asphalt: '#3c3d3f', paving: '#7d7a73', snow: '#9fb0bf', sand: '#c39a68', tiles: '#8d877c' };
export function topView(id, size = 256) {
  if (shots[id]) return shots[id];
  const m = getMap(id), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), s = size / (m.half * 2), o = m.half;
  for (const b of m.items.filter(b => !(b.h <= .25 && b.y > 4)).sort((a, b) => (a.y + a.h) - (b.y + b.h))) {
    const t = b.y + b.h; g.fillStyle = WOOD[b.tex] || b.c;
    const x = (b.x - b.w / 2 + o) * s, y = (b.z - b.d / 2 + o) * s, w = b.w * s, h = b.d * s;
    if (b.rot) continue; if (t > .5 && b.solid) { g.save(); g.fillStyle = 'rgba(20,24,34,.28)'; g.fillRect(x + t * .7, y + t * .7, w, h); g.restore(); }
    g.fillRect(x, y, w, h);
    if (t > .8 && w > 5 && h > 5) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w, 1.5); g.fillRect(x, y, 1.5, h); }
  }
  return shots[id] = c;
}

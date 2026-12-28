// De vier maps. Alles is opgebouwd uit rechte blokken; half() bouwt een helft en spiegelt die 180 graden,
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
}

/* ============ 1. Killhouse: houten oefenbaan van balken en OSB ============ */
function arena() {
  const k = new Kit(), H = 28, W = '#f4e6cc';
  k.deco(0, -.5, 0, 66, .5, 66, '#ffffff', 'mud', { floor: true, fine: true });
  k.half(a => {
    const T = a ? '#4f7fc9' : '#cf5a42';
    // basismuur met drie doorgangen
    k.frame('x', 17.7, -28, 28, 3.4, { band: T, op: [[-18, 4, 0, 2.7], [0, 5, 0, 2.7], [16.5, 3.4, 0, 2.7], [-8, 1.8, 1.1, 2.1], [8, 1.8, 1.1, 2.1]] });
    k.mark(a ? 'A1' : 'B1', -4.6, 1.7, 17.56, Math.PI, 1.1); k.mark(a ? 'A2' : 'B2', 12.6, 1.7, 17.56, Math.PI, 1.1); k.mark(a ? 'A1' : 'B1', 4.6, 1.7, 17.84, 0, 1.1);
    k.bags(-9, 23, 'x', 4.5, 7); k.bags(9, 23, 'x', 4.5, 7); k.frame('z', 0, 23.6, 27.6, 2.5, { open: 1, brace: [24.4, 26.8] });
    k.crate(23, 0, 24, 1.4); k.crate(24.6, 0, 24.3, 1.3); k.crate(23.7, 1.4, 24.1, 1.1); k.crate(-24, 0, 21, 1.3); k.tyres(-22.4, 20.6, 4); k.tyres(-26.6, 26.4, 3);
    // kamers en gangen
    k.frame('z', -12, 5, 14, 3, { open: -1, op: [[9.4, 2.6, 0, 2.4]], brace: [6.4, 12.6] }); k.frame('x', 11, -11.9, -4, 2.6, { open: 1, op: [[-6.4, 1.6, 1.1, 2.05]] });
    k.frame('z', 13, 6.6, 14, 3, { op: [[10.6, 1.7, 1.1, 2.1]] }); k.frame('x', 6.5, 12.9, 19.6, 3, { op: [[16.5, 1.7, 1.1, 2.1]] }); k.mark('C', 13.6, 1.75, 6.36, Math.PI, .9); k.mark('2', 12.86, 1.7, 8.2, -Math.PI / 2, 1);
    k.frame('x', 12, 19, 28, 3, { open: 1, op: [[23.5, 3, 0, 2.5]] }); k.mark('3', 20.4, 1.7, 11.86, Math.PI, 1);
    k.frame('z', 6.4, 9.6, 14.6, 1.15, { open: -1 }); k.frame('z', -5.2, 13, 17.5, 1.15, { open: 1 }); k.bags(-20.5, 10.7, 'z', 4.5, 7);
    // zijtoren
    k.add(-24.6, 0, 2.6, 6.8, 2.72, 6.4, '#eee0ca', 'osb'); k.add(-24.6, 2.72, 2.6, 7, .08, 6.6, '#e6dccb', 'plank'); for (let i = 0; i < 6; i++) { k.deco(-21.17, 0, -.55 + i * 1.26, .05, 2.72, .1, W, 'pine'); k.deco(-27.8 + i * 1.28, 0, 5.83, .1, 2.72, .05, W, 'pine'); k.deco(-27.8 + i * 1.28, 0, -.63, .1, 2.72, .05, W, 'pine'); } k.deco(-21.17, 2.56, 2.6, .06, .16, 6.5, W, 'pine'); k.deco(-24.6, 2.56, 5.84, 6.9, .16, .06, W, 'pine'); k.mark('1', -21.12, 1.4, 4.0, Math.PI / 2, 1.3);
    k.stairs(-24.6, 10.6, 0, -1, 3, 2.8, '#e8d8bf', 'osb', .6, 'plank'); k.frame('z', -21.4, -.5, 3, 1, { y: 2.8, band: 0 }); k.frame('x', -.5, -28, -21.3, 1, { y: 2.8, op: [[-26, 1.5, 0, 9]] });
    // midden: houten dek op kolommen
    for (const s of [1, -1]) { k.add(4.8 * s, 0, 4.8, 1.1, 2.7, 1.1, '#efe2cd', 'osb'); for (const i of [-1, 1]) for (const j of [-1, 1]) k.deco(4.8 * s + i * .54, 0, 4.8 + j * .54, .1, 2.7, .1, W, 'pine'); }
    k.stairs(10.9, 3.4, -1, 0, 3, 3.15, '#e8d8bf', 'osb', .6, 'plank');
    k.frame('x', 5.35, -5.5, 5.5, 1, { y: 3.15, band: 0 }); k.frame('z', 5.35, -5.25, 1.8, 1, { y: 3.15 }); k.deco(0, 2.62, 5.5, 11.1, .53, .05, T, 'ply');
    k.crate(-2.2, 3.15, 1.6, 1.3); k.crate(9.5, 0, -1.6, 1.3); k.tyres(8.4, -2.9, 5); k.bags(17.8, 1.4, 'x', 3, 6); k.bags(18.9, 2.4, 'z', 2, 6);
    k.barrel(-8, 6.2, '#4c6f8f'); k.barrel(-8.8, 6.7, '#a8552f'); k.barrel(21, 8.2, '#6d7440'); k.barrel(-14, 16.8, '#8d8f8c'); k.tyres(4, 16.9, 3);
    k.prop('target', -16, 0, 7.6, { ry: 2.6 }); k.prop('target', 22, 0, 3.6, { ry: -2.4 }); k.prop('target', 2.6, 0, 8.6, { ry: 3.4 }); k.prop('target', -2.6, 0, 20.2, { ry: .3 });
    k.tyres(-26, 15.2, 4); k.crate(25.6, 0, 15, 1.3);
    // building site around the course
    k.put('lumber', 25.9, 0, 20.3, 1.1, .55, 3, 0, { snd: 'wood' }); k.put('osbstack', -17.6, 0, 26.4, 2.44, .32, 1.22, 0, { snd: 'wood' }); k.put('spool', -14.4, 0, 25.4, .8, 1.1, 1.1, 1, { snd: 'wood' }); k.put('spool', 10.6, 0, 25.9, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('generator', 17.4, 0, 26.3, 1.75, 1.05, .95, 0, { c: a ? '#7d8a5a' : '#9a7a3a' }); k.put('toolcart', -13.2, 0, 7.4, .5, .9, .78, 1); k.put('toilet', -26.8, 0, 22.9, 1.12, 2.3, 1.12, 1, { c: a ? '#4a6f8a' : '#7f4a3c', snd: 'metal' });
    k.put('pallet', 19.6, 0, 24.9, 0, 0, 0, 0, { ry: .3 }); k.put('pallet', 19.65, .125, 24.95, 0, 0, 0, 0, { ry: .22 }); k.put('pallet', 19.6, .25, 24.9, 1.2, .1, 1.1, 0, { snd: 'wood' }); k.put('boxes', 26.6, 0, 9.4, 1.3, .85, .7, 0, { snd: 'wood' }); k.prop('bucket', -3.9, 0, 16.6, { c: '#d8d4c8' }); k.prop('bucket', 14.2, 0, 11.6, { c: '#c9a53a' }); k.prop('bucket', -20.2, 0, 7.6, { c: '#b0432f' }); k.prop('cone', 2.9, 0, 19.4, {}); k.prop('cone', -2.7, 0, 16.4, {}); k.prop('cone', 21.4, 0, 1.2, {}); k.prop('ladder', -27.55, 0, 8.4, { rx: 0, rz: -.12, ry: Math.PI / 2 }); k.prop('ladder', 12.7, 0, 13.1, { ry: Math.PI / 2, rz: .1, sy: .78 });
    k.prop('worklight', -15.2, 0, 15.9, { ry: 2.5 }); k.light(-14.6, 1.85, 15.2, '#ffe9c4', 1.5, 6.5); k.prop('worklight', 15.4, 0, 8.0, { ry: .7 }); k.light(14.9, 1.85, 7.2, '#ffe9c4', 1.5, 6.5, .9); k.prop('bulkhead', -3.4, 2.75, 17.55, { ry: 0 }); k.light(-3.4, 2.7, 17.1, '#ffd9a0', 1.1, 5.5); k.prop('bulkhead', 3.4, 2.75, 17.85, { ry: Math.PI }); k.light(3.4, 2.7, 18.3, '#ffd9a0', 1.1, 5.5);
    k.prop('mast', -30.4, 0, 14, { ry: -Math.PI / 2, ly: 6 }); k.prop('mast', 30.4, 0, 20, { ry: Math.PI / 2, ly: 6 }); k.sign('RANGE IS HOT', 23.4, 2.7, 17.58, 'n', 1); k.sign('SAFETY FIRST', -11.6, 2.65, 17.82, 's', .9);
    k.prop('cloth', 5.42, 3.1, 3.2, { ry: Math.PI / 2, sx: 3, sy: 2.4, c: a ? '#3f5f8a' : '#8a4334' }); k.prop('cloth', 23.5, 2.98, 11.84, { ry: Math.PI, sx: 2.6, sy: .7, c: '#6f7358' }); k.line([-12, 3, 5.1], [-4.9, 3.4, 5.3], .5); k.line([13, 3, 6.6], [6, 3.4, 5.3], .4); k.line([13, 3, 14], [16.5, 3.4, 17.6], .3); k.line([-12, 3, 14], [-12.4, 3.4, 17.6], .2);
    for (const [x, z, y] of [[-7, 17.58, 'n'], [21.6, 17.58, 'n'], [-22, 17.82, 's'], [10, 17.82, 's']]) k.pic('decal', 'leak', x, 2.7, z, y, 1.5); k.pic('decal', 'tyre', 6, 0, 22, 'g', 4, { sy: 1.4 }); k.pic('decal', 'tyre', -8, 0, 2.6, 'g', 4, { ry: 1.2 }); k.pic('decal', 'stripes', 0, 2.88, 5.53, 's', 2.4, { sy: .5 });
    // tall outer walls: plywood on the outside, the studs face the players
    k.frame('x', 28.15, -28.2, 28.2, 4.6, { open: -1, c: '#e9d6bc' }); k.frame('z', 28.15, -28.2, 28.2, 4.6, { open: -1, c: '#e9d6bc' }); for (const v of [-21, -7, 7, 21]) { k.deco(v, .02, 27.2, .09, .045, 1.8, W, 'pine'); k.deco(v, 1.25, 27.3, .045, 3.05, .09, W, 'pine', { rot: ['x', .56] }); k.deco(27.2, .02, v, 1.8, .045, .09, W, 'pine'); k.deco(27.3, 1.25, v, .09, 3.05, .045, W, 'pine', { rot: ['z', -.56] }); }
  });
  // kern onder het dek
  k.add(0, 0, 0, 3, 2.7, 3, '#efe2cd', 'osb'); for (const i of [-1, 1]) for (const j of [-1, 1]) k.deco(i * 1.49, 0, j * 1.49, .1, 2.7, .1, W, 'pine');
  k.hide(0, 2.7, 0, 11, .45, 11, '#c8a878'); k.deco(0, 3.1, 0, 11.1, .05, 11.1, '#e6dccb', 'plank'); for (let i = 0; i <= 18; i++) k.deco(-5.45 + i * .6055, 2.9, 0, .045, .2, 10.9, W, 'pine', { dim: .8 }); for (const z of [-4.8, 0, 4.8]) k.deco(0, 2.7, z, 11, .2, .14, W, 'pine');
  return { id: 'arena', name: 'Timber Yard', desc: 'Plywood shoot house with a raised deck', half: H, items: k.items, props: k.props, zoneA: [0, 21], zoneR: [26, 5],
    lobby: { x: -17, z: 13, yaw: -.92 }, ambient: 'rain', weather: 'rain', wind: .45, wcol: '#c3ccd4', step: 'mud', lamps: k.lamps, dust: '#4a3c2e', creep: .8, smoke: .62, dull: 1, tufts: 130, terrain: { c1: '#4d4a38', c2: '#3c4030', tex: 'ground', trees: 120, rise: .07, kind: 'fir' },
    sky: { top: '#6b7078', low: '#c9cacb', glow: '#fff0d8', clouds: .7, over: 1 }, fog: ['#b9bbbc', 34, 210], light: { sky: '#d5dae0', ground: '#6e5c49', hemi: 2.6, sun: '#ffeed8', power: 2.5, dir: [.62, .7, .42] }, look: { gain: [.95, .955, .95], lift: [.004, .008, .012], sat: .9, con: 1.015, ex: 1 } };
}

/* ============ 2. Crosstown: old town crossing in the last sun, wet from the rain ============ */
function city() {
  const k = new Kit(), H = 30;
  k.floor(0, 0, 240, 240, '#77736c', 'concrete'); k.floor(0, 0, 60, 60, '#c4c2be', 'asphalt', .01);
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) { k.floor(0, i * 5, .16, 2.4, '#b9b5a6', 'concrete', .02); k.floor(i * 5, 0, 2.4, .16, '#b9b5a6', 'concrete', .02); }
  k.half(a => {
    const B1 = a ? '#a8644c' : '#8f7f6c', B2 = a ? '#b98a6c' : '#a3937e', S2 = a ? '#a9ad98' : '#b59a84';
    // raised pavements with a kerb
    k.add(18, 0, 18, 24, .14, 24, '#c9c4ba', 'paving', { snd: 'stone' }); k.add(-18, 0, 18, 24, .14, 24, '#c9c4ba', 'paving', { snd: 'stone' });
    for (const s of [1, -1]) { k.deco(s * 5.92, 0, 18, .2, .15, 24.3, '#a19c92', 'concrete'); k.deco(s * 18, 0, 5.92, 24.3, .15, .2, '#a19c92', 'concrete'); }
    for (const s of [1, -1]) { k.drift(s * 5.55, 18, 24, .9, 'z', '#4c453c', .02); k.drift(s * 18, 5.55, 24, .9, 'x', '#4c453c', .02); } k.drift(0, 29.4, 58, 1.2, 'x', '#5a5146', .16); k.drift(29.4, 0, 58, 1.2, 'z', '#5a5146', .16);
    for (let i = -2; i <= 2; i++) k.pic('decal', 'zebra', i * 2.1, .012, 7.4, 'g', 2.1, { sy: 1.25 });
    // corner building: shop below, rooms above
    k.house(17, 15.5, 13, 11, { floors: 2, c: B1, c2: B2, tex: 'brick', base: '#6d6a65', trim: '#3a3f3c', lining: '#b9ab92', leaf: '#31473f', doors: { n: [[-3, 2.8]], w: [[1, 3]], s: [[-3.4, 2.4]] }, up: { s: [[4, 2.4]] }, win: { n: [1, 4.2], w: [-3], e: [-2.6, 1.6], s: [0, -3.4] } });
    k.deco(17, 3.05, 9.93, 12.8, .42, .16, '#2d3431', 'pine'); k.sign(a ? 'CORNER DELI' : 'BAKERY LUND', 18.6, 3.26, 9.83, 'n', .82); k.prop('awning', 18.2, 2.55, 9.95, { c: a ? '#8f2f28' : '#3c5a4c', sx: 1.05 }); k.prop('awning', 21.3, 2.55, 9.95, { c: a ? '#8f2f28' : '#3c5a4c', sx: 1.05 }); k.sign(a ? 'HOTEL ASTER' : 'RECORD SHOP', 10.46, 5.4, 12.2, 'w', 1);
    k.stairs(12.6, 22.4, 1, 0, 2.2, 3.5, '#7f8386', 'tread'); k.add(20.6, 3.2, 22.4, 4, .3, 2.2, '#7f8386', 'tread'); k.wall('x', 23.4, 18.6, 22.6, 1, { y: 3.5, c: '#4a4f52', t: .08, tex: 'metal' }); k.add(22.5, 0, 23.3, .2, 3.2, .2, '#4a4f52', 'metal'); k.line([12.6, .95, 23.45], [18.7, 4.45, 23.45], 0, .025, '#3a3e41'); for (let i = 0; i < 6; i++) k.deco(13 + i * 1.15, .3 + i * .66, 23.45, .04, .9, .04, '#3a3e41', 'metal');
    k.put('counter', 17.2, .14, 13.2, 2.7, 1.0, .8, 0, { snd: 'wood' }); k.put('counter', 19.85, .14, 13.2, 2.7, 1.0, .8, 0, { snd: 'wood' }); k.put('shelf', 21.35, .14, 16.7, 2, 2.05, .46, 3); k.put('shelf', 21.35, .14, 18.7, 2, 2.05, .46, 3); k.put('shelf', 21.85, .14, 16.7, 2, 2.05, .46, 1); k.put('shelf', 21.85, .14, 18.7, 2, 2.05, .46, 1); k.put('fridge', 22.85, .14, 12.4, 1.2, 2.0, .7, 3); k.put('counter', 13.5, .14, 17.8, 2.6, 1.0, .74, 0, { snd: 'wood' }); k.put('boxes', 18.4, .14, 20.2, 1.3, .85, .7, 0, { snd: 'wood' }); k.put('shelf', 16.4, .14, 20.55, 2, 2.05, .46, 0);
    k.put('sofa', 14.6, 3.52, 13.9, 1.95, .95, .9, 2, { c: '#6a3f34', snd: 'wood', sy: 1.12 }); k.prop('rug', 14.8, 3.52, 15.6, { sx: 1.2 }); k.put('sofa', 20, 3.52, 15.7, 1.95, .95, .9, 1, { c: '#4c5a52', snd: 'wood', sy: 1.12 }); k.put('table', 20.2, 3.52, 17.8, 1.6, .78, .85, 1, { snd: 'wood' }); k.prop('chair', 21.1, 3.52, 17.6, { ry: -1.4 }); k.put('locker', 23, 3.52, 13.4, 1.6, 1.9, .5, 3, { c: '#8a7658', snd: 'wood' }); k.put('bed', 11.4, 3.52, 18.6, .9, 1.5, 2, 0, { snd: 'wood' }); k.prop('chair', 17.6, 3.52, 12, { ry: 2.6 });
    for (const [x, z] of [[14.4, 13.4], [19.6, 17.4]]) { k.prop('pendant', x, 2.62, z, {}); k.light(x, 2.4, z, '#ffd3a0', 1.5, 6.5); k.prop('pendant', x, 6.12, z, {}); k.light(x, 5.9, z, '#ffc98e', 1.2, 6); } k.prop('bulkhead', 13.9, 2.72, 9.98, {}); k.light(13.9, 2.7, 9.4, '#ffd9a0', 1.3, 5.5);
    k.put('roofac', 19.4, 7, 13.6, 1.7, 1.1, 1.3, 0); k.prop('vent', 13.4, 7, 17.6, {}); k.prop('vent', 14.4, 7, 18.2, { s: .8 }); k.prop('sensor', 22, 7, 19.4, { s: .55 }); for (const [x, y] of [[23.62, 2.6], [23.62, 6.0]]) k.prop('ac', x + .08, y, 15.2, { ry: -Math.PI / 2, ly: .3 }); k.prop('ac', 16.4, 5.0, 9.8, {});
    k.pic('decal', 'leak', 12.2, 5.8, 9.97, 'n', 2.4); k.pic('decal', 'leak', 23.53, 5.2, 18.6, 'e', 2.6); k.pic('decal', 'grime', 13, 1.0, 21.02, 's', 2.6); k.pic('decal', a ? 'tag1' : 'tag2', 21.6, 1.5, 21.02, 's', 2); k.pic('decal', 'poster1', 10.47, 1.7, 19.6, 'w', 1.2); k.pic('decal', 'poster2', 10.47, 1.72, 18.7, 'w', 1.2); k.pic('decal', 'crack', 23.53, 3, 11.6, 'e', 2);
    // low building: cafe with a roof terrace
    k.house(-19.5, 17.5, 13, 9, { c: S2, roof: '#8d877d', base: '#5d6462', bt: 'tiles', trim: '#4a3a2c', lining: '#c2b59c', leaf: '#5a3c2a', ground: 'plank', gc: '#a48a68', shut: a ? '#4d6358' : '#7a4a3c', doors: { n: [[3, 2.8]], e: [[0, 2.8]], s: [[-3.5, 2.6]] }, win: { n: [-3.4, -.4], w: [-2, 1.4], s: [1, 4] }, gap: { w: [[-2.6, 2]] } });
    k.sign(a ? 'CAFE LUMEN' : 'PHARMACY', -21.4, 2.95, 12.98, 'n', .95); k.prop('awning', -23, 2.35, 12.95, { c: a ? '#a4783a' : '#4a6a72' });
    k.stairs(-27.2, 21.2, 0, -1, 2, 3.5, '#7f8386', 'tread', .55); k.add(-27.2, 3.2, 14.6, 2, .3, 2.6, '#7f8386', 'tread'); k.add(-26.1, 3.2, 14.9, .5, .3, 2, '#7f8386', 'tread'); k.add(-28, 0, 13.6, .2, 3.2, .2, '#4a4f52', 'metal');
    k.put('counter', -20, .14, 17, 2.7, 1.0, .8, 0, { snd: 'wood' }); k.put('shelf', -23.6, .14, 18.8, 2, 2.05, .46, 3); k.put('fridge', -23.7, .14, 20.5, 1.2, 2, .7, 3); for (const [x, z, r] of [[-16.6, 19.6, .5], [-15.4, 15.6, 1.2], [-22.2, 14.6, 0], [-17.6, 14.8, .9]]) k.put('cafe', x, .14, z, .7, .76, .7, 0, { ry: r, snd: 'wood' });
    for (const x of [-22, -17]) { k.prop('pendant', x, 2.62, 16.8, {}); k.light(x, 2.4, 16.8, '#ffc88c', 1.6, 6.5); } k.put('roofac', -18, 3.5, 17, 2.2, 1.4, 1.7, 0, { s: 1.28 }); k.put('roofac', -22, 3.5, 19, 1.4, .95, 1.05, 0, { s: .82 }); k.prop('vent', -15, 3.5, 20.6, {}); k.put('cafe', -23.6, 3.5, 15, .7, .76, .7, 0, { ry: .3, snd: 'wood' }); k.prop('parasol', -23.6, 3.5, 15, { c: '#a4783a' }); k.prop('planter', -14.4, 3.5, 14.4, { s: .7, c: '#8a7a68' }); k.prop('bush', -14.4, 3.86, 14.4, { s: .85 });
    k.pic('decal', 'moss', -24, .9, 22.02, 's', 2.4); k.pic('decal', 'leak', -14.6, 2.2, 22.02, 's', 2.2); k.pic('decal', a ? 'tag2' : 'tag1', -17, 1.5, 22.02, 's', 2.1); k.pic('decal', 'crack', -12.98, 1.8, 20.4, 'e', 2); k.prop('ac', -25.98, 2.2, 19.6, { ry: Math.PI / 2, ly: .3 });
    // street
    k.car(3.6, 14.5, a ? '#8d8b84' : '#26303c', 0); k.car(-3.7, 21, a ? '#4e1f1a' : '#2c352f', 2); k.car(15, 3.7, a ? '#d6d3ca' : '#5a4a3c', 1, 'van');
    k.put('planter', 7.4, .14, 9.2, 1.5, .62, 1.5, 0, { c: '#9a958a', snd: 'stone' }); k.hide(7.4, .76, 9.2, 1.1, .5, 1.1, '#55663a', { snd: 'mud' }); k.prop('bush', 7.4, .72, 9.2, { s: 1.35 });
    k.add(-9.5, .14, 9.4, 4, .7, 1.2, '#9a6a54', 'brick'); k.deco(-9.5, .84, 9.4, 4.12, .07, 1.32, '#a7a39a', 'concrete'); k.hide(-9.5, .9, 9.4, 3.4, .5, .8, '#55663a', { snd: 'mud' }); k.prop('hedge', -10.5, .35, 9.4, {}); k.prop('hedge', -8.6, .35, 9.4, { ry: 3 });
    k.lamp(6.6, 24.2, Math.PI / 2); k.lamp(-6.6, 8, -Math.PI / 2, { f: .9 }); k.lamp(24.4, 7.2, 0); k.tree(-9, 25.6); k.tree(-25, 26.4); k.tree(27.4, 26.6); k.tree(9.2, 20.6, '#d8c890', 1.1);
    k.barrier(-1, 26.4, 'x', 3); k.barrier(0, 10.4, 'x', 2.6); k.barrier(23.6, -1.6, 'z', 2.6); for (const [x, z] of [[-1.9, 10.9], [1.9, 10.7], [2.3, 9.6], [-1.6, 25.6]]) k.prop('cone', x, .01, z, {}); k.barrel(26.6, 8, '#3a5266', .14); k.crate(9, .14, 26, 1.3, '#d8c4a2'); k.crate(10.4, .14, 26.3, 1.3, '#d8c4a2'); k.put('dumpster', -13, .14, 25.7, 2.1, 1.5, 1.6, 2, { c: '#3f5a4a', s: 1.1 }); k.prop('bags', -11.2, .14, 26.6, {}); k.prop('bags', 25.2, .14, 21.6, { ry: 1 });
    k.put('bench', 8.2, .14, 12.8, .7, .5, 1.8, 0, { ry: -Math.PI / 2, snd: 'wood' }); k.put('bench', -8.4, .14, 13.6, .7, .5, 1.8, 0, { ry: Math.PI / 2, snd: 'wood' }); k.put('hydrant', 6.9, .14, 17.6, .34, .72, .34); k.put('bin', 7, .14, 11.2, .56, .95, .56); k.put('bin', -7, .14, 16.4, .56, .95, .56); k.put('signal', 6.5, .14, 6.5, .2, 3.4, .2, 0, { ry: 0 }); k.put('signal', -6.5, .14, 6.5, .2, 3.4, .2, 1); k.put('cafe', -11.4, .14, 11.4, .7, .76, .7, 0, { ry: .4, snd: 'wood' }); k.put('cafe', -14.4, .14, 11.2, .7, .76, .7, 0, { ry: 1.3, snd: 'wood' }); k.prop('parasol', -11.4, .14, 11.4, { c: '#8f2f28' }); k.prop('parasol', -14.4, .14, 11.2, { c: '#8f2f28' }); k.put('boxes', 12.4, .14, 26.2, 1.3, .85, .7, 1, { snd: 'wood' }); k.put('pallet', 26.4, .14, 12.2, 1.2, .14, 1.0, 0, { snd: 'wood' });
    for (const [t, x, z, s, r] of [['manhole', 1.6, 18, .85, 0], ['drain', 5.2, 12, .8, 1.57], ['drain', -5.2, 24, .8, 1.57], ['oil', 3.6, 15, 2.2, 0], ['oil', -3.4, 20.4, 2, 1], ['arrow', 2, 22.6, 2, 0], ['arrow', -2.2, 13, 2, 3.14], ['tyre', 4.4, 4.2, 5, .8], ['crack', -3, 16.6, 3, 1], ['manhole', 12.6, 1.7, .85, 0], ['oil', 20, -2.6, 2.4, 0]]) k.pic('decal', t, x, .012, z, 'g', s, { ry: r });
    k.line([10.5, 6.4, 14], [-13, 4.4, 16], 1.2); k.line([10.5, 5.4, 19.6], [-13, 4.2, 20.6], 1.4); for (let i = 1; i < 7; i++) { const t = i / 7, x = 10.5 - 23.5 * t, y = 5.4 - 1.2 * t - Math.sin(t * Math.PI) * 1.4; k.prop('pendant', x, y - .6, 19.6 + t, { s: 1 }); k.light(x, y - .7, 19.6 + t, '#ffc27a', .7, 6); } k.line([23.5, 6.4, 12], [30, 4.4, 9], .4); k.line([-26, 3.6, 18], [-30, 4.2, 12], .3);
    // back wall of the square: posters, moss, paint
    for (let i = 0; i < 5; i++) { const x = -24 + i * 11.4; k.pic('decal', ['leak', 'poster2', 'tag1', 'moss', 'leak'][i], x, i % 2 ? 1.8 : 2.4, 29.98, 'n', 2.4); k.pic('decal', ['moss', 'tag2', 'leak', 'poster1', 'crack'][i], 29.98, 1.9, x, 'w', 2.4); } k.sign('EXIT', 2, 3.2, 29.95, 'n', .7);
    // blocks around the square
    const F = ['#a97c66', '#b9a184', '#8c979c', '#a59a8c', '#93a08e', '#b5a890'];
    for (let i = 0; i < 6; i++) { const h = [13, 21, 9, 17, 25, 12][i], g = [16, 11, 23, 12, 18, 14][i]; k.deco(-27.5 + i * 11, 0, 36.6, 10.8, h, 11, F[i], 'facade', { top: 'concrete' }); k.deco(-27.5 + i * 11, h, 36.6, 11.2, .5, 11.4, '#8f8b83', 'concrete'); k.deco(36.6, 0, -27.5 + i * 11, 11, g, 10.8, F[(i + 2) % 6], 'facade', { top: 'concrete' }); k.deco(36.6, g, -27.5 + i * 11, 11.4, .5, 11.2, '#8f8b83', 'concrete'); k.prop('tank', -27.5 + i * 11, h + .5, 34.5, { c: '#8a7a68', s: .8 }); k.prop('sensor', 34, g + .5, -27.5 + i * 11, { s: .7 }); }
  });
  // stranded bus on the crossing
  k.hide(0, .3, 0, 9, 2.5, 2.52, '#aaa', { snd: 'metal' }); k.prop('bus', 0, 0, 0, {}); k.hide(-2.9, 0, 0, 1, .5, 2.4, '#222', { snd: 'metal' }); k.hide(3, 0, 0, 1, .5, 2.4, '#222', { snd: 'metal' }); k.pic('decal', 'tyre', 6.6, .012, .6, 'g', 5, { ry: 1.6 }); k.pic('decal', 'oil', -2, .012, 1.9, 'g', 3);
  k.ring(H, 4.4, ['#a98672', '#b3a48c', '#9a8674'], 'brick', 10, '#8a857c');
  return { id: 'city', name: 'Crosstown', desc: 'Old town streets, shops and open rooftops', half: H, items: k.items, props: k.props, lamps: k.lamps, zoneA: [0, 26.5], zoneR: [27, 2.6],
    lobby: { x: -5.5, z: 13, yaw: 2.9 }, ambient: 'city', weather: 'rain', shower: 170, wind: .3, wcol: '#e6d4be', step: 'stone', dust: '#6d6459', creep: .45, smoke: .75,
    sky: { top: '#4b76a8', low: '#f2d3b2', glow: '#ffab62', clouds: .62 }, fog: ['#d9bfa6', 34, 190], light: { sky: '#c3d2ea', ground: '#8f7a66', hemi: 2.2, sun: '#ffc68c', power: 5, dir: [.75, .48, -.35] }, look: { gain: [1.03, 1, .95], lift: [.0, .004, .014], sat: 1.02, con: 1.015, ex: 1 } };
}

/* ============ 3. Outpost Zero: arctic station at dusk, snow and floodlights ============ */
function base() {
  const k = new Kit(), H = 30;
  k.floor(0, 0, 240, 240, '#aebccb', 'snow'); k.floor(0, 0, 60, 60, '#d3dce6', 'snow', .01);
  k.half(a => {
    const T = a ? '#2f6f9a' : '#a8482c', G = a ? '#8fd4ff' : '#ffc49a', W = '#b4bcc0';
    k.floor(0, 26.2, 52, 5.4, '#a7adb2', 'concrete', .03); k.floor(0, 14, 5, 18, '#a7adb2', 'concrete', .03); for (let i = 0; i < 4; i++) k.pic('decal', 'arrow', 0, .035, 9 + i * 4.2, 'g', 1.7, { c: '#d9b04a' }); k.pic('decal', 'stripes', -5, .035, 24, 'g', 4); k.pic('decal', 'stripes', 5, .035, 24, 'g', 4); k.pic('decal', 'oil', 3, .035, 26, 'g', 3); k.pic('decal', 'tyre', -8, .035, 26.4, 'g', 5, { ry: 1.5 });
    for (const s of [-1, 1]) { k.drift(s * 2.55, 14, 18, 1.5, 'z', '#f4f8fc', .045); k.drift(0, 26.2 + s * 2.75, 52, 1.5, 'x', '#f4f8fc', .045); } for (const [x, z, L, a2] of [[-18, 9.6, 19, 'x'], [-18, 22.4, 19, 'x'], [-8.1, 16, 12, 'z'], [18, 12.6, 12, 'x'], [18, 22.4, 12, 'x'], [11.6, 17.5, 9, 'z'], [24.4, 17.5, 9, 'z'], [0, 29.3, 58, 'x'], [29.3, 0, 58, 'z'], [24.6, 10.3, 2.6, 'x'], [23, 7, 6, 'z'], [-24, 6.2, 5, 'x']]) k.drift(x, z, L, 1.4, a2, '#f7fafd', .04);
    // hangar
    const hx = -18, hz = 16;
    k.house(hx, hz, 19, 12, { h: 5, c: W, roof: '#8e979c', tex: 'ribs', base: T, bt: 'metal', parapet: 0, lining: '#8d969b', ground: 'concrete', gc: '#9ea3a4', leaf: null, doors: { n: [[-1, 6, 4]], e: [[1, 3, 3]], s: [[4, 3, 3]] }, win: { w: [-2, 2] }, trim: '#3d464b' });
    k.sign('HANGAR 04', hx + 4.8, 4.45, hz - 6.02, 'n', 1.3); k.deco(hx, 5.3, hz, 19.1, .22, 12.1, '#e6edf2', 'snow'); for (let i = -4; i <= 4; i++) { k.deco(hx + i * 2.2, 4.72, hz, .14, .26, 11, '#5d676c', 'metal'); } k.deco(hx - 1, 4.0, hz - 5.6, 6.2, .5, .5, '#6a7377', 'ribs');
    for (const x of [-23, -17, -12]) { k.prop('tube', x, 4.6, hz, { ry: Math.PI / 2 }); k.light(x, 4.4, hz, '#e8f1ff', 2.1, 9, x === -17 && a ? .85 : 0); } k.prop('bulkhead', hx + 3.2, 3.3, hz - 6.08, {}); k.light(hx + 3.2, 3.2, hz - 6.7, '#ffd9a0', 1.8, 7.5); k.prop('bulkhead', hx + 9.58, 3.4, hz + 3.4, { ry: -Math.PI / 2 }); k.light(hx + 10.2, 3.3, hz + 3.4, '#ffd9a0', 1.7, 7);
    k.put('milcrate', -24, 0, 19.4, 1.5, 1.5, 1.5, 0, { s: 1.5, c: '#6b7358', snd: 'wood' }); k.put('milcrate', -22.4, 0, 19.6, 1.5, 1.5, 1.5, 0, { s: 1.5, c: '#5f684f', snd: 'wood', ry: .05 }); k.put('milcrate', -23.3, 1.5, 19.5, 1.3, 1.3, 1.3, 0, { s: 1.3, c: '#6b7358', snd: 'wood', ry: .2 }); k.put('forklift', -17, 0, 15.3, 2.2, 1.2, 3.1, 1); k.put('rack', -12.4, 0, 19.6, 1.2, 2.4, 1.4, 0, { s: 1.15, sx: 1.4 }); k.put('barrels', -25.6, 0, 12.7, 1.25, .88, 1.1); k.put('toolcart', -20.6, 0, 20.9, .8, .92, .5); k.put('shelf', -26.6, 0, 16, 2, 2.05, .46, 3); k.put('shelf', -26.6, 0, 18.1, 2, 2.05, .46, 3); k.put('locker', -13.8, 0, 11, 1.6, 1.9, .5, 2, { c: '#5f7a86' }); k.put('spool', -9.6, 0, 20.6, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.put('pallet', -20, 0, 12.2, 1.2, .13, 1, 0, { snd: 'wood' }); k.put('boxes', -20, .13, 12.2, 1.3, .85, .7, 0, { snd: 'wood' }); k.pic('decal', 'oil', -17, .035, 17.4, 'g', 3); k.pic('decal', 'stripes', -19, .035, 11.2, 'g', 5);
    k.pic('decal', 'rust', -25, 4.2, hz - 6.02, 'n', 2.4); k.pic('decal', 'rust', -11, 4.2, hz - 6.02, 'n', 2.4); k.pic('decal', 'leak', -20, 4.4, hz + 6.02, 's', 2.4); k.prop('ac', -8.42, 1.6, 13.6, { ry: -Math.PI / 2, ly: .3, s: 1.2 });
    // laboratory with a roof position
    k.house(18, 17.5, 12, 9, { c: '#c3cbce', roof: '#a5aeb3', tex: 'metal', base: '#39464e', bt: 'metal', lining: '#aeb8bb', ground: 'tiles', gc: '#c3cacc', leaf: '#5a6a72', doors: { n: [[2.6, 2.8]], w: [[0, 2.8]], e: [[1.6, 2.6]] }, win: { n: [-3.4, -.4], s: [-2, 2] }, gap: { s: [[-3.6, 2.2]] }, trim: '#2f3a40' });
    k.sign('RESTRICTED AREA', 16.4, 2.86, 12.98, 'n', .9); k.stairs(20.8, 23.1, -1, 0, 2, 3.5, '#77828a', 'tread', .5); k.add(14.5, 3.2, 23.1, 2.6, .3, 2, '#77828a', 'tread'); k.add(14.4, 3.2, 22.05, 2.2, .3, .4, '#77828a', 'tread'); k.add(13.4, 0, 24, .2, 3.2, .2, '#39464e', 'metal');
    k.put('rack', 18, 0, 17, 1.3, 2.4, 1.05, 0, { s: 1.15, sx: 1.6 }); k.put('desk', 21.6, 0, 19.9, 1.75, 1.15, .8, 2); k.put('desk', 14.2, 0, 14.6, 1.75, 1.15, .8, 1); k.put('console', 15.2, 0, 21.1, 1.6, 1.55, .8, 2); k.put('locker', 23.5, 0, 14.4, 1.6, 1.9, .5, 3, { c: '#6a7f8a' }); k.put('bed', 22.9, 0, 21, .9, 1.5, 2, 1); k.prop('chair', 21.4, 0, 18.8, { ry: .4 }); k.prop('bin', 19.8, 0, 13.7, { s: .7 });
    for (const [x, z] of [[15, 17.6], [21, 16.4]]) { k.prop('tube', x, 3.14, z, {}); k.light(x, 2.95, z, a ? '#dcecff' : '#ffe9d0', 1.9, 7.5, x === 21 && !a ? .8 : 0); } k.prop('bulkhead', 22.6, 2.75, 12.94, {}); k.light(22.6, 2.7, 12.3, '#ffd9a0', 1.8, 7); k.prop('bulkhead', 11.94, 2.75, 19.4, { ry: Math.PI / 2 }); k.light(11.3, 2.7, 19.4, '#ffd9a0', 1.7, 7);
    k.put('roofac', 15, 3.5, 16.4, 2.1, 1.35, 1.6, 0, { s: 1.22 }); k.put('milcrate', 21, 3.5, 18, 1.1, 1.06, 1.1, 0, { s: 1.1, c: '#5f684f', snd: 'wood' }); k.put('milcrate', 21, 3.5, 19.1, 1.1, 1.06, 1.1, 0, { s: 1.1, c: '#6b7358', snd: 'wood' }); k.prop('vent', 18.6, 3.5, 14.2, {}); k.prop('sensor', 23.4, 3.5, 21.4, { s: .8 }); k.deco(18, 3.5, 14.2, 10.8, .06, 1.6, '#e6edf2', 'snow');
    // containers
    k.container(-6.2, 10.4, a ? '#4c6b7a' : '#8a5540', 'z', 6.5); k.container(9.6, 8.6, '#a5823a', 'x', 6.5); k.container(9.8, 8.6, '#5a7362', 'x', 5, 2.76, false); k.container(24.6, 7, '#5a7362', 'z', 6, 0, false); k.container(-24, 4.6, '#a5823a', 'x', 5, 0, false); k.light(-6.2, 2.4, 10.4, '#ffd9a0', 1.1, 5); k.light(9.6, 2.4, 8.6, '#ffd9a0', 1.1, 5); for (const [x, y, z, w, d] of [[9.8, 5.36, 8.6, 5, 2.6], [24.6, 2.6, 7, 2.6, 6], [-24, 2.6, 4.6, 5, 2.6], [-6.2, 2.76, 10.4, 2.7, 6.4]]) k.deco(x, y, z, w, .1, d, '#e6edf2', 'snow');
    k.pic('decal', 'rust', 24.6 - 1.34, 1.4, 6, 'w', 2.2); k.pic('decal', 'rust', -24, 1.4, 5.94, 's', 2.2); k.sign('DANGER HIGH VOLTAGE', -24, 1.7, 3.26, 'n', .8);
    // cover
    k.barrier(2.6, 13, 'x', 3, '#a9adae', .03); k.barrier(-1.4, 20.4, 'x', 3, '#a9adae', .03); k.barrier(6.6, 18.6, 'z', 3, '#a9adae'); k.barrier(-14.4, 5.6, 'x', 3, '#a9adae'); k.barrier(18, 3.8, 'x', 3, '#a9adae'); k.barrel(4.8, 24.4, '#3f5f72'); k.barrel(5.7, 24.7, '#a5823a'); k.put('milcrate', -4.2, 0, 25.4, 1.35, 1.35, 1.35, 0, { s: 1.35, c: '#6b7358', snd: 'wood' }); k.barrel(-28, 8, '#a5823a'); k.put('generator', 27.6, 0, 15.6, 1.75, 1.05, .95, 1, { c: '#a5823a' }); k.put('tank', 27.6, 0, 22.4, 3.4, 2.1, 1.7, 1, { c: '#b9bfc0' }); k.put('spool', 11, 0, 25.9, .8, 1.1, 1.1, 1, { snd: 'wood' }); k.bags(-12.6, 24.4, 'x', 3.4, 6); k.bags(13, 5.6, 'x', 3, 6);
    k.lamp(3.4, 17.6, Math.PI / 2, { c: '#ffd8a4', i: 3, r: 11 }); k.lamp(-9.8, 7.2, Math.PI / 2, { c: '#ffd8a4', i: 2.8, r: 10.5 }); k.lamp(27.8, 11.4, Math.PI / 2, { c: '#ffd8a4', i: 2.8, r: 10.5, f: a ? .9 : 0 }); k.lamp(-27.6, 24.6, -Math.PI / 2, { c: '#ffd8a4', i: 2.8, r: 10.5 });
    k.fence(27.2, 27.2, 'x', 2); k.fence(-15, 27.4, 'x', 2); for (const [x, z, s] of [[-28.4, 27.6, .7], [28.8, 2, .5], [12.4, 27.8, .45], [-28.8, 14.4, .4]]) k.put('boulder', x, 0, z, s * 1.7, s * 1.1, s * 1.7, 0, { s, c: '#8f9aa4', snd: 'stone' });
    // walkway to the tower
    k.stairs(20.4, 0, -1, 0, 2.6, 3.15, '#77828a', 'tread'); k.add(9.4, 2.85, 0, 11.4, .3, 2.6, '#8a949a', 'tread');
    for (const [z, o] of [[1.2, 9], [-1.2, 12.4]]) { k.wall('x', z, 4.2, 15, .95, { y: 3.15, c: '#5d686e', tex: 'metal', t: .08, op: [[o, 1.6, 0, 9]] }); } k.add(9.4, 0, 0, .7, 2.85, .7, '#39464e', 'metal'); k.prop('bulkhead', 6.2, 2.62, 0, {}); k.light(6.2, 2.4, 0, '#ffd9a0', 1.6, 6.5); k.prop('bulkhead', 13, 2.62, 0, {}); k.light(13, 2.4, 0, '#ffd9a0', 1.6, 6.5); k.line([15, 4.1, 1.25], [20.6, .95, 1.25], 0, .025, '#5d686e'); k.line([15, 4.1, -1.25], [20.6, .95, -1.25], 0, .025, '#5d686e');
    // outside the fence
    k.deco(-38, 0, 14, 10, 9, 20, '#7d8a92', 'ribs'); k.deco(-38, 9, 14, 10.4, .4, 20.4, '#dfe8ee', 'snow'); k.deco(10, 0, 39, 30, 7, 10, '#74848c', 'ribs'); k.deco(10, 7, 39, 30.4, .4, 10.4, '#dfe8ee', 'snow'); k.prop('dish', -37, 9.4, 12, { s: 1.6, ry: 2.4 }); k.prop('dish', 4, 7.4, 38, { s: 1.4, ry: .6 }); k.prop('mast', 32.6, 0, 26, { ry: Math.PI / 2, ly: 6 }); k.prop('mast', -32.6, 0, -24, { ry: -Math.PI / 2, ly: 6 }); k.prop('sensor', 20, 7.4, 37, { s: 1.4 });
    for (const [x, z, s, y] of [[-46, 46, 22, 15], [10, 66, 30, 22], [54, 40, 24, 17], [-70, 6, 28, 24]]) k.prop('mountain', x, -3, z, { s, sy: y / s, c: '#b9c6d2', far: true });
  });
  // command tower
  for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) { k.add(x, 0, z, 1, 2.85, 1, '#4b565c', 'metal'); k.deco(x, 0, z, 1.14, .3, 1.14, '#c9a43a', 'metal'); }
  k.add(0, 2.85, 0, 7.8, .3, 7.8, '#8a949a', 'tread'); k.add(0, 0, 0, 2.2, 2.85, 2.2, '#aab2b6', 'metal'); k.add(0, 3.15, 0, 1.6, 2.4, 1.6, '#aab2b6', 'metal'); k.deco(0, 5.55, 0, 2, .16, 2, '#39464e', 'metal'); k.prop('dish', 0, 5.75, 0, { s: .9 }); k.prop('sensor', .7, 5.7, -.6, { s: .7 });
  for (const s of [-1, 1]) { k.wall('x', s * 3.75, -3.9, 3.9, 1, { y: 3.15, c: '#4b565c', tex: 'metal', t: .16 }); for (const z of [-2.6, 2.6]) k.wall('z', s * 3.75, z - 1.1, z + 1.1, 1, { y: 3.15, c: '#4b565c', tex: 'metal', t: .16 }); for (const [x, z] of [[2.4 * s, 0], [0, 2.4 * s]]) { k.prop('bulkhead', x, 2.66, z, {}); k.light(x, 2.3, z, '#ffd9a0', 1.5, 6.5); } k.sign(s > 0 ? 'SECTOR NORTH' : 'ALL VISITORS REPORT', 0, 3.7, s * 3.84, s > 0 ? 's' : 'n', .85); k.pic('decal', 'stripes', 0, 1.6, s * 1.11, s > 0 ? 's' : 'n', 1.8); k.prop('bulkhead', 0, 5.1, s * .84, { ry: s > 0 ? Math.PI : 0 }); k.light(0, 4.9, s * 1.5, '#ffd9a0', 1.7, 7.5); }
  k.ring(H, 5, ['#8f9ba1', '#87949b'], 'metal', 6, '#dfe8ee');
  return { id: 'base', name: 'Outpost Zero', desc: 'Arctic station with hangars and a catwalk', half: H, items: k.items, props: k.props, lamps: k.lamps, zoneA: [0, 26.5], zoneR: [27, 2.8],
    lobby: { x: 8.6, z: 23.6, yaw: 2.7 }, ambient: 'snow', weather: 'snow', wind: 1, step: 'snow', dust: '#c9d4df', creep: .5, smoke: .5, dull: 1,
    sky: { top: '#33475f', low: '#9fb0c0', glow: '#ffb488', clouds: .8, over: .55 }, fog: ['#8b9caf', 18, 150], light: { sky: '#9db4d2', ground: '#5d6a78', hemi: 1.9, sun: '#ffb68c', power: 2.3, dir: [-.75, .42, .4] }, look: { gain: [.95, .99, 1.06], lift: [.0, .006, .018], sat: .94, con: 1.015, ex: .92 } };
}

/* ============ 4. Dustfall: clay village and market under a hard sun ============ */
function desert() {
  const k = new Kit(), H = 30, A = ['#c9a077', '#b98d66', '#d3b48c'], WOODC = '#7a5a3e';
  k.floor(0, 0, 66, 66, '#c79c68', 'sand'); k.floor(0, 0, 60, 60, '#d2a874', 'sand', .01);
  const rock = (x, z, w, h, d) => { k.hide(x, 0, z, w * .82, h * .8, d * .82, '#a8683f', { snd: 'stone' }); k.prop('boulder', x, h * .36, z, { s: Math.max(w, d) * .54, sx: w / Math.max(w, d), sz: d / Math.max(w, d), sy: h / Math.max(w, d) * 1.05, c: '#b87a4e', ry: x }); k.prop('boulder', x + w * .52, .1, z + d * .3, { s: w * .2, c: '#b87a4e', ry: z }); k.prop('boulder', x - w * .46, .08, z + d * .36, { s: w * .15, c: '#a86c44', ry: z * 2 }); };
  const cactus = (x, z, h = 2.4) => { k.hide(x, 0, z, .44, h, .44, '#5d7a45', { snd: 'mud' }); k.prop('cactus', x, 0, z, { s: h / 2.45, ry: x * 2 }); };
  const palm = (x, z, s = 1) => { k.hide(x, 0, z, .4, 3, .4, WOODC, { snd: 'wood' }); k.prop('palm', x, 0, z, { s, ry: x + z, c: '#d8dcae' }); };
  const stall = (x, z, c, f) => { for (const i of [-1.5, 1.5]) for (const j of [-.9, .9]) k.hide(x + i, 0, z + j, .12, 2.4, .12, WOODC, { snd: 'wood' }); k.add(x, 0, z, 3, .86, 1.1, '#a5825c', 'plank'); k.deco(x, .86, z, 3.1, .05, 1.2, '#8a6a48', 'plank'); k.prop('stallroof', x, 0, z, { c }); f.forEach((q, i) => k.prop('fruit', x - 1.05 + i * .78, .91, z + (i % 2) * .08, { c: q })); k.prop('pot', x + 1.9, 0, z + .5, { c: '#b9805a' }); k.prop('pot', x - 1.95, 0, z - .4, { c: '#a86c48', s: 1.25 }); };
  k.half(a => {
    const T = a ? '#3f6a86' : '#94402e', F1 = ['#d8842c', '#8c2f22', '#8a9a3c', '#d8b23a'], F2 = ['#7a3a5a', '#c9a23a', '#a84a2a', '#6f8a3a'];
    k.floor(0, 13, 5.4, 25, '#c9b697', 'stone', .02); k.floor(0, 26.4, 50, 4.4, '#c9b697', 'stone', .02);
    for (const s of [-1, 1]) { k.drift(s * 2.75, 13, 25, 1.7, 'z', '#d2a874'); k.drift(0, 26.4 + s * 2.25, 50, 1.5, 'x', '#d2a874'); } k.drift(0, 13, 24, 1.1, 'z', '#d2a874'); for (const [x, z, L, a2] of [[-17, 11.1, 12, 'x'], [-17, 20.9, 12, 'x'], [-10.6, 16, 9, 'z'], [-23.4, 16, 9, 'z'], [17.5, 12.9, 13, 'x'], [17.5, 22.1, 13, 'x'], [10.6, 17.5, 8.4, 'z'], [24.4, 17.5, 8.4, 'z'], [0, 29.3, 58, 'x'], [29.3, 0, 58, 'z'], [0, 7.9, 16, 'x'], [0, 6.9, 16, 'x']]) k.drift(x, z, L, 1.3, a2, '#d8b07c');
    // house with a usable roof
    k.house(-17, 16, 12, 9, { c: A[2], roof: '#c2a27a', base: '#a08058', bt: 'stone', doors: { n: [[2, 2.6]], e: [[.6, 2.6]], w: [[-1, 2.6]] }, win: { n: [-2.6], s: [-3, 0, 3] }, gap: { n: [[-4, 2.2]] }, trim: '#6b4a30', leaf: a ? '#3f6a78' : '#7a5238', shut: a ? '#3f6a78' : '#7a5238', lining: '#d8c4a0', ground: 'stone', gc: '#c9b08c' });
    k.stairs(-14.6, 10.3, -1, 0, 2, 3.5, A[1], 'stucco', .55, 'stone'); k.add(-21.2, 3.2, 10.3, 2.4, .3, 2, A[1], 'stucco', { top: 'stone' }); k.add(-21, 3.2, 11.3, 2.2, .3, .3, A[1], 'stucco'); k.add(-22.2, 0, 9.5, .3, 3.2, .3, WOODC, 'pine');
    for (let i = -5; i <= 5; i++) { k.deco(-17 + i * 1.05, 2.95, 20.72, .14, .14, .55, WOODC, 'pine'); k.deco(-17 + i * 1.05, 2.95, 11.28, .14, .14, .55, WOODC, 'pine'); }
    k.put('table', -18.6, 0, 17.6, 2.4, 1, 1.1, 0, { snd: 'wood', sx: 1.5, sy: 1.3, sz: 1.3 }); k.prop('rug', -16.4, .03, 15.4, { ry: .15 }); for (const [x, z, c] of [[-17.4, 15.9, '#8c3b2e'], [-15.6, 14.8, '#c9a23a'], [-15.2, 16, '#3f6a78']]) k.prop('cushion', x, .03, z, { c, ry: x }); k.crate(-13.6, 0, 19, 1.2, '#d6bd94'); k.put('shelf', -21.9, 0, 18.8, 2, 2.05, .46, 3, { snd: 'wood' }); k.prop('pot', -21.8, 0, 13.2, { c: '#b9805a', s: 1.3 }); k.prop('pot', -21.2, 0, 12.5, { c: '#a86c48' }); k.prop('pot', -12.2, 0, 13, { c: '#c9946c', s: 1.1 });
    k.prop('lantern', -17.4, 2.75, 16.2, {}); k.light(-17.4, 2.6, 16.2, '#ffb765', 1.7, 7); k.prop('lantern', -14.6, 2.55, 11.25, {}); k.light(-14.6, 2.5, 10.9, '#ffb765', .9, 5);
    k.put('sofa', -17.4, 3.5, 15.4, 2.4, .95, .9, 0, { c: '#8c5a3c', snd: 'wood', sx: 1.25, sy: 1.12 }); k.crate(-13, 3.5, 18.6, 1.1, '#d6bd94'); k.prop('rug', -18, 3.5, 18, { sx: 1.1 }); k.prop('cushion', -18.8, 3.52, 18.2, { c: '#8c3b2e' }); k.prop('tank', -21, 3.5, 18.4, { s: .62, c: '#4a5a62', ry: Math.PI / 2 });
    for (let i = 0; i < 3; i++) k.prop('cloth', -15.4 + i * 1.5, 5.55, 13.6, { sx: 1.2, sy: 1.15, c: ['#d8cdb4', '#8a4334', '#5a7a86'][i] }); k.line([-16.6, 5.6, 13.6], [-11.4, 5.6, 13.6], .05); k.deco(-16.6, 3.5, 13.6, .07, 2.15, .07, WOODC, 'pine'); k.deco(-11.4, 3.5, 13.6, .07, 2.15, .07, WOODC, 'pine');
    // gatehouse on two floors
    k.house(17.5, 17.5, 13, 8.4, { floors: 2, c: A[0], c2: A[2], roof: '#c2a27a', base: '#a08058', bt: 'stone', doors: { n: [[-3.4, 2.8]], w: [[0, 2.6]], e: [[1.2, 2.6]] }, up: { s: [[3.6, 2.4]] }, win: { n: [0, 3.4, -3.4], w: [0], e: [1.2], s: [-3, 0] }, trim: '#6b4a30', leaf: a ? '#7a5238' : '#4a6a4c', shut: a ? '#7a5238' : '#4a6a4c', lining: '#d8c4a0', ground: 'stone', gc: '#c9b08c' });
    k.stairs(13.4, 22.9, 1, 0, 2, 3.5, A[1], 'stucco', .55, 'stone'); k.add(20.7, 3.2, 22.9, 3.6, .3, 2, A[1], 'stucco', { top: 'stone' }); k.add(22.3, 0, 23.7, .3, 3.2, .3, WOODC, 'pine'); k.wall('x', 23.8, 18.9, 22.5, 1, { y: 3.5, c: A[1], t: .2, tex: 'stucco' });
    k.sign('SPICE MARKET', 15.6, 3.0, 13.28, 'n', .8); k.put('counter', 19.6, 0, 17.6, 2.7, 1.0, .8, 0, { snd: 'wood' }); k.put('shelf', 22.9, 0, 15.2, 2, 2.05, .46, 1, { snd: 'wood' }); k.put('shelf', 14, 0, 20.7, 2, 2.05, .46, 0, { snd: 'wood' }); k.prop('rug', 16, .03, 17, {}); for (const [x, z, s] of [[12.2, 20.8, 1.3], [12.8, 14.4, 1], [22.8, 20.6, 1.2], [22.2, 21, .8]]) k.prop('pot', x, 0, z, { s, c: '#b0785a' }); k.put('milcrate', 15, 3.5, 16.4, 1.1, 1.06, 1.1, 0, { s: 1.1, c: '#a5825c', snd: 'wood' }); k.put('milcrate', 15, 3.5, 17.5, 1.1, 1.06, 1.1, 0, { s: 1.1, c: '#957450', snd: 'wood', ry: .1 }); k.put('sofa', 20.4, 3.5, 16.2, 1.95, .95, .9, 2, { c: T, snd: 'wood', sy: 1.12 }); k.prop('rug', 18, 3.52, 18.2, { sx: 1.3 }); k.prop('table', 21.8, 3.52, 19.4, { s: .7 });
    for (const [x, y, z] of [[17.2, 2.7, 17.4], [17.2, 6.2, 17.4]]) { k.prop('lantern', x, y, z, { s: 1.1 }); k.light(x, y - .15, z, '#ffb765', 1.8, 7.5); } k.prop('lantern', 10.86, 2.3, 19.2, {}); k.light(10.6, 2.3, 19.2, '#ffb765', 1, 5); k.prop('vent', 22, 7, 20, {}); k.prop('sensor', 12.6, 7, 20.4, { s: .5 }); k.prop('tank', 20.6, 7, 16, { s: .6, c: '#4a5a62' }); for (const [x, z] of [[14, 13.2], [20.9, 13.2]]) k.prop('cloth', x, 6.4, z - .06, { sx: 1.1, sy: 1.9, ry: Math.PI, c: T });
    // courtyard walls and gates
    k.wall('x', 7.4, -8, 8, 3, { c: A[2], tex: 'stucco', cap: A[1], op: [[0, 3.4, 0, 2.5], [-5.6, 1.6, 1.05, 2.1], [5.6, 1.6, 1.05, 2.1]] }); k.wall('z', 7.7, -2.4, 7.1, 3, { c: A[2], tex: 'stucco', cap: A[1], op: [[3.6, 2.8, 0, 2.4]] });
    k.wall('x', 5, 13.4, 21, 2.6, { c: A[0], tex: 'stucco', cap: A[1], op: [[18.4, 2.6, 0, 9]] }); k.wall('z', -25, -4, 6, 1.15, { c: '#b89a74', tex: 'stone', op: [[1, 2.4, 0, 9]] });
    for (const s of [-1, 1]) { k.deco(s * 1.9, 0, 7.4, .5, 2.75, .78, '#b89a74', 'stone'); k.prop('lantern', s * 1.9, 2.0, 7.86, {}); } k.deco(0, 2.5, 7.4, 4.4, .36, .74, '#b89a74', 'stone'); k.light(0, 2.2, 8.1, '#ffb765', .8, 5);
    // market, cover and planting
    stall(11.4, 1, a ? '#b0522f' : '#4a6a72', F1); stall(-4.6, 13.4, a ? '#c9983a' : '#3f7a68', F2); k.crate(4.6, 0, 12.6, 1.3, '#d6bd94'); k.crate(5.9, 0, 12.9, 1.3, '#d6bd94'); k.crate(5.2, 1.3, 12.7, 1.1, '#d6bd94'); k.barrel(3.4, 17.4, '#5a4a3a'); k.bags(-1.2, 19.4, 'x', 4.4, 7); k.bags(9.4, 25.4, 'x', 3, 7); k.bags(-11.5, 3.6, 'z', 3.4, 7); k.put('boxes', 8.8, 0, 20.4, 1.3, .85, .7, 1, { snd: 'wood' }); k.put('bench', -9.4, 0, 14.6, .7, .5, 1.8, 0, { ry: Math.PI / 2, snd: 'wood' }); k.put('spool', 25.4, 0, 6.4, .8, 1.1, 1.1, 0, { snd: 'wood' }); k.car(-24.6, 9.8, a ? '#a8987a' : '#7d8a86', 0, a ? 'van' : 'car');
    rock(-7.6, 24, 3, 2.8, 2.6); rock(26, 11.6, 3.6, 4, 4); rock(-19, 3.4, 3.4, 2.2, 3); cactus(24.6, 25.8, 2); cactus(-26.6, 23.6, 2.8); cactus(3, 4.8, 1.6); palm(-9.6, 17.6, .92); palm(26.4, 21.2, 1.05); palm(-4.4, 4.2, .85); palm(9.6, 12.4, 1); for (const [x, z, s] of [[-10.6, 18.6, .8], [25, 24.6, .7], [-26, 1.4, .9], [10.6, 11.4, .7], [27.6, 16.4, .8], [-22.6, 24.8, .7]]) k.prop('bush', x, 0, z, { s, c: '#d9d3a0' });
    k.line([-11, 3.4, 12], [11, 6.4, 14.6], 1.3); for (let i = 1; i < 9; i++) { const t = i / 9; k.prop('cloth', -11 + 22 * t, 3.4 + 3 * t - Math.sin(t * Math.PI) * 1.3, 12 + 2.6 * t, { sx: .5, sy: .55, ry: -.12, c: ['#b0522f', '#d8c08a', '#3f6a78', '#c9983a'][i % 4] }); }
    for (const [t, x, y, z, d, s] of [['crack', -22, 2, 11.48, 'n', 2.2], ['leak', -10.98, 2.6, 18.4, 'e', 2], ['grime', -19, .9, 20.52, 's', 2.6], ['crack', 23.4, 4.9, 13.28, 'n', 2.2], ['leak', 24.02, 5.6, 16, 'e', 2.6], ['tag2', 4.4, 1.5, 7.72, 's', 1.6], ['grime', -5, .9, 7.72, 's', 2.6], ['grime', 8.02, .9, 1, 'e', 2.4]]) k.pic('decal', t, x, y, z, d, s); k.pic('decal', 'tyre', -22, .012, 3, 'g', 5);
    // table mountains
    for (const [x, z, w, h, d] of [[-46, 12, 11, 20, 14], [-22, 54, 17, 24, 14], [18, 52, 18, 16, 13], [48, 26, 12, 26, 13], [70, -8, 22, 32, 20]]) k.prop('mountain', x, h * .22, z, { s: w, sy: h / w * .62, sz: d / w, c: '#b06e46', ry: x, far: true });
  });
  // well on the square
  for (const [x, z, w, d] of [[0, 1.5, 3.6, .6], [0, -1.5, 3.6, .6], [1.5, 0, .6, 2.4], [-1.5, 0, .6, 2.4]]) { k.add(x, 0, z, w, 1.0, d, '#b89a74', 'stone'); k.deco(x, 1.0, z, w + .1, .1, d + .1, '#a88a66', 'concrete'); }
  k.add(0, 0, 0, 2.4, .6, 2.4, '#2c4a50', 'glow'); k.items[k.items.length - 1].c = '#0e2226'; for (const x of [-1.5, 1.5]) k.add(x, 1.1, 0, .18, 1.6, .18, WOODC, 'pine'); k.deco(0, 2.62, 0, 3.4, .14, .14, WOODC, 'pine'); for (const s of [-1, 1]) k.deco(0, 2.72, s * .62, 3.9, .07, 1.5, '#96744e', 'plank', { rot: ['x', s * .5] }); k.line([0, 2.6, 0], [0, .9, 0], 0, .012, '#8a7a5a'); k.prop('bucket', 0, .72, 0, { c: '#6b5238' }); k.sign('WATER STATION', 0, 1.9, .2, 's', .55);
  k.ring(H, 5, ['#c39a70', '#b98f66', '#cba57c'], 'stucco', 6, '#a88460');
  return { id: 'desert', name: 'Dustfall', desc: 'Clay village, market and red rock', half: H, items: k.items, props: k.props, lamps: k.lamps, zoneA: [0, 26.5], zoneR: [26, 2.8],
    lobby: { x: 1.5, z: 15, yaw: 2.7 }, ambient: 'wind', weather: 'dust', wind: .8, wcol: '#d9b88a', step: 'sand', dust: '#c39a66', creep: .75, smoke: .95,
    sky: { top: '#3f7fc0', low: '#f0dcb8', glow: '#ffd090', clouds: .34 }, fog: ['#dfc49c', 32, 190], terrain: { c1: '#cfa572', c2: '#bd9060', tex: 'sand', rise: .05 }, light: { sky: '#cfdcf0', ground: '#a87c50', hemi: 2.3, sun: '#ffe0ae', power: 5.2, dir: [-.5, .72, -.55] }, look: { gain: [1.04, 1, .93], lift: [.008, .005, .0], sat: .98, con: 1.015, ex: .98 } };
}

const build = { arena, city, base, desert }, done = {};
export const MAP_IDS = ['arena', 'city', 'base', 'desert'];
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

// De vier maps. Alles is opgebouwd uit rechte blokken; half() bouwt een helft en spiegelt die 180 graden,
// zodat beide teams precies dezelfde routes en dekking hebben.
class Kit {
  constructor() { this.items = []; this.props = []; this.s = 1; }
  prop(t, x, y, z, o = {}) { this.props.push({ t, x: x * this.s, y, z: z * this.s, ...o, ry: (o.ry || 0) + (this.s < 0 ? Math.PI : 0) }); return this; }
  hide(x, y, z, w, h, d, c, o) { return this.add(x, y, z, w, h, d, c, 'plain', { hidden: true, ...o }); }
  add(x, y, z, w, h, d, c, tex = 'plain', o = {}) { this.items.push({ x: x * this.s, y, z: z * this.s, w, h, d, c, tex, solid: true, ...o }); return this; }
  deco(x, y, z, w, h, d, c, tex = 'plain', o = {}) { return this.add(x, y, z, w, h, d, c, tex, { solid: false, ...o }); }
  half(fn) { for (const s of [1, -1]) { this.s = s; fn(s > 0); } this.s = 1; }
  floor(x, z, w, d, c, tex, lift = 0) { return this.deco(x, -.5, z, w, .5 + lift, d, c, tex, { floor: true }); }

  // muur langs x (k = z) of z (k = x) van a tot b; op: [[midden, breedte, onder, boven]]
  wall(ax, k, a, b, h, { y = 0, c = '#ddd', tex = 'plain', t = .6, op = [], cap } = {}) {
    const seg = (p, q, yy, hh) => { if (q - p < .02 || hh < .02) return; ax === 'x' ? this.add((p + q) / 2, yy, k, q - p, hh, t, c, tex) : this.add(k, yy, (p + q) / 2, t, hh, q - p, c, tex); };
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
      if (q - p < .03 || hh < .03) return; at((p + q) / 2, lo, 0, q - p, hh, .2, '#f2cf93', 'plain', { hidden: true });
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
    const X = along === 'x', C = ['#a8977a', '#9c8b6c', '#b3a283', '#948465']; this.add(x, y, z, X ? L : .42, rows * .148 + .02, X ? .42 : L, '#a8977a', 'plain', { hidden: true });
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
  barrel(x, z, c = '#b3402f', y = 0) { this.add(x, y, z, .6, .88, .6, c, 'plain', { hidden: true }); return this.prop('drum', x, y, z, { c, ry: x * 3 + z }); }
  tree(x, z, c = '#c9d3a0', s = 1.25) { this.hide(x, 0, z, .5, 3, .5, '#5a4a38'); this.hide(x, 4, z, 3.4, .4, 3.4, '#64803f', { solid: false }); return this.prop('tree', x, 0, z, { s, ry: x + z, c }); }
  lamp(x, z, c = '#33373d') { this.add(x, 0, z, .22, 4.4, .22, c); this.deco(x, 4.4, z, 1.1, .16, .4, c); return this.deco(x, 4.32, z, .9, .08, .3, '#fff3c4', 'glow'); }
  barrier(x, z, along = 'x', L = 2.4, c = '#eceae4', c2 = '#e2452f') {
    const X = along === 'x'; this.add(x, 0, z, X ? L : .7, .35, X ? .7 : L, c); this.add(x, .35, z, X ? L : .4, .75, X ? .4 : L, c);
    for (let i = -1; i <= 1; i += 2) this.deco(x + (X ? i * L / 4 : 0), .5, z + (X ? 0 : i * L / 4), X ? L / 5 : .44, .4, X ? .44 : L / 5, c2);
    return this;
  }
  car(x, z, c, along = 'z') {
    const q = (ax, y, az, w, h, d, col, o) => along === 'z' ? this.add(x + ax, y, z + az, w, h, d, col, 'plain', o) : this.add(x + az, y, z + ax, d, h, w, col, 'plain', o), nd = { solid: false };
    q(0, .3, 0, 1.9, .75, 4.2, c); q(0, 1.05, .15, 1.7, .62, 2.2, '#27333f'); q(0, 1.62, .15, 1.74, .1, 2.2, c);
    for (const a of [-.82, .82]) for (const b of [-1.35, 1.35]) q(a, 0, b, .34, .7, .7, '#1d1e22', nd);
    q(0, .55, -2.11, 1.5, .22, .06, '#fff6cf', nd); q(0, .55, 2.11, 1.5, .22, .06, '#d8332a', nd);
    return this;
  }
  // open zeecontainer langs x of z waar je doorheen kunt lopen
  container(x, z, c, along = 'x', L = 6, y = 0, open = true) {
    const X = along === 'x', h = 2.6, w = 2.6;
    const q = (a, yy, b, l, hh, t, o) => X ? this.add(x + a, y + yy, z + b, l, hh, t, c, 'ribs', o) : this.add(x + b, y + yy, z + a, t, hh, l, c, 'ribs', o);
    if (!open) return q(0, 0, 0, L, h, w);
    q(0, 0, -w / 2, L, h, .16); q(0, 0, w / 2, L, h, .16); return q(0, h, 0, L, .16, w + .16);
  }
  house(x, z, w, d, { h = 3.2, floors = 1, c = '#e8d3a8', c2 = c, roof = '#8d8f94', tex = 'plain', doors = {}, up = {}, win = {}, parapet = 1, gap = {}, base, t = .5, trim = '#f7f4ec', awning } = {}) {
    const S = { n: ['x', z - d / 2 + t / 2, x - w / 2, x + w / 2, x], s: ['x', z + d / 2 - t / 2, x - w / 2, x + w / 2, x], w: ['z', x - w / 2 + t / 2, z - d / 2 + t, z + d / 2 - t, z], e: ['z', x + w / 2 - t / 2, z - d / 2 + t, z + d / 2 - t, z] };
    const T = h + .3;
    for (let f = 0; f < floors; f++) {
      for (const k in S) {
        const [ax, q, a, b, m] = S[k], op = [];
        for (const [o, ww = 2.4, hi = 2.4] of (f ? up[k] : doors[k]) || []) op.push([m + o, ww, 0, hi]);
        for (const o of win[k] || []) if (!op.some(p => Math.abs(p[0] - m - o) < p[1] / 2 + .95)) op.push([m + o, 1.7, 1.05, 2.25]);
        this.wall(ax, q, a, b, h, { y: f * T, c: f ? c2 : c, tex, t, op });
        const out = k === 'n' || k === 'w' ? -1 : 1;
        for (const [p, ww, lo, hi] of op) { // kozijnen
          const e = q + out * (t / 2 + .04), y = f * T;
          const fr = (al, yy, l, hh) => ax === 'x' ? this.deco(p + al, y + yy, e, l, hh, .1, trim) : this.deco(e, y + yy, p + al, .1, hh, l, trim);
          fr(0, hi, ww + .4, .2); fr(-ww / 2 - .1, lo, .2, hi - lo); fr(ww / 2 + .1, lo, .2, hi - lo); if (lo) fr(0, lo - .16, ww + .5, .16);
        }
      }
      this.add(x, f * T + h, z, w + .3, .3, d + .3, f === floors - 1 ? roof : '#cfcbc0', 'plain');
    }
    if (parapet) for (const k in S) {
      const [ax, q, a, b, m] = S[k];
      this.wall(ax, q, a, b, parapet, { y: floors * T, c: c2, tex, t: .35, op: (gap[k] || []).map(([o, ww]) => [m + o, ww, 0, 9]) });
    }
    if (base) for (const k in S) { const [ax, q, a, b, m] = S[k], out = k === 'n' || k === 'w' ? -1 : 1; this.wall(ax, q + out * (t / 2 + .03), a, b, .5, { c: base, t: .08, op: (doors[k] || []).map(([o, ww = 2.4]) => [m + o, ww + .4, 0, 9]) }); }
    return this;
  }
  // rand van de map plus een onzichtbare hoge muur
  ring(H, h, colors, tex, L = 7, cap) {
    for (const side of [0, 1, 2, 3]) for (let i = 0, n = Math.round(2 * H / L); i < n; i++) {
      const l = 2 * H / n, a = -H + (i + .5) * l, c = colors[(i + side) % colors.length], q = (side % 2 ? 1 : -1) * (H + .5);
      side < 2 ? this.add(a, 0, q, l, h, 1, c, tex) : this.add(q, 0, a, 1, h, l, c, tex);
      if (cap) side < 2 ? this.deco(a, h, q, l, .3, 1.3, cap) : this.deco(q, h, a, 1.3, .3, l, cap);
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
    // tall outer walls: plywood on the outside, the studs face the players
    k.frame('x', 28.15, -28.2, 28.2, 4.6, { open: -1, c: '#e9d6bc' }); k.frame('z', 28.15, -28.2, 28.2, 4.6, { open: -1, c: '#e9d6bc' }); for (const v of [-21, -7, 7, 21]) { k.deco(v, .02, 27.2, .09, .045, 1.8, W, 'pine'); k.deco(v, 1.25, 27.3, .045, 3.05, .09, W, 'pine', { rot: ['x', .56] }); k.deco(27.2, .02, v, 1.8, .045, .09, W, 'pine'); k.deco(27.3, 1.25, v, .09, 3.05, .045, W, 'pine', { rot: ['z', -.56] }); }
  });
  // kern onder het dek
  k.add(0, 0, 0, 3, 2.7, 3, '#efe2cd', 'osb'); for (const i of [-1, 1]) for (const j of [-1, 1]) k.deco(i * 1.49, 0, j * 1.49, .1, 2.7, .1, W, 'pine');
  k.hide(0, 2.7, 0, 11, .45, 11, '#c8a878'); k.deco(0, 3.1, 0, 11.1, .05, 11.1, '#e6dccb', 'plank'); for (let i = 0; i <= 18; i++) k.deco(-5.45 + i * .6055, 2.9, 0, .045, .2, 10.9, W, 'pine', { dim: .8 }); for (const z of [-4.8, 0, 4.8]) k.deco(0, 2.7, z, 11, .2, .14, W, 'pine');
  return { id: 'arena', name: 'Timber Yard', desc: 'Plywood shoot house with a raised deck', half: H, items: k.items, props: k.props, zoneA: [0, 21], zoneR: [26, 5],
    lobby: { x: -17, z: 13, yaw: -.92 }, ambient: 'birds', step: 'sand', tufts: 130, terrain: { c1: '#4d4a38', c2: '#3c4030', tex: 'ground', trees: 120, rise: .07, kind: 'fir' },
    sky: { top: '#6b7078', low: '#c9cacb', glow: '#fff0d8', clouds: .7, over: 1 }, fog: ['#b9bbbc', 34, 210], light: { sky: '#d5dae0', ground: '#6e5c49', hemi: 2.6, sun: '#ffeed8', power: 2.5, dir: [.62, .7, .42] }, grade: 1 };
}

/* ============ 2. Stad ============ */
function city() {
  const k = new Kit(), H = 30;
  k.floor(0, 0, 240, 240, '#6d747c', 'ground'); k.floor(0, 0, 60, 60, '#4c5158', 'ground', .01);
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) { k.floor(0, i * 5, .25, 2.4, '#f6f3e6', 'plain', .02); k.floor(i * 5, 0, 2.4, .25, '#f6f3e6', 'plain', .02); }
  k.half(a => {
    // stoepen
    k.add(18, 0, 18, 24, .14, 24, '#c3beb2', 'metal'); k.add(-18, 0, 18, 24, .14, 24, '#c3beb2', 'metal');
    for (let i = -2; i <= 2; i++) k.floor(i * 1.8, 7.2, 1, 2.6, '#f6f3e6', 'plain', .02);
    // winkel met verdieping
    k.house(17, 15.5, 13, 11, { floors: 2, c: a ? '#f2694b' : '#3aa7dc', c2: a ? '#ffd9a0' : '#d9f0fb', roof: '#7d828a', tex: 'brick', base: '#4b4f57', doors: { n: [[-3, 2.8]], w: [[1, 3]], s: [[-3.4, 2.4]] }, up: { s: [[4, 2.4]] }, win: { n: [1, 4.2], w: [-3], e: [-2.6, 1.6], s: [0, -3.4] } });
    k.deco(17, 2.75, 9.3, 12, .18, 1.5, a ? '#ffc530' : '#e5432f'); k.deco(17, 2.5, 8.6, 12, .28, .1, '#fbf8ef');
    k.stairs(12.6, 22.4, 1, 0, 2.2, 3.5, '#8a8f97', 'metal'); k.add(20.6, 3.2, 22.4, 4, .3, 2.2, '#8a8f97', 'metal'); k.wall('x', 23.4, 18.6, 22.6, 1, { y: 3.5, c: '#5d636b', t: .15 }); k.add(22.5, 0, 23.3, .25, 3.2, .25, '#5d636b');
    k.add(18.5, 0, 13.2, 5, 1.1, .9, '#c98d4b', 'plank'); k.add(21.6, 0, 17.6, 1, 2.2, 4, '#c98d4b', 'plank'); k.add(13.5, 0, 17.8, 2.4, 1.1, .8, '#c98d4b', 'plank');
    k.add(14.6, 3.5, 14, 2.6, 1.1, .8, '#8e55d6'); k.add(20, 3.5, 16.6, .8, 1.1, 3, '#8e55d6');
    // laag gebouw met dakterras
    k.house(-19.5, 17.5, 13, 9, { c: a ? '#49b48c' : '#a67be0', roof: '#d9d3c4', base: '#4b4f57', doors: { n: [[3, 2.8]], e: [[0, 2.8]], s: [[-3.5, 2.6]] }, win: { n: [-3.4, -.4], w: [-2, 1.4], s: [1, 4] }, gap: { w: [[-2.6, 2]] } });
    k.stairs(-27.2, 21.2, 0, -1, 2, 3.5, '#8a8f97', 'metal', .55); k.add(-27.2, 3.2, 14.6, 2, .3, 2.6, '#8a8f97', 'metal'); k.add(-26.1, 3.2, 14.9, .5, .3, 2, '#8a8f97', 'metal'); k.add(-28, 0, 13.6, .25, 3.2, .25, '#5d636b');
    k.add(-20, 0, 17, 3.2, 1.1, 1, '#c98d4b', 'plank'); k.add(-23.4, 0, 19.6, 1, 2, 2.2, '#c98d4b', 'plank'); k.add(-18, 3.5, 17, 2.6, 1.2, 2.2, '#9aa0a8', 'metal'); k.add(-22, 3.5, 19, 1.4, 1, 1.4, '#9aa0a8', 'metal');
    // straat
    k.car(3.6, 14.5, a ? '#ffc530' : '#2f78e6'); k.car(-3.7, 21, a ? '#e5432f' : '#4aa83f'); k.car(15, 3.7, a ? '#f3f1ea' : '#ef6fa8', 'x');
    k.add(7.4, .14, 9.2, 1.4, .9, 1.4, '#a8674a', 'brick'); k.deco(7.4, 1.04, 9.2, 1.2, .8, 1.2, '#4aa83f', 'ground');
    k.add(-9.5, .14, 9.4, 4, 1, 1.2, '#a8674a', 'brick'); k.deco(-9.5, 1.14, 9.4, 3.7, .7, .9, '#4aa83f', 'ground');
    k.lamp(6.6, 24.2); k.lamp(-6.6, 8); k.tree(-9, 25.6); k.tree(-25, 26.4); k.tree(27.4, 26.6);
    k.barrier(-1, 26.4, 'x', 3); k.barrier(0, 10.4, 'x', 2.6, '#f4843a', '#fbf8ef'); k.barrier(23.6, -1.6, 'z', 2.6); k.barrel(26.6, 8, '#2f78e6'); k.crate(9, .14, 26, 1.3); k.crate(10.4, .14, 26.3, 1.3); k.add(-13, .14, 25.6, 2.4, 1.5, 1.4, '#3f8a55', 'ribs');
    // hoogbouw rondom
    const F = ['#ef8f6d', '#f2cf87', '#8fc0de', '#c9b4e6', '#a5d6b2', '#e7e2d6'];
    for (let i = 0; i < 6; i++) { const h = [13, 21, 9, 17, 25, 12][i]; k.deco(-27.5 + i * 11, 0, 36.6, 10.8, h, 11, F[i], 'facade', { top: 'plain' }); k.deco(36.6, 0, -27.5 + i * 11, 11, [16, 11, 23, 12, 18, 14][i], 10.8, F[(i + 2) % 6], 'facade', { top: 'plain' }); }
  });
  // bus als dekking op het kruispunt
  k.add(0, .35, 0, 9, 2.4, 2.5, '#f7b51e', 'plain'); k.deco(0, 1.5, 0, 8.2, .8, 2.56, '#2b3d50'); k.deco(0, 2.75, 0, 9, .12, 2.5, '#fbf8ef'); k.deco(0, .95, 0, 9.04, .2, 2.56, '#e2452f'); for (const x of [-3, 3]) k.add(x, 0, 0, 1, .9, 2.4, '#1d1e22');
  k.ring(H, 4.4, ['#e7e2d6', '#d8d1c1'], 'brick', 10, '#8a8f97');
  return { id: 'city', name: 'Crosstown', desc: 'Streets, shops and open rooftops', half: H, items: k.items, props: k.props, zoneA: [0, 26.5], zoneR: [27, 2.6],
    lobby: { x: -5.5, z: 13, yaw: 2.9 }, ambient: 'city', step: 'stone',
    sky: { top: '#4a92e0', low: '#ffe6cf', glow: '#ffc88a', clouds: .48 }, fog: ['#eadacb', 40, 210], light: { sky: '#cfdcf5', ground: '#a08a78', hemi: 2.45, sun: '#ffdcae', power: 4.2, dir: [.75, .7, -.35] } };
}

/* ============ 3. Trainingsbasis ============ */
function base() {
  const k = new Kit(), H = 30;
  k.floor(0, 0, 240, 240, '#7f98a3', 'ground'); k.floor(0, 0, 60, 60, '#a4aeb3', 'metal', .01);
  k.half(a => {
    const T = a ? '#19a7e0' : '#ff5a36', G = a ? '#6fe3ff' : '#ffb08f';
    k.floor(0, 26, 56, 6, a ? '#6f93a6' : '#b08a80', 'metal', .02); k.floor(0, 14, 1.2, 18, '#f4c22b', 'plain', .02);
    // hangar
    const hx = -18, hz = 16;
    k.house(hx, hz, 19, 12, { h: 5, c: '#e8ebec', roof: '#55646d', tex: 'ribs', base: T, parapet: 0, doors: { n: [[-1, 6, 4]], e: [[1, 3, 3]], s: [[4, 3, 3]] }, win: { w: [-2, 2] }, trim: T });
    k.deco(hx, 4.7, hz - 6.1, 19, .2, .1, G, 'glow'); k.deco(hx + 9.7, 3.6, hz, .1, .16, 11, G, 'glow');
    k.crate(-24, 0, 19.4, 1.5, '#6d8f5a'); k.crate(-22.4, 0, 19.6, 1.5, '#6d8f5a'); k.crate(-23.3, 1.5, 19.5, 1.3, '#6d8f5a'); k.add(-17, 0, 15.5, 4.2, 1.2, 2.2, '#55646d', 'metal'); k.deco(-17, 1.2, 15.5, 3.4, .08, 1.4, G, 'glow'); k.add(-12.4, 0, 19.6, 1.4, 2.4, 1.4, '#55646d', 'metal'); k.barrel(-25.6, 13, T);
    // laboratorium met dak
    k.house(18, 17.5, 12, 9, { c: '#d3dadd', roof: '#7b8a92', tex: 'metal', base: '#39464e', doors: { n: [[2.6, 2.8]], w: [[0, 2.8]], e: [[1.6, 2.6]] }, win: { n: [-3.4, -.4], s: [-2, 2] }, gap: { s: [[-3.6, 2.2]] }, trim: T });
    k.stairs(20.8, 23.1, -1, 0, 2, 3.5, '#6b7981', 'metal', .5); k.add(14.5, 3.2, 23.1, 2.6, .3, 2, '#6b7981', 'metal'); k.add(14.4, 3.2, 22.05, 2.2, .3, .4, '#6b7981', 'metal'); k.add(13.4, 0, 24, .25, 3.2, .25, '#39464e');
    k.add(18, 0, 17, 1.2, 2.6, 1.2, T); k.deco(18, 2.6, 17, .7, .4, .7, G, 'glow'); k.add(21.6, 0, 19.6, 2.6, 1.1, .9, '#55646d', 'metal'); k.add(15, 3.5, 16.4, 2.4, 1.1, 1.4, '#55646d', 'metal'); k.add(21, 3.5, 18.4, 1.4, 1.1, 2.4, '#55646d', 'metal');
    // containers
    k.container(-6.2, 10.4, T, 'z', 6.5); k.container(9.6, 8.6, '#e9b52a', 'x', 6.5); k.container(9.8, 8.6, '#4f8f6a', 'x', 5, 2.76, false); k.container(24.6, 7, '#4f8f6a', 'z', 6, 0, false); k.container(-24, 4.6, '#e9b52a', 'x', 5, 0, false);
    // dekking
    k.barrier(2.6, 13, 'x', 3, '#dfe4e6', T); k.barrier(-1.4, 20.4, 'x', 3, '#dfe4e6', T); k.barrier(6.6, 18.6, 'z', 3, '#dfe4e6', T); k.barrier(-14.4, 5.6, 'x', 3, '#dfe4e6', T); k.barrier(18, 3.8, 'x', 3, '#dfe4e6', T); k.barrel(4.8, 24.4, T); k.barrel(5.7, 24.7, '#f4c22b'); k.crate(-4.2, 0, 25.4, 1.4, '#6d8f5a'); k.barrel(-28, 8, '#f4c22b');
    // loopbrug
    k.stairs(20.4, 0, -1, 0, 2.6, 3.15, '#6b7981', 'metal'); k.add(9.4, 2.85, 0, 11.4, .3, 2.6, '#8a979e', 'metal');
    k.wall('x', 1.2, 4.2, 15, .95, { y: 3.15, c: T, t: .12, op: [[9, 1.6, 0, 9]] }); k.wall('x', -1.2, 4.2, 15, .95, { y: 3.15, c: T, t: .12, op: [[12.4, 1.6, 0, 9]] });
    k.add(9.4, 0, 0, .8, 2.85, .8, '#39464e'); k.deco(9.4, 2.7, 1.32, 11.4, .1, .06, G, 'glow');
    // buiten
    k.deco(-38, 0, 14, 10, 9, 20, '#8aa0a8', 'ribs'); k.deco(-36, 0, -12, 6, 16, 6, '#d3dadd', 'metal'); k.deco(-36, 16, -12, 8, 1.4, 8, T); k.deco(10, 0, 39, 30, 7, 10, '#74898f', 'ribs'); k.deco(-20, 0, 42, 16, 14, 14, '#5f7a58', 'ground');
  });
  // commandotoren midden
  for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) k.add(x, 0, z, 1, 2.85, 1, '#39464e', 'metal');
  k.add(0, 2.85, 0, 7.8, .3, 7.8, '#8a979e', 'metal'); k.add(0, 0, 0, 2.2, 2.85, 2.2, '#e8ebec', 'metal'); k.add(0, 3.15, 0, 1.6, 2.4, 1.6, '#e8ebec', 'metal'); k.deco(0, 5.55, 0, .3, 5, .3, '#39464e'); k.deco(0, 8.6, 0, 3, 1.2, .3, '#f4c22b'); k.deco(0, 4.3, 0, 1.64, .3, 1.64, '#9ff2ff', 'glow');
  for (const s of [-1, 1]) { k.wall('x', s * 3.75, -3.9, 3.9, 1, { y: 3.15, c: '#39464e', t: .25 }); for (const z of [-2.6, 2.6]) k.wall('z', s * 3.75, z - 1.1, z + 1.1, 1, { y: 3.15, c: '#39464e', t: .25 }); }
  k.ring(H, 5, ['#c9d1d4', '#b7c1c5'], 'metal', 6, '#f4c22b');
  return { id: 'base', name: 'Outpost Zero', desc: 'Hangars, containers and a catwalk', half: H, items: k.items, props: k.props, zoneA: [0, 26.5], zoneR: [27, 2.8],
    lobby: { x: 8.6, z: 23.6, yaw: 2.7 }, ambient: 'hum', step: 'metal',
    sky: { top: '#3f6f9e', low: '#cfe4ea', glow: '#e8f6ff', clouds: .6 }, fog: ['#cadde3', 40, 210], light: { sky: '#d6ebf5', ground: '#7d8a90', hemi: 2.62, sun: '#fff6e6', power: 3.8, dir: [-.6, .85, .4] } };
}

/* ============ 4. Woestijn ============ */
function desert() {
  const k = new Kit(), H = 30, A = ['#e0a868', '#d9975a', '#eec08a'];
  k.floor(0, 0, 66, 66, '#e2b272', 'ground'); k.floor(0, 0, 60, 60, '#e8bd80', 'ground', .01);
  const rock = (x, z, w, h, d, solid = true) => { const c = ['#c96f3c', '#b85f32', '#d88249'], n = Math.max(2, Math.round(h / 1.3)); for (let i = 0; i < n; i++) { const f = 1 - i / n * .5; k.add(x + (i % 2) * .22, i * h / n, z - (i % 3) * .18, w * f, h / n + .01, d * f, c[i % 3], 'ground', { solid }); } };
  const cactus = (x, z, h = 2.4) => { k.add(x, 0, z, .5, h, .5, '#4d9145'); k.deco(x + .55, h * .45, z, .6, .32, .32, '#4d9145'); k.deco(x + .75, h * .45, z, .32, 1, .32, '#4d9145'); k.deco(x - .5, h * .6, z, .5, .3, .3, '#4d9145'); k.deco(x - .66, h * .6, z, .3, .8, .3, '#4d9145'); };
  const stall = (x, z, c) => { for (const i of [-1.5, 1.5]) for (const j of [-.9, .9]) k.add(x + i, 0, z + j, .14, 2.4, .14, '#7a5230'); k.add(x, 0, z, 3, .95, 1.2, '#c98d4b', 'plank'); for (let i = 0; i < 4; i++) k.deco(x - 1.35 + i * .9, 2.4, z, .9, .12, 2.4, i % 2 ? '#fbf3df' : c); };
  k.half(a => {
    const T = a ? '#2c86c9' : '#d8432e';
    k.floor(0, 26.5, 50, 5, '#d9a562', 'ground', .02); k.floor(0, 13, 6, 26, '#f0cd98', 'ground', .02);
    // woning met dak
    k.house(-17, 16, 12, 9, { c: A[2], roof: A[1], tex: 'plain', base: T, doors: { n: [[2, 2.6]], e: [[.6, 2.6]], w: [[-1, 2.6]] }, win: { n: [-2.6], s: [-3, 0, 3] }, gap: { n: [[-4, 2.2]] }, trim: '#a5653a' });
    k.stairs(-14.6, 10.3, -1, 0, 2, 3.5, A[1], 'plain', .55); k.add(-21.2, 3.2, 10.3, 2.4, .3, 2, A[1]); k.add(-21, 3.2, 11.3, 2.2, .3, .3, A[1]); k.add(-22.2, 0, 9.5, .3, 3.2, .3, '#7a5230');
    for (let i = -4; i <= 4; i += 2) k.deco(-17 + i, 2.9, 20.7, .24, .24, .5, '#7a5230');
    k.add(-18.6, 0, 17.6, 3, 1, 1.2, '#c98d4b', 'plank'); k.crate(-13.6, 0, 19, 1.2); k.add(-17.4, 3.5, 15.4, 3, 1.1, .8, A[0]); k.crate(-13, 3.5, 18.6, 1.1);
    // poorthuis met verdieping
    k.house(17.5, 17.5, 13, 8.4, { floors: 2, c: A[0], c2: A[2], roof: A[1], base: '#a5653a', doors: { n: [[-3.4, 2.8]], w: [[0, 2.6]], e: [[1.2, 2.6]] }, up: { s: [[3.6, 2.4]] }, win: { n: [0, 3.4, -3.4], w: [0], e: [1.2], s: [-3, 0] }, trim: '#a5653a' });
    k.stairs(13.4, 22.9, 1, 0, 2, 3.5, A[1], 'plain', .55); k.add(20.7, 3.2, 22.9, 3.6, .3, 2, A[1]); k.add(22.3, 0, 23.7, .3, 3.2, .3, '#7a5230'); k.wall('x', 23.8, 18.9, 22.5, 1, { y: 3.5, c: A[1], t: .2 });
    k.add(19.6, 0, 17.6, 2.8, 1.1, .9, '#c98d4b', 'plank'); k.add(15, 3.5, 17, .9, 1.1, 2.6, T); k.add(20.4, 3.5, 16.4, 2.4, 1.1, .8, T);
    // binnenplaatsmuren met poorten
    k.wall('x', 7.4, -8, 8, 3, { c: A[2], cap: A[1], op: [[0, 3.4, 0, 2.5], [-5.6, 1.6, 1.05, 2.1], [5.6, 1.6, 1.05, 2.1]] });
    k.wall('z', 7.7, -2.4, 7.1, 3, { c: A[2], cap: A[1], op: [[3.6, 2.8, 0, 2.4]] });
    k.wall('x', 5, 13.4, 21, 2.6, { c: A[0], cap: A[1], op: [[18.4, 2.6, 0, 9]] });
    k.wall('z', -25, -4, 6, 1.15, { c: A[0], op: [[1, 2.4, 0, 9]] });
    // dekking
    stall(11.4, 1, T); stall(-4.6, 13.4, a ? '#f5b52c' : '#27a58e'); k.crate(4.6, 0, 12.6, 1.3); k.crate(5.9, 0, 12.9, 1.3); k.crate(5.2, 1.3, 12.7, 1.1); k.barrel(3.4, 17.4, T); k.add(-1.2, 0, 19.4, 4.4, 1.1, .9, '#d8c29a', 'ground'); k.add(9.4, 0, 25.4, 3, 1.1, .9, '#d8c29a', 'ground'); k.add(-11.5, 0, 3.6, .9, 1.1, 3.4, '#d8c29a', 'ground');
    rock(-7.6, 24, 3, 2.8, 2.6); rock(26, 11.6, 3.6, 4, 4); rock(-19, 3.4, 3.4, 2.2, 3); cactus(-9.6, 17.6); cactus(24.6, 25.8, 2); cactus(-26.6, 23.6, 2.8); cactus(3, 4.8, 1.6);
    // tafelbergen
    for (const [x, z, w, h, d] of [[-42, 10, 16, 14, 22], [-20, 46, 24, 18, 18], [16, 44, 26, 10, 14], [40, 24, 14, 20, 16]]) rock(x, z, w, h, d, false);
  });
  // put in het midden
  for (const [x, z, w, d] of [[0, 1.5, 3.6, .6], [0, -1.5, 3.6, .6], [1.5, 0, .6, 2.4], [-1.5, 0, .6, 2.4]]) k.add(x, 0, z, w, 1.1, d, '#b88a5a', 'brick');
  k.add(0, 0, 0, 2.4, .6, 2.4, '#2f9fc4'); for (const x of [-1.5, 1.5]) k.add(x, 1.1, 0, .22, 1.6, .22, '#7a5230'); k.deco(0, 2.7, 0, 4, .2, 3, '#d8432e', 'plank'); k.deco(0, 2.9, 0, 2.6, .2, 2, '#d8432e', 'plank');
  k.ring(H, 5, ['#d9975a', '#cf8a4e', '#e0a868'], 'ground', 6, '#b8703c');
  return { id: 'desert', name: 'Dustfall', desc: 'Clay houses, archways and red rock', half: H, items: k.items, props: k.props, zoneA: [0, 26.5], zoneR: [26, 2.8],
    lobby: { x: 1.5, z: 15, yaw: 2.7 }, ambient: 'wind', step: 'sand',
    sky: { top: '#3d9be6', low: '#fdf0d2', glow: '#ffd488', clouds: .3 }, fog: ['#eedcc0', 40, 210], terrain: { c1: '#e6bd84', c2: '#d9a86c', tex: 'ground', rise: .07 }, light: { sky: '#d9e6f7', ground: '#c08c58', hemi: 2.36, sun: '#ffe2b0', power: 4.6, dir: [-.5, .8, -.55] } };
}

const build = { arena, city, base, desert }, done = {};
export const MAP_IDS = ['arena', 'city', 'base', 'desert'];
export const getMap = id => done[id] || (done[id] = build[id]());

// bovenaanzicht als canvas; dient als menuplaatje en als radarkaart
const shots = {}, WOOD = { osb: '#cf9f5f', pine: '#e8c48a', ply: '#d9b27a', mud: '#3a3833' };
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

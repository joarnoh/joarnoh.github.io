// The player's own forearms: bare skin with muscle, tendons, veins and hair below a rolled sleeve, or a long sleeve with real creases.
import * as THREE from '../lib/three.module.min.js';
import { mirrored } from './guns.js';
import { rgb } from './geom.js';
import { normalFrom, wrap } from './textures.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (x, w) => Math.exp(-(x * x) / (w * w)), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// half width and half height of the forearm, from the wrist (0) to past the elbow, in metres
const KEY = [[-.02, .0245, .0180], [.02, .0265, .0195], [.045, .0268, .0205], [.08, .0315, .0258], [.12, .0385, .0325], [.165, .0430, .0378], [.21, .0445, .0402], [.27, .0430, .0410], [.36, .0470, .0460], [.60, .0540, .0540]];
const width = z => { let i = 0; while (i < KEY.length - 2 && z > KEY[i + 1][0]) i++; const [a, b] = [KEY[i], KEY[i + 1]], P = KEY[Math.max(0, i - 1)], Q = KEY[Math.min(KEY.length - 1, i + 2)], h = b[0] - a[0], t = clamp((z - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return [1, 2].map(k => { const m0 = (b[k] - P[k]) / (b[0] - P[0] || 1) * h, m1 = (Q[k] - a[k]) / (Q[0] - a[0] || 1) * h; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1; }); };
// thumb side is -x, palm side is -y; q runs round the arm. What lies under the skin:
function flesh(q, z) {
  let h = .0030 * bell(z - .040, .013) * bell(turn(q - .62), .40); // knob of the ulna
  h += .0042 * bell(z - .165, .062) * bell(turn(q - 2.45), .52) + .0030 * bell(z - .15, .055) * bell(turn(q - 1.15), .34) + .0034 * bell(z - .170, .055) * bell(turn(q + 1.05), .55); // muscles on the thumb side, the back and the palm side
  h -= .0020 * bell(z - .15, .065) * (bell(turn(q - 1.78), .17) + bell(turn(q - .42), .15) + .8 * bell(turn(q + 2.5), .2)); // grooves between them
  h += sst(.018, .035, z) * sst(.115, .06, z) * (.0014 * bell(turn(q + 1.42), .10) + .0012 * bell(turn(q + 1.80), .09) + .0007 * bell(turn(q - 1.5), .09)); // tendons near the wrist
  return h;
}
// creases: short folds that start, deepen and die out again
function folds(seed, n, z0, z1, amp) { const R = seeded(seed), L = []; for (let i = 0; i < n; i++) L.push([R() * TAU, z0 + (z1 - z0) * Math.pow(R(), .8), (R() - .5) * 1.1, .020 + R() * .034, amp * (.45 + R() * .75), .0045 + R() * .0045]); return L; }
const crease = (L, q, z, r) => { let h = 0; for (const [a, c, s, l, k, w] of L) { const u = turn(q - a) * r, v = z - c, ca = Math.cos(s), sa = Math.sin(s), x = u * ca + v * sa, y = v * ca - u * sa + x * x * 5; if (Math.abs(x) > l * 2 || Math.abs(y) > w * 5) continue; const e = bell(x, l); h += k * e * (bell(y, w) - .62 * bell(y - w * 1.75, w * 1.05)); } return h; };

const geos = {};
export function foreGeo(side, shirt, band, glove, roll) {
  const key = [side, shirt, band, glove, roll].join(); if (geos[key]) return geos[key];
  const s = side === 'left' ? -1 : 1, p = [], u = [], c = [], G = [[], [], []], C = rgb(shirt).map(v => v * 1.32), GL = rgb(glove), B = rgb(band || shirt), nu = 60;
  // a surface that goes round the arm: rows of [z, radius outside the skin(q), colour(q)]
  const tube = (g, rows, sk = 1) => { const o = p.length / 3; for (const [z, f, col] of rows) { const [a, b] = width(z); for (let i = 0; i <= nu; i++) { const q = i / nu * TAU, h = f(q % TAU) + (sk ? flesh(q % TAU, z) * sk : 0), k = col(q % TAU); p.push(s * Math.cos(q) * (a + h), Math.sin(q) * (b + h), z); u.push(i / nu, z / .25); c.push(k[0], k[1], k[2]); } } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++) { const m = o + j * (nu + 1) + i, n = m + nu + 1; s > 0 ? G[g].push(m, m + 1, n + 1, m, n + 1, n) : G[g].push(m, n + 1, m + 1, m, n, n + 1); } };
  const mul = (k, v) => k.map(x => x * v), rows = (z0, z1, d, f) => { const n = Math.max(1, Math.round((z1 - z0) / d)), L = []; for (let i = 0; i <= n; i++) L.push(f(z0 + (z1 - z0) * i / n)); return L; };
  // glove cuff: padded edge, pull strap in the colour of the team
  const edge = (z, a, b, h) => h * Math.sqrt(Math.max(0, Math.min(1, (z - a) / .0035))) * Math.sqrt(Math.max(0, Math.min(1, (b - z) / .0035)));
  if (roll) { const a = -.004, b = .0275, D = mul(GL, .62), ST = [.018, .018, .020]; tube(2, [[a, () => -.004, () => mul(D, .4)], ...rows(a, b, .0018, z => [z, q => .0002 + edge(z, a, b, .0033) + (z > .006 && z < .020 ? .0016 : 0) + (z > .006 && z < .020 && Math.abs(turn(q - 1.5)) < .75 ? .0010 : 0), q => { const t = Math.abs(turn(q - 1.5)), st = Math.abs(z - .024) < .0008 && Math.sin(q * 70) > 0; return z > .006 && z < .020 ? t < .32 && z > .008 && z < .018 ? mul(B, .85) : ST : st ? mul(GL, 1.25) : D; }]), [b, () => -.003, () => mul(D, .25)]], .5); }
  const FO = folds(side === 'left' ? 71 : 23, roll ? 26 : 34, roll ? .235 : .055, .40, roll ? .0050 : .0046), FC = folds(side === 'left' ? 9 : 5, 7, .19, .222, .0016);
  const slack = (q, z) => .0022 * Math.sin(q * 2 + z * 17) + .0016 * Math.sin(q * 3 - z * 29 + 1);
  const shade = h => clamp(1 + h * 62, .46, 1.12);
  if (roll) {
    // bare arm; darker where the cuff and the sleeve lie against it
    tube(1, rows(.016, .215, .0035, z => [z, () => 0, () => mul([1, 1, 1], .50 + .50 * sst(.0275, .036, z) * sst(.192, .172, z))]));
    // sleeve turned up twice: the inside of the cloth is paler
    const P = mul(C, 1.16), z0 = .186, turnUp = (a, b, h, t) => { tube(0, [[a + .010, () => .0004, () => mul(P, .16)], [a + .002, () => h * .35, () => mul(P, .3)], ...rows(a, b, .0022, z => [z, q => { const w = crease(FC, q, z, .042); return h * .5 + edge(z, a, b, h * .5) + w + .0008 * Math.sin(q * 3 + t); }, q => { const w = crease(FC, q, z, .042), st = Math.abs(z - a - .005) < .0009; return mul(P, shade(w * 1.6) * (st ? .72 : 1) * (.62 + .38 * sst(a, a + .004, z) * sst(b, b - .003, z))); }]), [b, () => .004, () => mul(P, .25)]], .7); };
    turnUp(z0, z0 + .030, .0115, 0); turnUp(z0 + .025, z0 + .046, .0105, 2);
  }
  const S0 = roll ? .226 : .012, body = z => [z, q => { const g = roll ? sst(.222, .27, z) : sst(.046, .085, z); return (roll ? .0075 : .0052) + g * (.0062 + slack(q, z) + crease(FO, q, z, .044)); }, q => { const g = roll ? sst(.222, .27, z) : sst(.046, .085, z), h = g * (crease(FO, q, z, .044) + slack(q, z) * .5); return mul(C, shade(h)); }];
  if (!roll) { // cuff with two rows of stitching and a tab
    const a = -.002, b = .046; tube(0, [[a + .014, () => -.002, () => mul(C, .10)], [a + .002, () => .0030, () => mul(C, .3)], ...rows(a, b, .0019, z => [z, q => .0040 + edge(z, a, b, .0030) + .0006 * Math.sin(q * 3 + 1) + (z > .010 && z < .032 && turn(q - 1.2) > -.8 && turn(q - 1.2) < .6 ? .0016 : 0), q => { const d = turn(q - 1.2), tab = z > .010 && z < .032 && d > -.8 && d < .6, st = Math.abs(z - .0055) < .0009 || Math.abs(z - .0400) < .0009; return tab && d > .28 ? mul(B, .8) : mul(C, (st ? .66 : tab ? .84 : .95) * (.6 + .4 * sst(a, a + .004, z) * sst(b, b - .004, z))); }]), [b, () => .003, () => mul(C, .3)]], .6);
  }
  tube(0, [...rows(roll ? S0 : .042, .36, .0036, body), ...rows(.372, .58, .016, body)], .8);
  // a plain field watch on the left arm, just behind the glove
  if (roll && s < 0) {
    const zc = .062, K = [.022, .023, .024], w = .0105; tube(2, [[zc - w, () => -.001, () => mul(K, .4)], ...rows(zc - w, zc + w, .0021, z => [z, q => edge(z, zc - w, zc + w, .0026) + (Math.abs(Math.sin(q * 17)) > .93 ? -.0005 : 0), () => K]), [zc + w, () => -.001, () => mul(K, .4)]]);
    const top = width(zc)[1] + .0012, box = (list, col) => { const o = p.length / 3, n = 40; list.forEach(([y, hx, hz], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, e = 4.5, ca = Math.cos(a), sa = Math.sin(a), r = Math.pow(Math.abs(ca) ** e + Math.abs(sa) ** e, -1 / e); p.push(s * ca * r * hx, top + y, zc + sa * r * hz); u.push(i / n, j * .1); c.push(...col[j]); } }); for (let j = 0; j < list.length - 1; j++) for (let i = 0; i < n; i++) { const m = o + j * (n + 1) + i, q = m + n + 1; s > 0 ? G[2].push(m, q + 1, m + 1, m, q, q + 1) : G[2].push(m, m + 1, q + 1, m, q + 1, q); } };
    const M = [.055, .057, .056], GX = [.008, .012, .011]; box([[-.004, .0175, .0195], [.004, .0190, .0210], [.0085, .0190, .0210], [.0103, .0172, .0190], [.0103, .0150, .0168]], [K, M, M, M, M]); box([[.0103, .0150, .0168], [.0088, .0142, .0160]], [M, GX]); box([[.0088, .0142, .0160], [.0089, .0001, .0001]], [GX, GX]);
    // digits
    const seg = (x, z, hx, hz) => { const o = p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + i * hx, top + .0092, zc + z + j * hz); u.push(0, 0); c.push(.30, .42, .33); } G[2].push(o, o + 2, o + 1, o, o + 3, o + 2); }, DG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 4: 'fgbc', 7: 'abc' };
    [1, 0, 4, 2].forEach((d, i) => { const x = -.0092 + i * .0056 + (i > 1 ? .0018 : 0), w1 = .0016, h1 = .0026; for (const k of DG[d]) { const [dx, dz, H] = { a: [0, -2 * h1, 1], g: [0, 0, 1], d: [0, 2 * h1, 1], b: [w1, -h1, 0], c: [w1, h1, 0], e: [-w1, h1, 0], f: [-w1, -h1, 0] }[k]; H ? seg(x + dx, dz, w1 * .85, .00038) : seg(x + dx, dz, .00038, h1 * .85); } }); for (const z of [-.0015, .0015]) seg(.0024, z, .00045, .00045);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', p, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); const ix = []; G.forEach((L, i) => { if (L.length) g.addGroup(ix.length, L.length, i); for (const v of L) ix.push(v); }); g.setIndex(ix); g.computeVertexNormals();
  // no visible seam where a tube closes
  { const N = g.attributes.normal, m = new Map(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { if (u[i * 2] !== 0 && u[i * 2] !== 1) continue; const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e5)).join(), o = m.get(k); if (o === undefined) m.set(k, i); else { const x = N.getX(i) + N.getX(o), y = N.getY(i) + N.getY(o), z = N.getZ(i) + N.getZ(o), l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l, z / l); N.setXYZ(o, x / l, y / l, z / l); } } }
  return geos[key] = g;
}

/* ---- materials ---- */
const field = (n, cells, R) => { const g = new Float32Array(cells * cells).map(() => R()), o = new Float32Array(n * n), sm = v => v * v * (3 - 2 * v); for (let y = 0; y < n; y++) { const fy = y / n * cells, y0 = fy | 0, ty = sm(fy - y0), y1 = (y0 + 1) % cells; for (let x = 0; x < n; x++) { const fx = x / n * cells, x0 = fx | 0, tx = sm(fx - x0), x1 = (x0 + 1) % cells, a = g[y0 * cells + x0], b = g[y0 * cells + x1], q = g[y1 * cells + x0], d = g[y1 * cells + x1]; o[y * n + x] = a + (b - a) * tx + (q - a) * ty + (a - b - q + d) * tx * ty; } } return o; };
const page = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const image = c => { const t = wrap(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t; };
let sk = null, pr = null;
function skinMaps() { // u runs round the arm, v along it (25 cm a tile)
  if (sk) return sk; const n = 512, R = seeded(4711), [a, g] = page(n), [b, h] = page(n), F1 = field(n, 5, R), F2 = field(n, 14, R), F3 = field(n, 60, R), F4 = field(n, 170, R), im = g.createImageData(n, n), hm = h.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const r = (F1[i] - .5) * .10 + (F2[i] - .5) * .09, m = (F3[i] - .5) * .055 + (F4[i] - .5) * .06, d = im.data, o = i * 4; d[o] = 200 * (1 + m + r * .25); d[o + 1] = 203 * (1 + m - r * .75); d[o + 2] = 208 * (1 + m - r * .85); d[o + 3] = 255; const k = 138 + (F3[i] - .5) * 9 + (F4[i] - .5) * 32; hm.data[o] = hm.data[o + 1] = hm.data[o + 2] = k; hm.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0); const at = (q, z) => [q / TAU * n, n - z / .25 * n], over = (c, f) => { for (const o of [-n, 0, n]) { c.save(); c.translate(o, 0); f(c); c.restore(); } };
  // tanned, and dirty from the field: smears of dust and mud
  for (let i = 0; i < 26; i++) { const x = R() * n, y = R() * n, r = 10 + R() * 34, k = .05 + R() * .12, a = R() * 3; over(g, c => { c.filter = 'blur(5px)'; c.fillStyle = `rgba(84,62,42,${k})`; c.beginPath(); c.ellipse(x, y, r, r * (.25 + R() * .4), a, 0, 7); c.fill(); c.filter = 'none'; }); }
  // creases in the skin, close together at the wrist
  for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, l = 4 + R() * 11, t = (R() < .5 ? .5 : -.5) + (R() - .5) * .4; over(h, c => { c.strokeStyle = 'rgba(95,95,95,.20)'; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); }); }
  // veins: they rise, fork and sink away again
  const vein = (q, z, dq, len, w, depth) => { const P = [at(q, z)]; let t = 0; const N = 22; for (let i = 1; i <= N; i++) { t += (R() - .5) * .10; q += dq / N + t * .10; z += len / N; P.push(at(q, z)); if (depth && i === (N * .45 | 0)) vein(q, z, dq * -.9 + .35, len * .5, w * .72, 0); } const line = (c, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.beginPath(); P.forEach((e, i) => i ? c.lineTo(...e) : c.moveTo(...e)); c.stroke(); }; over(h, c => { c.filter = 'blur(2px)'; line(c, 'rgba(205,205,205,.42)', w); c.filter = 'none'; }); over(g, c => { c.filter = 'blur(2.5px)'; line(c, 'rgba(120,138,150,.20)', w * 1.15); c.filter = 'none'; }); };
  vein(1.9, .03, .55, .16, 7, 1); vein(1.25, .035, -.35, .15, 6, 1); vein(2.75, .03, .25, .15, 6.5, 1); vein(-1.2, .03, .2, .14, 4.5, 1); vein(.35, .05, .3, .12, 5, 0);
  for (let i = 0; i < 90; i++) { const x = R() * n, y = R() * n, r = .7 + R() * R() * 2.2, k = .10 + R() * .22; over(g, c => { c.fillStyle = `rgba(120,66,40,${k})`; c.beginPath(); c.ellipse(x, y, r, r * .85, 0, 0, 7); c.fill(); }); } // freckles
  // hair: thin, thickest on the back of the arm, lying towards the little finger
  for (let i = 0; i < 1500; i++) { const q = 1.35 + (R() + R() + R() - 1.5) * 2.0, z = .022 + R() * .23, [x, y] = at(q, z), l = 7 + R() * 13, t = 1.05 + (R() - .5) * .8 + (q - 1.3) * .22, bx = (R() - .5) * 4, k = .16 + R() * .34, ex = x - Math.cos(t) * l, ey = y + Math.sin(t) * l; over(g, c => { c.strokeStyle = `rgba(48,30,20,${k})`; c.lineWidth = .55 + R() * .35; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + bx, (y + ey) / 2 + bx, ex, ey); c.stroke(); }); }
  return sk = { map: image(a), normalMap: normalFrom(b, 1.5) };
}
function printMap() { // printed cloth with soft edges, faded and a little dusty; repeats without a seam
  if (pr) return pr; const n = 512, R = seeded(99), [a, g] = page(n), W = [field(n, 4, R), field(n, 9, R), field(n, 20, R)], V = [field(n, 5, R), field(n, 11, R), field(n, 24, R)], U = [field(n, 7, R), field(n, 16, R)], D = field(n, 200, R), E = field(n, 6, R), im = g.createImageData(n, n), d = im.data;
  for (let i = 0; i < n * n; i++) { const w = W[0][i] * .5 + W[1][i] * .33 + W[2][i] * .17, v = V[0][i] * .5 + V[1][i] * .33 + V[2][i] * .17, x = U[0][i] * .6 + U[1][i] * .4, k = [206, 208, 196]; const mix = (c, t) => { for (let j = 0; j < 3; j++) k[j] += (c[j] - k[j]) * t; }; mix([240, 236, 214], sst(.555, .575, v)); mix([150, 146, 126], sst(.545, .565, w)); mix([104, 98, 88], sst(.655, .672, x) * .95); const f = .93 + (D[i] - .5) * .16 + (E[i] - .5) * .12, o = i * 4; for (let j = 0; j < 3; j++) d[o + j] = k[j] * f; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); return pr = image(a);
}
const M = {};
export const armMats = () => Object.values(M).flatMap(q => [q.c, q.k, ...Object.values(q.s)]);
export function foreMats(wool, skin) {
  const cl = wool.uuid; if (!M[cl]) { const nm = wool.normalMap.clone(); nm.repeat.set(7, 5); nm.needsUpdate = true; M[cl] = { c: new THREE.MeshStandardMaterial({ vertexColors: true, map: printMap(), roughness: .96, normalMap: nm, normalScale: new THREE.Vector2(.42, .42) }), k: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), s: {} }; }
  const Q = M[cl], S = Q.s[skin] ||= new THREE.MeshStandardMaterial({ vertexColors: true, color: skin, ...skinMaps(), roughness: .56, normalScale: new THREE.Vector2(.9, .9), emissive: new THREE.Color(skin).multiply(new THREE.Color('#ff5a3c')), emissiveIntensity: .02 }); for (const m of [Q.c, S, Q.k]) if (!m.userData.env) { m.userData.env = 1; m.onBeforeCompile = mirrored; m.customProgramCacheKey = () => 'arm'; } return [Q.c, S, Q.k];
}

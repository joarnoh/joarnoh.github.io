// Wereld: opbouw van een map, botsingen, raycasts en het navigatienet voor bots.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';
import { surface, simple, air, scaleOf, flick, freeTextures, land, detail } from './textures.js';
import { buildProps, wind } from './props.js';
import { Weather } from './weather.js';
import { buildGlow } from './glow.js';
import * as snd from './audio.js';
import { makeSky, makeSun } from './sky.js';
import { WX } from './climate.js';
import { vn } from './earth.js';
import { solidify } from './props.js';
const T0 = w => w.map.earth.top;

const CH = 16, CELL = 4, STEP = .56;
const BULB = [[0, 0, 0], [.13, .02, .03], [-.13, -.02, -.03], [.03, .03, .13], [-.03, -.03, -.13]], cone = (d, x, y, z) => { const k = -(x * d[0] + y * d[1] + z * d[2]), t = Math.max(0, Math.min(1, (k - d[3] + .35) / .6)); return t * t * (3 - 2 * t); };
export const RADIUS = .36;

// Directions in four bytes, and on a phone the copy in the memory goes once the video card has its own
const gone = matchMedia('(pointer:coarse)').matches ? function () { this.array = new this.array.constructor(0); } : null;
function once(g) { const n = g.attributes.normal, N = n.count, d = new Int8Array(N * 4); for (let i = 0; i < N; i++) { d[i * 4] = Math.round(n.array[i * 3] * 127); d[i * 4 + 1] = Math.round(n.array[i * 3 + 1] * 127); d[i * 4 + 2] = Math.round(n.array[i * 3 + 2] * 127); } g.setAttribute('normal', new THREE.BufferAttribute(d, 4, true)); g.computeBoundingBox(); if (gone) for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(gone); }
const AIR = .2;
// the height of the sun belongs to the sky of the day, its direction to the map
const tilt = (d, el) => { if (!el) return d; const l = Math.hypot(d[0], d[2]) || 1, c = Math.cos(el / 57.3); return [d[0] / l * c, Math.sin(el / 57.3), d[2] / l * c]; };
export class World {
  constructor(map, low) { this.map = map; this.half = map.half; this.wide = map.wide || map.half; this.low = low; this.group = new THREE.Group(); for (const d of map.doors || []) if (!map.items.some(b => b.door === d)) map.items.push({ x: d.x, y: d.y || 0, z: d.z, w: d.ax === 'x' ? d.w : .08, h: 2.16, d: d.ax === 'x' ? .08 : d.w, c: '#7a5a3c', tex: 'plain', solid: true, hidden: true, snd: 'wood', door: d }); solidify(map); this.buildColliders(); for (let i = 0; i < (map.doors || []).length; i++) this.shut(i, false); }
  // a door is a block that can be taken away: open doors sink out of reach
  shut(i, on) { const d = this.map.doors[i], k = (this.doorI ||= this.map.doors.map(q => this.solids.findIndex(b => b.door === q)))[i] * 6; this.C[k + 1] = on ? d.y || 0 : -90; this.C[k + 4] = on ? (d.y || 0) + 2.16 : -88; this.solids[k / 6].snd = d.kind === 'steel' ? 'metal' : 'wood'; }
  // builds everything in small portions and reports how far it is (0 to 1)
  static *steps(map, gl, low, sky) {
    const w = new World(map, low); yield .02; for (const k of new Set(map.items.filter(b => !b.hidden).map(b => b.tex))) { if (k !== 'glow') surface(k, low); yield .06; }
    w.buildWater(); yield* w.buildProbes(); yield* w.buildMeshes(); w.buildLight(); yield .86; w.buildSky(gl, sky); yield .92; w.buildNav(); yield .98; w.weather = new Weather(w); w.group.add(w.weather.group); return w;
  }
  /* Puddles: low ground fills with water, less so under a roof; wheel tracks run across the yard and hold water too. */
  buildWater() { const EO = {};
    const [amount, seed] = this.map.water || [0, 1], n = 512, H = this.half + 6, W = this.water = new Float32Array(n * n), px = new Uint8Array(n * n * 4), roof = new Uint8Array(n * n); this.wH = H; const at = v => Math.max(0, Math.min(n - 1, Math.round((v + H) / (2 * H) * n)));
    for (const b of this.map.items) { if (b.y < 2 || b.rot || b.w < 2.4 || b.d < 2.4) continue; for (let j = at(b.z - b.d / 2 + .3); j < at(b.z + b.d / 2 - .3); j++) for (let i = at(b.x - b.w / 2 + .3); i < at(b.x + b.w / 2 - .3); i++) roof[j * n + i] = 1; }
    const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 7.3) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    const tracks = [[0, 1, 5.5, .11, 0], [1, 1, 4.5, .13, 2], [0, -1, 6, .09, 4]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i / n * 2 * H - H, z = j / n * 2 * H - H, f = vn(x * .16, z * .16) * .52 + vn(x * .37 + 9, z * .37) * .29 + vn(x * .9, z * .9 + 5) * .19; let low = (f - (1 - amount)) * 5.2, rut = 0, ridge = 0;
      for (const [ax, sg, A, w, o] of tracks) { const l = ax ? x : z, q = ax ? z : x, c = sg * ((ax ? this.half : this.wide) * .42) + Math.sin(l * w + o + seed) * A; for (const e of [-.78, .78]) { const d = Math.abs(q - c - e + (vn(l * .8, e * 9) - .5) * .16); rut = Math.max(rut, Math.max(0, 1 - d / .24)); ridge = Math.max(ridge, Math.max(0, 1 - Math.abs(d - .30) / .13)); } }
      low = Math.max(0, Math.min(1, low)); low = Math.max(low, rut * (.10 + .75 * Math.max(0, vn(x * .22 + 3, z * .22 + 8) - .30))); if (roof[j * n + i]) low *= .0; if (this.map.earth && Math.abs(x) < this.wide + 1) { const Q = this.map.earth.land.dig(x, z, EO); low = Q.d > -.1 || Q.f > .15 ? 0 : low * Math.min(1, -Q.d / .5); } W[j * n + i] = low; const hgt = Math.max(0, Math.min(1, .5 - rut * .34 + ridge * .20 - low * .25 + (vn(x * 2.2, z * 2.2) - .5) * .22)); px.set([low * 255, hgt * 255, roof[j * n + i] * 255, 255], (j * n + i) * 4);
    }
    const t = this.pud = new THREE.DataTexture(px, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  }
  // depth of the water at a place, 0 to 1
  depth(x, z) { const n = 512, H = this.wH, i = Math.round((x + H) / (2 * H) * n), j = Math.round((z + H) / (2 * H) * n); return i < 0 || j < 0 || i >= n || j >= n ? 0 : this.water[j * n + i]; }
  /* How open a spot is to the sky, on a coarse grid; makes rooms darker the deeper you go in. */
  *buildProbes() {
    const H = this.half + 2, n = this.pn = H * 2 + 1, hs = this.ph = [.4, 1.9, 4.2, 6]; this.probe = new Float32Array(n * n * 4).fill(1); this.pH = H; const o = new THREE.Vector3(), d = new THREE.Vector3(), D = []; for (let i = 0; i < 16; i++) { const y = .1 + .88 * (i + .5) / 16, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r + 1e-4, y, Math.sin(a) * r + 1e-4]); }
    for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { if (Math.abs(i - H) > this.wide + 1.5) continue; o.set(i - H + .013, hs[k], j - H + .017); if (this.ray(o, d.set(.001, 1, .001), 30).t >= 29.9) continue; let s = 0, w = 0; for (const [x, y, z] of D) { const v = .4 + y; w += v; if (this.ray(o, d.set(x, y, z), 26).t >= 25.9) s += v; } this.probe[(k * n + j) * n + i] = Math.min(1, s / w * 1.5); } if (j % 8 === 0) yield .06 + .16 * (k * n + j) / (n * 4); }
    this.lamps = (this.map.lamps || []).map(([x, y, z, c, i, r, f, dir], id) => { const q = rgb(c), C = this.C, L = []; for (let k = 0; k < this.n * 6; k += 6) if (C[k] < x + r && C[k + 3] > x - r && C[k + 2] < z + r && C[k + 5] > z - r) L.push(k); return { id, x, y, z, c: q, i, r: r * 1.15, f: f || 0, L, dir }; });
    { const px = new Float32Array(64 * 4 * 4); for (const l of this.lamps.slice(0, 64)) { px.set([l.x, l.y, l.z, l.r], l.id * 4); px.set([l.c[0] * l.i * 1.55, l.c[1] * l.i * 1.55, l.c[2] * l.i * 1.55, l.f], (64 + l.id) * 4); px.set(l.dir ? l.dir : [0, -1, 0, -2], (128 + l.id) * 4); } this.lampT = new THREE.DataTexture(px, 64, 4, THREE.RGBAFormat, THREE.FloatType); this.lampT.needsUpdate = true; land.uLT.value = this.lampT; }
  }
  open(x, y, z) {
    const n = this.pn, H = this.pH, u = Math.max(0, Math.min(n - 1.001, x + H)), v = Math.max(0, Math.min(n - 1.001, z + H)), hs = this.ph; let k = 0; while (k < 2 && y > hs[k + 1]) k++; const f = Math.max(0, Math.min(1, (y - hs[k]) / (hs[k + 1] - hs[k]))), i = u | 0, j = v | 0, a = u - i, b = v - j, P = this.probe, at = q => { const o = (q * n + j) * n + i; return (P[o] * (1 - a) + P[o + 1] * a) * (1 - b) + (P[o + n] * (1 - a) + P[o + n + 1] * a) * b; };
    return at(k) * (1 - f) + at(k + 1) * f;
  }
  // light of the lamps at a point: r, g, b and the share that flickers
  lamp(x, y, z, nx, ny, nz, out) {
    let r = 0, g = 0, b = 0, fl = 0, all = 0; for (const l of this.lamps) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) || .01, face = nx === null ? .6 : (dx * nx + dy * ny + dz * nz) / d; if (face <= 0) continue; const C = this.C, ix = d / (dx || 1e-6), iy = d / (dy || 1e-6), iz = d / (dz || 1e-6); let hit = false; const X = x + (nx || 0) * .03, Y = y + (ny || 0) * .03, Q = z + (nz || 0) * .03; for (const k of l.L) { const a = (C[k] - X) * ix, e = (C[k + 3] - X) * ix, c = (C[k + 1] - Y) * iy, f = (C[k + 4] - Y) * iy, p = (C[k + 2] - Q) * iz, q = (C[k + 5] - Q) * iz, m = Math.max(Math.min(a, e), Math.min(c, f), Math.min(p, q)), M = Math.min(Math.max(a, e), Math.max(c, f), Math.max(p, q)); if (m <= M && M > 0 && m < d - .3) { hit = true; break; } } const w = l.i * (hit ? .07 : 1) * (.25 + .75 * face) * (1 - (d2 / (l.r * l.r)) ** 2) ** 2 / (.42 + d2 * .46) * 1.55 * (l.dir ? cone(l.dir, dx / d, dy / d, dz / d) : 1); r += l.c[0] * w; g += l.c[1] * w; b += l.c[2] * w; all += w; fl += w * l.f; }
    out[0] = r; out[1] = g; out[2] = b; out[3] = all ? fl / all : 0; return out;
  }
  // how much of a lamp can be seen from a point: seven places on the lamp are tried, so edges of shadows are soft
  seen(l, x, y, z, nx, ny, nz) {
    const C = this.C, X = x + nx * .035, Y = y + ny * .035, Q = z + nz * .035; let n = 0; for (const [a, b, c] of BULB) { const dx = l.x + a - X, dy = l.y + b - Y, dz = l.z + c - Q, ix = 1 / (dx || 1e-6), iy = 1 / (dy || 1e-6), iz = 1 / (dz || 1e-6); let hit = false; for (const k of l.L) { const e = (C[k] - X) * ix, f = (C[k + 3] - X) * ix, g = (C[k + 1] - Y) * iy, h = (C[k + 4] - Y) * iy, p = (C[k + 2] - Q) * iz, q = (C[k + 5] - Q) * iz, m = Math.max(Math.min(e, f), Math.min(g, h), Math.min(p, q)), M = Math.min(Math.max(e, f), Math.max(g, h), Math.max(p, q)); if (m <= M && M > 0 && m < .93) { hit = true; break; } } if (!hit) n++; else if (!n && a === BULB[2][0]) return .05; }
    return .05 + .95 * n / BULB.length;
  }
  // the four lamps that matter most for a piece of the map
  best(b) { const R = []; for (const l of this.lamps) { const dx = Math.max(0, Math.abs(l.x - b.x) - b.w / 2), dy = Math.max(0, Math.abs(l.y - b.y - b.h / 2) - b.h / 2), dz = Math.max(0, Math.abs(l.z - b.z) - b.d / 2), q = dx * dx + dy * dy + dz * dz; if (q < l.r * l.r && l.id < 64) R.push([l.i / (.42 + q * .46), l, q]); } R.sort((p, q) => q[0] - p[0]); return R.slice(0, 4); }
  // tint for a loose object: sky light left over plus lamp light
  lumAt(x, y, z) { const o = .46 + .54 * this.open(x, y, z), L = this.lamp(x, y, z, null, 0, 0, TMP); return [o + L[0] * 1.9, o + L[1] * 1.9, o + L[2] * 1.9]; }

  /* Vlakken worden fijner verdeeld bij de randen; per punt wordt berekend hoeveel omgevingslicht er kan komen. */
  *buildMeshes() {
    const B = {}, V3 = THREE.Vector3, q = new THREE.Quaternion(), P = new V3(), N = new V3(), C = new V3(), ax = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
    const cuts = (L, fine, near) => { if (near && L > 1.4) return Array.from({ length: Math.ceil(L / .8) + 1 }, (_, i, n = Math.ceil(L / .8)) => i / n * L); if (fine) return Array.from({ length: Math.ceil(L / .5) + 1 }, (_, i, n = Math.ceil(L / .5)) => i / n * L); if (L < .5) return [0, L]; if (L < 1.4) return [0, L * .3, L * .7, L]; const o = [0, .18, .55], n = Math.max(1, Math.round((L - 1.1) / 1.3)); for (let i = 1; i < n; i++) o.push(.55 + (L - 1.1) * i / n); return [...o, L - .55, L - .18, L]; };
    const F = [['x', 1], ['x', -1], ['y', 1], ['y', -1], ['z', 1], ['z', -1]];
    // long pieces are cut up so that each chunk of the map can be skipped when it is off screen
    const parts = []; for (const b of this.map.items) { if (b.hidden) continue; const h = Math.abs(Math.sin(b.x * 12.98 + b.z * 78.2 + b.y * 3.7) * 43758.5) % 1, nx = b.w > 90 || b.rot ? 1 : Math.ceil(b.w / (b.fine ? 11 : 15)), nz = b.w > 90 || b.rot ? 1 : Math.ceil(b.d / (b.fine ? 11 : 15)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) parts.push(nx * nz === 1 ? { ...b, hash: h } : { ...b, hash: h, w: b.w / nx, d: b.d / nz, x: b.x - b.w / 2 + b.w * (i + .5) / nx, z: b.z - b.d / 2 + b.d * (j + .5) / nz }); }
    let count = 0; const CS = this.map.rooms ? 32 : CH, glowing = this.lamps.length > 0, LV = [0, 0, 0, 0], fineL = detail.lamps && glowing;
    for (const b of parts) {
      if (++count % 40 === 0) yield .22 + .56 * count / parts.length;
      const cell = b.w > 90 ? '' : '|' + Math.floor((b.x + 64) / CS) + '|' + Math.floor((b.z + 64) / CS), k = b.tex || 'plain', cy = b.y + b.h / 2, onGround = b.y <= .02, big = b.w > 90, dim = { x: b.w, y: b.h, z: b.d }, col = rgb(b.c), hash = b.hash;
      const long = b.w >= b.h && b.w >= b.d ? 'x' : b.h >= b.d ? 'y' : 'z', wood = k === 'pine' || k === 'old'; if (b.rot) q.setFromAxisAngle(ax[b.rot[0]], b.rot[1]); const LB = fineL ? this.best(b) : [], near = LB.length && LB[0][2] < 16 && !b.fine, IDS = [0, 1, 2, 3].map(i => LB[i] ? LB[i][1].id : 0);
      for (const [a, sg] of F) {
        if (a === 'y' && sg < 0 && onGround && !b.rot) continue; const tex = k === 'glow' ? k : a === 'y' && sg > 0 && b.top ? b.top : k === 'stud' ? 'plain' : a === 'y' && ['brick', 'facade', 'ribs', 'stucco', 'stone'].includes(k) ? (k === 'stucco' ? 'plaster' : k === 'stone' ? 'stone' : 'plain') : k, G = B[tex + cell] || (B[tex + cell] = { p: [], n: [], u: [], c: [], i: [], l: [], o: [], li: [], lv: [] }), S = scaleOf(tex);
        const u = a === 'x' ? 'z' : 'x', v = a === 'y' ? 'z' : 'y', cu = big || b.lite ? [0, dim[u]] : cuts(dim[u], b.fine, near), cv = big || b.lite ? [0, dim[v]] : cuts(dim[v], b.fine, near), base = G.p.length / 3, off = b.fine ? 0 : tex === 'osb' ? Math.round(hash * 9) * 1.22 : tex === 'pine' ? Math.round(hash * 40) * .15625 : tex === 'old' ? hash * 6.3 : 0;
        for (const t of cv) for (const s of cu) {
          P.set(0, 0, 0); P[a] = sg * dim[a] / 2; P[u] = s - dim[u] / 2; P[v] = t - dim[v] / 2; N.set(0, 0, 0); N[a] = sg; let lu = P[u], lv = P[v]; if (b.rot) { P.applyQuaternion(q); N.applyQuaternion(q); } P.x += b.x; P.y += cy; P.z += b.z;
          if (b.rot) { lu += b.x; lv += cy; } else { lu = P[u]; lv = P[v]; } let U = lu, W = lv; if (wood) { if (long === v) { U = lv; W = lu; } W = (long === v ? s : t) + off; if (W - off > .3) W = off + (W - off) % .625; U += hash * 3; } else U += off;
          G.p.push(P.x, P.y, P.z); G.n.push(N.x, N.y, N.z); G.u.push(U * S, W * S);
          const sk = tex === 'glow' || big ? 1 : this.open(P.x + N.x * .35, P.y + N.y * .2, P.z + N.z * .35), o = tex === 'glow' || big ? 1 : this.ambient(P, N) * (b.dim || 1) * (.37 + .63 * sk), m = .93 + .1 * Math.sin(P.x * .83 + P.y * 1.3 + 1) * Math.sin(P.z * .71 + P.y + 2), g = k === 'glow' ? 1 : (.3 + .7 * o) * m; let [r0, g0, b0] = col;
          if (tex === 'osb' && P.y < .62 && a !== 'y') { const w = (1 - P.y / .62) ** 1.6 * (.55 + .35 * Math.sin(P.x * 2.3 + P.z * 1.9)) * .9; r0 += (.1 - r0) * w; g0 += (.066 - g0) * w; b0 += (.042 - b0) * w; } if (b.grass) { const w = grassy(P.x, P.z, this.half); r0 += (b.grass[0] - r0) * w; g0 += (b.grass[1] - g0) * w; b0 += (b.grass[2] - b0) * w; }
          G.o.push(sk); G.c.push(r0 * g, g0 * g, b0 * g); if (glowing && tex !== 'glow') { this.lamp(P.x, P.y, P.z, N.x, N.y, N.z, LV); G.l.push(LV[0], LV[1], LV[2], LV[3]); }
          if (fineL) { G.li.push(IDS[0], IDS[1], IDS[2], IDS[3]); for (let i = 0; i < 4; i++) { const e = LB[i]; if (!e || tex === 'glow') { G.lv.push(0); continue; } const l = e[1], D2 = (l.x - P.x) ** 2 + (l.y - P.y) ** 2 + (l.z - P.z) ** 2; G.lv.push(D2 > l.r * l.r || (l.x - P.x) * N.x + (l.y - P.y) * N.y + (l.z - P.z) * N.z < -.3 ? 0 : this.seen(l, P.x, P.y, P.z, N.x, N.y, N.z)); } }
        }
        const nu = cu.length, flip = (a === 'x' ? -1 : a === 'y' ? -1 : 1) * sg < 0;
        for (let t = 0; t < cv.length - 1; t++) for (let s = 0; s < nu - 1; s++) { const A = base + t * nu + s, D = A + nu; flip ? G.i.push(A, D, A + 1, A + 1, D, D + 1) : G.i.push(A, A + 1, D, A + 1, D + 1, D); }
      }
    }
    for (const key in B) { const k = key.split('|')[0], G = B[key], g = new THREE.BufferGeometry(); for (const [n, d, w] of [['position', G.p, 3], ['normal', G.n, 3], ['uv', G.u, 2], ['color', G.c, 3], ['open', G.o, 1], ...(G.l.length ? [['lamp', G.l, 4]] : []), ...(G.li.length ? [['lampI', G.li, 4], ['lampV', G.lv, 4]] : [])]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, w)); g.setIndex(G.i); g.computeBoundingSphere(); once(g); const m = new THREE.Mesh(g, surface(k, this.low)); m.updateMatrix(); m.castShadow = m.receiveShadow = k !== 'glow'; m.matrixAutoUpdate = false; m.userData.tex = k; this.group.add(m); }
    if (this.map.earth) yield* this.buildEarth(this.map.earth);
    const L = [...(this.map.props || [])]; if (this.map.terrain) this.buildTerrain(this.map.terrain, L);
    if (this.map.tufts) { const F = this.map.rooms ? this.map.items.filter(b => b.floor && !b.fine) : [], paved = (x, z) => F.some(b => Math.abs(x - b.x) < b.w / 2 + .1 && Math.abs(z - b.z) < b.d / 2 + .1); const c = ['#c9c79a', '#a9b27a', '#d8cf9f', '#8f9c62']; for (let i = 0, n = 0; i < 9000 && n < this.map.tufts * (this.low ? .3 : 1); i++) { const x = (rnd() * 2 - 1) * (this.wide - .3), z = (rnd() * 2 - 1) * (this.half - .3), w = grassy(x, z, this.half, this.wide), near = !this.free(x, z, 0, .5, .45); if (rnd() > w * .8 + (near ? .3 : .015) || !this.free(x, z, 0, .5, .12) || paved(x, z)) continue; L.push({ t: 'tuft', x, y: 0, z, ry: rnd() * 6, s: .6 + rnd() * .8, sy: .7 + rnd() * .7, c: c[n++ % 4] }); } for (let i = 0; i < 260; i++) { const x = (rnd() * 2 - 1) * this.wide * .98, z = (rnd() * 2 - 1) * this.half * .98; if (this.free(x, z, 0, .3, .1) && !paved(x, z)) L.push({ t: 'rock', x, y: .01, z, ry: rnd() * 6, s: .03 + rnd() ** 4 * .13, c: '#b3a490' }); } }
    yield .8; buildProps(L, this.group, this.low, this); buildGlow(this);
  }
  /* The whole ground of a trench map is one closed skin: floor, walls and land above it. Points near an edge are moved exactly onto it, so edges are smooth in every direction. */
  *buildEarth(T) {
    const L = T.land, S = 4, M = 5, X0 = -L.wide - M, Z0 = -L.half - M, nx = (L.wide + M) * 2 * S, nz = (L.half + M) * 2 * S, col = rgb(T.c), U = scaleOf('mud'), n = (nx + 1) * (nz + 1), px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n), pd = new Float32Array(n), o = {};
    for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { let x = X0 + i / S, z = Z0 + j / S; const q = j * (nx + 1) + i; let d = L.dig(x, z, o).d; if (d > -.13 && d < .37) { const e = .04, gx = (L.dig(x + e, z).d - L.dig(x - e, z).d) / (2 * e), gz = (L.dig(x, z + e).d - L.dig(x, z - e).d) / (2 * e), l = Math.hypot(gx, gz); if (l > .5) { const to = (d < .13 ? 0 : .105) - d; x += gx / l * to; z += gz / l * to; d = d < .13 ? -.001 : .105; } } px[q] = x; pz[q] = z; pd[q] = d; py[q] = d <= 0 ? L.y(x, z) : L.y(x, z); if (d === -.001) { L.dig(x, z, o); py[q] = o.f - .02; } } if (j % 24 === 0) yield .78; }
    const P = new THREE.Vector3(), N = new THREE.Vector3(), LV = [0, 0, 0, 0], B = {}, ids = {}, a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
    const put = (G, key, id, x, y, z, nn, wall) => { const m = G.m[key]; if (m !== undefined) return m; P.set(x, y, z); N.copy(nn); const sk = this.open(x + N.x * .3, y + .25, z + N.z * .3), v = vn(x * .8 + 40, z * .8), up = y > 1.7 && !wall, g = (.40 + .60 * sk) * (.84 + .26 * v) * (wall ? .86 : 1), f = up ? Math.max(0, Math.min(1, (v - .40) * 3)) * (Math.abs(z) > 14 ? 1 : .35) : 0; G.p.push(x, y, z); G.n.push(N.x, N.y, N.z); if (wall) G.u.push((Math.abs(N.x) > Math.abs(N.z) ? z : x) * U, y * U); else G.u.push(x * U, z * U);
      G.c.push((col[0] + (.40 - col[0]) * f * .5) * g, (col[1] + (.37 - col[1]) * f * .45) * g, (col[2] + (.22 - col[2]) * f * .6) * g); G.o.push(sk); this.lamp(x, y, z, N.x, N.y, N.z, LV); G.l.push(...LV);
      if (detail.lamps) { const I = ids[id] ||= (() => { const q = this.best({ x: X0 + (+id.split('|')[0] + .5) * 6, y: 0, z: Z0 + (+id.split('|')[1] + .5) * 6, w: 6, h: 2.6, d: 6 }); return [0, 1, 2, 3].map(i => q[i]?.[1] || null); })(); for (const l of I) G.li.push(l ? l.id : 0); for (const l of I) { const D2 = l ? (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2 : 1e9; G.lv.push(!l || D2 > l.r * l.r ? 0 : this.seen(l, x + N.x * .06, y + .06, z + N.z * .06, N.x, N.y, N.z)); } } return G.m[key] = G.p.length / 3 - 1; };
    const nor = (i, j) => { const w = nx + 1, q = j * w + i, l = i > 0 ? q - 1 : q, r = i < nx ? q + 1 : q, u = j > 0 ? q - w : q, d = j < nz ? q + w : q, h = py[q], cut = (a, s) => Math.abs(py[a] - h) > .55 ? 0 : (py[a] - h) * s; return a3.set(-(cut(r, 1) + cut(l, -1)) * S / 2, 1, -(cut(d, 1) + cut(u, -1)) * S / 2).normalize(); };
    for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) {
      const w = nx + 1, A = j * w + i, Q = [A, A + 1, A + w, A + w + 1], G = B[Math.floor(i / S / CH) + '|' + Math.floor(j / S / CH)] ||= { p: [], n: [], u: [], c: [], o: [], l: [], li: [], lv: [], i: [], m: {} }, id = Math.floor(i / S / 6) + '|' + Math.floor(j / S / 6), flip = Math.abs(pd[Q[0]] - pd[Q[3]]) > Math.abs(pd[Q[1]] - pd[Q[2]]);
      for (const t of flip ? [[0, 2, 1], [1, 2, 3]] : [[0, 2, 3], [0, 3, 1]]) { const V = t.map(q => Q[q]), ys = V.map(q => py[q]), steep = Math.max(...ys) - Math.min(...ys) > .42 || Math.min(...V.map(q => pd[q])) <= 0 && Math.max(...V.map(q => pd[q])) > .09 && Math.max(...ys) - Math.min(...ys) > .12; if (steep) { a3.set(px[V[1]] - px[V[0]], py[V[1]] - py[V[0]], pz[V[1]] - pz[V[0]]); b3.set(px[V[2]] - px[V[0]], py[V[2]] - py[V[0]], pz[V[2]] - pz[V[0]]); a3.cross(b3); if (a3.lengthSq() < 1e-9) continue; const f = a3.normalize().clone(); G.i.push(...V.map((q, c) => put(G, 'w' + q + '|' + id + '|' + Math.round(f.x * 2) + Math.round(f.z * 2), id, px[q], py[q], pz[q], f, true))); } else G.i.push(...V.map(q => put(G, q + '|' + id, id, px[q], py[q], pz[q], nor(q % w, Math.floor(q / w)), false))); }
    } if (j % 24 === 0) yield .79; }
    // earth over the dugouts: a mound that runs into the land around it, and a clean edge above the doorways
    for (const R of T.rooms) { const G = B[Math.floor((R.x - X0) / CH) + '|' + Math.floor((R.z - Z0) / CH)], m = .5, w = R.w + 2 * m, d = R.d + 2 * m, a = Math.ceil(w / .3), b = Math.ceil(d / .3), id = Math.floor((R.x - X0) / 6) + '|' + Math.floor((R.z - Z0) / 6), hgt = (i, j) => { const x = R.x - w / 2 + w * i / a, z = R.z - d / 2 + d * j / b, e = Math.min(i / a * w, w - i / a * w, j / b * d, d - j / b * d), t = Math.min(1, e / .8), y = T.top + .12 + .58 * t * (2 - t) + (vn(x * 1.4, z * 1.4) - .5) * .12; if (e > .01) return [x, y, z]; return [x, L.dig(x, z).d < .25 ? T.top - .02 : L.y(x, z) - .12, z]; };
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const K = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([u, v]) => { const h = hgt(u, v), l = hgt(Math.max(0, u - 1), v), r = hgt(Math.min(a, u + 1), v), t = hgt(u, Math.max(0, v - 1)), q = hgt(u, Math.min(b, v + 1)); a3.set(-(r[1] - l[1]) / .6, 1, -(q[1] - t[1]) / .6).normalize(); return put(G, 'r' + u + ',' + v + id + R.x, id, ...h, a3, false); }); G.i.push(K[0], K[2], K[1], K[1], K[2], K[3]); } }
    for (const key in B) { const G = B[key], g = new THREE.BufferGeometry(); for (const [n, d, w] of [['position', G.p, 3], ['normal', G.n, 3], ['uv', G.u, 2], ['color', G.c, 3], ['open', G.o, 1], ['lamp', G.l, 4], ...(G.li.length ? [['lampI', G.li, 4], ['lampV', G.lv, 4]] : [])]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, w)); g.setIndex(G.i); g.computeBoundingSphere(); once(g); const m = new THREE.Mesh(g, surface('mud', this.low)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tex = 'mud'; this.group.add(m); }
  }
  // a hit on rough blocks, brought to the ground that you see: distance and direction of the surface, or nothing when it was not earth
  fine(o, d, W) { const L = this.map.earth?.land; if (!L || W.axis < 0 || W.id >= 0 && !this.solids[W.id].earth) return null; const t = L.meet(o, d, W.t); if (t === null) return null; const x = o.x + d.x * t, z = o.z + d.z * t, q = L.dig(x, z), y = o.y + d.y * t; if (Math.abs(q.d) < .16 && y > q.f + .1 && y < T0(this) - .02) { const e = .05, gx = L.dig(x - e, z).d - L.dig(x + e, z).d, gz = L.dig(x, z - e).d - L.dig(x, z + e).d, l = Math.hypot(gx, gz) || 1; return { t: Math.max(0, t - .10), n: [gx / l, 0, gz / l], k: 'wood' }; } const [sx, sz] = L.slope(x, z), l = Math.hypot(sx, 1, sz); return { t, n: [sx / l, 1 / l, sz / l], k: q.d < 0 && this.depth(x, z) > .24 ? 'water' : 'mud' }; }
  // deel van de hemel dat vanaf dit punt zichtbaar is (0 tot 1)
  ambient(p, n) {
    const C = this.C, R = 2.1, ox = p.x + n.x * .025, oy = p.y + n.y * .025, oz = p.z + n.z * .025, L = NEAR; L.length = 0; const xa = this.ci(ox - R), xb = this.ci(ox + R), za = this.ci(oz - R), zb = this.ci(oz + R);
    for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++) for (const i of this.cells[z * this.G + x]) { const k = i * 6; if (!L.includes(k) && C[k] < ox + R && C[k + 3] > ox - R && C[k + 2] < oz + R && C[k + 5] > oz - R && C[k + 1] < oy + R && C[k + 4] > oy - R) L.push(k); }
    let o = 0, w = 0; for (const [dx, dy, dz] of DIRS) {
      const d = dx * n.x + dy * n.y + dz * n.z; if (d < .08) continue; w += d; let t = R; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; if (dy < 0) t = Math.min(t, -oy * iy);
      for (const k of L) { const a = (C[k] - ox) * ix, b = (C[k + 3] - ox) * ix, c = (C[k + 1] - oy) * iy, e = (C[k + 4] - oy) * iy, f = (C[k + 2] - oz) * iz, g = (C[k + 5] - oz) * iz, m = Math.max(Math.min(a, b), Math.min(c, e), Math.min(f, g)), M = Math.min(Math.max(a, b), Math.max(c, e), Math.max(f, g)); if (m <= M && m > 0 && m < t) t = m; }
      o += d * Math.min(1, Math.max(0, t) / R) ** .7;
    }
    return w ? o / w : 1;
  }
  buildTerrain(T, props) {
    const n = T.base ? 200 : 120, W = 360, h = (x, z) => { const d = Math.max(Math.abs(x) - this.wide, Math.abs(z) - this.half) - 1.6; if (d < (T.base ? 1.2 : 0)) return T.base ? -.9 : -.7; const s = Math.min(1, (T.base ? Math.max(0, d - 2.4) : d) / 5); return (T.base ? T.base + (d < 2.4 ? -.5 + d * .2 : 0) : -.1) + s * s * (3 - 2 * s) * (1.2 + .8 * Math.sin(x * .13) * Math.cos(z * .11)) + Math.max(0, d - 14) * (T.rise || .1) * (.65 + .5 * Math.sin(x * .031 + 1) * Math.cos(z * .027) + .22 * Math.sin(x * .09 + z * .07)); };
    const g = new THREE.PlaneGeometry(W, W, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv, c = [], a = rgb(T.c1), b = rgb(T.c2);
    for (let i = 0; i < p.count; i++) { const k = v => Math.sign(v) * (Math.abs(v) / 180) ** 1.35 * 180, x = k(p.getX(i)), z = k(p.getZ(i)); p.setXYZ(i, x, h(x, z), z); u.setXY(i, x * .28, z * .28); const m = .5 + .5 * Math.sin(x * .19 + Math.sin(z * .23) * 2) * Math.cos(z * .17); c.push(...a.map((v, j) => v + (b[j] - v) * m)); }
    g.setAttribute('open', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(1), 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, surface(T.tex, this.low)); m.receiveShadow = true; this.group.add(m);
    for (let i = 0; i < (T.trees || 0); i++) { const A = rnd() * 6.283, d = this.half + 9 + rnd() ** 1.4 * 74, x = Math.cos(A) * (d - this.half + this.wide * 1.1) * 1.2, z = Math.sin(A) * d * 1.2; if (Math.max(Math.abs(x) - this.wide, Math.abs(z) - this.half) < 6) continue; props.push({ t: T.kind || 'tree', far: true, x, y: h(x, z) - .1, z, ry: rnd() * 6, s: 1.1 + rnd() * 1.2, sy: .85 + rnd() * .4, c: (T.kind === 'fir' ? ['#ffffff', '#dfe6e0', '#c9d4cc', '#eef0e6'] : ['#cfd6a8', '#b7c78f', '#dcd9a4', '#a9b98a'])[i % 4] }); }
  }

  buildColliders() {
    const s = this.solids = this.map.items.filter(b => b.solid);
    this.n = s.length; const C = this.C = new Float32Array(this.n * 6);
    s.forEach((b, i) => C.set([b.x - b.w / 2, b.y, b.z - b.d / 2, b.x + b.w / 2, b.y + b.h, b.z + b.d / 2], i * 6));
    const G = this.G = Math.ceil((this.half + 12) * 2 / CELL); this.off = G * CELL / 2;
    this.cells = Array.from({ length: G * G }, () => []);
    for (let i = 0; i < this.n; i++) {
      const [x0, x1, z0, z1] = [this.ci(C[i * 6]), this.ci(C[i * 6 + 3]), this.ci(C[i * 6 + 2]), this.ci(C[i * 6 + 5])];
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) this.cells[z * G + x].push(i);
    }
  }
  // material under the feet (or at a point): the highest visible surface there
  under(x, z, y) {
    if (!this.tops) { const G = this.G; this.tops = Array.from({ length: G * G }, () => []); for (const b of this.map.items) { if (b.rot || b.w < .3 && b.d < .3) continue; for (let i = this.ci(b.x - b.w / 2); i <= this.ci(b.x + b.w / 2); i++) for (let j = this.ci(b.z - b.d / 2); j <= this.ci(b.z + b.d / 2); j++) this.tops[j * G + i].push(b); } }
    let best = null, t = -9; for (const b of this.tops[this.ci(z) * this.G + this.ci(x)]) { const h = b.y + b.h; if (h > y + .12 || h < y - .3 || h < t || Math.abs(x - b.x) > b.w / 2 || Math.abs(z - b.z) > b.d / 2) continue; if (h > t || !b.hidden) { best = b; t = h; } }
    const k = best ? sound(best, true, this.map) : SND[this.map.step] || 'concrete'; return k === 'mud' && this.depth(x, z) > .24 ? 'water' : k;
  }
  sideOf(i) { return i < 0 ? 'concrete' : sound(this.solids[i], false, this.map); }
  roofed(p) { return this.ray(p, UPW, 7).t < 6.9 ? 1 : 0; }
  ci(v) { return Math.max(0, Math.min(this.G - 1, Math.floor((v + this.off) / CELL))); }

  // eerste botsblok dat overlapt met een staande doos (voeten y0 tot y1), of -1
  overlap(x, z, y0, y1, r = RADIUS) {
    const C = this.C, xa = this.ci(x - r), xb = this.ci(x + r), za = this.ci(z - r), zb = this.ci(z + r);
    for (let cz = za; cz <= zb; cz++) for (let cx = xa; cx <= xb; cx++) for (const i of this.cells[cz * this.G + cx]) {
      const k = i * 6;
      if (x + r > C[k] && x - r < C[k + 3] && z + r > C[k + 2] && z - r < C[k + 5] && y1 > C[k + 1] && y0 < C[k + 4]) return i;
    }
    return -1;
  }
  free(x, z, y0, y1, r) { return this.overlap(x, z, y0, y1, r) < 0; }

  // beweegt e.p met e.v; e: {p,v,h,ground,stepY}
  move(e, dt) {
    const steps = Math.max(1, Math.ceil(e.v.length() * dt / .25)), h = dt / steps;
    e.blocked = false;
    for (let s = 0; s < steps; s++) { this.axis(e, 'x', e.v.x * h); this.axis(e, 'z', e.v.z * h); this.fall(e, e.v.y * h); }
    const B = this.half - RADIUS - .02;
    const Bx = this.wide - RADIUS - .02; e.p.x = Math.max(-Bx, Math.min(Bx, e.p.x)); e.p.z = Math.max(-B, Math.min(B, e.p.z));
  }
  axis(e, a, d) {
    if (!d) return;
    const p = e.p, old = p[a], o = a === 'x' ? 0 : 2; p[a] += d;
    for (let n = 0; n < 4; n++) {
      const i = this.overlap(p.x, p.z, p.y + .001, p.y + e.h); if (i < 0) break;
      const top = this.C[i * 6 + 4];
      if (e.ground && top - p.y <= STEP && this.free(p.x, p.z, top + .002, top + e.h)) { e.stepY = (e.stepY || 0) + top - p.y; p.y = top; continue; }
      p[a] = d > 0 ? this.C[i * 6 + o] - RADIUS - .002 : this.C[i * 6 + o + 3] + RADIUS + .002;
      e.v[a] = 0; e.blocked = true;
    }
    const B = (a === 'x' ? this.wide : this.half) - RADIUS - .02; if (p[a] > B) p[a] = B; else if (p[a] < -B) p[a] = -B; // never push somebody over the edge of the map
    if (!this.free(p.x, p.z, p.y + .001, p.y + e.h)) p[a] = old;
  }
  fall(e, d) {
    const p = e.p, was = e.ground, from = p.y; e.ground = false;
    p.y += d;
    const i = this.overlap(p.x, p.z, p.y, p.y + e.h);
    if (i >= 0) {
      if (d <= 0) { const f = this.floor(p.x, p.z, from + .02); p.y = f > p.y ? f : this.C[i * 6 + 4]; e.ground = true; e.v.y = 0; } // the highest thing under the feet, not the first
      else { p.y = this.C[i * 6 + 1] - e.h - .002; e.v.y = 0; }
    }
    if (p.y <= 0) { p.y = 0; e.ground = true; if (e.v.y < 0) e.v.y = 0; }
    // trap af: aan de grond blijven plakken
    if (was && !e.ground && e.v.y <= 0) {
      const f = this.floor(p.x, p.z, p.y);
      if (p.y - f <= STEP) { e.stepY = (e.stepY || 0) + f - p.y; p.y = f; e.ground = true; e.v.y = 0; }
    }
  }
  floor(x, z, y, r = RADIUS) {
    const C = this.C; let best = 0;
    const xa = this.ci(x - r), xb = this.ci(x + r), za = this.ci(z - r), zb = this.ci(z + r);
    for (let cz = za; cz <= zb; cz++) for (let cx = xa; cx <= xb; cx++) for (const i of this.cells[cz * this.G + cx]) {
      const k = i * 6;
      if (x + r > C[k] && x - r < C[k + 3] && z + r > C[k + 2] && z - r < C[k + 5] && C[k + 4] <= y + .01 && C[k + 4] > best) best = C[k + 4];
    }
    return best;
  }

  // straal tegen de wereld: {t, axis, sign} (t = max als er niets geraakt is)
  ray(o, d, max) {
    const C = this.C; let t = max, ax = -1, sg = 0, id = -1;
    const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    // walk through the squares of the ground plan in order and stop behind the first thing that is hit
    const G = this.G, S = this.mark ||= new Uint32Array(this.n), run = this.run = (this.run || 0) + 1; let cx = this.ci(o.x), cz = this.ci(o.z); const sx = d.x < 0 ? -1 : 1, sz = d.z < 0 ? -1 : 1, tx = CELL * Math.abs(ix), tz = CELL * Math.abs(iz); let nx = ((cx + (sx > 0 ? 1 : 0)) * CELL - this.off - o.x) * ix, nz = ((cz + (sz > 0 ? 1 : 0)) * CELL - this.off - o.z) * iz;
    for (;;) {
      const L = this.cells[cz * G + cx];
      for (let q = 0; q < L.length; q++) {
        const i = L[q]; if (S[i] === run) continue; S[i] = run; const k = i * 6;
        let a = (C[k] - o.x) * ix, b = (C[k + 3] - o.x) * ix; const x0 = a < b ? a : b, x1 = a < b ? b : a;
        if (x1 < 0 || x0 > t) continue;
        a = (C[k + 2] - o.z) * iz; b = (C[k + 5] - o.z) * iz; const z0 = a < b ? a : b, z1 = a < b ? b : a;
        if (z0 > x1 || x0 > z1) continue;
        a = (C[k + 1] - o.y) * iy; b = (C[k + 4] - o.y) * iy; const y0 = a < b ? a : b, y1 = a < b ? b : a;
        const n = Math.max(x0, y0, z0), f = Math.min(x1, y1, z1);
        if (n > f || f < 0 || n > t || n < 0) continue;
        t = n; id = i; ax = n === x0 ? 0 : n === y0 ? 1 : 2; sg = ax === 0 ? -Math.sign(d.x) : ax === 1 ? -Math.sign(d.y) : -Math.sign(d.z);
      }
      const m = nx < nz ? nx : nz; if (m > t) break; if (nx < nz) { cx += sx; nx += tx; if (cx < 0 || cx >= G) break; } else { cz += sz; nz += tz; if (cz < 0 || cz >= G) break; }
    }
    if (d.y < 0) { const g = -o.y * iy; if (g >= 0 && g < t) { t = g; ax = 1; sg = 1; id = -1; } }
    return { t, axis: ax, sign: sg, id };
  }
  sees(a, b) {
    const d = SEE.subVectors(b, a), l = d.length(); if (l < .01) return true;
    d.divideScalar(l); return this.ray(a, d, l).t >= l - .01;
  }

  buildLight() {
    const M = this.map; land.uPud.value = this.pud; land.uHalf.value = this.wH; land.uDust.value.set(M.dust || '#8a7a66'); land.uUp.value = M.creep || .7; land.uSnow.value = M.weather === 'snow' ? 1 : 0; land.uWet.value = M.weather === 'rain' ? .7 : M.wet || 0;
    const L = this.map.light, H = this.half;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemi * (this.low ? 1 : .16));
    const s = this.sun = new THREE.DirectionalLight(L.sun, L.power);
    this.sunDir = new THREE.Vector3(...L.dir).normalize();
    s.position.copy(this.sunDir).multiplyScalar(70); s.castShadow = true;
    // the shadow picture fits closely round the yard, so every dot of it is used
    { const z = this.sunDir, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), q = new THREE.Vector3(), b = [9e9, -9e9, 9e9, -9e9], W = this.wide; for (const i of [-1, 1]) for (const j of [0, 7]) for (const k of [-1, 1]) { q.set(i * (W + 1.5), j, k * (H + 1.5)); const u = q.dot(x), v = q.dot(y); b[0] = Math.min(b[0], u); b[1] = Math.max(b[1], u); b[2] = Math.min(b[2], v); b[3] = Math.max(b[3], v); } Object.assign(s.shadow.camera, { left: b[0], right: b[1], bottom: b[2], top: b[3], near: 5, far: 150 }); }
    s.shadow.bias = -.0007; s.shadow.normalBias = .055;
    this.group.add(this.hemi, s, s.target);
  }
  buildSky(gl, size) {
    this.dome = makeSky(gl, this.map.sky, this.sunDir, size || 512, this.map.fog); if (this.dome.mesh) this.group.add(this.dome.mesh); this.sunS = makeSun(this.sunDir); this.sunS.material.opacity = 0; this.group.add(this.sunS);
    // stofjes die in het zonlicht zweven
    const p = new Float32Array(1500).map((_, i) => i % 3 === 1 ? rnd() * 5 + .2 : (rnd() * 2 - 1) * this.half), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff1d0', size: .018, transparent: true, opacity: .5, depthWrite: false })); this.dust.frustumCulled = false; if (!this.low && !this.map.weather) this.group.add(this.dust);
  }
  // other weather over the same ground: new sky and light, everything that was built stays
  climate(kind, gl, size) {
    if (this.kind === kind || !WX[kind]) return false; this.kind = kind; const old = this.base ||= this.map; this.map = { ...old, dull: 0, dark: old.dark && WX[kind].night ? 1 : 0, ...WX[kind], id: old.id, name: old.name, light: { ...(WX[kind].light || old.light), dir: tilt(old.light.dir, WX[kind].el) } };
    // the trenches never lose their mist, whatever the sky does
    if (old.mist) { const M = this.map, F = M.fog; M.mist = kind === 'fog' ? 1.5 : 1; M.fog = [F[0], F[1] * .22, Math.max(38, F[2] * .36)]; M.sky = { ...M.sky, over: Math.max(M.sky.over, .72) }; M.wet = M.weather === 'snow' ? 0 : Math.max(.95, M.wet); M.light.power *= .82; }
    this.sun.shadow.map?.dispose(); this.group.remove(this.hemi, this.sun, this.sun.target, this.sunS, this.dust, this.weather.group); if (this.dome.mesh) this.group.remove(this.dome.mesh); this.dome.dispose(); this.sunS.material.map.dispose(); this.sunS.material.dispose(); this.dust.geometry.dispose(); this.dust.material.dispose(); this.weather.dispose();
    this.buildLight(); this.buildSky(gl, size); this.weather = new Weather(this); this.group.add(this.weather.group); this.lit0 = null; this.bolt = 0; this.boltT = 5; return true;
  }
  // lightning: a double flash over everything, the thunder follows later
  lightning(dt) {
    if (!this.map.storm) return; this.lit0 ||= [this.hemi.intensity, this.sun.intensity]; if ((this.boltT -= dt) <= 0) { this.boltT = 5 + Math.random() * 13; this.boltK = .42; const far = Math.random(); setTimeout(() => snd.play('thunder', 1.1 - far * .5, Math.random() * 1.4 - .7), 250 + far * 3200); }
    const t = this.boltK = Math.max(0, (this.boltK || 0) - dt), k = this.bolt = t > .34 ? (t - .34) / .08 : t > .22 ? 0 : t > 0 ? (t / .22) ** 2 * .8 : 0; this.hemi.intensity = this.lit0[0] * (1 + k * 5); this.sun.intensity = this.lit0[1] * (1 + k * 2.2);
  }
  tick(dt, cam) { this.lightning(dt);
    this.time = (this.time || 0) + dt; land.uTime.value = this.time % 600; this.sky(dt, cam); land.uRain.value = this.weather?.group.visible === false ? 0 : this.rain || 0; const F = Math.sin(this.time * 23) * Math.sin(this.time * 7.3) * Math.sin(this.time * 3.1); flick.value = F > .32 ? .12 : 1; this.weather?.update(dt, cam, this.rain, this.gust); this.dome.mesh?.position.copy(cam); this.sunS.position.copy(cam).addScaledVector(this.sunDir, 170); const seen = this.ray(cam, this.sunDir, 90).t >= 89 ? 1 : 0; this.sunS.material.opacity += (seen - this.sunS.material.opacity) * Math.min(1, dt * 9);
    const p = this.dust.geometry.attributes.position; if (!this.low && (this.odd = !this.odd)) { dt *= 2; const A = p.array, t = this.time, H = this.half; for (let i = 0, j = 0; j < A.length; i++, j += 3) { const x = A[j] + Math.sin(t * .4 + i) * dt * .12 + dt * .05; A[j] = x > H ? -H : x; A[j + 1] += Math.cos(t * .3 + i * 2) * dt * .05; } p.needsUpdate = true; }
  }
  // weather in motion: gusts and showers swell and fade, and drive trees, rain, wet ground and sound together
  sky(dt, cam) {
    const m = this.map, t = this.time, g = Math.max(0, Math.min(1, .5 + .32 * Math.sin(t * .31) + .24 * Math.sin(t * .83 + 1.3) * Math.sin(t * .17) + .1 * Math.sin(t * 2.1))); this.gust = g; this.wt = ((this.wt || 0) + dt * (.55 + g * 1.15) * (.5 + (m.wind ?? .5))) % 3600; wind.value = this.wt;
    const r = m.shower ? Math.max(0, Math.min(1, Math.sin(t / m.shower * 6.283 + .4) * 1.5 + .1)) : m.weather === 'rain' ? .8 + .2 * Math.sin(t * .13) : 0; this.rain = r; const wet = m.weather === 'rain' ? .62 + .38 * r : m.wet || 0; land.uWet.value += (wet - land.uWet.value) * Math.min(1, dt * .4);
    if ((this.st = (this.st || 0) - dt) <= 0) { this.st = .25; snd.weather(this.weather?.group.visible === false ? 0 : r, (m.wind ?? .5) * (.3 + .7 * g), this.roofed(cam)); }
  }
  // far away details are switched off; checked a few times a second
  detail(cam, far = 1) { for (const o of this.group.children) { const R = o.userData.range, L = o.userData.lod; if (!R && !L) continue; const d = o.userData.mid.distanceTo(cam) / far; o.visible = (!R || d < R) && (!L || (d > L[0]) === !!L[1]); } }
  // phones on Low: everything that stands in the world gets the simple light the walls already have
  cheap(on) { const Z = this.map.light; if (on) air.value.set(Z.sky).lerp(new THREE.Color(Z.ground), .3).multiplyScalar(Z.hemi * AIR);
    if (!!this.chp === on) return; this.chp = on; this.group.traverse(o => { if (!o.material || o.userData.tex) return; if (on) { const l = [o.material].flat(), n = l.map(simple); if (n.some((m, i) => m !== l[i])) { o.userData.rich = o.material; o.material = Array.isArray(o.material) ? n : n[0]; } } else if (o.userData.rich) { o.material = o.userData.rich; delete o.userData.rich; } }); }
  setLow(low) { if (this.low === low) return; this.low = low; this.group.traverse(o => { if (o.userData.tex) o.material = surface(o.userData.tex, low); }); this.hemi.intensity = this.map.light.hemi * (low ? 1 : .16); this.lit0 = null; }

  dispose() { this.group.traverse(o => { if (o.userData.keep && o.isInstancedMesh) { const g = o.geometry; g.index = null; for (const k of Object.keys(g.attributes)) if (k !== 'iOpen' && k !== 'iLum') g.deleteAttribute(k); g.dispose(); } if (o.geometry && !o.userData.keep && !o.isSprite) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.dome.dispose(); this.sunS.material.map.dispose(); this.sunS.material.dispose(); this.dust.material.dispose(); this.weather?.dispose(); this.pud?.dispose(); this.lampT?.dispose(); this.sun.shadow.map?.dispose(); freeTextures(); }

  /* ---------- navigatie ---------- */
  buildNav() {
    const H = this.half, N = H * 2, at = Array.from({ length: N * N }, () => []), X = [], Y = [], Z = [], C = this.C;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i - H + .5, z = j - H + .5; if (Math.abs(x) > this.wide) continue; let ys = [0];
      for (const c of this.cells[this.ci(z) * this.G + this.ci(x)].concat(this.cells[this.ci(z + RADIUS) * this.G + this.ci(x + RADIUS)], this.cells[this.ci(z - RADIUS) * this.G + this.ci(x - RADIUS)])) {
        const k = c * 6; if (x + RADIUS > C[k] && x - RADIUS < C[k + 3] && z + RADIUS > C[k + 2] && z - RADIUS < C[k + 5]) ys.push(C[k + 4]);
      }
      ys = [...new Set(ys)].sort((a, b) => a - b).filter(y => this.free(x, z, y + .002, y + 2));
      for (const y of ys) { at[j * N + i].push(X.length); X.push(x); Y.push(y); Z.push(z); }
    }
    const n = X.length, E = Array.from({ length: n }, () => []), R = Array.from({ length: n }, () => []);
    const link = (a, b, c) => {
      const up = Y[b] - Y[a]; if (up > 1.05 || up < -4.2) return false;
      const top = Math.max(Y[a], Y[b]);
      if (!this.free((X[a] + X[b]) / 2, (Z[a] + Z[b]) / 2, top + (Math.abs(up) < .6 ? .5 : .02), top + 2)) return false;
      E[a].push(b, c + (up > .6 ? 2.5 : up < -1 ? 1 : 0)); R[b].push(a); return true;
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const a of at[j * N + i]) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz || i + dx < 0 || i + dx >= N || j + dz < 0 || j + dz >= N) continue;
      if (dx && dz) {
        const flat = (I, J) => at[J * N + I].some(q => Math.abs(Y[q] - Y[a]) < .1);
        if (!flat(i + dx, j) || !flat(i, j + dz)) continue;
        for (const b of at[(j + dz) * N + i + dx]) if (Math.abs(Y[b] - Y[a]) < .1) link(a, b, 1.414);
      } else for (const b of at[(j + dz) * N + i + dx]) link(a, b, 1);
    }
    let start = 0;
    const flood = (G, stride) => { const s = new Uint8Array(n), st = [start]; s[st[0]] = 1; while (st.length) { const a = st.pop(); for (let k = 0; k < G[a].length; k += stride) if (!s[G[a][k]]) { s[G[a][k]] = 1; st.push(G[a][k]); } } return s; };
    // begin op een plek vanwaar het grootste deel van de map bereikbaar is
    let f, b; for (let k = 0; k < 12; k++) { start = this._near(at, X, Y, Z, N, ((k * 7 % 23) - 11) * Math.min(1, this.wide / 24), 0, this.map.zoneA[1] - k % 3 * 2); if (Y[start] > .3) continue; f = flood(E, 2); b = flood(R, 1); let c = 0; for (let i = 0; i < n; i++) c += f[i] & b[i]; if (c > n * .5) break; }
    const ok = new Uint8Array(n), good = [];
    for (let i = 0; i < n; i++) if (f[i] && b[i]) { ok[i] = 1; good.push(i); }
    for (let c = 0; c < at.length; c++) at[c] = at[c].filter(i => ok[i]);
    const at0 = new Int32Array(n + 1), m = E.reduce((q, e) => q + e.length / 2, 0), to0 = new Int32Array(m), cost = new Float32Array(m); for (let i = 0, k = 0; i < n; i++) { at0[i] = k; for (let q = 0; q < E[i].length; q += 2) { to0[k] = E[i][q]; cost[k++] = E[i][q + 1]; } at0[i + 1] = k; }
    this.nav = { X: Float32Array.from(X), Y: Float32Array.from(Y), Z: Float32Array.from(Z), E, N, at, n, ok, good, at0, to0, cost, g: new Float32Array(n), from: new Int32Array(n), mark: new Int32Array(n), run: 0 };
  }
  _near(at, X, Y, Z, N, x, y, z) {
    const H = this.half, ci = Math.floor(x + H), cj = Math.floor(z + H);
    let spare = -1; for (let r = 0; r < 9; r++) {
      let best = -1, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        for (const a of at[j * N + i]) { const d = (X[a] - x) ** 2 + (Z[a] - z) ** 2 + ((Y[a] - y) * 3) ** 2; if (d < bd) { bd = d; best = a; } }
      }
      if (best >= 0) { if (Math.abs(Y[best] - y) < 1.3 || r > 3 && spare < 0) return best; if (spare < 0) spare = best; }
    }
    return Math.max(0, spare); // a spot right above or below only counts when nothing is on this level
  }
  near(p) { const n = this.nav; return this._near(n.at, n.X, n.Y, n.Z, n.N, p.x, p.y, p.z); }
  node(i) { const n = this.nav; return new THREE.Vector3(n.X[i], n.Y[i], n.Z[i]); }
  // shortest way over the net. Everything lives in fixed arrays, so a search leaves nothing behind to clean up
  path(from, to) {
    const n = this.nav, a = this.near(from), b = typeof to === 'number' ? to : this.near(to), run = ++n.run, { X, Y, Z, g, mark, at0, to0, cost, ok, from: prev } = n, H = n.heap ||= new Int32Array(n.n * 8 + 64), F = n.key ||= new Float32Array(n.n * 8 + 64), bx = X[b], by = Y[b], bz = Z[b]; let size = 0;
    const far = i => { const dx = X[i] - bx, dz = Z[i] - bz; return Math.sqrt(dx * dx + dz * dz) + Math.abs(Y[i] - by) * .5; };
    const push = (i, f) => { if (size >= H.length) return; let k = size++; while (k) { const p = k - 1 >> 1; if (F[p] <= f) break; H[k] = H[p]; F[k] = F[p]; k = p; } H[k] = i; F[k] = f; };
    g[a] = 0; mark[a] = run; prev[a] = -1; push(a, far(a));
    while (size) {
      const c = H[0]; size--; if (size) { const l = H[size], lf = F[size]; let k = 0; for (;;) { let q = 2 * k + 1; if (q >= size) break; if (q + 1 < size && F[q + 1] < F[q]) q++; if (lf <= F[q]) break; H[k] = H[q]; F[k] = F[q]; k = q; } H[k] = l; F[k] = lf; }
      if (c === b) { let m = 0; for (let k = b; k >= 0; k = prev[k]) m++; const out = new Array(m); for (let k = b; k >= 0; k = prev[k]) out[--m] = k; return out; }
      const gc = g[c]; for (let k = at0[c], e = at0[c + 1]; k < e; k++) { const q = to0[k]; if (!ok[q]) continue; const w = gc + cost[k]; if (mark[q] !== run || w < g[q] - 1e-4) { mark[q] = run; g[q] = w; prev[q] = c; push(q, w + far(q)); } }
    }
    return [];
  }
}
const SEE = new THREE.Vector3(), UPW = new THREE.Vector3(.001, 1, .001);
const SND = { osb: 'wood', old: 'wood', pine: 'wood', plank: 'wood', ply: 'wood', stud: 'wood', metal: 'metal', ribs: 'metal', grate: 'metal', mud: 'mud', dirt: 'gravel', gravel: 'gravel', sand: 'sand', snow: 'snow', stone: 'concrete', tread: 'metal', plaster: 'concrete' };
const sound = (b, top, map) => { const k = b.snd || SND[(top && b.top) || b.tex] || (b.tex === 'ground' || b.tex === 'lawn' ? SND[map.step] : 'concrete'); return k; };

const TMP = [0, 0, 0, 0];
let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, NEAR = [];
const DIRS = Array.from({ length: 26 }, (_, i) => { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996 + .31; return [Math.cos(a) * r + 1e-4, y + 1e-4, Math.sin(a) * r + 1e-4]; });
// waar gras groeit: plekken met ruis, meer langs de rand
function grassy(x, z, H, W = H) { const n = Math.sin(x * .31 + Math.sin(z * .23) * 1.7) * Math.cos(z * .37 + Math.sin(x * .19) * 1.4) * .5 + .5 + Math.sin(x * 1.3 + z * .9) * .12, e = 1 - Math.min(W - Math.abs(x), H - Math.abs(z)) / Math.min(W, H); return Math.max(0, Math.min(1, (n - .56) * 3 + Math.max(0, e - .86) * 4)); }

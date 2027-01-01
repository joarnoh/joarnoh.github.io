// Terrain: height grid with roads carved in, chunked LOD meshes, splatted PBR ground and GPU grass.
import * as T from 'three';
import { fbm, clamp, lerp, smooth, noise, tick } from './util.js';
import { baseHeight, forest, WORLD, shore, vidda } from './landform.js';
import { reliefAt, sunlit } from './relief.js';

export const CS = 4, N = WORLD * 2 / CS + 1, CHUNK = 256;
const idx = (i, j) => j * N + i;

export class Terrain {
  constructor(roads) { this.roads = roads; this.H = new Float32Array(N * N); this.D = new Float32Array(N * N).fill(60); this.F = new Uint8Array(N * N); this.lots = []; }
  /** flat paved areas next to a road */
  addLot(o) { const r = this.roads.by[o.road], i = this.roads.nearestOn(r, o.x, o.z), s = o.side, off = r.half + o.gap + o.hd; const L = { ...o, r, i, y: r.y[i], ux: r.tx[i], uz: r.tz[i], vx: r.nx[i] * s, vz: r.nz[i] * s }; L.cx = r.x[i] + L.vx * off; L.cz = r.z[i] + L.vz * off; this.lots.push(L); const m = Math.ceil((o.hw + 10) / r.step); for (let k = -m; k <= m; k++) { const j = (i + k + r.n) % r.n; r.open[j] |= s > 0 ? 1 : 2; const a = s > 0 ? r.railL : r.railR; if (a[j] === 1) a[j] = 0; } return L; }
  lotAt(x, z, pad = 0) { for (const l of this.lots) { const dx = x - l.cx, dz = z - l.cz, u = dx * l.ux + dz * l.uz, v = dx * l.vx + dz * l.vz; if (Math.abs(u) < l.hw + pad && Math.abs(v) < l.hd + pad) return l; const ev = v + l.hd; if (ev < 0 && ev > -(l.gap + 1.5) && l.entries.some(e => Math.abs(u - e) < 5.5 + pad + 3 * (ev / l.gap) ** 2)) return l; } return null; }
  async build(progress) {
    const { H, D, roads } = this, M = (N - 1) / 2 + 1, B = new Float32Array(M * M);
    for (let j = 0; j < M; j++) { for (let i = 0; i < M; i++) B[j * M + i] = baseHeight(i * 8 - WORLD, j * 8 - WORLD); if (j % 64 === 0) { progress(.05 + .35 * j / M); await tick(); } }
    const c4 = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16, g = (i, j) => B[clamp(j, 0, M - 1) * M + clamp(i, 0, M - 1)];
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { H[idx(i * 2, j * 2)] = g(i, j); if (i < M - 1) H[idx(i * 2 + 1, j * 2)] = c4(g(i - 1, j), g(i, j), g(i + 1, j), g(i + 2, j)); }
    for (let j = 1; j < N - 1; j += 2) for (let i = 0; i < N; i++) { const q = k => H[idx(i, clamp(k, 0, N - 1))]; H[idx(i, j)] = c4(q(Math.max(j - 3, 0)), q(j - 1), q(j + 1), q(Math.min(j + 3, N - 1))); }
    progress(.45); await tick();
    // --- carve roads and lots
    const U = new Float32Array(N * N).fill(1e6), L = new Float32Array(N * N).fill(-1e6), A = new Float32Array(N * N), W = new Float32Array(N * N);
    for (const r of roads.list) for (let i = 0; i < r.n; i++) {
      if (r.bridge[i] || r.tunnel[i]) continue; const half = roads.halfAt(r, i), R = half + 11, sl = r.closed || (i > 0 && i < r.n - 1) ? (r.y[(i + 1) % r.n] - r.y[(i - 1 + r.n) % r.n]) / (2 * r.step) : 0;
      const i0 = Math.ceil((r.x[i] - R + WORLD) / CS), i1 = Math.floor((r.x[i] + R + WORLD) / CS), j0 = Math.ceil((r.z[i] - R + WORLD) / CS), j1 = Math.floor((r.z[i] + R + WORLD) / CS);
      for (let b = Math.max(j0, 0); b <= Math.min(j1, N - 1); b++) for (let a = Math.max(i0, 0); a <= Math.min(i1, N - 1); a++) {
        const dx = a * CS - WORLD - r.x[i], dz = b * CS - WORLD - r.z[i], al = dx * r.tx[i] + dz * r.tz[i], la = dx * r.nx[i] + dz * r.nz[i], w0 = 1 - Math.abs(al) / (r.step * 1.6); if (w0 <= 0) continue; const e = Math.abs(la) - half, k = idx(a, b); if (e < D[k]) D[k] = e; if (e > 5.5) continue;
        const w = w0 / (1 + Math.max(e, 0) * 1.5) ** 2; A[k] += w * (r.y[i] + al * sl + clamp(la, -half, half) * r.bank[i] - .10 - .45 * (1 - smooth(.2, 3.2, e))); W[k] += w;
      }
    }
    for (const l of this.lots) { const R = Math.hypot(l.hw, l.hd) + 24; for (let b = Math.floor((l.cz - R + WORLD) / CS); b < (l.cz + R + WORLD) / CS; b++) for (let a = Math.floor((l.cx - R + WORLD) / CS); a < (l.cx + R + WORLD) / CS; a++) { const dx = a * CS - WORLD - l.cx, dz = b * CS - WORLD - l.cz, u = Math.abs(dx * l.ux + dz * l.uz) - l.hw, vv = dx * l.vx + dz * l.vz, v = Math.abs(vv) - l.hd, e = Math.max(u, v), k = idx(a, b); const near = u < 8 && vv < 0 && vv > -(l.hd + l.gap); if (e < 6 || near) { const w = near && e > 0 ? .4 : 4 / (1 + Math.max(e, 0)) ** 2; A[k] += w * (l.y - .22 - .2 * (1 - smooth(0, 3, e))); W[k] += w; } D[k] = Math.min(D[k], near ? Math.min(e, 2.4) : e); const ap = l.entries.some(q => Math.abs(dx * l.ux + dz * l.uz - q) < 7); if (near && ap) D[k] = Math.min(D[k], -1); } }
    for (let k = 0; k < N * N; k++) if (W[k] > 0 && D[k] < 5) { U[k] = L[k] = A[k] / W[k]; }
    progress(.52); await tick();
    // per cell slope noise, coarse
    const Q = (N - 1) / 8 + 1, sn = new Float32Array(Q * Q); for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) sn[j * Q + i] = noise(i * .55, j * .55); const sv = (i, j) => sn[(j >> 3) * Q + (i >> 3)];
    const relax = (k, q, d, i, j) => { if (W[k] > 0 && D[k] < 4.2) return; const n = sv(i, j), u = U[q] + (.80 + .26 * n) * d, l = L[q] - (.60 + .2 * n) * d; if (u < U[k]) U[k] = u; if (l > L[k]) L[k] = l; const dd = D[q] + d; if (dd < D[k]) D[k] = dd; };
    const a1 = CS, a2 = CS * 1.4142, a3 = CS * 2.236;
    for (let j = 2; j < N; j++) { for (let i = 2; i < N - 2; i++) { const k = idx(i, j); relax(k, k - 1, a1, i, j); relax(k, k - N, a1, i, j); relax(k, k - N - 1, a2, i, j); relax(k, k - N + 1, a2, i, j); relax(k, k - N - 2, a3, i, j); relax(k, k - N + 2, a3, i, j); relax(k, k - 2 * N - 1, a3, i, j); relax(k, k - 2 * N + 1, a3, i, j); } for (let i = N - 3; i >= 0; i--) relax(idx(i, j), idx(i + 1, j), a1, i, j); }
    progress(.58); await tick();
    for (let j = N - 3; j >= 0; j--) { for (let i = N - 3; i >= 2; i--) { const k = idx(i, j); relax(k, k + 1, a1, i, j); relax(k, k + N, a1, i, j); relax(k, k + N + 1, a2, i, j); relax(k, k + N - 1, a2, i, j); relax(k, k + N + 2, a3, i, j); relax(k, k + N - 2, a3, i, j); relax(k, k + 2 * N + 1, a3, i, j); relax(k, k + 2 * N - 1, a3, i, j); } for (let i = 1; i < N; i++) relax(idx(i, j), idx(i - 1, j), a1, i, j); }
    for (let k = 0; k < N * N; k++) { let h = H[k]; let u = U[k], l = L[k]; if (u < 1e5) { if (l > u) { const a = (l + u) / 2, q = Math.min((l - u) * .12, 1.5); u = a + q; l = a - q; } // soft clamp
        const kk = 3 + Math.min(D[k], 40) * .25, t = Math.max(kk - Math.abs(h - u), 0) / kk; let m = Math.min(h, u) - t * t * kk * .25; if (D[k] < 5) m = Math.min(h, u); const t2 = Math.max(kk - Math.abs(m - l), 0) / kk; h = Math.max(m, l) + (D[k] < 5 ? 0 : t2 * t2 * kk * .25); } H[k] = h; }
    progress(.64); await tick();
    // --- rounded foothills between the roads: they frame the valley and carry forest. Kept clear of roads, bridges, lots and water.
    const hq = new Float32Array(Q * Q).fill(1); for (const r of roads.list) for (let i = 0; i < r.n; i += 2) if (r.bridge[i] || r.tunnel[i]) { const a = (r.x[i] + WORLD) / (CS * 8), b = (r.z[i] + WORLD) / (CS * 8); for (let y = Math.max(0, Math.floor(b - 7)); y <= Math.min(Q - 1, b + 7); y++) for (let q = Math.max(0, Math.floor(a - 7)); q <= Math.min(Q - 1, a + 7); q++) hq[y * Q + q] = Math.min(hq[y * Q + q], smooth(2.5, 6.5, Math.hypot(q - a, y - b))); }
    const hs = (i, j) => { const u = i / 8, v = j / 8, a = Math.min(u | 0, Q - 2), b = Math.min(v | 0, Q - 2), p = u - a, q = v - b, o = b * Q + a; return (hq[o] * (1 - p) + hq[o + 1] * p) * (1 - q) + (hq[o + Q] * (1 - p) + hq[o + Q + 1] * p) * q; };
    const HL = new Uint8Array(N * N); for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const k = idx(i, j), d = D[k]; if (d < 48) continue; const x = i * CS - WORLD, z = j * CS - WORLD, dr = shore(x, z); if (dr < 90) continue; const m = smooth(48, 300, d) * smooth(90, 330, dr) * hs(i, j) * (1 - .9 * vidda(x, z)); if (m < .004) continue; const t = m * (.30 + .70 * smooth(-.30, .45, fbm(x / 430 + 21, z / 430 - 7, 3))); H[k] += 132 * t; HL[k] = 255 * t; } if (j % 256 === 0) { progress(.64); await tick(); } }
    // --- micro-relief: ridges, gullies and hummocks. Strong on slopes and high ground, gone beside roads, bridges, lots and water.
    for (let j = 1; j < N - 1; j++) { for (let i = 1; i < N - 1; i++) { const k = idx(i, j), d = D[k]; if (d < 12) continue; const h = H[k]; if (h < 3) continue; const x = i * CS - WORLD, z = j * CS - WORLD, m = smooth(12, 80, d) * smooth(3, 12, h) * hs(i, j); if (m < .01) continue; const up = smooth(60, 260, h) * (1 - .72 * vidda(x, z)), r = reliefAt(x / 380 + .13, z / 380) - .42, r2 = reliefAt(z / 118, x / 118 + .4) - .42; const hum = smooth(12, 34, d); H[k] = Math.max(h + (m * r * (7 + 34 * up) + hum * r2 * (1.7 + 5.5 * up)) , 2.2); } if (j % 256 === 0) await tick(); }
    const { F } = this; for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const k = idx(i, j); if ((i & 1) || (j & 1)) continue; const fx = i * CS - WORLD, fz = j * CS - WORLD, hl = HL[k] / 255; const f = Math.max(forest(fx, fz, H[k]), smooth(.13, .42, hl + .16 * noise(fx / 90, fz / 90)) * .78 * (1 - smooth(300, 400, H[k]))) * 255; F[k] = f; if (i + 1 < N) F[k + 1] = f; if (j + 1 < N) { F[k + N] = f; if (i + 1 < N) F[k + N + 1] = f; } } if (j % 256 === 0) { progress(.64 + .1 * j / N); await tick(); } }
  }
  sample(A, x, z) { const u = clamp((x + WORLD) / CS, 0, N - 1.001), v = clamp((z + WORLD) / CS, 0, N - 1.001), i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = idx(i, j); return (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fz) + (A[k + N] * (1 - fx) + A[k + N + 1] * fx) * fz; }
  height(x, z) { return this.sample(this.H, x, z); }
  edge(x, z) { return this.sample(this.D, x, z); }
  forestAt(x, z) { return this.sample(this.F, x, z) / 255; }
  normal(x, z, o) { const e = 2, a = this.height(x - e, z) - this.height(x + e, z), b = this.height(x, z - e) - this.height(x, z + e); return o.set(a, 2 * e, b).normalize(); }

  // ---------- rendering
  initMeshes(scene, tex, q) {
    this.group = new T.Group(); scene.add(this.group); this.mat = terrainMaterial(tex); this.lodScale = q; this.roots = []; this.todo = null;
    const node = (x, z, size) => { const n = { i: x, j: z, size, x: x * CS - WORLD + size / 2, z: z * CS - WORLD + size / 2, g: [], kids: null, mesh: null, on: false }; if (size > CHUNK) { const h = size / 2 / CS; n.kids = [[0, 0], [h, 0], [0, h], [h, h]].map(([a, b]) => node(x + a, z + b, size / 2)); } return n; };
    for (let j = 0; j < WORLD * 2 / 1024; j++) for (let i = 0; i < WORLD * 2 / 1024; i++) { const n = node(i * 1024 / CS, j * 1024 / CS, 1024); this.show(n, 3); this.roots.push(n); }
  }
  show(n, lod) { const g = this.geo(n, lod); if (!n.mesh) { n.mesh = new T.Mesh(g, this.mat); n.mesh.receiveShadow = true; n.mesh.matrixAutoUpdate = false; this.group.add(n.mesh); } n.mesh.geometry = g; n.mesh.visible = true; }
  hide(n) { if (n.mesh) n.mesh.visible = false; if (n.kids) for (const k of n.kids) this.hide(k); }
  /** one level of detail per tile size: 1024 m, 512 m, and 256 m with two densities */
  visit(n, cam, all) {
    const S = this.lodScale, h = n.size / 2, d = Math.max(Math.abs(cam.x - n.x), Math.abs(cam.z - n.z)) - h, own = n.size === 1024 ? 3 : n.size === 512 ? 2 : d < 170 * S ? 0 : 1, split = n.kids && d < (n.size === 1024 ? 1250 : 460) * S;
    if (split) { const need = n.kids.filter(k => !this.has(k)); if (all) for (const k of need) this.geo(k, k.kids ? 2 : 1); else if (need.length) this.want(need[0], need[0].kids ? 2 : 1, d); if (all || !need.length) { if (n.mesh) n.mesh.visible = false; for (const k of n.kids) this.visit(k, cam, all); return; } }
    let l = own; if (!n.g[l]) { if (all) this.geo(n, l); else { this.want(n, l, d); l = n.g[1] ? 1 : n.g[0] ? 0 : l; } } if (n.kids) for (const k of n.kids) this.hide(k); this.show(n, l); if (n.g[0] && d > 700) { n.g[0].setIndex(null); n.g[0].dispose(); n.g[0] = null; }
  }
  has(n) { return n.g.some(Boolean); }
  want(n, l, d) { const t = this.todo; if (!t || d < t.d) this.todo = { n, l, d }; }
  geo(c, lod) {
    if (c.g[lod]) return c.g[lod]; const st = 1 << lod, cells = (c.size || CHUNK) / CS / st, n = cells + 1, H = this.H, D = this.D, F = this.F, nv = n * n + 4 * n, P = new Float32Array(nv * 3), No = new Int8Array(nv * 4), A = new Uint8Array(nv * 4), i0 = c.i, j0 = c.j; let mn = 1e9, mx = -1e9;
    const put = (v, a, b, drop) => { const i = i0 + a * st, j = j0 + b * st, k = idx(i, j), h = H[k] - (lod && D[k] < [0, 7, 13, 26][lod] ? [0, .6, 1.8, 4.5][lod] : 0); P[v * 3] = i * CS - WORLD; P[v * 3 + 1] = h - drop; P[v * 3 + 2] = j * CS - WORLD; const e = lod > 1 ? 2 : 1, il = Math.max(i - e, 0), ir = Math.min(i + e, N - 1), jl = Math.max(j - e, 0), jr = Math.min(j + e, N - 1); let nx = (H[idx(il, j)] - H[idx(ir, j)]) / ((ir - il) * CS), nz = (H[idx(i, jl)] - H[idx(i, jr)]) / ((jr - jl) * CS), l = 1 / Math.hypot(nx, 1, nz); No[v * 4] = nx * l * 127; No[v * 4 + 1] = l * 127; No[v * 4 + 2] = nz * l * 127; A[v * 4] = clamp(D[k] * 4 + 40, 0, 255); A[v * 4 + 1] = F[k]; mn = Math.min(mn, h); mx = Math.max(mx, h); };
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) put(b * n + a, a, b, 0);
    let hol = false; if (this.holes?.size) for (let b = 0; b < cells && !hol; b++) for (let a = 0; a < cells; a++) if (this.isHole(i0 + a * st, j0 + b * st, st)) { hol = true; break; }
    const IX = this.ix ||= {}, keep = !hol && IX[cells], I = [], sk = 3 + lod * 6; if (!keep) for (let b = 0; b < cells; b++) for (let a = 0; a < cells; a++) { const v = b * n + a; if (hol && this.isHole(i0 + a * st, j0 + b * st, st)) continue; if ((a + b) & 1) I.push(v, v + n, v + 1, v + 1, v + n, v + n + 1); else I.push(v, v + n, v + n + 1, v, v + n + 1, v + 1); }
    for (let s = 0; s < 4; s++) for (let a = 0; a < n; a++) { const q = n * n + s * n + a, x = s === 2 ? 0 : s === 3 ? cells : a, y = s === 0 ? 0 : s === 1 ? cells : a; put(q, x, y, sk); if (a < cells && !keep) { const t = y * n + x, t2 = s < 2 ? t + 1 : t + n; if (s === 0 || s === 3) I.push(t, t2, q, t2, q + 1, q); else I.push(t, q, t2, t2, q, q + 1); } }
    const index = keep || new T.BufferAttribute(nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1); if (!keep && !hol) IX[cells] = index; // tiles of one size share their triangle list
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(No, 4, true)); g.setAttribute('aMix', new T.BufferAttribute(A, 4, true)); g.setIndex(index); g.boundingBox = new T.Box3(new T.Vector3(i0 * CS - WORLD, mn - sk, j0 * CS - WORLD), new T.Vector3(i0 * CS - WORLD + c.size, mx, j0 * CS - WORLD + c.size)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); return c.g[lod] = g;
  }
  /** cells removed where a tunnel mouth breaks through the hillside */
  makeHoles() { this.holes = new Set(); for (const r of this.roads.list) for (let i = 0; i < r.n; i++) if (r.tunnel[i]) { const R = r.half + 3; for (let u = -R; u <= R; u += 2) for (let v = -2; v <= 2; v += 2) { const x = r.x[i] + r.nx[i] * u + r.tx[i] * v, z = r.z[i] + r.nz[i] * u + r.tz[i] * v, a = Math.floor((x + WORLD) / CS), b = Math.floor((z + WORLD) / CS); let lo = 1e9; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lo = Math.min(lo, this.H[idx(a + p, b + q)]); if (lo < r.y[i] + 9.4) this.holes.add(b * N + a); } } }
  isHole(i, j, st) { for (let b = 0; b < st; b++) for (let a = 0; a < st; a++) if (this.holes.has((j + b) * N + i + a)) return true; return false; }
  update(cam) { const u = this.lu ||= new T.Vector3(1e9, 0, 0); if (this.todo) { const t = this.todo; this.todo = null; this.geo(t.n, t.l); u.x = 1e9; return; } if (Math.hypot(cam.x - u.x, cam.z - u.z) < 6) return; u.copy(cam); for (const n of this.roots) this.visit(n, cam, false); }
  prewarm(x, z) { this.todo = null; const c = new T.Vector3(x, 0, z); for (const n of this.roots) this.visit(n, c, true); }
}

/** GLSL shared by terrain, road verges and grass so everything blends. */
/** groundGrass for the vertex shader, sharpest texture level: exactly what the pixels of a tuft used to read */
const TUFT = `vec3 tuftGround(vec2 p){ vec3 n1=textureLod(tNoise,p*.0021,0.).rgb,n2=textureLod(tNoise,p*.017,0.).rgb; float dry=clamp((n1.r-.5)*2.2+(n2.g-.5)*1.1+.42,0.,1.);
  vec3 a=textureLod(tGrass,p*.19,0.).rgb, b=textureLod(tGrass,p.yx*.047+.3,0.).rgb; float l=dot(mix(a,b,.45),vec3(.33)); vec3 c=mix(vec3(.62,.88,.36),vec3(1.16,1.03,.58),dry); c=mix(c,vec3(.50,.66,.24),smoothstep(.52,.68,n2.b)*.7); return c*(l*l*8.+l*.85+.028)*(.80+.42*n2.r)*vec3(1.20,1.22,1.0); }
`;
export const GROUND_GLSL = /* glsl */`
uniform sampler2D tGrass,tDirt,tCliff,tNoise,tRelief; uniform float uWet;
vec3 groundGrass(vec2 p,out float dry){ vec3 n1=texture2D(tNoise,p*.0021).rgb,n2=texture2D(tNoise,p*.017).rgb; dry=clamp((n1.r-.5)*2.2+(n2.g-.5)*1.1+.42,0.,1.);
  vec3 a=texture2D(tGrass,p*.19).rgb, b=texture2D(tGrass,p.yx*.047+.3).rgb; float l=dot(mix(a,b,.45),vec3(.33)); vec3 c=mix(vec3(.62,.88,.36),vec3(1.16,1.03,.58),dry); c=mix(c,vec3(.50,.66,.24),smoothstep(.52,.68,n2.b)*.7); /* moss */ return c*(l*l*8.+l*.85+.028)*(.80+.42*n2.r); }
float heath(vec2 p){ return smoothstep(.50,.62,texture2D(tNoise,p*.0065).g)*smoothstep(.40,.60,texture2D(tNoise,p*.031).r); }
`;
const ROCK = /* glsl */`
vec3 rock(vec2 p,vec2 px,vec2 py,vec2 q,vec2 qx,vec2 qy,float s,float w){ vec3 r=vec3(0.); if(w<.997) r=textureGrad(tCliff,p*s,px*s,py*s).rgb*(1.-w); if(w>.003) r+=textureGrad(tCliff,q*s,qx*s,qy*s).rgb*w; return r; }
`;
function terrainMaterial(t) {
  const m = new T.MeshLambertMaterial(); m.uniforms = { tGrass: { value: t.grass }, tDirt: { value: t.dirt }, tDirtN: { value: t.dirt_n }, tCliff: { value: t.cliff }, tCliffN: { value: t.cliff_n }, tNoise: { value: t.noise }, tRelief: { value: t.relief }, uWet: t.uWet };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms); sunlit(s); s.fragmentShader = '#define SKYLIGHT\nuniform vec3 uEnvU,uEnvD;\n' + s.fragmentShader;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMix; varying vec3 vW; varying vec3 vWN; varying vec2 vMix;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position; vWN=normal; vMix=vec2((aMix.x*255.-40.)*.25,aMix.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; varying vec2 vMix; uniform sampler2D tDirtN,tCliffN;\n' + GROUND_GLSL + ROCK)
      .replace('#include <map_fragment>', /* glsl */`
      vec3 wn=normalize(vWN); float dist=length(vViewPosition); vec2 gx=dFdx(vW.xz),gy=dFdy(vW.xz); vec3 dX=dFdx(vW),dY=dFdy(vW);
      float fr=vMix.y; vec4 r1=texture2D(tRelief,vW.xz*.0047+.13), r2=texture2D(tRelief,vW.zx*.0213+.4); float s0=1.-wn.y, up=smoothstep(110.,330.,vW.y);
      vec2 rs=(r1.xy-.502)*(.55+1.5*smoothstep(.03,.22,s0)+.5*up)+(r2.xy-.502).yx*(.42+1.15*smoothstep(.03,.22,s0)+.45*up); rs*=smoothstep(1.,9.,vMix.x); vec3 n2=normalize(wn+vec3(rs.x,0.,rs.y));
      float dry; vec3 grass=groundGrass(vW.xz,dry)*vec3(1.20,1.22,1.0); vec3 nz=texture2D(tNoise,vW.xz*.011).rgb; float hol=(r1.a-.5)*1.2+(r2.a-.5)*1.3; /* + ridge, - hollow */
      vec3 dirt=vec3(.112,.085,.070); if(dist<420.&&(fr+(nz.g-.5)*.8>.25||vMix.x<7.||vW.y<5.||up>0.)) dirt=mix(textureGrad(tDirt,vW.xz*.23,gx*.23,gy*.23).rgb*1.9,dirt,smoothstep(240.,420.,dist));
      // heather and bilberry on the open slopes, straw-coloured grass on ridges, damp green in hollows
      float ht=dist>650.?.30:heath(vW.xz)*smoothstep(3.,12.,vMix.x)*(1.-fr*.7); vec3 hc=mix(vec3(.105,.062,.058),vec3(.075,.085,.035),nz.b)*(.6+1.1*dot(grass,vec3(.9))+.7*r2.b); grass=mix(grass,hc*1.25,clamp(ht*.75+up*.45*nz.r,0.,.85)); grass*=1.+.55*clamp(hol,-.8,.8); grass=mix(grass,grass*vec3(1.22,1.06,.80),clamp(hol*1.1,0.,1.)*.6);
      float slope=1.-n2.y; float nf2=dist<520.?textureGrad(tNoise,vW.xz*.085+vW.y*.06,gx*.085+dX.y*.06,gy*.085+dY.y*.06).r-.5:0.; float rk=smoothstep(.17,.25,slope+(nz.r-.5)*.12+nf2*.13+hol*.085+up*.075-.035*fr);
      vec3 bw=abs(wn); bw=pow(bw,vec3(4.)); bw/=bw.x+bw.y+bw.z; float sc=.052; vec3 cliff=vec3(.2);
      float tw=smoothstep(.34,.66,bw.y); bool sx=bw.x+nf2*.25>bw.z; vec2 sp=sx?vW.zy:vW.xy,spx=sx?dX.zy:dX.xy,spy=sx?dY.zy:dY.xy;
      if(rk>.004){ vec3 ca=rock(sp,spx,spy,vW.xz,dX.xz,dY.xz,sc,tw);
        float big=dot(rock(sp,spx,spy,vW.xz,dX.xz,dY.xz,.0093,tw),vec3(.33)); float fine=dot(rock(sp.yx,spx.yx,spy.yx,vW.zx,dX.zx,dY.zx,.21,tw),vec3(.33))/.146;
        float str=textureLod(tNoise,vec2((vW.x+vW.z)*.0045+vW.y*.004,vW.y*.021+nz.r*.35),clamp(dist*.004,0.,5.)).g; float cl=dot(ca,vec3(.33))/.146; float rel=pow(cl,2.7)*pow(fine,3.)*pow(big/.146,1.5); cliff=mix(vec3(1.),ca/.146,.55)*vec3(.142,.143,.144)*(.82+.36*str)*mix(1.,clamp(rel,.14,2.5),.92)*(1.+nf2*.6)*(1.+1.05*clamp(hol,-.75,.6)); cliff*=mix(vec3(1.),vec3(1.12,1.0,.80),smoothstep(.52,.7,nz.g)*.55); }
      float litter=smoothstep(.25,.7,fr+(nz.g-.5)*.8); vec3 forestFloor=mix(dirt*vec3(.95,.92,.72),grass*vec3(.62,.74,.55),.62+.5*(nz.b-.5));
      vec3 g=mix(grass,forestFloor,litter*(1.-smoothstep(150.,420.,dist)*.6));
      float farT=smoothstep(260.,900.,dist)*smoothstep(.18,.6,fr); g=mix(g,vec3(.026,.038,.020)*(.55+1.0*r2.b+.7*(nz.g-.5)),farT*.92); // tree cover seen from afar
      float scree=smoothstep(.10,.17,slope+hol*-.05)*up*(1.-rk); g=mix(g,dirt*vec3(.95,.98,1.02)*(.6+.8*r2.b),scree*.75);
      float edge=1.-smoothstep(.2,3.6,vMix.x+(nz.r-.5)*3.6+(r2.b-.4)*2.); g=mix(g,dirt*vec3(1.22,1.18,1.08),edge*.50);
      float bank=1.-smoothstep(.6,3.2,vW.y+(nz.g-.5)*2.); g=mix(g,dirt*vec3(1.25,1.15,.95),bank);
      vec3 col=mix(g,cliff,rk); float moss=rk*smoothstep(.55,.85,n2.y)*smoothstep(.4,.7,nz.b)*(1.-up); col=mix(col,grass*.8,moss*.6);
      float fell=smoothstep(-2420.,-2860.,vW.x)*smoothstep(700.,100.,vW.z); float snow=smoothstep(300.,400.,vW.y+fell*285.*smoothstep(45.,130.,vW.y)+(nz.r-.5)*110.-hol*70.)*smoothstep(.60,.78,n2.y+(nz.g-.5)*.16-hol*.10); col=mix(col,vec3(.80,.84,.90),snow);
      col*=mix(1.,.62,uWet*(1.-snow)); diffuseColor.rgb=col;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { float nf=1.-smoothstep(50.,260.,dist); vec3 d=vec3(rs.x,0.,rs.y)*(1.-snow*.55); if(rk>.004){ vec3 q=vec3(0.); if(bw.x>.01){ vec3 a=textureGrad(tCliffN,vW.zy*sc,dX.zy*sc,dY.zy*sc).xyz*2.-1.; q+=vec3(0.,a.y,a.x)*bw.x; } if(bw.y>.01){ vec3 b=textureGrad(tCliffN,vW.xz*sc,dX.xz*sc,dY.xz*sc).xyz*2.-1.; q+=vec3(b.x,0.,b.y)*bw.y; } if(bw.z>.01){ vec3 c=textureGrad(tCliffN,vW.xy*sc,dX.xy*sc,dY.xy*sc).xyz*2.-1.; q+=vec3(c.x,c.y,0.)*bw.z; } d+=q*rk*1.75*(.45+.55*nf); }
        if(dist<260.&&rk<.98){ vec3 dn=textureGrad(tDirtN,vW.xz*.23,gx*.23,gy*.23).xyz*2.-1.; d+=vec3(dn.x,0.,dn.y)*(1.-rk)*.60*nf; } normal=normalize(normal+mat3(viewMatrix)*d); }`);
  };
  return m;
}

/** Camera-following grass: every blade tuft is placed in the vertex shader from a small height window. */
export class Grass {
  constructor(terrain, tex, count, radius, flower = false) {
    this.t = terrain; this.W = 96; this.data = new Float32Array(this.W * this.W * 4); this.tex = new T.DataTexture(this.data, this.W, this.W, T.RGBAFormat, T.FloatType); this.tex.minFilter = this.tex.magFilter = T.NearestFilter; this.org = new T.Vector2(1e9, 0);
    const g = new T.InstancedBufferGeometry(), P = [], U = [], Nn = [], I = []; for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + .3, c = Math.cos(a) * .5, s = Math.sin(a) * .5, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); U.push(0, 0, 1, 0, 0, flower ? 1 : .75, 1, flower ? 1 : .75); for (let q = 0; q < 4; q++) Nn.push(0, 1, 0); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setIndex(I);
    const E = radius * 2, B = new Float32Array(count * 4), n = Math.ceil(Math.sqrt(count)); for (let i = 0; i < count; i++) { B[i * 4] = ((i % n) + Math.random()) / n * E; B[i * 4 + 1] = (((i / n) | 0) + Math.random()) / n * E; B[i * 4 + 2] = Math.random(); B[i * 4 + 3] = Math.random(); } for (let i = count - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; for (let k = 0; k < 4; k++) { const q = B[i * 4 + k]; B[i * 4 + k] = B[j * 4 + k]; B[j * 4 + k] = q; } } /* shuffled: drawing fewer thins the whole field evenly */ this.max = count; g.setAttribute('aB', new T.InstancedBufferAttribute(B, 4)); g.instanceCount = count;
    const m = new T.MeshLambertMaterial({ map: flower ? tex.lupine : tex.tuft, alphaTest: .32, side: T.DoubleSide }); this.u = { tWin: { value: this.tex }, uOrg: { value: this.org }, uCam: { value: new T.Vector3() }, uE: { value: E }, uTime: { value: 0 }, tGrass: { value: tex.grass }, tDirt: { value: tex.dirt }, tCliff: { value: tex.cliff }, tNoise: { value: tex.noise }, tRelief: { value: tex.relief }, uWet: tex.uWet };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); sunlit(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aB; uniform sampler2D tWin${flower ? ',tNoise' : ',tNoise,tGrass'}; varying float vK; ${flower ? '' : 'varying vec3 vG; ' + TUFT} uniform vec2 uOrg; uniform vec3 uCam; uniform float uE,uTime; varying vec2 vP; varying float vH;
      vec4 win(vec2 p){ vec2 q=(p-uOrg)/${CS.toFixed(1)}; vec2 f=fract(q); ivec2 i=ivec2(floor(q)); return mix(mix(texelFetch(tWin,i,0),texelFetch(tWin,i+ivec2(1,0),0),f.x),mix(texelFetch(tWin,i+ivec2(0,1),0),texelFetch(tWin,i+ivec2(1,1),0),f.x),f.y);} `)
        .replace('#include <begin_vertex>', `vec2 wp=aB.xy+uE*floor((uCam.xz-aB.xy)/uE+.5); vec4 w=win(wp); w.y-=40.*smoothstep(-2440.,-2760.,wp.x)*smoothstep(700.,100.,wp.y)*smoothstep(70.,120.,w.x); float d=distance(wp,uCam.xz)/(uE*.5);
        float k=smoothstep(.55,1.9,w.y+aB.z*1.7-.8)*(1.-smoothstep(.62,1.,d+aB.w*.18))*(1.-smoothstep(.12,.24,w.w))*(1.-.62*w.z*step(.4,aB.z)*smoothstep(4.,13.,w.y))*step(1.6,w.x);
        ${flower ? 'k*=smoothstep(.47,.58,textureLod(tNoise,wp*.0065,0.).g)*(1.-smoothstep(16.,26.,w.y))*(1.-w.z);' : ''} float sz=mix(.55,1.25,aB.z*aB.z)*(1.-.35*w.z*smoothstep(3.,12.,w.y)); float ca=cos(aB.w*6.28),sa=sin(aB.w*6.28); vec3 transformed=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca)*${flower ? 'vec3(.42,1.0,.42)' : 'vec3(1.25,.66,1.25)'}*sz*k;
        float wind=(sin(uTime*1.7+wp.x*.35+wp.y*.21)+.5*sin(uTime*3.1+wp.x*.9))*.05*position.y; transformed.xz+=wind*sz*k; transformed+=vec3(wp.x,w.x-.04,wp.y); vP=wp; vH=position.y; vK=aB.w; ${flower ? '' : 'if(k>0.) vG=tuftGround(wp); else vG=vec3(0.);'}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; varying float vH,vK;\n' + (flower ? '' : 'varying vec3 vG; uniform float uWet;\n')).replace('#include <map_fragment>', flower ? `vec4 fx=texture2D(map,vMapUv); vec3 tn=vK<.62?vec3(1.):vK<.85?vec3(1.7,.75,.95):vec3(1.5,1.45,.9); diffuseColor=vec4(fx.rgb*mix(vec3(1.),tn,smoothstep(.35,.45,vH)),fx.a);` : `vec4 tf=texture2D(map,vMapUv); if(tf.a<.32) discard; float al=tf.a,li=tf.r; vec3 g=vG; diffuseColor=vec4(mix(g*.95,g*1.75+vec3(.014,.016,.004),vH)*(.72+li*.75)*mix(1.,.7,uWet),al);`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    };
    m.customProgramCacheKey = () => 'grass' + flower; this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  density(k) { this.mesh.geometry.instanceCount = Math.floor(this.max * k); }
  update(p, time) {
    const { t, W } = this; this.u.uTime.value = time; this.u.uCam.value.copy(p); const i0 = clamp(Math.round((p.x + WORLD) / CS) - W / 2, 0, N - W), j0 = clamp(Math.round((p.z + WORLD) / CS) - W / 2, 0, N - W), ox = i0 * CS - WORLD, oz = j0 * CS - WORLD; if (Math.abs(ox - this.org.x) < 24 && Math.abs(oz - this.org.y) < 24) return; this.org.set(ox, oz);
    const d = this.data; for (let j = 0, q = 0; j < W; j++) for (let i = 0; i < W; i++, q += 4) { const k = (j0 + j) * N + i0 + i; d[q] = t.H[k]; d[q + 1] = t.D[k]; d[q + 2] = t.F[k] / 255; const sx = i0 + i < N - 1 ? t.H[k + 1] - t.H[k] : 0, sz = j0 + j < N - 1 ? t.H[k + N] - t.H[k] : 0; d[q + 3] = 1 - 1 / Math.hypot(sx / CS, 1, sz / CS); } this.tex.needsUpdate = true;
  }
}

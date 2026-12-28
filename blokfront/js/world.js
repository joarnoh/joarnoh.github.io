// Wereld: opbouw van een map, botsingen, raycasts en het navigatienet voor bots.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';
import { surface, scaleOf } from './textures.js';
import { buildProps } from './props.js';
import { makeSky, makeSun } from './sky.js';

const CH = 16, CELL = 4, STEP = .56;
export const RADIUS = .36;

export class World {
  constructor(map, gl, low, sky) {
    this.map = map; this.half = map.half; this.low = low;
    this.group = new THREE.Group(); this.buildColliders(); if (!gl) return;
    this.buildMeshes(); this.buildLight(); this.buildSky(gl, sky);
  }

  /* Vlakken worden fijner verdeeld bij de randen; per punt wordt berekend hoeveel omgevingslicht er kan komen. */
  buildMeshes() {
    const B = {}, V3 = THREE.Vector3, q = new THREE.Quaternion(), P = new V3(), N = new V3(), C = new V3(), ax = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
    const cuts = (L, fine) => { if (fine) return Array.from({ length: Math.ceil(L / .5) + 1 }, (_, i, n = Math.ceil(L / .5)) => i / n * L); if (L < .5) return [0, L]; if (L < 1.4) return [0, L * .3, L * .7, L]; const o = [0, .18, .55], n = Math.max(1, Math.round((L - 1.1) / 1.3)); for (let i = 1; i < n; i++) o.push(.55 + (L - 1.1) * i / n); return [...o, L - .55, L - .18, L]; };
    const F = [['x', 1], ['x', -1], ['y', 1], ['y', -1], ['z', 1], ['z', -1]];
    // long pieces are cut up so that each chunk of the map can be skipped when it is off screen
    const parts = []; for (const b of this.map.items) { if (b.hidden) continue; const h = Math.abs(Math.sin(b.x * 12.98 + b.z * 78.2 + b.y * 3.7) * 43758.5) % 1, nx = b.w > 90 || b.rot ? 1 : Math.ceil(b.w / (b.fine ? 11 : 15)), nz = b.w > 90 || b.rot ? 1 : Math.ceil(b.d / (b.fine ? 11 : 15)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) parts.push(nx * nz === 1 ? { ...b, hash: h } : { ...b, hash: h, w: b.w / nx, d: b.d / nz, x: b.x - b.w / 2 + b.w * (i + .5) / nx, z: b.z - b.d / 2 + b.d * (j + .5) / nz }); }
    for (const b of parts) {
      const cell = b.w > 90 ? '' : '|' + Math.floor((b.x + 60) / CH) + '|' + Math.floor((b.z + 60) / CH), k = b.tex || 'plain', cy = b.y + b.h / 2, onGround = b.y <= .02, big = b.w > 90, dim = { x: b.w, y: b.h, z: b.d }, col = rgb(b.c), hash = b.hash;
      const long = b.w >= b.h && b.w >= b.d ? 'x' : b.h >= b.d ? 'y' : 'z', wood = k === 'pine'; if (b.rot) q.setFromAxisAngle(ax[b.rot[0]], b.rot[1]);
      for (const [a, sg] of F) {
        if (a === 'y' && sg < 0 && onGround && !b.rot) continue; const tex = k === 'glow' ? k : a === 'y' && sg > 0 && b.top ? b.top : k === 'stud' ? 'plain' : a === 'y' && ['brick', 'facade', 'ribs'].includes(k) ? 'plain' : k, G = B[tex + cell] || (B[tex + cell] = { p: [], n: [], u: [], c: [], i: [] }), S = scaleOf(tex);
        const u = a === 'x' ? 'z' : 'x', v = a === 'y' ? 'z' : 'y', cu = big ? [0, dim[u]] : cuts(dim[u], b.fine), cv = big ? [0, dim[v]] : cuts(dim[v], b.fine), base = G.p.length / 3, off = b.fine ? 0 : tex === 'osb' ? Math.round(hash * 9) * 1.22 : tex === 'pine' ? Math.round(hash * 40) * .15625 : 0;
        for (const t of cv) for (const s of cu) {
          P.set(0, 0, 0); P[a] = sg * dim[a] / 2; P[u] = s - dim[u] / 2; P[v] = t - dim[v] / 2; N.set(0, 0, 0); N[a] = sg; let lu = P[u], lv = P[v]; if (b.rot) { P.applyQuaternion(q); N.applyQuaternion(q); } P.x += b.x; P.y += cy; P.z += b.z;
          if (b.rot) { lu += b.x; lv += cy; } else { lu = P[u]; lv = P[v]; } let U = lu, W = lv; if (wood) { if (long === v) { U = lv; W = lu; } W = (long === v ? s : t) + off; if (W - off > .3) W = off + (W - off) % .625; U += hash * 3; } else U += off;
          G.p.push(P.x, P.y, P.z); G.n.push(N.x, N.y, N.z); G.u.push(U * S, W * S);
          const o = tex === 'glow' || big ? 1 : this.ambient(P, N) * (b.dim || 1), m = .93 + .1 * Math.sin(P.x * .83 + P.y * 1.3 + 1) * Math.sin(P.z * .71 + P.y + 2), g = k === 'glow' ? 1 : (.3 + .7 * o) * m; let [r0, g0, b0] = col;
          if (tex === 'osb' && P.y < .62 && a !== 'y') { const w = (1 - P.y / .62) ** 1.6 * (.55 + .35 * Math.sin(P.x * 2.3 + P.z * 1.9)) * .9; r0 += (.1 - r0) * w; g0 += (.066 - g0) * w; b0 += (.042 - b0) * w; } if (b.grass) { const w = grassy(P.x, P.z, this.half); r0 += (b.grass[0] - r0) * w; g0 += (b.grass[1] - g0) * w; b0 += (b.grass[2] - b0) * w; }
          G.c.push(r0 * g, g0 * g, b0 * g);
        }
        const nu = cu.length, flip = (a === 'x' ? -1 : a === 'y' ? -1 : 1) * sg < 0;
        for (let t = 0; t < cv.length - 1; t++) for (let s = 0; s < nu - 1; s++) { const A = base + t * nu + s, D = A + nu; flip ? G.i.push(A, D, A + 1, A + 1, D, D + 1) : G.i.push(A, A + 1, D, A + 1, D + 1, D); }
      }
    }
    for (const key in B) { const k = key.split('|')[0], G = B[key], g = new THREE.BufferGeometry(); for (const [n, d, w] of [['position', G.p, 3], ['normal', G.n, 3], ['uv', G.u, 2], ['color', G.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, w)); g.setIndex(G.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, surface(k, this.low)); m.updateMatrix(); m.castShadow = m.receiveShadow = k !== 'glow'; m.matrixAutoUpdate = false; m.userData.tex = k; this.group.add(m); }
    const L = [...(this.map.props || [])]; if (this.map.terrain) this.buildTerrain(this.map.terrain, L);
    if (this.map.tufts) { const c = ['#c9c79a', '#a9b27a', '#d8cf9f', '#8f9c62']; for (let i = 0, n = 0; i < 9000 && n < this.map.tufts * (this.low ? .3 : 1); i++) { const x = (rnd() * 2 - 1) * (this.half - .3), z = (rnd() * 2 - 1) * (this.half - .3), w = grassy(x, z, this.half), near = !this.free(x, z, 0, .5, .45); if (rnd() > w * .8 + (near ? .3 : .015) || !this.free(x, z, 0, .5, .12)) continue; L.push({ t: 'tuft', x, y: 0, z, ry: rnd() * 6, s: .6 + rnd() * .8, sy: .7 + rnd() * .7, c: c[n++ % 4] }); } for (let i = 0; i < 260; i++) { const x = (rnd() * 2 - 1) * this.half * .98, z = (rnd() * 2 - 1) * this.half * .98; if (this.free(x, z, 0, .3, .1)) L.push({ t: 'rock', x, y: .01, z, ry: rnd() * 6, s: .03 + rnd() ** 4 * .13, c: '#b3a490' }); } }
    buildProps(L, this.group, this.low);
  }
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
    const n = 120, W = 360, h = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)) - this.half - 1.6; if (d < 0) return -.7; const s = Math.min(1, d / 5); return -.1 + s * s * (3 - 2 * s) * (1.2 + .8 * Math.sin(x * .13) * Math.cos(z * .11)) + Math.max(0, d - 14) * (T.rise || .1) * (.65 + .5 * Math.sin(x * .031 + 1) * Math.cos(z * .027) + .22 * Math.sin(x * .09 + z * .07)); };
    const g = new THREE.PlaneGeometry(W, W, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv, c = [], a = rgb(T.c1), b = rgb(T.c2);
    for (let i = 0; i < p.count; i++) { const k = v => Math.sign(v) * (Math.abs(v) / 180) ** 1.35 * 180, x = k(p.getX(i)), z = k(p.getZ(i)); p.setXYZ(i, x, h(x, z), z); u.setXY(i, x * .28, z * .28); const m = .5 + .5 * Math.sin(x * .19 + Math.sin(z * .23) * 2) * Math.cos(z * .17); c.push(...a.map((v, j) => v + (b[j] - v) * m)); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, surface(T.tex, this.low)); m.receiveShadow = true; this.group.add(m);
    for (let i = 0; i < (T.trees || 0); i++) { const A = rnd() * 6.283, d = this.half + 9 + rnd() ** 1.4 * 74, x = Math.cos(A) * d * 1.2, z = Math.sin(A) * d * 1.2; if (Math.max(Math.abs(x), Math.abs(z)) < this.half + 6) continue; props.push({ t: T.kind || 'tree', far: true, x, y: h(x, z) - .1, z, ry: rnd() * 6, s: 1.1 + rnd() * 1.2, sy: .85 + rnd() * .4, c: (T.kind === 'fir' ? ['#ffffff', '#dfe6e0', '#c9d4cc', '#eef0e6'] : ['#cfd6a8', '#b7c78f', '#dcd9a4', '#a9b98a'])[i % 4] }); }
  }

  buildColliders() {
    const s = this.map.items.filter(b => b.solid);
    this.n = s.length; const C = this.C = new Float32Array(this.n * 6);
    s.forEach((b, i) => C.set([b.x - b.w / 2, b.y, b.z - b.d / 2, b.x + b.w / 2, b.y + b.h, b.z + b.d / 2], i * 6));
    const G = this.G = Math.ceil((this.half + 12) * 2 / CELL); this.off = G * CELL / 2;
    this.cells = Array.from({ length: G * G }, () => []);
    for (let i = 0; i < this.n; i++) {
      const [x0, x1, z0, z1] = [this.ci(C[i * 6]), this.ci(C[i * 6 + 3]), this.ci(C[i * 6 + 2]), this.ci(C[i * 6 + 5])];
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) this.cells[z * G + x].push(i);
    }
  }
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
    e.p.x = Math.max(-B, Math.min(B, e.p.x)); e.p.z = Math.max(-B, Math.min(B, e.p.z));
  }
  axis(e, a, d) {
    if (!d) return;
    const p = e.p, old = p[a], o = a === 'x' ? 0 : 2; p[a] += d;
    for (let n = 0; n < 4; n++) {
      const i = this.overlap(p.x, p.z, p.y + .001, p.y + e.h); if (i < 0) return;
      const top = this.C[i * 6 + 4];
      if (e.ground && top - p.y <= STEP && this.free(p.x, p.z, top + .002, top + e.h)) { e.stepY = (e.stepY || 0) + top - p.y; p.y = top; continue; }
      p[a] = d > 0 ? this.C[i * 6 + o] - RADIUS - .002 : this.C[i * 6 + o + 3] + RADIUS + .002;
      e.v[a] = 0; e.blocked = true;
    }
    if (!this.free(p.x, p.z, p.y + .001, p.y + e.h)) p[a] = old;
  }
  fall(e, d) {
    const p = e.p, was = e.ground; e.ground = false;
    p.y += d;
    const i = this.overlap(p.x, p.z, p.y, p.y + e.h);
    if (i >= 0) {
      if (d <= 0) { p.y = this.C[i * 6 + 4]; e.ground = true; e.v.y = 0; }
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
    const C = this.C; let t = max, ax = -1, sg = 0;
    const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (let k = 0, e = this.n * 6; k < e; k += 6) {
      let a = (C[k] - o.x) * ix, b = (C[k + 3] - o.x) * ix; const x0 = a < b ? a : b, x1 = a < b ? b : a;
      if (x1 < 0 || x0 > t) continue;
      a = (C[k + 2] - o.z) * iz; b = (C[k + 5] - o.z) * iz; const z0 = a < b ? a : b, z1 = a < b ? b : a;
      if (z0 > x1 || x0 > z1) continue;
      a = (C[k + 1] - o.y) * iy; b = (C[k + 4] - o.y) * iy; const y0 = a < b ? a : b, y1 = a < b ? b : a;
      const n = Math.max(x0, y0, z0), f = Math.min(x1, y1, z1);
      if (n > f || f < 0 || n > t || n < 0) continue;
      t = n; ax = n === x0 ? 0 : n === y0 ? 1 : 2; sg = ax === 0 ? -Math.sign(d.x) : ax === 1 ? -Math.sign(d.y) : -Math.sign(d.z);
    }
    if (d.y < 0) { const g = -o.y * iy; if (g >= 0 && g < t) { t = g; ax = 1; sg = 1; } }
    return { t, axis: ax, sign: sg };
  }
  sees(a, b) {
    const d = SEE.subVectors(b, a), l = d.length(); if (l < .01) return true;
    d.divideScalar(l); return this.ray(a, d, l).t >= l - .01;
  }

  buildLight() {
    const L = this.map.light, H = this.half;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemi * (this.low ? 1 : .16));
    const s = this.sun = new THREE.DirectionalLight(L.sun, L.power);
    this.sunDir = new THREE.Vector3(...L.dir).normalize();
    s.position.copy(this.sunDir).multiplyScalar(70); s.castShadow = true;
    Object.assign(s.shadow.camera, { left: -H * 1.35, right: H * 1.35, top: H * 1.3, bottom: -H * 1.3, near: 5, far: 140 });
    s.shadow.bias = -.0004; s.shadow.normalBias = .03;
    this.group.add(this.hemi, s, s.target);
  }
  buildSky(gl, size) {
    this.dome = makeSky(gl, this.map.sky, this.sunDir, size || 512); this.sunS = makeSun(this.sunDir); this.sunS.material.opacity = 0; this.group.add(this.sunS);
    // stofjes die in het zonlicht zweven
    const p = new Float32Array(1500).map((_, i) => i % 3 === 1 ? rnd() * 5 + .2 : (rnd() * 2 - 1) * this.half), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff1d0', size: .018, transparent: true, opacity: .5, depthWrite: false })); this.dust.frustumCulled = false; if (!this.low) this.group.add(this.dust);
  }
  tick(dt, cam) {
    this.time = (this.time || 0) + dt; this.sunS.position.copy(cam).addScaledVector(this.sunDir, 170); const seen = this.ray(cam, this.sunDir, 90).t >= 89 ? 1 : 0; this.sunS.material.opacity += (seen - this.sunS.material.opacity) * Math.min(1, dt * 9);
    const p = this.dust.geometry.attributes.position; if (!this.low && (this.odd = !this.odd)) { dt *= 2; for (let i = 0; i < p.count; i++) { p.array[i * 3] += Math.sin(this.time * .4 + i) * dt * .12 + dt * .05; p.array[i * 3 + 1] += Math.cos(this.time * .3 + i * 2) * dt * .05; if (p.array[i * 3] > this.half) p.array[i * 3] = -this.half; } p.needsUpdate = true; }
  }
  // far away details are switched off; checked a few times a second
  detail(cam) { for (const o of this.group.children) { const R = o.userData.range; if (R) o.visible = o.userData.mid.distanceTo(cam) < R; } }
  setLow(low) { if (this.low === low) return; this.low = low; this.group.traverse(o => { if (o.userData.tex) o.material = surface(o.userData.tex, low); }); this.hemi.intensity = this.map.light.hemi * (low ? 1 : .16); }

  dispose() { this.group.traverse(o => { if (o.geometry && !o.userData.keep && !o.isSprite) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.dome.dispose(); this.sun.shadow.map?.dispose(); }

  /* ---------- navigatie ---------- */
  buildNav() {
    const H = this.half, N = H * 2, at = Array.from({ length: N * N }, () => []), X = [], Y = [], Z = [], C = this.C;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i - H + .5, z = j - H + .5; let ys = [0];
      for (const c of this.cells[this.ci(z) * this.G + this.ci(x)].concat(this.cells[this.ci(z + RADIUS) * this.G + this.ci(x + RADIUS)], this.cells[this.ci(z - RADIUS) * this.G + this.ci(x - RADIUS)])) {
        const k = c * 6; if (x + RADIUS > C[k] && x - RADIUS < C[k + 3] && z + RADIUS > C[k + 2] && z - RADIUS < C[k + 5]) ys.push(C[k + 4]);
      }
      ys = [...new Set(ys)].sort((a, b) => a - b).filter(y => this.free(x, z, y + .002, y + 1.8));
      for (const y of ys) { at[j * N + i].push(X.length); X.push(x); Y.push(y); Z.push(z); }
    }
    const n = X.length, E = Array.from({ length: n }, () => []), R = Array.from({ length: n }, () => []);
    const link = (a, b, c) => {
      const up = Y[b] - Y[a]; if (up > 1.05 || up < -4.2) return false;
      const top = Math.max(Y[a], Y[b]);
      if (!this.free((X[a] + X[b]) / 2, (Z[a] + Z[b]) / 2, top + (Math.abs(up) < .6 ? .5 : .02), top + 1.8)) return false;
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
    let f, b; for (let k = 0; k < 12; k++) { start = this._near(at, X, Y, Z, N, (k * 7 % 23) - 11, 0, this.map.zoneA[1] - k % 3 * 2); if (Y[start] > .3) continue; f = flood(E, 2); b = flood(R, 1); let c = 0; for (let i = 0; i < n; i++) c += f[i] & b[i]; if (c > n * .5) break; }
    const ok = new Uint8Array(n), good = [];
    for (let i = 0; i < n; i++) if (f[i] && b[i]) { ok[i] = 1; good.push(i); }
    for (let c = 0; c < at.length; c++) at[c] = at[c].filter(i => ok[i]);
    this.nav = { X, Y, Z, E, N, at, n, ok, good, g: new Float32Array(n), from: new Int32Array(n), mark: new Int32Array(n), run: 0 };
  }
  _near(at, X, Y, Z, N, x, y, z) {
    const H = this.half, ci = Math.floor(x + H), cj = Math.floor(z + H);
    for (let r = 0; r < 9; r++) {
      let best = -1, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        for (const a of at[j * N + i]) { const d = (X[a] - x) ** 2 + (Z[a] - z) ** 2 + ((Y[a] - y) * 3) ** 2; if (d < bd) { bd = d; best = a; } }
      }
      if (best >= 0) return best;
    }
    return 0;
  }
  near(p) { const n = this.nav; return this._near(n.at, n.X, n.Y, n.Z, n.N, p.x, p.y, p.z); }
  node(i) { const n = this.nav; return new THREE.Vector3(n.X[i], n.Y[i], n.Z[i]); }
  path(from, to) {
    const n = this.nav, a = this.near(from), b = typeof to === 'number' ? to : this.near(to), run = ++n.run, { X, Y, Z, E, g, mark } = n;
    const h = i => Math.hypot(X[i] - X[b], Z[i] - Z[b]) + Math.abs(Y[i] - Y[b]) * .5;
    const heap = [], F = [];
    const push = (i, f) => { let k = heap.length; heap.push(i); F.push(f); while (k) { const p = k - 1 >> 1; if (F[p] <= F[k]) break; swap(p, k); k = p; } };
    const swap = (p, k) => { [heap[p], heap[k]] = [heap[k], heap[p]]; [F[p], F[k]] = [F[k], F[p]]; };
    const pop = () => { const r = heap[0], l = heap.pop(), lf = F.pop(); if (heap.length) { heap[0] = l; F[0] = lf; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[c + 1] < F[c]) c++; if (F[k] <= F[c]) break; swap(k, c); k = c; } } return r; };
    g[a] = 0; mark[a] = run; n.from[a] = -1; push(a, h(a));
    while (heap.length) {
      const c = pop();
      if (c === b) { const out = []; for (let k = b; k >= 0; k = n.from[k]) out.push(k); return out.reverse(); }
      const e = E[c];
      for (let k = 0; k < e.length; k += 2) { const q = e[k]; if (!n.ok[q]) continue; const w = g[c] + e[k + 1]; if (mark[q] !== run || w < g[q] - 1e-4) { mark[q] = run; g[q] = w; n.from[q] = c; push(q, w + h(q)); } }
    }
    return [];
  }
}
const SEE = new THREE.Vector3();

let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, NEAR = [];
const DIRS = Array.from({ length: 26 }, (_, i) => { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996 + .31; return [Math.cos(a) * r + 1e-4, y + 1e-4, Math.sin(a) * r + 1e-4]; });
// waar gras groeit: plekken met ruis, meer langs de rand
function grassy(x, z, H) { const n = Math.sin(x * .31 + Math.sin(z * .23) * 1.7) * Math.cos(z * .37 + Math.sin(x * .19) * 1.4) * .5 + .5 + Math.sin(x * 1.3 + z * .9) * .12, e = Math.max(Math.abs(x), Math.abs(z)) / H; return Math.max(0, Math.min(1, (n - .56) * 3 + Math.max(0, e - .86) * 4)); }

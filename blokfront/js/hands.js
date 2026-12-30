// First person hands: a gloved hand with a real skeleton. Fingers close one joint at a time until they touch what they hold.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';
import { skin, smin, cap } from './solid.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// hand frame: wrist at the origin, fingers to -z, palm to -y, thumb to -x (right hand; the left one is mirrored)
const F = [ // knuckle, lengths of the three bones, radii, sideways fan
  { o: [-.029, .002, -.086], l: [.043, .026, .023], r: [.0104, .0096, .009, .0080], fan: .07 }, { o: [-.0088, .0052, -.091], l: [.047, .030, .024], r: [.0106, .0098, .0092, .0082], fan: .015 },
  { o: [.0112, .0034, -.0865], l: [.044, .028, .023], r: [.0101, .0094, .0088, .0079], fan: -.045 }, { o: [.0295, -.0015, -.0765], l: [.035, .021, .020], r: [.0092, .0084, .0079, .0070], fan: -.12 }];
const TH = { o: [-.0215, -.0095, -.020], l: [.044, .034, .027], r: [.0148, .0122, .0110, .0094] }, TD = V(-.60, -.24, -.76).normalize(), TF = V(.92, -.42, .0); TF.addScaledVector(TD, -TF.dot(TD)).normalize();
export const PALM = [.001, -.0165, -.054];
const TQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(TF.clone().negate(), TD.clone().negate()), TF.clone().negate(), TD.clone().negate()));
const EX = V(1, 0, 0), EY = V(0, 1, 0), EZ = V(0, 0, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const thumbQ = (opp, abd, out) => out.setFromAxisAngle(EZ, opp).multiply(qb.setFromAxisAngle(EY, abd)).multiply(TQ);

// bone positions for a pose: fingers [spread, a, b, c] four times, thumb [opposition, abduction, base, middle, tip]
export const OPEN = [0, .25, .3, .2, 0, .25, .3, .2, 0, .27, .32, .2, 0, .3, .34, .22, .1, .1, .12, .15, .15], FLAT = [0, .04, .06, .04, 0, .02, .05, .04, 0, .03, .06, .04, 0, .06, .08, .05, -.05, -.05, .02, .05, .05];
function chain(i, a, out) { // points of one finger or the thumb in hand space
  const T = i === 4, D = T ? TH : F[i], q = T ? thumbQ(a[0], a[1], qa).multiply(qb.setFromAxisAngle(EX, -a[2])) : qa.setFromAxisAngle(EY, D.fan + a[0]).multiply(qb.setFromAxisAngle(EX, -a[1]));
  let p = V(...D.o); out[0] = p; for (let k = 0; k < 3; k++) { if (k) q.multiply(qb.setFromAxisAngle(EX, -a[(T ? 2 : 1) + k])); p = p.clone().add(V(0, 0, -D.l[k]).applyQuaternion(q)); out[k + 1] = p; } return out;
}

/* ---- the mesh, made once ---- */
let base = null;
export const BONES = { F, TH, chain }; // for the fitting tool
export function handGeo(fine = .0020) {
  if (base) return base; const rest = F.map((d, i) => chain(i, [0, .10, .06, .04], [])), th = chain(4, [0, 0, 0, .04, .04], []), A = v => [v.x, v.y, v.z], R = rest.map(c => c.map(A)), T = th.map(A);
  const pads = [[[-.012, -.001, -.004], R[0][0], .0135, .0118], [[-.003, .001, -.004], R[1][0], .0135, .0122], [[.006, 0, -.004], R[2][0], .0135, .0118], [[.013, -.002, -.004], R[3][0], .013, .0108], [[.020, -.0085, -.014], [.0275, -.0075, -.058], .013, .0118], [[-.013, -.008, -.012], T[1], .0135, .0128], [[-.022, -.004, -.060], [.018, -.005, -.056], .0115, .0110]], wr = [[0, 0, .012], [0, 0, -.006], .0215, .0205];
  const digit = (x, y, z, P, r) => { let d = 9; for (let k = 0; k < 3; k++) d = Math.min(d, cap(x, y, z, P[k], P[k + 1], r[k], r[k + 1])); return d; };
  const near = (x, y, z) => { let b = 9, n = -1; for (let i = 0; i < 5; i++) { const d = i < 4 ? digit(x, y, z, R[i], F[i].r) : digit(x, y, z, T, TH.r); if (d < b) { b = d; n = i; } } return [b, n]; };
  const f0 = (x, y, z) => {
    let p = 9; for (const c of pads) p = smin(p, cap(x, y, z, c[0], c[1], c[2], c[3]), .012); const wy = y * 1.18; p = smin(p, cap(x * .86, wy, z, wr[0], wr[1], wr[2], wr[3]), .022);
    let d = 9; for (let i = 0; i < 4; i++) d = smin(d, digit(x, y, z, R[i], F[i].r), .0016); d = smin(d, digit(x, y, z, T, TH.r), .004); return smin(d, p, .007);
  };
  // where a point sits along a finger: 0 at the knuckle, 1, 2, 3 at the end
  const along = (i, x, y, z) => { const P = i < 4 ? R[i] : T; let b = 9, t = 0; for (let k = 0; k < 3; k++) { const a = P[k], c = P[k + 1], ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], h = ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), q = Math.max(0, Math.min(1, h)), d = Math.hypot(x - a[0] - ux * q, y - a[1] - uy * q, z - a[2] - uz * q); if (d < b - 1e-6) { b = d; t = k + (k === 0 ? Math.min(1, h) : q); } } return t; };
  // raised parts: moulded guard over the knuckles, pads on the backs of the fingers, strap around the wrist; sunk seams
  const relief = (x, y, z) => {
    let h = 0, m = 0; const [d, i] = near(x, y, z);
    if (z > -.012 && z < .008) { const k = sst(-.012, -.0105, z) * sst(.008, .0065, z); h += .0021 * k; m = k > .5 ? 2 : m; if (x > -.012 && x < .010 && y > 0 && z > -.009 && z < .005) h += .0011 * sst(-.012, -.0105, x) * sst(.010, .0085, x); }
    const back = y > -.002; if (back) for (let j = 0; j < 4; j++) { const o = F[j].o, u = (x - o[0]) / .0098, v = (z - o[2] - .001) / .0135, e = u * u * u * u + v * v * v * v; if (e < 1.35 && y > o[1] + .002) { const k = sst(1.3, .86, e); h = Math.max(h, .0034 * k - .0009 * (Math.abs(v) < .12 ? 1 : 0)); if (k > .35) m = 2; } }
    if (i >= 0 && d < .004) {
      const t = along(i, x, y, z), P = i < 4 ? R[i] : T, k0 = Math.min(2, Math.floor(Math.max(0, t))), up = (y - (P[k0][1] + (P[k0 + 1][1] - P[k0][1]) * (t - k0))) / (i < 4 ? F[i].r[k0] : TH.r[k0]);
      if (i < 4 && up > .45 && t > .38 && t < 1.82) { const c = t < 1 ? [.40, .84] : [1.2, 1.78], k = sst(c[0], c[0] + .07, t) * sst(c[1], c[1] - .07, t) * sst(.45, .62, up); h += .0014 * k; if (k > .45) m = 2; }
      const s = Math.abs(t - 2.06); if (t > 1.5) h -= .0006 * sst(.05, .015, s); if (t > 2.06) m = 1; if (i < 4 && up < -.25 && t > .2) m = 1;
      if (t > .85) for (const c of [1, 2]) h -= .00055 * sst(.10, .02, Math.abs(t - c - .02)) * (up < 0 ? 1.4 : .5);
    }
    if (m === 0 && y < -.0105 && z < 0) m = 1; return [h, m];
  };
  const f = (x, y, z) => { const d = f0(x, y, z); if (d > .006 || d < -.006) return d; return d - relief(x, y, z)[0] + Math.sin(x * 390 + y * 210) * Math.sin(z * 330 - y * 260) * .00022; };
  const mask = [], g = skin(f, [-.104, -.052, -.202], [.046, .034, .040], fine, (p, ao) => { const m = relief(...p)[1]; mask.push(m, ao); return [1, 1, 1]; });
  // which bones move a point
  const P = g.attributes.position, si = [], sw = []; for (let v = 0; v < P.count; v++) {
    const x = P.getX(v), y = P.getY(v), z = P.getZ(v), [, i] = near(x, y, z), D = i < 4 ? F[i] : TH, c = i < 4 ? R[i] : T, a = c[0], b = c[1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], l = Math.hypot(ux, uy, uz), s0 = ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / l, o = 1 + i * 3; // distance past the knuckle
    let w = [0, 0, 0, 0]; const t = along(i, x, y, z), k0 = i < 4 ? sst(-.008, .012, s0) : sst(-.004, .030, s0), d1 = (t - 1) * (t < 1 ? D.l[0] : D.l[1]), d2 = (t - 2) * (t < 2 ? D.l[1] : D.l[2]), k1 = sst(-.0075, .0075, d1), k2 = sst(-.0065, .0065, d2); w = [1 - k0, k0 * (1 - k1), k0 * k1 * (1 - k2), k0 * k1 * k2]; si.push(0, o, o + 1, o + 2); sw.push(...w);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return base = { g, mask, rest: [.10, .06, .04] };
}
function tinted(col) { // same shape, own colours
  const B = handGeo(), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, B.g.attributes[k]); g.setIndex(B.g.index);
  const C = [rgb(col), rgb('#2a2826'), rgb('#17181a'), rgb('#b9ad94')], c = new Float32Array(B.mask.length / 2 * 3); for (let i = 0; i < B.mask.length; i += 2) { const q = C[B.mask[i]], a = B.mask[i + 1], n = .9 + .1 * Math.sin(i * 12.9898); for (let k = 0; k < 3; k++) c[i / 2 * 3 + k] = q[k] * a * n; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const sleeves = {};
function sleeve(col, band) { // from the wrist (origin) backwards along +z
  const key = col + band; if (sleeves[key]) return sleeves[key]; const L = rgb(col), S = band ? rgb(band) : L.map(v => v * .8), p = [], u = [], c = [], ix = [], nu = 44, nv = 96, len = .58;
  const nz = (a, b, c) => Math.sin(a * 1.7 + Math.sin(b * 1.3 + c) * 1.8) * Math.cos(b * 1.9 + Math.sin(a * 2.1 - c) * 1.5), DK = L.map((v, i) => v * [.42, .44, .40][i]), LI = L.map((v, i) => v * 1.22 + [.020, .017, .010][i]);
  // three tones of printed cloth; the pattern runs all the way round without a seam
  const PR = (t, q) => { const x = Math.cos(q) * 2.1, y = Math.sin(q) * 2.1, a = nz(x + t * 19, y - t * 13, 1.3), b = nz(x * 1.3 - t * 27, y * 1.3 + t * 21, 4.2); return a > .22 ? DK : b > .38 ? LI : L; };
  const R = (t, q) => .0315 + t * .034 + (t < .024 ? -.0035 * (1 - t / .024) : 0) + (t > .048 ? 1 : 0) * sst(.048, .09, t) * (.0036 * Math.sin(t * 75 + Math.sin(q * 2 + t * 9) * 1.9) * (.35 + .65 * Math.sin(q + t * 6) ** 2) * (1 - t * .4) + .0015 * Math.sin(q * 3 + t * 31) + .0011 * Math.sin(q * 5 - t * 47)) + (t > .038 && t < .047 ? -.0014 : 0);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, q = i / nu * 6.2832, r = R(t, q), k = Math.max(.4, Math.min(1.12, 1 + (r - .0315 - t * .034) * 90)), z = t > .012 && t < .026 ? S : PR(t, q); p.push(Math.cos(q) * r * 1.06, Math.sin(q) * r * .96, .004 + t * len); u.push(i / nu * 2.4, t * 4); c.push(z[0] * k, z[1] * k, z[2] * k); if (j < nv && i < nu) { const o = j * (nu + 1) + i; ix.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); } }
  // folded edge at the front so that you never look into an open tube
  const o0 = p.length / 3; for (let i = 0; i <= nu; i++) { const q = i / nu * 6.2832; p.push(Math.cos(q) * .021, Math.sin(q) * .019, .010); u.push(i / nu * 2.4, .1); c.push(L[0] * .25, L[1] * .25, L[2] * .25); if (i < nu) ix.push(o0 + i, o0 + i + 1, i + 1, o0 + i, i + 1, i); }
  const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', p, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return sleeves[key] = g;
}

// the same hand with fewer points, bent once and for all around a grip: for the operators in the field
let soft_ = null; // the coarse hand is made once
export function bakedHand(side, col, pose) {
  const keep = base; base = soft_; const B = handGeo(.0066); soft_ = B; base = keep; const h = new Hand('right'), s = side === 'left' ? -1 : 1, box = solidOf([[0, 0, .0, .0155, .06, .021, 0, .007]], 1), g = grasp('right', [.011, 0, .017], [-.75, 0, -.66], [.66, 0, -.75], box, { th: [1.1, -.05], thMax: [.9, .9, .8] }); h.set(pose || g.a);
  const inv = [], M = new THREE.Matrix4(); { const r = new Hand('right'); r.bones[0].updateMatrixWorld(true); for (const b of r.bones) inv.push(b.matrixWorld.clone().invert()); } h.bones[0].updateMatrixWorld(true); const mats = h.bones.map((b, i) => M.clone().multiplyMatrices(b.matrixWorld, inv[i])), P = B.g.attributes.position, N = B.g.attributes.normal, si = B.g.attributes.skinIndex, sw = B.g.attributes.skinWeight, n = P.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), v = V(), a = V(), d = V(), C = [rgb(col), rgb('#2a2826'), rgb('#17181a')];
  for (let i = 0; i < n; i++) { a.set(0, 0, 0); d.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (!w) continue; const m = mats[si.array[i * 4 + k]]; v.fromBufferAttribute(P, i).applyMatrix4(m); a.addScaledVector(v, w); v.fromBufferAttribute(N, i).transformDirection(m); d.addScaledVector(v, w); } d.normalize(); p.set([a.x * s, a.y, a.z], i * 3); q.set([d.x * s, d.y, d.z], i * 3); const k = C[B.mask[i * 2]], o = B.mask[i * 2 + 1]; c.set([k[0] * o, k[1] * o, k[2] * o], i * 3); }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(p, 3)); g2.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g2.setAttribute('color', new THREE.BufferAttribute(c, 3)); const ix = [...B.g.index.array]; if (s < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g2.setIndex(ix); return g2;
}
export class Hand {
  constructor(side) {
    this.s = side === 'left' ? -1 : 1; this.root = new THREE.Group(); this.root.scale.x = this.s; const B = this.bones = [new THREE.Bone()]; this.pose = [...OPEN];
    for (let i = 0; i < 5; i++) { const D = i < 4 ? F[i] : TH; for (let k = 0; k < 3; k++) { const b = new THREE.Bone(); if (k) { b.position.set(0, 0, -D.l[k - 1]); B[B.length - 1].add(b); } else { b.position.set(...D.o); B[0].add(b); } B.push(b); } }
    this.set([0, .10, .06, .04, 0, .10, .06, .04, 0, .10, .06, .04, 0, .10, .06, .04, 0, 0, 0, .04, .04]); this.arm = new THREE.Group(); this.mesh = null; this.sk = null;
  }
  dress(leather, wool, glove, shirt, band) {
    const g = tinted(glove); if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = g; this.fore.geometry = sleeve(shirt, band); return; }
    this.mesh = new THREE.SkinnedMesh(g, leather); this.mesh.add(this.bones[0]); this.root.add(this.mesh); this.root.position.set(0, 0, 0); this.root.quaternion.identity(); const sx = this.root.scale.x, pa = this.root.parent; if (pa) pa.remove(this.root); this.root.scale.x = 1; this.root.updateMatrixWorld(true); this.sk = new THREE.Skeleton(this.bones); this.mesh.bind(this.sk, new THREE.Matrix4()); this.root.scale.x = sx; pa?.add(this.root);
    this.fore = new THREE.Mesh(sleeve(shirt, band), wool); this.arm.add(this.fore); for (const m of [this.mesh, this.fore]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
  }
  set(a) {
    this.pose = a; const B = this.bones; for (let i = 0; i < 4; i++) { const o = i * 4; B[1 + i * 3].quaternion.setFromAxisAngle(EY, F[i].fan + a[o]).multiply(qb.setFromAxisAngle(EX, -a[o + 1])); B[2 + i * 3].quaternion.setFromAxisAngle(EX, -a[o + 2]); B[3 + i * 3].quaternion.setFromAxisAngle(EX, -a[o + 3]); }
    thumbQ(a[16], a[17], B[13].quaternion).multiply(qb.setFromAxisAngle(EX, -a[18])); B[14].quaternion.setFromAxisAngle(EX, -a[19]); B[15].quaternion.setFromAxisAngle(EX, -a[20]);
  }
}

/* ---- finding a grip ---- */
// boxes in weapon space: middle x, y, f (forward), half sizes, pitch (the top leans forward), rounding
export function solidOf(list, S) {
  return (x, y, z) => { x /= S; y /= S; const f = -z / S; let d = 9; for (const [cx, cy, cf, hx, hy, hf, a = 0, r = .003] of list) { const c = Math.cos(a), s = Math.sin(a), dy = y - cy, df = f - cf, u = dy * c + df * s, v = df * c - dy * s, qx = Math.abs(x - cx) - hx + r, qy = Math.abs(u) - hy + r, qz = Math.abs(v) - hf + r; d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r); } return d * S; };
}
const M4 = new THREE.Matrix4();
// side, touching point of the palm, direction the palm faces, direction of the straight fingers, what is held
export function grasp(side, at, n, d, solid, o = {}) {
  const s = side === 'left' ? -1 : 1, N = V(...n).normalize(), D = V(...d); D.addScaledVector(N, -D.dot(N)).normalize(); const Y = N.clone().negate(), Z = D.clone().negate(), X = V().crossVectors(Y, Z), q = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(X, Y, Z)), pal = o.palm || PALM, p = V(...at).sub(V(pal[0] * s, pal[1], pal[2]).applyQuaternion(q));
  const hit = v => { const w = V(v.x * s, v.y, v.z).applyQuaternion(q).add(p); return solid(w.x, w.y, w.z); }, pose = [], pts = [], deep = .0012, step = .035;
  // push the palm out of the object, or against it
  const touch = (P, r, from) => { let m = 9; for (let k = from; k < 3; k++) for (const h of [.2, .4, .6, .8, 1]) { if (k === 2 && h > .8) continue; const a = P[k], b = P[k + 1], e = r[k] + (r[k + 1] - r[k]) * h; m = Math.min(m, hit(V(a.x + (b.x - a.x) * h, a.y + (b.y - a.y) * h, a.z + (b.z - a.z) * h)) - e); } return m; };
  for (let i = 0; i < 4; i++) {
    const fix = o.fix?.[i]; if (fix) { pose.push(...fix); continue; } const a = [o.spread?.[i] || 0, ...(o.start?.[i] || o.start?.all || [.05, .1, .08])], top = o.max?.[i] || o.max?.all || [1.5, 1.75, 1.05];
    for (let j = 0; j < 3; j++) { let g = 0; while (a[j + 1] < top[j] && touch(chain(i, a, pts), F[i].r, j) > -deep && g++ < 60) a[j + 1] += step; } pose.push(...a);
  }
  if (o.thumb) pose.push(...o.thumb); else { const a = [...(o.th || [.5, 0]), 0, .05, .05], top = o.thMax || [.9, 1.1, 1.1]; for (let g = 0; g < 45 && touch(chain(4, a, pts), TH.r, 0) < -deep; g++) a[0] -= .04; for (let j = 0; j < 3; j++) { let g = 0; while (a[j + 2] < top[j] && touch(chain(4, a, pts), TH.r, j) > -deep && g++ < 60) a[j + 2] += step; } pose.push(...a); }
  return { p, q, a: pose };
}
const pq = V(), M1 = new THREE.Matrix4();
export const lerpPose = (A, B, t, out) => { for (let i = 0; i < 21; i++) out[i] = A[i] + (B[i] - A[i]) * t; return out; };

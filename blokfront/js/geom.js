// Bouwstenen: samengevoegde blokken-geometrie en procedurele texturen.
import * as THREE from '../lib/three.module.min.js';

const tmp = new THREE.Color();
const cache = new Map();
export function rgb(hex) {
  let c = cache.get(hex);
  if (!c) { tmp.set(hex); c = [tmp.r, tmp.g, tmp.b]; cache.set(hex, c); }
  return c;
}

// normaal, en per hoek de tekens van (x,y,z)
const FACES = [
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
];

export class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // midden (x,y,z), maat (w,h,d); faces: 'all' | 'side' | 'top'
  box(x, y, z, w, h, d, hex, { faces = 'all', ao = false, uv = 0.5, bottom = true } = {}) {
    const col = rgb(hex), hs = [w / 2, h / 2, d / 2], o = [x, y, z];
    for (const f of FACES) {
      if (faces === 'side' && f.n[1] !== 0) continue;
      if (faces === 'top' && f.n[1] === 0) continue;
      if (!bottom && f.n[1] === -1) continue;
      const b = this.p.length / 3;
      for (const v of f.v) {
        const px = o[0] + v[0] * hs[0], py = o[1] + v[1] * hs[1], pz = o[2] + v[2] * hs[2];
        this.p.push(px, py, pz); this.n.push(...f.n);
        if (f.n[0]) this.u.push(pz * uv, py * uv); else if (f.n[1]) this.u.push(px * uv, pz * uv); else this.u.push(px * uv, py * uv);
        const k = ao && v[1] < 0 ? 0.66 : 1;
        this.c.push(col[0] * k, col[1] * k, col[2] * k);
      }
      this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return this;
  }
  cyl(x, y, z, r, h, hex, seg = 12, axis = 'y') {
    const col = rgb(hex), b0 = this.p.length / 3;
    const put = (a, t, rad, nx, ny, nz) => {
      let px = Math.cos(a) * rad, py = t * h / 2, pz = Math.sin(a) * rad;
      if (axis === 'z') { [py, pz] = [pz, -py]; [ny, nz] = [nz, -ny]; }
      this.p.push(x + px, y + py, z + pz); this.n.push(nx, ny, nz); this.u.push(a, t); this.c.push(...col);
    };
    for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2; put(a, -1, r, Math.cos(a), 0, Math.sin(a)); put(a, 1, r, Math.cos(a), 0, Math.sin(a)); }
    for (let s = 0; s < seg; s++) { const q = b0 + s * 2; this.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    for (const t of [1, -1]) {
      const c0 = this.p.length / 3; put(0, t, 0, 0, t, 0);
      for (let s = 0; s <= seg; s++) put(s / seg * Math.PI * 2, t, r, 0, t, 0);
      for (let s = 0; s < seg; s++) t > 0 ? this.i.push(c0, c0 + s + 2, c0 + s + 1) : this.i.push(c0, c0 + s + 1, c0 + s + 2);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
// Korte vorm voor modellen: [x,y,z,w,h,d,kleur]
export function boxes(list) { const b = new Builder(); for (const q of list) b.box(...q); return b.build(); }

function canvasTex(draw, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const mats = {};
export function material(kind) {
  if (mats[kind]) return mats[kind];
  if (kind === 'gun') return mats[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .42 });
  if (kind === 'model') return mats[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
}
export { canvasTex };

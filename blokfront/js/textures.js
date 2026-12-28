// Realistische materialen: elk oppervlak krijgt kleur, reliëf (normaalkaart) en ruwheid, allemaal in de browser getekend.
import * as THREE from '../lib/three.module.min.js';

let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
// naadloze ruis
function noise(n, cells, oct = 4) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .5) {
    const g = new Float32Array(cells * cells).map(() => R()), s = v => v * v * (3 - 2 * v); sum += amp;
    for (let y = 0; y < n; y++) { const fy = y / n * cells, y0 = fy | 0, ty = s(fy - y0), y1 = (y0 + 1) % cells; for (let x = 0; x < n; x++) { const fx = x / n * cells, x0 = fx | 0, tx = s(fx - x0), x1 = (x0 + 1) % cells, a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1]; out[y * n + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); } }
  }
  return out.map(v => v / sum);
}
// hoogte (grijs canvas) naar normaalkaart
function normalFrom(h, k) {
  const n = h.width, d = h.getContext('2d').getImageData(0, 0, n, n).data, N = new Uint8Array(n * n * 4), at = (x, y) => d[((y + n) % n * n + (x + n) % n) * 4];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(dx, dy, 128), o = ((n - 1 - y) * n + x) * 4; N[o] = 128 - dx / l * 127; N[o + 1] = 128 - dy / l * 127; N[o + 2] = 128 / l * 127 + 128; N[o + 3] = 255; }
  const t = new THREE.DataTexture(N, n, n); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return wrap(t);
}
function wrap(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; }
// teken op kleur- en hoogtecanvas tegelijk, ook over de rand zodat de tegel naadloos is
function pair(n, fn) { const a = canvas(n), b = canvas(n), g = a.getContext('2d', { willReadFrequently: true }), h = b.getContext('2d', { willReadFrequently: true }); fn(g, h, n); return [a, b]; }
function tint(g, n, N, lo, hi) { const im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < n * n; i++) { const k = lo + (hi - lo) * N[i]; d[i * 4] *= k; d[i * 4 + 1] *= k; d[i * 4 + 2] *= k; } g.putImageData(im, 0, 0); }
const each = (x, y, r, n, f) => { for (const i of [-n, 0, n]) for (const j of [-n, 0, n]) if (x + i > -r && x + i < n + r && y + j > -r && y + j < n + r) f(x + i, y + j); };
const G = v => `rgb(${v | 0},${v | 0},${v | 0})`, HSL = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

function grainLines(g, h, n, x0, y0, w, H, hue, sat, L) { // houtnerf langs x
  g.save(); h.save(); for (const c of [g, h]) { c.beginPath(); c.rect(x0, y0, w, H); c.clip(); }
  g.fillStyle = HSL(hue, sat, L); g.fillRect(x0, y0, w, H); h.fillStyle = G(150); h.fillRect(x0, y0, w, H);
  const knots = Array.from({ length: Math.round(rr(0, 2.6) * w / 700) }, () => [x0 + R() * w, y0 + rr(.2, .8) * H, rr(5, 11)]);
  for (let i = 0, m = H / 2.6; i < m; i++) {
    const y = y0 + i / m * H + rr(-1, 1), a = rr(.08, .34), dark = R() < .35, p = R() * 9, q = rr(.002, .006);
    for (const [c, s] of [[g, HSL(hue - 4, sat + 8, L - (dark ? 22 : 11), a)], [h, G(dark ? 105 : 128)]]) { c.strokeStyle = s; c.lineWidth = dark ? 1.5 : 1; c.beginPath(); for (let x = 0; x <= w; x += 14) { let v = y + Math.sin(x * q + p) * 3 + Math.sin(x * q * 2.7 + p * 2) * 1.2; for (const [kx, ky, kr] of knots) { const dx = (x0 + x - kx) / (kr * 3.4), e = Math.exp(-dx * dx) * kr * 1.5; v += (v > ky ? 1 : -1) * e * Math.exp(-Math.abs(v - ky) / (kr * 2)); } x ? c.lineTo(x0 + x, v) : c.moveTo(x0, v); } c.stroke(); }
  }
  for (const [x, y, r] of knots) { for (let k = 4; k > 0; k--) { g.fillStyle = HSL(hue - 8, sat + 10, L - 16 - (4 - k) * 7, .75); g.beginPath(); g.ellipse(x, y, r * k / 4 * 1.25, r * k / 4, 0, 0, 7); g.fill(); } h.fillStyle = G(95); h.beginPath(); h.ellipse(x, y, r * 1.2, r, 0, 0, 7); h.fill(); }
  g.restore(); h.restore();
}

const MAKE = {
  // OSB: duizenden geperste houtsnippers, twee platen van 1,22 bij 2,44 m per tegel
  osb: [1024, 3.2, .86, (g, h, n) => {
    g.fillStyle = '#a97c49'; g.fillRect(0, 0, n, n); h.fillStyle = G(80); h.fillRect(0, 0, n, n);
    for (let i = 0; i < 7600; i++) {
      const x = R() * n, y = R() * n, l = rr(16, 50) * (R() < .1 ? 1.5 : 1), w = rr(5, 15), a = (R() < .62 ? Math.PI / 2 : 0) + rr(-.75, .75), t = R(), col = t < .1 ? HSL(rr(24, 29), rr(38, 48), rr(30, 40)) : t < .3 ? HSL(rr(38, 42), rr(52, 64), rr(68, 76)) : HSL(rr(31, 37), rr(42, 58), rr(50, 65)), z = 60 + i / 7600 * 110 + rr(-22, 22), j = [rr(.6, 1), rr(.6, 1), rr(-.3, .3)];
      each(x, y, 60, n, (X, Y) => { for (const [c, f] of [[g, col], [h, G(z)]]) { c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = f; c.beginPath(); c.moveTo(-l / 2, -w / 2 * j[0]); c.lineTo(l * .3, -w / 2); c.lineTo(l / 2, w * j[2]); c.lineTo(l * .36, w / 2 * j[1]); c.lineTo(-l * .45, w / 2); c.closePath(); c.fill(); if (c === g) { c.strokeStyle = 'rgba(70,40,14,.34)'; c.lineWidth = 1; c.stroke(); c.strokeStyle = 'rgba(92,56,22,.17)'; c.beginPath(); for (let q = -1; q < 2; q++) { c.moveTo(-l * .4, q * w * .24); c.lineTo(l * .38, q * w * .24 + 1); } c.stroke(); } c.restore(); } });
    }
    tint(g, n, noise(n, 4), .84, 1.13);
    for (const x of [0, n / 2]) { for (const c of [g, h]) { c.fillStyle = c === g ? 'rgba(38,22,9,.85)' : G(8); c.fillRect(x - 1.5, 0, 3, n); if (!x) c.fillRect(n - 1.5, 0, 2, n); } for (const s of [8, n / 2 - 9, n / 4]) for (let y = 30; y < n; y += s === n / 4 ? 126 : 63) { g.fillStyle = '#4a4b4e'; g.beginPath(); g.arc(x + s, y, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x + s - 1, y - 2, 1.5, 1.5); h.fillStyle = G(20); h.beginPath(); h.arc(x + s, y, 4, 0, 7); h.fill(); } }
    for (const c of [g, h]) { c.fillStyle = c === g ? 'rgba(38,22,9,.8)' : G(8); c.fillRect(0, 0, n, 2); c.fillRect(0, n - 1.5, n, 1.5); }
  }, 1 / 2.44],
  pine: [512, 1.5, .8, (g, h, n) => { for (let i = 0; i < 4; i++) { grainLines(g, h, n, 0, i * n / 4, n, n / 4, rr(33, 37), rr(42, 52), rr(62, 70)); g.fillStyle = 'rgba(60,34,12,.6)'; g.fillRect(0, i * n / 4, n, 1.5); h.fillStyle = G(60); h.fillRect(0, i * n / 4, n, 2); } tint(g, n, noise(n, 3), .86, 1.08); }, 1.6],
  plank: [512, 2.4, .86, (g, h, n) => { for (let i = 0; i < 4; i++) { grainLines(g, h, n, 0, i * n / 4, n, n / 4, rr(29, 35), rr(24, 34), rr(56, 70)); for (const c of [g, h]) { c.fillStyle = c === g ? 'rgba(18,11,6,.9)' : G(0); c.fillRect(0, i * n / 4, n, 4); } for (const x of [12, n / 2 + 8]) { g.fillStyle = '#3a3a3c'; g.beginPath(); g.arc(x, (i + .5) * n / 4, 3, 0, 7); g.fill(); h.fillStyle = G(30); h.beginPath(); h.arc(x, (i + .5) * n / 4, 4, 0, 7); h.fill(); } } tint(g, n, noise(n, 4), .72, 1.12); }, .8],
  ply: [512, 1, .82, (g, h, n) => { grainLines(g, h, n, 0, 0, n, n, 35, 44, 66); tint(g, n, noise(n, 3), .8, 1.1); for (const c of [g, h]) { c.fillStyle = c === g ? 'rgba(30,18,8,.8)' : G(0); c.fillRect(0, 0, n, 2); c.fillRect(0, 0, 2, n); } }, 1 / 1.6],
  dirt: [1024, 3, .97, (g, h, n) => {
    const A = noise(n, 8, 6), B = noise(n, 3, 4), C = noise(n, 32, 4), im = g.createImageData(n, n), hm = h.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const a = A[i], b = B[i], c = C[i], k = .55 + a * .62 + (c - .5) * .5, m = Math.max(0, Math.min(1, (b - .42) * 4)); im.data.set([(150 + 32 * m) * k, (121 + 28 * m) * k, (88 + 24 * m) * k, 255], i * 4); const z = 60 + a * 90 + c * 60; hm.data.set([z, z, z, 255], i * 4); }
    g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0);
    for (let i = 0; i < 1500; i++) { const r = rr(1.4, 4) + R() ** 9 * 13, x = R() * n, y = R() * n, a = R() * 3, q = rr(.6, .95), l = rr(42, 68); each(x, y, 24, n, (X, Y) => { g.fillStyle = 'rgba(28,18,9,.42)'; g.beginPath(); g.ellipse(X + r * .25, Y + r * .35, r * 1.12, r * q * 1.12, a, 0, 7); g.fill(); const e = g.createRadialGradient(X - r * .3, Y - r * .35, 0, X, Y, r * 1.2); e.addColorStop(0, HSL(34, 13, l + 13)); e.addColorStop(1, HSL(30, 15, l - 14)); g.fillStyle = e; g.beginPath(); g.ellipse(X, Y, r, r * q, a, 0, 7); g.fill(); const f = h.createRadialGradient(X, Y, 0, X, Y, r); f.addColorStop(0, G(250)); f.addColorStop(1, G(125)); h.fillStyle = f; h.beginPath(); h.ellipse(X, Y, r, r * q, a, 0, 7); h.fill(); }); }
  }, 1 / 3.6],
  // churned, wet mud: low spots hold water and shine
  mud: [1024, 5.5, 1, (g, h, n) => {
    const A = noise(n, 5, 7), B = noise(n, 14, 5), C = noise(n, 64, 3), D = noise(n, 3, 3), im = g.createImageData(n, n), hm = h.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const rid = 1 - Math.abs(B[i] - .5) * 4.2, z = Math.max(0, Math.min(1, A[i] * .72 + rid * .22 + (C[i] - .5) * .34)), k = .5 + z * .75, w = D[i]; im.data.set([(92 + 34 * w) * k, (72 + 24 * w) * k, (56 + 17 * w) * k, 255], i * 4); const q = Math.max(.3, z) * 255; hm.data.set([q, q, q, 255], i * 4); } g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0);
    for (let i = 0; i < 420; i++) { const r = rr(1.2, 3.4) + R() ** 8 * 9, x = R() * n, y = R() * n, l = rr(30, 50); each(x, y, 16, n, (X, Y) => { g.fillStyle = HSL(28, 12, l); g.beginPath(); g.ellipse(X, Y, r, r * .75, i, 0, 7); g.fill(); h.fillStyle = G(rr(150, 230)); h.beginPath(); h.ellipse(X, Y, r, r * .75, i, 0, 7); h.fill(); }); }
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${150 + R() * 40 | 0},${120 + R() * 30 | 0},${80 + R() * 20 | 0},.5)`; g.lineWidth = rr(.8, 2); const x = R() * n, y = R() * n, a = R() * 6.3, l = rr(5, 24); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }, 1 / 3.2, [.3, .62]],
  brick: [512, 3, .9, (g, h, n) => { g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, n, n); h.fillStyle = G(60); h.fillRect(0, 0, n, n); const H = n / 16, W = n / 8; for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { const x = i * W + (r % 2) * W / 2, seed = Math.abs(Math.sin((i + (r % 2 ? 0 : 0) + 8) % 8 * 12.9 + r * 78.2) * 43758.5) % 1, l = 78 + seed * 20; g.fillStyle = HSL(28, 5, l); g.fillRect(x + 2, r * H + 2, W - 4, H - 4); h.fillStyle = G(165 + seed * 55); h.fillRect(x + 2.5, r * H + 2.5, W - 5, H - 5); } tint(g, n, noise(n, 24, 3), .68, 1.2); tint(g, n, noise(n, 3, 3), .84, 1.1); const N = noise(n, 32, 3); tint(h, n, N, .72, 1.18); }, .55],
  plain: [512, 1.5, .9, (g, h, n) => { const A = noise(n, 4, 6), B = noise(n, 48, 3), im = g.createImageData(n, n), hm = h.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 200 + A[i] * 62 + (B[i] - .5) * 34, z = 100 + B[i] * 90 + A[i] * 50; im.data.set([v, v, v, 255], i * 4); hm.data.set([z, z, z, 255], i * 4); } g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0); }, .5],
  ground: [512, 2.4, .97, (g, h, n) => { const A = noise(n, 6, 6), B = noise(n, 64, 2), im = g.createImageData(n, n), hm = h.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 172 + A[i] * 92 + (B[i] - .5) * 66, z = 70 + B[i] * 120 + A[i] * 40; im.data.set([v, v, v, 255], i * 4); hm.data.set([z, z, z, 255], i * 4); } g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0); }, .3],
  metal: [512, 2, .55, (g, h, n) => { g.fillStyle = G(226); g.fillRect(0, 0, n, n); h.fillStyle = G(170); h.fillRect(0, 0, n, n); tint(g, n, noise(n, 5, 5), .7, 1.16); for (const [c, d] of [[g, 'rgba(20,22,25,.75)'], [h, G(10)]]) { c.strokeStyle = d; c.lineWidth = 5; c.strokeRect(0, 0, n, n); } for (const x of [30, n - 30]) for (const y of [30, n - 30]) { g.fillStyle = G(150); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); h.fillStyle = G(235); h.beginPath(); h.arc(x, y, 8, 0, 7); h.fill(); } for (let i = 0; i < 26; i++) { const x = R() * n, l = rr(40, 190), e = g.createLinearGradient(0, 0, 0, l); e.addColorStop(0, 'rgba(92,58,34,.32)'); e.addColorStop(1, 'rgba(92,58,34,0)'); g.fillStyle = e; g.save(); g.translate(x, R() < .5 ? 4 : R() * n); g.fillRect(0, 0, rr(2, 8), l); g.restore(); } }, .5],
  ribs: [512, 5, .6, (g, h, n) => { for (let x = 0; x < n; x++) { const t = x / n * 8 % 1, z = t < .14 ? t / .14 : t < .5 ? 1 : t < .64 ? 1 - (t - .5) / .14 : 0; g.fillStyle = G(196 + z * 42); g.fillRect(x, 0, 1, n); h.fillStyle = G(z * 255); h.fillRect(x, 0, 1, n); } tint(g, n, noise(n, 5, 5), .72, 1.14); for (let i = 0; i < 40; i++) { const x = R() * n, y = R() * n, r = rr(2, 9); g.fillStyle = `rgba(104,60,32,${rr(.15, .5)})`; g.beginPath(); g.ellipse(x, y, r, r * rr(.6, 2.4), 0, 0, 7); g.fill(); } }, .8],
  facade: [512, 3, .75, (g, h, n) => { g.fillStyle = G(232); g.fillRect(0, 0, n, n); h.fillStyle = G(170); h.fillRect(0, 0, n, n); tint(g, n, noise(n, 6, 5), .78, 1.08); const q = n / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * q + 48, y = j * q + 44, w = q - 96, H = q - 92; g.fillStyle = G(246); g.fillRect(x - 12, y - 12, w + 24, H + 24); h.fillStyle = G(220); h.fillRect(x - 12, y - 12, w + 24, H + 24); const l = g.createLinearGradient(x, y, x + w, y + H); l.addColorStop(0, '#8fb3cf'); l.addColorStop(.45, '#40617f'); l.addColorStop(1, '#22384f'); g.fillStyle = l; g.fillRect(x, y, w, H); h.fillStyle = G(20); h.fillRect(x, y, w, H); for (const c of [g, h]) { c.fillStyle = G(240); c.fillRect(x + w / 2 - 4, y, 8, H); } g.fillStyle = 'rgba(30,30,32,.35)'; g.fillRect(x - 12, y + H + 12, w + 24, 5); g.fillStyle = G(205); g.fillRect(x - 18, y + H + 6, w + 36, 9); h.fillStyle = G(255); h.fillRect(x - 18, y + H + 6, w + 36, 9); } }, .25],
};
MAKE.stud = MAKE.plain;
export const scaleOf = k => MAKE[k] ? MAKE[k][4] : 1;
const tex = {}, mats = {};
function maps(k) { if (tex[k]) return tex[k]; const [n, str, rough, fn, , wet] = MAKE[k]; const [a, b] = pair(n, fn), map = wrap(new THREE.CanvasTexture(a)); map.colorSpace = THREE.SRGBColorSpace; let wetMap = null; if (wet) { const d = b.getContext('2d').getImageData(0, 0, n, n).data, W = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = Math.max(0, Math.min(1, (d[i * 4] / 255 - wet[0]) / (wet[1] - wet[0]))), o = ((n - 1 - (i / n | 0)) * n + i % n) * 4; W[o] = W[o + 2] = W[o + 3] = 255; W[o + 1] = 46 + v * 185; } wetMap = new THREE.DataTexture(W, n, n); wetMap.generateMipmaps = true; wetMap.minFilter = THREE.LinearMipmapLinearFilter; wetMap.magFilter = THREE.LinearFilter; wrap(wetMap); }
  return tex[k] = { map, normalMap: normalFrom(b, str), rough, wetMap }; }
export function surface(k, low) {
  const key = k + (low ? '-' : ''); if (mats[key]) return mats[key];
  if (k === 'glow') return mats[key] = new THREE.MeshBasicMaterial({ vertexColors: true });
  const t = maps(k); if (low) return mats[key] = new THREE.MeshLambertMaterial({ vertexColors: true, map: t.map });
  return mats[key] = new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, normalMap: t.normalMap, roughness: t.rough, roughnessMap: t.wetMap, metalness: k === 'metal' || k === 'ribs' ? .25 : 0 });
}

/* ---- doorzichtige plaatjes: blad, gras en spuitverf ---- */
const flat = {};
function cut(name, w, h, fn) { if (flat[name]) return flat[name]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return flat[name] = t; }
export const leafTex = () => cut('leaf', 256, 256, (g, n) => { g.fillStyle = 'rgba(66,84,34,0)'; g.fillRect(0, 0, n, n); g.strokeStyle = '#4a3a26'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(i * .9) * 95, 128 + Math.sin(i * .9) * 95); g.stroke(); } for (let i = 0; i < 260; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 108, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.fillStyle = HSL(rr(72, 98), rr(28, 44), rr(20, 42)); g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -7, 12, 0); g.quadraticCurveTo(0, 7, -11, 0); g.fill(); g.restore(); } });
export const spruceTex = () => cut('spruce', 256, 128, (g, w, h) => { g.lineCap = 'round'; for (let k = 0; k < 11; k++) { const y0 = h * .5 + rr(-4, 4), x0 = 8 + k * 3, a = (k - 5) * .085; g.strokeStyle = '#3a3226'; g.lineWidth = 2.4; const ex = x0 + Math.cos(a) * 212, ey = y0 + Math.sin(a) * 212 + 16; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 110, y0 + Math.sin(a) * 90, ex, ey); g.stroke(); for (let i = 0; i < 66; i++) { const t = i / 66, x = x0 + (ex - x0) * t, y = y0 + (ey - y0) * t * t * .4 + Math.sin(a) * 212 * t * .6, l = (15 - t * 8) * rr(.7, 1.2); for (const s of [-1, 1]) { g.strokeStyle = HSL(rr(105, 140), rr(14, 26), rr(13, 27)); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .75, y + s * l); g.stroke(); } } } });
export const grassTex = () => cut('grass', 256, 128, (g, w, h) => { for (let i = 0; i < 95; i++) { const x = rr(14, w - 14), H = rr(35, 118), b = rr(-26, 26); g.fillStyle = HSL(rr(54, 88), rr(26, 44), rr(28, 52)); g.beginPath(); g.moveTo(x - 2.6, h); g.quadraticCurveTo(x - 1 + b * .2, h - H * .6, x + b, h - H); g.quadraticCurveTo(x + 2 + b * .2, h - H * .6, x + 2.6, h); g.fill(); } });
export const MARKS = ['A1', 'A2', 'B1', 'B2', 'C', '1', '2', '3'];
export const markTex = () => cut('mark', 1024, 128, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 104px "Arial Black",Archivo,sans-serif'; MARKS.forEach((m, i) => { g.fillStyle = '#fff'; g.fillText(m, i * 128 + 64, 68, 116); }); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${R()})`; g.fillRect(R() * w, R() * h, rr(1, 4), rr(1, 4)); } g.fillStyle = '#000'; MARKS.forEach((m, i) => g.fillRect(i * 128 + 62, 0, 5, h)); });

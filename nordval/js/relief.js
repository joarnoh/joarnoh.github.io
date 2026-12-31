// Shared micro-relief: one tiling height field used to break up the landform and, as a normal map, to shape every hillside in the shader.
// Plus the large sun-shadow map: mountains and forests throw kilometre-long shadows across the valley at one texture read.
import * as T from 'three';
import { clamp, rng } from './util.js';

const G = 32, gx = new Float32Array(G * G), gz = new Float32Array(G * G); { const r = rng(4242); for (let i = 0; i < G * G; i++) { const a = r() * 6.2832; gx[i] = Math.cos(a) * 1.5; gz[i] = Math.sin(a) * 1.5; } }
/** gradient noise that repeats after p cells */
function pn(x, z, p) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, a0 = ((xi % p) + p) % p, b0 = ((zi % p) + p) % p, a1 = (a0 + 1) % p, b1 = (b0 + 1) % p, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), k = (a, b) => ((b * 7 + p) & 31) * G + ((a * 5 + p * 3 + b) & 31); const q = (i, x, z) => gx[i] * x + gz[i] * z; const n0 = q(k(a0, b0), fx, fz), n1 = q(k(a1, b0), fx - 1, fz), n2 = q(k(a0, b1), fx, fz - 1), n3 = q(k(a1, b1), fx - 1, fz - 1); return (n0 + (n1 - n0) * u) * (1 - v) + (n2 + (n3 - n2) * u) * v; }

export const RN = 256; const H = new Float32Array(RN * RN);
{ for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const u = i / RN, v = j / RN; const wx = pn(u * 4, v * 4 + .5, 4) * .10, wz = pn(u * 4 + .5, v * 4, 4) * .10; let s = 0, a = .5, w = 1; for (const p of [3, 6, 12, 24]) { let n = 1 - Math.abs(pn((u + wx) * p, (v + wz) * p, p)) * 1.45; n = Math.max(n, 0); n *= n * w; w = clamp(n * 1.5, .25, 1); s += a * n; a *= .52; } s += .16 * pn(u * 7, v * 7, 7) + .05 * pn(u * 29, v * 29, 29); H[j * RN + i] = s; } let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } for (let i = 0; i < H.length; i++) H[i] = (H[i] - lo) / (hi - lo); }
/** 0..1, u and v in tiles */
export function reliefAt(u, v) { u = (u - Math.floor(u)) * RN; v = (v - Math.floor(v)) * RN; const i = u | 0, j = v | 0, a = u - i, b = v - j, i1 = (i + 1) & (RN - 1), j1 = (j + 1) & (RN - 1), I = i & (RN - 1), J = j & (RN - 1); return (H[J * RN + I] * (1 - a) + H[J * RN + i1] * a) * (1 - b) + (H[j1 * RN + I] * (1 - a) + H[j1 * RN + i1] * a) * b; }
/** rg: slope, b: height, a: hollows */
export function reliefTexture() {
  const D = new Uint8Array(RN * RN * 4), h = (i, j) => H[(j & (RN - 1)) * RN + (i & (RN - 1))]; for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const dx = (h(i - 1, j) - h(i + 1, j)) * RN / 2 * .11, dz = (h(i, j - 1) - h(i, j + 1)) * RN / 2 * .11, c = h(i, j); let av = 0; for (const [a, b] of [[5, 0], [-5, 0], [0, 5], [0, -5], [9, 9], [-9, 9], [9, -9], [-9, -9]]) av += h(i + a, j + b); const o = (j * RN + i) * 4; D[o] = clamp(dx * 127 + 128, 0, 255); D[o + 1] = clamp(dz * 127 + 128, 0, 255); D[o + 2] = c * 255; D[o + 3] = clamp(128 + (c - av / 8) * 620, 0, 255); }
  const t = new T.DataTexture(D, RN, RN, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- sun shadow of the landscape
// r: sun past the mountains, g: sun past every single tree, b: how much open sky a spot sees
export const M = 1536; const data = new Uint8Array(M * M * 4).fill(255), map = new T.DataTexture(data, M, M, T.RGBAFormat, T.UnsignedByteType); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
export const SUN = { tSunM: { value: map }, uSunK: { value: -1 }, uSunW: { value: 1 / 6144 }, uSunE: { value: 42 }, uEnvU: { value: new T.Color() }, uEnvD: { value: new T.Color() } };
/** set when something that stands still was added, moved or taken away near the camera: its stored shadow is then drawn again */
export const STILL = { dirty: true, n: 0 };
let sky = null, skyFor = null;
/** open sky: tree cover and hollows shut out the light from above. Depends on the land only, so it is made once per forest */
function openSky(terrain, N, forest, cs, k, W) {
  const n = M / 2, D = new Float32Array(n * n), H = new Float32Array(n * n), c2 = cs * 2, d = forest.d; for (let o = 0; o < d.length; o += 7) { const i = (d[o] + W) / c2 | 0, j = (d[o + 2] + W) / c2 | 0, w = forest.kinds[d[o + 4]].w * d[o + 3] * .42; if (i >= 0 && j >= 0 && i < n && j < n) D[j * n + i] += w * w * 3.14 / (c2 * c2); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = terrain.H[Math.min(N - 1, Math.round((j + .5) * 2 * k)) * N + Math.min(N - 1, Math.round((i + .5) * 2 * k))];
  const blur = (A, r) => { const B = new Float32Array(n * n), w = 1 / (2 * r + 1); for (let p = 0; p < 2; p++) { const S = p ? B : A, O = p ? A : B; for (let j = 0; j < n; j++) { let s = 0; for (let q = -r; q <= r; q++) s += p ? S[clamp(q, 0, n - 1) * n + j] : S[j * n + clamp(q, 0, n - 1)]; for (let i = 0; i < n; i++) { if (p) O[i * n + j] = s * w; else O[j * n + i] = s * w; const a = clamp(i + r + 1, 0, n - 1), b = clamp(i - r, 0, n - 1); s += p ? S[a * n + j] - S[b * n + j] : S[j * n + a] - S[j * n + b]; } } } return A; };
  blur(D, 1); const L = blur(H.slice(), 5), out = new Uint8Array(n * n); for (let q = 0; q < n * n; q++) out[q] = 255 * clamp(1 - .62 * clamp(D[q] * 1.15, 0, 1), 0, 1) * clamp(1 - clamp((L[q] - H[q]) / 26, 0, 1) * .45 + clamp((H[q] - L[q]) / 40, 0, .1), 0, 1) ; return out;
}
/** sweep away from the sun once: every cell remembers how high the shadow stands above it; then every tree lays its own long shadow */
export function sunMap(terrain, N, W, dir, amount, forest) {
  const cs = W * 2 / M, hl = Math.hypot(dir.x, dir.z) || 1e-4, tan = Math.max(dir.y / hl, .05), sx = dir.x / hl, sz = dir.z / hl, major = Math.abs(sx) > Math.abs(sz), st = 1 / Math.max(Math.abs(sx), Math.abs(sz)), drop = st * cs * tan, A = new Float32Array(M * M), k = (N - 1) / M, TH = terrain.H; SUN.uSunK.value = amount; SUN.uSunW.value = 1 / (W * 2);
  if (skyFor !== forest) { sky = openSky(terrain, N, forest, cs, k, W); skyFor = forest; }
  const back = (major ? sx : sz) > 0, minor = major ? sz * st : sx * st, pen = Math.max(4, 22 * tan), jd = major ? M : 1, qd = major ? 1 : M;
  for (let a = 0; a < M; a++) { const q = back ? M - 1 - a : a, p = back ? q + 1 : q - 1, ok = p >= 0 && p < M; for (let b = 0; b < M; b++) { const o = b * jd + q * qd, i = major ? q : b, j = major ? b : q, h = Math.max(TH[((j + .5) * k + .5 | 0) * N + ((i + .5) * k + .5 | 0)], 0); let s = -1e4; if (ok) { let c = b + minor; c = c < 0 ? 0 : c > M - 1.001 ? M - 1.001 : c; const c0 = c | 0, w = c - c0; s = A[c0 * jd + p * qd] * (1 - w) + A[(c0 + 1) * jd + p * qd] * w - drop; } let v = 1 - (s - h - .4) / pen; v = v < 0 ? 0 : v > 1 ? 1 : v; data[o * 4] = data[o * 4 + 1] = 255 * v; data[o * 4 + 2] = sky[(j >> 1) * (M / 2) + (i >> 1)]; A[o] = h > s ? h : s; } }
  const d = forest.d; if (amount > .3) for (let o = 0; o < d.length; o += 7) { const K = forest.kinds[d[o + 4]], sc = d[o + 3], H = K.h * sc, y = d[o + 1], open = K.crown ?? .06, Rr = K.w * sc * .40, L = Math.min(H / tan, 110), n = Math.max(1, Math.ceil(L / (cs * .8))), x0 = (d[o] + W) / cs - .5, z0 = (d[o + 2] + W) / cs - .5; if (data[(((z0 | 0) * M + (x0 | 0)) * 4) | 0] < 20) continue;
    for (let q = 0; q <= n; q++) { const t = q / n * L, px = x0 - sx * t / cs, pz = z0 - sz * t / cs, i = px | 0, j = pz | 0; if (px < 0 || pz < 0 || i >= M - 1 || j >= M - 1) break; const g = TH[((j + .5) * k + .5 | 0) * N + ((i + .5) * k + .5 | 0)], f = (g + t * tan - y) / H; if (f > 1) break; if (f < open) continue; const wd = 2 * Rr * (1 - f) + .5, cov = Math.min(1, wd / cs) * .78, a = px - i, b = pz - j; for (let e = 0; e < 4; e++) { const w = (e & 1 ? a : 1 - a) * (e & 2 ? b : 1 - b), m = ((j + (e >> 1)) * M + i + (e & 1)) * 4 + 1; data[m] *= 1 - cov * w; } } }
  map.needsUpdate = true; return map;
}
/** every lit material reads the map; k: height factor in GLSL (0 on the ground, 1 at the tree tops) */
export function sunlit(s, k = '0.') { Object.assign(s.uniforms, SUN); if (!s.fragmentShader.includes('SUNMAP')) s.fragmentShader = `#define SUNMAP ${k}\nuniform sampler2D tSunM; uniform float uSunK,uSunW,uSunE;\n` + s.fragmentShader; }
T.Material.prototype.onBeforeCompile = function (s) { if (this.lights !== false && !this.isShaderMaterial && s.fragmentShader.includes('lights_fragment_begin')) sunlit(s); };
// Soft shadow edge from a 3x3 tent: 9 reads instead of 16, same softness.
{ const k = 'shadowmap_pars_fragment', c = T.ShaderChunk[k], a = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a); if (a > 0 && b > a) T.ShaderChunk[k] = c.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
 vec2 tx=1./shadowMapSize, q=shadowCoord.xy*shadowMapSize, i=floor(q), f=q-i, uv=(i+.5)*tx; vec3 wx=vec3(1.-f.x,1.,f.x)*.5, wy=vec3(1.-f.y,1.,f.y)*.5; float z=shadowCoord.z;
 vec3 r0=vec3(texture2DCompare(shadowMap,uv+vec2(-tx.x,-tx.y),z),texture2DCompare(shadowMap,uv+vec2(0.,-tx.y),z),texture2DCompare(shadowMap,uv+vec2(tx.x,-tx.y),z));
 vec3 r1=vec3(texture2DCompare(shadowMap,uv+vec2(-tx.x,0.),z),texture2DCompare(shadowMap,uv,z),texture2DCompare(shadowMap,uv+vec2(tx.x,0.),z));
 vec3 r2=vec3(texture2DCompare(shadowMap,uv+vec2(-tx.x,tx.y),z),texture2DCompare(shadowMap,uv+vec2(0.,tx.y),z),texture2DCompare(shadowMap,uv+vec2(tx.x,tx.y),z));
 shadow=dot(wx,r0)*wy.x+dot(wx,r1)*wy.y+dot(wx,r2)*wy.z;
 ` + c.slice(b); }
// Close by, the real shadow map draws each tree crisply; there the map only adds what lies out of its reach.
T.ShaderChunk.lights_fragment_begin = `vec3 sunV=vec3(1.);
#ifdef SUNMAP
 if(uSunK>-.5){ sunV=texture2D(tSunM,(cameraPosition-vViewPosition*mat3(viewMatrix)).xz*uSunW+.5).rgb; float up=SUNMAP; float nr=1.-smoothstep(uSunE*.55,uSunE,length(vViewPosition)); sunV.r=mix(1.,min(sunV.r,mix(sunV.g,1.,max(up,nr*.62))),uSunK); sunV.b=mix(sunV.b,1.,up*.85); }
#endif
` + T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=sunV.r;');
// Sky light for matt ground: two colours instead of four reflection-map reads per pixel.
T.ShaderChunk.lights_fragment_maps += `
#ifdef SKYLIGHT
 irradiance+=PI*mix(uEnvD,uEnvU,dot(geometryNormal,viewMatrix[1].xyz)*.5+.5);
#endif
#if defined(SUNMAP) && defined(RE_IndirectDiffuse)
 irradiance*=sunV.b; iblIrradiance*=sunV.b;
#endif
#if defined(SUNMAP) && defined(RE_IndirectSpecular)
 radiance*=mix(1.,sunV.b,.75);
#endif
`

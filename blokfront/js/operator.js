// The soldier: a detailed character (Grab3D, CC0) brought down to a light mesh on the skeleton of the game, with everything fine kept in
// its pictures. One mesh for all outfits; a mask in the pictures says what is cloth, what is skin and what is rubber, so every outfit and team has its own colours.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';
import { land, stainTex, wrap } from './textures.js';

const S = { ready: false }, mats = {}, geos = {}; let lite = false;
const image = u => new Promise(ok => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
export const soldier = S;
export async function loadSoldier(small) {
  const p = small ? '-s' : '', [bin, a, n, m, fa, fm] = await Promise.all([fetch('img/op/soldier.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), image(`img/op/near${p}.webp`), image(`img/op/nearn${p}.webp`), image('img/op/nearm.webp'), image('img/op/far.webp'), image('img/op/farm.webp')]);
  if (!bin || !a || !n || !m || !fa || !fm) return; const D = new DataView(bin), hl = D.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hl))), o = 4 + hl;
  S.parts = H.map(h => {
    const q = new Uint16Array(bin, o + h.at[0], h.n * 3), nn = new Int8Array(bin, o + h.at[1], h.n * 3), u = new Uint16Array(bin, o + h.at[2], h.n * 2), b = new Uint8Array(bin, o + h.at[3], h.n * 4), w = new Uint8Array(bin, o + h.at[4], h.n * 4), p = new Float32Array(h.n * 3), N = new Int8Array(h.n * 4); for (let i = 0; i < h.n; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = h.lo[k] + q[i * 3 + k] / 65535 * h.sp[k]; N[i * 4 + k] = nn[i * 3 + k]; }
    return { n: h.n, p, b, w, at: { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(N, 4, true), uv: new THREE.BufferAttribute(u.slice(), 2, true), skinIndex: new THREE.BufferAttribute(b.slice(), 4), skinWeight: new THREE.BufferAttribute(w.slice(), 4, true) }, ix: new THREE.BufferAttribute(new Uint16Array(bin, o + h.at[5], h.t * 3).slice(), 1) };
  });
  const T = (i, col) => { const t = wrap(new THREE.Texture(i)); if (col) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  S.tex = [{ map: T(a, 1), normalMap: T(n), m: T(m) }, { map: T(fa, 1), normalMap: null, m: T(fm) }]; S.ready = true;
}
export function liteSoldier(on) { if (lite === on) return; lite = on; for (const k in mats) for (const m of mats[k]) { on ? m.defines.LITE = '' : delete m.defines.LITE; m.needsUpdate = true; } }
// colours per vertex: helmet, shirt and sleeves, carrier, trousers
export function soldierGeo(id, o, T, far) {
  const key = id + (T ? T[0] : '') + (far ? '~' : ''); if (geos[key]) return geos[key]; const P = S.parts[far ? 1 : 0], g = new THREE.BufferGeometry(), c = new Uint8Array(P.n * 4), hat = rgb(o.hatc), sh = rgb(T ? T[0] : o.shirt), ve = rgb(o.vest), pa = rgb(o.pants);
  for (let i = 0; i < P.n; i++) { const b = P.b[i * 4], y = P.p[i * 3 + 1], k = b === 2 && y > 1.52 ? hat : b >= 7 || y < .97 && b < 3 ? pa : b >= 3 || y > 1.40 ? sh : ve; for (let j = 0; j < 3; j++) c[i * 4 + j] = Math.round(Math.min(1, Math.sqrt(k[j])) * 255); c[i * 4 + 3] = 255; }
  for (const k in P.at) g.setAttribute(k, P.at[k]); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setIndex(P.ix); g.computeBoundingSphere(); g.boundingBox = null; return geos[key] = g;
}
const SKIN = [.379, .212, .166];
export function soldierMat(id, o, T, bounce) {
  const key = id + (T ? T[0] : ''); if (mats[key]) return mats[key]; const sk = rgb(o.skin), band = rgb(T ? T[2] : o.accent), U = { uSk: { value: new THREE.Vector3(...sk.map((v, i) => v / SKIN[i] * .92)) }, uBa: { value: new THREE.Vector3(...band) }, uMk: { value: o.hat === 'hood' ? 1 : 0 }, uKeep: { value: o.keep ?? .45 } };
  return mats[key] = S.tex.map((X, far) => {
    const m = new THREE.MeshStandardMaterial({ map: X.map, normalMap: X.normalMap, roughnessMap: X.m, metalnessMap: X.m, roughness: 1, metalness: 1 }); m.defines = { STANDARD: '' }; if (lite) m.defines.LITE = '';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uWet: land.uWet, uDust: land.uDust, uN: { value: stainTex() }, uLo: bounce.lo, uHi: bounce.hi }); s.vertexShader = 'attribute vec4 aC;varying vec3 oC,oP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oC=aC.rgb*aC.rgb;');
      s.fragmentShader = 'uniform float uWet,uMk,uKeep;uniform vec3 uDust,uLo,uHi,uSk,uBa;uniform sampler2D uN;varying vec3 oC,oP;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float mk=texture2D(roughnessMap,vRoughnessMapUv).r,cl=smoothstep(.74,.90,mk)*smoothstep(.17,.25,oP.y),sk=1.-smoothstep(.10,.24,abs(mk-.5));vec3 tx=diffuseColor.rgb;float tl=dot(tx,vec3(.3,.55,.15))/.090;
        // the print stays, in the colours of the outfit
        vec3 dyed=oC*.74*mix(vec3(tl),tx/vec3(.0941,.0943,.0671),uKeep);diffuseColor.rgb=mix(tx,dyed,cl);
        // a mask over nose, mouth and neck; the eyes stay free
        float hood=uMk*sk*(1.-smoothstep(1.595,1.605,oP.y)+smoothstep(1.638,1.646,oP.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(tx*uSk,oC*.55*clamp(tl*.30,.5,1.3),hood),sk);
        // band round both upper arms
        float bn=step(.150,abs(oP.x))*smoothstep(1.208,1.212,oP.y)*(1.-smoothstep(1.248,1.252,oP.y));diffuseColor.rgb=mix(diffuseColor.rgb,uBa*clamp(tl*.6,.55,1.15),bn);
        float n1=texture2D(uN,oP.xy*.34+oP.z*.2).r,n2=texture2D(uN,oP.zy*1.7+oP.x).r,low=smoothstep(.40,.0,oP.y)+smoothstep(.62,.40,oP.y)*.22,mudK=clamp(low*1.1*smoothstep(.34,.66,n2*.6+n1*.55+low*.22),0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,uDust*.55*(.55+.6*n2),mudK*.75);`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(texture2D(roughnessMap,vRoughnessMapUv).g+.06,.38,1.);roughnessFactor=mix(roughnessFactor,.55,sk*(1.-hood));{float up=dot(normalize(vNormal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),wt=uWet*smoothstep(.0,.8,up*.5+.5)*(1.-sk*.4);diffuseColor.rgb*=1.-wt*.26;roughnessFactor=mix(roughnessFactor,roughnessFactor*.6,wt*.75);}roughnessFactor=mix(roughnessFactor,.75,mudK);`)
        // light thrown back by the ground and the sky, and a little of it shining through the skin
        .replace('#include <opaque_fragment>', `{float uy=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),rim_=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*(uLo*(.62-.38*uy)+uHi*(.42+.38*uy))+uHi*rim_*.08*(.4+.6*max(uy,0.));outgoingLight+=diffuseColor.rgb*vec3(.9,.25,.12)*sk*(1.-hood)*reflectedLight.directDiffuse.g*.035;}
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'sol' + far; return m;
  });
}

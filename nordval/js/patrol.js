// The patrol car: the full Nattfall model in Norwegian police colours, with a real light bar.
// Paint scheme and lettering live in one picture that is projected onto the bodywork, so they follow every curve, shut line and handle.
import * as T from 'three';
import { dressCar, carMaterials } from './carmat.js';
import { rearSeat } from './cockpit.js';

const WHITE = '#eef1f2', BLUE = '#0b2f86', YEL = '#d3e81a', INK = '#0c2a78';
const Z0 = -2.56, Z1 = 2.40, Y0 = .25, Y1 = 1.15, W = 2048, SH = 372, TH = 792, H = SH * 2 + TH, K = W / (Z1 - Z0); // one scale everywhere, so letters keep their shape
let atlas;
export function liveryMap() {
  if (atlas) return atlas; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = WHITE; g.fillRect(0, 0, W, H); const F = '"Saira Semi Condensed","Arial Narrow",Arial,sans-serif', X = z => (Z1 - z) * K; // left side: nose on the left
  const side = (row, flip) => {
    const y = h => row * SH + (Y1 - h) * K, x = z => flip ? W - X(z) : X(z), quad = (a, b, lo, hi, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x(a), y(lo)); g.lineTo(x(b), y(lo)); g.lineTo(x(b - s), y(hi)); g.lineTo(x(a - s), y(hi)); g.fill(); };
    g.save(); g.beginPath(); g.rect(0, row * SH, W, SH); g.clip();
    quad(1.98, -2.16, .400, .590, .10, YEL); quad(1.88, -2.26, .612, .668, .03, BLUE); // yellow field with a blue line on top
    for (let k = 0; k < 4; k++) quad(-1.08 - k * .30, -1.23 - k * .30, .400, .590, .10, BLUE); for (let k = 0; k < 2; k++) quad(1.90 - k * .30, 1.75 - k * .30, .400, .590, .10, BLUE); // slanted blocks at both ends
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `italic 800 ${.212 * K | 0}px ${F}`; g.letterSpacing = '7px'; g.fillText('POLITI', x(.315) + 4, y(.712)); g.font = `700 ${.10 * K | 0}px ${F}`; g.letterSpacing = '3px'; g.fillText('112', x(-1.72), y(.735)); g.restore();
  };
  side(0, false); side(1, true);
  // seen from above: bonnet and roof; the strip under the windscreen is free, so the boot lid text lives there
  const ty = x => SH * 2 + TH / 2 + x * K, put = (txt, z, x, rot, px, ls, col = INK) => { g.save(); g.translate(X(z), ty(x)); g.rotate(rot); g.fillStyle = col; g.font = `italic 800 ${px}px ${F}`; g.letterSpacing = ls + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, ls / 2, 0); g.restore(); };
  g.fillStyle = BLUE; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(1.90), ty(s * .488)); g.lineTo(X(1.02), ty(s * .60)); g.lineTo(X(1.02), ty(s * .665)); g.lineTo(X(1.90), ty(s * .548)); g.fill(); g.fillStyle = YEL; g.beginPath(); g.moveTo(X(1.90), ty(s * .563)); g.lineTo(X(1.02), ty(s * .682)); g.lineTo(X(1.02), ty(s * .76)); g.lineTo(X(1.90), ty(s * .630)); g.fill(); g.fillStyle = BLUE; }
  put('POLITI', 1.50, 0, Math.PI / 2, 92, 12); put('N 42', -.86, 0, -Math.PI / 2, 150, 8); put('POLITI', .70, 0, -Math.PI / 2, 40, 7);
  const t = atlas = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** GLSL: colour of the paint at point p (metres, car space) with normal n */
const GL = `uniform sampler2D tLiv; varying vec3 vL,vLN;
vec3 livery(vec3 p,vec3 n){ n=normalize(n); const vec2 S=vec2(${(1 / (Z1 - Z0)).toFixed(6)},${(K / H).toFixed(6)}); float z=(${Z1.toFixed(2)}-p.z)*S.x; vec3 c=vec3(.855,.875,.885);
  float y=clamp(${Y1.toFixed(2)}-p.y,.004,${(Y1 - Y0 - .004).toFixed(3)})*S.y; vec2 uS=p.x>0.?vec2(z,y):vec2(1.-z,y+${(SH / H).toFixed(6)}); vec2 uT=vec2(z,${((SH * 2 + TH / 2) / H).toFixed(6)}+p.x*S.y), uR=vec2((${Z1.toFixed(2)}-.70+.690-p.y)*S.x,${((SH * 2 + TH / 2) / H).toFixed(6)}+p.x*S.y);
  uS.y=1.-uS.y; uT.y=1.-uT.y; uR.y=1.-uR.y; vec3 a=texture2D(tLiv,uS).rgb,b=texture2D(tLiv,uT).rgb,r=texture2D(tLiv,uR).rgb;
  float top=smoothstep(.70,.80,n.y)*(1.-step(.34,p.z)*step(p.z,1.0))*step(-1.5,p.z)*step(.66,p.y), sd=smoothstep(.34,.42,abs(n.x))*(1.-smoothstep(.72,.80,n.y)), re=step(p.z,-2.)*step(n.z,-.55)*step(abs(p.x),.36)*step(abs(p.y-.690),.042);
  c=mix(c,a,sd); c=mix(c,b,top); float in_=step(.05,abs(p.x))*step(abs(p.x),.33)*step(.40,p.y)*step(p.y,.715)*step(1.2,p.z)*step(p.z,2.17); in_=max(in_,step(.07,abs(p.x))*step(abs(p.x),.305)*step(.50,p.y)*step(p.y,.66)*step(1.5,p.z)); return mix(mix(c,r,re),vec3(.006),in_); }`;
const SOFT = `#include <opaque_fragment>
 { float l=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)); if(l>.6) gl_FragColor.rgb*=(.6+(l-.6)/(1.+(l-.6)*1.7))/l; } // white paint close to headlamps keeps its drawing`;
/** adds the scheme to a material; m: from mesh space to car space. f: what to replace with the livery colour */
export function dress(s, m, hook, out) { s.uniforms.tLiv = { value: liveryMap() }; s.uniforms.uLM = m; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vLN; uniform mat4 uLM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=(uLM*vec4(position,1.)).xyz; vLN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GL).replace(hook, out).replace('#include <opaque_fragment>', SOFT); }

/** complete car as the player's own, in police paint */
export function patrolCar(gltf, spec) {
  const mats = carMaterials({ ...spec, color: 0xffffff, metal: .12, rough: .30, plate: 'NP 42112', plateC: ['#eceeec', '#15171a', '#15171a'], rimColor: 0x6d7276, caliper: 0x1a1c1e }), lm = { value: new T.Matrix4() }, pb = mats.paint.onBeforeCompile; mats.paint.onBeforeCompile = s => { pb(s); dress(s, lm, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=livery(vL,vLN);'); }; mats.paint.customProgramCacheKey = () => 'policepaint'; mats.paint.envMapIntensity = .95;
  const c = dressCar(gltf, { ...spec, mats }), m = c.body.children.find(o => o.name === 'paint'); m.updateMatrix(); lm.value.copy(m.matrix); c.steer.parent.removeFromParent(); c.body.add(c.steer.parent); if (spec.bench) c.body.add(rearSeat(spec.bench, mats, 0)); return c;
}

const rbox = (w, h, d, r, b = .008) => { const s = new T.Shape(), x = w / 2 - b, z = d / 2 - b; r = Math.min(r, z * .98); s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); const g = new T.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g; };
let BG;
/** low roof bar: black base on two feet, blue lenses over rows of LEDs, clear middle. Returns the two halves that flash */
export function lightBar(roof, M) {
  BG ||= { base: rbox(1.12, .026, .27, .10), pod: rbox(.395, .058, .245, .095, .012), mid: rbox(.28, .050, .225, .03, .010), foot: rbox(.055, .05, .16, .02, .005), led: new T.BoxGeometry(.040, .020, .006), strobe: rbox(.13, .020, .016, .006, .003) };
  const g = new T.Group(), add = (geo, mt, x, y, z) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); g.add(o); return o; }; for (const s of [1, -1]) add(BG.foot, M.base, s * .47, -.045, 0); add(BG.base, M.base, 0, 0, 0); add(BG.mid, M.mid, 0, .026, 0);
  const L = [1, -1].map(s => { const lens = new T.MeshPhysicalMaterial({ color: 0x0a2fae, roughness: .08, clearcoat: 1, clearcoatRoughness: .02, emissive: 0x1038ff, emissiveIntensity: .12 }), led = new T.MeshBasicMaterial({ color: 0x1b2f80 }); add(BG.pod, lens, s * .345, .024, 0); for (const f of [1, -1]) for (let k = 0; k < 6; k++) add(BG.led, led, s * (.205 + k * .050), .052, f * .1235); return { lens, led }; });
  g.position.y = roof + .028; return { g, L };
}
/** small blue flashers in the front grille */
export const strobe = (mt, x, y, z) => { const o = new T.Mesh(BG.strobe, mt); o.position.set(x, y, z); return o; };

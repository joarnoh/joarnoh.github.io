// Operator model: one smooth skinned mesh per outfit (one draw call), posed every frame with two-bone IK.
import * as THREE from '../lib/three.module.min.js';
import { rgb } from './geom.js';
import { bakedHand, OPEN } from './hands.js';
import { grips } from './grips.js';
import { land, stainTex } from './textures.js';
import { Solid, skin, smin, cap } from './solid.js';
import { OUTFITS, SIZE, WEAPONS } from './config.js';
import { worldGun, worldMag, holdOf } from './guns.js';
import { Fall, TRAINED } from './fall.js';
import { soldier, soldierGeo, soldierMat, liteSoldier } from './operator.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), len = Math.hypot;
const TEAM = { '#2f78e6': ['#3b4a5f', '#303c4e', '#2f62ad'], '#e5432f': ['#684639', '#56392f', '#a8382a'] };
// bones: 0 pelvis, 1 torso, 2 head, 3/4 upper arm L/R, 5/6 forearm, 7/8 thigh, 9/10 shin
// 11/12 foot. Lengths: shoulder to elbow, elbow to wrist, hip to knee, knee to ankle, ankle above the ground
const UA = .292, FA = .262, TH = .43, SH = .43, SA = .355, AK = .078, AL = UA + FA;
// where every bone is while the body stands straight with its arms down: the shape is made there, and skin near a joint follows both bones
const BIND = [[0, .9, 0], [0, .96, 0], [0, 1.49, -.005], [-.2, 1.365, .005], [.2, 1.365, .005], [-.2, 1.365 - UA, .005], [.2, 1.365 - UA, .005], [-.098, .85, 0], [.098, .85, 0], [-.098, .85 - TH, 0], [.098, .85 - TH, 0], [-.098, .85 - TH - SA, 0], [.098, .85 - TH - SA, 0]], MIRROR = [0, 1, 2, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11];
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cache = {}, HANDS = {};
// a hand closed round one particular weapon, the same grip as in first person
function heldHand(side, col, key, pose) {
  const k = side + col + key; if (HANDS[k]) return HANDS[k]; const g = bakedHand(side, col, pose), n = g.attributes.position.count; g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(3), 2)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(6), 1)); return HANDS[k] = g;
}
// one material for a whole operator; the first texture number says what a part is made of. Everything is worked out on the resting shape,
// so weave, folds and dirt stay on the clothes while the body moves.
// light that the ground and the sky throw back onto people; set per map
export const bounce = { lo: { value: new THREE.Color(.2, .17, .13) }, hi: { value: new THREE.Color(.2, .22, .25) } };
const opms = []; let lite = false; // on Low the small folds, stitches and threads are only worked out close by
export function liteOps(on) { liteSoldier(on); if (lite === on) return; lite = on; for (const m of opms) if (m) { on ? m.defines.LITE = '' : delete m.defines.LITE; m.needsUpdate = true; } }
const OPM = (which = 0) => {
  if (opms[which]) return opms[which]; const m = opms[which] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 }); m.defines = { USE_UV: '' }; if (lite) m.defines.LITE = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWet: land.uWet, uDust: land.uDust, uN: { value: stainTex() }, uLo: bounce.lo, uHi: bounce.hi }); s.vertexShader = 'attribute float aB;varying vec3 oP,oN;varying float oK,oB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=normal;oK=uv.x;oB=aB;');
    s.fragmentShader = 'uniform float uWet;uniform vec3 uDust;uniform sampler2D uN;uniform vec3 uLo,uHi;varying vec3 oP,oN;varying float oK,oB;\nfloat oH(vec2 q){return texture2D(uN,q).r;}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 ab=abs(normalize(oN));float lW=0.;vec2 mq=vec2(0.);vec2 oq=ab.x>ab.y&&ab.x>ab.z?oP.zy:ab.y>ab.z?oP.xz:oP.xy;float K=floor(oK+.5),multi=step(6.5,K)*step(K,9.5),plain_=step(9.5,K),cloth_=1.-step(.5,K)+step(6.5,K)*step(K,7.5)+plain_,mol=step(4.5,K)*step(K,5.5)+step(8.5,K)*step(K,9.5),lens=step(5.5,K)*step(K,6.5),nyl=step(.5,K)*step(K,1.5)+step(7.5,K)*step(K,8.5)+mol,skn=step(1.5,K)*step(K,2.5),lea=step(2.5,K)*step(K,3.5),hrd=step(3.5,K)*step(K,4.5);
      float n1=oH(oq*.34+oB*.13),n2=oH(oq*1.7+.4);vec2 wv=oq*(nyl>.5?1050.:1500.);float weave=(sin(wv.x)*sin(wv.y)*.5+.5);float fine_=1.-smoothstep(.7,2.6,length(vViewPosition));
      // printed pattern in three tones, worn on the high places
      float c1=smoothstep(.50,.55,oH(oq*.42+.31)*.8+oH(oq*1.6)*.2),c2=smoothstep(.56,.61,oH(oq*.70+.77)*.8+oH(oq*2.3)*.2);// even black gear is really dark grey, and never a hole in the picture
      diffuseColor.rgb+=vec3(.030,.029,.025)*(cloth_*1.25+nyl+hrd*.8);float c3=smoothstep(.57,.60,oH(oq*1.15+.13)*.75+oH(oq*3.1)*.25);vec3 dk=diffuseColor.rgb*vec3(.44,.46,.42),li=diffuseColor.rgb*1.5+vec3(.034,.030,.020);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(diffuseColor.rgb*1.06,li,c1),dk,max(c2*(1.-c1*.5),c3*.8)),(cloth_*.86+nyl*.30)*(1.-plain_));
      // a print of five tones for broken ground: green and pale patches, dark twigs
      if(multi>.5){vec3 b0=vColor.rgb;vec2 mu=oq*vec2(.62,1.25)+oB*.017;float g1=smoothstep(.49,.545,oH(mu*.62+.21)*.78+oH(mu*2.3)*.22),g2=smoothstep(.555,.59,oH(mu*.95+.63)*.78+oH(mu*3.1+.2)*.22),g3=oH(mu*1.25+.47)*.8+oH(mu*3.7)*.2,g4=smoothstep(.50,.56,oH(mu*.8+.05));
        vec3 q_=mix(b0,b0*vec3(.70,.82,.48),g1*.9);q_=mix(q_,b0*vec3(.70,.58,.43),smoothstep(.57,.61,oH(mu*.7+.83)*.8+oH(mu*2.7)*.2)*.8);q_=mix(q_,b0*1.32+vec3(.035,.030,.022),g2*.85);q_=mix(q_,b0*vec3(.36,.29,.20),(1.-smoothstep(.012,.022,abs(g3-.505)))*g4*.92);diffuseColor.rgb=mix(q_,q_*.86,nyl);}
      diffuseColor.rgb*=mix(1.,.80+.40*n1,.8)*mix(1.,.88+.20*weave,(cloth_+nyl*.9)*fine_);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.13,.86,.80),skn*smoothstep(.45,.7,n1)*.55);
      // rows of webbing sewn on the carrier: a band of 25 mm, a gap, a stitch every 38 mm
      mq=vec2(fract((ab.x>ab.z?oP.z:oP.x)/.038+.5),fract(oP.y/.038));lW=mol*(1.-step(.62,ab.y));float bandW=smoothstep(.0,.06,mq.y)*(1.-smoothstep(.60,.66,mq.y)),st_=1.-smoothstep(.03,.07,abs(mq.x-.5));diffuseColor.rgb*=1.-lW*(.42*(1.-bandW)+.30*st_*bandW);
      // cloth lies darker down in the folds, lighter where it rubs
      float fl=oH(vec2(oq.x*.55+oq.y*.42,oq.y*.62-oq.x*.30)+oB*.21);diffuseColor.rgb*=mix(1.,.80+.38*fl,cloth_*.7);
      // earth thrown up from the ground: boots and shins most, knees and elbows a little
      float low=step(6.5,oB)*(smoothstep(.40,.0,oP.y)+smoothstep(.62,.40,oP.y)*.22),mudK=clamp(low*1.25*smoothstep(.30,.62,n2*.6+n1*.55+low*.28),0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,uDust*.55*(.55+.6*n2),mudK*.85);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=cloth_*.94+nyl*.80+skn*.56+lea*.66+hrd*.55+lens*.10;roughnessFactor*=.88+.2*n1;float wetT=uWet*smoothstep(.0,.8,normalize(oN).y*.5+.5)*(1.-skn*.3);diffuseColor.rgb*=1.-wetT*(cloth_*.30+nyl*.24+lea*.18);roughnessFactor=mix(roughnessFactor,roughnessFactor*.55,wetT*.75);roughnessFactor=mix(roughnessFactor,.72,mudK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef LITE
      if(length(vViewPosition)<4.5)
      #endif
      {vec2 e=vec2(.006,0.);float fr=cloth_*1.+nyl*.13;
      // folds run slantwise in two directions, the way cloth hangs and is pulled at a joint
      #define FO(q) (oH(vec2((q).x*.55+(q).y*.42,(q).y*.62-(q).x*.30)+oB*.21)*.62+oH(vec2((q).x*.62-(q).y*.80,(q).y*.95+(q).x*.70)+.37+oB*.13)*.38)
      float f0=FO(oq),fx=FO(oq+e.xy)-f0,fy=FO(oq+e.yx)-f0;vec2 g=vec2(fx,fy)*5.8*fr;g.y+=lW*((1.-smoothstep(.0,.09,mq.y))-(1.-smoothstep(.0,.08,abs(mq.y-.63))))*-.55*fine_;g+=vec2(cos(wv.x)*sin(wv.y),sin(wv.x)*cos(wv.y))*.20*(cloth_+nyl*1.4)*fine_;float p0=oH(oq*4.),px=oH((oq+e.xy*.3)*4.)-p0,py=oH((oq+e.yx*.3)*4.)-p0;g+=vec2(px,py)*(skn*.35+lea*.8+mudK*2.);
      vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(oq),s1=dFdy(oq);float dt_=s0.x*s1.y-s1.x*s0.y;if(abs(dt_)>1e-12){vec3 T=normalize((q0*s1.y-q1*s0.y)/dt_),Bt=normalize((q1*s0.x-q0*s1.x)/dt_);normal=normalize(normal-T*g.x-Bt*g.y);}}`)
      // glass shows the sky above and the earth below
      .replace('#include <opaque_fragment>', `if(lens>.5){vec3 rv=reflect(normalize(-vViewPosition),normal);float up=dot(rv,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),fq=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight=diffuseColor.rgb*.35+mix(vec3(.05,.04,.03),mix(vec3(.30,.33,.36),vec3(.16,.19,.23),smoothstep(.2,.9,up)),smoothstep(-.06,.05,up))*(.22+.78*fq)*max(vec3(.25),vec3(reflectedLight.indirectDiffuse.g*4.+reflectedLight.directDiffuse.g*2.+.35))+reflectedLight.directSpecular;}
      {float uy=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),rim_=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*(uLo*(.62-.38*uy)+uHi*(.42+.38*uy))+uHi*rim_*.10*(.4+.6*max(uy,0.));}
      #include <opaque_fragment>`);
  }; return m;
};

function build(id, team, far) {
  const o = OUTFITS[id], T = TEAM[team]; if (soldier.ready && !o.plain) return soldierGeo(id, o, T, far); const key = id + team + (far ? '~' : ''); if (cache[key]) return cache[key];
  const S1 = rgb(T ? T[0] : o.shirt), S2 = rgb(T ? T[1] : o.shirt2), P1 = rgb(o.pants), P2 = rgb(o.pants2), SK = rgb(o.skin), VE = rgb(o.vest), GL = rgb(o.glove || '#26282b'), BT = rgb(o.boot || '#2a2622'), BA = rgb(T ? T[2] : o.accent);
  const out = { p: [], n: [], u: [], c: [], s: [], w: [], b: [], i: [] }; let kd = 0; const kind = v => { kd = v; }; // 0 cloth, 1 nylon gear, 2 skin, 3 leather, 4 hard plastic
  const push = (g, bone, flip, wf) => {
    const a = g.attributes, b = out.p.length / 3, m = flip ? -1 : 1, n = a.position.count, B0 = BIND[bone]; for (let i = 0; i < n; i++) {
      const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); out.p.push(x * m + B0[0], y + B0[1], z + B0[2]); out.n.push(a.normal.getX(i) * m, a.normal.getY(i), a.normal.getZ(i)); out.c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); out.u.push(kd, y); out.b.push(bone);
      const W = wf ? wf(x, y, z) : null, si = [bone, 0, 0, 0], sw = [1, 0, 0, 0]; if (W) W.forEach(([k, w], j) => { si[j] = flip ? k : MIRROR[k]; sw[j] = w; }); if (!W) si[0] = bone; out.s.push(...si); out.w.push(...sw);
    }
    const ix = g.index ? g.index.array : [...Array(n).keys()]; for (let i = 0; i < ix.length; i += 3) flip ? out.i.push(b + ix[i], b + ix[i + 2], b + ix[i + 1]) : out.i.push(b + ix[i], b + ix[i + 1], b + ix[i + 2]);
  };
  const camo = (a, b) => (p, k) => { const v = Math.sin(p[0] * 31 + Math.sin(p[1] * 27) * 1.6) * Math.cos(p[1] * 24 + p[2] * 35 + Math.sin(p[0] * 40)), c = v > .12 ? b : a; return c.map(q => q * k); };
  const soft = (f, lo, hi, s, col, bone, both, wf) => { const g = skin(f, lo, hi, far ? s * 1.9 : s, col); push(g, bone, false, wf); if (both !== undefined) push(g, both, true, wf); };
  const hard = (fn, bone, both, wf) => { const s = new Solid(!!far, true); fn(s); const g = s.build(['a']); push(g, bone, false, wf); if (both !== undefined) push(g, both, true, wf); };
  const E = (x, y, z, a, b, c, X, Y, Z) => { const k = len((x - X) / a, (y - Y) / b, (z - Z) / c); return (k - 1) * Math.min(a, b, c); };
  const CL = o.camo ? 7 : o.plain ? 10 : 0, NY = o.camo ? 8 : 1, ML = o.camo ? 9 : 5, CS = T ? 0 : CL; const shirt = !T && (o.camo || o.plain) ? (p, k) => S1.map(q => q * k) : camo(S1, S2), pants = o.camo || o.plain ? (p, k) => P1.map(q => q * k) : camo(P1, P2), flat = c => (p, k) => c.map(q => q * k);

  // cloth hangs loose: slanting folds, never rings
  const fold = (x, y, z, a) => a * (Math.sin(y * 39 + x * 34 + Math.sin(z * 26 + y * 9) * 1.5) * .6 + Math.sin(y * 27 - x * 41 + z * 22) * .5 + Math.sin(y * 71 + z * 48 - x * 19) * .25);
  const box = (x, y, z, X, Y, Z, a, b, c, r) => { const u = Math.abs(x - X) - a + r, v = Math.abs(y - Y) - b + r, w = Math.abs(z - Z) - c + r; return len(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, v, w)) - r; }, smax = (a, b, k) => -smin(-a, -b, k);
  // pelvis, seat of the trousers, and the padded belt with what hangs on it
  kind(CL); const waist = (x, y, z) => { const w = sst(-.02, .14, y); return [[0, 1 - w], [1, w]]; };
  const pel = (x, y, z) => smin(E(x, y, z, .150, .135, .116, 0, .0, .006), smin(cap(x, y, z, [-.078, -.02, .004], [-.098, -.10, .004], .087, .084), cap(x, y, z, [.078, -.02, .004], [.098, -.10, .004], .087, .084), .03), .05);
  soft((x, y, z) => pel(x, y, z) + fold(x, y, z, .0042) * (y < .03 ? 1 : 0), [-.24, -.24, -.19], [.24, .17, .19], .0225, pants, 0, undefined, waist); kind(1);
  kind(ML); if (!o.plain) soft((x, y, z) => smax(E(x, y, z, .168, .30, .134, 0, .06, .006), Math.abs(y - .062) - .024, .008), [-.2, .02, -.17], [.2, .11, .17], .0180, flat(VE), 0);
  kind(1); if (!o.plain) hard(s => { const K = '#191b1c', d = o.pouch || o.vest, b = { bevel: .008, wear: .05 };
    s.front([[-.022, .042, .004], [.022, .042, .004], [.022, .082, .004], [-.022, .082, .004]], .014, .124, 'a', K, { bevel: .003, wear: .25 });
    for (const [x, f] of [[-.176, .055], [-.182, -.02]]) { s.side([[f - .034, -.045, .008], [f + .034, -.045, .008], [f + .034, .085, .006], [f - .034, .085, .006]], .036, 'a', d, { x, ...b }); s.side([[f - .036, .052, .004], [f + .036, .052, .004], [f + .036, .094, .008], [f - .036, .094, .008]], .042, 'a', o.vest, { x, bevel: .004, wear: .08 }); }
    s.side([[-.10, -.075, .02], [-.045, -.075, .02], [-.04, .09, .01], [-.105, .09, .01]], .05, 'a', d, { x: .165, bevel: .012, wear: .05 }); s.front([[-.075, -.06, .02], [.02, -.06, .02], [.02, .085, .008], [-.075, .085, .008]], .05, -.185, 'a', d, { bevel: .014, wear: .05 }); }, 0);
  kind(CS);
  // torso: broad back, shirt that falls loose over the belt
  const belly = (x, y, z) => { const w = sst(-.09, .10, y); return [[0, 1 - w], [1, w]]; };
  const tor = (x, y, z) => { let d = E(x, y, z, .172, .24, .118, 0, .17, .0); d = smin(d, E(x, y, z, .202, .17, .126, 0, .33, .002), .06); d = smin(d, E(x, y, z, .166, .15, .122, 0, .0, .005), .06); d = smin(d, cap(x, y, z, [-.172, .400, .006], [.172, .400, .006], .070, .070), .07); return smin(d, cap(x, y, z, [0, .43, .008], [0, .55, -.012], .058, .054), .05); };
  soft((x, y, z) => tor(x, y, z) + (y < .5 ? fold(x, y, z, y < .1 ? .0052 : .0026) : 0), [-.29, -.17, -.18], [.29, .6, .18], .0270, (p, k) => (p[1] > .525 ? SK : shirt(p, 1)).map(q => q * k), 1, undefined, belly);
  // carrier: follows the chest, holds a flat plate in front and behind, closed by a wide band round the ribs
  kind(ML);
  if (!o.plain) soft((x, y, z) => {
    const a = Math.abs(x), t = tor(x, y, z); let d = smax(t - .026, Math.max(Math.abs(y - .125) - .085, -(y - .02)), .012); // band
    const cut = Math.max(0, y - .30) * .42, f = z < 0 ? box(x, y, z, 0, .225, -.128, .142 - cut, .185, .024, .018) : box(x, y, z, 0, .235, .128, .148 - cut, .195, .024, .018); d = smin(d, smin(f, smax(t - .030, box(a, y, 0, 0, .215, 0, .150 - cut, .185, 1, .01), .01), .012), .014);
    const st = Math.min(cap(a, y, z, [.098, .375, -.118], [.108, .478, -.028], .024, .024), cap(a, y, z, [.108, .478, -.028], [.104, .455, .075], .024, .024), cap(a, y, z, [.104, .455, .075], [.095, .385, .125], .024, .024)); return smin(d, Math.max(st, t - .028), .012);
  }, [-.24, .0, -.19], [.24, .53, .19], .0225, flat(VE), 1);
  kind(NY);
  if (!o.plain) hard(s => {
    const c = o.vest, d = o.pouch || o.vest, K = '#1d1f20', b = { bevel: .007, wear: .05 };
    // magazines stand in open pouches, held by a cord
    for (const [i, x] of [-.086, 0, .086].entries()) { s.front([[x - .031, .10, .003], [x + .031, .10, .003], [x + .031, .246 + i * .004, .006], [x - .031, .246 + i * .004, .006]], .024, .158, 'a', '#1a1b1c', { bevel: .004, wear: .3 }); s.front([[x - .039, .05, .008], [x + .039, .05, .008], [x + .038, .196, .005], [x - .038, .196, .005]], .040, .150, 'a', d, b); s.front([[x - .009, .176, .002], [x + .009, .176, .002], [x + .009, .254 + i * .004, .003], [x - .009, .254 + i * .004, .003]], .004, .191, 'a', K, { bevel: .001, wear: .1 }); }
    // flat admin pouch with a patch, team patch, radio with aerial, tourniquet, torch
    s.front([[-.062, .288, .006], [.066, .288, .006], [.066, .366, .006], [-.062, .366, .006]], .018, .150, 'a', d, b); s.front([[-.044, .312, .003], [.046, .312, .003], [.046, .346, .003], [-.044, .346, .003]], .003, .168, 'a', T ? T[2] : o.accent, { bevel: .001, wear: 0 });
    s.front([[-.158, .19, .007], [-.108, .19, .007], [-.108, .315, .007], [-.158, .315, .007]], .038, .124, 'a', d, b); s.front([[-.153, .21, .005], [-.113, .21, .005], [-.113, .352, .005], [-.153, .352, .005]], .026, .130, 'a', K, { bevel: .004, wear: .2 }); s.turn([[0, .0055], [.03, .005], [.034, .0032], [.19, .0026], [.19, 0]], 'a', K, { axis: 'y', x: -.142, y: .35, f: .142, seg: 8 });
    s.turn([[-.05, .012], [.05, .012]], 'a', '#8d3b22', { axis: 'y', x: .134, y: .27, f: .142, seg: 8 }); s.front([[.120, .262, .002], [.148, .262, .002], [.148, .280, .002], [.120, .280, .002]], .030, .128, 'a', K, { bevel: .002, wear: .1 });
    if (o.pack !== false && !o.kit) { s.front([[-.115, .05, .04], [.115, .05, .04], [.105, .37, .055], [-.105, .37, .055]], .095, -.248, 'a', d, { bevel: .026, wear: .05 }); s.front([[-.085, .07, .025], [.085, .07, .025], [.08, .205, .02], [-.08, .205, .02]], .034, -.276, 'a', c, { bevel: .013, wear: .06 }); for (const x of [-.082, .082]) s.front([[x - .008, .05, .002], [x + .008, .05, .002], [x + .008, .325, .002], [x - .008, .325, .002]], .006, -.252, 'a', K, { bevel: .001, wear: .1 }); s.front([[-.05, .285, .004], [.05, .285, .004], [.05, .325, .004], [-.05, .325, .004]], .006, -.254, 'a', T ? T[2] : o.accent, { bevel: .001, wear: 0 }); }
  }, 1);
  if (o.kit) { // a round pack with a lower pocket, straps drawn over it, a wing of pouches on either side
    kind(NY); const pk = (x, y, z) => smin(box(x, y, z, 0, .205, .232, .138 - Math.max(0, y - .28) * .35, .215, .078, .066), box(x, y, z, 0, .105, .285, .112, .105, .050, .045), .022);
    soft((x, y, z) => pk(x, y, z) + fold(x, y, z, .0030), [-.18, -.05, .11], [.18, .48, .40], far ? .0170 : .0245, flat(rgb(o.pouch || o.vest)), 1);
    kind(1); if (!far) { const web = rgb(o.vest).map(v => v * .62); soft((x, y, z) => { const t = pk(x, y, z), a = Math.abs(x); return smax(Math.abs(t - .004) - .0045, Math.min(Math.abs(a - .078) - .0125, Math.abs(y - .262) - .0125, Math.abs(y - .075) - .0110), .003); }, [-.17, -.02, .19], [.17, .42, .37], .0125, flat(web), 1); }
    hard(s => { const c = '#6b6044'; for (const x of [-.078, 0, .078]) s.front([[x - .016, .236, .003], [x + .016, .236, .003], [x + .016, .288, .003], [x - .016, .288, .003]], .012, -.338 + Math.abs(x) * .16, 'a', c, { bevel: .003, wear: .2 }); for (const x of [-.078, .078]) s.front([[x - .014, .060, .003], [x + .014, .060, .003], [x + .014, .092, .003], [x - .014, .092, .003]], .010, -.338, 'a', c, { bevel: .003, wear: .2 }); s.front([[-.030, .335, .003], [.030, .335, .003], [.030, .368, .003], [-.030, .368, .003]], .006, -.312, 'a', T ? T[2] : o.accent, { bevel: .001, wear: 0 }); }, 1);
    kind(NY); hard(s => { const d = o.pouch || o.vest, b = { bevel: .009, wear: .05 }; for (const x of [-.205, .205]) { s.side([[.018, .030, .010], [.098, .030, .010], [.098, .165, .008], [.018, .165, .008]], .046, 'a', d, { x, ...b }); s.side([[.014, .128, .004], [.102, .128, .004], [.102, .172, .009], [.014, .172, .009]], .052, 'a', d, { x, bevel: .004, wear: .08 }); } }, 1);
    kind(4); hard(s => { s.turn([[0, 0], [0, .0185], [.004, .0200], [.098, .0200], [.104, .0170], [.106, .0085], [.122, .0085], [.124, 0]], 'a', '#33383a', { axis: 'y', x: -.146, y: .040, f: .166, seg: 16, wear: .25 }); s.turn([[.066, .0203], [.066, .0208], [.078, .0208], [.078, .0203]], 'a', '#9c2f27', { axis: 'y', x: -.146, y: .040, f: .166, seg: 16, wear: .05 }); }, 1);
  }
  // scarf round the neck
  kind(CL); if (!o.plain) soft((x, y, z) => { const r = len(x, (z + .004 + (y - .5) * .22) * 1.04), w = .0035 * Math.sin(y * 150 + Math.sin(Math.atan2(x, z) * 2 + 1) * 2.4); return smax(Math.abs(r - .066 - (y < .505 ? (.505 - y) * .55 : 0)) - .012 + w, Math.abs(y - .512) - .042, .012); }, [-.13, .45, -.13], [.13, .575, .13], far ? .0125 : .0132, (p, k) => (o.camo ? S1 : S2).map(q => q * k * .86), 1);
  kind(2);
  // head: face, goggles, ears
  const mask = o.face === 'mask';
  const hd = (x, y, z) => { let d = E(x, y, z, .083, .112, .098, 0, .13, .004); d = smin(d, E(x, y, z, .058, .055, .066, 0, .058, -.026), .035); const ax = Math.abs(x); d = smin(d, cap(ax, y, z, [.058, .060, .012], [.018, .024, -.070], .020, .017), .022); d = smin(d, cap(ax, y, z, [.056, .108, -.040], [.030, .100, -.074], .017, .013), .022); d = smin(d, cap(ax, y, z, [.044, .154, -.070], [.008, .150, -.089], .010, .010), .014); d = smin(d, cap(x, y, z, [0, .142, -.088], [0, .102, -.108], .0075, .0095), .012); d = smin(d, E(ax, y, z, .0095, .0075, .009, .010, .097, -.098), .006); d = smin(d, E(x, y, z, .024, .0062, .010, 0, .0775, -.0885), .005); d = smin(d, E(x, y, z, .020, .0068, .010, 0, .0675, -.0865), .005); d = Math.max(d, -E(ax, y, z, .017, .0075, .006, .031, .137, -.094) ); d = smin(d, E(x, y, z, .012, .03, .02, Math.sign(x || 1) * .086, .118, .01), .01); return smin(d, cap(x, y, z, [0, .0, .008], [0, .07, .008], .052, .052), .03); }; soft(hd, [-.12, -.05, -.14], [.12, .27, .13], far ? .0125 : mask ? .0150 : o.plain ? .0072 : .0110, (p, k) => { const e = Math.abs(Math.abs(p[0]) - .031), eye = p[2] < -.07 && Math.abs(p[1] - .137) < .012 && e < .0165; const c = mask && (p[1] < .119 || p[1] > .168 || p[2] > -.03) ? rgb(o.hair) : eye ? (len(e, p[1] - .137) < .0062 ? rgb('#20160f') : rgb('#cfc6bc')) : p[1] > .19 || (p[2] > .02 && p[1] > .06) ? rgb(o.hair) : p[1] < .086 && p[1] > .060 && p[2] < -.084 && Math.abs(p[0]) < .026 ? (Math.abs(p[1] - .0725) < .0028 ? SK.map(v => v * .38) : [SK[0] * .84, SK[1] * .60, SK[2] * .56]) : p[2] < -.07 && p[1] > .152 && p[1] < .163 && Math.abs(Math.abs(p[0]) - .030) < .020 ? rgb(o.hair) : !mask && o.beard && p[1] < .1 && p[1] > .01 ? rgb(o.hair) : SK; return c.map(q => q * k); }, 2);
  if (mask) { // a cloth tube pulled up over the nose, with folds under the chin
    kind(CL); soft((x, y, z) => smax(hd(x, y, z) - .0065 + fold(x * 1.6, y * 2.2, z * 1.6, .0016) * (y < .06 ? 1.6 : .5), y - .117 - (Math.abs(x) < .03 && z < -.05 ? (.03 - Math.abs(x)) * .55 : 0), .006), [-.12, -.04, -.14], [.12, .15, .13], far ? .0135 : .0110, (p, k) => (o.camo ? S1 : rgb(o.hair)).map(q => q * k), 2);
  }
  kind(4); const HC = o.hatc, dome = (r, y0) => (x, y, z) => -smin(-E(x, y, z, r, r * 1.02, r * 1.13, 0, .135, .008), y - y0 - Math.max(0, -z - .02) * .35 + Math.max(0, z) * .55, .02);
  if (o.hat === 'helmet') {
    // cloth cover over the shell, with rails, mount, straps under the chin and a headset
    kind(CL); soft((x, y, z) => { const d = dome(.133, .128)(x, y, z) + fold(x, y * .8, z, .0010); return smin(d, Math.max(cap(Math.abs(x), y, z, [.127, .148, .02], [.10, .118, .09], .012, .014), 0 * d), .01); }, [-.16, .03, -.18], [.16, .3, .19], .0175, o.camo ? flat(rgb(HC)) : camo(rgb(HC), rgb(o.hatc2 || HC)), 2);
    if (o.nv) { // night vision, two tubes on a hinged arm, turned up out of the way
      const tn = rgb('#857552'); kind(4); soft((x, y, z) => { const a = Math.abs(x); return Math.min(smin(cap(a, y, z, [.032, .246, -.146], [.034, .272, -.186], .0180, .0175), cap(a, y, z, [.034, .272, -.186], [.035, .283, -.203], .0205, .0215), .006), cap(x, y, z, [-.026, .250, -.158], [.026, .250, -.158], .0110, .0110), smin(cap(x, y, z, [0, .185, -.100], [0, .222, -.140], .0170, .0145), cap(x, y, z, [0, .222, -.140], [0, .250, -.158], .0145, .0120), .006)); }, [-.08, .155, -.26], [.08, .37, -.07], far ? .0098 : .0092, flat(tn), 2);
      kind(6); if (!far) soft((x, y, z) => E(Math.abs(x), y, z, .0165, .0165, .0165, .0355, .2885, -.2115), [-.07, .25, -.24], [.07, .33, -.18], far ? .012 : .0085, flat(rgb('#0f2a22')), 2);
    }
    kind(1); if (!far) soft((x, y, z) => { const a = Math.abs(x); return Math.min(cap(a, y, z, [.101, .125, -.030], [.070, .046, -.060], .0055, .0055), cap(a, y, z, [.070, .046, -.060], [.0, .010, -.082], .0055, .0065), cap(a, y, z, [.100, .110, .055], [.070, .046, -.060], .005, .005)); }, [-.12, -.01, -.1], [.12, .14, .07], .0074, flat(rgb('#24261f')), 2);
    kind(4); hard(s => { const K = '#191b1c'; for (const x of [-.134, .134]) s.side([[-.062, .150, .008], [.055, .158, .008], [.05, .182, .008], [-.055, .176, .008]], .010, 'a', K, { x, bevel: .003, wear: .15 });
      s.front([[-.021, .196, .004], [.021, .196, .004], [.016, .238, .006], [-.016, .238, .006]], .020, .130, 'a', K, { bevel: .003, wear: .2 }); s.front([[-.012, .204, .002], [.012, .204, .002], [.012, .226, .002], [-.012, .226, .002]], .008, .148, 'a', '#2c2f30', { bevel: .002, wear: .2 }); s.front([[-.038, .118, .008], [.038, .118, .008], [.034, .172, .01], [-.034, .172, .01]], .030, -.172, 'a', o.pouch || o.vest, { bevel: .007, wear: .05 }); s.side([[-.03, .196, .004], [.022, .196, .004], [.018, .226, .004], [-.026, .226, .004]], .005, 'a', T ? T[2] : o.accent, { x: -.124, bevel: .001, wear: 0 }); }, 2);
    soft((x, y, z) => { const a = Math.abs(x); return smin(E(a, y, z, .024, .040, .032, .103, .108, .010), E(a, y, z, .012, .030, .023, .124, .108, .010), .008); }, [-.15, .05, -.04], [.15, .16, .06], .0115, flat(rgb(o.gear || '#3c3f36')), 2);
  }
  if (o.hat !== 'helmet') kind(0); if (o.hat === 'cap' || o.hat === 'boonie') { soft(dome(.108, .172), [-.14, .1, -.15], [.14, .27, .15], .0125, flat(rgb(HC)), 2); if (o.hat === 'cap') soft((x, y, z) => smax(Math.abs(y - .199 + x * x * 5.5 + (z + .08) * -.10) - .0068, E(x, 0, z, .078, 1, .092, 0, 0, -.095), .004), [-.1, .14, -.2], [.1, .225, -.06], .0088, flat(rgb(HC)), 2); hard(s => { if (o.hat !== 'cap') s.turn([[0, .1], [-.006, .13], [-.018, .175], [-.012, .178], [.004, .13], [.012, .1]], 'a', HC, { axis: 'y', y: .172, f: -.006, seg: 26, wear: .02 }); }, 2); }
  if (o.plain) soft((x, y, z) => smax(dome(.100, .150)(x, y, z), -(E(x, y, z, .084, .10, .06, 0, .10, -.125)), .012) + fold(x * 2, y * 2, z * 2, .0022), [-.14, .02, -.15], [.14, .27, .15], .0125, flat(rgb(o.hair)), 2);
  if (o.hat === 'hood') soft((x, y, z) => Math.max(smin(E(x, y, z, .125, .145, .135, 0, .14, .02), E(x, y, z, .13, .07, .12, 0, .0, .03), .06), -E(x, y, z, .082, .115, .14, 0, .115, -.11)), [-.16, -.09, -.15], [.16, .32, .2], .0145, flat(rgb(HC)), 2);
  // goggles: a frame that follows the face, one curved glass, an elastic strap round the back
  if (o.goggles) {
    const gl = (x, y, z, r) => E(x, y, z, .090 + r, .30, .108 + r, 0, .138, .004), rim = (x, y, h) => Math.abs(y - .1385 + (Math.abs(x) < .02 ? -(.02 - Math.abs(x)) * .5 : 0) * (y < .1385 ? 1 : 0)) - h;
    kind(4); soft((x, y, z) => smax(smax(Math.abs(gl(x, y, z, .004)) - .012, rim(x, y, .032), .010), z + .030, .010), [-.12, .09, -.14], [.12, .19, -.01], far ? .0115 : .0092, flat(rgb('#17181a')), 2);
    kind(6); soft((x, y, z) => smax(smax(Math.abs(gl(x, y, z, .012)) - .008, rim(x, y, .0225), .008), z + .050, .008), [-.12, .10, -.15], [.12, .18, -.03], far ? .0115 : .0092, flat(rgb(o.lens || '#2a2320').map((v, i) => .02 + v * .20)), 2);
    kind(1); if (!far) soft((x, y, z) => { const h = o.hat === 'helmet' ? .134 : o.hat === 'hood' ? .131 : .101; return smax(Math.abs(E(x, y, z, h, .26, h * 1.13, 0, .13, .008)) - .006, Math.max(Math.abs(y - .150) - .013, -(z + .045)), .005); }, [-.16, .125, -.06], [.16, .175, .18], .0105, flat(rgb('#202224')), 2);
  }
  // arms: one shape from shoulder to wrist with the muscles where they are; the skin near a joint follows both bones
  const arm = (x, y, z) => {
    let d = E(x, y, z, .058, .082, .063, .002, -.034, .002); d = smin(d, cap(x, y, z, [0, -.03, 0], [0, -UA + .015, .003], .049, .0405), .045); d = smin(d, E(x, y, z, .033, .082, .031, 0, -.152, -.026), .03); d = smin(d, E(x, y, z, .034, .098, .030, -.004, -.135, .028), .032);
    d = smin(d, cap(x, y, z, [0, -UA + .012, .008], [0, -UA - .016, .003], .0385, .0395), .022); d = smin(d, E(x, y, z, .0425, .100, .0385, -.004, -UA - .078, -.001), .035); return smin(d, cap(x, y, z * 1.10, [0, -UA - .10, 0], [0, -AL - .012, 0], .0365, .0255), .034) - .0030 * sst(-AL + .05, -AL + .14, y);
  };
  const joint = (x, y, z) => { const t = sst(-.050, .075, y) * .62, e = sst(-UA + .050, -UA - .050, y + z * .25); return t > 0 ? [[4, 1 - t], [1, t]] : [[4, 1 - e], [6, e]]; };
  const end = o.roll ? -UA + .052 : -AL + .030; kind(CS);
  soft((x, y, z) => { const l = y < -UA ? .85 : 1; return smax(arm(x, y, z) - .0115 * l + fold(x, y, z, .0036) * (.6 + .9 * Math.exp(-(((y + UA) / .07) ** 2))), end - y, .008); }, [-.11, end - .02, -.12], [.11, .10, .12], far ? .0125 : .0165, shirt, 3, 4, joint);
  if (o.roll) { // sleeve turned up twice just above the elbow: the inside of the cloth is paler. Below it a bare arm
    kind(0); const pale = S1.map(v => Math.min(1, v * 1.04 + .018)); soft((x, y, z) => smax(arm(x, y, z) - .0215 + fold(x, y, z, .0022) - .0022 * Math.sin((y - end) * 210), Math.abs(y - end - .012) - .027, .009), [-.11, end - .03, -.12], [.11, end + .06, .12], far ? .0095 : .0120, flat(pale), 3, 4, joint);
    kind(2); soft((x, y, z) => Math.max(arm(x, y, z) - .0006 * Math.sin(y * 160 + x * 90) * Math.sin(z * 120), y - end - .02), [-.07, -AL - .05, -.07], [.07, end + .04, .07], far ? .0105 : .0110, (p, k) => SK.map((q, i) => q * k * (1 - .10 * sst(-AL + .09, -AL, p[1]) * i * .5)), 3, 4, joint);
  } else { kind(CS); soft((x, y, z) => smax(arm(x, y, z) - .0150, Math.abs(y + AL - .036) - .012, .005), [-.07, -AL, -.07], [.07, -AL + .07, .07], far ? .0095 : .0105, shirt, 3, 4, joint); }
  if (T || !o.roll) { kind(1); soft((x, y, z) => smax(arm(x, y, z) - .0165 - fold(x, y, z, .0020), Math.abs(y + .135) - .018, .003), [-.1, -.17, -.1], [.1, -.10, .1], far ? .0085 : .0105, flat(BA.map(v => v * .6)), 3, 4, joint); }
  else { kind(1); hard(s => { s.side([[-.034, -.085, .004], [.034, -.085, .004], [.034, -.155, .004], [-.034, -.155, .004]], .006, 'a', o.vest, { x: -.0705, bevel: .002, wear: 0 }); s.side([[-.020, -.098, .002], [.020, -.098, .002], [.020, -.126, .002], [-.020, -.126, .002]], .003, 'a', o.accent, { x: -.0745, bevel: .001, wear: 0 }); }, 3, 4); }
  kind(3); if (far) soft((x, y, z) => smin(cap(x, y, z, [0, -AL + .01, 0], [0, -AL - .07, -.004], .029, .038), cap(x, y, z, [-.018, -AL - .095, -.014], [.018, -AL - .095, -.014], .027, .026), .02), [-.08, -AL - .15, -.08], [.08, -AL + .05, .08], .0095, flat(GL), 3, 4, () => [[6, 1]]);
  else soft((x, y, z) => smax(arm(x, y, z) - .0072 - .0012 * Math.sin(y * 420), Math.abs(y + AL - .010) - .021, .005), [-.06, -AL - .03, -.06], [.06, -AL + .05, .06], .0088, flat(GL.map(v => v * .8)), 3, 4, () => [[6, 1]]);
  if (!far) { // cargo pockets and collar
    kind(CL); hard(s => { s.side([[-.052, -.20, .012], [.046, -.19, .012], [.040, -.335, .014], [-.046, -.34, .014]], .024, 'a', o.camo ? o.pants : o.pants2, { x: -.072, bevel: .008, wear: 0 }); s.side([[-.056, -.19, .008], [.050, -.18, .008], [.048, -.225, .01], [-.054, -.235, .01]], .029, 'a', o.pants, { x: -.073, bevel: .004, wear: 0 }); }, 7, 8);
    kind(CS); soft((x, y, z) => { const r = len(x, (z - .004) * 1.12); return Math.max(Math.abs(r - .072) - .010, Math.abs(y - .478 - z * .22) - .024); }, [-.1, .42, -.1], [.1, .54, .11], .0125, shirt, 1);
  }
  // legs: wide trousers that bunch above the boot, knee pads, laced boots with a real sole
  const leg = (x, y, z) => {
    let d = smin(cap(x, y, z, [0, .0, .004], [0, -TH + .03, .002], .092, .066), E(x, y, z, .070, .165, .062, -.006, -.16, -.022), .04); d = smin(d, E(x, y, z, .066, .13, .058, 0, -.10, .034), .05); d = smin(d, cap(x, y, z, [0, -TH, -.004], [0, -TH - .285, .012], .061, .056), .035); return smin(d, E(x, y, z, .058, .105, .056, -.003, -TH - .115, .024), .04);
  };
  const knee = (x, y, z) => { const h = sst(-.10, .08, y) * .55, k = sst(-TH + .062, -TH - .062, y - z * .25); return h > 0 ? [[8, 1 - h], [0, h]] : [[8, 1 - k], [10, k]]; };
  // trousers gather in folds behind the knee and above the boot
  kind(CL); soft((x, y, z) => { const f = Math.exp(-(((y + TH) / .08) ** 2)), b = sst(-TH - .17, -TH - .27, y); return smax(leg(x, y, z) - .010 - b * .008 + fold(x, y, z, .0044) * (1 + f * .5) - b * .0045 * Math.sin(y * 118 + Math.sin(x * 40 + z * 25) * 1.6), -(y + TH + .292), .012); }, [-.14, -TH - .32, -.14], [.14, .13, .14], far ? .0190 : .0215, pants, 7, 8, knee);
  if (!o.plain) { kind(3); soft((x, y, z) => { const d = E(x, y, z, .055, .082, .045, 0, -.022, -.052); return smax(smin(smax(d, z + .056 - Math.abs(y + .02) * .12, .01), E(x, y, z, .034, .044, .018, 0, -.018, -.090), .012), -cap(x, y, z, [-.05, -.022, -.112], [.05, -.022, -.112], .006, .006), .005); }, [-.08, -.12, -.13], [.08, .08, -.02], far ? .0165 : .0125, flat(rgb(o.pad || '#25272a')), 9, 10); }
  kind(3); soft((x, y, z) => { let d = cap(x, y, z, [0, -.245, .014], [0, -.37, .016], .050, .049); d = smin(d, E(x, y, z, .047, .050, .056, 0, -.392, .024), .03); d = smin(d, E(x, y, z, .046, .040, .100, 0, -.405, -.050), .035); d = smin(d, E(x, y, z, .045, .031, .050, 0, -.408, -.108), .02); if (!far && z < -.02 && Math.abs(x) < .024) d -= .0022 * (Math.sin((y * .8 - z) * 260) > .1 ? 1 : 0); return Math.max(d, -(y + SH - .006)); }, [-.085, -.46, -.19], [.085, -.2, .1], far ? .0125 : .0190, (p, k) => BT.map(q => q * k), 9, 10, (x, y, z) => { const w = sst(-SA + .045, -SA - .020, y); return [[10, 1 - w], [12, w]]; });
  hard(s => { s.side([[-.068, -SH - .014, .006], [.072, -SH - .016, .004], [.078, -SH + .002, .004], [.03, -SH + .008, .004], [-.02, -SH + .010, .004], [-.070, -SH + .012, .006]].map(([f, y, r]) => [f < 0 ? f : f * 1.98, y, r]), .086, 'a', o.sole || '#131211', { bevel: .006, wear: 0 }); }, 9, 10, (x, y, z) => [[12, 1]]); kind(1);
  if (!o.plain) hard(s => { s.side([[-.045, -.03, .01], [.04, -.03, .01], [.035, -.19, .012], [-.03, -.19, .012]], .04, 'a', '#1b1d1e', { x: .1, bevel: .008, wear: .1 }); s.side([[-.055, .0, .006], [-.02, -.03, .006], [.0, .03, .006], [-.03, .045, .006]], .024, 'a', '#141516', { x: .108, bevel: .005, wear: .2 }); s.box(.0, -.09, 0, .19, .025, .18, 'a', '#1b1d1e', { bevel: .006 }); }, 8);
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', out.p, 3], ['normal', out.n, 3], ['uv', out.u, 2], ['color', out.c, 3], ['aB', out.b, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.s, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.w, 4)); g.setIndex(out.i);
  return cache[key] = g;
}
export const warmHands = o => { const c = OUTFITS[o].glove || '#5d5040'; for (const id of Object.keys(WEAPONS)) { const P = grips(id, holdOf(id).S); heldHand('right', c, id, P.R.a); heldHand('left', c, id + 'L', P.L.a); heldHand('left', c, id + 'M', (P.M || P.L).a); } heldHand('left', c, 'O', OPEN); heldHand('right', c, 'O', OPEN); };
export const warmOutfit = (id, team) => { build(id, team); build(id, team, true); };

const SPOT = {};
function spotMat() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), e = g.createRadialGradient(32, 32, 2, 32, 32, 32); e.addColorStop(0, 'rgba(10,8,5,.75)'); e.addColorStop(.45, 'rgba(10,8,5,.42)'); e.addColorStop(1, 'rgba(10,8,5,0)'); g.fillStyle = e; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a, b, t) => a + (b - a) * t;
const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), IDENT = [new THREE.Matrix4()], t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ');

export class Character {
  constructor(outfit, team, weapon, skinId) {
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.bones = Array.from({ length: 13 }, () => new THREE.Bone());
    this.root.scale.setScalar(SIZE.scale); this.near = build(outfit, team); this.far = build(outfit, team, true); this.mats = soldier.ready && !OUTFITS[outfit].plain ? soldierMat(outfit, OUTFITS[outfit], TEAM[team], bounce) : null; const m = this.mesh = new THREE.SkinnedMesh(this.near, this.mats ? this.mats[0] : OPM()); m.frustumCulled = false; for (const b of this.bones) m.add(b); m.bind(new THREE.Skeleton(this.bones, BIND.map(b => new THREE.Matrix4().makeTranslation(-b[0], -b[1], -b[2]))), new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; this.root.add(m);
    this.glove = OUTFITS[outfit].glove || '#5d5040'; this.hR = new THREE.Mesh(undefined, OPM(1)); this.hL = new THREE.Mesh(undefined, OPM(1)); this.mag = new THREE.Mesh(undefined, undefined); for (const h of [this.hR, this.hL, this.mag]) { h.visible = false; h.receiveShadow = true; h.userData.keep = true; this.root.add(h); }
    this.skin = skinId; this.setGun(weapon); this.reset(); this.dead = null; this.lp = V(); this.phase = Math.random() * 6;
  }
  reset() { this.c = this.sl = this.air = this.kick = this.rl = this.sp = this.run = 0; this.al = 1; this.yr = 0; this.rt = -1; this.mx = 0; this.mz = -1; this.first = true; }
  setGun(id) { if (this.gid === id) return; this.gid = id; if (this.gun) this.root.remove(this.gun); this.gun = worldGun(id, this.skin); this.gun.rotation.order = 'YXZ'; this.gun.castShadow = this.live !== false; this.root.add(this.gun); this.hold = holdOf(id); const G = this.gun.geometry; if (!G.boundingBox) G.computeBoundingBox(); this.hold.butt = G.boundingBox.max.z; this.full = G; this.mag.material = this.gun.material; this.rt = -1;
    const P = this.grip = grips(id, this.hold.S), c = this.glove; this.geo = { R: heldHand('right', c, id, P.R.a), L: heldHand('left', c, id + 'L', P.L.a), M: heldHand('left', c, id + 'M', (P.M || P.L).a), O: heldHand('left', c, 'O', OPEN), Q: heldHand('right', c, 'O', OPEN) }; this.hR.geometry = this.geo.R; this.hL.geometry = this.geo.L; }
  setLive(on) { this.live = on; this.mesh.castShadow = this.gun.castShadow = on; if (!on && !this.spot) { this.spot = new THREE.Mesh(SPOT.g ||= new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), SPOT.m ||= spotMat()); this.spot.position.y = .035; this.spot.renderOrder = 2; this.root.add(this.spot); } if (this.spot) this.spot.visible = !on; }
  // out of sight: nothing is drawn or posed
  hide(on) { if (this.hid === on) return; this.hid = on; this.mesh.visible = this.gun.visible = !on; if (on) this.hL.visible = this.hR.visible = this.mag.visible = false; if (this.spot) this.spot.visible = !on && !this.live; }
  // simpler body beyond about twenty metres
  detail(d) { const g = d > (this.live ? 16 : 9) - (this.mesh.geometry === this.far ? 2 : 0) ? this.far : this.near; if (this.mesh.geometry !== g) { this.mesh.geometry = g; if (this.mats) this.mesh.material = this.mats[g === this.far ? 1 : 0]; } }
  dispose() { this.mesh.skeleton.dispose(); }
  shot() { this.kick = 1; this.shotAt = this.age || 0; }
  // world position of the barrel, or the given fallback when not posed
  muzzle(o) { if (this.hid || this.dead) return o; this.root.updateMatrixWorld(true); return o.set(0, .05, -this.hold.mz0).applyMatrix4(this.gun.matrixWorld); }

  bone(i, from, to, fwd) { Y.subVectors(from, to).normalize(); X.crossVectors(Y, fwd).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); const b = this.bones[i]; b.quaternion.setFromRotationMatrix(M); b.position.copy(from); }
  // from joint a to target t over a joint that bends towards pole
  ik(i, j, a, t, l1, l2, pole, fwd) {
    t1.subVectors(t, a); let d = t1.length(); const max = l1 + l2 - .004; if (d > max) { t1.multiplyScalar(max / d); d = max; } t1.divideScalar(d || 1); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize(); t3.copy(a).addScaledVector(t1, x).addScaledVector(t2, h); t4.copy(a).addScaledVector(t1, d); this.bone(i, a, t3, fwd || BACK); this.bone(j, t3, t4, fwd || BACK);
  }
  // s: {p, yaw, pitch, speed, crouch, slide, ground, reload}
  pose(s, dt) {
    if (this.dead) return; const r = this.root, dx = s.p.x - this.lp.x, dz = s.p.z - this.lp.z, moved = len(dx, dz); this.lp.copy(s.p); r.position.copy(s.p); r.rotation.set(0, s.yaw, 0); if (this.hid) return;
    if (moved > .002 && moved < 1 && !this.first) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), k = 1 - Math.exp(-14 * dt); this.mx += ((dx * c - dz * n) / moved - this.mx) * k; this.mz += ((dx * n + dz * c) / moved - this.mz) * k; } this.first = false;
    const v = Math.min(9, s.speed / SIZE.scale); this.sp = damp(this.sp, v, 11, dt); this.c = damp(this.c, s.crouch ? 1 : 0, 12, dt); this.sl = damp(this.sl, s.slide ? 1 : 0, 13, dt); this.air = damp(this.air, s.ground ? 0 : 1, 12, dt); const pk = this.pk = damp(this.pk || 0, s.pk || 0, 14, dt), HX = pk * .17; this.kick = damp(this.kick, 0, 15, dt); this.rl = damp(this.rl, s.reload ? 1 : 0, 9, dt); this.run = damp(this.run, v > 4.5 ? 1 : 0, 9, dt); this.age = (this.age || 0) + dt;
    const go = Math.min(1, this.sp / 1.2), A = (.16 + .062 * this.sp) * go, w = Math.PI * this.sp / (2 * Math.max(.16, A)); this.phase += Math.min(16, w) * dt; const ph = this.phase, sl = this.sl, c = this.c, run = this.run, br = Math.sin(this.age * 1.7) * .006;
    const hip = mix(mix(.9, .56, c), .34, sl) - Math.abs(Math.cos(ph)) * .035 * go * (1 - sl) + this.air * .03, lean = c * .3 + run * .3 + go * .06 - sl * .62, sway = Math.sin(ph) * .05 * go * (1 - sl), HZ = c * .07 + sl * .1;
    let wp = 0, wr = 0, wy = 0, wh = 0, drop = 0; const fx = this.fx; if (fx) { fx.t += dt; const e = Math.min(1, fx.t / .05) * Math.exp(-fx.t * 6.5); wp = fx.p * e; wr = fx.r * e; wy = fx.y * e; wh = fx.h * e; drop = fx.k * e * .13; if (fx.t > 1) this.fx = null; }
    const B = this.bones, H = this.hold, P = this.grip, side = H.side, free = this.empty || s.mount || s.surr, still = 1 - go, T0 = this.age;
    // at the ready with an enemy about, lowered when there is none; the hips and chest follow a turn a moment later than the eyes
    { const calm = s.alert === false && this.age - (this.shotAt ?? -9) > 2.5; this.al = damp(this.al ?? 1, calm ? 0 : 1, calm ? 3.2 : 14, dt); } const low = (1 - this.al) * (1 - run) * (1 - this.rl); { let d = s.yaw - (this.ly ?? s.yaw); d = Math.atan2(Math.sin(d), Math.cos(d)); this.ly = s.yaw; this.yr = damp(this.yr || 0, dt > 0 ? Math.max(-6, Math.min(6, d / dt)) : 0, 9, dt); } const lag = this.yr * -.05;
    const shift = Math.sin(T0 * .43) * .016 * still * (1 - c), nz = Math.sin(T0 * 1.13) * .6 + Math.sin(T0 * 2.17 + 1) * .4, nx = Math.sin(T0 * .87 + 2) * .6 + Math.sin(T0 * 1.91) * .4, over = Math.sin(ph) * .022 * go * (1 - sl);
    const Fr = this.fr = damp(this.fr || 0, s.fear || 0, 5, dt), co = this.co = damp(this.co || 0, s.cower && !free ? 1 : 0, 7, dt), lame = this.lm = damp(this.lm || 0, s.lame ? 1 : 0, 3, dt), limp = lame * Math.max(0, Math.sin(ph)) * go, shake = (Math.sin(T0 * 37) + Math.sin(T0 * 53 + 1)) * .5 * Math.max(0, Fr - .25); // trembling, crouching low, a leg that will not carry
    const blade = (side ? .10 : .52) * (1 - run); B[0].position.set(HX + shift + over, hip - drop - Fr * .035 * (1 - c) - limp * .055, HZ); B[0].rotation.set(-lean * .4, sway * 1.9 - blade * .45 + lag * 1.5, Math.sin(ph) * .045 * go + limp * .12 - pk * .16 + shift * 1.5);
    EU.set(-lean - wp - Fr * .13 - co * .22 - lame * .10 - this.al * (1 - run) * .05 + this.kick * .035, -sway * 2.4 - blade + wy + lag - this.kick * .05, -pk * .5 - wr - Math.sin(ph) * .03 * go); q1.setFromEuler(EU); const T = t(HX + shift + over, hip + .06 - drop - Fr * .035 * (1 - c) - limp * .055, HZ); B[1].position.copy(T); B[1].quaternion.copy(q1); const at = (x, y, z, o) => o.set(x, y, z).applyQuaternion(q1).add(T);
    // the head comes down and forward to the sight, the cheek against the stock
    const aim = free ? 0 : this.al * (1 - run) * (1 - this.rl * .8), ck = side ? .35 : 1; at(.012 * aim * ck, .53 + br - .030 * aim * ck, -.005 - .040 * aim * ck, B[2].position); B[2].rotation.order = 'YXZ'; B[2].rotation.set(s.pitch * .75 - .02 - aim * .10 * ck + wh - this.rl * .22 - low * .04 + this.kick * .02 - co * .30 + Fr * .06, wy * .4 + Math.sin(T0 * 2.3) * Math.sin(T0 * .71 + 2) * Fr * .5 * (1 - aim * .8) - aim * .05 * ck - low * nz * .22 - lag * .6, -pk * .22 - aim * .17 * ck);
    if (!free) {
      // the weapon: butt in the hollow of the shoulder, carried across the body while running, turned in to the left hand while reloading
      const g = this.gun, rl = this.rl, pit = s.pitch * (1 - run * .7) - run * .60 - low * .55 + rl * .07 + this.kick * .055 + nx * .006 * still + shake * .035 + co * .5, yw = run * .72 + low * .22 + lag * .5 + nz * .006 * still + shake * .028 + co * .35 + this.kick * .012;
      if (side) at(.006, .470 - run * .16 - low * .13 - rl * .05 - co * .16, 0, g.position); else at(.112 - run * .03, .452 - run * .17 - low * .060 - rl * .045 - co * .26 + Math.abs(Math.cos(ph)) * -.008 * go, -.072 - rl * .02, g.position);
      g.rotation.set(pit, yw, rl * -.42 - pk * .3 + run * .18 - low * .10); q2.setFromEuler(g.rotation); const reach = side ? .440 - rl * .13 - low * .08 - run * .06 : H.butt; g.position.add(t4.set(Math.sin(ph) * .014 * go, br * .5, -reach + this.kick * .040).applyQuaternion(q2));
      // both hands lie on it exactly as they do in first person. An arm is only so long: then the weapon comes closer
      const SR = at(.2, .405, .005, s1), SL = at(-.2, .405, .005, s2), MX = AL - .012, w1 = t5, w2 = t6;
      for (let n = 0; n < 2; n++) { w2.copy(P.L.p).applyQuaternion(q2).add(g.position); let d = w2.distanceTo(SL) - .055; if (d > MX - .035) g.position.addScaledVector(t3.subVectors(SL, w2).normalize(), d - MX + .035); w1.copy(P.R.p).applyQuaternion(q2).add(g.position); d = w1.distanceTo(SR); if (d > MX) g.position.addScaledVector(t3.subVectors(SR, w1).normalize(), d - MX); }
      w1.copy(P.R.p).applyQuaternion(q2).add(g.position); this.hR.position.copy(w1); this.hR.quaternion.multiplyQuaternions(q2, P.R.q); w2.copy(P.L.p).applyQuaternion(q2).add(g.position); this.hL.quaternion.multiplyQuaternions(q2, P.L.q);
      this.work(s, dt, g, w2, at); this.hL.position.copy(w2);
      SL.addScaledVector(t3.subVectors(w2, SL).normalize(), .055); q1.copy(B[1].quaternion); this.ik(4, 6, SR, w1, UA, FA, P1.set(side ? .75 : .62 + low * .2, -.95, side ? .1 : .30)); this.ik(3, 5, SL, w2, UA, FA, P1.set(side ? -.75 : -.62, -1, .12));
    } else {
      const u = s.mount ? 1 : 0, dn = s.free ? 1 : 0; for (const e of [-1, 1]) { const w = u ? at(e * .078, .305, -.40, t5) : dn ? at(e * .235, -.115, -.035 - e * Math.sin(ph) * .16 * go, t5) : at(e * .095, .600, .085, t5), h = e > 0 ? this.hR : this.hL; h.position.copy(w); h.geometry = u ? e > 0 ? this.geo.R : this.geo.L : e > 0 ? this.geo.Q : this.geo.O;
        if (u) h.quaternion.copy(e > 0 ? P.R.q : P.L.q); else { if (dn) { X.set(0, 0, e); Y.set(e, 0, 0); } else { X.set(.4, .9 * e, 0).normalize(); Y.set(0, 0, 1); } Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); h.quaternion.copy(q1).multiply(q2.setFromRotationMatrix(M)); }
        this.ik(e > 0 ? 4 : 3, e > 0 ? 6 : 5, at(e * .2, .405, .005, t7), w, UA, FA, P1.set(e * (dn ? .3 : 1), dn ? -.2 : -.35, dn ? 1 : .1)); }
    }
    const near = this.mesh.geometry === this.near; this.hR.visible = this.hL.visible = near; if (!near || free) this.mag.visible = false;
    // feet: down with the heel, flat, off over the toes; the ankle turns so that the sole stays on the ground
    const fw = -this.mz; for (const e of [-1, 1]) {
      const u = (((ph + (e > 0 ? Math.PI : 0)) / (Math.PI * 2)) % 1 + 1) % 1, st = u < .5 ? 1 - u * 4 : -1 + (u - .5) * 4 - Math.sin((u - .5) * 12.566) * .06, sw = u < .5 ? 0 : Math.sin((u - .5) * 6.283), wide = mix(.118, .070, run) + c * .03;
      let tp = u < .10 ? .30 * (1 - u / .10) : u < .32 ? 0 : u < .5 ? -.62 * ((u - .32) / .18) ** 1.4 : mix(-.62 - .35 * run, .30, sst(.5, .94, u)); tp *= go * fw * (1 - sl) * Math.min(1, this.sp / 2.2);
      const F = t5.set(e * wide + this.mx * st * A, sw * (.055 + .13 * run) * go + .012, this.mz * st * A + still * (e * (side ? .07 : .12) + c * e * .16) + .02); if (sl > .01) { F.lerp(t6.set(e * .13, e > 0 ? .1 : .03, e > 0 ? -.62 : -.36), sl); tp = mix(tp, .5, sl); } if (this.air > .01) { F.lerp(t6.set(e * .13, .16 + (e > 0 ? .1 : 0), e * -.12), this.air * (1 - sl)); tp = mix(tp, -.45, this.air); }
      const kn = c * still * (e > 0 ? 1 : 0); if (kn > .01) tp -= kn * .55; const pz = tp < 0 ? -.105 : .055, cs = Math.cos(tp), sn = Math.sin(tp), out = -e * (.10 + .10 * still) * (1 - run); // turns over the ball of the foot or over the heel
      const ay = AK * cs + pz * sn, az = AK * sn - pz * cs + pz; t6.set(-Math.sin(out) * -az, F.y + ay, F.z + az * Math.cos(out)); t6.x = F.x + Math.sin(out) * az;
      const J = t7.set(e * .098, -.05, 0).applyQuaternion(B[0].quaternion).add(B[0].position); this.ik(e > 0 ? 8 : 7, e > 0 ? 10 : 9, J, t6, TH, SA, P1.set(e * .16 + this.mx * .15, 0, -1), BACK);
      const f = B[e > 0 ? 12 : 11], sh = B[e > 0 ? 10 : 9]; f.position.set(0, -SA, 0).applyQuaternion(sh.quaternion).add(sh.position); f.quaternion.setFromEuler(E2.set(tp, out, 0));
    }
  }
  // what the left hand does away from its grip: a fresh magazine out of the vest and into the weapon, shells one by one, or something from the pouch
  work(s, dt, g, w, at) {
    const P = this.grip, H = this.hold, D = WEAPONS[this.gid]?.reload || 2.5; let geo = this.geo.L; if (s.reload && !s.use) this.rt = this.rt < 0 ? 0 : Math.min(1, this.rt + dt / D); else this.rt = -1; const r = this.rt, on = this.uw = damp(this.uw || 0, s.use ? 1 : 0, 10, dt); let away = false;
    if (r >= 0 && P.M) {
      const q = q3, M0 = (o, y, x = 0) => o.set(x, y, 0).add(P.M.p).applyQuaternion(q2).add(g.position), pouch = o => at(-.105, .165, -.255, o), up = P.B ? P.B : P.L, K = H.pump ? null : [[0, 0], [.10, 1], [.15, 1], [.21, 2], [.33, 3], [.40, 3], [.52, 2], [.58, 1], [.62, 1], [.73, 4], [.83, 4], [1, 0]];
      const pos = (k, o) => k === 0 ? o.copy(P.L.p).applyQuaternion(q2).add(g.position) : k === 1 ? M0(o, 0) : k === 2 ? M0(o, -.115, -.03) : k === 3 ? pouch(o) : o.copy(up.p).applyQuaternion(q2).add(g.position), rot = (k, o) => k === 3 ? o.multiplyQuaternions(this.bones[1].quaternion, POUCH) : o.multiplyQuaternions(q2, k === 0 ? P.L.q : k === 4 ? up.q : P.M.q);
      let a, b, u; if (K) { let i = 0; while (i < K.length - 2 && r > K[i + 1][0]) i++; a = K[i][1]; b = K[i + 1][1]; u = sst(K[i][0], K[i + 1][0], r); } else { const x = r * 4.6, f = x % 1; if (x > 4) { a = 1; b = 0; u = sst(4, 4.5, x); } else { a = f < .45 ? 3 : 1; b = f < .45 ? 1 : f < .6 ? 1 : 3; u = f < .45 ? sst(0, .45, f) : f < .6 ? 1 : sst(.6, 1, f); if (x < .3) { a = 0; b = 3; u = sst(0, .3, x); } } }
      pos(a, t7); pos(b, s3); if (a === 4 && b === 4) { t7.addScaledVector(t3.set(0, 0, 1).applyQuaternion(q2), Math.sin(sst(K[8][0], K[9][0], r) * Math.PI) * .05); s3.copy(t7); } w.lerpVectors(t7, s3, u); if (a !== b) { const k = Math.sin(u * Math.PI); w.x -= k * .035; w.z -= k * .02; } rot(a, q); rot(b, q4); this.hL.quaternion.slerpQuaternions(q, q4, u); geo = r > .06 && r < .66 ? this.geo.M : this.geo.L; away = !!K && r > .13 && r < .585;
      if (away) { // the magazine sits in the hand the way it was taken out
        const m = this.mag, G = worldMag(this.gid, this.skin); if (this.gun.geometry !== G) this.gun.geometry = G; m.geometry = G.userData.mag; m.visible = r < .30 || r > .37; q.copy(P.M.q).invert(); m.quaternion.multiplyQuaternions(this.hL.quaternion, q); m.position.copy(P.M.p).negate().applyQuaternion(m.quaternion).add(w);
      }
    }
    if (on > .01) { at(-.06 + Math.sin(this.age * 7) * .012, .20 + Math.sin(this.age * 5) * .02, -.27, t7); w.lerp(t7, on); this.hL.quaternion.slerp(q4.multiplyQuaternions(this.bones[1].quaternion, POUCH), on); }
    if (!away) { this.mag.visible = false; if (this.gun.geometry !== this.full) this.gun.geometry = this.full; } this.hL.geometry = geo;
  }
  // a wound that does not kill: the body gives way for a moment where it was hit
  flinch(part, side, back) { const f = this.fx ||= { p: 0, r: 0, y: 0, k: 0, h: 0, a: 0 }, d = back ? -1 : 1; f.t = 0; if (part === 'head') { f.h = .55 * d; f.p = -.12 * d; } else if (part === 'leg') { f.k = 1; f.ks = side; f.r = side * .16; f.p = .16; } else if (part === 'arm') { f.y = -side * .42; f.r = side * .10; f.a = 1; } else if (part === 'belly') { f.p = .42; f.k = .35; f.ks = side; } else { f.p = -.24 * d; f.y = -side * .24; } }
  // killed: from here on the body is a falling thing with weight, see fall.js
  break(o) {
    this.hide(false); this.pk = 0; const r = this.root; r.updateMatrixWorld(true); const m = r.matrixWorld, B = this.bones, at = (x, y, z, i) => { const v = V(x, y, z); if (i !== undefined) v.applyQuaternion(B[i].quaternion).add(B[i].position); v.applyMatrix4(m); return [v.x, v.y, v.z]; };
    const P = [at(0, 0, 0, 0), at(0, .405, 0, 1), at(0, .125, -.01, 2), at(-.2, .405, .005, 1), at(.2, .405, .005, 1), at(0, 0, 0, 5), at(0, 0, 0, 6), at(0, -FA - .02, 0, 5), at(0, -FA - .02, 0, 6), at(0, 0, 0, 7), at(0, 0, 0, 8), at(0, 0, 0, 9), at(0, 0, 0, 10), at(0, -SH + .03, 0, 9), at(0, -SH + .03, 0, 10)];
    const base = TRAINED[o.part] || TRAINED.chest, q = {}; for (const k in base) q[k] = base[k] * (.9 + Math.random() * .2); q.spin += (Math.random() - .5) * 1.2; q.side += (Math.random() - .5) * .4; const w = o.world, F = new Fall(P, [o.v.x, o.v.y, o.v.z], r.rotation.y, [o.dir.x, o.dir.z], o.side || 1, q, w && ((f, i, rad) => { const p = f.p, j = i * 3; if ((f.k + i) % 3 === 0) f.fl[i] = w.floor(p[j], p[j + 2], p[j + 1] + .12, .04); if (!w.free(p[j], p[j + 2], p[j + 1] - rad * .4, p[j + 1] + rad * .4, rad * .8)) { if (w.free(f.o[j], p[j + 2], p[j + 1] - rad * .4, p[j + 1] + rad * .4, rad * .8)) p[j] = f.o[j]; else if (w.free(p[j], f.o[j + 2], p[j + 1] - rad * .4, p[j + 1] + rad * .4, rad * .8)) p[j + 2] = f.o[j + 2]; else { p[j] = f.o[j]; p[j + 2] = f.o[j + 2]; } } }));
    if (w) for (let i = 0; i < 15; i++) F.fl[i] = w.floor(P[i][0], P[i][2], P[i][1] + .12, .04); if (o.blast) for (let i = 0; i < 15; i++) { F.v[i * 3] += o.dir.x * o.blast; F.v[i * 3 + 2] += o.dir.z * o.blast; F.v[i * 3 + 1] += o.blast * .7; }
    // the weapon slips out of the hands
    const g = this.gun; g.updateMatrixWorld(true); const gp = V(), gq = new THREE.Quaternion(), gs = V(); g.matrixWorld.decompose(gp, gq, gs); this.dead = { t: 0, acc: 0, F, gp, gq, gv: V(o.v.x + (Math.random() - .5) * 1.4 + o.dir.x * .5, -.2 + Math.random() * .7, o.v.z + (Math.random() - .5) * 1.4 + o.dir.z * .5), gw: V((Math.random() - .5) * 5, (Math.random() - .5) * 5, (Math.random() - .5) * 7), w, on: false, o: r.position.clone() };
    this.gun.geometry = this.full; this.mag.visible = false; if (!this.empty) { this.hL.geometry = this.geo.O; } r.rotation.set(0, 0, 0); this.lay(); if (this.spot) this.spot.visible = false; g.quaternion.copy(gq); g.position.copy(gp).sub(r.position).divideScalar(SIZE.scale);
  }
  limb(i, a, b, x, z) { const B = this.bones[i]; Y.subVectors(a, b).normalize(); X.copy(x).addScaledVector(Y, -x.dot(Y)); if (X.lengthSq() < .08) { Z.copy(z).addScaledVector(Y, -z.dot(Y)).normalize(); X.crossVectors(Y, Z); } X.normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); B.quaternion.setFromRotationMatrix(M); B.position.copy(a); }
  // puts the model on the fifteen points
  lay() {
    const d = this.dead, p = d.F.p, r = this.root, S = SIZE.scale; r.position.set(p[0], d.F.fl[0], p[2]); const L = PT, at = i => L[i].set(p[i * 3] - r.position.x, p[i * 3 + 1] - r.position.y, p[i * 3 + 2] - r.position.z).divideScalar(S); for (let i = 0; i < 15; i++) at(i); const B = this.bones;
    Y.subVectors(L[1], L[0]).normalize(); X.subVectors(L[10], L[9]); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); B[0].quaternion.setFromRotationMatrix(M); B[0].position.copy(L[0]); HR.copy(X); HZ_.copy(Z);
    X.subVectors(L[4], L[3]); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); B[1].quaternion.setFromRotationMatrix(M); B[1].position.copy(L[0]).addScaledVector(Y, .06); SR.copy(X); SZ.copy(Z); const neck = t4.copy(L[1]).addScaledVector(Y, .125);
    B[2].position.copy(neck); t1.subVectors(L[2], neck).normalize().lerp(Y, .35).normalize(); X.copy(SR).addScaledVector(t1, -SR.dot(t1)).normalize(); Z.crossVectors(X, t1); M.makeBasis(X, t1, Z); B[2].quaternion.setFromRotationMatrix(M);
    this.limb(3, L[3], L[5], SR, SZ); this.limb(4, L[4], L[6], SR, SZ); this.limb(5, L[5], L[7], SR, SZ); this.limb(6, L[6], L[8], SR, SZ); this.limb(7, L[9], L[11], HR, HZ_); this.limb(8, L[10], L[12], HR, HZ_); this.limb(9, L[11], L[13], HR, HZ_); this.limb(10, L[12], L[14], HR, HZ_);
    // hands and feet hang loose on their joints
    for (const [h, i] of [[this.hL, 5], [this.hR, 6]]) { h.quaternion.copy(B[i].quaternion).multiply(DOWN); h.position.set(0, -FA, 0).applyQuaternion(B[i].quaternion).add(B[i].position); h.visible = this.mesh.geometry === this.near && this.mesh.visible; } for (const [i, k] of [[11, 9], [12, 10]]) { B[i].position.set(0, -SA, 0).applyQuaternion(B[k].quaternion).add(B[k].position); B[i].quaternion.copy(B[k].quaternion).multiply(TOES); }
  }
  tickBreak(dt) {
    const d = this.dead, F = d.F, g = this.gun; d.t += dt; if (F.quiet < .25 && d.t < 4) { d.acc = Math.min(.05, d.acc + dt); let n = 0; while (d.acc > 0 && n++ < 5) { F.step(1 / 90); d.acc -= 1 / 90; } this.lay(); }
    if (!d.on) { d.gv.y -= 9.81 * dt; d.gp.addScaledVector(d.gv, dt); t8.set(d.gw.x * dt * .5, d.gw.y * dt * .5, d.gw.z * dt * .5, 1).normalize(); d.gq.premultiply(t8); const f = (d.w ? d.w.floor(d.gp.x, d.gp.z, d.gp.y + .1, .05) : 0) + .035; if (d.gp.y < f) { d.gp.y = f; d.on = true; const y = Math.random() * 6.28; d.gt = new THREE.Quaternion().setFromEuler(EU.set(0, y, Math.PI / 2 * (Math.random() < .5 ? -1 : 1))); } } else if (d.gt) { d.gq.slerp(d.gt, 1 - Math.exp(-dt * 16)); if (d.t > 3) d.gt = null; }
    g.quaternion.copy(d.gq); g.position.copy(d.gp).sub(this.root.position).divideScalar(SIZE.scale); return d.t < 14;
  }
  heal() { this.dead = null; this.fx = null; this.root.rotation.set(0, 0, 0); this.reset(); this.gun.scale.setScalar(1); this.hide(false); if (this.spot) this.spot.visible = !this.live; }
}
const s1 = V(), s2 = V(), s3 = V(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), q4 = new THREE.Quaternion(), E2 = new THREE.Euler(0, 0, 0, 'YXZ'), DOWN = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), TOES = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -.35), POUCH = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.35).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), .45));
const PT = Array.from({ length: 15 }, () => V()), HR = V(), HZ_ = V(), SR = V(), SZ = V(), BACK = V(0, 0, 1), P1 = V(), t5 = V(), t6 = V(), t7 = V(), t8 = new THREE.Quaternion(), t0 = V(), t = (x, y, z) => t0.set(x, y, z);

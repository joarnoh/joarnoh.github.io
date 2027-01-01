// Vehicle materials: turns a raw car GLB (named material slots) into a physically based, paintable car.
import { sunlit } from './relief.js';
import { wetShell } from './rain.js';
import { lampShell } from './lamp.js';
import * as T from 'three';

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (!o.linear) t.colorSpace = T.SRGBColorSpace; if (o.rep) t.repeat.set(...o.rep); return t; };

let shared;
function sharedTextures() {
  if (shared) return shared;
  // metallic flake normal map
  const flake = tex(canvas(256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (Math.random() - .5) * 60; d.data[i + 1] = 128 + (Math.random() - .5) * 60; d.data[i + 2] = 245; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }), { linear: true });
  const carbon = tex(canvas(64, 64, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = ((x + y) % 4) < 2; const l = g.createLinearGradient(x * 8, y * 8, x * 8 + (a ? 8 : 0), y * 8 + (a ? 0 : 8)); l.addColorStop(0, a ? '#17191b' : '#0b0c0d'); l.addColorStop(.5, a ? '#33373a' : '#191b1d'); l.addColorStop(1, a ? '#17191b' : '#0b0c0d'); g.fillStyle = l; g.fillRect(x * 8, y * 8, 8, 8); } }), { rep: [26, 26] });
  const hex = canvas(128, 74, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) { g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3 , r = h * .577; g.lineTo(cx + r * Math.cos(a) * 1.0, cy + r * Math.sin(a)); } g.stroke(); } });
  const grille = tex(canvas(128, 74, (g) => { g.drawImage(hex, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#26282a'; g.fillRect(0, 0, 128, 74); }), { rep: [22, 38] });
  const grilleN = tex(hex, { linear: true, rep: [22, 38] });
  const tread = tex(canvas(256, 256, (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#1a1a1a'; g.lineWidth = 9; for (let k = -1; k < 3; k++) { const o = k * 128; g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 70, 60); g.moveTo(o + 20, 80); g.lineTo(o + 95, 112); g.moveTo(o + 20, 176); g.lineTo(o + 95, 144); g.moveTo(o, 256); g.lineTo(o + 70, 196); g.stroke(); } }), { linear: true });
  const disc = tex(canvas(256, 256, (g) => { g.fillStyle = '#b9bbbd'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let r = 20; r < 128; r += 1.2) { g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,40,40'},.13)`; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = '#1b1b1b'; for (let i = 0; i < 24; i++) for (let k = 0; k < 4; k++) { const a = i * Math.PI / 12 + k * .07, r = 74 + k * 13; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 2.6, 0, 7); g.fill(); } }));
  disc.repeat.set(2.4, 2.4); disc.offset.set(.5, .5);
  // tyre sidewall: raised lettering and fine ribs (v runs from rim to tread)
  const sideC = (bump) => canvas(1024, 128, (g, w, h) => { g.fillStyle = bump ? '#666' : '#1b1b1c'; g.fillRect(0, 0, w, h); for (const [y, t] of [[52, 2], [57, 1], [108, 2], [113, 2], [118, 2]]) { g.fillStyle = bump ? '#aaa' : '#232324'; g.fillRect(0, y, w, t); } g.font = '700 38px "Saira Extra Condensed","Arial Narrow",Arial,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.letterSpacing = '7px'; g.fillStyle = bump ? '#fff' : '#77797a'; g.fillText('NORDGRIP', w * .28, 84); g.font = '600 24px "Saira Extra Condensed","Arial Narrow",Arial,sans-serif'; g.fillStyle = bump ? '#ddd' : '#3a3b3c'; g.fillText('TRACK  R  ZR 20', w * .76, 84); });
  const side = tex(sideC(false)), sideB = tex(sideC(true), { linear: true }); side.flipY = sideB.flipY = true;
  return shared = { side, sideB, flake, carbon, grille, grilleN, tread, disc };
}

const textTex = (txt, o) => tex(canvas(o.w || 512, o.h || 64, (g, w, h) => {
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h);
  g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${o.weight || 700} ${o.size || 46}px ${o.font || '"Saira Extra Condensed","Arial Narrow",Arial,sans-serif'}`; if (o.ls) g.letterSpacing = o.ls; g.fillText(txt, w / 2, h / 2 + 2);
  if (o.frame) { g.strokeStyle = o.frame; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); }
}));

// Real glass: the pane tints what is behind it and the reflection is added on top, so highlights stay bright while the cabin stays visible.
const pane = m => { m.onBeforeCompile = s => { sunlit(s); wetShell(s, true); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 oL=clamp(outgoingLight,vec3(0.),vec3(40.)); float rA=clamp(max(oL.r,max(oL.g,oL.b)),0.,1.); float gA=1.-(1.-diffuseColor.a)*(1.-rA*.8); gl_FragColor=vec4(oL/max(gA,.02),gA);`); }; m.customProgramCacheKey = () => 'pane'; return m; };

/** what you see through the windows, in the colours of that car's own cockpit: dashboard and doors, seats, metal, lining */
function cabinMaterials(c = {}, M) {
  const lin = (a, k, d) => new T.Color().setRGB(...(a || d).map(x => Math.max(x * k, .010))); const m = { cabA: M({ color: lin(c.up, .72, [.04, .04, .042]), roughness: .62 }), cabB: M({ color: lin(c.low, 1.05, [.05, .045, .042]), roughness: .55 }), cabC: M({ color: lin(null, 1, [.16, .165, .17]), metalness: .6, roughness: .42 }), cabD: M({ color: lin(null, 1, [.014, .014, .015]), roughness: .95 }) };
  for (const k in m) { m[k].envMapIntensity = k === 'cabD' ? .25 : .42; if (k !== 'cabD') m[k].side = T.DoubleSide; } return m;
}

/** Material library for one car. o: {color, name, plate, metal, rimColor, caliper, tail:'red'} */
export function carMaterials(o = {}) {
  const S = sharedTextures(), P = p => new T.MeshPhysicalMaterial(p), M = p => new T.MeshStandardMaterial(p);
  const m = {
    paint: P({ color: o.color ?? 0x4d5a45, metalness: o.metal ?? .72, roughness: o.rough ?? .24, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 }),
    blackgloss: P({ color: 0x070809, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }),
    trimgloss: P({ color: 0x0c0d0e, roughness: .3, clearcoat: .8, clearcoatRoughness: .1 }),
    trim: M({ color: 0x0e0f10, roughness: .5, metalness: .1, envMapIntensity: .6 }), vent: M({ color: 0x050506, roughness: .8, envMapIntensity: .25 }), cage: P({ color: 0x54585c, roughness: .42, metalness: .5, clearcoat: .5, clearcoatRoughness: .2 }), black: M({ color: 0x050506, roughness: .5 }), gap: M({ color: 0x030303, roughness: .9 }), liner: M({ color: 0x18191b, roughness: .95 }),
    glass: pane(P({ color: 0x030405, roughness: .02, metalness: 0, transparent: true, opacity: .34, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: 1.5, depthWrite: false })),
    glasss: pane(P({ color: 0x030405, roughness: .02, transparent: true, opacity: .48, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: 1.5, depthWrite: false })),
    lampglass: pane(P({ color: 0x05070a, roughness: .02, transparent: true, opacity: .12, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: 1.3, depthWrite: false })),
    grille: M({ map: S.grille, roughness: .45, metalness: .3, bumpMap: S.grilleN, bumpScale: 3 }),
    carbon: P({ map: S.carbon, color: 0xb0b2b4, roughness: .5, metalness: .1, clearcoat: .5, clearcoatRoughness: .22, specularIntensity: .6, envMapIntensity: .5 }),
    chrome: M({ color: 0xd4d6d7, metalness: 1, roughness: .10 }), alu: M({ color: 0x9da1a4, metalness: 1, roughness: .34 }),
    headbowl: M({ color: 0x0b0c0e, metalness: .5, roughness: .42 }), lens: P({ color: 0xc9d6de, roughness: .05, metalness: .1, clearcoat: 1, emissive: 0xeaf4ff, emissiveIntensity: .25 }),
    drl: M({ color: 0xffffff, emissive: 0xf2f8ff, emissiveIntensity: 2.2 }), taillens: P({ color: 0x5a0508, metalness: .35, roughness: .16, clearcoat: 1, clearcoatRoughness: .015, emissive: 0x3a0004, emissiveIntensity: .5, envMapIntensity: 1.3 }), tailglass: pane(P({ color: 0x1a0204, roughness: .02, transparent: true, opacity: .30, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: 1.5, depthWrite: false })),
    tail: P({ color: 0x6a070a, metalness: .3, roughness: .16, clearcoat: 1, clearcoatRoughness: .015, emissive: 0xff0a0c, emissiveIntensity: 2.3, envMapIntensity: 1.2 }), reverse: M({ color: 0xdddddd, roughness: .2, emissive: 0xffffff, emissiveIntensity: 0 }), indicator: P({ color: 0xd8620c, metalness: .3, roughness: .16, clearcoat: 1, clearcoatRoughness: .015, emissive: 0xff7a00, emissiveIntensity: .15 }),
    mirror: M({ color: 0xcfd6da, metalness: 1, roughness: .02 }), leather: M({ color: o.leather ?? 0x1d1c1c, roughness: .55 }), dash: M({ color: 0x151617, roughness: .75 }),
    screen: M({ color: 0x050607, roughness: .15, emissive: 0xffffff, emissiveIntensity: .7 }), gauge: M({ color: 0x030303, roughness: .3, emissive: 0xffffff, emissiveIntensity: .9 }),
    tyre: M({ color: 0x1a1a1b, roughness: .92, bumpMap: S.tread, bumpScale: 2.5 }), rim: P({ color: o.rimColor ?? 0x17181a, metalness: o.rimMatte ? .55 : .85, roughness: o.rimMatte ? .50 : .3, clearcoat: o.rimMatte ? .18 : .7, clearcoatRoughness: o.rimMatte ? .35 : .1 }), sidewall: M({ map: S.side, bumpMap: S.sideB, bumpScale: 1.5, roughness: .78 }), disc: M({ map: S.disc, metalness: .9, roughness: .35 }), caliper: P({ color: o.caliper ?? 0xc3b21b, roughness: .35, clearcoat: .8 }),
    rimlip: M({ color: 0xc9ccce, metalness: 1, roughness: .24 }),
    ...cabinMaterials(o.cab, M),
    stripe: P({ color: 0xe8e6df, roughness: .32, clearcoat: 1, clearcoatRoughness: .04 }), glasssolid: P({ color: 0x050607, roughness: .04, clearcoat: 1 }),
    reflect: P({ color: 0x9a0a10, metalness: .3, roughness: .16, clearcoat: 1, clearcoatRoughness: .02, emissive: 0x30000a, emissiveIntensity: .6 }), roofcarbon: P({ map: S.carbon, roughness: .42, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .75 }),
    accent: P({ color: o.accent ?? 0xb3121c, roughness: .35, clearcoat: .8 })
  };
  m.paint.normalMap = S.flake; m.paint.normalScale = new T.Vector2(.05, .05); m.paint.customProgramCacheKey = () => 'paint';
  // object-space flakes (no uv on body panels)
  m.paint.onBeforeCompile = s => { sunlit(s); wetShell(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position; vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj,vON;').replace('#include <normal_fragment_maps>', `vec3 fw=pow(abs(vON)+.001,vec3(4.)); fw/=fw.x+fw.y+fw.z; vec3 fk=(texture2D(normalMap,vObj.zy*9.).xyz*fw.x+texture2D(normalMap,vObj.xz*9.).xyz*fw.y+texture2D(normalMap,vObj.xy*9.).xyz*fw.z-.5)*1.4; float fd=1.-smoothstep(3.,9.,length(vViewPosition)); normal=normalize(normal+fk*vec3(1.,1.,0.)*.09*fd);`);
  };
  for (const k of ['blackgloss', 'trimgloss', 'roofcarbon', 'stripe', 'glasssolid', 'carbon']) { m[k].onBeforeCompile = s => { sunlit(s); wetShell(s); }; m[k].customProgramCacheKey = () => 'wet'; }
  const lampM = { value: new T.Matrix4() }; for (const k of ['tail', 'taillens', 'reflect', 'indicator']) { m[k].userData.lampM = lampM; m[k].onBeforeCompile = s => { sunlit(s); wetShell(s); lampShell(s, o.lamp, k === 'tail', lampM); }; m[k].customProgramCacheKey = () => 'lamp'; }
  m.glassr = m.glasss; m.blackgloss2 = m.blackgloss3 = m.blackgloss4 = m.blackgloss; m.plate_r = m.trim;
  m.badge_r = M({ map: textTex((o.name || 'VANTOR').toUpperCase(), { size: 50, ls: '14px', weight: 700 }), transparent: true, metalness: .9, roughness: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.badge_f = M({ map: tex(canvas(128, 128, g => { g.translate(64, 64); g.fillStyle = '#e8eaec'; g.beginPath(); g.moveTo(-46, -30); g.lineTo(-18, -30); g.lineTo(0, 14); g.lineTo(18, -30); g.lineTo(46, -30); g.lineTo(10, 44); g.lineTo(-10, 44); g.fill(); })), transparent: true, metalness: 1, roughness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.plate_t = M({ map: textTex(o.plate || 'NV·204·K', { bg: (o.plateC || ['#0d0e0f'])[0], fg: o.plateC?.[1] || '#e6e7e4', h: 120, size: 92, weight: 600, ls: '6px', frame: o.plateC?.[2] || '#3a3c3e' }), roughness: .5 });
  for (const k of ['trim', 'vent', 'grille', 'headbowl', 'black']) m[k].side = T.DoubleSide; // closes the cabin and wheel wells when seen from inside
  for (const k in m) m[k].name = k;
  return m;
}

/** Split a loaded GLB into body + 4 wheels + steering wheel, with materials assigned. */
const NOSH = new Set(['rim', 'rimlip', 'trimgloss', 'trim', 'liner', 'gap', 'plate_r', 'leather', 'dash', 'alu', 'gauge', 'screen', 'lens', 'drl', 'headbowl', 'vent', 'grille', 'disc', 'caliper', 'sidewall', 'badge_r', 'badge_f', 'plate_t', 'mirror', 'tail', 'taillens', 'chrome', 'accent', 'cage', 'black', 'reflect']); // small or hidden parts add nothing to the shadow
export function dressCar(gltf, o = {}) {
  const src = gltf.scene, X0 = gltf.scene.userData.axF !== undefined ? gltf.scene.userData : gltf.parser.json.scenes[0].extras, low = o.low || 0, X = low ? { ...X0, eye: [X0.eye[0], X0.eye[1] - low, X0.eye[2]], steer: [X0.steer[0], X0.steer[1] - low, X0.steer[2]] } : X0, mats = o.mats || carMaterials(o), root = new T.Group(), part = {};
  src.traverse(n => { if (n.isMesh) { const k = n.parent && n.parent !== src && n.parent.name ? n.parent.name : n.name; const node = ['wheel', 'caliper', 'steer', 'body'].find(q => n.name.startsWith(q) || (n.parent && n.parent.name.startsWith(q))) || k; (part[node] ||= []).push(n); } });
  const grp = (list, sh = true) => { const g = new T.Group(); for (const n of list || []) { const mm = mats[n.material.name] || mats.trim; const me = new T.Mesh(n.geometry, mm); me.position.copy(n.position); me.quaternion.copy(n.quaternion); me.scale.copy(n.scale); if (n.parent && n.parent !== src && !n.parent.isScene) { me.applyMatrix4(n.parent.matrix); } me.castShadow = sh && !mm.transparent && !NOSH.has(mm.name); me.receiveShadow = !mm.transparent; if (mm.transparent) me.renderOrder = 2; me.name = mm.name; g.add(me); } return g; };
  const body = grp(part.body); { const l = body.children.find(q => q.material.userData.lampM); if (l) { l.updateMatrix(); mats.tail.userData.lampM.value.copy(l.matrix); } } body.position.y = -low; root.add(body); if (part.cabin) { const c = grp(part.cabin, false); c.name = 'cabin'; body.add(c); }
  const wheels = [], hubs = [];
  for (let i = 0; i < 4; i++) { // FL FR RL RR ; +X is left when facing +Z
    const f = i < 2, l = i % 2 === 0, hub = new T.Group(), spin = grp(part.wheel), cal = grp(part.caliper);
    const Z = f ? null : X.rear; hub.position.set((l ? 1 : -1) * (Z ? Z.track : X.track), Z ? Z.rw : X.rw, f ? X.axF : X.axR); if (Z) hub.scale.set(Z.w, Z.rw / X.rw, Z.rw / X.rw); /* wider or taller rear wheels */
    const o1 = new T.Group(); o1.add(spin); o1.rotation.y = l ? 0 : Math.PI; const o2 = new T.Group(); o2.add(cal); o2.rotation.y = l ? 0 : Math.PI; cal.rotation.x = (f ? Math.PI * .02 : Math.PI) * (1); 
    hub.add(o1, o2); root.add(hub); hubs.push(hub); wheels.push({ spin, dir: l ? 1 : -1 });
  }
  const steer = new T.Group(), sw = grp(part.steer, false); steer.add(sw); const sp = X.steer; steer.position.set(sp[2], sp[1], sp[0]); steer.rotation.x = .38; root.add(steer);
  return { root, body, hubs, wheels, steer: sw, mats, info: X };
}

/** Neutral studio environment used in the garage and for previews. */
export function studioEnv(r) {
  // high-contrast photo studio: near-black room, big soft boxes with a gentle falloff, thin strips that draw the body lines
  const s = new T.Scene(), box = (w, h, c, i, p, soft = .18) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(c).multiplyScalar(i) }, s: { value: new T.Vector2(soft, Math.min(.45, soft * Math.max(1, w / h))) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform vec2 s;void main(){vec2 e=min(u,1.-u);float a=smoothstep(0.,s.x,e.x)*smoothstep(0.,s.y,e.y);gl_FragColor=vec4(c,a);}' })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); return m; };
  const dome = new T.Mesh(new T.SphereGeometry(40, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(vec3(.13,.14,.15),vec3(.20,.22,.25),smoothstep(-.02,.7,h));c=mix(vec3(.035,.035,.036),c,smoothstep(-.10,.05,h));gl_FragColor=vec4(c,1.);}' })); s.add(dome);
  box(16, 9, 0xffffff, 1.7, [0, 17, 1], .4); box(5, 13, 0xf4f8ff, 4.2, [-19, 7, 5]); box(5, 13, 0xfff1df, 3.6, [19, 7, -5]); box(30, 1.1, 0xffffff, 9, [-4, 8.5, 15], .06); box(30, 1.1, 0xffffff, 9, [4, 8.5, -15], .06); box(1.1, 26, 0xffffff, 7, [11, 14, 0], .06); box(9, 4, 0xffffff, 2.2, [10, 4, 17]); box(9, 4, 0xffffff, 2.2, [-10, 4, -17]);
  const pm = new T.PMREMGenerator(r), t = pm.fromScene(s, .006).texture; pm.dispose(); return t;
}

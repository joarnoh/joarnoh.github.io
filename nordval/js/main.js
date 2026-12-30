// Game state, main loop and all screen logic.
import { SUN } from './relief.js';
import * as T from 'three';
import { loadTextures, loadCar } from './assets.js';
import { World, PLACES, groundAt } from './world.js';
import { WEATHER } from './sky.js';
import { QUALITY } from './quality.js';
import { VEHICLES, stats } from './vehicles.js';
import { Vehicle, uTraffic } from './vehicle.js';
import { CarPhysics, DT } from './physics.js';
import { CameraRig, CAMS, CAM_LABEL } from './camera.js';
import { Input, DEFAULT_KEYS, KEY_LABEL } from './input.js';
import { FX } from './fx.js';
import { Traffic } from './traffic.js';
import { Crash } from './crash.js';
import { Audio } from './audio.js';
import { Garage } from './garage.js';
import { Nav } from './nav.js';
import { Post } from './post.js';
import { damp, clamp, smooth, lerp } from './util.js';

const $ = id => document.getElementById(id), KEY = 'nordval-1';
const mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const S = Object.assign({ q: mobile ? (/iPhone|iPad/.test(navigator.userAgent) || (navigator.hardwareConcurrency || 4) >= 6 ? 'medium' : 'low') : 'high', adapt: 1, weather: 'mist', vol: 80, mus: 30, cam: 100, assist: 1, touch: 'auto', mb: 0, keys: null, car: 'vantor', colors: {}, camMode: 0, side: 1 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
{ const f = new URLSearchParams(location.search); if (f.has('q') && QUALITY[f.get('q')]) S.q = f.get('q'); } if (!new URLSearchParams(location.search).has('q') && !S.qUser) S.q = mobile ? 'medium' : 'high'; /* an automatic downgrade is never remembered */ if (!QUALITY[S.q]) S.q = 'medium'; if (!WEATHER[S.weather]) S.weather = 'mist';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };

const G = { state: 'load', from: 'menu', time: 0, scale: 1 };
const showErr = m => { $('err').textContent = m; $('err').classList.add('on'); };
let renderer, scene, cam, world, post, rig, phys, veh, fx, traffic, garage, nav, head; const audio = new Audio(), input = new Input(S.keys);
const spec = () => VEHICLES.find(v => v.id === S.car) || VEHICLES[0], colorOf = v => v.colors[S.colors[v.id] ?? 0] ?? v.colors[0];

async function boot() {
  try { renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: !QUALITY[S.q].post, powerPreference: 'high-performance', stencil: false }); } catch { return showErr('This browser could not start 3D graphics (WebGL 2). Try another browser or turn on hardware acceleration.'); }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.info.autoReset = false; $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); showErr('The graphics driver stopped. Reload the page to continue.'); });
  const bar = (v, t) => { $('loadBar').style.width = (v * 100).toFixed(0) + '%'; if (t) $('loadTxt').textContent = t; }; scene = new T.Scene(); cam = new T.PerspectiveCamera(58, 1, .25, 9000);
  const q = QUALITY[S.q]; const fonts = Promise.race([Promise.all(['italic 800 40px "Saira Extra Condensed"', '700 40px "Saira Extra Condensed"', '600 20px "Saira Semi Condensed"', '300 40px Jost', '400 20px Jost'].map(f => document.fonts.load(f))).catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
  const carP = loadCar(S.car); const tex = await loadTextures(v => bar(v * .25, 'Loading textures'), Math.min(q.aniso, renderer.capabilities.getMaxAnisotropy())); await fonts; world = new World(renderer, scene, tex); await world.build(q, v => bar(.25 + v * .55, v < .6 ? 'Shaping the mountains' : v < .93 ? 'Building roads' : 'Planting the forest'));
  world.sky.set(S.weather); world.shade(); post = new Post(renderer); post.config(q); rig = new CameraRig(cam); rig.mode = S.camMode % 4; rig.sens = S.cam / 100; fx = new FX(scene, tex, q); traffic = new Traffic(world, scene, q.traffic); nav = new Nav(world); bar(.84, 'Preparing the cars'); const cg = await carP; await traffic.init(); bar(.94, 'Preparing the cars');
  head = new T.SpotLight(0xfff2dd, 0, 170, .50, .85, 1.3); scene.add(head, head.target); phys = new CarPhysics(world, spec(), { axF: 1, axR: -1, track: .8, halfw: .9, xf: 2, xr: -2, rw: .34 }); setCar(cg); const st = start(); phys.reset(st); world.terrain.prewarm(st.x, st.z); garage = new Garage(renderer, tex); resize(true); applySize(); applyWeather(); uiInit(); rig.first = true;
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ x: phys.x, y: phys.y, z: phys.z, yaw: phys.yaw, st: G.state })); const back = await new Promise(r => { if (!hot?.ready) return r(null); let d = false; hot.ready(v => { d = true; r(v); }); setTimeout(() => d || r(null), 400); }); if (back && Number.isFinite(back.x)) phys.reset(back);
  renderer.setRenderTarget(post.rt || null); try { renderer.compile(scene, cam); } catch (e) { console.warn(e); } renderer.setRenderTarget(null); frame(performance.now()); bar(1, 'Ready'); await new Promise(r => setTimeout(r, 350)); go('menu'); $('load').classList.remove('on'); window.__nordval = { G, S, fx: () => fx, phys: () => phys, veh: () => veh, world, traffic, rig, input, go, renderer, nav, audio, post, garage, scene, cam, tick: step, setCar, spec, travel };
}
const start = () => { const r = world.roads.by.valley, i = Math.round(.117 * r.n / 12) * 12 + 6, l = -1.85; return { x: r.x[i] + r.nx[i] * l, z: r.z[i] + r.nz[i] * l, y: r.y[i], yaw: Math.atan2(r.tx[i], r.tz[i]) }; };
function setCar(gltf) { const s = spec(), keep = phys && { x: phys.x, y: phys.y, z: phys.z, yaw: phys.yaw }; veh?.dispose(); veh = new Vehicle(s, gltf, colorOf(s)); scene.add(veh.root); veh.cabin(); phys.set(s, veh.info); if (keep) phys.reset(keep); veh.sync(phys, 0, 0); audio.car(s); $('carName').textContent = s.name; $('mCar').textContent = s.name; $('mCls').textContent = `${s.cls}, ${Math.round(s.kw * 1.36)} hp`; $('camName').textContent = CAM_LABEL[CAMS[rig.mode]]; rig.first = true; reflections(veh.mats); applyLights(); }

/** paint reflects the passing tree line: cheap streaming side reflections */
const uRef = { p: { value: new T.Vector3() }, f: { value: new T.Vector3(0, 0, 1) }, k: { value: 0 }, tun: { value: 0 } };
function reflections(m) { for (const k of ['paint', 'blackgloss', 'glass', 'glasss', 'stripe', 'trimgloss']) { const a = m[k], o = a.onBeforeCompile; a.onBeforeCompile = (s, r) => { o?.call(a, s, r); s.uniforms.uRP = uRef.p; s.uniforms.uRF = uRef.f; s.uniforms.uRK = uRef.k; s.uniforms.uRT = uRef.tun; s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `uniform vec3 uRP,uRF; uniform float uRK,uRT; float rh(float n){ return fract(sin(n*91.7)*43758.5); } float rn(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(rh(i),rh(i+1.),f); }
      vec3 side(vec3 rad,vec3 r){ vec3 R=vec3(uRF.z,0.,-uRF.x); float l=dot(r,R), a=dot(r,uRF), al=max(abs(l),.06); float t=8.5/al, s=dot(uRP,uRF)+a*t+(l>0.?37.:0.), h=1.+r.y*t; float H=(3.5+10.*rn(s*.16)+4.*rn(s*.71)); float m=smoothstep(H+1.6,H-.8,h)*smoothstep(-.35,-.05,r.y)*uRK*smoothstep(70.,14.,t); rad=mix(rad,rad*vec3(.20,.235,.15),m*.85); if(uRT>.01){ float st=smoothstep(.80,.92,abs(r.y))*step(.0,r.y)*step(.65,fract(s*.055)); rad=mix(rad,vec3(.05,.045,.035)+vec3(3.,2.5,1.7)*st,uRT);} return rad; }
      #include <envmap_physical_pars_fragment>`).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 rv=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); radiance=side(radiance,rv);
      #ifdef USE_CLEARCOAT
        vec3 rc=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix); clearcoatRadiance=side(clearcoatRadiance,rc);
      #endif
      }`); }; a.customProgramCacheKey = () => 'ref-' + k + (k === 'paint' ? 'f' : ''); a.needsUpdate = true; } }

function applyWeather() { world.sky.set(S.weather); const n = world.sky.w.night; uTraffic.night.value = n; world.st.mat.windowM.emissiveIntensity = n > .6 ? 2.2 : 0; for (const m of world.st.lampMesh || []) m.visible = true; applyLights(); $('mPlace').textContent = WEATHER[S.weather].label; }
function applyLights() { const n = world.sky.w.night; G.lights = G.lightsUser ?? (n > .1); veh?.lights(G.lights); }

// ---------- screens
const SCR = ['menu', 'hud', 'garage', 'map', 'settings', 'pause'];
function go(s, quick) {
  const prev = G.state; if (s === prev) return; audio.start(); const heavy = (s === 'garage') !== (prev === 'garage'); const act = () => { if (['map', 'settings'].includes(s) && !['map', 'settings'].includes(prev)) G.from = prev; G.state = s; $('view').style.opacity = ''; for (const k of SCR) $(k).classList.toggle('on', k === (s === 'drive' ? 'hud' : s)); input.enabled = s === 'drive'; resize(); if (s === 'garage') { G.gBack = prev === 'drive' ? 'pause' : prev; openGarage(); } if (s === 'map') openMap(); if (s === 'drive') { rig.first = rig.first || prev === 'menu' || prev === 'garage' || G.from === 'menu'; if (prev === 'menu') hint(); } if (s === 'menu') G.menuT = 0; post.first = true; if (s === 'settings') uiSettings(); };
  if (heavy && !quick) { $('fade').classList.add('on'); setTimeout(() => { act(); setTimeout(() => $('fade').classList.remove('on'), 120); }, 330); } else act();
}
const goBack = () => { const s = G.state; if (s === 'garage') go(G.gBack === 'pause' ? 'pause' : 'menu'); else go(G.from === 'drive' ? 'drive' : G.from || 'menu'); };
const hint = () => { if (document.body.classList.contains('touch')) return; $('hint').textContent = 'WASD or arrows to drive. Shift for nitro, Space for handbrake, C for camera.'; $('hint').classList.add('on'); setTimeout(() => $('hint').classList.remove('on'), 7000); };
let toastT; const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1700); };
function travel(p, name) { $('fade').classList.add('on'); setTimeout(() => { traffic.clear(p, 160); phys.reset({ x: p.x, y: p.y, z: p.z, yaw: p.yaw }); world.terrain.prewarm(p.x, p.z); world.ct = undefined; rig.first = true; rig.yb = undefined; post.first = true; if (nav.route) nav.route = null; go('drive', true); if (name) toast(name); setTimeout(() => $('fade').classList.remove('on'), 160); }, 330); }
function respawn() { const s = phys.safe; world.ct = undefined; traffic.clear(s, 25); phys.reset({ x: s.x, y: s.y, z: s.z, yaw: s.yaw }); rig.first = true; rig.yb = undefined; post.first = true; }

let gi = 0;
function openGarage() { gi = Math.max(0, VEHICLES.findIndex(v => v.id === S.car)); garageShow(); }
function garageShow() { const v = VEHICLES[gi], s = stats(v); $('gCls').textContent = `${v.cls}, ${v.drive}`; $('gName').textContent = v.name; $('gBlurb').textContent = v.blurb; $('gFacts').innerHTML = [[s.hp, 'hp'], [s.top, 'km/h'], [s.zero + 's', '0-100'], [(s.mass / 1000).toFixed(2) + 't', 'weight']].map(a => `<dd>${a[0]}</dd><dt>${a[1]}</dt>`).join(''); if (!$('gBars').children.length) $('gBars').innerHTML = Object.keys(s.bars).map(k => `<div class="sb"><span>${k}</span><i><b></b></i></div>`).join(''); Object.values(s.bars).forEach((x, i) => { $('gBars').children[i].querySelector('b').style.transform = `scaleX(${clamp(x, .04, 1)})`; }); $('gCols').innerHTML = ''; v.colors.forEach((c, i) => { const b = document.createElement('button'); b.style.background = '#' + c.toString(16).padStart(6, '0'); b.ariaLabel = 'Paint ' + (i + 1); b.className = (S.colors[v.id] ?? 0) === i ? 'on' : ''; b.onclick = () => { S.colors[v.id] = i; save(); audio.ui(); garage.cur?.spec === v && garage.cur.paint(c); [...$('gCols').children].forEach((q, j) => q.classList.toggle('on', j === i)); }; $('gCols').append(b); }); [...$('gList').children].forEach((b, i) => { b.classList.toggle('on', i === gi); if (i === gi) $('gList').scrollTo({ left: b.offsetLeft - ($('gList').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }); $('gDrive').textContent = v.id === S.car ? 'Drive' : 'Select and drive'; garage.show(v, colorOf(v)).catch(() => toast('Could not load this car')); }
async function garageDrive() { const v = VEHICLES[gi]; $('gDrive').textContent = 'Loading'; const g = await loadCar(v.id); S.car = v.id; save(); setCar(g); go('drive'); toast(v.name); }

let mSel = 0, mMode = 'travel';
function openMap() { $('mapList').innerHTML = ''; PLACES.forEach((p, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.innerHTML = `<span>${i + 1}</span><span>${p.name}<br><small>${p.sub}</small></span><small></small>`; b.onclick = () => { mSel = i; audio.ui(); mapDraw(); }; li.append(b); $('mapList').append(li); }); mapDraw(); }
function mapDraw() { [...$('mapList').querySelectorAll('button')].forEach((b, i) => { b.classList.toggle('on', i === mSel); const p = PLACES[i]; b.lastElementChild.textContent = (Math.hypot(p.x - phys.x, p.z - phys.z) / 1000).toFixed(1) + ' km'; }); [...$('mapMode').children].forEach(b => b.classList.toggle('on', b.dataset.v === mMode)); $('mapGo').textContent = mMode === 'travel' ? 'Travel here' : 'Set route'; const c = $('mapC'); nav.full(c.getContext('2d'), c.width, phys, PLACES, mSel); }
function mapGo() { const p = PLACES[mSel]; if (mMode === 'travel') travel(p, p.name); else { nav.go(phys, p, p.name); audio.ui(1); go('drive'); toast('Route to ' + p.name); } }

function seg(id, items, get, set) { const e = $(id); if (items) e.innerHTML = items.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join(''); const ref = () => [...e.children].forEach(b => b.classList.toggle('on', b.dataset.v === String(get()))); e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; set(b.dataset.v); save(); audio.ui(); ref(); }; ref(); return ref; }
let segR = [];
const codeName = c => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R Shift', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[c] || c.replace(/^Key|^Digit/, '');
function uiSettings() { segR.forEach(f => f()); $('sVol').value = S.vol; $('sMus').value = S.mus; $('sCam').value = S.cam; $('keys').innerHTML = ''; for (const k in KEY_LABEL) { const b = document.createElement('button'); b.innerHTML = `<span>${KEY_LABEL[k]}</span><b>${input.keys[k].map(codeName).join(' / ')}</b>`; b.onclick = () => { b.classList.add('on'); b.lastChild.textContent = 'Press a key'; input.capture = c => { for (const q in input.keys) if (q !== k) input.keys[q] = input.keys[q].filter(x => x !== c); input.keys[k] = [c]; S.keys = input.keys; save(); uiSettings(); }; }; $('keys').append(b); } }
function setQuality(k) { if (k === S.q) return; const old = QUALITY[S.q]; S.q = k; const q = QUALITY[k]; toast('Applying ' + q.label); setTimeout(() => { world.setQuality(q); post.config(q); traffic.n = q.traffic; for (const c of traffic.cars) if (traffic.cars.indexOf(c) >= q.traffic) { c.on = false; c.g.visible = false; } G.scale = 1; resize(true); if (old.post !== q.post) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }, 40); }
function touchMode() { const on = S.touch === 'on' || (S.touch === 'auto' && mobile); document.body.classList.toggle('touch', on); }

function uiInit() {
  segR = [seg('sQ', Object.entries(QUALITY).map(([k, v]) => [k, v.label]), () => S.q, v => { S.qUser = 1; setQuality(v); }), seg('sA', null, () => S.adapt, v => { S.adapt = +v; setLevel(0); resize(true); }), seg('sM', null, () => S.mb, v => { S.mb = +v; }), seg('sW', Object.entries(WEATHER).map(([k, v]) => [k, v.label]), () => S.weather, v => { S.weather = v; applyWeather(); }), seg('sS', null, () => S.assist, v => { S.assist = +v; }), seg('sT', null, () => S.touch, v => { S.touch = v; touchMode(); resize(); }), seg('sR', null, () => S.side, v => { S.side = +v; resize(); })];
  $('sVol').oninput = e => { S.vol = +e.target.value; audio.setVol(S.vol / 100); save(); }; $('sMus').oninput = e => { S.mus = +e.target.value; audio.setMus(S.mus / 100); save(); }; $('sCam').oninput = e => { S.cam = +e.target.value; rig.sens = S.cam / 100; save(); }; $('keyReset').onclick = () => { input.keys = structuredClone(DEFAULT_KEYS); S.keys = null; save(); uiSettings(); };
  audio.vol = S.vol / 100; audio.mus = S.mus / 100; const c = (id, f) => { $(id).onclick = () => { audio.start(); audio.ui(1); f(); }; }; c('mPlay', () => go('drive')); c('mGarage', () => go('garage')); c('mMap', () => go('map')); c('mSettings', () => go('settings')); c('pResume', () => go('drive')); c('pReset', () => { respawn(); go('drive'); }); c('pGarage', () => { G.state = 'pause'; go('garage'); }); c('pMap', () => go('map')); c('pSettings', () => go('settings')); c('pMenu', () => go('menu')); document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { audio.ui(); goBack(); });
  c('bCam', nextCam); c('bMap', () => go('map')); c('bPause', () => go('pause')); $('navX').onclick = () => { nav.route = null; }; c('gPrev', () => { gi = (gi + VEHICLES.length - 1) % VEHICLES.length; garageShow(); }); c('gNext', () => { gi = (gi + 1) % VEHICLES.length; garageShow(); }); c('gDrive', garageDrive); c('mapGo', mapGo); $('mapMode').onclick = e => { const b = e.target.closest('button'); if (b) { mMode = b.dataset.v; mapDraw(); } };
  VEHICLES.forEach((v, i) => { const b = document.createElement('button'); b.textContent = v.name; b.onclick = () => { gi = i; audio.ui(); garageShow(); }; $('gList').append(b); }); const mc = $('mapC'); mc.onclick = e => { const r = mc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; let b = -1, d = .07; PLACES.forEach((p, i) => { const q = Math.hypot(nav.px(p.x, 1) - x, nav.px(p.z, 1) - y); if (q < d) { d = q; b = i; } }); if (b >= 0) { mSel = b; mapDraw(); } else if (mMode === 'nav') { const k = nav.near((x * 2 - 1) * 3072, (y * 2 - 1) * 3072), p = { x: nav.X[k], z: nav.Z[k] }; nav.go(phys, p, 'marker'); mapDraw(); } };
  document.querySelectorAll('#touch .t').forEach(b => input.bind(b, b.dataset.k)); touchMode(); Object.assign(input.cb, { camera: () => G.state === 'drive' && nextCam(), pause: () => { if (G.state === 'drive') go('pause'); else if (G.state === 'pause') go('drive'); else if (['map', 'settings', 'garage'].includes(G.state)) goBack(); }, reset: () => G.state === 'drive' && respawn(), map: () => { if (G.state === 'drive') go('map'); else if (G.state === 'map') goBack(); }, lights: () => { if (G.state === 'drive') { G.lightsUser = !G.lights; applyLights(); } }, horn: () => { if (G.state === 'drive') { audio.horn(true); setTimeout(() => audio.horn(false), 420); } } });
  addEventListener('keydown', e => { if (G.state === 'garage') { if (e.code === 'ArrowLeft') $('gPrev').click(); if (e.code === 'ArrowRight') $('gNext').click(); if (e.code === 'Enter' && document.activeElement === document.body) garageDrive(); } if (G.state === 'menu' && e.code === 'Enter' && document.activeElement === document.body) $('mPlay').click(); });
  const v = $('view'), pts = new Map(); let pd = 0; v.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); audio.start(); }); addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (G.state === 'garage') { if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) garage.zoom((pd - d) * .003); pd = d; } else garage.rotate(dx, dy); } else if (G.state === 'drive') V.rot ? rig.look(dy, -dx) : rig.look(dx, dy); }); const up = e => { pts.delete(e.pointerId); pd = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); v.addEventListener('wheel', e => { if (G.state === 'garage') garage.zoom(e.deltaY * .0006); }, { passive: true });
  new ResizeObserver(() => resize()).observe($('probe')); for (const e of ['resize', 'orientationchange']) addEventListener(e, () => { resize(); setTimeout(resize, 250); }); visualViewport?.addEventListener('resize', () => resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'drive') go('pause'); audio.suspend(true); } else audio.suspend(false); }); window.claude?.use?.('ui');
}
const nextCam = () => { const m = rig.next(); S.camMode = rig.mode; save(); $('camName').textContent = CAM_LABEL[m]; post.first = true; toast(CAM_LABEL[m]); };

// The stage always fills the real viewport. An upright phone plays sideways: the stage itself is turned 90 degrees.
const V = { w: innerWidth, h: innerHeight, rot: false };
function layout() { const b = $('probe').getBoundingClientRect(), W = Math.max(1, Math.round(b.width || innerWidth)), H = Math.max(1, Math.round(b.height || innerHeight)), rot = !!S.side && document.body.classList.contains('touch') && H > W * 1.15 && (G.state === 'drive' || G.state === 'pause'); if (rot && !V.rot) { $('turn').classList.add('on'); setTimeout(() => $('turn').classList.remove('on'), 1900); } const ch = V.w !== (rot ? H : W) || V.h !== (rot ? W : H) || V.rot !== rot; V.rot = rot; V.w = rot ? H : W; V.h = rot ? W : H; const s = $('app'); s.style.setProperty('--w', V.w + 'px'); s.style.setProperty('--h', V.h + 'px'); s.classList.toggle('rot', rot); return ch; }
// A new size is only noted here and applied at the start of the next frame: resizing clears the canvas, so doing it after drawing would show a black frame.
let rz = 0; function resize(force) { const ch = layout(); if (!renderer || !post) return; if (ch || force || post.w <= 2 || !post.w) rz = Math.max(rz, 1); }
function applySize() { rz = 0; const w = V.w, h = V.h, q = QUALITY[S.q], pr = Math.min(devicePixelRatio || 1, q.maxPx) * q.px, cp = q.post ? pr : pr * G.scale; const cw = Math.floor(w * cp), chh = Math.floor(h * cp); if (renderer.domElement.width !== cw || renderer.domElement.height !== chh) { renderer.setPixelRatio(cp); renderer.setSize(w, h, false); } cam.aspect = w / h; cam.updateProjectionMatrix(); post.size(w * pr * G.scale | 0, h * pr * G.scale | 0); post.first = true; }

// ---------- simulation
// slow cinematic shots around the parked car: [angle, distance, height, aim height, fov, drift]
const SHOTS = [[2.55, 6.4, .95, .62, 36, .10], [.66, 7.0, .66, .55, 34, -.09], [1.75, 4.6, .50, .50, 38, .12], [2.95, 13, 4.6, .4, 34, .06]];
function menuCam(dt) {
  G.menuT = (G.menuT || 0) + dt; const D = 11, k = Math.floor(G.menuT / D) % SHOTS.length, t = (G.menuT % D) / D, [a0, d0, h0, aim, fov, dr] = SHOTS[k], port = V.w < V.h; const edge = Math.min(t * D, (1 - t) * D); $('view').style.opacity = clamp(edge / .7, .3, 1) * .999; const sd = world.sky.u.uDir.value, sa = Math.atan2(sd.x, sd.z), sg = Math.cos(phys.yaw + a0 - sa) >= Math.cos(phys.yaw - a0 - sa) ? 1 : -1; const a = phys.yaw + sg * a0 + dr * (t - .5) * 2, d = d0 * (port ? 1.75 : 1) * (1 + .06 * t), x = phys.x + Math.sin(a) * d, z = phys.z + Math.cos(a) * d, g = groundAt(world, x, z, phys.y, gq).gh; cam.position.set(x, Math.max(g + .38, phys.y + h0), z); cam.up.set(0, 1, 0); cam.fov = port ? 46 : fov; cam.near = .2; const s = port ? 0 : d * .17; cam.lookAt(phys.x - Math.cos(a) * s, phys.y + aim + (port ? 1.5 : 0), phys.z + Math.sin(a) * s); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
let acc = 0; const vel = new T.Vector3(), box = new T.Vector4(), gq = {};
let crash = null, lead = 0, scr = 0;
/** sound, sparks and camera for one impact or scrape */
function impact(e) {
  const y = phys.y + .48; if (e.t === 'hit') { const s = Math.min(1, e.v / 16), n = Math.round((e.car ? 7 : 4) + s * 34 + Math.min(e.vt || 0, 30) * .5); if (e.v > 1.6 && (e.car || e.v > 2.5)) fx.burst(e.x, y, e.z, e.wx || 0, e.wz || 0, e.nx || 0, e.nz || 0, e.far ? n >> 1 : n, 2 + s * 5, phys.y); if (!e.far) { rig.hit(e.dx || 0, e.dz || 0); if (e.v > 5 && e.car) for (let i = 0; i < 5; i++) fx.puff(e.x, y - .2, e.z, (e.wx || 0) * .4, (e.wz || 0) * .4, .5); } }
  else if (e.t === 'scrape' && (scr -= 1) < 0) { scr = 2; fx.burst(e.x, y - .06, e.z, phys.vx * .8, phys.vz * .8, e.nx, e.nz, 2 + (e.v > 14 ? 2 : 0), 1.6, phys.y); rig.trauma = Math.max(rig.trauma || 0, .22); }
}
function step(dt, inp) {
  acc = Math.min(acc + dt, .1); phys.assist = S.assist; const was = phys.nitroOn; crash ||= new Crash(world, traffic); crash.begin(phys, lead); while (acc >= DT) { phys.step(inp); crash.step(DT, phys); acc -= DT; } crash.statics(phys); lead = acc; if (phys.nitroOn && !was) audio.event({ t: 'nitro' });
  for (const e of phys.events) { audio.event(e); if (e.t === 'hit' || e.t === 'scrape') impact(e); if (e.t === 'water') { respawn(); toast('Back on the road'); break; } } phys.events.length = 0;
}
let last = 0, hudT = 0, navT = 0, ema = 16, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = .016; const real = dt; dt = Math.min(dt, .05); G.time += dt; frames++; if (rz) applySize(); const w = renderer.domElement.width, h = renderer.domElement.height; renderer.info.reset();
  if (G.state === 'garage') { garage.update(dt, w, h, true); const sk = SUN.uSunK.value; SUN.uSunK.value = -1; post.render(garage.scene, garage.cam, { exposure: 1.0, blur: 0, time: G.time, sat: 1 }); SUN.uSunK.value = sk; audio.update(dt, { p: phys, active: 0, inside: false, wet: 0, night: 1, rain: 0, tunnel: 1 }); return; }
  const run = G.state === 'drive', live = run || G.state === 'menu' || G.state === 'load'; if (live) { const inp = input.read(); if (run) step(dt, inp); traffic.update(dt, phys, run ? acc : 0, fx); world.update(cam.position, G.time); const wet = world.sky.w.wet; if (run) fx.wheel(phys, veh.info, dt, wet); G.inp = inp; }
  const inT = !!(phys.qc.road && phys.qc.road.tunnel[phys.qc.i]) && Math.abs(phys.qc.lat) < 14; G.tun = damp(G.tun || 0, inT ? 1 : 0, 4, dt); fx.dry = G.tun > .5; scene.environmentIntensity = lerp(1, .16, G.tun); world.sky.hemi.intensity = world.sky.w.amb * 1.35 * lerp(1, .30, G.tun); if (inT !== G.wasT) { G.wasT = inT; veh.lights(G.lights || inT); }
  // Physics runs in fixed 1/120 s steps; carry the pose forward by the unspent time so motion is even on every screen.
  const px = phys.x, py = phys.y, pz = phys.z, pyaw = phys.yaw; if (run && acc > 0) { phys.x += phys.vx * acc; phys.z += phys.vz * acc; phys.y += (phys.vy || 0) * acc; phys.yaw += (phys.r || 0) * acc; }
  { const p = veh.mats.paint, e = G.state === 'garage' ? null : scene.environment; if (p.envMap !== e) p.envMap = e; p.envMapIntensity = world.sky.w.coat ?? 1; } /* outdoors the lacquer mirrors sky and tree line more strongly than matt surfaces do */ veh.sync(phys, live ? dt : 0, G.time); const mode = CAMS[rig.mode], cockpit = mode === 'cockpit' && run; const f = uRef.f.value.set(Math.sin(phys.yaw), 0, Math.cos(phys.yaw)); uRef.p.value.set(phys.x, phys.y, phys.z); if (live) uRef.k.value = damp(uRef.k.value, .25 + .75 * world.terrain.forestAt(phys.x, phys.z), 1.2, dt); uRef.tun.value = G.tun;
  if (cockpit !== G.cock || G.cockV !== veh) { G.cock = cockpit; G.cockV = veh; const m = veh.mats; m.glass.opacity = cockpit ? .05 : .34; m.glasss.opacity = cockpit ? .10 : .48; m.glass.envMapIntensity = m.glasss.envMapIntensity = cockpit ? .18 : 1.5; m.glass.clearcoat = m.glasss.clearcoat = cockpit ? .1 : 1; m.glass.side = T.FrontSide; m.cage.visible = !cockpit; veh.inside(cockpit); m.screen.emissiveIntensity = cockpit && veh.cab ? 1.05 : .7; } if (cockpit && veh.cab) veh.cab.light(scene.environment, lerp(.8, .12, G.tun), world.sky.hemi, world.sky, G.tun, phys.speed, dt);
  if (G.state === 'menu' || G.state === 'load') menuCam(dt);
  else if (live) rig.update(dt, phys, veh, world, G.time, G.inp);
  const li = (G.lights || inT) ? (world.sky.w.night > .5 || inT ? 1 : .35) : 0; head.intensity = 1900 * li; const hp = veh.info; head.position.set(phys.x + f.x * (hp.xf - .3), phys.y + .75, phys.z + f.z * (hp.xf - .3)); head.target.position.set(phys.x + f.x * 40, phys.y - .9 - Math.sin(phys.pitch) * 30, phys.z + f.z * 40); head.target.updateMatrixWorld();
  world.sky.update(new T.Vector3(phys.x + f.x * 14, phys.y, phys.z + f.z * 14), G.time); vel.set(phys.vx, 0, phys.vz); fx.update(live ? dt : 0, G.time, cam.position, vel, world.sky); veh.root.updateMatrixWorld(); const b = veh.info; box.set(b.halfw + .14, b.H + .45, b.xf + .12, b.xr - .25 - (veh.fl[0]?.visible ? 1.7 : 0));
  post.render(scene, cam, { exposure: world.sky.w.exp * (1 + G.tun * .25), blur: S.mb && run && !cockpit ? .55 * smooth(8, 45, Math.abs(phys.speed)) * clamp(1 / 60 / real, .4, 1.6) : 0, time: G.time, car: veh.tilt, carBox: box, carW: [veh.info.track, veh.info.tw / 2 + .06, veh.info.axF, veh.info.axR], sat: world.sky.w.sat ?? 1.0, warm: world.sky.w.warm || 0, dof: G.state === 'menu' ? .0055 : 0, sun: { dir: world.sky.u.uDir.value, col: world.sky.w.sun, k: world.sky.w.disc * (world.sky.w.night > .6 ? .10 : .34) * (1 - G.tun) } });
  phys.x = px; phys.y = py; phys.z = pz; phys.yaw = pyaw; audio.update(dt, { p: phys, active: run, inside: cockpit, tunnel: inT, wet: world.sky.w.wet, rain: world.sky.w.rain, night: world.sky.w.night > .6 });
  if (run) hud(dt); if (S.adapt && run) adapt(real); G.fps = 1000 / ema;
}
// Automatic resolution. Works on the median frame time of two-second windows, so one hitch never costs picture quality.
// Steps down only when frames stay slow, steps back up when the screen's own rate is met, and if stepping down brings no gain the limit is
// the device itself (low-power mode, 30 Hz): then the full picture comes back.
const STEP = [[1, 1], [1, .6], [.92, .5], [.85, .4]], AQ = { t: 0, w: [], lev: 0, slow: 0, since: 0, wait: 10, from: 0, cap: 0, up: false, bad: 0, warm: 0 };
function setLevel(l) { AQ.lev = l; AQ.since = 0; AQ.slow = 0; const o = G.scale; G.scale = STEP[l][0]; world.grass?.density(STEP[l][1]); if (o !== G.scale) resize(true); }
function adapt(d) {
  const ms = d * 1000; if (ms > 250) { AQ.w.length = 0; AQ.t = 0; return; } ema += (ms - ema) * .05; AQ.warm += d; if (AQ.warm < 5) return; AQ.t += d; AQ.since += d; AQ.w.push(ms); if (AQ.t < 2) return;
  const m = AQ.w.sort((x, y) => x - y)[AQ.w.length >> 1], lim = Math.max(21, AQ.cap * 1.2); AQ.w.length = 0; AQ.t = 0;
  if (m > lim) {
    if (AQ.up) { AQ.up = false; AQ.wait = Math.min(120, AQ.wait * 2); setLevel(Math.min(STEP.length - 1, AQ.lev + 1)); return; }
    if (++AQ.slow < 2) return; if (AQ.lev === 0) AQ.from = m; if (AQ.lev >= 2 && m > AQ.from * .92) { AQ.cap = m; AQ.wait = 10; setLevel(0); return; }
    if (AQ.lev < STEP.length - 1) setLevel(AQ.lev + 1); else if (!S.qUser && m > 34 && ++AQ.bad > 2) { AQ.bad = 0; const L = Object.keys(QUALITY), i = L.indexOf(S.q); if (i > 0) { AQ.lev = 0; G.scale = 1; AQ.warm = 0; setQuality(L[i - 1]); } }
  } else { AQ.slow = 0; AQ.bad = 0; if (AQ.up && AQ.since > 5) AQ.up = false; if (AQ.lev && !AQ.up && m < lim * .92 && AQ.since > AQ.wait) { setLevel(AQ.lev - 1); AQ.up = true; } }
}
const mg = $('mini').getContext('2d');
function hud(dt) {
  hudT -= dt; const p = phys, k = Math.abs(p.speed) * 3.6; $('spd').textContent = Math.round(k); $('gear').textContent = p.rev ? 'R' : spec().electric ? 'D' : p.gear; const x = clamp((spec().electric ? .12 + .88 * k / spec().top : p.rpm / spec().red), 0, 1); $('rpm').firstElementChild.style.clipPath = `inset(0 ${100 - x * 100}% 0 0)`; $('rpm').classList.toggle('hot', x > .9); $('nos').firstElementChild.style.transform = `scaleX(${p.nitro.toFixed(3)})`; $('nos').classList.toggle('low', !!p.nitroLock); if (hudT > 0) return; hudT = .066; nav.mini(mg, 320, p, traffic.cars); if (CAMS[rig.mode] === 'cockpit') veh.draw({ kmh: k, rpm: p.rpm, red: spec().red, gear: p.rev ? -1 : p.gear, nitro: p.nitro, thr: p.thr, map: $('mini') });
  navT -= .066; if (navT < 0) { navT = .5; $('place').textContent = where(); if (nav.route) { nav.refresh(p); if (nav.route.done) { toast('Arrived at ' + nav.route.name); audio.ui(1); nav.route = null; } } $('navPill').classList.toggle('on', !!nav.route); } if (nav.route?.path) { const P = nav.route.path, a = P[Math.min(14, P.length - 1)]; const h = Math.atan2(nav.X[a] - p.x, nav.Z[a] - p.z) - p.yaw; $('navPill').firstElementChild.style.transform = `rotate(${-h}rad)`; const d = nav.route.dist; $('navTxt').textContent = `${nav.route.name}, ${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'}`; }
}
function where() { const l = world.terrain.lotAt(phys.x, phys.z); if (l) return PLACES.find(p => p.lot === world.terrain.lots.indexOf(l)).name; const q = phys.qc; if (!q.road) return 'Off road'; if (q.road.tunnel[q.i]) return 'North Tunnel'; if (q.road.bridge[q.i]) return q.road.id === 'ring' ? (phys.x > 0 && Math.abs(phys.z) < 700 ? 'East Bridge' : 'Highway viaduct') : 'Stillwater Bridge'; return q.road.name; }
boot().catch(e => { console.error(e); showErr('The game could not start: ' + (e?.message || e)); });

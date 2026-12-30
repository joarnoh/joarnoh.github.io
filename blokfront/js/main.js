// Opstarten, renderlus, beeldkwaliteit en het wisselen tussen menu en wedstrijd.
import * as THREE from '../lib/three.module.min.js';
import { save, store } from './save.js';
import { Post } from './post.js';
import { Showcase } from './showcase.js';
import { ViewModel } from './viewmodel.js';
import { Character, warmOutfit } from './character.js';
import { gunGeo, worldGun } from './guns.js';
import { WEAPONS, OUTFITS } from './config.js';
import { grips } from './grips.js';
import { gearGeo, GEAR } from './gear.js';
import { StillShadow } from './shadow.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Net } from './net.js';
import { Menu } from './menu.js';
import * as inp from './input.js';
import * as snd from './audio.js';
import { detail } from './textures.js';
import { getMap } from './maps.js';
import { cfgOf } from './raid.js';
const $ = id => document.getElementById(id);

const TIPS = ['Peek around a corner to see more and show less of yourself.', 'Sprint, then crouch to slide behind cover.', 'Footsteps change with the ground. Listen before you turn a corner.', 'Smoke blocks the view of enemies too.', 'Aiming down the sight makes every shot more accurate.', 'Reload behind cover, never in a doorway.', 'A flashbang blinds you as well if you look at it.', 'Shots sound dull when there is a wall in between.', 'Dropped ammo packs also refill your equipment.'];
// q = level, fx = glow, depth and shadows in corners, s = sharpness, eco = edges smoothed afterwards instead of by the card
const RUNGS = [{ q: 'high', fx: 1, s: 1 }, { q: 'high', fx: 1, s: .82 }, { q: 'mid', fx: 1, s: 1, eco: 1 }, { q: 'mid', fx: 1, s: .85, eco: 1 }, { q: 'mid', fx: 0, s: .74, eco: 1 }, { q: 'mid', fx: 0, s: .62, eco: 1 }, { q: 'low', fx: 0, s: 1, tiny: 1 }];
const LOOK = { gain: [1, 1, 1], lift: [0, 0, 0], sat: 1, con: 1, ex: 1 };
class App {
  constructor() {
    this.canvas = $('view');
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    const r = this.gl; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.22; r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.debug.checkShaderErrors = false; // asking for errors makes the browser wait for the video card
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(66, 1, .06, 220); this.cam.rotation.order = 'YXZ';
    this.vm = new ViewModel(this.gl); this.vm.fit = id => this.vm.theirs ? {} : { ...save.att[id], shape: save.ret.s, color: save.ret.c }; this.show = new Showcase(this.gl); this.show.icons(save.gunskin); this.net = new Net(this); this.hud = new Hud(); this.game = new Game(this); this.scale = 1; this.slowT = 0; this.fastT = 0; this.frame = 0; this.paused = false; this.t = 0;
    inp.init(this.canvas, () => this.game.state !== 'menu' && this.game.state !== 'over' && !this.paused && !this.game.shown, soft => this.togglePause(soft));
    detail.lamps = !this.touch() && this.gl.capabilities.maxAttributes >= 12; detail.sharp = !this.touch() && this.gl.capabilities.maxTextureSize >= 8192 && (navigator.deviceMemory || 8) >= 4;
    // nearest things first: what lies behind them then costs nothing any more
    this.gl.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (Math.abs(a.z - b.z) > 1.5 ? a.z - b.z : a.material.id - b.material.id || a.z - b.z));
    this.auto = 'mid'; this.eco = this.tiny = this.noFx = false; // na init, anders is touch nog niet bekend
    if (!this.touch()) { const L = RUNGS[this.rung = this.oldRung() ?? this.guess()]; this.auto = L.q; this.eco = !!L.eco; this.tiny = !!L.tiny; this.noFx = !L.fx; this.scale = L.s; }
    this.menu = new Menu(this); this.size(); addEventListener('resize', () => this.size()); window.visualViewport?.addEventListener('resize', () => this.size());
    const un = () => snd.unlock(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, un, true);
    document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (document.hidden && this.playing()) this.pause(); });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.playing()) this.pause(); });
    this.menu.show('menu'); this.firstLoad();
    this.last = performance.now(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  // ---- loading: the map is built in small steps, so the bar moves and nothing freezes
  progress(k) { $('loadB').style.transform = `scaleX(${k.toFixed(3)})`; $('loadP').textContent = Math.round(k * 100) + '%'; }
  loader(id, on) { const L = $('load'); L.classList.toggle('on', on); L.setAttribute('aria-hidden', !on); if (on) { const m = getMap(id); $('loadM').textContent = m.name; $('loadD').textContent = m.desc; $('loadT').textContent = TIPS[Math.random() * TIPS.length | 0]; this.progress(0); } }
  async load(id, show) {
    if (this.game.world?.map.id === id) return true; if (this.job?.id === id) return this.job.p; const say = k => { if (this.job?.show) this.progress(k); };
    const job = this.job = { id, show }; job.p = (async () => { this.loading = true; const ok = await this.game.prepare(id, say); if (this.job === job) { this.job = null; this.loading = false; } return ok !== false; })(); return job.p;
  }
  // all operators and weapons once, spread over short steps
  async staff() { if (this.staffed) return; this.staffed = true; const W = Object.keys(WEAPONS), jobs = [...GEAR.map(k => () => gearGeo(k)), ...Object.keys(OUTFITS).flatMap(o => ['#2f78e6', '#e5432f', null].map(t => () => warmOutfit(o, t))), ...W.map(w => () => { gunGeo(w, 'staal'); worldGun(w, 'staal'); worldGun(w, 'zand'); })]; let t = performance.now(); for (const j of jobs) { j(); if (performance.now() - t > 20) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } }
  // the weapons of this match in your own finish and with your own sights, so that switching never has to wait
  async armoury() { const k = save.gunskin + JSON.stringify(save.att); if (this.armK === k) return; this.armK = k; let t = performance.now(); for (const w of Object.keys(WEAPONS)) for (const a of [save.att[w] || {}, {}]) { const G = gunGeo(w, save.gunskin, a.sight, a.laser); this.gl.initTexture(G.vol.t); this.gl.initTexture(G.text.material.map); grips(w, G.def.S); if (performance.now() - t > 20) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } for (const q of ['frag', 'flash', 'smoke', 'med', 'plate']) this.vm.useItem({ k: q, t: .3 }, .01); this.vm.useItem(null, 0); }
  async firstLoad() { const id = cfgOf(save.last).map; this.loader(id, true); if (this.job) this.job.show = true; try { await this.load(id, true); this.progress(1); await this.staff(); this.lobby(); await this.prime(); this.warm(); this.measure(); } finally { $('boot')?.remove(); this.loader(null, false); } this.ready = true; }
  async pickMap() { const id = cfgOf(save.last).map; $('menu').classList.add('busy'); const ok = await this.load(id); if (ok && cfgOf(save.last).map === id) { $('menu').classList.remove('busy'); if (this.game.state === 'menu') this.lobby(); } }
  // full screen as soon as a match starts, where the browser allows it
  fullscreen(on) { const d = document, r = d.documentElement, now = d.fullscreenElement || d.webkitFullscreenElement; try { if (on && !now) { const p = (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r, { navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {}), () => {}); } else if (!on && now) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); } catch { /* not allowed here */ } }
  playing() { return ['count', 'play'].includes(this.game.state) && !this.paused; }
  // Everything is drawn once while the loading screen or countdown covers it: all materials are compiled and all pictures are on the
  // video card before you can move. Lights stay as they are, because their number decides which version of a material is needed.
  warm() {
    if (!this.game.world) return; const hid = [], cul = []; for (const sc of [this.scene, this.vm.scene]) sc.traverse(o => { if (o.isLight) return; if (!o.visible && !o.userData.lod) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } });
    const g = this.game, keep = g.cull; g.cull = () => {}; this.bake = true; g.world.under(0, 0, 0); try { this.render(true); if (this.live) this.render(true); } catch (e) { console.error(e); } g.cull = keep; for (const o of hid) o.visible = false; for (const o of cul) o.frustumCulled = true; this.bake = true;
  }
  // compile in the background where the browser can, so the loading bar keeps moving
  async prime() { if (!this.gl.getContext().getExtension('KHR_parallel_shader_compile')) return; try { if (this.fx) this.gl.setRenderTarget(this.post.main); const w = [this.gl.compileAsync(this.scene, this.cam)]; this.gl.setRenderTarget(null); w.push(this.gl.compileAsync(this.vm.scene, this.vm.cam)); await Promise.race([Promise.all(w), new Promise(r => setTimeout(r, 6000))]); } catch { /* then at the first picture */ } }
  touch() { return inp.input.touch; }
  quality() { return save.set.quality === 'auto' ? this.auto : save.set.quality; }
  applyQuality() {
    const q = this.quality(), touch = inp.input.touch, eco = !touch && this.eco && save.set.quality === 'auto', area = Math.sqrt(2.1e6 / Math.max(1, this.w * this.h)), most = Math.sqrt({ low: 1.6e6, mid: eco ? 1.45e6 : 2.6e6, high: 4.1e6 }[q] / Math.max(1, this.w * this.h)), // a phone screen is small and close to your eyes, so it needs many more dots per point than a monitor
      dpr = touch ? Math.min(devicePixelRatio || 1, q === 'low' ? this.tiny ? 1.15 : 1.5 : Math.max(1.4, Math.min(q === 'high' ? 2.5 : 2.1, area * (q === 'high' ? 1.2 : 1)))) : Math.min(devicePixelRatio || 1, { low: 1, mid: 1.25, high: 2 }[q], Math.max(save.set.quality === 'high' ? 1 : eco ? .6 : .8, most)) * (q === 'low' ? this.tiny ? .65 : .85 : 1);
    this.gl.setPixelRatio(dpr); this.gl.setSize(this.w, this.h, false);
    this.game.world?.setLow(q === 'low'); this.fx = q !== 'low'; if (this.post) this.post.lite = !save.set.depth || !!this.noFx; if (this.fx) { this.post ||= new Post(this.gl); const b = this.gl.getDrawingBufferSize(new THREE.Vector2()); this.post.size(b.x, b.y, eco ? 0 : q === 'high' && dpr < 1.5 ? 4 : 2, q === 'high'); this.post.lite = !save.set.depth || !!this.noFx; } else this.post?.free();
    // zachte schaduwranden alleen op hoog; op telefoons staat de zonschaduw vast en krijgen poppetjes een vlekschaduw
    const live = this.live = q === 'high', type = live ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; if (this.gl.shadowMap.type !== type) { this.gl.shadowMap.type = type; for (const sc of [this.scene, this.vm.scene, this.show.scene]) sc.traverse(o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); }
    this.vm.sun.castShadow = live; this.game.setLive(live); this.game.fx.lite = q !== 'high'; this.game.world?.weather?.show(save.set.weather); this.bake = true;
    const s = this.game.world?.sun, sz = { low: 1024, mid: 2048, high: touch ? 2048 : 3072 }[q]; if (s && s.shadow.mapSize.x !== sz) { s.shadow.mapSize.set(sz, sz); s.shadow.map?.dispose(); s.shadow.map = null; } this.gl.shadowMap.needsUpdate = true;
  }
  applySettings(k) { snd.volume(); if (k === 'depth') { this.noFx = false; if (this.post) this.post.lite = !save.set.depth; } if (k === 'quality') { this.noFx = false; this.locked = this.tiny = false; this.was = null; this.top = 1; this.scale = 1; this.eco = false; this.worst = -1; this.miss = 0; if (inp.input.touch) this.auto = 'mid'; else { try { localStorage.removeItem('breachyard.speed'); } catch { /* no storage */ } if (save.set.quality === 'auto') this.climb(this.guess()); } this.applyQuality(); } if (k === 'weather') this.applyQuality(); if (k === 'cam') $('lens').hidden = !save.set.cam; if (k === 'cross') document.documentElement.style.setProperty('--cross', save.set.cross); $('fps').hidden = !save.set.fps; }
  vfov(f) { if (save.set.cam && this.fx) f += 3; const a = this.w / this.h; if (a >= 1.2) return f; const h = 2 * Math.atan(Math.tan(f * Math.PI / 360) * 1.2); return Math.min(92, 2 * Math.atan(Math.tan(Math.max(.46, h / 2 * (a < 1 ? .62 : .9))) / a) * 180 / Math.PI); }
  size() { const w = this.w = innerWidth, h = this.h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vm.resize(w / h); this.applyQuality(); }

  /* ---------- schermen ---------- */
  lobby() { this.game.loadMap(cfgOf(save.last).map); this.avatar(); snd.ambient(this.game.world.map.ambient); this.bake = true; }
  avatar() { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); } this.doll = new Character(save.outfit, null, save.weapon, save.gunskin); this.scene.add(this.doll.root); this.doll.setLive(this.live); }
  play() { if (save.set.full) this.fullscreen(true); if (!this.net.on) this.begin(cfgOf(save.last)); else if (this.net.isHost) this.net.start(); }
  // melding als de kamer wegvalt
  netLost(t) { const g = this.game; if (g.state !== 'menu') { this.paused = false; g.result = null; this.hud.hide(); inp.clear(); inp.unlockMouse(); g.toMenu(); this.toMenu(); } this.menu.room(t); this.menu.open('team'); }
  begin(cfg, then) {
    snd.unlock(); snd.play('play'); inp.focus(); this.paused = false; inp.clear(); if (this.game.world?.map.id === cfg.map) { this.start(cfg); this.armoury(); then?.(); return; }
    this.menu.show(null); this.hud.hide(); this.loader(cfg.map, true); if (this.job?.id === cfg.map) this.job.show = true;
    return this.load(cfg.map, true).then(() => this.staff()).then(() => this.armoury()).then(() => { this.start(cfg); then?.(); }).catch(e => { console.error(e); this.toMenu(); }).finally(() => { this.loading = false; this.loader(null, false); });
  }
  start(cfg) { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); this.doll = null; } this.cam.clearViewOffset(); inp.clear(); this.menu.show(null); this.hud.hide(); this.game.start(cfg); if (this.better !== undefined && save.set.quality === 'auto' && !inp.input.touch) { this.climb(this.better); this.keepRung(); this.better = undefined; } this.locked = false; this.was = null; this.miss = 0; this.back = undefined; this.applyQuality(); $('lens').hidden = !save.set.cam; this.slowT = 0; this.warm(); $('fps').hidden = !save.set.fps; inp.lock(); }
  togglePause(soft) { if (this.playing()) this.pause(); else if (this.paused && !soft) this.resume(); }
  pause() { if (!this.playing()) return; this.paused = true; inp.clear(); this.hud.board(this.game, false); inp.unlockMouse(); $('pauseBox').classList.remove('set'); $('pauseSet').textContent = 'Settings'; this.menu.show('pause'); }
  resume() { if (!this.paused) return; snd.play('ui'); inp.focus(); this.paused = false; inp.clear(); this.menu.show(null); inp.lock(); }
  quit() { const n = this.net; if (n.on && !n.isHost) { n.leave(); this.menu.room(); } this.paused = false; inp.clear(); inp.unlockMouse(); this.game.finish(true); }
  showResults(r) { this.hud.hide(); inp.clear(); inp.unlockMouse(); this.game.toMenu(); this.menu.result(r); this.avatar(); this.bake = true; }
  toMenu() { if (this.game.state !== 'menu') return; snd.play('ui'); this.menu.show('menu'); this.menu.open(this.menu.tab); this.lobby(); }

  /* ---------- lus ---------- */
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop) return;
    const raw = (now - this.last) / 1000; this.last = now; const T = this.steps ||= []; T.push(raw); if (T.length > 7) T.shift(); const mid = T.slice().sort((a, b) => a - b)[T.length >> 1], dt = Math.min(.05, Math.max(.001, Math.abs(raw - mid) < mid * .35 ? mid : raw)); // small hiccups of the timer are smoothed away
    this.step(dt); this.render(); this.tune(raw);
  }
  step(dt) {
    this.t += dt; const g = this.game; this.net.tick(dt); if (!g.world || !this.doll && g.state === 'menu') return;
    if (g.state !== 'menu') { if (!this.paused || this.net.on) { g.update(dt); g.world?.tick(dt, this.cam.position); snd.ambTick(dt); } }
    else { this.stage(dt); this.doll.root.visible = !this.guns(); g.world.tick(dt, this.cam.position); snd.ambTick(dt); }
  }
  guns() { return this.game.state === 'menu' && document.body.dataset.screen === 'menu' && this.menu.tab === 'guns'; }
  stage(dt) { // menu: je eigen poppetje in de gekozen map
    const L = this.game.world.map.lobby, d = this.doll, t = this.t, a = L.yaw + Math.sin(t * .2) * .13, wide = this.w > this.h * 1.05, R = wide ? 3.5 : 4.2, side = this.menu.tab === 'play' ? 1 : -1; this.sx = this.sx === undefined ? side : this.sx + (side - this.sx) * Math.min(1, dt * 6);
    d.hide(false); d.pose({ p: new THREE.Vector3(L.x, .02, L.z), yaw: L.yaw + Math.PI + .35 + Math.sin(t * .45) * .08, pitch: -.03 + Math.sin(t * 1.1) * .015, speed: 0, crouch: false, slide: false, ground: true, reload: false }, dt);
    const c = this.cam; c.position.set(L.x + Math.sin(a) * R, 1.15, L.z + Math.cos(a) * R); c.rotation.set(.0, a, 0); c.fov = wide ? 40 : 62; c.aspect = this.w / this.h;
    if (wide) c.setViewOffset(this.w, this.h, -this.w * .17 * this.sx, this.h * (.09 * Math.max(0, this.sx)), this.w, this.h); else c.setViewOffset(this.w, this.h, 0, this.h * (this.menu.tab === 'play' ? .13 : .26), this.w, this.h);
  }
  render(all) {
    if (!this.game.world || !this.doll && this.game.state === 'menu') return;
    if (!all && this.frame % 12 === 0) this.game.world.detail(this.cam.position); this.game.cull(this.cam, this.live);
    const g = this.game, r = this.gl; this.frame++; const q = this.quality(); const still = this.still ||= new StillShadow(r), draw = this.bake || this.live && !this.paused && (this.avg < .0125 || this.frame % 2 === 0); if (this.live) { if (draw) still.before(this.game.world, this.scene, this.bake); } else still.off(this.scene); if (draw) { r.shadowMap.needsUpdate = true; this.bake = false; }
    const held = g.state !== 'menu' && g.view !== 'down' && g.view !== 'spec' && !(g.view === 'me' && g.me?.mount); this.vm.film(this.fx && !!this.post?.rG && !this.post.lite);
    if (this.fx) { this.focus(); this.post.phone = inp.input.touch; this.post.scale = save.set.quality === 'auto' ? this.scale : 1; this.post.render(this.scene, this.cam, { focus: this.fd, dof: this.dof, time: this.t, lens: g.state !== 'menu' && save.set.cam ? 1 : 0, look: g.world.map.look || LOOK, gun: held ? this.vm : null, near: .42 + .58 * (this.vm.ads || 0), sun: g.world.sunDir, glow: this.sunCol ||= new THREE.Color() }); } else { r.clear(); r.render(this.scene, this.cam); }
    if (this.live && draw) still.after(this.game.world);
    if (this.guns()) { { const id = this.menu.edit || save.weapon, a = save.att[id] || {}; this.show.set(id, save.gunskin, a.sight, a.laser); } this.show.spin(this.t, this.w, this.h, this.w > this.h * 1.05); r.clearDepth(); r.shadowMap.needsUpdate = true; r.render(this.show.scene, this.show.cam); }
    if (held && !(this.fx && this.post.took)) { r.clearDepth(); if (this.live) r.shadowMap.needsUpdate = true; r.render(this.vm.scene, this.vm.cam); }
  }
  // waar scherp op gesteld wordt: wat er midden in beeld is
  focus() {
    (this.sunCol ||= new THREE.Color()).set(this.game.world.map.light.sun);
    const g = this.game, m = g.me, w = g.world; let d = 14, k = .3; if (g.state === 'menu') { d = 4; k = 1; } else if (m) { const D = this.cam.getWorldDirection(this.v ||= new THREE.Vector3()), h = w.ray(this.cam.position, D, 120), e = g.view === 'me' ? g.trace(this.cam.position, D, h.t, m) : null; d = Math.max(1.5, e ? e.t : h.t); k = .22 + (g.view === 'me' ? (g.ads || 0) : .5) * .75; }
    this.fd = (this.fd || d) + (d - (this.fd || d)) * .16; this.dof = (this.dof || 0) + (k - (this.dof || 0)) * .15;
  }
  /* ---- computers: one ladder from richest to lightest. The place on it is measured once, kept on this device and only changed when you will not notice ---- */
  // name of the video card, to start in the right place
  card() { if (this.cardN !== undefined) return this.cardN; const g = this.gl.getContext(); let n = ''; try { const e = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); } catch { /* hidden by the browser */ } return this.cardN = n.slice(0, 120); }
  guess() { const n = this.card(); if (/swiftshader|basic render|llvmpipe|software/i.test(n)) return 5; if (/arc\b.*(a[357]|b[57])\d\d|rtx|geforce|radeon (rx|pro)|quadro|apple m\d/i.test(n)) return 0; if (/intel|uhd|iris|radeon\(?t?m?\)? ?(vega|graphics|r\d)|adreno|mali|apple/i.test(n)) return 3; return 1; }
  keepRung() { try { localStorage.setItem('breachyard.speed', JSON.stringify({ g: this.card(), r: this.rung, t: Date.now() })); } catch { /* no storage */ } }
  oldRung() { try { const o = JSON.parse(localStorage.getItem('breachyard.speed')); return o && o.g === this.card() && Date.now() - o.t < 30 * 864e5 && RUNGS[o.r] ? o.r : null; } catch { return null; } }
  climb(r) { r = this.rung = Math.max(0, Math.min(RUNGS.length - 1, r)); const L = RUNGS[r], same = this.auto === L.q && this.eco === !!L.eco && this.tiny === !!L.tiny && this.noFx === !L.fx; this.auto = L.q; this.eco = !!L.eco; this.tiny = !!L.tiny; this.noFx = !L.fx; this.scale = L.s; if (!same) { this.applyQuality(); this.bake = true; } }
  // how long the video card needs for one picture, in ms; the best of a few, so that a card that is still waking up is not judged too hard
  time() { const g = this.gl.getContext(), p = new Uint8Array(4), one = () => { const t = performance.now(); this.render(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return performance.now() - t; }; one(); let b = 1e9, t = performance.now(); for (let i = 0; i < 7 && performance.now() - t < 260; i++) b = Math.min(b, one()); return b; }
  measure() {
    if (inp.input.touch || save.set.quality !== 'auto' || document.hidden) return; if (this.oldRung() !== null) return;
    for (let i = 0; i < 4; i++) { const ms = this.time(); if (ms < 9 || this.rung >= RUNGS.length - 2) break; this.climb(Math.min(RUNGS.length - 2, this.rung + (ms > 30 ? 3 : ms > 17 ? 2 : 1))); this.warm(); } this.keepRung();
  }
  tunePC(raw) {
    const slow = this.avg > .0178, bad = this.avg > .027; this.slowT = slow ? this.slowT + raw : Math.max(0, this.slowT - raw * 2); this.fastT = this.avg < .0172 ? this.fastT + raw : 0; if (this.locked) return;
    // a change that brought nothing: the screen or the battery saver holds the speed down. Go back and leave it
    if (this.was) { if ((this.wasT += raw) < 1.8) return; const none = slow && this.avg > this.was.avg * .95; this.was = null; if (none) { if (++this.miss >= 2) { this.locked = true; this.climb(this.back); this.keepRung(); return; } } else { this.miss = 0; if (!slow) this.back = undefined; } }
    if (this.slowT > (bad ? .45 : 1.1)) {
      const n = Math.min(RUNGS.length - 1, this.rung + (bad ? 2 : 1)); if (n === this.rung) { this.slowT = 0; return; } const a = RUNGS[this.rung], b = RUNGS[n], light = a.q === b.q && !a.eco === !b.eco && !a.tiny === !b.tiny;
      // only sharpness changes: at once. Anything that makes the card prepare new pictures: when you are down, or when it really cannot wait
      if (light || bad || this.game.view !== 'me' || this.slowT > 5) { this.was = { avg: this.avg }; this.back ??= this.rung; this.wasT = 0; this.miss ||= 0; this.worst = Math.max(this.worst ?? -1, this.rung); this.climb(n); this.keepRung(); this.slowT = 0; this.fastT = 0; }
    } else if (this.fastT > 40 && this.rung - 1 > (this.worst ?? -1)) { this.better = this.rung - 1; this.fastT = 0; }
  }
  tune(raw) {
    if (raw > .25) return; this.avg = (this.avg || .016) + (raw - (this.avg || .016)) * (1 - Math.exp(-raw * 4.5)); if (this.frame % 30 === 0 && save.set.fps) $('fps').textContent = Math.round(1 / this.avg) + ' FPS';
    if (save.set.quality !== 'auto' || !this.playing()) return;
    if (!inp.input.touch) { this.tunePC(raw); return; }
    // Small steps, quickly down and slowly up, so you never see or feel the change. top = the sharpest setting that proved too heavy.
    if (this.locked) return; this.top ??= 1; const slow = this.avg > .0177; this.slowT = slow ? this.slowT + raw : Math.max(0, this.slowT - raw * 2); this.fastT = this.avg < .0171 ? this.fastT + raw : 0;
    if (this.slowT > (this.avg > .024 ? .3 : .55)) {
      this.slowT = 0; this.fastT = 0;
      const touch = inp.input.touch, floor = touch ? .72 : .6; // phones first lose the extra effects and hardly any sharpness
      if (this.fx && (this.scale > floor || this.was?.n === 2)) {
        // steps without any gain: sharpness is not the problem. Try one level lower, and if that does not help either, the screen or battery saver holds the speed down: keep it sharp
        if (!this.was) this.was = { avg: this.avg, n: 0 }; else if (++this.was.n === 3) { if (this.avg > this.was.avg * .95) { if (this.auto === 'high' || this.avg > .036 && this.auto === 'mid') { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.was = null; this.applyQuality(); this.bake = true; } else { this.locked = true; if (touch) { this.noFx = false; this.post.lite = !save.set.depth; } } this.scale = 1; this.top = 1; return; } }
        if (touch && !this.noFx) { this.noFx = true; this.post.lite = true; return; }
        this.top = this.scale; this.scale = Math.max(floor, this.scale - (this.avg > .024 ? .14 : .06)); return;
      }
      if (this.fx && !this.noFx) { this.noFx = true; this.post.lite = true; return; }
      if (this.auto !== 'low' && (!touch || this.avg > .022)) { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.scale = .85; this.top = 1; this.noFx = false; this.was = null; this.applyQuality(); this.bake = true; }
      else if (this.auto === 'low' && !this.tiny && this.avg > .021) { this.tiny = true; this.applyQuality(); }
    } else if (this.fastT > 7 && this.fx && this.scale < Math.min(1, this.top - .05)) { this.fastT = 4; this.scale = Math.min(1, this.scale + .03); }
  }
}

try { window.blokfront = new App(); }
catch (e) { console.error(e); $('load')?.classList.remove('on'); const b = $('boot'); if (b) b.hidden = false, b.textContent = 'The 3D view could not start. Turn on hardware acceleration (WebGL) or try another browser.'; }
addEventListener('pagehide', store);

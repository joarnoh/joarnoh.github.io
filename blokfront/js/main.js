// Opstarten, renderlus, beeldkwaliteit en het wisselen tussen menu en wedstrijd.
import * as THREE from '../lib/three.module.min.js';
import { save, store } from './save.js';
import { Post } from './post.js';
import { Showcase } from './showcase.js';
import { ViewModel } from './viewmodel.js';
import { Character } from './character.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Net } from './net.js';
import { Menu } from './menu.js';
import * as inp from './input.js';
import * as snd from './audio.js';
import { getMap } from './maps.js';
const $ = id => document.getElementById(id);

const TIPS = ['Sprint, then crouch to slide behind cover.', 'Footsteps change with the ground. Listen before you turn a corner.', 'Smoke blocks the view of enemies too.', 'Aiming down the sight makes every shot more accurate.', 'Reload behind cover, never in a doorway.', 'A flashbang blinds you as well if you look at it.', 'Shots sound dull when there is a wall in between.', 'Dropped ammo packs also refill your equipment.'];
const LOOK = { gain: [1, 1, 1], lift: [0, 0, 0], sat: 1, con: 1, ex: 1 };
class App {
  constructor() {
    this.canvas = $('view');
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    const r = this.gl; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.22; r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(66, 1, .06, 220); this.cam.rotation.order = 'YXZ';
    this.vm = new ViewModel(this.gl); this.show = new Showcase(this.gl); this.show.icons(save.gunskin); this.net = new Net(this); this.hud = new Hud(); this.game = new Game(this); this.scale = 1; this.slowT = 0; this.fastT = 0; this.frame = 0; this.paused = false; this.t = 0;
    inp.init(this.canvas, () => this.game.state !== 'menu' && this.game.state !== 'over' && !this.paused && !this.game.shown, soft => this.togglePause(soft));
    this.auto = this.touch() ? 'mid' : 'high'; // na init, anders is touch nog niet bekend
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
  async firstLoad() { this.loader(save.last.map, true); if (this.job) this.job.show = true; try { await this.load(save.last.map, true); this.lobby(); this.warm(); } finally { $('boot')?.remove(); this.loader(null, false); } this.ready = true; }
  async pickMap() { const id = save.last.map; $('menu').classList.add('busy'); const ok = await this.load(id); if (ok && save.last.map === id) { $('menu').classList.remove('busy'); if (this.game.state === 'menu') this.lobby(); } }
  // full screen as soon as a match starts, where the browser allows it
  fullscreen(on) { const d = document, r = d.documentElement, now = d.fullscreenElement || d.webkitFullscreenElement; try { if (on && !now) { const p = (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r, { navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {}), () => {}); } else if (!on && now) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); } catch { /* not allowed here */ } }
  playing() { return ['count', 'play'].includes(this.game.state) && !this.paused; }
  // alles alvast klaarzetten op de videokaart, zodat het eerste schot of wisselen niet hapert
  warm() { const all = []; this.scene.traverse(o => { if (!o.visible) { o.visible = true; all.push(o); } }); this.vm.scene.traverse(o => { if (!o.visible) { o.visible = true; all.push(o); } }); try { this.gl.compile(this.scene, this.cam); this.gl.compile(this.vm.scene, this.vm.cam); } catch { /* dan bij eerste gebruik */ } for (const o of all) o.visible = false; }
  touch() { return inp.input.touch; }
  quality() { return save.set.quality === 'auto' ? this.auto : save.set.quality; }
  applyQuality() {
    const q = this.quality(), touch = inp.input.touch, dpr = Math.min(devicePixelRatio || 1, { low: 1, mid: touch ? 1.5 : 1.25, high: 2 }[q]) * (q === 'low' ? .85 : 1) * (save.set.quality === 'auto' ? this.scale : 1);
    this.gl.setPixelRatio(dpr); this.gl.setSize(this.w, this.h, false);
    this.game.world?.setLow(q === 'low'); this.fx = save.set.depth && q !== 'low' && !this.noFx; if (this.fx) { this.post ||= new Post(this.gl); const b = this.gl.getDrawingBufferSize(new THREE.Vector2()); this.post.size(b.x, b.y, q === 'high' ? 4 : 2, q === 'high'); } else this.post?.free();
    // zachte schaduwranden alleen op hoog; op telefoons staat de zonschaduw vast en krijgen poppetjes een vlekschaduw
    const live = this.live = q === 'high', type = live ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; if (this.gl.shadowMap.type !== type) { this.gl.shadowMap.type = type; for (const sc of [this.scene, this.vm.scene, this.show.scene]) sc.traverse(o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); }
    this.vm.sun.castShadow = live; this.game.setLive(live); this.game.fx.lite = q !== 'high'; this.game.world?.weather?.show(save.set.weather); this.bake = true;
    const s = this.game.world?.sun, sz = { low: 1024, mid: 2048, high: touch ? 3072 : 4096 }[q]; if (s && s.shadow.mapSize.x !== sz) { s.shadow.mapSize.set(sz, sz); s.shadow.map?.dispose(); s.shadow.map = null; } this.gl.shadowMap.needsUpdate = true;
  }
  applySettings(k) { snd.volume(); if (k === 'depth') { this.noFx = false; this.applyQuality(); } if (k === 'quality') { this.noFx = false; this.locked = false; this.was = null; this.noFx = false; this.scale = 1; this.auto = inp.input.touch ? 'mid' : 'high'; this.applyQuality(); } if (k === 'weather') this.applyQuality(); if (k === 'cam') $('lens').hidden = !save.set.cam; if (k === 'cross') document.documentElement.style.setProperty('--cross', save.set.cross); $('fps').hidden = !save.set.fps; }
  vfov(f) { if (save.set.cam && this.fx) f += 3; const a = this.w / this.h; if (a >= 1.2) return f; const h = 2 * Math.atan(Math.tan(f * Math.PI / 360) * 1.2); return Math.min(92, 2 * Math.atan(Math.tan(Math.max(.46, h / 2 * (a < 1 ? .62 : .9))) / a) * 180 / Math.PI); }
  size() { const w = this.w = innerWidth, h = this.h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vm.resize(w / h); this.applyQuality(); }

  /* ---------- schermen ---------- */
  lobby() { this.game.loadMap(save.last.map); this.avatar(); snd.ambient(this.game.world.map.ambient); this.bake = true; }
  avatar() { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); } this.doll = new Character(save.outfit, null, save.weapon, save.gunskin); this.scene.add(this.doll.root); this.doll.setLive(this.live); }
  play() { if (save.set.full) this.fullscreen(true); if (!this.net.on) this.begin(save.last); else if (this.net.isHost) this.net.start(); }
  // melding als de kamer wegvalt
  netLost(t) { const g = this.game; if (g.state !== 'menu') { this.paused = false; g.result = null; this.hud.hide(); inp.clear(); inp.unlockMouse(); g.toMenu(); this.toMenu(); } this.menu.room(t); this.menu.open('team'); }
  begin(cfg, then) {
    snd.unlock(); snd.play('play'); inp.focus(); this.paused = false; inp.clear(); if (this.game.world?.map.id === cfg.map) { this.start(cfg); then?.(); return; }
    this.menu.show(null); this.hud.hide(); this.loader(cfg.map, true); if (this.job?.id === cfg.map) this.job.show = true;
    return this.load(cfg.map, true).then(() => { this.start(cfg); then?.(); }).catch(e => { console.error(e); this.toMenu(); }).finally(() => { this.loading = false; this.loader(null, false); });
  }
  start(cfg) { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); this.doll = null; } this.cam.clearViewOffset(); inp.clear(); this.menu.show(null); this.hud.hide(); this.game.start(cfg); this.applyQuality(); $('lens').hidden = !save.set.cam; this.slowT = 0; this.warm(); $('fps').hidden = !save.set.fps; inp.lock(); }
  togglePause(soft) { if (this.playing()) this.pause(); else if (this.paused && !soft) this.resume(); }
  pause() { if (!this.playing()) return; this.paused = true; inp.clear(); this.hud.board(this.game, false); inp.unlockMouse(); $('pauseBox').classList.remove('set'); $('pauseSet').textContent = 'Settings'; this.menu.show('pause'); }
  resume() { if (!this.paused) return; snd.play('ui'); inp.focus(); this.paused = false; inp.clear(); this.menu.show(null); inp.lock(); }
  quit() { const n = this.net; if (n.on && !n.isHost) { n.leave(); this.menu.room(); } this.paused = false; inp.clear(); inp.unlockMouse(); this.game.finish(true); }
  showResults(r) { this.hud.hide(); inp.clear(); inp.unlockMouse(); this.game.toMenu(); this.menu.result(r); this.avatar(); this.bake = true; }
  toMenu() { if (this.game.state !== 'menu') return; snd.play('ui'); this.menu.show('menu'); this.menu.open(this.menu.tab); this.lobby(); }

  /* ---------- lus ---------- */
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop) return;
    const raw = (now - this.last) / 1000; this.last = now; const dt = Math.min(.05, Math.max(.001, raw));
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
  render() {
    if (!this.game.world || !this.doll && this.game.state === 'menu') return;
    if (this.frame % 12 === 0) this.game.world.detail(this.cam.position); this.game.cull(this.cam, this.live);
    const g = this.game, r = this.gl; this.frame++; const q = this.quality(); if (this.bake || this.live && !this.paused) { r.shadowMap.needsUpdate = true; this.bake = false; }
    if (this.fx) { this.focus(); this.post.render(this.scene, this.cam, { focus: this.fd, dof: this.dof, time: this.t, lens: g.state !== 'menu' && save.set.cam ? 1 : 0, look: g.world.map.look || LOOK, sun: g.world.sunDir, glow: this.sunCol ||= new THREE.Color() }); } else { r.clear(); r.render(this.scene, this.cam); }
    if (this.guns()) { this.show.set(save.weapon, save.gunskin); this.show.spin(this.t, this.w, this.h, this.w > this.h * 1.05); r.clearDepth(); r.shadowMap.needsUpdate = true; r.render(this.show.scene, this.show.cam); }
    if (g.state !== 'menu' && g.view !== 'down' && g.view !== 'spec') { r.clearDepth(); if (this.live) r.shadowMap.needsUpdate = true; r.render(this.vm.scene, this.vm.cam); }
  }
  // waar scherp op gesteld wordt: wat er midden in beeld is
  focus() {
    (this.sunCol ||= new THREE.Color()).set(this.game.world.map.light.sun);
    const g = this.game, m = g.me, w = g.world; let d = 14, k = .3; if (g.state === 'menu') { d = 4; k = 1; } else if (m) { const D = this.cam.getWorldDirection(this.v ||= new THREE.Vector3()), h = w.ray(this.cam.position, D, 120), e = g.view === 'me' ? g.trace(this.cam.position, D, h.t, m) : null; d = Math.max(1.5, e ? e.t : h.t); k = .22 + (g.view === 'me' ? (g.ads || 0) : .5) * .75; }
    this.fd = (this.fd || d) + (d - (this.fd || d)) * .16; this.dof = (this.dof || 0) + (k - (this.dof || 0)) * .15;
  }
  tune(raw) {
    if (raw > .25) return; this.avg = (this.avg || .016) * .95 + raw * .05; if (this.frame % 30 === 0 && save.set.fps) $('fps').textContent = Math.round(1 / this.avg) + ' FPS';
    if (save.set.quality !== 'auto' || !this.playing()) return;
    if (this.locked) return;
    if (this.avg > .0195) this.slowT += raw; else this.slowT = Math.max(0, this.slowT - raw * 2);
    if (this.slowT > 1.1) {
      this.slowT = 0;
      // helpt verlagen niet (bijvoorbeeld door een vaste limiet van 30 fps), zet het beeld dan terug
      if (this.was && this.avg > this.was.avg * .93) { this.scale = this.was.scale; this.auto = this.was.auto; this.noFx = this.was.noFx; this.locked = true; this.applyQuality(); return; }
      this.was = { avg: this.avg, scale: this.scale, auto: this.auto, noFx: this.noFx };
       if (this.fx) this.noFx = true; else if (this.scale > .62) this.scale *= .84; else if (this.auto !== 'low') { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.scale = .85; } else return; this.applyQuality(); }
  }
}

try { window.blokfront = new App(); }
catch (e) { console.error(e); $('load')?.classList.remove('on'); const b = $('boot'); if (b) b.hidden = false, b.textContent = 'The 3D view could not start. Turn on hardware acceleration (WebGL) or try another browser.'; }
addEventListener('pagehide', store);

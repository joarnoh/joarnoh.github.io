// Opstarten, renderlus, beeldkwaliteit en het wisselen tussen menu en wedstrijd.
import * as THREE from '../lib/three.module.min.js';
import { save, store } from './save.js';
import { Post } from './post.js';
import { Showcase } from './showcase.js';
import { ViewModel } from './viewmodel.js';
import { Character, warmOutfit, warmHands, liteOps } from './character.js';
import { gunGeo, worldGun, worldMag, keepGuns, liteGuns, gunPhotos } from './guns.js';
import { WEAPONS, OUTFITS } from './config.js';
import { grips } from './grips.js';
import { pickOf } from './parts.js';
import { gearGeo, GEAR } from './gear.js';
import { StillShadow } from './shadow.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Net } from './net.js';
import { Menu } from './menu.js';
import * as inp from './input.js';
import * as snd from './audio.js';
import { detail, resetTextures } from './textures.js';
import { loadPhotos } from './photos.js';
import { getMap } from './maps.js';
import { cfgOf } from './raid.js';
const $ = id => document.getElementById(id);

const TIPS = ['Peek around a corner to see more and show less of yourself.', 'Sprint, then crouch to slide behind cover.', 'Footsteps change with the ground. Listen before you turn a corner.', 'Smoke blocks the view of enemies too.', 'Aiming down the sight makes every shot more accurate.', 'Reload behind cover, never in a doorway.', 'A flashbang blinds you as well if you look at it.', 'Shots sound dull when there is a wall in between.', 'Dropped ammo packs also refill your equipment.'];
// q = level, fx = glow, depth and shadows in corners, s = sharpness, eco = edges smoothed afterwards instead of by the card
const RUNGS = [{ q: 'high', fx: 1, s: 1 }, { q: 'high', fx: 1, s: .82 }, { q: 'mid', fx: 1, s: 1, eco: 1 }, { q: 'mid', fx: 1, s: .85, eco: 1 }, { q: 'mid', fx: 0, s: .74, eco: 1 }, { q: 'mid', fx: 0, s: .62, eco: 1 }, { q: 'low', fx: 0, s: 1, tiny: 1 }];
// what a level stands for; every part of it can be set apart in the settings
const POST = { low: 0, mid: 2, high: 3 }, VIEW = { near: .62, normal: 1, far: 1.6 };
const LOOK = { gain: [1, 1, 1], lift: [0, 0, 0], sat: 1, con: 1, ex: 1 };
// Low on a phone: the edge of a shadow from four looks, blended, in place of seventeen
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);/, 'vec2 sT=vec2(1.)/shadowMapSize,sF=fract(shadowCoord.xy*shadowMapSize+.5),sU=shadowCoord.xy-sF*sT;shadow=mix(mix(texture2DCompare(shadowMap,sU,shadowCoord.z),texture2DCompare(shadowMap,sU+vec2(sT.x,0.),shadowCoord.z),sF.x),mix(texture2DCompare(shadowMap,sU+vec2(0.,sT.y),shadowCoord.z),texture2DCompare(shadowMap,sU+sT,shadowCoord.z),sF.x),sF.y);');
// Safari on a phone or tablet: Low Power Mode (or a very hot device) holds every page at 30 pictures a second
const APPLE = /iPhone|iPad|iPod/.exec(navigator.userAgent)?.[0] || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? 'iPad' : '');
class App {
  constructor() {
    this.canvas = $('view');
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    const r = this.gl; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.22; r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.debug.checkShaderErrors = false; // asking for errors makes the browser wait for the video card
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(66, 1, .06, 220); this.cam.rotation.order = 'YXZ';
    this.vm = new ViewModel(this.gl); this.vm.fit = id => this.vm.theirs ? { lite: this.touch() } : { ...save.att[id], shape: save.ret.s, color: save.ret.c }; this.show = new Showcase(this.gl); this.show.lite = matchMedia('(pointer:coarse)').matches; this.show.icons(save.gunskin, save.att); this.net = new Net(this); this.hud = new Hud(); this.game = new Game(this); this.scale = 1; this.slowT = 0; this.fastT = 0; this.frame = 0; this.paused = false; this.t = 0;
    inp.init(this.canvas, () => this.game.state !== 'menu' && this.game.state !== 'over' && !this.paused && !this.game.shown, soft => this.togglePause(soft));
    detail.lamps = !this.touch() && this.gl.capabilities.maxAttributes >= 12; detail.tex = save.set.gTex; detail.calm = this.touch() && save.set.quality === 'low'; detail.sharp = !this.touch() && this.gl.capabilities.maxTextureSize >= 8192 && (navigator.deviceMemory || 8) >= 4;
    // nearest things first: what lies behind them then costs nothing any more
    this.gl.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (Math.abs(a.z - b.z) > 1.5 ? a.z - b.z : a.material.id - b.material.id || a.z - b.z));
    this.goal = 1 / 60; this.auto = 'mid'; this.eco = this.tiny = this.noFx = false; // na init, anders is touch nog niet bekend
    if (!this.touch()) { const L = RUNGS[this.rung = this.oldRung() ?? this.guess()]; this.auto = L.q; this.eco = !!L.eco; this.tiny = !!L.tiny; this.noFx = !L.fx; this.scale = L.s; }
    this.menu = new Menu(this); this.size(); addEventListener('resize', () => this.size()); window.visualViewport?.addEventListener('resize', () => this.size());
    const un = () => snd.unlock(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, un, true);
    document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (document.hidden && this.playing()) this.pause(); if (!document.hidden && !this.cover) setTimeout(() => this.probe(), 300); });
    // the video card was taken away (driver reset, too little memory): everything on it is gone, so start again as soon as it is back
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; if (this.playing()) this.pause(); store(); snd.suspend(true); this.fail('The graphics card was reset. The game starts again by itself.'); });
    this.canvas.addEventListener('webglcontextrestored', () => { try { const n = +(sessionStorage.getItem('breachyard.lost') || 0) + 1; sessionStorage.setItem('breachyard.lost', n); if (n > 1 && this.rung !== undefined && save.set.quality === 'auto') { this.rung = Math.min(RUNGS.length - 1, this.rung + 2); this.keepRung(); } } catch { /* no storage */ } setTimeout(() => location.reload(), 400); });
    this.menu.show('menu'); this.firstLoad();
    this.last = performance.now(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  // something the player has to know, with a way out
  fail(t) { let b = $('boot'); if (!b) { b = document.createElement('p'); b.id = 'boot'; document.body.append(b); } b.hidden = false; const r = document.createElement('button'); r.type = 'button'; r.className = 'go'; r.textContent = 'Reload'; r.onclick = () => location.reload(); b.replaceChildren(t + ' ', r); this.loader(null, false); }
  // ---- loading: the map is built in small steps, so the bar moves and nothing freezes
  progress(k) { $('loadB').style.transform = `scaleX(${k.toFixed(3)})`; $('loadP').textContent = Math.round(k * 100) + '%'; }
  loader(id, on) { this.cover = !!on; const L = $('load'); L.classList.toggle('on', on); L.setAttribute('aria-hidden', !on); if (on) { const m = getMap(id); $('loadM').textContent = m.name; $('loadD').textContent = m.desc; $('loadT').textContent = TIPS[Math.random() * TIPS.length | 0]; this.progress(0); } }
  async load(id, show) {
    if (this.game.world?.map.id === id && !this.game.world.stale) return true; if (this.job?.id === id) return this.job.p; const say = k => { if (this.job?.show) this.progress(k); };
    const job = this.job = { id, show }; job.p = (async () => { this.loading = true; const ok = await this.game.prepare(id, say); if (this.job === job) { this.job = null; this.loading = false; } return ok !== false; })(); return job.p;
  }
  // all operators and weapons once, spread over short steps
  async staff() { if (this.staffed) return; this.staffed = true; const W = Object.keys(WEAPONS), jobs = [...GEAR.map(k => () => gearGeo(k)), ...Object.keys(OUTFITS).flatMap(o => ['#2f78e6', '#e5432f', null].map(t => () => warmOutfit(o, t))), ...W.map(w => () => { if (!this.touch()) gunGeo(w, 'staal'); worldGun(w, 'staal'); worldGun(w, 'zand'); }), ...W.flatMap(w => ['staal', 'zand'].map(k => () => worldMag(w, k))), ...Object.keys(OUTFITS).map(o => () => warmHands(o))]; let t = performance.now(); for (const j of jobs) { j(); if (performance.now() - t > 20) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } }
  // the weapons of this match in your own finish and with your own sights, so that switching never has to wait
  async armoury() { const k = save.gunskin + (this.touch() ? save.weapon : '') + JSON.stringify(save.att); if (this.armK === k) return; this.armK = k; let t = performance.now(); const phone = this.touch(), keep = new Set(); for (const w of phone ? [...new Set([save.weapon, 'klik'])] : Object.keys(WEAPONS)) for (const a of phone ? [save.att[w] || {}] : [save.att[w] || {}, {}]) { const G = gunGeo(w, save.gunskin, a.sight, a.laser, a); keep.add(G.key); this.gl.initTexture(G.vol.t); this.gl.initTexture(G.text.material.map); grips(w, G.def.S, pickOf(w, 'grip', a)); if (performance.now() - t > 20) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } for (const q of ['frag', 'flash', 'smoke', 'med', 'plate']) this.vm.useItem({ k: q, t: .3 }, .01); this.vm.useItem(null, 0); if (phone) { keep.add(this.vm.G?.key); keep.add(this.show.G?.key); keepGuns(keep); } }
  async firstLoad() { const id = cfgOf(save.last).map; this.loader(id, true); if (this.job) this.job.show = true; try { await this.probe(); await loadPhotos(this.touch(), this.touch() && this.quality() === 'low', f => this.progress(f * .3)); gunPhotos(this.gl); this.show.relight(); await this.load(id, true); this.progress(1); await this.staff(); await this.armoury(); await this.gloves(); this.lobby(); await this.prime(); await this.rehearse(); this.warm(); this.measure(); $('boot')?.remove(); this.loader(null, false); this.ready = true; } catch (e) { console.error(e); this.fail('The game could not finish loading. Check your connection and try again.'); } }
  // hands and sleeves in the colours of both teams, so that the first match starts at once
  async gloves() { this.vm.outfit(save.outfit, null); await new Promise(r => setTimeout(r, 0)); this.vm.gun(save.weapon, save.gunskin, true); }
  async rehearse() { try { const w = this.game.rehearse(); let t = performance.now(); while (!w.next().done) if (performance.now() - t > 14) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } catch (e) { console.error(e); } }
  // the map that belongs behind the menu: your own choice, or that of the host of your room
  home() { const S = this.net.on && !this.net.isHost ? this.net.settings() : null; return S ? S[0] : cfgOf(save.last).map; }
  // the map of the room is made ready while you wait, so that everybody can start together
  async preload(id) { if (!this.ready || this.game.state !== 'menu' || this.game.world?.map.id === id && !this.job || this.job?.id === id) return; try { if (await this.load(id) && this.home() === id && this.game.state === 'menu') { this.lobby(); await this.staff(); await this.armoury(); } } catch (e) { console.error(e); } }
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
  // the level, with everything that was set by hand laid over it
  gfx() {
    const q = this.quality(), S = save.set, ultra = q === 'ultra', base = ultra ? 'high' : q, own = (v, a) => v === undefined || v === 'auto' ? a : v;
    return this.G = { base, ultra, post: +own(S.gPost, POST[base]), shadow: +own(S.gShadow, ultra ? 3 : base === 'high' ? 2 : base === 'mid' ? 1 : 0), aa: own(S.gAA, 'auto'), rich: own(S.gFx, base === 'high' ? 'high' : 'low') === 'high', view: (VIEW[own(S.gView, ultra ? 'far' : 'normal')] || 1) * (inp.input.touch && base === 'low' ? [.85, .8, .76, .72, .7][this.low1()] : 1), res: Math.max(.5, Math.min(1, S.res || 1)) };
  }
  applyQuality() {
    const G = this.gfx(), q = G.base, touch = inp.input.touch, set = save.set.quality, eco = !touch && this.eco && set === 'auto', px = Math.max(1, this.w * this.h), area = Math.sqrt(2.1e6 / px), most = Math.sqrt((G.ultra ? 8.3e6 : { low: 1.6e6, mid: eco ? 1.45e6 : 2.6e6, high: 4.1e6 }[q]) / px), D = devicePixelRatio || 1; // a phone screen is small and close to your eyes, so it needs many more dots per point than a monitor
    let dpr = touch ? Math.min(D, q === 'low' ? [1.5, 1.3, 1.15, 1, .9][this.low1()] : G.ultra ? 3 : Math.max(1.4, Math.min(q === 'high' ? 2.5 : 2.1, area * (q === 'high' ? 1.2 : 1)))) : G.ultra ? Math.max(1, Math.min(Math.max(1.25, D), 2, most)) : Math.min(D, { low: 1, mid: 1.25, high: 2 }[q], Math.max(set === 'high' ? 1 : eco ? .6 : .8, most)) * (q === 'low' ? this.tiny ? .65 : .85 : 1);
    this.fx = G.post > 0; if (!this.fx) dpr *= G.res; // with the image pipeline the resolution is set there, without making anything new
    this.gl.setPixelRatio(dpr); this.gl.setSize(this.w, this.h, false); this.game.world?.setLow(q === 'low'); this.game.world?.cheap(touch && q === 'low'); liteOps(touch && q === 'low'); liteGuns(touch && q === 'low');
    if (this.fx) { this.post ||= new Post(this.gl); const b = this.gl.getDrawingBufferSize(this.db ||= new THREE.Vector2()), s = G.aa === 'auto' ? eco ? 0 : q === 'high' && dpr < 1.5 ? 4 : 2 : { off: 0, fast: 0, x2: 2, x4: 4 }[G.aa]; this.post.noAA = G.aa === 'off'; this.post.size(b.x, b.y, s, G.post > 2, G.ultra); this.post.lite = this.plain(); } else this.post?.free();
    // soft edges only on high; on phones the shadow of the sun stands still and people get a simple blob
    const live = this.live = G.shadow > 1, type = live ? THREE.PCFSoftShadowMap : touch && q === 'low' ? THREE.BasicShadowMap : THREE.PCFShadowMap; if (this.gl.shadowMap.type !== type) { this.gl.shadowMap.type = type; for (const sc of [this.scene, this.vm.scene, this.show.scene]) sc.traverse(o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); }
    this.vm.sun.castShadow = live; this.game.setLive(live); this.game.fx.lite = !G.rich; this.game.world?.weather?.show(save.set.weather); this.bake = true; this.game.world?.detail(this.cam.position, G.view);
    const s = this.game.world?.sun, sz = [1024, 2048, touch ? 2048 : 3072, 4096][G.shadow]; if (s && s.shadow.mapSize.x !== sz) { s.shadow.mapSize.set(sz, sz); s.shadow.map?.dispose(); s.shadow.map = null; } this.gl.shadowMap.needsUpdate = true;
  }
  // Low on a phone has steps of its own, because there 60 pictures a second come before everything else. Only steps that helped are kept on this device
  low1() { if (this.lw === undefined) { this.lw = 0; try { localStorage.removeItem('breachyard.low'); this.lw = Math.max(0, Math.min(4, +localStorage.getItem('breachyard.low2') || 0)); } catch { /* no storage */ } } return this.lw; }
  hold60(raw) {
    const cap = +save.set.cap || 0; if (cap && cap < 58 || this.lwX || this.probing) return; const slow = this.avg > .0174 * this.goal * 60;
    if (this.lwW) { // a step was just taken: did it bring anything?
      if ((this.lwW.t += raw) < 1.6) return; const w = this.lwW; if (!slow || this.avg < w.avg * .95) { this.lwW = null; try { localStorage.setItem('breachyard.low2', this.lw); } catch { /* no storage */ } return; }
      if (this.lw - w.from < 3 && this.lw < 4) { this.lw++; w.t = 0; } else { this.lw = w.from; this.lwW = null; this.lwX = true; } this.applyQuality(); return; // nothing at all: sharpness is not what holds it up
    }
    this.lowT = slow ? (this.lowT || 0) + raw : Math.max(0, (this.lowT || 0) - raw); if (this.lowT < .7) return; this.lowT = 0;
    if (this.avg > .029 && !this.lim && this.t - (this.asked || -99) > 40) { this.asked = this.t; this.probe(); return; } // first ask the phone itself
    if (this.low1() >= 4) return; this.lwW = { avg: this.avg, from: this.lw, t: 0 }; this.lw++; this.applyQuality();
  }
  // How often does this phone let a page draw at all? A dozen empty pictures tell it, apart from anything the game does
  probe() {
    if (!inp.input.touch || document.hidden || this.probing) return this.probing; let framed = false; try { framed = window.top !== window; } catch { framed = true; } if (framed) return;
    return this.probing = new Promise(done => {
      const T = []; let last = 0, n = 0; const end = () => { clearTimeout(stop); this.probing = null; this.last = performance.now(); const s = T.slice().sort((a, b) => a - b), m = s[s.length >> 1]; if (T.length >= 9) { const near = T.filter(v => v > 29 && v < 38).length; if (m > 30.5 && m < 36.5 && near >= T.length * .75) this.limit(1 / 30); else if (m > 3 && m < 24) this.limit(0); } this.avg = this.goal = Math.max(this.lim || 0, 1 / 60); done(m); };
      const stop = setTimeout(end, 1200), f = t => { if (!this.probing) return; if (last && ++n > 2) T.push(t - last); last = t; if (T.length >= 12) end(); else requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
  }
  limit(v) {
    if ((this.lim || 0) === v) return; this.lim = v; this.goal = Math.max(v, 1 / 60); this.okT = 0; this.lowT = this.slowT = this.fastT = 0; if (v && this.lwW) { this.lw = this.lwW.from; this.lwW = null; this.applyQuality(); }
    const e = $('lpm'); e.hidden = !v || !!this.lpmX; if (!v) return; $('lpmH').textContent = APPLE ? 'Low Power Mode is on' : 'Battery saver is on';
    $('lpmT').textContent = APPLE ? `Your ${APPLE} limits every website to 30 FPS. Turn it off in Settings, Battery. Already off? Let the ${APPLE} cool down.` : 'Your device limits the game to 30 FPS. Turn battery saver off for 60 FPS.'; $('lpmX').onclick = () => { this.lpmX = true; e.hidden = true; };
  }
  // no glow, depth or shafts: by choice, or because this device cannot carry them
  plain() { return !save.set.depth || !!this.noFx || (this.G?.post ?? 3) < 2; }
  applySettings(k) { snd.volume(); if (k === 'depth') { this.noFx = false; if (this.post) this.post.lite = this.plain(); } if (['gShadow', 'gAA', 'gPost', 'gFx', 'gView', 'res'].includes(k)) { this.applyQuality(); this.warmT = 1; } if (k === 'gTex') this.retexture(); if (k === 'cap') this.due = 0; if (k === 'quality') { for (const n of ['gShadow', 'gAA', 'gPost', 'gFx', 'gView']) save.set[n] = 'auto'; save.set.res = 1; store(); this.menu.fresh?.(); this.noFx = false; this.locked = this.tiny = false; this.was = null; this.top = 1; this.scale = 1; this.eco = false; this.worst = -1; this.miss = 0; if (inp.input.touch) this.auto = 'mid'; else { try { localStorage.removeItem('breachyard.speed'); } catch { /* no storage */ } if (save.set.quality === 'auto') this.climb(this.guess()); } this.applyQuality(); } if (k === 'weather') this.applyQuality(); if (k === 'cam') $('lens').hidden = !save.set.cam; if (k === 'cross') document.documentElement.style.setProperty('--cross', save.set.cross); $('fps').hidden = !save.set.fps; }
  // texture quality: the map is drawn again, at once in the menu and otherwise after this match
  async retexture() { if (detail.tex === save.set.gTex) return; detail.tex = save.set.gTex; if (this.renewing) return; if (this.game.world) this.game.world.stale = true; if (this.game.state !== 'menu') { this.hud.note('Texture quality changes after this match'); return; } await this.renew(); }
  async renew() { if (!this.game.world?.stale || this.renewing) return; this.renewing = true; const id = this.game.world.map.id; this.loader(id, true); try { let t; do { t = detail.tex; this.game.world.stale = true; resetTextures(); const p = this.load(id, true); if (this.job) this.job.show = true; await p; } while (detail.tex !== t); if (this.game.state === 'menu') { this.lobby(); this.warm(); } } catch (e) { console.error(e); } finally { this.renewing = false; this.loader(null, false); } }
  vfov(f) { if (save.set.cam && this.fx) f += 5; const a = this.w / this.h; if (a >= 1.2) return f; const h = 2 * Math.atan(Math.tan(f * Math.PI / 360) * 1.2); return Math.min(92, 2 * Math.atan(Math.tan(Math.max(.46, h / 2 * (a < 1 ? .62 : .9))) / a) * 180 / Math.PI); }
  size() { const w = this.w = innerWidth, h = this.h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vm.resize(w / h); this.applyQuality(); }

  /* ---------- schermen ---------- */
  lobby() { this.game.loadMap(this.home()); this.avatar(); snd.ambient(this.game.world.map.ambient); this.bake = true; }
  avatar() { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); } this.doll = new Character(save.outfit, null, save.weapon, save.gunskin); this.scene.add(this.doll.root); this.doll.setLive(this.live); }
  play() { if (save.set.full) this.fullscreen(true); if (!this.net.on) this.begin(cfgOf(save.last)); else if (this.net.isHost) this.net.start(); }
  // melding als de kamer wegvalt
  netLost(t) { const g = this.game; if (g.state !== 'menu') { this.paused = false; g.result = null; this.hud.hide(); inp.clear(); inp.unlockMouse(); g.toMenu(); this.toMenu(); } this.menu.room(t); this.menu.open('team'); }
  begin(cfg, then) {
    snd.unlock(); snd.play('play'); inp.focus(); this.paused = false; inp.clear(); if (this.game.world?.map.id === cfg.map && !this.game.world.stale) { this.start(cfg); this.armoury(); then?.(); return; }
    this.menu.show(null); this.hud.hide(); this.loader(cfg.map, true); if (this.job?.id === cfg.map) this.job.show = true;
    return this.load(cfg.map, true).then(() => this.staff()).then(() => this.armoury()).then(() => { this.start(cfg); then?.(); }).catch(e => { console.error(e); this.toMenu(); }).finally(() => { this.loading = false; this.loader(null, false); });
  }
  start(cfg) { if (this.doll) { this.scene.remove(this.doll.root); this.doll.dispose(); this.doll = null; } this.cam.clearViewOffset(); inp.clear(); this.menu.show(null); this.hud.hide(); this.game.start(cfg); if (this.better !== undefined && save.set.quality === 'auto' && !inp.input.touch) { this.climb(this.better); this.keepRung(); this.better = undefined; } this.locked = false; this.was = null; this.miss = 0; this.back = undefined; this.applyQuality(); $('lens').hidden = !save.set.cam; this.slowT = 0; this.warm(); $('fps').hidden = !save.set.fps; inp.lock(); this.net.loaded(); this.asked = 0; if (inp.input.touch) requestAnimationFrame(() => this.probe()); }
  togglePause(soft) { if (this.playing()) this.pause(); else if (this.paused && !soft) this.resume(); }
  pause() { if (!this.playing()) return; this.paused = true; inp.clear(); this.hud.board(this.game, false); inp.unlockMouse(); $('pauseBox').classList.remove('set'); $('pauseSet').textContent = 'Settings'; this.menu.show('pause'); }
  resume() { if (!this.paused) return; snd.play('ui'); inp.focus(); this.paused = false; inp.clear(); this.menu.show(null); inp.lock(); }
  quit() { const n = this.net; if (n.on && !n.isHost) { n.leave(); this.menu.room(); } this.paused = false; inp.clear(); inp.unlockMouse(); this.game.finish(true); }
  showResults(r) { this.hud.hide(); inp.clear(); inp.unlockMouse(); this.game.toMenu(); this.menu.result(r); this.avatar(); this.bake = true; }
  toMenu() { if (this.game.state !== 'menu') return; snd.play('ui'); this.menu.show('menu'); this.menu.open(this.menu.tab); if (this.game.world?.stale) this.renew(); else this.lobby(); }

  /* ---------- lus ---------- */
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop || this.lost) return;
    // a limit of your own, or a rest for the battery while nothing moves
    const cap = this.paused && !this.net.on ? 20 : +save.set.cap || 0; this.goal = Math.max(this.lim || 0, cap && this.playing() ? Math.max(1 / 60, 1 / cap) : 1 / 60); if (cap) { if (now < (this.due || 0) - 1.5) return; this.due = Math.max((this.due || now) + 1000 / cap, now); }
    const raw = (now - this.last) / 1000; this.last = now; const T = this.steps ||= new Float64Array(7), U = this.sorted ||= new Float64Array(7); T[this.sn = ((this.sn || 0) + 1) % 7] = raw; U.set(T); U.sort(); const mid = U[3], dt = Math.min(.05, Math.max(.001, Math.abs(raw - mid) < mid * .35 ? mid : raw)); // small hiccups of the timer are smoothed away
    if (this.cover) { this.t += dt; this.net.tick(dt); return; } // nobody can see the map behind the loading screen: leave all the time to the loading
    this.step(dt); if (this.probing) return; this.render(); this.tune(raw);
  }
  step(dt) {
    this.t += dt; const g = this.game; this.net.tick(dt); if (!g.world || !this.doll && g.state === 'menu') return;
    if (g.state !== 'menu') { if (!this.paused || this.net.on) { g.update(dt); g.world?.tick(dt, this.cam.position); snd.ambTick(dt); } }
    else { this.stage(dt); this.doll.root.visible = !this.guns(); g.world.tick(dt, this.cam.position); snd.ambTick(dt); }
  }
  guns() { return this.game.state === 'menu' && document.body.dataset.screen === 'menu' && this.menu.tab === 'guns'; }
  stage(dt) { // menu: je eigen poppetje in de gekozen map
    const L = this.game.world.map.lobby, d = this.doll, t = this.t, a = L.yaw + Math.sin(t * .2) * .13, wide = this.w > this.h * 1.05, flat = wide && this.h < 480, R = flat ? 4.1 : wide ? 3.5 : 4.2, side = this.menu.tab === 'play' ? 1 : -1; this.sx = this.sx === undefined ? side : this.sx + (side - this.sx) * Math.min(1, dt * 6);
    d.hide(false); d.pose({ p: new THREE.Vector3(L.x, .02, L.z), yaw: L.yaw + Math.PI + .35 + Math.sin(t * .45) * .08, pitch: -.03 + Math.sin(t * 1.1) * .015, speed: 0, crouch: false, slide: false, ground: true, reload: false, alert: false }, dt);
    const c = this.cam; c.position.set(L.x + Math.sin(a) * R, 1.15, L.z + Math.cos(a) * R); c.rotation.set(.0, a, 0); c.fov = wide ? 40 : 62; c.aspect = this.w / this.h;
    if (wide) c.setViewOffset(this.w, this.h, -this.w * .17 * this.sx, this.h * ((flat ? -.02 : .09) * Math.max(0, this.sx)), this.w, this.h); else c.setViewOffset(this.w, this.h, 0, this.h * (this.menu.tab === 'play' ? .13 : .26), this.w, this.h);
  }
  render(all) {
    if (!this.game.world || !this.doll && this.game.state === 'menu') return;
    if (!all && this.frame % 12 === 0) this.game.world.detail(this.cam.position, this.G?.view); this.game.cull(this.cam, this.live);
    const g = this.game, r = this.gl; this.frame++; const still = this.still ||= new StillShadow(r), draw = this.bake || this.live && !this.paused && (this.avg < .0125 || this.frame % 2 === 0); if (this.live) { if (draw) still.before(this.game.world, this.scene, this.bake); } else still.off(this.scene); if (draw) { r.shadowMap.needsUpdate = true; this.bake = false; }
    const held = g.state !== 'menu' && g.view !== 'down' && g.view !== 'spec' && !(g.view === 'me' && g.me?.mount); this.vm.film(this.fx && !!this.post?.rG && !this.post.lite);
    if (held) this.vm.meet(this.cam.quaternion, g.world, this.cam.position);
    if (this.fx) { this.focus(); this.post.phone = inp.input.touch; this.post.scale = (save.set.quality === 'auto' ? this.scale : 1) * (this.G?.res || 1); this.post.contact = Math.min(.62, g.world.sun.intensity * .22) * (g.world.map.dark ? .5 : 1); this.post.render(this.scene, this.cam, { focus: this.fd, dof: this.dof, time: this.t, lens: g.state !== 'menu' && save.set.cam ? 1 : 0, look: g.world.map.look || LOOK, gun: held ? this.vm : null, near: .42 + .58 * (this.vm.ads || 0), sun: g.world.sunDir, glow: this.sunCol ||= new THREE.Color() }); } else { r.clear(); r.render(this.scene, this.cam); }
    if (this.live && draw) still.after(this.game.world);
    if (this.guns()) { { const id = this.menu.edit || save.weapon, a = save.att[id] || {}; this.show.set(id, save.gunskin, a.sight, a.laser, a); } this.show.spin(this.t, this.w, this.h, this.w > this.h * 1.05); r.clearDepth(); r.shadowMap.needsUpdate = true; r.render(this.show.scene, this.show.cam); }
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
    const k = this.goal * 60, slow = this.avg > .0178 * k, bad = this.avg > .027 * k; this.slowT = slow ? this.slowT + raw : Math.max(0, this.slowT - raw * 2); this.fastT = this.avg < .0172 * k ? this.fastT + raw : 0; if (this.locked) return;
    // a change that brought nothing: the screen or the battery saver holds the speed down. Go back and leave it
    if (this.was) { if ((this.wasT += raw) < 1.8) return; const none = slow && this.avg > this.was.avg * .95; this.was = null; if (none) { if (++this.miss >= 2) { this.locked = true; this.climb(this.back); this.keepRung(); return; } } else { this.miss = 0; if (!slow) this.back = undefined; } }
    if (this.slowT > (bad ? .45 : 1.1)) {
      const n = Math.min(RUNGS.length - 1, this.rung + (bad ? 2 : 1)); if (n === this.rung) { this.slowT = 0; return; } const a = RUNGS[this.rung], b = RUNGS[n], light = a.q === b.q && !a.eco === !b.eco && !a.tiny === !b.tiny;
      // only sharpness changes: at once. Anything that makes the card prepare new pictures: when you are down, or when it really cannot wait
      if (light || bad || this.game.view !== 'me' || this.slowT > 5) { this.was = { avg: this.avg }; this.back ??= this.rung; this.wasT = 0; this.miss ||= 0; this.worst = Math.max(this.worst ?? -1, this.rung); this.climb(n); this.keepRung(); this.slowT = 0; this.fastT = 0; }
    } else if (this.fastT > 40 && this.rung - 1 > (this.worst ?? -1)) { this.better = this.rung - 1; this.fastT = 0; }
  }
  tune(raw) {
    if (raw > .25) return; this.avg = (this.avg || .016) + (raw - (this.avg || .016)) * (1 - Math.exp(-raw * 4.5)); if (this.frame % 30 === 0 && save.set.fps) $('fps').textContent = Math.round(1 / this.avg) + ' FPS' + (this.lim ? APPLE ? ' · Low Power Mode limit' : ' · battery saver limit' : '');
    if (this.lim) { this.okT = this.avg < .024 ? (this.okT || 0) + raw : 0; if (this.okT > 1) this.limit(0); } // it is off again
    if (!this.playing()) return; if (inp.input.touch && this.G?.base === 'low') { this.hold60(raw); return; } if (save.set.quality !== 'auto') return;
    if (!inp.input.touch) { this.tunePC(raw); return; }
    // Small steps, quickly down and slowly up, so you never see or feel the change. top = the sharpest setting that proved too heavy.
    if (this.locked) return; this.top ??= 1; const K = this.goal * 60, slow = this.avg > .0177 * K; this.slowT = slow ? this.slowT + raw : Math.max(0, this.slowT - raw * 2); this.fastT = this.avg < .0171 * K ? this.fastT + raw : 0;
    if (this.slowT > (this.avg > .024 * K ? .3 : .55)) {
      this.slowT = 0; this.fastT = 0;
      const touch = inp.input.touch, floor = touch ? .72 : .6; // phones first lose the extra effects and hardly any sharpness
      if (this.fx && (this.scale > floor || this.was?.n === 2)) {
        // steps without any gain: sharpness is not the problem. Try one level lower, and if that does not help either, the screen or battery saver holds the speed down: keep it sharp
        if (!this.was) this.was = { avg: this.avg, n: 0 }; else if (++this.was.n === 3) { if (this.avg > this.was.avg * .95) { if (this.auto === 'high' || this.avg > .036 * K && this.auto === 'mid') { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.was = null; this.applyQuality(); this.bake = true; } else { this.locked = true; if (touch) { this.noFx = false; this.post.lite = this.plain(); } } this.scale = 1; this.top = 1; return; } }
        if (touch && !this.noFx) { this.noFx = true; this.post.lite = true; return; }
        this.top = this.scale; this.scale = Math.max(floor, this.scale - (this.avg > .024 * K ? .14 : .06)); return;
      }
      if (this.fx && !this.noFx) { this.noFx = true; this.post.lite = true; return; }
      if (this.auto !== 'low' && (!touch || this.avg > .022 * K)) { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.scale = .85; this.top = 1; this.noFx = false; this.was = null; this.applyQuality(); this.bake = true; }
      else if (this.auto === 'low' && !this.tiny && this.avg > .021 * K) { this.tiny = true; this.applyQuality(); }
    } else if (this.fastT > 7 && this.fx && this.scale < Math.min(1, this.top - .05)) { this.fastT = 4; this.scale = Math.min(1, this.scale + .03); }
  }
}

try { window.blokfront = new App(); }
catch (e) { console.error(e); $('load')?.classList.remove('on'); const b = $('boot'); if (b) b.hidden = false, b.textContent = 'The 3D view could not start. Turn on hardware acceleration (WebGL) or try another browser.'; }
addEventListener('pagehide', store);

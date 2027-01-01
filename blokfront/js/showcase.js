// Toont het gekozen wapen draaiend in het menu en maakt plaatjes van de echte modellen.
import * as THREE from '../lib/three.module.min.js';
import { gunMesh, gunMats, environment, shade, paintGun } from './guns.js';
import { Character } from './character.js';
import { WEAPONS } from './config.js';
import { setIcons } from './hud.js';

export class Showcase {
  constructor(gl) {
    this.gl = gl; const s = this.scene = new THREE.Scene(); s.environment = environment(gl); this.cam = new THREE.PerspectiveCamera(24, 1, .1, 10); this.pivot = new THREE.Group(); s.add(this.pivot);
    const key = this.key = new THREE.DirectionalLight('#fff3e0', 3.6), rim = new THREE.DirectionalLight('#cfe3ff', 2.4); key.position.set(-.9, 1.4, 1.2); rim.position.set(1.2, .5, -1.4); s.add(key, rim, key.target);
    Object.assign(key.shadow.camera, { left: -.6, right: .6, top: .6, bottom: -.6, near: .1, far: 4 }); key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0012; key.shadow.normalBias = .0015; key.castShadow = true;
  }
  relight() { this.scene.environment = environment(this.gl); }
  set(id, skin, sight, laser, att = {}, lite = false) { paintGun(att.camo); const k = [id, skin, sight, laser, JSON.stringify(att), lite].join(); if (this.k === k) { shade(this.G); return; } this.k = k; this.pivot.clear(); const m = gunMesh(id, skin, sight, laser, att, lite); this.G = m.userData.G; shade(this.G); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()); m.position.sub(c); this.len = b.max.z - b.min.z; this.tall = b.max.y - b.min.y; this.pivot.add(m); }
  aim(yaw, pitch, fit) { this.pivot.rotation.set(0, yaw, 0); const d = Math.max(this.len / fit, this.tall) * .5 / Math.tan(.2094) / Math.min(1, this.cam.aspect) * 1.18; this.cam.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d); this.cam.lookAt(0, 0, 0); for (const m of gunMats()) m.envMapIntensity = 1; }
  // loop wijst naar links, zoals op een voorbeeldfoto
  spin(t, w, h, wide) {
    this.cam.aspect = w / h; this.aim(Math.PI / 2 + Math.sin(t * .55) * .75 + .25, .14 + Math.sin(t * .4) * .1, wide ? .41 * this.cam.aspect * .9 : 1);
    if (wide) this.cam.setViewOffset(w, h, w * .19, 0, w, h); else this.cam.setViewOffset(w, h, 0, h * .27, w, h); this.cam.updateProjectionMatrix();
  }
  // plaatje op transparante achtergrond; mask = wit silhouet voor in het spel
  shoot(id, skin, W = 360, H = 150, a = {}) {
    this.set(id, skin, a.sight, a.laser, a, !!this.lite); const gl = this.gl, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), px = new Uint8Array(W * H * 4); this.cam.clearViewOffset(); this.cam.aspect = W / H; this.aim(Math.PI / 2, 0, 1); const d = Math.max(this.len / (W / H), this.tall) * .5 / Math.tan(.2094) * 1.06; this.cam.position.set(0, 0, d); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix();
    const old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.shadowMap.needsUpdate = true; gl.render(this.scene, this.cam); gl.readRenderTargetPixels(rt, 0, 0, W, H, px); gl.setRenderTarget(null); gl.setClearColor(old, oa); rt.dispose();
    const out = mask => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4, al = px[a + 3]; for (let k = 0; k < 3; k++) im.data[b + k] = mask ? 255 : Math.min(255, 255 * (Math.min(1, px[a + k] / Math.max(1, al) * 1.25)) ** (1 / 2.2)); im.data[b + 3] = al; } g.putImageData(im, 0, 0); return c.toDataURL(); };
    return [out(false), out(true)];
  }
  // head and shoulders of an operator for the shop cards
  portrait(id) {
    this.faces ||= {}; if (this.faces[id]) return this.faces[id]; const c = new Character(id, null, 'wesp', 'staal'); c.setLive(true); for (let i = 0; i < 40; i++) c.pose({ p: new THREE.Vector3(), yaw: Math.PI + .42, pitch: 0, speed: 0, ground: true, alert: false }, .05); c.gun.visible = c.hL.visible = c.hR.visible = false; this.pivot.visible = false; this.scene.add(c.root); this.key.position.set(-.9, 2.6, 1.6); this.key.target.position.set(0, 1.3, 0);
    const W = 240, H = 200, gl = this.gl, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), px = new Uint8Array(W * H * 4), old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(); this.cam.clearViewOffset(); this.cam.aspect = W / H; this.cam.position.set(0, 1.56, 1.75); this.cam.lookAt(0, 1.5, 0); this.cam.updateProjectionMatrix(); for (const m of gunMats()) m.envMapIntensity = 1;
    gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.shadowMap.needsUpdate = true; gl.render(this.scene, this.cam); gl.readRenderTargetPixels(rt, 0, 0, W, H, px); gl.setRenderTarget(null); gl.setClearColor(old, oa); rt.dispose(); this.scene.remove(c.root); this.pivot.visible = true; this.key.position.set(-.9, 1.4, 1.2); this.key.target.position.set(0, 0, 0);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4, al = px[a + 3]; for (let k = 0; k < 3; k++) { const v = px[a + k] / Math.max(1, al) * 1.1; im.data[b + k] = 255 * Math.min(1, v) ** (1 / 2.2); } im.data[b + 3] = al; } g.putImageData(im, 0, 0); return this.faces[id] = cv.toDataURL();
  }
  // the picture on the card of one weapon, with its own parts
  redo(id, skin, a) { this.pics[id] = this.shoot(id, skin, 360, 150, a)[0]; this.k = null; return this.pics[id]; }
  icons(skin, att = {}) { const pic = {}, mask = {}; for (const id in WEAPONS) { [pic[id], mask[id]] = this.shoot(id, skin); if (att[id] && Object.keys(att[id]).length) pic[id] = this.shoot(id, skin, 360, 150, att[id])[0]; } this.k = null; this.pics = pic; setIcons(mask); return pic; }
}

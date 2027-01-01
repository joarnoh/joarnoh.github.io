// Puts the open world together and streams it around the camera.
import * as T from 'three';
import { Roads } from './roads.js';
import { Terrain, Grass } from './terrain.js';
import { Structures } from './structures.js';
import { Forest } from './vegetation.js';
import { Sky } from './sky.js';
import { WORLD } from './landform.js';
import { tick } from './util.js';
import { sunMap, sunlit, SUN, STILL } from './relief.js';
import { N } from './terrain.js';
import { Nordic } from './nordic.js';

export const PLACES = [
  { id: 'park', name: 'Lakeside Motor Park', sub: 'Parking & garages', lot: 0 },
  { id: 'forest', name: 'Granskog Forest', sub: 'Dense pine forest', road: 'forest', at: .30, dir: 1 },
  { id: 'pass', name: 'Storfjell Pass', sub: 'Hairpins', road: 'pass', at: .09, dir: 1 },
  { id: 'summit', name: 'Summit Lookout', sub: 'Mountain view', lot: 1 },
  { id: 'meadow', name: 'Valley Road', sub: 'Open meadows', road: 'valley', at: .10, dir: 1 },
  { id: 'lake', name: 'Stillwater Bridge', sub: 'River crossing', road: 'valley', at: .385, dir: 1 },
  { id: 'hwy', name: 'Ring Highway', sub: 'Long straight', road: 'ring', at: .185, dir: 1 },
  { id: 'bridge', name: 'East Bridge', sub: 'Cable-stayed bridge', road: 'ring', at: .083, dir: 1 },
  { id: 'tunnel', name: 'North Tunnel', sub: 'Through the mountain', road: 'ring', at: .702, dir: 1 },
  { id: 'rest', name: 'Eastgate Rest Area', sub: 'Highway parking', lot: 2 },
  { id: 'havnes', name: 'Havnes', sub: 'Fishing village on the fjord', road: 'fjord', near: [640, 2960], dir: 1 },
  { id: 'church', name: 'Havnes Stave Church', sub: 'Above the fjord', road: 'fjord', near: [-395, 2850], dir: 1 },
  { id: 'fbridge', name: 'Fjordbrua', sub: 'Bridge across the fjord', road: 'south', near: [795, 2935], dir: 1 },
  { id: 'south', name: 'Under the Falls', sub: 'South shore of the fjord', road: 'south', near: [260, 3515], dir: 1 },
  { id: 'light', name: 'Skarvholmen Light', sub: 'Coast road and skerries', road: 'coast', near: [2655, 1420], dir: 1 },
  { id: 'vidda', name: 'Nordvidda', sub: 'Snowy plateau', road: 'vidda', near: [-3145, -1560], dir: 1 },
];

export class World {
  constructor(renderer, scene, tex) { this.r = renderer; this.scene = scene; this.tex = tex; }
  async build(q, progress) {
    this.q = q; const roads = this.roads = new Roads(), t = this.terrain = new Terrain(roads); progress(.03); await tick();
    t.addLot({ id: 'park', road: 'valley', x: 40, z: 1200, side: -1, gap: 9, hw: 62, hd: 27, entries: [-34, 34], rows: [[-26, -20.6], [-7, -1.6], [-1.6, 3.8], [18.6, 24]], garage: true });
    t.addLot({ id: 'summit', road: 'pass', x: 270, z: -1790, side: 1, gap: 7, hw: 24, hd: 11, entries: [0], rows: [[4.6, 10]] });
    t.addLot({ id: 'rest', road: 'ring', x: 2085, z: 900, side: -1, gap: 9, hw: 46, hd: 20, entries: [-28, 28], rows: [[-19, -13.6], [12.6, 18]] });
    await t.build(progress); t.makeHoles(); this.sky = new Sky(this.r, this.scene, this.tex); this.sky.shadows(q.shadow, q.shadowExt); t.initMeshes(this.scene, this.tex, q.lod); progress(.80); await tick();
    this.st = new Structures(this.scene, roads, t, this.tex); let k = 0; for (const _ of this.st.build()) { if (++k % 3 === 0) { progress(.80 + Math.min(.12, k * .0035)); await tick(); } } this.nordic = new Nordic(this); void _g;
    this.forest = new Forest(this.r, this.scene, t, this.st, this.tex, q); progress(.96); await tick(); if (q.grass) { this.grass = new Grass(t, this.tex, q.grass, q.grassR); this.scene.add(this.grass.mesh); } this.blooms(q); this.water();
    for (const p of PLACES) Object.assign(p, this.place(p));
  }
  /** long shadows of mountains and forests for the current sun */
  shade() { const w = this.sky.w; SUN.uEnvU.value.copy(w.zen).lerp(w.hor, .42).lerp(w.cloud, w.cover * .35); SUN.uEnvD.value.copy(w.fog).multiplyScalar(.16); SUN.uSunE.value = this.q.shadow ? this.q.shadowExt : 1; sunMap(this.terrain, N, WORLD, this.sky.u.uDir.value, w.night > .6 ? .5 : Math.max(.55, Math.min(1, w.disc * 1.1)), this.forest); }
  place(p) { const R = this.roads; if (p.lot !== undefined) { const l = this.terrain.lots[p.lot], u = l.entries.length > 1 ? 0 : -8, v = p.lot === 0 ? 11 : p.lot === 2 ? 0 : -3; return { x: l.cx + l.ux * u + l.vx * v, z: l.cz + l.uz * u + l.vz * v, y: l.y, yaw: Math.atan2(l.ux, l.uz) }; } const r = R.by[p.road], i = p.near ? R.nearestOn(r, ...p.near) : Math.floor(p.at * r.n), s = p.dir, lat = -s * (r.type === 'hwy' ? 7 : 1.85); return { x: r.x[i] + r.nx[i] * lat, z: r.z[i] + r.nz[i] * lat, y: r.y[i], yaw: Math.atan2(r.tx[i] * s, r.tz[i] * s) }; }
  setQuality(q) {
    const o = this.q; this.q = q; this.terrain.lodScale = q.lod; if (o.shadow !== q.shadow || o.shadowExt !== q.shadowExt) this.sky.shadows(q.shadow, q.shadowExt); this.forest.dispose(); this.forest = new Forest(this.r, this.scene, this.terrain, this.st, this.tex, q);
    if (this.grass) { this.grass.mesh.removeFromParent(); this.grass.mesh.geometry.dispose(); this.grass.mesh.material.dispose(); this.grass = null; } if (q.grass) { this.grass = new Grass(this.terrain, this.tex, q.grass, q.grassR); this.scene.add(this.grass.mesh); } this.blooms(q); this.shade();
  }
  blooms(q) { if (this.fl) { this.fl.mesh.removeFromParent(); this.fl.mesh.geometry.dispose(); this.fl.mesh.material.dispose(); this.fl = null; } if (q.flowers) { this.fl = new Grass(this.terrain, this.tex, q.flowers, q.grassR * .95, true); this.scene.add(this.fl.mesh); } }
  water() {
    const t = this.tex, m = new T.MeshPhysicalMaterial({ color: 0x0b1a1c, roughness: .07, metalness: 0, specularIntensity: .8, normalMap: t.water_n, normalScale: new T.Vector2(.35, .35), envMapIntensity: .55 }); this.uW = { value: 0 };
    m.onBeforeCompile = s => { sunlit(s); s.uniforms.uT = this.uW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWw=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vWw;').replace('#include <normal_fragment_maps>', 'vec2 q=vWw.xz; vec3 w1=texture2D(normalMap,q*.021+uT*vec2(.008,.004)).xyz*2.-1., w2=texture2D(normalMap,q.yx*.053-uT*vec2(.006,.011)).xyz*2.-1.,w3=texture2D(normalMap,q*.19+uT*.03).xyz*2.-1.; float wd=length(vViewPosition); vec2 wn=(w1.xy+w2.xy*.8+w3.xy*.5*exp(-wd*.02))*.16/(1.+wd*.0016); normal=normalize(mat3(viewMatrix)*vec3(wn.x,1.,wn.y));'); };
    const g = new T.PlaneGeometry(26000, 26000, 1, 1); g.rotateX(-Math.PI / 2); const w = this.waterMesh = new T.Mesh(g, m); w.position.set(0, 0, 0); this.scene.add(w);
  }
  /** hide small things that are too far away to see */
  cull(cam) { const D = this.q.treeFar; for (const m of this.st.group.children) { const g = m.geometry; if (!g) continue; if (m.cc === undefined) { if (!g.boundingSphere) g.computeBoundingSphere(); m.updateMatrix(); m.cc = g.boundingSphere.center.clone().applyMatrix4(m.matrix); m.cr = g.boundingSphere.radius; } const d = m.cc.distanceTo(cam) - m.cr, v = d < Math.min(D * 1.5, Math.max(280, m.cr * (m.cr > 60 ? 40 : 55))); if (v !== m.visible) { m.visible = v; if (d < 330) STILL.dirty = true; } } }
  update(cam, time) { const lc = this.lc ||= new T.Vector3(1e9, 0, 0); if (time - (this.ct ?? -9) > .35 || time < this.ct || lc.distanceToSquared(cam) > 3600) { this.ct = time; lc.copy(cam); this.cull(cam); } this.terrain.update(cam); this.forest.update(cam, time); this.grass?.update(cam, time); this.fl?.update(cam, time); this.uW.value = time; this.nordic.update(cam, time, this.sky.w); }
}
const _g = 0;
/** ground query used by physics: road deck, parking lots or raw terrain */
export function groundAt(w, x, z, y, o) {
  const q = w.roads.query(x, z, y, o); let h = w.terrain.height(x, z), s = 1; // 0 asphalt 1 grass 2 gravel
  const lot = w.terrain.lotAt(x, z); const over = q.road ? Math.abs(q.lat) - q.half : 99; const deck = q.road && (q.road.bridge[q.i] || q.road.tunnel[q.i]);
  if (q.road && (over < .3 || (deck && over < 2.4))) { h = q.h; s = 0; } else if (lot && Math.abs(lot.y - y) < 6) { h = Math.max(lot.y, over < 3 && q.road ? Math.min(h, q.h) : -1e9); s = 0; } else if (over < 3.4) { const t = (over - .0) / 3.4; h = q.h + (h - q.h) * t * t * (3 - 2 * t); s = over < 1 ? 2 : 1; }
  o.gh = h; o.surf = s; o.lot = lot; o.deck = deck; return o;
}

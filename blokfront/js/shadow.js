// The sun shadow of the map itself never changes. It is drawn once and kept; every picture only adds the shadows of what moves.
import * as THREE from '../lib/three.module.min.js';
export class StillShadow {
  constructor(gl) {
    this.gl = gl; this.own = gl.clear; this.mode = ''; const me = this;
    gl.clear = function (...a) { // three.js wipes the shadow map before drawing in it: put the kept picture there instead
      if (me.paste && gl.getRenderTarget() === me.map) { me.copy(me.keep, me.map); return; } me.own.apply(gl, a);
    };
  }
  casters(world) { if (this.world === world) return this.list; this.world = world; this.list = []; world.group.traverse(o => { if (o.isMesh && o.castShadow) this.list.push(o); }); this.mode = ''; return this.list; }
  set(world, on) { const m = on ? 'on' : 'off'; for (const o of this.casters(world)) o.castShadow = on; this.mode = m; }
  before(world, scene, bake) {
    const L = this.casters(world), s = world.sun; if (!s.castShadow) return;
    if (bake || !this.keep || this.map !== s.shadow.map || !s.shadow.map) { this.fresh = true; this.paste = false; if (this.mode !== 'on') this.set(world, true); this.movers = []; scene.traverse(o => { if (o.castShadow && o.isMesh && !L.includes(o)) { o.castShadow = false; this.movers.push(o); } }); }
    else { this.fresh = false; this.paste = true; if (this.mode !== 'off') this.set(world, false); }
  }
  after(world) {
    this.paste = false; if (!this.fresh) return; this.fresh = false; for (const o of this.movers) o.castShadow = true; this.movers = []; const m = world.sun.shadow.map; if (!m) return;
    if (!this.keep || this.keep.width !== m.width) { this.keep?.dispose(); this.keep = new THREE.WebGLRenderTarget(m.width, m.height, { minFilter: m.texture.minFilter, magFilter: m.texture.magFilter }); const old = this.gl.getRenderTarget(); this.gl.setRenderTarget(this.keep); this.own.call(this.gl); this.gl.setRenderTarget(old); }
    this.map = m; this.copy(m, this.keep); this.set(world, false);
  }
  // without live shadows everything keeps casting, for the one time the map is drawn
  off() { if (this.mode === 'off' && this.world) this.set(this.world, true); this.paste = false; if (this.keep) { this.keep.dispose(); this.keep = null; this.map = null; } }
  copy(from, to) {
    const c = this.gl.getContext(), P = this.gl.properties, a = P.get(from).__webglFramebuffer, b = P.get(to).__webglFramebuffer; if (!a || !b) return; const old = this.gl.getRenderTarget();
    c.bindFramebuffer(c.READ_FRAMEBUFFER, a); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, b); c.disable(c.SCISSOR_TEST); c.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, c.COLOR_BUFFER_BIT | c.DEPTH_BUFFER_BIT, c.NEAREST); this.gl.state.bindFramebuffer(c.FRAMEBUFFER, null); this.gl.setRenderTarget(old);
  }
}

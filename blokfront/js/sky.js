// Lucht met zon en wolken, een keer getekend naar een kubus en hergebruikt voor achtergrond en weerspiegeling.
import * as THREE from '../lib/three.module.min.js';
export function makeSky(gl, S, dir, size) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(S.top) }, b: { value: new THREE.Color(S.low) }, g: { value: new THREE.Color(S.glow) }, s: { value: dir }, k: { value: S.clouds ?? .5 }, o: { value: S.over || 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,g,s;uniform float k,o;varying vec3 d;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float f(vec2 p){float v=0.,w=.5;for(int i=0;i<7;i++){v+=w*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;w*=.5;}return v;}
    void main(){vec3 r=normalize(d);float y=max(r.y,0.),q=max(dot(r,s),0.);
      vec3 c=mix(b,a,pow(y,.42));c+=g*(pow(q,5.)*.16+pow(q,40.)*.32+pow(q,400.)*1.1);
      if(r.y>.015){vec2 p=r.xz/(r.y+.13)*1.05;vec2 w=vec2(f(p*.7+4.),f(p*.7+9.))*.8;float v=f(p+w),t=smoothstep(1.-k*.93,1.15-k*.6,v+.06);
        float e=f(p+w+s.xz*.16);float lit=clamp(.62+(v-e)*3.4,0.,1.);vec3 cl=mix(vec3(.5,.55,.63),vec3(1.12,1.08,1.02),lit);cl+=g*pow(q,10.)*.7*(1.-t*.55);
        c=mix(c,cl,t*smoothstep(.015,.2,r.y)*.95);}
      if(o>0.){vec2 p=r.xz/(max(r.y,0.)+.2);float v=f(p*.8+f(p*1.3+2.)*.9),w=f(p*2.2+v*1.5+7.);float m=clamp(v*.95+w*.35-.14,0.,1.);vec3 g1=mix(a,b,m);g1=mix(b*1.02,g1,smoothstep(.0,.32,y));g1+=g*(pow(q,6.)*.34+pow(q,30.)*.35)*(.5+m);c=mix(c,g1,o);}
      if(r.y<0.)c=mix(b,b*vec3(.42,.38,.32),clamp(-r.y*7.,0.,1.));
      gl_FragColor=vec4(c,1.);}`,
  });
  const sc = new THREE.Scene(), box = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 24), m); sc.add(box);
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 20, rt), tm = gl.toneMapping, ac = gl.autoClear; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = true; cc.update(gl, sc); gl.toneMapping = tm;
  const P = new THREE.PMREMGenerator(gl), env = P.fromCubemap(rt.texture); P.dispose(); gl.autoClear = ac; box.geometry.dispose(); m.dispose();
  return { cube: rt.texture, env: env.texture, dispose() { rt.dispose(); env.dispose(); } };
}
// zonneschijf met gloed; vervaagt als er iets voor staat
export function makeSun(dir) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,250,1)'); r.addColorStop(.055, 'rgba(255,252,236,1)'); r.addColorStop(.085, 'rgba(255,238,196,.62)'); r.addColorStop(.3, 'rgba(255,214,150,.2)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter'; g.translate(128, 128); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const e = g.createLinearGradient(0, 0, 120, 0); e.addColorStop(0, 'rgba(255,240,205,.26)'); e.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = e; g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 75 : 120, 0); g.lineTo(0, 3); g.fill(); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, color: new THREE.Color(1.7, 1.6, 1.45) })); s.scale.setScalar(62); s.userData.dir = dir; return s;
}

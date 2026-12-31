// Lucht met zon en wolken, een keer getekend naar een kubus en hergebruikt voor achtergrond en weerspiegeling.
import * as THREE from '../lib/three.module.min.js';
import { skies } from './photos.js';
// a real sky, photographed all round: the sharp picture is what you see, the measured light (small, but with the true brightness) lights the scene.
// The picture is turned until its sun stands where the sun of the map stands.
const SUN = { clear: 215.9, wood: 34, fire: 241.2, winter: 217.3, night: 122.7 }, GAIN = { clear: 1.93, wood: 1.05, fire: 2.64, winter: 3.4, night: 1 };
const lumOf = c => c.r * .21 + c.g * .72 + c.b * .07;
function realSky(gl, S, dir, fog) {
  const P = skies[S.photo], w = 256, h = 128, F = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat, a = new THREE.Color(S.top), b = new THREE.Color(S.low), level = (lumOf(a) * .5 + lumOf(b) * .5) * (S.bright || 1), T = S.tint || [1, 1, 1], sat = S.sat ?? 1;
  for (let i = 0; i < w * h; i++) { const e = 2 ** (P.b[i * 4 + 3] - 128) / 255, r = P.b[i * 4] * e, g = P.b[i * 4 + 1] * e, q = P.b[i * 4 + 2] * e, l = r * .21 + g * .72 + q * .07, j = ((h - 1 - (i / w | 0)) * w + i % w) * 4; F[j] = H((l + (r - l) * sat) * T[0]); F[j + 1] = H((l + (g - l) * sat) * T[1]); F[j + 2] = H((l + (q - l) * sat) * T[2]); F[j + 3] = H(1); }
  const light = new THREE.DataTexture(F, w, h, THREE.RGBAFormat, THREE.HalfFloatType); light.wrapS = THREE.RepeatWrapping; light.magFilter = light.minFilter = THREE.LinearFilter; light.needsUpdate = true;
  const map = new THREE.Texture(P.m); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; map.needsUpdate = true;
  const off = SUN[S.photo] / 360 - Math.atan2(dir.x, -dir.z) / (Math.PI * 2), haze = Math.min(1, 62 / (fog?.[2] || 200)), U = { m: { value: map }, l: { value: light }, off: { value: off }, lv: { value: level }, gn: { value: level * GAIN[S.photo] * (S.show || 1) }, t: { value: new THREE.Vector3(...T) }, sat: { value: sat }, fc: { value: new THREE.Color(fog?.[0] || S.low) }, hz: { value: haze }, gr: { value: b.clone().multiply(new THREE.Color(.42, .38, .32)) }, k: { value: 1 } };
  const vs = 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', head = 'uniform sampler2D m,l;uniform float off,lv,gn,sat,hz,k;uniform vec3 t,fc,gr;varying vec3 d;';
  const lamp = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: vs, fragmentShader: head + 'void main(){vec3 r=normalize(d);vec2 u=vec2(atan(r.x,-r.z)/6.2831853+off,.5+asin(clamp(r.y,-1.,1.))/3.14159265);vec3 c=texture2D(l,u).rgb*lv;c=mix(c,gr,smoothstep(.0,-.12,r.y));gl_FragColor=vec4(c,1.);}' });
  const sc = new THREE.Scene(), ball = new THREE.SphereGeometry(5, 48, 24); sc.add(new THREE.Mesh(ball, lamp)); const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 20, rt), tm = gl.toneMapping, ac = gl.autoClear; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = true; cc.update(gl, sc); gl.toneMapping = tm;
  const G = new THREE.PMREMGenerator(gl), env = G.fromCubemap(rt.texture); G.dispose(); gl.autoClear = ac; lamp.dispose(); light.dispose();
  // what you see: the photo, brighter where film would have burnt out, and swallowed by the haze towards the horizon
  const seen = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: U, vertexShader: vs.replace(';}', ';gl_Position.z=gl_Position.w*.999999;}'), fragmentShader: head + `void main(){vec3 r=normalize(d);float e=asin(clamp(r.y,-1.,1.))*57.29578;float x=atan(r.x,-r.z)/6.2831853+off;vec3 c=textureLod(m,vec2(x,1.-(90.-max(e,-9.8))/100.),0.).rgb;
    float b=max(c.r,max(c.g,c.b));c*=gn*(1.+smoothstep(.82,1.,b)*.9);float g=dot(c,vec3(.21,.72,.07));c=max(vec3(0.),mix(vec3(g),c,sat))*t;
    float h=mix(exp(-max(e,0.)*max(.035,.34-.36*sqrt(hz))),1.,hz*hz*hz)*(.35+.65*hz);c=mix(c,fc,clamp(e<0.?max(h,.35+.65*hz):h,0.,1.));gl_FragColor=vec4(c*k,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(ball, seen); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.scale.setScalar(30); mesh.userData.keep = true; mesh.userData.sky = true;
  return { cube: rt.texture, env: env.texture, mesh, flash: v => { U.k.value = v; }, dispose() { rt.dispose(); env.dispose(); map.dispose(); seen.dispose(); ball.dispose(); } };
}
export function makeSky(gl, S, dir, size, fog) {
  if (skies[S.photo]) return realSky(gl, S, dir, fog);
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

// Sky dome, sun, fog, weather presets and the reflection environment.
import * as T from 'three';
import { lerp, damp } from './util.js';
import { STILL } from './relief.js';

// Height-aware exponential fog for every material in the scene.
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying float vFogY;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth=length(mvPosition.xyz); vFogY=dot(viewMatrix[1].xyz,mvPosition.xyz)+cameraPosition.y;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying float vFogY;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif';
T.ShaderChunk.lights_pars_begin += '\n#define HAS_SUN\n';
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n #ifdef FOG_EXP2\n #ifdef FRAG_VIEW\n float fogD=length(vViewPosition); /* per pixel: exact on very large triangles such as the lake */\n #else\n float fogD=vFogDepth;\n #endif\n float fh=max(.5*(vFogY+cameraPosition.y)-12.,0.); float fogFactor=1.-exp(-fogDensity*fogD*mix(.36,1.22,exp(-fh*.0095)));\n #else\n float fogFactor=0.;\n #endif\n vec3 fogC=fogColor;\n #if defined(HAS_SUN) && defined(FRAG_VIEW)\n #if NUM_DIR_LIGHTS>0\n { float sd=max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.); vec3 sc=directionalLights[0].color; float wm=clamp(1.-sc.b/max(sc.r,.001),0.,1.); float sf=dot(-normalize(vViewPosition),directionalLights[0].direction)*.5+.5; fogC*=mix(vec3(1.),mix(vec3(.76,.88,1.16),vec3(1.24,1.02,.78),smoothstep(.10,.95,sf)),wm); fogC+=sc*(pow(sd,5.)*.05+pow(sd,28.)*.10); }\n #endif\n #endif\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,fogFactor);\n#endif';

// mark fragment shaders that carry the view position, so haze can glow towards the sun
for (const k of ['meshlambert_frag', 'meshstandard_frag', 'meshphysical_frag']) if (T.ShaderChunk[k]) T.ShaderChunk[k] = '#define FRAG_VIEW\n' + T.ShaderChunk[k];
for (const k of ['lambert', 'standard', 'physical']) T.ShaderLib[k].fragmentShader = '#define FRAG_VIEW\n' + T.ShaderLib[k].fragmentShader;
const C = (r, g, b) => new T.Color().setRGB(r, g, b);
export const WEATHER = {
  mist: { label: 'After rain', fog: C(.64, .655, .60), dens: .00105, zen: C(.36, .38, .37), hor: C(.96, .975, .93), cloud: C(.52, .54, .52), cover: .34, sun: C(1, .95, .84), sunI: 2.6, el: 40, az: 62, amb: 2.70, wet: .18, rain: 0, exp: 1.02, night: 0, disc: 0, sat: .74, warm: 1, coat: 1.9 },
  haze: { label: 'Morning haze', fog: C(.47, .535, .585), dens: .00046, zen: C(.13, .245, .42), hor: C(.60, .66, .70), cloud: C(.90, .89, .87), cover: .60, sun: C(1, .83, .60), sunI: 8.6, el: 25, az: 62, amb: 1.75, wet: .05, rain: 0, exp: 1.26, night: 0, disc: .9 },
  over: { label: 'Overcast', fog: C(.50, .525, .52), dens: .00072, zen: C(.40, .45, .49), hor: C(.60, .625, .63), cloud: C(.70, .72, .73), cover: .92, sun: C(1, .95, .86), sunI: 4.2, el: 36, az: 128, amb: 2.2, wet: .06, rain: 0, exp: 1.55, night: 0, disc: .25 },
  clear: { label: 'Clear day', fog: C(.50, .60, .70), dens: .00030, zen: C(.10, .22, .46), hor: C(.50, .62, .74), cloud: C(.95, .95, .96), cover: .42, sun: C(1, .94, .82), sunI: 7.4, el: 40, az: 140, amb: 1.40, wet: 0, rain: 0, exp: 1.02, night: 0, disc: 1 },
  golden: { label: 'Golden hour', fog: C(.68, .52, .38), dens: .00046, zen: C(.17, .26, .43), hor: C(.98, .70, .43), cloud: C(.98, .72, .54), cover: .46, sun: C(1, .66, .36), coat: 1.7, sunI: 14, el: 15, az: 238, amb: 1.85, wet: 0, rain: 0, exp: 1.22, night: 0, disc: 1 },
  rain: { label: 'Rain', fog: C(.30, .33, .35), dens: .00125, zen: C(.17, .19, .21), hor: C(.36, .39, .41), cloud: C(.33, .35, .37), cover: 1.05, sun: C(.8, .87, .95), sunI: .7, el: 50, az: 120, amb: 2.3, wet: 1, rain: 1, exp: 1.7, night: .25, disc: 0 },
  storm: { label: 'Night storm', fog: C(.038, .049, .067), dens: .00150, zen: C(.018, .025, .038), hor: C(.055, .069, .092), cloud: C(.078, .096, .126), cover: 1.3, sun: C(.60, .74, 1), sunI: .8, el: 44, az: 110, amb: 1.25, wet: 1, sheet: 1, rain: 1, heavy: 1, storm: 1, exp: 1.85, night: .95, disc: 0, sat: .90, coat: 4.2 },
  dusk: { label: 'Night drive', fog: C(.030, .040, .062), dens: .00072, zen: C(.012, .018, .042), hor: C(.075, .085, .13), cloud: C(.05, .055, .085), cover: .6, sun: C(.55, .66, 1), sunI: .8, el: 38, az: 60, amb: 1.8, wet: .35, rain: 0, exp: 1.9, night: 1, disc: .5 },
  aurora: { label: 'Northern lights', fog: C(.022, .038, .050), dens: .00040, zen: C(.008, .016, .036), hor: C(.050, .082, .105), cloud: C(.04, .055, .07), cover: .16, sun: C(.55, .72, 1), sunI: 1.15, el: 34, az: 150, amb: 2.0, wet: .22, rain: 0, exp: 2.0, night: 1, disc: .5, aur: 1 },
};

const SKY_FRAG = /* glsl */`
uniform vec3 uZen,uHor,uFog,uCloud,uSun,uDir,uGlow; uniform float uCover,uTime,uDisc,uNight,uEnv,uStorm,uFlash; uniform vec3 uFlashD; uniform sampler2D tNoise; uniform float uAur; varying vec3 vD;
float n(vec2 p){ return texture2D(tNoise,p).r; }
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); float sd=max(dot(d,uDir),0.), wm=clamp(1.-uSun.b/max(uSun.r,.001),0.,1.), sf=dot(d,uDir)*.5+.5; vec3 wt=mix(vec3(1.),mix(vec3(.76,.88,1.16),vec3(1.24,1.02,.78),smoothstep(.10,.95,sf)),wm); vec3 c=mix(uHor*wt,uZen,pow(h,.50));
 c+=uSun*(pow(sd,6.)*.10+pow(sd,60.)*.25)*uDisc; if(d.y>0.){ vec2 p=d.xz/(d.y+.16); vec2 w=vec2(uTime*.0006,uTime*.0003); float f=n(p*.045+w)*.52+n(p*.12-w*1.7)*.28+texture2D(tNoise,p*.33+w*2.).g*.14+texture2D(tNoise,p*.9).b*.06; f=(f-.5)*2.2+.5; float cv=smoothstep(1.-uCover,1.-uCover+.55,f); float lit=n(p*.045+w+uDir.xz*.02)*.52+.24; vec3 cc=uCloud*mix(vec3(1.),wt,.6)*(.72+.55*smoothstep(.75,.25,lit))+uSun*pow(sd,10.)*.35*uDisc; if(uStorm>.5){ float b=n(p*.052+w*5.)*.56+n(p*.13-w*8.)*.26+texture2D(tNoise,p*.31+w*11.).g*.12+texture2D(tNoise,p*.8).b*.06; b=clamp((b-.5)*2.3+.5,0.,1.); cc=uCloud*(.24+1.45*b*b)*mix(vec3(.86,.95,1.12),vec3(1.06,1.02,.96),b); cv=1.; float fl=uFlash*(.25+2.2*pow(max(dot(d,uFlashD),0.),6.)); cc+=vec3(.75,.86,1.1)*fl*(.25+.9*b); } c=mix(c,cc,cv*smoothstep(0.,.14,d.y)); c+=uSun*smoothstep(.99965,.9998,sd)*14.*uDisc*(1.-cv*.93);
  if(uAur>.01&&d.y>.04){ vec3 au=vec3(0.); for(int i=0;i<12;i++){ float hh=1.+(float(i)+fract(sin(dot(d.xy*713.,vec2(12.98,78.23)))*43758.5))*.085; vec2 q=d.xz/(d.y+.10)*hh; q=mat2(.80,-.60,.60,.80)*q; float wv=(n(q*.022+vec2(uTime*.0022,0.))-.5)*5.2+(n(q*.07-vec2(uTime*.0035,.3))-.5)*1.3; float s0=abs(fract((q.y+wv)*.17+.5)-.5)*2.; float ray=.45+1.1*texture2D(tNoise,vec2(q.x*.10+wv*.05,uTime*.004)).b; float k=exp(-s0*s0*26.)*ray*smoothstep(.30,.52,n(q*.013+vec2(.2,uTime*.0011))); float f=float(i)/12.; au+=mix(vec3(.10,1.,.42),vec3(.42,.16,.85),smoothstep(.25,1.,f))*k*(1.-f*.72); } c+=au*uAur*.12*smoothstep(.04,.22,d.y)*(1.-cv*.75); }
  if(uNight>.6){ vec2 q=floor(d.xz/(d.y+.3)*220.); float s=fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); c+=vec3(.8,.9,1.)*step(.9975,s)*(1.-cv)*smoothstep(.05,.3,d.y)*fract(s*913.)*.5; } }
 c=mix(uFog*wt+uGlow*(pow(sd,5.)*.05+pow(sd,28.)*.10),c,smoothstep(-.01,.17,d.y));
 if(uEnv>.5){ float a=atan(d.x,d.z)*3.; float ht=.055+.05*n(vec2(a*.11,.3))+.03*n(vec2(a*.9,.7)); vec3 gr=uFog*vec3(.10,.105,.09); c=mix(c,uFog*vec3(.13,.155,.11),smoothstep(ht+.03,ht,d.y)); c=mix(c,gr,smoothstep(.01,-.06,d.y)); }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export class Sky {
  constructor(renderer, scene, tex) {
    this.r = renderer; this.scene = scene; this.tex = tex; const u = this.u = { uZen: { value: C(0, 0, 0) }, uHor: { value: C(0, 0, 0) }, uFog: { value: C(0, 0, 0) }, uCloud: { value: C(0, 0, 0) }, uSun: { value: C(0, 0, 0) }, uDir: { value: new T.Vector3(0, 1, 0) }, uGlow: { value: C(0, 0, 0) }, uCover: { value: .5 }, uTime: { value: 0 }, uDisc: { value: 1 }, uNight: { value: 0 }, uEnv: { value: 0 }, uStorm: { value: 0 }, uAur: { value: 0 }, uFlash: { value: 0 }, uFlashD: { value: new T.Vector3(0, 1, 0) }, tNoise: { value: tex.noise } };
    const mk = (env) => new T.ShaderMaterial({ uniforms: env ? { ...u, uEnv: { value: 1 } } : u, side: T.BackSide, depthWrite: false, depthTest: !env, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: SKY_FRAG });
    const g = new T.SphereGeometry(10, 48, 32); this.dome = new T.Mesh(g, mk(false)); this.dome.frustumCulled = false; this.dome.renderOrder = 10; /* drawn after everything solid, so hidden sky costs nothing */ scene.add(this.dome);
    this.envScene = new T.Scene(); const em = mk(true); em.vertexShader = 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'; this.envScene.add(new T.Mesh(g, em));
    scene.fog = new T.FogExp2(0xffffff, .001); this.sun = new T.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; scene.add(this.sun, this.sun.target); this.hemi = new T.HemisphereLight(0xffffff, 0x445533, 1); scene.add(this.hemi);
    this.pm = new T.PMREMGenerator(renderer);
  }
  /** Shadows of everything that stands still are drawn once and kept; each frame only the cars are drawn on top of that. */
  still(moving) {
    const sm = this.r.shadowMap, draw = sm.render, sun = this.sun, sh = sun.shadow, fixed = new T.Object3D(), mov = new T.Object3D(), at = new T.Vector3(1e9, 0, 0), dir = new T.Vector3();
    const copy = this.copy = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ side: T.DoubleSide })); copy.castShadow = true; copy.frustumCulled = false; const cm = copy.customDepthMaterial = new T.ShaderMaterial({ depthFunc: T.AlwaysDepth, uniforms: { t: { value: null } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: '#include <packing>\nuniform sampler2D t; void main(){ vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0); gl_FragColor=c; gl_FragDepth=min(unpackRGBAToDepth(c),1.); }' });
    sm.render = (lights, scene, camera) => {
      if (lights.length !== 1 || lights[0] !== sun || this.noCache) return draw.call(sm, lights, scene, camera); const list = moving();
      if (STILL.dirty || !this.kept || !at.equals(sun.position) || !dir.equals(this.u.uDir.value)) { STILL.dirty = false; STILL.n++; at.copy(sun.position); dir.copy(this.u.uDir.value); fixed.children = scene.children.filter(o => !list.includes(o)); const m = sh.map; sh.map = this.kept; draw.call(sm, lights, fixed, camera); this.kept = sh.map; sh.map = m; }
      cm.uniforms.t.value = this.kept.texture; mov.children = [copy, ...list]; draw.call(sm, lights, mov, camera); fixed.children = mov.children = [];
    };
  }
  shadows(size, ext) { const s = this.sun.shadow; this.ext = ext; this.sun.castShadow = size > 0; this.kept?.dispose(); this.kept = null; STILL.dirty = true; if (!size) return; s.mapSize.set(size, size); s.map?.dispose(); s.map = null; Object.assign(s.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 420 }); s.camera.updateProjectionMatrix(); s.bias = -.0006; s.normalBias = .05; s.radius = 2.5; }
  set(name) {
    const w = this.w = WEATHER[name] || WEATHER.mist; this.name = name; const u = this.u; u.uZen.value.copy(w.zen); u.uHor.value.copy(w.hor); u.uFog.value.copy(w.fog); u.uCloud.value.copy(w.cloud); u.uSun.value.copy(w.sun); u.uCover.value = w.cover; u.uDisc.value = w.disc; u.uGlow.value.copy(w.sun).multiplyScalar(w.sunI); u.uNight.value = w.night; u.uStorm.value = w.storm ? 1 : 0; u.uAur.value = w.aur || 0; u.uFlash.value = 0; const e = w.el * Math.PI / 180, a = w.az * Math.PI / 180; u.uDir.value.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    this.scene.fog.color.copy(w.fog); this.scene.fog.density = w.dens; this.sun.color.copy(w.sun); this.sun.intensity = w.sunI; this.hemi.color.copy(w.zen).lerp(w.hor, .5).lerp(C(1, 1, 1), .15); this.hemi.groundColor.setRGB(w.fog.r * .34, w.fog.g * .36, w.fog.b * .26); this.hemi.intensity = w.amb * 1.35; this.tex.uWet.value = w.wet;
    const o = this.env; this.env = this.pm.fromScene(this.envScene, .0, .1, 100); this.scene.environment = this.env.texture; this.scene.environmentIntensity = w.night > .6 ? 1.1 : 1.0; o?.dispose();
  }
  update(p, time) { this.u.uTime.value = time; const d = this.u.uDir.value, s = this.ext * 2 / (this.sun.shadow.mapSize.x || 1024); const X = this.sx ||= new T.Vector3(), Y = this.sy ||= new T.Vector3(); X.set(0, 1, 0).cross(d).normalize(); Y.copy(d).cross(X); const gd = this.gd ||= new T.Vector3(), g = this.cell ||= new T.Vector3(1e9, 0, 0), G = Math.max(1, Math.round(4.5 / s)) * s, D = 6, x = X.dot(p), y = Y.dot(p), z = d.dot(p); if (Math.abs(x - g.x) > G * .6 || Math.abs(y - g.y) > G * .6 || Math.abs(z - g.z) > D * .6 || !d.equals(gd)) { gd.copy(d); g.set(Math.round(x / G) * G, Math.round(y / G) * G, Math.round(z / D) * D); } const a = g.x, b = g.y, c = g.z; /* moves in whole steps of the light's own grid: shadows stay put while driving */ this.sun.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(d, c); this.sun.position.copy(this.sun.target.position).addScaledVector(d, 200); this.sun.target.updateMatrixWorld(); }
}

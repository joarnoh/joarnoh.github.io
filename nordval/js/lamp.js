// Lamps with a real inside: the surface is the smooth outer glass. The view ray is bent as it enters, travels to a moulded prism
// reflector a few centimetres deeper, and meets the light source there: single LEDs behind a diffuser, or one hot filament bulb.
import * as T from 'three';

/** M: uniform with the matrix from the mesh to car space in metres (meshes are stored in packed units)
 *  o.led: LED pitch in metres (0 = bulbs), o.bulbs: [x,y,radius] per bulb (mirrored left/right), o.deep: depth behind the glass, o.rib: pitch of the moulded ribs */
export function lampShell(s, o = {}, lit = true, M) {
  const B = (o.bulbs || []).slice(0, 4), b = B.concat(Array(4 - B.length).fill([9, 9, 1])).map(a => new T.Vector3(...a));
  s.uniforms.uLa = { value: new T.Vector4(o.led ?? .013, o.deep ?? .016, o.rib ?? .0065, lit ? 1 : 0) }; s.uniforms.uLm = M; s.uniforms.uLb = { value: b };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLv,vLp; uniform mat4 uLm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp=(uLm*vec4(position,1.)).xyz; vLv=vLp-(uLm*inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
    varying vec3 vLv,vLp; uniform vec4 uLa; uniform vec3 uLb[4]; float lpG=1.,lpH=0.,lpF=1.;`)
    .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
    { vec3 N=normalize(vRm),V=normalize(vLv); if(dot(N,V)>0.) N=-N; lpF=-dot(N,V); vec3 R=refract(V,N,.667); vec3 P=vLp+R*uLa.y/max(-dot(R,N),.35);
      vec2 q=vec2(abs(P.x)-P.z,P.y); vec3 A=normalize(cross(vec3(0.,1.,0.),N)+1e-5),C=cross(N,A);
      /* prism reflector: little pyramids that each mirror another part of the surroundings */
      vec2 c=q/uLa.z,f=fract(c)-.5; float fw=max(fwidth(c.x),fwidth(c.y)),near=1.-smoothstep(.28,.8,fw); vec2 t=abs(f.x)>abs(f.y)?vec2(sign(f.x),0.):vec2(0.,sign(f.y));
      vec3 tl=normalMatrix*(A*t.x+C*t.y); normal=normalize(normal+tl*.42*near); float ridge=smoothstep(.0,.10,abs(abs(f.x)-abs(f.y)))*.5+.5;
      if(uLa.x>0.){ vec2 g=q/uLa.x; float w=max(fwidth(g.x),fwidth(g.y)),nr=1.-smoothstep(.35,.95,w); g=fract(g)-.5; float d=dot(g,g); lpH=mix(.18,exp(-d*26.),nr); lpG=mix(1.,.50+1.05*exp(-d*7.),nr); }
      else { float a=0.,h=0.; for(int i=0;i<4;i++){ vec2 e=(vec2(abs(P.x),P.y)-uLb[i].xy)/uLb[i].z; float d=dot(e,e); a+=1./(1.+d*3.2); h+=exp(-d*9.); } lpG=.20+1.25*a*a; lpH=h; }
      lpG*=mix(1.,.72+.36*ridge+.10*t.x*V.x,near)*(.45+.55*lpF); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n    totalEmissiveRadiance*=lpG; if(uLa.w>.5) totalEmissiveRadiance+=emissive.r*vec3(.62,.17,.07)*lpH*(uLa.x>0.?.55:1.3)*dot(totalEmissiveRadiance,vec3(.5));');
}

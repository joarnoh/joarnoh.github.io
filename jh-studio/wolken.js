/* Lucht, wolken en omgevingslicht. Gebruikt door de hoofdpagina en de prijzenpagina. */
window.JHWOLK=(()=>{
const GEM=`precision highp float;uniform vec2 uZon;uniform float uT,uSlK,uSlS,uSlO;const float uWk=.20;uniform vec2 uRes;
vec3 toon(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 hemel(float e){vec3 h=vec3(.150,.150,.152),m=vec3(.046,.047,.049),t=vec3(.010,.010,.011);return mix(mix(h,m,smoothstep(-.02,.17,e)),t,smoothstep(.06,.58,e));}
vec3 wolkKleur(vec3 s){s*=s;float l=(s.r*uZon.x+s.g*uZon.y)*2.75;return l*uWk*vec3(1.,.985,.96)+s.b*vec3(.040,.041,.043);}
/* rustige schaduw achter tekst */
vec3 sluier(vec3 c,vec2 p){float x=uSlK>0.?p.x:1.-p.x;float a=uSlO>.5?smoothstep(.40,.72,p.y):smoothstep(.66,.12,x);a*=uSlS;return mix(c,c*vec3(.30)+vec3(.004),a);}
`;
const LUCHT=GEM+`varying vec2 v;uniform sampler2D tZ,tM,tR;uniform float uPi,uYa,uFo,uAsp;uniform vec2 uOff;
void main(){vec2 q=(v*2.-1.)*tan(uFo*.5)*vec2(uAsp,1.);vec3 d=normalize(vec3(q,-1.));float c=cos(uPi),s=sin(uPi);d=vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);float cy=cos(uYa),sy=sin(uYa);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  float e=asin(clamp(d.y,-1.,1.));vec3 col=hemel(e);col+=vec3(1.,.96,.90)*.075*pow(max(0.,dot(d,normalize(vec3(.80,.42,-.42)))),7.);
  float w=dot(d,vec3(0.,-.10453,-.99452));vec2 p=vec2(d.x,dot(d,vec3(0.,.99452,-.10453)))/w;vec2 u=.5+.5*p/(.24008*vec2(2.6667,1.));
  if(w>0.&&u.y<1.){u.x=1.-abs(1.-mod(u.x+2.,2.));u.y=max(u.y,.003);
    float k=exp(-texture2D(tM,u).g*3.4);vec2 r=texture2D(tR,u*vec2(5.,2.)+vec2(uT*.004,uT*.002)).rg-.5;vec2 r2=texture2D(tR,u*vec2(13.,5.)-vec2(uT*.006,0.)).rg-.5;
    vec2 u2=clamp(u+uOff*(.15+k)+(r*.0042+r2*.0016)*(.35+k),vec2(.001,.003),vec2(.999,.9985));
    vec3 m=texture2D(tM,u2).rgb;float a=max(smoothstep(.03,.97,m.r),smoothstep(-.035,-.075,e))*smoothstep(1.,.985,u.y);vec3 wk=wolkKleur(texture2D(tZ,u2).rgb);wk=mix(wk,vec3(.115,.115,.117),(1.-exp(-m.g*m.g*1.1))*.62);col=mix(col,wk,a);}
  col=toon(sluier(col,v)*.95);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.008;gl_FragColor=vec4(col,1.);}`;
const PLUIS=GEM+`varying vec2 v;varying float vz;uniform sampler2D tK,tR;uniform float uO,uB,uF;uniform vec2 uS;
void main(){vec2 u=v;if(uF>.5)u.x=1.-u.x;vec2 r=texture2D(tR,u*vec2(1.3,.9)+uS+uT*.006).rg-.5;u+=r*.022;float bias=uB*4.2;vec4 t=texture2D(tK,u,bias);if(t.a*uO<.004)discard;
  vec3 c=wolkKleur(t.rgb);if(uF>.5)c=wolkKleur(vec3(t.g,t.r,t.b));float ver=smoothstep(60.,340.,vz);c=mix(c,vec3(.105,.105,.107),ver*.42);c=sluier(c,gl_FragCoord.xy/uRes);gl_FragColor=vec4(toon(c*.95),smoothstep(0.,1.,t.a)*uO);}`;
const OMG=GEM+`varying vec3 r;uniform sampler2D tE,tEm;void main(){vec3 d=normalize(r);float e=asin(clamp(d.y,-1.,1.));vec2 u=vec2(fract(atan(d.x,-d.z)/6.28318+.5),e/3.14159+.5);vec3 c=hemel(e)*1.05;float a=texture2D(tEm,u).r;c=mix(c,wolkKleur(texture2D(tE,u).rgb)*2.6,smoothstep(.02,.98,a))+vec3(.03);
  c+=vec3(7.,6.7,6.2)*smoothstep(.90,.985,dot(d,normalize(vec3(-.62,.70,.34))));c+=vec3(10.,9.3,8.2)*smoothstep(.93,.99,dot(d,normalize(vec3(.86,.46,.26))));float az=atan(d.x,d.z);c*=mix(1.,mix(.42,1.7,smoothstep(-.14,.40,d.y+.16*d.x)),smoothstep(-.1,.6,d.z));c+=vec3(3.6,3.6,3.7)*smoothstep(.20,.05,abs(az-.52))*smoothstep(-.35,.1,d.y)*smoothstep(.95,.6,d.y);c+=vec3(2.6,2.7,2.9)*smoothstep(.16,.05,abs(az+.70))*smoothstep(-.3,.1,d.y)*smoothstep(.9,.5,d.y);gl_FragColor=vec4(c,1.);}`;
return{GEM,LUCHT,PLUIS,OMG}})();

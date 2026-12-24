/* lucht.js: hemel (echte Rayleigh/Mie-verstrooiing plus volumetrische wolken), eenmalig berekend in een textuur,
   en de naadloze texturen voor rimpels en schuim. */
{
const L={}; window.Lucht=L;
const q=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
const dir=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return q(Math.cos(el)*Math.cos(az),Math.sin(el),-Math.cos(el)*Math.sin(az))};
// az: 0 = recht vooruit (+x), 90 = achter de golf (-z)
L.TIJD={
 ochtend:{sun:dir(58,17),sunCol:[5.6,4.7,3.6],amb:[.50,.66,.86],deep:[.004,.050,.066],scat:[.020,.36,.33],expo:1.0,cover:.37,haze:.00042,I:21,mie:1.0},
 middag:{sun:dir(66,50),sunCol:[6.6,6.3,5.7],amb:[.50,.74,1.02],deep:[.003,.060,.105],scat:[.015,.38,.42],expo:.82,cover:.35,haze:.00026,I:20,mie:.6},
 avond:{sun:dir(38,5.5),tint:[1.16,.88,.80],sunCol:[6.6,2.75,.95],amb:[.50,.44,.60],deep:[.008,.032,.052],scat:[.075,.21,.185],expo:1.05,cover:.42,haze:.00050,I:26,mie:1.5}
};
const VS=`out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const NOISE=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
const SKY=`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform vec3 sun;uniform float cover,I,mieK;uniform vec3 sunC,amb,tint;${NOISE}
const float R0=6360e3,R1=6420e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 atm(vec3 d){vec3 org=vec3(0,R0+60.,0);float bM=9e-6*mieK;float t1=rs(org,d,R1).y;const int N=20;float ds=t1/float(N);
 vec3 sR=vec3(0),sM=vec3(0);float oR=0.,oM=0.;float mu=dot(d,sun);float pR=.0597*(1.+mu*mu);const float g=.77;float pM=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 float tp=0.;for(int i=0;i<N;i++){float f=float(i+1)/float(N);float tn=t1*f*f;float st=tn-tp;vec3 p=org+d*(tp+tn)*.5;tp=tn;float h=length(p)-R0;float hr=exp(-h/8000.)*st,hm=exp(-h/1200.)*st;oR+=hr;oM+=hm;
  float tl=rs(p,sun,R1).y/8.;float lR=0.,lM=0.;for(int j=0;j<8;j++){vec3 q=p+sun*(float(j)+.5)*tl;float hh=max(length(q)-R0,0.);lR+=exp(-hh/8000.)*tl;lM+=exp(-hh/1200.)*tl;}
  vec3 oz=vec3(.65e-6,1.88e-6,.085e-6)*(oR+lR)*.9;
  vec3 T=exp(-(bR*(oR+lR)+bM*1.1*(oM+lM)+oz));sR+=T*hr;sM+=T*hm;}
 vec3 c=I*(sR*bR*pR+sM*bM*pM);return c+I*sR*bR*.022;}
float dens(vec3 p,int n){float h=(p.y-1100.)/1500.;if(h<0.||h>1.)return 0.;float b=smoothstep(0.,.12,h)*smoothstep(1.,.35,h);
 float big=vn(vec3(p.xz*.00011,3.));vec3 q=p*vec3(.00052,.00075,.00052);float f=fb(q+vec3(7.,0.,big),n);
 return max(0.,(f-(1.-cover*(.62+.55*big))+.06)*b*4.5-.12*(1.-b));}
void main(){float el=pow(u.y,1.6667)*1.5707963;float az=(u.x-.5)*6.2831853;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 dd=normalize(vec3(d.x,max(d.y,.012),d.z));vec3 c=atm(dd);{float hz=exp(-dd.y*9.);float lum=dot(c,vec3(.3,.5,.2));float mu=max(dot(d,sun),0.);c=mix(c,(amb*vec3(.80,.90,1.)*.62+sunC*.035*(1.+2.*pow(mu,3.)))*.5+c*.45,hz*.75);c*=mix(vec3(1),tint,exp(-dd.y*2.2));}
 // hoge sluierbewolking
 {float t=7800./(dd.y+.05);vec2 p=dd.xz*t*.00009;vec2 w=vec2(fb(vec3(p*.9,1.),4),fb(vec3(p*.9,9.),4));float s=fb(vec3(p*vec2(.9,3.6)+w*2.6,4.),6);
  float a=smoothstep(.50,.80,s)*.34*smoothstep(.02,.16,dd.y);float mu=max(dot(d,sun),0.);vec3 cc=sunC*(.085+.32*pow(mu,14.))+amb*.45;c=mix(c,cc,a);}
 if(d.y>.012){float t0=1100./d.y,t1=min(2600./d.y,60000.);t0=min(t0,60000.);const int N=44;float ds=(t1-t0)/float(N);float T=1.;vec3 S=vec3(0);
  float mu=dot(d,sun);float ph=.35+.9*pow(max(mu,0.),6.)+2.4*pow(max(mu,0.),40.);float j=h13(vec3(gl_FragCoord.xy,1.));float first=-1.;
  for(int i=0;i<N;i++){vec3 p=vec3(0,0,0)+d*(t0+ds*(float(i)+j));float r=dens(p,6);if(r>.001){if(first<0.)first=t0+ds*float(i);float l=0.;for(int k=1;k<6;k++)l+=dens(p+sun*float(k*k)*26.,4)*float(2*k-1)*26.;
    float e=r*min(ds,160.)*.030;float a=1.-exp(-e);float hh=clamp((p.y-1100.)/1500.,0.,1.);
    float bl=exp(-l*.030)+.32*exp(-l*.007);vec3 cc=sunC*bl*ph*.52*(1.-.55*exp(-r*9.))+amb*(.30+.62*hh);S+=T*a*cc;T*=1.-a;if(T<.01)break;}}
  float far=first>0.?exp(-first/26000.):1.;float al=(1.-T)*far*smoothstep(.012,.06,d.y);if(T<1.)c=mix(c,S/max(1.-T,1e-3),al);}
 o=vec4(max(c,0.),1.);}`;
const RIP=`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;float h1(float n){return fract(sin(n*91.345)*47453.5453);}
void main(){float h=0.;vec2 g=vec2(0);for(int i=0;i<64;i++){float f=float(i);float k=2.+pow(h1(f+1.),1.7)*44.;float a=(h1(f+7.3)-.5)*3.6+1.5708;vec2 n=floor(vec2(cos(a),sin(a))*k+.5);float l=max(length(n),1.);
 float A=.55/pow(l,1.45);float p=6.2831853*(dot(n,u)+h1(f+3.7));float s=sin(p),c=cos(p);float e=exp(s*.9-.55);h+=A*(e-.75);g+=A*e*.9*c*n*6.2831853;}
 o=vec4(g*.16,h,1.);}`;
const FOAM=`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;
vec2 h2(vec2 p,float P){p=mod(p,P);vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float n2(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i,P).x,h2(i+vec2(1,0),P).x,f.x),mix(h2(i+vec2(0,1),P).x,h2(i+vec2(1,1),P).x,f.x),f.y);}
float f2(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n2(p+float(i)*3.,P);p*=2.;P*=2.;a*=.5;}return s;}
vec2 wo(vec2 p,float P){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 r=g+h2(i+g,P)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
void main(){vec2 w=vec2(f2(u*4.,4.),f2(u*4.+11.,4.))-.5;vec2 w2=vec2(f2(u*16.,16.),f2(u*16.+7.,16.))-.5;vec2 p=u+w*.16+w2*.035;
 vec2 a=wo(p*7.,7.),b=wo(p*17.,17.),c=wo(p*43.,43.);
 float e1=1.-smoothstep(.0,.34,a.y-a.x),e2=1.-smoothstep(0.,.42,b.y-b.x),e3=1.-smoothstep(0.,.5,c.y-c.x);
 float big=f2(u*5.+3.,5.);float lace=max(e1*.95,e2*.72*smoothstep(.30,.62,big+.1));lace=max(lace,e3*.42*smoothstep(.4,.7,big));lace=lace*(.62+.55*f2(u*22.,22.))+(big-.5)*.55;
 float fl=0.,am=.5;float P=6.;vec2 q=u*6.+w*1.2;for(int i=0;i<6;i++){float r=1.-wo(q,P).x;fl+=am*r*r;q=q*2.+5.;P*=2.;am*=.5;} // bloemkoolschuim
 vec2 bb=wo(u*90.,90.);float bub=smoothstep(.55,.1,bb.x);
 o=vec4(clamp(lace,0.,1.),clamp(fl*1.25,0.,1.),bub,clamp((f2(u*3.+9.,3.)-.5)*1.7+.5,0.,1.));}`;
L.quad=function(){const s=new THREE.Scene(),c=new THREE.Camera(),m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));m.frustumCulled=false;s.add(m);
  return(r,mat,rt)=>{m.material=mat;r.setRenderTarget(rt||null);r.render(s,c);}}();
L.mat=(fs,un)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:fs,uniforms:un||{},depthTest:false,depthWrite:false});
L.NOISE=NOISE;
L.textures=function(r,lo){
  const T=(w,h,f,wrap)=>new THREE.WebGLRenderTarget(w,h,{type:f,format:THREE.RGBAFormat,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,wrapS:wrap,wrapT:wrap,depthBuffer:false,anisotropy:lo?2:8});
  const rip=T(512,512,THREE.HalfFloatType,THREE.RepeatWrapping),fo=T(1024,1024,THREE.UnsignedByteType,THREE.RepeatWrapping);
  L.quad(r,L.mat(RIP),rip);L.quad(r,L.mat(FOAM),fo);r.setRenderTarget(null);L.rip=rip.texture;L.foam=fo.texture;
  const W=lo?2048:4096;L.skyRT=new THREE.WebGLRenderTarget(W,W/4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.ClampToEdgeWrapping,depthBuffer:false});L.sky=L.skyRT.texture;
};
/* in stroken bakken, zodat ook een telefoon niet vastloopt */
L.bake=async function(r,naam,stap){const t=L.TIJD[naam];
  const m=L.mat(SKY,{sun:{value:t.sun},cover:{value:t.cover},I:{value:t.I},mieK:{value:t.mie},sunC:{value:new THREE.Vector3(...t.sunCol)},amb:{value:new THREE.Vector3(...t.amb)},tint:{value:new THREE.Vector3(...(t.tint||[1,1,1]))}});
  const rt=L.skyRT,n=12;rt.scissorTest=true;r.autoClear=false;rt.texture.generateMipmaps=false;
  for(let i=0;i<n;i++){const y0=Math.floor(rt.height*i/n),y1=Math.floor(rt.height*(i+1)/n);rt.scissor.set(0,y0,rt.width,y1-y0);if(i===n-1)rt.texture.generateMipmaps=true;L.quad(r,m,rt);r.setRenderTarget(null);if(stap)await stap((i+1)/n)}
  rt.scissorTest=false;m.dispose()};
/* GLSL om de hemel te lezen */
L.GLSL=`uniform sampler2D skyT;vec3 sky(vec3 d,float l){return textureLod(skyT,vec2(atan(d.z,d.x)*.15915494+.5,pow(asin(clamp(d.y,0.0001,1.))*.63661977,.6)),l).rgb;}`;
}

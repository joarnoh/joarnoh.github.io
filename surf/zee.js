/* zee.js: het water. Een doorlopende reeks golven (stroken uit golf.js) die op een schuin rif breken, met lichtverstrooiing door de dunne lip,
   Fresnel-spiegeling, zonneglinstering, meestromende rimpels en schuim. */
{
const Z={}; window.Zee=Z;
const COMMON=`
float ssm(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float gh(float d){return (1.-.62*ssm(3.,42.,d))*(1.-.42*(1.-ssm(-16.,-3.2,d)))*(1.-.45*(1.-ssm(-160.,-16.,d)));}
/* zon achter de golf: ligt dit punt in de schaduw van de golf? P in golfhoogtes */
float gsh(vec3 P,vec3 s){if(s.z>-.05)return 1.;float zz=max(P.z,0.)/-s.z;float y=P.y+zz*s.y;float h=gh(P.x+zz*s.x);return max(ssm(h-.10,h+.16,y),1.-ssm(.0,.25,P.z));}`;
Z.COMMON=COMMON;
/* waar breekt een golf waarvan de top op z ligt? Het rif loopt schuin, dus het breekpunt schuift opzij. */
const RIF=`float xbz(float z){return R*z+2.4*sin(z*.05)-420.*(1.-ssm(-260.,-50.,z));}`;
Z.U={H:{value:4},t:{value:0},c:{value:9},HL:{value:40},R:{value:.9},zend:{value:0},sun:{value:new THREE.Vector3(0,1,0)},sunC:{value:new THREE.Vector3()},amb:{value:new THREE.Vector3()},deep:{value:new THREE.Vector3()},scat:{value:new THREE.Vector3()},
  haze:{value:.0004},skyT:{value:null},rip:{value:null},foamT:{value:null},trail:{value:null},surf:{value:new THREE.Vector4(0,0,0,0)},surfN:{value:new THREE.Vector3(0,1,0)},cam:{value:new THREE.Vector3()},wind:{value:1}};
const CHOP=`
vec3 chop(vec2 p,float t){ // x,z in meter -> hoogte en helling
 vec3 r=vec3(0);
 #define W(dx,dz,k,a,w) {float ph=dot(vec2(dx,dz),p)*k-t*w;r+=vec3(a*sin(ph),vec2(dx,dz)*k*a*cos(ph));}
 W(.28,.96,.21,.17,1.43) W(-.35,.937,.37,.085,1.9) W(.62,.785,.61,.045,2.44) W(-.80,.60,.93,.026,3.0)
 return r;}`;
Z.chop=function(x,z,t){let y=0;const W=(dx,dz,k,a,w)=>{y+=a*Math.sin((dx*x+dz*z)*k-t*w)};W(.28,.96,.21,.17,1.43);W(-.35,.937,.37,.085,1.9);W(.62,.785,.61,.045,2.44);W(-.80,.60,.93,.026,3.0);return y};
const VS=`precision highp float;
in vec4 q1;in vec3 q2;centroid out vec3 vW,vN,vP;centroid out vec4 vQ;centroid out vec3 vR;centroid out float vM;
uniform float H,HL,zi,xb,af,vlak,t,c;uniform sampler2D foamT;${CHOP}
void main(){vec3 P;vec3 N=normal;float foamW=q2.z*af,lip=q2.y;
 if(vlak>.5){P=position;P.z+=zi;vM=P.z;vP=vec3(60.,0.,5.);}
 else{float az=abs(position.z);float zm=az<3.?az*H:3.*H+(az-3.)*(HL-3.*H)/7.;P=vec3(xb+position.x*H,position.y*H*af,zi+sign(position.z)*zm);vM=P.z-q1.w*H;vP=vec3(position.x,position.y*af,position.z);N=normalize(vec3(N.x*af,N.y,N.z*af));
  float wx=P.x;
  if(lip>.02){float n=textureLod(foamT,vec2(wx*.021,.37),4.).a-.5,n2=textureLod(foamT,vec2(wx*.055,.71),3.).g-.45;float l=lip*lip*smoothstep(.10,.55,position.y);P.z+=H*l*(n*.30+n2*.10);P.y+=H*l*(n*.20+n2*.12)*(1.-foamW);}
  if(foamW>.01){vec2 p=vec2(wx,(position.z*.8-position.y*1.1)*H+t*1.9);float a=textureLod(foamT,p*.043+vec2(0.,t*.013),3.4).g,b=textureLod(foamT,p*.12-vec2(t*.021,t*.03),2.6).g;
   P+=normalize(N+vec3(0,.35,.15))*H*foamW*((a-.42)*.40+(b-.42)*.12+(textureLod(foamT,p*.028+t*.007,3.).a-.5)*.22);}}
 float cw=(q2.x+.10)*(vlak>.5?smoothstep(0.,6.,-position.z):1.-smoothstep(8.3,9.7,abs(position.z)));vec3 ch=chop(P.xz,t);float fc=cw*clamp(H*.3,.6,1.2);P.y+=ch.x*fc;N=normalize(N-vec3(ch.y,0.,ch.z)*fc);
 vW=P;vN=N;vQ=q1;vR=q2;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const FS=`precision highp float;precision highp sampler2D;
centroid in vec3 vW,vN,vP;centroid in vec4 vQ;centroid in vec3 vR;centroid in float vM;out vec4 o;
uniform float H,HL,R,zi,xb,af,vlak,t,c,haze,wind;uniform vec3 sun,sunC,amb,deep,scat,cam,surfN;uniform vec4 surf;uniform sampler2D rip,foamT,trail;
${window.Lucht.GLSL}${COMMON}${RIF}
const mat2 R1=mat2(.8,.6,-.6,.8),R2=mat2(.28,-.96,.96,.28);
vec3 body(float thick,vec3 vd,float sh,float up){ // licht dat door het water heen komt
 vec3 T=exp(-vec3(.62,.105,.085)*thick);float f=max(dot(vd,sun),0.);float ph=.30+.75*pow(f,3.)+1.1*pow(f,14.);
 return deep*(amb*1.15+sunC*.10)+scat*T*(sunC*.155*ph+amb*.13)+scat*.030*up*(sunC*.5*sh+amb);}
void main(){
 vec3 V=vW-cam;float dist=length(V);vec3 vd=V/dist;vec3 N=normalize(vN);if(dot(N,vd)>0.&&!gl_FrontFacing)N=-N;
 if(vR.z>.05){vec3 g=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(g,vd)>0.)g=-g;N=normalize(mix(N,g,.5*vR.z));}
 vec2 p=vec2(vW.x,vM); // meestromende watercoördinaat
 float steep=1.-clamp(vN.y,0.,1.);float lipw=vR.y;float inFace=ssm(.12,.7,steep)*(1.-vR.x);
 // rafelrand: water trekt uit in vingers en valt uiteen
 if(lipw>.10){float tp=ssm(.070,.020,vQ.x)*(1.-vR.z)*ssm(.02,.45,vP.y)*ssm(.10,.50,lipw);if(tp>0.){float n=texture(foamT,vec2(p.x*.16,p.y*.020)).g*.55+texture(foamT,vec2(p.x*.55,p.y*.06)).g*.55;if(n<tp*.62)discard;}}
 // rimpels
 float fade=1./(1.+dist*.006);
 vec2 s=texture(rip,p/31.+vec2(0,t*.006)).xy*.46;
 s+=R1*texture(rip,(R1*p)/9.7+vec2(t*.021,t*.012)).xy*.66*fade;
 s+=R2*texture(rip,(R2*p)/2.9+vec2(-t*.05,t*.03)).xy*.55*fade;
 s+=R1*R2*texture(rip,(R2*R1*p)/.93+vec2(t*.07,-t*.05),-.6).xy*.46/(1.+dist*.03);
 s+=R2*R2*texture(rip,(R2*R2*p)/.31+vec2(-t*.16,t*.11),-.6).xy*.30/(1.+dist*.12);
 float amp=mix(.23,.09,inFace)*wind;s*=amp*(.45+.55*ssm(0.,.26,dot(-vd,N)));
 vec2 st=texture(rip,vec2(p.x/5.3,p.y/41.)).xy+.6*texture(rip,vec2(p.x/1.7,p.y/19.)+.3).xy;s.x+=st.x*.075*max(inFace,lipw)*fade;
 // schuim
 vec2 tuv=vec2(p.x/64.,p.y/64.);vec4 tr=texture(trail,tuv);vec2 td=abs(vW.xz-surf.xz);tr*=(1.-ssm(24.,31.,td.x))*(1.-ssm(20.,31.,td.y));
 // restschuim van golven die hier al gebroken zijn: leeft tot de volgende golf
 float zt=vW.z-zi,tau=zt<0.?-zt:2.*HL-zt;float brk=ssm(-.6*H,2.2*H,xbz(vW.z)-vW.x)*(1.-vlak);float rest=brk*mix(.86,.30,sqrt(clamp(tau/(2.*HL),0.,1.)))*ssm(.35*H,2.2*H,tau);
 float cov=clamp(max(vQ.y*mix(.6,1.,af),rest)+tr.r*1.1,0.,1.);
 vec4 f1=texture(foamT,p*.047+vec2(t*.002,0.)),f2=texture(foamT,(R1*p)*.151+f1.a*.10);
 vec4 fs=texture(foamT,vec2(p.x*.13,p.y*.026)+f1.a*.05);
 float pat=mix(f1.r*.62+f2.r*.46,fs.r*.75+f2.r*.30,max(inFace*.8,min(lipw*2.,.85)));vec4 f3=texture(foamT,(R2*p)*.52+f2.a*.05,-.3);pat=mix(pat,f1.g*.5+f2.g*.55,ssm(.6,1.,cov));vec4 f4=texture(foamT,(R1*p)*1.7+f3.a*.04,-.3);float nr=1./(1.+dist*.05);pat+=(f3.r-.35)*.34*fade+(f4.r-.35)*.26*nr;
 pat=clamp(pat+(f1.a-.5)*.35,0.,1.);
 float solid=ssm(.62,1.,cov);float a=ssm(1.-cov-.10,1.-cov+mix(.24,.12,solid),pat*mix(.92,1.25,solid));a=max(a*ssm(.02,.10,cov),solid*solid*.96);
 float milky=ssm(.15,1.,cov)*.75; // luchtbellen onder water
 // normaal
 vec3 T1=normalize(vec3(1,0,0)-N*N.x),T2=cross(T1,N);
 float e=.35;float bh=f1.g*.6+f2.g*.4;vec2 bg=vec2(texture(foamT,(p+vec2(e,0))*.047).g-f1.g,texture(foamT,(p+vec2(0,e))*.047).g-f1.g)*.62;
 vec2 bg2=vec2(texture(foamT,(R1*(p+vec2(.09,0)))*.151+f1.a*.10).g-f2.g,texture(foamT,(R1*(p+vec2(0,.09)))*.151+f1.a*.10).g-f2.g)*1.1;
 s+=tr.gb*vec2(.9)*(1.-a);
 vec3 Nw=normalize(N-T1*s.x-T2*s.y);vec3 Nf=normalize(N-(T1*(bg.x*2.6+bg2.x)+T2*(bg.y*2.6+bg2.y))*mix(.7,1.6,solid)*(1./(1.+dist*.004)));
 float nv=max(dot(-vd,Nw),0.);if(nv<.02){Nw=normalize(Nw-vd*(.03+dot(vd,Nw)));nv=max(dot(-vd,Nw),.02);}
 // schaduw van de golf en van de surfer
 float sh=mix(1.,gsh(vP,sun),af*(1.-vlak)*(1.-ssm(6.,9.5,vP.z)));float und=1.-ssm(.0,1.2,vP.z-1.25);
 vec3 toS=vW-surf.xyz;float hs=surf.w;vec3 q=toS+sun*max(dot(-toS,sun),0.);float ss2=exp(-dot(q,q)*2.6)*step(0.,dot(-toS,sun)+.6)*hs;float ao2=exp(-dot(toS,toS)*1.2)*hs;
 float shs=sh*(1.-.75*ss2);
 float ao=vQ.z;
 // spiegeling
 vec3 Rf=reflect(vd,Nw);float rough=mix(.05,.22,ssm(5.,260.,dist));
 float ry=Rf.y;Rf.y=ry>.05?ry:.05+(.05-ry)*.30;vec3 refl=sky(normalize(Rf),1.2+5.*rough*ssm(0.,1.,rough*3.));
 vec3 wv=body(H*1.1,vec3(0,0,-1),0.,.4)*.62+amb*vec3(.012,.022,.028);
 {vec3 q0=vP;float h0=af*(1.-vlak);if(Rf.z<-.02&&q0.z>.15&&h0>.01){float tt=q0.z/-Rf.z;float yh=q0.y+Rf.y*tt;float xh=q0.x+Rf.x*tt;float k=ssm(gh(xh)*1.35,gh(xh)*.45,yh)*ssm(.1,.8,q0.z)*h0*(1.-ssm(5.,9.5,q0.z));refl=mix(refl,wv*mix(.8,1.7,clamp(yh,0.,1.)),k*.9);}
  if(q0.x<.4&&q0.z<2.6&&vQ.z<.9995){float open=ssm(-3.4,.3,q0.x+Rf.x*1.6);vec3 cur=scat*(sunC*.10+amb*.24)+deep*amb;refl=mix(refl,cur*(.8+.9*ssm(.2,1.,q0.y)),(1.-open)*.85*ssm(1.,.86,vQ.z)*(1.-ssm(1.2,2.4,q0.z)));}}
 refl=mix(refl,wv,ssm(.05,-.6,ry)*.45);
 float F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.62,ssm(20.,500.,dist));
 // waterkleur
 float thick=vQ.x*H;vec3 bc=body(thick,vd,sh,clamp(N.y,0.,1.));
 bc*=mix(1.,ao,.75);
 bc+=scat*milky*(sunC*.075*(.35+.65*sh)+amb*.22)*ao;
 bc*=1.-.45*ao2;
 // zon
 vec3 hv=normalize(sun-vd);float nh=max(dot(Nw,hv),0.);float al=rough*rough+.0016;float dn=nh*nh*(al*al-1.)+1.;float D=min(al*al/(3.14159*dn*dn),900.);
 float spec=D*.25*(.02+.98*pow(1.-max(dot(hv,-vd),0.),5.))*max(dot(Nw,sun),0.)*3.2;
 vec3 col=mix(bc,refl*mix(.35,1.,ao),F)+sunC*min(spec,14.)*shs*mix(.2,1.,ao);
 // schuimkleur
 float nl=dot(Nf,sun);float wrap=clamp((nl+.35)/1.35,0.,1.);float cav=mix(.55,1.08,ssm(.18,.72,bh));
 vec3 fc=.86*(sunC*.215*(wrap*shs+.16+.22*pow(max(dot(vd,sun),0.),2.))+amb*(.60+.30*Nf.y))*cav*mix(.42,1.,ao)*(1.+(f3.g-.45)*.36*fade+(f4.g-.45)*.38*nr);
 fc*=.80+.36*ssm(.12,.62,f2.r*.55+f3.r*.6);
 fc=mix(fc,fc*vec3(.86,.97,1.),.6*(1.-solid));fc*=1.-.35*ao2;
 float at=a*mix(.80,.985,solid);col=mix(col,fc,at);
 // nevel
 float fg=1.-exp(-dist*haze-pow(dist*haze*.9,2.));vec3 hz=sky(normalize(vec3(vd.x,.035,vd.z)),4.);col=mix(col,hz,clamp(fg,0.,1.));
 o=vec4(col,1.);}`;
const geo=T=>{const{NR,NS}=T,g=new THREE.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new THREE.BufferAttribute(a,k));A('position',T.pos,3);A('normal',T.nor,3);A('q1',T.q1,4);A('q2',T.q2,3);
  const ix=new Uint32Array((NR-1)*(NS-1)*6);let k=0;for(let j=0;j<NR-1;j++)for(let i=0;i<NS-1;i++){const a=j*NS+i,b=a+1,c=a+NS,d=c+1;ix[k++]=a;ix[k++]=b;ix[k++]=c;ix[k++]=b;ix[k++]=d;ix[k++]=c}
  g.setIndex(new THREE.BufferAttribute(ix,1));return g};
const mat=()=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:FS,uniforms:Object.assign({},Z.U,{H:{value:4},zi:{value:0},xb:{value:0},af:{value:1},vlak:{value:0}}),side:THREE.DoubleSide});
/* de zee als geheel: golven op vaste afstand, elk met een eigen hoogte (sets), overal zelfde wetten */
const W=Z.W={L:80,c:9,R:.9,H:4,Zs:380,ver:-560};
const SET=[.78,.88,1.0,1.08,.95,.85,.74];
Z.zet=(H,rif)=>{W.H=H;W.L=20*H;W.c=Golf.C*Math.sqrt(9.81*H);W.R=rif*Golf.VP/Golf.C;W.Zs=Math.min(520,Math.max(300,95*H));W.ver=-W.Zs*.55-260;Z.U.HL.value=W.L/2;Z.U.R.value=W.R;Z.U.c.value=W.c};
const ss=Golf.ss;
Z.xbz=z=>W.R*z+2.4*Math.sin(z*.05)-420*(1-ss(-260,-50,z));
Z.top=i=>W.c*Z.U.t.value-i*W.L;           // plaats van de top van golf i
Z.nr=z=>Math.round((W.c*Z.U.t.value-z)/W.L); // welke golf hoort bij z
Z.hg=i=>W.H*SET[((i%7)+7)%7];
Z.af=z=>(1-ss(W.Zs-75,W.Zs-6,z))*ss(W.ver-40,W.ver+110,z);
Z.uit=(zn,H)=>{const a=Math.abs(zn);return Math.sign(zn)*(a<3?a*H:3*H+(a-3)*(W.L/2-3*H)/7)};
Z.in=(m,H)=>{const a=Math.abs(m);return Math.sign(m)*(a<3*H?a/H:3+(a-3*H)*7/(W.L/2-3*H))};
const hy=(x,z)=>{const i=Z.nr(z),zc=Z.top(i),H=Z.hg(i);const d=(x-Z.xbz(zc))/H,zn=Z.in(z-zc,H);return Math.max(0,Golf.top(d,Math.max(-9.9,Math.min(9.9,zn))))*H*Z.af(zc)};
Z.hy=(x,z)=>hy(x,z)+Z.chop(x,z,Z.U.t.value)*.8*Math.min(1.2,Math.max(.6,W.H*.3));
/* alles over het water op een plek: hoogte, helling, en hoe de golf er daar voor staat */
Z.op=(x,z,o)=>{o=o||{};const i=Z.nr(z),zc=Z.top(i),H=Z.hg(i),xb=Z.xbz(zc);o.i=i;o.H=H;o.zc=zc;o.xb=xb;o.af=Z.af(zc);o.d=(x-xb)/H;o.zn=Z.in(z-zc,H);const e=.5;o.y=Z.hy(x,z);o.dx=(Z.hy(x+e,z)-Z.hy(x-e,z))/(2*e);o.dz=(Z.hy(x,z+e)-Z.hy(x,z-e))/(2*e);o.wit=o.af*(o.d<-.1&&o.zn>-1.6&&o.zn<2.6?1:0);return o};
Z.make=function(lo){const g=new THREE.Group();const T0=Golf.build(lo?260:400);const G0=geo(T0),G1=geo(Golf.build(lo?130:200,lo?[26,18,14,32,24]:[36,24,18,44,34],true)),G2=geo(Golf.build(lo?70:110,lo?[14,8,6,16,12]:[22,14,10,26,20],true));
  Z.st=[];for(let i=0;i<16;i++){const m=new THREE.Mesh(G2,mat());m.frustumCulled=false;g.add(m);Z.st.push(m)}
  // verre, rustige oceaan achter de golven
  const nx=60,nz=70,P=[],N=[],a=[],b=[],ix=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const u=i/(nx-1)*2-1;P.push(9000*Math.sign(u)*Math.pow(Math.abs(u),2.4),0,-(Math.exp(j/(nz-1)*6)-1)/(Math.exp(6)-1)*9000);N.push(0,1,0);a.push(4.2,.04,1,0);b.push(1,0,0)}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const q=j*nx+i;ix.push(q,q+1,q+nx,q+1,q+nx+1,q+nx)}
  const fg=new THREE.BufferGeometry();const F=(n,v,k)=>fg.setAttribute(n,new THREE.BufferAttribute(new Float32Array(v),k));F('position',P,3);F('normal',N,3);F('q1',a,4);F('q2',b,3);fg.setIndex(ix);const fm=new THREE.Mesh(fg,mat());fm.material.uniforms.vlak.value=1;fm.frustumCulled=false;g.add(fm);
  Z.stap=(z)=>{const mi=Z.nr(W.Zs+30),ma=Z.nr(W.ver);const ni=(W.c*Z.U.t.value-z)/W.L;let q=0;for(let i=mi;i<=ma&&q<Z.st.length;i++){const m=Z.st[q++],u=m.material.uniforms,zc=Z.top(i);u.zi.value=zc;u.H.value=Z.hg(i);u.xb.value=Z.xbz(zc);u.af.value=Z.af(zc);const af=Math.abs(i-ni);m.geometry=af<.75?G0:af<1.7?G1:G2;m.visible=true;m.renderOrder=af}
    for(;q<Z.st.length;q++)Z.st[q].visible=false;fm.material.uniforms.zi.value=Z.top(ma)-W.L/2;fm.material.uniforms.H.value=W.H;fm.renderOrder=20};
  Z.mesh=g;return g};
/* zog van de plank: getekend in de meestromende watercoördinaat, dus het drijft vanzelf met het water mee de golf op */
Z.initTrail=function(r){const rt=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,depthBuffer:false});
  Z.U.trail.value=rt.texture;r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.setRenderTarget(null);
  const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(0,64,64,0,-1,1);
  const dec=new THREE.Mesh(new THREE.PlaneGeometry(64,64),new THREE.ShaderMaterial({uniforms:{k:{value:.99}},vertexShader:'void main(){gl_Position=vec4(position.xy/32.,0.,1.);}',fragmentShader:'uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,1.-k);}',transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
  dec.frustumCulled=false;dec.renderOrder=0;sc.add(dec);
  const N=9*8,geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);
  const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);geo.setAttribute('a',a);geo.setAttribute('b',b);
  const st=new THREE.Mesh(geo,new THREE.ShaderMaterial({vertexShader:'attribute vec4 a,b;varying vec2 u;varying vec4 v;void main(){u=position.xy;v=b;vec2 p=a.xy+position.xy*a.z;gl_Position=vec4(p/32.-1.,0.,1.);}',
    fragmentShader:'varying vec2 u;varying vec4 v;void main(){float r=dot(u,u);if(r>1.)discard;float f=(1.-r);gl_FragColor=vec4(v.x*f*f,v.y*u.x*f*f,v.y*u.y*f*f,0.);}',transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}));
  st.frustumCulled=false;st.renderOrder=1;sc.add(st);let n=0;
  Z.stamp=(x,y,rad,f,b2)=>{x=((x%64)+64)%64;y=((y%64)+64)%64;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=x+i*64,Y=y+j*64;if(X<-rad||X>64+rad||Y<-rad||Y>64+rad||n>=N)continue;a.setXYZW(n,X,Y,rad,0);b.setXYZW(n,f,b2,0,0);n++}};
  Z.trailStep=(r,dt)=>{dec.material.uniforms.k.value=Math.exp(-dt/2.6);geo.instanceCount=n;st.visible=n>0;a.needsUpdate=b.needsUpdate=true;const ac=r.autoClear;r.autoClear=false;r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(null);r.autoClear=ac;n=0}};
}

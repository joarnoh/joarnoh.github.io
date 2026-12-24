/* kust.js: strand, bos en bergen. De bergen zijn doorgerekend met erosie (berg.js en berg.webp), daarna krijgt elk stuk zijn eigen materiaal. */
{
const D=window.Decor,U=Zee.U,ss=Golf.ss,hs=D.hs,fbm=D.fbm,PER=D.PER,DZ=2304,V=118; // V: waar achter het strand de berg begint
/* plaatjes laden, het spel begint pas als ze er zijn (of als het echt niet lukt) */
const wacht=[];const tex=(naam,h)=>{const t=new THREE.Texture();t.image=null;const p=new Promise(ok=>{const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;ok()};im.onerror=()=>ok();im.src=naam});wacht.push(p);t.flipY=false;t.wrapS=THREE.RepeatWrapping;t.wrapT=h?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=D.aniso||4;return t};
D.wacht=()=>Promise.race([Promise.all(wacht),new Promise(o=>setTimeout(o,15000))]);
const u16=s=>{const b=atob(s),a=new Float32Array(b.length/2);for(let i=0;i<a.length;i++)a[i]=(b.charCodeAt(i*2)+256*b.charCodeAt(i*2+1)-2000)/40;return a};
const HK=u16(BERG.k),HE=u16(BERG.e);
const lees=(H,nx,nz,u,v,per)=>{let x=u*nx-.5,z=Math.max(0,Math.min(nz-1.001,v*nz-.5));if(!per)x=Math.max(0,Math.min(nx-1.001,x));const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,w=a=>per?((a%nx)+nx)%nx:a,a=w(i),b=w(i+1);return (H[j*nx+a]*(1-f)+H[j*nx+b]*f)*(1-g)+(H[(j+1)*nx+a]*(1-f)+H[(j+1)*nx+b]*f)*g};
const kustlijn=x=>250+60*(fbm(x/120*.5,3.3,2)-.4);
const berg=(x,q)=>lees(HK,BERG.nx,BERG.nz,x/PER,q/DZ,true);
/* hoogte op afstand q achter de kustlijn: vloedlijn, berm, duin en dan de berg */
const punt=Math.PI*2/PER;
const hoogte=(x,q)=>{const cu=.22*Math.sin(x*punt*190+2*Math.sin(x*punt*23));let y=-3+4.4*ss(0,58,q)+cu*ss(18,40,q)*ss(66,48,q)+1.0*ss(52,68,q)-.45*ss(72,90,q);const du=fbm(x/60,q/34+7,3);y+=ss(92,126,q)*(1.2+3.6*du);return y+ss(V+4,V+70,q)*Math.max(0,berg(x,q-V))+ss(V,V+40,q)*1.5};
const LUS=`${Lucht.GLSL}
float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 lucht(vec3 c,vec3 vd,float d,float y){float dik=d*haze;vec3 e=exp(-dik*vec3(.50,.68,.98));float ne=1.-exp(-d*.00016*exp(-max(y,0.)/70.));e*=1.-ne*.8;return c*e+sky(normalize(vec3(vd.x,.05,vd.z)),4.5)*(1.-e);}
float wolk(vec2 p){return mix(.50,1.,s2(.33,.47,texture(foamT,(p+vec2(t*5.,t*2.))*.00021).a));}`;
const KOP=`precision highp float;precision highp sampler2D;uniform vec3 sun,sunC,amb,cam;uniform float haze,t;uniform sampler2D foamT;`;
const FS=`${KOP}in vec3 vW,vN;in vec2 vP,vT;out vec4 o;uniform sampler2D bergT,schT,bladT;uniform vec3 deel;uniform float eil;${LUS}
void main(){vec3 V=vW-cam;float dist=length(V);vec3 vd=V/dist;float y=vW.y;vec2 p=vP;
 float bg=mix(s2(2.,26.,p.y-118.),1.,eil);
 vec4 M=texture(bergT,vT),M2=texture(bergT,vT,2.6);vec2 n2=(M.rg*2.-1.),m2=(M2.rg*2.-1.);vec3 NB=vec3(n2.x,sqrt(max(.03,1.-dot(n2,n2))),n2.y);
 vec3 N=normalize(mix(normalize(vN),NB,bg));float ao=mix(1.,M.b,bg),sch=mix(1.,dot(texture(schT,vT).rgb,deel),bg*(1.-eil));
 float a=texture(foamT,p*.0023).g,b=texture(foamT,p*.0097+.3).g,c=texture(foamT,p*.041).g,gr=texture(foamT,p*.00061).a;
 float st=1.-sqrt(max(.02,1.-dot(m2,m2))),fs=1.-NB.y;
 // materialen
 float rots=bg*s2(.40,.58,st*.55+fs*.45+(b-.45)*.34+(a-.45)*.22);rots=max(rots,s2(.9,2.4,1.8-y)*eil);
 float gras=(1.-rots)*bg*s2(.50,.72,M2.b*.62+gr*.42+(b-.45)*.5-.10+st*.12)*s2(30.,120.,y);
 float bos=(1.-rots)*(1.-gras*.85)*max(bg,s2(102.,127.,p.y+(b-.45)*34.));bos*=mix(1.,s2(2.,9.,y),eil);
 // boomkronen: twee lagen, meegerekend langs de helling
 vec2 q=vec2(p.x,p.y+y*.9);vec4 K1=texture(bladT,q*.0091),K2=texture(bladT,mat2(.80,.60,-.60,.80)*q*.0047+.31);vec2 kn=(K1.rg*2.-1.)*.75+(K2.rg*2.-1.)*.65;float kb=K1.b*.6+K2.b*.4;
 N=normalize(N+vec3(kn.x,0.,kn.y)*(bos*1.15+gras*.22));ao*=mix(1.,.28+1.05*kb,bos*.9+gras*.25);
 vec3 blad=mix(vec3(.026,.066,.017),vec3(.098,.162,.034),clamp(kb*.9+(c-.45)*.9+(b-.45)*.6,0.,1.));blad=mix(blad,blad*vec3(1.55,1.18,.75),s2(.50,.72,gr+(a-.45)*.4)*.7);blad*=.72+.6*a;
 vec3 gg=mix(vec3(.100,.140,.036),vec3(.210,.195,.078),c*.7+(gr-.4)*.9);
 vec2 rv=vec2((p.x+p.y*.6)*.021,y*.0045);float sr=texture(foamT,rv).g,sr2=texture(foamT,rv*vec2(3.3,2.4)+.4).g,la=texture(foamT,vec2(p.x*.0016+p.y*.001,y*.021)).g;
 vec3 rk=mix(vec3(.050,.042,.036),vec3(.205,.165,.128),clamp(sr*.7+sr2*.5+(la-.45)*.8-.05,0.,1.));rk=mix(rk,vec3(.19,.095,.055),s2(.52,.75,texture(foamT,p*.0036+.7).r)*.45);rk=mix(rk,vec3(.055,.085,.028),s2(.50,.66,sr2*.6+b*.55-fs*.25)*.6);
 if(rots>.01)N=normalize(N+vec3(sr2-.45,(la-.45)*.9,0.)*rots*.9);
 vec3 al=vec3(0.);float glans=0.;vec3 schuim=vec3(0.);float sm=0.;
 // strand
 if(bg<.999&&eil<.5){
  float k1=texture(foamT,p*vec2(.16,.30)).g,k2=texture(foamT,p*.93).g,k3=texture(foamT,p*vec2(.019,.052)+.2).g,na=1.-s2(140.,420.,dist);
  vec3 z=mix(vec3(.54,.45,.34),vec3(.70,.62,.50),clamp(k3*.9+(k1-.45)*.55*na+.12,0.,1.));z*=1.+(k2-.45)*.24*na;
  // rimpels van de wind en oude voetstappen
  float rp=sin(p.y*3.6+3.*sin(p.x*.21)+k3*9.);vec2 vs=p*vec2(.55,.62);vec2 ce=fract(vs)-.5;float ho=fract(sin(dot(floor(vs),vec2(12.99,78.2)))*43758.5);float sp=s2(.34,.10,length(ce+vec2(ho-.5,fract(ho*7.)-.5)*.5))*step(.60,ho)*s2(1.5,1.9,y)*s2(3.4,2.6,y);
  N=normalize(N+vec3((k1-.45)*.55,0.,rp*.05*s2(1.4,2.2,y)+(k1-.45)*.3)*na+vec3(ce.x,0.,ce.y)*sp*1.5*na);z*=1.-sp*.22*na;
  // vloed: het water loopt uit op het zand en trekt weer terug
  float g1=texture(foamT,vec2(p.x*.0062,.13)).g,g2=texture(foamT,vec2(p.x*.021,.61)).g,ph=t*.62+g1*17.+p.x*.011,op=.5+.5*sin(ph)*(.75+.5*g2);float yr=-.10+.62*op+(g2-.45)*.55+(b-.45)*.2,nat=s2(1.05+(g1-.45)*.5,.40,y);
  z=mix(z,z*vec3(.44,.42,.42),nat);glans=nat*s2(1.1,.1,y)*(.55+.45*s2(.35,-.05,y-yr));N=normalize(mix(N,vec3(0.,1.,0.),glans*.85));
  float rand=y-yr,la1=texture(foamT,p*.082+vec2(0.,t*.02)).r,la2=texture(foamT,p*.21).r;sm=s2(.045,.0,abs(rand+.02))*s2(.25,.5,la1+.25)+s2(.0,-.5,rand)*s2(.50,.72,la1*.6+la2*.55)*.85;sm=clamp(sm,0.,1.)*step(-1.6,y);
  // vloedmerk met wier en takjes
  float wr=s2(.16,.02,abs(y-1.18-(g1-.45)*.7))*s2(.56,.70,texture(foamT,p*vec2(.33,.5)).g+(g2-.45)*.4);z=mix(z,vec3(.075,.052,.03),wr*.75);
  // kruipende begroeiing op het duin
  float kr=s2(.50,.60,texture(foamT,p*.036+.5).g*.7+k1*.35+s2(88.,122.,p.y)*.42-.16)*s2(80.,100.,p.y);z=mix(z,mix(vec3(.05,.085,.024),vec3(.13,.15,.05),k1),kr*.9);
  al=z*(1.-bos);
 }else al=vec3(0.);
 float za=bg<.999&&eil<.5?1.-bos:0.;
 al=mix(al,blad*bos+gg*gras+rk*rots,max(bg,bos));
 float w=wolk(vW.xz),d=dot(N,sun),li=mix(max(d,0.),max(0.,(d+.28)/1.28)*.92,bos*.8);
 vec3 zon=sunC*.31*w*sch;vec3 col=al*(zon*li+amb*(.60+.42*N.y)*ao*mix(1.,.86,rots));
 col+=al*vec3(1.25,1.1,.4)*zon*bos*pow(max(dot(vd,sun),0.),3.)*.35*kb;
 col+=al*vec3(.20,.17,.10)*sunC*.10*za; // terugkaatsing van zand
 if(glans>.01){vec3 R=reflect(vd,N);float f=.03+.97*pow(1.-max(dot(N,-vd),0.),5.);col=mix(col,sky(normalize(vec3(R.x,abs(R.y)+.02,R.z)),2.5),glans*min(.85,f*1.15));col+=sunC*w*pow(max(dot(R,sun),0.),140.)*.6*glans;}
 col=mix(col,(sunC*.18*w+amb*.62),sm*.9*(1.-bg));
 o=vec4(lucht(col,vd,dist,y),1.);}`;
const VS=`in vec2 pl;out vec3 vW,vN;out vec2 vP,vT;uniform float eil;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vP=pl;vT=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const rooster=(nx,nz,f)=>{const P=new Float32Array(nx*nz*3),Q=new Float32Array(nx*nz*2),T=new Float32Array(nx*nz*2),ix=new Uint32Array((nx-1)*(nz-1)*6);let k=0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const n=j*nx+i;f(i/(nx-1),j/(nz-1),n,P,Q,T)}
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;if((i+j)&1){ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}else{ix[k++]=a;ix[k++]=c;ix[k++]=d;ix[k++]=a;ix[k++]=d;ix[k++]=b}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('pl',new THREE.BufferAttribute(Q,2));g.setAttribute('uv',new THREE.BufferAttribute(T,2));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();return g};
/* bomen en palmen: plaatjes van echte 3D-modellen, met eigen licht per blad */
const BV=`in vec4 aP;in vec4 aK;out vec2 vU;out vec3 vW,vR,vF;out vec4 vK;uniform vec3 cam;uniform float t,cols,rijen,zwaai,D0;uniform sampler2D schT;uniform vec3 deel;out float vS;
 void main(){vec3 b=(modelMatrix*vec4(aP.xyz,1.)).xyz;vec2 f=normalize(cam.xz-b.xz);vec3 R=vec3(f.y,0.,-f.x);float s=aP.w,m=aK.y;vec2 q=position.xy;float wi=(sin(t*1.25+b.x*.07+b.z*.05)+.5*sin(t*2.7+b.x*.21))*zwaai*q.y*q.y;
  vec3 w=b+R*(q.x*7.*m+wi)*s+vec3(0.,(q.y*14.-.2)*s,0.);vW=w;vR=R*m;vF=vec3(f.x,0.,f.y);float k=aK.x;vU=vec2((mod(k,cols)+q.x*.5+.5)/cols,(floor(k/cols)+1.-q.y)/rijen);vK=vec4(aK.zw,q.y,0.);vS=dot(textureLod(schT,vec2(aP.x/${PER.toFixed(1)},aK.w),0.).rgb,deel);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const BF=`${KOP}in vec2 vU;in vec3 vW,vR,vF;in vec4 vK;in float vS;out vec4 o;uniform sampler2D kT,nT;${LUS}
 void main(){vec4 n=texture(nT,vU);float a=(n.b-.42)/max(fwidth(n.b),.02)*.7+.5;if(a<.28)discard;vec3 al=texture(kT,vU).rgb;al*=al;al*=mix(vec3(1.05,1.15,1.0),vec3(1.95,1.72,1.2),vK.x);vec2 q=n.rg*2.-1.;vec3 N=normalize(vR*q.x+vec3(0.,q.y,0.)+vF*sqrt(max(.05,1.-dot(q,q))));
  vec3 V=vW-cam;float d=length(V);vec3 vd=V/d;float w=wolk(vW.xz)*vS,l=dot(N,sun),li=max(0.,(l+.22)/1.22);vec3 c=al*(sunC*.31*w*li+amb*(.62+.40*N.y)*(.42+.58*vK.z));c+=al*vec3(1.4,1.2,.4)*sunC*w*.14*pow(max(dot(vd,sun),0.),2.);o=vec4(lucht(c,vd,d,vW.y),clamp(a,0.,1.));}`;
D.initLand=function(kw){const G=new THREE.Group(),n=kw?(kw>1?'':'2'):'2';D.deel=new THREE.Vector3(0,1,0);
 const sT=tex('schaduw.webp'),bT=tex('blad.webp',1),mk=(b,eil)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:FS,uniforms:Object.assign({},U,{bergT:{value:b},schT:{value:sT},bladT:{value:bT},deel:{value:D.deel},eil:{value:eil}}),side:THREE.DoubleSide});
 const m=mk(tex('berg'+n+'.webp'),0),me=mk(tex('eiland'+n+'.webp'),1);
 const NX=[300,480,720][kw],NZ=[104,160,232][kw];
 // per kolom dichter bij de zee fijner
 const g=rooster(NX,NZ,(u,v,i,P,Q,T)=>{const x=u*PER,q=-15+(v<.24?v/.24*125:125+Math.pow((v-.24)/.76,1.45)*2180);P[i*3]=x;P[i*3+1]=hoogte(x,q)-(v===1?60:0);P[i*3+2]=kustlijn(x)+q;Q[i*2]=x;Q[i*2+1]=q;T[i*2]=u;T[i*2+1]=(q-V)/DZ});
 {const N=g.attributes.normal;for(let j=0;j<NZ;j++){const a=j*NX,b=a+NX-1;for(let c=0;c<3;c++){const s=(N.array[a*3+c]+N.array[b*3+c])/2;N.array[a*3+c]=N.array[b*3+c]=s}}}
 const tiles=[-1,0,1].map(i=>{const x=new THREE.Mesh(g,m);x.position.x=i*PER;G.add(x);return x});g.computeBoundingSphere();
 // eiland op zee en de kaap in de verte
 const NE=[90,120,170][kw],W=1600;const ge=rooster(NE,NE,(u,v,i,P,Q,T)=>{const h=lees(HE,BERG.ne,BERG.ne,u,v,false);P[i*3]=(u-.5)*W;P[i*3+1]=h-3;P[i*3+2]=(v-.5)*W;Q[i*2]=u*W;Q[i*2+1]=v*W;T[i*2]=u;T[i*2+1]=v});ge.computeBoundingSphere();
 const im=new THREE.Mesh(ge,me);im.position.set(2350,0,-2650);G.add(im);const cm=new THREE.Mesh(ge,me);cm.position.set(3700,-4,760);cm.scale.set(1.75,1.5,1.75);G.add(cm);
 // begroeiing
 const vk=new THREE.InstancedBufferGeometry();vk.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));vk.setIndex([0,1,2,0,2,3]);
 const veld=(lijst,k,nn,cols,rijen,zw)=>{const ge=vk.clone();ge.instanceCount=lijst.length;const A=new Float32Array(lijst.length*4),B=new Float32Array(lijst.length*4);lijst.forEach((q,i)=>{A.set(q.slice(0,4),i*4);B.set(q.slice(4),i*4)});ge.setAttribute('aP',new THREE.InstancedBufferAttribute(A,4));ge.setAttribute('aK',new THREE.InstancedBufferAttribute(B,4));
  const mt=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:BV,fragmentShader:BF,side:THREE.DoubleSide,alphaToCoverage:true,uniforms:Object.assign({},U,{kT:{value:tex(k)},nT:{value:tex(nn)},schT:{value:sT},deel:{value:D.deel},cols:{value:cols},rijen:{value:rijen},zwaai:{value:zw},D0:{value:0}})});
  ge.boundingSphere=g.boundingSphere;return tiles.map(t=>{const x=new THREE.Mesh(ge,mt);t.add(x);return x})};
 const bomen=[],palmen=[];const zet=(L,x,q,s,k,ty)=>{x=((x%PER)+PER)%PER;const z=kustlijn(x)+q;L.push([x,hoogte(x,q)-(L===bomen&&k!==4?(k===5||k===7?.3:q>140?2.4:1.1):.2)*s,z,s,k,ty>.5?1:-1,hs(x*1.7,q),Math.max(.002,(q-V)/DZ)])};
 const NB=[2600,6500,12000][kw];let w=0;for(let i=0;bomen.length<NB&&i<NB*4;i++){const r=hs(i,1),x=hs(i,2)*PER,z=hs(i,3);let q,k,s;
  if(r<.16){q=98+z*z*34;k=hs(i,4)<.5?5:7;s=.45+.55*hs(i,5)}            // struiken op de rand van het duin
  else if(r<.74){q=114+Math.pow(z,1.7)*340;k=[0,1,2,3,6,0,2,3][Math.floor(hs(i,4)*8)];s=.62+.62*hs(i,5)}
  else{q=200+z*1500;k=[0,2,2,6][Math.floor(hs(i,4)*4)];s=.42+.42*hs(i,5);const e=16,h0=hoogte(x,q);const bol=h0*4-hoogte(x+e,q)-hoogte(x-e,q)-hoogte(x,q+e)-hoogte(x,q-e);if(bol<7)continue} // bomen op de kammen
  if(q>V+20){const e=8,a=(hoogte(x+e,q)-hoogte(x-e,q))/16,b=(hoogte(x,q+e)-hoogte(x,q-e))/16;if(Math.hypot(a,b)>1.15)continue}
  if(k<5&&q>127&&hs(i,9)<.10){zet(bomen,x,q,s*.95,4,hs(i,6))}else zet(bomen,x,q,s,k,hs(i,6))}
 const NP=[320,620,900][kw];for(let i=0;i<NP;i++){const c=Math.floor(i/7),x=hs(c,5)*PER+(hs(i,11)-.5)*(60+90*hs(c,8)),q=86+Math.pow(hs(i,12),1.2)*54;zet(palmen,x,q,.78+.55*hs(i,13),Math.floor(hs(i,14)*4),hs(i,15))}
 // verste eerst scheelt niets, dichtste eerst scheelt rekenwerk
 bomen.sort((a,b)=>a[2]-b[2]);palmen.sort((a,b)=>a[2]-b[2]);veld(bomen,'boom.webp','boomn.webp',4,2,.10);veld(palmen,'palm.webp','palmn.webp',4,1,.34);
 D.kust=k=>{tiles.forEach((t,i)=>t.position.x=i*PER-k);const q=(k%900)/900;cm.scale.y=1.05+.9*q;cm.position.x=3700+300*q;im.scale.setScalar(.75+.45*(1-q));im.rotation.y=0};D.kust(0);
 return G};
D.licht=n=>{D.deel&&D.deel.set(n==='ochtend'?1:0,n==='middag'?1:0,n==='avond'?1:0)};
}

/* decor.js: opspattend water, kust, palmen en meeuwen. */
{
const D={}; window.Decor=D; const U=Zee.U;
/* ---------- spray: elk deeltje volgt een vaste baan die de videokaart uitrekent ---------- */
D.initSpray=function(N){
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=N;
  const A=['a','b','c'].map(n=>{const x=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);x.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,x);return x});
  for(let i=0;i<N;i++)A[0].array[i*4+3]=-99;
  const un=Object.assign({},U);
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:un,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:`in vec4 a,b,c;out vec2 vU;out vec4 vK;out vec3 vW;uniform float t;uniform vec3 camV;
   void main(){float age=t-a.w,life=b.w;if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0);vK=vec4(0);vW=vec3(0);return;}
    float q=age/life;bool mist=c.z<.5;float k=mist?1.7:.35;vec3 v=b.xyz;vec3 p=a.xyz+v*(1.-exp(-k*age))/k;p.y-=mist?.9*age*age*.5*(1.-.45*q):4.7*age*age;if(mist)p.z-=2.2*age*age*.35; // aflandige wind
    vec3 w=p;float s=mix(c.x,c.y,mist?sqrt(q):q);vec4 mv=viewMatrix*vec4(w,1.);
    if(mist){float r=c.w*6.28+age*(c.w-.5)*1.3;mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));mv.xy+=R*position.xy*s;}
    else{vec3 vv=v*exp(-k*age)+vec3(0.,-9.4*age,0.);vec3 sv=mat3(viewMatrix)*(vv-camV);float l=length(sv.xy);vec2 dr=l>.01?sv.xy/l:vec2(0,1);float e=s+min(l*.0028,.020);mv.xy+=dr*position.y*e+vec2(-dr.y,dr.x)*position.x*s;}
    vU=position.xy;vW=w;float near=mist?smoothstep(.3,2.2,-mv.z):smoothstep(.5,3.,-mv.z);vK=vec4(c.z,c.w,q,near);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`precision highp float;in vec2 vU;in vec4 vK;in vec3 vW;out vec4 o;uniform vec3 sun,sunC,amb,cam;uniform sampler2D foamT;uniform float haze;uniform vec3 act;
   void main(){float r=dot(vU,vU);if(r>1.)discard;vec3 vd=normalize(vW-cam);float mu=max(dot(vd,sun),0.);vec3 L=sunC*(.115+.10*pow(mu,3.)+(vK.x<.5?.16:.55)*pow(mu,18.))+amb*.62;
    if(vK.x<.5){vec2 uv=vU*.11+vec2(vK.y*7.3,vK.y*3.1);float n=texture(foamT,uv).g,n2=texture(foamT,uv*2.7+.3).g;float d=(1.-r);float al=smoothstep(.12,.95,d*(.55+.9*n)+ (n2-.45)*.45)*d;
      float fade=smoothstep(0.,.06,vK.z)*pow(1.-vK.z,1.5);al*=fade*.40*vK.w;vec3 P=vec3(vW.x-act.x,vW.y,vW.z-act.y)/act.z;al*=smoothstep(-.01,.16,P.y);if(P.x<.1&&P.x>-5.&&P.y<1.1){float a1=.17+sqrt(max(.03+2.*(1.-P.y),0.));float df=abs(P.z-.84*a1);al*=mix(1.,smoothstep(.0,.30,df),smoothstep(.1,-.1,P.x)*step(a1,-P.x/1.42+.15));}float up=clamp(vU.y*.5+.5,0.,1.);o=vec4(L*(.70+.38*up+.25*(n-.45))*al,al);}
    else{float fade=1.-smoothstep(.7,1.,vK.z);float al=(1.-r*r)*.55*fade*vK.w;o=vec4(L*(1.05+.5*vU.x)*al,al);}}`});
  un.camV={value:new THREE.Vector3()};un.act={value:new THREE.Vector3(0,0,4)};const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=5;let n=0,lo=1e9,hi=-1;
  D.spray=me;D.sprayU=un;
  /* x,z in wereldmeters */
  D.emit=(x,y,z,vx,vy,vz,life,s0,s1,type)=>{const i=n*4;const[a,b,c]=A.map(q=>q.array);a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=U.t.value;b[i]=vx;b[i+1]=vy;b[i+2]=vz;b[i+3]=life;c[i]=s0;c[i+1]=s1;c[i+2]=type;c[i+3]=Math.random();if(n<lo)lo=n;if(n>hi)hi=n;n=(n+1)%N;if(n===0){lo=0;hi=N-1}};
  D.flush=()=>{if(hi<0)return;for(const q of A){q.clearUpdateRanges&&q.clearUpdateRanges();if(q.addUpdateRange)q.addUpdateRange(lo*4,(hi-lo+1)*4);else{q.updateRange.offset=lo*4;q.updateRange.count=(hi-lo+1)*4}q.needsUpdate=true}lo=1e9;hi=-1};
  return me};
/* ---------- kust ---------- */
const hs=(x,y)=>{let s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const PX=48;const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),w=g*g*(3-2*g),m=a=>((a%PX)+PX)%PX;return (hs(m(i),j)*(1-u)+hs(m(i+1),j)*u)*(1-w)+(hs(m(i),j+1)*(1-u)+hs(m(i+1),j+1)*u)*w};
const fbm=(x,y,o)=>{let a=.5,s=0;for(let i=0;i<o;i++){const k=1<<i;let r=0;{const xx=x*k,yy=y*k,P=PX*k;const ii=Math.floor(xx),jj=Math.floor(yy),f=xx-ii,g=yy-jj,u=f*f*(3-2*f),w=g*g*(3-2*g),m=q=>((q%P)+P)%P+i*77;r=(hs(m(ii),jj)*(1-u)+hs(m(ii+1),jj)*u)*(1-w)+(hs(m(ii),jj+1)*(1-u)+hs(m(ii+1),jj+1)*u)*w}s+=a*r;a*=.5}return s};
const ss=Golf.ss;D.PER=5760;
const land=(x,z)=>{const u=x/120;const co=250+60*(fbm(u*.5,3.3,2)-.4);const dz=z-co;let y=-3+4.6*ss(0,55,dz)+4*ss(55,95,dz)*fbm(u*2,z/60,3);
  const r=fbm(u*.42+3,z/290,6),rd=1-Math.abs(2*fbm(u*.5+9,z/240+4,6)-.94)*1.6;y+=ss(110,1150,dz)*(90+430*Math.max(0,r-.24)+150*Math.max(0,rd)*r)*ss(-.2,.5,fbm(u*.17,1.7,2)-.12);return y};
const FS=`precision highp float;in vec3 vW,vN,vL;out vec4 o;uniform vec3 sun,sunC,amb,cam;uniform float haze;uniform sampler2D foamT;${Lucht.GLSL}
float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void main(){vec3 V=vW-cam;float dist=length(V);vec3 vd=V/dist;vec3 N=normalize(vN);vec2 p=vL.xz;
 float a=texture(foamT,p*.0021).g,b=texture(foamT,p*.0093+vL.y*.004).g,c=texture(foamT,p*.031+vL.y*.011).g,big=texture(foamT,p*.00063).a;
 float tree=s2(6.,16.,vL.y+a*7.);vec2 g=vec2(texture(foamT,p*.0093+vec2(.004,0.)+vL.y*.004).g-b,texture(foamT,p*.0093+vec2(0.,.004)+vL.y*.004).g-b);
 N=normalize(N-vec3(g.x,0.,g.y)*2.6*tree);
 vec3 sand=mix(vec3(.50,.40,.27),vec3(.62,.52,.37),b)*(1.-.45*s2(1.6,-.2,vL.y));vec3 gr=mix(vec3(.016,.046,.012),vec3(.075,.135,.030),b*.6+c*.5)*(.6+.7*a);gr=mix(gr,vec3(.13,.13,.05),s2(.55,.8,big)*.5);
 float slope=1.-normalize(vN).y;vec3 rock=mix(vec3(.10,.085,.07),vec3(.23,.19,.15),c)*(.7+.6*a);vec3 al=mix(sand,gr,tree);al=mix(al,rock,s2(.34,.52,slope+(b-.45)*.35)*s2(3.,10.,vL.y));
 float d=max(dot(N,sun),0.);vec3 col=al*(sunC*.31*d+amb*(.55+.4*N.y)*mix(1.,.30+1.4*c*(.5+b),tree));
 float br=s2(1.3,.2,abs(vL.y-.35+.8*sin(p.x*.02)*.3))*s2(.25,.6,texture(foamT,p*.011).r+.2);col=mix(col,(sunC*.17+amb*.6),br*.85*step(vL.y,1.8)); // branding op het strand
 float fg=1.-exp(-dist*haze*.72);vec3 hz=sky(normalize(vec3(vd.x,.045,vd.z)),4.5);col=mix(col,hz,fg);o=vec4(col,1.);}`;
const VS=`out vec3 vW,vN,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const grid=(nx,nz,fx,fz,h)=>{const P=new Float32Array(nx*nz*3),ix=new Uint32Array((nx-1)*(nz-1)*6);let k=0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=fx(i/(nx-1)),z=fz(j/(nz-1));const o=(j*nx+i)*3;P[o]=x;P[o+1]=h(x,z);P[o+2]=z}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();return g};
D.initLand=function(lo){const G=new THREE.Group(),m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:FS,uniforms:U,side:THREE.DoubleSide});
  const q=lo?.6:1,g=grid(Math.round(560*q),Math.round(74*q),t=>t*D.PER,t=>235+Math.pow(t,1.9)*2100,land);const N=g.attributes.normal,nx=Math.round(560*q);for(let j=0;j<N.count/nx;j++){const a=j*nx,b=a+nx-1;for(let c=0;c<3;c++){const s=(N.array[a*3+c]+N.array[b*3+c])/2;N.array[a*3+c]=N.array[b*3+c]=s}}
  const tiles=[-1,0,1].map(i=>{const x=new THREE.Mesh(g,m);x.position.x=i*D.PER;x.frustumCulled=false;G.add(x);return x});
  // kaap in de verte, recht vooruit
  const cape=(x,z)=>{const a=(x-3300)/1250,b=(z-900)/1500;const r=Math.sqrt(a*a+b*b);const e=ss(1.02,.45,r+.35*(fbm(x/500+4,z/400,4)-.45));return -8+e*(70+430*fbm(x/420+20,z/360,6))+26*ss(.02,.10,e)};
  const cg=grid(Math.round(150*q),Math.round(130*q),t=>1950+t*2700,t=>-700+t*3100,cape);const cm=new THREE.Mesh(cg,m);cm.frustumCulled=false;G.add(cm);
  // eiland zeewaarts
  const isl=(x,z)=>{const a=(x-2300)/620,b=(z+2700)/480,r=Math.sqrt(a*a+b*b);const e=ss(1,.25,r+.4*(fbm(x/300+4,z/300+30,4)-.45));return -8+e*(40+420*fbm(x/300+9,z/280+40,6))};
  const im=new THREE.Mesh(grid(Math.round(90*q),Math.round(70*q),t=>1600+t*1400,t=>-3250+t*1100,isl),m);im.frustumCulled=false;G.add(im);
  // palmen
  const P=[],C=[],ix=[];const quad=(a,b,c,d,col)=>{const k=P.length/3;for(const p of[a,b,c,d]){P.push(...p);C.push(...col)}ix.push(k,k+1,k+2,k,k+2,k+3)};
  let px=0;const hgt=9.5;for(let i=0;i<6;i++){const y0=hgt*i/6,y1=hgt*(i+1)/6,x0=1.7*Math.pow(i/6,1.8),x1=1.7*Math.pow((i+1)/6,1.8),w0=.20-.012*i,w1=.19-.012*i;for(const[sx,sz]of[[1,0],[0,1]])quad([x0-w0*sx,y0,-w0*sz],[x0+w0*sx,y0,w0*sz],[x1+w1*sx,y1,w1*sz],[x1-w1*sx,y1,-w1*sz],[.15,.115,.08]);px=x1}
  for(let k=0;k<13;k++){const an=k*2.4,e=.55-.09*(k%6),cx=Math.cos(an),cz=Math.sin(an);let r0=0,y0=hgt;for(let s=0;s<5;s++){const t=(s+1)/5,r1=4.1*t,y1=hgt+e*4.1*t-3.6*t*t;const w0=.62*Math.sin(Math.PI*(.12+.80*s/5)),w1=.62*Math.sin(Math.PI*(.12+.80*t));for(const f of[1,-1])quad([px+cx*r0,y0,cz*r0],[px+cx*r1,y1,cz*r1],[px+cx*r1-cz*w1*f,y1-.42*w1,cz*r1+cx*w1*f],[px+cx*r0-cz*w0*f,y0-.42*w0,cz*r0+cx*w0*f],[.055+.02*(s%2),.095,.028]);r0=r1;y0=y1}}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));pg.setAttribute('col',new THREE.BufferAttribute(new Float32Array(C),3));pg.setIndex(ix);pg.computeVertexNormals();
  const NP=lo?170:420,pm=new THREE.InstancedMesh(pg,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,vertexShader:`in vec3 col;out vec3 vW,vN,vC;uniform float t;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.xz+=sin(t*1.3+w.x*.05)*.02*position.y;vW=w.xyz;vN=mat3(instanceMatrix)*normal;vC=col;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;in vec3 vW,vN,vC;out vec4 o;uniform vec3 sun,sunC,amb,cam;uniform float haze;${Lucht.GLSL}void main(){vec3 V=vW-cam;float d=length(V);vec3 vd=V/d,N=normalize(vN);float l=abs(dot(N,sun));vec3 c=vC*(sunC*(.24*l+.10)+amb*.7);c=mix(c,sky(normalize(vec3(vd.x,.045,vd.z)),4.5),1.-exp(-d*haze*.72));o=vec4(c,1.);}`}),NP);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler();for(let i=0;i<NP;i++){const cl=hs(Math.floor(i/6),5)*D.PER,x=(cl+(hs(i,1)-.5)*130+D.PER)%D.PER;const co=250+60*(fbm(x/120*.5,3.3,2)-.4);const z=co+72+hs(i,2)*90,s=.75+.65*hs(i,3);E.set((hs(i,7)-.5)*.16,hs(i,4)*6.28,(hs(i,8)-.5)*.16);M.compose(new THREE.Vector3(x,land(x,z)-.3,z),Q.setFromEuler(E),new THREE.Vector3(s,s,s));pm.setMatrixAt(i,M)}
  const palms=[pm];pm.frustumCulled=false;const pm2=pm.clone();pm2.position.x=D.PER;G.add(pm,pm2);palms.push(pm2);
  pm2.position.x=-D.PER;
  return G};
/* ---------- meeuwen ---------- */
D.initGulls=function(){const P=[],F=[],ix=[];const add=(x,y,z,f)=>{P.push(x,y,z);F.push(f);return P.length/3-1};
  const b=[add(.26,0,0,0),add(.05,.035,.045,0),add(.05,.035,-.045,0),add(-.28,.01,.03,0),add(-.28,.01,-.03,0),add(.05,-.05,0,0)];ix.push(b[0],b[1],b[2],b[1],b[3],b[4],b[1],b[4],b[2],b[0],b[5],b[1],b[0],b[2],b[5],b[5],b[3],b[1],b[5],b[2],b[4],b[5],b[4],b[3]);
  for(const s of[1,-1]){let a0=add(.10,.03,.04*s,0),a1=add(-.08,.02,.04*s,0);for(let i=1;i<=5;i++){const q=i/5,x=.10+.10*Math.sin(q*2.2)-.20*q*q,c=.17*(1-q*.85);const c0=add(x,.03,(.04+.66*q)*s,q),c1=add(x-c,.02,(.04+.66*q)*s,q);ix.push(a0,c0,a1,c0,c1,a1);a0=c0;a1=c1}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('f',new THREE.BufferAttribute(new Float32Array(F),1));g.setIndex(ix);const N=9;g.instanceCount=N;const s=new Float32Array(N*4);for(let i=0;i<N*4;i++)s[i]=hs(i,3);g.setAttribute('s',new THREE.InstancedBufferAttribute(s,4));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,vertexShader:`in float f;in vec4 s;out vec3 vC,vW;uniform float t;uniform vec3 cam;void main(){float a=t*(.10+.05*s.x)+s.y*6.28;vec3 c=vec3(6.+s.z*46.+cos(a)*(16.+20.*s.w),9.+s.x*15.+2.*sin(t*.3+s.y*9.),-8.+s.w*46.+sin(a)*(16.+14.*s.x));vec2 h=vec2(-sin(a),cos(a));
    float fl=sin(t*(6.+2.*s.x)+s.z*9.)*smoothstep(-.2,.5,sin(t*.5+s.w*20.));vec3 p=position;p.y+=f*f*(.10+.34*fl)*.9+f*.05*fl;p.x-=abs(fl)*f*.06;p.yz=mat2(.94,.34,-.34,.94)*p.yz;p*=1.05;vec3 w=vec3(cam.x,0.,cam.z)*vec3(1.,0.,1.)+c+vec3(p.x*h.x-p.z*h.y,p.y,p.x*h.y+p.z*h.x);vW=w;vC=mix(vec3(.82),vec3(.42,.45,.49),smoothstep(.0,.15,f));vC=mix(vC,vec3(.03),smoothstep(.80,.95,f));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`precision highp float;in vec3 vC,vW;out vec4 o;uniform vec3 sunC,amb,sun;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));o=vec4(vC*(sunC*(.10+.14*abs(dot(n,sun)))+amb*.55),1.);}`}));m.frustumCulled=false;return m};
}

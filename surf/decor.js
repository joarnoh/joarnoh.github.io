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
   fragmentShader:`precision highp float;precision highp sampler2D;in vec2 vU;in vec4 vK;in vec3 vW;out vec4 o;uniform vec3 sun,sunC,amb,cam;uniform sampler2D foamT;uniform float haze,vr;uniform vec3 act;
   void main(){float r=dot(vU,vU);if(r>1.)discard;vec3 vd=normalize(vW-cam);float mu=max(dot(vd,sun),0.);vec3 L=sunC*(.115+.10*pow(mu,3.)+(vK.x<.5?.16:.55)*pow(mu,18.))+amb*.62;
    if(vK.x<.5){vec2 uv=vU*.11+vec2(vK.y*7.3,vK.y*3.1);float n=texture(foamT,uv).g,n2=texture(foamT,uv*2.7+.3).g;float d=(1.-r);float n3=texture(foamT,uv*6.1+.7).g;float al=smoothstep(.20,1.05,d*(.40+1.0*n)+(n2-.45)*.75+(n3-.45)*.55)*d;
      float fade=smoothstep(0.,.06,vK.z)*pow(1.-vK.z,1.5);al*=fade*.30*vK.w;vec3 P=vec3(vW.x-act.x,vW.y,vW.z-act.y)/act.z;al*=smoothstep(-.01,.16,P.y);if(P.x<.1&&P.x>-5.&&P.y<1.1){float a1=.17+sqrt(max(.03+2.*(1.-P.y),0.));float df=abs(P.z-vr*a1);al*=mix(1.,smoothstep(.0,.30,df),smoothstep(.1,-.1,P.x)*step(a1,-P.x/1.42+.15));}float up=clamp(vU.y*.5+.5,0.,1.);o=vec4(L*(.86+.36*up+.30*(n2-.45))*al,al);}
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
D.hs=hs;D.fbm=fbm;
/* ---------- rotsen en boten ---------- */
const OV=`in vec3 kl;out vec3 vW,vN,vK;out float vY;uniform vec3 cam;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vY=w.y;vN=mat3(modelMatrix)*normal;vK=kl;gl_Position=projectionMatrix*viewMatrix*w;}`;
const OF=rots=>`precision highp float;precision highp sampler2D;in vec3 vW,vN,vK;in float vY;out vec4 o;uniform vec3 sun,sunC,amb,cam;uniform float haze,t;uniform sampler2D foamT;${Lucht.GLSL}
float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void main(){vec3 V=vW-cam;float d=length(V);vec3 vd=V/d,N=normalize(vN);if(dot(N,vd)>0.)N=-N;vec3 a=vK;float ro=.5;
 ${rots?`float n=texture(foamT,vW.xz*.06+vW.y*.05).g,m=texture(foamT,vW.xy*.17+vW.z*.11).g;vec3 g=vec3(n-.45,0.,m-.45);N=normalize(N+g*.8);a=mix(vec3(.11,.095,.08),vec3(.27,.235,.19),n*.6+m*.5);float nat=s2(1.6,.2,vY+m);a*=mix(1.,.38,nat);a=mix(a,vec3(.05,.085,.025),s2(.55,.8,N.y)*s2(2.2,4.,vY)*.7);ro=mix(.8,.25,nat);float tp=.25+.35*sin(t*.8+vW.x*.2)+1.5*texture(foamT,vec2(vW.x*.05+vW.z*.04,t*.012)).g;float sch=s2(tp+.35,tp-.35,vY)*(.72+.4*texture(foamT,vec2((vW.x+vW.z)*.13,vY*.3+t*.05)).g);`:`float sch=0.;`}
 float nl=max(dot(N,sun),0.);vec3 c=a*(sunC*.30*nl+amb*(.80+.35*N.y));vec3 h=normalize(sun-vd);c+=sunC*pow(max(dot(N,h),0.),mix(90.,10.,ro))*(1.-ro)*.35;float f=pow(1.-max(dot(N,-vd),0.),5.);c+=sky(normalize(reflect(vd,N)+vec3(0.,.15,0.)),6.)*f*(1.-ro)*.5;
 c=mix(c,sunC*.19+amb*.75,sch*.9);c=mix(c,sky(normalize(vec3(vd.x,.045,vd.z)),4.5),1.-exp(-d*haze*.72));o=vec4(c,1.);}`;
D.initExtra=function(lo){const G=new THREE.Group();const mk=(geo,rots)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,vertexShader:OV,fragmentShader:OF(rots),side:THREE.DoubleSide}));return m};
  // rotsformaties: bollen met ruis, in groepen
  D.rotsen=[];for(let k=0;k<3;k++){const g=new THREE.IcosahedronGeometry(1,lo?6:13),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const o=v.clone(),n=fbm(v.x*1.7+k*9+20,v.z*1.7+v.y*1.1+9,4),n2=Math.abs(fbm(v.x*3+v.y*2+k*5+30,v.z*3+20,3)-.45)*2;const n4=fbm(v.x*6+v.y*4+k*3+40,v.z*6-v.y*5+40,3)-.45;const r=.62+.75*n-.28*n2+.16*n4;v.multiplyScalar(r);v.y*=1.15;if(o.y<0)v.y*=1.5;p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();{const N=g.attributes.normal,M=new Map(),sl=i=>Math.round(p.getX(i)*900)+','+Math.round(p.getY(i)*900)+','+Math.round(p.getZ(i)*900);for(let i=0;i<p.count;i++){const q=sl(i),e=M.get(q)||[0,0,0];e[0]+=N.getX(i);e[1]+=N.getY(i);e[2]+=N.getZ(i);M.set(q,e)}for(let i=0;i<p.count;i++){const e=M.get(sl(i)),l=Math.hypot(...e)||1;N.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}}g.setAttribute('kl',new THREE.BufferAttribute(new Float32Array(p.count*3).fill(.2),3));
    for(let q=0;q<5;q++){const m=mk(g,true);m.rotation.set(0,hs(q,k)*6.28,0);const s=3+hs(q+3,k)*7;m.scale.set(s,s*(.7+hs(q,k+7)*.9),s);G.add(m);D.rotsen.push([m,k,q,s])}}
  // boten: romp, kajuit, mast en zeil, met kleur per hoekpunt
  const P=[],K=[],I=[];const tri=(a,b,c,k)=>{const n=P.length/3;P.push(...a,...b,...c);for(let i=0;i<3;i++)K.push(...k);I.push(n,n+1,n+2)},quad=(a,b,c,e,k)=>{tri(a,b,c,k);tri(a,c,e,k)};
  const boot=(zeil)=>{P.length=K.length=I.length=0;const L=zeil?9:7,wd=zeil?1.35:1.5,n=12,wit=[.74,.74,.72],on=zeil?[.03,.09,.15]:[.55,.07,.04];const sec=i=>{const u=i/n,x=(u-.5)*L,w=wd*Math.pow(Math.max(0,1-Math.pow(Math.max(0,u-.28)/.72,2.4)),.8)*(.82+.18*Math.min(1,u*5)),y=.95+.55*u*u;return[[x,y,w],[x,.25,w*.86],[x-.05,-.55,w*.25],[x,-.6,0]]};
    for(let i=0;i<n;i++){const a=sec(i),b=sec(i+1);for(const s of[1,-1]){const f=p=>[p[0],p[1],p[2]*s];quad(f(a[0]),f(b[0]),f(b[1]),f(a[1]),wit);quad(f(a[1]),f(b[1]),f(b[2]),f(a[2]),on);quad(f(a[2]),f(b[2]),f(b[3]),f(a[3]),on)}quad([a[0][0],a[0][1]-.12,a[0][2]],[b[0][0],b[0][1]-.12,b[0][2]],[b[0][0],b[0][1]-.12,-b[0][2]],[a[0][0],a[0][1]-.12,-a[0][2]],[.42,.27,.14])}
    const s0=sec(0);quad(s0[0],s0[1],[s0[1][0],s0[1][1],-s0[1][2]],[s0[0][0],s0[0][1],-s0[0][2]],wit);
    const box=(x0,x1,y0,y1,z,k,t)=>{t=t||0;const a=[x0,y0,z],b=[x1,y0,z],c=[x1-t,y1,z*.86],e=[x0+t*.4,y1,z*.86],m=p=>[p[0],p[1],-p[2]];quad(a,b,c,e,k);quad(m(a),m(b),m(c),m(e),k);quad(b,m(b),m(c),c,k);quad(a,m(a),m(e),e,k);quad(e,c,m(c),m(e),k)};
    if(zeil){box(-1.6,1.3,.9,1.55,.72,wit,.35);box(-1.2,.9,1.12,1.38,.735,[.02,.03,.04],.05);const mx=.7,top=12.5;for(const[a,b]of[[.07,0],[0,.07]])quad([mx-a,.9,-b],[mx+a,.9,b],[mx+a*.6,top,b*.6],[mx-a*.6,top,-b*.6],[.55,.56,.57]);const m=9;for(let i=0;i<m;i++){const y=t=>2.1+t*(top-2.3),a=i/m,b=(i+1)/m,w=t=>4.6*(1-t)*(1+.12*Math.sin(t*3.1)),bl=t=>.55*Math.sin(Math.PI*Math.min(1,t+.1))*(1-t*.4);const pa=[mx-.1,y(a),0],pb=[mx-.1,y(b),0],ma=[mx-w(a)*.5,y(a),bl(a)],mb=[mx-w(b)*.5,y(b),bl(b)],ea=[mx-w(a),y(a),bl(a)*.7],eb=[mx-w(b),y(b),bl(b)*.7];quad(pa,ma,mb,pb,[.80,.79,.75]);quad(ma,ea,eb,mb,[.80,.79,.75])}tri([mx+.1,top*.86,0],[L*.47,1.5,0],[mx+.2,1.6,.75],[.78,.30,.06])}
    else{box(-.6,1.5,.9,2.7,1.0,wit,.35);box(-.45,1.36,1.75,2.4,1.02,[.02,.04,.05],.05);box(-.9,1.7,2.7,2.82,1.12,on);for(const[a,b]of[[.04,0],[0,.04]])quad([-.2-a,2.8,-b],[-.2+a,2.8,b],[-.2+a,5,b],[-.2-a,5,-b],[.5,.5,.5]);box(-3.1,-2.2,.9,1.35,.8,[.45,.30,.12])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('kl',new THREE.BufferAttribute(new Float32Array(K),3));g.setIndex([...I]);const h=g.toNonIndexed();h.computeVertexNormals();return h};
  const gz=boot(true),gv=boot(false);D.boten=[[gz,-150,-330,.5,1.15],[gz,230,-420,-.4,1.3],[gv,330,-120,2.5,1.1],[gz,520,-250,2.9,1],[gv,-60,-430,.2,1.2]].map(([g,x,z,a,s])=>{const m=mk(g,false);m.scale.setScalar(s);G.add(m);return{m,x,z,a}});
  D.zetSpot=(sp,lu)=>{const Zs=Zee.W.Zs;D.rotsen.forEach(([m,k,q,s])=>{const g=[[lu-150,40],[lu+Zs*1.05+90,Zs-34],[lu-90,Zs-8]][k];const n=sp.rots||.7;m.visible=q<5*n;m.position.set(g[0]+(hs(q,k+21)-.5)*46,-s*.24,g[1]+(hs(q,k+31)-.5)*34)});D.boten.forEach((b,i)=>b.m.visible=i<(sp.boten===undefined?3:sp.boten))};
  D.extraStap=(t,lu)=>{for(const b of D.boten){if(!b.m.visible)continue;const x=lu+b.x+Math.cos(b.a)*((t*1.1)%400-200)*.35,z=b.z-Math.sin(b.a)*((t*1.1)%400-200)*.35;const y=Zee.hy(x,z);b.m.position.set(x,y-.1,z);b.m.rotation.set(.05*Math.sin(t*.8+b.x)+.06,b.a,.05*Math.sin(t*.63+b.z)+(Zee.hy(x+3,z)-Zee.hy(x-3,z))/7,'YXZ')}};
  return G};
/* ---------- meeuwen ---------- */
D.initGulls=function(){const P=[],F=[],ix=[];const add=(x,y,z,f)=>{P.push(x,y,z);F.push(f);return P.length/3-1};
  const b=[add(.26,0,0,0),add(.05,.035,.045,0),add(.05,.035,-.045,0),add(-.28,.01,.03,0),add(-.28,.01,-.03,0),add(.05,-.05,0,0)];ix.push(b[0],b[1],b[2],b[1],b[3],b[4],b[1],b[4],b[2],b[0],b[5],b[1],b[0],b[2],b[5],b[5],b[3],b[1],b[5],b[2],b[4],b[5],b[4],b[3]);
  for(const s of[1,-1]){let a0=add(.10,.03,.04*s,0),a1=add(-.08,.02,.04*s,0);for(let i=1;i<=5;i++){const q=i/5,x=.10+.10*Math.sin(q*2.2)-.20*q*q,c=.17*(1-q*.85);const c0=add(x,.03,(.04+.66*q)*s,q),c1=add(x-c,.02,(.04+.66*q)*s,q);ix.push(a0,c0,a1,c0,c1,a1);a0=c0;a1=c1}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('f',new THREE.BufferAttribute(new Float32Array(F),1));g.setIndex(ix);const N=9;g.instanceCount=N;const s=new Float32Array(N*4);for(let i=0;i<N*4;i++)s[i]=hs(i,3);g.setAttribute('s',new THREE.InstancedBufferAttribute(s,4));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,vertexShader:`in float f;in vec4 s;out vec3 vC,vW;uniform float t;uniform vec3 cam;void main(){float a=t*(.10+.05*s.x)+s.y*6.28;vec3 c=vec3(6.+s.z*46.+cos(a)*(16.+20.*s.w),9.+s.x*15.+2.*sin(t*.3+s.y*9.),-8.+s.w*46.+sin(a)*(16.+14.*s.x));vec2 h=vec2(-sin(a),cos(a));
    float fl=sin(t*(6.+2.*s.x)+s.z*9.)*smoothstep(-.2,.5,sin(t*.5+s.w*20.));vec3 p=position;p.y+=f*f*(.10+.34*fl)*.9+f*.05*fl;p.x-=abs(fl)*f*.06;p.yz=mat2(.94,.34,-.34,.94)*p.yz;p*=1.05;vec3 w=vec3(cam.x,0.,cam.z)*vec3(1.,0.,1.)+c+vec3(p.x*h.x-p.z*h.y,p.y,p.x*h.y+p.z*h.x);vW=w;vC=mix(vec3(.82),vec3(.42,.45,.49),smoothstep(.0,.15,f));vC=mix(vC,vec3(.03),smoothstep(.80,.95,f));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`precision highp float;precision highp sampler2D;in vec3 vC,vW;out vec4 o;uniform vec3 sunC,amb,sun;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));o=vec4(vC*(sunC*(.10+.14*abs(dot(n,sun)))+amb*.55),1.);}`}));m.frustumCulled=false;return m};
}

/* surfer.js: de surfer (CC0-lichaam uit mens.js, eigen skelet, houding met inverse kinematica), haar, wetsuit en plank. */
{
const S={}; window.Surfer=S;
const V3=THREE.Vector3,Q4=THREE.Quaternion,M4=THREE.Matrix4;
const v=(x,y,z)=>new V3(x,y,z);
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
S.U={sun:Zee.U.sun,sunC:Zee.U.sunC,amb:Zee.U.amb,skyT:Zee.U.skyT,haze:Zee.U.haze,foamT:Zee.U.foamT,ripT:Zee.U.rip,sh:{value:1},tube:{value:0},tubeC:{value:new V3(.02,.2,.2)},smT:{value:null},smM:{value:new M4()},t:Zee.U.t};
const LIGHT=`uniform vec3 sun,sunC,amb,tubeC;uniform float sh,tube,haze,t;uniform sampler2D smT,foamT,ripT;uniform mat4 smM;${Lucht.GLSL}
float shad(vec3 w,vec3 n){vec4 q=smM*vec4(w+n*.012,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0)))||any(greaterThan(p,vec3(1))))return 1.;float s=0.;
 for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*.0008;s+=step(p.z-.0035,texture(smT,p.xy+o).r);}return s/9.;}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 lit(vec3 alb,vec3 N,vec3 vd,vec3 w,float rough,float f0,float ao,float wrap){
 float s=shad(w,N)*sh;float nl=dot(N,sun);float d=clamp((nl+wrap)/(1.+wrap),0.,1.);vec3 a=mix(amb*(.66+.42*N.y),tubeC*(1.1+.5*N.x),tube)*ao;
 vec3 c=alb*(sunC*.30*d*mix(s,1.,wrap*.25*sh)+a);vec3 h=normalize(sun-vd);float al=rough*rough;float nh=max(dot(N,h),0.);float dn=nh*nh*(al*al-1.)+1.;float nv=max(dot(N,-vd),.02);
 float F=f0+(1.-f0)*pow(1.-nv,5.);float D=min(al*al/(3.1416*dn*dn),60.);c+=sunC*D*.25*(f0+(1.-f0)*pow(1.-max(dot(h,-vd),0.),5.))*max(nl,0.)*s*1.2;
 vec3 R=reflect(vd,N);vec3 rc=R.y>-.05?sky(normalize(vec3(R.x,max(R.y,.02),R.z)),2.+6.*rough):amb*.25;rc=mix(rc,tubeC*1.4,max(tube*.85,ssm(-.0,-.5,R.y)*0.+(R.y<0.?.5:0.)));c+=rc*F*(1.-rough*.75)*ao;return c;}`.replace('float lum','float ssm(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\nfloat lum');
S.LIGHT=LIGHT;S.lo=false;
const FOLD=1;const SKV=`#include <common>
#include <skinning_pars_vertex>
`;
function shade(vs,fs,un,o){return new THREE.ShaderMaterial(Object.assign({glslVersion:THREE.GLSL3,vertexShader:vs,fragmentShader:'precision highp float;precision highp sampler2D;out vec4 o;\n'+LIGHT+fs,uniforms:Object.assign({},S.U,un||{})},o||{}))}
const BVS=SKV+`in float reg,ao;centroid out vec3 vW,vN,vR,vRN;centroid out float vG;centroid out vec2 vA;void main(){
 #include <skinbase_vertex>
 vec3 transformed=position;vec3 objectNormal=normal;
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vR=position;vRN=normal;vG=reg;vA=vec2(ao,1.-skinWeight.x);gl_Position=projectionMatrix*viewMatrix*w;}`;
const BFS=`float p2(float x){return x*x;}float p4(float x){x*=x;return x*x;}float p6(float x){x*=x;return x*x*x;}centroid in vec3 vW,vN,vR,vRN;centroid in float vG;centroid in vec2 vA;uniform float har;uniform vec3 skin,c1,c2,hairC,eyeP,eyeQ,headP;uniform float fem,neckY;uniform float dirt;
void main(){vec3 vd=normalize(vW-cameraPosition),N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 p=vR;vec3 col;float AO=pow(clamp(vA.x,.001,1.),1.25);
 if(vG>1.5){vec3 e=p.x>0.?eyeP:eyeQ;vec3 d=normalize(p-e);float r=length(d.xy-vec2(0.,-.02));col=mix(vec3(.52,.47,.44),vec3(.05,.10,.10),ssm(.60,.53,r)*step(0.,d.z));col*=.45+.55*ssm(.42,.05,d.y);col=mix(col,vec3(.01),ssm(.27,.22,r)*step(0.,d.z));col=lit(col,N,vd,vW,.06,.05,.55*AO+.1,.2);}
 else if(vG>.5){ // neopreen
  float g=texture(foamT,p.xy*5.+p.z*3.).g;vec3 b=c1;float ax=abs(p.x);
  float side=ssm(.020,.016,abs(p.z+.012+.10*(p.y-.35)*0.)-.022*ssm(-.2,.6,p.y))*step(p.y,.60)*step(ax,.26);
  float yoke=ssm(.560,.566,p.y-ax*.22+p.z*.10);float arm=step(.235,ax)*step(-.05,p.y);
  b=mix(b,c2,max(yoke*(1.-arm)*.0,0.));
  float sy=neckY-.189;float shoulder=ssm(sy,sy+.005,p.y+ax*.06)*(1.-step(.36,ax));b=mix(b,c2,shoulder);
  float knee=step(-.36,p.y)*step(p.y,-.17)*step(.02,p.z)*step(p.y,.1);b=mix(b,b*.55+.012,knee);
  // naden
  float se=1e3;se=min(se,abs(p.y+ax*.06-sy-.003)+step(.36,ax));se=min(se,abs(p.y-neckY+.52)+step(.25,ax));se=min(se,abs(p.z+.012)+step(.5,abs(p.y-.1)*0.));se=min(se,abs(p.y+.16-.25*(ax-.13))+step(.1,p.y));se=min(se,abs(p.y+.37)+step(.1,p.y));
  float seam=ssm(.0045,.0015,se);b*=1.-.55*seam;
  vec2 r=texture(ripT,p.xy*1.7+p.zz*.9).xy;float fold=(texture(foamT,vec2(p.x*1.2+p.z,p.y*3.1)).g-.45);
  vec3 up=normalize(cross(N,vec3(.3,.2,.9)));float jn=ssm(.05,.42,vA.y);float wr=sin(p.y*150.+p.x*55.+fold*9.+sin(p.z*60.)*1.6)*.5+sin(p.y*83.-p.x*120.+fold*7.)*.5;
  vec2 weave=vec2(sin(p.x*2600.),sin(p.y*2600.))*.02;
  N=normalize(N+up*(r.x*.018+fold*.05+wr*.17*jn+weave.x)+cross(N,up)*(r.y*.018-seam*.10+weave.y));b*=1.-.22*jn*ssm(.1,.9,wr);
  if(har>.5){float hb=ssm(.075,.070,abs(p.y-(neckY-.415)))*step(ax,.24);float web=step(.35,fract(p.y*52.));b=mix(b,mix(vec3(.03,.032,.036),vec3(.055,.06,.066),web),hb);float pl=ssm(.030,.027,abs(p.y-(neckY-.42)))*ssm(.085,.080,ax)*step(.0,p.z);b=mix(b,vec3(.42,.44,.46),pl);seam=max(seam,ssm(.004,.001,abs(abs(p.y-(neckY-.415))-.073))*step(ax,.24));}
  b*=.88+.24*g;float wet=ssm(.35,.65,texture(foamT,p.xy*.9+p.z).a);col=lit(b,N,vd,vW,mix(.50,.29,wet),.045,.90*AO,.06);}
 else{vec3 a=skin;float n=texture(foamT,p.xy*9.+p.z*6.).g,m=texture(foamT,p.xy*1.3+p.z).a,po=texture(foamT,p.xy*38.+p.z*29.).g;a*=.93+.12*n;a=mix(a,a*vec3(1.12,.86,.80),m*.35);
  vec3 q=p-headP;float front=ssm(.03,.075,q.z);float eyx=abs(p.x)-abs(eyeP.x),eyy=p.y-eyeP.y;
  // blos, neus en oren iets roder; stoppels bij de man
  a=mix(a,a*vec3(1.16,.76,.70),front*.55*exp(-(eyx*eyx*1100.+(eyy+.034)*(eyy+.034)*1100.)));
  a=mix(a,a*vec3(1.15,.80,.75),front*.55*exp(-(p.x*p.x*3200.+(eyy+.036)*(eyy+.036)*2600.)));
  a=mix(a,a*vec3(1.12,.78,.74),ssm(.062,.076,abs(p.x))*ssm(.05,.0,abs(eyy+.01))*.7);
  float fr=ssm(.60,.74,texture(foamT,p.xy*4.2).b)*exp(-(eyy+.028)*(eyy+.028)*1400.)*front;a*=1.-.16*fr;
  float ly=p.y-(eyeP.y-.0665);float beard=ssm(.012,-.012,ly+.004-abs(p.x)*.45+.0)*ssm(-.075,-.05,ly)*ssm(.012,.045,q.z+.02);a=mix(a,a*vec3(.66,.66,.70),beard*(1.-fem)*(.45+.55*step(.45,po))*.62);
  float bs=.55+.45*sin(p.x*1500.+p.y*900.*sign(p.x));float brow=exp(-p4(abs(eyx-.004)/.0195))*exp(-p2((eyy-.0215-.0045*(1.-p2(eyx/.02)))/mix(.0042,.0030,fem)));a=mix(a,hairC*.42,clamp(brow*1.2,0.,1.)*mix(.55,1.,bs)*.9*front);
  float lash=exp(-p4(eyx/.0175))*exp(-p2((eyy-.0045)/mix(.0020,.0028,fem)));a=mix(a,a*.22,lash*front*.9);
  float lw=.0082*(1.-.45*p2(min(abs(p.x)/.024,1.)));float lip=exp(-p4(abs(p.x)/.0235))*exp(-p4(ly/lw));a=mix(a,a*vec3(1.0,.55,.53)*(.92+.16*sin(p.x*1900.)),lip*front*(.62+.33*fem));
  a*=1.-.55*exp(-p2(ly/.0011))*exp(-p6(abs(p.x)/.021))*front;
  a*=mix(vec3(.62,.40,.34),vec3(1),ssm(.05,.75,AO));
  vec3 N2=normalize(N+(vec3(po,n,po)-.45)*.10);
  float s0=sh*shad(vW,N);float nl=dot(N,sun);vec3 w3=vec3(.42,.20,.13);vec3 dif=clamp((nl+w3)/(1.+w3),0.,1.)*mix(s0,1.,.12*sh);
  vec3 am=mix(amb*(.60+.40*N.y)+amb*vec3(.05,.12,.12)*(1.-N.y),tubeC*(1.1+.5*N.x),tube)*AO;
  col=a*(sunC*.30*dif+am*vec3(1.06,.98,.93));
  vec3 h=normalize(sun-vd);float nh=max(dot(N2,h),0.);float D=pow(nh,42.)*3.2+pow(nh,240.)*9.;float nv=max(dot(N2,-vd),.02);float fr2=.03+.97*pow(1.-nv,5.);
  col+=sunC*D*.028*max(nl,0.)*s0*(1.+2.*lip);vec3 Rr=reflect(vd,N2);col+=mix(sky(normalize(vec3(Rr.x,max(Rr.y,.03),Rr.z)),5.),tubeC*1.4,tube*.8)*fr2*.34*AO;
  col+=a*sunC*vec3(.05,.014,.008)*p2(max(dot(vd,sun),0.))*p2(1.-max(dot(N,-vd),0.))*sh;}
 o=vec4(col,1.);}`;
const DEPTH_FS='out vec4 o;void main(){o=vec4(gl_FragCoord.z,0.,0.,1.);}';
const HVS=SKV+`in vec4 hq;out vec3 vW,vN,vT;out vec4 vH;uniform float t,sway;void main(){
 #include <skinbase_vertex>
 vec3 transformed=position;vec3 objectNormal=normal;
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 float k=hq.y*hq.y;transformed+=vec3(sin(t*7.+hq.x*9.)*.012-sway*.10,sin(t*9.+hq.x*5.)*.008,cos(t*6.+hq.x*7.)*.010)*k*hq.z;
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vH=hq;gl_Position=projectionMatrix*viewMatrix*w;}`;
const HFS=`in vec3 vW,vN;in vec4 vH;uniform vec3 hairC;void main(){vec3 vd=normalize(vW-cameraPosition),N=normalize(vN);if(!gl_FrontFacing)N=-N;
 float s=texture(foamT,vec2(vH.x*7.,vH.y*.12)).g,s2=texture(foamT,vec2(vH.x*31.,vH.y*.3)).g;vec3 a=hairC*(.40+.80*s)*(.7+.6*s2)*(.50+.50*vH.w)*(.75+.5*fract(vH.x*37.7));N=normalize(N+vec3(s-.4,0.,s2-.4)*.7+(fract(vH.x*91.3)-.5)*.35);
 vec3 c=lit(a,N,vd,vW,.52,.04,.45+.55*vH.w,.3);o=vec4(c,1.);}`;

S.shade=(a,b,c,d)=>shade(a,b,c,d);
/* ---------- lichaam ---------- */
S.make=function(o){
  const D=window.MENS,k=o.vrouw?1:0,n=D.n;const P=dec(D.p,Int16Array),W=dec(D.sw,Uint8Array),I=dec(D.si,Uint8Array),R=dec(D.su,Uint8Array),T=dec(D.t,Uint16Array);
  const g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),reg=new Float32Array(n),sw=new Float32Array(n*4);
  for(let i=0;i<n*3;i++)pos[i]=P[k*n*3+i]/32767*D.sc;for(let i=0;i<n;i++)reg[i]=R[k*n+i];for(let i=0;i<n*4;i++)sw[i]=W[i]/255;
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(T,1));g.computeVertexNormals();
  const N=g.attributes.normal; // neopreen heeft dikte
  for(let i=0;i<n;i++)if(reg[i]===1)for(let c=0;c<3;c++)pos[i*3+c]+=N.array[i*3+c]*.0055;
  const AOa=dec(D.ao,Uint8Array),ao=new Float32Array(n);for(let i=0;i<n;i++)ao[i]=AOa[k*n+i]/255;g.setAttribute('ao',new THREE.BufferAttribute(ao,1));
  g.setAttribute('reg',new THREE.BufferAttribute(reg,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(I),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
  const J=D.J[k].map(a=>v(...a)),E=D.E[k].map(a=>v(...a)),eye=D.eye[k];
  const bones=J.map(()=>new THREE.Bone()),root=new THREE.Group();
  J.forEach((j,i)=>{const p=D.par[i];if(p<0){bones[i].position.copy(j);root.add(bones[i])}else{bones[i].position.copy(j).sub(J[p]);bones[p].add(bones[i])}});
  root.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);
  const un={skin:{value:v(...(o.skin||[.60,.37,.25]))},c1:{value:v(...(o.c1||[.026,.030,.037]))},c2:{value:v(...(o.c2||[.02,.16,.22]))},hairC:{value:v(...(o.hair||[.16,.09,.04]))},eyeP:{value:v(...eye[0])},eyeQ:{value:v(...eye[1])},headP:{value:J[5].clone().add(v(0,.06,.0))},fem:{value:k},neckY:{value:J[4].y},har:{value:0},sway:{value:0}};
  const mk=(geo,mat)=>{const m=new THREE.SkinnedMesh(geo,mat);m.frustumCulled=false;m.bind(sk,new M4());root.add(m);return m};
  const body=mk(g,shade(BVS,BFS,un));
  const dm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:BVS,fragmentShader:'precision highp float;'+DEPTH_FS,side:THREE.DoubleSide});
  body.userData.depth=dm;
  const hair=mk(hairGeo(pos,N.array,T,J,eye,k,n),shade(HVS,HFS,un,{side:THREE.DoubleSide}));hair.userData.depth=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:HVS,fragmentShader:'precision highp float;'+DEPTH_FS,uniforms:{t:S.U.t,sway:un.sway},side:THREE.DoubleSide});
  return new Rig(root,bones,J,E,D,un,k);
};
/* haar: schedelkap plus honderden natte plukken */
const o_lo=()=>S.lo;
function hairGeo(pos,nor,T,J,eye,k,n){
  const hc=v(0,(eye[0][1]+.035),J[5].z+.012),P=[],N=[],H=[],SI=[],SW=[],ix=[];let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const inH=i=>{const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(y<eye[0][1]-.09)return -1;const dy=y-hc.y,dz=z-hc.z;const line=dz>0?(.030+.10*dz-Math.abs(x)*.42*(1-dz/.12)):(-.085-.0*dz);const li2=Math.abs(x)>.052&&dz>-.035&&dz<.055?.012:-1;return dy-Math.max(line,li2)};
  const map=new Map(),cand=[];
  for(let q=0;q<T.length;q+=3){const a=T[q],b=T[q+1],c=T[q+2];if(inH(a)<0||inH(b)<0||inH(c)<0)continue;const o=[a,b,c].map(i=>{if(!map.has(i)){map.set(i,P.length/3);const e=Math.min(1,inH(i)/.03),r=.004+.010*e;for(let c=0;c<3;c++){P.push(pos[i*3+c]+nor[i*3+c]*r);N.push(nor[i*3+c])}H.push(Math.atan2(pos[i*3],pos[i*3+2]-hc.z)*1.1,.2,0,.7);SI.push(5,0,0,0);SW.push(1,0,0,0);cand.push(i)}return map.get(i)});ix.push(...o)}
  const strand=(p0,d0,len,w,seg,grav,stiff,hx,sway,shr)=>{const p=p0.clone(),d=d0.clone();const b0=P.length/3;for(let s=0;s<=seg;s++){const u=s/seg;const out=p.clone().sub(hc).normalize();const side=d.clone().cross(out).normalize();const wi=w*(1-.75*u*u);for(const e of[-1,1]){P.push(p.x+side.x*wi*e,p.y+side.y*wi*e,p.z+side.z*wi*e);const no=out.clone().addScaledVector(side,e*.5).normalize();N.push(no.x,no.y,no.z);H.push(hx,u,sway,shr+(1-shr)*(.35+.65*u));SI.push(5,0,0,0);SW.push(1,0,0,0)}
      if(s<seg){const a=b0+s*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
      d.y-=grav/seg;d.normalize();p.addScaledVector(d,len/seg);
      const r=v((p.x-hc.x)/.079,(p.y-hc.y+.015)/.118,(p.z-hc.z+.006)/.104),l=r.length();if(l<1.02&&p.y>J[4].y+.03){const m=1.02/Math.max(l,.2);p.set(hc.x+r.x*.079*m,hc.y-.015+r.y*.118*m,hc.z-.006+r.z*.104*m)}}};
  const m=(k?1500:1700)*(o_lo()?.55:1);
  for(let q=0;q<m;q++){const i=cand[Math.floor(rnd()*cand.length)];const p=v(pos[i*3],pos[i*3+1],pos[i*3+2]),no=v(nor[i*3],nor[i*3+1],nor[i*3+2]);const hx=rnd();p.addScaledVector(no,.004+.008*rnd());
    if(k){ // naar achteren in een staart
      const tail=v(0,hc.y+.015,hc.z-.112);const d=tail.clone().sub(p);const len=d.length()*1.02;d.normalize().addScaledVector(no,.35).normalize();strand(p,d,len,.0030,6,.25,0,hx,0,.6)
    }else{const d=no.clone().multiplyScalar(.55).add(v((rnd()-.5)*.7,-.10,-.55+(rnd()-.5)*.6)).normalize();strand(p,d,.050+.055*rnd(),.0034,5,2.4,0,hx,.35,.45)}}
  if(k)for(let q=0;q<420;q++){const a=rnd()*6.283,r=.016*Math.sqrt(rnd());const p=v(Math.cos(a)*r,hc.y+.015+Math.sin(a)*r,hc.z-.112);const d=v(Math.cos(a)*.25,.15+Math.sin(a)*.25,-1).normalize();strand(p,d,.26+.10*rnd(),0.0032,9,3.6,0,rnd(),1.2,.5)}
  const g=new THREE.BufferGeometry();const F=(a,c)=>new THREE.BufferAttribute(new Float32Array(a),c);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(N,3));g.setAttribute('hq',F(H,4));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(SI),4));g.setAttribute('skinWeight',F(SW,4));g.setIndex(ix);return g}

/* ---------- skelet en houding ---------- */
const id=Object.fromEntries(window.MENS.names.map((x,i)=>[x,i]));
const qE=(x,y,z,ord)=>new Q4().setFromEuler(new THREE.Euler(x,y,z,ord||'YXZ'));
function basis(d,p){const x=d.clone().normalize(),z=p.clone().addScaledVector(x,-p.dot(x)).normalize(),y=z.clone().cross(x);return new Q4().setFromRotationMatrix(new M4().makeBasis(x,y,z))}
class Rig{
  constructor(root,b,J,E,D,un,k){Object.assign(this,{root,b,J,E,un,k});this.par=D.par;this.w=J.map(()=>new Q4());this.p=J.map(j=>j.clone());
    this.L=(a,c)=>J[id[a]].distanceTo(J[id[c]]);this.legH=J[id.thR].y-J[id.ftR].y;this.sole=.076;
    this.limb={};for(const s of'LR'){this.limb['a'+s]=this.rest('ua'+s,'la'+s,'ha'+s,v(0,-.2,-1));this.limb['l'+s]=this.rest('th'+s,'sh'+s,'ft'+s,v(0,0,1))}}
  rest(a,m,e,pole){const J=this.J,A=J[id[a]],M=J[id[m]],E=J[id[e]];const mid=M.clone().sub(A.clone().lerp(E,.5));const p=mid.length()>.03?mid:pole;return{a:id[a],m:id[m],e:id[e],l1:A.distanceTo(M),l2:M.distanceTo(E),q1:basis(M.clone().sub(A),p).invert(),q2:basis(E.clone().sub(M),p).invert()}}
  /* wereldstand van bot i zetten en positie van kinderen bijwerken */
  set(i,q){this.w[i].copy(q);const p=this.par[i];if(p<0)this.b[i].quaternion.copy(q);else this.b[i].quaternion.copy(this.w[p]).invert().multiply(q)}
  pos(i){const p=this.par[i];return this.p[i].copy(this.J[i]).sub(this.J[p]).applyQuaternion(this.w[p]).add(this.p[p])}
  ik(l,target,pole){const A=this.pos(l.a),t=target.clone().sub(A);let d=Math.min(t.length(),(l.l1+l.l2)*.998);d=Math.max(d,Math.abs(l.l1-l.l2)+.02);t.normalize();
    const c=(l.l1*l.l1+d*d-l.l2*l.l2)/(2*l.l1*d),h=l.l1*Math.sqrt(Math.max(0,1-c*c));const po=pole.clone().addScaledVector(t,-pole.dot(t)).normalize();
    const M=A.clone().addScaledVector(t,l.l1*c).addScaledVector(po,h),E=A.clone().addScaledVector(t,d);
    const d1=M.clone().sub(A),d2=E.clone().sub(M);this.set(l.a,basis(d1,po).multiply(l.q1));this.pos(l.m);this.set(l.m,basis(d2,po).multiply(l.q2));this.pos(l.e);return E}
  /* houding in plankruimte: neus = +x, dek = y 0, golf = -z. pr: zie spel.js */
  pose(o){
    const f=o.face||1; // 1: gezicht naar de golf (-z)
    const c=o.crouch,s=this.legH/.92;
    const base=Math.PI; // model kijkt naar +z; draai naar -z
    const hipY=(.90-.40*c)*s, lean=o.lean||0, tw=o.twist||0, fwd=o.fwd||0;
    const hp=v(-.12+fwd*.16+(o.hx||0),hipY+(o.hy||0),.10+.13*c+lean*.10);
    const yaw=base-.55-tw*.45, bend=.30+.52*c+(o.bend||0);
    const qh=qE(0,yaw,0).multiply(qE(bend*.45,0,-lean*.35)); this.p[0].copy(hp);this.set(0,qh);
    const chain=['sp1','sp2','chest'];let q=qh.clone();chain.forEach((n,i)=>{this.pos(id[n]);q=q.clone().multiply(qE(bend*.24,-(.12+tw*.24),-lean*.10));this.set(id[n],q)});
    const chestQ=q;
    // hoofd kijkt vooruit langs de golf
    const look=o.look||v(1,-.12,-.12);const lq=new Q4().setFromRotationMatrix(new M4().lookAt(look.clone().normalize(),v(0,0,0),v(0,1,0)));
    this.pos(id.neck);const nq=chestQ.clone().slerp(lq,.45);this.set(id.neck,nq);this.pos(id.head);this.set(id.head,chestQ.clone().slerp(lq,.86));
    // armen
    for(const S2 of'LR'){const fr=S2==='R';this.pos(id['cla'+S2]);const up=(fr?o.armF.y:o.armB.y);this.set(id['cla'+S2],chestQ.clone().multiply(qE(0,0,(fr?-1:1)*Math.max(0,up-.15)*.5)));
      const l=this.limb['a'+S2];const a=fr?o.armF:o.armB;const sh=this.pos(l.a).clone();const reach=(l.l1+l.l2);
      const tg=sh.clone().add(v(a.x,a.y,a.z).multiplyScalar(reach));const pole=(fr?o.poleF:o.poleB)||v(fr?-.25:-.4,-.7,.55);this.ik(l,tg,pole);
      const hd=tg.clone().sub(sh).normalize();const qa=this.w[l.m].clone();this.set(id['ha'+S2],qa.multiply(qE((fr?o.wristF:o.wristB)||0,0,0)))}
    // benen: voeten vast op de plank
    const FF=o.footF||v(.34,0,0),FB=o.footB||v(-.56,0,0);
    const feet=[['R',FF,base-(o.angF!==undefined?o.angF:.62)],['L',FB,base-(o.angB!==undefined?o.angB:-.08)]];
    for(const[S2,F,yw]of feet){const l=this.limb['l'+S2];const lift=(S2==='R'?o.liftF:o.liftB)||0,pit=(S2==='R'?o.pitF:o.pitB)||0;const qf=qE(pit,yw,0);
      const an=v(0,this.sole,0).add(v(0,0,-.055).applyQuaternion(qf)).add(F);an.y+=lift;
      const kn=v(Math.sin(yw),0,Math.cos(yw)).multiplyScalar(1).add(v(S2==='R'?-.16-.25*c:.42*c+.18,.25,0));if(o.kneeP)kn.add(o.kneeP);this.ik(l,an,kn);this.set(id['ft'+S2],qf.clone())}
    this.b[0].position.copy(this.p[0]);this.meng();
  }
  /* vloeiend van de ene naar de andere houding */
  bewaar(d){this.sn=this.b.map(b=>b.quaternion.clone());this.sp=this.b[0].position.clone();this.sk=0;this.sd=d||.45}
  meng(){if(this.sn&&this.sk<1){const u=this.sk*this.sk*(3-2*this.sk);this.b.forEach((b,i)=>{TQ.copy(this.sn[i]).slerp(b.quaternion,u);b.quaternion.copy(TQ)});this.b[0].position.lerpVectors(this.sp,this.p[0],u)}}
  tijd(dt){if(this.sn&&this.sk<1){this.sk+=dt/this.sd;if(this.sk>=1)this.sn=null}}
  /* plat op de plank, peddelen: ph = slag, act = kracht, duik = onder een golf door */
  prone(o){const s=this.legH/.92,Q0=new Q4().setFromRotationMatrix(new M4().makeBasis(v(0,0,-1),v(1,0,0),v(0,-1,0)));const ar=o.arch===undefined?1:o.arch,ro=Math.sin(o.ph)*.10*o.act;
    this.p[0].set(-.20,.145,0);let q=Q0.clone().multiply(qE(-.10*ar,ro,0));this.set(0,q);for(const n of['sp1','sp2','chest']){this.pos(id[n]);q=q.clone().multiply(qE(-.20*ar,ro*.8,0));this.set(id[n],q)}
    const lq=new Q4().setFromRotationMatrix(new M4().lookAt(o.look||v(1,.12,0),v(0,0,0),v(0,1,0)));this.pos(id.neck);this.set(id.neck,q.clone().slerp(lq,.5));this.pos(id.head);this.set(id.head,q.clone().slerp(lq,.95));
    for(const S2 of'LR'){const sd=S2==='L'?-1:1;this.pos(id['cla'+S2]);const f=o.ph+(S2==='R'?Math.PI:0);const up=Math.max(0,Math.sin(f));this.set(id['cla'+S2],q.clone().multiply(qE(0,0,(S2==='L'?1:-1)*.25*Math.cos(f)*o.act)));const l=this.limb['a'+S2],sh=this.pos(l.a).clone();
      const st=v(sh.x+.10+.50*Math.cos(f),.10+(Math.sin(f)>0?.24:.40)*Math.sin(f),sd*(.34+.06*up)),ru=v(.34,.06,sd*.225);const tg=ru.lerp(st,o.act);this.ik(l,tg,v(-.15,.75,sd*.65));const qa=this.w[l.m].clone();this.set(id['ha'+S2],qa.multiply(qE(.15,0,0)))}
    for(const S2 of'LR'){const sd=S2==='L'?-1:1,l=this.limb['l'+S2];const k=Math.sin(o.ph*2+(sd>0?0:3.1))*.035*o.act;this.ik(l,v(-.20-.955*s,.15+k+.03,sd*.095),v(0,-1,sd*.15));this.set(id['ft'+S2],Q0.clone().multiply(qE(1.05,0,0)))}
    this.b[0].position.copy(this.p[0]);this.meng()}
  /* rechtop zittend wachten op een golf */
  zit(o){const s=this.legH/.92,t=o.t||0,q0=qE(.05+.03*Math.sin(t*1.1),Math.PI/2,0);this.p[0].set(-.30,.165,0);this.set(0,q0);let q=q0;for(const n of['sp1','sp2','chest']){this.pos(id[n]);q=q.clone().multiply(qE(.07+.012*Math.sin(t*1.7),0,0));this.set(id[n],q)}
    const lk=o.look||v(1,0,-.6);const lq=new Q4().setFromRotationMatrix(new M4().lookAt(lk.clone().normalize(),v(0,0,0),v(0,1,0)));this.pos(id.neck);this.set(id.neck,q.clone().slerp(lq,.4));this.pos(id.head);this.set(id.head,q.clone().slerp(lq,.85));
    for(const S2 of'LR'){const sd=S2==='L'?-1:1;this.pos(id['cla'+S2]);this.set(id['cla'+S2],q.clone());const l=this.limb['a'+S2];this.pos(l.a);this.ik(l,v(.10,.27,sd*.24),v(-.5,-.1,sd*.8));this.set(id['ha'+S2],this.w[l.m].clone().multiply(qE(.3,0,0)));
      const g=this.limb['l'+S2];this.ik(g,v(.10+.05*Math.sin(t*1.3+sd),-.52,sd*(.30+.03*Math.sin(t+sd))),v(.75,.35,sd*.55));this.set(id['ft'+S2],qE(.35,Math.PI/2-sd*.25,0))}
    this.b[0].position.copy(this.p[0]);this.meng()}
  /* kitesurfen: gezicht naar de kite (-z), bar in de handen, s = vaarrichting (+1 of -1) */
  kite(o){const c=o.crouch,s=this.legH/.92,sg=o.s,base=Math.PI;const tk=o.tuck||0;const hipY=(.90-.36*c)*s*(1-.42*tk);this.p[0].set(-.05*sg*(1-tk),hipY,.03+.10*c+.10*tk);const bend=.06+.34*c+.45*tk;
    const qh=qE(0,base-.30*sg-(o.twist||0)*.3,0).multiply(qE(bend*.5,0,0));this.set(0,qh);let q=qh.clone();for(const n of['sp1','sp2','chest']){this.pos(id[n]);q=q.clone().multiply(qE(bend*.18,-.06*sg-(o.twist||0)*.12,0));this.set(id[n],q)}
    const lq=new Q4().setFromRotationMatrix(new M4().lookAt(o.look||v(sg,-.05,-.35),v(0,0,0),v(0,1,0)));this.pos(id.neck);this.set(id.neck,q.clone().slerp(lq,.45));this.pos(id.head);this.set(id.head,q.clone().slerp(lq,.86));
    const bar=o.bar,ax=o.barAx;for(const S2 of'LR'){const sd=S2==='L'?-1:1;this.pos(id['cla'+S2]);this.set(id['cla'+S2],q.clone());const l=this.limb['a'+S2];this.pos(l.a);const gr=(o.grab||0)*((sd===sg)?0:1);const tg=bar.clone().addScaledVector(ax,sd*.15);if(gr>.01)tg.lerp(v(sd*.12,.10,.20),gr);this.ik(l,tg,v(sd*.55,-.85,.1));this.set(id['ha'+S2],this.w[l.m].clone().multiply(qE(-.10,0,0)))}
    for(const S2 of'LR'){const sd=S2==='L'?-1:1,l=this.limb['l'+S2],yw=base-sd*.24;const qf=qE(0,yw,0);const an=v(sd*.27,this.sole+.022,.055).applyAxisAngle(v(0,0,1),0);this.ik(l,an,v(sd*.22,.25,-1));this.set(id['ft'+S2],qf)}
    this.b[0].position.copy(this.p[0]);this.meng()}
}
const TQ=new Q4();
S.id=id;S.qE=qE;
/* ---------- plank ---------- */
S.LEN=1.83;
S.board=function(){
  const L=S.LEN,NX=64,NR=28,P=[],UV=[],ix=[];
  const half=u=>{ // omtrek, u 0 staart..1 neus
    const t=u*2-1; let w=.246*Math.pow(Math.max(0,1-Math.pow(Math.abs(t+.06),t>-.06?2.55:3.1)*(t>-.06?.905:1.135*.98)),.62);
    if(u<.05){w=Math.max(w,.0);w*=.86+.14*(u/.05)} if(u>.985)w*=Math.sqrt(Math.max(0,(1-u)/.015));return Math.max(w,.0015)};
  const rock=u=>.145*Math.pow(Math.max(0,(u-.5)/.5),2.7)+.052*Math.pow(Math.max(0,(.45-u)/.45),2.2);
  const th=u=>.063*Math.pow(Math.sin(Math.PI*Math.min(.985,Math.max(.02,.06+.90*u))),.52);
  S.deck=x=>{const u=x/L+.5;return rock(u)+th(u)*.5};
  for(let i=0;i<=NX;i++){const e=i/NX,u=.5-.5*Math.cos(Math.PI*e)*(.55)-.5*.45*(1-2*e),w=half(u),h=th(u)*Math.min(1,w/.06),r=rock(u);
    for(let j=0;j<NR;j++){const a=j/NR*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);const z=w*Math.sign(ca)*Math.pow(Math.abs(ca),.62);
      const top=sa>=0;let y=(top?h*.5:-h*.5)*Math.pow(Math.abs(sa),top?.72:.55);if(!top)y+=.006*Math.pow(Math.max(0,1-Math.abs(z/w)*1.3),1)*(1-u);
      const swallow=u<.045?Math.max(0,1-Math.abs(z)/.05)*0.0:0;P.push((u-.5)*L+swallow,r+y,z);UV.push(u,z,top?1:0)}}
  for(let i=0;i<NX;i++)for(let j=0;j<NR;j++){const a=i*NR+j,b=i*NR+(j+1)%NR,c=a+NR,d=b+NR;ix.push(a,b,c,b,d,c)}
  for(const[i,s]of[[0,1],[NX,-1]]){const c=P.length/3,b=i*NR;P.push(P[b*3],rock(i/NX),0);UV.push(i/NX,0,1);for(let j=0;j<NR;j++){const a=b+j,d=b+(j+1)%NR;s>0?ix.push(c,d,a):ix.push(c,a,d)}}
  // drie vinnen
  const fin=(x,z,tilt,hh,ba)=>{const n=9;for(const sd of[1,-1]){const b=P.length/3;for(let i=0;i<=n;i++){const q=i/n;const y=-hh*q,ch=ba*Math.pow(1-q,.62)+.006,xo=-ba*.95*Math.pow(q,1.7);const r0=rock(x/L+.5)-.026;
      for(const e of[1,.5,0]){P.push(x+xo+ch*(e-.5)+ba*.0,r0+y,z+tilt*q*hh+sd*(e===.5?.0042*(1-q*.8):0));UV.push(9,q,0)}}
      for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=b+i*3+j;sd>0?ix.push(a,a+1,a+3,a+1,a+4,a+3):ix.push(a,a+3,a+1,a+1,a+3,a+4)}}};
  fin(-.79,0,0,.115,.105);fin(-.60,.135,.32,.112,.108);fin(-.60,-.135,-.32,.112,.108);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('buv',new THREE.BufferAttribute(new Float32Array(UV),3));g.setIndex(ix);g.computeVertexNormals();
  const vs=`in vec3 buv;out vec3 vW,vN,vU,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=position;vN=normalize(mat3(modelMatrix)*normal);vU=buv;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const fs=`in vec3 vW,vN,vU,vL;uniform vec3 b1,b2,b3;uniform float des;void main(){vec3 vd=normalize(vW-cameraPosition),N=normalize(vN);if(!gl_FrontFacing)N=-N;float u=vU.x,z=vU.y;vec3 a=vec3(.80,.79,.75);float rough=.10;
   if(u>5.){a=mix(vec3(.02),b1,.35);rough=.15;}
   else{float x=(u-.5)*1.83;
    if(des<.5){float q=x*.8+abs(z)*1.15;a=mix(a,b1,ssm(.440,.443,q));a=mix(a,b2,ssm(.500,.503,q));a=mix(a,b3,ssm(.560,.563,q));a=mix(a,vec3(.80,.79,.75),ssm(.620,.623,q));}
    else if(des<1.5){float q=z*3.6+.10*sin(x*3.1+.8);a=mix(a,b1,ssm(-.32,-.315,q)*ssm(.16,.155,q));a=mix(a,b2,ssm(-.32,-.315,q)*ssm(-.17,-.175,q));a=mix(a,b3,ssm(-.17,-.165,q)*ssm(-.03,-.035,q));}
    else if(des<2.5){float d=length(vec2(x-.38,z*1.02));a=mix(b2,a,ssm(.095,.099,d));for(int i=0;i<4;i++){float r=.13+float(i)*.055;a=mix(a,i%2==0?b1:b3,ssm(r-.001,r+.002,d)*ssm(r+.026,r+.023,d));}}
    else{a=mix(b1,b2,ssm(-.55,.75,x+z*.4));a=mix(a,b3,ssm(.7,.703,x+abs(z)*.6)*.9);}
    float st=ssm(.0032,.0022,abs(z));a=mix(a,vec3(.20,.10,.05),st*.85); // stringer
    if(vU.z>.5&&N.y*0.+vL.y>-1.){ // wax en grip
     float wx=texture(foamT,vec2(x,z)*6.).b*.6+texture(foamT,vec2(x,z)*2.3).g*.5;float wz=ssm(-.32,-.2,x)*ssm(.62,.45,x)*ssm(.20,.15,abs(z));a=mix(a,a*.92+.05,wz*wx);rough=mix(rough,.62,wz*ssm(.2,.6,wx));
     float pad=step(-.80,x)*step(x,-.46)*step(abs(z),.135-.10*max(0.,-x-.70));float gr=step(.18,fract(x*34.))*step(.10,fract(z*34.));if(pad>.5){a=vec3(.020,.022,.026)*(.6+.7*gr);if(abs(x+.63)<.006||abs(abs(z)-.055)<.003)a=vec3(.004);rough=.7;}}}
   vec2 dr=vec2(texture(foamT,vL.xz*2.7).b,texture(foamT,vL.xz*2.7+.02).b);N=normalize(N+vec3(dr.x-dr.y,0.,dr.y-dr.x)*.10*step(rough,.5));
   o=vec4(lit(a,N,vd,vW,rough,.045,1.,.0),1.);}`;
  const un={b1:{value:v(.70,.10,.05)},b2:{value:v(.85,.38,.04)},b3:{value:v(.03,.22,.30)},des:{value:0}};
  const m=new THREE.Mesh(g,shade(vs,fs,un,{side:THREE.DoubleSide}));m.frustumCulled=false;m.userData.un=un;m.userData.depth=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vs,fragmentShader:'precision highp float;'+DEPTH_FS,side:THREE.DoubleSide});
  // leash
  const cu=new THREE.CatmullRomCurve3([v(-.84,.075,0),v(-.87,.12,.05),v(-.80,.085,.14),v(-.66,.075,.17),v(-.54,.09,.10),v(-.47,.115,.05)]);const lg=new THREE.TubeGeometry(cu,40,.0042,6);const lm=new THREE.Mesh(lg,shade(`out vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vW,vN;void main(){vec3 vd=normalize(vW-cameraPosition);o=vec4(lit(vec3(.02,.06,.08),normalize(vN),vd,vW,.25,.05,1.,0.),1.);}`));lm.frustumCulled=false;m.add(lm);S.leash=lm;
  return m};

/* ---------- kiteboard ---------- */
const BVSH=`in vec3 buv;out vec3 vW,vN,vU,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=position;vN=normalize(mat3(modelMatrix)*normal);vU=buv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const mesh=(P,UV,ix,fs,un)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('buv',new THREE.BufferAttribute(new Float32Array(UV),3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,shade(BVSH,'in vec3 vW,vN,vU,vL;'+fs,un,{side:THREE.DoubleSide}));m.frustumCulled=false;m.userData.un=un;return m};
S.twintip=function(){const L=1.38,NX=44,NR=24,P=[],UV=[],ix=[];const rk=u=>.045*Math.pow(Math.abs(u*2-1),2.2);
  for(let i=0;i<=NX;i++){const u=i/NX,t=Math.abs(u*2-1),w=.205*Math.pow(Math.max(0,1-Math.pow(t,7)*.98),.5)*(1-.16*t*t)+.001;for(let j=0;j<NR;j++){const a=j/NR*6.2832,ca=Math.cos(a),sa=Math.sin(a);const z=w*Math.sign(ca)*Math.pow(Math.abs(ca),.35);const y=.009*Math.sign(sa)*Math.pow(Math.abs(sa),.5);P.push((u-.5)*L,rk(u)+y,z);UV.push(u,z,sa>=0?1:0)}}
  for(let i=0;i<NX;i++)for(let j=0;j<NR;j++){const a=i*NR+j,b=i*NR+(j+1)%NR,c=a+NR,d=b+NR;ix.push(a,b,c,b,d,c)}
  const box=(x0,x1,y0,y1,z0,z1,k)=>{const F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];const V=[];for(const x of[x0,x1])for(const y of[y0,y1])for(const z of[z0,z1])V.push([x,y,z]);for(const f of F){const b=P.length/3;for(const q of f){P.push(...V[q]);UV.push(k,0,1)}ix.push(b,b+1,b+2,b,b+2,b+3)}};
  for(const s of[-1,1]){for(const z of[-.15,.15])box(s*.60-.035,s*.60+.035,rk(.5+s*.43)-.052,rk(.5+s*.43)-.005,z-.004,z+.004,8);
    box(s*.27-.055,s*.27+.055,.008,.026,-.135,.150,7);
    // voetband
    const n=10;for(let i=0;i<n;i++){const a0=Math.PI*i/n,a1=Math.PI*(i+1)/n;const p=(a,x)=>[s*.27+x*1+.075*-Math.cos(a)*.0,.018+.088*Math.sin(a),-.045-.075*Math.cos(a)*0];const q=(a,dz)=>[s*.27-.068*Math.cos(a),.018+.090*Math.sin(a),-.055+dz];const b=P.length/3;for(const w of[q(a0,-.032),q(a0,.032),q(a1,-.032),q(a1,.032)]){P.push(...w);UV.push(6,0,1)}ix.push(b,b+1,b+2,b+1,b+3,b+2)}}
  box(-.05,.05,.010,.040,-.012,.012,6);
  return mesh(P,UV,ix,`uniform vec3 b1,b2,b3;void main(){vec3 vd=normalize(vW-cameraPosition),N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 a;float r=.18;if(vU.x>7.5){a=vec3(.03);}else if(vU.x>6.5){a=vec3(.05,.055,.06)*(.7+.6*step(.3,fract(vL.x*60.))*step(.3,fract(vL.z*60.)));r=.75;}else if(vU.x>5.5){a=vec3(.035);r=.55;}
   else{float x=vL.x,z=vL.z;a=vec3(.045,.05,.055);float q=x*1.3+z*.9;a=mix(a,b1,ssm(.20,.203,abs(q)));a=mix(a,b2,ssm(.42,.423,abs(q)));a=mix(a,b3,ssm(.60,.603,abs(q)));a=mix(a,vec3(.78),ssm(.002,.001,abs(abs(q)-.20)));}
   vec2 dr=vec2(texture(foamT,vL.xz*2.7).b,texture(foamT,vL.xz*2.7+.02).b);N=normalize(N+vec3(dr.x-dr.y,0.,dr.y-dr.x)*.10*step(r,.5));o=vec4(lit(a,N,vd,vW,r,.045,1.,.0),1.);}`,{b1:{value:v(.70,.10,.05)},b2:{value:v(.85,.38,.04)},b3:{value:v(.03,.22,.30)}})};
/* ---------- kite: opblaasbare voorrand, vijf baleinen, doek waar licht doorheen valt ---------- */
S.kiteMaak=function(){const P=[],UV=[],ix=[],Rr=4.3,PH=1.18,NA=56,NC=14;
  const vorm=(q,c)=>{const ph=q*PH,ch=2.75*(1-.66*Math.pow(Math.abs(q),2.3)),le=.85-.95*Math.pow(Math.abs(q),2.0),f=le-c*ch;const cam=.34*ch*.5*Math.sin(Math.PI*Math.pow(c,.62))*(1-.55*Math.abs(q));const R=Rr+cam;const wv=c>.86?.05*Math.cos(q*5*Math.PI*2)*(c-.86)/.14:0;return[Math.sin(ph)*R*1.02,Math.cos(ph)*R-Rr,f+wv]};
  for(let i=0;i<=NA;i++)for(let j=0;j<=NC;j++){const q=i/NA*2-1,c=j/NC;P.push(...vorm(q,c));UV.push(q,c,0)}
  for(let i=0;i<NA;i++)for(let j=0;j<NC;j++){const a=i*(NC+1)+j,b=a+1,c=a+NC+1,d=c+1;ix.push(a,c,b,b,c,d)}
  const tube=(pts,rad,k,seg)=>{const b=P.length/3,n=pts.length;for(let i=0;i<n;i++){const p=v(...pts[i]),t=v(...pts[Math.min(n-1,i+1)]).sub(v(...pts[Math.max(0,i-1)])).normalize();let u=Math.abs(t.y)<.9?v(0,1,0):v(1,0,0);const s1=u.clone().cross(t).normalize(),s2=t.clone().cross(s1);for(let j=0;j<seg;j++){const a=j/seg*6.2832,r=rad(i/(n-1));P.push(p.x+(s1.x*Math.cos(a)+s2.x*Math.sin(a))*r,p.y+(s1.y*Math.cos(a)+s2.y*Math.sin(a))*r,p.z+(s1.z*Math.cos(a)+s2.z*Math.sin(a))*r);UV.push(k,i/(n-1),1)}}
    for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=b+i*seg+j,c=b+i*seg+(j+1)%seg;ix.push(a,a+seg,c,c,a+seg,c+seg)}};
  tube([...Array(49)].map((_,i)=>{const p=vorm(i/24-1,0);p[1]-=.04;return p}),t=>.135*(1-.55*Math.pow(Math.abs(t*2-1),1.6)),5,12);
  for(const q of[-.78,-.40,0,.40,.78])tube([...Array(13)].map((_,i)=>{const p=vorm(q,i/12*.93);p[1]-=.07;return p}),t=>.060*(1-.55*t),6,8);
  const un={b1:{value:v(.70,.10,.05)},b2:{value:v(.85,.38,.04)},b3:{value:v(.03,.22,.30)}};
  const m=mesh(P,UV,ix,`uniform vec3 b1,b2,b3;void main(){vec3 vd=normalize(vW-cameraPosition),N=normalize(vN);if(!gl_FrontFacing)N=-N;if(vU.z>.5){vec3 a=vU.x>5.5?vec3(.70):mix(vec3(.72),b1,ssm(.62,.64,abs(vU.y*2.-1.)));a*=1.-.5*ssm(.012,.006,abs(fract(vU.y*8.)-.5))*step(vU.x,5.5);o=vec4(lit(a,N,vd,vW,.38,.04,1.,.15),1.);}
    else{float q=vU.x,c=vU.y;float s=abs(q);vec3 a=vec3(.74,.75,.74);float d=c+s*.9;a=mix(a,b1,ssm(.34,.345,d)*ssm(1.02,1.015,d));a=mix(a,b2,ssm(.58,.585,d)*ssm(.86,.855,d));a=mix(a,b3,ssm(1.02,1.025,d));
     float se=1.;for(int i=0;i<9;i++)se=min(se,abs(q-(float(i)-4.)*.2));se=min(se,abs(c-.93)*1.5);float sm=ssm(.0045,.002,se);a*=1.-.35*sm;
     float w=texture(foamT,vec2(q*.9,c*.5)+t*.03).g-.45,w2=sin(c*40.+q*9.-t*21.)*ssm(.75,1.,c);vec3 u=normalize(cross(N,vec3(.2,.9,.3)));N=normalize(N+u*(w*.22+w2*.10));
     vec3 col=lit(a,N,vd,vW,.55,.035,.95,.1);float bk=max(-dot(N,sun),0.);col+=a*a*sunC*.24*bk*sh+a*sunC*.05*pow(max(dot(vd,sun),0.),6.);o=vec4(col,1.);}}`,un);
  const g=new THREE.Group();g.add(m);
  // bar en lijnen
  const lg=new THREE.BufferGeometry();const LP=new Float32Array(10*3*2);lg.setAttribute('position',new THREE.BufferAttribute(LP,3));const lines=new THREE.LineSegments(lg,new THREE.ShaderMaterial({uniforms:{amb:S.U.amb,sunC:S.U.sunC},transparent:true,vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 amb,sunC;void main(){gl_FragColor=vec4(amb*.35+sunC*.10,.80);}'}));lines.frustumCulled=false;lines.renderOrder=4;
  const bg=new THREE.CylinderGeometry(.0155,.0155,.50,12);bg.rotateZ(Math.PI/2);bg.setAttribute('buv',new THREE.BufferAttribute(new Float32Array(bg.attributes.position.count*3),3));const bar=new THREE.Mesh(bg,shade(BVSH,`in vec3 vW,vN,vU,vL;uniform vec3 b1;void main(){vec3 vd=normalize(vW-cameraPosition);float x=vL.x;vec3 a=abs(x)<.03?vec3(.03):x>0.?vec3(.05):b1;a*=.75+.4*step(.4,fract(x*46.+vL.y*20.));o=vec4(lit(a,normalize(vN),vd,vW,.6,.04,1.,.0),1.);}`,un));bar.frustumCulled=false;
  const tip=[vorm(-.97,.16),vorm(.97,.16),vorm(-.97,.85),vorm(.97,.85),vorm(-.42,.02),vorm(.42,.02)].map(p=>v(...p));
  return{groep:g,doek:m,un,lines,bar,tip,zetLijnen(bp,ax,ch){ // van bar en chickenloop naar de kite
      m.updateWorldMatrix(true,false);const w=tip.map(t=>t.clone().applyMatrix4(m.matrixWorld));const mid=bp.clone().lerp(w[4].clone().add(w[5]).multiplyScalar(.5),.36);const L=[[bp.clone().addScaledVector(ax,-.24),w[2]],[bp.clone().addScaledVector(ax,.24),w[3]],[ch,mid],[mid,w[0]],[mid,w[1]],[mid,w[4]],[mid,w[5]],[ch,bp]];
      let i=0;for(const[a,b]of L){LP[i++]=a.x;LP[i++]=a.y;LP[i++]=a.z;LP[i++]=b.x;LP[i++]=b.y;LP[i++]=b.z}lg.setDrawRange(0,L.length*2);lg.attributes.position.needsUpdate=true}}};
/* ---------- schaduwkaart ---------- */
S.shadowInit=function(){S.rt=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.FloatType,format:THREE.RedFormat,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter});S.cam=new THREE.OrthographicCamera(-1.7,1.7,1.7,-1.7,.1,9);S.U.smT.value=S.rt.texture};
S.shadow=function(r,scene,c,objs){const cam=S.cam;cam.position.copy(c).addScaledVector(S.U.sun.value,4.5);cam.lookAt(c);cam.updateMatrixWorld();S.U.smM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const list=[],hid=[];scene.traverseVisible(o=>{if(o.isMesh||o.isPoints){if(o.userData.depth){list.push([o,o.material]);}else hid.push(o)}});hid.forEach(o=>o.visible=false);list.forEach(l=>l[0].material=l[0].userData.depth);
  const cc=new THREE.Color();r.getClearColor(cc);const ca=r.getClearAlpha();r.setClearColor(0xffffff,1);r.autoClear=true;r.setRenderTarget(S.rt);r.render(scene,cam);r.setRenderTarget(null);r.setClearColor(cc,ca);list.forEach(l=>l[0].material=l[1]);hid.forEach(o=>o.visible=true)};
}

/* golf.js: de vorm van de brekende golf.
   Alles is genormaliseerd op golfhoogte 1. De golf loopt naar +z (het strand), het breekpunt loopt naar +x.
   d = afstand langs de golf vanaf het punt waar de lip loskomt (d<0: daar is de golf al gebroken).
   De lip is een echte kogelbaan: water dat op tijd a geleden loskwam ligt op crest + v*a - 1/2 g a^2. */
{
const G={}; window.Golf=G;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;
G.ss=ss; G.mix=mix;
G.VP=1.42;            // pelsnelheid  (x wortel(gH))
G.C=1.46;             // golfsnelheid (x wortel(gH))
let VR=.84, HOL=1; const VY=.17; // lip bij loskomen; per surfspot anders
G.vorm=(vr,hol)=>{VR=vr;HOL=hol};
const ALAND=VY+Math.sqrt(VY*VY+2.0);
G.LAND=-ALAND*G.VP;   // d waar de lip het water raakt
G.ZE=10; // een strook loopt van -10 tot +10 golfhoogtes; stroken sluiten naadloos op elkaar aan
const SEG=[62,34,26,60,52], sum=a=>a.reduce((x,y)=>x+y,0); G.NS=sum(SEG);
// rijen langs de golf: dicht bij het breekpunt, wijd ver weg
const DC=-1.1,DS=.95,DK=7.1;
G.dOf=t=>DC+DS*Math.sinh(DK*t); G.tOf=d=>Math.asinh((d-DC)/DS)/DK;

const h=d=>(1-.62*ss(3,42,d))*(1-.42*ss(-3.2,-16,d))*(1-.45*ss(-16,-160,d));
G.h=h;
const bz=(p,t)=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,e=t*t*t;return[a*p[0]+b*p[2]+c*p[4]+e*p[6],a*p[1]+b*p[3]+c*p[5]+e*p[7]]};
function ctrl(d){ // bezier van het golfvlak, van top naar dal
  const H=h(d), k=Math.exp(-Math.max(0,d)/4.2), k2=Math.pow(k,1.5);
  const sw=[0,H, 2.5,H, 2.4,0, 6.2,.03], st=[0,H, .16+.5*(1-HOL),.80*H, .04+.5*(1-HOL),-.06, 1.75+1.1*(1-HOL),-.03];
  const th=.15*ss(0,-.7,d);
  const zb=VR*ALAND+.10, tb=[0,H-th, -.62*HOL,H-th*.7, -.60*HOL,-.07, zb,-.03];
  const b=ss(1.3,-.75,d), p=[];
  for(let i=0;i<8;i++) p.push(mix(mix(sw[i],st[i],k2),tb[i],b));
  return p;
}
function resample(pts,n){ // gelijke booglengte
  const L=[0]; for(let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const T=L[L.length-1]||1e-6,o=[]; let j=0;
  for(let i=0;i<n;i++){const s=T*i/(n-1); while(j<pts.length-2&&L[j+1]<s)j++; const f=(s-L[j])/((L[j+1]-L[j])||1e-9);
    o.push([mix(pts[j][0],pts[j+1][0],f),mix(pts[j][1],pts[j+1][1],f)])}
  o.len=T; return o;
}
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const n1=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return mix(hash(i),hash(i+1),u)};

function row(d,sg){
  const [nA,nB,nC,nD,nE]=sg||SEG;
  const H=h(d), P=[],Q=[]; // Q: dik, schuim, donker(ao), M(waterlabel), deining, w(lip 0..1), wit(bore)
  const a1=Math.min(ALAND,Math.max(0,-d/G.VP)), grow=a1/ALAND;
  const w=ss(G.LAND-.5,G.LAND-3.0,d), r=1-ss(G.LAND-1.3,G.LAND-3.6,d);
  const boreD=ss(G.LAND,G.LAND-3,d);
  const old=Math.max(0,G.LAND-d);           // hoe lang geleden gebroken
  const ZL=VR*ALAND, ZM=mix(1.75,2.3,ss(-4,-14,d));
  // achterkant, van ver naar de top
  const back=[];
  for(let i=0;i<nA;i++){const t=i===0?1:1-(i-1)/(nA-2); const z=-(Math.exp(t*4.2)-1)*G.ZE/(Math.exp(4.2)-1);
    const wd=mix(1.5,3.0,ss(0,20,Math.abs(d+2)));
    let y=H/(1+Math.pow(-z/wd,2)*1.15)*(1-ss(5,G.ZE,-z));
    if(i===0)y-=.35; // rok onder de naad
    back.push([z,y])}
  // lip buitenkant
  const lip=[],inn=[];
  for(let i=0;i<nB;i++){const q=i/(nB-1),a=a1*q; let z=VR*a,y=H+(VY*a-.5*a*a)*H/1.0;
    const ph=q*Math.PI/2; const zm=ZM*Math.pow(Math.sin(ph),.95), ym=H*.98*Math.pow(Math.cos(ph),.62);
    lip.push([mix(z,zm,w),Math.max(mix(y,ym,w),-.02)])}
  const cp=ctrl(d), root=[cp[0],cp[1]], th0=H-cp[1];
  for(let i=0;i<nC;i++){const q=1-i/(nC-1),a=a1*q; const th=th0*(1-q*.92);
    let vy=VY-a,l=Math.hypot(VR,vy); inn.push([VR*a+vy/l*th*(q>0?1:0)+0, H+(VY*a-.5*a*a)*H-VR/l*th*(q>0?1:0)])}
  inn[nC-1]=[root[0],root[1]];
  const fine=[]; for(let i=0;i<=160;i++) fine.push(bz(cp,i/160));
  let face=resample(fine,nD); const Lf=face.len;
  // instortende tube: binnenkant krimpt naar het landingspunt
  const lp=[mix(ZL,ZM,w),0];
  const sh=p=>[mix(lp[0]-.02,p[0],r),mix(-.03,p[1],r)];
  if(r<1){for(let i=0;i<nC;i++)inn[i]=sh(inn[i]); face=face.map(sh)}
  const zt=Math.max(face[nD-1][0],r<1?mix(lp[0],face[nD-1][0],r):-9), yt=face[nD-1][1];
  const front=[];
  for(let i=0;i<nE;i++){const t=i===nE-1?1:i/(nE-2), dz=(Math.exp(t*4.2)-1)/(Math.exp(4.2)-1)*(G.ZE-zt); const z=zt+dz;
    let y=mix(yt,0,ss(0,Math.min(3,G.ZE-zt),dz)); if(i===nE-1)y-=.35; front.push([z,y])}
  // eigenschappen
  const put=(p,...q)=>{P.push(p);Q.push(q)};
  const broken=ss(G.LAND+.3,G.LAND-1.2,d);
  // waterlabel: M=0 in het dal; dM = c/U ds
  const thR=mix(.35,.15,ss(0,.25,grow)); const lf=z=>ss(G.LAND+.35,G.LAND-.25,d)*ss(-.55,-.1,z-VR*ALAND-.03)*.98;
  const kM=.62*ss(7.5,.8,d); // alleen bij de breker rekt het water echt uit
  let M=-zt; const mD=new Array(nD); for(let i=nD-1;i>=0;i--){ if(i<nD-1){const y=(face[i][1]+face[i+1][1])/2, U=Math.sqrt(Math.max(.55,G.C*G.C-2*Math.max(0,y))),ds=Math.hypot(face[i][0]-face[i+1][0],face[i][1]-face[i+1][1]);
      M+=mix(face[i+1][0]-face[i][0],ds*G.C/U,kM)} mD[i]=M }
  const Mt=M, rs=(m,z)=>(m+z)*(u=>u*u*(2-u)*.35+u*.65)(Math.max(0,Math.min(1,(9.4-Math.abs(z))/9.2)));
  for(let i=0;i<nA;i++){const p=back[i];
    const f=broken*mix(.35,.97,Math.exp(p[0]/(2.2+old*.10)))*Math.exp(p[0]/(9+old*.5))*(1-ss(1.6,5,-p[0]));
    put(p,mix(mix(thR,1.3,ss(0,.9,-p[0])),4.2,ss(1.5,8.5,-p[0])),Math.max(f,.0),1,rs(Mt-p[0],p[0]),ss(-2.5,-8,p[0]),0,broken*Math.exp(p[0]*1.1))}
  let s=0; for(let i=0;i<nB;i++){const q=i/(nB-1); if(i)s+=Math.hypot(lip[i][0]-lip[i-1][0],lip[i][1]-lip[i-1][1]);
    const f=Math.max(mix(.02+.55*ss(.72,1,q)*ss(.12,.8,grow)+.30*ss(.3,1,q)*grow*grow,1,ss(G.LAND+.2,G.LAND-1.6,d)),0);
    put(lip[i],mix(.15,.02,q)*ss(0,.25,grow)+(1-ss(0,.25,grow))*.35,f,1,Mt+s*.8+lip[i][0],0,q*grow,boreD)}
  const Ms=s; s=0; const LI=[];for(let i=nC-1;i>=0;i--){ if(i<nC-1)s+=Math.hypot(inn[i][0]-inn[i+1][0],inn[i][1]-inn[i+1][1]); LI[i]=s}
  const deep=ss(.2,-3.2,d)*(1-.92*ss(G.LAND-.6,G.LAND-2.8,d)); let Tdal=2;
  for(let i=0;i<nC;i++){const q=1-i/(nC-1);
    put(inn[i],mix(.15,.02,q)*ss(0,.25,grow)+(1-ss(0,.25,grow))*.35,Math.max(.40*ss(.72,1,q)*grow,ss(G.LAND-1.0,G.LAND-2.6,d)),1-.42*deep,Mt+LI[i]*.8+inn[i][0],0,q*grow,boreD*ss(.0,.35,q))}
  for(let i=0;i<nD;i++){const p=face[i],q=i/(nD-1); // q 0 top .. 1 dal
    let bz0=-3; for(let j=nA-1;j>0;j--){ if(back[j][1]<=p[1]){bz0=back[j][0];break} }
    bz0=Math.max(bz0,-3);const T=Math.max(.05,p[0]-bz0); Tdal=mix(thR,T,ss(0,.3,q));
    const fb=ss(G.LAND-.9,G.LAND-2.5,d);
    put(p,Tdal,Math.max(.05,fb,q>.5?lf(p[0]):0),1-.5*deep*(1-.35*q),mD[i]+p[0],0,0,0)}
  for(let i=0;i<nE;i++){const p=front[i],dz=p[0]-zt;
    let f=.05;
    f=Math.max(f,lf(p[0])*(1-ss(.25,mix(1.0,3.4,ss(G.LAND,G.LAND-4,d)),dz)));
    put(p,mix(Tdal,4.2,ss(0,1.5,dz)),f,mix(1-.5*deep*.65,1,ss(0,1.4,dz)),0,ss(1.8,6,dz),0,0)}
  return {P,Q,Lf:Lf,zt,H,cp};
}
G.row=row;
/* volledige tabel: posities, normalen en eigenschappen */
G.build=function(NR,sg,los){
  const NS=sg?sum(sg):G.NS,nA=(sg||SEG)[0],nB=(sg||SEG)[1],pos=new Float32Array(NR*NS*3),nor=new Float32Array(NR*NS*3),q1=new Float32Array(NR*NS*4),q2=new Float32Array(NR*NS*3),Lf=new Float32Array(NR),Zt=new Float32Array(NR),D=new Float32Array(NR);
  for(let j=0;j<NR;j++){const d=G.dOf(-1+2*j/(NR-1)),R=row(d,sg); D[j]=d;Lf[j]=R.Lf;Zt[j]=R.zt;
    for(let i=0;i<NS;i++){const k=j*NS+i,p=R.P[i],q=R.Q[i]; pos[k*3]=d;pos[k*3+1]=p[1];pos[k*3+2]=p[0];
      q1[k*4]=q[0];q1[k*4+1]=q[1];q1[k*4+2]=q[2];q1[k*4+3]=q[3]; q2[k*3]=q[4];q2[k*3+1]=q[5];q2[k*3+2]=q[6]}}
  const g=(j,i,o)=>{const k=(j*NS+i)*3;o[0]=pos[k];o[1]=pos[k+1];o[2]=pos[k+2]},a=[0,0,0],b=[0,0,0],c=[0,0,0],e=[0,0,0];
  const tip=nA+nB-1;
  for(let j=0;j<NR;j++)for(let i=0;i<NS;i++){
    let i0=Math.max(0,i-1),i1=Math.min(NS-1,i+1); if(i===tip)i1=i; if(i===tip+1)i0=i; // scherpe rand aan de lip
    g(j,i0,a);g(j,i1,b);
    let g0=1; if(Math.hypot(b[1]-a[1],b[2]-a[2])<1e-5){ // samengevouwen stuk: neem buren verder weg
      let n0=i0,n1_=i1; while(n0>0&&Math.hypot(b[1]-a[1],b[2]-a[2])<1e-4){n0--;n1_=Math.min(NS-1,n1_+1);g(j,n0,a);g(j,n1_,b);if(++g0>70)break}}
    g(Math.max(0,j-1),i,c);g(Math.min(NR-1,j+1),i,e);
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-c[0],vy=e[1]-c[1],vz=e[2]-c[2];
    let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx; const l=Math.hypot(x,y,z)||1; const k=(j*NS+i)*3;
    nor[k]=x/l;nor[k+1]=y/l;nor[k+2]=z/l}
  for(let j=0;j<NR;j++)for(const i of[0,1,NS-2,NS-1]){const k=(j*NS+i)*3;nor[k]=nor[k+2]=0;nor[k+1]=1}
  if(los)return{NR,NS,pos,nor,q1,q2};
  G.NR=NR;G.pos=pos;G.nor=nor;G.q1=q1;G.q2=q2;G.Lf=Lf;G.Zt=Zt;G.D=D; return G};
/* opzoeken: f 0..1 = golfvlak van dal naar top, f<0 = vlak water ervoor (|f| in golfhoogtes) */
const [nA,nB,nC,nD,nE]=SEG, oD=nA+nB+nC, oE=oD+nD, LREF=1; G.LREF=LREF;
G.at=function(d,f,o){
  const NS=G.NS,t=(G.tOf(d)*.5+.5)*(G.NR-1),j=Math.min(G.NR-2,Math.max(0,Math.floor(t))),v=Math.min(1,Math.max(0,t-j));
  let i; if(f>=0){i=oD+(1-Math.min(1,f))*(nD-1)}else{const dz=-f*LREF, zq=G.Zt[j]; i=oE+Math.min(nE-2.001,Math.log(dz/(G.ZE-zq)*(Math.exp(4.2)-1)+1)/4.2*(nE-2))}
  const i0=Math.min(NS-2,Math.floor(i)),u=i-i0,k0=j*NS+i0,k1=k0+NS;
  const S=(A,n,c)=>mix(mix(A[k0*n+c],A[(k0+1)*n+c],u),mix(A[k1*n+c],A[(k1+1)*n+c],u),v);
  o=o||{}; o.y=S(G.pos,3,1);o.z=S(G.pos,3,2);o.nx=S(G.nor,3,0);o.ny=S(G.nor,3,1);o.nz=S(G.nor,3,2);
  const l=Math.hypot(o.nx,o.ny,o.nz)||1;o.nx/=l;o.ny/=l;o.nz/=l; o.M=S(G.q1,4,3)-o.z;o.foam=S(G.q1,4,1);o.L=f>=0?mix(G.Lf[j],G.Lf[j+1],v):LREF; return o};
/* hoogte van het buitenoppervlak op (d,z): voor camera en deeltjes */
G.top=function(d,z){ const NS=G.NS,t=(G.tOf(d)*.5+.5)*(G.NR-1),j=Math.min(G.NR-1,Math.max(0,Math.round(t))); let m=-9;
  for(let i=0;i<NS-1;i++){const k=(j*NS+i)*3,z0=G.pos[k+2],z1=G.pos[k+5]; if((z0-z)*(z1-z)<=0){const u=Math.abs(z1-z0)<1e-6?0:(z-z0)/(z1-z0);const y=mix(G.pos[k+1],G.pos[k+4],u);if(y>m)m=y}} return m};
/* lipkromme en midden van de tube */
G.lip=function(d,q,o){const NS=G.NS,t=(G.tOf(d)*.5+.5)*(G.NR-1),j=Math.min(G.NR-1,Math.max(0,Math.round(t))),k=(j*NS+nA+Math.round(q*(nB-1)))*3;o=o||{};o.y=G.pos[k+1];o.z=G.pos[k+2];return o};
}

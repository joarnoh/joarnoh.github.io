/* Filmversie van JH Studio: dezelfde scroll-regie voor apparaten zonder (snelle) 3D.
   De laptop bestaat uit vooraf gemaakte beelden, lucht en wolken bewegen echt mee. Wordt alleen geladen als het nodig is. */
window.maakFilm=async function({$,clamp,glad,lerp,nogEens,sleutels,tekenaar,staat}){
  const TAU=Math.PI*2,SCR=[31.7,19.8125],VAK=[68,12,34],LF=1.16,LP=.17;
  /* hoeken van het laptopscherm in het laatste beeld, in cm vanaf linksboven van het vak */
  const HOEK=[[20.13,2.88],[51.56,2.60],[50.61,22.91],[17.82,20.66]];
  const foto=u=>nogEens(()=>new Promise((ok,nee)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=nee;i.src='img/film/'+u}));
  /* ── beelden: grove stappen eerst, de rest vult aan ── */
  const B=[];let vers=true;
  const beeld=(p,b)=>{const i=new Image();i.onload=()=>{const k=()=>{B.push({p,i});B.sort((a,b)=>a.p-b.p);vers=true};i.decode?i.decode().then(k,k):k()};i.src=URL.createObjectURL(new Blob([b],{type:'image/webp'}))};
  const laad=()=>new Promise(async(ok,nee)=>{try{
    const r=await fetch(innerWidth>900?'img/film/laptop-groot.bin':'img/film/laptop.bin');if(!r.ok)throw new Error(r.status);let buf=new Uint8Array(1<<20),n=0,kop=null,o=0,k=0;
    const lees=()=>{const dv=new DataView(buf.buffer);if(!kop){if(n<4)return;const l=dv.getUint32(0,true);if(n<4+l)return;kop=JSON.parse(new TextDecoder().decode(buf.subarray(4,4+l)));o=4+l}
      while(k<kop.length&&n>=o+kop[k][1]){beeld(kop[k][0],buf.slice(o,o+kop[k][1]));o+=kop[k][1];k++}if(k>=Math.min(20,kop.length))ok()};
    const erbij=b=>{if(n+b.length>buf.length){const g=new Uint8Array(Math.max(buf.length*2,n+b.length));g.set(buf.subarray(0,n));buf=g}buf.set(b,n);n+=b.length;lees()};
    if(r.body&&r.body.getReader){const L=r.body.getReader();for(;;){const{done,value}=await L.read();if(done)break;erbij(value)}}else erbij(new Uint8Array(await r.arrayBuffer()));
    if(!kop||k<kop.length)throw new Error('film niet compleet');ok()}catch(e){B.length>12?ok():nee(e)}});
  const [lucht,...W8]=await Promise.all([foto('lucht.jpg'),...[0,1,2,3,4,5,6,7].map(k=>foto('w'+k+'.webp')),nogEens(laad)]);W8.length=8;

  /* ── doek ── */
  const oud=$('#beeld'),cv=document.createElement('canvas'),c=cv.getContext('2d',{alpha:false});cv.id='beeld';
  const vel=(w,h)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return v};
  let W=1,H=1,D=1,schaal=1,KF=[],hemel=vel(1,1),hx=0,hy=0,fo=.6;
  function maat(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,W<760?1.75:1.25)*schaal;cv.width=Math.round(W*D);cv.height=Math.round(H*D);const smal=W/H<.95;fo=smal?.80:Math.min(.60,2*Math.atan(.61*H/W));
    hy=cv.height*Math.tan(LF/2)/Math.tan(fo/2);hx=hy*lucht.width/lucht.height;/* lucht één keer op maat, daarna alleen schuiven */
    const f=Math.min(1,3000/hx);hemel=vel(Math.round(hx*f),Math.round(hy*f));hemel.getContext('2d').drawImage(lucht,0,0,hemel.width,hemel.height);meet()}
  function meet(){KF=sleutels(W,H,SCR);vers=true}
  /* schaduw op de wolken */
  const sch=vel(256,64);{const g=sch.getContext('2d'),q=g.createRadialGradient(128,128,8,128,128,126);q.addColorStop(0,'rgba(30,84,160,1)');q.addColorStop(.5,'rgba(30,84,160,.5)');q.addColorStop(1,'rgba(30,84,160,0)');g.scale(1,.25);g.fillStyle=q;g.fillRect(0,0,256,256)}
  /* wolken: zelfde vlucht als in 3D */
  const MA=[[96,64],[96,64],[92,61],[98,65],[120,42],[120,42],[150,52],[130,87]],PL=[],DIEP=360;let zaad=11;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647,NP=innerWidth<760?12:16;
  for(let i=0;i<NP;i++){const k=i%8;rnd();rnd();const s=.55+rnd()*.75;PL.push({k,s,w:MA[k][0]*s,h:MA[k][1]*s,om:i%3===1,z0:(i+.5)/NP*DIEP,kant:i%2?1:-1,xr:rnd(),yr:rnd(),dr:(rnd()-.5)*.8,ijl:k>5})}

  /* ── formulier: je tekst in perspectief op het laptopscherm ── */
  let vb=null,ov=null,ovOk=false,kop3=null,vbT=0;const bord=vel(1280,756),bg=bord.getContext('2d');
  foto('../dag.jpg').then(i=>{vb=tekenaar(i);staat.vers=true;vers=true},()=>{});foto('kop.webp').then(i=>{kop3=i;staat.vers=true},()=>{});
  const [p0,p1,p2,p3]=HOEK,ho=(()=>{const dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0],dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1],n=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/n,h=(dx1*dy3-dx3*dy1)/n;
    return(u,v)=>{const w=g*u+h*v+1;return[((p1[0]-p0[0]+g*p1[0])*u+(p3[0]-p0[0]+h*p3[0])*v+p0[0])/w,((p1[1]-p0[1]+g*p1[1])*u+(p3[1]-p0[1]+h*p3[1])*v+p0[1])/w]}})();
  function leg(src){const K=1120/VAK[0];if(!ov)ov=vel(1120,Math.round((VAK[1]+VAK[2])*K));const o=ov.getContext('2d'),sw=src.width,sh=src.height,N=8,M=6,P=(u,v)=>ho(u,.055+v*.945).map(q=>q*K);o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,ov.width,ov.height);o.save();
    const r=.014;o.beginPath();[[0,0],[1,0],[1,1-r*1.6],[1-r*.3,1-r*.4],[1-r,1],[r,1],[r*.3,1-r*.4],[0,1-r*1.6]].forEach(([u,v],i)=>o[i?'lineTo':'moveTo'](...P(u,v)));o.closePath();o.clip();
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=P(i/N,j/M),b=P((i+1)/N,j/M),d=P(i/N,(j+1)/M),e=P((i+1)/N,(j+1)/M),cw=sw/N,ch=sh/M,ux=(b[0]-a[0]+e[0]-d[0])/2/cw,uy=(b[1]-a[1]+e[1]-d[1])/2/cw,vx=(d[0]-a[0]+e[0]-b[0])/2/ch,vy=(d[1]-a[1]+e[1]-b[1])/2/ch;
      o.setTransform(ux,uy,vx,vy,(a[0]+b[0]+d[0]+e[0])/4-ux*cw/2-vx*ch/2,(a[1]+b[1]+d[1]+e[1])/4-uy*cw/2-vy*ch/2);o.drawImage(src,i*cw,j*ch,cw,ch,-1.2,-1.2,cw+2.4,ch+2.4)}
    o.restore();ovOk=true}
  function formulier(){if(!vb)return;const t=staat.toon;if(t==='Motion'&&(staat.still?!staat.vers:tm-vbT<.06))return;vbT=tm;if(t!=='Motion'&&!staat.vers)return;
    if(t==='Website'&&!staat.getypt){ovOk=false;staat.vers=false;vers=true;return}
    const w=vb.teken(staat.still?.7:tm);staat.vers=false;vers=true;
    if(w==='C')leg(vb.cC);else if(w==='N'){const m=vel(1280,756),g=m.getContext('2d');g.drawImage(vb.cN,0,0,1280,756);const d=g.getImageData(0,0,1280,756),q=d.data;for(let i=0;i<q.length;i+=4){q[i+3]=q[i];q[i]=143;q[i+1]=199;q[i+2]=248}g.putImageData(d,0,0);bg.fillStyle='#2f83d8';bg.fillRect(0,0,1280,756);bg.drawImage(m,0,0);if(kop3){const h=620,b=h*kop3.width/kop3.height;bg.drawImage(kop3,640-b/2,68,b,h)}leg(bord)}}

  /* ── elk beeld ── */
  const cur={x:0,y:-30,z:-110,p:.13,sl:0,k:1,f:0};let eerste=true,tm=0,vlucht=0,vv=0,ly=scrollY,mx=0,my=0,sx=0,sy=0,intro=0;
  function frame(dt){const st=staat.still,y=scrollY;if(!st)tm+=dt;
    let i=0;while(i<KF.length-2&&y>=KF[i+1].y)i++;const a=KF[i],b=KF[i+1]||a,e=glad(clamp((y-a.y)/Math.max(1,b.y-a.y))),z=lerp(a.z,b.z,e);
    const d={x:lerp(a.s[0],b.s[0],e)*KF.w(z),y:lerp(a.s[1],b.s[1],e)*KF.Z(z),z,p:lerp(a.p,b.p,e),sl:lerp(a.sl[1],b.sl[1],e),f:st?(e<.5?a.f:b.f):lerp(a.f,b.f,e)};
    if(eerste){Object.assign(cur,d);if(!st){cur.y-=14;cur.z*=1.22}eerste=false}
    const k=st?1:1-Math.exp(-dt*(intro<1?2.6:8.5));if(intro<1)intro+=dt/2.4;for(const q in d)cur[q]+=(d[q]-cur[q])*k;
    const kant=a.sl[1]*(1-e)>b.sl[1]*e?a.sl[0]:b.sl[0];if(cur.sl<.12)cur.k=kant;const sluier=cur.k===kant?cur.sl:Math.max(0,cur.sl*(1-Math.abs(d.sl-cur.sl)));
    sx+=(mx-sx)*Math.min(1,dt*4);sy+=(my-sy)*Math.min(1,dt*4);
    vv+=((st?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;vlucht+=(st?0:dt*1.5)+Math.max(-9,Math.min(9,vv));
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const w=cv.width,h=cv.height,t2=Math.tan(fo/2);
    /* lucht */
    const yaw=Math.min(15,cur.f)/5*TAU*.010+.03*Math.sin(tm*.03)+sx*.02,cy=h/2-Math.tan(LP-cur.p+sy*.012)/t2*h/2,cx=w/2-Math.tan(yaw)/t2*h/2;c.drawImage(hemel,Math.round(cx-hx/2),Math.round(cy-hy/2),Math.ceil(hx),Math.ceil(hy));
    /* wolken van achter naar voor, laptop ertussen */
    const voorL=-cur.z,zie=cur.y>-KF.Z(cur.z)*.92,asp=W/H,L=[];
    for(const p of PL){const zz=((p.z0-vlucht)%DIEP+DIEP)%DIEP+16;if(zz<30)continue;const vh=KF.Z(zz),vw=vh*asp,voor=zz<voorL-8,yy=-vh*((voor?.40+(p.ijl?.20:0)+.24*clamp((78-voorL)/28):.24)+p.yr*.22)-p.h*.24-(cur.p-.12)*zz*.7,xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3;
      const bij=clamp(1.5-Math.abs(zz-voorL)/11)*(zie?1:0)*clamp((21+p.w*.34-Math.abs(xx-cur.x))/12),al=(1-bij)*clamp((zz-30)/22)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);if(al>.01)L.push({zz,p,xx,yy,al,u:h/vh})}
    L.sort((a,b)=>b.zz-a.zz);let gelegd=false;
    const wolk=q=>{const bw=q.p.w*q.u,bh=q.p.h*q.u,X=w/2+q.xx*q.u,Y=h/2-q.yy*q.u;if(Y-bh/2>h||X+bw/2<0||X-bw/2>w)return;c.globalAlpha=q.al;if(q.p.om){c.setTransform(-1,0,0,1,X,Y);c.drawImage(W8[q.p.k],-bw/2,-bh/2,bw,bh);c.setTransform(1,0,0,1,0,0)}else c.drawImage(W8[q.p.k],X-bw/2,Y-bh/2,bw,bh);c.globalAlpha=1};
    const laptop=()=>{gelegd=true;
      if(sluier>.01){const v=(q,r)=>`rgba(10,58,140,${(q*r).toFixed(3)})`;let g;if(KF.smal){g=c.createLinearGradient(0,0,0,h);g.addColorStop(.26,v(sluier,.84));g.addColorStop(.62,v(sluier,0))}else{g=cur.k>0?c.createLinearGradient(0,0,w,0):c.createLinearGradient(w,0,0,0);g.addColorStop(.10,v(sluier,.84));g.addColorStop(.38,v(sluier,.46));g.addColorStop(.68,v(sluier,0))}c.fillStyle=g;c.fillRect(0,0,w,h)}
      if(!zie||!B.length)return;const u=h/KF.Z(cur.z),so=.42*clamp((voorL-52)/16),zw=st?0:Math.sin(tm*.8)*.28;
      if(so>.01){c.globalAlpha=so;c.drawImage(sch,w/2+(cur.x-39)*u,h/2-(cur.y-21-Math.max(0,cur.y)*.2)*u-5*u,76*u,10*u);c.globalAlpha=1}
      let n=B[0],m=1e9;for(const q of B){const v=Math.abs(q.p-cur.f);if(v<m){m=v;n=q}}
      const x=w/2+(cur.x-VAK[0]/2+sx*.6)*u,yy=h/2-(cur.y+VAK[1]+zw)*u,bw=VAK[0]*u,bh=(VAK[1]+VAK[2])*u;c.drawImage(n.i,x,yy,bw,bh);
      if(cur.f>18.9){formulier();if(ovOk&&cur.f>18.97&&n.p>18.99)c.drawImage(ov,x,yy,bw,bh)}};
    for(const q of L){if(!gelegd&&q.zz<voorL)laptop();wolk(q)}if(!gelegd)laptop()}

  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}},{passive:true});
  let last=0,vy=-1,sl=0,nn=0;const dlg=$('#kijk');
  function lus(now){requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;last=now;if(dlg.open)return;if(staat.still&&scrollY===vy&&!vers&&!staat.vers)return;vy=scrollY;vers=false;frame(Math.min(.06,raw));
    if(raw<.5&&!staat.still){sl+=raw;if(++nn===40){if(sl/nn>.034&&schaal>.5){schaal*=.8;PL.splice(9);maat()}sl=nn=0}}}
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>120||innerWidth>900){rw=innerWidth;rh=innerHeight;maat()}});
  document.fonts?.ready.then(()=>{staat.vers=true;meet()});
  maat();frame(.001);oud.replaceWith(cv);requestAnimationFrame(t=>{cv.classList.add('aan');last=t;lus(t)});
  return{soort:'film',frame,meet,wek(){vers=true},cur,B}
};

/* Koptelefoon "Stil": volledig in code gemaakt 3D-model (verzonnen product). Eenheid: cm */
function maakKoptelefoon(T){
  const G=new T.Group(),delen=[],V=(x,y,z)=>new T.Vector3(x,y,z);
  const ruis=(n,f,k)=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);for(let i=0;i<n*n;i++){const v=f(i%n,Math.floor(i/n));d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...k);t.anisotropy=4;return t};
  const korrel=ruis(256,()=>110+Math.random()*60,[6,6]),stof=ruis(128,(x,y)=>90+60*(((x>>2)+(y>>2))%2)+Math.random()*50,[26,8]),gaas=ruis(128,(x,y)=>{const a=x%16-8,b=(y+(Math.floor(x/16)%2)*8)%16-8;return a*a+b*b<22?0:220},[7,7]);
  const M={schil:new T.MeshPhysicalMaterial({color:0xc4502e,roughness:.42,metalness:0,clearcoat:.35,clearcoatRoughness:.38,bumpMap:korrel,bumpScale:.12}),
    metaal:new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.24,metalness:1}),donker:new T.MeshStandardMaterial({color:0x17181a,roughness:.5,metalness:.2}),
    leer:new T.MeshPhysicalMaterial({color:0x221d1c,roughness:.62,sheen:.5,sheenRoughness:.5,sheenColor:new T.Color(0x6b5a55),bumpMap:korrel,bumpScale:.5}),stof:new T.MeshStandardMaterial({color:0x2a2524,roughness:.95,bumpMap:stof,bumpScale:.6}),
    gaas:new T.MeshStandardMaterial({color:0x9ea1a6,roughness:.35,metalness:.9,alphaMap:gaas,alphaTest:.35,side:T.DoubleSide}),koper:new T.MeshStandardMaterial({color:0xd08a52,roughness:.28,metalness:1}),print:new T.MeshStandardMaterial({color:0x0f4a3a,roughness:.45,metalness:.1}),membraan:new T.MeshPhysicalMaterial({color:0xd9dadb,roughness:.3,clearcoat:.8,clearcoatRoughness:.2,side:T.DoubleSide}),accent:new T.MeshStandardMaterial({color:0xffffff,roughness:.3})};
  const add=(g,m,p,o={})=>{const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;Object.assign(x.userData,o);p.add(x);return x};
  /* vlakke doorsnede langs een kromme */
  function veeg(pts,nor,bin,w,h,n=28,e=3.2){const L=pts.length,P=[],I=[],U=[];for(let i=0;i<L;i++){const wi=typeof w==='function'?w(i/(L-1)):w,hi=typeof h==='function'?h(i/(L-1)):h;for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),x=Math.sign(c)*Math.abs(c)**(2/e)*wi/2,y=Math.sign(s)*Math.abs(s)**(2/e)*hi/2;const p=pts[i].clone().addScaledVector(bin[i],x).addScaledVector(nor[i],y);P.push(p.x,p.y,p.z);U.push(i/(L-1)*4,j/n)}}
    for(let i=0;i<L-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,b,a+1,b,b+1,a+1)}
    for(const [r,f] of [[0,1],[L-1,0]]){const o=P.length/3;P.push(pts[r].x,pts[r].y,pts[r].z);U.push(0,0);for(let j=0;j<n;j++){const a=r*(n+1)+j;f?I.push(o,a,a+1):I.push(o,a+1,a)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    /* naad gladstrijken */const N=g.attributes.normal;for(let i=0;i<L;i++){const a=i*(n+1),b=a+n,v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}return g}
  const boog=(a0,a1,rx,ry,k=70)=>{const p=[],n=[],b=[];for(let i=0;i<=k;i++){const a=(a0+(a1-a0)*i/k)*Math.PI/180;p.push(V(rx*Math.sin(a),ry*Math.cos(a),0));n.push(V(Math.sin(a)/rx,Math.cos(a)/ry,0).normalize());b.push(V(0,0,1))}return[p,n,b]};
  const taper=t=>1-Math.pow(Math.abs(t*2-1),3);
  const band=new T.Group();G.add(band);
  add(veeg(...boog(-68,68,9.0,10.3),t=>1.7+2.0*taper(t),t=>.42+.10*taper(t)),M.schil,band);
  add(veeg(...boog(-55,55,8.45,9.72),t=>1.2+2.1*taper(t),t=>.5+.62*taper(t)),M.stof,band);
  for(const s of[-1,1]){add(veeg(...boog(s*62,s*86,9.0,10.3,24),1.0,.22),M.metaal,band);const k=add(new T.CylinderGeometry(.62,.62,.5,40),M.metaal,band);const a=s*86*Math.PI/180;k.rotation.z=Math.PI/2;k.position.set(9.0*Math.sin(a)+s*.1,10.3*Math.cos(a)-.1,0)}
  const lat=(pr,m,p,o)=>{if(!o)pr=[...pr].reverse();const g=new T.LatheGeometry(pr.map(q=>new T.Vector2(q[0],q[1])),96);g.rotateZ(-Math.PI/2);return add(g,m,p,o)};
  const rnd=(cx,cy,r,a0,a1,k=7)=>Array.from({length:k+1},(_,i)=>{const a=(a0+(a1-a0)*i/k)*Math.PI/180;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]});
  for(const s of[-1,1]){
    const o=new T.Group();o.position.set(s*8.55,-3.75,0);o.rotation.z=s*.045;o.rotation.y=s*-.06;G.add(o);
    const c=new T.Group();c.scale.set(s,1.12,1);o.add(c); // +x = naar buiten
    /* beugel */
    const pts=[],nor=[],bin=[];for(let i=0;i<=60;i++){const a=(i/60*184-2)*Math.PI/180;pts.push(V(.35*Math.sin(a)+.2,4.38*Math.sin(a)+.05,4.38*Math.cos(a)));nor.push(V(0,Math.sin(a),Math.cos(a)));bin.push(V(1,0,0))}
    add(veeg(pts,nor,bin,t=>.62+.5*Math.sin(t*Math.PI),.34,20,2.6),M.metaal,c);
    for(const z of[-1,1]){const p=add(new T.CylinderGeometry(.34,.34,.7,32),M.metaal,c);p.rotation.x=Math.PI/2;p.position.set(.2,0,z*4.1)}
    const D=(m,dx)=>{m.userData.dx=dx;m.userData.x0=m.position.x;delen.push(m);return m};
    /* buitenschaal, met ring en schijf */
    const dop=new T.Group();c.add(D(dop,9.4));
    lat([[0,1.62],[1.9,1.60],...rnd(2.95,1.05,.52,80,0),[3.47,.95],[3.42,.9],[0,.9]],M.schil,dop);lat([[1.86,1.60],[1.92,1.665],[2.02,1.67],[2.09,1.60]],M.metaal,dop);lat([[0,1.625],[1.80,1.615],[1.85,1.59]],M.donker,dop);
    {const j=add(new T.CylinderGeometry(.09,.09,.03,20),M.accent,dop);j.rotation.z=Math.PI/2;j.position.set(1.63,-1.35,0)}
    /* print met accu */
    const pr=new T.Group();c.add(D(pr,7.0));{const g=new T.CylinderGeometry(2.9,2.9,.12,64);g.rotateZ(Math.PI/2);const q=add(g,M.print,pr);q.position.x=.8;const a=add(new T.BoxGeometry(.5,1.5,2.5),M.donker,pr);a.position.set(1.08,.8,0);for(let i=0;i<16;i++){const h=add(new T.BoxGeometry(.16,.18+(i*37%5)*.08,.18+(i*53%7)*.07),i%3?M.donker:M.koper,pr);const t=i*.61;h.position.set(.92,-1.1+Math.cos(t*2.3)*1.0,Math.sin(t*1.7)*2.0)}const k=add(new T.TorusGeometry(2.6,.05,8,80),M.koper,pr);k.rotation.y=Math.PI/2;k.position.x=.88}
    /* behuizing */
    const hu=new T.Group();c.add(D(hu,3.9));lat([[2.7,.72],[3.72,.74],...rnd(3.62,.40,.36,70,-20),[3.92,-.35],...rnd(3.7,-.5,.24,0,-90),[2.8,-.74],[2.7,-.6],[2.7,.72]],M.schil,hu);
    /* driver */
    const dr=new T.Group();c.add(D(dr,.9));lat([[0,.55],[1.1,.55],[1.15,.5],[1.15,.05],[2.35,0],[2.42,-.08],[2.42,-.28],[2.3,-.34]],M.metaal,dr);lat([[2.3,-.34],[1.95,-.46],[1.6,-.38],[1.0,-.22],[.98,-.24],[.7,-.44],[.3,-.55],[0,-.58]],M.membraan,dr);{const k=add(new T.TorusGeometry(1.0,.07,10,80),M.koper,dr);k.rotation.y=Math.PI/2;k.position.x=-.25}
    /* gaas */
    const ga=new T.Group();c.add(D(ga,-1.9));{const g=new T.CircleGeometry(2.55,64);g.rotateY(-Math.PI/2);const q=add(g,M.gaas,ga);q.position.x=-.72;const k=add(new T.TorusGeometry(2.58,.07,10,80),M.donker,ga);k.rotation.y=Math.PI/2;k.position.x=-.72}
    /* oorkussen */
    const ku=new T.Group();c.add(D(ku,-4.4));lat([[2.15,-.75],[2.12,-1.0],...rnd(2.75,-1.45,.66,150,270,12),...rnd(3.05,-1.4,.72,-88,30,12),[3.62,-.9],[3.5,-.74],[2.15,-.75]],M.leer,ku,1);lat([[3.6,-.86],[3.68,-.82],[3.66,-.74],[3.5,-.74]],M.donker,ku,1)
  }
  const TINT={klei:0xc4502e,mos:0x4d5a34,nacht:0x20242d,krijt:0xd9d6cf};
  const doel=new T.Color(TINT.klei);
  return{groep:G,M,TINT,kleur(n){doel.set(TINT[n])},open(t){for(const d of delen){const e=t*t*(3-2*t);d.position.x=d.userData.x0+d.userData.dx*e*.62}band.position.y=t*t*(3-2*t)*3.2},tik(dt){M.schil.color.lerp(doel,1-Math.exp(-dt*6))}}
}
/* zachte studiolampen als weerspiegeling */
function studioLicht(T,R,sterk=1){const s=new T.Scene(),p=(w,h,x,y,z,k,c=0xffffff)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k*sterk),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.add(new T.Mesh(new T.SphereGeometry(30,16,8),new T.MeshBasicMaterial({color:new T.Color(.34,.33,.33),side:T.BackSide})));p(16,9,-4,13,5,6);p(4,16,-14,1,5,4.5);p(5,14,14,2,2,5.5);p(12,3,2,-10,8,.8);p(9,9,3,4,-15,3);
  const t=new T.PMREMGenerator(R).fromScene(s,.02).texture;return t}

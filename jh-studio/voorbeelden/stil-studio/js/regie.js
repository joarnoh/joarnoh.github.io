/* De film: voor elk moment in seconden waar de camera staat en hoe ver alles open is. Website en video gebruiken dezelfde regie. */
import * as T from 'three';
export const DUUR=24;
const gl=x=>x*x*x*(x*(x*6-15)+10),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
/* [tijd, hoek rond (graden), hoogte (graden), afstand, doel x, y, z, open, rol, belichting]  (staand: rol 1 legt de oren boven elkaar) */
const STAAND=[[0,-64,5,96,0,1.6,0,0,0,.42],[3,-40,8,104,0,1.6,0,0,0,1],[7,36,11,110,0,1.6,0,0,0,1],[9.2,26,12,164,0,4.6,0,.40,.86,1],[12.4,32,16,170,0,6.0,0,1,1,1],[13.3,34,16,169,0,6.0,0,1,1,1],
 [15,-46,16,43,9.9,-3.7,0,1,1,.74],[15.9,-36,13,40,10.1,-3.7,0,1,1,.74],[17.2,-24,-20,44,-12.2,-3.7,0,1,1,1.15],[18.1,-14,-24,41,-12.5,-3.7,0,1,1,1.15],[19.4,30,16,166,0,5.6,0,.95,.92,1],[21.3,205,10,116,0,1.8,0,0,0,1],[23,324,7,114,0,4.6,0,0,0,1],[24,330,6.5,113,0,4.6,0,0,0,1]];
const LIGGEND=[[0,-64,5,54,0,1.6,0,0,0,.42],[3,-40,8,59,0,1.6,0,0,0,1],[7,36,10,61,0,1.6,0,0,0,1],[9.2,24,10,76,0,3.2,0,.42,0,1],[12.4,18,11,92,0,6,0,1,0,1],[13.3,17,11,91,0,6,0,1,0,1],
 [15,-52,11,25,9.7,-3.7,0,1,0,1.05],[15.9,-42,10,23,9.9,-3.7,0,1,0,1.05],[17.2,-46,8,26,-13.4,-3.7,0,1,0,1.05],[18.1,-56,7,24,-13.9,-3.7,0,1,0,1.05],[19.4,26,12,90,0,5.8,0,.95,0,1],[21.3,205,10,64,0,1.8,0,0,0,1],[23,324,7,59,0,1.8,0,0,0,1],[24,330,6.5,58,0,1.8,0,0,0,1]];
/* vloeiende lijn door alle punten, zonder doorschieten */
function lijn(K,i,t){let n=0;while(n<K.length-2&&t>K[n+1][0])n++;const a=K[n],b=K[n+1],h=b[0]-a[0],u=cl((t-a[0])/h),s=(p,q)=>(q[i]-p[i])/(q[0]-p[0]),m=(j)=>{if(j<=0||j>=K.length-1)return 0;const x=s(K[j-1],K[j]),y=s(K[j],K[j+1]);return x*y<=0?0:2*x*y/(x+y)};
  const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a[i]+(u3-2*u2+u)*h*m(n)+(-2*u3+3*u2)*b[i]+(u3-u2)*h*m(n+1)}
export function stand(t,staand){const K=staand?STAAND:LIGGEND;t=cl(t,0,DUUR);const v=i=>lijn(K,i,t);return{hoek:v(1),hoogte:v(2),afstand:v(3),doel:new T.Vector3(v(4),v(5),v(6)),open:cl(v(7)),rol:cl(v(8)),licht:v(9)}}
/* camera zetten: het doel draait mee met de rol van het model */
const d=new T.Vector3,as=new T.Vector3(0,0,1);
export function zetCamera(cam,groep,s){groep.rotation.z=s.rol*Math.PI/2;d.copy(s.doel).applyAxisAngle(as,groep.rotation.z);const a=s.hoek*Math.PI/180,e=s.hoogte*Math.PI/180;cam.position.set(d.x+Math.sin(a)*Math.cos(e)*s.afstand,d.y+Math.sin(e)*s.afstand,d.z+Math.cos(a)*Math.cos(e)*s.afstand);cam.up.set(0,1,0);cam.lookAt(d)}

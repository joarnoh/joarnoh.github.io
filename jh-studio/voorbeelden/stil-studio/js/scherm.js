/* Tekent een scène op volle schermscherpte: vloeiend tijdens beweging, en zodra alles stilstaat extra scherp door opnames te stapelen. */
import * as T from 'three';import {nabewerking} from './beeld.js?v=2';
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
export function scherm(R,sc,cam,{klein,zwak}){
  R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;
  const P=nabewerking(R,{monsters:zwak?2:4,gloed:.05}),DPR=devicePixelRatio||1,VOL=Math.min(Math.max(DPR,1.5),klein?3:2),LAAG=klein?1.5:1,vs=[0,0];
  let W=1,H=1,vol=VOL,scherp=klein?Math.min(VOL,zwak?1.6:2.1):VOL,stil=0,schaduw=3,duren=[],proef=null,vast=false;
  const maat=()=>{W=innerWidth;H=R.domElement.clientHeight||innerHeight;vol=Math.min(VOL,Math.sqrt(5.2e6/(W*H)));const b=Math.min(scherp,vol);R.setPixelRatio(vol);R.setSize(W,H,false);P.maat(Math.round(W*b),Math.round(H*b),Math.round(W*vol),Math.round(H*vol));cam.aspect=W/H;stil=0;schaduw=3},zet=(x=0,y=0)=>cam.setViewOffset(W,H,W*vs[0]+x/vol,H*vs[1]+y/vol,W,H);
  return{P,maat,schuif:(x,y)=>{vs[0]=x;vs[1]=y},schaduw:()=>{schaduw=2},get W(){return W},get H(){return H},get stil(){return stil},get scherp(){return scherp},
    teken(beweegt){const e=P.eind.uniforms;
      if(beweegt){stil=0;R.shadowMap.needsUpdate=schaduw>0;if(schaduw)schaduw--;zet();e.tijd.value=(performance.now()/40|0)%60;R.setRenderTarget(P.basis);R.clear();R.render(sc,cam);P.af(P.basis.texture,null,scherp<vol-.05?.22:.14);return true}
      if(stil>=24)return false;if(!stil)R.shadowMap.needsUpdate=true;e.tijd.value=7;zet(hal(stil+1,2)-.5,hal(stil+1,3)-.5);R.setRenderTarget(P.stapel());R.clear();R.render(sc,cam);const u=P.tel(stil);stil++;if(stil>5)P.af(u,null,.1);else P.af(P.basis.texture,null,.18);return false},
    /* hapert het? Kleiner beeld proberen; helpt dat niet, dan terug naar scherp */
    meet(ms){if(vast)return;duren.push(ms);if(duren.length<50)return;duren.sort((a,b)=>a-b);const m=duren[25];duren=[];if(proef){if(m>proef.m*.86){scherp=proef.s;vast=true;maat()}proef=null;return}if(m>18.6&&scherp>LAAG){proef={m,s:scherp};scherp=Math.max(LAAG,scherp*.82);maat()}}}}

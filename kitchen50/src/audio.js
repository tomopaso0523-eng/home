// 効果音とBGMはすべてその場で合成（音声ファイルなし）
let ac,master,sfx,bgmG,nbuf;
export const snd={on:true,bgm:true};
export function audioInit(){
  if(ac){if(ac.state!=='running')ac.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  ac=new C();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.connect(ac.destination);
  master=ac.createGain();master.connect(comp);
  sfx=ac.createGain();sfx.connect(master);bgmG=ac.createGain();bgmG.gain.value=.34;bgmG.connect(master);
  nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  apply();ac.resume();
}
export function apply(){if(!ac)return;master.gain.value=snd.on?.9:0;bgmG.gain.setTargetAtTime(snd.bgm?.34:0,ac.currentTime,.1)}
const T=()=>ac.currentTime;
function tone(f,d=.12,{type='sine',v=.25,t=0,to=0,out=sfx,a=.004}={}){
  if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=T()+t;o.type=type;o.frequency.setValueAtTime(f,s);
  if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);
  g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0008,s+d);
  o.connect(g).connect(out);o.start(s);o.stop(s+d+.03);
}
function noise(d=.1,{f=2000,q=1,v=.3,t=0,type='bandpass',to=0,out=sfx,a=.002}={}){
  if(!ac)return;const n=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),s=T()+t;n.buffer=nbuf;n.loop=true;
  b.type=type;b.frequency.setValueAtTime(f,s);b.Q.value=q;if(to)b.frequency.exponentialRampToValueAtTime(to,s+d);
  g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0008,s+d);
  n.connect(b).connect(g).connect(out);n.start(s,Math.random());n.stop(s+d+.03);
}
// ループ音（ジュー・油・擦る音）: set(0..1)
function loop(f,q,type='bandpass',mod=0){
  let g,b;return{set(v,ff){if(!ac)return;if(!g){if(v<=0)return;const n=ac.createBufferSource();n.buffer=nbuf;n.loop=true;b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;g=ac.createGain();g.gain.value=0;
    if(mod){const l=ac.createOscillator(),lg=ac.createGain();l.type='square';l.frequency.value=mod;lg.gain.value=f*.25;l.connect(lg).connect(b.frequency);l.start()}
    n.connect(b).connect(g).connect(sfx);n.start()}
    g.gain.setTargetAtTime(v,T(),.06);if(ff)b.frequency.setTargetAtTime(ff,T(),.04)}};
}
const L={sizzle:loop(5200,.6),oil:loop(1500,.8,'bandpass',17),scrape:loop(3300,2.5),salt:loop(7800,1.2)};
export const loops=L;
export function stopLoops(){for(const k in L)L[k].set(0)}
export const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
export const S={
  tap(){tone(620,.06,{type:'triangle',v:.16})},
  pick(){tone(420,.07,{type:'triangle',v:.16,to:700})},
  gun(){noise(.05,{f:1800,q:2,v:.5});tone(150,.07,{type:'square',v:.16,to:70});noise(.09,{f:700,q:1.4,v:.45,t:.05});noise(.05,{f:3000,q:3,v:.25,t:.13});vib(14)},
  bit(){noise(.03,{f:5200+Math.random()*2500,q:4,v:.07})},
  leafy(){noise(.05,{f:3600+Math.random()*1800,q:2,v:.09})},
  plop(w=1){tone(190/w,.12,{v:.4,to:70/w});noise(.06,{f:900/w,q:1,v:.28});vib(10)},
  thud(){tone(105,.22,{v:.6,to:42});noise(.09,{f:420,q:.8,v:.45});vib(22)},
  perfect(n=0){const b=784*Math.pow(2,Math.min(n,7)/12);[0,4,7,12].forEach((s,i)=>tone(b*Math.pow(2,s/12),.2,{type:'triangle',v:.13,t:i*.045}))},
  good(){tone(784,.12,{type:'triangle',v:.13});tone(988,.16,{type:'triangle',v:.13,t:.06})},
  meh(){tone(392,.14,{type:'triangle',v:.13})},
  bad(){tone(165,.24,{type:'sawtooth',v:.14});tone(156,.24,{type:'sawtooth',v:.14});vib([30,40,30])},
  order(){[1046,1318,1046].forEach((f,i)=>tone(f,.13,{type:'square',v:.07,t:i*.13}))},
  timer(){for(let i=0;i<4;i++){tone(1760,.08,{type:'square',v:.07,t:i*.17});tone(1397,.08,{type:'square',v:.07,t:i*.17+.08})}},
  duty(){for(let i=0;i<3;i++)tone(2093,.1,{type:'square',v:.08,t:i*.2})},
  count(){tone(880,.1,{type:'square',v:.08})},go(){tone(1760,.3,{type:'square',v:.09})},
  paper(){for(let i=0;i<9;i++)noise(.035+Math.random()*.05,{f:2600+Math.random()*4200,q:1.5,v:.1+Math.random()*.16,t:Math.random()*.26});},
  hiss(){noise(.9,{f:6500,q:.5,v:.4,type:'highpass'});noise(.4,{f:300,q:1,v:.4})},
  whoosh(){noise(.28,{f:500,q:1,v:.26,to:2600})},
  shake(){noise(.09,{f:2400,q:1,v:.35});noise(.07,{f:1500,q:1.5,v:.25,t:.05})},
  dump(){for(let i=0;i<18;i++)noise(.05,{f:1200+Math.random()*2200,q:1.6,v:.2,t:i*.026+Math.random()*.02})},
  scan(){tone(320,1.1,{type:'sine',v:.1,to:1700})},
  tick(i){tone(1200+i*24,.03,{type:'square',v:.035})},
  stamp(){tone(82,.32,{v:.8,to:34});noise(.14,{f:300,q:.7,v:.7});noise(.5,{f:2000,q:.4,v:.09,t:.04});vib([40,30,60])},
  fanfare(){const m=[[0,523],[.13,659],[.26,784],[.39,1047],[.66,784],[.8,1047]];m.forEach(([t,f],i)=>{const d=i>3?.5:.2;tone(f,d,{type:'sawtooth',v:.09,t});tone(f*1.26,d,{type:'triangle',v:.09,t});tone(f/2,d,{type:'square',v:.05,t})});
    noise(1.7,{f:1400,q:.35,v:.13,t:.4,a:.4})},
  cheer(){noise(1.8,{f:1300,q:.4,v:.17,a:.25});for(let i=0;i<22;i++)noise(.03,{f:1500+Math.random()*900,q:1.2,v:.14,t:.1+Math.random()*1.3})},
  lose(){[523,466,392].forEach((f,i)=>tone(f,.26,{type:'triangle',v:.14,t:i*.2}))},
};
// BGM: 厨房らしい軽いファンク
let bt=null,step=0,nextT=0;export const bgm={hot:0};
const chords=[[0,4,7,10],[0,4,7,10],[5,9,12,15],[7,11,14,17]];const bass=[0,-1,0,-1,-1,7,-1,10,0,-1,-1,0,7,-1,10,-1];
const hz=n=>220*Math.pow(2,(n-9+3)/12);
export function bgmStart(){
  if(bt||!ac)return;step=0;nextT=T()+.1;
  bt=setInterval(()=>{if(document.hidden){nextT=T()+.1;return}if(nextT<T()-.3)nextT=T()+.05;
    while(nextT<T()+.2){const t=nextT-T(),s=step%16,bar=(step>>4)%4,c=chords[bar],o=bgmG,h=bgm.hot;
      if(bass[s]>=0)tone(hz(c[0]+bass[s]-12)/2,.17,{type:'triangle',v:.5,t,out:o});
      if(s%4===0)tone(120,.12,{v:.55,to:42,t,out:o});
      if(s%8===4)noise(.1,{f:1800,q:.6,v:.3,t,out:o});
      if(s%2===0||h)noise(.025,{f:8500,q:1,v:s%4===2?.17:.08,t,type:'highpass',out:o});
      if(s===3||s===6||s===11||(h&&s===14))c.slice(1).forEach(n=>tone(hz(n),.09,{type:'square',v:.05,t,out:o}));
      if(h&&s%4===2)tone(hz(c[(step>>1)%4]+12),.08,{type:'square',v:.05,t,out:o});
      nextT+=60/(h?126:108)/4;step++}},60);
}
export function bgmStop(){clearInterval(bt);bt=null}

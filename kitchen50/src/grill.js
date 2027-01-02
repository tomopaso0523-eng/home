// グリル工程：並べる → はさんで42秒 → 塩こしょう → 取り出す → 30秒以内に清掃
import {THREE,scene,setCam,mesh,MS,MP,M,rbox,ctex,rayTo,toScreen,tween,wait,ease,clamp,lerp,map,rnd,steam,shake,ss,fbm,dispose} from './gfx.js';
import * as F from './food.js';import * as K from './kitchen.js';import {S,loops} from './audio.js';import {hud} from './ui.js';
import {offScore} from './asm.js';
const V=THREE.Vector3,GY=1.2,PW=25,PD=35,PZ=-8.5;
export class Grill{
  constructor(o){Object.assign(this,{n:4,guide:true},o);this.root=new THREE.Group();scene.add(this.root);this.recs=[];this.splits=[];this.t=0;this.spill=0;this.miss=0;this.pats=[];this.run_=false;
    const R=this.root;const fl=mesh(new THREE.BoxGeometry(120,2,80),M.table);fl.position.set(0,-1,4);R.add(fl);
    const wall=K.room();wall.children[0].visible=false;R.add(wall);
    const top=ctex(512,720,(g,w,h)=>{const im=g.createImageData(w,h),d=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=fbm(x*.012,y*.012,3,4),f=fbm(x*.3,y*.02,8,2);const v=62+n*46+f*26;const i=(y*w+x)*4;d[i]=v*1.04;d[i+1]=v;d[i+2]=v*.95;d[i+3]=255}g.putImageData(im,0,0)});
    const pl=mesh(rbox(PW+1.4,GY,PD+1.4,.6),MS({color:'#8d9294',metalness:.9,roughness:.4}));pl.position.set(0,0,PZ);R.add(pl);
    const sf=mesh(new THREE.PlaneGeometry(PW,PD).rotateX(-Math.PI/2),MS({map:top,metalness:.55,roughness:.42,bumpMap:top,bumpScale:.6}),false);sf.position.set(0,GY+.02,PZ);R.add(sf);
    // 配置の目印
    const rows=this.n/2;this.slots=[];for(let r=0;r<rows;r++)for(const x of[5.8,-5.8])this.slots.push({x,z:PZ+(rows===3?11.2:6)-r*(rows===3?11.1:11.4)});
    this.marks=this.slots.map((s,i)=>{const t=ctex(256,256,g=>{g.strokeStyle='#ffc23a';g.lineWidth=7;g.setLineDash([22,14]);g.beginPath();g.arc(128,128,120,0,7);g.stroke();g.fillStyle='#ffc23a';g.font=`96px ${K.FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,128,136)});const m=mesh(new THREE.PlaneGeometry(10.6,10.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),false,false);m.position.set(s.x,GY+.06,s.z);R.add(m);return m});
    // 上の鉄板
    this.lid=new THREE.Group();this.lid.position.set(0,GY+1,PZ-PD/2-1.5);const pt=mesh(rbox(PW,3.4,PD,.8),M.steel);pt.position.set(0,0,PD/2+1.5);const un=mesh(new THREE.PlaneGeometry(PW-1,PD-1).rotateX(Math.PI/2),MS({color:'#54585a',metalness:.7,roughness:.45}),false);un.position.set(0,-.03,PD/2+1.5);
    this.cv=document.createElement('canvas');this.cv.width=512;this.cv.height=256;this.ct=new THREE.CanvasTexture(this.cv);this.ct.colorSpace=THREE.SRGBColorSpace;const dp=mesh(new THREE.PlaneGeometry(15,7.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:this.ct}),false,false);dp.position.set(0,3.45,PD/2+4);
    const hd=mesh(new THREE.CapsuleGeometry(.7,14,6,16).rotateZ(Math.PI/2),M.rubber);hd.position.set(0,2.4,PD+3);this.lid.add(pt,un,dp,hd);R.add(this.lid);this.lid.rotation.x=-1.62;this.disp(42);
    // 冷凍パティの箱と保温トレー
    const box=mesh(rbox(12,1.2,12,.5),MS({color:'#c3d4d8',roughness:.5}));box.position.set(-6.2,0,17.2);R.add(box);
    this.stack=[];for(let i=0;i<this.n;i++){const p=F.cookPatty();p.position.set(-6.2,1.2+(this.n-1-i)*.82,17.2);p.rotation.y=rnd(6);R.add(p);this.stack.push(p)}
    const tr=mesh(rbox(12.4,1,12.4,.7),M.black);tr.position.set(6.4,0,17.2);R.add(tr);const ti=mesh(rbox(11.4,.4,11.4,.5),MS({color:'#3a2a1a',roughness:.7}));ti.position.set(6.4,.75,17.2);R.add(ti);
    const tag=(t,x,c)=>{const m=mesh(new THREE.PlaneGeometry(9,1.9),new THREE.MeshBasicMaterial({map:K.label(t,'#fff3d6','#1b2b29',400,84)}),false,false);m.rotation.x=-.8;m.position.set(x,.9,24);R.add(m)};tag('冷凍パティ',-6.2);tag('保温トレー',6.4);
    // 焦げ（清掃で削る）
    this.gc=document.createElement('canvas');this.gc.width=250;this.gc.height=350;this.gt=new THREE.CanvasTexture(this.gc);this.gt.colorSpace=THREE.SRGBColorSpace;this.gm=mesh(new THREE.PlaneGeometry(PW,PD).rotateX(-Math.PI/2),MS({map:this.gt,transparent:true,roughness:.75,depthWrite:false}),false);this.gm.position.set(0,GY+.05,PZ);this.gm.visible=false;R.add(this.gm);
    this.scr=new THREE.Group();const bl=mesh(rbox(8.4,.25,1.6,.2),M.steel),hh=mesh(new THREE.CylinderGeometry(.6,.7,8,16),M.rubber);hh.rotation.x=1.05;hh.position.set(0,2.6,4);const nk=mesh(rbox(2.4,.4,3,.2),M.steelDark);nk.position.set(0,.4,1.4);this.scr.add(bl,hh,nk);this.scr.visible=false;R.add(this.scr);
    this.tur=new THREE.Group();const tb=mesh(rbox(8,.14,7.6,.5),M.steel),th=mesh(new THREE.CylinderGeometry(.45,.55,9,16),M.rubber);th.rotation.x=1.05;th.position.set(0,2.6,7.4);this.tur.add(tb,th);this.tur.visible=false;R.add(this.tur);
    this.sh=new THREE.Group();const can=mesh(new THREE.CylinderGeometry(1.5,1.5,4.4,28),M.steel),bt=mesh(new THREE.CylinderGeometry(1.55,1.55,1.4,28),MS({color:'#0f5a50',roughness:.5}));bt.position.y=.6;this.sh.add(can,bt);this.sh.visible=false;R.add(this.sh);
    const sg=new THREE.BoxGeometry(.12,.1,.12);this.sea=new THREE.InstancedMesh(sg,MS({roughness:.6}),600);this.sea.count=0;this.sea.frustumCulled=false;R.add(this.sea);
    setCam({t:[0,0,1.2],d:[0,.86,.5],w:26,h:51})}
  disp(v,c='#ffb92e'){const g=this.cv.getContext('2d');g.fillStyle='#0a1413';g.fillRect(0,0,512,256);g.fillStyle=c;g.textAlign='center';g.font=`150px ${K.FONT}`;g.fillText(v,256,170);g.font=`38px ${K.FONT}`;g.fillText('秒',430,170);g.fillStyle='#7fb5a8';g.font=`30px ${K.FONT}`;g.fillText('両面同時に焼成中',256,226);this.ct.needsUpdate=true}
  run(){return new Promise(r=>{this.done=r;this.run_=true;this.phase='lay';this.i=0;hud.ticket({n:`グリル ${this.n}枚`,g:1},[{n:'並べる'},{n:'焼く 42秒'},{n:'塩こしょう'},{n:'取り出す'},{n:'清掃'}],this.guide,null,this.no);hud.step(0);hud.tip(this.guide?'お肉を 光る丸へ運ぼう':'パティを番号の順に鉄板へ');this.mark()})}
  mark(){this.marks.forEach((m,i)=>{m.material.opacity=i<this.i||this.phase!=='lay'?0:i===this.i?1:.22;m.visible=m.material.opacity>0})}
  split(){this.splits.push(+this.t.toFixed(2));this.onSplit&&this.onSplit(this.splits.length,this.t)}
  log(label,score,note,w){this.recs.push({ing:'grill',label,score:clamp(Math.round(score),0,100),note,w})}
  pop(v,x,y,z,n){const s=toScreen(new V(x,y,z));this.cb=v>=97?(this.cb||0)+1:0;hud.pop(s.x,s.y,v,n,this.cb);v>=97?S.perfect(this.cb):v>=85?S.good():S.meh()}
  down(p){if(!this.run_)return;this.on=true;
    if(this.phase==='lay'){const q=rayTo(p.x,p.y,2);if(q.z>10.4&&q.x<1&&this.stack.length){const o=this.stack.shift();this.held={o};S.pick();this.move(p)}}
    else if(this.phase==='press')this.press();
    else if(this.phase==='season'){const q=rayTo(p.x,p.y,GY+.8);const a=this.pats.reduce((m,c)=>{const d=Math.hypot(c.x-q.x,c.z-q.z);return d<m.d?{d,c}:m},{d:6});if(a.c&&!(this.guide&&a.c.salt))this.salt(a.c)}
    else if(this.phase==='out'){this.tur.visible=true;const q=rayTo(p.x,p.y,GY+.8);this.tur.position.set(q.x,GY+.4,q.z+2);this.move(p)}
    else if(this.phase==='scrape'){this.scr.visible=true;this.lp=null;this.move(p)}}
  move(p){if(!this.on)return;
    if(this.held){const q=rayTo(p.x,p.y,GY+2.6);this.held.x=q.x;this.held.z=q.z-(p.touch?2.4:0);if(this.guide){const s=this.slots[this.i],d=Math.hypot(this.held.x-s.x,this.held.z-s.z);if(d<6){this.held.x=lerp(s.x,this.held.x,.35);this.held.z=lerp(s.z,this.held.z,.35)}}}
    else if(this.phase==='out'){const q=rayTo(p.x,p.y,GY+.8);this.tx=q.x;this.tz=q.z;const c=this.pats.find(c=>!c.out&&Math.hypot(c.x-q.x,c.z-q.z)<4.6);if(c)this.take(c)}
    else if(this.phase==='scrape'){const q=rayTo(p.x,p.y,GY);q.z-=p.touch?1.5:0;this.scrape(clamp(q.x,-PW/2,PW/2),clamp(q.z,PZ-PD/2,PZ+PD/2))}}
  up(p){this.on=false;loops.scrape.set(0);if(this.phase==='scrape'){this.scr.visible=false}if(this.phase==='out')this.tur.visible=false;
    const h=this.held;if(!h)return;this.held=null;const s=this.slots[this.i];
    const g=this.slots[this.i],far=this.guide&&Math.hypot(h.x-g.x,h.z-g.z)>6.5;if(far){hud.flash('光る丸の上で 離そう','warn');this.idle=9}if(far||h.z>PZ+PD/2+1.5){const o=h.o,f=o.position.clone();this.stack.unshift(o);tween(.18,k=>o.position.lerpVectors(f,new V(-6.2,1.2+(this.stack.length-1)*.82,17.2),k));return}
    let si=0,d=1e9;this.slots.forEach((q,i)=>{const e=Math.hypot(q.x-h.x,q.z-h.z);if(e<d&&!this.pats.some(c=>c.slot===i)){d=e;si=i}});const ok=si===this.i;const o=h.o,y=o.position.y,x=h.x,z=h.z;const c={o,x,z,slot:si,t0:this.t,salt:0};this.pats.push(c);
    tween(.12,k=>{o.position.set(x,lerp(y,GY+.04,k),z)},ease.in).then(()=>{S.plop(1.1);shake.v=.08;loops.sizzle.set(Math.min(.16,.04+this.pats.length*.02));steam(x,GY+1,z,{n:4,sp:3,size:5,o:.22})});
    let v=offScore(d,.35,4);if(!ok){v=Math.min(v,50);hud.flash('順番ちがい','bad');S.bad()}this.pop(v,x,GY+3,z,ok?`ズレ ${(d*10).toFixed(0)}mm`:'順番ちがい');(this.lay=this.lay||[]).push(v);
    this.i=0;while(this.i<this.n&&this.pats.some(c=>c.slot===this.i))this.i++;
    if(this.pats.length>=this.n){this.log('配置と順番',this.lay.reduce((a,b)=>a+b)/this.n,'',2);this.phase='press';this.split();hud.step(1);hud.tip(this.guide?'タップして 焼こう':'画面をタップ → 上の鉄板を下ろす');if(!this.guide)hud.arrow('tap')}this.mark()}
  async press(){this.phase='wait';hud.arrow();hud.tip(this.guide?'はさんで焼いています…':'ひっくり返さない。上下から同時に42秒（早送り）');S.whoosh();await tween(.42,k=>{this.lid.rotation.x=lerp(-1.62,0,k)},ease.in);S.hiss();shake.v=.6;loops.sizzle.set(.42);
    const n=()=>{for(let i=0;i<3;i++)steam(rnd(-1,1)>0?13:-13,GY+1,PZ+rnd(-15,15),{size:7,o:.32,vy:7})};let last=43;const D=4.6;
    await tween(D,k=>{const v=Math.ceil(42*(1-k));if(v!==last){last=v;this.disp(v,v<6?'#ff5a3a':'#ffb92e');if(v%2===0)n();if(v<=5)S.count()}},ease.lin);
    this.pats.forEach(c=>c.o.userData.cook(1));this.t+=0;S.timer();loops.sizzle.set(.2);tween(.5,k=>{this.lid.rotation.x=lerp(0,-1.62,k)},ease.io);for(let i=0;i<14;i++)steam(rnd(-10,10),GY+1,PZ+rnd(-15,15),{size:8,o:.3,vy:8});
    this.t0=this.t;await wait(.3);this.split();this.phase='season';hud.step(2);hud.tip(this.guide?'お肉をタップして 塩をふろう':'パティを1枚1回ずつタップ → 塩こしょう')}
  salt(c){const o=this.sh;c.salt++;S.shake();o.visible=true;const x=c.x,z=c.z;clearTimeout(this.sht);tween(.16,k=>{o.position.set(x+1.5,GY+6-Math.sin(k*Math.PI)*1.6,z-1);o.rotation.set(0,0,2.5)},ease.lin);this.sht=setTimeout(()=>o.visible=false,260);
    const col=new THREE.Color(),m=new THREE.Matrix4();for(let i=0;i<34&&this.sea.count<600;i++){const a=rnd(6.28),r=Math.sqrt(Math.random())*4.2,j=this.sea.count++;m.makeRotationY(rnd(3));m.setPosition(x+Math.cos(a)*r,GY+.95+rnd(.06),z+Math.sin(a)*r);this.sea.setMatrixAt(j,m);this.sea.setColorAt(j,col.set(i%5<3?'#fbf7ee':'#241a14'));(c.s=c.s||[]).push([j,Math.cos(a)*r,Math.sin(a)*r])}this.sea.instanceMatrix.needsUpdate=true;this.sea.instanceColor&&(this.sea.instanceColor.needsUpdate=true);
    if(c.salt===1)this.pop(100,x,GY+3,z,'ひと振り');else{hud.flash('かけすぎ','bad');S.bad();this.spill+=4}
    if(this.pats.every(c=>c.salt>0)){const v=this.pats.reduce((a,c)=>a+(c.salt===1?100:c.salt===2?60:20),0)/this.n;this.log('塩こしょう',v,v===100?'全部ひと振り':'かけすぎあり',1);this.split();this.phase='wait';wait(.12).then(()=>{this.phase='out';this.k=0;hud.step(3);hud.tip(this.guide?'お肉をタップして 取り出そう':'並べた順に、なぞって取り出す');this.order=[...this.pats].map(c=>c)})}}
  take(c){c.out=true;const want=this.order[this.k++];if(want!==c&&!this.guide)this.bad=(this.bad||0)+1;const i=this.k-1,o=c.o,s=o.position.clone(),e=new V(6.4+(i%2?.25:-.2),1.2+i*.8,17.2+(i%3-1)*.15);S.whoosh();
    const upd=()=>{if(!c.s)return;const m=new THREE.Matrix4();for(const[j,x,z]of c.s){m.setPosition(o.position.x+x,o.position.y+.9,o.position.z+z);this.sea.setMatrixAt(j,m)}this.sea.instanceMatrix.needsUpdate=true};
    tween(.3,k=>{o.position.lerpVectors(s,e,k);o.position.y+=Math.sin(k*Math.PI)*6;o.rotation.z=Math.sin(k*Math.PI)*.5;upd()},ease.io).then(()=>{S.thud();shake.v=.12;steam(6.4,3+i*.8,17,{n:2,sp:2,size:4,o:.2})});S.tick(10+i*3);
    if(this.k>=this.n){this.phase='wait';this.tur.visible=false;const dt=this.t-this.t0,gold=this.n*.42+1.1;const v=dt<=gold?100:map(dt,gold,gold+7,100,30);this.log('取り出し',v-(this.bad||0)*8,`${dt.toFixed(1)}秒${this.bad?' 順番ミスあり':''}`,1.4);this.pop(Math.round(v),0,GY+3,PZ,dt.toFixed(1)+'秒');loops.sizzle.set(.06);this.split();wait(.32).then(()=>this.startScrape())}}
  startScrape(){this.phase='scrape';hud.step(4);hud.tip(this.guide?'鉄板をこすって きれいにしよう':'スクレーパーで焦げを全部こすり落とす');this.ts=this.t;const g=this.gc.getContext('2d');g.clearRect(0,0,250,350);
    for(const c of this.pats){const x=(c.x+PW/2)*10,y=(c.z-PZ+PD/2)*10;for(let i=0;i<520;i++){const a=rnd(6.28),r=(Math.random()<.45?rnd(44,56):Math.sqrt(Math.random())*52);g.fillStyle=`rgba(${rnd(18,60)|0},${rnd(10,30)|0},${rnd(4,14)|0},${rnd(.25,.75)})`;g.beginPath();g.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,rnd(1.5,7),rnd(1,4),a,0,7);g.fill()}}
    this.gt.needsUpdate=true;this.gm.visible=true;this.cell=new Uint8Array(25*35);this.need=0;for(let y=0;y<35;y++)for(let x=0;x<25;x++){const wx=x+.5-PW/2,wz=y+.5+PZ-PD/2;if(this.pats.some(c=>Math.hypot(c.x-wx,c.z-wz)<5.2)){this.cell[y*25+x]=1;this.need++}}this.left=this.need;this.crumbs=0}
  scrape(x,z){this.scr.visible=true;const o=this.scr.position;const l=this.lp||{x,z};const d=Math.hypot(x-l.x,z-l.z);this.scr.position.set(x,GY+.2,z);loops.scrape.set(clamp(d*.12,0,.34),2400+d*500);this.sv=1;const g=this.gc.getContext('2d');g.globalCompositeOperation='destination-out';
    const n=Math.max(1,Math.ceil(d/.6));for(let i=0;i<=n;i++){const cx=lerp(l.x,x,i/n),cz=lerp(l.z,z,i/n);g.fillStyle='rgba(0,0,0,.86)';g.fillRect((cx-4.2+PW/2)*10,(cz-.9-PZ+PD/2)*10,84,18);
      for(let a=Math.floor(cx-4.2+PW/2);a<cx+4.2+PW/2;a++)for(let b=Math.floor(cz-.9-PZ+PD/2);b<=cz+.9-PZ+PD/2;b++)if(a>=0&&a<25&&b>=0&&b<35&&this.cell[b*25+a]){this.cell[b*25+a]=0;this.left--}}
    g.globalCompositeOperation='source-over';this.gt.needsUpdate=true;this.lp={x,z};if(d>1.4&&Math.random()<.35)steam(x,GY+.5,z,{size:3,o:.14});
    const pc=1-this.left/this.need;const s=toScreen(new V(0,GY,PZ+PD/2+1.4));hud.meter(s.x,s.y,pc*100,100,2,'%');
    if(pc>(this.guide?.9:.985))this.end()}
  async end(){this.phase='done';this.run_=false;loops.scrape.set(0);hud.meter();const g=this.gc.getContext('2d');g.clearRect(0,0,250,350);this.gt.needsUpdate=true;const d=this.t-this.ts,gold=1.5+this.n*.42,v=d<=gold?100:map(d,gold,gold+9,100,30);this.log('清掃',v,`${d.toFixed(1)}秒`,1.4);this.split();hud.step(5);this.pop(Math.round(v),0,GY+3,PZ,'ピカピカ');this.scr.visible=false;S.good();
    const sp=mesh(new THREE.PlaneGeometry(4,60).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.35,depthWrite:false}),false,false);sp.rotation.y=.5;this.root.add(sp);await tween(.55,k=>{sp.position.set(lerp(-22,22,k),GY+.09,PZ);sp.material.opacity=.4*Math.sin(k*Math.PI)},ease.io);loops.sizzle.set(0);await wait(.2);
    let q=0,w=0;for(const r of this.recs){q+=r.score*r.w;w+=r.w}const act=this.t;const gt=this.n*1.05+4.6+this.n*.9+4;const Q=Math.round(q/w*6),Sp=Math.round(map(act,gt,gt+22,100,0)*2.5),C=Math.round(clamp(100-this.spill*1.5,0,100)*1.5);
    this.done({kind:'grill',title:`グリル ${this.n}枚`,total:Q+Sp+C,Q,S:Sp,C,time:this.t,recs:this.recs,miss:this.bad||0,spill:this.spill,splits:this.splits,guide:this.guide})}
  coach(dt){const on=this.guide&&this.run_&&!this.on&&!this.held;this.idle=on?(this.idle||0)+dt:0;if(!on||this.idle<(this.novice?.25:1.3)){hud.hand();return}
    const at=(x,z)=>toScreen(new V(x,GY+1,z)),s=this.slots[this.i];if(this.phase==='lay')return hud.hand(at(-6.2,17.2),at(s.x,s.z));if(this.phase==='press')return hud.hand(at(0,PZ+4));
    const c=this.phase==='season'?this.pats.find(c=>!c.salt):this.phase==='out'?this.order.find(c=>!c.out):null;if(c)return hud.hand(at(c.x,c.z));if(this.phase==='scrape')return hud.hand([[-7,8],[-7,-22],[1,8],[1,-22],[8,8],[8,-22]].map(p=>at(...p)));hud.hand()}
  update(dt){this.coach(dt);if(this.run_){this.t+=dt;hud.time(this.t,0);this.ghost&&this.ghost(this.t)}
    if(this.held){const h=this.held,k=1-Math.exp(-dt*30),p=h.o.position;p.x=lerp(p.x,h.x,k);p.z=lerp(p.z,h.z,k);p.y=lerp(p.y,GY+2.8,k)}
    if(this.phase==='out'&&this.tur.visible&&this.tx!==undefined){const k=1-Math.exp(-dt*30);this.tur.position.x=lerp(this.tur.position.x,this.tx,k);this.tur.position.z=lerp(this.tur.position.z,this.tz+2,k)}
    if(this.phase==='scrape'){loops.scrape.set((this.sv=Math.max(0,(this.sv||0)-dt*6))*.25)}
    if(['lay','season','out'].includes(this.phase)&&this.pats.length&&Math.random()<dt*6){const c=this.pats[Math.random()*this.pats.length|0];if(!c.out)steam(c.x+rnd(-3,3),GY+1,c.z+rnd(-3,3),{size:3.4,o:.15})}
    if(this.phase==='lay')this.pats.forEach(c=>{const v=Math.min(.22,(this.t-c.t0)*.05);if(v-(c.cv||0)>.04){c.cv=v;c.o.userData.cook(v)}});
    if(this.phase==='out')this.pats.forEach(c=>{const v=1+Math.max(0,this.t-this.t0-3)*.09;if(!c.out&&v-(c.cv||1)>.1){c.cv=v;c.o.userData.cook(v)}})}
  dispose(){hud.hand();for(const k in loops)loops[k].set(0);scene.remove(this.root);dispose(this.root)}
}

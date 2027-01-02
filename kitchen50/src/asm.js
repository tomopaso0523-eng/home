// 組み立て工程：トースト → 具をのせる → 包む
import {THREE,scene,setCam,mesh,MS,M,rayTo,rayHit,toScreen,tween,wait,ease,clamp,lerp,map,rnd,steam,shake,ss,view,dispose} from './gfx.js';
import * as F from './food.js';import * as K from './kitchen.js';
import {ING,nm} from './data.js';import {S,loops} from './audio.js';import {hud} from './ui.js';
const WZ=-3.5,V=THREE.Vector3;
export const offScore=(d,ok=.28,max=3.4)=>d<=ok?100:Math.round(map(d,ok,max,99,30));
const mm=d=>(d*10).toFixed(1)+'mm';

export class Assembly{
  constructor(o){Object.assign(this,{guide:true,quick:false,limit:50},o);this.rec=o.recipe;this.root=new THREE.Group();scene.add(this.root);this.recs=[];this.splits=[];this.spill=0;this.miss=0;this.t=0;this.running=false;this.si=0;this.combo=0;this.anim=[];this.bases={};this.bins=[];this.loose=[];
    this.root.add(K.room(),K.cabinet());this.toaster=K.toaster(this.rec.steam);this.root.add(this.toaster);
    const need=[];for(const s of this.rec.steps)if(s.ing){if(!need.includes(s.ing))need.push(s.ing);if(s.ing==='pork')need.push('teri')}
    const list=this.guide?need:this.rec.bins;list.forEach((k,i)=>{const b=K.bin(k,this.rec,this.guide);if(this.guide){const r=i<4?0:1,m=r?list.length-4:Math.min(4,list.length),j=i%4;b.position.set((j-(m-1)/2)*(r?5.62:5.95),0,r?20.6:list.length>4?13.2:15.5)}else b.position.set(...K.BIN.pos(i));
      const mats=[];b.traverse(o=>{if(!o.material||o===b.userData.hit||o===b.userData.ring)return;const m=o.material=o.material.clone();mats.push({m,c:m.color.clone(),e:m.emissive&&m.emissive.clone()})});b.userData.mats=mats;b.userData.lit=1;this.root.add(b);this.bins.push({k,b,x:b.position.x,z:b.position.z,hot:0})});
    this.steps=[{toast:true},...this.rec.steps,{pack:true}];
    if(this.quick)this.steps.shift();
    this.ringG=mesh(new THREE.RingGeometry(4.95,5.6,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff9500',toneMapped:false,transparent:true,opacity:0,depthWrite:false,depthTest:false}),false,false);this.ringG.renderOrder=5;this.root.add(this.ringG);
    this.aim=mesh(new THREE.RingGeometry(.35,.55,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthTest:false,depthWrite:false}),false,false);this.aim.renderOrder=6;this.root.add(this.aim);
    setCam({t:[0,0,.2],d:[0,.84,.54],w:26.3,h:49})}
  run(){return new Promise(r=>{this.done=r;this.start()})}
  async start(){
    hud.ticket(this.rec,this.steps,this.guide,this.mods,this.no);
    if(this.rec.pack==='wrap'){this.pack=new K.Wrap(this.rec);this.pack.un=0;this.pack.update();this.pack.g.visible=false;this.pack.g.position.set(0,0,WZ)}else{this.pack=new K.Box(this.rec);this.pack.g.position.set(0,0,WZ-60)}
    this.root.add(this.pack.g);
    if(this.quick){this.pack.g.visible=true;this.pack.g.position.z=WZ;if(this.pack.un!==undefined){this.pack.un=1;this.pack.update()}this.makeBases();this.running=true;S.order();return}
    this.raw=this.rec.bases.map((b,i)=>{const o=F.make(b==='crown'?'crownUp':b==='heel'?'heelUp':b,this.rec);const n=this.rec.bases.length;o.position.set(n>1?(i?6.3:-6.3):0,0,WZ);this.root.add(o);return o});
    this.running=true;this.phase='toast';if(this.guide)hud.tip(this.rec.steam?'タップして パンを蒸そう':'タップして パンを焼こう');else{hud.tip(this.rec.steam?'バンズを上へスワイプ → 蒸し器へ':'バンズを上へスワイプ → トースターへ');hud.arrow('up')}}
  makeBases(){for(const [i,b] of this.rec.bases.entries()){const o=F.make(b==='crown'?'crownUp':b==='heel'?'heelUp':b,this.rec),g=new THREE.Group(),n=this.rec.bases.length;const x=n>1?(i?6.3:-6.3):0;g.position.set(x,n>1?.06:.36,WZ);const l=new THREE.Group();l.add(o);g.add(l);this.root.add(g);this.bases[b]={id:b,x,z:WZ,g,h:o.userData.h,ls:[{ing:b,o:l,h:o.userData.h}],sq:0,sv:0,y0:g.position.y}}
    this.si=this.quick?0:1;this.nextStep(true)}
  async toast(dev){this.phase='wait';hud.arrow();hud.tip('');S.whoosh();this.log('toast','投入',this.guide?100:offScore(dev*3),'',.4);
    this.raw.forEach((o,i)=>{const p=o.position.clone();tween(.26,k=>{o.position.set(p.x*(1-k*.1),p.y+Math.sin(k*3)*2+k*2.2,lerp(p.z,-19.5,k))},ease.io)});await wait(.27);this.raw.forEach(o=>{this.root.remove(o)});
    S.gun();this.toaster.userData.heat(1);loops.sizzle.set(.05);
    // 焼いている間に包み紙を広げる
    if(this.pack.un!==undefined){this.pack.g.visible=true;S.paper();tween(.75,k=>{this.pack.un=k;this.pack.update()},ease.out)}else{tween(.5,k=>{this.pack.g.position.z=lerp(WZ-60,WZ,k)},ease.out);S.paper()}
    for(let i=0;i<5;i++){steam(rnd(-7,7),4,-17,{n:2,sp:1,size:4,o:.2});await wait(.24)}
    this.toaster.userData.heat(0);loops.sizzle.set(0);S.tick(20);this.split();this.makeBases();
    for(const b of Object.values(this.bases)){const x=b.x;b.g.position.z=-18;tween(.32,k=>{b.g.position.set(x,b.y0+Math.sin(k*Math.PI)*2.4+(1-k)*2,lerp(-18,WZ,k))},ease.io).then(()=>{b.sv=-2.6;S.plop(1.2)})}
    for(const b of Object.values(this.bases))steam(b.x,4,WZ,{n:3,sp:2,size:4,o:.16})}
  cur(){return this.steps[this.si]}
  nextStep(first){if(!first){this.si++;this.split()}const s=this.cur();this.remain=s&&s.on?[...s.on]:[];this.sub=0;hud.step(this.si);
    this.dipped=false;this.mark();
    if(!s)return;if(s.stack){this.phase='stack';if(this.guide)hud.tip('左のお肉を 右に重ねよう')}
    else if(s.pack){this.phase='pack';this.fi=0;this.packHint()}
    else{this.phase='build';if(!this.guide)hud.tip('')}}
  // いま使うビンだけ光らせ、やることを1行で出す
  mark(){const s=this.cur(),k=s&&s.ing?(s.ing==='pork'&&this.dipped?'teri':s.ing):null;this.bins.forEach(b=>b.want=this.guide&&b.k===k);this.idle=0;if(this.guide&&k)hud.tip(this.tipFor(s))}
  tipFor(s){const n=nm(s.ing,1);if(s.ing==='pork')return this.dipped?'タレのついたお肉を パンへ':'お肉を タレにつけよう';if(s.ing==='heel'||s.ing==='crown')return`${n}で ふたをしよう`;
    if(s.on.length>1)return s.on[0]===s.on[1]?`${n}を ${this.sub?'右':'左'}に`:`${n}を ${this.remain[0]==='heel'?'右':'左'}のパンへ`;return`${n}を ${this.rec.bases.length>1?(s.on[0]==='heel'?'右の':'左の'):''}パンへ`}
  split(){this.splits.push(+this.t.toFixed(2));this.onSplit&&this.onSplit(this.splits.length,this.t)}
  packHint(){this.idle=0;if(this.guide){hud.tip(this.rec.pack==='box'?'タップして ふたを閉めよう':`タップして 包もう（あと${4-this.fi}回）`);return}if(this.rec.pack==='box'){hud.tip('右へスワイプ → ふたを閉める');hud.arrow('right')}else{const d=['up','down','right','left'][this.fi];hud.tip(['手前を折り上げる','奥を手前へ折る','左を折り込む','右を折り込んで完成'][this.fi]);hud.arrow(d)}}

  // ---- 入力 ----
  down(p){if(!this.running||this.held)return;this.p=p;
    if(this.phase==='toast'||this.phase==='pack'){this.sw={x:p.x,y:p.y,t:this.t};return}
    if(this.phase==='stack'){const c=this.bases.club,q=rayTo(p.x,p.y,c.h);if(Math.hypot(q.x-c.x,q.z-c.z)<6.5){S.pick();this.held={k:'stack',o:c.g,sc:1,pos:c.g.position.clone(),off:0};this.move(p)}else if(this.binAt(p))this.wrong();return}
    if(this.phase!=='build')return;let b=this.binAt(p);if(!b)return;const s=this.cur();const wet=this.dipped&&b.k==='teri';
    if(b.k!==s.ing&&!wet){this.wrong(b);return}if(this.dipped&&!wet)this.dipped=false;if(wet)b={...b,k:'pork'};
    S.pick();b.hot=1;const k=ING[b.k].k;let o;if(k==='sauce')o=K.gun(b.k);else if(k==='sprinkle'){o=new THREE.Group();const sp=new F.Sprinkle(b.k,40);sp.settle(b.k==='onion'?26:30,1.3);o.add(sp.g)}else{o=F.make(b.k,this.rec);if(b.k==='cheese'||b.k==='halfcheese')o.rotation.y=b.k==='cheese'?Math.PI/4:0}
    const h=new THREE.Group();h.add(o);const st=rayTo(p.x,p.y,3);h.position.copy(st);this.root.add(h);
    this.held={k,ing:b.k,o:h,in:o,sc:.5,pos:h.position,off:0,g:0,cells:null,coat:wet?1:0,drip:wet?0:1,sx:p.x,sy:p.y};if(wet){o.userData.coat(1);this.showDip(false)}if(k==='sprinkle')this.held.sp={};this.move(p)}
  binAt(p){const h=rayHit(p.x,p.y,this.bins.map(b=>b.b.userData.hit));return h&&this.bins.find(b=>b.k===h.object.userData.bin)}
  wrong(b){if(this.guide){const k=this.bins.find(q=>q.want);hud.flash(k?`つぎは ${nm(k.k,1)}`:'左のお肉を右へ','warn');S.meh();this.idle=9;return}this.miss++;this.combo=0;S.bad();shake.v=.25;hud.flash('手順ちがい','bad');if(b){const x=b.x;tween(.3,k=>{b.b.position.x=x+Math.sin(k*20)*.35*(1-k)},ease.lin)}}
  move(p){this.p=p;if(this.held){const y=(this.phase==='stack'?3:this.topY())+.2;const q=rayTo(p.x,p.y,y);const lift=p.touch?map(q.z,12,7,0,1)*2.9:0;this.held.tx=q.x;this.held.tz=q.z-lift;const T=this.goalOf(this.held);if(T&&this.held.tz<8.2){const d=Math.hypot(this.held.tx-T.x,this.held.tz-T.z);if(d<5){this.held.tx=lerp(T.x,this.held.tx,.35);this.held.tz=lerp(T.z,this.held.tz,.35)}}}}
  // 案内ありのときは、置く場所の近くで吸いつく
  goalOf(h){if(!this.guide)return null;if(h&&h.k==='stack')return this.bases.heel;const s=this.cur();if(!s||!s.on)return null;if(s.ing==='pickle'&&s.on.length>1){const b=this.bases[s.on[0]];return{x:b.x+(this.sub?1.95:-1.95),z:b.z,b}}const n=h?this.near(h.tx,h.tz):null;return n?n.b:this.bases[this.remain[0]]}
  showDip(on){const b=this.bins.find(b=>b.k==='teri');if(this.dipO){b.b.userData.c.remove(this.dipO);this.dipO=null}if(on){const o=F.pork();o.userData.coat(1);o.scale.setScalar(.47);o.position.y=.7;this.dipO=o;b.b.userData.c.add(o)}}
  topY(){let m=1.3;for(const b of Object.values(this.bases))m=Math.max(m,b.h);return m}
  near(x,z,list=this.remain){let r=null,d=1e9;for(const id of list){const b=this.bases[id],q=Math.hypot(x-b.x,z-b.z);if(q<d){d=q;r=b}}return r&&{b:r,d}}
  up(p){
    if(this.sw){const dx=p.x-this.sw.x,dy=p.y-this.sw.y,l=Math.hypot(dx,dy);this.sw=null;
      if(this.guide){if(this.phase==='toast')this.toast(0);else if(this.phase==='pack')this.fold(null);return}
      if(this.phase==='toast'){if(l<12)this.toast(.3);else if(dy<-20)this.toast(Math.abs(Math.atan2(dx,-dy))*.4)}
      else if(this.phase==='pack'&&l>26)this.fold(Math.atan2(dy,dx));return}
    const h=this.held;if(!h)return;this.move(p);this.held=null;loops.salt.set(0);hud.meter();this.aim.material.opacity=0;const x=h.tx,z=h.tz;
    if(h.k==='stack')return this.stack(h,x,z);
    if(this.guide){const T=this.goalOf(h),far=!T||Math.hypot(x-T.x,z-T.z)>5.2,pan=h.k==='dip'&&this.bins.find(b=>b.k==='teri');
      if(pan&&h.coat>=1&&z>8.2&&Math.abs(x-pan.x)<4){this.dipped=true;this.root.remove(h.o);this.showDip(true);S.good();this.mark();return}
      if(pan&&h.coat<1&&!far){hud.flash('先に タレをつけよう','warn');S.meh();this.toBin(h);return}
      if(far){const tap=Math.hypot(p.x-h.sx,p.y-h.sy)<16;hud.flash(tap?'つかんだまま 運ぼう':h.k==='dip'?'タレの上か パンの上へ':'パンの上で 離そう','warn');S.meh();this.idle=9;this.toBin(h);return}
      if(h.k==='sprinkle')return this.pour(h,x,z)}
    if(h.k==='sprinkle')return this.endSprinkle(h);
    const back=()=>{const b=this.bins.find(b=>b.k===h.ing),s=h.o.position.clone();tween(.16,k=>{h.o.position.lerpVectors(s,new V(b.x,1.4,b.z),k);h.o.scale.setScalar(lerp(1,.5,k))}).then(()=>this.root.remove(h.o))};
    if(z>8.2)return back();const n=this.near(x,z);
    if(h.k==='sauce')return this.shoot(h,x,z,n,back);
    if(!n||n.d>5.6){// 台に落とした
      this.spill+=22;this.combo=0;S.bad();hud.flash('落とした！','bad');const y0=h.o.position.y;tween(.2,k=>{h.o.position.set(x,lerp(y0,.1,k),z)},ease.in).then(()=>{S.plop();tween(.5,k=>{h.o.scale.setScalar(1-k)},ease.in).then(()=>this.root.remove(h.o))});return}
    this.place(h,x,z,n)}

  toBin(h){const b=this.bins.find(b=>b.k===h.ing),s=h.o.position.clone();tween(.18,k=>{h.o.position.lerpVectors(s,new V(b.x,1.4,b.z),k);h.o.scale.setScalar(lerp(1,.5,k))}).then(()=>this.root.remove(h.o))}
  // パラパラ落ちる具の入れ物を用意
  loosen(b,ing){const sp=new F.Sprinkle(ing,80),layer=this.add(b,ing,sp.g,ing==='onion'?.12:.5),by=b.y0+layer.o.position.y,f=sp.step.bind(sp);this.loose.push(sp);sp.step=d=>f(d,(x,z)=>Math.hypot(x,z)<4.95?0:-by+.04,()=>{ing==='onion'?S.bit():S.leafy()});return{sp,layer,by}}
  // 案内あり：離したら、ちょうどの量がひとりでに広がる
  pour(h,x,z){const b=this.near(x,z).b,m=ING[h.ing],tg=this.cur().g||m.g,N=Math.round(tg/m.unit),{sp,layer,by}=this.loosen(b,h.ing),dx=x-b.x,dz=z-b.z,y=h.pos.y-by-.5;let i=0;
    tween(.45,(k,t)=>{h.o.position.set(x+Math.sin(t*40)*.5,h.o.position.y,z+Math.cos(t*33)*.5);h.o.scale.setScalar(1-t*.6);while(i<N*t){i++;const r=4.1*Math.sqrt(i/N)*rnd(.9,1.03),a=i*2.39996;sp.add(dx*.6+Math.cos(a)*r,y,dz*.6+Math.sin(a)*r)}},ease.lin).then(()=>this.root.remove(h.o));
    const d=Math.hypot(dx,dz),v=offScore(d);this.log(h.ing,m.n,v,`${tg}g`,1.3,layer);this.scorePop(v,b.x,b.h+2,b.z,'');this.consume(b)}

  add(b,ing,o,h,e={}){const l=new THREE.Group();l.add(o);l.position.y=b.h;b.g.add(l);const q={ing,o:l,h,...e};b.ls.push(q);b.h+=h;return q}
  consume(b){this.remain.splice(this.remain.indexOf(b.id),1);this.dipped=false;if(!this.remain.length)this.nextStep();else this.mark()}
  bump(b,v=2){b.sv-=v}
  scorePop(v,x,y,z,note){this.combo=v>=97?this.combo+1:0;const s=toScreen(new V(x,y,z));hud.pop(s.x,s.y,v,note,this.combo);v>=97?S.perfect(this.combo):v>=85?S.good():S.meh()}
  log(ing,label,score,note,w=1,layer){const r={ing,label,score:clamp(Math.round(score),0,100),note,w,layer};this.recs.push(r);if(layer)(layer.recs=layer.recs||[]).push(r);return r}

  shoot(h,x,z,n,back){const g=h.o;S.gun();const tr=h.in.userData.tr;tr.position.x-=.4;
    const y0=g.position.y;tween(.1,k=>{g.position.y=y0-Math.sin(k*Math.PI)*.8},ease.lin).then(()=>{const s=g.position.clone(),b=this.bins.find(b=>b.k===h.ing);tween(.2,k=>{g.position.lerpVectors(s,new V(b.x,2,b.z),k);g.scale.setScalar(lerp(1,.6,k))}).then(()=>this.root.remove(g))});
    const hit=n&&n.d<7;const b=hit?n.b:null;const G=new THREE.Group();let sp=0;const layer=b?this.add(b,h.ing,G,.09):null;
    for(const [dx,dz,s] of F.SHOT[h.ing]){const wx=x+dx,wz=z+dz,on=b&&Math.hypot(wx-b.x,wz-b.z)<4.95,d=F.drop(h.ing,s*rnd(.92,1.08));let ty,par,lx,lz;
      if(on){G.add(d);lx=wx-b.x;lz=wz-b.z;ty=0;par=layer.o.position.y+b.y0}else{sp++;this.root.add(d);lx=wx;lz=wz;ty=.05;par=0}
      const sc=d.scale.x;const from=y0+.3-par;tween(.09+rnd(.03),k=>{d.position.set(lx,lerp(from,ty,k),lz);d.scale.set(sc*lerp(.35,1,k),sc*lerp(2.4,1,k),sc*lerp(.35,1,k))},ease.in).then(()=>{tween(.16,k=>{const q=1+Math.sin(k*Math.PI)*.28;d.scale.set(sc*q,sc/q,sc*q)},ease.lin)})}
    this.spill+=sp*6;if(!b)  {hud.flash('外した！','bad');S.bad();return}
    const v=offScore(n.d);this.log(h.ing,ING[h.ing].n,v,`ズレ ${mm(n.d)}`,1,layer);if(sp)hud.flash(`こぼし ${sp}滴`,'bad');this.scorePop(v,x,b.h+2,z,mm(n.d));this.bump(b,1);this.consume(b)}

  place(h,x,z,n){const b=n.b,ing=h.ing,o=h.o,s=this.cur();const dx=x-b.x,dz=z-b.z;const y0=o.position.y;const pk2=ing==='pickle'&&s.on.length>1;
    if(o.children[0].userData.drape)o.children[0].userData.drape(.5);
    let layer,ty;const c=o;this.root.remove(o);c.rotation.set(0,0,0);c.scale.setScalar(1);
    if(pk2&&this.sub>0){layer=b.ls[b.ls.length-1];const A=this.pk;const q=Math.hypot(dx-A.x,dz-A.z);ty=q<3.3?.3:0;layer.o.add(c)}
    else{layer=this.add(b,ing,c,o.children[0].userData.h);ty=0}
    const from=y0-b.y0-layer.o.position.y;c.position.set(dx,from,dz);tween(.13,k=>{c.position.y=lerp(from,ty,k)},ease.in).then(()=>{const hv=['patty','pork','fish','heel','crown'].includes(ing);hv?S.thud():S.plop(ing==='pickle'?.7:1);this.bump(b,hv?4.6:2);if(hv)shake.v=.13;
      if(['patty','pork','fish'].includes(ing))steam(x,b.h+1,z,{n:4,sp:2.4,size:4.4,o:.2})});
    if(pk2){if(!this.sub){this.sub=1;this.pk={x:dx,z:dz};S.good();this.mark();this.remain.splice(0,1);return}
      const A=this.pk,q=Math.hypot(dx-A.x,dz-A.z),cx=(dx+A.x)/2,cz=(dz+A.z)/2;const off=Math.hypot(cx,cz);const over=Math.max(0,3.42-q),out=Math.max(0,Math.hypot(dx,dz)-3.4)+Math.max(0,Math.hypot(A.x,A.z)-3.4);
      const v=clamp(100-over*26-Math.max(0,off-.45)*18-out*30,20,100);this.log(ing,'ピクルス2枚',v,over>.05?'重なりあり':`重なりなし ズレ ${mm(off)}`,1.2,layer);this.scorePop(Math.round(v),x,b.h+2,z,over>.05?'重なった':'重なりなし');this.pk=null;this.sub=0;this.remain=[];this.nextStep();return}
    let v=offScore(n.d,ing==='pickle'?.22:.28),note=`ズレ ${mm(n.d)}`;
    if(ing==='pork'){const d=clamp(h.drip);v=v*.5+h.coat*35+(1-d)*15;note=h.coat<.95?'タレ不足':d>.25?'タレ切り不足':note+' タレ完璧'}
    if(ing==='pickle')this.pmm=n.d;
    this.log(ing,ING[ing].n,v,note,ing==='heel'||ing==='crown'?1.2:1,layer);this.scorePop(Math.round(v),x,b.h+2,z,ing==='pork'?note:mm(n.d));this.consume(b)}

  endSprinkle(h){this.root.remove(h.o);const b=h.base;if(!b||h.g<.3)return;const m=ING[h.ing],tg=this.cur().g||m.g;const w=Math.abs(h.g-tg),wS=w<=m.tol?100:map(w,m.tol,tg*.9,96,25);const need=h.ing==='onion'?.72:.8;const cov=h.cells.filter(c=>c>0).length/h.cells.length;const eS=clamp(cov/need)*100;
    const v=wS*.6+eS*.4;this.log(h.ing,m.n,v,`${h.g.toFixed(1)}g（目標${tg}g）${eS<80?' かたより':''}`,1.3,h.layer);if(h.ing==='onion'&&Math.abs(h.g-3)<.051&&tg===3)this.on3=true;
    this.scorePop(Math.round(v),b.x,b.h+2,b.z,h.g.toFixed(1)+'g');this.consume(b)}

  stack(h,x,z){const c=this.bases.club,b=this.bases.heel;const d=Math.hypot(x-b.x,z-b.z);if(d>5.6){const s=c.g.position.clone();tween(.2,k=>{c.g.position.lerpVectors(s,new V(c.x,c.y0,c.z),k)});if(x>1)S.meh();return}
    const dx=x-b.x,dz=z-b.z,y=b.h,s=c.g.position.clone(),e=new V(x,b.y0+y,z);this.phase='wait';
    tween(.14,k=>c.g.position.lerpVectors(s,e,k),ease.in).then(()=>{for(const l of c.ls){l.o.position.y+=y;l.o.position.x=dx;l.o.position.z=dz;b.g.add(l.o);b.ls.push(l)}b.h+=c.h;this.root.remove(c.g);delete this.bases.club;S.thud();shake.v=.2;this.bump(b,5);
      const v=offScore(d);this.log('club','中段の重ね',v,`ズレ ${mm(d)}`,1.3,c.ls[0]);this.scorePop(v,x,b.h+2,z,mm(d));this.nextStep()})}

  async fold(a){const W=this.pack;if(a===null){if(this.fb)return;this.fb=true;wait(.16).then(()=>this.fb=false);a=this.rec.pack==='box'?0:[-Math.PI/2,Math.PI/2,0,Math.PI][this.fi]}
    if(this.rec.pack==='box'){const dev=Math.abs(a);if(dev>.9){S.meh();return}this.finishTime();this.log('pack','箱を閉める',100-dev*60,'',1);hud.arrow();S.paper();const b=this.bases.heel;tween(.35,k=>b.g.scale.set(1,1-.1*k,1));await tween(.42,k=>W.close(k),ease.io);S.thud();shake.v=.35;await wait(.35);return this.finish()}
    const want=[-Math.PI/2,Math.PI/2,0,Math.PI][this.fi];let dev=Math.abs(Math.atan2(Math.sin(a-want),Math.cos(a-want)));if(dev>.85){S.meh();hud.arrow(['up','down','right','left'][this.fi]);return}
    const i=this.fi++;this.fd=(this.fd||0)+dev;S.paper();const b=this.bases.crown;
    if(!i){const s=Math.min(.8,5.1/b.h);b.g.traverse(o=>{if(o.userData.drape||o.userData.h===.5)o.scale.set(.84,1,.84)});tween(.3,k=>{b.g.scale.set(lerp(1,.95,k),lerp(1,s,k),lerp(1,.95,k));W.h=b.h*lerp(1,s,k)+.5},ease.io)}
    const last=this.fi>3;if(last)this.finishTime();else this.packHint();
    const m=[0,1,2,3][i];tween(.3,k=>{W.f[m]=k;W.dirty=true},ease.io).then(async()=>{shake.v=.1;if(last){hud.arrow();hud.tip('');const v=100-this.fd/4*70;this.log('pack','包み',v,`折りのブレ ${(this.fd/4*57.3).toFixed(0)}度`,1.4);await wait(.08);await this.flipPack();this.finish()}})}
  async flipPack(){// 返して着地
    const b=this.bases.crown,g=new THREE.Group(),c=W_h=>W_h/2;const H=this.pack.h+.6;g.position.set(0,H/2,WZ);this.root.add(g);for(const o of[b.g,this.pack.g]){this.root.remove(o);o.position.set(0,(o===b.g?b.y0:0)-H/2,0);g.add(o)}
    S.whoosh();await tween(.42,k=>{g.rotation.x=-Math.PI*k;g.position.y=H/2+Math.sin(k*Math.PI)*7},ease.io);S.thud();shake.v=.4;this.bumpG=g;await tween(.25,k=>{const q=1-Math.sin(k*Math.PI)*.1;g.scale.set(2-q,q,2-q)},ease.lin);await wait(.25)}
  finishTime(){this.running=false;this.si++;this.split();hud.step(this.si);hud.time(this.t,this.limit,true)}
  finish(){this.phase='done';const b=this.bases.crown||this.bases.heel;b.g.remove(...b.ls.map(l=>l.o));for(const l of b.ls)l.o.traverse(o=>{if(o.userData.drape||o.userData.h===.5)o.scale.set(1,1,1)});
    let q=0,w=0;for(const r of this.recs){q+=r.score*r.w;w+=r.w}q=q/w-this.miss*4;const gold=this.rec.gold;const sp=this.free||this.t<=gold?100:this.t<=50?map(this.t,gold,50,100,55):map(this.t,50,90,55,0);const cl=clamp(100-this.spill,0,100);
    const Q=Math.round(clamp(q,0,100)*6),Sp=Math.round(sp*2.5),Cl=Math.round(cl*1.5);
    this.done({kind:'asm',title:this.rec.n,rec:this.rec,ls:b.ls,total:Q+Sp+Cl,Q,S:Sp,C:Cl,time:this.t,recs:this.recs,miss:this.miss,spill:Math.round(this.spill),splits:this.splits,on3:this.on3,pmm:this.pmm,guide:this.guide,free:this.free})}

  update(dt){
    if(this.running){this.t+=dt;hud.time(this.t,this.limit);this.ghost&&this.ghost(this.t)}
    const tm=performance.now()/1000;
    if(this.pack&&this.pack.dirty){this.pack.dirty=false;this.pack.update()}
    for(const b of this.bins){const r=b.b.userData.ring.material;r.opacity=lerp(r.opacity,b.want&&!this.held?.75+Math.sin(tm*7)*.25:0,1-Math.exp(-dt*12));const u=b.b.userData,pan=this.held&&this.held.k==='dip'&&this.held.coat<1&&b.k==='teri',tg=!this.guide||b.want&&!(this.held&&this.held.k==='dip'&&this.held.coat<1)||pan?1:.3;if(pan)r.opacity=.9;if(Math.abs(u.lit-tg)>.01){u.lit=lerp(u.lit,tg,1-Math.exp(-dt*12));for(const q of u.mats){q.m.color.copy(q.c).multiplyScalar(u.lit);if(q.e)q.m.emissive.copy(q.e).multiplyScalar(u.lit)}}if(this.guide)b.b.position.y=b.want&&!this.held?Math.abs(Math.sin(tm*4))*.5:0}
    this.coach(dt)
    if(Math.random()<dt*2.2){const b=this.bins.find(b=>['patty','pork','fish'].includes(b.k));if(b)steam(b.x,2.6,b.z-.5,{size:2.4,o:.16})}
    for(const b of Object.values(this.bases)){b.sv+=(-b.sq*260-b.sv*15)*dt;b.sq+=b.sv*dt;if(this.phase!=='pack'&&this.phase!=='done'){const q=clamp(b.sq,-.3,.3);b.g.scale.set(1-q*.4,1+q,1-q*.4)}}
    for(const l of this.loose)l.step(dt);
    const h=this.held,s=this.cur();
    // 目標リング
    let rg=0;if(this.guide&&(this.phase==='build'||this.phase==='stack')){const T=this.goalOf(h||(this.phase==='stack'?{k:'stack'}:null)),b=T&&(T.b||T);if(b&&!(h&&h.k==='dip'&&h.coat<1)){rg=.75+Math.sin(tm*8)*.25;this.ringG.scale.setScalar(T.b?.42:1);this.ringG.position.set(T.x,b.y0+b.h+.1,T.z)}}this.ringG.material.opacity=lerp(this.ringG.material.opacity,rg,.2);
    if(h){const top=h.k==='stack'?this.bases.heel.h+3.4:this.topY()+(h.k==='sauce'?2.6:2.8);const inBins=h.tz>8.2;const ox=h.pos.x,oz=h.pos.z;const k=1-Math.exp(-dt*32);h.pos.x=lerp(h.pos.x,h.tx,k);h.pos.z=lerp(h.pos.z,h.tz,k);
      let ty=top;const pan=h.k==='dip'&&this.bins.find(b=>b.k==='teri');const inPan=pan&&Math.abs(h.tx-pan.x)<2.9&&Math.abs(h.tz-pan.z)<3.4;if(inPan)ty=h.coat<1?1.0:3.6;h.pos.y=lerp(h.pos.y,ty,1-Math.exp(-dt*(inPan?16:14)));
      h.sc=lerp(h.sc,1,1-Math.exp(-dt*14));if(h.k!=='stack')h.o.scale.setScalar(h.sc);
      const vx=(h.pos.x-ox)/Math.max(dt,.004),vz=(h.pos.z-oz)/Math.max(dt,.004);h.o.rotation.z=lerp(h.o.rotation.z,clamp(-vx*.006,-.35,.35),.2);h.o.rotation.x=lerp(h.o.rotation.x,clamp(vz*.006,-.35,.35),.2);
      if(h.k==='sauce'){const n=this.near(h.tx,h.tz);this.aim.material.opacity=n&&!inBins?.95:0;if(n)this.aim.position.set(h.tx,n.b.y0+n.b.h+.12,h.tz)}
      if(h.k==='sprinkle'&&this.guide)h.in.position.set(Math.sin(tm*40)*.12,0,Math.cos(tm*33)*.12);else if(h.k==='sprinkle'){const n=h.base?{b:h.base,d:Math.hypot(h.tx-h.base.x,h.tz-h.base.z)}:this.near(h.tx,h.tz);const go=n&&n.d<5.6&&!inBins;const m=ING[h.ing];loops.salt.set(go?.05:0);
        if(go){if(!h.base){h.base=n.b;const q=this.loosen(n.b,h.ing);h.S=q.sp;h.layer=q.layer;h.by=q.by;h.cells=Array(12).fill(0)}
          h.g+=m.rate*dt;h.acc=(h.acc||0)+m.rate*dt/m.unit;while(h.acc>1){h.acc--;const sd=h.ing==='onion'?1.25:1.7,a=rnd(6.28),r=Math.sqrt(Math.random())*sd;const x=h.tx-h.base.x+Math.cos(a)*r,z=h.tz-h.base.z+Math.sin(a)*r;h.S.add(x,h.pos.y-h.by-.5,z);
            const R=Math.hypot(x,z);if(R>4.95){this.spill+=h.ing==='onion'?.9:1.4}else{const A=(Math.atan2(z,x)/6.2832+1)%1;h.cells[R>2.5?4+Math.floor(A*8):Math.floor(A*4)]++}}
          const q=toScreen(new V(clamp(h.base.x,-6,6),h.base.h,h.base.z+8.4));const tg=s.g||m.g;hud.meter(q.x,q.y,h.g,tg,m.tol)}
        h.in.position.set(Math.sin(tm*40)*.12,0,Math.cos(tm*33)*.12)}
      if(h.k==='dip'){const u=h.in.userData;if(inPan&&h.pos.y<1.9){if(h.coat<1){h.coat=Math.min(1,h.coat+dt*2.6);u.coat(h.coat);h.drip=1;if(Math.random()<.3)S.bit();if(h.coat>=1){S.plop(1.3);hud.tip(this.guide?'そのまま パンへ':'しずくが切れるまで待つ')}}}
        else if(h.coat>0&&h.drip>0){h.drip-=dt/(this.guide?.3:1);h.da=(h.da||0)+dt*(6+h.drip*14);while(h.da>1){h.da--;const d=F.drop('teri',.22),x=h.pos.x+rnd(-3.5,3.5),z=h.pos.z+rnd(-1,3.5),y=h.pos.y;this.root.add(d);const over=!inPan&&z<9;const n=this.near(x,z);const on=n&&n.d<5;const fy=inPan?1:on?n.b.h+.05:.05;if(over&&!on&&!this.guide)this.spill+=1.6;tween(.16,k=>{d.position.set(x,lerp(y,fy,k),z)},ease.in).then(()=>{if(inPan)this.root.remove(d);else setTimeout(()=>{},0)})}
          if(h.drip<=0){S.tick(24);if(!this.guide)hud.tip('いま！ まん中へ')}}}
      }}
  // 指の見本：どこからどこへ動かすか
  coach(dt){if(!this.guide||!this.running||this.held||this.sw){hud.hand();return}this.idle=(this.idle||0)+dt;if(this.idle<(this.novice?.25:1.3)){hud.hand();return}
    const at=(x,y,z)=>toScreen(new V(x,y,z));if(this.phase==='toast'||this.phase==='pack'){const b=Object.values(this.bases)[0];const q=at(b?b.x:0,2,WZ+1);return hud.hand(q)}
    if(this.phase==='stack'){const c=this.bases.club,b=this.bases.heel;return hud.hand(at(c.x,c.h,c.z),at(b.x,b.h,b.z))}
    const w=this.bins.find(b=>b.want),T=this.goalOf();if(this.phase!=='build'||!w||!T){hud.hand();return}const s=this.cur(),pan=s.ing==='pork'&&!this.dipped&&this.bins.find(b=>b.k==='teri');hud.hand(at(w.x,1.5,w.z),pan?at(pan.x,1.5,pan.z):at(T.x,(T.b||T).h,T.z))}
  dispose(){hud.hand();for(const b of this.bins)b.b.userData.mats.forEach(q=>q.m.dispose());loops.salt.set(0);loops.sizzle.set(0);scene.remove(this.root);dispose(this.root)}
}

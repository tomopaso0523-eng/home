// ポテト工程：揚げる → 30秒で振る → 油切り → 塩をM字 → 135g詰める
import {THREE,scene,setCam,mesh,MS,MP,M,rbox,ctex,rayTo,toScreen,tween,wait,ease,clamp,lerp,map,rnd,steam,shake,dispose,dummy} from './gfx.js';
import * as F from './food.js';import * as K from './kitchen.js';import {S,loops} from './audio.js';import {hud} from './ui.js';
const V=THREE.Vector3,N=230,BX=44;// 盛り台は右側
const MP_=[[-7.4,4.6],[-4.6,-5],[0,3.4],[4.6,-5],[7.4,4.6]];
const poly=(p,n)=>{const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const T=L[L.length-1],o=[];let j=1;for(let i=0;i<n;i++){const d=T*i/(n-1);while(j<p.length-1&&L[j]<d)j++;const k=(d-L[j-1])/((L[j]-L[j-1])||1);o.push([lerp(p[j-1][0],p[j][0],k),lerp(p[j-1][1],p[j][1],k)])}return o};
export class Fry{
  constructor(o){Object.assign(this,{guide:true},o);const R=this.root=new THREE.Group();scene.add(R);this.recs=[];this.splits=[];this.t=0;this.spill=0;this.oilA=.12;this.cookT=0;
    const fl=mesh(new THREE.BoxGeometry(170,2,80),M.table);fl.position.set(20,-1,4);R.add(fl);const w=K.room();w.children[0].visible=false;w.position.x=0;R.add(w);const w2=K.room();w2.children[0].visible=false;w2.position.x=BX;R.add(w2);
    // フライヤー
    const wall=(a,b,c,x,y,z)=>{const m=mesh(new THREE.BoxGeometry(a,b,c),M.steel);m.position.set(x,y,z);R.add(m)};wall(24,4,2,0,2,9);wall(24,4,2,0,2,-15);wall(2,4,22,-11,2,-3);wall(2,4,22,11,2,-3);
    this.oilM=MP({color:'#d08a18',roughness:.06,metalness:0,clearcoat:1,transparent:true,opacity:.9,emissive:'#5a2c00',emissiveIntensity:.5});const og=new THREE.PlaneGeometry(20,22,36,36).rotateX(-Math.PI/2);this.oil=mesh(og,this.oilM,false);this.oil.position.set(0,2.4,-3);R.add(this.oil);
    // 時計パネル
    this.cv=document.createElement('canvas');this.cv.width=512;this.cv.height=170;this.ct=new THREE.CanvasTexture(this.cv);this.ct.colorSpace=THREE.SRGBColorSpace;const dp=mesh(new THREE.PlaneGeometry(18,6),new THREE.MeshBasicMaterial({map:this.ct}),false,false);dp.position.set(0,8.6,-17.8);dp.rotation.x=-.35;const db=mesh(rbox(20,11.4,3,.6),M.black);db.position.set(0,2,-20);R.add(db,dp);this.disp(170);
    // バスケット
    const B=this.bk=new THREE.Group();const gt=ctex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='#dfe4e6';g.lineWidth=7;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,128);g.moveTo(0,i*32);g.lineTo(128,i*32);g.stroke()}},{rep:[7,3]});const wm=MS({map:gt,transparent:true,alphaTest:.35,metalness:.8,roughness:.35,side:THREE.DoubleSide});
    const pn=(a,b,x,y,z,rx,ry)=>{const m=mesh(new THREE.PlaneGeometry(a,b),wm);m.position.set(x,y,z);m.rotation.set(rx,ry,0);B.add(m)};pn(15,6,0,3,8,0,0);pn(15,6,0,3,-8,0,0);pn(16,6,-7.5,3,0,0,Math.PI/2);pn(16,6,7.5,3,0,0,Math.PI/2);pn(15,16,0,0,0,-Math.PI/2,0);
    for(const[a,b,x,z]of[[15.4,.5,0,8],[15.4,.5,0,-8],[.5,16.4,7.5,0],[.5,16.4,-7.5,0]]){const m=mesh(new THREE.BoxGeometry(a,.5,b),M.steel);m.position.set(x,6,z);B.add(m)}
    const h1=mesh(new THREE.CapsuleGeometry(.75,8,6,16).rotateX(Math.PI/2),M.teal);h1.position.set(0,8.4,15.6);h1.rotation.x=.12;const h2=mesh(new THREE.CylinderGeometry(.3,.3,5,12).rotateX(1.15),M.steel);h2.position.set(0,7.1,9.8);B.add(h1,h2);B.position.set(0,7,-3);R.add(B);
    this.fr=new F.Fries(N);this.pileIn();B.add(this.fr.im);
    // 泡
    this.bN=90;this.bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),MP({color:'#ffe2a0',roughness:.05,transparent:true,opacity:.6,clearcoat:1}),this.bN);this.bub.frustumCulled=false;R.add(this.bub);this.bb=[...Array(this.bN)].map(()=>({x:rnd(-9,9),z:rnd(-13,7),l:rnd(1),s:rnd(.2,.65)}));
    this.dr=[];const dg=new THREE.SphereGeometry(.24,8,6);this.dm=this.oilM;for(let i=0;i<26;i++){const m=mesh(dg,this.dm,false);m.visible=false;R.add(m);this.dr.push({m,v:0})}
    // 盛り台
    const T=mesh(rbox(26,1.4,24,1.4),M.steel);T.position.set(BX,0,-4);const Ti=mesh(rbox(23.4,.5,21.4,1),M.steelDark);Ti.position.set(BX,1.05,-4);R.add(T,Ti);const lm=mesh(rbox(26,2.4,7,.6),M.steelDark);lm.position.set(BX,17,-23);const lg=mesh(new THREE.PlaneGeometry(23,1),M.glow,false,false);lg.position.set(BX,17,-19.4);R.add(lm,lg);for(const s of[-1,1]){const l=mesh(new THREE.CylinderGeometry(.6,.6,18,12),M.steel);l.position.set(BX+s*11.5,8,-23);R.add(l)}
    this.lp=new THREE.PointLight('#ff9d45',240,60,1.6);this.lp.position.set(BX,16,-14);R.add(this.lp);
    // 塩缶
    this.can=new THREE.Group();const cc=mesh(new THREE.CylinderGeometry(1.9,1.9,5,32),M.steel),cp=mesh(new THREE.CylinderGeometry(2,1.6,.8,32),M.teal);cp.position.y=2.8;const ct=ctex(128,128,g=>{g.fillStyle='#dfe4e6';g.fillRect(0,0,128,128);g.fillStyle='#223';for(let i=0;i<93;i++){const r=54*Math.sqrt(i/93),a=i*2.39996;g.beginPath();g.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,2.2,0,7);g.fill()}});const ho=mesh(new THREE.CircleGeometry(1.85,32),new THREE.MeshStandardMaterial({map:ct}),false,false);ho.rotation.x=Math.PI/2;ho.position.y=-2.52;const hn=mesh(new THREE.TorusGeometry(1.5,.32,10,24),M.rubber);hn.position.set(2.4,0,0);this.can.add(cc,cp,ho,hn);this.can.visible=false;R.add(this.can);
    this.sN=700;this.si_=0;this.salt=new THREE.InstancedMesh(new THREE.BoxGeometry(.15,.15,.15),MS({color:'#fff',emissive:'#998',emissiveIntensity:.5}),this.sN);this.salt.count=0;this.salt.frustumCulled=false;R.add(this.salt);this.sp=[];
    // M字のお手本
    const gl=new THREE.CatmullRomCurve3(poly(MP_,60).map(p=>new V(BX+p[0],4.6,-4+p[1])),false,'catmullrom',.01);this.gM=mesh(new THREE.TubeGeometry(gl,120,.42,8),new THREE.MeshBasicMaterial({color:'#ffc23a',transparent:true,opacity:.55,depthTest:false}),false,false);this.gM.visible=false;this.gM.renderOrder=4;R.add(this.gM);
    this.st=mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:'#ff5a2a',depthTest:false,transparent:true}),false,false);this.st.position.set(BX+MP_[0][0],4.6,-4+MP_[0][1]);this.st.renderOrder=5;this.st.visible=false;R.add(this.st);
    // スクープと箱
    this.sc=new THREE.Group();const sm=MS({color:'#cfd5d7',metalness:.9,roughness:.3,side:THREE.DoubleSide});const s1=mesh(rbox(5.4,.2,7,.4),sm);const s2=mesh(new THREE.BoxGeometry(.2,3.4,7),sm);s2.position.set(-2.7,1.7,0);const s3=s2.clone();s3.position.x=2.7;const s4=mesh(new THREE.BoxGeometry(5.4,3.4,.2),sm);s4.position.set(0,1.7,3.4);const s5=mesh(new THREE.CapsuleGeometry(.7,5,6,14).rotateX(Math.PI/2),M.rubber);s5.position.set(0,2.6,7.2);this.sc.add(s1,s2,s3,s4,s5);this.sc.rotation.y=Math.PI/2;this.sc.visible=false;R.add(this.sc);
    this.box=F.fryBox();this.box.position.set(BX,.2,14);this.box.rotation.x=-.5;R.add(this.box);const sca=mesh(rbox(12,1,8,.6),M.black);sca.position.set(BX,-.4,15);R.add(sca);
    this.cam0(true)}
  cam0(){setCam({t:[0,3,-7],d:[0,.72,.7],w:27,h:48})}
  cam1(){setCam({t:[BX,2,-1.6],d:[0,.82,.57],w:27.5,h:50})}
  disp(s,c='#ffb92e'){const g=this.cv.getContext('2d');g.fillStyle='#0a1413';g.fillRect(0,0,512,170);g.fillStyle=c;g.textAlign='center';g.font=`112px ${K.FONT}`;g.fillText(`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`,256,124);this.ct.needsUpdate=true}
  pileIn(){this.fr.f.forEach((f,i)=>{f.p.set(rnd(-5.2,5.2),.5+4.6*(i/N)+rnd(-.2,.2),rnd(-5.4,5.4));f.q.setFromEuler(new THREE.Euler(rnd(-.35,.35),rnd(6.28),0));f.base=f.p.clone()});this.fr.flush()}
  run(){return new Promise(r=>{this.done=r;this.run_=true;this.phase='drop';hud.ticket({n:'ポテト M',g:1},[{n:'揚げる'},{n:'30秒で振る'},{n:'油切り'},{n:'塩をM字'},{n:'135g詰める'}],true,null,this.no);hud.step(0);hud.tip('下へスワイプ → バスケットを油へ');hud.arrow('down')})}
  split(){this.splits.push(+this.t.toFixed(2));this.onSplit&&this.onSplit(this.splits.length,this.t)}
  log(label,score,note,w=1){this.recs.push({ing:'fry',label,score:clamp(Math.round(score),0,100),note,w})}
  pop(v,p,n){const s=toScreen(p);this.cb=v>=97?(this.cb||0)+1:0;hud.pop(s.x,s.y,v,n,this.cb);v>=97?S.perfect(this.cb):v>=85?S.good():S.meh()}
  down(p){if(!this.run_)return;this.on=true;this.s0={x:p.x,y:p.y};this.lx=p.x;this.dir=0;
    if(this.phase==='salt'){const q=rayTo(p.x,p.y,6);this.path=[];this.pt=[];this.move(p)}
    if(this.phase==='scoop'){const q=rayTo(p.x,p.y,4);if(q.z<9.5){this.sg=true;this.sx=q.x;this.sc.visible=true;this.move(p)}}}
  move(p){if(!this.on)return;const lift=p.touch?1.6:0;
    if(this.phase==='shake'){const d=p.x-this.lx;if(Math.abs(d)>26){const s=Math.sign(d);if(s!==this.dir){this.dir=s;this.shk++;S.shake();loops.oil.set(.3);shake.v=.16;hud.flash(`${this.shk}回`,'good');this.kick=s}this.lx=p.x}}
    if(this.phase==='salt'&&this.path){const q=rayTo(p.x,p.y,4.6);this.cx=q.x;this.cz=q.z-lift;const a=this.path,l=a[a.length-1];const x=q.x-BX,z=q.z-lift+4;if(!l||Math.hypot(x-l[0],z-l[1])>.35){a.push([x,z]);this.pt.push(this.t)}}
    if(this.phase==='scoop'&&this.sg){const q=rayTo(p.x,p.y,3.4);const dx=Math.hypot(q.x-this.sx,q.z-(this.sz??q.z));this.sx=q.x;this.sz=q.z;const inn=Math.abs(q.x-BX)<9.5&&Math.abs(q.z+4)<8.5;this.cx=clamp(q.x,BX-10,BX+10);this.cz=clamp(q.z-lift,-12,8);if(inn)this.gather(Math.min(dx,4))}}
  up(p){if(!this.on)return;this.on=false;const dx=p.x-this.s0.x,dy=p.y-this.s0.y;
    if(this.phase==='drop'){if(dy>18||Math.hypot(dx,dy)<10)this.drop();return}
    if(this.phase==='lift'&&(dy<-18||Math.hypot(dx,dy)<10))return this.lift();
    if(this.phase==='drain'&&(dx>16||dy<-18||Math.hypot(dx,dy)<10))return this.dump();
    if(this.phase==='salt')return this.endSalt();
    if(this.phase==='scoop'&&this.sg){this.sg=false;return this.endScoop()}}
  async drop(){this.phase='wait';hud.arrow();S.whoosh();const B=this.bk;await tween(.3,k=>{B.position.y=lerp(7,-2.6,k)},ease.in);S.hiss();shake.v=.3;this.oilA=1;loops.oil.set(.42);for(let i=0;i<8;i++)steam(rnd(-8,8),4,rnd(-10,5),{size:7,o:.3,vy:8});this.split();hud.step(1);hud.tip('合図が鳴ったら、左右に3〜4回振る');this.cooking=true;this.cd=170;this.rate=17}
  async startShake(){this.phase='shake';this.shk=0;this.dir=0;this.tb=this.t;S.duty();hud.tip('いま！ 左右に振る（3〜4回）');hud.arrow('shake');hud.flash('30秒！','warn');const B=this.bk;tween(.2,k=>{B.position.y=lerp(-2.6,1.2,k)},ease.out);await wait(1.9);
    this.phase='wait';hud.arrow();const n=this.shk,v=n>=3&&n<=5?100:n===2||n===6?80:n>6?65:n===1?50:0;this.log('30秒の振り',v,`${n}回`,1.2);this.pop(v,new V(0,9,-3),`${n}回`);tween(.25,k=>{B.position.y=lerp(1.2,-2.6,k);B.rotation.z=0;B.position.x*=1-k},ease.in);this.split();this.rate=38;hud.tip('2分50秒まで早送り。鳴ったらすぐ上げる');this.cooking=true}
  async lift(){const d=this.t-this.tb;this.phase='wait';this.cooking=false;hud.arrow();S.whoosh();loops.oil.set(.1);this.oilA=.25;const v=d<.75?100:map(d,.75,4.5,99,25);this.log('引き上げ',v,`合図から ${d.toFixed(2)}秒`,1.2);const B=this.bk;await tween(.28,k=>{B.position.y=lerp(-2.6,8,k)},ease.out);this.pop(Math.round(v),new V(0,13,-3),`${d.toFixed(2)}秒`);for(let i=0;i<10;i++)steam(rnd(-7,7),10,rnd(-9,4),{size:7,o:.3,vy:7});this.split();hud.step(2);this.phase='drain';this.td=0;this.dgo=true;hud.tip('油切り。5〜10秒の緑で上へスワイプ')}
  async dump(){const d=this.td*3;this.phase='wait';hud.arrow();hud.gauge();const v=d>=5&&d<=10?100:d<5?map(d,0,5,20,92):map(d,10,18,92,40);this.log('油切り',v,`${d.toFixed(1)}秒`,1.2);this.pop(Math.round(v),new V(0,14,-3),`${d.toFixed(1)}秒`);if(d<5)this.spill+=(5-d)*5;S.whoosh();loops.oil.set(.03);this.dgo=false;this.cam1();const B=this.bk;
    await tween(.55,k=>{B.position.set(lerp(0,BX-2,k),8+Math.sin(k*Math.PI)*8+k*3,lerp(-3,-4,k))},ease.io);S.dump();
    // 山に盛る
    B.updateMatrixWorld();this.fr.f.forEach(f=>{f.p.applyMatrix4(B.matrixWorld);f.s=f.p.clone();f.sq=f.q.clone()});this.root.add(this.fr.im);const to=this.fr.f.map((f,i)=>{const u=i/N,r=Math.sqrt(1-u*.94)*Math.sqrt(Math.random()),a=rnd(6.28),x=Math.cos(a)*r*8.6,z=Math.sin(a)*r*7.4;return{p:new V(BX+x,1.7+u*4.4*(1-Math.min(1,(x*x/92+z*z/70)))+rnd(.3),-4+z),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.32,.32),rnd(6.28),0))}});
    tween(.5,k=>{B.rotation.z=-2.2*k},ease.io);await tween(.75,(k,t)=>{this.fr.f.forEach((f,i)=>{const d=clamp(t*1.7-i/N*.7);const e=d*d;f.p.lerpVectors(f.s,to[i].p,d);f.p.y=lerp(f.s.y,to[i].p.y,e);f.q.slerpQuaternions(f.sq,to[i].q,d)});this.fr.flush()},ease.lin);shake.v=.2;tween(.4,k=>{B.position.y=11+k*30},ease.in).then(()=>B.visible=false);for(let i=0;i<8;i++)steam(BX+rnd(-7,7),6,-4+rnd(-5,5),{size:6,o:.26});
    this.split();hud.step(3);this.phase='salt';this.gM.visible=this.st.visible=this.guide;hud.tip(this.guide?'赤い点から、Mの字をひと筆で。同じ速さで':'塩はMの字。ひと筆、同じ速さで')}
  endSalt(){const a=this.path;loops.salt.set(0);if(!a||a.length<8){this.path=null;return}this.phase='wait';this.can.visible=false;this.gM.visible=this.st.visible=false;const L=a.slice(1).map((p,i)=>Math.hypot(p[0]-a[i][0],p[1]-a[i][1])),len=L.reduce((x,y)=>x+y,0);
    const u=poly(a,48),g=poly(MP_,48);const er=(x)=>x.reduce((s,p,i)=>s+Math.hypot(p[0]-g[i][0],p[1]-g[i][1]),0)/48;const e=Math.min(er(u),er([...u].reverse()));const shp=e<.75?100:map(e,.75,5,99,15);
    // 速さのムラ
    const T=this.pt,seg=6,tt=T[T.length-1]-T[0]||.1,cum=[];let s=0;L.forEach((l,i)=>{s+=l;cum.push(s)});const sp=[];for(let k=0;k<seg;k++){const i0=cum.findIndex(c=>c>=len*k/seg),i1=cum.findIndex(c=>c>=len*(k+1)/seg-.001);sp.push((T[(i1<0?T.length-2:i1)+1]-T[i0]||.01))}const m=sp.reduce((x,y)=>x+y)/seg,cv=Math.sqrt(sp.reduce((x,y)=>x+(y-m)**2,0)/seg)/m;const ev=cv<.3?100:map(cv,.3,1.1,99,30);const v=shp*.75+ev*.25;
    this.msalt=Math.round(v);this.log('塩のM字',v,`形 ${Math.round(shp)} ムラ ${Math.round(ev)}`,1.8);this.pop(Math.round(v),new V(BX,9,-4),e<.75?'みごとなM':'M字');this.split();
    wait(.45).then(()=>{hud.step(4);this.phase='scoop';this.g=0;this.took=0;this.tries=0;hud.tip('山をなぞってすくう。135gで指を離す')})}
  gather(d){if(d<=0)return;this.g+=d*4.1*rnd(.85,1.15);loops.salt.set(.04);if(Math.random()<.4)S.bit();const want=Math.min(96,Math.round(this.g/135*62));while(this.took<want){let b=-1,bd=1e9;for(let k=0;k<26;k++){const i=Math.random()*N|0,f=this.fr.f[i];if(f.tk)continue;const q=Math.hypot(f.p.x-this.cx,f.p.z-this.cz)-f.p.y*.8;if(q<bd){bd=q;b=i}}if(b<0)break;const f=this.fr.f[b];f.tk=true;f.o=new V(rnd(-2,2),.6+(this.took/62)*2.2+rnd(.3),rnd(-1.6,1.6));f.h=true;this.took++;f.q.setFromEuler(new THREE.Euler(rnd(-.12,.12),Math.PI/2+rnd(-.16,.16),0))}
    const s=toScreen(new V(BX,6,-15));hud.meter(s.x,s.y,this.g,135,4)}
  async endScoop(){loops.salt.set(0);if(this.g<60){hud.flash('まだ少ない','bad');return}
    this.phase='done';this.run_=false;hud.meter();const g=Math.round(this.g),d=Math.abs(g-135);const v=d<=2?100:map(d,2,45,98,20);S.whoosh();const hs=[];this.fr.f.forEach((f,i)=>{if(f.h)hs.push(i)});const sc=this.sc,s=sc.position.clone(),r=sc.rotation.y;const mv=()=>{sc.updateMatrixWorld();for(const i of hs){const f=this.fr.f[i];f.p.copy(f.o).applyMatrix4(sc.matrixWorld)}this.fr.flush()};
    await tween(.32,k=>{sc.position.lerpVectors(s,new V(BX,12,10),k)},ease.io).then(()=>{});S.dump();this.split();hud.step(5);
    const F2=this.fr,tmp=F.fillFries(F2,0,hs.length,new V());const bm=new THREE.Matrix4().compose(this.box.position,this.box.quaternion,new V(1,1,1));const st=hs.map(i=>({p:F2.f[i].p.clone(),q:F2.f[i].q.clone()}));for(const i of hs)F2.f[i].h=false;
    tween(.4,k=>{sc.rotation.x=-k*1.2;sc.position.y=12+k*2},ease.io);const over=Math.max(0,g-150);if(over)this.spill+=over;
    await tween(.55,(k,t)=>{hs.forEach((i,j)=>{const f=F2.f[i],c=clamp(t*1.5-j/hs.length*.5);const e=tmp[j].p.clone().applyMatrix4(bm);f.p.lerpVectors(st[j].p,e,c);f.p.y+=Math.sin(c*Math.PI)*1.6;f.q.slerpQuaternions(st[j].q,this.box.quaternion.clone().multiply(tmp[j].q),c)});F2.flush()},ease.lin);S.thud();shake.v=.25;sc.visible=false;
    this.log('詰める量',v,`${g}g（目標135g）`,1.8);this.pop(Math.round(v),new V(BX,10,13),`${g}g`);await wait(.75);
    let q=0,w=0;for(const r of this.recs){q+=r.score*r.w;w+=r.w}const gt=20,Q=Math.round(q/w*6),Sp=Math.round(map(this.t,gt,gt+20,100,0)*2.5),C=Math.round(clamp(100-this.spill,0,100)*1.5);this.done({kind:'fry',title:'ポテト M',total:Q+Sp+C,Q,S:Sp,C,time:this.t,recs:this.recs,miss:0,spill:Math.round(this.spill),splits:this.splits,grams:g,msalt:this.msalt,guide:this.guide})}
  update(dt){if(this.run_){this.t+=dt;hud.time(this.t,0);this.ghost&&this.ghost(this.t)}const tm=performance.now()/1000;
    if(this.cooking){this.cd-=dt*this.rate;const el=170-this.cd;this.cookT=el/170;this.ca=(this.ca||0)+dt;if(this.ca>.25){this.ca=0;this.fr.cook(this.cookT);if(this.cd>0)this.disp(Math.max(0,this.cd))}
      if(!this.sd&&el>=30){this.sd=true;this.cooking=false;this.cd=140;this.disp(140);this.startShake()}
      if(this.cd<=0&&this.phase==='wait'&&!this.up_){this.up_=true;this.cd=0;this.rate=9;this.disp(0,'#ff5a3a');this.phase='lift';this.tb=this.t;S.timer();hud.tip('いま！ 上へスワイプで引き上げる');hud.arrow('up');hud.flash('揚がった！','warn')}}
    const B=this.bk;if(this.phase==='shake'){const k=this.kick||0;this.kick=k*(1-dt*7);B.position.x=lerp(B.position.x,k*2.6,.4);B.rotation.z=-B.position.x*.03;if(Math.abs(k)>.2){this.fr.f.forEach(f=>{f.p.x=f.base.x-B.position.x*.25+rnd(-.12,.12);f.p.y=f.base.y+rnd(0,.5)*Math.abs(k)});this.fr.flush()}}
    if(this.phase==='drain'){this.td+=dt;const d=this.td*3;hud.gauge(d,14,5,10,`${d.toFixed(0)}秒`);B.position.y=8+Math.sin(tm*3)*.12;if(this.guide)hud.arrow(d>=5&&d<=10?'up':null)}
    const db=this.dgo?clamp(1.3-this.td*.32,.06,1):0;for(const d of this.dr){if(d.m.visible){d.v-=60*dt;d.m.position.y+=d.v*dt;if(d.m.position.y<2.4)d.m.visible=false}else if(db&&Math.random()<db*dt*12){d.m.visible=true;d.v=0;d.m.position.set(rnd(-6.5,6.5),B.position.y-.2,-3+rnd(-7,7));if(Math.random()<.3)S.bit()}}
    // 油面と泡
    const op=this.oil.geometry.attributes.position,A=this.oilA;for(let i=0;i<op.count;i++){const x=op.getX(i),z=op.getZ(i);op.setY(i,(Math.sin(x*1.4+tm*7)*Math.cos(z*1.7+tm*6)*.22+Math.sin(x*3.1-tm*11+z)*.1)*A)}op.needsUpdate=true;if((this.fc=(this.fc||0)+1)%2)this.oil.geometry.computeVertexNormals();
    this.bb.forEach((b,i)=>{b.l+=dt*(1.6+b.s*2);if(b.l>1){b.l=0;b.x=rnd(-8.4,8.4);b.z=rnd(-12.4,6.4);b.s=rnd(.2,.65)*(.35+A)}const k=Math.sin(b.l*Math.PI)*b.s*(i<this.bN*A?1:0);dummy.position.set(b.x,2.5,b.z);dummy.rotation.set(0,0,0);dummy.scale.set(k,k*.7,k);dummy.updateMatrix();this.bub.setMatrixAt(i,dummy.matrix)});this.bub.instanceMatrix.needsUpdate=true;
    if(A>.5&&Math.random()<dt*9)steam(rnd(-8,8),4,rnd(-11,5),{size:6,o:.2,vy:7});
    // 塩
    if(this.phase==='salt'){if(this.guide)this.st.scale.setScalar(1+Math.sin(tm*8)*.2);if(this.on&&this.path&&this.path.length){this.can.visible=true;this.can.position.set(this.cx+1.6,14,this.cz-.5);this.can.rotation.z=.78;loops.salt.set(.12);for(let i=0;i<Math.ceil(dt*330);i++)this.sp.push({x:this.cx+rnd(-1.2,1.2),y:rnd(10,12),z:this.cz+rnd(-1.2,1.2),v:-30})}}
    if(this.sp.length){const m=new THREE.Matrix4();for(let i=this.sp.length-1;i>=0;i--){const s=this.sp[i];if(s.i===undefined){s.i=this.si_++%this.sN;this.salt.count=Math.min(this.sN,this.si_)}s.y+=s.v*dt;const dx=s.x-BX,dz=s.z+4;const f=2+4.4*Math.max(0,1-(dx*dx/80+dz*dz/62));if(s.y<f){s.y=f+rnd(.3);if(dx*dx/110+dz*dz/90>1)this.spill+=.02;this.sp.splice(i,1)}m.makeRotationY(s.i);m.setPosition(s.x,s.y,s.z);this.salt.setMatrixAt(s.i,m)}this.salt.instanceMatrix.needsUpdate=true}
    if(this.phase==='scoop'&&this.sc.visible){const k=1-Math.exp(-dt*24),p=this.sc.position;if(this.cx){p.x=lerp(p.x||BX,this.cx,k);p.z=lerp(p.z,this.cz,k);p.y=2.4+Math.min(1.2,this.took*.02)}this.sc.updateMatrixWorld();this.fr.f.forEach(f=>{if(f.h){f.p.copy(f.o).applyMatrix4(this.sc.matrixWorld)}});this.fr.flush();const s=toScreen(new V(BX,6,-15));hud.meter(s.x,s.y,this.g,135,4)}}
  dispose(){for(const k in loops)loops[k].set(0);scene.remove(this.root);dispose(this.root)}
}

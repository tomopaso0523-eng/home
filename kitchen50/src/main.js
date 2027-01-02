import {THREE,scene,camera,renderer,canvas,resize,adapt,setCam,updateCam,updateTweens,clearTweens,updateSteam,clearSteam,updateConfetti,confetti,shake,wait,tween,view,clamp,lerp,rnd,key,lamp,hemi} from './gfx.js';
import * as F from './food.js';import {LEVELS,pt,starOf,RECIPES,RECIPE_IDS,MODS,recipeWith,STAGES,RIVALS,rankOf,RANKS,ACH,FACTS,ING} from './data.js';
import {audioInit,apply,snd,S,bgm,bgmStart,bgmStop,stopLoops} from './audio.js';
import {hud,$,el,open,close,pick,toast,countUp,esc} from './ui.js';
import {Assembly} from './asm.js';import {Grill} from './grill.js';import {Fry} from './fry.js';import {Hero} from './hero.js';import * as K from './kitchen.js';

// ===== 保存 =====
const KEY='kitchen50.v1';const sv=Object.assign({best:{},time:{},plays:0,stage:0,ach:{},name:'',snd:true,bgm:true,guide:true,daily:{},rush:{n:0,s:0}},(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}})());
if(!sv.v2){sv.v2=1;sv.rush.s=Math.round((sv.rush.s||0)/10)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};snd.on=sv.snd;snd.bgm=sv.bgm;
const got=[];function ach(id){if(sv.ach[id])return;sv.ach[id]=Date.now();save();got.push(id);clearTimeout(ach.t);ach.t=setTimeout(()=>{toast(got.length>1?`称号を${got.length}つ もらった！`:`称号「${ACH[got[0]][0]}」をもらった！`);got.length=0},500)}

// ===== 進行の土台 =====
let st=null,hero=null,gen=0,raf;const sky=new THREE.Color('#0a2b28');
hud.onCount=g=>g?S.go():S.count();
function setSt(s){if(st)st.dispose();st=s}
function toHero(){setSt(null);clearSteam();if(!hero)hero=new Hero();return hero}
function noHero(){if(hero){hero.alive=false;hero.dispose();hero=null}scene.background=sky}
function reset(){document.body.classList.remove('notime','easy');gen++;tick=null;bgm.hot=0;hud.cc++;clearTweens();stopLoops();clearSteam();hud.show(false);$('#count').className='';$('#skip').className='';$('#q').innerHTML='';setSt(null);close();$('#menu').className=''}
let prev=performance.now();
function frame(now){raf=requestAnimationFrame(frame);const rd=(now-prev)/1000;prev=now;const dt=Math.min(.05,Math.max(0,rd));adapt(rd);updateTweens(dt);if(st)st.update(dt);if(hero)hero.update(dt);if(tick)tick(dt);updateSteam(dt);updateConfetti(dt);updateCam(dt);renderer.render(scene,camera)}
let tick=null;

// ===== 入力 =====
const P=e=>({x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'});let pid=null;
canvas.addEventListener('pointerdown',e=>{audioInit();if(pid!==null)return;pid=e.pointerId;try{canvas.setPointerCapture(pid)}catch(_){}st&&st.down&&st.down(P(e))});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===pid&&st&&st.move)st.move(P(e))});
const up=e=>{if(e.pointerId!==pid)return;pid=null;st&&st.up&&st.up(P(e))};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
document.addEventListener('pointerdown',()=>{audioInit();bgmStart()},{capture:true});for(const t of['pointerup','click'])document.addEventListener(t,()=>{audioInit();bgmStart()},{capture:true});document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
$('#quit').onclick=()=>{S.tap();title()};
addEventListener('resize',resize);

// ===== 1工程を遊ぶ =====
function mk(kind,o){return kind==='asm'?new Assembly(o):kind==='grill'?new Grill(o):new Fry(o)}
async function play(kind,o={}){const g=gen;close();$('#menu').className='';noHero();const gh=o.rival;
  if(kind==='asm'&&!o.recipe)o.recipe=recipeWith(o.id,o.mods);const s=mk(kind,{guide:sv.guide,...o});setSt(s);hud.show(true);hud.tip('');hud.time(0,kind==='asm'?50:0);hud.ticket(kind==='asm'?s.rec:{n:kind==='grill'?`グリル ${o.n}枚`:'ポテト M',g:1},s.steps||[],false,o.mods,o.no);$('#knext').textContent='';
  if(gh&&gh.sp&&gh.sp.length){const n=gh.sp.length;const pr=t=>{let i=0;while(i<n&&gh.sp[i]<=t)i++;const a=i?gh.sp[i-1]:0,b=gh.sp[i]??a;return Math.min(1,(i+(b>a?(t-a)/(b-a):0))/n)};let me=0;s.ghost=t=>hud.race(me,pr(t),esc(gh.n));s.onSplit=(i,t)=>{me=i/n;const d=t-(gh.sp[i-1]??t);if(i<n&&i%2===0)hud.flash(`${d<=0?'リード':'おくれ'} ${Math.abs(d).toFixed(1)}秒`,d<=0?'good':'bad')};hud.race(0,0,esc(gh.n))}
  await wait(.45);if(g!==gen)return new Promise(()=>{});await hud.count();if(g!==gen)return new Promise(()=>{});
  const tk=tick;tick=dt=>{bgm.hot=kind==='asm'&&s.t>35?1:0;tk&&tk(dt)};const r=await s.run();tick=null;bgm.hot=0;if(g!==gen)return new Promise(()=>{});hud.show(false);return r}

// ===== 結果 =====
const keyOf=(k,o)=>k==='asm'?o.id:k==='grill'?`grill${o.n}`:'fry';
function after(r,k){sv.plays++;ach('first');const pb=!(sv.best[k]>=r.total);const old=sv.best[k];if(pb)sv.best[k]=r.total;
  if(r.kind==='asm'&&!r.free){if(!(sv.time[k]<=r.time))sv.time[k]=+r.time.toFixed(2);if(r.time<=50)ach('t50');if(r.time<=30)ach('t30');if(r.time<=20)ach('t20');if(r.spill===0)ach('clean');if(r.on3)ach('onion');if(r.pmm!==undefined&&r.pmm<=.1)ach('pickle');if(!r.guide&&pt(r.total)>=89)ach('noguide')}
  if(r.grams===135)ach('g135');if(r.msalt>=95)ach('msalt');if(r.kind==='grill'&&pt(r.total)>=95)ach('grill');if(pt(r.total)>=95)ach('s950');if(pt(r.total)>=98)ach('s990');if(RECIPE_IDS.every(i=>pt(sv.best[i]||0)>=81))ach('all');save();return{pb,old}}
const recRows=r=>r.recs.filter(x=>x.ing!=='toast').map(x=>`<div><strong>${x.label}</strong><span>${x.note||''}</span><b class="${x.score<70?'lo':''}">${x.score}</b></div>`).join('');
// ひとことは短く、次にやることだけ
function hint(r){const w=[...r.recs].filter(x=>x.ing!=='toast').sort((a,b)=>a.score-b.score)[0],n=starOf(r.total);if(r.miss>1)return'順番をまちがえたみたい。案内をオンにすると光って教えてくれる。';if(w&&w.score<85){const m={onion:'オニオンの量',lettuce:'レタスの量',pork:'タレのつけ方',pack:'包み方'}[w.ing];return m?`次は「${m}」に気をつけよう。`:w.ing==='grill'||w.ing==='fry'?`次は「${w.label}」に気をつけよう。`:`次は「${w.label}」を もっとまん中に。`}if(r.S<170)return'きれいにできた。次はもう少し急ごう！';return n===3?'完ぺき！ お店に出せる！':'いい感じ！ もう少しで★3つ。'}
const STAR='<path d="M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z"/>';
const scoreHTML=(r,o={})=>`${o.tag?`<div class="c">${o.tag}</div>`:''}<div class="stars">${[0,1,2].map(()=>`<svg viewBox="0 0 100 100">${STAR}</svg>`).join('')}</div><div class="pts"><span id="tv">0</span><small>点</small></div><p class="cm">${hint(r)}</p>`;
const detail=r=>`<details><summary>くわしい採点</summary><div class="qsc" style="margin-top:4px"><span>きれいさ</span><i><b style="width:${r.Q/6}%"></b></i><span>${r.Q/10|0}/60</span><span>速さ</span><i><b style="width:${r.S/2.5}%"></b></i><span>${r.S/10|0}/25</span><span>こぼさない</span><i><b style="width:${r.C/1.5}%"></b></i><span>${r.C/10|0}/15</span></div><div class="recs">${recRows(r)}<div><strong>タイム</strong><span></span><b>${r.time.toFixed(1)}秒</b></div></div></details>`;
async function reveal(r){const g=gen,H=toHero();H.clear();let sk=false;const skip=()=>{sk=true};$('#skip').className='on';
  const job=(async()=>{if(r.kind==='asm')await H.inspect(r.ls,r.rec.inv);else{H.spin=.5;H.camBig(r.kind==='fry'?12:7);if(r.kind==='fry')await H.drop(F.idealFries(),0,0,1.1);else{const n=+r.title.replace(/\D/g,'');for(let i=0;i<Math.min(4,n);i++){const p=F.patty();H.drop(p,(i%2)*.3,(i%3)*.2);const it=H.items[H.items.length-1];it.children[0].position.y=i*.82;await wait(.12)}await wait(.3)}H.H=r.kind==='fry'?11:4}})();
  const sp=new Promise(r2=>{const f=()=>{canvas.removeEventListener('pointerdown',f);r2('skip')};setTimeout(()=>canvas.addEventListener('pointerdown',f),350)});const w=await Promise.race([job,sp]);if(g!==gen)return new Promise(()=>{});$('#skip').className='';
  if(w==='skip'){clearTweens();H.unlabel();H.clear();H.root.children.filter(c=>c.geometry&&c.geometry.type==='TorusGeometry').forEach(c=>H.root.remove(c));H.spin=.4;if(r.kind==='asm'){const b=F.stackUp(r.ls,r.rec.inv);H.b=b;H.H=b.userData.H;H.add(b)}else H.add(r.kind==='fry'?F.idealFries():F.patty())}
  H.camRes(H.H);if(starOf(r.total)>1){confetti(0,2,0);S.cheer()}}
async function tally(r){const g=gen,n=starOf(r.total),e=document.querySelectorAll('.stars svg');countUp($('#tv'),pt(r.total),700,k=>S.tick(k*20));for(let i=0;i<n;i++){await new Promise(q=>setTimeout(q,300));if(g!==gen||!e[i].isConnected)return;e[i].classList.add('on');S.perfect(i*2);shake.v=.3}if(n===3)S.fanfare()}
const nameOf=(k,o)=>k==='asm'?RECIPES[o.id].n:k==='grill'?`グリル ${o.n}枚`:'ポテト';
async function single(kind,o={},ctx={}){ // ctx: level / daily / duel
  reset();bgmStart();const g=gen,lv=ctx.level,L=LEVELS[lv];const k=keyOf(kind,o);if(L)o={...o,guide:!L.exam,novice:lv<4,free:!!L.free};document.body.classList.toggle('notime',!!(L&&L.free));const r=await play(kind,{...o,rival:ctx.rival});document.body.classList.remove('notime');const{pb,old}=after(r,k);let win=null;
  if(L){sv.lv[lv]=Math.max(sv.lv[lv]||0,r.total);save()}if(ctx.daily)dailyDone(r);if(ctx.duel){win=pt(r.total)-pt(ctx.duel.s);if(win>0)ach('duel')}
  await reveal(r);const tag=L?`<h3>レベル${lv+1} クリア！</h3>`:ctx.duel?`<span class="new">${win>0?`${esc(ctx.duel.n)}に勝った！（相手 ${pt(ctx.duel.s)}点）`:win===0?`${esc(ctx.duel.n)}と同点！`:`${esc(ctx.duel.n)}まで あと${-win}点`}</span>`:pb&&old&&pt(r.total)>pt(old)?`<span class="new">自己ベスト！ ＋${pt(r.total)-pt(old)}点</span>`:'';
  const nx=L&&LEVELS[lv+1];open(`${scoreHTML(r,{tag})}<div class="btns">${nx?'<button class="btn main" data-a="next">つぎのレベルへ</button><button class="btn" data-a="re">もう一度</button>':'<button class="btn main" data-a="re">もう一度</button>'}<button class="btn" data-a="menu">トップへ</button></div>${detail(r)}<div class="btns"><button class="btn" data-a="send">友達に挑戦状を送る</button><button class="btn" data-a="pic">写真に残す</button></div>`,'res');
  tally(r);const a=await pick({send:()=>challenge(kind,o,r),pic:()=>photo(r)});if(g!==gen)return;S.tap();if(a==='re')return single(kind,o,ctx);if(a==='next')return levelOpen(lv+1);title()}

// ===== レベル =====
if(!sv.lv){sv.lv=[];for(const[i,l]of LEVELS.entries()){const b=sv.best[keyOf(l.k,l)];if(l.exam||!b)break;sv.lv[i]=b}}// 前の版で遊んだ分は引き継ぐ
const nowLv=()=>{let i=0;while(i<LEVELS.length-1&&sv.lv[i])i++;return i};
const titleOf=l=>l.exam?'卒業試験':nameOf(l.k,l);
const ideal3=l=>l.k==='asm'?F.ideal(recipeWith(l.id)):l.k==='fry'?F.idealFries():stackPat(4);
function stackPat(n){const g=new THREE.Group();for(let i=0;i<n;i++){const p=F.patty();p.position.set((i%2)*.3,i*.83,0);g.add(p)}return g}
function levelOpen(i){reset();const l=LEVELS[i],H=toHero();H.alive=false;H.unlabel();H.clear();H.spin=.5;H.add(ideal3(l));H.H=l.k==='fry'?11:7;H.camRes(H.H);open(`<div class="c"><p><b>レベル${i+1}</b></p><h2 style="font-size:32px">${titleOf(l)}</h2><p style="font-size:17px;font-weight:700;margin-top:10px">${l.d}</p></div><div class="btns"><button class="btn main" data-a="go" style="min-height:62px;font-size:24px">はじめる</button><button class="btn" data-a="x">もどる</button></div>`,'res');
  pick().then(a=>{S.tap();a==='x'?title():single(l.k,{id:l.id,n:l.n},{level:i})})}
function levels(){shootThumbs();const n=nowLv();open(`<button class="back" data-a="x">もどる</button><h2>レベルをえらぶ</h2><div class="lv">${LEVELS.map((l,i)=>{const c=sv.lv[i]?starOf(sv.lv[i]):0,k=l.k==='asm'?l.id:l.k;return`<button data-a="${i}" class="${i===n?'now':''}" ${i>n?'disabled':''}><img alt="" src="${thumbs[k]}"><small>レベル${i+1}</small><b>${titleOf(l)}</b><i aria-label="星${c}つ">${[1,2,3].map(q=>q<=c?'<u>★</u>':'★').join('')}</i></button>`}).join('')}</div>`,'full');pick().then(a=>{S.tap();a==='x'?title():levelOpen(+a)})}
function others(){const t=(a,n,d)=>`<button class="stg" data-a="${a}"><h3>${n}</h3><p>${d}</p></button>`;open(`<button class="back" data-a="x">もどる</button><h2>ほかの遊び</h2><div style="margin-top:6px">${t('d','今日の1品','1日1回の特別注文。店長の点に勝とう。')+t('r','2分チャレンジ','2分間で、何個つくれるかな？')+t('c','大会','ライバル7人と勝負。全部で5戦。')+t('p','自由に練習','好きなものを何度でも。案内のオン・オフもここ。')+t('a','称号','集めた称号を見る。')+t('f','本物のお店の作り方','このゲームのもとになった話。')}</div>`,'full');pick().then(a=>{S.tap();({x:title,d:dailyOpen,r:()=>rush(),c:contestList,p:practice,a:achs,f:facts})[a]()})}

// ===== 写真・挑戦状 =====
function cardCanvas(r){const c=hero.photo(1080),o=document.createElement('canvas');o.width=1080;o.height=1350;const g=o.getContext('2d');g.fillStyle='#fff3d6';g.fillRect(0,0,1080,1350);g.drawImage(c,0,0);const D=K.FONT;g.fillStyle='#fff3d6';g.beginPath();g.moveTo(0,1010);for(let i=0;i<=36;i++)g.lineTo(i*30,1010+(i%2)*18);g.lineTo(1080,1350);g.lineTo(0,1350);g.fill();
  g.fillStyle='#fff3d6';g.font=`58px ${D}`;g.fillText('50秒キッチン',48,96);g.fillStyle='#17211f';g.font=`44px ${D}`;g.fillText(r.title,56,1100);g.font=`170px ${D}`;g.fillText(pt(r.total),48,1270);const w=g.measureText(pt(r.total)).width;g.font=`40px ${D}`;g.fillText('点',64+w,1266);
  for(let i=0;i<3;i++){g.save();g.translate(560+i*150,1100);g.scale(1.45,1.45);g.fillStyle=i<starOf(r.total)?'#ffb92e':'#dccb9f';g.fill(new Path2D('M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z'));g.restore()}g.fillStyle='#5d5a48';g.font='700 28px "Hiragino Sans","Noto Sans JP",sans-serif';g.textAlign='right';g.fillText(`${r.time.toFixed(1)}秒`,1030,1316);return o}
async function photo(r){S.tap();const c=cardCanvas(r);hero.camRes(hero.H);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));const f=new File([b],'50byo-kitchen.jpg',{type:'image/jpeg'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:`50秒キッチンで${r.title} ${pt(r.total)}点`});return}}catch(e){if(e.name==='AbortError')return}
  const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='50byo-kitchen.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);toast('写真を保存しました')}
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
async function challenge(kind,o,r){S.tap();if(!sv.name){const n=await askName();if(n===null)return;}
  const d={k:kind,i:o.id,q:o.n,m:o.mods,s:r.total,t:+r.time.toFixed(1),n:sv.name||'だれか',p:r.splits};const url=(/^(minervalab\.jp|localhost)$/.test(location.hostname)?location.href.split('#')[0]:'https://minervalab.jp/kitchen50/')+'#c='+enc(d);const text=`${r.title}で${pt(r.total)}点（${r.time.toFixed(1)}秒）。超えられる？`;
  try{if(navigator.share){await navigator.share({title:'50秒キッチン',text,url});return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+'\n'+url);toast('挑戦状のリンクをコピーしました')}catch(e){prompt('このリンクを送ってください',url)}}
function askName(){return new Promise(r=>{const e=el('div','','');e.id='ask';e.style.cssText='position:fixed;inset:0;z-index:20;background:rgba(6,20,18,.75);display:grid;place-items:center';e.innerHTML='<form style="background:#fff3d6;color:#17211f;padding:20px;border-radius:8px;width:min(330px,90vw)"><b style="font:400 20px var(--disp)">挑戦状にのせる名前</b><p style="font-size:13px;line-height:1.6;margin:6px 0 12px">リンクを受け取った人に見えます。あだ名でどうぞ。</p><input maxlength="8" style="width:100%"><div class="btns"><button type="button" class="btn">やめる</button><button class="btn" style="background:#0f5a50;color:#fff3d6">決める</button></div></form>';document.body.append(e);const i=e.querySelector('input');i.value=sv.name;i.focus();e.querySelector('[type=button]').onclick=()=>{e.remove();r(null)};e.querySelector('form').onsubmit=v=>{v.preventDefault();sv.name=i.value.trim().slice(0,8);save();e.remove();r(sv.name)}})}
function readDuel(){const m=location.hash.match(/^#c=([\w-]+)$/);if(!m)return null;try{const d=dec(m[1]);if(!['asm','grill','fry'].includes(d.k)||(d.k==='asm'&&!RECIPES[d.i])||(d.k==='grill'&&![4,6].includes(d.q)))return null;return{k:d.k,i:d.i,q:d.q,m:Array.isArray(d.m)?d.m.filter(x=>MODS[x]):[],s:clamp(+d.s||0,0,1000)|0,t:+d.t||0,n:String(d.n||'だれか').slice(0,8),p:Array.isArray(d.p)?d.p.map(Number).filter(x=>x>=0).slice(0,20):[]}}catch(e){return null}}

// ===== クルーコンテスト =====
async function contest(i){const s=STAGES[i];reset();bgmStart();const g=gen;const rs=[];const shuffled=[...RIVALS].sort(()=>Math.random()-.5).slice(0,7);const riv=shuffled.map((r,k)=>{const base=s.lv+[46,26,8,-14,-38,-62,-90][k]+rnd(-9,9);return{n:r[0],shop:r[1],sc:pt(clamp(base,200,985))}});
  for(const [k,[kind,a]] of s.tasks.entries()){const o=kind==='asm'?{id:a}:kind==='grill'?{n:a}:{};const rec=kind==='asm'?recipeWith(a):null;const T=kind==='asm'?lerp(rec.gold*2.1,rec.gold*1.12,(s.lv-725)/180):kind==='grill'?a*3+9:24;const n=kind==='asm'?rec.steps.length+2:kind==='grill'?5:6;const sp=[...Array(n)].map((_,q)=>+(T*(q+1)/n).toFixed(2));
    if(s.tasks.length>1){noHero();setSt(null);const H=toHero();H.clear();H.spin=.5;H.add(kind==='asm'?F.ideal(rec):kind==='fry'?F.idealFries():F.patty());H.camRes(kind==='fry'?11:7);open(`<h2>${s.n}</h2><p>${s.tasks.length}つ作るうちの${k+1}つ目</p><h3 style="margin-top:12px">${kind==='asm'?rec.n:kind==='grill'?`グリル ${a}枚`:'ポテト M'}</h3>${rs.length?`<p>ここまで平均 ${Math.round(rs.reduce((x,y)=>x+y.total,0)/rs.length/10)}点</p>`:''}<div class="btns"><button class="btn main" data-a="go">はじめる</button></div>`,'res');await pick();if(g!==gen)return;S.tap()}
    const r=await play(kind,{...o,guide:!!s.guide,rival:{n:riv[0].n,sp}});after(r,keyOf(kind,o));rs.push(r);await reveal(r);open(`${scoreHTML(r)}<div class="btns"><button class="btn main" data-a="n">${k<s.tasks.length-1?'つぎへ':'順位を見る'}</button></div>${detail(r)}`,'res');tally(r);await pick();if(g!==gen)return;S.tap()}
  const me=pt(rs.reduce((a,b)=>a+b.total,0)/rs.length);const all=[...riv,{me:1,n:sv.name||'あなた',shop:'',sc:me}].sort((a,b)=>b.sc-a.sc||(a.me?-1:1));const pos=all.findIndex(a=>a.me)+1,ok=pos<=s.need;
  close();const H=toHero();H.clear();H.spin=.45;H.camRes(9);const as=rs.find(r=>r.kind==='asm');const b=F.stackUp(as.ls,as.rec.inv);const many=rs.some(r=>r.kind==='fry');await H.drop(b,many?-3.6:0,many?1.6:0,many?.8:1);if(many){await H.drop(F.idealFries(),4.6,2.4,.72);await H.drop(F.drink(),.8,-5,.82)}
  if(g!==gen)return;const first=ok&&sv.stage<=i;if(ok){sv.stage=Math.max(sv.stage,i+1);save()}
  open(`<h2>${ok?(i===4?'日本一のクルー':'勝ち抜け！'):'あと一歩'}</h2><p>${ok?(i===4?'全国の頂点に立った。':`${pos}位で${s.n}を突破。`):`${pos}位。通過は${s.need}位まで。`}</p><div class="rank">${all.map((a,k)=>`<div class="${a.me?'me':''}"><i>${k+1}</i>${esc(a.n)}<small>${a.shop}</small><b data-v="${a.sc}">0</b></div>${k===s.need-1?'<div class="cut">ここまで通過</div>':''}`).join('')}</div><div class="btns">${ok&&i<4?'<button class="btn main" data-a="nx">次の大会へ</button>':'<button class="btn main" data-a="re">もう一度挑む</button>'}<button class="btn" data-a="menu">トップへ</button></div>`,'res');
  document.querySelectorAll('[data-v]').forEach(e=>countUp(e,+e.dataset.v,900));if(ok){S.fanfare();S.cheer();confetti(0,2,0,1.2);if(i===1)ach('rep');if(i===4){ach('champ');setTimeout(()=>confetti(0,4,0,1.4),900)}}else S.lose();
  const a=await pick();if(g!==gen)return;S.tap();a==='nx'?contest(i+1):a==='re'?contest(i):title()}
function contestList(){open(`<button class="back" data-a="x">もどる</button><h2>大会</h2><p>ライバル7人と点数で勝負。3戦目からは案内が消える。</p><div style="margin-top:8px">${STAGES.map((s,i)=>`<button class="stg" data-a="s${i}" ${i>sv.stage?'disabled':''}><h3>${s.n}<span>${i<sv.stage?'突破':i===sv.stage?`${s.need}位以内で通過`:'未開放'}</span></h3><p>${s.sub}</p></button>`).join('')}</div>`,'full');pick().then(a=>{S.tap();a==='x'?title():contest(+a[1])})}

// ===== ランチラッシュ =====
async function rush(T=120){reset();bgmStart();noHero();const g=gen;let left=T,score=0,n=0,on=false,over;const q=[];const pool=['hamburger','cheese','cheese','dcheese','teriyaki','fish','hamburger'];let no=100+rnd(200)|0;const mkO=()=>{const id=pool[rnd(pool.length)|0],ks=Object.keys(MODS).filter(k=>MODS[k].ok(recipeWith(id)));const mods=n+q.length>1&&Math.random()<.45&&ks.length?[ks[rnd(ks.length)|0]]:[];return{id,mods,no:++no}};while(q.length<4)q.push(mkO());
  const draw=()=>{$('#q').innerHTML=q.slice(1,3).map(o=>`<div>${RECIPES[o.id].n}${o.mods.map(m=>`<em>${MODS[m].n}</em>`).join('')}</div>`).join('')};
  const end=new Promise(r=>over=r);let first=true;while(left>0){const o=q[0];while(q.length<4)q.push(mkO());setSt(new Assembly({recipe:recipeWith(o.id,o.mods),mods:o.mods,no:o.no,guide:sv.guide,quick:true}));hud.show(true);hud.hook=1;draw();hud.left(left,left/T);if(first){first=false;hud.ticket(st.rec,st.steps,false,o.mods,o.no);await wait(.4);if(g!==gen)return;await hud.count();if(g!==gen)return;tick=dt=>{const b=left;left-=dt;if(left<10&&Math.ceil(b)!==Math.ceil(left))S.count();bgm.hot=left<30?1:0;hud.left(left,left/T);if(left<=0){tick=null;over(null)}}}
    const r=await Promise.race([st.run(),end]);if(g!==gen)return;if(!r)break;n++;score+=pt(r.total);q.shift();S.good();hud.flash(`${n}個目！`,'good')}
  tick=null;bgm.hot=0;clearTweens();stopLoops();S.timer();hud.show(false);$('#q').innerHTML='';const avg=n?Math.round(score/n):0;const H=toHero();H.clear();H.spin=.5;H.camRes(7);for(let k=0;k<Math.min(5,n);k++){const a=k/Math.max(1,Math.min(5,n))*6.28;H.drop(F.ideal(recipeWith(pool[(k*2)%7])),n>1?Math.cos(a)*5:0,n>1?Math.sin(a)*5:0,n>1?.62:1)}
  const pb=score>sv.rush.s;if(pb)sv.rush={n,s:score};sv.plays++;save();if(n>=5)ach('rush5');if(n>=8)ach('rush8');open(`${pb&&n?'<span class="new">自己ベスト更新</span>':''}<h2 class="c" style="font-size:38px">${n}個 できた！</h2><div class="pts" style="margin-top:12px"><span id="tv">0</span><small>点</small></div><p class="cm">1個の平均は ${avg}点</p><div class="btns"><button class="btn main" data-a="re">もう一度</button><button class="btn" data-a="menu">トップへ</button></div>`,'res');
  countUp($('#tv'),score,900,k=>S.tick(k*20)).then(()=>{S.stamp();if(pb&&n){S.fanfare();confetti(0,2,0)}});const a=await pick();if(g!==gen)return;a==='re'?rush():title()}

// ===== 今日のオーダー =====
const day=(d=0)=>{const t=new Date(Date.now()+d*864e5);return`${t.getFullYear()}-${t.getMonth()+1}-${t.getDate()}`};
function daily(){let h=2166136261;for(const c of day())h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const r=()=>{h=Math.imul(h^h>>>15,2246822507)>>>0;h=(h^h>>>13)>>>0;return h/4294967296};r();const id=RECIPE_IDS[r()*6|0],ks=Object.keys(MODS).filter(k=>MODS[k].ok(recipeWith(id)));const mods=ks.length?[ks[r()*ks.length|0]]:[];return{id,mods,boss:860+(r()*70|0)}}
function dailyDone(r){const d=sv.daily;if(d.d!==day()){d.st=d.d===day(-1)?(d.st||0)+1:1;d.d=day();d.s=0}d.s=Math.max(d.s,r.total);save();if(d.st>=3)ach('daily3')}
function dailyOpen(){const o=daily(),rec=recipeWith(o.id,o.mods),d=sv.daily,done=d.d===day();const H=toHero();H.alive=false;clearTweens();H.clear();H.add(F.ideal(rec));H.camRes(8);$('#menu').className='';open(`<h2>今日の1品</h2><p>店長の点に勝とう。</p><h3 style="margin-top:12px;font-size:23px">${rec.n}</h3>${o.mods.map(m=>`<span class="new" style="background:#e5432d;color:#fff;margin:6px 0 0">${MODS[m].n}</span>`).join('')}<p style="margin-top:8px">店長 <b>${pt(o.boss)}点</b>${done?`　あなた <b>${pt(d.s)}点</b>`:''}${d.st&&(done||d.d===day(-1))?`　連続 ${d.st}日`:''}</p><div class="btns"><button class="btn main" data-a="go">はじめる</button><button class="btn" data-a="x">もどる</button></div>`,'res');
  pick().then(a=>{S.tap();if(a==='x')return title();const T=rec.gold*1.25,n=rec.steps.length+2;single('asm',{id:o.id,mods:o.mods},{daily:1,duel:{n:'店長',s:o.boss},rival:{n:'店長',sp:[...Array(n)].map((_,q)=>+(T*(q+1)/n).toFixed(2))}})})}

// ===== そのほかの画面 =====
const thumbs={};function shootThumbs(){if(thumbs.done)return;thumbs.done=1;const H=toHero();H.alive=false;clearTweens();const go=(k,o,d)=>{H.clear();H.add(o);const c=H.photo(360,d);thumbs[k]=c.toDataURL('image/jpeg',.86)};for(const id of RECIPE_IDS)go(id,F.ideal(recipeWith(id)),{t:[0,id==='deck'?4.2:3,0],d:[.14,.3,.95],w:15.5,h:14.5});go('fry',F.idealFries(),{t:[0,5.6,0],d:[.14,.3,.95],w:16,h:16.5});const g=new THREE.Group();for(let i=0;i<4;i++){const p=F.patty();p.position.set((i%2)*.3,i*.83,0);g.add(p)}go('grill',g,{t:[0,2,0],d:[.14,.4,.92],w:14.5,h:13})}
function practice(){shootThumbs();const c=(a,k,n,s,col)=>`<button data-a="${a}" style="--c:${col}"><img alt="" src="${thumbs[k]}"><b>${n}</b><small>${s}</small></button>`;const b=k=>sv.best[k]?`ベスト ${pt(sv.best[k])}点`:'まだ';open(`<button class="back" data-a="x">もどる</button><h2>自由に練習</h2><button class="opt ${sv.guide?'on':''}" data-a="gd"><span>案内（光って教える）<small>切ると、順番も置き方も自分で</small></span><i></i></button><div class="card6">${RECIPE_IDS.map(i=>c('r_'+i,i,RECIPES[i].n,b(i)+(sv.time[i]?` / ${sv.time[i].toFixed(1)}秒`:''),RECIPES[i].col)).join('')}${c('g4','grill','グリル 4枚',b('grill4'),'#5e3320')}${c('g6','grill','グリル 6枚',b('grill6'),'#5e3320')}${c('fry','fry','ポテト M',b('fry'),'#ffb92e')}</div>`,'full');
  pick({gd:e=>{S.tap();sv.guide=!sv.guide;save();e.classList.toggle('on',sv.guide)}}).then(a=>{S.tap();a==='x'?title():a==='fry'?single('fry'):a[0]==='g'?single('grill',{n:+a[1]}):single('asm',{id:a.slice(2)})})}
function facts(){open(`<button class="back" data-a="x">もどる</button><h2>本物のお店の作り方</h2><p>大手バーガーチェーンの公開資料、取材記事、元クルーの回答を調べて、ゲームの手順と数字に使った。国や時期、店で違うことがある。</p>${FACTS.map(f=>`<div class="fact"><h3>${f[0]}</h3><p>${f[1]}</p><a href="${f[3]}" target="_blank" rel="noopener">${f[2]}</a></div>`).join('')}<p style="margin-top:14px;font-size:13px">50秒キッチンと「OWL BURGER」は架空のもので、実在の会社や店とは関係ありません。焼き時間や油切りの秒数は、遊びやすいよう早送りしています。</p>`,'full');pick().then(()=>{S.tap();title()})}
function achs(){const n=Object.keys(ACH).filter(k=>sv.ach[k]).length;open(`<button class="back" data-a="x">もどる</button><h2>称号 ${n}/${Object.keys(ACH).length}</h2><p>つくった回数 ${sv.plays}</p><div class="ach">${Object.entries(ACH).map(([k,a])=>`<div class="${sv.ach[k]?'on':''}"><b>${a[0]}</b>${a[1]}</div>`).join('')}</div>`,'full');pick().then(()=>{S.tap();title()})}
function settings(){const t=(k,n,s)=>`<button class="opt ${sv[k]?'on':''}" data-a="${k}"><span>${n}${s?`<small>${s}</small>`:''}</span><i></i></button>`;open(`<button class="back" data-a="x">もどる</button><h2>設定</h2>${t('snd','効果音')}${t('bgm','音楽')}${t('guide','案内（光って教える）','切ると、順番も置き方も自分で')}<div class="opt"><span>名前<small>挑戦状と順位表に出る</small></span><input id="nm" maxlength="8" value="${esc(sv.name)}" placeholder="あだ名"></div><p style="margin-top:14px;font-size:13px">記録はこの端末のこのブラウザに保存されます。</p>`,'full');$('#nm').oninput=e=>{sv.name=e.target.value.trim().slice(0,8);save()};const f=e=>{const k=e.dataset.a;sv[k]=!sv[k];snd.on=sv.snd;snd.bgm=sv.bgm;apply();save();e.classList.toggle('on',sv[k]);S.tap()};pick({snd:f,bgm:f,guide:f}).then(()=>{S.tap();title()})}
function title(then){reset();const H=toHero();H.alive=false;H.unlabel();H.spin=.35;if(then)return then();
  const n=nowLv(),L=LEVELS[n];
  $('#menu').innerHTML=`<div><h1>50秒<br>キッチン</h1><p>光った具を、パンへ運ぶだけ。</p></div><div><button class="go" data-m="go"><b>あそぶ</b><span>レベル${n+1}　${titleOf(L)}</span></button><div class="two"><button data-m="l">レベルをえらぶ</button><button data-m="o">ほかの遊び</button><button class="s" data-m="s">設定</button></div></div>`;
  $('#menu').className='on';$('#menu').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;S.tap();({go:()=>levelOpen(n),l:levels,o:others,s:settings})[b.dataset.m]()};
  H.camTitle();H.loop(['cheese','deck','teriyaki','fish','dcheese'].map(i=>recipeWith(i)))}
function duelOpen(d){const H=toHero();const n=d.k==='asm'?recipeWith(d.i,d.m).n:d.k==='grill'?`グリル ${d.q}枚`:'ポテト M';H.clear();H.add(d.k==='asm'?F.ideal(recipeWith(d.i,d.m)):d.k==='fry'?F.idealFries():F.patty());H.camRes(8);setCam({t:[0,view.aspect>1.1?3.4:-9,0],d:[.12,.36,.93],w:21,h:view.aspect>1.1?24:44,sx:-.2},true);
  open(`<h2>${esc(d.n)}からの挑戦状</h2><h3 style="margin-top:8px">${n} ${d.m.map(m=>MODS[m].n).join(' ')}</h3><div class="tot" style="margin-top:12px"><div class="s">${pt(d.s)}<small>点</small></div><p><b>${d.t.toFixed(1)}秒</b></p></div><div class="btns"><button class="btn main" data-a="go">受けて立つ</button><button class="btn" data-a="x">トップへ</button></div>`,'res');
  pick().then(a=>{S.tap();history.replaceState(null,'',location.pathname+location.search);if(a==='x')return title();single(d.k,{id:d.i,n:d.q,mods:d.m},{duel:d,rival:{n:d.n,sp:d.p}})})}

async function boot(){resize();try{await Promise.race([Promise.all([document.fonts.load('20px "Dela Gothic One"','50秒'),document.fonts.load('20px "DotGothic16"','注文')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  const d=readDuel();if(d){reset();duelOpen(d)}else{title();hero.camTitle(true)}prev=performance.now();raf=requestAnimationFrame(frame);window.ready=1}
if(location.hash==='#test')window.__k={get st(){return st},get hero(){return hero},single,contest,rush,sv,F,recipeWith,camera};
addEventListener('hashchange',()=>{const d=readDuel();if(d){reset();duelOpen(d)}});
boot();

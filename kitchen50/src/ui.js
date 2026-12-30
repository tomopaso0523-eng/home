import {ING,MODS} from './data.js';
export const $=s=>document.querySelector(s);
export const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e};
const fx=$('#fx'),kvs=$('#kvs'),clock=$('#clock'),tip=$('#tip'),arr=$('#arrow'),meter=$('#meter'),gauge=$('#gauge'),race=$('#race');
const word=v=>v>=97?'完璧':v>=88?'うまい':v>=72?'まずまず':v>=50?'ズレた':'おしい';
export const hud={
  hook:null,
  show(on){document.body.classList.toggle('playing',on);if(!on){this.tip('');this.arrow();this.meter();this.gauge();fx.innerHTML='';race.hidden=true;this.hook=null}},
  ticket(rec,steps,guide,mods,no){this.steps=steps;this.guide=guide;const n=steps.length;
    $('#kno').textContent=no?`No.${no}`:rec.g?'持ち場':'注文';$('#kname').textContent=rec.n;$('#kmod').textContent=(mods||[]).map(m=>MODS[m].n).join('　');$('#kmod').hidden=!(mods&&mods.length);
    $('#kbar').innerHTML=steps.map(s=>`<i style="--c:${s.ing&&guide?ING[s.ing].c:'#ffb92e'}"></i>`).join('');this.step(0)},
  step(i){const b=$('#kbar').children;for(let k=0;k<b.length;k++)b[k].className=k<i?'d':k===i?'n':'';const s=this.steps&&this.steps[i];const nm=!s?'できあがり':s.toast?'バンズを焼く':s.pack?'包む':s.stack?'重ねる':s.n||(ING[s.ing].n+(s.g?` ${s.g}g`:s.on.length>1&&s.on[0]===s.on[1]?` ${s.on.length}枚`:''));
    $('#knext').textContent=!s?nm:(this.guide||s.toast||s.pack||s.n)?nm:'手順は頭の中に'},
  time(t,lim,stop){if(this.hook&&!stop)return;clock.firstElementChild.textContent=t.toFixed(1);clock.classList.toggle('late',!!lim&&t>lim);const b=$('#cbar');b.hidden=!lim;if(lim)b.firstElementChild.style.width=Math.min(100,t/lim*100)+'%'},
  left(t,k){clock.firstElementChild.textContent=t>=10?Math.ceil(t):Math.max(0,t).toFixed(1);clock.classList.toggle('late',t<10);$('#cbar').hidden=false;$('#cbar').firstElementChild.style.width=k*100+'%'},
  tip(t){if(t)tip.textContent=t;tip.classList.toggle('on',!!t)},
  arrow(d){if(this.ad===d)return;this.ad=d;arr.className=d?'on '+d:''},
  pop(x,y,v,note,combo){const e=el('div','pop '+(v>=97?'p':v>=85?'g':v>=60?'m':'b'),`<b>${word(v)}</b><span>${note||v}</span>${combo>1?`<em>${combo}連続</em>`:''}`);const w=innerWidth;e.style.left=Math.max(70,Math.min(w-70,x))+'px';e.style.top=Math.max(150,y)+'px';fx.append(e);setTimeout(()=>e.remove(),1000)},
  flash(t,c){const e=el('div','flash '+(c||''),t);fx.querySelectorAll('.flash').forEach(q=>q.remove());fx.append(e);setTimeout(()=>e.remove(),800)},
  meter(x,y,v,tg,tol,u='g'){if(x===undefined){meter.className='';return}meter.className='on'+(Math.abs(v-tg)<=tol?' ok':v>tg+tol?' over':'');meter.style.left=x+'px';meter.style.top=Math.max(150,y)+'px';meter.innerHTML=`<b>${u==='%'?Math.round(v):tg>50?Math.round(v):v.toFixed(1)}</b>${u}<small>目標 ${tg}${u}</small>`},
  gauge(v,max,a,b,t){if(v===undefined){gauge.className='';return}gauge.className='on'+(v>=a&&v<=b?' ok':'');gauge.innerHTML=`<i style="left:${a/max*100}%;width:${(b-a)/max*100}%"></i><u style="left:${Math.min(100,v/max*100)}%"></u><b>${t}</b>`},
  race(me,riv,name){race.hidden=false;race.innerHTML=`<div><span>あなた</span><i><b style="width:${me*100}%"></b></i></div><div class="r"><span>${name}</span><i><b style="width:${riv*100}%"></b></i></div>`},
  cc:0,
  async count(){const e=$('#count'),c=++this.cc;for(const n of['3','2','1']){if(c!==this.cc)return;e.innerHTML=`<b>${n}</b>`;e.className='on';this.onCount&&this.onCount(0);await new Promise(r=>setTimeout(r,560))}if(c!==this.cc)return;e.innerHTML='<b class="go">オーダー！</b>';this.onCount&&this.onCount(1);setTimeout(()=>e.className='',520)},
};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sheet=$('#sheet');
export function open(html,cls=''){sheet.className='on '+cls;sheet.innerHTML=html;sheet.scrollTop=0;return sheet}
export function close(){sheet.className='';sheet.innerHTML=''}
export function pick(sels){return new Promise(r=>{sheet.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const k=b.dataset.a;if(sels&&sels[k]){sels[k](b);return}sheet.onclick=null;r(k)}})}
let tq=Promise.resolve();export function toast(t){tq=tq.then(async()=>{const e=el('div','toast',t);document.body.append(e);await new Promise(r=>setTimeout(r,1500));e.classList.add('off');setTimeout(()=>e.remove(),350);await new Promise(r=>setTimeout(r,200))})}
export function countUp(e,to,ms=900,tick){return new Promise(r=>{const s=performance.now();let last=-1;const f=()=>{const k=Math.min(1,(performance.now()-s)/ms),v=Math.round(to*(1-Math.pow(1-k,3)));if(v!==last){last=v;e.textContent=v;tick&&tick(k)}k<1&&e.isConnected?requestAnimationFrame(f):(e.textContent=to,r())};f()})}

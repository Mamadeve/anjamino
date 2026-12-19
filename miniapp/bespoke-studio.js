/* Anjamino bespoke-studio: jellykit-style dedicated controls (jk classes) for
   Utilities / Business / Social tools that a generic instant form serves badly.
   fa/en, everything on-device. Export: window.BespokeStudio={ids,render}. */
(function(){
'use strict';
let L='fa',CTX=null,DISPOSE=[];
const fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
const onDispose=fn=>DISPOSE.push(fn);
function every(ms,fn){const id=setInterval(fn,ms);onDispose(()=>clearInterval(id));return id;}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
const dlText=(txt,name,type)=>dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);
async function copy(txt){try{await navigator.clipboard.writeText(txt);}catch(e){}
 if(CTX&&CTX.toast)CTX.toast(fa('کپی شد','Copied'));}
const latin=s=>String(s==null?'':s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g,'').replace('٫','.');
const num=(v,d)=>{const n=parseFloat(latin(v));return isFinite(n)?n:(d||0);};
const fmt=(n,d)=>{if(!isFinite(n))return '—';const x=+n.toFixed(d==null?2:d);
 return x.toLocaleString(L==='fa'?'fa-IR':'en-US',{maximumFractionDigits:d==null?2:d});};
const money=(n,cur)=>fmt(Math.round(n),0)+((cur||fa('تومان',''))?' '+(cur||fa('تومان','')):'');
const pct=n=>isFinite(n)?fmt(n,2)+fa('٪','%'):'—';
const pad2=n=>String(n).padStart(2,'0');
function hms(sec,cs){sec=Math.max(0,sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60);
 let out=(h?pad2(h)+':':'')+pad2(m)+':'+pad2(s);
 if(cs)out+='.'+pad2(Math.floor((sec%1)*100));return out;}
function beep(n){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 const ctx=beep.ctx||(beep.ctx=new C());if(ctx.state==='suspended')ctx.resume();
 for(let i=0;i<(n||3);i++){const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=880;g.gain.setValueAtTime(.18,ctx.currentTime+i*.35);
  g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+i*.35+.3);
  o.connect(g).connect(ctx.destination);o.start(ctx.currentTime+i*.35);o.stop(ctx.currentTime+i*.35+.32);}}
 catch(e){} if(navigator.vibrate)navigator.vibrate([200,100,200]);}

function shell(body,tool,cat,tip,rail,right,center){
 body.innerHTML=`<div class="jk">
  <div class="jk-top"><span class="jk-cat">${esc(cat)}</span><h1>${esc(tool.title||tool.id)}</h1>
   <button class="jk-ico" data-act="fav" title="★">${CTX&&CTX.isFav&&CTX.isFav()?'⭐':'☆'}</button>
   <a class="jk-link" href="#related">↗ ${fa('مرتبط','Related')}</a><span class="jk-spacer"></span>
   <button class="jk-btn ghost" data-act="save">💾 ${fa('ذخیره','Save')}</button>
   <button class="jk-btn primary" data-act="export">⬇ ${fa('خروجی','Export')}</button>
   <span class="jk-local">● ${fa('محلی','Local')}</span></div>
  <div class="jk-tip">💡 ${esc(tip)}<button class="jk-x" data-act="tipx">✕</button></div>
  <div class="jk-main">${rail?`<nav class="jk-rail">${rail}</nav>`:''}
   <section class="jk-center">${center}</section>
   ${right?`<aside class="jk-right">${right}</aside>`:''}</div>
  <div class="jk-status"><span data-status>● ${fa('آماده','Ready')}</span>
   <span class="jk-end">${fa('روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه','Runs in this browser · nothing uploaded')}</span></div></div>`;
 const fav=$(body,'[data-act=fav]');
 if(fav)fav.onclick=()=>{if(CTX&&CTX.toggleFav)CTX.toggleFav();fav.textContent=CTX&&CTX.isFav&&CTX.isFav()?'⭐':'☆';};
 const tx=$(body,'[data-act=tipx]');if(tx)tx.onclick=()=>{const e=$(body,'.jk-tip');if(e)e.remove();};
 return{status:s=>{const e=$(body,'[data-status]');if(e)e.textContent='● '+s;},
  onExport:fn=>{$(body,'[data-act=export]').onclick=fn;},
  onSave:fn=>{$(body,'[data-act=save]').onclick=fn;}};}
const railBtns=(items,active)=>items.map(([id,ico,label])=>
 `<button class="jk-railbtn ${id===active?'on':''}" data-rail="${id}" title="${esc(label)}">${ico}<small>${esc(label)}</small></button>`).join('');
function bindRail(body,fn){$$(body,'[data-rail]').forEach(b=>b.onclick=()=>{
 $$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.rail);});}
const seg=(items,val)=>`<div class="jk-seg">${items.map(([v,l])=>
 `<button data-seg="${v}" class="${String(v)===String(val)?'on':''}">${esc(l)}</button>`).join('')}</div>`;
function bindSeg(root,fn){$$(root,'[data-seg]').forEach(b=>b.onclick=()=>{
 $$(root,'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.seg);});}
const field=(label,inner)=>`<label class="jk-field"><span>${esc(label)}</span>${inner}</label>`;
const numIn=(k,v,step)=>`<input class="jk-input" data-f="${k}" type="number" step="${step||'any'}" value="${v}">`;
const txtIn=(k,v,ph)=>`<input class="jk-input" data-f="${k}" value="${esc(v==null?'':v)}" placeholder="${esc(ph||'')}">`;
function vals(body){const v={};$$(body,'[data-f]').forEach(e=>{
 v[e.dataset.f]=e.type==='checkbox'?e.checked:e.value;});return v;}
function bindInputs(body,fn){$$(body,'[data-f]').forEach(e=>{e.oninput=fn;e.onchange=fn;});}
const cards=list=>`<div class="jk-grid2">${list.map(([l,v,sub])=>
 `<div class="jk-card" style="flex-direction:column;align-items:flex-start;gap:2px">
  <small style="color:var(--ink-3);font-weight:700">${esc(l)}</small>
  <b style="font-size:20px" dir="auto">${esc(v)}</b>${sub?`<span class="jk-hint">${esc(sub)}</span>`:''}</div>`).join('')}</div>`;
function bars(list){const mx=Math.max(...list.map(x=>Math.abs(x[1])),1e-9);
 return list.map(([l,v,disp,col])=>`<div style="margin:8px 0">
  <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px"><span>${esc(l)}</span><b>${esc(disp)}</b></div>
  <div style="height:12px;border-radius:99px;background:var(--surface-2);overflow:hidden">
  <div style="height:100%;width:${Math.min(100,Math.abs(v)/mx*100)}%;background:${col||'#3554f5'};border-radius:99px;transition:width .25s"></div></div></div>`).join('');}
const bigClock=(label)=>`<div style="text-align:center;padding:18px 0">
 <div data-clock style="font-size:clamp(44px,11vw,84px);font-weight:900;letter-spacing:.02em;font-variant-numeric:tabular-nums" dir="ltr">00:00</div>
 <div class="jk-hint" data-clocksub>${esc(label||'')}</div>
 <svg width="150" height="150" viewBox="0 0 120 120" style="margin-top:6px" aria-hidden="true">
  <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" stroke-width="10"/>
  <circle data-ring cx="60" cy="60" r="52" fill="none" stroke="#3554f5" stroke-width="10" stroke-linecap="round"
   stroke-dasharray="326.7" stroke-dashoffset="326.7" transform="rotate(-90 60 60)"/></svg></div>`;
function setRing(body,frac){const r=$(body,'[data-ring]');if(r)r.style.strokeDashoffset=String(326.7*(1-Math.max(0,Math.min(1,frac))));}
const CAT_U=()=>fa('ابزارهای کاربردی','Utilities'),CAT_B=()=>fa('کسب‌وکار','Business'),CAT_S=()=>fa('شبکه‌های اجتماعی','Social');

/* ================= Timers ================= */
function countdownTimer(body,tool){
 const soon=new Date(Date.now()+7*864e5);soon.setMinutes(0,0,0);
 const iso=new Date(soon.getTime()-soon.getTimezoneOffset()*6e4).toISOString().slice(0,16);
 const ui=shell(body,tool,CAT_U(),fa('تاریخ و ساعت هدف رو انتخاب کن؛ شمارش معکوس زنده با روز و ساعت و دقیقه و ثانیه.','Pick the target date and time; a live countdown in days, hours, minutes and seconds.'),
  railBtns([['set','🎯',fa('هدف','Target')],['presets','⚡',fa('سریع','Presets')]],'set'),
  `${field(fa('نام رویداد','Event name'),txtIn('name',fa('رویداد من','My event')))}
   ${field(fa('تاریخ و ساعت هدف','Target date & time'),`<input class="jk-input" data-f="when" type="datetime-local" value="${iso}">`)}
   <h3>${fa('پیش‌تنظیم','Presets')}</h3>
   ${[['1h',fa('۱ ساعت دیگه','In 1 hour'),36e5],['tomorrow',fa('فردا همین موقع','Tomorrow'),864e5],
      ['week',fa('هفته دیگه','Next week'),7*864e5],['newyear',fa('سال نو میلادی','New Year'),0],
      ['nowruz',fa('نوروز','Nowruz'),-1]].map(([k,l])=>`<button class="jk-btn block" data-preset="${k}">${l}</button>`).join('')}
   <button class="jk-btn block" data-copy>${fa('کپی متن شمارش','Copy countdown text')}</button>`,
  `${bigClock('')}<div data-cards></div>`);
 let done=false;
 function target(){const v=vals(body);const t=new Date(v.when).getTime();return isNaN(t)?Date.now():t;}
 function tick(){const v=vals(body),left=target()-Date.now();
  const el=$(body,'[data-clock]');if(!el)return;
  if(left<=0){el.textContent='🎉 00:00:00';$(body,'[data-clocksub]').textContent=fa('وقتش رسید!','Time is up!');
   if(!done){done=true;beep(4);}setRing(body,1);}
  else{done=false;const s=Math.floor(left/1e3),d=Math.floor(s/86400);
   el.textContent=(d?d+'d ':'')+hms(s%86400);
   $(body,'[data-clocksub]').textContent=(v.name||'')+' · '+new Date(target()).toLocaleString(L==='fa'?'fa-IR':'en-US');
   setRing(body,1-Math.min(1,left/(30*864e5)));
   $(body,'[data-cards]').innerHTML=cards([
    [fa('روز','Days'),fmt(d,0)],[fa('ساعت','Hours'),fmt(Math.floor(s/3600),0)],
    [fa('دقیقه','Minutes'),fmt(Math.floor(s/60),0)],[fa('ثانیه','Seconds'),fmt(s,0)]]);}
  ui.status(fa('هدف: ','Target: ')+new Date(target()).toLocaleString(L==='fa'?'fa-IR':'en-US'));}
 bindInputs(body,tick);tick();every(250,tick);
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{const k=b.dataset.preset;let t;
  if(k==='1h')t=Date.now()+36e5;else if(k==='tomorrow')t=Date.now()+864e5;
  else if(k==='week')t=Date.now()+7*864e5;
  else if(k==='newyear'){const n=new Date();t=new Date(n.getFullYear()+1,0,1).getTime();}
  else{const n=new Date();t=new Date(n.getFullYear(),2,20,12).getTime();if(t<Date.now())t=new Date(n.getFullYear()+1,2,20,12).getTime();}
  const d=new Date(t);$(body,'[data-f=when]').value=new Date(t-d.getTimezoneOffset()*6e4).toISOString().slice(0,16);tick();});
 $(body,'[data-copy]').onclick=()=>copy(`${vals(body).name}: ${$(body,'[data-clock]').textContent}`);
 ui.onExport(()=>copy(`${vals(body).name} — ${new Date(target()).toISOString()}`));
 ui.onSave(()=>{localStorage.setItem('anjamino:countdown',JSON.stringify(vals(body)));ui.status(fa('ذخیره شد ✓','Saved ✓'));});
 const saved=JSON.parse(localStorage.getItem('anjamino:countdown')||'null');
 if(saved){if(saved.name)$(body,'[data-f=name]').value=saved.name;
  if(saved.when)$(body,'[data-f=when]').value=saved.when;tick();}
}
function timerTool(body,tool){
 let total=300,left=300,running=false,paused=false,done=false,endAt=0,iv=null;
 const ui=shell(body,tool,CAT_U(),fa('مدت رو تنظیم کن و شروع رو بزن؛ آخرش صدا می‌ده.','Set a duration and press start; it beeps at zero.'),
  railBtns([['timer','⏳',fa('تایمر','Timer')],['presets','⚡',fa('سریع','Presets')]],'timer'),
  `<h3>${fa('پیش‌تنظیم','Presets')}</h3><div class="jk-grid2">
   ${[60,180,300,600,900,1500,1800,3600].map(s=>`<button class="jk-btn" data-preset="${s}">${s<3600?(s/60)+'m':'1h'}</button>`).join('')}</div>
   <label class="jk-check"><input type="checkbox" data-f="sound" checked> ${fa('صدا در پایان','Beep at end')}</label>
   <label class="jk-check"><input type="checkbox" data-f="repeat"> ${fa('تکرار خودکار','Repeat')}</label>`,
  `${bigClock('')}
   <div class="jk-toolbar" style="justify-content:center">
    ${field(fa('ساعت','Hours'),numIn('h',0))}${field(fa('دقیقه','Minutes'),numIn('m',5))}${field(fa('ثانیه','Seconds'),numIn('s',0))}</div>
   <div class="jk-toolbar" style="justify-content:center">
    <button class="jk-btn primary" data-start>▶ ${fa('شروع','Start')}</button>
    <button class="jk-btn" data-pause>⏸ ${fa('مکث','Pause')}</button>
    <button class="jk-btn ghost" data-reset>↺ ${fa('از اول','Reset')}</button>
    <button class="jk-btn" data-plus>${fa('+۱ دقیقه','+1 min')}</button></div>`);
 const inputTotal=()=>{const v=vals(body);
  return Math.max(0,num(v.h)*3600+num(v.m)*60+num(v.s));};
 function draw(){const el=$(body,'[data-clock]');if(!el)return;
  el.textContent=hms(Math.ceil(left));setRing(body,total?left/total:0);
  $(body,'[data-clocksub]').textContent=running?fa('در حال شمارش…','Counting…')
   :paused?fa('مکث کرده','Paused'):done?fa('تموم شد!','Done!'):fa('آماده','Ready');
  const startBtn=$(body,'[data-start]');
  startBtn.textContent='▶ '+(paused?fa('ادامه','Resume'):fa('شروع','Start'));
  startBtn.disabled=running||(!paused&&left<=0&&inputTotal()<=0);
  $(body,'[data-pause]').disabled=!running;
  $(body,'[data-reset]').disabled=!running&&!paused&&!done&&left===inputTotal();
  ['h','m','s'].forEach(k=>{$(body,'[data-f='+k+']').disabled=running||paused;});}
 function setFromInputs(){total=left=inputTotal();draw();}
 function halt(){running=false;if(iv)clearInterval(iv);iv=null;}
 function start(){if(running)return;
  if(done||left<=0){done=false;setFromInputs();}
  if(left<=0){draw();return;}
  running=true;paused=false;endAt=Date.now()+left*1e3;if(iv)clearInterval(iv);
  iv=setInterval(()=>{left=Math.max(0,(endAt-Date.now())/1e3);
   if(left>0){draw();return;}
   halt();done=true;draw();
   if(vals(body).sound)beep(4);
   ui.status('⏰ '+fa('تموم شد!','Done!'));
   if(vals(body).repeat){done=false;left=total;start();}},100);draw();}
 function pause(){if(!running)return;
  left=Math.max(0,(endAt-Date.now())/1e3);halt();paused=true;draw();
  ui.status(fa('مکث · ','Paused · ')+hms(Math.ceil(left)));}
 onDispose(()=>iv&&clearInterval(iv));
 /* Only duration fields re-arm the timer, and only while idle/done:
    toggling sound/repeat must never wipe a paused countdown. */
 bindInputs(body,e=>{const k=e.target&&e.target.dataset.f;
  if(k==='sound'||k==='repeat'||running||paused)return;
  done=false;setFromInputs();});
 $(body,'[data-start]').onclick=start;
 $(body,'[data-pause]').onclick=pause;
 $(body,'[data-reset]').onclick=()=>{halt();paused=false;done=false;setFromInputs();};
 $(body,'[data-plus]').onclick=()=>{left+=60;total=Math.max(total,left);
  if(running)endAt+=6e4;else if(done){done=false;paused=true;}
  draw();ui.status(hms(Math.ceil(left)));};
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{halt();paused=false;done=false;total=left=+b.dataset.preset;
  $(body,'[data-f=h]').value=Math.floor(total/3600);
  $(body,'[data-f=m]').value=Math.floor(total%3600/60);
  $(body,'[data-f=s]').value=total%60;draw();});
 draw();ui.onExport(start);ui.onSave(()=>ui.status(hms(left)));
}
function stopwatchTool(body,tool){
 let startAt=0,acc=0,running=false,laps=[],iv=null;
 const ui=shell(body,tool,CAT_U(),fa('شروع، دور و مکث؛ زمان هر دور و اختلافش ثبت می‌شه.','Start, lap and pause; each lap and its split are recorded.'),
  railBtns([['sw','⏱',fa('کرنومتر','Stopwatch')],['laps','🏁',fa('دورها','Laps')]],'sw'),
  `<button class="jk-btn block" data-copy>${fa('کپی دورها','Copy laps')}</button>
   <button class="jk-btn block" data-csv>CSV</button><div data-stats></div>`,
  `${bigClock('')}
   <div class="jk-toolbar" style="justify-content:center">
    <button class="jk-btn primary" data-start>▶ ${fa('شروع','Start')}</button>
    <button class="jk-btn" data-lap>🏁 ${fa('دور','Lap')}</button>
    <button class="jk-btn ghost" data-reset>↺ ${fa('از اول','Reset')}</button></div>
   <div data-laps></div>`);
 const now=()=>acc+(running?(Date.now()-startAt)/1e3:0);
 function draw(){const el=$(body,'[data-clock]');if(!el)return;
  const t=now();
  el.textContent=hms(t,true);setRing(body,(t%60)/60);
  $(body,'[data-clocksub]').textContent=running?fa('در حال شمارش…','Counting…')
   :t>0?fa('مکث کرده','Paused'):fa('آماده','Ready');
  $(body,'[data-start]').textContent=running?'⏸ '+fa('مکث','Pause')
   :'▶ '+(t>0?fa('ادامه','Resume'):fa('شروع','Start'));
  $(body,'[data-lap]').disabled=!running;
  $(body,'[data-reset]').disabled=!running&&t===0&&!laps.length;
  $(body,'[data-copy]').disabled=!laps.length;
  $(body,'[data-csv]').disabled=!laps.length;}
 function drawLaps(){const splits=laps.map((t,i)=>t-(laps[i-1]||0));
  const best=splits.length?Math.min(...splits):0,worst=splits.length?Math.max(...splits):0;
  $(body,'[data-laps]').innerHTML=laps.length?`<div class="jk-tablewrap"><table class="jk-table">
   <thead><tr><th>#</th><th>${fa('دور','Lap')}</th><th>${fa('مجموع','Total')}</th><th></th></tr></thead><tbody>
   ${laps.map((t,i)=>`<tr><td>${i+1}</td><td dir="ltr">${hms(splits[i],true)}</td><td dir="ltr">${hms(t,true)}</td>
    <td>${laps.length>1&&splits[i]===best?'🟢':worst>best&&splits[i]===worst?'🔴':''}</td></tr>`).reverse().join('')}
   </tbody></table></div>`:'';
  $(body,'[data-stats]').innerHTML=laps.length?cards([
   [fa('دورها','Laps'),fmt(laps.length,0)],
   [fa('بهترین دور','Best lap'),hms(best,true)],
   [fa('میانگین دور','Avg lap'),hms(splits.reduce((a,b)=>a+b,0)/splits.length,true)]]):'';}
 $(body,'[data-start]').onclick=()=>{if(running){acc=now();running=false;clearInterval(iv);iv=null;}
  else{running=true;startAt=Date.now();iv=setInterval(draw,31);}draw();};
 onDispose(()=>iv&&clearInterval(iv));
 bindRail(body,m=>{if(m==='laps'){const el=$(body,'[data-laps]');
  if(el&&el.firstChild)el.scrollIntoView&&el.scrollIntoView({behavior:'smooth',block:'nearest'});
  else ui.status(fa('هنوز دوری ثبت نشده','No laps yet'));}});
 $(body,'[data-lap]').onclick=()=>{if(!running)return;laps.push(now());drawLaps();draw();
  ui.status(fa('دور ','Lap ')+laps.length+' · '+hms(laps[laps.length-1]-(laps[laps.length-2]||0),true));};
 $(body,'[data-reset]').onclick=()=>{running=false;acc=0;startAt=0;laps=[];
  if(iv)clearInterval(iv);iv=null;drawLaps();draw();
  ui.status(fa('از اول · آماده','Reset · Ready'));};

 const lapText=()=>laps.map((t,i)=>`${i+1}\t${hms(t-(laps[i-1]||0),true)}\t${hms(t,true)}`).join('\n');
 $(body,'[data-copy]').onclick=()=>copy(lapText());
 $(body,'[data-csv]').onclick=()=>dlText('lap,split,total\n'+lapText().replace(/\t/g,','),'anjamino-laps.csv','text/csv');
 draw();ui.onExport(()=>copy(lapText()));ui.onSave(()=>copy(hms(now(),true)));
}
function pomodoroTool(body,tool){
 let phase='work',left=25*60,total=25*60,running=false,paused=false,
  endAt=0,iv=null,done=0,cycle=0,focusSec=0;
 const ui=shell(body,tool,CAT_U(),fa('۲۵ دقیقه تمرکز، ۵ دقیقه استراحت؛ بعد از هر ۴ دور استراحت بلند.','25 minutes focus, 5 minutes break; a long break after every 4 rounds.'),
  railBtns([['focus','🍅',fa('تمرکز','Focus')],['settings','⚙',fa('تنظیم','Settings')]],'focus'),
  `<div data-pomo-settings>
   ${field(fa('تمرکز (دقیقه)','Focus (min)'),numIn('work',25,1))}
   ${field(fa('استراحت کوتاه (دقیقه)','Short break (min)'),numIn('brk',5,1))}
   ${field(fa('استراحت بلند (دقیقه)','Long break (min)'),numIn('long',15,1))}
   ${field(fa('دور تا استراحت بلند','Rounds to long break'),numIn('rounds',4,1))}
   <label class="jk-check" style="min-height:40px"><input type="checkbox" data-f="auto" checked style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('شروع خودکار مرحله بعد','Auto-start next phase')}</label>
   <h3>${fa('پیش‌تنظیم','Presets')}</h3>
   <div class="jk-grid2">
    ${[[25,5,15,4],[50,10,20,4],[15,3,10,4]].map(([w,b,l,r])=>
     `<button class="jk-btn" data-pomo-preset="${w},${b},${l},${r}">${fa(
      [w,b].map(x=>String(x).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])).join('/'),
      w+'/'+b)} ${fa('دقیقه','min')}</button>`).join('')}
   </div>
   <p class="jk-hint">${fa('وقتی متوقفه، تغییر تنظیمات مرحله فعلی رو به‌روز می‌کنه؛ وسط شمارش یا مکث، از مرحله بعد اعمال می‌شه.',
    'While stopped, changes update the current phase; while counting or paused, they apply from the next phase.')}</p>
   <div data-stats></div></div>`,
  `<div data-pomo-focus style="position:relative;width:min(248px,72vw);aspect-ratio:1;margin:10px auto 4px">
    <svg viewBox="0 0 120 120" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
     <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" stroke-width="9"/>
     <circle data-ring cx="60" cy="60" r="52" fill="none" stroke="#3554f5" stroke-width="9"
      stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="0"
      transform="rotate(-90 60 60)"/></svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;
     justify-content:center;text-align:center;padding:30px">
     <div data-clock dir="ltr" style="font-size:clamp(38px,11vw,58px);font-weight:900;
      letter-spacing:.02em;font-variant-numeric:tabular-nums;line-height:1.1">25:00</div>
     <div class="jk-hint" data-clocksub></div>
    </div></div>
   <div dir="ltr" style="text-align:center;font-size:22px" data-dots></div>
   <div class="jk-toolbar" style="justify-content:center;margin-top:10px">
    <button class="jk-btn primary" data-start>▶ ${fa('شروع','Start')}</button>
    <button class="jk-btn" data-skip>⏭ ${fa('مرحله بعد','Skip')}</button>
    <button class="jk-btn ghost" data-reset>↺ ${fa('از اول','Reset')}</button></div>
   ${field(fa('الان روی چی تمرکز داری؟','What are you focusing on?'),txtIn('task','',fa('مثلاً: درس شبکه','e.g. Network+')))}`);
 const cfg=()=>{const v=vals(body);return{work:Math.max(1,num(v.work,25))*60,
  brk:Math.max(1,num(v.brk,5))*60,long:Math.max(1,num(v.long,15))*60,
  rounds:Math.max(1,Math.round(num(v.rounds,4))),auto:v.auto};};
 const phaseDur=()=>{const c=cfg();
  return phase==='work'?c.work:phase==='long'?c.long:c.brk;};
 function draw(){const el=$(body,'[data-clock]');if(!el)return;
  el.textContent=hms(Math.ceil(left));setRing(body,total?left/total:0);
  const ring=$(body,'[data-ring]');
  if(ring)ring.style.stroke=phase==='work'?'#3554f5':phase==='long'?'#e39a2d':'#12804a';
  $(body,'[data-clocksub]').textContent=(phase==='work'?'🍅 '+fa('تمرکز','Focus'):
   phase==='long'?'🌴 '+fa('استراحت بلند','Long break'):'☕ '+fa('استراحت','Break'))
   +(vals(body).task?' · '+vals(body).task:'');
  const r=cfg().rounds;
  $(body,'[data-dots]').textContent='●'.repeat(cycle%r)+'○'.repeat(r-cycle%r);
  $(body,'[data-stats]').innerHTML=cards([
   [fa('پومودوروهای کامل','Completed'),fmt(done,0)],
   [fa('زمان تمرکز','Focus time'),fmt(focusSec/60,0)+' '+fa('دقیقه','min')]]);
  $(body,'[data-start]').textContent=running?'⏸ '+fa('مکث','Pause')
   :'▶ '+(paused?fa('ادامه','Resume'):fa('شروع','Start'));}
 function next(counted){const c=cfg();
  if(phase==='work'){cycle++;
   if(counted){done++;focusSec+=total;}
   phase=cycle%c.rounds===0?'long':'brk';}
  else phase='work';
  paused=false;total=left=phaseDur();draw();}
 function stop(){running=false;if(iv)clearInterval(iv);iv=null;}
 function start(){running=true;paused=false;endAt=Date.now()+left*1e3;if(iv)clearInterval(iv);
  iv=setInterval(()=>{left=Math.max(0,(endAt-Date.now())/1e3);draw();
   if(left<=0){beep(3);next(true);if(cfg().auto){endAt=Date.now()+left*1e3;}
    else{stop();draw();}}},200);draw();}
 onDispose(()=>iv&&clearInterval(iv));
 bindRail(body,m=>{const el=$(body,m==='settings'?'[data-pomo-settings]':'[data-pomo-focus]');
  if(el)el.scrollIntoView&&el.scrollIntoView({behavior:'smooth',block:'nearest'});});
 $(body,'[data-start]').onclick=()=>{if(running){
   left=Math.max(0,(endAt-Date.now())/1e3);stop();paused=true;draw();
   ui.status(fa('مکث · ','Paused · ')+hms(Math.ceil(left)));}
  else start();};
 $(body,'[data-skip]').onclick=()=>{const wasRunning=running;stop();
  next(false);if(wasRunning)start();};
 $(body,'[data-reset]').onclick=()=>{stop();paused=false;phase='work';
  done=0;cycle=0;focusSec=0;total=left=cfg().work;draw();};
 $$(body,'[data-pomo-preset]').forEach(b=>b.onclick=()=>{
  const[w,br,l,r]=b.dataset.pomoPreset.split(',');
  $(body,'[data-f=work]').value=w;$(body,'[data-f=brk]').value=br;
  $(body,'[data-f=long]').value=l;$(body,'[data-f=rounds]').value=r;
  if(!running&&!paused)total=left=phaseDur();draw();});
 /* Settings edits: idle (not counting, not paused mid-phase) re-arms the
    CURRENT phase from the new values — any phase, any completed count.
    Counting/paused edits apply from the next phase and never wipe the
    remaining time. Task/auto edits never touch the clock. */
 bindInputs(body,e=>{const k=e.target&&e.target.dataset.f;
  if(k!=='task'&&k!=='auto'&&!running&&!paused)total=left=phaseDur();
  draw();});
 draw();ui.onExport(()=>copy(`🍅 ${done} · ${vals(body).task||''}`));
 ui.onSave(()=>ui.status('🍅 '+fmt(done,0)));
}
/* ================= World clock ================= */
const ZONES=[['Asia/Tehran','تهران','Tehran'],['Asia/Dubai','دبی','Dubai'],
 ['Asia/Istanbul','استانبول','Istanbul'],['Europe/London','لندن','London'],
 ['Europe/Berlin','برلین','Berlin'],['Europe/Paris','پاریس','Paris'],
 ['America/New_York','نیویورک','New York'],['America/Chicago','شیکاگو','Chicago'],
 ['America/Los_Angeles','لس‌آنجلس','Los Angeles'],['America/Toronto','تورنتو','Toronto'],
 ['Asia/Tokyo','توکیو','Tokyo'],['Asia/Shanghai','شانگهای','Shanghai'],
 ['Asia/Kolkata','دهلی','Delhi'],['Australia/Sydney','سیدنی','Sydney'],
 ['Pacific/Auckland','اوکلند','Auckland'],['UTC','UTC','UTC']];
function worldClock(body,tool){
 let zones=JSON.parse(localStorage.getItem('anjamino:zones')||'null')||
  ['Asia/Tehran','Europe/London','America/New_York','Asia/Tokyo'];
 let planH=new Date().getHours();
 const ui=shell(body,tool,CAT_U(),fa('ساعت شهرها رو کنار هم ببین و برای جلسه ساعت مناسب پیدا کن.','See city times side by side and find a meeting hour that works everywhere.'),
  railBtns([['now','🌍',fa('الان','Now')],['plan','🗓',fa('برنامه جلسه','Meeting planner')]],'now'),
  `${field(fa('افزودن شهر','Add city'),`<select class="jk-input" data-add>
    ${ZONES.map(([z,f,e])=>`<option value="${z}">${L==='fa'?f:e}</option>`).join('')}</select>`)}
   <button class="jk-btn block" data-addbtn>+ ${fa('افزودن','Add')}</button>
   <label class="jk-check"><input type="checkbox" data-f="sec"> ${fa('نمایش ثانیه','Show seconds')}</label>
   <label class="jk-check"><input type="checkbox" data-f="h24" checked> ${fa('۲۴ ساعته','24-hour')}</label>`,
  `<div data-list></div>
   <h3>${fa('برنامه‌ریز جلسه','Meeting planner')}</h3>
   <label class="jk-field"><span>${fa('ساعت شهر اول','Hour in first city')} <b data-planh>${planH}:00</b></span>
   <input type="range" min="0" max="23" value="${planH}" data-plan></label>
   <div data-planout></div>`);
 const name=z=>{const f=ZONES.find(x=>x[0]===z);return f?(L==='fa'?f[1]:f[2]):z;};
 function offsetH(z,date){const s=new Date(date.toLocaleString('en-US',{timeZone:z}));
  return (s-date)/36e5;}
 function draw(){const now=new Date(),v=vals(body);
  const list=$(body,'[data-list]');if(!list)return;
  list.innerHTML=zones.map((z,i)=>{
   const time=now.toLocaleTimeString(L==='fa'?'fa-IR':'en-GB',{timeZone:z,hour12:!v.h24,
    hour:'2-digit',minute:'2-digit',second:v.sec?'2-digit':undefined});
   const date=now.toLocaleDateString(L==='fa'?'fa-IR':'en-GB',{timeZone:z,weekday:'short',day:'numeric',month:'short'});
   const off=offsetH(z,now),diff=off-offsetH(zones[0],now);
   const hour=+now.toLocaleString('en-GB',{timeZone:z,hour:'2-digit',hour12:false})%24;
   const icon=hour>=6&&hour<18?'☀️':'🌙';
   return `<div class="jk-card" style="justify-content:space-between">
    <div><b>${icon} ${esc(name(z))}</b><div class="jk-hint">${esc(date)} · UTC${off>=0?'+':''}${fmt(off,off%1?2:0)}
     ${i?` · ${diff>=0?'+':''}${fmt(diff,diff%1?2:0)}h`:''}</div></div>
    <div style="display:flex;gap:8px;align-items:center">
     <b style="font-size:24px;font-variant-numeric:tabular-nums" dir="ltr">${esc(time)}</b>
     ${zones.length>1?`<button class="jk-btn ghost" data-del="${i}">✕</button>`:''}</div></div>`;}).join('');
  $$(list,'[data-del]').forEach(b=>b.onclick=()=>{zones.splice(+b.dataset.del,1);save();draw();});
  const base=new Date(now);base.setHours(planH,0,0,0);
  const shift=(planH-now.getHours()+24)%24;
  const at=new Date(now.getTime()+shift*36e5);
  $(body,'[data-planout]').innerHTML=zones.map(z=>{
   const h=+at.toLocaleString('en-GB',{timeZone:z,hour:'2-digit',hour12:false})%24;
   const ok=h>=8&&h<20,meh=h>=6&&h<23;
   return `<div class="jk-card" style="justify-content:space-between"><span>${ok?'🟢':meh?'🟡':'🔴'} ${esc(name(z))}</span>
    <b dir="ltr">${esc(at.toLocaleTimeString('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit'}))}</b></div>`;}).join('');
  ui.status(now.toLocaleTimeString(L==='fa'?'fa-IR':'en-GB'));}
 function save(){localStorage.setItem('anjamino:zones',JSON.stringify(zones));}
 $(body,'[data-addbtn]').onclick=()=>{const z=$(body,'[data-add]').value;
  if(!zones.includes(z))zones.push(z);save();draw();};
 bindInputs(body,draw);
 $(body,'[data-plan]').oninput=e=>{planH=+e.target.value;
  $(body,'[data-planh]').textContent=planH+':00';draw();};
 draw();every(1000,draw);
 ui.onExport(()=>copy(zones.map(z=>name(z)+': '+new Date().toLocaleTimeString('en-GB',{timeZone:z})).join('\n')));
 ui.onSave(()=>{save();ui.status(fa('ذخیره شد ✓','Saved ✓'));});
}

/* ================= QR scanner ================= */
function qrScanner(body,tool){
 let stream=null,detector=null,scanning=false,history=[];
 const ui=shell(body,tool,CAT_U(),fa('دوربین رو بگیر سمت کد، یا عکسش رو انتخاب کن؛ نتیجه همین‌جا خونده می‌شه.','Point the camera at a code, or pick its image; it is decoded right here.'),
  railBtns([['camera','📷',fa('دوربین','Camera')],['image','🖼',fa('عکس','Image')],['history','🕘',fa('تاریخچه','History')]],'camera'),
  `<button class="jk-btn block primary" data-cam>📷 ${fa('روشن‌کردن دوربین','Start camera')}</button>
   <button class="jk-btn block" data-stopcam>${fa('خاموش‌کردن','Stop')}</button>
   <button class="jk-btn block" data-pick>${fa('انتخاب عکس کد','Choose code image')}</button>
   <input type="file" hidden accept="image/*" data-file>
   <p class="jk-hint">${fa('یا عکس رو با Ctrl+V بچسبون.','Or paste an image with Ctrl+V.')}</p>
   <div data-support></div>`,
  `<div style="position:relative;border-radius:var(--r-lg);overflow:hidden;background:#111;min-height:240px">
    <video data-video playsinline muted style="width:100%;display:block"></video>
    <div style="position:absolute;inset:18%;border:3px solid #f6dc84;border-radius:16px;pointer-events:none"></div></div>
   <div data-result style="margin-top:12px"></div><div data-history></div>`);
 const video=$(body,'[data-video]');
 function showResult(text,format){history.unshift({text,format,at:new Date()});
  const isUrl=/^https?:\/\//i.test(text);
  $(body,'[data-result]').innerHTML=`<div class="jk-card" style="flex-direction:column;align-items:flex-start">
   <small class="jk-hint">${esc(format||'QR')} · ${new Date().toLocaleTimeString(L==='fa'?'fa-IR':'en-GB')}</small>
   <b dir="auto" style="word-break:break-all">${esc(text)}</b>
   <div class="jk-toolbar"><button class="jk-btn" data-copyres>${fa('کپی','Copy')}</button>
   ${isUrl?`<a class="jk-btn primary" href="${esc(text)}" target="_blank" rel="noopener">${fa('بازکردن لینک','Open link')} ↗</a>`:''}</div></div>`;
  $(body,'[data-copyres]').onclick=()=>copy(text);
  drawHistory();ui.status('✓ '+fa('خونده شد','Decoded'));beep(1);}
 function drawHistory(){$(body,'[data-history]').innerHTML=history.length?
  `<h3>${fa('تاریخچه','History')}</h3>`+history.map(h=>
   `<div class="jk-card" style="justify-content:space-between"><span dir="auto" style="word-break:break-all">${esc(h.text)}</span>
    <small class="jk-hint">${esc(h.format||'')}</small></div>`).join(''):'';}
 async function getDetector(){if(detector)return detector;
  if(!('BarcodeDetector' in window))return null;
  let formats=['qr_code'];try{const all=await BarcodeDetector.getSupportedFormats();
   formats=all.length?all:formats;}catch(e){}
  detector=new BarcodeDetector({formats});return detector;}
 async function scanSource(src){const d=await getDetector();
  if(!d){ui.status('✕ '+fa('این مرورگر اسکن داخلی نداره؛ با مرورگر دیگه امتحان کن','This browser has no built-in scanner; try another browser'));
   $(body,'[data-support]').innerHTML=`<p class="jk-err">${fa('BarcodeDetector پشتیبانی نمی‌شه.','BarcodeDetector is not supported here.')}</p>`;return null;}
  const codes=await d.detect(src);
  return codes&&codes[0]?codes[0]:null;}
 function stopCam(){scanning=false;
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  if(video)video.srcObject=null;}
 onDispose(stopCam);
 $(body,'[data-cam]').onclick=async()=>{try{
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
   video.srcObject=stream;await video.play();scanning=true;
   ui.status(fa('در حال اسکن…','Scanning…'));
   const loop=async()=>{if(!scanning)return;
    try{const code=video.readyState>=2?await scanSource(video):null;
     if(code){showResult(code.rawValue,code.format);stopCam();return;}}catch(e){}
    setTimeout(loop,250);};
   loop();
  }catch(e){ui.status('✕ '+fa('دسترسی دوربین داده نشد','Camera permission denied'));}};
 $(body,'[data-stopcam]').onclick=()=>{stopCam();ui.status(fa('دوربین خاموش شد','Camera stopped'));};
 const fileIn=$(body,'[data-file]');
 $(body,'[data-pick]').onclick=()=>fileIn.click();
 async function scanFile(f){if(!f)return;
  try{const bmp=await createImageBitmap(f);const code=await scanSource(bmp);
   if(code)showResult(code.rawValue,code.format);
   else ui.status('✕ '+fa('کدی توی عکس پیدا نشد','No code found in that image'));}
  catch(e){ui.status('✕ '+e.message);}}
 fileIn.onchange=()=>scanFile(fileIn.files[0]);
 const paste=e=>{const f=[...(e.clipboardData||{}).files||[]][0];if(f)scanFile(f);};
 document.addEventListener('paste',paste);onDispose(()=>document.removeEventListener('paste',paste));
 getDetector().then(d=>{$(body,'[data-support]').innerHTML=d?
  `<p class="jk-hint">✓ ${fa('اسکنر داخلی مرورگر آماده‌ست','Built-in browser scanner ready')}</p>`:
  `<p class="jk-err">${fa('این مرورگر BarcodeDetector نداره؛ کروم/اج جدید لازم است.','No BarcodeDetector in this browser; a recent Chrome/Edge is needed.')}</p>`;});
 ui.onExport(()=>copy(history.map(h=>h.text).join('\n')));
 ui.onSave(()=>copy(history[0]?history[0].text:''));
}

/* ================= Barcodes (Code128 / EAN-13 / UPC-A) ================= */
const C128='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const EAN_L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EAN_G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const EAN_R=EAN_L.map(s=>s.replace(/[01]/g,c=>c==='1'?'0':'1'));
const EAN_PARITY=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function eanCheck(digits){let sum=0;const d=digits.split('').map(Number);
 d.forEach((x,i)=>{sum+=x*((digits.length-i)%2===1?3:1);});
 return String((10-sum%10)%10);}
function encodeBarcode(format,value){
 if(format==='ean13'){let d=String(value).replace(/\D/g,'');
  if(d.length===12)d+=eanCheck(d);
  if(d.length!==13)return{error:fa('EAN-13 باید ۱۲ یا ۱۳ رقم باشد','EAN-13 needs 12 or 13 digits')};
  if(eanCheck(d.slice(0,12))!==d[12])return{error:fa('رقم کنترلی درست نیست؛ باید ','Wrong check digit; it should be ')+eanCheck(d.slice(0,12))};
  const par=EAN_PARITY[+d[0]];let bits='101';
  for(let i=1;i<=6;i++)bits+=(par[i-1]==='L'?EAN_L:EAN_G)[+d[i]];
  bits+='01010';for(let i=7;i<=12;i++)bits+=EAN_R[+d[i]];bits+='101';
  return{bits,text:d};}
 if(format==='upca'){let d=String(value).replace(/\D/g,'');
  if(d.length===11)d+=eanCheck(d);
  if(d.length!==12)return{error:fa('UPC-A باید ۱۱ یا ۱۲ رقم باشد','UPC-A needs 11 or 12 digits')};
  if(eanCheck(d.slice(0,11))!==d[11])return{error:fa('رقم کنترلی درست نیست؛ باید ','Wrong check digit; it should be ')+eanCheck(d.slice(0,11))};
  let bits='101';for(let i=0;i<6;i++)bits+=EAN_L[+d[i]];
  bits+='01010';for(let i=6;i<12;i++)bits+=EAN_R[+d[i]];bits+='101';
  return{bits,text:d};}
 const s=String(value||'');if(!s)return{error:fa('متن بارکد رو بنویس','Type the barcode text')};
 const codes=[104];let sum=104;
 for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);
  if(c<32||c>126)return{error:fa('Code 128 فقط حروف و اعداد انگلیسی رو قبول می‌کنه','Code 128 accepts ASCII text only')};
  codes.push(c-32);sum+=(c-32)*(i+1);}
 codes.push(sum%103,106);
 let bits='';codes.forEach(code=>{const w=C128[code];let bar=true;
  for(const ch of w){bits+=(bar?'1':'0').repeat(+ch);bar=!bar;}});
 return{bits,text:s};}
function barcodeTool(body,tool,forced){
 let format=forced||'code128';
 const ui=shell(body,tool,CAT_U(),fa('مقدار رو بنویس؛ میله‌ها زنده کشیده می‌شن و رقم کنترلی خودکار حساب می‌شه.','Type a value; bars draw live and the check digit is computed for you.'),
  forced?railBtns([[format,'▦',format.toUpperCase()]],format)
   :railBtns([['code128','▦','Code 128'],['ean13','▦','EAN-13'],['upca','▦','UPC-A']],'code128'),
  `${field(fa('رنگ میله‌ها','Bar color'),'<input type="color" data-f="fg" value="#111111">')}
   ${field(fa('پس‌زمینه','Background'),'<input type="color" data-f="bg" value="#ffffff">')}
   ${field(fa('ارتفاع (پیکسل)','Height (px)'),numIn('h',160))}
   ${field(fa('پهنای هر واحد','Module width'),numIn('mw',3))}
   <label class="jk-check" style="min-height:40px"><input type="checkbox" data-f="showText" checked style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('نمایش متن زیر بارکد','Show text below')}</label>
   <button class="jk-btn block" data-x="png">PNG</button>
   <button class="jk-btn block" data-x="svg">SVG</button>`,
  `${field(fa('مقدار بارکد','Barcode value'),
    `<input class="jk-input mono" data-f="value" dir="ltr" autocomplete="off" spellcheck="false" style="direction:ltr;text-align:left" value="${format==='ean13'?'590123412345':format==='upca'?'03600029145':'ANJAMINO-123'}">`)}
   <div style="text-align:center;padding:14px"><canvas class="jk-canvas" data-cv></canvas></div>
   <p class="jk-err" data-err></p><div data-info></div>`);
 function draw(){const v=vals(body);const enc=encodeBarcode(format,v.value);
  $(body,'[data-err]').textContent=enc.error||'';
  /* Invalid/empty value: no stale stats, downloads disabled. */
  $$(body,'[data-x=png],[data-x=svg],[data-act=export]').forEach(e=>{
   e.disabled=!!enc.error;e.style.opacity=enc.error?'.45':'';
   e.style.cursor=enc.error?'not-allowed':'';});
  const cv=$(body,'[data-cv]');if(enc.error){cv.width=10;cv.height=10;
   $(body,'[data-info]').innerHTML='';ui.status('✕ '+enc.error);return enc;}
  const mw=Math.max(1,Math.min(10,num(v.mw,3))),h=Math.max(40,Math.min(500,num(v.h,160)));
  const quiet=10*mw,textH=v.showText?34:8;
  cv.width=enc.bits.length*mw+quiet*2;cv.height=h+textH;
  const g=cv.getContext('2d');g.fillStyle=v.bg;g.fillRect(0,0,cv.width,cv.height);
  g.fillStyle=v.fg;
  for(let i=0;i<enc.bits.length;i++)if(enc.bits[i]==='1')g.fillRect(quiet+i*mw,8,mw,h);
  if(v.showText){g.font='600 22px ui-monospace,monospace';g.textAlign='center';
   g.fillText(enc.text,cv.width/2,h+32);}
  $(body,'[data-info]').innerHTML=cards([
   [fa('قالب','Format'),format.toUpperCase()],
   [fa('مقدار نهایی','Final value'),enc.text],
   [fa('ابعاد خروجی','Output size'),cv.width+'×'+cv.height+' px']]);
  /* Stat values are Latin/digits: keep them LTR-isolated in the RTL UI
     so e.g. "590…×… px" never reorders. */
  $$(body,'[data-info] .jk-card b').forEach(e=>{e.dir='ltr';
   e.style.unicodeBidi='isolate';e.style.textAlign='left';});
  ui.status(format.toUpperCase()+' · '+enc.text);return enc;}
 bindInputs(body,draw);
 if(!forced)bindRail(body,f=>{format=f;
  $(body,'[data-f=value]').value=f==='ean13'?'590123412345':f==='upca'?'03600029145':'ANJAMINO-123';draw();});
 function svg(){const v=vals(body),enc=encodeBarcode(format,v.value);if(enc.error)return '';
  const mw=num(v.mw,3),h=num(v.h,160),quiet=10*mw,W=enc.bits.length*mw+quiet*2,H=h+(v.showText?34:8);
  let rects='';for(let i=0;i<enc.bits.length;i++)if(enc.bits[i]==='1')
   rects+=`<rect x="${quiet+i*mw}" y="8" width="${mw}" height="${h}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${v.bg}"/><g fill="${v.fg}">${rects}</g>${v.showText?`<text x="${W/2}" y="${h+32}" font-family="monospace" font-size="22" text-anchor="middle" fill="${v.fg}">${esc(enc.text)}</text>`:''}</svg>`;}
 $(body,'[data-x=png]').onclick=()=>$(body,'[data-cv]').toBlob(b=>dl(b,'anjamino-barcode.png'));
 $(body,'[data-x=svg]').onclick=()=>{const s=svg();if(s)dlText(s,'anjamino-barcode.svg','image/svg+xml');};
 draw();ui.onExport(()=>$(body,'[data-x=png]').click());
 ui.onSave(()=>copy(vals(body).value));
}

/* ================= Wi-Fi / vCard QR ================= */
function qrPayloadTool(body,tool,kind){
 const isWifi=kind==='wifi';
 const ui=shell(body,tool,CAT_U(),isWifi
   ?fa('نام و رمز وای‌فای رو بنویس؛ مهمونا با اسکن وصل می‌شن.','Enter the Wi-Fi name and password; guests connect by scanning.')
   :fa('مشخصات تماس رو بنویس؛ با اسکن مستقیم توی مخاطبین ذخیره می‌شه.','Enter contact details; scanning saves them straight to contacts.'),
  railBtns([[kind,isWifi?'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:block"><path d="M4 10a12 12 0 0 1 16 0"/><path d="M7.5 13.5a7 7 0 0 1 9 0"/><circle cx="12" cy="17.5" r="1.4" fill="currentColor" stroke="none"/></svg>':'👤',isWifi?'Wi-Fi':'vCard']],kind),
  `<h3>${fa('تصحیح خطا','Error correction')}</h3>${seg([['L','L'],['M','M'],['Q','Q'],['H','H']],'M')}
   ${field(fa('رنگ کد','Foreground'),'<span style="display:flex;gap:8px;align-items:center"><input type="color" data-f="fg" value="#2a2723" style="flex:1;min-width:0"><input class="jk-input mono" data-hex="fg" value="#2A2723" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span>')}
   ${field(fa('پس‌زمینه','Background'),'<span style="display:flex;gap:8px;align-items:center"><input type="color" data-f="bg" value="#ffffff" style="flex:1;min-width:0"><input class="jk-input mono" data-hex="bg" value="#FFFFFF" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span>')}
   ${field('PNG px',numIn('size',1024))}
   <button class="jk-btn block" data-x="png">PNG</button>
   <button class="jk-btn block" data-x="svg">SVG</button>
   <button class="jk-btn block ghost" data-copy>${fa('کپی متن کد','Copy payload')}</button>`,
  `<div class="jk-grid2">${isWifi?`
    ${field('SSID',txtIn('ssid','MyWiFi'))}
    ${field(fa('رمز','Password'),txtIn('pass',''))}
    ${field(fa('امنیت','Security'),`<select class="jk-input" data-f="sec">
      <option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option>
      <option value="nopass">${fa('بدون رمز','Open')}</option></select>`)}
    <label class="jk-check" style="min-height:40px;align-self:end"><input type="checkbox" data-f="hidden" style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('شبکه مخفی','Hidden network')}</label>`
   :`
    ${field(fa('نام کامل','Full name'),txtIn('name',''))}
    ${field(fa('تلفن همراه','Mobile'),txtIn('phone','+98'))}
    ${field(fa('تلفن ثابت','Work phone'),txtIn('tel2',''))}
    ${field(fa('ایمیل','Email'),txtIn('email',''))}
    ${field(fa('سازمان','Organization'),txtIn('org',''))}
    ${field(fa('سمت','Title'),txtIn('title',''))}
    ${field(fa('وب‌سایت','Website'),txtIn('url',''))}
    ${field(fa('نشانی','Address'),txtIn('addr',''))}`}
   </div>
   <div class="jk-qr" data-qr></div>
   <div class="jk-out mono" data-payload dir="ltr" style="${isWifi?'min-height:0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center':'min-height:0'}"></div>`);
 let ecc='M';
 function payload(){const v=vals(body);
  const e2=s=>String(s||'').replace(/([\\;,:"])/g,'\\$1');
  if(isWifi)return `WIFI:T:${v.sec};S:${e2(v.ssid)};${v.sec==='nopass'?'':'P:'+e2(v.pass)+';'}${v.hidden?'H:true;':''};`;
  const lines=['BEGIN:VCARD','VERSION:3.0','FN:'+(v.name||''),
   v.phone?'TEL;TYPE=CELL:'+v.phone:'',v.tel2?'TEL;TYPE=WORK:'+v.tel2:'',
   v.email?'EMAIL:'+v.email:'',v.org?'ORG:'+v.org:'',v.title?'TITLE:'+v.title:'',
   v.url?'URL:'+v.url:'',v.addr?'ADR:;;'+v.addr+';;;;':'','END:VCARD'];
  return lines.filter(Boolean).join('\n');}
 function matrix(){const data=payload();
  if(typeof window.qrcode!=='function')return null;
  for(let ver=1;ver<=40;ver++){try{const q=window.qrcode(ver,ecc);
   q.addData(data);q.make();return q;}catch(e){}}
  return null;}
 function svgString(size){const q=matrix();if(!q)return '';
  const v=vals(body),n=q.getModuleCount(),margin=2,tot=n+margin*2;let cells='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))
   cells+=`<rect x="${c+margin}" y="${r+margin}" width="1" height="1"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${size}" height="${size}"><rect width="${tot}" height="${tot}" fill="${v.bg}"/><g fill="${v.fg}">${cells}</g></svg>`;}
 function draw(){const q=matrix();
  $(body,'[data-qr]').innerHTML=q?svgString(320)
   :`<p class="jk-err">${typeof window.qrcode!=='function'
     ?fa('کتابخانه QR لود نشده','QR library not loaded')
     :fa('متن برای QR خیلی بلنده','Content too long for a QR code')}</p>`;
  const payEl=$(body,'[data-payload]');payEl.textContent=payload();payEl.title=payload();
  const vv=vals(body);
  $$(body,'[data-hex]').forEach(h=>h.value=String(vv[h.dataset.hex]||'').toUpperCase());
  ui.status(q?`${q.getModuleCount()}×${q.getModuleCount()} · ${ecc}`:fa('خطا','Error'));}
 bindInputs(body,draw);bindSeg(body,v=>{ecc=v;draw();});
 $$(body,'[data-hex]').forEach(h=>h.onchange=()=>{let v=h.value.trim();
  if(v&&v[0]!=='#')v='#'+v;
  if(/^#[0-9a-f]{6}$/i.test(v))$(body,'[data-f="'+h.dataset.hex+'"]').value=v;draw();});
 const wifiBtn=$(body,'[data-rail="wifi"]');
 if(wifiBtn){wifiBtn.style.minWidth='58px';const sm=wifiBtn.querySelector('small');
  if(sm)sm.style.whiteSpace='nowrap';}
 $(body,'[data-x=svg]').onclick=()=>{const s=svgString(1024);
  if(s)dlText(s,'anjamino-'+kind+'-qr.svg','image/svg+xml');};
 $(body,'[data-x=png]').onclick=()=>{const size=Math.max(128,Math.min(4096,num(vals(body).size,1024)));
  const s=svgString(size);if(!s)return;const img=new Image();
  img.onload=()=>{const cv=document.createElement('canvas');cv.width=cv.height=size;
   cv.getContext('2d').drawImage(img,0,0,size,size);
   cv.toBlob(b=>dl(b,'anjamino-'+kind+'-qr.png'));};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);};
 $(body,'[data-copy]').onclick=()=>copy(payload());
 draw();ui.onExport(()=>$(body,'[data-x=png]').click());
 ui.onSave(()=>copy(payload()));
}

/* ================= Aspect / DPI / Resolution ================= */
const gcd=(a,b)=>b?gcd(b,a%b):a;
function aspectTool(body,tool){
 const ui=shell(body,tool,CAT_U(),fa('پهنا یا ارتفاع رو عوض کن؛ طرف دیگه با حفظ نسبت حساب می‌شه.','Change width or height; the other side follows, keeping the ratio.'),
  railBtns([['calc','▭',fa('نسبت','Ratio')],['presets','⚡',fa('رایج','Common')]],'calc'),
  `<h3>${fa('نسبت‌های رایج','Common ratios')}</h3>
   ${[['16:9',16,9],['4:3',4,3],['1:1',1,1],['4:5',4,5],['9:16',9,16],['3:2',3,2],['21:9',21,9],['2.39:1',239,100]]
     .map(([l,w,h])=>`<button class="jk-btn block" data-ratio="${w}:${h}">${l}</button>`).join('')}
   <label class="jk-check"><input type="checkbox" data-f="lock" checked> ${fa('قفل نسبت','Lock ratio')}</label>`,
  `<div class="jk-toolbar">
    ${field(fa('نسبت پهنا','Ratio W'),numIn('rw',16))}<span style="font-size:22px">:</span>
    ${field(fa('نسبت ارتفاع','Ratio H'),numIn('rh',9))}</div>
   <div class="jk-grid2">${field(fa('پهنا (پیکسل)','Width (px)'),numIn('w',1920))}
    ${field(fa('ارتفاع (پیکسل)','Height (px)'),numIn('h',1080))}</div>
   <div data-visual style="display:flex;justify-content:center;padding:14px"></div>
   <div data-out></div>`);
 let last='w';
 function draw(changed){const v=vals(body);
  let rw=num(v.rw,16),rh=num(v.rh,9),w=num(v.w),h=num(v.h);
  if(v.lock&&rw>0&&rh>0){
   if(changed==='w'||changed==='rw'||changed==='rh'){if(last==='h'&&(changed==='rw'||changed==='rh'))w=h*rw/rh;else h=w*rh/rw;}
   else if(changed==='h')w=h*rw/rh;
   if(changed==='w')last='w';if(changed==='h')last='h';
   $(body,'[data-f=w]').value=Math.round(w*100)/100;
   $(body,'[data-f=h]').value=Math.round(h*100)/100;}
  const g=gcd(Math.round(w),Math.round(h))||1;
  const simp=`${Math.round(w)/g}:${Math.round(h)/g}`;
  const scale=Math.min(420/Math.max(w,1),260/Math.max(h,1));
  $(body,'[data-visual]').innerHTML=`<div style="width:${Math.max(30,w*scale)}px;height:${Math.max(20,h*scale)}px;
   background:linear-gradient(135deg,#3554f5,#8b5cf6);border-radius:8px;display:flex;align-items:center;justify-content:center;
   color:#fff;font-weight:800" dir="ltr">${fmt(w,0)}×${fmt(h,0)}</div>`;
  $(body,'[data-out]').innerHTML=cards([
   [fa('نسبت ساده‌شده','Simplified ratio'),simp],
   [fa('نسبت اعشاری','Decimal ratio'),fmt(w/Math.max(h,1),4)],
   [fa('مگاپیکسل','Megapixels'),fmt(w*h/1e6,2)+' MP'],
   [fa('جهت','Orientation'),w>h?fa('افقی','Landscape'):w<h?fa('عمودی','Portrait'):fa('مربع','Square')]])
   +`<h3>${fa('مقیاس‌های همین نسبت','Same ratio at other sizes')}</h3>`
   +[0.25,0.5,1,1.5,2,4].map(s=>`<div class="jk-card" style="justify-content:space-between">
     <span>${s}×</span><b dir="ltr">${Math.round(w*s)} × ${Math.round(h*s)}</b></div>`).join('');
  ui.status(simp+' · '+fmt(w,0)+'×'+fmt(h,0));}
 $$(body,'[data-f]').forEach(e=>{e.oninput=()=>draw(e.dataset.f);e.onchange=()=>draw(e.dataset.f);});
 $$(body,'[data-ratio]').forEach(b=>b.onclick=()=>{const[w,h]=b.dataset.ratio.split(':');
  $(body,'[data-f=rw]').value=w;$(body,'[data-f=rh]').value=h;draw('rw');});
 draw('w');
 ui.onExport(()=>{const v=vals(body);copy(`${v.w}×${v.h} (${v.rw}:${v.rh})`);});
 ui.onSave(()=>ui.status(fa('ذخیره شد ✓','Saved ✓')));
}
function dpiTool(body,tool){
 const ui=shell(body,tool,CAT_U(),fa('پیکسل و اندازه چاپ رو بده؛ DPI و کیفیت چاپ رو ببین.','Give pixels and print size; see the DPI and print quality.'),
  railBtns([['calc','🖨',fa('چاپ','Print')],['presets','⚡',fa('رایج','Common')]],'calc'),
  `<h3>${fa('اندازه‌های چاپ رایج','Common print sizes')}</h3>
   ${[[fa('A4','A4'),21,29.7],[fa('A5','A5'),14.8,21],[fa('عکس ۱۰×۱۵','Photo 4×6in'),10.2,15.2],
      [fa('پوستر A3','Poster A3'),29.7,42],[fa('کارت ویزیت','Business card'),8.5,5.5]]
     .map(([l,w,h])=>`<button class="jk-btn block" data-size="${w}:${h}">${l} · ${w}×${h} cm</button>`).join('')}
   <h3>DPI</h3>${[72,150,300,600].map(d=>`<button class="jk-btn block" data-dpi="${d}">${d} DPI</button>`).join('')}`,
  `<div class="jk-grid2">${field(fa('پهنا (پیکسل)','Width (px)'),numIn('w',2480))}
    ${field(fa('ارتفاع (پیکسل)','Height (px)'),numIn('h',3508))}
    ${field(fa('پهنای چاپ (سانتی‌متر)','Print width (cm)'),numIn('cw',21))}
    ${field(fa('ارتفاع چاپ (سانتی‌متر)','Print height (cm)'),numIn('ch',29.7))}
    ${field('DPI',numIn('dpi',300))}</div>
   <div data-visual style="display:flex;justify-content:center;padding:10px"></div>
   <div data-out></div>`);
 function draw(src){const v=vals(body);let w=num(v.w),h=num(v.h),cw=num(v.cw),ch=num(v.ch),dpi=num(v.dpi,300);
  if(src==='dpi'||src==='cw'||src==='ch'){ /* keep px, dpi from size below */ }
  if(src==='dpi'&&dpi>0){cw=w/dpi*2.54;ch=h/dpi*2.54;
   $(body,'[data-f=cw]').value=Math.round(cw*100)/100;
   $(body,'[data-f=ch]').value=Math.round(ch*100)/100;}
  else{dpi=cw>0?w/(cw/2.54):0;$(body,'[data-f=dpi]').value=Math.round(dpi);}
  const quality=dpi>=300?['🟢',fa('عالی برای چاپ','Excellent for print')]
   :dpi>=200?['🟢',fa('خوب','Good')]:dpi>=150?['🟡',fa('قابل قبول','Acceptable')]
   :dpi>=72?['🟠',fa('فقط صفحه‌نمایش','Screen only')]:['🔴',fa('خیلی کم','Too low')];
  const scale=Math.min(300/Math.max(cw,1),380/Math.max(ch,1));
  $(body,'[data-visual]').innerHTML=`<div style="width:${Math.max(40,cw*scale)}px;height:${Math.max(40,ch*scale)}px;
   background:var(--surface);border:2px solid var(--edge-strong);border-radius:4px;box-shadow:var(--sh);
   display:flex;align-items:center;justify-content:center;font-weight:800;text-align:center" dir="ltr">
   ${fmt(cw,1)}×${fmt(ch,1)} cm<br>${Math.round(dpi)} DPI</div>`;
  $(body,'[data-out]').innerHTML=cards([
   ['DPI',fmt(dpi,0),quality[0]+' '+quality[1]],
   [fa('مگاپیکسل','Megapixels'),fmt(w*h/1e6,2)+' MP'],
   [fa('اندازه در ۳۰۰ DPI','Size at 300 DPI'),fmt(w/300*2.54,1)+'×'+fmt(h/300*2.54,1)+' cm'],
   [fa('پیکسل لازم برای این چاپ در ۳۰۰','Px needed at 300 DPI'),
    fmt(Math.round(cw/2.54*300),0)+'×'+fmt(Math.round(ch/2.54*300),0)]])
   +bars([[fa('کیفیت چاپ','Print quality'),Math.min(dpi,300),Math.round(dpi)+' / 300 DPI',
     dpi>=300?'#12804a':dpi>=150?'#e39a2d':'#d4291b']]);
  ui.status(Math.round(dpi)+' DPI · '+quality[1]);}
 $$(body,'[data-f]').forEach(e=>{e.oninput=()=>draw(e.dataset.f);e.onchange=()=>draw(e.dataset.f);});
 $$(body,'[data-size]').forEach(b=>b.onclick=()=>{const[w,h]=b.dataset.size.split(':');
  $(body,'[data-f=cw]').value=w;$(body,'[data-f=ch]').value=h;draw('cw');});
 $$(body,'[data-dpi]').forEach(b=>b.onclick=()=>{$(body,'[data-f=dpi]').value=b.dataset.dpi;draw('dpi');});
 draw('w');
 ui.onExport(()=>{const v=vals(body);copy(`${v.w}×${v.h}px · ${v.cw}×${v.ch}cm · ${v.dpi} DPI`);});
 ui.onSave(()=>ui.status(fa('ذخیره شد ✓','Saved ✓')));
}
const RES_PRESETS=[['720p HD',1280,720],['1080p Full HD',1920,1080],['1440p QHD',2560,1440],
 ['4K UHD',3840,2160],['8K UHD',7680,4320],['iPhone 15',1179,2556],['Instagram post',1080,1080],
 ['Instagram story',1080,1920],['YouTube thumb',1280,720],['A4 300dpi',2480,3508]];
function resolutionTool(body,tool){
 const ui=shell(body,tool,CAT_U(),fa('رزولوشن رو بده؛ مگاپیکسل، نسبت، PPI و مقایسه با استانداردها رو ببین.','Enter a resolution; see megapixels, ratio, PPI and how it compares.'),
  railBtns([['calc','▦',fa('رزولوشن','Resolution')],['presets','⚡',fa('رایج','Common')]],'calc'),
  `<h3>${fa('رزولوشن‌های رایج','Common resolutions')}</h3>
   ${RES_PRESETS.map(([l,w,h])=>`<button class="jk-btn block" data-res="${w}:${h}">${l} · ${w}×${h}</button>`).join('')}`,
  `<div class="jk-grid2">${field(fa('پهنا (پیکسل)','Width (px)'),numIn('w',1920))}
    ${field(fa('ارتفاع (پیکسل)','Height (px)'),numIn('h',1080))}
    ${field(fa('قطر صفحه (اینچ، برای PPI)','Diagonal (in, for PPI)'),numIn('diag',15.6))}</div>
   <div data-visual style="display:flex;justify-content:center;padding:10px"></div>
   <div data-out></div>`);
 function draw(){const v=vals(body),w=num(v.w),h=num(v.h),diag=num(v.diag);
  const g=gcd(Math.round(w),Math.round(h))||1;
  const ppi=diag>0?Math.sqrt(w*w+h*h)/diag:0;
  const scale=Math.min(440/Math.max(w,1),260/Math.max(h,1));
  $(body,'[data-visual]').innerHTML=`<div style="width:${Math.max(40,w*scale)}px;height:${Math.max(26,h*scale)}px;
   background:linear-gradient(135deg,#0b4f5c,#3554f5);border-radius:8px;display:flex;align-items:center;
   justify-content:center;color:#fff;font-weight:800" dir="ltr">${fmt(w,0)}×${fmt(h,0)}</div>`;
  $(body,'[data-out]').innerHTML=cards([
   [fa('مگاپیکسل','Megapixels'),fmt(w*h/1e6,2)+' MP'],
   [fa('نسبت تصویر','Aspect ratio'),`${Math.round(w)/g}:${Math.round(h)/g}`],
   ['PPI',ppi?fmt(ppi,0):'—',ppi>=300?fa('خیلی شارپ','Very sharp'):ppi>=150?fa('شارپ','Sharp'):fa('معمولی','Standard')],
   [fa('حجم خام RGB','Raw RGB size'),fmt(w*h*3/1048576,1)+' MB']])
   +`<h3>${fa('مقایسه','Compare')}</h3>`
   +bars(RES_PRESETS.slice(0,5).map(([l,pw,ph])=>[l,pw*ph/1e6,fmt(pw*ph/1e6,1)+' MP']))
   +bars([[fa('رزولوشن تو','Yours'),w*h/1e6,fmt(w*h/1e6,2)+' MP','#e39a2d']]);
  ui.status(fmt(w,0)+'×'+fmt(h,0)+' · '+fmt(w*h/1e6,2)+' MP');}
 bindInputs(body,draw);
 $$(body,'[data-res]').forEach(b=>b.onclick=()=>{const[w,h]=b.dataset.res.split(':');
  $(body,'[data-f=w]').value=w;$(body,'[data-f=h]').value=h;draw();});
 draw();
 ui.onExport(()=>{const v=vals(body);copy(`${v.w}×${v.h}`);});
 ui.onSave(()=>ui.status(fa('ذخیره شد ✓','Saved ✓')));
}

/* ================= Business documents ================= */
const DOCS={
 'receipt-generator':{title:['رسید','RECEIPT'],from:['دریافت‌کننده','Received by'],to:['پرداخت‌کننده','Received from'],
  num:'RC-001',stamp:['پرداخت شد','PAID'],extra:[['method','روش پرداخت','Payment method','text'],['ref','شماره پیگیری','Reference','text']],
  cols:'items',totals:['disc','tax','paid'],note:['بابت چه چیزی؟','For what?']},
 'quote-generator':{title:['پیش‌فاکتور / برآورد','QUOTE'],from:['از طرف','From'],to:['مشتری','Client'],
  num:'QT-001',extra:[['valid','اعتبار تا','Valid until','date'],['delivery','زمان تحویل','Delivery time','text']],
  cols:'items',totals:['disc','tax'],note:['شرایط و توضیحات','Terms & notes']},
 'bill-generator':{title:['صورت‌حساب','BILL'],from:['فروشنده','Seller'],to:['خریدار','Buyer'],
  num:'BILL-001',extra:[['due','سررسید پرداخت','Due date','date']],
  cols:'items',totals:['disc','tax','paid'],note:['یادداشت','Notes']},
 'expense-report':{title:['گزارش هزینه','EXPENSE REPORT'],from:['کارمند','Employee'],to:['شرکت / مدیر','Company / Manager'],
  num:'EXP-001',extra:[['period','دوره','Period','text'],['approver','تأییدکننده','Approver','text']],
  cols:'expense',totals:[],note:['توضیحات','Notes']},
 'packing-slip':{title:['لیست بسته‌بندی','PACKING SLIP'],from:['فرستنده','Shipper'],to:['گیرنده','Recipient'],
  num:'PS-001',extra:[['carrier','حمل‌کننده','Carrier','text'],['tracking','کد رهگیری','Tracking code','text'],['order','شماره سفارش','Order no.','text']],
  cols:'packing',totals:[],note:['یادداشت حمل','Shipping notes']},
 'purchase-order':{title:['سفارش خرید','PURCHASE ORDER'],from:['خریدار','Buyer'],to:['تأمین‌کننده','Supplier'],
  num:'PO-001',extra:[['delivery','تاریخ تحویل','Delivery date','date'],['terms','شرایط پرداخت','Payment terms','text']],
  cols:'items',totals:['disc','tax','ship'],note:['شرایط سفارش','Order terms']},
 'proforma-invoice':{title:['پروفرما','PROFORMA INVOICE'],from:['فروشنده','Seller'],to:['خریدار','Buyer'],
  num:'PF-001',extra:[['valid','اعتبار تا','Valid until','date'],['bank','اطلاعات بانکی','Bank details','text']],
  cols:'items',totals:['disc','tax','ship'],note:['شرایط پرداخت','Payment terms']},
 'credit-note':{title:['یادداشت بستانکاری','CREDIT NOTE'],from:['فروشنده','Seller'],to:['مشتری','Customer'],
  num:'CN-001',stamp:['بستانکار','CREDIT'],extra:[['orig','شماره فاکتور اصلی','Original invoice','text'],['reason','دلیل','Reason','text']],
  cols:'items',totals:['tax'],note:['توضیحات','Notes'],negative:true}};
function docBuilder(body,tool){
 const cfg=DOCS[tool.id];
 const saved=JSON.parse(localStorage.getItem('anjamino:doc:'+tool.id)||'{}');
 let items=saved.items&&saved.items.length?saved.items:
  cfg.cols==='expense'?[{d:'1404/01/05',c:fa('حمل‌ونقل','Transport'),n:fa('تاکسی جلسه','Taxi to meeting'),p:180000},
                        {d:'1404/01/06',c:fa('غذا','Meals'),n:fa('ناهار کاری','Business lunch'),p:450000}]
  :cfg.cols==='packing'?[{d:fa('جعبه محصول','Product box'),sku:'SKU-01',q:10,w:2.5},
                         {d:fa('لوازم جانبی','Accessories'),sku:'SKU-02',q:20,w:0.4}]
  :[{d:fa('خدمات','Services'),q:1,p:5000000},{d:fa('پشتیبانی','Support'),q:2,p:750000}];
 /* fa: Jalali text date (native date input shows Gregorian/empty in fa);
    a saved ISO date is converted, a saved Jalali date kept as-is. */
 const jalaliOf=d=>{try{const parts=new Intl.DateTimeFormat('fa-IR-u-ca-persian',
    {year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);
   const g=k=>(parts.find(x=>x.type===k)||{}).value||'';
   return `${g('year')}/${g('month')}/${g('day')}`;}catch(e){return '';}};
 const dateVal=(v,today)=>{if(L!=='fa')return v||(today?new Date().toISOString().slice(0,10):'');
   if(!v)return today?jalaliOf(new Date()):'';
   return /^\d{4}-\d{2}-\d{2}$/.test(v)?jalaliOf(new Date(v+'T12:00:00')):v;};
 const dateAttrs=L==='fa'?'type="text" inputmode="numeric"':'type="date"';
 const extraHtml=cfg.extra.map(([k,f,e,type])=>
  field(L==='fa'?f:e,type==='date'
   ?`<input class="jk-input" data-x="${k}" ${dateAttrs} value="${esc(dateVal((saved.extra||{})[k]))}">`
   :`<input class="jk-input" data-x="${k}" type="${type}" value="${esc((saved.extra||{})[k]||'')}">`)).join('');
 const ui=shell(body,tool,CAT_B(),fa('فرم رو پر کن؛ پیش‌نمایش زنده‌ست و با چاپ، PDF می‌گیری.','Fill the form; the preview is live and Print gives you a PDF.'),
  railBtns([['edit','✎',fa('ویرایش','Edit')],['preview','👁',fa('پیش‌نمایش','Preview')]],'edit'),
  `<h3>${fa('قالب','Template')}</h3>${seg([['classic',fa('کلاسیک','Classic')],['modern',fa('مدرن','Modern')],['minimal',fa('مینیمال','Minimal')]],'classic')}
   ${field(fa('رنگ اصلی','Accent'),'<input type="color" data-f="accent" value="#0b4f5c">')}
   ${field(fa('واحد پول','Currency'),`<select class="jk-input" data-f="cur">
     <option>تومان</option><option>ریال</option><option>USD</option><option>EUR</option></select>`)}
   ${cfg.stamp?`<label class="jk-check"><input type="checkbox" data-f="stamp" checked> ${fa('مهر','Stamp')} «${L==='fa'?cfg.stamp[0]:cfg.stamp[1]}»</label>`:''}
   <button class="jk-btn block" data-print>🖨 ${fa('چاپ / PDF','Print / PDF')}</button>
   <button class="jk-btn block ghost" data-csv>CSV</button>`,
  `<div class="jk-invoice" data-doc style="box-sizing:border-box;max-width:100%;overflow:hidden">
    <div class="jk-inv-head" style="align-items:flex-start"><div style="flex:1 1 220px;min-width:0">
      <input class="jk-input big" data-from placeholder="${esc(L==='fa'?cfg.from[0]:cfg.from[1])}" value="${esc(saved.from||'Anjamino')}">
      <input class="jk-input" data-from2 placeholder="${fa('نشانی و شناسه مالیاتی','Address & tax ID')}" value="${esc(saved.from2||'')}" style="margin-top:8px"></div>
     <div class="jk-inv-title" style="flex:0 1 220px;min-width:0">${esc(L==='fa'?cfg.title[0]:cfg.title[1])}
      <input class="jk-input" data-num dir="ltr" value="${esc(saved.num||cfg.num)}" style="margin-top:8px;font-size:16px"></div></div>
    <div class="jk-grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))">
     ${field(L==='fa'?cfg.to[0]:cfg.to[1],`<input class="jk-input" data-to value="${esc(saved.to||'')}">`)}
     ${field(fa('تاریخ','Date'),`<input class="jk-input" data-date ${dateAttrs} value="${esc(dateVal(saved.date,true))}">`)}
     ${extraHtml}</div>
    <div style="overflow-x:auto;max-width:100%"><table class="jk-table" style="table-layout:fixed;min-width:520px">
     <colgroup>${cfg.cols==='expense'?'<col style="width:20%"><col style="width:20%"><col style="width:32%"><col style="width:20%"><col style="width:8%">'
      :cfg.cols==='packing'?'<col style="width:30%"><col style="width:16%"><col style="width:14%"><col style="width:16%"><col style="width:16%"><col style="width:8%">'
      :'<col style="width:34%"><col style="width:13%"><col style="width:24%"><col style="width:21%"><col style="width:8%">'}</colgroup>
     <thead><tr>${headRow()}</tr></thead>
     <tbody data-items></tbody></table></div>
    <button class="jk-btn ghost" data-add style="margin-top:10px">+ ${fa('ردیف تازه','Add row')}</button>
    <div data-summary></div>
    <div class="jk-totals" style="width:min(360px,100%)">
     ${cfg.totals.includes('disc')?`<label data-totrow>${fa('تخفیف ٪','Discount %')} <input class="jk-input" data-t="disc" type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>`:''}
     ${cfg.totals.includes('tax')?`<label data-totrow>${fa('مالیات ٪','Tax %')} <input class="jk-input" data-t="tax" type="number" dir="ltr" value="10" style="width:min(150px,52%);min-width:0"></label>`:''}
     ${cfg.totals.includes('ship')?`<label data-totrow>${fa('حمل','Shipping')} <input class="jk-input" data-t="ship" type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>`:''}
     ${cfg.totals.includes('paid')?`<label data-totrow>${fa('پرداخت‌شده','Amount paid')} <input class="jk-input" data-t="paid" type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>`:''}
     <div data-total></div></div>
    <textarea class="jk-area" data-notes rows="2" placeholder="${esc(L==='fa'?cfg.note[0]:cfg.note[1])}">${esc(saved.notes||'')}</textarea>
    ${cfg.stamp?`<div class="jk-stamp" data-stampel>${esc(L==='fa'?cfg.stamp[0]:cfg.stamp[1])}</div>`:''}
   </div>`);
 function headRow(){
  if(cfg.cols==='expense')return `<th>${fa('تاریخ','Date')}</th><th>${fa('دسته','Category')}</th><th>${fa('شرح','Description')}</th><th>${fa('مبلغ','Amount')}</th><th></th>`;
  if(cfg.cols==='packing')return `<th>${fa('کالا','Item')}</th><th>SKU</th><th>${fa('تعداد','Qty')}</th><th>${fa('وزن هر واحد (kg)','Unit kg')}</th><th>${fa('وزن کل','Total kg')}</th><th></th>`;
  return `<th>${fa('شرح','Description')}</th><th>${fa('تعداد','Qty')}</th><th>${fa('قیمت واحد','Unit price')}</th><th>${fa('مبلغ','Amount')}</th><th></th>`;}
 const tv=k=>{const e=$(body,`[data-t=${k}]`);return e?num(e.value):0;};
 function totals(){const cur=$(body,'[data-f=cur]').value;
  let sub=0;
  if(cfg.cols==='expense')sub=items.reduce((a,it)=>a+num(it.p),0);
  else if(cfg.cols==='packing')sub=items.reduce((a,it)=>a+num(it.q),0);
  else sub=items.reduce((a,it)=>a+num(it.q)*num(it.p),0);
  const disc=sub*tv('disc')/100,tax=(sub-disc)*tv('tax')/100;
  const total=(sub-disc+tax+tv('ship'))*(cfg.negative?-1:1);
  const due=total-tv('paid');
  return{sub,disc,tax,total,due,cur};}
 const inStyle='width:100%;min-width:0;box-sizing:border-box';
 const amtOf=it=>cfg.cols==='packing'?fmt(num(it.q)*num(it.w),2):fmt(num(it.q)*num(it.p),0);
 let tab='edit';
 function applyTab(){const preview=tab==='preview';
  $$(body,'[data-doc] input,[data-doc] textarea').forEach(e=>{
   e.readOnly=preview;e.style.borderColor=preview?'transparent':'';
   e.style.background=preview?'transparent':'';});
  $(body,'[data-add]').style.display=preview?'none':'';
  $$(body,'[data-del]').forEach(e=>e.style.display=preview?'none':'');
  $$(body,'[data-totrow]').forEach(e=>e.style.display=preview?'none':'');}
 function render(){
  $(body,'[data-items]').innerHTML=items.map((it,i)=>{
   if(cfg.cols==='expense')return `<tr>
    <td style="white-space:normal"><input class="jk-input" data-i="${i}" data-k="d" value="${esc(it.d||'')}" style="${inStyle}"></td>
    <td style="white-space:normal"><input class="jk-input" data-i="${i}" data-k="c" value="${esc(it.c||'')}" style="${inStyle}"></td>
    <td style="white-space:normal"><input class="jk-input" data-i="${i}" data-k="n" value="${esc(it.n||'')}" style="${inStyle}"></td>
    <td><input class="jk-input num" data-i="${i}" data-k="p" type="number" dir="ltr" value="${it.p}" style="${inStyle}"></td>
    <td><button class="jk-btn ghost" data-del="${i}" aria-label="${fa('حذف ردیف','Delete row')}">✕</button></td></tr>`;
   if(cfg.cols==='packing')return `<tr>
    <td style="white-space:normal"><input class="jk-input" data-i="${i}" data-k="d" value="${esc(it.d||'')}" style="${inStyle}"></td>
    <td><input class="jk-input" data-i="${i}" data-k="sku" dir="ltr" value="${esc(it.sku||'')}" style="${inStyle}"></td>
    <td><input class="jk-input num" data-i="${i}" data-k="q" type="number" dir="ltr" value="${it.q}" style="${inStyle}"></td>
    <td><input class="jk-input num" data-i="${i}" data-k="w" type="number" step="any" dir="ltr" value="${it.w}" style="${inStyle}"></td>
    <td data-amt="${i}" style="white-space:normal;word-break:break-word"><bdi dir="ltr">${amtOf(it)}</bdi></td>
    <td><button class="jk-btn ghost" data-del="${i}" aria-label="${fa('حذف ردیف','Delete row')}">✕</button></td></tr>`;
   return `<tr>
    <td style="white-space:normal"><input class="jk-input" data-i="${i}" data-k="d" value="${esc(it.d||'')}" style="${inStyle}"></td>
    <td><input class="jk-input num" data-i="${i}" data-k="q" type="number" step="any" dir="ltr" value="${it.q}" style="${inStyle}"></td>
    <td><input class="jk-input num" data-i="${i}" data-k="p" type="number" dir="ltr" value="${it.p}" style="${inStyle}"></td>
    <td data-amt="${i}" style="white-space:normal;word-break:break-word;font-variant-numeric:tabular-nums"><bdi dir="ltr">${amtOf(it)}</bdi></td>
    <td><button class="jk-btn ghost" data-del="${i}" aria-label="${fa('حذف ردیف','Delete row')}">✕</button></td></tr>`;}).join('');
  renderTotals();
  /* Typing qty/price must not re-render the row (focus loss + clipped
     price mid-edit); update the amount cell and totals in place. */
  $$(body,'[data-i]').forEach(e=>e.oninput=()=>{
   const i=+e.dataset.i;items[i][e.dataset.k]=e.type==='number'?num(e.value):e.value;
   const c=$(body,`[data-amt="${i}"]`);
   if(c)c.innerHTML=`<bdi dir="ltr">${amtOf(items[i])}</bdi>`;
   renderTotals();});
  $$(body,'[data-del]').forEach(e=>e.onclick=()=>{items.splice(+e.dataset.del,1);render();});
  applyTab();}
 function renderTotals(){
  const T=totals();
  if(cfg.cols==='expense'){
   const byCat={};items.forEach(it=>{byCat[it.c||'—']=(byCat[it.c||'—']||0)+num(it.p);});
   $(body,'[data-summary]').innerHTML='<h3>'+fa('جمع به تفکیک دسته','Totals by category')+'</h3>'
    +bars(Object.entries(byCat).map(([k,v])=>[k,v,money(v,T.cur)]));}
  else if(cfg.cols==='packing'){
   const tq=items.reduce((a,it)=>a+num(it.q),0),
         tw=items.reduce((a,it)=>a+num(it.q)*num(it.w),0);
   $(body,'[data-summary]').innerHTML=cards([
    [fa('مجموع تعداد','Total qty'),fmt(tq,0)],
    [fa('مجموع وزن','Total weight'),fmt(tw,2)+' kg'],
    [fa('ردیف‌ها','Lines'),fmt(items.length,0)]]);}
  $(body,'[data-total]').innerHTML=cfg.cols==='packing'?'':
   `<div><span>${fa('جمع جزء','Subtotal')}</span><b>${money(T.sub,T.cur)}</b></div>
    ${cfg.totals.includes('disc')?`<div><span>${fa('تخفیف','Discount')}</span><b>−${money(T.disc,T.cur)}</b></div>`:''}
    ${cfg.totals.includes('tax')?`<div><span>${fa('مالیات','Tax')}</span><b>${money(T.tax,T.cur)}</b></div>`:''}
    <div class="grand"><span>${cfg.negative?fa('مبلغ بستانکاری','Credit total'):fa('جمع کل','Total')}</span><b>${money(T.total,T.cur)}</b></div>
    ${cfg.totals.includes('paid')?`<div><span>${fa('مانده','Balance due')}</span><b>${money(T.due,T.cur)}</b></div>`:''}`;
  $(body,'[data-doc]').style.setProperty('--accent2',$(body,'[data-f=accent]').value);
  const st=$(body,'[data-stampel]');const chk=$(body,'[data-f=stamp]');
  if(st&&chk)st.hidden=!chk.checked;
  ui.status((L==='fa'?cfg.title[0]:cfg.title[1])+' · '+(cfg.cols==='packing'
   ?fmt(items.reduce((a,it)=>a+num(it.q),0),0)+' '+fa('قلم','items'):money(T.total,T.cur)));}
 $(body,'[data-add]').onclick=()=>{items.push(cfg.cols==='expense'?{d:'',c:'',n:'',p:0}
  :cfg.cols==='packing'?{d:'',sku:'',q:1,w:0}:{d:'',q:1,p:0});render();};
 $$(body,'[data-t]').forEach(e=>e.oninput=renderTotals);
 bindInputs(body,renderTotals);
 bindSeg(body,v=>{$(body,'[data-doc]').dataset.tpl=v;});
 bindRail(body,mode=>{tab=mode;applyTab();});
 function print(){const clone=$(body,'[data-doc]').cloneNode(true);
  const src=$$(body,'[data-doc] input,[data-doc] textarea');
  $$(clone,'input,textarea').forEach((e,i)=>{if(src[i]){e.setAttribute('value',src[i].value);
    if(e.tagName==='TEXTAREA')e.textContent=src[i].value;}
   e.removeAttribute('readonly');e.style.borderColor='transparent';e.style.background='transparent';});
  $$(clone,'[data-add],[data-del],[data-totrow]').forEach(e=>e.remove());
  const html=`<html dir="${L==='fa'?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(tool.title||'')}</title>
   <style>body{font-family:system-ui;padding:32px}table{width:100%;border-collapse:collapse}
   td,th{border-bottom:1px solid #ddd;padding:8px;text-align:start}
   input,textarea,button{border:0;font:inherit;background:none;width:100%}
   .jk-totals{margin-inline-start:auto;max-width:360px}.jk-totals div{display:flex;justify-content:space-between;padding:5px 0}
   .jk-inv-head{display:flex;justify-content:space-between}.jk-inv-title{font-size:26px;font-weight:900}
   .jk-stamp{border:4px solid #12804a;color:#12804a;display:inline-block;padding:4px 18px;transform:rotate(-12deg);font-weight:900}</style>
   </head><body>${clone.innerHTML}</body></html>`;
  if(CTX&&CTX.tg){dlText(html,'anjamino-'+tool.id+'.html','text/html;charset=utf-8');return;}
  const w=window.open('','_blank');
  if(!w){dlText(html,'anjamino-'+tool.id+'.html','text/html;charset=utf-8');return;}
  w.document.write(html+'<script>print()<\/script>');w.document.close();}
 $(body,'[data-print]').onclick=print;ui.onExport(print);
 $(body,'[data-csv]').onclick=()=>{
  const rows=items.map(it=>Object.values(it).map(x=>`"${String(x).replace(/"/g,'""')}"`).join(','));
  dlText('\ufeff'+rows.join('\n'),'anjamino-'+tool.id+'.csv','text/csv;charset=utf-8');};
 ui.onSave(()=>{const extra={};$$(body,'[data-x]').forEach(e=>extra[e.dataset.x]=e.value);
  localStorage.setItem('anjamino:doc:'+tool.id,JSON.stringify({items,extra,
   from:$(body,'[data-from]').value,from2:$(body,'[data-from2]').value,
   to:$(body,'[data-to]').value,num:$(body,'[data-num]').value,
   date:$(body,'[data-date]').value,notes:$(body,'[data-notes]').value}));
  ui.status(fa('ذخیره شد ✓','Saved ✓'));});
 render();
}

/* ================= Business calculators ================= */
const F=(k,f,e,v,step)=>({k,label:()=>L==='fa'?f:e,v,step});
const CALCS={
 'profit-margin':{tip:['قیمت فروش و هزینه رو بده؛ حاشیه سود، مارک‌آپ و سود کل رو ببین.','Enter price and cost; see margin, markup and total profit.'],
  fields:[F('price','قیمت فروش واحد','Unit price',100000),F('cost','هزینه واحد','Unit cost',60000),
   F('units','تعداد فروش','Units sold',100),F('fee','کارمزد و هزینه فروش ٪','Fees %',5)],
  run:v=>{const fee=v.price*v.fee/100,profit=v.price-v.cost-fee;
   return{cards:[[fa('سود هر واحد','Profit / unit'),money(profit)],
     [fa('حاشیه سود','Profit margin'),pct(v.price?profit/v.price*100:0)],
     [fa('مارک‌آپ روی هزینه','Markup on cost'),pct(v.cost?profit/v.cost*100:0)],
     [fa('سود کل','Total profit'),money(profit*v.units)],
     [fa('درآمد کل','Total revenue'),money(v.price*v.units)],
     [fa('قیمت سربه‌سر','Break-even price'),money(v.fee<100?v.cost/(1-v.fee/100):0)]],
    bars:[[fa('هزینه','Cost'),v.cost,money(v.cost),'#d4291b'],
     [fa('کارمزد','Fees'),fee,money(fee),'#e39a2d'],
     [fa('سود','Profit'),Math.max(profit,0),money(profit),'#12804a']],
    formula:'margin = (price − cost − fees) / price'};}},
 'markup-calculator':{tip:['هزینه و درصد مارک‌آپ رو بده؛ قیمت فروش نهایی رو بگیر.','Enter cost and markup %; get the selling price.'],
  fields:[F('cost','قیمت خرید / هزینه','Cost',60000),F('markup','مارک‌آپ ٪','Markup %',50),
   F('units','تعداد','Units',100),F('tax','مالیات روی فروش ٪','Sales tax %',10)],
  run:v=>{const price=v.cost*(1+v.markup/100),profit=price-v.cost;
   return{cards:[[fa('قیمت فروش','Selling price'),money(price)],
     [fa('سود هر واحد','Profit / unit'),money(profit)],
     [fa('حاشیه سود معادل','Equivalent margin'),pct(price?profit/price*100:0)],
     [fa('قیمت با مالیات','Price incl. tax'),money(price*(1+v.tax/100))],
     [fa('سود کل','Total profit'),money(profit*v.units)],
     [fa('درآمد کل','Total revenue'),money(price*v.units)]],
    bars:[[fa('هزینه','Cost'),v.cost,money(v.cost),'#d4291b'],
     [fa('سود','Profit'),profit,money(profit),'#12804a']],
    formula:'price = cost × (1 + markup%)'};}},
 'break-even-calculator':{tip:['هزینه ثابت و متغیر و قیمت رو بده؛ نقطه سربه‌سر رو روی نمودار ببین.','Enter fixed/variable costs and price; see break-even on the chart.'],
  fields:[F('fixed','هزینه ثابت ماهانه','Fixed costs / month',50000000),
   F('price','قیمت فروش واحد','Unit price',100000),F('varc','هزینه متغیر واحد','Variable cost / unit',60000),
   F('units','فروش مورد انتظار','Expected units',2000)],
  run:v=>{const cm=v.price-v.varc,be=cm>0?v.fixed/cm:Infinity;
   const profit=v.units*cm-v.fixed;
   return{cards:[[fa('نقطه سربه‌سر','Break-even units'),isFinite(be)?fmt(Math.ceil(be),0)+' '+fa('واحد','units'):'—'],
     [fa('درآمد سربه‌سر','Break-even revenue'),isFinite(be)?money(be*v.price):'—'],
     [fa('سود هر واحد','Contribution / unit'),money(cm)],
     [fa('سود در فروش مورد انتظار','Profit at expected sales'),money(profit)],
     [fa('حاشیه امنیت','Margin of safety'),pct(v.units?(v.units-be)/v.units*100:0)],
     [fa('نسبت حاشیه مشارکت','Contribution ratio'),pct(v.price?cm/v.price*100:0)]],
    chart:{fixed:v.fixed,price:v.price,varc:v.varc,be,units:v.units},
    formula:'break-even = fixed / (price − variable cost)'};}},
 'revenue-calculator':{tip:['قیمت و فروش روزانه رو بده؛ درآمد ماهانه و سالانه با رشد و مرجوعی.','Enter price and daily sales; monthly/yearly revenue with growth and returns.'],
  fields:[F('price','قیمت واحد','Unit price',100000),F('perDay','فروش در روز','Units / day',20),
   F('days','روزهای کاری ماه','Selling days / month',26),F('growth','رشد ماهانه ٪','Monthly growth %',5),
   F('returns','مرجوعی ٪','Returns %',3)],
  run:v=>{const net=v.price*(1-v.returns/100),monthly=net*v.perDay*v.days;
   let year=0,m=monthly;for(let i=0;i<12;i++){year+=m;m*=1+v.growth/100;}
   return{cards:[[fa('درآمد روزانه خالص','Net daily revenue'),money(net*v.perDay)],
     [fa('درآمد ماهانه','Monthly revenue'),money(monthly)],
     [fa('درآمد سالانه با رشد','Yearly with growth'),money(year)],
     [fa('ماه دوازدهم','Month 12'),money(monthly*Math.pow(1+v.growth/100,11))],
     [fa('واحد ماهانه','Units / month'),fmt(v.perDay*v.days,0)],
     [fa('قیمت خالص بعد مرجوعی','Net price after returns'),money(net)]],
    bars:[1,3,6,12].map(i=>[fa('ماه ','Month ')+i,monthly*Math.pow(1+v.growth/100,i-1),
     money(monthly*Math.pow(1+v.growth/100,i-1))]),
    formula:'revenue = price × units × days × (1 − returns%)'};}},
 'commission-calculator':{tip:['فروش و درصد پورسانت و پاداش هدف رو حساب کن.','Work out commission plus a target bonus.'],
  fields:[F('sales','مبلغ فروش','Sales amount',200000000),F('rate','پورسانت ٪','Commission %',5),
   F('base','حقوق پایه','Base salary',15000000),F('quota','هدف فروش','Sales quota',250000000),
   F('bonus','پاداش رسیدن به هدف','Quota bonus',10000000)],
  run:v=>{const com=v.sales*v.rate/100,hit=v.sales>=v.quota,bonus=hit?v.bonus:0;
   return{cards:[[fa('پورسانت','Commission'),money(com)],
     [fa('پاداش هدف','Quota bonus'),money(bonus),hit?'✓ '+fa('هدف زده شد','Quota hit'):fa('تا هدف: ','To quota: ')+money(v.quota-v.sales)],
     [fa('مجموع دریافتی','Total pay'),money(v.base+com+bonus)],
     [fa('درصد تحقق هدف','Quota attainment'),pct(v.quota?v.sales/v.quota*100:0)],
     [fa('پورسانت هر ۱۰ میلیون فروش','Per 10M of sales'),money(10000000*v.rate/100)]],
    bars:[[fa('حقوق پایه','Base'),v.base,money(v.base)],
     [fa('پورسانت','Commission'),com,money(com),'#12804a'],
     [fa('پاداش','Bonus'),bonus,money(bonus),'#e39a2d']],
    formula:'commission = sales × rate%'};}},
 'salary-calculator':{tip:['دستمزد ساعتی رو به ماهانه و سالانه تبدیل کن، با مالیات.','Convert hourly pay to monthly and yearly, after tax.'],
  fields:[F('hourly','دستمزد ساعتی','Hourly rate',200000),F('hpw','ساعت در هفته','Hours / week',44),
   F('weeks','هفته کاری سال','Weeks / year',50),F('tax','مالیات و بیمه ٪','Tax & deductions %',15)],
  run:v=>{const weekly=v.hourly*v.hpw,annual=weekly*v.weeks,net=annual*(1-v.tax/100);
   return{cards:[[fa('هفتگی ناخالص','Weekly gross'),money(weekly)],
     [fa('ماهانه ناخالص','Monthly gross'),money(annual/12)],
     [fa('سالانه ناخالص','Annual gross'),money(annual)],
     [fa('ماهانه خالص','Monthly net'),money(net/12)],
     [fa('سالانه خالص','Annual net'),money(net)],
     [fa('روزانه (۸ ساعت)','Daily (8h)'),money(v.hourly*8)]],
    bars:[[fa('خالص سالانه','Net yearly'),net,money(net),'#12804a'],
     [fa('کسورات','Deductions'),annual-net,money(annual-net),'#d4291b']],
    formula:'annual = hourly × hours/week × weeks'};}},
 'roi-calculator':{tip:['سرمایه اولیه و مبلغ نهایی رو بده؛ بازده و بازده سالانه رو ببین.','Enter initial and final amounts; see ROI and annualized return.'],
  fields:[F('initial','سرمایه اولیه','Initial investment',100000000),
   F('final','مبلغ نهایی','Final amount',150000000),F('years','مدت (سال)','Years',2),
   F('fees','کارمزد و هزینه','Fees & costs',2000000)],
  run:v=>{const gain=v.final-v.initial-v.fees,roi=v.initial?gain/v.initial*100:0;
   const ann=v.years>0&&v.initial>0?(Math.pow((v.final-v.fees)/v.initial,1/v.years)-1)*100:0;
   return{cards:[[fa('سود خالص','Net gain'),money(gain)],
     ['ROI',pct(roi)],[fa('بازده سالانه','Annualized'),pct(ann)],
     [fa('ضریب بازگشت','Multiple'),fmt(v.initial?(v.final-v.fees)/v.initial:0,2)+'×'],
     [fa('سود ماهانه میانگین','Avg monthly gain'),money(v.years?gain/(v.years*12):0)]],
    bars:[[fa('سرمایه اولیه','Initial'),v.initial,money(v.initial)],
     [fa('سود','Gain'),Math.max(gain,0),money(gain),'#12804a']],
    formula:'ROI = (final − initial − fees) / initial'};}},
 'roas-calculator':{tip:['هزینه تبلیغ و درآمدش رو بده؛ ROAS و سود واقعی رو ببین.','Enter ad spend and revenue; see ROAS and real profit.'],
  fields:[F('spend','هزینه تبلیغات','Ad spend',20000000),F('revenue','درآمد از تبلیغ','Revenue from ads',80000000),
   F('orders','تعداد سفارش','Orders',400),F('margin','حاشیه سود محصول ٪','Product margin %',40)],
  run:v=>{const roas=v.spend?v.revenue/v.spend:0,gross=v.revenue*v.margin/100,profit=gross-v.spend;
   return{cards:[['ROAS',fmt(roas,2)+'×'],
     [fa('هزینه هر سفارش','Cost / order'),money(v.orders?v.spend/v.orders:0)],
     [fa('میانگین ارزش سفارش','Avg order value'),money(v.orders?v.revenue/v.orders:0)],
     [fa('سود ناخالص','Gross profit'),money(gross)],
     [fa('سود بعد از تبلیغ','Profit after ads'),money(profit)],
     [fa('ROAS سربه‌سر','Break-even ROAS'),v.margin?fmt(100/v.margin,2)+'×':'—']],
    bars:[[fa('هزینه تبلیغ','Ad spend'),v.spend,money(v.spend),'#d4291b'],
     [fa('سود ناخالص','Gross profit'),gross,money(gross),'#12804a']],
    formula:'ROAS = revenue / ad spend'};}},
 'conversion-rate':{tip:['بازدید و تبدیل رو بده؛ نرخ تبدیل و اثر رسیدن به هدف رو ببین.','Enter visitors and conversions; see the rate and what hitting target is worth.'],
  fields:[F('visitors','بازدیدکننده','Visitors',10000),F('conv','تبدیل (خرید/ثبت‌نام)','Conversions',250),
   F('target','نرخ هدف ٪','Target rate %',4),F('value','ارزش هر تبدیل','Value / conversion',500000)],
  run:v=>{const rate=v.visitors?v.conv/v.visitors*100:0;
   const needed=Math.max(0,Math.ceil(v.visitors*v.target/100)-v.conv);
   return{cards:[[fa('نرخ تبدیل','Conversion rate'),pct(rate)],
     [fa('تبدیل لازم تا هدف','Extra conversions to target'),fmt(needed,0)],
     [fa('درآمد فعلی','Current revenue'),money(v.conv*v.value)],
     [fa('درآمد در نرخ هدف','Revenue at target'),money(v.visitors*v.target/100*v.value)],
     [fa('افزایش درآمد','Revenue lift'),money(needed*v.value)],
     [fa('بازدید لازم برای ۱۰۰ تبدیل','Visitors per 100 conversions'),
      rate?fmt(Math.round(100/(rate/100)),0):'—']],
    bars:[[fa('نرخ فعلی','Current rate'),rate,pct(rate)],
     [fa('نرخ هدف','Target rate'),v.target,pct(v.target),'#12804a']],
    formula:'rate = conversions / visitors'};}},
 'ctr-calculator':{tip:['نمایش و کلیک رو بده؛ CTR و کلیک لازم تا هدف رو ببین.','Enter impressions and clicks; see CTR and clicks to target.'],
  fields:[F('imp','نمایش (Impressions)','Impressions',50000),F('clicks','کلیک','Clicks',1500),
   F('target','CTR هدف ٪','Target CTR %',5),F('cpc','هزینه هر کلیک','Cost per click',2000)],
  run:v=>{const ctr=v.imp?v.clicks/v.imp*100:0;
   const needed=Math.max(0,Math.ceil(v.imp*v.target/100)-v.clicks);
   return{cards:[['CTR',pct(ctr)],
     [fa('کلیک لازم تا هدف','Extra clicks to target'),fmt(needed,0)],
     [fa('هزینه فعلی','Current cost'),money(v.clicks*v.cpc)],
     [fa('هزینه در CTR هدف','Cost at target CTR'),money((v.clicks+needed)*v.cpc)],
     [fa('کلیک در هر ۱۰۰۰ نمایش','Clicks per 1,000 imp.'),fmt(ctr*10,1)]],
    bars:[['CTR '+fa('فعلی','now'),ctr,pct(ctr)],
     ['CTR '+fa('هدف','target'),v.target,pct(v.target),'#12804a']],
    formula:'CTR = clicks / impressions'};}},
 'cpm-calculator':{tip:['هزینه کمپین و نمایش رو بده؛ CPM و نمایش قابل خرید با بودجه رو ببین.','Enter campaign cost and impressions; see CPM and what a budget buys.'],
  fields:[F('cost','هزینه کمپین','Campaign cost',10000000),F('imp','نمایش','Impressions',400000),
   F('budget','بودجه بعدی','Next budget',25000000),F('ctr','CTR مورد انتظار ٪','Expected CTR %',2)],
  run:v=>{const cpm=v.imp?v.cost/v.imp*1000:0;
   const buyable=cpm?v.budget/cpm*1000:0;
   return{cards:[['CPM',money(cpm)],
     [fa('هزینه هر نمایش','Cost / impression'),money(v.imp?v.cost/v.imp:0)],
     [fa('نمایش با بودجه بعدی','Impressions next budget buys'),fmt(Math.round(buyable),0)],
     [fa('کلیک مورد انتظار','Expected clicks'),fmt(Math.round(buyable*v.ctr/100),0)],
     [fa('CPC معادل','Implied CPC'),money(buyable*v.ctr?v.budget/(buyable*v.ctr/100):0)]],
    bars:[[fa('نمایش فعلی','Current imp.'),v.imp,fmt(v.imp,0)],
     [fa('نمایش بودجه بعدی','Next budget imp.'),buyable,fmt(Math.round(buyable),0),'#12804a']],
    formula:'CPM = cost / impressions × 1000'};}},
 'cpc-calculator':{tip:['هزینه و کلیک و تبدیل رو بده؛ CPC و هزینه جذب مشتری رو ببین.','Enter cost, clicks and conversions; see CPC and acquisition cost.'],
  fields:[F('cost','هزینه تبلیغات','Ad cost',10000000),F('clicks','کلیک','Clicks',5000),
   F('conv','تبدیل','Conversions',200),F('value','ارزش هر تبدیل','Value / conversion',300000)],
  run:v=>{const cpc=v.clicks?v.cost/v.clicks:0,cpa=v.conv?v.cost/v.conv:0;
   return{cards:[['CPC',money(cpc)],
     [fa('هزینه هر تبدیل (CPA)','Cost / conversion'),money(cpa)],
     [fa('نرخ تبدیل کلیک','Click conversion rate'),pct(v.clicks?v.conv/v.clicks*100:0)],
     [fa('درآمد','Revenue'),money(v.conv*v.value)],
     ['ROAS',v.cost?fmt(v.conv*v.value/v.cost,2)+'×':'—'],
     [fa('سود','Profit'),money(v.conv*v.value-v.cost)]],
    bars:[['CPC',cpc,money(cpc)],['CPA',cpa,money(cpa),'#e39a2d']],
    formula:'CPC = cost / clicks · CPA = cost / conversions'};}},
 'freelance-rate-calculator':{tip:['درآمد دلخواه ماهانه رو بده؛ نرخ ساعتی و روزانه لازم رو بگیر.','Enter desired monthly income; get the hourly and day rate you need.'],
  fields:[F('monthly','درآمد خالص دلخواه ماهانه','Desired net / month',60000000),
   F('hpw','ساعت قابل فروش در هفته','Billable hours / week',25),
   F('expenses','هزینه‌های ماهانه','Monthly expenses',8000000),
   F('tax','مالیات و بیمه ٪','Tax & insurance %',15),
   F('off','هفته مرخصی سال','Weeks off / year',4)],
  run:v=>{const weeksYear=52-v.off,hoursMonth=v.hpw*weeksYear/12;
   const grossNeeded=(v.monthly+v.expenses)/(1-v.tax/100);
   const hourly=hoursMonth?grossNeeded/hoursMonth:0;
   return{cards:[[fa('نرخ ساعتی لازم','Required hourly rate'),money(hourly)],
     [fa('نرخ روزانه (۸ ساعت)','Day rate (8h)'),money(hourly*8)],
     [fa('نرخ پروژه یک‌هفته‌ای','One-week project'),money(hourly*v.hpw)],
     [fa('درآمد ناخالص ماهانه لازم','Gross needed / month'),money(grossNeeded)],
     [fa('ساعت قابل فروش ماهانه','Billable hours / month'),fmt(hoursMonth,1)],
     [fa('درآمد سالانه خالص','Net yearly'),money(v.monthly*12)]],
    bars:[[fa('درآمد خالص','Net income'),v.monthly,money(v.monthly),'#12804a'],
     [fa('هزینه‌ها','Expenses'),v.expenses,money(v.expenses),'#e39a2d'],
     [fa('مالیات','Tax'),grossNeeded*v.tax/100,money(grossNeeded*v.tax/100),'#d4291b']],
    formula:'hourly = (net + expenses) / (1 − tax%) / billable hours'};}}};
function bizCalc(body,tool){
 const cfg=CALCS[tool.id];
 const ui=shell(body,tool,CAT_B(),L==='fa'?cfg.tip[0]:cfg.tip[1],
  railBtns([['calc','🧮',fa('محاسبه','Calculate')]],'calc'),
  `<button class="jk-btn block" data-copy>${fa('کپی نتیجه','Copy result')}</button>
   <p class="jk-hint" dir="ltr">${esc(cfg===CALCS['break-even-calculator']?'':'' )}</p>
   <div data-formula class="jk-out mono" dir="ltr" style="min-height:0"></div>`,
  `<div class="jk-grid2">${cfg.fields.map(f=>field(f.label(),numIn(f.k,f.v,f.step))).join('')}</div>
   <div data-out></div><canvas class="jk-canvas" data-chart width="900" height="360" hidden></canvas>`);
 function draw(){const raw=vals(body),v={};
  cfg.fields.forEach(f=>v[f.k]=num(raw[f.k],f.v));
  const r=cfg.run(v);
  $(body,'[data-out]').innerHTML=cards(r.cards)+(r.bars?bars(r.bars):'');
  $(body,'[data-formula]').textContent=r.formula||'';
  const cv=$(body,'[data-chart]');
  if(r.chart){cv.hidden=false;const g=cv.getContext('2d'),c=r.chart;
   g.clearRect(0,0,900,360);const maxX=Math.max(c.units,c.be*1.4,10);
   const maxY=Math.max(c.price*maxX,c.fixed+c.varc*maxX,1);
   const X=x=>50+x/maxX*820,Y=y=>330-y/maxY*300;
   g.strokeStyle='#c9c4b8';g.beginPath();g.moveTo(50,20);g.lineTo(50,330);g.lineTo(880,330);g.stroke();
   const line=(fn,col,label)=>{g.strokeStyle=col;g.lineWidth=3;g.beginPath();
    g.moveTo(X(0),Y(fn(0)));g.lineTo(X(maxX),Y(fn(maxX)));g.stroke();
    g.fillStyle=col;g.font='700 15px system-ui';g.fillText(label,X(maxX)-90,Y(fn(maxX))-8);};
   line(x=>c.price*x,'#12804a',fa('درآمد','Revenue'));
   line(x=>c.fixed+c.varc*x,'#d4291b',fa('هزینه کل','Total cost'));
   if(isFinite(c.be)){g.strokeStyle='#3554f5';g.setLineDash([6,5]);g.beginPath();
    g.moveTo(X(c.be),330);g.lineTo(X(c.be),Y(c.price*c.be));g.stroke();g.setLineDash([]);
    g.fillStyle='#3554f5';g.fillText('● '+fmt(Math.ceil(c.be),0),X(c.be)-14,Y(c.price*c.be)-10);}}
  else cv.hidden=true;
  ui.status(r.cards[0][0]+': '+r.cards[0][1]);
  return r;}
 bindInputs(body,draw);draw();
 const resultText=()=>{const r=draw();
  return tool.title+'\n'+r.cards.map(c=>c[0]+': '+c[1]).join('\n');};
 $(body,'[data-copy]').onclick=()=>copy(resultText());
 ui.onExport(()=>copy(resultText()));ui.onSave(()=>copy(resultText()));
}
function invoiceHours(body,tool){
 const ui=shell(body,tool,CAT_B(),fa('هر ردیف: شرح و ساعت. نرخ ساعتی رو بده؛ صورت‌حساب آماده‌ست.','One row per entry: description and hours. Add your rate; the invoice is ready.'),
  railBtns([['sheet','🕘',fa('تایم‌شیت','Timesheet')]],'sheet'),
  `${field(fa('نرخ ساعتی','Hourly rate'),numIn('rate',500000))}
   ${field(fa('مالیات ٪','Tax %'),numIn('tax',10))}
   ${field(fa('تخفیف ٪','Discount %'),numIn('disc',0))}
   ${field(fa('مشتری','Client'),txtIn('client',''))}
   <button class="jk-btn block" data-print>🖨 ${fa('چاپ / PDF','Print / PDF')}</button>
   <button class="jk-btn block ghost" data-csv>CSV</button>`,
  `${field(fa('ردیف‌ها — شرح، ساعت (هر خط یکی)','Entries — description, hours (one per line)'),
    `<textarea class="jk-area" data-f="rows" rows="7">${fa('طراحی صفحه اصلی','Homepage design')}, 6
${fa('جلسه با مشتری','Client meeting')}, 1.5
${fa('اصلاحات','Revisions')}, 2.25</textarea>`)}
   <div data-out></div>`);
 function parse(){return String(vals(body).rows||'').split('\n').map(l=>l.trim()).filter(Boolean)
  .map(l=>{const m=l.match(/^(.*?)[,،\t]\s*([\d۰-۹.٫]+)\s*$/);
   return m?{d:m[1].trim(),h:num(m[2])}:{d:l,h:0};});}
 function draw(){const v=vals(body),rate=num(v.rate),rows=parse();
  const hours=rows.reduce((a,r)=>a+r.h,0),sub=hours*rate;
  const disc=sub*num(v.disc)/100,tax=(sub-disc)*num(v.tax)/100,total=sub-disc+tax;
  $(body,'[data-out]').innerHTML=`<div class="jk-tablewrap"><table class="jk-table">
   <thead><tr><th>${fa('شرح','Description')}</th><th>${fa('ساعت','Hours')}</th><th>${fa('مبلغ','Amount')}</th></tr></thead>
   <tbody>${rows.map(r=>`<tr><td>${esc(r.d)}</td><td>${fmt(r.h,2)}</td><td>${money(r.h*rate)}</td></tr>`).join('')}</tbody></table></div>`
   +cards([[fa('مجموع ساعت','Total hours'),fmt(hours,2)+' h'],
    [fa('جمع جزء','Subtotal'),money(sub)],[fa('مالیات','Tax'),money(tax)],
    [fa('جمع کل','Total due'),money(total)]])
   +bars(rows.map(r=>[r.d,r.h,fmt(r.h,2)+' h']));
  ui.status(fmt(hours,2)+' h · '+money(total));
  return{rows,hours,total};}
 bindInputs(body,draw);draw();
 $(body,'[data-csv]').onclick=()=>{const{rows}=draw(),rate=num(vals(body).rate);
  dlText('\ufeffdescription,hours,amount\n'+rows.map(r=>`"${r.d.replace(/"/g,'""')}",${r.h},${r.h*rate}`).join('\n'),
   'anjamino-timesheet.csv','text/csv;charset=utf-8');};
 $(body,'[data-print]').onclick=()=>{const{rows,hours,total}=draw(),v=vals(body);
  const html=`<html dir="${L==='fa'?'rtl':'ltr'}"><head><meta charset="utf-8"><title>Invoice</title>
   <style>body{font-family:system-ui;padding:32px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:start}</style></head>
   <body><h1>${fa('فاکتور خدمات','Service invoice')}</h1><p>${esc(v.client||'')}</p>
   <table><tr><th>${fa('شرح','Description')}</th><th>${fa('ساعت','Hours')}</th><th>${fa('مبلغ','Amount')}</th></tr>
   ${rows.map(r=>`<tr><td>${esc(r.d)}</td><td>${r.h}</td><td>${money(r.h*num(v.rate))}</td></tr>`).join('')}</table>
   <h2>${fa('جمع کل','Total')}: ${money(total)} (${fmt(hours,2)} h)</h2>
   </body></html>`;
  if(CTX&&CTX.tg){dlText(html,'anjamino-invoice.html','text/html;charset=utf-8');return;}
  const w=window.open('','_blank');
  if(!w){dlText(html,'anjamino-invoice.html','text/html;charset=utf-8');return;}
  w.document.write(html+'<script>print()<\/script>');w.document.close();};
 ui.onExport(()=>$(body,'[data-print]').click());
 ui.onSave(()=>{const{hours,total}=draw();copy(fmt(hours,2)+' h · '+money(total));});
}

/* ================= Social image editor ================= */
const SOCIAL_SIZES={
 'instagram-post-image':['Instagram Post',1080,1080],
 'instagram-story-image':['Instagram Story',1080,1920],
 'x-post-image':['X / Twitter Post',1600,900],
 'x-header-image':['X / Twitter Header',1500,500],
 'linkedin-post-image':['LinkedIn Post',1200,627],
 'linkedin-banner-image':['LinkedIn Banner',1584,396],
 'youtube-thumbnail-image':['YouTube Thumbnail',1280,720],
 'youtube-banner-image':['YouTube Banner',2560,1440],
 'og-image-maker':['Open Graph',1200,630]};
const ALL_SIZES=[['Instagram Post',1080,1080],['Instagram Portrait',1080,1350],
 ['Instagram Story / Reels',1080,1920],['X Post',1600,900],['X Header',1500,500],
 ['LinkedIn Post',1200,627],['LinkedIn Banner',1584,396],['YouTube Thumbnail',1280,720],
 ['YouTube Banner',2560,1440],['Open Graph',1200,630],['Facebook Post',1200,630],
 ['Facebook Cover',1640,924],['Pinterest Pin',1000,1500],['TikTok',1080,1920],
 ['Telegram Post',1280,720],['Square 1:1',1080,1080]];
const GRADIENTS=[['#3554f5','#8b5cf6'],['#0b4f5c','#12804a'],['#d4291b','#e39a2d'],
 ['#111827','#3554f5'],['#ec4899','#f6dc84'],['#0f766e','#38bdf8']];
function socialImage(body,tool,mode){
 const fixed=SOCIAL_SIZES[tool.id];
 let W=fixed?fixed[1]:1080,H=fixed?fixed[2]:1080,img=null,imgName='image';
 const ui=shell(body,tool,CAT_S(),mode==='resize'
   ?fa('عکس رو انتخاب کن و اندازه مقصد رو بزن؛ بدون کشیدگی، با پس‌زمینه تار یا رنگی.','Pick an image and a target size; no stretching, with a blurred or color backdrop.')
   :fa('اندازه پلتفرم رو انتخاب کن، متن و پس‌زمینه رو بچین و PNG دقیق همون اندازه بگیر.','Pick a platform size, lay out text and background, export a PNG at exactly that size.'),
  railBtns([['design','🎨',fa('طراحی','Design')],['photo','🖼',fa('عکس','Photo')],['sizes','📐',fa('اندازه‌ها','Sizes')]],'design'),
  `${field(fa('اندازه خروجی','Output size'),`<select class="jk-input" data-size>
     ${ALL_SIZES.map(([l,w,h])=>`<option value="${w}x${h}" ${w===W&&h===H?'selected':''}>${l} · ${w}×${h}</option>`).join('')}
     <option value="custom">${fa('سفارشی','Custom')}</option></select>`)}
   <div class="jk-grid2">${field(fa('پهنا','Width'),numIn('cw',W))}${field(fa('ارتفاع','Height'),numIn('ch',H))}</div>
   <h3>${fa('پس‌زمینه','Background')}</h3>
   <div class="jk-presets">${GRADIENTS.map(([a,b],i)=>
     `<button data-grad="${i}" style="background:linear-gradient(135deg,${a},${b})" title="${a} → ${b}"></button>`).join('')}</div>
   <div class="jk-grid2">${field(fa('رنگ ۱','Color 1'),'<input type="color" data-f="bg1" value="#3554f5">')}
    ${field(fa('رنگ ۲','Color 2'),'<input type="color" data-f="bg2" value="#8b5cf6">')}</div>
   ${field(fa('زاویه گرادیان','Gradient angle'),'<input type="range" min="0" max="360" value="135" data-f="angle" style="width:100%">')}
   <label class="jk-check"><input type="checkbox" data-f="solid"> ${fa('رنگ یکدست','Solid color')}</label>
   <button class="jk-btn block primary" data-exportpng>⬇ PNG <span data-dims dir="ltr"></span></button>`,
  `<div class="jk-drop" data-drop><div class="jk-drop-ico">🖼</div>
    <p>${fa('عکس رو اینجا بنداز یا انتخاب کن (اختیاری)','Drop an image here or choose one (optional)')}</p>
    <button class="jk-btn primary" data-pick>${fa('انتخاب عکس','Choose image')}</button>
    <input type="file" hidden accept="image/*"></div>
   <div style="display:flex;justify-content:center;padding:12px">
    <canvas class="jk-canvas" data-cv style="max-height:520px"></canvas></div>
   <div class="jk-grid2">
    ${field(fa('تیتر','Headline'),txtIn('head',fa('تیتر تو اینجا','Your headline here')))}
    ${field(fa('زیرتیتر','Subtext'),txtIn('sub',fa('توضیح کوتاه','A short supporting line')))}
    ${field(fa('رنگ متن','Text color'),'<input type="color" data-f="fg" value="#ffffff">')}
    ${field(fa('اندازه تیتر','Headline size'),'<input type="range" min="20" max="220" value="84" data-f="fs" style="width:100%">')}
    ${field(fa('چیدمان متن','Text align'),`<select class="jk-input" data-f="align">
      <option value="center">${fa('وسط','Center')}</option><option value="start">${fa('شروع','Start')}</option>
      <option value="end">${fa('پایان','End')}</option></select>`)}
    ${field(fa('جای متن','Text position'),`<select class="jk-input" data-f="pos">
      <option value="middle">${fa('وسط','Middle')}</option><option value="top">${fa('بالا','Top')}</option>
      <option value="bottom">${fa('پایین','Bottom')}</option></select>`)}
    ${field(fa('برازش عکس','Photo fit'),`<select class="jk-input" data-f="fit">
      <option value="cover">${fa('پرکردن (برش)','Cover (crop)')}</option>
      <option value="contain">${fa('کامل دیده شود','Contain (fit)')}</option>
      <option value="blur">${fa('کامل + پس‌زمینه تار','Contain + blurred backdrop')}</option>
      <option value="fill">${fa('کشیدن','Stretch')}</option></select>`)}
    ${field(fa('زوم عکس ٪','Photo zoom %'),'<input type="range" min="50" max="250" value="100" data-f="zoom" style="width:100%">')}
    ${field(fa('جابه‌جایی افقی عکس','Photo offset X'),'<input type="range" min="-50" max="50" value="0" data-f="ox" style="width:100%">')}
    ${field(fa('جابه‌جایی عمودی عکس','Photo offset Y'),'<input type="range" min="-50" max="50" value="0" data-f="oy" style="width:100%">')}
    ${field(fa('تیرگی روی عکس ٪','Photo dark overlay %'),'<input type="range" min="0" max="80" value="25" data-f="overlay" style="width:100%">')}
   </div><div data-safe></div>`);
 const cv=$(body,'[data-cv]');
 function wrapText(g,text,maxW){const words=String(text||'').split(/\s+/).filter(Boolean);
  const lines=[];let line='';
  words.forEach(w=>{const t=line?line+' '+w:w;
   if(g.measureText(t).width>maxW&&line){lines.push(line);line=w;}else line=t;});
  if(line)lines.push(line);return lines;}
 function draw(){const v=vals(body);cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  if(v.solid){g.fillStyle=v.bg1;g.fillRect(0,0,W,H);}
  else{const a=num(v.angle,135)*Math.PI/180;
   const gr=g.createLinearGradient(W/2-Math.cos(a)*W/2,H/2-Math.sin(a)*H/2,
    W/2+Math.cos(a)*W/2,H/2+Math.sin(a)*H/2);
   gr.addColorStop(0,v.bg1);gr.addColorStop(1,v.bg2);g.fillStyle=gr;g.fillRect(0,0,W,H);}
  if(img){const zoom=num(v.zoom,100)/100,ox=num(v.ox)/100*W,oy=num(v.oy)/100*H;
   const drawFit=(fit,blur)=>{let s;
    if(fit==='fill'){g.drawImage(img,0,0,W,H);return;}
    s=fit==='cover'?Math.max(W/img.width,H/img.height):Math.min(W/img.width,H/img.height);
    s*=zoom;const w=img.width*s,h=img.height*s;
    g.save();if(blur)g.filter='blur(40px) brightness(.8)';
    g.drawImage(img,(W-w)/2+ox,(H-h)/2+oy,w,h);g.restore();};
   if(v.fit==='blur'){drawFit('cover',true);drawFit('contain',false);}
   else drawFit(v.fit,false);
   if(num(v.overlay)>0){g.fillStyle=`rgba(0,0,0,${num(v.overlay)/100})`;g.fillRect(0,0,W,H);}}
  const fs=num(v.fs,84),pad=W*0.08;
  g.fillStyle=v.fg;g.textBaseline='middle';
  g.textAlign=v.align==='center'?'center':(L==='fa'?(v.align==='start'?'right':'left'):(v.align==='start'?'left':'right'));
  const tx=v.align==='center'?W/2:v.align==='start'?(L==='fa'?W-pad:pad):(L==='fa'?pad:W-pad);
  g.font=`800 ${fs}px Inter, Vazirmatn, system-ui, sans-serif`;
  const headLines=wrapText(g,v.head,W-pad*2);
  g.font=`500 ${Math.max(18,fs*0.42)}px Inter, Vazirmatn, system-ui, sans-serif`;
  const subLines=wrapText(g,v.sub,W-pad*2);
  const blockH=headLines.length*fs*1.25+subLines.length*fs*0.55;
  let y=v.pos==='top'?pad+blockH/2:v.pos==='bottom'?H-pad-blockH/2:H/2;
  y-=blockH/2;
  g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=img?18:0;g.shadowOffsetY=2;
  g.font=`800 ${fs}px Inter, Vazirmatn, system-ui, sans-serif`;
  headLines.forEach(l=>{y+=fs*0.625;g.fillText(l,tx,y);y+=fs*0.625;});
  g.font=`500 ${Math.max(18,fs*0.42)}px Inter, Vazirmatn, system-ui, sans-serif`;
  subLines.forEach(l=>{y+=fs*0.275;g.fillText(l,tx,y);y+=fs*0.275;});
  g.shadowBlur=0;
  $(body,'[data-dims]').textContent=W+'×'+H;
  $(body,'[data-safe]').innerHTML=tool.id==='youtube-banner-image'
   ?`<p class="jk-hint">⚠️ ${fa('ناحیه امن یوتیوب وسط بنره (۱۲۳۵×۳۳۸)؛ متن مهم رو وسط نگه دار.','YouTube safe area is the center (1235×338); keep key text centered.')}</p>`:'';
  ui.status(W+'×'+H+' px'+(img?' · '+imgName:''));}
 const drop=$(body,'[data-drop]'),fileIn=$(drop,'input[type=file]');
 function loadFile(f){if(!f)return;const url=URL.createObjectURL(f);
  const im=new Image();im.onload=()=>{img=im;imgName=f.name;draw();};im.src=url;}
 $(drop,'[data-pick]').onclick=e=>{e.stopPropagation();fileIn.click();};
 drop.onclick=()=>fileIn.click();
 fileIn.onchange=()=>loadFile(fileIn.files[0]);
 ['dragover','dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();
  drop.classList.toggle('over',ev==='dragover');
  if(ev==='drop')loadFile(e.dataTransfer.files[0]);}));
 $(body,'[data-size]').onchange=e=>{if(e.target.value!=='custom'){
   const[w,h]=e.target.value.split('x');W=+w;H=+h;
   $(body,'[data-f=cw]').value=W;$(body,'[data-f=ch]').value=H;}draw();};
 $$(body,'[data-grad]').forEach(b=>b.onclick=()=>{const[a,c]=GRADIENTS[+b.dataset.grad];
  $(body,'[data-f=bg1]').value=a;$(body,'[data-f=bg2]').value=c;
  $(body,'[data-f=solid]').checked=false;draw();});
 $$(body,'[data-f]').forEach(e=>{e.oninput=()=>{if(e.dataset.f==='cw'||e.dataset.f==='ch'){
   W=Math.max(16,Math.min(8000,num($(body,'[data-f=cw]').value,W)));
   H=Math.max(16,Math.min(8000,num($(body,'[data-f=ch]').value,H)));
   $(body,'[data-size]').value='custom';}draw();};e.onchange=e.oninput;});
 bindRail(body,()=>{});
 const exportPng=()=>cv.toBlob(b=>dl(b,'anjamino-'+tool.id+'-'+W+'x'+H+'.png'));
 $(body,'[data-exportpng]').onclick=exportPng;
 draw();ui.onExport(exportPng);ui.onSave(exportPng);
}
function profilePicture(body,tool){
 let img=null;
 const ui=shell(body,tool,CAT_S(),fa('عکس رو بنداز، زوم و جابه‌جایی رو تنظیم کن، قاب دایره‌ای بگیر و خروجی بده.','Drop a photo, adjust zoom and position, add a ring and export.'),
  railBtns([['photo','👤',fa('عکس پروفایل','Profile')],['avatar','🔤',fa('حرفی','Initials')]],'photo'),
  `${field(fa('اندازه خروجی','Output size'),`<select class="jk-input" data-f="size">
     <option value="400">400×400</option><option value="800" selected>800×800</option>
     <option value="1080">1080×1080</option></select>`)}
   <label class="jk-check"><input type="checkbox" data-f="circle" checked> ${fa('برش دایره‌ای (شفاف)','Circular crop (transparent)')}</label>
   ${field(fa('رنگ حلقه','Ring color'),'<input type="color" data-f="ring" value="#f6dc84">')}
   ${field(fa('ضخامت حلقه','Ring width'),'<input type="range" min="0" max="60" value="18" data-f="ringW" style="width:100%">')}
   ${field(fa('رنگ پس‌زمینه','Background'),'<input type="color" data-f="bg" value="#3554f5">')}
   <button class="jk-btn block primary" data-exportpng>⬇ PNG</button>`,
  `<div class="jk-drop" data-drop><div class="jk-drop-ico">👤</div>
    <p>${fa('عکس رو اینجا بنداز یا انتخاب کن','Drop a photo here or choose one')}</p>
    <button class="jk-btn primary" data-pick>${fa('انتخاب عکس','Choose photo')}</button>
    <input type="file" hidden accept="image/*"></div>
   <div style="display:flex;justify-content:center;padding:12px">
    <canvas class="jk-canvas" data-cv width="800" height="800" style="max-width:min(420px,90%);border-radius:50%"></canvas></div>
   <div class="jk-grid2">
    ${field(fa('نام (برای آواتار حرفی)','Name (initials avatar)'),txtIn('name','Anjamino'))}
    ${field(fa('زوم ٪','Zoom %'),'<input type="range" min="50" max="300" value="100" data-f="zoom" style="width:100%">')}
    ${field(fa('جابه‌جایی افقی','Offset X'),'<input type="range" min="-50" max="50" value="0" data-f="ox" style="width:100%">')}
    ${field(fa('جابه‌جایی عمودی','Offset Y'),'<input type="range" min="-50" max="50" value="0" data-f="oy" style="width:100%">')}
    ${field(fa('روشنایی ٪','Brightness %'),'<input type="range" min="50" max="150" value="100" data-f="bright" style="width:100%">')}
    ${field(fa('کنتراست ٪','Contrast %'),'<input type="range" min="50" max="150" value="100" data-f="contrast" style="width:100%">')}
   </div>`);
 const cv=$(body,'[data-cv]');
 function draw(){const v=vals(body),S=num(v.size,800);
  cv.width=S;cv.height=S;const g=cv.getContext('2d');
  g.clearRect(0,0,S,S);g.save();
  if(v.circle){g.beginPath();g.arc(S/2,S/2,S/2,0,Math.PI*2);g.clip();}
  g.fillStyle=v.bg;g.fillRect(0,0,S,S);
  if(img){const s=Math.max(S/img.width,S/img.height)*num(v.zoom,100)/100;
   const w=img.width*s,h=img.height*s;
   g.filter=`brightness(${num(v.bright,100)}%) contrast(${num(v.contrast,100)}%)`;
   g.drawImage(img,(S-w)/2+num(v.ox)/100*S,(S-h)/2+num(v.oy)/100*S,w,h);g.filter='none';}
  else{const initials=String(v.name||'A').trim().split(/\s+/).slice(0,2)
    .map(x=>x[0]).join('').toUpperCase()||'A';
   g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
   g.font=`800 ${S*0.38}px Inter, Vazirmatn, system-ui, sans-serif`;
   g.fillText(initials,S/2,S/2+S*0.02);}
  g.restore();
  const rw=num(v.ringW);
  if(rw>0){g.strokeStyle=v.ring;g.lineWidth=rw*(S/800);
   g.beginPath();
   if(v.circle)g.arc(S/2,S/2,S/2-g.lineWidth/2,0,Math.PI*2);
   else g.rect(g.lineWidth/2,g.lineWidth/2,S-g.lineWidth,S-g.lineWidth);
   g.stroke();}
  cv.style.borderRadius=v.circle?'50%':'12px';
  ui.status(S+'×'+S+' px');}
 const drop=$(body,'[data-drop]'),fileIn=$(drop,'input[type=file]');
 function loadFile(f){if(!f)return;const im=new Image();
  im.onload=()=>{img=im;draw();};im.src=URL.createObjectURL(f);}
 $(drop,'[data-pick]').onclick=e=>{e.stopPropagation();fileIn.click();};
 drop.onclick=()=>fileIn.click();fileIn.onchange=()=>loadFile(fileIn.files[0]);
 ['dragover','dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();
  if(ev==='drop')loadFile(e.dataTransfer.files[0]);}));
 bindInputs(body,draw);
 const exportPng=()=>cv.toBlob(b=>dl(b,'anjamino-profile-'+cv.width+'.png'));
 $(body,'[data-exportpng]').onclick=exportPng;
 draw();ui.onExport(exportPng);ui.onSave(exportPng);
}

/* ================= Social text tools ================= */
const countAll=s=>({chars:[...s].length,
 words:s.trim()?s.trim().split(/\s+/).length:0,
 lines:s?s.split('\n').length:0,
 hashtags:(s.match(/#[\p{L}\p{N}_]+/gu)||[]).length,
 mentions:(s.match(/@[\p{L}\p{N}_.]+/gu)||[]).length,
 links:(s.match(/https?:\/\/\S+/g)||[]).length,
 emoji:(s.match(/\p{Extended_Pictographic}/gu)||[]).length});
const xWeighted=s=>[...s.replace(/https?:\/\/\S+/g,'x'.repeat(23))].length;
function charCounter(body,tool){
 const LIMITS=[['X / Twitter',280],['Threads',500],['Instagram caption',2200],
  ['Instagram bio',150],['TikTok caption',2200],['LinkedIn post',3000],
  ['YouTube title',100],['YouTube description',5000],['Telegram message',4096],
  ['Facebook post',63206]];
 const ui=shell(body,tool,CAT_S(),fa('متن رو بنویس؛ سقف هر پلتفرم زنده نشون داده می‌شه.','Type your text; every platform limit updates live.'),
  railBtns([['count','🔢',fa('شمارش','Count')]],'count'),
  `<button class="jk-btn block" data-copy>${fa('کپی متن','Copy text')}</button>
   <button class="jk-btn block ghost" data-clear>${fa('پاک‌کردن','Clear')}</button>
   <div data-stats></div>`,
  `<textarea class="jk-area" data-f="text" rows="8" placeholder="${fa('متنت رو اینجا بنویس…','Type your text here…')}"></textarea>
   <div data-limits style="margin-top:12px"></div>`);
 function draw(){const s=vals(body).text||'',c=countAll(s),xw=xWeighted(s);
  $(body,'[data-stats]').innerHTML=cards([
   [fa('نویسه','Characters'),fmt(c.chars,0)],[fa('کلمه','Words'),fmt(c.words,0)],
   [fa('خط','Lines'),fmt(c.lines,0)],[fa('هشتگ','Hashtags'),fmt(c.hashtags,0)],
   [fa('منشن','Mentions'),fmt(c.mentions,0)],[fa('لینک','Links'),fmt(c.links,0)],
   [fa('ایموجی','Emoji'),fmt(c.emoji,0)],
   [fa('شمارش وزنی X','X weighted'),fmt(xw,0),fa('لینک = ۲۳ نویسه','links count as 23')]]);
  $(body,'[data-limits]').innerHTML=LIMITS.map(([name,lim])=>{
   const used=name.startsWith('X ')?xw:c.chars,over=used>lim;
   return `<div style="margin:9px 0"><div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px">
    <span>${over?'🔴':'🟢'} ${esc(name)}</span><b dir="ltr">${fmt(used,0)} / ${fmt(lim,0)}${over?' · +'+fmt(used-lim,0):''}</b></div>
    <div style="height:10px;border-radius:99px;background:var(--surface-2);overflow:hidden">
    <div style="height:100%;width:${Math.min(100,used/lim*100)}%;background:${over?'#d4291b':used/lim>.85?'#e39a2d':'#12804a'}"></div></div></div>`;}).join('');
  ui.status(fmt(c.chars,0)+' '+fa('نویسه','chars'));}
 bindInputs(body,draw);draw();
 $(body,'[data-copy]').onclick=()=>copy(vals(body).text||'');
 $(body,'[data-clear]').onclick=()=>{$(body,'[data-f=text]').value='';draw();};
 ui.onExport(()=>copy(vals(body).text||''));ui.onSave(()=>copy(vals(body).text||''));
}
function captionFormatter(body,tool){
 const ui=shell(body,tool,CAT_S(),fa('کپشن و هشتگ‌ها رو جدا بنویس؛ خروجی آماده اینستاگرام با فاصله تمیز بگیر.','Write caption and hashtags separately; get a clean Instagram-ready output.'),
  railBtns([['caption','✍',fa('کپشن','Caption')]],'caption'),
  `${field(fa('فاصله قبل هشتگ‌ها','Gap before hashtags'),`<select class="jk-input" data-f="gap">
     <option value="dots">${fa('نقطه‌ها (۵ خط)','Dots (5 lines)')}</option>
     <option value="blank">${fa('خط خالی','Blank lines')}</option>
     <option value="none">${fa('بدون فاصله','No gap')}</option>
     <option value="comment">${fa('هشتگ در کامنت اول','Hashtags as first comment')}</option></select>`)}
   <label class="jk-check"><input type="checkbox" data-f="ctaOn" checked> ${fa('خط دعوت به اقدام','Call-to-action line')}</label>
   <button class="jk-btn block primary" data-copy>${fa('کپی کپشن نهایی','Copy final caption')}</button>
   <button class="jk-btn block" data-copytags>${fa('کپی فقط هشتگ‌ها','Copy hashtags only')}</button>
   <div data-stats></div>`,
  `${field(fa('متن کپشن','Caption text'),
    `<textarea class="jk-area" data-f="text" rows="6" dir="auto">${fa('امروز یه چیز جدید یاد گرفتیم ✨','Something new today ✨')}</textarea>`)}
   ${field(fa('دعوت به اقدام','Call to action'),txtIn('cta',fa('نظرتو توی کامنت بنویس 👇','Tell me in the comments 👇')))}
   ${field(fa('هشتگ‌ها (با فاصله یا کاما)','Hashtags (space or comma separated)'),
    `<input class="jk-input" data-f="tags" dir="auto" value="anjamino tools productivity">`)}
   <h3>${fa('پیش‌نمایش','Preview')}</h3><div class="jk-out" data-out></div>
   <div data-comment></div>`);
 function tags(){return String(vals(body).tags||'').split(/[\s,،]+/).filter(Boolean)
  .map(t=>'#'+t.replace(/^#+/,'')).filter((t,i,a)=>a.indexOf(t)===i);}
 function build(){const v=vals(body),tg=tags().join(' ');
  let out=String(v.text||'').trim();
  if(v.ctaOn&&v.cta)out+='\n\n'+v.cta.trim();
  if(v.gap==='dots')out+='\n.\n.\n.\n.\n.\n'+tg;
  else if(v.gap==='blank')out+='\n\n\n'+tg;
  else if(v.gap==='none')out+='\n'+tg;
  return{out,tg};}
 /* Display-only: isolate each #tag so RTL bidi cannot move the # to the
    end of a Persian tag or reverse the tag order. Copied text is raw. */
 const isoTags=s=>esc(s).replace(/#[\p{L}\p{N}_]+/gu,m=>`<bdi>${m}</bdi>`);
 function draw(){const{out,tg}=build(),v=vals(body),c=countAll(out);
  $(body,'[data-out]').innerHTML=isoTags(out);
  $(body,'[data-comment]').innerHTML=v.gap==='comment'
   ?`<h3>${fa('کامنت اول','First comment')}</h3><div class="jk-out" style="min-height:0">${isoTags(tg)}</div>`:'';
  $(body,'[data-stats]').innerHTML=cards([
   [fa('نویسه کپشن','Caption chars'),fmt(c.chars,0)+' / '+fmt(2200,0)],
   [fa('هشتگ','Hashtags'),fmt(tags().length,0)+' / '+fmt(30,0),
    tags().length>30?'⚠️ '+fa('بیش از سقف اینستاگرام','Over Instagram limit'):'']]);
  ui.status(fmt(c.chars,0)+' '+fa('نویسه','chars'));}
 bindInputs(body,draw);draw();
 $(body,'[data-copy]').onclick=()=>copy(build().out);
 $(body,'[data-copytags]').onclick=()=>copy(build().tg);
 ui.onExport(()=>copy(build().out));ui.onSave(()=>copy(build().out));
}
function lineBreakFormatter(body,tool){
 const INV='\u2800';
 const ui=shell(body,tool,CAT_S(),fa('پاراگراف‌ها رو با خط خالی جدا کن؛ خروجی با فاصله نامرئی برای اینستاگرام آماده‌ست.','Separate paragraphs with blank lines; output uses invisible spacers for Instagram.'),
  railBtns([['breaks','¶',fa('خط‌ها','Line breaks')]],'breaks'),
  `${field(fa('روش','Method'),`<select class="jk-input" data-f="method">
     <option value="invisible">${fa('نویسه نامرئی بین پاراگراف‌ها','Invisible char between paragraphs')}</option>
     <option value="dots">${fa('نقطه بین پاراگراف‌ها','Dot between paragraphs')}</option>
     <option value="clean">${fa('فقط مرتب‌سازی فاصله‌ها','Just clean up spacing')}</option></select>`)}
   <button class="jk-btn block primary" data-copy>${fa('کپی خروجی','Copy output')}</button>
   <div data-stats></div>`,
  `<textarea class="jk-area" data-f="text" rows="9" placeholder="${fa('پاراگراف اول…\n\nپاراگراف دوم…','First paragraph…\n\nSecond paragraph…')}">${fa('پاراگراف اول اینجاست.','First paragraph here.')}\n\n${fa('پاراگراف دوم، بعد از یک خط خالی.','Second paragraph, after a blank line.')}\n\n${fa('و پاراگراف سوم ✨','And a third one ✨')}</textarea>
   <h3>${fa('پیش‌نمایش خروجی','Output preview')}</h3>
   <div class="jk-out" data-out></div>
   <p class="jk-hint">${fa('نویسه نامرئی در پیش‌نمایش دیده نمی‌شه ولی فاصله پاراگراف‌ها رو توی اینستاگرام حفظ می‌کنه.','The invisible character does not show, but it preserves paragraph spacing on Instagram.')}</p>`);
 function build(){const v=vals(body);
  const paras=String(v.text||'').split(/\n\s*\n/).map(p=>p.replace(/[ \t]+/g,' ').trim()).filter(Boolean);
  if(v.method==='dots')return paras.join('\n.\n');
  if(v.method==='clean')return paras.join('\n\n');
  return paras.join('\n'+INV+'\n');}
 function draw(){const out=build(),c=countAll(out);
  $(body,'[data-out]').textContent=out;
  $(body,'[data-stats]').innerHTML=cards([
   [fa('پاراگراف','Paragraphs'),fmt(out?out.split(/\n/).filter(x=>x.trim()&&x.trim()!==INV&&x.trim()!=='.').length:0,0)],
   [fa('نویسه','Characters'),fmt(c.chars,0)]]);
  ui.status(fmt(c.chars,0)+' '+fa('نویسه','chars'));}
 bindInputs(body,draw);draw();
 $(body,'[data-copy]').onclick=()=>copy(build());
 ui.onExport(()=>copy(build()));ui.onSave(()=>copy(build()));
}
function hashtagFormatter(body,tool){
 const ui=shell(body,tool,CAT_S(),fa('هشتگ‌ها رو بچسبون؛ تکراری‌ها حذف و قالب‌بندی تمیز می‌شن.','Paste hashtags; duplicates are removed and formatting cleaned.'),
  railBtns([['tags','#',fa('هشتگ‌ها','Hashtags')]],'tags'),
  `${field(fa('سبک حروف','Case style'),`<select class="jk-input" data-f="case">
     <option value="keep">${fa('همان‌طور که هست','Keep as-is')}</option>
     <option value="lower">${fa('حروف کوچک','lowercase')}</option>
     <option value="camel">CamelCase</option></select>`)}
   ${field(fa('جداکننده خروجی','Output separator'),`<select class="jk-input" data-f="sep">
     <option value="space">${fa('فاصله','Space')}</option>
     <option value="newline">${fa('هر کدام یک خط','One per line')}</option>
     <option value="comma">${fa('کاما','Comma')}</option></select>`)}
   ${field(fa('حداکثر تعداد','Max count'),numIn('max',30))}
   <label class="jk-check"><input type="checkbox" data-f="sort"> ${fa('مرتب‌سازی الفبایی','Sort A–Z')}</label>
   <button class="jk-btn block primary" data-copy>${fa('کپی هشتگ‌ها','Copy hashtags')}</button>
   <div data-stats></div>`,
  `<textarea class="jk-area" data-f="text" rows="6" dir="auto" placeholder="#photo #travel, nature #Photo">anjamino #tools, productivity #Anjamino عکس #تهران</textarea>
   <h3>${fa('خروجی','Output')}</h3><div class="jk-out" data-out dir="auto"></div>
   <div data-chips style="margin-top:10px"></div>`);
 function build(){const v=vals(body);
  let tags=String(v.text||'').split(/[\s,،;]+/).filter(Boolean)
   .map(t=>t.replace(/^#+/,'').replace(/[^\p{L}\p{N}_]/gu,'')).filter(Boolean);
  const total=tags.length;
  const seen=new Set();tags=tags.filter(t=>{const k=t.toLowerCase();
   if(seen.has(k))return false;seen.add(k);return true;});
  if(v.case==='lower')tags=tags.map(t=>t.toLowerCase());
  if(v.case==='camel')tags=tags.map(t=>t.charAt(0).toUpperCase()+t.slice(1));
  if(v.sort)tags.sort((a,b)=>a.localeCompare(b));
  const max=Math.max(1,num(v.max,30)),cut=tags.slice(0,max);
  const sep=v.sep==='newline'?'\n':v.sep==='comma'?', ':' ';
  return{out:cut.map(t=>'#'+t).join(sep),tags:cut,total,unique:tags.length};}
 function draw(){const r=build();
  /* Isolate each #tag for display; copied output stays raw. */
  $(body,'[data-out]').innerHTML=esc(r.out).replace(/#[\p{L}\p{N}_]+/gu,m=>`<bdi>${m}</bdi>`);
  $(body,'[data-chips]').innerHTML=r.tags.map(t=>
   `<span class="jk-local" style="display:inline-block;margin:3px"><bdi>#${esc(t)}</bdi></span>`).join('');
  $(body,'[data-stats]').innerHTML=cards([
   [fa('هشتگ نهایی','Final hashtags'),fmt(r.tags.length,0)],
   [fa('تکراری حذف‌شده','Duplicates removed'),fmt(r.total-r.unique,0)],
   [fa('نویسه خروجی','Output chars'),fmt([...r.out].length,0)]]);
  ui.status(fmt(r.tags.length,0)+' #');}
 bindInputs(body,draw);draw();
 $(body,'[data-copy]').onclick=()=>copy(build().out);
 ui.onExport(()=>copy(build().out));ui.onSave(()=>copy(build().out));
}
function threadSplitter(body,tool){
 const ui=shell(body,tool,CAT_S(),fa('متن بلند رو بچسبون؛ به پست‌های شماره‌دار آماده انتشار تقسیم می‌شه.','Paste long text; it splits into numbered, ready-to-post parts.'),
  railBtns([['thread','🧵',fa('رشته','Thread')]],'thread'),
  `${field(fa('سقف هر پست','Limit per post'),`<select class="jk-input" data-f="limit">
     <option value="280">X · 280</option><option value="500">Threads · 500</option>
     <option value="2200">Instagram · 2200</option><option value="custom">${fa('سفارشی','Custom')}</option></select>`)}
   ${field(fa('سقف سفارشی','Custom limit'),numIn('custom',280))}
   ${field(fa('شماره‌گذاری','Numbering'),`<select class="jk-input" data-f="num">
     <option value="slash">1/n</option><option value="paren">(1)</option>
     <option value="emoji">🧵 1</option><option value="none">${fa('بدون شماره','None')}</option></select>`)}
   <button class="jk-btn block primary" data-copyall>${fa('کپی همه','Copy all')}</button>
   <div data-stats></div>`,
  `<textarea class="jk-area" data-f="text" rows="9" placeholder="${fa('متن بلندت رو اینجا بچسبون…','Paste your long text here…')}"></textarea>
   <div data-parts style="margin-top:12px"></div>`);
 function split(){const v=vals(body);
  const limit=v.limit==='custom'?Math.max(20,num(v.custom,280)):num(v.limit,280);
  const text=String(v.text||'').trim();if(!text)return[];
  const suffixLen=v.num==='none'?0:8,budget=Math.max(10,limit-suffixLen);
  const paras=text.split(/\n\s*\n/);const chunks=[];let cur='';
  const pushWords=s=>{s.split(/\s+/).filter(Boolean).forEach(w=>{
   if([...w].length>budget){if(cur){chunks.push(cur);cur='';}
    const arr=[...w];for(let i=0;i<arr.length;i+=budget)chunks.push(arr.slice(i,i+budget).join(''));return;}
   const t=cur?cur+' '+w:w;
   if([...t].length>budget){chunks.push(cur);cur=w;}else cur=t;});};
  paras.forEach(p=>{if(cur&&[...cur].length+2+[...p].length<=budget)cur+='\n\n'+p;
   else{if(cur){chunks.push(cur);cur='';}
    if([...p].length<=budget)cur=p;else pushWords(p);}});
  if(cur)chunks.push(cur);
  const n=chunks.length;
  return chunks.map((c,i)=>v.num==='slash'?`${c}\n\n${i+1}/${n}`
   :v.num==='paren'?`(${i+1}) ${c}`
   :v.num==='emoji'?(i===0?'🧵 ':'')+`${i+1}. ${c}`:c);}
 function draw(){const parts=split();
  $(body,'[data-parts]').innerHTML=parts.map((p,i)=>
   `<div class="jk-card" style="flex-direction:column;align-items:flex-start">
    <small class="jk-hint">${i+1} · ${fmt([...p].length,0)} ${fa('نویسه','chars')}</small>
    <div dir="auto" style="white-space:pre-wrap;word-break:break-word">${esc(p)}</div>
    <button class="jk-btn" data-copypart="${i}">${fa('کپی این پست','Copy this post')}</button></div>`).join('');
  $$(body,'[data-copypart]').forEach(b=>b.onclick=()=>copy(parts[+b.dataset.copypart]));
  $(body,'[data-stats]').innerHTML=cards([
   [fa('تعداد پست','Posts'),fmt(parts.length,0)],
   [fa('مجموع نویسه','Total chars'),fmt([...String(vals(body).text||'')].length,0)]]);
  ui.status(fmt(parts.length,0)+' '+fa('پست','posts'));}
 bindInputs(body,draw);draw();
 $(body,'[data-copyall]').onclick=()=>copy(split().join('\n\n---\n\n'));
 ui.onExport(()=>copy(split().join('\n\n---\n\n')));
 ui.onSave(()=>copy(split().join('\n\n---\n\n')));
}

/* ================= Registry ================= */
const RENDER={
 'countdown-timer':countdownTimer,'timer':timerTool,'stopwatch':stopwatchTool,
 'pomodoro-timer':pomodoroTool,'world-clock':worldClock,'qr-scanner':qrScanner,
 'barcode-generator':(b,t)=>barcodeTool(b,t,null),
 'ean-barcode':(b,t)=>barcodeTool(b,t,'ean13'),
 'upc-barcode':(b,t)=>barcodeTool(b,t,'upca'),
 'wifi-qr':(b,t)=>qrPayloadTool(b,t,'wifi'),
 'vcard-qr':(b,t)=>qrPayloadTool(b,t,'vcard'),
 'aspect-ratio':aspectTool,'dpi-calculator':dpiTool,'resolution-calculator':resolutionTool,
 'receipt-generator':docBuilder,'quote-generator':docBuilder,'bill-generator':docBuilder,
 'expense-report':docBuilder,'packing-slip':docBuilder,'purchase-order':docBuilder,
 'proforma-invoice':docBuilder,'credit-note':docBuilder,
 'profit-margin':bizCalc,'markup-calculator':bizCalc,'break-even-calculator':bizCalc,
 'revenue-calculator':bizCalc,'commission-calculator':bizCalc,'salary-calculator':bizCalc,
 'roi-calculator':bizCalc,'roas-calculator':bizCalc,'conversion-rate':bizCalc,
 'ctr-calculator':bizCalc,'cpm-calculator':bizCalc,'cpc-calculator':bizCalc,
 'freelance-rate-calculator':bizCalc,'invoice-hours':invoiceHours,
 'social-image-maker':(b,t)=>socialImage(b,t,'make'),
 'social-image-resizer':(b,t)=>socialImage(b,t,'resize'),
 'profile-picture-maker':profilePicture,
 'social-character-counter':charCounter,'caption-formatter':captionFormatter,
 'line-break-formatter':lineBreakFormatter,'hashtag-formatter':hashtagFormatter,
 'thread-splitter':threadSplitter};
Object.keys(SOCIAL_SIZES).forEach(id=>{RENDER[id]=(b,t)=>socialImage(b,t,'make');});
window.BespokeStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang||'fa';CTX=ctx||null;
  DISPOSE.forEach(fn=>{try{fn();}catch(e){}});DISPOSE=[];
  const fn=tool&&RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){
   body.innerHTML=`<p class="jk-err">✕ ${fa('این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.','This tool could not open in this browser; refresh, or run it in the bot.')}</p>`;}
  return true;}};
})();

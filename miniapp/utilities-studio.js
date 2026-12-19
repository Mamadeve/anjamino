/* Anjamino utilities-studio: jellykit.site tool anatomy (jk-top / tip /
   rail / center / right / status, Save+Export+Local) with bespoke controls
   for every Utilities tool NOT already in BespokeStudio.ids (65 tools:
   calculators, converters, finance, date/time, random, QR generator).
   fa/en, everything on-device. Export: window.UtilitiesStudio={ids,render}.
   Parent wiring (not done here): load after vendor/qrcode.min.js, route
   UtilitiesStudio.ids before CopyStudio/InstantStudio in app.js. */
(function(){
'use strict';
let L='fa',CTX=null,DISPOSE=[];
const fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
const onDispose=fn=>DISPOSE.push(fn);
function every(ms,fn){const id=setInterval(fn,ms);onDispose(()=>clearInterval(id));return id;}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
const dlText=(txt,name,type)=>dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);
async function copy(txt){try{await navigator.clipboard.writeText(String(txt));}catch(e){}
 if(CTX&&CTX.toast)CTX.toast(fa('کپی شد','Copied'));}
const latin=s=>String(s==null?'':s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g,'').replace('٫','.');
const num=(v,d)=>{const n=parseFloat(latin(v));return isFinite(n)?n:(d||0);};
const fmt=(n,d)=>{if(!isFinite(n))return '—';const x=+Number(n).toFixed(d==null?2:d);
 return x.toLocaleString(L==='fa'?'fa-IR':'en-US',{maximumFractionDigits:d==null?2:d});};
const fmt0=n=>fmt(n,0),money=n=>fmt(Math.round(n),0)+(L==='fa'?' تومان':'');
const pct=n=>isFinite(n)?fmt(n,2)+fa('٪','%'):'—';
const pad2=n=>String(n).padStart(2,'0');
const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},
 set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
function hms(sec){sec=Math.max(0,Math.round(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 return (h?pad2(h)+':':'')+pad2(m)+':'+pad2(s);}

/* ===== jellykit anatomy: exact copy of bespoke/copy shell ===== */
function shell(body,tool,tip,rail,right,center){
 body.innerHTML=`<div class="jk">
  <div class="jk-top"><span class="jk-cat">${fa('ابزارهای کاربردی','Utilities')}</span><h1>${esc(tool.title||tool.id)}</h1>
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
function vals(body){const v={};$$(body,'[data-f]').forEach(e=>{
 v[e.dataset.f]=e.type==='checkbox'?e.checked:e.value;});return v;}
function bindInputs(body,fn){$$(body,'[data-f]').forEach(e=>{
 const h=()=>{if(e.type==='range'){const b=e.closest('label')?.querySelector('[data-range-val]');
   if(b)b.textContent=e.value;}fn();};
 e.oninput=h;e.onchange=h;});}
const cards=list=>`<div class="jk-grid2">${list.map(([l,v,sub])=>
 `<div class="jk-card" style="flex-direction:column;align-items:flex-start;gap:2px;min-width:0;overflow-wrap:break-word">
  <small style="color:var(--ink-3);font-weight:700">${esc(l)}</small>
  <b style="font-size:20px;min-width:0;overflow-wrap:break-word;unicode-bidi:isolate;font-variant-numeric:tabular-nums" dir="auto">${esc(v)}</b>${sub?`<span class="jk-hint">${esc(sub)}</span>`:''}</div>`).join('')}</div>`;
function bars(list){const mx=Math.max(...list.map(x=>Math.abs(x[1])),1e-9);
 return list.map(([l,v,disp,col])=>`<div style="margin:8px 0">
  <div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:13px"><span>${esc(l)}</span><b dir="auto" style="unicode-bidi:isolate;font-variant-numeric:tabular-nums">${esc(disp)}</b></div>
  <div style="height:12px;border-radius:99px;background:var(--surface-2);overflow:hidden">
  <div style="height:100%;width:${Math.min(100,Math.abs(v)/mx*100)}%;background:${col||'#3554f5'};border-radius:99px;transition:width .25s"></div></div></div>`).join('');}
const tableHtml=t=>t?`<div class="jk-tablewrap"><table class="jk-table"><thead><tr>${
 t.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
 t.rows.map(r=>`<tr>${r.map(c=>`<td dir="auto" style="unicode-bidi:isolate;font-variant-numeric:tabular-nums">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
const bigHtml=(label,value,sub)=>`<div style="text-align:center;padding:14px 0 6px">
 <div class="jk-hint">${esc(label||'')}</div>
 <div style="font-size:clamp(30px,8vw,52px);font-weight:900;line-height:1.15;overflow-wrap:break-word;unicode-bidi:isolate;font-variant-numeric:tabular-nums" dir="auto">${esc(value)}</div>
 ${sub?`<div class="jk-hint">${esc(sub)}</div>`:''}</div>`;

/* field spec: [key, faLabel, enLabel, default, type?, options?] */
function fieldHtml([k,fl,el,def,type,opts]){
 const label=fa(fl,el);
 if(type==='check')return `<label class="jk-check"><input type="checkbox" data-f="${k}" ${def?'checked':''} style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> <bdi>${esc(label)}</bdi></label>`;
 if(type==='select')return field(label,`<select class="jk-input" data-f="${k}">${
  opts.map(o=>{const[v,ol0]=Array.isArray(o)?o:[o,o];
   const ol=L==='fa'&&/^[\d.,]+$/.test(String(ol0))?faD(ol0):ol0;
   return `<option value="${esc(v)}" ${String(v)===String(def)?'selected':''}>${esc(ol)}</option>`;}).join('')}</select>`);
 if(type==='area')return field(label,`<textarea class="jk-area" data-f="${k}" rows="4">${esc(def)}</textarea>`);
 if(type==='jalali'){/* fa: Jalali text input (Persian digits ok); en: native date.
   def is a Jalali 'YYYY/MM/DD' string, '' = today. */
  if(L==='fa')return field(label,`<input class="jk-input mono" data-f="${k}" type="text"
   inputmode="numeric" dir="ltr" autocomplete="off" spellcheck="false"
   placeholder="۱۳۸۵/۰۵/۱۰" value="${esc(def?faD(def):todayJalaliStr())}">`);
  const d=def?parseAgeDate(def):null;
  return field(label,`<input class="jk-input" data-f="${k}" type="date"
   value="${d?isoDay(d.date):isoDay(new Date())}">`);}
 if(type==='money'||type==='fanum'){/* grouped, Persian digits in fa;
   dir=ltr keeps digit groups in order, text-align:end keeps the RTL form
   look. Parsing goes through num()/latin(), which accept both digit sets
   and ٬/, separators, so compute() is unchanged. */
  const n=num(def,NaN),shown=isFinite(n)?(type==='money'?fmt0(n):fmt(n,10)):def;
  return field(label,`<input class="jk-input" data-f="${k}" data-fmt="${type}"
   type="text" inputmode="decimal" dir="ltr" autocomplete="off" spellcheck="false"
   style="text-align:end;font-variant-numeric:tabular-nums" value="${esc(shown)}">`);}
 if(type==='range')return `<label class="jk-field"><span>${esc(label)} · <bdi dir="ltr" data-range-val>${def}</bdi></span>
  <input type="range" class="${opts[0]<0&&opts[1]>0?'range-bipolar':''}" data-f="${k}" min="${opts[0]}" max="${opts[1]}" step="${opts[2]||1}" value="${def}" style="width:100%"></label>`;
 const t=type||'number';
 return field(label,`<input class="jk-input" data-f="${k}" type="${t}" ${t==='number'?'step="any" inputmode="decimal"':''} value="${esc(def)}">`);}

function formatFmtInputs(root){$$(root,'[data-fmt]').forEach(e=>{
 if(!String(e.value).trim())return;/* keep a cleared field cleared */
 const n=parseFloat(latin(e.value));if(isFinite(n))
  e.value=e.dataset.fmt==='money'?fmt0(n):fmt(n,10);});}

/* ===== generic bespoke calculator frame (per-tool fields/modes/presets) ===== */
function calcTool(body,tool,cfg){
 let mode=cfg.modes?cfg.modes[0][0]:'result',last=null,history=[];
 const railItems=cfg.modes?cfg.modes.map(([id,ico,fl,el])=>[id,ico,fa(fl,el)])
  :[['result','🧮',fa('محاسبه','Calculate')],['details','▦',fa('جزئیات','Details')]];
 const presets=(cfg.presets||[]).map(([fl,el],i)=>
  `<button class="jk-btn block" data-preset="${i}">${esc(fa(fl,el))}</button>`).join('');
 const ui=shell(body,tool,fa(cfg.tip[0],cfg.tip[1]),railBtns(railItems,mode),
  `${presets?`<h3>${fa('پیش‌تنظیم','Presets')}</h3>${presets}`:''}
   ${cfg.action?`<button class="jk-btn block primary" data-action>${esc(fa(cfg.action[0],cfg.action[1]))}</button>`:''}
   <button class="jk-btn block" data-copy>${fa('کپی نتیجه','Copy result')}</button>
   <button class="jk-btn block" data-csv>CSV</button>
   <button class="jk-btn block ghost" data-reset>${fa('از اول','Reset')}</button>
   ${cfg.formula?`<h3>${fa('فرمول','Formula')}</h3><p class="jk-hint" dir="ltr" style="text-align:start">${esc(cfg.formula)}</p>`:''}
   <div data-history></div>`,
  `<div data-fields></div><div data-out></div>`);
 function fieldsFor(){return (cfg.fieldsByMode&&cfg.fieldsByMode[mode])||cfg.fields||[];}
 function drawFields(keep){
  const cur=keep?vals(body):{};
  $(body,'[data-fields]').innerHTML=
   `<div class="jk-grid2">${fieldsFor().map(f=>{
     const spec=cur[f[0]]!==undefined&&keep?[f[0],f[1],f[2],cur[f[0]],f[4],f[5]]:f;
     return fieldHtml(spec);}).join('')}</div>`;
  bindInputs(body,run);
  $$(body,'[data-fmt]').forEach(e=>e.addEventListener('blur',()=>{
   formatFmtInputs(body);run();}));}
 function run(){
  let out;try{out=cfg.compute(vals(body),mode)||{};}
  catch(e){out={big:[fa('خطا','Error'),String(e&&e.message||e)]};}
  last=out;
  const detail=mode==='details'||(cfg.modes&&out.table);
  $(body,'[data-out]').innerHTML=
   (out.big?bigHtml(out.big[0],out.big[1],out.big[2]):'')+
   (out.html||'')+
   (out.cards?cards(out.cards):'')+
   (out.bars?bars(out.bars):'')+
   (detail&&out.table?tableHtml(out.table):'')+
   (mode==='details'&&out.steps?`<div class="jk-card" style="flex-direction:column;align-items:flex-start">${
     out.steps.map(s=>`<div dir="auto">${esc(s)}</div>`).join('')}</div>`:'')+
   (out.note?`<p class="jk-hint">${esc(out.note)}</p>`:'');
  $$(body,'[data-swatch]').forEach(b=>b.onclick=()=>copy(b.dataset.swatch));
  ui.status(out.status||(out.big?out.big[0]+': \u2068'+out.big[1]+'\u2069':fa('آماده','Ready')));}
 function text(){if(!last)return '';
  if(last.text)return last.text;
  const lines=[];if(last.big)lines.push(last.big[0]+': '+last.big[1]);
  (last.cards||[]).forEach(([l,v])=>lines.push(l+': '+v));
  if(last.table)lines.push(last.table.head.join('\t'),
   ...last.table.rows.map(r=>r.join('\t')));
  return lines.join('\n');}
 bindRail(body,m=>{mode=m;drawFields(true);run();});
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{
  const p=cfg.presets[+b.dataset.preset][2]||{};
  Object.entries(p).forEach(([k,v0])=>{const v=typeof v0==='function'?v0():v0;
   const e=$(body,'[data-f="'+k+'"]');
   if(e){if(e.type==='checkbox')e.checked=!!v;else e.value=v;}});
  formatFmtInputs(body);run();});
 const act=$(body,'[data-action]');
 if(act)act.onclick=()=>{run();
  if(last&&last.big){history.unshift(last.big[1]);history=history.slice(0,8);
   $(body,'[data-history]').innerHTML=`<h3>${fa('تاریخچه','History')}</h3>`+
    history.map(h=>`<div class="jk-card" dir="auto">${esc(h)}</div>`).join('');}};
 $(body,'[data-copy]').onclick=()=>copy(text());
 $(body,'[data-csv]').onclick=()=>dlText('\ufeff'+(last&&last.table?
  [last.table.head,...last.table.rows].map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n')
  :text()),'anjamino-'+tool.id+'.csv','text/csv;charset=utf-8');
 $(body,'[data-reset]').onclick=()=>{drawFields(false);run();};
 ui.onExport(()=>copy(text()));
 ui.onSave(()=>{store.set('anjamino:'+tool.id,JSON.stringify(vals(body)));
  ui.status(fa('ذخیره شد ✓','Saved ✓'));});
 drawFields(false);
 const saved=JSON.parse(store.get('anjamino:'+tool.id)||'null');
 if(saved)Object.entries(saved).forEach(([k,v])=>{const e=$(body,'[data-f="'+k+'"]');
  if(e){if(e.type==='checkbox')e.checked=!!v;else e.value=v;}});
 formatFmtInputs(body);run();
 return{ui,run,vals:()=>vals(body)};}

/* ===== shared math helpers ===== */
const gcd2=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a;};
const parseList=s=>String(s||'').split(/[\s,;،]+/).map(x=>parseFloat(latin(x))).filter(isFinite);
function amortTable(principal,annualPct,months){
 const r=annualPct/100/12,pmt=r?principal*r/(1-Math.pow(1+r,-months)):principal/months;
 let bal=principal,totInt=0;const rows=[];
 for(let m=1;m<=months;m++){const intr=bal*r,prin=pmt-intr;bal=Math.max(0,bal-prin);totInt+=intr;
  if(m<=12||m%12===0||m===months)rows.push([fmt0(m),money(pmt),money(prin),money(intr),money(bal)]);}
 return{pmt,totInt,total:pmt*months,rows};}
const amortHead=()=>[fa('قسط','Month'),fa('پرداخت','Payment'),fa('اصل','Principal'),fa('سود','Interest'),fa('مانده','Balance')];
const loanOut=(P,rate,months)=>{const a=amortTable(P,rate,months);
 return{big:[fa('قسط ماهانه','Monthly payment'),money(a.pmt)],
  cards:[[fa('کل پرداخت','Total paid'),money(a.total)],[fa('کل سود','Total interest'),money(a.totInt)],
   [fa('اصل وام','Principal'),money(P)],[fa('تعداد قسط','Payments'),fmt0(months)]],
  bars:[[fa('اصل','Principal'),P,money(P),'#12804a'],[fa('سود','Interest'),a.totInt,money(a.totInt),'#d4291b']],
  table:{head:amortHead(),rows:a.rows}};};
const dateVal=(v,fallback)=>{const d=new Date(v);return isNaN(d)?fallback:d;};
const isoDay=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return x.toISOString().slice(0,10);};
const locDate=d=>d.toLocaleDateString(L==='fa'?'fa-IR':'en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
const locDT=d=>d.toLocaleString(L==='fa'?'fa-IR':'en-US');
const todayPlus=n=>isoDay(new Date(Date.now()+n*864e5));
const faD=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
/* Jalali <-> Gregorian (jalaali algorithm, as in instant-studio) */
const JAL_BREAKS=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
const jdiv=(a,b)=>Math.trunc(a/b),jmod=(a,b)=>a-jdiv(a,b)*b;
function jalCal(jy){const bl=JAL_BREAKS.length,gy=jy+621;let leapJ=-14,jp=JAL_BREAKS[0],jump=0;
 for(let i=1;i<bl;i++){const jm=JAL_BREAKS[i];jump=jm-jp;if(jy<jm)break;
  leapJ+=jdiv(jump,33)*8+jdiv(jmod(jump,33),4);jp=jm;}
 let n=jy-jp;leapJ+=jdiv(n,33)*8+jdiv(jmod(n,33)+3,4);
 if(jmod(jump,33)===4&&jump-n===4)leapJ+=1;
 const leapG=jdiv(gy,4)-jdiv((jdiv(gy,100)+1)*3,4)-150,march=20+leapJ-leapG;
 if(jump-n<6)n=n-jump+jdiv(jump+4,33)*33;
 let leap=jmod(jmod(n+1,33)-1,4);if(leap===-1)leap=4;
 return{leap,gy,march};}
const g2d=(gy,gm,gd)=>{let d=jdiv((gy+jdiv(gm-8,6)+100100)*1461,4)
 +jdiv(153*jmod(gm+9,12)+2,5)+gd-34840408;
 return d-jdiv(jdiv(gy+100100+jdiv(gm-8,6),100)*3,4)+752;};
const d2g=jdn=>{let j=4*jdn+139361631;j+=jdiv(jdiv(4*jdn+183187720,146097)*3,4)*4-3908;
 const i=jdiv(jmod(j,1461),4)*5+308,gd=jdiv(jmod(i,153),5)+1,gm=jmod(jdiv(i,153),12)+1;
 return{gy:jdiv(j,1461)-100100+jdiv(8-gm,6),gm,gd};};
const j2d=(jy,jm,jd)=>{const r=jalCal(jy);
 return g2d(r.gy,3,r.march)+(jm-1)*31-jdiv(jm,7)*(jm-7)+jd-1;};
const d2j=jdn=>{const gy=d2g(jdn).gy;let jy=gy-621;const r=jalCal(jy);
 const jdn1f=g2d(gy,3,r.march);let k=jdn-jdn1f;
 if(k>=0){if(k<=185)return{jy,jm:1+jdiv(k,31),jd:jmod(k,31)+1};k-=186;}
 else{jy-=1;k+=179;if(r.leap===1)k+=1;}
 return{jy,jm:7+jdiv(k,30),jd:jmod(k,30)+1};};
const jalaliMonthDays=(jy,jm)=>jm<=6?31:jm<=11?30:(jalCal(jy).leap===0?30:29);
const jalaliPartsOf=d=>d2j(g2d(d.getFullYear(),d.getMonth()+1,d.getDate()));
const jalaliStr=p=>p.jy+'/'+pad2(p.jm)+'/'+pad2(p.jd);
function todayJalaliStr(){return faD(jalaliStr(jalaliPartsOf(new Date())));}
/* Parse a birth/as-of date: Jalali (year < 1700, Persian digits ok) or
   Gregorian ISO. Returns {date, jy, jm, jd} or null. */
function parseAgeDate(v){const p=latin(v).trim().split(/[/\-.\s]+/).filter(Boolean).map(Number);
 if(p.length!==3||p.some(x=>!Number.isInteger(x)))return null;
 const[y,m,d]=p;
 if(y>1700){const date=new Date(y,m-1,d);
  if(date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d)return null;
  return{date,...jalaliPartsOf(date)};}
 if(y<1000||m<1||m>12||d<1||d>jalaliMonthDays(y,m))return null;
 const g=d2g(j2d(y,m,d));return{date:new Date(g.gy,g.gm-1,g.gd),jy:y,jm:m,jd:d};}
function relTime(d){const s=Math.round((d-Date.now())/1e3),a=Math.abs(s);
 const units=[[31536e3,fa('سال','year')],[2592e3,fa('ماه','month')],[604800,fa('هفته','week')],
  [86400,fa('روز','day')],[3600,fa('ساعت','hour')],[60,fa('دقیقه','minute')],[1,fa('ثانیه','second')]];
 for(const[sec,name]of units)if(a>=sec){const n=Math.floor(a/sec);
  return s<0?fa(fmt0(n)+' '+name+' پیش',n+' '+name+(n>1?'s':'')+' ago')
            :fa(fmt0(n)+' '+name+' دیگه','in '+n+' '+name+(n>1?'s':''));}
 return fa('همین حالا','just now');}
const secureRand=()=>{const a=new Uint32Array(1);
 if(window.crypto&&crypto.getRandomValues){crypto.getRandomValues(a);return a[0]/4294967296;}
 return Math.random();};
const randInt=(lo,hi)=>lo+Math.floor(secureRand()*(hi-lo+1));
function shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(secureRand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/* ===== unit converters (jellykit: category rail, swap, all-units table) ===== */
const UNITS={
 length:{ico:'📏',fa:'طول',en:'Length',base:'m',u:{mm:[.001,'میلی‌متر','Millimetre'],cm:[.01,'سانتی‌متر','Centimetre'],m:[1,'متر','Metre'],km:[1e3,'کیلومتر','Kilometre'],in:[.0254,'اینچ','Inch'],ft:[.3048,'فوت','Foot'],yd:[.9144,'یارد','Yard'],mi:[1609.344,'مایل','Mile'],nmi:[1852,'مایل دریایی','Nautical mile']}},
 weight:{ico:'⚖️',fa:'وزن',en:'Weight',base:'kg',u:{mg:[1e-6,'میلی‌گرم','Milligram'],g:[.001,'گرم','Gram'],kg:[1,'کیلوگرم','Kilogram'],t:[1e3,'تن','Tonne'],oz:[.028349523125,'اونس','Ounce'],lb:[.45359237,'پوند','Pound'],st:[6.35029318,'استون','Stone']}},
 temperature:{ico:'🌡️',fa:'دما',en:'Temperature',base:'c',u:{c:[1,'سانتی‌گراد','Celsius'],f:[1,'فارنهایت','Fahrenheit'],k:[1,'کلوین','Kelvin']}},
 speed:{ico:'🏎️',fa:'سرعت',en:'Speed',base:'kmh',u:{ms:[3.6,'متر/ثانیه','m/s'],kmh:[1,'کیلومتر/ساعت','km/h'],mph:[1.609344,'مایل/ساعت','mph'],kn:[1.852,'نات','Knot'],mach:[1225.044,'ماخ','Mach']}},
 area:{ico:'⬜',fa:'مساحت',en:'Area',base:'m2',u:{cm2:[1e-4,'سانتی‌متر²','cm²'],m2:[1,'متر²','m²'],ha:[1e4,'هکتار','Hectare'],km2:[1e6,'کیلومتر²','km²'],ft2:[.09290304,'فوت²','ft²'],ac:[4046.8564224,'ایکر','Acre'],mi2:[2589988.110336,'مایل²','mi²']}},
 volume:{ico:'🧪',fa:'حجم',en:'Volume',base:'l',u:{ml:[.001,'میلی‌لیتر','Millilitre'],l:[1,'لیتر','Litre'],m3:[1e3,'متر³','m³'],tsp:[.00492892159375,'قاشق چای','Teaspoon'],tbsp:[.01478676478125,'قاشق غذا','Tablespoon'],cup:[.2365882365,'فنجان','Cup'],gal:[3.785411784,'گالن آمریکا','US gallon'],floz:[.0295735295625,'اونس مایع','Fluid ounce']}},
 bytes:{ico:'💾',fa:'داده',en:'Data',base:'B',u:{bit:[.125,'بیت','Bit'],B:[1,'بایت','Byte'],KB:[1e3,'کیلوبایت','KB'],MB:[1e6,'مگابایت','MB'],GB:[1e9,'گیگابایت','GB'],TB:[1e12,'ترابایت','TB'],KiB:[1024,'کیبی‌بایت','KiB'],MiB:[1048576,'میبی‌بایت','MiB'],GiB:[1073741824,'گیبی‌بایت','GiB'],TiB:[1099511627776,'تیبی‌بایت','TiB']}},
 time:{ico:'⏱️',fa:'زمان',en:'Time',base:'s',u:{ms:[.001,'میلی‌ثانیه','Millisecond'],s:[1,'ثانیه','Second'],min:[60,'دقیقه','Minute'],h:[3600,'ساعت','Hour'],d:[86400,'روز','Day'],wk:[604800,'هفته','Week'],yr:[31557600,'سال','Year']}},
 energy:{ico:'⚡',fa:'انرژی',en:'Energy',base:'J',u:{J:[1,'ژول','Joule'],kJ:[1e3,'کیلوژول','kJ'],cal:[4.184,'کالری','Calorie'],kcal:[4184,'کیلوکالری','kcal'],Wh:[3600,'وات‌ساعت','Wh'],kWh:[3.6e6,'کیلووات‌ساعت','kWh']}},
 pressure:{ico:'🎈',fa:'فشار',en:'Pressure',base:'Pa',u:{Pa:[1,'پاسکال','Pascal'],kPa:[1e3,'کیلوپاسکال','kPa'],bar:[1e5,'بار','Bar'],atm:[101325,'اتمسفر','Atmosphere'],psi:[6894.757,'psi','psi'],mmHg:[133.322,'میلی‌متر جیوه','mmHg']}}};
function convertVal(cat,val,from,to){
 if(cat==='temperature'){const c=from==='c'?val:from==='f'?(val-32)*5/9:val-273.15;
  return to==='c'?c:to==='f'?c*9/5+32:c+273.15;}
 const u=UNITS[cat].u;return val*u[from][0]/u[to][0];}
const CONVERTER_CAT={'length-converter':'length','weight-converter':'weight',
 'temperature-converter':'temperature','speed-converter':'speed','area-converter':'area',
 'volume-converter':'volume','bytes-converter':'bytes'};
function converterTool(body,tool){
 let cat=CONVERTER_CAT[tool.id]||'length',view='convert';
 const cats=tool.id==='unit-converter'?Object.keys(UNITS):[cat];
 const rail=cats.length>1?railBtns(cats.map(c=>[c,UNITS[c].ico,fa(UNITS[c].fa,UNITS[c].en)]),cat)
  :railBtns([['convert','⇄',fa('تبدیل','Convert')],['table','▦',fa('همه واحدها','All units')],
   ['common','⭐',fa('رایج','Common')]],'convert');
 const ui=shell(body,tool,fa('مقدار رو بنویس و واحدها رو انتخاب کن؛ نتیجه زنده و جدول همه واحدها.','Type a value and pick units; live result plus an all-units table.'),
  rail,`<button class="jk-btn block" data-swap>⇅ ${fa('جابه‌جایی واحدها','Swap units')}</button>
   <button class="jk-btn block" data-copy>${fa('کپی نتیجه','Copy result')}</button>
   <h3>${fa('مقادیر سریع','Quick values')}</h3><div class="jk-grid2">
   ${[1,10,100,1000].map(n=>`<button class="jk-btn" data-quick="${n}">${n}</button>`).join('')}</div>`,
  `<div data-fields></div><div data-out></div>`);
 /* Unit label with the Latin code bidi-isolated, so «متر (m)» never
    flips to «(m) متر» inside RTL options/table cells. */
 const unitName=k=>fa(UNITS[cat].u[k][1],UNITS[cat].u[k][2]);
 const unitLabel=k=>unitName(k)+' \u2066('+k+')\u2069';
 const unitOpts=sel=>Object.entries(UNITS[cat].u).map(([k])=>
  `<option value="${k}" ${k===sel?'selected':''}>${esc(unitLabel(k))}</option>`).join('');
 const DEF={length:['m','cm'],weight:['kg','g'],temperature:['c','f'],
  speed:['kmh','mph'],area:['m2','ft2'],volume:['l','ml'],bytes:['GB','MB'],
  time:['h','min'],energy:['kWh','Wh'],pressure:['bar','kPa']};
 function drawFields(from,to,val,dec){
  const def=DEF[cat]||Object.keys(UNITS[cat].u);
  from=from||def[0];to=to||def[1];dec=+dec||6;
  $(body,'[data-fields]').innerHTML=`<div class="jk-grid2">
   ${field(fa('مقدار','Value'),`<input class="jk-input" data-f="val" type="number" step="any" dir="ltr" value="${val==null?1:val}">`)}
   ${field(fa('از','From'),`<select class="jk-input" data-f="from">${unitOpts(from)}</select>`)}
   ${field(fa('به','To'),`<select class="jk-input" data-f="to">${unitOpts(to)}</select>`)}
   ${field(fa('رقم اعشار','Decimals'),`<select class="jk-input" data-f="dec" dir="ltr">${[2,4,6,10].map(d=>`<option ${d===dec?'selected':''}>${d}</option>`).join('')}</select>`)}</div>`;
  bindInputs(body,run);}
 let lastText='';
 /* Formula line is math notation: Latin digits, rendered dir=ltr and
    isolated, so the two sides of «=» never swap in the RTL page. */
 const fmtL=(n,dec)=>{if(!isFinite(n))return '—';
  if(n!==0&&(Math.abs(n)<Math.pow(10,-dec)||Math.abs(n)>=1e15))
   return n.toPrecision(6).replace(/\.?0+(e|$)/,'$1');
  return (+n.toFixed(dec)).toLocaleString('en-US',{maximumFractionDigits:dec});};
 const TEMP_FORMULA={'c>f':'°F = °C × 9/5 + 32','f>c':'°C = (°F − 32) × 5/9',
  'c>k':'K = °C + 273.15','k>c':'°C = K − 273.15',
  'f>k':'K = (°F − 32) × 5/9 + 273.15','k>f':'°F = (K − 273.15) × 9/5 + 32'};
 function run(){const v=vals(body),val=num(v.val),dec=+v.dec||6;
  const res=convertVal(cat,val,v.from,v.to);
  const formula=`${fmtL(val,dec)} ${v.from} = ${fmtL(res,dec)} ${v.to}`;
  const factor=v.from===v.to?''
   :cat==='temperature'?TEMP_FORMULA[v.from+'>'+v.to]
   :`1 ${v.from} = ${fmtL(convertVal(cat,1,v.from,v.to),Math.max(dec,6))} ${v.to}`;
  lastText=formula;
  const valCell=(n,k)=>`<td style="text-align:end;font-variant-numeric:tabular-nums"><bdi>${esc(fmt(n,dec))} ${esc(k)}</bdi></td>`;
  const table=view==='common'
   ?`<div class="jk-tablewrap"><table class="jk-table"><thead><tr>
     <th style="text-align:end">${esc(unitLabel(v.from))}</th>
     <th style="text-align:end">${esc(unitLabel(v.to))}</th></tr></thead><tbody>
     ${[1,5,10,25,50,100].map(n=>`<tr>${valCell(n,v.from)}${valCell(convertVal(cat,n,v.from,v.to),v.to)}</tr>`).join('')}
     </tbody></table></div>`
   :`<div class="jk-tablewrap"><table class="jk-table"><thead><tr>
     <th>${esc(fa('واحد','Unit'))}</th>
     <th style="text-align:end">${esc(fa('مقدار','Value'))}</th></tr></thead><tbody>
     ${Object.keys(UNITS[cat].u).map(k=>`<tr${k===v.to?' style="background:var(--surface-2);font-weight:800"':''}>
      <td>${esc(unitLabel(k))}</td>${valCell(convertVal(cat,val,v.from,k),k)}</tr>`).join('')}
     </tbody></table></div>`;
  $(body,'[data-out]').innerHTML=
   bigHtml(fa('نتیجه','Result'),fmt(res,dec)+' '+unitName(v.to))+
   `<p class="jk-hint" dir="ltr" data-formula style="text-align:center;unicode-bidi:isolate;font-variant-numeric:tabular-nums">${esc(formula)}${factor?`<br>${esc(factor)}`:''}</p>`+
   table;
  ui.status(lastText);}
 bindRail(body,m=>{if(UNITS[m]){const v=vals(body);cat=m;drawFields(null,null,v.val,v.dec);}
  else view=m;run();});
 $(body,'[data-swap]').onclick=()=>{const v=vals(body);
  const res=convertVal(cat,num(v.val),v.from,v.to);
  drawFields(v.to,v.from,res,v.dec);run();};
 $(body,'[data-copy]').onclick=()=>copy(lastText);
 $$(body,'[data-quick]').forEach(b=>b.onclick=()=>{$(body,'[data-f=val]').value=b.dataset.quick;run();});
 ui.onExport(()=>copy(lastText));
 ui.onSave(()=>{store.set('anjamino:'+tool.id,JSON.stringify(vals(body)));ui.status(fa('ذخیره شد ✓','Saved ✓'));});
 drawFields(cat==='temperature'?'c':undefined,cat==='temperature'?'f':undefined);run();}

/* ===== scientific calculator (safe recursive-descent parser, no eval) ===== */
function evalExpr(src,deg,ans,mem){
 const s=String(src).replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/')
  .replace(/−/g,'-').replace(/√/g,'sqrt').replace(/,/g,'');
 let i=0;const peek=()=>s[i],eat=c=>{if(s[i]===c){i++;return true;}return false;};
 const FN={sin:x=>Math.sin(deg?x*Math.PI/180:x),cos:x=>Math.cos(deg?x*Math.PI/180:x),
  tan:x=>Math.tan(deg?x*Math.PI/180:x),
  asin:x=>{const r=Math.asin(x);return deg?r*180/Math.PI:r;},
  acos:x=>{const r=Math.acos(x);return deg?r*180/Math.PI:r;},
  atan:x=>{const r=Math.atan(x);return deg?r*180/Math.PI:r;},
  ln:Math.log,log:x=>Math.log10(x),log2:Math.log2,sqrt:Math.sqrt,cbrt:Math.cbrt,
  abs:Math.abs,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round};
 const fact=n=>{if(n<0||n%1)throw new Error(fa('فاکتوریل فقط عدد صحیح نامنفی','Factorial needs a non-negative integer'));
  let r=1;for(let k=2;k<=n;k++)r*=k;return r;};
 function expr(){let v=term();for(;;){if(eat('+'))v+=term();else if(eat('-'))v-=term();else return v;}}
 function term(){let v=power();for(;;){if(eat('*'))v*=power();else if(eat('/'))v/=power();
  else if(eat('%'))v%=power();
  else if(peek()&&(peek()==='('||/[a-zπ]/.test(peek())))v*=power();else return v;}}
 function power(){let v=unary();if(eat('^'))v=Math.pow(v,power());return v;}
 function unary(){if(eat('-'))return -unary();if(eat('+'))return unary();return postfix();}
 function postfix(){let v=atom();while(eat('!'))v=fact(v);return v;}
 function atom(){
  if(eat('(')){const v=expr();if(!eat(')'))throw new Error(')');return v;}
  const m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
  if(m){i+=m[0].length;return parseFloat(m[0]);}
  const w=/^[a-z][a-z0-9]*/.exec(s.slice(i));
  if(w){i+=w[0].length;const name=w[0];
   if(name==='pi')return Math.PI;if(name==='e')return Math.E;
   if(name==='ans')return ans;if(name==='mem')return mem;
   if(FN[name]){if(!eat('('))throw new Error(name+'(');const v=expr();
    if(!eat(')'))throw new Error(')');return FN[name](v);}
   throw new Error(name);}
  throw new Error(fa('عبارت ناقصه','Incomplete expression'));}
 const v=expr();if(i<s.length)throw new Error(s.slice(i));
 if(!isFinite(v))throw new Error(fa('نتیجه تعریف‌نشده‌ست','Undefined result'));
 return v;}
function scientificTool(body,tool){
 const pro=tool.id==='scientific-calculator-pro';
 let deg=true,ans=0,mem=0,history=[];
 const keys=['C','⌫','(',')','%','÷','7','8','9','×','4','5','6','−','1','2','3','+',
  '±','0','.','=','sin(','cos(','tan(','ln(','log(','√(','x²','xʸ','π','e','n!','1/x'];
 if(pro)keys.push('asin(','acos(','atan(','log2(','cbrt(','abs(','nCr','nPr','MC','MR','M+','M−');
 const ui=shell(body,tool,fa('عبارت رو با دکمه‌ها یا کیبورد بنویس؛ درجه/رادیان، حافظه و تاریخچه داره.','Build an expression with the keypad or keyboard; degrees/radians, memory and history included.'),
  railBtns([['calc','🧮',fa('ماشین‌حساب','Calculator')],['history','🕘',fa('تاریخچه','History')]],'calc'),
  `<h3>${fa('زاویه','Angle')}</h3><div data-segwrap>${seg([['deg',fa('درجه','Degrees')],['rad',fa('رادیان','Radians')]],'deg')}</div>
   <button class="jk-btn block" data-copy>${fa('کپی نتیجه','Copy result')}</button>
   <button class="jk-btn block ghost" data-clearhist>${fa('پاک‌کردن تاریخچه','Clear history')}</button>
   <div data-mem></div><div data-history></div>`,
  `<input class="jk-input" data-f="expr" dir="ltr" style="font-size:24px;text-align:end" value="sin(30)+2^10">
   <div data-result></div>
   <div dir="ltr" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px">
   ${keys.map(k=>`<button class="jk-btn ${k==='='?'primary':''}" data-key="${esc(k)}" dir="ltr" style="unicode-bidi:isolate">${esc(k)}</button>`).join('')}</div>
   <p class="jk-hint" dir="ltr">ans · mem · nCr(a,b) via a nCr b · 5! · 2pi</p>`);
 const inp=()=>$(body,'[data-f=expr]');
 function drawHist(){$(body,'[data-history]').innerHTML=history.length?
  `<h3>${fa('تاریخچه','History')}</h3>`+history.map(([e,r])=>
   `<button class="jk-btn block" data-hist="${esc(e)}" dir="ltr">${esc(e)} = ${esc(r)}</button>`).join(''):'';
  $$(body,'[data-hist]').forEach(b=>b.onclick=()=>{inp().value=b.dataset.hist;run(false);});
  $(body,'[data-mem]').innerHTML=cards([[fa('حافظه','Memory'),fmt(mem,10)]]);}
 function run(record){
  let src=inp().value;
  src=src.replace(/(\d+(?:\.\d+)?)\s*nCr\s*(\d+(?:\.\d+)?)/g,(m,a,b)=>{
   a=+a;b=+b;let r=1;for(let k=1;k<=Math.min(b,a-b);k++)r=r*(a-k+1)/k;return '('+r+')';})
   .replace(/(\d+(?:\.\d+)?)\s*nPr\s*(\d+(?:\.\d+)?)/g,(m,a,b)=>{
   a=+a;b=+b;let r=1;for(let k=0;k<b;k++)r*=a-k;return '('+r+')';});
  try{const v=evalExpr(src,deg,ans,mem);ans=v;
   $(body,'[data-result]').innerHTML=bigHtml(fa('نتیجه','Result'),fmt(v,10),
    (deg?fa('درجه','DEG'):fa('رادیان','RAD'))+' · ans');
   ui.status('\u2066= '+fmt(v,10)+'\u2069');
   if(record){history.unshift([inp().value,fmt(v,10)]);history=history.slice(0,12);drawHist();}
   return v;}
  catch(e){$(body,'[data-result]').innerHTML=
   `<p class="jk-err">✕ ${esc(e.message)}</p>`;ui.status(fa('خطا','Error'));return NaN;}}
 inp().oninput=()=>run(false);
 inp().onkeydown=e=>{if(e.key==='Enter')run(true);};
 $$(body,'[data-key]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.key;let v=inp().value;
  if(k==='C')v='';else if(k==='⌫')v=v.slice(0,-1);
  else if(k==='='){run(true);return;}
  else if(k==='±')v='-('+v+')';
  else if(k==='x²')v='('+v+')^2';else if(k==='xʸ')v=v+'^';
  else if(k==='n!')v=v+'!';else if(k==='1/x')v='1/('+v+')';
  else if(k==='√(')v+='sqrt(';
  else if(k==='nCr')v+=' nCr ';else if(k==='nPr')v+=' nPr ';
  else if(k==='MC'){mem=0;drawHist();return;}
  else if(k==='MR'){v+='mem';}
  else if(k==='M+'){mem+=run(false)||0;drawHist();return;}
  else if(k==='M−'){mem-=run(false)||0;drawHist();return;}
  else v+=k;
  inp().value=v;run(false);});
 bindSeg(body,v=>{deg=v==='deg';run(false);});
 bindRail(body,()=>drawHist());
 $(body,'[data-copy]').onclick=()=>copy(fmt(ans,10));
 $(body,'[data-clearhist]').onclick=()=>{history=[];drawHist();};
 ui.onExport(()=>copy(inp().value+' = '+fmt(ans,10)));
 ui.onSave(()=>{store.set('anjamino:'+tool.id,JSON.stringify({expr:inp().value,deg}));
  ui.status(fa('ذخیره شد ✓','Saved ✓'));});
 drawHist();run(false);}

/* ===== QR generator: exact copy-studio anatomy (8 types, ECC, margin,
   colours, round dots, PNG/SVG) using vendor qrcode.min.js ===== */
function qrTool(body,tool){
 let type='link',ecc='M',margin=2;
 const TYPES=[['link','🔗',fa('لینک','Link')],['text','T',fa('متن','Text')],['wifi','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:block"><path d="M4 10a12 12 0 0 1 16 0"/><path d="M7.5 13.5a7 7 0 0 1 9 0"/><circle cx="12" cy="17.5" r="1.4" fill="currentColor" stroke="none"/></svg>','Wi-Fi'],
  ['email','✉',fa('ایمیل','Email')],['phone','📞',fa('تلفن','Phone')],['sms','💬','SMS'],
  ['vcard','👤',fa('کارت تماس','Contact')],['geo','📍',fa('مکان','Location')]];
 const ui=shell(body,tool,fa('نوع رو انتخاب کن، جزئیات رو بنویس؛ کد زنده ساخته می‌شه. SVG یا PNG دانلود کن.','Choose a type, fill in the details; the code updates as you type. Download SVG or PNG.'),
  railBtns(TYPES,'link'),
  `<h3>${fa('تصحیح خطا','Error correction')}</h3>${seg([['L','L'],['M','M'],['Q','Q'],['H','H']],'M')}
   <label class="jk-field"><span>${fa('حاشیه','Margin')} <b data-marginval>2</b></span>
    <input type="range" data-margin min="0" max="10" value="2" style="width:100%"></label>
   ${field(fa('رنگ کد','Foreground'),'<span style="display:flex;gap:8px;align-items:center"><input type="color" data-fg value="#2a2723" style="flex:1;min-width:0"><input class="jk-input mono" data-fghex value="#2A2723" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span>')}
   ${field(fa('پس‌زمینه','Background'),'<span style="display:flex;gap:8px;align-items:center"><input type="color" data-bg value="#ffffff" style="flex:1;min-width:0"><input class="jk-input mono" data-bghex value="#FFFFFF" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span>')}
   <label class="jk-check" style="min-height:40px"><input type="checkbox" data-round style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('نقطه‌های گرد','Round dots')}</label>
   ${field('PNG px','<input class="jk-input" data-size type="number" value="1024" min="128" max="4096">')}
   <button class="jk-btn block" data-x="svg">SVG</button><button class="jk-btn block" data-x="png">PNG</button>
   <button class="jk-btn block ghost" data-copy>${fa('کپی محتوا','Copy payload')}</button>`,
  `<div data-fields></div><div class="jk-qr" data-qr></div><p class="jk-hint" data-warn></p>
   <p class="jk-hint mono" data-payload dir="ltr" style="max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center"></p>`);
 const F={link:[['url',fa('نشانی','URL'),'https://anjamino.pages.dev']],
  text:[['text',fa('متن','Text'),fa('سلام از انجامینو','Hello from Anjamino')]],
  wifi:[['ssid','SSID','MyWiFi'],['pass',fa('رمز','Password'),''],['sec',fa('امنیت','Security'),'WPA']],
  email:[['to',fa('به','To'),''],['subject',fa('موضوع','Subject'),''],['body',fa('متن','Body'),'']],
  phone:[['num',fa('شماره','Number'),'+98']],sms:[['num',fa('شماره','Number'),'+98'],['msg',fa('پیام','Message'),'']],
  vcard:[['name',fa('نام','Name'),''],['phone',fa('تلفن','Phone'),''],['email',fa('ایمیل','Email'),''],['org',fa('سازمان','Organization'),'']],
  geo:[['lat',fa('عرض','Latitude'),'35.6892'],['lng',fa('طول','Longitude'),'51.3890']]};
 function fields(){$(body,'[data-fields]').innerHTML=F[type].map(([k,l,v])=>
   k==='sec'?field(l,`<select class="jk-input" data-f="sec">
     <option value="WPA" selected>WPA/WPA2</option><option value="WEP">WEP</option>
     <option value="nopass">${fa('بدون رمز','Open')}</option></select>`)
   :field(l,`<input class="jk-input" data-f="${k}" value="${esc(v)}">`)).join('')
   +(type==='wifi'?`<label class="jk-check" style="min-height:40px"><input type="checkbox" data-f="hidden" style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('شبکه مخفی','Hidden network')}</label>`:'');
  $$(body,'[data-f]').forEach(e=>{e.oninput=render;e.onchange=render;});}
 function payload(){const v=vals(body);
  const e2=s=>String(s||'').replace(/([\\;,:\"])/g,'\\$1');
  switch(type){case 'wifi':return `WIFI:T:${v.sec||'WPA'};S:${e2(v.ssid)};${v.sec==='nopass'?'':'P:'+e2(v.pass)+';'}${v.hidden?'H:true;':''};`;
   case 'email':return `mailto:${v.to}?subject=${encodeURIComponent(v.subject||'')}&body=${encodeURIComponent(v.body||'')}`;
   case 'phone':return 'tel:'+v.num;case 'sms':return `sms:${v.num}?body=${encodeURIComponent(v.msg||'')}`;
   case 'vcard':return `BEGIN:VCARD\nVERSION:3.0\nFN:${v.name}\nTEL:${v.phone}\nEMAIL:${v.email}\nORG:${v.org}\nEND:VCARD`;
   case 'geo':return `geo:${v.lat},${v.lng}`;
   default:return v.url||v.text||'';}}
 function matrix(){const data=payload();if(!data||typeof qrcode==='undefined')return null;
  for(let ver=1;ver<=40;ver++){try{const q=qrcode(ver,ecc);q.addData(data);q.make();return q;}catch(e){}}
  return null;}
 function svgString(size){const q=matrix();if(!q)return '';const n=q.getModuleCount(),tot=n+margin*2;
  const fg=$(body,'[data-fg]').value,bg=$(body,'[data-bg]').value,round=$(body,'[data-round]').checked;
  let cells='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))
   cells+=round?`<circle cx="${c+margin+.5}" cy="${r+margin+.5}" r=".5"/>`:`<rect x="${c+margin}" y="${r+margin}" width="1" height="1"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${size}" height="${size}"><rect width="${tot}" height="${tot}" fill="${bg}"/><g fill="${fg}">${cells}</g></svg>`;}
 function render(){const q=matrix();
  $(body,'[data-qr]').innerHTML=q?svgString(320)
   :`<p class="jk-err">${fa('متن برای QR خیلی بلنده یا کتابخانه لود نشده','Content too long for a QR code, or library not loaded')}</p>`;
  const fg=$(body,'[data-fg]').value,bg=$(body,'[data-bg]').value;
  const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;};
  $(body,'[data-warn]').textContent=Math.abs(lum(fg)-lum(bg))<.35
   ?fa('⚠️ کنتراست کمه؛ شاید اسکن نشه','⚠️ Low contrast; may not scan'):'';
  const payEl=$(body,'[data-payload]');payEl.textContent=payload();payEl.title=payload();
  $(body,'[data-fghex]').value=fg.toUpperCase();$(body,'[data-bghex]').value=bg.toUpperCase();
  ui.status(q?`${fa('نسخه','Version')} · ${q.getModuleCount()}×${q.getModuleCount()} · ${ecc}`:fa('خطا','Error'));}
 bindRail(body,m=>{type=m;fields();render();});
 bindSeg(body,v=>{ecc=v;render();});
 $(body,'[data-margin]').oninput=e=>{margin=+e.target.value;
  $(body,'[data-marginval]').textContent=margin;render();};
 ['[data-fg]','[data-bg]','[data-round]'].forEach(s=>$(body,s).oninput=render);
 [['[data-fghex]','[data-fg]'],['[data-bghex]','[data-bg]']].forEach(([h,c])=>{
  $(body,h).onchange=e=>{let v=e.target.value.trim();if(v&&v[0]!=='#')v='#'+v;
   if(/^#[0-9a-f]{6}$/i.test(v))$(body,c).value=v;render();};});
 const wifiBtn=$(body,'[data-rail="wifi"]');
 if(wifiBtn){wifiBtn.style.minWidth='58px';const sm=wifiBtn.querySelector('small');
  if(sm)sm.style.whiteSpace='nowrap';}
 $(body,'[data-x=svg]').onclick=()=>dlText(svgString(1024),'anjamino-qr.svg','image/svg+xml');
 $(body,'[data-x=png]').onclick=()=>{const size=+$(body,'[data-size]').value||1024;
  const img=new Image();img.onload=()=>{const cv=document.createElement('canvas');cv.width=cv.height=size;
   cv.getContext('2d').drawImage(img,0,0,size,size);cv.toBlob(b=>dl(b,'anjamino-qr.png'));};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgString(size));};
 $(body,'[data-copy]').onclick=()=>copy(payload());
 fields();render();
 ui.onExport(()=>$(body,'[data-x=png]').click());ui.onSave(()=>copy(payload()));}

/* ===== unix timestamp: live clock + both directions ===== */
function unixTool(body,tool){
 const ui=shell(body,tool,fa('زمان فعلی یونیکس زنده‌ست؛ هر timestamp یا تاریخی رو به هم تبدیل کن.','Live current epoch; convert any timestamp or date both ways.'),
  railBtns([['now','🕐',fa('الان','Now')],['toDate','📅',fa('به تاریخ','To date')],
   ['toTs','🔢',fa('به timestamp','To timestamp')]],'now'),
  `<button class="jk-btn block" data-copy>${fa('کپی timestamp فعلی','Copy current timestamp')}</button>
   <button class="jk-btn block" data-now>${fa('پرکردن با الان','Fill with now')}</button>`,
  `<div data-live></div><div data-fields></div><div data-out></div>`);
 let mode='now';
 function drawFields(){
  $(body,'[data-fields]').innerHTML=mode==='toDate'
   ?`<div class="jk-grid2">${field('Timestamp',`<input class="jk-input mono" data-f="ts" type="text" inputmode="numeric" dir="ltr" autocomplete="off" spellcheck="false" value="${Math.floor(Date.now()/1e3)}">`)}
     ${field(fa('واحد','Unit'),`<select class="jk-input" data-f="unit">
      <option value="s">${fa('ثانیه','Seconds')}</option><option value="ms">${fa('میلی‌ثانیه','Milliseconds')}</option></select>`)}</div>`
   :mode==='toTs'?`<div class="jk-grid2">${field(fa('تاریخ و ساعت','Date & time'),
     `<input class="jk-input" data-f="when" type="datetime-local" value="${new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}">`)}</div>`:'';
  bindInputs(body,run);}
 function outFor(d){
  return cards([[fa('ثانیه','Seconds'),String(Math.floor(d.getTime()/1e3))],
   [fa('میلی‌ثانیه','Milliseconds'),String(d.getTime())],
   ['ISO 8601',d.toISOString()],[fa('محلی','Local'),locDT(d)],
   ['UTC',d.toUTCString()],[fa('نسبی','Relative'),relTime(d)]]);}
 function run(){
  const now=new Date();
  $(body,'[data-live]').innerHTML=bigHtml(fa('timestamp فعلی (ثانیه)','Current timestamp (seconds)'),
   String(Math.floor(now.getTime()/1e3)),locDT(now)+' · '+now.toISOString());
  if(mode==='toDate'){const v=vals(body);
   const d=new Date(num(v.ts)*(v.unit==='ms'?1:1000));
   $(body,'[data-out]').innerHTML=isNaN(d)?`<p class="jk-err">✕</p>`:outFor(d);}
  else if(mode==='toTs'){const d=dateVal(vals(body).when,now);
   $(body,'[data-out]').innerHTML=outFor(d);}
  else $(body,'[data-out]').innerHTML=outFor(now);
  ui.status(String(Math.floor(now.getTime()/1e3)));}
 bindRail(body,m=>{mode=m;drawFields();run();});
 $(body,'[data-copy]').onclick=()=>copy(String(Math.floor(Date.now()/1e3)));
 $(body,'[data-now]').onclick=()=>{drawFields();run();};
 ui.onExport(()=>copy(String(Math.floor(Date.now()/1e3))));
 ui.onSave(()=>copy(new Date().toISOString()));
 drawFields();run();every(1000,run);}

/* ===== number-to-words (en + fa) ===== */
const EN_ONES=['zero','one','two','three','four','five','six','seven','eight','nine','ten',
 'eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const EN_TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function enWords(n){n=Math.floor(Math.abs(n));if(n<20)return EN_ONES[n];
 if(n<100)return EN_TENS[Math.floor(n/10)]+(n%10?'-'+EN_ONES[n%10]:'');
 const scales=[[1e12,'trillion'],[1e9,'billion'],[1e6,'million'],[1e3,'thousand'],[100,'hundred']];
 for(const[v,name]of scales)if(n>=v){const q=Math.floor(n/v),r=n%v;
  return enWords(q)+' '+name+(r?' '+(v===100?'and ':'')+enWords(r):'');}
 return '';}
const FA_ONES=['صفر','یک','دو','سه','چهار','پنج','شش','هفت','هشت','نه','ده','یازده','دوازده','سیزده','چهارده','پانزده','شانزده','هفده','هجده','نوزده'];
const FA_TENS=['','','بیست','سی','چهل','پنجاه','شصت','هفتاد','هشتاد','نود'];
const FA_HUND=['','یکصد','دویست','سیصد','چهارصد','پانصد','ششصد','هفتصد','هشتصد','نهصد'];
function faWords(n){n=Math.floor(Math.abs(n));if(n<20)return FA_ONES[n];
 if(n<100)return FA_TENS[Math.floor(n/10)]+(n%10?' و '+FA_ONES[n%10]:'');
 if(n<1000)return FA_HUND[Math.floor(n/100)]+(n%100?' و '+faWords(n%100):'');
 const scales=[[1e12,'تریلیون'],[1e9,'میلیارد'],[1e6,'میلیون'],[1e3,'هزار']];
 for(const[v,name]of scales)if(n>=v){const q=Math.floor(n/v),r=n%v;
  return faWords(q)+' '+name+(r?' و '+faWords(r):'');}
 return '';}
const wordsOf=n=>(n<0?fa('منفی ','minus '):'')+(L==='fa'?faWords(n):enWords(n));

/* ===== per-tool bespoke configs ===== */
const CFG={
'percentage-calculator':{tip:['حالت رو از ریل انتخاب کن: درصد از عدد، چند درصد، افزایش/کاهش یا اختلاف.','Pick a mode on the rail: percent of, what percent, change or difference.'],
 modes:[['of','٪','درصد از','Percent of'],['what','؟','چند درصد','What percent'],
  ['change','↕','تغییر','Change'],['diff','Δ','اختلاف','Difference']],
 fieldsByMode:{of:[['p','درصد','Percent',15],['n','عدد','Number',200]],
  what:[['a','عدد اول','First number',30],['b','از عدد','Of number',200]],
  change:[['a','مقدار اولیه','Original',100],['b','مقدار جدید','New value',125]],
  diff:[['a','عدد اول','First number',80],['b','عدد دوم','Second number',100]]},
 formula:'p% of n = p/100 × n',
 compute(v,m){if(m==='of'){const r=num(v.p)/100*num(v.n);
   return{big:[fa('نتیجه','Result'),fmt(r)],cards:[[fa('باقی‌مانده','Remainder'),fmt(num(v.n)-r)],
    [fa('با اضافه‌کردن','With it added'),fmt(num(v.n)+r)]],
    bars:[[fa('بخش','Part'),r,fmt(r)],[fa('بقیه','Rest'),num(v.n)-r,fmt(num(v.n)-r),'#e39a2d']]};}
  if(m==='what'){const r=num(v.b)?num(v.a)/num(v.b)*100:NaN;
   return{big:[fa('درصد','Percent'),pct(r)],cards:[[fa('کسر','Fraction'),fmt(num(v.a))+' / '+fmt(num(v.b))]]};}
  if(m==='change'){const d=num(v.b)-num(v.a),r=num(v.a)?d/num(v.a)*100:NaN;
   return{big:[fa('تغییر','Change'),pct(r)],cards:[[fa('اختلاف','Difference'),fmt(d)],
    [fa('جهت','Direction'),d>0?fa('افزایش ↑','Increase ↑'):d<0?fa('کاهش ↓','Decrease ↓'):fa('بدون تغییر','No change')]]};}
  const avg=(num(v.a)+num(v.b))/2,r=avg?Math.abs(num(v.a)-num(v.b))/avg*100:NaN;
  return{big:[fa('اختلاف درصدی','Percentage difference'),pct(r)],
   cards:[[fa('اختلاف مطلق','Absolute difference'),fmt(Math.abs(num(v.a)-num(v.b)))],
    [fa('میانگین','Average'),fmt(avg)]]};}},
'percentage-change':{tip:['مقدار اولیه و جدید رو بنویس؛ درصد افزایش یا کاهش زنده حساب می‌شه.','Enter the original and new values; percent increase or decrease is live.'],
 fields:[['a','مقدار اولیه','Original value',100],['b','مقدار جدید','New value',80]],
 formula:'(new − old) / old × 100',
 presets:[['افزایش ۲۵٪','+25%',{a:100,b:125}],['کاهش ۲۰٪','−20%',{a:100,b:80}]],
 compute(v){const d=num(v.b)-num(v.a),r=num(v.a)?d/num(v.a)*100:NaN;
  return{big:[d>=0?fa('افزایش','Increase'):fa('کاهش','Decrease'),pct(Math.abs(r))],
   cards:[[fa('اختلاف','Difference'),fmt(d)],[fa('ضریب','Multiplier'),fmt(num(v.a)?num(v.b)/num(v.a):NaN,4)+'×']],
   bars:[[fa('اولیه','Original'),num(v.a),fmt(num(v.a))],[fa('جدید','New'),num(v.b),fmt(num(v.b)),'#12804a']]};}},
'ratio-calculator':{tip:['نسبت رو ساده کن یا معادله a : b = c : x رو حل کن.','Simplify a ratio or solve a : b = c : x.'],
 modes:[['simplify','÷','ساده‌سازی','Simplify'],['solve','x','حل معادله','Solve']],
 fieldsByMode:{simplify:[['a','a',3],['b','b',9]],
  solve:[['a','a',2],['b','b',3],['c','c',10]]},
 compute(v,m){if(m==='simplify'){const a=num(v.a),b=num(v.b),g=gcd2(Math.round(a),Math.round(b))||1;
   return{big:[fa('نسبت ساده','Simplified ratio'),fmt(a/g,4)+' : '+fmt(b/g,4)],
    cards:[[fa('مقدار دهدهی','Decimal'),fmt(b?a/b:NaN,6)],[fa('درصد','Percent'),pct(b?a/b*100:NaN)],
     [fa('سهم a از کل','Share of a'),pct(a+b?a/(a+b)*100:NaN)]],
    bars:[['a',a,fmt(a)],['b',b,fmt(b),'#e39a2d']]};}
  const x=num(v.a)?num(v.b)*num(v.c)/num(v.a):NaN;
  return{big:['x',fmt(x,6)],cards:[[fa('معادله','Equation'),
   `${fmt(num(v.a))} : ${fmt(num(v.b))} = ${fmt(num(v.c))} : ${fmt(x,4)}`]]};}},
'proportion-calculator':{tip:['تناسب a : b = c : x رو حل کن و نسبت رو هم ساده ببین.','Solve a : b = c : x and see the simplified ratio too.'],
 fields:[['a','a',4],['b','b',6],['c','c',14]],formula:'x = b × c / a',
 compute(v){const a=num(v.a),b=num(v.b),c=num(v.c),x=a?b*c/a:NaN,g=gcd2(Math.round(a),Math.round(b))||1;
  return{big:['x',fmt(x,6)],cards:[[fa('نسبت ساده','Simplified'),fmt(a/g,4)+' : '+fmt(b/g,4)],
   [fa('ضریب مقیاس','Scale factor'),fmt(a?c/a:NaN,4)+'×'],
   [fa('بررسی','Check'),fmt(a?b/a:NaN,6)+' = '+fmt(c?x/c:NaN,6)]]};}},
'compound-interest':{tip:['سرمایه، سود سالانه و واریز ماهانه؛ رشد سال‌به‌سال با جدول و نمودار.','Principal, annual rate and monthly deposit; year-by-year growth with table and bars.'],
 fields:[['p','سرمایه اولیه','Principal',10000000,'money'],['rate','سود سالانه ٪','Annual rate %',20,'fanum'],
  ['years','سال','Years',5,'fanum'],['monthly','واریز ماهانه','Monthly deposit',500000,'money'],
  ['freq','دفعات ترکیب در سال','Compounds / year',12,'select',[[12,'12'],[4,'4'],[2,'2'],[1,'1'],[365,'365']]]],
 formula:'A = P(1+r/n)^(nt) + PMT·[((1+r/n)^(nt)−1)/(r/n)]',
 presets:[['پس‌انداز ماهانه','Monthly saving',{p:0,monthly:1000000,rate:18,years:3}],
  ['سرمایه یکجا','Lump sum',{p:50000000,monthly:0,rate:22,years:5}]],
 compute(v){const P=num(v.p),r=num(v.rate)/100,n=+v.freq||12,years=Math.max(0,num(v.years)),pmt=num(v.monthly);
  const i=r/n,periods=Math.round(years*n);
  const fv=P*Math.pow(1+i,periods)+(i?pmt*(Math.pow(1+i,periods)-1)/i:pmt*periods);
  const paid=P+pmt*periods,rows=[];
  for(let y=1;y<=Math.ceil(years);y++){const k=Math.min(periods,y*n);
   const bal=P*Math.pow(1+i,k)+(i?pmt*(Math.pow(1+i,k)-1)/i:pmt*k);
   rows.push([fmt0(y),money(bal),money(P+pmt*k),money(bal-P-pmt*k)]);}
  return{big:[fa('مبلغ نهایی','Future value'),money(fv)],
   cards:[[fa('کل واریز','Total deposited'),money(paid)],[fa('سود','Interest earned'),money(fv-paid)],
    [fa('بازده کل','Total return'),pct(paid?(fv-paid)/paid*100:NaN)]],
   bars:[[fa('واریز','Deposited'),paid,money(paid),'#12804a'],[fa('سود','Interest'),fv-paid,money(fv-paid),'#e39a2d']],
   table:{head:[fa('سال','Year'),fa('موجودی','Balance'),fa('واریز','Deposited'),fa('سود','Interest')],rows}};}},
'cagr-calculator':{tip:['ارزش شروع و پایان و مدت؛ نرخ رشد مرکب سالانه.','Start value, end value and period; compound annual growth rate.'],
 fields:[['a','ارزش شروع','Start value',10000000],['b','ارزش پایان','End value',18000000],['years','سال','Years',3]],
 formula:'CAGR = (end/start)^(1/years) − 1',
 compute(v){const a=num(v.a),b=num(v.b),y=num(v.years);
  const r=a>0&&y>0?Math.pow(b/a,1/y)-1:NaN;
  return{big:['CAGR',pct(r*100)],cards:[[fa('رشد کل','Total growth'),pct(a?(b-a)/a*100:NaN)],
   [fa('سود','Gain'),money(b-a)],[fa('دوبرابر شدن','Doubling time'),
    isFinite(r)&&r>0?fmt(Math.log(2)/Math.log(1+r),1)+' '+fa('سال','years'):'—']],
   table:{head:[fa('سال','Year'),fa('ارزش با همین نرخ','Value at this rate')],
    rows:Array.from({length:Math.min(20,Math.ceil(y))},(_,k)=>[fmt0(k+1),money(a*Math.pow(1+r,k+1))])}};}},
'loan-calculator':{tip:['مبلغ، سود و مدت وام؛ قسط ماهانه، کل سود و جدول استهلاک.','Loan amount, rate and term; monthly payment, total interest and amortization.'],
 fields:[['p','مبلغ وام','Loan amount',100000000,'money'],['rate','سود سالانه ٪','Annual rate %',23,'fanum'],
  ['months','مدت (ماه)','Term (months)',36,'fanum']],
 presets:[['وام ۳ ساله','3-year loan',{p:100000000,rate:23,months:36}],
  ['وام کوتاه','Short loan',{p:20000000,rate:18,months:12}]],
 compute:v=>loanOut(num(v.p),num(v.rate),Math.max(1,Math.round(num(v.months))))},
'emi-calculator':{tip:['قسط ثابت ماهانه (EMI) برای هر وام، با تفکیک اصل و سود.','Equated monthly installment for any loan, split into principal and interest.'],
 fields:[['p','اصل وام','Principal',50000000],['rate','سود سالانه ٪','Annual rate %',20],
  ['months','تعداد قسط','Installments',24]],formula:'EMI = P·r(1+r)^n / ((1+r)^n − 1)',
 compute:v=>loanOut(num(v.p),num(v.rate),Math.max(1,Math.round(num(v.months))))},
'mortgage-calculator':{tip:['قیمت خونه، پیش‌پرداخت و وام؛ قسط ماهانه با هزینه‌های جانبی.','Home price, down payment and loan; monthly payment with extra costs.'],
 fields:[['price','قیمت ملک','Home price',3000000000],['down','پیش‌پرداخت','Down payment',1000000000],
  ['rate','سود سالانه ٪','Annual rate %',18],['years','مدت (سال)','Term (years)',10],
  ['extra','هزینه ماهانه جانبی','Monthly extras',0]],
 compute(v){const P=Math.max(0,num(v.price)-num(v.down)),months=Math.max(1,Math.round(num(v.years)*12));
  const a=amortTable(P,num(v.rate),months),extra=num(v.extra);
  return{big:[fa('پرداخت ماهانه','Monthly payment'),money(a.pmt+extra)],
   cards:[[fa('مبلغ وام','Loan amount'),money(P)],[fa('قسط وام','Loan payment'),money(a.pmt)],
    [fa('کل سود','Total interest'),money(a.totInt)],[fa('کل پرداخت','Total paid'),money(num(v.down)+a.total+extra*months)],
    [fa('سهم پیش‌پرداخت','Down payment share'),pct(num(v.price)?num(v.down)/num(v.price)*100:NaN)]],
   bars:[[fa('پیش‌پرداخت','Down'),num(v.down),money(num(v.down)),'#12804a'],
    [fa('اصل وام','Principal'),P,money(P)],[fa('سود','Interest'),a.totInt,money(a.totInt),'#d4291b']],
   table:{head:amortHead(),rows:a.rows}};}},
'simple-interest':{tip:['سود ساده روی اصل، بدون ترکیب؛ با جدول سالانه.','Simple interest on principal, no compounding; with a yearly table.'],
 fields:[['p','اصل','Principal',10000000],['rate','نرخ سالانه ٪','Annual rate %',18],['years','سال','Years',3]],
 formula:'I = P × r × t',
 compute(v){const P=num(v.p),r=num(v.rate)/100,y=num(v.years),interest=P*r*y;
  return{big:[fa('مبلغ نهایی','Final amount'),money(P+interest)],
   cards:[[fa('سود','Interest'),money(interest)],[fa('سود ماهانه','Per month'),money(y?interest/(y*12):0)]],
   table:{head:[fa('سال','Year'),fa('سود انباشته','Interest so far'),fa('موجودی','Balance')],
    rows:Array.from({length:Math.min(30,Math.ceil(y))},(_,k)=>
     [fmt0(k+1),money(P*r*(k+1)),money(P+P*r*(k+1))])}};}},
'sip-calculator':{tip:['سرمایه‌گذاری ماهانه منظم؛ ارزش آینده با بازده مورد انتظار.','Regular monthly investment; future value at an expected return.'],
 fields:[['monthly','واریز ماهانه','Monthly investment',1000000],['rate','بازده سالانه ٪','Expected return %',25],
  ['years','سال','Years',10]],formula:'FV = PMT·[((1+i)^n −1)/i]·(1+i)',
 compute(v){const pmt=num(v.monthly),i=num(v.rate)/100/12,n=Math.round(num(v.years)*12);
  const fv=i?pmt*(Math.pow(1+i,n)-1)/i*(1+i):pmt*n,paid=pmt*n;
  return{big:[fa('ارزش آینده','Future value'),money(fv)],
   cards:[[fa('کل واریز','Invested'),money(paid)],[fa('سود','Gains'),money(fv-paid)],
    [fa('ضریب رشد','Growth multiple'),fmt(paid?fv/paid:NaN,2)+'×']],
   bars:[[fa('واریز','Invested'),paid,money(paid),'#12804a'],[fa('سود','Gains'),fv-paid,money(fv-paid),'#e39a2d']],
   table:{head:[fa('سال','Year'),fa('واریز','Invested'),fa('ارزش','Value')],
    rows:Array.from({length:Math.min(30,Math.ceil(num(v.years)))},(_,k)=>{const m=(k+1)*12;
     return[fmt0(k+1),money(pmt*m),money(i?pmt*(Math.pow(1+i,m)-1)/i*(1+i):pmt*m)];})}};}},
'inflation-calculator':{tip:['تورم سالانه چطور قدرت خرید رو کم می‌کنه؛ هزینه آینده و ارزش واقعی.','How inflation erodes purchasing power; future cost and real value.'],
 fields:[['amount','مبلغ امروز','Amount today',10000000],['rate','تورم سالانه ٪','Inflation % / year',40],
  ['years','سال','Years',5]],formula:'future = amount × (1+inflation)^years',
 compute(v){const a=num(v.amount),r=num(v.rate)/100,y=num(v.years);
  const future=a*Math.pow(1+r,y),real=a/Math.pow(1+r,y);
  return{big:[fa('هزینه آینده','Future cost'),money(future)],
   cards:[[fa('قدرت خرید واقعی','Real purchasing power'),money(real)],
    [fa('کاهش قدرت خرید','Purchasing power lost'),pct(a?(1-real/a)*100:NaN)],
    [fa('نیمه‌شدن ارزش','Value halves in'),r>0?fmt(Math.log(2)/Math.log(1+r),1)+' '+fa('سال','years'):'—']],
   table:{head:[fa('سال','Year'),fa('هزینه همان سبد','Cost of same basket'),fa('ارزش واقعی پول','Real value')],
    rows:Array.from({length:Math.min(30,Math.ceil(y))},(_,k)=>
     [fmt0(k+1),money(a*Math.pow(1+r,k+1)),money(a/Math.pow(1+r,k+1))])}};}},
'savings-goal':{tip:['هدف، موجودی فعلی و پس‌انداز ماهانه؛ چند ماه تا رسیدن؟','Target, current savings and monthly deposit; how many months to go?'],
 fields:[['goal','هدف','Goal',100000000],['have','موجودی فعلی','Already saved',20000000],
  ['monthly','پس‌انداز ماهانه','Monthly saving',5000000],['rate','سود سالانه ٪','Annual rate %',15]],
 compute(v){const goal=num(v.goal),i=num(v.rate)/100/12,pmt=num(v.monthly);
  let bal=num(v.have),months=0;
  while(bal<goal&&months<1200){bal=bal*(1+i)+pmt;months++;}
  const reached=bal>=goal;
  return{big:[fa('زمان تا هدف','Time to goal'),
    reached?fmt0(months)+' '+fa('ماه','months')+' ('+fmt(months/12,1)+' '+fa('سال','years')+')':fa('بیش از ۱۰۰ سال','Over 100 years')],
   cards:[[fa('موجودی نهایی','Final balance'),money(bal)],
    [fa('کل واریز','Total deposited'),money(num(v.have)+pmt*months)],
    [fa('سود','Interest'),money(bal-num(v.have)-pmt*months)],
    [fa('تاریخ رسیدن','Reach date'),locDate(new Date(Date.now()+months*30.44*864e5))]],
   bars:[[fa('موجودی فعلی','Saved'),num(v.have),money(num(v.have)),'#12804a'],
    [fa('هدف','Goal'),goal,money(goal)]]};}},
'rule-of-72':{tip:['با نرخ بازده سالانه، سرمایه چند ساله دوبرابر می‌شه؟','At a given annual return, how long until money doubles?'],
 fields:[['rate','بازده سالانه ٪','Annual return %',24],['amount','مبلغ (اختیاری)','Amount (optional)',10000000]],
 formula:'years ≈ 72 / rate',
 compute(v){const r=num(v.rate),approx=r?72/r:NaN,
   exact=r>0?Math.log(2)/Math.log(1+r/100):NaN;
  return{big:[fa('دوبرابر شدن','Doubling time'),fmt(approx,1)+' '+fa('سال','years')],
   cards:[[fa('دقیق','Exact'),fmt(exact,2)+' '+fa('سال','years')],
    [fa('چهاربرابر','Quadrupling'),fmt(approx*2,1)+' '+fa('سال','years')],
    [fa('مبلغ دوبرابر','Doubled amount'),money(num(v.amount)*2)]],
   table:{head:[fa('نرخ ٪','Rate %'),fa('سال تا دوبرابر','Years to double')],
    rows:[5,10,15,20,25,30,40,50].map(x=>[fmt0(x),fmt(72/x,1)])}};}},
'unit-price':{tip:['دو بسته رو مقایسه کن؛ کدوم به‌ازای هر واحد ارزون‌تره؟','Compare two packs; which is cheaper per unit?'],
 fields:[['p1','قیمت بسته ۱','Pack 1 price',45000],['q1','مقدار بسته ۱','Pack 1 quantity',500],
  ['p2','قیمت بسته ۲','Pack 2 price',80000],['q2','مقدار بسته ۲','Pack 2 quantity',1000],
  ['unit','واحد','Unit',fa('گرم','g'),'text']],
 compute(v){const u1=num(v.q1)?num(v.p1)/num(v.q1):NaN,u2=num(v.q2)?num(v.p2)/num(v.q2):NaN;
  const win=u1<u2?1:u2<u1?2:0,save=Math.max(u1,u2)?Math.abs(u1-u2)/Math.max(u1,u2)*100:NaN;
  return{big:[fa('به‌صرفه‌تر','Better value'),win?fa('بسته ','Pack ')+fmt0(win):fa('مساوی','Tie')],
   cards:[[fa('قیمت هر واحد ۱','Unit price 1'),fmt(u1)+' / '+v.unit],
    [fa('قیمت هر واحد ۲','Unit price 2'),fmt(u2)+' / '+v.unit],
    [fa('صرفه‌جویی','Saving'),pct(save)]],
   bars:[[fa('بسته ۱','Pack 1'),u1,fmt(u1)],[fa('بسته ۲','Pack 2'),u2,fmt(u2),'#12804a']]};}},
'vat-calculator':{tip:['مالیات بر ارزش افزوده رو به قیمت اضافه یا ازش جدا کن.','Add tax to a price or extract it from a tax-inclusive price.'],
 modes:[['add','+','افزودن مالیات','Add tax'],['remove','−','جداکردن مالیات','Remove tax']],
 fields:[['amount','مبلغ','Amount',1000000],['rate','نرخ مالیات ٪','Tax rate %',10]],
 presets:[['ایران ۱۰٪','Iran 10%',{rate:10}],['۹٪','9%',{rate:9}]],
 compute(v,m){const a=num(v.amount),r=num(v.rate)/100;
  const net=m==='add'?a:a/(1+r),tax=net*r,gross=net+tax;
  return{big:[m==='add'?fa('قیمت با مالیات','Price incl. tax'):fa('قیمت بدون مالیات','Price excl. tax'),
    money(m==='add'?gross:net)],
   cards:[[fa('مبلغ خالص','Net'),money(net)],[fa('مالیات','Tax'),money(tax)],
    [fa('مبلغ ناخالص','Gross'),money(gross)]],
   bars:[[fa('خالص','Net'),net,money(net),'#12804a'],[fa('مالیات','Tax'),tax,money(tax),'#d4291b']]};}},
'discount-calculator':{tip:['تخفیف اصلی و تخفیف اضافه روی هم؛ قیمت نهایی و کل صرفه‌جویی.','Main discount plus a stacked extra; final price and total saving.'],
 fields:[['price','قیمت','Price',500000],['d1','تخفیف ٪','Discount %',20],
  ['d2','تخفیف اضافه ٪','Extra discount %',0],['tax','مالیات ٪','Tax %',0]],
 presets:[['حراج ۵۰٪','50% sale',{d1:50,d2:0}],['۲۰+۱۰','20+10 stacked',{d1:20,d2:10}]],
 compute(v){const p=num(v.price),after=p*(1-num(v.d1)/100)*(1-num(v.d2)/100),
   final=after*(1+num(v.tax)/100);
  return{big:[fa('قیمت نهایی','Final price'),money(final)],
   cards:[[fa('صرفه‌جویی','You save'),money(p-after)],
    [fa('تخفیف مؤثر','Effective discount'),pct(p?(1-after/p)*100:NaN)],
    [fa('بعد از تخفیف','After discounts'),money(after)],
    [fa('مالیات','Tax'),money(final-after)]],
   bars:[[fa('قیمت نهایی','Final'),final,money(final),'#12804a'],
    [fa('صرفه‌جویی','Saved'),p-after,money(p-after),'#e39a2d']]};}},
'tip-calculator':{tip:['انعام و تقسیم صورت‌حساب بین نفرات، با گردکردن دلخواه.','Tip and split the bill between people, with optional rounding.'],
 fields:[['bill','صورت‌حساب','Bill',850000],['tip','انعام ٪','Tip %',10],
  ['people','نفرات','People',4],['round','گردکردن سهم به بالا','Round each share up',false,'check']],
 presets:[['۱۰٪','10%',{tip:10}],['۱۵٪','15%',{tip:15}],['۲۰٪','20%',{tip:20}],['بدون انعام','No tip',{tip:0}]],
 compute(v){const bill=num(v.bill),tip=bill*num(v.tip)/100,total=bill+tip,
   people=Math.max(1,Math.round(num(v.people)));
  let each=total/people;if(v.round)each=Math.ceil(each/1000)*1000;
  return{big:[fa('سهم هر نفر','Each person pays'),money(each)],
   cards:[[fa('انعام','Tip'),money(tip)],[fa('کل با انعام','Total with tip'),money(total)],
    [fa('انعام هر نفر','Tip per person'),money(tip/people)]],
   bars:[[fa('صورت‌حساب','Bill'),bill,money(bill)],[fa('انعام','Tip'),tip,money(tip),'#e39a2d']]};}},
'split-bill':{tip:['صورت‌حساب و انعام رو بین نفرات تقسیم کن؛ سهم‌های نابرابر هم می‌شه.','Split bill and tip between people; unequal shares supported.'],
 fields:[['bill','صورت‌حساب','Bill',1200000],['tip','انعام ٪','Tip %',10],
  ['people','نفرات','People',3],['weights','وزن سهم‌ها (اختیاری)','Share weights (optional)','','text']],
 compute(v){const bill=num(v.bill),total=bill*(1+num(v.tip)/100);
  let w=parseList(v.weights).filter(x=>x>0);
  const people=Math.max(1,Math.round(num(v.people)));
  if(!w.length)w=Array(people).fill(1);
  const sum=w.reduce((a,b)=>a+b,0);
  const rows=w.map((x,i)=>[fa('نفر ','Person ')+fmt0(i+1),fmt(x),money(total*x/sum)]);
  return{big:[fa('کل با انعام','Total with tip'),money(total)],
   cards:[[fa('انعام','Tip'),money(total-bill)],[fa('سهم برابر','Equal share'),money(total/w.length)]],
   table:{head:[fa('نفر','Person'),fa('وزن','Weight'),fa('سهم','Share')],rows}};}},
'average-calculator':{tip:['لیست عددها رو با فاصله یا ویرگول بنویس؛ میانگین، میانه و پراکندگی.','Paste numbers separated by spaces or commas; mean, median and spread.'],
 fields:[['list','عددها','Numbers','12 18 24 30 42','area']],
 compute(v){const a=parseList(v.list).sort((x,y)=>x-y);
  if(!a.length)return{big:[fa('میانگین','Mean'),'—'],note:fa('حداقل یک عدد بنویس','Enter at least one number')};
  const sum=a.reduce((x,y)=>x+y,0),mean=sum/a.length;
  const median=a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;
  const sd=Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/a.length);
  return{big:[fa('میانگین','Mean'),fmt(mean,4)],
   cards:[[fa('تعداد','Count'),fmt0(a.length)],[fa('مجموع','Sum'),fmt(sum)],
    [fa('میانه','Median'),fmt(median)],[fa('کمترین','Min'),fmt(a[0])],
    [fa('بیشترین','Max'),fmt(a[a.length-1])],[fa('انحراف معیار','Std. deviation'),fmt(sd,4)]],
   bars:a.slice(0,12).map((x,i)=>[fmt0(i+1),x,fmt(x)]),
   table:{head:['#',fa('عدد','Value')],rows:a.map((x,i)=>[fmt0(i+1),fmt(x)])}};}},
'weighted-average':{tip:['هر خط: مقدار وزن — میانگین وزن‌دار نمره‌ها یا قیمت‌ها.','One line each: value weight — weighted mean of grades or prices.'],
 fields:[['list','مقدار وزن (هر خط یکی)','Value weight (one per line)','18 3\n15 2\n20 1','area']],
 compute(v){const pairs=String(v.list||'').split('\n').map(l=>parseList(l))
   .filter(p=>p.length>=2);
  if(!pairs.length)return{big:[fa('میانگین وزن‌دار','Weighted mean'),'—'],
   note:fa('هر خط: مقدار و وزن','Each line: value and weight')};
  const sw=pairs.reduce((s,p)=>s+p[1],0),mean=pairs.reduce((s,p)=>s+p[0]*p[1],0)/sw;
  const plain=pairs.reduce((s,p)=>s+p[0],0)/pairs.length;
  return{big:[fa('میانگین وزن‌دار','Weighted mean'),fmt(mean,4)],
   cards:[[fa('میانگین ساده','Plain mean'),fmt(plain,4)],[fa('مجموع وزن‌ها','Total weight'),fmt(sw)]],
   table:{head:[fa('مقدار','Value'),fa('وزن','Weight'),fa('سهم','Contribution')],
    rows:pairs.map(([x,w])=>[fmt(x),fmt(w),fmt(x*w)])}};}},
'prime-checker':{tip:['اوله یا نه؟ تجزیه به عامل‌های اول و عدد اول بعدی.','Is it prime? Prime factorization and the next prime.'],
 fields:[['n','عدد','Number',97]],
 compute(v){let n=Math.floor(Math.abs(num(v.n)));
  const isP=x=>{if(x<2)return false;for(let d=2;d*d<=x;d++)if(x%d===0)return false;return true;};
  const factors=[];let x=n;
  for(let d=2;d*d<=x;d++)while(x%d===0){factors.push(d);x/=d;}
  if(x>1)factors.push(x);
  let next=n+1;while(!isP(next))next++;
  let prev=n-1;while(prev>=2&&!isP(prev))prev--;
  return{big:[fmt0(n),isP(n)?fa('عدد اوله ✓','Prime ✓'):fa('اول نیست','Not prime')],
   cards:[[fa('تجزیه','Factorization'),factors.length?factors.join(' × '):'—'],
    [fa('اول بعدی','Next prime'),fmt0(next)],
    [fa('اول قبلی','Previous prime'),prev>=2?fmt0(prev):'—'],
    [fa('تعداد عامل‌ها','Prime factors'),fmt0(factors.length)]]};}},
'gcd-lcm':{tip:['بزرگ‌ترین مقسوم‌علیه مشترک و کوچک‌ترین مضرب مشترک چند عدد.','Greatest common divisor and least common multiple of several numbers.'],
 fields:[['list','عددها','Numbers','24 36 60','text']],
 compute(v){const a=parseList(v.list).map(x=>Math.abs(Math.round(x))).filter(x=>x>0);
  if(a.length<2)return{big:['GCD','—'],note:fa('حداقل دو عدد بنویس','Enter at least two numbers')};
  const g=a.reduce(gcd2),l=a.reduce((x,y)=>x/gcd2(x,y)*y);
  return{big:['GCD · LCM',fmt0(g)+' · '+fmt0(l)],
   cards:[['GCD',fmt0(g)],['LCM',fmt0(l)],
    [fa('عددها','Numbers'),a.join(', ')],
    [fa('ساده‌شده با GCD','Divided by GCD'),a.map(x=>fmt0(x/g)).join(' : ')]]};}},
'factorial-calculator':{tip:['فاکتوریل دقیق با عدد بزرگ (BigInt)، بدون گردکردن.','Exact factorial with big integers, no rounding.'],
 fields:[['n','n',20]],
 compute(v){const n=Math.max(0,Math.min(1000,Math.floor(num(v.n))));
  let f=1n;for(let k=2n;k<=BigInt(n);k++)f*=k;
  const s=f.toString();
  return{big:[fmt0(n)+'!',s.length>40?s.slice(0,40)+'…':s],
   cards:[[fa('تعداد رقم','Digits'),fmt0(s.length)],
    [fa('صفرهای انتهایی','Trailing zeros'),fmt0((s.match(/0*$/)||[''])[0].length)],
    [fa('تقریبی علمی','Scientific'),n>1?Number(f).toExponential(4):s]],
   text:n+'! = '+s,
   table:{head:['n','n!'],rows:Array.from({length:Math.min(15,n)},(_,k)=>{
     let g=1n;for(let j=2n;j<=BigInt(k+1);j++)g*=j;return[fmt0(k+1),g.toString()];})}};}},
'exponent-calculator':{tip:['توان و ریشه nام، با لگاریتم و معکوس.','Powers and nth roots, with logarithm and reciprocal.'],
 fields:[['base','پایه','Base',2],['exp','توان','Exponent',10]],
 compute(v){const b=num(v.base),e=num(v.exp),p=Math.pow(b,e);
  return{big:[fmt(b)+' ^ '+fmt(e),fmt(p,6)],
   cards:[[fa('ریشه با همین توان','Root (same index)'),e?fmt(Math.pow(b,1/e),6):'—'],
    [fa('معکوس','Reciprocal'),p?fmt(1/p,8):'—'],
    ['log₁₀',p>0?fmt(Math.log10(p),6):'—'],
    [fa('جذر پایه','Square root of base'),b>=0?fmt(Math.sqrt(b),6):'—']],
   table:{head:[fa('توان','Power'),fa('مقدار','Value')],
    rows:[1,2,3,4,5,10].map(k=>[fmt(b)+' ^ '+k,fmt(Math.pow(b,k),4)])}};}},
'logarithm-calculator':{tip:['لگاریتم در هر پایه، به‌همراه ln و log₂ و آنتی‌لگاریتم.','Log in any base, plus ln, log₂ and the antilog.'],
 fields:[['x','عدد','Number',1000],['base','پایه','Base',10]],
 formula:'log_b(x) = ln(x) / ln(b)',
 compute(v){const x=num(v.x),b=num(v.base);
  const ok=x>0&&b>0&&b!==1,r=ok?Math.log(x)/Math.log(b):NaN;
  return{big:['log'+(b===10?'₁₀':b===2?'₂':'')+'('+fmt(x)+')',fmt(r,8)],
   cards:[['ln',x>0?fmt(Math.log(x),8):'—'],['log₂',x>0?fmt(Math.log2(x),8):'—'],
    ['log₁₀',x>0?fmt(Math.log10(x),8):'—'],
    [fa('بررسی','Check'),isFinite(r)?fmt(b)+' ^ '+fmt(r,4)+' = '+fmt(Math.pow(b,r),4):'—']]};}},
'modulo-calculator':{tip:['باقیمانده ریاضی (همیشه نامنفی) در برابر باقیمانده برنامه‌نویسی.','Mathematical modulo (always non-negative) vs programming remainder.'],
 fields:[['a','عدد','Dividend',-17],['b','مقسوم‌علیه','Divisor',5]],
 compute(v){const a=num(v.a),b=num(v.b);
  const q=b?Math.floor(a/b):NaN,mod=b?a-b*q:NaN,rem=b?a%b:NaN;
  return{big:[fmt(a)+' mod '+fmt(b),fmt(mod,6)],
   cards:[[fa('خارج‌قسمت','Quotient'),fmt(q,6)],
    [fa('باقیمانده برنامه‌نویسی','Remainder (%)'),fmt(rem,6)],
    [fa('بررسی','Check'),fmt(b)+' × '+fmt(q)+' + '+fmt(mod)+' = '+fmt(b*q+mod)]]};}},
'quadratic-solver':{tip:['ریشه‌های حقیقی یا مختلط ax² + bx + c با دلتا و رأس سهمی.','Real or complex roots of ax² + bx + c, with discriminant and vertex.'],
 fields:[['a','a',1],['b','b',-5],['c','c',6]],formula:'x = (−b ± √(b²−4ac)) / 2a',
 compute(v){const a=num(v.a),b=num(v.b),c=num(v.c);
  if(!a)return{big:['x',b?fmt(-c/b,6):'—'],note:fa('a صفره؛ معادله خطیه','a is zero; the equation is linear')};
  const d=b*b-4*a*c,vx=-b/(2*a),vy=c-b*b/(4*a);
  let roots;
  if(d>0)roots=[(-b+Math.sqrt(d))/(2*a),(-b-Math.sqrt(d))/(2*a)].map(x=>fmt(x,6)).join(' ، ');
  else if(d===0)roots=fmt(vx,6)+' ('+fa('ریشه مضاعف','double root')+')';
  else roots=fmt(vx,4)+' ± '+fmt(Math.sqrt(-d)/(2*Math.abs(a)),4)+'i';
  return{big:[fa('ریشه‌ها','Roots'),roots],
   cards:[['Δ',fmt(d)],[fa('رأس سهمی','Vertex'),'('+fmt(vx,4)+' ، '+fmt(vy,4)+')'],
    [fa('محور تقارن','Axis'),'x = '+fmt(vx,4)],
    [fa('جهت دهانه','Opens'),a>0?fa('رو به بالا ∪','Upward ∪'):fa('رو به پایین ∩','Downward ∩')]],
   steps:[`${fmt(a)}x² + ${fmt(b)}x + ${fmt(c)} = 0`,`Δ = ${fmt(b)}² − 4·${fmt(a)}·${fmt(c)} = ${fmt(d)}`]};}},
'fraction-calculator':{tip:['جمع، تفریق، ضرب و تقسیم کسرها با ساده‌سازی و عدد مخلوط.','Add, subtract, multiply and divide fractions, simplified with mixed numbers.'],
 modes:[['add','+','جمع','Add'],['sub','−','تفریق','Subtract'],['mul','×','ضرب','Multiply'],['div','÷','تقسیم','Divide']],
 fields:[['n1','صورت ۱','Numerator 1',3],['d1','مخرج ۱','Denominator 1',4],
  ['n2','صورت ۲','Numerator 2',5],['d2','مخرج ۲','Denominator 2',6]],
 compute(v,m){const n1=num(v.n1),d1=num(v.d1)||1,n2=num(v.n2),d2=num(v.d2)||1;
  let n,d;
  if(m==='add'){n=n1*d2+n2*d1;d=d1*d2;}else if(m==='sub'){n=n1*d2-n2*d1;d=d1*d2;}
  else if(m==='mul'){n=n1*n2;d=d1*d2;}else{n=n1*d2;d=d1*n2;}
  if(d<0){n=-n;d=-d;}
  const g=gcd2(Math.round(n),Math.round(d))||1,sn=n/g,sd=d/g;
  const whole=Math.trunc(sn/sd),rem=Math.abs(sn%sd);
  return{big:[fa('نتیجه','Result'),sd===1?fmt(sn):fmt(sn)+' / '+fmt(sd)],
   cards:[[fa('دهدهی','Decimal'),fmt(sd?sn/sd:NaN,6)],[fa('درصد','Percent'),pct(sd?sn/sd*100:NaN)],
    [fa('عدد مخلوط','Mixed number'),rem?fmt(whole)+' '+fmt(rem)+'/'+fmt(sd):fmt(whole)]]};}},
'time-calculator':{tip:['ساعت و دقیقه و ثانیه رو جمع یا تفریق کن؛ قالب HH:MM:SS هم قبول می‌کنه.','Add or subtract hours, minutes and seconds; HH:MM:SS works too.'],
 modes:[['add','+','جمع','Add'],['sub','−','تفریق','Subtract']],
 fields:[['a','زمان اول','First time','02:30:00','text'],['b','زمان دوم','Second time','01:45:30','text']],
 compute(v,m){const parse=s=>{const p=String(s).split(':').map(x=>num(x));
   return p.length===3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]*60;};
  const a=parse(v.a),b=parse(v.b),r=m==='add'?a+b:a-b;
  return{big:[fa('نتیجه','Result'),(r<0?'−':'')+hms(Math.abs(r))],
   cards:[[fa('ثانیه','Seconds'),fmt0(r)],[fa('دقیقه','Minutes'),fmt(r/60,2)],
    [fa('ساعت دهدهی','Decimal hours'),fmt(r/3600,4)],
    [fa('روز','Days'),fmt(r/86400,4)]]};}},
'duration-calculator':{tip:['مدت‌ها رو مثل 1h 30m یا 2:20:00 جمع کن؛ خروجی ISO 8601 هم داره.','Add durations like 1h 30m or 2:20:00; ISO 8601 output included.'],
 fields:[['list','مدت‌ها (هر خط یکی)','Durations (one per line)','1h 30m\n2:20:00\n45m','area']],
 compute(v){const parse=s=>{s=String(s).trim();if(!s)return 0;
   if(s.includes(':')){const p=s.split(':').map(x=>num(x));
    return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+(p[1]||0);}
   let t=0;const re=/([\d.]+)\s*(d|h|m|s)/g;let m;
   while((m=re.exec(s)))t+=parseFloat(m[1])*({d:86400,h:3600,m:60,s:1}[m[2]]);
   return t||num(s)*60;};
  const parts=String(v.list||'').split('\n').map(parse),total=parts.reduce((a,b)=>a+b,0);
  const iso='P'+Math.floor(total/86400)+'DT'+Math.floor(total%86400/3600)+'H'+
   Math.floor(total%3600/60)+'M'+Math.floor(total%60)+'S';
  return{big:[fa('مجموع','Total'),hms(total)],
   cards:[[fa('ثانیه','Seconds'),fmt0(total)],[fa('دقیقه','Minutes'),fmt(total/60,2)],
    [fa('ساعت دهدهی','Decimal hours'),fmt(total/3600,4)],['ISO 8601',iso]],
   table:{head:['#',fa('مدت','Duration')],rows:parts.map((s,i)=>[fmt0(i+1),hms(s)])}};}},
'date-difference':{tip:['بین دو تاریخ چند روز، هفته و روز کاریه؟','How many days, weeks and business days between two dates?'],
 fields:[['a','تاریخ شروع','Start date',todayPlus(0),'date'],['b','تاریخ پایان','End date',todayPlus(30),'date'],
  ['inclusive','شامل هر دو سر','Include both ends',false,'check']],
 compute(v){const a=dateVal(v.a,new Date()),b=dateVal(v.b,new Date());
  let days=Math.round((b-a)/864e5);if(v.inclusive)days+=days>=0?1:-1;
  let biz=0;const step=days>=0?1:-1;
  for(let k=0;k<Math.abs(days);k++){const d=new Date(a.getTime()+(k+(step>0?1:0))*step*864e5);
   if(d.getDay()!==0&&d.getDay()!==6)biz++;}
  return{big:[fa('اختلاف','Difference'),fmt0(Math.abs(days))+' '+fa('روز','days')],
   cards:[[fa('هفته','Weeks'),fmt(Math.abs(days)/7,2)],[fa('روز کاری','Business days'),fmt0(biz)],
    [fa('ماه تقریبی','Approx. months'),fmt(Math.abs(days)/30.44,2)],
    [fa('سال تقریبی','Approx. years'),fmt(Math.abs(days)/365.25,2)],
    [fa('شروع','Start'),locDate(a)],[fa('پایان','End'),locDate(b)]]};}},
'add-days':{tip:['N روز بعد یا قبل از یک تاریخ، با گزینه ردکردن آخر هفته.','The date N days after or before another, optionally skipping weekends.'],
 fields:[['date','تاریخ','Date',todayPlus(0),'date'],['n','روزها (منفی = قبل)','Days (negative = before)',30],
  ['biz','فقط روز کاری','Business days only',false,'check']],
 presets:[['هفته دیگه','Next week',{n:7}],['ماه دیگه','Next month',{n:30}],['سال دیگه','Next year',{n:365}]],
 compute(v){let d=dateVal(v.date,new Date());const n=Math.round(num(v.n));
  if(v.biz){const step=n>=0?1:-1;let left=Math.abs(n);
   while(left>0){d=new Date(d.getTime()+step*864e5);
    if(d.getDay()!==0&&d.getDay()!==6)left--;}}
  else d=new Date(d.getTime()+n*864e5);
  return{big:[fa('تاریخ نتیجه','Result date'),locDate(d)],
   cards:[['ISO',isoDay(d)],[fa('نسبی','Relative'),relTime(d)],
    [fa('هفته ISO','ISO week'),fmt0(isoWeek(d))]]};}},
'working-days':{tip:['روزهای کاری بین دو تاریخ، با آخر هفته و تعطیلات دلخواه.','Business days between dates, skipping weekends and your holidays.'],
 fields:[['a','شروع','Start',todayPlus(0),'date'],['b','پایان','End',todayPlus(30),'date'],
  ['fri','جمعه تعطیله (ایران)','Friday weekend (Iran)',true,'check'],
  ['holidays','تعطیلات (هر خط YYYY-MM-DD)','Holidays (YYYY-MM-DD per line)','','area']],
 compute(v){const a=dateVal(v.a,new Date()),b=dateVal(v.b,new Date());
  const hol=new Set(String(v.holidays||'').split(/\s+/).filter(Boolean));
  let work=0,weekend=0,holCount=0,total=0;
  for(let t=a.getTime();t<=b.getTime();t+=864e5){const d=new Date(t);total++;
   const off=v.fri?(d.getDay()===5||d.getDay()===6):(d.getDay()===0||d.getDay()===6);
   if(hol.has(isoDay(d)))holCount++;else if(off)weekend++;else work++;}
  return{big:[fa('روز کاری','Working days'),fmt0(work)],
   cards:[[fa('کل روزها','Total days'),fmt0(total)],[fa('آخر هفته','Weekend days'),fmt0(weekend)],
    [fa('تعطیلات','Holidays'),fmt0(holCount)],
    [fa('ساعت کاری (۸س)','Work hours (8h)'),fmt0(work*8)]],
   bars:[[fa('کاری','Working'),work,fmt0(work),'#12804a'],[fa('آخر هفته','Weekend'),weekend,fmt0(weekend),'#e39a2d'],
    [fa('تعطیل','Holiday'),holCount,fmt0(holCount),'#d4291b']]};}},
'age-calculator':{tip:['تاریخ تولد شمسی رو بنویس؛ سن دقیق سال و ماه و روز، تا تولد بعدی و کل روزها.','Exact age in years, months and days, next birthday and total days.'],
 fields:[['birth','تاریخ تولد (شمسی)','Date of birth','1378/10/25','jalali'],
  ['at','در تاریخ (شمسی)','As of','','jalali']],
 compute(v){const B=parseAgeDate(v.birth),A=parseAgeDate(v.at);
  if(!B||!A)throw new Error(fa('تاریخ شمسی رو این‌جوری بنویس: ۱۳۸۵/۰۵/۱۰','Enter a valid date'));
  const b=B.date,at=A.date;
  if(at<b)throw new Error(fa('تاریخ تولد توی آینده‌ست','Date of birth is in the future'));
  let y,m,d,next;
  if(L==='fa'){y=A.jy-B.jy;m=A.jm-B.jm;d=A.jd-B.jd;
   if(d<0){m--;const pm=A.jm===1?{jy:A.jy-1,jm:12}:{jy:A.jy,jm:A.jm-1};
    d+=jalaliMonthDays(pm.jy,pm.jm);}
   if(m<0){y--;m+=12;}
   const njy=(A.jm>B.jm||(A.jm===B.jm&&A.jd>=B.jd))?A.jy+1:A.jy;
   const njd=Math.min(B.jd,jalaliMonthDays(njy,B.jm));
   const g=d2g(j2d(njy,B.jm,njd));next=new Date(g.gy,g.gm-1,g.gd);}
  else{y=at.getFullYear()-b.getFullYear();m=at.getMonth()-b.getMonth();d=at.getDate()-b.getDate();
   if(d<0){m--;d+=new Date(at.getFullYear(),at.getMonth(),0).getDate();}
   if(m<0){y--;m+=12;}
   next=new Date(at.getFullYear(),b.getMonth(),b.getDate());
   if(next<=at)next=new Date(at.getFullYear()+1,b.getMonth(),b.getDate());}
  const totalDays=Math.round((at-b)/864e5);
  return{big:[fa('سن','Age'),fmt0(y)+' '+fa('سال','years')+' · '+fmt0(m)+' '+fa('ماه','months')+' · '+fmt0(d)+' '+fa('روز','days')],
   cards:[[fa('تولد','Born'),L==='fa'?faD(jalaliStr(B))+' · '+isoDay(b):isoDay(b)],
    [fa('کل روزها','Total days'),fmt0(totalDays)],
    [fa('کل ماه‌ها','Total months'),fmt0(y*12+m)],
    [fa('تولد بعدی','Next birthday'),locDate(next)],
    [fa('روز تا تولد','Days to birthday'),fmt0(Math.ceil((next-at)/864e5))],
    [fa('روز هفته تولد','Born on'),b.toLocaleDateString(L==='fa'?'fa-IR':'en-US',{weekday:'long'})]]};}},
'timezone-converter':{tip:['یک لحظه رو بین منطقه‌های زمانی مقایسه کن.','Compare one moment across time zones.'],
 fields:[['when','تاریخ و ساعت (محلی تو)','Date & time (your local)',
   new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16),'datetime-local']],
 compute(v){const d=dateVal(v.when,new Date());
  const zones=[['Asia/Tehran',fa('تهران','Tehran')],['UTC','UTC'],['Europe/London',fa('لندن','London')],
   ['Europe/Berlin',fa('برلین','Berlin')],['America/New_York',fa('نیویورک','New York')],
   ['America/Los_Angeles',fa('لس‌آنجلس','Los Angeles')],['Asia/Dubai',fa('دبی','Dubai')],
   ['Asia/Kabul',fa('کابل','Kabul')],['Asia/Karachi',fa('کراچی','Karachi')],
   ['Asia/Kolkata',fa('دهلی','Delhi')],['Asia/Shanghai',fa('شانگهای','Shanghai')],
   ['Asia/Tokyo',fa('توکیو','Tokyo')],['Australia/Sydney',fa('سیدنی','Sydney')]];
  const rows=zones.map(([z,name])=>[name,
   d.toLocaleString(L==='fa'?'fa-IR':'en-US',{timeZone:z}),
   new Intl.DateTimeFormat('en',{timeZone:z,timeZoneName:'shortOffset'}).formatToParts(d)
    .find(p=>p.type==='timeZoneName')?.value||'']);
  return{big:[fa('لحظه انتخاب‌شده','Selected moment'),locDT(d)],
   cards:[['ISO',d.toISOString()],[fa('منطقه تو','Your zone'),
    Intl.DateTimeFormat().resolvedOptions().timeZone||'local']],
   table:{head:[fa('شهر','City'),fa('ساعت','Time'),'UTC±'],rows}};}},
'week-number':{tip:['شماره هفته ISO، روز سال و بازه همان هفته.','ISO week number, day of year and that week’s date range.'],
 fields:[['date','تاریخ','Date',todayPlus(0),'date']],
 compute(v){const d=dateVal(v.date,new Date()),w=isoWeek(d);
  const monday=new Date(d);monday.setDate(d.getDate()-((d.getDay()+6)%7));
  const sunday=new Date(monday.getTime()+6*864e5);
  const doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);
  return{big:[fa('هفته','Week'),fmt0(w)],
   cards:[[fa('روز سال','Day of year'),fmt0(doy)],
    [fa('روزهای باقی‌مانده سال','Days left in year'),fmt0((isLeap(d.getFullYear())?366:365)-doy)],
    [fa('شروع هفته','Week starts'),locDate(monday)],
    [fa('پایان هفته','Week ends'),locDate(sunday)],
    [fa('هفته‌های این سال','Weeks this year'),fmt0(isoWeek(new Date(d.getFullYear(),11,28)))]]};}},
'iso-8601-formatter':{tip:['یک تاریخ در ISO 8601، RFC 2822، یونیکس و قالب‌های دیگه.','One date in ISO 8601, RFC 2822, Unix and more formats.'],
 fields:[['when','تاریخ و ساعت','Date & time',
   new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16),'datetime-local']],
 compute(v){const d=dateVal(v.when,new Date());
  const rows=[['ISO 8601',d.toISOString()],['ISO (local)',isoDay(d)+'T'+
    pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds())],
   ['RFC 2822',d.toUTCString()],['Unix (s)',String(Math.floor(d.getTime()/1e3))],
   ['Unix (ms)',String(d.getTime())],[fa('محلی','Local'),locDT(d)],
   [fa('شمسی','Jalali'),d.toLocaleDateString('fa-IR-u-ca-persian')],
   ['YYYY/MM/DD',d.getFullYear()+'/'+pad2(d.getMonth()+1)+'/'+pad2(d.getDate())]];
  return{big:['ISO 8601',d.toISOString()],
   table:{head:[fa('قالب','Format'),fa('مقدار','Value')],rows},
   text:rows.map(r=>r.join(': ')).join('\n')};}},
'relative-time':{tip:['«۳ روز پیش» یا «۲ ساعت دیگه» برای هر تاریخی.','“3 days ago” or “in 2 hours” for any date.'],
 fields:[['when','تاریخ و ساعت','Date & time',
   new Date(Date.now()-3*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16),'datetime-local']],
 presets:[['دیروز','Yesterday',{when:()=>new Date(Date.now()-864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}],
  ['فردا','Tomorrow',{when:()=>new Date(Date.now()+864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}],
  ['هفته دیگه','Next week',{when:()=>new Date(Date.now()+7*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}]],
 compute(v){const d=dateVal(v.when,new Date()),s=Math.round((d-Date.now())/1e3);
  return{big:[fa('نسبی','Relative'),relTime(d)],
   cards:[[fa('ثانیه اختلاف','Seconds apart'),fmt0(Math.abs(s))],
    [fa('دقیقه','Minutes'),fmt(Math.abs(s)/60,1)],
    [fa('ساعت','Hours'),fmt(Math.abs(s)/3600,2)],
    [fa('روز','Days'),fmt(Math.abs(s)/86400,2)],
    [fa('تاریخ','Date'),locDT(d)]]};}},
'random-number':{tip:['عدد تصادفی امن در هر بازه، یکتا یا مرتب. دکمه تولید رو بزن.','Secure random numbers in any range, unique or sorted. Hit generate.'],
 action:['🎲 تولید','🎲 Generate'],
 fields:[['min','کمترین','Min',1],['max','بیشترین','Max',100],['count','تعداد','Count',5],
  ['unique','یکتا (بدون تکرار)','Unique',true,'check'],['sorted','مرتب','Sorted',false,'check'],
  ['decimals','اعشاری','Decimals',false,'check']],
 compute(v){let lo=num(v.min),hi=num(v.max);if(hi<lo)[lo,hi]=[hi,lo];
  const count=Math.max(1,Math.min(1000,Math.round(num(v.count))));
  const out=[];const seen=new Set();
  let guard=0;
  while(out.length<count&&guard++<count*200){
   const x=v.decimals?lo+secureRand()*(hi-lo):randInt(Math.ceil(lo),Math.floor(hi));
   const key=v.decimals?x.toFixed(4):x;
   if(v.unique&&seen.has(key))continue;seen.add(key);out.push(x);}
  if(v.sorted)out.sort((a,b)=>a-b);
  const disp=out.map(x=>v.decimals?fmt(x,4):fmt0(x));
  return{big:[fa('اعداد تصادفی','Random numbers'),disp.join(' ، ')],
   cards:[[fa('تعداد','Count'),fmt0(out.length)],
    [fa('مجموع','Sum'),fmt(out.reduce((a,b)=>a+b,0),v.decimals?4:0)]],
   text:disp.join('\n')};}},
'random-color':{tip:['رنگ تصادفی با HEX و RGB و HSL؛ روی هر رنگ بزن تا کپی بشه.','Random colors with HEX, RGB and HSL; tap a swatch to copy.'],
 action:['🎨 رنگ جدید','🎨 New colors'],
 fields:[['count','تعداد رنگ','How many',6],['harmony','هارمونی','Harmony','random','select',
  [['random',fa('تصادفی','Random')],['analogous',fa('مشابه','Analogous')],
   ['complementary',fa('مکمل','Complementary')],['mono',fa('تک‌رنگ','Monochrome')],
   ['pastel',fa('پاستلی','Pastel')]]]],
 compute(v){const count=Math.max(1,Math.min(24,Math.round(num(v.count))));
  const baseH=Math.floor(secureRand()*360),cols=[];
  for(let k=0;k<count;k++){let h,s,l;
   if(v.harmony==='analogous'){h=(baseH+k*30)%360;s=65;l=55;}
   else if(v.harmony==='complementary'){h=(baseH+(k%2)*180+k*8)%360;s=65;l=50;}
   else if(v.harmony==='mono'){h=baseH;s=60;l=25+k*(55/Math.max(1,count-1));}
   else if(v.harmony==='pastel'){h=Math.floor(secureRand()*360);s=60;l=80;}
   else{h=Math.floor(secureRand()*360);s=55+secureRand()*35;l=40+secureRand()*25;}
   cols.push(hslToHex(h,s,l));}
  const html=`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin:10px 0">${
   cols.map(c=>`<button data-swatch="${c}" style="background:${c};border:0;border-radius:14px;padding:26px 6px 8px;color:#fff;font-weight:800;text-shadow:0 1px 3px #0008;cursor:pointer" dir="ltr">${c}</button>`).join('')}</div>`;
  return{big:[fa('پالت','Palette'),cols[0]],html,
   table:{head:['HEX','RGB','HSL'],rows:cols.map(c=>[c,hexToRgb(c),hexToHsl(c)])},
   text:cols.join('\n'),status:cols.join(' ')};}},
'random-name':{tip:['اسم و نام کاربری ساختگی برای تست و نمونه.','Made-up names and usernames for testing.'],
 action:['🎲 اسم جدید','🎲 New names'],
 fields:[['count','تعداد','How many',8],['kind','نوع','Kind','fa','select',
  [['fa',fa('فارسی','Persian')],['en','English'],['user',fa('نام کاربری','Username')]]]],
 compute(v){const count=Math.max(1,Math.min(50,Math.round(num(v.count))));
  const faFirst=['سارا','علی','مریم','رضا','زهرا','امیر','نگار','حسین','فاطمه','محمد','لیلا','کیان','درسا','آرش','مهسا','پارسا'];
  const faLast=['محمدی','رضایی','کریمی','حسینی','احمدی','موسوی','صادقی','رحیمی','نجفی','قاسمی','مرادی','اکبری'];
  const enFirst=['Emma','Liam','Olivia','Noah','Ava','Mason','Sophia','Lucas','Mia','Ethan','Isabella','James'];
  const enLast=['Smith','Johnson','Brown','Taylor','Miller','Davis','Garcia','Wilson','Moore','Anderson'];
  const pick=a=>a[Math.floor(secureRand()*a.length)];
  const names=Array.from({length:count},()=>{
   if(v.kind==='fa')return pick(faFirst)+' '+pick(faLast);
   if(v.kind==='en')return pick(enFirst)+' '+pick(enLast);
   return pick(['blue','swift','quiet','nova','pixel','amber','orbit','velvet','solar','lunar'])+
    pick(['fox','wave','byte','star','leaf','wolf','echo','moon'])+randInt(10,999);});
  return{big:[fa('اسم‌ها','Names'),names[0]],
   html:`<div class="jk-grid2">${names.map(n=>`<div class="jk-card" dir="auto">${esc(n)}</div>`).join('')}</div>`,
   text:names.join('\n')};}},
'random-picker':{tip:['برنده انتخاب کن یا لیست رو منصفانه به‌هم بزن.','Pick winners or shuffle a list fairly.'],
 action:['🎲 انتخاب کن','🎲 Pick'],
 fields:[['list','گزینه‌ها (هر خط یکی)','Options (one per line)','سارا\nعلی\nمریم\nرضا\nنگار','area'],
  ['count','تعداد برنده','Winners',1],['shuffle','فقط به‌هم‌بزن (همه)','Shuffle all instead',false,'check']],
 compute(v){const items=String(v.list||'').split('\n').map(s=>s.trim()).filter(Boolean);
  if(!items.length)return{big:[fa('برنده','Winner'),'—'],note:fa('حداقل یک گزینه بنویس','Add at least one option')};
  const mixed=shuffle(items);
  const winners=v.shuffle?mixed:mixed.slice(0,Math.max(1,Math.min(items.length,Math.round(num(v.count)))));
  return{big:[v.shuffle?fa('ترتیب جدید','Shuffled order'):fa('برنده','Winner'),winners.join(' ، ')],
   cards:[[fa('گزینه‌ها','Options'),fmt0(items.length)]],
   table:{head:['#',fa('نام','Name')],rows:winners.map((w,i)=>[fmt0(i+1),w])},
   text:winners.join('\n')};}},
'dice-roller':{tip:['هر تاسی از d4 تا d100 بنداز یا سکه بنداز.','Roll any dice (d4–d100) or flip a coin.'],
 action:['🎲 بنداز','🎲 Roll'],
 modes:[['dice','🎲','تاس','Dice'],['coin','🪙','سکه','Coin']],
 fields:[['sides','وجه تاس','Die sides',6,'select',
   [[4,'d4'],[6,'d6'],[8,'d8'],[10,'d10'],[12,'d12'],[20,'d20'],[100,'d100']]],
  ['count','تعداد تاس','How many dice',2],['modifier','اضافه/کم (modifier)','Modifier',0]],
 compute(v,m){if(m==='coin'){const heads=secureRand()<.5;
   return{big:[fa('سکه','Coin'),heads?fa('شیر 🦁','Heads'):fa('خط','Tails')]};}
  const sides=+v.sides||6,count=Math.max(1,Math.min(50,Math.round(num(v.count))));
  const rolls=Array.from({length:count},()=>randInt(1,sides));
  const total=rolls.reduce((a,b)=>a+b,0)+num(v.modifier);
  return{big:[fa('مجموع','Total'),fmt0(total)],
   html:`<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:8px 0">${
    rolls.map(r=>`<span style="font-size:30px;font-weight:900;border:2px solid var(--surface-2);border-radius:14px;padding:8px 16px">${fmt0(r)}</span>`).join('')}</div>`,
   cards:[[fa('تاس‌ها','Rolls'),rolls.join(' + ')],
    [fa('modifier','Modifier'),fmt(num(v.modifier))],
    [fa('میانگین','Average'),fmt(rolls.reduce((a,b)=>a+b,0)/count,2)]],
   text:count+'d'+sides+': '+rolls.join(', ')+' = '+total};}},
'number-base-converter':{tip:['دودویی، هشت‌تایی، دهدهی، شانزده‌تایی و هر پایه ۲ تا ۳۶، هر اندازه‌ای.','Binary, octal, decimal, hex and any base 2–36, any size.'],
 fields:[['value','عدد','Number','255','text'],['from','پایه ورودی','Input base',10],
  ['to','پایه خروجی','Output base',16]],
 compute(v){const raw=latin(v.value).trim().toLowerCase();
  const from=Math.max(2,Math.min(36,Math.round(num(v.from,10))));
  const to=Math.max(2,Math.min(36,Math.round(num(v.to,10))));
  let n;try{const neg=raw.startsWith('-');
   n=0n;for(const ch of raw.replace('-','')){const d=parseInt(ch,36);
    if(isNaN(d)||d>=from)throw new Error(ch);n=n*BigInt(from)+BigInt(d);}
   if(neg)n=-n;}catch(e){return{big:[fa('خطا','Error'),fa('رقم نامعتبر برای این پایه','Invalid digit for this base')]};}
  const rows=[[fa('دودویی','Binary')+' (2)',n.toString(2)],
   [fa('هشت‌تایی','Octal')+' (8)',n.toString(8)],
   [fa('دهدهی','Decimal')+' (10)',n.toString(10)],
   [fa('شانزده‌تایی','Hex')+' (16)',n.toString(16).toUpperCase()],
   [fa('پایه','Base')+' '+fmt0(to),n.toString(to).toUpperCase()]];
  return{big:[fa('پایه','Base')+' '+fmt0(to),n.toString(to).toUpperCase()],
   table:{head:[fa('پایه','Base'),fa('مقدار','Value')],rows},
   text:rows.map(r=>r.join(': ')).join('\n')};}},
'roman-numerals':{tip:['عدد به رومی و برعکس، از ۱ تا ۳۹۹۹.','Numbers to Roman numerals and back (1–3999).'],
 modes:[['toRoman','Ⅹ','به رومی','To Roman'],['fromRoman','7','از رومی','From Roman']],
 fieldsByMode:{toRoman:[['n','عدد','Number',2026]],
  fromRoman:[['r','عدد رومی','Roman numeral','MMXXVI','text']]},
 compute(v,m){const table=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
   [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  if(m==='toRoman'){let n=Math.round(num(v.n));
   if(n<1||n>3999)return{big:[fa('رومی','Roman'),'—'],note:fa('فقط ۱ تا ۳۹۹۹','Only 1–3999')};
   let out='';for(const[val,sym]of table)while(n>=val){out+=sym;n-=val;}
   return{big:[fa('رومی','Roman'),out],cards:[[fa('عدد','Number'),fmt0(Math.round(num(v.n)))]]};}
  const vals2={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
  const s=String(v.r||'').toUpperCase().trim();let total=0;
  for(let k=0;k<s.length;k++){const cur=vals2[s[k]],next=vals2[s[k+1]]||0;
   if(!cur)return{big:[fa('عدد','Number'),'—'],note:fa('حرف نامعتبر: ','Invalid letter: ')+s[k]};
   total+=cur<next?-cur:cur;}
  return{big:[fa('عدد','Number'),fmt0(total)],cards:[['Roman',s]]};}},
'number-to-words':{tip:['هر عددی رو به حروف بنویس، فارسی یا انگلیسی.','Write any number out in words, Persian or English.'],
 fields:[['n','عدد','Number',1234567],
  ['lang','زبان','Language',L,'select',[['fa','فارسی'],['en','English']]]],
 compute(v){const n=num(v.n),int=Math.trunc(n);
  const words=(n<0?(v.lang==='fa'?'منفی ':'minus '):'')+
   (v.lang==='fa'?faWords(int):enWords(int));
  const frac=Math.abs(n-int);
  return{big:[fa('به حروف','In words'),words],
   cards:[[fa('عدد','Number'),fmt(n,frac?4:0)],
    [fa('زبان دیگه','Other language'),v.lang==='fa'?enWords(int):faWords(int)]],
   text:words};}},
'amount-in-words':{tip:['مبلغ پول به حروف برای چک و فاکتور، با واحد دلخواه.','Money amounts in words for cheques and invoices, any currency.'],
 fields:[['amount','مبلغ','Amount',12500000],
  ['cur','واحد','Currency',fa('تومان','tomans'),'text'],
  ['lang','زبان','Language',L,'select',[['fa','فارسی'],['en','English']]]],
 compute(v){const a=num(v.amount),int=Math.trunc(a),cents=Math.round(Math.abs(a-int)*100);
  const words=(v.lang==='fa'?faWords(int):enWords(int))+' '+v.cur+
   (cents?(v.lang==='fa'?' و '+faWords(cents)+' صدم':' and '+enWords(cents)+' cents'):'');
  return{big:[fa('مبلغ به حروف','Amount in words'),words],
   cards:[[fa('مبلغ','Amount'),fmt(a,2)+' '+v.cur]],text:words};}},
'bmi-calculator':{tip:['شاخص توده بدنی و بازه وزن سالم برای قد تو.','Body mass index and the healthy weight range for your height.'],
 fields:[['weight','وزن (کیلوگرم)','Weight (kg)',70],['height','قد (سانتی‌متر)','Height (cm)',175]],
 formula:'BMI = kg / m²',
 compute(v){const w=num(v.weight),h=num(v.height)/100,bmi=h>0&&w>0?w/(h*h):NaN;
  if(!isFinite(bmi))return{big:['BMI','—'],
   note:fa('وزن و قد رو با عدد مثبت وارد کن.','Enter a positive weight and height.')};
  const cat=bmi<18.5?fa('کم‌وزن','Underweight'):bmi<25?fa('سالم ✓','Healthy ✓')
   :bmi<30?fa('اضافه‌وزن','Overweight'):fa('چاقی','Obese');
  /* Segmented gauge on a fixed 14–40 scale (dir=ltr: numbers grow
     left→right even in the RTL page), marker clamped to the scale. */
  const pos=x=>Math.max(0,Math.min(100,(x-14)/26*100));
  const segs=[[14,18.5,'#e39a2d',fa('کم‌وزن','Under')],[18.5,25,'#12804a',fa('سالم','Healthy')],
   [25,30,'#e07b24',fa('اضافه','Over')],[30,40,'#d4291b',fa('چاقی','Obese')]];
  const gauge=`<div dir="ltr" data-bmi-gauge role="img" aria-label="BMI ${fmt(bmi,1)}" style="margin:26px 14px 6px">
   <div style="position:relative">
    <div style="display:flex;height:16px;border-radius:99px;overflow:hidden">
     ${segs.map(([a,b,col])=>`<div style="width:${pos(b)-pos(a)}%;background:${col}"></div>`).join('')}</div>
    <div style="position:absolute;left:${pos(bmi)}%;top:-24px;transform:translateX(-50%);text-align:center;font-weight:900;font-size:13px;line-height:1.1;white-space:nowrap">${esc(fmt(bmi,1))}<br>▼</div>
    <div style="position:absolute;left:${pos(bmi)}%;top:-2px;width:3px;height:20px;margin-left:-1.5px;background:var(--ink);border-radius:2px"></div>
   </div>
   <div style="position:relative;height:18px;font-size:11px;color:var(--ink-3);font-variant-numeric:tabular-nums">
    ${[14,18.5,25,30,40].map(x=>`<span style="position:absolute;left:${pos(x)}%;transform:translateX(-50%)">${x}</span>`).join('')}</div>
   <div style="display:flex;font-size:11.5px;font-weight:700;color:var(--ink-2)">
    ${segs.map(([a,b,,label])=>`<div style="width:${pos(b)-pos(a)}%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(label)}</div>`).join('')}</div>
  </div>`;
  return{big:['BMI',fmt(bmi,1)+' · '+cat],html:gauge,
   cards:[[fa('وزن سالم کمینه','Healthy min'),fmt(18.5*h*h,1)+' kg'],
    [fa('وزن سالم بیشینه','Healthy max'),fmt(24.9*h*h,1)+' kg'],
    [fa('اختلاف با بازه سالم','To healthy range'),
     bmi<18.5?fmt(18.5*h*h-w,1)+' kg '+fa('کم داری','to gain')
     :bmi>=25?fmt(w-24.9*h*h,1)+' kg '+fa('اضافه داری','to lose'):fa('داخل بازه‌ای ✓','Inside ✓')]]};}},
'calorie-calculator':{tip:['کالری روزانه برای حفظ، کاهش یا افزایش وزن (Mifflin-St Jeor).','Daily calories to maintain, lose or gain weight (Mifflin-St Jeor).'],
 fields:[['sex','جنسیت','Sex','male','select',[['male',fa('مرد','Male')],['female',fa('زن','Female')]]],
  ['age','سن','Age',25],['weight','وزن (کیلو)','Weight (kg)',70],['height','قد (سانتی‌متر)','Height (cm)',175],
  ['activity','فعالیت','Activity',1.55,'select',
   [[1.2,fa('کم‌تحرک','Sedentary')],[1.375,fa('سبک','Light')],[1.55,fa('متوسط','Moderate')],
    [1.725,fa('زیاد','Active')],[1.9,fa('ورزشکار','Athlete')]]]],
 compute(v){const bmr=10*num(v.weight)+6.25*num(v.height)-5*num(v.age)+(v.sex==='male'?5:-161);
  const tdee=bmr*(+v.activity||1.55);
  const rows=[[-500,fa('کاهش ۰٫۵ کیلو/هفته','Lose 0.5 kg/week')],[-250,fa('کاهش ملایم','Mild loss')],
   [0,fa('حفظ وزن','Maintain')],[250,fa('افزایش ملایم','Mild gain')],[500,fa('افزایش ۰٫۵ کیلو/هفته','Gain 0.5 kg/week')]]
   .map(([d,name])=>[name,fmt0(tdee+d)+' kcal']);
  return{big:[fa('کالری حفظ وزن (TDEE)','Maintenance (TDEE)'),fmt0(tdee)+' kcal'],
   cards:[['BMR',fmt0(bmr)+' kcal'],
    [fa('پروتئین پیشنهادی','Suggested protein'),fmt0(num(v.weight)*1.8)+' g']],
   table:{head:[fa('هدف','Goal'),fa('کالری روزانه','Calories / day')],rows}};}},
'fuel-cost-calculator':{tip:['هزینه سوخت سفر از مسافت، مصرف و قیمت سوخت.','Trip fuel cost from distance, economy and price.'],
 fields:[['dist','مسافت (کیلومتر)','Distance (km)',500],
  ['use','مصرف (لیتر در ۱۰۰ کیلومتر)','Consumption (L/100km)',8],
  ['price','قیمت هر لیتر','Price per litre',3000],
  ['people','تقسیم بین نفرات','Split between people',1]],
 compute(v){const litres=num(v.dist)*num(v.use)/100,cost=litres*num(v.price);
  const people=Math.max(1,Math.round(num(v.people)));
  return{big:[fa('هزینه سوخت','Fuel cost'),money(cost)],
   cards:[[fa('سوخت لازم','Fuel needed'),fmt(litres,1)+' '+fa('لیتر','L')],
    [fa('هزینه هر کیلومتر','Cost per km'),money(num(v.dist)?cost/num(v.dist):0)],
    [fa('سهم هر نفر','Per person'),money(cost/people)],
    [fa('رفت‌وبرگشت','Round trip'),money(cost*2)]]};}},
'electricity-cost-calculator':{tip:['هزینه کارکرد هر وسیله در روز، ماه و سال.','Running cost of a device per day, month and year.'],
 fields:[['watt','توان (وات)','Power (W)',1500],['hours','ساعت در روز','Hours per day',4],
  ['price','قیمت هر کیلووات‌ساعت','Price per kWh',1000],['days','روز در ماه','Days per month',30]],
 compute(v){const kwhDay=num(v.watt)/1000*num(v.hours);
  const day=kwhDay*num(v.price),month=day*num(v.days),year=day*365;
  return{big:[fa('هزینه ماهانه','Monthly cost'),money(month)],
   cards:[[fa('روزانه','Per day'),money(day)],[fa('سالانه','Per year'),money(year)],
    [fa('مصرف روزانه','Daily use'),fmt(kwhDay,2)+' kWh'],
    [fa('مصرف ماهانه','Monthly use'),fmt(kwhDay*num(v.days),1)+' kWh']],
   bars:[[fa('روز','Day'),day,money(day)],[fa('ماه','Month'),month,money(month),'#e39a2d'],
    [fa('سال','Year'),year,money(year),'#d4291b']]};}},
'pace-calculator':{tip:['پیس دویدن، سرعت و پیش‌بینی زمان مسابقه.','Running pace, speed and race-time predictions.'],
 fields:[['dist','مسافت (کیلومتر)','Distance (km)',10],
  ['h','ساعت','Hours',0],['m','دقیقه','Minutes',50],['s','ثانیه','Seconds',0]],
 compute(v){const dist=num(v.dist),sec=num(v.h)*3600+num(v.m)*60+num(v.s);
  const pace=dist?sec/dist:NaN,speed=sec?dist/(sec/3600):NaN;
  const races=[[5,'5K'],[10,'10K'],[21.0975,fa('نیمه‌ماراتن','Half marathon')],[42.195,fa('ماراتن','Marathon')]];
  return{big:[fa('پیس','Pace'),hms(pace)+' /km'],
   cards:[[fa('سرعت','Speed'),fmt(speed,2)+' km/h'],
    [fa('پیس هر مایل','Pace per mile'),hms(pace*1.609344)+' /mi'],
    [fa('زمان کل','Total time'),hms(sec)]],
   table:{head:[fa('مسابقه','Race'),fa('زمان پیش‌بینی','Predicted time')],
    rows:races.map(([d,name])=>[name,hms(pace*d)])}};}},
};
function isoWeek(d){const date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
 const day=date.getUTCDay()||7;date.setUTCDate(date.getUTCDate()+4-day);
 const yearStart=new Date(Date.UTC(date.getUTCFullYear(),0,1));
 return Math.ceil(((date-yearStart)/864e5+1)/7);}
const isLeap=y=>(y%4===0&&y%100!==0)||y%400===0;
function hslToHex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12;
 const a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));
 return '#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('').toUpperCase();}
function hexToRgb(hex){const n=parseInt(hex.slice(1),16);
 return `rgb(${n>>16&255}, ${n>>8&255}, ${n&255})`;}
function hexToHsl(hex){const n=parseInt(hex.slice(1),16);
 let r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0;const l=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;
  h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}
 const s=mx===mn?0:d2(mx,mn,l);
 function d2(mx2,mn2,l2){return (mx2-mn2)/(1-Math.abs(2*l2-1));}
 return `hsl(${Math.round(h)}, ${Math.round(s*100)}%, ${Math.round(l*100)}%)`;}

const RENDER={};
Object.keys(CFG).forEach(id=>{RENDER[id]=(b,t)=>calcTool(b,t,CFG[id]);});
['unit-converter','length-converter','weight-converter','temperature-converter',
 'speed-converter','area-converter','volume-converter','bytes-converter']
 .forEach(id=>{RENDER[id]=converterTool;});
RENDER['scientific-calculator']=scientificTool;
RENDER['scientific-calculator-pro']=scientificTool;
RENDER['qr-generator']=qrTool;
RENDER['unix-timestamp']=unixTool;
window.UtilitiesStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang==='en'?'en':'fa';CTX=ctx||null;
  DISPOSE.forEach(fn=>{try{fn();}catch(e){}});DISPOSE=[];
  const fn=tool&&RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){
   body.innerHTML=`<p class="jk-err">✕ ${esc(e&&e.message||e)}</p>`;}
  return true;}};
})();

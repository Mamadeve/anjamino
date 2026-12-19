/* Anjamino textdev-studio: jellykit.site tool anatomy copied exactly
(top bar, blue tip, workspace editor/preview, right settings panel,
status bar) with bespoke controls for every Text (61) + Developer (91)
catalog tool. fa/en. All engines run on-device; the only network use is
the HTTP client tool itself, at the user's explicit tap.
Export: window.TextDevStudio={ids:Set,render(tool,body,lang,ctx)}. */
(function(){
'use strict';
let L='fa',CTX=null,DISPOSE=[];
const fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
const onDispose=fn=>DISPOSE.push(fn);
const latin=s=>String(s==null?'':s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const num=(v,d)=>{const n=parseFloat(latin(v));return isFinite(n)?n:(d||0);};
const fmtN=(n,d)=>isFinite(n)?(+n).toLocaleString(L==='fa'?'fa-IR':'en-US',{maximumFractionDigits:d==null?2:d}):'—';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const enc=new TextEncoder(),dec=new TextDecoder();
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
const dlText=(txt,name,type)=>dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);
async function copy(txt){let ok=false;
try{await navigator.clipboard.writeText(txt);ok=true;}catch(e){}
if(!ok&&CTX&&CTX.copyText){try{ok=await CTX.copyText(txt);}catch(e){}}
if(CTX&&CTX.toast)CTX.toast(ok?fa('کپی شد','Copied'):fa('کپی نشد','Copy failed'));return ok;}
const bytesHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hexBytes=h=>{h=String(h).replace(/[^0-9a-f]/gi,'');if(h.length%2)h='0'+h;
const b=new Uint8Array(h.length/2);for(let i=0;i<b.length;i++)b[i]=parseInt(h.substr(i*2,2),16);return b;};
const b64encBytes=b=>{let s='';const u=new Uint8Array(b);
for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);};
const b64decBytes=s=>{const bin=atob(String(s).replace(/\s/g,''));const b=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;};
const b64urlEnc=b=>b64encBytes(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64urlDec=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return b64decBytes(s);};
const randBytes=n=>{const b=new Uint8Array(n);crypto.getRandomValues(b);return b;};

/* ---------- jellykit shell (same anatomy/classes as copy-studio) ---------- */
function injectMdCss(){if(document.getElementById('td-md-css'))return;
const st=document.createElement('style');st.id='td-md-css';
st.textContent=`.jk-md{line-height:1.65;overflow-wrap:break-word}
.jk-md>:first-child{margin-top:0}.jk-md>:last-child{margin-bottom:0}
.jk-md p{margin:.55em 0}
.jk-md blockquote{margin:.8em 0;padding:.35em .9em;border-inline-start:4px solid var(--accent,#3554f5);
 background:var(--surface-2,#efebe3);border-radius:0 var(--r,10px) var(--r,10px) 0;color:var(--ink-2,#45413a)}
[dir=rtl] .jk-md blockquote{border-radius:var(--r,10px) 0 0 var(--r,10px)}
.jk-md blockquote p{margin:.3em 0}
.td-md-tablewrap{overflow:auto;margin:.8em 0;border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px)}
.jk-md table{border-collapse:collapse;width:100%;min-width:max-content}
.jk-md th,.jk-md td{border:0;border-bottom:1px solid var(--edge,#2a272321);padding:8px 12px;text-align:start;vertical-align:top}
.jk-md thead th{background:var(--surface-2,#efebe3);font-weight:800}
.jk-md tbody tr:last-child td{border-bottom:0}
.jk-md tbody tr:nth-child(even) td{background:color-mix(in srgb,var(--surface-2,#efebe3) 45%,transparent)}
.jk-md code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.92em}`;
document.head.appendChild(st);}
function shell(body,tool,cat,tip,rail,right,center){
injectMdCss();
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
const segHtml=(items,val,k)=>`<div class="jk-seg" ${k?`data-segwrap="${k}" data-val="${esc(val)}"`:''}>${items.map(([v,l])=>
`<button type="button" data-seg="${esc(v)}" class="${String(v)===String(val)?'on':''}">${esc(l)}</button>`).join('')}</div>`;
function bindSegs(root,fn){$$(root,'[data-segwrap]').forEach(w=>{
$$(w,'[data-seg]').forEach(b=>b.onclick=()=>{w.dataset.val=b.dataset.seg;
$$(w,'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));fn&&fn();});});}
const field=(label,inner)=>`<label class="jk-field"><span>${esc(label)}</span>${inner}</label>`;
const cards=list=>`<div class="jk-grid2">${list.map(([l,v,sub])=>
`<div class="jk-card" style="flex-direction:column;align-items:flex-start;gap:2px;min-width:0;overflow-wrap:anywhere">
<small style="color:var(--ink-3);font-weight:700">${esc(l)}</small>
<b style="font-size:19px;word-break:break-all;min-width:0;overflow-wrap:anywhere" dir="auto">${esc(v)}</b>${sub?`<span class="jk-hint">${esc(sub)}</span>`:''}</div>`).join('')}</div>`;
function bars(list){const mx=Math.max(...list.map(x=>Math.abs(x[1])),1e-9);
return list.map(([l,v,disp])=>`<div style="margin:7px 0">
<div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;gap:8px"><span dir="auto">${esc(l)}</span><b>${esc(disp)}</b></div>
<div style="height:11px;border-radius:99px;background:var(--surface-2);overflow:hidden">
<div style="height:100%;width:${Math.min(100,Math.abs(v)/mx*100)}%;background:#3554f5;border-radius:99px;transition:width.25s"></div></div></div>`).join('');}
const tableHtml=(head,rows,dir)=>`<div class="jk-tablewrap"${dir?` dir="${dir}"`:''}><table class="jk-table"${dir==='ltr'?' style="text-align:left"':''}><thead><tr>${head.map(h=>`<th${dir==='ltr'?' dir="ltr" style="text-align:left"':''}>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${rows.map(r=>`<tr>${r.map(c=>`<td dir="${dir==='ltr'?'ltr':'auto'}"${dir==='ltr'?' style="text-align:left"':''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/* option controls for the right settings panel:
{k,t:'check|select|seg|num|text|range|color|area',l:[fa,en],v,options:[[v,fa,en]],min,max,step,ph,dir,rows} */
function optHtml(o){
const lab=fa(o.l[0],o.l[1]);
if(o.t==='check')return `<label class="jk-check"><input type="checkbox" data-o="${o.k}" ${o.v?'checked':''}> <bdi>${esc(lab)}</bdi></label>`;
if(o.t==='select')return field(lab,`<select class="jk-input" data-o="${o.k}">${o.options.map(([v,a,b])=>
`<option value="${esc(v)}" ${String(v)===String(o.v)?'selected':''}>${esc(fa(a,b))}</option>`).join('')}</select>`);
if(o.t==='seg')return `<div class="jk-field"><span>${esc(lab)}</span>${segHtml(o.options.map(([v,a,b])=>[v,fa(a,b)]),o.v,o.k)}</div>`;
if(o.t==='range')return `<label class="jk-field"><span>${esc(lab)} <b data-rv="${o.k}"><bdi dir="ltr">${o.v}${o.unit||''}</bdi></b></span>
<input type="range" class="${o.min<0&&o.max>0?'range-bipolar':''}" data-o="${o.k}" min="${o.min}" max="${o.max}" step="${o.step||1}" value="${o.v}"></label>`;
if(o.t==='password')return field(lab,`<span style="display:flex;gap:6px"><input class="jk-input mono" data-o="${o.k}" type="password" dir="ltr" autocomplete="off" spellcheck="false" style="flex:1;min-width:0" value="${esc(o.v||'')}" placeholder="${esc(o.ph||'')}"><button type="button" class="jk-btn ghost" data-showpass aria-label="${fa('نمایش/پنهان‌کردن','Show/hide')}">👁</button></span>`);
if(o.t==='color')return field(lab,`<input type="color" data-o="${o.k}" value="${esc(o.v)}">`);
if(o.t==='area')return field(lab,`<textarea class="jk-area mono" data-o="${o.k}" rows="${o.rows||3}" dir="${o.dir||'ltr'}" placeholder="${esc(o.ph||'')}">${esc(o.v||'')}</textarea>`);
return field(lab,`<input class="jk-input ${o.mono?'mono':''}" data-o="${o.k}" type="${o.t==='num'?'number':'text'}"
${o.min!=null?`min="${o.min}"`:''} ${o.max!=null?`max="${o.max}"`:''} ${o.step?`step="${o.step}"`:''}
dir="${o.dir||'auto'}" value="${esc(o.v==null?'':o.v)}" placeholder="${esc(o.ph||'')}">`);}
const optsHtml=opts=>(opts||[]).map(optHtml).join('');
function optVals(root,opts){const v={};(opts||[]).forEach(o=>{
if(o.t==='seg'){const w=$(root,`[data-segwrap="${o.k}"]`);v[o.k]=w?w.dataset.val:o.v;return;}
const e=$(root,`[data-o="${o.k}"]`);if(!e){v[o.k]=o.v;return;}
v[o.k]=(o.t==='check'||e.type==='checkbox')?e.checked
   :(o.t==='num'||o.t==='range'||e.type==='range')?num(e.value,o.v):e.value;});return v;}
function bindShowPass(root){$$(root,'[data-showpass]').forEach(b=>b.onclick=()=>{
const inp=b.parentElement.querySelector('input');if(!inp)return;
inp.type=inp.type==='password'?'text':'password';
b.textContent=inp.type==='password'?'👁':'🙈';inp.focus();});}
function bindOpts(root,opts,fn){bindSegs(root,fn);bindShowPass(root);
$$(root,'[data-o]').forEach(e=>{let last;const h=()=>{if(e.type==='range'&&e.value===last)return;last=e.value;
const rv=$(root,`[data-rv="${e.dataset.o}"]`);
if(rv)(rv.querySelector('bdi')||rv).textContent=e.value+(((opts||[]).find(o=>o.k===e.dataset.o)||{}).unit||'');fn();};
e.oninput=h;e.onchange=h;});}
function actionBtns(extra){return `<h3>${fa('عملیات','Actions')}</h3>
<button class="jk-btn block" data-a="copy">📋 ${fa('کپی نتیجه','Copy result')}</button>
<button class="jk-btn block" data-a="dl">⬇ ${fa('دانلود نتیجه','Download result')}</button>
${CTX&&CTX.sendToChat?`<button class="jk-btn block ghost" data-a="send">✈️ ${fa('ارسال به چت','Send to chat')}</button>`:''}
${extra||''}<div data-stats style="margin-top:10px"></div>`;}
function bindActions(body,tool,getOut,ext){
const cp=$(body,'[data-a=copy]');if(cp)cp.onclick=()=>copy(getOut());
const dlb=$(body,'[data-a=dl]');if(dlb)dlb.onclick=()=>dlText(getOut(),tool.id+'.'+(ext||'txt'));
const sd=$(body,'[data-a=send]');if(sd)sd.onclick=()=>CTX.sendToChat(tool,getOut());}

/* ---------- generic editor -> preview/output workbench ----------
cfg:{tip:[fa,en],sample,opts,run(input,opts,state)->string|{out,html,stats,status}|Promise,
inLabel:[fa,en],outLabel:[fa,en],ext,dir,outDir,mono,rows,htmlOut,file,onFile,
apply,swap,preview(input,out,opts)->html,extraRight,extraCenter,rerunLabel} */
function workbench(body,tool,cfg){
const cat=tool.category==='Developer tools'?fa('توسعه‌دهنده','Developer'):fa('متن','Text');
const draftKey='anjamino:td:'+tool.id;let draft=null;
try{draft=localStorage.getItem(draftKey);}catch(e){}
const ui=shell(body,tool,cat,fa(cfg.tip[0],cfg.tip[1]),cfg.rail||'',
`<h3>${fa('تنظیمات','Settings')}</h3>${optsHtml(cfg.opts)}${cfg.extraRight||''}${actionBtns(cfg.extraActions)}`,
`${cfg.extraCenter||''}
<div class="jk-toolbar"><b>${esc(fa((cfg.inLabel||['ورودی','Input'])[0],(cfg.inLabel||['ورودی','Input'])[1]))}</b>
<span class="jk-spacer"></span>
${cfg.file?`<button class="jk-btn ghost" data-a="file">📂 ${fa('فایل','File')}</button><input type="file" hidden data-file accept="${cfg.file}">`:''}
<button class="jk-btn ghost" data-a="paste">📌 ${fa('چسباندن','Paste')}</button>
<button class="jk-btn ghost" data-a="sample">${fa('نمونه','Sample')}</button>
<button class="jk-btn ghost" data-a="clear">${fa('پاک‌کردن','Clear')}</button></div>
<textarea class="jk-area ${cfg.mono===false?'':'mono'}" data-in rows="${cfg.rows||9}" dir="${cfg.dir||'auto'}"
placeholder="${esc(fa('اینجا بنویس یا بچسبون…','Type or paste here…'))}" spellcheck="false"></textarea>
<div class="jk-toolbar" style="margin-top:14px"><b>${esc(fa((cfg.outLabel||['نتیجه','Result'])[0],(cfg.outLabel||['نتیجه','Result'])[1]))}</b>
<span data-count class="jk-hint"></span><span class="jk-spacer"></span>
${cfg.rerunLabel?`<button class="jk-btn" data-a="rerun">🎲 ${esc(fa(cfg.rerunLabel[0],cfg.rerunLabel[1]))}</button>`:''}
${cfg.apply?`<button class="jk-btn ghost" data-a="apply">↩ ${fa('اعمال روی ورودی','Apply to input')}</button>`:''}
${cfg.swap?`<button class="jk-btn ghost" data-a="swap">⇅ ${fa('جابه‌جایی','Swap')}</button>`:''}</div>
${cfg.htmlOut?`<div class="jk-out" data-out dir="${cfg.outDir||'auto'}"></div>`
:`<textarea class="jk-area ${cfg.mono===false?'':'mono'}" data-out rows="${cfg.outRows||9}" dir="${cfg.outDir||'auto'}" readonly spellcheck="false"></textarea>`}
<div data-preview></div>`);
const inp=$(body,'[data-in]'),outEl=$(body,'[data-out]'),state={};
inp.value=draft!=null?draft:(cfg.sample||'');
let result='',seq=0;
async function run(){const my=++seq;const o=optVals(body,cfg.opts);
try{let r=cfg.run(inp.value,o,state);if(r&&r.then)r=await r;if(my!==seq)return;
if(typeof r==='string')r={out:r};r=r||{out:''};result=r.out==null?'':String(r.out);
if(cfg.htmlOut)outEl.innerHTML=r.html!=null?r.html:esc(result).replace(/\n/g,'<br>');
else outEl.value=result;
const st=$(body,'[data-stats]');if(st)st.innerHTML=r.stats||'';
const pv=$(body,'[data-preview]');if(pv)pv.innerHTML=cfg.preview?cfg.preview(inp.value,result,o):(r.preview||'');
const cnt=$(body,'[data-count]');if(cnt)cnt.textContent=result?fmtN([...result].length,0)+' '+fa('نویسه','chars'):'';
ui.status(r.status||(fa('انجام شد','Done')+' · '+fmtN([...inp.value].length,0)+fa(' ← ',' → ')+fmtN([...result].length,0)+' '+fa('نویسه','chars')));
}catch(e){if(my!==seq)return;result='';
if(cfg.htmlOut)outEl.innerHTML=`<span class="jk-err">✕ ${esc(e.message||e)}</span>`;else outEl.value='✕ '+(e.message||e);
ui.status(fa('خطا: ','Error: ')+(e.message||e));}}
inp.oninput=run;bindOpts(body,cfg.opts,run);
$(body,'[data-a=clear]').onclick=()=>{inp.value='';state.fileBytes=null;run();inp.focus();};
$(body,'[data-a=sample]').onclick=()=>{inp.value=cfg.sample||'';state.fileBytes=null;run();};
$(body,'[data-a=paste]').onclick=async()=>{try{inp.value=await navigator.clipboard.readText();run();}
catch(e){if(CTX&&CTX.toast)CTX.toast(fa('دسترسی به کلیپ‌بورد نشد؛ دستی بچسبون','Clipboard blocked; paste manually'));inp.focus();}};
const ap=$(body,'[data-a=apply]');if(ap)ap.onclick=()=>{inp.value=result;run();};
const sw=$(body,'[data-a=swap]');if(sw)sw.onclick=()=>{const t=inp.value;inp.value=result;run();};
const rr=$(body,'[data-a=rerun]');if(rr)rr.onclick=run;
const fb=$(body,'[data-a=file]'),fi=$(body,'[data-file]');
if(fb&&fi){fb.onclick=()=>fi.click();
fi.onchange=async()=>{const f=fi.files[0];if(!f)return;
if(cfg.onFile)await cfg.onFile(f,state,inp);else inp.value=await f.text();
ui.status(f.name+' · '+fmtN(f.size,0)+' B');run();};
const center=$(body,'.jk-center');
center.addEventListener('dragover',e=>e.preventDefault());
center.addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(!f)return;
if(cfg.onFile)await cfg.onFile(f,state,inp);else inp.value=await f.text();run();});}
bindActions(body,tool,()=>result,cfg.ext);
ui.onExport(()=>dlText(result,tool.id+'.'+(cfg.ext||'txt')));
ui.onSave(()=>{try{localStorage.setItem(draftKey,inp.value);}catch(e){}
if(CTX&&CTX.toast)CTX.toast(fa('پیش‌نویس روی همین دستگاه ذخیره شد','Draft saved on this device'));});
if(cfg.bind)cfg.bind(body,run,state,ui);
run();return{run,inp,ui,state,getOut:()=>result};}

/* form -> result-cards bench (generators & calculators) */
function formbench(body,tool,cfg){
const cat=tool.category==='Developer tools'?fa('توسعه‌دهنده','Developer'):fa('متن','Text');
const ui=shell(body,tool,cat,fa(cfg.tip[0],cfg.tip[1]),cfg.rail||'',
`<h3>${fa('تنظیمات','Settings')}</h3>${optsHtml(cfg.opts)}${cfg.extraRight||''}
${cfg.regen?`<button class="jk-btn primary block" data-a="regen">🎲 ${fa('دوباره بساز','Regenerate')}</button>`:''}
${actionBtns()}`,
`${cfg.extraCenter||''}<div data-cards></div>
<div class="jk-toolbar" style="margin-top:12px"><b>${esc(fa((cfg.outLabel||['نتیجه','Result'])[0],(cfg.outLabel||['نتیجه','Result'])[1]))}</b></div>
${cfg.htmlOut?`<div class="jk-out" data-out dir="${cfg.outDir||'auto'}"></div>`
:`<textarea class="jk-area mono" data-out rows="${cfg.outRows||10}" dir="${cfg.outDir||'ltr'}" readonly spellcheck="false"></textarea>`}
<div data-preview></div>`);
const outEl=$(body,'[data-out]'),state={};let result='',seq=0;
async function run(){const my=++seq;const o=optVals(body,cfg.opts);
try{let r=cfg.run(o,state);if(r&&r.then)r=await r;if(my!==seq)return;
if(typeof r==='string')r={out:r};result=r.out==null?'':String(r.out);
if(cfg.htmlOut)outEl.innerHTML=r.html!=null?r.html:esc(result).replace(/\n/g,'<br>');else outEl.value=result;
$(body,'[data-cards]').innerHTML=r.cards?cards(r.cards):(r.cardsHtml||'');
const st=$(body,'[data-stats]');if(st)st.innerHTML=r.stats||'';
const pv=$(body,'[data-preview]');if(pv)pv.innerHTML=r.preview||'';
ui.status(r.status||fa('انجام شد','Done'));
}catch(e){if(my!==seq)return;result='';
if(cfg.htmlOut)outEl.innerHTML=`<span class="jk-err">✕ ${esc(e.message||e)}</span>`;else outEl.value='✕ '+(e.message||e);
ui.status(fa('خطا: ','Error: ')+(e.message||e));}}
bindOpts(body,cfg.opts,run);
const rg=$(body,'[data-a=regen]');if(rg)rg.onclick=run;
bindActions(body,tool,()=>result,cfg.ext);
ui.onExport(()=>dlText(result,tool.id+'.'+(cfg.ext||'txt')));
ui.onSave(()=>copy(result));
if(cfg.bind)cfg.bind(body,run,state,ui);
run();return{run,ui,state,getOut:()=>result};}

/* single-value parse bench: big input on top, cards/table below */
function parsebench(body,tool,cfg){
return formbench(body,tool,Object.assign({},cfg,{
extraCenter:`<div class="jk-toolbar"><b>${esc(fa((cfg.inLabel||['ورودی','Input'])[0],(cfg.inLabel||['ورودی','Input'])[1]))}</b>
<span class="jk-spacer"></span><button class="jk-btn ghost" data-a="sample2">${fa('نمونه','Sample')}</button></div>
${cfg.multiline?`<textarea class="jk-area mono" data-pin rows="4" dir="ltr" spellcheck="false"></textarea>`
:`<input class="jk-input mono" data-pin dir="ltr" spellcheck="false" placeholder="${esc(cfg.ph||'')}">`}
<div style="height:12px"></div>`,
opts:cfg.opts||[],
run:(o,state)=>cfg.run(state.pin==null?(cfg.sample||''):state.pin,o,state),
bind:(b,run,state,ui)=>{const pin=$(b,'[data-pin]');pin.value=cfg.sample||'';state.pin=pin.value;
pin.oninput=()=>{state.pin=pin.value;run();};
const s=$(b,'[data-a=sample2]');if(s)s.onclick=()=>{pin.value=cfg.sample||'';state.pin=pin.value;run();};
if(cfg.bind)cfg.bind(b,run,state,ui);}}));}

/* ================= shared text engines ================= */
const linesOf=s=>String(s).replace(/\r\n?/g,'\n').split('\n');
const wordsOf=s=>String(s).match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[];
function textStats(s,wpm,spm){const words=wordsOf(s),ls=linesOf(s);
const paras=String(s).trim()?String(s).trim().split(/\n\s*\n/).filter(x=>x.trim()).length:0;
const sents=(String(s).match(/[^.!?…؟\n]+[.!?…؟]+/g)||[]).length||(words.length?1:0);
const chars=[...s].length,noSpace=[...s.replace(/\s/g,'')].length;
const syll=words.reduce((a,w)=>a+Math.max(1,(w.toLowerCase().match(/[aeiouyà-ÿ]+/g)||[]).length),0);
const flesch=words.length&&sents?clamp(206.835-1.015*(words.length/sents)-84.6*(syll/words.length),0,100):0;
const freq=new Map();words.forEach(w=>{const k=w.toLowerCase();freq.set(k,(freq.get(k)||0)+1);});
return{words:words.length,unique:freq.size,chars,noSpace,bytes:enc.encode(s).length,
lines:s?ls.length:0,blank:s?ls.filter(l=>!l.trim()).length:0,
longest:ls.reduce((a,l)=>Math.max(a,[...l].length),0),
paras,sents,avgSent:sents?words.length/sents:0,avgWord:words.length?noSpace/words.length:0,
readMin:words.length/(wpm||200),speakMin:words.length/(spm||130),flesch,
freq:[...freq.entries()].sort((a,b)=>b[1]-a[1])};}
const durTxt=min=>{const sec=Math.round(min*60);
if(sec<60)return fmtN(sec,0)+' '+fa('ثانیه','sec');
const m=Math.floor(sec/60),s=sec%60;return fmtN(m,0)+' '+fa('دقیقه','min')+(s?' '+fmtN(s,0)+' '+fa('ثانیه','sec'):'');};

function splitWords(s){return String(s).replace(/([a-z0-9])([A-Z])/g,'$1 $2')
.replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean);}
const cap=w=>w?w[0].toUpperCase()+w.slice(1).toLowerCase():'';
const MINOR=new Set('a an the and or but nor for so yet at by in into of off on onto per to up via with as is'.split(' '));
function toCase(s,kind,opts){opts=opts||{};
const one=t=>{const w=splitWords(t);
switch(kind){
case 'upper':return t.toUpperCase();case 'lower':return t.toLowerCase();
case 'title':return t.toLowerCase().replace(/[\p{L}\p{N}]+/gu,(m,i)=>
(opts.minor&&i>0&&MINOR.has(m))?m:cap(m));
case 'sentence':{const x=t.trim().toLowerCase();return x?x[0].toUpperCase()+x.slice(1):x;}
case 'camel':return w.map((x,i)=>i?cap(x):x.toLowerCase()).join('');
case 'pascal':return w.map(cap).join('');
case 'snake':return w.map(x=>x.toLowerCase()).join('_');
case 'constant':return w.map(x=>x.toUpperCase()).join('_');
case 'kebab':return w.map(x=>x.toLowerCase()).join('-');
case 'dot':return w.map(x=>x.toLowerCase()).join('.');
case 'path':return w.map(x=>x.toLowerCase()).join('/');
case 'train':return w.map(cap).join('-');
case 'toggle':return [...t].map(c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()).join('');
case 'alternating':return [...t].map((c,i)=>i%2?c.toUpperCase():c.toLowerCase()).join('');
default:return t;}};
return opts.perLine?linesOf(s).map(one).join('\n'):one(s);}
function slugify(s,o){o=o||{};let x=String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
if(!o.keepFa)x=x.replace(/[^\x00-\x7F]/g,' ');
x=x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,o.sep||'-');
x=x.replace(new RegExp('\\'+(o.sep||'-')+'+','g'),o.sep||'-').replace(new RegExp('^\\'+(o.sep||'-')+'+|\\'+(o.sep||'-')+'+$','g'),'');
if(o.max>0&&x.length>o.max)x=x.slice(0,o.max).replace(new RegExp('\\'+(o.sep||'-')+'+$'),'');
return x;}

/* fancy unicode styles */
function mathMap(u,l,d,exc){const m={};exc=exc||{};
for(let i=0;i<26;i++){m[String.fromCharCode(65+i)]=exc[String.fromCharCode(65+i)]||String.fromCodePoint(u+i);
m[String.fromCharCode(97+i)]=exc[String.fromCharCode(97+i)]||String.fromCodePoint(l+i);}
if(d!=null)for(let i=0;i<10;i++)m[String(i)]=String.fromCodePoint(d+i);
return m;}
const circled=(()=>{const m={};for(let i=0;i<26;i++){m[String.fromCharCode(65+i)]=String.fromCodePoint(0x24B6+i);
m[String.fromCharCode(97+i)]=String.fromCodePoint(0x24D0+i);}
m['0']='⓪';for(let i=1;i<10;i++)m[String(i)]=String.fromCodePoint(0x2460+i-1);return m;})();
const SMALLCAPS={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
const UPSIDE={a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z','?':'¿','!':'¡','.':'˙',',':"'","'":',','"':',,','(':')',')':'(','[':']',']':'[','{':'}','}':'{','<':'>','>':'<','&':'⅋','_':'‾','1':'Ɩ','2':'ᄅ','3':'Ɛ','4':'ㄣ','5':'Ƽ','6':'9','7':'ㄥ','8':'8','9':'6','0':'0'};
const SUPER={a:'ᵃ',b:'ᵇ',c:'ᶜ',d:'ᵈ',e:'ᵉ',f:'ᶠ',g:'ᵍ',h:'ʰ',i:'ⁱ',j:'ʲ',k:'ᵏ',l:'ˡ',m:'ᵐ',n:'ⁿ',o:'ᵒ',p:'ᵖ',q:'۹',r:'ʳ',s:'ˢ',t:'ᵗ',u:'ᵘ',v:'ᵛ',w:'ʷ',x:'ˣ',y:'ʸ',z:'ᶻ','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','=':'⁼','(':'⁽',')':'⁾'};
const SUB={a:'ₐ',e:'ₑ',h:'ₕ',i:'ᵢ',j:'ⱼ',k:'ₖ',l:'ₗ',m:'ₘ',n:'ₙ',o:'ₒ',p:'ₚ',r:'ᵣ',s:'ₛ',t:'ₜ',u:'ᵤ',v:'ᵥ',x:'ₓ','0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','=':'₌','(':'₍',')':'₎'};
const mapStyle=m=>s=>[...s].map(c=>m[c]!=null?m[c]:c).join('');
const comb=mark=>s=>[...s].map(c=>c===' '||c==='\n'?c:c+mark).join('');
const FANCY=[
['bold','𝐁𝐨𝐥𝐝','پررنگ',mapStyle(mathMap(0x1D400,0x1D41A,0x1D7CE))],
['italic','𝘐𝘵𝘢𝘭𝘪𝘤','ایتالیک',mapStyle(mathMap(0x1D434,0x1D44E,null,{h:'ℎ'}))],
['boldItalic','𝑩𝒐𝒍𝒅 𝑰𝒕𝒂𝒍𝒊𝒄','پررنگ ایتالیک',mapStyle(mathMap(0x1D468,0x1D482))],
['script','𝒮𝒸𝓇𝒾𝓅𝓉','دست‌نویس',mapStyle(mathMap(0x1D49C,0x1D4B6,null,{B:'ℬ',E:'ℰ',F:'ℱ',H:'ℋ',I:'ℐ',L:'ℒ',M:'ℳ',R:'ℛ',e:'ℯ',g:'ℊ',o:'ℴ'}))],
['boldScript','𝓑𝓸𝓵𝓭 𝓢𝓬𝓻𝓲𝓹𝓽','دست‌نویس پررنگ',mapStyle(mathMap(0x1D4D0,0x1D4EA))],
['fraktur','𝔉𝔯𝔞𝔨𝔱𝔲𝔯','گوتیک',mapStyle(mathMap(0x1D504,0x1D51E,null,{C:'ℭ',H:'ℌ',I:'ℑ',R:'ℜ',Z:'ℨ'}))],
['boldFraktur','𝕭𝖔𝖑𝖉 𝕱𝖗𝖆𝖐𝖙𝖚𝖗','گوتیک پررنگ',mapStyle(mathMap(0x1D56C,0x1D586))],
['double','𝔻𝕠𝕦𝕓𝕝𝕖','دوخط',mapStyle(mathMap(0x1D538,0x1D552,0x1D7D8,{C:'ℂ',H:'ℍ',N:'ℕ',P:'ℙ',Q:'ℚ',R:'ℝ',Z:'ℤ'}))],
['mono','𝙼𝚘𝚗𝚘','مونو',mapStyle(mathMap(0x1D670,0x1D68A,0x1D7F6))],
['sans','𝖲𝖺𝗇𝗌','سانس',mapStyle(mathMap(0x1D5A0,0x1D5BA,0x1D7E2))],
['sansBold','𝗦𝗮𝗻𝘀 𝗕𝗼𝗹𝗱','سانس پررنگ',mapStyle(mathMap(0x1D5D4,0x1D5EE,0x1D7EC))],
['sansItalic','𝘚𝘢𝘯𝘴 𝘐𝘵𝘢𝘭𝘪𝘤','سانس ایتالیک',mapStyle(mathMap(0x1D608,0x1D622))],
['sansBoldItalic','𝙎𝙖𝙣𝙨 𝘽𝙤𝙡𝙙 𝙄𝙩𝙖𝙡𝙞𝙘','سانس پررنگ ایتالیک',mapStyle(mathMap(0x1D63C,0x1D656))],
['circled','Ⓒⓘⓡⓒⓛⓔⓓ','دایره‌ای',mapStyle(circled)],
['squared','🄰🄱🄲','مربعی',s=>[...s.toUpperCase()].map(c=>c>='A'&&c<='Z'?String.fromCodePoint(0x1F130+c.charCodeAt(0)-65):c).join('')],
['squaredNeg','🅰🅱🅲','مربعی پر',s=>[...s.toUpperCase()].map(c=>c>='A'&&c<='Z'?String.fromCodePoint(0x1F170+c.charCodeAt(0)-65):c).join('')],
['negCircled','🅐🅑🅒','دایره‌ای پر',s=>[...s.toUpperCase()].map(c=>c>='A'&&c<='Z'?String.fromCodePoint(0x1F150+c.charCodeAt(0)-65):c).join('')],
['paren','⒜⒝⒞','پرانتزی',s=>[...s.toLowerCase()].map(c=>c>='a'&&c<='z'?String.fromCodePoint(0x249C+c.charCodeAt(0)-97):c>='1'&&c<='9'?String.fromCodePoint(0x2474+c.charCodeAt(0)-49):c).join('')],
['fullwidth','Ｆｕｌｌｗｉｄｔｈ','تمام‌عرض',s=>[...s].map(c=>c===' '?'　':c>='!'&&c<='~'?String.fromCodePoint(c.charCodeAt(0)+0xFEE0):c).join('')],
['smallCaps','sᴍᴀʟʟ ᴄᴀᴘs','حروف کوچک',s=>[...s].map(c=>SMALLCAPS[c.toLowerCase()]||c).join('')],
['super','ˢᵘᵖᵉʳ','بالانویس',s=>[...s].map(c=>SUPER[c.toLowerCase()]||c).join('')],
['sub','ₛᵤᵦ','پایین‌نویس',s=>[...s].map(c=>SUB[c.toLowerCase()]||c).join('')],
['upside','uʍop ǝpısdn','برعکس',s=>[...s.toLowerCase()].reverse().map(c=>UPSIDE[c]||c).join('')],
['strike','S̶t̶r̶i̶k̶e̶','خط‌خورده',comb('\u0336')],
['underline','U̲n̲d̲e̲r̲l̲i̲n̲e̲','زیرخط',comb('\u0332')],
['doubleUnderline','D̳o̳u̳b̳l̳e̳','زیرخط دوبل',comb('\u0333')],
['overline','O̅v̅e̅r̅','روخط',comb('\u0305')],
['slash','S̸l̸a̸s̸h̸','اسلش‌خورده',comb('\u0338')],
['tilde','T̃ĩl̃d̃ẽ','موج‌دار',comb('\u0303')],
['spaced','S p a c e d','فاصله‌دار',s=>[...s].join(' ')],
['vapor','Ｖａｐｏｒ　ｗａｖｅ','ویپور',s=>[...s].map(c=>c===' '?'　':c>='!'&&c<='~'?String.fromCodePoint(c.charCodeAt(0)+0xFEE0):c).join(' ')],
['brackets','','براکتی',s=>[...s].map(c=>c===' '||c==='\n'?c:'').join('')],
];
const fancyById=id=>FANCY.find(f=>f[0]===id);
function fancyToPlain(s){let x=String(s).normalize('NFKD').replace(/[\u0300-\u036f\u0332\u0333\u0335\u0336\u0338]/g,'');
const rev={};Object.entries(SMALLCAPS).forEach(([k,v])=>rev[v]=k);
Object.entries(UPSIDE).forEach(([k,v])=>{if(!(v in rev))rev[v]=k;});
x=[...x].map(c=>rev[c]||c).join('');
x=x.replace(/[]/g,'').replace(/　/g,' ');
return x;}

const EXTRACTORS={
urls:{re:/https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+/gi,clean:x=>x.replace(/[.,;:!?]+$/,'')},
emails:{re:/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g},
hashtags:{re:/#[\p{L}\p{N}_]+/gu},
mentions:{re:/@[\p{L}\p{N}_.]+/gu},
numbers:{re:/-?\d[\d,]*(?:\.\d+)?%?/g},
phones:{re:/(?:\+?\d[\d\s()-]{7,}\d)/g,clean:x=>x.trim()},
};

/* ================= markdown / latex engines ================= */
const mdSlug=s=>String(s).trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-');
function mdInline(t){const codes=[];
 let x=esc(t).replace(/`([^`]+)`/g,(m,c)=>{codes.push(c);return '\u0001'+(codes.length-1)+'\u0001';});
 x=x.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,(m,a,u)=>
    /^(javascript|data:text\/html)/i.test(u)?esc(a):`<img alt="${a}" src="${u}" style="max-width:100%">`)
  .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,(m,a,u)=>
    /^(javascript|data:text\/html)/i.test(u)?a:`<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`)
  .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/__([^_]+)__/g,'<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>').replace(/(^|[^_])_([^_\n]+)_/g,'$1<em>$2</em>')
  .replace(/~~([^~]+)~~/g,'<del>$1</del>');
 return x.replace(/\u0001(\d+)\u0001/g,(m,i)=>'<code>'+codes[+i]+'</code>');}
function mdToHtml(src){
 const ls=linesOf(src),out=[];let i=0;
 const isTableSep=s=>/^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(s)&&s.includes('-');
 while(i<ls.length){const line=ls[i];
  if(/^```/.test(line.trim())){const lang=line.trim().slice(3).trim();const buf=[];i++;
   while(i<ls.length&&!/^```/.test(ls[i].trim()))buf.push(ls[i++]);i++;
   out.push(`<pre><code${lang?` class="language-${esc(lang)}"`:''}>${esc(buf.join('\n'))}</code></pre>`);continue;}
  const h=line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
  if(h){out.push(`<h${h[1].length} id="${mdSlug(h[2])}">${mdInline(h[2])}</h${h[1].length}>`);i++;continue;}
  if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)){out.push('<hr>');i++;continue;}
  if(line.includes('|')&&i+1<ls.length&&isTableSep(ls[i+1])){
   const cells=s=>s.trim().replace(/^\||\|$/g,'').replace(/\\\|/g,'\u0003')
     .split('|').map(c=>c.trim().replace(/\u0003/g,'|'));
   const head=cells(line),align=cells(ls[i+1]).map(c=>
     /^:-+:$/.test(c)?'center':/^-+:$/.test(c)?'right':/^:-+$/.test(c)?'left':'');
   const sty=j=>align[j]?` style="text-align:${align[j]}"`:'';
   i+=2;const rows=[];
   while(i<ls.length&&ls[i].includes('|')&&ls[i].trim())rows.push(cells(ls[i++]));
   out.push('<div class="td-md-tablewrap"><table><thead><tr>'+
    head.map((c,j)=>`<th${sty(j)}>${mdInline(c)}</th>`).join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr>'+head.map((_,j)=>`<td${sty(j)}>${mdInline(r[j]||'')}</td>`).join('')+'</tr>').join('')+
    '</tbody></table></div>');continue;}
  if(/^\s*>\s?/.test(line)){const buf=[];
   while(i<ls.length&&(/^\s*>\s?/.test(ls[i])||
     (buf.length&&buf[buf.length-1].trim()&&ls[i].trim()&&
      !/^(#{1,6}\s|```|\s*([-*+]|\d+[.)])\s)/.test(ls[i]))))
    buf.push(ls[i++].replace(/^\s*>\s?/,''));
   out.push(`<blockquote>${mdToHtml(buf.join('\n'))}</blockquote>`);continue;}
  if(/^\s*([-*+]|\d+[.)])\s+/.test(line)){const ordered=/^\s*\d+[.)]/.test(line);const items=[];
   while(i<ls.length&&/^\s*([-*+]|\d+[.)])\s+/.test(ls[i])){
    let item=ls[i++].replace(/^\s*([-*+]|\d+[.)])\s+/,'');
    const task=item.match(/^\[([ xX])\]\s+(.*)$/);
    if(task)item=(task[1].toLowerCase()==='x'?'☑ ':'☐ ')+task[2];
    items.push(`<li>${mdInline(item)}</li>`);}
   out.push(`<${ordered?'ol':'ul'}>${items.join('')}</${ordered?'ol':'ul'}>`);continue;}
  if(!line.trim()){i++;continue;}
  const buf=[line.trim()];i++;
  while(i<ls.length&&ls[i].trim()&&!/^(#{1,6}\s|```|\s*([-*+]|\d+[.)])\s|\s*>)/.test(ls[i])&&
   !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ls[i])&&
   !(ls[i].includes('|')&&i+1<ls.length&&isTableSep(ls[i+1])))buf.push(ls[i++].trim());
  out.push(`<p>${mdInline(buf.join(' '))}</p>`);}
 return out.join('\n');}
function htmlToMd(html){
 let doc=null;
 try{doc=new DOMParser().parseFromString(String(html),'text/html');}catch(e){}
 if(!doc||!doc.body){ /* regex fallback */
  let s=String(html).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'');
  s=s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi,(m,l,x)=>'\n\n'+'#'.repeat(+l)+' '+x.replace(/<[^>]+>/g,'').trim()+'\n\n')
   .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,(m,u,x)=>`[${x.replace(/<[^>]+>/g,'').trim()}](${u})`)
   .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi,'**$2**').replace(/<(em|i)>([\s\S]*?)<\/\1>/gi,'*$2*')
   .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi,(m,x)=>'\n- '+x.replace(/<[^>]+>/g,'').trim())
   .replace(/<br\s*\/?>/gi,'\n').replace(/<\/p>/gi,'\n\n').replace(/<[^>]+>/g,'');
  const ta=document.createElement('textarea');ta.innerHTML=s;return ta.value.replace(/\n{3,}/g,'\n\n').trim();}
 doc.querySelectorAll('script,style,iframe,object,embed,form').forEach(e=>e.remove());
 const walk=(node,ctx)=>{ctx=ctx||{};
  if(node.nodeType===3)return node.textContent.replace(/\s+/g,' ');
  if(node.nodeType!==1)return '';
  const tag=node.tagName.toLowerCase(),kids=()=>[...node.childNodes].map(c=>walk(c,ctx)).join('');
  if(/^h[1-6]$/.test(tag))return '\n\n'+'#'.repeat(+tag[1])+' '+kids().trim()+'\n\n';
  if(tag==='p'||tag==='div'||tag==='section'||tag==='article')return '\n\n'+kids().trim()+'\n\n';
  if(tag==='br')return '\n';if(tag==='hr')return '\n\n---\n\n';
  if(tag==='strong'||tag==='b')return '**'+kids().trim()+'**';
  if(tag==='em'||tag==='i')return '*'+kids().trim()+'*';
  if(tag==='del'||tag==='s')return '~~'+kids().trim()+'~~';
  if(tag==='code'&&node.parentElement.tagName.toLowerCase()!=='pre')return '`'+node.textContent+'`';
  if(tag==='pre')return '\n\n```\n'+node.textContent.replace(/\n$/,'')+'\n```\n\n';
  if(tag==='a')return `[${kids().trim()}](${node.getAttribute('href')||''})`;
  if(tag==='img')return `![${node.getAttribute('alt')||''}](${node.getAttribute('src')||''})`;
  if(tag==='blockquote')return '\n\n'+kids().trim().split('\n').map(l=>'> '+l).join('\n')+'\n\n';
  if(tag==='ul'||tag==='ol'){let n=0;return '\n'+[...node.children].map(li=>{
    n++;return (tag==='ol'?n+'. ':'- ')+walk(li,ctx).trim().replace(/\n/g,'\n  ');}).join('\n')+'\n\n';}
  if(tag==='li')return kids();
  if(tag==='table'){const rows=[...node.querySelectorAll('tr')].map(tr=>
    [...tr.children].map(c=>walk(c,ctx).trim().replace(/\|/g,'\\|')));
   if(!rows.length)return '';
   return '\n\n| '+rows[0].join(' | ')+' |\n| '+rows[0].map(()=>'---').join(' | ')+' |\n'+
    rows.slice(1).map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\n';}
  return kids();};
 return walk(doc.body).replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();}
function mdHeadings(src){const out=[];let inCode=false;
 linesOf(src).forEach(l=>{if(/^```/.test(l.trim()))inCode=!inCode;if(inCode)return;
  const m=l.match(/^(#{1,6})\s+(.+?)\s*#*$/);if(m)out.push({level:m[1].length,title:m[2].trim()});});
 return out;}
function mdFormat(src,o){o=o||{};const out=[];let inCode=false,ol=0;
 for(const raw of linesOf(src)){const line=raw.replace(/[ \t]+$/,'');
  if(/^```/.test(line.trim())){inCode=!inCode;out.push(line.trim());continue;}
  if(inCode){out.push(line);continue;}
  const h=line.match(/^(#{1,6})\s*(.+)$/),ul=line.match(/^(\s*)[-*+]\s+(.*)$/),oli=line.match(/^\s*\d+[.)]\s+(.*)$/);
  if(h){if(out.length&&out[out.length-1]!=='')out.push('');out.push(h[1]+' '+h[2].trim(),'');ol=0;}
  else if(ul){out.push(ul[1]+(o.bullet||'-')+' '+ul[2].trim());ol=0;}
  else if(oli){ol++;out.push(ol+'. '+oli[1].trim());}
  else if(!line.trim()){if(out.length&&out[out.length-1]!=='')out.push('');ol=0;}
  else{out.push(line.trim().replace(/\s{2,}/g,' '));ol=0;}}
 return out.join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';}
const MD_SAMPLE='# Anjamino\n\nWrite **Markdown** with a *live* preview.\n\n## Features\n\n- Split editor\n- Sanitized HTML\n- [x] Tables\n\n| Tool | Local |\n| --- | --- |\n| Markdown | Yes |\n\n> Everything runs on this device.\n\n```js\nconst local = true;\n```\n';
function markdownTool(body,tool,mode){
 const tips={editor:['بنویس و هم‌زمان پیش‌نمایش زنده رو ببین؛ خروجی HTML هم تمیزه.','Write Markdown with a live, sanitized preview.'],
  preview:['فایل مارک‌داون رو بنداز یا بچسبون و تمام‌عرض بخونش.','Drop or paste Markdown and read it full-width.'],
  toHtml:['مارک‌داون رو به HTML تمیز و امن تبدیل کن.','Convert Markdown to clean, sanitized HTML.'],
  toc:['از سرتیترها فهرست با لینک لنگری بساز.','Build a table of contents with GitHub-style anchors.'],
  links:['همه لینک‌ها و عکس‌های مارک‌داون رو بیرون بکش.','Pull every link and image out of Markdown.'],
  format:['سرتیتر، بولت و فاصله‌ها رو یکدست کن.','Make headings, bullets and spacing consistent.']};
 let view=mode==='preview'?'preview':mode==='editor'?'split':'edit';
 const ui=shell(body,tool,fa('متن','Text'),fa(tips[mode][0],tips[mode][1]),
  railBtns([['edit','✏️',fa('ویرایش','Edit')],['split','◧',fa('دو ستون','Split')],['preview','👁',fa('پیش‌نمایش','Preview')]],view),
  `<h3>${fa('تنظیمات','Settings')}</h3>
   ${mode==='toc'?optHtml({k:'depth',t:'range',l:['عمق سرتیتر','Heading depth'],v:3,min:1,max:6})+
     optHtml({k:'ordered',t:'check',l:['شماره‌دار','Ordered list'],v:false}):''}
   ${mode==='format'?optHtml({k:'bullet',t:'seg',l:['بولت','Bullet'],v:'-',options:[['-','-','-'],['*','*','*'],['+','+','+']]}):''}
   ${optHtml({k:'wrap',t:'check',l:['شکستن خط‌های بلند','Wrap long lines'],v:true})}
   <h3>${fa('درج','Insert')}</h3><div class="jk-presets" style="grid-template-columns:repeat(4,1fr)">
   ${[['# ','H1'],['## ','H2'],['**','B'],['*','I'],['- ','•'],['1. ','1.'],['> ','❝'],['`','</>'],['[text](url)','🔗'],['![alt](src)','🖼'],['---\n','—'],['```\n\n```','```']].map(([v,l])=>
     `<button type="button" data-ins="${esc(v)}" title="${esc(v)}">${esc(l)}</button>`).join('')}</div>
   ${actionBtns(`<button class="jk-btn block ghost" data-a="dlmd">⬇ .md</button>
     <button class="jk-btn block ghost" data-a="dlhtml">⬇ .html</button>`)}`,
  `<div class="jk-toolbar"><b>${fa('مارک‌داون','Markdown')}</b><span data-mcount class="jk-hint"></span>
    <span class="jk-spacer"></span>
    <button class="jk-btn ghost" data-a="file">📂 ${fa('فایل .md','Open .md')}</button>
    <input type="file" hidden data-file accept=".md,.markdown,.txt,text/markdown">
    <button class="jk-btn ghost" data-a="sample">${fa('نمونه','Sample')}</button>
    <button class="jk-btn ghost" data-a="clear">${fa('پاک‌کردن','Clear')}</button></div>
   <div data-panes>
    <div data-pane="edit"><textarea class="jk-area mono" data-in rows="16" dir="auto" spellcheck="false"></textarea></div>
    <div data-pane="preview"><div class="jk-md" data-md dir="auto"></div></div>
   </div>
   <div data-extra style="margin-top:12px"></div>`);
 const inp=$(body,'[data-in]'),mdEl=$(body,'[data-md]'),extra=$(body,'[data-extra]');
 inp.value=MD_SAMPLE;let result='';
 function layout(){const panes=$(body,'[data-panes]');
  panes.style.display=view==='split'?'grid':'block';
  panes.style.gridTemplateColumns=view==='split'?'1fr 1fr':'';
  panes.style.gap='12px';
  $(body,'[data-pane=edit]').style.display=view==='preview'?'none':'block';
  $(body,'[data-pane=preview]').style.display=view==='edit'&&mode!=='toHtml'?'none':'block';}
 function run(){const src=inp.value,st=textStats(src);
  mdEl.innerHTML=mdToHtml(src)||`<p class="jk-hint">${fa('چیزی برای پیش‌نمایش نیست','Nothing to preview')}</p>`;
  $(body,'[data-mcount]').textContent=fmtN(st.words,0)+' '+fa('کلمه','words')+' · '+fmtN(mdHeadings(src).length,0)+' '+fa('سرتیتر','headings');
  if(mode==='toHtml'){result=mdToHtml(src);
   extra.innerHTML=`<div class="jk-toolbar"><b>HTML</b></div><textarea class="jk-area mono" data-htmlout rows="10" dir="ltr" readonly>${esc(result)}</textarea>`;}
  else if(mode==='toc'){const o=optVals(body,[{k:'depth'},{k:'ordered'}]);
   const heads=mdHeadings(src).filter(h=>h.level<=+o.depth);
   const min=heads.length?Math.min(...heads.map(h=>h.level)):1;
   result=heads.map((h,i)=>'  '.repeat(h.level-min)+(o.ordered?(i+1)+'. ':'- ')+`[${h.title}](#${mdSlug(h.title)})`).join('\n');
   extra.innerHTML=`<div class="jk-toolbar"><b>${fa('فهرست','Table of contents')}</b></div>
    <textarea class="jk-area mono" rows="8" dir="auto" readonly>${esc(result)}</textarea>`;}
  else if(mode==='links'){const found=[...src.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)];
   result=found.map(m=>m[3]).join('\n');
   extra.innerHTML=found.length?tableHtml([fa('نوع','Type'),fa('متن','Text'),'URL'],
     found.map(m=>[m[1]?fa('عکس','Image'):fa('لینک','Link'),m[2]||'—',m[3]]))
    :`<p class="jk-hint">${fa('لینکی پیدا نشد','No links found')}</p>`;}
  else if(mode==='format'){const o=optVals(body,[{k:'bullet'}]);result=mdFormat(src,o);
   extra.innerHTML=`<div class="jk-toolbar"><b>${fa('نسخه مرتب‌شده','Formatted')}</b>
    <span class="jk-spacer"></span><button class="jk-btn ghost" data-a="applyfmt">↩ ${fa('اعمال','Apply')}</button></div>
    <textarea class="jk-area mono" rows="10" dir="auto" readonly>${esc(result)}</textarea>`;
   const ap=$(extra,'[data-a=applyfmt]');if(ap)ap.onclick=()=>{inp.value=result;run();};}
  else result=mode==='editor'||mode==='preview'?src:mdToHtml(src);
  ui.status(fmtN(st.words,0)+' '+fa('کلمه','words')+' · '+durTxt(st.readMin)+' '+fa('خواندن','to read'));}
 inp.oninput=run;bindRail(body,v=>{view=v;layout();run();});
 bindOpts(body,[{k:'depth',t:'range'},{k:'ordered',t:'check'},{k:'bullet',t:'seg'},{k:'wrap',t:'check'}],()=>{
  inp.style.whiteSpace=$(body,'[data-o=wrap]').checked?'pre-wrap':'pre';run();});
 $$(body,'[data-ins]').forEach(b=>b.onclick=()=>{const v=b.dataset.ins;
  const s=inp.selectionStart,e=inp.selectionEnd,sel=inp.value.slice(s,e);
  let ins=v;if(v==='**'||v==='*'||v==='`')ins=v+(sel||'text')+v;
  else if(v.startsWith('#')||v.startsWith('-')||v.startsWith('1')||v.startsWith('>'))
   ins=(s>0&&inp.value[s-1]!=='\n'?'\n':'')+v;
  inp.setRangeText(ins,s,e,'end');inp.focus();run();});
 $(body,'[data-a=sample]').onclick=()=>{inp.value=MD_SAMPLE;run();};
 $(body,'[data-a=clear]').onclick=()=>{inp.value='';run();inp.focus();};
 const fi=$(body,'[data-file]');$(body,'[data-a=file]').onclick=()=>fi.click();
 fi.onchange=async()=>{if(fi.files[0]){inp.value=await fi.files[0].text();run();}};
 bindActions(body,tool,()=>result,mode==='toHtml'?'html':'md');
 $(body,'[data-a=dlmd]').onclick=()=>dlText(inp.value,tool.id+'.md','text/markdown;charset=utf-8');
 $(body,'[data-a=dlhtml]').onclick=()=>dlText('<!DOCTYPE html>\n<html lang="'+L+'"><head><meta charset="utf-8"><title>'+esc(tool.title)+'</title></head><body>\n'+mdToHtml(inp.value)+'\n</body></html>',tool.id+'.html','text/html;charset=utf-8');
 ui.onExport(()=>dlText(result,tool.id+'.'+(mode==='toHtml'?'html':'md')));
 ui.onSave(()=>{try{localStorage.setItem('anjamino:td:'+tool.id,inp.value);}catch(e){}
  if(CTX&&CTX.toast)CTX.toast(fa('پیش‌نویس ذخیره شد','Draft saved'));});
 layout();run();}

function latexTool(body,tool){
 const sample='\\documentclass{article}\n\\title{Anjamino}\n\\author{Mohammad}\n\\begin{document}\n\\maketitle\n\n\\section{Introduction}\nLaTeX on this device: $E = mc^2$ and\n\n\\begin{itemize}\n  \\item Write\n  \\item Preview\n  \\item Export .tex\n\\end{itemize}\n\n\\section{Math}\n$$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$$\n\n\\end{document}\n';
 let view='split';
 const ui=shell(body,tool,fa('متن','Text'),
  fa('LaTeX بنویس، پیش‌نمایش بگیر و فایل .tex یا PDF چاپی خروجی بگیر. کامپایل کامل TeX Live روی دستگاه نیست.',
     'Write LaTeX, preview it, export .tex or print to PDF. Full TeX Live compilation is not on-device.'),
  railBtns([['edit','✏️',fa('ویرایش','Edit')],['split','◧',fa('دو ستون','Split')],['preview','👁',fa('پیش‌نمایش','Preview')]],view),
  `<h3>${fa('سند','Document')}</h3>
   ${optHtml({k:'cls',t:'select',l:['کلاس سند','Document class'],v:'article',options:[['article','article','article'],['report','report','report'],['book','book','book'],['beamer','beamer','beamer']]})}
   ${optHtml({k:'paper',t:'seg',l:['کاغذ','Paper'],v:'a4',options:[['a4','A4','A4'],['letter','Letter','Letter']]})}
   ${optHtml({k:'size',t:'seg',l:['اندازه فونت','Font size'],v:'11',options:[['10','10pt','10pt'],['11','11pt','11pt'],['12','12pt','12pt']]})}
   <h3>${fa('درج','Insert')}</h3><div class="jk-presets" style="grid-template-columns:repeat(3,1fr)">
   ${[['\\section{}','§'],['\\textbf{}','B'],['\\textit{}','I'],['$ $','$x$'],['$$ $$','$$'],['\\begin{itemize}\n\\item \n\\end{itemize}','•'],['\\frac{}{}','a/b'],['\\includegraphics{}','🖼'],['\\href{}{}','🔗']].map(([v,l])=>
     `<button type="button" data-ins="${esc(v)}">${esc(l)}</button>`).join('')}</div>
   ${actionBtns(`<button class="jk-btn block ghost" data-a="print">🖨 ${fa('چاپ / PDF','Print / PDF')}</button>`)}`,
  `<div class="jk-toolbar"><b>LaTeX</b><span data-lcount class="jk-hint"></span><span class="jk-spacer"></span>
    <button class="jk-btn ghost" data-a="file">📂 .tex</button><input type="file" hidden data-file accept=".tex,.txt">
    <button class="jk-btn ghost" data-a="sample">${fa('نمونه','Sample')}</button></div>
   <div data-panes style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
    <div data-pane="edit"><textarea class="jk-area mono" data-in rows="18" dir="ltr" spellcheck="false"></textarea></div>
    <div data-pane="preview"><div class="jk-md" data-tex dir="auto" style="font-family:Georgia,serif"></div></div>
   </div>`);
 const inp=$(body,'[data-in]');inp.value=sample;
 function texHtml(src){let s=src.replace(/%.*$/gm,'');
  const title=(s.match(/\\title\{([^}]*)\}/)||[])[1],author=(s.match(/\\author\{([^}]*)\}/)||[])[1];
  const bodyM=s.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);if(bodyM)s=bodyM[1];
  s=s.replace(/\\maketitle/g,'@@TITLE@@');
  const blocks=[];s=s.replace(/\$\$([\s\S]*?)\$\$/g,(m,x)=>{blocks.push(x);return '\u0002'+(blocks.length-1)+'\u0002';});
  let h=esc(s)
   .replace(/\\(section|subsection|subsubsection)\*?\{([^}]*)\}/g,(m,l,x)=>`<h${l==='section'?2:l==='subsection'?3:4}>${x}</h${l==='section'?2:l==='subsection'?3:4}>`)
   .replace(/\\textbf\{([^}]*)\}/g,'<strong>$1</strong>').replace(/\\textit\{([^}]*)\}/g,'<em>$1</em>')
   .replace(/\\emph\{([^}]*)\}/g,'<em>$1</em>').replace(/\\underline\{([^}]*)\}/g,'<u>$1</u>')
   .replace(/\\href\{([^}]*)\}\{([^}]*)\}/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$2</a>')
   .replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g,(m,x)=>'<ul>'+x.split('\\item').slice(1).map(i=>'<li>'+i.trim()+'</li>').join('')+'</ul>')
   .replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g,(m,x)=>'<ol>'+x.split('\\item').slice(1).map(i=>'<li>'+i.trim()+'</li>').join('')+'</ol>')
   .replace(/\$([^$]+)\$/g,'<span dir="ltr" style="font-style:italic">$1</span>')
   .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?(\{[^}]*\})?/g,'')
   .replace(/\n\s*\n/g,'</p><p>').replace(/\n/g,' ');
  h=h.replace(/\u0002(\d+)\u0002/g,(m,i)=>`<p dir="ltr" style="text-align:center;font-style:italic">${esc(blocks[+i])}</p>`);
  h=h.replace('@@TITLE@@',`<div style="text-align:center"><h1>${esc(title||'')}</h1><p>${esc(author||'')}</p></div>`);
  return '<p>'+h+'</p>';}
 function run(){const o=optVals(body,[{k:'cls'},{k:'paper'},{k:'size'}]);
  $(body,'[data-tex]').innerHTML=texHtml(inp.value);
  $(body,'[data-lcount]').textContent=fmtN(wordsOf(inp.value).length,0)+' '+fa('کلمه','words')+' · '+o.cls+' · '+o.paper+' · '+o.size+'pt';
  ui.status(fa('پیش‌نمایش آماده · خروجی .tex','Preview ready · .tex export'));}
 function layout(){const p=$(body,'[data-panes]');
  p.style.gridTemplateColumns=view==='split'?'1fr 1fr':'1fr';
  $(body,'[data-pane=edit]').style.display=view==='preview'?'none':'block';
  $(body,'[data-pane=preview]').style.display=view==='edit'?'none':'block';}
 inp.oninput=run;bindRail(body,v=>{view=v;layout();});
 bindOpts(body,[{k:'cls',t:'select'},{k:'paper',t:'seg'},{k:'size',t:'seg'}],()=>{
  const o=optVals(body,[{k:'cls'},{k:'paper'},{k:'size'}]);
  inp.value=inp.value.replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}/,
   `\\documentclass[${o.size}pt,${o.paper}paper]{${o.cls}}`);run();});
 $$(body,'[data-ins]').forEach(b=>b.onclick=()=>{
  inp.setRangeText(b.dataset.ins,inp.selectionStart,inp.selectionEnd,'end');inp.focus();run();});
 $(body,'[data-a=sample]').onclick=()=>{inp.value=sample;run();};
 const fi=$(body,'[data-file]');$(body,'[data-a=file]').onclick=()=>fi.click();
 fi.onchange=async()=>{if(fi.files[0]){inp.value=await fi.files[0].text();run();}};
 $(body,'[data-a=print]').onclick=()=>{const w=window.open('','_blank');
  if(w){w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(tool.title)+'</title><style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;line-height:1.7}</style></head><body>'+texHtml(inp.value)+'</body></html>');
   w.document.close();w.focus();w.print();}};
 bindActions(body,tool,()=>inp.value,'tex');
 ui.onExport(()=>dlText(inp.value,tool.id+'.tex','text/x-tex;charset=utf-8'));
 ui.onSave(()=>{try{localStorage.setItem('anjamino:td:'+tool.id,inp.value);}catch(e){}
  if(CTX&&CTX.toast)CTX.toast(fa('پیش‌نویس ذخیره شد','Draft saved'));});
 layout();run();}

/* ================= diff / find-replace / fancy / counters ================= */
function diffLines(a,b){ /* LCS, capped for very large inputs */
 const n=a.length,m=b.length;
 if(n*m>400000){const setB=new Set(b),setA=new Set(a);
  return a.map(l=>({t:setB.has(l)?' ':'-',l})).concat(b.filter(l=>!setA.has(l)).map(l=>({t:'+',l})));}
 const dp=Array.from({length:n+1},()=>new Uint32Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)
  dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
 const out=[];let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]){out.push({t:' ',l:a[i]});i++;j++;}
  else if(dp[i+1][j]>=dp[i][j+1])out.push({t:'-',l:a[i++]});
  else out.push({t:'+',l:b[j++]});}
 while(i<n)out.push({t:'-',l:a[i++]});while(j<m)out.push({t:'+',l:b[j++]});
 return out;}
function diffTool(body,tool,mode){
 const isMd=mode==='md',isJson=mode==='json-capable';
 const A=isMd?'# Title\n\n- one\n- two\n\nOld paragraph.':'line one\nline two\nline three\nshared';
 const B=isMd?'# Title\n\n- one\n- two\n- three\n\nNew paragraph.':'line one\nline 2 changed\nline three\nshared\nadded';
 const ui=shell(body,tool,tool.category==='Developer tools'?fa('توسعه‌دهنده','Developer'):fa('متن','Text'),
  fa('دو نسخه رو بچسبون؛ خط‌های اضافه و حذف‌شده رنگی دیده می‌شن.','Paste two versions; added and removed lines are highlighted.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>
   ${isJson?optHtml({k:'kind',t:'seg',l:['نوع','Kind'],v:'text',options:[['text','متن','Text'],['json','JSON','JSON'],['code','کد','Code']]})
     :optHtml({k:'view',t:'seg',l:['نمایش','View'],v:'unified',options:[['unified','یکپارچه','Unified'],['split','کنار هم','Split']]})}
   ${optHtml({k:'ignoreWs',t:'check',l:['نادیده‌گرفتن فاصله‌ها','Ignore whitespace'],v:false})}
   ${optHtml({k:'ignoreCase',t:'check',l:['نادیده‌گرفتن بزرگی حروف','Ignore case'],v:false})}
   ${optHtml({k:'context',t:'range',l:['خط‌های زمینه','Context lines'],v:3,min:0,max:10})}
   ${actionBtns()}`,
  `<div class="jk-split">
    <div><div class="jk-toolbar"><b>A · ${fa('اصلی','Original')}</b></div>
     <textarea class="jk-area mono" data-a rows="9" dir="auto" spellcheck="false">${esc(A)}</textarea></div>
    <div><div class="jk-toolbar"><b>B · ${fa('جدید','Changed')}</b>
     <span class="jk-spacer"></span><button class="jk-btn ghost" data-swap>⇅</button></div>
     <textarea class="jk-area mono" data-b rows="9" dir="auto" spellcheck="false">${esc(B)}</textarea></div>
   </div>
   <div data-cards style="margin-top:12px"></div>
   <div class="jk-toolbar" style="margin-top:8px"><b>${fa('تفاوت','Diff')}</b></div>
   <div class="jk-out mono" data-diff dir="auto" style="white-space:pre;overflow:auto"></div>
   ${isMd?`<div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش نسخه B','Preview of B')}</b></div><div class="jk-md" data-mdprev dir="auto"></div>`:''}`);
 let result='';
 function norm(s,o){let x=s;if(o.ignoreCase)x=x.toLowerCase();if(o.ignoreWs)x=x.replace(/\s+/g,' ').trim();return x;}
 function run(){const o=optVals(body,[{k:'view'},{k:'kind'},{k:'ignoreWs'},{k:'ignoreCase'},{k:'context'}]);
  let a=$(body,'[data-a]').value,b=$(body,'[data-b]').value;
  if(o.kind==='json'){try{a=JSON.stringify(JSON.parse(a),null,2);}catch(e){}
   try{b=JSON.stringify(JSON.parse(b),null,2);}catch(e){}}
  const la=linesOf(a),lb=linesOf(b);
  const d=diffLines(la.map(x=>norm(x,o)),lb.map(x=>norm(x,o)));
  /* map back to original line text */
  let ia=0,ib=0;const rows=d.map(r=>{let orig=r.l;
   if(r.t===' '){orig=la[ia];ia++;ib++;}else if(r.t==='-'){orig=la[ia++];}else orig=lb[ib++];
   return{t:r.t,l:orig};});
  const add=rows.filter(r=>r.t==='+').length,del=rows.filter(r=>r.t==='-').length,
        same=rows.filter(r=>r.t===' ').length;
  result=rows.map(r=>r.t+' '+r.l).join('\n');
  const ctx=+o.context;let shown=rows;
  if(ctx<10)shown=rows.filter((r,i)=>r.t!==' '||rows.some((x,j)=>x.t!==' '&&Math.abs(j-i)<=ctx));
  const bg=t=>t==='+'?'background:#d9f2e2':t==='-'?'background:#fbe0dc':'';
  if(o.view==='split'&&!isJson){
   const left=[],right=[];let i=0;
   while(i<rows.length){if(rows[i].t===' '){left.push(rows[i]);right.push(rows[i]);i++;}
    else{const dels=[],adds=[];
     while(i<rows.length&&rows[i].t!==' '){(rows[i].t==='-'?dels:adds).push(rows[i]);i++;}
     const mx=Math.max(dels.length,adds.length);
     for(let k=0;k<mx;k++){left.push(dels[k]||{t:'~',l:''});right.push(adds[k]||{t:'~',l:''});}}}
   $(body,'[data-diff]').innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+
    [left,right].map(col=>'<div>'+col.map(r=>`<div style="${bg(r.t)};padding:1px 6px;min-height:1.4em">${esc(r.l)||' '}</div>`).join('')+'</div>').join('')+'</div>';
  }else $(body,'[data-diff]').innerHTML=shown.map(r=>
   `<div style="${bg(r.t)};padding:1px 6px">${esc(r.t+' '+r.l)||' '}</div>`).join('')||
   `<span class="jk-hint">${fa('تفاوتی نیست','No differences')}</span>`;
  $(body,'[data-cards]').innerHTML=cards([[fa('اضافه‌شده','Added'),'+'+fmtN(add,0)],
   [fa('حذف‌شده','Removed'),'−'+fmtN(del,0)],[fa('بدون تغییر','Unchanged'),fmtN(same,0)],
   [fa('شباهت','Similarity'),fmtN(same/Math.max(1,Math.max(la.length,lb.length))*100,0)+'٪']]);
  if(isMd)$(body,'[data-mdprev]').innerHTML=mdToHtml(b);
  ui.status('+'+add+' / −'+del+' '+fa('خط','lines'));}
 $$(body,'[data-a],[data-b]').forEach(e=>e.oninput=run);
 bindOpts(body,[{k:'view',t:'seg'},{k:'kind',t:'seg'},{k:'ignoreWs',t:'check'},{k:'ignoreCase',t:'check'},{k:'context',t:'range'}],run);
 $(body,'[data-swap]').onclick=()=>{const a=$(body,'[data-a]'),b=$(body,'[data-b]');
  const t=a.value;a.value=b.value;b.value=t;run();};
 bindActions(body,tool,()=>result,'diff');
 ui.onExport(()=>dlText(result,tool.id+'.diff'));ui.onSave(()=>copy(result));run();}

function findReplaceTool(body,tool){
 const ui=shell(body,tool,fa('متن','Text'),
  fa('متن رو بچسبون، چیزی که دنبالشی و جایگزینش رو بنویس؛ تطابق‌ها زنده دیده می‌شن.',
     'Paste text, type what to find and its replacement; matches highlight live.'),
  '',`<h3>${fa('پیدا و جایگزین','Find & replace')}</h3>
   ${optHtml({k:'find',t:'text',l:['پیدا کن','Find'],v:'Anjamino'})}
   ${optHtml({k:'repl',t:'text',l:['جایگزین','Replace with'],v:'انجامینو'})}
   ${optHtml({k:'regex',t:'check',l:['عبارت باقاعده (regex)','Regular expression'],v:false})}
   ${optHtml({k:'case',t:'check',l:['حساس به بزرگی حروف','Match case'],v:false})}
   ${optHtml({k:'word',t:'check',l:['فقط کلمه کامل','Whole word only'],v:false})}
   <button class="jk-btn primary block" data-a="replaceall">${fa('جایگزینی همه','Replace all')}</button>
   ${actionBtns()}`,
  `<div class="jk-toolbar"><b>${fa('متن','Text')}</b><span data-mcount class="jk-hint"></span></div>
   <textarea class="jk-area" data-in rows="10" dir="auto" spellcheck="false">Anjamino runs locally. Anjamino never uploads your text, and anjamino tools work offline.</textarea>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش تطابق‌ها','Match preview')}</b></div>
   <div class="jk-out" data-hl dir="auto"></div>`);
 const inp=$(body,'[data-in]');let result='';
 function makeRe(o){if(!o.find)return null;
  let pat=o.regex?o.find:o.find.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  if(o.word)pat='(?<![\\p{L}\\p{N}_])'+pat+'(?![\\p{L}\\p{N}_])';
  return new RegExp(pat,'g'+(o.case?'':'i')+(o.word?'u':''));}
 function run(){const o=optVals(body,[{k:'find'},{k:'repl'},{k:'regex'},{k:'case'},{k:'word'}]);
  try{const re=makeRe(o);const src=inp.value;
   if(!re){$(body,'[data-hl]').textContent=src;result=src;
    $(body,'[data-mcount]').textContent='';ui.status(fa('آماده','Ready'));return;}
   const matches=[...src.matchAll(re)];
   result=src.replace(re,o.regex?o.repl:o.repl.replace(/\$/g,'$$$$'));
   let html='',last=0;matches.slice(0,500).forEach(m=>{
    html+=esc(src.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';last=m.index+m[0].length;});
   html+=esc(src.slice(last));
   $(body,'[data-hl]').innerHTML=html.replace(/\n/g,'<br>');
   $(body,'[data-mcount]').textContent=fmtN(matches.length,0)+' '+fa('تطابق','matches');
   ui.status(fmtN(matches.length,0)+' '+fa('تطابق پیدا شد','matches found'));
  }catch(e){$(body,'[data-hl]').innerHTML=`<span class="jk-err">✕ ${esc(e.message)}</span>`;
   ui.status(fa('خطا: ','Error: ')+e.message);}}
 inp.oninput=run;
 bindOpts(body,[{k:'find'},{k:'repl'},{k:'regex',t:'check'},{k:'case',t:'check'},{k:'word',t:'check'}],run);
 $(body,'[data-a=replaceall]').onclick=()=>{inp.value=result;run();
  if(CTX&&CTX.toast)CTX.toast(fa('جایگزینی انجام شد','Replaced'));};
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

function fancyTool(body,tool,styleId){
 const ui=shell(body,tool,fa('متن','Text'),
  fa('متن رو بنویس و هر سبک رو با یک لمس کپی کن؛ همه‌جا چسبیده می‌شه.',
     'Type text and tap any style to copy it; it pastes anywhere.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>
   ${optHtml({k:'only',t:'check',l:['فقط همین سبک','Only this style'],v:!!styleId})}
   ${actionBtns()}`,
  `<div class="jk-toolbar"><b>${fa('متن تو','Your text')}</b></div>
   <input class="jk-input big" data-in dir="auto" value="Anjamino 123" maxlength="200">
   <div data-styles style="margin-top:12px"></div>`);
 const inp=$(body,'[data-in]');let result='';
 function run(){const only=$(body,'[data-o=only]').checked;
  const list=only&&styleId?FANCY.filter(f=>f[0]===styleId):FANCY;
  const src=inp.value||'Anjamino';
  result=(styleId?fancyById(styleId)[3](src):FANCY[0][3](src));
  $(body,'[data-styles]').innerHTML=list.map(([id,label,labelFa,fn])=>
   `<button type="button" class="jk-card" data-copy-style="${id}" style="justify-content:space-between">
     <span dir="auto" style="font-size:18px;word-break:break-all">${esc(fn(src))}</span>
     <small class="jk-hint">${esc(fa(labelFa,label))} · 📋</small></button>`).join('');
  $$(body,'[data-copy-style]').forEach(b=>b.onclick=()=>{
   const f=fancyById(b.dataset.copyStyle);result=f[3](src);copy(result);});
  ui.status(fmtN(list.length,0)+' '+fa('سبک','styles'));}
 inp.oninput=run;bindOpts(body,[{k:'only',t:'check'}],run);
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

function counterTool(body,tool,focus){
 const sample=fa('انجامینو روی همین دستگاه کار می‌کنه. متن تو هیچ‌جا آپلود نمی‌شه!\n\nاین یک پاراگراف دومه برای شمردن جمله‌ها، کلمه‌ها و زمان خواندن. ابزارهای متن انجامینو سریع و محلی‌ان.',
  'Anjamino runs on this device. Your text is never uploaded anywhere!\n\nThis is a second paragraph for counting sentences, words and reading time. Anjamino text tools are fast and local.');
 const opts=[{k:'wpm',t:'range',l:['سرعت خواندن (کلمه/دقیقه)','Reading speed (wpm)'],v:200,min:80,max:400,step:10},
  {k:'spm',t:'range',l:['سرعت گفتن (کلمه/دقیقه)','Speaking speed (wpm)'],v:130,min:60,max:220,step:5}];
 const ui=shell(body,tool,fa('متن','Text'),
  fa('بنویس یا بچسبون؛ همه شمارش‌ها زنده‌ان.','Type or paste; every count updates live.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>${optsHtml(opts)}${actionBtns()}`,
  `<div class="jk-toolbar"><b>${fa('متن','Text')}</b><span class="jk-spacer"></span>
    <button class="jk-btn ghost" data-a="file">📂 ${fa('فایل','File')}</button><input type="file" hidden data-file accept=".txt,.md,text/plain">
    <button class="jk-btn ghost" data-a="clear">${fa('پاک‌کردن','Clear')}</button></div>
   <textarea class="jk-area" data-in rows="9" dir="auto" spellcheck="false">${esc(sample)}</textarea>
   <div data-cards style="margin-top:12px"></div>
   <div data-freq style="margin-top:8px"></div>`);
 const inp=$(body,'[data-in]');let result='';
 function run(){const o=optVals(body,opts),st=textStats(inp.value,o.wpm,o.spm);
  const all={
   words:[fa('کلمه‌ها','Words'),fmtN(st.words,0)],unique:[fa('کلمه‌های یکتا','Unique words'),fmtN(st.unique,0)],
   chars:[fa('نویسه‌ها','Characters'),fmtN(st.chars,0)],noSpace:[fa('بدون فاصله','Without spaces'),fmtN(st.noSpace,0)],
   bytes:[fa('بایت (UTF-8)','Bytes (UTF-8)'),fmtN(st.bytes,0)],
   lines:[fa('خط‌ها','Lines'),fmtN(st.lines,0)],blank:[fa('خط‌های خالی','Blank lines'),fmtN(st.blank,0)],
   longest:[fa('بلندترین خط','Longest line'),fmtN(st.longest,0)+' '+fa('نویسه','chars')],
   paras:[fa('پاراگراف‌ها','Paragraphs'),fmtN(st.paras,0)],
   wordsPerPara:[fa('کلمه در هر پاراگراف','Words / paragraph'),fmtN(st.paras?st.words/st.paras:0,1)],
   sents:[fa('جمله‌ها','Sentences'),fmtN(st.sents,0)],
   avgSent:[fa('میانگین طول جمله','Avg sentence length'),fmtN(st.avgSent,1)+' '+fa('کلمه','words')],
   avgWord:[fa('میانگین طول کلمه','Avg word length'),fmtN(st.avgWord,1)+' '+fa('نویسه','chars')],
   read:[fa('زمان خواندن','Reading time'),durTxt(st.readMin)],
   speak:[fa('زمان گفتن','Speaking time'),durTxt(st.speakMin)],
   flesch:[fa('خوانایی (Flesch)','Readability (Flesch)'),fmtN(st.flesch,0)]};
  const order=focus.concat(Object.keys(all).filter(k=>!focus.includes(k)));
  const cardsEl=$(body,'[data-cards]');cardsEl.innerHTML=cards(order.map(k=>all[k]));
  const grid=cardsEl.querySelector('.jk-grid2');
  if(grid){grid.style.gridTemplateColumns='repeat(auto-fit,minmax(150px,1fr))';
   grid.querySelectorAll('.jk-card').forEach(c=>{c.style.minWidth='0';c.style.width='auto';
    const lab=c.querySelector('small');if(lab)lab.style.overflowWrap='anywhere';});}
  const top=st.freq.slice(0,8);
  $(body,'[data-freq]').innerHTML=top.length&&st.words>3?
   `<h3 style="font-size:13px;color:var(--ink-3)">${fa('پرکاربردترین کلمه‌ها','Most frequent words')}</h3>`+
   bars(top.map(([w,c])=>[w,c,fmtN(c,0)+' · '+fmtN(c/st.words*100,1)+'٪'])):'';
  result=order.map(k=>all[k][0]+': '+all[k][1]).join('\n');
  ui.status(fmtN(st.words,0)+' '+fa('کلمه','words')+' · '+fmtN(st.chars,0)+' '+fa('نویسه','chars')+' · '+durTxt(st.readMin));}
 inp.oninput=run;bindOpts(body,opts,run);
 $(body,'[data-a=clear]').onclick=()=>{inp.value='';run();inp.focus();};
 const fi=$(body,'[data-file]');$(body,'[data-a=file]').onclick=()=>fi.click();
 fi.onchange=async()=>{if(fi.files[0]){inp.value=await fi.files[0].text();run();}};
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

function analyzerTool(body,tool,kind){ /* duplicate words / repeated phrases */
 const sample=kind==='dup'
  ?'The quick brown fox jumps over the lazy dog. The dog was not amused, and the fox ran and ran.'
  :'Local tools are fast. Local tools are private. Fast and private tools win, because local tools are fast.';
 const opts=kind==='phrase'
  ?[{k:'n',t:'range',l:['طول عبارت (کلمه)','Phrase length (words)'],v:3,min:2,max:6},
    {k:'min',t:'range',l:['حداقل تکرار','Minimum repeats'],v:2,min:2,max:10}]
  :[{k:'min',t:'range',l:['حداقل تکرار','Minimum repeats'],v:2,min:2,max:10},
    {k:'stop',t:'check',l:['حذف کلمه‌های رایج','Skip common words'],v:true}];
 const STOP=new Set('the a an and or of to in is are was were be been it its this that with for on as at by from و در به از که این را با است برای'.split(' '));
 const ui=shell(body,tool,fa('متن','Text'),
  kind==='dup'?fa('کلمه‌های پرتکرار و دوبل‌های اشتباهی مثل «the the» رو پیدا کن.','Find overused words and accidental doubles like “the the”.')
   :fa('عبارت‌هایی که بیشتر از یک بار استفاده کردی رو پیدا کن.','Find phrases you used more than once.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>${optsHtml(opts)}${actionBtns()}`,
  `<div class="jk-toolbar"><b>${fa('متن','Text')}</b></div>
   <textarea class="jk-area" data-in rows="8" dir="auto" spellcheck="false">${esc(sample)}</textarea>
   <div data-cards style="margin-top:12px"></div><div data-out style="margin-top:8px"></div>`);
 const inp=$(body,'[data-in]');let result='';
 function run(){const o=optVals(body,opts);
  const words=wordsOf(inp.value).map(w=>w.toLowerCase());
  let rows=[],extra='';
  if(kind==='dup'){const freq=new Map();words.forEach(w=>freq.set(w,(freq.get(w)||0)+1));
   rows=[...freq.entries()].filter(([w,c])=>c>=o.min&&(!o.stop||!STOP.has(w)))
    .sort((a,b)=>b[1]-a[1]);
   const doubles=[];for(let i=1;i<words.length;i++)if(words[i]===words[i-1])doubles.push(words[i]+' '+words[i]);
   extra=doubles.length?`<p class="jk-err">⚠ ${fa('دوبل اشتباهی','Accidental doubles')}: ${esc([...new Set(doubles)].join('، '))}</p>`:'';
   $(body,'[data-cards]').innerHTML=cards([[fa('کل کلمه‌ها','Total words'),fmtN(words.length,0)],
    [fa('یکتا','Unique'),fmtN(freq.size,0)],[fa('تکراری','Repeated'),fmtN(rows.length,0)]]);
  }else{const n=+o.n,freq=new Map();
   for(let i=0;i+n<=words.length;i++){const p=words.slice(i,i+n).join(' ');
    freq.set(p,(freq.get(p)||0)+1);}
   rows=[...freq.entries()].filter(([,c])=>c>=o.min).sort((a,b)=>b[1]-a[1]);
   $(body,'[data-cards]').innerHTML=cards([[fa('کل کلمه‌ها','Total words'),fmtN(words.length,0)],
    [fa('عبارت تکراری','Repeated phrases'),fmtN(rows.length,0)]]);}
  result=rows.map(([w,c])=>w+' × '+c).join('\n');
  $(body,'[data-out]').innerHTML=extra+(rows.length
   ?bars(rows.slice(0,20).map(([w,c])=>[w,c,'× '+fmtN(c,0)]))
   :`<p class="jk-hint">${fa('چیزی تکرار نشده','Nothing repeated')}</p>`);
  ui.status(fmtN(rows.length,0)+' '+fa('مورد تکراری','repeated items'));}
 inp.oninput=run;bindOpts(body,opts,run);
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

/* ================= Text tool configs ================= */
const chk=(k,a,b,v)=>({k,t:'check',l:[a,b],v:!!v});
const segO=(k,a,b,v,options)=>({k,t:'seg',l:[a,b],v,options});
const selO=(k,a,b,v,options)=>({k,t:'select',l:[a,b],v,options});
const numO=(k,a,b,v,min,max)=>({k,t:'num',l:[a,b],v,min,max});
const txtO=(k,a,b,v,ph,dir)=>({k,t:'text',l:[a,b],v,ph,dir});
const pwdO=(k,a,b,v,ph)=>({k,t:'password',l:[a,b],v,ph});
const rngO=(k,a,b,v,min,max,step,unit)=>({k,t:'range',l:[a,b],v,min,max,step:step||1,unit:unit||''});
const TIP_LINE=['هر خط یک مورد؛ نتیجه زنده‌ست و می‌تونی روش اعمالش کنی.','One item per line; the result is live and can be applied back.'];
const TIP_EXTRACT=['متن رو بچسبون؛ همه موارد پیدا و فهرست می‌شن.','Paste text; every match is found and listed.'];
const TIP_CASE=['متن رو بنویس؛ تبدیل زنده انجام می‌شه.','Type text; conversion happens live.'];
function extractorCfg(kind,sample){const ex=EXTRACTORS[kind];
 return{tip:TIP_EXTRACT,sample,htmlOut:true,mono:false,
  opts:[chk('dedupe','حذف تکراری‌ها','Remove duplicates',true),
   chk('sort','مرتب‌سازی','Sort',false),chk('lower','حروف کوچک','Lowercase',false)],
  run:(s,o)=>{let found=[...s.matchAll(ex.re)].map(m=>ex.clean?ex.clean(m[0]):m[0]);
   if(kind==='phones')found=found.filter(x=>x.replace(/\D/g,'').length>=7);
   if(o.lower)found=found.map(x=>x.toLowerCase());
   const total=found.length;
   if(o.dedupe)found=[...new Set(found)];
   if(o.sort)found.sort((a,b)=>a.localeCompare(b));
   return{out:found.join('\n'),
    html:found.length?found.map(x=>`<div class="jk-card" style="justify-content:space-between"><span dir="auto" style="word-break:break-all">${esc(x)}</span><button class="jk-btn ghost" data-copy-one="${esc(x)}">📋</button></div>`).join('')
     :`<span class="jk-hint">${fa('چیزی پیدا نشد','Nothing found')}</span>`,
    stats:cards([[fa('پیدا شد','Found'),fmtN(total,0)],[fa('یکتا','Unique'),fmtN(found.length,0)]]),
    status:fmtN(found.length,0)+' '+fa('مورد','items')};},
  bind:(b)=>{b.addEventListener('click',e=>{const btn=e.target.closest('[data-copy-one]');
   if(btn)copy(btn.dataset.copyOne);});}};}
function caseCfg(kind,sample){return{tip:TIP_CASE,sample:sample||'Anjamino text tools',
 opts:[chk('perLine','هر خط جدا','Convert each line',false),
  ...(kind==='title'?[chk('minor','کلمه‌های کوچک وسط عنوان کوچک بمونن','Keep minor words lowercase',true)]:[])],
 run:(s,o)=>toCase(s,kind,o),apply:true};}
const LOREM_EN='lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const LOREM_FA='لورم ایپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ و با استفاده از طراحان گرافیک است چاپگرها و متون بلکه روزنامه و مجله در ستون و سطرآنچنان که لازم است و برای شرایط فعلی تکنولوژی مورد نیاز و کاربردهای متنوع با هدف بهبود ابزارهای کاربردی می باشد کتابهای زیادی در شصت و سه درصد گذشته حال و آینده شناخت فراوان جامعه و متخصصان را می طلبد'.split(' ');
function loremGen(o){const words=o.lang==='fa'?LOREM_FA:LOREM_EN;
 const pick=()=>words[Math.floor(Math.random()*words.length)];
 const sent=()=>{const n=6+Math.floor(Math.random()*9);const w=[];
  for(let i=0;i<n;i++)w.push(pick());
  if(o.start&&!loremGen.done){w.splice(0,2,...(o.lang==='fa'?['لورم','ایپسوم']:['Lorem','ipsum']));loremGen.done=true;}
  w[0]=w[0][0].toUpperCase()+w[0].slice(1);return w.join(' ')+'.';};
 loremGen.done=false;const count=clamp(Math.round(o.count)||3,1,200);
 if(o.unit==='words'){const w=[];for(let i=0;i<count;i++)w.push(pick());
  if(o.start){const head=(o.lang==='fa'?['لورم','ایپسوم']:['Lorem','ipsum']).slice(0,Math.min(2,count));
   w.splice(0,head.length,...head);}
  return w.join(' ');}
 if(o.unit==='sentences')return Array.from({length:count},sent).join(' ');
 return Array.from({length:count},()=>Array.from({length:3+Math.floor(Math.random()*4)},sent).join(' ')).join('\n\n');}

const TEXT_RENDER={
 'markdown-editor':(b,t)=>markdownTool(b,t,'editor'),
 'markdown-preview':(b,t)=>markdownTool(b,t,'preview'),
 'latex-editor':latexTool,
 'markdown-to-html':(b,t)=>markdownTool(b,t,'toHtml'),
 'markdown-toc':(b,t)=>markdownTool(b,t,'toc'),
 'markdown-link-extractor':(b,t)=>markdownTool(b,t,'links'),
 'markdown-formatter':(b,t)=>markdownTool(b,t,'format'),
 'html-to-markdown':(b,t)=>workbench(b,t,{tip:['HTML رو بچسبون؛ اول تمیز و امن می‌شه، بعد مارک‌داون می‌شه.','Paste HTML; it is sanitized, then converted to Markdown.'],
   sample:'<h1>Anjamino</h1><p>Local <strong>tools</strong> and <a href="https://example.com">links</a>.</p><ul><li>One</li><li>Two</li></ul>',
   ext:'md',apply:true,run:s=>htmlToMd(s),
   preview:(s,out)=>`<div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش','Preview')}</b></div><div class="jk-md" dir="auto">${mdToHtml(out)}</div>`}),
 'text-cleaner':(b,t)=>workbench(b,t,{tip:['متن به‌هم‌ریخته رو بچسبون و تمیزکاری‌ها رو انتخاب کن.','Paste messy text and pick the cleanups.'],
   sample:'  Hello   world  \n\nHello   world\n  anjamino\ttools  \n\n\nLocal first  ',
   opts:[chk('trim','حذف فاصله اول/آخر خط‌ها','Trim each line',true),
    chk('collapse','یکی‌کردن فاصله‌های اضافه','Collapse extra spaces',true),
    chk('empty','حذف خط‌های خالی','Remove empty lines',true),
    chk('dedupe','حذف خط‌های تکراری','Remove duplicate lines',false),
    chk('sort','مرتب‌سازی خط‌ها','Sort lines',false),
    chk('smart','نقل‌قول‌های خمیده به صاف','Smart quotes to straight',false)],
   apply:true,run:(s,o)=>{let ls=linesOf(s);
    if(o.trim)ls=ls.map(l=>l.trim());
    if(o.collapse)ls=ls.map(l=>l.replace(/[ \t\u00a0]+/g,' '));
    if(o.empty)ls=ls.filter(l=>l.trim());
    if(o.dedupe)ls=[...new Set(ls)];
    if(o.sort)ls.sort((x,y)=>x.localeCompare(y));
    let out=ls.join('\n');
    if(o.smart)out=out.replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
    return out;}}),
 'text-analyzer':(b,t)=>counterTool(b,t,['words','chars','sents','paras','read','flesch']),
 'word-counter':(b,t)=>counterTool(b,t,['words','unique','chars','avgWord']),
 'character-counter':(b,t)=>counterTool(b,t,['chars','noSpace','bytes','words']),
 'reading-time':(b,t)=>counterTool(b,t,['read','speak','words','sents']),
 'sentence-counter':(b,t)=>counterTool(b,t,['sents','avgSent','words','flesch']),
 'paragraph-counter':(b,t)=>counterTool(b,t,['paras','wordsPerPara','words','lines']),
 'line-counter':(b,t)=>counterTool(b,t,['lines','blank','longest','words']),
 'remove-duplicate-lines':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'apple\nbanana\napple\ncherry\nbanana',
   opts:[chk('case','حساس به بزرگی حروف','Case sensitive',false),
    chk('trimCmp','نادیده‌گرفتن فاصله‌های دور خط','Ignore surrounding spaces',true),
    chk('keepLast','نگه‌داشتن آخرین تکرار','Keep last occurrence',false)],
   apply:true,run:(s,o)=>{const seen=new Set(),ls=linesOf(s);
    const key=l=>{let x=o.trimCmp?l.trim():l;return o.case?x:x.toLowerCase();};
    const src=o.keepLast?[...ls].reverse():ls;
    const kept=src.filter(l=>{const k=key(l);if(seen.has(k))return false;seen.add(k);return true;});
    return{out:(o.keepLast?kept.reverse():kept).join('\n'),
     status:fmtN(ls.length-kept.length,0)+' '+fa('خط تکراری حذف شد','duplicate lines removed')};}}),
 'sort-lines':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'banana\nApple\ncherry 10\ncherry 2\ndate',
   opts:[segO('order','ترتیب','Order','asc',[['asc','الفبایی ↑','A → Z'],['desc','الفبایی ↓','Z → A'],['length','طول خط','By length'],['natural','طبیعی (عدددار)','Natural']]),
    chk('case','حساس به بزرگی حروف','Case sensitive',false),
    chk('dedupe','حذف تکراری‌ها','Remove duplicates',false),
    chk('emptyLast','خط‌های خالی آخر','Empty lines last',true)],
   apply:true,run:(s,o)=>{let ls=linesOf(s);
    if(o.dedupe)ls=[...new Set(ls)];
    const cmp=(x,y)=>{const a=o.case?x:x.toLowerCase(),c=o.case?y:y.toLowerCase();
     if(o.order==='length')return [...x].length-[...y].length||a.localeCompare(c);
     if(o.order==='natural')return a.localeCompare(c,undefined,{numeric:true});
     return a.localeCompare(c);};
    ls.sort(cmp);if(o.order==='desc')ls.reverse();
    if(o.emptyLast)ls=[...ls.filter(l=>l.trim()),...ls.filter(l=>!l.trim())];
    return ls.join('\n');}}),
 'reverse-lines':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'first\nsecond\nthird',
   opts:[chk('chars','برعکس‌کردن حروف هر خط هم','Also reverse characters',false)],
   apply:true,run:(s,o)=>linesOf(s).reverse()
     .map(l=>o.chars?[...l].reverse().join(''):l).join('\n')}),
 'remove-empty-lines':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'one\n\n   \ntwo\n\nthree',
   opts:[chk('ws','خط‌های فقط‌فاصله هم حذف بشن','Remove whitespace-only lines',true),
    chk('collapse','چند خط خالی پشت سر هم یکی بشه','Collapse runs to one blank',false)],
   apply:true,run:(s,o)=>{let ls=linesOf(s);
    if(o.collapse){const out=[];let blank=false;
     ls.forEach(l=>{if(!l.trim()){if(!blank)out.push('');blank=true;}else{out.push(l);blank=false;}});
     ls=out;}
    else ls=ls.filter(l=>o.ws?l.trim():l!=='');
    return ls.join('\n');}}),
 'extract-urls':(b,t)=>workbench(b,t,extractorCfg('urls','See https://anjamino.example/tools and www.example.com/path, or mail me.')),
 'extract-emails':(b,t)=>workbench(b,t,extractorCfg('emails','Contact hi@example.com or support@anjamino.example for help. hi@example.com again.')),
 'extract-hashtags':(b,t)=>workbench(b,t,extractorCfg('hashtags','Local tools #Anjamino #privacy #انجامینو rock #Anjamino')),
 'extract-mentions':(b,t)=>workbench(b,t,extractorCfg('mentions','Thanks @anjamino and @mamadeve — cc @anjamino')),
 'extract-numbers':(b,t)=>workbench(b,t,extractorCfg('numbers','Order 42 costs 1,250.50 with 15% off, total 3 items.')),
 'extract-phone-numbers':(b,t)=>workbench(b,t,extractorCfg('phones','Call +98 912 345 6789 or (021) 1234-5678 tomorrow.')),
 'case-converter':(b,t)=>workbench(b,t,{tip:TIP_CASE,sample:'Anjamino text tools rock',
   opts:[selO('kind','حالت','Case','title',[['upper','UPPER','UPPER'],['lower','lower','lower'],['title','Title Case','Title Case'],
     ['sentence','Sentence case','Sentence case'],['camel','camelCase','camelCase'],['pascal','PascalCase','PascalCase'],
     ['snake','snake_case','snake_case'],['constant','CONSTANT_CASE','CONSTANT_CASE'],['kebab','kebab-case','kebab-case'],
     ['dot','dot.case','dot.case'],['path','path/case','path/case'],['train','Train-Case','Train-Case'],
     ['toggle','tOGGLE','tOGGLE'],['alternating','aLtErNaTiNg','aLtErNaTiNg']]),
    chk('perLine','هر خط جدا','Convert each line',false),chk('minor','کلمه‌های کوچک عنوان','Minor words lowercase',true)],
   apply:true,run:(s,o)=>toCase(s,o.kind,o)}),
 'camel-case':(b,t)=>workbench(b,t,caseCfg('camel')),
 'pascal-case':(b,t)=>workbench(b,t,caseCfg('pascal')),
 'snake-case':(b,t)=>workbench(b,t,caseCfg('snake')),
 'kebab-case':(b,t)=>workbench(b,t,caseCfg('kebab')),
 'constant-case':(b,t)=>workbench(b,t,caseCfg('constant')),
 'dot-case':(b,t)=>workbench(b,t,caseCfg('dot')),
 'path-case':(b,t)=>workbench(b,t,caseCfg('path')),
 'lowercase':(b,t)=>workbench(b,t,caseCfg('lower','Anjamino TEXT Tools')),
 'uppercase':(b,t)=>workbench(b,t,caseCfg('upper')),
 'title-case':(b,t)=>workbench(b,t,caseCfg('title','the quick brown fox and the lazy dog')),
 'sentence-case':(b,t)=>workbench(b,t,caseCfg('sentence','HELLO WORLD. THIS IS ANJAMINO')),
 'slug-generator':(b,t)=>workbench(b,t,{tip:['عنوان رو بنویس؛ اسلاگ تمیز برای URL بساز.','Type a title; get a clean URL slug.'],
   sample:'Anjamino Tools — Local & Private!',mono:true,
   opts:[segO('sep','جداکننده','Separator','-',[['-','-','-'],['_','_','_']]),
    chk('keepFa','حروف فارسی بمونن','Keep Persian letters',false),
    rngO('max','حداکثر طول (۰ = بدون حد)','Max length (0 = none)',0,0,120)],
   run:(s,o)=>linesOf(s).map(l=>slugify(l,o)).join('\n')}),
 'lorem-ipsum':(b,t)=>formbench(b,t,{tip:['متن جایگزین برای طراحی و تست بساز.','Generate placeholder text for design and tests.'],
   regen:true,outDir:'auto',
   opts:[segO('unit','واحد','Unit','paras',[['paras','پاراگراف','Paragraphs'],['sentences','جمله','Sentences'],['words','کلمه','Words']]),
    rngO('count','تعداد','Count',3,1,50),
    segO('lang','زبان','Language','en',[['en','English','English'],['fa','فارسی','Persian']]),
    chk('start','شروع با Lorem ipsum','Start with Lorem ipsum',true)],
   run:o=>{const out=loremGen(o);const st=textStats(out);
    return{out,cards:[[fa('کلمه‌ها','Words'),fmtN(st.words,0)],[fa('نویسه‌ها','Characters'),fmtN(st.chars,0)]]};}}),
 'text-diff':(b,t)=>diffTool(b,t,'text'),
 'markdown-diff':(b,t)=>diffTool(b,t,'md'),
 'find-replace':findReplaceTool,
 'line-numbers':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'alpha\nbeta\ngamma',
   opts:[segO('mode','حالت','Mode','add',[['add','اضافه‌کردن شماره','Add numbers'],['remove','حذف شماره‌ها','Remove numbers']]),
    numO('start','شروع از','Start at',1,0,9999),
    selO('sep','جداکننده','Separator','. ',[['. ','. ','. '],[') ',') ',') '],[': ',': ',': '],['\t','Tab','Tab']]),
    chk('pad','صفر اول شماره‌ها','Zero-pad numbers',false),
    chk('skipEmpty','خط خالی شماره نخوره','Skip empty lines',true)],
   apply:true,run:(s,o)=>{const ls=linesOf(s);
    if(o.mode==='remove')return ls.map(l=>l.replace(/^\s*\d+\s*[.):\t]\s?/,'')).join('\n');
    const width=String(o.start+ls.length).length;let n=o.start;
    return ls.map(l=>{if(o.skipEmpty&&!l.trim())return l;
     const num=o.pad?String(n).padStart(width,'0'):String(n);n++;
     return num+(o.sep==='\\t'?'\t':o.sep)+l;}).join('\n');}}),
 'whitespace-visualizer':(b,t)=>workbench(b,t,{tip:['تب، فاصله نشکن و نویسه‌های نامرئی رو آشکار کن.','Reveal tabs, NBSPs and invisible characters.'],
   sample:'a b\tc\u00a0d\u200ce\nsecond  line',htmlOut:true,
   opts:[chk('spaces','نمایش فاصله‌ها (·)','Show spaces (·)',true),
    chk('tabs','نمایش تب‌ها (⇥)','Show tabs (⇥)',true),
    chk('marks','نمایش پایان خط (⏎)','Show line ends (⏎)',true)],
   run:(s,o)=>{const counts={space:(s.match(/ /g)||[]).length,tab:(s.match(/\t/g)||[]).length,
     nbsp:(s.match(/\u00a0/g)||[]).length,zwnj:(s.match(/\u200c/g)||[]).length,
     zwsp:(s.match(/\u200b/g)||[]).length,nl:(s.match(/\n/g)||[]).length};
    let vis=esc(s);
    if(o.spaces)vis=vis.replace(/ /g,'<span style="color:#3554f5">·</span>');
    if(o.tabs)vis=vis.replace(/\t/g,'<span style="color:#d4291b">⇥</span>');
    vis=vis.replace(/\u00a0/g,'<mark>␣</mark>').replace(/\u200c/g,'<mark>‹ZWNJ›</mark>')
     .replace(/\u200b/g,'<mark>‹ZWSP›</mark>');
    if(o.marks)vis=vis.replace(/\n/g,'<span style="color:#12804a">⏎</span>\n');
    return{out:s,html:vis.replace(/\n/g,'<br>'),
     stats:cards([[fa('فاصله','Spaces'),fmtN(counts.space,0)],[fa('تب','Tabs'),fmtN(counts.tab,0)],
      ['NBSP',fmtN(counts.nbsp,0)],['ZWNJ',fmtN(counts.zwnj,0)],
      ['ZWSP',fmtN(counts.zwsp,0)],[fa('خط جدید','Newlines'),fmtN(counts.nl,0)]])};}}),
 'duplicate-word-finder':(b,t)=>analyzerTool(b,t,'dup'),
 'repeated-phrase-finder':(b,t)=>analyzerTool(b,t,'phrase'),
 'shuffle-lines':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'one\ntwo\nthree\nfour\nfive',
   rerunLabel:['دوباره قاطی کن','Shuffle again'],apply:true,
   opts:[chk('keepFirst','خط اول ثابت بمونه','Keep first line fixed',false),
    chk('dedupe','حذف تکراری‌ها','Remove duplicates',false)],
   run:(s,o)=>{let ls=linesOf(s);if(o.dedupe)ls=[...new Set(ls)];
    const head=o.keepFirst&&ls.length?[ls[0]]:[],rest=o.keepFirst?ls.slice(1):ls;
    for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));
     [rest[i],rest[j]]=[rest[j],rest[i]];}
    return head.concat(rest).join('\n');}}),
 'trim-whitespace':(b,t)=>workbench(b,t,{tip:TIP_LINE,sample:'   hello   \n\tworld  ',
   opts:[segO('where','کجا','Where','both',[['both','دو طرف','Both ends'],['start','شروع خط','Line start'],['end','پایان خط','Line end']]),
    chk('doc','اول و آخر کل متن هم','Also trim whole text',true)],
   apply:true,run:(s,o)=>{let out=linesOf(s).map(l=>
     o.where==='start'?l.replace(/^\s+/,''):o.where==='end'?l.replace(/\s+$/,''):l.trim()).join('\n');
    return o.doc?out.trim():out;}}),
 'remove-extra-spaces':(b,t)=>workbench(b,t,{tip:['فاصله‌های پشت سر هم یکی می‌شن.','Runs of spaces collapse into one.'],
   sample:'hello    world   from\t\tAnjamino',
   opts:[chk('tabs','تب‌ها هم فاصله بشن','Tabs become spaces',true),
    chk('nbsp','فاصله نشکن هم معمولی بشه','NBSP becomes space',true),
    chk('blankLines','خط‌های خالی اضافه حذف بشن','Collapse blank lines',false)],
   apply:true,run:(s,o)=>{let out=s;if(o.nbsp)out=out.replace(/\u00a0/g,' ');
    out=out.replace(o.tabs?/[ \t]{2,}/g:/ {2,}/g,' ');
    if(o.blankLines)out=out.replace(/\n{3,}/g,'\n\n');
    return out;}}),
 'strip-html-tags':(b,t)=>workbench(b,t,{tip:['از HTML متن ساده دربیار.','Get plain text from HTML markup.'],
   sample:'<h1>Title</h1><p>Hello <b>world</b>.<br>Second line.</p><script>alert(1)<\/script>',
   opts:[chk('breaks','شکست خط‌ها حفظ بشن','Keep line breaks',true),
    chk('links','آدرس لینک‌ها بمونه','Keep link URLs',false)],
   run:(s,o)=>{let x=String(s).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'');
    if(o.links)x=x.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,'$2 ($1)');
    if(o.breaks)x=x.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|h[1-6]|li|tr)>/gi,'\n');
    x=x.replace(/<[^>]+>/g,'');
    const ta=document.createElement('textarea');ta.innerHTML=x;
    return ta.value.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();}}),
 'smart-quotes':(b,t)=>workbench(b,t,{tip:['نقل‌قول‌های خمیده رو صاف کن یا برعکس.','Straighten curly quotes, or curl straight ones.'],
   sample:'“Hello,” she said. ‘It’s Anjamino.’',
   opts:[segO('dir','جهت','Direction','straight',[['straight','خمیده ← صاف','Curly → straight'],['smart','صاف ← خمیده','Straight → curly']])],
   apply:true,run:(s,o)=>o.dir==='straight'
     ?s.replace(/[“”«»]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/[—–]/g,'-')
     :s.replace(/"([^"]*)"/g,'“$1”').replace(/(\w)'(\w)/g,'$1’$2').replace(/'([^']*)'/g,'‘$1’')
       .replace(/\.\.\./g,'…').replace(/--/g,'—')}),
 'fancy-text-generator':(b,t)=>fancyTool(b,t,null),
 'bold-text-generator':(b,t)=>fancyTool(b,t,'bold'),
 'italic-text-generator':(b,t)=>fancyTool(b,t,'italic'),
 'cursive-text-generator':(b,t)=>fancyTool(b,t,'script'),
 'strikethrough-text':(b,t)=>fancyTool(b,t,'strike'),
 'upside-down-text':(b,t)=>fancyTool(b,t,'upside'),
 'small-caps-text':(b,t)=>fancyTool(b,t,'smallCaps'),
 'bubble-text':(b,t)=>fancyTool(b,t,'circled'),
 'fancy-to-plain-text':(b,t)=>workbench(b,t,{tip:['متن سبک‌دار یونیکد رو به حروف معمولی برگردون.','Turn Unicode-styled text back into normal letters.'],
   sample:'𝐀𝐧𝐣𝐚𝐦𝐢𝐧𝐨 ⒯⒪⒪⒧⒮ sᴍᴀʟʟ',apply:true,run:s=>fancyToPlain(s)}),
};

/* ================= developer engines ================= */
const parseJson=s=>{try{return JSON.parse(s);}catch(e){
 throw new Error(fa('JSON معتبر نیست: ','Invalid JSON: ')+e.message);}};
const sortKeysDeep=(v,arrays)=>{if(Array.isArray(v))return v.map(x=>sortKeysDeep(x,arrays));
 if(v&&typeof v==='object'){const o={};Object.keys(v).sort().forEach(k=>o[k]=sortKeysDeep(v[k],arrays));return o;}
 return v;};
function flattenJson(v,sep,prefix,out){out=out||{};prefix=prefix||'';
 if(v&&typeof v==='object'&&Object.keys(v).length){
  Object.entries(v).forEach(([k,val])=>flattenJson(val,sep,prefix?prefix+sep+k:k,out));}
 else out[prefix]=v;return out;}
function unflattenJson(flat,sep){const root={};
 for(const[path,val]of Object.entries(flat)){const parts=path.split(sep);let cur=root;
  parts.forEach((p,i)=>{if(i===parts.length-1)cur[p]=val;
   else{cur[p]=cur[p]??(/^\d+$/.test(parts[i+1])?[]:{});cur=cur[p];}});}
 return root;}
function jsonPathQuery(root,path){
 const tokens=[];let s=String(path).trim();if(!s.startsWith('$'))throw new Error(fa('مسیر باید با $ شروع بشه','Path must start with $'));
 s=s.slice(1);
 while(s.length){let m;
  if(m=s.match(/^\.\.([A-Za-z_$][\w$]*|\*)/)){tokens.push({t:'deep',k:m[1]});s=s.slice(m[0].length);}
  else if(m=s.match(/^\.([A-Za-z_$][\w$]*|\*)/)){tokens.push({t:'key',k:m[1]});s=s.slice(m[0].length);}
  else if(m=s.match(/^\[\s*'([^']*)'\s*\]/)||s.match(/^\[\s*"([^"]*)"\s*\]/)){tokens.push({t:'key',k:m[1]});s=s.slice(m[0].length);}
  else if(m=s.match(/^\[\s*(-?\d+)\s*\]/)){tokens.push({t:'idx',k:+m[1]});s=s.slice(m[0].length);}
  else if(m=s.match(/^\[\s*\*\s*\]/)){tokens.push({t:'wild'});s=s.slice(m[0].length);}
  else if(m=s.match(/^\[\?\(@\.?([\w$.]*)\s*(==|!=|>=|<=|>|<|=~)?\s*([^)]*)\)\]/)){
   tokens.push({t:'filter',k:m[1],op:m[2]||'exists',v:m[3].trim()});s=s.slice(m[0].length);}
  else if(m=s.match(/^\[\s*(-?\d*)\s*:\s*(-?\d*)\s*\]/)){tokens.push({t:'slice',a:m[1],b:m[2]});s=s.slice(m[0].length);}
  else throw new Error(fa('بخش نامعتبر در مسیر: ','Bad path segment: ')+s.slice(0,20));}
 let cur=[root];
 const deep=(v,k,out)=>{if(v&&typeof v==='object'){
   if(k==='*'||k in v)out.push(k==='*'?v:v[k]);
   Object.values(v).forEach(x=>deep(x,k,out));}};
 for(const tk of tokens){const next=[];
  for(const v of cur){
   if(tk.t==='key'){if(tk.k==='*'&&v&&typeof v==='object')next.push(...Object.values(v));
    else if(v&&typeof v==='object'&&tk.k in v)next.push(v[tk.k]);}
   else if(tk.t==='idx'){if(Array.isArray(v)){const i=tk.k<0?v.length+tk.k:tk.k;
     if(i>=0&&i<v.length)next.push(v[i]);}}
   else if(tk.t==='wild'){if(v&&typeof v==='object')next.push(...Object.values(v));}
   else if(tk.t==='deep')deep(v,tk.k,next);
   else if(tk.t==='slice'){if(Array.isArray(v))next.push(...v.slice(
     tk.a===''?undefined:+tk.a,tk.b===''?undefined:+tk.b));}
   else if(tk.t==='filter'){const arr=Array.isArray(v)?v:[v];
    arr.forEach(item=>{let val=item;
     if(tk.k)for(const p of tk.k.split('.'))val=val==null?undefined:val[p];
     let target=tk.v;try{target=JSON.parse(tk.v);}catch(e){target=tk.v.replace(/^['"]|['"]$/g,'');}
     const ok=tk.op==='exists'?val!==undefined:tk.op==='=='?val==target:tk.op==='!='?val!=target
      :tk.op==='>'?val>target:tk.op==='<'?val<target:tk.op==='>='?val>=target:tk.op==='<='?val<=target
      :new RegExp(String(target)).test(String(val));
     if(ok)next.push(item);});}}
  cur=next;}
 return cur;}
function jsonToTs(v,rootName,opts){opts=opts||{};const defs=new Map();let counter=0;
 const typeName=base=>{let n=base.replace(/[^\w]/g,'')||'Item';
  n=n[0].toUpperCase()+n.slice(1);if(n.endsWith('s')&&n.length>1)n=n.slice(0,-1);
  let cand=n,i=2;while(defs.has(cand)&&defs.get(cand)!==null)cand=n+(i++);return cand;};
 function infer(val,name){
  if(val===null)return 'null';
  if(Array.isArray(val)){if(!val.length)return 'unknown[]';
   const types=[...new Set(val.map(x=>infer(x,name)))];
   return (types.length>1?'('+types.join(' | ')+')':types[0])+'[]';}
  if(typeof val==='object'){
   const keys=Object.keys(val);
   const fields=keys.map(k=>{
    const optional=opts.optional&&name&&Array.isArray(opts._siblings)
      &&opts._siblings.some(s=>s&&typeof s==='object'&&!(k in s));
    const t=infer(val[k],k);
    const key=/^[A-Za-z_$][\w$]*$/.test(k)?k:JSON.stringify(k);
    return `  ${opts.readonly?'readonly ':''}${key}${optional?'?':''}: ${t};`;});
   const iname=typeName(name||rootName);
   defs.set(iname,`interface ${iname} {\n${fields.join('\n')}\n}`);
   return iname;}
  return typeof val;}
 let rootType;
 if(Array.isArray(v)&&v.length&&v.every(x=>x&&typeof x==='object'&&!Array.isArray(x))){
  opts._siblings=v;rootType=infer(v[0],rootName)+'[]';}
 else rootType=infer(v,rootName);
 const body=[...defs.values()].reverse().join('\n\n');
 return body+(defs.has(rootName)?'':`\n\ntype ${rootName} = ${rootType};`)+'\n';}

/* YAML subset: maps, lists, flow, block scalars, anchors */
function yamlScalar(s){s=s.trim();
 if(s===''||s==='~'||/^null$/i.test(s))return null;
 if(/^true$/i.test(s))return true;if(/^false$/i.test(s))return false;
 if(/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s))return parseFloat(s);
 if(/^0x[0-9a-f]+$/i.test(s))return parseInt(s,16);
 if(s.startsWith('"')&&s.endsWith('"')){try{return JSON.parse(s);}catch(e){return s.slice(1,-1);}}
 if(s.startsWith("'")&&s.endsWith("'"))return s.slice(1,-1).replace(/''/g,"'");
 if(s.startsWith('[')||s.startsWith('{'))return yamlFlow(s);
 return s;}
function yamlFlow(s){let i=0;
 const skip=()=>{while(i<s.length&&/\s/.test(s[i]))i++;};
 function parse(){skip();
  if(s[i]==='['){i++;const arr=[];skip();
   if(s[i]===']'){i++;return arr;}
   while(i<s.length){arr.push(parse());skip();
    if(s[i]===','){i++;continue;}if(s[i]===']'){i++;break;}}
   return arr;}
  if(s[i]==='{'){i++;const o={};skip();
   if(s[i]==='}'){i++;return o;}
   while(i<s.length){skip();let key='';
    if(s[i]==='"'||s[i]==="'"){const q=s[i++];while(i<s.length&&s[i]!==q)key+=s[i++];i++;}
    else while(i<s.length&&s[i]!==':'&&s[i]!==',')key+=s[i++];
    skip();if(s[i]===':')i++;o[key.trim()]=parse();skip();
    if(s[i]===','){i++;continue;}if(s[i]==='}'){i++;break;}}
   return o;}
  if(s[i]==='"'||s[i]==="'"){const q=s[i];let j=i+1;
   while(j<s.length&&s[j]!==q)j++;const raw=s.slice(i,j+1);i=j+1;return yamlScalar(raw);}
  let j=i;while(j<s.length&&s[j]!==','&&s[j]!==']'&&s[j]!=='}')j++;
  const raw=s.slice(i,j);i=j;return yamlScalar(raw);}
 return parse();}
function parseYaml(src){
 const rawLines=linesOf(src).filter(l=>!/^\s*#/.test(l)&&l.trim()!=='---'&&l.trim()!=='...');
 const anchors={};
 const items=[];let i=0;
 while(i<rawLines.length){const l=rawLines[i];
  if(!l.trim()){i++;continue;}
  const indent=l.match(/^ */)[0].length,content=l.trim();
  const block=content.match(/^([^:]+):\s*([|>])[-+]?\s*$/);
  if(block){const buf=[];i++;
   while(i<rawLines.length){const nl=rawLines[i];
    if(nl.trim()&&nl.match(/^ */)[0].length<=indent)break;
    buf.push(nl.slice(indent+2));i++;}
   items.push({indent,content:block[1].trim()+': '+JSON.stringify(
     block[2]==='|'?buf.join('\n'):buf.join(' ').replace(/\s+/g,' '))});
   continue;}
  items.push({indent,content});i++;}
 let pos=0;
 function parseBlock(indent){
  if(pos>=items.length||items[pos].indent<indent)return null;
  if(items[pos].content.startsWith('- ')||items[pos].content==='-'){
   const arr=[];
   while(pos<items.length&&items[pos].indent===indent&&
     (items[pos].content.startsWith('- ')||items[pos].content==='-')){
    const rest=items[pos].content.slice(1).trim();
    if(!rest){pos++;arr.push(parseBlock(indent+1));}
    else if(/^[^:\s][^:]*:(\s|$)/.test(rest)&&!rest.startsWith('"')&&!rest.startsWith("'")){
     items[pos]={indent:indent+2,content:rest};
     arr.push(parseBlock(indent+2));}
    else{arr.push(scalarWithAnchor(rest));pos++;}}
   return arr;}
  if(/^[^:\s][^:]*:(\s|$)/.test(items[pos].content)){
   const obj={};
   while(pos<items.length&&items[pos].indent===indent&&
     /^[^:\s][^:]*:(\s|$)/.test(items[pos].content)){
    const m=items[pos].content.match(/^([^:]+):\s*(.*)$/);
    const key=String(yamlScalar(m[1].trim())),rest=m[2].trim();pos++;
    if(rest)obj[key]=scalarWithAnchor(rest);
    else if(pos<items.length&&items[pos].indent>indent)obj[key]=parseBlock(items[pos].indent);
    else if(pos<items.length&&items[pos].indent===indent&&items[pos].content.startsWith('-'))
     obj[key]=parseBlock(indent);
    else obj[key]=null;}
   return obj;}
  const v=scalarWithAnchor(items[pos].content);pos++;return v;}
 function scalarWithAnchor(s){
  const am=s.match(/^&([\w-]+)\s+(.*)$/);if(am){const v=yamlScalar(am[2]);anchors[am[1]]=v;return v;}
  if(s.startsWith('*'))return anchors[s.slice(1)]??null;
  return yamlScalar(s);}
 if(!items.length)return null;
 const out=parseBlock(items[0].indent);
 if(pos<items.length)throw new Error(fa('YAML نامعتبر نزدیک: ','Invalid YAML near: ')+items[pos].content);
 return out;}
function toYaml(v,indent){indent=indent||0;const pad=' '.repeat(indent);
 const scalar=x=>x===null?'null':typeof x==='string'
   ?(/[:#\n]|^\s|\s$|^[-?:,[\]{}#&*!|>'"%@`]/.test(x)||x===''||/^(true|false|null|~)$/i.test(x)||/^[-+]?[\d.]+$/.test(x)
     ?JSON.stringify(x):x):String(x);
 if(v===null||typeof v!=='object')return scalar(v);
 if(Array.isArray(v)){if(!v.length)return '[]';
  return v.map(x=>x&&typeof x==='object'
   ?pad+'- '+(Array.isArray(x)?'\n'+toYaml(x,indent+2):toYaml(x,indent+2).trimStart().replace(/\n/g,'\n'))
   :pad+'- '+scalar(x)).join('\n');}
 const keys=Object.keys(v);if(!keys.length)return '{}';
 return keys.map(k=>{const val=v[k];
  return val&&typeof val==='object'
   ?pad+k+':'+(Array.isArray(val)&&val.length?'\n'+toYaml(val,indent):'\n'+toYaml(val,indent+2))
   :pad+k+': '+scalar(val);}).join('\n');}

/* XML / SQL / HTML / CSS */
function xmlParse(s){if(typeof DOMParser==='undefined')return null;
 const doc=new DOMParser().parseFromString(s,'text/xml');
 const err=doc.querySelector('parsererror');
 if(err)throw new Error(err.textContent.replace(/\s+/g,' ').trim().slice(0,300));
 return doc;}
function xmlFormat(s,indent){xmlParse(s);
 const tokens=String(s).replace(/>\s+</g,'><').match(/<[^>]+>|[^<]+/g)||[];
 let depth=0;const out=[];
 for(const tk of tokens){const t=tk.trim();if(!t)continue;
  if(/^<\?/.test(t)||/^<!--/.test(t)||/^<!DOCTYPE/i.test(t)){out.push(' '.repeat(depth*indent)+t);continue;}
  if(/^<\//.test(t)){depth=Math.max(0,depth-1);out.push(' '.repeat(depth*indent)+t);continue;}
  const selfClose=/\/>$/.test(t),open=/^<[\w:.-]+(\s[^>]*)?>$/.test(t);
  out.push(' '.repeat(depth*indent)+t);
  if(open&&!selfClose)depth++;}
 /* join <tag>text</tag> onto one line */
 return out.join('\n').replace(/(<[\w:.-]+[^>]*>)\n\s*([^<\n]+)\n\s*(<\/[\w:.-]+>)/g,'$1$2$3');}
const sqlMinify=s=>String(s)
 .replace(/--[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,'')
 .replace(/\s+/g,' ').replace(/\s*([(),;=<>])\s*/g,'$1').trim().replace(/;$/,'')+';';
function sqlFormat(s,o){o=o||{};const KW=('SELECT FROM WHERE JOIN LEFT RIGHT INNER OUTER FULL CROSS ON GROUP BY ORDER HAVING LIMIT OFFSET INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD PRIMARY KEY NOT NULL DEFAULT AS AND OR IN IS LIKE BETWEEN EXISTS CASE WHEN THEN ELSE END UNION ALL DISTINCT COUNT SUM AVG MAX MIN').split(' ');
 let x=String(s).replace(/\s+/g,' ').trim();
 const strings=[];x=x.replace(/'([^']|'')*'/g,m=>{strings.push(m);return '\u0003'+(strings.length-1)+'\u0003';});
 x=x.replace(/\b([A-Za-z_]+)\b/g,(m,w)=>KW.includes(w.toUpperCase())
   ?(o.kwCase==='lower'?w.toLowerCase():w.toUpperCase()):w);
 x=x.replace(/\s*,\s*/g,',\n  ')
  .replace(/\b(FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|VALUES|SET|UNION ALL|UNION)\b/g,'\n$1')
  .replace(/\b((?:LEFT|RIGHT|INNER|OUTER|FULL|CROSS)?\s*JOIN)\b/g,'\n$1')
  .replace(/\b(AND|OR)\b/g,'\n  $1');
 x=x.replace(/\u0003(\d+)\u0003/g,(m,i)=>strings[+i]);
 return x.split('\n').map(l=>l.trimEnd()).join('\n').trim().replace(/;?$/,';');}
function htmlFormat(s,indent){indent=indent||2;
 const VOID=new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
 const tokens=String(s).replace(/>\s+</g,'><').match(/<!--[\s\S]*?-->|<[^>]+>|[^<]+/g)||[];
 let depth=0;const out=[];
 for(const tk of tokens){const t=tk.trim();if(!t)continue;
  const close=t.match(/^<\/([\w-]+)/),open=t.match(/^<([\w-]+)/);
  if(close){depth=Math.max(0,depth-1);out.push(' '.repeat(depth*indent)+t);continue;}
  out.push(' '.repeat(depth*indent)+t);
  if(open&&!VOID.has(open[1].toLowerCase())&&!/\/>$/.test(t)&&!/^<!/.test(t))depth++;}
 return out.join('\n').replace(/(<[\w:.-]+[^>]*>)\n\s*([^<\n]+)\n\s*(<\/[\w:.-]+>)/g,'$1$2$3');}
function htmlMinify(s,o){o=o||{};let x=String(s);
 if(o.comments!==false)x=x.replace(/<!--(?!\[if)[\s\S]*?-->/g,'');
 const keep=[];x=x.replace(/<(pre|textarea|script|style)[\s\S]*?<\/\1>/gi,m=>{keep.push(m);return '\u0004'+(keep.length-1)+'\u0004';});
 x=x.replace(/>\s+</g,'><').replace(/\s{2,}/g,' ').trim();
 return x.replace(/\u0004(\d+)\u0004/g,(m,i)=>keep[+i]);}
function cssFormat(s,indent){indent=' '.repeat(indent||2);
 let x=String(s).replace(/\s+/g,' ').replace(/\s*([{}:;,>])\s*/g,'$1').trim();
 let depth=0;const out=[];
 x.split(/([{};])/).forEach(part=>{part=part.trim();if(!part)return;
  if(part==='}'){depth=Math.max(0,depth-1);out.push(indent.repeat(depth)+'}');}
  else if(part==='{'){out[out.length-1]+=' {';depth++;}
  else if(part===';'){out[out.length-1]+=';';}
  else out.push(indent.repeat(depth)+part.replace(/:/,': '));});
 return out.join('\n');}
const cssMinify=s=>String(s).replace(/\/\*[\s\S]*?\*\//g,'')
 .replace(/\s+/g,' ').replace(/\s*([{}:;,>~+])\s*/g,'$1').replace(/;}/g,'}')
 .replace(/\b0(px|em|rem|%|s|ms)\b/g,'0').trim();
function parseCsv(text,delim){delim=delim||',';const rows=[];let row=[],cur='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
  else if(c==='"')q=true;else if(c===delim){row.push(cur);cur='';}
  else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur='';}
  else if(c!=='\r')cur+=c;}
 if(cur!==''||row.length){row.push(cur);rows.push(row);}
 return rows.filter(r=>r.some(c=>c!==''));}
const sqlVal=v=>v===null||v===undefined||v===''? 'NULL'
 :typeof v==='number'||typeof v==='boolean'?String(v)
 :/^[-+]?\d+(\.\d+)?$/.test(String(v).trim())?String(v).trim()
 :"'"+String(v).replace(/'/g,"''")+"'";
function rowsToInsert(table,cols,rows,o){o=o||{};
 const q=o.dialect==='mysql'?'`':'"';
 const head=`INSERT INTO ${q}${table}${q} (${cols.map(c=>q+c+q).join(', ')}) VALUES`;
 const vals=rows.map(r=>'  ('+r.map(sqlVal).join(', ')+')');
 if(o.batch)return head+'\n'+vals.join(',\n')+';';
 return vals.map(v=>head+'\n'+v+';').join('\n');}

/* encoders */
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Enc(bytes){let bits=0,val=0,out='';
 for(const b of bytes){val=(val<<8)|b;bits+=8;
  while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}}
 if(bits>0)out+=B32[(val<<(5-bits))&31];
 while(out.length%8)out+='=';return out;}
function base32Dec(s){s=String(s).toUpperCase().replace(/[\s=]/g,'');
 let bits=0,val=0;const out=[];
 for(const c of s){const i=B32.indexOf(c);if(i<0)throw new Error(fa('نویسه نامعتبر در Base32: ','Bad Base32 character: ')+c);
  val=(val<<5)|i;bits+=5;
  if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}}
 return new Uint8Array(out);}
const MORSE={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','.':'.-.-.-',',':'--..--','?':'..--..',"'":'.----.','!':'-.-.--','/':'-..-.','(':'-.--.',')':'-.--.-','&':'.-...',':':'---...',';':'-.-.-.','=':'-...-','+':'.-.-.','-':'-....-','_':'..--.-','"':'.-..-.','$':'...-..-','@':'.--.-.'};
const MORSE_REV=Object.fromEntries(Object.entries(MORSE).map(([k,v])=>[v,k]));
const rotN=(s,n)=>String(s).replace(/[a-z]/gi,c=>{const base=c<='Z'?65:97;
 return String.fromCharCode((c.charCodeAt(0)-base+n%26+26)%26+base);});
function htmlEntitiesEncode(s,mode){return [...s].map(c=>{const cp=c.codePointAt(0);
 if(mode==='named'){const named={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  if(named[c])return named[c];return cp>127?'&#'+cp+';':c;}
 if(mode==='hex')return cp>127||'&<>"\''.includes(c)?'&#x'+cp.toString(16).toUpperCase()+';':c;
 return cp>127||'&<>"\''.includes(c)?'&#'+cp+';':c;}).join('');}
function htmlEntitiesDecode(s){const ta=document.createElement('textarea');
 ta.innerHTML=String(s);return ta.value;}

/* cron */
const CRON_NAMES={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12,
 SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6};
function cronField(spec,min,max){const set=new Set();
 for(const part of spec.split(',')){const[range,stepRaw]=part.split('/');
  const step=stepRaw?parseInt(stepRaw,10):1;
  if(!step||step<1)throw new Error(fa('گام cron نامعتبر','Bad cron step'));
  let a,b;
  if(range==='*'){a=min;b=max;}
  else if(range.includes('-')){const[x,y]=range.split('-');
   a=CRON_NAMES[x.toUpperCase()]??parseInt(x,10);b=CRON_NAMES[y.toUpperCase()]??parseInt(y,10);}
  else{a=b=CRON_NAMES[range.toUpperCase()]??parseInt(range,10);
   if(stepRaw)b=max;}
  if(!isFinite(a)||!isFinite(b)||a<min||b>max||a>b)
   throw new Error(fa('بخش cron نامعتبر: ','Bad cron field: ')+spec);
  for(let v=a;v<=b;v+=step)set.add(v);}
 return set;}
function parseCron(expr){const p=String(expr).trim().split(/\s+/);
 const aliases={'@hourly':'0 * * * *','@daily':'0 0 * * *','@midnight':'0 0 * * *',
  '@weekly':'0 0 * * 0','@monthly':'0 0 1 * *','@yearly':'0 0 1 1 *','@annually':'0 0 1 1 *'};
 const e=aliases[expr.trim().toLowerCase()]||expr;
 const parts=e.trim().split(/\s+/);
 if(parts.length!==5)throw new Error(fa('cron باید ۵ بخش داشته باشه: دقیقه ساعت روز ماه روزهفته','Cron needs 5 fields: minute hour day month weekday'));
 return{min:cronField(parts[0],0,59),hour:cronField(parts[1],0,23),
  dom:cronField(parts[2],1,31),mon:cronField(parts[3],1,12),
  dow:new Set([...cronField(parts[4],0,7)].map(x=>x%7)),
  domStar:parts[2]==='*',dowStar:parts[4]==='*',parts};}
function cronNext(expr,count,from){const c=parseCron(expr);const out=[];
 const d=new Date(from||Date.now());d.setSeconds(0,0);d.setMinutes(d.getMinutes()+1);
 for(let i=0;i<900000&&out.length<count;i++){
  const domOk=c.dom.has(d.getDate()),dowOk=c.dow.has(d.getDay());
  const dayOk=c.domStar&&c.dowStar?true:c.domStar?dowOk:c.dowStar?domOk:(domOk||dowOk);
  if(c.min.has(d.getMinutes())&&c.hour.has(d.getHours())&&c.mon.has(d.getMonth()+1)&&dayOk)
   out.push(new Date(d));
  d.setMinutes(d.getMinutes()+1);}
 return out;}
function cronExplain(expr){const c=parseCron(expr);
 const DOW_FA=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
 const DOW_EN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const MON_FA=['','ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'];
 const MON_EN=['','January','February','March','April','May','June','July','August','September','October','November','December'];
 const list=(set,names)=>[...set].sort((a,b)=>a-b).map(v=>names?names[v]:v).join(fa('، ',', '));
 const parts=[];
 if(c.min.size===60&&c.hour.size===24)parts.push(fa('هر دقیقه','Every minute'));
 else if(c.min.size===1&&c.hour.size===24)parts.push(fa('دقیقه ','At minute ')+[...c.min][0]+fa(' هر ساعت',' past every hour'));
 else if(c.min.size===1&&c.hour.size===1)
  parts.push(fa('ساعت ','At ')+String([...c.hour][0]).padStart(2,'0')+':'+String([...c.min][0]).padStart(2,'0'));
 else parts.push(fa('دقیقه‌های ','Minutes ')+list(c.min)+fa(' از ساعت‌های ',' of hours ')+list(c.hour));
 if(!c.domStar)parts.push(fa('روزهای ','on day(s) ')+list(c.dom)+fa(' ماه',' of the month'));
 if(c.mon.size<12)parts.push(fa('در ','in ')+list(c.mon,L==='fa'?MON_FA:MON_EN));
 if(!c.dowStar)parts.push(fa('در روزهای ','on ')+list(c.dow,L==='fa'?DOW_FA:DOW_EN));
 return parts.join(' ');}

/* IP / network */
const ipToInt=ip=>{const p=String(ip).trim().split('.').map(Number);
 if(p.length!==4||p.some(x=>!Number.isInteger(x)||x<0||x>255))
  throw new Error(fa('IPv4 معتبر نیست: ','Invalid IPv4: ')+ip);
 return((p[0]<<24)|(p[1]<<16)|(p[2]<<8)|p[3])>>>0;};
const intToIp=n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.');
function subnetCalc(cidr){const[ip,pRaw]=String(cidr).trim().split('/');
 const prefix=pRaw==null?32:Number(pRaw);
 if(!Number.isInteger(prefix)||prefix<0||prefix>32)
  throw new Error(fa('CIDR رو این‌جوری بنویس: 192.168.1.0/24','Write CIDR like 192.168.1.0/24'));
 const addr=ipToInt(ip),mask=prefix===0?0:(0xffffffff<<(32-prefix))>>>0;
 const network=(addr&mask)>>>0,broadcast=(network|(~mask>>>0))>>>0;
 const total=2**(32-prefix),usable=prefix>=31?total:total-2;
 return{ip,prefix,mask:intToIp(mask),wildcard:intToIp(~mask>>>0),
  network:intToIp(network),broadcast:intToIp(broadcast),
  first:intToIp(prefix>=31?network:network+1),last:intToIp(prefix>=31?broadcast:broadcast-1),
  total,usable,networkInt:network};}
function ipRangeToCidr(start,end){let a=ipToInt(start),b=ipToInt(end);
 if(a>b)[a,b]=[b,a];const out=[];
 while(a<=b){let maxSize=a===0?32:Math.min(32,Math.floor(Math.log2(a&-a))+1);
  while(maxSize>0&&a+2**(32-maxSize)-1>b)maxSize++;
  /* maxSize is prefix; ensure block fits */
  let prefix=maxSize;
  while(prefix<32&&a+2**(32-prefix)-1>b)prefix++;
  while(prefix>0&&a%(2**(32-prefix+1))===0&&a+2**(32-prefix+1)-1<=b)prefix--;
  out.push(intToIp(a)+'/'+prefix);a+=2**(32-prefix);}
 return out;}
function ipv6Parse(s){let x=String(s).trim().toLowerCase();
 const zone=x.split('%')[0];x=zone;
 let v4=null;const m=x.match(/(\d+\.\d+\.\d+\.\d+)$/);
 if(m){const n=ipToInt(m[1]);v4=[(n>>>16)&0xffff,n&0xffff];x=x.slice(0,m.index).replace(/:$/,'');}
 const halves=x.split('::');if(halves.length>2)throw new Error(fa('IPv6 معتبر نیست','Invalid IPv6'));
 const parsePart=p=>p===''?[]:p.split(':').map(g=>{
  if(!/^[0-9a-f]{1,4}$/.test(g))throw new Error(fa('IPv6 معتبر نیست: ','Invalid IPv6: ')+s);
  return parseInt(g,16);});
 let groups;
 if(halves.length===2){const left=parsePart(halves[0]),right=parsePart(halves[1]);
  const total=left.length+right.length+(v4?2:0);
  if(total>8)throw new Error(fa('IPv6 معتبر نیست','Invalid IPv6'));
  groups=left.concat(Array(8-total).fill(0),right);}
 else{groups=parsePart(x);if(groups.length+(v4?2:0)!==8)throw new Error(fa('IPv6 معتبر نیست','Invalid IPv6'));}
 if(v4)groups=groups.concat(v4);
 return groups;}
function ipv6Format(groups){const hex=groups.map(g=>g.toString(16));
 let best=-1,bestLen=0,cur=-1,curLen=0;
 groups.forEach((g,i)=>{if(g===0){if(cur<0){cur=i;curLen=1;}else curLen++;
   if(curLen>bestLen){best=cur;bestLen=curLen;}}else{cur=-1;curLen=0;}});
 if(bestLen<2)return hex.join(':');
 return hex.slice(0,best).join(':')+'::'+hex.slice(best+bestLen).join(':');}

/* semver */
function parseSemver(v){const m=String(v).trim().replace(/^v/,'')
 .match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
 if(!m)throw new Error(fa('نسخه معتبر نیست: ','Invalid version: ')+v);
 return{major:+m[1],minor:+m[2],patch:+m[3],pre:m[4]||null,build:m[5]||null,
  raw:String(v).trim()};}
function cmpSemver(a,b){for(const k of['major','minor','patch'])
  if(a[k]!==b[k])return a[k]-b[k];
 if(!a.pre&&b.pre)return 1;if(a.pre&&!b.pre)return -1;
 if(!a.pre&&!b.pre)return 0;
 const pa=a.pre.split('.'),pb=b.pre.split('.');
 for(let i=0;i<Math.max(pa.length,pb.length);i++){
  if(pa[i]==null)return -1;if(pb[i]==null)return 1;
  const na=/^\d+$/.test(pa[i]),nb=/^\d+$/.test(pb[i]);
  if(na&&nb){if(+pa[i]!==+pb[i])return +pa[i]-+pb[i];}
  else if(na)return -1;else if(nb)return 1;
  else if(pa[i]!==pb[i])return pa[i]<pb[i]?-1:1;}
 return 0;}
function semverSatisfies(v,range){const ver=parseSemver(v);
 return String(range).split('||').some(part=>part.trim().split(/\s+/).filter(Boolean)
  .every(cond=>{
   if(cond==='*'||cond==='x')return true;
   let m=cond.match(/^([~^><=]*)\s*v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?(?:-([\w.-]+))?$/);
   if(!m)return false;
   const op=m[1]||'=',maj=+m[2],min=m[3]==null||/[x*]/.test(m[3])?null:+m[3],
         pat=m[4]==null||/[x*]/.test(m[4])?null:+m[4];
   const base={major:maj,minor:min||0,patch:pat||0,pre:m[5]||null};
   const c=cmpSemver(ver,base);
   if(op==='^'){const upper=maj>0?{major:maj+1,minor:0,patch:0,pre:null}
     :min>0?{major:0,minor:min+1,patch:0,pre:null}
     :{major:0,minor:0,patch:(pat||0)+1,pre:null};
    return c>=0&&cmpSemver(ver,upper)<0;}
   if(op==='~'){const upper=min==null?{major:maj+1,minor:0,patch:0,pre:null}
     :{major:maj,minor:min+1,patch:0,pre:null};
    return c>=0&&cmpSemver(ver,upper)<0;}
   if(op==='>')return c>0;if(op==='>=')return c>=0;
   if(op==='<')return c<0;if(op==='<=')return c<=0;
   if(min==null)return ver.major===maj;
   if(pat==null)return ver.major===maj&&ver.minor===min;
   return c===0;}));}

/* reference data (compact: code|name|fa|en) */
const HTTP_STATUS=`100|Continue|ادامه بده|Request received, keep sending
101|Switching Protocols|تغییر پروتکل|Switching as requested
102|Processing|در حال پردازش|Server is working on it
200|OK|موفق|Request succeeded
201|Created|ساخته شد|Resource created
202|Accepted|پذیرفته شد|Accepted for processing
203|Non-Authoritative Information|اطلاعات غیررسمی|Modified by a proxy
204|No Content|بدون محتوا|Success, nothing to return
205|Reset Content|بازنشانی نما|Reset the document view
206|Partial Content|محتوای جزئی|Range request fulfilled
207|Multi-Status|چند وضعیتی|WebDAV multiple statuses
208|Already Reported|قبلاً گزارش شده|WebDAV already listed
226|IM Used|IM استفاده شد|Delta encoding applied
300|Multiple Choices|چند انتخاب|Several options available
301|Moved Permanently|انتقال دائمی|URL moved forever
302|Found|پیدا شد|Temporary redirect
303|See Other|جای دیگر ببین|Redirect with GET
304|Not Modified|تغییر نکرده|Use your cached copy
307|Temporary Redirect|ریدایرکت موقت|Keep the same method
308|Permanent Redirect|ریدایرکت دائمی|Keep method, moved forever
400|Bad Request|درخواست خراب|Server cannot parse it
401|Unauthorized|احراز هویت لازم|Authentication required
402|Payment Required|پرداخت لازم|Reserved for payments
403|Forbidden|ممنوع|Server refuses
404|Not Found|پیدا نشد|No such resource
405|Method Not Allowed|متد مجاز نیست|Method not supported here
406|Not Acceptable|قابل قبول نیست|No acceptable representation
407|Proxy Authentication Required|احراز پروکسی لازم|Authenticate with proxy
408|Request Timeout|تایم‌اوت درخواست|Client took too long
409|Conflict|تعارض|Conflicts with current state
410|Gone|رفته|Permanently removed
411|Length Required|طول لازم|Content-Length required
412|Precondition Failed|پیش‌شرط رد شد|Precondition header failed
413|Payload Too Large|حجم زیاد|Body too large
414|URI Too Long|آدرس بلند|URI too long
415|Unsupported Media Type|نوع رسانه پشتیبانی نمی‌شه|Media type not supported
416|Range Not Satisfiable|بازه ناممکن|Range cannot be fulfilled
417|Expectation Failed|انتظار برآورده نشد|Expect header failed
418|I'm a teapot|قوری‌ام!|The famous joke code
421|Misdirected Request|درخواست اشتباه هدایت شده|Wrong server for this request
422|Unprocessable Content|محتوای پردازش‌ناپذیر|Valid syntax, invalid semantics
423|Locked|قفل|Resource is locked
424|Failed Dependency|وابستگی ناموفق|A dependency failed
425|Too Early|خیلی زود|Replay risk, retry later
426|Upgrade Required|ارتقا لازم|Switch protocols first
428|Precondition Required|پیش‌شرط لازم|Conditional headers required
429|Too Many Requests|درخواست زیاد|Rate limited, slow down
431|Request Header Fields Too Large|هدرها بزرگن|Headers too large
451|Unavailable For Legal Reasons|به دلایل قانونی در دسترس نیست|Blocked legally
500|Internal Server Error|خطای داخلی سرور|Server crashed
501|Not Implemented|پیاده نشده|Feature not implemented
502|Bad Gateway|دروازه خراب|Upstream gave a bad response
503|Service Unavailable|سرویس در دسترس نیست|Down or overloaded
504|Gateway Timeout|تایم‌اوت دروازه|Upstream timed out
505|HTTP Version Not Supported|نسخه HTTP پشتیبانی نمی‌شه|Version not supported
507|Insufficient Storage|فضا کمه|Out of storage
508|Loop Detected|حلقه پیدا شد|Infinite loop detected
511|Network Authentication Required|احراز شبکه لازم|Captive portal login needed`
 .split('\n').map(l=>l.split('|'));
const MIME=`html|text/html;css|text/css;js|text/javascript;mjs|text/javascript;json|application/json;xml|application/xml;txt|text/plain;md|text/markdown;csv|text/csv;png|image/png;jpg|image/jpeg;jpeg|image/jpeg;gif|image/gif;svg|image/svg+xml;webp|image/webp;avif|image/avif;ico|image/x-icon;pdf|application/pdf;zip|application/zip;gz|application/gzip;tar|application/x-tar;mp3|audio/mpeg;wav|audio/wav;ogg|audio/ogg;mp4|video/mp4;webm|video/webm;mov|video/quicktime;woff|font/woff;woff2|font/woff2;ttf|font/ttf;otf|font/otf;doc|application/msword;docx|application/vnd.openxmlformats-officedocument.wordprocessingml.document;xls|application/vnd.ms-excel;xlsx|application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;ppt|application/vnd.ms-powerpoint;pptx|application/vnd.openxmlformats-officedocument.presentationml.presentation;wasm|application/wasm;bin|application/octet-stream;exe|application/octet-stream;dmg|application/octet-stream;iso|application/octet-stream;apk|application/vnd.android.package-archive;ics|text/calendar;yaml|application/yaml;yml|application/yaml;toml|application/toml;sh|application/x-sh;py|text/x-python;php|application/x-php;sql|application/sql;rtf|application/rtf;epub|application/epub+zip;rar|application/vnd.rar;7z|application/x-7z-compressed;flac|audio/flac;m4a|audio/mp4;avi|video/x-msvideo;mkv|video/x-matroska;bmp|image/bmp;tiff|image/tiff;heic|image/heic;manifest|application/manifest+json;map|application/json;ts|video/mp2t;rss|application/rss+xml;atom|application/atom+xml`
 .split(';').map(p=>p.split('|'));
const HEADERS_REF=`Accept|انواع محتوای قابل قبول|Media types the client accepts
Accept-Encoding|فشرده‌سازی قابل قبول|Compression the client accepts
Accept-Language|زبان‌های ترجیحی|Preferred languages
Authorization|اعتبارنامه|Credentials (Bearer, Basic…)
Cache-Control|دستور کش|Caching directives
Content-Type|نوع بدنه|Media type of the body
Content-Length|طول بدنه|Body size in bytes
Content-Encoding|فشرده‌سازی بدنه|Body compression (gzip…)
Cookie|کوکی‌های ارسالی|Cookies sent to the server
Set-Cookie|کوکی جدید از سرور|Server sets a cookie
ETag|برچسب نسخه منبع|Version tag for caching
If-None-Match|کش مشروط با ETag|Conditional request with ETag
If-Modified-Since|کش مشروط با تاریخ|Conditional request by date
Last-Modified|آخرین تغییر|When the resource changed
Expires|انقضای کش|Cache expiry date
Host|دامنه مقصد|Target host name
Origin|مبدأ درخواست|Request origin (CORS)
Referer|صفحه ارجاع‌دهنده|Page that linked here
User-Agent|مشخصات مرورگر|Browser/client identification
Access-Control-Allow-Origin|مجوز CORS|Which origins may read the response
Access-Control-Allow-Methods|متدهای مجاز CORS|Methods allowed cross-origin
Access-Control-Allow-Headers|هدرهای مجاز CORS|Headers allowed cross-origin
Location|مقصد ریدایرکت|Redirect target
Retry-After|زمان تلاش دوباره|Wait before retrying
X-Request-Id|شناسه ردیابی درخواست|Request tracing id
X-Content-Type-Options|جلوگیری از حدس نوع|nosniff: do not sniff types
X-Frame-Options|جلوگیری از قاب‌گرفتن|Clickjacking protection
Content-Security-Policy|سیاست امنیت محتوا|CSP: allowed sources
Strict-Transport-Security|اجبار HTTPS|Force HTTPS (HSTS)
Transfer-Encoding|کدگذاری انتقال|chunked streaming
Connection|مدیریت اتصال|keep-alive / close
Vary|کلیدهای کش|Headers that vary the cache
Server|نرم‌افزار سرور|Server software name
Date|تاریخ پاسخ|Response date
Range|بازه بایت درخواستی|Requested byte range
Content-Range|بازه بایت پاسخ|Returned byte range
Accept-Ranges|پشتیبانی بازه|Range support advertised
WWW-Authenticate|چالش احراز هویت|Authentication challenge
Proxy-Authorization|اعتبار پروکسی|Proxy credentials
TE|کدگذاری قابل قبول|Transfer encodings accepted`
 .split('\n').map(l=>l.split('|'));
const GIT_CMDS=`git init|شروع مخزن جدید|Start a new repository
git clone <url>|کپی مخزن|Copy a repository
git status|وضعیت فایل‌ها|See what changed
git add <file>|مرحله‌بندی فایل|Stage a file
git add .|مرحله‌بندی همه|Stage everything
git commit -m "msg"|ثبت تغییرات|Commit staged changes
git commit --amend|اصلاح آخرین کامیت|Fix the last commit
git log --oneline|تاریخچه خلاصه|Compact history
git diff|تفاوت مرحله‌بندی‌نشده|Unstaged changes
git diff --staged|تفاوت مرحله‌بندی‌شده|Staged changes
git branch|فهرست شاخه‌ها|List branches
git switch <branch>|رفتن به شاخه|Switch branch
git switch -c <name>|شاخه جدید|Create and switch
git merge <branch>|ادغام شاخه|Merge a branch
git rebase <branch>|ریبیس|Replay commits on top
git pull|گرفتن و ادغام|Fetch and merge
git push|فرستادن کامیت‌ها|Push commits
git push -u origin <branch>|پوش با ردیابی|Push and track upstream
git fetch|فقط گرفتن|Download without merging
git stash|کنار گذاشتن موقت|Shelve changes
git stash pop|برگرداندن کنارگذاشته|Restore shelved changes
git restore <file>|برگرداندن فایل|Discard file changes
git restore --staged <file>|خارج‌کردن از مرحله|Unstage a file
git reset --soft HEAD~1|لغو کامیت، نگه‌داشتن تغییرات|Undo commit, keep changes
git reset --hard HEAD~1|لغو کامل آخرین کامیت|Undo commit and changes
git revert <hash>|برگرداندن امن کامیت|Safe undo via new commit
git cherry-pick <hash>|برداشتن یک کامیت|Copy one commit here
git tag v1.0.0|برچسب نسخه|Tag a release
git remote -v|ریموت‌ها|Show remotes
git blame <file>|چه کسی هر خط رو نوشت|Who wrote each line
git bisect start|پیدا کردن کامیت خراب|Binary-search a bad commit
git clean -fd|حذف فایل‌های رهگیری‌نشده|Delete untracked files
git reflog|نجات کامیت‌های گمشده|Recover lost commits`
 .split('\n').map(l=>l.split('|'));
const REGEX_LIB=[
 ['ایمیل','Email','[\\w.+-]+@[\\w-]+\\.[\\w.-]+','hi@example.com'],
 ['آدرس وب','URL','https?://[^\\s]+','https://example.com/path'],
 ['شماره موبایل ایران','Iran mobile','09\\d{9}','09123456789'],
 ['کد ملی (۱۰ رقم)','10-digit ID','\\d{10}','1234567890'],
 ['تاریخ ISO','ISO date','\\d{4}-\\d{2}-\\d{2}','2026-12-19'],
 ['ساعت','Time HH:MM','([01]\\d|2[0-3]):[0-5]\\d','23:59'],
 ['رنگ هگز','Hex color','#(?:[0-9a-fA-F]{3}){1,2}','#3554f5'],
 ['IPv4','IPv4','(?:\\d{1,3}\\.){3}\\d{1,3}','192.168.1.1'],
 ['عدد اعشاری','Decimal number','-?\\d+(\\.\\d+)?','-12.5'],
 ['هشتگ','Hashtag','#[\\p{L}\\p{N}_]+','#anjamino'],
 ['منشن','Mention','@[\\w.]+','@anjamino'],
 ['فقط حروف فارسی','Persian letters','^[\\u0600-\\u06FF\\s]+$','انجامینو'],
 ['رمز قوی','Strong password','(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}','Passw0rd!'],
 ['نام فایل عکس','Image filename','\\.(png|jpe?g|gif|webp)$','photo.png'],
 ['اسلاگ','Slug','^[a-z0-9]+(?:-[a-z0-9]+)*$','my-post-title'],
 ['UUID','UUID','[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}','550e8400-e29b-41d4-a716-446655440000'],
 ['فضای خالی اضافه','Extra whitespace','\\s{2,}','a  b'],
 ['برچسب HTML','HTML tag','<[^>]+>','<div>'],
];
const GITIGNORE_TPL={
 Node:'node_modules/\nnpm-debug.log*\n.env\n.env.local\ndist/\n.next/\ncoverage/',
 Python:'__pycache__/\n*.pyc\n.venv/\nvenv/\n.env\n*.egg-info/\n.pytest_cache/',
 Go:'*.exe\n*.test\n*.out\nvendor/\nbin/',
 Rust:'target/\nCargo.lock\n**/*.rs.bk',
 Java:'*.class\ntarget/\n.gradle/\nbuild/\n*.jar',
 'Next.js':'.next/\nout/\n.env*.local\nnode_modules/\n.vercel',
 React:'node_modules/\nbuild/\n.env.local\ncoverage/',
 Vue:'node_modules/\ndist/\n.env.local',
 macOS:'.DS_Store\n.AppleDouble\n.LSOverride',
 Windows:'Thumbs.db\nehthumbs.db\nDesktop.ini\n$RECYCLE.BIN/',
 Linux:'*~\n.directory\n.Trash-*',
 VSCode:'.vscode/*\n!.vscode/extensions.json\n*.code-workspace',
 JetBrains:'.idea/\n*.iml\nout/',
 Docker:'.dockerignore\n*.log',
 Terraform:'.terraform/\n*.tfstate\n*.tfstate.backup\ncrash.log',
 Unity:'[Ll]ibrary/\n[Tt]emp/\n[Oo]bj/\n[Bb]uild/\n*.csproj\n*.sln',
};
const MOCK_FIRST=['Mohammad','Sara','Ali','Maryam','Reza','Fatemeh','Amir','Zahra','Hossein','Narges','James','Emma','Liam','Olivia','Noah','Ava'];
const MOCK_LAST=['Arab','Ahmadi','Mohammadi','Karimi','Hosseini','Smith','Johnson','Brown','Taylor','Miller'];
const MOCK_CITY=['Tehran','Qom','Mashhad','Isfahan','Shiraz','Tabriz','London','Berlin','Toronto','Dubai'];
const MOCK_WORD=['anjamino','local','private','fast','tool','studio','jelly','mini','app','cloud','pixel','vector'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
function mockRecord(kind,i){
 if(kind==='orders')return{id:1000+i,customer:pick(MOCK_FIRST)+' '+pick(MOCK_LAST),
  product:pick(MOCK_WORD)+' '+pick(MOCK_WORD),qty:1+Math.floor(Math.random()*5),
  price:Math.round((10+Math.random()*990)*100)/100,
  status:pick(['paid','pending','shipped','cancelled']),
  date:new Date(Date.now()-Math.random()*90*864e5).toISOString().slice(0,10)};
 if(kind==='products')return{id:i+1,name:pick(MOCK_WORD)+' '+pick(MOCK_WORD),
  sku:'SKU-'+(10000+Math.floor(Math.random()*89999)),
  price:Math.round((5+Math.random()*495)*100)/100,
  stock:Math.floor(Math.random()*200),category:pick(['tools','design','media','text'])};
 const fn=pick(MOCK_FIRST),ln=pick(MOCK_LAST);
 return{id:i+1,name:fn+' '+ln,
  email:(fn+'.'+ln).toLowerCase().replace(/\s/g,'')+'@example.com',
  age:18+Math.floor(Math.random()*50),city:pick(MOCK_CITY),
  active:Math.random()>0.3,
  joined:new Date(Date.now()-Math.random()*700*864e5).toISOString().slice(0,10)};}
function uuidV4(){const b=randBytes(16);b[6]=(b[6]&0x0f)|0x40;b[8]=(b[8]&0x3f)|0x80;
 const h=bytesHex(b);return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
function uuidV7(){const b=randBytes(16);const t=Date.now();
 b[0]=t/2**40;b[1]=t/2**32;b[2]=t/2**24;b[3]=t/2**16;b[4]=t/2**8;b[5]=t;
 b[6]=(b[6]&0x0f)|0x70;b[8]=(b[8]&0x3f)|0x80;
 const h=bytesHex(b);return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
function nanoid(len,alphabet){const a=alphabet||'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
 let out='';const b=randBytes(len*2);
 for(const x of b){if(out.length>=len)break;if(x<Math.floor(256/a.length)*a.length)out+=a[x%a.length];}
 while(out.length<len)out+=a[Math.floor(Math.random()*a.length)];
 return out;}

/* cURL parsing + request code generation */
function parseCurl(cmd){let s=String(cmd).trim().replace(/\\\n/g,' ');
 if(!/^curl\b/.test(s))throw new Error(fa('دستور باید با curl شروع بشه','Command must start with curl'));
 s=s.slice(4);const tokens=[];let i=0;
 while(i<s.length){while(i<s.length&&/\s/.test(s[i]))i++;if(i>=s.length)break;
  let tok='';
  while(i<s.length&&!/\s/.test(s[i])){const c=s[i];
   if(c==="'"||c==='"'){const q=c;i++;
    while(i<s.length&&s[i]!==q){if(q==='"'&&s[i]==='\\')i++;tok+=s[i++];}i++;}
   else if(c==='\\'){i++;tok+=s[i++];}
   else tok+=s[i++];}
  tokens.push(tok);}
 const req={method:'GET',url:'',headers:{},body:''};
 for(let j=0;j<tokens.length;j++){const t=tokens[j];
  if(t==='-X'||t==='--request')req.method=(tokens[++j]||'GET').toUpperCase();
  else if(t==='-H'||t==='--header'){const h=tokens[++j]||'';const idx=h.indexOf(':');
   if(idx>0)req.headers[h.slice(0,idx).trim()]=h.slice(idx+1).trim();}
  else if(['-d','--data','--data-raw','--data-binary','--data-urlencode'].includes(t)){
   req.body=tokens[++j]||'';if(req.method==='GET')req.method='POST';}
  else if(t==='-u'||t==='--user')req.headers.Authorization='Basic '+b64encBytes(enc.encode(tokens[++j]||''));
  else if(t==='-A'||t==='--user-agent')req.headers['User-Agent']=tokens[++j]||'';
  else if(t==='-e'||t==='--referer')req.headers.Referer=tokens[++j]||'';
  else if(t==='-b'||t==='--cookie')req.headers.Cookie=tokens[++j]||'';
  else if(t==='--json'){req.body=tokens[++j]||'';req.method='POST';
   req.headers['Content-Type']='application/json';req.headers.Accept='application/json';}
  else if(/^https?:\/\//.test(t)||(!t.startsWith('-')&&!req.url))req.url=t;
  else if(t.startsWith('-')&&!['-s','-S','-i','-v','-k','--insecure','-L','--location','--compressed','-G','--get'].includes(t)){
   if(!t.includes('=')&&tokens[j+1]&&!tokens[j+1].startsWith('-')&&!/^https?:/.test(tokens[j+1]))j++;}}
 if(!req.url)throw new Error(fa('آدرس (URL) توی دستور پیدا نشد','No URL found in the command'));
 return req;}
function requestCode(req,target){
 const headers=Object.entries(req.headers||{});
 const jsObj=o=>'{\n'+Object.entries(o).map(([k,v])=>`    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')+'\n  }';
 if(target==='fetch')return `const response = await fetch(${JSON.stringify(req.url)}, {\n  method: ${JSON.stringify(req.method)}${headers.length?`,\n  headers: ${jsObj(req.headers)}`:''}${req.body?`,\n  body: ${JSON.stringify(req.body)}`:''}\n});\nconst data = await response.text();\nconsole.log(response.status, data);`;
 if(target==='axios')return `import axios from 'axios';\n\nconst { data, status } = await axios({\n  method: ${JSON.stringify(req.method.toLowerCase())},\n  url: ${JSON.stringify(req.url)}${headers.length?`,\n  headers: ${jsObj(req.headers)}`:''}${req.body?`,\n  data: ${JSON.stringify(req.body)}`:''}\n});\nconsole.log(status, data);`;
 if(target==='python')return `import requests\n\nresponse = requests.request(\n    ${JSON.stringify(req.method)},\n    ${JSON.stringify(req.url)}${headers.length?`,\n    headers=${JSON.stringify(req.headers,null,4).replace(/\n/g,'\n    ')}`:''}${req.body?`,\n    data=${JSON.stringify(req.body)}`:''},\n)\nprint(response.status_code, response.text)`;
 if(target==='go')return `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tbody := strings.NewReader(${JSON.stringify(req.body||'')})\n\treq, _ := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, body)\n${headers.map(([k,v])=>`\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`).join('\n')}\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil { panic(err) }\n\tdefer resp.Body.Close()\n\tdata, _ := io.ReadAll(resp.Body)\n\tfmt.Println(resp.Status, string(data))\n}`;
 if(target==='php')return `<?php\n$ch = curl_init(${JSON.stringify(req.url)});\ncurl_setopt_array($ch, [\n    CURLOPT_RETURNTRANSFER => true,\n    CURLOPT_CUSTOMREQUEST => ${JSON.stringify(req.method)}${headers.length?`,\n    CURLOPT_HTTPHEADER => [${headers.map(([k,v])=>JSON.stringify(k+': '+v)).join(', ')}]`:''}${req.body?`,\n    CURLOPT_POSTFIELDS => ${JSON.stringify(req.body)}`:''},\n]);\n$response = curl_exec($ch);\necho curl_getinfo($ch, CURLINFO_RESPONSE_CODE), "\\n", $response;`;
 if(target==='httpie')return `http ${req.method} ${req.url}${headers.map(([k,v])=>` ${k}:${JSON.stringify(v)}`).join('')}${req.body?` <<< ${JSON.stringify(req.body)}`:''}`;
 /* curl */
 let out=`curl -X ${req.method} ${JSON.stringify(req.url)}`;
 headers.forEach(([k,v])=>{out+=` \\\n  -H ${JSON.stringify(k+': '+v)}`;});
 if(req.body)out+=` \\\n  -d ${JSON.stringify(req.body)}`;
 return out;}
const parseHeaderLines=s=>{const h={};
 linesOf(s||'').forEach(l=>{const i=l.indexOf(':');
  if(i>0)h[l.slice(0,i).trim()]=l.slice(i+1).trim();});return h;};
const REQUEST_OPTS=[
 segO('method','متد','Method','GET',[['GET','GET','GET'],['POST','POST','POST'],['PUT','PUT','PUT'],['PATCH','PATCH','PATCH'],['DELETE','DELETE','DELETE']]),
 txtO('url','آدرس (URL)','URL','https://api.example.com/users'),
 {k:'headers',t:'area',l:['هدرها (هر خط یکی)','Headers (one per line)'],v:'Content-Type: application/json\nAuthorization: Bearer TOKEN',rows:3,dir:'ltr'},
 {k:'body',t:'area',l:['بدنه','Body'],v:'{"name":"Anjamino"}',rows:3,dir:'ltr'}];
const reqFromOpts=o=>({method:o.method,url:o.url,headers:parseHeaderLines(o.headers),
 body:['GET','DELETE'].includes(o.method)?'':o.body});

/* ================= special developer renderers ================= */
function referenceTool(body,tool,kind){
 const data=kind==='status'?HTTP_STATUS.map(([c,n,a,b])=>({key:c+' '+n,fa:a,en:b,cat:c[0]+'xx'}))
  :kind==='mime'?MIME.map(([e,m])=>({key:'.'+e+'  →  '+m,fa:'پسوند '+e,en:'Extension '+e,cat:m.split('/')[0]}))
  :kind==='headers'?HEADERS_REF.map(([n,a,b])=>({key:n,fa:a,en:b,cat:''}))
  :GIT_CMDS.map(([n,a,b])=>({key:n,fa:a,en:b,cat:''}));
 const cats=[...new Set(data.map(d=>d.cat).filter(Boolean))];
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('جستجو کن و روی هر مورد بزن تا کپی بشه.','Search, then tap any row to copy it.'),
  '',`<h3>${fa('فیلتر','Filter')}</h3>
   ${cats.length?segHtml([['',fa('همه','All')]].concat(cats.map(c=>[c,c])),'','cat'):''}
   ${actionBtns()}`,
  `<div class="jk-toolbar"><input class="jk-input" data-q dir="auto" placeholder="${fa('جستجو…','Search…')}" style="flex:1">
    <span data-count class="jk-hint"></span></div>
   <div data-list></div>`);
 let result='';
 function run(){const q=$(body,'[data-q]').value.trim().toLowerCase();
  const catEl=$(body,'[data-segwrap=cat]');const cat=catEl?catEl.dataset.val:'';
  const rows=data.filter(d=>(!cat||d.cat===cat)&&
   (!q||(d.key+' '+d.fa+' '+d.en).toLowerCase().includes(q)));
  result=rows.map(d=>d.key+' — '+fa(d.fa,d.en)).join('\n');
  $(body,'[data-count]').textContent=fmtN(rows.length,0)+' / '+fmtN(data.length,0);
  $(body,'[data-list]').innerHTML=rows.slice(0,200).map(d=>
   `<button type="button" class="jk-card" data-copy-one="${esc(d.key)}" style="justify-content:space-between">
     <span class="mono" dir="ltr" style="text-align:start;word-break:break-all">${esc(d.key)}</span>
     <small class="jk-hint">${esc(fa(d.fa,d.en))}</small></button>`).join('')||
   `<p class="jk-hint">${fa('چیزی پیدا نشد','Nothing found')}</p>`;
  ui.status(fmtN(rows.length,0)+' '+fa('مورد','items'));}
 $(body,'[data-q]').oninput=run;bindSegs(body,run);
 body.addEventListener('click',e=>{const b=e.target.closest('[data-copy-one]');
  if(b)copy(b.dataset.copyOne);});
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

function regexTool(body,tool,preset){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('الگو و متن رو بنویس؛ تطابق‌ها و گروه‌ها زنده دیده می‌شن.',
     'Type a pattern and text; matches and groups update live.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>
   <div class="jk-field"><span>Flags</span><div class="jk-flags">
   ${['g','i','m','s','u','y'].map(f=>`<label class="jk-check"><input type="checkbox" data-flag="${f}" ${'gi'.includes(f)?'checked':''}> ${f}</label>`).join('')}
   </div></div>
   ${optHtml(txtO('repl','جایگزینی با','Replace with','$1'))}
   <h3>${fa('الگوهای آماده','Pattern library')}</h3>
   <select class="jk-input" data-lib><option value="">—</option>
   ${REGEX_LIB.map(([a,b,p],i)=>`<option value="${i}">${esc(fa(a,b))}</option>`).join('')}</select>
   ${actionBtns()}`,
  `<div class="jk-rx"><span>/</span><input class="jk-input mono" data-pat dir="ltr" spellcheck="false"
     value="${esc(preset?preset[2]:'(\\w+)@(\\w+)\\.com')}">
    <span>/</span><span class="mono" data-flags>gi</span></div>
   <div class="jk-toolbar" style="margin-top:10px"><b>${fa('متن تست','Test text')}</b>
    <span data-mcount class="jk-hint"></span></div>
   <textarea class="jk-area mono" data-in rows="6" dir="auto" spellcheck="false">${esc(preset?preset[3]:'Mail hi@example.com or support@anjamino.com today.')}</textarea>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('تطابق‌ها','Matches')}</b></div>
   <div class="jk-out" data-hl dir="auto"></div>
   <div data-groups style="margin-top:10px"></div>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('نتیجه جایگزینی','Replace result')}</b></div>
   <textarea class="jk-area mono" data-out rows="3" dir="auto" readonly></textarea>`);
 let result='';
 function run(){const pat=$(body,'[data-pat]').value,src=$(body,'[data-in]').value;
  const flags=$$(body,'[data-flag]').filter(x=>x.checked).map(x=>x.dataset.flag).join('');
  $(body,'[data-flags]').textContent=flags;
  try{if(pat.length>1000)throw new Error(fa('الگو خیلی بلنده','Pattern too long'));
   if(/\([^)]*[+*][^)]*\)[+*]/.test(pat))throw new Error(fa('این الگو خطر کندی شدید داره؛ ساده‌ترش کن','This pattern risks catastrophic backtracking'));
   const re=new RegExp(pat,flags.includes('g')?flags:flags+'g');
   const matches=[...src.matchAll(re)].slice(0,200);
   let html='',last=0;matches.forEach(m=>{
    html+=esc(src.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';
    last=m.index+m[0].length;if(m[0]==='')last++;});
   html+=esc(src.slice(last));
   $(body,'[data-hl]').innerHTML=html.replace(/\n/g,'<br>')||esc(src);
   $(body,'[data-mcount]').textContent=fmtN(matches.length,0)+' '+fa('تطابق','matches');
   $(body,'[data-groups]').innerHTML=matches.length&&matches[0].length>1
    ?tableHtml([fa('تطابق','Match')].concat(matches[0].slice(1).map((_,i)=>'$'+(i+1))),
      matches.slice(0,20).map(m=>m.slice(0).map(x=>x==null?'—':x)),'ltr'):'';
   result=src.replace(re,$(body,'[data-o=repl]').value);
   $(body,'[data-out]').value=result;
   ui.status(fmtN(matches.length,0)+' '+fa('تطابق','matches'));
  }catch(e){$(body,'[data-hl]').innerHTML=`<span class="jk-err">✕ ${esc(e.message)}</span>`;
   $(body,'[data-mcount]').textContent='';ui.status(fa('خطا: ','Error: ')+e.message);}}
 $$(body,'[data-pat],[data-in]').forEach(e=>e.oninput=run);
 $$(body,'[data-flag]').forEach(e=>e.onchange=run);
 $(body,'[data-o=repl]').oninput=run;
 $(body,'[data-lib]').onchange=e=>{const p=REGEX_LIB[+e.target.value];if(!p)return;
  $(body,'[data-pat]').value=p[2];$(body,'[data-in]').value=p[3];run();};
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

const JWT_SAMPLE='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFuamFtaW5vIiwiaWF0IjoxNzY2MDAwMDAwLCJleHAiOjQxMDI0NDQ4MDB9.sugCeAdCBpB7jCFQhIbzUtvEIZNWN6jPz4BA2HBMbfw';
function jwtParts(token){const p=String(token).trim().split('.');
 if(p.length!==3)throw new Error(fa('JWT باید سه بخش با نقطه داشته باشه','A JWT has three dot-separated parts'));
 const decPart=x=>{try{return JSON.parse(dec.decode(b64urlDec(x)));}
  catch(e){throw new Error(fa('بخش JWT خوانا نیست','A JWT part is not valid JSON'));}};
 return{header:decPart(p[0]),payload:decPart(p[1]),signature:p[2],signingInput:p[0]+'.'+p[1]};}
async function hmacSign(alg,key,data){const hash={'HS256':'SHA-256','HS384':'SHA-384','HS512':'SHA-512'}[alg];
 const k=await crypto.subtle.importKey('raw',enc.encode(key),
  {name:'HMAC',hash},false,['sign','verify']);
 return{key:k,hash};}
function jwtDecoderTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('توکن رو بچسبون؛ هدر و ادعاها خوانده می‌شن. توکن واقعی رو هیچ‌جا نفرست — اینجا فقط روی دستگاهه.',
     'Paste a token to read its header and claims. Never send real tokens anywhere — this stays on-device.'),
  '',`<h3>${fa('بررسی امضا (HMAC)','Verify signature (HMAC)')}</h3>
   ${optHtml(pwdO('secret','کلید مخفی','Secret','your-256-bit-secret'))}
   <div data-verify style="margin-top:8px"></div>${actionBtns()}`,
  `<div class="jk-toolbar"><b>JWT</b><span class="jk-spacer"></span>
    <button class="jk-btn ghost" data-a="sample">${fa('نمونه','Sample')}</button></div>
   <textarea class="jk-area mono" data-in rows="4" dir="ltr" spellcheck="false">${JWT_SAMPLE}</textarea>
   <div class="jk-split" style="margin-top:12px">
    <div><div class="jk-toolbar"><b style="color:#d4291b">Header</b></div>
     <textarea class="jk-area mono" data-header rows="7" dir="ltr" readonly></textarea></div>
    <div><div class="jk-toolbar"><b style="color:#7c3aed">Payload</b></div>
     <textarea class="jk-area mono" data-payload rows="7" dir="ltr" readonly></textarea></div>
   </div>
   <div data-claims style="margin-top:12px"></div>`);
 const inp=$(body,'[data-in]');let result='',seq=0;
 async function run(){const my=++seq;
  try{const{header,payload,signature,signingInput}=jwtParts(inp.value);
   $(body,'[data-header]').value=JSON.stringify(header,null,2);
   $(body,'[data-payload]').value=JSON.stringify(payload,null,2);
   result=JSON.stringify({header,payload},null,2);
   const claimCards=[];
   [['iss',fa('صادرکننده','Issuer')],['sub',fa('موضوع','Subject')],['aud',fa('مخاطب','Audience')],
    ['iat',fa('صادر شده','Issued at')],['exp',fa('انقضا','Expires')],['nbf',fa('معتبر از','Not before')]]
    .forEach(([k,label])=>{if(payload[k]!=null){
     const v=['iat','exp','nbf'].includes(k)
      ?new Date(payload[k]*1000).toLocaleString(L==='fa'?'fa-IR':'en-US'):String(payload[k]);
     claimCards.push([label,v,k]);}});
   if(payload.exp)claimCards.push([fa('وضعیت','Status'),
     payload.exp*1000>Date.now()?fa('معتبره','Not expired'):fa('منقضی شده','Expired')]);
   $(body,'[data-claims]').innerHTML=claimCards.length?cards(claimCards):'';
   const secret=$(body,'[data-o=secret]').value,ver=$(body,'[data-verify]');
   if(/^HS(256|384|512)$/.test(header.alg||'')&&secret){
    const{key}=await hmacSign(header.alg,secret);
    const ok=await crypto.subtle.verify('HMAC',key,b64urlDec(signature),enc.encode(signingInput));
    if(my!==seq)return;
    ver.innerHTML=`<p class="${ok?'':'jk-err'}" style="font-weight:800">${ok?'✅ '+fa('امضا درسته','Signature valid'):'✕ '+fa('امضا با این کلید درست نیست','Signature does not match this secret')}</p>`;
   }else ver.innerHTML=`<p class="jk-hint">${fa('بررسی امضا فقط برای HS256/384/512 با کلید مخفی انجام می‌شه.','Signature check supports HS256/384/512 with a secret.')}</p>`;
   ui.status((header.alg||'?')+' · '+fa('خوانده شد','decoded'));
  }catch(e){$(body,'[data-header]').value='';$(body,'[data-payload]').value='';
   $(body,'[data-claims]').innerHTML=`<p class="jk-err">✕ ${esc(e.message)}</p>`;
   ui.status(fa('خطا: ','Error: ')+e.message);}}
 inp.oninput=run;$(body,'[data-o=secret]').oninput=run;bindShowPass(body);
 $(body,'[data-a=sample]').onclick=()=>{inp.value=JWT_SAMPLE;run();};
 bindActions(body,tool,()=>result,'json');
 ui.onExport(()=>dlText(result,tool.id+'.json','application/json'));
 ui.onSave(()=>copy(result));run();}
function jwtGeneratorTool(body,tool){
 const now=Math.floor(Date.now()/1000);
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('هدر و ادعاها رو بنویس و با کلید مخفی امضا کن؛ همه‌چیز روی دستگاهه.',
     'Write header and claims, sign with your secret; everything stays on-device.'),
  '',`<h3>${fa('امضا','Signing')}</h3>
   ${optHtml(selO('alg','الگوریتم','Algorithm','HS256',
     ['HS256','HS384','HS512','RS256','PS256','ES256','EdDSA','none'].map(a=>[a,a,a])))}
   ${optHtml(pwdO('secret','کلید مخفی (HS) یا کلید خصوصی PEM','Secret (HS) or private key PEM','your-256-bit-secret'))}
   <button class="jk-btn primary block" data-a="sign">✍️ ${fa('امضا کن','Sign')}</button>
   ${actionBtns()}`,
  `<div class="jk-split">
    <div><div class="jk-toolbar"><b style="color:#d4291b">Header</b></div>
     <textarea class="jk-area mono" data-header rows="6" dir="ltr" spellcheck="false">{\n  "alg": "HS256",\n  "typ": "JWT"\n}</textarea></div>
    <div><div class="jk-toolbar"><b style="color:#7c3aed">Payload</b></div>
     <textarea class="jk-area mono" data-payload rows="6" dir="ltr" spellcheck="false">${esc(JSON.stringify({sub:'1234567890',name:'Anjamino',iat:now,exp:now+3600},null,2))}</textarea></div>
   </div>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('توکن','Token')}</b></div>
   <textarea class="jk-area mono" data-out rows="4" dir="ltr" readonly></textarea>`);
 let result='';
 async function sign(){try{
   const alg=$(body,'[data-o=alg]').value,secret=$(body,'[data-o=secret]').value;
   const header=parseJson($(body,'[data-header]').value);header.alg=alg;
   const payload=parseJson($(body,'[data-payload]').value);
   const input=b64urlEnc(enc.encode(JSON.stringify(header)))+'.'+
     b64urlEnc(enc.encode(JSON.stringify(payload)));
   let sig='';
   if(alg==='none')sig='';
   else if(alg.startsWith('HS')){const{key}=await hmacSign(alg,secret);
    sig=b64urlEnc(await crypto.subtle.sign('HMAC',key,enc.encode(input)));}
   else{ /* asymmetric: PKCS8 PEM private key */
    const pem=secret.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
    if(!pem)throw new Error(fa('برای الگوریتم نامتقارن کلید خصوصی PEM لازم است','Asymmetric algorithms need a PEM private key'));
    const der=b64decBytes(pem);
    const params=alg==='RS256'?{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}
     :alg==='PS256'?{name:'RSA-PSS',hash:'SHA-256'}
     :alg==='ES256'?{name:'ECDSA',namedCurve:'P-256'}:{name:'Ed25519'};
    const key=await crypto.subtle.importKey('pkcs8',der,params,false,['sign']);
    const signParams=alg==='PS256'?{name:'RSA-PSS',saltLength:32}
     :alg==='ES256'?{name:'ECDSA',hash:'SHA-256'}:params;
    sig=b64urlEnc(await crypto.subtle.sign(signParams,key,enc.encode(input)));}
   result=input+'.'+sig;$(body,'[data-out]').value=result;
   ui.status(alg+' · '+fa('امضا شد','signed'));
  }catch(e){$(body,'[data-out]').value='✕ '+(e.message||e);
   ui.status(fa('خطا: ','Error: ')+(e.message||e));}}
 $(body,'[data-a=sign]').onclick=sign;
 $$(body,'[data-header],[data-payload]').forEach(e=>e.oninput=sign);
 $(body,'[data-o=secret]').oninput=sign;$(body,'[data-o=alg]').onchange=sign;bindShowPass(body);
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));sign();}

function playgroundTool(body,tool,kind){
 const samples={
  html:{html:'<h1>Hello Anjamino</h1>\n<button id="b">Tap me</button>\n<p id="out"></p>',
   css:'body{font-family:sans-serif;padding:24px}\nh1{color:#3554f5}\nbutton{background:#3554f5;color:#fff;border:0;padding:10px 18px;border-radius:10px}',
   js:'let n=0;\ndocument.getElementById("b").onclick=()=>{\n  n++;document.getElementById("out").textContent="Tapped "+n;\n  console.log("tap",n);\n};'},
  css:{html:'<div class="card">\n  <h2>Card title</h2>\n  <p>Style me with CSS.</p>\n  <button>Button</button>\n</div>',
   css:'.card{font-family:sans-serif;border:2px solid #3554f5;border-radius:16px;padding:20px;max-width:320px;margin:24px auto}\n.card h2{color:#3554f5;margin-top:0}\nbutton{background:#f6dc84;border:0;padding:9px 16px;border-radius:99px;font-weight:700}',
   js:''},
  js:{html:'<h1>JavaScript console</h1><p>Output appears below the editor.</p>',css:'body{font-family:sans-serif;padding:24px}',
   js:'const tools=["markdown","regex","jwt"];\nconsole.log("tools:",tools);\nconsole.warn("a warning");\nconsole.table(tools.map((t,i)=>({i,t})));\nconsole.log("sum",[1,2,3].reduce((a,b)=>a+b,0));'}};
 const tabs=kind==='js'?[['js','JS','JavaScript'],['html','🌐','HTML']]
  :kind==='css'?[['css','🎨','CSS'],['html','🌐','HTML']]
  :[['html','🌐','HTML'],['css','🎨','CSS'],['js','JS','JavaScript']];
 let tab=tabs[0][0];
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('کد رو بنویس و زنده توی سندباکس قفل‌شده ببین؛ بدون شبکه.',
     'Write code and see it run in a locked-down sandbox; no network.'),
  railBtns(tabs.map(([id,ico,l])=>[id,ico,l]),tab),
  `<h3>${fa('اجرا','Run')}</h3>
   ${optHtml(chk('auto','اجرای خودکار','Auto-run',true))}
   <button class="jk-btn primary block" data-a="run">▶ ${fa('اجرا کن','Run')}</button>
   <button class="jk-btn block ghost" data-a="clearconsole">${fa('پاک‌کردن کنسول','Clear console')}</button>
   ${actionBtns()}`,
  `<div data-editors>${tabs.map(([id,,l])=>
    `<div data-editor="${id}" style="display:${id===tab?'block':'none'}">
     <div class="jk-toolbar"><b>${l}</b></div>
     <textarea class="jk-area mono" data-code="${id}" rows="11" dir="ltr" spellcheck="false">${esc(samples[kind][id]||'')}</textarea></div>`).join('')}
   </div>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش','Preview')}</b>
    <span class="jk-hint">sandbox · ${fa('بدون شبکه','no network')}</span></div>
   <iframe data-frame sandbox="allow-scripts" title="playground"
     style="width:100%;height:320px;border:1px solid var(--edge);border-radius:var(--r);background:#fff"></iframe>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('کنسول','Console')}</b></div>
   <div class="jk-out mono" data-console dir="ltr" style="min-height:70px;background:#14161f;color:#d7e0ff"></div>`);
 const frame=$(body,'[data-frame]'),consoleEl=$(body,'[data-console]');
 const code=id=>{const e=$(body,`[data-code="${id}"]`);return e?e.value:(samples[kind][id]||'');};
 function logLine(level,args){const line=document.createElement('div');
  line.style.color=level==='error'?'#ff8a80':level==='warn'?'#ffd54f':'#d7e0ff';
  line.textContent=(level==='log'?'› ':level.toUpperCase()+' ')+args.join(' ');
  consoleEl.appendChild(line);consoleEl.scrollTop=consoleEl.scrollHeight;}
 const onMsg=e=>{if(e.source!==frame.contentWindow)return;
  const d=e.data;if(d&&d.td==='console')logLine(d.level,d.args);};
 window.addEventListener('message',onMsg);onDispose(()=>window.removeEventListener('message',onMsg));
 function run(){consoleEl.innerHTML='';
  const hook='<script>(function(){var send=function(level,args){try{parent.postMessage({td:"console",level:level,args:args.map(function(a){try{return typeof a==="object"?JSON.stringify(a,null,1):String(a);}catch(e){return String(a);}})},"*");}catch(e){}};["log","warn","error","info","table"].forEach(function(l){var orig=console[l];console[l]=function(){send(l,[].slice.call(arguments));if(orig)orig.apply(console,arguments);};});window.onerror=function(m){send("error",[m]);};})();<\/script>';
  const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; media-src data: blob:">';
  const html=code('html'),css=code('css'),js=kind==='css'?'':code('js');
  const isDoc=/<html[\s>]/i.test(html);
  frame.srcdoc=isDoc?html.replace(/<head([^>]*)>/i,'<head$1>'+csp+hook)
   :'<!DOCTYPE html><html><head><meta charset="utf-8">'+csp+'<style>'+css+'</style>'+hook+
    '</head><body>'+html+(js?'<script>'+js.replace(/<\/script>/gi,'<\\/script>')+'<\/script>':'')+'</body></html>';
  ui.status(fa('اجرا شد توی سندباکس','Running in sandbox'));}
 let timer=0;
 $$(body,'[data-code]').forEach(e=>e.oninput=()=>{
  if(!$(body,'[data-o=auto]').checked)return;
  clearTimeout(timer);timer=setTimeout(run,600);});
 bindRail(body,v=>{tab=v;
  $$(body,'[data-editor]').forEach(e=>e.style.display=e.dataset.editor===v?'block':'none');});
 $(body,'[data-a=run]').onclick=run;
 $(body,'[data-a=clearconsole]').onclick=()=>{consoleEl.innerHTML='';};
 const getCode=()=>tabs.map(([id,,l])=>'/* '+l+' */\n'+code(id)).join('\n\n');
 bindActions(body,tool,getCode,'html');
 ui.onExport(()=>dlText(frame.srcdoc,tool.id+'.html','text/html;charset=utf-8'));
 ui.onSave(()=>copy(getCode()));run();}

function httpClientTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('درخواست رو از همین مرورگر بفرست. بعضی سرورها به‌خاطر CORS جواب نمی‌دن.',
     'Send requests from this browser. Some servers will refuse due to CORS.'),
  '',`<h3>${fa('تنظیمات','Settings')}</h3>
   ${optHtml(rngO('timeout','تایم‌اوت (ثانیه)','Timeout (sec)',15,1,60))}
   ${optHtml(chk('pretty','مرتب‌کردن JSON پاسخ','Pretty-print JSON response',true))}
   ${actionBtns()}`,
  `<div class="jk-toolbar">
    <select class="jk-input" data-method dir="ltr" style="width:auto">
     ${['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].map(m=>`<option>${m}</option>`).join('')}</select>
    <input class="jk-input mono" data-url dir="ltr" value="https://jsonplaceholder.typicode.com/todos/1" style="flex:1">
    <button class="jk-btn primary" data-a="send">▶ ${fa('بفرست','Send')}</button></div>
   <div class="jk-toolbar" style="margin-top:8px"><b>${fa('هدرها','Headers')}</b>
    <span class="jk-hint">${fa('هر خط: نام: مقدار','one per line: Name: value')}</span></div>
   <textarea class="jk-area mono" data-headers rows="3" dir="ltr" spellcheck="false">Accept: application/json</textarea>
   <div class="jk-toolbar" style="margin-top:8px"><b>${fa('بدنه','Body')}</b></div>
   <textarea class="jk-area mono" data-reqbody rows="4" dir="ltr" spellcheck="false" placeholder='{"title":"Anjamino"}'></textarea>
   <div data-cards style="margin-top:12px"></div>
   <div class="jk-toolbar" style="margin-top:8px"><b>${fa('پاسخ','Response')}</b></div>
   <textarea class="jk-area mono" data-out rows="12" dir="ltr" readonly placeholder="${fa('هنوز درخواستی فرستاده نشده','No request sent yet')}"></textarea>
   <div data-respheaders></div>`);
 let result='',controller=null;
 async function send(){const method=$(body,'[data-method]').value,
   url=$(body,'[data-url]').value.trim();
  const timeout=+$(body,'[data-o=timeout]').value*1000;
  controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  const t0=performance.now();
  ui.status(fa('در حال فرستادن…','Sending…'));
  try{const opts={method,headers:parseHeaderLines($(body,'[data-headers]').value),
     signal:controller.signal};
   const reqBody=$(body,'[data-reqbody]').value;
   if(!['GET','HEAD'].includes(method)&&reqBody)opts.body=reqBody;
   const res=await fetch(url,opts);
   const text=await res.text();clearTimeout(timer);
   const ms=Math.round(performance.now()-t0);
   let shown=text;
   if($(body,'[data-o=pretty]').checked){try{shown=JSON.stringify(JSON.parse(text),null,2);}catch(e){}}
   result=shown.slice(0,200000);
   $(body,'[data-out]').value=result;
   const statusTxt=HTTP_STATUS.find(s=>+s[0]===res.status);
   $(body,'[data-cards]').innerHTML=cards([
    [fa('وضعیت','Status'),res.status+' '+(statusTxt?statusTxt[1]:res.statusText)],
    [fa('زمان','Time'),fmtN(ms,0)+' ms'],
    [fa('حجم پاسخ','Response size'),fmtN(enc.encode(text).length,0)+' B'],
    [fa('نوع محتوا','Content-Type'),res.headers.get('content-type')||'—']]);
   const rh=[];res.headers.forEach((v,k)=>rh.push([k,v]));
   $(body,'[data-respheaders]').innerHTML=rh.length?
    `<div class="jk-toolbar" style="margin-top:10px"><b>${fa('هدرهای پاسخ','Response headers')}</b></div>`+
    tableHtml([fa('نام','Name'),fa('مقدار','Value')],rh):'';
   ui.status(method+' '+url+' → '+res.status+' · '+ms+' ms');
  }catch(e){clearTimeout(timer);
   const msg=e.name==='AbortError'?fa('تایم‌اوت شد','Timed out')
    :fa('درخواست نشد — احتمالاً CORS یا شبکه: ','Request failed — likely CORS or network: ')+e.message;
   $(body,'[data-out]').value='✕ '+msg;result='';
   $(body,'[data-cards]').innerHTML=cards([[fa('خطا','Error'),msg]]);
   ui.status(msg);}}
 $(body,'[data-a=send]').onclick=send;
 $(body,'[data-url]').addEventListener('keydown',e=>{if(e.key==='Enter')send();});
 bindOpts(body,[{k:'timeout',t:'range'},{k:'pretty',t:'check'}],()=>{});
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'-response.txt'));
 ui.onSave(()=>copy($(body,'[data-url]').value));}

function codeImageTool(body,tool){
 const opts=[selO('theme','تم','Theme','midnight',[['midnight','نیمه‌شب','Midnight'],['paper','کاغذی','Paper'],['forest','جنگلی','Forest'],['sunset','غروب','Sunset']]),
  txtO('title','عنوان پنجره','Window title','anjamino.js'),
  rngO('font','اندازه فونت','Font size',15,10,24),
  rngO('pad','حاشیه','Padding',36,0,90),
  rngO('radius','گردی گوشه','Corner radius',16,0,36),
  chk('lines','شماره خط','Line numbers',true),
  chk('dots','دکمه‌های پنجره','Window buttons',true)];
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('کد رو بچسبون و عکس زیباش رو دانلود کن.','Paste code and download a beautiful screenshot.'),
  '',`<h3>${fa('ظاهر','Appearance')}</h3>${optsHtml(opts)}
   <button class="jk-btn primary block" data-a="png">⬇ PNG</button>${actionBtns()}`,
  `<div class="jk-toolbar"><b>${fa('کد','Code')}</b></div>
   <textarea class="jk-area mono" data-in rows="9" dir="ltr" spellcheck="false">function anjamino(tools) {\n  // everything runs locally\n  return tools.filter(t => t.local)\n    .map(t => t.title);\n}</textarea>
   <div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش','Preview')}</b>
    <span data-size class="jk-hint"></span></div>
   <canvas class="jk-canvas" data-canvas style="width:100%"></canvas>`);
 const THEMES={midnight:{bg:'#1a1b26',bar:'#24253a',fg:'#c0caf5',kw:'#bb9af7',str:'#9ece6a',num:'#ff9e64',com:'#565f89',title:'#a9b1d6'},
  paper:{bg:'#faf7f0',bar:'#efe9dc',fg:'#2a2723',kw:'#7c3aed',str:'#12804a',num:'#d97706',com:'#9a938a',title:'#6b655c'},
  forest:{bg:'#12211a',bar:'#1a2f24',fg:'#d3f8e3',kw:'#7ee2a8',str:'#f6dc84',num:'#ffb86b',com:'#5f7a6a',title:'#a7c4b5'},
  sunset:{bg:'#2b1a2e',bar:'#3a2340',fg:'#ffe3ec',kw:'#ff8fab',str:'#ffd166',num:'#8ecae6',com:'#9d7ba8',title:'#e0b1cb'}};
 const canvas=$(body,'[data-canvas]');
 function draw(){const o=optVals(body,opts),th=THEMES[o.theme];
  const code=$(body,'[data-in]').value.replace(/\t/g,'  ');
  const ls=linesOf(code),fs=+o.font,lh=fs*1.55,pad=+o.pad,scale=2;
  const measure=document.createElement('canvas').getContext('2d');
  measure.font=fs+'px ui-monospace,Menlo,Consolas,monospace';
  const charW=measure.measureText('M').width;
  const gutter=o.lines?charW*(String(ls.length).length+2):0;
  const textW=Math.max(...ls.map(l=>measure.measureText(l).width),200);
  const W=Math.ceil(textW+gutter+pad*2+24),H=Math.ceil(ls.length*lh+pad*2+44);
  canvas.width=W*scale;canvas.height=H*scale;
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
  const rr=(x,y,w,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);
   ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
   ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();};
  ctx.fillStyle=th.bg;rr(0,0,W,H,+o.radius);ctx.fill();
  ctx.fillStyle=th.bar;rr(0,0,W,44,+o.radius);ctx.fill();
  ctx.fillRect(0,32,W,12);
  if(o.dots){['#ff5f57','#febc2e','#28c840'].forEach((c,i)=>{
   ctx.beginPath();ctx.arc(24+i*22,22,7,0,7);ctx.fillStyle=c;ctx.fill();});}
  ctx.fillStyle=th.title;ctx.font='600 13px system-ui,sans-serif';
  ctx.textAlign='center';ctx.fillText(o.title||'',W/2,27);ctx.textAlign='left';
  ctx.font=fs+'px ui-monospace,Menlo,Consolas,monospace';
  const KW=/^(const|let|var|function|return|if|else|for|while|class|import|from|export|new|await|async|def|print|public|static|void|int|fn|mut|struct|impl|package|func|go|defer|try|catch|throw|switch|case|break|continue|typeof|in|of)$/;
  ls.forEach((line,idx)=>{const y=pad+44+idx*lh+fs;
   if(o.lines){ctx.fillStyle=th.com;ctx.textAlign='right';
    ctx.fillText(String(idx+1),pad+gutter-charW,y);ctx.textAlign='left';}
   let x=pad+gutter;
   const tokens=line.match(/\/\/.*$|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*|\s+|./g)||[];
   tokens.forEach(tk=>{
    ctx.fillStyle=/^(\/\/|#)/.test(tk)?th.com:/^["'`]/.test(tk)?th.str
     :/^\d/.test(tk)?th.num:KW.test(tk)?th.kw:th.fg;
    ctx.fillText(tk,x,y);x+=measure.measureText(tk).width;});});
  $(body,'[data-size]').textContent=W+'×'+H+' @2x';
  ui.status(fa('عکس آماده‌ست','Image ready')+' · '+W+'×'+H);}
 $(body,'[data-in]').oninput=draw;bindOpts(body,opts,draw);
 $(body,'[data-a=png]').onclick=()=>canvas.toBlob(b=>dl(b,'code.png'),'image/png');
 bindActions(body,tool,()=>$(body,'[data-in]').value,'txt');
 ui.onExport(()=>canvas.toBlob(b=>dl(b,'code.png'),'image/png'));
 ui.onSave(()=>copy($(body,'[data-in]').value));draw();}

function keyboardTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('یه کلید بزن؛ کد و مشخصاتش رو ببین.','Press any key to see its code and details.'),
  '',`<h3>${fa('تاریخچه','History')}</h3><div data-history class="jk-hint">—</div>
   <button class="jk-btn block ghost" data-a="clearhist">${fa('پاک‌کردن تاریخچه','Clear history')}</button>
   ${actionBtns()}`,
  `<div class="jk-out" data-pad tabindex="0" style="text-align:center;padding:44px 16px;cursor:pointer;outline:none">
    <div data-key style="font-size:54px;font-weight:900">⌨️</div>
    <p class="jk-hint">${fa('اینجا کلیک کن و یه کلید بزن','Click here and press a key')}</p></div>
   <div data-cards style="margin-top:12px"></div>`);
 const hist=[];let result='';
 const pad=$(body,'[data-pad]');
 function show(e){e.preventDefault();
  const mods=[e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',e.metaKey&&'Meta'].filter(Boolean);
  $(body,'[data-key]').textContent=e.key===' '?'Space':e.key;
  const rows=[[fa('کلید','Key'),e.key],['Code',e.code],
   ['KeyCode',String(e.keyCode||e.which)],[fa('محل','Location'),
    [fa('استاندارد','Standard'),fa('چپ','Left'),fa('راست','Right'),fa('نام‌پد','Numpad')][e.location]||String(e.location)],
   [fa('تکرار','Repeat'),e.repeat?fa('بله','Yes'):fa('نه','No')],
   [fa('ترکیبی','Modifiers'),mods.join(' + ')||'—']];
  $(body,'[data-cards]').innerHTML=cards(rows);
  result=rows.map(r=>r[0]+': '+r[1]).join('\n');
  hist.unshift((mods.length?mods.join('+')+'+':'')+e.key+' ('+e.code+')');
  $(body,'[data-history]').innerHTML=hist.slice(0,12).map(h=>`<div class="mono" dir="ltr">${esc(h)}</div>`).join('');
  ui.status(e.key+' · '+e.code);}
 pad.addEventListener('keydown',show);
 pad.onclick=()=>pad.focus();
 $(body,'[data-a=clearhist]').onclick=()=>{hist.length=0;
  $(body,'[data-history]').textContent='—';};
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));
 setTimeout(()=>pad.focus(),50);}

function browserInfoTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('مشخصات همین مرورگر و دستگاه، زنده.','Live details of this browser and device.'),
  '',`<h3>${fa('قابلیت‌ها','Capabilities')}</h3><div data-caps></div>${actionBtns()}`,
  `<div data-cards></div>
   <div class="jk-toolbar" style="margin-top:12px"><b>User-Agent</b></div>
   <textarea class="jk-area mono" data-ua rows="3" dir="ltr" readonly></textarea>`);
 function run(){const n=navigator,s=screen;
  const rows=[
   [fa('زبان','Language'),n.language||'—'],
   [fa('زبان‌ها','Languages'),(n.languages||[]).join(', ')||'—'],
   [fa('پلتفرم','Platform'),n.platform||'—'],
   [fa('هسته‌های CPU','CPU cores'),String(n.hardwareConcurrency||'—')],
   [fa('حافظه دستگاه','Device memory'),n.deviceMemory?n.deviceMemory+' GB':'—'],
   [fa('لمسی','Touch points'),String(n.maxTouchPoints||0)],
   [fa('آنلاین','Online'),n.onLine?fa('بله','Yes'):fa('نه','No')],
   [fa('کوکی فعال','Cookies enabled'),n.cookieEnabled?fa('بله','Yes'):fa('نه','No')],
   [fa('صفحه نمایش','Screen'),s.width+'×'+s.height+' · '+s.colorDepth+'-bit'],
   [fa('پنجره','Viewport'),window.innerWidth+'×'+window.innerHeight],
   [fa('نسبت پیکسل','Pixel ratio'),String(window.devicePixelRatio||1)],
   [fa('منطقه زمانی','Time zone'),Intl.DateTimeFormat().resolvedOptions().timeZone||'—'],
   [fa('تم ترجیحی','Preferred theme'),matchMedia('(prefers-color-scheme: dark)').matches?fa('تیره','Dark'):fa('روشن','Light')],
   [fa('اتصال','Connection'),n.connection?(n.connection.effectiveType||'')+' · '+(n.connection.downlink||'?')+' Mbps':'—']];
  $(body,'[data-cards]').innerHTML=cards(rows);
  $(body,'[data-ua]').value=n.userAgent;
  const caps=[['WebCrypto',!!(crypto&&crypto.subtle)],['Clipboard',!!navigator.clipboard],
   ['Service Worker','serviceWorker' in navigator],['WebGL',!!document.createElement('canvas').getContext('webgl')],
   ['WebAssembly',typeof WebAssembly!=='undefined'],['IndexedDB',typeof indexedDB!=='undefined'],
   ['Geolocation','geolocation' in navigator],['Notifications','Notification' in window],
   ['Share API',!!navigator.share],['Vibration',!!navigator.vibrate]];
  $(body,'[data-caps]').innerHTML=caps.map(([k,v])=>
   `<div class="jk-card" style="justify-content:space-between"><span>${k}</span><b>${v?'✅':'✕'}</b></div>`).join('');
  ui.status(fa('زنده از همین دستگاه','Live from this device'));
  return rows.map(r=>r[0]+': '+r[1]).join('\n')+'\nUA: '+n.userAgent;}
 let result=run();
 const onResize=()=>{result=run();};
 window.addEventListener('resize',onResize);
 onDispose(()=>window.removeEventListener('resize',onResize));
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));}

function chmodTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('تیک‌ها رو بزن؛ عدد اکتال و نمادی زنده ساخته می‌شه.',
     'Tick the boxes; octal and symbolic modes update live.'),
  '',`<h3>${fa('ماسک پیش‌فرض (umask)','Umask')}</h3>
   ${optHtml(txtO('umask','umask','Umask','022'))}
   <h3>${fa('پیش‌تنظیم‌ها','Presets')}</h3>
   ${[['755',fa('برنامه اجرایی','Executable')],['644',fa('فایل معمولی','Regular file')],
      ['600',fa('فایل خصوصی','Private file')],['777',fa('همه‌چیز برای همه','Everyone everything')],
      ['400',fa('فقط خواندن مالک','Owner read-only')]]
     .map(([v,l])=>`<button class="jk-btn block" data-preset="${v}">${v} · ${l}</button>`).join('')}
   ${actionBtns()}`,
  `<div data-grid></div><div data-cards style="margin-top:12px"></div>
   <div class="jk-toolbar" style="margin-top:8px"><b>chmod</b></div>
   <input class="jk-input mono big" data-out dir="ltr" readonly>`);
 const WHO=[[fa('مالک','Owner'),'u'],[fa('گروه','Group'),'g'],[fa('بقیه','Others'),'o']];
 const PERM=[[fa('خواندن','Read'),'r',4],[fa('نوشتن','Write'),'w',2],[fa('اجرا','Execute'),'x',1]];
 $(body,'[data-grid]').innerHTML=tableHtml([''].concat(PERM.map(p=>p[0])),
  WHO.map(([label],wi)=>[label].concat(PERM.map(([,sym,val])=>
   'CHECK:'+wi+':'+val+':'+sym)))).replace(/CHECK:(\d):(\d):(\w)/g,
   (m,wi,val,sym)=>`<label class="jk-check" style="justify-content:center"><input type="checkbox" data-perm="${wi}:${val}" ${(+val===4||(+val===2&&wi==='0')||+val===1&&wi==='0')?'checked':''}> ${sym}</label>`);
 let result='';
 function run(){let mode=0;const digits=[0,0,0];
  $$(body,'[data-perm]').forEach(c=>{if(!c.checked)return;
   const[wi,val]=c.dataset.perm.split(':').map(Number);
   digits[wi]+=val;mode|=val<<(6-wi*3);});
  const octal=digits.join('');
  const sym=digits.map(d=>'rwxrwxrwx'.split('').filter((_,i)=>false).join('')||
    [4,2,1].map((v,i)=>d&v?'rwx'[i]:'-').join('')).join('');
  const umask=parseInt($(body,'[data-o=umask]').value||'022',8)||0;
  const fileMode=0o666&~umask,dirMode=0o777&~umask;
  result='chmod '+octal+' file';
  $(body,'[data-out]').value=result;
  $(body,'[data-cards]').innerHTML=cards([
   [fa('اکتال','Octal'),octal],[fa('نمادی','Symbolic'),sym],
   [fa('فایل جدید با این umask','New file with umask'),fileMode.toString(8).padStart(3,'0')],
   [fa('پوشه جدید با این umask','New dir with umask'),dirMode.toString(8).padStart(3,'0')]]);
  ui.status(octal+' · '+sym);}
 $$(body,'[data-perm]').forEach(c=>c.onchange=run);
 $(body,'[data-o=umask]').oninput=run;
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{const d=b.dataset.preset.split('').map(Number);
  $$(body,'[data-perm]').forEach(c=>{const[wi,val]=c.dataset.perm.split(':').map(Number);
   c.checked=!!(d[wi]&val);});run();});
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

/* ================= Developer tool configs ================= */
const TIP_ENC=['متن رو بنویس؛ تبدیل زنده‌ست و برعکسش هم می‌تونی بری.','Type text; conversion is live and reversible.'];
const dirSeg=(v)=>segO('dir','جهت','Direction',v||'enc',[['enc','کدگذاری','Encode'],['dec','رمزگشایی','Decode']]);
const JSON_SAMPLE='{\n  "name": "Anjamino",\n  "local": true,\n  "tools": ["markdown", "regex", "jwt"],\n  "stats": { "text": 61, "developer": 91 }\n}';
const DEV_RENDER={
 'regex-tester':(b,t)=>regexTool(b,t),
 'regex-library':(b,t)=>regexTool(b,t,REGEX_LIB[0]),
 'diff-checker':(b,t)=>diffTool(b,t,'json-capable'),
 'jwt-decoder':jwtDecoderTool,
 'jwt-generator':jwtGeneratorTool,
 'base64':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Anjamino — local tools ✓',file:'*/*',
   opts:[chk('urlsafe','URL-safe با \u2066-\u2069 و \u2066_\u2069','URL-safe (- and _)',false),
    chk('wrap','شکستن خط هر ۷۶ نویسه','Wrap at 76 chars',false),
    chk('dataurl','خروجی Data URL','Data URL output',false)],
   onFile:async(f,state,inp)=>{state.fileBytes=new Uint8Array(await f.arrayBuffer());
    state.fileType=f.type||'application/octet-stream';inp.value='📄 '+f.name;},
   run:(s,o,state)=>{const bytes=state.fileBytes||enc.encode(s);
    let out=o.urlsafe?b64urlEnc(bytes):b64encBytes(bytes);
    if(o.dataurl)out='data:'+(state.fileType||'text/plain;charset=utf-8')+';base64,'+out;
    if(o.wrap)out=out.replace(/(.{76})/g,'$1\n');
    return{out,stats:cards([[fa('بایت ورودی','Input bytes'),fmtN(bytes.length,0)],
     [fa('نویسه خروجی','Output chars'),fmtN(out.length,0)]])};},swap:true}),
 'base64-decode':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'QW5qYW1pbm8g4oCUIGxvY2FsIHRvb2xzIOKckw==',
   opts:[chk('urlsafe','ورودی URL-safe است','Input is URL-safe',false)],
   extraActions:`<button class="jk-btn block ghost" data-a="dlbin">⬇ ${fa('دانلود به‌صورت فایل','Download as file')}</button>`,
   bind:(body,run,state)=>{const btn=$(body,'[data-a=dlbin]');
    if(btn)btn.onclick=()=>{try{const s=$(body,'[data-in]').value.replace(/^data:[^,]*,/,'');
      dl(new Blob([b64urlDec(s)]),'decoded.bin');}catch(e){}};},
   run:(s,o)=>{const clean=s.replace(/^data:[^,]*,/,'').trim();
    const bytes=o.urlsafe?b64urlDec(clean):b64decBytes(clean);
    let text;try{text=dec.decode(bytes);}catch(e){text=fa('داده باینریه — از دانلود فایل استفاده کن','(binary data — use Download as file)');}
    return{out:text,stats:cards([[fa('بایت','Bytes'),fmtN(bytes.length,0)]])};},swap:true}),
 'url-encoder':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'anjamino tools?lang=fa&name=محمد',
   opts:[segO('mode','حالت','Mode','component',[['component','بخش URL','Component'],['uri','کل URL','Full URI'],['query','پارامترها','Query params']])],
   swap:true,run:(s,o)=>o.mode==='uri'?encodeURI(s)
     :o.mode==='query'?linesOf(s).map(l=>{const i=l.indexOf('=');
       return i>0?encodeURIComponent(l.slice(0,i))+'='+encodeURIComponent(l.slice(i+1)):encodeURIComponent(l);}).join('&')
     :encodeURIComponent(s)}),
 'url-decoder':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'anjamino%20tools%3Flang%3Dfa',
   opts:[chk('plus','+ یعنی فاصله','+ means space',true)],swap:true,
   run:(s,o)=>decodeURIComponent(o.plus?s.replace(/\+/g,' '):s)}),
 'html-entities':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'<p>Anjamino & "tools" — انجامینو</p>',
   opts:[segO('mode','حالت','Mode','named',[['named','نام‌دار','Named'],['decimal','عددی','Decimal'],['hex','هگز','Hex']])],
   swap:true,run:(s,o)=>htmlEntitiesEncode(s,o.mode)}),
 'html-decode':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'&lt;p&gt;Anjamino &amp; &#x627;&#1606;&#1580;&#1575;&#1605;&#1740;&#1606;&#1608;&lt;/p&gt;',
   swap:true,run:s=>htmlEntitiesDecode(s)}),
 'hash-generator':(b,t)=>workbench(b,t,{tip:['از متن یا فایل هش بگیر؛ SHA و HMAC روی دستگاه.','Hash text or a file; SHA and HMAC on-device.'],
   sample:'Anjamino',file:'*/*',
   opts:[selO('algo','الگوریتم','Algorithm','SHA-256',
     ['SHA-1','SHA-256','SHA-384','SHA-512'].map(a=>[a,a,a])),
    txtO('hmac','کلید HMAC (اختیاری)','HMAC key (optional)',''),
    chk('upper','حروف بزرگ','Uppercase hex',false)],
   onFile:async(f,state,inp)=>{state.fileBytes=new Uint8Array(await f.arrayBuffer());
    inp.value='📄 '+f.name+' ('+f.size+' B)';},
   run:async(s,o,state)=>{const bytes=state.fileBytes||enc.encode(s);let digest;
    if(o.hmac){const key=await crypto.subtle.importKey('raw',enc.encode(o.hmac),
      {name:'HMAC',hash:o.algo},false,['sign']);
     digest=await crypto.subtle.sign('HMAC',key,bytes);}
    else digest=await crypto.subtle.digest(o.algo,bytes);
    let hex=bytesHex(digest);if(o.upper)hex=hex.toUpperCase();
    return{out:hex,stats:cards([[fa('الگوریتم','Algorithm'),(o.hmac?'HMAC-':'')+o.algo],
     [fa('طول','Length'),fmtN(hex.length*4,0)+' bit']])};}}),
 'uuid-generator':(b,t)=>formbench(b,t,{tip:['UUID نسخه ۴ یا ۷ بساز.','Generate UUID v4 or time-ordered v7.'],
   regen:true,opts:[segO('ver','نسخه','Version','v4',[['v4','v4 (تصادفی)','v4 (random)'],['v7','v7 (زمانی)','v7 (time-ordered)']]),
    rngO('count','تعداد','Count',5,1,100),chk('upper','حروف بزرگ','Uppercase',false),
    chk('braces','با آکولاد {}','With braces {}',false)],
   run:o=>{const list=Array.from({length:o.count},()=>o.ver==='v7'?uuidV7():uuidV4())
     .map(u=>(o.upper?u.toUpperCase():u)).map(u=>o.braces?'{'+u+'}':u);
    return{out:list.join('\n'),cards:[[fa('ساخته شد','Generated'),fmtN(list.length,0)]]};}}),
 'nanoid-generator':(b,t)=>formbench(b,t,{tip:['شناسه کوتاه و امن برای URL بساز.','Short, URL-safe random IDs.'],
   regen:true,opts:[rngO('len','طول','Length',21,4,64),rngO('count','تعداد','Count',5,1,100),
    txtO('alphabet','الفبای سفارشی (اختیاری)','Custom alphabet (optional)','')],
   run:o=>({out:Array.from({length:o.count},()=>nanoid(o.len,o.alphabet||undefined)).join('\n')})}),
 'timestamp-converter':(b,t)=>formbench(b,t,{tip:['بین Unix time و تاریخ تبدیل کن، با منطقه زمانی.','Convert Unix time and dates, with time zones.'],
   opts:[txtO('value','مقدار (ثانیه، میلی‌ثانیه یا تاریخ ISO)','Value (sec, ms or ISO date)','','1735689600','ltr'),
    segO('unit','واحد ورودی عددی','Numeric unit','auto',[['auto','خودکار','Auto'],['s','ثانیه','Seconds'],['ms','میلی‌ثانیه','Milliseconds']]),
    selO('tz','منطقه زمانی','Time zone','Asia/Tehran',
     ['Asia/Tehran','UTC','Europe/London','Europe/Berlin','America/New_York','Asia/Dubai','Asia/Tokyo'].map(z=>[z,z,z]))],
   extraRight:`<button class="jk-btn block" data-a="now">🕐 ${fa('همین الان','Now')}</button>`,
   bind:(body,run)=>{const btn=$(body,'[data-a=now]');
    if(btn)btn.onclick=()=>{$(body,'[data-o=value]').value=String(Math.floor(Date.now()/1000));run();};},
   run:o=>{const raw=(o.value||'').trim();let date;
    if(!raw)date=new Date();
    else if(/^-?\d+(\.\d+)?$/.test(latin(raw))){let n=parseFloat(latin(raw));
     if(o.unit==='ms'||(o.unit==='auto'&&Math.abs(n)>1e11))date=new Date(n);
     else date=new Date(n*1000);}
    else{date=new Date(latin(raw));if(isNaN(date))throw new Error(fa('تاریخ خوانا نیست','Unrecognized date'));}
    const inTz=new Intl.DateTimeFormat(L==='fa'?'fa-IR':'en-GB',
     {timeZone:o.tz,dateStyle:'full',timeStyle:'medium'}).format(date);
    const rel=Math.round((date-Date.now())/1000);
    const relTxt=Math.abs(rel)<60?fa('همین حدود','about now')
     :fmtN(Math.abs(Math.round(rel/60)),0)+' '+fa('دقیقه','min')+' '+(rel>0?fa('دیگه','from now'):fa('پیش','ago'));
    const rows=[[fa('Unix (ثانیه)','Unix (seconds)'),String(Math.floor(date.getTime()/1000))],
     [fa('Unix (میلی‌ثانیه)','Unix (ms)'),String(date.getTime())],
     ['ISO 8601',date.toISOString()],[fa('در ' ,'In ')+o.tz,inTz],
     ['UTC',date.toUTCString()],[fa('نسبی','Relative'),relTxt]];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'sql-formatter':(b,t)=>workbench(b,t,{tip:['SQL رو خوانا و مرتب کن.','Format and highlight SQL.'],
   sample:"select u.id,u.name,count(o.id) as orders from users u left join orders o on o.user_id=u.id where u.active=1 and o.total>100 group by u.id,u.name order by orders desc limit 10;",
   ext:'sql',apply:true,
   opts:[selO('dialect','گویش','Dialect','postgres',[['postgres','PostgreSQL','PostgreSQL'],['mysql','MySQL','MySQL'],['sqlite','SQLite','SQLite'],['sqlserver','SQL Server','SQL Server'],['standard','استاندارد','Standard']]),
    segO('kwCase','حروف کلیدواژه‌ها','Keyword case','upper',[['upper','UPPER','UPPER'],['lower','lower','lower']])],
   run:(s,o)=>sqlFormat(s,o)}),
 'sql-minifier':(b,t)=>workbench(b,t,{tip:['SQL رو یک خطی و کم‌حجم کن.','Collapse SQL onto a single line.'],
   sample:'SELECT id, name\nFROM users\nWHERE active = 1 -- only active\nORDER BY name;',ext:'sql',apply:true,
   run:s=>{const out=sqlMinify(s);
    return{out,stats:cards([[fa('حجم قبل','Before'),fmtN(s.length,0)],
     [fa('حجم بعد','After'),fmtN(out.length,0)],
     [fa('صرفه‌جویی','Saved'),fmtN(s.length?100-out.length/s.length*100:0,0)+'٪']])};}}),
 'yaml-formatter':(b,t)=>workbench(b,t,{tip:['YAML رو اعتبارسنجی و مرتب کن.','Validate and format YAML.'],
   sample:'name: Anjamino\nlocal: true\ntools:\n  - markdown\n  - regex\nstats:\n  text: 61\n  developer: 91',
   ext:'yaml',apply:true,
   run:s=>{const v=parseYaml(s);
    return{out:toYaml(v)+'\n',status:'✅ '+fa('YAML معتبره','Valid YAML')};}}),
 'yaml-json':(b,t)=>workbench(b,t,{tip:['بین YAML و JSON دوطرفه تبدیل کن.','Convert between YAML and JSON both ways.'],
   sample:'name: Anjamino\nlocal: true\ntools: [markdown, regex]',
   opts:[segO('dir','جهت','Direction','y2j',[['y2j','YAML ← JSON','YAML → JSON'],['j2y','JSON ← YAML','JSON → YAML']])],
   swap:true,run:(s,o)=>o.dir==='y2j'?JSON.stringify(parseYaml(s),null,2):toYaml(parseJson(s))+'\n'}),
 'xml-formatter':(b,t)=>workbench(b,t,{tip:['XML رو زیبا یا فشرده کن و اعتبارسنجی کن.','Pretty-print, minify and validate XML.'],
   sample:'<catalog><tool id="markdown"><name>Markdown Editor</name><local>true</local></tool><tool id="regex"><name>Regex Tester</name></tool></catalog>',
   ext:'xml',apply:true,
   opts:[rngO('indent','تورفتگی','Indent',2,0,8),chk('minify','فشرده‌سازی','Minify instead',false)],
   run:(s,o)=>{xmlParse(s);
    return{out:o.minify?s.replace(/>\s+</g,'><').trim():xmlFormat(s,o.indent),
     status:'✅ '+fa('XML معتبره','Valid XML')};}}),
 'xml-validator':(b,t)=>workbench(b,t,{tip:['ببین XML درست ساخته شده یا نه.','Check that XML is well-formed.'],
   sample:'<root><item id="1">Anjamino</item></root>',ext:'xml',
   run:s=>{try{const doc=xmlParse(s);
     const root=doc?doc.documentElement:null;
     const count=doc?doc.getElementsByTagName('*').length:0;
     return{out:'✅ '+fa('XML معتبره','Valid XML'),
      stats:cards([[fa('عنصر ریشه','Root element'),root?root.tagName:'—'],
       [fa('تعداد عنصرها','Elements'),fmtN(count,0)]]),
      status:'✅ '+fa('معتبر','Valid')};
    }catch(e){return{out:'✕ '+e.message,status:'✕ '+fa('نامعتبر','Invalid')};}}}),
 'cron-helper':(b,t)=>formbench(b,t,{tip:['عبارت cron رو توضیح بده و اجراهای بعدی رو ببین.','Explain cron schedules and preview next runs.'],
   opts:[txtO('expr','عبارت cron','Cron expression','30 8 * * 6')],
   extraRight:`<h3>${fa('پیش‌تنظیم‌ها','Presets')}</h3>`+
    [['* * * * *',fa('هر دقیقه','Every minute')],['0 * * * *',fa('هر ساعت','Hourly')],
     ['0 0 * * *',fa('روزانه نیمه‌شب','Daily midnight')],['0 9 * * 1-5',fa('روزهای کاری ۹ صبح','Weekdays 9am')],
     ['*/15 * * * *',fa('هر ۱۵ دقیقه','Every 15 minutes')],['0 0 1 * *',fa('ماهانه','Monthly')]]
     .map(([v,l])=>`<button class="jk-btn block" data-preset="${v}">${l} · <span class="mono" dir="ltr">${v}</span></button>`).join(''),
   bind:(body,run)=>{$$(body,'[data-preset]').forEach(btn=>btn.onclick=()=>{
     $(body,'[data-o=expr]').value=btn.dataset.preset;run();});},
   run:o=>{const explain=cronExplain(o.expr);
    const next=cronNext(o.expr,5);
    const rows=next.map(d=>d.toLocaleString(L==='fa'?'fa-IR':'en-GB',
     {weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}));
    return{out:explain+'\n\n'+fa('اجراهای بعدی:','Next runs:')+'\n'+rows.join('\n'),
     cards:[[fa('توضیح','Meaning'),explain],[fa('اجرای بعدی','Next run'),rows[0]||'—']],
     preview:`<div class="jk-toolbar" style="margin-top:10px"><b>${fa('۵ اجرای بعدی','Next 5 runs')}</b></div>`+
      rows.map(r=>`<div class="jk-card">🕐 ${esc(r)}</div>`).join('')};}}),
 'http-status':(b,t)=>referenceTool(b,t,'status'),
 'mime-lookup':(b,t)=>referenceTool(b,t,'mime'),
 'http-headers-reference':(b,t)=>referenceTool(b,t,'headers'),
 'git-commands':(b,t)=>referenceTool(b,t,'git'),
 'user-agent':(b,t)=>parsebench(b,t,{tip:['مشخصات مرورگر، موتور، سیستم‌عامل و دستگاه رو از UA دربیار.','Parse browser, engine, OS and device from a UA string.'],
   sample:typeof navigator!=='undefined'?navigator.userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36',
   inLabel:['رشته User-Agent','User-Agent string'],
   extraRight:`<button class="jk-btn block" data-a="mine">${fa('UA مرورگر من','My browser UA')}</button>`,
   bind:(body,run,state)=>{const btn=$(body,'[data-a=mine]');
    if(btn)btn.onclick=()=>{const pin=$(body,'[data-pin]');
     pin.value=navigator.userAgent;state.pin=pin.value;run();};},
   run:s=>{const ua=s||'';
    const browser=/Edg\//.test(ua)?'Microsoft Edge':/OPR\//.test(ua)?'Opera'
     :/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome'
     :/Safari\//.test(ua)?'Safari':fa('نامشخص','Unknown');
    const ver=(ua.match(/(?:Edg|OPR|Firefox|Chrome|Version)\/([\d.]+)/)||[])[1]||'—';
    const engine=/Gecko\/|Firefox/.test(ua)&&!/like Gecko/.test(ua)?'Gecko'
     :/AppleWebKit/.test(ua)?'WebKit/Blink':fa('نامشخص','Unknown');
    const os=/Android ([\d.]+)/.test(ua)?'Android '+ua.match(/Android ([\d.]+)/)[1]
     :/iPhone|iPad/.test(ua)?'iOS '+(ua.match(/OS ([\d_]+)/)||[])[1]?.replace(/_/g,'.')||'iOS'
     :/Windows NT ([\d.]+)/.test(ua)?'Windows '+ua.match(/Windows NT ([\d.]+)/)[1]
     :/Mac OS X/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':fa('نامشخص','Unknown');
    const device=/Mobile|Android|iPhone/.test(ua)?fa('موبایل','Mobile')
     :/iPad|Tablet/.test(ua)?fa('تبلت','Tablet'):fa('دسکتاپ','Desktop');
    const rows=[[fa('مرورگر','Browser'),browser+' '+ver],[fa('موتور','Engine'),engine],
     [fa('سیستم‌عامل','OS'),os],[fa('دستگاه','Device'),device],
     ['Bot',/bot|crawl|spider/i.test(ua)?fa('بله','Yes'):fa('نه','No')]];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'browser-info':browserInfoTool,
 'keyboard-tester':keyboardTool,
 'hex-encoder':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Anjamino ✓',
   opts:[chk('spaces','فاصله بین بایت‌ها','Space between bytes',true),
    chk('upper','حروف بزرگ','Uppercase',false),chk('prefix','پیشوند 0x','0x prefix',false)],
   swap:true,run:(s,o)=>{let parts=[...enc.encode(s)].map(x=>x.toString(16).padStart(2,'0'));
    if(o.upper)parts=parts.map(x=>x.toUpperCase());
    if(o.prefix)parts=parts.map(x=>'0x'+x);
    return parts.join(o.spaces?' ':'');}}),
 'hex-decoder':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'41 6e 6a 61 6d 69 6e 6f',
   swap:true,run:s=>dec.decode(hexBytes(s.replace(/0x/gi,'')))}),
 'binary-converter':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Hi',
   opts:[dirSeg(),chk('spaces','فاصله بین بایت‌ها','Space between bytes',true)],
   swap:true,run:(s,o)=>o.dir==='enc'
     ?[...enc.encode(s)].map(x=>x.toString(2).padStart(8,'0')).join(o.spaces?' ':'')
     :dec.decode(new Uint8Array(s.trim().split(/[\s]+/).filter(Boolean)
       .map(x=>parseInt(x,2))))}),
 'ascii-converter':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Anjamino',
   opts:[dirSeg(),selO('sep','جداکننده','Separator',' ',[[' ','فاصله','Space'],[', ',', ',', '],['\n','خط جدید','New line']])],
   swap:true,run:(s,o)=>o.dir==='enc'
     ?[...enc.encode(s)].join(o.sep==='\\n'?'\n':o.sep)
     :dec.decode(new Uint8Array(s.trim().split(/[\s,]+/).filter(Boolean).map(Number)))}),
 'octal-converter':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Anjamino',
   opts:[dirSeg()],swap:true,
   run:(s,o)=>o.dir==='enc'?[...enc.encode(s)].map(x=>x.toString(8).padStart(3,'0')).join(' ')
     :dec.decode(new Uint8Array(s.trim().split(/[\s,]+/).filter(Boolean).map(x=>parseInt(x,8))))}),
 'unicode-converter':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'انجامینو Anjamino ✓',
   opts:[dirSeg(),segO('style','سبک','Style','u',[['u','\\uXXXX','\\uXXXX'],['html','&#xXXXX;','&#xXXXX;'],['css','\\XXXX','\\XXXX (CSS)']])],
   swap:true,run:(s,o)=>{if(o.dir==='dec')
     return s.replace(/\\u\{([0-9a-f]+)\}/gi,(m,h)=>String.fromCodePoint(parseInt(h,16)))
      .replace(/\\u([0-9a-f]{4})/gi,(m,h)=>String.fromCharCode(parseInt(h,16)))
      .replace(/&#x([0-9a-f]+);/gi,(m,h)=>String.fromCodePoint(parseInt(h,16)))
      .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d));
    return [...s].map(c=>{const cp=c.codePointAt(0);
     if(cp<128&&/[A-Za-z0-9 ]/.test(c))return c;
     return o.style==='html'?'&#x'+cp.toString(16).toUpperCase()+';'
      :o.style==='css'?'\\'+cp.toString(16).toUpperCase()+' '
      :cp>0xFFFF?'\\u{'+cp.toString(16).toUpperCase()+'}'
      :'\\u'+cp.toString(16).toUpperCase().padStart(4,'0');}).join('');}}),
 'code-point-converter':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Aان✓😀',
   opts:[dirSeg()],swap:true,
   run:(s,o)=>o.dir==='enc'?[...s].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' ')
     :s.trim().split(/[\s,]+/).filter(Boolean)
       .map(x=>String.fromCodePoint(parseInt(x.replace(/^U\+/i,''),16))).join('')}),
 'base32-encoder':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'Anjamino secret',
   opts:[dirSeg()],swap:true,
   run:(s,o)=>o.dir==='enc'?base32Enc(enc.encode(s)):dec.decode(base32Dec(s))}),
 'rot13':(b,t)=>workbench(b,t,{tip:['رمز چرخشی کلاسیک حروف.','The classic letter-rotation cipher.'],
   sample:'Hello Anjamino',opts:[rngO('shift','چرخش','Shift',13,1,25)],swap:true,
   run:(s,o)=>rotN(s,o.shift)}),
 'morse-code':(b,t)=>workbench(b,t,{tip:TIP_ENC,sample:'SOS ANJAMINO',
   opts:[dirSeg()],swap:true,
   run:(s,o)=>o.dir==='enc'
     ?s.toLowerCase().split(' ').map(w=>[...w].map(c=>MORSE[c]||'').filter(Boolean).join(' ')).join(' / ')
     :s.trim().split(/\s*\/\s*/).map(w=>w.trim().split(/\s+/)
       .map(c=>MORSE_REV[c]||'').join('')).join(' ').toUpperCase()}),
 'unicode-inspector':(b,t)=>workbench(b,t,{tip:['کد، بایت‌ها و نوع هر نویسه رو ببین.','Code point, UTF-8/16 bytes and type of every character.'],
   sample:'Aان✓😀',htmlOut:true,
   run:s=>{const rows=[...s].slice(0,200).map(c=>{const cp=c.codePointAt(0);
     return[c,'U+'+cp.toString(16).toUpperCase().padStart(4,'0'),String(cp),
      bytesHex(enc.encode(c)).toUpperCase().replace(/(..)/g,'$1 ').trim(),
      cp<128?'ASCII':cp<0x800?'2-byte':cp<0x10000?'3-byte':'4-byte'];});
    return{out:rows.map(r=>r.join('\t')).join('\n'),
     html:tableHtml([fa('نویسه','Char'),'Code point',fa('ده‌دهی','Decimal'),'UTF-8',fa('نوع','Type')],rows)};}}),
};
Object.assign(DEV_RENDER,{
 'json-minifier':(b,t)=>workbench(b,t,{tip:['فاصله‌های JSON رو حذف کن و حجم ذخیره‌شده رو ببین.','Remove whitespace and see the size saved.'],
   sample:JSON_SAMPLE,ext:'json',apply:true,
   run:s=>{const out=JSON.stringify(parseJson(s));
    return{out,stats:cards([[fa('قبل','Before'),fmtN(enc.encode(s).length,0)+' B'],
     [fa('بعد','After'),fmtN(enc.encode(out).length,0)+' B'],
     [fa('صرفه‌جویی','Saved'),fmtN(s.length?100-out.length/s.length*100:0,1)+'٪']])};}}),
 'json-sort-keys':(b,t)=>workbench(b,t,{tip:['کلیدها رو در همه سطح‌ها الفبایی کن.','Alphabetize keys at every level.'],
   sample:'{"zebra":1,"apple":{"y":2,"b":3},"mango":[3,1,2]}',ext:'json',apply:true,
   opts:[rngO('indent','تورفتگی','Indent',2,0,8)],
   run:(s,o)=>JSON.stringify(sortKeysDeep(parseJson(s)),null,o.indent)}),
 'json-flatten':(b,t)=>workbench(b,t,{tip:['آبجکت تودرتو رو به کلیدهای نقطه‌ای تبدیل کن.','Nested objects to dot-path keys.'],
   sample:'{"user":{"name":"Anjamino","tags":["local","fast"]},"active":true}',ext:'json',apply:true,
   opts:[txtO('sep','جداکننده','Separator','.')],
   run:(s,o)=>JSON.stringify(flattenJson(parseJson(s),o.sep||'.'),null,2)}),
 'json-unflatten':(b,t)=>workbench(b,t,{tip:['کلیدهای نقطه‌ای رو به JSON تودرتو برگردون.','Dot-path keys back to nested JSON.'],
   sample:'{"user.name":"Anjamino","user.tags.0":"local","active":true}',ext:'json',apply:true,
   opts:[txtO('sep','جداکننده','Separator','.')],
   run:(s,o)=>JSON.stringify(unflattenJson(parseJson(s),o.sep||'.'),null,2)}),
 'json-escape':(b,t)=>workbench(b,t,{tip:['متن رو به رشته JSON تبدیل کن.','Turn text into a JSON string literal.'],
   sample:'He said "سلام"\nnew line',opts:[chk('quotes','با نقل‌قول دورش','Include quotes',true)],
   swap:true,run:(s,o)=>{const out=JSON.stringify(s);return o.quotes?out:out.slice(1,-1);}}),
 'json-unescape':(b,t)=>workbench(b,t,{tip:['رشته JSON رو به متن برگردون.','Turn a JSON string literal back into text.'],
   sample:'"He said \\"سلام\\"\\nnew line"',swap:true,
   run:s=>{const x=s.trim();return parseJson(x.startsWith('"')?x:'"'+x+'"');}}),
 'json-path':(b,t)=>workbench(b,t,{tip:['با $.store.book[*].title روی JSON کوئری بزن.','Query JSON with $.store.book[*].title and filters.'],
   sample:'{"store":{"book":[{"title":"A","price":8},{"title":"B","price":12}],"bicycle":{"color":"red"}}}',
   ext:'json',opts:[txtO('path','مسیر JSONPath','JSONPath','$.store.book[*].title')],
   run:(s,o)=>{const found=jsonPathQuery(parseJson(s),o.path);
    return{out:JSON.stringify(found.length===1?found[0]:found,null,2),
     stats:cards([[fa('نتیجه‌ها','Results'),fmtN(found.length,0)]]),
     status:fmtN(found.length,0)+' '+fa('نتیجه','results')};}}),
 'json-to-typescript':(b,t)=>workbench(b,t,{tip:['از نمونه JSON اینترفیس TypeScript بساز.','Generate interfaces from a JSON sample.'],
   sample:'[{"id":1,"name":"Anjamino","tags":["local"],"owner":{"id":2,"email":"hi@example.com"}},{"id":2,"name":"Tools","tags":[]}]',
   ext:'ts',opts:[txtO('root','نام ریشه','Root name','Root'),
    chk('optional','فیلدهای گمشده اختیاری بشن','Missing fields optional',true),
    chk('readonly','readonly','readonly',false)],
   run:(s,o)=>jsonToTs(parseJson(s),o.root||'Root',o)}),
 'url-parser':(b,t)=>parsebench(b,t,{tip:['URL رو به پروتکل، میزبان، مسیر و پارامترها بشکن.','Break a URL into protocol, host, path, query and fragment.'],
   sample:'https://anjamino.example:8443/tools/markdown?lang=fa&theme=dark#preview',
   inLabel:['آدرس (URL)','URL'],
   run:s=>{let u;try{u=new URL(s.trim());}catch(e){
     throw new Error(fa('URL معتبر نیست','Invalid URL'));}
    const rows=[['Protocol',u.protocol],[fa('میزبان','Host'),u.hostname],
     [fa('پورت','Port'),u.port||fa('(پیش‌فرض)','(default)')],
     [fa('مسیر','Path'),u.pathname],[fa('بخش','Fragment'),u.hash||'—'],
     [fa('مبدأ','Origin'),u.origin]];
    const params=[...u.searchParams.entries()];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n')+
      (params.length?'\n'+params.map(([k,v])=>k+' = '+v).join('\n'):''),
     cards:rows,
     preview:params.length?`<div class="jk-toolbar" style="margin-top:10px"><b>${fa('پارامترها','Query parameters')}</b></div>`+
      tableHtml([fa('نام','Name'),fa('مقدار','Value')],params):''};}}),
 'url-cleaner':(b,t)=>workbench(b,t,{tip:['پارامترهای ردیابی رو از لینک حذف کن.','Strip tracking parameters from links.'],
   sample:'https://example.com/post?utm_source=telegram&utm_medium=social&fbclid=abc123&id=42',
   opts:[txtO('extra','پارامترهای اضافه برای حذف','Extra params to remove','')],
   run:(s,o)=>cleanUrl(s,o.extra)}),
 'utm-cleaner':(b,t)=>workbench(b,t,{tip:['پارامترهای UTM کمپین رو حذف کن.','Remove UTM campaign parameters.'],
   sample:'https://example.com/?utm_source=news&utm_campaign=launch&page=2',
   run:s=>cleanUrl(s,'',true)}),
 'query-string-builder':(b,t)=>formbench(b,t,{tip:['رشته کوئری درست کدگذاری‌شده بساز.','Build properly encoded query strings.'],
   opts:[txtO('base','آدرس پایه (اختیاری)','Base URL (optional)','https://example.com/search'),
    {k:'rows',t:'area',l:['پارامترها (هر خط key=value)','Parameters (key=value per line)'],
     v:'q=anjamino tools\nlang=fa\npage=1',rows:4,dir:'ltr'}],
   run:o=>{const p=new URLSearchParams();
    linesOf(o.rows).forEach(l=>{const i=l.indexOf('=');
     if(i>0)p.append(l.slice(0,i).trim(),l.slice(i+1).trim());});
    const qs=p.toString();
    return{out:(o.base?o.base.replace(/\?$/,'')+'?':'?')+qs,
     cards:[['Query string','?'+qs]]};}}),
 'query-string-parser':(b,t)=>parsebench(b,t,{tip:['همه پارامترهای URL رو رمزگشایی‌شده ببین.','See every parameter, decoded.'],
   sample:'https://example.com/search?q=anjamino+tools&lang=fa&tag=a&tag=b',
   inLabel:['URL یا رشته کوئری','URL or query string'],
   run:s=>{let qs=s.trim();
    try{qs=new URL(qs).search;}catch(e){if(!qs.startsWith('?'))qs='?'+qs;}
    const params=[...new URLSearchParams(qs).entries()];
    return{out:params.map(([k,v])=>k+' = '+v).join('\n'),
     cards:[[fa('پارامترها','Parameters'),fmtN(params.length,0)]],
     preview:params.length?tableHtml([fa('نام','Name'),fa('مقدار','Value')],params):''};}}),
 'utm-builder':(b,t)=>formbench(b,t,{tip:['لینک کمپین با utm_source و بقیه بساز.','Campaign URLs with utm parameters.'],
   opts:[txtO('url','آدرس (URL)','URL','https://example.com/landing'),
    txtO('source','utm_source','utm_source','telegram'),
    txtO('medium','utm_medium','utm_medium','social'),
    txtO('campaign','utm_campaign','utm_campaign','launch'),
    txtO('term','utm_term (اختیاری)','utm_term (optional)',''),
    txtO('content','utm_content (اختیاری)','utm_content (optional)','')],
   run:o=>{const u=new URL(o.url);
    [['utm_source',o.source],['utm_medium',o.medium],['utm_campaign',o.campaign],
     ['utm_term',o.term],['utm_content',o.content]]
     .forEach(([k,v])=>{if(v)u.searchParams.set(k,v);});
    return{out:u.toString(),cards:[[fa('لینک کمپین','Campaign URL'),u.toString()]]};}}),
 'http-client':httpClientTool,
 'curl-converter':(b,t)=>workbench(b,t,{tip:['دستور cURL رو به fetch، Axios، پایتون، Go یا PHP تبدیل کن.','Turn cURL into fetch, Axios, Python, Go or PHP.'],
   sample:'curl -X POST https://api.example.com/users -H "Content-Type: application/json" -H "Authorization: Bearer TOKEN" -d \'{"name":"Anjamino"}\'',
   opts:[selO('target','هدف','Target','fetch',[['fetch','fetch','fetch'],['axios','Axios','Axios'],
     ['python','Python requests','Python requests'],['go','Go','Go'],['php','PHP','PHP'],['httpie','HTTPie','HTTPie']])],
   run:(s,o)=>requestCode(parseCurl(s),o.target)}),
 'curl-generator':(b,t)=>formbench(b,t,{tip:['از فرم درخواست، دستور cURL بساز.','Build a cURL command from a request form.'],
   opts:REQUEST_OPTS,run:o=>({out:requestCode(reqFromOpts(o),'curl')})}),
 'fetch-generator':(b,t)=>formbench(b,t,{tip:['کد fetch جاوااسکریپت برای هر درخواست.','JavaScript fetch code for any request.'],
   opts:REQUEST_OPTS,run:o=>({out:requestCode(reqFromOpts(o),'fetch')})}),
 'axios-generator':(b,t)=>formbench(b,t,{tip:['کد Axios برای هر درخواست.','Axios request code for any request.'],
   opts:REQUEST_OPTS,run:o=>({out:requestCode(reqFromOpts(o),'axios')})}),
 'httpie-generator':(b,t)=>formbench(b,t,{tip:['دستور HTTPie برای هر درخواست.','HTTPie commands for any request.'],
   opts:REQUEST_OPTS,run:o=>({out:requestCode(reqFromOpts(o),'httpie')})}),
 'ascii-table':(b,t)=>asciiTableTool(b,t),
 'gitignore-generator':(b,t)=>formbench(b,t,{tip:['قالب‌های .gitignore رو ترکیب کن.','Combine .gitignore templates.'],
   opts:Object.keys(GITIGNORE_TPL).map(k=>chk('tpl_'+k,k,k,['Node','macOS','VSCode'].includes(k))),
   run:o=>{const chosen=Object.keys(GITIGNORE_TPL).filter(k=>o['tpl_'+k]);
    const out=chosen.map(k=>'# '+k+'\n'+GITIGNORE_TPL[k]).join('\n\n')+'\n';
    return{out,cards:[[fa('قالب‌ها','Templates'),chosen.join(', ')||'—']]};},ext:'gitignore'}),
 'conventional-commit':(b,t)=>formbench(b,t,{tip:['پیام کامیت درست و حسابی بساز.','Well-formed commit messages.'],
   opts:[selO('type','نوع','Type','feat',[['feat','feat — قابلیت','feat — feature'],['fix','fix — رفع باگ','fix — bug fix'],
     ['docs','docs — مستندات','docs'],['style','style — قالب','style'],['refactor','refactor — بازنویسی','refactor'],
     ['perf','perf — کارایی','perf'],['test','test — تست','test'],['build','build — بیلد','build'],
     ['ci','ci','ci'],['chore','chore — متفرقه','chore'],['revert','revert — برگرداندن','revert']]),
    txtO('scope','محدوده (scope)','Scope','miniapp'),
    txtO('desc','توضیح کوتاه','Description','add text and developer studio'),
    {k:'body',t:'area',l:['بدنه (اختیاری)','Body (optional)'],v:'',rows:3,dir:'auto'},
    chk('breaking','تغییر شکننده (BREAKING)','Breaking change',false),
    txtO('footer','پانوشت (مثلاً Closes #12)','Footer (e.g. Closes #12)','')],
   run:o=>{let out=o.type+(o.scope?'('+o.scope+')':'')+(o.breaking?'!':'')+': '+o.desc;
    if(o.body)out+='\n\n'+o.body;
    if(o.breaking)out+='\n\nBREAKING CHANGE: '+o.desc;
    if(o.footer)out+='\n\n'+o.footer;
    return{out,cards:[[fa('طول عنوان','Subject length'),fmtN(out.split('\n')[0].length,0)+' / 72']]};}}),
 'git-branch-name':(b,t)=>formbench(b,t,{tip:['از تیکت و توضیح، نام شاخه تمیز بساز.','Clean branch names from a ticket and description.'],
   opts:[selO('type','نوع','Type','feature',[['feature','feature','feature'],['fix','fix','fix'],
     ['hotfix','hotfix','hotfix'],['chore','chore','chore'],['docs','docs','docs'],['release','release','release']]),
    txtO('ticket','شماره تیکت','Ticket','ANJ-42'),
    txtO('desc','توضیح','Description','Add text dev studio')],
   run:o=>{const slug=slugify(o.desc,{});
    const out=o.type+'/'+(o.ticket?o.ticket.toLowerCase()+'-':'')+slug;
    return{out,cards:[[fa('نام شاخه','Branch name'),out],
     ['git switch -c','git switch -c '+out]]};}}),
 'semver-calculator':(b,t)=>formbench(b,t,{tip:['نسخه‌ها رو مقایسه و زیاد کن؛ بازه npm رو چک کن.','Parse, compare and bump versions; check npm ranges.'],
   opts:[txtO('a','نسخه A','Version A','1.2.3'),txtO('b','نسخه B','Version B','1.10.0'),
    txtO('range','بازه (مثل ^1.2.0)','Range (e.g. ^1.2.0)','^1.0.0'),
    segO('bump','افزایش نسخه A','Bump A','minor',[['major','major','major'],['minor','minor','minor'],['patch','patch','patch']])],
   run:o=>{const a=parseSemver(o.a),bb=parseSemver(o.b),c=cmpSemver(a,bb);
    const bumped=o.bump==='major'?`${a.major+1}.0.0`
     :o.bump==='minor'?`${a.major}.${a.minor+1}.0`:`${a.major}.${a.minor}.${a.patch+1}`;
    const rows=[[fa('مقایسه','Comparison'),c===0?fa('برابرن','Equal')
      :(c>0?a.raw:bb.raw)+' '+fa('بزرگ‌تره','is greater')],
     [fa('نسخه بعدی A','Next A ('+o.bump+')'),bumped],
     ['A '+fa('در بازه','in range')+' '+o.range,semverSatisfies(o.a,o.range)?'✅':'✕'],
     ['B '+fa('در بازه','in range')+' '+o.range,semverSatisfies(o.b,o.range)?'✅':'✕']];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'semver-parser':(b,t)=>parsebench(b,t,{tip:['بخش‌های نسخه رو جدا کن.','Major, minor, patch, pre-release and build.'],
   sample:'v2.1.0-beta.3+build.42',inLabel:['نسخه','Version'],
   run:s=>{const v=parseSemver(s);
    const rows=[['Major',String(v.major)],['Minor',String(v.minor)],['Patch',String(v.patch)],
     [fa('پیش‌نسخه','Pre-release'),v.pre||'—'],[fa('بیلد','Build'),v.build||'—'],
     [fa('پایدار','Stable'),v.pre?fa('نه (پیش‌نسخه)','No (pre-release)'):fa('بله','Yes')]];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'github-url-parser':(b,t)=>parsebench(b,t,{tip:['مالک، مخزن، شاخه و مسیر رو از لینک گیت‌هاب دربیار.','Owner, repo, branch and path from a GitHub URL.'],
   sample:'https://github.com/anjamino/tools/blob/main/miniapp/app.js',
   inLabel:['آدرس گیت‌هاب','GitHub URL'],
   run:s=>{const u=new URL(s.trim());
    if(!/(^|\.)github\.com$/.test(u.hostname))throw new Error(fa('این لینک گیت‌هاب نیست','Not a github.com URL'));
    const parts=u.pathname.split('/').filter(Boolean);
    const[owner,repo,kind,branch,...rest]=parts;
    const rows=[[fa('مالک','Owner'),owner||'—'],[fa('مخزن','Repository'),repo||'—'],
     [fa('نوع','Kind'),kind||fa('ریشه مخزن','Repo root')],[fa('شاخه','Branch'),branch||'—'],
     [fa('مسیر','Path'),rest.join('/')||'—'],
     ['Clone (HTTPS)',`https://github.com/${owner}/${repo}.git`],
     ['Clone (SSH)',`git@github.com:${owner}/${repo}.git`]];
    if(kind==='blob'&&branch)rows.push(['Raw',
     `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${rest.join('/')}`]);
    if(branch)rows.push(['ZIP',`https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`]);
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'csv-to-sql':(b,t)=>workbench(b,t,{tip:['از CSV دستور INSERT بساز.','INSERT statements from CSV.'],
   sample:'id,name,email\n1,Anjamino,hi@example.com\n2,Tools,tools@example.com',ext:'sql',
   opts:[txtO('table','نام جدول','Table name','users'),
    selO('dialect','گویش','Dialect','postgres',[['postgres','PostgreSQL','PostgreSQL'],['mysql','MySQL','MySQL'],['sqlite','SQLite','SQLite']]),
    chk('create','CREATE TABLE هم بساز','Also CREATE TABLE',true),
    chk('header','خط اول سرتیتره','First row is header',true),
    selO('delim','جداکننده','Delimiter',',',[[',',',',','],[';',';',';'],['\t','Tab','Tab']])],
   run:(s,o)=>{const rows=parseCsv(s,o.delim==='\\t'?'\t':o.delim);
    if(!rows.length)throw new Error(fa('داده‌ای نیست','No data'));
    const cols=o.header?rows[0].map(c=>slugify(c,{sep:'_'})||'col'):rows[0].map((_,i)=>'col'+(i+1));
    const data=o.header?rows.slice(1):rows;
    let out='';
    if(o.create)out=`CREATE TABLE "${o.table}" (\n`+cols.map(c=>{
      const vals=data.map(r=>r[cols.indexOf(c)]);
      const type=vals.every(v=>/^[-+]?\d+$/.test(v||''))?'INTEGER'
       :vals.every(v=>/^[-+]?[\d.]+$/.test(v||''))?'REAL':'TEXT';
      return `  "${c}" ${type}`;}).join(',\n')+');\n\n';
    return out+rowsToInsert(o.table,cols,data,o);}}),
 'json-to-sql':(b,t)=>workbench(b,t,{tip:['از آرایه آبجکت‌های JSON دستور INSERT بساز.','INSERT statements from a JSON array.'],
   sample:'[{"id":1,"name":"Anjamino"},{"id":2,"name":"Tools"}]',ext:'sql',
   opts:[txtO('table','نام جدول','Table name','items'),
    selO('dialect','گویش','Dialect','postgres',[['postgres','PostgreSQL','PostgreSQL'],['mysql','MySQL','MySQL'],['sqlite','SQLite','SQLite']])],
   run:(s,o)=>{const v=parseJson(s);const arr=Array.isArray(v)?v:[v];
    const cols=[...new Set(arr.flatMap(x=>Object.keys(x)))];
    return rowsToInsert(o.table,cols,arr.map(x=>cols.map(c=>x[c])),o);}}),
 'sql-insert-generator':(b,t)=>formbench(b,t,{tip:['INSERT دسته‌ای برای دیتابیس‌های مختلف بساز.','Batch INSERTs for major databases.'],
   opts:[txtO('table','نام جدول','Table name','users'),
    selO('dialect','گویش','Dialect','postgres',[['postgres','PostgreSQL','PostgreSQL'],['mysql','MySQL','MySQL'],['sqlite','SQLite','SQLite'],['sqlserver','SQL Server','SQL Server']]),
    {k:'rows',t:'area',l:['ردیف‌ها (CSV با سرتیتر)','Rows (CSV with header)'],
     v:'id,name,active\n1,Anjamino,true\n2,Tools,false',rows:5,dir:'ltr'},
    chk('batch','یک INSERT دسته‌ای','Single batch INSERT',true)],
   run:o=>{const rows=parseCsv(o.rows,',');
    return{out:rowsToInsert(o.table,rows[0],rows.slice(1),o)};},ext:'sql'}),
 'sql-in-clause':(b,t)=>workbench(b,t,{tip:['فهرست مقدارها رو به IN (…) تبدیل کن.','Turn a list of values into IN (…).'],
   sample:'apple\nbanana\ncherry',ext:'sql',
   opts:[segO('quote','نقل‌قول','Quotes','single',[['single',"'متن'","'text'"],['double','"متن"','"text"'],['none','بدون (عدد)','None (numbers)']]),
    chk('dedupe','حذف تکراری‌ها','Remove duplicates',true),
    chk('wrap','با IN (…)','Wrap with IN (…)',true)],
   run:(s,o)=>{let vals=linesOf(s).map(l=>l.trim()).filter(Boolean)
     .flatMap(l=>l.split(',').map(x=>x.trim()).filter(Boolean));
    if(o.dedupe)vals=[...new Set(vals)];
    const q=o.quote==='single'?"'":o.quote==='double'?'"':'';
    const list=vals.map(v=>q+v.replace(/'/g,"''")+q).join(', ');
    return{out:o.wrap?'IN ('+list+')':'('+list+')',
     stats:cards([[fa('مقدارها','Values'),fmtN(vals.length,0)]])};}}),
 'mock-data-generator':(b,t)=>mockTool(b,t,'data'),
 'mock-json':(b,t)=>mockTool(b,t,'json'),
 'mock-csv':(b,t)=>mockTool(b,t,'csv'),
 'html-formatter':(b,t)=>workbench(b,t,{tip:['HTML رو با تورفتگی یکدست زیبا کن.','Beautify HTML with consistent indentation.'],
   sample:'<div class="card"><h1>Anjamino</h1><p>Local <b>tools</b></p><ul><li>One</li><li>Two</li></ul></div>',
   ext:'html',apply:true,opts:[rngO('indent','تورفتگی','Indent',2,0,8)],
   run:(s,o)=>htmlFormat(s,o.indent),
   preview:(s,out)=>`<div class="jk-toolbar" style="margin-top:12px"><b>${fa('پیش‌نمایش امن','Safe preview')}</b></div><div class="jk-md" dir="auto">${htmlToMd(out).replace(/\n/g,'<br>')}</div>`}),
 'html-minifier':(b,t)=>workbench(b,t,{tip:['فاصله و کامنت‌های HTML رو حذف کن.','Remove whitespace and comments from HTML.'],
   sample:'<div class="card">\n  <!-- greeting -->\n  <h1>Anjamino</h1>\n  <p>Local tools</p>\n</div>',
   ext:'html',apply:true,
   opts:[chk('comments','حذف کامنت‌ها','Remove comments',true)],
   run:(s,o)=>{const out=htmlMinify(s,o);
    return{out,stats:cards([[fa('قبل','Before'),fmtN(s.length,0)],
     [fa('بعد','After'),fmtN(out.length,0)],
     [fa('صرفه‌جویی','Saved'),fmtN(s.length?100-out.length/s.length*100:0,1)+'٪']])};}}),
 'css-formatter':(b,t)=>workbench(b,t,{tip:['قوانین CSS و مدیا کوئری‌ها رو زیبا کن.','Beautify CSS rules and media queries.'],
   sample:'.card{display:flex;gap:12px;padding:16px}.card h1{color:#3554f5;margin:0}@media(max-width:600px){.card{flex-direction:column}}',
   ext:'css',apply:true,opts:[rngO('indent','تورفتگی','Indent',2,0,8)],
   run:(s,o)=>cssFormat(s,o.indent)}),
 'css-minifier':(b,t)=>workbench(b,t,{tip:['CSS رو امن و کم‌حجم کن.','Smaller CSS, strings and comments handled safely.'],
   sample:'.card {\n  display: flex;\n  /* layout */\n  gap: 12px;\n  margin: 0px;\n}',ext:'css',apply:true,
   run:s=>{const out=cssMinify(s);
    return{out,stats:cards([[fa('قبل','Before'),fmtN(s.length,0)],
     [fa('بعد','After'),fmtN(out.length,0)],
     [fa('صرفه‌جویی','Saved'),fmtN(s.length?100-out.length/s.length*100:0,1)+'٪']])};}}),
 'html-playground':(b,t)=>playgroundTool(b,t,'html'),
 'css-playground':(b,t)=>playgroundTool(b,t,'css'),
 'javascript-playground':(b,t)=>playgroundTool(b,t,'js'),
 'regex-escape':(b,t)=>workbench(b,t,{tip:['نویسه‌های خاص رو فراری بده تا متن دقیقاً match بشه.','Escape special characters so text matches literally.'],
   sample:'Price: $10.00 (50% off) [today only]',swap:true,
   run:s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}),
 'regex-splitter':(b,t)=>workbench(b,t,{tip:['متن رو با عبارت باقاعده تکه کن.','Split text on a regular expression.'],
   sample:'one, two;three | four',
   opts:[txtO('pattern','الگو','Pattern','\\s*[,;|]\\s*'),
    txtO('flags','Flags','Flags',''),
    numO('limit','حداکثر تکه (۰ = همه)','Max parts (0 = all)',0,0,1000)],
   run:(s,o)=>{const parts=s.split(new RegExp(o.pattern,o.flags),
     o.limit>0?o.limit:undefined);
    return{out:parts.join('\n'),
     stats:cards([[fa('تکه‌ها','Parts'),fmtN(parts.length,0)]])};}}),
 'regex-match-extractor':(b,t)=>workbench(b,t,{tip:['همه تطابق‌ها یا یک گروه رو فهرست کن.','Pull every match or capture group into a list.'],
   sample:'Order #1024 and #2048 shipped',
   opts:[txtO('pattern','الگو','Pattern','#\\d+'),txtO('flags','Flags','Flags','g'),
    numO('group','گروه (۰ = کل تطابق)','Group (0 = whole match)',0,0,20),
    chk('dedupe','حذف تکراری‌ها','Remove duplicates',false)],
   run:(s,o)=>{const flags=o.flags.includes('g')?o.flags:o.flags+'g';
    let found=[...s.matchAll(new RegExp(o.pattern,flags))]
     .map(m=>m[o.group]??'').filter(x=>x!=='');
    if(o.dedupe)found=[...new Set(found)];
    return{out:found.join('\n'),
     stats:cards([[fa('تطابق‌ها','Matches'),fmtN(found.length,0)]])};}}),
 'subnet-calculator':(b,t)=>parsebench(b,t,{tip:['شبکه، برادکست، بازه هاست و ماسک هر CIDR.','Network, broadcast, host range and mask for any IPv4 CIDR.'],
   sample:'192.168.1.10/24',inLabel:['آدرس / CIDR','Address / CIDR'],
   run:s=>{const r=subnetCalc(s);
    const rows=[[fa('شبکه','Network'),r.network+'/'+r.prefix],
     [fa('ماسک','Netmask'),r.mask],[fa('وایلدکارد','Wildcard'),r.wildcard],
     [fa('برادکست','Broadcast'),r.broadcast],
     [fa('بازه هاست','Host range'),r.first+' – '+r.last],
     [fa('کل آدرس‌ها','Total addresses'),fmtN(r.total,0)],
     [fa('قابل استفاده','Usable hosts'),fmtN(r.usable,0)],
     [fa('نوع','Type'),/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(r.network)
       ?fa('خصوصی (LAN)','Private (LAN)'):fa('عمومی','Public')]];
    return{out:rows.map(x=>x[0]+': '+x[1]).join('\n'),cards:rows};}}),
 'cidr-splitter':(b,t)=>formbench(b,t,{tip:['شبکه رو به زیرشبکه‌های مساوی تقسیم کن.','Divide a network into equal smaller subnets.'],
   opts:[txtO('cidr','شبکه (CIDR)','Network (CIDR)','192.168.0.0/24'),
    rngO('count','تعداد زیرشبکه','Subnets',4,2,256)],
   run:o=>{const r=subnetCalc(o.cidr);
    const bits=Math.ceil(Math.log2(o.count));
    const newPrefix=r.prefix+bits;
    if(newPrefix>32)throw new Error(fa('زیرشبکه‌ها جا نمی‌شن','Subnets do not fit'));
    const size=2**(32-newPrefix),out=[];
    for(let i=0;i<o.count;i++)out.push(intToIp(r.networkInt+i*size)+'/'+newPrefix);
    return{out:out.join('\n'),
     cards:[[fa('پیشوند جدید','New prefix'),'/'+newPrefix],
      [fa('آدرس هر زیرشبکه','Addresses each'),fmtN(size,0)]],
     preview:out.map(x=>`<div class="jk-card mono" dir="ltr">${esc(x)}</div>`).join('')};}}),
 'ip-range-to-cidr':(b,t)=>formbench(b,t,{tip:['کوچک‌ترین مجموعه بلوک CIDR برای یک بازه.','The smallest set of CIDR blocks covering a range.'],
   opts:[txtO('start','شروع بازه','Range start','192.168.1.0'),
    txtO('end','پایان بازه','Range end','192.168.1.255')],
   run:o=>{const blocks=ipRangeToCidr(o.start,o.end);
    return{out:blocks.join('\n'),
     cards:[[fa('بلوک‌ها','Blocks'),fmtN(blocks.length,0)]],
     preview:blocks.map(x=>`<div class="jk-card mono" dir="ltr">${esc(x)}</div>`).join('')};}}),
 'ipv6-calculator':(b,t)=>parsebench(b,t,{tip:['IPv6 رو فشرده، باز و تحلیل کن.','Compress, expand and analyse IPv6 addresses.'],
   sample:'2001:0db8:0000:0000:0000:ff00:0042:8329/64',inLabel:['آدرس IPv6','IPv6 address'],
   run:s=>{const[addr,pRaw]=s.trim().split('/');
    const groups=ipv6Parse(addr);
    const expanded=groups.map(g=>g.toString(16).padStart(4,'0')).join(':');
    const compressed=ipv6Format(groups);
    const type=groups.every(g=>g===0)?fa('نامشخص (::)','Unspecified (::)')
     :groups.slice(0,7).every(g=>g===0)&&groups[7]===1?fa('لوپ‌بک (::1)','Loopback (::1)')
     :(groups[0]&0xffc0)===0xfe80?fa('لینک-لوکال','Link-local')
     :(groups[0]&0xfe00)===0xfc00?fa('یونیک لوکال (خصوصی)','Unique local (private)')
     :(groups[0]&0xff00)===0xff00?fa('مولتی‌کست','Multicast')
     :fa('گلوبال یونیکست','Global unicast');
    const rows=[[fa('فشرده','Compressed'),compressed],[fa('بازشده','Expanded'),expanded],
     [fa('نوع','Type'),type],
     [fa('پیشوند','Prefix'),pRaw?'/'+pRaw:'—'],
     [fa('تعداد آدرس در پیشوند','Addresses in prefix'),
      pRaw?fmtN(2**(128-+pRaw),0):'—']];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'ip-converter':(b,t)=>parsebench(b,t,{tip:['IPv4 به عدد، هگز، باینری و IPv6 نگاشت‌شده.','IPv4 as integer, hex, binary and IPv4-mapped IPv6.'],
   sample:'192.168.1.1',inLabel:['آدرس IPv4','IPv4 address'],
   run:s=>{const n=ipToInt(s);
    const rows=[['IPv4',intToIp(n)],[fa('عدد صحیح','Integer'),String(n)],
     [fa('هگز','Hex'),'0x'+n.toString(16).toUpperCase().padStart(8,'0')],
     [fa('باینری','Binary'),[24,16,8,0].map(sh=>((n>>>sh)&255).toString(2).padStart(8,'0')).join('.')],
     [fa('اکتال','Octal'),'0o'+n.toString(8)],
     ['IPv4-mapped IPv6','::ffff:'+intToIp(n)],
     [fa('برعکس (DNS)','Reverse DNS'),intToIp(n).split('.').reverse().join('.')+'.in-addr.arpa']];
    return{out:rows.map(r=>r[0]+': '+r[1]).join('\n'),cards:rows};}}),
 'chmod-calculator':chmodTool,
 'code-to-image':codeImageTool,
});
function cleanUrl(s,extra,utmOnly){const TRACK=['fbclid','gclid','dclid','msclkid','mc_cid','mc_eid','igshid','ref_src','_hsenc','_hsmi','vero_id','wickedid','yclid','rb_clickid','s_cid'];
 const extraSet=new Set((extra||'').split(/[,\s]+/).filter(Boolean));
 return linesOf(s).map(line=>{const t=line.trim();if(!t)return line;
  let u;try{u=new URL(t);}catch(e){return line;}
  const remove=[...u.searchParams.keys()].filter(k=>
   k.startsWith('utm_')||(!utmOnly&&TRACK.includes(k))||extraSet.has(k));
  remove.forEach(k=>u.searchParams.delete(k));
  return u.toString();}).join('\n');}
function mockTool(body,tool,kind){
 return formbench(body,tool,{
  tip:['داده ساختگی کاربر، سفارش و محصول بساز.','Synthetic users, orders and products.'],
  regen:true,ext:kind==='csv'?'csv':kind==='json'?'json':'txt',
  opts:[selO('kind','نوع داده','Dataset','users',[['users','کاربرها','Users'],['orders','سفارش‌ها','Orders'],['products','محصول‌ها','Products']]),
   rngO('count','تعداد رکورد','Records',5,1,200),
   ...(kind==='data'?[segO('format','قالب','Format','json',[['json','JSON','JSON'],['csv','CSV','CSV'],['sql','SQL','SQL'],['ts','TypeScript','TypeScript']])]:[])],
  run:o=>{const rows=Array.from({length:o.count},(_,i)=>mockRecord(o.kind,i));
   const format=kind==='data'?o.format:kind;
   let out;
   if(format==='csv'){const cols=Object.keys(rows[0]);
    out=cols.join(',')+'\n'+rows.map(r=>cols.map(c=>{
     const v=String(r[c]);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\n');}
   else if(format==='sql'){const cols=Object.keys(rows[0]);
    out=rowsToInsert(o.kind,cols,rows.map(r=>cols.map(c=>r[c])),{});}
   else if(format==='ts')out='const '+o.kind+' = '+JSON.stringify(rows,null,2)+' as const;';
   else out=JSON.stringify(rows,null,2);
   return{out,cards:[[fa('رکوردها','Records'),fmtN(rows.length,0)],
    [fa('قالب','Format'),format.toUpperCase()]]};}});}
function asciiTableTool(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),
  fa('هر ۱۲۸ نویسه ASCII با کد ده‌دهی، هگز، اکتال و باینری.',
     'All 128 ASCII characters with decimal, hex, octal and binary.'),
  '',`<h3>${fa('فیلتر','Filter')}</h3>
   ${segHtml([['all',fa('همه','All')],['print',fa('چاپی','Printable')],['control',fa('کنترلی','Control')],
     ['digit',fa('رقم','Digits')],['letter',fa('حروف','Letters')]],'all','cat')}
   ${actionBtns()}`,
  `<div class="jk-toolbar"><input class="jk-input" data-q dir="auto" placeholder="${fa('جستجو…','Search…')}" style="flex:1">
    <span data-count class="jk-hint"></span></div>
   <div data-list></div>`);
 const NAMES=['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','TAB','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US','SPACE'];
 let result='';
 function run(){const q=$(body,'[data-q]').value.trim().toLowerCase();
  const cat=$(body,'[data-segwrap=cat]').dataset.val;
  const rows=[];
  for(let i=0;i<128;i++){const ch=i<33?NAMES[i]:i===127?'DEL':String.fromCharCode(i);
   const kind=i<32||i===127?'control':i>=48&&i<=57?'digit'
    :(i>=65&&i<=90)||(i>=97&&i<=122)?'letter':'print';
   if(cat!=='all'&&cat!==kind&&!(cat==='print'&&kind!=='control'))continue;
   const row=[String(i),i.toString(16).toUpperCase().padStart(2,'0'),
    i.toString(8).padStart(3,'0'),i.toString(2).padStart(8,'0'),ch];
   if(q&&!row.join(' ').toLowerCase().includes(q))continue;
   rows.push(row);}
  result=rows.map(r=>r.join('\t')).join('\n');
  $(body,'[data-count]').textContent=fmtN(rows.length,0)+' / 128';
  $(body,'[data-list]').innerHTML=tableHtml(
   [fa('ده‌دهی','Dec'),'Hex',fa('اکتال','Oct'),fa('باینری','Binary'),fa('نویسه','Char')],rows);
  ui.status(fmtN(rows.length,0)+' '+fa('نویسه','characters'));}
 $(body,'[data-q]').oninput=run;bindSegs(body,run);
 bindActions(body,tool,()=>result,'txt');
 ui.onExport(()=>dlText(result,tool.id+'.txt'));ui.onSave(()=>copy(result));run();}

const RENDER=Object.assign({},TEXT_RENDER,DEV_RENDER);
window.TextDevStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang==='en'?'en':'fa';CTX=ctx||null;
  DISPOSE.forEach(fn=>{try{fn();}catch(e){}});DISPOSE=[];
  const fn=tool&&RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){
   body.innerHTML=`<p class="jk-err">✕ ${esc(e.message||e)}</p>`;}
  return true;}};
})();

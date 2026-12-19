/* Anjamino copy-studio: jellykit.site tool UIs copied feature-by-feature
   (layout/controls/labels/order), fa translation, Anjamino branding.
   Wave: pdf-editor, pdf-studio, screenshot-studio, csv-studio, json-studio,
   invoice-generator, qr-generator, audio-trimmer, markdown-editor,
   regex-tester, gradient-generator. All engines run on-device. */
(function(){
'use strict';
let L='fa',CTX=null;
const S={fa:{local:'محلی',save:'ذخیره',export:'خروجی',related:'مرتبط',ready:'آماده',runs:'روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه',choose:'انتخاب فایل',drop:'فایل رو اینجا بنداز یا انتخاب کن',copy:'کپی',copied:'کپی شد',download:'دانلود',reset:'از اول',done:'انجام شد',sample:'نمونه',clear:'پاک‌کردن',search:'جستجو…',rows:'ردیف',cols:'ستون',error:'خطا'},
en:{local:'Local',save:'Save',export:'Export',related:'Related',ready:'Ready',runs:'Runs in this browser · nothing uploaded',choose:'Choose file',drop:'Drop a file here or choose one',copy:'Copy',copied:'Copied',download:'Download',reset:'Reset',done:'Done',sample:'Sample',clear:'Clear',search:'Search…',rows:'rows',cols:'columns',error:'Error'}};
const t=()=>S[L]||S.fa, fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(r,s)=>r.querySelector(s), $$=(r,s)=>[...r.querySelectorAll(s)];
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function dlText(txt,name,type){dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);}
async function copy(txt){try{await navigator.clipboard.writeText(txt);}catch(e){} if(CTX&&CTX.toast)CTX.toast(t().copied);}
function shell(body,tool,cat,tip,rail,right,center,status){
 body.innerHTML=`<div class="jk">
  <div class="jk-top"><span class="jk-cat">${esc(cat)}</span><h1>${esc(tool.title)}</h1>
   <button class="jk-ico" data-act="fav" title="★">${CTX&&CTX.isFav&&CTX.isFav()?'⭐':'☆'}</button>
   <a class="jk-link" href="#related">↗ ${t().related}</a>
   <span class="jk-spacer"></span>
   <button class="jk-btn ghost" data-act="save">💾 ${t().save}</button>
   <button class="jk-btn primary" data-act="export">⬇ ${t().export}</button>
   <span class="jk-local">● ${t().local}</span></div>
  <div class="jk-tip">💡 ${esc(tip)}<button class="jk-x" data-act="tipx">✕</button></div>
  <div class="jk-main">${rail?`<nav class="jk-rail">${rail}</nav>`:''}
   <section class="jk-center">${center}</section>
   ${right?`<aside class="jk-right">${right}</aside>`:''}</div>
  <div class="jk-status"><span data-status>● ${t().ready}</span><span class="jk-end">${t().runs}</span></div></div>`;
 const fav=$(body,'[data-act=fav]'); if(fav)fav.onclick=()=>{CTX&&CTX.toggleFav&&CTX.toggleFav();fav.textContent=CTX.isFav()?'⭐':'☆';};
 const tx=$(body,'[data-act=tipx]'); if(tx)tx.onclick=()=>$(body,'.jk-tip').remove();
 return {status:s=>{const e=$(body,'[data-status]');if(e)e.textContent='● '+s;},
  onExport:fn=>{$(body,'[data-act=export]').onclick=fn;},
  onSave:fn=>{$(body,'[data-act=save]').onclick=fn;}};
}
function dropHtml(accept,label){return `<div class="jk-drop" data-drop><div class="jk-drop-ico">📂</div><p>${esc(label||t().drop)}</p><button class="jk-btn primary" data-pick>${t().choose}</button><p class="jk-hint">${fa('یا بچسبون','or paste')} Ctrl+V</p><input type="file" hidden accept="${accept}"></div>`;}
function bindDrop(root,onFiles,multi){const d=$(root,'[data-drop]');if(!d)return;const inp=$(d,'input[type=file]');if(multi)inp.multiple=true;
 const open=e=>{e&&e.stopPropagation();inp.value='';inp.click();};
 $(d,'[data-pick]').onclick=open; d.onclick=open;
 inp.onchange=()=>inp.files.length&&onFiles([...inp.files]);
 ['dragover','dragleave','drop'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.toggle('over',ev==='dragover');if(ev==='drop'&&e.dataTransfer.files.length)onFiles([...e.dataTransfer.files]);}));}
function railBtns(items,active){return items.map(([id,ico,label])=>`<button class="jk-railbtn ${id===active?'on':''}" data-rail="${id}" title="${esc(label)}">${ico}<small>${esc(label)}</small></button>`).join('');}
function seg(items,val){return `<div class="jk-seg">${items.map(([v,l])=>`<button data-seg="${v}" class="${v===val?'on':''}">${esc(l)}</button>`).join('')}</div>`;}
function bindSeg(root,fn){$$(root,'[data-seg]').forEach(b=>b.onclick=()=>{$$(root,'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.seg);});}
function slider(label,min,max,val,unit){return `<label class="jk-field"><span>${esc(label)} <b data-val><bdi dir="ltr">${val}${unit||''}</bdi></b></span><input type="range" class="${min<0&&max>0?'range-bipolar':''}" min="${min}" max="${max}" value="${val}" data-slider="${esc(label)}"></label>`;}
function bindSliders(root,fn){$$(root,'[data-slider]').forEach(s=>s.oninput=()=>{const b=s.closest('.jk-field').querySelector('[data-val] bdi');if(b)b.textContent=s.value+(b.textContent.replace(/^-?[\d.]+/,''));fn(s.dataset.slider,+s.value);});}

/* ================= CSV Studio ================= */
function parseCSV(text,delim){const rows=[];let row=[],cur='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
  else if(c==='"')q=true; else if(c===delim){row.push(cur);cur='';}
  else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur='';}
  else if(c!=='\r')cur+=c;}
 if(cur!==''||row.length){row.push(cur);rows.push(row);} return rows;}
function toCSV(rows,delim){return rows.map(r=>r.map(c=>/[",\n]/.test(c)?'"'+String(c).replace(/"/g,'""')+'"':c).join(delim)).join('\n');}
function csvStudio(body,tool){
 let rows=[],head=[],delim=',',tab='table',sortCol=-1,sortDir=1,query='';
 const ui=shell(body,tool,fa('داده','Data'),fa('فایل CSV یا TSV رو بنداز، یا داده رو بچسبون. مرتب کن، جستجو کن، نمودار بکش و خروجی بگیر.','Drop a CSV, TSV or text file, or paste the data. Sort, search, chart and export.'),
  railBtns([['table','▦',fa('جدول','Table')],['columns','☰',fa('ستون‌ها','Columns')],['chart','📊',fa('نمودار','Chart')],['clean','🧹',fa('پاک‌سازی','Clean')]],'table'),
  `<h3>${fa('خروجی','Export')}</h3>
   <button class="jk-btn block" data-x="csv">CSV</button><button class="jk-btn block" data-x="tsv">TSV</button>
   <button class="jk-btn block" data-x="json">JSON</button>
   <h3>${fa('جداکننده','Delimiter')}</h3>${seg([[',',','],[';',';'],['\t','Tab'],['|','|']],',')}
   <button class="jk-btn block ghost" data-sample>${t().sample}</button>`,
  `<div class="jk-toolbar"><input class="jk-input" data-q placeholder="${t().search}"><span data-info></span></div>
   <div data-area>${dropHtml('.csv,.tsv,.txt,text/csv')}<textarea class="jk-area" data-paste rows="5" placeholder="${fa('یا داده CSV رو اینجا بچسبون…','or paste CSV data here…')}"></textarea></div>`);
 const area=$(body,'[data-area]');
 function load(text,name){const first=text.split('\n')[0]||'';
   if(!delim||delim===','){const cand=[',',';','\t','|'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];delim=cand;}
   const all=parseCSV(text.trim(),delim).filter(r=>r.length>1||r[0]);
   head=all[0]||[];rows=all.slice(1);render();
   ui.status(`${name||'CSV'} · ${rows.length} ${t().rows} · ${head.length} ${t().cols}`);}
 function viewRows(){let r=rows.map((x,i)=>[x,i]);
   if(query)r=r.filter(([x])=>x.join(' ').toLowerCase().includes(query));
   if(sortCol>=0)r.sort((a,b)=>{const x=a[0][sortCol]||'',y=b[0][sortCol]||'';
     const nx=parseFloat(x),ny=parseFloat(y);
     return (!isNaN(nx)&&!isNaN(ny)?nx-ny:String(x).localeCompare(String(y)))*sortDir;});
   return r;}
 function render(){const info=$(body,'[data-info]');if(info)info.textContent=rows.length?`${viewRows().length}/${rows.length} ${t().rows}`:'';
  if(tab==='table'){area.innerHTML=`<div class="jk-tablewrap"><table class="jk-table"><thead><tr>${head.map((h,i)=>`<th data-col="${i}">${esc(h)} ${sortCol===i?(sortDir>0?'▲':'▼'):''}</th>`).join('')}</tr></thead>
   <tbody>${viewRows().slice(0,500).map(([r])=>`<tr>${head.map((_,i)=>`<td contenteditable data-cell>${esc(r[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
   $$(area,'th').forEach(th=>th.onclick=()=>{const i=+th.dataset.col;if(sortCol===i)sortDir*=-1;else{sortCol=i;sortDir=1;}render();});}
  else if(tab==='columns'){area.innerHTML=head.map((h,i)=>{const vals=rows.map(r=>r[i]).filter(v=>v!==''&&v!=null);
    const nums=vals.map(Number).filter(v=>!isNaN(v));
    return `<div class="jk-card"><b>${esc(h)}</b><span>${vals.length} ${fa('مقدار','values')} · ${new Set(vals).size} ${fa('یکتا','unique')}${nums.length===vals.length&&nums.length?` · min ${Math.min(...nums)} · max ${Math.max(...nums)} · avg ${(nums.reduce((a,b)=>a+b,0)/nums.length).toFixed(2)}`:''}</span></div>`;}).join('');}
  else if(tab==='chart'){const numCols=head.map((h,i)=>[h,i]).filter(([h,i])=>rows.some(r=>!isNaN(parseFloat(r[i]))));
    area.innerHTML=`<div class="jk-toolbar"><select class="jk-input" data-chartcol>${numCols.map(([h,i])=>`<option value="${i}">${esc(h)}</option>`).join('')}</select>
     ${seg([['bar',fa('میله‌ای','Bar')],['line',fa('خطی','Line')],['pie',fa('دایره‌ای','Pie')]],'bar')}
     <button class="jk-btn" data-chartpng>PNG</button></div><canvas class="jk-canvas" width="900" height="420"></canvas>`;
    let type='bar';const draw=()=>{const cv=$(area,'canvas'),g=cv.getContext('2d');g.clearRect(0,0,900,420);
      const ci=+($(area,'[data-chartcol]')||{}).value||0;
      const data=rows.slice(0,30).map(r=>parseFloat(r[ci])||0),mx=Math.max(...data,1);
      const cols=['#3554f5','#e39a2d','#12804a','#d4291b','#8b5cf6','#0891b2'];
      if(type==='pie'){let a=-Math.PI/2;const sum=data.reduce((x,y)=>x+Math.abs(y),0)||1;
        data.forEach((v,i)=>{const sw=Math.abs(v)/sum*Math.PI*2;g.fillStyle=cols[i%6];g.beginPath();g.moveTo(450,210);g.arc(450,210,180,a,a+sw);g.fill();a+=sw;});}
      else if(type==='line'){g.strokeStyle=cols[0];g.lineWidth=3;g.beginPath();
        data.forEach((v,i)=>{const x=40+i*(820/Math.max(1,data.length-1)),y=380-v/mx*340;i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();}
      else data.forEach((v,i)=>{const w=820/data.length;g.fillStyle=cols[i%6];g.fillRect(40+i*w+2,380-v/mx*340,w-4,v/mx*340);});};
    bindSeg(area,v=>{type=v;draw();});const sel=$(area,'[data-chartcol]');if(sel)sel.onchange=draw;draw();
    $(area,'[data-chartpng]').onclick=()=>$(area,'canvas').toBlob(b=>dl(b,'anjamino-chart.png'));}
  else{area.innerHTML=`<div class="jk-grid2">
    ${[['trim',fa('حذف فاصله‌های اضافه','Trim spaces')],['dedupe',fa('حذف ردیف تکراری','Remove duplicate rows')],
       ['empty',fa('حذف ردیف خالی','Remove empty rows')],['upper',fa('ستون اول: حروف بزرگ','First column: UPPERCASE')],
       ['lower',fa('ستون اول: حروف کوچک','First column: lowercase')],['fill',fa('پرکردن خالی‌ها با —','Fill missing with —')]]
      .map(([k,l])=>`<button class="jk-btn block" data-clean="${k}">${l}</button>`).join('')}</div>
    <div class="jk-toolbar"><input class="jk-input" data-find placeholder="${fa('یافتن','Find')}"><input class="jk-input" data-rep placeholder="${fa('جایگزین','Replace')}"><button class="jk-btn" data-replace>${fa('جایگزین کن','Replace')}</button></div>`;
    $$(area,'[data-clean]').forEach(b=>b.onclick=()=>{const k=b.dataset.clean;
      if(k==='trim')rows=rows.map(r=>r.map(c=>String(c).trim()));
      if(k==='dedupe'){const seen=new Set();rows=rows.filter(r=>{const s=r.join('\u0001');if(seen.has(s))return false;seen.add(s);return true;});}
      if(k==='empty')rows=rows.filter(r=>r.some(c=>String(c).trim()));
      if(k==='upper')rows.forEach(r=>r[0]=String(r[0]||'').toUpperCase());
      if(k==='lower')rows.forEach(r=>r[0]=String(r[0]||'').toLowerCase());
      if(k==='fill')rows=rows.map(r=>head.map((_,i)=>r[i]||'—'));
      ui.status(`${rows.length} ${t().rows}`);});
    $(area,'[data-replace]').onclick=()=>{const f=$(area,'[data-find]').value,r=$(area,'[data-rep]').value;
      if(f)rows=rows.map(row=>row.map(c=>String(c).split(f).join(r)));ui.status(t().done);};}
 }
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));tab=b.dataset.rail;if(rows.length)render();});
 bindDrop(body,fs=>fs[0].text().then(tx=>load(tx,fs[0].name)));
 const paste=$(body,'[data-paste]');if(paste)paste.oninput=()=>paste.value.trim()&&load(paste.value,'paste');
 $(body,'[data-q]').oninput=e=>{query=e.target.value.toLowerCase();if(rows.length&&tab==='table')render();};
 bindSeg(body,v=>{delim=v;});
 $(body,'[data-sample]').onclick=()=>load('name,city,score\nSara,Tehran,91\nAli,Shiraz,84\nMina,Tehran,97\nReza,Tabriz,78','sample.csv');
 $$(body,'[data-x]').forEach(b=>b.onclick=()=>{const k=b.dataset.x;
   if(k==='json')dlText(JSON.stringify(rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]||'']))),null,2),'anjamino.json','application/json');
   else dlText('\ufeff'+toCSV([head,...viewRows().map(([r])=>r)],k==='tsv'?'\t':','),'anjamino.'+k,'text/csv;charset=utf-8');});
 ui.onExport(()=>dlText('\ufeff'+toCSV([head,...rows],delim),'anjamino.csv','text/csv;charset=utf-8'));
 ui.onSave(()=>{localStorage.setItem('anjamino:csv',toCSV([head,...rows],delim));ui.status(t().save+' ✓');});
}

/* ================= JSON Studio ================= */
function jsonStudio(body,tool){
 let tab='format';
 const ui=shell(body,tool,fa('داده','Data'),fa('JSON رو قالب‌بندی، اعتبارسنجی، کاوش و تبدیل کن.','Format, validate, explore and convert JSON.'),
  railBtns([['format','{}',fa('قالب‌بندی','Format')],['tree','🌲',fa('درخت','Tree')],['convert','⇄',fa('تبدیل','Convert')],['schema','🧩',fa('اسکیما','Schema')]],'format'),
  `<h3>${fa('تورفتگی','Indent')}</h3>${seg([['2','2'],['4','4'],['tab','Tab']],'2')}
   <button class="jk-btn block" data-act2="minify">${fa('فشرده','Minify')}</button>
   <button class="jk-btn block" data-act2="sort">${fa('مرتب‌سازی کلیدها','Sort keys')}</button>
   <button class="jk-btn block ghost" data-sample>${t().sample}</button>`,
  `<div data-area>${dropHtml('.json,application/json,text/plain',
     fa('فایل JSON رو اینجا بنداز یا انتخاب کن','Drop a JSON file here or choose one'))}</div>
   <div class="jk-split">
    <label class="jk-field"><span>${fa('ورودی','Input')}</span>
     <textarea class="jk-area mono" data-in rows="16" dir="ltr" spellcheck="false" placeholder='{"hello":"world"}' style="margin-top:0"></textarea></label>
    <label class="jk-field"><span>${fa('خروجی','Output')}</span>
     <div class="jk-out mono" data-out dir="ltr"></div></label></div>`);
 let indent=2,valid=false;
 const inp=$(body,'[data-in]'),out=$(body,'[data-out]');
 /* Compact dropzone: the full-height zone duplicated the split panes. */
 const dz=$(body,'[data-drop]');
 if(dz){dz.style.minHeight='0';dz.style.padding='14px 12px';dz.style.marginBottom='12px';
  const ico=$(dz,'.jk-drop-ico');if(ico){ico.textContent='{}';ico.style.fontSize='22px';}}
 const sync=()=>{const off=!valid;
  $$(body,'[data-act2],[data-act=save],[data-act=export]').forEach(e=>{
   e.disabled=off;e.style.opacity=off?'.45':'';
   e.style.cursor=off?'not-allowed':'';});};
 bindDrop(body,fs=>fs[0].text().then(tx=>{inp.value=tx;run();
   ui.status(fs[0].name);}));
 function tree(v){if(v===null||typeof v!=='object')return `<span class="jk-val">${esc(JSON.stringify(v))}</span>`;
   const entries=Array.isArray(v)?v.map((x,i)=>[i,x]):Object.entries(v);
   return `<details open><summary>${Array.isArray(v)?`[${v.length}]`:`{${entries.length}}`}</summary><div class="jk-tree">${entries.map(([k,x])=>`<div><b>${esc(k)}</b>: ${tree(x)}</div>`).join('')}</div></details>`;}
 function schema(v){if(Array.isArray(v))return{type:'array',items:v.length?schema(v[0]):{}};
   if(v&&typeof v==='object')return{type:'object',properties:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,schema(x)]))};
   return{type:v===null?'null':typeof v};}
 function run(){const txt=inp.value.trim();
  if(!txt){valid=false;sync();
   out.innerHTML=`<span class="jk-hint">${fa('JSON رو بچسبون، فایل بنداز یا «نمونه» رو بزن؛ خروجی اینجا میاد.','Paste JSON, drop a file or tap Sample; output appears here.')}</span>`;
   ui.status(t().ready);return;}
  try{const v=JSON.parse(txt);valid=true;sync();
   if(tab==='tree')out.innerHTML=tree(v);
   else if(tab==='schema')out.textContent=JSON.stringify(schema(v),null,2);
   else if(tab==='convert'){const rows=Array.isArray(v)?v:[v];
     const keys=[...new Set(rows.flatMap(r=>r&&typeof r==='object'?Object.keys(r):[]))];
     out.textContent=keys.length?toCSV([keys,...rows.map(r=>keys.map(k=>typeof r[k]==='object'?JSON.stringify(r[k]):r[k]??''))],',')
       :JSON.stringify(v,null,indent);}
   else out.textContent=JSON.stringify(v,null,indent);
   ui.status(`✓ ${fa('معتبر','Valid')} · ${txt.length.toLocaleString(L==='fa'?'fa-IR':'en-US')} ${fa('نویسه','chars')}`);
  }catch(e){valid=false;sync();
   out.innerHTML=`<span class="jk-err">✕ ${esc(e.message)}</span>`;ui.status('✕ '+t().error);}}
 inp.oninput=run;
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));tab=b.dataset.rail;run();});
 bindSeg(body,v=>{indent=v==='tab'?'\t':+v;run();});
 $(body,'[data-act2=minify]').onclick=()=>{try{inp.value=JSON.stringify(JSON.parse(inp.value));run();}catch(e){run();}};
 $(body,'[data-act2=sort]').onclick=()=>{const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
   try{inp.value=JSON.stringify(sort(JSON.parse(inp.value)),null,indent);run();}catch(e){run();}};
 $(body,'[data-sample]').onclick=()=>{inp.value='{"name":"Anjamino","tools":552,"local":true,"cats":["image","pdf","data"]}';run();};
 ui.onExport(()=>dlText(out.textContent,
   tab==='convert'?'anjamino.csv':tab==='schema'?'anjamino-schema.json':'anjamino.json',
   tab==='convert'?'text/csv;charset=utf-8':'application/json'));
 ui.onSave(()=>copy(out.textContent));
 run();
}

/* ================= Markdown Editor ================= */
function mdHtml(md){const lines=md.split('\n');let h='',inCode=false,inList=false,inTable=false;
 const inline=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/~~([^~]+)~~/g,'<del>$1</del>')
  .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g,'<img alt="$1" src="$2">')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 for(const line of lines){
  if(line.startsWith('```')){h+=inCode?'</code></pre>':'<pre><code>';inCode=!inCode;continue;}
  if(inCode){h+=esc(line)+'\n';continue;}
  const hd=line.match(/^(#{1,6})\s+(.*)/);if(hd){h+=`<h${hd[1].length}>${inline(hd[2])}</h${hd[1].length}>`;continue;}
  if(/^\|.*\|$/.test(line.trim())){if(/^\|[\s:|-]+\|$/.test(line.trim()))continue;
    const cells=line.trim().slice(1,-1).split('|').map(c=>inline(c.trim()));
    if(!inTable){h+='<table><tr>'+cells.map(c=>`<th>${c}</th>`).join('')+'</tr>';inTable=true;}
    else h+='<tr>'+cells.map(c=>`<td>${c}</td>`).join('')+'</tr>';continue;}
  if(inTable){h+='</table>';inTable=false;}
  const task=line.match(/^\s*[-*]\s+\[( |x)\]\s+(.*)/i);
  if(task){if(!inList){h+='<ul>';inList=true;}h+=`<li><input type="checkbox" disabled ${task[1].toLowerCase()==='x'?'checked':''}> ${inline(task[2])}</li>`;continue;}
  const li=line.match(/^\s*[-*]\s+(.*)/);if(li){if(!inList){h+='<ul>';inList=true;}h+=`<li>${inline(li[1])}</li>`;continue;}
  if(inList){h+='</ul>';inList=false;}
  if(/^>\s?/.test(line)){h+=`<blockquote>${inline(line.replace(/^>\s?/,''))}</blockquote>`;continue;}
  if(/^(-{3,}|\*{3,})$/.test(line.trim())){h+='<hr>';continue;}
  if(line.trim())h+=`<p>${inline(line)}</p>`;}
 if(inCode)h+='</code></pre>';if(inList)h+='</ul>';if(inTable)h+='</table>';return h;}
function markdownEditor(body,tool){
 let mode='split';
 const saved=localStorage.getItem('anjamino:md')||'# Anjamino\n\n'+fa('اینجا بنویس، پیش‌نمایش زنده رو ببین.','Write here, see the live preview.')+'\n\n- [x] Markdown\n- [ ] '+fa('خروجی HTML','Export HTML');
 const ui=shell(body,tool,fa('متن','Text'),fa('پیش‌نمایش زنده مارک‌داون، کنار هم روی صفحه بزرگ. پیش‌نویس خودکار ذخیره می‌شه.','Live GitHub-flavored preview as you type. Your draft autosaves.'),
  railBtns([['editor','✎',fa('ویرایشگر','Editor')],['split','◧',fa('تقسیم','Split')],['preview','👁',fa('پیش‌نمایش','Preview')]],'split'),
  `<button class="jk-btn block" data-x="html">${fa('کپی HTML','Copy HTML')}</button>
   <button class="jk-btn block" data-x="page">${fa('دانلود صفحه HTML','Download HTML page')}</button>
   <button class="jk-btn block" data-x="md">${fa('خروجی .md','Export .md')}</button>
   <label class="jk-check"><input type="checkbox" data-remote> ${fa('بارگذاری عکس‌های اینترنتی','Load remote images')}</label>`,
  `<div class="jk-split" data-split><textarea class="jk-area" data-in rows="18">${esc(saved)}</textarea>
   <div class="jk-md" data-out></div></div>`);
 const inp=$(body,'[data-in]'),out=$(body,'[data-out]'),split=$(body,'[data-split]');
 function run(){let h=mdHtml(inp.value);
   if(!$(body,'[data-remote]').checked)h=h.replace(/<img[^>]*>/g,'<span class="jk-hint">[image]</span>');
   out.innerHTML=h;localStorage.setItem('anjamino:md',inp.value);
   ui.status(`${inp.value.trim().split(/\s+/).filter(Boolean).length} ${fa('کلمه','words')} · ${inp.value.length} ${fa('نویسه','chars')}`);}
 inp.oninput=run;$(body,'[data-remote]').onchange=run;run();
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));mode=b.dataset.rail;
   inp.style.display=mode==='preview'?'none':'';out.style.display=mode==='editor'?'none':'';});
 $(body,'[data-x=html]').onclick=()=>copy(mdHtml(inp.value));
 $(body,'[data-x=page]').onclick=()=>dlText(`<!doctype html><meta charset="utf-8"><title>Anjamino</title><body style="font-family:system-ui;max-width:760px;margin:40px auto;padding:0 16px">${mdHtml(inp.value)}</body>`,'anjamino.html','text/html');
 $(body,'[data-x=md]').onclick=()=>dlText(inp.value,'anjamino.md','text/markdown');
 ui.onExport(()=>dlText(inp.value,'anjamino.md','text/markdown'));
 ui.onSave(()=>{localStorage.setItem('anjamino:md',inp.value);ui.status(t().save+' ✓');});
}

/* ================= Regex Tester ================= */
const RX_LIB=[['Email','[\\w.+-]+@[\\w-]+\\.[\\w.]+'],['URL','https?:\\/\\/[^\\s]+'],['IPv4','\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b'],
 ['Date YYYY-MM-DD','\\d{4}-\\d{2}-\\d{2}'],['Hex color','#[0-9a-fA-F]{3,8}\\b'],['Number','-?\\d+(?:\\.\\d+)?'],
 ['Word','\\b\\w+\\b'],['Hashtag','#\\w+'],['Mention','@\\w+'],['Phone','\\+?\\d[\\d\\s-]{7,}\\d'],
 ['UUID','[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'],['Slug','[a-z0-9]+(?:-[a-z0-9]+)*'],
 ['HTML tag','<\\/?[a-z][^>]*>'],['Quoted','"([^"]*)"'],['Whitespace','\\s+'],['Semver','\\d+\\.\\d+\\.\\d+']];
function regexTester(body,tool){
 const ui=shell(body,tool,fa('توسعه‌دهنده','Developer'),fa('الگو رو بنویس، متن رو بچسبون؛ تطابق‌ها زنده هایلایت می‌شن.','Type a pattern, paste text; matches highlight as you type.'),
  railBtns([['test','.*',fa('تست','Test')],['library','📚',fa('کتابخانه','Library')],['cheat','⌨',fa('راهنما','Cheat sheet')]],'test'),
  `<h3>Flags</h3><div class="jk-flags">${['g','i','m','s','u','y'].map(f=>`<label class="jk-check"><input type="checkbox" data-flag="${f}" ${f==='g'?'checked':''}> ${f}</label>`).join('')}</div>
   <label class="jk-check"><input type="checkbox" data-replace-on> ${fa('جایگزینی','Replace')}</label>
   <input class="jk-input mono" data-replace dir="ltr" placeholder="$1" disabled>
   <button class="jk-btn block" data-copy-pat>${fa('کپی الگو','Copy pattern')}</button>`,
  `<div class="jk-rx"><span>/</span><input class="jk-input mono" data-pat dir="ltr" value="\\b\\w+@\\w+\\.\\w+\\b"><span data-flags>/g</span></div>
   <textarea class="jk-area" data-in rows="6">mail me at sara@example.com or ali@test.ir</textarea>
   <div class="jk-out" data-hl></div><div data-list></div><div data-area></div>`);
 const pat=$(body,'[data-pat]'),inp=$(body,'[data-in]'),hl=$(body,'[data-hl]'),list=$(body,'[data-list]'),area=$(body,'[data-area]');
 function run(){const flags=$$(body,'[data-flag]').filter(x=>x.checked).map(x=>x.dataset.flag).join('');
  $(body,'[data-flags]').textContent='/'+flags;
  const repOn=$(body,'[data-replace-on]').checked;$(body,'[data-replace]').disabled=!repOn;
  try{const rx=new RegExp(pat.value,flags.includes('g')?flags:flags+'g');
   const matches=[...inp.value.matchAll(rx)].slice(0,5000);const t0=performance.now();
   let h='',last=0;matches.slice(0,200).forEach(m=>{h+=esc(inp.value.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';last=m.index+m[0].length;});
   hl.innerHTML=h+esc(inp.value.slice(last));
   list.innerHTML=matches.slice(0,200).map((m,i)=>`<div class="jk-card mono" dir="ltr" style="text-align:left">#${i+1} [${m.index}–${m.index+m[0].length}] ${esc(m[0])}${m.length>1?' · '+m.slice(1).map((g,j)=>`$${j+1}=${esc(g??'')}`).join(' '):''}${m.groups?' · '+Object.entries(m.groups).map(([k,v])=>k+'='+esc(v??'')).join(' '):''}</div>`).join('');
   if(repOn)hl.innerHTML='<b>'+fa('نتیجه جایگزینی:','Replaced:')+'</b><br>'+esc(inp.value.replace(rx,$(body,'[data-replace]').value));
   ui.status(`${matches.length} ${fa('تطابق','matches')} · ${(performance.now()-t0).toFixed(1)} ms`);
  }catch(e){hl.innerHTML=`<span class="jk-err">✕ ${esc(e.message)}</span>`;list.innerHTML='';ui.status('✕ '+t().error);}}
 [pat,inp,$(body,'[data-replace]')].forEach(e=>e.oninput=run);
 $$(body,'[data-flag]').forEach(e=>e.onchange=run);$(body,'[data-replace-on]').onchange=run;run();
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));
   if(b.dataset.rail==='library')area.innerHTML=RX_LIB.map(([n,p])=>`<button class="jk-card jk-lib" data-lib="${esc(p)}"><b>${n}</b><span class="mono" dir="ltr">${esc(p)}</span></button>`).join(''),
     $$(area,'[data-lib]').forEach(x=>x.onclick=()=>{pat.value=x.dataset.lib;area.innerHTML='';run();});
   else if(b.dataset.rail==='cheat')area.innerHTML=`<div class="jk-out mono" dir="ltr">. any · \\d digit · \\w word · \\s space\n^ start · $ end · * 0+ · + 1+ · ? 0/1\n{n,m} repeat · [abc] class · (a|b) group\n(?&lt;name&gt;…) named · \\b boundary</div>`;
   else area.innerHTML='';});
 $(body,'[data-copy-pat]').onclick=()=>copy('/'+pat.value+'/'+$$(body,'[data-flag]').filter(x=>x.checked).map(x=>x.dataset.flag).join(''));
 ui.onExport(()=>copy(hl.textContent));ui.onSave(()=>copy(pat.value));
}

/* ================= Gradient Generator ================= */
function gradientGen(body,tool){
 let type='linear',angle=90,cx=50,cy=50,shape='circle';
 let stops=[{c:'#3554f5',p:0},{c:'#e2b1ec',p:55},{c:'#f6dc84',p:100}];
 const PRESETS={Dusk:['#2b1055','#7597de'],Ocean:['#0f766e','#38bdf8'],Ember:['#7f1d1d','#f59e0b'],
  Mint:['#aee3c6','#f7f5f0'],Slate:['#334155','#94a3b8'],Aurora:['#22c55e','#8b5cf6','#ec4899']};
 const ui=shell(body,tool,fa('طراحی','Design'),fa('نوع رو انتخاب کن، روی نوار کلیک کن تا رنگ اضافه بشه، بکششون و CSS رو کپی کن.','Pick a type, click the bar to add stops, drag them, copy the CSS.'),
  railBtns([['linear','↗',fa('خطی','Linear')],['radial','◎',fa('شعاعی','Radial')],['conic','◐',fa('مخروطی','Conic')]],'linear'),
  `<h3>${fa('پیش‌فرض‌ها','Presets')}</h3><div class="jk-presets">${Object.keys(PRESETS).map(n=>`<button data-preset="${n}" style="background:linear-gradient(90deg,${PRESETS[n].join(',')})" title="${n}" aria-label="${n}"></button>`).join('')}</div>
   <button class="jk-btn block" data-random>🎲 ${fa('تصادفی','Randomize')}</button>
   ${slider(fa('زاویه','Angle'),0,360,90,'°')}${slider(fa('مرکز X','Center X'),0,100,50,'%')}${slider(fa('مرکز Y','Center Y'),0,100,50,'%')}
   <h3>${fa('شکل','Shape')}</h3>${seg([['circle',fa('دایره','Circle')],['ellipse',fa('بیضی','Ellipse')]],'circle')}
   <h3>PNG</h3><div class="jk-toolbar"><input class="jk-input" data-w type="number" value="1920" min="1" max="8192"><span>×</span><input class="jk-input" data-h type="number" value="1080" min="1" max="8192"></div>`,
  `<div class="jk-grad" data-preview></div>
   <div class="jk-stopbar" data-bar></div><div data-stops></div>
   <div class="jk-out mono" data-css dir="ltr"></div>`);
 function css(){const s=stops.slice().sort((a,b)=>a.p-b.p).map(x=>`${x.c} ${x.p}%`).join(', ');
   return type==='linear'?`linear-gradient(${angle}deg, ${s})`
     :type==='radial'?`radial-gradient(${shape} at ${cx}% ${cy}%, ${s})`
     :`conic-gradient(from ${angle}deg at ${cx}% ${cy}%, ${s})`;}
 function render(){$(body,'[data-preview]').style.background=css();
   $(body,'[data-bar]').style.background=`linear-gradient(90deg, ${stops.slice().sort((a,b)=>a.p-b.p).map(x=>`${x.c} ${x.p}%`).join(',')})`;
   $(body,'[data-bar]').innerHTML=stops.map((s,i)=>`<span class="jk-stop" data-stop="${i}" style="inset-inline-start:${s.p}%;background:${s.c}"></span>`).join('');
   $(body,'[data-stops]').innerHTML=stops.map((s,i)=>`<div class="jk-toolbar"><input type="color" value="${s.c}" data-c="${i}">
     <input class="jk-input mono" value="${s.c}" data-hex="${i}" dir="ltr">
     <input class="jk-input" type="number" min="0" max="100" value="${s.p}" data-p="${i}"><span>%</span>
     <button class="jk-btn ghost" data-del="${i}" ${stops.length<=2?'disabled':''}>✕</button></div>`).join('');
   $(body,'[data-css]').textContent='background: '+css()+';';
   $$(body,'[data-c]').forEach(e=>e.oninput=()=>{stops[+e.dataset.c].c=e.value;render();});
   $$(body,'[data-hex]').forEach(e=>e.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(e.value)){stops[+e.dataset.hex].c=e.value;render();}});
   $$(body,'[data-p]').forEach(e=>e.onchange=()=>{stops[+e.dataset.p].p=Math.max(0,Math.min(100,+e.value||0));render();});
   $$(body,'[data-del]').forEach(e=>e.onclick=()=>{stops.splice(+e.dataset.del,1);render();});
   $$(body,'[data-stop]').forEach(el=>{el.onpointerdown=ev=>{ev.preventDefault();const bar=$(body,'[data-bar]'),r=bar.getBoundingClientRect();
     const move=e2=>{const rtl=document.documentElement.dir==='rtl';
       let p=(e2.clientX-r.left)/r.width*100;if(rtl)p=100-p;
       stops[+el.dataset.stop].p=Math.round(Math.max(0,Math.min(100,p)));render();};
     const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);};
     addEventListener('pointermove',move);addEventListener('pointerup',up);};});
   ui.status(css());}
 $(body,'[data-bar]').onclick=e=>{if(e.target.dataset.stop!=null)return;const r=e.currentTarget.getBoundingClientRect();
   let p=Math.round((e.clientX-r.left)/r.width*100);if(document.documentElement.dir==='rtl')p=100-p;
   stops.push({c:'#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'),p});render();};
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));type=b.dataset.rail;render();});
 bindSliders(body,(label,v)=>{if(label.includes('زاویه')||label==='Angle')angle=v;
   else if(label.endsWith('X'))cx=v;else cy=v;render();});
 bindSeg(body,v=>{shape=v;render();});
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{const cols=PRESETS[b.dataset.preset];
   stops=cols.map((c,i)=>({c,p:Math.round(i/(cols.length-1)*100)}));render();});
 $(body,'[data-random]').onclick=()=>{stops=stops.map(s=>({...s,c:'#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0')}));render();};
 render();
 ui.onExport(()=>{const w=Math.min(8192,Math.max(1,+$(body,'[data-w]').value||1920)),
   h=Math.min(8192,Math.max(1,+$(body,'[data-h]').value||1080));
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
   let gr;const sorted=stops.slice().sort((a,b)=>a.p-b.p);
   if(type==='linear'){const a=(angle-90)*Math.PI/180;
     gr=g.createLinearGradient(w/2-Math.cos(a)*w/2,h/2-Math.sin(a)*h/2,w/2+Math.cos(a)*w/2,h/2+Math.sin(a)*h/2);}
   else if(type==='radial')gr=g.createRadialGradient(cx/100*w,cy/100*h,0,cx/100*w,cy/100*h,Math.max(w,h)/1.4);
   else if(g.createConicGradient)gr=g.createConicGradient(angle*Math.PI/180,cx/100*w,cy/100*h);
   else gr=g.createLinearGradient(0,0,w,h);
   sorted.forEach(s=>gr.addColorStop(s.p/100,s.c));g.fillStyle=gr;g.fillRect(0,0,w,h);
   cv.toBlob(b=>dl(b,'anjamino-gradient.png'));});
 ui.onSave(()=>copy('background: '+css()+';'));
}

/* ================= QR Generator ================= */
function qrGen(body,tool){
 let type='link';
 const TYPES=[['link','🔗',fa('لینک','Link')],['text','T',fa('متن','Text')],['wifi','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:block"><path d="M4 10a12 12 0 0 1 16 0"/><path d="M7.5 13.5a7 7 0 0 1 9 0"/><circle cx="12" cy="17.5" r="1.4" fill="currentColor" stroke="none"/></svg>','Wi-Fi'],
  ['email','✉',fa('ایمیل','Email')],['phone','📞',fa('تلفن','Phone')],['sms','💬','SMS'],
  ['vcard','👤',fa('کارت تماس','Contact')],['geo','📍',fa('مکان','Location')]];
 const ui=shell(body,tool,fa('ابزارهای کاربردی','Utilities'),fa('نوع رو انتخاب کن، جزئیات رو بنویس؛ کد زنده ساخته می‌شه. SVG یا PNG دانلود کن.','Choose a type, fill in the details; the code updates as you type. Download SVG or PNG.'),
  railBtns(TYPES,'link'),
  `<h3>${fa('تصحیح خطا','Error correction')}</h3>${seg([['L','L'],['M','M'],['Q','Q'],['H','H']],'M')}
   ${slider(fa('حاشیه','Margin'),0,10,2,'')}
   <label class="jk-field"><span>${fa('رنگ کد','Foreground')}</span><span style="display:flex;gap:8px;align-items:center"><input type="color" data-fg value="#2a2723" style="flex:1;min-width:0"><input class="jk-input mono" data-fghex value="#2A2723" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span></label>
   <label class="jk-field"><span>${fa('پس‌زمینه','Background')}</span><span style="display:flex;gap:8px;align-items:center"><input type="color" data-bg value="#ffffff" style="flex:1;min-width:0"><input class="jk-input mono" data-bghex value="#FFFFFF" dir="ltr" spellcheck="false" maxlength="7" style="width:92px;flex:none;text-transform:uppercase"></span></label>
   <label class="jk-check" style="min-height:40px"><input type="checkbox" data-round style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('نقطه‌های گرد','Round dots')}</label>
   <label class="jk-field"><span>PNG px</span><input class="jk-input" data-size type="number" value="1024" min="128" max="4096"></label>
   <button class="jk-btn block" data-x="svg">SVG</button><button class="jk-btn block" data-x="png">PNG</button>`,
  `<div data-fields></div><div class="jk-qr" data-qr></div><p class="jk-hint" data-warn></p>
   <p class="jk-hint mono" data-payload dir="ltr" style="max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center"></p>`);
 let ecc='M',margin=2;
 const F={link:[['url',fa('نشانی','URL'),'https://anjamino.pages.dev']],
  text:[['text',fa('متن','Text'),fa('سلام از انجامینو','Hello from Anjamino')]],
  wifi:[['ssid','SSID','MyWiFi'],['pass',fa('رمز','Password'),''],['sec',fa('امنیت','Security'),'WPA']],
  email:[['to',fa('به','To'),''],['subject',fa('موضوع','Subject'),''],['body',fa('متن','Body'),'']],
  phone:[['num',fa('شماره','Number'),'+98']],sms:[['num',fa('شماره','Number'),'+98'],['msg',fa('پیام','Message'),'']],
  vcard:[['name',fa('نام','Name'),''],['phone',fa('تلفن','Phone'),''],['email',fa('ایمیل','Email'),''],['org',fa('سازمان','Organization'),'']],
  geo:[['lat',fa('عرض','Latitude'),'35.6892'],['lng',fa('طول','Longitude'),'51.3890']]};
 function fields(){$(body,'[data-fields]').innerHTML=F[type].map(([k,l,v])=>
   k==='sec'?`<label class="jk-field"><span>${esc(l)}</span><select class="jk-input" data-f="sec">
     <option value="WPA" selected>WPA/WPA2</option><option value="WEP">WEP</option>
     <option value="nopass">${fa('بدون رمز','Open')}</option></select></label>`
   :`<label class="jk-field"><span>${esc(l)}</span><input class="jk-input" data-f="${k}" value="${esc(v)}"></label>`).join('')
   +(type==='wifi'?`<label class="jk-check" style="min-height:40px"><input type="checkbox" data-f="hidden" style="width:18px;height:18px;flex:none;margin:0;accent-color:var(--accent,#3554f5);cursor:pointer"> ${fa('شبکه مخفی','Hidden network')}</label>`:'');
  $$(body,'[data-f]').forEach(e=>{e.oninput=render;e.onchange=render;});}
 function payload(){const v={};$$(body,'[data-f]').forEach(e=>v[e.dataset.f]=e.type==='checkbox'?e.checked:e.value);
  const e2=s=>String(s||'').replace(/([\\;,:"])/g,'\\$1');
  switch(type){case 'wifi':return `WIFI:T:${v.sec||'WPA'};S:${e2(v.ssid)};${v.sec==='nopass'?'':'P:'+e2(v.pass)+';'}${v.hidden?'H:true;':''};`;
   case 'email':return `mailto:${v.to}?subject=${encodeURIComponent(v.subject||'')}&body=${encodeURIComponent(v.body||'')}`;
   case 'phone':return 'tel:'+v.num; case 'sms':return `sms:${v.num}?body=${encodeURIComponent(v.msg||'')}`;
   case 'vcard':return `BEGIN:VCARD\nVERSION:3.0\nFN:${v.name}\nTEL:${v.phone}\nEMAIL:${v.email}\nORG:${v.org}\nEND:VCARD`;
   case 'geo':return `geo:${v.lat},${v.lng}`;
   default:return v.url||v.text||'';}}
 function matrix(){const data=payload();if(!data)return null;
  for(let ver=1;ver<=40;ver++){try{const q=qrcode(ver,ecc);q.addData(data);q.make();return q;}catch(e){}}
  return null;}
 function svgString(size){const q=matrix();if(!q)return '';const n=q.getModuleCount(),tot=n+margin*2;
  const fg=$(body,'[data-fg]').value,bg=$(body,'[data-bg]').value,round=$(body,'[data-round]').checked;
  let cells='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))
    cells+=round?`<circle cx="${c+margin+.5}" cy="${r+margin+.5}" r=".5"/>`:`<rect x="${c+margin}" y="${r+margin}" width="1" height="1"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${size}" height="${size}"><rect width="${tot}" height="${tot}" fill="${bg}"/><g fill="${fg}">${cells}</g></svg>`;}
 function render(){const q=matrix();
  $(body,'[data-qr]').innerHTML=q?svgString(320):`<p class="jk-err">${fa('متن برای QR خیلی بلنده','Content too long for a QR code')}</p>`;
  const fg=$(body,'[data-fg]').value,bg=$(body,'[data-bg]').value;
  const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;};
  $(body,'[data-warn]').textContent=Math.abs(lum(fg)-lum(bg))<.35?fa('⚠️ کنتراست کمه؛ شاید اسکن نشه','⚠️ Low contrast; may not scan'):'';
  const payEl=$(body,'[data-payload]');payEl.textContent=payload();payEl.title=payload();
  $(body,'[data-fghex]').value=fg.toUpperCase();$(body,'[data-bghex]').value=bg.toUpperCase();
  ui.status(q?`${fa('نسخه','Version')} · ${q.getModuleCount()}×${q.getModuleCount()} · ${ecc}`:t().error);}
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));type=b.dataset.rail;fields();render();});
 bindSeg(body,v=>{ecc=v;render();});
 bindSliders(body,(l,v)=>{margin=v;render();});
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
 fields();render();
 ui.onExport(()=>$(body,'[data-x=png]').click());ui.onSave(()=>copy(payload()));
}

/* ================= Audio Trimmer ================= */
function wavBlob(buffer,start,end,fadeIn,fadeOut,db,mono){
 const sr=buffer.sampleRate,s0=Math.floor(start*sr),s1=Math.min(buffer.length,Math.floor(end*sr));
 const chs=mono?1:buffer.numberOfChannels,len=Math.max(1,s1-s0),gain=Math.pow(10,db/20);
 const out=new DataView(new ArrayBuffer(44+len*chs*2));
 const wstr=(o,s)=>{for(let i=0;i<s.length;i++)out.setUint8(o+i,s.charCodeAt(i));};
 wstr(0,'RIFF');out.setUint32(4,36+len*chs*2,true);wstr(8,'WAVEfmt ');out.setUint32(16,16,true);
 out.setUint16(20,1,true);out.setUint16(22,chs,true);out.setUint32(24,sr,true);
 out.setUint32(28,sr*chs*2,true);out.setUint16(32,chs*2,true);out.setUint16(34,16,true);
 wstr(36,'data');out.setUint32(40,len*chs*2,true);
 const data=[];for(let c=0;c<buffer.numberOfChannels;c++)data.push(buffer.getChannelData(c));
 let o=44;for(let i=0;i<len;i++){let g=gain;const tsec=i/sr,dur=len/sr;
   if(fadeIn>0&&tsec<fadeIn)g*=tsec/fadeIn;
   if(fadeOut>0&&dur-tsec<fadeOut)g*=(dur-tsec)/fadeOut;
   for(let c=0;c<chs;c++){const v=mono?(data[0][s0+i]+(data[1]?data[1][s0+i]:data[0][s0+i]))/2:data[c][s0+i];
     out.setInt16(o,Math.max(-1,Math.min(1,v*g))*32767,true);o+=2;}}
 return new Blob([out.buffer],{type:'audio/wav'});}
function audioTrimmer(body,tool){
 let buffer=null,name='audio',start=0,end=0,src=null,actx=null;
 const ui=shell(body,tool,fa('رسانه','Media'),fa('روی موج صدا بکش تا انتخاب کنی، فید و صدا رو تنظیم کن و WAV ذخیره کن.','Drag on the waveform to select, add fades, change volume and save a WAV.'),
  railBtns([['trim','✂',fa('برش','Trim')],['fade','〰',fa('فید','Fade')],['vol','🔊',fa('صدا','Volume')]],'trim'),
  `${slider(fa('فید ورود (ثانیه)','Fade in (s)'),0,10,0,'')}${slider(fa('فید خروج (ثانیه)','Fade out (s)'),0,10,0,'')}
   ${slider(fa('صدا (dB)','Volume (dB)'),-24,12,0,' dB')}
   <label class="jk-check"><input type="checkbox" data-mono> ${fa('مونو','Mix to mono')}</label>
   <button class="jk-btn block primary" data-play>▶ ${fa('پخش انتخاب','Play selection')}</button>
   <button class="jk-btn block" data-savewav>${fa('ذخیره WAV','Save WAV')}</button>`,
  `<div data-area>${dropHtml('audio/*,video/*')}</div>
   <canvas class="jk-wave" data-wave width="1000" height="220"></canvas>
   <div class="jk-toolbar"><label>${fa('شروع','Start')} <input class="jk-input" data-start type="number" step="0.1" value="0"></label>
   <label>${fa('پایان','End')} <input class="jk-input" data-end type="number" step="0.1" value="0"></label>
   <span data-info></span></div>`);
 const cv=$(body,'[data-wave]');let fadeIn=0,fadeOut=0,db=0;
 function draw(){const g=cv.getContext('2d');g.clearRect(0,0,1000,220);
  g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface-2')||'#eee';g.fillRect(0,0,1000,220);
  if(!buffer)return;const d=buffer.getChannelData(0),step=Math.floor(d.length/1000);
  const x0=start/buffer.duration*1000,x1=end/buffer.duration*1000;
  g.fillStyle='rgba(53,84,245,.18)';g.fillRect(x0,0,x1-x0,220);
  for(let x=0;x<1000;x++){let mx=0;for(let i=0;i<step;i+=Math.max(1,step>>4))mx=Math.max(mx,Math.abs(d[x*step+i]||0));
    g.fillStyle=x>=x0&&x<=x1?'#3554f5':'#9a958b';g.fillRect(x,110-mx*100,1,Math.max(2,mx*200));}
  $(body,'[data-start]').value=start.toFixed(2);$(body,'[data-end]').value=end.toFixed(2);
  const est=Math.round((end-start)*buffer.sampleRate*( $(body,'[data-mono]').checked?1:buffer.numberOfChannels)*2/1024);
  $(body,'[data-info]').textContent=`${(end-start).toFixed(2)}s · ~${est} KB WAV`;
  ui.status(`${name} · ${buffer.duration.toFixed(2)}s · ${buffer.sampleRate} Hz`);}
 bindDrop(body,async fs=>{try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();
   buffer=await actx.decodeAudioData(await fs[0].arrayBuffer());name=fs[0].name.replace(/\.[^.]+$/,'');
   start=0;end=buffer.duration;$(body,'[data-area]').innerHTML='';draw();}
  catch(e){ui.status('✕ '+fa('این فایل صوتی خونده نشد','Could not decode this audio'));}});
 let drag=null;cv.onpointerdown=e=>{if(!buffer)return;const r=cv.getBoundingClientRect();
   drag=(e.clientX-r.left)/r.width*buffer.duration;start=end=drag;draw();};
 cv.onpointermove=e=>{if(drag==null||!buffer)return;const r=cv.getBoundingClientRect();
   const cur=Math.max(0,Math.min(buffer.duration,(e.clientX-r.left)/r.width*buffer.duration));
   start=Math.min(drag,cur);end=Math.max(drag,cur);draw();};
 addEventListener('pointerup',()=>drag=null);
 $(body,'[data-start]').onchange=e=>{start=Math.max(0,+e.target.value||0);draw();};
 $(body,'[data-end]').onchange=e=>{end=Math.min(buffer?buffer.duration:0,+e.target.value||0);draw();};
 bindSliders(body,(label,v)=>{if(label.includes('ورود')||label.includes('Fade in'))fadeIn=v;
   else if(label.includes('خروج')||label.includes('Fade out'))fadeOut=v;else db=v;});
 $(body,'[data-mono]').onchange=draw;
 $(body,'[data-play]').onclick=()=>{if(!buffer)return;
   if(src){try{src.stop();}catch(e){}src=null;return;}
   src=actx.createBufferSource();src.buffer=buffer;
   const g=actx.createGain();g.gain.value=Math.pow(10,db/20);
   src.connect(g).connect(actx.destination);src.start(0,start,end-start);
   src.onended=()=>src=null;};
 const save=()=>{if(buffer)dl(wavBlob(buffer,start,end,fadeIn,fadeOut,db,$(body,'[data-mono]').checked),name+'-trim.wav');};
 $(body,'[data-savewav]').onclick=save;ui.onExport(save);ui.onSave(save);draw();
}

/* ================= Invoice Generator ================= */
function invoiceGen(body,tool){
 let items=[{d:fa('خدمات طراحی','Design services'),q:1,p:5000000},{d:fa('پشتیبانی','Support'),q:2,p:750000}];
 let saved={};try{saved=JSON.parse(localStorage.getItem('anjamino:invoice')||'{}');}catch(e){}
 if(Array.isArray(saved.items)&&saved.items.length)items=saved.items;
 /* Jalali today in fa (native date input would show Gregorian + empty);
    ISO today in en. Saved date wins when present. */
 const jalaliToday=()=>{try{const parts=new Intl.DateTimeFormat('fa-IR-u-ca-persian',
    {year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
   const g=k=>(parts.find(x=>x.type===k)||{}).value||'';
   return `${g('year')}/${g('month')}/${g('day')}`;}catch(e){return '';}};
 const isoToday=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');
   return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;};
 const dateVal=saved.date||(L==='fa'?jalaliToday():isoToday());
 const numStyle='width:100%;min-width:0;box-sizing:border-box';
 const ui=shell(body,tool,fa('کسب‌وکار','Business'),fa('جزئیات خودت و مشتری رو بنویس، ردیف‌ها رو اضافه کن؛ مالیات و مانده زنده حساب می‌شن.','Fill in your and your client’s details, add line items; taxes and balance update as you type.'),
  railBtns([['edit','✎',fa('ویرایش','Edit')],['preview','👁',fa('پیش‌نمایش','Preview')],['saved','🗂',fa('ذخیره‌شده‌ها','Saved')]],'edit'),
  `<h3>${fa('قالب','Template')}</h3>${seg([['classic',fa('کلاسیک','Classic')],['modern',fa('مدرن','Modern')],['minimal',fa('مینیمال','Minimal')]],'classic')}
   <label class="jk-field"><span>${fa('رنگ اصلی','Accent')}</span><input type="color" data-accent value="#0b4f5c"></label>
   <label class="jk-field"><span>${fa('واحد پول','Currency')}</span><select class="jk-input" data-cur>
     <option value="تومان">تومان</option><option value="ریال">ریال</option><option value="USD">USD</option>
     <option value="EUR">EUR</option><option value="INR">INR</option></select></label>
   <label class="jk-check"><input type="checkbox" data-stamp> ${fa('مهر پرداخت‌شده','Paid stamp')}</label>
   <button class="jk-btn block" data-print>🖨 ${fa('چاپ / PDF','Print / PDF')}</button>`,
  `<div class="jk-card" data-savedbox hidden style="display:none;flex-direction:column;align-items:stretch"></div>
   <div class="jk-invoice" data-inv style="box-sizing:border-box;max-width:100%;overflow:hidden">
    <div class="jk-inv-head" style="align-items:flex-start">
     <div style="flex:1 1 220px;min-width:0"><input class="jk-input big" data-from placeholder="${fa('نام کسب‌وکار تو','Your business')}" value="${esc(saved.from||'Anjamino')}">
     <input class="jk-input" data-from2 placeholder="${fa('نشانی و شناسه مالیاتی','Address & tax ID')}" value="${esc(saved.from2||'')}" style="margin-top:8px"></div>
     <div class="jk-inv-title" style="flex:0 1 220px;min-width:0">${fa('فاکتور','INVOICE')}<input class="jk-input" data-num dir="ltr" value="${esc(saved.num||'INV-001')}" style="margin-top:8px;font-size:16px"></div></div>
    <div class="jk-grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))"><label class="jk-field"><span>${fa('مشتری','Client')}</span><input class="jk-input" data-client value="${esc(saved.client||'')}"></label>
     <label class="jk-field"><span>${fa('تاریخ','Date')}</span><input class="jk-input" data-date ${L==='fa'?'type="text" inputmode="numeric"':'type="date"'} value="${esc(dateVal)}"></label></div>
    <div style="overflow-x:auto;max-width:100%"><table class="jk-table" style="table-layout:fixed;min-width:520px">
     <colgroup><col style="width:34%"><col style="width:13%"><col style="width:24%"><col style="width:21%"><col style="width:8%"></colgroup>
     <thead><tr><th>${fa('شرح','Description')}</th><th>${fa('تعداد','Qty')}</th><th>${fa('قیمت','Price')}</th><th>${fa('مبلغ','Amount')}</th><th></th></tr></thead>
     <tbody data-items></tbody></table></div>
    <button class="jk-btn ghost" data-add style="margin-top:10px">+ ${fa('ردیف تازه','Add item')}</button>
    <div class="jk-totals" style="width:min(360px,100%)">
     <label data-totrow>${fa('تخفیف ٪','Discount %')} <input class="jk-input" data-disc type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>
     <label data-totrow>${fa('مالیات ٪','Tax %')} <input class="jk-input" data-tax type="number" dir="ltr" value="10" style="width:min(150px,52%);min-width:0"></label>
     <label data-totrow>${fa('حمل','Shipping')} <input class="jk-input" data-ship type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>
     <label data-totrow>${fa('پرداخت‌شده','Amount paid')} <input class="jk-input" data-paid type="number" dir="ltr" value="0" style="width:min(150px,52%);min-width:0"></label>
     <div data-total></div></div>
    <textarea class="jk-area" data-notes rows="2" placeholder="${fa('یادداشت و شرایط پرداخت','Notes & payment terms')}">${esc(saved.notes||'')}</textarea>
    <div class="jk-stamp" data-stampel hidden>PAID</div></div>`);
 const fmt=n=>Math.round(n).toLocaleString(L==='fa'?'fa-IR':'en-US');
 function renderTotals(){const cur=$(body,'[data-cur]').value;
  const sub=items.reduce((a,it)=>a+it.q*it.p,0);
  const disc=sub*(+$(body,'[data-disc]').value||0)/100;
  const tax=(sub-disc)*(+$(body,'[data-tax]').value||0)/100;
  const total=sub-disc+tax+(+$(body,'[data-ship]').value||0);
  const due=total-(+$(body,'[data-paid]').value||0);
  const row=(label,val,grand)=>`<div${grand?' class="grand"':''}><span>${label}</span><b style="white-space:nowrap"><bdi dir="ltr">${val}</bdi></b></div>`;
  $(body,'[data-total]').innerHTML=
   row(fa('جمع جزء','Subtotal'),`${fmt(sub)} ${cur}`)+
   row(fa('تخفیف','Discount'),`−${fmt(disc)}`)+
   row(fa('مالیات','Tax'),fmt(tax))+
   row(fa('جمع کل','Total'),`${fmt(total)} ${cur}`,true)+
   row(fa('مانده','Balance due'),`${fmt(due)} ${cur}`);
  $(body,'[data-inv]').style.setProperty('--accent2',$(body,'[data-accent]').value);
  $(body,'[data-stampel]').hidden=!$(body,'[data-stamp]').checked;
  ui.status(`${fa('جمع کل','Total')} ${fmt(total)} ${cur}`);}
 function renderItems(){
  $(body,'[data-items]').innerHTML=items.map((it,i)=>`<tr>
   <td style="white-space:normal"><input class="jk-input" data-d="${i}" value="${esc(it.d)}" style="${numStyle}"></td>
   <td><input class="jk-input num" data-q="${i}" type="number" dir="ltr" value="${it.q}" style="${numStyle}"></td>
   <td><input class="jk-input num" data-p="${i}" type="number" dir="ltr" value="${it.p}" style="${numStyle}"></td>
   <td data-amt="${i}" style="white-space:normal;word-break:break-word;font-variant-numeric:tabular-nums"><bdi dir="ltr">${fmt(it.q*it.p)}</bdi></td>
   <td><button class="jk-btn ghost" data-del="${i}" aria-label="${fa('حذف ردیف','Delete row')}">✕</button></td></tr>`).join('');
  /* Typing qty/price must not re-render the row (that dropped focus and
     clipped the price mid-edit); update amount + totals in place. */
  $$(body,'[data-d]').forEach(e=>e.oninput=()=>items[+e.dataset.d].d=e.value);
  const upd=i=>{const c=$(body,`[data-amt="${i}"]`);
    if(c)c.innerHTML=`<bdi dir="ltr">${fmt(items[i].q*items[i].p)}</bdi>`;renderTotals();};
  $$(body,'[data-q]').forEach(e=>e.oninput=()=>{items[+e.dataset.q].q=+e.value||0;upd(+e.dataset.q);});
  $$(body,'[data-p]').forEach(e=>e.oninput=()=>{items[+e.dataset.p].p=+e.value||0;upd(+e.dataset.p);});
  $$(body,'[data-del]').forEach(e=>e.onclick=()=>{items.splice(+e.dataset.del,1);renderItems();renderTotals();});
  applyTab();}
 $(body,'[data-add]').onclick=()=>{items.push({d:'',q:1,p:0});renderItems();renderTotals();};
 ['[data-disc]','[data-tax]','[data-ship]','[data-paid]','[data-cur]','[data-accent]','[data-stamp]']
  .forEach(s=>$(body,s).oninput=renderTotals);
 bindSeg(body,v=>{$(body,'[data-inv]').dataset.tpl=v;});
 /* Rail tabs: edit / preview (read-only, editing affordances hidden) /
    saved (restore point from localStorage). */
 let tab='edit';
 function applyTab(){const preview=tab==='preview';
  $$(body,'[data-inv] input,[data-inv] textarea').forEach(e=>{
    e.readOnly=preview;e.style.borderColor=preview?'transparent':'';
    e.style.background=preview?'transparent':'';});
  $(body,'[data-add]').style.display=preview?'none':'';
  $$(body,'[data-del]').forEach(e=>e.style.display=preview?'none':'');
  $$(body,'[data-totrow]').forEach(e=>e.style.display=preview?'none':'');
  const box=$(body,'[data-savedbox]');
  box.hidden=tab!=='saved';box.style.display=tab==='saved'?'flex':'none';
  if(tab==='saved'){let sv=null;try{sv=JSON.parse(localStorage.getItem('anjamino:invoice')||'null');}catch(e){}
    box.innerHTML=sv?`<b>${fa('فاکتور ذخیره‌شده','Saved invoice')}</b>
      <span>${esc(sv.from||'')} · ${esc(sv.client||'—')} · ${esc(sv.date||'')} · ${(sv.items||[]).length} ${fa('ردیف','items')}</span>
      <button class="jk-btn" data-restore>${fa('بازگردانی','Restore')}</button>`
     :`<span>${fa('هنوز چیزی ذخیره نشده؛ اول «ذخیره» رو بزن.','Nothing saved yet — press Save first.')}</span>`;
    const rb=$(box,'[data-restore]');
    if(rb)rb.onclick=()=>{items=Array.isArray(sv.items)&&sv.items.length?sv.items:items;
      $(body,'[data-from]').value=sv.from||'';$(body,'[data-client]').value=sv.client||'';
      if(sv.date)$(body,'[data-date]').value=sv.date;
      setTab('edit');renderItems();renderTotals();ui.status(t().done+' ✓');};}}
 function setTab(v){tab=v;
   $$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x.dataset.rail===v));
   applyTab();}
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>setTab(b.dataset.rail));
 const print=()=>{const clone=$(body,'[data-inv]').cloneNode(true);
   /* cloneNode copies attributes, not typed values: sync them, and drop
      editing buttons, or print shows defaults/empty date. */
   const src=$$(body,'[data-inv] input,[data-inv] textarea');
   $$(clone,'input,textarea').forEach((e,i)=>{if(src[i]){e.setAttribute('value',src[i].value);
       if(e.tagName==='TEXTAREA')e.textContent=src[i].value;}
     e.removeAttribute('readonly');});
   $$(clone,'[data-add],[data-del],[data-totrow]').forEach(e=>e.remove());
   const html=`<html dir="${L==='fa'?'rtl':'ltr'}"><head><meta charset="utf-8"><title>Invoice</title><style>body{font-family:system-ui;padding:32px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:8px}input,textarea,button{border:0;font:inherit;background:none}</style></head><body>${clone.innerHTML}</body></html>`;
   /* Telegram WebView blocks window.open/print: send HTML to bot chat. */
   if(CTX&&CTX.tg){dlText(html,'anjamino-invoice.html','text/html;charset=utf-8');return;}
   const w=window.open('','_blank');
   if(!w){dlText(html,'anjamino-invoice.html','text/html;charset=utf-8');return;}
   w.document.write(html+'<script>print()<\/script>');w.document.close();};
 $(body,'[data-print]').onclick=print;ui.onExport(print);
 ui.onSave(()=>{localStorage.setItem('anjamino:invoice',JSON.stringify(
   {from:$(body,'[data-from]').value,from2:$(body,'[data-from2]').value,
    num:$(body,'[data-num]').value,client:$(body,'[data-client]').value,
    date:$(body,'[data-date]').value,notes:$(body,'[data-notes]').value,items}));
   ui.status(t().save+' ✓');});
 renderItems();renderTotals();
}

/* ================= Screenshot Studio ================= */
function screenshotStudio(body,tool){
 let img=null,bg='linear-gradient(135deg,#3554f5,#e2b1ec)',pad=64,radius=18,shadow=40,frame='browser',
     canvasRatio='auto',tilt=0,anno=[];
 const ui=shell(body,tool,fa('عکس','Images'),fa('پس‌زمینه، قاب، فاصله و سایه رو انتخاب کن؛ فلش و متن اضافه کن و بخش خصوصی رو تار کن.','Pick a background, frame, padding and shadow; add arrows or text, and blur anything private.'),
  railBtns([['bg','🎨',fa('پس‌زمینه','Background')],['frame','🖼',fa('قاب','Frame')],['anno','✎',fa('نشانه','Annotate')],['privacy','🙈',fa('حریم خصوصی','Privacy')]],'bg'),
  `<h3>${fa('قاب','Frame')}</h3>${seg([['none',fa('هیچ','None')],['browser',fa('مرورگر','Browser')],['mac','macOS'],['win','Windows'],['phone',fa('گوشی','Phone')],['laptop',fa('لپ‌تاپ','Laptop')]],'browser')}
   <h3>${fa('بوم','Canvas')}</h3>${seg([['auto',fa('خودکار','Auto')],['1:1','1:1'],['16:9','16:9'],['4:3','4:3'],['4:5','4:5'],['9:16','9:16']],'auto')}
   ${slider(fa('فاصله','Padding'),0,200,64,'px')}${slider(fa('گردی گوشه','Corner radius'),0,60,18,'px')}
   ${slider(fa('سایه','Shadow'),0,100,40,'')}${slider(fa('چرخش سه‌بعدی','3D tilt'),-20,20,0,'°')}
   <label class="jk-field"><span>${fa('رنگ پس‌زمینه','Background color')}</span><input type="color" data-bgcolor value="#3554f5"></label>
   <div class="jk-presets">${['linear-gradient(135deg,#3554f5,#e2b1ec)','linear-gradient(135deg,#0f766e,#38bdf8)','linear-gradient(135deg,#f59e0b,#ef4444)','linear-gradient(135deg,#111827,#4b5563)','#f7f5f0','#2a2723']
     .map((g,i)=>`<button data-bg="${g}" style="background:${g}" aria-label="${fa('پس‌زمینه','Background')} ${i+1}" title="${fa('پس‌زمینه','Background')} ${i+1}"></button>`).join('')}</div>
   <button class="jk-btn block" data-addtext>+ ${fa('متن','Text')}</button>
   <button class="jk-btn block" data-blur>${fa('تارکردن وسط','Blur center')}</button>`,
  `<div data-area>${dropHtml('image/*',fa('اسکرین‌شات رو اینجا بنداز یا بچسبون','Drop a screenshot here, or paste it'))}</div>
   <canvas class="jk-canvas" data-cv width="1200" height="800" hidden style="display:none"></canvas>`);
 const cv=$(body,'[data-cv]');
 /* Empty state: only the drop zone shows (no duplicate placeholder
    canvas); rail/panel/save/export stay disabled until an image loads. */
 function syncEmpty(){const has=!!img;
  cv.hidden=!has;cv.style.display=has?'':'none';
  $$(body,'[data-rail],.jk-right button,.jk-right input,.jk-right select')
   .forEach(c=>c.disabled=!has);
  ['save','export'].forEach(a=>{const b=$(body,`[data-act=${a}]`);
   if(b){b.disabled=!has;
    b.title=has?'':fa('اول اسکرین‌شات رو انتخاب کن','Choose a screenshot first');}});}
 function draw(){const g=cv.getContext('2d');
  let W=1200,H=800;
  if(img&&canvasRatio==='auto'){W=img.naturalWidth+pad*2;H=img.naturalHeight+pad*2+(frame==='none'?0:56);}
  else if(canvasRatio!=='auto'){const[a,b]=canvasRatio.split(':').map(Number);W=1200;H=Math.round(1200*b/a);}
  cv.width=W;cv.height=H;
  if(bg.startsWith('linear')){const cols=bg.match(/#[0-9a-f]{6}/gi)||['#3554f5','#e2b1ec'];
    const gr=g.createLinearGradient(0,0,W,H);cols.forEach((c,i)=>gr.addColorStop(i/(cols.length-1),c));g.fillStyle=gr;}
  else g.fillStyle=bg;
  g.fillRect(0,0,W,H);
  if(!img)return;
  const barH=frame==='none'?0:56;
  const iw=Math.min(img.naturalWidth,W-pad*2),ih=iw*img.naturalHeight/img.naturalWidth;
  const x=(W-iw)/2,y=(H-ih-barH)/2;
  g.save();g.translate(W/2,H/2);g.transform(1,Math.tan(tilt*Math.PI/180)*.25,0,1,0,0);g.translate(-W/2,-H/2);
  g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=shadow;g.shadowOffsetY=shadow/3;
  g.fillStyle='#fff';g.beginPath();g.roundRect(x,y,iw,ih+barH,radius);g.fill();g.shadowBlur=0;
  g.save();g.beginPath();g.roundRect(x,y,iw,ih+barH,radius);g.clip();
  if(barH){g.fillStyle=frame==='win'?'#f3f4f6':'#e5e7eb';g.fillRect(x,y,iw,barH);
    ['#ef4444','#f59e0b','#22c55e'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();
      g.arc(x+(frame==='win'?iw-30-i*28:30+i*28),y+barH/2,9,0,7);g.fill();});
    if(frame==='browser'){g.fillStyle='#fff';g.beginPath();g.roundRect(x+110,y+12,iw-220,32,16);g.fill();
      g.fillStyle='#6b7280';g.font='16px system-ui';g.textAlign='center';g.fillText('anjamino.pages.dev',x+iw/2,y+34);}}
  g.drawImage(img,x,y+barH,iw,ih);g.restore();
  anno.forEach(a=>{if(a.kind==='text'){g.fillStyle='#d4291b';g.font='800 40px system-ui';g.textAlign='center';g.fillText(a.text,W/2,y+barH+54);}
    if(a.kind==='blur'){const bx=x+iw*.3,by=y+barH+ih*.35,bw=iw*.4,bh=ih*.25;
      g.save();g.filter='blur(14px)';g.drawImage(img,img.naturalWidth*.3,img.naturalHeight*.35,img.naturalWidth*.4,img.naturalHeight*.25,bx,by,bw,bh);g.restore();}});
  g.restore();ui.status(`${W}×${H} · ${frame} · PNG`);}
 const setImg=im=>{img=im;$(body,'[data-area]').innerHTML='';syncEmpty();draw();};
 bindDrop(body,fs=>{const im=new Image();im.onload=()=>setImg(im);
   im.src=URL.createObjectURL(fs[0]);});
 document.addEventListener('paste',function h(e){if(!body.isConnected)return;
   const f=[...(e.clipboardData||{}).files||[]][0];
   if(f&&f.type.startsWith('image/')){const im=new Image();im.onload=()=>setImg(im);im.src=URL.createObjectURL(f);}});
 const segs=$$(body,'.jk-seg');
 segs[0]&&$$(segs[0],'[data-seg]').forEach(b=>b.onclick=()=>{$$(segs[0],'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));frame=b.dataset.seg;draw();});
 segs[1]&&$$(segs[1],'[data-seg]').forEach(b=>b.onclick=()=>{$$(segs[1],'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));canvasRatio=b.dataset.seg;draw();});
 bindSliders(body,(label,v)=>{if(label.includes('فاصله')||label==='Padding')pad=v;
   else if(label.includes('گردی')||label.includes('radius'))radius=v;
   else if(label.includes('سایه')||label==='Shadow')shadow=v;else tilt=v;draw();});
 $$(body,'[data-bg]').forEach(b=>b.onclick=()=>{bg=b.dataset.bg;draw();});
 $(body,'[data-bgcolor]').oninput=e=>{bg=e.target.value;draw();};
 $(body,'[data-addtext]').onclick=()=>{const tx=prompt(fa('متن نشانه','Annotation text'));if(tx){anno.push({kind:'text',text:tx});draw();}};
 $(body,'[data-blur]').onclick=()=>{anno.push({kind:'blur'});draw();};
 syncEmpty();draw();
 ui.onExport(()=>cv.toBlob(b=>dl(b,'anjamino-screenshot.png')));ui.onSave(()=>cv.toBlob(b=>dl(b,'anjamino-screenshot.png')));
}

/* ================= PDF Editor / Studio ================= */
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();
 const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
async function pdfEditor(body,tool){
 const isStudio=tool.id==='pdf-studio';
 let bytes=null,name='document.pdf',pages=[],sel=0,annos={},mode='select',wm='',pageCount=0;
 const ui=shell(body,tool,'PDF',isStudio
   ?fa('صفحه‌ها رو در شبکه بچین، بعد صفحه‌ای رو باز کن و متن، هایلایت، شکل، عکس یا امضا اضافه کن.','Arrange pages in the grid, then open a page to add text, highlights, shapes, an image or your signature.')
   :fa('ویرایش متن موجود جایگزینی دیداریه: کلمه‌های قدیمی پوشونده و متن تازه روش کشیده می‌شه. صفحه‌های سانسورشده تخت می‌شن.','Editing existing text is a visual replacement: old words are covered and new text drawn on top. Redacted pages are flattened.'),
  railBtns([['select','➤',fa('انتخاب','Select')],['text','T',fa('متن','Text')],['highlight','🟨',fa('هایلایت','Highlight')],
   ['shape','▭',fa('شکل','Shape')],['sign','✍',fa('امضا','Sign')],['redact','⬛',fa('سانسور','Redact')],
   ['pages','▦',fa('صفحه‌ها','Pages')],['watermark','Aa',fa('واترمارک','Watermark')]],'select'),
  `<div class="jk-grid2">
    <button class="jk-btn" data-op="rotate">⟳ ${fa('چرخش','Rotate')}</button>
    <button class="jk-btn" data-op="dup">⧉ ${fa('تکثیر','Duplicate')}</button>
    <button class="jk-btn" data-op="del">🗑 ${fa('حذف','Delete')}</button>
    <button class="jk-btn" data-op="blank">＋ ${fa('صفحه خالی','Blank page')}</button>
    <button class="jk-btn" data-op="left" title="${fa('جابه‌جایی صفحه به قبل','Move page earlier')}"><bdi dir="ltr">←</bdi> ${fa('قبل','Earlier')}</button><button class="jk-btn" data-op="right" title="${fa('جابه‌جایی صفحه به بعد','Move page later')}">${fa('بعد','Later')} <bdi dir="ltr">→</bdi></button></div>
   <button class="jk-btn block" data-op="extract">${fa('استخراج صفحه انتخابی','Extract selected page')}</button>
   <label class="jk-field"><span>${fa('متن واترمارک','Watermark text')}</span><input class="jk-input" data-wm></label>
   ${slider(fa('اندازه واترمارک','Watermark size'),12,96,42,'')}
   ${slider(fa('زاویه واترمارک','Watermark angle'),-90,90,-30,'°')}
   ${slider(fa('شفافیت واترمارک','Watermark opacity'),5,100,25,'%')}
   <p class="jk-hint" data-hint>${fa('اول یه PDF انتخاب کن؛ دکمه‌های صفحه بعدش فعال می‌شن.','Pick a PDF first; page actions enable after that.')}</p>`,
  `<div data-area>${dropHtml('application/pdf,.pdf',fa('PDF رو اینجا بنداز یا انتخاب کن','Drop a PDF here, or choose it'))}</div>
   <div class="jk-pdfgrid" data-grid hidden style="display:none"></div>
   <div class="jk-pdfpage" data-page hidden style="display:none"></div>`);
 let wmSize=42,wmAngle=-30,wmOpacity=25;
 const dropIco=$(body,'.jk-drop-ico');if(dropIco)dropIco.textContent='📄';
 function refreshOps(){const has=!!bytes;
   $$(body,'[data-op]').forEach(b=>{const op=b.dataset.op;
     b.disabled=!has||(op==='del'&&pageCount<=1)||(op==='left'&&sel<=0)
       ||(op==='right'&&sel>=pageCount-1);
     b.style.opacity=b.disabled?'.45':'';b.style.cursor=b.disabled?'not-allowed':'';
     if(!has)b.title=fa('اول PDF رو انتخاب کن','Pick a PDF first');
     else if(b.title===fa('اول PDF رو انتخاب کن','Pick a PDF first'))b.title='';});
   $$(body,'[data-rail]').forEach(b=>{b.disabled=!has;
     b.style.opacity=has?'':'.45';b.style.cursor=has?'':'not-allowed';});
   ['export','save'].forEach(a=>{const b=$(body,`[data-act=${a}]`);
     if(b){b.disabled=!has;b.style.opacity=has?'':'.45';
       b.title=has?'':fa('اول PDF رو انتخاب کن','Pick a PDF first');}});
   const hint=$(body,'[data-hint]');
   if(hint)hint.textContent=has
     ?fa('ابزار رو انتخاب کن و روی صفحه کلیک کن.','Pick a tool and click on the page.')
     :fa('اول یه PDF انتخاب کن؛ دکمه‌های صفحه بعدش فعال می‌شن.','Pick a PDF first; page actions enable after that.');}
 async function libs(){await loadScript('vendor/pdf-lib.min.js');
   if(!window.pdfjsLib){const m=await import('./vendor/pdf.min.mjs');window.pdfjsLib=m;
     m.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.mjs';}}
 async function render(){const grid=$(body,'[data-grid]'),pageEl=$(body,'[data-page]');
  if(!bytes){grid.innerHTML='';pageEl.innerHTML='';
    grid.hidden=pageEl.hidden=true;grid.style.display=pageEl.style.display='none';
    refreshOps();return;}
  grid.hidden=pageEl.hidden=false;grid.style.display=pageEl.style.display='';
  await libs();const doc=await pdfjsLib.getDocument({data:bytes.slice()}).promise;
  grid.innerHTML='';pages=[];pageCount=doc.numPages;
  for(let i=0;i<doc.numPages;i++){const pg=await doc.getPage(i+1);
    const vp=pg.getViewport({scale:.32});const cv=document.createElement('canvas');
    cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    const cell=document.createElement('button');cell.className='jk-thumb'+(i===sel?' on':'');
    cell.append(cv);const cap=document.createElement('small');cap.textContent=String(i+1);cell.append(cap);
    cell.onclick=()=>{sel=i;render();};grid.append(cell);pages.push(pg);}
  const pg=pages[sel];if(!pg)return;
  const vp=pg.getViewport({scale:1.35});const cv=document.createElement('canvas');
  cv.width=vp.width;cv.height=vp.height;cv.className='jk-pdfcanvas';
  await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
  const g=cv.getContext('2d');
  (annos[sel]||[]).forEach(a=>{const x=a.x*cv.width,y=a.y*cv.height;
    if(a.kind==='text'||a.kind==='sign'){g.fillStyle='#17323a';g.font=(a.kind==='sign'?'italic 700 ':'700 ')+'26px system-ui';g.fillText(a.text,x,y);}
    if(a.kind==='highlight'){g.fillStyle='rgba(246,220,132,.65)';g.fillRect(x-4,y-22,220,30);}
    if(a.kind==='shape'){g.strokeStyle='#d4291b';g.lineWidth=3;g.strokeRect(x,y,180,90);}
    if(a.kind==='redact'){g.fillStyle='#111';g.fillRect(x,y,220,36);}});
  if(wm){g.save();g.translate(cv.width/2,cv.height/2);g.rotate(wmAngle*Math.PI/180);
    g.globalAlpha=wmOpacity/100;g.fillStyle='#808080';
    g.font='700 '+Math.round(wmSize*cv.width/595)+'px Vazirmatn,Tahoma,sans-serif';
    g.textAlign='center';g.fillText(wm,0,0);g.restore();}
  pageEl.innerHTML='';pageEl.append(cv);
  cv.onclick=e=>{if(mode==='select'||mode==='pages'||mode==='watermark')return;
    const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    let text='';
    if(mode==='text'||mode==='sign'){text=prompt(mode==='sign'?fa('امضا رو بنویس','Type your signature'):fa('متن','Text'));if(!text)return;}
    (annos[sel]=annos[sel]||[]).push({kind:mode,x,y,text});render();};
  refreshOps();
  ui.status(`${name} · ${doc.numPages} ${fa('صفحه','pages')} · ${fa('صفحه','page')} ${sel+1}`);}
 bindDrop(body,async fs=>{bytes=new Uint8Array(await fs[0].arrayBuffer());name=fs[0].name;
   sel=0;annos={};$(body,'[data-area]').innerHTML='';render();},true);
 $$(body,'[data-rail]').forEach(b=>b.onclick=()=>{$$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));mode=b.dataset.rail;});
 bindSliders(body,(label,v)=>{if(label.includes('اندازه')||label.includes('size'))wmSize=v;
   else if(label.includes('زاویه')||label.includes('angle'))wmAngle=v;else wmOpacity=v;});
 $(body,'[data-wm]').oninput=e=>{wm=e.target.value;if(bytes)render();};
 async function mutate(fn){if(!bytes){ui.status('✕ '+fa('اول PDF رو انتخاب کن','Pick a PDF first'));return;}await libs();
   const {PDFDocument,degrees,rgb,StandardFonts}=PDFLib;
   const doc=await PDFDocument.load(bytes.slice());await fn(doc,{degrees,rgb,StandardFonts});
   bytes=await doc.save();render();}
 $$(body,'[data-op]').forEach(b=>b.onclick=()=>mutate(async(doc,H)=>{
   const op=b.dataset.op;
   if(op==='rotate'){const p=doc.getPage(sel);p.setRotation(H.degrees((p.getRotation().angle+90)%360));}
   if(op==='dup'){const[c]=await doc.copyPages(doc,[sel]);doc.insertPage(sel+1,c);}
   if(op==='del'&&doc.getPageCount()>1){doc.removePage(sel);sel=Math.max(0,sel-1);}
   if(op==='blank')doc.insertPage(sel+1);
   if(op==='left'&&sel>0){const[c]=await doc.copyPages(doc,[sel]);doc.removePage(sel);doc.insertPage(sel-1,c);sel--;}
   if(op==='right'&&sel<doc.getPageCount()-1){const[c]=await doc.copyPages(doc,[sel]);doc.removePage(sel);doc.insertPage(sel+1,c);sel++;}
   if(op==='extract'){const out=await PDFLib.PDFDocument.create();
     const[c]=await out.copyPages(doc,[sel]);out.addPage(c);
     dl(new Blob([await out.save()],{type:'application/pdf'}),name.replace(/\.pdf$/i,'')+'-page'+(sel+1)+'.pdf');
     throw new Error('extracted');}}).catch(e=>{if(e.message!=='extracted')ui.status('✕ '+e.message);}));
 async function exportPdf(){if(!bytes){ui.status('✕ '+fa('اول PDF رو انتخاب کن','Pick a PDF first'));return;}
  try{await loadScript('vendor/pdf-lib.min.js');}catch(e){ui.status('✕ '+fa('کتابخانه PDF لود نشد؛ دوباره بزن.','PDF library failed to load; tap again.'));return;}
  try{
   const {PDFDocument,rgb,degrees}=PDFLib;
   const doc=await PDFDocument.load(bytes.slice());
   /* Persian text cannot go through pdf-lib standard fonts (ASCII only,
      it printed ????). Render text/watermark/sign to a canvas image and
      embed that — same approach as pdf-studio stamps. */
   const textPng=async(text,px,color,italic)=>{const c=document.createElement('canvas');
     const font=(italic?'italic ':'')+'700 '+px*3+'px Vazirmatn,Tahoma,sans-serif';
     let g=c.getContext('2d');g.font=font;
     c.width=Math.max(2,Math.ceil(g.measureText(text).width)+12);c.height=Math.ceil(px*4.5);
     g=c.getContext('2d');g.font=font;g.fillStyle=color;g.textBaseline='middle';
     g.fillText(text,6,c.height/2);
     const blob=await new Promise(r=>c.toBlob(r,'image/png'));
     return{img:await doc.embedPng(await blob.arrayBuffer()),w:c.width/3,h:c.height/3};};
   const wmImg=wm?await textPng(wm,wmSize,'#808080'):null;
   for(let i=0;i<doc.getPageCount();i++){const pg=doc.getPage(i);
     const w=pg.getWidth(),h=pg.getHeight();
     for(const a of annos[i]||[]){const x=a.x*w,y=h-a.y*h;
       if(a.kind==='text'||a.kind==='sign'){const t=await textPng(a.text,18,'#17323a',a.kind==='sign');
         pg.drawImage(t.img,{x,y:y-t.h/2,width:t.w,height:t.h});}
       if(a.kind==='highlight')pg.drawRectangle({x:x-3,y:y-6,width:200,height:24,color:rgb(.96,.86,.52),opacity:.55});
       if(a.kind==='shape')pg.drawRectangle({x,y:y-80,width:170,height:80,borderColor:rgb(.83,.16,.11),borderWidth:2});
       if(a.kind==='redact')pg.drawRectangle({x,y:y-30,width:210,height:34,color:rgb(0,0,0)});}
     if(wmImg)for(let gy=h*.15;gy<h;gy+=h*.3)for(let gx=w*.25;gx<w;gx+=w*.5)
       pg.drawImage(wmImg.img,{x:gx-wmImg.w/2,y:gy-wmImg.h/2,width:wmImg.w,height:wmImg.h,
         opacity:wmOpacity/100,rotate:degrees(wmAngle)});}
   dl(new Blob([await doc.save()],{type:'application/pdf'}),name.replace(/\.pdf$/i,'')+'-anjamino.pdf');
   ui.status(t().done+' ✓');}catch(e){ui.status('✕ '+fa('خروجی PDF نشد: ','PDF export failed: ')+((e&&e.message)||e));}}
 ui.onExport(exportPdf);ui.onSave(exportPdf);refreshOps();
}

const RENDER={'csv-studio':csvStudio,'json-studio':jsonStudio,'markdown-editor':markdownEditor,
 'regex-tester':regexTester,'gradient-generator':gradientGen,'qr-generator':qrGen,
 'audio-trimmer':audioTrimmer,'invoice-generator':invoiceGen,'screenshot-studio':screenshotStudio,
 'pdf-editor':pdfEditor,'pdf-studio':pdfEditor};
window.CopyStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang||'fa';CTX=ctx||null;
  const fn=RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){body.innerHTML=`<p class="jk-err">✕ ${fa('این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.','This tool could not open in this browser; refresh, or run it in the bot.')}</p>`;}
  return true;}};
})();

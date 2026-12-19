'use strict';
/* Anjamino PDF Studio — Wave B. Client-side: pdf-lib (MIT) + pdf.js (Apache-2.0), vendored in vendor/. */
(function(){
const S={fa:{drop:'PDF رو اینجا بنداز یا انتخاب کن',choose:'انتخاب PDF',multi:'چند PDF انتخاب کن؛ همه با هم انجام می‌شن.',download:'دانلود نتیجه',pages:'صفحه',page:'صفحه',size:'حجم',working:'دارم انجامش می‌دم…',done:'انجام شد ✅',err:'نشد رفیق: ',pick:'اول PDF رو انتخاب کن.',range:'محدوده صفحه‌ها (مثلاً ۱-۳،۵)',text:'متن',apply:'اعمال',quality:'کیفیت',scale:'مقیاس',format:'فرمت',rotate:'چرخش',del:'حذف',dup:'تکثیر',up:'بالا',down:'پایین',reverse:'برعکس کن',odd:'فقط فرد',even:'فقط زوج',all:'همه',selected:'انتخاب‌شده‌ها',export:'خروجی بگیر',prev:'قبلی',next:'بعدی',worker:'این کار روی گوشی نمی‌شه؛ فایل رو به ربات بفرست تا ورکر انجامش بده. رمزها رو هم فقط همون‌جا وارد کن، نه اینجا.',office:'تبدیل فایل آفیس به PDF در ربات انجام می‌شه؛ فایل رو به ربات بفرست.',approx:'تقریبی: ناحیه‌ها با پوشش ثابت و تخت‌سازی حذف می‌شن.',drawHint:'روی پیش‌نمایش بکش؛ بعد خروجی بگیر.',signHint:'امضات رو بکش، بعد روی صفحه بزن تا همون‌جا بشینه.',clear:'پاک کن',copy:'کپی',words:'کلمه',chars:'نویسه',before:'قبل',after:'بعد',cols:'ستون',rows:'ردیف',margin:'حاشیه (pt)',cropAmt:'برش از هر طرف (pt)',target:'اندازه مقصد',header:'سربرگ',footer:'پابرگ',prefix:'پیشوند',startAt:'شروع از',position:'موقعیت',bottom:'پایین',top:'بالا',opacity:'شفافیت',fontSize:'اندازه متن',color:'رنگ',second:'PDF دوم رو انتخاب کن',similar:'شباهت متن',onlyA:'فقط در اولی',onlyB:'فقط در دومی',title:'عنوان',author:'نویسنده',creator:'سازنده',producer:'تولیدکننده',created:'ساخته‌شده',modified:'ویرایش‌شده',version:'نسخه PDF',dims:'ابعاد صفحه‌ها',fonts:'فونت‌ها',attach:'پیوست‌ها',colors:'فضای رنگ',none:'نداره',stripMeta:'حذف متادیتا و دانلود',images:'عکس‌ها',textPages:'متن هر صفحه',mdHint:'مارک‌داون ساده: # تیتر، **بولد**، - لیست',interleave:'یکی‌درمیان: صفحه‌های فایل اول و دوم (پشت‌ورو)'},
en:{drop:'Drop a PDF here or choose one',choose:'Choose PDF',multi:'Pick multiple PDFs; all processed together.',download:'Download result',pages:'pages',page:'Page',size:'Size',working:'Working…',done:'Done ✅',err:'Failed: ',pick:'Pick a PDF first.',range:'Page range (e.g. 1-3,5)',text:'Text',apply:'Apply',quality:'Quality',scale:'Scale',format:'Format',rotate:'Rotate',del:'Delete',dup:'Duplicate',up:'Up',down:'Down',reverse:'Reverse',odd:'Odd only',even:'Even only',all:'All',selected:'Selected',export:'Export',prev:'Prev',next:'Next',worker:'This cannot run on-phone; send the file to the bot and the worker will do it. Enter passwords only there, never here.',office:'Office-to-PDF runs in the bot; send the file there.',approx:'Approximate: areas are covered and flattened permanently.',drawHint:'Draw on the preview, then export.',signHint:'Draw your signature, then tap the page to place it.',clear:'Clear',copy:'Copy',words:'words',chars:'chars',before:'Before',after:'After',cols:'Columns',rows:'Rows',margin:'Margin (pt)',cropAmt:'Crop each side (pt)',target:'Target size',header:'Header',footer:'Footer',prefix:'Prefix',startAt:'Start at',position:'Position',bottom:'Bottom',top:'Top',opacity:'Opacity',fontSize:'Text size',color:'Color',second:'Choose the second PDF',similar:'Text similarity',onlyA:'Only in first',onlyB:'Only in second',title:'Title',author:'Author',creator:'Creator',producer:'Producer',created:'Created',modified:'Modified',version:'PDF version',dims:'Page sizes',fonts:'Fonts',attach:'Attachments',colors:'Color spaces',none:'none',stripMeta:'Strip metadata & download',images:'Images',textPages:'Text per page',mdHint:'Simple markdown: # heading, **bold**, - list',interleave:'Interleave first/second file pages (front/back scans)'}};
let L='fa';const t=()=>S[L];
const el=h=>{const d=document.createElement('div');d.innerHTML=h;return d;};
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const faN=n=>L==='fa'?String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):String(n);
function download(blob,name){if(!blob)throw new Error(t().err+'encode');
 const a=document.createElement('a');const url=URL.createObjectURL(blob);
 a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);}
const CRC=(()=>{const tb=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tb[n]=c>>>0;}return b=>{let c=0xFFFFFFFF;for(const x of b)c=tb[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};})();
function zipStore(files){const enc=new TextEncoder();let off=0;const parts=[],central=[];
 for(const f of files){const name=enc.encode(f.name),crc=CRC(f.data);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,name.length,true);
  parts.push(new Uint8Array(h.buffer),name,f.data);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint32(16,crc,true);ch.setUint32(20,f.data.length,true);ch.setUint32(24,f.data.length,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),name);off+=30+name.length+f.data.length;}
 const cSize=central.reduce((a,b)=>a+b.length,0);
 const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cSize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/zip'});}
/* lazy libs */
let libP=null,jsP=null;
function pdfLib(){if(window.PDFLib)return Promise.resolve(window.PDFLib);
 if(!libP)libP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/pdf-lib.min.js';s.onload=()=>res(window.PDFLib);s.onerror=()=>rej(new Error('pdf-lib load'));document.head.appendChild(s);});
 return libP;}
function pdfJs(){if(!jsP)jsP=import('./vendor/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.mjs';return m;});return jsP;}
async function openJs(bytes){const m=await pdfJs();return m.getDocument({data:bytes.slice()}).promise;}
async function renderPage(doc,i,scale){const p=await doc.getPage(i+1);const vp=p.getViewport({scale:scale||1});
 const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
 await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return c;}
const canvasBlob=(c,type,q)=>new Promise((res,rej)=>{try{c.toBlob(b=>{
 if(!b)rej(new Error(t().err+'encode'));
 else if(type&&b.type&&b.type!==type)rej(new Error(t().err+type));
 else res(b);},type,q);}catch(e){rej(e);}});
async function savePdf(doc,name,status,origSize){const bytes=await doc.save();
 download(new Blob([bytes],{type:'application/pdf'}),name);
 if(status){const m=t().done+' · '+fmt(bytes.length)+(origSize?' · '+t().before+' '+fmt(origSize):'');if(status.set)status.set(m);else status.textContent=m;}}
function dropzone(body,opts,onFiles){const{multiple,accept,icon,label}=opts;
 const z=el(`<div class="drop"><div class="drop-icon">${icon||'📄'}</div><p>${label||(multiple?t().multi:t().drop)}</p><button class="primary" type="button">${t().choose}</button><input type="file" accept="${accept||'application/pdf,.pdf'}" ${multiple?'multiple':''} hidden><p class="meta dz-status" hidden></p></div>`);
 body.appendChild(z);const input=z.querySelector('input'),status=z.querySelector('.dz-status');
 const open=e=>{if(e){e.stopPropagation();e.preventDefault();}input.click();};
 z.querySelector('button').onclick=open;
 z.onclick=e=>{if(e.target===input||e.target.closest('button'))return;open(e);};
 const run=files=>{if(!files||!files.length)return;status.hidden=true;
  Promise.resolve().then(()=>onFiles(files))
   .catch(err=>{status.hidden=false;status.textContent='⚠️ '+t().err+((err&&err.message)||err);});};
 input.onchange=()=>{const files=[...input.files];input.value='';run(files);};
 ['dragover','dragleave','drop'].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();z.classList.toggle('over',ev==='dragover');if(ev==='drop')run([...e.dataTransfer.files]);}));
 return z;}
function statusEl(body){const s=el('<div class="out" hidden></div>');body.appendChild(s);
 return{set(m){s.hidden=false;s.textContent=m;},err(e){s.hidden=false;s.textContent=t().err+(e&&e.message||e);}};}
function parseRange(str,n){const out=new Set();const norm=String(str).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
 for(const part of norm.split(/[,،\s]+/).filter(Boolean)){const m=part.match(/^(\d+)-(\d+)$/);
  if(m){for(let i=+m[1];i<=+m[2];i++)if(i>=1&&i<=n)out.add(i-1);}
  else if(/^\d+$/.test(part)&&+part>=1&&+part<=n)out.add(+part-1);}
 return[...out].sort((a,b)=>a-b);}
function textImage(text,px,color,weight){const c=document.createElement('canvas');const x=c.getContext('2d');
 const font=`${weight||700} ${px}px "Noto Sans Arabic",Tahoma,sans-serif`;x.font=font;
 c.width=Math.max(2,Math.ceil(x.measureText(text).width)+8);c.height=Math.ceil(px*1.5);
 const x2=c.getContext('2d');x2.font=font;x2.fillStyle=color||'#2a2723';x2.textBaseline='middle';
 x2.fillText(text,4,c.height/2);return c;}
async function stampText(doc,page,text,x,y,px,color,opacity,rotDeg){
 const c=textImage(text,px*3,color);const png=await doc.embedPng(await(await canvasBlob(c,'image/png')).arrayBuffer());
 const w=c.width/3,h=c.height/3;
 page.drawImage(png,{x:x-w/2,y:y-h/2,width:w,height:h,opacity:opacity==null?1:opacity,
  rotate:rotDeg?window.PDFLib.degrees(rotDeg):undefined});}
/* ---------- Organizer: thumbnails, drag reorder, ops ---------- */
async function organizer(body,tool){
 body.innerHTML='';const st=statusEl(body);let bytes=null,fileName='anjamino',pages=[],allPages=[];
 const bar=el(`<div class="panel2">
  <div class="row wrap">
   <button class="chipbtn" data-op="reverse" disabled>${t().reverse}</button>
   <button class="chipbtn" data-op="odd" disabled>${t().odd}</button>
   <button class="chipbtn" data-op="even" disabled>${t().even}</button>
   <button class="chipbtn" data-op="rotall" disabled>⟳ ${t().rotate}</button>
  </div>
  <div class="row"><label>${t().range}<input type="text" class="range" placeholder="1-3,5" disabled></label>
  <button class="secondary extract" type="button" disabled>${t().selected}</button></div>
  <div class="pagegrid" hidden style="display:none"></div>
  <button class="primary export" type="button" disabled hidden style="display:none">⬇ ${t().export} (${t().pages})</button></div>`);
 const grid=bar.querySelector('.pagegrid');
 function draw(){grid.innerHTML='';
  const none=!pages.length;
  bar.querySelectorAll('[data-op],.extract,.export,.range').forEach(b=>{
    b.disabled=none;b.style.opacity=none?'.45':'';b.style.cursor=none?'not-allowed':'';});
  const exp=bar.querySelector('.export');
  exp.hidden=none;exp.style.display=none?'none':'';
  grid.hidden=none;grid.style.display=none?'none':'';
  exp.textContent='⬇ '+t().export+' ('+faN(pages.length)+' '+t().pages+')';
  pages.forEach((p,i)=>{const card=el(`<div class="pagecard${p.sel?' sel':''}" draggable="true">
    <img alt=""><span class="pnum">${faN(p.src+1)}</span>
    <div class="pbtns"><button data-a="rot" title="${t().rotate}" aria-label="${t().rotate}">⟳</button>
    <button data-a="dup" title="${t().dup}" aria-label="${t().dup}">⧉</button>
    <button data-a="up" title="${t().up}" aria-label="${t().up}" ${i===0?'disabled style="opacity:.4;cursor:not-allowed"':''}>↑</button>
    <button data-a="down" title="${t().down}" aria-label="${t().down}" ${i===pages.length-1?'disabled style="opacity:.4;cursor:not-allowed"':''}>↓</button>
    <button data-a="del" title="${t().del}" aria-label="${t().del}" ${pages.length<=1?'disabled style="opacity:.4;cursor:not-allowed"':''}>🗑</button></div></div>`);
   if(p.rot)card.querySelector('.pnum').innerHTML=faN(p.src+1)+' · <bdi dir="ltr">'+p.rot+'°</bdi>';
   card.querySelector('img').src=p.thumb;
   card.querySelector('img').style.transform=`rotate(${p.rot}deg)`;
   card.onclick=e=>{if(e.target.tagName!=='BUTTON'){p.sel=!p.sel;draw();}};
   card.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();
     const a=b.dataset.a;
     if(a==='rot')p.rot=(p.rot+90)%360;
     if(a==='dup')pages.splice(i+1,0,{...p});
     if(a==='del')pages.splice(i,1);
     if(a==='up'&&i>0)[pages[i-1],pages[i]]=[pages[i],pages[i-1]];
     if(a==='down'&&i<pages.length-1)[pages[i+1],pages[i]]=[pages[i],pages[i+1]];
     draw();});
   card.ondragstart=e=>e.dataTransfer.setData('text/plain',i);
   card.ondragover=e=>e.preventDefault();
   card.ondrop=e=>{e.preventDefault();const from=+e.dataTransfer.getData('text/plain');
     const[mv]=pages.splice(from,1);pages.splice(i,0,mv);draw();};
   grid.appendChild(card);});}
 async function exportPages(list){if(!list.length){st.set(t().pick);return;}
  st.set(t().working);try{const{PDFDocument,degrees}=await pdfLib();
   const src=await PDFDocument.load(bytes);const out=await PDFDocument.create();
   const copied=await out.copyPages(src,list.map(p=>p.src));
   copied.forEach((pg,i)=>{if(list[i].rot)pg.setRotation(degrees((pg.getRotation().angle+list[i].rot)%360));out.addPage(pg);});
   await savePdf(out,fileName+'-anjamino.pdf',st,bytes.length);}catch(e){st.err(e);}}
 bar.querySelector('.export').onclick=()=>exportPages(pages);
 bar.querySelector('.extract').onclick=()=>{
   const sel=pages.filter(p=>p.sel);
   if(sel.length)return exportPages(sel);
   const idx=parseRange(bar.querySelector('.range').value,pages.length);
   exportPages(idx.map(i=>pages[i]));};
 bar.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{
   const op=b.dataset.op;
   if(op==='reverse')pages.reverse();
   if(op==='odd')pages=allPages.filter(p=>p.src%2===0);
   if(op==='even')pages=allPages.filter(p=>p.src%2===1);
   if(op==='rotall')pages.forEach(p=>p.rot=(p.rot+90)%360);
   draw();});
 dropzone(body,{},async files=>{try{st.set(t().working);
   bytes=new Uint8Array(await files[0].arrayBuffer());fileName=files[0].name.replace(/\.pdf$/i,'');
   const doc=await openJs(bytes);pages=[];
   for(let i=0;i<doc.numPages;i++){const c=await renderPage(doc,i,.32);
     pages.push({src:i,rot:0,sel:false,thumb:c.toDataURL('image/jpeg',.7)});}
   allPages=pages.slice();
   if(tool.id==='pdf-reverse')pages.reverse();
   if(tool.id==='pdf-extract-odd-even')pages=allPages.filter(p=>p.src%2===0);
   draw();st.set(faN(doc.numPages)+' '+t().pages+' · '+fmt(bytes.length));
  }catch(e){st.err(e);}});
 draw();body.appendChild(bar);
}
/* ---------- Merge / interleave ---------- */
function mergeTool(body,interleave){body.innerHTML='';const st=statusEl(body);
 if(interleave)body.appendChild(el(`<p class="meta">${t().interleave}</p>`));
 dropzone(body,{multiple:true},async files=>{try{st.set(t().working);
   const{PDFDocument}=await pdfLib();const out=await PDFDocument.create();
   const docs=[];for(const f of files)docs.push(await PDFDocument.load(await f.arrayBuffer()));
   if(interleave&&docs.length>=2){const max=Math.max(...docs.map(d=>d.getPageCount()));
     for(let i=0;i<max;i++)for(const d of docs)
       if(i<d.getPageCount()){const[pg]=await out.copyPages(d,[i]);out.addPage(pg);}}
   else for(const d of docs)(await out.copyPages(d,d.getPageIndices())).forEach(p=>out.addPage(p));
   await savePdf(out,'anjamino-merged.pdf',st);
  }catch(e){st.err(e);}});}
/* ---------- Viewer / presentation / screenshot ---------- */
function viewer(body,tool){body.innerHTML='';const st=statusEl(body);let doc=null,cur=0;
 const stage=el(`<div class="panel2"><div class="stage" hidden style="display:none"><canvas class="pv"></canvas></div>
  <div class="row wrap"><button class="chipbtn prev" type="button" disabled style="opacity:.45;cursor:not-allowed">‹ ${t().prev}</button>
  <span class="meta info"></span><button class="chipbtn next" type="button" disabled style="opacity:.45;cursor:not-allowed">${t().next} ›</button>
  <button class="secondary shot" type="button" disabled style="opacity:.45;cursor:not-allowed">⬇ PNG</button></div></div>`);
 async function show(){if(!doc)return;const c=await renderPage(doc,cur,tool.id==='pdf-screenshot'?2:1.4);
   const stg=stage.querySelector('.stage');stg.hidden=false;stg.style.display='';
   const shot=stage.querySelector('.shot');shot.disabled=false;shot.style.opacity='';shot.style.cursor='';
   const pv=stage.querySelector('.pv');pv.width=c.width;pv.height=c.height;
   pv.getContext('2d').drawImage(c,0,0);
   stage.querySelector('.info').textContent=`${t().page} ${faN(cur+1)} / ${faN(doc.numPages)}`;
   [['.prev',cur<=0],['.next',cur>=doc.numPages-1]].forEach(([q,off])=>{
     const b=stage.querySelector(q);b.disabled=off;
     b.style.opacity=off?'.45':'';b.style.cursor=off?'not-allowed':'';});}
 stage.querySelector('.prev').onclick=()=>{if(doc&&cur>0){cur--;show();}};
 stage.querySelector('.next').onclick=()=>{if(doc&&cur<doc.numPages-1){cur++;show();}};
 stage.querySelector('.shot').onclick=async()=>{if(!doc)return;try{
   download(await canvasBlob(stage.querySelector('.pv'),'image/png'),`anjamino-page-${cur+1}.png`);
  }catch(e){st.err(e);}};
 dropzone(body,{},async files=>{try{st.set(t().working);
   doc=await openJs(new Uint8Array(await files[0].arrayBuffer()));cur=0;
   await show();st.set(faN(doc.numPages)+' '+t().pages);
  }catch(e){st.err(e);}});
 body.appendChild(stage);}
/* ---------- Compress / flatten (re-render) ---------- */
function compressTool(body,flatten){body.innerHTML='';const st=statusEl(body);
 const ctl=el(`<div class="panel2"><label class="ctl"><span>${t().quality} <b>${faN(65)}</b></span>
  <input type="range" class="q" min="20" max="95" value="65" style="--fill:60%;--fill-frac:.6"></label>
  <label class="ctl"><span>${t().scale} <b>${faN('1.4').replace('.',L==='fa'?'٫':'.')}</b></span>
  <input type="range" class="sc" min="0.7" max="2.4" step="0.1" value="1.4" style="--fill:41.18%;--fill-frac:.4118"></label></div>`);
 body.appendChild(ctl);
 const syncRange=i=>{const frac=(+i.value-+i.min)/((+i.max-+i.min)||1);
  i.style.setProperty('--fill',(frac*100)+'%');i.style.setProperty('--fill-frac',String(frac));
  i.closest('.ctl').querySelector('b').textContent=faN(i.value).replace('.',L==='fa'?'٫':'.');};
 ctl.querySelectorAll('input').forEach(i=>{syncRange(i);i.oninput=()=>syncRange(i);});
 dropzone(body,{},async files=>{try{st.set(t().working);
   const bytes=new Uint8Array(await files[0].arrayBuffer());
   const doc=await openJs(bytes);const{PDFDocument}=await pdfLib();const out=await PDFDocument.create();
   const q=+ctl.querySelector('.q').value/100,sc=+ctl.querySelector('.sc').value;
   for(let i=0;i<doc.numPages;i++){const page=await doc.getPage(i+1);
     const vp=page.getViewport({scale:1});const c=await renderPage(doc,i,sc);
     const jpg=await out.embedJpg(await(await canvasBlob(c,'image/jpeg',q)).arrayBuffer());
     const pg=out.addPage([vp.width,vp.height]);
     pg.drawImage(jpg,{x:0,y:0,width:vp.width,height:vp.height});}
   await savePdf(out,'anjamino-'+(flatten?'flat':'compressed')+'.pdf',st,bytes.length);
  }catch(e){st.err(e);}});}
/* ---------- PDF to images ---------- */
function toImages(body,tool){body.innerHTML='';const st=statusEl(body);
 const fixed={'pdf-to-jpg':'image/jpeg','pdf-to-png':'image/png','pdf-to-webp':'image/webp'}[tool.id];
 const ctl=el(`<div class="panel2"><div class="row">
  ${fixed?'':`<label>${t().format}<select class="fmt"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label>`}
  <label class="ctl"><span>${t().scale} <b>2</b></span><input type="range" class="sc" min="0.8" max="3.5" step="0.2" value="2"></label>
  </div><div class="compare thumbs"></div></div>`);
 body.appendChild(ctl);
 const scI=ctl.querySelector('.sc');scI.oninput=()=>scI.closest('.ctl').querySelector('b').textContent=scI.value;
 dropzone(body,{},async files=>{try{st.set(t().working);
   const doc=await openJs(new Uint8Array(await files[0].arrayBuffer()));
   const fmt=fixed||ctl.querySelector('.fmt').value,ext=fmt.split('/')[1].replace('jpeg','jpg');
   const out=[],thumbs=ctl.querySelector('.thumbs');
   thumbs.querySelectorAll('img').forEach(im=>{if(im._url)URL.revokeObjectURL(im._url);});
   thumbs.innerHTML='';
   for(let i=0;i<doc.numPages;i++){const c=await renderPage(doc,i,+scI.value);
     const blob=await canvasBlob(c,fmt,.92);
     out.push({name:`page-${i+1}.${ext}`,data:new Uint8Array(await blob.arrayBuffer())});
     if(i<6){const d=el(`<div><span>${faN(i+1)}</span><img alt=""></div>`);
       const im=d.querySelector('img');im._url=URL.createObjectURL(blob);im.src=im._url;thumbs.appendChild(d);}}
   download(out.length===1?new Blob([out[0].data],{type:fmt}):zipStore(out),
     out.length===1?out[0].name:'anjamino-pages.zip');
   st.set(t().done+' · '+faN(out.length)+' '+t().images);
  }catch(e){st.err(e);}});}
/* ---------- Images to PDF ---------- */
function imagesToPdf(body){body.innerHTML='';const st=statusEl(body);
 const ctl=el(`<div class="panel2"><label>${t().target}<select class="size">
  <option value="fit">${L==='fa'?'به اندازه عکس':'Fit image'}</option>
  <option value="a4">A4</option><option value="letter">Letter</option></select></label></div>`);
 body.appendChild(ctl);
 dropzone(body,{multiple:true,accept:'image/*',icon:'🖼️',label:t().multi},async files=>{try{
   st.set(t().working);const{PDFDocument}=await pdfLib();const out=await PDFDocument.create();
   for(const f of files){const img=new Image();img.src=URL.createObjectURL(f);
     try{await img.decode();}catch(e){URL.revokeObjectURL(img.src);
       throw new Error(/hei[cf]/i.test(f.type)||/\.(heic|heif)$/i.test(f.name)
        ?(L==='fa'?'HEIC توی مرورگر باز نمی‌شه؛ اول به JPG تبدیلش کن.':'HEIC cannot be decoded in this browser; convert to JPG first.')
        :(L==='fa'?'این عکس باز نشد: ':'Could not open image: ')+f.name);}const c=document.createElement('canvas');
     c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);
     const jpg=await out.embedJpg(await(await canvasBlob(c,'image/jpeg',.92)).arrayBuffer());
     const mode=ctl.querySelector('.size').value;
     const pw=mode==='a4'?595:mode==='letter'?612:c.width*.75;
     const ph=mode==='a4'?842:mode==='letter'?792:c.height*.75;
     const s=Math.min(pw/c.width,ph/c.height);
     const pg=out.addPage([pw,ph]);
     pg.drawImage(jpg,{x:(pw-c.width*s)/2,y:(ph-c.height*s)/2,width:c.width*s,height:c.height*s});
     URL.revokeObjectURL(img.src);}
   await savePdf(out,'anjamino-images.pdf',st);
  }catch(e){st.err(e);}});}
/* ---------- Extract text / word count / to HTML / compare ---------- */
async function docText(bytes){const doc=await openJs(bytes);const pages=[];
 for(let i=0;i<doc.numPages;i++){const p=await doc.getPage(i+1);
   const tc=await p.getTextContent();let line='',txt='';
   for(const it of tc.items){txt+=it.str+(it.hasEOL?'\n':' ');}
   pages.push(txt.trim());}
 return pages;}
function textTool(body,tool){body.innerHTML='';const st=statusEl(body);
 const out=el('<div class="out" hidden></div>');
 const btns=el(`<div class="row wrap" hidden style="display:none"><button class="secondary cp" type="button">${t().copy}</button>
  <button class="secondary dl" type="button">⬇ ${t().download}</button></div>`);
 body.append(btns,out);let result='',ext='txt';
 btns.querySelector('.cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(result);
 btns.querySelector('.dl').onclick=()=>download(new Blob([result],{type:'text/plain;charset=utf-8'}),'anjamino.'+ext);
 if(tool.id==='pdf-compare'){let first=null;
   dropzone(body,{},async f=>{first=new Uint8Array(await f[0].arrayBuffer());st.set(t().second);});
   dropzone(body,{label:t().second},async f=>{try{if(!first){st.set(t().pick);return;}
     st.set(t().working);
     const a=(await docText(first)).join('\n').split('\n').map(s=>s.trim()).filter(Boolean);
     const b=(await docText(new Uint8Array(await f[0].arrayBuffer()))).join('\n').split('\n').map(s=>s.trim()).filter(Boolean);
     const setA=new Set(a),setB=new Set(b);
     const common=a.filter(x=>setB.has(x)).length;
     const sim=Math.round(200*common/Math.max(1,a.length+b.length));
     result=`${t().similar}: ${faN(sim)}%\n\n${t().onlyA}:\n${a.filter(x=>!setB.has(x)).slice(0,60).join('\n')}\n\n${t().onlyB}:\n${b.filter(x=>!setA.has(x)).slice(0,60).join('\n')}`;
     out.hidden=false;out.textContent=result;const br=btns.querySelector('.row');br.hidden=false;br.style.display='';st.set(t().done);
    }catch(e){st.err(e);}});
   return;}
 dropzone(body,{},async files=>{try{st.set(t().working);
   const pages=await docText(new Uint8Array(await files[0].arrayBuffer()));
   const all=pages.join('\n\n');
   if(tool.id==='pdf-word-counter'){
     result=`${t().words}: ${faN(all.split(/\s+/).filter(Boolean).length)}\n${t().chars}: ${faN(all.length)}\n${t().pages}: ${faN(pages.length)}`;}
   else if(tool.id==='pdf-to-html'){ext='html';
     const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
     result=`<!DOCTYPE html><html lang="${L}" dir="${L==='fa'?'rtl':'ltr'}"><head><meta charset="utf-8"><title>Anjamino</title><style>body{font-family:Tahoma,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;line-height:1.9}section{border-bottom:1px solid #ddd;padding:16px 0;white-space:pre-wrap}</style></head><body>${pages.map(p=>`<section>${esc(p)}</section>`).join('')}</body></html>`;}
   else result=pages.map((p,i)=>`— ${t().page} ${faN(i+1)} —\n${p}`).join('\n\n');
   out.hidden=false;out.textContent=result;const br=btns.querySelector('.row');br.hidden=false;br.style.display='';st.set(t().done);
  }catch(e){st.err(e);}});}
/* ---------- Stamps: watermark / numbers / header-footer / date / bates ---------- */
function stampTool(body,tool){body.innerHTML='';const st=statusEl(body);
 const isWm=tool.id==='pdf-watermark',isNum=tool.id==='pdf-page-numbers',
  isHF=tool.id==='pdf-header-footer',isDate=tool.id==='pdf-add-date',isBates=tool.id==='pdf-bates';
 const today=new Date().toLocaleDateString(L==='fa'?'fa-IR':'en-GB');
 const ctl=el(`<div class="panel2">
  ${isWm?`<label>${t().text}<input type="text" class="txt" value="انجامینو"></label>`:''}
  ${isDate?`<label>${t().text}<input type="text" class="txt" value="${today}"></label>`:''}
  ${isHF?`<label>${t().header}<input type="text" class="hdr"></label><label>${t().footer}<input type="text" class="ftr"></label>`:''}
  ${isBates?`<div class="row"><label>${t().prefix}<input type="text" class="pfx" value="ANJ-"></label>
   <label>${t().startAt}<input type="number" class="start" value="1"></label></div>`:''}
  <div class="row"><label>${t().position}<select class="pos">
    <option value="bottom">${t().bottom}</option><option value="top">${t().top}</option>
    ${isWm?'<option value="center" selected>وسط / Center</option>':''}</select></label>
   <label>${t().fontSize}<input type="number" class="fs" value="${isWm?44:12}"></label>
   <label>${t().color}<input type="color" class="col" value="${isWm?'#3554f5':'#2a2723'}"></label></div>
  ${isWm?`<label class="ctl"><span>${t().opacity} <b>30</b>%</span><input type="range" class="op" min="5" max="90" value="30"></label>`:''}
 </div>`);
 body.appendChild(ctl);
 const applyWrap=el(`<button class="primary" type="button" disabled style="width:100%;padding:14px">⬇ ${t().apply} ${t().export}</button>`);
 const prevBox=el('<div class="pv-box"></div>');body.appendChild(prevBox);body.appendChild(applyWrap);const applyBtn=applyWrap.querySelector('button');
 let picked=null;
 const op=ctl.querySelector('.op');if(op)op.oninput=()=>op.closest('.ctl').querySelector('b').textContent=op.value;
 dropzone(body,{},async files=>{picked=files[0];applyBtn.disabled=false;
   try{const b=new Uint8Array(await picked.arrayBuffer());const js=await openJs(b);
     const cv=await renderPage(js,0,.8);cv.style.maxWidth='100%';prevBox.innerHTML='';prevBox.appendChild(cv);
     st.set(picked.name+' · '+js.numPages+' '+t().pages+' — '+t().apply);}catch(e){st.err(e);}});
 applyBtn.onclick=async()=>{if(!picked){st.set(t().pick);return;}try{st.set(t().working);
   const files=[picked];
   const bytes=new Uint8Array(await files[0].arrayBuffer());
   const{PDFDocument}=await pdfLib();const doc=await PDFDocument.load(bytes);
   const pos=ctl.querySelector('.pos').value,fs=+ctl.querySelector('.fs').value||12,
     col=ctl.querySelector('.col').value;
   const pages=doc.getPages();
   for(let i=0;i<pages.length;i++){const pg=pages[i],{width:w,height:h}=pg.getSize();
     const y=pos==='top'?h-28:pos==='center'?h/2:24;
     if(isWm){const txt=ctl.querySelector('.txt').value||'Anjamino';
       for(let gy=h*.18;gy<h;gy+=h*.28)for(let gx=w*.2;gx<w;gx+=w*.42)
         await stampText(doc,pg,txt,gx,gy,fs,col,op.value/100,-32);}
     else if(isNum)await stampText(doc,pg,faN(i+1),w/2,y,fs,col,1);
     else if(isDate)await stampText(doc,pg,ctl.querySelector('.txt').value,w/2,y,fs,col,1);
     else if(isBates){const n=(+ctl.querySelector('.start').value||1)+i;
       await stampText(doc,pg,ctl.querySelector('.pfx').value+String(n).padStart(6,'0'),w-90,y,fs,col,1);}
     else if(isHF){const hdr=ctl.querySelector('.hdr').value,ftr=ctl.querySelector('.ftr').value;
       if(hdr)await stampText(doc,pg,hdr.replace('{page}',faN(i+1)),w/2,h-28,fs,col,1);
       if(ftr)await stampText(doc,pg,ftr.replace('{page}',faN(i+1)),w/2,24,fs,col,1);}}
   await savePdf(doc,'anjamino-stamped.pdf',st,bytes.length);
  }catch(e){st.err(e);}};}
/* ---------- Sign / annotate / redact / watermark-remover ---------- */
function drawTool(body,tool){body.innerHTML='';const st=statusEl(body);
 const isSign=tool.id==='pdf-sign',isRedact=tool.id==='pdf-redact'||tool.id==='pdf-watermark-remover';
 body.appendChild(el(`<p class="meta">${isSign?t().signHint:t().drawHint}${isRedact?' '+t().approx:''}</p>`));
 let bytes=null,docJs=null,cur=0,pageCanvas=null,boxes=[];
 const sig=el(`<div class="panel2" ${isSign?'':'hidden'}><canvas class="sigpad"></canvas>
  <div class="row wrap"><button class="chipbtn sigclear" type="button">${t().clear}</button>
  <label>${t().color}<input type="color" class="sigcol" value="#1a2a8a"></label></div></div>`);
 const stage=el(`<div class="panel2" hidden style="display:none"><div class="stage"><div class="canvaswrap">
   <canvas class="pv"></canvas><canvas class="overlay"></canvas></div></div>
  <div class="row wrap"><button class="chipbtn prev" type="button">‹ ${t().prev}</button>
  <span class="meta info"></span><button class="chipbtn next" type="button">${t().next} ›</button>
  ${isSign?'':`<label>${t().color}<input type="color" class="dcol" value="${isRedact?'#111111':'#d4291b'}"></label>`}
  <button class="chipbtn clr" type="button">${t().clear}</button>
  <button class="primary export" type="button">⬇ ${t().export}</button></div></div>`);
 body.append(sig,stage);
 const sigC=sig.querySelector('.sigpad');sigC.width=640;sigC.height=220;
 const sx=sigC.getContext('2d');sx.lineWidth=3.4;sx.lineCap='round';
 let drawing=false,last=null,placed=null;
 const posOf=(c,e)=>{const r=c.getBoundingClientRect();
   return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
 sigC.addEventListener('pointerdown',e=>{drawing=true;last=posOf(sigC,e);sigC.setPointerCapture(e.pointerId);});
 sigC.addEventListener('pointermove',e=>{if(!drawing)return;const p=posOf(sigC,e);
   sx.strokeStyle=sig.querySelector('.sigcol').value;sx.beginPath();sx.moveTo(last.x,last.y);sx.lineTo(p.x,p.y);sx.stroke();last=p;});
 sigC.addEventListener('pointerup',()=>drawing=false);
 sig.querySelector('.sigclear').onclick=()=>sx.clearRect(0,0,sigC.width,sigC.height);
 const pv=stage.querySelector('.pv'),ov=stage.querySelector('.overlay'),ox=ov.getContext('2d');
 async function show(){pageCanvas=await renderPage(docJs,cur,1.5);
   pv.width=pageCanvas.width;pv.height=pageCanvas.height;
   pv.getContext('2d').drawImage(pageCanvas,0,0);
   ov.width=pv.width;ov.height=pv.height;ox.clearRect(0,0,ov.width,ov.height);
   boxes=[];placed=null;
   stage.querySelector('.info').textContent=`${t().page} ${faN(cur+1)} / ${faN(docJs.numPages)}`;
   [['.prev',cur<=0],['.next',cur>=docJs.numPages-1]].forEach(([q,off])=>{
     const b=stage.querySelector(q);b.disabled=off;
     b.style.opacity=off?'.45':'';b.style.cursor=off?'not-allowed':'';});}
 stage.querySelector('.prev').onclick=()=>{if(cur>0){cur--;show();}};
 stage.querySelector('.next').onclick=()=>{if(docJs&&cur<docJs.numPages-1){cur++;show();}};
 stage.querySelector('.clr').onclick=()=>{ox.clearRect(0,0,ov.width,ov.height);boxes=[];placed=null;};
 let dragStart=null;
 ov.addEventListener('pointerdown',e=>{const p=posOf(ov,e);ov.setPointerCapture(e.pointerId);
   if(isSign){placed=p;ox.clearRect(0,0,ov.width,ov.height);
     ox.drawImage(sigC,p.x-110,p.y-38,220,76);return;}
   drawing=true;last=p;dragStart=p;
   if(!isRedact){ox.lineWidth=4;ox.lineCap='round';ox.strokeStyle=stage.querySelector('.dcol').value;}});
 ov.addEventListener('pointermove',e=>{if(!drawing||isSign)return;const p=posOf(ov,e);
   if(isRedact){ox.clearRect(0,0,ov.width,ov.height);ox.fillStyle='#111';
     boxes.forEach(b=>ox.fillRect(b.x,b.y,b.w,b.h));
     ox.fillRect(Math.min(dragStart.x,p.x),Math.min(dragStart.y,p.y),
       Math.abs(p.x-dragStart.x),Math.abs(p.y-dragStart.y));}
   else{ox.beginPath();ox.moveTo(last.x,last.y);ox.lineTo(p.x,p.y);ox.stroke();}
   last=p;});
 ov.addEventListener('pointerup',e=>{if(isRedact&&dragStart){const p=posOf(ov,e);
   boxes.push({x:Math.min(dragStart.x,p.x),y:Math.min(dragStart.y,p.y),
     w:Math.abs(p.x-dragStart.x),h:Math.abs(p.y-dragStart.y)});}
   drawing=false;dragStart=null;});
 stage.querySelector('.export').onclick=async()=>{try{st.set(t().working);
   const{PDFDocument}=await pdfLib();
   if(isRedact){const out=await PDFDocument.create();
     for(let i=0;i<docJs.numPages;i++){const page=await docJs.getPage(i+1);
       const vp=page.getViewport({scale:1});const c=await renderPage(docJs,i,2);
       if(i===cur){const cx=c.getContext('2d');cx.fillStyle='#111';
         const k=c.width/ov.width;boxes.forEach(b=>cx.fillRect(b.x*k,b.y*k,b.w*k,b.h*k));}
       const jpg=await out.embedJpg(await(await canvasBlob(c,'image/jpeg',.9)).arrayBuffer());
       const pg=out.addPage([vp.width,vp.height]);
       pg.drawImage(jpg,{x:0,y:0,width:vp.width,height:vp.height});}
     await savePdf(out,'anjamino-redacted.pdf',st,bytes.length);return;}
   const doc=await PDFDocument.load(bytes);const pg=doc.getPages()[cur];
   const{width:w,height:h}=pg.getSize();
   if(isSign){if(!placed){st.set(t().signHint);return;}
     const png=await doc.embedPng(await(await canvasBlob(sigC,'image/png')).arrayBuffer());
     const sw=w*.34,sh=sw*sigC.height/sigC.width;
     pg.drawImage(png,{x:placed.x/ov.width*w-sw/2,
       y:h-(placed.y/ov.height*h)-sh/2,width:sw,height:sh});}
   else{const png=await doc.embedPng(await(await canvasBlob(ov,'image/png')).arrayBuffer());
     pg.drawImage(png,{x:0,y:0,width:w,height:h});}
   await savePdf(doc,'anjamino-'+(isSign?'signed':'annotated')+'.pdf',st,bytes.length);
  }catch(e){st.err(e);}};
 dropzone(body,{},async files=>{try{st.set(t().working);
   bytes=new Uint8Array(await files[0].arrayBuffer());
   docJs=await openJs(bytes);cur=0;const sp=stage.querySelector('.panel2');sp.hidden=false;sp.style.display='';await show();
   st.set(faN(docJs.numPages)+' '+t().pages);
  }catch(e){st.err(e);}});}
/* ---------- Inspect / metadata ---------- */
function inspectTool(body,tool){body.innerHTML='';const st=statusEl(body);
 const out=el('<div class="out" hidden></div>');body.appendChild(out);
 dropzone(body,{},async files=>{try{st.set(t().working);
   const bytes=new Uint8Array(await files[0].arrayBuffer());
   const{PDFDocument}=await pdfLib();const doc=await PDFDocument.load(bytes,{updateMetadata:false});
   const raw=new TextDecoder('latin1').decode(bytes.slice(0,Math.min(bytes.length,4000000)));
   const version=(raw.match(/%PDF-([\d.]+)/)||[])[1]||'?';
   const fonts=[...new Set([...raw.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+\-_]+)/g)].map(m=>m[1]))];
   const attach=[...new Set([...raw.matchAll(/\/EF\s*<<[^>]*\/F\s*\d+\s+\d+\s+R/g)].map(()=>1))];
   const attachNames=[...new Set([...raw.matchAll(/\(([^()]{1,80}\.[A-Za-z0-9]{2,5})\)\s*\d+\s+\d+\s+R/g)].map(m=>m[1]))];
   const colors=['DeviceRGB','DeviceCMYK','DeviceGray','ICCBased'].filter(c=>raw.includes('/'+c));
   const sizes={};doc.getPages().forEach(p=>{const s=p.getSize();
     const k=`${Math.round(s.width)}×${Math.round(s.height)}pt`;sizes[k]=(sizes[k]||0)+1;});
   const dstr=d=>d?d.toLocaleString(L==='fa'?'fa-IR':'en-GB'):t().none;
   const lines=[`${t().pages}: ${faN(doc.getPageCount())}`,`${t().size}: ${fmt(bytes.length)}`,
    `${t().version}: ${version}`,`${t().title}: ${doc.getTitle()||t().none}`,
    `${t().author}: ${doc.getAuthor()||t().none}`,`${t().creator}: ${doc.getCreator()||t().none}`,
    `${t().producer}: ${doc.getProducer()||t().none}`,
    `${t().created}: ${dstr(doc.getCreationDate())}`,`${t().modified}: ${dstr(doc.getModificationDate())}`,
    `${t().dims}: ${Object.entries(sizes).map(([k,v])=>k+' ×'+faN(v)).join(' · ')}`,
    `${t().fonts}: ${fonts.length?fonts.join(', '):t().none}`,
    `${t().colors}: ${colors.length?colors.join(', '):t().none}`,
    `${t().attach}: ${attachNames.length?attachNames.join(', '):t().none}`];
   out.hidden=false;out.textContent=lines.join('\n');
   if(tool.id==='pdf-remove-metadata'){
     doc.setTitle('');doc.setAuthor('');doc.setCreator('');doc.setProducer('');
     doc.setSubject('');doc.setKeywords([]);
     await savePdf(doc,'anjamino-clean.pdf',st,bytes.length);}
   else st.set(t().done);
  }catch(e){st.err(e);}});}
/* ---------- Text / Markdown to PDF (canvas pages, RTL-safe) ---------- */
function createTool(body,md){body.innerHTML='';const st=statusEl(body);
 const ctl=el(`<div class="panel2"><p class="meta">${md?t().mdHint:(L==='fa'?'متن رو بنویس؛ PDF راست‌چین ساخته می‌شه.':'Write the text; an RTL PDF is generated.')}</p>
  <label>${t().text}<textarea class="txt" placeholder="${t().text}…" aria-label="${t().text}"></textarea></label>
  <button class="primary go" type="button">⬇ PDF</button></div>`);
 body.appendChild(ctl);
 ctl.querySelector('.go').onclick=async()=>{try{st.set(t().working);
   const raw=ctl.querySelector('.txt').value;if(!raw.trim()){st.set(t().pick);return;}
   const{PDFDocument}=await pdfLib();const out=await PDFDocument.create();
   const W=1240,H=1754,M=90;let c=document.createElement('canvas');c.width=W;c.height=H;
   let x=c.getContext('2d');let y=M;
   const newPage=async()=>{const jpg=await out.embedJpg(await(await canvasBlob(c,'image/jpeg',.92)).arrayBuffer());
     const pg=out.addPage([595,842]);pg.drawImage(jpg,{x:0,y:0,width:595,height:842});
     c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');y=M;};
   const bg=()=>{x.fillStyle='#fdfcf9';x.fillRect(0,0,W,H);x.fillStyle='#2a2723';};
   bg();
   for(const para of raw.split('\n')){
     let line=para,size=34,weight=500;
     if(md&&/^#\s/.test(line)){size=54;weight=900;line=line.replace(/^#\s/,'');}
     else if(md&&/^##\s/.test(line)){size=44;weight=850;line=line.replace(/^##\s/,'');}
     else if(md&&/^-\s/.test(line)){line='• '+line.replace(/^-\s/,'');}
     if(md)line=line.replace(/\*\*(.+?)\*\*/g,'$1');
     x.font=`${weight} ${size}px "Noto Sans Arabic",Tahoma,sans-serif`;
     const words=line.split(/\s+/);let cur='';
     const flush=async()=>{if(y>H-M)await newPage(),bg();
       x.font=`${weight} ${size}px "Noto Sans Arabic",Tahoma,sans-serif`;x.fillStyle='#2a2723';
       x.direction=L==='fa'?'rtl':'ltr';x.textAlign=L==='fa'?'right':'left';
       x.fillText(cur,L==='fa'?W-M:M,y);y+=size*1.65;cur='';};
     for(const w of words){const test=cur?cur+' '+w:w;
       if(x.measureText(test).width>W-2*M&&cur)await flush(),cur=w;else cur=test;}
     await flush();}
   await newPage();
   await savePdf(out,'anjamino-text.pdf',st);
  }catch(e){st.err(e);}};}
/* ---------- Layout: n-up / booklet / crop / resize / margins ---------- */
function layoutTool(body,tool){body.innerHTML='';const st=statusEl(body);
 const isNup=tool.id==='pdf-n-up',isBook=tool.id==='pdf-booklet',
  isCrop=tool.id==='pdf-crop',isResize=tool.id==='pdf-resize',isMargin=tool.id==='pdf-margins';
 const ctl=el(`<div class="panel2">
  ${isNup?`<div class="row"><label>${t().cols}<select class="cols"><option>2</option><option>3</option></select></label>
   <label>${t().rows}<select class="rows"><option>1</option><option selected>2</option><option>3</option></select></label></div>`:''}
  ${isCrop?`<label>${t().cropAmt}<input type="number" class="amt" value="36"></label>`:''}
  ${isMargin?`<label>${t().margin}<input type="number" class="amt" value="36"></label>`:''}
  ${isResize?`<label>${t().target}<select class="size"><option value="a4">A4</option>
   <option value="a5">A5</option><option value="letter">Letter</option></select></label>`:''}
 </div>`);
 body.appendChild(ctl);
 dropzone(body,{},async files=>{try{st.set(t().working);
   const bytes=new Uint8Array(await files[0].arrayBuffer());
   const{PDFDocument}=await pdfLib();const src=await PDFDocument.load(bytes);
   const out=await PDFDocument.create();const n=src.getPageCount();
   if(isCrop){const amt=+ctl.querySelector('.amt').value||0;
     const copied=await out.copyPages(src,src.getPageIndices());
     copied.forEach(pg=>{const{width:w,height:h}=pg.getSize();
       pg.setCropBox(amt,amt,Math.max(10,w-2*amt),Math.max(10,h-2*amt));out.addPage(pg);});}
   else if(isNup||isBook||isMargin||isResize){
     const docJs=await openJs(bytes);const embedded=[];
     for(let i=0;i<n;i++){const page=await docJs.getPage(i+1);const vp=page.getViewport({scale:1});
       const c=await renderPage(docJs,i,2);
       const jpg=await out.embedJpg(await(await canvasBlob(c,'image/jpeg',.9)).arrayBuffer());
       embedded.push({width:vp.width,height:vp.height,img:jpg});}
     const sheet=isResize&&ctl.querySelector('.size').value==='a5'?[420,595]
       :isResize&&ctl.querySelector('.size').value==='letter'?[612,792]:[595,842];
     const place=(pg,emb,x,y,w,h)=>{const s=Math.min(w/emb.width,h/emb.height);
       pg.drawImage(emb.img,{x:x+(w-emb.width*s)/2,y:y+(h-emb.height*s)/2,
         width:emb.width*s,height:emb.height*s});};
     if(isNup){const cols=+ctl.querySelector('.cols').value,rows=+ctl.querySelector('.rows').value;
       for(let i=0;i<n;i+=cols*rows){const pg=out.addPage(sheet);
         for(let k=0;k<cols*rows&&i+k<n;k++){const cx=k%cols,cy=Math.floor(k/cols);
           place(pg,embedded[i+k],cx*sheet[0]/cols,sheet[1]-(cy+1)*sheet[1]/rows,
             sheet[0]/cols,sheet[1]/rows);}}}
     else if(isBook){const total=Math.ceil(n/4)*4;const order=[];
       for(let i=0;i<total/2;i+=2){order.push(total-1-i,i,i+1,total-2-i);}
       for(let i=0;i<order.length;i+=2){const pg=out.addPage([842,595]);
         [order[i],order[i+1]].forEach((idx,side)=>{
           if(idx<n)place(pg,embedded[idx],side*421,0,421,595);});}}
     else{const amt=isMargin?(+ctl.querySelector('.amt').value||0):24;
       embedded.forEach(emb=>{const pg=out.addPage(sheet);
         place(pg,emb,amt,amt,sheet[0]-2*amt,sheet[1]-2*amt);});}}
   await savePdf(out,'anjamino-layout.pdf',st,bytes.length);
  }catch(e){st.err(e);}});}
/* ---------- routing ---------- */
const ORGANIZE=['pdf-editor','pdf-studio','pdf-organizer','pdf-split','pdf-extract',
 'pdf-delete-pages','pdf-reorder','pdf-duplicate','pdf-reverse','pdf-delete-blank',
 'pdf-extract-odd-even','pdf-rotate'];
const STAMP=['pdf-watermark','pdf-page-numbers','pdf-header-footer','pdf-add-date','pdf-bates'];
const DRAW=['pdf-sign','pdf-annotate','pdf-redact','pdf-watermark-remover'];
const INSPECT=['pdf-inspector','pdf-remove-metadata','pdf-size-analyzer','pdf-structure',
 'pdf-page-counter','pdf-page-dimensions','pdf-version','pdf-fonts','pdf-attachments','pdf-color-space'];
const LAYOUT=['pdf-n-up','pdf-booklet','pdf-crop','pdf-resize','pdf-margins'];
const WORKER=['pdf-unlock','pdf-protect','pdf-change-password','pdf-restrict'];
const OFFICE=['docx-to-pdf','pptx-to-pdf','xlsx-to-pdf','html-to-pdf'];
const ALL=[...ORGANIZE,...STAMP,...DRAW,...INSPECT,...LAYOUT,...WORKER,...OFFICE,
 'pdf-merge','pdf-interleave','pdf-viewer','pdf-presentation','pdf-screenshot',
 'pdf-compress','pdf-flatten','pdf-to-images','pdf-to-jpg','pdf-to-png','pdf-to-webp',
 'pdf-images','images-to-pdf','pdf-to-text','pdf-word-counter','pdf-to-html','pdf-compare',
 'text-to-pdf','markdown-to-pdf'];
window.__studioAudit=window.__studioAudit||{};
window.__studioAudit.pdf={ids:ALL.slice(),count:ALL.length,
 groups:{organize:ORGANIZE.slice(),stamp:STAMP.slice(),draw:DRAW.slice(),
  inspect:INSPECT.slice(),layout:LAYOUT.slice(),worker:WORKER.slice(),office:OFFICE.slice()}};
window.PdfStudio={ids:new Set(ALL),
 render(tool,body,lang){L=lang||'fa';const id=tool.id;
  if(!ALL.includes(id))return false;
  try{
   if(ORGANIZE.includes(id))organizer(body,tool);
   else if(id==='pdf-merge')mergeTool(body,false);
   else if(id==='pdf-interleave')mergeTool(body,true);
   else if(['pdf-viewer','pdf-presentation','pdf-screenshot'].includes(id))viewer(body,tool);
   else if(id==='pdf-compress')compressTool(body,false);
   else if(id==='pdf-flatten')compressTool(body,true);
   else if(['pdf-to-images','pdf-to-jpg','pdf-to-png','pdf-to-webp','pdf-images'].includes(id))toImages(body,tool);
   else if(id==='images-to-pdf')imagesToPdf(body);
   else if(['pdf-to-text','pdf-word-counter','pdf-to-html','pdf-compare'].includes(id))textTool(body,tool);
   else if(STAMP.includes(id))stampTool(body,tool);
   else if(DRAW.includes(id))drawTool(body,tool);
   else if(INSPECT.includes(id))inspectTool(body,tool);
   else if(id==='text-to-pdf')createTool(body,false);
   else if(id==='markdown-to-pdf')createTool(body,true);
   else if(LAYOUT.includes(id))layoutTool(body,tool);
   else if(WORKER.includes(id))body.innerHTML=`<p>🔐 ${t().worker}</p>`;
   else if(OFFICE.includes(id))body.innerHTML=`<p>📎 ${t().office}</p>`;
  }catch(e){body.innerHTML=`<p class="jk-err">✕ ${L==='fa'?'این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.':'This tool could not open in this browser; refresh, or run it in the bot.'}</p>`;}
  return true;}};
})();

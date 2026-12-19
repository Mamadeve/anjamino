/* Anjamino files-studio: jellykit.site File tools (12) + Privacy & security (20),
   copied anatomy (jk shell/rail/center/right/status like copy-studio.js), fa/en.
   Every engine runs on-device: store-method ZIP writer, central-directory ZIP
   reader (stored + deflate via DecompressionStream), magic-byte detection,
   SHA hashes, EXIF parse/strip, WebCrypto AES-GCM / PBKDF2, TOTP, key pairs.
   Secrets, passwords and keys are generated locally and never sent or stored. */
(function(){
'use strict';
let L='fa',CTX=null;
const S={fa:{local:'محلی',save:'ذخیره',export:'خروجی',related:'مرتبط',ready:'آماده',runs:'روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه',choose:'انتخاب فایل',chooseFolder:'انتخاب پوشه',drop:'فایل رو اینجا بنداز یا انتخاب کن',dropMulti:'فایل‌ها رو اینجا بنداز یا انتخاب کن',copy:'کپی',copied:'کپی شد',download:'دانلود',done:'انجام شد',error:'خطا',working:'دارم انجامش می‌دم…',files:'فایل',search:'جستجو…',clear:'پاک‌کردن',generate:'بساز',again:'دوباره بساز',name:'نام',size:'حجم',type:'نوع',total:'مجموع',count:'تعداد'},
en:{local:'Local',save:'Save',export:'Export',related:'Related',ready:'Ready',runs:'Runs in this browser · nothing uploaded',choose:'Choose file',chooseFolder:'Choose folder',drop:'Drop a file here or choose one',dropMulti:'Drop files here or choose them',copy:'Copy',copied:'Copied',download:'Download',done:'Done',error:'Error',working:'Working…',files:'files',search:'Search…',clear:'Clear',generate:'Generate',again:'Regenerate',name:'Name',size:'Size',type:'Type',total:'Total',count:'Count'}};
const t=()=>S[L]||S.fa, fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(r,s)=>r.querySelector(s), $$=(r,s)=>[...r.querySelectorAll(s)];
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(2)+' MB':(n/1073741824).toFixed(2)+' GB';
const extOf=n=>{const m=String(n).toLowerCase().match(/\.([a-z0-9]+)$/);return m?m[1]:'';};
const baseOf=n=>String(n).replace(/\.[^.]+$/,'');
const relOf=f=>f.webkitRelativePath||f.name;
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function dlText(txt,name,type){dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);}
async function copy(txt){try{await navigator.clipboard.writeText(txt);}catch(e){} if(CTX&&CTX.toast)CTX.toast(t().copied);}
function shell(body,tool,cat,tip,rail,right,center){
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
 const tx=$(body,'[data-act=tipx]'); if(tx)tx.onclick=()=>{const e=$(body,'.jk-tip');if(e)e.remove();};
 return {status:s=>{const e=$(body,'[data-status]');if(e)e.textContent='● '+s;},
  err:e=>{const el=$(body,'[data-status]');if(el)el.textContent='✕ '+((e&&e.message)||e);},
  onExport:fn=>{$(body,'[data-act=export]').onclick=()=>Promise.resolve().then(fn).catch(e=>{const el=$(body,'[data-status]');if(el)el.textContent='✕ '+((e&&e.message)||e);});},
  onSave:fn=>{$(body,'[data-act=save]').onclick=fn;}};
}
function dropHtml(accept,label,opts){opts=opts||{};return `<div class="jk-drop" data-drop${opts.id?` data-dropid="${opts.id}"`:''}><div class="jk-drop-ico">${opts.ico||'📂'}</div><p>${esc(label||t().drop)}</p><button class="jk-btn primary" data-pick>${t().choose}</button>${opts.folder?` <button class="jk-btn" data-pickfolder>${t().chooseFolder}</button>`:''}<input type="file" hidden accept="${accept||''}"${opts.multi?' multiple':''}><input type="file" hidden webkitdirectory data-dirinput></div>`;}
function bindDrop(root,onFiles,opts){opts=opts||{};
 const drops=opts.id?$$(root,`[data-dropid="${opts.id}"]`):$$(root,'[data-drop]');
 drops.forEach(d=>{const inp=$(d,'input[type=file]:not([data-dirinput])'),dir=$(d,'[data-dirinput]');
  const open=e=>{e&&e.stopPropagation();inp.value='';inp.click();};
  $(d,'[data-pick]').onclick=open; d.onclick=e=>{if(e.target.closest('button'))return;open(e);};
  const fb=$(d,'[data-pickfolder]'); if(fb&&dir)fb.onclick=e=>{e.stopPropagation();dir.value='';dir.click();};
  inp.onchange=()=>inp.files.length&&onFiles([...inp.files]);
  if(dir)dir.onchange=()=>dir.files.length&&onFiles([...dir.files]);
  ['dragover','dragleave','drop'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.toggle('over',ev==='dragover');
   if(ev==='drop'&&e.dataTransfer.files.length)onFiles([...e.dataTransfer.files]);}));});}
function railBtns(items,active){return items.map(([id,ico,label])=>`<button class="jk-railbtn ${id===active?'on':''}" data-rail="${id}" title="${esc(label)}">${ico}<small>${esc(label)}</small></button>`).join('');}
function seg(items,val,name){return `<div class="jk-seg" ${name?`data-segname="${name}"`:''}>${items.map(([v,l])=>`<button data-seg="${v}" class="${String(v)===String(val)?'on':''}">${esc(l)}</button>`).join('')}</div>`;}
function bindSeg(root,fn,name){const scope=name?$(root,`[data-segname="${name}"]`):root;if(!scope)return;
 $$(scope,'[data-seg]').forEach(b=>b.onclick=()=>{$$(scope,'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.seg);});}
function slider(label,min,max,val,unit,key){return `<label class="jk-field"><span>${esc(label)} <b data-val dir="ltr">${val}${unit||''}</b></span><input type="range" min="${min}" max="${max}" value="${val}" data-slider="${key||esc(label)}"><span dir="ltr" style="display:flex;justify-content:space-between;font-size:11px;opacity:.65"><span>${min}${unit||''}</span><span>${max}${unit||''}</span></span></label>`;}
function bindSliders(root,fn){$$(root,'[data-slider]').forEach(s=>s.oninput=()=>{const b=s.closest('.jk-field').querySelector('[data-val]');if(b)b.textContent=s.value+(b.textContent.replace(/^-?[\d.]+/,''));fn(s.dataset.slider,+s.value);});}
/* Disabled empty-state actions must look disabled, not just be inert. */
const setOff=(els,off)=>{const list=typeof els==='string'?[]:[].concat(els||[]);
 list.forEach(e=>{if(!e)return;e.disabled=!!off;
  e.style.opacity=off?'.45':'';e.style.cursor=off?'not-allowed':'';});};
const check=(key,label,on)=>`<label class="jk-check"><input type="checkbox" data-check="${key}"${on?' checked':''}> ${esc(label)}</label>`;
const field=(key,label,val,type)=>`<label class="jk-field"><span>${esc(label)}</span><input class="jk-input" data-field="${key}" type="${type||'text'}" value="${esc(val==null?'':val)}" dir="auto"></label>`;
const kv=rows=>`<div class="jk-tablewrap"><table class="jk-table"><tbody>${rows.map(([k,v])=>`<tr><th style="cursor:default">${esc(k)}</th><td dir="auto" style="white-space:normal;word-break:break-word">${v}</td></tr>`).join('')}</tbody></table></div>`;
const bar=(label,val,max,right)=>`<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><span dir="auto">${esc(label)}</span><b>${esc(right)}</b></div><div style="height:10px;border-radius:6px;background:var(--surface-2,#eee);overflow:hidden"><div style="height:100%;width:${max?Math.max(1,Math.round(val/max*100)):0}%;background:var(--accent,#3554f5)"></div></div></div>`;
/* copyable output list: values kept in a closure array, never in attributes */
function outList(el,values,mono){el.innerHTML=values.map((v,i)=>`<div class="jk-card"><span class="${mono===false?'':'mono'}" dir="ltr" style="flex:1;word-break:break-all">${esc(v)}</span><button class="jk-btn" data-copy="${i}">⧉ ${t().copy}</button></div>`).join('');
 $$(el,'[data-copy]').forEach(b=>b.onclick=()=>copy(values[+b.dataset.copy]));}

/* ================= bytes / random / encoding ================= */
const TE=new TextEncoder(),TD=new TextDecoder();
const bytesOf=async f=>new Uint8Array(await f.arrayBuffer());
const hexOf=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
function b64Of(b,url,pad){let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));
 let out=btoa(s);if(url)out=out.replace(/\+/g,'-').replace(/\//g,'_');if(pad===false)out=out.replace(/=+$/,'');return out;}
function b64ToBytes(s){s=String(s).trim().replace(/-/g,'+').replace(/_/g,'/').replace(/\s+/g,'');
 while(s.length%4)s+='=';const bin=atob(s),b=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
function randBytes(n){const b=new Uint8Array(n);for(let i=0;i<n;i+=65536)crypto.getRandomValues(b.subarray(i,Math.min(n,i+65536)));return b;}
function randInt(max){ /* unbiased, rejection sampling */const lim=Math.floor(4294967296/max)*max;const a=new Uint32Array(1);
 do{crypto.getRandomValues(a);}while(a[0]>=lim);return a[0]%max;}
const pickStr=(chars,n)=>{let s='';for(let i=0;i<n;i++)s+=chars[randInt(chars.length)];return s;};
async function hashHex(buf,algo){const d=await crypto.subtle.digest(algo,buf);return hexOf(new Uint8Array(d));}
function entropyBits(b){if(!b.length)return 0;const c=new Array(256).fill(0);for(const x of b)c[x]++;
 let h=0;for(const n of c)if(n){const p=n/b.length;h-=p*Math.log2(p);}return h;}

/* ================= ZIP: store writer + central-directory reader ================= */
const CRC=(()=>{const tb=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tb[n]=c>>>0;}
 return b=>{let c=0xFFFFFFFF;for(const x of b)c=tb[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};})();
function dosTime(d){d=d||new Date();const time=((d.getHours()&31)<<11)|((d.getMinutes()&63)<<5)|((Math.floor(d.getSeconds()/2))&31);
 const date=(((Math.max(1980,d.getFullYear())-1980)&127)<<9)|(((d.getMonth()+1)&15)<<5)|(d.getDate()&31);return{time,date};}
/* entries: [{name, data:Uint8Array, date?}] — stored (method 0), UTF-8 names */
function zipStore(entries){let off=0;const parts=[],central=[];
 for(const f of entries){const name=TE.encode(f.name),crc=CRC(f.data),dt=dosTime(f.date);
  const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(8,0,true);
  h.setUint16(10,dt.time,true);h.setUint16(12,dt.date,true);h.setUint32(14,crc,true);
  h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,name.length,true);
  parts.push(new Uint8Array(h.buffer),name,f.data);
  const ch=new DataView(new ArrayBuffer(46));
  ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x800,true);
  ch.setUint16(10,0,true);ch.setUint16(12,dt.time,true);ch.setUint16(14,dt.date,true);ch.setUint32(16,crc,true);
  ch.setUint32(20,f.data.length,true);ch.setUint32(24,f.data.length,true);ch.setUint16(28,name.length,true);
  ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),name);off+=30+name.length+f.data.length;}
 const cSize=central.reduce((a,b)=>a+b.length,0);
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);
 end.setUint32(12,cSize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/zip'});}
function zipParse(buf){const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 let eocd=-1;const start=Math.max(0,b.length-22-65536);
 for(let i=b.length-22;i>=start;i--)if(v.getUint32(i,true)===0x06054b50){eocd=i;break;}
 if(eocd<0)throw new Error(fa('این فایل ZIP معتبر نیست (رکورد پایان پیدا نشد).','Not a valid ZIP (end-of-central-directory not found).'));
 const count=v.getUint16(eocd+10,true),cdOff=v.getUint32(eocd+16,true);
 if(cdOff===0xFFFFFFFF||count===0xFFFF)throw new Error(fa('ZIP64 پشتیبانی نمی‌شه.','ZIP64 archives are not supported here.'));
 const entries=[];let o=cdOff;
 for(let i=0;i<count&&o+46<=b.length;i++){
  if(v.getUint32(o,true)!==0x02014b50)break;
  const flags=v.getUint16(o+8,true),method=v.getUint16(o+10,true);
  const time=v.getUint16(o+12,true),date=v.getUint16(o+14,true);
  const crc=v.getUint32(o+16,true),csize=v.getUint32(o+20,true),usize=v.getUint32(o+24,true);
  const nlen=v.getUint16(o+28,true),elen=v.getUint16(o+30,true),clen=v.getUint16(o+32,true);
  const localOff=v.getUint32(o+42,true);
  const nameBytes=b.subarray(o+46,o+46+nlen);
  const name=(flags&0x800)?TD.decode(nameBytes):[...nameBytes].map(c=>String.fromCharCode(c)).join('');
  const when=new Date(((date>>9)&127)+1980,((date>>5)&15)-1,date&31,(time>>11)&31,(time>>5)&63,(time&31)*2);
  entries.push({name,method,flags,crc,csize,usize,localOff,when,dir:name.endsWith('/')});
  o+=46+nlen+elen+clen;}
 return{entries,comment:''};}
async function zipExtract(buf,entry){const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),o=entry.localOff;
 if(v.getUint32(o,true)!==0x04034b50)throw new Error(fa('هدر محلی ZIP خرابه.','Broken ZIP local header.'));
 const nlen=v.getUint16(o+26,true),elen=v.getUint16(o+28,true);
 const data=b.subarray(o+30+nlen+elen,o+30+nlen+elen+entry.csize);
 if(entry.flags&1)throw new Error(fa('این ورودی رمزگذاره و باز نمی‌شه.','This entry is password-encrypted.'));
 if(entry.method===0)return new Uint8Array(data);
 if(entry.method===8){if(typeof DecompressionStream==='undefined')
   throw new Error(fa('مرورگرت DecompressionStream نداره؛ deflate باز نمی‌شه.','This browser has no DecompressionStream; cannot inflate.'));
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());}
 throw new Error(fa(`روش فشرده‌سازی ${entry.method} پشتیبانی نمی‌شه (فقط stored/deflate).`,`Compression method ${entry.method} unsupported (stored/deflate only).`));}
const methodName=m=>m===0?'stored':m===8?'deflate':fa('روش ','method ')+m;

/* ================= magic-byte detection ================= */
const SIGS=[
 ['PNG image','image/png',['png'],[0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]],
 ['JPEG image','image/jpeg',['jpg','jpeg'],[0xFF,0xD8,0xFF]],
 ['GIF image','image/gif',['gif'],[0x47,0x49,0x46,0x38]],
 ['BMP image','image/bmp',['bmp'],[0x42,0x4D]],
 ['ICO icon','image/x-icon',['ico'],[0,0,1,0]],
 ['TIFF image','image/tiff',['tif','tiff'],[0x49,0x49,0x2A,0]],
 ['TIFF image','image/tiff',['tif','tiff'],[0x4D,0x4D,0,0x2A]],
 ['PDF document','application/pdf',['pdf'],[0x25,0x50,0x44,0x46]],
 ['ZIP archive','application/zip',['zip','docx','xlsx','pptx','jar','apk','epub','odt'],[0x50,0x4B,3,4]],
 ['ZIP archive (empty)','application/zip',['zip'],[0x50,0x4B,5,6]],
 ['GZIP archive','application/gzip',['gz','tgz'],[0x1F,0x8B]],
 ['BZIP2 archive','application/x-bzip2',['bz2'],[0x42,0x5A,0x68]],
 ['XZ archive','application/x-xz',['xz'],[0xFD,0x37,0x7A,0x58,0x5A,0]],
 ['7-Zip archive','application/x-7z-compressed',['7z'],[0x37,0x7A,0xBC,0xAF,0x27,0x1C]],
 ['RAR archive','application/vnd.rar',['rar'],[0x52,0x61,0x72,0x21,0x1A,7]],
 ['Zstandard archive','application/zstd',['zst'],[0x28,0xB5,0x2F,0xFD]],
 ['MP3 audio','audio/mpeg',['mp3'],[0x49,0x44,0x33]],
 ['MP3 audio','audio/mpeg',['mp3'],[0xFF,0xFB]],
 ['FLAC audio','audio/flac',['flac'],[0x66,0x4C,0x61,0x43]],
 ['Ogg media','audio/ogg',['ogg','oga','opus','ogv'],[0x4F,0x67,0x67,0x53]],
 ['MIDI','audio/midi',['mid','midi'],[0x4D,0x54,0x68,0x64]],
 ['WebAssembly','application/wasm',['wasm'],[0,0x61,0x73,0x6D]],
 ['SQLite database','application/vnd.sqlite3',['sqlite','db','sqlite3'],[...TE.encode('SQLite format 3\0')]],
 ['Windows executable (PE)','application/vnd.microsoft.portable-executable',['exe','dll'],[0x4D,0x5A]],
 ['ELF executable','application/x-elf',['elf','so','o'],[0x7F,0x45,0x4C,0x46]],
 ['Java class','application/java-vm',['class'],[0xCA,0xFE,0xBA,0xBE]],
 ['Mach-O binary','application/x-mach-binary',[''],[0xFE,0xED,0xFA,0xCE]],
 ['Mach-O binary','application/x-mach-binary',[''],[0xCF,0xFA,0xED,0xFE]],
 ['PostScript','application/postscript',['ps','eps'],[0x25,0x21]],
 ['RTF document','application/rtf',['rtf'],[0x7B,0x5C,0x72,0x74,0x66]],
 ['Parquet data','application/vnd.apache.parquet',['parquet'],[...TE.encode('PAR1')]],
];
function detectType(b,name){const head=hexOf(b.subarray(0,16));
 const riff=s=>b.length>=12&&TD.decode(b.subarray(0,4))==='RIFF'&&TD.decode(b.subarray(8,12))===s;
 if(riff('WEBP'))return{label:'WebP image',mime:'image/webp',exts:['webp'],magic:head};
 if(riff('WAVE'))return{label:'WAV audio',mime:'audio/wav',exts:['wav'],magic:head};
 if(riff('AVI '))return{label:'AVI video',mime:'video/x-msvideo',exts:['avi'],magic:head};
 if(b.length>=12&&TD.decode(b.subarray(4,8))==='ftyp'){const brand=TD.decode(b.subarray(8,12)).trim();
  const audio=['M4A','M4B'].includes(brand),heic=['heic','heix','mif1','hevc'].includes(brand),avif=['avif','avis'].includes(brand);
  return{label:heic?'HEIC image':avif?'AVIF image':audio?'M4A audio':brand.startsWith('qt')?'QuickTime video':'MP4 video',
   mime:heic?'image/heic':avif?'image/avif':audio?'audio/mp4':brand.startsWith('qt')?'video/quicktime':'video/mp4',
   exts:heic?['heic','heif']:avif?['avif']:audio?['m4a']:['mp4','mov','m4v'],magic:head,extra:'ftyp '+brand};}
 if(b.length>=4&&b[0]===0x1A&&b[1]===0x45&&b[2]===0xDF&&b[3]===0xA3)
  return{label:'Matroska / WebM',mime:'video/x-matroska',exts:['mkv','webm'],magic:head};
 for(const[label,mime,exts,sig]of SIGS)
  if(sig.length<=b.length&&sig.every((x,i)=>b[i]===x))return{label,mime,exts,magic:head};
 /* text heuristics */
 const sample=b.subarray(0,4096);let printable=0;
 for(const x of sample)if(x===9||x===10||x===13||(x>=32&&x!==127))printable++;
 const ratio=sample.length?printable/sample.length:0;
 if(sample.length&&ratio>0.95){const txt=TD.decode(sample).trimStart();
  if(/^<!doctype html|^<html/i.test(txt))return{label:'HTML document',mime:'text/html',exts:['html','htm'],magic:head};
  if(/^<svg[\s>]/i.test(txt)||(/^<\?xml/.test(txt)&&txt.includes('<svg')))return{label:'SVG image',mime:'image/svg+xml',exts:['svg'],magic:head};
  if(/^<\?xml/.test(txt))return{label:'XML document',mime:'application/xml',exts:['xml'],magic:head};
  if(/^[[{]/.test(txt))return{label:'JSON text',mime:'application/json',exts:['json'],magic:head};
  return{label:fa('متن ساده','Plain text'),mime:'text/plain',exts:['txt','md','csv','log','js','py','css'],magic:head};}
 return{label:fa('ناشناخته (باینری)','Unknown (binary)'),mime:'application/octet-stream',exts:[],magic:head};}
const catOf=(name,mime)=>{const e=extOf(name);
 if((mime||'').startsWith('image/')||['jpg','jpeg','png','gif','webp','bmp','svg','heic','avif','ico','tif','tiff'].includes(e))return fa('عکس','Images');
 if((mime||'').startsWith('video/')||['mp4','mov','mkv','webm','avi'].includes(e))return fa('ویدیو','Video');
 if((mime||'').startsWith('audio/')||['mp3','wav','flac','ogg','m4a','opus'].includes(e))return fa('صدا','Audio');
 if(['pdf','doc','docx','xls','xlsx','ppt','pptx','odt','rtf','txt','md'].includes(e))return fa('سند','Documents');
 if(['zip','rar','7z','gz','bz2','xz','tar','zst'].includes(e))return fa('آرشیو','Archives');
 if(['js','ts','py','java','c','cpp','h','css','html','json','xml','sh','php','go','rs'].includes(e))return fa('کد','Code');
 return fa('دیگر','Other');};

/* ================= EXIF parse + strip (JPEG / PNG / WebP) ================= */
function parseExif(buf){const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),out=[];
 const push=(k,val)=>{if(val!==''&&val!=null)out.push([k,String(val)]);};
 if(b.length>4&&v.getUint16(0)===0xFFD8){let o=2;
  while(o+4<=b.length){const marker=v.getUint16(o);if((marker&0xFF00)!==0xFF00)break;
   if(marker===0xFFDA)break;const len=v.getUint16(o+2);
   if(marker===0xFFE1&&o+10<=b.length&&TD.decode(b.subarray(o+4,o+10))==='Exif\0\0'){
    const t0=o+10,le=v.getUint16(t0)===0x4949,g16=x=>v.getUint16(x,le),g32=x=>v.getUint32(x,le);
    const TAGS={0x010F:'Make',0x0110:'Model',0x0132:'DateTime',0x0112:'Orientation',0x0100:'Width',0x0101:'Height',
     0x013B:'Artist',0x010E:'Description',0x0131:'Software',0x829A:'ExposureTime',0x829D:'FNumber',0x8827:'ISO',
     0x920A:'FocalLength',0x9003:'DateTimeOriginal',0x9004:'DateTimeDigitized',0xA002:'PixelX',0xA003:'PixelY',
     0x9209:'Flash',0xA405:'FocalLength35mm',0x9286:'UserComment'};
    const GPS={1:'GPSLatRef',2:'GPSLatitude',3:'GPSLonRef',4:'GPSLongitude',5:'GPSAltRef',6:'GPSAltitude'};
    const sizes={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8};
    const readVal=(type,cnt,at)=>{const p=cnt*(sizes[type]||1)<=4?at:t0+g32(at);
     if(p<0||p>=b.length)return null;
     if(type===2)return TD.decode(b.subarray(p,p+cnt)).replace(/\0.*$/,'').trim();
     if(type===3)return g16(p);if(type===4)return g32(p);if(type===9)return v.getInt32(p,le);
     if(type===5||type===10){const vals=[];for(let i=0;i<cnt;i++){const n=type===5?g32(p+i*8):v.getInt32(p+i*8,le),
       d=type===5?g32(p+i*8+4):v.getInt32(p+i*8+4,le);vals.push(d?n/d:0);}
      return cnt===1?vals[0].toFixed(4).replace(/\.?0+$/,''):vals;}
     if(type===1||type===7)return cnt===1?b[p]:[...b.subarray(p,p+Math.min(cnt,32))].join(' ');
     return null;};
    const readIFD=(off,tagMap,prefix)=>{const subs={};if(off<0||off+2>b.length)return subs;
     const n=g16(off);for(let i=0;i<n;i++){const e=off+2+i*12;if(e+12>b.length)break;
      const tag=g16(e),type=g16(e+2),cnt=g32(e+4);
      if(tag===0x8769)subs.exif=t0+g32(e+8);else if(tag===0x8825)subs.gps=t0+g32(e+8);
      else if(tagMap[tag]){const val=readVal(type,cnt,e+8);
       if(Array.isArray(val))push(prefix+tagMap[tag],val.map(x=>x.toFixed(4)).join(', '));
       else push(prefix+tagMap[tag],val);}}
     return subs;};
    try{const s1=readIFD(t0+g32(t0+4),TAGS,'');
     if(s1.exif)readIFD(s1.exif,TAGS,'');
     if(s1.gps){const g={};const off=s1.gps,n=g16(off);
      for(let i=0;i<n;i++){const e=off+2+i*12,tag=g16(e);
       if(GPS[tag])g[GPS[tag]]=readVal(g16(e+2),g32(e+4),e+8);}
      const dms=a=>Array.isArray(a)?a[0]+a[1]/60+a[2]/3600:null;
      const lat=dms(g.GPSLatitude),lon=dms(g.GPSLongitude);
      if(lat!=null)push('GPS',`${(g.GPSLatRef==='S'?-lat:lat).toFixed(6)}, ${(g.GPSLonRef==='W'?-lon:lon).toFixed(6)}`);
      if(g.GPSAltitude!=null)push('GPSAltitude',g.GPSAltitude+' m');}
    }catch(e){/* partial EXIF */}
    return out;}
   o+=2+len;}
  return out;}
 if(b.length>8&&hexOf(b.subarray(0,8))==='89504e470d0a1a0a'){let o=8;
  while(o+12<=b.length){const len=v.getUint32(o),kind=TD.decode(b.subarray(o+4,o+8));
   if(kind==='tEXt'||kind==='iTXt'||kind==='zTXt'){
    const data=b.subarray(o+8,o+8+len),z=data.indexOf(0);
    push('PNG '+kind,(z>0?TD.decode(data.subarray(0,z)):'')+(kind==='zTXt'?' (compressed)':': '+TD.decode(data.subarray(z+1,z+1+200))));}
   if(kind==='eXIf')push('PNG eXIf',fa('داده EXIF هست','EXIF data present')+` (${fmt(len)})`);
   if(kind==='tIME'&&len>=7)push('PNG tIME',`${v.getUint16(o+8)}-${b[o+10]}-${b[o+11]}`);
   if(kind==='IEND')break;o+=12+len;}
  return out;}
 if(b.length>12&&TD.decode(b.subarray(0,4))==='RIFF'&&TD.decode(b.subarray(8,12))==='WEBP'){let o=12;
  while(o+8<=b.length){const kind=TD.decode(b.subarray(o,o+4)),len=v.getUint32(o+4,true);
   if(kind==='EXIF')push('WebP EXIF',fa('داده EXIF هست','EXIF data present')+` (${fmt(len)})`);
   if(kind==='XMP ')push('WebP XMP',TD.decode(b.subarray(o+8,o+8+Math.min(len,300))));
   o+=8+len+(len%2);}
  return out;}
 return out;}
function stripMeta(buf){const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(b.length>4&&v.getUint16(0)===0xFFD8){const parts=[b.subarray(0,2)];let o=2,removed=[];
  while(o+4<=b.length){const marker=v.getUint16(o);
   if(marker===0xFFDA){parts.push(b.subarray(o));o=b.length;break;}
   const len=v.getUint16(o+2);
   /* drop APP1 (EXIF/XMP), APP13 (Photoshop IRB), APP12, COM; keep JFIF APP0 + image data */
   if([0xFFE1,0xFFED,0xFFEC,0xFFFE].includes(marker))removed.push('0x'+marker.toString(16).toUpperCase());
   else parts.push(b.subarray(o,o+2+len));
   o+=2+len;}
  const size=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(size);let p=0;
  for(const part of parts){out.set(part,p);p+=part.length;}
  return{data:out,mime:'image/jpeg',removed};}
 if(b.length>8&&hexOf(b.subarray(0,8))==='89504e470d0a1a0a'){const parts=[b.subarray(0,8)];let o=8,removed=[];
  while(o+12<=b.length){const len=v.getUint32(o),kind=TD.decode(b.subarray(o+4,o+8));
   if(['tEXt','iTXt','zTXt','eXIf','tIME'].includes(kind))removed.push(kind);
   else parts.push(b.subarray(o,o+12+len));
   o+=12+len;if(kind==='IEND')break;}
  const size=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(size);let p=0;
  for(const part of parts){out.set(part,p);p+=part.length;}
  return{data:out,mime:'image/png',removed};}
 if(b.length>12&&TD.decode(b.subarray(0,4))==='RIFF'&&TD.decode(b.subarray(8,12))==='WEBP'){
  const parts=[];let o=12,removed=[];
  while(o+8<=b.length){const kind=TD.decode(b.subarray(o,o+4)),len=v.getUint32(o+4,true);
   const total=8+len+(len%2);
   if(kind==='EXIF'||kind==='XMP ')removed.push(kind.trim());
   else parts.push(b.subarray(o,o+total));
   o+=total;}
  const body=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(12+body);
  out.set(TE.encode('RIFF'),0);new DataView(out.buffer).setUint32(4,4+body,true);
  out.set(TE.encode('WEBP'),8);let p=12;
  for(const part of parts){out.set(part,p);p+=part.length;}
  return{data:out,mime:'image/webp',removed};}
 return null;}

/* ================= AES-GCM container (ANJ1) =================
   Layout: "ANJ1" | salt(16) | iv(12) | AES-256-GCM ciphertext.
   Plaintext: nameLen(u32be) | name utf8 | payload. Key: PBKDF2-SHA256, 210k. */
const ANJ_ITER=210000;
async function anjKey(password,salt){const base=await crypto.subtle.importKey('raw',TE.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ANJ_ITER,hash:'SHA-256'},base,
  {name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function anjEncrypt(payload,name,password){const salt=randBytes(16),iv=randBytes(12);
 const nameB=TE.encode(name||''),plain=new Uint8Array(4+nameB.length+payload.length);
 new DataView(plain.buffer).setUint32(0,nameB.length);plain.set(nameB,4);plain.set(payload,4+nameB.length);
 const key=await anjKey(password,salt);
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain));
 const out=new Uint8Array(4+16+12+ct.length);
 out.set(TE.encode('ANJ1'),0);out.set(salt,4);out.set(iv,20);out.set(ct,32);return out;}
async function anjDecrypt(data,password){
 if(data.length<33||TD.decode(data.subarray(0,4))!=='ANJ1')
  throw new Error(fa('این فایل با ابزار رمزنگاری انجامینو ساخته نشده (هدر ANJ1 نداره).','Not an Anjamino-encrypted file (no ANJ1 header).'));
 const key=await anjKey(password,data.subarray(4,20));
 let plain;try{plain=new Uint8Array(await crypto.subtle.decrypt(
   {name:'AES-GCM',iv:data.subarray(20,32)},key,data.subarray(32)));}
 catch(e){throw new Error(fa('رمز اشتباهه یا فایل خراب شده.','Wrong password or corrupted file.'));}
 const nlen=new DataView(plain.buffer,plain.byteOffset).getUint32(0);
 return{name:TD.decode(plain.subarray(4,4+nlen)),data:plain.subarray(4+nlen)};}
const pwStrength=p=>{let pool=0;if(/[a-z]/.test(p))pool+=26;if(/[A-Z]/.test(p))pool+=26;
 if(/\d/.test(p))pool+=10;if(/[^a-zA-Z0-9]/.test(p))pool+=33;
 const bits=p.length&&pool?Math.round(p.length*Math.log2(pool)):0;
 return{bits,label:bits<40?fa('ضعیف','Weak'):bits<65?fa('متوسط','Fair'):bits<100?fa('قوی','Strong'):fa('خیلی قوی','Very strong')};};

/* ================= FILE TOOLS ================= */
const fileCat=()=>fa('فایل','File tools'), privCat=()=>fa('امنیت و حریم','Privacy & security');
function fileListHtml(files,extra){return files.map((f,i)=>`<div class="jk-card"><span style="flex:1;min-width:0"><b dir="auto">${esc(relOf(f))}</b><br><small>${fmt(f.size)}${extra?extra(f,i):''}</small></span><button class="jk-btn ghost" data-rm="${i}">✕</button></div>`).join('');}

/* ---------- batch-images ---------- */
function batchImages(body,tool){
 let files=[],results=[],format='jpeg',quality=82,maxW=1920;
 const ui=shell(body,tool,fileCat(),fa('چند عکس رو با هم تغییر اندازه بده، تبدیل کن و فشرده کن؛ خروجی ZIP.','Resize, convert and compress many images at once; download as ZIP.'),
  railBtns([['batch','🖼',fa('دسته‌ای','Batch')]],'batch'),
  `<h3>${fa('فرمت خروجی','Output format')}</h3>${seg([['jpeg','JPEG'],['png','PNG'],['webp','WebP']],'jpeg','fmt')}
   ${slider(fa('حداکثر عرض','Max width'),320,3840,1920,'px','maxw')}
   ${slider(fa('کیفیت','Quality'),30,100,82,'%','q')}
   <button class="jk-btn block primary" data-run>▶ ${fa('انجام بده','Process')}</button>
   <button class="jk-btn block" data-zip disabled>⬇ ZIP</button>
   <p class="jk-hint">${fa('نسبت تصویر حفظ می‌شه؛ عکس کوچیک‌تر از سقف، بزرگ نمی‌شه.','Aspect ratio is kept; smaller images are never upscaled.')}</p>`,
  `<div data-area>${dropHtml('image/*',fa('عکس‌ها رو اینجا بنداز یا انتخاب کن','Drop images here or choose them'),{multi:true,ico:'🖼'})}</div><div data-list></div><div data-out></div>`);
 const list=$(body,'[data-list]'),out=$(body,'[data-out]');
 function renderList(){list.innerHTML=fileListHtml(files);
  $$(list,'[data-rm]').forEach(b=>b.onclick=()=>{files.splice(+b.dataset.rm,1);renderList();});
  setOff([$(body,'[data-run]'),$(body,'[data-act=save]'),$(body,'[data-act=export]')],!files.length);
  setOff($(body,'[data-zip]'),!results.length);
  ui.status(files.length?`${files.length} ${t().files} · ${fmt(files.reduce((a,f)=>a+f.size,0))}`:t().ready);}
 bindDrop(body,fs=>{files=files.concat(fs.filter(f=>f.type.startsWith('image/')||/\.(heic|heif|avif|bmp)$/i.test(f.name)));renderList();});
 bindSeg(body,v=>format=v,'fmt');
 bindSliders(body,(k,v)=>{if(k==='maxw')maxW=v;if(k==='q')quality=v;});
 async function loadImg(f){try{return await createImageBitmap(f,{imageOrientation:'from-image'});}
  catch(e){const url=URL.createObjectURL(f);try{const img=new Image();img.src=url;await img.decode();return img;}
   finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}}
 $(body,'[data-run]').onclick=async()=>{if(!files.length)return ui.status(fa('اول عکس انتخاب کن.','Pick images first.'));
  ui.status(t().working);results=[];out.innerHTML='';
  for(const f of files){try{const img=await loadImg(f);
    const w0=img.naturalWidth||img.width,h0=img.naturalHeight||img.height;
    const sc=Math.min(1,maxW/w0),w=Math.max(1,Math.round(w0*sc)),h=Math.max(1,Math.round(h0*sc));
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');if(format==='jpeg'){g.fillStyle='#fff';g.fillRect(0,0,w,h);}
    g.drawImage(img,0,0,w,h);if(img.close)img.close();
    const blob=await new Promise(r=>c.toBlob(r,'image/'+format,quality/100));
    if(!blob)throw new Error('encode');
    const name=baseOf(f.name)+'.'+(format==='jpeg'?'jpg':format);
    results.push({name,blob,w,h,from:f.size});
    const i=results.length-1,pct=f.size?Math.round((1-blob.size/f.size)*100):0;
    out.insertAdjacentHTML('beforeend',`<div class="jk-card"><span style="flex:1"><b dir="auto">${esc(name)}</b><br><small>${w}×${h} · ${fmt(f.size)} → ${fmt(blob.size)} (${pct>=0?'−'+pct+'%':'+'+(-pct)+'%'})</small></span><button class="jk-btn" data-dl="${i}">⬇</button></div>`);
    $(out,`[data-dl="${i}"]`).onclick=()=>dl(results[i].blob,results[i].name);
   }catch(e){out.insertAdjacentHTML('beforeend',`<div class="jk-card"><span>⚠️ <b dir="auto">${esc(f.name)}</b> — ${esc(e.message||e)}</span></div>`);}}
  setOff($(body,'[data-zip]'),!results.length);
  ui.status(`${t().done} · ${results.length}/${files.length}`);};
 async function zipAll(){if(!results.length)return ui.status(fa('اول «انجام بده» رو بزن.','Process first.'));
  dl(zipStore(await Promise.all(results.map(async r=>({name:r.name,data:new Uint8Array(await r.blob.arrayBuffer())})))),'anjamino-images.zip');}
 $(body,'[data-zip]').onclick=()=>zipAll().catch(ui.err);
 ui.onExport(zipAll);ui.onSave(()=>ui.status(t().ready));renderList();}

/* ---------- file-inspector / file-type-detector / hex shared info ---------- */
async function inspectRows(f){const b=await bytesOf(f),det=detectType(b,f.name);
 const rows=[[t().name,esc(f.name)],[t().size,`${fmt(f.size)} (${f.size.toLocaleString()} B)`],
  [fa('نوع اعلامی (MIME)','Declared MIME'),esc(f.type||'—')],
  [fa('نوع واقعی (امضای فایل)','Detected type (magic bytes)'),`<b>${esc(det.label)}</b> · <span class="mono" dir="ltr">${esc(det.mime)}</span>${det.extra?' · '+esc(det.extra):''}`],
  [fa('پسوند','Extension'),esc(extOf(f.name)||'—')+(det.exts.length?(det.exts.includes(extOf(f.name))?' ✓':' ⚠️ '+fa('با محتوا نمی‌خونه؛ انتظار: ','mismatch, expected: ')+det.exts.join('/')):'')],
  [fa('آخرین تغییر','Last modified'),esc(new Date(f.lastModified).toLocaleString(L==='fa'?'fa-IR':'en-GB'))],
  [fa('آنتروپی شانون','Shannon entropy'),entropyBits(b.subarray(0,262144)).toFixed(3)+' / 8 '+fa('بیت بر بایت','bits/byte')],
  [fa('بایت‌های اول (hex)','First bytes (hex)'),`<span class="mono" dir="ltr">${hexOf(b.subarray(0,32))}</span>`]];
 if(det.mime==='application/zip'){try{const z=zipParse(b);
   rows.push([fa('محتوای ZIP','ZIP contents'),`${z.entries.length} ${fa('ورودی','entries')} · ${fmt(z.entries.reduce((a,e)=>a+e.usize,0))} ${fa('بازشده','unpacked')}`]);}catch(e){}}
 if(det.mime.startsWith('image/')){try{const bmp=await createImageBitmap(f);
   rows.push([fa('ابعاد عکس','Image dimensions'),bmp.width+'×'+bmp.height]);bmp.close();}catch(e){}}
 const ex=parseExif(b);if(ex.length)rows.push(['EXIF',ex.map(([k,v])=>esc(k)+': '+esc(v)).join('<br>')]);
 rows.push(['SHA-256',`<span class="mono" dir="ltr" style="word-break:break-all">${await hashHex(b,'SHA-256')}</span>`]);
 return{rows,b,det};}
function fileInspector(body,tool){
 let report='';
 const sync=()=>setOff($$(body,'[data-copyreport],[data-act=save],[data-act=export]'),!report);
 const ui=shell(body,tool,fileCat(),fa('نوع واقعی، امضا، متادیتا، آنتروپی و هش هر فایلی رو ببین.','Type, signature, metadata, entropy and hash for any file.'),
  railBtns([['inspect','🔍',fa('بررسی','Inspect')]],'inspect'),
  `<button class="jk-btn block" data-copyreport>⧉ ${fa('کپی گزارش','Copy report')}</button>`,
  `<div data-area>${dropHtml('',t().drop,{ico:'🔍'})}</div><div data-out></div>`);
 bindDrop(body,async fs=>{const f=fs[0];ui.status(t().working);
  try{const{rows}=await inspectRows(f);$(body,'[data-out]').innerHTML=kv(rows);
   report=rows.map(([k,v])=>k+': '+v.replace(/<[^>]+>/g,'')).join('\n');sync();
   ui.status(`${f.name} · ${fmt(f.size)}`);}catch(e){ui.err(e);}});
 $(body,'[data-copyreport]').onclick=()=>report&&copy(report);
 ui.onExport(()=>report&&dlText(report,'anjamino-inspect.txt'));
 ui.onSave(()=>report&&copy(report));sync();}
function fileTypeDetector(body,tool){
 let report='';
 const sync=()=>setOff($$(body,'[data-act=save],[data-act=export]'),!report);
 const ui=shell(body,tool,fileCat(),fa('فایل رو از روی محتواش بشناس، نه اسمش — پسوند دروغین لو می‌ره.','Identify a file by its contents, not its name — fake extensions get caught.'),
  railBtns([['detect','🧬',fa('تشخیص','Detect')]],'detect'),
  `<p class="jk-hint">${fa('امضای بایتی (magic bytes) با پسوند مقایسه می‌شه.','Magic bytes are compared with the extension.')}</p>`,
  `<div data-area>${dropHtml('',t().dropMulti,{multi:true,ico:'🧬'})}</div><div data-out></div>`);
 bindDrop(body,async fs=>{ui.status(t().working);const rows=[];
  for(const f of fs){const b=new Uint8Array(await f.slice(0,8192).arrayBuffer());
   const det=detectType(b,f.name),e=extOf(f.name);
   const ok=!det.exts.length||det.exts.includes(e);
   rows.push({f,det,e,ok});}
  $(body,'[data-out]').innerHTML=`<div class="jk-tablewrap"><table class="jk-table"><thead><tr><th>${t().name}</th><th>${fa('پسوند','Ext')}</th><th>${fa('نوع واقعی','Detected')}</th><th>MIME</th><th></th></tr></thead><tbody>${
   rows.map(r=>`<tr><td dir="auto">${esc(r.f.name)}</td><td class="mono" dir="ltr">.${esc(r.e||'—')}</td><td>${esc(r.det.label)}</td><td class="mono" dir="ltr">${esc(r.det.mime)}</td><td>${r.ok?'✅':'⚠️'}</td></tr>`).join('')}</tbody></table></div>`;
  report=rows.map(r=>`${r.f.name}\t.${r.e}\t${r.det.label}\t${r.det.mime}\t${r.ok?'OK':'MISMATCH'}`).join('\n');sync();
  const bad=rows.filter(r=>!r.ok).length;
  ui.status(`${rows.length} ${t().files}${bad?' · ⚠️ '+bad+' '+fa('پسوند ناهماهنگ','mismatched'):''}`);});
 ui.onExport(()=>report&&dlText(report,'anjamino-types.tsv'));
 ui.onSave(()=>report&&copy(report));sync();}

/* ---------- zip-tool (extractor) + zip-browser ---------- */
function zipTool(body,tool,browse){
 let buf=null,entries=[],fileName='archive.zip',sort='name',query='';
 const ui=shell(body,tool,fileCat(),
  browse?fa('داخل ZIP رو بدون استخراج ببین و پیش‌نمایش بگیر.','Look inside a ZIP without extracting; preview entries.')
        :fa('ZIP رو باز کن و فایل‌های انتخابی رو استخراج کن.','Browse a ZIP and extract the files you pick.'),
  railBtns([['zip','📦','ZIP']],'zip'),
  browse?`<h3>${fa('مرتب‌سازی','Sort')}</h3>${seg([['name',t().name],['size',t().size]],'name','sort')}
   <p class="jk-hint">${fa('روی هر ورودی بزن تا پیش‌نمایشش بیاد (متن/عکس).','Tap an entry to preview it (text/image).')}</p>`
  :`<button class="jk-btn block" data-all>${fa('انتخاب همه','Select all')}</button>
   <button class="jk-btn block ghost" data-none>${fa('هیچ‌کدام','Select none')}</button>
   <button class="jk-btn block primary" data-extract>⬇ ${fa('استخراج انتخابی‌ها','Extract selected')}</button>
   <p class="jk-hint">${fa('روش‌های stored و deflate پشتیبانی می‌شن؛ خروجی چند فایل به‌صورت ZIP (بدون فشرده‌سازی) میاد.','Stored and deflate entries are supported; multiple files come back as a stored ZIP.')}</p>`,
  `<div data-area>${dropHtml('.zip,application/zip',fa('فایل ZIP رو اینجا بنداز یا انتخاب کن','Drop a ZIP here or choose one'),{ico:'📦'})}</div>
   <div class="jk-toolbar"><input class="jk-input" data-q placeholder="${t().search}" dir="auto"><span data-info></span></div>
   <div data-list></div><div data-preview></div>`);
 const listEl=$(body,'[data-list]'),prev=$(body,'[data-preview]');
 /* Empty state: search/sort/select/extract (+ top Save/Export) disabled
    until a ZIP loads; Extract/Export also off when nothing is selected.
    Browse mode has no export action, so its top Export stays disabled. */
 function syncEmpty(){const off=!entries.length;
  const sel=off?0:$$(listEl,'[data-sel]').filter(c=>c.checked).length;
  const set=(e,d)=>{if(e){e.disabled=d;e.style.opacity=d?'.45':'';
   e.style.cursor=d?'not-allowed':'';}};
  $$(body,'[data-q],[data-all],[data-none],[data-seg],[data-act=save]')
   .forEach(e=>set(e,off));
  set($(body,'[data-extract]'),!sel);
  set($(body,'[data-act=export]'),browse||!sel);}
 function visible(){let list=entries.map((e,i)=>[e,i]).filter(([e])=>!query||e.name.toLowerCase().includes(query));
  if(browse)list.sort((a,b)=>sort==='size'?b[0].usize-a[0].usize:a[0].name.localeCompare(b[0].name));
  return list;}
 function render(){const list=visible();
  $(body,'[data-info]').textContent=entries.length?`${list.length}/${entries.length} · ${fmt(entries.reduce((a,e)=>a+e.usize,0))}`:'';
  listEl.innerHTML=list.map(([e,i])=>browse
   ?`<button class="jk-card" data-entry="${i}"><span style="flex:1;min-width:0"><b dir="auto">${e.dir?'📁':'📄'} ${esc(e.name)}</b><br><small>${fmt(e.usize)} · ${methodName(e.method)} · ${esc(e.when.toLocaleDateString(L==='fa'?'fa-IR':'en-GB'))}</small></span></button>`
   :`<label class="jk-card"><input type="checkbox" data-sel="${i}" ${e.dir?'disabled':'checked'}><span style="flex:1;min-width:0"><b dir="auto">${e.dir?'📁':'📄'} ${esc(e.name)}</b><br><small>${fmt(e.csize)} → ${fmt(e.usize)} · ${methodName(e.method)}${e.usize?' · '+Math.round((1-e.csize/e.usize)*100)+'%':''}</small></span></label>`).join('')
   ||(entries.length?`<p class="jk-hint">${fa('چیزی پیدا نشد.','Nothing found.')}</p>`:'');
  if(browse)$$ (listEl,'[data-entry]').forEach(b=>b.onclick=()=>preview(entries[+b.dataset.entry]));
  syncEmpty();}
 async function preview(e){prev.innerHTML='';if(e.dir)return;ui.status(t().working);
  try{const data=await zipExtract(buf,e),det=detectType(data,e.name);
   const head=`<h3 dir="auto">${esc(e.name)}</h3><p class="jk-hint">${esc(det.label)} · ${fmt(data.length)}</p>`;
   if(det.mime.startsWith('image/')){const url=URL.createObjectURL(new Blob([data],{type:det.mime}));
    prev.innerHTML=head+`<img src="${url}" alt="" style="max-width:100%;border-radius:12px">`;}
   else if(det.mime.startsWith('text/')||det.mime==='application/json')
    prev.innerHTML=head+`<div class="jk-out mono" dir="ltr">${esc(TD.decode(data.subarray(0,20000)))}</div>`;
   else prev.innerHTML=head+`<p class="jk-hint">${fa('پیش‌نمایش نداره؛ دانلودش کن.','No preview for this type; download it.')}</p>`;
   prev.insertAdjacentHTML('beforeend',`<button class="jk-btn" data-dlentry>⬇ ${t().download}</button>`);
   $(prev,'[data-dlentry]').onclick=()=>dl(new Blob([data],{type:det.mime}),e.name.split('/').pop());
   ui.status(e.name);
  }catch(err){ui.err(err);}}
 bindDrop(body,async fs=>{const f=fs[0];fileName=f.name;ui.status(t().working);
  try{buf=await bytesOf(f);entries=zipParse(buf).entries;prev.innerHTML='';render();
   ui.status(`${f.name} · ${entries.length} ${fa('ورودی','entries')}`);}
  catch(e){buf=null;entries=[];prev.innerHTML='';render();ui.err(e);}});
 $(body,'[data-q]').oninput=e=>{query=e.target.value.toLowerCase();render();};
 listEl.onchange=syncEmpty;
 if(browse)bindSeg(body,v=>{sort=v;render();},'sort');
 else{$(body,'[data-all]').onclick=()=>{$$(listEl,'[data-sel]').forEach(c=>c.checked=true);syncEmpty();};
  $(body,'[data-none]').onclick=()=>{$$(listEl,'[data-sel]').forEach(c=>c.checked=false);syncEmpty();};
  async function extract(){const sel=$$(listEl,'[data-sel]').filter(c=>c.checked).map(c=>entries[+c.dataset.sel]);
   if(!sel.length)return ui.status(fa('چیزی انتخاب نشده.','Nothing selected.'));
   ui.status(t().working);const out=[];let failed=0;
   for(const e of sel){try{out.push({name:e.name,data:await zipExtract(buf,e),date:e.when});}catch(err){failed++;}}
   if(out.length===1)dl(new Blob([out[0].data]),out[0].name.split('/').pop());
   else if(out.length)dl(zipStore(out),baseOf(fileName)+'-extracted.zip');
   ui.status(`${t().done} · ${out.length}${failed?' · ⚠️ '+failed+' '+fa('نشد','failed'):''}`);}
  $(body,'[data-extract]').onclick=()=>extract().catch(ui.err);
  ui.onExport(extract);}
 ui.onSave(()=>ui.status(entries.length?entries.length+' '+fa('ورودی','entries'):t().ready));
 render();}

/* ---------- zip-create ---------- */
function zipCreate(body,tool){
 let files=[];
 const ui=shell(body,tool,fileCat(),fa('فایل و پوشه‌ها رو توی یه ZIP ببند؛ مسیر پوشه حفظ می‌شه.','Bundle files and folders into a ZIP; folder paths are kept.'),
  railBtns([['zip','📦','ZIP']],'zip'),
  `${field('zipname',fa('نام آرشیو','Archive name'),'anjamino.zip')}
   <button class="jk-btn block primary" data-make>⬇ ${fa('ساخت ZIP','Create ZIP')}</button>
   <p class="jk-hint">${fa('ZIP با روش stored ساخته می‌شه (بدون فشرده‌سازی)؛ حجم خروجی ≈ مجموع فایل‌ها.','Created with the stored method (no compression); output ≈ total input size.')}</p>`,
  `<div data-area>${dropHtml('',t().dropMulti,{multi:true,folder:true,ico:'📦'})}</div><div data-list></div>`);
 const list=$(body,'[data-list]');
 function render(){list.innerHTML=fileListHtml(files);
  $$(list,'[data-rm]').forEach(b=>b.onclick=()=>{files.splice(+b.dataset.rm,1);render();});
  /* Empty state: Create + top Save/Export disabled until files are picked
     (archive name stays editable so it can be preset). */
  $$(body,'[data-make],[data-act=save],[data-act=export]').forEach(e=>{
   e.disabled=!files.length;e.style.opacity=files.length?'':'.45';
   e.style.cursor=files.length?'':'not-allowed';});
  ui.status(files.length?`${files.length} ${t().files} · ${fmt(files.reduce((a,f)=>a+f.size,0))}`:t().ready);}
 bindDrop(body,fs=>{files=files.concat(fs);render();});
 async function make(){if(!files.length)return ui.status(fa('اول فایل انتخاب کن.','Pick files first.'));
  ui.status(t().working);
  const seen={},entries=[];
  for(const f of files){let name=relOf(f);
   if(seen[name]){const n=++seen[name];name=baseOf(name)+'-'+n+(extOf(name)?'.'+extOf(name):'');}
   else seen[name]=1;
   entries.push({name,data:await bytesOf(f),date:new Date(f.lastModified)});}
  const zn=($(body,'[data-field=zipname]').value.trim()||'anjamino.zip').replace(/\.zip$/i,'')+'.zip';
  dl(zipStore(entries),zn);ui.status(`${t().done} · ${zn} · ${entries.length} ${t().files}`);}
 $(body,'[data-make]').onclick=()=>make().catch(ui.err);
 ui.onExport(make);ui.onSave(()=>ui.status(files.length+' '+t().files));render();}

/* ---------- file-size-analyzer / folder-inspector ---------- */
function sizeAnalyzer(body,tool,folder){
 let report='';
 const sync=()=>setOff($$(body,'[data-copyreport],[data-act=save],[data-act=export]'),!report);
 const ui=shell(body,tool,fileCat(),
  folder?fa('نمای کلی پوشه: تعداد و حجم بر اساس نوع، بزرگ‌ترین‌ها و بازه تاریخ.','Folder overview: counts and sizes by type, largest files, date range.')
        :fa('ببین چی فضای پوشه رو گرفته: بزرگ‌ترین فایل‌ها و سهم هر پسوند.','See what takes up space: largest files and share by extension.'),
  railBtns([[folder?'folder':'size',folder?'📁':'📊',folder?fa('پوشه','Folder'):fa('حجم','Sizes')]],folder?'folder':'size'),
  `<button class="jk-btn block" data-copyreport>⧉ ${fa('کپی گزارش','Copy report')}</button>`,
  `<div data-area>${dropHtml('',t().dropMulti,{multi:true,folder:true,ico:folder?'📁':'📊'})}</div><div data-out></div>`);
 bindDrop(body,fs=>{const total=fs.reduce((a,f)=>a+f.size,0);
  const byExt={},byCat={},byTop={};
  for(const f of fs){const e=extOf(f.name)||'—';
   (byExt[e]=byExt[e]||{n:0,size:0}).n++;byExt[e].size+=f.size;
   const c=catOf(f.name,f.type);(byCat[c]=byCat[c]||{n:0,size:0}).n++;byCat[c].size+=f.size;
   const top=relOf(f).split('/')[0];if(relOf(f).includes('/'))(byTop[top]=byTop[top]||{n:0,size:0}).n++,byTop[top].size+=f.size;}
  const sorted=[...fs].sort((a,b)=>b.size-a.size);
  const sizes=sorted.map(f=>f.size),median=sizes.length?sizes[Math.floor(sizes.length/2)]:0;
  const dates=fs.map(f=>f.lastModified).filter(Boolean);
  const extRows=Object.entries(byExt).sort((a,b)=>b[1].size-a[1].size);
  const catRows=Object.entries(byCat).sort((a,b)=>b[1].size-a[1].size);
  const topRows=Object.entries(byTop).sort((a,b)=>b[1].size-a[1].size);
  let html=kv([[t().count,fs.length+' '+t().files],[t().total,fmt(total)],
   [fa('میانگین / میانه','Average / median'),fmt(fs.length?total/fs.length:0)+' / '+fmt(median)],
   ...(dates.length?[[fa('بازه تاریخ','Date range'),
     esc(new Date(Math.min(...dates)).toLocaleDateString(L==='fa'?'fa-IR':'en-GB'))+' ← '+
     esc(new Date(Math.max(...dates)).toLocaleDateString(L==='fa'?'fa-IR':'en-GB'))]]:[])]);
  if(folder){html+=`<h3>${fa('بر اساس نوع','By type')}</h3>`+catRows.map(([c,v])=>bar(`${c} (${v.n})`,v.size,total,fmt(v.size))).join('');
   if(topRows.length)html+=`<h3>${fa('زیرپوشه‌ها','Subfolders')}</h3>`+topRows.slice(0,15).map(([c,v])=>bar(`📁 ${c} (${v.n})`,v.size,total,fmt(v.size))).join('');}
  html+=`<h3>${fa('سهم پسوندها','Share by extension')}</h3>`+extRows.slice(0,15).map(([e,v])=>bar(`.${e} (${v.n})`,v.size,total,fmt(v.size)+' · '+(total?Math.round(v.size/total*100):0)+'%')).join('');
  html+=`<h3>${fa('بزرگ‌ترین فایل‌ها','Largest files')}</h3><div class="jk-tablewrap"><table class="jk-table"><tbody>${
   sorted.slice(0,20).map(f=>`<tr><td dir="auto" style="white-space:normal">${esc(relOf(f))}</td><td>${fmt(f.size)}</td><td>${total?(f.size/total*100).toFixed(1):0}%</td></tr>`).join('')}</tbody></table></div>`;
  $(body,'[data-out]').innerHTML=html;
  report=[`${fs.length} files · ${fmt(total)}`,...extRows.map(([e,v])=>`.${e}\t${v.n}\t${fmt(v.size)}`),
   '',...sorted.slice(0,20).map(f=>`${relOf(f)}\t${fmt(f.size)}`)].join('\n');
  sync();ui.status(`${fs.length} ${t().files} · ${fmt(total)}`);});
 $(body,'[data-copyreport]').onclick=()=>report&&copy(report);
 ui.onExport(()=>report&&dlText(report,'anjamino-sizes.txt'));
 ui.onSave(()=>report&&copy(report));sync();}

/* ---------- batch-rename ---------- */
function batchRename(body,tool){
 let files=[],caseMode='keep';
 const ui=shell(body,tool,fileCat(),fa('با الگو اسم همه فایل‌ها رو عوض کن و ZIP دانلود کن.','Rename many files with a pattern, then download as ZIP.'),
  railBtns([['rename','✏️',fa('تغییر نام','Rename')]],'rename'),
  `${field('pattern',fa('الگو','Pattern'),'file-{n}')}
   <p class="jk-hint mono" dir="ltr">{name} {n} {ext} {date}</p>
   ${field('start',fa('شروع شماره','Start at'),'1','number')}
   ${field('pad',fa('رقم‌های شماره (پدینگ)','Number padding'),'3','number')}
   ${field('find',fa('یافتن در نام','Find in name'),'')}
   ${field('replace',fa('جایگزین','Replace with'),'')}
   <h3>${fa('حروف','Case')}</h3>${seg([['keep',fa('همون','Keep')],['lower','abc'],['upper','ABC'],['title','Abc']],'keep','case')}
   <button class="jk-btn block primary" data-make>⬇ ZIP</button>`,
  `<div data-area>${dropHtml('',t().dropMulti,{multi:true,folder:true,ico:'✏️'})}</div><div data-out></div>`);
 const out=$(body,'[data-out]');
 function newNames(){const pat=$(body,'[data-field=pattern]').value||'{name}';
  const start=parseInt($(body,'[data-field=start]').value)||1;
  const pad=Math.max(0,Math.min(10,parseInt($(body,'[data-field=pad]').value)||0));
  const find=$(body,'[data-field=find]').value,rep=$(body,'[data-field=replace]').value;
  const seen={};
  return files.map((f,i)=>{const e=extOf(f.name);
   let base=pat.replace(/\{name\}/g,baseOf(f.name))
    .replace(/\{n\}/g,String(start+i).padStart(pad,'0'))
    .replace(/\{ext\}/g,e)
    .replace(/\{date\}/g,new Date(f.lastModified).toISOString().slice(0,10));
   if(find)base=base.split(find).join(rep);
   if(caseMode==='lower')base=base.toLowerCase();
   if(caseMode==='upper')base=base.toUpperCase();
   if(caseMode==='title')base=base.replace(/\b\w/g,c=>c.toUpperCase());
   base=base.replace(/[\\/:*?"<>|]/g,'-').trim()||'file';
   let name=pat.includes('{ext}')||!e?base:base+'.'+e;
   if(seen[name.toLowerCase()]){const n=++seen[name.toLowerCase()];
    name=baseOf(name)+'-'+n+(extOf(name)?'.'+extOf(name):'');}
   else seen[name.toLowerCase()]=1;
   const dir=relOf(f).includes('/')?relOf(f).split('/').slice(0,-1).join('/')+'/':'';
   return dir+name;});}
 function render(){setOff($$(body,'[data-make],[data-act=save],[data-act=export]'),!files.length);
  if(!files.length){out.innerHTML='';ui.status(t().ready);return;}
  const names=newNames();
  out.innerHTML=`<div class="jk-tablewrap"><table class="jk-table"><thead><tr><th>${fa('قبل','Before')}</th><th>${fa('بعد','After')}</th></tr></thead><tbody>${
   files.slice(0,100).map((f,i)=>`<tr><td dir="auto">${esc(relOf(f))}</td><td dir="auto"><b>${esc(names[i])}</b></td></tr>`).join('')}</tbody></table></div>`;
  ui.status(files.length+' '+t().files);}
 bindDrop(body,fs=>{files=files.concat(fs);render();});
 $$ (body,'[data-field]').forEach(i=>i.oninput=render);
 bindSeg(body,v=>{caseMode=v;render();},'case');
 async function make(){if(!files.length)return ui.status(fa('اول فایل انتخاب کن.','Pick files first.'));
  ui.status(t().working);const names=newNames(),entries=[];
  for(let i=0;i<files.length;i++)entries.push({name:names[i],data:await bytesOf(files[i]),date:new Date(files[i].lastModified)});
  dl(zipStore(entries),'anjamino-renamed.zip');ui.status(t().done+' · '+files.length);}
 $(body,'[data-make]').onclick=()=>make().catch(ui.err);
 ui.onExport(make);ui.onSave(render);render();}

/* ---------- duplicate-files ---------- */
function duplicateFiles(body,tool){
 let uniques=[],report='';
 const ui=shell(body,tool,fileCat(),fa('فایل‌های یکسان رو با هش محتوا پیدا کن؛ اسم مهم نیست.','Find identical files by content hash, whatever their names.'),
  railBtns([['dup','👯',fa('تکراری‌ها','Duplicates')]],'dup'),
  `<button class="jk-btn block" data-zipunique disabled>⬇ ${fa('ZIP بدون تکراری‌ها','ZIP without duplicates')}</button>
   <p class="jk-hint">${fa('اول بر اساس حجم گروه‌بندی می‌شه، بعد SHA-256 گرفته می‌شه.','Grouped by size first, then SHA-256.')}</p>`,
  `<div data-area>${dropHtml('',t().dropMulti,{multi:true,folder:true,ico:'👯'})}</div><div data-out></div>`);
 bindDrop(body,async fs=>{ui.status(t().working);
  const bySize={};for(const f of fs)(bySize[f.size]=bySize[f.size]||[]).push(f);
  const groups=[];uniques=[];
  for(const group of Object.values(bySize)){
   if(group.length===1){uniques.push(group[0]);continue;}
   const byHash={};
   for(const f of group){const h=await hashHex(await f.arrayBuffer(),'SHA-256');
    (byHash[h]=byHash[h]||[]).push(f);}
   for(const[h,g]of Object.entries(byHash)){uniques.push(g[0]);
    if(g.length>1)groups.push({hash:h,files:g});}}
  groups.sort((a,b)=>b.files[0].size*(b.files.length-1)-a.files[0].size*(a.files.length-1));
  const wasted=groups.reduce((a,g)=>a+g.files[0].size*(g.files.length-1),0);
  $(body,'[data-out]').innerHTML=groups.length?groups.map(g=>
   `<div class="jk-card" style="display:block"><b>${g.files.length} × ${fmt(g.files[0].size)}</b>
    <small class="mono" dir="ltr"> sha256:${g.hash.slice(0,16)}…</small>
    ${g.files.map((f,i)=>`<div dir="auto">${i===0?'✅':'🗑'} ${esc(relOf(f))}</div>`).join('')}</div>`).join('')
   :`<p class="jk-hint">✅ ${fa('هیچ تکراری پیدا نشد.','No duplicates found.')}</p>`;
  report=groups.map(g=>g.files.map(f=>relOf(f)).join('\n')+'\nsha256:'+g.hash).join('\n\n');
  setOff($(body,'[data-zipunique]'),!uniques.length);
  setOff($$(body,'[data-act=export]'),!uniques.length);
  setOff($$(body,'[data-act=save]'),!report);
  ui.status(`${fs.length} ${t().files} · ${groups.length} ${fa('گروه تکراری','duplicate groups')} · ${fmt(wasted)} ${fa('اضافه','wasted')}`);});
 async function zipUnique(){if(!uniques.length)return;
  dl(zipStore(await Promise.all(uniques.map(async f=>({name:relOf(f),data:await bytesOf(f),date:new Date(f.lastModified)})))),'anjamino-unique.zip');}
 $(body,'[data-zipunique]').onclick=()=>zipUnique().catch(ui.err);
 ui.onExport(zipUnique);
 ui.onSave(()=>report&&dlText(report,'anjamino-duplicates.txt'));
 setOff($$(body,'[data-zipunique],[data-act=save],[data-act=export]'),true);}

/* ---------- file-compare ---------- */
function fileCompare(body,tool){
 let A=null,B=null,report='';
 const ui=shell(body,tool,fileCat(),fa('دو فایل رو بایت‌به‌بایت مقایسه کن.','Check whether two files are byte-for-byte identical.'),
  railBtns([['cmp','⚖️',fa('مقایسه','Compare')]],'cmp'),
  `<button class="jk-btn block primary" data-run>⚖️ ${fa('مقایسه کن','Compare')}</button>`,
  `<div class="jk-grid2"><div>${dropHtml('',fa('فایل اول (A)','First file (A)'),{id:'a',ico:'🅰'})}<p class="jk-hint" data-namea></p></div>
   <div>${dropHtml('',fa('فایل دوم (B)','Second file (B)'),{id:'b',ico:'🅱'})}<p class="jk-hint" data-nameb></p></div></div>
   <div data-out></div>`);
 const sync=()=>{setOff($(body,'[data-run]'),!(A&&B));
  setOff($$(body,'[data-act=save],[data-act=export]'),!report);};
 bindDrop(body,fs=>{A=fs[0];$(body,'[data-namea]').textContent=A.name+' · '+fmt(A.size);sync();},{id:'a'});
 bindDrop(body,fs=>{B=fs[0];$(body,'[data-nameb]').textContent=B.name+' · '+fmt(B.size);sync();},{id:'b'});
 async function run(){if(!A||!B)return ui.status(fa('هر دو فایل رو انتخاب کن.','Pick both files.'));
  ui.status(t().working);
  const[a,b]=await Promise.all([bytesOf(A),bytesOf(B)]);
  const[ha,hb]=await Promise.all([hashHex(a,'SHA-256'),hashHex(b,'SHA-256')]);
  const min=Math.min(a.length,b.length);
  let firstDiff=-1,diffBytes=0,prefix=0;
  for(let i=0;i<min;i++){if(a[i]!==b[i]){if(firstDiff<0)firstDiff=i;diffBytes++;}}
  while(prefix<min&&a[prefix]===b[prefix])prefix++;
  let suffix=0;while(suffix<min-prefix&&a[a.length-1-suffix]===b[b.length-1-suffix])suffix++;
  const identical=ha===hb&&a.length===b.length;
  const rows=[[fa('نتیجه','Verdict'),identical?'✅ <b>'+fa('کاملاً یکسان','Identical')+'</b>':'❌ <b>'+fa('متفاوت','Different')+'</b>'],
   [t().size,`${fmt(a.length)} vs ${fmt(b.length)} (${a.length===b.length?fa('برابر','equal'):(a.length>b.length?'+':'−')+fmt(Math.abs(a.length-b.length))})`],
   ['SHA-256 A',`<span class="mono" dir="ltr" style="word-break:break-all">${ha}</span>`],
   ['SHA-256 B',`<span class="mono" dir="ltr" style="word-break:break-all">${hb}</span>`]];
  if(!identical){rows.push([fa('اولین تفاوت','First difference'),firstDiff>=0?fa('بایت ','byte ')+firstDiff+' (0x'+firstDiff.toString(16)+')':fa('فقط طول فرق داره','length only')]);
   rows.push([fa('بایت‌های متفاوت','Differing bytes'),diffBytes.toLocaleString()+' / '+min.toLocaleString()+' ('+(min?(diffBytes/min*100).toFixed(2):0)+'%)']);
   rows.push([fa('پیشوند/پسوند مشترک','Common prefix/suffix'),prefix.toLocaleString()+' / '+suffix.toLocaleString()+' B']);
   /* text line diff summary */
   const da=detectType(a,A.name),db=detectType(b,B.name);
   if(da.mime.startsWith('text/')&&db.mime.startsWith('text/')){
    const la=TD.decode(a).split('\n'),lb=TD.decode(b).split('\n');
    const count=arr=>{const m=new Map();for(const x of arr)m.set(x,(m.get(x)||0)+1);return m;};
    const ma=count(la),mb=count(lb);let added=0,removed=0;
    for(const[k,n]of mb)added+=Math.max(0,n-(ma.get(k)||0));
    for(const[k,n]of ma)removed+=Math.max(0,n-(mb.get(k)||0));
    rows.push([fa('تفاوت خطی (متن)','Line diff (text)'),
     `${la.length} vs ${lb.length} ${fa('خط','lines')} · <span style="color:var(--ok,#12804a)">+${added}</span> <span style="color:var(--bad,#d4291b)">−${removed}</span>`]);}}
  $(body,'[data-out]').innerHTML=kv(rows);
  report=rows.map(([k,v])=>k+': '+v.replace(/<[^>]+>/g,'')).join('\n');sync();
  ui.status(identical?'✅ '+fa('یکسان','Identical'):'❌ '+fa('متفاوت','Different'));}
 $(body,'[data-run]').onclick=()=>run().catch(ui.err);
 ui.onExport(()=>report&&dlText(report,'anjamino-compare.txt'));
 ui.onSave(()=>report&&copy(report));sync();}

/* ---------- hex-viewer ---------- */
function hexViewer(body,tool){
 let data=null,fileName='',page=0,pageSize=512,sel=-1,matches=[];
 const ui=shell(body,tool,fileCat(),fa('بایت‌های خام فایل رو به hex و ASCII ببین، جستجو کن و هر بایت رو بررسی کن.','Raw bytes in hex and ASCII, with search and a byte inspector.'),
  railBtns([['hex','🔢','Hex']],'hex'),
  `<h3>${fa('اندازه صفحه','Page size')}</h3>${seg([['256','256'],['512','512'],['1024','1024']],'512','ps')}
   ${field('goto',fa('رفتن به آفست (دهدهی یا 0x)','Go to offset (dec or 0x)'),'0')}
   <button class="jk-btn block" data-goto>${fa('برو','Go')}</button>
   ${field('search',fa('جستجو: متن یا hex مثل ff d8','Search: text or hex like ff d8'),'')}
   <button class="jk-btn block" data-search>🔍 ${fa('جستجو','Search')}</button>
   <div data-inspect></div>`,
  `<div data-area>${dropHtml('',t().drop,{ico:'🔢'})}</div>
   <div class="jk-toolbar"><button class="jk-btn" data-prev>←</button><span data-pageinfo></span><button class="jk-btn" data-next>→</button></div>
   <div class="jk-out mono" data-hex dir="ltr" style="white-space:pre;overflow:auto"></div>`);
 const hexEl=$(body,'[data-hex]');
 function sync(){const off=!data,pages=data?Math.max(1,Math.ceil(data.length/pageSize)):1;
  setOff($$(body,'[data-goto],[data-search],[data-seg],[data-act=save],[data-act=export]'),off);
  setOff($(body,'[data-prev]'),off||page<=0);
  setOff($(body,'[data-next]'),off||page>=pages-1);
  hexEl.style.display=off?'none':'';
  if(off)$(body,'[data-pageinfo]').textContent=fa('هنوز فایلی انتخاب نشده','No file chosen yet');}
 function inspect(off){const el=$(body,'[data-inspect]');if(!data||off<0||off>=data.length){el.innerHTML='';return;}
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength),x=data[off];
  const rows=[[fa('آفست','Offset'),off+' (0x'+off.toString(16)+')'],
   [fa('بایت','Byte'),'0x'+x.toString(16).padStart(2,'0')+' · '+x+' · '+x.toString(2).padStart(8,'0')],
   ['ASCII',x>=32&&x<127?esc(String.fromCharCode(x)):'—']];
  if(off+2<=data.length)rows.push(['int16 LE/BE',v.getInt16(off,true)+' / '+v.getInt16(off,false)]);
  if(off+4<=data.length){rows.push(['int32 LE/BE',v.getInt32(off,true)+' / '+v.getInt32(off,false)]);
   rows.push(['float32 LE',v.getFloat32(off,true)]);}
  el.innerHTML='<h3>'+fa('بازرس بایت','Byte inspector')+'</h3>'+kv(rows);}
 function render(){if(!data){hexEl.textContent='';sync();return;}
  const pages=Math.max(1,Math.ceil(data.length/pageSize));
  page=Math.max(0,Math.min(pages-1,page));
  const start=page*pageSize,end=Math.min(data.length,start+pageSize);
  const matchSet=new Set();for(const m of matches)for(let i=m;i<m+ (matches._len||1);i++)matchSet.add(i);
  let html='';
  for(let o=start;o<end;o+=16){html+=`<span style="opacity:.55">${o.toString(16).padStart(8,'0')}</span>  `;
   for(let i=0;i<16;i++){const p=o+i;
    if(p<end){const hl=p===sel?'background:var(--accent,#3554f5);color:#fff':matchSet.has(p)?'background:#f6dc84;color:#111':'';
     html+=`<span data-byte="${p}" style="cursor:pointer;padding:0 2px;border-radius:3px;${hl}">${data[p].toString(16).padStart(2,'0')}</span> `;}
    else html+='   ';
    if(i===7)html+=' ';}
   html+=' |';
   for(let i=0;i<16&&o+i<end;i++){const x=data[o+i];html+=esc(x>=32&&x<127?String.fromCharCode(x):'.');}
   html+='|\n';}
  hexEl.innerHTML=html;
  $$(hexEl,'[data-byte]').forEach(s=>s.onclick=()=>{sel=+s.dataset.byte;inspect(sel);render();});
  $(body,'[data-pageinfo]').textContent=`${start.toLocaleString()}–${end.toLocaleString()} / ${data.length.toLocaleString()} B · ${fa('صفحه','page')} ${page+1}/${pages}`;
  ui.status(`${fileName} · ${fmt(data.length)}${matches.length?' · '+matches.length+' '+fa('مطابقت','matches'):''}`);sync();}
 bindDrop(body,async fs=>{data=await bytesOf(fs[0]);fileName=fs[0].name;page=0;sel=-1;matches=[];inspect(-1);render();});
 bindSeg(body,v=>{pageSize=+v;render();},'ps');
 $(body,'[data-prev]').onclick=()=>{page--;render();};
 $(body,'[data-next]').onclick=()=>{page++;render();};
 $(body,'[data-goto]').onclick=()=>{const s=$(body,'[data-field=goto]').value.trim();
  const off=/^0x/i.test(s)?parseInt(s,16):parseInt(s,10);
  if(!isNaN(off)&&data){sel=off;page=Math.floor(off/pageSize);inspect(off);render();}};
 $(body,'[data-search]').onclick=()=>{if(!data)return;
  const q=$(body,'[data-field=search]').value.trim();matches=[];
  if(!q){render();return;}
  let needle;
  if(/^(0x)?[0-9a-fA-F]{2}([\s,]+[0-9a-fA-F]{2})*$/.test(q)&&/[0-9a-fA-F]/.test(q)&&q.replace(/[\s,]/g,'').length%2===0&&!/^[a-z]+$/i.test(q.replace(/[\s,]/g,'')))
   needle=new Uint8Array(q.replace(/^0x/i,'').split(/[\s,]+/).filter(Boolean).map(h=>parseInt(h,16)));
  else needle=TE.encode(q);
  matches._len=needle.length;
  outer:for(let i=0;i+needle.length<=data.length;i++){
   for(let j=0;j<needle.length;j++)if(data[i+j]!==needle[j])continue outer;
   matches.push(i);if(matches.length>=500)break;}
  if(matches.length){sel=matches[0];page=Math.floor(sel/pageSize);inspect(sel);}
  render();};
 ui.onExport(()=>{if(data)dl(new Blob([data]),fileName||'file.bin');});
 ui.onSave(()=>ui.status(fileName||t().ready));render();}

/* ================= PRIVACY & SECURITY ================= */
const localNote=()=>`<p class="jk-hint">🔒 ${fa('همه‌چیز روی همین دستگاه ساخته می‌شه؛ چیزی ارسال یا ذخیره نمی‌شه.','Everything is generated on this device; nothing is sent or stored.')}</p>`;
function genShell(body,tool,tip,right,center){
 return shell(body,tool,privCat(),tip,railBtns([['gen','🔐',fa('ساخت','Generate')]],'gen'),
  right+localNote(),center);}

/* ---------- password-generator ---------- */
function passwordGen(body,tool){
 let len=20,count=5,values=[];
 const ui=genShell(body,tool,fa('رمز قوی تصادفی با برآورد آنتروپی.','Strong random passwords with an entropy estimate.'),
  `${slider(fa('طول','Length'),6,64,20,'','len')}
   ${slider(fa('تعداد','Count'),1,20,5,'','count')}
   ${check('lower',fa('حروف کوچک','Lowercase')+' a-z',true)}${check('upper',fa('حروف بزرگ','Uppercase')+' A-Z',true)}${check('digits',fa('عددها','Digits')+' 0-9',true)}
   ${check('symbols',fa('نمادها','Symbols')+' !@#$…',true)}
   ${check('noambig',fa('حذف شبیه‌ها (l, 1, O, 0)','Exclude look-alikes (l, 1, O, 0)'),false)}
   <button class="jk-btn block primary" data-gen>🎲 ${t().again}</button>`,
  `<div data-out></div><div data-meta></div>`);
 const out=$(body,'[data-out]');
 function gen(){const sets={lower:'abcdefghijklmnopqrstuvwxyz',upper:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
   digits:'0123456789',symbols:'!@#$%^&*()-_=+[]{};:,.<>?/'};
  let pool='',chosen=[];
  for(const k of Object.keys(sets))if($(body,`[data-check=${k}]`).checked){pool+=sets[k];chosen.push(sets[k]);}
  if($(body,'[data-check=noambig]').checked)pool=pool.replace(/[l1O0]/g,'');
  if(!pool){out.innerHTML=`<p class="jk-err">${fa('حداقل یه دسته رو انتخاب کن.','Pick at least one character set.')}</p>`;return;}
  values=Array.from({length:count},()=>{const chars=chosen.map(s=>s[randInt(s.length)]);
   while(chars.length<len)chars.push(pool[randInt(pool.length)]);
   /* Fisher–Yates with crypto randomness */
   for(let i=chars.length-1;i>0;i--){const j=randInt(i+1);[chars[i],chars[j]]=[chars[j],chars[i]];}
   return chars.slice(0,len).join('');});
  outList(out,values);
  const bits=Math.round(len*Math.log2(pool.length));
  $(body,'[data-meta]').innerHTML=kv([[fa('آنتروپی تقریبی','Approx. entropy'),bits+' bits'],
   [fa('قدرت','Strength'),pwStrength(values[0]||'').label],
   [fa('مجموعه نویسه','Character pool'),pool.length]]);
  ui.status(count+' × '+len+' · '+bits+' bits');}
 bindSliders(body,(k,v)=>{if(k==='len')len=v;if(k==='count')count=v;gen();});
 $$ (body,'[data-check]').forEach(c=>c.onchange=gen);
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>dlText(values.join('\n'),'anjamino-passwords.txt'));
 ui.onSave(()=>values[0]&&copy(values[0]));}

/* ---------- passphrase-generator ---------- */
const WORDS=('apple river stone cloud tiger ocean mountain silver garden window bridge candle forest '+
'harbor island jungle kettle lemon marble needle orange pencil quartz rocket sunset temple umbrella '+
'valley walnut yellow zebra anchor basket castle desert engine falcon glacier hammer ivory jacket '+
'kitten ladder magnet napkin orchard palace quiver ribbon saddle timber urban violet whisper xenon '+
'yogurt zephyr almond breeze canyon dolphin ember fjord goblet horizon inkwell juniper koala lagoon '+
'meadow nectar onyx prairie quill raven sapphire tundra unicorn velvet willow yarn zenith apricot birch '+
'cobalt dune eclipse feather garnet hazel indigo jasper krill lotus meteor nutmeg opal pepper quarry '+
'ridge saffron topaz urchin vortex willow2 xenial yonder zinnia atlas beacon cedar delta elm flint grove '+
'heron iris jade kestrel linden mosaic nimble ochre pebble quaint rowan sorrel thistle umbra vervain '+
'wren yarrow zinc alder basil clover dahlia elder fennel ginger heather ivy2 jasmine kiwi lavender '+
'mint nutmeg2 olive poppy quince rosemary sage thyme ursula vanilla wisteria yucca zinnia2 amber bronze '+
'copper diamond emerald flint2 granite hematite ironstone jadeite kyanite lazuli moonstone nephrite '+
'obsidian peridot quartz2 ruby sapphire2 turquoise unakite variscite wulfenite xonotlite yooperlite '+
'zircon agate beryl citrine dioptase epidote fluorite gypsum halite iolite jacinth kunzite labradorite '+
'morganite nuummite onyx2 prehnite rhodonite selenite tanzanite uvarovite vesuvianite wavellite zoisite').split(' ');
function passphraseGen(body,tool){
 let words=5,count=5,values=[],sep='-';
 const ui=genShell(body,tool,fa('عبارت عبور چندکلمه‌ای که یادت می‌مونه.','Memorable multi-word passphrases.'),
  `${slider(fa('تعداد کلمه','Words'),3,10,5,'','words')}
   ${slider(fa('تعداد','Count'),1,20,5,'','count')}
   <h3>${fa('جداکننده','Separator')}</h3>${seg([['-','-'],['.','.'],[' ','space'],['_','_']],'-','sep')}
   ${check('cap',fa('حرف اول بزرگ','Capitalize'),false)}
   ${check('num',fa('عدد در انتها','Add a number'),true)}
   <button class="jk-btn block primary" data-gen>🎲 ${t().again}</button>`,
  `<div data-out></div><div data-meta></div>`);
 function gen(){const cap=$(body,'[data-check=cap]').checked,num=$(body,'[data-check=num]').checked;
  values=Array.from({length:count},()=>{const ws=Array.from({length:words},()=>{
     let w=WORDS[randInt(WORDS.length)].replace(/\d+$/,'');
     return cap?w[0].toUpperCase()+w.slice(1):w;});
   return ws.join(sep)+(num?sep+randInt(100):'');});
  outList($(body,'[data-out]'),values);
  const bits=Math.round(words*Math.log2(WORDS.length)+(num?Math.log2(100):0));
  $(body,'[data-meta]').innerHTML=kv([[fa('آنتروپی تقریبی','Approx. entropy'),bits+' bits'],
   [fa('فهرست کلمات','Word list'),WORDS.length+' '+fa('کلمه','words')]]);
  ui.status(bits+' bits');}
 bindSliders(body,(k,v)=>{if(k==='words')words=v;if(k==='count')count=v;gen();});
 bindSeg(body,v=>{sep=v;gen();},'sep');
 $$ (body,'[data-check]').forEach(c=>c.onchange=gen);
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>dlText(values.join('\n'),'anjamino-passphrases.txt'));
 ui.onSave(()=>values[0]&&copy(values[0]));}

/* ---------- random-string / pin / random-hex / random-base64 / secret ---------- */
function randomString(body,tool){
 let len=24,count=5,values=[],preset='alnum';
 const PRESETS={alnum:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  lower:'abcdefghijklmnopqrstuvwxyz',upper:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',digits:'0123456789',
  hex:'0123456789abcdef',base64:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',
  url:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  alpha:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'};
 const ui=genShell(body,tool,fa('رشته تصادفی از هر مجموعه نویسه‌ای.','Random strings from any character set.'),
  `${slider(fa('طول','Length'),1,256,24,'','len')}
   ${slider(fa('تعداد','Count'),1,20,5,'','count')}
   <h3>${fa('مجموعه','Character set')}</h3>
   ${seg([['alnum','A–Z a–z 0–9'],['alpha','A–Z a–z'],['lower','a–z'],['digits','0–9'],['hex','hex'],['url','URL-safe'],['custom',fa('دلخواه','Custom')]],'alnum','preset')}
   ${field('custom',fa('نویسه‌های دلخواه','Custom characters'),'abcXYZ019!@#')}
   <button class="jk-btn block primary" data-gen>🎲 ${t().again}</button>`,
  `<div data-out></div>`);
 function gen(){const chars=preset==='custom'?[...new Set($(body,'[data-field=custom]').value)].join(''):PRESETS[preset];
  if(!chars){$(body,'[data-out]').innerHTML=`<p class="jk-err">${fa('نویسه‌ای نیست.','No characters.')}</p>`;return;}
  values=Array.from({length:count},()=>pickStr(chars,len));
  outList($(body,'[data-out]'),values);
  ui.status(Math.round(len*Math.log2(chars.length))+' bits');}
 bindSliders(body,(k,v)=>{if(k==='len')len=v;if(k==='count')count=v;gen();});
 bindSeg(body,v=>{preset=v;gen();},'preset');
 $(body,'[data-field=custom]').oninput=()=>{if(preset==='custom')gen();};
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>dlText(values.join('\n'),'anjamino-random.txt'));
 ui.onSave(()=>values[0]&&copy(values[0]));}
function pinGen(body,tool){
 let digits=6,count=10,values=[];
 const ui=genShell(body,tool,fa('پین عددی تصادفی؛ بدون تکرار و توالی ساده اگه بخوای.','Random numeric PINs, optionally without repeats or sequences.'),
  `${slider(fa('رقم','Digits'),4,12,6,'','digits')}
   ${slider(fa('تعداد','Count'),1,30,10,'','count')}
   ${check('safe',fa('حذف تکرار/توالی (1111، 1234)','Avoid repeats/sequences (1111, 1234)'),true)}
   <button class="jk-btn block primary" data-gen>🎲 ${t().again}</button>
   <p class="jk-hint">${fa('پین به‌تنهایی ضعیفه؛ قفل تلاش و تأخیر مهم‌تره.','A PIN alone is weak; attempt limits and delays matter more.')}</p>`,
  `<div data-out></div>`);
 const bad=s=>/^(.)\1+$/.test(s)||'0123456789'.includes(s)||'9876543210'.includes(s)||
   new Set(s).size===1;
 function gen(){const safe=$(body,'[data-check=safe]').checked;values=[];
  while(values.length<count){const p=pickStr('0123456789',digits);
   if(safe&&bad(p))continue;if(!values.includes(p))values.push(p);}
  outList($(body,'[data-out]'),values);
  ui.status(digits+' '+fa('رقم','digits')+' · '+Math.round(digits*Math.log2(10))+' bits');}
 bindSliders(body,(k,v)=>{if(k==='digits')digits=v;if(k==='count')count=v;gen();});
 $(body,'[data-check=safe]').onchange=gen;
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>dlText(values.join('\n'),'anjamino-pins.txt'));
 ui.onSave(()=>values[0]&&copy(values[0]));}
function randomBytesTool(body,tool,mode){ /* mode: hex | base64 | secret */
 let bytes=mode==='hex'?16:32,count=5,values=[],variant='std';
 const tip=mode==='hex'?fa('رشته hex تصادفی امن.','Secure random hexadecimal strings.')
  :mode==='base64'?fa('بایت تصادفی امن به‌صورت hex و Base64.','Secure random bytes as hex, Base64 and Base64URL.')
  :fa('کلید محرمانه ۲۵۶ بیتی به‌صورت hex یا Base64.','256-bit secret keys as hex, Base64 or Base64URL.');
 const ui=genShell(body,tool,tip,
  `${slider(fa('بایت','Bytes'),4,128,bytes,'','bytes')}
   ${slider(fa('تعداد','Count'),1,20,5,'','count')}
   ${mode==='hex'?check('upper',fa('حروف بزرگ','Uppercase'),false)+check('prefix','0x '+fa('پیشوند','prefix'),false)
    :`<h3>${fa('قالب','Format')}</h3>`+seg([['std','Base64'],['url','Base64URL'],['hex','hex']],'std','variant')
     +check('pad',fa('پدینگ =','Padding ='),true)}
   <button class="jk-btn block primary" data-gen>🎲 ${t().again}</button>`,
  `<div data-out></div><div data-meta></div>`);
 function gen(){values=Array.from({length:count},()=>{const b=randBytes(bytes);
   if(mode==='hex'){let s=hexOf(b);
     if($(body,'[data-check=upper]').checked)s=s.toUpperCase();
     if($(body,'[data-check=prefix]').checked)s='0x'+s;return s;}
   if(variant==='hex')return hexOf(b);
   return b64Of(b,variant==='url',$(body,'[data-check=pad]').checked);});
  outList($(body,'[data-out]'),values);
  $(body,'[data-meta]').innerHTML=kv([[fa('آنتروپی','Entropy'),(bytes*8)+' bits'],
   [fa('طول خروجی','Output length'),(values[0]||'').length+' '+fa('نویسه','chars')]]);
  ui.status(bytes*8+' bits');}
 bindSliders(body,(k,v)=>{if(k==='bytes')bytes=v;if(k==='count')count=v;gen();});
 if(mode!=='hex')bindSeg(body,v=>{variant=v;gen();},'variant');
 $$ (body,'[data-check]').forEach(c=>c.onchange=gen);
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>dlText(values.join('\n'),'anjamino-'+mode+'.txt'));
 ui.onSave(()=>values[0]&&copy(values[0]));}

/* ---------- exif-viewer / exif-remover ---------- */
function exifTool(body,tool,remove){
 let cleaned=null,cleanName='';
 const ui=shell(body,tool,privCat(),
  remove?fa('مکان و اطلاعات دوربین رو از عکس پاک کن؛ بدون افت کیفیت (حذف سگمنت).','Remove location and camera data losslessly (segment strip, no re-encode).')
        :fa('ببین عکست دقیقاً چی رو لو می‌ده.','See exactly what your photos reveal.'),
  railBtns([['exif','📷','EXIF']],'exif'),
  remove?`<button class="jk-btn block primary" data-dl disabled>⬇ ${fa('دانلود عکس پاک','Download cleaned photo')}</button>
   <p class="jk-hint">${fa('JPEG/PNG/WebP بدون بازکدگذاری پاک می‌شن. قالب‌های دیگه پشتیبانی نمی‌شن.','JPEG/PNG/WebP are stripped without re-encoding. Other formats are not supported.')}</p>`
  :`<p class="jk-hint">${fa('JPEG (EXIF+GPS)، PNG و WebP خونده می‌شن.','JPEG (EXIF+GPS), PNG and WebP are read.')}</p>`,
  `<div data-area>${dropHtml('image/*',fa('عکس رو اینجا بنداز یا انتخاب کن','Drop a photo here or choose one'),{ico:'📷'})}</div>
   <div data-out><p class="jk-hint" style="text-align:center;padding:18px 12px">📷 ${fa('هنوز عکسی انتخاب نشده؛ متادیتاش اینجا میاد.','No photo chosen yet; its metadata will appear here.')}</p></div>`);
 let report='';
 const sync=()=>{setOff($(body,'[data-dl]'),!cleaned);
  setOff($(body,'[data-act=export]'),remove?!cleaned:!report);
  setOff($(body,'[data-act=save]'),!report);};
 bindDrop(body,async fs=>{const f=fs[0];ui.status(t().working);cleaned=null;report='';sync();
  try{const b=await bytesOf(f),rows=parseExif(b);
   const url=URL.createObjectURL(f);
   let html=`<img src="${url}" alt="" onerror="this.remove()" style="max-width:100%;max-height:320px;border-radius:12px;display:block;margin:8px auto">`;
   html+=kv([[t().name,esc(f.name)],[t().size,fmt(f.size)],
    ...rows.map(([k,v])=>[k,k==='GPS'?esc(v)+` <a href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(v.split(',')[0].trim())}&mlon=${encodeURIComponent((v.split(',')[1]||'').trim())}" target="_blank" rel="noopener">🗺</a>`:esc(v)])]);
   if(!rows.length)html+=`<p class="jk-hint">✅ ${fa('متادیتایی پیدا نشد.','No metadata found.')}</p>`;
   if(remove){const res=stripMeta(b);
    if(!res)html+=`<p class="jk-err">${fa('این قالب پشتیبانی نمی‌شه (فقط JPEG/PNG/WebP).','Unsupported format (JPEG/PNG/WebP only).')}</p>`;
    else{cleaned=new Blob([res.data],{type:res.mime});
     cleanName=baseOf(f.name)+'-clean.'+(res.mime.split('/')[1].replace('jpeg','jpg'));
     const left=parseExif(res.data);
     html+=kv([[fa('حذف شد','Removed'),esc(res.removed.join(', ')||'—')],
      [fa('حجم بعد','Size after'),fmt(res.data.length)+' ('+fa('قبل','before')+' '+fmt(f.size)+')'],
      [fa('بررسی مجدد','Re-check'),left.length?'⚠️ '+left.length:('✅ '+fa('تمیزه','clean'))]]);
     }}
   $(body,'[data-out]').innerHTML=html;
   report=[f.name,fmt(f.size),...rows.map(([k,v])=>k+': '+v)].join('\n');sync();
   ui.status(rows.length?rows.length+' '+fa('فیلد متادیتا','metadata fields'):fa('تمیز','Clean'));
  }catch(e){cleaned=null;report='';sync();ui.err(e);}});
 if(remove){$(body,'[data-dl]').onclick=()=>cleaned&&dl(cleaned,cleanName);
  ui.onExport(()=>cleaned&&dl(cleaned,cleanName));}
 else ui.onExport(()=>report&&dlText(report,'anjamino-exif.txt'));
 ui.onSave(()=>report&&copy(report));sync();}

/* ---------- text-redactor ---------- */
function textRedactor(body,tool){
 let mode='block';
 const ui=shell(body,tool,privCat(),fa('ایمیل، شماره، کارت و اسم‌ها رو سیاه کن.','Black out emails, phone numbers, cards and names.'),
  railBtns([['redact','🖍',fa('سانسور','Redact')]],'redact'),
  `${check('email',fa('ایمیل','Emails'),true)}${check('phone',fa('تلفن','Phone numbers'),true)}
   ${check('card',fa('شماره کارت','Card numbers'),true)}${check('iban','IBAN',true)}
   ${check('url',fa('لینک','URLs'),false)}${check('ip','IP',false)}
   ${field('custom',fa('کلمات دلخواه (با کاما)','Custom words (comma-separated)'),'')}
   <h3>${fa('جایگزین','Replacement')}</h3>${seg([['block','████'],['tag','[REDACTED]'],['dots','••••']],'block','mode')}
   <button class="jk-btn block" data-copyout>⧉ ${fa('کپی خروجی','Copy output')}</button>`,
  `<textarea class="jk-area" data-in rows="8" dir="auto" placeholder="${fa('متن رو اینجا بچسبون…','Paste text here…')}">${fa('تماس: sara@example.com یا 09123456789 — کارت 6037991234567893','Contact: sara@example.com or +98 912 345 6789 — card 6037991234567893')}</textarea>
   <div class="jk-out" data-out dir="auto"></div><div data-meta></div>`);
 const inp=$(body,'[data-in]'),out=$(body,'[data-out]');
 function run(){let s=inp.value;const counts={};
  const rep=mode==='block'?'████':mode==='tag'?'[REDACTED]':'••••';
  const sub=(key,re,fn)=>{if(!$(body,`[data-check=${key}]`).checked)return;
   s=s.replace(re,m=>{if(fn&&!fn(m))return m;counts[key]=(counts[key]||0)+1;return rep;});};
  const luhn=m=>{const d=m.replace(/\D/g,'');if(d.length<13||d.length>19)return false;
   let sum=0;for(let i=0;i<d.length;i++){let x=+d[d.length-1-i];if(i%2){x*=2;if(x>9)x-=9;}sum+=x;}
   return sum%10===0;};
  sub('iban',/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g);
  sub('card',/\b(?:\d[ -]?){12,18}\d\b/g,luhn);
  sub('email',/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g);
  sub('url',/https?:\/\/[^\s<>"']+/g);
  sub('ip',/\b(?:\d{1,3}\.){3}\d{1,3}\b/g);
  sub('phone',/(?:\+?\d[\d\s()-]{7,}\d)/g,m=>m.replace(/\D/g,'').length>=9&&m.replace(/\D/g,'').length<=15);
  const custom=$(body,'[data-field=custom]').value.split(/[,،]/).map(x=>x.trim()).filter(Boolean);
  for(const w of custom){const re=new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
   s=s.replace(re,()=>{counts.custom=(counts.custom||0)+1;return rep;});}
  if(inp.value.trim()){out.textContent=s;out.style.minHeight='';}
  else{out.innerHTML=`<span class="jk-hint">${fa('خروجی سانسورشده اینجا میاد.','Redacted output will appear here.')}</span>`;
   out.style.minHeight='0';}
  setOff($$(body,'[data-copyout],[data-act=save],[data-act=export]'),!inp.value.trim());
  const total=Object.values(counts).reduce((a,n)=>a+n,0);
  $(body,'[data-meta]').innerHTML=total?kv(Object.entries(counts).map(([k,n])=>[k,n])):'';
  ui.status(total?total+' '+fa('مورد سانسور شد','redacted'):t().ready);
  return s;}
 inp.oninput=run;
 $$ (body,'[data-check]').forEach(c=>c.onchange=run);
 $(body,'[data-field=custom]').oninput=run;
 bindSeg(body,v=>{mode=v;run();},'mode');
 $(body,'[data-copyout]').onclick=()=>copy(run());
 ui.onExport(()=>dlText(run(),'anjamino-redacted.txt'));
 ui.onSave(()=>copy(run()));run();}

/* ---------- jwt-inspect ---------- */
function jwtInspect(body,tool){
 const ui=shell(body,tool,privCat(),fa('ادعاها و انقضای JWT رو قبل از استفاده بررسی کن.','Check a JWT’s claims and expiry before using it.'),
  railBtns([['jwt','🎫','JWT']],'jwt'),
  `${field('secret',fa('کلید HMAC (اختیاری، فقط محلی)','HMAC secret (optional, local only)'),'')}
   <p class="jk-hint">🔒 ${fa('توکن و کلید هیچ‌جا ارسال نمی‌شن.','Token and secret are never sent anywhere.')}</p>`,
  `<textarea class="jk-area mono" data-in rows="5" dir="ltr" placeholder="eyJhbGciOi…"></textarea>
   <div data-out></div>`);
 const inp=$(body,'[data-in]'),out=$(body,'[data-out]');
 const when=sec=>new Date(sec*1000).toLocaleString(L==='fa'?'fa-IR':'en-GB');
 async function run(){const tok=inp.value.trim();if(!tok){out.innerHTML='';return;}
  const parts=tok.split('.');
  if(parts.length!==3){out.innerHTML=`<p class="jk-err">${fa('JWT باید سه بخش داشته باشه.','A JWT has three parts.')}</p>`;return;}
  try{const head=JSON.parse(TD.decode(b64ToBytes(parts[0])));
   const payload=JSON.parse(TD.decode(b64ToBytes(parts[1])));
   const now=Math.floor(Date.now()/1000),rows=[];
   rows.push([fa('الگوریتم','Algorithm'),esc(head.alg||'—')+(head.alg==='none'?' ⚠️ '+fa('بدون امضا!','unsigned!'):'')]);
   if(head.typ)rows.push(['typ',esc(head.typ)]);
   if(head.kid)rows.push(['kid',esc(head.kid)]);
   for(const k of ['iss','sub','aud','jti'])if(payload[k]!=null)rows.push([k,esc(JSON.stringify(payload[k]))]);
   if(payload.iat)rows.push([fa('صادرشده (iat)','Issued (iat)'),esc(when(payload.iat))]);
   if(payload.nbf)rows.push([fa('معتبر از (nbf)','Not before (nbf)'),esc(when(payload.nbf))+(now<payload.nbf?' ⚠️ '+fa('هنوز فعال نیست','not yet active'):'')]);
   if(payload.exp)rows.push([fa('انقضا (exp)','Expiry (exp)'),esc(when(payload.exp))+' '+(now>=payload.exp?'❌ '+fa('منقضی شده','expired'):'✅ '+fa('معتبره','valid')+' ('+Math.round((payload.exp-now)/60)+' min)')]);
   else rows.push([fa('انقضا (exp)','Expiry (exp)'),'⚠️ '+fa('نداره','none')]);
   rows.push([fa('طول امضا','Signature length'),b64ToBytes(parts[2]).length+' B']);
   const secret=$(body,'[data-field=secret]').value;
   if(secret&&/^HS(256|384|512)$/.test(head.alg||'')){
    const hash='SHA-'+head.alg.slice(2);
    const key=await crypto.subtle.importKey('raw',TE.encode(secret),{name:'HMAC',hash},false,['verify']);
    const ok=await crypto.subtle.verify('HMAC',key,b64ToBytes(parts[2]),TE.encode(parts[0]+'.'+parts[1]));
    rows.push([fa('بررسی امضا','Signature check'),ok?'✅ '+fa('درسته','valid'):'❌ '+fa('غلطه','invalid')]);}
   else if(secret)rows.push([fa('بررسی امضا','Signature check'),fa('فقط HS256/384/512 اینجا بررسی می‌شه.','Only HS256/384/512 can be verified here.')]);
   out.innerHTML=kv(rows)+
    `<h3>Header</h3><div class="jk-out mono" dir="ltr">${esc(JSON.stringify(head,null,2))}</div>
     <h3>Payload</h3><div class="jk-out mono" dir="ltr">${esc(JSON.stringify(payload,null,2))}</div>`;
   ui.status(head.alg+' · '+(payload.exp&&now>=payload.exp?fa('منقضی','expired'):fa('بررسی شد','inspected')));
  }catch(e){out.innerHTML=`<p class="jk-err">✕ ${esc(e.message||e)}</p>`;}}
 let timer;inp.oninput=()=>{clearTimeout(timer);timer=setTimeout(run,200);};
 $(body,'[data-field=secret]').oninput=()=>{clearTimeout(timer);timer=setTimeout(run,300);};
 ui.onExport(()=>out.textContent&&dlText(out.textContent,'anjamino-jwt.txt'));
 ui.onSave(run);}

/* ---------- file-hash ---------- */
function fileHash(body,tool){
 let hashes={},report='';
 const ui=shell(body,tool,privCat(),fa('هش SHA فایل رو بگیر و دانلود رو راستی‌آزمایی کن.','SHA checksums of any file; verify your downloads.'),
  railBtns([['hash','🔏',fa('هش','Hash')]],'hash'),
  `${field('expected',fa('هش موردانتظار (برای بررسی)','Expected hash (to verify)'),'')}
   <div data-verdict></div>`,
  `<div data-area>${dropHtml('',t().drop,{ico:'🔏'})}</div><div data-out></div>`);
 const sync=()=>setOff($$(body,'[data-act=save],[data-act=export]'),!report);
 function verdict(){const exp=$(body,'[data-field=expected]').value.trim().toLowerCase().replace(/\s+/g,'');
  const el=$(body,'[data-verdict]');if(!exp||!Object.keys(hashes).length){el.innerHTML='';return;}
  const hit=Object.entries(hashes).find(([,h])=>h===exp);
  el.innerHTML=hit?`<p>✅ ${fa('مطابقت داره','Matches')} (${hit[0]})</p>`:`<p class="jk-err">❌ ${fa('مطابقت نداره','Does not match')}</p>`;}
 bindDrop(body,async fs=>{const f=fs[0];ui.status(t().working);
  const b=await bytesOf(f);hashes={};
  for(const algo of ['SHA-256','SHA-384','SHA-512','SHA-1'])hashes[algo]=await hashHex(b,algo);
  $(body,'[data-out]').innerHTML=kv([[t().name,esc(f.name)],[t().size,fmt(f.size)],
   ...Object.entries(hashes).map(([a,h])=>[a,`<span class="mono" dir="ltr" style="word-break:break-all">${h}</span> <button class="jk-btn" data-copyhash="${a}">⧉</button>`])]);
  $$ (body,'[data-copyhash]').forEach(btn=>btn.onclick=()=>copy(hashes[btn.dataset.copyhash]));
  report=Object.entries(hashes).map(([a,h])=>a+'  '+h+'  '+f.name).join('\n');
  sync();verdict();ui.status(f.name+' · '+fmt(f.size));});
 $(body,'[data-field=expected]').oninput=verdict;
 ui.onExport(()=>report&&dlText(report,'anjamino-hashes.txt'));
 ui.onSave(()=>hashes['SHA-256']&&copy(hashes['SHA-256']));sync();}

/* ---------- encrypt/decrypt file + text ---------- */
function cryptFile(body,tool,decrypt){
 let file=null,result=null,resultName='';
 const ui=shell(body,tool,privCat(),
  decrypt?fa('فایل .enc انجامینو رو با رمز باز کن.','Open an Anjamino .enc file with its password.')
         :fa('هر فایلی رو با رمز قفل کن (AES-256-GCM، روی همین دستگاه).','Lock any file with a password (AES-256-GCM, on this device).'),
  railBtns([['crypt',decrypt?'🔓':'🔒',decrypt?fa('رمزگشایی','Decrypt'):fa('رمزنگاری','Encrypt')]],'crypt'),
  `${field('pw',fa('رمز عبور','Password'),'','password')}
   ${decrypt?'':field('pw2',fa('تکرار رمز','Repeat password'),'','password')}
   ${check('show',fa('نمایش رمز','Show password'),false)}
   <div data-strength></div>
   <button class="jk-btn block primary" data-run>${decrypt?'🔓 '+fa('باز کن','Decrypt'):'🔒 '+fa('قفل کن','Encrypt')}</button>
   <p class="jk-hint">🔒 ${fa('AES-256-GCM + PBKDF2 (۲۱۰هزار دور). قالب ANJ1 مخصوص انجامینوه؛ رمز رو جایی ذخیره نمی‌کنیم و اگه گم بشه فایل برنمی‌گرده.','AES-256-GCM + PBKDF2 (210k rounds). The ANJ1 format is Anjamino-only; the password is never stored and cannot be recovered.')}</p>`,
  `<div data-area>${dropHtml(decrypt?'.enc':'',decrypt?fa('فایل .enc رو اینجا بنداز','Drop the .enc file here'):t().drop,{ico:decrypt?'🔓':'🔒'})}</div>
   <p class="jk-hint" data-fname></p><div data-out></div>`);
 const pwEl=$(body,'[data-field=pw]');
 const sync=()=>{const pw2=$(body,'[data-field=pw2]');
  setOff($(body,'[data-run]'),!file||!pwEl.value||(!decrypt&&pwEl.value!==(pw2?pw2.value:'')));
  setOff($(body,'[data-act=export]'),!result);
  setOff($(body,'[data-act=save]'),!result);};
 bindDrop(body,fs=>{file=fs[0];result=null;$(body,'[data-out]').innerHTML='';
  $(body,'[data-fname]').textContent=file.name+' · '+fmt(file.size);sync();});
 pwEl.oninput=()=>{sync();const s=pwStrength(pwEl.value);
  $(body,'[data-strength]').innerHTML=pwEl.value?bar(fa('قدرت رمز','Password strength'),Math.min(120,s.bits),120,s.label+' · '+s.bits+' bits'):'';};
 $(body,'[data-check=show]').onchange=e=>{pwEl.type=e.target.checked?'text':'password';
  const p2=$(body,'[data-field=pw2]');if(p2)p2.type=pwEl.type;};
 const pw2El=$(body,'[data-field=pw2]');if(pw2El)pw2El.oninput=sync;
 async function run(){if(!file)return ui.status(fa('اول فایل انتخاب کن.','Pick a file first.'));
  const pw=pwEl.value;if(!pw)return ui.status(fa('رمز رو وارد کن.','Enter a password.'));
  if(!decrypt&&pw!==$(body,'[data-field=pw2]').value)return ui.status(fa('دو رمز یکی نیستن.','Passwords do not match.'));
  ui.status(t().working);
  try{const b=await bytesOf(file);
   if(decrypt){const{data,name}=await anjDecrypt(b,pw);
    result=new Blob([data]);resultName=name||baseOf(file.name).replace(/\.enc$/,'')||'decrypted.bin';}
   else{const enc=await anjEncrypt(b,file.name,pw);
    result=new Blob([enc],{type:'application/octet-stream'});resultName=file.name+'.enc';}
   $(body,'[data-out]').innerHTML=`<div class="jk-card"><span style="flex:1">✅ <b dir="auto">${esc(resultName)}</b><br><small>${fmt(result.size)}</small></span><button class="jk-btn primary" data-dl>⬇ ${t().download}</button></div>`;
   $(body,'[data-dl]').onclick=()=>dl(result,resultName);sync();
   ui.status(t().done+' · '+resultName);
  }catch(e){ui.err(e);}}
 $(body,'[data-run]').onclick=run;
 ui.onExport(()=>result&&dl(result,resultName));
 ui.onSave(()=>result&&dl(result,resultName));sync();}
function cryptText(body,tool,decrypt){
 const ui=shell(body,tool,privCat(),
  decrypt?fa('پیام رمزنگاری‌شده انجامینو رو بخون.','Read a message encrypted with Encrypt Text.')
         :fa('پیام رو به Base64 رمزدار تبدیل کن.','Turn a message into password-protected Base64.'),
  railBtns([['crypt',decrypt?'🔓':'🔒',decrypt?fa('رمزگشایی','Decrypt'):fa('رمزنگاری','Encrypt')]],'crypt'),
  `${field('pw',fa('رمز عبور','Password'),'','password')}
   ${check('show',fa('نمایش رمز','Show password'),false)}
   <button class="jk-btn block primary" data-run>${decrypt?'🔓 '+fa('باز کن','Decrypt'):'🔒 '+fa('قفل کن','Encrypt')}</button>
   <button class="jk-btn block" data-copyout>⧉ ${fa('کپی خروجی','Copy output')}</button>
   <p class="jk-hint">🔒 ${fa('AES-256-GCM + PBKDF2؛ قالب ANJ1 مخصوص انجامینو. رمز هیچ‌جا نمی‌ره.','AES-256-GCM + PBKDF2; ANJ1 format is Anjamino-only. The password never leaves this device.')}</p>`,
  `<textarea class="jk-area ${decrypt?'mono':''}" data-in rows="6" ${decrypt?'dir="ltr"':''} placeholder="${decrypt?'ANJ1.…':fa('پیام رو اینجا بنویس…','Write the message here…')}"></textarea>
   <div class="jk-out ${decrypt?'':'mono'}" data-out ${decrypt?'dir="auto"':'dir="ltr"'}></div>`);
 const inp=$(body,'[data-in]'),out=$(body,'[data-out]'),pwEl=$(body,'[data-field=pw]');
 const sync=()=>{setOff($(body,'[data-run]'),!inp.value.trim()||!pwEl.value);
  setOff($$(body,'[data-copyout],[data-act=save],[data-act=export]'),!out.textContent.trim());
  out.style.minHeight=out.textContent.trim()?'':'0';};
 inp.oninput=sync;pwEl.oninput=sync;
 $(body,'[data-check=show]').onchange=e=>pwEl.type=e.target.checked?'text':'password';
 async function run(){const pw=pwEl.value;
  if(!pw)return ui.status(fa('رمز رو وارد کن.','Enter a password.'));
  if(!inp.value.trim())return ui.status(fa('متن خالیه.','Text is empty.'));
  ui.status(t().working);
  try{if(decrypt){const raw=inp.value.trim().replace(/^ANJ1\./,'');
    const{data}=await anjDecrypt(b64ToBytes(raw),pw);
    out.textContent=TD.decode(data);}
   else{const enc=await anjEncrypt(TE.encode(inp.value),'message.txt',pw);
    out.textContent='ANJ1.'+b64Of(enc);}
   ui.status(t().done);
  }catch(e){out.innerHTML=`<span class="jk-err">✕ ${esc(e.message||e)}</span>`;ui.err(e);}
  sync();}
 $(body,'[data-run]').onclick=run;
 $(body,'[data-copyout]').onclick=()=>out.textContent&&copy(out.textContent);
 ui.onExport(()=>out.textContent&&dlText(out.textContent,decrypt?'anjamino-message.txt':'anjamino-encrypted.txt'));
 ui.onSave(()=>out.textContent&&copy(out.textContent));sync();}

/* ---------- totp-generator ---------- */
function base32Decode(s){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
 s=s.toUpperCase().replace(/[\s=-]+/g,'');let bits=0,val=0;const out=[];
 for(const c of s){const i=A.indexOf(c);if(i<0)throw new Error(fa('کلید Base32 معتبر نیست.','Invalid Base32 secret.'));
  val=(val<<5)|i;bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}}
 return new Uint8Array(out);}
function base32Encode(b){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,val=0,out='';
 for(const x of b){val=(val<<8)|x;bits+=8;while(bits>=5){out+=A[(val>>>(bits-5))&31];bits-=5;}}
 if(bits>0)out+=A[(val<<(5-bits))&31];return out;}
async function totpCode(secret,counter,digits,algo){
 const msg=new DataView(new ArrayBuffer(8));
 msg.setUint32(0,Math.floor(counter/4294967296));msg.setUint32(4,counter>>>0);
 const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:algo},false,['sign']);
 const sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,msg.buffer));
 const o=sig[sig.length-1]&15;
 const code=((sig[o]&127)<<24)|((sig[o+1]&255)<<16)|((sig[o+2]&255)<<8)|(sig[o+3]&255);
 return String(code%(10**digits)).padStart(digits,'0');}
function totpGen(body,tool){
 let digits=6,period=30,algo='SHA-1',timer=null;
 const ui=shell(body,tool,privCat(),fa('کد تأیید دومرحله‌ای زنده از کلید یا لینک otpauth.','Live authenticator codes from a secret or otpauth:// link.'),
  railBtns([['totp','⏱','TOTP']],'totp'),
  `${field('issuer',fa('سرویس (issuer)','Issuer'),'Anjamino')}
   ${field('account',fa('حساب','Account'),'user')}
   <h3>${fa('رقم','Digits')}</h3>${seg([['6','6'],['7','7'],['8','8']],'6','digits')}
   <h3>${fa('دوره (ثانیه)','Period (s)')}</h3>${seg([['30','30'],['60','60']],'30','period')}
   <h3>${fa('الگوریتم','Algorithm')}</h3>${seg([['SHA-1','SHA-1'],['SHA-256','SHA-256'],['SHA-512','SHA-512']],'SHA-1','algo')}
   <button class="jk-btn block" data-newsecret>🎲 ${fa('کلید جدید بساز','Generate new secret')}</button>
   <p class="jk-hint">🔒 ${fa('کلید فقط توی همین صفحه می‌مونه؛ ذخیره یا ارسال نمی‌شه. بستن صفحه یعنی رفتنش.','The secret stays on this page only; never stored or sent. Closing the page loses it.')}</p>`,
  `<textarea class="jk-area mono" data-secret rows="2" dir="ltr" placeholder="${fa('کلید Base32 یا otpauth://…','Base32 secret or otpauth://…')}"></textarea>
   <div data-code style="text-align:center;padding:14px"></div>
   <div data-qr style="text-align:center"></div>
   <div class="jk-out mono" data-uri dir="ltr" style="min-height:auto"></div>`);
 const secretEl=$(body,'[data-secret]'),codeEl=$(body,'[data-code]');
 function parseInput(){let s=secretEl.value.trim();if(!s)return null;
  if(s.startsWith('otpauth://')){try{const u=new URL(s);
    const secret=u.searchParams.get('secret')||'';
    if(u.searchParams.get('digits'))digits=+u.searchParams.get('digits');
    if(u.searchParams.get('period'))period=+u.searchParams.get('period');
    const a=(u.searchParams.get('algorithm')||'SHA1').toUpperCase();
    algo=a==='SHA256'?'SHA-256':a==='SHA512'?'SHA-512':'SHA-1';
    if(u.searchParams.get('issuer'))$(body,'[data-field=issuer]').value=u.searchParams.get('issuer');
    const label=decodeURIComponent(u.pathname.replace(/^\//,''));
    if(label)$(body,'[data-field=account]').value=label.split(':').pop();
    return secret;}catch(e){return null;}}
  return s;}
 async function tick(){if(!codeEl.isConnected){clearInterval(timer);return;}
  const raw=parseInput();
  if(!raw){codeEl.innerHTML=`<p class="jk-hint">${fa('کلید رو بچسبون تا کد زنده بیاد.','Paste a secret to see the live code.')}</p>`;
   $(body,'[data-uri]').textContent='';$(body,'[data-qr]').innerHTML='';return;}
  try{const secret=base32Decode(raw);
   const counter=Math.floor(Date.now()/1000/period);
   const[code,next]=await Promise.all([totpCode(secret,counter,digits,algo),totpCode(secret,counter+1,digits,algo)]);
   const left=period-(Math.floor(Date.now()/1000)%period);
   codeEl.innerHTML=`<div class="mono" dir="ltr" style="font-size:44px;font-weight:800;letter-spacing:6px">${code.slice(0,3)} ${code.slice(3)}</div>
    <div>${fa('بعدی','next')}: <span class="mono" dir="ltr">${next}</span> · ${left}s</div>
    <div style="height:8px;border-radius:5px;background:var(--surface-2,#eee);overflow:hidden;margin-top:8px"><div style="height:100%;width:${left/period*100}%;background:var(--accent,#3554f5)"></div></div>
    <button class="jk-btn" data-copycode style="margin-top:10px">⧉ ${t().copy}</button>`;
   $(codeEl,'[data-copycode]').onclick=()=>copy(code);
   const issuer=$(body,'[data-field=issuer]').value||'Anjamino';
   const account=$(body,'[data-field=account]').value||'user';
   const uri=`otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${base32Encode(secret)}&issuer=${encodeURIComponent(issuer)}&digits=${digits}&period=${period}&algorithm=${algo.replace('-','')}`;
   $(body,'[data-uri]').textContent=uri;
   const qrEl=$(body,'[data-qr]');
   if(window.qrcode&&qrEl.dataset.uri!==uri){qrEl.dataset.uri=uri;
    try{const q=window.qrcode(0,'M');q.addData(uri);q.make();
      qrEl.innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true});}catch(e){}}
   ui.status(fa('کد زنده','Live code')+' · '+left+'s');
  }catch(e){codeEl.innerHTML=`<p class="jk-err">✕ ${esc(e.message||e)}</p>`;}}
 secretEl.oninput=tick;
 $$ (body,'[data-field]').forEach(i=>i.oninput=tick);
 bindSeg(body,v=>{digits=+v;tick();},'digits');
 bindSeg(body,v=>{period=+v;tick();},'period');
 bindSeg(body,v=>{algo=v;tick();},'algo');
 $(body,'[data-newsecret]').onclick=()=>{secretEl.value=base32Encode(randBytes(20));tick();};
 timer=setInterval(tick,1000);tick();
 ui.onExport(()=>{const u=$(body,'[data-uri]').textContent;if(u)dlText(u,'anjamino-totp.txt');});
 ui.onSave(tick);}

/* ---------- key-pair / ssh / rsa generators ---------- */
const pemOf=(label,der)=>`-----BEGIN ${label}-----\n${b64Of(new Uint8Array(der)).replace(/(.{64})/g,'$1\n').trim()}\n-----END ${label}-----`;
const sshStr=b=>{const out=new Uint8Array(4+b.length);
 new DataView(out.buffer).setUint32(0,b.length);out.set(b,4);return out;};
const sshJoin=parts=>{const size=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(size);let o=0;
 for(const p of parts){out.set(p,o);o+=p.length;}return out;};
async function keyMaterial(type,bits,comment){
 let pair,algoName,sshLine=null;
 if(type==='ed25519'){pair=await crypto.subtle.generateKey({name:'Ed25519'},true,['sign','verify']);
  algoName='ssh-ed25519';
  const raw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  sshLine=algoName+' '+b64Of(sshJoin([sshStr(TE.encode(algoName)),sshStr(raw)]))+(comment?' '+comment:'');}
 else if(type==='ecdsa'){pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  algoName='ecdsa-sha2-nistp256';
  const raw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  sshLine=algoName+' '+b64Of(sshJoin([sshStr(TE.encode(algoName)),sshStr(TE.encode('nistp256')),sshStr(raw)]))+(comment?' '+comment:'');}
 else{pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:bits||2048,
   publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  algoName='ssh-rsa';
  const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
  const mpint=b=>{let x=b;while(x.length>1&&x[0]===0)x=x.subarray(1);
   return sshStr(x[0]&128?sshJoin([new Uint8Array([0]),x]):x);};
  sshLine=algoName+' '+b64Of(sshJoin([sshStr(TE.encode(algoName)),
   mpint(b64ToBytes(jwk.e)),mpint(b64ToBytes(jwk.n))]))+(comment?' '+comment:'');}
 const spki=await crypto.subtle.exportKey('spki',pair.publicKey);
 const pkcs8=await crypto.subtle.exportKey('pkcs8',pair.privateKey);
 const jwkPub=await crypto.subtle.exportKey('jwk',pair.publicKey);
 const jwkPriv=await crypto.subtle.exportKey('jwk',pair.privateKey);
 const fp=b64Of(new Uint8Array(await crypto.subtle.digest('SHA-256',spki)),false,false);
 return{publicPem:pemOf('PUBLIC KEY',spki),privatePem:pemOf('PRIVATE KEY',pkcs8),
  opensshPrivate:opensshPrivatePem(type,jwkPriv,comment||'anjamino'),
  jwk:JSON.stringify(jwkPub,null,2),sshLine,fingerprint:'SHA256:'+fp};}
/* Native openssh-key-v1 private key (unencrypted), built from JWK parts.
   Needed because OpenSSH cannot read Ed25519 PKCS#8 PEM. */
function opensshPrivatePem(type,jwk,comment){
 const mpint=b=>{let x=b;while(x.length>1&&x[0]===0)x=x.subarray(1);
  return sshStr(x.length&&x[0]&128?sshJoin([new Uint8Array([0]),x]):x);};
 let pubBlob,privParts;
 if(type==='ed25519'){const pub=b64ToBytes(jwk.x),seed=b64ToBytes(jwk.d);
  pubBlob=sshJoin([sshStr(TE.encode('ssh-ed25519')),sshStr(pub)]);
  privParts=[sshStr(TE.encode('ssh-ed25519')),sshStr(pub),sshStr(sshJoin([seed,pub]))];}
 else if(type==='ecdsa'){const x=b64ToBytes(jwk.x),y=b64ToBytes(jwk.y);
  const point=sshJoin([new Uint8Array([4]),x,y]);
  pubBlob=sshJoin([sshStr(TE.encode('ecdsa-sha2-nistp256')),sshStr(TE.encode('nistp256')),sshStr(point)]);
  privParts=[sshStr(TE.encode('ecdsa-sha2-nistp256')),sshStr(TE.encode('nistp256')),sshStr(point),
   mpint(b64ToBytes(jwk.d))];}
 else{pubBlob=sshJoin([sshStr(TE.encode('ssh-rsa')),mpint(b64ToBytes(jwk.e)),mpint(b64ToBytes(jwk.n))]);
  privParts=[sshStr(TE.encode('ssh-rsa')),mpint(b64ToBytes(jwk.n)),mpint(b64ToBytes(jwk.e)),
   mpint(b64ToBytes(jwk.d)),mpint(b64ToBytes(jwk.qi)),mpint(b64ToBytes(jwk.p)),mpint(b64ToBytes(jwk.q))];}
 const check=randBytes(4);
 let priv=sshJoin([check,check,...privParts,sshStr(TE.encode(comment))]);
 const padLen=(8-(priv.length%8))%8;
 if(padLen)priv=sshJoin([priv,new Uint8Array(Array.from({length:padLen},(_,i)=>i+1))]);
 const nkeys=new DataView(new ArrayBuffer(4));nkeys.setUint32(0,1);
 const blob=sshJoin([TE.encode('openssh-key-v1\0'),sshStr(TE.encode('none')),sshStr(TE.encode('none')),
  sshStr(new Uint8Array(0)),new Uint8Array(nkeys.buffer),sshStr(pubBlob),sshStr(priv)]);
 return '-----BEGIN OPENSSH PRIVATE KEY-----\n'+
  b64Of(blob).replace(/(.{70})/g,'$1\n').trim()+'\n-----END OPENSSH PRIVATE KEY-----';}
function keyGen(body,tool,mode){ /* mode: pair | ssh | rsa */
 let type=mode==='rsa'?'rsa':'ed25519',bits=2048,mat=null;
 const tip=mode==='ssh'?fa('جفت‌کلید SSH آماده برای ~/.ssh و گیت‌هاب.','SSH key pairs ready for ~/.ssh and GitHub.')
  :mode==='rsa'?fa('کلید RSA با قالب PEM (SPKI / PKCS#8).','RSA keys in PEM (SPKI / PKCS#8).')
  :fa('کلید Ed25519، ECDSA یا RSA به‌صورت PEM و JWK و OpenSSH.','Ed25519, ECDSA and RSA keys as PEM, JWK and OpenSSH.');
 const ui=shell(body,tool,privCat(),tip,
  railBtns([['key','🔑',fa('کلید','Keys')]],'key'),
  `${mode==='pair'?`<h3>${fa('نوع کلید','Key type')}</h3>`+seg([['ed25519','Ed25519'],['ecdsa','ECDSA P-256'],['rsa','RSA']],'ed25519','type'):''}
   ${mode==='ssh'?`<h3>${fa('نوع کلید','Key type')}</h3>`+seg([['ed25519','Ed25519'],['rsa','RSA']],'ed25519','type'):''}
   <div data-bits>${mode!=='pair'||type==='rsa'?`<h3>${fa('طول RSA','RSA size')}</h3>`+seg([['2048','2048'],['3072','3072'],['4096','4096']],'2048','bits'):''}</div>
   ${mode==='ssh'?field('comment',fa('توضیح (comment)','Comment'),'anjamino'):''}
   <button class="jk-btn block primary" data-gen>🔑 ${fa('کلید بساز','Generate keys')}</button>
   <p class="jk-hint">🔒 ${fa('کلید خصوصی فقط روی همین دستگاه ساخته می‌شه و هیچ‌جا نمی‌ره. قالب OpenSSH بومیه ولی بدون رمز (passphrase نداره)؛ بعد از دانلود با ssh-keygen -p روش رمز بذار و دسترسیش رو 600 کن.','The private key is generated on this device only and never sent anywhere. The OpenSSH format is native but unencrypted (no passphrase); after downloading, protect it with ssh-keygen -p and chmod 600.')}</p>`,
  `<div data-out></div>`);
 const out=$(body,'[data-out]');
 function block(title,text,fileName){return `<h3>${esc(title)}</h3>
   <div class="jk-out mono" dir="ltr" style="min-height:auto;max-height:220px">${esc(text)}</div>
   <div class="jk-toolbar"><button class="jk-btn" data-copyblock="${esc(title)}">⧉ ${t().copy}</button>
   <button class="jk-btn" data-dlblock="${esc(fileName)}">⬇ ${esc(fileName)}</button></div>`;}
 async function gen(){ui.status(t().working);out.innerHTML='';
  try{const comment=mode==='ssh'?($(body,'[data-field=comment]').value.trim()||'anjamino'):'anjamino';
   mat=await keyMaterial(type,bits,comment);
   const base=mode==='ssh'?(type==='ed25519'?'id_ed25519':'id_rsa'):'anjamino-'+type;
   const blocks={};
   let html=kv([[fa('اثر انگشت (SPKI)','Fingerprint (SPKI)'),`<span class="mono" dir="ltr" style="word-break:break-all">${esc(mat.fingerprint)}</span>`]]);
   if(mode!=='rsa'){html+=block(fa('کلید عمومی OpenSSH','OpenSSH public key'),mat.sshLine,base+'.pub');
    blocks[fa('کلید عمومی OpenSSH','OpenSSH public key')]=mat.sshLine;blocks[base+'.pub']=mat.sshLine;}
   html+=block(fa('کلید عمومی PEM (SPKI)','Public key PEM (SPKI)'),mat.publicPem,base+'.pub.pem');
   blocks[fa('کلید عمومی PEM (SPKI)','Public key PEM (SPKI)')]=mat.publicPem;blocks[base+'.pub.pem']=mat.publicPem;
   if(mode!=='rsa'){html+=block(fa('کلید خصوصی OpenSSH','OpenSSH private key'),mat.opensshPrivate,base);
    blocks[fa('کلید خصوصی OpenSSH','OpenSSH private key')]=mat.opensshPrivate;blocks[base]=mat.opensshPrivate;}
   html+=block(fa('کلید خصوصی PEM (PKCS#8)','Private key PEM (PKCS#8)'),mat.privatePem,base+'.pem');
   blocks[fa('کلید خصوصی PEM (PKCS#8)','Private key PEM (PKCS#8)')]=mat.privatePem;blocks[base+'.pem']=mat.privatePem;
   html+=block(fa('کلید عمومی JWK','Public key JWK'),mat.jwk,base+'.jwk.json');
   blocks[fa('کلید عمومی JWK','Public key JWK')]=mat.jwk;blocks[base+'.jwk.json']=mat.jwk;
   out.innerHTML=html;
   $$ (out,'[data-copyblock]').forEach(b=>b.onclick=()=>copy(blocks[b.dataset.copyblock]));
   $$ (out,'[data-dlblock]').forEach(b=>b.onclick=()=>dlText(blocks[b.dataset.dlblock]+'\n',b.dataset.dlblock));
   ui.status(t().done+' · '+type+(type==='rsa'?' '+bits:''));
  }catch(e){out.innerHTML=`<p class="jk-err">✕ ${esc(e.message||e)}${type==='ed25519'?' — '+fa('مرورگرت Ed25519 نداره؛ ECDSA یا RSA رو امتحان کن.','this browser lacks Ed25519; try ECDSA or RSA.'):''}</p>`;
   ui.err(e);}}
 if(mode!=='rsa')bindSeg(body,v=>{type=v;
   const bitsEl=$(body,'[data-bits]');
   bitsEl.innerHTML=type==='rsa'?`<h3>${fa('طول RSA','RSA size')}</h3>`+seg([['2048','2048'],['3072','3072'],['4096','4096']],String(bits),'bits'):'';
   if(type==='rsa')bindSeg(body,x=>bits=+x,'bits');
  },'type');
 if(mode==='rsa'||type==='rsa')bindSeg(body,v=>bits=+v,'bits');
 $(body,'[data-gen]').onclick=gen;gen();
 ui.onExport(()=>mat&&dlText(mat.privatePem+'\n','anjamino-'+type+'.pem'));
 ui.onSave(()=>mat&&copy(mat.sshLine||mat.publicPem));}

/* ================= registry ================= */
const RENDER={
 'batch-images':batchImages,
 'file-inspector':fileInspector,
 'zip-tool':(b,t)=>zipTool(b,t,false),
 'zip-create':zipCreate,
 'file-type-detector':fileTypeDetector,
 'file-size-analyzer':(b,t)=>sizeAnalyzer(b,t,false),
 'batch-rename':batchRename,
 'duplicate-files':duplicateFiles,
 'file-compare':fileCompare,
 'folder-inspector':(b,t)=>sizeAnalyzer(b,t,true),
 'zip-browser':(b,t)=>zipTool(b,t,true),
 'hex-viewer':hexViewer,
 'password-generator':passwordGen,
 'passphrase-generator':passphraseGen,
 'random-string':randomString,
 'secret-generator':(b,t)=>randomBytesTool(b,t,'secret'),
 'exif-viewer':(b,t)=>exifTool(b,t,false),
 'exif-remover':(b,t)=>exifTool(b,t,true),
 'text-redactor':textRedactor,
 'jwt-inspect':jwtInspect,
 'random-hex':(b,t)=>randomBytesTool(b,t,'hex'),
 'random-base64':(b,t)=>randomBytesTool(b,t,'base64'),
 'pin-generator':pinGen,
 'file-hash':fileHash,
 'encrypt-file':(b,t)=>cryptFile(b,t,false),
 'decrypt-file':(b,t)=>cryptFile(b,t,true),
 'encrypt-text':(b,t)=>cryptText(b,t,false),
 'decrypt-text':(b,t)=>cryptText(b,t,true),
 'totp-generator':totpGen,
 'key-pair-generator':(b,t)=>keyGen(b,t,'pair'),
 'ssh-key-generator':(b,t)=>keyGen(b,t,'ssh'),
 'rsa-key-generator':(b,t)=>keyGen(b,t,'rsa'),
};
window.FilesStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang==='en'?'en':'fa';CTX=ctx||null;
  const fn=tool&&RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){body.innerHTML=`<p class="jk-err">✕ ${fa('این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.','This tool could not open in this browser; refresh, or run it in the bot.')}</p>`;}
  return true;}};
})();

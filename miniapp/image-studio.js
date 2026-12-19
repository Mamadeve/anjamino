
'use strict';
/* Anjamino Image Studio — Wave A. All processing on-device (Canvas). */
(function(){
const S={fa:{drop:'عکس رو اینجا بنداز یا انتخاب کن',choose:'انتخاب عکس',download:'دانلود نتیجه',quality:'کیفیت',format:'فرمت',width:'عرض',height:'ارتفاع',lock:'قفل نسبت',percent:'درصد',apply:'اعمال',undo:'برگردون',reset:'از اول',before:'قبل',after:'بعد',size:'حجم',dims:'ابعاد',text:'متن',color:'رنگ',bg:'پس‌زمینه',padding:'حاشیه',radius:'گردی گوشه',shadow:'سایه',frame:'قاب',none:'بدون قاب',browser:'مرورگر',phone:'موبایل',mac:'مک',win:'ویندوز',laptop:'لپ‌تاپ',crop:'برش',adjust:'تنظیم',filter:'فیلتر',draw:'نقاشی و متن',rotate:'چرخش',flipH:'برعکس افقی',flipV:'برعکس عمودی',bright:'روشنایی',contrast:'کنتراست',sat:'اشباع',hue:'رنگ‌مایه',blur:'محو',brush:'قلم',addText:'افزودن متن',free:'آزاد',original:'اصلی',batch:'چند فایل انتخاب کن؛ همه با هم انجام می‌شن.',files:'فایل',done:'انجام شد',pick:'اول عکس رو انتخاب کن رفیق.',top:'متن بالا',bottom:'متن پایین',cols:'ستون',rows:'ردیف',gap:'فاصله',vertical:'عمودی',horizontal:'افقی',tolerance:'حساسیت',threshold:'آستانه',amount:'مقدار',copy:'کپی',palette:'رنگ‌های غالب',strip:'حذف متادیتا و دانلود',meta:'اطلاعات عکس',noExif:'EXIF پیدا نشد (یا عکس JPEG نیست).',compare:'برای مقایسه دو عکس انتخاب کن.',social:'اندازه شبکه اجتماعی',placeholder:'ساخت عکس جایگزین',cb:'شبیه‌سازی کوررنگی',effects:'افکت‌ها رو بزن، پیش‌نمایش زنده‌ست.',watermark:'واترمارک متنی تکرارشونده',redact:'روی عکس بکش تا ناحیه پنهان بشه',mode:'حالت',split:'تکه‌تکه کن و زیپ دانلود کن',icons:'آیکون‌ها رو زیپ دانلود کن',letter:'حرف یا ایموجی',ascii:'هنر متنی',base64:'متن Base64 عکس',stitch:'چسباندن اسکرین‌شات‌ها',sprite:'برگه اسپرایت + JSON',gif:'ساخت GIF از چند عکس',viewer:'نمایشگر عکس',remover:'روی ناحیه بکش؛ با رنگ اطراف پر می‌شه (تقریبی)'},
en:{drop:'Drop an image here or choose one',choose:'Choose image',download:'Download result',quality:'Quality',format:'Format',width:'Width',height:'Height',lock:'Lock aspect',percent:'Percent',apply:'Apply',undo:'Undo',reset:'Reset',before:'Before',after:'After',size:'Size',dims:'Dimensions',text:'Text',color:'Color',bg:'Background',padding:'Padding',radius:'Corner radius',shadow:'Shadow',frame:'Frame',none:'None',browser:'Browser',phone:'Phone',mac:'macOS',win:'Windows',laptop:'Laptop',crop:'Crop',adjust:'Adjust',filter:'Filters',draw:'Draw & text',rotate:'Rotate',flipH:'Flip H',flipV:'Flip V',bright:'Brightness',contrast:'Contrast',sat:'Saturation',hue:'Hue',blur:'Blur',brush:'Brush',addText:'Add text',free:'Free',original:'Original',batch:'Pick multiple files; all processed together.',files:'files',done:'Done',pick:'Pick an image first.',top:'Top text',bottom:'Bottom text',cols:'Columns',rows:'Rows',gap:'Gap',vertical:'Vertical',horizontal:'Horizontal',tolerance:'Tolerance',threshold:'Threshold',amount:'Amount',copy:'Copy',palette:'Dominant colors',strip:'Strip metadata & download',meta:'Image info',noExif:'No EXIF found (or not JPEG).',compare:'Pick two images to compare.',social:'Social size',placeholder:'Generate placeholder',cb:'Color blindness simulation',effects:'Tap an effect; live preview.',watermark:'Tiled text watermark',redact:'Drag on image to hide an area',mode:'Mode',split:'Split into tiles, download ZIP',icons:'Download icons ZIP',letter:'Letter or emoji',ascii:'ASCII art',base64:'Image Base64 text',stitch:'Stitch screenshots',sprite:'Sprite sheet + JSON',gif:'Make GIF from images',viewer:'Image viewer',remover:'Drag over area; filled from surroundings (approx.)'}};
Object.assign(S.fa,{working:'دارم انجامش می‌دم…',errLoad:'این عکس باز نشد. یه فایل دیگه امتحان کن.',heic:'فرمت HEIC/HEIF توی این مرورگر باز نمی‌شه. اول توی گالری گوشی به JPG تبدیلش کن، بعد بیارش اینجا.',errEncode:'ساخت فایل خروجی نشد؛ فرمت دیگه‌ای (JPG یا WebP) رو امتحان کن.',unsupported:'این فرمت توی مرورگرت پشتیبانی نمی‌شه.',pngNote:'PNG بدون افت کیفیته و اسلایدر کیفیت روش اثری نداره؛ برای حجم کمتر WebP یا JPG رو انتخاب کن.',useWebp:'تبدیل به WebP',bigger:'از اصل بزرگ‌تر شد!',smaller:'کمتر شد',zipAll:'دانلود همه (ZIP)',dlOne:'دانلود'});
Object.assign(S.en,{working:'Working…',errLoad:'Could not open this image. Try another file.',heic:'HEIC/HEIF cannot be decoded in this browser. Convert it to JPG in your phone gallery first, then bring it here.',errEncode:'Could not encode the output; try another format (JPG or WebP).',unsupported:'That format is not supported in your browser.',pngNote:'PNG is lossless — the quality slider has no effect on it. Pick WebP or JPG for a smaller file.',useWebp:'Switch to WebP',bigger:'bigger than the original!',smaller:'smaller',zipAll:'Download all (ZIP)',dlOne:'Download'});
let L='fa'; const t=()=>S[L];
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d;};
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
function download(blob,name){if(!blob)throw new Error(t().errEncode);
 const a=document.createElement('a');const url=URL.createObjectURL(blob);
 a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);}
const toBlob=(c,type,q)=>new Promise((res,rej)=>{try{c.toBlob(b=>{
  if(!b)rej(new Error(t().errEncode));
  else if(type&&b.type&&b.type!==type)rej(new Error(t().unsupported+' ('+type+')'));
  else res(b);},type,q);}catch(e){rej(new Error(t().errEncode));}});
const isHeic=f=>/hei[cf]/i.test((f&&f.type)||'')||/\.(heic|heif)$/i.test((f&&f.name)||'');
function loadFile(file){return new Promise((res,rej)=>{
 if(!file||!file.size)return rej(new Error(t().errLoad));
 const url=URL.createObjectURL(file);const img=new Image();
 img.onload=()=>{URL.revokeObjectURL(url);res(img);};
 img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error(isHeic(file)?t().heic:t().errLoad));};
 img.src=url;});}
const errText=e=>(e&&e.message)||String(e||t().errLoad);
const debounce=(fn,ms)=>{let h=null;return(...a)=>{clearTimeout(h);h=setTimeout(()=>fn(...a),ms);};};
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function imgCanvas(img,w,h){const c=mkCanvas(w||img.naturalWidth,h||img.naturalHeight);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;}
function clone(c){const n=mkCanvas(c.width,c.height);n.getContext('2d').drawImage(c,0,0);return n;}
/* ZIP store (no compression) */
const CRC=(()=>{const tb=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tb[n]=c>>>0;}return b=>{let c=0xFFFFFFFF;for(const x of b)c=tb[(c^x)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};})();
function zipStore(files){ // [{name,data:Uint8Array}]
  const enc=new TextEncoder();let off=0;const parts=[],central=[];
  for(const f of files){const name=enc.encode(f.name),crc=CRC(f.data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,name.length,true);
    parts.push(new Uint8Array(h.buffer),name,f.data);
    const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint32(16,crc,true);ch.setUint32(20,f.data.length,true);ch.setUint32(24,f.data.length,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
    central.push(new Uint8Array(ch.buffer),name);off+=30+name.length+f.data.length;}
  const cSize=central.reduce((a,b)=>a+b.length,0);
  const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cSize,true);end.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/zip'});}
const blobBytes=async b=>new Uint8Array(await b.arrayBuffer());
/* pixel effects */
function pixels(c,fn){const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height);fn(d.data,c.width,c.height);x.putImageData(d,0,0);return c;}
const EFFECTS={
 grayscale:d=>{for(let i=0;i<d.length;i+=4){const g=.299*d[i]+.587*d[i+1]+.114*d[i+2];d[i]=d[i+1]=d[i+2]=g;}},
 sepia:d=>{for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];d[i]=Math.min(255,r*.393+g*.769+b*.189);d[i+1]=Math.min(255,r*.349+g*.686+b*.168);d[i+2]=Math.min(255,r*.272+g*.534+b*.131);}},
 invert:d=>{for(let i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2];}},
 duotone:d=>{for(let i=0;i<d.length;i+=4){const g=(.299*d[i]+.587*d[i+1]+.114*d[i+2])/255;d[i]=11+g*(227-11);d[i+1]=79+g*(154-79);d[i+2]=92+g*(45-92);}},
 posterize:d=>{for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=Math.round(d[i+k]/64)*64;},
 threshold:d=>{for(let i=0;i<d.length;i+=4){const g=.299*d[i]+.587*d[i+1]+.114*d[i+2]>128?255:0;d[i]=d[i+1]=d[i+2]=g;}},
 solarize:d=>{for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=d[i+k]>128?255-d[i+k]:d[i+k];},
 colorize:d=>{for(let i=0;i<d.length;i+=4){const g=.299*d[i]+.587*d[i+1]+.114*d[i+2];d[i]=g*.4;d[i+1]=g*.85;d[i+2]=g;}},
 gamma:d=>{for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=255*Math.pow(d[i+k]/255,.55);},
 grain:d=>{for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*42;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}},
 emboss:(d,w)=>{const s=new Uint8ClampedArray(d);for(let y=1;y<d.length/4/w;y++)for(let x=1;x<w;x++){const i=(y*w+x)*4,j=((y-1)*w+x-1)*4;const v=128+(s[i]-s[j]);d[i]=d[i+1]=d[i+2]=v;}},
 edge:(d,w,h)=>{const s=new Uint8ClampedArray(d);const g=i=>.299*s[i]+.587*s[i+1]+.114*s[i+2];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;const gx=g(i+4)-g(i-4),gy=g(i+w*4)-g(i-w*4);const v=Math.min(255,Math.abs(gx)+Math.abs(gy));d[i]=d[i+1]=d[i+2]=v;}},
 sketch:(d,w,h)=>{EFFECTS.edge(d,w,h);for(let i=0;i<d.length;i+=4){const v=255-d[i];d[i]=d[i+1]=d[i+2]=v;}},
};
function applyEffect(src,name){
 if(name==='vignette'){const c=clone(src),x=c.getContext('2d');const g=x.createRadialGradient(c.width/2,c.height/2,Math.min(c.width,c.height)*.35,c.width/2,c.height/2,Math.max(c.width,c.height)*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);return c;}
 if(name==='blur'||name==='sharpen'||name==='hue'){const c=clone(src),x=c.getContext('2d');x.filter=name==='blur'?'blur(3px)':name==='hue'?'hue-rotate(90deg)':'contrast(1.35) saturate(1.2)';x.drawImage(src,0,0);return c;}
 if(name==='pixelate'||name==='halftone'){const f=name==='pixelate'?14:7;const small=mkCanvas(src.width/f,src.height/f);small.getContext('2d').drawImage(src,0,0,small.width,small.height);const c=mkCanvas(src.width,src.height),x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(small,0,0,c.width,c.height);if(name==='halftone')pixels(c,EFFECTS.threshold);return c;}
 const c=clone(src);return pixels(c,EFFECTS[name]||EFFECTS.grayscale);}
const FILTER_LIST=[['grayscale','سیاه‌سفید / B&W'],['sepia','سپیا'],['invert','نگاتیو'],['duotone','دوتون'],['posterize','پوستر'],['threshold','آستانه'],['emboss','برجسته'],['edge','لبه'],['sketch','اسکچ'],['halftone','هافتون'],['pixelate','پیکسلی'],['colorize','رنگی'],['vignette','وینیت'],['grain','گرین'],['blur','محو'],['sharpen','شارپ'],['gamma','گاما'],['hue','چرخش رنگ'],['solarize','سولاریزه']];
/* shared UI */
function dropzone(body,multiple,onFiles,accept){
 const z=el(`<div class="drop"><div class="drop-icon">🖼️</div><p>${multiple?t().batch:t().drop}</p><button class="primary" type="button">${t().choose}</button><input type="file" accept="${accept||'image/*'}" ${multiple?'multiple':''} hidden><p class="meta dz-status" hidden></p></div>`);
 body.appendChild(z);
 const input=z.querySelector('input'),status=z.querySelector('.dz-status');
 const open=e=>{if(e){e.stopPropagation();e.preventDefault();}input.click();};
 z.querySelector('button').onclick=open;
 z.onclick=e=>{if(e.target===input||e.target.closest('button'))return;open(e);};
 const run=files=>{if(!files||!files.length)return;status.hidden=true;
   Promise.resolve().then(()=>onFiles(files)).catch(err=>{status.hidden=false;status.textContent='⚠️ '+errText(err);});};
 input.onchange=()=>{const files=[...input.files];input.value='';run(files);};
 ['dragover','dragleave','drop'].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();z.classList.toggle('over',ev==='dragover');if(ev==='drop')run([...e.dataTransfer.files]);}));
 return z;}
function exportBar(body,getCanvas,name){
 const bar=el(`<div class="exportbar"><select class="fmt"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select><label>${t().quality} <span class="qv">90</span>%<input type="range" class="q" min="10" max="100" value="90"></label><button class="primary dl" type="button">⬇ ${t().download}</button><span class="meta sz"></span><p class="meta pngnote" hidden>${t().pngNote}</p></div>`);
 body.appendChild(bar);
 const q=bar.querySelector('.q'),fmtS=bar.querySelector('.fmt'),sz=bar.querySelector('.sz');
 let seq=0;
 const upd=async()=>{const mine=++seq;bar.querySelector('.qv').textContent=q.value;
   bar.querySelector('.pngnote').hidden=fmtS.value!=='image/png';
   q.disabled=fmtS.value==='image/png';
   const c=getCanvas();if(!c){sz.textContent=t().pick;return;}
   try{const b=await toBlob(c,fmtS.value,q.value/100);if(mine!==seq)return;
     sz.textContent=fmt(b.size)+' · '+c.width+'×'+c.height;}
   catch(e){if(mine===seq)sz.textContent='⚠️ '+errText(e);}};
 const updSoon=debounce(upd,220);
 q.oninput=()=>{bar.querySelector('.qv').textContent=q.value;updSoon();};
 fmtS.onchange=upd;bar._upd=upd;
 bar.querySelector('.dl').onclick=async()=>{const c=getCanvas();
   if(!c){sz.textContent=t().pick;return;}
   try{const b=await toBlob(c,fmtS.value,q.value/100);
     download(b,(name||'anjamino')+'.'+fmtS.value.split('/')[1].replace('jpeg','jpg'));}
   catch(e){sz.textContent='⚠️ '+errText(e);}};
 return bar;}
function slider(label,min,max,val,step){return `<label class="ctl"><span>${label} <b>${val}</b></span><input type="range" min="${min}" max="${max}" value="${val}" step="${step||1}"></label>`;}
function bindSlider(root,sel,fn){const i=root.querySelector(sel);i.oninput=()=>{i.closest('.ctl').querySelector('b').textContent=i.value;fn(+i.value);};return i;}

/* ---------- Photo Editor ---------- */
function photoEditor(body,preset){
 let src=null,work=null,history=[],tab='adjust';
 const adj={bright:100,contrast:100,sat:100,hue:0,blur:0};
 body.innerHTML='';
 const stage=el(`<div class="stage" hidden><div class="canvaswrap"><canvas></canvas><div class="cropbox" hidden><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div><div class="meta info"></div></div>`);
 const tools=el(`<div class="editor-tools" hidden>
  <div class="tabs">${[['crop',t().crop],['adjust',t().adjust],['filter',t().filter],['draw',t().draw]].map(([k,v])=>`<button data-tab="${k}">${v}</button>`).join('')}</div>
  <div class="tabpage" data-page="crop">
    <div class="row wrap">${[['free',t().free],['1:1','1:1'],['4:5','4:5'],['3:4','3:4'],['16:9','16:9'],['9:16','9:16']].map(([k,v])=>`<button class="chipbtn" data-ar="${k}">${v}</button>`).join('')}</div>
    <div class="row"><button class="secondary" data-act="applyCrop">✂ ${t().apply}</button><button class="secondary" data-act="rotL">⟲ 90°</button><button class="secondary" data-act="rotR">⟳ 90°</button><button class="secondary" data-act="flipH">${t().flipH}</button><button class="secondary" data-act="flipV">${t().flipV}</button></div>
  </div>
  <div class="tabpage" data-page="adjust">
    ${slider(t().bright,0,200,100)}${slider(t().contrast,0,200,100)}${slider(t().sat,0,300,100)}${slider(t().hue,-180,180,0)}${slider(t().blur,0,10,0,.5)}
    <button class="primary" data-act="bakeAdj">${t().apply}</button>
  </div>
  <div class="tabpage" data-page="filter"><div class="filtergrid">${FILTER_LIST.map(([k,v])=>`<button data-fx="${k}">${v}</button>`).join('')}</div></div>
  <div class="tabpage" data-page="draw">
    <div class="row"><label>${t().color} <input type="color" class="dcolor" value="#E39A2D"></label><label>${t().brush} <input type="range" class="dsize" min="2" max="60" value="8"></label></div>
    <div class="row"><input type="text" class="dtext" placeholder="${t().text}"><button class="secondary" data-act="addText">${t().addText}</button></div>
    <p class="meta">${L==='fa'?'روی عکس بکش تا نقاشی کنی؛ متن وسط عکس می‌نشیند.':'Draw on the photo; text lands in the center.'}</p>
  </div>
  <div class="row"><button class="secondary" data-act="undo">↩ ${t().undo}</button><button class="secondary" data-act="reset">${t().reset}</button></div>
 </div>`);
 body.append(stage,tools);
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
 const cropbox=stage.querySelector('.cropbox');
 let exp=null;
 const render=()=>{if(!work)return;canvas.width=work.width;canvas.height=work.height;ctx.filter=`brightness(${adj.bright}%) contrast(${adj.contrast}%) saturate(${adj.sat}%) hue-rotate(${adj.hue}deg) blur(${adj.blur}px)`;ctx.drawImage(work,0,0);ctx.filter='none';
   stage.querySelector('.info').textContent=work.width+'×'+work.height;if(exp)exp._upd();};
 const push=()=>{history.push(clone(work));if(history.length>20)history.shift();};
 const commit=c=>{push();work=c;render();};
 dropzone(body,false,async files=>{const img=await loadFile(files[0]);src=imgCanvas(img);work=clone(src);history=[];stage.hidden=false;tools.hidden=false;
   if(preset&&preset.fx)work=applyEffect(work,preset.fx);
   render();if(!exp)exp=exportBar(body,()=>{const c=mkCanvas(canvas.width,canvas.height);c.getContext('2d').drawImage(canvas,0,0);return c;},'anjamino-photo');exp._upd();
   stage.scrollIntoView({behavior:'smooth'});});
 const showTab=k=>{tab=k;tools.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===k));tools.querySelectorAll('.tabpage').forEach(p=>p.hidden=p.dataset.page!==k);cropbox.hidden=k!=='crop';if(k==='crop')initCrop();};
 tools.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
 /* crop */
 let crop={x:.1,y:.1,w:.8,h:.8},ar=null;
 function initCrop(){const r=canvas.getBoundingClientRect(),wr=stage.querySelector('.canvaswrap').getBoundingClientRect();
   Object.assign(cropbox.style,{left:(r.left-wr.left+crop.x*r.width)+'px',top:(r.top-wr.top+crop.y*r.height)+'px',width:crop.w*r.width+'px',height:crop.h*r.height+'px'});}
 let drag=null;
 cropbox.addEventListener('pointerdown',e=>{drag={h:e.target.dataset.h||'move',x:e.clientX,y:e.clientY,c:{...crop}};cropbox.setPointerCapture(e.pointerId);});
 cropbox.addEventListener('pointermove',e=>{if(!drag)return;const r=canvas.getBoundingClientRect();const dx=(e.clientX-drag.x)/r.width,dy=(e.clientY-drag.y)/r.height;let c={...drag.c};
   if(drag.h==='move'){c.x=Math.min(1-c.w,Math.max(0,c.x+dx));c.y=Math.min(1-c.h,Math.max(0,c.y+dy));}
   else{if(drag.h.includes('e'))c.w=Math.max(.05,c.w+dx);if(drag.h.includes('s'))c.h=Math.max(.05,c.h+dy);if(drag.h.includes('w')){c.x+=dx;c.w-=dx;}if(drag.h.includes('n')){c.y+=dy;c.h-=dy;}
     if(ar){c.h=c.w*r.width/r.height/ar;}
     c.x=Math.max(0,c.x);c.y=Math.max(0,c.y);c.w=Math.min(1-c.x,c.w);c.h=Math.min(1-c.y,c.h);}
   crop=c;initCrop();});
 cropbox.addEventListener('pointerup',()=>drag=null);
 tools.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>{ar=b.dataset.ar==='free'?null:eval(b.dataset.ar.replace(':','/'));
   if(ar&&work){const r=canvas.getBoundingClientRect();crop.h=crop.w*r.width/r.height/ar;if(crop.y+crop.h>1)crop.h=1-crop.y;}initCrop();});
 const sliders=tools.querySelectorAll('[data-page="adjust"] input[type=range]');
 ['bright','contrast','sat','hue','blur'].forEach((k,i)=>{sliders[i].oninput=()=>{adj[k]=+sliders[i].value;sliders[i].closest('.ctl').querySelector('b').textContent=sliders[i].value;render();};});
 tools.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>commit(applyEffect(work,b.dataset.fx)));
 tools.addEventListener('click',e=>{const act=e.target.dataset&&e.target.dataset.act;if(!act||!work)return;
   if(act==='applyCrop'){const c=mkCanvas(work.width*crop.w,work.height*crop.h);c.getContext('2d').drawImage(work,work.width*crop.x,work.height*crop.y,c.width,c.height,0,0,c.width,c.height);commit(c);crop={x:.1,y:.1,w:.8,h:.8};}
   if(act==='rotL'||act==='rotR'){const c=mkCanvas(work.height,work.width),x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate((act==='rotL'?-90:90)*Math.PI/180);x.drawImage(work,-work.width/2,-work.height/2);commit(c);}
   if(act==='flipH'||act==='flipV'){const c=clone(work),x=c.getContext('2d');x.translate(act==='flipH'?c.width:0,act==='flipV'?c.height:0);x.scale(act==='flipH'?-1:1,act==='flipV'?-1:1);x.drawImage(work,0,0);commit(c);}
   if(act==='bakeAdj'){const c=mkCanvas(canvas.width,canvas.height);c.getContext('2d').drawImage(canvas,0,0);Object.assign(adj,{bright:100,contrast:100,sat:100,hue:0,blur:0});sliders.forEach((s,i)=>{s.value=[100,100,100,0,0][i];s.closest('.ctl').querySelector('b').textContent=s.value;});commit(c);}
   if(act==='addText'){const txt=tools.querySelector('.dtext').value.trim();if(!txt)return;const c=clone(work),x=c.getContext('2d');const fs=Math.max(24,c.width/12);x.font=`900 ${fs}px system-ui`;x.textAlign='center';x.lineWidth=fs/8;x.strokeStyle='rgba(0,0,0,.65)';x.fillStyle=tools.querySelector('.dcolor').value;x.strokeText(txt,c.width/2,c.height/2);x.fillText(txt,c.width/2,c.height/2);commit(c);}
   if(act==='undo'&&history.length){work=history.pop();render();}
   if(act==='reset'&&src){push();work=clone(src);render();}
 });
 /* draw */
 let drawing=false,last=null;
 canvas.addEventListener('pointerdown',e=>{if(tab!=='draw'||!work)return;push();drawing=true;const r=canvas.getBoundingClientRect();last=[(e.clientX-r.left)/r.width*work.width,(e.clientY-r.top)/r.height*work.height];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drawing)return;const r=canvas.getBoundingClientRect();const p=[(e.clientX-r.left)/r.width*work.width,(e.clientY-r.top)/r.height*work.height];
   const x=work.getContext('2d');x.strokeStyle=tools.querySelector('.dcolor').value;x.lineWidth=+tools.querySelector('.dsize').value*(work.width/r.width);x.lineCap='round';x.beginPath();x.moveTo(...last);x.lineTo(...p);x.stroke();last=p;render();});
 canvas.addEventListener('pointerup',()=>drawing=false);
 showTab(preset&&preset.tab?preset.tab:'adjust');
}

/* ---------- Screenshot Studio / mockups ---------- */
function screenshotStudio(body,framePreset){
 let src=null,out=null;
 const ctl=el(`<div class="panel2">
  <div class="row wrap">${[['none',t().none],['browser',t().browser],['mac',t().mac],['win',t().win],['phone',t().phone],['laptop',t().laptop]].map(([k,v])=>`<button class="chipbtn" data-fr="${k}">${v}</button>`).join('')}</div>
  <div class="row"><label>${t().bg} <input type="color" class="bgc" value="#0B4F5C"></label><label>${t().bg} 2 <input type="color" class="bgc2" value="#E39A2D"></label>
  <label><input type="checkbox" class="grad" checked> Gradient</label></div>
  ${slider(t().padding,0,240,64)}${slider(t().radius,0,60,18)}${slider(t().shadow,0,80,36)}
 </div><div class="stage"><canvas class="shot"></canvas></div>`);
 body.appendChild(ctl);
 let frame=framePreset||'browser';
 const draw=()=>{if(!src)return;const pad=+ctl.querySelectorAll('input[type=range]')[0].value,rad=+ctl.querySelectorAll('input[type=range]')[1].value,sh=+ctl.querySelectorAll('input[type=range]')[2].value;
  const barH=frame==='none'?0:frame==='phone'?0:44, bez=frame==='phone'?16:0;
  const W=src.width+pad*2+bez*2,H=src.height+pad*2+barH+bez*2+(frame==='laptop'?26:0);
  out=mkCanvas(W,H);const x=out.getContext('2d');
  if(ctl.querySelector('.grad').checked){const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,ctl.querySelector('.bgc').value);g.addColorStop(1,ctl.querySelector('.bgc2').value);x.fillStyle=g;}else x.fillStyle=ctl.querySelector('.bgc').value;
  x.fillRect(0,0,W,H);
  const ix=pad+bez,iy=pad+bez+barH;
  x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=sh;x.shadowOffsetY=sh/3;
  x.beginPath();x.roundRect(ix-bez,iy-barH-bez,src.width+bez*2,src.height+barH+bez*2,rad+bez);x.fillStyle=frame==='phone'?'#111':'#fff';x.fill();x.restore();
  if(barH){x.save();x.beginPath();x.roundRect(ix,iy-barH,src.width,barH,[rad,rad,0,0]);x.clip();x.fillStyle=frame==='win'?'#e8e8e8':'#f3f3f3';x.fillRect(ix,iy-barH,src.width,barH);
    if(frame==='mac'||frame==='browser'){['#ff5f57','#febc2e','#28c840'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.arc(ix+22+i*24,iy-barH/2,7,0,7);x.fill();});}
    if(frame==='browser'){x.fillStyle='#fff';x.beginPath();x.roundRect(ix+96,iy-barH+9,Math.min(420,src.width-130),26,13);x.fill();x.fillStyle='#666';x.font='14px system-ui';x.fillText('anjamino.pages.dev',ix+112,iy-barH+27);}
    if(frame==='win'){x.fillStyle='#333';x.font='16px system-ui';x.fillText('—  ▢  ✕',ix+src.width-90,iy-barH+28);}
    x.restore();}
  x.save();x.beginPath();x.roundRect(ix,iy,src.width,src.height,frame==='phone'?rad:Math.min(rad,12));x.clip();x.drawImage(src,ix,iy);x.restore();
  if(frame==='laptop'){x.fillStyle='#222';x.beginPath();x.roundRect(pad-30,H-pad+2,src.width+60,18,8);x.fill();}
  const prev=ctl.querySelector('.shot');prev.width=W;prev.height=H;prev.getContext('2d').drawImage(out,0,0);if(exp)exp._upd();};
 let exp=null;
 dropzone(body,false,async f=>{src=imgCanvas(await loadFile(f[0]));draw();if(!exp)exp=exportBar(body,()=>out,'anjamino-shot');exp._upd();});
 ctl.querySelectorAll('[data-fr]').forEach(b=>{b.classList.toggle('active',b.dataset.fr===frame);b.onclick=()=>{frame=b.dataset.fr;ctl.querySelectorAll('[data-fr]').forEach(x=>x.classList.toggle('active',x===b));draw();};});
 ctl.querySelectorAll('input').forEach(i=>i.oninput=()=>{if(i.type==='range')i.closest('.ctl').querySelector('b').textContent=i.value;draw();});
}

/* ---------- Compressor / converter / resizer (batch) ---------- */
function batchTool(body,mode,fmtPreset){
 let results=[],files=[],urls=[],seq=0;
 const ctl=el(`<div class="panel2"><div class="row">
   <label>${t().format} <select class="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp" ${mode==='compress'?'selected':''}>WebP</option></select></label>
   <label>${t().width} <input type="number" class="w" value="0"></label>
   <label>${t().height} <input type="number" class="h" value="0"></label>
   <label><input type="checkbox" class="lock" checked> ${t().lock}</label>
   <label>${t().percent} <input type="number" class="pc" value="100"></label></div>
   ${slider(t().quality,5,100,mode==='compress'?72:90)}
   <p class="meta pngnote" hidden>${t().pngNote} <button class="secondary usewebp" type="button">${t().useWebp}</button></p>
   <p class="meta status" hidden></p>
   <div class="compare" hidden><div><span class="blab">${t().before}</span><img class="bimg"></div><div><span class="alab">${t().after}</span><img class="aimg"></div></div>
   <div class="filelist"></div>
   <button class="primary zipall" type="button" hidden>⬇ ${t().zipAll}</button></div>`);
 body.appendChild(ctl);
 if(fmtPreset)ctl.querySelector('.fmt').value=fmtPreset;
 const q=ctl.querySelector('input[type=range]'),status=ctl.querySelector('.status');
 const setStatus=m=>{status.hidden=!m;status.textContent=m||'';};
 const syncPng=()=>{const png=ctl.querySelector('.fmt').value==='image/png';
   ctl.querySelector('.pngnote').hidden=!png;q.disabled=png;};
 ctl.querySelector('.usewebp').onclick=()=>{ctl.querySelector('.fmt').value='image/webp';syncPng();run();};
 async function run(){if(!files.length)return;const mine=++seq;
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];results=[];
  const list=ctl.querySelector('.filelist');list.innerHTML='';
  ctl.querySelector('.zipall').hidden=true;syncPng();setStatus(t().working);
  const fmtS=ctl.querySelector('.fmt').value;
  for(const f of files){
   try{
    const img=await loadFile(f);if(mine!==seq)return;
    let w=img.naturalWidth,h=img.naturalHeight;
    const pc=+ctl.querySelector('.pc').value||100;w*=pc/100;h*=pc/100;
    const tw=+ctl.querySelector('.w').value,th=+ctl.querySelector('.h').value;
    if(tw&&th&&!ctl.querySelector('.lock').checked){w=tw;h=th;}
    else if(tw){h*=tw/w;w=tw;}else if(th){w*=th/h;h=th;}
    const c=imgCanvas(img,w,h);
    const blob=await toBlob(c,fmtS,q.value/100);if(mine!==seq)return;
    const name=f.name.replace(/\.[^.]+$/,'')+'.'+fmtS.split('/')[1].replace('jpeg','jpg');
    results.push({name,blob});
    const pct=f.size?Math.round((1-blob.size/f.size)*100):0;
    const row=el(`<div class="filerow"><img alt=""><div><strong></strong><small>${img.naturalWidth}×${img.naturalHeight} → ${c.width}×${c.height}<br>${fmt(f.size)} → ${fmt(blob.size)} (${pct>=0?pct+'% '+t().smaller:'⚠️ '+Math.abs(pct)+'% '+t().bigger})</small></div><button class="secondary" type="button">⬇ ${t().dlOne}</button></div>`);
    const u=URL.createObjectURL(blob);urls.push(u);row.querySelector('img').src=u;
    row.querySelector('strong').textContent=name;
    row.querySelector('button').onclick=()=>{try{download(blob,name);}catch(e){setStatus('⚠️ '+errText(e));}};
    list.appendChild(row);
    if(results.length===1){const cmp=ctl.querySelector('.compare');cmp.hidden=false;
      const bu=URL.createObjectURL(f),au=URL.createObjectURL(blob);urls.push(bu,au);
      cmp.querySelector('.bimg').src=bu;cmp.querySelector('.aimg').src=au;
      cmp.querySelector('.blab').textContent=`${t().before} · ${fmt(f.size)} · ${img.naturalWidth}×${img.naturalHeight}`;
      cmp.querySelector('.alab').textContent=`${t().after} · ${fmt(blob.size)} · ${c.width}×${c.height}`;}
   }catch(e){if(mine!==seq)return;
    const row=el(`<div class="filerow"><div><strong></strong><small>⚠️ ${errText(e)}</small></div></div>`);
    row.querySelector('strong').textContent=f.name;list.appendChild(row);}
  }
  if(mine!==seq)return;
  setStatus(results.length?t().done+' · '+results.length+' '+t().files:'⚠️ '+t().errLoad);
  const zipBtn=ctl.querySelector('.zipall');
  zipBtn.hidden=results.length<2;
  zipBtn.textContent=`⬇ ${t().zipAll} (${results.length})`;}
 const runSoon=debounce(run,260);
 q.oninput=()=>{q.closest('.ctl').querySelector('b').textContent=q.value;runSoon();};
 ctl.querySelectorAll('select,input[type=number],input[type=checkbox]').forEach(i=>i.onchange=()=>{syncPng();runSoon();});
 syncPng();
 ctl.querySelector('.zipall').onclick=async()=>{try{
   download(zipStore(await Promise.all(results.map(async r=>({name:r.name,data:await blobBytes(r.blob)})))),'anjamino-images.zip');
  }catch(e){setStatus('⚠️ '+errText(e));}};
 dropzone(body,true,f=>{files=f;run();},'image/*,.heic,.heif,.avif,.bmp');
}
/* ---------- Metadata / EXIF ---------- */
function parseExif(buf){const v=new DataView(buf);if(v.getUint16(0)!==0xFFD8)return null;let o=2;
 while(o<v.byteLength-4){const marker=v.getUint16(o);const len=v.getUint16(o+2);
  if(marker===0xFFE1&&v.getUint32(o+4)===0x45786966){const t0=o+10;const le=v.getUint16(t0)===0x4949;const g16=x=>v.getUint16(x,le),g32=x=>v.getUint32(x,le);
   const tags={0x010F:'Make',0x0110:'Model',0x0132:'DateTime',0x0112:'Orientation',0x0100:'Width',0x0101:'Height',0x013B:'Artist',0x829A:'Exposure',0x829D:'FNumber',0x8827:'ISO',0x920A:'FocalLength'};
   const out={};const readIFD=off=>{const n=g16(off);for(let i=0;i<n;i++){const e=off+2+i*12,tag=g16(e),type=g16(e+2),cnt=g32(e+4);if(!tags[tag])continue;
     if(type===2){const p=cnt<=4?e+8:t0+g32(e+8);let s='';for(let k=0;k<cnt-1;k++)s+=String.fromCharCode(v.getUint8(p+k));out[tags[tag]]=s;}
     else if(type===3)out[tags[tag]]=g16(e+8);else if(type===4)out[tags[tag]]=g32(e+8);
     else if(type===5){const p=t0+g32(e+8);out[tags[tag]]=(g32(p)/g32(p+4)).toFixed(3);}}};
   readIFD(t0+g32(t0+4));return out;}
  o+=2+len;}return null;}
function metadataTool(body,stripOnly){
 const out=el(`<div class="panel2"><div class="out meta-out"></div><img class="preview" hidden></div>`);body.appendChild(out);
 dropzone(body,false,async f=>{const file=f[0];const img=await loadFile(file);const buf=await file.arrayBuffer();const ex=parseExif(buf);
  const lines=[`${t().dims}: ${img.naturalWidth}×${img.naturalHeight}`,`${t().size}: ${fmt(file.size)}`,`Type: ${file.type||'-'}`,`Name: ${file.name}`];
  if(ex&&Object.keys(ex).length)for(const[k,v]of Object.entries(ex))lines.push(`${k}: ${v}`);else lines.push(t().noExif);
  out.querySelector('.meta-out').textContent=lines.join('\n');
  const prev=out.querySelector('.preview');
  if(prev._url)URL.revokeObjectURL(prev._url);
  prev._url=URL.createObjectURL(file);prev.src=prev._url;prev.hidden=false;
  out.querySelectorAll('.stripbtn').forEach(b=>b.remove());
  const btn=el(`<button class="primary stripbtn" type="button">${t().strip}</button>`);out.appendChild(btn);
  btn.onclick=async()=>{try{const c=imgCanvas(img);
    download(await toBlob(c,file.type==='image/png'?'image/png':'image/jpeg',.95),'anjamino-clean.'+(file.type==='image/png'?'png':'jpg'));}
   catch(e){out.querySelector('.meta-out').textContent+='\n⚠️ '+errText(e);}};});}

/* ---------- generic single-image transform tool ---------- */
function singleTool(body,setup){
 let src=null,out=null,exp=null;
 const ctl=el(`<div class="panel2"></div><div class="stage"><canvas class="prev"></canvas><div class="meta info"></div></div>`);
 body.appendChild(ctl);
 const api={ctl:ctl.querySelector('.panel2'),get src(){return src;},
  set(c){out=c;const p=ctl.querySelector('.prev');p.width=c.width;p.height=c.height;p.getContext('2d').drawImage(c,0,0);
    ctl.querySelector('.info').textContent=c.width+'×'+c.height;if(exp)exp._upd();},
  redraw(){if(src&&api.onDraw)api.set(api.onDraw(clone(src)));}};
 setup(api);
 dropzone(body,false,async f=>{src=imgCanvas(await loadFile(f[0]));api.redraw();
   if(!exp)exp=exportBar(body,()=>out,'anjamino-image');exp._upd();});
 return api;}
function effectsTool(body,preset){
 singleTool(body,api=>{api.ctl.innerHTML=`<p class="meta">${t().effects}</p><div class="filtergrid">${FILTER_LIST.map(([k,v])=>`<button data-fx="${k}">${v}</button>`).join('')}</div>`;
  let cur=preset||'grayscale';
  api.onDraw=c=>applyEffect(c,cur);
  api.ctl.querySelectorAll('[data-fx]').forEach(b=>{b.classList.toggle('active',b.dataset.fx===cur);b.onclick=()=>{cur=b.dataset.fx;api.ctl.querySelectorAll('[data-fx]').forEach(x=>x.classList.toggle('active',x===b));api.redraw();};});});}
function watermarkTool(body){singleTool(body,api=>{
 api.ctl.innerHTML=`<div class="row"><input type="text" class="wt" value="Anjamino" placeholder="${t().text}"><label>${t().color} <input type="color" class="wc" value="#ffffff"></label></div>${slider(t().amount,5,80,35)}`;
 api.onDraw=c=>{const x=c.getContext('2d');const txt=api.ctl.querySelector('.wt').value||'Anjamino';const fs=Math.max(18,c.width/14);
  x.font=`800 ${fs}px system-ui`;x.fillStyle=api.ctl.querySelector('.wc').value;x.globalAlpha=+api.ctl.querySelector('input[type=range]').value/100;
  x.save();x.translate(c.width/2,c.height/2);x.rotate(-.45);const stepX=x.measureText(txt).width+fs*2,stepY=fs*3;
  for(let yy=-c.height;yy<c.height;yy+=stepY)for(let xx=-c.width;xx<c.width;xx+=stepX)x.fillText(txt,xx,yy);
  x.restore();return c;};
 api.ctl.querySelectorAll('input').forEach(i=>i.oninput=()=>{if(i.type==='range')i.closest('.ctl').querySelector('b').textContent=i.value;api.redraw();});});}
function memeTool(body,captionOnly){singleTool(body,api=>{
 api.ctl.innerHTML=captionOnly?`<div class="row"><input type="text" class="ct" placeholder="${t().text}"><label>${t().bg} <input type="color" class="cb" value="#111111"></label></div>`
  :`<div class="row"><input type="text" class="mt" placeholder="${t().top}"><input type="text" class="mb" placeholder="${t().bottom}"></div>`;
 api.onDraw=c=>{const x=c.getContext('2d');
  if(captionOnly){const bar=Math.max(56,c.height*.14);const n=mkCanvas(c.width,c.height+bar),nx=n.getContext('2d');
    nx.fillStyle=api.ctl.querySelector('.cb').value;nx.fillRect(0,0,n.width,n.height);nx.drawImage(c,0,0);
    nx.fillStyle='#fff';nx.font=`700 ${bar*.42}px system-ui`;nx.textAlign='center';nx.fillText(api.ctl.querySelector('.ct').value,c.width/2,c.height+bar*.68);return n;}
  const draw=(txt,y)=>{if(!txt)return;let fs=c.width/9;x.font=`900 ${fs}px Impact,system-ui`;while(x.measureText(txt.toUpperCase()).width>c.width*.94&&fs>14){fs*=.92;x.font=`900 ${fs}px Impact,system-ui`;}
    x.textAlign='center';x.lineWidth=fs/7;x.strokeStyle='#000';x.fillStyle='#fff';x.strokeText(txt.toUpperCase(),c.width/2,y);x.fillText(txt.toUpperCase(),c.width/2,y);};
  draw(api.ctl.querySelector('.mt').value,c.height*.13);draw(api.ctl.querySelector('.mb').value,c.height*.95);return c;};
 api.ctl.querySelectorAll('input').forEach(i=>i.oninput=api.redraw);});}
function paletteTool(body){singleTool(body,api=>{
 api.ctl.innerHTML=`<p class="meta">${t().palette}</p><div class="swatches"></div>`;
 api.onDraw=c=>{const small=mkCanvas(80,80);small.getContext('2d').drawImage(c,0,0,80,80);
  const d=small.getContext('2d').getImageData(0,0,80,80).data;const buckets={};
  for(let i=0;i<d.length;i+=16){const r=d[i]&0xE0,g=d[i+1]&0xE0,b=d[i+2]&0xE0;const k=r+','+g+','+b;buckets[k]=(buckets[k]||0)+1;}
  const top=Object.entries(buckets).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k])=>{const[r,g,b]=k.split(',').map(Number);return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();});
  api.ctl.querySelector('.swatches').innerHTML=top.map(hex=>`<button class="swatch" style="background:${hex}" data-hex="${hex}"><span>${hex}</span></button>`).join('')+
   `<div class="out">CSS:\n${top.map((hex,i)=>`--color-${i+1}: ${hex};`).join('\n')}</div>`;
  api.ctl.querySelectorAll('.swatch').forEach(s=>s.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(s.dataset.hex));
  return c;};});}
function bgRemoveTool(body,mode){singleTool(body,api=>{
 api.ctl.innerHTML=`${slider(t().tolerance,5,120,42)}<p class="meta">${mode==='signature'?(L==='fa'?'امضا روی کاغذ سفید رو شفاف می‌کنه.':'Makes a signature on white paper transparent.'):mode==='green'?(L==='fa'?'پرده سبز/آبی رو حذف می‌کنه.':'Removes green/blue screen.'):mode==='white'?(L==='fa'?'سفید رو شفاف می‌کنه.':'Makes white transparent.'):(L==='fa'?'رنگ گوشه‌ها رو پس‌زمینه می‌گیره و شفاف می‌کنه.':'Corner color becomes transparent.')}</p>`;
 api.onDraw=c=>{const tol=+api.ctl.querySelector('input[type=range]').value;
  return pixels(c,(d,w,h)=>{let tr=255,tg=255,tb=255;
   if(mode==='solid'){const i=0;tr=d[i];tg=d[i+1];tb=d[i+2];}
   for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];let dist;
    if(mode==='green')dist=Math.max(g-r,g-b)*2.2;
    else if(mode==='signature'){const lum=.299*r+.587*g+.114*b;d[i]=d[i+1]=d[i+2]=20;d[i+3]=Math.max(0,Math.min(255,(255-lum)*2.2));continue;}
    else dist=Math.hypot(r-tr,g-tg,b-tb);
    const a=mode==='green'?255-Math.max(0,Math.min(255,(dist-tol)*4)):Math.max(0,Math.min(255,(dist-tol)*3));
    d[i+3]=Math.min(d[i+3],a);}});};
 api.ctl.querySelector('input[type=range]').oninput=e=>{e.target.closest('.ctl').querySelector('b').textContent=e.target.value;api.redraw();};});}
function borderTool(body,mode){singleTool(body,api=>{
 api.ctl.innerHTML=`${slider(t().padding,0,200,mode==='border'?40:0)}${slider(t().radius,0,50,mode==='rounded'?18:0)}<div class="row"><label>${t().bg} <input type="color" class="bc" value="#F7F0DF"></label></div>`;
 api.onDraw=c=>{const pad=+api.ctl.querySelectorAll('input[type=range]')[0].value,rad=+api.ctl.querySelectorAll('input[type=range]')[1].value;
  const n=mkCanvas(c.width+pad*2,c.height+pad*2),x=n.getContext('2d');
  x.fillStyle=api.ctl.querySelector('.bc').value;x.fillRect(0,0,n.width,n.height);
  x.save();x.beginPath();
  if(mode==='circle'){const r=Math.min(c.width,c.height)/2;x.arc(n.width/2,n.height/2,r,0,7);}
  else x.roundRect(pad,pad,c.width,c.height,rad/100*Math.min(c.width,c.height));
  x.clip();x.drawImage(c,pad,pad);x.restore();return n;};
 api.ctl.querySelectorAll('input').forEach(i=>i.oninput=()=>{if(i.type==='range')i.closest('.ctl').querySelector('b').textContent=i.value;api.redraw();});});}
function cbTool(body){singleTool(body,api=>{
 const mats={protan:[.567,.433,0,.558,.442,0,0,.242,.758],deutan:[.625,.375,0,.7,.3,0,0,.3,.7],tritan:[.95,.05,0,0,.433,.567,0,.475,.525],mono:null};
 api.ctl.innerHTML=`<p class="meta">${t().cb}</p><div class="row wrap">${Object.keys(mats).map(k=>`<button class="chipbtn" data-cb="${k}">${k}</button>`).join('')}</div>`;
 let cur='protan';api.onDraw=c=>pixels(c,d=>{const m=mats[cur];
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];
   if(!m){const y=.299*r+.587*g+.114*b;d[i]=d[i+1]=d[i+2]=y;}
   else{d[i]=r*m[0]+g*m[1]+b*m[2];d[i+1]=r*m[3]+g*m[4]+b*m[5];d[i+2]=r*m[6]+g*m[7]+b*m[8];}}});
 api.ctl.querySelectorAll('[data-cb]').forEach(b=>{b.classList.toggle('active',b.dataset.cb===cur);b.onclick=()=>{cur=b.dataset.cb;api.ctl.querySelectorAll('[data-cb]').forEach(x=>x.classList.toggle('active',x===b));api.redraw();};});});}
function redactTool(body,mode){
 let src=null,out=null;
 const ctl=el(`<div class="panel2"><p class="meta">${mode==='remover'?t().remover:t().redact}</p>
  <div class="row wrap">${[['blur','Blur'],['pixel','Pixel'],['black','Black']].map(([k,v])=>`<button class="chipbtn" data-m="${k}">${v}</button>`).join('')}</div></div>
  <div class="stage"><canvas class="prev"></canvas></div>`);
 body.appendChild(ctl);let m=mode==='pixelate'?'pixel':'blur',exp=null,start=null;
 const prev=ctl.querySelector('.prev');
 const show=()=>{prev.width=out.width;prev.height=out.height;prev.getContext('2d').drawImage(out,0,0);if(exp)exp._upd();};
 ctl.querySelectorAll('[data-m]').forEach(b=>{b.classList.toggle('active',b.dataset.m===m);b.onclick=()=>{m=b.dataset.m;ctl.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('active',x===b));};});
 const pos=e=>{const r=prev.getBoundingClientRect();return[(e.clientX-r.left)/r.width*out.width,(e.clientY-r.top)/r.height*out.height];};
 prev.addEventListener('pointerdown',e=>{if(!out)return;start=pos(e);prev.setPointerCapture(e.pointerId);});
 prev.addEventListener('pointerup',e=>{if(!start)return;const[x2,y2]=pos(e);const x=Math.min(start[0],x2),y=Math.min(start[1],y2),w=Math.abs(x2-start[0]),h=Math.abs(y2-start[1]);start=null;
  if(w<4||h<4)return;const ctx=out.getContext('2d');
  if(mode==='remover'){ctx.save();ctx.filter='blur(18px)';ctx.drawImage(out,x-w*.2,y-h*.2,w*1.4,h*1.4,x,y,w,h);ctx.restore();}
  else if(m==='black'){ctx.fillStyle='#000';ctx.fillRect(x,y,w,h);}
  else if(m==='pixel'){const s=mkCanvas(Math.max(1,w/14),Math.max(1,h/14));s.getContext('2d').drawImage(out,x,y,w,h,0,0,s.width,s.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(s,x,y,w,h);ctx.imageSmoothingEnabled=true;}
  else{ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.filter='blur(14px)';ctx.drawImage(out,0,0);ctx.restore();}
  show();});
 dropzone(body,false,async f=>{src=imgCanvas(await loadFile(f[0]));out=clone(src);show();if(!exp)exp=exportBar(body,()=>out,'anjamino-redacted');exp._upd();});}

/* ---------- multi-image tools ---------- */
function multiTool(body,mode){
 const ctl=el(`<div class="panel2">
  ${mode==='split'?`<div class="row"><label>${t().cols} <input type="number" class="cols" value="3" min="1" max="10"></label><label>${t().rows} <input type="number" class="rows" value="3" min="1" max="10"></label></div><p class="meta">${t().split}</p>`:''}
  ${mode==='combine'||mode==='stitch-v'||mode==='stitch-h'?`<div class="row"><label>${t().gap} <input type="number" class="gap" value="0"></label><label>${t().bg} <input type="color" class="bgc" value="#ffffff"></label></div>`:''}
  ${mode==='contact'||mode==='sprite'?`<div class="row"><label>${t().cols} <input type="number" class="cols" value="4" min="1" max="12"></label><label>${t().gap} <input type="number" class="gap" value="12"></label></div>`:''}
  <div class="stage"><canvas class="prev"></canvas></div>
  <button class="primary act" hidden>⬇</button><div class="out meta"></div></div>`);
 body.appendChild(ctl);let imgs=[],files=[],out=null,exp=null;
 const prev=ctl.querySelector('.prev'),act=ctl.querySelector('.act');
 const show=c=>{out=c;prev.width=c.width;prev.height=c.height;prev.getContext('2d').drawImage(c,0,0);if(exp)exp._upd();};
 async function run(){if(!imgs.length)return;
  if(mode==='split'){const cols=+ctl.querySelector('.cols').value,rows=+ctl.querySelector('.rows').value;const img=imgs[0];
    show(imgCanvas(img));act.hidden=false;act.textContent='⬇ ZIP';
    act.onclick=async()=>{const parts=[];const tw=img.naturalWidth/cols,th=img.naturalHeight/rows;
      for(let r=0;r<rows;r++)for(let cI=0;cI<cols;cI++){const c=mkCanvas(tw,th);c.getContext('2d').drawImage(img,cI*tw,r*th,tw,th,0,0,tw,th);
        parts.push({name:`tile-${r+1}-${cI+1}.png`,data:await blobBytes(await toBlob(c,'image/png'))});}
      download(zipStore(parts),'anjamino-tiles.zip');};return;}
  if(mode==='combine'||mode.startsWith('stitch')){const vert=mode!=='stitch-h';const gap=+ctl.querySelector('.gap').value||0;
    const W=vert?Math.max(...imgs.map(i=>i.naturalWidth)):imgs.reduce((a,i)=>a+i.naturalWidth,0)+gap*(imgs.length-1);
    const H=vert?imgs.reduce((a,i)=>a+i.naturalHeight*(W/i.naturalWidth),0)+gap*(imgs.length-1):Math.max(...imgs.map(i=>i.naturalHeight));
    const c=mkCanvas(W,H),x=c.getContext('2d');x.fillStyle=ctl.querySelector('.bgc').value;x.fillRect(0,0,W,H);let p=0;
    for(const img of imgs){if(vert){const h=img.naturalHeight*(W/img.naturalWidth);x.drawImage(img,0,p,W,h);p+=h+gap;}else{x.drawImage(img,p,0);p+=img.naturalWidth+gap;}}
    show(c);}
  if(mode==='contact'||mode==='sprite'){const cols=+ctl.querySelector('.cols').value,gap=+ctl.querySelector('.gap').value;
    const cell=mode==='sprite'?Math.max(...imgs.map(i=>Math.max(i.naturalWidth,i.naturalHeight))):320;
    const rows=Math.ceil(imgs.length/cols);const labelH=mode==='contact'?34:0;
    const c=mkCanvas(cols*cell+(cols+1)*gap,rows*(cell+labelH)+(rows+1)*gap),x=c.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);const meta={};
    imgs.forEach((img,i)=>{const cx=gap+(i%cols)*(cell+gap),cy=gap+Math.floor(i/cols)*(cell+labelH+gap);
      const s=Math.min(cell/img.naturalWidth,cell/img.naturalHeight);const w=img.naturalWidth*s,h=img.naturalHeight*s;
      x.drawImage(img,cx+(cell-w)/2,cy+(cell-h)/2,w,h);
      meta[files[i].name]={x:cx,y:cy,width:cell,height:cell};
      if(labelH){x.fillStyle='#222';x.font='20px system-ui';x.textAlign='center';x.fillText(files[i].name.slice(0,26),cx+cell/2,cy+cell+24);}});
    show(c);
    if(mode==='sprite'){act.hidden=false;act.textContent='⬇ ZIP (PNG+JSON+CSS)';
      act.onclick=async()=>{const css=Object.entries(meta).map(([n,m])=>`.sprite-${n.replace(/\W+/g,'-')}{background-position:-${m.x}px -${m.y}px;width:${m.width}px;height:${m.height}px;}`).join('\n');
        download(zipStore([{name:'sprite.png',data:await blobBytes(await toBlob(c,'image/png'))},
        {name:'sprite.json',data:new TextEncoder().encode(JSON.stringify(meta,null,2))},
        {name:'sprite.css',data:new TextEncoder().encode(css)}]),'anjamino-sprite.zip');};}}
  if(mode==='compare'&&imgs.length>=2){const[a,b]=imgs;const W=Math.max(a.naturalWidth,b.naturalWidth),H=Math.max(a.naturalHeight,b.naturalHeight);
    const c=mkCanvas(W,H),x=c.getContext('2d');x.drawImage(a,0,0);
    x.save();x.beginPath();x.rect(W/2,0,W/2,H);x.clip();x.drawImage(b,0,0);x.restore();
    x.fillStyle='#E39A2D';x.fillRect(W/2-2,0,4,H);show(c);
    ctl.querySelector('.out').textContent=`A ${a.naturalWidth}×${a.naturalHeight} ${fmt(files[0].size)} · B ${b.naturalWidth}×${b.naturalHeight} ${fmt(files[1].size)}`;}
  if(mode==='viewer'){show(imgCanvas(imgs[0]));ctl.querySelector('.out').textContent=files.map((f,i)=>`${i+1}. ${f.name} ${imgs[i].naturalWidth}×${imgs[i].naturalHeight} ${fmt(f.size)}`).join('\n');}
  if(!exp&&mode!=='split')exp=exportBar(body,()=>out,'anjamino-image');if(exp)exp._upd();}
 ctl.querySelectorAll('input').forEach(i=>i.onchange=()=>Promise.resolve(run()).catch(e=>{ctl.querySelector('.out').textContent='⚠️ '+errText(e);}));
 dropzone(body,mode!=='split',async f=>{files=f;imgs=await Promise.all(f.map(loadFile));await run();});}

/* ---------- icons / favicon ---------- */
function iconsTool(body,mode){
 const ctl=el(`<div class="panel2">
  ${mode==='letter'?`<div class="row"><input type="text" class="letter" value="A" maxlength="4" placeholder="${t().letter}"><label>${t().bg} <input type="color" class="bgc" value="#0B4F5C"></label><label>${t().color} <input type="color" class="fgc" value="#F7F0DF"></label></div>`:''}
  <div class="stage"><canvas class="prev" width="256" height="256"></canvas></div>
  <button class="primary act" hidden>${t().icons}</button></div>`);
 body.appendChild(ctl);let src=null;
 const prev=ctl.querySelector('.prev');
 function drawLetter(){const c=mkCanvas(512,512),x=c.getContext('2d');x.fillStyle=ctl.querySelector('.bgc').value;
  x.beginPath();x.roundRect(0,0,512,512,96);x.fill();x.fillStyle=ctl.querySelector('.fgc').value;
  x.font='900 300px system-ui';x.textAlign='center';x.textBaseline='middle';
  x.fillText(ctl.querySelector('.letter').value||'A',256,276);src=c;show();}
 function show(){prev.getContext('2d').clearRect(0,0,256,256);prev.getContext('2d').drawImage(src,0,0,256,256);ctl.querySelector('.act').hidden=false;}
 ctl.querySelector('.act').onclick=async()=>{try{
  const sizes=[16,32,48,64,128,180,192,256,512];const parts=[];
  for(const s of sizes){const c=mkCanvas(s,s);c.getContext('2d').drawImage(src,0,0,s,s);
    parts.push({name:`icon-${s}.png`,data:await blobBytes(await toBlob(c,'image/png'))});}
  /* ICO with PNG entries */
  const icoSizes=[16,32,48];const pngs=[];
  for(const s of icoSizes){const c=mkCanvas(s,s);c.getContext('2d').drawImage(src,0,0,s,s);pngs.push({s,data:await blobBytes(await toBlob(c,'image/png'))});}
  const head=new DataView(new ArrayBuffer(6+16*pngs.length));head.setUint16(2,1,true);head.setUint16(4,pngs.length,true);
  let off=6+16*pngs.length;pngs.forEach((p,i)=>{const o=6+i*16;head.setUint8(o,p.s===256?0:p.s);head.setUint8(o+1,p.s===256?0:p.s);
    head.setUint16(o+4,1,true);head.setUint16(o+6,32,true);head.setUint32(o+8,p.data.length,true);head.setUint32(o+12,off,true);off+=p.data.length;});
  const ico=new Blob([new Uint8Array(head.buffer),...pngs.map(p=>p.data)],{type:'image/x-icon'});
  parts.push({name:'favicon.ico',data:await blobBytes(ico)});
  parts.push({name:'site.webmanifest',data:new TextEncoder().encode(JSON.stringify({name:'Anjamino',icons:sizes.map(s=>({src:`icon-${s}.png`,sizes:s+'x'+s,type:'image/png'}))},null,2))});
  download(zipStore(parts),'anjamino-icons.zip');}catch(e){ctl.insertAdjacentHTML('beforeend','<p class="meta">⚠️ '+errText(e)+'</p>');}};
 if(mode==='letter'){ctl.querySelectorAll('input').forEach(i=>i.oninput=drawLetter);drawLetter();}
 else dropzone(body,false,async f=>{src=imgCanvas(await loadFile(f[0]));show();});}

/* ---------- social / placeholder / ascii / base64 ---------- */
const SOCIAL=[['Instagram Post 1080×1080',1080,1080],['Instagram Story 1080×1920',1080,1920],['Instagram Portrait 1080×1350',1080,1350],['X Post 1600×900',1600,900],['X Header 1500×500',1500,500],['LinkedIn Post 1200×627',1200,627],['LinkedIn Banner 1584×396',1584,396],['YouTube Thumb 1280×720',1280,720],['YouTube Banner 2560×1440',2560,1440],['OG Image 1200×630',1200,630],['Profile 800×800',800,800]];
function socialTool(body,presetIdx){singleTool(body,api=>{
 api.ctl.innerHTML=`<label>${t().social} <select class="soc">${SOCIAL.map((s,i)=>`<option value="${i}" ${i===presetIdx?'selected':''}>${s[0]}</option>`).join('')}</select></label>`;
 api.onDraw=c=>{const[,W,H]=SOCIAL[+api.ctl.querySelector('.soc').value];const n=mkCanvas(W,H),x=n.getContext('2d');
  const s=Math.max(W/c.width,H/c.height);x.drawImage(c,(W-c.width*s)/2,(H-c.height*s)/2,c.width*s,c.height*s);return n;};
 api.ctl.querySelector('.soc').onchange=api.redraw;});}
function placeholderTool(body){
 const ctl=el(`<div class="panel2"><div class="row"><label>${t().width} <input type="number" class="w" value="800"></label>
 <label>${t().height} <input type="number" class="h" value="600"></label>
 <label>${t().bg} <input type="color" class="bgc" value="#0B4F5C"></label>
 <label>${t().color} <input type="color" class="fgc" value="#F7F0DF"></label></div>
 <input type="text" class="pt" placeholder="${t().text}">
 <div class="stage"><canvas class="prev"></canvas></div></div>`);
 body.appendChild(ctl);let out=null;
 const draw=()=>{const W=+ctl.querySelector('.w').value||800,H=+ctl.querySelector('.h').value||600;
  out=mkCanvas(W,H);const x=out.getContext('2d');x.fillStyle=ctl.querySelector('.bgc').value;x.fillRect(0,0,W,H);
  x.fillStyle=ctl.querySelector('.fgc').value;x.font=`800 ${Math.min(W,H)/8}px system-ui`;x.textAlign='center';x.textBaseline='middle';
  x.fillText(ctl.querySelector('.pt').value||`${W}×${H}`,W/2,H/2);
  const p=ctl.querySelector('.prev');p.width=W;p.height=H;p.getContext('2d').drawImage(out,0,0);if(exp)exp._upd();};
 let exp=exportBar(body,()=>out,'placeholder');
 ctl.querySelectorAll('input').forEach(i=>i.oninput=draw);draw();}
function asciiTool(body){singleTool(body,api=>{
 api.ctl.innerHTML=`${slider(t().width,30,160,90)}<pre class="ascii out"></pre><button class="secondary copy">${t().copy}</button>`;
 api.onDraw=c=>{const W=+api.ctl.querySelector('input[type=range]').value;const H=Math.round(W*c.height/c.width*.5);
  const s=mkCanvas(W,H);s.getContext('2d').drawImage(c,0,0,W,H);
  const d=s.getContext('2d').getImageData(0,0,W,H).data;const chars=' .:-=+*#%@';let txt='';
  for(let y=0;y<H;y++){for(let x=0;x<W;x++){const i=(y*W+x)*4;const g=.299*d[i]+.587*d[i+1]+.114*d[i+2];txt+=chars[Math.floor(g/256*chars.length)];}txt+='\n';}
  api.ctl.querySelector('.ascii').textContent=txt;return c;};
 api.ctl.querySelector('input[type=range]').oninput=e=>{e.target.closest('.ctl').querySelector('b').textContent=e.target.value;api.redraw();};
 api.ctl.querySelector('.copy').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(api.ctl.querySelector('.ascii').textContent);});}
function base64Tool(body){
 const ctl=el(`<div class="panel2"><textarea class="b64" placeholder="${t().base64}"></textarea>
 <div class="row"><button class="secondary copy">${t().copy}</button></div><img class="preview" hidden></div>`);
 body.appendChild(ctl);
 dropzone(body,false,async f=>{const buf=await f[0].arrayBuffer();let bin='';const bytes=new Uint8Array(buf);
  for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
  ctl.querySelector('.b64').value=`data:${f[0].type};base64,`+btoa(bin);
  const img=ctl.querySelector('.preview');if(img._url)URL.revokeObjectURL(img._url);img._url=URL.createObjectURL(f[0]);img.src=img._url;img.hidden=false;});
 ctl.querySelector('.copy').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(ctl.querySelector('.b64').value);}


/* ---------- GIF encoder (fixed 3-3-2 palette, LZW) ---------- */
function encodeGif(frames,delayCs){ // frames: [{width,height,data:RGBA}]
 const W=frames[0].width,H=frames[0].height,out=[];
 const push=(...b)=>out.push(...b);
 const str=x=>{for(const ch of x)out.push(ch.charCodeAt(0));};
 str('GIF89a');push(W&255,W>>8,H&255,H>>8,0xF7,0,0);
 for(let i=0;i<256;i++)push(((i>>5)&7)*36,((i>>2)&7)*36,(i&3)*85);
 push(0x21,0xFF,11);str('NETSCAPE2.0');push(3,1,0,0,0);
 for(const fr of frames){
  push(0x21,0xF9,4,0,delayCs&255,delayCs>>8,0,0);
  push(0x2C,0,0,0,0,W&255,W>>8,H&255,H>>8,0,8);
  const px=new Uint8Array(W*H);
  for(let i=0,j=0;i<fr.data.length;i+=4,j++)
    px[j]=((fr.data[i]>>5)<<5)|((fr.data[i+1]>>5)<<2)|(fr.data[i+2]>>6);
  /* LZW */
  let dict=new Map(),codeSize=9,next=258;
  const reset=()=>{dict=new Map();for(let i=0;i<256;i++)dict.set(String(i),i);next=258;codeSize=9;};
  reset();let cur=0,bits=0;const bytes=[];
  const emit=code=>{cur|=code<<bits;bits+=codeSize;
    while(bits>=8){bytes.push(cur&255);cur>>=8;bits-=8;}};
  emit(256);let prefix=String(px[0]);
  for(let i=1;i<px.length;i++){const k=px[i],joined=prefix+','+k;
    if(dict.has(joined)){prefix=joined;continue;}
    emit(dict.get(prefix));
    if(next<4096){dict.set(joined,next++);
      if(next-1>=(1<<codeSize)&&codeSize<12)codeSize++;}
    else{emit(256);reset();}
    prefix=String(k);}
  emit(dict.get(prefix));emit(257);
  if(bits>0)bytes.push(cur&255);
  for(let i=0;i<bytes.length;i+=255){const chunk=bytes.slice(i,i+255);push(chunk.length,...chunk);}
  push(0);}
 push(0x3B);
 return new Uint8Array(out);}
function gifTool(body){
 const ctl=el(`<div class="panel2"><p class="meta">${t().gif}</p>
  <div class="row"><label>${L==='fa'?'فاصله هر فریم (میلی‌ثانیه)':'Frame delay (ms)'} <input type="number" class="delay" value="500" min="50" max="5000" step="50"></label></div>
  <div class="stage"><canvas class="prev"></canvas></div>
  <p class="meta status" hidden></p>
  <button class="primary act" type="button" hidden>⬇ GIF</button></div>`);
 body.appendChild(ctl);
 const status=ctl.querySelector('.status'),act=ctl.querySelector('.act');
 dropzone(body,true,async files=>{
  const imgs=await Promise.all(files.slice(0,30).map(loadFile));
  const scale=Math.min(1,480/Math.max(imgs[0].naturalWidth,imgs[0].naturalHeight));
  const W=Math.max(1,Math.round(imgs[0].naturalWidth*scale));
  const H=Math.max(1,Math.round(imgs[0].naturalHeight*scale));
  const frames=imgs.map(img=>{const c=mkCanvas(W,H),x=c.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);
    return{width:W,height:H,data:x.getImageData(0,0,W,H).data};});
  const prev=ctl.querySelector('.prev');prev.width=W;prev.height=H;
  prev.getContext('2d').drawImage(imgCanvas(imgs[0],W,H),0,0);
  status.hidden=false;
  status.textContent=frames.length+' '+t().files+' · '+W+'×'+H;
  act.hidden=false;
  act.onclick=()=>{try{
    const delayCs=Math.max(2,Math.round((+ctl.querySelector('.delay').value||500)/10));
    download(new Blob([encodeGif(frames,delayCs)],{type:'image/gif'}),'anjamino.gif');
   }catch(e){status.textContent='⚠️ '+errText(e);}};});}

/* ---------- router ---------- */
const FX_ID={'grayscale-image':'grayscale','sepia-filter':'sepia','invert-image':'invert','duotone-generator':'duotone','posterize-image':'posterize','threshold-image':'threshold','emboss-image':'emboss','edge-detection':'edge','photo-to-sketch':'sketch','halftone-generator':'halftone','pixel-art-maker':'pixelate','colorize-image':'colorize','vignette-effect':'vignette','film-grain':'grain','blur-image':'blur','sharpen-image':'sharpen','gamma-correction':'gamma','hue-shift':'hue','solarize-image':'solarize'};
function render(tool,body,lang){
 L=lang||'fa';const id=tool.id;
 if(id==='photo-editor'||id==='image-crop'||id==='image-rotate'||id==='image-flip'||id==='image-transform'||id==='batch-rotate'||id==='batch-crop')
   {photoEditor(body,{tab:id.includes('crop')?'crop':'adjust'});return true;}
 if(id==='screenshot-studio'){screenshotStudio(body,'browser');return true;}
 if(id==='browser-mockup'){screenshotStudio(body,'browser');return true;}
 if(id==='macos-window-frame'){screenshotStudio(body,'mac');return true;}
 if(id==='windows-window-frame'){screenshotStudio(body,'win');return true;}
 if(id==='phone-mockup'){screenshotStudio(body,'phone');return true;}
 if(id==='laptop-mockup'){screenshotStudio(body,'laptop');return true;}
 if(['image-compress','batch-compress','image-optimizer'].includes(id)){batchTool(body,'compress');return true;}
 if(['image-convert','batch-convert'].includes(id)||/^(jpg|png|webp|bmp|gif|avif|heic)-to-/.test(id)){
   const target=(id.split('-to-')[1]||'');
   const preset={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'}[target]||null;
   batchTool(body,'convert',preset);return true;}
 if(['image-resize','batch-resize'].includes(id)){batchTool(body,'resize');return true;}
 if(id==='image-metadata'||id==='image-dimensions'){metadataTool(body,false);return true;}
 if(id==='remove-metadata'){metadataTool(body,true);return true;}
 if(id==='image-filters'||id==='image-effects'){effectsTool(body,'sepia');return true;}
 if(FX_ID[id]){effectsTool(body,FX_ID[id]);return true;}
 if(id==='image-watermark'){watermarkTool(body);return true;}
 if(id==='meme-generator'){memeTool(body,false);return true;}
 if(id==='add-caption'||id==='add-text-to-image'){memeTool(body,true);return true;}
 if(id==='color-extractor'||id==='image-palette'){paletteTool(body);return true;}
 if(id==='remove-background'){bgRemoveTool(body,'solid');return true;}
 if(id==='remove-white-background'){bgRemoveTool(body,'white');return true;}
 if(id==='signature-extractor'){bgRemoveTool(body,'signature');return true;}
 if(id==='green-screen-remover'){bgRemoveTool(body,'green');return true;}
 if(id==='image-border'){borderTool(body,'border');return true;}
 if(id==='rounded-corners'){borderTool(body,'rounded');return true;}
 if(id==='circle-crop'){borderTool(body,'circle');return true;}
 if(id==='image-color-blindness'){cbTool(body);return true;}
 if(id==='image-redact'){redactTool(body,'redact');return true;}
 if(id==='image-pixelate'){redactTool(body,'pixelate');return true;}
 if(id==='image-watermark-remover'){redactTool(body,'remover');return true;}
 if(id==='image-split'){multiTool(body,'split');return true;}
 if(id==='image-combine'){multiTool(body,'combine');return true;}
 if(id==='screenshot-stitch-vertical'){multiTool(body,'stitch-v');return true;}
 if(id==='screenshot-stitch-horizontal'){multiTool(body,'stitch-h');return true;}
 if(id==='contact-sheet'){multiTool(body,'contact');return true;}
 if(id==='sprite-sheet-generator'){multiTool(body,'sprite');return true;}
 if(id==='image-compare'){multiTool(body,'compare');return true;}
 if(id==='image-viewer'){multiTool(body,'viewer');return true;}
 if(id==='favicon-generator'||id==='image-to-ico'||id==='app-icon-generator'){iconsTool(body,'image');return true;}
 if(id==='text-favicon'){iconsTool(body,'letter');return true;}
 if(id==='placeholder-image'){placeholderTool(body);return true;}
 if(id==='image-to-ascii'){asciiTool(body);return true;}
 if(id==='image-to-base64'){base64Tool(body);return true;}
 if(id==='social-image-resizer'||id==='social-image-maker'){socialTool(body,0);return true;}
 if(id==='instagram-post-image'){socialTool(body,0);return true;}
 if(id==='instagram-story-image'){socialTool(body,1);return true;}
 if(id==='x-post-image'){socialTool(body,3);return true;}
 if(id==='x-header-image'){socialTool(body,4);return true;}
 if(id==='linkedin-post-image'){socialTool(body,5);return true;}
 if(id==='linkedin-banner-image'){socialTool(body,6);return true;}
 if(id==='youtube-thumbnail-image'){socialTool(body,7);return true;}
 if(id==='youtube-banner-image'){socialTool(body,8);return true;}
 if(id==='og-image-maker'){socialTool(body,9);return true;}
 if(id==='profile-picture-maker'){borderTool(body,'circle');return true;}
 if(id==='gif-maker'){gifTool(body);return true;}
 return false;}
const IDS=['photo-editor','screenshot-studio','image-compress','image-convert','image-resize','image-crop','image-rotate','image-metadata','remove-metadata','image-optimizer','batch-resize','batch-convert','batch-compress','image-redact','image-pixelate','image-split','image-combine','contact-sheet','color-extractor','image-palette','image-dimensions','image-compare','image-watermark','image-watermark-remover','image-filters','image-effects','image-color-blindness','image-viewer','image-transform','image-flip','batch-rotate','batch-crop','image-border','rounded-corners','circle-crop','screenshot-stitch-vertical','screenshot-stitch-horizontal','browser-mockup','macos-window-frame','windows-window-frame','phone-mockup','laptop-mockup','favicon-generator','text-favicon','image-to-ico','app-icon-generator','remove-background','remove-white-background','signature-extractor','green-screen-remover','meme-generator','add-caption','add-text-to-image','image-to-ascii','sprite-sheet-generator','placeholder-image','image-to-base64','gif-maker','jpg-to-png','heic-to-jpg','png-to-jpg','jpg-to-webp','png-to-webp','webp-to-jpg','webp-to-png','avif-to-jpg','avif-to-png','bmp-to-png','gif-to-png','social-image-maker','social-image-resizer','instagram-post-image','instagram-story-image','x-post-image','x-header-image','linkedin-post-image','linkedin-banner-image','youtube-thumbnail-image','youtube-banner-image','og-image-maker','profile-picture-maker',...Object.keys(FX_ID)];
window.ImageStudio={render,ids:new Set(IDS)};
window.__studioAudit=window.__studioAudit||{};
window.__studioAudit.image={ids:IDS.slice(),count:IDS.length,encodeGif:(frames,delay)=>encodeGif(frames,delay||50)};
})();

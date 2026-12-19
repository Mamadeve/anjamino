/* Anjamino media-studio: jellykit.site Media tool anatomy (top bar / tip /
   rail / center / right / status, same jk-* classes as copy-studio.js),
   fa/en. All 40 Media catalog tools, engines on-device:
   WebAudio decode + sample-level render -> WAV, canvas waveform/spectrogram,
   video element + canvas frames/thumbnails, canvas.captureStream +
   MediaRecorder for video edits (WebM, MP4 where the browser supports it),
   a small GIF89a encoder, MediaRecorder capture for voice/webcam/screen.
   Honest limits are stated in each tool's tip/info pane. */
(function(){
'use strict';
let L='fa',CTX=null;
const S={fa:{local:'محلی',save:'ذخیره',export:'خروجی',related:'مرتبط',ready:'آماده',
 runs:'روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه',choose:'انتخاب فایل',
 drop:'فایل رو اینجا بنداز یا انتخاب کن',copied:'کپی شد',download:'دانلود',done:'انجام شد',error:'خطا'},
en:{local:'Local',save:'Save',export:'Export',related:'Related',ready:'Ready',
 runs:'Runs in this browser · nothing uploaded',choose:'Choose file',
 drop:'Drop a file here or choose one',copied:'Copied',download:'Download',done:'Done',error:'Error'}};
const t=()=>S[L]||S.fa, fa=(a,b)=>L==='fa'?a:b;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(r,s)=>r.querySelector(s), $$=(r,s)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmtT=s=>{s=Math.max(0,s||0);const m=Math.floor(s/60),x=s-m*60;
 return m+':'+(x<10?'0':'')+x.toFixed(1);};
const fmtBytes=n=>n>1048576?(n/1048576).toFixed(2)+' MB':n>1024?(n/1024).toFixed(1)+' KB':n+' B';
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6000);}
function dlText(txt,name,type){dl(new Blob([txt],{type:type||'text/plain;charset=utf-8'}),name);}
async function copy(txt){try{await navigator.clipboard.writeText(txt);}catch(e){}
 if(CTX&&CTX.toast)CTX.toast(t().copied);}
function toast(m){if(CTX&&CTX.toast)CTX.toast(m);}

/* ---------- jellykit shell (same anatomy/classes as copy-studio) ---------- */
function shell(body,tool,tip,rail,right,center){
 body.innerHTML=`<div class="jk">
  <div class="jk-top"><span class="jk-cat">${fa('رسانه','Media')}</span><h1>${esc(tool.title||tool.id)}</h1>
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
 const fav=$(body,'[data-act=fav]');
 if(fav)fav.onclick=()=>{if(CTX&&CTX.toggleFav)CTX.toggleFav();
  fav.textContent=CTX&&CTX.isFav&&CTX.isFav()?'⭐':'☆';};
 const tx=$(body,'[data-act=tipx]');if(tx)tx.onclick=()=>$(body,'.jk-tip').remove();
 return {status:s=>{const e=$(body,'[data-status]');if(e)e.textContent='● '+s;},
  onExport:fn=>{$(body,'[data-act=export]').onclick=fn;},
  onSave:fn=>{$(body,'[data-act=save]').onclick=fn;}};
}
function dropHtml(accept,label,ico){return `<div class="jk-drop" data-drop><div class="jk-drop-ico">${ico||'📂'}</div>
 <p>${esc(label||t().drop)}</p><button class="jk-btn primary" data-pick>${t().choose}</button>
 <p class="jk-hint">${fa('یا بچسبون','or paste')} Ctrl+V</p>
 <input type="file" hidden accept="${accept}"></div>`;}
function bindDrop(root,onFiles,multi){const d=$(root,'[data-drop]');if(!d)return;
 const inp=$(d,'input[type=file]');if(multi)inp.multiple=true;
 const open=e=>{e&&e.stopPropagation();inp.value='';inp.click();};
 $(d,'[data-pick]').onclick=open;d.onclick=open;
 inp.onchange=()=>inp.files.length&&onFiles([...inp.files]);
 ['dragover','dragleave','drop'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();
  d.classList.toggle('over',ev==='dragover');
  if(ev==='drop'&&e.dataTransfer.files.length)onFiles([...e.dataTransfer.files]);}));
 root.onpaste=e=>{const fs=[...(e.clipboardData||{}).files||[]];if(fs.length)onFiles(fs);};}
function railBtns(items,active){return items.map(([id,ico,label])=>
 `<button class="jk-railbtn ${id===active?'on':''}" data-rail="${id}" title="${esc(label)}">${ico}<small>${esc(label)}</small></button>`).join('');}
function bindRail(body){$$(body,'[data-rail]').forEach(b=>b.onclick=()=>{
 $$(body,'[data-rail]').forEach(x=>x.classList.toggle('on',x===b));
 $$(body,'[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.rail);});}
function seg(key,items,val){return `<div class="jk-seg" data-segkey="${key}">${items.map(([v,l])=>
 `<button data-seg="${v}" class="${String(v)===String(val)?'on':''}">${esc(l)}</button>`).join('')}</div>`;}
function slider(key,label,min,max,val,unit,step){return `<label class="jk-field"><span>${esc(label)}
 <b data-val><bdi dir="ltr">${val}${unit||''}</bdi></b></span>
 <input type="range" min="${min}" max="${max}" step="${step||1}" value="${val}" data-k="${key}" data-unit="${unit||''}"></label>`;}
function numField(key,label,val,step){return `<label class="jk-field"><span>${esc(label)}</span>
 <input class="jk-input" type="number" step="${step||'any'}" value="${val}" data-k="${key}"></label>`;}
function checkField(key,label,on){return `<label class="jk-check"><input type="checkbox" data-k="${key}" ${on?'checked':''}> ${esc(label)}</label>`;}
function selField(key,label,items,val){return `<label class="jk-field"><span>${esc(label)}</span>
 <select class="jk-input" data-k="${key}">${items.map(([v,l])=>
 `<option value="${v}" ${String(v)===String(val)?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`;}
/* read all [data-k] controls + segs into an object; live-update value badges */
function readVals(body){const v={};
 $$(body,'[data-k]').forEach(e=>{v[e.dataset.k]=e.type==='checkbox'?e.checked:
  (e.type==='number'||e.type==='range')?parseFloat(e.value):e.value;});
 $$(body,'[data-segkey]').forEach(g=>{const on=$(g,'[data-seg].on');
  if(on)v[g.dataset.segkey]=isNaN(+on.dataset.seg)?on.dataset.seg:+on.dataset.seg;});
 return v;}
function bindVals(body,fn){$$(body,'[data-k]').forEach(e=>e.addEventListener('input',()=>{
  const f=e.closest('.jk-field'),b=f&&$(f,'[data-val] bdi');
  if(b)b.textContent=e.value+(e.dataset.unit||'');fn&&fn(readVals(body));}));
 $$(body,'[data-segkey]').forEach(g=>$$(g,'[data-seg]').forEach(b=>b.onclick=()=>{
  $$(g,'[data-seg]').forEach(x=>x.classList.toggle('on',x===b));fn&&fn(readVals(body));}));}
function infoPane(html){return `<div data-pane="info" hidden><div class="jk-out">${html}</div></div>`;}
function resultPane(){return `<div data-pane="result" hidden><div data-result>
 <p class="jk-hint">${fa('هنوز خروجی‌ای ساخته نشده.','No output yet.')}</p></div></div>`;}
function showResult(body,html){const r=$(body,'[data-result]');if(r)r.innerHTML=html;
 const b=$(body,'[data-rail="result"]');if(b)b.click();}
const NOTE_WAV=()=>fa('خروجی WAV بدون فشرده‌سازی است؛ مرورگر نمی‌تواند MP3/AAC بسازد، پس فایل بزرگ‌تر می‌شود ولی کیفیت کامل می‌ماند.',
 'Output is uncompressed WAV: browsers cannot encode MP3/AAC, so the file is larger but lossless.');
const NOTE_WEBM=()=>fa('خروجی ویدیو WebM است (MP4 فقط اگر مرورگرت پشتیبانی کند) و رندرش بلادرنگ است؛ تا پایان، این زبانه را باز نگه دار.',
 'Video output is WebM (MP4 only where your browser supports it) and renders in real time; keep this tab open until it finishes.');

/* ================= audio core ================= */
let AC=null;
function actx(){AC=AC||new (window.AudioContext||window.webkitAudioContext)();
 if(AC.state==='suspended')AC.resume();return AC;}
async function decodeFile(file){const ctx=actx();
 const buf=await ctx.decodeAudioData(await file.arrayBuffer());
 return {ch:[...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i).slice()),
  sr:buf.sampleRate,dur:buf.duration,name:file.name.replace(/\.[^.]+$/,''),
  size:file.size,type:file.type};}
function wavBlob(ch,sr,bits){bits=bits||16;const nch=ch.length,len=ch[0].length;
 const bytes=bits/8,out=new DataView(new ArrayBuffer(44+len*nch*bytes));
 const wstr=(o,s)=>{for(let i=0;i<s.length;i++)out.setUint8(o+i,s.charCodeAt(i));};
 wstr(0,'RIFF');out.setUint32(4,36+len*nch*bytes,true);wstr(8,'WAVEfmt ');
 out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,nch,true);
 out.setUint32(24,sr,true);out.setUint32(28,sr*nch*bytes,true);
 out.setUint16(32,nch*bytes,true);out.setUint16(34,bits,true);
 wstr(36,'data');out.setUint32(40,len*nch*bytes,true);
 let o=44;for(let i=0;i<len;i++)for(let c=0;c<nch;c++){
  const v=clamp(ch[c][i],-1,1);
  if(bits===8)out.setUint8(o++,Math.round((v+1)*127.5));
  else if(bits===24){const x=Math.round(v*8388607);
   out.setUint8(o++,x&255);out.setUint8(o++,(x>>8)&255);out.setUint8(o++,(x>>16)&255);}
  else{out.setInt16(o,Math.round(v*32767),true);o+=2;}}
 return new Blob([out.buffer],{type:'audio/wav'});}
const cloneCh=ch=>ch.map(c=>c.slice());
function resampleCh(ch,factor){ /* factor>1: shorter+higher (speed) */
 return ch.map(c=>{const n=Math.max(1,Math.floor(c.length/factor)),o=new Float32Array(n);
  for(let i=0;i<n;i++){const p=i*factor,j=Math.floor(p),f=p-j;
   o[i]=c[j]*(1-f)+(c[Math.min(c.length-1,j+1)]||0)*f;}return o;});}
function stretchCh(ch,mult){ /* duration x mult, pitch kept (Hann OLA) */
 if(Math.abs(mult-1)<0.01)return cloneCh(ch);
 const W=2048,H=512,win=new Float32Array(W);
 for(let i=0;i<W;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/(W-1));
 return ch.map(c=>{const outLen=Math.max(W,Math.floor(c.length*mult));
  const o=new Float32Array(outLen),norm=new Float32Array(outLen);
  for(let pos=0;pos<outLen-W;pos+=H){const src=Math.floor(pos/mult);
   if(src+W>=c.length)break;
   for(let i=0;i<W;i++){o[pos+i]+=c[src+i]*win[i];norm[pos+i]+=win[i];}}
  for(let i=0;i<outLen;i++)if(norm[i]>0.001)o[i]/=norm[i];
  return o;});}
function statsOf(a){let peak=0,sum=0,dc=0,sil=0,zc=0;const c=a.ch[0];
 for(let i=0;i<c.length;i++){const v=c[i];peak=Math.max(peak,Math.abs(v));
  sum+=v*v;dc+=v;if(Math.abs(v)<0.001)sil++;
  if(i&&((c[i-1]<0)!==(v<0)))zc++;}
 const rms=Math.sqrt(sum/Math.max(1,c.length));
 return {peak,rms,peakDb:20*Math.log10(peak||1e-9),rmsDb:20*Math.log10(rms||1e-9),
  dc:dc/Math.max(1,c.length),silPct:sil/Math.max(1,c.length)*100,
  zcr:zc/Math.max(1,a.dur)};}
function drawWave(cv,a,sel){const g=cv.getContext('2d'),W=cv.width,H=cv.height;
 g.clearRect(0,0,W,H);g.fillStyle='#f4f1ea';g.fillRect(0,0,W,H);
 if(!a)return;const c=a.ch[0],step=c.length/W;
 if(sel){g.fillStyle='rgba(53,84,245,.16)';
  g.fillRect(sel[0]/a.dur*W,0,(sel[1]-sel[0])/a.dur*W,H);}
 g.fillStyle='#3554f5';
 for(let x=0;x<W;x++){let mx=0;const s=Math.floor(x*step);
  for(let i=0;i<step;i+=Math.max(1,Math.floor(step/32)))
   mx=Math.max(mx,Math.abs(c[s+i]||0));
  g.fillRect(x,H/2-mx*H*0.48,1,Math.max(2,mx*H*0.96));}
 if(a.ch[1]){g.fillStyle='rgba(212,41,27,.55)';const c2=a.ch[1];
  for(let x=0;x<W;x++){let mx=0;const s=Math.floor(x*step);
   for(let i=0;i<step;i+=Math.max(1,Math.floor(step/32)))
    mx=Math.max(mx,Math.abs(c2[s+i]||0));
   g.fillRect(x,H/2-mx*H*0.48,1,Math.max(1,mx*H*0.96));}}}
function fft(re,im){const n=re.length;
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
  if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len;
  for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){
   const wr=Math.cos(ang*k),wi=Math.sin(ang*k),a=i+k,b=i+k+len/2;
   const xr=re[b]*wr-im[b]*wi,xi=re[b]*wi+im[b]*wr;
   re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi;}}}
function drawSpectrogram(cv,a){const g=cv.getContext('2d'),W=cv.width,H=cv.height;
 g.fillStyle='#0b1026';g.fillRect(0,0,W,H);if(!a)return;
 const N=1024,hop=Math.max(256,Math.floor(a.ch[0].length/W)),c=a.ch[0];
 const img=g.createImageData(W,H);
 for(let x=0;x<W;x++){const re=new Float64Array(N),im=new Float64Array(N);
  const s=x*hop;for(let i=0;i<N;i++)
   re[i]=(c[s+i]||0)*(0.5-0.5*Math.cos(2*Math.PI*i/(N-1)));
  fft(re,im);
  for(let y=0;y<H;y++){const bin=Math.floor(Math.pow(y/H,1.6)*(N/2-1));
   const mag=Math.sqrt(re[bin]*re[bin]+im[bin]*im[bin]);
   const v=clamp((Math.log10(mag+1e-6)+2.2)/2.6,0,1),o=((H-1-y)*W+x)*4;
   img.data[o]=v<.5?v*2*40:40+(v-.5)*2*215;
   img.data[o+1]=v<.5?v*2*120:120+(v-.5)*2*110;
   img.data[o+2]=v<.5?90+v*2*165:255-(v-.5)*2*180;img.data[o+3]=255;}}
 g.putImageData(img,0,0);
 g.fillStyle='#fff';g.font='13px system-ui';
 g.fillText((a.sr/2/1000).toFixed(1)+' kHz',8,16);g.fillText('0 Hz',8,H-8);
 g.fillText(fmtT(a.dur),W-52,H-8);}
let playing=null;
function playCh(ch,sr,onEnd){stopPlay();const ctx=actx();
 const buf=ctx.createBuffer(ch.length,ch[0].length,sr);
 ch.forEach((c,i)=>buf.copyToChannel(c,i));
 const src=ctx.createBufferSource();src.buffer=buf;
 src.connect(ctx.destination);src.onended=()=>{playing=null;onEnd&&onEnd();};
 src.start();playing=src;return src;}
function stopPlay(){if(playing){try{playing.stop();}catch(e){}playing=null;}}

/* ================= file-based audio tools ================= */
const AUDIO_TIPS={
 'audio-inspector':()=>fa('فایل صوتی رو بنداز؛ مدت، نرخ نمونه، کانال، پیک و RMS رو نشون می‌ده.','Drop an audio file; see duration, sample rate, channels, peak and RMS.'),
 'audio-waveform':()=>fa('موج صدا رو بکش و به صورت PNG ذخیره کن.','Draw the waveform and save it as a PNG.'),
 'audio-trimmer':()=>fa('روی موج بکش تا بازه رو انتخاب کنی، بعد WAV ذخیره کن.','Drag on the waveform to select a range, then save a WAV.'),
 'audio-spectrogram':()=>fa('طیف فرکانسی صدا در طول زمان؛ PNG هم ذخیره می‌شه.','Frequency content over time; exportable as PNG.'),
 'extract-audio':()=>fa('صدای ویدیو رو جدا و به صورت WAV ذخیره کن. بعضی کدک‌ها در مرورگر خوانده نمی‌شوند.','Extract a video soundtrack as WAV. Some codecs cannot be decoded by the browser.'),
 'audio-volume':()=>fa('بلندی صدا رو با dB کم‌وزیاد کن و پیش‌نمایش بگیر.','Raise or lower volume in dB and preview.'),
 'audio-fade':()=>fa('فید ورود و خروج نرم به اول و آخر صدا اضافه کن.','Add smooth fade-in and fade-out.'),
 'audio-speed':()=>fa('سرعت پخش رو عوض کن؛ زیروبمی هم با سرعت تغییر می‌کند.','Change playback speed; pitch shifts with it.'),
 'audio-tempo':()=>fa('تمپو رو بدون تغییر زیروبمی کم‌وزیاد کن (کشش زمانی).','Change tempo without changing pitch (time-stretch).'),
 'audio-pitch':()=>fa('زیروبمی رو نیم‌پرده‌ای جابه‌جا کن، بدون تغییر مدت.','Shift pitch in semitones, keeping the duration.'),
 'reverse-audio':()=>fa('صدا رو برعکس کن.','Play the audio backwards.'),
 'normalize-audio':()=>fa('پیک صدا رو به سطح هدف برسون تا نه کم‌صدا باشه نه کلیپ کنه.','Bring the peak to a target level.'),
 'remove-silence':()=>fa('بخش‌های ساکت رو خودکار حذف کن.','Automatically cut silent parts.'),
 'stereo-to-mono':()=>fa('استریو رو مونو کن، یا مونو رو استریو.','Convert stereo to mono, or mono to stereo.'),
 'audio-converter':()=>fa('هر صوتی که مرورگر بخواند به WAV با نرخ نمونه و بیت دلخواه تبدیل می‌شود.','Any audio the browser can decode becomes WAV at your sample rate and bit depth.'),
 'audio-joiner':()=>fa('چند فایل صوتی رو پشت سر هم بچسبون.','Join several audio files end to end.')};
function audioControls(id){
 switch(id){
 case 'audio-trimmer':return numField('start',fa('شروع (ثانیه)','Start (s)'),0,0.1)+
   numField('end',fa('پایان (ثانیه)','End (s)'),0,0.1);
 case 'audio-volume':return slider('db',fa('صدا','Volume'),-30,24,0,' dB',0.5);
 case 'audio-fade':return slider('fin',fa('فید ورود','Fade in'),0,15,2,' s',0.1)+
   slider('fout',fa('فید خروج','Fade out'),0,15,2,' s',0.1);
 case 'audio-speed':return slider('rate',fa('سرعت','Speed'),0.25,3,1.25,'×',0.05);
 case 'audio-tempo':return slider('rate',fa('تمپو','Tempo'),0.5,2,1.2,'×',0.05);
 case 'audio-pitch':return slider('semi',fa('نیم‌پرده','Semitones'),-12,12,3,' st',1);
 case 'normalize-audio':return slider('target',fa('پیک هدف','Target peak'),-12,0,-1,' dB',0.5);
 case 'remove-silence':return slider('thresh',fa('آستانه سکوت','Silence threshold'),-70,-10,-40,' dB',1)+
   slider('pad',fa('حاشیه نگه‌داری','Keep padding'),0,500,80,' ms',10);
 case 'stereo-to-mono':return `<h3>${fa('حالت','Mode')}</h3>`+
   seg('mode',[['mono',fa('مونو','Mono')],['stereo',fa('استریو','Stereo')],
    ['left',fa('فقط چپ','Left only')],['right',fa('فقط راست','Right only')],
    ['swap',fa('جابه‌جایی کانال','Swap channels')]],'mono');
 case 'audio-converter':case 'extract-audio':return `<h3>${fa('نرخ نمونه','Sample rate')}</h3>`+
   seg('sr',[[8000,'8k'],[16000,'16k'],[22050,'22k'],[44100,'44.1k'],[48000,'48k']],44100)+
   `<h3>${fa('عمق بیت','Bit depth')}</h3>`+seg('bits',[[8,'8'],[16,'16'],[24,'24']],16)+
   checkField('mono',fa('مونو','Mix to mono'),false);
 case 'audio-joiner':return slider('gap',fa('فاصله بین فایل‌ها','Gap between files'),0,5,0.5,' s',0.1);
 case 'audio-waveform':case 'audio-spectrogram':
   return `<button class="jk-btn block" data-png>PNG ${t().download}</button>`;
 default:return '';}}
function processAudio(id,a,v){
 let ch=cloneCh(a.ch),sr=a.sr;
 const gainDb=db=>{const g=Math.pow(10,db/20);
  ch=ch.map(c=>c.map(x=>clamp(x*g,-1,1)));};
 switch(id){
 case 'audio-trimmer':{const s0=Math.floor(clamp(v.start||0,0,a.dur)*sr);
   const s1=Math.floor(clamp(v.end>0?v.end:a.dur,0,a.dur)*sr);
   ch=ch.map(c=>c.slice(s0,Math.max(s0+1,s1)));break;}
 case 'audio-volume':gainDb(v.db||0);break;
 case 'audio-fade':{const fi=(v.fin||0)*sr,fo=(v.fout||0)*sr,n=ch[0].length;
   ch=ch.map(c=>c.map((x,i)=>{let g=1;
     if(fi>0&&i<fi)g*=i/fi; if(fo>0&&n-i<fo)g*=(n-i)/fo;return x*g;}));break;}
 case 'audio-speed':ch=resampleCh(ch,v.rate||1);break;
 case 'audio-tempo':ch=stretchCh(ch,1/(v.rate||1));break;
 case 'audio-pitch':{const f=Math.pow(2,(v.semi||0)/12);
   ch=stretchCh(resampleCh(ch,f),f);break;}
 case 'reverse-audio':ch=ch.map(c=>c.slice().reverse());break;
 case 'normalize-audio':{let peak=0;ch.forEach(c=>c.forEach(x=>
     peak=Math.max(peak,Math.abs(x))));
   if(peak>0)gainDb((v.target==null?-1:v.target)-20*Math.log10(peak));break;}
 case 'remove-silence':{const th=Math.pow(10,(v.thresh||-40)/20);
   const pad=Math.floor((v.pad||0)/1000*sr),frame=Math.floor(sr*0.02),keep=[];
   for(let s=0;s<ch[0].length;s+=frame){let mx=0;
     for(let i=s;i<Math.min(ch[0].length,s+frame);i++)
       mx=Math.max(mx,Math.abs(ch[0][i]));
     if(mx>th)keep.push([Math.max(0,s-pad),
       Math.min(ch[0].length,s+frame+pad)]);}
   const merged=[];keep.forEach(r=>{const last=merged[merged.length-1];
     if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else merged.push(r.slice());});
   const total=merged.reduce((s,r)=>s+r[1]-r[0],0)||1;
   ch=ch.map(c=>{const o=new Float32Array(total);let p=0;
     merged.forEach(r=>{o.set(c.subarray(r[0],r[1]),p);p+=r[1]-r[0];});return o;});
   break;}
 case 'stereo-to-mono':{const L0=ch[0],R0=ch[1]||ch[0];
   if(v.mode==='mono')ch=[L0.map((x,i)=>(x+R0[i])/2)];
   else if(v.mode==='stereo')ch=[L0.slice(),(ch[1]||L0).slice()];
   else if(v.mode==='left')ch=[L0.slice()];
   else if(v.mode==='right')ch=[R0.slice()];
   else if(v.mode==='swap'&&ch[1])ch=[ch[1].slice(),ch[0].slice()];break;}
 case 'audio-converter':case 'extract-audio':{
   if(v.mono&&ch.length>1)ch=[ch[0].map((x,i)=>(x+ch[1][i])/2)];
   const nsr=v.sr||44100;
   if(nsr!==sr){ch=resampleCh(ch,sr/nsr);sr=nsr;}break;}
 }
 return {ch,sr};}
function audioTool(body,tool){
 const id=tool.id;let a=null,parts=[];
 const accept=id==='extract-audio'?'video/*,audio/*':'audio/*,video/*';
 const ui=shell(body,tool,AUDIO_TIPS[id](),
  railBtns([['main','🎧',fa('فایل','File')],['info','ℹ',fa('جزئیات','Details')],
   ['result','⬇',fa('خروجی','Output')]],'main'),
  `<h3>${fa('تنظیمات','Settings')}</h3>${audioControls(id)}
   <button class="jk-btn block primary" data-play>▶ ${fa('پیش‌نمایش','Preview')}</button>
   <button class="jk-btn block" data-savewav>⬇ ${id==='audio-inspector'?'JSON':
     id==='audio-waveform'||id==='audio-spectrogram'?'PNG':'WAV'}</button>
   <p class="jk-hint">${id==='audio-inspector'
     ?fa('خروجی، فایل JSON جزئیات صداست.','Export downloads the audio details as JSON.')
     :id==='audio-waveform'||id==='audio-spectrogram'
     ?fa('خروجی، تصویر PNG است.','Export downloads a PNG image.')
     :NOTE_WAV()}</p>`,
  `<div data-pane="main"><div data-area>${dropHtml(accept,
     id==='audio-joiner'?fa('چند فایل صوتی رو بنداز یا انتخاب کن','Drop several audio files or choose them')
      :id==='extract-audio'?fa('ویدیو رو اینجا بنداز یا انتخاب کن','Drop a video here or choose one')
      :fa('فایل صوتی رو اینجا بنداز یا انتخاب کن','Drop an audio file here or choose one'),
     id==='extract-audio'?'🎬':'🎧')}</div>
    <div data-list></div>
    <canvas class="jk-wave" data-wave width="1000" height="220" hidden
     style="touch-action:${id==='audio-trimmer'?'none':'pan-y'}"></canvas>
    <div class="jk-toolbar" data-info-wrap hidden><span data-info></span></div></div>
   ${infoPane('<span data-details>'+fa('اول یک فایل انتخاب کن.','Choose a file first.')+'</span>')}
   ${resultPane()}`);
 bindRail(body);
 const cv=$(body,'[data-wave]'),infoWrap=$(body,'[data-info-wrap]');
 const isView=['audio-inspector','audio-waveform','audio-spectrogram'].includes(id);
 /* Empty state: no blank waveform/info row taking scroll room, and the
    actions (incl. top Save/Export) disabled until a file decodes.
    Settings stay enabled so they can be preset (e.g. joiner gap). */
 function syncEmpty(){const off=!a;
  /* View tools (inspector/waveform/spectrogram) have no presettable
     settings, so their whole settings pane is inert until a file loads;
     other audio tools keep settings presettable, actions disabled. */
  $$(body,(isView?'.jk-right button,.jk-right input,.jk-right select,'+
     '.jk-right textarea,':'.jk-right [data-play],.jk-right [data-savewav],'+
     '.jk-right [data-png],')+
   '[data-act=save],[data-act=export],'+
   '[data-rail="info"],[data-rail="result"]')
   .forEach(e=>{e.disabled=off;e.setAttribute('aria-disabled',String(off));
    e.style.opacity=off?'.45':'';e.style.cursor=off?'not-allowed':'';});
  cv.hidden=off;cv.style.display=off?'none':'';
  infoWrap.hidden=off;infoWrap.style.display=off?'none':'';}
 function draw(){if(id==='audio-spectrogram')drawSpectrogram(cv,a);
  else{const v=readVals(body);
   drawWave(cv,a,id==='audio-trimmer'&&a?[v.start||0,v.end>0?v.end:a.dur]:null);}}
 function details(){if(!a)return;const s=statsOf(a);
  const rows=[[fa('نام','Name'),a.name],[fa('مدت','Duration'),fmtT(a.dur)+' ('+a.dur.toFixed(2)+' s)'],
   [fa('نرخ نمونه','Sample rate'),a.sr+' Hz'],[fa('کانال','Channels'),a.ch.length],
   [fa('حجم فایل','File size'),fmtBytes(a.size)],[fa('نوع','Type'),a.type||'—'],
   [fa('پیک','Peak'),s.peakDb.toFixed(1)+' dBFS'],[fa('RMS','RMS'),s.rmsDb.toFixed(1)+' dBFS'],
   [fa('سکوت','Silence'),s.silPct.toFixed(1)+'%'],['DC offset',s.dc.toFixed(5)],
   [fa('عبور از صفر','Zero crossings'),Math.round(s.zcr)+' /s']];
  $(body,'[data-details]').innerHTML=rows.map(([k,val])=>
   `<div class="jk-card"><b>${esc(k)}</b><span dir="auto" style="unicode-bidi:isolate">${esc(val)}</span></div>`).join('')+
   `<button class="jk-btn block" data-copyjson>${fa('کپی JSON','Copy JSON')}</button>`;
  const cj=$(body,'[data-copyjson]');
  if(cj)cj.onclick=()=>copy(JSON.stringify(Object.fromEntries(rows),null,2));
  $(body,'[data-info]').textContent=
   `${a.name} · \u2066${fmtT(a.dur)}\u2069 · \u2066${a.sr} Hz\u2069 · `+
   `\u2066${a.ch.length} ch\u2069 · ${fa('پیک','peak')} \u2066${s.peakDb.toFixed(1)} dB\u2069`;
  ui.status(`${a.name} · ${fmtT(a.dur)}`);}
 async function load(files){try{ui.status(fa('در حال خواندن…','Decoding…'));
   if(id==='audio-joiner'){parts=[];
    for(const f of files)parts.push(await decodeFile(f));
    const sr=parts[0].sr,nch=Math.max(...parts.map(p=>p.ch.length));
    const gap=Math.floor((readVals(body).gap||0)*sr);
    const conv=parts.map(p=>{let ch=p.ch;
      if(p.sr!==sr)ch=resampleCh(ch,p.sr/sr);
      while(ch.length<nch)ch.push(ch[0]);return ch;});
    const total=conv.reduce((s,c)=>s+c[0].length,0)+gap*(conv.length-1);
    const ch=[...Array(nch)].map(()=>new Float32Array(total));
    let pos=0;conv.forEach((c,i)=>{c.forEach((cc,ci)=>ch[ci].set(cc,pos));
      pos+=c[0].length+(i<conv.length-1?gap:0);});
    a={ch,sr,dur:total/sr,name:'joined',size:files.reduce((s,f)=>s+f.size,0),
     type:'audio'};
    $(body,'[data-list]').innerHTML=parts.map((p,i)=>
     `<div class="jk-card"><b>${i+1}.</b><span>${esc(p.name)} · ${fmtT(p.dur)}</span></div>`).join('');
   }else{a=await decodeFile(files[0]);}
   if(id==='audio-trimmer'){const e=$(body,'[data-k=end]');
     if(e)e.value=a.dur.toFixed(2);}
   $(body,'[data-area]').innerHTML='';draw();details();syncEmpty();
  }catch(e){syncEmpty();ui.status('✕ '+fa('این فایل در مرورگر خوانده نشد (کدک پشتیبانی نمی‌شود).',
   'The browser could not decode this file (unsupported codec).'));}}
 bindDrop(body,load,id==='audio-joiner');
 bindVals(body,()=>{if(id==='audio-trimmer')draw();});
 if(id==='audio-trimmer'){let drag=null;
  cv.onpointerdown=e=>{if(!a)return;const r=cv.getBoundingClientRect();
   drag=clamp((e.clientX-r.left)/r.width,0,1)*a.dur;};
  cv.onpointermove=e=>{if(drag==null||!a)return;const r=cv.getBoundingClientRect();
   const cur=clamp((e.clientX-r.left)/r.width,0,1)*a.dur;
   $(body,'[data-k=start]').value=Math.min(drag,cur).toFixed(2);
   $(body,'[data-k=end]').value=Math.max(drag,cur).toFixed(2);draw();};
  addEventListener('pointerup',()=>drag=null);}
 const png=$(body,'[data-png]');
 if(png)png.onclick=()=>a&&cv.toBlob(b=>dl(b,a.name+'-'+id+'.png'));
 $(body,'[data-play]').onclick=e=>{if(!a)return;
  if(playing){stopPlay();e.target.textContent='▶ '+fa('پیش‌نمایش','Preview');return;}
  const out=isView?{ch:a.ch,sr:a.sr}:processAudio(id,a,readVals(body));
  e.target.textContent='⏸ '+fa('توقف','Stop');
  playCh(out.ch,out.sr,()=>e.target.textContent='▶ '+fa('پیش‌نمایش','Preview'));};
 function save(){if(!a){toast(fa('اول فایل انتخاب کن','Choose a file first'));return;}
  if(id==='audio-waveform'||id==='audio-spectrogram'){
   cv.toBlob(b=>dl(b,a.name+'-'+id+'.png'));return;}
  if(id==='audio-inspector'){const s=statsOf(a);
   dlText(JSON.stringify({name:a.name,duration:a.dur,sampleRate:a.sr,
    channels:a.ch.length,size:a.size,type:a.type,peakDb:s.peakDb,rmsDb:s.rmsDb},null,2),
    a.name+'-info.json','application/json');return;}
  const v=readVals(body),out=processAudio(id,a,v);
  const blob=wavBlob(out.ch,out.sr,v.bits||16);
  const name=a.name+'-'+id.replace(/^(audio|video)-/,'')+'.wav';
  dl(blob,name);
  showResult(body,`<div class="jk-card"><b>${esc(name)}</b><span>${fmtBytes(blob.size)} · ${fmtT(out.ch[0].length/out.sr)}</span></div>
   <audio controls style="width:100%" src="${URL.createObjectURL(blob)}"></audio>`);
  ui.status(t().done+' ✓ '+fmtBytes(blob.size));}
 $(body,'[data-savewav]').onclick=save;ui.onExport(save);ui.onSave(save);
 draw();syncEmpty();
}

/* ================= generators ================= */
function genShell(body,tool,tip,right,center){
 const ui=shell(body,tool,tip,
  railBtns([['main','🎛',fa('ساخت','Create')],['info','ℹ',fa('راهنما','Guide')],
   ['result','⬇',fa('خروجی','Output')]],'main'),right,
  `<div data-pane="main">${center}</div>${infoPane(esc(tip)+' '+NOTE_WAV())}${resultPane()}`);
 bindRail(body);return ui;}
function genExport(body,ui,make,name){function save(){const {ch,sr}=make(readVals(body));
  const blob=wavBlob(ch,sr,16);dl(blob,name);
  showResult(body,`<div class="jk-card"><b>${name}</b><span>${fmtBytes(blob.size)}</span></div>
   <audio controls style="width:100%" src="${URL.createObjectURL(blob)}"></audio>`);
  ui.status(t().done+' ✓');}
 ui.onExport(save);ui.onSave(save);
 const b=$(body,'[data-savewav]');if(b)b.onclick=save;
 const p=$(body,'[data-play]');if(p)p.onclick=e=>{
  if(playing){stopPlay();e.target.textContent='▶ '+fa('پخش','Play');return;}
  const {ch,sr}=make(readVals(body));
  e.target.textContent='⏸ '+fa('توقف','Stop');
  playCh(ch,sr,()=>e.target.textContent='▶ '+fa('پخش','Play'));};
 return save;}
const GEN_BTNS=()=>`<button class="jk-btn block primary" data-play>▶ ${fa('پخش','Play')}</button>
 <button class="jk-btn block" data-savewav>⬇ WAV</button><p class="jk-hint">${NOTE_WAV()}</p>`;
function toneGen(body,tool){
 const ui=genShell(body,tool,fa('فرکانس و شکل موج رو انتخاب کن؛ برای تست بلندگو و هدفون خوبه.','Pick a frequency and waveform; handy for testing speakers and headphones.'),
  slider('freq',fa('فرکانس','Frequency'),20,20000,440,' Hz',1)+
  `<h3>${fa('شکل موج','Waveform')}</h3>`+seg('wave',[['sine',fa('سینوسی','Sine')],
   ['square',fa('مربعی','Square')],['sawtooth',fa('اره‌ای','Sawtooth')],
   ['triangle',fa('مثلثی','Triangle')]],'sine')+
  slider('dur',fa('مدت','Duration'),1,60,5,' s',1)+
  slider('vol',fa('صدا','Volume'),1,100,50,' %',1)+GEN_BTNS(),
  `<canvas class="jk-wave" data-wave width="1000" height="220"></canvas>
   <div class="jk-toolbar" dir="ltr">${[55,110,220,440,880,1000,4000,10000].map(f=>
    `<button class="jk-btn" data-preset="${f}"><bdi dir="ltr">${f} Hz</bdi></button>`).join('')}</div>
   <p class="jk-hint" data-note></p>`);
 const make=v=>{const sr=44100,n=Math.floor(sr*v.dur),c=new Float32Array(n);
  for(let i=0;i<n;i++){const p=i/sr*v.freq%1;
   c[i]=(v.wave==='square'?(p<.5?1:-1):v.wave==='sawtooth'?2*p-1:
    v.wave==='triangle'?2*Math.abs(2*p-1)-1:Math.sin(2*Math.PI*p))*(v.vol/100)*0.9;
   const fade=Math.min(i,n-i,sr*0.01);c[i]*=clamp(fade/(sr*0.01),0,1);}
  return {ch:[c],sr};};
 function draw(){const v=readVals(body);
  const {ch}=make({...v,dur:Math.min(0.05,20/v.freq+0.005)});
  drawWave($(body,'[data-wave]'),{ch,dur:ch[0].length/44100});
  $(body,'[data-note]').innerHTML='<bdi dir="ltr">'+v.freq+' Hz</bdi> · '+esc(
   v.freq<60?fa('باس خیلی پایین؛ بیشتر بلندگوها پخشش نمی‌کنن.','Very low bass; most speakers cannot reproduce it.'):
    v.freq>14000?fa('فرکانس بالا؛ با صدای کم گوش بده.','High frequency; listen at low volume.'):
    fa('در محدوده شنوایی معمول.','Within the usual hearing range.'));
  ui.status('\u2066'+v.freq+' Hz\u2069');}
 bindVals(body,draw);
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{
  const e=$(body,'[data-k=freq]');e.value=b.dataset.preset;
  e.dispatchEvent(new Event('input'));});
 genExport(body,ui,make,'anjamino-tone.wav');draw();}
function noiseGen(body,tool){
 const ui=genShell(body,tool,fa('نویز سفید، صورتی یا قهوه‌ای برای تمرکز و خواب.','White, pink or brown noise for focus and sleep.'),
  `<h3>${fa('رنگ نویز','Noise color')}</h3>`+seg('kind',[['white',fa('سفید','White')],
   ['pink',fa('صورتی','Pink')],['brown',fa('قهوه‌ای','Brown')]],'pink')+
  slider('dur',fa('مدت','Duration'),1,300,30,' s',1)+
  slider('vol',fa('صدا','Volume'),1,100,40,' %',1)+GEN_BTNS(),
  `<canvas class="jk-wave" data-wave width="1000" height="220"></canvas>
   <p class="jk-hint">${fa('صورتی ملایم‌تره، قهوه‌ای بم‌تر و عمیق‌تره، سفید تیزتره.','Pink is softer, brown is deeper, white is brighter.')}</p>`);
 const make=v=>{const sr=44100,n=Math.floor(sr*v.dur),c=new Float32Array(n);
  let b0=0,b1=0,b2=0,last=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;let x;
   if(v.kind==='pink'){b0=0.997*b0+0.029*w;b1=0.985*b1+0.032*w;
    b2=0.95*b2+0.048*w;x=(b0+b1+b2+w*0.05)*3.2;}
   else if(v.kind==='brown'){last=(last+0.02*w)/1.02;x=last*3.5;}
   else x=w*0.7;
   c[i]=clamp(x,-1,1)*(v.vol/100);}
  return {ch:[c],sr};};
 bindVals(body,()=>{const {ch}=make({...readVals(body),dur:0.2});
  drawWave($(body,'[data-wave]'),{ch,dur:0.2});});
 genExport(body,ui,make,'anjamino-noise.wav');
 const {ch}=make({...readVals(body),dur:0.2});
 drawWave($(body,'[data-wave]'),{ch,dur:0.2});}
function sweepGen(body,tool){
 const ui=genShell(body,tool,fa('جاروب فرکانسی از پایین به بالا (یا برعکس) برای تست پاسخ بلندگو.','A frequency sweep for testing speaker response.'),
  numField('f0',fa('شروع (Hz)','Start (Hz)'),20)+numField('f1',fa('پایان (Hz)','End (Hz)'),20000)+
  `<h3>${fa('نوع','Curve')}</h3>`+seg('curve',[['log',fa('لگاریتمی','Logarithmic')],
   ['lin',fa('خطی','Linear')]],'log')+
  slider('dur',fa('مدت','Duration'),1,60,10,' s',1)+
  slider('vol',fa('صدا','Volume'),1,100,40,' %',1)+GEN_BTNS(),
  `<canvas class="jk-wave" data-wave width="1000" height="220"></canvas>
   <p class="jk-hint" data-note></p>`);
 const make=v=>{const sr=44100,n=Math.floor(sr*v.dur),c=new Float32Array(n);
  let phase=0;for(let i=0;i<n;i++){const p=i/n;
   const f=v.curve==='log'?v.f0*Math.pow(v.f1/v.f0,p):v.f0+(v.f1-v.f0)*p;
   phase+=2*Math.PI*f/sr;c[i]=Math.sin(phase)*(v.vol/100)*0.9;}
  return {ch:[c],sr};};
 function draw(){const v=readVals(body);
  $(body,'[data-note]').textContent=`${v.f0} → ${v.f1} Hz · ${v.dur} s`;
  const {ch}=make({...v,dur:Math.min(v.dur,2)});
  drawWave($(body,'[data-wave]'),{ch,dur:ch[0].length/44100});}
 bindVals(body,draw);genExport(body,ui,make,'anjamino-sweep.wav');draw();}
function binauralGen(body,tool){
 const ui=genShell(body,tool,fa('دو فرکانس کمی متفاوت در هر گوش؛ با هدفون گوش بده.','Two slightly different tones, one per ear; use headphones.'),
  slider('carrier',fa('فرکانس پایه','Carrier'),50,1000,200,' Hz',1)+
  slider('beat',fa('ضربان','Beat'),1,40,10,' Hz',0.5)+
  slider('dur',fa('مدت','Duration'),10,1800,300,' s',10)+
  slider('vol',fa('صدا','Volume'),1,100,40,' %',1)+GEN_BTNS(),
  `<div class="jk-grid2">${[['delta',2,'Delta · '+fa('خواب عمیق','deep sleep')],
    ['theta',6,'Theta · '+fa('مدیتیشن','meditation')],
    ['alpha',10,'Alpha · '+fa('آرامش','relaxation')],
    ['beta',20,'Beta · '+fa('تمرکز','focus')]].map(([k,f,l])=>
    `<button class="jk-card" data-preset="${f}"><b>${f} Hz</b><span>${l}</span></button>`).join('')}</div>
   <p class="jk-hint">🎧 ${fa('فقط با هدفون کار می‌کند؛ ادعای درمانی ندارد.','Headphones required; no medical claims.')}</p>`);
 const make=v=>{const sr=44100,n=Math.floor(sr*v.dur);
  const L0=new Float32Array(n),R0=new Float32Array(n);
  for(let i=0;i<n;i++){const g=(v.vol/100)*0.8*
    clamp(Math.min(i,n-i)/(sr*2),0,1);
   L0[i]=Math.sin(2*Math.PI*v.carrier*i/sr)*g;
   R0[i]=Math.sin(2*Math.PI*(v.carrier+v.beat)*i/sr)*g;}
  return {ch:[L0,R0],sr};};
 $$(body,'[data-preset]').forEach(b=>b.onclick=()=>{
  const e=$(body,'[data-k=beat]');e.value=b.dataset.preset;
  e.dispatchEvent(new Event('input'));});
 genExport(body,ui,make,'anjamino-binaural.wav');}
const DTMF={'1':[697,1209],'2':[697,1336],'3':[697,1477],'A':[697,1633],
 '4':[770,1209],'5':[770,1336],'6':[770,1477],'B':[770,1633],
 '7':[852,1209],'8':[852,1336],'9':[852,1477],'C':[852,1633],
 '*':[941,1209],'0':[941,1336],'#':[941,1477],'D':[941,1633]};
function dtmfGen(body,tool){
 const ui=genShell(body,tool,fa('صدای کلیدهای تلفن (DTMF)؛ روی صفحه‌کلید بزن یا شماره رو بنویس.','Telephone keypad tones; tap the pad or type a sequence.'),
  slider('tone',fa('مدت هر صدا','Tone length'),50,1000,200,' ms',10)+
  slider('gap',fa('فاصله','Gap'),20,500,100,' ms',10)+
  slider('vol',fa('صدا','Volume'),1,100,50,' %',1)+GEN_BTNS(),
  `<label class="jk-field"><span>${fa('دنباله','Sequence')}</span>
    <input class="jk-input mono" data-seq dir="ltr" value="09123456789"></label>
   <div class="jk-grid2" style="grid-template-columns:repeat(4,1fr)">
   ${Object.keys(DTMF).map(k=>`<button class="jk-btn" data-key="${k}">${k}</button>`).join('')}</div>`);
 const make=v=>{const sr=44100,seq=($(body,'[data-seq]').value||'')
    .toUpperCase().split('').filter(k=>DTMF[k]);
  const tn=Math.floor(sr*v.tone/1000),gp=Math.floor(sr*v.gap/1000);
  const c=new Float32Array(Math.max(1,seq.length*(tn+gp)));
  seq.forEach((k,idx)=>{const [f1,f2]=DTMF[k],s=idx*(tn+gp);
   for(let i=0;i<tn;i++)c[s+i]=(Math.sin(2*Math.PI*f1*i/sr)+
    Math.sin(2*Math.PI*f2*i/sr))/2*(v.vol/100)*0.9*
    clamp(Math.min(i,tn-i)/(sr*0.005),0,1);});
  return {ch:[c],sr};};
 $$(body,'[data-key]').forEach(b=>b.onclick=()=>{
  $(body,'[data-seq]').value+=b.dataset.key;
  const v=readVals(body),sr=44100,n=Math.floor(sr*v.tone/1000);
  const c=new Float32Array(n),[f1,f2]=DTMF[b.dataset.key];
  for(let i=0;i<n;i++)c[i]=(Math.sin(2*Math.PI*f1*i/sr)+
   Math.sin(2*Math.PI*f2*i/sr))/2*0.45;
  playCh([c],sr);});
 genExport(body,ui,make,'anjamino-dtmf.wav');}
function metronomeTool(body,tool){
 let timer=null,beat=0,taps=[];
 const ui=genShell(body,tool,fa('مترونوم با تأکید روی ضرب اول؛ سرعت (\u2066BPM\u2069) رو با ضربه‌زدن هم می‌تونی پیدا کنی.','Metronome with a first-beat accent; tap to find the BPM.'),
  slider('bpm',fa('تمپو (\u2066BPM\u2069)','Tempo (BPM)'),30,240,100,'',1)+
  `<h3>${fa('ضرب در میزان','Beats per bar')}</h3><div dir="ltr">`+
  seg('beats',[[2,'2'],[3,'3'],[4,'4'],[6,'6']],4)+'</div>'+
  slider('vol',fa('صدا','Volume'),1,100,60,' %',1)+
  `<button class="jk-btn block primary" data-start>▶ ${fa('شروع','Start')}</button>
   <button class="jk-btn block" data-tap>👆 ${fa('ضربه بزن','Tap tempo')}</button>
   <p class="jk-hint">${fa('خروجی WAV یک دقیقه کلیک مترونوم است.','WAV export is one minute of clicks.')}</p>
   <button class="jk-btn block" data-savewav>⬇ WAV</button>`,
  `<div data-dots dir="ltr" style="display:flex;gap:12px;justify-content:center;padding:36px 0"></div>
   <p class="jk-hint" dir="ltr" style="text-align:center;unicode-bidi:isolate" data-bpmnote></p>`);
 function dots(active){const v=readVals(body);
  $(body,'[data-dots]').innerHTML=[...Array(v.beats||4)].map((_,i)=>
   `<span style="width:${i===0?34:26}px;height:${i===0?34:26}px;border-radius:50%;
     background:${i===active?(i===0?'#d4291b':'#3554f5'):'#d8d2c4'};display:inline-block"></span>`).join('');
  $(body,'[data-bpmnote]').textContent=(v.bpm||100)+' BPM · '+(v.beats||4)+'/4';}
 function click(accent,v){const ctx=actx(),o=ctx.createOscillator(),
   g=ctx.createGain();o.frequency.value=accent?1568:1046;
  g.gain.setValueAtTime((v.vol||60)/100*0.7,ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.07);
  o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.08);}
 function start(){const tick=()=>{const v=readVals(body);
    click(beat%(v.beats||4)===0,v);dots(beat%(v.beats||4));beat++;
    timer=setTimeout(tick,60000/(v.bpm||100));};tick();}
 $(body,'[data-start]').onclick=e=>{if(timer){clearTimeout(timer);timer=null;
   e.target.textContent='▶ '+fa('شروع','Start');dots(-1);}
  else{beat=0;start();e.target.textContent='⏸ '+fa('توقف','Stop');}};
 $(body,'[data-tap]').onclick=()=>{const now=performance.now();
  taps=taps.filter(x=>now-x<3000);taps.push(now);
  if(taps.length>1){const bpm=Math.round(60000/
    ((taps[taps.length-1]-taps[0])/(taps.length-1)));
   const e=$(body,'[data-k=bpm]');e.value=clamp(bpm,30,240);
   e.dispatchEvent(new Event('input'));}};
 bindVals(body,()=>dots(-1));
 genExport(body,ui,v=>{const sr=44100,c=new Float32Array(sr*60);
  const step=Math.floor(sr*60/v.bpm);
  for(let s=0,b=0;s<c.length;s+=step,b++){const f=b%v.beats===0?1568:1046;
   for(let i=0;i<sr*0.07&&s+i<c.length;i++)
    c[s+i]=Math.sin(2*Math.PI*f*i/sr)*Math.exp(-i/(sr*0.02))*(v.vol/100)*0.7;}
  return {ch:[c],sr};},'anjamino-metronome.wav');
 dots(-1);}

/* ================= GIF89a encoder (3-3-2 palette, LZW) ================= */
function gifBlob(frames,w,h,delayCs){
 const bytes=[];const push=(...b)=>b.forEach(x=>bytes.push(x&255));
 const push16=v=>push(v&255,(v>>8)&255);
 'GIF89a'.split('').forEach(c=>push(c.charCodeAt(0)));
 push16(w);push16(h);push(0xF7,0,0);
 for(let i=0;i<256;i++)push(((i>>5)&7)*255/7,((i>>2)&7)*255/7,(i&3)*255/3);
 push(0x21,0xFF,11);'NETSCAPE2.0'.split('').forEach(c=>push(c.charCodeAt(0)));
 push(3,1,0,0,0);
 frames.forEach(fr=>{const d=fr.data,idx=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)idx[i]=((d[i*4]>>5)<<5)|((d[i*4+1]>>5)<<2)|(d[i*4+2]>>6);
  push(0x21,0xF9,4,0);push16(delayCs);push(0,0);
  push(0x2C);push16(0);push16(0);push16(w);push16(h);push(0);
  /* LZW */
  const out=[];let cur=0,curBits=0;
  const emit=(code,size)=>{cur|=code<<curBits;curBits+=size;
   while(curBits>=8){out.push(cur&255);cur>>=8;curBits-=8;}};
  let dict=new Map(),next=258,size=9;
  const reset=()=>{dict=new Map();next=258;size=9;};
  emit(256,size);let prefix=idx[0];
  for(let i=1;i<idx.length;i++){const k=idx[i],key=(prefix<<8)|k;
   if(dict.has(key))prefix=dict.get(key);
   else{emit(prefix,size);
    if(next<4096){dict.set(key,next++);
     if(next-1>=(1<<size)&&size<12)size++;}
    else{emit(256,size);reset();}
    prefix=k;}}
  emit(prefix,size);emit(257,size);
  if(curBits>0)out.push(cur&255);
  push(8);
  for(let i=0;i<out.length;i+=255){const blk=out.slice(i,i+255);
   push(blk.length,...blk);}
  push(0);});
 push(0x3B);
 return new Blob([new Uint8Array(bytes)],{type:'image/gif'});}

/* ================= video tools ================= */
const VIDEO_TIPS={
 'video-inspector':()=>fa('ویدیو رو بنداز؛ ابعاد، مدت، نرخ فریم تقریبی و حجم رو نشون می‌ده.','Drop a video; see dimensions, duration, approximate frame rate and size.'),
 'video-frames':()=>fa('فریم‌های ویدیو رو در زمان‌های مشخص به صورت PNG جدا کن.','Extract frames at chosen times as PNGs.'),
 'video-thumbnails':()=>fa('از ویدیو یک برگه بندانگشتی (contact sheet) بساز.','Build a thumbnail contact sheet from a video.'),
 'video-to-gif':()=>fa('بخشی از ویدیو رو به GIF تبدیل کن؛ عرض و FPS کمتر یعنی فایل سبک‌تر.','Turn part of a video into a GIF; smaller width/FPS means a lighter file.'),
 'video-trim':()=>fa('بازه دلخواه ویدیو رو برش بزن و ذخیره کن.','Cut out the range you want and save it.'),
 'video-crop':()=>fa('قاب ویدیو رو با درصد از هر طرف ببر.','Crop the frame by percentages.'),
 'video-compress':()=>fa('با کم‌کردن ابعاد و بیت‌ریت، حجم ویدیو رو کم کن.','Shrink the file by lowering size and bitrate.'),
 'video-resize':()=>fa('ابعاد ویدیو رو به اندازه دلخواه تغییر بده.','Resize the video to the dimensions you want.'),
 'mute-video':()=>fa('صدای ویدیو رو کامل حذف کن.','Remove the soundtrack completely.'),
 'video-rotate':()=>fa('ویدیو رو بچرخون یا آینه‌ای کن.','Rotate or flip the video.'),
 'video-speed':()=>fa('سرعت ویدیو رو کم‌وزیاد کن (صدا هم همراهش تغییر می‌کند).','Speed the video up or slow it down (audio follows).'),
 'video-converter':()=>fa('ویدیو رو دوباره رمزگذاری کن؛ خروجی WebM است و MP4 فقط اگر مرورگر پشتیبانی کند.','Re-encode the video; output is WebM, MP4 only where the browser supports it.'),
 'gif-frames':()=>fa('فریم‌های یک GIF رو جدا و به صورت PNG ذخیره کن.','Split a GIF into PNG frames.'),
 'gif-maker-media':()=>fa('چند عکس رو پشت سر هم به یک GIF تبدیل کن.','Turn several images into one GIF.')};
function videoControls(id){
 switch(id){
 case 'video-frames':return slider('count',fa('تعداد فریم','Frames'),1,60,12,'',1)+
   slider('width',fa('عرض خروجی','Output width'),160,1920,640,' px',20);
 case 'video-thumbnails':return slider('count',fa('تعداد','Count'),2,48,12,'',1)+
   slider('cols',fa('ستون','Columns'),1,8,4,'',1)+
   slider('width',fa('عرض هر بندانگشتی','Thumb width'),80,640,240,' px',10);
 case 'video-to-gif':return numField('start',fa('شروع (ثانیه)','Start (s)'),0,0.1)+
   slider('dur',fa('مدت','Duration'),0.5,30,4,' s',0.5)+
   slider('fps','FPS',2,24,10,'',1)+slider('width',fa('عرض','Width'),120,960,420,' px',10);
 case 'video-trim':return numField('start',fa('شروع (ثانیه)','Start (s)'),0,0.1)+
   numField('end',fa('پایان (ثانیه)','End (s)'),0,0.1);
 case 'video-crop':return slider('cl',fa('برش چپ','Crop left'),0,45,10,' %',1)+
   slider('cr',fa('برش راست','Crop right'),0,45,10,' %',1)+
   slider('ct',fa('برش بالا','Crop top'),0,45,10,' %',1)+
   slider('cb',fa('برش پایین','Crop bottom'),0,45,10,' %',1);
 case 'video-compress':return `<h3>${fa('کیفیت','Quality')}</h3>`+
   seg('q',[['low',fa('کم‌حجم','Small')],['med',fa('متوسط','Medium')],
    ['high',fa('خوب','Good')]],'med')+
   slider('scale',fa('مقیاس ابعاد','Size scale'),25,100,50,' %',5);
 case 'video-resize':return numField('w',fa('عرض','Width'),640)+
   numField('h',fa('ارتفاع','Height'),360)+
   checkField('keep',fa('حفظ نسبت ابعاد','Keep aspect ratio'),true);
 case 'video-rotate':return `<h3>${fa('چرخش','Rotation')}</h3>`+
   seg('deg',[[0,'0°'],[90,'90°'],[180,'180°'],[270,'270°']],90)+
   checkField('fliph',fa('آینه افقی','Flip horizontal'),false)+
   checkField('flipv',fa('آینه عمودی','Flip vertical'),false);
 case 'video-speed':return slider('rate',fa('سرعت','Speed'),0.25,4,1.5,'×',0.25);
 case 'video-converter':return `<h3>${fa('قالب خروجی','Output format')}</h3>`+
   seg('fmt',[['webm','WebM'],['mp4','MP4']],'webm')+
   slider('scale',fa('مقیاس ابعاد','Size scale'),25,100,100,' %',5);
 case 'gif-maker-media':return slider('delay',fa('مکث هر فریم','Frame delay'),50,2000,400,' ms',50)+
   slider('width',fa('عرض','Width'),120,960,480,' px',10)+
   `<label class="jk-field"><span>${fa('پس‌زمینه','Background')}</span>
     <input type="color" data-k="bg" value="#ffffff"></label>`;
 case 'gif-frames':return slider('maxf',fa('حداکثر فریم','Max frames'),1,200,60,'',1);
 default:return '';}}
function seekTo(vid,time){return new Promise(res=>{let done=false;
 const fin=()=>{if(!done){done=true;res();}};
 vid.addEventListener('seeked',fin,{once:true});
 setTimeout(fin,2500);vid.currentTime=clamp(time,0,Math.max(0,vid.duration-0.05));});}
function pickMime(fmt){const cands=fmt==='mp4'?
  ['video/mp4;codecs=avc1,mp4a','video/mp4']:
  ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 return cands.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||'';}
function videoTool(body,tool){
 const id=tool.id;let file=null,url=null,images=[],cancel=false,busy=false;
 const isGifMaker=id==='gif-maker-media',isGifFrames=id==='gif-frames';
 const ui=shell(body,tool,VIDEO_TIPS[id](),
  railBtns([['main','🎬',fa('پیش‌نمایش','Preview')],
   ['info','ℹ',fa('جزئیات','Details')],['result','⬇',fa('خروجی','Output')]],'main'),
  `<h3>${fa('تنظیمات','Settings')}</h3>${videoControls(id)}
   <button class="jk-btn block primary" data-run>⬇ ${fa('ساخت خروجی','Create output')}</button>
   <button class="jk-btn block ghost" data-cancel hidden>✕ ${fa('لغو','Cancel')}</button>
   <p class="jk-hint">${isGifMaker||isGifFrames||id==='video-to-gif'
     ?fa('خروجی GIF است؛ عرض و تعداد فریم کمتر یعنی فایل سبک‌تر.','Output is a GIF; smaller width / fewer frames means a lighter file.')
     :id==='video-frames'||id==='video-thumbnails'
     ?fa('خروجی PNG است؛ روی هر فریم بزن تا دانلود بشه.','Output is PNG; tap a frame to download it.')
     :id==='video-inspector'
     ?fa('فقط جزئیات ویدیو نشون داده می‌شه؛ چیزی ساخته نمی‌شه.','Details only; nothing is rendered.')
     :NOTE_WEBM()}</p>`,
  `<div data-pane="main"><div data-area>${dropHtml(
     isGifMaker?'image/*':isGifFrames?'image/gif':'video/*',
     isGifMaker?fa('چند عکس بنداز یا انتخاب کن','Drop several images or choose them')
      :isGifFrames?fa('فایل GIF رو اینجا بنداز یا انتخاب کن','Drop a GIF here or choose one')
      :fa('ویدیو رو اینجا بنداز یا انتخاب کن','Drop a video here or choose one'),
     isGifMaker||isGifFrames?'🖼':'🎬')}</div>
    <video data-vid controls playsinline style="width:100%;max-height:420px;border-radius:12px;background:#000" hidden></video>
    <div data-grid style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-top:10px"></div>
    <div class="jk-toolbar"><span data-info></span></div></div>
   ${infoPane('<span data-details>'+fa('اول یک فایل انتخاب کن.','Choose a file first.')+'</span>')}
   ${resultPane()}`);
 bindRail(body);bindVals(body);
 const vid=$(body,'[data-vid]');
 function syncEmpty(){const off=isGifMaker?!images.length:!file;
  $$(body,'[data-run],[data-act=save],[data-act=export]').forEach(e=>{
   e.disabled=off||busy;e.style.opacity=(off||busy)?'.45':'';
   e.style.cursor=(off||busy)?'not-allowed':'';});}
 function details(rows){$(body,'[data-details]').innerHTML=rows.map(([k,val])=>
   `<div class="jk-card"><b>${esc(k)}</b><span><bdi dir="auto">${esc(val)}</bdi></span></div>`).join('')+
   `<button class="jk-btn block" data-copyjson>${fa('کپی JSON','Copy JSON')}</button>`;
  $(body,'[data-copyjson]').onclick=()=>
   copy(JSON.stringify(Object.fromEntries(rows),null,2));}
 async function load(files){
  if(isGifMaker){images=[];
   for(const f of files){const img=new Image();
    img.src=URL.createObjectURL(f);await img.decode().catch(()=>{});
    images.push(img);}
   $(body,'[data-grid]').innerHTML=images.map((im,i)=>
    `<img src="${im.src}" alt="${i+1}" style="width:100%;border-radius:8px">`).join('');
   $(body,'[data-area]').innerHTML='';syncEmpty();
   ui.status(images.length+' '+fa('عکس','images'));return;}
  file=files[0];if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(file);
  if(isGifFrames){$(body,'[data-grid]').innerHTML=
    `<img src="${url}" style="max-width:100%;border-radius:8px">`;
   $(body,'[data-area]').innerHTML='';
   details([[fa('نام','Name'),file.name],[fa('حجم','Size'),fmtBytes(file.size)]]);
   syncEmpty();ui.status(file.name);return;}
  vid.src=url;vid.hidden=false;$(body,'[data-area]').innerHTML='';
  await new Promise(r=>{vid.onloadedmetadata=r;setTimeout(r,3000);});
  if(!isFinite(vid.duration)){ /* some webm need a seek to learn duration */
   vid.currentTime=1e7;await new Promise(r=>setTimeout(r,400));
   vid.currentTime=0;}
  const rows=[[fa('نام','Name'),file.name],[fa('نوع','Type'),file.type||'—'],
   [fa('حجم','Size'),fmtBytes(file.size)],
   [fa('ابعاد','Dimensions'),vid.videoWidth+'×'+vid.videoHeight],
   [fa('مدت','Duration'),fmtT(vid.duration)],
   [fa('نسبت ابعاد','Aspect'),(vid.videoWidth/Math.max(1,vid.videoHeight)).toFixed(3)],
   [fa('بیت‌ریت تقریبی','Approx. bitrate'),
    isFinite(vid.duration)&&vid.duration?((file.size*8/vid.duration)/1e6).toFixed(2)+' Mbps':'—']];
  details(rows);
  $(body,'[data-info]').textContent=
   `${file.name} · ${vid.videoWidth}×${vid.videoHeight} · ${fmtT(vid.duration)} · ${fmtBytes(file.size)}`;
  if(id==='video-trim'){const e=$(body,'[data-k=end]');
   if(e&&isFinite(vid.duration))e.value=vid.duration.toFixed(2);}
  syncEmpty();ui.status(file.name);}
 bindDrop(body,load,isGifMaker);
 async function grabFrames(count,width){const frames=[];
  const h=Math.max(2,Math.round(width*vid.videoHeight/vid.videoWidth));
  const cv=document.createElement('canvas');cv.width=width;cv.height=h;
  const g=cv.getContext('2d');vid.pause();
  for(let i=0;i<count;i++){if(cancel)break;
   const time=vid.duration*(count===1?0.5:i/(count-1))*0.98;
   await seekTo(vid,time);g.drawImage(vid,0,0,width,h);
   frames.push({time,img:g.getImageData(0,0,width,h),
    url:cv.toDataURL('image/png')});
   ui.status(fa('فریم','Frame')+' '+(i+1)+'/'+count);}
  return {frames,w:width,h};}
 function frameGrid(frames,prefix){$(body,'[data-grid]').innerHTML=frames.map((f,i)=>
   `<button class="jk-thumb" data-fr="${i}"><img src="${f.url}" style="width:100%">
     <small>${fmtT(f.time)} · PNG</small></button>`).join('');
  $$(body,'[data-fr]').forEach(b=>b.onclick=()=>{
   const a=document.createElement('a');a.href=frames[+b.dataset.fr].url;
   a.download=prefix+'-'+(+b.dataset.fr+1)+'.png';document.body.appendChild(a);a.click();a.remove();});}
 async function renderVideo(v){ /* canvas captureStream + MediaRecorder */
  const vw=vid.videoWidth,vh=vid.videoHeight;
  let sx=0,sy=0,sw=vw,sh=vh,outW=vw,outH=vh,rate=1,start=0,
      end=isFinite(vid.duration)?vid.duration:0,bitrate=5000000,fmt='webm';
  if(id==='video-trim'){start=v.start||0;end=v.end>start?v.end:end;}
  if(id==='video-crop'){sx=vw*v.cl/100;sy=vh*v.ct/100;
   sw=vw*(100-v.cl-v.cr)/100;sh=vh*(100-v.ct-v.cb)/100;outW=sw;outH=sh;}
  if(id==='video-compress'){const s=(v.scale||50)/100;outW=vw*s;outH=vh*s;
   bitrate=v.q==='low'?600000:v.q==='high'?6000000:2000000;}
  if(id==='video-resize'){outW=v.w||vw;
   outH=v.keep?Math.round(outW*vh/vw):(v.h||vh);}
  if(id==='video-speed')rate=v.rate||1;
  if(id==='video-converter'){fmt=v.fmt||'webm';
   const s=(v.scale||100)/100;outW=vw*s;outH=vh*s;}
  const deg=id==='video-rotate'?(v.deg||0):0;
  const swap=deg===90||deg===270;
  outW=Math.max(2,Math.round(outW/2)*2);outH=Math.max(2,Math.round(outH/2)*2);
  const cv=document.createElement('canvas');
  cv.width=swap?outH:outW;cv.height=swap?outW:outH;
  const g=cv.getContext('2d');
  const stream=cv.captureStream(30);
  if(id!=='mute-video'){try{const ctx=actx();
    if(!vid._srcNode){vid._srcNode=ctx.createMediaElementSource(vid);
     vid._dest=ctx.createMediaStreamDestination();
     vid._srcNode.connect(vid._dest);
     const g0=ctx.createGain();g0.gain.value=0;
     vid._srcNode.connect(g0).connect(ctx.destination);}
    vid._dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));
   }catch(e){}}
  const mime=pickMime(fmt);
  if(!mime)throw new Error(fa('مرورگرت این قالب را ضبط نمی‌کند؛ WebM را امتحان کن.',
   'Your browser cannot record this format; try WebM.'));
  const rec=new MediaRecorder(stream,{mimeType:mime,
   videoBitsPerSecond:bitrate});
  const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const stopped=new Promise(r=>rec.onstop=r);
  vid.pause();await seekTo(vid,start);
  vid.playbackRate=rate;rec.start(250);
  await vid.play().catch(()=>{});
  await new Promise(res=>{const loop=()=>{
    if(cancel||vid.ended||vid.currentTime>=end){res();return;}
    g.save();g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);
    g.translate(cv.width/2,cv.height/2);g.rotate(deg*Math.PI/180);
    g.scale(id==='video-rotate'&&v.fliph?-1:1,id==='video-rotate'&&v.flipv?-1:1);
    g.drawImage(vid,sx,sy,sw,sh,-outW/2,-outH/2,outW,outH);g.restore();
    ui.status(fa('در حال رندر','Rendering')+' '+
     Math.round(clamp((vid.currentTime-start)/Math.max(.1,end-start),0,1)*100)+'%');
    requestAnimationFrame(loop);};loop();});
  vid.pause();vid.playbackRate=1;rec.stop();await stopped;
  const ext=mime.includes('mp4')?'mp4':'webm';
  return {blob:new Blob(chunks,{type:mime}),ext};}
 async function run(){if(busy)return;
  const v=readVals(body);cancel=false;busy=true;syncEmpty();
  $(body,'[data-cancel]').hidden=false;
  try{
   if(isGifMaker){if(!images.length)throw new Error(fa('اول عکس انتخاب کن','Choose images first'));
    const w=v.width||480,h=Math.max(2,Math.round(w*images[0].naturalHeight/
     Math.max(1,images[0].naturalWidth)));
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const g=cv.getContext('2d');const frames=images.map(img=>{
     g.fillStyle=v.bg||'#ffffff';g.fillRect(0,0,w,h);
     const s=Math.min(w/img.naturalWidth,h/img.naturalHeight);
     g.drawImage(img,(w-img.naturalWidth*s)/2,(h-img.naturalHeight*s)/2,
      img.naturalWidth*s,img.naturalHeight*s);
     return g.getImageData(0,0,w,h);});
    const blob=gifBlob(frames,w,h,Math.round((v.delay||400)/10));
    dl(blob,'anjamino.gif');
    showResult(body,`<img src="${URL.createObjectURL(blob)}" style="max-width:100%">
     <div class="jk-card"><b>anjamino.gif</b><span>${fmtBytes(blob.size)}</span></div>`);
   }else if(isGifFrames){if(!file)throw new Error(fa('اول GIF انتخاب کن','Choose a GIF first'));
    if(!window.ImageDecoder)throw new Error(fa(
     'این مرورگر فریم‌های GIF را جدا نمی‌کند (ImageDecoder ندارد)؛ در کروم امتحان کن.',
     'This browser cannot split GIF frames (no ImageDecoder); try Chrome.'));
    const dec=new ImageDecoder({data:await file.arrayBuffer(),type:'image/gif'});
    await dec.tracks.ready;
    const total=dec.tracks.selectedTrack.frameCount;
    const count=Math.min(total,v.maxf||60),frames=[];
    const cv=document.createElement('canvas');
    for(let i=0;i<count;i++){if(cancel)break;
     const {image}=await dec.decode({frameIndex:i});
     cv.width=image.displayWidth;cv.height=image.displayHeight;
     cv.getContext('2d').drawImage(image,0,0);
     frames.push({time:i,url:cv.toDataURL('image/png')});
     ui.status(fa('فریم','Frame')+' '+(i+1)+'/'+count);}
    frameGrid(frames,file.name.replace(/\.gif$/i,''));
    ui.status(frames.length+'/'+total+' '+fa('فریم','frames'));
   }else{if(!file)throw new Error(fa('اول ویدیو انتخاب کن','Choose a video first'));
    if(id==='video-inspector'){$(body,'[data-rail="info"]').click();
     ui.status(t().done+' ✓');}
    else if(id==='video-frames'){const {frames}=await grabFrames(v.count||12,v.width||640);
     frameGrid(frames,file.name.replace(/\.[^.]+$/,''));ui.status(t().done+' ✓');}
    else if(id==='video-thumbnails'){
     const {frames,w,h}=await grabFrames(v.count||12,v.width||240);
     const cols=v.cols||4,rows=Math.ceil(frames.length/cols);
     const cv=document.createElement('canvas');
     cv.width=cols*w;cv.height=rows*(h+22);const g=cv.getContext('2d');
     g.fillStyle='#111';g.fillRect(0,0,cv.width,cv.height);
     await Promise.all(frames.map((f,i)=>new Promise(r=>{const im=new Image();
       im.onload=()=>{g.drawImage(im,(i%cols)*w,Math.floor(i/cols)*(h+22));
        g.fillStyle='#fff';g.font='14px system-ui';
        g.fillText(fmtT(f.time),(i%cols)*w+6,Math.floor(i/cols)*(h+22)+h+16);r();};
       im.src=f.url;})));
     frameGrid(frames,file.name.replace(/\.[^.]+$/,''));
     cv.toBlob(b=>{dl(b,'anjamino-thumbnails.png');
      showResult(body,`<img src="${URL.createObjectURL(b)}" style="max-width:100%">
       <div class="jk-card"><b>anjamino-thumbnails.png</b><span>${fmtBytes(b.size)}</span></div>`);});
     ui.status(t().done+' ✓');}
    else if(id==='video-to-gif'){vid.pause();
     const w=v.width||420,h=Math.max(2,Math.round(w*vid.videoHeight/vid.videoWidth));
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;
     const g=cv.getContext('2d');const n=Math.floor((v.dur||4)*(v.fps||10));
     const frames=[];
     for(let i=0;i<n;i++){if(cancel)break;
      await seekTo(vid,(v.start||0)+i/(v.fps||10));
      g.drawImage(vid,0,0,w,h);frames.push(g.getImageData(0,0,w,h));
      ui.status('GIF '+(i+1)+'/'+n);}
     const blob=gifBlob(frames,w,h,Math.round(100/(v.fps||10)));
     dl(blob,'anjamino.gif');
     showResult(body,`<img src="${URL.createObjectURL(blob)}" style="max-width:100%">
      <div class="jk-card"><b>anjamino.gif</b><span>${fmtBytes(blob.size)} · ${frames.length} ${fa('فریم','frames')}</span></div>`);
     ui.status(t().done+' ✓ '+fmtBytes(blob.size));}
    else{const {blob,ext}=await renderVideo(v);
     const name=file.name.replace(/\.[^.]+$/,'')+'-'+id.replace('video-','')+'.'+ext;
     dl(blob,name);
     showResult(body,`<video controls playsinline style="width:100%" src="${URL.createObjectURL(blob)}"></video>
      <div class="jk-card"><b>${esc(name)}</b><span>${fmtBytes(blob.size)}</span></div>`);
     ui.status(t().done+' ✓ '+fmtBytes(blob.size));}}
  }catch(e){ui.status('✕ '+e.message);toast(e.message);}
  busy=false;$(body,'[data-cancel]').hidden=true;syncEmpty();}
 $(body,'[data-run]').onclick=run;
 $(body,'[data-cancel]').onclick=()=>{cancel=true;};
 ui.onExport(run);ui.onSave(run);bindVals(body);syncEmpty();
}

/* ================= recorders ================= */
function recorderTool(body,tool){
 const id=tool.id;let stream=null,rec=null,chunks=[],started=0,timer=null,blob=null;
 const tips={'voice-recorder':fa('با میکروفون ضبط کن، گوش بده و ذخیره کن. قالب فایل به مرورگر بستگی دارد (معمولاً WebM یا M4A).','Record with your microphone, listen and save. File format depends on the browser (usually WebM or M4A).'),
  'screen-recorder':fa('صفحه یا یک پنجره رو ضبط کن. مرورگر خودش انتخاب می‌کند چه چیزی به اشتراک گذاشته شود.','Record your screen or a window. The browser asks what to share.'),
  'webcam-recorder':fa('با دوربین و میکروفون ویدیو ضبط کن.','Record video with camera and microphone.'),
  'webcam-photo':fa('با وب‌کم عکس بگیر؛ تایمر و آینه هم دارد.','Take a webcam photo, with timer and mirror.')};
 const ui=shell(body,tool,tips[id],
  railBtns([['main','⏺',fa('ضبط','Record')],['info','ℹ',fa('راهنما','Guide')],
   ['result','⬇',fa('خروجی','Output')]],'main'),
  (id==='screen-recorder'?checkField('mic',fa('صدای میکروفون هم باشد','Include microphone'),false):'')+
  (id==='webcam-recorder'||id==='webcam-photo'?
   checkField('mirror',fa('آینه‌ای','Mirror'),true):'')+
  (id==='webcam-photo'?`<h3>${fa('تایمر','Timer')}</h3>`+
   seg('timer',[[0,fa('بدون تایمر','Off')],[3,'3s'],[5,'5s'],[10,'10s']],0)+
   `<h3>${fa('فیلتر','Filter')}</h3>`+seg('filter',[['none',fa('معمولی','None')],
    ['grayscale(1)',fa('سیاه‌سفید','B&W')],['sepia(.7)','Sepia'],
    ['saturate(1.8)',fa('رنگی‌تر','Vivid')]],'none'):'')+
  `<button class="jk-btn block primary" data-start>⏺ ${fa('شروع','Start')}</button>
   <button class="jk-btn block" data-stop hidden>⏹ ${fa('پایان','Stop')}</button>
   <p class="jk-hint">${fa('ضبط فقط روی همین دستگاه می‌ماند و جایی آپلود نمی‌شود.','Recording stays on this device; nothing is uploaded.')}</p>`,
  `<div data-pane="main">
    <p class="jk-hint" data-empty style="text-align:center;padding:28px 12px">${id==='voice-recorder'?'🎙':'📷'} ${fa('هنوز ضبطی شروع نشده؛ «شروع» رو بزن.','Nothing recorded yet — press Start.')}</p>
    <video data-vid autoplay playsinline muted style="width:100%;max-height:420px;border-radius:12px;background:#000" hidden></video>
    <canvas data-wave class="jk-wave" width="1000" height="160" hidden></canvas>
    <div class="jk-toolbar"><span data-timer style="font-size:22px;font-weight:800">0:00.0</span>
    <span data-info></span></div></div>
   ${infoPane(esc(tips[id]))}${resultPane()}`);
 bindRail(body);bindVals(body);
 const vid=$(body,'[data-vid]');
 function syncEmpty(){const off=!blob;
  $$(body,'[data-act=save],[data-act=export]').forEach(e=>{
   e.disabled=off;e.style.opacity=off?'.45':'';
   e.style.cursor=off?'not-allowed':'';});
  const em=$(body,'[data-empty]');
  if(em)em.style.display=stream||blob?'none':'';}
 function setTimer(){const el=$(body,'[data-timer]');
  timer=setInterval(()=>{el.textContent=fmtT((Date.now()-started)/1000);},100);}
 function cleanup(){if(timer)clearInterval(timer);timer=null;
  if(stream)stream.getTracks().forEach(tr=>tr.stop());stream=null;
  vid.hidden=true;vid.srcObject=null;$(body,'[data-wave]').hidden=true;
  syncEmpty();}
 async function start(){try{const v=readVals(body);syncEmpty();
   if(id==='voice-recorder')stream=await navigator.mediaDevices
     .getUserMedia({audio:true});
   else if(id==='screen-recorder'){stream=await navigator.mediaDevices
     .getDisplayMedia({video:true,audio:true});
    if(v.mic){try{const mic=await navigator.mediaDevices
      .getUserMedia({audio:true});
     mic.getAudioTracks().forEach(tr=>stream.addTrack(tr));}catch(e){}}}
   else stream=await navigator.mediaDevices
     .getUserMedia({video:true,audio:id==='webcam-recorder'});
   if(id==='voice-recorder')$(body,'[data-wave]').hidden=false;
   else{vid.hidden=false;vid.srcObject=stream;
    vid.style.transform=v.mirror?'scaleX(-1)':'';
    vid.style.filter=v.filter&&v.filter!=='none'?v.filter:'';}
   syncEmpty();
   if(id==='webcam-photo'){const wait=v.timer||0;
    for(let s=wait;s>0;s--){ui.status(s+'…');
     await new Promise(r=>setTimeout(r,1000));}
    const cv=document.createElement('canvas');
    cv.width=vid.videoWidth;cv.height=vid.videoHeight;
    const g=cv.getContext('2d');
    if(v.mirror){g.translate(cv.width,0);g.scale(-1,1);}
    if(v.filter&&v.filter!=='none')g.filter=v.filter;
    g.drawImage(vid,0,0);
    cv.toBlob(b=>{blob=b;syncEmpty();dl(b,'anjamino-photo.png');
     showResult(body,`<img src="${URL.createObjectURL(b)}" style="max-width:100%">
      <div class="jk-card"><b>anjamino-photo.png</b><span>${fmtBytes(b.size)}</span></div>`);
     ui.status(t().done+' ✓');},'image/png');
    cleanup();return;}
   const mime=id==='voice-recorder'?
    (['audio/webm;codecs=opus','audio/mp4','audio/webm']
     .find(m=>MediaRecorder.isTypeSupported(m))||''):
    pickMime('webm');
   rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
   chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
   rec.onstop=()=>{blob=new Blob(chunks,{type:rec.mimeType});syncEmpty();
    const ext=rec.mimeType.includes('mp4')?(id==='voice-recorder'?'m4a':'mp4'):'webm';
    const name='anjamino-'+id+'.'+ext;dl(blob,name);
    showResult(body,(id==='voice-recorder'?
     `<audio controls style="width:100%" src="${URL.createObjectURL(blob)}"></audio>`:
     `<video controls playsinline style="width:100%" src="${URL.createObjectURL(blob)}"></video>`)+
     `<div class="jk-card"><b>${name}</b><span>${fmtBytes(blob.size)}</span></div>`);
    ui.status(t().done+' ✓ '+fmtBytes(blob.size));cleanup();};
   rec.start(250);started=Date.now();setTimer();syncEmpty();
   $(body,'[data-start]').hidden=true;$(body,'[data-stop]').hidden=false;
   ui.status('⏺ '+fa('در حال ضبط…','Recording…'));
   if(id==='voice-recorder')levelMeter();
   stream.getVideoTracks().forEach(tr=>tr.onended=()=>stop());
  }catch(e){ui.status('✕ '+fa('دسترسی داده نشد یا دستگاه پیدا نشد: ','Permission denied or no device: ')+e.message);
   cleanup();}}
 function levelMeter(){try{const ctx=actx();
   const src=ctx.createMediaStreamSource(stream);
   const an=ctx.createAnalyser();an.fftSize=256;src.connect(an);
   const cv=$(body,'[data-wave]'),g=cv.getContext('2d');
   const data=new Uint8Array(an.frequencyBinCount);
   const loop=()=>{if(!rec||rec.state!=='recording')return;
    an.getByteFrequencyData(data);g.clearRect(0,0,1000,160);
    g.fillStyle='#f4f1ea';g.fillRect(0,0,1000,160);g.fillStyle='#d4291b';
    data.forEach((x,i)=>g.fillRect(i*8,160-x/255*150,6,x/255*150));
    requestAnimationFrame(loop);};loop();}catch(e){}}
 function stop(){if(rec&&rec.state==='recording')rec.stop();
  $(body,'[data-start]').hidden=false;$(body,'[data-stop]').hidden=true;}
 $(body,'[data-start]').onclick=start;
 $(body,'[data-stop]').onclick=stop;
 ui.onExport(()=>{if(blob)dl(blob,'anjamino-'+id+'.'+
   (blob.type.includes('png')?'png':blob.type.includes('mp4')?'mp4':'webm'));});
 ui.onSave(()=>{if(blob)$(body,'[data-act=export]').click();});
 syncEmpty();
}

/* ================= registry (all 40 Media catalog ids) ================= */
const AUDIO_IDS=['audio-inspector','audio-waveform','audio-trimmer',
 'audio-spectrogram','extract-audio','audio-volume','audio-fade','audio-speed',
 'audio-tempo','audio-pitch','reverse-audio','normalize-audio','remove-silence',
 'stereo-to-mono','audio-converter','audio-joiner'];
const VIDEO_IDS=['video-inspector','video-frames','video-thumbnails',
 'video-to-gif','video-trim','video-crop','video-compress','video-resize',
 'mute-video','video-rotate','video-speed','video-converter','gif-frames',
 'gif-maker-media'];
const RENDER={};
AUDIO_IDS.forEach(id=>RENDER[id]=audioTool);
VIDEO_IDS.forEach(id=>RENDER[id]=videoTool);
RENDER['tone-generator']=toneGen;
RENDER['noise-generator']=noiseGen;
RENDER['frequency-sweep']=sweepGen;
RENDER['binaural-beats']=binauralGen;
RENDER['dtmf-generator']=dtmfGen;
RENDER['metronome']=metronomeTool;
['voice-recorder','screen-recorder','webcam-recorder','webcam-photo']
 .forEach(id=>RENDER[id]=recorderTool);
window.MediaStudio={ids:new Set(Object.keys(RENDER)),
 render(tool,body,lang,ctx){L=lang||'fa';CTX=ctx||null;stopPlay();
  const fn=RENDER[tool.id];if(!fn)return false;
  try{fn(body,tool);}catch(e){
   body.innerHTML=`<p class="jk-err">✕ ${fa('این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.','This tool could not open in this browser; refresh, or run it in the bot.')}</p>`;}
  return true;}};
})();

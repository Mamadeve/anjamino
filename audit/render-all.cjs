/* Anjamino Mini App automated audit (jsdom). Usage: npm i jsdom (anywhere NODE_PATH resolves), then node audit/render-all.cjs / audit/deep.cjs. Stubs canvas/audio/media; no uploads/downloads. */
const fs=require('fs'),path=require('path');
const {JSDOM,requestInterceptor,VirtualConsole}=require('jsdom');
const ROOT=path.join(__dirname,'..','miniapp');
const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8'));
const errors=[];let cur='boot';
const vc=new VirtualConsole();vc.on('jsdomError',e=>{const m=String(e.detail&&e.detail.message||e.message||e);if(!/Could not load|not implemented: navigation|Could not parse CSS/i.test(m))errors.push({cur,kind:'jsdom',msg:m.slice(0,300)});});
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'');
const dom=new JSDOM(html,{url:'http://localhost/',runScripts:'dangerously',resources:{interceptors:[requestInterceptor(async req=>{try{const u=new URL(req.url);if(u.hostname!=='localhost')return new Response('',{headers:{'Content-Type':'text/javascript'}});const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory())return new Response('',{status:404});const ext=path.extname(p);const ct=ext==='.js'?'text/javascript':ext==='.css'?'text/css':ext==='.json'?'application/json':'application/octet-stream';return new Response(fs.readFileSync(p),{headers:{'Content-Type':ct}});}catch(e){return new Response('',{status:500})}})]},beforeParse(w){stub(w)},pretendToBeVisual:true,virtualConsole:vc});
const w=dom.window,d=w.document;
// stubs before app scripts finish? defer scripts run after parse; beforeParse would be better but recreate:
function stub(w){const d=w.document;
 w.matchMedia=q=>({matches:false,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
 w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};w.IntersectionObserver=class{constructor(cb){this.cb=cb}observe(el){try{this.cb([{isIntersecting:true,target:el}])}catch{}}unobserve(){}disconnect(){}};
 w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestIdleCallback=cb=>setTimeout(()=>cb({timeRemaining:()=>50}),0);w.cancelIdleCallback=clearTimeout;
 w.URL.createObjectURL=()=>'blob:audit';w.URL.revokeObjectURL=()=>{};
 if(!w.crypto||!w.crypto.getRandomValues)w.crypto=require('crypto').webcrypto;
 w.fetch=async u=>{const p=path.join(ROOT,String(u).replace(/^\.?\//,''));if(fs.existsSync(p))return{ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(p,'utf8')),text:async()=>fs.readFileSync(p,'utf8'),arrayBuffer:async()=>fs.readFileSync(p)};return{ok:false,status:404,json:async()=>({}),text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(0)};};
 const ctxStub=new Proxy({canvas:null,measureText:t=>({width:String(t).length*7}),getImageData:(x,y,ww,hh)=>({data:new Uint8ClampedArray(Math.max(4,ww*hh*4)),width:ww,height:hh}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})},{get(t,k){if(k in t)return t[k];return typeof k==='string'?(()=>{}):undefined},set(t,k,v){t[k]=v;return true}});
 w.HTMLCanvasElement.prototype.getContext=function(){return ctxStub};
 w.HTMLCanvasElement.prototype.toBlob=function(cb){cb(new w.Blob(['x'],{type:'image/png'}))};
 w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,iVBORw0KGgo=';
 w.HTMLMediaElement.prototype.play=async()=>{};w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.load=()=>{};
 w.AudioContext=w.webkitAudioContext=class{constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={};this.state='running'}createOscillator(){return{frequency:{value:440,setValueAtTime(){}},connect(){},start(){},stop(){}}}createGain(){return{gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}createBuffer(){return{duration:1,sampleRate:44100,numberOfChannels:1,length:44100,getChannelData:()=>new Float32Array(44100),copyToChannel(){},copyFromChannel(){}}}createBufferSource(){return{buffer:null,connect(){},start(){},stop(){}}}createAnalyser(){return{fftSize:2048,frequencyBinCount:1024,getByteFrequencyData(a){a.fill(0)},getByteTimeDomainData(a){a.fill(128)},connect(){}}}decodeAudioData=async()=>({duration:1,sampleRate:44100,numberOfChannels:1,length:44100,getChannelData:()=>new Float32Array(44100)});close=async()=>{};resume=async()=>{}};
 w.MediaRecorder=class{constructor(){this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable&&this.ondataavailable({data:new w.Blob(['x'])});this.onstop&&this.onstop()}};
 w.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[]}),enumerateDevices:async()=>[]};
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{},readText:async()=>'audit text'},configurable:true});
 w.Notification={permission:'denied',requestPermission:async()=>'denied'};
 w.HTMLAnchorElement.prototype.click=function(){}; // no downloads/navigation
 w.addEventListener('error',e=>errors.push({cur,kind:'window',msg:String(e.message).slice(0,300)}));
 w.addEventListener('unhandledrejection',e=>errors.push({cur,kind:'promise',msg:String(e.reason&&e.reason.message||e.reason).slice(0,300)}));
}
stub(w);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(800);
 // load all studios + deps in map order
 const map=w.AnjaminoStudioMap; if(!map){console.log('NO MAP');process.exit(1)}
 for(const [key,meta] of Object.entries(map.studios)){for(const src of[...(meta.deps||[]),meta.file]){cur='load:'+src;await new Promise(res=>{const s=d.createElement('script');s.src=src;s.onload=res;s.onerror=res;d.head.appendChild(s);setTimeout(res,3000);});}}
 console.log('studios loaded',Object.entries(map.studios).map(([k,m])=>k+':'+!!w[m.global]).join(' '));
 const ctxFor=tool=>({tool,lang:'fa',tg:null,botUsername:'AnjaminoToolsBot',toast(){},copyText:async()=>{},openInBot(){},sendToChat(){},handoff:null,isFav:()=>false,toggleFav(){}});
 const results=[];
 for(const tool of catalog.tools){
   cur=tool.id;const entry=map.tools[tool.id];const keys=entry?entry[0].split(','):[];
   const host=d.createElement('section');host.id='audit-host';d.body.appendChild(host);
   let handled=false,err=null,used=null;
   for(const k of keys){const meta=map.studios[k];const st=w[meta.global];if(!st){err='missing '+meta.global;continue}
     try{const r=st.render(tool,host,'fa',ctxFor(tool));if(r!==false){handled=true;used=k;err=null;break}else{host.innerHTML=''}}catch(e){err=String(e&&e.message||e);host.innerHTML=''}}
   await sleep(0);
   const text=(host.textContent||'').replace(/\s+/g,' ').trim();
   const btns=[...host.querySelectorAll('button')];
   const ids=[...host.querySelectorAll('[id]')].map(e=>e.id);
   const dupIds=[...new Set(ids.filter((x,i)=>ids.indexOf(x)!==i))];
   const noName=btns.filter(b=>!(b.textContent||'').trim()&&!b.getAttribute('aria-label')&&!b.title).length;
   const badText=/undefined|NaN|\[object Object\]|nullnull/.test(text);
   results.push({id:tool.id,cat:tool.category,keys,used,handled,err,textLen:text.length,btns:btns.length,disabled:btns.filter(b=>b.disabled).length,inputs:host.querySelectorAll('input,textarea,select').length,dupIds,noName,badText,sample:text.slice(0,90)});
   host.remove();
 }
 // interaction pass: re-render each, click up to 6 safe enabled buttons, record new errors / hash change
 const clickErr=[];const DANGER=/دانلود|حذف|پاک|خروجی|ذخیره|کپی|ارسال|ربات|download|delete|clear|export|save|copy|remove|erase/i;
 let clicks=0,clickTools=0;
 for(const tool of catalog.tools){
   const entry=map.tools[tool.id];if(!entry)continue;const k=entry[0].split(',')[0];const st=w[map.studios[k].global];if(!st)continue;
   const host=d.createElement('section');d.body.appendChild(host);cur='click:'+tool.id;
   try{if(st.render(tool,host,'fa',ctxFor(tool))===false){host.remove();continue}}catch{host.remove();continue}
   await sleep(0);
   const before=errors.length;let n=0;
   for(const b of[...host.querySelectorAll('button')]){if(n>=6)break;if(b.disabled)continue;const label=(b.textContent||'').trim();if(DANGER.test(label))continue;
     cur='click:'+tool.id+':'+label.slice(0,30);try{b.click();clicks++;n++}catch(e){clickErr.push({id:tool.id,label,msg:String(e.message||e).slice(0,200)})}
     await sleep(0);if(!host.isConnected)break;}
   if(n)clickTools++;
   if(errors.length>before)for(const e of errors.slice(before))clickErr.push({id:tool.id,label:e.cur,msg:e.msg});
   host.remove();
 }
 const sum={total:results.length,handled:results.filter(r=>r.handled).length,unhandled:results.filter(r=>!r.handled).map(r=>r.id),crashes:results.filter(r=>r.err),empty:results.filter(r=>r.handled&&r.textLen<20),noButtons:results.filter(r=>r.handled&&r.btns===0).map(r=>r.id),dupIds:results.filter(r=>r.dupIds.length),noName:results.filter(r=>r.noName),badText:results.filter(r=>r.badText),clicks,clickTools,clickErr,errors:errors.slice(0,80)};
 fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({sum,results},null,1));
 console.log(JSON.stringify({...sum,crashes:sum.crashes.slice(0,30),empty:sum.empty.slice(0,30),dupIds:sum.dupIds.slice(0,20),noName:sum.noName.slice(0,20),badText:sum.badText.slice(0,20),clickErr:clickErr.slice(0,40)},null,1));
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});

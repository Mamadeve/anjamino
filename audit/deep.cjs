/* Anjamino Mini App automated audit (jsdom). Usage: npm i jsdom (anywhere NODE_PATH resolves), then node audit/render-all.cjs / audit/deep.cjs. Stubs canvas/audio/media; no uploads/downloads. */
const fs=require('fs'),path=require('path');
const {JSDOM,requestInterceptor,VirtualConsole}=require('jsdom');
const ROOT=path.join(__dirname,'..','miniapp');
const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8'));
const errors=[];let cur='boot';
const vc=new VirtualConsole();vc.on('jsdomError',e=>{const m=String(e.detail&&e.detail.message||e.message||e);if(!/Could not load|not implemented: navigation|Could not parse CSS|Window's open/i.test(m))errors.push({cur,msg:m.slice(0,250)});});
function stub(w){
 w.matchMedia=q=>({matches:false,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
 w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};w.IntersectionObserver=class{constructor(cb){this.cb=cb}observe(el){try{this.cb([{isIntersecting:true,target:el}])}catch{}}unobserve(){}disconnect(){}};
 w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.open=()=>null;w.print=()=>{};w.requestIdleCallback=cb=>setTimeout(()=>cb({timeRemaining:()=>50}),0);w.cancelIdleCallback=clearTimeout;
 w.URL.createObjectURL=()=>'blob:audit';w.URL.revokeObjectURL=()=>{};
 w.fetch=async u=>{const p=path.join(ROOT,String(u).replace(/^\.?\//,''));if(fs.existsSync(p))return{ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(p,'utf8')),text:async()=>fs.readFileSync(p,'utf8'),arrayBuffer:async()=>fs.readFileSync(p)};return{ok:false,status:404,json:async()=>({}),text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(0)};};
 const ctxStub=new Proxy({canvas:null,measureText:t=>({width:String(t).length*7}),getImageData:(x,y,ww,hh)=>({data:new Uint8ClampedArray(Math.max(4,ww*hh*4)),width:ww,height:hh}),createImageData:(ww,hh)=>({data:new Uint8ClampedArray(Math.max(4,ww*hh*4)),width:ww,height:hh}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})},{get(t,k){if(k in t)return t[k];return typeof k==='string'?(()=>{}):undefined},set(t,k,v){t[k]=v;return true}});
 w.HTMLCanvasElement.prototype.getContext=function(){return ctxStub};
 w.HTMLCanvasElement.prototype.toBlob=function(cb){cb(new w.Blob(['x'],{type:'image/png'}))};
 w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,iVBORw0KGgo=';
 w.HTMLCanvasElement.prototype.captureStream=()=>({getTracks:()=>[]});
 w.HTMLMediaElement.prototype.play=async()=>{};w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.load=()=>{};
 const buf=()=>({duration:1,sampleRate:44100,numberOfChannels:1,length:44100,getChannelData:()=>new Float32Array(44100),copyToChannel(){},copyFromChannel(){}});
 w.AudioContext=w.webkitAudioContext=class{constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={};this.state='running'}createOscillator(){return{frequency:{value:440,setValueAtTime(){}},connect(){},start(){},stop(){}}}createGain(){return{gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}createBufferSource(){return{buffer:null,connect(){},start(){},stop(){}}}createBuffer=buf;createBuffer(){return{duration:1,sampleRate:44100,numberOfChannels:1,length:44100,getChannelData:()=>new Float32Array(44100),copyToChannel(){},copyFromChannel(){}}}createBufferSource(){return{buffer:null,connect(){},start(){},stop(){}}}createAnalyser(){return{fftSize:2048,frequencyBinCount:1024,getByteFrequencyData(a){a.fill(0)},getByteTimeDomainData(a){a.fill(128)},connect(){}}}decodeAudioData=async()=>buf();close=async()=>{};resume=async()=>{}};
 w.OfflineAudioContext=class{constructor(){this.destination={}}createBufferSource(){return{buffer:null,connect(){},start(){}}}createGain(){return{gain:{value:1},connect(){}}}startRendering=async()=>buf()};
 w.MediaRecorder=class{constructor(){this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable&&this.ondataavailable({data:new w.Blob(['x'])});this.onstop&&this.onstop()}};
 w.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[]}),enumerateDevices:async()=>[],getDisplayMedia:async()=>({getTracks:()=>[]})};
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{},readText:async()=>'audit'},configurable:true});
 w.Notification={permission:'denied',requestPermission:async()=>'denied'};
 w.HTMLAnchorElement.prototype.click=function(){};
 w.addEventListener('error',e=>errors.push({cur,msg:String(e.message).slice(0,250)}));
 w.addEventListener('unhandledrejection',e=>errors.push({cur,msg:String(e.reason&&e.reason.message||e.reason).slice(0,250)}));
}
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'');
const dom=new JSDOM(html,{url:'http://localhost/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse:stub,
 resources:{interceptors:[requestInterceptor(async req=>{try{const u=new URL(req.url);if(u.hostname!=='localhost')return new Response('',{headers:{'Content-Type':'text/javascript'}});const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory())return new Response('',{status:404});const ext=path.extname(p);return new Response(fs.readFileSync(p),{headers:{'Content-Type':ext==='.js'?'text/javascript':ext==='.css'?'text/css':'application/octet-stream'}});}catch(e){return new Response('',{status:500})}})]}});
const w=dom.window,d=w.document,sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(800);const map=w.AnjaminoStudioMap;
 for(const meta of Object.values(map.studios))for(const src of[...(meta.deps||[]),meta.file])await new Promise(res=>{const s=d.createElement('script');s.src=src;s.onload=res;s.onerror=res;d.head.appendChild(s);setTimeout(res,3000);});
 const ctxFor=tool=>({tool,lang:'fa',tg:null,botUsername:'AnjaminoToolsBot',toast(){},copyText:async()=>{},openInBot(){},sendToChat(){},handoff:null,isFav:()=>false,toggleFav(){}});
 const render=(tool,lang)=>{const host=d.createElement('section');d.body.appendChild(host);const k=map.tools[tool.id][0].split(',')[0];const st=w[map.studios[k].global];let r;try{r=st.render(tool,host,lang,ctxFor(tool))}catch(e){r='ERR '+e.message}return{host,r,k}};
 // EN pass
 const enBad=[];
 for(const tool of catalog.tools){cur='en:'+tool.id;const{host,r}=render(tool,'en');await sleep(0);const t=(host.textContent||'').trim();
   if(r===false||String(r).startsWith('ERR')||t.length<10||/✕/.test(t.slice(0,5)))enBad.push({id:tool.id,r:String(r),len:t.length,sample:t.slice(0,80)});host.remove();}
 // dead-button effect pass (fresh render per button, max 8 enabled non-danger)
 const DANGER=/دانلود|حذف|پاک‌کردن|پاک کردن|خروجی|ارسال|ربات|download|delete|erase|چاپ|print/i;
 const dead=[];let tested=0;
 for(const tool of catalog.tools){
   const{host:probe}=render(tool,'fa');await sleep(0);
   const labels=[...probe.querySelectorAll('button')].filter(b=>!b.disabled).map(b=>(b.textContent||'').trim()).slice(0,8);probe.remove();
   for(let i=0;i<labels.length;i++){if(DANGER.test(labels[i]))continue;
     const{host}=render(tool,'fa');await sleep(0);
     const btns=[...host.querySelectorAll('button')].filter(b=>!b.disabled);const b=btns[i];if(!b){host.remove();continue}
     const before=host.innerHTML,werr=errors.length;cur='dead:'+tool.id+':'+labels[i].slice(0,25);tested++;
     try{b.click()}catch(e){dead.push({id:tool.id,label:labels[i],err:String(e.message||e).slice(0,150)});host.remove();continue}
     await sleep(30);
     const changed=!host.isConnected||host.innerHTML!==before||errors.length>werr;
     if(!changed)dead.push({id:tool.id,label:labels[i]});
     host.remove();}
 }
 // route pass through real app shell
 const routeBad=[];
 for(const tool of catalog.tools){cur='route:'+tool.id;w.location.hash='#/tool/'+tool.id;await sleep(25);
   const view=d.getElementById('view');const body=d.getElementById('toolBody');
   const t=body?(body.textContent||'').trim():'';
   if(!body||body.getAttribute('aria-busy')==='true'||t.length<3)routeBad.push({id:tool.id,len:t.length,busy:body&&body.getAttribute('aria-busy'),sample:t.slice(0,60)});}
 const out={enBad,deadCount:dead.length,tested,dead,routeBad,errors:errors.slice(0,60)};
 fs.writeFileSync(path.join(__dirname,'results2.json'),JSON.stringify(out,null,1));
 console.log(JSON.stringify({...out,dead:out.dead.slice(0,60)},null,1));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});

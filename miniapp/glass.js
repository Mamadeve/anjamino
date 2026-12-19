/* Anjamino real Liquid Glass — true refraction (Glisse technique).
   Generates a lens displacement map per element size (neutral centre,
   bending only in the rim band, like a convex glass edge), then applies
   it as backdrop-filter:url(#filter) with three channel-offset
   displacement passes for chromatic aberration at the rim.
   Chrome/Chromium (incl. Telegram Android WebView) only; everywhere
   else the CSS blur/saturate fallback in styles.css stays untouched.
   Perf: shell/menus always, cards capped + IntersectionObserver,
   maps at half resolution, size-bucketed filter cache, rAF-throttled
   specular pointer tracking. */
(function(){
"use strict";
var root=document.documentElement;
function supported(){
  try{
    if(!window.CSS||!CSS.supports)return false;
    if(!CSS.supports("backdrop-filter","url(#glass)"))return false;
    /* Safari claims url() support but renders nothing/black: exclude */
    var ua=navigator.userAgent;
    if(/Safari/.test(ua)&&!/Chrom(e|ium)|Edg|OPR/.test(ua))return false;
    return true;
  }catch(e){return false;}
}
var REAL=supported();
root.dataset.glassReal=REAL?"1":"0";
if(!REAL)return;

var SVGNS="http://www.w3.org/2000/svg";
var svg=document.createElementNS(SVGNS,"svg");
svg.setAttribute("aria-hidden","true");
svg.setAttribute("style","position:absolute;width:0;height:0;overflow:hidden");
var defs=document.createElementNS(SVGNS,"defs");svg.appendChild(defs);
document.body.appendChild(svg);

var SCALE=42;            /* feDisplacementMap scale (px at full channel) */
var cache=new Map();     /* bucket -> filter id */
var seq=0;

function lensMap(w,h,r){
  /* half-resolution displacement map; R = x shift, G = y shift,
     128 = neutral. Shift grows only inside the rim band and points
     outward, so the background compresses/bends at the glass edge
     while the centre stays optically clear. */
  var s=0.5,mw=Math.max(2,Math.round(w*s)),mh=Math.max(2,Math.round(h*s));
  var c=document.createElement("canvas");c.width=mw;c.height=mh;
  var ctx=c.getContext("2d"),img=ctx.createImageData(mw,mh),d=img.data;
  var cx=w/2,cy=h/2,hx=w/2,hy=h/2,rr=Math.min(r,hx,hy);
  var band=Math.max(10,Math.min(30,Math.min(w,h)*0.22));
  var maxD=Math.min(20,band*0.72);
  for(var j=0;j<mh;j++)for(var i=0;i<mw;i++){
    var x=(i+0.5)/s,y=(j+0.5)/s;
    var qx=Math.abs(x-cx)-(hx-rr),qy=Math.abs(y-cy)-(hy-rr);
    var ax=Math.max(qx,0),ay=Math.max(qy,0);
    var sdf=Math.hypot(ax,ay)+Math.min(Math.max(qx,qy),0)-rr; /* <0 inside */
    var depth=-sdf;
    var t=depth>=band?0:1-Math.max(depth,0)/band;   /* 1 at rim -> 0 centre */
    t=t*t*(3-2*t);                                   /* smoothstep */
    /* outward normal approx: gradient direction from centre,
       weighted so long edges bend mostly perpendicular to themselves */
    var nx=(x-cx)/hx,ny=(y-cy)/hy;
    var nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    var mag=t*maxD;
    var o=(j*mw+i)*4;
    d[o]  =Math.max(0,Math.min(255,Math.round(128+(nx*mag/SCALE)*255)));
    d[o+1]=Math.max(0,Math.min(255,Math.round(128+(ny*mag/SCALE)*255)));
    d[o+2]=128;d[o+3]=255;
  }
  ctx.putImageData(img,0,0);
  return c.toDataURL("image/png");
}

function makeFilter(w,h,r){
  var key=Math.round(w/16)+"x"+Math.round(h/16)+"r"+Math.round(r/4);
  if(cache.has(key))return cache.get(key);
  if(cache.size>48){ /* bound memory: drop oldest filters */
    var first=cache.keys().next().value;
    var old=document.getElementById(cache.get(first));
    if(old)old.remove();cache.delete(first);
  }
  var id="lg-glass-"+(++seq);
  var f=document.createElementNS(SVGNS,"filter");
  f.setAttribute("id",id);
  f.setAttribute("x","0%");f.setAttribute("y","0%");
  f.setAttribute("width","100%");f.setAttribute("height","100%");
  f.setAttribute("color-interpolation-filters","sRGB");
  function el(name,attrs){var e=document.createElementNS(SVGNS,name);
    for(var k in attrs)e.setAttribute(k,attrs[k]);f.appendChild(e);return e;}
  el("feImage",{href:lensMap(w,h,r),x:0,y:0,width:w,height:h,
    preserveAspectRatio:"none",result:"map"});
  /* chromatic rim: R bends most, B least (real glass dispersion) */
  var chans=[["R",1.09,"1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
             ["G",1.0, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
             ["B",0.91,"0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]];
  chans.forEach(function(ch){
    el("feDisplacementMap",{in:"SourceGraphic",in2:"map",
      scale:(SCALE*ch[1]).toFixed(1),xChannelSelector:"R",
      yChannelSelector:"G",result:"d"+ch[0]});
    el("feColorMatrix",{in:"d"+ch[0],type:"matrix",values:ch[2],
      result:"c"+ch[0]});
  });
  el("feComposite",{in:"cR",in2:"cG",operator:"arithmetic",
    k1:0,k2:1,k3:1,k4:0,result:"rg"});
  el("feComposite",{in:"rg",in2:"cB",operator:"arithmetic",
    k1:0,k2:1,k3:1,k4:0});
  defs.appendChild(f);
  cache.set(key,id);
  return id;
}

var SHELL="#sidebar,#topbar,#foot,.pal-box,.toast,.exportbar,.locked-card";
var CARDS=".card,.catcard,.panel,.setrow,.cathero,.udrop,.drop,.themecard";
var applied=new WeakSet(),cardCount=0,MAX_CARDS=18;

function radiusOf(el){
  var r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||22;
  return Math.min(r,40);
}
function apply(el,isCard){
  if(!el||applied.has(el))return;
  if(root.dataset.themeStyle!=="liquid")return;
  var b=el.getBoundingClientRect();
  if(b.width<24||b.height<24)return;
  if(isCard&&cardCount>=MAX_CARDS)return;
  var id=makeFilter(Math.round(b.width),Math.round(b.height),radiusOf(el));
  el.classList.add("glass-real");
  el.style.backdropFilter="url(#"+id+") blur(2.5px) saturate(185%) brightness(1.06)";
  el.style.webkitBackdropFilter="";
  applied.add(el);if(isCard)cardCount++;
}
function scan(){
  if(root.dataset.themeStyle!=="liquid")return;
  document.querySelectorAll(SHELL).forEach(function(e){apply(e,false);});
  document.querySelectorAll(CARDS).forEach(function(e){
    if(!applied.has(e))io.observe(e);
  });
}
var io=new IntersectionObserver(function(es){
  es.forEach(function(en){
    if(en.isIntersecting){apply(en.target,true);io.unobserve(en.target);}
  });
},{rootMargin:"80px"});

/* re-apply after route renders / theme switch (debounced) */
var pending=null;
function schedule(){clearTimeout(pending);pending=setTimeout(scan,120);}
new MutationObserver(schedule).observe(document.getElementById("view")||document.body,
  {childList:true,subtree:false});
new MutationObserver(function(){
  if(root.dataset.themeStyle!=="liquid"){
    document.querySelectorAll(".glass-real").forEach(function(e){
      e.style.backdropFilter="";e.classList.remove("glass-real");});
    applied=new WeakSet();cardCount=0;
  }else schedule();
}).observe(root,{attributes:true,attributeFilter:["data-theme-style"]});
var rsz=null;
window.addEventListener("resize",function(){
  clearTimeout(rsz);rsz=setTimeout(function(){
    document.querySelectorAll(".glass-real").forEach(function(e){
      e.style.backdropFilter="";e.classList.remove("glass-real");});
    applied=new WeakSet();cardCount=0;scan();
  },260);
},{passive:true});

/* moving specular highlight following the pointer (rAF-throttled) */
var raf=0,lastEv=null;
document.addEventListener("pointermove",function(ev){
  lastEv=ev;if(raf)return;
  raf=requestAnimationFrame(function(){
    raf=0;if(!lastEv)return;
    var t=lastEv.target.closest&&lastEv.target.closest(".glass-real");
    if(!t)return;
    var b=t.getBoundingClientRect();
    t.style.setProperty("--mx",((lastEv.clientX-b.left)/b.width*100).toFixed(1)+"%");
    t.style.setProperty("--my",((lastEv.clientY-b.top)/b.height*100).toFixed(1)+"%");
  });
},{passive:true});

if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",scan);else scan();
})();

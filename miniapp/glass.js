/* Anjamino Liquid Glass v4 — authentic iOS 26 material, vanilla port of
   the @vepando/liquid-glass-react / kube.io physical model:
   - Bezel is a convex squircle height profile
       h(t) = (1 - (1-t)^4)^(1/4) * thickness,  t = depth / bezel
   - Surface normal from slope dh/dd; a straight-down view ray is
     refracted through it with Snell's law at n = 1.5 (glass) and
     travels h(t) to the content plane; the sideways offset is the
     displacement magnitude (256 samples across the bezel, normalised
     by the maximum, scale = 2 * max).
   - Per pixel the rounded-rect SDF gives inside depth + outward
     normal; the map vector is -normal * magnitude, so the rim
     samples content from further inside (magnification at the edge)
     and the plateau is exactly neutral (128).
   - Specular rim map: ~1.2px Gaussian edge line + fainter inner line
     + exponential inner glow over 0.6*bezel, scaled by
     |normal . light|^1.6 (full facing, ~70% opposite, 0.3 ambient),
     composited plus-lighter via .glass-real::after.
   - Tint mask: smoothstep over the bezel, 25% at the edge -> 100% on
     the plateau (.glass-real::before), so the rim stays clearer and
     brighter than the centre — the core Apple look.
   - Dispersion: displacement runs 3x at scale*(1+d), scale,
     scale*(1-d), channel-isolated and summed.
   Only Blink renders SVG url() in backdrop-filter; WebKit/Gecko get
   the frosted fallback (blur + tint mask + specular rim), exactly
   like the reference library. Layout stays the original Jellykit UI;
   this file only supplies the glass material. */
(function(){
"use strict";
var root=document.documentElement;
function blink(){
  try{
    if(!window.CSS||!CSS.supports)return false;
    if(!CSS.supports("backdrop-filter","url(#glass)"))return false;
    var ua=navigator.userAgent;
    return /Chrom(e|ium)|Edg|OPR|SamsungBrowser/.test(ua);
  }catch(e){return false;}
}
var REAL=blink();
root.dataset.glassReal=REAL?"1":"0";

var IOR=1.5, DISPERSION=0.07;
var LIGHT=(function(){ /* direction to the light: top, slightly start side */
  var rtl=root.dir==="rtl";
  var x=rtl?0.42:-0.42,y=-0.91,l=Math.hypot(x,y);
  return {x:x/l,y:y/l};
})();

/* ---- physical displacement profile (256 samples, cached) ---- */
var profileCache={};
function profile(bezel,thickness){
  var key=bezel+"|"+thickness;
  if(profileCache[key])return profileCache[key];
  var N=256,mag=new Float32Array(N+1),max=0;
  for(var i=0;i<=N;i++){
    var t=i/N;                       /* 0 edge -> 1 plateau */
    var u=1-t;
    var h=Math.pow(Math.max(0,1-Math.pow(u,4)),0.25)*thickness;
    /* dh/dd: analytic derivative of the squircle profile */
    var inner=Math.max(1e-9,1-Math.pow(u,4));
    var slope=thickness*Math.pow(u,3)*Math.pow(inner,-0.75)/bezel;
    var theta=Math.atan(slope);      /* normal tilt from vertical */
    var thetaT=Math.asin(Math.min(1,Math.sin(theta)/IOR)); /* Snell */
    var off=Math.tan(theta-thetaT)*h;
    mag[i]=off; if(off>max)max=off;
  }
  var p={mag:mag,max:max,scale:2*max,bezel:bezel};
  profileCache[key]=p; return p;
}
function magAt(p,depth){
  if(depth>=p.bezel)return 0;
  var t=Math.max(0,depth)/p.bezel*256,i=Math.floor(t),f=t-i;
  if(i>=256)return 0;
  return p.mag[i]*(1-f)+p.mag[i+1]*f;
}

/* ---- rounded-rect SDF: depth + outward normal ---- */
function sdf(x,y,w,h,r){
  var cx=w/2,cy=h/2;
  var dx=Math.abs(x-cx)-(cx-r), dy=Math.abs(y-cy)-(cy-r);
  var ax=Math.max(dx,0), ay=Math.max(dy,0);
  var d=Math.hypot(ax,ay)+Math.min(Math.max(dx,dy),0)-r;
  var sx=x<cx?-1:1, sy=y<cy?-1:1, nx,ny;
  if(dx>0&&dy>0){var l=Math.hypot(dx,dy)||1;nx=sx*dx/l;ny=sy*dy/l;}
  else if(dx>dy){nx=sx;ny=0;} else {nx=0;ny=sy;}
  return {depth:-d,nx:nx,ny:ny};
}

function bezelOf(w,h,r){
  return Math.round(Math.max(9,Math.min(26,r*0.9,Math.min(w,h)*0.3)));
}

/* ---- maps (displacement + specular + tint in one pass) ---- */
function buildMaps(w,h,r){
  var bezel=bezelOf(w,h,r);
  var thickness=Math.round(bezel*0.95);
  var p=profile(bezel,thickness);
  /* displacement at half res (smooth field), specular/tint at full
     res capped, so the 1.2px edge line stays crisp */
  var ds=0.5, dw=Math.max(2,Math.round(w*ds)), dh=Math.max(2,Math.round(h*ds));
  var dc=document.createElement("canvas");dc.width=dw;dc.height=dh;
  var dctx=dc.getContext("2d"),dimg=dctx.createImageData(dw,dh),dd=dimg.data;
  for(var j=0;j<dh;j++)for(var i=0;i<dw;i++){
    var s=sdf((i+0.5)/ds,(j+0.5)/ds,w,h,r);
    var m=p.max?magAt(p,s.depth)/p.max:0;   /* 0..1 of max offset */
    var o=(j*dw+i)*4;
    dd[o]  =Math.max(0,Math.min(255,Math.round(128-127*s.nx*m)));
    dd[o+1]=Math.max(0,Math.min(255,Math.round(128-127*s.ny*m)));
    dd[o+2]=128;dd[o+3]=255;
  }
  dctx.putImageData(dimg,0,0);

  var ss=Math.min(1,640/Math.max(w,h)), sw=Math.max(2,Math.round(w*ss)),
      sh=Math.max(2,Math.round(h*ss));
  var sc=document.createElement("canvas");sc.width=sw;sc.height=sh;
  var sctx=sc.getContext("2d"),simg=sctx.createImageData(sw,sh),sd=simg.data;
  var tc=document.createElement("canvas");tc.width=sw;tc.height=sh;
  var tctx=tc.getContext("2d"),timg=tctx.createImageData(sw,sh),td=timg.data;
  for(var y=0;y<sh;y++)for(var x=0;x<sw;x++){
    var q=sdf((x+0.5)/ss,(y+0.5)/ss,w,h,r);
    var depth=Math.max(0,q.depth), oo=(y*sw+x)*4;
    /* specular: edge line + inner line + inner glow, light-scaled */
    var dot=q.nx*LIGHT.x+q.ny*LIGHT.y;
    var face=0.3+0.7*Math.pow(Math.max(dot,0),1.6)
                +0.4*Math.pow(Math.max(-dot,0),1.6);
    var spec=(Math.exp(-Math.pow(depth/1.2,2))
             +0.45*Math.exp(-Math.pow((depth-2.6)/1.7,2))
             +0.32*Math.exp(-depth/(0.6*bezel)))*Math.min(1,face);
    sd[oo]=sd[oo+1]=sd[oo+2]=255;
    sd[oo+3]=Math.round(255*Math.min(1,spec));
    /* tint mask: 25% at edge -> 100% plateau (smoothstep) */
    var tt=Math.min(1,depth/bezel); tt=tt*tt*(3-2*tt);
    td[oo]=td[oo+1]=td[oo+2]=255;
    td[oo+3]=Math.round(255*(0.25+0.75*tt));
  }
  sctx.putImageData(simg,0,0); tctx.putImageData(timg,0,0);
  return {disp:dc.toDataURL("image/png"),spec:sc.toDataURL("image/png"),
          tint:tc.toDataURL("image/png"),scale:p.scale,bezel:bezel};
}

/* ---- SVG filter (userSpaceOnUse, map placed 1:1 on border box) ---- */
var SVGNS="http://www.w3.org/2000/svg", defs=null;
if(REAL){
  var svg=document.createElementNS(SVGNS,"svg");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("style","position:absolute;width:0;height:0;overflow:hidden");
  defs=document.createElementNS(SVGNS,"defs");svg.appendChild(defs);
  document.body.appendChild(svg);
}
var cache=new Map(), seq=0;   /* size bucket -> {id,spec,tint,scale} */
function glassFor(w,h,r){
  var key=Math.round(w/8)+"x"+Math.round(h/8)+"r"+Math.round(r/2);
  if(cache.has(key))return cache.get(key);
  if(cache.size>40){
    var first=cache.keys().next().value, old=cache.get(first);
    if(old&&old.id){var el=document.getElementById(old.id);if(el)el.remove();}
    cache.delete(first);
  }
  var maps=buildMaps(w,h,r), entry={spec:maps.spec,tint:maps.tint,id:null};
  if(REAL&&maps.scale>0.5){
    var id="lg4-"+(++seq);
    var f=document.createElementNS(SVGNS,"filter");
    f.setAttribute("id",id);
    f.setAttribute("filterUnits","userSpaceOnUse");
    f.setAttribute("primitiveUnits","userSpaceOnUse");
    f.setAttribute("x","0");f.setAttribute("y","0");
    f.setAttribute("width",w);f.setAttribute("height",h);
    f.setAttribute("color-interpolation-filters","sRGB");
    function el(name,attrs){var e=document.createElementNS(SVGNS,name);
      for(var k in attrs)e.setAttribute(k,attrs[k]);f.appendChild(e);return e;}
    el("feImage",{href:maps.disp,x:0,y:0,width:w,height:h,
      preserveAspectRatio:"none",result:"map"});
    var chans=[["R",1+DISPERSION,"1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
               ["G",1,           "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
               ["B",1-DISPERSION,"0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]];
    chans.forEach(function(ch){
      el("feDisplacementMap",{in:"SourceGraphic",in2:"map",
        scale:(maps.scale*ch[1]).toFixed(2),xChannelSelector:"R",
        yChannelSelector:"G",result:"d"+ch[0]});
      el("feColorMatrix",{in:"d"+ch[0],type:"matrix",values:ch[2],
        result:"c"+ch[0]});
    });
    el("feComposite",{in:"cR",in2:"cG",operator:"arithmetic",
      k1:0,k2:1,k3:1,k4:0,result:"rg"});
    el("feComposite",{in:"rg",in2:"cB",operator:"arithmetic",
      k1:0,k2:1,k3:1,k4:0});
    defs.appendChild(f);
    entry.id=id;
  }
  cache.set(key,entry);
  return entry;
}

/* ---- application ---- */
var SHELL="#sidebar,#topbar,#foot,.pal-box,.toast,.exportbar,.locked-card,.tabs,.jk-seg";
var CARDS=".card,.catcard,.panel,.setrow,.cathero,.udrop,.drop,.themecard";
var applied=new WeakMap(), cardCount=0, MAX_CARDS=18;

function radiusOf(el){
  var r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||18;
  return Math.min(r,44);
}
function apply(el,isCard){
  if(!el||root.dataset.themeStyle!=="liquid")return;
  var b=el.getBoundingClientRect();
  if(b.width<24||b.height<24)return;
  var prev=applied.get(el);
  if(prev&&Math.abs(prev.w-b.width)<8&&Math.abs(prev.h-b.height)<8)return;
  if(isCard&&!prev&&cardCount>=MAX_CARDS)return;
  var g=glassFor(Math.round(b.width),Math.round(b.height),radiusOf(el));
  el.classList.add("glass-real");
  el.style.setProperty("--glass-spec-img",'url("'+g.spec+'")');
  el.style.setProperty("--glass-tint-img",'url("'+g.tint+'")');
  if(REAL&&g.id){
    var frost=el.matches(SHELL)?"blur(5px)":"blur(1.6px)";
    el.style.backdropFilter=frost+" url(#"+g.id+") saturate(165%) brightness(1.04)";
    el.style.webkitBackdropFilter="";
  }
  if(isCard&&!prev)cardCount++;
  applied.set(el,{w:b.width,h:b.height});
  if(window.ResizeObserver&&!el.__lgRO){
    el.__lgRO=new ResizeObserver(function(){apply(el,isCard);});
    el.__lgRO.observe(el);
  }
}
function clearAll(){
  document.querySelectorAll(".glass-real").forEach(function(e){
    e.style.backdropFilter="";e.classList.remove("glass-real");
    e.style.removeProperty("--glass-spec-img");
    e.style.removeProperty("--glass-tint-img");
    if(e.__lgRO){e.__lgRO.disconnect();delete e.__lgRO;}
  });
  applied=new WeakMap();cardCount=0;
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

var pending=null;
function schedule(){clearTimeout(pending);pending=setTimeout(scan,120);}
new MutationObserver(schedule).observe(
  document.getElementById("view")||document.body,
  {childList:true,subtree:false});
new MutationObserver(function(){
  if(root.dataset.themeStyle!=="liquid")clearAll();else schedule();
}).observe(root,{attributes:true,attributeFilter:["data-theme-style"]});

/* touch-reactive specular: highlight follows the pointer (rAF) */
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

/* expose the physics for tests */
window.__liquidGlass={profile:profile,magAt:magAt,sdf:sdf,IOR:IOR,real:REAL};

if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",scan);else scan();
})();

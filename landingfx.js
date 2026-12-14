/* Elite Space landing: features as a 3D scroll story.
   The section pins while it scrolls. The feature cards start as a pile, lift into a 3D row that
   turns to one feature per scroll step, and end laid out together on one tilted grid.
   Without sticky or 3D support, or with reduced motion, the section stays a plain grid. */
(function(){'use strict';
var L=document.getElementById('landing'),S=document.getElementById('fitur');
if(!L||!S||!S.classList.contains('xft'))return;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var OK=!!(window.CSS&&CSS.supports&&CSS.supports('position','sticky')&&CSS.supports('transform-style','preserve-3d')&&CSS.supports('overflow','clip')&&CSS.supports('scale','1'));
if(RM||!OK)return;

var stage=S.querySelector('.xfs'),W=S.querySelector('.xfw'),P=[].slice.call(W.querySelectorAll('.xt')),n=P.length;
if(!stage||n<2)return;
L.classList.add('xfok');S.classList.add('on');
var DM=[],H3=[],PP=[];P.forEach(function(e){e.classList.remove('rv');var d=document.createElement('i');d.className='xfdm';d.setAttribute('aria-hidden','true');e.appendChild(d);DM.push(d);H3.push(e.querySelector('h3'));PP.push(e.querySelector('p'))});
var lastD=[];var glow=document.createElement('i');glow.className='xfglow';glow.setAttribute('aria-hidden','true');stage.insertBefore(glow,stage.firstChild);
var lis=[].slice.call(S.querySelectorAll('.xfnav li')),dots=[].slice.call(S.querySelectorAll('.xfdots i'));
var num=S.querySelector('.xfn'),col=S.querySelector('.xfl'),hd=S.querySelector('.xfhd'),nav=S.querySelector('.xfnav'),end=S.querySelector('.xfend');

var clamp=function(v,a,b){return v<a?a:v>b?b:v},lerp=function(a,b,t){return a+(b-a)*t};
var sm=function(a,b,v){var t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
var D=Math.PI/180;

var vw,vh,mob,pw,ph,top0,span,fy0,fy1;
function measure(){
  vw=stage.clientWidth;vh=stage.clientHeight;mob=vw<900;pw=P[0].offsetWidth;ph=P[0].offsetHeight;
  top0=S.getBoundingClientRect().top+scrollY;span=Math.max(1,S.offsetHeight-vh);
  if(mob){var a=hd.getBoundingClientRect(),b=nav.getBoundingClientRect(),s0=stage.getBoundingClientRect();
    fy0=a.bottom-s0.top+12;fy1=b.top-s0.top-12;if(!(fy1-fy0>160)){fy0=vh*.2;fy1=vh*.86}}
}

/* each pose: x,y (panel centre on stage), z, rx, ry, rz, h (lift along the panel's own normal), s, dim */
function pile(i){
  var cx=mob?vw/2:vw*.66,cy=mob?(fy0+fy1)/2+10:vh*.56,s=mob?Math.min(1,(fy1-fy0)/ph*.9):1;
  return [cx+(i-(n-1)/2)*4,cy+30,-80,58,0,-28+i*3.2,(n-1-i)*15,s*.92,i?.35:0,1];
}
function flow(i,f){
  var d=i-f,ad=Math.abs(d),sg=d<0?-1:1,a=Math.min(ad,1),b=Math.max(ad-1,0);
  var cx=mob?vw/2:vw*.66,cy=mob?(fy0+fy1)/2:vh*.53;
  var o1=mob?vw*.62:Math.min(vw*.19,290),o2=mob?vw*.1:Math.min(vw*.04,60);
  var s=mob?Math.min(1,(fy1-fy0)/ph):1;
  return [cx+sg*(a*o1+b*o2),cy+a*(mob?6:14),(1-a)*40-a*(mob?230:300)-b*150,a*4,-sg*a*(mob?58:52),0,0,s,Math.min(.7,a*.45+b*.15),1-clamp(ad-2.2,0,1)];
}
function grid(i){
  var cols=mob?2:4,rows=Math.ceil(n/cols),c=i%cols,r=Math.floor(i/cols);
  var top=Math.max(mob?fy0-6:vh*.34,end.offsetTop+end.offsetHeight+(mob?14:30)),bot=mob?fy1+18:vh*.95;
  var aw=mob?vw*.94:Math.min(vw*.86,1240),ah=bot-top,cw=aw/cols,ch=ah/rows,gap=mob?10:22;
  var s=Math.min((cw-gap)/pw,(ch-gap)/ph),cx=vw/2,cy=(top+bot)/2;
  var tilt=mob?9:13,dy=(r-(rows-1)/2)*ch;
  return [cx+(c-(cols-1)/2)*cw,cy+dy*Math.cos(tilt*D),-dy*Math.sin(tilt*D)-20,tilt,(c-(cols-1)/2)*(mob?-4:-3),0,0,s,0,1];
}

var cur=-1,tgt=0,last=[],lastAct=-1,lastG=-1,lastE=-1,raf=0,vis=false;
function prog(){return clamp((scrollY-top0)/span,0,1)}
function frame(){
  raf=0;
  var dd=tgt-cur;cur=Math.abs(dd)<.0004?tgt:cur+dd*.2;
  var p=cur;
  var e1=sm(0,.1,p),e3=sm(.84,.95,p);
  var u=clamp((p-.1)/.72,0,1)*(n-1),k=Math.min(Math.floor(u),n-2),f=k+sm(.35,1,u-k);
  var act=Math.round(f);
  for(var i=0;i<n;i++){
    var A=pile(i),B=flow(i,f),C=grid(i),q=[];
    for(var j=0;j<10;j++)q[j]=lerp(lerp(A[j],B[j],e1),C[j],e3);
    var t='translate3d('+(q[0]-pw/2).toFixed(1)+'px,'+(q[1]-ph/2).toFixed(1)+'px,'+q[2].toFixed(1)+'px) rotateX('+q[3].toFixed(2)+'deg) rotateY('+q[4].toFixed(2)+'deg) rotateZ('+q[5].toFixed(2)+'deg) translateZ('+q[6].toFixed(1)+'px) scale('+q[7].toFixed(4)+')';
    if(last[i]!==t){P[i].style.transform=t;last[i]=t}
    var dv=q[8].toFixed(2);if(lastD[i]!==dv){DM[i].style.opacity=dv;lastD[i]=dv}P[i].style.opacity=q[9]<.999?q[9].toFixed(3):'';
  }
  if(e3!==lastG){lastG=e3;W.classList.toggle('xfg',e3>.55);
    W.style.perspectiveOrigin=(mob?50:lerp(66,50,e3)).toFixed(1)+'% 55%';
    if(glow)glow.style.transform='translate('+((mob?0:lerp(.16,0,e3))*vw).toFixed(1)+'px,0)';
    col.style.opacity=(1-e3).toFixed(3);col.style.transform=e3?'translateY('+(-24*e3).toFixed(1)+'px)':'';
    end.style.opacity=e3.toFixed(3);end.style.transform='translateY('+(24*(1-e3)).toFixed(1)+'px)';
    end.style.pointerEvents=e3>.5?'auto':'none';col.style.visibility=e3>.99?'hidden':'';
  }
  if(act!==lastAct){
    var showAct=e1>.5;
    P.forEach(function(e,i){e.classList.toggle('xfa',i===act&&showAct)});
    lis.forEach(function(e,i){e.classList.toggle('on',i===act&&showAct);e.classList.toggle('xfd',i<act&&showAct)});
    dots.forEach(function(e,i){e.classList.toggle('on',i===act)});
    if(num){var s=(act<9?'0':'')+(act+1);if(num.textContent!==s){num.textContent=s;num.classList.remove('sw');void num.offsetWidth;num.classList.add('sw')}}
    lastAct=act;
  }
  if(cur!==tgt&&vis)raf=requestAnimationFrame(frame);
}
function kick(){tgt=prog();if(!raf)raf=requestAnimationFrame(frame)}
function onResize(){measure();last=[];lastD=[];lastG=-1;lastAct=-1;cur=tgt=prog();kick()}

measure();cur=tgt=prog();
addEventListener('scroll',function(){if(vis)kick()},{passive:true});
addEventListener('resize',onResize);
addEventListener('load',onResize);
setInterval(function(){if(!vis)return;var t=S.getBoundingClientRect().top+scrollY;if(Math.abs(t-top0)>2){onResize()}},1500);
if('IntersectionObserver' in window){new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis){measure();kick()}},{rootMargin:'200px 0px'}).observe(S)}else{vis=true}
frame();
})();

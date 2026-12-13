/* Elite Space landing: 3D scroll story. A dotted globe stays pinned while the page scrolls:
   it turns from Jakarta to each destination region, draws the departure routes, counts the workers,
   and an orbit of the 7 industries circles it. Cards further down tilt in from 3D as they enter.
   Without JS, without sticky support, or with reduced motion, the section is plain stacked content. */
(function(){'use strict';
var L=document.getElementById('landing'),S=document.getElementById('tentang');
if(!L||!S||!S.classList.contains('x3'))return;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var CSSok=!!(window.CSS&&CSS.supports&&CSS.supports('overflow','clip')&&CSS.supports('position','sticky')&&CSS.supports('translate','0 1px 2px'));
var clamp=function(v,a,b){return v<a?a:v>b?b:v},lerp=function(a,b,t){return a+(b-a)*t};
var sm=function(a,b,v){var t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
var eo=function(t){return 1-Math.pow(1-t,3)};

/* ---------- cards below: tilt in from 3D ---------- */
function tiltCards(){
  var els=[].slice.call(L.querySelectorAll('#fitur .xb>.xt,#cara .xsteps>.xp,#cara .xq>details'));if(!els.length)return;
  els.forEach(function(e){e.parentNode.classList.add('x3d')});
  var last=[],queued=false;
  function run(){queued=false;var vh=innerHeight,vw=innerWidth;
    for(var i=0;i<els.length;i++){var el=els[i],r=el.getBoundingClientRect();
      var v=clamp((vh*.98-r.top)/(vh*.5),0,1),q=Math.round(eo(v)*1000)/1000;if(last[i]===q)continue;last[i]=q;
      var s=((r.left+r.width/2)<vw/2?-1:1)*(vw>899?.35:.12),k=1-q;
      el.style.rotate=k?('1 '+s+' 0 '+(k*40).toFixed(2)+'deg'):'';
      el.style.translate=k?('0 '+(k*90).toFixed(1)+'px '+(-k*180).toFixed(1)+'px'):'';
      el.style.opacity=k?(.05+.95*q).toFixed(3):''}}
  function on(){if(!queued){queued=true;requestAnimationFrame(run)}}
  addEventListener('scroll',on,{passive:true});addEventListener('resize',on);run()}

/* ---------- globe story ---------- */
var cv=S.querySelector('.x3c'),ctx=cv&&cv.getContext?cv.getContext('2d'):null;
if(RM||!CSSok||!ctx){return}
L.classList.add('x3ok');S.classList.add('on');tiltCards();

var stage=S.querySelector('.x3s'),chs=[].slice.call(S.querySelectorAll('.x3ch')),dots=[].slice.call(S.querySelectorAll('.x3dots i'));
var pins=[].slice.call(S.querySelectorAll('.x3pin')),rgs=[].slice.call(S.querySelectorAll('.x3rg li')),inds=[].slice.call(S.querySelectorAll('.x3i'));
var num=S.querySelector('.x3ch.c1 .x3num'),w1=S.querySelector('.x3word .w1'),w2=S.querySelector('.x3word .w2');
var bgR=S.querySelector('.x3bg .r'),bgY=S.querySelector('.x3bg .y'),bg=S.querySelector('.x3bg');

/* land mask: 360x180 one-degree cells, run-length coded */
var LAND='yDv8Fjkf21mF4n114x81125y51Ce79b2xixv11292v5B7n8xeu2111316y37Aj44523242b4xjx031412ye5Aa133419321222213813xdx343111yf3A521171422325111117axfyn4x1bA3a662516mx7yd5ron51211yr172e191vx5yb3so11zr98234253227lv13yb3i24q33154311c3ys619133611441433ku12yb2e421113xgc5x4H6k821x59743le21m1131xe215x46191ycx5o611511124e511113624119e21rx911ds4451yu374C3l62711418181zbBvp313o2zjBok263q2zd34Boa3a5Ai2by9244238ebi8pa3b2Acb29y652d213eal2q2192Atgy892418221e8xgc3Ae2c11fy8g6n7xfc5A73229md132xjh8o2xa16d44111zu7612r8exdh851y5517721zp111353x8311fxcfa14xq29326511zli3x9113gxbgfxn5e511311zkh6x52o11xcbfxp2b3244zli7xv11xe9hxn3a4117zjk6x11x2xg2mxi313a131231zlj5y212xg3nxe433711A4f4y413xe3nxe4263A811d2yay711xj53A911d2ya12y131xj16Aa22yp21xp324211xk11Ac22ysxn1465xgAh21yt11xp9111xjAd31ytxr1121xqx1142b4yl51ysxvxse1g323a5ykz3xo22xvd3e993ym61ytxmxu339343cb83yk64yrxlxuc61134ae65yeb1ytxlxubb33944585yczaxiy1a7253155l3y417b2yuxiy19215261334m4y22223c2yvxgxe1j9g1432n5y073c2z0xey38e2714m5y11252a2z1xey616ai2122yl6275z2xdy614cpyk6356z3xcy6hqyk614312z9x7y7joym5134zdx4y8o53cyma1zf21x1y7q477yn91zh12x0y7t1z5zs21h4172y7xa1f3y7zs11fe2y6xr3y7zr31ee3y3xf2d4y4zu22cf2y2xg2e7xvA012cg1y1xi2d971xlA013ayjxi2e42axj31A0129yixk3k9xh31A58e114xuxk3laxc61A679192xsxm2kb21e5g21Af973a2xrxl3jee6e31yt1xi954e3xmxl4hfc9c32Ah92113e6xkxm3ggbac31Aldy8xn3diaccd2Abby8xn4ak9c22ac2Ah9y3xp39m6ibb1Aj9y2xq26p6ibb2Al5y3xr14s5i218b112Al3y3xsa1l5j127f1Al2b121xmxq71p4j136d112Ak3741521xgxr16p4i153c1As221341axfy1p311h161c161Am42ixfxvr121h2n3Ap12jxfxuu2h1o3Asjxfe1xdv2i2e262Atoxba5xcxe143c4B4pxc1d12x7xg232b5B4qxtx5xi222a4B5rxtx4xk22277a1Aotxsx2xn31159a1Antxsx2xo4693341Anx0xpx1xq31149912111Ais1313xmx1xr367235142Ahv14xnvxs63723e5Aaxaxitxu491311141312bA7xbxiry03u9A6xexfry12d1e1382112A0xdxfry33p14971zsxdxgqy46i169A6xcxgqyc61221d332A6xaxhryf141m211A3xaxiqze1A4x8xjqyq11191a1A1x7xjs81yh651xc1z0x5xks72yg662Acx5xjt72yc22663Acx4xjt54yac54zdy3xjs46y9f1114m1b1u1yex0xjq65y9i15Aguxkp75y9oAguxlm95y8rAeuxlm9581xsvf1zttxnl85y3x2g1zssxom75y2x4Acpxrl94y2x5Aaoxuk93y2x7A9my0ic1y4x7A8my0iygx8A8nxviyhx8A7my1gyjx7A7ly3eykx6A7my3eykx6A7ky6cymx5A8jy6byna8iA8d15y79yp8b21dA9e13y91z03g11eA8gC3cn1zhgC5ao1zfhC5ap1zegC9112s3zdbDc3zdcDd2zd9Ci3o211zf9Ch3n3zh8Cj1n3zi8D93zi8Da4zi8Db2zk8Gu117H07A91Cn6H3592Go5H311121H4114t1zAi1H1121H42B21C12zi7xb744a238o1A03zg12cmxtAl211z8t9y8A8316z025t7ykA1216y5327217x84yo11zs515xi3171y43z4yq3n426xhyf2z4y01qf4211211cxdBnxt1318612ax7xbBl11xmydxb11Blxjydx9C0x773yax8C623x3y82591h68Cbu48yb42k7dBuxiyaa667eC2x426yqnCbxeyq7Ctq7111Gag9yz0',A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
var grid=new Uint8Array(64800);(function(){var i=0,v=0,p=0,c,r;while(i<LAND.length){r=0;do{c=A.indexOf(LAND[i++]);r=r*32+(c&31)}while(c>=32);if(v)grid.fill(1,p,p+r);p+=r;v^=1}})();
function isLand(lat,lon){var y=clamp(Math.floor(90-lat),0,179),x=((Math.floor(lon+180)%360)+360)%360;return grid[y*360+x]===1}

var D2R=Math.PI/180;
function vec(lat,lon){lat*=D2R;lon*=D2R;return[Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)]}
var narrow=innerWidth<900,N=narrow?5600:8400,GA=Math.PI*(3-Math.sqrt(5));
var lx=[],ly=[],lz=[],ox=[],oy=[],oz=[];
for(var i=0;i<N;i++){var y=1-(i+.5)*2/N,rr=Math.sqrt(1-y*y),th=i*GA,x=Math.cos(th)*rr,z=Math.sin(th)*rr;
  var lat=Math.asin(y)/D2R,lon=Math.atan2(x,z)/D2R;
  if(isLand(lat,lon)){lx.push(x);ly.push(y);lz.push(z)}else if(i%3===0){ox.push(x);oy.push(y);oz.push(z)}}
var JKT=[-6.2,106.8],HQ=vec(JKT[0],JKT[1]);
/* order matches the region list in the page: Middle East, Eastern Europe, Europe, Canada, Australia & NZ, Algeria */
var DEST=[[24.7,46.7],[44.4,26.1],[50.9,4.4],[43.7,-79.4],[-33.9,151.2],[36.7,3.1]];
var LONSEQ=[46.7,26.1,4.4,-79.4,-208.8,-356.9];
var ARCS=DEST.map(function(d){var b=vec(d[0],d[1]),a=HQ,dot=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1),w=Math.acos(dot),sw=Math.sin(w),h=.04+.15*w/Math.PI,pts=[];
  for(var k=0;k<=56;k++){var t=k/56,s1=Math.sin((1-t)*w)/sw,s2=Math.sin(t*w)/sw,lift=1+h*Math.sin(Math.PI*t);
    pts.push([(a[0]*s1+b[0]*s2)*lift,(a[1]*s1+b[1]*s2)*lift,(a[2]*s1+b[2]*s2)*lift])}return pts});
var DV=DEST.map(function(d){return vec(d[0],d[1])});

/* layout keyframes [progress, cx, cy, r] (cx,cy as share of stage; r as share of min(w,h), or of width on phones) */
var KD=[[0,.66,.56,.35],[.15,.66,.56,.35],[.24,.665,.54,.37],[.38,.665,.54,.37],[.44,.66,.54,.38],[.58,.66,.54,.38],[.66,.64,.52,.23],[.78,.64,.52,.23],[.86,.66,.55,.36],[1,.66,.55,.36]];
var KM=[[0,.5,.33,.38],[.15,.5,.33,.38],[.24,.5,.32,.40],[.58,.5,.32,.40],[.66,.5,.31,.25],[.78,.5,.31,.25],[.86,.5,.33,.40],[1,.5,.33,.40]];
function kf(K,p){for(var i=1;i<K.length;i++)if(p<=K[i][0]){var a=K[i-1],b=K[i],t=sm(a[0],b[0],p);return[lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]}var e=K[K.length-1];return[e[1],e[2],e[3]]}
/* where the globe faces, by progress */
var SEG=.22/6;
function aim(p){
  if(p<.17)return[lerp(98,JKT[1],sm(0,.17,p)),lerp(10,0,sm(0,.17,p))];
  if(p<.38){var t=sm(.19,.36,p);return[lerp(JKT[1],50,t),lerp(0,18,t)]}
  if(p<.6){var k=clamp(Math.floor((p-.38)/SEG),0,5),u=(p-.38)/SEG-k,n=Math.min(k+1,5),t2=k<5?eo(clamp((u-.55)/.45,0,1)):0,
    la=function(j){return clamp(DEST[j][0]*.65,-22,32)};
    var prev=k===0?lerp(50,LONSEQ[0],sm(0,.5,u)):LONSEQ[k];return[lerp(prev,LONSEQ[n],t2),lerp(la(k),la(n),t2)]}
  if(p<.8){var t3=sm(.6,.8,p);return[lerp(-356.9,-460,t3),lerp(clamp(DEST[5][0]*.65,-22,32),10,t3)]}
  var t4=sm(.8,.95,p);return[lerp(-460,JKT[1]-720,t4),lerp(10,2,t4)]}
var WIN=[[0,.17],[.17,.38],[.38,.6],[.6,.8],[.8,1.01]];

var W=0,H=0,DPR=1;
function size(){var r=stage.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);narrow=W<900;
  DPR=Math.min(window.devicePixelRatio||1,narrow?1.75:2);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR)}
var pinW=[],cardW=[];function measure(){pinW=pins.map(function(e){return e.offsetWidth});cardW=inds.map(function(e){return e.offsetWidth})}
size();setTimeout(measure,0);setInterval(function(){if(running)measure()},1500);if(window.ResizeObserver)new ResizeObserver(function(){size();need=true}).observe(stage);else addEventListener('resize',function(){size();need=true});

var P=0,PS=0,rise=1,lonS=98,latS=10,need=true,running=false,lastN=-1,lastK=-1,lastDot=-1,t0=performance.now();
function readScroll(){var r=S.getBoundingClientRect(),span=r.height-innerHeight;P=span>0?clamp(-r.top/span,0,1):0;rise=clamp(r.top/innerHeight,0,1);need=true}
addEventListener('scroll',readScroll,{passive:true});addEventListener('resize',readScroll);readScroll();PS=P;

var lt=[-.42,.55,.72];(function(){var m=Math.hypot(lt[0],lt[1],lt[2]);lt=[lt[0]/m,lt[1]/m,lt[2]/m]})();
var BK=8,bx=[],by=[];for(var b=0;b<BK;b++){bx.push([]);by.push([])}

function frame(now){
  if(!running)return;requestAnimationFrame(frame);
  var dt=Math.min(64,now-(frame.t||now));frame.t=now;var f=1-Math.pow(.86,dt/16.7);
  PS+=(P-PS)*f;if(Math.abs(P-PS)<1e-5)PS=P;
  var p=PS,time=now-t0,a=aim(p),sway=Math.sin(time/4200)*6*(1-sm(.12,.18,p)+sm(.9,.98,p));
  lonS+=(a[0]+sway-lonS)*f*1.4;latS+=(a[1]-latS)*f*1.4;
  var lay=kf(narrow?KM:KD,p),cx=lay[0]*W,cy=lay[1]*H,R=narrow?Math.min(lay[2]*W,H*.25):lay[2]*Math.min(W,H);
  if(!narrow&&W<1200)R=Math.min(R,W*.58/2.2);
  R*=1-.22*rise;cy+=rise*H*.22;

  /* chapter weights */
  var v=[],act=0,best=-1;for(var c=0;c<5;c++){var w=WIN[c],vi=c===0?1:clamp((p-w[0])/.04,0,1),vo=c===4?1:clamp((w[1]-p)/.04,0,1),vv=Math.min(vi,vo);v.push(vv);if(p>=w[0]-.001)act=c}
  for(c=0;c<chs.length;c++){var el=chs[c],q=v[c];
    if(q<=0){if(el.style.visibility!=='hidden'){el.style.visibility='hidden';el.style.opacity='0'}continue}
    var leaving=c<4&&p>WIN[c][1]-.04,k=1-q,ty=leaving?-k*50:k*70,rx=leaving?-k*28:k*55;
    el.style.visibility='visible';el.style.opacity=q.toFixed(3);
    el.style.transform=(narrow?'':'translateY(-50%) ')+'translate3d(0,'+ty.toFixed(1)+'px,0) rotateX('+rx.toFixed(1)+'deg)';
    el.style.filter=narrow||k<.01?'':'blur('+(k*9).toFixed(1)+'px)'}
  if(act!==lastDot){dots.forEach(function(d,i){d.classList.toggle('on',i===act)});lastDot=act}
  var n=Math.round(25000*(1-Math.pow(1-clamp((p-.185)/.15,0,1),4)));
  if(n!==lastN&&num){num.textContent=n.toLocaleString('id-ID')+'+';lastN=n}
  var kk=p>=.38&&p<.6?clamp(Math.floor((p-.38)/SEG),0,5):-1;
  if(kk!==lastK){rgs.forEach(function(li,i){li.classList.toggle('on',i===kk)});lastK=kk}

  /* background + big words */
  var gold=Math.max(v[1],v[3]*.6);
  bgR.style.opacity=(1-gold*.8).toFixed(3);bgY.style.opacity=gold.toFixed(3);
  bg.style.setProperty('--gx',(cx/W*100).toFixed(1)+'%');bg.style.setProperty('--gy',(cy/H*100).toFixed(1)+'%');
  var o1=(1-sm(.09,.17,p))*(1-rise)*.9,o2=sm(.83,.93,p)*.85;
  var wsc=R*.95/200,wy=cy-R*.6;
  w1.style.opacity=o1.toFixed(3);if(o1>0)w1.style.transform='translate3d('+cx.toFixed(1)+'px,'+(wy-p*R*2.2).toFixed(1)+'px,0) translate(-50%,-50%) scale('+(wsc*(1+p*.8)).toFixed(4)+')';
  w2.style.opacity=o2.toFixed(3);if(o2>0)w2.style.transform='translate3d('+cx.toFixed(1)+'px,'+wy.toFixed(1)+'px,0) translate(-50%,-50%) scale('+(wsc*(1.15-.15*sm(.8,.95,p))).toFixed(4)+')';

  /* ---- draw globe ---- */
  var g=ctx;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
  var cl=Math.cos(lonS*D2R),sl=Math.sin(lonS*D2R),ct=Math.cos(latS*D2R),st=Math.sin(latS*D2R),F=5;
  function rot(x,y,z,o){var x1=x*cl-z*sl,z1=z*cl+x*sl,y2=y*ct-z1*st,z2=z1*ct+y*st;o[0]=x1;o[1]=y2;o[2]=z2;return o}
  var tmp=[0,0,0];
  var atm=g.createRadialGradient(cx,cy,R*.92,cx,cy,R*1.42);atm.addColorStop(0,gold>.5?'rgba(214,160,60,.32)':'rgba(229,72,77,.34)');atm.addColorStop(1,'rgba(229,72,77,0)');
  g.fillStyle=atm;g.beginPath();g.arc(cx,cy,R*1.42,0,6.2832);g.fill();
  /* orbit ring (industries) */
  var rv=clamp(Math.min(clamp((p-.57)/.06,0,1),clamp((.83-p)/.06,0,1)),0,1),rx2=narrow?Math.min(R*1.9,W*.34):R*2.15,ry2=rx2*.27,ringA=(p-.6)/.2*Math.PI*1.4+time*.00011;
  if(rv>0){g.strokeStyle='rgba(230,192,106,'+(.22*rv).toFixed(3)+')';g.lineWidth=1;g.beginPath();g.ellipse(cx,cy,rx2,ry2,-.12,Math.PI,2*Math.PI);g.stroke()}
  var body=g.createRadialGradient(cx-R*.38,cy-R*.42,R*.05,cx,cy,R*1.05);body.addColorStop(0,'#3b1318');body.addColorStop(.55,'#160809');body.addColorStop(1,'#060203');
  g.fillStyle=body;g.beginPath();g.arc(cx,cy,R,0,6.2832);g.fill();
  var ds=Math.max(1.25,R*.0058);
  function pass(X,Y,Z,base,span,col){for(var b=0;b<BK;b++){bx[b].length=0;by[b].length=0}
    for(var i=0;i<X.length;i++){rot(X[i],Y[i],Z[i],tmp);var z=tmp[2];if(z<=0.02)continue;
      var lum=Math.max(0,tmp[0]*lt[0]+tmp[1]*lt[1]+z*lt[2]),al=(base+span*(.35+.65*lum))*Math.min(1,z*3.2),b2=Math.min(BK-1,Math.floor(al*BK/ (base+span)));
      var kz=F/(F-z);bx[b2].push(cx+tmp[0]*R*kz);by[b2].push(cy-tmp[1]*R*kz)}
    for(b=0;b<BK;b++){var xs=bx[b],ys=by[b];if(!xs.length)continue;g.fillStyle=col+(((b+.5)/BK)*(base+span)).toFixed(3)+')';g.beginPath();var s=ds*(.85+.3*b/BK);
      for(var j=0;j<xs.length;j++)g.rect(xs[j]-s/2,ys[j]-s/2,s,s);g.fill()}}
  pass(ox,oy,oz,.02,.1,'rgba(255,170,175,');
  pass(lx,ly,lz,.08,.92,'rgba(255,226,228,');
  /* rim light */
  var rim=g.createLinearGradient(cx-R,cy-R,cx+R,cy+R);rim.addColorStop(0,'rgba(255,200,203,.55)');rim.addColorStop(.5,'rgba(255,200,203,.05)');rim.addColorStop(1,'rgba(229,72,77,.35)');
  g.strokeStyle=rim;g.lineWidth=1.2;g.beginPath();g.arc(cx,cy,R,0,6.2832);g.stroke();
  /* routes from Jakarta */
  var arcP=clamp((p-.18)/.17,0,1),arcVis=1-clamp((p-.62)/.05,0,1)*.75;
  function proj(v3){rot(v3[0],v3[1],v3[2],tmp);var hid=tmp[2]<0&&(tmp[0]*tmp[0]+tmp[1]*tmp[1])<1,kz=F/(F-tmp[2]);return[cx+tmp[0]*R*kz,cy-tmp[1]*R*kz,hid,tmp[2]]}
  if(arcP>0){g.lineCap='round';
    for(var ai=0;ai<ARCS.length;ai++){var ap=clamp(arcP*1.7-ai*.14,0,1);if(ap<=0)continue;var pts=ARCS[ai],m=Math.floor(ap*(pts.length-1)),pr=[];
      for(var q2=0;q2<=m;q2++)pr.push(proj(pts[q2]));
      for(var pass2=0;pass2<2;pass2++){g.lineWidth=pass2?1.6:5;g.strokeStyle=pass2?'rgba(255,190,193,'+(.85*arcVis).toFixed(3)+')':'rgba(229,72,77,'+(.16*arcVis).toFixed(3)+')';
        g.beginPath();var pen=false;for(q2=0;q2<pr.length;q2++){if(pr[q2][2]){pen=false;continue}if(!pen){g.moveTo(pr[q2][0],pr[q2][1]);pen=true}else g.lineTo(pr[q2][0],pr[q2][1])}g.stroke()}
      var head=pr[pr.length-1];
      if(ap<1&&!head[2]){g.fillStyle='#fff';g.beginPath();g.arc(head[0],head[1],2.6,0,6.2832);g.fill()}
      if(ap>=1){for(var pl=0;pl<2;pl++){var u=((time/2800)+ai*.17+pl*.5)%1,idx=Math.floor(u*(pts.length-1)),pp=proj(pts[idx]);if(pp[2])continue;
        var gl=g.createRadialGradient(pp[0],pp[1],0,pp[0],pp[1],9);gl.addColorStop(0,'rgba(255,236,190,'+(.95*arcVis).toFixed(3)+')');gl.addColorStop(1,'rgba(230,192,106,0)');
        g.fillStyle=gl;g.beginPath();g.arc(pp[0],pp[1],9,0,6.2832);g.fill()}}}}
  /* Jakarta beacon */
  var hq=proj(HQ);if(!hq[2]&&hq[3]>.05){var ph=(time%1700)/1700;g.strokeStyle='rgba(255,180,183,'+((1-ph)*.8).toFixed(3)+')';g.lineWidth=1.4;g.beginPath();g.arc(hq[0],hq[1],4+ph*20,0,6.2832);g.stroke();
    g.fillStyle='#fff';g.beginPath();g.arc(hq[0],hq[1],3.2,0,6.2832);g.fill()}
  if(rv>0){g.strokeStyle='rgba(230,192,106,'+(.4*rv).toFixed(3)+')';g.lineWidth=1.2;g.beginPath();g.ellipse(cx,cy,rx2,ry2,-.12,0,Math.PI);g.stroke()}

  /* labels on the globe */
  for(var pi=0;pi<pins.length;pi++){var pin=pins[pi],di=+pin.dataset.i,pt=di<0?hq:proj(DV[di]),front=clamp((pt[3]-.08)*5,0,1),o;
    if(di<0)o=front*(1-rv*.7);
    else o=front*Math.max(v[1]*clamp((arcP*1.7-di*.14-.9)*10,0,1),v[2],v[4]*.75)*(1-rv);
    if(narrow&&di>=0&&kk>=0&&di!==kk)o*=.35;
    pin.style.opacity=o.toFixed(3);if(o>0){var px=pt[0]-4,pw=pinW[pi]||0,flip=px+pw>W-8;pin.classList.toggle('l',flip);pin.style.transform='translate3d('+(flip?px+8-pw:px).toFixed(1)+'px,'+(pt[1]-10).toFixed(1)+'px,0)'}
    pin.classList.toggle('on',di===kk)}
  /* industry orbit */
  for(var ii=0;ii<inds.length;ii++){var an=ringA+ii*6.2832/inds.length,sx=Math.sin(an),cz=Math.cos(an),ex=cx+rx2*sx,ey=cy+ry2*cz-rx2*sx*.12,sc=.72+.28*(cz+1)/2,io=rv*(.35+.65*(cz+1)/2),card=inds[ii];
    var hw=(cardW[ii]||0)*sc/2+6;ex=clamp(ex,hw,W-hw);card.style.opacity=io.toFixed(3);card.style.zIndex=cz>0?3:1;
    if(io>0)card.style.transform='translate3d('+ex.toFixed(1)+'px,'+ey.toFixed(1)+'px,0) translate(-50%,-50%) scale('+sc.toFixed(3)+')'}
}
var vis=false;
function start(){if(running)return;running=true;frame.t=0;requestAnimationFrame(frame)}
function stop(){running=false}
if('IntersectionObserver' in window){new IntersectionObserver(function(es){vis=es[0].isIntersecting;vis?start():stop()},{rootMargin:'120px 0px'}).observe(S)}else start();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(vis)start()});
})();

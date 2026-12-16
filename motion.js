/* Elite Space motion v2: desain sama, hanya gerakan.
   Dimuat sebelum app.js (supaya indikator progres bisa membaca permintaan data).
   Semua efek mati kalau perangkat minta "kurangi gerakan". */
(function(){'use strict';
var RM=matchMedia('(prefers-reduced-motion: reduce)');var off=function(){return RM.matches};
var COARSE=matchMedia('(pointer: coarse)');
var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var EN=function(){return (document.documentElement.lang||'id').slice(0,2)==='en'};
var buzz=function(ms){try{if(navigator.vibrate&&COARSE.matches)navigator.vibrate(ms)}catch(e){}};
var ready=function(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f()};

/* ---------- 01 Ganti tema ---------- */
window.esTheme=function(ev,go){var de=document.documentElement;
 if(off()){go();return}
 if(!document.startViewTransition){de.classList.add('es-thm');go();setTimeout(function(){de.classList.remove('es-thm')},450);return}
 var x=ev&&ev.clientX?ev.clientX:innerWidth/2,y=ev&&ev.clientY?ev.clientY:innerHeight/2;
 var r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 var t;try{t=document.startViewTransition(go)}catch(e){go();return}
 t.ready.then(function(){de.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:560,easing:'cubic-bezier(.16,1,.3,1)',pseudoElement:'::view-transition-new(root)'})}).catch(function(){})};

/* ---------- 02 Indikator progres (permintaan data > 0,35 detik) ---------- */
var bar=null,busy=0,showT=0,endT=0;
function barEl(){if(!bar&&document.body){bar=document.createElement('div');bar.id='esbar';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar)}return bar}
function barStart(){busy++;if(busy===1){clearTimeout(endT);showT=setTimeout(function(){var b=barEl();if(!b||off())return;b.classList.remove('end');void b.offsetWidth;b.classList.add('run')},350)}}
function barDone(){busy=Math.max(0,busy-1);if(busy)return;clearTimeout(showT);var b=bar;if(!b||!b.classList.contains('run'))return;b.classList.remove('run');b.classList.add('end');endT=setTimeout(function(){b.classList.remove('end')},600)}
if(window.fetch){var of=window.fetch;window.fetch=function(input,init){var u='';try{u=typeof input==='string'?input:(input&&input.url)||''}catch(e){}
 var skip=/index\.html\?_=/.test(u)||document.hidden;if(!skip)barStart();
 var p;try{p=of.apply(window,arguments)}catch(e){if(!skip)barDone();throw e}
 if(!skip)p.then(barDone,barDone);return p}}

/* ---------- 03 Skeleton ---------- */
var LOADRX=/^\s*(Memuat|Loading)[^\n]{0,30}(…|\.\.\.)\s*$/;
var SKTAG={P:1,TD:1,DIV:1};
function skCheck(el){if(!el||el.nodeType!==1||!SKTAG[el.tagName])return;var had=el.classList.contains('es-sk');if(!had&&el.children.length)return;if(el.closest('#landing,#boot,.toast'))return;
 var load=el.children.length===0&&LOADRX.test(el.textContent||'');
 if(load&&!off()){el.classList.add('es-sk');el.setAttribute('aria-busy','true')}
 else if(el.classList.contains('es-sk')){el.classList.remove('es-sk');el.removeAttribute('aria-busy');reveal(el)}}
function reveal(box){if(off()||!box||box.children.length===0)return;box.classList.remove('es-rev');void box.offsetWidth;box.classList.add('es-rev');setTimeout(function(){box.classList.remove('es-rev')},900)}
function skScan(root){if(root.nodeType!==1)return;skCheck(root);var L=root.querySelectorAll?root.querySelectorAll('p.note,p.cempty,td.note,p.lmsg'):[];for(var i=0;i<L.length&&i<40;i++)skCheck(L[i])}
ready(function(){var app=document.getElementById('app')||document.body;
 new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];
  if(m.type==='childList'){
   /* wadah yang tadinya berisi skeleton lalu diganti isi baru */
   var had=false;for(var j=0;j<m.removedNodes.length;j++){var r=m.removedNodes[j];if(r.nodeType===1&&r.classList.contains('es-sk')){had=true;break}}
   if(had&&m.target.querySelector&&!m.target.querySelector('.es-sk'))reveal(m.target);
   skCheck(m.target);for(var k=0;k<m.addedNodes.length;k++)skScan(m.addedNodes[k])}
  else if(m.type==='characterData'&&m.target.parentNode)skCheck(m.target.parentNode)}
 }).observe(app,{childList:true,subtree:true,characterData:true});
 skScan(app)});

/* ---------- 04 Umpan balik input ---------- */
document.addEventListener('invalid',function(e){if(off())return;var f=e.target;if(!f||!f.classList)return;f.classList.remove('es-shake');void f.offsetWidth;f.classList.add('es-shake');buzz(10);
 var clr=function(){f.classList.remove('es-shake')};setTimeout(clr,1600);f.addEventListener('input',clr,{once:true})},true);

/* ---------- 10 Multi-pilih bertumpuk (+ centang memantul) ---------- */
var stkQ=[],stkT=0;
function rowOf(cb){return cb.closest('label,li,tr,.chk,.row')||cb.parentElement}
function stkRun(){var q=stkQ;stkQ=[];q.forEach(function(row,i){setTimeout(function(){row.classList.remove('es-stk');void row.offsetWidth;row.classList.add('es-stk');setTimeout(function(){row.classList.remove('es-stk')},560)},Math.min(i,8)*55)})}
document.addEventListener('change',function(e){if(off())return;var cb=e.target;if(!cb||cb.type!=='checkbox'&&cb.type!=='radio')return;
 cb.classList.remove('es-tick');void cb.offsetWidth;cb.classList.add('es-tick');setTimeout(function(){cb.classList.remove('es-tick')},420);
 if(cb.type!=='checkbox'||!cb.checked)return;
 /* kelompok pilihan: kotak centang lain dengan wadah sama (minimal 3) */
 var box=cb.parentElement,all=[];for(var up=0;box&&up<5;up++,box=box.parentElement){all=box.querySelectorAll('input[type=checkbox]');if(all.length>=3||box.tagName==='FORM'||box.tagName==='DIALOG')break}if(all.length<3||all.length>60)return;
 var row=rowOf(cb);if(row&&stkQ.indexOf(row)<0)stkQ.push(row);
 /* yang sudah terpilih ikut bergeser sedikit, seperti kartu yang ditumpuk */
 var n=0;for(var i=0;i<all.length&&n<6;i++){if(all[i]!==cb&&all[i].checked){var r=rowOf(all[i]);if(r&&r!==row){r.classList.remove('es-nudge');void r.offsetWidth;r.classList.add('es-nudge');(function(x){setTimeout(function(){x.classList.remove('es-nudge')},460)})(r);n++}}}
 clearTimeout(stkT);stkT=setTimeout(stkRun,0)},true);
/* "pilih semua": baris terpilih muncul bertahap */
document.addEventListener('click',function(e){if(off())return;var b=e.target.closest&&e.target.closest('[aria-pressed]');if(!b||b.disabled)return;
 setTimeout(function(){if(b.getAttribute('aria-pressed')!=='true')return;var g=b.parentElement;if(!g)return;var on=g.querySelectorAll('[aria-pressed="true"]');if(on.length<2)return;
  for(var i=0;i<on.length&&i<6;i++){if(on[i]!==b){var x=on[i];x.classList.remove('es-nudge');void x.offsetWidth;x.classList.add('es-nudge');(function(y){setTimeout(function(){y.classList.remove('es-nudge')},460)})(x)}}},30)},false);

/* ---------- 05 Overscroll elastis (HP selain iPhone) ---------- */
var ELSEL='#chatList,.bplist,.side,dialog,.gibody';
if(COARSE.matches&&!IOS){ready(function(){document.documentElement.classList.add('es-elastic')});
 var E=null;
 document.addEventListener('touchstart',function(e){if(off()||e.touches.length>1){E=null;return}var s=e.target.closest&&e.target.closest(ELSEL);if(!s||s.scrollHeight<=s.clientHeight+1){E=null;return}E={s:s,y:e.touches[0].clientY,x:e.touches[0].clientX,p:0,v:null}},{passive:true});
 document.addEventListener('touchmove',function(e){if(!E)return;var t=e.touches[0],dy=t.clientY-E.y,dx=t.clientX-E.x,s=E.s;
  if(E.v===null){if(Math.abs(dx)>8||Math.abs(dy)>8)E.v=Math.abs(dy)>Math.abs(dx);else return}if(!E.v)return;
  var top=s.scrollTop<=0,bot=s.scrollTop+s.clientHeight>=s.scrollHeight-1;var pull=0;
  if(top&&dy>0)pull=dy;else if(bot&&dy<0)pull=dy;else{E.y=t.clientY;if(E.p){E.p=0;s.style.setProperty('--es-pull','0px')}return}
  var a=Math.abs(pull),d=Math.min(70,a*.42*(1-Math.min(a,400)/800))*(pull<0?-1:1);E.p=d;s.classList.remove('es-back');s.classList.add('es-pull');s.style.setProperty('--es-pull',d.toFixed(1)+'px')},{passive:true});
 var rel=function(){if(!E)return;var s=E.s;E=null;if(!s.classList.contains('es-pull'))return;s.classList.add('es-back');s.style.setProperty('--es-pull','0px');setTimeout(function(){s.classList.remove('es-pull','es-back');s.style.removeProperty('--es-pull')},520)};
 document.addEventListener('touchend',rel,{passive:true});document.addEventListener('touchcancel',rel,{passive:true})}

/* ---------- 06 Geser untuk hapus (ide & template, HP) ---------- */
var SWSEL='.idea,.tpl',SWDEL='[data-idel],[data-tdel]',W=null;
document.addEventListener('pointerdown',function(e){if(off()||e.pointerType!=='touch')return;var row=e.target.closest&&e.target.closest(SWSEL);if(!row||e.target.closest('a,button,input,textarea,select'))return;var del=row.querySelector(SWDEL);if(!del)return;
 row.classList.add('es-swrow');row.setAttribute('data-es-sw',EN()?'Delete':'Hapus');W={row:row,del:del,x:e.clientX,y:e.clientY,on:false,dx:0,id:e.pointerId}},{passive:true});
document.addEventListener('pointermove',function(e){if(!W||e.pointerId!==W.id)return;var dx=e.clientX-W.x,dy=e.clientY-W.y;
 if(!W.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){W=null;return}if(dx<-12&&-dx>Math.abs(dy)*1.4){W.on=true;W.row.classList.add('es-swon');W.row.classList.remove('es-swback')}else return}
 var d=Math.max(0,-dx),v=d<90?d:90+(d-90)*.3;W.dx=d;W.row.style.setProperty('--es-swx',(-v).toFixed(1)+'px');W.row.style.setProperty('--es-sww',v.toFixed(1)+'px');
 var ok=d>=90;if(ok!==W.row.classList.contains('es-swok')){W.row.classList.toggle('es-swok',ok);if(ok)buzz(8)}},{passive:true});
var swAt=0;
function swEnd(fire){if(!W)return;var w=W;W=null;if(!w.on)return;swAt=Date.now();var row=w.row;row.classList.add('es-swback');row.style.setProperty('--es-swx','0px');row.style.setProperty('--es-sww','0px');
 var go=fire&&row.classList.contains('es-swok');row.classList.remove('es-swok');
 setTimeout(function(){row.classList.remove('es-swon','es-swback');if(go&&document.contains(w.del))w.del.click()},360)}
document.addEventListener('pointerup',function(){swEnd(true)},{passive:true});document.addEventListener('pointercancel',function(){swEnd(false)},{passive:true});
/* setelah digeser, jangan sampai ikut membuka/klik baris */
document.addEventListener('click',function(e){if((W&&W.on)||Date.now()-swAt<450){e.preventDefault();e.stopPropagation()}},true);

/* ---------- 07 Tahan untuk konfirmasi (tombol hapus) ---------- */
var HSEL='#lDel,#igDel,#mbDel,#moDel,#rcDel,#axDel,#ppDel,#avDel,#rcPayDel,#rkDel,[data-idel],[data-tdel],[data-vdel],[data-rkcdel],[data-cvrm],[data-accrm],[data-rmf],[data-qrm],[data-cpdel],[data-rec="del"],[data-paycancel],[data-paycancel2],[data-brdel]';
/* yang benar-benar permanen atau berdampak luas tetap ditanya */
var SERIOUS=/tidak bisa dibatalkan|can[’']?t be undone|cannot be undone|not be undone|GANTI semua|akan hilang|will be lost|Keluar dari workspace|maintenance|tidak bisa melihat/i;
var HOLD=900,H=null,armed=0,skipBtn=null,skipUntil=0;
var oc=window.confirm;window.confirm=function(m){if(armed&&Date.now()<armed){armed=0;if(!SERIOUS.test(String(m||'')))return true}armed=0;return oc.apply(window,arguments)};
function hClear(){if(!H)return;var h=H;H=null;clearTimeout(h.t);h.b.classList.remove('es-holding');if(h.f)h.f.remove();if(h.pos)h.b.style.position='';if(h.ov)h.b.style.overflow=''}
document.addEventListener('pointerdown',function(e){if(off()||e.button>0)return;var b=e.target.closest&&e.target.closest(HSEL);if(!b||b.disabled||b.hidden)return;hClear();
 if(!b.title)b.title=EN()?'Hold to delete right away':'Tahan untuk langsung hapus';
 var cs=getComputedStyle(b);var h={b:b,x:e.clientX,y:e.clientY,id:e.pointerId};if(cs.position==='static'){b.style.position='relative';h.pos=1}if(cs.overflow==='visible'){b.style.overflow='hidden';h.ov=1}
 var f=document.createElement('i');f.className='es-hf';f.setAttribute('aria-hidden','true');b.appendChild(f);h.f=f;b.style.setProperty('--es-hold',HOLD+'ms');void f.offsetWidth;b.classList.add('es-holding');
 h.t=setTimeout(function(){if(H!==h)return;hClear();b.classList.remove('es-held');void b.offsetWidth;b.classList.add('es-held');setTimeout(function(){b.classList.remove('es-held')},420);buzz([10,40,18]);
  armed=Date.now()+1200;skipBtn=b;skipUntil=Date.now()+1500;b.click()},HOLD);H=h},{passive:true});
document.addEventListener('pointermove',function(e){if(H&&e.pointerId===H.id&&Math.hypot(e.clientX-H.x,e.clientY-H.y)>10)hClear()},{passive:true});
['pointerup','pointercancel','dragstart'].forEach(function(t){document.addEventListener(t,hClear,{passive:true})});
document.addEventListener('scroll',hClear,{passive:true,capture:true});
/* klik asli yang menyusul setelah tahan sudah selesai: abaikan supaya tidak terhapus dua kali */
document.addEventListener('click',function(e){if(e.isTrusted&&skipBtn&&Date.now()<skipUntil&&skipBtn.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();skipBtn=null}},true);
document.addEventListener('contextmenu',function(e){if(H&&H.b.contains(e.target))e.preventDefault()},true);

/* ---------- 08 Toolbar mengambang ---------- */
var lastY=0,acc=0,navRaf=0;
addEventListener('scroll',function(){if(navRaf)return;navRaf=requestAnimationFrame(function(){navRaf=0;var de=document.documentElement,y=scrollY,dy=y-lastY;lastY=y;
 if(off()||!document.body.classList.contains('inapp')||document.body.classList.contains('navop')){de.classList.remove('es-navhide');return}
 var nearEnd=y+innerHeight>=de.scrollHeight-80;if(y<60||nearEnd){acc=0;de.classList.remove('es-navhide');return}
 acc=(acc>0)===(dy>0)?acc+dy:dy;if(acc>48)de.classList.add('es-navhide');else if(acc<-24)de.classList.remove('es-navhide')})},{passive:true});
addEventListener('hashchange',function(){document.documentElement.classList.remove('es-navhide')});
document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.bnav'))document.documentElement.classList.remove('es-navhide')});

/* ---------- 09 Partikel untuk aksi yang berhasil ---------- */
var lastBtn=null,lastAt=0,lastX=0,lastYp=0,lastBurst=0;
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button,.btn,[type=submit]');if(!b)return;lastBtn=b;lastAt=Date.now();lastX=e.clientX;lastYp=e.clientY;
 if(b.matches('[data-done],#fSave,[data-mta="save"],#vacFrm [type=submit]'))lastBurst=Date.now()},true);
var GOOD=/(tersimpan|disimpan|berhasil|terkirim|dikirim|disetujui|ditambahkan|dibuat|diaktifkan|terhubung|selesai|tersalin|saved|sent|added|created|approved|activated|connected|copied|done)/i;
var BAD=/(gagal|failed|could not|couldn|tidak |not |error|dihapus|deleted|removed|dibatalkan|cancel|keluar|left )/i;
ready(function(){var t=document.getElementById('toast');if(!t)return;
 new MutationObserver(function(){if(off()||!t.classList.contains('show'))return;var m=t.textContent||'';if(!GOOD.test(m)||BAD.test(m))return;var now=Date.now();
  if(now-lastAt>2500||now-lastBurst<2500||!lastBtn)return;lastBurst=now;var x=lastX,y=lastYp;
  if(document.contains(lastBtn)){var r=lastBtn.getBoundingClientRect();if(r.width){x=r.left+r.width/2;y=r.top+r.height/2}}
  if(!x&&!y)return;if(window.fxBurst)window.fxBurst(x,y)}).observe(t,{attributes:true,attributeFilter:['class'],childList:true})});

/* ---------- Layar loading: garis tipis yang terisi, selesai saat app siap ---------- */
var bxOn=0;function bxGo(){if(bxOn)return;var I=document.querySelector('#boot .bxline i');
 if(!I){if(document.readyState==='loading')requestAnimationFrame(bxGo);return}bxOn=1;
 var p=.06,last=0;function isDone(){return document.body&&document.body.classList.contains('ready')}
 function tick(t){var dt=Math.min(64,t-(last||t));last=t;var d=isDone();
  p+=d?(1-p)*.22:(.92-p)*.0108*(dt/16)*(1-p);if(d&&p>.995)p=1;
  I.style.transform='scaleX('+p.toFixed(4)+')';if(p<1)requestAnimationFrame(tick)}
 requestAnimationFrame(tick)}
bxGo();ready(bxGo);
/* ---------- 12 Daftar Pengguna: pil filter berpindah (shared element + spring), pil bidang berubah bentuk (morph),
   baris bergeser ke posisi baru (layout/FLIP), baris baru masuk bertahap (stagger), baris keluar memudar (exit),
   angka filter bergulir (rolling number). Dipakai app.js lewat esList.before() dan esList.after(). ---------- */
var SPR='cubic-bezier(.34,1.56,.64,1)',OUT='cubic-bezier(.16,1,.3,1)';
function vis(el){return !!(el&&el.offsetParent!==null)}

function groupsOf(c){var g={};(c.groups||[]).forEach(function(id){var el=document.getElementById(id);if(el)g[id]=el});
 if(c.list)c.list.querySelectorAll('[data-uk] .rseg').forEach(function(s){var tr=s.closest('[data-uk]');g['row:'+tr.dataset.uk+':'+[].indexOf.call(tr.querySelectorAll('.rseg'),s)]=s});return g}
function counts(c){var m={};(c.groups||[]).forEach(function(id){var el=document.getElementById(id);if(!el)return;el.querySelectorAll('button').forEach(function(b,i){var n=b.querySelector('.rn');if(n)m[id+':'+(b.dataset.af||b.dataset.ar||b.dataset.ad||i)]=n.textContent})});return m}
/* daftar memendek di bawah halaman: tahan tinggi sebentar lalu turunkan pelan, supaya halaman tidak meloncat */
function hold(v,h){if(!v||!h||v.dataset.esHold)return null;v.dataset.esHold='1';var prev=v.style.minHeight;v.style.minHeight=h+'px';
 return function(){var top=v.getBoundingClientRect().top,b=top;[].forEach.call(v.children,function(x){if(x.offsetParent===null&&getComputedStyle(x).position!=='fixed')return;var r=x.getBoundingClientRect();if(r.bottom>b)b=r.bottom});
  var nat=b-top+parseFloat(getComputedStyle(v).paddingBottom||0),end=function(){v.style.minHeight=prev;delete v.dataset.esHold};
  if(nat<h-2){var a=v.animate([{minHeight:h+'px'},{minHeight:nat+'px'}],{duration:460,easing:OUT});a.onfinish=a.oncancel=end}else end()}}
window.esList={
 before:function(c){if(off()||!c.list||!vis(c.list))return null;var vw=c.list.closest('[id^="v-"]');var s={c:c,rows:{},pills:{},cnt:counts(c),wrap:{},vw:vw,vh:vw?vw.offsetHeight:0};
  c.list.querySelectorAll('tr[data-uk]').forEach(function(tr){var r=tr.getBoundingClientRect();var tds=[].map.call(tr.children,function(td){return td.getBoundingClientRect().width});
   s.rows[tr.dataset.uk]={r:r,clone:tr.cloneNode(true),tds:tds,tw:tr.closest('table').getBoundingClientRect().width}});
  var g=groupsOf(c);Object.keys(g).forEach(function(k){var on=g[k].querySelector('.on');s.pills[k]=on&&vis(on)?{r:on.getBoundingClientRect(),key:on.dataset.af||on.dataset.ar||on.dataset.ad||on.dataset.dset}:null});
  (c.wraps||[]).forEach(function(id){var el=document.getElementById(id);if(el)s.wrap[id]=vis(el)?{r:el.getBoundingClientRect(),clone:el.cloneNode(true)}:null});
  return s},
 after:function(s){if(!s||off())return;var c=s.c;var seen={},enter=[];var rel=hold(s.vw,s.vh);if(rel)setTimeout(rel,560);
  /* filter bidang muncul/hilang: tumbuh atau menutup */
  Object.keys(s.wrap).forEach(function(id){var el=document.getElementById(id),was=s.wrap[id],now=vis(el);
   if(!was&&now){var h=el.offsetHeight;el.animate([{height:'0px',opacity:0,marginBottom:'0px',overflow:'hidden'},{height:h+'px',opacity:1,overflow:'hidden'}],{duration:420,easing:OUT});
    [].forEach.call(el.children,function(b,i){b.animate([{opacity:0,transform:'translateY(-6px) scale(.92)'},{opacity:1,transform:'none'}],{duration:420,delay:40+i*35,easing:SPR,fill:'backwards'})})}
   else if(was&&!now){var gh=was.clone;gh.removeAttribute('id');gh.hidden=false;gh.setAttribute('aria-hidden','true');
    Object.assign(gh.style,{position:'fixed',left:was.r.left+'px',top:was.r.top+'px',width:was.r.width+'px',margin:'0',pointerEvents:'none',zIndex:5,transformOrigin:'50% 0'});document.body.appendChild(gh);
    gh.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6px) scaleY(.6)'}],{duration:240,easing:'ease-in',fill:'forwards'}).onfinish=function(){gh.remove()}}});
  /* baris: geser (FLIP) atau masuk bertahap */
  c.list.querySelectorAll('tr[data-uk]').forEach(function(tr){var k=tr.dataset.uk;seen[k]=1;var o=s.rows[k];
   if(!o){enter.push(tr);return}var n=tr.getBoundingClientRect(),dx=o.r.left-n.left,dy=o.r.top-n.top;
   if(Math.abs(dx)>1||Math.abs(dy)>1)tr.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:520,easing:SPR})});
  enter.slice(0,14).forEach(function(tr,i){tr.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:460,delay:Math.min(i,10)*38,easing:SPR,fill:'backwards'})});
  /* baris yang keluar: bayangan memudar di tempat lama */
  var tb=c.list.closest('table');Object.keys(s.rows).forEach(function(k){if(seen[k])return;var o=s.rows[k];
   var t=document.createElement('table');t.className=tb?tb.className:'';t.setAttribute('aria-hidden','true');var body=document.createElement('tbody');body.appendChild(o.clone);t.appendChild(body);
   [].forEach.call(o.clone.children,function(td,i){td.style.width=o.tds[i]+'px'});
   Object.assign(t.style,{position:'fixed',left:o.r.left+'px',top:o.r.top+'px',width:o.tw+'px',tableLayout:'fixed',pointerEvents:'none',zIndex:5,margin:'0',background:'transparent'});
   if(o.r.width<o.tw-2)t.style.width=o.r.width+'px';document.body.appendChild(t);
   t.animate([{opacity:1,transform:'none',filter:'blur(0)'},{opacity:0,transform:'translateX(-18px) scale(.98)',filter:'blur(2px)'}],{duration:300,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).onfinish=function(){t.remove()}});
  /* pil aktif pindah dan berubah bentuk */
  var g=groupsOf(c);Object.keys(g).forEach(function(k){var p=s.pills[k],on=g[k].querySelector('.on');if(!on||!vis(on))return;
   if(!p){if(k.indexOf('row:')===0&&s.pills.hasOwnProperty(k))on.animate([{transform:'scale(.8)',opacity:.4},{transform:'none',opacity:1}],{duration:420,easing:SPR});return}
   var key=on.dataset.af||on.dataset.ar||on.dataset.ad||on.dataset.dset;if(key===p.key)return;var n=on.getBoundingClientRect();
   var pill=document.createElement('span');pill.className='es-pill';pill.setAttribute('aria-hidden','true');var cs=getComputedStyle(on);
   Object.assign(pill.style,{left:(n.left+scrollX)+'px',top:(n.top+scrollY)+'px',width:n.width+'px',height:n.height+'px',borderRadius:cs.borderRadius,background:cs.backgroundColor,borderColor:cs.borderColor});
   document.body.appendChild(pill);on.classList.add('es-pt');
   var a=pill.animate([{transform:'translate('+(p.r.left-n.left)+'px,'+(p.r.top-n.top)+'px)',width:p.r.width+'px',height:p.r.height+'px'},{transform:'none',width:n.width+'px',height:n.height+'px'}],{duration:480,easing:SPR});
   a.onfinish=a.oncancel=function(){on.classList.remove('es-pt');pill.remove()}});
  /* angka bergulir */
  var now=counts(c);Object.keys(now).forEach(function(k){var a=s.cnt[k],b=now[k];if(a===undefined||a===b||!/^\d+$/.test(a)||!/^\d+$/.test(b))return;
   var id=k.split(':')[0],key=k.slice(id.length+1),grp=document.getElementById(id);if(!grp)return;
   var btn=[].filter.call(grp.querySelectorAll('button'),function(x,i){return (x.dataset.af||x.dataset.ar||x.dataset.ad||String(i))===key})[0];var el=btn&&btn.querySelector('.rn');if(el)roll(el,a,b)})}};
function roll(el,a,b){var len=b.length,pa=a.padStart(len,'0').slice(-len),up=+b>+a;el.textContent='';el.classList.add('es-rn');el.setAttribute('aria-label',b);
 var cols=[];for(var i=0;i<len;i++){var col=document.createElement('i');col.setAttribute('aria-hidden','true');for(var d=0;d<10;d++){var sp=document.createElement('span');sp.textContent=d;col.appendChild(sp)}
  var from=+pa[i];if(len>a.length&&i<len-a.length)from=0;col.style.transform='translateY('+(-from*1.2)+'em)';el.appendChild(col);cols.push([col,+b[i]])}
 void el.offsetWidth;cols.forEach(function(x,i){x[0].style.transition='transform '+(.5+i*.06)+'s cubic-bezier(.2,1.12,.4,1)';x[0].style.transform='translateY('+(-x[1]*1.2)+'em)'});
 var fin=function(){if(el.isConnected&&el.classList.contains('es-rn')){el.classList.remove('es-rn');el.removeAttribute('aria-label');el.textContent=b}};
 var an=el.getAnimations?el.getAnimations({subtree:true}):[];if(an.length)Promise.all(an.map(function(x){return x.finished})).then(fin,fin);else setTimeout(fin,900)}


/* ---------- 13 Seluruh aplikasi: pil aktif pindah (shared element + spring + morph) di menu samping, tab dan filter,
   kartu/baris bergeser ke tempat baru (layout/FLIP), yang baru masuk bertahap (stagger), yang hilang memudar (exit),
   angka KPI dan hitungan bergulir (rolling number), dialog tumbuh dari tombolnya dan menutup dengan lembut.
   Hanya membaca DOM dan menambah animasi; tidak mengubah data atau alur aplikasi. ---------- */
(function(){
var MO_OUT='cubic-bezier(.22,1,.36,1)';
var PS=[{g:'.side',a:'.ngrp.nact>.ngh.nmain',k:'sm'},{g:'.side',a:'.ngb button.on',k:'ss',same:1},
 {g:'.chips',a:'.chip.on,.chip[aria-pressed="true"]'},{g:'.vcat',a:'button.on'},{g:'[role="tablist"]',a:'[aria-selected="true"]'}];
var OWN='#v-pengguna,dialog,#boot';
var KA=['id','key','k','uk','vid','pid','mid','lid','fid'];var KEYED=KA.map(function(a){return '[data-'+a+']'}).join(',');
var snap=null,lastIn=0,busy=false,lastBtn=null;
function now(){return performance.now()}
function shown(el){if(!el||!el.isConnected||el.offsetParent===null&&getComputedStyle(el).position!=='fixed')return false;var r=el.getBoundingClientRect();return r.width>0&&r.height>0}
function inView(r){return r.bottom>-80&&r.top<innerHeight+80&&r.right>-40&&r.left<innerWidth+40}
function curView(){var v=document.querySelectorAll('#app [id^="v-"]');for(var i=0;i<v.length;i++)if(!v[i].hidden&&v[i].offsetParent!==null)return v[i];return null}
function txt(el){return (el.textContent||'').replace(/[\d.,%+\-]+/g,'').replace(/\s+/g,' ').trim()}
function akey(el){var d=el.dataset,k=[];for(var x in d)if(!/^es/.test(x))k.push(x+'='+d[x]);return k.join('&')+'|'+txt(el)}
function keyOf(el){var d=el.dataset;for(var i=0;i<KA.length;i++)if(d[KA[i]])return KA[i]+':'+d[KA[i]];return ''}
function itemOk(el){var t=el.tagName;if(t==='BUTTON'){var br=el.getBoundingClientRect();if(br.height>=44&&br.width>=160)t='DIV'}var up=el.parentElement&&el.parentElement.closest(KEYED);if(up&&up.closest('#app [id^="v-"]')&&itemOk(up))return false;if(/^(BUTTON|A|INPUT|SELECT|OPTION|TEXTAREA|LABEL|svg|use|path|IMG|SPAN|SMALL|B|I)$/.test(t))return false;if(el.closest(OWN))return false;return true}
/* rekam keadaan sebelum perubahan */
function take(){var v=curView(),s={t:now(),sx:scrollX,sy:scrollY,view:v&&v.id,vh:v?v.offsetHeight:0,pills:{},items:{},dup:{},nums:{}},used=new Set();
 PS.forEach(function(p,pi){document.querySelectorAll(p.g).forEach(function(g,gi){if(g.closest(OWN)||!shown(g))return;if(p.k!=='ss'){if(used.has(g))return;used.add(g)}var on=g.querySelector(p.a);
  s.pills[pi+':'+(g.id||gi)]=on&&shown(on)?{r:on.getBoundingClientRect(),k:akey(on),par:on.parentElement,el:on}:null})});
 if(v){var n=0;v.querySelectorAll(KEYED).forEach(function(el){if(n>160||!itemOk(el))return;var k=keyOf(el);if(!k)return;var r=el.getBoundingClientRect();if(!r.width||!inView(r))return;
  if(s.items[k]){s.dup[k]=1;return}n++;var o={r:r,el:el};if(el.tagName==='TR'){o.tds=[].map.call(el.children,function(td){return td.getBoundingClientRect().width});var tb=el.closest('table');o.tw=tb?tb.getBoundingClientRect().width:r.width}s.items[k]=o});
  v.querySelectorAll('.kpi>b,.chip>span,.chip>small,.chip>b,.vcat button>span,.badge,.cnt').forEach(function(el){if(el.children.length||el.closest(OWN))return;var t=el.textContent.trim();if(!/^[+\-]?\d[\d.,]*%?$/.test(t))return;s.nums[numKey(el)]=t})}
 return s}
function numKey(el){var k=el.closest('.kpi');if(k){var sm=k.querySelector('small');return 'k:'+(sm?sm.textContent.trim():txt(k))}var b=el.closest('button,.chip')||el.parentElement;var g=el.closest('[id]');return (g?g.id:'')+':'+txt(b)}
function arm(){if(off())return;lastIn=now();if(busy)return;snap=take()}
['pointerdown','keydown'].forEach(function(t){document.addEventListener(t,function(e){if(e.target&&e.target.closest&&e.target.closest('#boot'))return;
 if(t==='pointerdown'){var b=e.target.closest&&e.target.closest('button,a,[role="button"],.chip,tr,[data-id]');if(b)lastBtn={r:b.getBoundingClientRect(),t:now(),el:b}}arm()},true)});
addEventListener('hashchange',function(){if(!snap||now()-snap.t>400)arm()},true);
addEventListener('scroll',function(){if(snap&&now()-lastIn>250)snap=null},{capture:true,passive:true});
addEventListener('resize',function(){snap=null});
var pend=false;
function schedule(){if(!snap||pend||off())return;if(now()-snap.t>3000){snap=null;return}pend=true;requestAnimationFrame(function(){pend=false;if(snap)run()})}
ready(function(){new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t.nodeType===1&&(t.classList.contains('es-pill')||t.closest&&t.closest('.es-gh')))continue;schedule();return}})
 .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-pressed','aria-selected','hidden']})});
/* letakkan elemen fixed tepat di kotak r, walau ada pembungkus yang menggeser */
function place(el,r){el.style.left='0px';el.style.top='0px';var z=el.getBoundingClientRect();el.style.left=(r.left-z.left)+'px';el.style.top=(r.top-z.top)+'px'}
function ghostOf(o,host){var el=o.el,g;if(el.tagName==='TR'){var tb=el.closest('table')||el.parentElement&&el.parentElement.parentElement;var t=document.createElement('table');
  var tbl=o.table;t.className=tbl||'';var body=document.createElement('tbody');var c=el.cloneNode(true);(o.tds||[]).forEach(function(w,i){if(c.children[i])c.children[i].style.width=w+'px'});body.appendChild(c);t.appendChild(body);
  Object.assign(t.style,{width:Math.min(o.tw||o.r.width,o.r.width+2)+'px',tableLayout:'fixed',margin:'0',background:'transparent',border:'0'});g=t}
 else{var w=document.createElement('div');if(o.pc)w.className=o.pc;var c2=el.cloneNode(true);Object.assign(w.style,{display:'block',width:o.r.width+'px',height:o.r.height+'px',padding:'0',margin:'0',border:'0',background:'none',boxShadow:'none',overflow:'visible',maxHeight:'none',minHeight:'0',gap:'0'});
  Object.assign(c2.style,{margin:'0',width:'100%',height:'100%',boxSizing:'border-box'});w.appendChild(c2);g=w}
 g.classList.add('es-gh');g.setAttribute('aria-hidden','true');g.inert=true;
 g.querySelectorAll('[name]').forEach(function(x){x.removeAttribute('name')});g.querySelectorAll('iframe,video,audio,object,embed').forEach(function(x){x.remove()});g.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});
 Object.assign(g.style,{position:'fixed',zIndex:'4',pointerEvents:'none',transformOrigin:'50% 50%'});host.appendChild(g);place(g,o.r);return g}
function run(){var s=snap,v=curView(),route=!!(v&&v.id!==s.view);snap=null;busy=true;var t0=now();if(!route&&v){var rel=hold(v,s.vh);if(rel)setTimeout(rel,560)}
 var dx0=s.sx-scrollX,dy0=s.sy-scrollY;
 try{
 /* pil aktif */
 PS.forEach(function(p,pi){document.querySelectorAll(p.g).forEach(function(g,gi){var k=pi+':'+(g.id||gi);if(!(k in s.pills))return;var o=s.pills[k];if(!o)return;var on=g.querySelector(p.a);
  if(!on||!shown(on)||on.closest(OWN))return;if(on===o.el&&on.classList.contains('es-pt'))return;var ak=akey(on);if(ak===o.k)return;if(p.same&&o.par!==on.parentElement)return;
  var tr=on.style.transition;on.style.transition='none';var cs=getComputedStyle(on);cs.backgroundColor;on.style.transition=tr;if((cs.backgroundColor==='rgba(0, 0, 0, 0)'||cs.backgroundColor==='transparent')&&cs.backgroundImage==='none')return;
  var n=on.getBoundingClientRect(),r=o.r;var ox=r.left+dx0,oy=r.top+dy0;if(Math.abs(ox-n.left)<2&&Math.abs(oy-n.top)<2)return;
  var host=on.parentElement;if(p.k==='sm')host=on.closest('.side');var pill=document.createElement('span');pill.className='es-pill';pill.setAttribute('aria-hidden','true');
  Object.assign(pill.style,{width:n.width+'px',height:n.height+'px',borderRadius:cs.borderRadius,background:cs.backgroundColor,backgroundImage:cs.backgroundImage,border:cs.borderTopWidth+' '+cs.borderTopStyle+' '+cs.borderTopColor,boxShadow:cs.boxShadow});
  var sib=[].filter.call(on.parentElement.children,function(x){return x!==on&&x.tagName===on.tagName})[0],under=false;
  if(sib){var sc_=getComputedStyle(sib);under=(sc_.backgroundColor==='rgba(0, 0, 0, 0)'||sc_.backgroundColor==='transparent')&&sc_.backgroundImage==='none'}
  host.appendChild(pill);place(pill,n);on.classList.add('es-pt');var lifted=[];if(under)[].forEach.call(host.children,function(x){if(x===pill)return;var ps=getComputedStyle(x).position;lifted.push([x,x.style.position,x.style.zIndex]);if(ps==='static')x.style.position='relative';if(getComputedStyle(x).zIndex==='auto')x.style.zIndex='1'});
  var a=pill.animate([{transform:'translate('+(ox-n.left)+'px,'+(oy-n.top)+'px)',width:r.width+'px',height:r.height+'px'},{transform:'none',width:n.width+'px',height:n.height+'px'}],{duration:p.k?300:(route?440:480),easing:p.k?MO_OUT:SPR});
  a.onfinish=a.oncancel=function(){on.classList.remove('es-pt');pill.remove();lifted.forEach(function(x){x[0].style.position=x[1];x[0].style.zIndex=x[2]})}})});
 if(!v)return;
 /* daftar */
 var seen={},enter=[],cnt=0;
 v.querySelectorAll(KEYED).forEach(function(el){if(cnt>200||!itemOk(el))return;var k=keyOf(el);if(!k||s.dup[k]||seen[k]===0)return;if(seen[k]){seen[k]=0;return}seen[k]=el;cnt++});
 Object.keys(seen).forEach(function(k){var el=seen[k];if(!el)return;var o=s.items[k];var n=el.getBoundingClientRect();if(!n.width||!inView(n))return;
  if(route||!o){enter.push(el);return}
  var dx=o.r.left+dx0-n.left,dy=o.r.top+dy0-n.top,sw=o.r.width/n.width,sh=o.r.height/n.height;
  if(Math.abs(dx)<1.5&&Math.abs(dy)<1.5)return;var sc=(Math.abs(sw-1)>.04||Math.abs(sh-1)>.04)&&el.tagName!=='TR'?' scale('+sw.toFixed(3)+','+sh.toFixed(3)+')':'';
  el.animate([{transform:'translate('+dx+'px,'+dy+'px)'+sc,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:520,easing:SPR})});
 enter.sort(function(a,b){var x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.top-y.top||x.left-y.left});
 var gone=0;if(!route){Object.keys(s.items).forEach(function(k){if(seen[k]!==undefined||s.dup[k]||gone>=10)return;var o=s.items[k];if(o.el.isConnected&&shown(o.el))return;var r={left:o.r.left+dx0,top:o.r.top+dy0,width:o.r.width,height:o.r.height,right:o.r.right+dx0,bottom:o.r.bottom+dy0};if(!inView(r))return;gone++;
  var tb=o.el.closest('table');o.table=tb?tb.className:'';var pc=o.el.parentElement;o.pc=pc?pc.className:'';o.r=r;var g=ghostOf(o,v);
  g.animate([{opacity:1,transform:'none',filter:'blur(0)'},{opacity:0,transform:o.el.tagName==='TR'?'translateX(-18px) scale(.98)':'scale(.94)',filter:'blur(2px)'}],{duration:220,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).onfinish=function(){g.remove()}})}
 var hadItems=Object.keys(s.items).length>0,ex=route?0:(gone||0);
 if(route||hadItems)enter.slice(0,16).forEach(function(el,i){el.animate([{opacity:0,transform:'translateY('+(route?10:14)+'px) scale(.985)'},{opacity:1,transform:'none'}],{duration:route?480:460,delay:(route?120:ex?110:0)+Math.min(i,12)*(route?32:38),easing:SPR,fill:'backwards'})});
 /* angka */
 v.querySelectorAll('.kpi>b,.chip>span,.chip>small,.chip>b,.vcat button>span,.badge,.cnt').forEach(function(el){if(el.children.length||el.closest(OWN))return;var t=el.textContent.trim();if(!/^[+\-]?\d[\d.,]*%?$/.test(t))return;
  var k=numKey(el),a=s.nums[k];if(a===undefined){if(route&&el.parentElement.classList.contains('kpi')&&/[1-9]/.test(t))rollStr(el,t.replace(/\d/g,'0'),t,120);return}if(a!==t)rollStr(el,a,t,0)});
 }finally{busy=false}
 /* perubahan susulan (data datang belakangan) dibandingkan dengan keadaan sesudah ini */
 if(now()-lastIn<2500)setTimeout(function(){if(!snap&&now()-lastIn<2500){snap=take();snap.t=lastIn}},560)}
function rollStr(el,a,b,delay){if(!el.isConnected)return;var A=a.split(''),B=b.split(''),off_=B.length-A.length;el.textContent='';el.classList.add('es-rn');el.setAttribute('aria-label',b);var cols=[];
 B.forEach(function(ch,i){if(!/\d/.test(ch)){var st=document.createElement('i');st.setAttribute('aria-hidden','true');st.textContent=ch;el.appendChild(st);return}
  var pa=A[i-off_],from=/\d/.test(pa||'')?+pa:0;var col=document.createElement('i');col.setAttribute('aria-hidden','true');for(var d=0;d<10;d++){var sp=document.createElement('span');sp.textContent=d;col.appendChild(sp)}
  col.style.transform='translateY('+(-from*1.2)+'em)';el.appendChild(col);cols.push([col,+ch,from])});
 void el.offsetWidth;cols.forEach(function(x,i){x[0].style.transition='transform '+(.55+i*.07)+'s cubic-bezier(.2,1.12,.4,1) '+(delay/1000)+'s';x[0].style.transform='translateY('+(-x[1]*1.2)+'em)'});
 var done=false,fin=function(){if(done)return;done=true;if(el.isConnected&&el.classList.contains('es-rn')){el.classList.remove('es-rn');el.removeAttribute('aria-label');el.textContent=b}};
 var ch_=cols.filter(function(x){return x[1]!==x[2]}),last=ch_.length?ch_[ch_.length-1][0]:null;if(!last){fin();return}if(last)last.addEventListener('transitionend',fin,{once:true});setTimeout(fin,delay+3000)}
/* dialog: tumbuh dari tombol yang diklik (morph), menutup dengan bayangan yang memudar */
var DP=HTMLDialogElement.prototype,oShow=DP.showModal,oClose=DP.close;
DP.showModal=function(){var r=oShow.apply(this,arguments);try{morphIn(this)}catch(e){}return r};
function morphIn(d){if(off()||!lastBtn||now()-lastBtn.t>900||innerWidth<=600)return;if(d.contains(lastBtn.el))return;var b=lastBtn.r;lastBtn=null;var n=d.getBoundingClientRect();if(!n.width||!b.width)return;
 var sx=Math.max(.2,Math.min(1,b.width/n.width)),sy=Math.max(.12,Math.min(1,b.height/n.height));var tx=(b.left+b.width/2)-(n.left+n.width/2),ty=(b.top+b.height/2)-(n.top+n.height/2);
 d.classList.add('es-mo');var a=d.animate([{transform:'translate('+tx+'px,'+ty+'px) scale('+sx+','+sy+')',opacity:0,borderRadius:'24px'},{opacity:1,offset:.35},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.9,.25,1.04)'});
 a.onfinish=a.oncancel=function(){d.classList.remove('es-mo')}}
function ghostDlg(d){if(off()||!d.open)return null;var r=d.getBoundingClientRect();if(!r.width)return null;var bd='';try{bd=getComputedStyle(d,'::backdrop').backgroundColor}catch(e){}var modal=d.matches(':modal');
 var g=d.cloneNode(true);g.removeAttribute('id');g.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});g.querySelectorAll('[name]').forEach(function(x){x.removeAttribute('name')});g.querySelectorAll('iframe,video,audio').forEach(function(x){x.remove()});
 g.removeAttribute('open');g.setAttribute('aria-hidden','true');g.inert=true;g.classList.add('es-gh');
 var w=document.createElement('div');w.className='es-gh';w.setAttribute('aria-hidden','true');Object.assign(w.style,{position:'fixed',inset:'0',zIndex:'2147482000',pointerEvents:'none',background:modal?bd:'transparent'});
 Object.assign(g.style,{display:'block',position:'fixed',margin:'0',inset:'auto',left:'0',top:'0',width:r.width+'px',height:r.height+'px',maxWidth:'none',maxHeight:'none',animation:'none',overflow:'hidden'});
 w.appendChild(g);document.body.appendChild(w);place(g,r);var sc=d.scrollTop;if(sc)g.scrollTop=sc;return {w:w,g:g}}
function fade(x){x.w.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease',fill:'forwards'});
 x.g.animate([{transform:'none',filter:'blur(0)'},{transform:'translateY(10px) scale(.96)',filter:'blur(3px)'}],{duration:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).onfinish=function(){x.w.remove()}}
/* dibuat sebelum dialog tertutup, di bawah lapisan dialog, supaya tidak ada satu frame kosong */
DP.close=function(){var x=null;try{x=ghostDlg(this)}catch(e){}var r=oClose.apply(this,arguments);if(x){if(this.open)x.w.remove();else fade(x)}return r};
function later(d){var x=null;try{x=ghostDlg(d)}catch(e){}if(x)setTimeout(function(){if(d.open)x.w.remove();else fade(x)},0)}
document.addEventListener('cancel',function(e){if(e.target.tagName==='DIALOG')later(e.target)},true);
document.addEventListener('submit',function(e){var f=e.target;if(f&&(f.method==='dialog'||(e.submitter&&e.submitter.formMethod==='dialog'))){var d=f.closest('dialog');if(d)later(d)}},true);
})();

})();

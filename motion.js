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
})();

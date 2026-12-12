(function(){var L=document.getElementById('landing');if(!L)return;var h=document.getElementById('xh');
if(h&&matchMedia('(pointer:fine)').matches)h.addEventListener('pointermove',function(e){var r=h.getBoundingClientRect();h.style.setProperty('--mx',(e.clientX-r.left)+'px');h.style.setProperty('--my',(e.clientY-r.top)+'px')});
L.querySelectorAll('.xt').forEach(function(t){t.addEventListener('pointermove',function(e){var r=t.getBoundingClientRect();t.style.setProperty('--tx',(e.clientX-r.left)+'px');t.style.setProperty('--ty',(e.clientY-r.top)+'px')})});
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function run(el){var to=+el.dataset.to,suf=el.dataset.suf||'',t0=null;if(rm){el.textContent=to.toLocaleString('id-ID')+suf;return}
function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1600),e=1-Math.pow(1-p,3);el.textContent=Math.round(to*e).toLocaleString('id-ID')+suf;if(p<1)requestAnimationFrame(f)}requestAnimationFrame(f)}
var c=L.querySelectorAll('[data-to]');if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){run(e.target);io.unobserve(e.target)}})},{threshold:.4});c.forEach(function(x){io.observe(x)})}else c.forEach(run)})();

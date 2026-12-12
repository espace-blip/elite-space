const eid=x=>encodeURIComponent(String(x??'')).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
/* Foto pratinjau cadangan tanpa handler inline (aman untuk Content-Security-Policy) */
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.dataset.fb){const u=t.dataset.fb;delete t.dataset.fb;t.src=u}},true);
(()=>{const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let L=(()=>{try{return localStorage.getItem('appr-lang')||((navigator.language||'').startsWith('id')?'id':'en')}catch(e){return 'id'}})();
const T={id:{title:'Tinjau konten',name:'Nama Anda',namePh:'Tulis nama Anda',all:'Setujui semua yang menunggu',ok:'Setuju',rev:'Minta revisi',send:'Kirim revisi',cancel:'Batal',note:'Apa yang perlu diperbaiki?',approved:'Disetujui',revision:'Minta revisi',waiting:'Menunggu',more:'Lihat caption lengkap',script:'Lihat naskah',less:'Tutup caption',nofile:'Belum ada file',open:'Buka',video:'Video',play:'Putar video',bad:'Link tidak valid atau sudah kedaluwarsa',badP:'Minta link baru ke tim yang mengirimkannya.',empty:'Belum ada konten di periode ini.',needName:'Tulis nama Anda dulu',saved:'Terima kasih, tanggapan tersimpan',err:'Gagal menyimpan. Coba lagi.',by:'oleh',valid:'Link berlaku sampai',change:'Ubah',slides:'slide',M:['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],D:['Min','Sen','Sel','Rab','Kam','Jum','Sab'],ST:{script:'Scripting',take:'Take konten',edit:'Editing',jadwal:'Terjadwal',pub:'Terbit'}},
 en:{title:'Content review',name:'Your name',namePh:'Type your name',all:'Approve all pending',ok:'Approve',rev:'Request revision',send:'Send revision',cancel:'Cancel',note:'What needs to change?',approved:'Approved',revision:'Revision requested',waiting:'Pending',more:'Show full caption',script:'Show script',less:'Hide caption',nofile:'No file yet',open:'Open',video:'Video',play:'Play video',bad:'This link is invalid or has expired',badP:'Ask the team that sent it for a new link.',empty:'No posts in this period yet.',needName:'Please type your name first',saved:'Thank you, your response is saved',err:'Could not save. Please try again.',by:'by',valid:'Link valid until',change:'Change',slides:'slides',M:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],D:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ST:{script:'Scripting',take:'Shooting',edit:'Editing',jadwal:'Scheduled',pub:'Published'}}};
const t=k=>T[L][k];const PF={ig:['IG','#d62976'],tt:['TT','#111111'],yt:['YT','#e62117'],fb:['FB','#1877f2'],x:['X','#3a3a3a'],th:['TH','#5b5b5b']};
const fD=s=>{const d=new Date(s+'T00:00');return isNaN(d)?'':t('D')[d.getDay()]+', '+d.getDate()+' '+t('M')[d.getMonth()]};
const toast=m=>{const x=$('toast');x.textContent=m;x.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>x.classList.remove('show'),2400)};
const CFG=window.PLANNER_CONFIG||{};const sb=window.supabase&&CFG.SUPABASE_URL?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}}):null;
const tok=location.hash.slice(1).replace(/[^a-f0-9]/gi,'');let D=null,openRev=null;
let who=(()=>{try{return localStorage.getItem('appr-name')||''}catch(e){return ''}})();
const thumb=f=>'https://drive.google.com/thumbnail?id='+eid(f.id)+'&sz=w800';
const view=f=>/^https:\/\/drive\.google\.com\//.test(f.link||'')?f.link:'https://drive.google.com/file/d/'+eid(f.id)+'/view';
function render(){document.documentElement.lang=L;{const lb=$('lb');if(lb)lb.setAttribute('aria-label',L==='en'?'Preview':'Pratinjau')}$('lang').textContent=L==='en'?'ID':'EN';document.title=t('title')+' · Elite Space planner';
 if(!D){$('hT').textContent=t('title');$('hS').textContent='';$('main').innerHTML=`<div class="msg"><h2>${t('bad')}</h2><p>${t('badP')}</p></div>`;return}
 if(D.kit&&/^#[0-9a-f]{6}$/i.test(D.kit.color||''))document.documentElement.style.setProperty('--c',D.kit.color);
 if(D.kit&&/^data:image\/(png|jpeg);base64,/.test(D.kit.logo||''))$('lg').innerHTML=`<img src="${esc(D.kit.logo)}" alt="">`;
 $('hT').textContent=D.title||(t('title')+' · '+D.brand);$('hS').textContent=`${D.workspace?D.workspace+' · ':''}${fD(D.start)} – ${fD(D.end)}`;
 const P=D.posts;const n={ok:0,rev:0,w:0};P.forEach(p=>{const s=p.appr&&p.appr.s;if(s==='ok')n.ok++;else if(s==='rev')n.rev++;else n.w++});const ex=new Date(D.expires);
 $('main').innerHTML=`<div class="bar"><label>${t('name')}<input id="who" value="${esc(who)}" placeholder="${t('namePh')}" maxlength="60" autocomplete="name"></label><div class="stats"><span>${P.length} ${L==='en'?'posts':'konten'}</span><span style="color:var(--ok)">✓ ${n.ok}</span><span style="color:var(--rev)">✎ ${n.rev}</span><span>${t('waiting')} ${n.w}</span></div>${n.w?`<button class="btn ok" id="all">${t('all')}</button>`:''}</div>
 ${P.length?`<div class="grid">${P.map(card).join('')}</div>`:`<div class="msg"><h2>${t('empty')}</h2></div>`}`;
 $('ft').textContent=`Elite Space planner · ${t('valid')} ${ex.getDate()} ${t('M')[ex.getMonth()]} ${ex.getFullYear()}`;
 $('who').oninput=e=>{who=e.target.value.trim();try{localStorage.setItem('appr-name',who)}catch(x){}};if(openRev){const ta=document.querySelector(`[data-revta="${CSS.escape(openRev)}"]`);if(ta)ta.focus()}}
function card(p){const pf=PF[p.pf]||PF.ig,a=p.appr||{},F=Array.isArray(p.files)?p.files:[];const img=F.filter(f=>/^image\//.test(f.mime||''));
 const media=F.length?F.map((f,i)=>{const vid=/^video/.test(f.mime||'');return `<button type="button" data-lb="${esc(p.id)}" data-i="${i}" style="background-image:url('${esc(thumb(f))}')" aria-label="${esc((vid?t('play')+': ':'')+(f.name||''))}">${vid?`<span class="play"><svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg></span><span>${t('video')}</span>`:F.length>1?`<span>${i+1}/${F.length}</span>`:''}</button>`}).join(''):`<div class="none">${t('nofile')}</div>`;
 const st=a.s==='ok'?`<div class="status ok">✓ ${t('approved')} ${a.by?`${t('by')} ${esc(a.by)}`:''}</div>`:a.s==='rev'?`<div class="status rev">✎ ${t('revision')} ${a.by?`${t('by')} ${esc(a.by)}`:''}${a.note?`<p>${esc(a.note)}</p>`:''}</div>`:'';
 const rv=openRev===p.id;
 return `<article class="card ${a.s||''}"><div class="media">${media}</div><div class="body"><div class="meta">${(Array.isArray(p.pfs)&&p.pfs.length?p.pfs:[p.pf]).map(k=>PF[k]||PF.ig).map(x=>`<span class="pf" style="background:${x[1]}">${x[0]}</span>`).join('')}${fD(p.date)} · ${esc(p.time||'')} · ${esc((t('ST')[p.st])||p.st||'')}${img.length>1?` · ${img.length} ${t('slides')}`:''}</div><h2>${esc(p.title)}</h2>${(p.acc||p.fmt||p.pil)?`<div class="meta">${esc([p.acc,{reels:'Reels',poster:'Poster',carousel:'Carousel'}[p.fmt],p.pil].filter(Boolean).join(' · '))}</div>`:''}
 ${p.cap?`<div class="cap" id="cap-${esc(p.id)}">${esc(p.cap)}</div>${p.cap.length>220||p.cap.split('\n').length>5?`<button class="more" data-more="${esc(p.id)}">${t('more')}</button>`:''}`:''}${p.scr?`<details class="scr"><summary>${t('script')}</summary><div>${esc(p.scr)}</div></details>`:''}${st}</div>
 ${rv?`<div class="revbox"><textarea data-revta="${esc(p.id)}" placeholder="${t('note')}" maxlength="1000">${esc(a.s==='rev'?a.note||'':'')}</textarea><div class="acts" style="padding:0"><button class="btn ghost" data-cancel>${t('cancel')}</button><button class="btn" style="background:var(--rev)" data-send="${esc(p.id)}">${t('send')}</button></div></div>`
 :`<div class="acts"><button class="btn ok" data-ok="${esc(p.id)}"${a.s==='ok'?' disabled':''}>✓ ${t('ok')}</button><button class="btn rev" data-rev="${esc(p.id)}">✎ ${t('rev')}</button></div>`}</article>`}
/* Preview foto & video langsung di halaman ini (file tetap di Google Drive) */
let LB=null;
function lbShow(){const {F,i}=LB;const f=F[i];const vid=/^video/.test(f.mime||'');$('lbNm').textContent=f.name||'';$('lbDrv').href=view(f);
 $('lbS').innerHTML=(vid?`<iframe src="https://drive.google.com/file/d/${eid(f.id)}/preview" allow="autoplay; fullscreen; encrypted-media" allowfullscreen title="${esc(f.name||t('video'))}"></iframe>`
  :`<img src="https://drive.google.com/thumbnail?id=${eid(f.id)}&sz=w2000" alt="${esc(f.name||'')}" data-fb="${esc(thumb(f))}">`)+(F.length>1?`<button type="button" class="lbn p" data-lbgo="-1" aria-label="Sebelumnya">‹</button><button type="button" class="lbn n" data-lbgo="1" aria-label="Berikutnya">›</button>`:'');
 $('lbC').textContent=F.length>1?`${i+1} / ${F.length}`:''}
function lbOpen(pid,i){const p=D&&D.posts.find(x=>x.id===pid);if(!p||!Array.isArray(p.files)||!p.files[i])return;LB={F:p.files,i};$('lb').hidden=false;document.body.style.overflow='hidden';lbShow();$('lbX').focus()}
function lbClose(){if(!LB)return;LB=null;$('lb').hidden=true;$('lbS').innerHTML='';document.body.style.overflow=''}
function lbGo(d){if(!LB)return;LB.i=(LB.i+d+LB.F.length)%LB.F.length;lbShow()}
$('lbX').onclick=lbClose;$('lb').addEventListener('click',e=>{const g=e.target.closest('[data-lbgo]');if(g){lbGo(+g.dataset.lbgo);return}if(e.target===$('lbS')||e.target===$('lb'))lbClose()});
document.addEventListener('keydown',e=>{if(!LB)return;if(e.key==='Escape')lbClose();else if(e.key==='ArrowRight')lbGo(1);else if(e.key==='ArrowLeft')lbGo(-1)});
{let x0=null;$('lbS').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});$('lbS').addEventListener('touchend',e=>{if(x0==null||!LB)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50&&LB.F.length>1&&!/^video/.test(LB.F[LB.i].mime||''))lbGo(dx<0?1:-1)},{passive:true})}
async function respond(id,s,note){if(!who){toast(t('needName'));const w=$('who');if(w)w.focus();return false}
 const {data,error}=await sb.rpc('approval_respond',{p_token:tok,p_post:id,p_status:s,p_note:note||'',p_name:who});if(error){toast(t('err'));return false}
 const p=D.posts.find(x=>x.id===id);if(p)p.appr=data;return true}
document.addEventListener('click',async e=>{const lbb=e.target.closest('[data-lb]');if(lbb){lbOpen(lbb.dataset.lb,+lbb.dataset.i);return}const ok=e.target.closest('[data-ok]'),rv=e.target.closest('[data-rev]'),sd=e.target.closest('[data-send]'),mo=e.target.closest('[data-more]');
 if(e.target.closest('#lang')){L=L==='en'?'id':'en';try{localStorage.setItem('appr-lang',L)}catch(x){}render();return}
 if(mo){const c=$('cap-'+mo.dataset.more);const o=c.classList.toggle('open');mo.textContent=o?t('less'):t('more');return}
 if(ok){ok.disabled=true;if(await respond(ok.dataset.ok,'ok')){toast(t('saved'));render()}else ok.disabled=false;return}
 if(rv){if(!who){toast(t('needName'));$('who').focus();return}openRev=rv.dataset.rev;render();return}
 if(e.target.closest('[data-cancel]')){openRev=null;render();return}
 if(sd){const ta=document.querySelector(`[data-revta="${CSS.escape(sd.dataset.send)}"]`);const note=(ta&&ta.value||'').trim();if(!note){ta&&ta.focus();return}sd.disabled=true;if(await respond(sd.dataset.send,'rev',note)){openRev=null;toast(t('saved'));render()}else sd.disabled=false;return}
 if(e.target.closest('#all')){if(!who){toast(t('needName'));$('who').focus();return}const b=e.target.closest('#all');b.disabled=true;for(const p of D.posts.filter(p=>!(p.appr&&p.appr.s)))await respond(p.id,'ok');toast(t('saved'));render()}});
async function load(){$('ldT').textContent=L==='en'?'Loading…':'Memuat…';if(!sb||!tok){D=null;render();return}
 const {data,error}=await sb.rpc('approval_get',{p_token:tok});D=error?null:data;if(D&&!Array.isArray(D.posts))D.posts=[];render()}
load();window.addEventListener('hashchange',()=>location.reload());
})();

(()=>{const $=i=>document.getElementById(i);const CFG=window.PLANNER_CONFIG||{};
const URLK=CFG.SUPABASE_URL||window.SUPABASE_URL,KEY=CFG.SUPABASE_ANON_KEY||window.SUPABASE_ANON_KEY;
const code=(decodeURIComponent((location.hash||'').replace(/^#\/?/,'')).trim()||new URLSearchParams(location.search).get('c')||'').toLowerCase();
const msg=t=>{$('msg').textContent=t||''};const sb=window.supabase.createClient(URLK,KEY,{auth:{persistSession:true,storageKey:'es-guest'}});
let CAMERR=null,me=null,room=null,local=null,chan=null,pcs=new Map(),mic=true,cam=true,t0=0,tmr=null,poll=null,rpoll=null,wd=null,ICE=null,pend=new Map(),early=new Map(),msgs=[],after=0,unread=0,chatOn=false,waiting=false,entAt=0,rMic=true;
const fail=(t,s)=>{$('ttl').textContent=t;$('sub').textContent=s||'';$('form').hidden=true};
async function init(){if(!code)return fail('Link tidak valid','Minta link baru ke recruiter.');
 if(!URLK||!KEY)return fail('Konfigurasi belum diisi');
 let {data:{session}}=await sb.auth.getSession();if(!session){const r=await sb.auth.signInAnonymously();if(r.error)return fail('Tidak bisa masuk','Coba lagi sebentar lagi. ('+(r.error.message||'')+')');session=r.data.session}
 me=session.user.id;const {data,error}=await sb.rpc('screening_info',{p_code:code});
 if(error||!data)return fail('Link tidak valid','Minta link baru ke recruiter.');
 if(!data.ok)return fail(data.reason==='closed'?'Sesi sudah ditutup':'Link tidak ditemukan','Hubungi recruiter Elite untuk link yang baru.');
 $('ttl').textContent='Sesi screening, '+data.candidate;$('sub').textContent=data.scheduled_at?'Jadwal: '+new Date(data.scheduled_at).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short'}):'Isi namamu lalu minta masuk. Recruiter akan menerima kamu.';
 $('nm').value=data.candidate||'';$('form').hidden=false;chk()}
const chk=()=>{$('go').disabled=!($('nm').value.trim()&&$('cs').checked)};$('nm').oninput=chk;$('cs').onchange=chk;
$('go').onclick=async()=>{$('go').disabled=true;msg('');
 let camErr=null;const AC={echoCancellation:true,noiseSuppression:true,autoGainControl:true};
 /* kamera dicoba beberapa cara (kualitas tinggi, biasa, apa saja); kalau tetap gagal, masuk dengan suara saja dan kamera bisa dicoba lagi */
 for(const v of [{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}},{facingMode:'user'},true]){try{local=await navigator.mediaDevices.getUserMedia({audio:AC,video:v});break}catch(e){camErr=e;if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))break}}
 if(!local){try{local=await navigator.mediaDevices.getUserMedia({audio:AC})}catch(e2){msg('Izinkan akses mikrofon dan kamera di browser, lalu coba lagi.');$('go').disabled=false;return}
  try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});local.addTrack(s.getVideoTracks()[0]);camErr=null}catch(e){camErr=e}}
 cam=!!local.getVideoTracks().length;CAMERR=cam?null:(camErr&&camErr.name||'none');if(cam)vidWatch(local.getVideoTracks()[0]);
 const {data,error}=await sb.rpc('screening_join',{p_code:code,p_name:$('nm').value.trim(),p_consent:true});
 if(error){msg('Gagal meminta masuk. Coba lagi.');$('go').disabled=false;return}
 $('form').hidden=true;waitLoop(data);if(!cam)camNote(camErr,true)};
/* Kamera belum menyala: kandidat diberi tahu alasannya dan tombol untuk mencoba lagi; recruiter dapat pesan otomatis supaya tahu. */
function camWhy(e){const n=e&&e.name;return n==='NotAllowedError'||n==='SecurityError'?'izin kamera ditolak di browser':n==='NotReadableError'||n==='AbortError'||n==='TrackStartError'?'kamera sedang dipakai aplikasi lain':n==='NotFoundError'||n==='OverconstrainedError'||n==='DevicesNotFoundError'?'kamera tidak ditemukan di perangkat ini':'kamera tidak bisa dibuka'}
function camNote(e,tellHost){const why=camWhy(e);const fix=e&&(e.name==='NotAllowedError'||e.name==='SecurityError')?' Buka pengaturan situs di browser, izinkan Kamera, lalu ketuk Nyalakan kamera.':e&&(e.name==='NotReadableError'||e.name==='AbortError')?' Tutup aplikasi lain yang memakai kamera (WhatsApp, Zoom, dll), lalu ketuk Nyalakan kamera.':' Ketuk Nyalakan kamera untuk mencoba lagi.';
 addMsg('Elite','Kamera kamu belum menyala ('+why+'). Recruiter tetap bisa mendengar suaramu.'+fix,Date.now(),false);camBtn(true);
 if(tellHost)sb.rpc('screening_chat_send',{p_code:code,p_body:'(Pesan otomatis) Kamera kandidat belum menyala: '+why+'.'}).then(r=>{if(r&&!r.error)after=Math.max(after,Number(r.data)||0)},()=>{})}
function camBtn(on){let b=$('camre');if(!on){if(b)b.remove();return}if(b||room)return;b=document.createElement('button');b.type='button';b.id='camre';b.className='pri';b.textContent='Nyalakan kamera';b.style.marginTop='14px';b.onclick=()=>camOn();$('sub').insertAdjacentElement('afterend',b)}
/* Nyalakan atau ambil ulang kamera tanpa keluar dari sesi: kamera baru langsung dikirim ke recruiter. */
let camBusy=false;
async function camOn(quiet){if(camBusy||!local)return;camBusy=true;try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}}}).catch(()=>navigator.mediaDevices.getUserMedia({video:true}));const n=s.getVideoTracks()[0];
  for(const o of local.getVideoTracks()){try{o.stop()}catch(e){}local.removeTrack(o)}local.addTrack(n);vidWatch(n);cam=true;n.enabled=true;$('bc').classList.remove('off');camBtn(false);
  if(waiting){$('pvv').srcObject=local;$('pv').classList.add('on')}if(room){$('sv').hidden=false;ltApply();send({t:'state',cam:true,mic})}
  if(!quiet)addMsg('Elite','Kamera sudah menyala.',Date.now(),false)}
 catch(e){diag('cam_err',{e:e&&e.name});if(!quiet)camNote(e,false)}finally{camBusy=false}}
function vidWatch(v){if(!v||v._w)return;v._w=1;v.addEventListener('ended',()=>{if(!local||!local.getVideoTracks().includes(v)||!cam)return;if(document.hidden)return;setTimeout(()=>{if(local&&(waiting||room)&&cam)camOn(true)},500)})}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!local||!cam||!(waiting||room))return;const v=local.getVideoTracks()[0];if(!v||v.readyState==='ended')camOn(true)});
function waitLoop(d){waiting=true;$('ttl').textContent='Tunggu sebentar, recruiter akan segera menerima kamu';$('sub').innerHTML='Kamu ada di ruang tunggu. Jangan tutup halaman ini <span class="dots">…</span>';
 if(local&&local.getVideoTracks().length){$('pvv').srcObject=local;$('pv').classList.add('on')}$('wchat').classList.add('on');
 const step=async d=>{if(!d)return;if(d.status==='admitted'){clearInterval(poll);waiting=false;$('pv').classList.remove('on');$('wchat').classList.remove('on');return enter(d.call_id)}
  if(d.status==='denied'){clearInterval(poll);waitEnd();$('ttl').textContent='Kamu dikeluarkan dari ruang tunggu';$('sub').textContent='Recruiter belum bisa menerima kamu. Hubungi recruiter lewat WhatsApp.';stopMedia()}
  if(d.status==='closed'){clearInterval(poll);waitEnd();$('ttl').textContent='Sesi sudah ditutup';$('sub').textContent='';stopMedia()}
  if(d.status==='waiting'&&d.reason==='notstarted')$('sub').textContent='Recruiter belum membuka ruangan. Halaman ini akan masuk otomatis.'};
 poll=setInterval(async()=>{if(!waiting){clearInterval(poll);return}const r=await sb.rpc('screening_poll',{p_code:code});if(!r.error&&waiting)step(r.data);if(waiting)pullChat()},2500);step(d);pullChat()}
function waitEnd(){waiting=false;$('pv').classList.remove('on');$('wchat').classList.remove('on');$('chat').hidden=true}
/* chat dengan recruiter: di ruang tunggu lewat server, di dalam ruangan langsung lewat panggilan */
async function pullChat(){const r=await sb.rpc('screening_chat',{p_code:code,p_after:after});if(r.error||!Array.isArray(r.data))return;for(const m of r.data){after=Math.max(after,m.id);if(m.mine)continue;addMsg(m.host?'Recruiter':m.name,m.body,Date.parse(m.at),false)}}
function addMsg(who,text,at,mine){msgs.push({who,text:String(text).slice(0,500),at:at||Date.now(),mine});if(!chatOn&&!mine){unread++;bubble(who,text)}drawChat()}
function drawChat(){const L=$('cl');L.innerHTML=msgs.length?msgs.map(m=>`<div class="cm${m.mine?' me':''}">${m.mine?'':`<small>${esc(m.who)}</small>`}<p>${esc(m.text)}</p><time>${new Date(m.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</time></div>`).join(''):'<p class="ce">Kirim pesan ke recruiter di sini, misalnya kalau ada kendala suara atau kamera.</p>';L.scrollTop=L.scrollHeight;
 for(const id of ['wnb','rnb']){const b=$(id);b.hidden=!unread;b.textContent=unread>9?'9+':String(unread)}}
function bubble(who,text){const b=document.createElement('div');b.className='bub';b.innerHTML=`<b>${esc(who)}</b>${esc(String(text).slice(0,120))}`;document.body.appendChild(b);setTimeout(()=>b.classList.add('out'),3600);setTimeout(()=>b.remove(),4000)}
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function openChat(on){chatOn=on;$('chat').hidden=!on;if(on){unread=0;drawChat();if(matchMedia('(pointer:fine)').matches)setTimeout(()=>$('ci').focus(),50)}}
$('wchat').onclick=()=>openChat(true);$('bch').onclick=()=>openChat(!chatOn);$('cx').onclick=()=>openChat(false);
$('cf').onsubmit=async e=>{e.preventDefault();const t=$('ci').value.trim();if(!t)return;$('ci').value='';const at=Date.now();
 if(room&&chan){chan.send({type:'broadcast',event:'sig',payload:{t:'msg',text:t,at,from:me}});addMsg('',t,at,true);return}
 const r=await sb.rpc('screening_chat_send',{p_code:code,p_body:t});if(r.error){$('ci').value=t;bubble('Pesan belum terkirim','Coba lagi sebentar lagi.');return}after=Math.max(after,Number(r.data)||0);addMsg('',t,at,true)};
drawChat();
function stopMedia(){if(local)local.getTracks().forEach(t=>t.stop())}
/* Catatan teknis sesi (untuk mencari penyebab kalau screening bermasalah): status sambungan, jalur (langsung/relay), dan jumlah paket suara/video. Tanpa isi percakapan. */
function diag(ev,data){const id=room;if(!id)return;try{sb.rpc('scr_log',{p_call:id,p_role:'cand',p_ev:ev,p_data:data||{},p_ua:navigator.userAgent.slice(0,200)}).then(()=>{},()=>{})}catch(e){}}
async function pathInfo(pc){const o={};try{const S=await pc.getStats();let pair=null;S.forEach(r=>{if(r.type==='transport'&&r.selectedCandidatePairId)pair=S.get(r.selectedCandidatePairId)||pair});if(!pair)S.forEach(r=>{if(r.type==='candidate-pair'&&(r.selected||r.nominated&&r.state==='succeeded')&&!pair)pair=r});
 if(pair){const l=S.get(pair.localCandidateId),m=S.get(pair.remoteCandidateId);o.lt=l&&l.candidateType;o.lp=l&&(l.relayProtocol||l.protocol);o.rt=m&&m.candidateType;if(pair.currentRoundTripTime!=null)o.rtt=Math.round(pair.currentRoundTripTime*1000)}
 S.forEach(r=>{if(r.type==='inbound-rtp'&&!r.isRemote){o['in_'+r.kind]=(o['in_'+r.kind]||0)+(r.packetsReceived||0);o['lost_'+r.kind]=(o['lost_'+r.kind]||0)+(r.packetsLost||0);if(r.kind==='video'){o.fdec=(o.fdec||0)+(r.framesDecoded||0);if(r.frameWidth)o.vw=r.frameWidth}}
  if(r.type==='outbound-rtp'&&!r.isRemote){o['out_'+r.kind]=(o['out_'+r.kind]||0)+(r.packetsSent||0);if(r.kind==='video'){o.fsent=(o.fsent||0)+(r.framesSent||0);if(r.frameWidth)o.ow=r.frameWidth;if(r.qualityLimitationReason&&r.qualityLimitationReason!=='none')o.ql=r.qualityLimitationReason}}})}catch(e){o.err=String(e).slice(0,80)}return o}
async function ice(){if(ICE&&Date.now()-ICE.t<36e5)return ICE.list;let list=[{urls:['stun:stun.cloudflare.com:3478']}];try{const {data:{session}}=await sb.auth.getSession();const r=await fetch(URLK.replace(/\/$/,'')+'/functions/v1/turn-cred',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token,apikey:KEY},body:'{}'});const j=await r.json();if(Array.isArray(j.iceServers)&&j.iceServers.length)list=j.iceServers;if(j.turn)ICE={t:Date.now(),list}}catch(e){}return list}
async function enter(id){if(room)return;clearInterval(poll);room=id;micWatch();$('c1').hidden=true;$('room').hidden=false;$('pvv').srcObject=null;$('sv').srcObject=local;ltApply();$('sv').hidden=!(cam&&local.getVideoTracks().length);$('sv').play().catch(()=>{});$('wait').textContent='Menghubungkan ke recruiter…';$('wait').hidden=false;
  diag('join',{cam:!!(cam&&local.getVideoTracks().length),mic:!!local.getAudioTracks().length,camErr:CAMERR,lt:ltOn(),w:screen.width,h:screen.height});
  join(id);
 wd=setInterval(watch,3000);
 rpoll=setInterval(async()=>{const r=await sb.rpc('screening_poll',{p_code:code});const d=r.data;if(!d||room!==id)return;if(d.status==='closed')leave('Sesi sudah selesai.');else if(d.status==='denied')leave('Recruiter mengeluarkan kamu dari sesi.');else if(d.status==='admitted'&&d.call_id&&d.call_id!==id)move(d.call_id);else if(d.status==='waiting'&&!live())wait('Recruiter belum membuka ruangan. Kamu akan tersambung otomatis.')},5000)}
function join(id){entAt=Date.now();const ch=sb.channel('call:'+id,{config:{private:true,broadcast:{self:false},presence:{key:me}}});chan=ch;
 ch.on('broadcast',{event:'sig'},({payload:p})=>{if(!p||p.to&&p.to!==me)return;sig(p)});ch.on('presence',{event:'sync'},()=>{if(chan===ch)presence()});
 ch.subscribe(async st=>{if(chan!==ch)return;if(st==='SUBSCRIBED')await ch.track({at:Date.now(),name:$('nm').value.trim()});else if((st==='CHANNEL_ERROR'||st==='TIMED_OUT')&&room===id&&!live())setTimeout(()=>{if(chan===ch&&room===id&&!live())resub()},3000)})}
/* Saluran sinyal dibuat ulang (tanpa keluar dari ruangan) kalau recruiter tidak terlihat atau saluran gagal tersambung. */
function resub(){if(!room)return;const id=room;try{chan&&chan.untrack()}catch(e){}try{chan&&sb.removeChannel(chan)}catch(e){}chan=null;for(const P of pcs.values())try{P.pc.close()}catch(e){}pcs.clear();pend.clear();early.clear();join(id)}
/* Suara recruiter diputar lewat elemen audio tersendiri. Kalau browser menahan suara, muncul tombol untuk menyalakannya. */
function playA(){const a=$('ra');if(!a||!a.srcObject||!room)return;a.muted=false;a.volume=1;a.play().then(()=>{$('snd').hidden=true}).catch(()=>{$('snd').hidden=false});setTimeout(()=>{if(room&&a.srcObject&&a.paused&&a.srcObject.getAudioTracks().length)$('snd').hidden=false},1500)}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(!room)return;const a=$('ra');if(a.srcObject&&a.paused)playA();const v=$('rv');if(v.srcObject&&v.paused)v.play().catch(()=>{})},{passive:true}));
$('snd').onclick=playA;
/* Mikrofon kamu: kalau terputus (dicabut, dipakai aplikasi lain) diambil lagi otomatis; kalau tidak menangkap suara, diberi tahu. */
function micWatch(){const a=local&&local.getAudioTracks()[0];if(!a||a._w)return;a._w=1;
 a.addEventListener('ended',async()=>{if(!local)return;try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});const n=s.getAudioTracks()[0];n.enabled=mic;try{local.removeTrack(a)}catch(e){}local.addTrack(n);
  for(const P of pcs.values())for(const tr of P.pc.getTransceivers()){const k=tr.receiver.track&&tr.receiver.track.kind;if(tr.sender.track===a||(!tr.sender.track&&k==='audio'))await tr.sender.replaceTrack(n).catch(()=>{})}micWatch();bubble('Elite','Mikrofon tersambung lagi.')}
  catch(e){bubble('Elite','Mikrofon terputus. Izinkan mikrofon lalu muat ulang halaman ini.')}});
 a.addEventListener('mute',()=>setTimeout(()=>{if(a.muted&&a.readyState==='live'&&room)bubble('Elite','Mikrofon kamu tidak menangkap suara. Tutup aplikasi lain yang memakai mikrofon (WhatsApp, Zoom, dll).')},3000))}
/* Kalau sudah tersambung tapi suara tidak mengalir, sambungan diperbaiki otomatis. */
const HEAL=new Map();
async function audioHeal(u,P){if(!P.cAt||Date.now()-P.cAt<8000||P.healAt&&Date.now()-P.healAt<20000)return;const a=local&&local.getAudioTracks()[0];
 for(const tr of P.pc.getTransceivers()){const k=tr.receiver.track&&tr.receiver.track.kind;if(k==='audio'&&!tr.sender.track&&a&&a.readyState==='live'){await tr.sender.replaceTrack(a).catch(()=>{})}}
 let rx=-1;try{(await P.pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='audio')rx=Math.max(rx,r.packetsReceived||0)})}catch(e){return}
 if(rx>0)return;const hn=HEAL.get(u)||0;if(hn>=2)return;HEAL.set(u,hn+1);P.healAt=Date.now();diag('heal',{n:hn+1});if(me<u){reset(u);peer(u,true)}else send({t:'hi',to:u,heal:true})}
function drop(){clearInterval(rpoll);clearInterval(wd);try{chan&&chan.untrack()}catch(e){}try{chan&&sb.removeChannel(chan)}catch(e){}chan=null;for(const P of pcs.values())try{P.pc.close()}catch(e){}pcs.clear();pend.clear();early.clear()}
function move(id){drop();room=null;enter(id)}
const fp=d=>(String(d&&d.sdp||'').match(/a=fingerprint:\S+ (\S+)/)||[])[1]||'';
function reset(u){const P=pcs.get(u);if(P){try{P.pc.close()}catch(e){}pcs.delete(u)}}
/* Kalau belum tersambung beberapa detik, sambungan dibuat ulang (atau recruiter diminta mengirim ulang tawaran). */
function watch(){if(!room||!chan)return;const st=chan.presenceState();if(!live()&&!Object.keys(st).some(k=>k!==me)&&Date.now()-entAt>20000){resub();return}for(const u of Object.keys(st)){if(u===me||pend.has(u))continue;const P=pcs.get(u);if(P&&P.pc.connectionState==='connected'){audioHeal(u,P);continue}if(P&&Date.now()-P.at<(P.pc.connectionState==='disconnected'?15000:9000))continue;
 diag('retry',{st:P?P.pc.connectionState:'none',off:me<u});if(me<u){reset(u);peer(u,true)}else{if(P)P.at=Date.now();else peer(u,false);send({t:'hi',to:u})}}}
/* Filter wajah dan latar virtual untuk video yang DIKIRIM (mirip "touch up" dan "virtual background" di Zoom): kamera digambar ulang lewat GPU (WebGL).
   Filter wajah: kulit dan bintik noise dihaluskan tipis tanpa mengaburkan tepi, bagian gelap diangkat, warna sedikit dihidupkan.
   Latar: orang dipisahkan dari latar oleh model MediaPipe "selfie segmenter" yang berjalan di worker (bukan di halaman), memakai gambar kecil
   dan sekitar 10-15 kali per detik; hasilnya dipakai ulang di sela-sela gambar. Model hanya dimuat saat latar dipakai.
   o = {lt: filter wajah nyala?, bg: null | 'blur' | gambar/canvas, onBgErr}. set(o) mengganti pilihan tanpa membuat ulang.
   Saat latar nyala, hasil dibatasi 1280 px (HP 960 px) dan filter wajah memakai versi ringan. Mengembalikan null kalau browser tidak mendukung.
   Kalau perangkat terlalu lambat (gambar hasil di bawah 15 per detik selama 4 detik), onSlow dipanggil supaya kamera asli dipakai lagi. */
let MP_W=null,MP_RDY=null,MP_CB=null,MP_TS=0;
function mpSeg(){if(MP_RDY)return MP_RDY;return MP_RDY=new Promise((res,rej)=>{try{const w=new Worker('/vendor/segworker.js?v=1');
  w.onmessage=e=>{const m=e.data||{};if(m.t==='ready'){MP_W=w;res(w)}else if(m.t==='err'){w.terminate();MP_RDY=null;rej(new Error(m.e))}else if(m.t==='mask'&&MP_CB)MP_CB(m)};
  w.onerror=e=>{w.terminate();MP_RDY=null;MP_W=null;rej(e)};
  w.postMessage({t:'init',base:window.MP_BASE||'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0',model:new URL(window.MP_MODEL||'/vendor/selfie_segmenter.tflite',location.href).href})}catch(e){MP_RDY=null;rej(e)}})}
function vidLight(src,onSlow,o){try{o=o||{lt:true};const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.srcObject=new MediaStream([src]);v.play().catch(()=>{});
 const cv=document.createElement('canvas');const gl=cv.getContext('webgl',{alpha:false,antialias:false,premultipliedAlpha:false});if(!gl||!cv.captureStream)return null;
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x};const VS='attribute vec2 p;varying vec2 t;void main(){t=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
 const prog=fs=>{const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);return gl.getProgramParameter(pr,gl.LINK_STATUS)?pr:null};
 const pr=prog('precision mediump float;varying vec2 t;uniform sampler2D s,m,b,k;uniform vec2 px,mp;uniform float lt,md,nt;void main(){vec3 c0=texture2D(s,t).rgb;vec3 c=c0;'
  +'if(lt>.5){vec3 sm=c0;float ws=1.;float st=6.2832/nt;for(int i=0;i<8;i++){if(float(i)>=nt)break;float a=float(i)*st;vec3 q=texture2D(s,t+vec2(cos(a),sin(a))*px*3.).rgb;vec3 d=q-c0;float w=exp(-dot(d,d)*80.);sm+=q*w;ws+=w;}c=mix(c0,sm/ws,.55);c=pow(max(c,0.),vec3(.88))*1.1;c=(c-.5)*1.06+.5;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.1);}'
  +'if(md>.5){float a=texture2D(m,t).r*.4+(texture2D(m,t+vec2(mp.x,0.)).r+texture2D(m,t-vec2(mp.x,0.)).r+texture2D(m,t+vec2(0.,mp.y)).r+texture2D(m,t-vec2(0.,mp.y)).r)*.15;a=smoothstep(.35,.75,a);vec3 g=md<1.5?texture2D(k,t).rgb:texture2D(b,t).rgb;c=mix(g,clamp(c,0.,1.),a);}'
  +'gl_FragColor=vec4(clamp(c,0.,1.),1.);}');
 const bp=prog('precision mediump float;varying vec2 t;uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,t).rgb*.25;c+=(texture2D(s,t+vec2(d.x,0.)).rgb+texture2D(s,t-vec2(d.x,0.)).rgb+texture2D(s,t+vec2(0.,d.y)).rgb+texture2D(s,t-vec2(0.,d.y)).rgb)*.125;c+=(texture2D(s,t+d).rgb+texture2D(s,t-d).rgb+texture2D(s,t+vec2(d.x,-d.y)).rgb+texture2D(s,t-vec2(d.x,-d.y)).rgb)*.0625;gl_FragColor=vec4(c,1.);}');
 if(!pr)return null;const U=(p,n)=>gl.getUniformLocation(p,n);gl.useProgram(pr);gl.uniform1i(U(pr,'s'),0);gl.uniform1i(U(pr,'m'),1);gl.uniform1i(U(pr,'b'),2);gl.uniform1i(U(pr,'k'),3);
 const upx=U(pr,'px'),ump=U(pr,'mp'),ult=U(pr,'lt'),umd=U(pr,'md'),unt=U(pr,'nt');if(bp){gl.useProgram(bp);gl.uniform1i(U(bp,'s'),0)}const ud=bp&&U(bp,'d');
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tex=u=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(([k,y])=>gl.texParameteri(gl.TEXTURE_2D,k,y));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3));return x};
 const tx=tex(0),tm=tex(1),tb=tex(2);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 /* blur latar: kamera diperkecil 1/14 lalu dikaburkan bolak-balik di dua tekstur kecil */
 const fb=[0,1].map(()=>{const t=tex(3),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f}});gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const coarse=matchMedia('(pointer:coarse)').matches,segIv=coarse?100:66,born=Date.now();let dead=false,n=0,tot=0,bad=0,lt=o.lt!==false,bg=o.bg||null,segOk=false,segErr=false,segBusy=false,segT=0,mk=false,mw=0,mh=0,bw=0,bh=0,bgDirty=true;
 const onMask=m=>{segBusy=false;if(dead||!m.w||!bg)return;mw=m.w;mh=m.h;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tm);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,mw,mh,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(m.buf));mk=true};
 const bgPaint=()=>{bgDirty=false;if(!bg||bg==='blur'||!cv.width)return;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');const iw=bg.naturalWidth||bg.videoWidth||bg.width,ih=bg.naturalHeight||bg.videoHeight||bg.height;if(!iw||!ih)return;const k=Math.max(c.width/iw,c.height/ih);x.drawImage(bg,(c.width-iw*k)/2,(c.height-ih*k)/2,iw*k,ih*k);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tb);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c)};
 const segLoad=()=>{if(segOk||segErr||!bg)return;if(typeof createImageBitmap!=='function'||typeof Worker!=='function'){segErr=true;o.onBgErr&&o.onBgErr();return}mpSeg().then(()=>{if(dead)return;segOk=true;MP_CB=onMask},e=>{segErr=true;o.onBgErr&&o.onBgErr(e)})};segLoad();
 /* kirim gambar kecil (lebar/tinggi 256) ke worker; satu per satu, paling cepat tiap 66 ms (HP 100 ms) */
 const segSend=w=>{const h=v.videoHeight,s=256/Math.max(w,h);segBusy=true;segT=performance.now();createImageBitmap(v,{resizeWidth:Math.max(8,Math.round(w*s)),resizeHeight:Math.max(8,Math.round(h*s)),resizeQuality:'low'}).then(bmp=>{if(dead||!MP_W){bmp.close();segBusy=false;return}MP_CB=onMask;let ts=performance.now();if(ts<=MP_TS)ts=MP_TS+.01;MP_TS=ts;MP_W.postMessage({t:'seg',bmp,ts,keep:mk},[bmp])},()=>{segBusy=false})};
 const draw=()=>{if(dead)return;const w=v.videoWidth,h=v.videoHeight;if(w&&h&&v.readyState>=2){const mx=bg?(coarse?960:1280):(coarse?1280:1920);const k=Math.min(1,mx/Math.max(w,h)),W=Math.round(w*k),H=Math.round(h*k);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;bgDirty=true;bw=Math.max(16,Math.round(W/14));bh=Math.max(16,Math.round(H/14));fb.forEach(F=>{gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,F.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,bw,bh,0,gl.RGB,gl.UNSIGNED_BYTE,null)})}
   try{if(bg&&segOk&&!segBusy&&performance.now()-segT>=segIv)segSend(w);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,v);
    let md=bg&&mk?(bg==='blur'?1:2):0;if(md===2&&bgDirty)bgPaint();
    if(md===1&&bp){gl.useProgram(bp);gl.viewport(0,0,bw,bh);let srcT=tx;for(let p=0;p<5;p++){const F=fb[p&1];gl.bindFramebuffer(gl.FRAMEBUFFER,F.f);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,srcT);gl.uniform2f(ud,p?2/bw:1/bw,p?2/bh:1/bh);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);srcT=F.t}
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,fb[0].t)}
    gl.useProgram(pr);gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(upx,1/w,1/h);gl.uniform2f(ump,mw?1.5/mw:0,mh?1.5/mh:0);gl.uniform1f(ult,lt?1:0);gl.uniform1f(unt,bg||coarse?4:8);gl.uniform1f(umd,md);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);n++;tot++}catch(e){}}
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(draw);else setTimeout(draw,33)};
 const chk=setInterval(()=>{if(dead){clearInterval(chk);return}if(!tot&&Date.now()-born>5000&&!document.hidden&&src.enabled&&src.readyState==='live'){clearInterval(chk);onSlow&&onSlow();return}const r=n/2;n=0;if(document.hidden||!v.videoWidth||!src.enabled||src.muted||src.readyState!=='live'){bad=0;return}const sf=(src.getSettings&&src.getSettings().frameRate)||30;if(r<Math.min(15,sf*.6))bad++;else bad=0;if(bad>=2){clearInterval(chk);onSlow&&onSlow()}},2000);
 cv.width=2;cv.height=2;const out=cv.captureStream(30).getVideoTracks()[0];if(!out)return null;draw();
 return {track:out,src,get bgReady(){return !!(segOk&&mk)},set(p){if('lt'in p)lt=!!p.lt;if('bg'in p&&(p.bg||null)!==bg){const was=bg;bg=p.bg||null;bgDirty=true;if(!was)mk=false;segLoad()}},stop(){dead=true;if(MP_CB===onMask)MP_CB=null;try{out.stop()}catch(e){}v.srcObject=null}}}catch(e){return null}}
let LT=null,ltSlow=false;const ltOn=()=>{try{return localStorage.getItem('es_bright')==='1'}catch(e){return false}};
function ltEnsure(){const raw=local&&local.getVideoTracks()[0];const want=!!raw&&ltOn()&&!ltSlow;if(LT&&(!want||LT.src!==raw||raw.readyState==='ended')){const o=LT;LT=null;setTimeout(()=>o.stop(),800)}if(want&&!LT){LT=vidLight(raw,()=>{ltSlow=true;ltApply();addMsg('Elite','Filter wajah dimatikan karena HP/laptop ini kurang kuat. Video tetap jalan normal.',Date.now(),false)});if(LT)LT.track.enabled=cam}}
function outV(){ltEnsure();const raw=local&&local.getVideoTracks()[0]||null;return raw&&LT&&!document.hidden?LT.track:raw}
function ltApply(){const v=outV();for(const P of pcs.values())for(const tr of P.pc.getTransceivers()){const k=(tr.sender.track&&tr.sender.track.kind)||(tr.receiver.track&&tr.receiver.track.kind);if(k==='video'&&tr.sender.track!==v)tr.sender.replaceTrack(v).catch(()=>{})}
 const sv=$('sv');if(sv){const ms=LT?(LT.ms=LT.ms||new MediaStream([LT.track])):local;if(sv.srcObject!==ms){sv.srcObject=ms;sv.play().catch(()=>{})}}}
document.addEventListener('visibilitychange',ltApply);
/* klik atau ketuk 2x video sendiri: tukar posisi dengan video recruiter */
{let swT=0;const swap=()=>{const t=Date.now();if(t-swT<450)return;swT=t;$('stage').classList.toggle('swap')};
 const tgt=e=>{const st=$('stage');return e.target.id===(st.classList.contains('swap')?'rv':'sv')};
 $('stage').addEventListener('dblclick',e=>{if(tgt(e))swap()});
 let tp=0,dx=0,dy=0;$('stage').addEventListener('pointerdown',e=>{dx=e.clientX;dy=e.clientY});
 $('stage').addEventListener('pointerup',e=>{if(e.pointerType==='mouse'||!tgt(e))return;if(Math.hypot(e.clientX-dx,e.clientY-dy)>10){tp=0;return}const t=Date.now();if(t-tp<350){tp=0;swap()}else tp=t})}
/* Video dibatasi 720p dan 1,2 Mbps di HP (1,8 Mbps di laptop), dan browser boleh menurunkan resolusi kalau jaringan melemah,
   supaya sinyal HP (Telkomsel, dll) tidak penuh dan suara tetap lancar. Suara diberi prioritas di jaringan. */
function hq(pc){const mob=matchMedia('(pointer:coarse)').matches;for(const tr of pc.getTransceivers()){const s=tr.sender,k=(s.track&&s.track.kind)||(tr.receiver.track&&tr.receiver.track.kind);if(!k)continue;try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
  if(k==='audio'){p.encodings[0].priority='high';p.encodings[0].networkPriority='high'}else{p.encodings[0].maxBitrate=mob?1200000:1800000;p.encodings[0].maxFramerate=30;p.degradationPreference='balanced'}s.setParameters(p).catch(()=>{})}catch(e){}}}
const send=p=>chan&&chan.send({type:'broadcast',event:'sig',payload:{...p,from:me}});
function wait(t){const w=$('wait');if(t){w.textContent=t;w.hidden=false}else w.hidden=true}
const live=()=>[...pcs.values()].some(P=>P.pc.connectionState==='connected');
function presence(){const st=chan.presenceState();const ids=Object.keys(st).filter(k=>k!==me);for(const u of ids)if(!pcs.has(u))peer(u,me<u);for(const u of [...pcs.keys()])if(!ids.includes(u)){try{pcs.get(u).pc.close()}catch(e){}pcs.delete(u)}
 if(pcs.size===0&&t0)wait('Recruiter keluar dari ruangan…')}
function peer(u,offerer){if(pcs.has(u))return Promise.resolve(pcs.get(u));if(pend.has(u))return pend.get(u);const pr=mk(u,offerer).finally(()=>{if(pend.get(u)===pr)pend.delete(u)});pend.set(u,pr);return pr}
async function mk(u,offerer){const ch=chan,list=await ice();if(chan!==ch||!room)return null;const pc=new RTCPeerConnection({iceServers:list,bundlePolicy:'max-bundle'});const P={pc,u,queue:early.get(u)||[],remote:false,stream:new MediaStream(),at:Date.now()};early.delete(u);pcs.set(u,P);
 pc.onicecandidate=e=>{if(e.candidate)send({t:'ice',to:u,c:e.candidate.toJSON()})};
 pc.ontrack=e=>{diag('track',{k:e.track.kind,m:e.track.muted});if(!P.stream.getTracks().includes(e.track))P.stream.addTrack(e.track);$('rv').muted=true;$('rv').srcObject=P.stream;$('rv').play().catch(()=>{});$('ra').srcObject=P.stream;playA();e.track.onunmute=()=>{if(live())wait()}};
 pc.onconnectionstatechange=()=>{const cs=pc.connectionState;P.at=Date.now();diag('pc',{st:cs});if(cs==='connected'&&!P.dg){setTimeout(()=>{if(pc.connectionState==='connected')pathInfo(pc).then(o=>diag('path',o))},8000);P.dg=setInterval(()=>{if(pc.connectionState==='closed'||!room){clearInterval(P.dg);return}if(pc.connectionState==='connected')pathInfo(pc).then(o=>diag('stats',o))},60000)}if((cs==='disconnected'||cs==='failed')&&pcs.get(u)===P&&!live())wait('Sambungan ke recruiter terputus, menyambung lagi…');if(cs==='connected'){P.cAt=Date.now();wait();hq(pc);if(!t0){t0=Date.now();tmr=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$('tm').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},1000)}send({t:'state',to:u,cam:cam&&!!local.getVideoTracks().length,mic})}}
 if(offerer){const a=local.getAudioTracks()[0],v=outV();pc.addTransceiver(a||'audio',{direction:'sendrecv',streams:[local]});pc.addTransceiver(v||'video',{direction:'sendrecv',streams:[local]});const o=await pc.createOffer();await pc.setLocalDescription(o);send({t:'offer',to:u,sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}})}return P}
async function answer(P,sdp){try{await P.pc.setRemoteDescription(sdp);P.remote=true;const a=local.getAudioTracks()[0],v=outV();
  for(const tr of P.pc.getTransceivers()){const k=tr.receiver.track&&tr.receiver.track.kind;if(k==='audio'||k==='video'){if(!tr.sender.track)await tr.sender.replaceTrack(k==='audio'?a||null:v||null);tr.direction='sendrecv'}}
  const ans=await P.pc.createAnswer();await P.pc.setLocalDescription(ans);send({t:'answer',to:P.u,sdp:{type:P.pc.localDescription.type,sdp:P.pc.localDescription.sdp}});for(const c of P.queue.splice(0))try{await P.pc.addIceCandidate(c)}catch(e){}return true}catch(e){console.warn(e);return false}}
async function sig(p){const t=p.t;if(t==='msg'){addMsg('Recruiter',p.text,p.at,false);return}if(t==='kick'){leave('Recruiter mengeluarkan kamu dari sesi.');return}if(t==='rec'){$('rtt').innerHTML=p.on?'Sesi screening <span class="rec"><i></i>Sedang direkam</span>':'Sesi screening';return}if(t==='state'){if(p.mic===false&&rMic)bubble('Recruiter','Mikrofon recruiter sedang dimatikan.');else if(p.mic===true&&!rMic)bubble('Recruiter','Mikrofon recruiter menyala lagi.');rMic=p.mic!==false;return}let P=pcs.get(p.from);
 if(t==='hi'){const u=p.from;if(!u||u===me||P&&((P.pc.connectionState==='connected'&&!p.heal)||Date.now()-P.at<8000)||pend.has(u))return;if(me<u){reset(u);peer(u,true)}else if(!P)peer(u,false);return}
 if(t==='offer'){if(P&&P.remote&&fp(p.sdp)!==fp(P.pc.remoteDescription)){reset(p.from);P=null}if(!P)P=await peer(p.from,false);if(!P)return;
  if(!(await answer(P,p.sdp))){reset(p.from);P=await peer(p.from,false);if(P)await answer(P,p.sdp)}return}
 if(!P){if(t==='ice'){if(!early.has(p.from))early.set(p.from,[]);early.get(p.from).push(p.c)}return}if(t==='answer'){if(P.pc.signalingState!=='have-local-offer')return;try{await P.pc.setRemoteDescription(p.sdp);P.remote=true;for(const c of P.queue.splice(0))try{await P.pc.addIceCandidate(c)}catch(e){}}catch(e){}return}
 if(t==='ice'){if(!P.remote){P.queue.push(p.c);return}try{await P.pc.addIceCandidate(p.c)}catch(e){}}}
$('bm').onclick=()=>{mic=!mic;local.getAudioTracks().forEach(t=>t.enabled=mic);$('bm').classList.toggle('off',!mic);send({t:'state',cam:cam,mic})};
$('bc').onclick=()=>{const v=local.getVideoTracks()[0];if(!v||v.readyState==='ended'){camOn();return}cam=!cam;v.enabled=cam;if(LT)LT.track.enabled=cam;$('bc').classList.toggle('off',!cam);$('sv').hidden=!cam;send({t:'state',cam,mic})};
function leave(t){diag('leave',{t:String(t||'').slice(0,60)});if(LT){LT.stop();LT=null}$('snd').hidden=true;try{$('ra').srcObject=null}catch(e){}clearInterval(tmr);clearInterval(rpoll);clearInterval(wd);room=null;openChat(false);try{chan&&chan.untrack()}catch(e){}for(const P of pcs.values())try{P.pc.close()}catch(e){}stopMedia();try{sb.removeAllChannels()}catch(e){}$('room').hidden=true;$('c1').hidden=false;$('form').hidden=true;$('ttl').textContent=t||'Kamu sudah keluar';$('sub').textContent='Terima kasih. Kamu boleh menutup halaman ini.'}
/* Tombol cerahkan: video kamu yang dikirim ke recruiter jadi lebih terang. */
{const paint=()=>{const on=ltOn();$('bl').classList.toggle('on',on);$('bl').setAttribute('aria-pressed',String(on))};paint();$('bl').onclick=()=>{try{localStorage.setItem('es_bright',ltOn()?'':'1')}catch(e){}paint();ltApply()}}
$('be').onclick=()=>leave();addEventListener('beforeunload',()=>{try{chan&&chan.untrack()}catch(e){}});
init()})();

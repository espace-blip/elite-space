(()=>{const $=i=>document.getElementById(i);const CFG=window.PLANNER_CONFIG||{};
const URLK=CFG.SUPABASE_URL||window.SUPABASE_URL,KEY=CFG.SUPABASE_ANON_KEY||window.SUPABASE_ANON_KEY;
const code=(decodeURIComponent((location.hash||'').replace(/^#\/?/,'')).trim()||new URLSearchParams(location.search).get('c')||'').toLowerCase();
const msg=t=>{$('msg').textContent=t||''};const sb=window.supabase.createClient(URLK,KEY,{auth:{persistSession:true,storageKey:'es-guest'}});
let me=null,room=null,local=null,chan=null,pcs=new Map(),mic=true,cam=true,t0=0,tmr=null,poll=null,rpoll=null,wd=null,ICE=null,pend=new Map(),early=new Map(),msgs=[],after=0,unread=0,chatOn=false,waiting=false;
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
 try{local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:{facingMode:'user',width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}})}
 catch(e){try{local=await navigator.mediaDevices.getUserMedia({audio:true});cam=false}catch(e2){msg('Izinkan akses mikrofon dan kamera di browser, lalu coba lagi.');$('go').disabled=false;return}}
 const {data,error}=await sb.rpc('screening_join',{p_code:code,p_name:$('nm').value.trim(),p_consent:true});
 if(error){msg('Gagal meminta masuk. Coba lagi.');$('go').disabled=false;return}
 $('form').hidden=true;waitLoop(data)};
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
async function ice(){if(ICE&&Date.now()-ICE.t<36e5)return ICE.list;let list=[{urls:['stun:stun.cloudflare.com:3478']}];try{const {data:{session}}=await sb.auth.getSession();const r=await fetch(URLK.replace(/\/$/,'')+'/functions/v1/turn-cred',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token,apikey:KEY},body:'{}'});const j=await r.json();if(Array.isArray(j.iceServers)&&j.iceServers.length)list=j.iceServers;if(j.turn)ICE={t:Date.now(),list}}catch(e){}return list}
async function enter(id){if(room)return;clearInterval(poll);room=id;$('c1').hidden=true;$('room').hidden=false;$('pvv').srcObject=null;$('sv').srcObject=local;$('sv').hidden=!(cam&&local.getVideoTracks().length);$('sv').play().catch(()=>{});$('wait').textContent='Menghubungkan ke recruiter…';$('wait').hidden=false;
 chan=sb.channel('call:'+id,{config:{private:true,broadcast:{self:false},presence:{key:me}}});
 chan.on('broadcast',{event:'sig'},({payload:p})=>{if(!p||p.to&&p.to!==me)return;sig(p)});chan.on('presence',{event:'sync'},presence);
 chan.subscribe(async st=>{if(st==='SUBSCRIBED')await chan.track({at:Date.now(),name:$('nm').value.trim()})});
 wd=setInterval(watch,3000);
 rpoll=setInterval(async()=>{const r=await sb.rpc('screening_poll',{p_code:code});const d=r.data;if(!d||room!==id)return;if(d.status==='closed')leave('Sesi sudah selesai.');else if(d.status==='denied')leave('Recruiter mengeluarkan kamu dari sesi.');else if(d.status==='admitted'&&d.call_id&&d.call_id!==id)move(d.call_id);else if(d.status==='waiting'&&!live())wait('Recruiter belum membuka ruangan. Kamu akan tersambung otomatis.')},5000)}
function drop(){clearInterval(rpoll);clearInterval(wd);try{chan&&chan.untrack()}catch(e){}try{chan&&sb.removeChannel(chan)}catch(e){}chan=null;for(const P of pcs.values())try{P.pc.close()}catch(e){}pcs.clear();pend.clear();early.clear()}
function move(id){drop();room=null;enter(id)}
const fp=d=>(String(d&&d.sdp||'').match(/a=fingerprint:\S+ (\S+)/)||[])[1]||'';
function reset(u){const P=pcs.get(u);if(P){try{P.pc.close()}catch(e){}pcs.delete(u)}}
/* Kalau belum tersambung beberapa detik, sambungan dibuat ulang (atau recruiter diminta mengirim ulang tawaran). */
function watch(){if(!room||!chan)return;const st=chan.presenceState();for(const u of Object.keys(st)){if(u===me||pend.has(u))continue;const P=pcs.get(u);if(P&&(P.pc.connectionState==='connected'||Date.now()-P.at<9000))continue;
 if(me<u){reset(u);peer(u,true)}else{if(P)P.at=Date.now();else peer(u,false);send({t:'hi',to:u})}}}
/* Video lebih jernih: sampai 1080p, 4 Mbps dan 30 fps kalau kamera dan koneksinya kuat. 15 detik pertama gambar dijaga tajam
   (tidak mulai dari resolusi kecil), setelah itu browser bebas menurunkan resolusi kalau koneksinya melemah. */
function hq(pc){for(const s of pc.getSenders()){if(!s.track||s.track.kind!=='video')continue;try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];p.encodings[0].maxBitrate=4000000;p.encodings[0].maxFramerate=30;p.degradationPreference='maintain-resolution';s.setParameters(p).catch(()=>{})}catch(e){}}
 setTimeout(()=>{for(const s of pc.getSenders()){if(!s.track||s.track.kind!=='video')continue;try{const p=s.getParameters();p.degradationPreference='balanced';s.setParameters(p).catch(()=>{})}catch(e){}}},15000)}
const send=p=>chan&&chan.send({type:'broadcast',event:'sig',payload:{...p,from:me}});
function wait(t){const w=$('wait');if(t){w.textContent=t;w.hidden=false}else w.hidden=true}
const live=()=>[...pcs.values()].some(P=>P.pc.connectionState==='connected');
function presence(){const st=chan.presenceState();const ids=Object.keys(st).filter(k=>k!==me);for(const u of ids)if(!pcs.has(u))peer(u,me<u);for(const u of [...pcs.keys()])if(!ids.includes(u)){try{pcs.get(u).pc.close()}catch(e){}pcs.delete(u)}
 if(pcs.size===0&&t0)wait('Recruiter keluar dari ruangan…')}
function peer(u,offerer){if(pcs.has(u))return Promise.resolve(pcs.get(u));if(pend.has(u))return pend.get(u);const pr=mk(u,offerer).finally(()=>{if(pend.get(u)===pr)pend.delete(u)});pend.set(u,pr);return pr}
async function mk(u,offerer){const ch=chan,list=await ice();if(chan!==ch||!room)return null;const pc=new RTCPeerConnection({iceServers:list,bundlePolicy:'max-bundle'});const P={pc,u,queue:early.get(u)||[],remote:false,stream:new MediaStream(),at:Date.now()};early.delete(u);pcs.set(u,P);
 pc.onicecandidate=e=>{if(e.candidate)send({t:'ice',to:u,c:e.candidate.toJSON()})};
 pc.ontrack=e=>{if(!P.stream.getTracks().includes(e.track))P.stream.addTrack(e.track);$('rv').srcObject=P.stream;$('rv').play().catch(()=>{});e.track.onunmute=()=>{if(live())wait()}};
 pc.onconnectionstatechange=()=>{const cs=pc.connectionState;P.at=Date.now();if((cs==='disconnected'||cs==='failed')&&pcs.get(u)===P&&!live())wait('Sambungan ke recruiter terputus, menyambung lagi…');if(cs==='connected'){wait();hq(pc);if(!t0){t0=Date.now();tmr=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$('tm').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},1000)}send({t:'state',to:u,cam:cam&&!!local.getVideoTracks().length,mic})}}
 if(offerer){const a=local.getAudioTracks()[0],v=local.getVideoTracks()[0];pc.addTransceiver(a||'audio',{direction:'sendrecv',streams:[local]});pc.addTransceiver(v||'video',{direction:'sendrecv',streams:[local]});const o=await pc.createOffer();await pc.setLocalDescription(o);send({t:'offer',to:u,sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}})}return P}
async function answer(P,sdp){try{await P.pc.setRemoteDescription(sdp);P.remote=true;const a=local.getAudioTracks()[0],v=local.getVideoTracks()[0];
  for(const tr of P.pc.getTransceivers()){const k=tr.receiver.track&&tr.receiver.track.kind;if(!tr.sender.track&&(k==='audio'||k==='video')){await tr.sender.replaceTrack(k==='audio'?a||null:v||null);tr.direction='sendrecv'}}
  const ans=await P.pc.createAnswer();await P.pc.setLocalDescription(ans);send({t:'answer',to:P.u,sdp:{type:P.pc.localDescription.type,sdp:P.pc.localDescription.sdp}});for(const c of P.queue.splice(0))try{await P.pc.addIceCandidate(c)}catch(e){}return true}catch(e){console.warn(e);return false}}
async function sig(p){const t=p.t;if(t==='msg'){addMsg('Recruiter',p.text,p.at,false);return}if(t==='kick'){leave('Recruiter mengeluarkan kamu dari sesi.');return}if(t==='rec'){$('rtt').innerHTML=p.on?'Sesi screening <span class="rec"><i></i>Sedang direkam</span>':'Sesi screening';return}if(t==='state')return;let P=pcs.get(p.from);
 if(t==='offer'){if(P&&P.remote&&fp(p.sdp)!==fp(P.pc.remoteDescription)){reset(p.from);P=null}if(!P)P=await peer(p.from,false);if(!P)return;
  if(!(await answer(P,p.sdp))){reset(p.from);P=await peer(p.from,false);if(P)await answer(P,p.sdp)}return}
 if(!P){if(t==='ice'){if(!early.has(p.from))early.set(p.from,[]);early.get(p.from).push(p.c)}return}if(t==='answer'){if(P.pc.signalingState!=='have-local-offer')return;try{await P.pc.setRemoteDescription(p.sdp);P.remote=true;for(const c of P.queue.splice(0))try{await P.pc.addIceCandidate(c)}catch(e){}}catch(e){}return}
 if(t==='ice'){if(!P.remote){P.queue.push(p.c);return}try{await P.pc.addIceCandidate(p.c)}catch(e){}}}
$('bm').onclick=()=>{mic=!mic;local.getAudioTracks().forEach(t=>t.enabled=mic);$('bm').classList.toggle('off',!mic);send({t:'state',cam:cam,mic})};
$('bc').onclick=()=>{const v=local.getVideoTracks()[0];if(!v)return;cam=!cam;v.enabled=cam;$('bc').classList.toggle('off',!cam);$('sv').hidden=!cam;send({t:'state',cam,mic})};
function leave(t){clearInterval(tmr);clearInterval(rpoll);clearInterval(wd);room=null;openChat(false);try{chan&&chan.untrack()}catch(e){}for(const P of pcs.values())try{P.pc.close()}catch(e){}stopMedia();try{sb.removeAllChannels()}catch(e){}$('room').hidden=true;$('c1').hidden=false;$('form').hidden=true;$('ttl').textContent=t||'Kamu sudah keluar';$('sub').textContent='Terima kasih. Kamu boleh menutup halaman ini.'}
/* Tombol cerahkan: hanya mengubah tampilan video recruiter di layar kamu. */
{const lt=on=>{$('stage').classList.toggle('lt',on);$('bl').classList.toggle('on',on);$('bl').setAttribute('aria-pressed',String(on));try{localStorage.setItem('es_bright',on?'1':'')}catch(e){}};let on=false;try{on=localStorage.getItem('es_bright')==='1'}catch(e){}lt(on);$('bl').onclick=()=>lt(!$('stage').classList.contains('lt'))}
$('be').onclick=()=>leave();addEventListener('beforeunload',()=>{try{chan&&chan.untrack()}catch(e){}});
init()})();

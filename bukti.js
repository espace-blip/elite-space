// Form bukti paid promote (elitespace.id/bukti#<token>): akun loker mengirim link postingan + screenshot bukti.
// Data lewat RPC pp_proof_get / pp_proof_submit; screenshot diunggah ke folder link ini (aturan database membatasi folder dan jumlahnya).
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  const CFG = window.PLANNER_CONFIG || {};
  const token = (location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
  const sb = window.supabase && CFG.SUPABASE_URL ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  const MAXP = 20, MAXS = 6;
  let D = null;        // data link dari server
  let P = [];          // [{id, link, shots:[{path, url, st:'up'|'ok'|'err'|'saved'}]}]
  let busy = 0, sending = false;

  function stateMsg(title, text, ok, again) {
    $('f').hidden = true; $('foot').hidden = true;
    const s = $('state'); s.hidden = false; s.innerHTML = '';
    if (ok) { const i = document.createElement('div'); i.className = 'ic'; i.textContent = '✓'; s.append(i); }
    const h = document.createElement('h1'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = text;
    s.append(h, p);
    if (again) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Tambah atau ubah postingan'; b.onclick = () => { s.hidden = true; $('f').hidden = false; $('foot').hidden = false; render(); }; s.append(b); }
    window.scrollTo(0, 0);
  }
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const newPost = (v = {}) => ({ id: rid(), link: v.link || '', shots: (v.shots || []).map((path) => ({ path, st: 'saved' })) });

  function normLink(v) {
    v = String(v || '').trim();
    if (!v) return '';
    if (!/^https?:\/\//i.test(v) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v)) v = 'https://' + v;
    return v;
  }
  const linkOk = (v) => /^https?:\/\/[^\s<>"]+\.[^\s<>"]+$/i.test(v) && v.length <= 500;

  function render() {
    const box = $('posts'); box.innerHTML = '';
    P.forEach((p, i) => {
      const t = $('t-post').content.firstElementChild.cloneNode(true);
      t.dataset.id = p.id;
      t.querySelector('.no').textContent = 'Postingan ' + (i + 1);
      const del = t.querySelector('.del'); del.hidden = P.length < 2;
      del.onclick = () => { if (p.shots.length && !confirm('Hapus postingan ' + (i + 1) + '?')) return; P = P.filter((x) => x !== p); chkMiss(); render(); };
      const lk = t.querySelector('.lk'); lk.value = p.link;
      lk.addEventListener('input', () => { p.link = lk.value; lk.classList.remove('bad'); if (p._err) { p._err = ''; const e = t.querySelector('.err-t'); if (e) e.remove(); chkMiss(); } });
      lk.addEventListener('blur', () => { p.link = normLink(lk.value); lk.value = p.link; });
      lk.addEventListener('focus', () => { last = p; });
      const th = t.querySelector('.thumbs');
      p.shots.forEach((s, j) => {
        const d = document.createElement('div'); d.className = 'th' + (s.st === 'saved' ? ' saved' : s.st === 'err' ? ' err' : '');
        if (s.url) { const im = document.createElement('img'); im.src = s.url; im.alt = 'Screenshot ' + (j + 1); d.append(im); }
        if (s.st !== 'ok') { const z = document.createElement('div'); z.className = 'bz'; z.textContent = s.st === 'up' ? 'Mengunggah…' : s.st === 'err' ? 'Gagal diunggah. Hapus lalu coba lagi.' : 'Tersimpan'; d.append(z); }
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Hapus screenshot ' + (j + 1));
        x.onclick = () => { p.shots.splice(j, 1); render(); };
        d.append(x); th.append(d);
      });
      const inp = t.querySelector('input[type=file]');
      inp.addEventListener('change', () => { const f = [...inp.files]; inp.value = ''; last = p; addFiles(p, f); });
      const pick = t.querySelector('.pick'); pick.hidden = p.shots.length >= MAXS;
      if (p._err) { const e = document.createElement('p'); e.className = 'err-t'; e.textContent = p._err; t.append(e); }
      box.append(t);
    });
    $('addPost').hidden = P.length >= MAXP;
    foot();
  }
  let last = null;
  function chkMiss() { if (!P.some((x) => x._err)) $('miss').hidden = true; }
  function foot() {
    $('send').disabled = sending || busy > 0;
    $('ft').textContent = busy ? 'Menunggu screenshot selesai diunggah…' : sending ? 'Mengirim…' : 'Semua postingan butuh link dan minimal 1 screenshot.';
  }
  function compress(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file); const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
      im.src = u;
    });
  }
  async function addFiles(p, files) {
    files = files.filter((f) => /^image\//.test(f.type));
    if (!files.length) return;
    for (const f of files) {
      if (p.shots.length >= MAXS) { alert('Maksimal ' + MAXS + ' screenshot per postingan.'); break; }
      const s = { st: 'up', url: '' }; p.shots.push(s); busy++; render();
      try {
        const blob = await compress(f);
        s.url = URL.createObjectURL(blob); render();
        const path = D.folder + '/' + rid() + '.jpg';
        let error = null;
        for (let k = 0; k < 2; k++) {
          ({ error } = await sb.storage.from('ads').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
          if (!error) break;
        }
        if (error) throw error;
        s.path = path; s.st = 'ok'; if (p._err) { p._err = ''; chkMiss(); }
      } catch (e) { s.st = 'err'; }
      busy--; render();
    }
  }
  document.addEventListener('paste', (e) => {
    if ($('f').hidden) return;
    const f = [...((e.clipboardData || {}).items || [])].filter((x) => x.kind === 'file' && /^image\//.test(x.type)).map((x) => x.getAsFile()).filter(Boolean);
    if (!f.length) return;
    e.preventDefault();
    const p = (last && P.includes(last) && last.shots.length < MAXS) ? last : (P.find((x) => !x.shots.length) || P[P.length - 1]);
    addFiles(p, f);
  });

  $('addPost').onclick = () => { if (P.length >= MAXP) return; const p = newPost(); P.push(p); last = p; render(); const it = $('posts').lastElementChild; if (it) { it.scrollIntoView({ behavior: 'smooth', block: 'center' }); it.querySelector('.lk').focus({ preventScroll: true }); } };

  $('send').onclick = async () => {
    if (sending || busy) return;
    const miss = [];
    P.forEach((p, i) => {
      p.link = normLink(p.link); p._err = '';
      const bad = [];
      if (!linkOk(p.link)) bad.push(p.link ? 'link belum benar (harus diawali https://)' : 'link belum diisi');
      if (p.shots.some((s) => s.st === 'err')) bad.push('ada screenshot yang gagal diunggah');
      if (!p.shots.some((s) => s.path)) bad.push('belum ada screenshot');
      if (bad.length) { p._err = 'Postingan ' + (i + 1) + ': ' + bad.join(', ') + '.'; miss.push(p._err); }
    });
    render();
    document.querySelectorAll('#posts .item').forEach((it) => { const p = P.find((x) => x.id === it.dataset.id); if (p && p._err && !linkOk(p.link)) it.querySelector('.lk').classList.add('bad'); });
    if (miss.length) { $('miss').hidden = false; $('miss').textContent = 'Masih ada yang perlu dilengkapi. ' + miss.join(' '); $('miss').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    $('miss').hidden = true;
    sending = true; foot();
    const body = P.map((p) => ({ link: p.link, shots: p.shots.filter((s) => s.path).map((s) => s.path) }));
    const { data, error } = await sb.rpc('pp_proof_submit', { p_token: token, p_posts: body, p_name: $('nm').value.trim() });
    sending = false; foot();
    if (error) {
      const m = String(error.message || '');
      if (/link closed/.test(m)) { stateMsg('Link sudah ditutup', 'Link ini sudah tidak bisa dipakai. Hubungi tim Elite kalau masih perlu mengirim bukti.'); return; }
      $('miss').hidden = false; $('miss').textContent = 'Bukti belum terkirim. Cek koneksi internet lalu tekan Kirim bukti lagi.'; return;
    }
    stateMsg('Bukti terkirim', 'Terima kasih! ' + (data && data.posts ? data.posts + ' link postingan dan ' + data.shots + ' screenshot sudah kami terima. ' : '') + 'Kalau ada postingan lain, buka link ini lagi selama link masih aktif.', true, true);
  };

  async function boot() {
    if (!sb || !(/^[0-9a-f]{64}$/.test(token) || /^[a-z0-9-]{1,40}-[a-z2-9]{6}$/.test(token))) { $('sub').textContent = 'Elite International Recruitment'; stateMsg('Link tidak ditemukan', 'Pastikan link yang kamu buka lengkap, sama persis dengan yang dikirim tim Elite.'); return; }
    let data = null, error = null;
    for (let k = 0; k < 2; k++) { ({ data, error } = await sb.rpc('pp_proof_get', { p_token: token })); if (!error) break; }
    $('sub').textContent = 'Elite International Recruitment';
    if (error) { stateMsg('Belum bisa dibuka', 'Cek koneksi internet lalu muat ulang halaman ini.'); return; }
    if (!data) { stateMsg('Link tidak ditemukan', 'Pastikan link yang kamu buka lengkap, sama persis dengan yang dikirim tim Elite.'); return; }
    if (data.state !== 'open') { stateMsg('Link sudah ditutup', 'Link ini sudah tidak bisa dipakai. Hubungi tim Elite kalau masih perlu mengirim bukti.'); return; }
    D = data;
    $('sub').textContent = 'Untuk @' + D.acc + (D.title ? ' · ' + D.title : '');
    if (D.sender) $('nm').value = D.sender;
    P = (Array.isArray(D.posts) && D.posts.length ? D.posts : [{}]).map(newPost);
    last = P[0];
    if (D.submitted) { const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '8px 0 0'; n.textContent = 'Kamu sudah pernah mengirim bukti lewat link ini. Isian sebelumnya ada di bawah, dan kamu bisa menambah atau mengubahnya lalu kirim lagi.'; $('intro').after(n); }
    $('f').hidden = false; $('foot').hidden = false;
    render();
  }
  window.addEventListener('beforeunload', (e) => { if (busy || sending) { e.preventDefault(); e.returnValue = ''; } });
  boot();
})();

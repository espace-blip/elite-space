// Form CV kandidat (cv.html#<token>): the candidate fills it, the CV is made in Elite's template on the recruiter's side.
// Everything goes through the edge function "cv" with the secret token; uploads use one-time signed upload links.
import { buildView, cleanData, missingFields, ageOn, dutyLines } from './cvformat.js?v=202612151000';

const $ = (i) => document.getElementById(i);
const CFG = window.PLANNER_CONFIG || {};
const URLK = CFG.SUPABASE_URL, KEY = CFG.SUPABASE_ANON_KEY;
const token = (location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
const sb = window.supabase.createClient(URLK, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const F = $('f');
let files = [];        // [{kind, path, url}]
let busy = 0;          // uploads in progress
let saveT = null, dirty = false, sent = false;

const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

async function call(action, extra = {}) {
  const r = await fetch(`${URLK}/functions/v1/cv`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY },
    body: JSON.stringify({ action, token, ...extra }),
  });
  let j = {};
  try { j = await r.json(); } catch { /* empty */ }
  if (!r.ok) { const e = new Error(j.error || 'http_' + r.status); e.body = j; throw e; }
  return j;
}
function stateMsg(title, text) {
  F.hidden = true; $('foot').hidden = true;
  $('state').hidden = false;
  $('state').innerHTML = '';
  const h = document.createElement('h1'); h.textContent = title;
  const p = document.createElement('p'); p.textContent = text;
  $('state').append(h, p);
}

/* ---------- reading / writing the form ---------- */
function monthSelects(root) {
  root.querySelectorAll('select[data-p="m"]').forEach((s) => { s.innerHTML = '<option value="">Bulan</option>' + MO.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join(''); });
  const y = new Date().getFullYear();
  root.querySelectorAll('select[data-p="y"]').forEach((s) => { let o = '<option value="">Tahun</option>'; for (let k = y; k >= 1975; k--) o += `<option>${k}</option>`; s.innerHTML = o; });
}
function addItem(kind, v = {}) {
  const t = $(kind === 'edu' ? 't-edu' : 't-work').content.firstElementChild.cloneNode(true);
  monthSelects(t);
  t.querySelectorAll('[data-k]').forEach((el) => {
    const val = v[el.dataset.k];
    if (el.type === 'checkbox') el.checked = !!val; else if (val != null) el.value = val;
  });
  t.querySelectorAll('select[data-m]').forEach((el) => {
    const m = String(v[el.dataset.m] || '').match(/^(\d{4})-(\d{2})$/);
    if (m) el.value = el.dataset.p === 'y' ? m[1] : m[2];
  });
  t.querySelector('.del').onclick = () => { t.remove(); renumber(); changed(); };
  if (kind === 'work') {
    const list = dutyLines(v.duties);
    (list.length ? list : ['', '', '']).forEach((x) => addDuty(t, x));
    t.querySelector('.add-duty').onclick = () => { addDuty(t, '').querySelector('input').focus(); changed(); };
  }
  $(kind).append(t);
  renumber();
  return t;
}
const DUTY_EG = ['Contoh: sambut tamu dan antar ke meja', 'Contoh: jelasin menu, terima pesanan', 'Contoh: siapin meja sebelum restoran buka'];
function addDuty(item, text, after) {
  const box = item.querySelector('.duties');
  if (box.children.length >= 40) return box.lastElementChild;
  const row = el('div', 'duty');
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 400; inp.dataset.d = ''; inp.value = text || '';
  inp.setAttribute('aria-label', 'Tugas');
  const x = el('button', 'dx', '×'); x.type = 'button'; x.title = 'Hapus tugas ini'; x.setAttribute('aria-label', 'Hapus tugas ini');
  x.onclick = () => {
    if (box.children.length > 1) row.remove(); else inp.value = '';
    numberDuties(item); changed();
  };
  inp.addEventListener('keydown', (e) => { // Enter = next duty, like a list
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const nx = row.nextElementSibling;
    (nx ? nx.querySelector('input') : addDuty(item, '', row).querySelector('input')).focus();
    changed();
  });
  row.append(el('span', 'n'), inp, x);
  if (after) after.after(row); else box.append(row);
  numberDuties(item);
  return row;
}
function numberDuties(item) {
  item.querySelectorAll('.duty').forEach((r, i) => { r.querySelector('.n').textContent = `${i + 1}.`; r.querySelector('input').placeholder = DUTY_EG[i] || 'Tugas lain'; });
}
function renumber() {
  $('edu').querySelectorAll('.item').forEach((it, i) => { it.querySelector('.no').textContent = `Pendidikan ${i + 1}`; });
  $('work').querySelectorAll('.item').forEach((it, i) => { it.querySelector('.no').textContent = `Pengalaman ${i + 1}`; });
}
function read() {
  const d = {};
  F.querySelectorAll('[name]').forEach((el) => {
    if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else if (el.type === 'checkbox') d[el.name] = el.checked; else d[el.name] = el.value;
  });
  const items = (box) => [...$(box).querySelectorAll('.item')].map((it) => {
    const o = {};
    it.querySelectorAll('[data-k]').forEach((el) => { o[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
    if (it.querySelector('.duties')) o.duties = [...it.querySelectorAll('input[data-d]')].map((i) => i.value);
    ['start', 'end'].forEach((k) => {
      const m = it.querySelector(`select[data-m="${k}"][data-p="m"]`), y = it.querySelector(`select[data-m="${k}"][data-p="y"]`);
      if (m) o[k] = m.value && y.value ? `${y.value}-${m.value}` : '';
    });
    return o;
  });
  d.education = items('edu'); d.work = items('work');
  return d;
}
function fill(d) {
  F.querySelectorAll('[name]').forEach((el) => {
    const v = d[el.name];
    if (el.type === 'radio') el.checked = v === el.value; else if (el.type === 'checkbox') el.checked = !!v; else if (v != null && v !== '') el.value = v;
  });
  (d.education && d.education.length ? d.education : [{}]).forEach((e) => addItem('edu', e));
  (d.work && d.work.length ? d.work : (d.no_work ? [] : [{}])).forEach((w) => addItem('work', w));
}

/* ---------- live view: shows how it will look on the CV ---------- */
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function refresh() {
  const d = cleanData(read());
  const kitchen = d.department === 'kitchen';
  $('krole-w').hidden = !kitchen;
  $('pos-w').hidden = kitchen && d.kitchen_role && d.kitchen_role !== 'other';
  $('food-sec').hidden = !kitchen;
  $('religion_other').hidden = d.religion !== 'other';
  $('passport_no').disabled = d.passport_process;
  $('pp-req').hidden = d.passport_process;
  $('work').hidden = $('add-work').hidden = d.no_work;
  const a = ageOn(d.birth_date);
  $('age').textContent = a != null ? `(${a} tahun)` : '';
  document.querySelectorAll('#work .kit').forEach((k) => { k.hidden = !kitchen; });
  $('edu').querySelectorAll('.item').forEach((it) => { it.querySelector('[data-k="level_other"]').hidden = it.querySelector('[data-k="level"]').value !== 'other'; });
  $('work').querySelectorAll('.item').forEach((it) => {
    const p = it.querySelector('[data-k="present"]').checked;
    it.querySelectorAll('select[data-m="end"]').forEach((s) => { s.disabled = p; });
  });
  // previews, built with the same code as the real CV (before translation)
  const v = buildView(d, {});
  const eduItems = $('edu').querySelectorAll('.item');
  let ei = 0;
  d.education.forEach((e, i) => {
    const box = eduItems[i].querySelector('.pv'); box.innerHTML = '';
    const shown = e.institution || e.major || e.level;
    if (!shown) { box.hidden = true; return; }
    const x = v.education[ei++]; box.hidden = false;
    box.append(el('div', 'lbl', 'Tampilan di CV'), el('b', null, x.l1), document.createElement('br'), el('b', null, x.l2));
  });
  const workItems = $('work').querySelectorAll('.item');
  let wi = 0;
  d.work.forEach((w, i) => {
    const box = workItems[i].querySelector('.pv'); box.innerHTML = '';
    if (!(w.company || w.position)) { box.hidden = true; return; }
    const x = v.experience[wi++]; box.hidden = false;
    box.append(el('div', 'lbl', 'Tampilan di CV (nanti diterjemahkan ke bahasa Inggris dan job description dirapikan)'), el('b', null, x.title), document.createElement('br'), el('em', null, x.period));
    x.lines.forEach((l) => { box.append(document.createElement('br'), document.createTextNode(l)); });
    if (x.duties.length) {
      box.append(document.createElement('br'), el('em', null, 'Job Description:'));
      const ul = el('ul'); x.duties.forEach((t) => ul.append(el('li', null, t))); box.append(ul);
    }
  });
}
function changed() {
  refresh();
  dirty = true; $('saved').textContent = 'Menyimpan…';
  clearTimeout(saveT); saveT = setTimeout(save, 1200);
}
async function save() {
  if (!dirty || sent) return;
  dirty = false;
  try { await call('save', { data: read() }); $('saved').textContent = 'Tersimpan otomatis'; }
  catch (e) { dirty = true; $('saved').textContent = e.message === 'expired' ? 'Link sudah kedaluwarsa' : 'Belum tersimpan, cek internet kamu'; }
}

/* ---------- pictures: made small and the right shape here, before upload ---------- */
const FOOD_W = 1026, FOOD_H = 1371;   // 8.69 × 11.61 cm at 300 dpi
async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.decoding = 'async'; img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
function toJpeg(canvas, q = 0.86) { return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('jpeg'))), 'image/jpeg', q)); }
function drawCover(img, w, h) {   // fill w×h, cut the edges, keep the centre
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const r = Math.max(w / iw, h / ih), dw = iw * r, dh = ih * r;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}
function drawFit(img, max) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const r = Math.min(1, max / Math.max(iw, ih));
  const c = document.createElement('canvas'); c.width = Math.round(iw * r); c.height = Math.round(ih * r);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
let pdfjs = null;
async function pdfPages(file) {   // each page of a PDF becomes a picture (max 6 pages)
  if (!pdfjs) {
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/pdfjs-3.11.174/pdf.min.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
    pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs-3.11.174/pdf.worker.min.js';
  }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const out = [];
  for (let n = 1; n <= Math.min(doc.numPages, 6); n++) {
    const page = await doc.getPage(n);
    const vp0 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: Math.min(3, 2000 / Math.max(vp0.width, vp0.height)) });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    out.push(c);
  }
  return out;
}
async function prepare(kind, file) {   // → [{blob, landscape}]
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (kind === 'food' || kind === 'photo') throw new Error('Untuk foto, pilih file gambar (JPG/PNG), bukan PDF.');
    return Promise.all((await pdfPages(file)).map(async (c) => ({ blob: await toJpeg(c, 0.85) })));
  }
  const img = await loadImage(file);
  const landscape = img.naturalWidth > img.naturalHeight * 1.05;
  if (kind === 'food') return [{ blob: await toJpeg(drawCover(img, FOOD_W, FOOD_H), 0.88), landscape }];
  if (kind === 'photo') return [{ blob: await toJpeg(drawCover(img, 600, 800), 0.9) }];
  return [{ blob: await toJpeg(drawFit(img, 2000), 0.85) }];
}

function thumbs() {
  document.querySelectorAll('.thumbs').forEach((box) => {
    const kind = box.dataset.kind; box.innerHTML = '';
    files.filter((f) => f.kind === kind).forEach((f) => {
      const t = el('div', 'th' + (kind === 'food' ? ' food' : ''));
      const im = el('img'); im.alt = ''; if (f.url) im.src = f.url; t.append(im);
      if (f.busy) t.append(el('div', 'bz', 'Mengunggah…'));
      else {
        const x = el('button', null, '✕'); x.type = 'button'; x.title = 'Hapus';
        x.onclick = async () => {
          x.disabled = true;
          try { await call('remove', { path: f.path }); files = files.filter((g) => g !== f); thumbs(); }
          catch { x.disabled = false; alert('Belum bisa menghapus. Coba lagi.'); }
        };
        t.append(x);
      }
      box.append(t);
    });
  });
}
async function upload(kind, list) {
  const warnLandscape = [];
  for (const file of list) {
    let parts;
    try { parts = await prepare(kind, file); }
    catch (e) { alert(e.message && /PDF/.test(e.message) ? e.message : `File "${file.name}" tidak bisa dibaca. Coba foto lain.`); continue; }
    for (const p of parts) {
      if (p.landscape) warnLandscape.push(file.name);
      const f = { kind, path: '', url: URL.createObjectURL(p.blob), busy: true };
      if (kind === 'photo') files = files.filter((g) => g.kind !== 'photo');
      files.push(f); thumbs(); busy++; sendState();
      try {
        const s = await call('upload', { kind });
        const { error } = await sb.storage.from('cv-files').uploadToSignedUrl(s.path, s.token, p.blob, { contentType: 'image/jpeg' });
        if (error) throw error;
        f.path = s.path; f.busy = false;
      } catch (e) {
        files = files.filter((g) => g !== f);
        alert(e.message === 'too_many' ? 'Jumlah file untuk bagian ini sudah maksimal.' : 'Upload gagal. Cek internet kamu lalu coba lagi.');
      }
      busy--; thumbs(); sendState();
    }
  }
  if (warnLandscape.length) alert('Ada foto landscape (miring). Foto itu sudah dipotong otomatis jadi tegak, cek hasilnya di daftar foto. Kalau makanan terpotong, hapus lalu kirim foto portrait (tegak).');
}
function sendState() { $('send').disabled = busy > 0; $('send').textContent = busy > 0 ? 'Menunggu upload…' : 'Kirim CV'; }

/* ---------- send ---------- */
function showMissing(list) {
  const m = $('miss');
  if (!list.length) { m.hidden = true; return; }
  m.innerHTML = '<b>Masih ada yang perlu diisi:</b>';
  const ul = el('ul'); list.slice(0, 12).forEach((t) => ul.append(el('li', null, t))); m.append(ul);
  m.hidden = false; m.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
async function submit() {
  const d = read();
  const miss = missingFields(cleanData(d), files.filter((f) => !f.busy));
  if (!$('agree').checked) miss.push('Centang pernyataan di bagian bawah');
  showMissing(miss);
  if (miss.length) return;
  $('send').disabled = true; $('send').textContent = 'Mengirim…';
  try {
    clearTimeout(saveT);
    await call('submit', { data: d });
    sent = true;
    stateMsg('Terima kasih, CV kamu sudah terkirim', 'Recruiter Elite akan menghubungi kamu. Kalau ada yang perlu diubah, kabari recruiter kamu.');
    window.scrollTo(0, 0);
  } catch (e) {
    if (e.message === 'missing') showMissing(e.body.missing || []);
    else alert(e.message === 'expired' ? 'Link ini sudah kedaluwarsa. Minta link baru ke recruiter.' : 'Belum terkirim. Cek internet kamu lalu coba lagi.');
    sendState();
  }
}

/* ---------- start ---------- */
async function init() {
  if (!/^[a-f0-9]{64}$/.test(token)) return stateMsg('Link tidak valid', 'Minta link baru ke recruiter Elite.');
  let info;
  try { info = await call('info'); }
  catch (e) { return stateMsg(e.message === 'not_found' ? 'Link tidak ditemukan' : 'Belum bisa memuat form', e.message === 'not_found' ? 'Minta link baru ke recruiter Elite.' : 'Cek internet kamu lalu muat ulang halaman ini.'); }
  if (info.status === 'submitted') return stateMsg('CV kamu sudah terkirim', 'Terima kasih. Kalau ada yang perlu diubah, kabari recruiter kamu.');
  if (info.status === 'expired') return stateMsg('Link sudah kedaluwarsa', 'Minta link baru ke recruiter Elite.');
  $('sub').textContent = info.candidate ? `Untuk ${info.candidate}` : 'Elite International Recruitment';
  const d = { ...(info.data || {}) };
  if (!d.department && info.department) d.department = info.department;
  if (!d.position && info.position) d.position = info.position;
  if (!d.name && info.candidate) d.name = info.candidate;
  fill(d);
  files = (info.files || []).filter((f) => f.url).map((f) => ({ ...f }));
  thumbs(); refresh();
  F.hidden = false; $('foot').hidden = false;
  F.addEventListener('input', changed);
  F.addEventListener('change', changed);
  $('add-edu').onclick = () => { addItem('edu'); changed(); };
  $('add-work').onclick = () => { addItem('work'); changed(); };
  document.querySelectorAll('input[data-up]').forEach((inp) => inp.addEventListener('change', (ev) => {
    ev.stopPropagation();
    const list = [...inp.files]; inp.value = '';
    if (list.length) upload(inp.dataset.up, list);
  }));
  $('send').onclick = submit;
  window.addEventListener('beforeunload', (e) => { if (busy > 0) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
}
init();

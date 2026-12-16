// Form CV kandidat (elitespace.id/cv#<code>): the candidate fills it, the CV is made in Elite's template on the recruiter's side.
// Everything goes through the edge function "cv" with the secret token; uploads use one-time signed upload links.
import { buildView, cleanData, missingFields, ageOn, needsFoodPhotos, isKitchen } from './cvformat.js?v=202612161300';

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
  $(kind).append(t);
  renumber();
  return t;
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
  const kitchen = d.department === 'kitchen' && d.field !== 'manufacture';
  const manu = d.field === 'manufacture';
  $('dept-w').hidden = manu;
  document.querySelectorAll('#work .hosp').forEach((k) => { k.hidden = manu; });
  $('position').placeholder = manu ? 'Contoh: Machine Operator' : 'Contoh: Waitress';
  document.querySelectorAll('#work [data-k=position]').forEach((k) => { k.placeholder = manu ? 'Contoh: Machine Operator' : 'Contoh: Waitress'; });
  $('position').setAttribute('list', manu ? 'dl-pos-m' : 'dl-pos');
  document.querySelectorAll('#work [data-k=position]').forEach((k) => k.setAttribute('list', manu ? 'dl-pos-m' : 'dl-pos'));
  $('krole-w').hidden = !kitchen;
  $('pos-w').hidden = kitchen && d.kitchen_role && d.kitchen_role !== 'other';
  $('food-sec').hidden = !needsFoodPhotos(d);
  $('food-t').textContent = kitchen || !needsFoodPhotos(d) ? 'Foto makanan' : 'Foto minuman';
  $('food-h').textContent = kitchen || !needsFoodPhotos(d) ? 'Foto masakan buatan kamu sendiri' : 'Foto minuman (kopi, cocktail, mocktail) buatan kamu sendiri';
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
    box.append(el('div', 'lbl', 'Tampilan di CV (nanti diterjemahkan ke bahasa Inggris)'), el('b', null, x.title), document.createElement('br'), el('em', null, x.period));
    x.lines.forEach((l) => { box.append(document.createElement('br'), document.createTextNode(l)); });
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
  // photos from phones carry their turn in EXIF; read it so nothing comes out sideways
  if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall back */ } }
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
/* ---------- full-body photo: background removed in this browser, placed on white at 5.69 × 8.56 cm ---------- */
const FB_W = 672, FB_H = 1011;   // 5.69 × 8.56 cm at 300 dpi
const MP_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
let bgw = null;
function bgWorker() {   // the model (about 16 MB) loads once, the first time a photo is chosen
  if (bgw) return bgw;
  bgw = new Promise((res, rej) => {
    try {
      const w = new Worker('vendor/bgworker.js?v=1');
      const t = setTimeout(() => rej(new Error('timeout')), 90000);
      w.onmessage = (e) => { clearTimeout(t); if (e.data && e.data.t === 'ready') res(w); else rej(new Error((e.data && e.data.e) || 'init')); };
      w.onerror = () => { clearTimeout(t); rej(new Error('worker')); };
      w.postMessage({ t: 'init', base: MP_BASE, model: new URL('vendor/selfie_multiclass_256x256.tflite', location.href).href });
    } catch (e) { rej(e); }
  });
  bgw.catch(() => { bgw = null; });
  return bgw;
}
async function personMask(src) {   // → Uint8Array 256×256, chance of "person" per pixel
  const w = await bgWorker();
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  c.getContext('2d').drawImage(src, 0, 0, 256, 256);
  const bmp = await createImageBitmap(c);
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('timeout')), 30000);
    w.onmessage = (e) => { clearTimeout(t); const m = e.data || {}; if (m.t === 'mask' && m.w === 256 && m.h === 256) res(new Uint8Array(m.buf)); else rej(new Error('mask')); };
    w.postMessage({ t: 'seg', bmp }, [bmp]);
  });
}
function phStatus(t) { const p = $('phst'); if (!p) return; p.hidden = !t; p.textContent = t || ''; }
async function formalPhoto(img) {
  const src = drawFit(img, 1600), W = src.width, H = src.height;
  let cut = null;   // canvas with the person on white, and the person's box
  if (!($('keepbg') && $('keepbg').checked)) {
    phStatus('Merapikan foto dan menghapus latar… Pertama kali bisa sampai 1 menit.');
    try {
      const m = await personMask(src);
      const mc = document.createElement('canvas'); mc.width = 256; mc.height = 256;
      const md = mc.getContext('2d').createImageData(256, 256);
      for (let i = 0; i < m.length; i++) { md.data[i * 4 + 3] = m[i]; }
      mc.getContext('2d').putImageData(md, 0, 0);
      const big = document.createElement('canvas'); big.width = W; big.height = H;
      const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(mc, 0, 0, W, H);
      const a = bg.getImageData(0, 0, W, H).data;
      const g = src.getContext('2d'), px = g.getImageData(0, 0, W, H), d = px.data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        let s = (a[i + 3] / 255 - 0.35) / 0.3; s = s < 0 ? 0 : s > 1 ? 1 : s; s = s * s * (3 - 2 * s);   // soft edge, no faint ghosts
        d[i] = d[i] * s + 255 * (1 - s); d[i + 1] = d[i + 1] * s + 255 * (1 - s); d[i + 2] = d[i + 2] * s + 255 * (1 - s);
        if (s > 0.5) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (n > W * H * 0.03) { g.putImageData(px, 0, 0); cut = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
    } catch (e) { cut = null; }
    phStatus('');
  }
  const out = document.createElement('canvas'); out.width = FB_W; out.height = FB_H;
  const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, FB_W, FB_H); o.imageSmoothingQuality = 'high';
  if (cut) {   // the whole person, feet at the bottom, a little space around
    const aw = FB_W * 0.92, ah = FB_H * 0.955, r = Math.min(aw / cut.w, ah / cut.h);
    const dw = cut.w * r, dh = cut.h * r;
    o.drawImage(src, cut.x, cut.y, cut.w, cut.h, (FB_W - dw) / 2, FB_H * 0.985 - dh, dw, dh);
  } else {   // no removal: the whole photo, not cut, on white
    const r = Math.min(FB_W / W, FB_H / H), dw = W * r, dh = H * r;
    o.drawImage(src, (FB_W - dw) / 2, (FB_H - dh) / 2, dw, dh);
  }
  return out;
}
/* passport: find the machine-readable lines (MRZ, the "<<<" rows) and turn them to the bottom, so the page stands upright */
function turn(c, q) {   // q quarter turns clockwise
  q = ((q % 4) + 4) % 4; if (!q) return c;
  const o = document.createElement('canvas'); o.width = q % 2 ? c.height : c.width; o.height = q % 2 ? c.width : c.height;
  const g = o.getContext('2d'); g.translate(o.width / 2, o.height / 2); g.rotate(q * Math.PI / 2); g.drawImage(c, -c.width / 2, -c.height / 2);
  return o;
}
function mrzTurns(c) {   // quarter turns that bring the MRZ to the bottom; 0 when unsure
  const r = 320 / Math.max(c.width, c.height), W = Math.max(1, Math.round(c.width * r)), H = Math.max(1, Math.round(c.height * r));
  const s = document.createElement('canvas'); s.width = W; s.height = H; const g = s.getContext('2d'); g.drawImage(c, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, dark = (x, y) => { const i = (y * W + x) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 < 110; };
  const band = (x0, x1, y0, y1, along) => { let n = 0, m = 0;
    if (along === 'x') for (let y = y0; y < y1; y++) { let p = null; for (let x = x0; x < x1; x++) { const v = dark(x, y); if (p !== null && v !== p) n++; p = v; } m += x1 - x0; }
    else for (let x = x0; x < x1; x++) { let p = null; for (let y = y0; y < y1; y++) { const v = dark(x, y); if (p !== null && v !== p) n++; p = v; } m += y1 - y0; }
    return m ? n / m : 0; };
  const t = 0.14, sc = { 0: band(0, W, Math.floor(H * (1 - t)), H, 'x'), 2: band(0, W, 0, Math.ceil(H * t), 'x'), 1: band(Math.floor(W * (1 - t)), W, 0, H, 'y'), 3: band(0, Math.ceil(W * t), 0, H, 'y') };
  const best = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  return best[0][1] >= 0.02 && best[0][1] >= best[1][1] * 1.6 ? +best[0][0] : 0;
}
function reviewPassport(c) {   // the candidate checks (and turns) each passport picture before it goes up
  return new Promise((res) => {
    let cur = c; const show = () => { $('pp-img').src = cur.toDataURL('image/jpeg', 0.7); };
    show(); $('pp-rev').hidden = false;
    $('pp-rot').onclick = () => { cur = turn(cur, 1); show(); };
    $('pp-cancel').onclick = () => { $('pp-rev').hidden = true; res(null); };
    $('pp-use').onclick = () => { $('pp-rev').hidden = true; res(cur); };
  });
}
async function prepare(kind, file) {   // → [{blob, landscape}]
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (kind === 'food' || kind === 'photo') throw new Error('Untuk foto, pilih file gambar (JPG/PNG), bukan PDF.');
    const pages = await pdfPages(file);
    if (kind === 'passport') { const out = []; for (const c of pages) { const u = await reviewPassport(turn(c, mrzTurns(c))); if (u) out.push({ blob: await toJpeg(u, 0.85) }); } return out; }
    return Promise.all(pages.map(async (c) => ({ blob: await toJpeg(c, 0.85) })));
  }
  const img = await loadImage(file);
  const landscape = (img.naturalWidth || img.width) > (img.naturalHeight || img.height) * 1.05;
  if (kind === 'food') return [{ blob: await toJpeg(drawCover(img, FOOD_W, FOOD_H), 0.88), landscape }];
  if (kind === 'photo') return [{ blob: await toJpeg(await formalPhoto(img), 0.9) }];
  if (kind === 'passport') { const c = drawFit(img, 2000), u = await reviewPassport(turn(c, mrzTurns(c))); return u ? [{ blob: await toJpeg(u, 0.85) }] : []; }
  return [{ blob: await toJpeg(drawFit(img, 2000), 0.85) }];
}

function thumbs() {
  document.querySelectorAll('.thumbs').forEach((box) => {
    const kind = box.dataset.kind; box.innerHTML = '';
    files.filter((f) => f.kind === kind).forEach((f) => {
      const t = el('div', 'th' + (kind === 'food' || kind === 'photo' ? ' ' + kind : ''));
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
function withTimeout(pr, ms) { return Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); }
async function clearPhotos(keep) {
  for (const g of files.filter((x) => x.kind === 'photo' && x !== keep && x.path)) { try { await withTimeout(call('remove', { path: g.path }), 15000); } catch { /* the server replaces it anyway */ } }
  files = files.filter((x) => x.kind !== 'photo' || x === keep);
  try { const st = await withTimeout(call('info', {}), 15000); if (st && Array.isArray(st.files)) for (const g of st.files.filter((x) => x.kind === 'photo')) await withTimeout(call('remove', { path: g.path }), 15000).catch(() => {}); } catch { /* no list action: fine */ }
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
      files.push(f); thumbs(); busy++; sendState();
      let s = null;
      try {
        // only one full-body photo: clear an old or stuck one first, so it doesn't count toward the limit
        if (kind === 'photo') await clearPhotos(f);
        s = await withTimeout(call('upload', { kind }), 30000);
        let ok = false, last = null;
        for (let i = 0; i < 2 && !ok; i++) {
          try { const { error } = await withTimeout(sb.storage.from('cv-files').uploadToSignedUrl(s.path, s.token, p.blob, { contentType: 'image/jpeg' }), 45000); if (error && !(i > 0 && /exist|duplicate|409/i.test(String(error.message || error.statusCode || '')))) throw error; ok = true; }
          catch (x) { last = x; }
        }
        if (!ok) throw last || new Error('upload');
        f.path = s.path; f.busy = false;
      } catch (e) {
        files = files.filter((g) => g !== f);
        if (s && s.path) call('remove', { path: s.path }).catch(() => {});
        alert(e.message === 'too_many' ? 'Jumlah file untuk bagian ini sudah maksimal. Hapus dulu foto yang lama.' : 'Upload gagal, coba lagi. Pastikan internet kamu stabil.');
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
  if (!(/^[a-f0-9]{64}$/.test(token) || (token.length <= 64 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(token)))) return stateMsg('Link tidak valid', 'Minta link baru ke recruiter Elite.');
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
  if (info.field) d.field = info.field; // the recruiter's field: already chosen, not changeable
  fill(d);
  if (info.field) F.querySelectorAll('input[name="field"]').forEach((el) => { el.disabled = el.value !== info.field; if (el.disabled) el.closest('label').style.display = 'none'; });
  files = (info.files || []).filter((f) => f.url).map((f) => ({ ...f }));
  thumbs(); refresh();
  F.hidden = false; $('foot').hidden = false;
  F.addEventListener('input', changed);
  F.addEventListener('change', changed);
  $('add-edu').onclick = () => { addItem('edu'); changed(); };
  $('add-work').onclick = () => { addItem('work'); changed(); };
  const ppIn = document.querySelector('input[data-up=passport]'); let ppOk = false;   // the passport rules come first, then the file picker
  ppIn.addEventListener('click', (e) => { if (ppOk) { ppOk = false; return; } e.preventDefault(); $('pp-info').hidden = false; });
  $('pp-no').onclick = () => { $('pp-info').hidden = true; };
  $('pp-go').onclick = () => { $('pp-info').hidden = true; ppOk = true; ppIn.click(); };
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

// Elite Space CV: turns the candidate's answers (+ English translations) into the lines of the CV.
// Shared by the edge function (Deno) and the local tests (Node). No imports.

export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export const FIELDS = { hospitality: 'Hospitality', manufacture: 'Manufacture' };
export const DEPTS = { kitchen: 'Kitchen', service: 'F&B Service', housekeeping: 'Housekeeping', front_office: 'Front Office', spa: 'Spa & Wellness', other: 'Other' };
export const GENDER = { male: 'Male', female: 'Female' };
export const RELIGION = { islam: 'Islam', christian: 'Christian', catholic: 'Catholic', hindu: 'Hindu', buddhist: 'Buddhist', confucian: 'Confucian' };
export const MARITAL = { single: 'Single', married: 'Married', divorced: 'Divorced', widowed: 'Widowed' };
export const EDU = {
  sd: 'ELEMENTARY SCHOOL', smp: 'JUNIOR HIGH SCHOOL', sma: 'SENIOR HIGH SCHOOL', smk: 'VOCATIONAL HIGH SCHOOL',
  d1: 'DIPLOMA I', d2: 'DIPLOMA II', d3: 'DIPLOMA III', d4: 'DIPLOMA IV', assoc: 'ASSOCIATE DEGREE',
  s1: 'BACHELOR', s2: 'MASTER', course: 'COURSE', other: '',
};

const s = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const up = (v) => s(v).toUpperCase().replace(/'/g, '’');
// Capitals like the template, whatever the candidate typed ("international cruise ship" → "International Cruise Ship").
// Kept as typed: words with capitals inside (McDonald's, iPhone) and acronyms (KFC, SMK, F&B, PT).
const ACR = new Set(['pt', 'cv', 'tbk', 'smk', 'sma', 'smp', 'sd', 'ma', 'mts', 'f&b', 'fb', 'kfc', 'usa', 'uae', 'uk', 'us', 'ksa', 'msc', 'ncl', 'rci', 'nyc', 'bbq', 'vip', 'hr', 'ga', 'ii', 'iii', 'iv', 'vi', 'vii', 'viii', 'ix', 'xi', 'xii', 'dki', 'ntt', 'ntb', 'diy', 'cpns', 'tni', 'polri', 'bumn', 'ihg', 'qsr', 'a&w', 'jw']);
const SMALL = new Set(['and', 'or', 'of', 'the', 'in', 'at', 'on', 'for', 'to', 'a', 'an', 'by', 'with', 'from', 'per', 'de', 'la', 'di', 'dan', 'ke', 'van', 'der']);
function capWord(w, i, opt) {
  if (!/\p{L}/u.test(w)) return w;
  const lo = w.toLowerCase(), core = lo.replace(/^[^\p{L}\d&]+|[^\p{L}\d&]+$/gu, '');
  const allUp = w === w.toUpperCase(), allLo = w === lo;
  if (!allUp && !allLo) return w;                                   // McDonald's, iPhone: as typed
  if (ACR.has(core)) return w.replace(new RegExp(core.replace(/[&]/g, '\\&'), 'i'), core.toUpperCase());
  if (allUp && opt.upper && /\p{L}{2,}/u.test(w) && !/[aiueo]/i.test(core)) return w;   // KFC, MSC typed in capitals
  if (i > 0 && opt.small && SMALL.has(core)) return lo;
  // first letter of each part: "bistro-style" → "Bistro-Style", "o'brien" → "O'Brien", "chef's" stays "Chef's"
  return lo.replace(/(^|[-/(.])(\p{L})|^(\p{L})(['’])(\p{L})/gu, (m, a, b, c, q, d) => (c ? c.toUpperCase() + q + d.toUpperCase() : a + b.toUpperCase()));
}
const titleCase = (v, opt = { small: true, upper: true }) => { v = s(v); return v.split(' ').map((w, i) => capWord(w, i, opt)).join(' '); };
const nameCase = (v) => titleCase(v, { small: false, upper: false });
/** Long descriptions read as a sentence ("Bistro-style dining …"); short ones as a title ("International Cruise Ship"). */
const infoCase = (v) => { v = s(v); if (!v) return v; if (v.split(' ').length <= 5) return titleCase(v); if (v === v.toUpperCase()) v = v.toLowerCase(); v = v.split(' ').map((w) => (ACR.has(w.toLowerCase().replace(/^[^\p{L}\d&]+|[^\p{L}\d&]+$/gu, '')) ? capWord(w, 1, {}) : w)).join(' '); return v[0].toUpperCase() + v.slice(1); };

/** "2024-10" → "October 2024" */
export function monthYear(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{1,2})/);
  if (!m) return s(v);
  return `${MONTHS[Math.min(12, Math.max(1, +m[2])) - 1]} ${m[1]}`;
}
/** "1997-01-27" → "27 January 1997" */
export function longDate(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return s(v);
  return `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}`;
}
export function ageOn(birth, now = new Date()) {
  const m = String(birth || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  // Asia/Jakarta date
  const j = new Date(now.getTime() + 7 * 3600e3);
  let a = j.getUTCFullYear() - +m[1];
  if (j.getUTCMonth() + 1 < +m[2] || (j.getUTCMonth() + 1 === +m[2] && j.getUTCDate() < +m[3])) a--;
  return a >= 0 && a < 120 ? a : null;
}
const num = (v) => { const n = parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10); return Number.isFinite(n) && n > 0 ? n : null; };

export function isKitchen(d) { return !!d && d.field !== 'manufacture' && d.department === 'kitchen'; }
/** Bartender and barista also send at least 8 photos (their drinks). */
export function isBar(d) { return !!d && d.field !== 'manufacture' && /bar ?tender|barista|mixolog/i.test(String(d.position || '')); }
export function needsFoodPhotos(d) { return isKitchen(d) || isBar(d); }

/** Free-text fields that need English. Returns { key: string | string[] } */
export function textsToTranslate(d) {
  const o = {};
  const put = (k, v) => { v = s(v); if (v) o[k] = v; };
  if (!(isKitchen(d) && KITCHEN_ROLES[d.kitchen_role])) put('position', d.position);
  put('birth_place', d.birth_place);
  put('nationality', d.nationality);
  (d.education || []).forEach((e, i) => { put(`e${i}_inst`, e.institution); put(`e${i}_major`, e.major); if (e.level === 'other') put(`e${i}_level`, e.level_other); });
  (d.work || []).forEach((w, i) => {
    put(`w${i}_company`, w.company); put(`w${i}_country`, w.country); put(`w${i}_info`, w.info);
    put(`w${i}_position`, w.position); if (isKitchen(d)) put(`w${i}_cuisine`, w.cuisine);
  });
  return o;
}

/** Work experiences the AI writes a job description for (the candidate doesn't type one). key = where the bullets go in `en`. */
export function jobsToDescribe(d) {
  const kitchen = isKitchen(d), kr = kitchen ? KITCHEN_ROLES[d.kitchen_role] || '' : '';
  return (d.work || []).map((w, i) => {
    const g1 = num(w.guests_min), g2 = num(w.guests_max);
    return {
      key: `w${i}_duties`, field: FIELDS[d.field] || '', company: s(w.company), country: s(w.country), company_info: s(w.info), position: s(w.position),
      department: kitchen ? 'kitchen' : s(d.department), applied_for: kr || s(d.position), cuisine: kitchen ? s(w.cuisine) : '',
      guests_per_day: g1 && g2 && g1 !== g2 ? `${Math.min(g1, g2)}–${Math.max(g1, g2)}` : String(g1 || g2 || ''),
      period: `${w.start || ''} – ${w.present ? 'present' : w.end || ''}`,
    };
  }).filter((j) => j.company || j.position);
}
/** Duties come as a list (one box per duty in the form); older saves held one text with a duty per line. */
export function dutyLines(t) {
  return (Array.isArray(t) ? t.map((x) => String(x == null ? '' : x)) : String(t || '').split(/\r?\n/)).map((x) => x.replace(/^\s*(?:[-•*·▪●]|\d+[.)])\s*/, '').trim()).filter(Boolean).slice(0, 40);
}

/** Builds what the CV shows. en = translations from textsToTranslate (same keys); missing keys fall back to what the candidate typed. */
export function buildView(d, en = {}, now = new Date()) {
  const T = (k, raw) => { const v = en && en[k]; return typeof v === 'string' && v.trim() ? v.trim() : s(raw); };
  const age = ageOn(d.birth_date, now);
  const h = num(d.height), w = num(d.weight);
  const passport = d.passport_process ? 'On Process' : up(d.passport_no);
  const place = nameCase(T('birth_place', d.birth_place));
  const personal = [
    ['Name', nameCase(d.name)],
    ['Place, Date of Birth', [place, longDate(d.birth_date)].filter(Boolean).join(', ')],
    ['Age', age != null ? `${age} years old` : ''],
    ['Gender', GENDER[d.gender] || s(d.gender)],
    ['Height/Weight', h || w ? `${h ? h + 'Cm' : '-'}/${w ? w + 'Kg' : '-'}` : ''],
    ['Marital Status', MARITAL[d.marital] || s(d.marital)],
    ['Nationality', nameCase(T('nationality', d.nationality || 'Indonesia'))],
    ['Passport Number', passport],
  ];
  const education = (d.education || []).filter((e) => s(e.institution) || s(e.major) || e.level).map((e, i) => {
    const lvl = e.level === 'other' ? up(T(`e${i}_level`, e.level_other)) : (EDU[e.level] || '');
    const major = up(T(`e${i}_major`, e.major));
    const inst = up(T(`e${i}_inst`, e.institution));
    let deg = lvl && major ? (e.level === 'course' ? `${major} COURSE` : `${lvl} OF ${major}`) : (lvl || major);
    const yr = s(e.year);
    const l2 = [deg, yr].filter(Boolean).join(' – ');
    return inst ? { l1: inst, l2 } : { l1: l2, l2: '' };
  });
  const kitchen = isKitchen(d);
  const experience = (d.work || []).filter((x) => s(x.company) || s(x.position)).map((x, i) => {
    const comp = up(T(`w${i}_company`, x.company));
    const ctry = up(T(`w${i}_country`, x.country));
    const start = monthYear(x.start), end = x.present ? 'Present' : monthYear(x.end);
    const lines = [];
    const info = infoCase(T(`w${i}_info`, x.info)); if (info) lines.push(`Company Info – ${info}`);
    const g1 = num(x.guests_min), g2 = num(x.guests_max);
    if (g1 || g2) lines.push(`Total Guests/Day – Approximately ${g1 && g2 && g1 !== g2 ? `${Math.min(g1, g2)}–${Math.max(g1, g2)}` : (g1 || g2)} guests/day`);
    if (kitchen) { const c = titleCase(T(`w${i}_cuisine`, x.cuisine)); if (c) lines.push(`Cuisine – ${c}`); }
    const pos = T(`w${i}_position`, x.position); if (pos) lines.push(`Position – ${titleCase(pos)}`);
    const tr = en && Array.isArray(en[`w${i}_duties`]) ? en[`w${i}_duties`].map(s).filter(Boolean) : null;
    const duties = tr && tr.length ? tr : []; // written by the AI; without it the CV has no Job Description part
    return {
      title: [comp, ctry].filter(Boolean).join(' – '),
      period: start || end ? `(${[start, end].filter(Boolean).join(' – ')})` : '',
      lines, duties,
    };
  });
  const kr = isKitchen(d) && KITCHEN_ROLES[d.kitchen_role];
  const pos = kr || T('position', d.position);
  // title: the position as it reads in a file name, "Line Cook" (the CV itself shows it in capitals)
  const title = titleCase(pos).replace(/\b(\p{L})&(\p{L})\b/gu, (m) => m.toUpperCase());
  return { position: up(pos), title, personal, education, experience };
}

/** Which uploads go into the CV, in order. */
export const FILE_KINDS = ['photo', 'passport', 'reference', 'certificate', 'food'];

export const KITCHEN_ROLES = {
  commis: 'Commis', cook: 'Cook', line_cook: 'Line Cook', demi_chef: 'Demi Chef de Partie', cdp: 'Chef de Partie', sous_chef: 'Sous Chef',
  pastry: 'Pastry Cook', baker: 'Baker', butcher: 'Butcher', helper: 'Kitchen Helper', steward: 'Steward',
};
/** Max uploads per kind */
export const FOOD_MIN = 8;
export const FILE_MAX = { photo: 1, passport: 4, reference: 8, certificate: 12, food: 24 };

const str = (v, n = 200) => s(v).slice(0, n);
// Contact details are kept for Elite's own records only and never go on the CV.
export const isEmail = (v) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(s(v));
export function cleanPhone(v) {
  const t = s(v).replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  const n = t.replace(/\D/g, '').length;
  return n >= 8 && n <= 15 ? t : '';
}
const pick = (v, map) => (Object.prototype.hasOwnProperty.call(map, v) ? v : '');
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const ym = (v) => (/^\d{4}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const int = (v, max) => { const n = num(v); return n && n <= max ? n : null; };

/** Keeps only known fields with sane sizes (the form is public, so never trust it). */
export function cleanData(d) {
  d = d && typeof d === 'object' ? d : {};
  const level = { ...EDU };
  return {
    field: pick(d.field, FIELDS),
    position: str(d.position, 120),
    department: d.field === 'manufacture' ? '' : pick(d.department, DEPTS),
    kitchen_role: d.field === 'manufacture' ? '' : pick(d.kitchen_role, { ...KITCHEN_ROLES, other: '' }),
    name: str(d.name, 120), birth_place: str(d.birth_place, 80), birth_date: ymd(d.birth_date),
    gender: pick(d.gender, GENDER),
    height: int(d.height, 250), weight: int(d.weight, 300), marital: pick(d.marital, MARITAL),
    nationality: str(d.nationality, 60), passport_no: str(d.passport_no, 20).replace(/[^A-Za-z0-9]/g, ''), passport_process: !!d.passport_process,
    email: isEmail(d.email) ? s(d.email).toLowerCase().slice(0, 120) : '', phone: cleanPhone(d.phone),
    no_work: !!d.no_work,
    education: (Array.isArray(d.education) ? d.education : []).slice(0, 6).map((e) => ({
      level: pick(e && e.level, level), level_other: str(e && e.level_other, 80), institution: str(e && e.institution, 120),
      major: str(e && e.major, 120), year: /^\d{4}$/.test(String(e && e.year)) ? String(e.year) : '',
    })),
    work: (Array.isArray(d.work) ? d.work : []).slice(0, 10).map((w) => ({
      company: str(w && w.company, 120), country: str(w && w.country, 60), start: ym(w && w.start), end: ym(w && w.end), present: !!(w && w.present),
      info: str(w && w.info, 200),
      guests_min: d.field === 'manufacture' ? null : int(w && w.guests_min, 100000), guests_max: d.field === 'manufacture' ? null : int(w && w.guests_max, 100000),
      cuisine: d.field === 'manufacture' ? '' : str(w && w.cuisine, 120), position: str(w && w.position, 80),
    })),
  };
}

/** What is still missing before the candidate can send (Indonesian labels for the form). */
export function missingFields(d, files) {
  const m = [];
  const need = (ok, label) => { if (!ok) m.push(label); };
  const count = (k) => (files || []).filter((f) => f.kind === k).length;
  need(d.field, 'Bidang (Hospitality / Manufacture)');
  if (d.field !== 'manufacture') need(d.department, 'Departemen');
  if (isKitchen(d)) need(d.kitchen_role, 'Posisi kitchen'); 
  need(d.position || (isKitchen(d) && d.kitchen_role && d.kitchen_role !== 'other'), 'Posisi yang dilamar');
  need(d.name, 'Nama'); need(d.birth_place, 'Tempat lahir'); need(d.birth_date && ageOn(d.birth_date) != null, 'Tanggal lahir');
  need(d.gender, 'Jenis kelamin');
  need(d.height, 'Tinggi badan'); need(d.weight, 'Berat badan'); need(d.marital, 'Status pernikahan'); need(d.nationality, 'Kewarganegaraan');
  need(d.passport_process || d.passport_no, 'Nomor paspor');
  need((d.education || []).some((e) => e.institution && e.level), 'Pendidikan');
  (d.work || []).forEach((w, i) => {
    const n = i + 1;
    need(w.company, `Nama perusahaan (pengalaman ${n})`); need(w.country, `Negara (pengalaman ${n})`);
    need(w.start, `Bulan mulai (pengalaman ${n})`); need(w.present || w.end, `Bulan selesai (pengalaman ${n})`);
    need(w.position, `Posisi (pengalaman ${n})`);
  });
  need(d.no_work || (d.work || []).length, 'Pengalaman kerja');
  need(d.email, 'Email (valid)'); need(d.phone, 'Nomor HP');
  need(count('photo'), 'Foto full body');
  need(d.passport_process || count('passport'), 'Foto/scan paspor');
  if (needsFoodPhotos(d) && count('food') < FOOD_MIN) need(false, `Foto ${isKitchen(d) ? 'makanan' : 'minuman'} minimal ${FOOD_MIN} (sekarang ${count('food')})`);
  return m;
}

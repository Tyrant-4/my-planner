'use strict';
/* ============================================================
   My Planner · core — state, i18n, dates (Hijri+Gregorian),
   storage (localStorage + IndexedDB), components, router
   ============================================================ */

/* ---------- tiny helpers ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(3)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const uid = () => Math.random().toString(36).slice(2, 10);
const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }
function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
}
function mix(a, b, t) { const pa = hexToRgb(a), pb = hexToRgb(b); return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)} ${Math.round(pa[1] + (pb[1] - pa[1]) * t)} ${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`; }

/* ---------- i18n ---------- */
const STR = {
  ar: {
    today: 'اليوم', week: 'الأسبوع', month: 'الشهر', year: 'السنة', trackers: 'المتابعات',
    finance: 'المالية', more: 'المزيد', settings: 'الإعدادات',
    topPriorities: 'أهم ٣ أولويات', tasks: 'المهام', schedule: 'جدول الساعات', appointments: 'المواعيد',
    water: 'شرب الماء', meals: 'الوجبات', notes: 'ملاحظات', breakfast: 'الفطور', lunch: 'الغداء',
    dinner: 'العشاء', snacks: 'سناك', goals: 'الأهداف', events: 'أهم المواعيد والمناسبات',
    wishlist: 'قائمة الأمنيات', achievements: 'إنجازات السنة', yearCalendar: 'التقويم السنوي',
    monthGoals: 'أهداف الشهر', monthTasks: 'المهام الشهرية', occasions: 'المناسبات وأعياد الميلاد',
    budget: 'ميزانية الشهر', income: 'الدخل', expenses: 'المصروفات', purchases: 'المشتريات',
    bills: 'الفواتير', savings: 'أهداف الادخار', savingsGoal: 'هدف ادخار', target: 'الهدف',
    saved: 'المُدَخَّر', add: 'إضافة', addTask: 'أضف مهمة…', save: 'حفظ', saved_: 'تم الحفظ',
    delete: 'حذف', cancel: 'إلغاء', confirm: 'تأكيد', todayBtn: 'اليوم', prev: 'السابق', next: 'التالي',
    habits: 'عادات', mood: 'المزاج', sleep: 'النوم', fitness: 'اللياقة',
    habitName: 'اسم العادة…', bed: 'وقت النوم', wake: 'وقت الاستيقاظ', quality: 'الجودة',
    activity: 'النشاط', minutes: 'الدقائق', glasses: 'كوب', glassesToday: 'أكواب اليوم',
    shopping: 'قائمة التسوق', restaurants: 'المطاعم والأماكن', ideas: 'أفكار ومشاريع',
    drawing: 'الرسم', yearSummary: 'ملخص نهاية السنة', notesPages: 'صفحات الملاحظات',
    linedNotes: 'ملاحظات مسطرة', blankPage: 'صفحة فارغة', newNote: 'ملاحظة جديدة',
    name: 'الاسم', place: 'المكان', rating: 'التقييم', ideaTitle: 'عنوان الفكرة…', ideaBody: 'تفاصيل…',
    status: 'الحالة', idea: 'فكرة', active: 'جارية', done: 'منجزة',
    language: 'اللغة', theme: 'المظهر', textColor: 'لون الخط', bgColor: 'لون الخلفية',
    accentColor: 'لون التمييز', weekStarts: 'بداية الأسبوع', sat: 'السبت', sun: 'الأحد', mon: 'الاثنين',
    exportData: 'تصدير نسخة احتياطية', importData: 'استيراد نسخة احتياطية', resetData: 'مسح كل البيانات',
    resetConfirm: 'سيتم حذف كل البيانات نهائياً. متأكد؟', exportOk: 'تم التصدير', importOk: 'تم الاستيراد',
    includeAttachments: 'تضمين الصور والمستندات', installHint: 'للتثبيت على آيفون: افتح في Safari ← زر المشاركة ← "إضافة إلى الشاشة الرئيسية".',
    storageUsed: 'المساحة المستخدمة', about: 'حول', version: 'الإصدار',
    attach: 'إرفاق صور/مستندات', fileTooBig: 'الملف كبير جداً (الحد 8 ميجابايت)',
    quotaWarn: 'تعذّر الحفظ — مساحة التخزين ممتلئة', reset: 'إعادة الضبط', clear: 'مسح',
    pen: 'قلم', eraser: 'ممحاة', size: 'الحجم', saveDrawing: 'حفظ الرسمة', gallery: 'المعرض',
    avgMood: 'متوسط المزاج', avgSleep: 'متوسط النوم', totalGlasses: 'إجمالي الأكواب',
    weekMinutes: 'دقائق هذا الأسبوع', balance: 'الرصيد', desc: 'البيان', amount: 'المبلغ',
    category: 'التصنيف', date: 'التاريخ', dueDay: 'يوم الاستحقاق', paid: 'مدفوعة', source: 'المصدر',
    noItems: 'لا توجد عناصر بعد', openDay: 'فتح اليوم', yearOf: 'سنة', reflection: 'تأملات وخلاصة السنة',
    autoStats: 'إحصاءات تلقائية', daysLogged: 'أيام مسجّلة', tasksDone: 'مهام منجزة',
    habitsDone: 'يوم عادة منجز', selectDay: 'اختر يوماً من التقويم', langBtn: 'EN',
    waterGoalHint: 'اضغط على الكوب لتحديده كمُشَرَب', themePresets: 'أنماط جاهزة',
    customColors: 'ألوان مخصصة', dataSection: 'البيانات', general: 'عام', quickInstall: 'التثبيت على الجوال',
    dayNames: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    summaryOf: 'ملخص سنة', money: 'م',
  },
  en: {
    today: 'Today', week: 'Week', month: 'Month', year: 'Year', trackers: 'Trackers',
    finance: 'Finance', more: 'More', settings: 'Settings',
    topPriorities: 'Top 3 Priorities', tasks: 'Tasks', schedule: 'Hourly Schedule', appointments: 'Appointments',
    water: 'Water', meals: 'Meals', notes: 'Notes', breakfast: 'Breakfast', lunch: 'Lunch',
    dinner: 'Dinner', snacks: 'Snacks', goals: 'Goals', events: 'Key Dates & Occasions',
    wishlist: 'Wishlist', achievements: "Year's Achievements", yearCalendar: 'Year Calendar',
    monthGoals: "Month's Goals", monthTasks: 'Monthly Tasks', occasions: 'Occasions & Birthdays',
    budget: 'Monthly Budget', income: 'Income', expenses: 'Expenses', purchases: 'Purchases',
    bills: 'Bills', savings: 'Savings Goals', savingsGoal: 'Savings goal', target: 'Target',
    saved: 'Saved', add: 'Add', addTask: 'Add a task…', save: 'Save', saved_: 'Saved',
    delete: 'Delete', cancel: 'Cancel', confirm: 'Confirm', todayBtn: 'Today', prev: 'Prev', next: 'Next',
    habits: 'Habits', mood: 'Mood', sleep: 'Sleep', fitness: 'Fitness',
    habitName: 'Habit name…', bed: 'Bedtime', wake: 'Wake time', quality: 'Quality',
    activity: 'Activity', minutes: 'Minutes', glasses: 'glass', glassesToday: 'Glasses today',
    shopping: 'Shopping List', restaurants: 'Restaurants & Places', ideas: 'Ideas & Projects',
    drawing: 'Drawing', yearSummary: 'Year Summary', notesPages: 'Notes Pages',
    linedNotes: 'Lined Notes', blankPage: 'Blank Page', newNote: 'New note',
    name: 'Name', place: 'Place', rating: 'Rating', ideaTitle: 'Idea title…', ideaBody: 'Details…',
    status: 'Status', idea: 'Idea', active: 'Active', done: 'Done',
    language: 'Language', theme: 'Theme', textColor: 'Text color', bgColor: 'Background color',
    accentColor: 'Accent color', weekStarts: 'Week starts', sat: 'Saturday', sun: 'Sunday', mon: 'Monday',
    exportData: 'Export backup', importData: 'Import backup', resetData: 'Reset all data',
    resetConfirm: 'All data will be permanently deleted. Are you sure?', exportOk: 'Exported', importOk: 'Imported',
    includeAttachments: 'Include images & documents', installHint: 'To install on iPhone: open in Safari → Share → “Add to Home Screen”.',
    storageUsed: 'Storage used', about: 'About', version: 'Version',
    attach: 'Attach photos/docs', fileTooBig: 'File too large (8 MB max)',
    quotaWarn: 'Could not save — storage full', reset: 'Reset', clear: 'Clear',
    pen: 'Pen', eraser: 'Eraser', size: 'Size', saveDrawing: 'Save drawing', gallery: 'Gallery',
    avgMood: 'Avg mood', avgSleep: 'Avg sleep', totalGlasses: 'Total glasses',
    weekMinutes: 'Minutes this week', balance: 'Balance', desc: 'Description', amount: 'Amount',
    category: 'Category', date: 'Date', dueDay: 'Due day', paid: 'Paid', source: 'Source',
    noItems: 'Nothing here yet', openDay: 'Open day', yearOf: 'Year', reflection: 'Year reflection',
    autoStats: 'Auto stats', daysLogged: 'Days logged', tasksDone: 'Tasks done',
    habitsDone: 'Habit days done', selectDay: 'Pick a day in the calendar', langBtn: 'عربي',
    waterGoalHint: 'Tap a glass to mark it drunk', themePresets: 'Presets',
    customColors: 'Custom colors', dataSection: 'Data', general: 'General', quickInstall: 'Install on phone',
    dayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    summaryOf: 'Summary of', money: '',
  }
};
function t(k) { const l = S.meta.lang; return (STR[l] && STR[l][k]) || STR.en[k] || k; }

/* ---------- state ---------- */
const LS_KEY = '***';
const DEFAULTS = {
  meta: { lang: 'ar', weekStart: 6, bg: '#f6f4ee', fg: '#2d2a26', accent: '#0f766e', preset: 'paper', lastView: 'daily' },
  daily: {}, weekly: {}, monthly: {}, yearly: {},
  trackers: { habits: [], habitLog: {}, mood: {}, sleep: {}, fitness: [] },
  finance: {}, notes: [], shopping: [], restaurants: [], ideas: [], yearSummary: {}
};
let S;
function deepMerge(base, over) {
  if (over === undefined) return base;
  const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  if (isObj(base) && isObj(over)) { const out = { ...base }; for (const k of Object.keys(over)) out[k] = deepMerge(base[k], over[k]); return out; }
  return over;
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    S = raw ? deepMerge(structuredClone(DEFAULTS), JSON.parse(raw)) : structuredClone(DEFAULTS);
  } catch (e) { S = structuredClone(DEFAULTS); }
}
const saveNow = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { toast(t('quotaWarn')); } };
const save = debounce(saveNow, 300);

/* period record getters (create-on-demand) */
const D = (k) => (S.daily[k] ||= { priorities: ['', '', ''], tasks: [], schedule: {}, appointments: [], water: 0, meals: {}, notes: '' });
const W = (k) => (S.weekly[k] ||= { priorities: ['', '', ''], tasks: [], appointments: [], shopping: [], notes: '' });
const M = (k) => (S.monthly[k] ||= { goals: '', events: [], tasks: [], occasions: [], budget: { income: '', expenses: [], notes: '' } });
const Y = (k) => (S.yearly[k] ||= { goals: '', events: [], wishlist: [], achievements: [] });
const F = (k) => (S.finance[k] ||= { income: [], expenses: [], purchases: [], bills: [], savings: [] });
const TK = () => S.trackers;

/* ---------- dates ---------- */
function todayDate() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function monthKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function weekStartOf(d) { const off = (d.getDay() - S.meta.weekStart + 7) % 7; return addDays(d, -off); }
function weekKey(d) { return dayKey(weekStartOf(d)); }
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); r.setHours(0, 0, 0, 0); return r; }
function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function loc() { return S.meta.lang === 'ar' ? 'ar' : 'en-GB'; }

/* Hijri via Intl (islamic-umalqura). Graceful: returns null parts on failure. */
const _hijriFmt = {};
function hijriParts(d) {
  const key = 'h' + S.meta.lang;
  try {
    if (!_hijriFmt[key]) _hijriFmt[key] = new Intl.DateTimeFormat(
      S.meta.lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
    const o = {};
    for (const p of _hijriFmt[key].formatToParts(d)) if (p.type !== 'literal') o[p.type] = p.value;
    return o;
  } catch (e) { return null; }
}
function hijriShort(d) { const o = hijriParts(d); return o ? `${o.day} ${o.month}` : ''; }
function hijriFull(d) { const o = hijriParts(d); return o ? `${o.day} ${o.month} ${o.year}` : ''; }
function gregFull(d) { return new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(d); }
function gregMonth(d) { return new Intl.DateTimeFormat(loc(), { month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(d); }
function gregShort(d) { return new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'short', numberingSystem: 'latn' }).format(d); }
function weekdayShort(dow) { return (S.meta.lang === 'ar' ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[dow]; }
function weekDayNames() { return [...Array(7)].map((_, i) => weekdayShort((S.meta.weekStart + i) % 7)); }
/* month grid: weeks starting at weekStart covering the month */
function monthGrid(y, m) {
  const first = new Date(y, m, 1);
  const start = weekStartOf(first);
  const last = new Date(y, m, daysInMonth(y, m));
  const weeks = Math.ceil((Math.round((last - start) / 86400000) + 1) / 7);
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    cells.push({ d, inMonth: d.getMonth() === m });
  }
  return cells;
}

/* ---------- theme ---------- */
const PRESETS = [
  { id: 'paper', bg: '#f6f4ee', fg: '#2d2a26' },
  { id: 'white', bg: '#ffffff', fg: '#1f2937' },
  { id: 'sepia', bg: '#f4ecd8', fg: '#5b4636' },
  { id: 'dark', bg: '#171a1f', fg: '#e7e5e0' },
  { id: 'mint', bg: '#eef7f2', fg: '#1f3d33' },
  { id: 'rose', bg: '#fdf0f0', fg: '#4a2c33' },
  { id: 'sky', bg: '#eef4fb', fg: '#1e3a5f' },
  { id: 'lavender', bg: '#f3effa', fg: '#3d2c5e' }
];
function applyTheme() {
  const r = document.documentElement, m = S.meta;
  r.lang = m.lang; r.dir = m.lang === 'ar' ? 'rtl' : 'ltr';
  r.style.setProperty('--bg', m.bg);
  r.style.setProperty('--fg', m.fg);
  r.style.setProperty('--accent', m.accent);
  r.style.setProperty('--card', mix(m.bg, m.fg, 0.035));
  r.style.setProperty('--border', mix(m.bg, m.fg, 0.22));
  r.style.setProperty('--muted', mix(m.bg, m.fg, 0.55));
  r.style.setProperty('--accent-soft', mix(m.bg, m.accent, 0.14));
  $('#btn-lang').textContent = t('langBtn');
  $('#brand-name').textContent = S.meta.lang === 'ar' ? 'مخطّتي' : 'My Planner';
  document.title = S.meta.lang === 'ar' ? 'مخطّتي · My Planner' : 'My Planner · مخطّتي';
}

/* ---------- toast / modal / sheet ---------- */
let _toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(_toastTimer); _toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}
function openOverlay(node, bottom = false) {
  const ov = h('div', { class: 'overlay' + (bottom ? ' bottom' : ''), onclick: (e) => { if (e.target === ov) ov.remove(); } });
  ov.append(node); $('#overlay-root').append(ov); return ov;
}
function modal(title, contentNode, { onConfirm, confirmLabel } = {}) {
  const ov = openOverlay(h('div', { class: 'dialog' },
    title ? h('h3', {}, title) : null, contentNode,
    h('div', { class: 'btns' },
      h('button', { class: 'chip-btn', type: 'button', onclick: () => ov.remove() }, t('cancel')),
      onConfirm ? h('button', { class: 'chip-btn primary', type: 'button', onclick: () => { onConfirm(); ov.remove(); } }, confirmLabel || t('confirm')) : null)));
  return ov;
}
function confirmDlg(msg) {
  return new Promise((res) => {
    const box = h('p', { style: 'margin:0' }, msg);
    const ov = modal('', box, { onConfirm: () => res(true), confirmLabel: t('confirm') });
    ov.addEventListener('remove', () => {}); // noop
    // if dismissed via backdrop, resolve false
    const obs = new MutationObserver(() => { if (!ov.isConnected) { obs.disconnect(); res(false); } });
    obs.observe($('#overlay-root'), { childList: true, subtree: true });
  });
}
function sheet(title, contentNode) {
  const ov = openOverlay(h('div', { class: 'sheetbox' },
    title ? h('h3', { style: 'margin:0 0 12px' }, title) : null, contentNode), true);
  return ov;
}
function lightbox(url) {
  const img = h('img', { class: 'lightbox-img', src: url, alt: '' });
  openOverlay(h('div', { style: 'display:flex;justify-content:center', onclick: (e) => { if (e.target.closest('.overlay')) e.target.closest('.overlay').remove(); } }, img));
}

/* ---------- IndexedDB attachments ---------- */
let _idb;
function idb() {
  return new Promise((res, rej) => {
    if (_idb) return res(_idb);
    const rq = indexedDB.open('myplanner-files', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('files', { keyPath: 'id', autoIncrement: true }).createIndex('byPage', 'page');
    rq.onsuccess = () => { _idb = rq.result; res(_idb); };
    rq.onerror = () => rej(rq.error);
  });
}
async function addFile(page, file) {
  const db = await idb();
  return new Promise((res, rej) => {
    const rec = { page, name: file.name, type: file.type || '', size: file.size, blob: file, added: Date.now() };
    const rq = db.transaction('files', 'readwrite').objectStore('files').add(rec);
    rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error);
  });
}
async function listFiles(page) {
  const db = await idb();
  return new Promise((res, rej) => {
    const out = [];
    const rq = db.transaction('files').objectStore('files').index('byPage').openCursor(IDBKeyRange.only(page));
    rq.onsuccess = () => { const c = rq.result; if (c) { out.push(c.value); c.continue(); } else res(out); };
    rq.onerror = () => rej(rq.error);
  });
}
async function delFile(id) { const db = await idb(); db.transaction('files', 'readwrite').objectStore('files').delete(id); }
async function allFiles() {
  const db = await idb();
  return new Promise((res, rej) => {
    const out = [];
    const rq = db.transaction('files').objectStore('files').openCursor();
    rq.onsuccess = () => { const c = rq.result; if (c) { out.push(c.value); c.continue(); } else res(out); };
    rq.onerror = () => rej(rq.error);
  });
}

/* ---------- attachment bar component ---------- */
function attachmentBar(pageKey) {
  const row = h('div', { class: 'attach-row' });
  const input = h('input', { type: 'file', multiple: true, accept: 'image/*,.pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx', hidden: true });
  input.addEventListener('change', async () => {
    for (const f of input.files) {
      if (f.size > 8 * 1024 * 1024) { toast(t('fileTooBig')); continue; }
      await addFile(pageKey, f);
    }
    input.value = ''; refresh();
  });
  const btn = h('button', { class: 'chip-btn', type: 'button', onclick: () => input.click() }, '＋ ' + t('attach'));
  async function refresh() {
    row.innerHTML = '';
    const files = await listFiles(pageKey);
    for (const f of files) row.append(fileChip(f, refresh));
  }
  refresh();
  return h('div', {}, btn, input, row);
}
function fileChip(f, refresh) {
  if (f.type.startsWith('image/')) {
    const url = URL.createObjectURL(f.blob);
    const img = h('img', { class: 'attach-img', src: url, alt: f.name, onclick: () => lightbox(url) });
    const del = h('button', { class: 'doc-del', type: 'button', 'aria-label': t('delete'), onclick: async (e) => { e.stopPropagation(); await delFile(f.id); refresh(); } }, '✕');
    return h('div', { class: 'attach-item' }, img, del);
  }
  const open = () => { const a = h('a', { href: URL.createObjectURL(f.blob), download: f.name }); document.body.append(a); a.click(); a.remove(); };
  const chip = h('button', { class: 'attach-doc', type: 'button', onclick: open },
    h('span', {}, '📄'), h('span', { class: 'doc-name' }, f.name), h('span', { class: 'doc-size' }, fmtSize(f.size)));
  const del = h('button', { class: 'doc-del', type: 'button', 'aria-label': t('delete'), onclick: async (e) => { e.stopPropagation(); await delFile(f.id); refresh(); } }, '✕');
  return h('div', { class: 'attach-item' }, chip, del);
}

/* ---------- shared components ---------- */
function card(title, icon, ...kids) {
  return h('section', { class: 'card' },
    title ? h('h3', {}, icon ? h('span', { class: 'ico' }, icon) : null, title) : null, ...kids);
}
function textareaField(value, onChange, { rows = 4, ruled = false, placeholder = '' } = {}) {
  const ta = h('textarea', { class: 'input' + (ruled ? ' ruled' : ''), rows, placeholder, oninput: (e) => { onChange(e.target.value); save(); } });
  ta.value = value || '';
  return ta;
}
function inputField(value, onChange, attrs = {}) {
  const inp = h('input', { class: 'input', ...attrs, oninput: (e) => { onChange(e.target.value); save(); } });
  inp.value = value || '';
  return inp;
}
function taskEditor(items, { placeholder } = {}) {
  const list = h('div', { class: 'task-rows' });
  function render() {
    list.innerHTML = '';
    items.forEach((it, i) => {
      const cb = h('input', { type: 'checkbox' }); cb.checked = !!it.done;
      cb.addEventListener('change', () => { it.done = cb.checked; save(); render(); });
      const del = h('button', { class: 'row-del', type: 'button', 'aria-label': t('delete'), onclick: () => { items.splice(i, 1); save(); render(); } }, '✕');
      list.append(h('div', { class: 'task-row' + (it.done ? ' done' : '') }, cb, h('span', { class: 'task-text' }, it.text), del));
    });
  }
  const inp = h('input', { class: 'input', type: 'text', placeholder: placeholder || t('addTask') });
  const add = () => { const v = inp.value.trim(); if (!v) return; items.push({ id: uid(), text: v, done: false }); inp.value = ''; save(); render(); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  render();
  return h('div', {}, list, h('div', { class: 'add-row' }, inp, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')));
}
function textListEditor(items) {
  return taskEditor(items);
}
function timeTextEditor(items) {
  const list = h('div', { class: 'task-rows' });
  function render() {
    list.innerHTML = '';
    items.forEach((it, i) => {
      const ti = h('input', { class: 'input', type: 'time', style: 'width:110px;flex-shrink:0', value: it.time || '' });
      ti.addEventListener('change', () => { it.time = ti.value; save(); });
      const tx = h('input', { class: 'input', type: 'text', value: it.text || '', oninput: (e) => { it.text = e.target.value; save(); } });
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { items.splice(i, 1); save(); render(); } }, '✕');
      list.append(h('div', { class: 'task-row' }, ti, tx, del));
    });
  }
  const ti = h('input', { class: 'input', type: 'time', style: 'width:110px;flex-shrink:0' });
  const tx = h('input', { class: 'input', type: 'text' });
  const add = () => { if (!tx.value.trim()) return; items.push({ time: ti.value, text: tx.value.trim() }); ti.value = ''; tx.value = ''; save(); render(); };
  tx.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  render();
  return h('div', {}, list, h('div', { class: 'add-row' }, ti, tx, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')));
}
function waterWidget(getVal, setVal, goal = 8) {
  const row = h('div', { class: 'glass-row' });
  function render() {
    row.innerHTML = '';
    const v = getVal();
    for (let i = 1; i <= goal; i++) {
      const g = h('button', { class: 'glass' + (i <= v ? ' filled' : ''), type: 'button', 'aria-label': i, onclick: () => { setVal(i === v ? i - 1 : i); save(); render(); } });
      row.append(g);
    }
    row.append(h('span', { class: 'hint', style: 'align-self:center' }, `${v}/${goal} · ${t('waterGoalHint')}`));
  }
  render();
  return row;
}
function starsWidget(getVal, setVal, max = 5) {
  const row = h('div', { class: 'stars' });
  function render() {
    row.innerHTML = '';
    const v = getVal() || 0;
    for (let i = 1; i <= max; i++) row.append(h('button', { class: 'star' + (i <= v ? ' on' : ''), type: 'button', onclick: () => { setVal(i); save(); render(); } }, '★'));
  }
  render();
  return row;
}
function monthNav(onChange, getCursor) {
  const prev = h('button', { class: 'navbtn', type: 'button', 'aria-label': t('prev'), onclick: () => onChange(-1) }, '‹');
  const next = h('button', { class: 'navbtn', type: 'button', 'aria-label': t('next'), onclick: () => onChange(1) }, '›');
  const todayBtn = h('button', { class: 'chip-btn', type: 'button', onclick: () => { getCursor(); } }, t('todayBtn'));
  return h('div', { style: 'display:flex;gap:6px' }, prev, todayBtn, next);
}
function pageHead(titleHTML, hijriText, navNode) {
  return h('div', { class: 'pagehead' },
    h('div', { class: 'titles' }, h('h1', {}, titleHTML), hijriText ? h('div', { class: 'hijri' }, hijriText) : null),
    navNode || null);
}
function dayCell(d, { mini = false, onDay } = {}) {
  const cell = h('button', { class: 'day-cell' + (dayKey(d) === dayKey(todayDate()) ? ' today' : ''), type: 'button', onclick: () => onDay && onDay(d) },
    h('span', { class: 'g' }, String(d.getDate())), mini ? null : h('span', { class: 'hh' }, (hijriParts(d) || {}).day || ''));
  return cell;
}
function monthCalendar(y, m, onDay, { mini = false } = {}) {
  const grid = h('div', { class: 'cal-grid' });
  const head = h('div', { class: 'cal-head' });
  for (const n of weekDayNames()) head.append(h('div', {}, mini ? n.slice(0, mini === 2 ? 1 : 2) : n));
  for (const c of monthGrid(y, m)) {
    if (!c.inMonth) { grid.append(h('div', { class: 'day-cell empty' })); continue; }
    grid.append(dayCell(c.d, { mini, onDay }));
  }
  return h('div', {}, head, grid);
}

/* ---------- export / import ---------- */
function blobToB64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej; r.readAsDataURL(blob);
  });
}
async function exportData(includeAttachments) {
  const files = includeAttachments ? await allFiles() : [];
  const payload = { app: 'myplanner', version: 1, exportedAt: new Date().toISOString(), state: S, files: [] };
  for (const f of files) payload.files.push({ page: f.page, name: f.name, type: f.type, b64: await blobToB64(f.blob) });
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `myplanner-backup-${dayKey(todayDate())}.json` });
  document.body.append(a); a.click(); a.remove();
  toast(t('exportOk'));
}
async function importData(file) {
  try {
    const payload = JSON.parse(await file.text());
    if (!payload || payload.app !== 'myplanner') throw new Error('bad file');
    if (!(await confirmDlg(t('resetConfirm') + ' ' + t('importData') + '?'))) return;
    S = deepMerge(structuredClone(DEFAULTS), payload.state);
    saveNow();
    // restore attachments
    const db = await idb();
    await new Promise((res) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').clear(); tx.oncomplete = res; });
    for (const f of (payload.files || [])) {
      const bin = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
      await addFile(f.page, new File([bin], f.name, { type: f.type }));
    }
    applyTheme(); renderChrome(); renderView();
    toast(t('importOk'));
  } catch (e) { toast('⚠ ' + e.message); }
}

/* ---------- router / chrome ---------- */
const NAV = [
  { id: 'daily', icon: '☀️', label: 'today' },
  { id: 'weekly', icon: '🗓️', label: 'week' },
  { id: 'monthly', icon: '📅', label: 'month' },
  { id: 'yearly', icon: '🌟', label: 'year' },
  { id: 'trackers', icon: '✅', label: 'trackers' },
  { id: 'finance', icon: '💰', label: 'finance' },
  { id: 'more', icon: '📌', label: 'more' },
  { id: 'settings', icon: '⚙️', label: 'settings' }
];
const TABBAR_IDS = ['daily', 'weekly', 'monthly', 'trackers', 'more'];
let route = { view: 'daily', params: {} };
function go(view, params = {}) {
  route = { view, params };
  S.meta.lastView = view; save();
  renderChrome(); renderView();
  window.scrollTo({ top: 0 });
}
function renderChrome() {
  const sb = $('#sidebar'); sb.innerHTML = '';
  for (const n of NAV) {
    sb.append(h('button', { class: 'navitem' + (route.view === n.id ? ' active' : ''), type: 'button', onclick: () => go(n.id) },
      h('span', { class: 'ico' }, n.icon), t(n.label)));
  }
  const tb = $('#tabbar'); tb.innerHTML = '';
  for (const id of TABBAR_IDS) {
    const n = NAV.find((x) => x.id === id);
    tb.append(h('button', { class: 'tabitem' + (route.view === id ? ' active' : ''), type: 'button', onclick: () => go(id) },
      h('span', { class: 'ico' }, n.icon), t(n.label)));
  }
  $('#tb-title').textContent = routeTitle();
}
function routeTitle() {
  const p = route.params;
  if (route.view === 'daily') return gregFull(p.date ? parseKey(p.date) : todayDate());
  if (route.view === 'weekly') { const s = parseKey(p.date ? weekKey(parseKey(p.date)) : weekKey(todayDate())); return `${gregShort(s)} — ${gregShort(addDays(s, 6))}`; }
  if (route.view === 'monthly') return gregMonth(parseKey((p.date || dayKey(todayDate())) + '-01'));
  if (route.view === 'yearly') return String(p.year || todayDate().getFullYear());
  return t(route.view) || '';
}

/* ---------- boot ---------- */
loadState();
applyTheme();
$('#btn-lang').addEventListener('click', () => {
  S.meta.lang = S.meta.lang === 'ar' ? 'en' : 'ar';
  save(); applyTheme(); renderChrome(); renderView();
});
$('#btn-theme').addEventListener('click', () => { sheet(t('theme'), themeEditor()); });
function renderView() {
  const v = $('#view'); v.innerHTML = '';
  (window.VIEWS[route.view] || window.VIEWS.daily)(v, route.params);
}
function themeEditor() {
  const box = h('div', {});
  box.append(h('h4', { style: 'margin:4px 0 8px' }, t('themePresets')));
  const swRow = h('div', { class: 'swatch-row' });
  for (const p of PRESETS) {
    const sw = h('button', { class: 'swatch' + (S.meta.preset === p.id ? ' active' : ''), type: 'button', style: `background:linear-gradient(135deg,${p.bg} 50%,${p.fg} 50%)`, title: p.id, onclick: () => { S.meta.bg = p.bg; S.meta.fg = p.fg; S.meta.preset = p.id; save(); applyTheme(); renderView(); themeEditorRefresh(swRow); } });
    swRow.append(sw);
  }
  box.append(swRow);
  box.append(h('h4', { style: 'margin:14px 0 8px' }, t('customColors')));
  box.append(colorFieldRow('textColor', 'fg'), colorFieldRow('bgColor', 'bg'), colorFieldRow('accentColor', 'accent'));
  box.append(h('h4', { style: 'margin:14px 0 8px' }, t('weekStarts')));
  const seg = h('div', { class: 'seg' });
  for (const [val, label] of [[6, 'sat'], [0, 'sun'], [1, 'mon']]) {
    seg.append(h('button', { class: S.meta.weekStart === val ? 'active' : '', type: 'button', onclick: (e) => { S.meta.weekStart = val; save(); renderChrome(); renderView(); $$('.seg button', box).forEach(b => b.classList.remove('active')); e.target.classList.add('active'); } }, t(label)));
  }
  box.append(seg);
  function themeEditorRefresh(row) { [...row.children].forEach((c, i) => c.classList.toggle('active', PRESETS[i].id === S.meta.preset)); }
  return box;
}
function colorFieldRow(labelKey, metaKey) {
  const inp = h('input', { type: 'color', value: S.meta[metaKey] });
  inp.addEventListener('input', () => { S.meta[metaKey] = inp.value; S.meta.preset = 'custom'; save(); applyTheme(); });
  return h('div', { class: 'color-field' }, inp, h('span', {}, t(labelKey)));
}
/* boot happens at the end of views.js (VIEWS must exist first) */
/* flush pending saves when the page is hidden/closed — critical on iOS */
addEventListener('pagehide', saveNow);
addEventListener('beforeunload', saveNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });


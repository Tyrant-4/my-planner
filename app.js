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
function mix(a, b, t) { const pa = hexToRgb(a), pb = hexToRgb(b); return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)} ${Math.round(pa[1] + (pb[1] - pb[1]) * t)} ${Math.round(pa[2] + (pb[2] - pb[2]) * t)})`; }

/* ---------- self-drawn icon set (no emoji glyphs, no external assets) ---------- */
const FONT_STACKS = {
  rounded: 'ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif',
  modern: 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',
  naskh: '"Noto Naskh Arabic","Scheherazade New","Traditional Arabic","Geeza Pro","Al Bayan",Georgia,serif'
};
const ICON_PATHS = {
  sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/>',
  week: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v3.6M16 3v3.6M7.5 13h3M13.5 13h3M7.5 16.5h3M13.5 16.5h3"/>',
  month: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v3.6M16 3v3.6"/><circle class="f" cx="12" cy="14.5" r="1.6"/>',
  sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9zM18.6 15.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
  check: '<circle cx="12" cy="12" r="8.6"/><path d="M8.3 12.2l2.6 2.6 4.8-5"/>',
  wallet: '<rect x="3.5" y="6" width="17" height="13" rx="3.5"/><path d="M3.5 9.5h17M16.4 13.5h.9"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2.4"/><rect x="13" y="4" width="7" height="7" rx="2.4"/><rect x="4" y="13" width="7" height="7" rx="2.4"/><rect x="13" y="13" width="7" height="7" rx="2.4"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 12h3M13 12h7M4 17h11M20 17h0"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>',
  star: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  heart: '<path d="M12 20s-7.4-4.6-9.3-9c-1.2-2.8.2-6 3.2-6.6 2-.4 3.9.5 5 2.1 1.1-1.6 3-2.5 5-2.1 3 .6 4.4 3.8 3.2 6.6-1.9 4.4-9.3 9-9.3 9z"/>',
  pin: '<path d="M12 21s-6.5-5.4-6.5-10a6.5 6.5 0 1 1 13 0c0 4.6-6.5 10-6.5 10z"/><circle cx="12" cy="10.6" r="2.3"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
  drop: '<path d="M12 3.4c3.3 4.1 5.6 7.2 5.6 10.2a5.6 5.6 0 1 1-11.2 0c0-3 2.3-6.1 5.6-10.2z"/>',
  bowl: '<path d="M4 12h16a8 8 0 0 1-5.4 7.6l.4 1.4H9l.4-1.4A8 8 0 0 1 4 12z"/><path d="M9.5 8.5c0-1.5 1-1.7 1-3M14.5 8.5c0-1.5 1-1.7 1-3"/>',
  apple: '<path d="M12 8.4c-1-1.2-2.6-1.7-4-1-1.9.9-2.7 3.1-2.1 5.5.7 2.9 3 6.3 6.1 6.3s5.4-3.4 6.1-6.3c.6-2.4-.2-4.6-2.1-5.5-1.4-.7-3-.2-4 1z"/><path d="M12 8.4c0-2 .9-3.6 2.5-4.4"/>',
  pencil: '<path d="M4 20l.9-3.6L16.6 4.7a2 2 0 0 1 2.8 0 2 2 0 0 1 0 2.8L7.7 19.2 4 20z"/><path d="M14.6 6.8l2.7 2.7"/>',
  clip: '<path d="M8.5 12.5l6-6a3.2 3.2 0 0 1 4.5 4.5l-8 8a4.6 4.6 0 0 1-6.5-6.5l7.4-7.4"/>',
  target: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle class="f" cx="12" cy="12" r="1.4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H5a3 3 0 0 0 3 4M16 5.5h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4v3h-4z"/>',
  gift: '<rect x="4" y="9" width="16" height="4" rx="1"/><rect x="5.5" y="13" width="13" height="7.5" rx="1.6"/><path d="M12 9v11.5M12 9c-1.6 0-4-.6-4-2.6C8 4.9 9.3 4 10.4 4 12 4 12 6.4 12 9zM12 9c1.6 0 4-.6 4-2.6C16 4.9 14.7 4 13.6 4 12 4 12 6.4 12 9z"/>',
  coins: '<ellipse cx="9.5" cy="7.5" rx="5.5" ry="2.6"/><path d="M4 7.5v4c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6v-4"/><path d="M14.8 10.4c2.9.2 5.2 1.3 5.2 2.6v4c0 1.4-2.5 2.6-5.5 2.6-2.4 0-4.5-.8-5.2-1.9"/>',
  cash: '<rect x="3.5" y="7" width="17" height="10" rx="2.2"/><circle cx="12" cy="12" r="2.4"/><path d="M6.6 10v4M17.4 10v4"/>',
  bag: '<path d="M6 8h12l1.2 12H4.8zM9 8V6.5a3 3 0 0 1 6 0V8"/>',
  file: '<path d="M6.5 3.5h7l4.5 4.5v12.5h-11.5zM13 3.8V8h4.4"/><path d="M9 12.5h6M9 16h6"/>',
  bank: '<path d="M4 9.5 12 4.5l8 5M5.5 9.5v8M9.5 9.5v8M14.5 9.5v8M18.5 9.5v8M4 17.5h16M3.5 20.5h17"/>',
  save: '<path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/><path d="M12 4v9M8.6 9.4 12 12.8l3.4-3.4"/><path d="M4.5 13h15"/>',
  repeat: '<path d="M17.5 3.5 20.5 6.5l-3 3"/><path d="M20.5 6.5H8a4 4 0 0 0-4 4v1"/><path d="M6.5 20.5 3.5 17.5l3-3"/><path d="M3.5 17.5H16a4 4 0 0 0 4-4v-1"/>',
  chart: '<path d="M4 20h16M7.5 16.5v-5M12 16.5V7.5M16.5 16.5v-8"/>',
  smile: '<circle cx="12" cy="12" r="8.6"/><path d="M8.6 13.8c.9 1.6 2 2.4 3.4 2.4s2.5-.8 3.4-2.4"/><circle class="f" cx="9.3" cy="10" r="1.1"/><circle class="f" cx="14.7" cy="10" r="1.1"/>',
  moon: '<path d="M20 14.2A8.4 8.4 0 1 1 9.8 4a6.9 6.9 0 0 0 10.2 10.2z"/>',
  pulse: '<path d="M3.5 12h4l2-5 3.5 10 2.5-6 1.5 1h3.5"/>',
  cart: '<circle cx="9.5" cy="19.5" r="1.6"/><circle cx="17" cy="19.5" r="1.6"/><path d="M3.5 4h2.2l2.5 12h10.4l2-8.5H6.6"/>',
  utensils: '<path d="M8 3.5v7M6 3.5v3.5a2 2 0 0 0 4 0V3.5M8 10.5V20.5"/><path d="M15 3.5c-1.4 1-2 2.6-2 4.6 0 1.8.8 2.9 2 3.4v9"/>',
  bulb: '<path d="M9.2 18h5.6M10 21h4"/><path d="M12 3.5a5.8 5.8 0 0 1 3.4 10.4c-.7.6-1.1 1.3-1.2 2.1h-4.4c-.1-.8-.5-1.5-1.2-2.1A5.8 5.8 0 0 1 12 3.5z"/>',
  brush: '<path d="M9 14.5 5.5 18c-.8.8-.6 2 .4 2.4 1.5.6 3-.2 3.6-1l.9-1"/><path d="M9.6 15.4c-.6-2.4.6-5 3-6.6 2.6-1.7 5.6-1.8 7.4-.4l-8.6 8.6c-.7-.4-1.3-1-1.8-1.6z"/>',
  book: '<path d="M12 6.5c-1.8-1.6-4.4-2-8-1.5v13c3.6-.5 6.2-.1 8 1.5 1.8-1.6 4.4-2 8-1.5v-13c-3.6-.5-6.2-.1-8 1.5z"/><path d="M12 6.5v13"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 .3 17c1.4 0 2.2-.9 2.2-2 0-1-.7-1.6-.7-2.4 0-1 .8-1.8 2-1.8h1.8c2 0 3.4-1.5 3.4-3.6 0-3.8-3.9-7.2-9-7.2z"/><circle class="f" cx="8" cy="10" r="1.1"/><circle class="f" cx="12" cy="7.6" r="1.1"/><circle class="f" cx="16" cy="10" r="1.1"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.5 12h17M12 3.5c2.3 2.3 3.5 5.2 3.5 8.5s-1.2 6.2-3.5 8.5c-2.3-2.3-3.5-5.2-3.5-8.5s1.2-6.2 3.5-8.5z"/>',
  download: '<path d="M12 4v10M8.4 10.4 12 14l3.6-3.6"/><path d="M5 16.5v2A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  upload: '<path d="M12 14.5V4.5M8.4 8.1 12 4.5l3.6 3.6"/><path d="M5 16.5v2A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6V4.5h5V6M6.5 6.5l.8 13h9.4l.8-13M10 10.5v6M14 10.5v6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevR: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  chevL: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.6"/><path d="M10.6 5.4h2.8"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2"/><circle class="f" cx="12" cy="7.8" r="1.1"/>',
  warn: '<path d="M12 4 2.8 19.5h18.4zM12 10v4.4"/><circle class="f" cx="12" cy="17" r="1.1"/>',
  eraser: '<path d="M16.2 3.8l4 4a1.8 1.8 0 0 1 0 2.6L10 20.6H6.8L4 17.8a1.8 1.8 0 0 1 0-2.6L13.6 3.8a1.8 1.8 0 0 1 2.6 0z"/><path d="M12 7.5l4.5 4.5"/>'
};
const EMOJI_MAP = {
  '😖': 'face:1', '🙂': 'face:3', '😄': 'face:5', '😊': 'face:4', '😴': 'moon',
  '⭐': 'star', '✅': 'check', '📍': 'pin', '📌': 'pin', '🕐': 'clock', '💧': 'drop',
  '🍽️': 'bowl', '🌅': 'sun', '☀️': 'sun', '🌙': 'moon', '🍎': 'apple', '📝': 'pencil',
  '✏️': 'pencil', '📎': 'clip', '📅': 'month', '🛒': 'cart', '🗓️': 'week', '🎯': 'target',
  '🎂': 'gift', '💰': 'coins', '💵': 'cash', '🧾': 'file', '📄': 'file', '🛍️': 'bag',
  '🏦': 'bank', '🌠': 'sparkle', '🌟': 'sparkle', '🏆': 'trophy', '🔁': 'repeat', '📊': 'chart',
  '🎨': 'palette', '💡': 'bulb', '📖': 'book', '⚙️': 'sliders', '🧽': 'eraser', '💾': 'save',
  '⬇️': 'download', '⬆️': 'upload', '🗑️': 'trash', '📱': 'phone', 'ℹ️': 'info', '⚠': 'warn',
  '🏃': 'pulse', '‹': 'chevL', '›': 'chevR', '＋': 'plus',
  '💵x': 'cash'
};
const _EMOJI_RE = new RegExp('(' + Object.keys(EMOJI_MAP).filter(k => k !== '💵x').map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g');
function icon(name) {
  const wrap = document.createElement('span');
  wrap.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICON_PATHS[name] || ICON_PATHS.info) + '</svg>';
  return wrap.firstChild;
}
function faceSVG(v) {
  const mouths = {
    1: 'M8.6 15.8c1-1.8 2.2-2.7 3.4-2.7s2.4.9 3.4 2.7',
    2: 'M8.8 15c1-1 2-1.5 3.2-1.5s2.2.5 3.2 1.5',
    3: 'M8.8 14.4h6.4',
    4: 'M8.8 13.6c1 1 2 1.5 3.2 1.5s2.2-.5 3.2-1.5',
    5: 'M8.6 12.8c1 1.8 2.2 2.7 3.4 2.7s2.4-.9 3.4-2.7'
  };
  const wrap = document.createElement('span');
  wrap.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="' + (mouths[v] || mouths[3]) + '"/><circle class="f" cx="9.3" cy="10" r="1.1"/><circle class="f" cx="14.7" cy="10" r="1.1"/></svg>';
  return wrap.firstChild;
}
/* Replace any leftover emoji glyph in built DOM with its self-drawn SVG. */
function deEmoji(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const txt = node.nodeValue || '';
    if (!_EMOJI_RE.test(txt)) { _EMOJI_RE.lastIndex = 0; continue; }
    _EMOJI_RE.lastIndex = 0;
    const frag = document.createDocumentFragment();
    for (const part of txt.split(_EMOJI_RE)) {
      if (!part) continue;
      const mapped = EMOJI_MAP[part];
      if (!mapped) { frag.append(document.createTextNode(part)); continue; }
      if (mapped.startsWith('face:')) frag.append(faceSVG(+mapped.slice(5)));
      else frag.append(icon(mapped));
    }
    node.parentNode.replaceChild(frag, node);
  }
}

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
    accentColor: 'لون التمييز', font: 'الخط', fontRounded: 'دائري', fontModern: 'حديث', fontNaskh: 'نسخ',
    weekStarts: 'بداية الأسبوع', sat: 'السبت', sun: 'الأحد', mon: 'الاثنين',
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
    accentColor: 'Accent color', font: 'Font', fontRounded: 'Rounded', fontModern: 'Modern', fontNaskh: 'Naskh',
    weekStarts: 'Week starts', sat: 'Saturday', sun: 'Sunday', mon: 'Monday',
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
  meta: { lang: 'ar', weekStart: 6, bg: '#fbf2f5', fg: '#432b36', accent: '#c46b8e', preset: 'blush', font: 'rounded', lastView: 'daily' },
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
  { id: 'blush', bg: '#fbf2f5', fg: '#432b36', accent: '#c46b8e' },
  { id: 'lavender', bg: '#f3f0fa', fg: '#37304e', accent: '#8b7cc8' },
  { id: 'mint', bg: '#eef7f2', fg: '#25423a', accent: '#5fa98c' },
  { id: 'peach', bg: '#fdf3ec', fg: '#4e342a', accent: '#d98e63' },
  { id: 'sky', bg: '#eef5fb', fg: '#263a4e', accent: '#6c9bc8' },
  { id: 'night', bg: '#221a20', fg: '#f3e9ee', accent: '#d98ba6' }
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
  r.style.setProperty('--font', FONT_STACKS[m.font] || FONT_STACKS.rounded);
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', m.accent);
  const bt = $('#btn-theme'); if (bt) { bt.innerHTML = ''; bt.append(icon('palette')); }
  $('#btn-lang').textContent = t('langBtn');
  $('#brand-name').textContent = S.meta.lang === 'ar' ? 'مخطّتي' : 'My Planner';
  document.title = S.meta.lang === 'ar' ? 'مخطّتي · My Planner' : 'My Planner · مخطّتي';
}

/* ---------- toast / modal / sheet ---------- */
let _toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false; deEmoji(el);
  clearTimeout(_toastTimer); _toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}
function openOverlay(node, bottom = false) {
  const ov = h('div', { class: 'overlay' + (bottom ? ' bottom' : ''), onclick: (e) => { if (e.target === ov) ov.remove(); } });
  ov.append(node); $('#overlay-root').append(ov); deEmoji(ov); return ov;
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
  { id: 'daily', icon: 'sun', label: 'today' },
  { id: 'weekly', icon: 'week', label: 'week' },
  { id: 'monthly', icon: 'month', label: 'month' },
  { id: 'yearly', icon: 'sparkle', label: 'year' },
  { id: 'trackers', icon: 'check', label: 'trackers' },
  { id: 'finance', icon: 'wallet', label: 'finance' },
  { id: 'more', icon: 'grid', label: 'more' },
  { id: 'settings', icon: 'sliders', label: 'settings' }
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
      icon(n.icon), t(n.label)));
  }
  const tb = $('#tabbar'); tb.innerHTML = '';
  for (const id of TABBAR_IDS) {
    const n = NAV.find((x) => x.id === id);
    tb.append(h('button', { class: 'tabitem' + (route.view === id ? ' active' : ''), type: 'button', onclick: () => go(id) },
      h('span', { class: 'tic' }, icon(n.icon)), h('span', { class: 'lbl' }, t(n.label))));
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
  deEmoji(v);
  v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
}
function themeEditor() {
  const box = h('div', {});
  box.append(h('h4', { style: 'margin:4px 0 8px' }, t('themePresets')));
  const swRow = h('div', { class: 'swatch-row' });
  for (const p of PRESETS) {
    const sw = h('button', { class: 'swatch' + (S.meta.preset === p.id ? ' active' : ''), type: 'button', style: `background:linear-gradient(135deg,${p.bg} 50%,${p.accent} 50%)`, title: p.id, onclick: () => { S.meta.bg = p.bg; S.meta.fg = p.fg; S.meta.accent = p.accent; S.meta.preset = p.id; save(); applyTheme(); renderChrome(); renderView(); themeEditorRefresh(swRow); } });
    swRow.append(sw);
  }
  box.append(swRow);
  box.append(h('h4', { style: 'margin:14px 0 8px' }, t('customColors')));
  box.append(colorFieldRow('textColor', 'fg'), colorFieldRow('bgColor', 'bg'), colorFieldRow('accentColor', 'accent'));
  box.append(h('h4', { style: 'margin:14px 0 8px' }, t('font')));
  const fseg = h('div', { class: 'seg' });
  for (const [val, label] of [['rounded', 'fontRounded'], ['modern', 'fontModern'], ['naskh', 'fontNaskh']]) {
    fseg.append(h('button', { class: (S.meta.font || 'rounded') === val ? 'active' : '', type: 'button', onclick: (e) => { S.meta.font = val; save(); applyTheme(); fseg.querySelectorAll('button').forEach(b => b.classList.remove('active')); e.currentTarget.classList.add('active'); } }, t(label)));
  }
  box.append(fseg);
  box.append(h('h4', { style: 'margin:14px 0 8px' }, t('weekStarts')));
  const seg = h('div', { class: 'seg' });
  for (const [val, label] of [[6, 'sat'], [0, 'sun'], [1, 'mon']]) {
    seg.append(h('button', { class: S.meta.weekStart === val ? 'active' : '', type: 'button', onclick: (e) => { S.meta.weekStart = val; save(); renderChrome(); renderView(); seg.querySelectorAll('button').forEach(b => b.classList.remove('active')); e.currentTarget.classList.add('active'); } }, t(label)));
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


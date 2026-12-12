'use strict';
/* ============================================================
   My Planner · views — renderers for every section
   ============================================================ */
const range = (a, b) => [...Array(b - a)].map((_, i) => a + i);
const num = (v) => parseFloat(String(v).replace(',', '.')) || 0;
const fmtMoney = (n) => new Intl.NumberFormat(loc(), { maximumFractionDigits: 2 }).format(n);
const MOODS = ['😖', '', '', '🙂', '😄'];
const MOOD_COLORS = ['', '#c0392b', '#e67e22', '#f1c40f', '#7fb069', '#2a9d8f'];

/* ================= DAILY ================= */
function viewDaily(root, p) {
  const date = p.date ? parseKey(p.date) : todayDate();
  const key = dayKey(date);
  const d = D(key);
  const nav = h('div', { style: 'display:flex;gap:6px' },
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('daily', { date: dayKey(addDays(date, -1)) }) }, '‹'),
    h('button', { class: 'chip-btn', type: 'button', onclick: () => go('daily') }, t('todayBtn')),
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('daily', { date: dayKey(addDays(date, 1)) }) }, '›'));
  root.append(pageHead(gregFull(date), hijriFull(date), nav));

  root.append(h('div', { class: 'grid2' },
    card(t('topPriorities'), '⭐',
      ...range(0, 3).map((i) => h('div', { style: 'display:flex;gap:8px;align-items:center;margin-bottom:8px' },
        h('span', { class: 'hint', style: 'width:18px' }, String(i + 1)),
        inputField(d.priorities[i] || '', (v) => (d.priorities[i] = v))))),
    card(t('tasks'), '✅', taskEditor(d.tasks)),
    card(t('appointments'), '📍', timeTextEditor(d.appointments)),
    card(t('schedule'), '🕐',
      ...range(5, 24).map((hr) => h('div', { style: 'display:flex;gap:8px;align-items:center;margin-bottom:6px' },
        h('span', { class: 'hint', style: 'width:50px;flex-shrink:0' }, pad2(hr) + ':00'),
        inputField(d.schedule[hr] || '', (v) => (d.schedule[hr] = v))))),
    card(t('water'), '💧', waterWidget(() => d.water, (v) => (d.water = v))),
    card(t('meals'), '🍽️',
      ...[['breakfast', '🌅'], ['lunch', '☀️'], ['dinner', '🌙'], ['snacks', '🍎']].map(([k, ic]) =>
        h('div', { style: 'margin-bottom:8px' },
          h('label', { class: 'f' }, ic + ' ' + t(k)),
          inputField(d.meals[k] || '', (v) => (d.meals[k] = v)))))
  ));
  root.append(card(t('notes'), '📝', textareaField(d.notes, (v) => (d.notes = v), { rows: 5, ruled: true })));
  root.append(card(t('attach'), '📎', attachmentBar('daily:' + key)));
}

/* ================= WEEKLY ================= */
function viewWeekly(root, p) {
  const anchor = p.date ? parseKey(p.date) : todayDate();
  const ws = weekStartOf(anchor);
  const key = dayKey(ws);
  const w = W(key);
  const nav = h('div', { style: 'display:flex;gap:6px' },
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('weekly', { date: dayKey(addDays(ws, -7)) }) }, '‹'),
    h('button', { class: 'chip-btn', type: 'button', onclick: () => go('weekly') }, t('todayBtn')),
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('weekly', { date: dayKey(addDays(ws, 7)) }) }, '›'));
  const hijriRange = hijriFull(ws) ? hijriShort(ws) + ' — ' + hijriShort(addDays(ws, 6)) : '';
  root.append(pageHead(`${gregShort(ws)} — ${gregShort(addDays(ws, 6))}`, hijriRange, nav));

  root.append(h('div', { class: 'grid2' },
    ...range(0, 7).map((i) => {
      const day = addDays(ws, i);
      const dk = dayKey(day);
      const dd = S.daily[dk] || { tasks: [] };
      const doneN = dd.tasks.filter((x) => x.done).length;
      return card(weekdayShort(day.getDay()) + ' ' + day.getDate(), '📅',
        h('div', { class: 'hint', style: 'margin-bottom:8px' }, hijriShort(day) || ''),
        h('div', { class: 'hint' }, `${doneN}/${dd.tasks.length} ${t('tasks')}`),
        h('button', { class: 'chip-btn', type: 'button', style: 'margin-top:8px', onclick: () => go('daily', { date: dk }) }, t('openDay') + ' ›'));
    })
  ));
  root.append(h('div', { class: 'grid2' },
    card(t('topPriorities'), '⭐',
      ...range(0, 3).map((i) => h('div', { style: 'display:flex;gap:8px;align-items:center;margin-bottom:8px' },
        h('span', { class: 'hint', style: 'width:18px' }, String(i + 1)),
        inputField(w.priorities[i] || '', (v) => (w.priorities[i] = v))))),
    card(t('appointments'), '📍', timeTextEditor(w.appointments)),
    card(t('shopping'), '🛒', taskEditor(w.shopping)),
    card(t('notes'), '📝', textareaField(w.notes, (v) => (w.notes = v), { rows: 5 }))
  ));
  root.append(card(t('attach'), '📎', attachmentBar('weekly:' + key)));
}

/* ================= MONTHLY ================= */
function viewMonthly(root, p) {
  const cursor = p.date ? parseKey(p.date) : todayDate();
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const key = monthKey(new Date(y, m, 1));
  const mm = M(key);
  const lastDay = new Date(y, m, daysInMonth(y, m));
  const hijriRange = (hijriShort(new Date(y, m, 1)) || '') + (hijriShort(lastDay) ? ' — ' + hijriShort(lastDay) : '');
  const nav = h('div', { style: 'display:flex;gap:6px' },
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('monthly', { date: dayKey(new Date(y, m - 1, 1)) }) }, '‹'),
    h('button', { class: 'chip-btn', type: 'button', onclick: () => go('monthly') }, t('todayBtn')),
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('monthly', { date: dayKey(new Date(y, m + 1, 1)) }) }, '›'));
  root.append(pageHead(gregMonth(new Date(y, m, 1)), hijriRange, nav));

  root.append(card(t('month'), '🗓️', monthCalendar(y, m, (d) => go('daily', { date: dayKey(d) }))));
  root.append(h('div', { class: 'grid2' },
    card(t('monthGoals'), '🎯', textareaField(mm.goals, (v) => (mm.goals = v), { rows: 4 })),
    card(t('monthTasks'), '✅', taskEditor(mm.tasks)),
    card(t('events'), '📅', taskEditor(mm.events)),
    card(t('occasions'), '🎂', taskEditor(mm.occasions)),
    card(t('budget'), '💰', budgetBlock(mm.budget))
  ));
  root.append(card(t('attach'), '📎', attachmentBar('monthly:' + key)));
}
function budgetBlock(b) {
  const rows = h('div', {});
  function renderRows() {
    rows.innerHTML = '';
    b.expenses.forEach((ex, i) => {
      const desc = h('input', { class: 'input', type: 'text', value: ex.desc || '', placeholder: t('desc'), oninput: (e) => { ex.desc = e.target.value; save(); renderTotal(); } });
      const amt = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', value: ex.amount || '', placeholder: t('amount'), oninput: (e) => { ex.amount = e.target.value; save(); renderTotal(); } });
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { b.expenses.splice(i, 1); save(); renderRows(); } }, '✕');
      rows.append(h('div', { class: 'money-row' }, desc, amt, del));
    });
  }
  function renderTotal() {
    total.textContent = fmtMoney(b.expenses.reduce((s, x) => s + num(x.amount), 0));
  }
  const descIn = h('input', { class: 'input', type: 'text', placeholder: t('desc') });
  const amtIn = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', placeholder: t('amount') });
  const add = () => { if (!descIn.value.trim() && !amtIn.value) return; b.expenses.push({ id: uid(), desc: descIn.value.trim(), amount: amtIn.value }); descIn.value = ''; amtIn.value = ''; save(); renderRows(); renderTotal(); };
  const total = h('span', { style: 'font-weight:800;color:var(--accent)' }, '0');
  renderRows(); renderTotal();
  return h('div', {},
    h('div', { class: 'color-field' }, h('span', { style: 'flex-shrink:0' }, t('income')), h('input', { class: 'input', type: 'number', inputmode: 'decimal', value: b.income || '', oninput: (e) => { b.income = e.target.value; save(); } })),
    rows,
    h('div', { class: 'add-row' }, descIn, amtIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')),
    h('div', { style: 'display:flex;justify-content:space-between;margin-top:10px' }, h('span', { class: 'hint' }, t('expenses')), total),
    h('div', { style: 'margin-top:8px' }, textareaField(b.notes, (v) => (b.notes = v), { rows: 2 }))
  );
}

/* ================= YEARLY ================= */
function viewYearly(root, p) {
  const year = p.year || todayDate().getFullYear();
  const yy = Y(String(year));
  const nav = h('div', { style: 'display:flex;gap:6px' },
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('yearly', { year: year - 1 }) }, '‹'),
    h('button', { class: 'chip-btn', type: 'button', onclick: () => go('yearly') }, t('todayBtn')),
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('yearly', { year: year + 1 }) }, '›'));
  const hijriSpan = (() => {
    const a = hijriParts(new Date(year, 0, 1)), b = hijriParts(new Date(year, 11, 31));
    return a && b ? `${a.year} / ${b.year} هـ` : '';
  })();
  root.append(pageHead(`${t('yearOf')} ${year}`, hijriSpan, nav));
  root.append(h('div', { class: 'grid2' },
    card(t('goals'), '🎯', textareaField(yy.goals, (v) => (yy.goals = v), { rows: 5 })),
    card(t('events'), '📅', taskEditor(yy.events)),
    card(t('wishlist'), '🌠', taskEditor(yy.wishlist)),
    card(t('achievements'), '🏆', taskEditor(yy.achievements))
  ));
  root.append(card(t('yearCalendar'), '🗓️',
    h('div', { class: 'grid2', style: 'grid-template-columns:repeat(auto-fill,minmax(150px,1fr))' },
      ...range(0, 12).map((m) => h('div', { class: 'mini-cal' },
        h('h4', { style: 'cursor:pointer', onclick: () => go('monthly', { date: dayKey(new Date(year, m, 1)) }) },
          new Intl.DateTimeFormat(loc(), { month: 'short' }).format(new Date(year, m, 1))),
        monthCalendar(year, m, (d) => go('daily', { date: dayKey(d) }), { mini: true }))))));
  root.append(card(t('attach'), '📎', attachmentBar('yearly:' + year)));
}

/* ================= TRACKERS ================= */
function viewTrackers(root, p) {
  const tab = p.tab || 'habits';
  const tabs = [['habits', '🔁'], ['mood', '😊'], ['sleep', '😴'], ['water', '💧'], ['fitness', '🏃']];
  root.append(h('div', { class: 'subtabs' },
    ...tabs.map(([id, ic]) => h('button', { class: 'subtab' + (tab === id ? ' active' : ''), type: 'button', onclick: () => go('trackers', { tab: id, tm: p.tm }) }, ic + ' ' + t(id)))));
  const tmKey = p.tm || monthKey(todayDate());
  const [ty, tmn] = tmKey.split('-').map(Number);
  const tmNav = monthNav((dir) => { const d = new Date(ty, tmn - 1 + dir, 1); go('trackers', { tab, tm: monthKey(d) }); });
  const head = h('div', { class: 'pagehead' }, h('div', { class: 'titles' }, h('h1', {}, gregMonth(new Date(ty, tmn - 1, 1)))), tmNav);
  root.append(head);
  if (tab === 'habits') trackerHabits(root, tmKey, ty, tmn);
  if (tab === 'mood') trackerMood(root, tmKey, ty, tmn);
  if (tab === 'sleep') trackerSleep(root, tmKey, ty, tmn);
  if (tab === 'water') trackerWater(root, tmKey, ty, tmn);
  if (tab === 'fitness') trackerFitness(root);
}
function trackerHabits(root, tmKey, y, m) {
  const nDays = daysInMonth(y, m);
  const addIn = h('input', { class: 'input', type: 'text', placeholder: t('habitName') });
  const add = () => { const v = addIn.value.trim(); if (!v) return; TK().habits.push({ id: uid(), name: v }); addIn.value = ''; save(); go('trackers', { tab: 'habits', tm: tmKey }); };
  addIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  const list = h('div', {});
  TK().habits.forEach((hb, i) => {
    const del = h('button', { class: 'row-del', type: 'button', onclick: () => { TK().habits.splice(i, 1); save(); go('trackers', { tab: 'habits', tm: tmKey }); } }, '✕');
    list.append(h('div', { class: 'task-row' }, h('span', { class: 'task-text' }, hb.name), del));
  });
  const table = h('table', { class: 'habit-table' });
  const hr = h('tr');
  hr.append(h('th', {}, ''));
  for (let d = 1; d <= nDays; d++) hr.append(h('th', {}, String(d)));
  table.append(hr);
  for (const hb of TK().habits) {
    const tr = h('tr');
    tr.append(h('td', { class: 'name' }, hb.name));
    for (let d = 1; d <= nDays; d++) {
      const dk = tmKey + '-' + pad2(d);
      const on = (TK().habitLog[hb.id] || {})[dk];
      tr.append(h('td', { class: 'habit-cell' + (on ? ' on' : ''), onclick: () => {
        TK().habitLog[hb.id] ||= {};
        if (on) delete TK().habitLog[hb.id][dk]; else TK().habitLog[hb.id][dk] = 1;
        save(); go('trackers', { tab: 'habits', tm: tmKey });
      } }));
    }
    table.append(tr);
  }
  root.append(card(t('habits'), '🔁',
    h('div', { class: 'add-row' }, addIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')),
    list,
    TK().habits.length ? h('div', { class: 'habit-grid' }, table) : h('p', { class: 'hint' }, t('noItems'))));
}
function trackerMood(root, tmKey, y, m) {
  const tk = dayKey(todayDate());
  const todayRow = h('div', { class: 'mood-row' });
  function renderToday() {
    todayRow.innerHTML = '';
    MOODS.forEach((emo, v) => {
      if (!v) return;
      todayRow.append(h('button', { class: 'mood-btn' + ((TK().mood[tk] === v) ? ' sel' : ''), type: 'button', onclick: () => { TK().mood[tk] = v; save(); renderToday(); renderGrid(); } }, emo));
    });
  }
  const grid = h('div', { class: 'mood-grid' });
  function renderGrid() {
    grid.innerHTML = '';
    for (const c of monthGrid(y, m)) {
      if (!c.inMonth) { grid.append(h('div', {})); continue; }
      const dk = dayKey(c.d);
      const v = TK().mood[dk] || 0;
      const cell = h('button', { class: 'mood-cell', type: 'button', style: v ? `background:${mix(S.meta.bg, MOOD_COLORS[v], 0.55)}` : '', onclick: () => pickMoodDay(dk, renderGrid) },
        v ? MOODS[v] : String(c.d.getDate()));
      grid.append(cell);
    }
  }
  function pickMoodDay(dk, refresh) {
    const box = h('div', { class: 'mood-row', style: 'margin:8px 0' });
    MOODS.forEach((emo, v) => { if (!v) return; box.append(h('button', { class: 'mood-btn', type: 'button', style: 'font-size:26px', onclick: () => { TK().mood[dk] = v; save(); ov.remove(); refresh(); } }, emo)); });
    const ov = sheet(gregFull(parseKey(dk)), box);
  }
  renderToday(); renderGrid();
  const vals = Object.entries(TK().mood).filter(([k]) => k.startsWith(tmKey)).map(([, v]) => v);
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  root.append(card(t('mood') + ' — ' + t('today'), '😊', todayRow),
    card(t('mood'), '📊', grid,
      h('div', { class: 'stat-row', style: 'margin-top:12px' },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avg ? avg.toFixed(1) : '—'), h('div', { class: 'l' }, t('avgMood'))))));
}
function trackerSleep(root, tmKey, y, m) {
  const grid = h('div', { class: 'mood-grid' });
  function hoursOf(rec) {
    if (!rec || !rec.bed || !rec.wake) return 0;
    const [bh, bm] = rec.bed.split(':').map(Number), [wh, wm] = rec.wake.split(':').map(Number);
    let diff = (wh * 60 + wm) - (bh * 60 + bm);
    if (diff <= 0) diff += 24 * 60;
    return diff / 60;
  }
  function renderGrid() {
    grid.innerHTML = '';
    for (const c of monthGrid(y, m)) {
      if (!c.inMonth) { grid.append(h('div', {})); continue; }
      const dk = dayKey(c.d);
      const rec = TK().sleep[dk];
      const q = rec ? rec.quality || 0 : 0;
      const hrs = hoursOf(rec);
      grid.append(h('button', { class: 'mood-cell', type: 'button', style: q ? `background:${mix(S.meta.bg, '#3b5bdb', 0.15 + q * 0.12)}` : '', onclick: () => editSleep(dk, renderGrid) },
        h('div', {}, h('div', { style: 'font-size:12px;font-weight:700' }, String(c.d.getDate())), hrs ? h('div', { style: 'font-size:9.5px' }, hrs.toFixed(1) + 'h') : null)));
    }
  }
  function editSleep(dk, refresh) {
    TK().sleep[dk] ||= {};
    const rec = TK().sleep[dk];
    const bed = h('input', { class: 'input', type: 'time', value: rec.bed || '' });
    const wake = h('input', { class: 'input', type: 'time', value: rec.wake || '' });
    const hrsEl = h('div', { class: 'hint' });
    const upd = () => { const hrs = hoursOf({ bed: bed.value, wake: wake.value }); hrsEl.textContent = hrs ? hrs.toFixed(1) + ' h' : ''; };
    bed.addEventListener('change', () => { rec.bed = bed.value; save(); upd(); });
    wake.addEventListener('change', () => { rec.wake = wake.value; save(); upd(); });
    const stars = starsWidget(() => rec.quality || 0, (v) => (rec.quality = v));
    upd();
    const ov = sheet(gregFull(parseKey(dk)),
      h('div', {},
        h('div', { class: 'grid2' }, h('div', {}, h('label', { class: 'f' }, t('bed')), bed), h('div', {}, h('label', { class: 'f' }, t('wake')), wake)),
        hrsEl, h('label', { class: 'f', style: 'margin-top:8px' }, t('quality')), stars,
        h('div', { class: 'btns', style: 'display:flex;justify-content:flex-end;margin-top:12px' }, h('button', { class: 'chip-btn primary', type: 'button', onclick: () => { ov.remove(); refresh(); } }, t('save')))));
  }
  renderGrid();
  const vals = Object.entries(TK().sleep).filter(([k]) => k.startsWith(tmKey)).map(([, v]) => hoursOf(v)).filter(Boolean);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  root.append(card(t('sleep'), '😴', grid,
    h('div', { class: 'stat-row', style: 'margin-top:12px' },
      h('div', { class: 'stat' }, h('div', { class: 'v' }, avg ? avg.toFixed(1) : '—'), h('div', { class: 'l' }, t('avgSleep'))))));
}
function trackerWater(root, tmKey, y, m) {
  const tk = dayKey(todayDate());
  const grid = h('div', { class: 'mood-grid' });
  for (const c of monthGrid(y, m)) {
    if (!c.inMonth) { grid.append(h('div', {})); continue; }
    const dk = dayKey(c.d);
    const v = (S.daily[dk] || {}).water || 0;
    grid.append(h('div', { class: 'mood-cell', style: v ? `background:${mix(S.meta.bg, S.meta.accent, Math.min(0.7, 0.1 + v * 0.08))};border:none` : '', title: dk },
      h('div', { style: 'font-size:11px' }, v ? '💧'.repeat(Math.min(3, v)) : String(c.d.getDate()))));
  }
  const total = Object.entries(S.daily).filter(([k]) => k.startsWith(tmKey)).reduce((s, [, d]) => s + (d.water || 0), 0);
  root.append(card(t('water') + ' — ' + t('today'), '💧', waterWidget(() => D(tk).water, (v) => (D(tk).water = v))),
    card(t('water'), '📊', grid,
      h('div', { class: 'stat-row', style: 'margin-top:12px' },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, String(total)), h('div', { class: 'l' }, t('totalGlasses'))))));
}
function trackerFitness(root) {
  const dateIn = h('input', { class: 'input', type: 'date', value: dayKey(todayDate()) });
  const actIn = h('input', { class: 'input', type: 'text', placeholder: t('activity') });
  const minIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: t('minutes'), style: 'width:100px;flex-shrink:0' });
  const add = () => { if (!actIn.value.trim()) return; TK().fitness.push({ id: uid(), date: dateIn.value, activity: actIn.value.trim(), minutes: num(minIn.value) }); actIn.value = ''; minIn.value = ''; save(); renderList(); };
  const list = h('div', {});
  function renderList() {
    list.innerHTML = '';
    const entries = [...TK().fitness].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    for (const e of entries) {
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { TK().fitness = TK().fitness.filter((x) => x.id !== e.id); save(); renderList(); renderStat(); } }, '✕');
      list.append(h('div', { class: 'task-row' },
        h('span', { class: 'hint', style: 'width:86px;flex-shrink:0' }, e.date),
        h('span', { class: 'task-text' }, e.activity),
        h('span', { class: 'hint' }, `${e.minutes} ${t('minutes')}`), del));
    }
    if (!entries.length) list.append(h('p', { class: 'hint' }, t('noItems')));
  }
  const stat = h('div', { class: 'stat-row' });
  function renderStat() {
    const ws = weekStartOf(todayDate());
    const wk = TK().fitness.filter((e) => e.date >= dayKey(ws)).reduce((s, e) => s + num(e.minutes), 0);
    stat.innerHTML = '';
    stat.append(h('div', { class: 'stat' }, h('div', { class: 'v' }, String(wk)), h('div', { class: 'l' }, t('weekMinutes'))));
  }
  renderList(); renderStat();
  root.append(card(t('fitness'), '🏃',
    h('div', { class: 'add-row' }, dateIn, actIn, minIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')),
    list), stat);
}

/* ================= FINANCE ================= */
function viewFinance(root, p) {
  const cursor = p.date ? parseKey(p.date) : todayDate();
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const key = monthKey(new Date(y, m, 1));
  const f = F(key);
  const nav = h('div', { style: 'display:flex;gap:6px' },
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('finance', { date: dayKey(new Date(y, m - 1, 1)) }) }, '‹'),
    h('button', { class: 'chip-btn', type: 'button', onclick: () => go('finance') }, t('todayBtn')),
    h('button', { class: 'navbtn', type: 'button', onclick: () => go('finance', { date: dayKey(new Date(y, m + 1, 1)) }) }, '›'));
  root.append(pageHead(gregMonth(new Date(y, m, 1)), '', nav));

  const sumIncome = () => f.income.reduce((s, x) => s + num(x.amount), 0);
  const sumExp = () => f.expenses.reduce((s, x) => s + num(x.amount), 0);
  const strip = h('div', { class: 'total-strip' });
  function renderStrip() {
    strip.innerHTML = '';
    strip.append(
      h('div', { class: 'stat' }, h('div', { class: 'v', style: 'color:var(--ok)' }, fmtMoney(sumIncome())), h('div', { class: 'l' }, t('income'))),
      h('div', { class: 'stat' }, h('div', { class: 'v', style: 'color:var(--danger)' }, fmtMoney(sumExp())), h('div', { class: 'l' }, t('expenses'))),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtMoney(sumIncome() - sumExp())), h('div', { class: 'l' }, t('balance'))));
  }
  renderStrip();
  root.append(strip);
  root.append(h('div', { class: 'grid2' },
    card(t('income'), '💵', moneyList(f.income, [{ k: 'desc', ph: t('source'), type: 'text' }, { k: 'amount', ph: t('amount'), type: 'number' }], renderStrip)),
    card(t('expenses'), '🧾', moneyList(f.expenses, [{ k: 'cat', ph: t('category'), type: 'text' }, { k: 'desc', ph: t('desc'), type: 'text' }, { k: 'amount', ph: t('amount'), type: 'number' }], renderStrip)),
    card(t('purchases'), '🛍️', moneyList(f.purchases, [{ k: 'desc', ph: t('desc'), type: 'text' }, { k: 'amount', ph: t('amount'), type: 'number' }], renderStrip)),
    card(t('bills'), '📄', billList(f.bills)),
    card(t('savings'), '🏦', savingsList(f.savings))
  ));
}
function moneyList(arr, fields, onChange) {
  const rows = h('div', {});
  function renderRows() {
    rows.innerHTML = '';
    arr.forEach((it, i) => {
      const cells = fields.map((fl) => {
        const inp = h('input', { class: 'input' + (fl.type === 'number' ? ' amt' : ''), type: fl.type, inputmode: fl.type === 'number' ? 'decimal' : '', value: it[fl.k] || '', placeholder: fl.ph });
        inp.addEventListener('input', () => { it[fl.k] = inp.value; save(); if (onChange) onChange(); });
        return inp;
      });
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { arr.splice(i, 1); save(); renderRows(); if (onChange) onChange(); } }, '✕');
      rows.append(h('div', { class: 'money-row' }, ...cells, del));
    });
    if (!arr.length) rows.append(h('p', { class: 'hint' }, t('noItems')));
  }
  const ins = fields.map((fl) => { const inp = h('input', { class: 'input' + (fl.type === 'number' ? ' amt' : ''), type: fl.type, inputmode: fl.type === 'number' ? 'decimal' : '', placeholder: fl.ph }); inp.dataset.k = fl.k; return inp; });
  const add = () => {
    const o = { id: uid() };
    let ok = false;
    ins.forEach((inp, i) => { o[fields[i].k] = inp.value; if (inp.value.trim()) ok = true; });
    if (!ok) return;
    arr.push(o); ins.forEach((inp) => (inp.value = '')); save(); renderRows(); if (onChange) onChange();
  };
  renderRows();
  return h('div', {}, rows, h('div', { class: 'add-row' }, ...ins, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')));
}
function billList(arr) {
  const rows = h('div', {});
  function renderRows() {
    rows.innerHTML = '';
    arr.forEach((b, i) => {
      const cb = h('input', { type: 'checkbox', style: 'width:20px;height:20px;accent-color:var(--accent);flex-shrink:0' });
      cb.checked = !!b.paid;
      cb.addEventListener('change', () => { b.paid = cb.checked; save(); });
      const name = h('input', { class: 'input', type: 'text', value: b.name || '', placeholder: t('name'), oninput: (e) => { b.name = e.target.value; save(); } });
      const amt = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', value: b.amount || '', placeholder: t('amount'), oninput: (e) => { b.amount = e.target.value; save(); } });
      const due = h('input', { class: 'input', type: 'number', inputmode: 'numeric', style: 'width:60px;flex-shrink:0', value: b.dueDay || '', placeholder: t('dueDay'), oninput: (e) => { b.dueDay = e.target.value; save(); } });
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { arr.splice(i, 1); save(); renderRows(); } }, '✕');
      rows.append(h('div', { class: 'money-row' }, cb, name, amt, due, del));
    });
    if (!arr.length) rows.append(h('p', { class: 'hint' }, t('noItems')));
  }
  const nameIn = h('input', { class: 'input', type: 'text', placeholder: t('name') });
  const amtIn = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', placeholder: t('amount') });
  const dueIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', style: 'width:60px;flex-shrink:0', placeholder: t('dueDay') });
  const add = () => { if (!nameIn.value.trim()) return; arr.push({ id: uid(), name: nameIn.value.trim(), amount: amtIn.value, dueDay: dueIn.value, paid: false }); nameIn.value = ''; amtIn.value = ''; dueIn.value = ''; save(); renderRows(); };
  renderRows();
  return h('div', {}, rows, h('div', { class: 'add-row' }, nameIn, amtIn, dueIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')));
}
function savingsList(arr) {
  const rows = h('div', {});
  function renderRows() {
    rows.innerHTML = '';
    arr.forEach((g, i) => {
      const name = h('input', { class: 'input', type: 'text', value: g.name || '', placeholder: t('savingsGoal'), oninput: (e) => { g.name = e.target.value; save(); renderRows2(g); } });
      const target = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', value: g.target || '', placeholder: t('target'), oninput: (e) => { g.target = e.target.value; save(); renderRows2(g); } });
      const saved = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', value: g.saved || '', placeholder: t('saved'), oninput: (e) => { g.saved = e.target.value; save(); renderRows2(g); } });
      const del = h('button', { class: 'row-del', type: 'button', onclick: () => { arr.splice(i, 1); save(); renderRows(); } }, '✕');
      const bar = h('div', { class: 'progress' }, h('i', { style: `width:${clamp(num(g.saved) / Math.max(1, num(g.target)) * 100, 0, 100)}%` }));
      rows.append(h('div', { style: 'margin-bottom:10px' },
        h('div', { class: 'money-row' }, name, target, saved, del), bar));
    });
    if (!arr.length) rows.append(h('p', { class: 'hint' }, t('noItems')));
  }
  function renderRows2(g) { /* progress bars update on next renderRows call; light refresh */ }
  const nameIn = h('input', { class: 'input', type: 'text', placeholder: t('savingsGoal') });
  const targetIn = h('input', { class: 'input amt', type: 'number', inputmode: 'decimal', placeholder: t('target') });
  const add = () => { if (!nameIn.value.trim()) return; arr.push({ id: uid(), name: nameIn.value.trim(), target: targetIn.value, saved: 0 }); nameIn.value = ''; targetIn.value = ''; save(); renderRows(); };
  renderRows();
  return h('div', {}, rows, h('div', { class: 'add-row' }, nameIn, targetIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')));
}

/* ================= MORE (hub + subpages) ================= */
function viewMore(root, p) {
  if (p.sub === 'notes') return notesView(root);
  if (p.sub === 'drawing') return drawingView(root);
  if (p.sub === 'shopping') return root.append(card(t('shopping'), '🛒', taskEditor(S.shopping)));
  if (p.sub === 'restaurants') return restaurantsView(root);
  if (p.sub === 'ideas') return ideasView(root);
  if (p.sub === 'summary') return summaryView(root);
  const items = [
    ['notes', '📝', t('linedNotes'), String(S.notes.length)],
    ['drawing', '🎨', t('drawing'), ''],
    ['shopping', '🛒', t('shopping'), String(S.shopping.length)],
    ['restaurants', '🍽️', t('restaurants'), String(S.restaurants.length)],
    ['ideas', '💡', t('ideas'), String(S.ideas.length)],
    ['summary', '📖', t('yearSummary'), ''],
    ['yearly', '🌟', t('year'), ''],
    ['finance', '💰', t('finance'), ''],
    ['settings', '⚙️', t('settings'), '']
  ];
  root.append(h('div', { class: 'hub-grid' },
    ...items.map(([sub, ic, label, count]) => h('button', { class: 'hub-card', type: 'button', onclick: () => (sub === 'yearly' || sub === 'finance' || sub === 'settings' ? go(sub) : go('more', { sub })) },
      h('span', { class: 'ico' }, ic), h('div', { class: 'l' }, label), count ? h('div', { class: 'c' }, count) : null))));
}
function notesView(root) {
  const selId = route.params.id;
  let sel = S.notes.find((n) => n.id === selId) || S.notes[S.notes.length - 1];
  const listBox = h('div', {});
  S.notes.forEach((n) => {
    listBox.append(h('div', { class: 'note-item' + (sel && sel.id === n.id ? ' active' : ''), onclick: () => go('more', { sub: 'notes', id: n.id }) },
      h('div', { class: 't' }, n.title || t('newNote')), h('div', { class: 'p' }, (n.body || '').slice(0, 60))));
  });
  const newBtn = h('button', { class: 'chip-btn primary', type: 'button', onclick: () => { const n = { id: uid(), title: t('newNote'), body: '' }; S.notes.push(n); save(); go('more', { sub: 'notes', id: n.id }); } }, '＋ ' + t('newNote'));
  const editor = h('div', {});
  if (sel) {
    const del = h('button', { class: 'chip-btn', type: 'button', style: 'color:var(--danger)', onclick: () => { S.notes = S.notes.filter((x) => x.id !== sel.id); save(); go('more', { sub: 'notes' }); } }, t('delete'));
    editor = h('div', {},
      h('div', { class: 'add-row', style: 'margin-bottom:10px' }, inputField(sel.title, (v) => (sel.title = v), { placeholder: t('name') }), del),
      textareaField(sel.body, (v) => (sel.body = v), { rows: 14, ruled: true }));
  }
  root.append(h('div', { class: 'grid2', style: 'grid-template-columns:220px 1fr' },
    card(t('notesPages'), '📝', newBtn, listBox),
    card(t('notes'), '📝', editor)));
}
function drawingView(root) {
  const canvas = h('canvas', { id: 'draw-canvas' });
  let ctx = null, drawing = false, mode = 'pen', color = S.meta.accent, size = 4, last = null;
  const gallery = h('div', { class: 'gallery-row' });
  function refreshGallery() {
    gallery.innerHTML = '';
    listFiles('drawings').then((files) => {
      for (const f of files) {
        const url = URL.createObjectURL(f.blob);
        const img = h('img', { src: url, alt: f.name, onclick: () => { const im = new Image(); im.onload = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(im, 0, 0, canvas.width, canvas.height); }; im.src = url; } });
        const del = h('button', { class: 'doc-del', type: 'button', onclick: async (e) => { e.stopPropagation(); await delFile(f.id); refreshGallery(); } }, '✕');
        gallery.append(h('div', { class: 'attach-item' }, img, del));
      }
    });
  }
  const colorIn = h('input', { type: 'color', value: color });
  colorIn.addEventListener('input', () => (color = colorIn.value));
  const sizeIn = h('input', { type: 'range', min: 2, max: 24, value: size });
  sizeIn.addEventListener('input', () => (size = +sizeIn.value));
  const penBtn = h('button', { class: 'chip-btn primary', type: 'button' }, '✏️ ' + t('pen'));
  const erBtn = h('button', { class: 'chip-btn', type: 'button' }, '🧽 ' + t('eraser'));
  penBtn.addEventListener('click', () => { mode = 'pen'; penBtn.className = 'chip-btn primary'; erBtn.className = 'chip-btn'; });
  erBtn.addEventListener('click', () => { mode = 'eraser'; erBtn.className = 'chip-btn primary'; penBtn.className = 'chip-btn'; });
  const clearBtn = h('button', { class: 'chip-btn', type: 'button', onclick: () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); } }, t('clear'));
  const saveBtn = h('button', { class: 'chip-btn primary', type: 'button', onclick: () => { canvas.toBlob((blob) => { addFile('drawings', new File([blob], 'drawing-' + dayKey(todayDate()) + '-' + uid() + '.png', { type: 'image/png' })).then(refreshGallery); toast(t('saved_')); }); } }, '💾 ' + t('saveDrawing'));
  function pos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) }; }
  canvas.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = mode === 'eraser' ? '#fff' : color;
    ctx.lineWidth = mode === 'eraser' ? size * 3 : size;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  });
  canvas.addEventListener('pointerup', () => (drawing = false));
  canvas.addEventListener('pointercancel', () => (drawing = false));
  root.append(card(t('drawing'), '🎨',
    h('div', { class: 'draw-tools' }, colorIn, h('span', { class: 'hint' }, t('size')), sizeIn, penBtn, erBtn, clearBtn, saveBtn),
    canvas, gallery));
  requestAnimationFrame(() => {
    canvas.width = canvas.clientWidth || 600;
    canvas.height = Math.round(window.innerHeight * 0.55);
    ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    refreshGallery();
  });
}
function restaurantsView(root) {
  const nameIn = h('input', { class: 'input', type: 'text', placeholder: t('name') });
  const placeIn = h('input', { class: 'input', type: 'text', placeholder: t('place') });
  const noteIn = h('input', { class: 'input', type: 'text', placeholder: t('notes') });
  const add = () => { if (!nameIn.value.trim()) return; S.restaurants.push({ id: uid(), name: nameIn.value.trim(), place: placeIn.value.trim(), note: noteIn.value.trim(), rating: 0 }); nameIn.value = ''; placeIn.value = ''; noteIn.value = ''; save(); go('more', { sub: 'restaurants' }); };
  const list = h('div', {});
  S.restaurants.forEach((r, i) => {
    const stars = h('div', { class: 'rating' });
    for (let s = 1; s <= 5; s++) stars.append(h('button', { class: s <= (r.rating || 0) ? 'on' : '', type: 'button', onclick: () => { r.rating = s; save(); go('more', { sub: 'restaurants' }); } }, '★'));
    const del = h('button', { class: 'row-del', type: 'button', onclick: () => { S.restaurants.splice(i, 1); save(); go('more', { sub: 'restaurants' }); } }, '✕');
    list.append(h('div', { class: 'card', style: 'margin-bottom:10px' },
      h('div', { style: 'display:flex;align-items:center;gap:8px' }, h('b', {}, r.name), h('span', { class: 'hint' }, r.place || ''), del),
      r.note ? h('div', { class: 'hint' }, r.note) : null, stars));
  });
  if (!S.restaurants.length) list.append(h('p', { class: 'hint' }, t('noItems')));
  root.append(card(t('restaurants'), '🍽️',
    h('div', { class: 'add-row' }, nameIn, placeIn, noteIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')),
    list));
}
function ideasView(root) {
  const titleIn = h('input', { class: 'input', type: 'text', placeholder: t('ideaTitle') });
  const bodyIn = h('input', { class: 'input', type: 'text', placeholder: t('ideaBody') });
  const add = () => { if (!titleIn.value.trim()) return; S.ideas.push({ id: uid(), title: titleIn.value.trim(), body: bodyIn.value.trim(), status: 'idea' }); titleIn.value = ''; bodyIn.value = ''; save(); go('more', { sub: 'ideas' }); };
  const list = h('div', {});
  const CYCLE = ['idea', 'active', 'done'];
  S.ideas.forEach((it, i) => {
    const chip = h('button', { class: 'status-chip', type: 'button', onclick: () => { it.status = CYCLE[(CYCLE.indexOf(it.status) + 1) % 3]; save(); go('more', { sub: 'ideas' }); } }, t(it.status));
    const del = h('button', { class: 'row-del', type: 'button', onclick: () => { S.ideas.splice(i, 1); save(); go('more', { sub: 'ideas' }); } }, '✕');
    list.append(h('div', { class: 'card', style: 'margin-bottom:10px' },
      h('div', { style: 'display:flex;align-items:center;gap:8px' }, h('b', {}, it.title), chip, del),
      it.body ? h('div', { class: 'hint' }, it.body) : null));
  });
  if (!S.ideas.length) list.append(h('p', { class: 'hint' }, t('noItems')));
  root.append(card(t('ideas'), '💡',
    h('div', { class: 'add-row' }, titleIn, bodyIn, h('button', { class: 'chip-btn', type: 'button', onclick: add }, '＋')),
    list));
}
function summaryView(root) {
  const year = route.params.year || todayDate().getFullYear();
  const prefix = year + '-';
  const days = Object.keys(S.daily).filter((k) => k.startsWith(prefix));
  const tasksDone = days.reduce((s, k) => s + (S.daily[k].tasks || []).filter((x) => x.done).length, 0);
  const habitsDone = Object.values(TK().habitLog).reduce((s, log) => s + Object.keys(log).filter((k) => k.startsWith(prefix)).length, 0);
  const moodVals = Object.entries(TK().mood).filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
  const avgMood = moodVals.length ? (moodVals.reduce((a, b) => a + b, 0) / moodVals.length).toFixed(1) : '—';
  const glasses = days.reduce((s, k) => s + (S.daily[k].water || 0), 0);
  const ys = (S.yearSummary[year] ||= '');
  root.append(pageHead(`${t('summaryOf')} ${year}`, '',
    h('div', { style: 'display:flex;gap:6px' },
      h('button', { class: 'navbtn', type: 'button', onclick: () => go('more', { sub: 'summary', year: year - 1 }) }, '‹'),
      h('button', { class: 'navbtn', type: 'button', onclick: () => go('more', { sub: 'summary', year: year + 1 }) }, '›'))));
  root.append(card(t('autoStats'), '📊',
    h('div', { class: 'stat-row' },
      h('div', { class: 'stat' }, h('div', { class: 'v' }, String(days.length)), h('div', { class: 'l' }, t('daysLogged'))),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, String(tasksDone)), h('div', { class: 'l' }, t('tasksDone'))),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, String(habitsDone)), h('div', { class: 'l' }, t('habitsDone'))),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, String(avgMood)), h('div', { class: 'l' }, t('avgMood'))),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, String(glasses)), h('div', { class: 'l' }, t('totalGlasses'))))),
    card(t('reflection'), '📖', textareaField(ys, (v) => (S.yearSummary[year] = v), { rows: 10 })));
}

/* ================= SETTINGS ================= */
function viewSettings(root) {
  root.append(card(t('general'), '⚙️',
    h('label', { class: 'f' }, t('language')),
    h('div', { class: 'seg' },
      h('button', { class: S.meta.lang === 'ar' ? 'active' : '', type: 'button', onclick: () => { S.meta.lang = 'ar'; save(); applyTheme(); renderChrome(); renderView(); } }, 'العربية'),
      h('button', { class: S.meta.lang === 'en' ? 'active' : '', type: 'button', onclick: () => { S.meta.lang = 'en'; save(); applyTheme(); renderChrome(); renderView(); } }, 'English')),
    h('label', { class: 'f' }, t('weekStarts')),
    h('div', { class: 'seg' },
      h('button', { class: S.meta.weekStart === 6 ? 'active' : '', type: 'button', onclick: () => setWeekStart(6) }, t('sat')),
      h('button', { class: S.meta.weekStart === 0 ? 'active' : '', type: 'button', onclick: () => setWeekStart(0) }, t('sun')),
      h('button', { class: S.meta.weekStart === 1 ? 'active' : '', type: 'button', onclick: () => setWeekStart(1) }, t('mon')))));
  root.append(card(t('theme'), '🎨', themeEditor()));
  root.append(card(t('dataSection'), '💾',
    h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
      h('button', { class: 'chip-btn primary', type: 'button', onclick: () => exportData($('#exp-attach').checked) }, '⬇️ ' + t('exportData')),
      h('button', { class: 'chip-btn', type: 'button', onclick: () => $('#import-file').click() }, '⬆️ ' + t('importData')),
      h('button', { class: 'chip-btn', type: 'button', style: 'color:var(--danger)', onclick: async () => { if (await confirmDlg(t('resetConfirm'))) { localStorage.removeItem(LS_KEY); location.reload(); } } }, '🗑️ ' + t('resetData'))),
    h('label', { style: 'display:flex;gap:8px;align-items:center;margin-top:10px' },
      h('input', { id: 'exp-attach', type: 'checkbox', checked: true }), h('span', { class: 'hint' }, t('includeAttachments'))),
    h('div', { class: 'hint', id: 'storage-info', style: 'margin-top:10px' })));
  navigator.storage && navigator.storage.estimate && navigator.storage.estimate().then((e) => {
    const el = $('#storage-info');
    if (el) el.textContent = `${t('storageUsed')}: ${fmtSize(e.usage || 0)} / ${fmtSize(e.quota || 0)}`;
  });
  root.append(card(t('quickInstall'), '📱', h('p', { class: 'hint', style: 'margin:0' }, t('installHint'))));
  root.append(card(t('about'), 'ℹ️', h('p', { class: 'hint', style: 'margin:0' }, `${t('version')} 1.0 · ${S.meta.lang === 'ar' ? 'يعمل بدون إنترنت وبياناتك على جهازك فقط' : 'works offline, your data stays on your device'}`)));
}
function setWeekStart(v) { S.meta.weekStart = v; save(); renderChrome(); renderView(); }

/* ---------- registry + boot ---------- */
window.VIEWS = {
  daily: viewDaily, weekly: viewWeekly, monthly: viewMonthly, yearly: viewYearly,
  trackers: viewTrackers, finance: viewFinance, more: viewMore, settings: viewSettings
};
$('#import-file').addEventListener('change', (e) => { if (e.target.files[0]) importData(e.target.files[0]); e.target.value = ''; });
go(S.meta.lastView || 'daily');

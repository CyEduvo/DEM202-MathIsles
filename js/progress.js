/* Progress pages: a student's own progress, and the lecturer dashboard. */
window.Progress = (() => {
  const ISL = DEM.ISLANDS, TOPICS = ISL.slice(0, 7);
  const SHORT = ['BODMAS & fractions', 'Percent & ratio', 'Equations', 'Graphs & inequalities', 'Sequences (AP)', 'Averages', 'Sets, logic & chance'];
  const COLORS = TOPICS.map(i => '#' + i.color.toString(16).padStart(6, '0'));

  // ---------- small DOM helper: text is always set as text ----------
  function el(tag, props = {}, kids = []) {
    const e = document.createElement(tag);
    for (const k in props) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'class') e.className = props[k];
      else if (k === 'style') e.setAttribute('style', props[k]);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
      else e.setAttribute(k, props[k]);
    }
    (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(String(c))));
    return e;
  }

  // ---------- numbers from a student record ----------
  const pct = (r, a) => (a ? Math.round(r / a * 100) : null);
  function topicPct(rec, id) { const t = (rec.topics || {})[id]; return t && t.a ? pct(t.r, t.a) : null; }
  function topicCount(rec, id) { const t = (rec.topics || {})[id]; return t ? t.a : 0; }
  function totals(rec) {
    let a = 0, r = 0;
    for (const k in rec.topics || {}) { a += rec.topics[k].a; r += rec.topics[k].r; }
    const stars = Object.values(rec.islands || {}).reduce((s, x) => s + (x.stars || 0), 0);
    const games = Object.values(rec.islands || {}).reduce((s, x) => s + (x.plays || 0), 0);
    const chars = 1 + (rec.unlocked || []).length;
    return { answered: a, right: r, acc: pct(r, a), stars, games, points: rec.points || 0, hints: rec.hints || 0, coins: rec.coins || 0, chars };
  }
  function weakSkills(rec, n = 5) {
    return Object.entries(rec.kinds || {}).filter(([, v]) => v.a >= 2)
      .map(([k, v]) => ({ k, name: DEM.KIND_NAMES[k] || k, acc: pct(v.r, v.a), a: v.a }))
      .sort((x, y) => x.acc - y.acc || y.a - x.a).slice(0, n);
  }
  function weakestTopic(rec) {
    let best = null;
    TOPICS.forEach((t, i) => { const p = topicPct(rec, t.id); if (p !== null && (best === null || p < best.p)) best = { p, name: SHORT[i] }; });
    return best;
  }
  const when = ts => { if (!ts) return '—'; const d = new Date(ts); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };

  // ---------- radar chart (SVG) ----------
  // Radar chart. Each series: { vals, counts, label, color, dash }. Hovering a point shows whose it is.
  function wrapLabel(t, max = 13) {
    const words = t.split(' '), lines = [''];
    words.forEach(w => { const cur = lines[lines.length - 1]; if (cur && (cur + ' ' + w).length > max) lines.push(w); else lines[lines.length - 1] = cur ? cur + ' ' + w : w; });
    return lines;
  }
  function radar(series, size = 320) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    const pad = 118, W = size + pad * 2, H = size + 96, cx = W / 2, cy = H / 2 + 4, R = size / 2 - 10;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('class', 'radar'); s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Radar chart of percent correct for each topic: ' + series.map(ser => ser.label).filter(Boolean).join(' and '));
    const n = TOPICS.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
    const add = (tag, at, text, parent = s) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
    const tip = (i, ser) => {
      const v = ser.vals[i], c = ser.counts ? ser.counts[i] : null;
      return `${ser.label || ''}: ${SHORT[i]} · ` + (v === null ? 'not played yet' : `${v}% right` + (c ? ` (${c} question${c === 1 ? '' : 's'})` : ''));
    };
    [0.25, 0.5, 0.75, 1].forEach(l => add('polygon', { points: TOPICS.map((_, i) => pt(i, l).join(',')).join(' '), class: 'ring' }));
    TOPICS.forEach((t, i) => {
      const [x, y] = pt(i, 1); add('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'spoke' });
      const [lx, ly] = pt(i, 1.14);
      const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
      const lines = wrapLabel(SHORT[i]);
      const top = ly < cy - 8 ? ly - (lines.length - 1) * 16 : ly > cy + 8 ? ly + 10 : ly - (lines.length - 1) * 8;
      const tx = add('text', { x: lx, y: top + 4, 'text-anchor': anchor, class: 'axis' });
      lines.forEach((ln, k) => add('tspan', { x: lx, dy: k ? 16 : 0 }, ln, tx));
      add('title', {}, series.map(ser => tip(i, ser)).join('\n'), tx);
    });
    add('text', { x: cx + 4, y: cy - R * 0.5 - 2, class: 'tick' }, '50%');
    add('text', { x: cx + 4, y: cy - R - 2, class: 'tick' }, '100%');
    series.forEach(ser => {
      const vals = ser.vals.map(v => (v === null ? 0 : v / 100));
      add('polygon', { points: vals.map((v, i) => pt(i, v).join(',')).join(' '), fill: ser.color, 'fill-opacity': ser.dash ? 0.06 : 0.28, stroke: ser.color, 'stroke-width': 3, 'stroke-dasharray': ser.dash ? '6 5' : '' });
    });
    // points on top, each with a hover label naming the student (or the whole class)
    series.forEach(ser => {
      const vals = ser.vals.map(v => (v === null ? 0 : v / 100));
      vals.forEach((v, i) => {
        if (ser.vals[i] === null) return;
        const [x, y] = pt(i, v);
        const g = add('g', { class: 'pt' });
        add('circle', { cx: x, cy: y, r: ser.dash ? 4 : 5.5, fill: ser.dash ? '#fff' : ser.color, stroke: ser.color, 'stroke-width': ser.dash ? 2.5 : 0 }, null, g);
        add('circle', { cx: x, cy: y, r: 13, fill: 'transparent', class: 'hit' }, null, g);
        add('title', {}, tip(i, ser), g);
      });
    });
    return s;
  }
  function legend(items) {
    return el('div', { class: 'legend' }, items.map(([c, t, dash]) => el('span', {}, [el('i', { style: `background:${c};${dash ? 'opacity:.5' : ''}` }), t])));
  }

  // ---------- per-island bars ----------
  function islandBars(rec) {
    return el('div', { class: 'bars' }, ISL.map((isl, i) => {
      const x = (rec.islands || {})[isl.id] || {};
      const p = isl.mixed ? (x.plays ? Math.round((x.best || 0) / (x.of || 15) * 100) : null) : topicPct(rec, isl.id);
      const col = isl.mixed ? '#e2412f' : COLORS[i];
      return el('div', { class: 'bar' }, [
        el('div', { class: 'bl' }, [el('strong', { text: isl.mixed ? 'Exam Volcano' : `Day ${i + 1}: ${isl.name}` }), el('small', { text: x.plays ? `${'★'.repeat(x.stars || 0) || 'No stars yet'} · best ${x.best}/${x.of || 25}${x.medal ? ' · ' + x.medal[0].toUpperCase() + x.medal.slice(1) + ' medal' : ''} · played ${x.plays}×` : 'Not played yet' })]),
        el('div', { class: 'track' }, el('div', { style: `width:${p || 0}%;background:${col}` })),
        el('div', { class: 'bv', text: p === null ? '—' : p + '%' })
      ]);
    }));
  }
  function tiles(list) { return el('div', { class: 'tiles' }, list.map(([v, l]) => el('div', { class: 'tile' }, [el('b', { text: String(v) }), el('span', { text: l })]))); }
  function skillsList(rec) {
    const w = weakSkills(rec);
    if (!w.length) return el('p', { class: 'muted', text: 'Play a few islands to see which skills need more practice.' });
    return el('ol', { class: 'skills' }, w.map(x => el('li', {}, [el('span', { text: x.name }), el('b', { text: `${x.acc}% of ${x.a}` })])));
  }
  function historyList(rec) {
    const h = (rec.history || []).slice().reverse().slice(0, 8);
    if (!h.length) return el('p', { class: 'muted', text: 'No games finished yet.' });
    return el('ul', { class: 'hist' }, h.map(g => { const isl = ISL.find(i => i.id === g.i) || {}; return el('li', {}, [el('span', { text: isl.name || g.i }), el('b', { text: `${g.r}/${g.n}` + (g.h ? ` · ${g.h} hint${g.h > 1 ? 's' : ''}` : '') }), el('small', { text: when(g.t) })]); }));
  }

  // ---------- a student's own progress ----------
  function renderStudent(box, rec, sid) {
    box.innerHTML = '';
    const t = totals(rec);
    const vals = TOPICS.map(x => topicPct(rec, x.id));
    box.append(
      tiles([[t.stars + ' / 24', 'stars'], [t.coins, 'coins'], [t.chars + ' / 9', 'characters'], [(rec.trophies || []).length + ' / 44', 'trophies'], [t.answered, 'questions answered'], [t.acc === null ? '—' : t.acc + '%', 'right overall']]),
      el('div', { class: 'two' }, [
        el('div', { class: 'panel' }, [el('h3', { text: 'Your topic strengths' }), radar([{ vals, counts: TOPICS.map(x => topicCount(rec, x.id)), label: 'You', color: '#ff6b4a' }]), el('p', { class: 'muted', text: 'Each point shows the percentage you got right on that day’s topic. A bigger shape means stronger.' })]),
        el('div', { class: 'panel' }, [el('h3', { text: 'Islands' }), islandBars(rec)])
      ]),
      el('div', { class: 'two' }, [
        el('div', { class: 'panel' }, [el('h3', { text: 'Skills to practise next' }), skillsList(rec)]),
        el('div', { class: 'panel' }, [el('h3', { text: 'Recent games' }), historyList(rec)])
      ])
    );
  }

  // ---------- progress code: lets a student hand their results to the lecturer ----------
  const enc = s => btoa(unescape(encodeURIComponent(s)));
  const dec = s => decodeURIComponent(escape(atob(s)));
  function sum(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function makeCode(sid, rec) {
    const body = JSON.stringify({ sid, name: rec.name, hints: rec.hints || 0, islands: rec.islands, points: rec.points || 0, topics: rec.topics || {}, kinds: rec.kinds || {}, history: (rec.history || []).slice(-15), updated: rec.updated || Date.now() });
    const b = enc(body);
    return 'MATHSISLES-' + b + '-' + sum(b);
  }
  function readCodes(text) {
    const out = [], bad = [];
    (text.match(/MATHSISLES-[A-Za-z0-9+/=]+-[a-z0-9]+/g) || []).forEach(c => {
      const parts = c.split('-'), chk = parts.pop(), b = parts.slice(1).join('-');
      try {
        if (sum(b) !== chk) throw new Error('changed');
        const o = JSON.parse(dec(b));
        if (!o.sid || typeof o.sid !== 'string') throw new Error('no id');
        out.push(o);
      } catch (e) { bad.push(c.slice(0, 24) + '…'); }
    });
    return { out, bad };
  }

  // ---------- lecturer dashboard ----------
  function classAverage(rows) {
    return TOPICS.map(t => { let a = 0, r = 0; rows.forEach(x => { const v = (x.topics || {})[t.id]; if (v) { a += v.a; r += v.r; } }); return pct(r, a); });
  }
  function classCounts(rows) { return TOPICS.map(t => rows.reduce((s, x) => s + topicCount(x, t.id), 0)); }
  const RETEACH_BELOW = 70;   // a topic is flagged for reteaching when the class gets less than this right
  function renderDashboard(box, rows, state) {
    box.innerHTML = '';
    const cls = classAverage(rows), clsN = classCounts(rows);
    const clsSeries = { vals: cls, counts: clsN, label: 'Whole class', color: '#19a3c0' };
    const all = rows.map(r => ({ r, t: totals(r) }));
    const n = rows.length;
    const avgStars = n ? (all.reduce((s, x) => s + x.t.stars, 0) / n).toFixed(1) : '—';
    const answered = all.reduce((s, x) => s + x.t.answered, 0);
    const right = all.reduce((s, x) => s + x.t.right, 0);
    box.append(tiles([[n, 'students'], [avgStars + (n ? ' / 24' : ''), 'average stars'], [answered ? pct(right, answered) + '%' : '—', 'class right overall'], [answered, 'questions answered']]));

    // class view
    const played = TOPICS.map((t, i) => ({ name: SHORT[i], p: cls[i], c: COLORS[i], n: clsN[i] })).filter(x => x.p !== null);
    const reteach = played.filter(x => x.p < RETEACH_BELOW).sort((a, b) => a.p - b.p);
    box.append(el('div', { class: 'two' }, [
      el('div', { class: 'panel' }, [el('h3', { text: 'Class topic strengths' }), radar([clsSeries]), el('p', { class: 'muted', text: 'Whole class: percent right on each day’s topic, across every student. Point at a dot to see the numbers.' })]),
      el('div', { class: 'panel' }, [el('h3', { text: 'Topics to reteach first' }),
        el('p', { class: 'muted', text: `Topics where the whole class gets less than ${RETEACH_BELOW}% right, weakest first.` }),
        reteach.length ? el('div', { class: 'bars' }, reteach.map(x => el('div', { class: 'bar' }, [el('div', { class: 'bl' }, [el('strong', { text: x.name }), el('small', { text: `${x.n} question${x.n === 1 ? '' : 's'} answered` })]), el('div', { class: 'track' }, el('div', { style: `width:${x.p}%;background:${x.c}` })), el('div', { class: 'bv', text: x.p + '%' })])))
          : el('p', { class: 'muted', text: played.length ? `Nothing to reteach yet. Every topic played so far is at ${RETEACH_BELOW}% or above.` : 'No games played yet.' })])
    ]));

    // student table
    const q = (state.search || '').toLowerCase();
    const list = all.filter(x => !q || (x.r.name || '').toLowerCase().includes(q) || x.r.sid.toLowerCase().includes(q));
    const sortKey = state.sort || 'stars';
    list.sort((a, b) => sortKey === 'name' ? (a.r.name || '').localeCompare(b.r.name || '') : sortKey === 'acc' ? (a.t.acc ?? -1) - (b.t.acc ?? -1) : sortKey === 'recent' ? (b.r.updated || 0) - (a.r.updated || 0) : b.t.stars - a.t.stars || b.t.coins - a.t.coins);
    const table = el('table', { class: 'stack' });
    const HEADS = ['Student', 'ID', 'Stars', 'Coins', 'Right', 'Answered', 'Hints', 'Weakest topic', 'Last played'];
    table.append(el('tr', {}, HEADS.map(h => el('th', { text: h }))));
    if (!list.length) table.append(el('tr', {}, el('td', { colspan: 9, text: n ? 'No student matches that search.' : 'No scores yet.' })));
    list.forEach(x => {
      const w = weakestTopic(x.r);
      const tr = el('tr', { class: 'pick' + (state.sel === x.r.sid ? ' sel' : ''), tabindex: 0, onclick: () => state.onSelect(x.r.sid), onkeydown: e => { if (e.key === 'Enter') state.onSelect(x.r.sid); } },
        [x.r.name || '', x.r.sid, x.t.stars, x.t.coins, x.t.acc === null ? '—' : x.t.acc + '%', x.t.answered, x.t.hints, w ? `${w.name} (${w.p}%)` : '—', when(x.r.updated)].map((c, k) => el('td', { text: String(c), 'data-l': HEADS[k] })));
      table.append(tr);
    });
    box.append(el('div', { class: 'panel' }, [
      el('div', { class: 'phead' }, [el('h3', { text: 'All students' }),
        el('input', { type: 'search', placeholder: 'Search name or ID', value: state.search || '', 'aria-label': 'Search students', oninput: e => state.onSearch(e.target.value), id: 'dashSearch' }),
        el('select', { 'aria-label': 'Sort students', onchange: e => state.onSort(e.target.value) }, [['stars', 'Most stars'], ['acc', 'Lowest % right'], ['name', 'Name A to Z'], ['recent', 'Last played']].map(([v, t]) => { const o = el('option', { value: v, text: t }); if (v === sortKey) o.selected = true; return o; }))]),
      el('p', { class: 'muted', text: 'Click a student to see their details below.' }),
      el('div', { class: 'scroll' }, table)
    ]));

    // one student
    const pickSel = el('select', { 'aria-label': 'Choose a student', onchange: e => state.onSelect(e.target.value) }, [el('option', { value: '', text: 'Choose a student…' })].concat(all.slice().sort((a, b) => (a.r.name || '').localeCompare(b.r.name || '')).map(x => { const o = el('option', { value: x.r.sid, text: `${x.r.name || ''} (${x.r.sid})` }); if (x.r.sid === state.sel) o.selected = true; return o; })));
    const detail = el('div', { class: 'panel', id: 'studentDetail' }, [el('div', { class: 'phead' }, [el('h3', { text: 'Student details' }), pickSel])]);
    const cur = rows.find(r => r.sid === state.sel);
    if (!cur) detail.append(el('p', { class: 'muted', text: 'Choose a student from the list or the table.' }));
    else {
      const t = totals(cur);
      detail.append(
        el('h2', { class: 'sname', text: `${cur.name || ''} · ${cur.sid}` }),
        tiles([[t.stars + ' / 24', 'stars'], [t.acc === null ? '—' : t.acc + '%', 'right overall'], [t.answered, 'questions answered'], [t.hints, 'hints used'], [t.coins, 'coins'], [t.chars + ' / 9', 'characters'], [(cur.trophies || []).length + ' / 44', 'trophies']]),
        el('p', { class: 'muted', text: `${t.games} games finished · last played ${when(cur.updated)}` }),
        el('div', { class: 'two' }, [
          el('div', {}, [radar([{ ...clsSeries, label: 'Class average', dash: true }, { vals: TOPICS.map(x => topicPct(cur, x.id)), counts: TOPICS.map(x => topicCount(cur, x.id)), label: cur.name || cur.sid, color: '#ff6b4a' }]), legend([['#ff6b4a', cur.name || cur.sid], ['#19a3c0', 'Class average', true]])]),
          el('div', {}, [islandBars(cur)])
        ]),
        el('div', { class: 'two' }, [el('div', {}, [el('h3', { text: 'Weakest skills' }), skillsList(cur)]), el('div', {}, [el('h3', { text: 'Recent games' }), historyList(cur)])])
      );
    }
    box.append(detail);
  }

  function tableText(rows) {
    // a name that starts with = + - or @ could run as a formula when pasted into Excel, so it gets a ' in front
    const safe = v => { v = String(v ?? '').replace(/[\t\r\n]/g, ' '); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    const head = ['Student', 'ID', 'Total stars', 'Coins', '% right', 'Questions answered', 'Hints used', ...TOPICS.map((t, i) => SHORT[i] + ' % right'), ...ISL.map(i => i.name + ' best'), 'Last played'];
    const lines = [head.join('\t')];
    rows.forEach(r => { const t = totals(r); lines.push([safe(r.name), safe(r.sid), t.stars, t.coins, t.acc ?? '', t.answered, t.hints, ...TOPICS.map(x => topicPct(r, x.id) ?? ''), ...ISL.map(i => ((r.islands || {})[i.id] || {}).best ?? ''), when(r.updated)].join('\t')); });
    return lines.join('\n');
  }

  return { renderStudent, renderDashboard, makeCode, readCodes, tableText, totals };
})();

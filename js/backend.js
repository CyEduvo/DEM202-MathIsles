/* Talks to Supabase for sign-in and saving. With no Supabase settings it runs in preview mode:
   the game works, but nothing is saved anywhere. */
window.Backend = (() => {
  const cfg = Object.assign({}, window.MATHS_ISLES_CONFIG || {});
  // A template value like '__SUPABASE_URL__' means the settings were never filled in: run in preview mode.
  ['SUPABASE_URL', 'SUPABASE_ANON_KEY'].forEach(k => { if (/^__.*__$/.test(String(cfg[k] || ''))) cfg[k] = ''; });
  const ISL = DEM.ISLANDS;
  let sb = null;
  const mode = (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase && window.supabase.createClient) ? 'supabase' : 'preview';
  if (mode === 'supabase') {
    // the sign-in lasts only while the tab is open, so a shared lab computer is safe after closing it
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
  }
  const normId = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
  const idLocal = id => normId(id).toLowerCase().replace(/[^a-z0-9._-]/g, '_');
  const idEmail = id => idLocal(id) + '@' + (cfg.STUDENT_EMAIL_DOMAIN || 'eduvoacademy.edu.my');
  const OLD_DOMAIN = 'students.example.com';   // accounts made before the school domain was used

  // plain-words errors for students
  function nice(err) {
    const m = String((err && (err.message || err.error_description)) || err || '');
    const code = String((err && err.code) || '');
    if (/email rate limit|over_email_send_rate_limit/i.test(m + ' ' + code)) return 'Too many new accounts at once, so Supabase stopped sending emails. Ask your lecturer to turn off email confirmation in Supabase, then try again.';
    if ((err && err.status === 429) || /rate limit|too many requests|over_request_rate_limit/i.test(m + ' ' + code)) return 'Too many tries from this network. Wait a minute and try again.';
    if (/invalid login credentials/i.test(m)) return 'That student ID or password is not right.';
    if (/already registered|already exists|User already/i.test(m)) return 'An account with that student ID already exists. Try signing in.';
    if (/password should be at least|weak password/i.test(m)) return 'Choose a longer password (at least 8 characters).';
    if (/Name and student ID are needed/i.test(m)) return 'Type your name and your student ID. A student ID uses only letters and numbers, no @ or spaces.';
    if (/Wrong class code/i.test(m)) return 'That class code is not right. Ask your lecturer for it.';
    if (/student_id|duplicate key/i.test(m)) return 'That student ID is already in use. Ask your lecturer.';
    if (/Email not confirmed/i.test(m)) return 'This account is not active yet. Ask your lecturer to turn off email confirmation in Supabase.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Cannot reach the class database. Check the internet connection and try again.';
    return m || 'Something went wrong. Please try again.';
  }

  // ---------- build the progress record the pages use ----------
  const starsFor = (right, n) => { const p = right / n; return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0; };
  // the same rules the database uses (finish_run in setup.sql); here they only drive what the screen shows
  const MEDALS = ['gold', 'silver', 'bronze'];
  const rules = {
    core: () => 25,
    chestFor: stars => ['wood', 'bronze', 'silver', 'gold'][stars] || 'wood',
    bonusCount: 3, bonusSeconds: 60,
    medalLimits: island => { const n = rules.core(island); return { gold: n * 25 + 75, silver: n * 40 + 75, bronze: n * 60 + 75 }; },
    medalFor(island, seconds, stars) { if (stars < 1) return null; const L = rules.medalLimits(island); return seconds <= L.gold ? 'gold' : seconds <= L.silver ? 'silver' : seconds <= L.bronze ? 'bronze' : null; },
    medalCoins: m => ({ gold: 75, silver: 40, bronze: 15 })[m] || 0,
    score(island, answers, seconds) {
      let right = 0, streak = 0, points = 0, bonusRight = 0, hints = 0, best = 0, lost = 0;
      answers.forEach(a => {
        if (a.lost) { lost++; return; }   // answers from a part that was played again after losing all lives
        if (a.bonus) { if (a.correct) { bonusRight++; points += 15; } return; }
        if (a.hinted) hints++;
        if (a.correct) { right++; streak++; best = Math.max(best, streak); points += a.hinted ? 5 : 10 + Math.min(10, 2 * (streak - 1)); } else streak = 0;
      });
      const total = rules.core(island), stars = starsFor(right, total), medal = rules.medalFor(island, seconds, stars);
      return { right, total, points, bonus_right: bonusRight, hints, stars, medal, coins: points + rules.medalCoins(medal), seconds: Math.round(seconds), best, lost };
    },
    // trophies a game wins (the database gives them out; this is the same rule, for preview mode)
    trophiesFor(island, s, have) {
      const t = [];
      if (s.stars >= 1) t.push(island + ':clear');
      if (s.medal === 'gold') t.push(island + ':gold');
      if (s.stars >= 1 && !s.lost) t.push(island + ':nolives');
      if (s.right === s.total) t.push(island + ':perfect');
      if (s.bonus_right === 3) t.push(island + ':bonus');
      if (s.best >= 10) t.push('all:streak10');
      if (s.best >= 20) t.push('all:streak20');
      const all = new Set((have || []).concat(t));
      const every = k => ['i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8'].every(i => all.has(i + ':' + k));
      if (every('clear')) t.push('all:clear');
      if (every('gold')) t.push('all:gold');
      return t.filter((x, i) => !(have || []).includes(x) && t.indexOf(x) === i);
    }
  };
  function buildRecord(p, runs, answers, state, trophies, house) {
    state = state || {};
    const r = { sid: p.student_id, name: p.name, uid: p.id, classId: p.class_id == null ? null : p.class_id, islands: {}, topics: {}, kinds: {}, history: [], hints: 0, points: 0, updated: 0,
      avatar: p.avatar || {}, gender: p.gender || null, coins: state.coins || 0, owned: state.owned || [], unlocked: state.unlocked || [],
      trophies: (trophies || []).map(t => t.id), house: house ? house.layout : null, chests: [] };
    runs.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach(x => {
      const cur = r.islands[x.island] || { best: 0, stars: 0, plays: 0, of: x.total };
      cur.best = Math.max(cur.best, x.right_count); cur.of = x.total; cur.plays++;
      cur.stars = Math.max(cur.stars, starsFor(x.right_count, x.total));
      if (x.medal && (!cur.medal || MEDALS.indexOf(x.medal) < MEDALS.indexOf(cur.medal))) cur.medal = x.medal;
      if (x.seconds && x.right_count >= x.total * 0.5 && (!cur.time || x.seconds < cur.time)) cur.time = x.seconds;
      r.islands[x.island] = cur;
      r.points += x.points; r.hints += x.hints;
      const t = new Date(x.created_at).getTime();
      r.updated = Math.max(r.updated, t);
      r.history.push({ i: x.island, r: x.right_count, n: x.total, h: x.hints, t, m: x.medal || null, s: x.seconds || null });
      if (x.chest && !x.chest_opened) r.chests.push({ run: x.id, tier: x.chest, i: x.island, t });   // chests not opened yet wait in the inventory
    });
    r.history = r.history.slice(-30);
    answers.forEach(a => {
      if (a.bonus) return;   // bonus-round answers don't change topic scores
      const T = r.topics[a.topic] = r.topics[a.topic] || { a: 0, r: 0 };
      const K = r.kinds[a.kind] = r.kinds[a.kind] || { a: 0, r: 0 };
      T.a++; K.a++; if (a.correct) { T.r++; K.r++; }
    });
    return r;
  }
  async function all(q) { // read every row, 1000 at a time
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await q().range(from, from + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) break;
    }
    return out;
  }

  // ---------- students ----------
  // Is a sign-in saved in this tab? Read straight from storage, so a reload can go to the right screen at once.
  function hasStoredSession() {
    if (mode !== 'supabase') return false;
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k)) { const v = JSON.parse(sessionStorage.getItem(k) || 'null'); if (v && (v.access_token || v.refresh_token)) return true; }
      }
    } catch (e) { /* storage blocked */ }
    return false;
  }
  async function session() { if (!sb) return null; const { data } = await sb.auth.getSession(); return data.session; }
  async function myProfile() {
    const s = await session(); if (!s) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  // Everything about the signed-in student, asked for all at once (one round trip, not seven one after another):
  // the profile's id is the user's id, so nothing has to wait for the profile first.
  async function myRecord() {
    const s = await session(); if (!s) return null;
    const uid = s.user.id;
    const opt = q => Promise.resolve(q).then(res => res.data, () => null);   // tables an older setup.sql doesn't have yet
    const [prof, runs, ans, state, trophies, house] = await Promise.all([
      sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
      all(() => sb.from('runs').select('*').eq('user_id', uid).order('id')),
      all(() => sb.from('answers').select('kind,topic,correct,bonus').eq('user_id', uid).order('id')),   // only what the record uses
      opt(sb.from('student_state').select('coins,owned,unlocked').eq('user_id', uid).maybeSingle()),
      opt(sb.from('trophies').select('id,earned_at').eq('user_id', uid)),
      opt(sb.from('houses').select('layout').eq('user_id', uid).maybeSingle())
    ]);
    if (prof.error) throw prof.error;
    if (!prof.data) return null;
    return buildRecord(prof.data, runs, ans, state, trophies || [], house);
  }
  // Students type their student ID; lecturers can type their email to play the game too.
  async function studentSignIn(id, password) {
    const raw = String(id || '').trim();
    const email = raw.includes('@') ? raw.toLowerCase() : idEmail(raw);
    let { error } = await sb.auth.signInWithPassword({ email, password });
    // an account made before the move to the school domain, if setup.sql has not moved it yet
    if (error && !raw.includes('@') && /invalid login credentials/i.test(error.message) && !email.endsWith('@' + OLD_DOMAIN)) {
      const again = await sb.auth.signInWithPassword({ email: idLocal(raw) + '@' + OLD_DOMAIN, password });
      if (!again.error) error = null;
    }
    if (error) throw new Error(nice(error));
    return true;   // the game loads the record next (myRecord), so the profile isn't fetched twice
  }
  // Is "Confirm email" switched on in Supabase? If it is, every new student account would try to
  // send an email to a made-up address, so we stop before asking Supabase to make the account.
  async function emailConfirmOn() {
    try {
      const r = await fetch(cfg.SUPABASE_URL.replace(/\/+$/, '') + '/auth/v1/settings', { headers: { apikey: cfg.SUPABASE_ANON_KEY } });
      if (!r.ok) return false;
      const j = await r.json();
      return j && j.mailer_autoconfirm === false;
    } catch (e) { return false; }   // can't tell: let Supabase decide
  }
  async function studentSignUp(id, name, password, code) {
    if (await emailConfirmOn()) throw new Error('New accounts are not open yet. Ask your lecturer to turn off "Confirm email" in Supabase.');
    const { data, error } = await sb.auth.signUp({ email: idEmail(id), password, options: { data: { student_id: normId(id), name } } });
    if (error) throw new Error(nice(error));
    if (!data.session) throw new Error('Your account was made but is not active yet. Ask your lecturer to turn off email confirmation in Supabase.');
    await joinClass(id, name, code);
  }
  async function joinAsLecturer() {
    const { error } = await sb.rpc('join_as_lecturer');
    if (error) throw new Error(notSetUp(error) ? 'The class database needs an update. Run the latest setup.sql in Supabase.' : nice(error));
  }
  async function joinClass(id, name, code) {
    const { error } = await sb.rpc('join_class', { p_code: String(code || '').trim(), p_student_id: normId(id), p_name: String(name || '').trim().slice(0, 60) });
    if (error) throw new Error(nice(error));
  }
  // a game is started and finished through the database, which checks it and works out the rewards
  const notSetUp = e => /could not find the function|schema cache|does not exist/i.test(String((e && e.message) || e));
  const SETUP_MSG = 'The class database needs an update. Ask your lecturer to run the latest setup.sql in Supabase.';
  async function startRun(island) {
    const { data, error } = await sb.rpc('start_run', { p_island: island });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
    return data;
  }
  async function finishRun(token, answers) {
    const s = await session(); if (!s) throw new Error('You are signed out. Sign in again to save.');
    if (!token) throw new Error('This game was not started properly, so it cannot be saved. Please play it again.');
    const { data, error } = await sb.rpc('finish_run', { p_token: token, p_answers: answers });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
    return data;
  }
  async function buyItem(key) {
    const { data, error } = await sb.rpc('buy_item', { p_item: key });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
    return data;
  }
  async function openChest(runId) {
    const { data, error } = await sb.rpc('open_chest', { p_run: runId });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
    return data;
  }
  async function saveHouse(layout) {
    const { error } = await sb.rpc('save_house', { p_layout: layout });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
  }
  async function saveAvatar(avatar, gender) {
    const { error } = await sb.rpc('save_avatar', { p_avatar: avatar, p_gender: gender || null });
    if (error) throw new Error(notSetUp(error) ? SETUP_MSG : nice(error));
  }
  async function signOut() { if (sb) await sb.auth.signOut(); }

  // ---------- lecturer ----------
  async function lecturerSignIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new Error(/invalid login/i.test(error.message) ? 'That email or password is not right.' : nice(error));
  }
  async function lecturerSignUp(email, password) {
    const { data, error } = await sb.auth.signUp({ email: String(email).trim(), password });
    if (error) throw new Error(/already registered|already exists|User already/i.test(error.message) ? 'An account with that email already exists. Sign in with its password, or delete the user in Supabase (Authentication, then Users) and create it again.' : nice(error));
    return !!data.session;
  }
  async function isLecturer() {
    const { data, error } = await sb.rpc('is_lecturer');
    if (error) throw new Error(nice(error));
    return !!data;
  }
  async function isSuperadmin() {
    const { data, error } = await sb.rpc('is_superadmin');
    if (error) return false;   // roles not set up yet
    return !!data;
  }
  async function listAccounts() {
    const { data, error } = await sb.rpc('list_accounts');
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
    return data || [];
  }
  async function setRole(uid, role, on) {
    const { error } = await sb.rpc('set_role', { p_user: uid, p_role: role, p_on: !!on });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
  }
  // superadmins: fix or remove a student account (the database checks every rule again)
  async function adminUpdateAccount(uid, name, studentId, password) {
    const { data, error } = await sb.rpc('admin_update_account', { p_user: uid, p_name: String(name || ''), p_student_id: String(studentId || ''), p_password: String(password || '') });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
    return data;
  }
  async function adminDeleteAccount(uid) {
    const { error } = await sb.rpc('admin_delete_account', { p_user: uid });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
  }
  const ID_OK = /^[A-Z0-9._-]{2,20}$/;   // the same rule the database uses
  const idOk = id => ID_OK.test(normId(id));
  async function currentEmail() { const s = await session(); return s ? s.user.email : ''; }
  async function allRecords() {
    // lecturers' and superadmins' own games are not class results
    let staff = new Set();
    try { (await all(() => sb.from('user_roles').select('user_id,role').order('user_id'))).forEach(r => { if (r.role !== 'student') staff.add(r.user_id); }); } catch (e) { /* roles not set up yet */ }
    const profiles = (await all(() => sb.from('profiles').select('*').order('student_id'))).filter(p => !p.staff && !staff.has(p.id));
    const runs = await all(() => sb.from('runs').select('*').order('id'));
    const ans = await all(() => sb.from('answers').select('*').order('id'));
    let states = [], tro = [];
    try { states = await all(() => sb.from('student_state').select('user_id,coins,owned,unlocked').order('user_id')); } catch (e) { /* not set up yet */ }
    try { tro = await all(() => sb.from('trophies').select('user_id,id').order('user_id')); } catch (e) { /* not set up yet */ }
    const byU = {};
    profiles.forEach(p => { byU[p.id] = { p, runs: [], ans: [], st: null, tro: [] }; });
    tro.forEach(x => byU[x.user_id] && byU[x.user_id].tro.push(x));
    runs.forEach(x => byU[x.user_id] && byU[x.user_id].runs.push(x));
    ans.forEach(x => byU[x.user_id] && byU[x.user_id].ans.push(x));
    states.forEach(x => { if (byU[x.user_id]) byU[x.user_id].st = x; });
    return Object.values(byU).map(o => buildRecord(o.p, o.runs, o.ans, o.st, o.tro));
  }
  async function getJoinCode() {
    const { data, error } = await sb.from('class_settings').select('join_code').eq('id', 1).maybeSingle();
    if (error) throw new Error(nice(error));
    return data ? data.join_code : '';
  }
  async function setJoinCode(code) {
    const { error } = await sb.from('class_settings').update({ join_code: String(code).trim() }).eq('id', 1);
    if (error) throw new Error(nice(error));
  }
  // classes: each has its own class code (lecturers only; the database checks this)
  async function listClasses() {
    const { data, error } = await sb.from('classes').select('id,name,join_code').order('id');
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
    return data || [];
  }
  async function saveClass(id, name, code) {
    const { data, error } = await sb.rpc('save_class', { p_id: id == null ? null : id, p_name: String(name || ''), p_code: String(code || '') });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
    return data;
  }
  async function deleteClass(id) {
    const { error } = await sb.rpc('delete_class', { p_id: id });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
  }
  async function setStudentClass(uid, classId) {
    const { error } = await sb.rpc('set_student_class', { p_user: uid, p_class: classId });
    if (error) throw new Error(notSetUp(error) ? 'Run the latest setup.sql in Supabase first.' : nice(error));
  }
  async function deleteStudent(uid) {
    const { error } = await sb.from('profiles').delete().eq('id', uid);
    if (error) throw new Error(nice(error));
  }

  return { mode, normId, idOk, nice, adminUpdateAccount, adminDeleteAccount, rules, hasStoredSession, session, myProfile, myRecord, studentSignIn, studentSignUp, joinClass, joinAsLecturer, isSuperadmin, listAccounts, setRole, startRun, finishRun, openChest, buyItem, saveAvatar, saveHouse, signOut,
    lecturerSignIn, lecturerSignUp, isLecturer, emailConfirmOn, currentEmail, allRecords, getJoinCode, setJoinCode, deleteStudent, listClasses, saveClass, deleteClass, setStudentClass, starsFor };
})();

/* Talks to Supabase for sign-in and saving. With no Supabase settings it runs in preview mode:
   the game works, but nothing is saved anywhere. */
window.Backend = (() => {
  const cfg = window.MATHS_ISLES_CONFIG || {};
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
  const idEmail = id => normId(id).toLowerCase().replace(/[^a-z0-9._-]/g, '_') + '@' + (cfg.STUDENT_EMAIL_DOMAIN || 'students.example.com');

  // plain-words errors for students
  function nice(err) {
    const m = String((err && (err.message || err.error_description)) || err || '');
    const code = String((err && err.code) || '');
    if (/email rate limit|over_email_send_rate_limit/i.test(m + ' ' + code)) return 'Too many new accounts at once, so Supabase stopped sending emails. Ask your lecturer to turn off email confirmation in Supabase, then try again.';
    if ((err && err.status === 429) || /rate limit|too many requests|over_request_rate_limit/i.test(m + ' ' + code)) return 'Too many tries from this network. Wait a minute and try again.';
    if (/invalid login credentials/i.test(m)) return 'That student ID or password is not right.';
    if (/already registered|already exists|User already/i.test(m)) return 'An account with that student ID already exists. Try signing in.';
    if (/password should be at least|weak password/i.test(m)) return 'Choose a longer password (at least 8 characters).';
    if (/Wrong class code/i.test(m)) return 'That class code is not right. Ask your lecturer for it.';
    if (/student_id|duplicate key/i.test(m)) return 'That student ID is already in use. Ask your lecturer.';
    if (/Email not confirmed/i.test(m)) return 'This account is not active yet. Ask your lecturer to turn off email confirmation in Supabase.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Cannot reach the class database. Check the internet connection and try again.';
    return m || 'Something went wrong. Please try again.';
  }

  // ---------- build the progress record the pages use ----------
  const starsFor = (right, n) => { const p = right / n; return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0; };
  function buildRecord(p, runs, answers) {
    const r = { sid: p.student_id, name: p.name, uid: p.id, islands: {}, topics: {}, kinds: {}, history: [], hints: 0, points: 0, updated: 0 };
    runs.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach(x => {
      const cur = r.islands[x.island] || { best: 0, stars: 0, plays: 0, of: x.total };
      cur.best = Math.max(cur.best, x.right_count); cur.of = x.total; cur.plays++;
      cur.stars = Math.max(cur.stars, starsFor(x.right_count, x.total));
      r.islands[x.island] = cur;
      r.points += x.points; r.hints += x.hints;
      const t = new Date(x.created_at).getTime();
      r.updated = Math.max(r.updated, t);
      r.history.push({ i: x.island, r: x.right_count, n: x.total, h: x.hints, t });
    });
    r.history = r.history.slice(-30);
    answers.forEach(a => {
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
  async function session() { if (!sb) return null; const { data } = await sb.auth.getSession(); return data.session; }
  async function myProfile() {
    const s = await session(); if (!s) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function myRecord() {
    const p = await myProfile(); if (!p) return null;
    const runs = await all(() => sb.from('runs').select('island,right_count,total,points,hints,created_at').eq('user_id', p.id).order('id'));
    const ans = await all(() => sb.from('answers').select('kind,topic,correct').eq('user_id', p.id).order('id'));
    return buildRecord(p, runs, ans);
  }
  async function studentSignIn(id, password) {
    const { error } = await sb.auth.signInWithPassword({ email: idEmail(id), password });
    if (error) throw new Error(nice(error));
    return myProfile();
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
  async function joinClass(id, name, code) {
    const { error } = await sb.rpc('join_class', { p_code: String(code || '').trim(), p_student_id: normId(id), p_name: String(name || '').trim().slice(0, 60) });
    if (error) throw new Error(nice(error));
  }
  async function saveRun(run) {
    const s = await session(); if (!s) throw new Error('You are signed out. Sign in again to save.');
    const { data, error } = await sb.from('runs').insert({ island: run.island, right_count: run.right, total: run.total, points: run.points, hints: run.hints }).select('id').single();
    if (error) throw new Error(nice(error));
    const rows = run.answers.map(a => ({ run_id: data.id, kind: a.kind, topic: a.topic, tier: a.tier, correct: a.correct, hinted: a.hinted }));
    const res = await sb.from('answers').insert(rows);
    if (res.error) throw new Error(nice(res.error));
    return true;
  }
  async function signOut() { if (sb) await sb.auth.signOut(); }

  // ---------- lecturer ----------
  async function lecturerSignIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new Error(/invalid login/i.test(error.message) ? 'That email or password is not right.' : nice(error));
  }
  async function lecturerSignUp(email, password) {
    const { data, error } = await sb.auth.signUp({ email: String(email).trim(), password });
    if (error) throw new Error(nice(error));
    return !!data.session;
  }
  async function isLecturer() {
    const { data, error } = await sb.rpc('is_lecturer');
    if (error) throw new Error(nice(error));
    return !!data;
  }
  async function currentEmail() { const s = await session(); return s ? s.user.email : ''; }
  async function allRecords() {
    const profiles = await all(() => sb.from('profiles').select('*').order('student_id'));
    const runs = await all(() => sb.from('runs').select('user_id,island,right_count,total,points,hints,created_at').order('id'));
    const ans = await all(() => sb.from('answers').select('user_id,kind,topic,correct').order('id'));
    const byU = {};
    profiles.forEach(p => { byU[p.id] = { p, runs: [], ans: [] }; });
    runs.forEach(x => byU[x.user_id] && byU[x.user_id].runs.push(x));
    ans.forEach(x => byU[x.user_id] && byU[x.user_id].ans.push(x));
    return Object.values(byU).map(o => buildRecord(o.p, o.runs, o.ans));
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
  async function deleteStudent(uid) {
    const { error } = await sb.from('profiles').delete().eq('id', uid);
    if (error) throw new Error(nice(error));
  }

  return { mode, normId, nice, session, myProfile, myRecord, studentSignIn, studentSignUp, joinClass, saveRun, signOut,
    lecturerSignIn, lecturerSignUp, isLecturer, emailConfirmOn, currentEmail, allRecords, getJoinCode, setJoinCode, deleteStudent, starsFor };
})();

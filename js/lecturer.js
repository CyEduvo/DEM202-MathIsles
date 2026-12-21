/* Lecturer sign-in and class dashboard. Only accounts listed in the lecturers table can read students' data;
   the database rules enforce this, not this page. */
{
  const $ = id => document.getElementById(id);
  const B = window.Backend;
  const GATES = ['lsignin', 'lsignup', 'notLecturer', 'noConfig'];
  function gate(id, msg) {
    $('dashboard').classList.add('hidden'); $('gate').classList.remove('hidden');
    GATES.forEach(g => $(g).classList.toggle('hidden', g !== id));
    $('gateErr').textContent = msg || '';
  }
  function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }

  async function afterSignIn() {
    let ok = false;
    try { ok = await B.isLecturer(); } catch (e) { gate('lsignin', e.message); return; }
    if (!ok) {
      const email = await B.currentEmail();
      $('sqlLine').textContent = `insert into public.lecturers (user_id)\nselect id from auth.users where email = '${String(email).replace(/'/g, "''")}';`;
      gate('notLecturer');
      return;
    }
    openDashboard();
  }

  $('lsignin').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('lEmail').value.trim(), pw = $('lPw').value;
    if (!email || !pw) { $('gateErr').textContent = 'Type your email and password.'; return; }
    $('lGo').disabled = true;
    try { await B.lecturerSignIn(email, pw); $('lPw').value = ''; await afterSignIn(); }
    catch (er) { $('gateErr').textContent = er.message; }
    $('lGo').disabled = false;
  });
  $('lsignup').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('luEmail').value.trim(), pw = $('luPw').value, pw2 = $('luPw2').value;
    if (!email || !pw) { $('gateErr').textContent = 'Type your email and a password.'; return; }
    if (pw.length < 12) { $('gateErr').textContent = 'Use at least 12 characters for the lecturer password.'; return; }
    if (pw !== pw2) { $('gateErr').textContent = 'The two passwords are not the same.'; return; }
    $('luGo').disabled = true;
    try {
      const signedIn = await B.lecturerSignUp(email, pw);
      $('luPw').value = ''; $('luPw2').value = '';
      if (signedIn) await afterSignIn();
      else gate('lsignin', 'Account made. If Supabase sent you a confirmation email, confirm it, then sign in.');
    } catch (er) { $('gateErr').textContent = er.message; }
    $('luGo').disabled = false;
  });
  $('toLsignup').addEventListener('click', () => gate('lsignup'));
  $('toLsignin').addEventListener('click', () => gate('lsignin'));
  $('checkAgain').addEventListener('click', afterSignIn);
  $('nlOut').addEventListener('click', async () => { await B.signOut(); gate('lsignin'); });

  // ---------------- dashboard ----------------
  let dash = { rows: [], sel: '', search: '', sort: 'stars' };
  async function openDashboard() {
    $('gate').classList.add('hidden');
    $('dashboard').classList.remove('hidden');
    $('dashNote').textContent = 'Loading…';
    try {
      dash.rows = await B.allRecords();
      $('dashNote').textContent = `${dash.rows.length} student${dash.rows.length === 1 ? '' : 's'} · updated ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
    } catch (e) { $('dashNote').textContent = 'Could not load the class: ' + e.message; dash.rows = []; }
    if (dash.sel && !dash.rows.some(r => r.sid === dash.sel)) dash.sel = '';
    draw();
    B.emailConfirmOn().then(on => {
      if (on) $('dashNote').textContent += ' · Students cannot sign up yet: turn off "Confirm email" in Supabase (Authentication → Sign In / Providers → Email).';
    });
    B.getJoinCode().then(c => { $('codeNow').textContent = c || '(none)'; }).catch(e => { $('codeNow').textContent = '?'; $('codeMsg').textContent = e.message; });
  }
  function draw(focusSearch) {
    Progress.renderDashboard($('dashBody'), dash.rows, {
      sel: dash.sel, search: dash.search, sort: dash.sort,
      onSelect: id => { dash.sel = id; draw(); const d = $('studentDetail'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
      onSearch: v => { dash.search = v; draw(true); },
      onSort: v => { dash.sort = v; draw(); }
    });
    if (focusSearch) { const i = $('dashSearch'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    $('dangerZone').classList.toggle('hidden', !dash.sel);
    $('delMsg').textContent = ''; armed = false; $('delBtn').textContent = 'Delete results';
  }
  $('dashRefresh').addEventListener('click', openDashboard);
  $('dashCopy').addEventListener('click', () => {
    const text = Progress.tableText(dash.rows);
    const fail = () => toast('Copy was blocked. Try again or use another browser.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Copied. Paste it into Excel.'), fail); else fail();
  });
  $('dashLogout').addEventListener('click', async () => { await B.signOut(); dash = { rows: [], sel: '', search: '', sort: 'stars' }; $('dashBody').innerHTML = ''; gate('lsignin'); });
  $('codeSave').addEventListener('click', async () => {
    const c = $('codeNew').value.trim();
    if (c.length < 4) { $('codeMsg').textContent = 'Use at least 4 characters.'; return; }
    try { await B.setJoinCode(c); $('codeNow').textContent = c; $('codeNew').value = ''; $('codeMsg').textContent = 'Class code changed.'; }
    catch (e) { $('codeMsg').textContent = e.message; }
  });
  let armed = false;
  $('delBtn').addEventListener('click', async () => {
    const r = dash.rows.find(x => x.sid === dash.sel); if (!r) return;
    if (!armed) { armed = true; $('delBtn').textContent = `Click again to delete ${r.name} (${r.sid})`; setTimeout(() => { if (armed) { armed = false; $('delBtn').textContent = 'Delete results'; } }, 5000); return; }
    armed = false;
    try { await B.deleteStudent(r.uid); dash.sel = ''; toast('Deleted.'); openDashboard(); }
    catch (e) { $('delMsg').textContent = e.message; }
  });

  // ---------------- start ----------------
  if (B.mode !== 'supabase') gate('noConfig');
  else {
    if (B.hasStoredSession()) {
      // signed in already in this tab: go straight to the dashboard and load it; no sign-in screen in between
      $('gate').classList.add('hidden'); $('dashboard').classList.remove('hidden'); $('dashNote').textContent = 'Loading…';
      B.session().then(s => (s ? afterSignIn() : gate('lsignin'))).catch(() => gate('lsignin'));
    } else gate('lsignin');
  }
}

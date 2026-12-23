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
      $('sqlLine').textContent = `insert into public.lecturers (user_id)\nselect id from auth.users where lower(email) = lower('${String(email).replace(/'/g, "''")}')\non conflict do nothing;`;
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
    B.isSuperadmin().then(on => { $('rolesPanel').classList.toggle('hidden', !on); if (on && roles.list) drawRoles(); });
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

  // ---------------- accounts and roles (superadmins only; the database checks this too) ----------------
  const roles = { list: null, search: '', me: '', edit: '', note: '' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ROLE_NAMES = { student: 'Student', lecturer: 'Lecturer', superadmin: 'Superadmin' };
  async function loadRoles() {
    $('rolesMsg').textContent = 'Loading…';
    try { roles.me = String(await B.currentEmail().catch(() => '')).toLowerCase(); roles.list = await B.listAccounts(); $('rolesLoad').textContent = 'Refresh'; drawRoles(); }
    catch (e) { $('rolesMsg').textContent = e.message; }
  }
  function drawRoles() {
    const q = roles.search.trim().toLowerCase();
    const all = roles.list || [];
    const hit = all.filter(a => !q || [a.email, a.name, a.student_id].some(v => String(v || '').toLowerCase().includes(q)));
    const isStaff = a => a.roles.some(r => r !== 'student');
    hit.sort((a, b) => isStaff(b) - isStaff(a));   // lecturers and superadmins first
    const shown = hit.slice(0, 60);
    const btn = (a, role) => {
      const has = a.roles.includes(role);
      if (has && role === 'superadmin' && String(a.email || '').toLowerCase() === roles.me) return '';   // you can't remove your own superadmin role
      return `<button type="button" class="${has ? 'ghost' : 'next'} rbtn" data-u="${esc(a.user_id)}" data-r="${role}" data-on="${has ? 0 : 1}">${has ? 'Remove ' : 'Make '}${ROLE_NAMES[role].toLowerCase()}</button>`;
    };
    $('rolesList').innerHTML = `<table class="stack"><thead><tr><th>Account</th><th>Name</th><th>Roles</th><th></th></tr></thead><tbody>${shown.map(a => `
      <tr><td data-l="Account">${esc(a.student_id && /@students\./.test(a.email || '') ? a.student_id : a.email)}</td>
      <td data-l="Name">${esc(a.name || '')}</td>
      <td data-l="Roles">${a.roles.length ? a.roles.map(r => `<span class="rolechip ${r}">${ROLE_NAMES[r] || esc(r)}</span>`).join(' ') : '<span class="muted">none</span>'}</td>
      <td data-l=""><div class="acts">${btn(a, 'lecturer')}${btn(a, 'superadmin')}${isStaff(a) ? '' : `<button type="button" class="ghost rbtn abtn" data-u="${esc(a.user_id)}" data-act="edit">Edit</button><button type="button" class="ghost rbtn abtn del" data-u="${esc(a.user_id)}" data-act="del">Delete account</button>`}</div></td></tr>
      ${roles.edit === a.user_id ? editRow(a) : ''}`).join('')}</tbody></table>`;
    $('rolesMsg').textContent = `${all.length} account${all.length === 1 ? '' : 's'}` + (hit.length > shown.length ? ` · showing ${shown.length} of ${hit.length}: search to find others` : '') + (roles.note ? ` · ${roles.note}` : '');
  }
  // superadmins: fix a student's name, student ID or password, or delete the account (students only)
  function editRow(a) {
    return `<tr class="editrow"><td colspan="4"><form class="acctedit" data-u="${esc(a.user_id)}">
      <p class="muted">${a.student_id ? '' : 'This account never finished joining the class. Type the student\'s real name and student ID, and a new password, then tell them to sign in with that ID. '}A student ID change also changes what they sign in with. Leave the password empty to keep it.</p>
      <div class="fields">
        <label>Name <input name="name" maxlength="60" value="${esc(a.name || '')}" required></label>
        <label>Student ID <input name="sid" maxlength="20" value="${esc(a.student_id || '')}" required></label>
        <label>New password <input name="pw" type="text" maxlength="72" autocomplete="off" placeholder="at least 8 characters"></label>
      </div>
      <div class="btns"><button class="next rbtn" type="submit">Save</button><button class="ghost rbtn" type="button" data-act="cancel">Cancel</button></div>
    </form></td></tr>`;
  }
  $('rolesList').addEventListener('submit', async e => {
    const f = e.target.closest('.acctedit'); if (!f) return;
    e.preventDefault();
    const a = (roles.list || []).find(x => x.user_id === f.dataset.u); if (!a) return;
    const name = f.elements.name.value.trim(), sidNew = f.elements.sid.value.trim(), pw = f.elements.pw.value;
    if (!B.idOk(sidNew)) { $('rolesMsg').textContent = 'A student ID can only have letters, numbers, dots, dashes and underscores (2 to 20 characters).'; return; }
    if (pw && pw.length < 8) { $('rolesMsg').textContent = 'Choose a password with at least 8 characters.'; return; }
    const go = f.querySelector('button[type=submit]'); go.disabled = true; go.textContent = 'Saving…';
    try {
      const signIn = await B.adminUpdateAccount(a.user_id, name, sidNew, pw);
      roles.edit = '';
      await loadRoles();
      roles.note = `Saved: ${name} signs in with student ID ${signIn}${pw ? ' and the new password' : ''}.`; drawRoles();
      openDashboard();
    } catch (er) { $('rolesMsg').textContent = er.message; go.disabled = false; go.textContent = 'Save'; }
  });
  $('rolesLoad').addEventListener('click', loadRoles);
  $('rolesSearch').addEventListener('input', e => { roles.search = e.target.value; if (roles.list) drawRoles(); });
  $('rolesList').addEventListener('click', async e => {
    const b = e.target.closest('.rbtn'); if (!b) return;
    if (b.dataset.act === 'cancel') { roles.edit = ''; drawRoles(); return; }
    roles.note = '';
    if (b.dataset.act === 'edit') { roles.edit = roles.edit === b.dataset.u ? '' : b.dataset.u; drawRoles(); return; }
    if (b.dataset.act === 'del') {
      const d = (roles.list || []).find(x => x.user_id === b.dataset.u); if (!d) return;
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again: delete for good'; setTimeout(() => { if (b.isConnected && b.dataset.armed === '1') drawRoles(); }, 5000); return; }
      b.disabled = true;
      try { await B.adminDeleteAccount(d.user_id); if (roles.edit === d.user_id) roles.edit = ''; roles.note = `Deleted ${d.email} and all its games.`; await loadRoles(); openDashboard(); }
      catch (er) { $('rolesMsg').textContent = er.message; b.disabled = false; }
      return;
    }
    if (b.type === 'submit') return;
    const a = (roles.list || []).find(x => x.user_id === b.dataset.u); if (!a) return;
    const on = b.dataset.on === '1', role = b.dataset.r;
    if (!on && b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to confirm'; setTimeout(() => { if (b.isConnected) drawRoles(); }, 4000); return; }
    b.disabled = true;
    try { await B.setRole(a.user_id, role, on); toast(`${a.email}: ${on ? 'now' : 'no longer'} ${ROLE_NAMES[role].toLowerCase()}.`); await loadRoles(); openDashboard(); }
    catch (er) { $('rolesMsg').textContent = er.message; b.disabled = false; }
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

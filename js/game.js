/* Maths Isles: the game, its 3D world, and student sign-in. */
{
  const $ = id => document.getElementById(id);
  const ISL = DEM.ISLANDS;
  const OPT_COL = ['#ff6b4a', '#ffb238', '#9b5de5'];
  const LETTERS = ['A', 'B', 'C'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const has3D = !!window.THREE;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const B = window.Backend;

  // ---------------- the signed-in student (kept in memory only) ----------------
  let sid = null, me = null;
  const rec = () => me;
  const totalStars = r => Object.values(r.islands || {}).reduce((s, x) => s + (x.stars || 0), 0);

  // ---------------- sign-in screens ----------------
  const FORMS = ['signinForm', 'signupForm', 'joinForm', 'previewBox', 'checkBox'];
  function showForm(id) {
    FORMS.forEach(f => $(f).classList.toggle('hidden', f !== id));
    $('loginErr').textContent = '';
    const first = $(id).querySelector('input,button'); if (first) first.focus();
  }
  function busy(btn, on, label) { btn.disabled = on; if (label) btn.textContent = label; }
  async function afterSignIn() {
    let r = await B.myRecord();
    if (!r && await B.isLecturer().catch(() => false)) {   // a lecturer playing: their game is kept out of class results
      try { await B.joinAsLecturer(); r = await B.myRecord(); }
      catch (er) { $('login').classList.remove('hidden'); showForm('signinForm'); $('loginErr').textContent = er.message; return; }
    }
    if (!r) { $('login').classList.remove('hidden'); showForm('joinForm'); $('loginErr').textContent = 'One more step: join your class with the class code.'; return; }
    if (B.mode === 'supabase') keepRecord(r);
    if (sid && sid === r.sid) { me = r; refreshAll(); refreshPortrait(); return; }   // the map already shows the copy from earlier in this tab: just bring it up to date
    enterGame(r);
  }
  // the last record, kept for this tab only (like the sign-in), so a reload shows the map, bar and island list at once
  const REC_KEY = 'mi-record';
  function keepRecord(r) { try { sessionStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) { /* storage full or blocked */ } }
  function keptRecord() { try { return JSON.parse(sessionStorage.getItem(REC_KEY) || 'null'); } catch (e) { return null; } }
  function forgetRecord() { try { sessionStorage.removeItem(REC_KEY); } catch (e) { /* ignore */ } }
  addEventListener('pagehide', () => { if (me && sid && B.mode === 'supabase') keepRecord(me); });   // coins and stars won this visit are in the copy next time
  function enterGame(r) {
    me = r; sid = r.sid;
    ['signinPw', 'upPw', 'upPw2'].forEach(id => { $(id).value = ''; });
    $('login').classList.add('hidden');
    $('bar').classList.remove('hidden');
    musicOnGesture();
    showMap();
    if (!r.avatar || !r.avatar.species) setTimeout(() => { if (!run) openWardrobe('char'); }, 500);   // first time: make your explorer
  }
  $('signinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const id = $('signinId').value.trim(), pw = $('signinPw').value;
    if (!id || !pw) { $('loginErr').textContent = 'Type your student ID and your password.'; return; }
    musicOnGesture();
    busy($('signinGo'), true, 'Signing in…');
    try { await B.studentSignIn(id, pw); await afterSignIn(); }
    catch (er) { $('loginErr').textContent = er.message; }
    busy($('signinGo'), false, 'Set sail');
  });
  $('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('upName').value.trim(), id = $('upId').value.trim(), pw = $('upPw').value, pw2 = $('upPw2').value, code = $('upCode').value.trim();
    if (!name || !id || !pw || !code) { $('loginErr').textContent = 'Fill in every box.'; return; }
    if (B.normId(id).length < 2) { $('loginErr').textContent = 'That student ID looks too short.'; return; }
    if (!B.idOk(id)) { $('loginErr').textContent = 'Type only your student ID, like E07260686. Use letters and numbers, no @ or spaces.'; return; }
    if (pw.length < 8) { $('loginErr').textContent = 'Choose a password with at least 8 characters.'; return; }
    if (pw !== pw2) { $('loginErr').textContent = 'The two passwords are not the same.'; return; }
    musicOnGesture();
    busy($('signupGo'), true, 'Creating your account…');
    try { await B.studentSignUp(id, name, pw, code); await afterSignIn(); }
    catch (er) {
      // the account may exist already but the class code was wrong: let them fix just the code
      let signedIn = null; try { signedIn = await B.session(); } catch (e2) { /* not signed in */ }
      if (signedIn && !(await B.myProfile().catch(() => null))) { $('joinName').value = name; $('joinId').value = id; showForm('joinForm'); $('joinCode').focus(); }
      $('loginErr').textContent = er.message;
    }
    busy($('signupGo'), false, 'Create my account');
  });
  $('joinForm').addEventListener('submit', async e => {
    e.preventDefault();
    busy($('joinGo'), true, 'Joining…');
    try { await B.joinClass($('joinId').value, $('joinName').value, $('joinCode').value); await afterSignIn(); }
    catch (er) { $('loginErr').textContent = er.message; }
    busy($('joinGo'), false, 'Join my class');
  });
  $('toSignup').addEventListener('click', () => showForm('signupForm'));
  $('toSignin').addEventListener('click', () => showForm('signinForm'));
  $('joinOut').addEventListener('click', async () => { await B.signOut(); showForm('signinForm'); });
  $('previewGo').addEventListener('click', () => enterGame({ sid: 'PREVIEW', name: 'Guest', islands: {}, topics: {}, kinds: {}, history: [], hints: 0, points: 0, updated: 0, coins: 0, owned: [], unlocked: [], trophies: [], chests: [] }));

  async function logOut() {
    endRun(true);
    forgetRecord();
    try { await B.signOut(); } catch (e) { /* signed out locally anyway */ }
    sid = null; me = null; pending = null;
    $('bar').classList.add('hidden'); $('journey').classList.add('hidden'); $('tags').innerHTML = '';
    $('progress').classList.add('hidden');
    $('login').classList.remove('hidden');
    $('signinId').value = '';
    showForm(B.mode === 'preview' ? 'previewBox' : 'signinForm');
  }
  // Log out asks first in a small popup, so a stray click can't end a game
  (function () {
    const box = $('logoutAsk'), btn = $('logoutBtn');
    const close = () => { box.classList.add('hidden'); btn.focus(); };
    btn.addEventListener('click', e => {
      e.preventDefault();
      $('logoutMsg').textContent = run && run.state !== 'done'
        ? "Your game on this island isn't finished, so it won't be saved. Your stars, coins and things from before are safe."
        : 'Your stars, coins and things are saved. You can sign back in any time.';
      box.classList.remove('hidden'); sfx('pop'); $('logoutNo').focus();
    });
    $('logoutNo').addEventListener('click', close);
    $('logoutYes').addEventListener('click', () => { box.classList.add('hidden'); logOut(); });
    box.addEventListener('click', e => { if (e.target === box) close(); });   // tap outside the card to stay
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('logoutNo') ? $('logoutYes') : $('logoutNo')).focus(); }   // keep focus in the popup
    });
  })();

  // ---------------- the Learning Hut: teaching cards for each island ----------------
  const less = { isl: 0, card: 0, from: null };
  const READ_KEY = 'mi-lessons-read';
  const readSet = () => { try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch (e) { return new Set(); } };
  function markRead(id) { const s = readSet(); s.add(id); try { localStorage.setItem(READ_KEY, JSON.stringify([...s])); } catch (e) { /* ignore */ } }
  function openLessons(i) {
    if (!window.LESSONS) return;
    less.isl = Number.isInteger(i) ? i : less.isl; less.card = 0;
    less.from = document.activeElement;
    drawLessons();
    $('lessons').classList.remove('hidden'); sfx('pop');
    document.querySelector('.lpanel').scrollTop = 0;
    $('lessNext').focus();
  }
  function closeLessons() { $('lessons').classList.add('hidden'); if (less.from && less.from.focus && document.contains(less.from)) less.from.focus(); }
  function drawLessons() {
    const isl = ISL[less.isl], cards = LESSONS[isl.id] || [], c = cards[less.card], read = readSet();
    $('lessIsl').innerHTML = ISL.map((x, k) => `<button type="button" role="tab" aria-selected="${k === less.isl}" class="${k === less.isl ? 'on' : ''}" data-k="${k}" style="--tc:${x.mixed ? '#e2412f' : hex(x.color)}"><span class="dot">${x.mixed ? 'Ex' : k + 1}</span><span>${x.name}</span>${read.has(x.id) ? '<i class="done" title="All cards read">✓</i>' : ''}</button>`).join('');
    const card = $('lessCard');
    card.style.setProperty('--tc', isl.mixed ? '#e2412f' : hex(isl.color));
    $('lessNum').textContent = `${isl.name} · card ${less.card + 1} of ${cards.length}`;
    $('lessT').textContent = c.t; $('lessB').textContent = c.b;
    $('lessEx').innerHTML = ''; c.ex.forEach(line => { const d = document.createElement('div'); d.textContent = line; $('lessEx').appendChild(d); });
    $('lessTip').textContent = c.tip;
    $('lessDots').innerHTML = cards.map((_, k) => `<button type="button" class="${k === less.card ? 'on' : ''}" data-c="${k}" aria-label="Card ${k + 1}"></button>`).join('');
    $('lessPrev').disabled = less.card === 0;
    const last = less.card === cards.length - 1;
    $('lessNext').textContent = last ? 'Done' : 'Next';
    $('lessPlay').textContent = `Play ${isl.name}`;
    if (last) markRead(isl.id);
    const on = $('lessIsl').querySelector('.on'), row = $('lessIsl');   // on phones the island row scrolls: keep the chosen one in view
    if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip');
  }
  function lessStep(d) {
    const cards = LESSONS[ISL[less.isl].id] || [];
    if (d > 0 && less.card === cards.length - 1) { if (less.isl < ISL.length - 1) { less.isl++; less.card = 0; } else { closeLessons(); return; } }   // Done: on to the next island's cards
    else less.card = Math.max(0, Math.min(cards.length - 1, less.card + d));
    sfx('hint'); drawLessons();
  }
  $('lessIsl').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; less.isl = +b.dataset.k; less.card = 0; sfx('hint'); drawLessons(); document.querySelector('.lpanel').scrollTop = 0; const on = $('lessIsl').querySelector('.on'); if (on) on.focus({ preventScroll: true }); });
  $('lessDots').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; less.card = +b.dataset.c; drawLessons(); $('lessNext').focus(); });
  $('lessPrev').addEventListener('click', () => lessStep(-1));
  $('lessNext').addEventListener('click', () => lessStep(1));
  $('lessClose').addEventListener('click', closeLessons);
  $('lessPlay').addEventListener('click', () => {
    const i = less.isl; closeLessons();
    if (run && run.i === i && run.state === 'intro') return;   // opened from this island's intro: back to it
    if (run) endRun(true);
    startRun(i);
  });
  $('lessons').addEventListener('click', e => { if (e.target === $('lessons')) closeLessons(); });
  document.addEventListener('keydown', e => {
    if ($('lessons').classList.contains('hidden')) return;
    if (e.key === 'Escape') { e.stopPropagation(); closeLessons(); }
    else if (e.key === 'ArrowRight' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); lessStep(1); }
    else if (e.key === 'ArrowLeft' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); lessStep(-1); }
  });
  $('introLearn').addEventListener('click', () => openLessons(run ? run.i : 0));

  // ---------------- music (the on/off choice lasts for this visit only) ----------------
  let musicWanted = true;
  const M = window.IslandMusic;
  let musicNow = 'off';
  function musicLabel() {
    document.querySelectorAll('.musicBtn').forEach(b => {
      const t = !musicWanted ? 'Music: off' : musicNow === 'on' ? 'Music: on' : 'Music: on (tap anywhere to start it)';
      b.title = t; b.setAttribute('aria-label', t);
      b.classList.toggle('off', !musicWanted); b.classList.toggle('waiting', musicWanted && musicNow !== 'on');
      b.setAttribute('aria-pressed', String(musicWanted));
    });
  }
  function musicOnGesture() { if (M && musicWanted) M.start(); }
  document.querySelectorAll('.musicBtn').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    musicWanted = !musicWanted;
    if (M) { if (musicWanted) M.start(); else M.stop(); }
    musicLabel();
  }));
  if (!M || !M.supported) document.querySelectorAll('.musicBtn').forEach(b => b.classList.add('hidden'));
  else { M.want(true); M.onState(s => { musicNow = s; musicLabel(); }); }
  musicLabel();
  const sfx = k => { if (M && musicWanted) M.sfx(k); };

  // ---------------- HUD and journey list ----------------
  const starHTML = (n, max = 3) => '★'.repeat(n) + '<i>' + '★'.repeat(max - n) + '</i>';
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  function countTo(el, to, dur = 700, fmt = v => v) { // the number rolls up instead of jumping
    if (!el) return;
    const from = +el.dataset.v || 0; el.dataset.v = to;
    if (reduce || from === to || from > to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    if (el.parentElement) { el.parentElement.classList.remove('bump'); void el.parentElement.offsetWidth; el.parentElement.classList.add('bump'); }
  }
  function refreshAll() {
    if (!sid) return;
    const r = rec();
    // each part is filled on its own, so one missing piece can never leave the island list empty
    const safe = fn => { try { fn(); } catch (e) { console.error(e); } };
    safe(() => { $('who').textContent = r.name + ' · ' + sid; });
    safe(() => { if (has3D) refreshPortrait(); });
    safe(() => { $('starCount').textContent = totalStars(r) + ' / ' + ISL.length * 3; });
    safe(() => countTo($('coinCount'), r.coins || 0));
    $('jlist').innerHTML = ISL.map((isl, i) => {
      const s = (r.islands[isl.id] || {}).stars || 0;
      return `<button class="row" data-i="${i}" style="--tc:${isl.mixed ? '#e2412f' : hex(isl.color)}"><span class="dot">${isl.mixed ? 'Ex' : i + 1}</span><span class="t"><strong>${isl.name}</strong><small>${isl.topic}</small></span><span class="stars">${starHTML(s)}</span></button>`;
    }).join('');
    safe(buildTags);
  }
  $('jlist').addEventListener('click', e => { const b = e.target.closest('.row'); if (b) startRun(+b.dataset.i); });

  // ---------------- 3D world ----------------
  let renderer, camera, mapScene, runScene, clock, activeScene, raycaster, pointer;
  const islandMeshes = [];
  const anims = [];         // {t, dur, fn(k), done}
  const tagPos = [];        // 3D anchor of each island tag
  const water = [];
  const fx = [];            // looping effects: {obj, kind, phase}
  const OPT_HEX = [0xff6b4a, 0xffb238, 0x9b5de5];

  function tween(dur, fn, done) { anims.push({ t: 0, dur: reduce ? Math.min(dur, 0.15) : dur, fn, done }); }
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, flatShading: true }, o));
  const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

  // Fewer draw calls: melt every still, solid part of a group into one mesh per material kind,
  // with each part's colour kept as a vertex colour. Moving or glowing parts are left alone.
  const _rel = has3D ? new THREE.Matrix4() : null, _inv = has3D ? new THREE.Matrix4() : null, _col = has3D ? new THREE.Color() : null;
  function bake(root) {
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    const buckets = {}, drop = [];
    const skip = new Set(fx.map(f => f.obj));
    const walk = o => {
      if (o !== root && (o.userData.dyn || skip.has(o))) return;          // keep this one and everything under it
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.transparent && !o.material.map && o.geometry) {
        const m = o.material, key = `${m.flatShading ? 1 : 0}|${m.roughness.toFixed(2)}|${m.metalness.toFixed(2)}|${m.side}`;
        (buckets[key] = buckets[key] || { m, list: [] }).list.push(o);
        drop.push(o);
      }
      o.children.slice().forEach(walk);
    };
    walk(root);
    Object.values(buckets).forEach(({ m, list }) => {
      let total = 0;
      const geos = list.map(o => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        _rel.multiplyMatrices(_inv, o.matrixWorld);
        g.applyMatrix4(_rel);
        if (!g.attributes.normal) g.computeVertexNormals();
        total += g.attributes.position.count;
        return [g, o.material];
      });
      const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
      let off = 0;
      geos.forEach(([g, mm]) => {
        const n = g.attributes.position.count;
        pos.set(g.attributes.position.array, off * 3);
        nor.set(g.attributes.normal.array, off * 3);
        _col.copy(mm.color);
        if (mm.emissive && mm.emissiveIntensity) { _col.r += mm.emissive.r * mm.emissiveIntensity; _col.g += mm.emissive.g * mm.emissiveIntensity; _col.b += mm.emissive.b * mm.emissiveIntensity; }
        for (let i = 0; i < n; i++) { col[(off + i) * 3] = Math.min(1, _col.r); col[(off + i) * 3 + 1] = Math.min(1, _col.g); col[(off + i) * 3 + 2] = Math.min(1, _col.b); }
        off += n;
        g.dispose();
      });
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      bg.computeBoundingSphere();
      const merged = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: m.flatShading, roughness: m.roughness, metalness: m.metalness, side: m.side }));
      merged.castShadow = list.some(o => o.castShadow); merged.receiveShadow = true;
      merged.userData.baked = true;
      root.add(merged);
    });
    drop.forEach(o => { o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); });
    // empty groups left behind are removed too
    const prune = o => { o.children.slice().forEach(prune); if (o !== root && o.type === 'Group' && !o.children.length && !o.userData.dyn) o.parent.remove(o); };
    prune(root);
    return root;
  }
  // free the GPU memory a scene used (called before a new lagoon is built)
  function disposeScene(scene) {
    if (!scene) return;
    scene.traverse(o => {
      if (o.geometry && !o.geometry.__keep) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(m => { if (m.map && !m.map.__keep) m.map.dispose(); if (!m.__keep) m.dispose(); });
    });
    if (scene.background && scene.background.dispose) scene.background.dispose();
  }

  function dropObj(o) { if (o.parent) o.parent.remove(o); disposeScene(o); }

  function skyTexture() {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1478e0'); g.addColorStop(0.5, '#4cc3ff'); g.addColorStop(0.82, '#b9efff'); g.addColorStop(1, '#fff0c2');
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
    return new THREE.CanvasTexture(cv);
  }

  function setupScene(scene, fogNear, fogFar) {
    scene.background = skyTexture();
    scene.fog = new THREE.Fog(0xbdefff, fogNear, fogFar);
    scene.add(new THREE.HemisphereLight(0xe8fbff, 0x2b7f8a, 0.9));
    const sun = new THREE.DirectionalLight(0xfff0cf, 1.05);
    sun.position.set(22, 34, 14);
    sun.castShadow = quality.shadows;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 100 });
    scene.add(sun); scene.add(sun.target);
    scene.userData.sun = sun;
  }

  // water you can see the sand through: a clear turquoise sea over a sandy floor
  function makeSea(scene, size, cx = 0, cz = 0) {
    const g = new THREE.PlaneGeometry(size, size, 70, 70);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0x14c4d4, roughness: 0.62, metalness: 0, flatShading: true, transparent: true, opacity: 0.8 });   // soft sparkle on the waves, no harsh white glare
    const uni = { uTime: { value: 0 }, uAmp: { value: reduce ? 0 : 1 } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y += uAmp * (sin(position.x * 0.35 + uTime * 1.3) * 0.14 + cos(position.z * 0.3 + uTime * 1.1) * 0.14);');
    };
    const sea = new THREE.Mesh(g, m);
    sea.position.set(cx, 0, cz);
    sea.receiveShadow = true;
    sea.frustumCulled = false;
    scene.add(sea);
    water.push({ mesh: sea, uni });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat(0xf2d49a, { flatShading: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, -1.6, cz); floor.receiveShadow = true;
    scene.add(floor);
    return sea;
  }
  function foam(r, x, z, scene) {
    const f = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    f.rotation.x = Math.PI / 2; f.position.set(x, 0.08, z);
    scene.add(f);
    fx.push({ obj: f, kind: 'foam', phase: Math.random() * 6 });
    return f;
  }

  function palm(x, z, s = 1, y = 0) {
    const g = new THREE.Group();
    const segs = 5;
    for (let i = 0; i < segs; i++) { // curved trunk made of rings
      const seg = mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, 0.42 * s, 7), mat(i % 2 ? 0x9b6436 : 0x7e4f2a));
      seg.position.set(Math.pow(i / segs, 2) * 0.6 * s, (0.21 + i * 0.4) * s, 0);
      seg.rotation.z = -i * 0.08;
      g.add(seg);
    }
    const topX = 0.6 * s, topY = 2.1 * s;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const leaf = mesh(new THREE.BoxGeometry(1.5 * s, 0.05 * s, 0.38 * s), mat(i % 2 ? 0x2fbf4a : 0x1f9e3e));
      leaf.position.set(topX + Math.cos(a) * 0.65 * s, topY - 0.15 * s, Math.sin(a) * 0.65 * s);
      leaf.rotation.y = -a; leaf.rotation.z = -0.45;
      g.add(leaf);
    }
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.13 * s, 7, 6), mat(0x6b3f1d), topX + Math.cos(i * 2.1) * 0.18 * s, topY - 0.25 * s, Math.sin(i * 2.1) * 0.18 * s));
    g.position.set(x, y, z);
    g.rotation.y = Math.random() * Math.PI * 2;
    return g;
  }
  function flowerBush(x, z, y = 0) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.IcosahedronGeometry(0.55, 0), mat(0x27a344), 0, 0.4, 0));
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), mat([0xff4f8b, 0xffd23f, 0xff6b4a][i % 3], { emissive: 0x401020, emissiveIntensity: 0.2 }), Math.cos(i * 1.3) * 0.45, 0.55 + (i % 2) * 0.2, Math.sin(i * 1.3) * 0.45));
    g.position.set(x, y, z);
    return g;
  }
  function torch(x, z, y = 0) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.4, 6), mat(0x7e4f2a), 0, 0.7, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.3, 6), mat(0xc4844a), 0, 1.45, 0));
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 6), new THREE.MeshBasicMaterial({ color: 0xffa21f }));
    fl.position.y = 1.8; g.add(fl);
    fx.push({ obj: fl, kind: 'flame', phase: Math.random() * 6 });
    g.position.set(x, y, z);
    return g;
  }
  function hut(x, z, y = 0) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.6, 1.1, 1.4), mat(0xd9a05b), 0, 0.55, 0));
    g.add(mesh(new THREE.BoxGeometry(0.45, 0.7, 0.05), mat(0x5b3416), 0, 0.35, 0.72));
    const roof = mesh(new THREE.ConeGeometry(1.35, 1, 4), mat(0xe8c15e));
    roof.position.y = 1.55; roof.rotation.y = Math.PI / 4; g.add(roof);
    g.position.set(x, y, z);
    return g;
  }
  function surfboard(x, z, col, y = 0) {
    const b = mesh(new THREE.SphereGeometry(0.5, 10, 8), mat(col, { flatShading: false, roughness: 0.4 }));
    b.scale.set(0.42, 2.1, 0.1); b.position.set(x, y + 0.9, z); b.rotation.z = 0.15;
    return b;
  }
  function shellMesh() { // a golden fan-shaped seashell
    const g = new THREE.Group();
    const m = mat(0xffcf3a, { emissive: 0x7a4b00, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.3 });
    for (let i = 0; i < 5; i++) { const r = mesh(new THREE.ConeGeometry(0.14, 0.75, 5), m); r.position.set(0, 0.3, 0); r.rotation.z = (i - 2) * 0.32; r.position.x = Math.sin((i - 2) * 0.32) * 0.3; r.position.y = Math.cos((i - 2) * 0.32) * 0.3; g.add(r); }
    g.add(mesh(new THREE.SphereGeometry(0.12, 6, 5), m));
    return g;
  }

  // a chunky cliff island with a beach, grass on top and things to look at
  function buildIsland(isl, i) {
    const g = new THREE.Group();
    const summit = isl.mixed;
    let top;
    if (summit) {
      g.add(mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.6, 12), mat(0xffe2a8), 0, 0, 0));
      g.add(mesh(new THREE.CylinderGeometry(5.2, 5.8, 1.6, 12), mat(0x3fbf55), 0, 0.8, 0));
      const cone = mesh(new THREE.CylinderGeometry(1.3, 4.8, 7, 10), mat(0x7a5c52));
      cone.position.y = 5; g.add(cone);
      const lava = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
      lava.position.y = 8.45; g.add(lava);
      fx.push({ obj: lava, kind: 'lava', phase: 0 });
      for (let k = 0; k < 3; k++) { // lava streams down the side
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 0.12), new THREE.MeshBasicMaterial({ color: 0xff7a1f }));
        const a = k * 2.1 + 0.4;
        s.position.set(Math.cos(a) * 2.6, 6.1, Math.sin(a) * 2.6);
        s.lookAt(0, 6.1, 0); s.rotateX(-0.48);
        g.add(s);
      }
      for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.6, 7, 6), new THREE.MeshStandardMaterial({ color: 0xdcdcdc, transparent: true, opacity: 0.7, flatShading: true })); g.add(p); fx.push({ obj: p, kind: 'smoke', phase: k / 5, base: 8.6 }); }
      g.add(palm(-4.3, 2.4, 1.1, 1.6)); g.add(palm(4.1, 2.8, 1, 1.6)); g.add(torch(1.8, 4.6, 1.6)); g.add(torch(-1.8, 4.6, 1.6));
      top = 9.6;
    } else {
      const h = 2.2 + (i % 3) * 0.5;
      g.add(mesh(new THREE.CylinderGeometry(4.6, 5.1, 0.6, 11), mat(0xffe2a8), 0, 0, 0));
      g.add(mesh(new THREE.CylinderGeometry(2.9, 3.4, h, 9), mat(0xd98a4a), 0, h / 2, 0));
      g.add(mesh(new THREE.CylinderGeometry(2.6, 2.9, h * 0.4, 9), mat(0xb8693a), 0, h * 0.2, 0));
      g.add(mesh(new THREE.CylinderGeometry(3.1, 3.0, 0.4, 9), mat(0x45c955), 0, h + 0.15, 0));
      g.add(palm(-1.4, -0.6, 1, h + 0.3)); g.add(palm(1.2, 1, 0.9, h + 0.3));
      g.add(flowerBush(0.9, -1.4, h + 0.3)); g.add(flowerBush(-1.6, 1.4, h + 0.3));
      if (i % 2) g.add(hut(3.6, 1.6, 0.3)); else g.add(surfboard(3.8, 1.2, isl.color, 0.3));
      g.add(torch(-3.6, 2.2, 0.3));
      top = h + 0.3;
    }
    const poleH = 2.2;
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, poleH, 6), mat(0x3b3b3b), 0, top + poleH / 2, 0));
    const flag = mesh(new THREE.BoxGeometry(1.2, 0.75, 0.05), mat(summit ? 0xffcf3a : isl.color, { emissive: summit ? 0x7a5400 : isl.color, emissiveIntensity: 0.3 }));
    flag.position.set(0.62, top + poleH - 0.42, 0); g.add(flag);
    flag.userData.dyn = true;
    g.userData.flag = flag;
    bake(g);
    if (summit) g.position.set(0, 0, 0);
    else { const a = (i / 7) * Math.PI * 2 + 0.3; g.position.set(Math.cos(a) * 17, 0, Math.sin(a) * 17); }
    g.traverse(o => { o.userData.index = i; });
    tagPos[i] = new THREE.Vector3(g.position.x, top + poleH + 0.5, g.position.z);
    return g;
  }

  // ---------- the Learning Hut: a hut on stilts over the water, where the lesson cards are ----------
  let learnHut = null; const hutTag = has3D ? new THREE.Vector3() : null;
  function buildLearningHut() {
    const g = new THREE.Group();
    const wood = mat(0x9a5f2e), plank = mat(0xc4844a), straw = mat(0xe8b54a), wall = mat(0xfff1d0);
    for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [0, 1.9]]) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.4, 6), wood, x, 0, z));   // stilts
    g.add(mesh(new THREE.BoxGeometry(3.6, 0.22, 3.6), plank, 0, 1.15, 0));                       // deck
    for (let k = -1; k <= 1; k++) g.add(mesh(new THREE.BoxGeometry(3.6, 0.04, 0.06), wood, 0, 1.27, k * 1.1));
    for (const sx of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(0.08, 0.5, 3.6), wood, sx * 1.76, 1.5, 0)); g.add(mesh(new THREE.BoxGeometry(0.12, 0.08, 3.6), wood, sx * 1.76, 1.75, 0)); }   // railings
    g.add(mesh(new THREE.BoxGeometry(2.3, 1.5, 2.0), wall, 0, 2.0, -0.4));                       // the hut
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.95, 0.05), mat(0x5b3416), 0, 1.74, 0.62));          // door
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.42, 0.05), mat(0x7fd8f0, { emissive: 0x7fd8f0, emissiveIntensity: 0.35 }), -0.75, 2.15, 0.62));   // window
    const roof = mesh(new THREE.ConeGeometry(2.25, 1.5, 4), straw); roof.position.set(0, 3.45, -0.4); roof.rotation.y = Math.PI / 4; g.add(roof);
    g.add(mesh(new THREE.ConeGeometry(0.28, 0.4, 4), mat(0xd99a2b), 0, 4.35, -0.4));
    // a chalkboard with sums on it, a stack of books and a lantern on the deck
    const board = mesh(new THREE.BoxGeometry(1.0, 0.7, 0.06), mat(0x2f5d50), 0.95, 1.95, 0.75); g.add(board);
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), wood, 0.6, 1.7, 0.78)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), wood, 1.3, 1.7, 0.78));
    for (const [y, c, w] of [[1.31, 0xff6b4a, 0.5], [1.41, 0x37c3e0, 0.44], [1.51, 0xffc23d, 0.48]]) g.add(mesh(new THREE.BoxGeometry(w, 0.1, 0.36), mat(c), -1.05, y, 1.05));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), wood, 1.55, 1.7, 1.55));
    g.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(0xffe08a, { emissive: 0xffc94a, emissiveIntensity: 0.9 }), 1.55, 2.2, 1.55));
    bake(g);
    // between Day 3 and Day 4, just outside the ring of islands
    const a = (3.5 / 7) * Math.PI * 2 + 0.3, r = 22;
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    g.rotation.y = Math.atan2(-g.position.x, -g.position.z) + Math.PI;   // the door faces the middle of the map
    g.traverse(o => { o.userData.hut = true; });
    hutTag.set(g.position.x, 5.6, g.position.z);
    return g;
  }

  // ---------- a friendly pirate ship that sails slowly round the outside of the islands ----------
  let pirate = null; const SHIP_R = 27;
  function buildPirateShip() {
    const g = new THREE.Group(), hullG = new THREE.Group();
    const wood = mat(0x8a4b22), dark = mat(0x5b2f14), gold = mat(0xffc23d, { metalness: 0.3, roughness: 0.4 }), cream = mat(0xfff3da), black = mat(0x262626);
    const sailM = mat(0xfff3da, { side: THREE.DoubleSide, flatShading: false, roughness: 0.9 });
    hullG.add(mesh(new THREE.BoxGeometry(1.7, 0.9, 3.6), wood, 0, 0.25, -0.2));
    const bow = mesh(new THREE.CylinderGeometry(0.01, 0.85, 1.5, 4, 1), wood, 0, 0.25, 2.3); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.75); hullG.add(bow);
    hullG.add(mesh(new THREE.BoxGeometry(1.76, 0.12, 3.65), gold, 0, 0.5, -0.2));                     // gold stripe
    hullG.add(mesh(new THREE.BoxGeometry(1.5, 0.08, 3.4), mat(0xc4844a), 0, 0.72, -0.2));             // deck
    hullG.add(mesh(new THREE.BoxGeometry(1.7, 0.7, 1.0), dark, 0, 1.0, -1.55));                       // the captain's cabin at the back
    hullG.add(mesh(new THREE.BoxGeometry(1.8, 0.1, 1.1), gold, 0, 1.38, -1.55));
    for (const sx of [-1, 1]) for (const z of [-0.6, 0.4, 1.3]) { const c = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8), black, sx * 0.87, 0.22, z); c.rotation.z = Math.PI / 2; hullG.add(c); }   // round port holes
    for (const [z, h] of [[0.7, 3.4], [-0.7, 2.8]]) {
      hullG.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 6), dark, 0, 0.72 + h / 2, z));          // masts
      const sail = mesh(new THREE.CylinderGeometry(1.6, 1.6, h * 0.5, 10, 1, true, -0.55, 1.1), sailM, 0, 0.72 + h * 0.55, z - 1.45);   // a curved sail, full of wind
      sail.userData.dyn = true; sail.receiveShadow = false; hullG.add(sail);                            // kept out of the bake: thin double-sided cloth shows shadow stripes
      hullG.add(mesh(new THREE.BoxGeometry(1.9, 0.06, 0.06), dark, 0, 0.72 + h * 0.8, z + 0.12));      // yard arm
    }
    const sprit = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 5), dark, 0, 0.9, 3.2); sprit.rotation.x = 1.1; hullG.add(sprit);   // bowsprit
    bake(hullG); g.add(hullG);
    const flag = mesh(new THREE.BoxGeometry(0.62, 0.4, 0.03), black, 0.32, 4.0, 0.7); flag.userData.dyn = true;
    flag.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), cream, 0, 0.03, 0.02));                        // a little skull
    flag.add(mesh(new THREE.BoxGeometry(0.28, 0.04, 0.01), cream, 0, -0.1, 0.02));
    g.add(flag); g.userData.flag = flag; g.userData.hull = hullG; g.userData.a = 2.6; g.userData.wake = 0;
    g.scale.setScalar(1.3);
    placeShip(g, 0);
    return g;
  }
  function placeShip(g, t) {
    const a = g.userData.a;
    g.position.set(Math.cos(a) * SHIP_R, 0, Math.sin(a) * SHIP_R);
    g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));      // nose along the direction of travel (round the islands)
    g.userData.hull.position.y = Math.sin(t * 1.4) * 0.08 - 0.05;
    g.userData.hull.rotation.z = Math.sin(t * 1.1) * 0.05; g.userData.hull.rotation.x = Math.sin(t * 0.9) * 0.025;
    g.userData.flag.rotation.y = Math.sin(t * 4) * 0.3;
  }
  function sailShip(dt, t) {
    if (!pirate || reduce) return;
    pirate.userData.a += dt * (Math.PI * 2 / 150);            // one lap every two and a half minutes
    placeShip(pirate, t);
    if ((pirate.userData.wake -= dt) <= 0) {                   // a ripple at the stern now and then
      pirate.userData.wake = 1.4;
      const a = pirate.userData.a - 0.08;
      ripple(mapScene, new THREE.Vector3(Math.cos(a) * SHIP_R, 0, Math.sin(a) * SHIP_R), 0.8);
    }
  }

  function cloud(x, y, z, s = 1) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) c.add(mesh(new THREE.IcosahedronGeometry((1.2 + Math.random() * 0.8) * s, 1), mat(0xffffff, { roughness: 1 }), k * 1.5 * s, Math.random() * 0.6 * s, (Math.random() - 0.5) * s));
    c.traverse(o => { o.castShadow = false; });
    bake(c);
    c.position.set(x, y, z);
    return c;
  }

  function buildMap() {
    mapScene = new THREE.Scene();
    setupScene(mapScene, 50, 120);
    makeSea(mapScene, 240);
    ISL.forEach((isl, i) => { const g = buildIsland(isl, i); islandMeshes.push(g); mapScene.add(g); foam(isl.mixed ? 6.6 : 5, g.position.x, g.position.z, mapScene); });
    learnHut = buildLearningHut(); mapScene.add(learnHut);
    pirate = buildPirateShip(); mapScene.add(pirate);
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { const v = new THREE.Vector3(dx, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), learnHut.rotation.y).add(learnHut.position); foam(0.55, v.x, v.z, mapScene); }
    const rocks = new THREE.Group();
    for (let i = 0; i < 12; i++) { // rocks with surf around them
      const a = Math.random() * Math.PI * 2, r = 25 + Math.random() * 14;
      const rock = mesh(new THREE.DodecahedronGeometry(0.8 + Math.random() * 0.8, 0), mat(0x8a7466));
      rock.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
      if (learnHut && rock.position.distanceTo(learnHut.position) < 6) continue;   // keep the water round the hut clear
      if (Math.abs(r - SHIP_R) < 3) continue;                                        // and the pirate ship's route
      rocks.add(rock); foam(1.3, rock.position.x, rock.position.z, mapScene);
    }
    mapScene.add(bake(rocks));
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2, r = 38 + Math.random() * 18;
      const c = cloud(Math.cos(a) * r, 17 + Math.random() * 6, Math.sin(a) * r, 1);
      c.userData.cloud = 0.02 + Math.random() * 0.03;
      mapScene.add(c);
    }
    addGulls(mapScene, 5);
  }

  // ---------- the explorer: the student's own character from the wardrobe ----------
  function buildExplorer() {
    const r = rec();
    return AVATAR.build(THREE, AVATAR.clean(r && r.avatar, r && r.gender), bake);
  }

  // ---------- text on a sprite ----------
  function labelSprite(text, col, letter) {
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    const fs = 54;
    ctx.font = `${fs}px "Lilita One", Nunito, sans-serif`;
    const w = Math.min(1100, Math.max(260, ctx.measureText(text).width + 150));
    cv.width = w; cv.height = 110;
    ctx.font = `${fs}px "Lilita One", Nunito, sans-serif`;
    ctx.fillStyle = 'rgba(255,243,214,0.98)';
    roundRect(ctx, 4, 4, w - 8, 102, 50); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(55, 55, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillText(letter, 55, 58);
    ctx.fillStyle = '#053f52'; ctx.textAlign = 'left';
    let t = text;
    while (ctx.measureText(t).width > w - 140 && t.length > 4) t = t.slice(0, -2) + '…';
    ctx.fillText(t, 112, 58);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    const h = 0.62;
    sp.scale.set(h * w / 110, h, 1);
    sp.renderOrder = 10;
    return sp;
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- run scene: a lagoon between tall cliffs ----------
  const ROW = 4.6;
  let explorer, stonesNow = [], runGoal = null, camTarget = has3D ? new THREE.Vector3() : null, camPos = has3D ? new THREE.Vector3() : null;
  function stoneX(k, n) { return n === 2 ? (k === 0 ? -1.7 : 1.7) : (k - 1) * 3.2; }

  function cliffWall(scene, side, z0, z1, decor) {
    for (let z = z0; z > z1; z -= 3.2) {
      const h = 3.5 + Math.random() * 3.5, w = 3 + Math.random() * 2;
      const x = side * (8.5 + Math.random() * 1.5);
      decor.add(mesh(new THREE.BoxGeometry(w, h, 3.4), mat(Math.random() < 0.5 ? 0xd98a4a : 0xc97a3e), x, h / 2 - 0.4, z));
      decor.add(mesh(new THREE.BoxGeometry(w + 0.3, 0.45, 3.6), mat(0x45c955), x, h - 0.2, z));
      if (Math.random() < 0.45) decor.add(palm(x, z, 1.1, h));
      else if (Math.random() < 0.4) decor.add(flowerBush(x, z, h));
      foam(0.9, x - side * w / 2, z, scene).scale.set(1, 2.2, 1);
    }
  }
  function waterfall(scene, side, z) {
    const x = side * 7.1;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 6.2), new THREE.MeshBasicMaterial({ color: 0x9ff1ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    fall.position.set(x, 2.7, z); fall.rotation.y = side * Math.PI / 2;
    scene.add(fall);
    fx.push({ obj: fall, kind: 'fall', phase: Math.random() * 6 });
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); s.position.set(x - side * 0.5, 0.1, z + (k - 1.5) * 0.5); scene.add(s); fx.push({ obj: s, kind: 'splash', phase: k }); }
  }

  function buildRunScene(isl) {
    for (let i = fx.length - 1; i >= 0; i--) if (fx[i].scene === 'run') fx.splice(i, 1);
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].scene === runScene) parts.splice(i, 1);
    disposeScene(runScene);
    runScene = new THREE.Scene();
    setupScene(runScene, 22, 70);
    const n = run.n;
    const len = (n + 3) * ROW + 20;
    const fxStart = fx.length;
    const decor = new THREE.Group();
    const volcano = isVolcano(isl);
    if (volcano) buildVolcanoRide(len, decor);   // Exam Volcano: a lava river instead of the lagoon
    else {
      makeSea(runScene, Math.max(160, len * 1.4), 0, -len / 2);
      cliffWall(runScene, -1, 4, -len + 6, decor);
      cliffWall(runScene, 1, 4, -len + 6, decor);
      waterfall(runScene, -1, -ROW * 3);
      waterfall(runScene, 1, -ROW * 7.5);
      // wooden pier to start from
      decor.add(mesh(new THREE.BoxGeometry(4.4, 0.35, 3.4), mat(0xb5733b), 0, 0.3, 0.6));
      for (let k = -2; k <= 2; k++) decor.add(mesh(new THREE.BoxGeometry(4.4, 0.06, 0.08), mat(0x7a4720), 0, 0.5, 0.6 + k * 0.65));
      for (const x of [-2, 2]) for (const z of [-0.9, 2.1]) decor.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 6), mat(0x7a4720), x, 0.2, z));
      decor.add(torch(-1.9, -0.8, 0.45)); decor.add(torch(1.9, -0.8, 0.45));
    }
    runScene.add(bake(decor));
    // the goal beach
    const goal = new THREE.Group();
    if (volcano) volcanoGoal(goal, isl);
    else {
      goal.add(mesh(new THREE.CylinderGeometry(5.5, 6.2, 0.8, 12), mat(0xffe2a8), 0, 0, 0));
      goal.add(hut(-2.6, -1.8, 0.4)); goal.add(palm(2.8, -1.6, 1.2, 0.4)); goal.add(palm(-4, 1.2, 1, 0.4));
      goal.add(torch(-1.4, 1.6, 0.4)); goal.add(torch(1.4, 1.6, 0.4)); goal.add(flowerBush(3.2, 1.4, 0.4));
      goal.add(surfboard(0.8, -2.6, isl.mixed ? 0xffcf3a : isl.color, 0.4));
      goal.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), mat(0x3b3b3b), 0, 1.9, -2.4));
      goal.add(mesh(new THREE.BoxGeometry(1.3, 0.8, 0.05), mat(isl.mixed ? 0xffcf3a : isl.color), 0.68, 3, -2.4));
    }
    const trophy = shellMesh(); trophy.scale.setScalar(1.8); trophy.position.set(0, 1.4, 0.2); goal.add(trophy);
    trophy.userData.dyn = true;
    fx.push({ obj: trophy, kind: 'spin', phase: 0 });
    bake(goal);
    goal.position.set(0, 0, -(n + 1) * ROW - 3.5);
    runScene.add(goal);
    if (!volcano) foam(6.4, 0, goal.position.z, runScene);
    runGoal = goal;
    if (!volcano) addGulls(runScene, 3);
    for (let i = fxStart; i < fx.length; i++) fx[i].scene = 'run';
    explorer = buildExplorer();
    explorer.position.set(0, 0.48, 0.5);
    runScene.add(explorer);
    bird = buildBird();
    bird.position.set(1.6, 2.6, 0.5);
    runScene.add(bird);
    camPos.set(0, 6.2, 8); camTarget.set(0, 0.5, -5);
  }

  function makeStones(qi) {
    const q = run.qs[qi];
    // the answer labels on earlier stones go, so only this question's answers show
    runScene.children.forEach(c => { if (c.userData.qi !== undefined && c.userData.qi < qi) c.children.slice().forEach(ch => { if (ch.isSprite) dropObj(ch); }); });
    const z = -(qi + 1) * ROW;
    stonesNow = q.opts.map((o, k) => {
      const g = new THREE.Group();
      const lava = isVolcano(run.isl);
      const s = mesh(new THREE.CylinderGeometry(1.15, 1.4, 2.6, 8), mat(lava ? 0x3a2b29 : 0x6e5a54));
      s.position.y = -0.95; g.add(s);
      const top = mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.12, 8), mat(OPT_HEX[k], { emissive: OPT_HEX[k], emissiveIntensity: 0.2 }));
      top.position.y = 0.38; g.add(top);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 6, 20), new THREE.MeshBasicMaterial({ color: lava ? 0xffb238 : 0xffffff, transparent: true, opacity: 0.85 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = -0.3; g.add(ring);
      const sp = labelSprite(o.t, OPT_COL[k], LETTERS[k]);
      sp.position.set(0, 1.9, 0); g.add(sp);
      g.position.set(stoneX(k, q.opts.length), -2.6, z);
      g.traverse(c => { c.userData.k = k; });
      g.userData.qi = qi;
      runScene.add(g);
      tween(0.55, t => { g.position.y = -2.6 + 2.6 * easeOutBack(t); ring.position.y = 0.06 - g.position.y; });
      return g;
    });
  }
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  function jumpTo(target, dur, done) {
    const from = explorer.position.clone();
    const to = target.clone();
    const body = explorer.userData.body;
    tween(dur, t => {
      explorer.position.lerpVectors(from, to, t);
      explorer.position.y = from.y + (to.y - from.y) * t + Math.sin(Math.PI * t) * 2.4;
      explorer.rotation.y = Math.atan2(-(to.x - from.x), -(to.z - from.z)) * 0.6;
      body.rotation.x = reduce ? 0 : -Math.sin(Math.PI * t) * 0.6;           // lean into the jump
      body.scale.set(1 - 0.1 * Math.sin(Math.PI * t), 1 + 0.15 * Math.sin(Math.PI * t), 1 - 0.1 * Math.sin(Math.PI * t));
      explorer.userData.arms.forEach(([a, sx]) => { a.rotation.z = sx * (0.35 + 2.2 * Math.sin(Math.PI * t)); });
    }, () => {
      body.rotation.x = 0;
      explorer.userData.arms.forEach(([a, sx]) => { a.rotation.z = sx * 0.35; });
      tween(0.22, t => { const s = Math.sin(Math.PI * t) * 0.25; body.scale.set(1 + s, 1 - s, 1 + s); }, () => body.scale.set(1, 1, 1)); // squash on landing
      done && done();
    });
  }

  // Bill the hornbill: a black bird with a big yellow beak and a red casque
  let bird = null;
  function buildBird() {
    const g = new THREE.Group();
    const black = mat(0x1d2b36), white = mat(0xfff3d6);
    const body = mesh(new THREE.SphereGeometry(0.32, 12, 10), black); body.scale.set(1, 0.85, 1.35); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.22, 12, 10), black, 0, 0.22, -0.32));
    const tail = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.55), white, 0, 0.02, 0.6); tail.rotation.x = -0.25; g.add(tail);
    const beak = mesh(new THREE.ConeGeometry(0.11, 0.6, 8), mat(0xffb238)); beak.rotation.x = -Math.PI / 2 - 0.25; beak.position.set(0, 0.15, -0.72); g.add(beak);
    const casque = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.36), mat(0xe2412f)); casque.position.set(0, 0.32, -0.58); casque.rotation.x = 0.2; g.add(casque);
    for (const x of [-0.11, 0.11]) { g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xffffff, { flatShading: false }), x, 0.3, -0.45)); g.add(mesh(new THREE.SphereGeometry(0.03, 6, 5), mat(0x10253a), x * 1.05, 0.3, -0.5)); }
    const wings = [];
    for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 0.25, 0.08, 0); const wm = mesh(new THREE.BoxGeometry(0.75, 0.05, 0.42), black); wm.position.x = sx * 0.37; w.add(wm); const tip = mesh(new THREE.BoxGeometry(0.3, 0.051, 0.42), white); tip.position.x = sx * 0.6; w.add(tip); g.add(w); wings.push([w, sx]); }
    wings.forEach(([w]) => { w.userData.dyn = true; });
    bake(g);
    g.userData.wings = wings; g.userData.spin = 0;
    g.scale.setScalar(1.15);
    return g;
  }

  // ---------------- particles: one pooled point cloud per scene, drawn in a single call ----------------
  const parts = [];
  const SHAPES = { dot: 0, star: 1, ring: 2, square: 3 };
  let atlas = null;
  function particleAtlas() { // four little white shapes side by side
    if (atlas) return atlas;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#fff'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 30, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(96 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(160, 32, 24, 0, Math.PI * 2); c.stroke();
    c.fillRect(206, 20, 36, 24);
    atlas = new THREE.CanvasTexture(cv); atlas.__keep = true;
    return atlas;
  }
  const texCache = {};
  function ptex(shape) { // a single star picture, used by the dizzy stars
    if (texCache[shape]) return texCache[shape];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#ffffff'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 30, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    c.closePath(); c.fill();
    const t = new THREE.CanvasTexture(cv); t.__keep = true;
    return (texCache[shape] = t);
  }
  const MAXP = 700;
  const pxScale = { value: 600 };
  function pointCloud(scene) {
    if (scene.userData.points) return scene.userData.points;
    const g = new THREE.BufferGeometry();
    const A = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(MAXP * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    A('position', 3); A('color', 3); A('size', 1); A('alpha', 1); A('rot', 1); A('shape', 1);
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: particleAtlas() }, uPx: pxScale },
      vertexShader: `attribute float size; attribute float alpha; attribute float rot; attribute float shape; attribute vec3 color;
        uniform float uPx; varying vec3 vC; varying float vA; varying float vR; varying float vS;
        void main(){ vC = color; vA = alpha; vR = rot; vS = shape;
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = size * uPx / max(0.1, -mv.z); }`,
      fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA; varying float vR; varying float vS;
        void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR);
          p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
          if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
          vec4 t = texture2D(map, vec2((vS + p.x) * 0.25, 1.0 - p.y));
          float a = t.a * vA; if (a < 0.02) discard;
          gl_FragColor = vec4(vC * t.rgb, a); }`,
      transparent: true, depthWrite: false
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.renderOrder = 15;
    scene.add(pts);
    return (scene.userData.points = pts);
  }
  const PRESETS = {
    splash: { shape: 'dot', cols: [0xffffff, 0xbff6ff, 0x7fe3f0], n: 42, up: [4, 8], spread: 3.2, g: 15, life: [0.7, 1.1], size: [0.18, 0.4] },
    sparkle: { shape: 'star', cols: [0xffd23f, 0xffe98a, 0xffffff], n: 26, up: [2, 5], spread: 2.4, g: 3, life: [0.8, 1.3], size: [0.22, 0.42], spin: true },
    confetti: { shape: 'square', cols: [0xff6b4a, 0xffb238, 0x9b5de5, 0x2fbf4a, 0xff4f8b, 0x19c3c0], n: 90, up: [5, 9], spread: 5, g: 6, life: [1.6, 2.4], size: [0.2, 0.32], spin: true },
    bubbles: { shape: 'ring', cols: [0xffffff, 0xd8fbff], n: 12, up: [0.8, 1.6], spread: 0.8, g: -1.2, life: [0.9, 1.4], size: [0.12, 0.26] },
    dizzy: { shape: 'star', cols: [0xffd23f], n: 0 },
    ember: { shape: 'dot', cols: [0xffb238, 0xff6a1a, 0xffe066], n: 10, up: [0.6, 1.6], spread: 0.6, g: -0.6, life: [1.6, 2.6], size: [0.08, 0.16] },
    fire: { shape: 'dot', cols: [0xfff2a0, 0xffb238, 0xff6a1a, 0xe2412f], n: 30, up: [1.5, 4], spread: 2.2, g: -1, life: [0.4, 0.8], size: [0.25, 0.5] },
    ash: { shape: 'dot', cols: [0x3a3330, 0x5a524e, 0x777070], n: 14, up: [1, 2.4], spread: 0.8, g: -0.4, life: [0.9, 1.5], size: [0.2, 0.38] }
  };
  const _c = has3D ? new THREE.Color() : null;
  function emit(scene, kind, pos, mult = 1) {
    if (!scene) return;
    const P = PRESETS[kind], n = Math.round(P.n * (reduce ? 0.3 : 1) * mult * (quality.fx || 1));
    pointCloud(scene);
    for (let i = 0; i < n && parts.length < MAXP; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * P.spread;
      const life = P.life[0] + Math.random() * (P.life[1] - P.life[0]);
      _c.setHex(P.cols[i % P.cols.length]);
      parts.push({ scene, life, max: life,
        x: pos.x + (Math.random() - 0.5) * 0.6, y: pos.y + Math.random() * 0.3, z: pos.z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(a) * r, vy: P.up[0] + Math.random() * (P.up[1] - P.up[0]), vz: Math.sin(a) * r,
        g: P.g, size: P.size[0] + Math.random() * (P.size[1] - P.size[0]), r: _c.r, gg: _c.g, b: _c.b,
        rot: Math.random() * 6, spin: P.spin ? (Math.random() - 0.5) * 12 : 0, shape: SHAPES[P.shape] });
    }
  }
  const ringGeo = has3D ? new THREE.RingGeometry(0.5, 0.65, 28) : null;
  if (ringGeo) ringGeo.__keep = true;
  function ripple(scene, pos, big = 1) {
    const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.position.set(pos.x, 0.12, pos.z);
    scene.add(r);
    tween(1.1, t => { r.scale.setScalar(1 + t * 4 * big); r.material.opacity = 0.8 * (1 - t); }, () => { scene.remove(r); r.material.dispose(); });
  }
  function updateParticles(dt) {
    const drag = Math.pow(0.985, dt * 60);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0 || p.scene !== activeScene) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      p.vy -= p.g * dt; p.vx *= drag; p.vy *= drag; p.vz *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rot += p.spin * dt;
    }
    const pts = activeScene && activeScene.userData.points;
    if (!pts) return;
    const at = pts.geometry.attributes;
    let n = 0;
    for (const p of parts) {
      at.position.array[n * 3] = p.x; at.position.array[n * 3 + 1] = p.y; at.position.array[n * 3 + 2] = p.z;
      at.color.array[n * 3] = p.r; at.color.array[n * 3 + 1] = p.gg; at.color.array[n * 3 + 2] = p.b;
      at.size.array[n] = p.size; at.alpha.array[n] = Math.min(1, p.life / p.max * 1.6); at.rot.array[n] = p.rot; at.shape.array[n] = p.shape;
      n++;
    }
    pts.geometry.setDrawRange(0, n);
    if (n) for (const k in at) { at[k].updateRange.count = n * at[k].itemSize; at[k].needsUpdate = true; }
  }
  // big comic words that pop up in the 3D scene: CHOMP!, +10, 3 in a row!
  function popText(scene, text, pos, fill, stroke, size = 1, dur = 1.2) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const c = cv.getContext('2d');
    c.font = '96px "Lilita One", Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 18; c.strokeStyle = stroke; c.strokeText(text, 256, 84);
    c.fillStyle = fill; c.fillText(text, 256, 80);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
    sp.renderOrder = 20; sp.position.copy(pos);
    scene.add(sp);
    const w = 3.2 * size, h = w * 160 / 512;
    tween(dur, t => {
      const pop = t < 0.18 ? easeOutBack(t / 0.18) : 1;
      sp.scale.set(w * pop, h * pop, 1);
      sp.position.y = pos.y + t * 0.9;
      sp.material.opacity = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    }, () => { scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); });
  }
  let shake = 0;

  function shellPop(pos) { // a golden shell springs up and spins away
    const s = shellMesh();
    s.position.copy(pos);
    runScene.add(s);
    tween(0.9, t => { s.position.y = pos.y + t * 3.2; s.rotation.y = t * 9; s.scale.setScalar(1 + t * 0.6 - (t > 0.7 ? (t - 0.7) * 5 : 0)); }, () => dropObj(s));
  }

  // ---------------- the crocodile: a big swamp croc with yellow eyes (scary, never gory) ----------------
  function buildCroc() {
    const g = new THREE.Group();                     // faces +z, towards the camera; the body trails away behind
    const skin = mat(0x3d5a2a), ridge = mat(0x223316), belly = mat(0xa9a36a);
    const mouth = mat(0x6e1d27, { flatShading: false }), tooth = mat(0xf1e6c8, { flatShading: false, roughness: 0.4 });
    const eyeM = mat(0xffcc1f, { flatShading: false, emissive: 0xc98a00, emissiveIntensity: 0.55, roughness: 0.2 }), black = mat(0x0b0f0a, { flatShading: false });
    // body, legs and a long ridged tail
    const body = mesh(new THREE.SphereGeometry(0.95, 14, 10), skin); body.scale.set(1.05, 0.62, 1.9); body.position.set(0, -0.3, -1.7); g.add(body);
    const bel = mesh(new THREE.SphereGeometry(0.9, 14, 10), belly); bel.scale.set(0.95, 0.45, 1.75); bel.position.set(0, -0.48, -1.65); g.add(bel);
    for (const [x, z] of [[-0.85, -0.9], [0.85, -0.9], [-0.8, -2.4], [0.8, -2.4]]) {
      const leg = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.55, 7), skin, x, -0.6, z); leg.rotation.z = x > 0 ? -0.7 : 0.7; g.add(leg);
      for (let c = -1; c <= 1; c++) { const cl = mesh(new THREE.ConeGeometry(0.04, 0.16, 4), tooth, x * 1.25, -0.82, z + c * 0.09 + 0.1); cl.rotation.x = Math.PI / 2; g.add(cl); }
    }
    for (let i = 0; i < 7; i++) for (const sx of [-0.3, 0, 0.3]) {   // three rows of bony ridges down the back
      const h = sx === 0 ? 0.34 : 0.24;
      const sc = mesh(new THREE.ConeGeometry(0.12, h, 4), ridge); sc.position.set(sx, 0.28 - i * 0.03 + (sx === 0 ? 0.04 : 0), -0.75 - i * 0.42); g.add(sc);
    }
    const tail = [];
    let tz = -3.3;
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Group(); seg.position.set(0, -0.3, tz);
      const r = 0.48 - i * 0.08;
      const sm = mesh(new THREE.SphereGeometry(r, 10, 8), skin); sm.scale.set(1, 0.6, 1.7); seg.add(sm);
      const fin = mesh(new THREE.ConeGeometry(0.1, 0.3 - i * 0.03, 4), ridge, 0, r * 0.55, 0); seg.add(fin);
      g.add(seg); tail.push(seg); tz -= 0.62 - i * 0.06;
    }
    // head: a long upper jaw and a lower jaw, both hinged at the back of the head
    const upper = new THREE.Group(); upper.position.set(0, 0.02, -0.6); g.add(upper);
    const skull = mesh(new THREE.SphereGeometry(0.62, 14, 10), skin); skull.scale.set(1.05, 0.5, 1.0); skull.position.set(0, 0.12, 0.25); upper.add(skull);
    const snout = mesh(new THREE.BoxGeometry(0.82, 0.3, 2.1), skin); snout.position.set(0, 0.08, 1.35); snout.scale.set(1, 1, 1); upper.add(snout);
    const tip = mesh(new THREE.SphereGeometry(0.43, 12, 8), skin); tip.scale.set(1, 0.42, 0.7); tip.position.set(0, 0.1, 2.35); upper.add(tip);
    const roof = mesh(new THREE.BoxGeometry(0.7, 0.05, 2.0), mouth); roof.position.set(0, -0.08, 1.35); upper.add(roof);
    for (const sx of [-1, 1]) {
      upper.add(mesh(new THREE.SphereGeometry(0.25, 12, 10), skin, sx * 0.34, 0.42, 0.25));        // eye socket
      const eye = mesh(new THREE.SphereGeometry(0.17, 14, 12), eyeM, sx * 0.36, 0.5, 0.38); upper.add(eye);
      const slit = mesh(new THREE.BoxGeometry(0.035, 0.2, 0.05), black, sx * 0.36, 0.5, 0.54); upper.add(slit);   // narrow slit pupil
      const brow = mesh(new THREE.BoxGeometry(0.36, 0.08, 0.22), ridge, sx * 0.33, 0.68, 0.36); brow.rotation.z = sx * 0.45; brow.rotation.x = -0.2; upper.add(brow);   // angry brow
      upper.add(mesh(new THREE.SphereGeometry(0.06, 6, 5), black, sx * 0.14, 0.3, 2.55));              // nostril
      for (let i = 0; i < 9; i++) { const t2 = mesh(new THREE.ConeGeometry(0.05, 0.24 + (i % 3 === 0 ? 0.08 : 0), 4), tooth, sx * (0.38 - i * 0.012), -0.18, 0.55 + i * 0.22); t2.rotation.x = Math.PI; upper.add(t2); }
    }
    const lower = new THREE.Group(); lower.position.set(0, -0.06, -0.6); g.add(lower);
    const jaw = mesh(new THREE.BoxGeometry(0.76, 0.22, 2.0), skin); jaw.position.set(0, -0.1, 1.3); lower.add(jaw);
    const chin = mesh(new THREE.SphereGeometry(0.38, 10, 8), skin); chin.scale.set(1, 0.35, 0.6); chin.position.set(0, -0.1, 2.25); lower.add(chin);
    const inside = mesh(new THREE.BoxGeometry(0.62, 0.04, 1.85), mouth); inside.position.set(0, 0.02, 1.3); lower.add(inside);
    for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) lower.add(mesh(new THREE.ConeGeometry(0.045, 0.2 + (i % 2) * 0.06, 4), tooth, sx * (0.35 - i * 0.012), 0.12, 0.6 + i * 0.22));
    bake(upper); bake(lower);
    upper.userData.dyn = lower.userData.dyn = true; tail.forEach(t => { t.userData.dyn = true; });
    bake(g);
    g.userData = { upper, lower, tail };
    g.scale.setScalar(0.9);
    return g;
  }

  // a little dizzy-star halo over the hero after a croc encounter
  function dizzy(target, dur = 1.4) {
    const ring = new THREE.Group(); ring.position.set(0, 2.05, 0); target.add(ring);
    for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ptex('star'), color: 0xffd23f, transparent: true })); s.scale.setScalar(0.28); const a = i * Math.PI / 2; s.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); ring.add(s); }
    tween(dur, t => { ring.rotation.y = t * 12; ring.children.forEach(s => { s.material.opacity = t > 0.75 ? (1 - t) * 4 : 1; }); }, () => target.remove(ring));
  }

  // ---------------- background life: seagulls and jumping fish ----------------
  function gull() {
    const g = new THREE.Group();
    const m = mat(0xffffff);
    for (const sx of [-1, 1]) { const w = new THREE.Group(); const wm = mesh(new THREE.BoxGeometry(0.9, 0.04, 0.22), m); wm.position.x = sx * 0.45; w.add(wm); w.rotation.z = sx * 0.3; g.add(w); }
    g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), m));
    g.userData = { wings: g.children.slice(0, 2), phase: Math.random() * 6, r: 6 + Math.random() * 8, h: 8 + Math.random() * 5, speed: 0.15 + Math.random() * 0.15 };
    return g;
  }
  function addGulls(scene, n, cz = 0) { for (let i = 0; i < n; i++) { const g = gull(); g.userData.cz = cz; scene.add(g); fx.push({ obj: g, kind: 'gull', phase: g.userData.phase }); } }
  // a fish leaps out of the water and dives back in, travelling 2 units along `heading` (0 = towards +z)
  function jumpFish(scene, x, z, heading = Math.random() * Math.PI * 2) {
    const f = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(0xff8a3d, { flatShading: false })); b.scale.set(0.6, 0.8, 1.6); f.add(b);
    const t = mesh(new THREE.ConeGeometry(0.25, 0.4, 4), mat(0xffb238)); t.rotation.x = -Math.PI / 2; t.position.z = -0.6; f.add(t);
    f.position.set(x, -0.5, z); scene.add(f);
    ripple(scene, f.position, 0.4); sfxSoft();
    const hx = Math.sin(heading), hz = Math.cos(heading), len = 2, hgt = 2.4;
    tween(1.1, k => {
      f.position.set(x + hx * len * k, -0.5 + Math.sin(Math.PI * k) * hgt, z + hz * len * k);
      f.rotation.set(-Math.atan2(Math.cos(Math.PI * k) * Math.PI * hgt, len), heading, 0, 'YXZ');   // nose follows the arc
    }, () => { emit(scene, 'splash', f.position, 0.3); ripple(scene, f.position, 0.4); scene.remove(f); });
  }
  function sfxSoft() { /* fish splashes stay silent so the music is not busy */ }

  // ---------- sea life on the map: dolphins leap, a whale waves its tail, little fish jump ----------
  let seaKit = null, seaClock = 4;
  function makeSeaKit() {
    const sm = (c, o) => mat(c, Object.assign({ flatShading: false, roughness: 0.45 }, o));
    const blue = sm(0x5b8fc0), belly = sm(0xe3eef5), dark = mat(0x10253a, { flatShading: false });
    // a dolphin, nose towards +z
    const d = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), blue); body.scale.set(0.62, 0.62, 1.55); d.add(body);
    const bel = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 10), belly); bel.scale.set(0.55, 0.45, 1.35); bel.position.set(0, -0.1, 0.06); d.add(bel);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 12), blue); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.05, 0.92); d.add(nose);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), blue); fin.scale.z = 0.3; fin.rotation.x = -0.6; fin.position.set(0, 0.36, -0.05); d.add(fin);
    for (const sx of [-1, 1]) {
      const pf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6), blue); pf.scale.set(1.1, 0.15, 0.55); pf.position.set(sx * 0.33, -0.16, 0.25); pf.rotation.z = sx * 0.5; d.add(pf);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6), blue); fl.scale.set(1.3, 0.14, 0.55); fl.position.set(sx * 0.2, 0, -0.85); fl.rotation.y = sx * 0.5; d.add(fl);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark); eye.position.set(sx * 0.24, 0.06, 0.55); d.add(eye);
    }
    d.scale.setScalar(1.5);
    d.traverse(o => { if (o.isMesh) o.castShadow = true; });
    // a whale's tail, rising out of the water
    const w = new THREE.Group(), wm = sm(0x3c5f86), wl = sm(0xc9d8e4);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 2.2, 14), wm); stem.position.y = 1.1; w.add(stem);
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 8), sx < 0 ? wm : wm); f.scale.set(1.3, 0.38, 0.16); f.position.set(sx * 0.85, 2.35, 0); f.rotation.z = sx * 0.35; w.add(f);
      const u = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 6), wl); u.scale.set(1.2, 0.3, 0.12); u.position.set(sx * 0.82, 2.3, 0.06); u.rotation.z = sx * 0.35; w.add(u); }
    w.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { dolphin: d, tail: w };
  }
  const openSea = (x, z, gap = 8) => islandMeshes.every(g => Math.hypot(g.position.x - x, g.position.z - z) > gap) && (!learnHut || Math.hypot(learnHut.position.x - x, learnHut.position.z - z) > 5.5);
  function seaSpot(minR, maxR, heading, travel) {   // a point of open sea; with heading and travel, the whole path stays clear of the islands
    for (let t = 0; t < 30; t++) {
      const a = Math.random() * Math.PI * 2, r = minR + Math.random() * (maxR - minR), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!openSea(x, z)) continue;
      if (travel && ![0.25, 0.5, 0.75, 1].every(k => openSea(x + Math.sin(heading) * travel * k, z + Math.cos(heading) * travel * k))) continue;
      return [x, z];
    }
    return null;
  }
  function leapDolphin(x, z, heading, delay) {
    const d = seaKit.dolphin.clone(); d.visible = false; mapScene.add(d);
    const len = 7 + Math.random() * 2, hgt = 2.8 + Math.random() * 0.8, hx = Math.sin(heading), hz = Math.cos(heading);
    setTimeout(() => {
      if (!mapScene || activeScene !== mapScene) { mapScene && mapScene.remove(d); return; }
      d.visible = true; ripple(mapScene, new THREE.Vector3(x, 0, z), 0.6); emit(mapScene, 'splash', new THREE.Vector3(x, 0.2, z), 0.35);
      tween(1.5, k => {
        const y = -0.6 + Math.sin(Math.PI * k) * hgt;
        d.position.set(x + hx * len * k, y, z + hz * len * k);
        d.rotation.set(-Math.atan2(Math.cos(Math.PI * k) * Math.PI * hgt, len), heading, 0, 'YXZ');   // nose follows the arc
      }, () => { const p = d.position; emit(mapScene, 'splash', new THREE.Vector3(p.x, 0.2, p.z), 0.45); ripple(mapScene, new THREE.Vector3(p.x, 0, p.z), 0.7); mapScene.remove(d); });
    }, delay);
  }
  function waveTail(x, z) {
    const w = seaKit.tail.clone(); w.position.set(x, -2.6, z); w.rotation.y = Math.random() * Math.PI; mapScene.add(w);
    ripple(mapScene, new THREE.Vector3(x, 0, z), 1.2);
    tween(3.2, k => {
      const up = k < 0.3 ? k / 0.3 : k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;   // rise, wave, slap back down
      w.position.y = -2.6 + up * 2.4; w.rotation.x = (k < 0.7 ? Math.sin(k * 9) * 0.12 : -(k - 0.7) * 2.2);
    }, () => { emit(mapScene, 'splash', new THREE.Vector3(x, 0.3, z), 0.9); ripple(mapScene, new THREE.Vector3(x, 0, z), 1.4); mapScene.remove(w); });
  }
  function makeKraken() {
    const skin = mat(0xb06ad9, { flatShading: false, roughness: 0.5 }), under = mat(0xf2b8e6, { flatShading: false, roughness: 0.5 });
    const white = mat(0xffffff, { flatShading: false, roughness: 0.3 }), ink = mat(0x1d1530, { flatShading: false });
    const k = new THREE.Group(), arms = [];
    const head = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), skin); dome.scale.set(1, 1.2, 1); head.add(dome);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), white); eye.position.set(sx * 0.38, 0.2, 0.82); head.add(eye);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), ink); pup.position.set(sx * 0.38, 0.18, 1.06); head.add(pup);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), white); shine.position.set(sx * 0.38 + 0.05, 0.25, 1.2); head.add(shine);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), under); blush.scale.set(1, 0.6, 0.4); blush.position.set(sx * 0.62, -0.12, 0.76); head.add(blush);
      for (const s of [0, 1]) { const spot = new THREE.Mesh(new THREE.SphereGeometry(0.12 + s * 0.05, 8, 6), under); spot.scale.z = 0.3; spot.position.set(sx * (0.35 + s * 0.25), 0.75 - s * 0.3, -0.75 + s * 0.15); spot.lookAt(spot.position.clone().multiplyScalar(3)); head.add(spot); }
    }
    k.add(head);
    for (let i = 0; i < 5; i++) {                              // five arms in a ring round the head
      const root = new THREE.Group(), segs = []; let parent = root;
      for (let j = 0; j < 6; j++) {
        const len = 0.55, r0 = 0.3 * (1 - j / 6) + 0.05, r1 = 0.3 * (1 - (j + 1) / 6) + 0.05;
        const seg = new THREE.Group(); seg.position.y = j ? len : 0;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 8), skin); c.position.y = len / 2; seg.add(c);
        if (j < 5) { const sk = new THREE.Mesh(new THREE.SphereGeometry(r1 * 0.45, 6, 4), under); sk.scale.z = 0.4; sk.position.set(0, len / 2, r1 * 0.95); seg.add(sk); }   // suckers on the inside
        parent.add(seg); parent = seg; segs.push(seg);
      }
      const a = i / 5 * Math.PI * 2 + 0.3;
      root.position.set(Math.sin(a) * 2.1, 0, Math.cos(a) * 2.1);
      root.rotation.y = a + Math.PI;                         // suckers face the head
      k.add(root); arms.push({ root, segs, phase: i * 1.3 });
    }
    k.traverse(o => { o.castShadow = false; });
    k.userData = { head, arms };
    return k;
  }
  let krakenObj = null;
  function popKraken(x, z) {
    if (krakenObj && krakenObj.parent) return;                 // one at a time
    if (!krakenObj) krakenObj = makeKraken();
    const k = krakenObj, { head, arms } = k.userData;
    k.position.set(x, 0, z);
    k.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);   // it looks towards you
    mapScene.add(k);
    ripple(mapScene, new THREE.Vector3(x, 0, z), 2);
    emit(mapScene, 'splash', new THREE.Vector3(x, 0.3, z), 1.2);
    tween(7, t => {
      const up = t < 0.18 ? t / 0.18 : t < 0.8 ? 1 : 1 - (t - 0.8) / 0.2, e = up * up * (3 - 2 * up);
      head.position.y = -2.6 + e * 2.2;
      head.rotation.z = Math.sin(t * 14) * 0.08 * e;
      arms.forEach((a, i) => {
        a.root.position.y = -3.6 + e * 3.1;
        const wave = t * 22 + a.phase;
        a.segs.forEach((s, j) => { s.rotation.x = -0.12 - j * 0.04 + Math.sin(wave - j * 0.7) * (0.18 + j * 0.05) * e; });   // a slow curl, tips moving most
        if (i === 0) a.segs.forEach((s, j) => { s.rotation.x += Math.sin(t * 40 - j) * 0.25 * e * (t > 0.3 && t < 0.65 ? 1 : 0); });   // one arm waves hello
      });
    }, () => { emit(mapScene, 'splash', new THREE.Vector3(x, 0.3, z), 1); ripple(mapScene, new THREE.Vector3(x, 0, z), 1.6); mapScene.remove(k); });
  }
  function seaLife(dt) {
    if (reduce || !mapScene) return;
    seaClock -= dt; if (seaClock > 0) return;
    seaClock = 5 + Math.random() * 7;
    if (!seaKit) seaKit = makeSeaKit();
    const roll = Math.random(), heading = Math.random() * Math.PI * 2;
    if (roll > 0.86) {                                         // now and then, the friendly kraken: it needs a wide patch of sea
      for (let t = 0; t < 30; t++) {
        // on the left or right of the screen (where the sea is open), just outside the islands and inside the ship's route
        const a = mapAngle + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.9), r = 20 + Math.random() * 2.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (openSea(x, z, 8) && (!learnHut || Math.hypot(learnHut.position.x - x, learnHut.position.z - z) > 8)) { popKraken(x, z); return; }
      }
      return;
    }
    const spot = seaSpot(9, 22, heading, roll < 0.55 ? 10.5 : 3); if (!spot) return;   // dolphins travel up to 9 units (and a second one 1.6 to the side)
    const [x, z] = spot;
    if (roll < 0.55) { leapDolphin(x, z, heading, 0); if (Math.random() < 0.55) leapDolphin(x + Math.cos(heading) * 1.6, z - Math.sin(heading) * 1.6, heading, 280); }
    else if (roll < 0.72) waveTail(x, z);
    else for (let i = 0; i < 3; i++) setTimeout(() => { if (mapScene && activeScene === mapScene) jumpFish(mapScene, x + Math.cos(heading) * i * 0.7, z - Math.sin(heading) * i * 0.7, heading); }, i * 220);   // a little school, side by side
  }

  // ---------------- engine ----------------
  // ---------- graphics quality: picks itself from how fast this computer draws ----------
  // level 0 = sharp with shadows, 1 = normal, 2 = light (for slow lab computers)
  const DPR = window.devicePixelRatio || 1;
  const QUALITY = [
    { name: 'High', ratio: Math.min(DPR, 1.75), shadows: true, shadowEvery: 1, fx: 1 },
    { name: 'Medium', ratio: Math.min(DPR, 1.25), shadows: true, shadowEvery: 2, fx: 0.8 },
    { name: 'Low', ratio: Math.min(DPR, 1) * 0.8, shadows: false, shadowEvery: 0, fx: 0.5 }
  ];
  let quality = QUALITY[DPR > 1.5 ? 1 : 0], qLevel = DPR > 1.5 ? 1 : 0, qAuto = true;
  const perf = { frames: 0, time: 0, slowRuns: 0, fastRuns: 0, ups: 0, fps: 0, settle: 1.5 };
  function setQuality(level) {
    qLevel = Math.max(0, Math.min(2, level));
    quality = QUALITY[qLevel];
    if (!renderer) return;
    renderer.setPixelRatio(quality.ratio);
    resize();
    [mapScene, runScene, wardScene, houseScene, chestScene].forEach(sc => { if (sc && sc.userData.sun) sc.userData.sun.castShadow = quality.shadows; });
    renderer.shadowMap.needsUpdate = true;
    perf.settle = 1.5;            // ignore the frames right after a change
    graphicsLabel();
  }
  function graphicsLabel() {
    document.querySelectorAll('.gfxBtn').forEach(b => {
      const t = 'Graphics: ' + (qAuto ? `Auto (now ${quality.name})` : quality.name);
      b.title = t; b.setAttribute('aria-label', t + '. Click to change.');
      const badge = b.querySelector('.badge'); if (badge) badge.textContent = qAuto ? 'A' : quality.name[0];
    });
  }
  document.querySelectorAll('.gfxBtn').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    // Auto → High → Medium → Low → Auto
    if (qAuto) { qAuto = false; setQuality(0); }
    else if (qLevel < 2) setQuality(qLevel + 1);
    else { qAuto = true; setQuality(DPR > 1.5 ? 1 : 0); perf.ups = 0; }
    graphicsLabel();
  }));
  function watchSpeed(dt) { // step quality down when frames are slow, back up (at most twice) when there is room
    if (document.hidden) return;
    if (dt > 0.25) { perf.frames = 0; perf.time = 0; perf.settle = 1; return; }   // the tab was in the background
    if (perf.settle > 0) { perf.settle -= dt; return; }
    perf.frames++; perf.time += dt;
    if (perf.time < 2) return;
    const fps = perf.frames / perf.time;
    perf.fps = fps; perf.frames = 0; perf.time = 0;
    if (fpsBox) fpsBox.textContent = `${Math.round(fps)} fps · ${quality.name} · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles} tris`;
    if (!qAuto) return;
    if (fps < 42) { perf.fastRuns = 0; if (++perf.slowRuns >= 2 && qLevel < 2) { perf.slowRuns = 0; setQuality(qLevel + 1); } }
    else if (fps > 58) { perf.slowRuns = 0; if (++perf.fastRuns >= 6 && qLevel > 0 && perf.ups < 2) { perf.fastRuns = 0; perf.ups++; setQuality(qLevel - 1); } }
    else { perf.slowRuns = 0; perf.fastRuns = 0; }
  }
  const fpsBox = /[?&]fps\b/.test(location.search) ? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'fpsBox' }) : null;

  function initGL() {
    renderer = new THREE.WebGLRenderer({ antialias: DPR < 1.5, powerPreference: 'high-performance', stencil: false });
    renderer.setPixelRatio(quality.ratio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    $('stage').appendChild(renderer.domElement);
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 220);
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster(); pointer = new THREE.Vector2();
    buildMap();
    activeScene = mapScene;
    const ro = new ResizeObserver(resize); ro.observe($('stage'));
    resize();
    renderer.domElement.addEventListener('click', onCanvasClick);
    renderer.domElement.addEventListener('pointerdown', e => houseDown(e));
    addEventListener('pointermove', e => houseMove(e));
    addEventListener('pointerup', () => houseUp());
    renderer.domElement.addEventListener('mousemove', e => { setPointer(e); hoverDirty = true; });   // checked once per frame
    graphicsLabel();
    try { makeIcons(); } catch (e) { /* the plain icons stay */ }
    requestAnimationFrame(loop);
  }

  // ---------------- small 3D pictures for the top bar: a coin, a star, a trophy, an island and your own character ----------------
  let iconRT = null, iconScene = null, iconCam = null, portraitKey = '';
  function iconShot(obj, o = {}) {
    const size = o.size || 192;
    if (!iconScene) {
      iconScene = new THREE.Scene();
      iconScene.add(new THREE.HemisphereLight(0xffffff, 0x9a7a50, 1.0));
      const d = new THREE.DirectionalLight(0xfff4e0, 0.85); d.position.set(2, 4, 5); iconScene.add(d);
      const f = new THREE.DirectionalLight(0xffffff, 0.35); f.position.set(-3, 1, 4); iconScene.add(f);
      iconCam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    }
    if (!iconRT || iconRT.width !== size) { if (iconRT) iconRT.dispose(); iconRT = new THREE.WebGLRenderTarget(size, size); }
    iconScene.add(obj);
    iconCam.position.set(0, (o.look || 0) + (o.up || 0), o.dist || 3); iconCam.lookAt(0, o.look || 0, 0);
    const prevT = renderer.getRenderTarget(), prevA = renderer.getClearAlpha(), prevC = renderer.getClearColor(new THREE.Color());
    renderer.setRenderTarget(iconRT); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(iconScene, iconCam);
    const px = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(iconRT, 0, 0, size, size, px);
    renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA);
    iconScene.remove(obj); disposeScene(obj);
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d'), img = c.createImageData(size, size);
    for (let row = 0; row < size; row++) img.data.set(px.subarray((size - 1 - row) * size * 4, (size - row) * size * 4), row * size * 4);
    c.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }
  function starShape(r1, r2) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / 5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return sh; }
  function makeIcons() {
    const gold = o => new THREE.MeshStandardMaterial(Object.assign({ color: 0xffc928, metalness: 0.7, roughness: 0.28, emissive: 0x7a4b00, emissiveIntensity: 0.3 }, o));
    const set = (name, url) => { if (url) document.documentElement.style.setProperty('--ic-' + name, `url("${url}")`); };
    // coin
    let g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 40), gold()); disc.rotation.x = Math.PI / 2; g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 10, 40), gold({ color: 0xffdf6a })); g.add(rim);
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.34, 0.15), { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), gold({ color: 0xffe27a })); st.position.z = 0.08; g.add(st);
    g.rotation.set(0.15, -0.45, 0);
    set('coin', iconShot(g, { dist: 3.1 }));
    // star
    g = new THREE.Group();
    const s2 = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.66, 0.29), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }), gold({ color: 0xffd23f, metalness: 0.4 }));
    s2.position.z = -0.08; g.add(s2); g.rotation.set(0.1, -0.4, 0.1);
    set('star', iconShot(g, { dist: 3.4 }));
    // trophy
    g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.1], [0.12, 0.12], [0.1, 0.25], [0.38, 0.45], [0.46, 0.95], [0.42, 0.95], [0.34, 0.5], [0.001, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 28), gold({ side: THREE.DoubleSide }));
    g.add(cup);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16, Math.PI * 1.2), gold()); h.position.set(sx * 0.46, 0.68, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.6 : Math.PI * 1.6 - Math.PI; g.add(h); }
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.4), new THREE.MeshStandardMaterial({ color: 0x6b3c1a, roughness: 0.6 })); base.position.y = 0.04; g.add(base);
    g.rotation.y = -0.4; g.position.y = -0.5;
    set('trophy', iconShot(g, { dist: 3.4, look: 0 }));
    // island
    g = new THREE.Group();
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x19c3c0, roughness: 0.3 })); g.add(sea);
    const sand = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffd98a, roughness: 0.8 })); sand.scale.y = 0.45; g.add(sand);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0x8a5228 })); trunk.position.set(0.05, 0.55, 0); trunk.rotation.z = -0.2; g.add(trunk);
    for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), new THREE.MeshStandardMaterial({ color: 0x2fbf4a, roughness: 0.6 })); const a = i / 6 * Math.PI * 2; lf.scale.set(1.3, 0.18, 0.45); lf.position.set(0.13 + Math.cos(a) * 0.2, 0.9, Math.sin(a) * 0.2); lf.rotation.set(0, -a, -0.35); g.add(lf); }
    g.rotation.set(0.35, 0.3, 0); g.position.y = -0.3;
    set('island', iconShot(g, { dist: 3.7 }));
    // a gold chest for the inventory and a little beach house
    const ch = makeChest('gold'); ch.rotation.y = -0.5; ch.position.y = -0.6;
    set('bag', iconShot(ch, { dist: 4.4, up: 1.4 }));
    g = new THREE.Group();
    const M2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.9), M2(0xffe3b8)); walls.position.y = 0.375; g.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 4), M2(0xe2412f)); roof.position.y = 1.05; roof.rotation.y = Math.PI / 4; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 0.04), M2(0x8a4f24)); door.position.set(0, 0.23, 0.46); g.add(door);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.04), M2(0x7fd8f0)); win.position.set(0.33, 0.48, 0.46); g.add(win);
    g.rotation.set(0.15, -0.5, 0); g.position.y = -0.55;
    set('house', iconShot(g, { dist: 3.4, up: 0.4 }));
    document.documentElement.classList.add('icons3d');
  }
  function refreshPortrait() {   // your own character's face on the Wardrobe button and your name tag
    if (!renderer || !window.AVATAR) return;
    const r = rec(); if (!r) return;
    const look = AVATAR.clean(r.avatar, r.gender), key = JSON.stringify(look);
    if (key === portraitKey) return;
    portraitKey = key;
    try {
      const g = AVATAR.build(THREE, look); g.rotation.y = Math.PI - 0.35;
      const url = iconShot(g, { dist: 2.1, look: 1.5, up: 0.05, size: 160 });
      if (url) document.documentElement.style.setProperty('--ic-me', `url("${url}")`);
    } catch (e) { /* keep the old picture */ }
  }

  function resize() {
    const w = $('stage').clientWidth, h = $('stage').clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    pxScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360));   // particle size in pixels per metre
    stageSize.w = w; stageSize.h = h;
  }
  const stageSize = { w: 1, h: 1 };
  let panelW = 0;   // width of the island list beside the map (0 when hidden)
  if (window.ResizeObserver && $('journey')) new ResizeObserver(es => { panelW = Math.round(es[0].contentRect.width) ? $('journey').offsetWidth : 0; }).observe($('journey'));
  let hoverDirty = false, frameNo = 0;
  const _want = has3D ? new THREE.Vector3() : null, _want2 = has3D ? new THREE.Vector3() : null;
  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  function onCanvasClick(e) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    if (activeScene === mapScene && sid) {
      const hit = raycaster.intersectObjects(learnHut ? [...islandMeshes, learnHut] : islandMeshes, true)[0];
      if (hit && hit.object.userData.hut) openLessons();
      else if (hit) startRun(hit.object.userData.index);
    } else if (activeScene === runScene && run && run.state === 'ask') {
      const hit = raycaster.intersectObjects(stonesNow, true)[0];
      if (hit) answer(hit.object.userData.k);
    }
  }

  let mapAngle = 0.6;
  function loop() {
    requestAnimationFrame(loop);
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const time = clock.elapsedTime;
    frameNo++;
    watchSpeed(rawDt);
    if (hoverDirty) {
      hoverDirty = false;
      if (activeScene === mapScene) { raycaster.setFromCamera(pointer, camera); renderer.domElement.style.cursor = raycaster.intersectObjects(learnHut ? [...islandMeshes, learnHut] : islandMeshes, true)[0] ? 'pointer' : ''; }
      else renderer.domElement.style.cursor = '';
    }
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i]; a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.fn(k);
      if (k >= 1) { anims.splice(i, 1); a.done && a.done(); }
    }
    for (const w of water) if (w.mesh.parent === activeScene) w.uni.uTime.value = time;   // the waves move on the graphics card
    if (!reduce) for (const f of fx) {
      const o = f.obj, ph = f.phase;
      if (f.kind === 'foam') { const s = 1 + Math.sin(time * 1.6 + ph) * 0.07; o.scale.x = s * (o.userData.sx || 1); o.material.opacity = 0.55 + Math.sin(time * 1.6 + ph) * 0.3; }
      else if (f.kind === 'flame') { o.scale.set(1 + Math.sin(time * 13 + ph) * 0.15, 1 + Math.sin(time * 17 + ph) * 0.25, 1); }
      else if (f.kind === 'lava') { o.material.color.setHSL(0.05 + Math.sin(time * 2) * 0.02, 1, 0.55); }
      else if (f.kind === 'smoke') { const k = (time * 0.18 + ph) % 1; o.position.set(Math.sin(k * 6 + ph * 9) * 0.6, f.base + k * 6, Math.cos(k * 5) * 0.4); o.scale.setScalar(0.6 + k * 2); o.material.opacity = 0.75 * (1 - k); }
      else if (f.kind === 'spin') { o.rotation.y = time * 1.5; }
      else if (f.kind === 'fall') { o.material.opacity = 0.7 + Math.sin(time * 8 + ph) * 0.1; }
      else if (f.kind === 'lavafall') { o.material.color.setHSL(0.05 + Math.sin(time * 3 + ph) * 0.015, 1, 0.5 + Math.sin(time * 5 + ph) * 0.05); }
      else if (f.kind === 'bigsmoke') { const k = (time * 0.08 + ph) % 1; o.position.set(Math.sin(k * 5 + ph * 9) * 2, f.base + k * 14, f.z + Math.cos(k * 4) * 1.5); o.scale.setScalar(0.7 + k * 2.4); o.material.opacity = 0.6 * (1 - k); }
      else if (f.kind === 'splash') { o.scale.setScalar(0.8 + Math.abs(Math.sin(time * 4 + ph)) * 0.6); }
      else if (f.kind === 'gull') {
        const u = o.userData, a = time * u.speed + u.phase;
        const cz = o.parent === runScene && explorer ? explorer.position.z - 8 : (u.cz || 0);
        o.position.set(Math.cos(a) * u.r, u.h + Math.sin(time + u.phase) * 0.5, cz + Math.sin(a) * u.r);
        o.rotation.y = -a;
        u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(time * 6 + u.phase) * 0.5); });
      }
    }
    if (camera.view && camera.view.enabled && activeScene !== mapScene && !(wardScene && activeScene === wardScene) && !(houseScene && activeScene === houseScene)) camera.clearViewOffset();   // only the map, wardrobe and house shift the view
    if (activeScene === mapScene) {
      if (!reduce) mapAngle += dt * 0.04;
      // the islands sit in the middle of the open sea: beside the island list and below the top bar
      const W = stageSize.w, H = stageSize.h, side = panelW ? panelW + 28 : 0;   // the panel's width is measured only when it changes, never each frame
      const barH = W > 640 && H > 500 ? 66 : 0;
      if (side || barH) camera.setViewOffset(W, H, side / 2, -barH / 2, W, H); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
      const aspect = Math.max(0.3, (W - side) / Math.max(1, H - barH));
      const far = Math.min(1.6, Math.max(1, 0.9 / aspect, 0.82 + aspect * 0.12));   // tall, narrow screens (phones) and very wide ones step back so every island fits
      const top = Math.min(1.45, Math.max(1, aspect / 1.5));   // wide, short screens (phones held sideways) look down more, so the islands spread out
      camera.position.set(Math.cos(mapAngle) * 40 * far / top, 25 * far * top, Math.sin(mapAngle) * 40 * far / top);
      camera.lookAt(0, 3.5 + 11 * (far - 1), 0);   // and look a little higher, so the islands sit lower, clear of the buttons
      islandMeshes.forEach((g, i) => { const f = g.userData.flag; if (f && !reduce) f.rotation.y = Math.sin(time * 3 + i) * 0.25; });
      mapScene.children.forEach(c => { if (c.userData.cloud) { const a = Math.atan2(c.position.z, c.position.x) + c.userData.cloud * dt; const r = Math.hypot(c.position.x, c.position.z); c.position.x = Math.cos(a) * r; c.position.z = Math.sin(a) * r; } });
      placeTags();
      seaLife(dt);
      sailShip(dt, time);
    } else if (houseScene && activeScene === houseScene) {
      houseFrame(dt, time);
    } else if (chestScene && activeScene === chestScene) {
      chestFrame(dt, time);
    } else if (wardScene && activeScene === wardScene) {
      wardrobeFrame(dt, time);
    } else if (activeScene === runScene && explorer) {
      const ease = 1 - Math.pow(0.94, dt * 60);              // same feel at any frame rate
      camPos.lerp(_want.set(explorer.position.x * 0.4, explorer.position.y + 5.4, explorer.position.z + 7.8), ease);
      camTarget.lerp(_want2.set(0, 0.6, explorer.position.z - 5), ease);
      camera.position.copy(camPos); camera.lookAt(camTarget);
      if (run && run.state === 'ask' && !reduce) explorer.position.y = explorer.userData.baseY + Math.abs(Math.sin(time * 4)) * 0.12;
      if (bird) { // the hornbill follows the hero and flaps
        const side = explorer.position.x > 1 ? -1 : 1;
        bird.position.lerp(_want.set(explorer.position.x + side * 1.7, Math.max(explorer.position.y, 0.4) + 2.3 + (reduce ? 0 : Math.sin(time * 2.2) * 0.25), explorer.position.z + 0.4), 1 - Math.pow(0.95, dt * 60));
        bird.rotation.y = side > 0 ? -0.5 : 0.5;
        bird.rotation.z = bird.userData.spin;
        const flap = reduce ? 0 : Math.sin(time * 14) * 0.7;
        bird.userData.wings.forEach(([w, sx]) => { w.rotation.z = sx * flap; });
      }
    }
    updateParticles(dt);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 1.6); }
    if (activeScene === runScene && explorer && !reduce) {
      fishClock -= dt;
      if (run && isVolcano(run.isl)) { if (Math.random() < dt * 3) emit(runScene, 'ember', new THREE.Vector3((Math.random() - 0.5) * 12, 0.1, explorer.position.z - 3 - Math.random() * 12), 0.3); }
      else if (fishClock <= 0) { fishClock = 6 + Math.random() * 6; const fz = explorer.position.z - 6 - Math.random() * 8; if (!runGoal || fz > runGoal.position.z + 9) jumpFish(runScene, (Math.random() < 0.5 ? -1 : 1) * (4.6 + Math.random() * 0.6), fz, Math.random() < 0.5 ? 0 : Math.PI); }   // in open water: clear of the stones and the cliffs, leaping along the river
      if (run && run.state === 'ask') explorer.userData.arms.forEach(([a, sx]) => { a.rotation.z = sx * (0.35 + Math.sin(time * 4) * 0.12); });
    }
    // the sun's shadow box follows the hero, so a small shadow map stays sharp
    const sun = activeScene.userData.sun;
    if (sun && activeScene === runScene && explorer) {
      const z = Math.round(explorer.position.z);
      if (sun.userData.z !== z) {
        sun.userData.z = z;
        sun.position.set(14, 26, z + 10); sun.target.position.set(0, 0, z - 6);
        Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
        sun.shadow.camera.updateProjectionMatrix();
      }
    }
    const every = activeScene === mapScene ? Math.max(3, quality.shadowEvery) : quality.shadowEvery;   // the map barely moves
    if (quality.shadows && frameNo % every === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(activeScene, camera);
  }
  let fishClock = 5;

  // ---------------- map tags ----------------
  function buildTags() {
    const box = $('tags');
    box.innerHTML = ''; tagBox.length = 0; tagSafe.ok = false;
    if (!has3D || !sid || activeScene !== mapScene) return;
    const r = rec();
    ISL.forEach((isl, i) => {
      const b = document.createElement('button');
      b.className = 'tag';
      
      const s = (r.islands[isl.id] || {}).stars || 0;
      b.innerHTML = `<small>${isl.day}</small><strong>${isl.name}</strong><span class="stars">${starHTML(s)}</span>`;
      b.addEventListener('click', () => startRun(i));
      box.appendChild(b);
    });
    if (learnHut) {   // the Learning Hut's sign comes last
      const b = document.createElement('button');
      b.className = 'tag hutTag';
      b.innerHTML = '<small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5c3-1.4 6-1.4 9 .6 3-2 6-2 9-.6v13c-3-1.4-6-1.4-9 .6-3-2-6-2-9-.6z"/><path d="M12 6.1v13"/></svg>Lessons</small><strong>Learning Hut</strong><span class="sub">Teaching cards</span>';
      b.addEventListener('click', () => openLessons());
      box.appendChild(b);
    }
    placeTags();
  }
  const v3 = has3D ? new THREE.Vector3() : null;
  // Signs are placed over their islands, then nudged apart so none covers another.
  const tagBox = [];
  const tagSafe = { ok: false, top: 0, right: 0 };
  function measureTagSafe() {
    const bar = $('bar'), j = $('journey');
    let top = 0;
    if (bar && !bar.classList.contains('hidden')) [...bar.children].forEach(c => { if (c.offsetParent !== null && c.offsetHeight) top = Math.max(top, c.getBoundingClientRect().bottom); });
    const sys = $('sys'); if (sys) top = Math.max(top, sys.getBoundingClientRect().bottom);
    const jr = j && !j.classList.contains('hidden') && j.offsetWidth ? j.getBoundingClientRect() : null;
    tagSafe.top = top; tagSafe.right = jr && jr.left > stageSize.w * 0.45 ? jr.left : 0; tagSafe.ok = true;
  }
  addEventListener('resize', () => { tagSafe.ok = false; tagBox.length = 0; });
  function placeTags() {
    const tags = $('tags').children;
    if (!tags.length) return;
    const w = stageSize.w, h = stageSize.h, list = [];
    ISL.forEach((isl, i) => {
      const el = tags[i]; if (!el) return;
      v3.copy(tagPos[i]); v3.y += islandMeshes[i].position.y;
      v3.project(camera);
      if (!tagBox[i] || !tagBox[i].w) tagBox[i] = { w: el.offsetWidth || 130, h: el.offsetHeight || 66 };
      list.push({ el, i, x: (v3.x + 1) / 2 * w, y: (1 - v3.y) / 2 * h, z: v3.z, behind: v3.z > 1, bw: tagBox[i].w + 8, bh: tagBox[i].h + 6 });
    });
    const hel = learnHut && tags[ISL.length];
    if (hel) {
      const k = ISL.length; v3.copy(hutTag).project(camera);
      if (!tagBox[k] || !tagBox[k].w) tagBox[k] = { w: hel.offsetWidth || 130, h: hel.offsetHeight || 66 };
      const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h;
      // unlike an island sign, it hides when the hut is off the screen (the map turns), rather than sticking to the edge
      list.push({ el: hel, i: k, x, y, z: v3.z, behind: v3.z > 1 || x < -40 || x > (tagSafe.right || w) + 40 || y < tagSafe.top || y > h + 80, bw: tagBox[k].w + 8, bh: tagBox[k].h + 6 });
    }
    // Keep every sign on screen, below the top buttons and left of the island list.
    if (!tagSafe.ok) measureTagSafe();
    const L = 4, R = (tagSafe.right || w) - 4, T = tagSafe.top + 4, Bm = h - 4;
    const fit = t => {
      t.x = Math.min(Math.max(t.x, L + t.bw / 2), Math.max(L + t.bw / 2, R - t.bw / 2));
      t.y = Math.min(Math.max(t.y, T + t.bh), Bm);
    };
    // Nearest signs are placed first; each farther sign takes the closest free spot to its island.
    const shown = list.filter(t => !t.behind).sort((p, q) => p.z - q.z), placed = [];
    const hits = (t, x, y) => placed.some(A => (A.bw + t.bw) / 2 > Math.abs(A.x - x) && (A.bh + t.bh) / 2 > Math.abs(A.y - y));
    for (const t of shown) {
      fit(t);
      if (hits(t, t.x, t.y)) {
        const x0 = t.x, y0 = t.y; let best = null, bestD = Infinity;
        for (let dy = -6; dy <= 5; dy++) for (let dx = -7; dx <= 7; dx++) {
          const c = { x: x0 + dx * t.bw / 3, y: y0 + dy * t.bh / 2, bw: t.bw, bh: t.bh }; fit(c);
          const d = Math.hypot(c.x - x0, (c.y - y0) * 1.3);
          if (d < bestD && !hits(t, c.x, c.y)) { best = c; bestD = d; }
        }
        if (best) { t.x = best.x; t.y = best.y; }
      }
      placed.push(t);
    }
    for (const t of list) {
      t.el.style.display = t.behind ? 'none' : '';
      t.el.style.transform = `translate3d(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px,0) translate(-50%,-100%)`;   // moves on the compositor, no layout
      t.el.style.zIndex = String(Math.round((1 - t.z) * 1000));
    }
  }


  // ---------------- views ----------------
  function showMap() {
    if (houseOpen()) hideHouse();
    $('wardrobe').classList.add('hidden');
    $('journey').classList.remove('hidden');
    $('mapBtn').classList.add('hidden');
    document.documentElement.classList.remove('inrun');
    ['qcard', 'answers', 'feedback', 'result', 'intro', 'bonus', 'review', 'lessons'].forEach(id => $(id).classList.add('hidden'));
    if (has3D) { activeScene = mapScene; buildTags(); }
    refreshAll();
  }
  function hudPop(text, cls) { // a word that floats up from the top bar
    const d = document.createElement('div'); d.className = 'hudpop ' + (cls || ''); d.textContent = text;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
  }

  // ---------------- a game on one island ----------------
  let run = null, pending = null;
  const LIVES = 3, CP_EVERY = 5;
  function livesUI() {
    const box = $('qlives'); box.innerHTML = '';
    for (let i = 0; i < LIVES; i++) { const h = document.createElement('span'); h.className = 'heart' + (i < run.lives ? '' : ' gone'); h.textContent = '♥'; box.appendChild(h); }
    box.setAttribute('aria-label', `${run.lives} of ${LIVES} lives left`);
  }
  const TIER_NAME = ['', 'Easy', 'Medium', 'Hard'];
  // a quick wave washes over the screen while the next place is built, so the switch never looks jumpy
  let wiping = false;
  function wipe(fn) {
    const w = $('wipe');
    if (reduce || !has3D) { fn(); return; }
    if (wiping) return;
    wiping = true;
    w.classList.remove('hidden', 'out'); void w.offsetWidth; w.classList.add('in');
    setTimeout(() => {
      try { fn(); } finally {
        requestAnimationFrame(() => requestAnimationFrame(() => { w.classList.remove('in'); w.classList.add('out'); setTimeout(() => { w.classList.add('hidden'); w.classList.remove('out'); wiping = false; }, 420); }));
      }
    }, 380);
  }
  function startRun(i) {
    if (!sid || wiping) return;
    $('result').classList.add('hidden');
    if (houseOpen()) hideHouse();
    ['wardrobe', 'inventory', 'progress', 'lessons'].forEach(id => $(id).classList.add('hidden'));
    wipe(() => startRunNow(i));
  }
  // remembers for this tab only that a game is under way, so a reload can explain the lost game
  const playing = on => { try { if (on) sessionStorage.setItem('mi-playing', '1'); else sessionStorage.removeItem('mi-playing'); } catch (e) { /* ignore */ } };
  function notice(text) {
    const d = document.createElement('div'); d.className = 'notice'; d.setAttribute('role', 'status'); d.textContent = text;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = 'OK'; x.className = 'next'; x.addEventListener('click', () => d.remove());
    d.appendChild(x); document.body.appendChild(d); setTimeout(() => d.remove(), 9000);
  }
  const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // how hard to start: students who already do well on this topic skip ahead a little, students who find it hard start gentler
  function startAdj(isl) {
    const r = rec(); let a = 0, rr = 0;
    (isl.mixed ? ISL.slice(0, 7).map(x => x.id) : [isl.id]).forEach(id => { const t = (r.topics || {})[id]; if (t) { a += t.a; rr += t.r; } });
    if (a >= 10) { const p = rr / a; if (p >= 0.85) return 1; if (p < 0.45) return -1; }
    return 0;
  }
  function startRunNow(i) {
    if (!sid) return;
    playing(true);
    const isl = ISL[i];
    const n = B.rules.core(isl.id);
    const maker = DEM.runMaker(isl, n);
    run = { i, isl, n, maker, plan: maker.plan, qs: [], qi: 0, right: 0, streak: 0, best: 0, points: 0, state: 'intro',
      adj: startAdj(isl), upRun: 0, downRun: 0, adjMsg: '', bonus: [], token: null, unsaved: false, t0: 0, tShown: 0,
      lives: LIVES, cp: 0, lost: [], restarts: 0, standX: [] };
    $('journey').classList.add('hidden'); $('tags').innerHTML = '';
    $('mapBtn').classList.remove('hidden');
    document.documentElement.classList.add('inrun');
    $('result').classList.add('hidden');
    if (has3D) {
      if (runScene) { const wi = water.findIndex(w => w.mesh.parent === runScene); if (wi >= 0) water.splice(wi, 1); }
      buildRunScene(isl);
      activeScene = runScene;
      explorer.userData.baseY = 0.5;
    }
    // island title card
    $('introDay').textContent = isl.day;
    $('introName').textContent = isl.name;
    $('introTopic').textContent = isl.topic;
    const L = B.rules.medalLimits(isl.id);
    $('introCount').textContent = `${n} questions · a checkpoint every ${CP_EVERY} · ${LIVES} lives · then a bonus round`;
    $('introMedals').innerHTML = '';
    [['gold', 'Gold'], ['silver', 'Silver'], ['bronze', 'Bronze']].forEach(([k, name]) => {
      const sp = document.createElement('span'); sp.className = 'medal ' + k; sp.textContent = `${name} under ${fmtTime(L[k])}`; $('introMedals').appendChild(sp);
    });
    $('introErr').textContent = '';
    const intro = $('intro'), goBtn = $('introGo');
    intro.classList.remove('hidden', 'out');
    goBtn.disabled = false; goBtn.textContent = "Let's go!";
    sfx('pop');
    const begin = () => {
      intro.classList.add('out'); setTimeout(() => intro.classList.add('hidden'), 350);
      run.t0 = performance.now(); run.state = 'ask';
      startClock(); ask();
    };
    goBtn.onclick = async () => {
      if (!run || run.state !== 'intro') return;
      const myRun = run;
      if (run.unsaved || B.mode !== 'supabase') { begin(); return; }
      goBtn.disabled = true; goBtn.textContent = 'Getting ready…';
      try { run.token = await B.startRun(isl.id); if (run !== myRun) return; begin(); }
      catch (e) {
        if (run !== myRun) return;
        $('introErr').textContent = e.message;
        goBtn.disabled = false; goBtn.textContent = 'Play anyway (not saved)';
        run.unsaved = true;
      }
    };
    goBtn.focus({ preventScroll: true });
  }

  // the stopwatch for the whole island, and the countdown in the bonus round
  let clockTimer = null;
  function startClock() { stopClock(); clockTimer = setInterval(tickClock, 250); tickClock(); }
  function stopClock() { if (clockTimer) clearInterval(clockTimer); clockTimer = null; }
  function tickClock() {
    if (!run || !run.t0) return;
    const el = $('qclock');
    if (run.state === 'bonus' || run.state === 'bonusDone') {
      const left = Math.max(0, (run.bonusEnd - performance.now()) / 1000);
      el.textContent = `Bonus ${Math.ceil(left)}s`; el.className = 'clock bonus' + (left < 10 ? ' hurry' : '');
      if (left <= 0 && run.state === 'bonus') endBonus();
      return;
    }
    const s = (performance.now() - run.t0) / 1000, L = B.rules.medalLimits(run.isl.id);
    const m = s <= L.gold ? 'gold' : s <= L.silver ? 'silver' : s <= L.bronze ? 'bronze' : 'none';
    el.textContent = fmtTime(s); el.className = 'clock ' + m;
    el.title = m === 'none' ? 'No speed medal this time, but keep going!' : `On track for ${m} (under ${fmtTime(L[m])})`;
  }

  function dots() {
    const box = $('dots'); box.innerHTML = '';
    for (let i = 0; i < run.n; i++) {
      const q = run.qs[i], d = document.createElement('span');
      d.className = 'qd t' + (q ? q.tier : run.plan[i]) + (i < run.qi ? (q.correct ? ' ok' : ' no') : i === run.qi ? ' now' : '') + ((i + 1) % CP_EVERY === 0 && i + 1 < run.n ? ' cp' : '');
      box.appendChild(d);
    }
  }

  function ask() {
    // adaptive: the planned level, moved up or down by how this student is doing (never below Easy)
    if (!run.qs[run.qi]) run.qs[run.qi] = run.maker.next(Math.max(1, Math.min(3, run.plan[run.qi] + run.adj)));
    const q = run.qs[run.qi];
    run.state = 'ask'; run.tShown = performance.now();
    $('qcard').classList.remove('bonus');
    $('qnum').textContent = `Question ${run.qi + 1} of ${run.n}`;
    $('qisle').textContent = run.isl.name;
    const chip = $('qtier'); chip.textContent = TIER_NAME[q.tier]; chip.className = 'chip t' + q.tier;
    $('qstreak').textContent = run.streak >= 2 ? `${run.streak} in a row!` : '';
    $('qtext').textContent = q.q;
    const prevQ = run.qs[run.qi - 1];
    const firstOfTier = run.qi > 0 && prevQ.tier < q.tier;
    $('guideText').textContent = run.qi === 0 ? (run.adj > 0 ? 'Aloha! You know this topic well, so we start a little harder. Stuck? Tap Hint.' : 'Aloha! I’m Bill the hornbill, your guide. Stuck? Tap Hint and I’ll help.')
      : run.adjMsg === 'up' ? 'Three right in a row! Here is a harder one.'
      : run.adjMsg === 'down' ? 'Let’s try one a little easier. You can do it.'
      : firstOfTier ? (q.tier === 2 ? 'Nice work! The questions get a bit harder now.' : 'The hardest questions now. Take your time.')
      : pick(GUIDE_LINES);
    run.adjMsg = '';
    $('hintBtn').disabled = false;
    livesUI();
    dots();
    const card = $('qcard'); card.classList.remove('hidden', 'enter'); void card.offsetWidth; card.classList.add('enter');
    const box = $('answers');
    box.style.setProperty('--n', q.opts.length);
    box.innerHTML = '';
    q.opts.forEach((o, k) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.style.setProperty('--oc', OPT_COL[k]); b.style.setProperty('--od', ['#c4462c', '#c98a00', '#6f3fb0'][k]);
      b.style.animationDelay = (0.08 * k) + 's';
      const key = document.createElement('span'); key.className = 'k'; key.textContent = LETTERS[k];
      const tx = document.createElement('span'); tx.textContent = o.t;
      b.append(key, tx);
      b.addEventListener('click', () => (run.state === 'bonus' ? answerBonus(k) : answer(k)));
      box.appendChild(b);
    });
    box.classList.remove('hidden');
    $('feedback').classList.add('hidden');
    if (has3D && run.state === 'ask') makeStones(run.qi);
  }

  function answer(k) {
    if (!run || run.state !== 'ask') return;
    run.state = 'jump';
    const q = run.qs[run.qi];
    const o = q.opts[k];
    const rightK = q.opts.findIndex(x => x.ok);
    q.picked = k; q.correct = !!o.ok; q.ms = Math.round(performance.now() - run.tShown);
    // adaptive: three right in a row → a level harder, two wrong in a row → a level easier
    if (o.ok) { run.downRun = 0; if (++run.upRun >= 3 && run.adj < 1) { run.adj++; run.upRun = 0; run.adjMsg = 'up'; } }
    else { run.upRun = 0; if (++run.downRun >= 2 && run.adj > -1) { run.adj--; run.downRun = 0; run.adjMsg = 'down'; } }
    sfx('jump');
    let gained = 0;
    if (o.ok) { run.right++; run.streak++; run.best = Math.max(run.best, run.streak); gained = q.hinted ? 5 : 10 + Math.min(10, 2 * (run.streak - 1)); run.points += gained; }
    else { run.streak = 0; run.lives--; livesUI(); }
    q.gained = gained;
    const out = !o.ok && run.lives <= 0;
    run.outOfLives = out;
    [...$('answers').children].forEach((b, j) => { b.disabled = true; if (j === rightK) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    const thisRun = run;
    const showFb = () => { if (run === thisRun) feedback(q, o); };   // not if the student left the island while the jump was playing
    if (!has3D) { sfx(o.ok ? 'right' : 'wrong'); if (o.ok) hudPop('+' + gained + ' coins', 'good'); else hudPop(out ? 'Out of lives!' : '−1 life', 'bad'); showFb(); return; }
    const st = stonesNow[k];
    const dest = new THREE.Vector3(st.position.x, 0.4, st.position.z);
    run.standX[run.qi] = o.ok ? st.position.x : stonesNow[rightK].position.x;
    jumpTo(dest, 0.65, () => {
      explorer.userData.baseY = 0.4;
      if (o.ok) {
        sfx('right');
        emit(runScene, 'sparkle', new THREE.Vector3(dest.x, 1.2, dest.z));
        shellPop(new THREE.Vector3(dest.x, 2.2, dest.z));
        popText(runScene, '+' + gained, new THREE.Vector3(dest.x, 3.4, dest.z), '#ffd23f', '#7a4b00', 0.7, 1);
        if (run.streak >= 3) setTimeout(() => popText(runScene, `${run.streak} in a row!`, new THREE.Vector3(dest.x, 4.3, dest.z), '#ffffff', '#ff4f8b', 1, 1.3), 250);
        hudPop('+' + gained + ' coins', 'good');
        stonesNow.forEach((s, j) => { if (j !== k) { const y0 = s.position.y; tween(0.7, t => { s.position.y = y0 - 2.5 * t; }, () => dropObj(s)); } });
        st.children[1].material.emissiveIntensity = 0.8;
        showFb();
      } else { hudPop(out ? 'Out of lives!' : '−1 life', 'bad'); (isVolcano(run.isl) && has3D ? dragonScene : crocScene)(st, dest, stonesNow, k, rightK, showFb, out); }
    });
  }

  // the wrong-answer scene, as one smooth timeline: the stone sinks, a croc glides in with only its eyes
  // above the water, lunges, snaps and rolls under; then the hero bursts out onto the right stone
  // (or, with no lives left, is carried back to the last checkpoint by the caller)
  const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const easeIn = t => t * t * t;
  const smooth = t => t * t * (3 - 2 * t);
  function crocScene(st, dest, stones, k, rightK, done, outOfLives) {
    const good = stones[rightK], body = explorer.userData.body;
    const y0 = st.position.y;
    // the other wrong stone leaves at once, so nothing crowds the croc
    stones.forEach((s2, j) => { if (j !== rightK && j !== k) { const yy = s2.position.y; tween(0.5, t => { s2.position.y = yy - 2.6 * t; }, () => dropObj(s2)); } });
    const croc = buildCroc();
    croc.visible = false;
    runScene.add(croc);
    const { upper, lower, tail } = croc.userData;
    const from = new THREE.Vector3(dest.x, -0.55, dest.z - 5.5), mid = new THREE.Vector3(dest.x, -0.55, dest.z - 1.6);
    const fired = {};
    const once = (key, fn) => { if (!fired[key]) { fired[key] = true; fn(); } };
    const T = reduce ? 1.4 : 3.1;
    tween(T, kk => {
      const t = kk * 3.1;
      // 0.00–0.25 the stone wobbles
      if (t < 0.25) st.rotation.z = Math.sin(seg(t, 0, 0.25) * Math.PI * 6) * 0.09;
      // 0.25–0.70 stone and hero sink, arms flailing
      const sink = easeIn(seg(t, 0.25, 0.7));
      if (t >= 0.25 && st.parent) { st.position.y = y0 - 2.4 * sink; st.rotation.z = 0; }
      if (t >= 0.25 && t < 0.7) { explorer.position.y = 0.4 - 1.5 * sink; explorer.userData.arms.forEach(([a, sx], i) => { a.rotation.z = sx * (1.6 + Math.sin(t * 40 + i) * 0.6); }); }
      if (t >= 0.7) once('splash', () => {
        sfx('splash'); emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.2, dest.z)); ripple(runScene, dest, 1.2);
        explorer.visible = false; dropObj(st);
        emit(runScene, 'bubbles', new THREE.Vector3(dest.x, -0.2, dest.z));
        croc.visible = true; croc.position.copy(from);
        sfx('growl');
      });
      // 0.70–1.70 the croc glides in from behind; only its eyes and ridges show above the water
      if (t >= 0.7 && t < 1.7) {
        const g2 = smooth(seg(t, 0.7, 1.7));
        croc.position.lerpVectors(from, mid, g2);
        tail.forEach((s2, i) => { s2.rotation.y = Math.sin(t * 9 + i * 0.8) * 0.4; });
        if (Math.floor(t * 6) !== fired.rip) { fired.rip = Math.floor(t * 6); ripple(runScene, croc.position.clone().add(new THREE.Vector3(0, 0, 0.9)), 0.35); }
        shake = Math.max(shake, 0.04);
      }
      // 1.70–2.00 lunge: up and forward, jaws wide
      if (t >= 1.7) once('lunge', () => { emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.1, dest.z - 0.4), 1.5); sfx('splash'); });
      if (t >= 1.7 && t < 2.0) {
        const l = seg(t, 1.7, 2.0), up = easeOutBack(l);
        croc.position.set(dest.x, -0.55 + 1.6 * up, mid.z + 0.9 * l);
        croc.rotation.x = -0.7 * l;
        upper.rotation.x = -1.15 * smooth(l); lower.rotation.x = 0.6 * smooth(l);
      }
      // 2.00–2.10 SNAP
      if (t >= 2.0 && t < 2.1) { const c2 = seg(t, 2.0, 2.1); upper.rotation.x = -1.15 * (1 - c2); lower.rotation.x = 0.6 * (1 - c2); }
      if (t >= 2.0) once('snap', () => {
        sfx('chomp'); shake = 0.6;
        popText(runScene, 'CHOMP!', new THREE.Vector3(dest.x, 3.4, dest.z), '#ffffff', '#8a1020', 1.25, 1.1);
      });
      // 2.10–2.90 the croc rolls and sinks back under
      if (t >= 2.1) {
        const r = smooth(seg(t, 2.1, 2.9));
        upper.rotation.x = 0; lower.rotation.x = 0;
        croc.rotation.z = r * Math.PI * 2;
        croc.rotation.x = -0.7 * (1 - r);
        croc.position.y = 1.05 - 3.4 * r;
        tail.forEach((s2, i) => { s2.rotation.y = Math.sin(t * 14 + i) * 0.5 * (1 - r); });
      }
      if (t >= 2.3) once('roll', () => { emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.1, dest.z + 0.4), 1.2); ripple(runScene, dest, 1.6); });
    }, () => {
      dropObj(croc);
      if (outOfLives) { done(); return; }
      // the hero shoots out of the water, spinning, onto the right stone
      explorer.visible = true;
      explorer.position.set(dest.x, -0.6, dest.z);
      body.scale.set(1, 1, 1);
      good.children[1].material.emissiveIntensity = 0.85;
      sfx('pop');
      emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.2, dest.z), 0.6);
      const spin0 = explorer.rotation.y;
      tween(0.85, t => { explorer.rotation.y = spin0 + t * Math.PI * 4; });
      jumpTo(new THREE.Vector3(good.position.x, 0.4, good.position.z), 0.85, () => {
        explorer.rotation.y = 0;
        explorer.userData.baseY = 0.4;
        dizzy(explorer);
        sfx('wrong');
        done();
      });
    });
  }

  function feedback(q, o) {
    run.state = 'feedback';
    dots();
    const fb = $('feedback');
    fb.className = 'card ' + (o.ok ? 'good' : 'bad');
    const right = q.opts.find(x => x.ok).t;
    $('fbhead').textContent = o.ok ? pick(['Correct!', 'Nice jump!', 'Well done!', 'Spot on!', 'Shell collected!']) : run.outOfLives ? 'Out of lives!' : 'Chomp! Not quite.';
    $('fbwhy').textContent = o.ok ? `The answer is ${right}.${q.hinted ? ' You used a hint, so this one earns 5 coins.' : ''} Here is the method:` : `${o.why} The answer is ${right}.`;
    const ol = $('fbsteps'); ol.innerHTML = '';
    q.steps.forEach(s => { const li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
    $('answers').classList.add('hidden');
    fb.classList.remove('hidden');
    $('nextBtn').textContent = run.outOfLives ? (run.cp ? `Back to checkpoint ${run.cp / CP_EVERY}` : 'Start again') : run.qi + 1 < run.n ? 'Next' : 'Bonus round';
    $('fbnote').textContent = run.outOfLives ? `You used all ${LIVES} lives, so you go back to ${run.cp ? 'question ' + (run.cp + 1) : 'the start'} with new questions. Read the method above first.` : '';
    $('nextBtn').focus({ preventScroll: true });
    $('qstreak').textContent = run.streak >= 2 ? `${run.streak} in a row!` : '';
  }
  const GUIDE_LINES = ['Read the question twice before you jump.', 'Write your working on paper first.', 'Take your time. There is no clock.', 'Check your answer before you jump.', 'You can do this. One step at a time.', 'Remember the method from class.', 'Watch out for the crocodile!'];
  function giveHint() {
    if (!run || run.state !== 'ask') return;
    const q = run.qs[run.qi];
    q.hinted = true;
    $('guideText').textContent = 'Hint: ' + DEM.nudge(q);
    $('hintBtn').disabled = true;
    sfx('hint');
    if (has3D && bird) { const b = bird; emit(runScene, 'sparkle', b.position, 0.4); tween(0.8, t => { b.userData.spin = t * Math.PI * 2; }, () => { b.userData.spin = 0; }); }
  }
  $('hintBtn').addEventListener('click', giveHint);

  function next() {
    if (!run || run.state !== 'feedback') return;
    if (run.outOfLives) { backToCheckpoint(); return; }
    run.qi++;
    if (run.qi < run.n && run.qi % CP_EVERY === 0) checkpoint();
    if (run.qi < run.n) { ask(); return; }
    bonusIntro();
  }
  function checkpoint() {
    run.cp = run.qi; run.lives = LIVES;
    sfx('checkpoint'); hudPop(`Checkpoint ${run.cp / CP_EVERY}! Lives refilled`, 'good');
    if (has3D && explorer) {   // a flag on the stone the hero stands on
      const z = -run.qi * ROW, x = run.standX[run.qi - 1] || 0;
      const f = new THREE.Group();
      f.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), mat(0x3b3b3b), 0, 0.9, 0));
      const cloth = mesh(new THREE.BoxGeometry(0.8, 0.5, 0.04), mat(0x2fbf4a, { emissive: 0x1f7a30, emissiveIntensity: 0.4 }), 0.42, 1.5, 0);
      f.add(cloth); f.position.set(x + 0.75, 0.4, z + 0.3); f.userData.qi = run.qi - 1; f.userData.dyn = true;
      runScene.add(f);
      tween(0.5, t => { f.scale.setScalar(easeOutBack(t)); });
      emit(runScene, 'sparkle', new THREE.Vector3(x, 1.5, z));
    }
  }
  // all lives gone: this part's answers are kept for the lecturer's records, and the part starts again with new questions
  function backToCheckpoint() {
    for (let i = run.cp; i <= run.qi; i++) { const q = run.qs[i]; if (q) { run.lost.push(q); if (q.correct) run.right--; run.points -= q.gained || 0; } }
    run.qs.length = run.cp;
    run.qi = run.cp; run.lives = LIVES; run.streak = 0; run.outOfLives = false; run.restarts++;
    sfx('lose');
    $('feedback').classList.add('hidden');
    const go = () => {
      if (has3D && explorer) {
        runScene.children.slice().forEach(c => { if (c.userData.qi !== undefined && c.userData.qi >= run.cp) dropObj(c); });
        const z = run.cp ? -run.cp * ROW : 0.5, x = run.cp ? (run.standX[run.cp - 1] || 0) : 0;
        explorer.visible = true; explorer.rotation.set(0, 0, 0); explorer.userData.body.scale.set(1, 1, 1);
        explorer.position.set(x, run.cp ? 0.4 : 0.48, z); explorer.userData.baseY = run.cp ? 0.4 : 0.5;
        camPos.set(x * 0.4, 6, z + 8); camTarget.set(0, 0.6, z - 5);
        emit(runScene, 'sparkle', new THREE.Vector3(x, 1.4, z));
      }
      ask();
    };
    if (has3D) wipe(go); else go();
  }
  $('nextBtn').addEventListener('click', next);

  // ---------------- bonus round: three quick questions against the clock ----------------
  function bonusIntro() {
    run.state = 'bonusIntro';
    ['qcard', 'answers', 'feedback'].forEach(id => $(id).classList.add('hidden'));
    $('bonus').classList.remove('hidden');
    $('bonusGo').focus({ preventScroll: true });
    sfx('pop');
  }
  $('bonusGo').addEventListener('click', () => {
    if (!run || run.state !== 'bonusIntro') return;
    $('bonus').classList.add('hidden');
    run.bonusEnd = performance.now() + B.rules.bonusSeconds * 1000;
    run.state = 'bonus';
    askBonus();
  });
  $('bonusSkip').addEventListener('click', () => { if (run && run.state === 'bonusIntro') { $('bonus').classList.add('hidden'); finish(); } });
  function askBonus() {
    if (!run || run.state !== 'bonus') return;
    if (run.bonus.length >= B.rules.bonusCount || performance.now() >= run.bonusEnd) { endBonus(); return; }
    const q = run.maker.next(Math.max(1, Math.min(3, 2 + run.adj)));
    q.bonus = true; run.bonus.push(q);
    run.tShown = performance.now();
    $('qcard').classList.add('bonus');
    $('qnum').textContent = `Bonus ${run.bonus.length} of ${B.rules.bonusCount}`;
    const chip = $('qtier'); chip.textContent = '+15 each'; chip.className = 'chip bonus';
    $('qstreak').textContent = '';
    $('qtext').textContent = q.q;
    $('guideText').textContent = run.bonus.length === 1 ? 'Quick! Answer as many as you can before the timer runs out.' : pick(['Keep going!', 'Fast but careful!', 'Nearly there!']);
    $('hintBtn').disabled = true;
    const card = $('qcard'); card.classList.remove('hidden', 'enter'); void card.offsetWidth; card.classList.add('enter');
    const box = $('answers'); box.style.setProperty('--n', q.opts.length); box.innerHTML = '';
    q.opts.forEach((o, k) => {
      const b = document.createElement('button'); b.className = 'opt';
      b.style.setProperty('--oc', OPT_COL[k]); b.style.setProperty('--od', ['#c4462c', '#c98a00', '#6f3fb0'][k]);
      const key = document.createElement('span'); key.className = 'k'; key.textContent = LETTERS[k];
      const tx = document.createElement('span'); tx.textContent = o.t;
      b.append(key, tx); b.addEventListener('click', () => answerBonus(k)); box.appendChild(b);
    });
    box.classList.remove('hidden');
    tickClock();
  }
  function answerBonus(k) {
    if (!run || run.state !== 'bonus') return;
    const q = run.bonus[run.bonus.length - 1];
    if (q.picked !== undefined) return;
    const o = q.opts[k], rightK = q.opts.findIndex(x => x.ok);
    q.picked = k; q.correct = !!o.ok; q.ms = Math.round(performance.now() - run.tShown); q.answered = true;
    [...$('answers').children].forEach((b, j) => { b.disabled = true; if (j === rightK) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    if (o.ok) {
      sfx('right'); hudPop('+15', 'good');
      if (has3D && explorer) { emit(runScene, 'sparkle', explorer.position.clone().setY(1.6)); popText(runScene, '+15', explorer.position.clone().setY(3.2), '#ffd23f', '#7a4b00', 0.7, 0.9); }
      $('guideText').textContent = 'Yes! +15 coins.';
    } else {
      sfx('wrong');
      if (has3D && explorer) { ripple(runScene, explorer.position, 0.8); shake = 0.2; }
      $('guideText').textContent = `Not this time. The answer was ${q.opts[rightK].t}.`;
    }
    setTimeout(askBonus, o.ok ? 700 : 1400);
  }
  function endBonus() {
    if (!run || run.state !== 'bonus') return;
    run.state = 'bonusDone';
    run.bonus = run.bonus.filter(q => q.answered);   // a question still open when time ran out doesn't count
    ['qcard', 'answers'].forEach(id => $(id).classList.add('hidden'));
    $('qcard').classList.remove('bonus');
    finish();
  }

  // ---------------- end of a game: rewards, saving, unlocks ----------------
  function answerRows() {
    const row = (q, extra) => Object.assign({ kind: q.type, topic: DEM.KIND_ISLAND[q.type], tier: q.tier, correct: !!q.correct, hinted: !!q.hinted, ms: q.ms || 0 }, extra);
    return [...run.qs.map(q => row(q)), ...run.lost.map(q => row(q, { lost: true })), ...run.bonus.map(q => row(q, { bonus: true }))];
  }
  function finish() {
    run.state = 'done';
    stopClock();
    playing(false);
    ['feedback', 'qcard', 'answers', 'bonus'].forEach(id => $(id).classList.add('hidden'));
    $('chestBtn').classList.add('hidden'); $('chestLater').classList.add('hidden');
    const seconds = (performance.now() - run.t0) / 1000;
    const rows = answerRows();
    const local = B.rules.score(run.isl.id, rows, seconds);
    run.review = [...run.qs, ...run.lost].filter(q => !q.correct);       // for the review after the game (read only)
    pending = { token: run.token, rows, local, island: run.isl.id, unsaved: run.unsaved || B.mode !== 'supabase', applied: false };
    const thisRun = run;
    const show = () => { if (run === thisRun) showResult(local, null); saveNow(); };   // the game is saved even if the student already left
    if (local.stars > 0) sfx('win');
    if (has3D) {
      const end = new THREE.Vector3(0, 0.5, runGoal.position.z + 1.5);
      explorer.visible = true;
      explorer.userData.baseY = 0.5;
      jumpTo(end, 0.9, () => {
        emit(runScene, 'confetti', new THREE.Vector3(0, 3, end.z - 1), local.stars > 0 ? 1 : 0.4);
        emit(runScene, 'sparkle', new THREE.Vector3(0, 1.5, end.z));
        setTimeout(show, reduce ? 0 : 900);
      });
    } else show();
  }
  const MEDAL_NAME = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
  function showResult(res, unlocked) {
    const n = res.total, stars = res.stars;
    $('rtitle').textContent = res.right === n && !run.lost.length ? 'Island mastered!' : stars > 0 ? 'Island cleared!' : 'Good try!';
    const rs = $('rstars'); rs.innerHTML = '';
    for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.textContent = '★'; s.className = i < stars ? 'on' : 'off'; s.style.animationDelay = (0.25 + i * 0.3) + 's'; rs.appendChild(s); }
    const md = $('rmedal');
    md.className = 'medal big ' + (res.medal || 'none');
    md.textContent = res.medal ? `${MEDAL_NAME[res.medal]} medal · ${fmtTime(res.seconds)}` : `Time ${fmtTime(res.seconds)}${stars ? '' : ' · get half right for a speed medal'}`;
    $('rstats').innerHTML = '';
    [[`${res.right}/${n}`, 'right'], ['+' + res.coins, 'coins'], [`${res.bonus_right}/${B.rules.bonusCount}`, 'bonus'], [fmtTime(res.seconds), 'time']].forEach(([v, l], j) => {
      const d = document.createElement('div'); d.style.animationDelay = (0.9 + j * 0.12) + 's';
      const b = document.createElement('b'); b.textContent = v; const sm = document.createElement('small'); sm.textContent = l;
      d.append(b, sm); $('rstats').appendChild(d);
    });
    const need = stars < 3 ? `Get ${Math.ceil(n * (stars === 0 ? 0.5 : stars === 1 ? 0.7 : 0.9))} or more right for ${stars === 0 ? 'a star' : 'another star'}.` : '';
    const sp = AVATAR.speciesFor(run.isl.id);
    const master = sp && !(rec().unlocked || []).includes('species:' + sp.id) && !(unlocked || []).length ? ` Get all ${n} right with no lives lost to win ${sp.name}.` : '';
    $('rtext').textContent = (need + master).trim();
    $('rbest').textContent = run.restarts ? `Back to a checkpoint ${run.restarts} time${run.restarts > 1 ? 's' : ''}` : run.best >= 3 ? `Best streak: ${run.best} in a row` : '';
    const box = $('runlock'); box.innerHTML = ''; box.classList.add('hidden');
    if (!res.trophies) showTrophies([]);
    (unlocked || []).forEach(key => {
      const it = AVATAR.find('species', key.split(':')[1]); if (!it) return;
      box.classList.remove('hidden');
      const h = document.createElement('strong'); h.textContent = `New character: ${it.name}!`;
      const p = document.createElement('span'); p.textContent = 'You got every answer right. Try it on in the wardrobe.';
      const b = document.createElement('button'); b.className = 'next'; b.type = 'button'; b.textContent = 'Try it on';
      b.addEventListener('click', () => { $('result').classList.add('hidden'); endRun(true); showMap(); openWardrobe('char', 'species:' + it.id); });
      box.append(h, p, b);
      sfx('win');
    });
    const wrong = (run.review || []).length;
    $('reviewBtn').classList.toggle('hidden', !wrong);
    $('reviewBtn').textContent = `Review my mistakes (${wrong})`;
    $('result').classList.remove('hidden');
    (wrong ? $('reviewBtn') : $('homeBtn')).focus({ preventScroll: true });
  }
  // put the finished game into this student's record on screen (the database keeps the real one)
  function applyResult(res) {
    if (!pending || pending.applied) return;
    pending.applied = true;
    const r = rec(), id = pending.island;
    const prev = r.islands[id] || { best: 0, stars: 0, plays: 0 };
    const order = ['gold', 'silver', 'bronze'];
    r.islands[id] = { best: Math.max(prev.best, res.right), stars: Math.max(prev.stars, res.stars), plays: (prev.plays || 0) + 1, of: res.total,
      medal: res.medal && (!prev.medal || order.indexOf(res.medal) < order.indexOf(prev.medal)) ? res.medal : prev.medal,
      time: res.stars >= 1 && (!prev.time || res.seconds < prev.time) ? res.seconds : prev.time };
    r.hints = (r.hints || 0) + res.hints;
    pending.rows.forEach(a => {
      if (a.bonus) return;
      const T = r.topics[a.topic] = r.topics[a.topic] || { a: 0, r: 0 }, K = r.kinds[a.kind] = r.kinds[a.kind] || { a: 0, r: 0 };
      T.a++; K.a++; if (a.correct) { T.r++; K.r++; }
    });
    r.history.push({ i: id, r: res.right, n: res.total, h: res.hints, t: Date.now(), m: res.medal, s: res.seconds });
    r.updated = Date.now();
    if (typeof res.balance === 'number') r.coins = res.balance; else r.coins = (r.coins || 0) + res.coins;
    r.unlocked = r.unlocked || [];
    (res.unlocked || []).forEach(k => { if (!r.unlocked.includes(k)) r.unlocked.push(k); });
    r.trophies = r.trophies || [];
    (res.trophies || []).forEach(k => { if (!r.trophies.includes(k)) r.trophies.push(k); });
    refreshAll();
  }
  async function saveNow() {
    const note = $('savenote'), retry = $('retryBtn');
    retry.classList.add('hidden');
    if (!pending) return;
    if (pending.unsaved) {
      // preview, or the game could not be started on the server: rewards stay on this screen only
      const res = Object.assign({}, pending.local, { unlocked: [], trophies: B.mode === 'preview' ? B.rules.trophiesFor(pending.island, pending.local, rec().trophies) : [] });
      const sp = AVATAR.speciesFor(pending.island);
      if (B.mode === 'preview' && sp && res.right === res.total && !run.lost.length && !(rec().unlocked || []).includes('species:' + sp.id)) res.unlocked = ['species:' + sp.id];
      applyResult(res);
      if (res.unlocked.length) showResult(res, res.unlocked);
      showTrophies(res.trophies);
      note.textContent = B.mode === 'preview' ? 'Preview mode: this score is not saved.' : 'This game was not saved.';
      if (B.mode === 'preview') offerChest(null, B.rules.chestFor(res.stars), pending.island);
      pending = null; return;
    }
    note.textContent = 'Saving…';
    try {
      const res = await B.finishRun(pending.token, pending.rows);
      applyResult(res);
      if (run && run.state === 'done') showResult(res, res.unlocked);   // the database's numbers are the ones that count
      showTrophies(res.trophies);
      if (res.run_id && res.chest) offerChest(res.run_id, res.chest, pending.island);
      pending = null;
      note.textContent = 'Saved to your class record.';
    } catch (e) { note.textContent = 'Not saved yet: ' + e.message; retry.classList.remove('hidden'); }
  }
  $('retryBtn').addEventListener('click', saveNow);

  // ---------------- review after the game: one wrong answer at a time (changes nothing) ----------------
  let rv = { list: [], i: 0 };
  function openReview() {
    if (!run || !run.review || !run.review.length) return;
    rv = { list: run.review, i: 0 };
    $('result').classList.add('hidden');
    $('review').classList.remove('hidden');
    drawReview();
  }
  function drawReview() {
    const q = rv.list[rv.i], picked = q.opts[q.picked], right = q.opts.find(x => x.ok);
    $('rvCount').textContent = `Mistake ${rv.i + 1} of ${rv.list.length}`;
    $('rvTopic').textContent = DEM.KIND_NAMES[q.type] || '';
    $('rvQ').textContent = q.q;
    $('rvMine').textContent = picked ? picked.t : '(no answer)';
    $('rvRight').textContent = right.t;
    $('rvWhy').textContent = picked && picked.why ? picked.why : '';
    const ol = $('rvSteps'); ol.innerHTML = '';
    q.steps.forEach(s => { const li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
    $('rvTip').textContent = DEM.HINTS[q.type] ? 'Remember: ' + DEM.HINTS[q.type] : '';
    // a fresh worked example of the same kind, hidden until asked for so the screen stays calm
    if (!q.example) { try { q.example = DEM.make(q.type); } catch (e) { q.example = null; } }
    const ex = $('rvEx'); ex.classList.add('hidden'); $('rvExBtn').classList.toggle('hidden', !q.example); $('rvExBtn').textContent = 'Show a worked example';
    if (q.example) {
      $('rvExQ').textContent = q.example.q;
      const ol2 = $('rvExSteps'); ol2.innerHTML = '';
      q.example.steps.forEach(s => { const li = document.createElement('li'); li.textContent = s; ol2.appendChild(li); });
      $('rvExA').textContent = 'Answer: ' + q.example.ans;
    }
    $('rvBack').disabled = rv.i === 0;
    $('rvNext').textContent = rv.i + 1 < rv.list.length ? 'Next' : 'Done';
    $('rvNext').focus({ preventScroll: true });
  }
  $('rvExBtn').addEventListener('click', () => { const ex = $('rvEx'); const open = ex.classList.toggle('hidden'); $('rvExBtn').textContent = open ? 'Show a worked example' : 'Hide the example'; });
  $('rvBack').addEventListener('click', () => { if (rv.i > 0) { rv.i--; drawReview(); } });
  $('rvNext').addEventListener('click', () => { if (rv.i + 1 < rv.list.length) { rv.i++; drawReview(); } else closeReview(); });
  $('rvClose').addEventListener('click', closeReview);
  function closeReview() { $('review').classList.add('hidden'); $('result').classList.remove('hidden'); $('homeBtn').focus({ preventScroll: true }); }
  $('reviewBtn').addEventListener('click', openReview);

  function endRun(silent) {
    playing(false);
    stopClock();
    if (!silent) { wipe(() => { run = null; showMap(); }); return; }
    run = null;
    { ['qcard', 'answers', 'feedback', 'result', 'intro', 'bonus', 'review'].forEach(id => $(id).classList.add('hidden')); if (has3D) activeScene = mapScene; }
  }
  $('homeBtn').addEventListener('click', () => endRun(false));
  $('mapBtn').addEventListener('click', () => endRun(false));
  $('againBtn').addEventListener('click', () => startRun(run ? run.i : 0));

  // keyboard: 1/2/3 or A/B/C to answer, H for a hint, Enter for next
  addEventListener('keydown', e => {
    if (!run || !$('logoutAsk').classList.contains('hidden') || !$('lessons').classList.contains('hidden') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (run.state === 'bonus') {
      const k = { '1': 0, '2': 1, '3': 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()];
      const q = run.bonus[run.bonus.length - 1];
      if (k !== undefined && q && k < q.opts.length) { e.preventDefault(); answerBonus(k); }
    } else if (run.state === 'ask') {
      const k = { '1': 0, '2': 1, '3': 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()];
      if (k !== undefined && k < run.qs[run.qi].opts.length) { e.preventDefault(); answer(k); }
      else if (e.key.toLowerCase() === 'h') { e.preventDefault(); giveHint(); }
    } else if (run.state === 'feedback' && e.key === 'Enter') { e.preventDefault(); next(); }
  });

  // ---------------- a student's own progress ----------------
  function openProgress() {
    if (!sid) return;
    $('progress').classList.remove('hidden');
    $('pname').textContent = rec().name + (B.mode === 'preview' ? ' (preview, not saved)' : ' · ' + sid);
    Progress.renderStudent($('pbody'), rec(), sid);
    $('closeProgress').focus({ preventScroll: true });
  }
  $('progressBtn').addEventListener('click', openProgress);
  $('closeProgress').addEventListener('click', () => $('progress').classList.add('hidden'));

  // ---------------- Exam Volcano: a lava river, dark rock, embers, and a little dragon instead of the croc ----------------
  const isVolcano = isl => !!(isl && isl.mixed);
  // lava: dark crust with glowing cracks that slowly flow; the pattern is worked out on the graphics card
  function makeLava(scene, size, cx = 0, cz = 0) {
    const g = new THREE.PlaneGeometry(size, size, 60, 60);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0x1a0a06, roughness: 0.9, metalness: 0, emissive: 0xff5a00, flatShading: false });
    const uni = { uTime: { value: 0 }, uAmp: { value: reduce ? 0 : 1 } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\nvarying vec3 vLava;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvLava = position;\ntransformed.y += uAmp * (sin(position.x * 0.5 + uTime * 0.7) * 0.06 + cos(position.z * 0.4 + uTime * 0.5) * 0.06);');
      sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vLava;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec2 p = vLava.xz;
        float n = sin(p.x * 0.85 + uTime * 0.35) * 0.5 + sin(p.y * 0.6 - uTime * 0.55 + sin(p.x * 0.45)) * 0.5 + sin((p.x + p.y) * 1.6 + uTime * 0.9) * 0.22;
        float glow = 1.0 - smoothstep(0.05, 0.42, abs(n));
        float pulse = 0.85 + 0.15 * sin(uTime * 2.0 + p.x * 0.3);
        totalEmissiveRadiance = mix(vec3(0.55, 0.08, 0.0), vec3(1.0, 0.62, 0.12), glow) * (0.35 + glow * 1.1) * pulse;`);
    };
    const lava = new THREE.Mesh(g, m);
    lava.position.set(cx, -0.05, cz);
    lava.frustumCulled = false;
    scene.add(lava);
    water.push({ mesh: lava, uni });
    return lava;
  }
  function volcanoSky(scene) {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2a0f1e'); gr.addColorStop(0.45, '#6b1d1d'); gr.addColorStop(0.8, '#d4521c'); gr.addColorStop(1, '#ffa040');
    c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.background = new THREE.CanvasTexture(cv);
    scene.fog = new THREE.Fog(0x5a1e16, 18, 62);
    scene.children.forEach(o => {
      if (o.isHemisphereLight) { o.color.setHex(0xffc8a0); o.groundColor.setHex(0xff4a10); o.intensity = 0.7; }
      if (o.isDirectionalLight) { o.color.setHex(0xffb070); o.intensity = 0.9; }
    });
  }
  function basaltWall(scene, side, z0, z1, decor) {
    for (let z = z0; z > z1; z -= 3.2) {
      const h = 3.5 + Math.random() * 4, w = 3 + Math.random() * 2, x = side * (8.5 + Math.random() * 1.5);
      decor.add(mesh(new THREE.BoxGeometry(w, h, 3.4), mat(Math.random() < 0.5 ? 0x3a2b29 : 0x2b2120), x, h / 2 - 0.4, z));
      decor.add(mesh(new THREE.BoxGeometry(w + 0.3, 0.35, 3.6), mat(0x4a3a36), x, h - 0.25, z));
      // glowing cracks down the rock face
      if (Math.random() < 0.6) decor.add(mesh(new THREE.BoxGeometry(0.12, h * 0.7, 0.12), mat(0xff6a1a, { emissive: 0xff5000, emissiveIntensity: 1 }), x - side * (w / 2 + 0.02), h * 0.4, z + (Math.random() - 0.5) * 2));
      if (Math.random() < 0.3) { const sp = mesh(new THREE.ConeGeometry(0.5, 1.4, 5), mat(0x2b2120), x, h + 0.4, z); sp.rotation.z = (Math.random() - 0.5) * 0.4; decor.add(sp); }
    }
  }
  function lavaFall(scene, side, z) {
    const x = side * 7.1;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6.2), new THREE.MeshBasicMaterial({ color: 0xff7a1a, side: THREE.DoubleSide }));
    fall.position.set(x, 2.7, z); fall.rotation.y = side * Math.PI / 2;
    scene.add(fall);
    fx.push({ obj: fall, kind: 'lavafall', phase: Math.random() * 6 });
  }
  function bigVolcano(scene, z) {   // the mountain at the end of the ride, smoking
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(4, 16, 16, 12), mat(0x3a2b29), 0, 7.6, 0));
    g.add(mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.6, 12), mat(0xff6a1a, { emissive: 0xff5000, emissiveIntensity: 1 }), 0, 15.5, 0));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.4; const st = mesh(new THREE.BoxGeometry(0.5, 12, 0.3), mat(0xff6a1a, { emissive: 0xff4a00, emissiveIntensity: 0.9 }), Math.cos(a) * 9, 7, Math.sin(a) * 9 + 2); st.rotation.set(Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5); g.add(st); }
    bake(g);
    g.position.set(0, -0.5, z);
    scene.add(g);
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.6, 7, 6), new THREE.MeshStandardMaterial({ color: 0x5a4a48, transparent: true, opacity: 0.6, flatShading: true })); p.position.set(0, 16, z); scene.add(p); fx.push({ obj: p, kind: 'bigsmoke', phase: k / 5, base: 15.5, z }); }
  }
  // build the volcano version of the ride; called from buildRunScene
  function buildVolcanoRide(len, decor) {
    volcanoSky(runScene);
    makeLava(runScene, Math.max(160, len * 1.4), 0, -len / 2);
    basaltWall(runScene, -1, 4, -len + 6, decor);
    basaltWall(runScene, 1, 4, -len + 6, decor);
    lavaFall(runScene, -1, -ROW * 3);
    lavaFall(runScene, 1, -ROW * 7.5);
    // a stone start ledge with two torches
    decor.add(mesh(new THREE.BoxGeometry(4.4, 0.4, 3.4), mat(0x4a3a36), 0, 0.3, 0.6));
    decor.add(torch(-1.9, -0.8, 0.5)); decor.add(torch(1.9, -0.8, 0.5));
    bigVolcano(runScene, -len - 14);
  }
  function volcanoGoal(goal, isl) {
    goal.add(mesh(new THREE.CylinderGeometry(5.5, 6.2, 0.8, 12), mat(0x3a2b29), 0, 0, 0));
    goal.add(mesh(new THREE.CylinderGeometry(5.0, 5.0, 0.06, 12), mat(0x5a4642), 0, 0.42, 0));
    goal.add(torch(-1.4, 1.6, 0.4)); goal.add(torch(1.4, 1.6, 0.4)); goal.add(torch(-3.6, -1.2, 0.4)); goal.add(torch(3.6, -1.2, 0.4));
    for (const [x, z] of [[-3, -2.6], [3.2, -2.4], [-4.2, 1.8]]) { const r = mesh(new THREE.DodecahedronGeometry(0.8), mat(0x2b2120), x, 0.6, z); r.scale.y = 0.7; goal.add(r); }
    goal.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), mat(0x1b1410), 0, 1.9, -2.4));
    goal.add(mesh(new THREE.BoxGeometry(1.3, 0.8, 0.05), mat(0xffcf3a, { emissive: 0x7a3a00, emissiveIntensity: 0.4 }), 0.68, 3, -2.4));
  }

  // ---------- the mini dragon: small, round and cross, all cartoon ----------
  function buildMiniDragon() {
    const put = (parent, m) => { parent.add(m); return m; };
    const g = new THREE.Group();   // faces +z, towards the camera
    const scale = mat(0x7a2bd6, { flatShading: false, roughness: 0.5 }), belly = mat(0xffc35a, { flatShading: false }), horn = mat(0xfff3d6, { flatShading: false });
    const wingM = mat(0xff5a3d, { flatShading: false, side: THREE.DoubleSide }), black = mat(0x120a10, { flatShading: false });
    const eyeM = mat(0xfff06a, { flatShading: false, emissive: 0xffb000, emissiveIntensity: 0.6 });
    const body = mesh(new THREE.SphereGeometry(0.7, 18, 14), scale); body.scale.set(1, 1.05, 1.15); g.add(body);
    const bel = mesh(new THREE.SphereGeometry(0.55, 16, 12), belly, 0, -0.08, 0.32); bel.scale.set(0.95, 1, 0.6); g.add(bel);
    const head = new THREE.Group(); head.position.set(0, 0.75, 0.45); g.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.5, 18, 14), scale));
    const snout = mesh(new THREE.SphereGeometry(0.32, 14, 10), scale, 0, -0.08, 0.42); snout.scale.set(1.1, 0.75, 1); head.add(snout);
    const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.25); head.add(jaw);
    const lj = mesh(new THREE.SphereGeometry(0.26, 12, 8), belly, 0, -0.04, 0.2); lj.scale.set(1.05, 0.45, 1); jaw.add(lj);
    for (const sx of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.15, 12, 10), eyeM, sx * 0.2, 0.14, 0.38));
      head.add(mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), black, sx * 0.2, 0.14, 0.52));
      const br = mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), black, sx * 0.19, 0.3, 0.42); br.rotation.z = sx * 0.5; head.add(br);   // cross brows
      const h = mesh(new THREE.ConeGeometry(0.07, 0.36, 8), horn, sx * 0.25, 0.5, -0.05); h.rotation.set(-0.4, 0, -sx * 0.4); head.add(h);
      head.add(mesh(new THREE.SphereGeometry(0.04, 6, 5), black, sx * 0.1, -0.02, 0.74));   // nostrils
      put(head, mesh(new THREE.ConeGeometry(0.035, 0.1, 4), horn, sx * 0.14, -0.2, 0.62)).rotation.x = Math.PI;
    }
    const wings = [];
    for (const sx of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(sx * 0.5, 0.35, -0.2); g.add(w);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.3, 0.5); sh.lineTo(1.15, 0.05); sh.lineTo(1.4, -0.25); sh.lineTo(0.9, -0.2); sh.lineTo(0.8, -0.55); sh.lineTo(0.4, -0.3); sh.closePath();
      const wm = new THREE.Mesh(new THREE.ShapeGeometry(sh), wingM); wm.scale.x = sx; wm.castShadow = true; w.add(wm);
      w.userData.dyn = true; wings.push([w, sx]);
    }
    for (let i = 0; i < 4; i++) put(g, mesh(new THREE.ConeGeometry(0.08, 0.22, 4), horn, 0, 0.85 - i * 0.3, -0.55 - i * 0.12)).rotation.x = -0.5;
    const tail = mesh(new THREE.ConeGeometry(0.18, 1.0, 10), scale, 0, -0.35, -0.9); tail.rotation.x = -1.9; g.add(tail);
    put(g, mesh(new THREE.ConeGeometry(0.14, 0.22, 3), wingM, 0, -0.6, -1.35)).rotation.x = -1.2;
    for (const sx of [-1, 1]) put(g, mesh(new THREE.SphereGeometry(0.16, 10, 8), scale, sx * 0.35, -0.68, 0.15)).scale.set(1, 0.7, 1.3);
    bake(head); head.userData.dyn = true; jaw.userData.dyn = true;
    bake(g);
    g.userData = { head, jaw, wings };
    return g;
  }
  // the hero turns charcoal-black for a moment (cartoon style), then is restored
  function char(target, on) {
    target.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      if (on) { if (!o.userData.col0) o.userData.col0 = o.material.color.clone(); o.material.color.setRGB(0.09, 0.07, 0.065); }
      else if (o.userData.col0) { o.material.color.copy(o.userData.col0); delete o.userData.col0; }
    });
  }
  function dragonScene(st, dest, stones, k, rightK, done, outOfLives) {
    const good = stones[rightK];
    const y0 = st.position.y;
    stones.forEach((s2, j) => { if (j !== rightK && j !== k) { const yy = s2.position.y; tween(0.5, t => { s2.position.y = yy - 2.6 * t; }, () => dropObj(s2)); } });
    const dr = buildMiniDragon();
    const { head, jaw, wings } = dr.userData;
    runScene.add(dr);
    const from = new THREE.Vector3(dest.x + 7, 7, dest.z - 9), hover = new THREE.Vector3(dest.x + 0.4, 2.7, dest.z - 3.0), away = new THREE.Vector3(dest.x - 8, 9, dest.z - 12);
    dr.position.copy(from);
    // the fire: a flickering cone from the dragon's mouth to the hero
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    runScene.add(flame); runScene.add(core);
    const mouth = new THREE.Vector3(), target = new THREE.Vector3(dest.x, 1.1, dest.z), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const fired = {};
    const once = (key, fn) => { if (!fired[key]) { fired[key] = true; fn(); } };
    const T = reduce ? 1.4 : 3.3;
    tween(T, kk => {
      const t = kk * 3.3;
      const flap = Math.sin(t * 22) * 0.7;
      wings.forEach(([w, sx]) => { w.rotation.y = sx * (0.2 + flap * 0.6); w.rotation.z = sx * flap * 0.3; });
      if (t < 0.25) st.rotation.z = Math.sin(seg(t, 0, 0.25) * Math.PI * 6) * 0.09;
      // 0.0–0.8 swoop in
      if (t < 0.8) { const s = smooth(seg(t, 0, 0.8)); dr.position.lerpVectors(from, hover, s); dr.position.y += Math.sin(s * Math.PI) * 1.2; dr.lookAt(explorer.position.x, explorer.position.y + 1, explorer.position.z); }
      if (t >= 0.05) once('roar', () => sfx('growl'));
      // 0.8–1.05 a big breath in
      if (t >= 0.8 && t < 1.05) { const b = seg(t, 0.8, 1.05); dr.scale.setScalar(1 + b * 0.15); head.rotation.x = -0.35 * b; dr.position.y = hover.y + Math.sin(t * 6) * 0.08; }
      // 1.05–1.9 FIRE
      if (t >= 1.05 && t < 1.9) {
        const f = seg(t, 1.05, 1.9);
        dr.scale.setScalar(1.15 - 0.15 * Math.min(1, f * 3));
        head.rotation.x = 0.25; jaw.rotation.x = 0.6;
        head.getWorldPosition(mouth); mouth.y -= 0.15;
        dir.subVectors(target, mouth); const len = dir.length(); dir.normalize();
        const flick = 0.9 + Math.random() * 0.25;
        [flame, core].forEach((c, i) => {
          c.position.copy(mouth).addScaledVector(dir, len / 2);
          c.quaternion.setFromUnitVectors(up, dir.clone().negate());
          c.scale.set((i ? 0.8 : 1.4) * flick * Math.min(1, f * 4), len, (i ? 0.8 : 1.4) * flick * Math.min(1, f * 4));
          c.material.opacity = (i ? 0.9 : 0.65) * (f > 0.85 ? (1 - f) / 0.15 : 1);
        });
        if (Math.floor(t * 18) !== fired.puff) { fired.puff = Math.floor(t * 18); emit(runScene, 'fire', target, 0.35); }
        shake = Math.max(shake, 0.06);
      }
      if (t >= 1.05) once('fire', () => { sfx('fire'); popText(runScene, 'CRISPY!', new THREE.Vector3(dest.x, 3.6, dest.z), '#fff2a0', '#a8361f', 1.25, 1.2); });
      if (t >= 1.3) once('char', () => char(explorer, true));
      // 1.9–2.6 the hero is a little cloud of soot, coughing; the dragon flies off laughing
      if (t >= 1.9) {
        flame.visible = core.visible = false; jaw.rotation.x = 0; head.rotation.x = 0;
        const a = smooth(seg(t, 1.9, 2.7)); dr.position.lerpVectors(hover, away, a); dr.lookAt(away);
        if (t < 2.7) { const c = Math.sin(t * 30) * Math.max(0, Math.sin(seg(t, 1.95, 2.6) * Math.PI)); explorer.userData.body.scale.set(1 + c * 0.05, 1 - c * 0.08, 1 + c * 0.05); }
        if (Math.floor(t * 5) !== fired.smoke) { fired.smoke = Math.floor(t * 5); emit(runScene, 'ash', new THREE.Vector3(explorer.position.x, explorer.position.y + 1.4, explorer.position.z), 0.5); }
      }
      if (t >= 2.0) once('cough', () => sfx('cough'));
      if (t >= 2.35) once('cough2', () => sfx('cough'));
      if (t >= 2.6) once('sink', () => { const yy = st.position.y; tween(0.6, s => { if (st.parent) st.position.y = yy - 2.6 * s; }, () => dropObj(st)); emit(runScene, 'fire', new THREE.Vector3(dest.x, 0.2, dest.z), 0.6); });
    }, () => {
      dropObj(dr); dropObj(flame); dropObj(core);
      explorer.userData.body.scale.set(1, 1, 1);
      if (outOfLives) { char(explorer, false); done(); return; }
      // a puff, the colours come back, and a hop onto the right stone
      emit(runScene, 'sparkle', new THREE.Vector3(explorer.position.x, explorer.position.y + 1, explorer.position.z), 0.8);
      char(explorer, false);
      good.children[1].material.emissiveIntensity = 0.85;
      sfx('pop');
      jumpTo(new THREE.Vector3(good.position.x, 0.4, good.position.z), 0.75, () => {
        explorer.userData.baseY = 0.4;
        dizzy(explorer);
        sfx('wrong');
        done();
      });
    });
  }
  // ---------------- wardrobe and shop ----------------
  // The student dresses their character here. Coins, purchases and unlocks are checked by the database;
  // this screen only shows them and asks for changes.
  let wardScene = null, wardModel = null, wardDrag = null, wardTurn = 0, wardIdle = 0;
  const ward = { draft: null, gender: null, tab: 'char', first: false, busy: false };
  const SLOT_LABEL = Object.assign({ decor: 'House' }, AVATAR.SLOT_NAMES);
  // everything in the shop: things to wear and things for the house
  const allShopItems = () => AVATAR.shopItems().concat(HOUSE.DECOR.filter(d => d.price).map(d => ({ slot: 'decor', id: d.id, name: d.name, price: d.price, key: 'decor:' + d.id }))).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  const TAB_FOR = { species: 'char', skin: 'face', body: 'face', face: 'face', brows: 'face', eyes: 'face', eyeColor: 'face', mouth: 'face', cheeks: 'face', hair: 'hair', hairColor: 'hair', outfit: 'clothes', topColor: 'clothes', bottom: 'clothes', shoes: 'clothes', hat: 'extras', acc: 'extras' };
  const SWATCH = { skin: 1, body: 1, hairColor: 1, eyeColor: 1, topColor: 1 };

  function buildWardScene() {
    wardScene = new THREE.Scene();
    setupScene(wardScene, 14, 40);
    makeSea(wardScene, 80);
    const stage = new THREE.Group();
    stage.add(mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.5, 20), mat(0xffe2a8, { flatShading: false }), 0, 0.05, 0));
    stage.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 20), mat(0xff8a5b, { flatShading: false }), 0, 0.34, 0));
    stage.add(palm(-2.6, -1.6, 1.2, 0.2)); stage.add(palm(2.8, -2.2, 1, 0.2)); stage.add(flowerBush(2.1, 0.9, 0.2)); stage.add(torch(-2.0, 0.9, 0.2));
    wardScene.add(bake(stage));
    const fill = new THREE.DirectionalLight(0xfff4e6, 0.55); fill.position.set(-2, 3, 10); wardScene.add(fill);   // a soft light from the front so faces read well
    const sun = wardScene.userData.sun;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.position.set(6, 12, 8); sun.target.position.set(0, 0, 0);
    sun.shadow.camera.updateProjectionMatrix();
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', e => { if (activeScene === wardScene) wardDrag = { x: e.clientX, r: wardTurn }; });
    addEventListener('pointerup', () => { if (wardDrag) wardIdle = 2.5; wardDrag = null; });
    addEventListener('pointermove', e => { if (wardDrag) wardTurn = wardDrag.r + (e.clientX - wardDrag.x) * 0.012; });
  }
  function wardRefreshModel() {
    if (!has3D || !renderer) return;
    if (!wardScene) buildWardScene();
    if (wardModel) dropObj(wardModel);
    wardModel = AVATAR.build(THREE, ward.draft, bake);
    wardModel.position.set(0, 0.38, 0); wardModel.rotation.y = Math.PI + wardTurn; wardModel.scale.setScalar(1.15);
    wardScene.add(wardModel);
    emit(wardScene, 'sparkle', new THREE.Vector3(0, 1.6, 0), 0.35);
  }
  // Panels sit at the side on wide screens and on short ones (phones held sideways), else at the bottom (matches the CSS).
  const sidePanel = (W, H) => W > 900 || (H <= 500 && W >= 641);
  // The character always stands in the part of the screen the panel doesn't cover:
  // left of the panel on wide screens, above it on narrow ones.
  function wardrobeFrame(dt, time) {   // called from the main loop
    const W = stageSize.w, H = stageSize.h, box = document.querySelector('#wardrobe .wpanel');
    const r = box ? box.getBoundingClientRect() : { width: 0, height: 0 };
    const wide = sidePanel(W, H);
    const shiftX = wide ? Math.min(r.width + 28, W * 0.6) / 2 : 0;                 // half the panel's width, in pixels
    if (!tagSafe.ok) measureTagSafe();
    const topIn = wide ? 0 : Math.min(tagSafe.top, H * 0.2);                        // keep the head clear of the buttons at the top
    const freeH = wide ? H : Math.max(H * 0.3, H - r.height - topIn);
    const shiftY = wide ? 0 : H / 2 - (topIn + freeH / 2);
    camera.setViewOffset(W, H, shiftX, shiftY, W, H);
    const fit = wide ? 1 : Math.max(1, H / freeH * 0.62);                         // step back so the whole character fits
    camera.position.set(0, 1.5 + 0.4 * fit, 4.6 * fit);
    camera.lookAt(0, 1.05, 0);
    // the character faces you; drag to turn it, and it turns back on its own after a moment
    if (!wardDrag) { if (wardIdle > 0) wardIdle -= dt; else wardTurn += (Math.sin(time * 0.6) * 0.32 - wardTurn) * Math.min(1, dt * 1.5); }
    if (wardModel) wardModel.rotation.y = Math.PI + (reduce && !wardDrag ? 0 : wardTurn);
    if (wardModel && !reduce) wardModel.userData.body.position.y = Math.abs(Math.sin(time * 2.4)) * 0.05;
  }

  function openWardrobe(tab, highlight) {
    const r = rec(); if (!r) return;
    if (houseOpen()) hideHouse();
    $('inventory').classList.add('hidden'); $('progress').classList.add('hidden');
    ward.gender = r.gender || null;
    ward.draft = AVATAR.clean(r.avatar, ward.gender);
    ward.first = !r.avatar || !r.avatar.species;
    ward.tab = tab || (ward.first ? 'char' : ward.tab || 'char');
    ward.highlight = highlight || null;
    $('wIntro').textContent = ward.first ? 'Make your explorer! Pick a character and a look. You can change it any time.' : 'Change your look, try your characters and spend your coins.';
    $('wGender').value = ward.gender || '';
    $('wErr').textContent = '';
    $('wardrobe').classList.remove('hidden');
    $('journey').classList.add('hidden'); $('tags').classList.add('hidden');
    if (has3D && renderer) { wardRefreshModel(); activeScene = wardScene; }
    else $('wNo3D').classList.remove('hidden');
    drawWardrobe();
  }
  function closeWardrobe() {
    $('wardrobe').classList.add('hidden');
    $('tags').classList.remove('hidden');
    if (!run) showMap();
  }
  function setDraft(slot, id) {
    ward.draft[slot] = id; ward.highlight = null;
    if (slot === 'species') ward.draft.body = AVATAR.DEFAULT_BODY[id] || ward.draft.body;
    wardRefreshModel(); drawWardrobe(); sfx('pop');
  }

  function chip(slot, it, state) {
    const ok = AVATAR.canUse(slot, it.id, state), on = ward.draft[slot] === it.id;
    const colour = !!SWATCH[slot];
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'wchip' + (on ? ' on' : '') + (ok ? '' : ' locked') + (colour ? ' swatch' : '');
    b.setAttribute('aria-pressed', String(on));
    if (colour) { b.style.setProperty('--sw', it.hex); b.title = it.name; b.setAttribute('aria-label', it.name + (ok ? '' : ' (locked)')); }
    else {
      const nm = document.createElement('span'); nm.textContent = it.name; b.appendChild(nm);
      if (!ok) { const sm = document.createElement('small'); sm.textContent = slot === 'species' ? `Win ${ISL.find(x => x.id === it.unlock).name} with every answer right` : `${it.price} coins in the Shop`; b.appendChild(sm); }
    }
    b.addEventListener('click', () => {
      if (!ok) { $('wErr').textContent = slot === 'species' ? `To get ${it.name}, answer every question on ${ISL.find(x => x.id === it.unlock).name} right without losing a life.` : `Buy ${it.name} in the Shop first.`; if (slot !== 'species') { ward.tab = 'shop'; drawWardrobe(); } return; }
      $('wErr').textContent = '';
      setDraft(slot, it.id);
    });
    if (ward.highlight === AVATAR.itemId(slot, it.id)) b.classList.add('new');
    return b;
  }
  function group(title, slot, list, state) {
    const box = document.createElement('div'); box.className = 'wgroup';
    const h = document.createElement('h4'); h.textContent = title; box.appendChild(h);
    const row = document.createElement('div'); row.className = 'wrow' + (slot === 'species' ? ' cards' : '');
    list.forEach(it => row.appendChild(chip(slot, it, state)));
    box.appendChild(row);
    return box;
  }
  function drawWardrobe() {
    const r = rec(), state = { owned: r.owned || [], unlocked: r.unlocked || [] }, d = ward.draft;
    $('wCoins').textContent = r.coins || 0;
    document.querySelectorAll('#wardrobe .wtabs button').forEach(b => { const on = b.dataset.tab === ward.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const body = $('wBody'); body.innerHTML = '';
    const human = d.species === 'human';
    if (ward.tab === 'char') {
      body.appendChild(group('Characters', 'species', AVATAR.SPECIES, state));
      const got = AVATAR.SPECIES.filter(sp => AVATAR.canUse('species', sp.id, state)).length;
      const p = document.createElement('p'); p.className = 'muted'; p.textContent = `You have ${got} of ${AVATAR.SPECIES.length} characters. Win an island with every answer right to collect its character.`;
      body.appendChild(p);
    } else if (ward.tab === 'face') {
      if (human) {
        body.appendChild(group('Skin', 'skin', AVATAR.SKIN, state));
        body.appendChild(group('Face shape', 'face', AVATAR.FACE, state));
      } else body.appendChild(group('Colour', 'body', AVATAR.BODY, state));
      body.appendChild(group('Eyes', 'eyes', AVATAR.EYES, state));
      body.appendChild(group('Eye colour', 'eyeColor', AVATAR.EYECOL, state));
      if (human) {
        body.appendChild(group('Eyebrows', 'brows', AVATAR.BROWS, state));
        body.appendChild(group('Mouth', 'mouth', AVATAR.MOUTH, state));
        body.appendChild(group('Cheeks', 'cheeks', AVATAR.CHEEKS, state));
      }
    } else if (ward.tab === 'hair') {
      if (human) {
        body.appendChild(group('Hair', 'hair', AVATAR.HAIR, state));
        body.appendChild(group(d.hair === 'hijab' ? 'Tudung colour' : 'Hair colour', 'hairColor', AVATAR.HAIRCOL, state));
      } else { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Island friends have no hair to style. Try a hat in Extras.'; body.appendChild(p); }
    } else if (ward.tab === 'clothes') {
      body.appendChild(group(human ? 'Top' : 'Neckerchief and outfit', 'outfit', AVATAR.OUTFIT, state));
      body.appendChild(group(human ? 'Top colour' : 'Neckerchief colour', 'topColor', AVATAR.TOPCOL, state));
      if (human) {
        body.appendChild(group('Bottoms', 'bottom', AVATAR.BOTTOM, state));
        body.appendChild(group('Shoes', 'shoes', AVATAR.SHOES, state));
      }
    } else if (ward.tab === 'extras') {
      body.appendChild(group('Hat', 'hat', AVATAR.HAT, state));
      body.appendChild(group('Extras', 'acc', AVATAR.ACC, state));
    } else {
      const list = document.createElement('div'); list.className = 'shop';
      allShopItems().forEach(it => {
        const owned = state.owned.includes(it.key);
        const row = document.createElement('div'); row.className = 'shoprow' + (owned ? ' owned' : '');
        const t = document.createElement('div'); t.className = 'st';
        const nm = document.createElement('strong'); nm.textContent = it.name; const sl = document.createElement('small'); sl.textContent = SLOT_LABEL[it.slot];
        t.append(nm, sl);
        const b = document.createElement('button'); b.type = 'button';
        if (owned && it.slot === 'decor') { b.className = 'ghost'; b.textContent = 'In your house'; b.addEventListener('click', () => { closeWardrobe(); openHouse(); }); }
        else if (owned) { b.className = 'ghost'; b.textContent = ward.draft[it.slot] === it.id ? 'Wearing' : 'Wear'; b.disabled = ward.draft[it.slot] === it.id; b.addEventListener('click', () => setDraft(it.slot, it.id)); }
        else { b.className = 'buy'; b.textContent = `Buy · ${it.price}`; b.disabled = (r.coins || 0) < it.price || ward.busy; b.title = (r.coins || 0) < it.price ? `You need ${it.price - (r.coins || 0)} more coins` : ''; b.addEventListener('click', () => buy(it)); }
        row.append(t, b); list.appendChild(row);
      });
      const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Earn coins by getting answers right, finishing islands fast, doing well in bonus rounds and opening chests.';
      body.append(p, list);
    }
  }
  async function buy(it) {
    const r = rec();
    if (ward.busy || (r.coins || 0) < it.price) return;
    ward.busy = true; $('wErr').textContent = '';
    try {
      if (B.mode === 'supabase') { const res = await B.buyItem(it.key); r.coins = res.balance; r.owned = res.owned; }
      else { r.coins -= it.price; r.owned = (r.owned || []).concat(it.key); }
      sfx('win'); hudPop(`${it.name} is yours!`, 'good');
      if (it.slot !== 'decor') { ward.draft[it.slot] = it.id; wardRefreshModel(); }
      refreshAll();
    } catch (e) { $('wErr').textContent = e.message; }
    ward.busy = false;
    drawWardrobe();
  }
  document.querySelectorAll('#wardrobe .wtabs button').forEach(b => b.addEventListener('click', () => { ward.tab = b.dataset.tab; drawWardrobe(); }));
  $('wGender').addEventListener('change', () => {
    ward.gender = $('wGender').value || null;
    // the explorer takes that gender's look: hair, eyes, face shape and bottoms (they can still change each one after)
    const d = AVATAR.defaults(ward.gender);
    for (const k of ['hair', 'eyes', 'face', 'bottom']) ward.draft[k] = d[k];
    wardRefreshModel(); drawWardrobe(); sfx('pop');
  });
  $('wRandom').addEventListener('click', () => {   // "Surprise me": any mix of things this student may wear
    const r = rec(), state = { owned: r.owned || [], unlocked: r.unlocked || [] };
    for (const slot in AVATAR.SLOTS) { const ok = AVATAR.SLOTS[slot].filter(it => AVATAR.canUse(slot, it.id, state)); if (ok.length) ward.draft[slot] = pick(ok).id; }
    wardRefreshModel(); drawWardrobe(); sfx('hint');
  });
  $('wCancel').addEventListener('click', closeWardrobe);
  $('wSave').addEventListener('click', async () => {
    const r = rec(); if (ward.busy) return;
    ward.busy = true; $('wSave').disabled = true; $('wErr').textContent = '';
    try {
      if (B.mode === 'supabase') await B.saveAvatar(ward.draft, ward.gender);
      r.avatar = Object.assign({}, ward.draft); r.gender = ward.gender;
      if (has3D) refreshPortrait();
      hudPop('Looking good!', 'good');
      closeWardrobe();
    } catch (e) { $('wErr').textContent = e.message; }
    ward.busy = false; $('wSave').disabled = false;
  });
  $('wardBtn').addEventListener('click', () => { if (!run) openWardrobe(); });

  // ---------------- treasure chest after a game ----------------
  // One chest per finished game. The database picks what is inside, so it can't be chosen or opened twice.
  const CHEST_NAME = { wood: 'Wooden', bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };
  let chest = null;   // { runId, tier, opened }
  function offerChest(runId, tier, island) {
    chest = { runId, tier, opened: false, from: 'result' };
    const r = rec();
    if (r) {   // every chest also waits in the inventory until it is opened
      r.chests = r.chests || [];
      if (runId && !r.chests.some(c => c.run === runId)) r.chests.push({ run: runId, tier, i: island, t: Date.now() });
      if (!runId) { chest.local = { run: null, tier, i: island, t: Date.now(), local: true }; r.chests.push(chest.local); }
    }
    $('chestLater').classList.remove('hidden');
    const b = $('chestBtn');
    b.className = 'chestbtn ' + tier;
    $('chestLabel').textContent = `Open your ${CHEST_NAME[tier]} chest!`;
    b.classList.remove('hidden');
  }
  function localChest(tier) {   // preview mode: the same kind of reward, kept on this screen only
    const r = rec(), R = { wood: [25, 26, 0, 0], bronze: [50, 51, 300, 0.25], silver: [100, 76, 600, 0.5], gold: [175, 126, 1250, 1] }[tier];
    const coins = R[0] + Math.floor(Math.random() * R[1]);
    let item = null;
    if (Math.random() < R[3]) { const pool = allShopItems().filter(it => it.price <= R[2] && !(r.owned || []).includes(it.key)); if (pool.length) item = pick(pool).key; }
    return { tier, coins, item, balance: (r.coins || 0) + coins, owned: item ? (r.owned || []).concat(item) : (r.owned || []) };
  }
  // ---------- the chest as a real 3D model: it jumps, spins, opens, and coins and the prize fly out ----------
  const TIER_LOOK = {
    wood: { band: 0x5b5650, glow: 0xffe9a8, plank: 0x8a4f24 },
    bronze: { band: 0xcd7f32, glow: 0xffd08a, plank: 0x7a4520 },
    silver: { band: 0xdfe5ec, glow: 0xe6f6ff, plank: 0x6e4a2e },
    gold: { band: 0xffcf3a, glow: 0xfff1a8, plank: 0x7a3f1c }
  };
  let chestScene = null, c3 = null, chestPrev = null;
  function buildChestScene() {
    chestScene = new THREE.Scene();
    setupScene(chestScene, 14, 42);
    makeSea(chestScene, 80);
    const stage = new THREE.Group();
    stage.add(mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 24), mat(0xf0c27a, { flatShading: false }), 0, 0.05, 0));
    stage.add(mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.06, 24), mat(0x8a4f24, { flatShading: false }), 0, 0.33, 0));
    stage.add(palm(-3.4, -1.8, 1.2, 0.2)); stage.add(palm(3.6, -2.4, 1.1, 0.2)); stage.add(torch(-2.2, 1.2, 0.2)); stage.add(torch(2.2, 1.2, 0.2)); stage.add(flowerBush(2.9, -0.2, 0.2));
    chestScene.add(bake(stage));
    const fill = new THREE.DirectionalLight(0xfff4e6, 0.5); fill.position.set(-2, 4, 10); chestScene.add(fill);
    const sun = chestScene.userData.sun;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.position.set(6, 12, 8); sun.target.position.set(0, 0, 0); sun.shadow.camera.updateProjectionMatrix();
  }
  function makeChest(tier) {
    const T = TIER_LOOK[tier] || TIER_LOOK.wood;
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const metal = mat(T.band, { flatShading: false, metalness: tier === 'wood' ? 0.2 : 0.65, roughness: 0.3 });
    const wood = mat(T.plank, { flatShading: false, roughness: 0.85 }), woodD = mat(new THREE.Color(T.plank).multiplyScalar(0.7).getHex(), { flatShading: false, roughness: 0.9 });
    const W = 1.6, H = 0.85, D = 1.0;
    body.add(mesh(new THREE.BoxGeometry(W, H, D), wood, 0, H / 2, 0));
    for (let i = 1; i < 4; i++) body.add(mesh(new THREE.BoxGeometry(W + 0.01, 0.025, D + 0.01), woodD, 0, i * H / 4, 0));   // plank lines
    for (const x of [-0.56, 0.56]) body.add(mesh(new THREE.BoxGeometry(0.16, H + 0.02, D + 0.04), metal, x, H / 2, 0));
    body.add(mesh(new THREE.BoxGeometry(W + 0.06, 0.1, D + 0.06), metal, 0, 0.05, 0));
    for (const x of [-1, 1]) for (const z of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), metal, x * 0.56, H - 0.06, z * (D / 2 + 0.03)));
    const plate = mesh(new THREE.BoxGeometry(0.3, 0.34, 0.06), metal, 0, H - 0.12, -D / 2 - 0.03); body.add(plate);
    const kh = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), mat(0x1b1410), 0, H - 0.1, -D / 2 - 0.065); kh.rotation.x = Math.PI / 2; body.add(kh);
    // the lid turns on a hinge at the back
    const hinge = new THREE.Group(); hinge.position.set(0, H, D / 2); hinge.userData.dyn = true; root.add(hinge);
    const lidG = new THREE.CylinderGeometry(D / 2, D / 2, W, 26, 1, false, 0, Math.PI); lidG.rotateZ(Math.PI / 2);
    const lid = mesh(lidG, wood, 0, 0, -D / 2); hinge.add(lid);
    for (const x of [-0.56, 0.56]) { const bg = new THREE.CylinderGeometry(D / 2 + 0.025, D / 2 + 0.025, 0.16, 26, 1, false, 0, Math.PI); bg.rotateZ(Math.PI / 2); hinge.add(mesh(bg, metal, x, 0, -D / 2)); }
    const clasp = mesh(new THREE.BoxGeometry(0.22, 0.2, 0.05), metal, 0, 0.06, -D - 0.01); hinge.add(clasp);
    // glow inside: a bright lid of light, a lamp and a beam, all hidden until it opens
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1), new THREE.MeshBasicMaterial({ color: T.glow, transparent: true, opacity: 0 }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = H - 0.02; glow.userData.dyn = true; root.add(glow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.3, 4.2, 28, 1, true), new THREE.MeshBasicMaterial({ color: T.glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = H + 2.1; beam.userData.dyn = true; root.add(beam);
    const lamp = new THREE.PointLight(T.glow, 0, 6); lamp.position.set(0, H + 0.4, 0); root.add(lamp);
    bake(body);
    root.userData = { body, hinge, glow, beam, lamp, H };
    return root;
  }
  const coinGeo = has3D ? new THREE.CylinderGeometry(0.17, 0.17, 0.045, 26) : null;
  if (coinGeo) { coinGeo.rotateX(Math.PI / 2); coinGeo.__keep = true; }
  const coinMat = has3D ? new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.35, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.45 }) : null;
  if (coinMat) coinMat.__keep = true;
  function spawnCoins(n) {
    const H = c3.chest.userData.H;
    for (let i = 0; i < n; i++) {
      const c = new THREE.Mesh(coinGeo, coinMat); c.castShadow = true;
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, sp = 1.2 + Math.random() * 1.6;
      c.position.set(0, H + 0.1, 0);
      c.userData = { vx: Math.cos(a) * sp, vy: 5 + Math.random() * 3, vz: Math.sin(a) * sp * 0.8 + 0.4, spin: 6 + Math.random() * 8, delay: i * 0.035, rest: false, fly: 0 };
      c.visible = false;
      chestScene.add(c); c3.coins.push(c);
    }
  }
  function chestPrize(key) {   // the prize itself: your own character wearing the new item, or the new thing for your house
    const r = rec(), [slot, id] = key.split(':');
    if (slot === 'decor') {
      const d = HOUSE.buildDecor(THREE, id), b = new THREE.Box3().setFromObject(d), sz = b.getSize(new THREE.Vector3());
      d.scale.setScalar(1.3 / Math.max(sz.x, sz.y, sz.z, 0.3));
      const holder = new THREE.Group(); holder.add(d);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; holder.add(ring); holder.userData.ring = ring;
      return holder;
    }
    const look = AVATAR.clean(r && r.avatar, r && r.gender);
    if (slot !== 'species' && AVATAR.find(slot, id)) look[slot] = id;
    const g = AVATAR.build(THREE, look, bake);
    g.scale.setScalar(0.85); g.rotation.y = Math.PI;
    const holder = new THREE.Group(); holder.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; holder.add(ring);
    holder.userData.ring = ring; holder.userData.dyn = true;
    return holder;
  }
  function chestFrame(dt, time) {   // called from the main loop
    if (!c3) return;
    const ch = c3.chest, U = ch.userData;
    c3.t += dt;
    camera.position.set(Math.sin(time * 0.15) * 0.4, 2.7, 6.4); camera.lookAt(0, 1.25, 0);
    if (c3.phase === 'idle') {
      ch.position.y = 0.32 + (reduce ? 0 : Math.abs(Math.sin(time * 3)) * 0.08);
      ch.rotation.z = reduce ? 0 : Math.sin(time * 18) * 0.04 * Math.max(0, Math.sin(time * 2.2));
    } else if (c3.phase === 'jump') {
      const k = Math.min(1, c3.t / (reduce ? 0.2 : 1.1));
      ch.position.y = 0.32 + 2.4 * 4 * k * (1 - k);
      ch.rotation.y = (reduce ? 0 : 1) * k * Math.PI * 2;
      ch.rotation.z = 0;
      const sq = k > 0.92 ? 1 - (1 - (k - 0.92) / 0.08) * 0.12 : 1;
      ch.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (k >= 1 && c3.ready) { c3.phase = 'open'; c3.t = 0; ch.scale.set(1, 1, 1); openBurst(); }
    } else if (c3.phase === 'open' || c3.phase === 'loot') {
      const k = Math.min(1, c3.t / (reduce ? 0.1 : 0.55));
      const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   // overshoots a little, like a lid flung open
      U.hinge.rotation.x = -1.95 * back;
      U.glow.material.opacity = Math.min(1, c3.t * 2);
      U.beam.material.opacity = Math.min(0.16, c3.t * 0.3) * (0.85 + Math.sin(time * 3) * 0.15);
      U.beam.rotation.y = time * 0.4;
      U.lamp.intensity = Math.min(2.4, c3.t * 4);
      if (c3.phase === 'open' && k >= 1) c3.phase = 'loot';
    }
    // coins: shoot out, bounce on the sand, then fly up to your coin counter when you collect
    for (const c of c3.coins) {
      const u = c.userData;
      if (u.delay > 0) { u.delay -= dt; continue; }
      c.visible = true;
      if (u.fly) {
        u.fly += dt;
        const k = Math.min(1, u.fly / 0.55);
        c.position.lerpVectors(u.from, camera.position, k * k);
        c.scale.setScalar(1 - k * 0.6);
        if (k >= 1 && c.parent) { chestScene.remove(c); if (!u.ticked) { u.ticked = true; sfx('pop'); } }
        continue;
      }
      if (!u.rest) {
        u.vy -= 14 * dt;
        c.position.x += u.vx * dt; c.position.y += u.vy * dt; c.position.z += u.vz * dt;
        c.rotation.x += u.spin * dt; c.rotation.y += u.spin * 0.6 * dt;
        if (c.position.y < 0.34 && u.vy < 0) {
          if (Math.abs(u.vy) > 2.2) { u.vy = -u.vy * 0.35; u.vx *= 0.6; u.vz *= 0.6; }
          else { u.rest = true; c.position.y = 0.33; c.rotation.set(Math.PI / 2, 0, Math.random() * 6); }
        }
        if (Math.hypot(c.position.x, c.position.z) > 3) { u.vx *= -0.5; u.vz *= -0.5; }
      } else if (!reduce) c.rotation.z += dt * 0.6;
    }
    if (c3.prize) {
      const p = c3.prize, k = Math.min(1, c3.t / 1.3);
      p.position.y = U.H + 0.2 + (1 - Math.pow(1 - k, 3)) * 0.95 + (reduce ? 0 : Math.sin(time * 2) * 0.06);
      p.rotation.y = reduce ? 0 : time * 1.2;
      p.scale.setScalar(0.25 + k * 0.75);
      p.userData.ring.material.opacity = 0.5 + Math.sin(time * 4) * 0.3;
      if (!reduce && Math.random() < dt * 4) emit(chestScene, 'sparkle', p.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 0.15);
    }
  }
  function openBurst() {
    const res = c3.res, U = c3.chest.userData;
    const fl = $('chestFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    sfx('win'); shake = reduce ? 0 : 0.25;
    emit(chestScene, 'sparkle', new THREE.Vector3(0, U.H + 0.4, 0), 1.6);
    emit(chestScene, 'confetti', new THREE.Vector3(0, U.H + 0.5, 0), 0.9);
    spawnCoins(Math.max(6, Math.min(28, Math.round(res.coins / 10))));
    if (res.item) { c3.prize = chestPrize(res.item); c3.prize.position.set(0, U.H, 0); chestScene.add(c3.prize); }
    if (!c3.shown) { c3.shown = true; showLoot(res); }
  }
  function showLoot(res) {   // a short line under the scene: how many coins, and what the prize is
    const loot = $('chestLoot'); loot.innerHTML = '';
    const coin = document.createElement('div'); coin.className = 'lootcoins';
    const ic = document.createElement('span'); ic.className = 'ic coin'; ic.setAttribute('aria-hidden', 'true');
    const n = document.createElement('b'); n.textContent = '+0'; const w = document.createElement('small'); w.textContent = 'coins';
    coin.append(ic, n, w); loot.appendChild(coin);
    countTo(n, res.coins, 1100, v => '+' + v);
    if (res.item) {
      const [slot, id] = res.item.split(':'); const it = AVATAR.find(slot, id);
      const d = document.createElement('div'); d.className = 'lootitem';
      const b = document.createElement('b'); b.textContent = it ? it.name : res.item;
      const sm = document.createElement('small'); sm.textContent = slot === 'decor' ? 'New thing for your house' : 'New ' + (SLOT_LABEL[slot] || 'item').toLowerCase() + ' for your wardrobe';
      d.append(b, sm); d.style.animationDelay = '.5s'; loot.appendChild(d);
    }
    $('chestTitle').textContent = res.item ? 'Treasure!' : 'Nice haul!';
  }
  function openChestUI() {
    if (!chest || chest.opened) return;
    $('result').classList.add('hidden');
    const ov = $('chest'), box = $('chestBox');
    ov.classList.remove('hidden', 'open');
    $('chestLoot').innerHTML = ''; $('chestErr').textContent = '';
    $('chestDone').classList.add('hidden');
    $('chestTitle').textContent = `${CHEST_NAME[chest.tier]} chest! Tap it to open.`;
    if (has3D && renderer) {
      ov.classList.add('three');
      if (!chestScene) buildChestScene();
      if (c3) { dropObj(c3.chest); c3.coins.forEach(c => c.parent && chestScene.remove(c)); if (c3.prize) dropObj(c3.prize); }
      const ch = makeChest(chest.tier); ch.position.y = 0.32; ch.rotation.y = 0; chestScene.add(ch);
      c3 = { chest: ch, coins: [], prize: null, phase: 'idle', t: 0, res: null, ready: false };
      chestPrev = activeScene; activeScene = chestScene;
      ov.onclick = e => { if (e.target.closest('button')) return; startOpen(); };
    } else {
      ov.classList.remove('three');
      box.className = 'box shake ' + chest.tier;
      box.onclick = startOpen; $('chestTitle').onclick = startOpen;
    }
    sfx('pop');
  }
  async function startOpen() {
    if (!chest || chest.opened || chest.opening) return;
    chest.opening = true;
    const three = !!(c3 && activeScene === chestScene);
    if (three) { c3.phase = 'jump'; c3.t = 0; }
    else $('chestBox').className = 'box jump ' + chest.tier;
    $('chestTitle').textContent = '…';
    sfx('jump');
    const wait = new Promise(r => setTimeout(r, reduce ? 50 : 1150));
    let res = null, err = null;
    try { res = B.mode === 'supabase' && chest.runId ? await B.openChest(chest.runId) : localChest(chest.tier); } catch (e) { err = e; }
    await wait;
    chest.opening = false;
    if (err) {
      if (/already open|no chest/i.test(err.message)) { const rr = rec(); rr.chests = (rr.chests || []).filter(c => c.run !== chest.runId); }
      if (three) { c3.phase = 'idle'; c3.chest.position.y = 0.32; c3.chest.rotation.y = 0; }
      $('chestErr').textContent = err.message; $('chestTitle').textContent = 'The chest is stuck.'; $('chestDone').textContent = 'Close'; $('chestDone').classList.remove('hidden');
      if (/already open|no chest|washed/i.test(err.message)) chest.opened = true;
      return;
    }
    chest.opened = true;
    const r = rec();
    r.coins = res.balance; r.owned = res.owned || r.owned;
    r.chests = (r.chests || []).filter(c => chest.local ? c !== chest.local : c.run !== chest.runId);
    if (three) { c3.res = res; c3.ready = true; const mine = c3; setTimeout(() => { if (c3 === mine && !mine.shown) { mine.shown = true; showLoot(res); } }, reduce ? 300 : 1400); }
    else {
      // no 3D on this computer: the lid flies up, a flash, then the loot shows one by one
      $('chest').classList.add('open');
      const fl = $('chestFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
      sfx('win');
      showLoot(res);
    }
    refreshAll();
    $('chestBtn').classList.add('hidden'); $('chestLater').classList.add('hidden');
    chest.item = res.item;
    setTimeout(() => { $('chestDone').textContent = res.item ? (res.item.startsWith('decor:') ? 'Collect and put it in my house' : 'Collect and try it on') : 'Collect'; $('chestDone').classList.remove('hidden'); $('chestDone').focus({ preventScroll: true }); }, reduce ? 0 : 1500);
  }
  function leaveChest() {
    $('chest').classList.add('hidden');
    $('chest').onclick = null;
    if (c3 && activeScene === chestScene) {
      c3.coins.forEach(c => { if (c.parent) { c.userData.fly = 0.0001; c.userData.from = c.position.clone(); c.userData.delay = 0; } });
      activeScene = chestPrev || mapScene;
      const old = c3; c3 = null;
      setTimeout(() => { if (old.chest.parent) dropObj(old.chest); old.coins.forEach(c => c.parent && chestScene.remove(c)); if (old.prize) dropObj(old.prize); }, 50);
    }
  }
  $('chestBtn').addEventListener('click', openChestUI);
  $('chestDone').addEventListener('click', e => {
    e.stopPropagation();
    const item = chest && chest.opened ? chest.item : null, from = chest && chest.from;
    leaveChest();
    if (item) { const slot = item.split(':')[0]; if (run) endRun(true); showMap(); chest = null; if (slot === 'decor') openHouse('decor'); else openWardrobe(TAB_FOR[slot] || 'shop', item); return; }
    if (from === 'inventory') { chest = null; openInventory('chests'); return; }
    $('result').classList.remove('hidden');
  });
  // ---------------- inventory: chests to open, trophies and everything collected ----------------
  const inv = { tab: 'chests' };
  const iconCache = {};
  function trophyIcon(id) {   // a small 3D picture of a trophy, made once
    if (iconCache['t:' + id] !== undefined) return iconCache['t:' + id];
    let url = null;
    if (has3D && renderer) { try { const g = HOUSE.buildTrophy(THREE, id); g.rotation.y = -0.35; g.position.y = -0.55; url = iconShot(g, { dist: 2.6, up: 0.3, size: 128 }); } catch (e) { url = null; } }
    return (iconCache['t:' + id] = url);
  }
  function chestIcon(tier) {
    if (iconCache['c:' + tier] !== undefined) return iconCache['c:' + tier];
    let url = null;
    if (has3D && renderer) { try { const g = makeChest(tier); g.rotation.y = -0.45; g.position.y = -0.55; url = iconShot(g, { dist: 4.4, up: 1.2, size: 128 }); } catch (e) { url = null; } }
    return (iconCache['c:' + tier] = url);
  }
  function decorIcon(id) {
    if (iconCache['d:' + id] !== undefined) return iconCache['d:' + id];
    let url = null;
    if (has3D && renderer) { try { const g = HOUSE.buildDecor(THREE, id); const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), k = 1.3 / Math.max(sz.x, sz.y, sz.z, 0.3); g.scale.setScalar(k); g.position.y = -sz.y * k / 2; g.rotation.y = -0.5; url = iconShot(g, { dist: 3.2, up: 0.9, size: 128 }); } catch (e) { url = null; } }
    return (iconCache['d:' + id] = url);
  }
  function picture(url, cls) {
    const d = document.createElement('div'); d.className = 'pic ' + (cls || '');
    if (url) d.style.backgroundImage = `url("${url}")`;
    return d;
  }
  const islandName = id => (ISL.find(x => x.id === id) || {}).name || 'All islands';
  function openInventory(tab) {
    if (run) return;
    inv.tab = tab || inv.tab;
    $('inventory').classList.remove('hidden');
    drawInventory();
    $('invClose').focus({ preventScroll: true });
  }
  function closeInventory() { $('inventory').classList.add('hidden'); }
  function drawInventory() {
    const r = rec(); if (!r) return;
    document.querySelectorAll('.invtabs button').forEach(b => { const on = b.dataset.tab === inv.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const body = $('invBody'); body.innerHTML = '';
    const chests = r.chests || [], tro = r.trophies || [];
    const all = HOUSE.trophyList();
    $('invSub').textContent = `${chests.length} chest${chests.length === 1 ? '' : 's'} to open · ${tro.length} of ${all.length} trophies · ${r.coins || 0} coins`;
    if (inv.tab === 'chests') {
      if (!chests.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No chests waiting. Finish an island to win one: more stars give a better chest.'; body.appendChild(p); return; }
      const grid = document.createElement('div'); grid.className = 'invgrid';
      chests.slice().sort((a, b) => b.t - a.t).forEach(c => {
        const card = document.createElement('div'); card.className = 'invcard chestcard ' + c.tier;
        const nm = document.createElement('strong'); nm.textContent = `${CHEST_NAME[c.tier]} chest`;
        const sm = document.createElement('small'); sm.textContent = `${islandName(c.i)}${c.t ? ' · ' + new Date(c.t).toLocaleDateString() : ''}`;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'next'; b.textContent = 'Open';
        b.addEventListener('click', () => { closeInventory(); chest = { runId: c.run, tier: c.tier, opened: false, from: 'inventory', local: c.local }; openChestUI(); });
        card.append(picture(chestIcon(c.tier), 'chestpic'), nm, sm, b);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    } else if (inv.tab === 'trophies') {
      const groups = ISL.map(i => ({ id: i.id, name: i.name })).concat([{ id: 'all', name: 'Big goals' }]);
      groups.forEach(gp => {
        const h = document.createElement('h4'); h.textContent = gp.name; body.appendChild(h);
        const grid = document.createElement('div'); grid.className = 'invgrid small';
        all.filter(t => t.island === gp.id).forEach(t => {
          const got = tro.includes(t.id);
          const card = document.createElement('div'); card.className = 'invcard trophycard' + (got ? '' : ' locked');
          const nm = document.createElement('strong'); nm.textContent = got ? t.name : HOUSE.KINDS[t.kind] ? HOUSE.KINDS[t.kind].name : t.name;
          const sm = document.createElement('small'); sm.textContent = got ? 'Won! Put it in your house.' : t.how;
          card.append(picture(trophyIcon(t.id), 'tpic'), nm, sm);
          card.title = t.how;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      });
    } else {
      const owned = r.owned || [], unlocked = r.unlocked || [];
      const p0 = document.createElement('p'); p0.className = 'muted'; p0.textContent = 'Things you won or bought. Free things are always yours too.'; body.appendChild(p0);
      const chars = AVATAR.SPECIES.filter(sp => !sp.unlock || unlocked.includes('species:' + sp.id));
      const h1 = document.createElement('h4'); h1.textContent = `Characters (${chars.length} of ${AVATAR.SPECIES.length})`; body.appendChild(h1);
      const row1 = document.createElement('div'); row1.className = 'wrow'; chars.forEach(sp => { const c = document.createElement('span'); c.className = 'wchip'; c.textContent = sp.name; row1.appendChild(c); }); body.appendChild(row1);
      const wear = owned.filter(k => !k.startsWith('decor:'));
      const h2 = document.createElement('h4'); h2.textContent = `Clothes and looks (${wear.length})`; body.appendChild(h2);
      const row2 = document.createElement('div'); row2.className = 'wrow';
      if (!wear.length) { const c = document.createElement('span'); c.className = 'muted'; c.textContent = 'None yet: open chests or visit the Shop in the Wardrobe.'; row2.appendChild(c); }
      wear.forEach(k => { const [slot, id] = k.split(':'); const it = AVATAR.find(slot, id); if (!it) return; const c = document.createElement('button'); c.type = 'button'; c.className = 'wchip'; c.textContent = it.name; const sm = document.createElement('small'); sm.textContent = SLOT_LABEL[slot]; c.appendChild(sm); c.addEventListener('click', () => { closeInventory(); openWardrobe(TAB_FOR[slot] || 'shop', k); }); row2.appendChild(c); });
      body.appendChild(row2);
      const h3 = document.createElement('h4'); h3.textContent = 'Things for your house'; body.appendChild(h3);
      const grid = document.createElement('div'); grid.className = 'invgrid small';
      HOUSE.DECOR.filter(d => !d.price || owned.includes('decor:' + d.id)).forEach(d => {
        const card = document.createElement('div'); card.className = 'invcard';
        const nm = document.createElement('strong'); nm.textContent = d.name;
        const sm = document.createElement('small'); sm.textContent = d.price ? 'Bought' : 'Free';
        card.append(picture(decorIcon(d.id), 'tpic'), nm, sm); grid.appendChild(card);
      });
      body.appendChild(grid);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'next'; b.textContent = 'Decorate my house';
      b.addEventListener('click', () => { closeInventory(); openHouse(); });
      const foot = document.createElement('div'); foot.className = 'pfoot'; foot.appendChild(b); body.appendChild(foot);
    }
  }
  document.querySelectorAll('.invtabs button').forEach(b => b.addEventListener('click', () => { inv.tab = b.dataset.tab; drawInventory(); }));
  $('invClose').addEventListener('click', closeInventory);
  $('invBtn').addEventListener('click', () => openInventory());
  $('inventory').addEventListener('keydown', e => { if (e.key === 'Escape') closeInventory(); });

  // trophies won in a game, shown on the result card
  function showTrophies(list) {
    const box = $('rtrophies'); box.innerHTML = '';
    box.classList.toggle('hidden', !list || !list.length);
    (list || []).forEach((id, i) => {
      const t = HOUSE.trophyInfo(id); if (!t) return;
      const row = document.createElement('div'); row.className = 'rtrophy'; row.style.animationDelay = (1.1 + i * 0.2) + 's';
      const tx = document.createElement('div'); const b = document.createElement('strong'); b.textContent = 'New trophy: ' + t.name; const sm = document.createElement('small'); sm.textContent = t.how;
      tx.append(b, sm); row.append(picture(trophyIcon(id), 'tpic'), tx); box.appendChild(row);
    });
  }
  // ---------------- my house: a room to decorate with trophies and things ----------------
  // The 3D room is only built when the house is opened, and freed again when it is closed.
  let houseScene = null, houseFloor = null, houseRing = null, houseMe = null, houseDot = null;
  const home = { layout: [], items: [], sel: -1, drag: null, tab: 'trophies', dirty: false, busy: false, to: null, keys: new Set(), step: 0, face: 0 };
  const ROOM = 4.6;
  function buildHouseScene() {
    houseScene = new THREE.Scene();
    houseScene.background = new THREE.Color(0xfff0d6);
    houseScene.add(new THREE.HemisphereLight(0xfffaf0, 0x8a6a48, 0.62));
    const sun = new THREE.DirectionalLight(0xfff0cf, 0.72);
    sun.position.set(5, 11, 7); sun.castShadow = quality.shadows; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    houseScene.add(sun); houseScene.add(sun.target); houseScene.userData.sun = sun;
    const fill = new THREE.DirectionalLight(0xffffff, 0.22); fill.position.set(-4, 5, 9); houseScene.add(fill);
    const room = new THREE.Group();
    // floor boards, walls, skirting, a window with the sea outside and a door
    for (let i = 0; i < 10; i++) room.add(mesh(new THREE.BoxGeometry(1, 0.1, 10), mat(i % 2 ? 0xb47843 : 0xa66b39, { flatShading: false, roughness: 0.8 }), -4.5 + i, -0.05, 0));
    const wallM = mat(0xf6d9a8, { flatShading: false, roughness: 0.9 }), wallS = mat(0xb5733b, { flatShading: false });
    room.add(mesh(new THREE.BoxGeometry(10.4, 3.6, 0.2), wallM, 0, 1.8, -5.1));
    room.add(mesh(new THREE.BoxGeometry(0.2, 3.6, 10.4), wallM, -5.1, 1.8, 0));
    room.add(mesh(new THREE.BoxGeometry(0.2, 3.6, 10.4), wallM, 5.1, 1.8, 0));
    room.add(mesh(new THREE.BoxGeometry(10.4, 0.25, 0.08), wallS, 0, 0.12, -4.98));
    room.add(mesh(new THREE.BoxGeometry(0.08, 0.25, 10.4), wallS, -4.98, 0.12, 0));
    room.add(mesh(new THREE.BoxGeometry(0.08, 0.25, 10.4), wallS, 4.98, 0.12, 0));
    // window: sky, sea and an island, in a wooden frame
    room.add(mesh(new THREE.BoxGeometry(3.2, 1.7, 0.05), mat(0x7fd8f0, { flatShading: false, emissive: 0x7fd8f0, emissiveIntensity: 0.4 }), -1.6, 2.1, -4.98));
    room.add(mesh(new THREE.BoxGeometry(3.2, 0.6, 0.06), mat(0x19c3c0, { flatShading: false, emissive: 0x19c3c0, emissiveIntensity: 0.3 }), -1.6, 1.55, -4.97));
    room.add(mesh(new THREE.SphereGeometry(0.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd98a, { flatShading: false, emissive: 0xffd98a, emissiveIntensity: 0.3 }), -1.0, 1.82, -4.95));
    [[3.4, 0.12, -1.6, 2.98], [3.4, 0.12, -1.6, 1.22], [0.12, 1.88, -3.24, 2.1], [0.12, 1.88, 0.04, 2.1], [0.08, 1.7, -1.6, 2.1]].forEach(([w, h, x, y]) => room.add(mesh(new THREE.BoxGeometry(w, h, 0.12), wallS, x, y, -4.94)));
    room.add(mesh(new THREE.BoxGeometry(0.1, 2.6, 1.5), mat(0x8a4f24, { flatShading: false }), 4.97, 1.3, 2.4));
    room.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0xffcf3a, { flatShading: false, metalness: 0.5 }), 4.9, 1.3, 1.85));
    // a little name sign over the window
    houseScene.add(bake(room));
    const lamp = new THREE.PointLight(0xffd9a0, 0.3, 14); lamp.position.set(0, 3.2, 0); houseScene.add(lamp);
    houseFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ visible: false }));
    houseFloor.rotation.x = -Math.PI / 2; houseScene.add(houseFloor);
    houseRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    houseRing.rotation.x = -Math.PI / 2; houseRing.position.y = 0.03; houseRing.visible = false; houseScene.add(houseRing);
    // you, standing in your room
    const me = buildExplorer(); me.position.set(-3.3, 0, 3.0); me.rotation.y = home.face = Math.PI - 0.6; me.userData.me = true; houseScene.add(me);
    houseMe = me; home.to = null; home.step = 0;
    { // how far from the walls the character must stay: the wall's inner face (skirting board) less half the character's width, whichever way it faces
      me.rotation.y = 0; me.updateMatrixWorld(true);
      const sz = new THREE.Box3().setFromObject(me).getSize(new THREE.Vector3());
      me.rotation.y = home.face;
      home.lim = 4.92 - Math.max(sz.x, sz.z) / 2 - 0.04;
    }
    // where you tapped to walk to
    houseDot = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    houseDot.rotation.x = -Math.PI / 2; houseDot.position.y = 0.03; houseDot.visible = false; houseScene.add(houseDot);
  }
  function makeThing(e) {
    const holder = new THREE.Group();
    const inner = e.k.startsWith('trophy:') ? HOUSE.buildTrophy(THREE, e.k.slice(7)) : HOUSE.buildDecor(THREE, e.k.slice(6));
    if (e.k.startsWith('trophy:')) inner.scale.setScalar(1.6);
    holder.add(inner);
    bake(inner);
    holder.position.set(e.x, 0, e.z); holder.rotation.y = e.r;
    const b = new THREE.Box3().setFromObject(inner), sz = b.getSize(new THREE.Vector3());
    holder.userData = { k: e.k, r: Math.max(0.45, Math.max(sz.x, sz.z) / 2), flat: sz.y < 0.1 };
    return holder;
  }
  function houseLayoutFromRecord() {
    const r = rec();
    const saved = r.house && r.house.length !== undefined ? r.house : HOUSE.defaultLayout();
    return HOUSE.cleanLayout(saved, r.trophies || [], r.owned || []);
  }
  function openHouse(tab) {
    if (run) return;
    if (houseOpen()) return;
    if (!$('wardrobe').classList.contains('hidden')) $('wardrobe').classList.add('hidden');
    $('inventory').classList.add('hidden'); $('progress').classList.add('hidden');
    if (!has3D || !renderer) { hudPop('Your house needs 3D, which this computer can\u2019t show.', 'bad'); return; }
    home.tab = tab || home.tab;
    home.layout = houseLayoutFromRecord(); home.sel = -1; home.dirty = false;
    if (!houseScene) buildHouseScene();
    home.items.forEach(o => dropObj(o)); home.items = [];
    home.layout.forEach(e => { const o = makeThing(e); houseScene.add(o); home.items.push(o); });
    $('house').classList.remove('hidden');
    $('journey').classList.add('hidden'); $('tags').classList.add('hidden');
    $('hErr').textContent = '';
    activeScene = houseScene;
    if (quality.shadows) renderer.shadowMap.needsUpdate = true;
    drawHouse();
  }
  function closeHouse(force) {
    if (home.dirty && !force) { $('hErr').textContent = 'You have changes that are not saved. Press Save my room, or Close again to leave them.'; home.dirty = false; return; }
    hideHouse();
    showMap();
  }
  const houseOpen = () => !$('house').classList.contains('hidden');
  function hideHouse() {
    if (home.dirty) saveRoom(true);   // leaving the room another way (wardrobe, a top button): keep the changes
    $('house').classList.add('hidden');
    $('tags').classList.remove('hidden');
    if (houseScene) { disposeScene(houseScene); houseScene = null; houseMe = houseDot = null; home.items = []; home.keys.clear(); }   // free the room until it is opened again
  }
  function select(i) {
    home.sel = i;
    const o = home.items[i];
    houseRing.visible = !!o;
    if (o) { houseRing.position.x = o.position.x; houseRing.position.z = o.position.z; houseRing.scale.setScalar(o.userData.r / 0.6); }
    const k = o && o.userData.k;
    $('hSel').classList.toggle('hidden', !o);
    if (o) $('hSelName').textContent = k.startsWith('trophy:') ? (HOUSE.trophyInfo(k.slice(7)) || {}).name : (HOUSE.findDecor(k.slice(6)) || {}).name;
  }
  function addThing(k) {
    // put it in the first free spot near the middle of the room
    let best = null;
    for (let ring = 0; ring < 9 && !best; ring++) for (let a = 0; a < 12 && !best; a++) {
      const x = ring ? Math.cos(a / 12 * Math.PI * 2) * ring * 0.6 : 0, z = ring ? Math.sin(a / 12 * Math.PI * 2) * ring * 0.6 : 0.5;
      if (Math.abs(x) > ROOM || Math.abs(z) > ROOM) continue;
      if (!home.items.some(o => !o.userData.flat && Math.hypot(o.position.x - x, o.position.z - z) < o.userData.r + 0.5)) best = [x, z];
    }
    const [x, z] = best || [0, 0];
    const e = { k, x: +x.toFixed(2), z: +z.toFixed(2), r: 0 };
    home.layout.push(e);
    const o = makeThing(e); houseScene.add(o); home.items.push(o);
    emit(houseScene, 'sparkle', new THREE.Vector3(x, 0.8, z), 0.5);
    sfx('pop'); home.dirty = true;
    if (quality.shadows) renderer.shadowMap.needsUpdate = true;
    select(home.items.length - 1); drawHouse();
  }
  function drawHouse() {
    const r = rec(), placed = new Set(home.layout.map(e => e.k)), count = {};
    home.layout.forEach(e => { count[e.k] = (count[e.k] || 0) + 1; });
    document.querySelectorAll('.htabs button').forEach(b => { const on = b.dataset.tab === home.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    $('hCount').textContent = `${(r.trophies || []).length} trophies`;
    const body = $('hBody'); body.innerHTML = '';
    if (home.tab === 'trophies') {
      const mine = HOUSE.trophyList().filter(t => (r.trophies || []).includes(t.id));
      if (!mine.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No trophies yet. Win them on the islands: finish an island, win a gold time, keep all your lives, get all 25 right, or ace the bonus round.'; body.appendChild(p); return; }
      const grid = document.createElement('div'); grid.className = 'invgrid small';
      mine.forEach(t => {
        const k = 'trophy:' + t.id, here = placed.has(k);
        const b = document.createElement('button'); b.type = 'button'; b.className = 'invcard pickcard' + (here ? ' placed' : '');
        const nm = document.createElement('strong'); nm.textContent = t.name; const sm = document.createElement('small'); sm.textContent = here ? 'In your room' : 'Tap to add';
        b.append(picture(trophyIcon(t.id), 'tpic'), nm, sm);
        b.addEventListener('click', () => { if (here) select(home.items.findIndex(o => o.userData.k === k)); else addThing(k); });
        grid.appendChild(b);
      });
      body.appendChild(grid);
    } else {
      const grid = document.createElement('div'); grid.className = 'invgrid small';
      HOUSE.DECOR.forEach(d => {
        const k = 'decor:' + d.id, mineD = !d.price || (r.owned || []).includes(k), full = (count[k] || 0) >= 6;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'invcard pickcard' + (mineD ? '' : ' locked');
        const nm = document.createElement('strong'); nm.textContent = d.name; const sm = document.createElement('small');
        sm.textContent = !mineD ? `${d.price} coins in the Shop` : full ? 'That is 6 already' : count[k] ? `${count[k]} in your room · tap to add` : 'Tap to add';
        b.append(picture(decorIcon(d.id), 'tpic'), nm, sm);
        b.disabled = mineD && full;
        b.addEventListener('click', () => { if (!mineD) { $('hErr').textContent = `Buy the ${d.name} in the Shop first, or find one in a chest.`; return; } $('hErr').textContent = ''; addThing(k); });
        grid.appendChild(b);
      });
      body.appendChild(grid);
    }
  }
  // tap to pick, drag to move (on the floor, inside the walls)
  const _hp = has3D ? new THREE.Vector2() : null;
  function housePointer(e) { const rc = renderer.domElement.getBoundingClientRect(); _hp.set(((e.clientX - rc.left) / (rc.width || 1)) * 2 - 1, -((e.clientY - rc.top) / (rc.height || 1)) * 2 + 1); raycaster.setFromCamera(_hp, camera); }
  function houseDown(e) {
    if (!houseScene || activeScene !== houseScene) return;
    housePointer(e);
    let hit = -1, best = 1e9;
    home.items.forEach((o, i) => { const h = raycaster.intersectObject(o, true)[0]; if (h && h.distance < best) { best = h.distance; hit = i; } });
    select(hit);
    const f = raycaster.intersectObject(houseFloor)[0];
    if (hit >= 0) { const o = home.items[hit]; home.drag = { i: hit, dx: f ? o.position.x - f.point.x : 0, dz: f ? o.position.z - f.point.z : 0, moved: false, at: f && o.userData.flat ? f.point.clone() : null }; }
    else if (f && houseMe) walkTo(f.point);   // tapped the floor: walk there
  }
  // walking around the room: tap the floor, or use the arrow keys / WASD
  const WALK_KEYS = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  addEventListener('keydown', e => {
    if (!houseScene || activeScene !== houseScene || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(); if (!WALK_KEYS[k]) return;
    e.preventDefault(); home.keys.add(k); home.to = null; if (houseDot) houseDot.visible = false;
  });
  addEventListener('keyup', e => home.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => home.keys.clear());
  function houseWalk(dt, time) {
    const me = houseMe; if (!me) return;
    let dx = 0, dz = 0;
    home.keys.forEach(k => { dx += WALK_KEYS[k][0]; dz += WALK_KEYS[k][1]; });
    if (!dx && !dz && home.to) {
      dx = home.to.x - me.position.x; dz = home.to.z - me.position.z;
      if (Math.hypot(dx, dz) < 0.12) { home.to = null; houseDot.visible = false; dx = dz = 0; }
    }
    const len = Math.hypot(dx, dz), body = me.userData.body, arms = me.userData.arms || [];
    if (len > 0) {
      const sp = Math.min(2.8 * dt, home.to && !home.keys.size ? len : 9), ux = dx / len, uz = dz / len;
      const ox = me.position.x, oz = me.position.z;
      const L = home.lim || 4.3;   // never into the walls
      me.position.x = Math.max(-L, Math.min(L, ox + ux * sp));
      me.position.z = Math.max(-L, Math.min(L, oz + uz * sp));
      // step around furniture and trophies instead of walking through them
      home.items.forEach(o => {
        if (o.userData.flat) return;
        const rx = me.position.x - o.position.x, rz = me.position.z - o.position.z, d = Math.hypot(rx, rz), min = o.userData.r + 0.3;
        if (d < min) { const k = d > 1e-4 ? min / d : 0; me.position.x = o.position.x + rx * k; me.position.z = o.position.z + (d > 1e-4 ? rz * k : min); }
      });
      me.position.x = Math.max(-L, Math.min(L, me.position.x)); me.position.z = Math.max(-L, Math.min(L, me.position.z));   // stepping round something never pushes you into a wall
      if (home.to && Math.hypot(me.position.x - ox, me.position.z - oz) < sp * 0.2) { home.to = null; houseDot.visible = false; }   // blocked: stop there
      // turn to face the way you walk (the character's front is -z)
      const want = Math.atan2(-ux, -uz);
      let diff = want - home.face; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      home.face += diff * Math.min(1, dt * 12); me.rotation.y = home.face;
      home.step += dt * 11;
      if (!reduce) { body.position.y = Math.abs(Math.sin(home.step)) * 0.09; body.rotation.z = Math.sin(home.step) * 0.06; }
      arms.forEach(([a, sx]) => { a.rotation.x = reduce ? 0 : Math.sin(home.step) * 0.7 * sx; a.rotation.z = sx * 0.2; });
      if (quality.shadows) renderer.shadowMap.needsUpdate = true;
    } else if (body.position.y || body.rotation.z) {   // stand still again
      body.position.y *= 0.7; body.rotation.z *= 0.7; if (body.position.y < 0.002) { body.position.y = 0; body.rotation.z = 0; }
      arms.forEach(([a, sx]) => { a.rotation.x *= 0.7; });
      if (quality.shadows) renderer.shadowMap.needsUpdate = true;
    }
    if (houseDot && houseDot.visible && !reduce) houseDot.scale.setScalar(1 + Math.sin(time * 6) * 0.12);
  }
  function houseMove(e) {
    if (!home.drag || activeScene !== houseScene) return;
    housePointer(e);
    const f = raycaster.intersectObject(houseFloor)[0]; if (!f) return;
    const o = home.items[home.drag.i], e2 = home.layout[home.drag.i];
    o.position.x = e2.x = +Math.max(-ROOM, Math.min(ROOM, f.point.x + home.drag.dx)).toFixed(2);
    o.position.z = e2.z = +Math.max(-ROOM, Math.min(ROOM, f.point.z + home.drag.dz)).toFixed(2);
    houseRing.position.x = o.position.x; houseRing.position.z = o.position.z;
    home.drag.moved = true; home.dirty = true;
  }
  function houseUp() {
    const d = home.drag; home.drag = null;
    if (d && d.moved && quality.shadows) renderer.shadowMap.needsUpdate = true;
    if (d && !d.moved && d.at && houseMe) walkTo(d.at);   // tapped a rug: walk onto it
  }
  function walkTo(p) {
    const W2 = home.lim || 4.3;
    home.to = new THREE.Vector3(Math.max(-W2, Math.min(W2, p.x)), 0, Math.max(-W2, Math.min(W2, p.z)));
    houseDot.position.x = home.to.x; houseDot.position.z = home.to.z; houseDot.visible = true;
  }
  function houseFrame(dt, time) {   // called from the main loop
    const W = stageSize.w, H = stageSize.h, box = document.querySelector('.hpanel');
    const r = box ? box.getBoundingClientRect() : { width: 0, height: 0 };
    const wide = sidePanel(W, H);
    camera.setViewOffset(W, H, wide ? Math.min(r.width + 28, W * 0.6) / 2 : 0, wide ? 0 : (H - Math.max(H * 0.3, H - r.height)) / 2, W, H);
    const far = wide ? 1 : Math.min(2.2, Math.max(1, 0.95 / camera.aspect));
    camera.position.set(0, 8.6 * far, 9.4 * far); camera.lookAt(0, 0.3, -0.4);
    if (houseRing.visible && !reduce) houseRing.material.opacity = 0.6 + Math.sin(time * 5) * 0.3;
    houseWalk(dt, time);
  }
  $('hTurn').addEventListener('click', () => { const o = home.items[home.sel]; if (!o) return; const e = home.layout[home.sel]; e.r = +(((e.r + Math.PI / 4) % (Math.PI * 2))).toFixed(2); o.rotation.y = e.r; home.dirty = true; if (quality.shadows) renderer.shadowMap.needsUpdate = true; sfx('pop'); });
  $('hRemove').addEventListener('click', () => { const i = home.sel; if (i < 0) return; dropObj(home.items[i]); home.items.splice(i, 1); home.layout.splice(i, 1); home.dirty = true; select(-1); drawHouse(); if (quality.shadows) renderer.shadowMap.needsUpdate = true; });
  document.querySelectorAll('.htabs button').forEach(b => b.addEventListener('click', () => { home.tab = b.dataset.tab; drawHouse(); }));
  $('hClose').addEventListener('click', () => closeHouse(false));
  async function saveRoom(quiet) {
    if (home.busy) return;
    const r = rec(), layout = HOUSE.cleanLayout(home.layout, r.trophies || [], r.owned || []);
    home.busy = true; $('hSave').disabled = true; $('hErr').textContent = '';
    r.house = layout; home.dirty = false;
    try {
      if (B.mode === 'supabase') await B.saveHouse(layout);
      hudPop('Room saved!', 'good');
      if (!quiet) { sfx('win'); if (houseScene) emit(houseScene, 'confetti', new THREE.Vector3(0, 3, 0), 0.6); }
    } catch (e) { if (quiet) hudPop('Your room could not be saved: ' + e.message, 'bad'); else { $('hErr').textContent = e.message; home.dirty = true; } }
    home.busy = false; $('hSave').disabled = false;
  }
  $('hSave').addEventListener('click', () => saveRoom(false));
  $('houseBtn').addEventListener('click', () => openHouse());
  // full screen button (hidden where the browser can't do it)
  (function () {
    const fs = $('fsBtn'), de = document.documentElement;
    if (!fs) return;
    if (!(de.requestFullscreen || de.webkitRequestFullscreen)) { fs.classList.add('hidden'); return; }
    const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    const label = () => { const t = isFull() ? 'Leave full screen' : 'Full screen'; fs.title = t; fs.setAttribute('aria-label', t); fs.classList.toggle('on', isFull()); };
    fs.addEventListener('click', () => {
      try {
        if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else { const r = (de.requestFullscreen || de.webkitRequestFullscreen).call(de); if (r && r.catch) r.catch(() => {}); }
      } catch (e) {}
    });
    document.addEventListener('fullscreenchange', label); document.addEventListener('webkitfullscreenchange', label);
    label();
  })();

  // ---------------- start ----------------
  if (has3D) {
    try { initGL(); $('loadNote').textContent = 'Islands ready.'; }
    catch (e) { $('loadNote').textContent = 'The 3D view could not start on this computer, but you can still play.'; }
  } else {
    $('loadNote').textContent = 'The 3D view could not load, but you can still play.';
  }
  if (B.mode === 'preview') {
    showForm('previewBox');
  } else {
    const welcomeBack = () => {
      if (!sid) return;
      let wasPlaying = false; try { wasPlaying = sessionStorage.getItem('mi-playing') === '1'; sessionStorage.removeItem('mi-playing'); } catch (e) { /* ignore */ }
      if (wasPlaying) setTimeout(() => notice('Welcome back! Your last game was not finished, so it was not saved. Pick an island to play again.'), 600);
    };
    if (B.hasStoredSession()) {
      // already signed in in this tab: no sign-in screen at all, the map shows while the record loads
      $('login').classList.add('hidden');
      const kept = keptRecord();
      if (kept && kept.sid) enterGame(kept);   // show the last copy straight away; the fresh one replaces it in a moment
      B.session()
        .then(s => { if (!s) throw new Error('signed out'); return afterSignIn(); })
        .then(welcomeBack)
        .catch(() => { if (sid) logOut(); else { $('login').classList.remove('hidden'); showForm('signinForm'); } });
    } else showForm('signinForm');
  }
}

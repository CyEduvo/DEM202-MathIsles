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
    const r = await B.myRecord();
    if (!r) { showForm('joinForm'); $('loginErr').textContent = 'One more step: join your class with the class code.'; return; }
    enterGame(r);
  }
  function enterGame(r) {
    me = r; sid = r.sid;
    ['signinPw', 'upPw', 'upPw2'].forEach(id => { $(id).value = ''; });
    $('login').classList.add('hidden');
    $('bar').classList.remove('hidden');
    musicOnGesture();
    showMap();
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
  $('previewGo').addEventListener('click', () => enterGame({ sid: 'PREVIEW', name: 'Guest', islands: {}, topics: {}, kinds: {}, history: [], hints: 0, points: 0, updated: 0 }));

  async function logOut() {
    endRun(true);
    try { await B.signOut(); } catch (e) { /* signed out locally anyway */ }
    sid = null; me = null; pending = null;
    $('bar').classList.add('hidden'); $('journey').classList.add('hidden'); $('tags').innerHTML = '';
    $('progress').classList.add('hidden');
    $('login').classList.remove('hidden');
    $('signinId').value = '';
    showForm(B.mode === 'preview' ? 'previewBox' : 'signinForm');
  }
  $('logoutBtn').addEventListener('click', logOut);

  // ---------------- music (the on/off choice lasts for this visit only) ----------------
  let musicWanted = true;
  const M = window.IslandMusic;
  function musicLabel() { document.querySelectorAll('.musicBtn').forEach(b => { b.textContent = musicWanted ? 'Music: on' : 'Music: off'; b.setAttribute('aria-pressed', String(musicWanted)); }); }
  function musicOnGesture() { if (M && musicWanted) M.start(); }
  document.querySelectorAll('.musicBtn').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    musicWanted = !musicWanted;
    if (M) { if (musicWanted) M.start(); else M.stop(); }
    musicLabel();
  }));
  if (!M || !M.supported) document.querySelectorAll('.musicBtn').forEach(b => b.classList.add('hidden'));
  musicLabel();
  const sfx = k => { if (M && musicWanted) M.sfx(k); };

  // ---------------- HUD and journey list ----------------
  const starHTML = (n, max = 3) => '★'.repeat(n) + '<i>' + '★'.repeat(max - n) + '</i>';
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  function countTo(el, to) { // the number rolls up instead of jumping
    const from = +el.dataset.v || 0; el.dataset.v = to;
    if (reduce || from === to || from > to) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 700;
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    el.parentElement.classList.remove('bump'); void el.parentElement.offsetWidth; el.parentElement.classList.add('bump');
  }
  function refreshAll() {
    if (!sid) return;
    const r = rec();
    $('who').textContent = r.name + ' · ' + sid;
    $('starCount').textContent = totalStars(r) + ' / ' + ISL.length * 3;
    countTo($('pointCount'), r.points || 0);
    $('jlist').innerHTML = ISL.map((isl, i) => {
      const s = (r.islands[isl.id] || {}).stars || 0;
      return `<button class="row" data-i="${i}" style="--tc:${isl.mixed ? '#e2412f' : hex(isl.color)}"><span class="dot">${isl.mixed ? 'Ex' : i + 1}</span><span class="t"><strong>${isl.name}</strong><small>${isl.topic}</small></span><span class="stars">${starHTML(s)}</span></button>`;
    }).join('');
    buildTags();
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
        const m = o.material, key = `${m.flatShading ? 1 : 0}|${m.roughness.toFixed(2)}|${m.metalness.toFixed(2)}`;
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
      const merged = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: m.flatShading, roughness: m.roughness, metalness: m.metalness }));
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
    const m = new THREE.MeshStandardMaterial({ color: 0x12c6d6, roughness: 0.25, metalness: 0.05, flatShading: true, transparent: true, opacity: 0.78 });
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
    const rocks = new THREE.Group();
    for (let i = 0; i < 12; i++) { // rocks with surf around them
      const a = Math.random() * Math.PI * 2, r = 25 + Math.random() * 14;
      const rock = mesh(new THREE.DodecahedronGeometry(0.8 + Math.random() * 0.8, 0), mat(0x8a7466));
      rock.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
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

  // ---------- the explorer: an original round beach hero ----------
  function buildExplorer() {
    const g = new THREE.Group();
    const body = new THREE.Group();
    body.add(mesh(new THREE.SphereGeometry(0.42, 14, 12), mat(0xff6b4a, { flatShading: false }), 0, 0.82, 0)); // aloha shirt
    for (let i = 0; i < 6; i++) body.add(mesh(new THREE.SphereGeometry(0.06, 6, 5), mat(0xffe14d), Math.cos(i) * 0.36, 0.75 + (i % 3) * 0.13, -Math.abs(Math.sin(i)) * 0.25 - 0.18)); // shirt flowers
    body.add(mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.3, 12), mat(0x2b6fd6), 0, 0.5, 0)); // shorts
    const lei = mesh(new THREE.TorusGeometry(0.33, 0.07, 6, 16), mat(0xff4f8b), 0, 1.13, 0); lei.rotation.x = Math.PI / 2; body.add(lei);
    const head = mesh(new THREE.SphereGeometry(0.4, 16, 14), mat(0xe9a877, { flatShading: false }), 0, 1.5, 0);
    body.add(head);
    for (const x of [-0.14, 0.14]) {
      body.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xffffff, { flatShading: false }), x, 1.56, -0.33));
      body.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x10253a), x, 1.56, -0.43));
    }
    const band = mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 18), mat(0x2fbf4a), 0, 1.72, 0); band.rotation.x = Math.PI / 2; body.add(band);
    const tail = mesh(new THREE.BoxGeometry(0.1, 0.06, 0.4), mat(0x2fbf4a), 0, 1.68, 0.45); tail.rotation.x = 0.5; body.add(tail);
    body.add(mesh(new THREE.BoxGeometry(0.42, 0.5, 0.24), mat(0xf2c14e), 0, 0.88, 0.42)); // backpack
    for (const x of [-0.17, 0.17]) {
      body.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 6), mat(0xe9a877), x, 0.25, 0));
      body.add(mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), mat(0xe2412f), x, 0.08, -0.06)); // big sneakers
    }
    const arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.4, 1.0, 0);
      const up = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 6), mat(0xe9a877)); up.position.y = -0.2; arm.add(up);
      arm.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xe9a877), 0, -0.42, 0));
      arm.rotation.z = sx * 0.35;
      arm.userData.dyn = true;
      body.add(arm); arms.push([arm, sx]);
    }
    bake(body);
    g.add(body);
    g.userData.body = body;
    g.userData.arms = arms;
    return g;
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
    const n = run.qs.length;
    const len = (n + 3) * ROW + 20;
    makeSea(runScene, Math.max(160, len * 1.4), 0, -len / 2);
    const fxStart = fx.length;
    const decor = new THREE.Group();
    cliffWall(runScene, -1, 4, -len + 6, decor);
    cliffWall(runScene, 1, 4, -len + 6, decor);
    waterfall(runScene, -1, -ROW * 3);
    waterfall(runScene, 1, -ROW * 7.5);
    // wooden pier to start from
    decor.add(mesh(new THREE.BoxGeometry(4.4, 0.35, 3.4), mat(0xb5733b), 0, 0.3, 0.6));
    for (let k = -2; k <= 2; k++) decor.add(mesh(new THREE.BoxGeometry(4.4, 0.06, 0.08), mat(0x7a4720), 0, 0.5, 0.6 + k * 0.65));
    for (const x of [-2, 2]) for (const z of [-0.9, 2.1]) decor.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 6), mat(0x7a4720), x, 0.2, z));
    decor.add(torch(-1.9, -0.8, 0.45)); decor.add(torch(1.9, -0.8, 0.45));
    runScene.add(bake(decor));
    // the goal beach
    const goal = new THREE.Group();
    goal.add(mesh(new THREE.CylinderGeometry(5.5, 6.2, 0.8, 12), mat(0xffe2a8), 0, 0, 0));
    goal.add(hut(-2.6, -1.8, 0.4)); goal.add(palm(2.8, -1.6, 1.2, 0.4)); goal.add(palm(-4, 1.2, 1, 0.4));
    goal.add(torch(-1.4, 1.6, 0.4)); goal.add(torch(1.4, 1.6, 0.4)); goal.add(flowerBush(3.2, 1.4, 0.4));
    goal.add(surfboard(0.8, -2.6, isl.mixed ? 0xffcf3a : isl.color, 0.4));
    goal.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), mat(0x3b3b3b), 0, 1.9, -2.4));
    goal.add(mesh(new THREE.BoxGeometry(1.3, 0.8, 0.05), mat(isl.mixed ? 0xffcf3a : isl.color), 0.68, 3, -2.4));
    const trophy = shellMesh(); trophy.scale.setScalar(1.8); trophy.position.set(0, 1.4, 0.2); goal.add(trophy);
    trophy.userData.dyn = true;
    fx.push({ obj: trophy, kind: 'spin', phase: 0 });
    bake(goal);
    goal.position.set(0, 0, -(n + 1) * ROW - 3.5);
    runScene.add(goal);
    foam(6.4, 0, goal.position.z, runScene);
    runGoal = goal;
    addGulls(runScene, 3);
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
    const z = -(qi + 1) * ROW;
    stonesNow = q.opts.map((o, k) => {
      const g = new THREE.Group();
      const s = mesh(new THREE.CylinderGeometry(1.15, 1.4, 2.6, 8), mat(0x6e5a54));
      s.position.y = -0.95; g.add(s);
      const top = mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.12, 8), mat(OPT_HEX[k], { emissive: OPT_HEX[k], emissiveIntensity: 0.2 }));
      top.position.y = 0.38; g.add(top);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = -0.3; g.add(ring);
      const sp = labelSprite(o.t, OPT_COL[k], LETTERS[k]);
      sp.position.set(0, 1.9, 0); g.add(sp);
      g.position.set(stoneX(k, q.opts.length), -2.6, z);
      g.traverse(c => { c.userData.k = k; });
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
    dizzy: { shape: 'star', cols: [0xffd23f], n: 0 }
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

  // ---------------- the crocodile: a friendly cartoon croc that only snaps ----------------
  function buildCroc() {
    const g = new THREE.Group();                     // faces +z, towards the camera
    const green = mat(0x4cbb47, { flatShading: false }), dark = mat(0x2f8f3a), belly = mat(0xe6f2a2, { flatShading: false });
    const white = mat(0xffffff, { flatShading: false }), pink = mat(0xff8fa3, { flatShading: false }), black = mat(0x10253a);
    // body and tail
    const body = mesh(new THREE.SphereGeometry(0.9, 16, 12), green); body.scale.set(1.05, 0.7, 1.7); body.position.set(0, -0.25, -1.55); g.add(body);
    const bel = mesh(new THREE.SphereGeometry(0.85, 16, 12), belly); bel.scale.set(0.95, 0.5, 1.55); bel.position.set(0, -0.45, -1.5); g.add(bel);
    for (let i = 0; i < 5; i++) for (const sx of [-0.28, 0.28]) { const sc = mesh(new THREE.ConeGeometry(0.11, 0.24, 4), dark); sc.position.set(sx, 0.32 - i * 0.02, -0.9 - i * 0.38); g.add(sc); }
    const tail = [];
    let tz = -3.0;
    for (let i = 0; i < 4; i++) { const seg = new THREE.Group(); seg.position.set(0, -0.25, tz); const sm = mesh(new THREE.SphereGeometry(0.42 - i * 0.08, 12, 10), green); sm.scale.set(1, 0.7, 1.6); seg.add(sm); g.add(seg); tail.push(seg); tz -= 0.55 - i * 0.05; }
    // head: upper and lower jaws that hinge at the back
    const upper = new THREE.Group(); upper.position.set(0, 0.05, -0.55); g.add(upper);
    const snout = mesh(new THREE.SphereGeometry(0.62, 16, 12), green); snout.scale.set(1, 0.42, 1.75); snout.position.set(0, 0.12, 0.95); upper.add(snout);
    const roof = mesh(new THREE.SphereGeometry(0.56, 16, 12), pink); roof.scale.set(0.92, 0.2, 1.65); roof.position.set(0, 0.0, 0.95); upper.add(roof);
    for (const sx of [-0.33, 0.33]) {
      upper.add(mesh(new THREE.SphereGeometry(0.27, 14, 12), green, sx, 0.42, 0.1));             // eye bump
      upper.add(mesh(new THREE.SphereGeometry(0.2, 14, 12), white, sx, 0.5, 0.2));
      const pupil = mesh(new THREE.BoxGeometry(0.05, 0.17, 0.04), black); pupil.position.set(sx, 0.52, 0.39); upper.add(pupil);
      const lid = mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), dark); lid.position.set(sx, 0.52, 0.2); lid.rotation.x = 0.5; upper.add(lid);
      upper.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), dark, sx * 0.45, 0.33, 1.95));          // nostril
    }
    for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) { const tooth = mesh(new THREE.ConeGeometry(0.06, 0.2, 5), white, sx * (0.5 - i * 0.02), -0.12, 0.35 + i * 0.25); tooth.rotation.x = Math.PI; upper.add(tooth); }
    const lower = new THREE.Group(); lower.position.set(0, -0.05, -0.55); g.add(lower);
    const jaw = mesh(new THREE.SphereGeometry(0.58, 16, 12), green); jaw.scale.set(0.95, 0.32, 1.7); jaw.position.set(0, -0.12, 0.92); lower.add(jaw);
    const tongue = mesh(new THREE.SphereGeometry(0.45, 14, 10), pink); tongue.scale.set(0.8, 0.15, 1.4); tongue.position.set(0, 0.02, 0.85); lower.add(tongue);
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) lower.add(mesh(new THREE.ConeGeometry(0.055, 0.18, 5), white, sx * (0.47 - i * 0.02), 0.1, 0.45 + i * 0.26));
    bake(upper); bake(lower);
    upper.userData.dyn = lower.userData.dyn = true; tail.forEach(t => { t.userData.dyn = true; });
    bake(g);
    g.userData = { upper, lower, tail };
    g.scale.setScalar(0.95);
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
  function jumpFish(scene, x, z) {
    const f = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(0xff8a3d, { flatShading: false })); b.scale.set(0.6, 0.8, 1.6); f.add(b);
    const t = mesh(new THREE.ConeGeometry(0.25, 0.4, 4), mat(0xffb238)); t.rotation.x = -Math.PI / 2; t.position.z = -0.6; f.add(t);
    f.position.set(x, -0.5, z); scene.add(f);
    ripple(scene, f.position, 0.4); sfxSoft();
    const dir = Math.random() < 0.5 ? 1 : -1;
    tween(1.1, k => { f.position.y = -0.5 + Math.sin(Math.PI * k) * 2.4; f.position.x = x + dir * k * 2; f.rotation.z = -dir * (k - 0.5) * 2.4; f.rotation.y = dir * Math.PI / 2; }, () => { emit(scene, 'splash', f.position, 0.3); ripple(scene, f.position, 0.4); scene.remove(f); });
  }
  function sfxSoft() { /* fish splashes stay silent so the music is not busy */ }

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
    [mapScene, runScene].forEach(sc => { if (sc && sc.userData.sun) sc.userData.sun.castShadow = quality.shadows; });
    renderer.shadowMap.needsUpdate = true;
    perf.settle = 1.5;            // ignore the frames right after a change
    graphicsLabel();
  }
  function graphicsLabel() {
    document.querySelectorAll('.gfxBtn').forEach(b => { b.textContent = 'Graphics: ' + (qAuto ? 'Auto' : quality.name); b.title = qAuto ? `Picks itself (now ${quality.name})` : ''; });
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
    if (fpsBox) fpsBox.textContent = `${Math.round(fps)} fps · ${quality.name} · ${renderer.info.render.calls} draws`;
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
    renderer.domElement.addEventListener('mousemove', e => { setPointer(e); hoverDirty = true; });   // checked once per frame
    graphicsLabel();
    requestAnimationFrame(loop);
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
      const hit = raycaster.intersectObjects(islandMeshes, true)[0];
      if (hit) startRun(hit.object.userData.index);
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
      if (activeScene === mapScene) { raycaster.setFromCamera(pointer, camera); renderer.domElement.style.cursor = raycaster.intersectObjects(islandMeshes, true)[0] ? 'pointer' : ''; }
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
      else if (f.kind === 'splash') { o.scale.setScalar(0.8 + Math.abs(Math.sin(time * 4 + ph)) * 0.6); }
      else if (f.kind === 'gull') {
        const u = o.userData, a = time * u.speed + u.phase;
        const cz = o.parent === runScene && explorer ? explorer.position.z - 8 : (u.cz || 0);
        o.position.set(Math.cos(a) * u.r, u.h + Math.sin(time + u.phase) * 0.5, cz + Math.sin(a) * u.r);
        o.rotation.y = -a;
        u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(time * 6 + u.phase) * 0.5); });
      }
    }
    if (activeScene === mapScene) {
      if (!reduce) mapAngle += dt * 0.04;
      camera.position.set(Math.cos(mapAngle) * 38, 24, Math.sin(mapAngle) * 38);
      camera.lookAt(0, 1, 0);
      islandMeshes.forEach((g, i) => { const f = g.userData.flag; if (f && !reduce) f.rotation.y = Math.sin(time * 3 + i) * 0.25; });
      mapScene.children.forEach(c => { if (c.userData.cloud) { const a = Math.atan2(c.position.z, c.position.x) + c.userData.cloud * dt; const r = Math.hypot(c.position.x, c.position.z); c.position.x = Math.cos(a) * r; c.position.z = Math.sin(a) * r; } });
      placeTags();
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
      if (fishClock <= 0) { fishClock = 6 + Math.random() * 6; jumpFish(runScene, (Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 1.5), explorer.position.z - 6 - Math.random() * 8); }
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
    box.innerHTML = '';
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
    placeTags();
  }
  const v3 = has3D ? new THREE.Vector3() : null;
  function placeTags() {
    const tags = $('tags').children;
    if (!tags.length) return;
    const w = stageSize.w, h = stageSize.h;
    ISL.forEach((isl, i) => {
      const el = tags[i]; if (!el) return;
      v3.copy(tagPos[i]); v3.y += islandMeshes[i].position.y;
      v3.project(camera);
      const behind = v3.z > 1;
      el.style.display = behind ? 'none' : '';
      el.style.transform = `translate3d(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px,0) translate(-50%,-100%)`;   // moves on the compositor, no layout
      el.style.zIndex = String(Math.round((1 - v3.z) * 1000));
    });
  }

  // ---------------- views ----------------
  function showMap() {
    $('journey').classList.remove('hidden');
    $('mapBtn').classList.add('hidden');
    ['qcard', 'answers', 'feedback', 'result', 'intro'].forEach(id => $(id).classList.add('hidden'));
    if (has3D) { activeScene = mapScene; buildTags(); }
    refreshAll();
  }
  function hudPop(text, cls) { // a word that floats up from the top bar
    const d = document.createElement('div'); d.className = 'hudpop ' + (cls || ''); d.textContent = text;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
  }

  // ---------------- a game on one island ----------------
  let run = null, pending = null;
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
    wipe(() => startRunNow(i));
  }
  // remembers for this tab only that a game is under way, so a reload can explain the lost game
  const playing = on => { try { if (on) sessionStorage.setItem('mi-playing', '1'); else sessionStorage.removeItem('mi-playing'); } catch (e) { /* ignore */ } };
  function notice(text) {
    const d = document.createElement('div'); d.className = 'notice'; d.setAttribute('role', 'status'); d.textContent = text;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = 'OK'; x.className = 'next'; x.addEventListener('click', () => d.remove());
    d.appendChild(x); document.body.appendChild(d); setTimeout(() => d.remove(), 9000);
  }
  function startRunNow(i) {
    if (!sid) return;
    playing(true);
    const isl = ISL[i];
    const n = isl.mixed ? 15 : 10;
    run = { i, isl, qs: DEM.buildRun(isl, n), qi: 0, right: 0, streak: 0, best: 0, points: 0, state: 'intro' };
    $('journey').classList.add('hidden'); $('tags').innerHTML = '';
    $('mapBtn').classList.remove('hidden');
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
    $('introCount').textContent = `${n} questions, from easy to hard`;
    const intro = $('intro');
    intro.classList.remove('hidden', 'out');
    sfx('pop');
    const go = () => { if (!run || run.state !== 'intro') return; intro.classList.add('out'); setTimeout(() => intro.classList.add('hidden'), 350); ask(); };
    $('introGo').onclick = go;
    $('introGo').focus({ preventScroll: true });
    setTimeout(go, reduce ? 1200 : 2600);
  }

  function dots() {
    const box = $('dots'); box.innerHTML = '';
    run.qs.forEach((q, i) => {
      const d = document.createElement('span');
      d.className = 'qd t' + q.tier + (i < run.qi ? (q.correct ? ' ok' : ' no') : i === run.qi ? ' now' : '');
      box.appendChild(d);
    });
  }

  function ask() {
    const q = run.qs[run.qi];
    run.state = 'ask';
    $('qnum').textContent = `Question ${run.qi + 1} of ${run.qs.length}`;
    $('qisle').textContent = run.isl.name;
    const chip = $('qtier'); chip.textContent = TIER_NAME[q.tier]; chip.className = 'chip t' + q.tier;
    $('qstreak').textContent = run.streak >= 2 ? `${run.streak} in a row!` : '';
    $('qtext').textContent = q.q;
    const firstOfTier = run.qi > 0 && run.qs[run.qi - 1].tier < q.tier;
    $('guideText').textContent = run.qi === 0 ? 'Aloha! I’m Bill the hornbill, your guide. Stuck? Tap Hint and I’ll help.'
      : firstOfTier ? (q.tier === 2 ? 'Nice work! The questions get a bit harder now.' : 'Last part: the hardest questions. Take your time.')
      : pick(GUIDE_LINES);
    $('hintBtn').disabled = false;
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
      b.addEventListener('click', () => answer(k));
      box.appendChild(b);
    });
    box.classList.remove('hidden');
    $('feedback').classList.add('hidden');
    if (has3D) makeStones(run.qi);
  }

  function answer(k) {
    if (!run || run.state !== 'ask') return;
    run.state = 'jump';
    const q = run.qs[run.qi];
    const o = q.opts[k];
    const rightK = q.opts.findIndex(x => x.ok);
    q.picked = k; q.correct = !!o.ok;
    sfx('jump');
    let gained = 0;
    if (o.ok) { run.right++; run.streak++; run.best = Math.max(run.best, run.streak); gained = q.hinted ? 5 : 10 + Math.min(10, 2 * (run.streak - 1)); run.points += gained; }
    else run.streak = 0;
    [...$('answers').children].forEach((b, j) => { b.disabled = true; if (j === rightK) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    const showFb = () => { feedback(q, o); };
    if (!has3D) { sfx(o.ok ? 'right' : 'wrong'); if (o.ok) hudPop('+' + gained, 'good'); showFb(); return; }
    const st = stonesNow[k];
    const dest = new THREE.Vector3(st.position.x, 0.4, st.position.z);
    jumpTo(dest, 0.65, () => {
      explorer.userData.baseY = 0.4;
      if (o.ok) {
        sfx('right');
        emit(runScene, 'sparkle', new THREE.Vector3(dest.x, 1.2, dest.z));
        shellPop(new THREE.Vector3(dest.x, 2.2, dest.z));
        popText(runScene, '+' + gained, new THREE.Vector3(dest.x, 3.4, dest.z), '#ffd23f', '#7a4b00', 0.7, 1);
        if (run.streak >= 3) setTimeout(() => popText(runScene, `${run.streak} in a row!`, new THREE.Vector3(dest.x, 4.3, dest.z), '#ffffff', '#ff4f8b', 1, 1.3), 250);
        hudPop('+' + gained, 'good');
        stonesNow.forEach((s, j) => { if (j !== k) { const y0 = s.position.y; tween(0.7, t => { s.position.y = y0 - 2.5 * t; }, () => dropObj(s)); } });
        st.children[1].material.emissiveIntensity = 0.8;
        showFb();
      } else crocScene(st, dest, stonesNow, k, rightK, showFb);
    });
  }

  // the wrong-answer scene: the stone sinks, a croc sneaks up and snaps, and the hero is spat out onto the right stone
  function crocScene(st, dest, stones, k, rightK, done) {
    const y0 = st.position.y, good = stones[rightK], body = explorer.userData.body;
    tween(0.22, t => { st.rotation.z = Math.sin(t * Math.PI * 6) * 0.08; });                // wobble
    setTimeout(() => {
      tween(0.45, t => {
        st.position.y = y0 - 2.4 * t;
        explorer.position.y = 0.4 - 1.5 * t;
        explorer.userData.arms.forEach(([a, sx], i) => { a.rotation.z = sx * (1.6 + Math.sin(t * 40 + i) * 0.6); });    // flailing
      }, () => {
        sfx('splash');
        emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.2, dest.z));
        ripple(runScene, dest, 1.2);
        dropObj(st);
        explorer.visible = false;
        emit(runScene, 'bubbles', new THREE.Vector3(dest.x, -0.2, dest.z));
        // the croc's eyes glide in just above the water
        const croc = buildCroc();
        const side = dest.x <= 0 ? 1 : -1;
        croc.position.set(dest.x + side * 3.5, -0.85, dest.z - 1.5);
        croc.rotation.y = -side * 0.9;
        runScene.add(croc);
        const { upper, lower, tail } = croc.userData;
        const start = croc.position.clone();
        tween(0.75, t => {
          croc.position.lerpVectors(start, new THREE.Vector3(dest.x, -0.85, dest.z - 0.4), easeOut(t));
          tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 14 + i) * 0.35; });
          if (Math.random() < 0.15) ripple(runScene, croc.position, 0.3);
        }, () => {
          // LUNGE
          emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.1, dest.z), 1.4);
          sfx('splash');
          tween(0.28, t => {
            croc.position.y = -0.85 + 1.9 * easeOutBack(t);
            croc.rotation.x = -0.75 * t; croc.rotation.y = -side * 0.9 * (1 - t);
            upper.rotation.x = -1.05 * t; lower.rotation.x = 0.45 * t;
          }, () => {
            // SNAP
            tween(0.09, t => { upper.rotation.x = -1.05 * (1 - t); lower.rotation.x = 0.45 * (1 - t); }, () => {
              sfx('chomp');
              shake = 0.55;
              popText(runScene, 'CHOMP!', new THREE.Vector3(dest.x, 3.2, dest.z), '#ffffff', '#e2412f', 1.25, 1.1);
              // shake the head, then flop back into the water
              tween(0.45, t => { croc.rotation.z = Math.sin(t * Math.PI * 5) * 0.3 * (1 - t); }, () => {
                tween(0.4, t => { croc.position.y = 1.05 - 2.6 * t; croc.rotation.x = -0.75 + 1.4 * t; }, () => {
                  emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.1, dest.z + 0.6), 1.2);
                  ripple(runScene, dest, 1.5);
                  dropObj(croc);
                });
                // the hero shoots out of the water, spinning, onto the right stone
                setTimeout(() => {
                  explorer.visible = true;
                  explorer.position.set(dest.x, -0.6, dest.z);
                  body.scale.set(1, 1, 1);
                  good.children[1].material.emissiveIntensity = 0.85;
                  sfx('pop');
                  emit(runScene, 'splash', new THREE.Vector3(dest.x, 0.2, dest.z), 0.6);
                  const spin0 = explorer.rotation.y;
                  jumpTo(new THREE.Vector3(good.position.x, 0.4, good.position.z), 0.85, () => {
                    explorer.rotation.y = 0;
                    explorer.userData.baseY = 0.4;
                    dizzy(explorer);
                    sfx('wrong');
                    stones.forEach((s2, j) => { if (j !== rightK && j !== k) { const yy = s2.position.y; tween(0.6, t => { s2.position.y = yy - 2.5 * t; }, () => dropObj(s2)); } });
                    done();
                  });
                  tween(0.85, t => { explorer.rotation.y = spin0 + t * Math.PI * 4; });
                }, 350);
              });
            });
          });
        });
      });
    }, reduce ? 0 : 220);
  }

  function feedback(q, o) {
    run.state = 'feedback';
    dots();
    const fb = $('feedback');
    fb.className = 'card ' + (o.ok ? 'good' : 'bad');
    const right = q.opts.find(x => x.ok).t;
    $('fbhead').textContent = o.ok ? pick(['Correct!', 'Nice jump!', 'Well done!', 'Spot on!', 'Shell collected!']) : 'Chomp! Not quite.';
    $('fbwhy').textContent = o.ok ? `The answer is ${right}.${q.hinted ? ' You used a hint, so this one earns 5 points.' : ''} Here is the method:` : `${o.why} The answer is ${right}.`;
    const ol = $('fbsteps'); ol.innerHTML = '';
    q.steps.forEach(s => { const li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
    $('answers').classList.add('hidden');
    fb.classList.remove('hidden');
    $('nextBtn').textContent = run.qi + 1 < run.qs.length ? 'Next' : 'Finish';
    $('nextBtn').focus({ preventScroll: true });
    $('qstreak').textContent = run.streak >= 2 ? `${run.streak} in a row!` : '';
  }
  const GUIDE_LINES = ['Read the question twice before you jump.', 'Write your working on paper first.', 'Take your time. There is no clock.', 'Check your answer before you jump.', 'You can do this. One step at a time.', 'Remember the method from class.', 'Watch out for the crocodile!'];
  function giveHint() {
    if (!run || run.state !== 'ask') return;
    const q = run.qs[run.qi];
    q.hinted = true;
    $('guideText').textContent = 'Hint: ' + (DEM.HINTS[q.type] || 'Look back at the method from class.');
    $('hintBtn').disabled = true;
    sfx('hint');
    if (has3D && bird) { const b = bird; emit(runScene, 'sparkle', b.position, 0.4); tween(0.8, t => { b.userData.spin = t * Math.PI * 2; }, () => { b.userData.spin = 0; }); }
  }
  $('hintBtn').addEventListener('click', giveHint);

  function next() {
    if (!run || run.state !== 'feedback') return;
    run.qi++;
    if (run.qi < run.qs.length) { ask(); return; }
    finish();
  }
  $('nextBtn').addEventListener('click', next);

  function finish() {
    run.state = 'done';
    playing(false);
    $('feedback').classList.add('hidden');
    $('qcard').classList.add('hidden');
    const n = run.qs.length, stars = B.starsFor(run.right, n);
    const r = rec();
    const prev = r.islands[run.isl.id] || { best: 0, stars: 0, plays: 0 };
    r.islands[run.isl.id] = { best: Math.max(prev.best, run.right), stars: Math.max(prev.stars, stars), plays: (prev.plays || 0) + 1, of: n };
    r.points = (r.points || 0) + run.points;
    const usedHints = run.qs.filter(q => q.hinted).length;
    r.hints = (r.hints || 0) + usedHints;
    run.qs.forEach(q => {
      const t = DEM.KIND_ISLAND[q.type];
      const T = r.topics[t] = r.topics[t] || { a: 0, r: 0 }, K = r.kinds[q.type] = r.kinds[q.type] || { a: 0, r: 0 };
      T.a++; K.a++; if (q.correct) { T.r++; K.r++; }
    });
    r.history.push({ i: run.isl.id, r: run.right, n, h: usedHints, t: Date.now() });
    r.updated = Date.now();
    pending = { island: run.isl.id, right: run.right, total: n, points: run.points, hints: usedHints,
      answers: run.qs.map(q => ({ kind: q.type, topic: DEM.KIND_ISLAND[q.type], tier: q.tier, correct: !!q.correct, hinted: !!q.hinted })) };
    refreshAll();
    const show = () => {
      $('rtitle').textContent = stars === 3 ? 'Island mastered!' : stars > 0 ? 'Island cleared!' : 'Good try!';
      const rs = $('rstars'); rs.innerHTML = '';
      for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.textContent = '★'; s.className = i < stars ? 'on' : 'off'; s.style.animationDelay = (0.25 + i * 0.3) + 's'; rs.appendChild(s); }
      const need = stars < 3 ? ` Get ${Math.ceil(n * (stars === 0 ? 0.5 : stars === 1 ? 0.7 : 0.9))} or more right for ${stars === 0 ? 'a star' : 'another star'}.` : '';
      $('rtext').textContent = need.trim();
      $('rstats').innerHTML = '';
      [[`${run.right}/${n}`, 'right'], ['+' + run.points, 'points'], [String(run.best), 'best streak'], [String(usedHints), usedHints === 1 ? 'hint used' : 'hints used']].forEach(([v, l], j) => {
        const d = document.createElement('div'); d.style.animationDelay = (0.9 + j * 0.12) + 's';
        const b = document.createElement('b'); b.textContent = v; const sm = document.createElement('small'); sm.textContent = l;
        d.append(b, sm); $('rstats').appendChild(d);
      });
      $('rbest').textContent = run.best >= 2 ? `Best streak: ${run.best} in a row` : '';
      $('result').classList.remove('hidden');
      $('homeBtn').focus({ preventScroll: true });
      saveNow();
    };
    if (stars > 0) sfx('win');
    if (has3D) {
      const end = new THREE.Vector3(0, 0.5, runGoal.position.z + 1.5);
      explorer.userData.baseY = 0.5;
      jumpTo(end, 0.9, () => {
        emit(runScene, 'confetti', new THREE.Vector3(0, 3, end.z - 1), stars > 0 ? 1 : 0.4);
        emit(runScene, 'sparkle', new THREE.Vector3(0, 1.5, end.z));
        setTimeout(show, reduce ? 0 : 900);
      });
    } else show();
  }
  async function saveNow() {
    const note = $('savenote'), retry = $('retryBtn');
    retry.classList.add('hidden');
    if (B.mode === 'preview' || !pending) { note.textContent = 'Preview mode: this score is not saved.'; pending = null; return; }
    note.textContent = 'Saving…';
    try { await B.saveRun(pending); pending = null; note.textContent = 'Saved to your class record.'; }
    catch (e) { note.textContent = 'Not saved yet: ' + e.message; retry.classList.remove('hidden'); }
  }
  $('retryBtn').addEventListener('click', saveNow);

  function endRun(silent) {
    playing(false);
    if (!silent) { wipe(() => { run = null; showMap(); }); return; }
    run = null;
    { ['qcard', 'answers', 'feedback', 'result', 'intro'].forEach(id => $(id).classList.add('hidden')); if (has3D) activeScene = mapScene; }
  }
  $('homeBtn').addEventListener('click', () => endRun(false));
  $('mapBtn').addEventListener('click', () => endRun(false));
  $('againBtn').addEventListener('click', () => startRun(run ? run.i : 0));

  // keyboard: 1/2/3 or A/B/C to answer, H for a hint, Enter for next
  addEventListener('keydown', e => {
    if (!run || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (run.state === 'ask') {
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

  // close the settings menu when clicking anywhere else
  document.addEventListener('click', e => document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.menu[open]').forEach(d => { d.open = false; }); });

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
    // after a reload, check for a sign-in first, so the sign-in form doesn't flash up
    showForm('checkBox');
    B.session()
      .then(s => s ? afterSignIn() : showForm('signinForm'))
      .then(() => {
        if (!sid) return;
        let wasPlaying = false; try { wasPlaying = sessionStorage.getItem('mi-playing') === '1'; sessionStorage.removeItem('mi-playing'); } catch (e) { /* ignore */ }
        if (wasPlaying) setTimeout(() => notice('Welcome back! Your last game was not finished, so it was not saved. Pick an island to play again.'), 600);
      })
      .catch(() => showForm('signinForm'));
  }
}

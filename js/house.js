/* Maths Isles: trophies and the things that go in each student's house.
   The database gives out trophies (finish_run) and checks a saved room (save_house).
   Decorations are in the items table (slot 'decor') too, so keep this list in step with setup.sql. */
(function (root) {
  const DECOR = [
    { id: 'rug', name: 'Round rug', price: 0 }, { id: 'plant', name: 'Potted plant', price: 0 }, { id: 'lamp', name: 'Floor lamp', price: 0 },
    { id: 'shelf', name: 'Wooden shelf', price: 0 }, { id: 'pedestal', name: 'Trophy stand', price: 0 }, { id: 'beanbag', name: 'Beanbag', price: 0 },
    { id: 'table', name: 'Little table', price: 0 },
    { id: 'palm', name: 'Indoor palm', price: 150 }, { id: 'surfboard', name: 'Surfboard', price: 200 }, { id: 'rainbowrug', name: 'Rainbow rug', price: 250 },
    { id: 'fishtank', name: 'Fish tank', price: 300 }, { id: 'hammock', name: 'Hammock', price: 350 }, { id: 'jukebox', name: 'Jukebox', price: 400 },
    { id: 'telescope', name: 'Telescope', price: 500 }, { id: 'tiki', name: 'Tiki statue', price: 600 }
  ];
  const KINDS = {
    clear: { name: 'Explorer', how: isl => `Finish ${isl} with at least 1 star.` },
    nolives: { name: 'Big Heart', how: isl => `Finish ${isl} without losing a life.` },
    bonus: { name: 'Bonus Ace', how: isl => `Get all 3 bonus questions right on ${isl}.` },
    gold: { name: 'Speed Gold', how: isl => `Win the gold time medal on ${isl}.` },
    perfect: { name: 'Master', how: isl => `Get all 25 right on ${isl}.` }
  };
  const GLOBAL = [
    { id: 'all:streak10', name: 'Hot Streak', how: 'Get 10 answers right in a row in one game.' },
    { id: 'all:streak20', name: 'On Fire', how: 'Get 20 answers right in a row in one game.' },
    { id: 'all:clear', name: 'World Explorer', how: 'Finish every island.' },
    { id: 'all:gold', name: 'Speed Legend', how: 'Win the gold time medal on every island.' }
  ];
  const islands = () => (root.DEM && root.DEM.ISLANDS) || [];
  function trophyList() {
    const out = [];
    islands().forEach(isl => Object.keys(KINDS).forEach(k => out.push({ id: isl.id + ':' + k, island: isl.id, kind: k, name: `${isl.name} ${KINDS[k].name}`, how: KINDS[k].how(isl.name) })));
    GLOBAL.forEach(g => out.push(Object.assign({ island: 'all', kind: g.id.split(':')[1] }, g)));
    return out;
  }
  const trophyInfo = id => trophyList().find(t => t.id === id) || null;
  const findDecor = id => DECOR.find(d => d.id === id) || null;
  // the same checks the database makes on a saved room
  function cleanLayout(layout, trophies, owned) {
    const seen = new Set(), count = {}, out = [];
    (Array.isArray(layout) ? layout : []).slice(0, 80).forEach(e => {
      if (!e || typeof e.k !== 'string') return;
      const x = Math.max(-4.6, Math.min(4.6, +e.x || 0)), z = Math.max(-4.6, Math.min(4.6, +e.z || 0)), r = ((+e.r || 0) % 6.2832 + 6.2832) % 6.2832;
      if (e.k.startsWith('trophy:')) { const id = e.k.slice(7); if (!(trophies || []).includes(id) || seen.has(e.k)) return; seen.add(e.k); }
      else if (e.k.startsWith('decor:')) { const d = findDecor(e.k.slice(6)); if (!d || (d.price && !(owned || []).includes(e.k))) return; count[e.k] = (count[e.k] || 0) + 1; if (count[e.k] > 6) return; }
      else return;
      out.push({ k: e.k, x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2) });
    });
    return out;
  }
  const defaultLayout = () => [{ k: 'decor:rug', x: 0, z: 0.4, r: 0 }, { k: 'decor:plant', x: -4.1, z: -4.1, r: 0 }, { k: 'decor:shelf', x: 0, z: -4.4, r: 0 }, { k: 'decor:lamp', x: 4.1, z: -4.1, r: 0 }, { k: 'decor:beanbag', x: 2.6, z: 1.8, r: 5.6 }];

  // ---------------- 3D ----------------
  // metal by how hard the island is: early islands bronze, then silver, then gold, the volcano dark glass with lava
  const TIER = { i1: 'bronze', i2: 'bronze', i3: 'bronze', i4: 'silver', i5: 'silver', i6: 'silver', i7: 'gold', i8: 'lava', all: 'rainbow' };
  const METAL = { bronze: [0xcd7f32, 0.6], silver: [0xdfe5ec, 0.65], gold: [0xffcf3a, 0.6], lava: [0x2a1d1d, 0.3], rainbow: [0xffd23f, 0.55] };
  const ISLAND_COL = { i1: 0xff6b4a, i2: 0xffb238, i3: 0x9b5de5, i4: 0x19c3c0, i5: 0x2fbf4a, i6: 0x3d7be0, i7: 0xff4f8b, i8: 0xe2412f, all: 0x8f5bd6 };
  function buildTrophy(THREE, id) {
    const [isl, kind] = id.split(':');
    const tier = TIER[isl] || 'bronze', [mc, metal] = METAL[tier];
    // metals have no reflections to show here, so they get a little glow of their own colour to stay bright
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.32, metalness: metal, emissive: c, emissiveIntensity: metal > 0.2 ? 0.22 : 0 }, o));
    const met = M(mc, tier === 'lava' ? { emissive: 0x3a0a00, emissiveIntensity: 0.4 } : {});
    const glowM = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.9, roughness: 0.4 });
    const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
    const g = new THREE.Group();
    // a wooden plinth with a band in the island's colour
    add(g, new THREE.BoxGeometry(0.62, 0.34, 0.62), M(0x7a4520, { metalness: 0, roughness: 0.8 }), 0, 0.17, 0);
    add(g, new THREE.BoxGeometry(0.64, 0.07, 0.64), M(ISLAND_COL[isl] || 0xffffff, { metalness: 0.1, roughness: 0.5 }), 0, 0.28, 0);
    add(g, new THREE.CylinderGeometry(0.2, 0.24, 0.08, 20), met, 0, 0.38, 0);
    const Y = 0.42;
    const shape = (pts, depth) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); geo.translate(0, 0, -depth / 2); return geo; };
    const star = (r1, r2) => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / 5; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
    const cup = (h = 0.55, w = 0.26) => {
      add(g, new THREE.CylinderGeometry(0.03, 0.05, 0.14, 10), met, 0, Y + 0.07, 0);
      add(g, new THREE.LatheGeometry([[0.001, 0], [0.06, 0.01], [w * 0.55, h * 0.35], [w, h], [w - 0.025, h], [w * 0.5, h * 0.4], [0.001, h * 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 26), M(mc, { side: THREE.DoubleSide }), 0, Y + 0.14, 0);
      for (const sx of [-1, 1]) { const hd = add(g, new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI * 1.1), met, sx * (w + 0.02), Y + 0.14 + h * 0.62, 0); hd.rotation.z = sx > 0 ? -Math.PI * 0.55 : Math.PI * 0.55 + Math.PI; }
    };
    if (id === 'all:clear' || id === 'all:gold') {}
    else if (kind === 'clear') cup(0.5, 0.24);
    else if (kind === 'perfect') { cup(0.62, 0.28); add(g, new THREE.OctahedronGeometry(0.08), M(0x19c3c0, { metalness: 0.2, roughness: 0.1, emissive: 0x0a4a4a, emissiveIntensity: 0.4 }), 0, Y + 0.48, -0.27); for (const sx of [-1, 1]) { const wg = add(g, shape([[0, 0], [0.32, 0.12], [0.26, 0.2], [0.34, 0.3], [0.2, 0.3], [0.04, 0.16]], 0.03), met, sx * 0.24, Y + 0.42, 0); wg.scale.x = sx; } }
    else if (kind === 'gold') { const s = add(g, shape(star(0.32, 0.14), 0.1), M(0xffcf3a, { metalness: 0.65 }), 0, Y + 0.42, 0); s.rotation.y = 0.2; add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), met, 0, Y + 0.06, 0); }
    else if (kind === 'nolives') { const h = shape([[0, -0.3], [-0.28, -0.02], [-0.3, 0.12], [-0.22, 0.24], [-0.1, 0.25], [0, 0.15], [0.1, 0.25], [0.22, 0.24], [0.3, 0.12], [0.28, -0.02]], 0.1); add(g, h, M(0xe2412f, { metalness: 0.25, roughness: 0.25 }), 0, Y + 0.38, 0); add(g, new THREE.TorusGeometry(0.36, 0.03, 8, 30), met, 0, Y + 0.38, 0); add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), met, 0, Y + 0.04, 0); }
    else if (kind === 'bonus') { const b = shape([[0.06, 0.36], [-0.16, 0.0], [-0.02, 0.0], [-0.08, -0.3], [0.16, 0.06], [0.02, 0.06], [0.12, 0.36]], 0.09); add(g, b, M(0xffd23f, { metalness: 0.5, emissive: 0x5a3a00, emissiveIntensity: 0.4 }), 0, Y + 0.36, 0); add(g, new THREE.SphereGeometry(0.08, 14, 10), met, 0, Y + 0.05, 0); }
    else if (kind === 'streak10' || kind === 'streak20') { const hot = kind === 'streak20'; const fm = new THREE.MeshStandardMaterial({ color: hot ? 0x3d9bff : 0xff7a1a, emissive: hot ? 0x1a4aff : 0xff4a00, emissiveIntensity: 0.8, roughness: 0.4 }); add(g, new THREE.CylinderGeometry(0.16, 0.12, 0.1, 18), met, 0, Y + 0.05, 0); [[0, 0.32, 0.16, 0.5], [-0.1, 0.24, 0.09, 0.3], [0.1, 0.24, 0.09, 0.34]].forEach(([x, y, r, h]) => add(g, new THREE.ConeGeometry(r, h, 12), fm, x, Y + y, 0)); add(g, new THREE.ConeGeometry(0.08, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xfff3a0, emissive: 0xffe066, emissiveIntensity: 0.8 }), 0, Y + 0.24, -0.04); }
    if (id === 'all:clear') { add(g, new THREE.CylinderGeometry(0.03, 0.05, 0.16, 10), met, 0, Y + 0.08, 0); const globe = add(g, new THREE.SphereGeometry(0.26, 24, 18), M(0x19b3c8, { metalness: 0.1, roughness: 0.4 }), 0, Y + 0.42, 0); for (let i = 0; i < 6; i++) { const a = i * 1.1; add(g, new THREE.SphereGeometry(0.08, 10, 8), M(0x2fbf4a, { metalness: 0, roughness: 0.6 }), Math.cos(a) * 0.2, Y + 0.42 + Math.sin(i * 2.3) * 0.12, Math.sin(a) * 0.2).scale.set(1, 0.6, 1); } const ring = add(g, new THREE.TorusGeometry(0.33, 0.02, 8, 36), met, 0, Y + 0.42, 0); ring.rotation.x = 1.2; globe.rotation.y = 0.3; }
    else if (id === 'all:gold') { cup(0.7, 0.3); const cr = Y + 0.95; add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10, 1, true), M(0xffcf3a, { side: THREE.DoubleSide }), 0, cr, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, new THREE.ConeGeometry(0.035, 0.1, 5), M(0xffcf3a), Math.cos(a) * 0.2, cr + 0.09, Math.sin(a) * 0.2); add(g, new THREE.SphereGeometry(0.022, 6, 5), M([0xe2412f, 0x3d7be0, 0x2fbf4a][i % 3], { metalness: 0.1, roughness: 0.2 }), Math.cos(a) * 0.205, cr, Math.sin(a) * 0.205); } }
    if (tier === 'lava') { const lava = add(g, new THREE.TorusGeometry(0.22, 0.03, 8, 24), glowM, 0, 0.38, 0); lava.rotation.x = Math.PI / 2; }
    if (tier === 'rainbow') [0xff6b4a, 0xffb238, 0x2fbf4a, 0x3d7be0, 0x9b5de5].forEach((c, i) => add(g, new THREE.BoxGeometry(0.645, 0.012, 0.645), M(c, { metalness: 0.1 }), 0, 0.2 + i * 0.016, 0));
    g.userData.size = 0.7;
    return g;
  }
  function buildDecor(THREE, id) {
    const g = new THREE.Group();
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
    const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const wood = M(0x9a5a2b), woodD = M(0x6b3c1a);
    if (id === 'rug') add(new THREE.CylinderGeometry(1.5, 1.5, 0.03, 40), M(0xff8a5b), 0, 0.015, 0), add(new THREE.CylinderGeometry(1.15, 1.15, 0.035, 40), M(0xffd98a), 0, 0.018, 0), add(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 40), M(0x19b3b0), 0, 0.02, 0);
    else if (id === 'rainbowrug') [0xff6b4a, 0xffb238, 0xffe14d, 0x2fbf4a, 0x3d7be0, 0x9b5de5].forEach((c, i) => add(new THREE.CylinderGeometry(1.6 - i * 0.24, 1.6 - i * 0.24, 0.03 + i * 0.003, 40), M(c), 0, 0.015 + i * 0.002, 0));
    else if (id === 'plant') { add(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 16), M(0xe2412f), 0, 0.225, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = add(new THREE.SphereGeometry(0.22, 10, 8), M(0x2fbf4a), Math.cos(a) * 0.18, 0.7 + (i % 2) * 0.12, Math.sin(a) * 0.18); l.scale.set(0.6, 1.3, 0.6); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } }
    else if (id === 'palm') { add(new THREE.CylinderGeometry(0.3, 0.24, 0.4, 16), M(0xc69a3a), 0, 0.2, 0); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.06, 0.07, 0.34, 8), M(0x8a5228), 0, 0.55 + i * 0.3, 0).rotation.z = Math.sin(i) * 0.08; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = add(new THREE.SphereGeometry(0.45, 10, 6), M(0x2fbf4a), Math.cos(a) * 0.4, 2.0, Math.sin(a) * 0.4); l.scale.set(1.4, 0.12, 0.4); l.rotation.set(0, -a, -0.4); } }
    else if (id === 'lamp') { add(new THREE.CylinderGeometry(0.22, 0.25, 0.06, 18), woodD, 0, 0.03, 0); add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), woodD, 0, 0.78, 0); add(new THREE.CylinderGeometry(0.2, 0.34, 0.38, 18, 1, true), M(0xfff3c4, { emissive: 0xffd98a, emissiveIntensity: 0.6, side: THREE.DoubleSide }), 0, 1.6, 0); }
    else if (id === 'shelf') { add(new THREE.BoxGeometry(2.2, 1.6, 0.5), woodD, 0, 0.8, -0.02).scale.z = 0.12; for (const y of [0.05, 0.6, 1.15, 1.6]) add(new THREE.BoxGeometry(2.2, 0.06, 0.5), wood, 0, y, 0.2); for (const x of [-1.07, 1.07]) add(new THREE.BoxGeometry(0.06, 1.62, 0.5), wood, x, 0.81, 0.2); }
    else if (id === 'pedestal') {   // a sandstone column with gold trim, so it shows on light backgrounds
      add(new THREE.CylinderGeometry(0.52, 0.56, 0.1, 8), M(0xd9a441, { roughness: 0.35, metalness: 0.3 }), 0, 0.05, 0);
      add(new THREE.CylinderGeometry(0.4, 0.46, 0.6, 8), M(0xcf9f63, { roughness: 0.6 }), 0, 0.4, 0);
      add(new THREE.CylinderGeometry(0.52, 0.5, 0.1, 8), M(0xffc928, { roughness: 0.3, metalness: 0.4 }), 0, 0.74, 0);
    }
    else if (id === 'beanbag') { const b = add(new THREE.SphereGeometry(0.6, 20, 14), M(0x8f5bd6, { roughness: 0.9 }), 0, 0.42, 0); b.scale.set(1, 0.7, 1); add(new THREE.SphereGeometry(0.4, 16, 10), M(0x8f5bd6, { roughness: 0.9 }), 0, 0.62, 0.3).scale.set(1.2, 0.9, 0.6); }
    else if (id === 'table') { add(new THREE.CylinderGeometry(0.7, 0.7, 0.07, 24), wood, 0, 0.62, 0); add(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 10), woodD, 0, 0.3, 0); add(new THREE.CylinderGeometry(0.35, 0.4, 0.04, 18), woodD, 0, 0.02, 0); add(new THREE.SphereGeometry(0.12, 12, 10), M(0xff4f8b), 0.2, 0.75, 0); }
    else if (id === 'surfboard') { const s = add(new THREE.SphereGeometry(0.5, 20, 10), M(0x19c3c0, { roughness: 0.3 }), 0, 1.1, 0); s.scale.set(0.5, 2.1, 0.08); add(new THREE.BoxGeometry(0.06, 1.9, 0.09), M(0xffffff), 0, 1.1, 0); add(new THREE.BoxGeometry(0.5, 0.08, 0.4), woodD, 0, 0.04, 0.05); }
    else if (id === 'fishtank') { add(new THREE.BoxGeometry(1.5, 0.6, 0.6), woodD, 0, 0.3, 0); add(new THREE.BoxGeometry(1.4, 0.8, 0.55), M(0x7fe3f0, { transparent: true, opacity: 0.5, roughness: 0.05 }), 0, 1.0, 0); add(new THREE.BoxGeometry(1.4, 0.12, 0.55), M(0xffd98a), 0, 0.66, 0); [[0xff8a3d, -0.3, 1.0], [0xffd23f, 0.3, 1.15], [0xff4f8b, 0.05, 0.9]].forEach(([c, x, y]) => { const f = add(new THREE.SphereGeometry(0.08, 10, 8), M(c), x, y, 0); f.scale.set(1.4, 0.8, 0.6); }); }
    else if (id === 'hammock') { for (const x of [-1.3, 1.3]) add(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 8), woodD, x, 0.8, 0); const h = add(new THREE.SphereGeometry(1.2, 20, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), M(0xffb238, { side: THREE.DoubleSide, roughness: 0.9 }), 0, 1.65, 0); h.scale.set(1.05, 0.7, 0.4); }
    else if (id === 'jukebox') { add(new THREE.BoxGeometry(0.9, 1.1, 0.6), M(0xe2412f, { roughness: 0.4 }), 0, 0.55, 0); const top = add(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 20, 1, false, 0, Math.PI), M(0xe2412f, { roughness: 0.4 }), 0, 1.1, 0); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; add(new THREE.BoxGeometry(0.6, 0.4, 0.05), M(0xffe14d, { emissive: 0xffb238, emissiveIntensity: 0.6 }), 0, 0.8, -0.31); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.08, 0.3, 0.04), M([0x19c3c0, 0xff4f8b, 0x2fbf4a, 0x9b5de5][i], { emissive: [0x19c3c0, 0xff4f8b, 0x2fbf4a, 0x9b5de5][i], emissiveIntensity: 0.5 }), -0.24 + i * 0.16, 0.35, -0.31); }
    else if (id === 'telescope') { for (let i = 0; i < 3; i++) { const l = add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), woodD, Math.cos(i * 2.1) * 0.25, 0.5, Math.sin(i * 2.1) * 0.25); l.rotation.set(Math.sin(i * 2.1) * 0.25, 0, -Math.cos(i * 2.1) * 0.25); } const t = add(new THREE.CylinderGeometry(0.09, 0.14, 1.1, 16), M(0x26324a, { metalness: 0.4, roughness: 0.3 }), 0, 1.15, 0); t.rotation.z = -1.0; add(new THREE.TorusGeometry(0.14, 0.02, 8, 20), M(0xffcf3a, { metalness: 0.6 }), 0.47, 1.45, 0).rotation.y = Math.PI / 2; }
    else if (id === 'tiki') { add(new THREE.CylinderGeometry(0.35, 0.4, 1.6, 10), M(0x8a5228, { roughness: 0.9 }), 0, 0.8, 0); add(new THREE.BoxGeometry(0.5, 0.12, 0.1), M(0x3a2414), 0, 1.15, -0.36); for (const x of [-0.14, 0.14]) add(new THREE.SphereGeometry(0.08, 10, 8), M(0xffd23f), x, 1.3, -0.35); add(new THREE.BoxGeometry(0.12, 0.3, 0.1), M(0x6b3c1a), 0, 0.95, -0.38); add(new THREE.ConeGeometry(0.5, 0.35, 10), M(0x2fbf4a), 0, 1.75, 0); }
    else add(new THREE.BoxGeometry(0.5, 0.5, 0.5), M(0xcccccc), 0, 0.25, 0);
    if (id === 'jukebox' || id === 'tiki') g.rotation.y = Math.PI;   // their fronts face the room
    return g;
  }
  root.HOUSE = { DECOR, KINDS, GLOBAL, trophyList, trophyInfo, findDecor, cleanLayout, defaultLayout, buildTrophy, buildDecor, TIER };
})(typeof globalThis !== 'undefined' ? globalThis : this);

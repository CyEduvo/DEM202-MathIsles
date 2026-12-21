/* Maths Isles: the wardrobe catalogue and the 3D characters built from it.
   Every design here is original. The same item list is in supabase/setup.sql,
   where the database checks prices and unlocks, so keep the two in step. */
(function (root) {
  const SPECIES = [
    { id: 'human', name: 'Island Explorer', unlock: null },
    { id: 'turtle', name: 'Shelly the Turtle', unlock: 'i1' },
    { id: 'crab', name: 'Pinch the Crab', unlock: 'i2' },
    { id: 'frog', name: 'Hop the Frog', unlock: 'i3' },
    { id: 'parrot', name: 'Kiwi the Parrot', unlock: 'i4' },
    { id: 'monkey', name: 'Mango the Monkey', unlock: 'i5' },
    { id: 'bear', name: 'Koa the Bear', unlock: 'i6' },
    { id: 'robot', name: 'Bolt the Robot', unlock: 'i7' },
    { id: 'dragon', name: 'Ember the Dragon', unlock: 'i8' }
  ];
  const SKIN = [
    { id: 'sk1', hex: '#f8d9bd', name: 'Light' }, { id: 'sk2', hex: '#eab68c', name: 'Light tan' },
    { id: 'sk3', hex: '#c98d60', name: 'Tan' }, { id: 'sk4', hex: '#a86c42', name: 'Brown' },
    { id: 'sk5', hex: '#7c4b2b', name: 'Dark brown' }, { id: 'sk6', hex: '#57341e', name: 'Deep brown' }
  ];
  const BODY = [
    { id: 'b1', hex: '#4cbb47', name: 'Leaf green' }, { id: 'b2', hex: '#19b3b0', name: 'Lagoon' },
    { id: 'b3', hex: '#ff8a3d', name: 'Mango' }, { id: 'b4', hex: '#e2412f', name: 'Coral red' },
    { id: 'b5', hex: '#8f5bd6', name: 'Purple' }, { id: 'b6', hex: '#3d7be0', name: 'Ocean blue' },
    { id: 'b7', hex: '#ff6fae', name: 'Pink' }, { id: 'b8', hex: '#c69a3a', name: 'Sand gold' },
    { id: 'b9', hex: '#8a6248', name: 'Cocoa' }, { id: 'b10', hex: '#b9c3cc', name: 'Silver' }
  ];
  const HAIRCOL = [
    { id: 'h1', hex: '#1f1a17', name: 'Black' }, { id: 'h2', hex: '#5a3820', name: 'Dark brown' },
    { id: 'h3', hex: '#9a6a3a', name: 'Light brown' }, { id: 'h4', hex: '#e7c26a', name: 'Blonde' },
    { id: 'h5', hex: '#c4452d', name: 'Red' }, { id: 'h6', hex: '#3d7be0', name: 'Blue' },
    { id: 'h7', hex: '#ff6fae', name: 'Pink' }, { id: 'h8', hex: '#f2f2f2', name: 'White' }
  ];
  // price 0 = free for everyone
  const HAIR = [
    { id: 'none', name: 'No hair', price: 0 }, { id: 'short', name: 'Short', price: 0 }, { id: 'spiky', name: 'Spiky', price: 0 },
    { id: 'bob', name: 'Bob', price: 0 }, { id: 'long', name: 'Long', price: 0 }, { id: 'bun', name: 'Top bun', price: 0 },
    { id: 'curly', name: 'Curly', price: 200 }, { id: 'ponytail', name: 'Ponytail', price: 200 }, { id: 'mohawk', name: 'Mohawk', price: 300 }, { id: 'afro', name: 'Big curls', price: 300 }
  ];
  const EYES = [
    { id: 'round', name: 'Round', price: 0 }, { id: 'happy', name: 'Happy', price: 0 }, { id: 'sleepy', name: 'Sleepy', price: 0 },
    { id: 'wink', name: 'Wink', price: 150 }, { id: 'sparkle', name: 'Sparkle', price: 200 }, { id: 'heart', name: 'Hearts', price: 300 }, { id: 'shades', name: 'Sunglasses', price: 400 }
  ];
  const OUTFIT = [
    { id: 'aloha_red', name: 'Red aloha shirt', price: 0, hex: '#ff6b4a', trim: '#ffe14d' },
    { id: 'aloha_blue', name: 'Blue aloha shirt', price: 0, hex: '#3d7be0', trim: '#ffffff' },
    { id: 'tank', name: 'Green tank top', price: 0, hex: '#2fbf4a', trim: '#2fbf4a' },
    { id: 'hoodie', name: 'Purple hoodie', price: 300, hex: '#8f5bd6', trim: '#d9c4ff' },
    { id: 'vest', name: 'Life vest', price: 400, hex: '#ff9a1f', trim: '#fff3d6' },
    { id: 'wetsuit', name: 'Surf wetsuit', price: 500, hex: '#1d2b36', trim: '#19c3c0' },
    { id: 'hero', name: 'Hero suit and cape', price: 750, hex: '#e2412f', trim: '#ffd23f' }
  ];
  const HAT = [
    { id: 'none', name: 'No hat', price: 0 }, { id: 'straw', name: 'Straw hat', price: 200 }, { id: 'cap', name: 'Sports cap', price: 250 },
    { id: 'flowers', name: 'Flower crown', price: 350 }, { id: 'pirate', name: 'Pirate hat', price: 600 }, { id: 'crown', name: 'Golden crown', price: 1250 }
  ];
  const GENDERS = [
    { id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }, { id: 'other', name: 'Other' }, { id: 'unsaid', name: 'Prefer not to say' }
  ];
  const DEFAULT_BODY = { human: 'b1', turtle: 'b1', crab: 'b4', frog: 'b1', parrot: 'b4', monkey: 'b9', bear: 'b9', robot: 'b10', dragon: 'b5' };
  const SLOTS = { species: SPECIES, skin: SKIN, body: BODY, hair: HAIR, hairColor: HAIRCOL, eyes: EYES, outfit: OUTFIT, hat: HAT };

  function defaults(gender) {
    return { species: 'human', skin: 'sk2', body: 'b1', hair: gender === 'female' ? 'long' : gender === 'male' ? 'short' : 'bun', hairColor: 'h2', eyes: 'round', outfit: 'aloha_red', hat: 'none' };
  }
  // keep only values that exist, fill the rest with defaults
  function clean(a, gender) {
    const d = defaults(gender), out = {};
    for (const k in SLOTS) out[k] = a && SLOTS[k].some(x => x.id === a[k]) ? a[k] : d[k];
    return out;
  }
  const find = (slot, id) => (SLOTS[slot] || []).find(x => x.id === id);
  const itemId = (slot, id) => slot + ':' + id;
  // can this student wear it? free items yes, unlocks and purchases only when earned
  function canUse(slot, id, state) {
    const it = find(slot, id); if (!it) return false;
    if (slot === 'species') return !it.unlock || (state.unlocked || []).includes(itemId(slot, id));
    if (it.price) return (state.owned || []).includes(itemId(slot, id));
    return true;
  }
  function shopItems() {
    const out = [];
    ['hair', 'eyes', 'outfit', 'hat'].forEach(slot => SLOTS[slot].forEach(it => { if (it.price) out.push({ slot, id: it.id, name: it.name, price: it.price, key: itemId(slot, it.id) }); }));
    return out.sort((a, b) => a.price - b.price);
  }
  const speciesFor = island => SPECIES.find(s => s.unlock === island);

  // ---------------- 3D: build a character from the choices ----------------
  // Returns a group with userData.body (a group that leans and squashes) and userData.arms ([[group, side]])
  function build(THREE, a, bake) {
    a = clean(a);
    const col = (slot, id) => new THREE.Color((find(slot, id) || {}).hex || '#ffffff');
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, flatShading: false }, o));
    const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const arms = [];
    const skin = col('skin', a.skin), fur = col('body', a.body), outfit = find('outfit', a.outfit), hairC = col('hairColor', a.hairColor);
    const white = M(0xffffff), dark = M(0x10253a);
    const sp = a.species;
    // head and body shapes per character: head height (hy), head radius (hr), face direction is -z
    let hy = 1.5, hr = 0.4, faceZ = -0.36, eyeY = 1.56, eyeX = 0.15, armY = 1.0, armLen = 0.42;
    const torso = (m, r = 0.42, y = 0.82, sy = 1) => { const t = add(body, new THREE.SphereGeometry(r, 18, 14), m, 0, y, 0); t.scale.y = sy; return t; };
    const legs = m => { for (const x of [-0.17, 0.17]) { add(body, new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), m, x, 0.25, 0); add(body, new THREE.BoxGeometry(0.22, 0.16, 0.36), M(0xe2412f), x, 0.08, -0.06); } };
    const outfitTorso = () => {
      const om = M(new THREE.Color(outfit.hex), { roughness: 0.6 });
      torso(om);
      if (a.outfit.startsWith('aloha')) for (let i = 0; i < 7; i++) add(body, new THREE.SphereGeometry(0.06, 6, 5), M(new THREE.Color(outfit.trim)), Math.cos(i) * 0.36, 0.72 + (i % 3) * 0.13, -Math.abs(Math.sin(i)) * 0.25 - 0.18);
      if (a.outfit === 'vest') { const v = add(body, new THREE.TorusGeometry(0.4, 0.07, 6, 16), M(0xffffff), 0, 0.95, 0); v.rotation.x = Math.PI / 2; }
      if (a.outfit === 'hoodie') { const h = add(body, new THREE.TorusGeometry(0.3, 0.1, 8, 16), om, 0, 1.12, 0.08); h.rotation.x = Math.PI / 2 - 0.4; }
      if (a.outfit === 'wetsuit') add(body, new THREE.BoxGeometry(0.06, 0.5, 0.05), M(new THREE.Color(outfit.trim)), 0, 0.85, -0.41);
      if (a.outfit === 'hero') { const c = add(body, new THREE.BoxGeometry(0.75, 0.95, 0.04), M(new THREE.Color(outfit.trim), { side: THREE.DoubleSide }), 0, 0.72, 0.4); c.rotation.x = 0.18; add(body, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12), M(0xffd23f), 0, 0.92, -0.42).rotation.x = Math.PI / 2; }
      if (a.outfit !== 'tank') add(body, new THREE.CylinderGeometry(0.4, 0.36, 0.3, 14), M(a.outfit === 'wetsuit' ? 0x1d2b36 : 0x2b6fd6), 0, 0.5, 0);
      else add(body, new THREE.CylinderGeometry(0.4, 0.36, 0.3, 14), M(0xffb238), 0, 0.5, 0);
      return om;
    };
    const armPair = (m, opts = {}) => {
      for (const sx of [-1, 1]) {
        const arm = new THREE.Group(); arm.position.set(sx * (opts.x || 0.42), opts.y || armY, opts.z || 0);
        const up = add(arm, opts.geo ? opts.geo() : new THREE.CylinderGeometry(0.07, 0.07, armLen, 8), m); up.position.y = -armLen / 2;
        if (opts.flat) up.scale.set(1.6, 1, 0.5);
        add(arm, new THREE.SphereGeometry(opts.hand || 0.09, 10, 8), opts.handMat || m, 0, -armLen, 0);
        arm.rotation.z = sx * 0.35; arm.userData.dyn = true;
        body.add(arm); arms.push([arm, sx]);
      }
    };

    if (sp === 'human') {
      outfitTorso(); legs(skin.getHex ? M(skin) : M(0xe9a877));
      add(body, new THREE.SphereGeometry(hr, 20, 16), M(skin), 0, hy, 0);
      add(body, new THREE.SphereGeometry(0.08, 8, 6), M(skin), -0.4, 1.52, 0); add(body, new THREE.SphereGeometry(0.08, 8, 6), M(skin), 0.4, 1.52, 0); // ears
      hair(body, a.hair, hairC, hy, hr);
      armPair(a.outfit === 'tank' ? M(skin) : M(new THREE.Color(outfit.hex)), { handMat: M(skin) });
    } else if (sp === 'turtle') {
      add(body, new THREE.SphereGeometry(0.5, 18, 12), M(fur), 0, 0.7, 0).scale.set(1, 0.9, 1);
      const shell = add(body, new THREE.SphereGeometry(0.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8a5a2b, { flatShading: true }), 0, 0.75, 0.12); shell.rotation.x = Math.PI / 2.2;
      for (let i = 0; i < 5; i++) add(body, new THREE.CylinderGeometry(0.15, 0.15, 0.05, 6), M(0xc69a3a, { flatShading: true }), Math.cos(i * 1.25) * 0.28, 0.75 + Math.sin(i * 1.25) * 0.28, 0.66).rotation.x = Math.PI / 2;
      hy = 1.35; hr = 0.36; eyeY = 1.4; faceZ = -0.32;
      add(body, new THREE.SphereGeometry(hr, 18, 14), M(fur), 0, hy, -0.05);
      legs(M(fur)); armPair(M(fur), { flat: true, handMat: M(fur), y: 0.95 });
      outfitAccessory();
    } else if (sp === 'crab') {
      add(body, new THREE.SphereGeometry(0.55, 18, 12), M(fur), 0, 0.75, 0).scale.set(1.25, 0.7, 0.9);
      hy = 1.25; hr = 0.001; eyeY = 1.3; eyeX = 0.2; faceZ = -0.12;
      for (const x of [-0.2, 0.2]) add(body, new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), M(fur), x, 1.1, -0.1);
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const l = add(body, new THREE.CylinderGeometry(0.05, 0.04, 0.55, 6), M(fur), sx * (0.55 + i * 0.05), 0.35, -0.2 + i * 0.22); l.rotation.z = sx * 0.7; }
      armPair(M(fur), { geo: () => new THREE.SphereGeometry(0.14, 10, 8), hand: 0.2, y: 1.0, x: 0.65 });
      outfitAccessory();
    } else if (sp === 'frog') {
      add(body, new THREE.SphereGeometry(0.5, 18, 14), M(fur), 0, 0.75, 0).scale.set(1, 0.95, 0.9);
      add(body, new THREE.SphereGeometry(0.36, 16, 12), M(0xe6f2a2), 0, 0.7, -0.22).scale.set(1, 1, 0.6);
      hy = 1.3; hr = 0.42; eyeY = 1.6; eyeX = 0.22; faceZ = -0.2;
      add(body, new THREE.SphereGeometry(hr, 18, 14), M(fur), 0, hy, 0).scale.set(1.15, 0.8, 1);
      for (const x of [-0.22, 0.22]) add(body, new THREE.SphereGeometry(0.17, 12, 10), M(fur), x, 1.55, -0.1);
      add(body, new THREE.TorusGeometry(0.18, 0.025, 6, 16, Math.PI), M(0x10253a), 0, 1.25, -0.37).rotation.z = Math.PI;
      for (const x of [-0.2, 0.2]) add(body, new THREE.BoxGeometry(0.3, 0.08, 0.45), M(fur), x, 0.06, -0.1);
      armPair(M(fur), { handMat: M(fur) });
      outfitAccessory();
    } else if (sp === 'parrot') {
      add(body, new THREE.SphereGeometry(0.45, 18, 14), M(fur), 0, 0.85, 0).scale.set(1, 1.15, 1);
      add(body, new THREE.SphereGeometry(0.3, 14, 12), M(0xffd23f), 0, 0.75, -0.25).scale.set(1, 1.2, 0.5);
      hy = 1.5; hr = 0.36; eyeY = 1.58; faceZ = -0.3;
      add(body, new THREE.SphereGeometry(hr, 18, 14), M(fur), 0, hy, 0);
      const beak = add(body, new THREE.ConeGeometry(0.11, 0.3, 10), M(0xffb238), 0, 1.45, -0.42); beak.rotation.x = -Math.PI / 2 - 0.5;
      for (let i = 0; i < 3; i++) add(body, new THREE.BoxGeometry(0.08, 0.35, 0.05), M([0x3d7be0, 0xffd23f, 0x2fbf4a][i]), (i - 1) * 0.08, 1.85, 0.05).rotation.z = (i - 1) * 0.4;
      for (const x of [-0.15, 0.15]) add(body, new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), M(0xffb238), x, 0.2, 0);
      const tail = add(body, new THREE.BoxGeometry(0.25, 0.05, 0.6), M(0x3d7be0), 0, 0.5, 0.45); tail.rotation.x = 0.6;
      armPair(M(fur), { flat: true, handMat: M(0x3d7be0), x: 0.45 });
      outfitAccessory();
    } else if (sp === 'monkey' || sp === 'bear') {
      add(body, new THREE.SphereGeometry(0.45, 18, 14), M(fur), 0, 0.82, 0);
      add(body, new THREE.SphereGeometry(0.3, 14, 12), M(0xf2d5a8), 0, 0.8, -0.22).scale.set(1, 1.1, 0.5);
      hy = 1.5; hr = 0.4;
      add(body, new THREE.SphereGeometry(hr, 20, 16), M(fur), 0, hy, 0);
      add(body, new THREE.SphereGeometry(0.2, 14, 10), M(0xf2d5a8), 0, 1.42, -0.3).scale.set(1.2, 0.8, 0.7);
      add(body, new THREE.SphereGeometry(0.06, 8, 6), M(0x10253a), 0, 1.47, -0.45);
      const ear = sp === 'monkey' ? 0.15 : 0.13;
      for (const sx of [-1, 1]) { add(body, new THREE.SphereGeometry(ear, 12, 10), M(fur), sx * (sp === 'monkey' ? 0.42 : 0.28), sp === 'monkey' ? 1.52 : 1.82, 0); add(body, new THREE.SphereGeometry(ear * 0.6, 10, 8), M(0xf2d5a8), sx * (sp === 'monkey' ? 0.44 : 0.28), sp === 'monkey' ? 1.52 : 1.82, -0.06); }
      if (sp === 'monkey') { const t = add(body, new THREE.TorusGeometry(0.3, 0.05, 6, 16, Math.PI * 1.3), M(fur), 0, 0.7, 0.45); t.rotation.y = Math.PI / 2; }
      legs(M(fur)); armPair(M(fur), { handMat: M(0xf2d5a8) });
      outfitAccessory();
    } else if (sp === 'robot') {
      const metal = M(fur, { metalness: 0.4, roughness: 0.35 });
      add(body, new THREE.BoxGeometry(0.75, 0.7, 0.55), metal, 0, 0.82, 0);
      add(body, new THREE.BoxGeometry(0.4, 0.25, 0.05), M(0x19c3c0, { emissive: 0x19c3c0, emissiveIntensity: 0.5 }), 0, 0.85, -0.29);
      hy = 1.5; hr = 0.001; eyeY = 1.52; faceZ = -0.3;
      add(body, new THREE.BoxGeometry(0.6, 0.5, 0.55), metal, 0, hy, 0);
      add(body, new THREE.BoxGeometry(0.46, 0.22, 0.04), M(0x10253a), 0, 1.52, -0.28);
      add(body, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), M(0x3b3b3b), 0, 1.9, 0);
      add(body, new THREE.SphereGeometry(0.07, 8, 6), M(0xff4f8b, { emissive: 0xff4f8b, emissiveIntensity: 0.6 }), 0, 2.07, 0);
      for (const x of [-0.18, 0.18]) add(body, new THREE.BoxGeometry(0.18, 0.4, 0.2), metal, x, 0.22, 0);
      armPair(metal, { geo: () => new THREE.BoxGeometry(0.14, armLen, 0.14), handMat: M(0x3b3b3b), x: 0.46 });
      outfitAccessory(true);
    } else if (sp === 'dragon') {
      add(body, new THREE.SphereGeometry(0.48, 18, 14), M(fur), 0, 0.8, 0).scale.set(1, 1.05, 1);
      add(body, new THREE.SphereGeometry(0.32, 14, 12), M(0xffd98a), 0, 0.78, -0.22).scale.set(1, 1.2, 0.5);
      hy = 1.5; hr = 0.4; faceZ = -0.33;
      add(body, new THREE.SphereGeometry(hr, 20, 16), M(fur), 0, hy, 0).scale.set(1, 0.95, 1.05);
      add(body, new THREE.SphereGeometry(0.22, 14, 10), M(fur), 0, 1.4, -0.35).scale.set(1.1, 0.8, 1);
      for (const sx of [-1, 1]) { const h = add(body, new THREE.ConeGeometry(0.07, 0.3, 8), M(0xfff3d6), sx * 0.2, 1.9, 0.05); h.rotation.z = -sx * 0.3; }
      for (let i = 0; i < 4; i++) add(body, new THREE.ConeGeometry(0.08, 0.2, 4), M(0xffb238, { flatShading: true }), 0, 1.75 - i * 0.28, 0.35 + i * 0.05).rotation.x = 0.6;
      for (const sx of [-1, 1]) { const w = add(body, new THREE.BoxGeometry(0.6, 0.04, 0.35), M(0xffb238), sx * 0.45, 1.05, 0.35); w.rotation.z = sx * 0.5; w.rotation.y = sx * 0.4; }
      const tail = add(body, new THREE.ConeGeometry(0.15, 0.7, 10), M(fur), 0, 0.45, 0.55); tail.rotation.x = 1.9;
      legs(M(fur)); armPair(M(fur), { handMat: M(fur) });
      outfitAccessory();
    }
    eyes(body, a.eyes, eyeX, eyeY, faceZ);
    hat(body, a.hat, sp === 'crab' ? 1.05 : sp === 'robot' ? 1.75 : hy + hr * 0.75, hr || 0.35);

    function outfitAccessory(robot) { // animals wear a neckerchief in the outfit colour, the hero suit adds a cape
      const m = M(new THREE.Color(outfit.hex));
      const y = sp === 'crab' ? 0.95 : sp === 'turtle' ? 1.08 : 1.15;
      const scarf = add(body, new THREE.TorusGeometry(robot ? 0.32 : 0.3, 0.07, 8, 18), m, 0, y, 0); scarf.rotation.x = Math.PI / 2;
      const knot = add(body, new THREE.ConeGeometry(0.12, 0.25, 6), m, 0, y - 0.15, -0.3); knot.rotation.x = Math.PI;
      if (a.outfit === 'hero') { const c = add(body, new THREE.BoxGeometry(0.7, 0.85, 0.04), M(new THREE.Color(outfit.trim), { side: THREE.DoubleSide }), 0, y - 0.45, 0.42); c.rotation.x = 0.15; }
      if (a.outfit === 'vest') add(body, new THREE.TorusGeometry(0.46, 0.1, 6, 16), M(0xff9a1f), 0, 0.8, 0).rotation.x = Math.PI / 2;
    }
    function eyes(p, style, ex, ey, fz) {
      for (const sx of [-1, 1]) {
        const x = sx * ex;
        if (style === 'shades') { add(p, new THREE.BoxGeometry(0.2, 0.11, 0.04), M(0x10253a, { roughness: 0.2 }), x, ey, fz - 0.06); continue; }
        if (style === 'happy' || (style === 'wink' && sx > 0) || style === 'sleepy') {
          const arc = add(p, new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), M(0x10253a), x, ey - (style === 'sleepy' ? 0.02 : 0), fz - 0.05);
          if (style === 'sleepy') arc.rotation.z = Math.PI;
          continue;
        }
        add(p, new THREE.SphereGeometry(0.11, 12, 10), white, x, ey, fz);
        if (style === 'heart') { const h = add(p, new THREE.SphereGeometry(0.06, 8, 6), M(0xff4f8b), x, ey, fz - 0.1); h.scale.set(1.2, 1, 0.5); }
        else add(p, new THREE.SphereGeometry(0.055, 8, 6), M(0x10253a), x, ey, fz - 0.09);
        if (style === 'sparkle') add(p, new THREE.SphereGeometry(0.022, 6, 5), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), x + 0.025, ey + 0.03, fz - 0.14);
      }
      if (style === 'shades') add(p, new THREE.BoxGeometry(ex * 2, 0.03, 0.03), M(0x10253a), 0, ey + 0.03, fz - 0.06);
    }
    function hair(p, style, c, y, r) {
      const m = M(c, { roughness: 0.85 });
      if (style === 'none') return;
      if (style === 'short' || style === 'spiky' || style === 'mohawk') {
        const cap = add(p, new THREE.SphereGeometry(r * 1.04, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.2), m, 0, y + 0.02, 0.02);
        if (style === 'spiky') for (let i = 0; i < 7; i++) { const s = add(p, new THREE.ConeGeometry(0.08, 0.25, 6), m, Math.cos(i) * 0.2, y + 0.33, Math.sin(i * 1.7) * 0.18); s.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4); }
        if (style === 'mohawk') { cap.scale.set(0.35, 1, 1); for (let i = 0; i < 5; i++) add(p, new THREE.ConeGeometry(0.07, 0.32, 6), m, 0, y + 0.4 - Math.abs(i - 2) * 0.04, -0.25 + i * 0.13); }
        return;
      }
      const top = add(p, new THREE.SphereGeometry(r * 1.07, 18, 12, 0, Math.PI * 2, 0, Math.PI / 1.9), m, 0, y + 0.02, 0.03);
      if (style === 'bob') { const b = add(p, new THREE.CylinderGeometry(r * 1.1, r * 1.15, 0.38, 18, 1, true), m, 0, y - 0.12, 0.04); b.material.side = THREE.DoubleSide; }
      if (style === 'long') add(p, new THREE.BoxGeometry(r * 2.1, 0.75, 0.25), m, 0, y - 0.3, 0.27);
      if (style === 'bun') add(p, new THREE.SphereGeometry(0.17, 12, 10), m, 0, y + r + 0.08, 0.1);
      if (style === 'ponytail') { const t = add(p, new THREE.ConeGeometry(0.14, 0.6, 10), m, 0, y - 0.05, 0.5); t.rotation.x = -0.5 + Math.PI; }
      if (style === 'curly' || style === 'afro') { const n = style === 'afro' ? 12 : 9, R = style === 'afro' ? r * 1.25 : r * 1.05; for (let i = 0; i < n; i++) { const a2 = i / n * Math.PI * 2; add(p, new THREE.SphereGeometry(style === 'afro' ? 0.17 : 0.12, 10, 8), m, Math.cos(a2) * R, y + 0.12 + (i % 2) * 0.1, Math.sin(a2) * R * 0.9 + 0.05); } if (style === 'afro') top.scale.setScalar(1.25); }
    }
    function hat(p, style, y, r) {
      if (style === 'none') return;
      if (style === 'straw') { add(p, new THREE.CylinderGeometry(r * 1.7, r * 1.7, 0.04, 20), M(0xe8c15e), 0, y, 0); add(p, new THREE.CylinderGeometry(r * 0.85, r * 0.95, 0.25, 16), M(0xe8c15e), 0, y + 0.13, 0); add(p, new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.06, 16), M(0xe2412f), 0, y + 0.05, 0); }
      if (style === 'cap') { add(p, new THREE.SphereGeometry(r * 1.02, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3d7be0), 0, y - 0.12, 0); add(p, new THREE.BoxGeometry(r * 1.2, 0.04, 0.35), M(0x3d7be0), 0, y - 0.1, -r * 0.95); }
      if (style === 'flowers') for (let i = 0; i < 8; i++) { const a2 = i / 8 * Math.PI * 2; add(p, new THREE.SphereGeometry(0.075, 8, 6), M([0xff4f8b, 0xffd23f, 0xffffff, 0xff8a3d][i % 4]), Math.cos(a2) * r * 0.9, y - 0.05, Math.sin(a2) * r * 0.9); }
      if (style === 'pirate') { const h = add(p, new THREE.CylinderGeometry(r * 0.5, r * 1.3, 0.35, 3), M(0x1d2b36), 0, y + 0.08, 0); h.rotation.y = Math.PI / 2; add(p, new THREE.SphereGeometry(0.07, 8, 6), M(0xffffff), 0, y + 0.12, -r * 0.6); }
      if (style === 'crown') { add(p, new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.2, 10, 1, true), M(0xffcf3a, { metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }), 0, y + 0.05, 0); for (let i = 0; i < 5; i++) { const a2 = i / 5 * Math.PI * 2; add(p, new THREE.ConeGeometry(0.06, 0.16, 5), M(0xffcf3a, { metalness: 0.5, roughness: 0.3 }), Math.cos(a2) * r * 0.75, y + 0.23, Math.sin(a2) * r * 0.75); } }
    }
    if (bake) bake(body);
    g.userData.body = body;
    g.userData.arms = arms;
    return g;
  }

  root.AVATAR = { SPECIES, SKIN, BODY, HAIRCOL, HAIR, EYES, OUTFIT, HAT, GENDERS, SLOTS, DEFAULT_BODY, defaults, clean, find, itemId, canUse, shopItems, speciesFor, build };
})(typeof globalThis !== 'undefined' ? globalThis : this);

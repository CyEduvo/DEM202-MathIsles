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
    { id: 'sk1', hex: '#fbe0c8', name: 'Fair' }, { id: 'sk2', hex: '#efc29b', name: 'Light' },
    { id: 'sk7', hex: '#e0aa7e', name: 'Warm beige' }, { id: 'sk3', hex: '#c98d60', name: 'Tan' },
    { id: 'sk8', hex: '#b5774a', name: 'Golden brown' }, { id: 'sk4', hex: '#a86c42', name: 'Brown' },
    { id: 'sk5', hex: '#7c4b2b', name: 'Dark brown' }, { id: 'sk6', hex: '#57341e', name: 'Deep brown' },
    { id: 'sk9', hex: '#8fd9b6', name: 'Sea green (fun)' }, { id: 'sk10', hex: '#b9a6f2', name: 'Lilac (fun)' }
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
    { id: 'h3', hex: '#9a6a3a', name: 'Light brown' }, { id: 'h9', hex: '#8a3b1e', name: 'Auburn' },
    { id: 'h4', hex: '#e7c26a', name: 'Blonde' }, { id: 'h5', hex: '#c4452d', name: 'Red' },
    { id: 'h10', hex: '#9aa3ad', name: 'Grey' }, { id: 'h8', hex: '#f2f2f2', name: 'White' },
    { id: 'h6', hex: '#3d7be0', name: 'Blue' }, { id: 'h11', hex: '#19b3b0', name: 'Teal' },
    { id: 'h7', hex: '#ff6fae', name: 'Pink' }, { id: 'h12', hex: '#8f5bd6', name: 'Purple' },
    { id: 'h13', hex: '#2f8a4c', name: 'Green' }, { id: 'h14', hex: '#f08a24', name: 'Orange' }
  ];
  const EYECOL = [
    { id: 'e1', hex: '#4a2c17', name: 'Brown' }, { id: 'e2', hex: '#16110e', name: 'Black' },
    { id: 'e3', hex: '#7a5a2a', name: 'Hazel' }, { id: 'e4', hex: '#2f7fd6', name: 'Blue' },
    { id: 'e5', hex: '#3e9a4f', name: 'Green' }, { id: 'e6', hex: '#7d8a96', name: 'Grey' },
    { id: 'e7', hex: '#8f5bd6', name: 'Violet' }, { id: 'e8', hex: '#e2412f', name: 'Ruby' }
  ];
  const TOPCOL = [{ id: 'auto', hex: '#fff8e8', name: 'Outfit colour' }].concat(BODY.map(b => ({ id: 'c' + b.id.slice(1), hex: b.hex, name: b.name })),
    [{ id: 'c11', hex: '#1d2b36', name: 'Navy' }, { id: 'c12', hex: '#ffffff', name: 'White' }, { id: 'c13', hex: '#ffd23f', name: 'Sunny yellow' }]);
  // price 0 = free for everyone
  const FACE = [
    { id: 'round', name: 'Round', price: 0 }, { id: 'oval', name: 'Oval', price: 0 }, { id: 'wide', name: 'Wide', price: 0 },
    { id: 'square', name: 'Square', price: 0 }, { id: 'heart', name: 'Heart', price: 0 }, { id: 'long', name: 'Long', price: 0 }
  ];
  const HAIR = [
    { id: 'none', name: 'No hair', price: 0 }, { id: 'buzz', name: 'Buzz cut', price: 0 }, { id: 'short', name: 'Short', price: 0 },
    { id: 'side', name: 'Side part', price: 0 }, { id: 'spiky', name: 'Spiky', price: 0 }, { id: 'bob', name: 'Bob', price: 0 },
    { id: 'long', name: 'Long', price: 0 }, { id: 'bun', name: 'Top bun', price: 0 }, { id: 'pigtails', name: 'Pigtails', price: 0 },
    { id: 'hijab', name: 'Tudung', price: 0 },
    { id: 'curly', name: 'Curly', price: 200 }, { id: 'ponytail', name: 'Ponytail', price: 200 }, { id: 'wavy', name: 'Long waves', price: 200 },
    { id: 'quiff', name: 'Quiff', price: 250 }, { id: 'braids', name: 'Two braids', price: 250 }, { id: 'twinbuns', name: 'Space buns', price: 250 },
    { id: 'mohawk', name: 'Mohawk', price: 300 }, { id: 'afro', name: 'Big curls', price: 300 }
  ];
  const BROWS = [
    { id: 'soft', name: 'Soft', price: 0 }, { id: 'bold', name: 'Bold', price: 0 }, { id: 'arched', name: 'Arched', price: 0 },
    { id: 'straight', name: 'Straight', price: 0 }, { id: 'worried', name: 'Worried', price: 0 }, { id: 'none', name: 'None', price: 0 }
  ];
  const EYES = [
    { id: 'round', name: 'Round', price: 0 }, { id: 'big', name: 'Big', price: 0 }, { id: 'lashes', name: 'Lashes', price: 0 },
    { id: 'happy', name: 'Happy', price: 0 }, { id: 'sleepy', name: 'Sleepy', price: 0 }, { id: 'cool', name: 'Cool', price: 0 },
    { id: 'wink', name: 'Wink', price: 150 }, { id: 'sparkle', name: 'Sparkle', price: 200 }, { id: 'heart', name: 'Hearts', price: 300 }, { id: 'shades', name: 'Sunglasses', price: 400 }
  ];
  const MOUTH = [
    { id: 'smile', name: 'Smile', price: 0 }, { id: 'grin', name: 'Big grin', price: 0 }, { id: 'open', name: 'Excited', price: 0 },
    { id: 'neutral', name: 'Calm', price: 0 }, { id: 'smirk', name: 'Smirk', price: 0 }, { id: 'oh', name: 'Surprised', price: 0 },
    { id: 'tongue', name: 'Cheeky', price: 100 }
  ];
  const CHEEKS = [{ id: 'none', name: 'None', price: 0 }, { id: 'blush', name: 'Rosy', price: 0 }, { id: 'freckles', name: 'Freckles', price: 0 }];
  const OUTFIT = [
    { id: 'tee', name: 'T-shirt', price: 0, hex: '#ffffff', trim: '#19b3b0' },
    { id: 'aloha_red', name: 'Red aloha shirt', price: 0, hex: '#ff6b4a', trim: '#ffe14d' },
    { id: 'aloha_blue', name: 'Blue aloha shirt', price: 0, hex: '#3d7be0', trim: '#ffffff' },
    { id: 'tank', name: 'Tank top', price: 0, hex: '#2fbf4a', trim: '#2fbf4a' },
    { id: 'stripes', name: 'Sailor stripes', price: 0, hex: '#ffffff', trim: '#26406e' },
    { id: 'dress', name: 'Sundress', price: 0, hex: '#ff8a3d', trim: '#fff3c4' },
    { id: 'jersey', name: 'Sports jersey', price: 200, hex: '#e2412f', trim: '#ffffff' },
    { id: 'overalls', name: 'Dungarees', price: 250, hex: '#3d6fb6', trim: '#ffd23f' },
    { id: 'hoodie', name: 'Hoodie', price: 300, hex: '#8f5bd6', trim: '#d9c4ff' },
    { id: 'labcoat', name: 'Scientist coat', price: 350, hex: '#f4f7fa', trim: '#19b3b0' },
    { id: 'vest', name: 'Life vest', price: 400, hex: '#ff9a1f', trim: '#fff3d6' },
    { id: 'wetsuit', name: 'Surf wetsuit', price: 500, hex: '#1d2b36', trim: '#19c3c0' },
    { id: 'suit', name: 'Smart suit', price: 600, hex: '#26324a', trim: '#e2412f' },
    { id: 'hero', name: 'Hero suit and cape', price: 750, hex: '#e2412f', trim: '#ffd23f' }
  ];
  const BOTTOM = [
    { id: 'shorts', name: 'Denim shorts', price: 0, hex: '#3d6fb6' }, { id: 'khaki', name: 'Khaki shorts', price: 0, hex: '#c9a86a' },
    { id: 'jeans', name: 'Jeans', price: 0, hex: '#2f5d9c' }, { id: 'trousers', name: 'Dark trousers', price: 0, hex: '#2b2f3a' },
    { id: 'skirt', name: 'Pink skirt', price: 0, hex: '#ff7fb0' }, { id: 'longskirt', name: 'Long skirt', price: 0, hex: '#26406e' },
    { id: 'board', name: 'Board shorts', price: 150, hex: '#19c3c0' }
  ];
  const SHOES = [
    { id: 'sneakers', name: 'Red trainers', price: 0, hex: '#e2412f' }, { id: 'white', name: 'White trainers', price: 0, hex: '#f4f4f4' },
    { id: 'sandals', name: 'Sandals', price: 0, hex: '#8a5228' }, { id: 'barefoot', name: 'Barefoot', price: 0 },
    { id: 'boots', name: 'Explorer boots', price: 150, hex: '#6b4226' }, { id: 'flippers', name: 'Flippers', price: 300, hex: '#ffd23f' },
    { id: 'gold', name: 'Gold trainers', price: 600, hex: '#ffcf3a' }
  ];
  const HAT = [
    { id: 'none', name: 'No hat', price: 0 }, { id: 'headband', name: 'Headband', price: 0 }, { id: 'songkok', name: 'Songkok', price: 0 },
    { id: 'bow', name: 'Big bow', price: 100 }, { id: 'beanie', name: 'Beanie', price: 150 },
    { id: 'straw', name: 'Straw hat', price: 200 }, { id: 'cap', name: 'Sports cap', price: 250 },
    { id: 'flowers', name: 'Flower crown', price: 350 }, { id: 'pirate', name: 'Pirate hat', price: 600 }, { id: 'crown', name: 'Golden crown', price: 1250 }
  ];
  const ACC = [
    { id: 'none', name: 'Nothing', price: 0 }, { id: 'glasses', name: 'Round glasses', price: 0 },
    { id: 'bowtie', name: 'Bow tie', price: 100 }, { id: 'lei', name: 'Flower necklace', price: 150 }, { id: 'specs', name: 'Square glasses', price: 150 },
    { id: 'scarf', name: 'Scarf', price: 200 }, { id: 'headphones', name: 'Headphones', price: 250 },
    { id: 'backpack', name: 'Backpack', price: 300 }, { id: 'medal', name: 'Gold medal', price: 500 }
  ];
  const GENDERS = [
    { id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }, { id: 'other', name: 'Other' }, { id: 'unsaid', name: 'Prefer not to say' }
  ];
  const DEFAULT_BODY = { human: 'b1', turtle: 'b1', crab: 'b4', frog: 'b1', parrot: 'b4', monkey: 'b9', bear: 'b9', robot: 'b10', dragon: 'b5' };
  const SLOTS = { species: SPECIES, skin: SKIN, body: BODY, face: FACE, hair: HAIR, hairColor: HAIRCOL, brows: BROWS, eyes: EYES, eyeColor: EYECOL,
    mouth: MOUTH, cheeks: CHEEKS, outfit: OUTFIT, topColor: TOPCOL, bottom: BOTTOM, shoes: SHOES, hat: HAT, acc: ACC };
  const SLOT_NAMES = { species: 'Character', skin: 'Skin', body: 'Colour', face: 'Face shape', hair: 'Hair', hairColor: 'Hair colour', brows: 'Eyebrows', eyes: 'Eyes',
    eyeColor: 'Eye colour', mouth: 'Mouth', cheeks: 'Cheeks', outfit: 'Top', topColor: 'Top colour', bottom: 'Bottoms', shoes: 'Shoes', hat: 'Hat', acc: 'Extra' };

  function defaults(gender) {
    const f = gender === 'female', m = gender === 'male';
    return { species: 'human', skin: 'sk2', body: 'b1', face: f ? 'oval' : 'round', hair: f ? 'long' : m ? 'short' : 'bun', hairColor: 'h2', brows: 'soft',
      eyes: f ? 'lashes' : 'round', eyeColor: 'e1', mouth: 'smile', cheeks: 'blush', outfit: 'aloha_red', topColor: 'auto', bottom: f ? 'skirt' : 'shorts',
      shoes: 'sneakers', hat: 'none', acc: 'none' };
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
    for (const slot in SLOTS) if (slot !== 'species') SLOTS[slot].forEach(it => { if (it.price) out.push({ slot, id: it.id, name: it.name, price: it.price, key: itemId(slot, it.id) }); });
    return out.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  }
  const speciesFor = island => SPECIES.find(s => s.unlock === island);

  // ---------------- 3D: build a character from the choices ----------------
  // Returns a group with userData.body (a group that leans and squashes) and userData.arms ([[group, side]]).
  // The character faces -z.
  function build(THREE, a, bake) {
    a = clean(a);
    const C = hex => new THREE.Color(hex);
    const col = (slot, id) => C((find(slot, id) || {}).hex || '#ffffff');
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, flatShading: false }, o));
    const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const arms = [];
    const sp = a.species, human = sp === 'human';
    const skin = col('skin', a.skin), fur = col('body', a.body), hairC = col('hairColor', a.hairColor);
    const outfit = find('outfit', a.outfit);
    const topHex = a.topColor === 'auto' ? outfit.hex : find('topColor', a.topColor).hex;
    const topC = C(topHex), trimC = C(outfit.trim);
    const ink = M(0x1b1410, { roughness: 0.5 });
    const browC = hairC.clone().multiplyScalar(0.7);

    // head: a sphere shaped by the face choice. head = { y, z, r, sx, sy, sz, flat }
    let head = { y: 1.5, z: 0, r: 0.42, sx: 1, sy: 1, sz: 1, flat: false };
    const SHAPE = { round: [1, 1, 1, 0, 0], oval: [0.93, 1.08, 0.96, 0, 0.08], wide: [1.1, 0.95, 1, 0, 0], square: [1, 0.98, 1, 0.72, 0], heart: [1.05, 1.03, 1, 0, 0.32], long: [0.9, 1.15, 0.95, 0, 0.12] };
    function headGeo(r, shape) {
      const s = SHAPE[shape] || SHAPE.round, geo = new THREE.SphereGeometry(r, 30, 22), p = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).divideScalar(r);
        if (s[3]) { v.x = Math.sign(v.x) * Math.pow(Math.abs(v.x), s[3]); v.y = Math.sign(v.y) * Math.pow(Math.abs(v.y), s[3] + 0.1); v.z = Math.sign(v.z) * Math.pow(Math.abs(v.z), s[3]); v.multiplyScalar(0.94); }
        if (s[4] && v.y < 0) { const k = 1 + s[4] * v.y; v.x *= k; v.z *= k; }
        v.set(v.x * s[0], v.y * s[1], v.z * s[2]).multiplyScalar(r);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      return { geo, sx: s[0] * (s[3] ? 1.02 : 1), sy: s[1], sz: s[2] * (s[3] ? 1.03 : 1) };
    }
    // a group sitting on the face at (x, y) from the head's centre, turned to face outwards
    function facePart(x, y) {
      const p = new THREE.Group();
      if (head.flat) { p.position.set(x, head.y + y, head.z + head.flatZ); body.add(p); return p; }
      const R = head.r, ex = x / (R * head.sx), ey = y / (R * head.sy), k = Math.max(0.05, 1 - ex * ex - ey * ey);
      const z = -R * head.sz * Math.sqrt(k);
      p.position.set(x, head.y + y, head.z + z);
      p.rotation.set(Math.asin(Math.max(-0.9, Math.min(0.9, ey))) * 0.85, -Math.asin(Math.max(-0.9, Math.min(0.9, ex))) * 0.9, 0, 'YXZ');
      body.add(p);
      return p;
    }
    // ---- face features ----
    function eyes(style, ex, ey, size = 1) {
      const iris = M(col('eyeColor', a.eyeColor), { roughness: 0.3 }), white = M(0xffffff, { roughness: 0.35 });
      const lid = M(human ? skin : fur);
      for (const sx of [-1, 1]) {
        const p = facePart(sx * ex, ey);
        const S = size * (style === 'big' ? 1.22 : 1);
        if (style === 'shades') continue;
        if (style === 'happy' || (style === 'wink' && sx > 0)) {
          add(p, new THREE.TorusGeometry(0.055 * S, 0.017, 6, 14, Math.PI), ink, 0, -0.02, -0.004);
          continue;
        }
        const sc = add(p, new THREE.SphereGeometry(0.082 * S, 16, 12), white, 0, 0, 0.012); sc.scale.set(1, 1.18, 0.42);
        const ir = add(p, new THREE.SphereGeometry(0.056 * S, 14, 10), style === 'heart' ? M(0xff4f8b) : iris, 0, -0.008, -0.016); ir.scale.set(1, 1.1, 0.4);
        add(p, new THREE.SphereGeometry(0.03 * S, 10, 8), ink, 0, -0.008, -0.03).scale.set(1, 1.1, 0.4);
        add(p, new THREE.SphereGeometry(0.016 * S, 8, 6), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), 0.022 * S, 0.028 * S, -0.038);
        if (style === 'sparkle') { add(p, new THREE.SphereGeometry(0.01 * S, 6, 5), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), -0.02 * S, -0.03 * S, -0.038); }
        if (style === 'sleepy' || style === 'cool') {   // an eyelid over the top of the eye
          const l = add(p, new THREE.SphereGeometry(0.09 * S, 14, 8, 0, Math.PI * 2, 0, style === 'sleepy' ? Math.PI * 0.5 : Math.PI * 0.36), lid, 0, 0, 0.0);
          l.scale.set(1.04, 1.2, 0.52); l.rotation.x = -0.15;
          add(p, new THREE.BoxGeometry(0.17 * S, 0.014, 0.02), ink, 0, style === 'sleepy' ? 0 : 0.045 * S, -0.03);
        }
        if (style === 'lashes') for (let i = 0; i < 3; i++) { const b = add(p, new THREE.BoxGeometry(0.012, 0.05, 0.012), ink, sx * (0.04 + i * 0.022) * S, (0.085 - i * 0.012) * S, -0.015); b.rotation.z = -sx * (0.5 + i * 0.35); }
      }
      if (style === 'shades') {
        const p = facePart(0, ey), lens = M(0x10253a, { roughness: 0.15, metalness: 0.3 });
        for (const sx of [-1, 1]) add(p, new THREE.BoxGeometry(0.17, 0.11, 0.03), lens, sx * ex * 0.95, 0, -0.03);
        add(p, new THREE.BoxGeometry(ex * 2, 0.025, 0.03), lens, 0, 0.03, -0.03);
      }
    }
    function brows(style, ex, ey) {
      if (style === 'none') return;
      const m = M(browC, { roughness: 0.8 });
      for (const sx of [-1, 1]) {
        const p = facePart(sx * ex, ey);
        const w = style === 'bold' ? 0.13 : 0.11, t = style === 'bold' ? 0.035 : style === 'soft' ? 0.018 : 0.024;
        if (style === 'arched') { const b = add(p, new THREE.TorusGeometry(0.06, t * 0.55, 5, 10, Math.PI * 0.8), m, 0, -0.03, -0.006); b.rotation.z = Math.PI * 0.1; continue; }
        const b = add(p, new THREE.BoxGeometry(w, t, 0.02), m, 0, 0, -0.006);
        b.rotation.z = style === 'worried' ? sx * 0.28 : style === 'straight' ? 0 : -sx * 0.1;
      }
    }
    function mouth(style, my) {
      const p = facePart(0, my), dark = M(0x5a1f1a, { roughness: 0.5 }), teeth = M(0xffffff), tongue = M(0xff7a8a);
      if (style === 'smile' || style === 'tongue') { const s = add(p, new THREE.TorusGeometry(0.07, 0.016, 6, 16, Math.PI), dark, 0, 0.02, -0.004); s.rotation.z = Math.PI; if (style === 'tongue') add(p, new THREE.SphereGeometry(0.035, 10, 8), tongue, 0.012, -0.06, -0.01).scale.set(1, 1.1, 0.6); }
      else if (style === 'grin') { const d = add(p, new THREE.CircleGeometry(0.085, 18, Math.PI, Math.PI), dark, 0, 0.01, -0.006); d.rotation.y = Math.PI; const t = add(p, new THREE.BoxGeometry(0.15, 0.025, 0.01), teeth, 0, -0.002, -0.01); t.userData.k = 1; add(p, new THREE.SphereGeometry(0.03, 8, 6), tongue, 0, -0.055, -0.007).scale.set(1.3, 0.6, 0.3); }
      else if (style === 'open') { add(p, new THREE.SphereGeometry(0.055, 14, 10), dark, 0, -0.01, 0).scale.set(1.15, 1, 0.35); add(p, new THREE.SphereGeometry(0.03, 10, 8), tongue, 0, -0.035, -0.01).scale.set(1.3, 0.7, 0.4); }
      else if (style === 'neutral') add(p, new THREE.BoxGeometry(0.1, 0.018, 0.02), dark, 0, 0, -0.004);
      else if (style === 'oh') { const o = add(p, new THREE.TorusGeometry(0.03, 0.013, 6, 14), dark, 0, -0.01, -0.004); o.scale.y = 1.25; }
      else if (style === 'smirk') { const s = add(p, new THREE.TorusGeometry(0.06, 0.015, 6, 14, Math.PI * 0.7), dark, 0.02, 0.02, -0.004); s.rotation.z = Math.PI * 1.15; }
    }
    function cheeks(style, cx, cy) {
      if (style === 'none') return;
      for (const sx of [-1, 1]) {
        const p = facePart(sx * cx, cy);
        if (style === 'blush') add(p, new THREE.SphereGeometry(0.05, 12, 8), M(skin.clone().lerp(C('#ff6f8f'), 0.5)), 0, 0, 0.005).scale.set(1.3, 0.75, 0.2);
        else for (let i = 0; i < 4; i++) add(p, new THREE.SphereGeometry(0.011, 6, 5), M(skin.clone().multiplyScalar(0.62)), (i % 2 ? 0.03 : -0.02) + i * 0.006, (i < 2 ? 0.02 : -0.015), -0.002);
      }
    }
    // ---- hair, made to sit on the head ----
    function hair(style) {
      if (style === 'none') return;
      const m = M(hairC, { roughness: 0.75 }), R = head.r, Y = head.y;
      // The cap is a sphere cut open at the face. The cut is tilted back far enough that the front
      // hairline sits above the eyebrows (BROW_TOP above the head's centre) on every face shape.
      // The tilt goes into the geometry before the cap is stretched to the face shape, so the cap
      // keeps the head's own shape and no scalp shows through.
      const BROW_TOP = 0.215;
      const cap = (thetaLen, tilt, grow = 1.06, sx = 1) => {
        if (a.face === 'square') grow *= 1.045;   // the square head's corners reach further out than a sphere
        const phi = Math.PI * thetaLen, front = Math.acos(Math.min(0.97, BROW_TOP / (R * grow * head.sy)));
        const geo = new THREE.SphereGeometry(R * grow, 26, 16, 0, Math.PI * 2, 0, phi);
        geo.rotateX(Math.max(tilt, phi - front));
        const c = add(body, geo, m, 0, Y + 0.01, 0.01);
        c.scale.set(head.sx * sx, head.sy, head.sz); return c;
      };
      const curtain = (yTop, yBot, flare, gap, back = 0) => {   // hair falling down the sides and back, open at the face
        const pts = [], n = 8;
        for (let i = 0; i <= n; i++) { const t = i / n, y = yTop + (yBot - yTop) * t; const hr = Math.sqrt(Math.max(0.02, 1 - Math.pow((y - Y) / (R * head.sy * 1.05), 2))) * R * 1.07 * head.sx; pts.push(new THREE.Vector2(Math.max(hr, R * 0.62) + flare * t * t + 0.015, y)); }
        pts.reverse();
        const geo = new THREE.LatheGeometry(pts, 26, Math.PI + gap / 2, Math.PI * 2 - gap);
        const mm = m.clone(); mm.side = THREE.DoubleSide;
        const c = add(body, geo, mm, 0, 0, 0.02 + back); c.scale.z = head.sz;
        return c;
      };
      const lock = (x, y, z, sx, sy, sz, rz = 0) => { const l = add(body, new THREE.SphereGeometry(0.1, 12, 10), m, x, y, z); l.scale.set(sx, sy, sz); l.rotation.z = rz; return l; };
      if (style === 'hijab') {
        const sm = M(hairC, { roughness: 0.85, side: THREE.DoubleSide });
        const wrap = add(body, new THREE.SphereGeometry(R * 1.14, 28, 20, Math.PI * 1.5 + 0.78, Math.PI * 2 - 1.56, 0, Math.PI * 0.86), sm, 0, Y - 0.01, 0.02);
        wrap.scale.set(head.sx, head.sy * 1.02, head.sz);
        add(body, new THREE.SphereGeometry(R * 1.15, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.3), sm, 0, Y - 0.01, 0.02).scale.set(head.sx, head.sy, head.sz);
        add(body, new THREE.CylinderGeometry(0.3, 0.52, 0.42, 24, 1, true), sm, 0, 1.02, 0.03);
        add(body, new THREE.CylinderGeometry(0.52, 0.53, 0.03, 24), sm, 0, 0.8, 0.03);
        return;
      }
      if (style === 'buzz') { cap(0.5, 0.42, 1.025); return; }
      if (style === 'mohawk') { cap(0.48, 0.42, 1.03, 0.3); for (let i = 0; i < 6; i++) { const c = add(body, new THREE.ConeGeometry(0.085, 0.36, 6), m, 0, Y + R * 0.95 - Math.abs(i - 2.5) * 0.03, -0.25 + i * 0.1); c.rotation.x = -0.3 + i * 0.12; } return; }
      const c = cap(style === 'short' || style === 'spiky' || style === 'side' || style === 'quiff' ? 0.55 : 0.6, 0.36);
      if (style === 'short') { for (let i = -2; i <= 2; i++) lock(i * 0.09, Y + R * 0.72, -R * 0.68 + Math.abs(i) * 0.03, 0.75, 0.55, 0.5, i * 0.15); }
      if (style === 'side') { lock(-0.08, Y + R * 0.7, -R * 0.72, 2.2, 0.55, 0.7, -0.25); lock(0.16, Y + R * 0.78, -R * 0.6, 1.2, 0.5, 0.6, -0.2); }
      if (style === 'quiff') { const q = lock(0.03, Y + R * 0.8, -R * 0.62, 2.0, 0.75, 1.3); q.rotation.x = -0.75; lock(0.18, Y + R * 0.72, -R * 0.55, 1.1, 0.6, 0.9, -0.3); }
      if (style === 'spiky') for (let i = 0; i < 9; i++) { const a2 = i / 9 * Math.PI * 2; const s = add(body, new THREE.ConeGeometry(0.075, 0.26, 6), m, Math.cos(a2) * 0.2, Y + R * 0.86, Math.sin(a2) * 0.18 + 0.04); s.rotation.set(Math.sin(a2) * 0.6, 0, -Math.cos(a2) * 0.6); }
      if (style === 'bob') { curtain(Y + 0.02, Y - 0.28, 0.06, 1.5); for (let i = -2; i <= 2; i++) lock(i * 0.1, Y + R * 0.68, -R * 0.7 + Math.abs(i) * 0.04, 0.8, 0.5, 0.45); }
      if (style === 'long' || style === 'wavy') {
        curtain(Y + 0.02, Y - 0.62, style === 'wavy' ? 0.14 : 0.08, 1.45, 0.02);
        for (let i = -2; i <= 2; i++) lock(i * 0.1, Y + R * 0.68, -R * 0.7 + Math.abs(i) * 0.04, 0.8, 0.5, 0.45);
        if (style === 'wavy') for (let i = 0; i < 9; i++) { const a2 = Math.PI * 0.2 + i / 8 * Math.PI * 1.6 - Math.PI / 2; lock(Math.cos(a2) * 0.44, Y - 0.6, Math.sin(a2) * 0.4 + 0.04, 0.6, 0.55, 0.6); }
      }
      if (style === 'bun') { add(body, new THREE.SphereGeometry(0.16, 14, 12), m, 0, Y + R * 1.05, 0.12); add(body, new THREE.TorusGeometry(0.1, 0.03, 6, 14), M(0xff4f8b), 0, Y + R * 0.95, 0.1).rotation.x = Math.PI / 2 - 0.4; }
      if (style === 'twinbuns') for (const sx of [-1, 1]) add(body, new THREE.SphereGeometry(0.14, 14, 12), m, sx * 0.26, Y + R * 0.92, 0.06);
      if (style === 'ponytail') { add(body, new THREE.SphereGeometry(0.06, 8, 6), M(0xff4f8b), 0, Y + 0.12, R * 0.95); const t = add(body, new THREE.ConeGeometry(0.13, 0.62, 12), m, 0, Y - 0.2, R * 1.08); t.rotation.x = Math.PI - 0.25; }
      if (style === 'pigtails') for (const sx of [-1, 1]) { const t = add(body, new THREE.ConeGeometry(0.11, 0.48, 12), m, sx * 0.46, Y - 0.16, 0.08); t.rotation.set(Math.PI, 0, -sx * 0.35); add(body, new THREE.SphereGeometry(0.05, 8, 6), M(0xffd23f), sx * 0.42, Y + 0.04, 0.08); }
      if (style === 'braids') { curtain(Y + 0.02, Y - 0.12, 0.03, 1.5); for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) add(body, new THREE.SphereGeometry(0.065 - i * 0.004, 10, 8), m, sx * (0.34 - i * 0.012), Y - 0.2 - i * 0.1, -0.06 - i * 0.025).scale.set(1, 1.25, 1); }
      if (style === 'curly' || style === 'afro') {
        const big = style === 'afro', n = big ? 16 : 11, Rr = R * (big ? 1.22 : 1.04);
        if (big) { c.scale.multiplyScalar(1.22); c.position.y += 0.05; c.position.z += 0.04; }
        for (let i = 0; i < n; i++) {   // a ring of curls, lifted at the front so it stays above the eyebrows
          const a2 = i / n * Math.PI * 2, fr = Math.max(0, -Math.sin(a2)), rr = Rr * (1 - 0.3 * fr);
          add(body, new THREE.SphereGeometry(big ? 0.15 : 0.11, 10, 8), m, Math.cos(a2) * rr, Y + 0.14 + (i % 2) * 0.08 + fr * (big ? 0.2 : 0.16), Math.sin(a2) * rr * 0.9 + 0.08);
        }
        for (let i = -2; i <= 2; i++) add(body, new THREE.SphereGeometry(big ? 0.12 : 0.09, 10, 8), m, i * 0.1, Y + R * 0.78, -R * 0.62 + Math.abs(i) * 0.04);
      }
    }
    function hat(style, y, r) {
      if (style === 'none') return;
      if (style === 'straw') { add(body, new THREE.CylinderGeometry(r * 1.75, r * 1.8, 0.04, 24), M(0xe8c15e), 0, y, 0); add(body, new THREE.CylinderGeometry(r * 0.85, r * 0.98, 0.26, 18), M(0xe8c15e), 0, y + 0.13, 0); add(body, new THREE.CylinderGeometry(r * 0.99, r * 0.99, 0.07, 18), M(0xe2412f), 0, y + 0.05, 0); }
      if (style === 'cap') { add(body, new THREE.SphereGeometry(r * 1.05, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3d7be0), 0, y - 0.12, 0); const b = add(body, new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.035, 18, 1, false, Math.PI * 0.5, Math.PI), M(0x2b5fb8), 0, y - 0.1, -r * 0.6); b.scale.z = 0.9; add(body, new THREE.SphereGeometry(0.04, 8, 6), M(0xffffff), 0, y + r * 0.9 - 0.1, 0); }
      if (style === 'flowers') for (let i = 0; i < 10; i++) { const a2 = i / 10 * Math.PI * 2; add(body, new THREE.SphereGeometry(0.07, 8, 6), M([0xff4f8b, 0xffd23f, 0xffffff, 0xff8a3d, 0x9b5de5][i % 5]), Math.cos(a2) * r * 0.92, y - 0.04, Math.sin(a2) * r * 0.92); }
      if (style === 'pirate') { const h = add(body, new THREE.CylinderGeometry(r * 0.55, r * 1.35, 0.36, 3), M(0x1d2b36), 0, y + 0.08, 0); h.rotation.y = Math.PI / 2; add(body, new THREE.SphereGeometry(0.07, 8, 6), M(0xffffff), 0, y + 0.12, -r * 0.62); add(body, new THREE.BoxGeometry(0.1, 0.02, 0.02), M(0xffffff), 0, y + 0.04, -r * 0.66); }
      if (style === 'crown') { const gm = M(0xffcf3a, { metalness: 0.55, roughness: 0.28, side: THREE.DoubleSide }); add(body, new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.2, 12, 1, true), gm, 0, y + 0.05, 0); for (let i = 0; i < 6; i++) { const a2 = i / 6 * Math.PI * 2; add(body, new THREE.ConeGeometry(0.06, 0.17, 5), gm, Math.cos(a2) * r * 0.78, y + 0.23, Math.sin(a2) * r * 0.78); add(body, new THREE.SphereGeometry(0.035, 8, 6), M([0xe2412f, 0x3d7be0, 0x2fbf4a][i % 3], { roughness: 0.2 }), Math.cos(a2) * r * 0.8, y + 0.06, Math.sin(a2) * r * 0.8); } }
      if (style === 'beanie') { add(body, new THREE.SphereGeometry(r * 1.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M(0xe2412f, { roughness: 0.9 }), 0, y - 0.16, 0.02); add(body, new THREE.TorusGeometry(r * 1.02, 0.05, 8, 22), M(0xfff3d6, { roughness: 0.9 }), 0, y - 0.13, 0.02).rotation.x = Math.PI / 2; add(body, new THREE.SphereGeometry(0.09, 10, 8), M(0xfff3d6, { roughness: 1 }), 0, y + r * 0.85, 0.02); }
      if (style === 'bow') { const bm = M(0xff4f8b); add(body, new THREE.SphereGeometry(0.06, 8, 6), bm, r * 0.45, y + 0.02, -r * 0.3); for (const sx of [-1, 1]) add(body, new THREE.ConeGeometry(0.1, 0.2, 8), bm, r * 0.45 + sx * 0.11, y + 0.02, -r * 0.3).rotation.z = sx * Math.PI / 2; }
      if (style === 'headband') { const t = add(body, new THREE.TorusGeometry(r * 1.03, 0.035, 6, 26, Math.PI * 1.2), M(0x19b3b0), 0, y - 0.1, 0.02); t.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI * -0.1); t.rotation.order = 'YXZ'; t.rotation.y = -Math.PI * 0.4; }
      if (style === 'songkok') { add(body, new THREE.CylinderGeometry(r * 0.86, r * 0.92, 0.24, 22), M(0x15161c, { roughness: 0.95 }), 0, y - 0.02, 0.03).rotation.x = 0.12; }
    }
    function accessory(style, A) {
      if (style === 'none') return;
      if (style === 'glasses' || style === 'specs') {
        const fm = M(style === 'specs' ? 0x1d2b36 : 0xc69a3a, { metalness: 0.3, roughness: 0.35 });
        for (const sx of [-1, 1]) {
          const p = facePart(sx * A.ex, A.ey);
          if (style === 'glasses') add(p, new THREE.TorusGeometry(0.08, 0.012, 6, 20), fm, 0, -0.005, -0.04);
          else { add(p, new THREE.BoxGeometry(0.18, 0.025, 0.02), fm, 0, 0.055, -0.04); add(p, new THREE.BoxGeometry(0.18, 0.02, 0.02), fm, 0, -0.065, -0.04); for (const s2 of [-1, 1]) add(p, new THREE.BoxGeometry(0.02, 0.13, 0.02), fm, s2 * 0.09, -0.005, -0.04); }
        }
        const b = facePart(0, A.ey + 0.02); add(b, new THREE.BoxGeometry(A.ex * 0.7, 0.015, 0.015), fm, 0, 0, -0.04);
        return;
      }
      if (style === 'headphones') { const hm = M(0x26324a, { roughness: 0.4 }); add(body, new THREE.TorusGeometry(A.hr * 1.08, 0.03, 6, 24, Math.PI), hm, 0, A.hy, 0.03); for (const sx of [-1, 1]) add(body, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14), M(0x19b3b0), sx * A.hr * 1.05, A.hy, 0.03).rotation.z = Math.PI / 2; return; }
      if (style === 'lei') { for (let i = 0; i < 14; i++) { const a2 = i / 14 * Math.PI * 2; add(body, new THREE.SphereGeometry(0.055, 8, 6), M([0xff4f8b, 0xffd23f, 0xffffff, 0xff8a3d][i % 4]), Math.cos(a2) * A.nr, A.ny - 0.04 - (Math.sin(a2) < 0 ? -Math.sin(a2) * 0.08 : 0), Math.sin(a2) * A.nr * 0.85); } return; }
      if (style === 'scarf') { const sm = M(0x3d7be0, { roughness: 0.9 }); add(body, new THREE.TorusGeometry(A.nr * 0.92, 0.07, 8, 20), sm, 0, A.ny, 0).rotation.x = Math.PI / 2; add(body, new THREE.BoxGeometry(0.12, 0.3, 0.05), sm, 0.12, A.ny - 0.17, -A.nr * 0.8).rotation.z = 0.15; return; }
      if (style === 'bowtie') { const bm = M(0xe2412f); add(body, new THREE.SphereGeometry(0.035, 8, 6), bm, 0, A.ny - 0.03, -A.nr * 0.95); for (const sx of [-1, 1]) add(body, new THREE.ConeGeometry(0.06, 0.12, 8), bm, sx * 0.065, A.ny - 0.03, -A.nr * 0.95).rotation.z = sx * Math.PI / 2; return; }
      if (style === 'backpack') { const bm = M(0xff8a3d); add(body, new THREE.BoxGeometry(0.46, 0.5, 0.2), bm, 0, A.ny - 0.32, A.back + 0.08); add(body, new THREE.BoxGeometry(0.3, 0.2, 0.06), M(0xffb238), 0, A.ny - 0.42, A.back + 0.2); for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.06, 0.5, 0.04), M(0x5b3416), sx * 0.17, A.ny - 0.25, -A.nr * 0.7); return; }
      if (style === 'medal') { add(body, new THREE.TorusGeometry(A.nr * 0.85, 0.022, 6, 20, Math.PI), M(0x3d7be0), 0, A.ny - 0.02, -0.02).rotation.set(Math.PI / 2 + 0.6, 0, 0); const md = add(body, new THREE.CylinderGeometry(0.08, 0.08, 0.025, 18), M(0xffcf3a, { metalness: 0.6, roughness: 0.25 }), 0, A.ny - 0.24, -A.nr * 1.02); md.rotation.x = Math.PI / 2; return; }
    }
    const armPair = (m, opts = {}) => {
      const len = opts.len || 0.42;
      for (const sx of [-1, 1]) {
        const arm = new THREE.Group(); arm.position.set(sx * (opts.x || 0.42), opts.y || 1.0, opts.z || 0);
        if (opts.sleeve) { const s = add(arm, new THREE.CylinderGeometry(0.095, 0.085, opts.sleeve, 10), opts.sleeveMat, 0, -opts.sleeve / 2 + 0.02, 0); s.userData.k = 1; }
        const up = add(arm, opts.geo ? opts.geo() : new THREE.CylinderGeometry(0.068, 0.062, len, 10), m); up.position.y = -len / 2;
        if (opts.flat) up.scale.set(1.6, 1, 0.5);
        add(arm, new THREE.SphereGeometry(opts.hand || 0.085, 12, 10), opts.handMat || m, 0, -len, 0);
        arm.rotation.z = sx * 0.28; arm.userData.dyn = true;
        body.add(arm); arms.push([arm, sx]);
      }
    };

    let A;   // where accessories go: eyes (ex, ey), neck (ny, nr), back of the body, head top (hy, hr)
    if (human) {
      // ----- legs, bottoms and shoes -----
      const bot = find('bottom', a.bottom), botM = M(C(bot.hex), { roughness: 0.8 }), skinM = M(skin);
      const fullLegs = a.outfit === 'wetsuit' || a.outfit === 'suit' || a.outfit === 'overalls' || bot.id === 'jeans' || bot.id === 'trousers';
      const legsM = a.outfit === 'wetsuit' ? M(0x1d2b36) : a.outfit === 'suit' ? M(0x26324a) : a.outfit === 'overalls' ? M(C(outfit.hex)) : botM;
      const forced = a.outfit === 'wetsuit' || a.outfit === 'suit' || a.outfit === 'overalls';
      const skirt = !forced && (a.outfit === 'dress' || bot.id === 'skirt' || bot.id === 'longskirt');
      for (const sx of [-1, 1]) {
        const x = sx * 0.14;
        if (fullLegs) add(body, new THREE.CylinderGeometry(0.1, 0.085, 0.5, 10), legsM, x, 0.37, 0);
        else {
          add(body, new THREE.CylinderGeometry(0.08, 0.07, 0.42, 10), skinM, x, 0.33, 0);
          if (!skirt) add(body, new THREE.CylinderGeometry(0.115, 0.11, 0.2, 10), botM, x, 0.52, 0);
        }
      }
      if (!skirt) add(body, new THREE.CylinderGeometry(0.29, 0.27, 0.16, 18), fullLegs ? legsM : botM, 0, 0.62, 0).scale.z = 0.8;
      if (skirt && a.outfit !== 'dress') { const s = add(body, new THREE.CylinderGeometry(0.27, bot.id === 'longskirt' ? 0.38 : 0.42, bot.id === 'longskirt' ? 0.5 : 0.3, 22, 1, true), M(C(bot.hex), { side: THREE.DoubleSide }), 0, bot.id === 'longskirt' ? 0.44 : 0.55, 0); s.scale.z = 0.85; }
      if (bot.id === 'board') for (let i = 0; i < 6; i++) add(body, new THREE.SphereGeometry(0.035, 6, 5), M(0xffffff), (i % 2 ? 1 : -1) * (0.1 + i * 0.02), 0.5 + (i % 3) * 0.05, -0.1).scale.z = 0.4;
      const sh = find('shoes', a.shoes);
      for (const sx of [-1, 1]) {
        const x = sx * 0.14;
        if (sh.id === 'barefoot') { add(body, new THREE.SphereGeometry(0.09, 10, 8), skinM, x, 0.06, -0.05).scale.set(0.9, 0.55, 1.5); continue; }
        if (sh.id === 'sandals') { add(body, new THREE.SphereGeometry(0.085, 10, 8), skinM, x, 0.07, -0.05).scale.set(0.9, 0.55, 1.5); add(body, new THREE.BoxGeometry(0.2, 0.035, 0.32), M(C(sh.hex)), x, 0.018, -0.05); add(body, new THREE.BoxGeometry(0.19, 0.03, 0.04), M(C(sh.hex)), x, 0.09, -0.1); continue; }
        if (sh.id === 'flippers') { const f = add(body, new THREE.BoxGeometry(0.24, 0.04, 0.55), M(C(sh.hex)), x, 0.03, -0.17); add(body, new THREE.SphereGeometry(0.1, 10, 8), M(C(sh.hex)), x, 0.08, -0.02).scale.set(1, 0.7, 1.2); continue; }
        const sm = M(C(sh.hex), sh.id === 'gold' ? { metalness: 0.5, roughness: 0.3 } : { roughness: 0.6 });
        if (sh.id === 'boots') add(body, new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10), sm, x, 0.16, 0);
        const sho = add(body, new THREE.SphereGeometry(0.11, 12, 10), sm, x, 0.075, -0.05); sho.scale.set(0.95, 0.68, 1.45);
        add(body, new THREE.BoxGeometry(0.21, 0.035, 0.32), M(sh.id === 'boots' ? 0x3a2414 : 0xffffff), x, 0.018, -0.05);
      }
      // ----- body and top -----
      const topM = M(topC, { roughness: 0.65 }), trimM = M(trimC, { roughness: 0.65 });
      const lathe = (pts, m, z = 0.8) => { const t = add(body, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24), m, 0, 0, 0); t.scale.z = z; return t; };
      const torsoPts = [[0.001, 0.62], [0.27, 0.62], [0.3, 0.7], [0.29, 0.84], [0.32, 0.98], [0.3, 1.06], [0.18, 1.13], [0.001, 1.15]];
      const coat = a.outfit === 'labcoat', suit = a.outfit === 'suit';
      const bodyM = a.outfit === 'overalls' ? M(0xffffff) : coat ? M(C(outfit.hex)) : topM;
      lathe(torsoPts, bodyM);
      if (a.outfit === 'dress') { const d = add(body, new THREE.CylinderGeometry(0.27, 0.48, 0.44, 24, 1, true), M(topC, { side: THREE.DoubleSide }), 0, 0.46, 0); d.scale.z = 0.85; add(body, new THREE.TorusGeometry(0.47, 0.03, 6, 24), trimM, 0, 0.25, 0).rotation.x = Math.PI / 2; }
      if (coat) { const c = add(body, new THREE.CylinderGeometry(0.31, 0.37, 0.4, 22, 1, true, Math.PI * 1.5 + 0.25, Math.PI * 2 - 0.5), M(C(outfit.hex), { side: THREE.DoubleSide }), 0, 0.46, 0); c.scale.z = 0.82; add(body, new THREE.BoxGeometry(0.16, 0.36, 0.02), topM, 0, 0.88, -0.255); add(body, new THREE.BoxGeometry(0.08, 0.06, 0.02), M(0x3d7be0), 0.16, 0.92, -0.25); }
      if (suit) { add(body, new THREE.BoxGeometry(0.16, 0.34, 0.02), M(0xffffff), 0, 0.92, -0.255); add(body, new THREE.BoxGeometry(0.05, 0.26, 0.02), M(a.topColor === 'auto' ? trimC : topC), 0, 0.9, -0.268); }
      if (a.outfit.startsWith('aloha')) { for (let i = 0; i < 12; i++) { const ang = (i / 12) * Math.PI * 1.6 - Math.PI * 0.8, y = 0.7 + (i % 3) * 0.12; const fl = add(body, new THREE.SphereGeometry(0.045, 8, 6), trimM, Math.sin(ang) * 0.31, y, -Math.cos(ang) * 0.25); fl.scale.set(1, 1, 0.4); fl.rotation.y = -ang; } for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.12, 0.05, 0.12), topM, sx * 0.08, 1.1, -0.17).rotation.set(0.3, 0, sx * 0.6); }
      if (a.outfit === 'stripes') for (let i = 0; i < 3; i++) { const s = add(body, new THREE.TorusGeometry(0.305, 0.02, 6, 24), trimM, 0, 0.72 + i * 0.12, 0); s.rotation.x = Math.PI / 2; s.scale.y = 0.8; }
      if (a.outfit === 'jersey') { for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.05, 0.4, 0.3), trimM, sx * 0.29, 0.83, 0); add(body, new THREE.TorusGeometry(0.15, 0.025, 6, 18), trimM, 0, 1.1, -0.02).rotation.x = Math.PI / 2; add(body, new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), trimM, 0, 0.88, -0.25).rotation.x = Math.PI / 2; }
      if (a.outfit === 'overalls') { const om = M(C(outfit.hex)); add(body, new THREE.BoxGeometry(0.34, 0.3, 0.04), om, 0, 0.78, -0.25); for (const sx of [-1, 1]) { add(body, new THREE.BoxGeometry(0.05, 0.36, 0.04), om, sx * 0.13, 0.95, -0.24); add(body, new THREE.SphereGeometry(0.025, 8, 6), M(0xffd23f, { metalness: 0.4 }), sx * 0.13, 0.9, -0.27); } }
      if (a.outfit === 'hoodie') { const h = add(body, new THREE.TorusGeometry(0.22, 0.08, 8, 18), topM, 0, 1.12, 0.12); h.rotation.x = Math.PI / 2 - 0.5; add(body, new THREE.BoxGeometry(0.3, 0.13, 0.03), M(topC.clone().multiplyScalar(0.85)), 0, 0.72, -0.25); for (const sx of [-1, 1]) add(body, new THREE.CylinderGeometry(0.012, 0.012, 0.18, 5), trimM, sx * 0.05, 1.0, -0.27); }
      if (a.outfit === 'vest') { const vm = M(C(outfit.hex)); for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.16, 0.4, 0.1), vm, sx * 0.14, 0.86, -0.24); add(body, new THREE.BoxGeometry(0.62, 0.4, 0.1), vm, 0, 0.86, 0.23); add(body, new THREE.BoxGeometry(0.5, 0.04, 0.02), M(0xffffff), 0, 0.8, -0.3); }
      if (a.outfit === 'wetsuit') add(body, new THREE.BoxGeometry(0.05, 0.46, 0.02), trimM, 0, 0.86, -0.255);
      if (a.outfit === 'hero') { const c = add(body, new THREE.BoxGeometry(0.62, 0.95, 0.03), M(trimC, { side: THREE.DoubleSide }), 0, 0.66, 0.3); c.rotation.x = 0.16; const e = add(body, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 5), M(0xffd23f), 0, 0.9, -0.255); e.rotation.x = Math.PI / 2; }
      add(body, new THREE.CylinderGeometry(0.09, 0.1, 0.16, 12), skinM, 0, 1.16, 0);
      // ----- head and face -----
      const hg = headGeo(0.42, a.face);
      head = { y: 1.52, z: 0, r: 0.42, sx: hg.sx, sy: hg.sy, sz: hg.sz, flat: false };
      add(body, hg.geo, skinM, 0, head.y, 0);
      for (const sx of [-1, 1]) add(body, new THREE.SphereGeometry(0.075, 10, 8), skinM, sx * 0.42 * hg.sx, 1.5, 0.02).scale.set(0.6, 1, 0.9);
      const nose = facePart(0, -0.05); add(nose, new THREE.SphereGeometry(0.035, 10, 8), M(skin.clone().multiplyScalar(0.92)), 0, 0, -0.012);
      eyes(a.eyes, 0.15 * hg.sx, 0.04);
      brows(a.brows, 0.15 * hg.sx, 0.15);
      mouth(a.mouth, -0.16 * hg.sy);
      cheeks(a.cheeks, 0.24 * hg.sx, -0.07);
      hair(a.hair);
      const sleeve = a.outfit === 'tank' || a.outfit === 'dress' ? 0 : ['hoodie', 'wetsuit', 'labcoat', 'suit'].includes(a.outfit) ? 0.4 : 0.18;
      armPair(sleeve === 0.4 ? (coat ? M(C(outfit.hex)) : topM) : skinM, { handMat: skinM, x: 0.37, y: 1.04, len: 0.44, sleeve: sleeve && sleeve < 0.4 ? sleeve : 0, sleeveMat: bodyM });
      A = { ex: 0.15 * hg.sx, ey: 0.04, ny: 1.12, nr: 0.22, back: 0.22, hy: head.y + 0.05, hr: 0.42 };
      hat(a.hat, head.y + 0.42 * hg.sy * 0.74, 0.42);
    } else {
      // ----- island friends: each has its own body; eyes, hats and extras come from the wardrobe -----
      let eyeX = 0.15, eyeY = 0.06, hatY = null, hr = 0.4;
      const torso = (m, r, y, sx = 1, sy = 1, sz = 1) => { const t = add(body, new THREE.SphereGeometry(r, 22, 16), m, 0, y, 0); t.scale.set(sx, sy, sz); return t; };
      const legs = m => { for (const x of [-0.17, 0.17]) { add(body, new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), m, x, 0.25, 0); add(body, new THREE.SphereGeometry(0.12, 10, 8), m, x, 0.07, -0.06).scale.set(1, 0.6, 1.4); } };
      const sphereHead = (m, r, y, z = 0, sx = 1, sy = 1, sz = 1) => { add(body, new THREE.SphereGeometry(r, 26, 20), m, 0, y, z).scale.set(sx, sy, sz); head = { y, z, r, sx, sy, sz, flat: false }; hr = r; };
      const F = M(fur);
      if (sp === 'turtle') {
        torso(F, 0.5, 0.7, 1, 0.9, 1);
        const shell = add(body, new THREE.SphereGeometry(0.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8a5a2b, { flatShading: true }), 0, 0.75, 0.12); shell.rotation.x = Math.PI / 2.2;
        for (let i = 0; i < 5; i++) add(body, new THREE.CylinderGeometry(0.15, 0.15, 0.05, 6), M(0xc69a3a, { flatShading: true }), Math.cos(i * 1.25) * 0.28, 0.75 + Math.sin(i * 1.25) * 0.28, 0.66).rotation.x = Math.PI / 2;
        sphereHead(F, 0.36, 1.35, -0.05);
        legs(F); armPair(F, { flat: true, handMat: F, y: 0.95 });
        add(body, new THREE.TorusGeometry(0.1, 0.018, 6, 14, Math.PI), M(0x10253a), 0, 1.24, -0.38).rotation.z = Math.PI;
      } else if (sp === 'crab') {
        torso(F, 0.55, 0.75, 1.25, 0.7, 0.9);
        for (const x of [-0.2, 0.2]) { add(body, new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), F, x, 1.1, -0.1); add(body, new THREE.SphereGeometry(0.13, 14, 10), M(0xffffff), x, 1.3, -0.1); }
        head = { y: 1.3, z: -0.1, r: 0.2, sx: 1, sy: 1, sz: 1, flat: true, flatZ: -0.13 }; eyeX = 0.2; eyeY = 0; hatY = 1.05; hr = 0.35;
        for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const l = add(body, new THREE.CylinderGeometry(0.05, 0.04, 0.55, 6), F, sx * (0.55 + i * 0.05), 0.35, -0.2 + i * 0.22); l.rotation.z = sx * 0.7; }
        armPair(F, { geo: () => new THREE.SphereGeometry(0.14, 10, 8), hand: 0.2, y: 1.0, x: 0.65 });
        add(body, new THREE.TorusGeometry(0.12, 0.02, 6, 14, Math.PI), M(0x10253a), 0, 0.78, -0.5).rotation.z = Math.PI;
      } else if (sp === 'frog') {
        torso(F, 0.5, 0.75, 1, 0.95, 0.9);
        add(body, new THREE.SphereGeometry(0.36, 16, 12), M(0xe6f2a2), 0, 0.7, -0.22).scale.set(1, 1, 0.6);
        sphereHead(F, 0.42, 1.3, 0, 1.15, 0.8, 1);
        for (const x of [-0.22, 0.22]) add(body, new THREE.SphereGeometry(0.17, 14, 12), F, x, 1.55, -0.1);
        head = { y: 1.55, z: -0.1, r: 0.17, sx: 1, sy: 1, sz: 1, flat: false }; eyeX = 0.22; eyeY = 0; hatY = 1.62; hr = 0.38;
        // each eye sits on its own bump, so they are placed by hand
        add(body, new THREE.TorusGeometry(0.18, 0.025, 6, 16, Math.PI), M(0x10253a), 0, 1.25, -0.4).rotation.z = Math.PI;
        for (const x of [-0.2, 0.2]) add(body, new THREE.BoxGeometry(0.3, 0.08, 0.45), F, x, 0.06, -0.1);
        armPair(F, { handMat: F });
      } else if (sp === 'parrot') {
        torso(F, 0.45, 0.85, 1, 1.15, 1);
        add(body, new THREE.SphereGeometry(0.3, 14, 12), M(0xffd23f), 0, 0.75, -0.25).scale.set(1, 1.2, 0.5);
        sphereHead(F, 0.36, 1.5);
        eyeX = 0.14; eyeY = 0.08;
        const beak = add(body, new THREE.ConeGeometry(0.11, 0.3, 10), M(0xffb238), 0, 1.43, -0.42); beak.rotation.x = -Math.PI / 2 - 0.5;
        for (let i = 0; i < 3; i++) add(body, new THREE.BoxGeometry(0.08, 0.35, 0.05), M([0x3d7be0, 0xffd23f, 0x2fbf4a][i]), (i - 1) * 0.08, 1.85, 0.05).rotation.z = (i - 1) * 0.4;
        for (const x of [-0.15, 0.15]) add(body, new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), M(0xffb238), x, 0.2, 0);
        const tail = add(body, new THREE.BoxGeometry(0.25, 0.05, 0.6), M(0x3d7be0), 0, 0.5, 0.45); tail.rotation.x = 0.6;
        armPair(F, { flat: true, handMat: M(0x3d7be0), x: 0.45 });
      } else if (sp === 'monkey' || sp === 'bear') {
        const tan = M(0xf2d5a8);
        torso(F, 0.45, 0.82);
        add(body, new THREE.SphereGeometry(0.3, 14, 12), tan, 0, 0.8, -0.22).scale.set(1, 1.1, 0.5);
        sphereHead(F, 0.4, 1.5);
        add(body, new THREE.SphereGeometry(0.2, 14, 10), tan, 0, 1.4, -0.3).scale.set(1.2, 0.8, 0.7);
        add(body, new THREE.SphereGeometry(0.06, 8, 6), M(0x10253a), 0, 1.46, -0.46);
        add(body, new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), M(0x10253a), 0, 1.37, -0.44).rotation.z = Math.PI;
        eyeY = 0.1;
        const ear = sp === 'monkey' ? 0.15 : 0.13;
        for (const sx of [-1, 1]) { add(body, new THREE.SphereGeometry(ear, 12, 10), F, sx * (sp === 'monkey' ? 0.42 : 0.28), sp === 'monkey' ? 1.52 : 1.82, 0); add(body, new THREE.SphereGeometry(ear * 0.6, 10, 8), tan, sx * (sp === 'monkey' ? 0.44 : 0.28), sp === 'monkey' ? 1.52 : 1.82, -0.06); }
        if (sp === 'monkey') { const t = add(body, new THREE.TorusGeometry(0.3, 0.05, 6, 16, Math.PI * 1.3), F, 0, 0.7, 0.45); t.rotation.y = Math.PI / 2; }
        legs(F); armPair(F, { handMat: tan });
      } else if (sp === 'robot') {
        const metal = M(fur, { metalness: 0.4, roughness: 0.35 });
        add(body, new THREE.BoxGeometry(0.75, 0.7, 0.55), metal, 0, 0.82, 0);
        add(body, new THREE.BoxGeometry(0.4, 0.25, 0.05), M(0x19c3c0, { emissive: 0x19c3c0, emissiveIntensity: 0.5 }), 0, 0.85, -0.29);
        add(body, new THREE.BoxGeometry(0.6, 0.5, 0.55), metal, 0, 1.5, 0);
        add(body, new THREE.BoxGeometry(0.48, 0.3, 0.04), M(0x10253a), 0, 1.52, -0.28);
        head = { y: 1.52, z: 0, r: 0.3, sx: 1, sy: 1, sz: 1, flat: true, flatZ: -0.3 }; eyeX = 0.12; eyeY = 0.02; hatY = 1.75; hr = 0.35;
        add(body, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), M(0x3b3b3b), 0, 1.9, 0);
        add(body, new THREE.SphereGeometry(0.07, 8, 6), M(0xff4f8b, { emissive: 0xff4f8b, emissiveIntensity: 0.6 }), 0, 2.07, 0);
        for (const x of [-0.18, 0.18]) add(body, new THREE.BoxGeometry(0.18, 0.4, 0.2), metal, x, 0.22, 0);
        armPair(metal, { geo: () => new THREE.BoxGeometry(0.14, 0.42, 0.14), handMat: M(0x3b3b3b), x: 0.46 });
      } else if (sp === 'dragon') {
        torso(F, 0.48, 0.8, 1, 1.05, 1);
        add(body, new THREE.SphereGeometry(0.32, 14, 12), M(0xffd98a), 0, 0.78, -0.22).scale.set(1, 1.2, 0.5);
        sphereHead(F, 0.4, 1.5, 0, 1, 0.95, 1.05);
        add(body, new THREE.SphereGeometry(0.22, 14, 10), F, 0, 1.38, -0.35).scale.set(1.1, 0.8, 1);
        for (const sx of [-1, 1]) add(body, new THREE.SphereGeometry(0.025, 6, 5), M(0x10253a), sx * 0.07, 1.42, -0.55);
        eyeY = 0.12;
        for (const sx of [-1, 1]) { const h = add(body, new THREE.ConeGeometry(0.07, 0.3, 8), M(0xfff3d6), sx * 0.2, 1.9, 0.05); h.rotation.z = -sx * 0.3; }
        for (let i = 0; i < 4; i++) add(body, new THREE.ConeGeometry(0.08, 0.2, 4), M(0xffb238, { flatShading: true }), 0, 1.75 - i * 0.28, 0.35 + i * 0.05).rotation.x = 0.6;
        for (const sx of [-1, 1]) { const w = add(body, new THREE.BoxGeometry(0.6, 0.04, 0.35), M(0xffb238), sx * 0.45, 1.05, 0.35); w.rotation.z = sx * 0.5; w.rotation.y = sx * 0.4; }
        const tail = add(body, new THREE.ConeGeometry(0.15, 0.7, 10), F, 0, 0.45, 0.55); tail.rotation.x = 1.9;
        legs(F); armPair(F, { handMat: F });
      }
      if (sp === 'frog') {   // two eyes, one on each bump
        const save = head;
        for (const sx of [-1, 1]) { head = { y: 1.55, z: -0.1, r: 0.17, sx: 1, sy: 1, sz: 1, flat: false }; const p = facePart(0, 0.02); p.position.x = sx * 0.22; p.rotation.y = -sx * 0.25; const w = add(p, new THREE.SphereGeometry(0.1, 14, 10), M(0xffffff), 0, 0, 0); w.scale.z = 0.5; add(p, new THREE.SphereGeometry(0.055, 10, 8), a.eyes === 'heart' ? M(0xff4f8b) : M(col('eyeColor', a.eyeColor)), 0, 0, -0.04).scale.z = 0.5; add(p, new THREE.SphereGeometry(0.028, 8, 6), ink, 0, 0, -0.06).scale.z = 0.5; add(p, new THREE.SphereGeometry(0.014, 6, 5), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), 0.025, 0.03, -0.07); }
        head = { y: 1.55, z: -0.1, r: 0.2, sx: 1, sy: 1, sz: 1, flat: true, flatZ: -0.17 };
      } else eyes(a.eyes, eyeX, eyeY, sp === 'crab' || sp === 'robot' ? 1.1 : 1);
      // the outfit colour shows as a neckerchief, the hero suit adds a cape
      const ny = sp === 'crab' ? 0.95 : sp === 'turtle' ? 1.08 : 1.15;
      const om = M(topC);
      const scarf = add(body, new THREE.TorusGeometry(sp === 'robot' ? 0.32 : 0.3, 0.07, 8, 18), om, 0, ny, 0); scarf.rotation.x = Math.PI / 2;
      const knot = add(body, new THREE.ConeGeometry(0.12, 0.25, 6), om, 0, ny - 0.15, -0.3); knot.rotation.x = Math.PI;
      if (a.outfit === 'hero') { const c = add(body, new THREE.BoxGeometry(0.7, 0.85, 0.04), M(trimC, { side: THREE.DoubleSide }), 0, ny - 0.45, 0.42); c.rotation.x = 0.15; }
      if (a.outfit === 'vest') add(body, new THREE.TorusGeometry(0.46, 0.1, 6, 16), M(0xff9a1f), 0, 0.8, 0).rotation.x = Math.PI / 2;
      A = { ex: eyeX, ey: eyeY, ny: ny - 0.04, nr: sp === 'turtle' || sp === 'frog' || sp === 'dragon' ? 0.4 : 0.36, back: 0.4, hy: head.y, hr };
      hat(a.hat, hatY != null ? hatY : head.y + head.r * head.sy * 0.75, hr);
    }
    accessory(a.acc, A);
    if (bake) bake(body);
    g.userData.body = body;
    g.userData.arms = arms;
    return g;
  }

  root.AVATAR = { SPECIES, SKIN, BODY, HAIRCOL, EYECOL, TOPCOL, FACE, HAIR, BROWS, EYES, MOUTH, CHEEKS, OUTFIT, BOTTOM, SHOES, HAT, ACC, GENDERS, SLOTS, SLOT_NAMES, DEFAULT_BODY,
    defaults, clean, find, itemId, canUse, shopItems, speciesFor, build };
})(typeof globalThis !== 'undefined' ? globalThis : this);

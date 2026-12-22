/* DEM202 question generators.
   Each generator returns:
   { type, island, q, ans, wrongs:[{t, why}], steps:[...], d:{params} }
   Every answer and wrong option is plain text. Numbers use a real minus sign. */
(function (root) {
  'use strict';

  // ---------- helpers ----------
  const MINUS = '\u2212';
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  const clean = x => Math.round(x * 1e9) / 1e9;
  function N(x) {
    x = clean(x);
    let s;
    if (Number.isInteger(x)) s = String(Math.abs(x));
    else s = String(Math.abs(Math.round(x * 100) / 100));
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, m => m); // keep plain
    if (Math.abs(x) >= 10000 && Number.isInteger(x)) s = Math.abs(x).toLocaleString('en-US');
    return (x < 0 ? MINUS : '') + s;
  }
  function RM(x) {
    x = clean(x);
    return (x < 0 ? MINUS : '') + 'RM' + (Number.isInteger(x) ? String(Math.abs(x)) : Math.abs(x).toFixed(2));
  }
  function F(n, d) { // simplest fraction text
    const g = gcd(n, d); n /= g; d /= g;
    if (d < 0) { n = -n; d = -d; }
    if (d === 1) return N(n);
    return (n < 0 ? MINUS : '') + Math.abs(n) + '/' + d;
  }
  const FR = (n, d) => n + '/' + d; // fraction exactly as written
  const pct = x => N(x) + '%';
  const sgn = (c) => (c < 0 ? ' ' + MINUS + ' ' + Math.abs(c) : ' + ' + c);
  function lineEq(m, c) {
    let s = 'y = ';
    if (m === 1) s += 'x'; else if (m === -1) s += MINUS + 'x'; else s += N(m) + 'x';
    if (c !== 0) s += sgn(c);
    return s;
  }
  const setT = arr => '{' + arr.join(', ') + '}';
  const sortNum = arr => arr.slice().sort((a, b) => a - b);
  const W = (t, why) => ({ t, why });

  // ---------- Island 1: BODMAS and fractions (Day 1) ----------
  const G = {};

  G.bodmas_add_mul = () => {
    const a = rnd(2, 12), b = rnd(2, 9), c = rnd(2, 9);
    const ans = a + b * c;
    return {
      q: `Work out ${a} + ${b} × ${c}`,
      ans: N(ans),
      wrongs: [W(N((a + b) * c), 'You added first. BODMAS says multiply before you add.'),
               W(N(a + b + c), `You used + instead of ×. ${b} × ${c} is ${b * c}.`)],
      steps: [`Multiply first: ${b} × ${c} = ${b * c}`, `Then add: ${a} + ${b * c} = ${ans}`],
      d: { a, b, c }
    };
  };

  G.bodmas_div_mul = () => {
    const p = rnd(2, 6), dd = rnd(2, 5), m = rnd(2, 5);
    const x = p * dd * m;
    const ans = x / p * dd;
    return {
      q: `Work out ${x} ÷ ${p} × ${dd}`,
      ans: N(ans),
      wrongs: [W(N(x / (p * dd)), '× and ÷ have the same priority, so work from left to right. Divide first here.'),
               W(N(x / p + dd), `The sign is ×, not +. ${x / p} × ${dd} = ${ans}.`)],
      steps: [`÷ and × have the same priority: go left to right.`, `${x} ÷ ${p} = ${x / p}`, `${x / p} × ${dd} = ${ans}`],
      d: { x, p, dd }
    };
  };

  G.bodmas_bracket_power = () => {
    const s = pick([3, 4, 6]);
    const a = rnd(1, s - 1), b = s - a;
    const divs = [2, 3, 4, 6, 8, 9].filter(k => (s * s) % k === 0 && k < s * s);
    const c = pick(divs);
    const q2 = s * s / c;
    const dd = rnd(1, Math.max(1, q2 - 1));
    const ans = q2 - dd;
    return {
      q: `Work out (${a} + ${b})² ÷ ${c} ${MINUS} ${dd}`,
      ans: N(ans),
      wrongs: [W(N(s * 2 / c - dd), `Squared means times itself: ${s}² = ${s} × ${s} = ${s * s}, not ${s} × 2.`),
               W(N(q2 + dd), 'The last step is a subtraction. Take it away, do not add it.')],
      steps: [`Brackets: ${a} + ${b} = ${s}`, `Power: ${s}² = ${s * s}`, `Divide: ${s * s} ÷ ${c} = ${q2}`, `Subtract: ${q2} ${MINUS} ${dd} = ${ans}`],
      d: { a, b, c, dd }
    };
  };

  G.bodmas_sub_power_add = () => {
    const b = rnd(2, 4), c = rnd(2, 9);
    const a = b * b + c + rnd(3, 15);
    const ans = a - b * b + c;
    return {
      q: `Work out ${a} ${MINUS} ${b}² + ${c}`,
      ans: N(ans),
      wrongs: [W(N(a - (b * b + c)), '+ and − have the same priority, so go from left to right. Subtract first, then add.'),
               W(N(a - b * 2 + c), `${b}² means ${b} × ${b} = ${b * b}, not ${b} × 2.`)],
      steps: [`Power first: ${b}² = ${b * b}`, `Left to right: ${a} ${MINUS} ${b * b} = ${a - b * b}`, `Then add: ${a - b * b} + ${c} = ${ans}`],
      d: { a, b, c }
    };
  };

  G.frac_simplify = () => {
    const k = pick([4, 6, 8, 9, 10, 12]);
    let p, q;
    do { q = rnd(3, 9); p = rnd(1, q - 1); } while (gcd(p, q) !== 1);
    const n = k * p, d = k * q;
    const f = [2, 3, 5].find(x => k % x === 0);
    return {
      q: `Write ${FR(n, d)} in its simplest form.`,
      ans: FR(p, q),
      wrongs: [W(FR(n / f, d / f), `This is equal, but not the simplest. You can still divide top and bottom by ${k / f}.`),
               W(FR(q, p), 'The fraction is upside down. Keep the top number on top.')],
      steps: [`Find the biggest number that divides ${n} and ${d}: it is ${k}.`, `${n} ÷ ${k} = ${p} and ${d} ÷ ${k} = ${q}`, `So ${FR(n, d)} = ${FR(p, q)}`],
      d: { n, d }
    };
  };

  G.frac_to_dec = () => {
    const q = pick([2, 4, 5, 8, 10, 20, 25]);
    let p; do { p = rnd(1, q - 1); } while (gcd(p, q) !== 1);
    const ans = p / q;
    return {
      q: `Write ${FR(p, q)} as a decimal.`,
      ans: N(ans),
      wrongs: [W(`${p}.${q}`, 'You cannot just put a point between the numbers. Divide the top by the bottom.'),
               W(`0.${p}${q}`, 'You cannot just join the numbers. Divide the top by the bottom.')],
      steps: [`A fraction means top ÷ bottom.`, `${p} ÷ ${q} = ${N(ans)}`],
      d: { p, q }
    };
  };

  G.dec_to_frac = () => {
    const opts = [];
    for (const q of [2, 4, 5, 10, 20, 25]) for (let p = 1; p < q; p++) if (gcd(p, q) === 1) opts.push([p, q]);
    const [p, q] = pick(opts);
    const x = p / q;
    const dp = Number.isInteger(clean(x * 10)) ? 1 : 2;
    const top = Math.round(x * (dp === 1 ? 10 : 100)), bot = dp === 1 ? 10 : 100;
    const wrong1 = dp === 1 ? FR(top, 100) : FR(top, 10);
    return {
      q: `Write ${N(x)} as a fraction in its simplest form.`,
      ans: FR(p, q),
      wrongs: [W(wrong1, dp === 1 ? 'One decimal place means tenths, so the bottom is 10, not 100.' : 'Two decimal places means hundredths, so the bottom is 100, not 10.'),
               W(FR(q, p), 'The fraction is upside down. Its value must be less than 1.')],
      steps: [`${dp === 1 ? 'One decimal place means tenths' : 'Two decimal places means hundredths'}: ${N(x)} = ${FR(top, bot)}`,
              (gcd(top, bot) > 1 ? `Divide top and bottom by ${gcd(top, bot)}: ${FR(p, q)}` : `It is already in simplest form.`)],
      d: { p, q }
    };
  };

  // ---------- Island 2: percentages, rounding, estimation, ratio (Day 2) ----------
  G.pct_of = () => {
    const x = pick([5, 10, 15, 20, 25, 30, 40, 50, 75]);
    const y = 20 * rnd(2, 20);
    const ans = x * y / 100;
    return {
      q: `Find ${x}% of RM${y}.`,
      ans: RM(ans),
      wrongs: [W(RM(x * y / 10), 'Percent means out of 100. Divide by 100, not 10.'),
               W(RM(y - ans), `This is the amount left over. The question asks for the ${x}%.`)],
      steps: [`${x}% = ${x}/100 = ${N(x / 100)}`, `${N(x / 100)} × ${y} = ${N(ans)}`, `${x}% of RM${y} is ${RM(ans)}`],
      d: { x, y }
    };
  };

  G.pct_part = () => {
    const whole = pick([20, 25, 40, 50, 60, 80]);
    let part;
    do { part = rnd(1, whole - 1); } while (!Number.isInteger(clean(part * 100 / whole)));
    const ans = part * 100 / whole;
    return {
      q: `A student gets ${part} marks out of ${whole}. What percentage is that?`,
      ans: pct(ans),
      wrongs: [W(pct(100 - ans), 'This is the percentage of marks they did NOT get.'),
               W(pct(part), `${part} is the marks, not the percentage. Use part ÷ whole × 100%.`)],
      steps: [`Percentage = part ÷ whole × 100%`, `${part} ÷ ${whole} = ${N(part / whole)}`, `${N(part / whole)} × 100% = ${pct(ans)}`],
      d: { part, whole }
    };
  };

  G.pct_change = () => {
    const up = Math.random() < 0.5;
    let o, p, nw;
    do {
      o = pick([20, 40, 50, 60, 80, 120, 150, 200, 250]);
      p = pick([5, 10, 15, 20, 25, 50]);
      nw = up ? o * (1 + p / 100) : o * (1 - p / 100);
    } while (!Number.isInteger(clean(nw)));
    nw = clean(nw);
    const ch = Math.abs(nw - o);
    const wrongDiv = Math.round(ch / nw * 1000) / 10;
    return {
      q: up ? `A price goes up from RM${o} to RM${nw}. Find the percentage increase.`
            : `A price goes down from RM${o} to RM${nw}. Find the percentage decrease.`,
      ans: pct(p),
      wrongs: [W(pct(wrongDiv), `Divide by the ORIGINAL price (RM${o}), not the new one.`),
               W(pct(ch === p ? ch + 5 : ch), `RM${ch} is the change in money, not the percentage.`)],
      steps: [`Change = ${up ? `${nw} ${MINUS} ${o}` : `${o} ${MINUS} ${nw}`} = RM${ch}`, `Divide by the original: ${ch} ÷ ${o} = ${N(ch / o)}`, `${N(ch / o)} × 100% = ${pct(p)} ${up ? 'increase' : 'decrease'}`],
      d: { o, nw }
    };
  };

  G.pct_discount = () => {
    const p = 10 * rnd(3, 30);
    const x = pick([10, 15, 20, 25, 30, 40, 50]);
    const disc = p * x / 100, ans = p - disc;
    return {
      q: `A RM${p} bag has ${x}% off. Find the sale price.`,
      ans: RM(ans),
      wrongs: [W(RM(disc), 'This is only the discount (the money taken off). Subtract it from the price.'),
               W(RM(p + disc), 'A discount makes the price smaller. Take the discount away, do not add it.')],
      steps: [`Discount = ${N(x / 100)} × ${p} = RM${N(disc)}`, `Sale price = ${p} ${MINUS} ${N(disc)} = ${RM(ans)}`],
      d: { p, x }
    };
  };

  G.round_dp = () => {
    // work in whole thousandths so there is no floating-point rounding
    let milli, dp, keep, next, ansI, otherI, other2, f;
    const show = (i, places) => (i / Math.pow(10, places)).toFixed(places);
    for (;;) {
      milli = rnd(1, 49) * 1000 + rnd(1, 999);
      dp = pick([1, 2]);
      f = dp === 2 ? 10 : 100;            // thousandths per unit of the last kept digit
      keep = Math.floor(milli / f);        // digits kept, as an integer
      next = Math.floor(milli / (f / 10)) % 10;
      ansI = next >= 5 ? keep + 1 : keep;
      otherI = next >= 5 ? keep : keep + 1;
      const odp = dp === 2 ? 1 : 2, of = odp === 2 ? 10 : 100;
      const oNext = Math.floor(milli / (of / 10)) % 10;
      const oI = Math.floor(milli / of) + (oNext >= 5 ? 1 : 0);
      other2 = show(oI, odp);
      if (milli % 10 !== 0 && Number(other2) !== Number(show(ansI, dp)) && Number(show(otherI, dp)) !== Number(other2)) break;
    }
    const v = show(milli, 3), ans = show(ansI, dp);
    return {
      q: `Round ${v} to ${dp} decimal place${dp > 1 ? 's' : ''}.`,
      ans,
      wrongs: [W(show(otherI, dp), next >= 5 ? `The next digit is ${next}, so you must round UP.` : `The next digit is ${next}, so keep the digit as it is. Only 5 to 9 rounds up.`),
               W(other2, `Count the digits after the point. The answer needs exactly ${dp}.`)],
      steps: [`Keep ${dp} digit${dp > 1 ? 's' : ''} after the point.`, `The next digit is ${next}.`, next >= 5 ? `5 to 9: round up. Answer ${ans}` : `0 to 4: keep it. Answer ${ans}`],
      d: { v, dp }
    };
  };

  G.estimate = () => {
    let a, b;
    do { a = rnd(21, 98); } while (a % 10 === 0 || a % 10 === 5);
    do { b = rnd(11, 49); } while (b % 10 === 0 || b % 10 === 5);
    const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10;
    const ans = ra * rb;
    const fa = Math.floor(a / 10) * 10, fb = Math.floor(b / 10) * 10;
    let w2 = fa * fb === ans ? Math.ceil(a / 10) * 10 * Math.ceil(b / 10) * 10 : fa * fb;
    return {
      q: `Estimate ${a} × ${b} by rounding each number to the nearest 10.`,
      ans: N(ans),
      wrongs: [W(N(a * b), 'This is the exact answer. An estimate uses easy, rounded numbers.'),
               W(N(w2), 'Round to the NEAREST 10: look at the units digit. 5 to 9 goes up.')],
      steps: [`${a} ≈ ${ra}`, `${b} ≈ ${rb}`, `Estimate ≈ ${ra} × ${rb} = ${N(ans)}`],
      d: { a, b }
    };
  };

  G.ratio_share = () => {
    let a, b;
    do { a = rnd(1, 5); b = rnd(1, 6); } while (a === b || gcd(a, b) !== 1);
    const one = rnd(2, 15) * 5;
    const T = one * (a + b);
    const names = pick([['Ali', 'Ben'], ['Mei', 'Raj'], ['Siti', 'Jun']]);
    return {
      q: `Share RM${T} between ${names[0]} and ${names[1]} in the ratio ${a} : ${b}. How much does ${names[0]} get?`,
      ans: RM(one * a),
      wrongs: [W(RM(one * b), `This is ${names[1]}'s share. ${names[0]} gets ${a} parts.`),
               W(RM(one), `This is only ONE part. ${names[0]} gets ${a} parts.`),
               W(RM(T / 2), `That shares it equally. The ratio ${a} : ${b} is not equal shares.`)].filter(w => w.t !== RM(one * a)).slice(0, 2),
      steps: [`Total parts = ${a} + ${b} = ${a + b}`, `One part = ${T} ÷ ${a + b} = RM${one}`, `${names[0]} = ${a} × ${one} = ${RM(one * a)}`],
      d: { T, a, b }
    };
  };

  G.unitary = () => {
    const n = rnd(2, 6), u = rnd(2, 9);
    let m; do { m = rnd(3, 12); } while (m === n);
    const c = n * u;
    const item = pick(['notebooks', 'drinks', 'pens', 'buns']);
    return {
      q: `${n} ${item} cost RM${c}. What do ${m} ${item} cost?`,
      ans: RM(m * u),
      wrongs: [W(RM(c + (m - n)), 'You cannot just add the difference. Find the price of ONE first.'),
               W(RM(u), `RM${u} is the price of only one. Now multiply by ${m}.`)],
      steps: [`1 item = ${c} ÷ ${n} = RM${u}`, `${m} items = ${m} × ${u} = ${RM(m * u)}`],
      d: { n, c, m }
    };
  };

  // ---------- Island 3: linear equations (Day 3) ----------
  G.eq_add = () => {
    const x = rnd(2, 20), a = rnd(2, 15);
    const sub = Math.random() < 0.5;
    const b = sub ? x - a : x + a;
    return {
      q: sub ? `Solve x ${MINUS} ${a} = ${N(b)}` : `Solve x + ${a} = ${b}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N(sub ? b - a : b + a), sub ? `Undo ${MINUS} ${a} by ADDING ${a} to both sides.` : `Undo + ${a} by TAKING ${a} from both sides.`),
               W('x = ' + N(b), `You must change both sides. ${sub ? 'Add' : 'Take'} ${a}.`)],
      steps: sub ? [`Add ${a} to both sides.`, `x = ${N(b)} + ${a} = ${x}`, `Check: ${x} ${MINUS} ${a} = ${N(b)} ✓`]
                 : [`Take ${a} from both sides.`, `x = ${b} ${MINUS} ${a} = ${x}`, `Check: ${x} + ${a} = ${b} ✓`],
      d: { a, b, sub }
    };
  };

  G.eq_mul = () => {
    const a = rnd(2, 9), x = rnd(2, 12);
    const b = a * x;
    return {
      q: `Solve ${a}x = ${b}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N(b - a), `${a}x means ${a} × x. Undo × by dividing, not subtracting.`),
               W('x = ' + N(b * a), `Undo × ${a} by DIVIDING both sides by ${a}.`)],
      steps: [`${a}x means ${a} × x.`, `Divide both sides by ${a}: x = ${b} ÷ ${a} = ${x}`, `Check: ${a} × ${x} = ${b} ✓`],
      d: { a, b }
    };
  };

  G.eq_two_step = () => {
    const a = rnd(2, 6), x = rnd(1, 10), b = rnd(1, 12);
    const c = a * x + b;
    return {
      q: `Solve ${a}x + ${b} = ${c}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N((c + b) / a), `Undo + ${b} by TAKING ${b} from both sides, not adding.`),
               W('x = ' + N(c / a - b), `Undo the + ${b} first, then divide by ${a}.`)],
      steps: [`Take ${b} from both sides: ${a}x = ${c - b}`, `Divide both sides by ${a}: x = ${x}`, `Check: ${a} × ${x} + ${b} = ${c} ✓`],
      d: { a, b, c }
    };
  };

  G.eq_bracket = () => {
    const a = rnd(2, 5), x = rnd(1, 9), b = rnd(1, 6);
    const c = a * (x + b);
    return {
      q: `Solve ${a}(x + ${b}) = ${c}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N((c - b) / a), `Multiply EVERY term in the bracket: ${a}(x + ${b}) = ${a}x + ${a * b}.`),
               W('x = ' + N(c / a + b), `After dividing by ${a}, take ${b} away. Do not add it.`)],
      steps: [`Expand: ${a}x + ${a * b} = ${c}`, `Take ${a * b} from both sides: ${a}x = ${c - a * b}`, `Divide by ${a}: x = ${x}`],
      d: { a, b, c }
    };
  };

  G.eq_both_sides = () => {
    let a, c2, x, b;
    a = rnd(3, 7); c2 = rnd(1, a - 1); x = rnd(1, 9); b = rnd(1, 10);
    const dd = a * x + b - c2 * x;
    return {
      q: `Solve ${a}x + ${b} = ${c2 === 1 ? '' : c2}x + ${dd}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N((dd - b) / (a + c2)), `Take ${c2 === 1 ? '' : c2}x from BOTH sides: ${a}x ${MINUS} ${c2 === 1 ? '' : c2}x = ${a - c2 === 1 ? '' : a - c2}x.`),
               W('x = ' + N((dd + b) / (a - c2)), `Undo + ${b} by taking ${b} away, not adding.`)],
      steps: [`Take ${c2 === 1 ? '' : c2}x from both sides: ${a - c2 === 1 ? '' : a - c2}x + ${b} = ${dd}`, `Take ${b} from both sides: ${a - c2 === 1 ? '' : a - c2}x = ${dd - b}`, `Divide by ${a - c2}: x = ${x}`],
      d: { a, b, c2, dd }
    };
  };

  G.eq_word = () => {
    const kind = pick(['taxi', 'books']);
    if (kind === 'taxi') {
      const a = rnd(3, 8), b = rnd(2, 4), x = rnd(3, 12);
      const T = a + b * x;
      return {
        q: `A taxi charges RM${a}, plus RM${b} for each km. A trip costs RM${T}. How many km was the trip?`,
        ans: N(x) + ' km',
        wrongs: [W(N(T / b) + ' km', `Take away the RM${a} fixed charge first: ${b}x + ${a} = ${T}.`),
                 W(N((T + a) / b) + ' km', `Take the RM${a} away from ${T}. Do not add it.`)],
        steps: [`Let x = number of km.`, `${b}x + ${a} = ${T}`, `${b}x = ${T - a}`, `x = ${x} km`],
        d: { a, b, T }
      };
    }
    const n = rnd(3, 6), x = rnd(3, 12), bag = rnd(2, 9);
    const T = n * x + bag;
    return {
      q: `${n} books and a RM${bag} bag cost RM${T} in total. Find the price of one book.`,
      ans: RM(x),
      wrongs: [W(RM(T / n), `Take away the RM${bag} bag first: ${n}x + ${bag} = ${T}.`),
               W(RM((T + bag) / n), `Take the RM${bag} away from ${T}. Do not add it.`)],
      steps: [`Let x = price of one book.`, `${n}x + ${bag} = ${T}`, `${n}x = ${T - bag}`, `x = ${RM(x)}`],
      d: { a: bag, b: n, T }
    };
  };

  // ---------- Island 4: straight-line graphs and inequalities (Day 4) ----------
  G.line_value = () => {
    const m = rnd(2, 6), c = rnd(1, 10), k = rnd(2, 8);
    const ans = m * k + c;
    return {
      q: `For y = ${m}x + ${c}, find y when x = ${k}.`,
      ans: 'y = ' + N(ans),
      wrongs: [W('y = ' + N(m * k), `You forgot to add c = ${c}.`),
               W('y = ' + N(m * (k + c)), `Multiply first: ${m} × ${k}, then add ${c}.`)],
      steps: [`Put x = ${k} into the rule.`, `y = ${m}(${k}) + ${c}`, `y = ${m * k} + ${c} = ${ans}`],
      d: { m, c, k }
    };
  };

  G.line_mc = () => {
    let m = rnd(-6, 6); if (m === 0 || m === 1 || m === -1) m = -3;
    let c = rnd(-9, 9); if (c === 0 || Math.abs(c) === Math.abs(m)) c = 7;
    return {
      q: `Find m and c in ${lineEq(m, c)}`,
      ans: `m = ${N(m)}, c = ${N(c)}`,
      wrongs: [W(`m = ${N(c)}, c = ${N(m)}`, 'm is the number in front of x. c is the number on its own.'),
               W(`m = ${N(-m)}, c = ${N(c)}`, 'Keep the sign that is in front of the x.')],
      steps: [`Compare with y = mx + c.`, `m is the number in front of x: m = ${N(m)}`, `c is the number on its own: c = ${N(c)}`],
      d: { m, c }
    };
  };

  G.gradient = () => {
    const x1 = rnd(0, 4), run = rnd(1, 4), m = pick([1, 2, 3, 4, -1, -2, -3]);
    const y1 = rnd(m < 0 ? 8 : 0, m < 0 ? 14 : 5);
    const x2 = x1 + run, y2 = y1 + m * run;
    const rise = y2 - y1;
    const w1 = F(run, rise);
    return {
      q: `Find the gradient of the line through (${x1}, ${N(y1)}) and (${x2}, ${N(y2)}).`,
      ans: N(m),
      wrongs: [W(w1 === N(m) ? N(m + 1) : w1, 'Gradient is rise ÷ run: the change in y over the change in x. Not the other way round.'),
               W(N(-m), 'Subtract in the same order on top and bottom: (y₂ − y₁) ÷ (x₂ − x₁).')],
      steps: [`Rise = ${N(y2)} ${MINUS} ${N(y1)} = ${N(rise)}`, `Run = ${x2} ${MINUS} ${x1} = ${run}`, `m = ${N(rise)} ÷ ${run} = ${N(m)}`],
      d: { x1, y1, x2, y2 }
    };
  };

  G.line_from_points = () => {
    const c = rnd(1, 6), m = rnd(2, 5), x2 = rnd(2, 4);
    const y2 = m * x2 + c;
    return {
      q: `Find the equation of the line through (0, ${c}) and (${x2}, ${y2}).`,
      ans: lineEq(m, c),
      wrongs: [W(lineEq(c, m), 'm is the gradient and c is where the line crosses the y-axis. You swapped them.'),
               W(lineEq(y2 - c, c), `You found the rise (${y2 - c}) but forgot to divide by the run (${x2}).`)],
      steps: [`m = (${y2} ${MINUS} ${c}) ÷ (${x2} ${MINUS} 0) = ${y2 - c} ÷ ${x2} = ${m}`, `The line crosses the y-axis at (0, ${c}), so c = ${c}.`, `So ${lineEq(m, c)}`],
      d: { c, x2, y2 }
    };
  };

  G.ineq_one_step = () => {
    const a = rnd(2, 12), x = rnd(1, 15);
    const sign = pick(['<', '>', '≤', '≥']);
    const b = x + a;
    const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
    return {
      q: `Solve x + ${a} ${sign} ${b}`,
      ans: `x ${sign} ${x}`,
      wrongs: [W(`x ${sign} ${b + a}`, `Undo + ${a} by TAKING ${a} from both sides.`),
               W(`x ${flip[sign]} ${x}`, 'Only flip the sign when you multiply or divide by a NEGATIVE number.')],
      steps: [`Take ${a} from both sides.`, `x ${sign} ${b} ${MINUS} ${a}`, `x ${sign} ${x}`],
      d: { a, b, sign }
    };
  };

  G.ineq_flip = () => {
    const a = rnd(2, 6), r = rnd(-6, 6) || 3;
    const b = -a * r;
    const sign = pick(['<', '>', '≤', '≥']);
    const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
    return {
      q: `Solve ${MINUS}${a}x ${sign} ${N(b)}`,
      ans: `x ${flip[sign]} ${N(r)}`,
      wrongs: [W(`x ${sign} ${N(r)}`, 'You divided by a NEGATIVE number, so you must flip the sign.'),
               W(`x ${flip[sign]} ${N(-r)}`, `${N(b)} ÷ (${MINUS}${a}) = ${N(r)}. Check the sign of your answer.`)],
      steps: [`Divide both sides by ${MINUS}${a}.`, `Dividing by a negative: flip ${sign} to ${flip[sign]}.`, `x ${flip[sign]} ${N(b)} ÷ (${MINUS}${a}) = ${N(r)}`],
      d: { a, b, sign }
    };
  };

  G.ineq_two_step = () => {
    const a = rnd(2, 5), x = rnd(1, 8), b = rnd(1, 9);
    const c = a * x + b;
    const sign = pick(['<', '≤', '>', '≥']);
    const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
    return {
      q: `Solve ${a}x + ${b} ${sign} ${c}`,
      ans: `x ${sign} ${x}`,
      wrongs: [W(`x ${sign} ${N((c + b) / a)}`, `Undo + ${b} by TAKING ${b} from both sides.`),
               W(`x ${flip[sign]} ${x}`, `You divided by a POSITIVE number (${a}), so the sign stays the same.`)],
      steps: [`Take ${b} from both sides: ${a}x ${sign} ${c - b}`, `Divide both sides by ${a}: x ${sign} ${x}`],
      d: { a, b, c, sign }
    };
  };

  G.ineq_list = () => {
    const p = rnd(-2, 4), q = p + rnd(3, 4);
    const range = (s, e) => { const r = []; for (let i = s; i <= e; i++) r.push(N(i)); return r.join(', '); };
    return {
      q: `x > ${N(p)} and x ≤ ${N(q)}. List the whole numbers that fit.`,
      ans: range(p + 1, q),
      wrongs: [W(range(p, q), `x > ${N(p)} means ${N(p)} itself is NOT included.`),
               W(range(p + 1, q - 1), `x ≤ ${N(q)} means ${N(q)} IS included.`)],
      steps: [`> means not included: start after ${N(p)}.`, `≤ means included: ${N(q)} is in.`, `So ${range(p + 1, q)}`],
      d: { p, q }
    };
  };

  // ---------- Island 5: arithmetic progressions (Day 5) ----------
  G.ap_d = () => {
    const a = rnd(1, 30), d = pick([2, 3, 4, 5, 6, 7, -2, -3, -4, -5]);
    const t = [a, a + d, a + 2 * d, a + 3 * d];
    return {
      q: `Find the common difference d for ${t.map(N).join(', ')}, …`,
      ans: 'd = ' + N(d),
      wrongs: [W('d = ' + N(-d), 'd = a term minus the term BEFORE it. Check the order and the sign.'),
               W('d = ' + N(a === Math.abs(d) || a === -d ? a + 1 : a), 'That is the first term a, not the difference.')],
      steps: [`d = ${N(t[1])} ${MINUS} ${N(t[0])} = ${N(d)}`, `Check: ${N(t[2])} ${MINUS} ${N(t[1])} = ${N(d)} ✓`],
      d: { t }
    };
  };

  G.ap_term = () => {
    const a = rnd(1, 20), d = pick([2, 3, 4, 5, 6, -2, -3, -4]), n = rnd(6, 15);
    const t = [a, a + d, a + 2 * d];
    const ans = a + (n - 1) * d;
    return {
      q: `For ${t.map(N).join(', ')}, …, find term ${n}.`,
      ans: N(ans),
      wrongs: [W(N(a + n * d), `Term ${n} has only ${n - 1} jumps. Use (n ${MINUS} 1).`),
               W(N(n * d), 'Start from the first term a. Tₙ = a + (n − 1)d.')],
      steps: [`a = ${a}, d = ${N(d)}`, `Tₙ = a + (n ${MINUS} 1)d`, `T${sub(n)} = ${a} + ${n - 1} × ${d < 0 ? '(' + N(d) + ')' : d} = ${N(ans)}`],
      d: { a, d, n }
    };
  };

  G.ap_sum = () => {
    const a = rnd(1, 10), d = rnd(2, 5);
    let n; do { n = rnd(5, 12); } while ((n * (2 * a + (n - 1) * d)) % 2 !== 0);
    const l = a + (n - 1) * d;
    const ans = n * (a + l) / 2;
    return {
      q: `Find the sum of the first ${n} terms of ${a}, ${a + d}, ${a + 2 * d}, …`,
      ans: N(ans),
      wrongs: [W(N(n * (a + l)), 'You forgot to divide by 2.'),
               W(N(l), `${l} is the last term. The question asks for the SUM of all ${n} terms.`)],
      steps: [`Last term: T${sub(n)} = ${a} + ${n - 1} × ${d} = ${l}`, `Sₙ = n(a + last) ÷ 2`, `S${sub(n)} = ${n}(${a} + ${l}) ÷ 2 = ${N(ans)}`],
      d: { a, d, n }
    };
  };

  G.ap_is = () => {
    const isAP = Math.random() < 0.5;
    const a = rnd(1, 6);
    let t, d;
    if (isAP) { d = rnd(2, 7); t = [a, a + d, a + 2 * d, a + 3 * d]; }
    else { t = [a, 2 * a, 4 * a, 8 * a]; d = a; }
    const diffs = [t[1] - t[0], t[2] - t[1], t[3] - t[2]];
    return {
      q: `Is ${t.join(', ')} an arithmetic progression?`,
      ans: isAP ? `Yes, d = ${d}` : 'No, the differences change',
      wrongs: isAP ? [W('No, the differences change', `The differences are ${diffs.join(', ')}. They are all the same.`),
                      W(`Yes, d = ${a === d ? d + 1 : a}`, 'd is the jump between terms, not the first term.')]
                   : [W(`Yes, d = ${diffs[0]}`, `Check every jump: ${diffs.join(', ')}. They are not the same.`),
                      W('Yes, d = 2', 'Here each term is DOUBLED. An AP adds the same number each time.')],
      steps: [`Differences: ${diffs.join(', ')}`, isAP ? `All the same, so it is an AP with d = ${d}.` : `They change, so it is NOT an AP.`],
      d: { t }
    };
  };

  function sub(n) { return String(n).split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[+c]).join(''); }

  // ---------- Island 6: mean, median, mode (Day 6) ----------
  G.mean = () => {
    const n = rnd(4, 6);
    let v;
    do { v = Array.from({ length: n }, () => rnd(1, 15)); } while (v.reduce((s, x) => s + x, 0) % n !== 0);
    const tot = v.reduce((s, x) => s + x, 0), ans = tot / n;
    const med = median(v);
    const w2 = med === ans ? tot / (n - 1) : med;
    return {
      q: `Find the mean of ${v.join(', ')}.`,
      ans: N(ans),
      wrongs: [W(N(tot), `This is the total. Now divide by how many values there are (${n}).`),
               W(N(w2), med === ans ? `Count every value: there are ${n}.` : 'That is the median (the middle value). The mean is total ÷ number of values.')],
      steps: [`Total = ${v.join(' + ')} = ${tot}`, `Number of values = ${n}`, `Mean = ${tot} ÷ ${n} = ${N(ans)}`],
      d: { v }
    };
  };

  function median(v) { const s = sortNum(v), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }

  G.median_odd = () => {
    let v;
    do { v = Array.from({ length: pick([5, 7]) }, () => rnd(1, 20)); } while (v[(v.length - 1) / 2] === median(v) || new Set(v).size < v.length - 1);
    const ans = median(v);
    const s = sortNum(v);
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    let w2 = Number.isInteger(clean(mean)) && clean(mean) !== ans && clean(mean) !== v[(v.length - 1) / 2] ? N(mean) : N(s[s.length - 1]);
    return {
      q: `Find the median of ${v.join(', ')}.`,
      ans: N(ans),
      wrongs: [W(N(v[(v.length - 1) / 2]), 'Sort the numbers first. Then take the middle one.'),
               W(w2, w2 === N(mean) ? 'That is the mean. The median is the middle value after sorting.' : 'That is the biggest value. The median is in the middle after sorting.')],
      steps: [`Sort: ${s.join(', ')}`, `There are ${v.length} values. The middle one is number ${(v.length + 1) / 2}.`, `Median = ${ans}`],
      d: { v }
    };
  };

  G.median_even = () => {
    let v;
    do { v = Array.from({ length: pick([4, 6]) }, () => rnd(1, 20)); } while (new Set(v).size < v.length);
    const s = sortNum(v), n = s.length;
    const lo = s[n / 2 - 1], hi = s[n / 2];
    const ans = (lo + hi) / 2;
    return {
      q: `Find the median of ${v.join(', ')}.`,
      ans: N(ans),
      wrongs: [W(N(lo), `There are two middle values (${lo} and ${hi}). Find halfway between them.`),
               W(N(lo + hi), `Add the two middles, then divide by 2.`)],
      steps: [`Sort: ${s.join(', ')}`, `Two middle values: ${lo} and ${hi}`, `Median = (${lo} + ${hi}) ÷ 2 = ${N(ans)}`],
      d: { v }
    };
  };

  G.mode = () => {
    let v, mo, cnt;
    do {
      mo = rnd(1, 12); cnt = rnd(2, 4);
      const others = Array.from({ length: rnd(3, 5) }, () => rnd(1, 15)).filter(x => x !== mo);
      const uniq = [...new Set(others)];
      v = uniq.concat(Array(cnt).fill(mo));
      v.sort(() => Math.random() - 0.5);
    } while (v.length < 5 || Math.max(...v) === mo || cnt === mo || new Set(v).size !== v.length - cnt + 1);
    return {
      q: `Find the mode of ${v.join(', ')}.`,
      ans: N(mo),
      wrongs: [W(N(cnt), `${cnt} is how many times the mode appears. The mode is the value itself.`),
               W(N(Math.max(...v)), 'The mode is the MOST COMMON value, not the biggest.')],
      steps: [`Count how often each value appears.`, `${mo} appears ${cnt} times, more than any other.`, `Mode = ${mo}`],
      d: { v }
    };
  };

  // ---------- Island 7: Venn diagrams, truth tables, probability (Day 7) ----------
  function smallSets() {
    let A, B, I;
    do {
      A = sortNum([...new Set(Array.from({ length: rnd(3, 4) }, () => rnd(1, 9)))]);
      B = sortNum([...new Set(Array.from({ length: rnd(3, 4) }, () => rnd(1, 9)))]);
      I = A.filter(x => B.includes(x));
    } while (I.length < 1 || I.length === A.length || I.length === B.length || A.length < 3 || B.length < 3);
    return { A, B, I, U: sortNum([...new Set(A.concat(B))]) };
  }

  G.set_inter = () => {
    const { A, B, I, U } = smallSets();
    return {
      q: `A = ${setT(A)} and B = ${setT(B)}. Find A ∩ B.`,
      ans: setT(I),
      wrongs: [W(setT(U), '∪ means either or both. ∩ means in BOTH sets.'),
               W(setT(A), 'A ∩ B only keeps the members that are in A AND in B.')],
      steps: [`∩ means in both A and B.`, `Members in both: ${I.join(', ')}`, `A ∩ B = ${setT(I)}`],
      d: { A, B }
    };
  };

  G.set_union = () => {
    const { A, B, I, U } = smallSets();
    return {
      q: `A = ${setT(A)} and B = ${setT(B)}. Find A ∪ B.`,
      ans: setT(U),
      wrongs: [W(setT(I), '∩ means in both. ∪ means in A or B or both.'),
               W(setT(sortNum(A.concat(B))), 'Do not write a member twice in a set.')],
      steps: [`∪ means in A, in B, or in both.`, `List every member once: ${U.join(', ')}`],
      d: { A, B }
    };
  };

  G.set_comp = () => {
    const top = rnd(6, 9);
    const U = Array.from({ length: top }, (_, i) => i + 1);
    let A; do { A = sortNum([...new Set(Array.from({ length: rnd(2, 4) }, () => rnd(1, top)))]); } while (A.length < 2);
    const C = U.filter(x => !A.includes(x));
    return {
      q: `U = ${setT(U)} and A = ${setT(A)}. Find Aᶜ.`,
      ans: setT(C),
      wrongs: [W(setT(A), 'Aᶜ means everything in U that is NOT in A.'),
               W(setT(U), 'Take out the members of A first.')],
      steps: [`Aᶜ = members of U outside A.`, `Remove ${A.join(', ')} from U.`, `Aᶜ = ${setT(C)}`],
      d: { U, A }
    };
  };

  G.venn_union_count = () => {
    const ab = rnd(2, 8), a = ab + rnd(3, 10), b = ab + rnd(3, 10);
    const ans = a + b - ab;
    return {
      q: `n(A) = ${a}, n(B) = ${b} and n(A ∩ B) = ${ab}. Find n(A ∪ B).`,
      ans: N(ans),
      wrongs: [W(N(a + b), `The ${ab} in the overlap are counted twice. Take them away once.`),
               W(N(a + b - 2 * ab), 'Take the overlap away only ONCE.')],
      steps: [`n(A ∪ B) = n(A) + n(B) ${MINUS} n(A ∩ B)`, `= ${a} + ${b} ${MINUS} ${ab}`, `= ${ans}`],
      d: { a, b, ab }
    };
  };

  G.venn_region = () => {
    const ab = rnd(3, 10), a = ab + rnd(4, 12), b = ab + rnd(4, 12);
    const U = a + b - ab + rnd(3, 12);
    const sport = pick([['football', 'badminton'], ['coding', 'drawing'], ['tea', 'coffee']]);
    const askOnly = Math.random() < 0.5;
    if (askOnly) {
      return {
        q: `${U} learners: ${a} like ${sport[0]}, ${b} like ${sport[1]}, ${ab} like both. How many like ${sport[0]} ONLY?`,
        ans: N(a - ab),
        wrongs: [W(N(a), `${a} includes the ${ab} who like both. Take them away.`),
                 W(N(b - ab), `This is ${sport[1]} only.`),
                 W(N(ab), `${ab} is the overlap: the learners who like both.`),
                 W(N(a + b - ab), `This is everyone inside the circles. Count only the ${sport[0]} part outside the overlap.`)]
                 .filter((w, i, all) => w.t !== N(a - ab) && all.findIndex(x => x.t === w.t) === i).slice(0, 2),
        steps: [`Start with the overlap: ${ab}`, `${sport[0]} only = ${a} ${MINUS} ${ab} = ${a - ab}`],
        d: { U, a, b, ab, askOnly }
      };
    }
    const out = U - (a + b - ab);
    return {
      q: `${U} learners: ${a} like ${sport[0]}, ${b} like ${sport[1]}, ${ab} like both. How many like NEITHER?`,
      ans: N(out),
      wrongs: [W(N(U - a - b), 'The overlap was taken away twice. Find n(A ∪ B) first.'),
               W(N(a + b - ab), 'This is how many like at least one. Take it away from the total.')],
      steps: [`Inside the circles: ${a} + ${b} ${MINUS} ${ab} = ${a + b - ab}`, `Neither = ${U} ${MINUS} ${a + b - ab} = ${out}`],
      d: { U, a, b, ab, askOnly }
    };
  };

  const TF = b => (b ? 'True (T)' : 'False (F)');
  const tv = b => (b ? 'T' : 'F');

  G.logic_eval = () => {
    const p = Math.random() < 0.5, q = Math.random() < 0.5;
    const ops = [
      ['¬p', !p, `NOT flips the value: ¬${tv(p)} = ${tv(!p)}`, 'NOT simply flips T to F, or F to T.'],
      ['p ∧ q', p && q, `AND needs BOTH true: ${tv(p)} ∧ ${tv(q)} = ${tv(p && q)}`, 'AND is true only when BOTH sides are true.'],
      ['p ∨ q', p || q, `OR needs at least one true: ${tv(p)} ∨ ${tv(q)} = ${tv(p || q)}`, 'OR is true when at least ONE side is true.'],
      ['p → q', !p || q, `IF…THEN is false only for T → F: ${tv(p)} → ${tv(q)} = ${tv(!p || q)}`, 'IF…THEN is false only when p is T and q is F.']
    ];
    const [e, val, step, why] = pick(ops);
    return {
      q: `p = ${tv(p)} and q = ${tv(q)}. Find ${e}.`,
      ans: TF(val),
      wrongs: [W(TF(!val), why)],
      steps: [step],
      d: { p, q, e }
    };
  };

  G.logic_three = () => {
    const p = Math.random() < 0.5, q = Math.random() < 0.5, r = Math.random() < 0.5;
    const forms = [
      ['(p ∨ q) ∧ ¬r', (p || q) && !r, [`Brackets first: ${tv(p)} ∨ ${tv(q)} = ${tv(p || q)}`, `¬r = ${tv(!r)}`, `${tv(p || q)} ∧ ${tv(!r)} = ${tv((p || q) && !r)}`]],
      ['(p ∧ q) ∨ r', (p && q) || r, [`Brackets first: ${tv(p)} ∧ ${tv(q)} = ${tv(p && q)}`, `${tv(p && q)} ∨ ${tv(r)} = ${tv((p && q) || r)}`]],
      ['¬p ∧ q', !p && q, [`¬p = ${tv(!p)}`, `${tv(!p)} ∧ ${tv(q)} = ${tv(!p && q)}`]]
    ];
    const [e, val, steps] = pick(forms);
    return {
      q: `p = ${tv(p)}, q = ${tv(q)} and r = ${tv(r)}. Find ${e}.`,
      ans: TF(val),
      wrongs: [W(TF(!val), 'Work out the brackets and the NOT first. Then AND needs both true; OR needs one.')],
      steps,
      d: { p, q, r, e }
    };
  };

  G.logic_words = () => {
    const pairs = [['It rains', 'I bring an umbrella'], ['I study', 'I pass'], ['The light is red', 'the car stops']];
    const [ps, qs] = pick(pairs);
    const p = Math.random() < 0.5, q = Math.random() < 0.5;
    const val = !p || q;
    return {
      q: `p: “${ps}” is ${tv(p)}. q: “${qs}” is ${tv(q)}. Is “IF p THEN q” true?`,
      ans: TF(val),
      wrongs: [W(TF(!val), 'IF…THEN is broken (false) only when p happens (T) and q does not (F).')],
      steps: [`p → q with p = ${tv(p)}, q = ${tv(q)}`, val ? (p ? 'p is T and q is T: the promise is kept.' : 'p is F, so the promise is not broken: T.') : 'p is T and q is F: the promise is broken, so F.'],
      d: { p, q }
    };
  };

  G.prob_die = () => {
    const kinds = [
      ['an even number', [2, 4, 6]], ['an odd number', [1, 3, 5]],
      ['a number less than 3', [1, 2]], ['a number less than 5', [1, 2, 3, 4]],
      ['a number more than 4', [5, 6]], ['a 6', [6]], ['a number more than 2', [3, 4, 5, 6]]
    ];
    const [txt, want] = pick(kinds);
    const k = want.length;
    const w2 = F(1, k) === F(k, 6) || F(1, k) === F(6 - k, 6) ? F(k, 6 * 2) : F(1, k);
    return {
      q: `A fair die has faces 1 to 6. Find P(${txt}).`,
      ans: F(k, 6),
      wrongs: [W(F(6 - k, 6), 'This is the chance of NOT getting it.'),
               W(w2, `Count the outcomes you want (${k}) and divide by ALL outcomes (6).`)],
      steps: [`Outcomes you want: ${want.join(', ')} (${k})`, `Total outcomes: 6`, `P = ${FR(k, 6)}${F(k, 6) !== FR(k, 6) ? ' = ' + F(k, 6) : ''}`],
      d: { k }
    };
  };

  G.prob_comp = () => {
    const p = pick([0.1, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.6, 0.7, 0.8, 0.9]);
    const ev = pick([['rain', 'no rain'], ['the bus is late', 'the bus is not late'], ['a red light', 'not a red light']]);
    const ans = clean(1 - p);
    const w2 = ans === 0.5 || p === 0.5 ? clean(1 - p / 2) : 0.5;
    return {
      q: `P(${ev[0]}) = ${N(p)}. Find P(${ev[1]}).`,
      ans: N(ans),
      wrongs: [W(N(p), 'That is P(' + ev[0] + '). The two must add up to 1.'),
               W(N(w2), 'Use the complement rule: P(not A) = 1 − P(A).')],
      steps: [`P(not A) = 1 ${MINUS} P(A)`, `= 1 ${MINUS} ${N(p)} = ${N(ans)}`],
      d: { p }
    };
  };

  G.prob_exp = () => {
    const n = pick([20, 25, 40, 50, 60, 80]);
    let k; do { k = rnd(2, n - 2); } while (!Number.isInteger(clean(k * 100 / n)) || k * 2 === n);
    const col = pick(['red', 'blue', 'green']);
    const ans = k / n;
    const w2 = n === 100 ? (k + 10) / 100 : k / 100;
    return {
      q: `A spinner lands on ${col} ${k} times in ${n} spins. Estimate P(${col}).`,
      ans: N(ans),
      wrongs: [W(N((n - k) / n), `This is P(not ${col}). Use ${col} results ÷ total spins.`),
               W(N(w2), `Divide by the number of spins (${n}), not by 100.`)],
      steps: [`P ≈ results ÷ trials`, `= ${k} ÷ ${n} = ${N(ans)}`],
      d: { k, n }
    };
  };

  G.prob_expected = () => {
    const face = rnd(1, 6);
    const N2 = 6 * rnd(5, 30);
    const ans = N2 / 6;
    return {
      q: `A fair die is rolled ${N2} times. How many times would you expect to get a ${face}?`,
      ans: N(ans),
      wrongs: [W(F(1, 6), 'This is the probability. Multiply it by the number of rolls.'),
               W(N(N2 - ans), `This is how many times you expect NOT to get a ${face}.`)],
      steps: [`P(${face}) = 1/6`, `Expected = probability × number of trials`, `= 1/6 × ${N2} = ${N(ans)}`],
      d: { N2 }
    };
  };

  G.prob_coins = () => {
    const kinds = [
      ['two heads', 1, '1/2 is for ONE coin. With two coins there are 4 outcomes: HH, HT, TH, TT.'],
      ['two tails', 1, 'With two coins there are 4 outcomes: HH, HT, TH, TT. Only TT works.'],
      ['at least one head', 3, 'At least one head means HH, HT or TH: 3 outcomes.'],
      ['one head and one tail', 2, 'HT and TH are different outcomes. That is 2 out of 4.']
    ];
    const [txt, k, why] = pick(kinds);
    const ans = F(k, 4);
    const pool = ['1/4', '1/2', '3/4', '1/3', '2/3'].filter(x => x !== ans);
    const wr = k === 2 ? ['1/3', '1/4'] : k === 3 ? ['2/3', '1/2'] : ['1/2', '1/3'];
    return {
      q: `Two fair coins are tossed. Find P(${txt}).`,
      ans,
      wrongs: wr.map(t => W(t, why)),
      steps: [`List all outcomes: HH, HT, TH, TT (4)`, `Outcomes you want: ${k}`, `P = ${FR(k, 4)}${ans !== FR(k, 4) ? ' = ' + ans : ''}`],
      d: { k }
    };
  };


  // ---------- more question kinds (added for variety) ----------
  const YN = b => (b ? 'Yes' : 'No');

  G.frac_equiv = () => {
    let p, q; do { q = rnd(3, 9); p = rnd(1, q - 1); } while (gcd(p, q) !== 1);
    const k1 = rnd(2, 5); let k2; do { k2 = rnd(2, 6); } while (k2 === k1);
    const same = Math.random() < 0.5;
    const a = p * k1, b = q * k1, c = same ? p * k2 : p * k2 + 1, d = q * k2;
    return {
      q: `Is ${FR(a, b)} equal to ${FR(c, d)}?`,
      ans: same ? 'Yes, they are equal' : 'No, they are not equal',
      wrongs: [W(same ? 'No, they are not equal' : 'Yes, they are equal', `Simplify both fractions and compare. ${FR(a, b)} = ${F(a, b)} and ${FR(c, d)} = ${F(c, d)}.`)],
      steps: [`Simplify ${FR(a, b)}: ${F(a, b)}`, `Simplify ${FR(c, d)}: ${F(c, d)}`, same ? 'They are the same, so the fractions are equal.' : 'They are different, so the fractions are not equal.'],
      d: { a, b, c, d }
    };
  };

  G.frac_missing = () => {
    let a, b; do { b = rnd(3, 9); a = rnd(2, b - 1); } while (gcd(a, b) !== 1);
    const k = rnd(2, 6), d = b * k;
    return {
      q: `Fill in the missing number: ${FR(a, b)} = ?/${d}`,
      ans: N(a * k),
      wrongs: [W(N(a + d - b), `Do not add. The bottom was multiplied by ${k}, so multiply the top by ${k} too.`),
               W(N(k), `${k} is what you multiply by. Now multiply the top (${a}) by it.`)],
      steps: [`${b} × ${k} = ${d}, so the bottom was multiplied by ${k}.`, `Do the same to the top: ${a} × ${k} = ${a * k}`],
      d: { a, b, d }
    };
  };

  G.bodmas_word = () => {
    const n = rnd(2, 6), pr = rnd(3, 9), del = rnd(2, 8);
    const item = pick(['drinks', 'burgers', 'notebooks', 'tickets']);
    return {
      q: `${n} ${item} cost RM${pr} each. Delivery costs RM${del}. Find the total cost.`,
      ans: RM(n * pr + del),
      wrongs: [W(RM(n * (pr + del)), `Delivery is paid once. Multiply first (${n} × ${pr}), then add RM${del}.`),
               W(RM(n + pr + del), `${n} items at RM${pr} each means ${n} × ${pr}, not ${n} + ${pr}.`)],
      steps: [`Write it: ${n} × ${pr} + ${del}`, `Multiply first: ${n} × ${pr} = ${n * pr}`, `Add delivery: ${n * pr} + ${del} = ${RM(n * pr + del)}`],
      d: { n, pr, del }
    };
  };

  G.bodmas_brackets_where = () => {
    const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 6);
    const target = (a + b) * c;
    return {
      q: `Where do the brackets go to make ${a} + ${b} × ${c} = ${target}?`,
      ans: `(${a} + ${b}) × ${c}`,
      wrongs: [W(`${a} + (${b} × ${c})`, `This gives ${a} + ${b * c} = ${a + b * c}, not ${target}.`),
               W('No brackets needed', `Without brackets you multiply first: ${a} + ${b * c} = ${a + b * c}, not ${target}.`)],
      steps: [`Try (${a} + ${b}) × ${c}: brackets first, ${a} + ${b} = ${a + b}`, `${a + b} × ${c} = ${target} ✓`],
      d: { a, b, c }
    };
  };

  G.pct_to_frac = () => {
    const x = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95]);
    return {
      q: `Write ${x}% as a fraction in its simplest form.`,
      ans: F(x, 100),
      wrongs: [W(FR(x, 100), `This is equal, but not the simplest. Divide top and bottom by ${gcd(x, 100)}.`),
               W(FR(x, 10), 'Percent means out of 100, not out of 10.')],
      steps: [`Percent means out of 100: ${x}% = ${FR(x, 100)}`, `Divide top and bottom by ${gcd(x, 100)}: ${F(x, 100)}`],
      d: { x }
    };
  };

  G.ratio_simplify = () => {
    const k = pick([4, 6, 8, 9, 10, 12]);
    let p, q; do { p = rnd(1, 7); q = rnd(1, 7); } while (p === q || gcd(p, q) !== 1);
    const a = k * p, b = k * q;
    const f = [2, 3, 5].find(x => k % x === 0);
    return {
      q: `Simplify the ratio ${a} : ${b}.`,
      ans: `${p} : ${q}`,
      wrongs: [W(`${a / f} : ${b / f}`, `This is equal, but not the simplest. You can still divide both parts by ${k / f}.`),
               W(`${q} : ${p}`, 'Keep the parts in the same order as the question.')],
      steps: [`Find the biggest number that divides ${a} and ${b}: ${k}`, `${a} ÷ ${k} = ${p} and ${b} ÷ ${k} = ${q}`, `So ${a} : ${b} = ${p} : ${q}`],
      d: { a, b }
    };
  };

  G.split_ratio = () => {
    const r = pick([80, 70, 75, 60]);
    const g = gcd(r, 100 - r), pa = r / g, pb = (100 - r) / g, parts = pa + pb;
    const Ntot = parts * 100 * rnd(2, 15);
    const one = Ntot / parts;
    return {
      q: `Split ${Ntot.toLocaleString('en-US')} labelled photos into training and testing groups in the ratio ${r} : ${100 - r}. How many photos are for training?`,
      ans: N(one * pa),
      wrongs: [W(N(one * pb), 'That is the testing group. Training is the first part of the ratio.'),
               W(N(one), `That is only ONE part. Training gets ${pa} parts.`)],
      steps: [`${r} : ${100 - r} = ${pa} : ${pb}`, `Total parts = ${pa} + ${pb} = ${parts}`, `One part = ${Ntot.toLocaleString('en-US')} ÷ ${parts} = ${N(one)}`, `Training = ${pa} × ${N(one)} = ${N(one * pa)}`],
      d: { Ntot, r }
    };
  };

  G.discount_tax = () => {
    const x = pick([10, 20, 25, 50]);
    let p; do { p = 20 * rnd(3, 30); } while (!Number.isInteger(p * (1 - x / 100)));
    const P1 = p * (1 - x / 100), fin = clean(P1 * 1.06);
    return {
      q: `A RM${p} bag has ${x}% off. Then an example 6% tax is added. Find the final price.`,
      ans: RM(fin),
      wrongs: [W(RM(P1 + 0.06 * p), 'Work out the tax on the NEW price after the discount, not the old price.'),
               W(RM(P1), 'You found the sale price. Now add the 6% tax.')],
      steps: [`Discount = ${N(x / 100)} × ${p} = RM${N(p - P1)}`, `New price = ${p} ${MINUS} ${N(p - P1)} = RM${N(P1)}`, `Tax = 0.06 × ${N(P1)} = RM${N(clean(P1 * 0.06))}`, `Final = ${N(P1)} + ${N(clean(P1 * 0.06))} = ${RM(fin)}`],
      d: { p, x }
    };
  };

  G.eq_check = () => {
    const a = rnd(2, 6), x0 = rnd(1, 9), b = rnd(1, 12), c = a * x0 + b;
    const v = Math.random() < 0.5 ? x0 : x0 + pick([-1, 1, 2]);
    const ok = a * v + b === c;
    return {
      q: `Is x = ${N(v)} a solution of ${a}x + ${b} = ${c}?`,
      ans: YN(ok),
      wrongs: [W(YN(!ok), `Put x = ${N(v)} into the left side: ${a} × ${N(v)} + ${b} = ${N(a * v + b)}. Compare it with ${c}.`)],
      steps: [`Left side: ${a} × ${N(v)} + ${b} = ${N(a * v + b)}`, ok ? `${N(a * v + b)} = ${c}, so yes.` : `${N(a * v + b)} is not ${c}, so no.`],
      d: { a, b, c, v }
    };
  };

  G.eq_div = () => {
    const a = rnd(2, 9), b = rnd(2, 12);
    return {
      q: `Solve x ÷ ${a} = ${b}`,
      ans: 'x = ' + N(a * b),
      wrongs: [W('x = ' + N(b / a), `Undo ÷ ${a} by MULTIPLYING both sides by ${a}.`),
               W('x = ' + N(a + b), `Undo ÷ by multiplying, not adding: ${b} × ${a}.`)],
      steps: [`Multiply both sides by ${a}.`, `x = ${b} × ${a} = ${a * b}`, `Check: ${a * b} ÷ ${a} = ${b} ✓`],
      d: { a, b }
    };
  };

  G.eq_sub_two = () => {
    const a = rnd(2, 6), x = rnd(2, 10), b = rnd(1, 12);
    const c = a * x - b;
    return {
      q: `Solve ${a}x ${MINUS} ${b} = ${N(c)}`,
      ans: 'x = ' + N(x),
      wrongs: [W('x = ' + N((c - b) / a), `Undo ${MINUS} ${b} by ADDING ${b} to both sides.`),
               W('x = ' + N(c / a + b), `Undo the ${MINUS} ${b} first, then divide by ${a}.`)],
      steps: [`Add ${b} to both sides: ${a}x = ${N(c + b)}`, `Divide by ${a}: x = ${x}`, `Check: ${a} × ${x} ${MINUS} ${b} = ${N(c)} ✓`],
      d: { a, b, c }
    };
  };

  G.ineq_words = () => {
    const forms = [['at least', '≥'], ['more than', '>'], ['at most', '≤'], ['less than', '<']];
    const [ph, sg] = pick(forms);
    const n = 5 * rnd(6, 18);
    const thing = pick([['mark', 'm'], ['age', 'a'], ['speed in km/h', 's']]);
    const others = { '≥': ['>', '≤'], '>': ['≥', '<'], '≤': ['<', '≥'], '<': ['≤', '>'] }[sg];
    const why = { '≥': 'at least includes the number itself', '>': 'more than does NOT include the number itself', '≤': 'at most includes the number itself', '<': 'less than does NOT include the number itself' }[sg];
    return {
      q: `The ${thing[0]} ${thing[1]} must be ${ph} ${n}. Write this as an inequality.`,
      ans: `${thing[1]} ${sg} ${n}`,
      wrongs: others.map(o => W(`${thing[1]} ${o} ${n}`, `“${ph}” means ${sg}: ${why}.`)),
      steps: [`“${ph}” → ${sg}`, `${thing[1]} ${sg} ${n}`],
      d: { ph, n }
    };
  };

  G.ineq_boundary = () => {
    const pass = 5 * rnd(8, 12);
    const sg = pick(['≥', '>']);
    const m = pick([pass - 0.5, pass, pass + 0.5, pass - 1]);
    const ok = sg === '≥' ? m >= pass : m > pass;
    return {
      q: `A pass is a mark ${sg} ${pass}. Is a mark of ${N(m)} a pass?`,
      ans: YN(ok),
      wrongs: [W(YN(!ok), sg === '≥' ? `≥ means ${pass} itself counts. Check if ${N(m)} is ${pass} or more.` : `> means ${pass} itself does NOT count. Check if ${N(m)} is more than ${pass}.`)],
      steps: [`Rule: mark ${sg} ${pass}`, `Is ${N(m)} ${sg} ${pass}? ${ok ? 'Yes' : 'No'}.`],
      d: { pass, sg, m }
    };
  };

  G.line_table = () => {
    const m = rnd(2, 5), c = rnd(1, 9);
    const ys = [0, 1, 2].map(x => m * x + c);
    return {
      q: `For y = ${m}x + ${c}, find y when x = 0, 1 and 2.`,
      ans: ys.join(', '),
      wrongs: [W([0, 1, 2].map(x => m * x).join(', '), `You forgot to add c = ${c}.`),
               W([1, 2, 3].map(x => m * x + c).join(', '), 'Start with x = 0, then 1, then 2.')],
      steps: [`x = 0: y = ${m}(0) + ${c} = ${ys[0]}`, `x = 1: y = ${m}(1) + ${c} = ${ys[1]}`, `x = 2: y = ${m}(2) + ${c} = ${ys[2]}`],
      d: { m, c }
    };
  };

  G.line_cross = () => {
    let m = rnd(-5, 6); if (m === 0 || m === 1 || m === -1) m = 3;
    let c = rnd(-8, 9); if (c === 0 || c === m) c = 5;
    return {
      q: `Where does the line ${lineEq(m, c)} cross the y-axis?`,
      ans: `(0, ${N(c)})`,
      wrongs: [W(`(${N(c)}, 0)`, 'On the y-axis, x = 0. Write x first: (0, c).'),
               W(`(0, ${N(m)})`, `${N(m)} is the gradient m. The crossing point uses c.`)],
      steps: [`In y = mx + c, c is where the line crosses the y-axis.`, `c = ${N(c)}, so the point is (0, ${N(c)}).`],
      d: { m, c }
    };
  };

  G.ap_next = () => {
    const a = rnd(1, 40), d = pick([2, 3, 4, 5, 6, 7, 9, -2, -3, -5]);
    const t = [0, 1, 2, 3].map(i => a + i * d);
    return {
      q: `Find the next term: ${t.map(N).join(', ')}, …`,
      ans: N(a + 4 * d),
      wrongs: [W(N(a + 5 * d), `Add d only once to the last term: ${N(t[3])} + (${N(d)}).`),
               W(N(a + 3 * d - d), d > 0 ? 'The terms go UP, so the next one is bigger.' : 'The terms go DOWN, so the next one is smaller.')],
      steps: [`d = ${N(t[1])} ${MINUS} ${N(t[0])} = ${N(d)}`, `Next = ${N(t[3])} + (${N(d)}) = ${N(a + 4 * d)}`],
      d: { t }
    };
  };

  G.ap_word = () => {
    const a = rnd(2, 20), d = rnd(2, 6), n = rnd(6, 15);
    return {
      q: `You save RM${a} in week 1, then RM${d} more each week. How much do you save in week ${n}?`,
      ans: RM(a + (n - 1) * d),
      wrongs: [W(RM(a + n * d), `Week ${n} has only ${n - 1} jumps after week 1. Use (n ${MINUS} 1).`),
               W(RM(n * d), `Start from the first week's RM${a}. Tₙ = a + (n − 1)d.`)],
      steps: [`a = ${a}, d = ${d}, n = ${n}`, `T${sub(n)} = ${a} + ${n - 1} × ${d}`, `= ${a} + ${(n - 1) * d} = ${RM(a + (n - 1) * d)}`],
      d: { a, d, n }
    };
  };

  G.ap_which_term = () => {
    const a = rnd(1, 15), d = rnd(2, 6), k = rnd(5, 20);
    const T = a + (k - 1) * d;
    return {
      q: `In ${a}, ${a + d}, ${a + 2 * d}, …, which term is ${T}?`,
      ans: `Term ${k}`,
      wrongs: [W(`Term ${k - 1}`, `That is the number of jumps. The term number is jumps + 1.`),
               W(`Term ${k + 1}`, `Use ${T} = ${a} + (n ${MINUS} 1) × ${d} and solve for n.`)],
      steps: [`${T} = ${a} + (n ${MINUS} 1) × ${d}`, `(n ${MINUS} 1) × ${d} = ${T - a}`, `n ${MINUS} 1 = ${k - 1}, so n = ${k}`],
      d: { a, d, T }
    };
  };

  G.mode_two = () => {
    let v, m1, m2;
    do {
      m1 = rnd(1, 9); m2 = rnd(1, 9);
      const others = [...new Set(Array.from({ length: 3 }, () => rnd(1, 12)))].filter(x => x !== m1 && x !== m2);
      v = others.concat([m1, m1, m2, m2]).sort(() => Math.random() - 0.5);
    } while (m1 === m2 || v.length < 6);
    const [lo, hi] = sortNum([m1, m2]);
    return {
      q: `Find the mode of ${v.join(', ')}.`,
      ans: `${lo} and ${hi}`,
      wrongs: [W(`${lo} only`, `${hi} also appears twice. A data set can have two modes.`),
               W('No mode', `${lo} and ${hi} each appear twice, more than the others. So there are two modes.`)],
      steps: [`Count each value.`, `${lo} appears twice and ${hi} appears twice.`, `Two modes: ${lo} and ${hi}`],
      d: { v }
    };
  };

  G.mean_missing = () => {
    let M, three, x;
    do { M = rnd(5, 15); three = [rnd(1, 20), rnd(1, 20), rnd(1, 20)]; x = 4 * M - three.reduce((s, y) => s + y, 0); } while (x < 1 || x > 30 || x === M);
    const m3 = three.reduce((s, y) => s + y, 0) / 3;
    return {
      q: `The mean of 4 numbers is ${M}. Three of them are ${three.join(', ')}. Find the fourth number.`,
      ans: N(x),
      wrongs: [W(N(M), `${M} is the mean. Find the total first: 4 × ${M} = ${4 * M}.`),
               W(N(Number.isInteger(clean(m3)) && clean(m3) !== x && clean(m3) !== M ? m3 : 4 * M), Number.isInteger(clean(m3)) && clean(m3) !== x && clean(m3) !== M ? 'That is the mean of the three numbers.' : 'That is the total of all four. Take away the three numbers you know.')],
      steps: [`Total of all 4 = 4 × ${M} = ${4 * M}`, `Three known: ${three.join(' + ')} = ${three.reduce((s, y) => s + y, 0)}`, `Fourth = ${4 * M} ${MINUS} ${three.reduce((s, y) => s + y, 0)} = ${x}`],
      d: { M, three }
    };
  };

  G.which_average = () => {
    let v, med, mean;
    do {
      const base = rnd(8, 20);
      v = [base, base + rnd(0, 3), base + rnd(1, 4), base + rnd(2, 5)];
      v.push(base + rnd(60, 120));
      v = sortNum(v);
      med = median(v); mean = v.reduce((s, x) => s + x, 0) / 5;
    } while (!Number.isInteger(clean(mean * 10)) || med === mean);
    return {
      q: `Monthly spending: ${v.map(x => 'RM' + x).join(', ')}. Which is the better “typical” amount?`,
      ans: `The median, ${RM(med)}`,
      wrongs: [W(`The mean, ${RM(mean)}`, `RM${v[4]} is much bigger than the rest and pulls the mean up. The median is not pulled up.`),
               W(`The largest, RM${v[4]}`, 'The largest value is not typical. Use an average that is not pulled up by one big value.')],
      steps: [`Mean = ${v.reduce((s, x) => s + x, 0)} ÷ 5 = ${RM(mean)}`, `Median = middle value = ${RM(med)}`, `One very big value pulls the mean up, so the median is more typical.`],
      d: { v }
    };
  };

  G.prob_bag = () => {
    let r, b; do { r = rnd(1, 9); b = rnd(1, 9); } while (r === b || F(r, b) === F(r, r + b));
    const col = pick([['red', 'blue'], ['green', 'yellow'], ['white', 'black']]);
    return {
      q: `A bag has ${r} ${col[0]} and ${b} ${col[1]} balls. One ball is picked at random. Find P(${col[0]}).`,
      ans: F(r, r + b),
      wrongs: [W(F(r, b), `Divide by ALL the balls: ${r} + ${b} = ${r + b}.`),
               W(F(b, r + b), `That is P(${col[1]}).`)],
      steps: [`Total balls = ${r} + ${b} = ${r + b}`, `P(${col[0]}) = ${FR(r, r + b)}${F(r, r + b) !== FR(r, r + b) ? ' = ' + F(r, r + b) : ''}`],
      d: { r, b }
    };
  };

  const COLS = { 'p ∧ q': [1, 0, 0, 0], 'p ∨ q': [1, 1, 1, 0], 'p → q': [1, 0, 1, 1], '¬p ∧ q': [0, 0, 1, 0], '¬p ∨ q': [1, 0, 1, 1], 'p ∧ ¬q': [0, 1, 0, 0] };
  const colText = c => c.map(x => (x ? 'T' : 'F')).join(', ');
  G.logic_column = () => {
    const e = pick(Object.keys(COLS));
    const ans = colText(COLS[e]);
    const pool = [...new Set(Object.values(COLS).map(colText))].filter(t => t !== ans).sort(() => Math.random() - 0.5);
    return {
      q: `Complete the column for ${e} for the rows p, q = TT, TF, FT, FF.`,
      ans,
      wrongs: pool.slice(0, 2).map(t => W(t, 'Work one row at a time. AND needs both true, OR needs one true, NOT flips, and IF…THEN is false only for T → F.')),
      steps: ['TT, TF, FT, FF', ...['TT', 'TF', 'FT', 'FF'].map((r, i) => `${r}: ${COLS[e][i] ? 'T' : 'F'}`)],
      d: { e }
    };
  };

  G.prob_venn = () => {
    const a = rnd(3, 12), b = rnd(3, 12), c = rnd(2, 8), out = rnd(2, 8);
    const U = a + b + c + out;
    const sp = pick([['music', 'sport'], ['coding', 'drawing']]);
    const ask = pick(['both', 'only', 'either']);
    const want = ask === 'both' ? c : ask === 'only' ? a : a + b + c;
    const txt = ask === 'both' ? `likes both ${sp[0]} and ${sp[1]}` : ask === 'only' ? `likes ${sp[0]} only` : `likes ${sp[0]} or ${sp[1]} (or both)`;
    const w1 = ask === 'both' ? F(c, a + b + c) : ask === 'only' ? F(a + c, U) : F(a + b + 2 * c, U);
    const w2 = ask === 'both' ? F(a + b + c, U) : ask === 'only' ? F(a, a + c) : F(U - want, U);
    return {
      q: `${U} learners: ${a} like ${sp[0]} only, ${b} like ${sp[1]} only, ${c} like both, ${out} like neither. One learner is picked at random. Find P(the learner ${txt}).`,
      ans: F(want, U),
      wrongs: [W(w1, `Count the learners you want (${want}) and divide by everyone (${U}).`),
               W(w2, `Count the learners you want (${want}) and divide by everyone (${U}).`)],
      steps: [`Learners you want: ${want}`, `Everyone: ${U}`, `P = ${FR(want, U)}${F(want, U) !== FR(want, U) ? ' = ' + F(want, U) : ''}`],
      d: { a, b, c, out, ask }
    };
  };

  G.prob_dice_total = () => {
    const k = rnd(2, 12), ways = 6 - Math.abs(k - 7);
    return {
      q: `Two fair dice are rolled and the scores are added. Find P(total = ${k}).`,
      ans: F(ways, 36),
      wrongs: [W(F(1, 11) === F(ways, 36) ? F(1, 12) : F(1, 11), 'There are 36 equally likely outcomes (6 × 6), not 11 totals.'),
               W(F(ways === 1 ? 2 : 1, 36), 'Count every pair that makes the total, for example (1, 6) and (6, 1) are different.')],
      steps: [`Total outcomes = 6 × 6 = 36`, `Pairs that make ${k}: ${ways}`, `P = ${FR(ways, 36)}${F(ways, 36) !== FR(ways, 36) ? ' = ' + F(ways, 36) : ''}`],
      d: { k }
    };
  };

  // ---------- more question kinds (second set) ----------
  // DN writes a decimal exactly (up to 8 places), where N would round it to 2.
  const DN = x => { x = Math.round(x * 1e8) / 1e8; return (x < 0 ? MINUS : '') + String(Math.abs(x)); };
  const fracWhy = (n, d) => FR(n, d) === F(n, d) ? FR(n, d) : `${FR(n, d)} = ${F(n, d)}`;
  const NAMES = ['Ali', 'Mei', 'Raj', 'Siti', 'Jun', 'Aisyah', 'Daniel', 'Priya', 'Hafiz', 'Wei Ling'];

  // Day 1: BODMAS, fractions and decimals
  G.frac_add_same = () => {
    const d = pick([5, 6, 7, 8, 9, 10, 12]);
    let a, b; do { a = rnd(1, d - 1); b = rnd(1, d - 1); } while (a + b >= 2 * d || a === b);
    return {
      q: `Work out ${FR(a, d)} + ${FR(b, d)}. Give your answer in its simplest form.`,
      ans: F(a + b, d),
      wrongs: [W(F(a + b, 2 * d), 'Do not add the bottoms. The bottom number stays the same.'),
               W(F(a * b, d), 'This is +, not ×. Add the top numbers.')],
      steps: [`Same bottom number, so add the tops: ${a} + ${b} = ${a + b}`, `${FR(a, d)} + ${FR(b, d)} = ${fracWhy(a + b, d)}`],
      d: { a, b, d }
    };
  };
  G.frac_add_diff = () => {
    const pairs = [[2, 3], [2, 5], [3, 4], [2, 7], [3, 5], [4, 5], [3, 8], [4, 6], [2, 9], [5, 6]];
    const [b, d] = pick(pairs), a = rnd(1, b - 1), c = rnd(1, d - 1);
    const L = b * d / gcd(b, d), top = a * (L / b) + c * (L / d);
    return {
      q: `Work out ${FR(a, b)} + ${FR(c, d)}.`,
      ans: F(top, L),
      wrongs: [W(F(a + c, b + d), 'Never add the bottoms. Make the bottom numbers the same first.'),
               W(F(a + c, L), `Change BOTH tops when you change the bottoms to ${L}.`)],
      steps: [`Common bottom number: ${L}`, `${FR(a, b)} = ${FR(a * (L / b), L)} and ${FR(c, d)} = ${FR(c * (L / d), L)}`, `${a * (L / b)} + ${c * (L / d)} = ${top}, so the answer is ${fracWhy(top, L)}`],
      d: { a, b, c, d }
    };
  };
  G.frac_mul = () => {
    let a, b, c, d; do { b = rnd(2, 9); d = rnd(2, 9); a = rnd(1, b - 1); c = rnd(1, d - 1); } while (b === d && a === c);
    return {
      q: `Work out ${FR(a, b)} × ${FR(c, d)}.`,
      ans: F(a * c, b * d),
      wrongs: [W(F(a * d, b * c), 'That is ÷. To multiply, do top × top and bottom × bottom.'),
               W(F(a + c, b + d), 'Do not add. Multiply the tops, then multiply the bottoms.')],
      steps: [`Tops: ${a} × ${c} = ${a * c}`, `Bottoms: ${b} × ${d} = ${b * d}`, `Answer: ${fracWhy(a * c, b * d)}`],
      d: { a, b, c, d }
    };
  };
  G.frac_div = () => {
    let a, b, c, d; do { b = rnd(2, 9); d = rnd(2, 9); a = rnd(1, b - 1); c = rnd(1, d - 1); } while (a * d === b * c);
    return {
      q: `Work out ${FR(a, b)} ÷ ${FR(c, d)}.`,
      ans: F(a * d, b * c),
      wrongs: [W(F(a * c, b * d), `You multiplied without flipping. Flip the second fraction: ${FR(d, c)}.`),
               W(F(b * c, a * d), `Flip only the SECOND fraction, then multiply.`)],
      steps: ['Keep, change, flip: keep the first fraction, change ÷ to ×, flip the second.', `${FR(a, b)} × ${FR(d, c)}`, `= ${fracWhy(a * d, b * c)}`],
      d: { a, b, c, d }
    };
  };
  G.frac_of_amount = () => {
    const b = pick([3, 4, 5, 6, 8, 10]), a = rnd(2, b - 1), k = rnd(2, 12), T = b * k;
    const thing = pick([['RM', ''], ['', ' students'], ['', ' kg'], ['', ' minutes']]);
    const fmt = v => thing[0] + N(v) + thing[1];
    return {
      q: `Find ${FR(a, b)} of ${fmt(T)}.`,
      ans: fmt(a * k),
      wrongs: [W(fmt(k), `That is only ${FR(1, b)}. You need ${a} of those parts.`),
               W(fmt(T * a), `Divide by ${b} too: ${T} ÷ ${b} × ${a}.`)],
      steps: [`One part: ${T} ÷ ${b} = ${k}`, `${a} parts: ${a} × ${k} = ${a * k}`],
      d: { a, b, T }
    };
  };
  G.dec_add = () => {
    const x = rnd(11, 99) / 10 + rnd(1, 9) / 100, y = rnd(11, 99) / 10;
    const ans = Math.round((x + y) * 100) / 100;
    const yW = Math.floor(y) + (Math.round(y * 10) % 10) / 100;     // 2.7 read as 2.07
    return {
      q: `Work out ${DN(x)} + ${DN(y)}.`,
      ans: DN(ans),
      wrongs: [W(DN(Math.round((x + yW) * 100) / 100), `${DN(y)} is ${DN(y)}0, not ${DN(yW)}. Line up the decimal points.`),
               W(DN(Math.round((x + y / 10) * 100) / 100), 'Line up the decimal points, not the last digits.')],
      steps: [`Line up the points: ${x.toFixed(2)} + ${y.toFixed(2)}`, `= ${ans.toFixed(2)}`],
      d: { x, y }
    };
  };
  G.dec_mul = () => {
    const a = rnd(2, 9), b = rnd(2, 9), da = pick([1, 2]), db = 1;
    const x = a / Math.pow(10, da), y = b / 10, ans = a * b / Math.pow(10, da + db);
    return {
      q: `Work out ${DN(x)} × ${DN(y)}.`,
      ans: DN(ans),
      wrongs: [W(DN(a * b / Math.pow(10, da + db - 1)), `Count ALL the decimal places: ${da} + ${db} = ${da + db}.`),
               W(DN(a * b / Math.pow(10, da + db + 1)), `${da + db} decimal places in the answer, not ${da + db + 1}.`)],
      steps: [`Ignore the points: ${a} × ${b} = ${a * b}`, `Decimal places: ${da} + ${db} = ${da + db}`, `So the answer is ${DN(ans)}`],
      d: { x, y }
    };
  };
  G.mixed_to_improper = () => {
    const w = rnd(1, 5), d = pick([2, 3, 4, 5, 6, 8]); let n; do { n = rnd(1, d - 1); } while (gcd(n, d) !== 1);
    return {
      q: `Write ${w} ${FR(n, d)} as an improper fraction.`,
      ans: FR(w * d + n, d),
      wrongs: [W(FR(w + n, d), `Turn the ${w} whole${w > 1 ? 's' : ''} into ${d}ths first: ${w} × ${d} = ${w * d}.`),
               W(FR(w * n + d, d), `Multiply the whole number by the BOTTOM: ${w} × ${d}, then add ${n}.`)],
      steps: [`${w} whole${w > 1 ? 's' : ''} = ${w} × ${d} = ${w * d} ${d}ths`, `Add the ${n}: ${w * d} + ${n} = ${w * d + n}`, `${w} ${FR(n, d)} = ${FR(w * d + n, d)}`],
      d: { w, n, d }
    };
  };
  G.bodmas_neg = () => {
    const a = rnd(2, 15), b = rnd(2, 6), c = rnd(2, 6);
    const ans = a - b * -c;
    return {
      q: `Work out ${a} ${MINUS} ${b} × (${MINUS}${c})`,
      ans: N(ans),
      wrongs: [W(N((a - b) * -c), 'Multiply before you subtract (BODMAS).'),
               W(N(a - b * c), `${b} × (${MINUS}${c}) = ${MINUS}${b * c}, and taking away a negative ADDS.`)],
      steps: [`Multiply first: ${b} × (${MINUS}${c}) = ${MINUS}${b * c}`, `${a} ${MINUS} (${MINUS}${b * c}) = ${a} + ${b * c} = ${ans}`],
      d: { a, b, c }
    };
  };
  G.bodmas_frac_bar = () => {
    let a, b, c, d, top, bot; do { c = rnd(6, 20); d = rnd(1, c - 2); bot = c - d; a = rnd(2, 30); b = rnd(2, 30); top = a + b; } while (top % bot !== 0 || bot === 1 || top / bot === top);
    const ans = top / bot;
    return {
      q: `Work out (${a} + ${b}) ÷ (${c} ${MINUS} ${d})`,
      ans: N(ans),
      wrongs: [Number.isInteger(b / bot) ? W(N(a + b / bot), `Brackets first! Add ${a} + ${b} before you divide.`) : W(N(top * bot), 'The sign between the brackets is ÷, not ×.'),
               W(N(top - bot), `The sign between the brackets is ÷: ${top} ÷ ${bot}.`)],
      steps: [`Top bracket: ${a} + ${b} = ${top}`, `Bottom bracket: ${c} ${MINUS} ${d} = ${bot}`, `${top} ÷ ${bot} = ${ans}`],
      d: { a, b, c, d }
    };
  };

  // Day 2: percentages, rounding, estimation, ratio and proportion
  G.pct_to_dec = () => {
    const p = pick([rnd(11, 99), rnd(1, 9), rnd(1, 9) * 10 + 5, rnd(101, 180)]);
    return {
      q: `Write ${p}% as a decimal.`,
      ans: DN(p / 100),
      wrongs: [W(DN(p / 10), 'Per cent means out of 100, so divide by 100, not 10.'),
               W(DN(p / 1000), 'Divide by 100: move the point TWO places left.')],
      steps: [`${p}% = ${p} ÷ 100`, `= ${DN(p / 100)}`],
      d: { p }
    };
  };
  G.dec_to_pct = () => {
    const x = pick([rnd(1, 9) / 100, rnd(11, 99) / 100, rnd(1, 9) / 10, rnd(101, 250) / 100]);
    return {
      q: `Write ${DN(x)} as a percentage.`,
      ans: DN(x * 100) + '%',
      wrongs: [W(DN(x) + '%', 'Multiply by 100 to change a decimal into a percentage.'),
               W(DN(x * 10) + '%', '× 100 moves the point TWO places right.')],
      steps: [`${DN(x)} × 100 = ${DN(x * 100)}`, `So ${DN(x)} = ${DN(x * 100)}%`],
      d: { x }
    };
  };
  G.round_nearest = () => {
    const to = pick([10, 100, 1000]);
    let n; do { n = rnd(Math.ceil(to * 1.2), to * 99); } while (n % to === 0);
    const ans = Math.round(n / to) * to, down = Math.floor(n / to) * to, up = down + to;
    const other = ans === up ? down : up;
    return {
      q: `Round ${N(n)} to the nearest ${N(to)}.`,
      ans: N(ans),
      wrongs: [W(N(other), `Look at the digit after the ${to === 10 ? 'tens' : to === 100 ? 'hundreds' : 'thousands'} place: ${ans === up ? '5 or more rounds UP' : 'less than 5 rounds DOWN'}.`),
               (() => { const fine = to === 10 ? n : Math.round(n / (to / 10)) * (to / 10); return fine === ans || fine === n ? W(N(n), 'That is not rounded yet.') : W(N(fine), `That is rounded to the nearest ${N(to / 10)}.`); })()],
      steps: [`${N(n)} is between ${N(down)} and ${N(up)}`, `Halfway is ${N(down + to / 2)}. ${N(n)} is ${n >= down + to / 2 ? 'at or above' : 'below'} halfway.`, `So it rounds to ${N(ans)}`],
      d: { n, to }
    };
  };
  G.round_sf = () => {
    const small = Math.random() < 0.35;
    let x, ans, wrongA, wrongB, steps;
    if (!small) {
      const n = rnd(1001, 98999), mag = Math.pow(10, String(n).length - 2);
      ans = Math.round(n / mag) * mag;
      x = n;
      if (ans === n) return G.round_sf();
      wrongA = Math.round(n / (mag * 10)) * mag * 10;
      wrongB = Math.round(n / mag);
      steps = [`The first 2 significant figures are ${String(n).slice(0, 2)}.`, `Look at the next digit: ${String(n)[2]}. ${+String(n)[2] >= 5 ? 'Round up.' : 'Round down.'}`, `Fill the rest with zeros: ${N(ans)}`];
      return { q: `Round ${N(x)} to 2 significant figures.`, ans: N(ans), wrongs: [W(N(wrongA === ans ? ans + mag * 10 : wrongA), 'That is 1 significant figure. Keep TWO.'), W(N(wrongB), 'Keep the number the same size: fill the places with zeros.')], steps, d: { x } };
    }
    let k; do { k = rnd(1001, 9899); } while (k % 10 === 0);
    const p = pick([3, 4]);
    x = k / Math.pow(10, p + 3);                    // like 0.004 72
    const digits = Math.round(k / 100);             // two significant figures
    ans = DN(digits / Math.pow(10, p + 1));
    if (digits % 10 === 0) return G.round_sf();
    return {
      q: `Round ${x.toFixed(p + 3)} to 2 significant figures.`,
      ans,
      wrongs: [W(DN(Math.round(k / 1000) / Math.pow(10, p)), 'That is 1 significant figure. Keep TWO.'),
               W(DN(Math.round(k / 10) / Math.pow(10, p + 2)), 'That is 3 significant figures. Keep TWO. Zeros at the start do not count.')],
      steps: [`Start at the first non-zero digit: ${String(k)[0]}`, `Two significant figures: ${String(k).slice(0, 2)}, next digit ${String(k)[2]} → ${+String(k)[2] >= 5 ? 'round up' : 'round down'}`, `Answer: ${ans}`],
      d: { x }
    };
  };
  G.pct_increase_amount = () => {
    const up = Math.random() < 0.6;
    let a, p, nw; do { a = pick([40, 60, 80, 120, 150, 200, 240, 300, 360, 500]); p = pick([5, 10, 15, 20, 25, 30, 40]); nw = a * (up ? 100 + p : 100 - p) / 100; } while (!Number.isInteger(nw * 100) || nw === p);
    const ch = a * p / 100;
    return {
      q: `${up ? 'Increase' : 'Decrease'} RM${a} by ${p}%.`,
      ans: RM(nw),
      wrongs: [W(RM(ch), `RM${N(ch)} is just the ${up ? 'increase' : 'decrease'}. ${up ? 'Add it to' : 'Take it from'} RM${a}.`),
               W(RM(up ? a + p : a - p), `${p}% of RM${a} is not RM${p}. Work out ${p}% first.`)],
      steps: [`${p}% of ${a} = ${p / 100} × ${a} = ${N(ch)}`, `${a} ${up ? '+' : MINUS} ${N(ch)} = ${RM(nw)}`],
      d: { a, p, up }
    };
  };
  G.reverse_pct = () => {
    let o, p, s; do { o = pick([40, 50, 60, 80, 100, 120, 150, 200, 250, 300]); p = pick([10, 20, 25, 30, 40, 50]); s = o * (100 - p) / 100; } while (!Number.isInteger(s) || !Number.isInteger(s * (1 + p / 100) * 100));
    const w1 = s * (1 + p / 100);
    return {
      q: `In a ${p}% off sale, a bag costs RM${s}. What was the price before the sale?`,
      ans: RM(o),
      wrongs: [W(RM(w1), `The ${p}% was taken from the OLD price, not the sale price. RM${s} is ${100 - p}% of the old price.`),
               W(RM(s + p), `${p}% is a percentage, not RM${p}.`)],
      steps: [`RM${s} is ${100 - p}% of the old price.`, `1% = ${s} ÷ ${100 - p} = ${N(s / (100 - p))}`, `100% = ${N(s / (100 - p))} × 100 = ${RM(o)}`],
      d: { s, p }
    };
  };
  G.simple_interest = () => {
    const P = pick([500, 1000, 1200, 2000, 2500, 4000, 5000]), r = pick([2, 3, 4, 5, 6]), t = rnd(2, 5);
    const I = P * r * t / 100;
    return {
      q: `RM${N(P)} is saved at ${r}% simple interest a year for ${t} years. How much interest is earned?`,
      ans: RM(I),
      wrongs: [W(RM(P * r / 100), `That is only one year. Multiply by ${t} years.`),
               W(RM(P + I), 'That is the total in the bank. The question asks for the interest only.')],
      steps: ['Interest = P × r × t ÷ 100', `= ${N(P)} × ${r} × ${t} ÷ 100`, `= ${RM(I)}`],
      d: { P, r, t }
    };
  };
  G.best_buy = () => {
    let g1, g2, p1, p2, u1, u2;
    do {
      g1 = pick([200, 250, 300, 400, 500]); g2 = g1 * pick([1.5, 2, 2.5, 3]);
      u1 = pick([1, 1.2, 1.5, 1.6, 2, 2.4]); u2 = u1 + pick([-0.4, -0.2, 0.2, 0.4]);
      p1 = clean(g1 / 100 * u1); p2 = clean(g2 / 100 * u2);
    } while (u2 <= 0 || !Number.isInteger(p1 * 100) || !Number.isInteger(p2 * 100));
    const thing = pick(['rice', 'flour', 'coffee', 'sugar']);
    const A = `The ${g1} g pack`, B = `The ${g2} g pack`;
    const ans = u1 < u2 ? A : B, other = u1 < u2 ? B : A;
    return {
      q: `${thing[0].toUpperCase() + thing.slice(1)}: ${g1} g costs ${RM(p1)} and ${g2} g costs ${RM(p2)}. Which is better value?`,
      ans,
      wrongs: [W(other, `Compare the price of the same amount: ${RM(u1)} per 100 g against ${RM(u2)} per 100 g.`),
               W('They are the same value', `Work out the price per 100 g: they are not the same.`)],
      steps: [`${g1} g: ${RM(p1)} ÷ ${g1 / 100} = ${RM(u1)} per 100 g`, `${g2} g: ${RM(p2)} ÷ ${g2 / 100} = ${RM(u2)} per 100 g`, `The cheaper price per 100 g is better value: ${ans.toLowerCase()}.`],
      d: { g1, g2, p1, p2 }
    };
  };
  G.ratio_missing = () => {
    let a, b; do { a = rnd(1, 7); b = rnd(2, 9); } while (a === b || gcd(a, b) !== 1);
    const k = rnd(2, 8);
    return {
      q: `${a} : ${b} = ${a * k} : ?`,
      ans: N(b * k),
      wrongs: [W(N(b + a * k - a), `Ratios multiply, they do not add. ${a} was multiplied by ${k}.`),
               W(N(b * a * k), `${a} × ${k} = ${a * k}, so multiply ${b} by ${k} too.`)],
      steps: [`${a} × ${k} = ${a * k}`, `Do the same to the other side: ${b} × ${k} = ${b * k}`],
      d: { a, b, k }
    };
  };
  G.inverse_prop = () => {
    let w, d, w2, d2; do { w = rnd(2, 8); d = rnd(2, 12); w2 = rnd(2, 12); d2 = w * d / w2; } while (w2 === w || !Number.isInteger(d2) || d2 === d);
    const job = pick([['workers', 'paint a hall', 'days'], ['taps', 'fill a tank', 'hours'], ['students', 'clean the lab', 'hours']]);
    const wrongD = d * w2 / w;
    return {
      q: `${w} ${job[0]} take ${d} ${job[2]} to ${job[1]}. At the same rate, how long do ${w2} ${job[0]} take?`,
      ans: N(d2) + ' ' + job[2],
      wrongs: [W(N(wrongD) + ' ' + job[2], `More ${job[0]} finish FASTER. This is inverse proportion.`),
               W(N(w * d) + ' ' + job[2], `${w * d} is the work for ONE of the ${job[0]}. Share it between ${w2}.`)],
      steps: [`One of the ${job[0]} would take ${w} × ${d} = ${w * d} ${job[2]}`, `${w2} ${job[0]} take ${w * d} ÷ ${w2} = ${N(d2)} ${job[2]}`],
      d: { w, d, w2 }
    };
  };
  G.currency = () => {
    const cur = pick([['USD', 4.5], ['SGD', 3.4], ['GBP', 5.8], ['AUD', 2.9], ['EUR', 4.9]]);
    const toRM = Math.random() < 0.6;
    const n = toRM ? pick([10, 20, 30, 40, 50, 100, 150, 200]) : null;
    if (toRM) {
      return {
        q: `1 ${cur[0]} = RM${cur[1].toFixed(2)}. How many ringgit is ${n} ${cur[0]}?`,
        ans: RM(n * cur[1]),
        wrongs: [W(RM(Math.round(n / cur[1] * 100) / 100), `Each ${cur[0]} is worth MORE than RM1, so you get more ringgit. Multiply.`),
                 W(RM(n + cur[1]), 'Multiply by the rate, do not add it.')],
        steps: [`${n} × ${cur[1].toFixed(2)} = ${RM(n * cur[1])}`],
        d: { n, cur }
      };
    }
    const k = pick([10, 20, 50, 100]), rm = clean(k * cur[1]);
    return {
      q: `1 ${cur[0]} = RM${cur[1].toFixed(2)}. How many ${cur[0]} do you get for ${RM(rm)}?`,
      ans: `${k} ${cur[0]}`,
      wrongs: [W(`${N(Math.round(rm * cur[1] * 100) / 100)} ${cur[0]}`, `Each ${cur[0]} costs RM${cur[1].toFixed(2)}, so divide.`),
               W(`${N(clean(rm - cur[1]))} ${cur[0]}`, 'Divide by the rate, do not subtract it.')],
      steps: [`${N(rm)} ÷ ${cur[1].toFixed(2)} = ${k}`],
      d: { k, cur }
    };
  };

  // Day 3: linear equations
  G.eq_substitute = () => {
    const a = rnd(2, 9), b = rnd(1, 12), x = rnd(2, 9), minus = Math.random() < 0.5;
    const ans = minus ? a * x - b : a * x + b;
    return {
      q: `Find the value of ${a}x ${minus ? MINUS : '+'} ${b} when x = ${x}.`,
      ans: N(ans),
      wrongs: [W(N(minus ? Number(String(a) + String(x)) - b : Number(String(a) + String(x)) + b), `${a}x means ${a} × x, not the digits ${a} and ${x} side by side.`),
               W(N(minus ? a * (x - b) : a * (x + b)), `Multiply first: ${a} × ${x}, then ${minus ? 'subtract' : 'add'} ${b}.`)],
      steps: [`${a}x = ${a} × ${x} = ${a * x}`, `${a * x} ${minus ? MINUS : '+'} ${b} = ${ans}`],
      d: { a, b, x }
    };
  };
  G.eq_neg_x = () => {
    const x = rnd(1, 15), a = x + rnd(2, 15), b = a - x;
    return {
      q: `Solve ${a} ${MINUS} x = ${b}`,
      ans: `x = ${x}`,
      wrongs: [W(`x = ${a + b}`, `Take ${b} away from ${a}: x = ${a} ${MINUS} ${b}.`),
               W(`x = ${MINUS}${x}`, `Add x to both sides first so x is positive: ${a} = ${b} + x.`)],
      steps: [`Add x to both sides: ${a} = ${b} + x`, `Take ${b} from both sides: x = ${a} ${MINUS} ${b} = ${x}`],
      d: { a, b }
    };
  };
  G.eq_frac = () => {
    const d = rnd(2, 6), x = d * rnd(1, 9), b = rnd(1, 12), c = x / d + b;
    return {
      q: `Solve x/${d} + ${b} = ${c}`,
      ans: `x = ${x}`,
      wrongs: [W(`x = ${F(c - b, d)}`, `x is DIVIDED by ${d}, so multiply by ${d} to undo it.`),
               W(`x = ${c * d - b}`, `Take away ${b} BEFORE you multiply by ${d}.`)],
      steps: [`Take ${b} from both sides: x/${d} = ${c - b}`, `Multiply both sides by ${d}: x = ${c - b} × ${d} = ${x}`],
      d: { d, b, c }
    };
  };
  G.eq_frac_whole = () => {
    const d = rnd(2, 6), r = rnd(2, 9), b = rnd(1, 9), x = r * d - b;
    if (x === r * d || x <= 0) return G.eq_frac_whole();
    return {
      q: `Solve (x + ${b}) / ${d} = ${r}`,
      ans: `x = ${x}`,
      wrongs: [W(`x = ${r * d}`, `That is x + ${b}. Take away the ${b} too.`),
               W(`x = ${(r - b) * d}`, `Multiply by ${d} FIRST, because the whole of (x + ${b}) is divided by ${d}.`)],
      steps: [`Multiply both sides by ${d}: x + ${b} = ${r * d}`, `Take ${b} from both sides: x = ${x}`],
      d: { d, r, b }
    };
  };
  G.eq_think = () => {
    const a = rnd(2, 9), b = rnd(1, 20), x = rnd(2, 15), sub = Math.random() < 0.4;
    const T = sub ? a * x - b : a * x + b;
    if (T <= 0) return G.eq_think();
    const who = pick(NAMES);
    return {
      q: `${who} thinks of a number, multiplies it by ${a} and then ${sub ? `takes away ${b}` : `adds ${b}`}. The answer is ${T}. What was the number?`,
      ans: N(x),
      wrongs: [W(N(clean(T / a)) === N(x) ? N(T) : N(clean(T / a)), `Undo the ${sub ? 'take away' : 'add'} ${b} first, then divide by ${a}.`),
               W(N(clean((sub ? T - b : T + b) / a)), `To undo ${sub ? 'taking away' : 'adding'} ${b}, you ${sub ? 'ADD' : 'TAKE AWAY'} ${b}.`)],
      steps: [`Let the number be x: ${a}x ${sub ? MINUS : '+'} ${b} = ${T}`, `${a}x = ${sub ? T + b : T - b}`, `x = ${x}`],
      d: { a, b, T }
    };
  };
  G.eq_two_brackets = () => {
    let a, b, c, d, x; do { a = rnd(2, 6); c = rnd(2, 6); b = rnd(1, 8); d = rnd(1, 8); x = (c * d - a * b) / (a - c); } while (a === c || !Number.isInteger(x) || x < 1 || x > 15);
    return {
      q: `Solve ${a}(x + ${b}) = ${c}(x + ${d})`,
      ans: `x = ${x}`,
      wrongs: [W(`x = ${N(clean((d - b) / (a - c))) === N(x) ? x + 1 : N(clean((d - b) / (a - c)))}`, `Multiply EVERY term in the bracket: ${a}(x + ${b}) = ${a}x + ${a * b}.`),
               W(`x = ${N(clean((c * d + a * b) / (a - c))) === N(x) ? x + 2 : N(clean((c * d + a * b) / (a - c)))}`, `When ${a * b} moves to the other side it becomes ${MINUS}${a * b}.`)],
      steps: [`Expand: ${a}x + ${a * b} = ${c}x + ${c * d}`, `${a}x ${MINUS} ${c}x = ${c * d} ${MINUS} ${a * b}`, `${a - c}x = ${c * d - a * b}, so x = ${x}`],
      d: { a, b, c, d }
    };
  };
  G.eq_perimeter = () => {
    const x = rnd(3, 15), k = rnd(1, 9), P = 2 * (x + x + k);
    return {
      q: `A rectangle is x cm wide and (x + ${k}) cm long. Its perimeter is ${P} cm. Find x.`,
      ans: `x = ${x}`,
      wrongs: [W(`x = ${N(clean((P - k) / 2))}`, `The perimeter goes all the way round: 2 lengths and 2 widths, so 4x + ${2 * k}.`),
               W(`x = ${x + k}`, `That is the length. The question asks for x, the width.`)],
      steps: [`Perimeter = x + (x + ${k}) + x + (x + ${k}) = 4x + ${2 * k}`, `4x + ${2 * k} = ${P}`, `4x = ${P - 2 * k}, so x = ${x}`],
      d: { k, P }
    };
  };
  G.eq_consecutive = () => {
    const n = rnd(5, 40), S = 3 * n + 3, ask = pick(['smallest', 'largest']);
    return {
      q: `Three numbers in a row (like 7, 8, 9) add up to ${S}. What is the ${ask} number?`,
      ans: N(ask === 'smallest' ? n : n + 2),
      wrongs: [W(N(n + 1), 'That is the middle number.'),
               W(N(ask === 'smallest' ? n + 2 : n), `That is the ${ask === 'smallest' ? 'largest' : 'smallest'} number.`)],
      steps: [`Let them be n, n + 1, n + 2. Their sum is 3n + 3.`, `3n + 3 = ${S}, so 3n = ${S - 3} and n = ${n}`, `The numbers are ${n}, ${n + 1}, ${n + 2}`],
      d: { S, ask }
    };
  };
  G.eq_ages = () => {
    const [p1, p2] = (() => { const a = pick(NAMES); let b; do { b = pick(NAMES); } while (b === a); return [a, b]; })();
    const y = rnd(5, 20), k = rnd(2, 12), T = 2 * y + k;
    return {
      q: `${p1} is ${k} years older than ${p2}. Their ages add up to ${T}. How old is ${p2}?`,
      ans: `${y} years old`,
      wrongs: [W(`${y + k} years old`, `That is ${p1}'s age. ${p2} is the younger one.`),
               W(`${N(clean(T / 2))} years old`, `They are not the same age. Use x and x + ${k}.`)],
      steps: [`Let ${p2} be x. Then ${p1} is x + ${k}.`, `x + x + ${k} = ${T}`, `2x = ${T - k}, so x = ${y}`],
      d: { k, T }
    };
  };
  G.eq_rearrange = () => {
    const a = rnd(2, 9), b = rnd(1, 12), minus = Math.random() < 0.5;
    return {
      q: `Make x the subject of y = ${a}x ${minus ? MINUS : '+'} ${b}.`,
      ans: `x = (y ${minus ? '+' : MINUS} ${b}) / ${a}`,
      wrongs: [W(`x = y / ${a} ${minus ? '+' : MINUS} ${b}`, `Undo the ${minus ? MINUS : '+'} ${b} FIRST, then divide everything by ${a}.`),
               W(`x = (y ${minus ? MINUS : '+'} ${b}) / ${a}`, `To undo ${minus ? MINUS : '+'} ${b}, do the opposite: ${minus ? '+' : MINUS} ${b}.`)],
      steps: [`${minus ? 'Add' : 'Take'} ${b} ${minus ? 'to' : 'from'} both sides: y ${minus ? '+' : MINUS} ${b} = ${a}x`, `Divide both sides by ${a}: x = (y ${minus ? '+' : MINUS} ${b}) / ${a}`],
      d: { a, b, minus }
    };
  };

  // Day 4: straight-line graphs and inequalities
  G.line_point_on = () => {
    const m = pick([1, 2, 3, 4, -1, -2, -3]), c = rnd(-6, 9), x = rnd(-3, 6), on = Math.random() < 0.5;
    const y = m * x + c + (on ? 0 : pick([-2, -1, 1, 2]));
    return {
      q: `Does the point (${N(x)}, ${N(y)}) lie on the line ${lineEq(m, c)}?`,
      ans: on ? 'Yes' : 'No',
      wrongs: [W(on ? 'No' : 'Yes', `Put x = ${N(x)} into the rule and compare y.`)],
      steps: [`Put x = ${N(x)}: y = ${N(m)} × ${x < 0 ? '(' + N(x) + ')' : N(x)}${c === 0 ? '' : sgn(c)} = ${N(m * x + c)}`, on ? `That matches ${N(y)}, so yes.` : `The point has y = ${N(y)}, not ${N(m * x + c)}, so no.`],
      d: { m, c, x, y }
    };
  };
  G.line_slope_dir = () => {
    const m = pick([-4, -3, -2, -1, 0, 1, 2, 3, 4]), c = rnd(-5, 8);
    const eq = m === 0 ? `y = ${N(c)}` : lineEq(m, c);
    const ans = m > 0 ? 'It goes up from left to right' : m < 0 ? 'It goes down from left to right' : 'It is flat (horizontal)';
    const all = ['It goes up from left to right', 'It goes down from left to right', 'It is flat (horizontal)'];
    const why = `The gradient is ${N(m)}. ${m > 0 ? 'A positive gradient goes up.' : m < 0 ? 'A negative gradient goes down.' : 'A gradient of 0 is flat.'}`;
    return {
      q: `How does the line ${eq} slope?`,
      ans,
      wrongs: all.filter(t => t !== ans).map(t => W(t, why)),
      steps: [m === 0 ? `y = ${N(c)} has no x term, so m = 0.` : `In y = mx + c, m = ${N(m)}.`, why],
      d: { m, c }
    };
  };
  G.ineq_number_line = () => {
    const k = rnd(-5, 9), s = pick(['<', '≤', '>', '≥']);
    const dot = s === '<' || s === '>' ? 'Open circle' : 'Filled circle', dir = s === '>' || s === '≥' ? 'right' : 'left';
    const odot = dot === 'Open circle' ? 'Filled circle' : 'Open circle', odir = dir === 'right' ? 'left' : 'right';
    return {
      q: `How do you show x ${s} ${N(k)} on a number line?`,
      ans: `${dot} at ${N(k)}, arrow to the ${dir}`,
      wrongs: [W(`${odot} at ${N(k)}, arrow to the ${dir}`, s === '<' || s === '>' ? `${s} does not include ${N(k)}, so the circle is open.` : `${s} includes ${N(k)}, so the circle is filled in.`),
               W(`${dot} at ${N(k)}, arrow to the ${odir}`, `x ${s} ${N(k)} means numbers ${dir === 'right' ? 'bigger' : 'smaller'} than ${N(k)}: they are to the ${dir}.`)],
      steps: [`${s === '<' || s === '>' ? 'Strict sign: open circle (not included).' : 'Or-equal sign: filled circle (included).'}`, `${dir === 'right' ? 'Bigger numbers are to the right.' : 'Smaller numbers are to the left.'}`],
      d: { k, s }
    };
  };
  G.line_parallel = () => {
    const m = pick([2, 3, 4, 5, -2, -3, 1]), c = rnd(-6, 8);
    let c2; do { c2 = rnd(-8, 9); } while (c2 === c);
    const ans = lineEq(m, c2);
    return {
      q: `Which line is parallel to ${lineEq(m, c)}?`,
      ans,
      wrongs: [W(lineEq(-m, c), 'Parallel lines have the SAME gradient, not the opposite one.'),
               W(c === 0 || c === m ? lineEq(m + 1, c) : lineEq(c, m), `Parallel lines have the same gradient m = ${N(m)}. The number in front of x is what matters.`)],
      steps: [`Parallel lines have the same gradient.`, `${lineEq(m, c)} has m = ${N(m)}.`, `${ans} also has m = ${N(m)}.`],
      d: { m, c, c2 }
    };
  };
  G.ineq_double = () => {
    const lo = rnd(-4, 3), hi = lo + rnd(3, 5), ls = pick(['<', '≤']), hs = pick(['<', '≤']);
    const list = []; for (let x = lo; x <= hi; x++) if ((ls === '<' ? x > lo : x >= lo) && (hs === '<' ? x < hi : x <= hi)) list.push(x);
    const all = []; for (let x = lo; x <= hi; x++) all.push(x);
    const inner = all.slice(1, -1);
    const txt = a => a.map(N).join(', ');
    let w1 = all, w2 = inner;
    if (txt(w1) === txt(list)) w1 = all.concat(hi + 1);
    if (txt(w2) === txt(list)) w2 = list.slice(0, -1).length ? list.slice(1) : inner.concat(hi);
    if (txt(w2) === txt(w1)) w2 = [lo - 1].concat(list);
    return {
      q: `List the whole numbers x where ${N(lo)} ${ls} x ${hs} ${N(hi)}.`,
      ans: txt(list),
      wrongs: [W(txt(w1), `Check the ends. ${ls === '<' ? `${N(lo)} is not included (<).` : `${N(lo)} is included (≤).`} ${hs === '<' ? `${N(hi)} is not included (<).` : `${N(hi)} is included (≤).`}`),
               W(txt(w2), `Check the ends. ${ls === '<' ? `${N(lo)} is not included (<).` : `${N(lo)} is included (≤).`} ${hs === '<' ? `${N(hi)} is not included (<).` : `${N(hi)} is included (≤).`}`)],
      steps: [`${ls === '<' ? `Start after ${N(lo)}` : `Start at ${N(lo)}`}, ${hs === '<' ? `stop before ${N(hi)}` : `stop at ${N(hi)}`}.`, `x = ${txt(list)}`],
      d: { lo, hi, ls, hs }
    };
  };
  G.line_x_intercept = () => {
    const m = pick([1, 2, 3, 4, 5, -2, -3]), x0 = rnd(-5, 6) || 2, c = -m * x0;
    return {
      q: `Where does the line ${lineEq(m, c)} cross the x-axis?`,
      ans: `(${N(x0)}, 0)`,
      wrongs: [W(`(0, ${N(c)})`, 'That is where it crosses the y-axis. On the x-axis, y = 0.'),
               W(`(${N(-x0)}, 0)`, `Careful with the sign: ${N(m)}x = ${N(-c)}.`)],
      steps: ['On the x-axis, y = 0.', `0 = ${lineEq(m, c).slice(4)}`, `${N(m)}x = ${N(-c)}, so x = ${N(x0)}`],
      d: { m, c }
    };
  };
  G.line_gradient_rearrange = () => {
    const k = pick([2, 3, 4, 5]), m = rnd(1, 6) * pick([1, -1]), c = rnd(-5, 6);
    const A = k * m, B = k * c;
    return {
      q: `Find the gradient of the line ${k}y = ${N(A)}x${B === 0 ? '' : sgn(B)}.`,
      ans: N(m),
      wrongs: [W(N(A), `Get y on its own first: divide everything by ${k}.`),
               W(N(c) === N(m) ? N(B) : N(c), `${N(c)} is the y-intercept c, not the gradient.`)],
      steps: [`Divide everything by ${k}: ${lineEq(m, c)}`, `The gradient is the number in front of x: m = ${N(m)}`],
      d: { k, A, B }
    };
  };
  G.ineq_word_max = () => {
    const each = pick([12, 15, 18, 25, 35, 45]), limit = each * rnd(5, 20) + rnd(1, each - 1);
    const ctx = pick([['A lift can carry at most', 'kg', 'Each box weighs', 'boxes'], ['A bus trip budget is at most RM', '', 'Each ticket costs RM', 'tickets'], ['A shelf can hold at most', 'kg', 'Each book pile weighs', 'piles']]);
    const ans = Math.floor(limit / each);
    const money = ctx[1] === '';
    return {
      q: `${ctx[0]}${money ? '' : ' '}${limit}${money ? '' : ' ' + ctx[1]}. ${ctx[2]}${money ? '' : ' '}${each}${money ? '' : ' ' + ctx[1]}. What is the greatest number of ${ctx[3]}?`,
      ans: N(ans),
      wrongs: [W(N(ans + 1), `${ans + 1} × ${each} = ${(ans + 1) * each}, which is more than ${limit}. Round DOWN.`),
               W(N(clean(limit / each)) === N(ans) ? N(ans - 1) : N(clean(limit / each)), `You need a whole number of ${ctx[3]}, and it must not go over ${limit}.`)],
      steps: [`${each}n ≤ ${limit}`, `n ≤ ${N(clean(limit / each))}`, `The greatest whole number is ${ans}.`],
      d: { each, limit }
    };
  };

  // Day 5: arithmetic progressions
  G.ap_term_formula = () => {
    const d = pick([2, 3, 4, 5, 6, 7, -2, -3]), c = rnd(-5, 10), n = rnd(5, 20);
    const ans = d * n + c, f = `${N(d)}n${c === 0 ? '' : sgn(c)}`;
    return {
      q: `The nth term of a sequence is ${f}. Find the ${n}th term.`,
      ans: N(ans),
      wrongs: [W(N(Number(String(Math.abs(d)) + String(n)) * Math.sign(d) + c), `${N(d)}n means ${N(d)} × n, not the digits side by side.`),
               W(N(d * (n + c)), `Multiply first: ${N(d)} × ${n}, then ${c < 0 ? 'take away ' + Math.abs(c) : 'add ' + c}.`)],
      steps: [`Put n = ${n}: ${N(d)} × ${n}${sgn(c)}`, `= ${N(d * n)}${sgn(c)} = ${N(ans)}`],
      d: { d, c, n }
    };
  };
  G.ap_decreasing = () => {
    const a = rnd(30, 90), d = -pick([2, 3, 4, 5, 6, 7, 8, 9]);
    const t = [a, a + d, a + 2 * d, a + 3 * d];
    return {
      q: `Find the common difference d for ${t.map(N).join(', ')}, …`,
      ans: `d = ${N(d)}`,
      wrongs: [W(`d = ${N(-d)}`, 'The numbers go DOWN, so d is negative.'),
               W(`d = ${N(a + 3 * d - a)}`, 'd is the jump between NEXT-DOOR terms, not first to last.')],
      steps: [`d = ${N(t[1])} ${MINUS} ${N(t[0])} = ${N(d)}`, `Check: ${N(t[2])} ${MINUS} ${N(t[1])} = ${N(d)} ✓`],
      d: { a, d }
    };
  };
  G.ap_missing_middle = () => {
    const a = rnd(1, 40), d = rnd(2, 12) * pick([1, 1, -1]);
    return {
      q: `${N(a)}, __, ${N(a + 2 * d)} is an arithmetic progression. Find the missing term.`,
      ans: N(a + d),
      wrongs: [W(N(a + 2 * d - a), `That is the jump over TWO steps. The missing term is halfway between.`),
               W(N(clean((a + 2 * d) / 2)) === N(a + d) ? N(a + d + 1) : N(clean((a + 2 * d) / 2)), 'Halfway between the two terms: add them and divide by 2.')],
      steps: [`The middle term is halfway: (${N(a)} + ${N(a + 2 * d)}) ÷ 2`, `= ${N(2 * a + 2 * d)} ÷ 2 = ${N(a + d)}`],
      d: { a, d }
    };
  };
  G.ap_nth_formula = () => {
    const d = rnd(2, 8), a = rnd(-3, 12), c = a - d;
    const t = [a, a + d, a + 2 * d, a + 3 * d];
    const f = (dd, cc) => `${dd === 1 ? '' : dd === -1 ? MINUS : N(dd)}n${cc === 0 ? '' : sgn(cc)}`;
    return {
      q: `Find the nth term of ${t.map(N).join(', ')}, …`,
      ans: f(d, c),
      wrongs: [W(f(d, a), `Check with n = 1: ${d} × 1 + ${N(a)} = ${N(d + a)}, not ${N(a)}. Use c = a ${MINUS} d.`),
               c === 0 ? W(f(d, -d), `Check with n = 1: ${d} ${MINUS} ${d} = 0, not ${N(a)}.`) : W(c === d ? f(a === 0 ? 1 : Math.abs(a), d) : f(c, d), 'The number in front of n is the common difference d.')],
      steps: [`d = ${N(a + d)} ${MINUS} ${N(a)} = ${d}, so it starts ${d}n`, `n = 1 must give ${N(a)}: ${d} + c = ${N(a)}, so c = ${N(c)}`, `nth term = ${f(d, c)}`],
      d: { a, d }
    };
  };
  G.ap_first_term = () => {
    const a = rnd(-5, 20), d = rnd(2, 7), n = rnd(4, 12), T = a + (n - 1) * d;
    return {
      q: `In an arithmetic progression, d = ${d} and term ${n} is ${N(T)}. Find the first term a.`,
      ans: `a = ${N(a)}`,
      wrongs: [W(`a = ${N(T - n * d)}`, `From term 1 to term ${n} there are only ${n - 1} jumps.`),
               W(`a = ${N(T + (n - 1) * d)}`, `Go BACK down the sequence: take away the jumps.`)],
      steps: [`T${sub(n)} = a + (${n} ${MINUS} 1) × ${d}`, `${N(T)} = a + ${(n - 1) * d}`, `a = ${N(T)} ${MINUS} ${(n - 1) * d} = ${N(a)}`],
      d: { a, d, n }
    };
  };
  G.ap_sum_natural = () => {
    const n = pick([10, 20, 30, 40, 50, 60, 80, 100]), S = n * (n + 1) / 2;
    return {
      q: `Find the sum 1 + 2 + 3 + … + ${n}.`,
      ans: N(S),
      wrongs: [W(N(n * n / 2), `There are ${n} terms. Pair them: each pair (1 + ${n}) makes ${n + 1}.`),
               W(N(n * (n + 1)), 'You forgot to halve. Sₙ = n(a + l) ÷ 2.')],
      steps: [`Sₙ = n(first + last) ÷ 2`, `= ${n} × (1 + ${n}) ÷ 2`, `= ${n} × ${n + 1} ÷ 2 = ${N(S)}`],
      d: { n }
    };
  };
  G.ap_d_two_terms = () => {
    const p = rnd(2, 5), q2 = rnd(p + 2, 10);
    const a = rnd(-5, 15), d = rnd(2, 8) * pick([1, 1, -1]);
    const Tp = a + (p - 1) * d, Tq = a + (q2 - 1) * d;
    return {
      q: `In an arithmetic progression, term ${p} is ${N(Tp)} and term ${q2} is ${N(Tq)}. Find d.`,
      ans: `d = ${N(d)}`,
      wrongs: [W(`d = ${N(Tq - Tp)}`, `From term ${p} to term ${q2} there are ${q2 - p} jumps. Divide by ${q2 - p}.`),
               W(`d = ${N(-d)}`, `The terms go ${d > 0 ? 'UP' : 'DOWN'} from term ${p} to term ${q2}, so d is ${d > 0 ? 'positive' : 'negative'}.`)],
      steps: [`Jumps from term ${p} to term ${q2}: ${q2} ${MINUS} ${p} = ${q2 - p}`, `Change in value: ${N(Tq)} ${MINUS} ${N(Tp)} = ${N(Tq - Tp)}`, `d = ${N(Tq - Tp)} ÷ ${q2 - p} = ${N(d)}`],
      d: { p, q2, Tp, Tq }
    };
  };
  G.ap_sum_word = () => {
    const a = rnd(10, 30), d = rnd(1, 4), n = rnd(6, 15), S = n * (2 * a + (n - 1) * d) / 2;
    const last = a + (n - 1) * d;
    return {
      q: `A hall has ${a} seats in row 1, and each row has ${d} more seat${d > 1 ? 's' : ''} than the row in front. There are ${n} rows. How many seats are there altogether?`,
      ans: N(S),
      wrongs: [W(N(last), `${last} is the number of seats in the last row only. Add up all ${n} rows.`),
               W(N(n * a), 'Each row has more seats than the one before, so not every row has ' + a + '.')],
      steps: [`a = ${a}, d = ${d}, n = ${n}`, `Last row: ${a} + ${n - 1} × ${d} = ${last}`, `Sₙ = ${n} × (${a} + ${last}) ÷ 2 = ${N(S)}`],
      d: { a, d, n }
    };
  };

  // Day 6: mean, median, mode and range
  G.range = () => {
    const v = Array.from({ length: rnd(5, 7) }, () => rnd(2, 60));
    const mx = Math.max(...v), mn = Math.min(...v);
    if (mx === mn) return G.range();
    return {
      q: `Find the range of ${v.join(', ')}.`,
      ans: N(mx - mn),
      wrongs: [W(N(mx), `${mx} is the largest value. Range = largest ${MINUS} smallest.`),
               Math.abs(v[v.length - 1] - v[0]) === mx - mn ? W(N(mx + mn), `That adds them. Range = largest ${MINUS} smallest.`) : W(N(Math.abs(v[v.length - 1] - v[0])), 'Use the LARGEST and SMALLEST values, not the last and first.')],
      steps: [`Largest = ${mx}, smallest = ${mn}`, `Range = ${mx} ${MINUS} ${mn} = ${mx - mn}`],
      d: { v }
    };
  };
  G.mode_table = () => {
    const vals = sortNum(Array.from(new Set(Array.from({ length: 6 }, () => rnd(0, 6))))).slice(0, 5);
    if (vals.length < 4) return G.mode_table();
    const f = vals.map(() => rnd(1, 9)); const top = Math.max(...f);
    if (f.filter(x => x === top).length > 1 || vals.includes(top)) return G.mode_table();
    const m = vals[f.indexOf(top)];
    const thing = pick(['goals scored', 'siblings', 'pets', 'books read']);
    return {
      q: `Number of ${thing}: ${vals.map((x, i) => `${x} (frequency ${f[i]})`).join(', ')}. What is the mode?`,
      ans: N(m),
      wrongs: [W(N(top), `${top} is how OFTEN it happens. The mode is the value: ${m}.`),
               W(N(vals[f.indexOf(Math.min(...f))]) === N(m) ? N(vals[vals.length - 1]) : N(vals[f.indexOf(Math.min(...f))]), 'The mode has the HIGHEST frequency.')],
      steps: [`The highest frequency is ${top}.`, `It belongs to ${m}, so the mode is ${m}.`],
      d: { vals, f }
    };
  };
  G.range_missing = () => {
    const lo = rnd(2, 30), r = rnd(5, 40), hi = lo + r;
    const given = Array.from({ length: 3 }, () => rnd(lo + 1, hi - 1));
    const known = Math.random() < 0.5;
    if (known) {
      return {
        q: `The smallest value in a list is ${lo} and the range is ${r}. What is the largest value?`,
        ans: N(hi),
        wrongs: [W(N(r - lo === hi ? hi + 1 : Math.abs(r - lo)), `Range = largest ${MINUS} smallest, so largest = smallest + range.`),
                 W(N(r), `${r} is the range. Add the smallest value to it.`)],
        steps: [`Largest ${MINUS} ${lo} = ${r}`, `Largest = ${lo} + ${r} = ${hi}`],
        d: { lo, r, given }
      };
    }
    return {
      q: `The largest value in a list is ${hi} and the range is ${r}. What is the smallest value?`,
      ans: N(lo),
      wrongs: [W(N(hi + r), `Range = largest ${MINUS} smallest, so smallest = largest ${MINUS} range.`),
               W(N(r), `${r} is the range. Take it away from the largest value.`)],
      steps: [`${hi} ${MINUS} smallest = ${r}`, `Smallest = ${hi} ${MINUS} ${r} = ${lo}`],
      d: { hi, r }
    };
  };
  G.mean_decimal = () => {
    let v, s; do { v = Array.from({ length: pick([4, 5]) }, () => rnd(3, 20)); s = v.reduce((a, b) => a + b, 0); } while (Number.isInteger(s / v.length) || !Number.isInteger(s / v.length * 100));
    const who = pick(NAMES);
    return {
      q: `${who} scored ${v.join(', ')} in ${v.length} quizzes. Find the mean score.`,
      ans: DN(s / v.length),
      wrongs: [Number.isInteger(clean(s / (v.length - 1) * 100)) ? W(DN(s / (v.length - 1)), `Divide by how many scores there are: ${v.length}.`) : W(N(s), `${s} is the total. Divide it by how many scores there are: ${v.length}.`),
               Math.abs(median(v) - s / v.length) < 1e-9 ? W(N(Math.max(...v)), 'That is the highest score. The mean is total ÷ how many.') : W(N(median(v)), 'That is the median. The mean is total ÷ how many.')],
      steps: [`Total = ${v.join(' + ')} = ${s}`, `Mean = ${s} ÷ ${v.length} = ${DN(s / v.length)}`],
      d: { v }
    };
  };
  G.outlier_effect = () => {
    const base = Array.from({ length: 5 }, () => rnd(10, 20)), big = rnd(80, 150);
    const v = sortNum(base.concat(big));
    return {
      q: `The data ${v.join(', ')} has one very large value, ${big}. If ${big} is removed, which average changes the most?`,
      ans: 'The mean',
      wrongs: [W('The median', `The median is the middle value. It hardly moves when one extreme value is removed.`),
               W('The mode', 'The mode is the most common value. One extreme value does not change it much.')],
      steps: [`The mean uses EVERY value, so one very large value pulls it a long way.`, `Mean with ${big}: ${N(v.reduce((a, b) => a + b, 0) / 6)}; without: ${N(base.reduce((a, b) => a + b, 0) / 5)}.`],
      d: { v }
    };
  };
  G.mean_freq_table = () => {
    const vals = [0, 1, 2, 3, 4].slice(0, pick([4, 5]));
    let f, n, tot; do { f = vals.map(() => rnd(1, 8)); n = f.reduce((a, b) => a + b, 0); tot = vals.reduce((s, x, i) => s + x * f[i], 0); } while (!Number.isInteger(clean(tot / n * 10)));
    const thing = pick(['children per family', 'goals per match', 'pets per student']);
    return {
      q: `Number of ${thing}: ${vals.map((x, i) => `${x} (frequency ${f[i]})`).join(', ')}. Find the mean.`,
      ans: DN(tot / n),
      wrongs: [W(DN(vals.reduce((a, b) => a + b, 0) / vals.length) === DN(tot / n) ? DN(tot / n + 0.5) : DN(vals.reduce((a, b) => a + b, 0) / vals.length), 'Each value counts as many times as its frequency. Use Σfx ÷ Σf.'),
               W(DN(tot / vals.length) === DN(tot / n) ? DN(tot / n + 1) : DN(tot / vals.length), `Divide by the total frequency (${n}), not by how many rows.`)],
      steps: [`Σfx = ${vals.map((x, i) => `${x}×${f[i]}`).join(' + ')} = ${tot}`, `Σf = ${f.join(' + ')} = ${n}`, `Mean = ${tot} ÷ ${n} = ${DN(tot / n)}`],
      d: { vals, f }
    };
  };
  G.mean_add_value = () => {
    let n, M, x, M2; do { n = rnd(3, 8); M = rnd(5, 20); x = rnd(1, 40); M2 = (n * M + x) / (n + 1); } while (!Number.isInteger(M2) || M2 === M || x === M2);
    return {
      q: `The mean of ${n} numbers is ${M}. A new number, ${x}, is added. What is the new mean?`,
      ans: N(M2),
      wrongs: [W(N(clean((M + x) / 2)) === N(M2) ? N(M2 + 1) : N(clean((M + x) / 2)), `You cannot just average ${M} and ${x}. Find the total of all ${n} numbers first.`),
               W(N(clean((n * M + x) / n)), `There are now ${n + 1} numbers, so divide by ${n + 1}.`)],
      steps: [`Old total = ${n} × ${M} = ${n * M}`, `New total = ${n * M} + ${x} = ${n * M + x}`, `New mean = ${n * M + x} ÷ ${n + 1} = ${M2}`],
      d: { n, M, x }
    };
  };
  G.median_table = () => {
    const vals = [1, 2, 3, 4, 5];
    let f, n; do { f = vals.map(() => rnd(1, 6)); n = f.reduce((a, b) => a + b, 0); } while (n % 2 === 0);
    const pos = (n + 1) / 2; let c = 0, med = null;
    for (let i = 0; i < vals.length; i++) { c += f[i]; if (c >= pos) { med = vals[i]; break; } }
    const top = Math.max(...f), modeV = f.filter(x => x === top).length === 1 ? vals[f.indexOf(top)] : 0;   // 0: no single mode, so the option is left out
    return {
      q: `Shoe-shop sizes sold: ${vals.map((x, i) => `size ${x} (frequency ${f[i]})`).join(', ')}. Find the median size.`,
      ans: `Size ${med}`,
      wrongs: [[3, 'Size 3 is the middle of the LIST of sizes. The median is the middle of all ' + n + ' values.'], [modeV, 'That size sold the most (the mode). The median is the middle value.'],
               [pos, `${pos} is the POSITION of the median, not the size. Count ${pos} values along.`], [med === 1 ? 2 : med - 1, `Count along the running totals until you reach value number ${pos}.`],
               [med === 5 ? 4 : med + 1, `Count along the running totals until you reach value number ${pos}.`]]
        .filter(([v], i, all) => v !== med && v >= 1 && v <= 5 && all.findIndex(x => x[0] === v) === i).slice(0, 2).map(([v, why]) => W(`Size ${v}`, why)),
      steps: [`Total frequency = ${n}, so the median is value number (${n} + 1) ÷ 2 = ${pos}`, `Running totals: ${f.map((_, i) => f.slice(0, i + 1).reduce((a, b) => a + b, 0)).join(', ')}`, `Value ${pos} is size ${med}`],
      d: { f }
    };
  };

  // Day 7: sets, logic and probability
  G.truth_rows = () => {
    const k = pick([1, 2, 3, 4]);
    const names = ['p', 'q', 'r', 's'].slice(0, k).join(', ');
    return {
      q: `How many rows does a truth table need for ${k} statement${k > 1 ? 's' : ''} (${names})?`,
      ans: N(Math.pow(2, k)),
      wrongs: [W(N(2 * k) === N(Math.pow(2, k)) ? N(Math.pow(2, k) + 2) : N(2 * k), `Each statement doubles the rows: 2 × 2 × … (${k} times).`),
               W(N(k * k) === N(Math.pow(2, k)) ? N(k + 1) : N(k * k), `Rows = 2ⁿ, where n = ${k}.`)],
      steps: ['Each statement can be T or F, so each one doubles the rows.', `Rows = 2${k === 1 ? '¹' : k === 2 ? '²' : k === 3 ? '³' : '⁴'} = ${Math.pow(2, k)}`],
      d: { k }
    };
  };
  G.set_subset = () => {
    const A = sortNum(Array.from(new Set(Array.from({ length: 6 }, () => rnd(1, 15)))));
    if (A.length < 4) return G.set_subset();
    const yes = Math.random() < 0.5;
    const B = yes ? sortNum(A.slice().sort(() => Math.random() - 0.5).slice(0, rnd(2, 3))) : (() => { let x; do { x = rnd(1, 16); } while (A.includes(x)); return sortNum(A.slice(0, rnd(1, 2)).concat(x)); })();
    const out = B.filter(x => !A.includes(x));
    return {
      q: `A = ${setT(A)}. Is B = ${setT(B)} a subset of A (B ⊆ A)?`,
      ans: yes ? 'Yes' : 'No',
      wrongs: [W(yes ? 'No' : 'Yes', yes ? 'Every member of B is in A, so B ⊆ A.' : `${out.join(', ')} is in B but not in A.`)],
      steps: ['B ⊆ A means every member of B is also in A.', yes ? `${B.join(', ')} are all in A, so yes.` : `${out.join(', ')} is not in A, so no.`],
      d: { A, B }
    };
  };
  G.set_count = () => {
    const A = sortNum(Array.from(new Set(Array.from({ length: 6 }, () => rnd(1, 12)))));
    const B = sortNum(Array.from(new Set(Array.from({ length: 6 }, () => rnd(1, 12)))));
    const both = A.filter(x => B.includes(x));
    if (!both.length || both.length === A.length) return G.set_count();
    const ask = pick(['inter', 'A']);
    if (ask === 'A') return {
      q: `A = ${setT(A)}. Find n(A).`,
      ans: N(A.length),
      wrongs: [W(N(A.reduce((a, b) => a + b, 0)), 'n(A) is how MANY members A has, not their total.'),
               W(N(Math.max(...A)) === N(A.length) ? N(A.length + 1) : N(Math.max(...A)), 'n(A) counts the members. It is not the largest member.')],
      steps: [`Count the members: ${A.join(', ')}`, `n(A) = ${A.length}`],
      d: { A }
    };
    const u = Array.from(new Set(A.concat(B))).length;
    return {
      q: `A = ${setT(A)} and B = ${setT(B)}. Find n(A ∩ B).`,
      ans: N(both.length),
      wrongs: [W(N(u), `That is n(A ∪ B). ∩ means in BOTH sets.`),
               W(N(A.length + B.length) === N(both.length) ? N(both.length + 1) : N(A.length + B.length), 'Count only the members that are in both sets.')],
      steps: [`In both: ${both.join(', ')}`, `n(A ∩ B) = ${both.length}`],
      d: { A, B }
    };
  };
  G.set_diff = () => {
    const U = Array.from({ length: 10 }, (_, i) => i + 1);
    const A = sortNum(Array.from(new Set(Array.from({ length: 5 }, () => rnd(1, 10)))));
    const B = sortNum(Array.from(new Set(Array.from({ length: 5 }, () => rnd(1, 10)))));
    const ans = A.filter(x => !B.includes(x));
    if (!ans.length || ans.length === A.length) return G.set_diff();
    const other = B.filter(x => !A.includes(x));
    return {
      q: `ξ = {1, 2, …, 10}, A = ${setT(A)} and B = ${setT(B)}. Find A ∩ B′ (in A but not in B).`,
      ans: setT(ans),
      wrongs: [W(setT(other.length ? other : U.filter(x => !A.includes(x) && !B.includes(x))), other.length ? 'That is B ∩ A′: in B but not in A.' : 'Check: A ∩ B′ is in A and NOT in B.'),
               W(setT(A.filter(x => B.includes(x))), 'That is A ∩ B. B′ means NOT in B.')],
      steps: [`B′ = everything not in B`, `In A and not in B: ${ans.join(', ')}`],
      d: { A, B }
    };
  };
  G.prob_spinner = () => {
    const n = pick([5, 6, 8, 10, 12]), cols = ['red', 'blue', 'green', 'yellow'];
    const k = rnd(1, n - 2), c = pick(cols);
    return {
      q: `A fair spinner has ${n} equal sections. ${k} of them are ${c}. Find P(${c}).`,
      ans: F(k, n),
      wrongs: [W(F(k, n - k), `Divide by ALL ${n} sections, not just the other ones.`),
               W(F(n - k, n), `That is P(not ${c}).`)],
      steps: [`P = number of ${c} sections ÷ all sections`, `= ${fracWhy(k, n)}`],
      d: { n, k }
    };
  };
  G.prob_or = () => {
    let r, b, g; do { r = rnd(1, 8); b = rnd(1, 8); g = rnd(1, 8); } while (new Set([r, b, g]).size < 3);
    const T = r + b + g;
    return {
      q: `A bag has ${r} red, ${b} blue and ${g} green counters. One is picked at random. Find P(red or blue).`,
      ans: F(r + b, T),
      wrongs: [W(F(r * b, T * T), 'For OR (when both cannot happen together), ADD the probabilities.'),
               W(F(g, T), 'That is P(green), the counters that are neither red nor blue.')],
      steps: [`P(red) = ${FR(r, T)}, P(blue) = ${FR(b, T)}`, `They cannot both happen, so add: ${FR(r + b, T)}${F(r + b, T) !== FR(r + b, T) ? ' = ' + F(r + b, T) : ''}`],
      d: { r, b, g }
    };
  };
  G.prob_sum_one = () => {
    let a, b; do { a = rnd(1, 7) / 10 + pick([0, 0.05]); b = rnd(1, 6) / 10; } while (a + b >= 0.96);
    a = clean(a); b = clean(b);
    const c = clean(1 - a - b);
    const ev = pick([['win', 'draw', 'lose'], ['rain', 'cloud', 'sun'], ['bus', 'walk', 'car']]);
    return {
      q: `P(${ev[0]}) = ${DN(a)} and P(${ev[1]}) = ${DN(b)}. Nothing else can happen except ${ev[2]}. Find P(${ev[2]}).`,
      ans: DN(c),
      wrongs: [W(DN(clean(a + b)), `That is P(${ev[0]} or ${ev[1]}). All the probabilities must add up to 1.`),
               W(DN(clean(1 - a)), `Take away BOTH probabilities from 1.`)],
      steps: ['All the probabilities add up to 1.', `P(${ev[2]}) = 1 ${MINUS} ${DN(a)} ${MINUS} ${DN(b)} = ${DN(c)}`],
      d: { a, b }
    };
  };
  G.prob_and = () => {
    const opt = pick([
      ['a coin shows heads', 1, 2, 'a die shows a 6', 1, 6],
      ['a coin shows tails', 1, 2, 'a die shows an even number', 3, 6],
      ['a die shows a 1', 1, 6, 'another die shows a 1', 1, 6],
      ['a coin shows heads', 1, 2, 'another coin shows heads', 1, 2],
      ['a die shows more than 4', 2, 6, 'a coin shows heads', 1, 2]
    ]);
    const [e1, a, b, e2, c, d] = opt;
    return {
      q: `Find the probability that ${e1} AND ${e2}.`,
      ans: F(a * c, b * d),
      wrongs: [W(F(a * d + c * b, b * d), 'For AND (independent events), MULTIPLY the probabilities. Adding is for OR.'),
               W(F(a + c, b + d), 'Do not add tops and bottoms. Multiply the two probabilities.')],
      steps: [`P(first) = ${fracWhy(a, b)}, P(second) = ${fracWhy(c, d)}`, `Independent, so multiply: ${F(a, b)} × ${F(c, d)} = ${F(a * c, b * d)}`],
      d: { opt }
    };
  };
  G.prob_no_replace = () => {
    let r, b; do { r = rnd(2, 6); b = rnd(2, 6); } while (r === b);
    const T = r + b;
    return {
      q: `A bag has ${r} red and ${b} blue sweets. Two are taken out, one after the other, WITHOUT putting the first back. Find P(both red).`,
      ans: F(r * (r - 1), T * (T - 1)),
      wrongs: [W(F(r * r, T * T), `The first sweet is not put back, so the second pick has ${r - 1} red out of ${T - 1}.`),
               W(F(r * (r - 1), T * T), `After one sweet is taken there are only ${T - 1} sweets left.`)],
      steps: [`First red: ${FR(r, T)}`, `Second red (one red gone): ${FR(r - 1, T - 1)}`, `Both: ${FR(r, T)} × ${FR(r - 1, T - 1)} = ${fracWhy(r * (r - 1), T * (T - 1))}`],
      d: { r, b }
    };
  };
  G.logic_demorgan = () => {
    const forms = [
      ['¬(p ∧ q)', '¬p ∨ ¬q', '¬p ∧ ¬q', 'p ∨ q'],
      ['¬(p ∨ q)', '¬p ∧ ¬q', '¬p ∨ ¬q', 'p ∧ q']
    ];
    const [e, ans, w1, w2] = pick(forms);
    const and = e.includes('∧');
    return {
      q: `Which statement means the same as ${e}?`,
      ans,
      wrongs: [W(w1, `When NOT goes inside the bracket, ${and ? '∧ changes to ∨' : '∨ changes to ∧'} (De Morgan's law).`),
               W(w2, 'NOT applies to both p and q when it goes inside the bracket.')],
      steps: [`De Morgan's law: NOT goes onto each part, and ${and ? 'AND becomes OR' : 'OR becomes AND'}.`, `${e} = ${ans}`],
      d: { e }
    };
  };

  // ---------- islands ----------
  // tier 1 = easy, 2 = medium, 3 = hard. A game goes from tier 1 to tier 3.
  const TIERS = {
    i1: [['bodmas_add_mul', 'frac_to_dec', 'frac_equiv', 'frac_simplify', 'frac_of_amount', 'dec_add', 'mixed_to_improper', 'frac_add_same'], ['bodmas_div_mul', 'dec_to_frac', 'bodmas_word', 'frac_missing', 'frac_mul', 'dec_mul', 'bodmas_frac_bar'], ['bodmas_bracket_power', 'bodmas_sub_power_add', 'bodmas_brackets_where', 'frac_add_diff', 'frac_div', 'bodmas_neg']],
    i2: [['pct_of', 'round_dp', 'pct_to_frac', 'pct_to_dec', 'dec_to_pct', 'round_nearest', 'ratio_missing'], ['pct_part', 'estimate', 'ratio_simplify', 'unitary', 'pct_discount', 'pct_increase_amount', 'simple_interest', 'currency', 'round_sf'], ['pct_change', 'ratio_share', 'split_ratio', 'discount_tax', 'reverse_pct', 'best_buy', 'inverse_prop']],
    i3: [['eq_add', 'eq_mul', 'eq_check', 'eq_div', 'eq_substitute', 'eq_neg_x'], ['eq_two_step', 'eq_sub_two', 'eq_bracket', 'eq_frac', 'eq_frac_whole', 'eq_think'], ['eq_both_sides', 'eq_word', 'eq_two_brackets', 'eq_perimeter', 'eq_consecutive', 'eq_ages', 'eq_rearrange']],
    i4: [['line_value', 'line_mc', 'ineq_one_step', 'ineq_words', 'ineq_boundary', 'line_point_on', 'line_slope_dir', 'ineq_number_line'], ['gradient', 'line_table', 'line_cross', 'ineq_two_step', 'ineq_list', 'line_parallel', 'ineq_double', 'line_x_intercept'], ['line_from_points', 'ineq_flip', 'line_gradient_rearrange', 'ineq_word_max']],
    i5: [['ap_d', 'ap_next', 'ap_term_formula', 'ap_decreasing', 'ap_missing_middle'], ['ap_term', 'ap_is', 'ap_word', 'ap_nth_formula', 'ap_first_term', 'ap_sum_natural'], ['ap_sum', 'ap_which_term', 'ap_d_two_terms', 'ap_sum_word']],
    i6: [['mean', 'mode', 'median_odd', 'range', 'mode_table', 'range_missing'], ['median_even', 'mode_two', 'mean_decimal', 'outlier_effect', 'median_table'], ['mean_missing', 'which_average', 'mean_freq_table', 'mean_add_value']],
    i7: [['set_inter', 'set_union', 'logic_eval', 'prob_die', 'truth_rows', 'set_subset', 'set_count', 'prob_spinner'], ['set_comp', 'venn_union_count', 'prob_comp', 'prob_exp', 'prob_coins', 'prob_bag', 'logic_words', 'set_diff', 'prob_or', 'prob_sum_one'], ['venn_region', 'logic_three', 'prob_expected', 'logic_column', 'prob_venn', 'prob_dice_total', 'prob_and', 'prob_no_replace', 'logic_demorgan']]
  };
  const ISLANDS = [
    { id: 'i1', day: 'Day 1', name: 'BODMAS Bay', topic: 'BODMAS and fractions', color: 0xff7a59 },
    { id: 'i2', day: 'Day 2', name: 'Percent Peaks', topic: 'Percentages, rounding, estimation and ratio', color: 0xffc23d },
    { id: 'i3', day: 'Day 3', name: 'Equation Falls', topic: 'Linear equations', color: 0x5ed68a },
    { id: 'i4', day: 'Day 4', name: 'Gradient Ridge', topic: 'Straight-line graphs and inequalities', color: 0x37c3e0 },
    { id: 'i5', day: 'Day 5', name: 'Pattern Pier', topic: 'Arithmetic progressions', color: 0x7b8cff },
    { id: 'i6', day: 'Day 6', name: 'Average Atoll', topic: 'Mean, median and mode', color: 0xc77dff },
    { id: 'i7', day: 'Day 7', name: 'Logic Lighthouse', topic: 'Venn diagrams, truth tables and probability', color: 0xff6fae },
    { id: 'i8', day: 'All days', name: 'Exam Volcano', topic: 'Mixed questions from every day, easy to hard', color: 0xffffff, mixed: true }
  ];
  ISLANDS.slice(0, 7).forEach(i => { i.tiers = TIERS[i.id]; i.gens = i.tiers.flat(); });
  ISLANDS[7].tiers = [0, 1, 2].map(t => ISLANDS.slice(0, 7).flatMap(i => i.tiers[t]));
  ISLANDS[7].gens = ISLANDS[7].tiers.flat();


  // plain names for each kind of question, used on the progress pages
  const KIND_NAMES = {
    bodmas_add_mul: 'BODMAS: × before +', bodmas_div_mul: 'BODMAS: ÷ and × left to right', bodmas_bracket_power: 'BODMAS: brackets and powers', bodmas_sub_power_add: 'BODMAS: powers, then + and −',
    frac_simplify: 'Simplifying fractions', frac_to_dec: 'Fraction to decimal', dec_to_frac: 'Decimal to fraction',
    pct_of: 'Percentage of an amount', pct_part: 'One number as a percentage', pct_change: 'Percentage increase and decrease', pct_discount: 'Discount and sale price',
    round_dp: 'Rounding to decimal places', estimate: 'Estimation', ratio_share: 'Sharing in a ratio', unitary: 'Direct proportion (unitary method)',
    eq_add: 'One-step equations (+ and −)', eq_mul: 'One-step equations (×)', eq_two_step: 'Two-step equations', eq_bracket: 'Equations with brackets', eq_both_sides: 'Unknown on both sides', eq_word: 'Equation word problems',
    line_value: 'Using y = mx + c', line_mc: 'Reading m and c', gradient: 'Gradient from two points', line_from_points: 'Line equation from two points',
    ineq_one_step: 'One-step inequalities', ineq_flip: 'Inequalities: the flip rule', ineq_two_step: 'Two-step inequalities', ineq_list: 'Listing whole-number answers',
    ap_d: 'Common difference', ap_term: 'nth term of an AP', ap_sum: 'Sum of an AP', ap_is: 'Is it an AP?',
    mean: 'Mean', median_odd: 'Median (odd count)', median_even: 'Median (even count)', mode: 'Mode',
    set_inter: 'Intersection ∩', set_union: 'Union ∪', set_comp: 'Complement', venn_union_count: 'Counting n(A ∪ B)', venn_region: 'Venn diagram regions',
    logic_eval: 'NOT, AND, OR, IF…THEN', logic_three: 'Truth values with brackets', logic_words: 'IF…THEN in words',
    prob_die: 'Probability with a die', prob_comp: 'Complement rule', prob_exp: 'Experimental probability', prob_expected: 'Expected number', prob_coins: 'Two coins',
    frac_equiv: 'Equivalent fractions', frac_missing: 'Missing number in equal fractions', bodmas_word: 'BODMAS word problems', bodmas_brackets_where: 'Placing brackets',
    pct_to_frac: 'Percentage to fraction', ratio_simplify: 'Simplifying ratios', split_ratio: 'Training and testing splits', discount_tax: 'Discount then tax',
    eq_check: 'Checking a solution', eq_div: 'One-step equations (÷)', eq_sub_two: 'Two-step equations with −',
    ineq_words: 'Inequalities from words', ineq_boundary: 'Boundary values', line_table: 'Table of values', line_cross: 'Where a line crosses the y-axis',
    ap_next: 'Next term', ap_word: 'AP word problems', ap_which_term: 'Which term is it?',
    mode_two: 'Two modes', mean_missing: 'Missing value from the mean', which_average: 'Choosing the best average',
    prob_bag: 'Picking from a bag', logic_column: 'Truth table columns', prob_venn: 'Probability from a Venn diagram', prob_dice_total: 'Two dice totals',
    frac_add_same: 'Adding fractions (same bottom)', frac_add_diff: 'Adding fractions (different bottoms)', frac_mul: 'Multiplying fractions', frac_div: 'Dividing fractions', frac_of_amount: 'Fraction of an amount', dec_add: 'Adding decimals', dec_mul: 'Multiplying decimals', mixed_to_improper: 'Mixed numbers to improper fractions', bodmas_neg: 'BODMAS with negative numbers', bodmas_frac_bar: 'BODMAS: brackets on top and bottom', pct_to_dec: 'Percentage to decimal', dec_to_pct: 'Decimal to percentage', round_nearest: 'Rounding to the nearest 10, 100 or 1000', round_sf: 'Significant figures', pct_increase_amount: 'Increasing and decreasing by a percentage', reverse_pct: 'Reverse percentages', simple_interest: 'Simple interest', best_buy: 'Best buy (unit price)', ratio_missing: 'Missing number in a ratio', inverse_prop: 'Inverse proportion', currency: 'Currency exchange', eq_substitute: 'Substituting into an expression', eq_neg_x: 'Equations with −x', eq_frac: 'Equations with x/n', eq_frac_whole: 'Equations with a bracket over a number', eq_think: 'Think of a number', eq_two_brackets: 'Brackets on both sides', eq_perimeter: 'Equations from perimeter', eq_consecutive: 'Consecutive numbers', eq_ages: 'Age problems', eq_rearrange: 'Changing the subject', line_point_on: 'Is the point on the line?', line_slope_dir: 'Which way a line slopes', ineq_number_line: 'Inequalities on a number line', line_parallel: 'Parallel lines', ineq_double: 'Double inequalities', line_x_intercept: 'Where a line crosses the x-axis', line_gradient_rearrange: 'Gradient after rearranging', ineq_word_max: 'Greatest whole number that fits', ap_term_formula: 'Using an nth term formula', ap_decreasing: 'Decreasing sequences', ap_missing_middle: 'Missing middle term', ap_nth_formula: 'Finding the nth term formula', ap_first_term: 'Finding the first term', ap_sum_natural: 'Sum of 1 to n', ap_d_two_terms: 'Common difference from two terms', ap_sum_word: 'AP sum word problems', range: 'Range', mode_table: 'Mode from a frequency table', range_missing: 'Missing value from the range', mean_decimal: 'Mean with a decimal answer', outlier_effect: 'Effect of an outlier', mean_freq_table: 'Mean from a frequency table', mean_add_value: 'New mean after adding a value', median_table: 'Median from a frequency table', truth_rows: 'Rows in a truth table', set_subset: 'Subsets', set_count: 'Counting members n(A)', set_diff: 'In A but not in B', prob_spinner: 'Spinner probability', prob_or: 'P(A or B)', prob_sum_one: 'Probabilities add up to 1', prob_and: 'P(A and B), independent events', prob_no_replace: 'Without replacement', logic_demorgan: 'De Morgan’s laws'
  };

  // the hornbill's hints: a nudge towards the method, never the answer
  const HINTS = {
    bodmas_add_mul: 'BODMAS: do the × before the +.',
    bodmas_div_mul: '× and ÷ are equal. Work from left to right.',
    bodmas_bracket_power: 'Brackets first, then the power (² means times itself), then ÷, then −.',
    bodmas_sub_power_add: 'Do the power first. Then + and − from left to right.',
    frac_simplify: 'Find the biggest number that divides the top AND the bottom.',
    frac_to_dec: 'A fraction is a division: top ÷ bottom.',
    dec_to_frac: 'One decimal place means tenths (/10). Two means hundredths (/100). Then simplify.',
    pct_of: 'Change the percent to a decimal (÷ 100), then multiply by the amount.',
    pct_part: 'Percentage = part ÷ whole × 100%.',
    pct_change: 'Find the change first. Then divide by the ORIGINAL amount and × 100%.',
    pct_discount: 'Find the discount in RM, then take it away from the price.',
    round_dp: 'Look at the digit just after the last one you keep. 5 to 9 rounds up.',
    estimate: 'Round each number to the nearest 10 first, then multiply.',
    ratio_share: 'Add the ratio parts. Find one part. Then multiply for each person.',
    unitary: 'Find the cost of ONE first. Then multiply.',
    eq_add: 'Do the opposite to both sides: undo + with −, undo − with +.',
    eq_mul: 'The number in front of x is multiplying. Divide both sides by it.',
    eq_two_step: 'Undo the + or − first. Then undo the ×.',
    eq_bracket: 'Multiply out the bracket first, then solve as usual.',
    eq_both_sides: 'Move the x terms to one side first by taking away the smaller x term.',
    eq_word: 'Let x be the unknown. Write the total as an equation, then solve it.',
    line_value: 'Put the x value into the rule. Multiply first, then add c.',
    line_mc: 'In y = mx + c, m is the number with x and c is the number on its own.',
    gradient: 'Gradient = rise ÷ run = (change in y) ÷ (change in x).',
    line_from_points: 'Find m = rise ÷ run. The point with x = 0 gives you c.',
    ineq_one_step: 'Solve it like an equation. The sign stays the same here.',
    ineq_flip: 'You will divide by a NEGATIVE number. What must happen to the sign?',
    ineq_two_step: 'Undo the + first, then divide. Dividing by a positive keeps the sign.',
    ineq_list: '> means not included. ≤ means included.',
    ap_d: 'd = any term minus the term before it.',
    ap_term: 'Use Tₙ = a + (n − 1)d.',
    ap_sum: 'Find the last term, then use Sₙ = n(a + last term) ÷ 2.',
    ap_is: 'Work out each jump between terms. Are they all the same?',
    mean: 'Add all the values, then divide by how many there are.',
    median_odd: 'Sort the numbers first. The median is the middle one.',
    median_even: 'Sort first. Two middle values? Find halfway between them.',
    mode: 'Count how many times each value appears.',
    set_inter: '∩ means in BOTH sets.',
    set_union: '∪ means in A or B or both. Write each member once.',
    set_comp: 'Aᶜ means everything in U that is NOT in A.',
    venn_union_count: 'Add n(A) and n(B), then take away the overlap once.',
    venn_region: 'Start with the overlap in the middle of the Venn diagram.',
    logic_eval: 'AND needs both true. OR needs one true. NOT flips. IF…THEN is false only for T → F.',
    logic_three: 'Do the brackets and the NOT first.',
    logic_words: 'IF…THEN is only broken when p is true and q is false.',
    prob_die: 'Count the outcomes you want. Divide by 6.',
    prob_comp: 'P(not A) = 1 − P(A).',
    prob_exp: 'Estimate = how many times it happened ÷ total tries.',
    prob_expected: 'Expected number = probability × number of tries.',
    prob_coins: 'List all outcomes: HH, HT, TH, TT. Count the ones you want.',
    frac_equiv: 'Simplify both fractions. Are they the same?',
    frac_missing: 'What was the bottom multiplied by? Do the same to the top.',
    bodmas_word: 'Write it as one sum. Multiply first, then add the one-off cost.',
    bodmas_brackets_where: 'Brackets are done first. Try each place and work it out.',
    pct_to_frac: 'Percent means out of 100. Write it over 100, then simplify.',
    ratio_simplify: 'Divide both parts by the biggest number that goes into both.',
    split_ratio: 'Simplify the ratio, add the parts, then find one part.',
    discount_tax: 'Take off the discount first. Then work out the tax on the new price.',
    eq_check: 'Put the x value into the left side. Does it equal the right side?',
    eq_div: 'x is being divided. Undo it by multiplying both sides.',
    eq_sub_two: 'Undo the − first by adding to both sides. Then divide.',
    ineq_words: 'At least and at most include the number. More than and less than do not.',
    ineq_boundary: '≥ includes the number itself. > does not.',
    line_table: 'Put x = 0, then 1, then 2 into the rule.',
    line_cross: 'On the y-axis, x is 0. Look at c in y = mx + c.',
    ap_next: 'Find d, then add it to the last term.',
    ap_word: 'Week 1 is a. Each week adds d. Use Tₙ = a + (n − 1)d.',
    ap_which_term: 'Use Tₙ = a + (n − 1)d and solve for n.',
    mode_two: 'Count each value. Two values can tie for most common.',
    mean_missing: 'Mean × how many numbers = total. Take away the ones you know.',
    which_average: 'Look at the biggest amount. Does it pull the mean up? Which average stays near most of the values?',
    prob_bag: 'Wanted balls ÷ ALL the balls.',
    logic_column: 'Work out each row on its own: TT, TF, FT, FF.',
    prob_venn: 'Count the learners you want. Divide by everyone.',
    prob_dice_total: 'There are 36 outcomes. Count the pairs that add up to the total.',
    frac_add_same: 'Same bottom number: add the tops, keep the bottom, then simplify.',
    frac_add_diff: 'Make the bottom numbers the same first. Change the tops to match.',
    frac_mul: 'Top × top, bottom × bottom. Then simplify.',
    frac_div: 'Keep the first, change ÷ to ×, flip the second.',
    frac_of_amount: 'Divide by the bottom number, then multiply by the top.',
    dec_add: 'Line up the decimal points. Fill gaps with zeros.',
    dec_mul: 'Multiply without the points, then count the decimal places in the question.',
    mixed_to_improper: 'Whole number × bottom, then add the top. The bottom stays the same.',
    bodmas_neg: 'Multiply first. Taking away a negative is the same as adding.',
    bodmas_frac_bar: 'Work out each bracket first, then divide.',
    pct_to_dec: 'Divide by 100: move the point two places left.',
    dec_to_pct: 'Multiply by 100: move the point two places right.',
    round_nearest: 'Look at the digit just after the place you round to. 5 or more rounds up.',
    round_sf: 'Start counting at the first non-zero digit. Keep 2 digits, then round.',
    pct_increase_amount: 'Find the percentage of the amount, then add it on or take it off.',
    reverse_pct: 'The sale price is (100 − discount)% of the old price. Find 1%, then 100%.',
    simple_interest: 'Interest = P × r × t ÷ 100.',
    best_buy: 'Find the price of the same amount (like 100 g) for each pack.',
    ratio_missing: 'Find what one side was multiplied by. Do the same to the other side.',
    inverse_prop: 'More workers means less time. Find the time for ONE first.',
    currency: 'RM per unit: × to get ringgit, ÷ to get the other money.',
    eq_substitute: 'Put the number in place of x. 3x means 3 × x.',
    eq_neg_x: 'Add x to both sides so the x is positive.',
    eq_frac: 'Undo the + or − first, then multiply to undo the ÷.',
    eq_frac_whole: 'Multiply both sides by the bottom number first.',
    eq_think: 'Write it as an equation, then undo the steps in reverse order.',
    eq_two_brackets: 'Expand both brackets, then collect x on one side.',
    eq_perimeter: 'Perimeter = add all four sides. Then solve for x.',
    eq_consecutive: 'Call them n, n + 1 and n + 2. Add them up.',
    eq_ages: 'Call the younger one x. The older one is x + the difference.',
    eq_rearrange: 'Undo what is done to x, in reverse order, to both sides.',
    line_point_on: 'Put the x value into the rule. Does it give the same y?',
    line_slope_dir: 'Look at the gradient m: positive goes up, negative goes down.',
    ineq_number_line: '< and > use an open circle. ≤ and ≥ use a filled circle.',
    line_parallel: 'Parallel lines have the same gradient.',
    ineq_double: 'Check each end: < leaves the number out, ≤ keeps it in.',
    line_x_intercept: 'On the x-axis, y = 0. Put y = 0 and solve.',
    line_gradient_rearrange: 'Get y on its own first. Then read the number in front of x.',
    ineq_word_max: 'Divide, then round DOWN so it does not go over the limit.',
    ap_term_formula: 'Put the term number in place of n.',
    ap_decreasing: 'd = second term − first term. Going down means d is negative.',
    ap_missing_middle: 'The middle term is halfway: add the two terms and halve.',
    ap_nth_formula: 'The number in front of n is d. Then fix the constant so n = 1 gives the first term.',
    ap_first_term: 'Tₙ = a + (n − 1)d. Put in what you know and find a.',
    ap_sum_natural: 'Sₙ = n(first + last) ÷ 2.',
    ap_d_two_terms: 'Change in value ÷ number of jumps between the terms.',
    ap_sum_word: 'Find the last term, then Sₙ = n(first + last) ÷ 2.',
    range: 'Range = largest − smallest.',
    mode_table: 'Find the highest frequency. The mode is the value next to it.',
    range_missing: 'Range = largest − smallest. Rearrange to find the missing one.',
    mean_decimal: 'Add them all up, then divide by how many there are.',
    outlier_effect: 'Which average uses every single value?',
    mean_freq_table: 'Mean = Σfx ÷ Σf. Multiply each value by its frequency.',
    mean_add_value: 'Find the old total, add the new number, divide by the new count.',
    median_table: 'Find the position (n + 1) ÷ 2, then count along the frequencies.',
    truth_rows: 'Each statement doubles the number of rows.',
    set_subset: 'Is EVERY member of B also in A?',
    set_count: 'n( ) counts how many members are in the set.',
    set_diff: 'Keep the members of A that are NOT in B.',
    prob_spinner: 'Sections you want ÷ all the sections.',
    prob_or: 'If both cannot happen together, add the probabilities.',
    prob_sum_one: 'All the probabilities add up to 1.',
    prob_and: 'For independent events, multiply the probabilities.',
    prob_no_replace: 'After the first pick there is one fewer of that colour, and one fewer in total.',
    logic_demorgan: 'NOT goes onto each part, and AND and OR swap.'
  };
  const KIND_ISLAND = {};
  ISLANDS.slice(0, 7).forEach(i => i.gens.forEach(g => { KIND_ISLAND[g] = i.id; }));
  const KIND_TIER = {};
  ISLANDS.slice(0, 7).forEach(i => i.tiers.forEach((list, t) => list.forEach(g => { KIND_TIER[g] = t + 1; })));

  function make(type) {
    for (let tries = 0; tries < 200; tries++) {
      const r = G[type]();
      r.type = type;
      const texts = [r.ans, ...r.wrongs.map(w => w.t)];
      const bad = texts.some(t => /NaN|undefined|Infinity/.test(t)) || new Set(texts).size !== texts.length || r.wrongs.length < 1;
      if (!bad) return r;
    }
    throw new Error('could not build ' + type);
  }

  // Build a game: n questions that go from easy to hard, with no question repeated
  // and never the same kind of question twice in a row.
  function buildRun(island, n) {
    const split = n === 15 ? [5, 5, 5] : [4, 3, 3];
    const out = [], seen = new Set();
    let last = null;
    split.forEach((count, t) => {
      let pool = island.tiers[t].slice();
      let bag = [];
      for (let k = 0; k < count; k++) {
        if (!bag.length) bag = pool.slice().sort(() => Math.random() - 0.5);
        let i = bag.findIndex(x => x !== last);
        if (i < 0) i = 0;
        const type = bag.splice(i, 1)[0];
        let r, tries = 0;
        do { r = make(type); tries++; } while (seen.has(r.q) && tries < 60);
        seen.add(r.q); last = type;
        r.tier = t + 1;
        const opts = [{ t: r.ans, ok: true }, ...r.wrongs.slice(0, 2).map(w => ({ t: w.t, ok: false, why: w.why }))];
        opts.sort(() => Math.random() - 0.5);
        out.push(Object.assign(r, { opts }));
      }
    });
    return out;
  }

  // Adaptive games: the plan goes easy → medium → hard, and the game asks for each question when it is
  // needed, at the level that suits how the student is doing. Never the same question twice in a game.
  function runMaker(island, n) {
    // easy → medium → hard, in roughly 40% / 30% / 30% parts (25 questions: 10, 8, 7)
    const e = Math.round(n * 0.4), m = Math.round(n * 0.3), split = [e, m, n - e - m];
    const plan = [];
    split.forEach((c, t) => { for (let k = 0; k < c; k++) plan.push(t + 1); });
    const seen = new Set(), bags = {};
    let last = null;
    function next(tier) {
      const t = Math.max(1, Math.min(3, tier)) - 1;
      if (!bags[t] || !bags[t].length) bags[t] = island.tiers[t].slice().sort(() => Math.random() - 0.5);
      let i = bags[t].findIndex(x => x !== last);
      if (i < 0) i = 0;
      let type = bags[t].splice(i, 1)[0];
      let r, tries = 0;
      do {
        r = make(type); tries++;
        if (tries % 40 === 0) type = island.tiers[t][Math.floor(Math.random() * island.tiers[t].length)];   // this kind is used up: try another
      } while (seen.has(r.q) && tries < 200);
      seen.add(r.q); last = type;
      r.tier = t + 1;
      const opts = [{ t: r.ans, ok: true }, ...r.wrongs.slice(0, 2).map(w => ({ t: w.t, ok: false, why: w.why }))];
      opts.sort(() => Math.random() - 0.5);
      return Object.assign(r, { opts });
    }
    return { plan, next, seen };
  }

  // A short hint for this exact question: the first step of its method, with the result hidden
  // ("Multiply first: 8 × 9 = ?"). It never shows the answer.
  const OWN_HINT = new Set(['median_odd', 'ineq_double', 'line_gradient_rearrange', 'frac_add_diff', 'which_average']);
  function nudge(q) {
    const RESULT = /^\s*(RM)?[−-]?[\d.,/]+%?\s*$|^\s*[TF]\s*$/;    // a plain number, money, fraction or T/F
    const hide = st => {
      st = String(st).replace(/\.\s*$/, '');
      const i = Math.max(st.lastIndexOf('='), st.lastIndexOf(':'));
      return i >= 0 && RESULT.test(st.slice(i + 1)) ? st.slice(0, i + 1) + ' ?' : st;
    };
    const steps = q.steps || [];
    if (OWN_HINT.has(q.type)) return HINTS[q.type];   // their first step would give the answer away
    let h = hide(steps[0] || '');
    if (!/\d/.test(steps[0] || '') && steps[1] && /=/.test(steps[1])) h = (steps[0] + ' ' + hide(steps[1])).trim();   // a rule alone: add its first sum
    const a = String(q.ans || '');
    if (!h || (a.length >= 3 && h.includes(a)) || h === a) h = HINTS[q.type] || 'Look back at the method from class.';
    return h.length > 140 ? h.slice(0, 137) + '…' : h;
  }

  const API = { G, ISLANDS, KIND_NAMES, KIND_ISLAND, KIND_TIER, HINTS, make, buildRun, runMaker, nudge, helpers: { N, RM, F, FR, gcd, lineEq, setT, median, MINUS, COLS } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.DEM = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

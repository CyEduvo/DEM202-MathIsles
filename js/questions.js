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
               W(RM(one), `This is only ONE part. ${names[0]} gets ${a} parts.`)].filter(w => w.t !== RM(one * a)),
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
                 W(N(b - ab), `This is ${sport[1]} only.`)].filter(w => w.t !== N(a - ab)),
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

  // ---------- islands ----------
  // tier 1 = easy, 2 = medium, 3 = hard. A game goes from tier 1 to tier 3.
  const TIERS = {
    i1: [['bodmas_add_mul', 'frac_to_dec', 'frac_equiv', 'frac_simplify'], ['bodmas_div_mul', 'dec_to_frac', 'bodmas_word', 'frac_missing'], ['bodmas_bracket_power', 'bodmas_sub_power_add', 'bodmas_brackets_where']],
    i2: [['pct_of', 'round_dp', 'pct_to_frac'], ['pct_part', 'estimate', 'ratio_simplify', 'unitary', 'pct_discount'], ['pct_change', 'ratio_share', 'split_ratio', 'discount_tax']],
    i3: [['eq_add', 'eq_mul', 'eq_check', 'eq_div'], ['eq_two_step', 'eq_sub_two', 'eq_bracket'], ['eq_both_sides', 'eq_word']],
    i4: [['line_value', 'line_mc', 'ineq_one_step', 'ineq_words', 'ineq_boundary'], ['gradient', 'line_table', 'line_cross', 'ineq_two_step', 'ineq_list'], ['line_from_points', 'ineq_flip']],
    i5: [['ap_d', 'ap_next'], ['ap_term', 'ap_is', 'ap_word'], ['ap_sum', 'ap_which_term']],
    i6: [['mean', 'mode', 'median_odd'], ['median_even', 'mode_two'], ['mean_missing', 'which_average']],
    i7: [['set_inter', 'set_union', 'logic_eval', 'prob_die'], ['set_comp', 'venn_union_count', 'prob_comp', 'prob_exp', 'prob_coins', 'prob_bag', 'logic_words'], ['venn_region', 'logic_three', 'prob_expected', 'logic_column', 'prob_venn', 'prob_dice_total']]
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
    prob_bag: 'Picking from a bag', logic_column: 'Truth table columns', prob_venn: 'Probability from a Venn diagram', prob_dice_total: 'Two dice totals'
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
    which_average: 'One very big value pulls the mean up. Which average ignores it?',
    prob_bag: 'Wanted balls ÷ ALL the balls.',
    logic_column: 'Work out each row on its own: TT, TF, FT, FF.',
    prob_venn: 'Count the learners you want. Divide by everyone.',
    prob_dice_total: 'There are 36 outcomes. Count the pairs that add up to the total.'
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
  function nudge(q) {
    const RESULT = /^\s*(RM)?[−-]?[\d.,/]+%?\s*$|^\s*[TF]\s*$/;    // a plain number, money, fraction or T/F
    const hide = st => {
      st = String(st).replace(/\.\s*$/, '');
      const i = Math.max(st.lastIndexOf('='), st.lastIndexOf(':'));
      return i >= 0 && RESULT.test(st.slice(i + 1)) ? st.slice(0, i + 1) + ' ?' : st;
    };
    const steps = q.steps || [];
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

/* The Learning Hut: short teaching cards for each island, read before (or between) games.
   Each card: a title, a plain explanation, a worked example (one step per line) and a tip.
   Keep them short: one idea a card, the way a lecturer would put it on a flash card. */
window.LESSONS = {
  i1: [
    { t: 'BODMAS: the order of operations', b: 'Work a calculation in this order: Brackets, Orders (powers and roots), Division and Multiplication, then Addition and Subtraction.',
      ex: ['3 + 4 × 2', '= 3 + 8   (× before +)', '= 11'], tip: '× and ÷ have the same rank: do them left to right. The same goes for + and −.' },
    { t: 'Brackets and powers first', b: 'Anything in brackets is worked out first, then powers, before any ×, ÷, + or −.',
      ex: ['(2 + 3)² − 4', '= 5² − 4   (brackets)', '= 25 − 4   (power)', '= 21'], tip: 'Rewrite the line after each step. It stops you skipping one.' },
    { t: 'Simplifying fractions', b: 'Divide the top and the bottom by the same number (their highest common factor) until nothing else divides both.',
      ex: ['18/24', 'HCF of 18 and 24 is 6', '= 3/4'], tip: 'Equivalent fractions are the same amount: 3/4 = 6/8 = 18/24.' },
    { t: 'Adding and multiplying fractions', b: 'To add, make the bottoms the same first. To multiply, multiply tops and multiply bottoms. To divide, flip the second fraction and multiply.',
      ex: ['1/3 + 1/4 = 4/12 + 3/12 = 7/12', '2/3 × 3/5 = 6/15 = 2/5', '1/2 ÷ 1/4 = 1/2 × 4/1 = 2'], tip: 'Never add the bottoms together: 1/3 + 1/4 is not 2/7.' },
    { t: 'Fractions and decimals', b: 'A fraction is a division: top ÷ bottom gives the decimal. For a decimal, write it over 10, 100 or 1000 and simplify.',
      ex: ['3/8 = 3 ÷ 8 = 0.375', '0.45 = 45/100 = 9/20'], tip: 'Learn a few by heart: 1/2 = 0.5, 1/4 = 0.25, 1/5 = 0.2, 1/8 = 0.125.' }
  ],
  i2: [
    { t: 'Percentage of an amount', b: 'Per cent means "out of 100". Turn the percentage into a decimal (÷ 100), then multiply.',
      ex: ['15% of 80', '= 0.15 × 80', '= 12'], tip: 'Build it from easy parts: 10% of 80 is 8, 5% is 4, so 15% is 12.' },
    { t: 'Percentage change', b: 'Change ÷ original amount × 100. For an increase multiply by (1 + rate); for a decrease by (1 − rate).',
      ex: ['A price goes from 50 to 60', 'change = 10, 10 ÷ 50 = 0.2', '= 20% increase', '20% off 60 = 60 × 0.8 = 48'], tip: 'Always divide by the original amount, not the new one.' },
    { t: 'Rounding and estimating', b: 'To round to 2 decimal places, look at the 3rd decimal place: 5 or more rounds up, 4 or less stays. To estimate, round each number to 1 significant figure first.',
      ex: ['3.14159 to 2 d.p. = 3.14', '2.675 to 2 d.p. = 2.68', '49.8 × 3.1 ≈ 50 × 3 = 150'], tip: 'An estimate is a quick check: if your answer is far from it, look again.' },
    { t: 'Sharing in a ratio', b: 'Add the parts of the ratio, find one part, then multiply for each share.',
      ex: ['Share 60 in the ratio 2 : 3', 'parts = 2 + 3 = 5, one part = 60 ÷ 5 = 12', 'shares: 2 × 12 = 24 and 3 × 12 = 36'], tip: 'Check: the shares add back to the total (24 + 36 = 60).' },
    { t: 'Direct proportion', b: 'Use the unitary method: find the value of one, then multiply up.',
      ex: ['5 pens cost RM 7.50', '1 pen costs 7.50 ÷ 5 = RM 1.50', '8 pens cost 8 × 1.50 = RM 12'], tip: 'Write "1 pen = …" in the middle line. It keeps the steps clear.' }
  ],
  i3: [
    { t: 'Keep the balance', b: 'An equation is a balance. Whatever you do to one side, do to the other, until x is on its own.',
      ex: ['x + 7 = 12', 'subtract 7 from both sides', 'x = 5'], tip: 'Undo with the opposite: + undoes −, × undoes ÷.' },
    { t: 'Two-step equations', b: 'Undo the + or − first, then the × or ÷.',
      ex: ['3x − 4 = 11', '3x = 15   (add 4)', 'x = 5   (divide by 3)'], tip: 'Check by putting x back in: 3 × 5 − 4 = 11. ✓' },
    { t: 'Equations with brackets', b: 'Expand the bracket first (multiply everything inside), then solve as usual.',
      ex: ['2(x + 3) = 14', '2x + 6 = 14', '2x = 8, so x = 4'], tip: 'Or divide both sides by 2 first: x + 3 = 7, so x = 4.' },
    { t: 'x on both sides', b: 'Move all the x terms to one side and the numbers to the other.',
      ex: ['5x + 2 = 3x + 10', '2x + 2 = 10   (subtract 3x)', '2x = 8, so x = 4'], tip: 'Move the smaller x term, so you keep a positive number of x.' },
    { t: 'Word problems', b: 'Let x be the unknown, write the sentence as an equation, then solve it.',
      ex: ['"I think of a number, double it and add 5. I get 17."', '2x + 5 = 17', '2x = 12, so x = 6'], tip: 'Read your answer back into the story to check it makes sense.' }
  ],
  i4: [
    { t: 'y = mx + c', b: 'In a straight line y = mx + c, m is the gradient (the steepness) and c is where the line crosses the y-axis.',
      ex: ['y = 3x − 2', 'gradient m = 3', 'crosses the y-axis at (0, −2)'], tip: 'Put x = 0 to find where it crosses: y = c.' },
    { t: 'Gradient from two points', b: 'Gradient = change in y ÷ change in x = (y₂ − y₁) ÷ (x₂ − x₁).',
      ex: ['(1, 2) and (3, 8)', 'm = (8 − 2) ÷ (3 − 1)', '= 6 ÷ 2 = 3'], tip: 'Uphill left to right is a positive gradient; downhill is negative.' },
    { t: 'A line through two points', b: 'Find m first, then put one point into y = mx + c to find c.',
      ex: ['(1, 2) and (3, 8): m = 3', '2 = 3 × 1 + c, so c = −1', 'y = 3x − 1'], tip: 'Check with the other point: 3 × 3 − 1 = 8. ✓' },
    { t: 'Solving inequalities', b: 'Solve them like equations. But if you multiply or divide by a negative number, flip the sign.',
      ex: ['2x + 3 < 11  →  2x < 8  →  x < 4', '−3x ≥ 12  →  x ≤ −4   (flipped)'], tip: '< and > leave the end out; ≤ and ≥ include it.' },
    { t: 'Whole-number answers', b: 'When the answer must be a whole number, list the values that fit the inequality.',
      ex: ['−2 < x ≤ 3, x a whole number', 'x = −1, 0, 1, 2, 3'], tip: 'Test the ends: −2 is not included, 3 is.' }
  ],
  i5: [
    { t: 'What is an arithmetic progression?', b: 'A sequence that goes up or down by the same amount each time. That amount is the common difference d.',
      ex: ['5, 8, 11, 14, …', 'd = 8 − 5 = 3'], tip: 'Check every gap, not just the first one: 2, 4, 8 is not an AP.' },
    { t: 'The nth term', b: 'The nth term is a + (n − 1)d, where a is the first term.',
      ex: ['5, 8, 11, …: a = 5, d = 3', '10th term = 5 + 9 × 3', '= 32'], tip: 'It is (n − 1) because the first term needs no steps.' },
    { t: 'Which term is it?', b: 'Set the nth term equal to the number and solve for n. If n is not a whole number, the number is not in the sequence.',
      ex: ['Is 50 in 5, 8, 11, …?', '5 + (n − 1) × 3 = 50', 'n − 1 = 15, so n = 16: yes, the 16th term'], tip: 'n must be a positive whole number.' },
    { t: 'Sum of an AP', b: 'Sₙ = n/2 × (2a + (n − 1)d), or n/2 × (first term + last term).',
      ex: ['Sum of 2, 5, 8, … for 10 terms', 'S = 10/2 × (2 × 2 + 9 × 3)', '= 5 × 31 = 155'], tip: 'Pairing first and last terms is the same trick Gauss used for 1 + 2 + … + 100.' }
  ],
  i6: [
    { t: 'Mean', b: 'Add all the values, then divide by how many there are.',
      ex: ['4, 7, 9, 10', 'total = 30, count = 4', 'mean = 30 ÷ 4 = 7.5'], tip: 'Missing value: total needed = mean × count, then subtract the others.' },
    { t: 'Median', b: 'Put the values in order. The median is the middle one; with an even count, it is halfway between the two middle values.',
      ex: ['3, 9, 4, 7, 5  →  3, 4, 5, 7, 9', 'median = 5', '2, 4, 6, 8  →  (4 + 6) ÷ 2 = 5'], tip: 'Always sort first. That is the step most people miss.' },
    { t: 'Mode', b: 'The value that appears most often. There can be two modes, or none.',
      ex: ['2, 3, 3, 5, 7, 7', 'modes: 3 and 7'], tip: 'The mode works for words too: the most popular colour is a mode.' },
    { t: 'Which average to use?', b: 'Use the median when there are extreme values, the mode for the most common choice, and the mean when the values are fairly even.',
      ex: ['Salaries 2, 2, 3, 3, 40 (thousand)', 'mean = 10, median = 3', 'the median describes most people better'], tip: 'One very large or small value pulls the mean towards it.' }
  ],
  i7: [
    { t: 'Sets and Venn diagrams', b: 'A ∩ B (intersection) is what is in both sets. A ∪ B (union) is what is in either. A′ (complement) is everything not in A.',
      ex: ['A = {1, 2, 3, 4}, B = {3, 4, 5}', 'A ∩ B = {3, 4}', 'A ∪ B = {1, 2, 3, 4, 5}'], tip: 'Fill a Venn diagram from the middle (the overlap) outwards.' },
    { t: 'Counting with a Venn diagram', b: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Subtract the overlap, or you count it twice.',
      ex: ['20 like tea, 15 like coffee, 6 like both', 'n = 20 + 15 − 6', '= 29 like at least one'], tip: 'Only tea = 20 − 6 = 14. Only coffee = 15 − 6 = 9.' },
    { t: 'Truth tables', b: 'NOT flips true and false. AND is true only when both are true. OR is true when at least one is true. IF p THEN q is false only when p is true and q is false.',
      ex: ['p = T, q = F', 'p AND q = F,  p OR q = T', 'IF p THEN q = F'], tip: 'Work brackets first, just like BODMAS.' },
    { t: 'Probability', b: 'Probability = number of ways it can happen ÷ total number of equally likely outcomes. P(not A) = 1 − P(A).',
      ex: ['P(even on a die) = 3/6 = 1/2', 'P(not a 6) = 1 − 1/6 = 5/6'], tip: 'Every probability is between 0 (impossible) and 1 (certain).' },
    { t: 'Expected number', b: 'Expected number = probability × number of trials.',
      ex: ['Roll a die 60 times', 'P(6) = 1/6', 'expect about 60 × 1/6 = 10 sixes'], tip: 'Experimental probability = how often it happened ÷ number of tries.' }
  ],
  i8: [
    { t: 'Getting ready for the exam', b: 'Exam Volcano mixes questions from all seven days, easy to hard. Read each island\'s cards again for any topic that feels shaky.',
      ex: ['Check My progress to see your weakest topics', 'Read those cards, then play that island again'], tip: 'Short, regular practice beats one long session.' },
    { t: 'Exam habits', b: 'Read the whole question. Write each step. Estimate first so you can spot a silly answer. Check by putting your answer back in.',
      ex: ['Solve 3x − 4 = 11 → x = 5', 'check: 3 × 5 − 4 = 11 ✓'], tip: 'Stuck? Use a hint, and learn the method for next time.' }
  ]
};

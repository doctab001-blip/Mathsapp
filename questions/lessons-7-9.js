// Short Lessons for Years 7 to 9. The parts of a lesson are explained in lessons-1-3.js.
{
  const jump = (from, by, hide) => ({ t: 'jump', from, by, hide }), lines = (...rows) => ({ t: 'lines', rows }), box = (top, side, ...cells) => ({ t: 'box', top, side, cells }), scale = (a, b, c) => ({ t: 'scale2', l: [a, b], r: [0, c] });
  const angles = (...parts) => ({ t: 'angles', parts }), parallel = (a, kind, letters) => ({ t: 'parallel', a, kind, letters }), slant = (kind, b, h) => ({ t: 'slant', kind, b, h }), line = (m, c) => ({ t: 'plane', lines: [[m, c]] }), dot = (x, y) => ({ t: 'plane', pts: [[x, y, 'P']] });
  const right = (a, b, c, real, ang, bare) => ({ t: 'right', a, b, c, real, ...(ang && { ang }), ...(bare && { bare }) }), tree = (a, b, b2, names = ['win', 'lose']) => ({ t: 'tree', a, b, ...(b2 && { b2 }), names }), eqs = (...list) => ({ t: 'eqs', list });
  const two = (head, ...rows) => ({ t: 'grid2', head, rows }), circ = (kind, g) => ({ t: 'circ', kind, g }), trip = (...pts) => ({ t: 'trip', pts }), curve = (a, b, c, big) => ({ t: 'plane', curve: [a, b, c], ...(big && { big }) }), tan = (d) => Math.tan((d * Math.PI) / 180);
  const CUM = { t: 'cum', total: 40, x: [10, 20, 30, 40, 50, 60], pts: [[0, 0], [10, 5], [20, 10], [30, 20], [40, 30], [50, 35], [60, 40]] };

  window.LESSONS = Object.assign(window.LESSONS || {}, {
    // ---- Year 7 ----
    'y7-int': { title: 'Integers, powers and roots', parts: [
      ['Add and subtract negatives', 'Adding a negative is the same as taking away. Taking away a negative is the same as adding.', lines('5 + (−3) = 5 − 3', '5 − (−3) = 5 + 3'), 'Two minus signs together make a plus.', {
        'Add and subtract negatives': ['−6 + (−5) = ?', jump(-6, [-5], true), ['+ (−5) means take away 5.', 'Start at −6 and go down 5.', '−6 − 5 = −11']] }],
      ['Multiply and divide negatives', 'If the signs are the same, the answer is positive. If the signs are different, the answer is negative.', lines('(−3) × (−4) = 12', '(−3) × 4 = −12'), 'Same signs: plus. Different signs: minus.', {
        'Multiply and divide negatives': ['−48 ÷ 6 = ?', null, ['Work it out without signs. 48 ÷ 6 = 8', 'One is negative and one is positive. The signs are different.', 'So the answer is −8.']],
        'Missing numbers': ['? × (−7) = 56', null, ['Work backwards. Divide 56 by −7.', '56 ÷ 7 = 8', 'The signs are different, so the missing number is −8.', 'Check: −8 × (−7) = 56']] }],
      ['Powers and roots', '4² is 4 × 4. 4³ is 4 × 4 × 4. A square root undoes a square. A cube root, ∛, undoes a cube.', lines('5² = 25', '√25 = 5', '2³ = 8', '∛8 = 2'), 'The power tells you how many times to use the number.', {
        'Powers': ['5³ = ?', null, ['5³ is 5 × 5 × 5.', '5 × 5 = 25', '25 × 5 = 125']],
        'Square and cube roots': ['∛27 = ?', null, ['What number, used three times, makes 27?', 'Try 2: 2 × 2 × 2 = 8. That is too small.', '3 × 3 × 3 = 27, so the answer is 3.']],
        'Powers and roots together': ['3³ + √49 − 4² = ?', null, ['Work out each piece first.', '3³ = 27, √49 = 7 and 4² = 16', '27 + 7 − 16 = 18']] }],
      ['Order of operations', 'Brackets first. Then powers and roots. Then × and ÷. Then + and −.', null, '(−3)² is −3 × −3, so it is 9.', {
        'Order of operations': ['5 + 2 × (−8) = ?', null, ['Do the times first. 2 × (−8) = −16', 'Now it is 5 + (−16).', '5 − 16 = −11']] }],
      ['Put negatives in order', 'On a number line, numbers get smaller as you go left. So −9 is smaller than −2.', { t: 'nline', low: -20, high: 20, parts: 8, dot: -10 }, 'The further below 0, the smaller it is.', {
        'Order numbers': ['Which list goes from smallest to biggest?', lines('−4, 6, −11, 0'), ['−11 is the furthest below 0, so it is the smallest.', 'Then −4, then 0, then 6.', 'The order is −11, −4, 0, 6']] }],
    ] },
    'y7-fdp': { title: 'Fractions, decimals and percentages', parts: [
      ['Fractions to decimals and percentages', 'Make the denominator (bottom) 100. The numerator (top) is then the percentage. Divide by 100 to get the decimal.', lines('3/20 = 15/100', '15/100 = 0.15 = 15%'), 'Percent means out of 100.', {
        'Fractions to decimals': ['Write 7/20 as a decimal', null, ['20 × 5 = 100, so times the numerator by 5 as well.', '7/20 = 35/100', '35 hundredths is 0.35.']],
        'Fractions to percentages': ['Write 9/25 as a percentage', null, ['25 × 4 = 100, so times the numerator by 4 as well.', '9/25 = 36/100', '36 out of 100 is 36%']] }],
      ['Decimals, percentages and fractions', 'Decimal to percentage: times 100. Percentage to decimal: divide by 100. Percentage to fraction: put it over 100.', lines('0.6 is 60%', '60% is 60/100'), 'Then make the fraction simpler.', {
        'Decimals and percentages': ['Write 0.8 as a percentage', null, ['Times by 100.', '0.8 × 100 = 80. Take care, it is not 8.', 'So it is 80%']],
        'Percentages to fractions': ['Write 35% as a fraction in its simplest form', null, ['35% is 35/100.', '5 goes into both. 35 ÷ 5 = 7 and 100 ÷ 5 = 20', 'The answer is 7/20']] }],
      ['Compare and order', 'Change them all to the same kind first. Decimals are easiest to compare.', lines('3/5 is 0.6', '55% is 0.55'), 'Same kind first, then compare.', {
        'Put in order': ['Which is the biggest?', lines('2/5', '0.38', '45%'), ['Change them all to decimals.', '2/5 is 0.40. Next is 0.38. 45% is 0.45.', 'The biggest is 45%']],
        'Find one in between': ['Which is between 0.3 and 0.4?', lines('1/4', '7/20', '45%'), ['1/4 is 0.25. That is too small.', '45% is 0.45. That is too big.', '7/20 is 0.35, so the one in between is 7/20']] }],
      ['Decimals to fractions', 'Write the decimal over 100. Then divide the numerator (top) and denominator (bottom) by the same number until you cannot go on.', lines('0.45 = 45/100', '45/100 = 9/20'), 'Two digits after the point means hundredths.', {
        'Decimals to fractions': ['Write 0.36 as a fraction in its simplest form', null, ['0.36 is 36/100.', '4 goes into both. 36 ÷ 4 = 9 and 100 ÷ 4 = 25', 'The answer is 9/25']] }],
      ['Fractions and percentages of amounts', 'For a fraction, divide by the denominator (bottom) and times by the numerator (top). For a percentage, change it to a decimal and multiply.', lines('3/5 of 40', '40 ÷ 5 × 3 = 24'), '“Of” means multiply.', {
        'Fraction of an amount': ['What is 5/8 of 72?', null, ['Find 1/8 first. 72 ÷ 8 = 9', 'Then times by 5.', '9 × 5 = 45']],
        'Percentage of an amount': ['What is 35% of 80?', null, ['10% of 80 is 8, so 30% is 24.', '5% is half of 10%, so it is 4.', '24 + 4 = 28']],
        'One number as a percentage': ['What percentage of 60 is 21?', null, ['Write it as a fraction. 21/60', 'Divide, then times by 100.', '21 ÷ 60 = 0.35, so it is 35%']] }],
    ] },
    'y7-algebra': { title: 'Algebra basics', parts: [
      ['Write in algebra', 'We leave out the × sign: 3 × n is 3n. We write n ÷ 4 as n/4, and n × n as n².', lines('3 × n is 3n', 'n ÷ 4 is n/4', 'n × n is n²'), 'Number first, then letters.', {
        'Write in algebra': ['Write 5 × y × y in algebra', null, ['y × y is y².', 'Put the number in front, with no × sign.', 'The answer is 5y²']],
        'Multiply terms': ['Simplify 6a × 3b', null, ['Times the numbers. 6 × 3 = 18', 'Times the letters. a × b is ab.', 'The answer is 18ab', 'With the same letter, a × a would be a².']] }],
      ['Swap letters for numbers', 'Put the number in place of the letter. Then work it out in the right order.', lines('x = 4', '3x + 2 = 14'), 'Put negative numbers in brackets.', {
        'Swap letters for numbers': ['If x = −3, what is 5x + 4?', null, ['5x means 5 times x.', '5 × (−3) = −15', '−15 + 4 = −11']] }],
      ['Collect like terms', 'Terms with the same letter can be added or taken away. A number on its own stays apart.', lines('2x + 3x is 5x', '2x + 3 stays 2x + 3'), 'Only add things of the same kind.', {
        'Collect like terms': ['Simplify 7p − 3p + 5', null, ['7p and 3p are both p terms.', '7p − 3p is 4p.', 'The 5 stays on its own. It is 4p + 5']] }],
      ['Expand brackets', 'Multiply everything inside the bracket by the term outside.', box(['x', '4'], ['3'], ['3x', '12']), 'Do not forget the second term.', {
        'Expand a bracket': ['Expand 5(2x − 3)', box(['2x', '−3'], ['5'], ['10x', '−15']), ['5 × 2x is 10x.', '5 × (−3) = −15', 'The answer is 10x − 15']],
        'Expand with negatives': ['Expand −2(3x − 5)', box(['3x', '−5'], ['−2'], ['−6x', '10']), ['−2 × 3x is −6x.', '−2 × (−5) = 10. Two negatives make a plus.', 'The answer is −6x + 10']],
        'Expand and simplify': ['Expand and simplify 3(x + 4) + 2(x − 1)', null, ['First bracket: 3x + 12.', 'Second bracket: 2x − 2.', 'Collect the terms. 3x and 2x make 5x. 12 − 2 = 10', 'The answer is 5x + 10']] }],
    ] },
    'y7-equations': { title: 'Solve equations', parts: [
      ['One step', 'Get x on its own. Do the opposite to both sides: + and − undo each other, × and ÷ undo each other.', scale(1, 4, 9), 'Whatever you do to one side, do to the other.', {
        'One-step equations': ['Solve x/4 = 6. What is x?', null, ['x is divided by 4.', 'Do the opposite. Times both sides by 4.', '6 × 4 = 24, so x is 24.']] }],
      ['Function machines', 'Go forwards to find what comes out. Go backwards, doing the opposite, to find what went in.', { t: 'machine', steps: ['× 2', '+ 3'], input: 5, output: 13 }, 'Backwards means opposite steps, last one first.', {
        'Function machines': ['What number comes out?', { t: 'machine', steps: ['× 5', '− 4'], input: 6, output: '?' }, ['First step: 6 × 5 = 30', 'Second step: 30 − 4 = 26', 'The number that comes out is 26.']],
        'Backwards through a machine': ['What number went in?', { t: 'machine', steps: ['× 4', '+ 7'], input: '?', output: 39 }, ['Start at the end with 39.', 'Undo + 7. 39 − 7 = 32', 'Undo × 4. 32 ÷ 4 = 8, so 8 went in.']],
        'Think of a number': ['I think of a number, multiply it by 3 and add 8. I get 29. What is my number?', null, ['Work backwards from 29.', 'Undo add 8. 29 − 8 = 21', 'Undo times 3. 21 ÷ 3 = 7, so my number is 7.']] }],
      ['Two steps', 'Undo the add or take away first. Then undo the times or divide.', scale(2, 3, 11), 'Put x back in to check.', {
        'Two-step equations': ['Solve 4x − 5 = 19. What is x?', null, ['Undo the − 5. 19 + 5 = 24', 'Now 4x is 24.', '24 ÷ 4 = 6, so x is 6.', 'Check: 4 × 6 − 5 = 19']],
        'Negative answers': ['Solve 5x + 12 = −8. What is x?', null, ['Undo the + 12. −8 − 12 = −20', 'Now 5x is −20.', '−20 ÷ 5 = −4, so x is −4.']] }],
      ['Brackets and fractions', 'With a number outside a bracket, divide by it first. With x over a number, undo the + or − first, then multiply.', null, 'Undo the outside step first.', {
        'Equations with brackets': ['Solve 3(x + 2) = 27. What is x?', null, ['Undo the times 3. 27 ÷ 3 = 9', 'Now x + 2 is 9.', '9 − 2 = 7, so x is 7.']],
        'Equations with fractions': ['Solve x/2 − 3 = 5. What is x?', null, ['Undo the − 3. 5 + 3 = 8', 'Now x/2 is 8.', '8 × 2 = 16, so x is 16.']] }],
    ] },
    'y7-seq': { title: 'Sequences', parts: [
      ['Find the rule', 'Look at how you get from one number to the next. If you add or subtract the same amount, it is an arithmetic sequence.', jump(3, [4, 4, 4]), 'Check the rule on every step.', {
        'Find the rule': ['What is the rule for 15, 9, 3, −3?', jump(15, [-6, -6, -6]), ['It goes down each time.', '15 − 9 = 6 and 9 − 3 = 6', 'The rule is subtract 6']],
        'Next number': ['−7, −3, 1, 5, ?', jump(-7, [4, 4, 4, 4], true), ['From −7 to −3 is up 4.', 'Check: 1 + 4 = 5', '5 + 4 = 9']],
        'Missing number': ['What is the missing number? 20, 13, ?, −1, −8', null, ['20 to 13 is down 7.', '−1 to −8 is down 7 too.', '13 − 7 = 6, so the missing number is 6.']],
        'Multiplying sequences': ['2, 6, 18, 54, ? Each number is multiplied to get the next.', null, ['Divide to find what it is multiplied by. 6 ÷ 2 = 3', 'Check: 18 × 3 = 54', '54 × 3 = 162']] }],
      ['Use the nth term', 'The nth term is a rule for any place in the sequence. For the 10th term, put 10 in place of n.', two(['n', '1', '2', '3', '4'], ['3n + 2', '5', '8', '11', '14']), 'n is the place in the line.', {
        'Use the nth term': ['The nth term is 6n − 5. What is term number 10?', null, ['Term number 10 means n is 10.', '6 × 10 = 60', '60 − 5 = 55']] }],
      ['Find the nth term', 'The step between numbers goes in front of n. Then fix the start by adding or taking away.', two(['n', '1', '2', '3', '4'], ['4n', '4', '8', '12', '16'], ['4n + 3', '7', '11', '15', '19']), 'Step first. Then compare the first number.', {
        'Find the nth term': ['What is the nth term of 5, 8, 11, 14?', null, ['It goes up by 3, so it starts with 3n.', '3n gives 3 first, but the sequence starts at 5.', '5 − 3 = 2, so add 2.', 'The nth term is 3n + 2']] }],
      ['Which term is it?', 'Make the nth term equal to the number, and solve it. A whole number answer means it is in the sequence.', null, 'n must be a whole number.', {
        'Which term': ['The nth term is 4n + 3. Which term number is 51?', null, ['We want 4n + 3 to be 51.', '51 − 3 = 48', '48 ÷ 4 = 12, so it is term number 12.']],
        'Is it in the sequence': ['The nth term is 6n + 1. Is 75 in the sequence?', null, ['Undo the + 1. 75 − 1 = 74', '74 ÷ 6 is 12, with 2 left over.', 'n would not be a whole number, so the answer is no']] }],
      ['Special sequences', 'Square: 1, 4, 9. Cube: 1, 8, 27. Triangular: 1, 3, 6. Powers of 2: 2, 4, 8. Fibonacci: add the two before.', lines('1, 3, 6, 10, 15', 'add 2, add 3, add 4, add 5'), 'Look at how each number is made.', {
        'Special sequences': ['These are triangular numbers. What comes next? 3, 6, 10, 15, ?', null, ['Look at the jumps. They are 3, 4 and 5.', 'Each jump is 1 more, so the next jump is 6.', '15 + 6 = 21']] }],
    ] },
    'y7-ratio': { title: 'Ratio and proportion', parts: [
      ['Simplify and compare', 'Divide every part of a ratio by the same number. To write a part as a fraction, put it over the total.', { t: 'fraction', n: 3, d: 5, shape: 'bar' }, 'The denominator (bottom) is all the parts added up.', {
        'Simplest form': ['Write 12 : 20 in its simplest form', null, ['What goes into both? The biggest is 4.', '12 ÷ 4 = 3 and 20 ÷ 4 = 5', 'The answer is 3 : 5']],
        'Ratios and fractions': ['Cats and dogs are in the ratio 3 : 4. What fraction are cats?', { t: 'fraction', n: 3, d: 7, shape: 'bar' }, ['Add the parts. 3 + 4 = 7', '3 of the 7 parts are cats.', 'The fraction is 3/7']] }],
      ['Share in a ratio', 'Add the parts. Divide the total by that to find one part. Then multiply for each share.', { t: 'fraction', n: 2, d: 5, shape: 'bar' }, 'Add, divide, multiply.', {
        'Share in a ratio': ['Share £42 in the ratio 5 : 2. How much is the biggest share?', null, ['Add the parts. 5 + 2 = 7', 'One part: 42 ÷ 7 = 6', 'The biggest share: 5 × 6 = 30, so £30.']],
        'Three-part ratios': ['Share £60 in the ratio 1 : 2 : 3. How much is the biggest share?', null, ['Add all three parts. 1 + 2 + 3 = 6', 'One part: 60 ÷ 6 = 10', 'The biggest share: 3 × 10 = 30, so £30.']],
        'One part is known': ['Red and blue paint are mixed in the ratio 2 : 5. There are 14 litres of red. How many litres of blue?', null, ['14 litres is 2 parts.', 'One part: 14 ÷ 2 = 7', 'Blue is 5 parts. 5 × 7 = 35 litres.']] }],
      ['Find one first', 'Find the cost or amount of one. Then multiply. In direct proportion, y ÷ x is always the same.', lines('4 pens: 60p', '1 pen: 15p', '7 pens: 105p'), 'Divide to get one. Times to get many.', {
        'Unit rates': ['4 cakes cost £2.60. How many pence do 7 cakes cost?', null, ['£2.60 is 260p.', 'One cake: 260 ÷ 4 = 65', '7 cakes: 65 × 7 = 455, so 455p.']],
        'Direct proportion': ['y is directly proportional to x. When x = 5, y = 40. What is y when x = 9?', null, ['y ÷ x is always the same.', '40 ÷ 5 = 8, so y is 8 times x.', '8 × 9 = 72']] }],
      ['Speed', 'Speed = distance ÷ time. Distance = speed × time. Time = distance ÷ speed.', lines('100 km in 2 hours', '100 ÷ 2 = 50 km per hour'), 'Speed is how far you go in 1 hour.', {
        'Speed': ['A car goes 180 km in 3 hours. What is its speed in km per hour?', null, ['Speed = distance ÷ time.', '180 ÷ 3 = 60', 'The speed is 60 km per hour.']] }],
      ['Maps and scale drawings', 'A scale of 1 : 50,000 means 1 cm on the map is 50,000 cm in real life. 100,000 cm is 1 km.', lines('1 : 50,000', '1 cm is 50,000 cm', '50,000 cm is 0.5 km'), 'Map to real life: multiply. Real life to map: divide.', {
        'Maps and scale drawings': ['A map has a scale of 1 : 25,000. Two places are 8 cm apart on the map. How many km apart are they really?', null, ['Multiply by the scale. 8 × 25,000 = 200,000 cm.', '100,000 cm is 1 km.', '200,000 ÷ 100,000 = 2 km.']] }],
    ] },
    'y7-angles': { title: 'Angles and parallel lines', parts: [
      ['Angle facts', 'On a straight line: 180°. Round a point: 360°. In a triangle: 180°. Where lines cross, opposite angles are equal.', { t: 'xlines', a: 70, ask: 'opp' }, 'Line 180°. Point 360°. Triangle 180°.', {
        'Angles on a line': ['What is the missing angle?', angles(48, 72, 60), ['Angles on a line add up to 180°.', '48 + 72 = 120', '180 − 120 = 60°.']],
        'Angles around a point': ['What is the missing angle?', angles(110, 95, 155), ['Angles round a point add up to 360°.', '110 + 95 = 205', '360 − 205 = 155°.']],
        'Crossing lines': ['What is angle x?', { t: 'xlines', a: 115, ask: 'opp' }, ['Two straight lines cross.', 'x is opposite the 115° angle.', 'Opposite angles are equal, so x is 115°.']],
        'Angles in a triangle': ['What is the missing angle?', { t: 'tangles', a: 55, b: 75, c: 50 }, ['Angles in a triangle add up to 180°.', '55 + 75 = 130', '180 − 130 = 50°.']] }],
      ['Corresponding and alternate', 'Parallel lines make equal angles. Corresponding angles are in the same place (an F shape). Alternate angles make a Z.', parallel(65, 'corresponding'), 'F is corresponding. Z is alternate. Both pairs are equal.', {
        'Corresponding angles': ['The two lines are parallel. What is angle x?', parallel(70, 'corresponding'), ['Both angles are in the same place on their line.', 'Look for the F shape. They are corresponding angles.', 'Corresponding angles are equal, so x is 70°.']],
        'Alternate angles': ['The two lines are parallel. What is angle x?', parallel(55, 'alternate'), ['The angles are between the lines, on opposite sides.', 'Look for the Z shape. They are alternate angles.', 'Alternate angles are equal, so x is 55°.']],
        'Name the pair': ['What do we call angles a and x?', parallel(60, 'alternate', true), ['Trace the lines that join the two angles.', 'They make a Z shape.', 'So they are alternate']] }],
      ['Co-interior angles', 'Co-interior angles are between the parallel lines, on the same side. They make a C shape and add up to 180°.', parallel(70, 'co-interior'), 'C shape: add up to 180°.', {
        'Co-interior angles': ['The two lines are parallel. What is angle x?', parallel(65, 'co-interior'), ['Both angles are between the lines, on the same side.', 'That is the C shape, so they add up to 180°.', '180 − 65 = 115°.']],
        'Mixed parallel lines': 'Co-interior angles' }],
      ['Angles with algebra', 'Write what the angles add up to. Then solve the equation.', angles(120, 60), 'Add the x terms. Add the numbers. Then solve.', {
        'Angles with algebra': ['Angles of 2x° and (x + 30)° make a straight line. What is x?', null, ['They add up to 180°. 2x and x make 3x, so 3x + 30 is 180.', '180 − 30 = 150', '150 ÷ 3 = 50, so x is 50.']] }],
      ['Shape facts', 'Parallelogram: 2 pairs of parallel sides. Trapezium: just 1 pair. Kite: 2 pairs of equal sides, next to each other.', { t: 'poly', name: 'kite' }, 'Diagonals join opposite corners.', {
        'Shape properties': ['Which quadrilateral has exactly 1 pair of parallel sides?', null, ['Parallelograms, rectangles and rhombuses have 2 pairs.', 'A kite has none.', 'The shape with just 1 pair is the trapezium']] }],
      ['Constructions', 'A bisector cuts something in half. Perpendicular means at a right angle. Keep the compass the same width.', { t: 'compass', kind: 'bisector', tilt: 0 }, 'Bisect means cut in half.', {
        'Constructions': ['What do these compass marks make?', { t: 'compass', kind: 'angle', tilt: 0 }, ['The two blue lines make an angle.', 'The red line goes through where the marks cross. It cuts the angle in half.', 'So it is an angle bisector']] }],
    ] },
    'y7-area': { title: 'Area and perimeter', parts: [
      ['Triangles and parallelograms', 'A parallelogram is base × height. A triangle is half of that. Use the straight height, not the slope.', slant('triangle', 10, 6), 'Triangle: base × height ÷ 2.', {
        'Parallelograms': ['What is the area?', slant('parallelogram', 12, 7), ['Base × straight height.', '12 × 7 = 84', 'The area is 84 cm².']],
        'Triangles': ['What is the area?', slant('triangle', 9, 7), ['Base × height: 9 × 7 = 63', 'A triangle is half of that.', '63 ÷ 2 = 31.5 cm².']] }],
      ['Trapeziums', 'Add the two parallel sides. Times by the height. Then halve it.', { t: 'trap', a: 6, b: 10, h: 4 }, '(a + b) × h ÷ 2', {
        'Trapeziums': ['What is the area?', { t: 'trap', a: 5, b: 11, h: 6 }, ['Add the parallel sides. 5 + 11 = 16', 'Times by the height. 16 × 6 = 96', 'Halve it. 96 ÷ 2 = 48 cm².']] }],
      ['Perimeter', 'Add every side. In a parallelogram, opposite sides are equal. In an isosceles triangle, two sides are equal.', { t: 'poly', name: 'parallelogram' }, 'Sketch the shape and label every side.', {
        'Perimeter': ['A parallelogram has sides of 9 cm and 6 cm. What is its perimeter?', null, ['Opposite sides are equal, so there are two of each.', '9 + 6 = 15', '15 × 2 = 30 cm.']] }],
      ['Work backwards', 'Put what you know into the area rule. Then undo each step to find the missing length.', lines('triangle: double, then ÷ base'), 'If the rule halves, double the area first.', {
        'Missing lengths': ['A triangle has an area of 36 cm² and a base of 9 cm. What is its height?', null, ['Area = base × height ÷ 2.', 'Undo the halving. 36 × 2 = 72', '72 ÷ 9 = 8 cm.']] }],
      ['Shapes with a piece cut out', 'Find the area of the whole shape. Find the area of the hole. Take it away.', null, 'Whole − hole.', {
        'Shapes with a piece cut out': ['A rectangle is 12 cm by 9 cm. A triangle with base 8 cm and height 5 cm is cut out. What area is left?', null, ['Rectangle: 12 × 9 = 108', 'Triangle: 8 × 5 ÷ 2 = 20', '108 − 20 = 88 cm².']] }],
      ['Units of area', '1 cm is 10 mm, so 1 cm² is 10 × 10 = 100 mm². In the same way, 1 m² is 100 × 100 = 10,000 cm².', lines('1 cm² is 100 mm²', '1 m² is 10,000 cm²', '1 km² is 1,000,000 m²'), 'Use the length change twice.', {
        'Units of area': ['3 m² = ? cm²', null, ['1 m is 100 cm.', 'So 1 m² is 100 × 100 = 10,000 cm².', '3 × 10,000 = 30,000 cm².']] }],
    ] },
    'y7-prob': { title: 'Probability', parts: [
      ['Words for chance', '0 is impossible and 1 is certain. 0.5 is an even chance. Less than 0.5 is unlikely. More than 0.5 is likely.', { t: 'nline', low: 0, high: 1, parts: 2, at: 1 }, 'Compare it with a half.', {
        'Words for chance': ['An event has a probability of 1/5. How likely is it?', null, ['1/5 is 0.2.', 'It is less than 0.5, but more than 0.', 'So it is unlikely']] }],
      ['Work out a probability', 'Probability = how many you want, over how many there are altogether.', { t: 'bag', parts: ['red', 'red', 'blue', 'green'] }, 'The denominator (bottom) is the total. The numerator (top) is the ones you want.', {
        'Spinners and bags': ['What is the probability the spinner lands on red?', { t: 'spinner', parts: ['red', 'blue', 'red', 'green', 'red', 'blue'] }, ['There are 6 equal parts altogether.', '3 of them are red. That is 3/6.', 'In its simplest form it is 1/2']],
        'Rolling a dice': ['You roll a fair dice. What is the probability of a number less than 3?', null, ['A dice has 6 numbers: 1, 2, 3, 4, 5, 6.', 'Less than 3 means 1 or 2. That is 2 of the 6.', '2/6 in its simplest form is 1/3']] }],
      ['Something not happening', 'All the probabilities add up to 1. So the chance of not happening is 1 take away the chance of happening.', lines('rain: 0.3', 'no rain: 0.7'), 'They always add up to 1.', {
        'Not happening': ['One ball is picked from the bag. What is the probability it is not blue?', { t: 'bag', parts: ['blue', 'red', 'green', 'blue', 'red'] }, ['There are 5 balls. 2 are blue.', 'So 3 are not blue.', 'The probability is 3/5']],
        'Adding to 1': ['A spinner lands on red with probability 0.35, blue 0.2, and otherwise green. What is the probability of green?', null, ['All three add up to 1.', '0.35 + 0.2 = 0.55', '1 − 0.55 = 0.45']] }],
      ['Expected results', 'To see how many times to expect something, multiply the probability by the number of tries.', null, 'It is a good guess, not a promise.', {
        'Expected results': ['The probability of winning a game is 2/5. You play 40 times. How many wins do you expect?', null, ['We want 2/5 of 40.', '1/5 of 40 is 8.', '2 × 8 = 16 wins.']] }],
      ['Results of an experiment', 'If you cannot work out a probability, try it many times. Divide how often it happened by how many tries.', lines('times it happened ÷ tries'), 'More tries give a better estimate.', {
        'Results of an experiment': ['A drawing pin is dropped 50 times. It lands point up 32 times. Estimate the probability of this as a decimal.', null, ['It happened 32 times out of 50.', '32 ÷ 50 is the same as 64 ÷ 100', 'So the estimate is 0.64']] }],
    ] },
    'y7-stats': { title: 'Averages and tables', parts: [
      ['Mode and range', 'The mode is the value you see most often. The range is the biggest take away the smallest.', lines('3, 5, 5, 9', 'mode 5', 'range 9 − 3 = 6'), 'The range tells you how spread out they are.', {
        'Mode': ['What is the mode of 8, 12, 9, 12, 15?', null, ['Look for a number that is there more than once.', '12 is there twice.', 'The mode is 12.']],
        'Range': ['What is the range of 14, −3, 22, 9, 17?', null, ['The biggest is 22. The smallest is −3.', 'Take away the smallest. Two minus signs make a plus.', '22 + 3 = 25']] }],
      ['Median', 'Put the numbers in order. The median is the middle one. With two in the middle, go half way between them.', lines('2, 4, 7, 9, 12', 'median 7'), 'Always put them in order first.', {
        'Median': ['What is the median of 18, 5, 12, 21, 9, 16?', null, ['In order: 5, 9, 12, 16, 18, 21.', '6 numbers, so two are in the middle: 12 and 16.', 'Half way: 28 ÷ 2 = 14']] }],
      ['Mean', 'Add all the numbers. Divide by how many there are. To go back to the total, multiply the mean by how many.', lines('4, 6, 11', '4 + 6 + 11 = 21', '21 ÷ 3 = 7'), 'Total = mean × how many.', {
        'Mean': ['What is the mean of 7, 12, 9, 16, 6?', null, ['Add them. 7 + 12 + 9 + 16 + 6 = 50', 'There are 5 numbers.', '50 ÷ 5 = 10']],
        'Use the mean': ['The mean of 6, 11 and one more number is 10. What is the other number?', null, ['3 numbers with a mean of 10 have a total of 3 × 10 = 30', 'The two we know make 6 + 11 = 17', '30 − 17 = 13']] }],
      ['Averages from a table', 'The table says how many times each number happened. So multiply across each row before you add.', two(['Goals', 'Matches'], ['0', '3'], ['1', '5'], ['2', '2']), 'Each row is goals × matches.', {
        'Mode from a table': ['What is the mode number of goals?', two(['Goals', 'Matches'], [0, 4], [1, 9], [2, 6], [3, 1]), ['Find the biggest number of matches. It is 9.', 'Look across at the goals for that row.', 'Take care, the answer is not 9. The mode is 1 goal.']],
        'Totals from a table': ['How many goals were scored altogether?', two(['Goals', 'Matches'], [1, 6], [2, 5], [3, 2], [4, 1]), ['Multiply across: 1 × 6 = 6, 2 × 5 = 10, 3 × 2 = 6 and 4 × 1 = 4', 'Add them up.', '6 + 10 + 6 + 4 = 26 goals.']],
        'Mean from a table': ['What is the mean number of goals?', two(['Goals', 'Matches'], [0, 2], [1, 4], [2, 3], [3, 1]), ['Goals: 0 × 2 = 0, 1 × 4 = 4, 2 × 3 = 6 and 3 × 1 = 3. The total is 13.', 'Matches: 2 + 4 + 3 + 1 = 10', '13 ÷ 10 = 1.3 goals.']] }],
      ['Pie charts', 'A whole pie chart is 360°. Share 360° between all the people to find the angle for one person.', { t: 'piechart', title: 'Favourite sport', rows: [{ label: 'Tennis', n: 1, d: 4 }, { label: 'Football', n: 1, d: 2 }, { label: 'Cricket', n: 1, d: 4 }] }, 'One person first. Then multiply.', {
        'Pie charts': ['30 people chose a sport. 7 chose tennis. How many degrees is the tennis slice of a pie chart?', null, ['Share the whole pie. 360 ÷ 30 = 12', 'Each person is 12°.', '7 × 12 = 84°']] }],
      ['Outliers', 'An outlier is a value far away from all the others. It can pull the mean up or down.', lines('4, 5, 6, 5, 30', '30 is the outlier'), 'Look for the odd one out.', {
        'Outliers': ['Which number in 23, 26, 71, 24, 22 is an outlier?', null, ['Most of the numbers are between 22 and 26.', 'One is a long way from the rest.', 'The outlier is 71']] }],
    ] },
    // ---- Year 8 ----
    'y8-primes': { title: 'Prime factors and standard form', parts: [
      ['Prime factors', 'Every whole number above 1 is a prime, or is made by multiplying primes. Keep dividing by primes until you reach 1.', lines('60 = 2 × 30', '30 = 2 × 15', '15 = 3 × 5', '60 = 2² × 3 × 5'), 'Try 2, then 3, then 5, then 7.', {
        'Prime factors': ['Write 90 as a product of prime factors', null, ['90 ÷ 2 = 45', '45 ÷ 3 = 15 and 15 ÷ 3 = 5', '5 is prime, so stop. The primes are 2, 3, 3 and 5.', '90 is 2 × 3² × 5']] }],
      ['HCF and LCM', 'The HCF is the biggest number that divides into both. The LCM is the smallest number that both divide into.', lines('12 and 18', 'HCF 6', 'LCM 36'), 'The HCF is small. The LCM is big.', {
        'Highest common factor': ['What is the highest common factor of 24 and 60?', null, ['24 = 2 × 2 × 2 × 3', '60 = 2 × 2 × 3 × 5', 'They share 2, 2 and 3.', '2 × 2 × 3 = 12, so the HCF is 12.']],
        'Lowest common multiple': ['What is the lowest common multiple of 8 and 14?', null, ['Count in the bigger number: 14, 28, 42, 56.', 'Stop when 8 goes in. 8 × 7 = 56', 'The LCM is 56.']],
        'LCM stories': ['One bell rings every 12 minutes and another every 18 minutes. They ring together now. In how many minutes will they next ring together?', null, ['They ring together at a multiple of both. We want the first one, so find the LCM.', 'Count in 18s: 18, 36. Does 12 go into 36? Yes.', '12 × 3 = 36, so it is 36 minutes.']] }],
      ['Standard form', 'Standard form is a number from 1 up to 10, times a power of 10. Big numbers have a positive power.', lines('5,000 = 5 × 1,000', '5,000 = 5 × 10³'), 'Count how many places the digits move.', {
        'Write in standard form': ['Write 47,000 in standard form', null, ['Make a number that is at least 1 and less than 10. That is 4.7.', 'From 4.7 to 47,000 the digits move 4 places.', 'So it is 4.7 × 10^{4}']],
        'Small numbers in standard form': ['Write 0.0035 in standard form', null, ['Make a number that is at least 1 and less than 10. That is 3.5.', '0.0035 is smaller than 1, so the power is negative.', 'The digits move 3 places, so it is 3.5 × 10^{−3}']],
        'Read standard form': ['Write 6.2 × 10³ as an ordinary number', null, ['10³ is 1,000.', 'A positive power makes it bigger. A negative power makes it smaller.', '6.2 × 1,000 = 6,200']] }],
    ] },
    'y8-indices': { title: 'Index laws', parts: [
      ['What powers mean', '2^{4} means 2 × 2 × 2 × 2. The small number tells you how many to multiply.', lines('2^{4} = 2 × 2 × 2 × 2', '2^{4} = 16'), '2^{4} is not 2 × 4.', {
        'Work out powers': ['What is the value of 2^{5}?', null, ['Multiply five 2s: 2 × 2 × 2 × 2 × 2.', '2, 4, 8, 16, 32.', 'So 2^{5} is 32.']],
        'Find the power': ['3^{x} = 81. What is x?', null, ['Keep multiplying by 3 until you reach 81.', '3, 9, 27, 81.', 'That is four 3s, so x is 4.']] }],
      ['Multiply and divide powers', 'When the base is the same: to multiply, add the powers. To divide, take the powers away.', lines('a³ × a² = a^{5}', 'a^{5} ÷ a² = a³'), '× add. ÷ take away.', {
        'Multiply powers': ['Simplify 5^{4} × 5³', null, ['The base is 5 both times, so it stays 5.', 'Add the powers. 4 + 3 = 7', 'The answer is 5^{7}']],
        'Divide powers': ['Simplify a^{8} ÷ a³', null, ['The base is the same.', 'Take the powers away. 8 − 3 = 5', 'The answer is a^{5}']],
        'Mix the laws': ['Simplify x³ × x^{6} ÷ x²', null, ['Multiply first, so add. 3 + 6 = 9', 'Then divide, so take away. 9 − 2 = 7', 'The answer is x^{7}']],
        'Numbers and letters': ['Simplify 5x² × 3x^{4}', null, ['Multiply the numbers. 5 × 3 = 15', 'Add the powers of x. 2 + 4 = 6', 'The answer is 15x^{6}']] }],
      ['A power of a power', '(a²)³ means a² × a² × a². That is a^{6}. So multiply the powers.', lines('(a²)³ = a^{6}'), 'Brackets with a power outside: multiply.', {
        'Power of a power': ['Simplify (y^{4})³', null, ['It is y^{4} three times: y^{4} × y^{4} × y^{4}.', 'Multiply the powers. 4 × 3 = 12', 'The answer is y^{12}']] }],
      ['Negative and fractional powers', 'A negative power means 1 over the number: 5^{−2} is 1/25. A power of 1/2 means square root. 1/3 means cube root.', lines('5^{−1} is 1/5', '9^{1/2} is 3', '8^{1/3} is 2'), 'Negative: 1 over. Fraction: root.', {
        'Negative powers': ['What is the value of 4^{−2}?', null, ['The minus sign means 1 over.', '4² is 4 × 4 = 16', 'The answer is 1/16']],
        'Fractional powers': ['What is the value of 49^{1/2}?', null, ['A power of 1/2 means the square root.', 'What times itself makes 49?', '7 × 7 = 49, so the answer is 7.']] }],
    ] },
    'y8-frac': { title: 'Calculate with fractions and decimals', parts: [
      ['Add and subtract fractions', 'Make the denominators (bottoms) the same. Then add or take away the numerators (tops).', lines('1/2 + 1/3', '3/6 + 2/6 = 5/6'), 'Change the numerator when you change the denominator.', {
        'Add and subtract': ['3/4 − 1/6 = ?', null, ['4 and 6 both go into 12.', '3/4 = 9/12 and 1/6 = 2/12', '9 − 2 = 7, so it is 7/12']] }],
      ['Multiply and divide fractions', 'To multiply: numerators (tops) together, denominators (bottoms) together. To divide: turn the second fraction upside down first.', lines('2/3 ÷ 4/5', '2/3 × 5/4 = 10/12'), 'Keep the first, flip the second, multiply.', {
        'Multiply fractions': ['2/3 × 5/8 = ?', null, ['Numerators: 2 × 5 = 10', 'Denominators: 3 × 8 = 24', '10/24 in its simplest form is 5/12']],
        'Divide fractions': ['2/5 ÷ 3/4 = ?', null, ['Keep 2/5. Turn 3/4 upside down to get 4/3.', 'Now multiply. 2 × 4 = 8 and 5 × 3 = 15', 'The answer is 8/15']],
        'Mixed numbers': ['1 1/2 × 2 2/3 = ?', null, ['Change them to improper (top-heavy) fractions: 3/2 and 8/3.', '3 × 8 = 24 and 2 × 3 = 6', '24/6 is 4, so the answer is 4.']],
        'Two operations': ['1/2 + 2/3 × 3/4 = ?', null, ['Times comes before add.', '2/3 × 3/4 = 6/12. That is a half.', '1/2 + 1/2 = 1']] }],
      ['Fraction stories', 'Work out one step at a time. “Of what is left” means use the new amount.', null, 'Write down what is left after each step.', {
        'Fraction stories': ['A tank holds 60 litres. 1/3 is used. Then 1/4 of what is left is used. How many litres are left now?', null, ['1/3 of 60 is 20. So 60 − 20 = 40 are left.', '1/4 of 40 is 10.', '40 − 10 = 30 litres.']] }],
      ['Multiply and divide decimals', 'To multiply: forget the points, then put the places back. To divide: times both numbers by 10 or 100 first.', lines('0.4 × 0.3 = 0.12', '0.8 ÷ 0.2 = 8 ÷ 2'), 'Count the decimal places in both numbers.', {
        'Multiply decimals': ['3.4 × 0.6 = ?', null, ['Without the points: 34 × 6 = 204', 'There are 2 decimal places altogether.', '204 ÷ 100 = 2.04']],
        'Divide decimals': ['0.36 ÷ 0.04 = ?', null, ['Times both by 100, so they are whole numbers.', 'It is the same as 36 ÷ 4.', '36 ÷ 4 = 9']] }],
      ['Round and estimate', 'The first significant figure is the first digit that is not 0. Look at the next digit. 5 or more rounds up.', lines('0.0472 to 1 significant figure is 0.05', '4,720 to 1 significant figure is 5,000'), 'Zeros at the front do not count.', {
        'Rounding': ['Round 0.03684 to 2 significant figures', null, ['Start at the 3. The first two figures are 3 and 6.', 'The next digit is 8, so round up.', 'The answer is 0.037']],
        'Estimate': ['Estimate 58.3 × 4.12. Round each number to 1 significant figure.', null, ['58.3 is about 60.', '4.12 is about 4.', '60 × 4 = 240']] }],
    ] },
    'y8-brackets': { title: 'Brackets and factorising', parts: [
      ['Double brackets', 'Multiply everything in the first bracket by everything in the second. That makes four terms. Then collect.', box(['x', '3'], ['x', '2'], ['x²', '3x'], ['2x', '6']), 'Four little sums, then tidy up.', {
        'Double brackets': ['Expand and simplify (x + 5)(x + 3)', box(['x', '5'], ['x', '3'], ['x²', '5x'], ['3x', '15']), ['The four terms are x², 5x, 3x and 15.', 'Collect the x terms. 5x and 3x make 8x.', 'The answer is x² + 8x + 15']],
        'Double brackets with negatives': ['Expand and simplify (x − 4)(x + 6)', box(['x', '−4'], ['x', '6'], ['x²', '−4x'], ['6x', '−24']), ['Keep the minus sign with the 4.', 'The x terms are −4x and 6x. Together they make 2x.', '−4 × 6 = −24', 'The answer is x² + 2x − 24']],
        'Square a bracket': ['Expand and simplify (x + 6)²', box(['x', '6'], ['x', '6'], ['x²', '6x'], ['6x', '36']), ['Squared means times itself: (x + 6)(x + 6).', '6x and 6x make 12x. It is not just x² + 36.', 'The answer is x² + 12x + 36']] }],
      ['Factorise', 'Factorising is expanding backwards. Find what goes into every term. Put it outside a bracket.', lines('6x + 9', '3 × 2x and 3 × 3', '3(2x + 3)'), 'Expand your answer to check it.', {
        'Take out a number': ['Factorise 12x − 8', null, ['What is the biggest number that goes into 12 and 8? It is 4.', '12x is 4 × 3x. 8 is 4 × 2.', 'The answer is 4(3x − 2)']],
        'Take out a letter': ['Factorise 6x² + 15x', null, ['3 goes into 6 and 15. x goes into both terms too.', 'So take out 3x. 6x² is 3x × 2x. 15x is 3x × 5.', 'The answer is 3x(2x + 5)']] }],
      ['Factorise quadratics', 'For x² + bx + c, find two numbers that multiply to make c and add to make b.', lines('x² + 5x + 6', '2 × 3 = 6', '2 + 3 = 5', '(x + 2)(x + 3)'), 'Multiply to the end. Add to the middle.', {
        'Factorise quadratics': ['Factorise x² + 3x − 10', null, ['We need two numbers that multiply to −10 and add to 3.', '−10 means one is negative. Try 5 and −2.', '5 × (−2) = −10 and 5 − 2 = 3', 'The answer is (x + 5)(x − 2)']] }],
    ] },
    'y8-equations': { title: 'Equations and inequalities', parts: [
      ['Letters on both sides', 'Take the smaller x term away from both sides. Then it is an ordinary equation.', { t: 'scale2', l: [3, 2], r: [1, 8] }, 'Get all the x on one side, and the numbers on the other.', {
        'Letters on both sides': ['Solve 7x − 5 = 3x + 11. What is x?', null, ['Take 3x from both sides. 4x − 5 is 11.', 'Add 5 to both sides. 4x is 16.', '16 ÷ 4 = 4, so x is 4.']],
        'Equations with brackets': ['Solve 3(x + 4) = x + 20. What is x?', null, ['Expand the bracket. 3x + 12 is x + 20.', 'Take x from both sides. 2x + 12 is 20.', 'Take 12 from both sides. 2x is 8.', '8 ÷ 2 = 4, so x is 4.']],
        'Equations with fractions': ['Solve (2x + 5)/3 = 7. What is x?', null, ['Everything on top is divided by 3. Times both sides by 3. 2x + 5 is 21.', 'Take away 5. 2x is 16.', '16 ÷ 2 = 8, so x is 8.']] }],
      ['Equations from shapes', 'Use what you know about the shape to write an equation. Then solve it.', { t: 'poly', name: 'rectangle' }, 'Half the perimeter is one length and one width.', {
        'Equations from shapes': ['A rectangle is 2x + 3 cm long and x cm wide. Its perimeter is 36 cm. What is x?', null, ['One length and one width make half the perimeter. 36 ÷ 2 = 18', '2x + 3 and x make 3x + 3, so 3x + 3 is 18.', '3x is 15. 15 ÷ 3 = 5, so x is 5.']] }],
      ['Inequalities', '< is less than. > is more than. ≤ and ≥ can be equal too. On a line, an open circle leaves the number out.', { t: 'ineq', at: 3, sign: '≥' }, 'Open circle: < or >. Filled circle: ≤ or ≥.', {
        'Read a number line': ['Which inequality does the number line show?', { t: 'ineq', at: -1, sign: '>' }, ['The circle is at −1. It is open, so −1 is left out.', 'The arrow goes right, to bigger numbers.', 'So it is x > −1']],
        'Solve inequalities': ['Solve 4x + 3 ≤ 23', null, ['Solve it like an equation. Keep the sign.', 'Take 3 from both sides. 4x ≤ 20', 'Divide by 4. x ≤ 5']],
        'Whole number answers': ['What is the biggest whole number that fits 4x < 30?', null, ['30 ÷ 4 = 7.5, so x is less than 7.5.', '8 is too big.', 'The biggest whole number that fits is 7.']] }],
    ] },
    'y8-graphs': { title: 'Straight-line graphs', parts: [
      ['Points on a line', 'The equation tells you y for any x. Put x in and work it out.', two(['x', '0', '1', '2', '3'], ['y = 2x + 1', '1', '3', '5', '7']), 'A point is on the line if it fits the equation.', {
        'Find y': ['On the line y = 4x − 3, what is y when x = −2?', null, ['Put −2 in place of x.', '4 × (−2) = −8', '−8 − 3 = −11, so y is −11.']],
        'Points on a line': ['Which point is on the line y = 3x − 4?', lines('(2, 3)', '(3, 5)', '(1, 1)'), ['Try each x in the equation.', 'x = 2 gives y = 2, not 3. x = 1 gives y = −1, not 1.', 'x = 3 gives 9 − 4 = 5. The point is (3, 5)']] }],
      ['Gradient and y-intercept', 'The gradient is how much y changes when x goes up by 1. The y-intercept is where the line crosses the y-axis.', line(2, 1), 'Up is positive. Down is negative.', {
        'Gradient from a graph': ['What is the gradient of this line?', line(-2, 3), ['Pick a point on the line. Go 1 to the right.', 'Now go up or down to get back to the line. It is down 2.', 'Down is negative, so the gradient is −2.']],
        'Where it crosses': ['Where does this line cross the y-axis?', line(1, -2), ['The y-axis goes up and down the middle.', 'Find where the line cuts through it.', 'It crosses at −2.']],
        'Gradient from two points': ['What is the gradient of the line through (1, 2) and (4, 11)?', null, ['Change in y: 11 − 2 = 9', 'Change in x: 4 − 1 = 3', 'Gradient: 9 ÷ 3 = 3']] }],
      ['y = mx + c', 'In y = mx + c, m is the gradient and c is where the line crosses the y-axis. Parallel lines have the same gradient.', line(2, -1), 'm is the slope. c is the crossing.', {
        'Read the equation': ['What is the gradient of y = 4x − 7?', null, ['The gradient is the number in front of x.', 'The −7 is the y-intercept, where it crosses.', 'The gradient is 4.']],
        'Match graph and equation': ['What is the equation of this line?', line(2, -3), ['It crosses the y-axis at −3, so c is −3.', 'It goes up 2 for every 1 to the right, so m is 2.', 'The equation is y = 2x − 3']],
        'Parallel lines': ['Which line is parallel to y = 3x + 2?', lines('y = 2x + 3', 'y = 3x − 5', 'y = −3x + 2'), ['Parallel lines have the same gradient.', 'The gradient here is 3. It must be 3, not −3.', 'The line is y = 3x − 5']] }],
    ] },
    'y8-percent': { title: 'Percentage change and ratio', parts: [
      ['Increase and decrease', 'Find the percentage of the amount. Add it for an increase. Take it away for a decrease.', lines('10% of 50 = 5', 'up 10%: 55', 'down 10%: 45'), 'Find the change. Then add it or take it away.', {
        'Percentage increase': ['Increase 60 by 35%', null, ['10% is 6, so 30% is 18. 5% is 3.', '18 + 3 = 21', '60 + 21 = 81']],
        'Percentage decrease': ['Decrease 120 by 15%', null, ['10% is 12 and 5% is 6.', '12 + 6 = 18', '120 − 18 = 102']],
        'Multipliers': ['What do you multiply by to decrease by 30%?', null, ['Start with 100%.', '100 − 30 = 70, so 70% is left. For an increase you would add.', '70 ÷ 100 = 0.7']] }],
      ['Find the percentage change', 'Find how much it changed. Divide by the amount you started with. Times by 100.', lines('£50 to £60', 'up £10', '10 ÷ 50 × 100 = 20%'), 'Always divide by the old price.', {
        'Find the percentage change': ['A price changes from £80 to £60. What is the percentage decrease?', null, ['The change is 80 − 60 = 20', 'Divide by the old price. 20 ÷ 80 = 0.25', '0.25 × 100 = 25, so it is 25%.']] }],
      ['Best buys', 'Find the price of one in each pack. The lower price is better value.', lines('Pack A: 4 for 80p', '1 is 20p'), 'Use pence for both.', {
        'Best buys': ['Pack A: 4 rolls for £1.80. Pack B: 6 rolls for £2.52. Which is better value?', null, ['Pack A: 180 ÷ 4 = 45p a roll.', 'Pack B: 252 ÷ 6 = 42p a roll.', '42p is less, so the better value is Pack B']] }],
      ['Share in a ratio', 'Add the parts. Divide to find one part. If you know a difference, divide it by the difference in parts.', { t: 'fraction', n: 3, d: 8, shape: 'bar' }, 'Find one part first.', {
        'Share in a ratio': ['Share £96 in the ratio 3 : 5. How much is the bigger share?', null, ['Add the parts. 3 + 5 = 8', 'One part: 96 ÷ 8 = 12', 'The bigger share: 5 × 12 = 60, so £60.']],
        'Ratio differences': ['Ali and Bea share sweets in the ratio 3 : 7. Bea gets 20 more than Ali. How many sweets are there altogether?', null, ['Bea has 7 − 3 = 4 more parts.', '4 parts are 20 sweets, so one part is 20 ÷ 4 = 5', 'Altogether: 3 + 7 = 10 parts. 10 × 5 = 50']] }],
    ] },
    'y8-transform': { title: 'Transformations', parts: [
      ['Translations', 'A translation slides a shape. Left and right change x. Up and down change y.', { t: 'plane', pts: [[-3, 1, 'P'], [1, 4, 'Q']] }, 'New − old tells you how it moved.', {
        'Translations': ['(−3, 4) is translated to (2, 1). How did it move?', null, ['x goes from −3 to 2. That is 5 right.', 'y goes from 4 to 1. That is 3 down.', 'It moved 5 right, 3 down']] }],
      ['Reflections', 'In the x-axis, the y number changes sign. In the y-axis, the x number changes sign. In y = x, the two numbers swap.', { t: 'plane', pts: [[3, 2, 'P'], [3, -2, 'Q']] }, 'The mirror line is half way between the point and its image.', {
        'Reflections': ['The point (4, −3) is reflected in the y-axis. Where does it land?', dot(4, -3), ['The y-axis goes up and down, so left and right swap.', 'The x number changes sign. 4 becomes −4.', 'It lands at (−4, −3)']],
        'Reflect in y = x': ['The point (−4, 1) is reflected in the line y = x. Where does it land?', dot(-4, 1), ['The line y = x goes up at a slant through (0, 0).', 'Swap the two numbers.', 'It lands at (1, −4)']] }],
      ['Rotations', 'About (0, 0), a half turn changes both signs. For a quarter turn, swap the numbers, then change one sign.', { t: 'plane', pts: [[4, 1, 'P'], [-1, 4, 'Q'], [-4, -1, 'R'], [1, -4, 'S']] }, 'Turn the page to check where it lands.', {
        'Turn by 180°': ['The point (3, −5) is rotated 180° about (0, 0). Where does it land?', dot(3, -5), ['180° is a half turn. It lands on the opposite side.', 'Both signs change.', 'It lands at (−3, 5)']],
        'Turn by 90°': ['The point (2, 5) is rotated 90° clockwise about (0, 0). Where does it land?', dot(2, 5), ['Swap the numbers. That is (5, 2).', 'Clockwise: the new y changes sign. Anticlockwise: the new x does.', 'It lands at (5, −2)']],
        'Name the move': ['What moves shape A onto shape B?', { t: 'plane', shapes: [{ pts: [[1, 2], [4, 2], [1, 5]], label: 'A' }, { pts: [[1, -2], [4, -2], [1, -5]], label: 'B' }] }, ['A slide keeps it the same way up. A turn spins it.', 'Here it is flipped over, and it is the same distance below the x-axis.', 'It is a reflection in the x-axis']] }],
      ['Enlargements', 'The scale factor tells you how many times bigger every length is. The area gets bigger by the scale factor squared.', { t: 'plane', shapes: [{ pts: [[1, 1], [2, 1], [1, 2]], label: 'A' }, { pts: [[3, 3], [6, 3], [3, 6]], label: 'B' }] }, 'Lengths × k. Areas × k².', {
        'Enlargements': ['A shape has an area of 5 cm². It is enlarged by scale factor 3. What is the new area?', null, ['Every length is 3 times as long. For one side, new ÷ old gives the scale factor.', 'The area is 3 × 3 = 9 times as big.', '5 × 9 = 45 cm².']] }],
      ['Congruent and similar shapes', 'Congruent shapes are the same size and shape. Similar shapes have every side multiplied by the same number.', lines('3, 4, 5 and 5, 3, 4 are congruent', '3, 4, 5 and 6, 8, 10 are similar'), 'Divide matching sides to find the scale factor.', {
        'Congruent or similar': ['Triangle A has sides of 4 cm, 6 cm and 7 cm. Triangle B has sides of 8 cm, 12 cm and 14 cm. What are they?', null, ['Divide matching sides. 8 ÷ 4 = 2, 12 ÷ 6 = 2 and 14 ÷ 7 = 2', 'Every side is 2 times as long, but the size is not the same.', 'So the answer is similar but not congruent']],
        'Similar shapes': ['Two rectangles are similar. One is 4 cm by 9 cm. The short side of the other is 12 cm. How long is its long side?', null, ['Use the two short sides. 12 ÷ 4 = 3', 'So every side is 3 times as long.', '9 × 3 = 27 cm.']] }],
    ] },
    'y8-solids': { title: 'Circles, prisms and cylinders', parts: [
      ['Volume of a prism', 'A prism has the same shape all the way through. Volume = area of the end × length. A cuboid is a prism.', { t: 'prism', b: 6, h: 4, l: 10 }, 'Area of the end first.', {
        'Volume of a cuboid': ['What is the volume?', { t: 'cuboid', w: 6, h: 4, d: 5 }, ['Length × width × height.', '6 × 5 = 30', '30 × 4 = 120 cm³.']],
        'Volume of a prism': ['A prism has a cross-section of 18 cm² and is 9 cm long. What is its volume?', null, ['The cross-section is the end.', 'Volume = area of the end × length. To find the length, divide the volume by the area.', '18 × 9 = 162 cm³.']],
        'Triangular prisms': ['What is the volume?', { t: 'prism', b: 6, h: 5, l: 12 }, ['The end is a triangle. 6 × 5 ÷ 2 = 15', 'Times by the length.', '15 × 12 = 180 cm³.']] }],
      ['Volume of a cylinder', 'The end is a circle, with area π × r × r. Volume = πr² × height. “In terms of π” means leave π in the answer.', { t: 'cyl', r: 4, h: 7 }, 'Square the radius first.', {
        'Volume of a cylinder': ['What is the volume, in terms of π?', { t: 'cyl', r: 4, h: 6 }, ['r² is 4 × 4 = 16', 'Times by the height. 16 × 6 = 96', 'The volume is 96π cm³.']],
        'Missing height': ['A cylinder has a volume of 175π cm³ and a radius of 5 cm. What is its height?', null, ['r² is 5 × 5 = 25', 'So 25 × height is 175. The π is on both sides.', '175 ÷ 25 = 7 cm.']] }],
      ['Surface area', 'Surface area is the area of every face added up. A cylinder has 2 circles and one curved side, 2πrh.', { t: 'net', name: 'cuboid' }, 'A cuboid has 3 pairs of matching faces.', {
        'Surface area of a cuboid': ['What is the surface area?', { t: 'cuboid', w: 7, h: 3, d: 4 }, ['Three different faces: 7 × 3 = 21, 7 × 4 = 28 and 3 × 4 = 12', '21 + 28 + 12 = 61', 'There are 2 of each. 61 × 2 = 122 cm².']],
        'Surface area of a cylinder': ['What is the total surface area, in terms of π?', { t: 'cyl', r: 3, h: 7 }, ['Two circles: 2 × 3 × 3 = 18, so 18π.', 'Curved side: 2 × 3 × 7 = 42, so 42π.', '18 + 42 = 60, so it is 60π cm².']],
        'Work back from a cube': ['A cube has a volume of 125 cm³. What is its surface area?', null, ['Find one edge first. 5 × 5 × 5 = 125, so it is 5 cm.', 'One face: 5 × 5 = 25', 'There are 6 faces. 6 × 25 = 150 cm².']] }],
      ['Circles', 'Area = π × radius × radius. Circumference is the distance round the edge. It is π × diameter.', { t: 'circle', give: 'radius', n: 5 }, 'Area uses the radius twice.', {
        'Area of a circle': ['What is the area of this circle, in terms of π?', { t: 'circle', give: 'diameter', n: 12 }, ['The diameter is 12 cm, so the radius is 6 cm.', '6 × 6 = 36', 'The area is 36π cm².']],
        'Circumference': ['What is the circumference of this circle, in terms of π?', { t: 'circle', give: 'radius', n: 7 }, ['The radius is 7 cm. The diameter is twice as long.', '2 × 7 = 14', 'The circumference is 14π cm.']] }],
      ['Faces, edges and vertices', 'A vertex is a corner. Two or more are vertices. A prism has two matching ends. A pyramid goes up to one point.', { t: 'solids', names: ['triangular prism', 'pyramid'] }, 'Count the ends first. Then count what joins them.', {
        'Faces, edges and vertices': ['How many edges does a hexagonal prism have?', null, ['Each end is a hexagon with 6 edges.', '6 more edges join the two ends.', '6 + 6 + 6 = 18']] }],
      ['Units of volume', '1 cm is 10 mm, so 1 cm³ is 10 × 10 × 10 = 1,000 mm³. A litre is 1,000 cm³. 1 m³ is 1,000 litres.', lines('1 cm³ is 1,000 mm³', '1 litre is 1,000 cm³', '1 m³ is 1,000,000 cm³'), 'Use the length change three times.', {
        'Units of volume': ['4 m³ = ? cm³', null, ['1 m is 100 cm.', 'So 1 m³ is 100 × 100 × 100 = 1,000,000 cm³.', '4 × 1,000,000 = 4,000,000 cm³.']] }],
    ] },
    'y8-pythag': { title: 'Pythagoras and two events', parts: [
      ['The longest side', 'In a right-angled triangle, a² + b² = c². c is the longest side. It is opposite the right angle.', right(3, 4, 5, [3, 4]), 'Square, add, square root.', {
        'Find the longest side': ['How long is side x?', right(6, 8, 'x', [6, 8]), ['Square the two short sides. 6² = 36 and 8² = 64', 'Add them. 36 + 64 = 100', '√100 = 10, so x is 10.']],
        'Answers as square roots': ['A right-angled triangle has short sides of 3 cm and 6 cm. How long is the longest side?', null, ['3² = 9 and 6² = 36', '9 + 36 = 45', '45 is not a square number, so leave the root in.', 'It is √45 cm']] }],
      ['A short side', 'If you know the longest side, take away instead of adding.', right(5, 12, 13, [5, 12]), 'Square, take away, square root.', {
        'Find a short side': ['How long is side x?', right('x', 12, 13, [5, 12]), ['13 is the longest side.', '13² = 169 and 12² = 144', '169 − 144 = 25', '√25 = 5, so x is 5.']],
        'Pythagoras stories': ['A ladder 10 m long leans on a wall. Its foot is 6 m from the wall. How high does it reach?', right('x', 6, 10, [8, 6]), ['Draw it. The ladder is the longest side.', '10² − 6² is 100 − 36 = 64', '√64 = 8, so it reaches 8 m.']],
        'Is it right-angled': ['A triangle has sides 7 cm, 9 cm and 12 cm. Is it right-angled?', null, ['Square the two short sides and add. 49 + 81 = 130', 'Square the longest side. 12² = 144', '130 and 144 are different, so the answer is no']] }],
      ['Two coins or two dice', 'List every result. Two coins have 4 results. Two dice have 6 × 6 = 36 results.', two(['', 'H', 'T'], ['H', 'HH', 'HT'], ['T', 'TH', 'TT']), 'HT and TH are different results.', {
        'Two coins or dice': ['You roll two fair dice and add them. What is the probability of 5?', null, ['There are 36 results.', 'These make 5: 1 and 4, 2 and 3, 3 and 2, 4 and 1. That is 4.', '4/36 in its simplest form is 1/9']] }],
      ['Tree diagrams', 'Multiply along the branches. Add when there is more than one way to get what you want.', tree(['2/3', '1/3'], ['1/2', '1/2']), 'Along: times. Down: add.', {
        'Tree diagrams': ['What is the probability of winning both games?', tree(['2/5', '3/5'], ['1/4', '3/4']), ['Go along the win branch, then the next win branch.', 'Multiply. 2 × 1 = 2 and 5 × 4 = 20', '2/20 in its simplest form is 1/10']],
        'Add up branches': ['What is the probability of winning both or losing both?', tree(['1/3', '2/3'], ['1/4', '3/4']), ['Win both: 1/3 × 1/4 = 1/12', 'Lose both: 2/3 × 3/4 = 6/12', 'Add them. The answer is 7/12']] }],
    ] },
    // ---- Year 9 ----
    'y9-surds': { title: 'Surds and standard form', parts: [
      ['Multiply, divide and simplify roots', '√a × √b = √ab. Dividing works the same way. To simplify, look for a square number inside.', lines('√12 = √4 × √3', '√12 = 2√3'), 'Look for 4, 9, 16, 25, 36.', {
        'Multiply roots': ['√3 × √12 = ?', null, ['Multiply inside the root. 3 × 12 = 36', '√36 is 6.', 'The answer is 6.']],
        'Divide roots': ['√50 ÷ √2 = ?', null, ['Divide inside the root. 50 ÷ 2 = 25', '√25 is 5.', 'The answer is 5.']],
        'Simplify roots': ['Simplify √75', null, ['Find the biggest square number that goes into 75. 25 × 3 = 75', '√75 is √25 × √3.', '√25 is 5, so it is 5√3']] }],
      ['Add and subtract roots', 'You can only add roots that match, like letters in algebra: 2√3 + 4√3 = 6√3.', lines('2√3 + 4√3 = 6√3'), 'Simplify first. Then they may match.', {
        'Add and subtract roots': ['Simplify 8√3 − 3√3', null, ['Both are √3, so they match.', '8 − 3 = 5', 'The answer is 5√3']],
        'Simplify, then add': ['Simplify √8 + √18', null, ['√8 is √4 × √2, which is 2√2.', '√18 is √9 × √2, which is 3√2.', '2 + 3 = 5, so it is 5√2']] }],
      ['Brackets and fractions with roots', 'A root times itself loses the root: √5 × √5 = 5. Clearing a root from the bottom is called rationalising the denominator.', lines('6/√3', '6√3/3', '2√3'), 'Times the top and the bottom by the root.', {
        'Brackets with roots': ['Work out (5 + √3)(5 − √3)', box(['5', '√3'], ['5', '−√3'], ['25', '5√3'], ['−5√3', '−3']), ['The four terms are 25, 5√3, −5√3 and −3.', 'The middle two cancel out.', '25 − 3 = 22']],
        'Clear a root from the bottom': ['Rationalise the denominator of 12/√6', null, ['Times the top and the bottom by √6.', 'The bottom becomes 6. The top becomes 12√6.', '12 ÷ 6 = 2, so it is 2√6']] }],
      ['Standard form', 'A number from 1 up to 10, times a power of 10. To multiply, times the numbers and add the powers.', lines('4,000 = 4 × 10³', '0.004 = 4 × 10^{−3}'), 'If the number is 10 or more, move it and add 1 to the power.', {
        'Write in standard form': ['Write 0.00052 in standard form', null, ['Make a number that is at least 1 and less than 10. That is 5.2.', 'It is smaller than 1, so the power is negative.', 'The digits move 4 places, so it is 5.2 × 10^{−4}']],
        'Multiply and divide in standard form': ['Work out (4 × 10^{5}) × (5 × 10³)', null, ['Times the numbers. 4 × 5 = 20', 'Add the powers. 5 + 3 = 8. For ÷ you take them away.', '20 is too big, so make it 2 and add 1 to the power.', 'The answer is 2 × 10^{9}']],
        'Add in standard form': ['Work out 3 × 10^{4} + 6 × 10³', null, ['Make the powers match. 6 × 10³ is 0.6 × 10^{4}.', '3 + 0.6 = 3.6', 'The answer is 3.6 × 10^{4}']] }],
    ] },
    'y9-quad': { title: 'Quadratics', parts: [
      ['Expand double brackets', 'Multiply everything in one bracket by everything in the other. Collect the middle terms.', box(['x', '−3'], ['x', '5'], ['x²', '−3x'], ['5x', '−15']), 'Keep each sign with its number.', {
        'Expand double brackets': ['Expand and simplify (x − 6)(x + 2)', box(['x', '−6'], ['x', '2'], ['x²', '−6x'], ['2x', '−12']), ['The four terms are x², −6x, 2x and −12.', '−6x and 2x make −4x.', 'The answer is x² − 4x − 12']],
        'Expand harder brackets': ['Expand and simplify (2x + 3)(3x − 4)', box(['2x', '3'], ['3x', '−4'], ['6x²', '9x'], ['−8x', '−12']), ['2x × 3x is 6x². 3 × (−4) = −12', 'The middle terms are 9x and −8x. They make x.', 'The answer is 6x² + x − 12']] }],
      ['Factorise', 'Find two numbers that multiply to make the end and add to make the middle.', lines('x² + 7x + 12', '3 × 4 = 12', '3 + 4 = 7', '(x + 3)(x + 4)'), 'End is minus: one is negative. Middle is minus and end is plus: both are.', {
        'Factorise': ['Factorise x² + 9x + 20', null, ['Pairs that make 20: 1 and 20, 2 and 10, 4 and 5.', 'Which pair adds to 9? 4 + 5 = 9', 'The answer is (x + 4)(x + 5)']],
        'Factorise with negatives': ['Factorise x² − 2x − 15', null, ['The numbers multiply to −15 and add to −2.', '3 × (−5) = −15 and 3 − 5 = −2', 'The answer is (x + 3)(x − 5)']],
        'Two squares': ['Factorise x² − 49', null, ['There is no middle term. Both parts are squares.', '49 is 7 × 7. One bracket has + and one has −.', 'The answer is (x + 7)(x − 7)']] }],
      ['Solve quadratics', 'If two things multiply to make 0, one of them must be 0. So factorise, then make each bracket 0.', lines('(x − 2)(x + 5) = 0', 'x = 2 or x = −5'), 'Change the sign of the number in the bracket.', {
        'Solve from brackets': ['What is the bigger solution of (x + 4)(x − 7) = 0?', null, ['x + 4 is 0 when x is −4.', 'x − 7 is 0 when x is 7.', 'The bigger one is 7.']],
        'Solve by factorising': ['Solve x² − 3x − 10 = 0', null, ['Two numbers that multiply to −10 and add to −3 are 2 and −5.', 'So (x + 2)(x − 5) is 0.', 'The answers are x = −2 or x = 5']],
        'Take out a common factor': ['Solve 4x² − 20x = 0. One answer is 0. What is the other?', null, ['4x goes into both terms. So 4x(x − 5) is 0.', '4x is 0 when x is 0. We have that one.', 'x − 5 is 0 when x is 5.']],
        'Find x from x²': ['Solve 3x² + 5 = 80. What is the positive value of x?', null, ['Take away 5. 3x² is 75.', 'Divide by 3. x² is 25.', 'The square root of 25 is 5, so x is 5.']] }],
      ['Quadratics from shapes', 'Area is length × width. Take the area away from both sides, so that one side of the equation is 0. Then factorise.', { t: 'poly', name: 'rectangle' }, 'A length cannot be negative, so throw away that answer.', {
        'Quadratics from shapes': ['A rectangle is x cm wide and (x + 2) cm long. Its area is 35 cm². What is x?', null, ['x(x + 2) is 35, so x² + 2x − 35 is 0.', 'That is (x + 7)(x − 5), so x is −7 or 5.', 'A width cannot be negative, so x is 5.', 'Check: 5 × 7 = 35']] }],
    ] },
    'y9-simul': { title: 'Simultaneous equations', parts: [
      ['Add or take away', 'Two equations, two letters. If a term matches, add or take away the equations so that one letter goes.', eqs('3x + y = 11', 'x + y = 5'), 'Same signs: take away. Different signs: add.', {
        'Matching terms': ['Solve the pair of equations. What is x?', eqs('4x + y = 17', '2x − y = 7'), ['The y terms have different signs, so add the equations.', '4x and 2x make 6x. 17 + 7 = 24', '24 ÷ 6 = 4, so x is 4.', 'To find y, put x back in. 16 + y is 17, so y is 1.']],
        'Sum and difference': ['Two numbers add up to 40. Their difference is 6. What is the bigger number?', eqs('x + y = 40', 'x − y = 6'), ['Write two equations, then add them. The y goes.', '2x is 46.', '46 ÷ 2 = 23, so the bigger number is 23.']] }],
      ['Make a term match', 'If nothing matches, multiply one equation, or both, until one term is the same in each.', eqs('2x + y = 8', '3x + 2y = 13'), 'Multiply every term, on both sides.', {
        'Scale one equation': ['Solve the pair of equations. What is x?', eqs('3x + y = 11', '2x + 3y = 12'), ['Times the first one by 3, so both have 3y. It is 9x + 3y = 33', 'Take the second one away. 7x is 21.', '21 ÷ 7 = 3, so x is 3.']],
        'Scale both equations': ['Solve the pair of equations. What is y?', eqs('2x + 3y = 16', '3x + 2y = 14'), ['Times the first by 3 and the second by 2, so both have 6x.', '6x + 9y is 48, and 6x + 4y is 28.', 'Take away. 5y is 20.', '20 ÷ 5 = 4, so y is 4.']] }],
      ['Substitution', 'If one equation says y = something, put that in place of y in the other equation.', eqs('y = 2x', 'x + y = 12'), 'Put it in brackets when you swap it in.', {
        'Substitution': ['Solve the pair of equations. What is x?', eqs('y = 2x + 1', '3x + y = 16'), ['Put 2x + 1 in place of y. 3x + 2x + 1 is 16.', 'So 5x + 1 is 16, and 5x is 15.', '15 ÷ 5 = 3, so x is 3.']] }],
      ['Word problems', 'Pick a letter for each thing. Write one equation for each fact. Then solve them.', eqs('2p + b = 11', 'p + b = 7'), 'Say what each letter stands for.', {
        'Word problems': ['3 pens and 2 books cost £21. 1 pen and 2 books cost £11. How much is one pen?', eqs('3p + 2b = 21', 'p + 2b = 11'), ['Both have 2 books, so take away. The books go.', '2 pens cost 21 − 11 = 10', '10 ÷ 2 = 5, so one pen is £5.']] }],
    ] },
    'y9-formulae': { title: 'Formulae and inequalities', parts: [
      ['Use a formula', 'Put the numbers in place of the letters. Then work it out, or solve for the letter that is missing.', lines('v = u + at'), 'at means a × t. mc² means only c is squared.', {
        'Use a formula': ['v = u + at. Find v when u = 5, a = 3 and t = 4.', null, ['Swap in the numbers. v is 5 + 3 × 4.', 'Times first. 3 × 4 = 12', '5 + 12 = 17, so v is 17.']] }],
      ['Rearrange a formula', 'To make a letter the subject, get it on its own. Undo each step, just like solving an equation.', lines('v = u + at', 'v − u = at', '(v − u)/a = t'), 'Do the same to both sides.', {
        'Rearrange a formula': ['Make t the subject of v = u + at', null, ['We want t on its own. Take away u. v − u is at.', 'Divide by a.', 'So t = (v − u)/a']],
        'Rearrange with powers and roots': ['Make r the subject of A = πr²', null, ['Divide by π. A/π is r².', 'A square root undoes a square. A square undoes a root.', 'So r = √(A/π)']] }],
      ['Solve inequalities', 'Solve it like an equation and keep the sign. If you multiply or divide by a negative, the sign turns round.', { t: 'ineq', at: 2, sign: '<' }, 'Divide by a negative: turn the sign round.', {
        'Read a number line': ['Which inequality does the number line show?', { t: 'ineq', at: -2, sign: '≥' }, ['The circle is at −2. It is filled, so −2 is in.', 'The arrow goes right, to bigger numbers.', 'So it is x ≥ −2']],
        'Solve inequalities': ['Solve 5x − 4 > 21', null, ['Add 4 to both sides. 5x > 25', 'Divide by 5. It is positive, so the sign stays.', 'x > 5']],
        'Inequalities with negatives': ['Solve 14 − 3x < 2', null, ['Take away 14. −3x < −12', 'Divide by −3 and turn the sign round.', 'x > 4']] }],
      ['Count integers', 'Integers are whole numbers, with negatives and 0. List the ones that fit. ≤ includes the end number. < leaves it out.', lines('−2 < x ≤ 3', '−1, 0, 1, 2, 3'), 'Do not forget 0.', {
        'Count whole numbers': ['How many integers fit −3 ≤ x < 4?', null, ['−3 is in. 4 is out.', 'The list is −3, −2, −1, 0, 1, 2, 3.', 'That is 7 numbers.']] }],
      ['Error intervals', 'A rounded number could have been a little smaller or bigger. Go half a unit each way. The top end is not included.', lines('6.3 to 1 decimal place', '6.25 ≤ x < 6.35'), '≤ at the bottom. < at the top.', {
        'Error intervals': ['A length is 4.7 m, rounded to 1 decimal place. What is the error interval?', null, ['Half of 0.1 is 0.05.', '4.7 − 0.05 = 4.65 and 4.7 + 0.05 = 4.75', 'The interval is 4.65 ≤ x < 4.75']] }],
    ] },
    'y9-graphs': { title: 'Curves and real-life graphs', parts: [
      ['Work out points on a curve', 'Put x into the equation to find y. At the y-axis, x is 0, so y is just the number at the end.', two(['x', '−1', '0', '1', '2'], ['x² + 3', '4', '3', '4', '7']), 'A negative number squared is positive.', {
        'Work out y': ['For y = x² − 3x + 2, what is y when x = −2?', null, ['x² is −2 × (−2) = 4', '−3x is −3 × (−2) = 6', '4 + 6 + 2 = 12, so y is 12.']],
        'Where it crosses the y-axis': ['Where does y = x² + 3x − 4 cross the y-axis?', null, ['On the y-axis, x is 0.', 'So x² and 3x are both 0.', 'Only the end number is left. It is −4.']] }],
      ['Shapes of graphs', 'No power: a straight line. x²: a U shape. −x²: an upside-down U. A number over x: two separate curves.', curve(1, 0, -4), 'Look for x², or x on the bottom.', {
        'Shapes of graphs': ['What shape is the graph of y = 5 − x²?', null, ['There is an x², so it is a U shape of some kind.', 'There is a minus sign in front of the x².', 'So it is an upside-down U']] }],
      ['Read a curve', 'The curve crosses the x-axis where y is 0. The lowest point, at the bottom of the U, is called the turning point.', curve(1, -2, -3, true), 'Crossing at 3 means a bracket of (x − 3).', {
        'Where it crosses the x-axis': ['Where does this graph cross the x-axis?', curve(1, -2, -3, true), ['The x-axis goes across. Find where the curve cuts it.', 'It cuts it on the left at −1 and on the right at 3.', 'So x = −1 or x = 3']],
        'Lowest point': ['What is the turning point of this curve?', curve(1, -4, 5), ['Find the bottom of the U.', 'Go along: it is at 2. Go up: it is at 1.', 'The turning point is (2, 1)']],
        'Match curve and equation': ['What is the equation of this curve?', curve(1, 1, -2, true), ['It crosses the x-axis at −2 and 1.', 'Change the signs to get the brackets: x + 2 and x − 1.', 'The equation is y = (x + 2)(x − 1)']] }],
      ['Journey graphs', 'Time goes along and distance goes up. A flat part is a stop. Steeper means faster. Speed = distance ÷ time.', trip([0, 0], [2, 100], [3, 100], [5, 160]), 'Flat means stopped.', {
        'Read a journey': ['For how many hours did it stop?', trip([0, 0], [2, 90], [5, 90], [7, 150]), ['Look for the flat part of the line.', 'It starts at 2 hours and ends at 5 hours.', '5 − 2 = 3 hours.']],
        'Speed from a graph': ['What was the speed in the last part of the trip?', trip([0, 0], [1, 60], [2, 60], [4, 160]), ['The last part goes from 60 km to 160 km. 160 − 60 = 100', 'It goes from 2 hours to 4 hours. 4 − 2 = 2', '100 ÷ 2 = 50 km per hour.']] }],
    ] },
    'y9-percent': { title: 'Interest and proportion', parts: [
      ['Compound change', 'With compound interest, each year is worked out on the new amount. Multiply again and again.', lines('£100 at 10% a year', 'Year 1: £110', 'Year 2: £121'), 'Up 10% is × 1.1. Down 10% is × 0.9.', {
        'Compound interest': ['£500 earns 10% compound interest a year. How much is there after 2 years?', null, ['Up 10% is × 1.1.', 'Year 1: 500 × 1.1 = 550', 'Year 2: 550 × 1.1 = 605, so £605.']],
        'Losing value': ['A car costs £8,000. It loses 10% of its value each year. What is it worth after 2 years?', null, ['Down 10% is × 0.9.', 'Year 1: 8,000 × 0.9 = 7,200', 'Year 2: 7,200 × 0.9 = 6,480, so £6,480.']],
        'Repeated change multipliers': ['What multiplies an amount that shrinks by 3% a year for 4 years?', null, ['100 − 3 = 97, so one year is × 0.97. To grow you would add: × 1.03.', 'It happens 4 times, so use a power of 4.', 'The answer is × 0.97^{4}']] }],
      ['Reverse percentages', 'To find the price before a change, divide by the multiplier. Do not take the percentage off the new price.', lines('after a 20% rise', 'new price = 120%', 'old price = new ÷ 1.2'), 'Go back by dividing.', {
        'Reverse percentages': ['In a sale, after a 20% cut, a price is £48. What was it before?', null, ['After a 20% cut, 80% is left.', 'So 80% of the old price is £48.', '48 ÷ 0.8 = 60, so it was £60.']] }],
      ['Direct proportion', 'Direct proportion means y = kx, or y = kx². Use the pair you know to find k. Then use k.', lines('x = 2, y = 10', 'k = 10 ÷ 2 = 5'), 'Find k first.', {
        'Direct proportion': ['y is directly proportional to x². When x = 3, y = 45. What is y when x = 5?', null, ['y is k times x². With x = 3, x² is 9.', 'k is 45 ÷ 9 = 5', 'With x = 5, x² is 25. 5 × 25 = 125']] }],
      ['Inverse proportion', 'When one goes up, the other goes down. x × y is always the same.', lines('2 people: 6 days', '4 people: 3 days'), 'Multiply to find the total. Then divide.', {
        'Inverse proportion': ['6 people take 4 days to paint a hall. How many days would 8 people take?', null, ['Find the total work. 6 × 4 = 24 days for one person.', 'More people take less time, so divide.', '24 ÷ 8 = 3 days.']] }],
      ['Simple interest', 'With simple interest you get the same amount every year. Find one year. Then multiply by the number of years.', lines('5% of £200 = £10', '3 years: 3 × £10 = £30'), 'Same amount every year.', {
        'Simple interest': ['£600 earns 4% simple interest a year. How much interest is there after 5 years?', null, ['1% of £600 is £6, so 4% is £24.', 'That is the interest for one year.', '24 × 5 = 120, so it is £120.']] }],
    ] },
    'y9-trig': { title: 'Pythagoras and trigonometry', parts: [
      ['Pythagoras', 'a² + b² = c², where c is the longest side. Add to find the longest side. Take away to find a short one.', right(3, 4, 5, [3, 4]), 'Longest: add. Short: take away.', {
        'Find the longest side': ['How long is side x?', right(9, 12, 'x', [9, 12]), ['9² = 81 and 12² = 144', '81 + 144 = 225', '√225 = 15, so x is 15.']],
        'Find a short side': ['How long is side x?', right('x', 24, 25, [7, 24]), ['25 is the longest side, so take away.', '25² = 625 and 24² = 576', '625 − 576 = 49', '√49 = 7, so x is 7.']],
        'Distance between points': ['How far is it from (1, 2) to (7, 10)?', null, ['Across: 7 − 1 = 6. Up: 10 − 2 = 8', 'These are the short sides of a right-angled triangle.', '36 + 64 = 100', '√100 = 10']] }],
      ['Name the sides', 'The hypotenuse is the longest. The opposite faces the marked angle. The adjacent is next to it.', right(5, 12, 13, [5, 12], 'θ'), 'Find the marked angle first.', {
        'Name the sides': ['Which side is x, seen from the marked angle?', right('x', '', '', [3, 4], 'θ', true), ['Find the marked angle.', 'The longest side is the hypotenuse. x is not that one.', 'x is across from the angle, so it is the opposite']] }],
      ['sin, cos and tan', 'sin = opposite ÷ hypotenuse. cos = adjacent ÷ hypotenuse. tan = opposite ÷ adjacent.', lines('SOH', 'CAH', 'TOA'), 'Say it: SOH CAH TOA.', {
        'Write sin, cos and tan': ['What is tan θ?', right(8, 15, 17, [8, 15], 'θ'), ['TOA: tan = opposite ÷ adjacent.', 'The opposite is 8. The adjacent is 15.', 'So tan θ is 8/15']],
        'Choose sin, cos or tan': ['Which do you use to find x?', right('x', 20, '', [tan(40), 1], '40°'), ['Name the two sides in the question.', 'x is the opposite. 20 is the adjacent.', 'Opposite and adjacent is TOA, so use tan']] }],
      ['Find a side or an angle', 'Write the rule. Put in the numbers. To find the numerator (top), multiply. To find the denominator (bottom), divide.', right('x', '', 10, [tan(30), 1], '30°'), 'Choose, write, swap in, solve.', {
        'Find a side': ['Use sin 40° = 0.64. How long is side x?', right('x', '', 25, [tan(40), 1], '40°'), ['x is the opposite and 25 is the hypotenuse, so use sin.', 'sin 40° is x ÷ 25.', '25 × 0.64 = 16 cm.']],
        'Exact values': ['What is the exact value of tan 45°?', two(['', '0°', '30°', '45°', '60°', '90°'], ['sin', '0', '1/2', '√2/2', '√3/2', '1'], ['cos', '1', '√3/2', '√2/2', '1/2', '0'], ['tan', '0', '√3/3', '1', '√3', '']), ['Think of a right-angled triangle with a 45° angle.', 'Its two short sides are equal, so opposite ÷ adjacent is 1.', 'tan 45° is 1.']],
        'Find an angle': ['What is angle x?', right(8, '', 16, [tan(30), 1], 'x'), ['8 is the opposite and 16 is the hypotenuse, so use sin.', 'sin x is 8/16, which is 1/2.', 'sin 30° is 1/2, so x is 30°.']] }],
    ] },
    'y9-polygons': { title: 'Polygons and circles', parts: [
      ['Interior angles', 'Interior angles are the ones inside. A polygon splits into triangles: 2 fewer than its sides. Each triangle is 180°.', { t: 'ngon', n: 5 }, '(sides − 2) × 180°', {
        'Inside angles add up to': ['What do the interior angles of an octagon add up to?', { t: 'ngon', n: 8 }, ['An octagon has 8 sides.', '8 − 2 = 6 triangles.', '6 × 180 = 1,080°.']],
        'Missing inside angle': ['A pentagon has interior angles of 110°, 95°, 120°, 130° and x. What is x?', null, ['A pentagon adds up to 3 × 180 = 540', '110 + 95 + 120 + 130 = 455', '540 − 455 = 85°.']] }],
      ['Exterior angles', 'Exterior angles are outside. They add up to 360°. An interior angle and its exterior angle make a straight line, 180°.', { t: 'ngon', n: 6 }, 'Go through the exterior angle. It is easier.', {
        'Outside angles': ['What is one exterior angle of a regular octagon?', { t: 'ngon', n: 8 }, ['The exterior angles add up to 360°.', 'There are 8, all equal.', '360 ÷ 8 = 45°.']],
        'One inside angle': ['What is one interior angle of a regular polygon with 12 sides?', null, ['One exterior angle: 360 ÷ 12 = 30', 'Interior and exterior make 180°.', '180 − 30 = 150°.']],
        'How many sides': ['A regular polygon has interior angles of 160°. How many sides does it have?', null, ['Find the exterior angle. 180 − 160 = 20', 'The exterior angles add up to 360°.', '360 ÷ 20 = 18 sides.']] }],
      ['Angles in circles', 'The angle at the centre is twice the angle at the circumference (edge). In a semicircle (half circle), it is 90° at the edge.', circ('edge', 100), 'Look for the diameter, or the centre.', {
        'Angle in a half circle': ['What is angle x?', circ('semi', 55), ['The long side is a diameter, so the angle at the edge is 90°.', 'The angles in the triangle add up to 180°.', '180 − 90 − 55 = 35°.']],
        'Centre and edge angles': ['What is angle x?', circ('edge', 130), ['Both angles stand on the same two points.', 'The one at the edge is half the one at the centre.', '130 ÷ 2 = 65°.']],
        'Angles from the same points': ['What is angle x?', circ('same', 40), ['Both angles are at the edge.', 'They stand on the same two points.', 'So they are equal, and x is 40°.']] }],
      ['Vertices and tangents', 'If all four vertices (corners) are on a circle, opposite angles add up to 180°. A tangent meets the radius at 90°.', circ('cyclic', 80), 'A tangent just touches the circle.', {
        'Corners on a circle': ['What is angle x?', circ('cyclic', 75), ['All four vertices are on the circle.', 'x is opposite 75°, so they add up to 180°.', '180 − 75 = 105°.']],
        'Tangents': ['What is angle x?', circ('tangent', 50), ['The tangent meets the radius at 90°.', 'Now it is a triangle with 90° and 50°.', '180 − 90 − 50 = 40°.']] }],
    ] },
    'y9-solids': { title: 'Spheres, cones and pyramids', parts: [
      ['Cylinders, cones and pyramids', 'A cylinder is πr²h. A cone is one third of that. A pyramid is one third of base area × height.', { t: 'cone', r: 4, h: 9 }, 'Comes to a point? Divide by 3.', {
        'Volume of a cylinder': ['What is the volume, in terms of π?', { t: 'cyl', r: 6, h: 5 }, ['r² is 6 × 6 = 36', '36 × 5 = 180', 'The volume is 180π cm³.']],
        'Volume of a cone': ['What is the volume, in terms of π?', { t: 'cone', r: 6, h: 7 }, ['Work it out as a cylinder. 6 × 6 × 7 = 252', 'A cone is one third of that.', '252 ÷ 3 = 84, so it is 84π cm³.']],
        'Volume of a pyramid': ['What is the volume? The base is a square.', { t: 'pyr', w: 6, h: 10 }, ['Base area: 6 × 6 = 36', 'Times the height: 36 × 10 = 360', '360 ÷ 3 = 120 cm³.']] }],
      ['Spheres', 'Volume of a sphere = 4/3 × πr³. Surface area = 4πr². If you are given the diameter, halve it first.', { t: 'ball', r: 5 }, 'r³ for volume. r² for area.', {
        'Volume of a sphere': ['A sphere has a diameter of 12 cm. What is its volume, in terms of π?', null, ['The radius is half: 6 cm. 6 × 6 × 6 = 216', '216 × 4 = 864', '864 ÷ 3 = 288, so it is 288π cm³.']],
        'Surface area of a sphere': ['What is the surface area, in terms of π?', { t: 'ball', r: 7 }, ['r² is 7 × 7 = 49', '49 × 4 = 196', 'It is 196π cm².']] }],
      ['Surface area of a cone', 'The curved part is π × r × l, where l is the slanted side. For the total, add the circle, πr².', { t: 'cone', r: 3, h: 4, l: 5 }, 'l is the slope. h is straight up.', {
        'Surface area of a cone': ['What is the total surface area, in terms of π?', { t: 'cone', r: 6, h: 8, l: 10 }, ['Curved part: 6 × 10 = 60, so 60π.', 'Circle at the bottom: 6 × 6 = 36, so 36π.', '60 + 36 = 96, so it is 96π cm².']] }],
      ['Joined solids and working backwards', 'For joined solids, find each volume and add. To find a missing length, put in what you know and undo each step.', null, 'If the rule divides by 3, multiply by 3 to go back.', {
        'Joined solids': ['A cylinder has radius 3 cm and height 8 cm, with half a sphere on top. What is the volume, in terms of π?', null, ['Cylinder: 3 × 3 × 8 = 72', 'Whole sphere: 27 × 4 ÷ 3 = 36. Half of it is 18.', '72 + 18 = 90, so it is 90π cm³.']],
        'Work backwards': ['A pyramid has a square base with sides of 6 cm and a volume of 96 cm³. What is its height?', null, ['Undo the third. 96 × 3 = 288', 'The base area is 6 × 6 = 36', '288 ÷ 36 = 8 cm.']] }],
      ['Density', 'Density tells you how heavy each cm³ is. Density = mass ÷ volume. So mass = density × volume.', lines('density = mass ÷ volume', 'mass = density × volume', 'volume = mass ÷ density'), 'g/cm³ means grams for each cm³.', {
        'Density': ['A block has a mass of 270 g and a volume of 60 cm³. What is its density?', null, ['Density is mass ÷ volume.', 'So divide 270 by 60.', '270 ÷ 60 = 4.5 g/cm³.']] }],
    ] },
    'y9-stats': { title: 'Statistics and probability', parts: [
      ['Grouped tables', 'The modal class is the group with the most people. The median group holds the middle person. For the mean, use the middle of each group.', two(['Minutes, x', 'People'], ['0 < x ≤ 10', '4'], ['10 < x ≤ 20', '9'], ['20 < x ≤ 30', '7']), '10 < x ≤ 20 means more than 10, and up to 20. Its middle is 15.', {
        'Modal class': ['Which is the modal class?', two(['Minutes, x', 'People'], ['0 < x ≤ 10', 5], ['10 < x ≤ 20', 11], ['20 < x ≤ 30', 8], ['30 < x ≤ 40', 6]), ['Find the group with the most people.', '11 is the biggest number.', 'The modal class is 10 < x ≤ 20']],
        'Median group': ['Which group holds the median?', two(['Minutes, x', 'People'], ['0 < x ≤ 20', 4], ['20 < x ≤ 40', 7], ['40 < x ≤ 60', 9], ['60 < x ≤ 80', 5]), ['There are 4 + 7 + 9 + 5 = 25 people. The middle one is number 13.', 'Count up: 4, then 4 + 7 = 11, then 11 + 9 = 20', 'Number 13 is in the group 40 < x ≤ 60']],
        'Mean from groups': ['Use the middle of each group. What is the estimated mean?', two(['Minutes, x', 'People'], ['0 < x ≤ 20', 3], ['20 < x ≤ 40', 4], ['40 < x ≤ 60', 3]), ['The middles are 10, 30 and 50.', '10 × 3 = 30, 30 × 4 = 120 and 50 × 3 = 150. The total is 300.', 'There are 10 people. 300 ÷ 10 = 30']] }],
      ['Cumulative graphs', 'The curve counts up everyone so far. For the median, go to half of the people. For the quartiles, go to 1/4 and 3/4.', CUM, 'Go across from the people. Then go down to the marks.', {
        'Read a cumulative graph': ['40 people took a test. How many got more than 40 marks?', CUM, ['Go up from 40 marks to the curve. Then go across. It is at 30.', 'So 30 people got up to 40 marks.', '40 − 30 = 10 people got more.']],
        'Median from a curve': ['40 people took a test. What is the median mark?', CUM, ['Half of 40 is 20 people.', 'Go across from 20 to the curve. Then go down.', 'The median is 30 marks.']],
        'Interquartile range': ['40 people took a test. What is the interquartile range?', CUM, ['1/4 of 40 is 10. Across and down gives 20 marks.', '3/4 of 40 is 30. Across and down gives 40 marks.', '40 − 20 = 20']] }],
      ['Venn diagrams', 'The middle part is for both. Outside the circles is neither. “Art” means the whole Art circle, with the middle part.', { t: 'venn', v: [6, 4, 7, 3], names: ['Art', 'Music'] }, 'Add every number to find the total.', {
        'Venn diagrams': ['One person is picked. What is the probability they like Art?', { t: 'venn', v: [9, 4, 5, 7], names: ['Art', 'Music'] }, ['Add them all. 9 + 4 + 5 + 7 = 25 people.', 'The Art circle has 9 + 4 = 13 people.', 'The probability is 13/25']],
        'Fill a Venn diagram': ['There are 30 people. 18 like tea, 15 like milk and 4 like neither. How many like both?', null, ['30 − 4 = 26 people like at least one.', '18 + 15 = 33. That counts the “both” people twice.', '33 − 26 = 7 like both.']] }],
      ['Tree diagrams', 'Multiply along the branches. Add the ways. If the ball is not put back, the second denominator is 1 smaller.', tree(['3/5', '2/5'], ['2/4', '2/4'], ['3/4', '1/4'], ['red', 'blue']), 'Was it put back? Check first.', {
        'Tree diagrams': ['A bag has 3 red and 2 blue balls. One is taken, put back, and another is taken. What is the probability of two reds?', tree(['3/5', '2/5'], ['3/5', '2/5'], ['3/5', '2/5'], ['red', 'blue']), ['It is put back, so both times it is 3/5 for red.', 'Multiply. 3 × 3 = 9 and 5 × 5 = 25', 'The answer is 9/25']],
        'Not putting it back': ['A bag has 4 red and 3 blue balls. One is taken and kept, and another is taken. What is the probability of two reds?', tree(['4/7', '3/7'], ['3/6', '3/6'], ['4/6', '2/6'], ['red', 'blue']), ['First red: 4/7.', 'Now 3 reds are left out of 6 balls: 3/6.', '4 × 3 = 12 and 7 × 6 = 42', '12/42 in its simplest form is 2/7']] }],
      ['At least one', 'At least one is the opposite of none. Find the chance of none. Take it away from 1.', lines('at least one = 1 − none'), '1 − none.', {
        'At least one': ['The chance of missing the bus is 0.2 on Monday and 0.4 on Tuesday. What is the chance of catching it at least once?', null, ['The opposite is missing it on both days.', '0.2 × 0.4 = 0.08', '1 − 0.08 = 0.92']] }],
      ['Scatter graphs', 'If the points go up from left to right, that is positive correlation. If they go down, it is negative.', { t: 'scatter', x: 'Hours of practice', y: 'Score', pts: [[0.5, 14], [1.4, 27], [2.3, 26], [3.6, 43], [4.5, 42], [5.4, 58], [6.5, 57], [7.3, 70], [8.4, 71], [9.2, 86]] }, 'A line of best fit goes through the middle of the points.', {
        'Scatter graphs': ['Use the line of best fit. What is the value on the y-axis when x is 5?', { t: 'scatter', x: 'Hours of practice', y: 'Score', pts: [[0.5, 14], [1.4, 27], [2.3, 26], [3.6, 43], [4.5, 42], [5.4, 58], [6.5, 57], [7.3, 70], [8.4, 71], [9.2, 86]], line: [8, 10] }, ['Find 5 along the bottom.', 'Go up to the red line. Then go across to the left.', 'It is level with 50, so the answer is 50']] }],
    ] },
  });
}

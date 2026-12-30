// Short Lessons for Years 4 to 6. The parts of a lesson are explained in lessons-1-3.js.
{
  const jump = (from, by, hide) => ({ t: 'jump', from, by, hide }), lines = (...rows) => ({ t: 'lines', rows }), column = (a, op, b) => ({ t: 'column', a, op, b }), bus = (n, d) => ({ t: 'bus', n, d }), box = (top, side, ...cells) => ({ t: 'box', top, side, cells });
  const nline = (low, high, parts, at) => ({ t: 'nline', low, high, parts, at }), degrees = (dot) => ({ t: 'nline', low: -20, high: 20, parts: 8, dot }), angles = (...parts) => ({ t: 'angles', parts }), poly = (name, line) => ({ t: 'poly', name, line }), shape = (name, side) => ({ t: 'shape', name, side });
  const point = (quad, x, y, more) => ({ t: 'coords', quad, pts: [[x, y, 'A']], ...more }), points = (quad, ...pts) => ({ t: 'coords', quad, pts: pts.map(([x, y], i) => [x, y, 'ABCD'[i]]) });
  const ell = (W, H, cw, ch, all = false) => ({ t: 'ell', W, H, cw, ch, all }), units = (w, h, unit, cw, ch, split) => ({ t: 'units', w, h, unit, cw, ch, split });
  const temps = (vals, step, max) => ({ t: 'graph', title: 'Temperature (°C)', labels: ['9 am', '10 am', '11 am', '12 noon', '1 pm', '2 pm'], vals, step, max });
  const table = (title, names, vals) => ({ t: 'table', title, rows: names.map((label, i) => ({ label, v: vals[i] })), step: 5, max: 450 }), pie = (...rows) => ({ t: 'piechart', title: 'Favourite pets', rows: rows.map(([label, n, d]) => ({ label, n, d })) });
  const BUSES = { t: 'grid2', head: ['Stop', 'Bus 1', 'Bus 2', 'Bus 3'], rows: [['Hill Road', '09:10', '09:45', '10:30'], ['Park Lane', '09:21', '09:56', '10:41'], ['Mill Bridge', '09:33', '10:08', '10:53'], ['Station', '09:45', '10:20', '11:05']] };
  const FRUIT = ['Apple', 'Pear', 'Plum', 'Grape'], ICES = ['Mint', 'Lemon', 'Cherry', 'Fudge'];

  window.LESSONS = Object.assign(window.LESSONS || {}, {
    // ---- Year 4 ----
    'y4-round': { title: 'Numbers to 10,000 and below zero', parts: [
      ['What a digit is worth', 'From the right, the places are ones, tens, hundreds, thousands. Each place is worth 10 times the one before.', { t: 'grid2', head: ['Th', 'H', 'T', 'O'], rows: [['3', '5', '8', '2']] }, 'Count the places from the right.', {
        'What a digit is worth': ['What is the 6 worth in 4,627?', { t: 'grid2', head: ['Th', 'H', 'T', 'O'], rows: [['4', '6', '2', '7']] }, ['Name the places: 4 thousands, 6 hundreds, 2 tens, 7 ones.', '6 hundreds is 600.', 'The 6 is worth 600.']],
        '100 or 1,000 more and less': ['What is 100 more than 3,950?', null, ['3,950 has 9 hundreds.', '9 hundreds and 1 more is 10 hundreds. That is a new thousand.', '3,950 + 100 = 4,050']] }],
      ['Compare and order', 'Start with the thousands. If they match, look at the hundreds. Keep going until two digits are different.', lines('4,390 < 4,930'), 'Left to right. The first difference decides.', {
        'Compare numbers': ['Which sign goes in the gap? 6,482 ? 6,428', null, ['The thousands match. The hundreds match.', 'Look at the tens. 8 is more than 2.', '6,482 is bigger, so the sign is >']],
        'Order numbers': ['Which is the smallest?', lines('5,210', '5,021', '5,102'), ['All have 5 thousands.', 'The hundreds are 2, 0 and 1. The smallest is 0.', 'The smallest number is 5,021.']] }],
      ['Rounding', 'Rounding swaps a number for the nearest 10, 100 or 1,000. A digit of 5 or more rounds up. 4 or less rounds down.', { t: 'near', low: 3700, high: 3800, n: 3764 }, 'Look at the digit just to the right.', {
        'Rounding': ['Round 2,650 to the nearest 100', { t: 'near', low: 2600, high: 2700, n: 2650 }, ['It is between 2,600 and 2,700.', 'The next digit is 5. It is exactly half way.', 'Half way rounds up, so the answer is 2,700.']],
        'Rounding puzzles': ['What is the smallest whole number that rounds to 380 (nearest 10)?', { t: 'near', low: 370, high: 380, n: 375 }, ['Half way from 370 to 380 is 375. It rounds up to 380.', 'The biggest would be 384, because 385 rounds up to 390.', 'We want the smallest. 374 rounds down, so it is 375.']] }],
      ['Count in steps, and below zero', 'Find the size of one step. Going down past zero, the numbers turn negative: 2, 1, 0, −1, −2.', jump(4, [-2, -2, -2, -2]), 'Below zero, −5 is lower than −2.', {
        'Count in steps': ['50, 75, 100, 125, ?', jump(50, [25, 25, 25, 25], true), ['From 50 to 75 is 25 more.', 'Check: 100 + 25 = 125', '125 + 25 = 150']],
        'Below zero': ['10, 7, 4, 1, ?', jump(10, [-3, -3, -3, -3], true), ['It goes down by 3 each time.', 'From 1, go down 1 to reach 0. Then 2 more.', '2 below zero is −2.']] }],
      ['Roman numerals', 'I is 1, V is 5, X is 10, L is 50 and C is 100. Add them up. A smaller letter in front takes away.', lines('IV = 4', 'IX = 9', 'XL = 40', 'XC = 90'), 'Small in front: take away. Small after: add.', {
        'Roman numerals': ['What number is XLVII?', null, ['Split it up: XL, V, I, I.', 'X in front of L is 50 − 10 = 40', '40 + 5 + 1 + 1 = 47']] }],
    ] },
    'y4-addsub': { title: 'Column add and subtract', parts: [
      ['Add in columns', 'Line up the digits. Add from the right. When a column makes 10 or more, carry 1 to the next column.', column(476, '+', 158), 'Start with the ones. Do not forget what you carried.', {
        'Three-digit columns': ['548 + 276 = ?', column(548, '+', 276), ['Ones: 8 + 6 = 14. Write 4 and carry 1.', 'Tens: 4 + 7 + 1 = 12. Write 2 and carry 1.', 'Hundreds: 5 + 2 + 1 = 8', 'The answer is 824.']] }],
      ['Subtract in columns', 'Start with the ones. If the top digit is too small, swap one from the next column for 10.', column(532, '−', 217), 'Swap 1 ten for 10 ones, or 1 hundred for 10 tens.', {
        'Four-digit columns': ['4,325 − 1,762 = ?', column(4325, '−', 1762), ['Ones: 5 − 2 = 3', 'Tens: 2 is too small, so swap. 12 − 6 = 6', 'Hundreds: 2 are left, so swap again. 12 − 7 = 5. Thousands: 3 − 1 = 2', 'The answer is 2,563.']],
        'Subtract across zeros': ['6,000 − 2,475 = ?', column(6000, '−', 2475), ['There is nothing to swap from in the zeros.', 'A trick: take 1 from both numbers. The gap stays the same.', '5,999 − 2,474 needs no swaps.', 'The answer is 3,525.']] }],
      ['Stories', '“Altogether” and “more in the box” mean add. “Gives away” and “how many more” mean take away.', null, 'Do the steps in the order of the story.', {
        'Number stories': ['Bear has 3,480 cards. Owl has 1,250 cards. How many more does Bear have?', null, ['How many more means find the gap.', 'So take away the smaller number.', '3,480 − 1,250 = 2,230']],
        'Two-step stories': ['Fox has 2,640 beads and finds 1,320 more. Then Fox gives away 750. How many are left?', null, ['Finds more: 2,640 + 1,320 = 3,960', 'Gives away: 3,960 − 750 = 3,210', 'There are 3,210 left.']] }],
      ['Missing numbers', 'Add and subtract undo each other. If something has been taken away, add it back.', lines('? − 300 = 500', '500 + 300 = 800'), 'If the gap comes after the minus sign, take away to find it.', {
        'Missing numbers': ['5,400 − ? = 3,150', null, ['Something was taken from 5,400 to leave 3,150.', 'The gap between them is 5,400 − 3,150.', '5,400 − 3,150 = 2,250', 'Check: 5,400 − 2,250 = 3,150']] }],
      ['Estimate', 'An estimate is a good guess. Round each number first. Then the sum is easy to do in your head.', lines('498 + 203', '500 + 200 = 700'), 'Use an estimate to check your answer.', {
        'Estimate': ['Estimate 6,120 − 2,890. Round each number to the nearest 1,000.', null, ['6,120 is close to 6,000.', '2,890 is close to 3,000.', '6,000 − 3,000 = 3,000']] }],
    ] },
    'y4-tables': { title: 'Times tables and factors', parts: [
      ['Learn and use the tables', 'Use a fact you know to reach one you do not. 9 lots is 10 lots take away 1 lot.', lines('10 × 7 = 70', '9 × 7 = 63'), 'You can swap the numbers: 7 × 8 = 8 × 7', {
        'Times tables': ['12 × 7 = ?', null, ['12 is 10 and 2.', '10 × 7 = 70 and 2 × 7 = 14', '70 + 14 = 84']],
        'Divide with tables': ['56 ÷ 8 = ?', null, ['How many 8s make 56?', '7 × 8 = 56', 'So 56 ÷ 8 = 7']],
        'Missing numbers': ['? ÷ 6 = 9', null, ['Work backwards. Times undoes divide, and divide undoes times.', '9 × 6 = 54, so the missing number is 54.', 'Check: 54 ÷ 6 = 9']] }],
      ['Three numbers and brackets', 'Do the brackets first. When you only multiply, you can group the numbers any way you like.', lines('(2 × 3) × 5 = 30', '2 × (3 × 5) = 30'), 'Look for a pair that makes 10.', {
        'Group three numbers': ['(2 × 6) × 4 = ?', null, ['Brackets first. 2 × 6 = 12', 'Then multiply by 4.', '12 × 4 = 48']],
        'Multiply three numbers': ['5 × 7 × 2 = ?', null, ['Any order works, so make 10 first.', '5 × 2 = 10', '10 × 7 = 70']],
        'Move the brackets': ['3 × (4 × 5) = (3 × ?) × 5', null, ['Only the brackets have moved.', 'Both sides multiply 3, 4 and 5.', 'The missing number is 4.']],
        'True or false': ['True or false? (2 × 5) × 3 = 2 × (5 × 4)', null, ['Work out the left side. 10 × 3 = 30', 'Work out the right side. 2 × 20 = 40', '30 and 40 are different, so it is false']] }],
      ['Factor pairs', 'A factor pair is two whole numbers that multiply to make a number. 1 and 12, 2 and 6, 3 and 4 all make 12.', { t: 'array', rows: 3, cols: 4 }, 'Start at 1 and try each number in turn.', {
        'Factor pairs': ['3 and what other number make a factor pair of 24?', { t: 'array', rows: 3, cols: 8 }, ['We need 3 × something = 24.', 'Divide to find it. 24 ÷ 3 = 8', '3 × 8 = 24, so the other number is 8.']] }],
      ['Stories with two steps', 'Find the total you need first. Then take away what you already have, or share it out.', null, 'Write down the answer to step 1.', {
        'How many more are needed': ['6 friends need 4 cards each. They already have 15 cards. How many more are needed?', null, ['Find how many they need. 6 × 4 = 24', 'They have 15 already.', '24 − 15 = 9, so 9 more are needed.']],
        'Two-step stories': ['Fox puts 20 red beads and 28 blue beads together. They are shared equally between 6 friends. How many each?', null, ['Together: 20 + 28 = 48', 'Shared between 6: 48 ÷ 6', '48 ÷ 6 = 8, so they get 8 each.']] }],
    ] },
    'y4-mult': { title: 'Multiply and divide', parts: [
      ['Short multiplication', 'Split the number into tens and ones. Multiply each part. Then add.', box(['30', '6'], ['4'], ['120', '24']), 'Times every digit, then add.', {
        'Short multiplication': ['47 × 6 = ?', box(['40', '7'], ['6'], ['240', '42']), ['47 is 40 and 7.', '40 × 6 = 240 and 7 × 6 = 42', '240 + 42 = 282']],
        'Two-step stories': ['Bear has 32 bags with 5 shells in each. 14 shells get lost. How many are left?', null, ['First find them all. 32 × 5 = 160', 'Lost means take away.', '160 − 14 = 146']] }],
      ['What dividing means', '24 ÷ 4 = 6 because 24 dots make 4 rows of 6. The same picture shows 24 ÷ 6 = 4.', { t: 'dots', rows: 4, cols: 6 }, 'Total ÷ rows = how many in each row.', {
        'Divide with dot rows': ['Which division matches this picture?', { t: 'dots', rows: 5, cols: 7 }, ['Count the rows. There are 5.', 'Count one row. There are 7. 5 × 7 = 35 dots.', 'So it is 35 ÷ 5 = 7']],
        'Divide by 2, 5, 10, 6 and 7': ['42 ÷ 7 = ?', null, ['How many 7s make 42?', '6 × 7 = 42', '42 ÷ 7 = 6']],
        'Missing divisors': ['36 ÷ ? = 6', null, ['36 was split into groups, and the answer was 6.', 'Think: 6 × something = 36.', '6 × 6 = 36, so the missing number is 6.']] }],
      ['Fact families', 'Three numbers make four facts: two times facts and two divide facts. The biggest number comes first when you divide.', lines('3 × 5 = 15', '5 × 3 = 15', '15 ÷ 3 = 5', '15 ÷ 5 = 3'), 'Know one fact and you know four.', {
        'Fact families': ['Finish the fact family for 6, 48, 8.', { t: 'eqs', list: ['6 × 8 = 48', '8 × 6 = 48', '48 ÷ 6 = 8', '48 ÷ ? = 6'] }, ['The three numbers are 6, 8 and 48.', 'The last fact has 48 and 6. It needs the other number.', '48 ÷ 8 = 6, so the missing number is 8.']] }],
      ['Dividing with 0 and 1', 'Any number divided by 1 stays the same. 0 divided by any number is 0. You can never divide by 0.', lines('9 ÷ 1 = 9', '0 ÷ 9 = 0'), 'Nothing shared out is still nothing.', {
        'Divide with 0 and 1': ['? ÷ 5 = 0', null, ['A number shared between 5 gives nobody anything.', 'So there was nothing to share.', '0 ÷ 5 = 0, so the missing number is 0.']],
        'Compare divisions': ['Which sign goes in the gap? 0 ÷ 6 ? 6 ÷ 1', null, ['Work out both sides. 0 ÷ 6 = 0 and 6 ÷ 1 = 6', '0 is smaller than 6.', 'The point faces the smaller side, so the sign is <']] }],
      ['Short division', 'Divide one digit at a time from the left. If some is left over, carry it to the next digit.', bus(96, 4), 'Carry what is left to the next digit.', {
        'Short division': ['174 ÷ 6 = ?', bus(174, 6), ['How many 6s in 17? 2, because 2 × 6 = 12. That leaves 5.', 'Carry the 5. The next number is 54.', 'How many 6s in 54? 9', 'The answer is 29.']] }],
      ['Remainders', 'A remainder is what is left when things do not share exactly. It is always smaller than the number you divide by.', { t: 'share', n: 17, by: 5 }, 'Read the story. Do the left overs count?', {
        'Remainders': ['What is the remainder when 47 is divided by 6?', null, ['Find the biggest 6s number that fits. 7 × 6 = 42', 'Take it away. 47 − 42 = 5', 'The remainder is 5.']],
        'Remainder stories': ['30 children go by car. Each car holds 4. How many cars are needed?', null, ['30 ÷ 4 is 7, with 2 left over.', 'For full boxes you would leave the 2 out. But here every child needs a seat.', '7 + 1 = 8, so 8 cars are needed.']] }],
      ['Units of time', 'To go to a smaller unit, multiply. To go to a bigger unit, divide.', lines('1 week = 7 days', '1 day = 24 hours', '1 year = 12 months', '1 hour = 60 minutes'), 'Smaller unit: more of them. Bigger unit: fewer of them.', {
        'Units of time': ['42 days = ? weeks', null, ['1 week is 7 days.', 'Weeks are bigger than days, so divide.', '42 ÷ 7 = 6 weeks.']] }],
    ] },
    'y4-frac': { title: 'Fractions', parts: [
      ['More than one whole', 'A mixed number has whole ones and a fraction, like 1 3/4. As one fraction it is 7/4.', { t: 'pies', n: 7, d: 4 }, '4 quarters make 1 whole. 5 fifths make 1 whole.', {
        'Mixed numbers in pictures': ['How much is blue?', { t: 'pies', n: 8, d: 3 }, ['2 circles are all blue. That is 2 whole ones.', 'The last circle has 2 of 3 parts blue. That is 2/3.', 'Together it is 2 2/3']],
        'Improper and mixed': ['Write 11/4 as a mixed number', { t: 'pies', n: 11, d: 4 }, ['4 quarters make 1 whole, so divide by 4.', '11 ÷ 4 is 2, with 3 left over.', 'It is 2 3/4', 'To go back: 2 × 4 = 8, then 8 + 3 = 11, so 2 3/4 is 11/4.']] }],
      ['Equal fractions', 'Multiply or divide the top and the bottom by the same number. The fraction stays the same size.', { t: 'same', n: 2, d: 3, k: 4 }, 'Same to the top, same to the bottom.', {
        'Equal fractions': ['3/4 = ?/20', { t: 'same', n: 3, d: 4, k: 5 }, ['4 was multiplied by 5 to make 20.', 'Do the same to the top.', '3 × 5 = 15, so 3/4 = 15/20.']] }],
      ['Add and subtract', 'When the bottoms match, add or take away the tops. If you go past one whole, write a mixed number.', { t: 'pies', n: 7, d: 5 }, 'The bottom number does not change.', {
        'Add and subtract': ['4/5 + 3/5 = ?', { t: 'pies', n: 7, d: 5 }, ['Add the tops. 4 + 3 = 7, so it is 7/5.', '5 fifths make 1 whole. That leaves 2 fifths.', '7/5 is 1 2/5']],
        'Subtract from a whole': ['1 − 3/8 = ?', { t: 'fraction', n: 3, d: 8, shape: 'bar' }, ['Write 1 as eighths. 1 = 8/8', '8 − 3 = 5', 'The answer is 5/8']] }],
      ['Fraction of a number', 'Divide by the bottom to find one part. Multiply by the top to find how many you want.', { t: 'share', n: 20, by: 4 }, 'Divide by the bottom. Times by the top.', {
        'Fraction of a number': ['What is 3/7 of 28?', null, ['Find 1/7 first. 28 ÷ 7 = 4', 'We want 3 of them.', '3 × 4 = 12']] }],
    ] },
    'y4-dec': { title: 'Decimals', parts: [
      ['Tenths and hundredths', 'The first place after the point is tenths. The next is hundredths. So 0.3 is 3/10, and 0.27 is 27/100.', { t: 'grid2', head: ['O', '.', 'tenths', 'hundredths'], rows: [['0', '.', '2', '7']] }, 'First place: tenths. Second place: hundredths.', {
        'Tenths as decimals': ['Write 7/10 as a decimal', null, ['7/10 is 7 tenths.', 'Tenths go in the first place after the point.', '7/10 = 0.7']],
        'Fractions as decimals': ['Write 1/4 as a decimal', null, ['Change it to hundredths. 4 × 25 = 100', '1/4 = 25/100', '25 hundredths is 0.25.', 'Learn these: 1/2 = 0.5, 1/4 = 0.25, 3/4 = 0.75']],
        'Read a number line': ['What number is the arrow pointing to?', nline(3, 4, 10, 7), ['From 3 to 4 there are 10 steps, so each step is 0.1.', 'The arrow is 7 steps along.', '3 and 7 tenths is 3.7.']] }],
      ['Times and divide by 10 and 100', 'Times 10 moves every digit 1 place left. Divide by 10 moves them 1 place right. For 100, move 2 places.', { t: 'grid2', head: ['T', 'O', '.', 'tenths'], rows: [['4', '2', '.', '0'], ['0', '4', '.', '2']] }, 'The digits move. The point stays still.', {
        'Divide by 10': ['68 ÷ 10 = ?', null, ['Move each digit 1 place to the right.', '6 tens become 6 ones. 8 ones become 8 tenths.', '68 ÷ 10 = 6.8']],
        'Divide by 10 and 100': 'Divide by 100',
        'Divide by 100': ['7 ÷ 100 = ?', null, ['Move the digit 2 places to the right.', '7 ones become 7 hundredths. Put a 0 in the tenths place.', '7 ÷ 100 = 0.07']],
        'Multiply by 10 and 100': ['3.6 × 100 = ?', null, ['Move each digit 2 places to the left.', '3 ones become 3 hundreds. 6 tenths become 6 tens.', '3.6 × 100 = 360']] }],
      ['Compare and round', 'Compare the whole numbers, then the tenths, then the hundredths. To round to a whole number, look at the tenths.', nline(2, 3, 10, 6), 'More digits does not mean bigger: 0.5 > 0.45', {
        'Compare decimals': ['Which is the biggest?', lines('4.09', '4.7', '4.65'), ['All have 4 ones.', 'The tenths are 0, 7 and 6. The biggest is 7.', 'The biggest number is 4.7.']],
        'Round decimals': ['Round 6.5 to the nearest whole number', { t: 'near', low: 6, high: 7, n: 6.5 }, ['It is between 6 and 7.', 'The tenths digit is 5. It is half way.', 'Half way rounds up, so the answer is 7.']] }],
      ['Add, subtract and money', 'Line up the points, so tenths sit under tenths. Then add or take away as usual.', lines('£3.40 + £1.25 = £4.65'), 'Keep the points in line.', {
        'Pounds and pence': ['£4.75 + £2.50 = ?', null, ['Pounds: 4 + 2 = 6', 'Pence: 75 + 50 = 125. That is £1.25.', '£6 + £1.25 = £7.25']],
        'Missing numbers': ['4.7 + ? = 6.2', jump(4.7, [0.3, 1.2]), ['Count up from 4.7 to 6.2.', '4.7 + 0.3 = 5. Then 5 + 1.2 = 6.2', '0.3 + 1.2 = 1.5, so the missing number is 1.5.']] }],
      ['Change units', 'To change a big unit into a small one, multiply. You need more of the small ones.', lines('1 km is 1,000 m', '1 m is 100 cm', '1 cm is 10 mm'), 'Big to small means multiply.', {
        'Change units': ['2.4 km = ? m', null, ['1 km is 1,000 m.', 'Times by 1,000. The digits move 3 places.', '2.4 × 1,000 = 2,400 m.']] }],
    ] },
    'y4-area': { title: 'Area and perimeter', parts: [
      ['Area is the space inside', 'Area is how many squares cover a shape. For a rectangle, multiply: rows × squares in each row.', { t: 'grid', w: 5, h: 3, cw: 0, ch: 0 }, 'Length × width = area.', {
        'Count squares': ['What is the area?', { t: 'grid', w: 7, h: 4, cw: 0, ch: 0 }, ['There are 4 rows.', 'Each row has 7 squares.', '4 × 7 = 28 squares.']],
        'Area with units': ['What is the area of this rectangle?', units(6, 5, 'cm'), ['It is 6 cm long and 5 cm wide.', '6 × 5 = 30', 'Each square is 1 sq cm, so the area is 30 sq cm.']],
        'Check the unit': ['Bear says the area is 24 cm. What did Bear get wrong?', units(6, 4, 'cm'), ['Check the number. 6 × 4 = 24, so that is right.', 'Check the unit. Area is measured in squares.', 'It should say sq cm, so the mistake is the unit']] }],
      ['Work backwards from the area', 'Area ÷ one side = the other side.', { t: 'side', area: 30, known: 5, unit: 'cm' }, 'Divide the area by the side you know.', {
        'Missing width or length': ['The area is 42 sq cm. How long is the missing side?', { t: 'side', area: 42, known: 6, unit: 'cm' }, ['6 × something = 42.', 'Divide to find it.', '42 ÷ 6 = 7, so the side is 7 cm.']] }],
      ['Perimeter is all the way round', 'Perimeter is the distance round the edge. Add every side. A square has 4 equal sides, so one side is the perimeter ÷ 4.', { t: 'rect', w: 9, h: 4 }, 'Area is inside. Perimeter is round the edge.', {
        'Perimeter': ['What is the perimeter?', { t: 'rect', w: 11, h: 6 }, ['Add one long side and one short side. 11 + 6 = 17', 'There are 2 of each, so double it.', '17 × 2 = 34 cm.']],
        'Perimeter of L shapes': ['What is the perimeter?', ell(10, 8, 6, 3, true), ['Go round and add all 6 sides.', '10 + 8 + 4 + 3 + 6 + 5 = 36', 'The perimeter is 36 cm.']],
        'Missing sides': ['A rectangle has a perimeter of 30 cm. One side is 9 cm. How long is the side next to it?', null, ['Two sides are 9 cm. 9 + 9 = 18', '30 − 18 = 12 is left for the other two. They are equal.', '12 ÷ 2 = 6 cm.']] }],
      ['Area of L shapes', 'Cut the L into two rectangles, A and B. Find each area. Then add.', units(7, 5, 'cm', 3, 2, true), 'Cut it, work out each piece, then add.', {
        'Add Rectangle A and B': ['Add Rectangles A and B. What is the total area?', units(8, 5, 'cm', 3, 2, true), ['A is 5 wide and 5 tall. 5 × 5 = 25', 'B is 3 wide and 3 tall. 3 × 3 = 9', '25 + 9 = 34 sq cm.']],
        'Split an L shape': ['Split this shape into two rectangles. What is its area?', units(7, 4, 'm', 2, 1), ['Draw a line down from the inside corner.', 'Left: 7 − 2 = 5 wide and 4 tall. 5 × 4 = 20', 'Right: 2 wide and 4 − 1 = 3 tall. 2 × 3 = 6', '20 + 6 = 26 sq m.']],
        'Area of L shapes': ['What is the area?', { t: 'grid', w: 7, h: 4, cw: 3, ch: 2 }, ['Think of the full block first. 7 × 4 = 28', 'The missing corner is 3 × 2 = 6', '28 − 6 = 22 squares.']] }],
    ] },
    'y4-angles': { title: 'Angles, shapes and symmetry', parts: [
      ['Kinds of angle', 'A right angle is a square corner, 90°. An acute angle is smaller. An obtuse angle is bigger, but less than a straight line.', { t: 'angle', deg: 90, tilt: 0 }, 'Acute is small and sharp. Obtuse is wide.', {
        'Acute, right and obtuse': ['What kind of angle is this?', { t: 'angle', deg: 125, tilt: 0 }, ['Think of a square corner.', 'This angle opens wider than that.', 'It is less than a straight line, so it is obtuse']],
        'Order angles': ['Which angle is acute?', lines('95°', '40°', '130°'), ['Acute means less than 90°.', '95° and 130° are both more than 90°.', 'The acute angle is 40°.']] }],
      ['Kinds of triangle', 'Equilateral: 3 equal sides. Isosceles: just 2 equal sides. Scalene: no equal sides. Right-angled: one square corner.', poly('isosceles'), 'Small marks on two sides mean they are equal.', {
        'Triangles': ['What kind of triangle is this?', poly('equilateral'), ['Look at the marks. All 3 sides have one.', 'So all 3 sides are equal.', 'It is equilateral']],
        'Shape riddles': ['I have 4 equal sides but no right angles. What am I?', poly('rhombus'), ['4 sides means a quadrilateral.', '4 equal sides could be a square or a rhombus.', 'No right angles, so it is a rhombus']] }],
      ['Shapes with 4 sides', 'Look for right angles, equal sides and parallel sides. Parallel sides never meet.', poly('parallelogram'), 'Trapezium: just 1 pair of parallel sides.', {
        'Quadrilaterals': ['What kind of shape is this?', poly('trapezium'), ['It has 4 sides and no square corners.', 'The top and bottom are parallel. The other two sides are not.', 'Just 1 pair of parallel sides is a trapezium']] }],
      ['Lines of symmetry', 'If you fold a shape on a line of symmetry, both sides match. Some shapes have none. Some have many.', poly('square', 'd'), 'Try folding up and down, side to side, and corner to corner.', {
        'Lines of symmetry': ['How many lines of symmetry?', poly('rectangle'), ['Fold side to side. It matches. That is 1.', 'Fold top to bottom. It matches. That is 2.', 'Fold corner to corner. It does not match.', 'A rectangle has 2 lines.']] }],
    ] },
    'y4-coords': { title: 'Coordinates', parts: [
      ['Read and find a point', 'A point is (along, up). Start at 0. The first number goes along. The second number goes up.', point(1, 5, 3), 'Along the floor, then up the stairs.', {
        'Read a point': ['Where is point A?', point(1, 6, 2), ['Go along the bottom until you are under A. That is 6.', 'Go up to A. That is 2.', 'A is at (6, 2)']],
        'Find a point': ['Which point is at (3, 5)?', points(1, [5, 3], [3, 5], [6, 6], [2, 1]), ['Go along 3.', 'Then go up 5.', 'Take care: (5, 3) is a different place, and that is A.', 'The point at (3, 5) is B']] }],
      ['Move a point', 'Left and right change the first number. Up and down change the second number.', point(1, 2, 2), 'Right and up add. Left and down take away.', {
        'Translations': ['Point A moves 3 left and 4 up. Where is it now?', point(1, 7, 2), ['A starts at (7, 2).', '3 left: 7 − 3 = 4', '4 up: 2 + 4 = 6', 'Now it is at (4, 6)']] }],
      ['Finish a shape', 'Corners of a rectangle line up. Two of them share the same first number. Two share the same second number.', points(1, [1, 2], [5, 2], [5, 6]), 'Line up with the two corners next to it.', {
        'Finish the shape': ['A, B and C are corners of a rectangle. Where is the last corner?', points(1, [2, 1], [7, 1], [7, 4]), ['The last corner is above A, so it is 2 along.', 'It is level with C, so it is 4 up.', 'It is at (2, 4)']] }],
      ['Mirror a point', 'The dashed line is a mirror. The point lands on the other side, just as far from the line.', { t: 'coords', quad: 1, pts: [[3, 5, 'A']], mirror: 4 }, 'Same distance, other side.', {
        'Mirror line': ['Point A is reflected in the dashed line. Where does it land?', { t: 'coords', quad: 1, pts: [[2, 6, 'A']], mirror: 4 }, ['A is 2 squares from the dashed line.', 'Go 2 squares past the line. That is 6 along.', 'It stays just as high, so it lands at (6, 6)']] }],
    ] },
    'y4-sym': { title: 'Charts, graphs and timetables', parts: [
      ['Read a line graph', 'Find the time along the bottom. Go up to the dot. Then go across to read the number.', temps([4, 6, 7, 9, 8, 5], 1, 10), 'Up to the dot, then across.', {
        'Read a line graph': ['What was the temperature at 11 am?', temps([3, 5, 8, 6, 7, 4], 1, 10), ['Find 11 am along the bottom.', 'Go up to the dot.', 'Go across. It is at 8, so it was 8°C.']],
        'Highest point': ['When was it hottest?', temps([2, 5, 6, 9, 7, 4], 1, 10), ['Hottest means the highest dot.', 'Find the highest dot. Go straight down to the time.', 'It was hottest at 12 noon']] }],
      ['How much did it change?', 'Read both dots. Take the smaller number from the bigger one. Going up is a rise. Going down is a fall.', temps([4, 8, 10, 14, 12, 6], 2, 20), 'Read both dots, then take away.', {
        'Changes on a graph': ['How much did the temperature rise from 9 am to 12 noon?', temps([6, 8, 10, 16, 14, 12], 2, 20), ['At 9 am it was 6°C.', 'At 12 noon it was 16°C.', '16 − 6 = 10, so it rose by 10°C.']] }],
      ['Read a timetable', 'Each row is a stop. Each column is one bus. Find where the row and the column meet.', BUSES, 'Stop first, then across to the bus.', {
        'Read a timetable': ['When does Bus 2 get to Mill Bridge?', BUSES, ['Find the row for Mill Bridge.', 'Go across to the column for Bus 2.', 'It gets there at 10:08']],
        'Journey times': ['How many minutes does Bus 1 take from Hill Road to Station?', BUSES, ['Read both times for Bus 1. They are 09:10 and 09:45.', 'Count on from 09:10 to 09:45.', '45 − 10 = 35 minutes.']] }],
      ['Bar charts', 'Go to the top of the bar. Then read across to the numbers. Between two lines, work out the half way number.', { t: 'bars', title: 'Favourite fruit', rows: [{ label: 'Apple', v: 35 }, { label: 'Pear', v: 20 }, { label: 'Plum', v: 45 }, { label: 'Grape', v: 15 }], step: 10, max: 50 }, 'Read the numbers on the side first.', {
        'Read a bar chart': ['How many for Pear?', { t: 'bars', title: 'Favourite fruit', rows: [{ label: 'Apple', v: 35 }, { label: 'Pear', v: 20 }, { label: 'Plum', v: 45 }, { label: 'Grape', v: 15 }], step: 10, max: 50 }, ['Find Pear along the bottom.', 'Go to the top of its bar. Then read across.', 'It is level with 20, so the answer is 20']],
        'Compare bars': ['How many more for Apple than Grape?', { t: 'bars', title: 'Favourite fruit', rows: [{ label: 'Apple', v: 35 }, { label: 'Pear', v: 20 }, { label: 'Plum', v: 45 }, { label: 'Grape', v: 15 }], step: 10, max: 50 }, ['Apple is half way between 30 and 40, so it is 35.', 'Grape is half way between 10 and 20, so it is 15.', '35 − 15 = 20']] }],
      ['12 and 24-hour clocks', 'After 12 noon, the 24-hour clock keeps counting. 1 pm is 13:00. 2 pm is 14:00. Morning hours stay the same.', lines('3:20 pm is 15:20', '3:20 am is 03:20'), 'For pm times, add 12 to the hour.', {
        '24-hour clock': ['What is 19:45 on a 12-hour clock?', null, ['19 is more than 12, so it is pm.', '19 − 12 = 7', 'The time is 7:45 pm']] }],
    ] },
    // ---- Year 5 ----
    'y5-place': { title: 'Numbers to a million', parts: [
      ['What a digit is worth', 'Each place is worth 10 times the place on its right. After thousands come ten thousands and hundred thousands.', { t: 'grid2', head: ['HTh', 'TTh', 'Th', 'H', 'T', 'O'], rows: [['3', '5', '2', '7', '4', '6']] }, 'The comma sits after the thousands.', {
        'What a digit is worth': ['What is the 5 worth in 257,314?', { t: 'grid2', head: ['HTh', 'TTh', 'Th', 'H', 'T', 'O'], rows: [['2', '5', '7', '3', '1', '4']] }, ['Name the places from the right.', '5 is in the ten thousands place.', '5 ten thousands is 50,000.']],
        'Compare numbers': ['Which sign goes in the gap? 472,310 ? 472,130', null, ['Compare from the left. 472 thousand is the same in both.', 'Look at the hundreds. 3 is more than 1.', 'The first number is bigger, so the sign is >']] }],
      ['Count in powers of 10', 'Only one digit changes when you count in 10s, 100s, 1,000s or more. Watch what happens after a 9.', lines('97,000', '98,000', '99,000', '100,000'), 'Find which digit changes.', {
        'Count in powers of 10': ['340,000, 350,000, 360,000, 370,000, ?', null, ['The ten thousands digit goes up by 1 each time.', 'So each step is 10,000.', '370,000 + 10,000 = 380,000']] }],
      ['Rounding', 'Find the place you are rounding to. Look at the next digit on its right. 5 or more rounds up. 4 or less rounds down.', { t: 'near', low: 40000, high: 50000, n: 47200 }, 'Everything after the place becomes 0.', {
        'Rounding': ['Round 34,827 to the nearest 1,000', { t: 'near', low: 34000, high: 35000, n: 34827 }, ['It is between 34,000 and 35,000.', 'The next digit is 8, so round up.', 'The answer is 35,000.']] }],
      ['Below zero', 'Numbers below zero are negative. If it falls, go down the line. If it rises, go up the line.', degrees(-5), 'Stop at zero on the way.', {
        'Below zero': ['It is 3°C. The temperature falls by 9 degrees. What is it now?', degrees(3), ['Fall 3 degrees to get to 0.', 'There are 9 − 3 = 6 degrees still to fall.', '6 below zero is −6.']],
        'Count back past zero': ['11, 5, −1, −7, ?', jump(11, [-6, -6, -6, -6], true), ['It goes down by 6 each time.', 'Below zero, going down makes the number part bigger.', '−7 − 6 = −13']] }],
      ['Roman numerals', 'I 1, V 5, X 10, L 50, C 100, D 500, M 1,000. A smaller letter in front takes away.', lines('XC = 90', 'CD = 400', 'CM = 900'), 'Split it into hundreds, tens and ones.', {
        'Roman numerals': ['What number is CDLXIV?', null, ['Split it up: CD, LX, IV.', 'CD is 400. LX is 60. IV is 4.', '400 + 60 + 4 = 464']] }],
    ] },
    'y5-written': { title: 'Written add and subtract', parts: [
      ['Add in columns', 'Line up the ones. Add each column from the right. Carry 1 when a column makes 10 or more.', column(3685, '+', 2748), 'Line up from the right, even if one number is shorter.', {
        'Five-digit columns': ['36,472 + 25,819 = ?', column(36472, '+', 25819), ['Ones: 2 + 9 = 11. Write 1, carry 1.', 'Tens: 7 + 1 + 1 = 9. Hundreds: 4 + 8 = 12. Write 2, carry 1.', 'Thousands: 6 + 5 + 1 = 12. Write 2, carry 1. Then 3 + 2 + 1 = 6', 'The answer is 62,291.']] }],
      ['Subtract in columns', 'If the top digit is too small, swap 1 from the next column for 10 in this one.', column(7241, '−', 3816), 'Check with an add: answer + what you took away.', {
        'Four-digit columns': ['6,352 − 2,718 = ?', column(6352, '−', 2718), ['Ones: swap a ten. 12 − 8 = 4', 'Tens: 4 − 1 = 3', 'Hundreds: swap a thousand. 13 − 7 = 6. Thousands: 5 − 2 = 3', 'The answer is 3,634.']],
        'Six-digit columns': ['345,200 − 128,150 = ?', column(345200, '−', 128150), ['It is the same method, with more columns.', 'Tens: swap a hundred. 10 − 5 = 5. Hundreds: 1 − 1 = 0', 'Thousands: swap. 15 − 8 = 7. Then 3 − 2 = 1 and 3 − 1 = 2', 'The answer is 217,050.']] }],
      ['Stories', 'Decide what each part of the story does to the number. Then set it out in columns.', null, 'Round first to see if your answer makes sense.', {
        'Number stories': ['Bear has 24,300 cards. Owl has 13,150 cards. How many more does Bear have?', null, ['How many more means find the gap.', 'Round to check: 24,000 − 13,000 = 11,000', '24,300 − 13,150 = 11,150']],
        'Two-step stories': ['Fox has 15,400 beads and finds 12,250 more. Then Fox gives away 8,500. How many are left?', null, ['15,400 + 12,250 = 27,650', '27,650 − 8,500 = 19,150', 'There are 19,150 left.']] }],
      ['Missing numbers', 'Work backwards. Undo an add with a subtract. Undo a subtract with an add.', lines('? − 2,000 = 6,500', '6,500 + 2,000 = 8,500'), 'If the gap comes after the minus sign, subtract.', {
        'Missing numbers': ['? + 14,250 = 40,000', null, ['Something and 14,250 make 40,000.', 'Undo the add with a subtract.', '40,000 − 14,250 = 25,750']] }],
      ['Estimate', 'Round each number first, then add or take away. If your real answer is far from the estimate, check it again.', lines('48,950 + 21,200', '49,000 + 21,000 = 70,000'), 'Round first. Then work it out.', {
        'Estimate': ['Estimate 71,840 − 28,310. Round each number to the nearest 10,000.', null, ['71,840 is close to 70,000.', '28,310 is close to 30,000.', '70,000 − 30,000 = 40,000']] }],
    ] },
    'y5-special': { title: 'Factors, primes, squares and cubes', parts: [
      ['Factors and multiples', 'Factors divide exactly into a number. Multiples are its times table. 3 is a factor of 12, and 24 is a multiple of 12.', { t: 'array', rows: 3, cols: 4 }, 'Factors are few. Multiples go on for ever.', {
        'Factors': ['Which number is a factor of 28?', lines('6', '7', '9'), ['A factor divides exactly, with nothing left over.', '28 does not divide by 6 or 9 exactly.', '4 × 7 = 28, so the factor is 7.']],
        'Multiples': ['Which number is a multiple of 8?', lines('42', '56', '60'), ['Multiples of 8 are 8, 16, 24, 32, 40, 48, 56, 64.', '42 and 60 are not in the list.', '7 × 8 = 56, so the multiple is 56.']],
        'Common factors': ['What is the highest common factor of 18 and 24?', null, ['Factors of 18: 1, 2, 3, 6, 9, 18.', 'Factors of 24: 1, 2, 3, 4, 6, 8, 12, 24.', 'They share 1, 2, 3 and 6. The highest is 6.']] }],
      ['Prime numbers', 'A prime number has just two factors: 1 and itself. 1 is not prime. 2 is the only even prime.', lines('2, 3, 5, 7,', '11, 13, 17, 19'), 'Try dividing by 2, 3, 5 and 7.', {
        'Primes': ['Which number is prime?', lines('21', '27', '29'), ['21 = 3 × 7, so it is not prime.', '27 = 3 × 9, so it is not prime.', 'Nothing but 1 and 29 goes into 29. The prime is 29.']] }],
      ['Squares and cubes', 'A square number is a number times itself. A cube number uses it three times: 2³ is 2 × 2 × 2.', { t: 'array', rows: 5, cols: 5 }, '5² is 5 × 5, not 5 × 2.', {
        'Squares': ['8² = ?', { t: 'array', rows: 8, cols: 8 }, ['The small 2 means times itself.', '8² is 8 × 8.', '8 × 8 = 64']],
        'Cubes': ['3³ = ?', { t: 'cuboid', w: 3, h: 3, d: 3, cubes: true }, ['The small 3 means use it three times: 3 × 3 × 3.', '3 × 3 = 9', '9 × 3 = 27']],
        'Work backwards': ['?² = 81', null, ['What number times itself makes 81?', 'Try 8: 8 × 8 = 64. That is too small.', '9 × 9 = 81, so the number is 9.']],
        'Squares and cubes': ['5² + 2³ = ?', null, ['5² is 5 × 5 = 25', '2³ is 2 × 2 × 2 = 8', '25 + 8 = 33']] }],
    ] },
    'y5-muldiv': { title: 'Written multiply and divide', parts: [
      ['Multiply by one digit', 'Multiply each digit from the right. Carry the tens to the next column.', column(236, '×', 4), 'Add what you carried after you multiply.', {
        'Multiply by one digit': ['347 × 6 = ?', column(347, '×', 6), ['7 × 6 = 42. Write 2, carry 4.', '4 × 6 = 24. Add the 4 to make 28. Write 8, carry 2.', '3 × 6 = 18. Add the 2 to make 20.', 'The answer is 2,082.']] }],
      ['Long multiplication', 'To multiply by a two-digit number, multiply by the ones and by the tens. Then add the two answers.', box(['30', '4'], ['20', '6'], ['600', '80'], ['180', '24']), 'When you multiply by the tens, write a 0 first.', {
        'Long multiplication': ['43 × 27 = ?', column(43, '×', 27), ['By the ones: 43 × 7 = 301', 'By the tens: 43 × 20 = 860', '301 + 860 = 1,161']],
        'Two-step stories': ['Owl has 35 bags with 12 cards in each. 45 cards get lost. How many are left?', null, ['35 × 2 = 70 and 35 × 10 = 350', '70 + 350 = 420 cards.', '420 − 45 = 375']] }],
      ['Short division', 'Divide each digit from the left. Carry what is left over to the next digit.', bus(945, 7), 'Check by multiplying back.', {
        'Short division': ['1,944 ÷ 8 = ?', bus(1944, 8), ['8 into 19 goes 2, with 3 left. Carry the 3.', '8 into 34 goes 4, with 2 left. Carry the 2.', '8 into 24 goes 3.', 'The answer is 243.']],
        'Missing numbers': ['? × 6 = 1,350', null, ['Work backwards. Divide undoes times.', '1,350 ÷ 6. 6 into 13 goes 2, with 1 left. 6 into 15 goes 2, with 3 left. 6 into 30 goes 5.', 'The missing number is 225.']] }],
      ['Remainder stories', 'What is left over can change the answer. Do the extra children need a bus? Is the last box full?', lines('50 ÷ 8 = 6 with 2 left over'), 'Read the question again before you answer.', {
        'Remainder stories': ['206 children go by minibus. Each minibus holds 8. How many minibuses are needed?', null, ['8 × 25 = 200', '206 ÷ 8 is 25 with 6 left over.', 'The 6 children need a minibus too, so 25 + 1 = 26']] }],
    ] },
    'y5-frac': { title: 'Fractions', parts: [
      ['Mixed numbers', '9/4 means 9 quarters. 4 quarters make a whole, so 9/4 is 2 1/4.', { t: 'pies', n: 9, d: 4 }, 'Divide the top by the bottom. What is left stays as a fraction.', {
        'Improper and mixed': ['Write 17/5 as a mixed number', { t: 'pies', n: 17, d: 5 }, ['17 ÷ 5 is 3, with 2 left over.', 'So it is 3 whole ones and 2 fifths: 3 2/5', 'To go back: 3 × 5 + 2 = 17, so 3 2/5 is 17/5.']] }],
      ['Equal fractions and comparing', 'Multiply the top and the bottom by the same number. To compare, make the bottoms the same.', { t: 'same', n: 3, d: 4, k: 2 }, 'Same bottoms? Then just compare the tops.', {
        'Equal fractions': ['3/5 = ?/20', { t: 'same', n: 3, d: 5, k: 4 }, ['5 was multiplied by 4 to make 20.', 'Do the same to the top.', '3 × 4 = 12, so 3/5 = 12/20.']],
        'Compare fractions': ['Which sign goes in the gap? 2/3 ? 7/12', null, ['Make both bottoms 12.', '2/3 = 8/12', '8/12 is bigger than 7/12, so the sign is >']] }],
      ['Add and subtract', 'Make the bottoms the same first. Then add or subtract the tops. Make the answer simpler if you can.', { t: 'same', n: 1, d: 2, k: 3 }, 'Never add the bottoms.', {
        'Add and subtract': ['1/2 + 1/6 = ?', { t: 'same', n: 1, d: 2, k: 3 }, ['Make both bottoms 6. 1/2 = 3/6', '3/6 + 1/6 = 4/6', 'Divide the top and the bottom by 2.', '4/6 is 2/3']],
        'Add and subtract past 1': ['2/3 + 5/6 = ?', null, ['Make both bottoms 6. 2/3 = 4/6', '4/6 + 5/6 = 9/6', '9/6 is 1 whole and 3/6. 3/6 is the same as 1/2.', 'The answer is 1 1/2']] }],
      ['Multiply by a whole number', 'Multiply the top. The bottom stays the same. For a mixed number, multiply the whole part and the fraction part.', { t: 'pies', n: 6, d: 5 }, '3 lots of 2/5 is 6/5.', {
        'Multiply by a whole number': ['2/7 × 3 = ?', null, ['3 lots of 2 sevenths.', '2 × 3 = 6', 'The answer is 6/7']],
        'Multiply mixed numbers': ['2 1/3 × 4 = ?', null, ['Whole part: 2 × 4 = 8', 'Fraction part: 1/3 × 4 = 4/3. That is 1 1/3.', '8 and 1 1/3 make 9 1/3']] }],
      ['Fraction of a number', 'Divide by the bottom to find one part. Then multiply by the top.', { t: 'share', n: 24, by: 6 }, 'Divide by the bottom. Times by the top.', {
        'Fraction of a number': ['What is 5/8 of 72?', null, ['Find 1/8 first. 72 ÷ 8 = 9', 'We want 5 of them.', '5 × 9 = 45']] }],
    ] },
    'y5-percent': { title: 'Decimals and percentages', parts: [
      ['Places after the point', 'After the point come tenths, hundredths and thousandths. 0.375 is 375/1000.', { t: 'grid2', head: ['O', '.', 't', 'h', 'th'], rows: [['0', '.', '3', '7', '5']] }, 'Three places means thousandths.', {
        'Thousandths': ['Write 64/1000 as a decimal', null, ['Thousandths use 3 places after the point.', '64 has only 2 digits, so put a 0 in front: 064.', '64/1000 = 0.064']] }],
      ['Compare, order and round', 'Compare the ones, then tenths, then hundredths. To round, look at the next digit. 5 or more rounds up.', { t: 'near', low: 4.3, high: 4.4, n: 4.37 }, 'Write 0s at the end to make them the same length.', {
        'Compare decimals': ['Which is the smallest?', lines('3.4', '3.38', '3.45'), ['Give them all 2 places: 3.40, 3.38, 3.45.', 'The tenths are 4, 3 and 4. The smallest is 3.', 'The smallest number is 3.38.']],
        'Order decimals': ['Which is the biggest?', lines('1.507', '1.57', '1.075'), ['Give them all 3 places: 1.507, 1.570, 1.075.', '1.507 and 1.570 both have 5 tenths. Look at the hundredths: 0 and 7.', 'The biggest number is 1.57.']],
        'Round decimals': ['Round 7.46 to the nearest tenth', { t: 'near', low: 7.4, high: 7.5, n: 7.46 }, ['It is between 7.4 and 7.5.', 'The hundredths digit is 6, so round up.', 'The answer is 7.5.']] }],
      ['Times and divide by 10, 100, 1,000', 'Times moves the digits left. Divide moves them right. 10 is 1 place, 100 is 2 places, 1,000 is 3 places.', { t: 'grid2', head: ['H', 'T', 'O', '.', 't', 'h'], rows: [['0', '0', '3', '.', '4', '5'], ['3', '4', '5', '.', '0', '0']] }, 'Count the zeros. That is how many places to move.', {
        'Multiply and divide by 10 and 100': ['4.7 × 100 = ?', null, ['100 has 2 zeros, so move 2 places left.', '4 ones become 4 hundreds. 7 tenths become 7 tens.', '4.7 × 100 = 470']],
        'Multiply and divide by 10, 100, 1,000': ['85 ÷ 1,000 = ?', null, ['1,000 has 3 zeros, so move 3 places right.', 'Fill the empty places with 0.', '85 ÷ 1,000 = 0.085']],
        'Which power of 10': ['3.8 × ? = 3800', null, ['The digits moved left.', 'The 3 was in the ones. Now it is in the thousands. That is 3 places.', '3 places means 1,000.']] }],
      ['Add and subtract decimals', 'Line up the points. Put 0s at the end so both have the same number of places.', lines('5.60 + 2.35 = 7.95'), 'Point under point.', {
        'Add and subtract decimals': ['7.2 − 3.8 = ?', jump(7.2, [-3, -0.8], true), ['Take away 3 first. 7.2 − 3 = 4.2', 'Then take away 0.8.', '4.2 − 0.8 = 3.4']],
        'Make 1': ['0.37 + ? = 1', null, ['Think of 1 as 100 hundredths. We have 37.', '100 − 37 = 63', '63 hundredths is 0.63.']],
        'Missing decimals': ['? − 2.35 = 4.4', null, ['Work backwards. Add back what was taken away.', '4.40 + 2.35 = 6.75', 'The missing number is 6.75.']] }],
      ['Fractions, decimals and percentages', 'Percent means out of 100. So 45% is 45/100, which is 0.45.', lines('1/2 = 0.5 = 50%', '1/4 = 0.25 = 25%', '1/10 = 0.1 = 10%', '1/5 = 0.2 = 20%'), 'Make the bottom 100 to find the percentage.', {
        'Fractions to percentages': ['Write 3/5 as a percentage', null, ['Make the bottom 100. 5 × 20 = 100', 'Do the same to the top. 3 × 20 = 60', '60/100 is 60%']],
        'Decimals and percentages': ['Write 0.07 as a percentage', null, ['0.07 is 7 hundredths.', 'Percent means hundredths.', 'So it is 7%', 'To go back, divide by 100: 7% is 0.07']] }],
      ['Percentage of an amount', '50% is a half. 25% is a quarter. 10% is a tenth. Build the others from these.', lines('10% of 80 = 8', '20% of 80 = 16', '5% of 80 = 4'), 'Find 10% first. Divide by 10.', {
        'Percentage of an amount': ['What is 20% of 60?', null, ['Find 10% first. 60 ÷ 10 = 6', '20% is two lots of 10%.', '2 × 6 = 12']],
        'Money off': ['A coat costs £80. It has 25% off. What is the new price?', null, ['25% is a quarter. 80 ÷ 4 = 20', '£20 comes off the price.', '80 − 20 = 60, so it costs £60.']] }],
      ['Decimals as fractions', 'Look at the place of the last digit. Tenths go over 10, hundredths over 100 and thousandths over 1,000.', lines('0.7 = 7/10', '0.71 = 71/100', '0.713 = 713/1000'), 'Count the digits after the point.', {
        'Decimals as fractions': ['Write 0.39 as a fraction', null, ['There are 2 digits after the point.', 'The last digit is in the hundredths.', '39 hundredths is 39/100']] }],
    ] },
    'y5-area': { title: 'Area, perimeter and volume', parts: [
      ['Area and perimeter', 'Area is the space inside: length × width. Perimeter is the distance round the edge: add all the sides.', { t: 'rect', w: 9, h: 5 }, 'Area is in cm². Perimeter is in cm.', {
        'Area': ['What is the area?', { t: 'rect', w: 12, h: 5 }, ['Area = length × width.', '12 × 5 = 60', 'The area is 60 cm².']],
        'Perimeter': ['What is the perimeter?', { t: 'rect', w: 10, h: 7 }, ['Add one long and one short side. 10 + 7 = 17', 'Double it, because there are 2 of each.', '17 × 2 = 34 cm.']],
        'Missing sides': ['A square has an area of 49 cm². What is its perimeter?', null, ['Find the side first. 7 × 7 = 49, so it is 7 cm.', 'A square has 4 equal sides.', '4 × 7 = 28 cm.']] }],
      ['L shapes', 'Find the missing sides first. For area, cut it into two rectangles and add. For perimeter, add all 6 sides.', ell(9, 8, 4, 3), 'Opposite sides must match in total.', {
        'Perimeter of L shapes': ['What is the perimeter?', ell(9, 8, 5, 3), ['The short top is 9 − 5 = 4. The right side is 8 − 3 = 5.', 'Now add all 6 sides.', '9 + 8 + 4 + 3 + 5 + 5 = 34 cm.']],
        'Area of L shapes': ['What is the area?', ell(8, 7, 5, 3), ['Cut it into two rectangles.', 'Left: 8 − 5 = 3 wide and 7 tall. 3 × 7 = 21', 'Right: 5 wide and 7 − 3 = 4 tall. 5 × 4 = 20', '21 + 20 = 41 cm².']] }],
      ['Volume', 'Volume is how much space a solid fills. Count the cubes in one layer. Then multiply by the number of layers.', { t: 'cuboid', w: 3, h: 2, d: 2, cubes: true }, 'One layer first. Then times the layers.', {
        'Count cubes': ['How many cubes make this block?', { t: 'cuboid', w: 4, h: 3, d: 2, cubes: true }, ['One layer is 4 long and 2 deep. 4 × 2 = 8', 'There are 3 layers.', '8 × 3 = 24 cubes.']] }],
      ['Change units', 'To a smaller unit, multiply. To a bigger unit, divide.', lines('1 km = 1,000 m', '1 m = 100 cm', '1 kg = 1,000 g', '1 l = 1,000 ml'), 'Kilo means a thousand.', {
        'Change units': ['2.4 km = ? m', null, ['1 km is 1,000 m.', 'Metres are smaller, so multiply.', '2.4 × 1,000 = 2,400']],
        'Metric and imperial': ['1 inch is about 2.5 cm. About how many cm are 6 inches?', null, ['Inches, pounds, pints and miles are older units.', '1 inch is about 2.5 cm, so we want 6 lots.', '6 × 2.5 = 15 cm.']] }],
      ['Units of time', '1 minute is 60 seconds. 1 hour is 60 minutes. 1 day is 24 hours. 1 week is 7 days. 1 year is 12 months.', lines('1 hour is 60 minutes', '1 day is 24 hours'), 'Time does not go up in 100s.', {
        'Units of time': ['3 hours 15 minutes = ? minutes', null, ['1 hour is 60 minutes.', '3 × 60 = 180', '180 + 15 = 195 minutes.']] }],
    ] },
    'y5-angles': { title: 'Angles, polygons and nets', parts: [
      ['Name and measure angles', 'Acute is less than 90°. A right angle is 90°. Obtuse is between 90° and 180°. Reflex is more than 180°.', { t: 'angle', deg: 230, tilt: 0 }, 'Say what kind it is before you measure it.', {
        'Name angles': ['What kind of angle is this?', { t: 'angle', deg: 250, tilt: 30 }, ['A straight line is 180°.', 'This angle has gone further than a straight line.', 'So it is reflex']],
        'Use a protractor': ['How many degrees is this angle?', { t: 'protractor', deg: 65 }, ['Start at 0 on the right.', 'Follow the numbers round to the red line.', 'It is half way from 60 to 70, so it is 65°.']],
        'Right angles in degrees': ['How many degrees are in 2 right angles?', angles(90, 90), ['One right angle is 90°.', '2 × 90 = 180', '2 right angles make a straight line, 180°.']] }],
      ['Find missing angles', 'Angles on a straight line add up to 180°. Angles all the way round a point add up to 360°.', angles(110, 70), 'Line 180°. Full turn 360°.', {
        'Angles on a line': ['What is the missing angle?', angles(65, 115), ['Angles on a line add up to 180°.', 'Take away the one you know.', '180 − 65 = 115°.']],
        'Angles around a point': ['What is the missing angle?', angles(90, 120, 150), ['Angles round a point add up to 360°.', 'Add the ones you know. 90 + 120 = 210', '360 − 210 = 150°.']] }],
      ['Regular polygons', 'A regular polygon has equal sides and equal angles. For its perimeter, multiply one side by the number of sides.', shape('hexagon', '4 cm'), 'Regular means everything is equal.', {
        'Regular polygons': ['This is a regular polygon. What is its perimeter?', shape('octagon', '6 cm'), ['Count the sides. An octagon has 8.', 'Every side is 6 cm.', '8 × 6 = 48 cm.']] }],
      ['Nets', 'A net is a flat shape that folds up to make a solid. Look at the shapes in it.', { t: 'net', name: 'cube' }, 'Count each kind of face.', {
        'Nets': ['Which solid does this net fold into?', { t: 'net', name: 'triangular prism' }, ['It has 2 triangles. They are the ends.', 'It has 3 rectangles between them.', 'That makes a triangular prism']] }],
    ] },
    'y5-moves': { title: 'Read, slide and reflect points', parts: [
      ['All four parts of the grid', 'The first number goes along: right is plus, left is minus. The second goes up or down: up is plus, down is minus.', point(4, -3, 2), 'Along first, then up or down.', {
        'Read a point': ['Where is point A?', point(4, -4, 3), ['Start at the middle, 0.', 'Go left 4. That is −4.', 'Go up 3. A is at (−4, 3)']] }],
      ['Slide a point', 'Sliding is called translation. Left and right change the first number. Up and down change the second.', point(1, 3, 3), 'Right and up add. Left and down take away.', {
        'Slide a point': ['Point A moves 4 right and 2 down. Where is it now?', point(1, 1, 6), ['A starts at (1, 6).', '4 right: 1 + 4 = 5', '2 down: 6 − 2 = 4', 'Now it is at (5, 4)']] }],
      ['Reflect in a line', 'A mirror line sends a point the same distance to the other side.', point(1, 2, 5, { mirror: 4 }), 'In the y-axis, left and right swap. In the x-axis, up and down swap.', {
        'Mirror line': ['Point A is reflected in the dashed line. Where does it land?', point(1, 1, 3, { mirror: 4 }), ['A is 3 squares from the dashed line.', 'Go 3 squares past the line. 4 + 3 = 7', 'The height stays the same. It lands at (7, 3)']],
        'Reflect in an axis': ['Point A is reflected in the y-axis. Where does it land?', point(4, 3, 2), ['The y-axis goes up and down. It is the mirror.', 'A is 3 to the right, so it lands 3 to the left.', 'The height stays the same. It lands at (−3, 2)']] }],
    ] },
    'y5-data': { title: 'Graphs, tables and timetables', parts: [
      ['Line graphs', 'Go up from the time to the dot. Then go across to the number. Check what each step up the side is worth.', temps([6, 10, 12, 18, 16, 8], 2, 20), 'Check the scale first.', {
        'Read a line graph': ['What was the temperature at 1 pm?', temps([8, 12, 14, 18, 16, 10], 2, 20), ['The numbers go up in 2s.', 'Find 1 pm. Go up to the dot, then across.', 'It was 16°C.']],
        'Changes on a graph': ['How much did the temperature fall from 12 noon to 2 pm?', temps([8, 12, 14, 18, 16, 6], 2, 20), ['At 12 noon it was 18°C.', 'At 2 pm it was 6°C.', '18 − 6 = 12, so it fell by 12°C.']] }],
      ['Tables', 'Find the right rows. Write the numbers down. Then add for a total, or take away to compare.', table('Favourite fruit', FRUIT, [120, 85, 240, 165]), 'How many more means take away.', {
        'Compare in a table': ['How many more for Plum than Pear?', table('Favourite fruit', FRUIT, [120, 95, 240, 165]), ['Plum is 240. Pear is 95.', 'How many more means take away.', '240 − 95 = 145']],
        'Total from a table': ['How many altogether?', table('Ice creams sold', ICES, [150, 85, 250, 115]), ['Look for pairs that are easy to add.', '150 + 250 = 400 and 85 + 115 = 200', '400 + 200 = 600']] }],
      ['Timetables', 'Each row is a stop. Each column is one bus. To find how long a trip takes, count on from the first time.', BUSES, 'Count on to the next hour first.', {
        'Read a timetable': ['When does Bus 3 get to Park Lane?', BUSES, ['Find the row for Park Lane.', 'Go across to Bus 3.', 'It gets there at 10:41']],
        'Journey times': ['How many minutes does Bus 2 take from Hill Road to Mill Bridge?', BUSES, ['Bus 2 leaves Hill Road at 09:45. It gets to Mill Bridge at 10:08.', '09:45 to 10:00 is 15 minutes. Then 8 more.', '15 + 8 = 23 minutes.']],
        'Plan a journey': ['You must be at Station by 10:30. What is the latest you can leave Hill Road?', BUSES, ['Look along the Station row for times before 10:30.', 'Bus 1 gets there at 09:45. Bus 2 gets there at 10:20. Bus 3 is too late.', 'Bus 2 is the latest. It leaves Hill Road at 09:45']] }],
    ] },
    // ---- Year 6 ----
    'y6-place': { title: 'Numbers to 10 million, and negatives', parts: [
      ['What a digit is worth', 'The places go ones, tens, hundreds, thousands, ten thousands, hundred thousands, millions.', { t: 'grid2', head: ['M', 'HTh', 'TTh', 'Th', 'H', 'T', 'O'], rows: [['4', '6', '2', '8', '1', '5', '3']] }, 'The first comma is thousands. The next is millions.', {
        'What a digit is worth': ['What is the 6 worth in 2,614,385?', { t: 'grid2', head: ['M', 'HTh', 'TTh', 'Th', 'H', 'T', 'O'], rows: [['2', '6', '1', '4', '3', '8', '5']] }, ['2 is the millions. 6 is next to it.', 'That is the hundred thousands place.', 'The 6 is worth 600,000.']],
        'Compare numbers': ['Which sign goes in the gap? 3,452,100 ? 3,425,900', null, ['Compare from the left. 3 million and 4 hundred thousand match.', 'Ten thousands: 5 is more than 2.', 'The first number is bigger, so the sign is >']],
        'Order numbers': ['Which is the smallest?', lines('5,310,000', '5,130,000', '5,301,000'), ['All have 5 million.', 'The hundred thousands are 3, 1 and 3. The smallest is 1.', 'The smallest number is 5,130,000.']] }],
      ['Rounding', 'Look at the digit to the right of the place you want. 5 or more rounds up. 4 or less rounds down.', { t: 'near', low: 260000, high: 270000, n: 267400 }, 'Only look at one digit: the next one.', {
        'Rounding': ['Round 743,512 to the nearest 10,000', { t: 'near', low: 740000, high: 750000, n: 743512 }, ['It is between 740,000 and 750,000.', 'The thousands digit is 3, so round down.', 'The answer is 740,000.']] }],
      ['Below zero', 'To add, go up the number line. To take away, go down. Stop at zero on the way.', degrees(-5), 'Going down from a negative makes it more negative.', {
        'Temperature': ['It is 5°C. The temperature falls by 14 degrees. What is it now?', degrees(5), ['Fall 5 degrees to get to 0.', '14 − 5 = 9 degrees are still to fall.', '9 below zero is −9.']],
        'Add and subtract below zero': ['−8 + 13 = ?', jump(-8, [8, 5], true), ['Add means go up. Take away would mean go down.', 'From −8, go up 8 to reach 0.', '13 − 8 = 5 more, so the answer is 5.']],
        'Difference across zero': ['What is the difference between −7 and 9?', jump(-7, [7, 9]), ['From −7 up to 0 is 7.', 'From 0 up to 9 is 9.', '7 + 9 = 16']],
        'Count back past zero': ['9, 4, −1, −6, ?', jump(9, [-5, -5, -5, -5], true), ['It goes down by 5 each time.', 'Keep going down from −6.', '−6 − 5 = −11']] }],
    ] },
    'y6-order': { title: 'Order of operations', parts: [
      ['Multiply before you add', 'In a sum with different signs, do × and ÷ first. Then do + and −.', lines('3 + 4 × 2', '3 + 8 = 11'), '× and ÷ come before + and −.', {
        'Multiply first': ['30 − 4 × 6 = ?', null, ['There is a minus and a times. Do the times first.', '4 × 6 = 24', '30 − 24 = 6']] }],
      ['Brackets first', 'Brackets tell you what to do first. Then do × and ÷. Then do + and −.', lines('(3 + 4) × 2', '7 × 2 = 14'), 'Brackets always win.', {
        'Brackets and dividing': ['(4 + 5) × 6 = ?', null, ['Do the brackets first. 4 + 5 = 9', 'Then multiply.', '9 × 6 = 54', 'With no brackets, 4 + 5 × 6 is only 34.']],
        'Missing numbers': ['(? + 5) × 3 = 27', null, ['Work backwards. Undo the last step first.', '27 ÷ 3 = 9, so the brackets make 9.', '9 − 5 = 4, so the missing number is 4.']] }],
      ['Longer sums', 'Go in this order: brackets, powers like 5², then × and ÷, then + and −. For + and −, go from left to right.', lines('5² + 2 × 3', '25 + 6 = 31'), 'Brackets, powers, × ÷, then + −.', {
        'Mixed operations': ['4² + 6 × 3 = ?', null, ['Powers first. 4² is 4 × 4 = 16', 'Then the times. 6 × 3 = 18', '16 + 18 = 34']] }],
    ] },
    'y6-long': { title: 'Long multiply and divide', parts: [
      ['Long multiplication', 'Multiply by the ones. Multiply by the tens. Then add the two answers.', column(136, '×', 24), 'Write a 0 first when you multiply by the tens.', {
        'Long multiplication': ['253 × 34 = ?', column(253, '×', 34), ['By the ones: 253 × 4 = 1,012', 'By the tens: 253 × 30 = 7,590', '1,012 + 7,590 = 8,602']] }],
      ['Long division', 'Write out the first few multiples of the number you divide by. Then divide a bit at a time.', lines('17, 34, 51, 68, 85'), 'Divide, multiply, take away, bring down.', {
        'Long division': ['391 ÷ 17 = ?', bus(391, 17), ['17 into 39 goes 2. 2 × 17 = 34', '39 − 34 = 5. Bring down the 1 to make 51.', '17 into 51 goes 3.', 'The answer is 23.']] }],
      ['What to do with what is left', 'What is left can be a remainder, a fraction or a decimal. 13 ÷ 4 is 3 left 1, or 3 1/4, or 3.25.', lines('13 ÷ 4 = 3 1/4', '13 ÷ 4 = 3.25'), 'Remainder on top, the number you divide by underneath.', {
        'Remainders': ['What is the remainder when 200 is divided by 13?', null, ['Find the biggest multiple that fits. 15 × 13 = 195', '200 − 195 = 5', 'The remainder is 5.']],
        'Fraction remainders': ['Write 89 ÷ 12 as a mixed number', null, ['7 × 12 = 84', '89 − 84 = 5 is left over.', 'Put the 5 over 12. It is 7 5/12']],
        'Decimal remainders': ['Write 123 ÷ 4 as a decimal', null, ['30 × 4 = 120, so it is 30 with 3 left.', '3 ÷ 4 is three quarters, or 0.75.', 'The answer is 30.75.']],
        'Remainder stories': ['230 people go by coach. Each coach holds 52. How many coaches are needed?', null, ['4 × 52 = 208. That is not enough seats.', '230 − 208 = 22 people still need a seat.', 'They need one more coach. 4 + 1 = 5 coaches.']] }],
      ['Estimate', 'Round both numbers to the nearest 10. Multiply the first digits. Then put the zeros back.', lines('49 × 21', '50 × 20 = 1,000'), 'Do this to check a long multiplication.', {
        'Estimate': ['Estimate 62 × 38. Round each number to the nearest 10.', null, ['62 is close to 60. 38 is close to 40.', '6 × 4 = 24. There are 2 zeros to put back.', '60 × 40 = 2,400']] }],
    ] },
    'y6-frac': { title: 'Fractions', parts: [
      ['Simplest form', 'Divide the top and the bottom by the same number. Stop when nothing else goes into both.', { t: 'same', n: 2, d: 3, k: 4 }, 'Use the biggest number that goes into both.', {
        'Simplest form': ['Write 18/24 in its simplest form', { t: 'same', n: 3, d: 4, k: 6 }, ['What goes into 18 and 24? The biggest is 6.', '18 ÷ 6 = 3 and 24 ÷ 6 = 4', 'The answer is 3/4']] }],
      ['Add and subtract', 'Make the bottoms the same. Find a number that both bottoms go into. Then add or take away the tops.', null, 'Change the tops too when you change the bottoms.', {
        'Add and subtract': ['2/3 − 1/4 = ?', null, ['3 and 4 both go into 12.', '2/3 = 8/12 and 1/4 = 3/12', '8 − 3 = 5, so it is 5/12']],
        'Add past 1': ['3/4 + 2/5 = ?', null, ['4 and 5 both go into 20.', '3/4 = 15/20 and 2/5 = 8/20', '15 + 8 = 23, so it is 23/20.', '20/20 is a whole one. That leaves 3/20, so it is 1 3/20']],
        'Add mixed numbers': ['2 1/2 + 1 1/3 = ?', null, ['Whole ones: 2 + 1 = 3', 'Fractions: 1/2 + 1/3 = 3/6 + 2/6', 'That is 5/6.', 'Put them together: 3 5/6']] }],
      ['Multiply and divide', 'To multiply, times the tops and times the bottoms. To divide by a whole number, times the bottom by it.', lines('1/2 × 1/3 = 1/6', '1/2 ÷ 3 = 1/6'), 'Top × top. Bottom × bottom.', {
        'Multiply fractions': ['3/4 × 2/5 = ?', null, ['Tops: 3 × 2 = 6', 'Bottoms: 4 × 5 = 20', '6/20 can be simpler. Divide both by 2.', 'The answer is 3/10']],
        'Divide by a whole number': ['1/5 ÷ 3 = ?', null, ['Share 1 fifth between 3.', 'The pieces get smaller, so times the bottom. 5 × 3 = 15', 'The answer is 1/15']] }],
      ['Common factors and multiples', 'A common factor divides into both numbers. A common multiple is in both times tables.', lines('factors of 12: 1, 2, 3, 4, 6, 12', 'multiples of 12: 12, 24, 36'), 'Factors are small. Multiples are big.', {
        'Common factors': ['What is the highest common factor of 18 and 30?', null, ['Factors of 18 are 1, 2, 3, 6, 9 and 18.', 'Try the biggest first. 18 and 9 do not divide into 30.', '30 ÷ 6 = 5, so the highest common factor is 6']],
        'Common multiples': ['What is the lowest common multiple of 6 and 8?', null, ['Count up in 8s. You get 8, 16, 24 and 32.', 'Stop at the first one in the 6 times table.', '6 × 4 = 24, so it is 24']] }],
      ['Compare fractions', 'Give both fractions the same bottom number. Then compare the tops.', { t: 'same', n: 2, d: 3, k: 4 }, 'Same bottom first. Then look at the tops.', {
        'Compare fractions': ['Which sign goes in the gap? 3/4 ? 5/6', null, ['Both 4 and 6 go into 12.', '3/4 = 9/12 and 5/6 = 10/12', '9 is smaller than 10, so the sign is <']] }],
    ] },
    'y6-dec': { title: 'Decimals and percentages', parts: [
      ['Fractions and decimals', 'A fraction is a division. 3/4 means 3 ÷ 4 = 0.75. To find a fraction of an amount, ÷ by the bottom and × by the top.', lines('1/5 = 0.2', '1/4 = 0.25', '1/8 = 0.125'), 'Top ÷ bottom gives the decimal.', {
        'Fractions to decimals': ['Write 3/8 as a decimal', null, ['3/8 means 3 ÷ 8.', '1 ÷ 8 = 0.125', '3 × 0.125 = 0.375']],
        'Fraction of an amount': ['What is 5/6 of 42?', null, ['Find 1/6 first. 42 ÷ 6 = 7', 'We want 5 of them.', '5 × 7 = 35']] }],
      ['Percentage of an amount', 'Find 10% by dividing by 10, and 1% by dividing by 100. Build any percentage from these.', lines('10% of 60 = 6', '5% of 60 = 3', '15% of 60 = 9'), '10% is ÷ 10. 5% is half of that.', {
        'Percentage of an amount': ['What is 35% of 80?', null, ['10% of 80 is 8, so 30% is 24.', '5% is half of 10%, so it is 4.', '24 + 4 = 28']],
        'What percentage': ['What percentage of 40 is 14?', null, ['Write it as a fraction: 14 out of 40.', '14 ÷ 40 = 0.35', '0.35 × 100 = 35, so it is 35%.']],
        'Price changes': ['A train ticket costs £60. The price goes up by 15%. What is the new price?', null, ['10% of 60 is 6. 5% is 3. So 15% is 9.', 'Money off means take away. Here the price goes up, so add.', '60 + 9 = 69, so it costs £69.']] }],
      ['Multiply and divide decimals', 'Do the sum without the point. Then put the point back, so the answer has the right size.', lines('32 × 4 = 128', '3.2 × 4 = 12.8'), 'Guess the size first: 3.2 × 4 is about 12.', {
        'Multiply decimals': ['4.35 × 6 = ?', null, ['Leave out the point. 435 × 6 = 2,610', '4.35 has 2 places after the point, so divide by 100.', '2,610 ÷ 100 = 26.1']],
        'Divide decimals': ['7.2 ÷ 5 = ?', bus('7.20', 5), ['5 into 7 goes 1, with 2 left.', 'Carry the 2 past the point. 5 into 22 goes 4, with 2 left.', 'Add a 0. 5 into 20 goes 4.', 'The answer is 1.44.']] }],
      ['Change units', 'To a smaller unit, multiply. To a bigger unit, divide. Use 10, 100 or 1,000.', lines('1 cm = 10 mm', '1 m = 100 cm', '1 km = 1,000 m', '1 kg = 1,000 g'), 'Will there be more of them, or fewer?', {
        'Change units': ['356 cm = ? m', null, ['1 m is 100 cm.', 'Metres are bigger, so divide.', '356 ÷ 100 = 3.56']] }],
      ['Round decimals', '1 decimal place means 1 digit after the point. Look at the next digit. 5 or more rounds up.', lines('4.273 to 1 decimal place is 4.3', '4.273 to 2 decimal places is 4.27'), 'Look one digit further than you keep.', {
        'Round decimals': ['Round 7.386 to 2 decimal places', null, ['Keep 2 digits after the point. That is 7.38.', 'The next digit is 6, so round up.', '7.386 rounds to 7.39']] }],
    ] },
    'y6-algebra': { title: 'Algebra', parts: [
      ['Letters for numbers', 'A letter stands for a number. 3n means 3 times n. If n is 5, then 3n is 15.', lines('n = 5', '3n + 2 = 17'), 'A number next to a letter means times.', {
        'Swap letters for numbers': ['If n = 6, what is 4n + 3?', null, ['4n means 4 times n.', '4 × 6 = 24', '24 + 3 = 27']],
        'Write expressions': ['Which means “5 times n, then 2 less”?', null, ['5 times n is written 5n.', '2 less means take away 2.', 'So it is 5n − 2']] }],
      ['Solve equations', 'An equation is like a balance. Do the same to both sides until the letter is on its own.', { t: 'scale2', l: [2, 3], r: [0, 11] }, 'Undo the last thing first.', {
        'One-step equations': ['n − 7 = 15. What is n?', null, ['7 was taken away from n.', 'Undo it: add 7 to both sides.', '15 + 7 = 22, so n is 22.']],
        'Two-step equations': ['3n + 5 = 26. What is n?', null, ['Undo the + 5 first. 26 − 5 = 21', 'Now 3n = 21. Undo the times 3.', '21 ÷ 3 = 7, so n is 7.']],
        'Letters on both sides': ['5n + 2 = 2n + 14. What is n?', null, ['Take 2n from both sides. 3n + 2 = 14', 'Take 2 from both sides. 3n = 12', '12 ÷ 3 = 4, so n is 4.']] }],
      ['Two unknowns', 'With two letters, look at what the two facts tell you together. You can also try numbers in order.', lines('x + y = 10', 'x − y = 4'), 'Check your pair in both facts.', {
        'Two unknowns': ['x + y = 14 and x − y = 6. What is x?', null, ['Add the two facts. The y goes, and 2x = 20.', '20 ÷ 2 = 10, so x is 10.', 'Check: y is 4. 10 + 4 = 14 and 10 − 4 = 6, so x is 10.']] }],
      ['Sequences', 'A sequence follows a rule. You can add the same amount each time, or use the rule to jump to any place.', jump(4, [3, 3, 3]), 'For number 50, put 50 in place of n.', {
        'Sequences': ['11, 18, 25, 32, ?', jump(11, [7, 7, 7, 7], true), ['From 11 to 18 is 7 more.', 'Check: 25 + 7 = 32', '32 + 7 = 39']],
        'Sequence rules': ['The rule is 3n + 1, so it goes 4, 7, 10, 13. What is number 20?', null, ['Number 20 means n is 20.', '3 × 20 = 60', '60 + 1 = 61']] }],
    ] },
    'y6-ratio': { title: 'Ratio and proportion', parts: [
      ['For every', 'A ratio compares two amounts. 2 : 3 means for every 2 of one there are 3 of the other.', { t: 'mix', items: ['heart', 'heart', 'star', 'star', 'star'] }, 'Do the same to both numbers.', {
        'For every': ['For every 2 red beads there are 3 blue beads. There are 10 red beads. How many blue beads?', null, ['How many groups of 2 red are there? 10 ÷ 2 = 5', 'Each group has 3 blue.', '5 × 3 = 15 blue beads.']],
        'Simplest form': ['Write 15 : 20 in its simplest form', null, ['What goes into 15 and 20? The biggest is 5.', '15 ÷ 5 = 3 and 20 ÷ 5 = 4', 'The answer is 3 : 4']] }],
      ['Share in a ratio', 'Add the parts. Divide to find one part. Then multiply for each share.', { t: 'fraction', n: 2, d: 5, shape: 'bar' }, 'Add the parts first.', {
        'Share in a ratio': ['Share 40 stickers in the ratio 3 : 5. How many are in the bigger share?', { t: 'fraction', n: 3, d: 8, shape: 'bar' }, ['Add the parts. 3 + 5 = 8', 'One part is 40 ÷ 8 = 5', 'The bigger share has 5 parts. 5 × 5 = 25']] }],
      ['Scale up and down', 'If one side gets 3 times bigger, every side gets 3 times bigger. That number is the scale factor.', null, 'New ÷ old = the scale factor.', {
        'Scale factors': ['A photo is 4 cm by 7 cm. It is made bigger, so the 4 cm side is now 12 cm. How long is the other side?', null, ['Find the scale factor. 12 ÷ 4 = 3', 'Times the other side by 3 too.', '7 × 3 = 21 cm.']],
        'Map scales': ['On a map, 1 cm stands for 5 km. Two towns are 6 cm apart on the map. How far apart are they really?', null, ['Each cm is 5 km.', 'There are 6 of them.', '6 × 5 = 30 km.']] }],
      ['Find one first', 'Find the amount for one. Then multiply for as many as you want.', lines('4 people: 200 g', '1 person: 50 g', '6 people: 300 g'), 'Divide to find one, then times.', {
        'Recipes': ['A recipe for 4 people uses 300 g of flour. How much flour for 6 people?', null, ['For 1 person: 300 ÷ 4 = 75', 'For 6 people: 75 × 6 = 450', 'You need 450 g.']],
        'Miles and kilometres': ['5 miles is about 8 km. About how many km is 25 miles?', null, ['How many lots of 5 miles? 25 ÷ 5 = 5', 'Each lot is about 8 km.', '5 × 8 = 40 km.']] }],
    ] },
    'y6-area': { title: 'Area and volume', parts: [
      ['Parallelograms and triangles', 'A parallelogram is base × height. A triangle is half of that. The height goes straight up, not along the slope.', { t: 'slant', kind: 'triangle', b: 8, h: 5 }, 'Triangle: base × height, then halve it.', {
        'Parallelograms': ['What is the area?', { t: 'slant', kind: 'parallelogram', b: 9, h: 6 }, ['Use the base and the straight height.', '9 × 6 = 54', 'The area is 54 cm².']],
        'Triangles': ['What is the area?', { t: 'slant', kind: 'triangle', b: 10, h: 7 }, ['Base × height is 10 × 7 = 70', 'A triangle is half of that.', '70 ÷ 2 = 35 cm².']] }],
      ['L shapes', 'Find the missing sides. For area, cut the L into two rectangles. For perimeter, add all 6 sides.', ell(10, 9, 4, 5), 'Shapes with the same area can have different perimeters.', {
        'Area of L shapes': ['What is the area?', ell(12, 9, 7, 4), ['Left: 12 − 7 = 5 wide and 9 tall. 5 × 9 = 45', 'Right: 7 wide and 9 − 4 = 5 tall. 7 × 5 = 35', '45 + 35 = 80 cm².']],
        'Area and perimeter': ['What is the perimeter?', ell(8, 10, 5, 6), ['The short top is 8 − 5 = 3. The right side is 10 − 6 = 4.', 'Add all 6 sides.', '8 + 10 + 3 + 6 + 5 + 4 = 36 cm.']] }],
      ['Volume', 'Volume is the space inside a solid. For a box, it is length × width × height.', { t: 'cuboid', w: 5, h: 3, d: 2 }, 'Volume is in cm³.', {
        'Volume of a box': ['What is the volume?', { t: 'cuboid', w: 8, h: 3, d: 5 }, ['Length × width: 8 × 5 = 40', 'Times the height: 40 × 3 = 120', 'The volume is 120 cm³.']] }],
      ['Work backwards', 'If you know the area or the volume, divide to find the missing length. For a triangle, double the area first.', lines('box: volume ÷ length ÷ width', 'triangle: 2 × area ÷ base'), 'Divide undoes times.', {
        'Missing lengths': ['A triangle has an area of 30 cm². Its base is 12 cm. What is its height?', null, ['Double the area. 30 × 2 = 60', 'That is base × height.', '60 ÷ 12 = 5 cm.']] }],
      ['Nets and solid shapes', 'A net is a solid shape opened out flat. Faces are flat, edges are where two faces meet, and corners are the points.', { t: 'net', name: 'cube' }, 'The shapes in the net are the faces.', {
        'Nets': ['Which solid does this net fold into?', { t: 'net', name: 'triangular prism' }, ['Look at the shapes. There are 2 triangles and 3 rectangles.', 'The 2 triangles are the ends. The rectangles join them.', 'It is a triangular prism']],
        'Solid shapes': ['How many edges does this cuboid have?', { t: 'shape', name: 'cuboid' }, ['There are 4 edges round the top and 4 round the bottom.', '4 more edges join the top to the bottom.', '4 + 4 + 4 = 12']] }],
    ] },
    'y6-circle': { title: 'Circles and angles', parts: [
      ['Parts of a circle', 'The radius goes from the middle to the edge. The diameter goes right across the middle. The circumference is all the way round.', { t: 'circle', give: 'radius', n: 4 }, 'Diameter = 2 × radius.', {
        'Parts of a circle': ['What do we call the distance all the way round a circle?', { t: 'circle', give: 'diameter', n: 6 }, ['Middle to the edge is the radius.', 'Right across the middle is the diameter.', 'All the way round is the circumference']],
        'Radius and diameter': ['What is the radius of this circle?', { t: 'circle', give: 'diameter', n: 18 }, ['The line goes right across, so 18 cm is the diameter.', 'The radius is half of it.', '18 ÷ 2 = 9 cm.']],
        'Circumference': ['What is the circumference? Use 3.14 for π.', { t: 'circle', give: 'diameter', n: 5 }, ['Circumference = π × diameter.', 'If you are given the radius, double it first.', '3.14 × 5 = 15.7 cm.']] }],
      ['Angles on lines and at points', 'On a straight line: 180°. All round a point: 360°. When two lines cross, opposite angles are equal.', { t: 'xlines', a: 60, ask: 'opp' }, 'Line 180°. Point 360°. Opposite angles match.', {
        'Angles on a line': ['What is the missing angle?', angles(75, 105), ['Angles on a line add up to 180°.', '180 − 75 = 105', 'The missing angle is 105°.']],
        'Angles around a point': ['What is the missing angle?', angles(80, 90, 70, 120), ['Angles round a point add up to 360°.', '80 + 90 + 70 = 240', '360 − 240 = 120°.']],
        'Crossing lines': ['What is angle x?', { t: 'xlines', a: 40, ask: 'adj' }, ['If x were opposite 40°, it would be 40° too. But it is next to it.', 'Side by side on a straight line, they add up to 180°.', '180 − 40 = 140°.']] }],
      ['Angles in shapes', 'The angles in a triangle add up to 180°. In any four-sided shape they add up to 360°.', { t: 'tangles', a: 60, b: 50, c: 70 }, 'Triangle 180°. Quadrilateral 360°.', {
        'Angles in a triangle': ['What is the missing angle?', { t: 'tangles', a: 45, b: 65, c: 70 }, ['Add the two you know. 45 + 65 = 110', 'Take it away from 180°.', '180 − 110 = 70°.']],
        'Angles in a quadrilateral': ['What is the missing angle?', { t: 'qangles', a: 80, b: 95, c: 110, d: 75 }, ['Add the three you know. 80 + 95 + 110 = 285', 'Take it away from 360°.', '360 − 285 = 75°.']] }],
      ['Regular polygons', 'Split a polygon into triangles from one corner. The number of triangles is 2 less than the number of sides. Each is 180°.', shape('pentagon'), '(sides − 2) × 180°, then ÷ the number of sides.', {
        'Regular polygons': ['How many degrees is each angle in a regular hexagon?', shape('hexagon'), ['6 sides make 6 − 2 = 4 triangles.', '4 × 180 = 720', 'There are 6 equal angles. 720 ÷ 6 = 120°.']] }],
    ] },
    'y6-stats': { title: 'Coordinates, averages and charts', parts: [
      ['Read points', 'Go along first, then up or down. Left of zero is negative. Below zero is negative.', point(4, -2, -4), '(along, up or down)', {
        'Read a point': ['Where is point A?', point(4, 3, -4), ['Go right 3. That is 3.', 'Go down 4. That is −4.', 'A is at (3, −4)']],
        'Find a point': ['Which point is at (−2, 4)?', points(4, [2, 4], [4, -2], [-2, 4], [-4, -2]), ['The first number is −2, so go left 2.', 'The second number is 4, so go up 4.', 'The point there is C']] }],
      ['Move and reflect points', 'To slide, add or take away from each number. To reflect in an axis, one number changes its sign.', point(4, 2, 3), 'x-axis mirror: up and down swap. y-axis mirror: left and right swap.', {
        'Slide a point': ['Point A moves 5 left and 2 up. Where is it now?', point(4, 3, -1), ['A starts at (3, −1).', '5 left: 3 − 5 = −2', '2 up: −1 + 2 = 1', 'Now it is at (−2, 1)']],
        'Reflect in an axis': ['Point A is reflected in the x-axis. Where does it land?', point(4, 4, 2), ['The x-axis goes across. It is the mirror.', 'A is 2 above it, so it lands 2 below it.', 'It lands at (4, −2)']] }],
      ['Line graphs', 'Check the scale. Go up from the time to the dot, then across. For a change, read two dots and take away.', temps([10, 15, 25, 35, 30, 20], 5, 50), 'Check what each step is worth.', {
        'Read a line graph': ['What was the temperature at 10 am?', temps([6, 8, 14, 18, 16, 12], 2, 20), ['Find 10 am along the bottom.', 'Go up to the dot, then across.', 'It was 8°C.']],
        'Changes on a graph': ['How much did the temperature rise from 10 am to 12 noon?', temps([10, 15, 25, 40, 30, 20], 5, 50), ['At 10 am it was 15°C. At 12 noon it was 40°C.', 'Find the gap.', '40 − 15 = 25°C.']] }],
      ['Pie charts', 'The whole circle is everybody. Each slice is a fraction of the total.', pie(['Dogs', 1, 2], ['Cats', 1, 4], ['Fish', 1, 8], ['Mice', 1, 8]), 'Find the fraction. Then find that fraction of the total.', {
        'Pie charts': ['40 children chose a favourite pet. How many chose cats?', pie(['Dogs', 1, 2], ['Cats', 1, 4], ['Fish', 1, 8], ['Mice', 1, 8]), ['The slice for cats is a quarter of the circle.', 'Find a quarter of 40.', '40 ÷ 4 = 10 children.']] }],
      ['Averages', 'Mean: add them all, then divide by how many. Median: the middle one in order. Mode: the most common. Range: biggest − smallest.', null, 'Put them in order before you find the median.', {
        'The mean': ['What is the mean of 4, 9, 6, 5?', null, ['Add them all. 4 + 9 + 6 + 5 = 24', 'There are 4 numbers.', '24 ÷ 4 = 6']],
        'Use the mean': ['The mean of 5, 8 and one more number is 9. What is the other number?', null, ['3 numbers with a mean of 9 add up to 3 × 9 = 27', 'The two we know make 5 + 8 = 13', '27 − 13 = 14']],
        'Mode and range': ['What is the range of 7, 3, 12, 9, 5?', null, ['The mode is the one you see most often. The range is how spread out they are.', 'The biggest is 12. The smallest is 3.', '12 − 3 = 9, so the range is 9.']],
        'Median': ['What is the median of 9, 4, 15, 7, 12, 6?', null, ['Put them in order: 4, 6, 7, 9, 12, 15.', 'There are 6 numbers, so two are in the middle: 7 and 9.', 'Half way between them is 8.']] }],
    ] },
  });
}

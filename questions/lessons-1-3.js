// Short Lessons for Years 1 to 3. short-lessons.js shows them, and shows one part of them under a question a child has missed twice.
// Each topic has a title and a few parts. A part is a list:
//   [name, the idea, picture or null, one line to remember, { kind of question: [question, picture or null, [steps]] }]
// The kinds of question are the names in questions/year*.js, and every one of them must be in a part. To share an example, give the
// name of another kind in the same part. Write each example in the same words as the game: tests/lessons.js checks that the game asks it,
// solves it again, and checks that the last steps give that answer. Keep each line under 150 letters, because it is read aloud.
// Pictures are drawn by pictures.js, or by short-lessons.js for t: 'jump', 'box' and 'lines' with rows.
{
  const count = (n, item) => ({ t: 'count', n, item }), blocks = (n) => ({ t: 'blocks', n }), groups = (a, b, empty) => ({ t: 'groups', a, b, empty }), cross = (n, x) => ({ t: 'cross', n, x });
  const jump = (from, by, hide) => ({ t: 'jump', from, by, hide }), plates = (g, n) => ({ t: 'plates', g, n }), clock = (h, m, roman) => ({ t: 'clock', h, m, roman }), coins = (...v) => ({ t: 'coins', v });
  const part = (n, d, shape = 'bar') => ({ t: 'fraction', n, d, shape }), shape = (name, side) => ({ t: 'shape', name, side }), row = (...items) => ({ t: 'row', items }), lines = (...rows) => ({ t: 'lines', rows });
  const chart = (t, title, names, vals, step, max) => ({ t, title, rows: names.map((label, i) => ({ label, v: vals[i] })), step, max });
  const PETS = ['Cat', 'Dog', 'Fish', 'Bird'], FRUIT = ['Apple', 'Pear', 'Plum', 'Grape'], TREES = ['Oak', 'Ash', 'Elm', 'Fir'], ICES = ['Mint', 'Lemon', 'Cherry', 'Fudge'];

  window.LESSONS = Object.assign(window.LESSONS || {}, {
    // ---- Year 1 ----
    'y1-count': { title: 'Count, order and compare', parts: [
      ['Count things', 'Touch each thing once and say one number for each. The last number you say is how many there are.', count(6, 'apple'), 'Count each thing once.', {
        'Count objects': ['How many?', count(8, 'leaf'), ['Start at the top left. Point to each leaf.', 'Say 1, 2, 3, 4, 5. That is the top row.', 'Keep going: 6, 7, 8.', 'The last number is 8, so there are 8.']] }],
      ['One more, one less', 'Numbers go in order. One more is the next number. One less is the number before.', jump(5, [1, 1, 1]), 'More goes on. Less goes back.', {
        '1 more and 1 less': ['What is 1 less than 7?', jump(7, [-1], true), ['Less means go back.', 'Start at 7 and go back 1.', '1 less than 7 is 6.']],
        'Before, after, between': ['Which number is between 14 and 16?', null, ['Between means in the middle.', 'Say the numbers in order: 14, 15, 16.', 'Just before 16 and just after 14 is 15.']] }],
      ['Tens and ones', 'Ten ones make one ten. A long stick is 10. A small cube is 1.', blocks(23), 'Count the tens first. Then count the ones.', {
        'Tens and ones': ['How many?', blocks(34), ['Count the long sticks in tens: 10, 20, 30.', 'Count the small cubes: 1, 2, 3, 4.', 'Put them together. 30 + 4 = 34']],
        'Number words': ['Which number is fourteen?', blocks(14), ['Teen means ten and some more.', 'Fourteen is four and ten.', 'One ten and 4 ones make 14.']] }],
      ['Count in steps', 'You can count in 2s, 5s or 10s. Every jump is the same size. You can jump back too.', jump(0, [5, 5, 5, 5]), 'Find the size of one jump. Then jump again.', {
        'Count in 2s': ['4, 6, 8, 10, ?', jump(4, [2, 2, 2, 2], true), ['From 4 to 6 is a jump of 2.', 'Every jump is 2.', '10 + 2 = 12, so the next number is 12.']],
        'Count in 2s, 5s and 10s': ['50, 40, 30, 20, ?', jump(50, [-10, -10, -10, -10], true), ['The numbers get smaller, so we count back.', 'From 50 to 40 is a jump of 10.', '20 − 10 = 10, so the next number is 10.']],
        'Count back': ['28, 27, 26, 25, ?', jump(28, [-1, -1, -1, -1], true), ['The numbers go down by 1 each time.', 'Say the number before 25.', 'The next number is 24.']] }],
      ['Which is bigger?', 'Look at the tens first. More tens means a bigger number. If the tens match, look at the ones.', null, 'Tens first, then ones.', {
        'Compare numbers': ['Which is the biggest?', lines('27', '61', '38'), ['27 has 2 tens. 61 has 6 tens. 38 has 3 tens.', '6 tens is the most.', '61 is the biggest. 27 is the smallest.']] }],
    ] },
    'y1-add': { title: 'Adding and number bonds', parts: [
      ['Count on to add', 'Adding puts two groups together. Say the first number, then count on.', groups(5, 3), 'Start with the bigger number. Then count on.', {
        'Add with pictures': ['6 + 3 = ?', groups(6, 3), ['There are 6 red counters. Say “6”.', 'Now count on 3 more: 7, 8, 9.', '6 + 3 = 9']],
        'Adding stories': ['Bear has 5 shells. Owl has 4 shells. How many altogether?', groups(5, 4), ['Altogether means put them together, so add.', 'Start at 5. Count on 4: 6, 7, 8, 9.', '5 + 4 = 9, so there are 9 shells.']] }],
      ['Number bonds', 'A number bond is two numbers that make a total. 7 and 3 are a bond of 10.', groups(7, 3, true), 'Count on from the number you know, up to the total.', {
        'Number bonds': ['6 + ? = 10', groups(6, 4, true), ['We have 6 and want 10.', 'Count on to 10: 7, 8, 9, 10. That is 4 more.', '6 + 4 = 10, so the missing number is 4.']],
        'Missing numbers': ['? + 5 = 12', jump(12, [-5], true), ['Something and 5 make 12.', 'Work back from 12. Take away the 5.', '12 − 5 = 7, so the missing number is 7.']] }],
      ['Add three numbers', 'Add two numbers first. Then add the last one. You can start with any two.', jump(4, [6, 3]), 'Look for two numbers that make 10.', {
        'Add three numbers': ['4 + 6 + 3 = ?', jump(4, [6, 3], true), ['4 and 6 make 10, so start there.', '4 + 6 = 10', 'Now add 3. 10 + 3 = 13']] }],
    ] },
    'y1-take': { title: 'Taking away', parts: [
      ['Cross out or count back', 'Taking away makes a number smaller. Cross some out and count what is left, or count back.', cross(5, 2), 'Take away means the number goes down.', {
        'Take away with pictures': ['8 − 3 = ?', cross(8, 3), ['Start with 8 counters.', 'Cross out 3 of them.', 'Count the ones with no cross: 1, 2, 3, 4, 5.', '8 − 3 = 5']] }],
      ['Take away in stories', '“How many are left?” and “How many more?” both mean take away.', jump(9, [-3]), 'How many more means find the gap between the numbers.', {
        'Take away stories': ['Frog has 9 buttons. Bear has 6 buttons. How many more does Frog have?', { t: 'sticks', list: [{ label: 'F', len: 9 }, { label: 'B', len: 6 }], cubes: true }, ['Line them up. Frog has the longer line.', 'We want the extra ones, so take away.', '9 − 6 = 3, so Frog has 3 more.']] }],
      ['Find the missing number', 'If you know what is left, you can work backwards. Put back what was taken away.', jump(7, [5]), 'Adding undoes taking away.', {
        'Missing numbers': ['? − 4 = 9', jump(9, [4], true), ['4 were taken away and 9 are left.', 'Put the 4 back to find the start.', '9 + 4 = 13, so the missing number is 13.']] }],
      ['Take away twice', 'Do one step at a time. Take away the first number. Then take away the next one.', jump(15, [-4, -3]), 'Go from left to right.', {
        'Take away twice': ['16 − 5 − 3 = ?', jump(16, [-5, -3], true), ['First do 16 − 5 = 11', 'Then do 11 − 3 = 8', 'The answer is 8.']] }],
    ] },
    'y1-groups': { title: 'Equal groups', parts: [
      ['Count equal groups', 'Equal groups all have the same number in them. Here are 3 plates with 2 on each.', plates(3, 2), 'Look at one group first. Then count in steps of that number.', {
        'How many groups': ['How many groups?', plates(5, 2), ['Each plate is one group.', 'Count the plates, not the dots.', '1, 2, 3, 4, 5. There are 5 groups.']],
        'Count equal groups': ['How many altogether?', plates(4, 2), ['Each plate has 2, and there are 4 plates.', 'Count in 2s four times: 2, 4, 6, 8.', 'There are 8 altogether.']],
        'Equal groups stories': ['There are 4 bags with 5 shells in each. How many altogether?', plates(4, 5), ['There are 4 equal groups of 5.', 'Count in 5s four times: 5, 10, 15, 20.', '4 × 5 = 20, so there are 20 shells.']] }],
      ['Doubles', 'A double is two groups that are the same. Double 4 is 4 + 4.', groups(4, 4), 'Double means add the number to itself.', {
        'Doubles': ['What is double 6?', groups(6, 6), ['Double means two lots of the same.', '6 + 6 = 12', 'Double 6 is 12.', 'It works backwards too. Double a number is 12, so the number is 6.']] }],
      ['Share equally', 'Sharing gives everyone the same number. Give one each until they are all gone.', { t: 'share', n: 8, by: 4 }, 'Everyone must get the same.', {
        'Share equally': ['12 cards are shared equally between 2 friends. How many each?', { t: 'share', n: 12, by: 6 }, ['Make one row for each friend. That is 2 rows.', 'Give out the 12 cards, one each time.', 'Each row has 6.', '12 ÷ 2 = 6, so they get 6 each.']] }],
    ] },
    'y1-half': { title: 'Halves and quarters', parts: [
      ['Half and quarter of a shape', 'A half is 1 of 2 equal parts. A quarter is 1 of 4 equal parts. The parts must be the same size.', part(1, 4, 'pie'), '2 equal parts are halves. 4 equal parts are quarters.', {
        'Name the part': ['How much is blue?', part(1, 2, 'pie'), ['Count all the parts. There are 2, and they are equal.', 'Count the blue parts. There is 1.', '1 of 2 parts is blue. That is 1/2, or one half.']],
        'Spot a half': ['Tap the one that is one half blue', part(1, 2), ['Look for 2 equal parts.', 'Just 1 of the 2 must be blue.', 'This one is half blue. We write it as 1/2.']],
        'Spot a quarter': ['Tap the one that is one quarter blue', part(1, 4, 'pie'), ['Look for 4 equal parts.', 'Just 1 of the 4 must be blue.', 'This one is a quarter blue. We write it as 1/4.']] }],
      ['Half and quarter of a group', 'To find half, share into 2 equal groups. To find a quarter, share into 4 equal groups.', { t: 'share', n: 8, by: 4 }, 'Half: share into 2. Quarter: share into 4.', {
        'Half of a group': ['What is 1/2 of 10?', { t: 'share', n: 10, by: 5 }, ['Half means 2 equal groups.', 'Share 10 into 2 rows. Each row has 5.', '10 ÷ 2 = 5']],
        'Quarter of a group': ['What is 1/4 of 12?', { t: 'share', n: 12, by: 3 }, ['A quarter means 4 equal groups.', 'Share 12 into 4 rows. Each row has 3.', '12 ÷ 4 = 3']] }],
      ['Back to the whole', 'If you know one half, the whole is 2 of them. If you know one quarter, the whole is 4 of them.', plates(2, 5), 'Two halves make a whole. Four quarters make a whole.', {
        'Find the whole': ['Half of a number is 7. What is the number?', plates(2, 7), ['One half is 7.', 'The whole number is 2 halves.', '7 + 7 = 14, so the number is 14.']],
        'Fraction stories': ['There are 12 buns. Duck eats a quarter of them. How many are left?', cross(12, 3), ['Find a quarter first. 12 ÷ 4 = 3', 'Duck eats 3 buns.', 'Take them away. 12 − 3 = 9, so 9 are left.']] }],
    ] },
    'y1-shape': { title: 'Shapes', parts: [
      ['Flat shapes', 'A circle is round. A triangle has 3 sides. A square has 4 equal sides. A rectangle has 2 long sides and 2 short sides.', { t: 'mix', items: ['circle', 'triangle', 'square', 'rectangle'] }, 'A shape keeps its name when you turn it or make it bigger.', {
        'Sort shapes': ['How many triangles?', { t: 'mix', items: ['triangle', 'circle', 'square', 'triangle', 'hexagon', 'triangle'] }, ['A triangle has 3 sides.', 'Look at each shape. Count only the triangles.', '1, 2, 3. There are 3 triangles.']] }],
      ['Sides and corners', 'A side is a straight edge. A corner is where two sides meet. Count them to find the name.', shape('triangle'), 'A flat shape has the same number of sides and corners.', {
        'Sides and corners': ['How many sides?', shape('rectangle'), ['Put your finger on one side.', 'Go round and count each side once: 1, 2, 3, 4.', 'A rectangle has 4 sides.']],
        'Spot by sides': ['Tap the shape with 5 sides', shape('pentagon'), ['Count the sides of each shape.', '3 is a triangle. 4 is a square or a rectangle. 6 is a hexagon.', '5 sides is a pentagon.']] }],
      ['Solid shapes', 'A cube is like a dice. A cuboid is like a box. A sphere is like a ball. A pyramid has a point at the top.', { t: 'solids', names: ['cube', 'cuboid', 'sphere', 'pyramid'] }, 'Solid shapes are the ones you can pick up.', {
        'Name solid shapes': ['What is this shape?', shape('cylinder'), ['It has a flat circle at each end.', 'It can roll on its side, like a tin of beans.', 'It is a cylinder.', 'A cone has just one circle, and a point.']],
        'Name shapes': ['Tap the cuboid', shape('cuboid'), ['Think of a box with 6 flat faces.', 'If all the faces are square, it is a cube.', 'Some faces are longer here, so it is a cuboid.']] }],
      ['Patterns', 'A pattern does the same thing again and again. Find the part that repeats.', { t: 'pattern', items: ['circle', 'square', 'circle', 'square'] }, 'Say the pattern out loud to hear what comes next.', {
        'Patterns': ['What comes next?', { t: 'pattern', items: ['star', 'circle', 'square', 'star', 'circle', 'square'] }, ['Say it out loud: star, circle, square, star, circle, square.', 'The part that repeats is star, circle, square.', 'It starts again, so the next one is a star.']] }],
    ] },
    'y1-measure': { title: 'Measure and compare', parts: [
      ['Longer and shorter', 'Line things up at one end. The one that goes further is longer.', { t: 'sticks', list: [{ label: 'A', len: 7 }, { label: 'B', len: 4 }] }, 'Start them at the same place.', {
        'Longer and shorter': ['Which is the shortest?', { t: 'sticks', list: [{ label: 'A', len: 6 }, { label: 'B', len: 3 }, { label: 'C', len: 8 }] }, ['They all start at the same place.', 'Look at the other ends. C goes the furthest, so it is the longest.', 'B stops first. The shortest is B']],
        'How much longer': ['How many cubes longer is A than B?', { t: 'sticks', list: [{ label: 'A', len: 9 }, { label: 'B', len: 5 }], cubes: true }, ['A has 9 cubes. B has 5 cubes.', 'We want the extra cubes, so take away.', '9 − 5 = 4, so A is 4 cubes longer.']] }],
      ['Use a ruler', 'A ruler tells us how long something is in centimetres. One end must be at 0.', { t: 'ruler', len: 4 }, 'Start at 0. Read the number at the end.', {
        'Use a ruler': ['How long is the pencil?', { t: 'ruler', len: 7 }, ['The pencil starts at 0.', 'Find the other end and look straight down.', 'It ends at 7, so it is 7 cm long.']],
        'Length stories': ['A ribbon is 12 cm long. 4 cm is cut off. How long is it now?', jump(12, [-4], true), ['Cut off means it gets shorter, so take away.', 'If the story says “longer”, you add.', '12 − 4 = 8, so it is 8 cm long.']] }],
      ['Heavier and lighter', 'On a balance, the heavy side goes down. The light side goes up.', { t: 'balance', a: 'leaf', b: 'apple', tilt: 1 }, 'Down is heavier. Up is lighter. Level is the same.', {
        'Heavier and lighter': ['Which is heavier?', { t: 'balance', a: 'ball', b: 'leaf', tilt: -1 }, ['Look for the side that is lower.', 'The ball side goes down.', 'The heavier one is the ball']],
        'Balance with cubes': ['How many cubes balance it?', { t: 'balance', a: 'star', n: 6, tilt: 0 }, ['The balance is level, so both sides weigh the same.', 'Count the cubes: 1, 2, 3, 4, 5, 6.', 'The star weighs the same as 6 cubes.']] }],
      ['How much water?', 'The top of the water shows how much there is. Higher water means more.', { t: 'jugs', v: [3, 7, 5] }, 'Look at the top of the water.', {
        'More and less water': ['Which jug has the least water?', { t: 'jugs', v: [6, 2, 8] }, ['Look at the top of the water in each jug.', 'C is the highest, so it has the most.', 'B is the lowest. The least is in B']],
        'Read a jug': ['How many cups of water?', { t: 'jug', max: 10, step: 1, v: 6 }, ['Find the top of the water.', 'Go across to the number.', 'It is level with 6, so there are 6 cups.']] }],
    ] },
    'y1-time': { title: 'Clocks, days and months', parts: [
      ['O’clock and half past', 'The short red hand shows the hour. The long blue hand shows the minutes. On 12 it is o’clock. On 6 it is half past.', clock(3, 0), 'Long hand on 12 is o’clock. Long hand on 6 is half past.', {
        'O’clock': ['What time is it?', clock(7, 0), ['The long blue hand is on 12, so it is o’clock.', 'The short red hand is on 7.', 'It is 7 o’clock']],
        'Half past': ['What time is it?', clock(4, 30), ['The long blue hand is on 6, so it is half past.', 'The short red hand has gone past 4.', 'It is half past 4']],
        'O’clock and half past': 'Half past' }],
      ['Hours later and earlier', 'One hour later, the short hand moves on by one number. One hour ago, it was one number back.', clock(2, 0), 'Later goes on. Ago goes back.', {
        'Hours later and earlier': ['What time will it be in 2 hours?', clock(5, 30), ['Now it is half past 5.', 'Go on 2 hours: half past 6, half past 7.', 'It will be half past 7']] }],
      ['Days and months', 'There are 7 days in a week and 12 months in a year. They always come in the same order.', lines('Monday, Tuesday,', 'Wednesday, Thursday,', 'Friday, Saturday,', 'Sunday'), 'After Sunday comes Monday. After December comes January.', {
        'Days of the week': ['What day comes before Thursday?', null, ['Say the days in order: Tuesday, Wednesday, Thursday.', 'Before means the one you say first.', 'The day before Thursday is Wednesday']],
        'Months of the year': ['What month comes after April?', lines('January, February, March,', 'April, May, June,', 'July, August, September,', 'October, November, December'), ['Say the months in order.', 'January, February, March, April, May.', 'After April is May']] }],
    ] },
    'y1-money': { title: 'Coins and notes', parts: [
      ['Know the money', 'Coins are 1p, 2p, 5p, 10p, 20p, 50p, £1 and £2. Notes are £5, £10, £20 and £50.', coins(1, 2, 5, 10, 20, 50, 100, 200), 'A big coin is not always worth more. Read the number.', {
        'Name coins and notes': ['How much is this coin?', coins(20), ['Read the number on the coin. It says 20.', 'p means pence.', 'It is 20p']],
        'Compare coins': ['Tap the coin that is worth more', coins(50, 100), ['50p is 50 pence.', '£1 is the same as 100 pence.', '100 is more than 50, so the £1 coin is worth more.']] }],
      ['Add coins', 'Start with the biggest coin. Then count on the others.', coins(10, 5, 1), 'Biggest coin first.', {
        'Add coins': ['How much money?', coins(10, 5, 2), ['Start with the biggest coin. That is 10p.', 'Add the 5p. 10 + 5 = 15', 'Add the 2p. 15 + 2 = 17, so it is 17p.']] }],
      ['Spend money', 'When you pay, your money goes down. Take away what it costs.', cross(10, 3), 'Money left = what you had, take away what it cost.', {
        'Spend money': ['You have 10p. A sweet costs 6p. How much is left?', cross(10, 6), ['Start with 10p.', 'Take away 6p for the sweet.', '10 − 6 = 4, so 4p is left.']] }],
    ] },
    'y1-position': { title: 'Position and turns', parts: [
      ['Left, right, above, below', 'Left and right go across. Above is higher up. Below is lower down. Between is in the middle of two things.', row('apple', 'star', 'fish'), 'Find the thing in the question first. Then look the right way.', {
        'Left, right and between': ['What is to the right of the leaf?', row('ball', 'leaf', 'fish'), ['Find the leaf. It is in the middle.', 'Right is this way: →', 'The ball is on the left. On the right is the fish']],
        'Above and below': ['What is just below the star?', { t: 'stack', items: ['apple', 'star', 'fish'] }, ['Find the star.', 'Below means one shelf down.', 'The apple is above it. Below it is the fish']],
        'Find the neighbour': ['What is just above the leaf?', { t: 'nine', items: ['heart', 'star', 'ball', 'apple', 'leaf', 'fish', 'cube', 'drop', 'flower'] }, ['Find the leaf. It is in the middle.', 'Above means go up one square.', 'That square has the star']] }],
      ['First, second, third', 'These words tell you the place in a line: first, second, third, fourth, fifth, sixth.', row('fish', 'ball', 'star', 'leaf'), 'Check which end to start from.', {
        'First, second, third': ['Counting from the right, which is third?', row('flower', 'apple', 'leaf', 'star', 'fish', 'ball'), ['Start at the right end.', 'First is the ball. Second is the fish.', 'Third is the star']] }],
      ['Hop on a grid', 'Do one hop at a time. Go left or right first. Then go up or down.', { t: 'field', items: [{ name: 'apple', x: 3, y: 2 }, { name: 'star', x: 0, y: 2 }], x: 1, y: 1 }, 'Count the hops, not the square you start on.', {
        'Grid paths': ['Frog hops 2 right and 1 up. Where does it land?', { t: 'field', items: [{ name: 'apple', x: 2, y: 1 }, { name: 'ball', x: 3, y: 0 }, { name: 'star', x: 1, y: 2 }, { name: 'leaf', x: 0, y: 2 }, { name: 'flower', x: 3, y: 2 }, { name: 'fish', x: 0, y: 1 }], x: 0, y: 0 }, ['Start on the frog’s square.', 'Hop 2 squares right.', 'Then hop 1 square up.', 'Frog lands on the apple']] }],
      ['Turns', 'A whole turn goes right round. A half turn faces the other way. Clockwise is the way clock hands go.', clock(12, 15), 'One quarter turn is one step: up, right, down, left.', {
        'Turns': ['The arrow makes a quarter turn clockwise. Which way does it point now?', { t: 'arrow', dir: 'up' }, ['The arrow points up.', 'Clockwise goes up, right, down, left.', 'A quarter turn is 1 step, so now it points right.', 'A half turn is 2 steps. Three quarters is 3 steps.']] }],
    ] },
    // ---- Year 2 ----
    'y2-place': { title: 'Tens and ones to 100', parts: [
      ['Tens and ones', 'In a two-digit number, the first digit is the tens and the second digit is the ones.', blocks(46), '46 is 4 tens and 6 ones.', {
        'Read the blocks': ['What number is this?', blocks(53), ['Count the sticks in tens: 10, 20, 30, 40, 50.', 'Count the small cubes: 1, 2, 3.', '50 + 3 = 53']],
        'Tens and ones': ['How many tens are in 72?', blocks(72), ['72 has two digits.', 'The first digit, 7, tells you the tens.', 'The second digit, 2, tells you the ones.', '72 has 7 tens.']] }],
      ['Split and build numbers', 'You can split a number in lots of ways. 45 is 40 and 5, or 30 and 15.', lines('45 = 40 + 5', '45 = 30 + 15'), 'Ten ones can be swapped for one ten.', {
        'Split a number': ['64 = 50 + ?', blocks(64), ['64 is 6 tens and 4 ones.', 'We have used 5 tens, or 50.', '1 ten and 4 ones are left. That is 14.', '50 + 14 = 64, so the missing number is 14.']],
        'Build a number': ['Which number has 3 tens and 15 ones?', null, ['3 tens make 30.', '15 ones is 1 more ten and 5 ones.', '30 + 15 = 45']] }],
      ['10 more and 10 less', 'Adding 10 changes the tens digit and not the ones digit.', jump(24, [10, 10, 10]), 'The ones digit stays the same.', {
        '10 more and 10 less': ['What is 10 less than 58?', jump(58, [-10], true), ['Less means go down.', '58 has 5 tens. One ten less is 4 tens.', 'The 8 ones stay the same, so it is 48.']] }],
      ['Compare numbers', '< means smaller than. > means bigger than. The wide end always faces the bigger number.', lines('15 < 40', '40 > 15'), 'Compare the tens first. Then the ones.', {
        'Compare numbers': ['Which sign goes in the gap? 47 ? 42', null, ['Both numbers have 4 tens.', 'So look at the ones. 7 is more than 2.', '47 is bigger than 42.', 'The wide end faces 47, so the sign is >']] }],
      ['Count in steps', 'Find how much the numbers go up or down each time. Every step is the same.', jump(0, [3, 3, 3, 3]), 'Find one step. Then do it again.', {
        'Count in 2s, 5s and 10s': ['20, 25, 30, 35, ?', jump(20, [5, 5, 5, 5], true), ['From 20 to 25 is 5 more.', 'It goes up in 5s.', '35 + 5 = 40']],
        'Count in 3s': ['12, 15, 18, 21, ?', jump(12, [3, 3, 3, 3], true), ['From 12 to 15 is 3 more.', 'It goes up in 3s.', '21 + 3 = 24']],
        'Count back': ['64, 54, 44, 34, ?', jump(64, [-10, -10, -10, -10], true), ['The numbers get smaller.', 'From 64 to 54 is 10 less.', '34 − 10 = 24']] }],
      ['Put numbers in order', 'Look at the tens first. If the tens are the same, look at the ones.', lines('34, 52, 58', 'smallest to biggest'), 'Tens first. Then ones.', {
        'Order numbers': ['Which list goes from smallest to biggest?', lines('47, 82, 41'), ['47 and 41 have 4 tens. 82 has 8 tens, so it is the biggest.', '41 has 1 one and 47 has 7 ones, so 41 is smaller than 47.', 'The order is 41, 47, 82']] }],
      ['Number lines', 'Look at the two ends of the line. Then find out how much each jump is.', { t: 'nline', low: 0, high: 100, parts: 10, at: 7 }, 'What is one jump? Then count the jumps.', {
        'Number line': ['What number is the arrow pointing to?', { t: 'nline', low: 30, high: 40, parts: 10, at: 6 }, ['The line goes from 30 to 40 in 10 jumps. Each jump is 1.', 'Count the jumps to the arrow. There are 6.', '30 + 6 = 36']] }],
    ] },
    'y2-addsub': { title: 'Add and take away to 100', parts: [
      ['Add or take ones and tens', 'To add tens, only the tens change. To add ones, count on. Taking away works the same way.', jump(34, [10, 10]), 'Work with one kind at a time: tens or ones.', {
        'Add ones or tens': ['36 + 40 = ?', jump(36, [10, 10, 10, 10], true), ['40 is 4 tens.', '36 has 3 tens. 3 tens and 4 tens make 7 tens.', 'The 6 ones stay the same.', '36 + 40 = 76']] }],
      ['Two-digit sums', 'Split the second number into tens and ones. Do the tens first. Then do the ones.', jump(34, [20, 5]), 'Tens first, then ones.', {
        'Two-digit sums': ['63 − 28 = ?', jump(63, [-20, -8], true), ['28 is 20 and 8.', 'Take away the tens. 63 − 20 = 43', 'Take away the ones. 43 − 8 = 35', '63 − 28 = 35']] }],
      ['Stories', '“Altogether” and “puts in more” mean add. “Gives away”, “left” and “how many more” mean take away.', null, 'Picture the story. Does the number go up or down?', {
        'Number stories': ['Owl has 45 beads and gives away 20. How many are left?', jump(45, [-20], true), ['Gives away means the number goes down.', 'So take away.', '45 − 20 = 25, so 25 are left.']],
        'Two-step stories': ['Bear has 25 shells and finds 14 more. Then Bear gives away 12. How many are left?', jump(25, [14]), ['There are two steps, so do them in order.', 'Finds more: 25 + 14 = 39', 'Gives away: 39 − 12 = 27, so 27 are left.']] }],
      ['Missing numbers', 'Adding and taking away undo each other. Use one to find the missing number in the other.', lines('30 + 12 = 42', '42 − 12 = 30'), 'Put your answer back in the sum to check it.', {
        'Missing numbers': ['? − 34 = 21', jump(21, [34], true), ['34 were taken away and 21 are left.', 'Put them back to find the start.', '21 + 34 = 55, so the missing number is 55.', 'Check: 55 − 34 = 21']] }],
      ['Add three numbers', 'You can add numbers in any order. Look for two that make 10.', jump(7, [3, 6]), 'Make 10 first.', {
        'Add three numbers': ['7 + 5 + 3 = ?', jump(7, [3, 5], true), ['7 and 3 make 10. Do them first.', '7 + 3 = 10', 'Now add the 5. 10 + 5 = 15']] }],
    ] },
    'y2-tables': { title: 'The 2, 5 and 10 times tables', parts: [
      ['Rows and times', '3 rows of 5 is 3 × 5. Count in 5s three times.', { t: 'array', rows: 3, cols: 5 }, '× means lots of.', {
        'Times tables with rows': ['4 × 5 = ?', { t: 'array', rows: 4, cols: 5 }, ['There are 4 rows with 5 in each.', 'Count in 5s four times: 5, 10, 15, 20.', '4 × 5 = 20']],
        'Times tables': ['7 × 10 = ?', null, ['7 × 10 is 7 tens.', 'Count: 10, 20, 30, 40, 50, 60, 70.', '7 × 10 = 70']],
        'Times stories': ['There are 6 bags with 5 cards in each. How many altogether?', plates(6, 5), ['There are 6 equal groups of 5.', 'So the sum is 6 × 5.', 'Count in 5s: 5, 10, 15, 20, 25, 30.', '6 × 5 = 30']] }],
      ['Swap the numbers', '3 rows of 5 and 5 rows of 3 have the same total. You can times in any order.', lines('3 × 5 = 15', '5 × 3 = 15'), 'Swap them and the answer stays the same.', {
        'Swap the numbers': ['5 × 8 = 8 × ?', null, ['Both sides must be equal.', 'The same two numbers are used, just swapped.', '5 × 8 = 40 and 8 × 5 = 40, so the missing number is 5.']] }],
      ['Missing numbers', 'Count in steps until you get to the total. The number of steps is the missing number.', jump(0, [5, 5, 5]), 'Dividing undoes times.', {
        'Missing numbers': ['? × 5 = 35', jump(0, [5, 5, 5, 5, 5, 5, 5]), ['How many 5s make 35?', 'Count in 5s: 5, 10, 15, 20, 25, 30, 35.', 'That was 7 steps, so the missing number is 7.']] }],
      ['Odd and even', 'Even numbers can be put in pairs. They end in 0, 2, 4, 6 or 8. Odd numbers end in 1, 3, 5, 7 or 9.', { t: 'share', n: 8, by: 4 }, 'Only look at the last digit.', {
        'Odd and even': ['Which number is even?', lines('23', '38', '45'), ['Look at the last digit of each number.', '23 ends in 3 and 45 ends in 5. They are odd.', '38 ends in 8, so the even number is 38.']] }],
      ['Stories with two steps', 'Do the equal groups first. Then add or take away.', plates(3, 5), 'Read to the end. Is there one more thing to do?', {
        'Two-step stories': ['Fox has 4 bags with 10 beads in each. 3 beads get lost. How many are left?', null, ['First find how many there are. 4 × 10 = 40', 'Lost means take away.', '40 − 3 = 37, so 37 are left.']] }],
    ] },
    'y2-div': { title: 'Dividing and sharing', parts: [
      ['Share or make groups', '12 ÷ 2 can mean share 12 between 2, or see how many 2s are in 12. The answer is the same.', { t: 'share', n: 12, by: 2 }, '÷ means split into equal groups.', {
        'Share into rows': ['15 ÷ 5 = ?', { t: 'share', n: 15, by: 5 }, ['Share 15 dots into equal rows of 5.', 'Count the rows: 5, 10, 15. That is 3 rows.', '15 ÷ 5 = 3']],
        'Sharing stories': ['20 apples are shared equally between 5 friends. How many each?', { t: 'share', n: 20, by: 4 }, ['Shared equally means divide.', 'Make a row for each friend. Each of the 5 rows gets 4.', '20 ÷ 5 = 4, so they get 4 each.']] }],
      ['Use your times tables', 'Dividing undoes times. If 6 × 5 = 30, then 30 ÷ 5 = 6.', lines('6 × 5 = 30', '30 ÷ 5 = 6'), 'Ask: how many of these make that?', {
        'Divide by 2, 5 and 10': ['40 ÷ 5 = ?', null, ['How many 5s make 40?', 'Count in 5s: 5, 10, 15, 20, 25, 30, 35, 40. That is 8 fives.', '8 × 5 = 40, so 40 ÷ 5 = 8']],
        'Missing numbers': ['? ÷ 2 = 9', null, ['A number was split into 2 groups of 9.', 'Put the groups back together. 9 × 2 = 18', 'The missing number is 18.', 'Check: 18 ÷ 2 = 9']] }],
      ['Stories with two steps', 'Put everything together first. Then share it.', { t: 'share', n: 10, by: 5 }, 'Add first, then divide.', {
        'Two-step stories': ['Duck puts 8 red cards and 6 blue cards together. They are shared equally between 2 friends. How many each?', groups(8, 6), ['Together means add. 8 + 6 = 14', 'Shared between 2 means divide by 2.', '14 ÷ 2 = 7, so they get 7 each.']] }],
    ] },
    'y2-frac': { title: 'Fractions', parts: [
      ['Name a fraction', 'The bottom number says how many equal parts there are. The top number says how many we have.', part(3, 4), 'Bottom: all the parts. Top: the blue parts.', {
        'Name the fraction': ['How much is blue?', part(1, 3), ['Count all the parts. There are 3, so the bottom is 3.', 'Count the blue parts. There is 1, so the top is 1.', 'It is 1/3']] }],
      ['Find a fraction of an amount', 'Divide by the bottom number. That gives you one part. Then take as many parts as the top number says.', { t: 'share', n: 12, by: 3 }, 'Divide by the bottom. Times by the top.', {
        'Fraction of a group': ['What is 1/4 of 8?', { t: 'share', n: 8, by: 2 }, ['The bottom is 4, so make 4 equal rows.', 'Each row has 2.', '8 ÷ 4 = 2']],
        'Fraction of a number': ['What is 3/4 of 12?', { t: 'share', n: 12, by: 3 }, ['Find 1/4 first. 12 ÷ 4 = 3', 'We want 3 of the 4 parts.', '3 × 3 = 9']] }],
      ['Back to the whole', 'If one third is 5, the whole is 3 lots of 5.', plates(3, 5), 'Times by the bottom number to get the whole.', {
        'Find the whole': ['A quarter of a number is 6. What is the number?', plates(4, 6), ['One quarter is 6.', 'The whole is 4 quarters.', '4 × 6 = 24, so the number is 24.']] }],
      ['Equal fractions', 'Two fractions can look different but be the same size. 1/2 and 2/4 are the same.', { t: 'same', n: 1, d: 2, k: 2 }, 'Do the same to the top and the bottom.', {
        'Equal fractions': ['1/2 = ?/8', { t: 'same', n: 1, d: 2, k: 4 }, ['The bottom goes from 2 to 8. That is 4 times as many parts.', 'The top must be 4 times as many too.', '1 × 4 = 4, so 1/2 = 4/8.']] }],
    ] },
    'y2-time': { title: 'Telling the time', parts: [
      ['Quarters of an hour', 'The long hand on 12 is o’clock. On 3 it is quarter past. On 6 it is half past. On 9 it is quarter to the next hour.', clock(2, 15), '12, 3, 6, 9: o’clock, quarter past, half past, quarter to.', {
        'O’clock and half past': ['What time is it?', clock(9, 30), ['The long hand is on 6, so it is half past.', 'The short hand has gone past 9.', 'It is half past 9']],
        'Quarter past and quarter to': ['What time is it?', clock(6, 45), ['The long hand is on 9, so it is quarter to.', 'The short hand is nearly at 7.', 'It is quarter to 7']] }],
      ['Five-minute times', 'From one number to the next is 5 minutes. After half past, count back from the next hour.', clock(5, 20), 'Right side of the clock is past. Left side is to.', {
        'Five-minute times': ['What time is it?', clock(1, 50), ['The long hand is on 10. That is on the left side, so it is “to”.', 'Count in 5s back from 12: 5, 10. That is 10 minutes to.', 'The short hand is nearly at 2.', 'It is 10 to 2']] }],
      ['Later and earlier', 'For later, move the long hand on. For ago, move it back. Each number is 5 minutes.', clock(4, 0), 'Count in 5s round the clock.', {
        'Minutes later and earlier': ['What time will it be in 10 minutes?', clock(8, 20), ['Now it is 20 past 8.', '10 minutes is 2 numbers on. The long hand moves from 4 to 6.', 'It will be half past 8']] }],
      ['Time facts', 'Learn these. Then times to find more.', lines('1 minute = 60 seconds', '1 hour = 60 minutes', '1 day = 24 hours', '1 week = 7 days'), '60 minutes, 24 hours, 7 days.', {
        'Time facts': ['How many days are in 4 weeks?', null, ['1 week has 7 days.', 'We want 4 lots of 7.', '7 + 7 + 7 + 7 = 28, so there are 28 days.']] }],
    ] },
    'y2-money': { title: 'Money and change', parts: [
      ['Add coins and notes', 'Put the money in order, biggest first. Then count on.', coins(50, 20, 5), 'Biggest first. Keep pounds and pence apart.', {
        'Add coins': ['How much money?', coins(20, 10, 5, 2), ['Start with 20p.', 'Count on: 30, then 35, then 37.', '20 + 10 + 5 + 2 = 37, so it is 37p.']],
        'Add pounds': ['How many pounds?', coins(1000, 500, 200), ['£10 is the biggest.', 'Count on: £15, then £17.', '10 + 5 + 2 = 17, so it is £17.']] }],
      ['Add prices', 'To find the cost of two things, add the prices. Tens first, then ones.', jump(32, [20, 5]), 'Altogether means add.', {
        'Add prices': ['A pen costs 35p and a card costs 27p. How much altogether?', jump(35, [20, 7], true), ['Add the tens of 27. 35 + 20 = 55', 'Add the ones. 55 + 7 = 62', 'It costs 62p altogether.']] }],
      ['Find the change', 'Change is the money you get back. Take the price away from what you paid. £1 is 100p.', jump(12, [8]), 'You can count up from the price to what you paid.', {
        'Find the change': ['You pay with 50p for a toy that costs 35p. How much change?', jump(35, [5, 10]), ['Count up from 35 to 50.', '35 and 5 is 40. 40 and 10 is 50.', '5 + 10 = 15, so the change is 15p.', 'Check: 50 − 35 = 15']] }],
      ['The same amount', 'You can make the same amount with other coins. One 20p is the same as two 10p coins.', coins(10, 10), 'Find the total first. Then look for coins with that total.', {
        'Same amount': ['Which coins make the same amount?', coins(20, 20, 5), ['The picture shows 20 + 20 + 5 = 45, so 45p.', 'Look for other coins that make 45p.', 'The answer is 20p + 10p + 10p + 5p']] }],
    ] },
    'y2-shape': { title: 'Shapes and symmetry', parts: [
      ['Flat shapes', 'Count the sides: 3 triangle, 4 square or rectangle, 5 pentagon, 6 hexagon, 8 octagon.', { t: 'mix', items: ['triangle', 'square', 'pentagon', 'hexagon', 'octagon'] }, 'Sides and corners are the same number.', {
        'Sides and corners': ['How many corners does a hexagon have?', shape('hexagon'), ['Mark where you start.', 'Touch each corner once: 1, 2, 3, 4, 5, 6.', 'A hexagon has 6 corners.']],
        'Sort shapes': ['How many pentagons?', { t: 'mix', items: ['pentagon', 'hexagon', 'square', 'pentagon', 'octagon', 'triangle', 'pentagon'] }, ['A pentagon has 5 sides.', 'Check the sides of each shape.', 'There are 3 pentagons.']] }],
      ['Solid shapes', 'A face is a flat side. An edge is where two faces meet. A corner is a point.', shape('cuboid'), 'Do not forget the ones hidden at the back.', {
        'Faces, edges and corners': ['How many edges does this cube have?', shape('cube'), ['Count the edges round the top. There are 4.', 'Count the edges round the bottom. There are 4.', 'Count the edges going up. There are 4.', '4 + 4 + 4 = 12, so there are 12 edges.']],
        'Shape riddles': ['I have 1 round face and a point. What am I?', { t: 'solids', names: ['cube', 'sphere', 'cylinder', 'cone', 'pyramid'] }, ['A sphere has no flat faces. It rolls any way.', 'A cylinder has 2 round faces.', '1 round face and a point is a cone']] }],
      ['Symmetry', 'Fold a shape on a line. If both sides match, it is a line of symmetry.', { t: 'poly', name: 'heart', line: 'v' }, 'Think of folding the paper.', {
        'Symmetry': ['Do both sides of the dashed line match?', { t: 'poly', name: 'isosceles', line: 'v' }, ['Think of folding on the dashed line.', 'The left side would land on the right side.', 'They match, so the answer is yes']] }],
      ['Turns', 'A quarter turn is 1 right angle. A half turn is 2. A three-quarter turn is 3.', { t: 'clock', h: 12, m: 15 }, 'Clockwise goes the same way as clock hands.', {
        'Turns': ['The arrow makes a three-quarter turn clockwise. Which way does it point now?', { t: 'arrow', dir: 'up' }, ['Clockwise from up goes right, then down, then left.', 'Three-quarters is 3 right angles, so go 3 steps.', 'It ends up pointing left']] }],
    ] },
    'y2-measure': { title: 'Units and measuring', parts: [
      ['Choose the unit', 'Length is in cm or m. Weight is in g or kg. Water is in ml or litres (l). Heat is in °C.', lines('100 cm = 1 m', '1,000 g = 1 kg', '1,000 ml = 1 l'), 'Small things: cm, g, ml. Big things: m, kg, l.', {
        'Choose the unit': ['Which unit is best for how heavy a dog is?', null, ['How heavy means g or kg.', 'g is for very light things, like a grape.', 'A dog is heavy, so the best unit is kg']] }],
      ['Read a ruler', 'Put one end at 0. Read the number at the other end.', { t: 'ruler', len: 6 }, 'Start at 0, not at 1.', {
        'Use a ruler': ['How long is the pencil?', { t: 'ruler', len: 9 }, ['The pencil starts at 0.', 'Look straight down from its tip.', 'It ends at 9, so it is 9 cm long.']] }],
      ['Read a scale', 'Look at the numbers next to the line. Then work out what one small mark is worth.', { t: 'jug', max: 1000, step: 100, v: 300 }, 'Find what one mark is worth first.', {
        'Read a jug': ['How much water is in the jug?', { t: 'jug', max: 1000, step: 100, v: 600 }, ['The marks go up in 100s.', 'Find the top of the water. Go across.', 'It is at 600, so there is 600 ml.']],
        'Read a thermometer': ['What is the temperature?', { t: 'thermo', v: 14 }, ['Each small mark is 1°C.', 'The red line has gone past 10 by 4 marks.', '10 + 4 = 14, so it is 14°C.']],
        'Read a scale': ['How heavy is it?', { t: 'dial', max: 1000, v: 450 }, ['The numbers go up in 100s.', 'The small mark between two numbers is 50.', 'The hand is half way from 400 to 500, so it is 450 g.']] }],
      ['Compare and work out', 'When the units are the same, compare the numbers. More means add. Less means take away.', null, 'Check the units match first.', {
        'Compare measures': ['Which sign goes in the gap? 65 g ? 38 g', null, ['Both are in g, so compare the numbers.', '65 has more tens, so it is bigger.', 'The wide end faces 65, so the sign is >']],
        'Measuring stories': ['A blue ribbon is 46 cm. A red ribbon is 18 cm less. How long is the red one?', jump(46, [-10, -8], true), ['Less means take away.', '46 − 10 = 36', '36 − 8 = 28, so the red ribbon is 28 cm.']] }],
    ] },
    'y2-data': { title: 'Tallies, pictograms and tables', parts: [
      ['Read a tally or a pictogram', 'In a tally, a bundle is 5. In a pictogram, each circle stands for one thing, unless the key says more.', chart('tally', 'Pets', PETS, [7, 4, 5, 9], 1, 9), 'Count tally bundles in 5s.', {
        'Read a chart': ['How many for Dog?', chart('tally', 'Pets', PETS, [3, 8, 6, 5], 1, 9), ['Find the row for Dog.', 'One bundle is 5. Then there are 3 more.', '5 + 3 = 8']],
        'Most and fewest': ['Which has the most?', chart('picto', 'Favourite fruit', FRUIT, [4, 7, 2, 5], 1, 9), ['The most is the longest row. The fewest is the shortest row.', 'Pear has 7, which is more than all the others.', 'The most is for Pear']] }],
      ['When a picture is worth more', 'The key tells you what one circle is worth. If one circle is 2, then half a circle is 1.', chart('picto', 'Pets', PETS, [4, 8, 6, 2], 2, 14), 'Look at the key first.', {
        'Read a pictogram': ['How many for Plum?', chart('picto', 'Favourite fruit', FRUIT, [6, 4, 10, 8], 2, 14), ['The key says each circle is 2.', 'Plum has 5 circles.', 'Count in 2s: 2, 4, 6, 8, 10. So it is 10.']] }],
      ['How many more?', 'Read both rows. Then take the smaller number away from the bigger one.', chart('picto', 'Trees in the park', TREES, [8, 5, 3, 6], 1, 9), 'More than means find the gap.', {
        'How many more': ['How many more for Oak than Elm?', chart('picto', 'Trees in the park', TREES, [9, 5, 3, 6], 1, 9), ['Oak has 9. Elm has 3.', 'Find the gap. Take away.', '9 − 3 = 6']] }],
      ['Add from a chart', 'Read each number first. Write it down. Then add.', chart('table', 'Ice creams sold', ICES, [6, 9, 4, 8], 1, 12), 'Altogether means add.', {
        'Add from a table': ['How many for Mint and Fudge altogether?', chart('table', 'Ice creams sold', ICES, [11, 7, 5, 8], 1, 12), ['Find Mint. It is 11.', 'Find Fudge. It is 8.', '11 + 8 = 19']],
        'Add from a pictogram': ['How many for Cat and Fish altogether?', chart('picto', 'Pets', PETS, [40, 20, 25, 50], 10, 70), ['Each circle is 10, so half a circle is 5.', 'Cat is 40. Fish is 25.', '40 + 25 = 65']],
        'Count a tally': ['How many altogether?', chart('tally', 'Pets', PETS, [6, 4, 8, 2], 1, 9), ['Read each row: 6, 4, 8 and 2.', 'Make tens. 6 + 4 = 10 and 8 + 2 = 10', '10 + 10 = 20']] }],
    ] },
    // ---- Year 3 ----
    'y3-place': { title: 'Numbers to 1,000', parts: [
      ['Hundreds, tens and ones', 'In a three-digit number, the digits are hundreds, tens and ones. 345 is 300, 40 and 5.', blocks(345), 'Where a digit sits tells you what it is worth.', {
        'Read the blocks': ['What number is this?', blocks(236), ['2 big squares make 200.', '3 sticks make 30. 6 small cubes make 6.', '200 + 30 + 6 = 236']],
        'What a digit is worth': ['What is the 7 worth in 374?', lines('300 + 70 + 4'), ['3 is in the hundreds place. 7 is in the tens place.', '7 tens is 70.', 'The 7 is worth 70.']],
        'Split a number': ['500 + ? + 8 = 548', lines('500 + 40 + 8 = 548'), ['The 5 hundreds and the 8 ones are there.', 'The tens are missing. 548 has 4 tens.', '4 tens is 40, so the missing number is 40.']] }],
      ['10 or 100 more and less', 'Adding 10 changes the tens. Adding 100 changes the hundreds. At 9 tens, one more ten makes a new hundred.', jump(180, [10, 10, 10]), 'Change one place at a time.', {
        '10 or 100 more and less': ['What is 10 more than 395?', jump(395, [10], true), ['395 has 9 tens in the middle.', '9 tens and 1 more ten is 10 tens, or 100.', 'So the hundreds go up by 1. 395 + 10 = 405']] }],
      ['Count in steps', 'Find the step between two numbers. Then do the same step again.', jump(0, [8, 8, 8, 8]), 'Up means add the step. Down means take it away.', {
        'Count in 50s and 100s': ['200, 250, 300, 350, ?', jump(200, [50, 50, 50, 50], true), ['From 200 to 250 is 50 more.', '350 + 50 = 400', 'The next number is 400.']],
        'Count in 4s, 8s and 50s': ['16, 24, 32, 40, ?', jump(16, [8, 8, 8, 8], true), ['From 16 to 24 is 8 more.', '40 + 8 = 48', 'The next number is 48.']],
        'Count back': ['432, 422, 412, 402, ?', jump(432, [-10, -10, -10, -10], true), ['The numbers go down by 10.', 'Take care when you cross a hundred.', '402 − 10 = 392']] }],
      ['Compare and order', 'Compare the hundreds first. If they match, compare the tens. Then the ones.', lines('528 > 519'), 'Start from the left.', {
        'Compare numbers': ['Which sign goes in the gap? 463 ? 481', null, ['The hundreds match. Both are 4.', 'Look at the tens. 6 is less than 8.', '463 is smaller. The point faces it, so the sign is <']],
        'Order numbers': ['Which is the smallest?', lines('618', '608', '680'), ['All three have 6 hundreds.', 'The tens are 1, 0 and 8. The smallest is 0.', 'The smallest number is 608.']] }],
      ['Number lines', 'Work out what one step on the line is worth. Then count the steps.', { t: 'nline', low: 200, high: 300, parts: 10, at: 4 }, 'Find what one step is worth.', {
        'Read a number line': ['What number is the arrow pointing to?', { t: 'nline', low: 300, high: 400, parts: 10, at: 7 }, ['From 300 to 400 is 100. There are 10 steps.', 'Each step is 10.', '7 steps is 70, so the arrow is at 370.']],
        'Estimate on a line': ['About what number is the arrow pointing to?', { t: 'nline', low: 600, high: 700, parts: 1, at: 0.8 }, ['There are no marks, so make your own. Half way is 650.', 'The arrow is past half way, and close to 700.', 'About 680 is a good guess.']] }],
    ] },
    'y3-addsub': { title: 'Add and subtract', parts: [
      ['Ones, tens or hundreds', 'Add ones to ones, tens to tens and hundreds to hundreds. Look out for a new ten or a new hundred.', jump(250, [30, 30]), 'Only change the place you are adding to.', {
        'Ones, tens or hundreds': ['364 + 50 = ?', jump(364, [40, 10], true), ['364 has 6 tens. Add 5 more tens.', '6 tens + 5 tens is 11 tens, or 110.', 'So 300 + 110 + 4 = 414']] }],
      ['Split the number', 'Split the second number into hundreds, tens and ones. Do them one at a time.', jump(245, [30, 6]), 'Hundreds, then tens, then ones.', {
        'Three-digit and two-digit': ['486 − 34 = ?', jump(486, [-30, -4], true), ['34 is 30 and 4.', '486 − 30 = 456', '456 − 4 = 452']] }],
      ['Set it out in columns', 'Line up the ones, tens and hundreds. Start with the ones. If a column makes 10 or more, carry 1.', { t: 'column', a: 347, op: '+', b: 128 }, 'Start on the right. To take away, you may need to swap 1 ten for 10 ones.', {
        'Three-digit sums': ['752 − 236 = ?', { t: 'column', a: 752, op: '−', b: 236 }, ['Ones: 2 is not enough to take away 6. Swap 1 ten for 10 ones. 12 − 6 = 6', 'Tens: there are 4 left. 4 − 3 = 1', 'Hundreds: 7 − 2 = 5', 'The answer is 516.']] }],
      ['Stories', 'Decide if the number goes up or down. “How many more” means find the gap, so take away.', null, 'Is there a second step? Read to the end.', {
        'Number stories': ['Fox has 254 cards. Owl has 30 cards. How many altogether?', jump(254, [30], true), ['Altogether means add.', '254 has 5 tens. 3 more tens makes 8 tens.', '254 + 30 = 284']],
        'Two-step stories': ['Bear has 240 beads and finds 85 more. Then Bear gives away 50. How many are left?', null, ['Finds more: 240 + 85 = 325', 'Gives away: 325 − 50 = 275', 'There are 275 left.']] }],
      ['Missing numbers', 'Add and subtract undo each other. Work backwards to find the gap.', lines('? + 40 = 100', '100 − 40 = 60'), 'Put your answer back in to check.', {
        'Missing numbers': ['600 − ? = 250', jump(250, [50, 300]), ['Something was taken from 600 to leave 250.', 'The gap is 600 − 250.', '600 − 250 = 350', 'Check: 600 − 350 = 250']] }],
    ] },
    'y3-tables': { title: 'The 3, 4 and 8 times tables', parts: [
      ['Build the tables', 'The 4s are double the 2s. The 8s are double the 4s. Use a fact you know to find a new one.', lines('6 × 2 = 12', '6 × 4 = 24', '6 × 8 = 48'), '2s, double for 4s, double again for 8s.', {
        'Times tables': ['7 × 4 = ?', { t: 'array', rows: 7, cols: 4 }, ['7 rows of 4.', '7 × 2 = 14. Double it.', '14 + 14 = 28, so 7 × 4 = 28']] }],
      ['Divide with tables', 'Dividing asks how many groups. Use the times table backwards.', lines('9 × 3 = 27', '27 ÷ 3 = 9'), 'One times fact gives you two divide facts.', {
        'Divide with tables': ['32 ÷ 8 = ?', null, ['How many 8s make 32?', 'Count in 8s: 8, 16, 24, 32. That is 4.', '32 ÷ 8 = 4']],
        'Missing numbers': ['? ÷ 4 = 9', null, ['A number split into 4s gives 9.', 'Work backwards with times. 9 × 4 = 36', 'The missing number is 36.', 'For a missing number in a times sum, divide.']] }],
      ['Stories', '“In each” with equal groups means times. “Shared” or “packed in” means divide.', plates(3, 4), 'Two steps? Do the times first.', {
        'Table stories': ['24 shells are packed in bags of 3. How many bags?', { t: 'share', n: 24, by: 3 }, ['How many 3s are in 24?', '8 × 3 = 24', '24 ÷ 3 = 8, so there are 8 bags.']],
        'Two-step stories': ['Owl has 6 bags with 4 cards in each. 5 cards get lost. How many are left?', null, ['First find them all. 6 × 4 = 24', 'Lost means take away.', '24 − 5 = 19']] }],
    ] },
    'y3-mult': { title: 'Bigger times and divide', parts: [
      ['Multiply two digits', 'Split the number into tens and ones. Times each part. Then add.', { t: 'box', top: ['20', '3'], side: ['4'], cells: [['80', '12']] }, 'Times the tens, times the ones, then add.', {
        'Multiply two digits': ['24 × 3 = ?', { t: 'box', top: ['20', '4'], side: ['3'], cells: [['60', '12']] }, ['24 is 20 and 4.', '20 × 3 = 60 and 4 × 3 = 12', '60 + 12 = 72']],
        'Two-step stories': ['Fox has 13 bags with 4 apples in each. 7 apples get lost. How many are left?', null, ['10 × 4 = 40 and 3 × 4 = 12', '40 + 12 = 52 apples.', 'Lost means take away. 52 − 7 = 45']] }],
      ['Divide bigger numbers', 'Split the number into parts that are easy to divide. Divide each part. Then add.', lines('84 = 80 + 4', '80 ÷ 4 = 20', '4 ÷ 4 = 1', '84 ÷ 4 = 21'), 'Break off a big, easy piece first.', {
        'Divide two digits': ['69 ÷ 3 = ?', null, ['69 is 60 and 9. Both are in the 3 times table.', '60 ÷ 3 = 20 and 9 ÷ 3 = 3', '20 + 3 = 23']],
        'Divide bigger numbers': ['92 ÷ 4 = ?', null, ['Break off 80, because 80 ÷ 4 = 20', 'That leaves 12, and 12 ÷ 4 = 3', '20 + 3 = 23']] }],
      ['Times as many', '“3 times as long” means 3 lots of the short one. To go back to the short one, divide.', { t: 'sticks', list: [{ label: 'A', len: 3 }, { label: 'B', len: 9 }], cubes: true }, 'To the big one: times. To the small one: divide.', {
        'Times as many': ['A bush is 15 cm tall. A tree is 4 times as tall. How tall is the tree?', null, ['The tree is 4 lots of 15.', '10 × 4 = 40 and 5 × 4 = 20', '40 + 20 = 60, so the tree is 60 cm.']],
        'Missing numbers': ['? × 3 = 72', null, ['A number times 3 is 72. Work backwards.', '72 ÷ 3. Split 72 into 60 and 12.', '20 + 4 = 24, so the missing number is 24.']] }],
    ] },
    'y3-frac': { title: 'Fractions', parts: [
      ['Name a fraction', 'The bottom number is how many equal parts. The top number is how many are blue. Ten equal parts are tenths.', part(7, 10), 'Bottom: all the parts. Top: the blue parts.', {
        'Name the fraction': ['How much is blue?', part(3, 5), ['There are 5 equal parts, so the bottom is 5.', '3 parts are blue, so the top is 3.', 'It is 3/5']],
        'Tenths': ['7 ÷ 10 = ?/10', part(7, 10), ['1 shared into 10 parts is 1/10.', '7 shared into 10 parts is 7 of those.', '7 ÷ 10 is 7/10, so the missing number is 7.']] }],
      ['Fraction of a number', 'Divide by the bottom to find one part. Then times by the top.', { t: 'share', n: 15, by: 5 }, 'Divide by the bottom. Times by the top.', {
        'Fraction of a number': ['What is 2/3 of 18?', { t: 'share', n: 18, by: 6 }, ['Find 1/3 first. 18 ÷ 3 = 6', 'We want 2 of those parts.', '2 × 6 = 12']] }],
      ['Add and subtract', 'When the bottoms match, add or take away the tops. The bottom stays the same.', part(5, 8), 'Never add the bottoms.', {
        'Add and subtract': ['2/7 + 3/7 = ?', part(2, 7), ['Both are sevenths, so the bottom stays 7.', 'Add the tops. 2 + 3 = 5', 'The answer is 5/7']],
        'Make a whole': ['5/8 + ? = 1', part(5, 8), ['One whole is 8 eighths, or 8/8.', 'We have 5 eighths. 8 − 5 = 3', 'We need 3 more eighths. That is 3/8']] }],
      ['Equal fractions', 'Times the top and the bottom by the same number. The fraction stays the same size.', { t: 'same', n: 2, d: 3, k: 2 }, 'Same to the top, same to the bottom.', {
        'Equal fractions': ['1/4 = ?/12', { t: 'same', n: 1, d: 4, k: 3 }, ['4 was multiplied by 3 to make 12.', 'Do the same to the top. 1 × 3 = 3', '1/4 = 3/12, so the missing number is 3.']] }],
      ['Compare fractions', 'Same bottom: more parts is bigger. Same top 1: a bigger bottom means smaller pieces, so 1/8 is smaller than 1/3.', { t: 'same', n: 1, d: 2, k: 4 }, 'More pieces in a whole means smaller pieces.', {
        'Compare fractions': ['Which sign goes in the gap? 1/3 ? 1/6', null, ['Both have 1 part.', 'Thirds are bigger pieces than sixths, because there are fewer of them.', '1/3 is bigger, so the sign is >']] }],
    ] },
    'y3-perim': { title: 'Perimeter and measures', parts: [
      ['All the way round', 'Perimeter is how far it is all the way round the edge. Add every side.', { t: 'rect', w: 6, h: 3 }, 'Start at one corner and go right round.', {
        'Rectangles': ['What is the perimeter?', { t: 'rect', w: 8, h: 5 }, ['Go round the edge and add all 4 sides.', '8 + 5 + 8 + 5 = 26', 'The perimeter is 26 cm.']],
        'Triangles': ['What is the perimeter?', { t: 'triangle', a: 7, b: 8, c: 9 }, ['A triangle has 3 sides.', '7 + 8 + 9 = 24', 'The perimeter is 24 cm.']] }],
      ['When the sides are equal', 'If all the sides are the same, times one side by the number of sides.', shape('square', '6 cm'), 'Count the sides first.', {
        'Equal sides': ['All the sides are the same. What is the perimeter?', shape('pentagon', '7 cm'), ['A pentagon has 5 sides. Each is 7 cm.', '5 × 7 = 35', 'The perimeter is 35 cm.']] }],
      ['Shapes with more sides', 'An L shape has 6 sides. Add them all. Tick each one as you go.', { t: 'ell', W: 8, H: 7, cw: 4, ch: 3, all: true }, 'Tick each side so you do not miss one.', {
        'L shapes': ['What is the perimeter?', { t: 'ell', W: 9, H: 8, cw: 5, ch: 4, all: true }, ['There are 6 sides: 9, 8, 4, 4, 5 and 4.', '9 + 8 = 17 and 4 + 4 + 5 + 4 = 17', '17 + 17 = 34, so it is 34 cm.']] }],
      ['Find a missing side', 'Take away the two long sides. What is left is the two short sides together.', { t: 'rect', w: 7, h: 4 }, 'Take away both long sides, then halve.', {
        'Missing sides': ['A rectangle has a perimeter of 24 cm. Its long side is 8 cm. How long is its short side?', null, ['The two long sides are 8 + 8 = 16', '24 − 16 = 8 is left for the two short sides.', '8 ÷ 2 = 4, so the short side is 4 cm.']] }],
      ['Read a scale', 'Find out what each line is worth. If you are half way between two lines, go up half a step.', { t: 'jug', max: 1000, step: 100, v: 450 }, 'What is each line worth?', {
        'Read a scale': ['How heavy is it?', { t: 'dial', max: 1000, v: 350 }, ['The hand has gone past 300 but not as far as 400.', 'It is half way, so add 50.', '300 + 50 = 350 g.']] }],
      ['Change units', '1 cm is 10 mm. 1 m is 100 cm. 1 km is 1,000 m. 1 kg is 1,000 g. 1 litre is 1,000 ml.', lines('1 m is 100 cm', '1 kg is 1,000 g', '1 litre is 1,000 ml'), 'Change to the same unit before you compare.', {
        'Change units': ['3 m 25 cm = ? cm', null, ['1 m is 100 cm.', '3 × 100 = 300', '300 + 25 = 325 cm.']],
        'Compare measures': ['Which sign goes in the gap? 2 kg ? 1,800 g', null, ['Change 2 kg into g. It is 2,000 g.', '2,000 is bigger than 1,800.', 'The wide end faces the bigger one, so the sign is >']] }],
      ['Measuring stories', 'Length is how long, mass is how heavy, and capacity is how much it holds. Add or take away as you do with numbers.', { t: 'jug', max: 1000, step: 100, v: 800 }, 'Check the units match first.', {
        'Measuring stories': ['A rope is 2 m long. Bear cuts off 60 cm. How many cm are left?', null, ['The units do not match. Change 2 m into 200 cm.', 'Cut off means take away.', '200 − 60 = 140 cm.']] }],
    ] },
    'y3-time': { title: 'Time', parts: [
      ['Read a clock', 'Each small mark is 1 minute. Each number is 5 minutes. Past half past, count the minutes to the next hour.', clock(10, 20), 'Count in 5s round the numbers.', {
        'Read a clock': ['What time is it?', clock(2, 35), ['The long hand is on 7, on the left side, so it is “to”.', 'Count in 5s from 12 back to 7: 5, 10, 15, 20, 25.', 'The next hour is 3. It is 25 to 3']],
        'Roman numeral clocks': ['What time is it?', clock(4, 0, true), ['V is 5 and X is 10. I is 1.', 'A small letter in front takes away, so IV is 4 and IX is 9.', 'The hands point to XII and IV. It is 4 o’clock']] }],
      ['The 24-hour clock', 'After 12 noon, keep counting: 1 pm is 13:00, 2 pm is 14:00. In the morning the numbers stay the same.', lines('1 pm is 13:00', '6 pm is 18:00', '11 pm is 23:00'), 'For pm, add 12 to the hour. To go back, take 12 away.', {
        '24-hour clock': ['What is 4:25 pm on a 24-hour clock?', null, ['pm means after noon, so add 12 to the hour.', '4 + 12 = 16', 'The minutes stay the same. It is 16:25']] }],
      ['Time facts', 'Learn these facts, then times to find more.', lines('60 seconds = 1 minute', '60 minutes = 1 hour', '24 hours = 1 day', '7 days = 1 week', '12 months = 1 year'), 'Pick the fact, then times.', {
        'Time facts': ['How many minutes are in 3 hours?', null, ['1 hour is 60 minutes.', 'We want 3 lots of 60.', '3 × 60 = 180, so it is 180 minutes.']],
        'Days in a month': ['How many days are in September?', lines('30 days: April, June,', 'September, November', '28 or 29 days: February', '31 days: all the rest'), ['Four months have 30 days: April, June, September and November.', 'February has 28, or 29 in a leap year. The rest have 31.', 'September has 30 days.']] }],
      ['How long does it take?', 'Count on to the next hour first. Then count the rest.', lines('10:40 to 11:00 is 20 minutes', '11:00 to 11:15 is 15 minutes', '20 + 15 = 35 minutes'), 'Stop at the hour on the way.', {
        'How long': ['A film starts at 14:45 and ends at 16:10. How many minutes does it last?', null, ['14:45 to 15:00 is 15 minutes.', '15:00 to 16:00 is 60 minutes. Then 10 more.', '15 + 60 + 10 = 85 minutes.']] }],
    ] },
    'y3-money': { title: 'Money', parts: [
      ['Pounds and pence', '£1 is 100p. To turn pounds into pence, times by 100.', coins(100, 50, 20), '£1 is 100p.', {
        'Pounds into pence': ['How many pence is £2 and 45p?', coins(200, 20, 20, 5), ['£2 is 200p.', 'Add the 45p. 200 + 45 = 245', 'It is 245p.']] }],
      ['Add prices', 'Add the pence. Add the pounds. If the pence make 100 or more, swap 100p for £1.', lines('60p + 50p = 110p', '110p is £1 and 10p'), 'Pence first, then pounds.', {
        'Add prices': ['A pen costs 45p and a pad costs 80p. How many pence altogether?', null, ['Altogether means add.', '45 + 80 = 125', 'It costs 125p. That is £1 and 25p.']],
        'Add pounds and pence': ['£3 and 60p + £2 and 70p = ?', null, ['Pence: 60 + 70 = 130. That is £1 and 30p.', 'Pounds: 3 + 2 = 5. Add the extra £1 to make £6.', 'Altogether it is £6 and 30p']] }],
      ['Find the change', 'Turn the pounds into pence. Then take away, or count up from the price.', jump(65, [5, 30]), '£1 is 100p, £2 is 200p, £5 is 500p.', {
        'Find the change': ['You pay with £2 for something that costs £1 and 35p. How many pence change?', jump(135, [5, 60]), ['£2 is 200p. The price is 135p.', 'Count up: 135 to 140 is 5. 140 to 200 is 60.', '5 + 60 = 65, so the change is 65p.']],
        'Two-step stories': ['Stamps cost 40p each. You buy 3 and pay with £2. How many pence change?', null, ['Find the cost first. 3 × 40 = 120', '£2 is 200p.', '200 − 120 = 80, so the change is 80p.']] }],
    ] },
    'y3-angles': { title: 'Angles, lines and solids', parts: [
      ['Right angles', 'A right angle is a square corner, like the corner of a page. An angle is smaller, bigger or the same.', { t: 'angle', deg: 90, tilt: 0 }, 'Hold the corner of a page against the angle.', {
        'Compare with a right angle': ['Is this angle smaller than, bigger than or the same as a right angle?', { t: 'angle', deg: 130, tilt: 0 }, ['Think of a square corner in the angle.', 'The angle opens wider than the corner.', 'So it is bigger']] }],
      ['Turns', 'A right angle is a quarter turn. 2 right angles make a half turn. 4 make a whole turn.', clock(12, 15), 'Quarter 1, half 2, three-quarter 3, whole 4.', {
        'Quarter turns': ['The arrow turns 3 right angles clockwise. Which way does it point now?', { t: 'arrow', dir: 'up' }, ['Clockwise goes up, right, down, left.', 'Start at up and go 3 steps: right, down, left.', 'It points left. Anticlockwise goes the other way.']],
        'Right angles in turns': ['How many right angles are in 2 three-quarter turns?', null, ['A three-quarter turn is 3 right angles.', 'There are 2 of them.', '2 × 3 = 6 right angles.']],
        'Turns on a clock': ['The minute hand moves from 2 to 8. How many right angles does it turn?', { t: 'clock', h: 6, m: 10 }, ['A right angle on a clock is 3 numbers.', 'From 2 to 8 is 6 numbers.', '6 ÷ 3 = 2 right angles.']] }],
      ['Parallel and perpendicular', 'Parallel lines stay the same distance apart and never meet. Perpendicular lines meet at a right angle.', { t: 'lines', kind: 'parallel', tilt: 0 }, 'Parallel is like train tracks.', {
        'Parallel and perpendicular': ['What are these lines?', { t: 'lines', kind: 'perpendicular', tilt: 0 }, ['Do they meet? Yes, so they are not parallel.', 'They make a square corner.', 'So the lines are perpendicular']] }],
      ['Solid shapes', 'Faces are flat. Edges are where two faces meet. Corners are the points.', shape('cuboid'), 'Count the top, the bottom and the sides.', {
        'Solid shapes': ['How many edges does this pyramid have?', shape('pyramid'), ['There are 4 edges round the square base.', '4 more edges go up to the point.', '4 + 4 = 8 edges.']] }],
      ['Horizontal and vertical', 'A horizontal line is flat, like the horizon. A vertical line goes straight up and down.', { t: 'lines', kind: 'one', tilt: 0 }, 'Horizontal, like the horizon.', {
        'Horizontal and vertical': ['Which word describes this line?', { t: 'lines', kind: 'one', tilt: 90 }, ['Is it flat? No.', 'Does it go straight up and down? Yes.', 'So the line is vertical']] }],
    ] },
    'y3-data': { title: 'Bar charts, pictograms and tables', parts: [
      ['Read a bar chart', 'Go to the top of the bar. Then go across to the number. Check what each step is worth.', chart('bars', 'Pets', PETS, [8, 12, 4, 10], 2, 18), 'Check the numbers up the side first.', {
        'Read a bar chart': ['How many for Fish?', chart('bars', 'Pets', PETS, [6, 10, 14, 8], 2, 18), ['The numbers up the side go up in 2s.', 'Find the bar for Fish. Go to its top.', 'Go across. It is at 14.']] }],
      ['Read a pictogram', 'The key tells you what each circle is worth. Half a circle is half of that.', chart('picto', 'Trees in the park', TREES, [16, 8, 20, 12], 4, 32), 'Look at the key first.', {
        'Read a pictogram': ['How many for Ash?', chart('picto', 'Trees in the park', TREES, [8, 18, 24, 12], 4, 32), ['Each circle is 4. Ash has 4 circles and a half.', '4 circles is 4 × 4 = 16. Half a circle is 2.', '16 + 2 = 18']] }],
      ['Read a table', 'Find the right row. Then read across. To find the most, compare every number.', chart('table', 'Favourite fruit', FRUIT, [21, 9, 34, 17], 1, 40), 'Check every row.', {
        'Read a table': ['Which has the fewest?', chart('table', 'Favourite fruit', FRUIT, [23, 18, 31, 27], 1, 40), ['Fewest means the smallest number.', 'Compare 23, 18, 31 and 27. The smallest is 18.', 'The fewest is for Pear']] }],
      ['Compare and add', '“How many more” means take away. “Altogether” means add. Read each number first.', null, 'Write the numbers down before you work it out.', {
        'How many more': ['How many more for Ash than Fir?', chart('bars', 'Trees in the park', TREES, [10, 16, 4, 6], 2, 18), ['Ash is 16. Fir is 6.', 'How many more means take away.', '16 − 6 = 10']],
        'Total from a chart': ['How many for Mint and Lemon altogether?', chart('bars', 'Ice creams sold', ICES, [60, 80, 30, 50], 10, 90), ['The numbers go up in 10s.', 'Mint is 60. Lemon is 80.', '60 + 80 = 140']],
        'Total from a table': ['How many altogether?', chart('table', 'Pets', PETS, [25, 15, 32, 18], 1, 40), ['Add all four: 25, 15, 32 and 18.', '25 + 15 = 40 and 32 + 18 = 50', '40 + 50 = 90']] }],
    ] },
  });
}

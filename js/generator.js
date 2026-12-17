/* Question generators for IQ_Web.
   generateQuestions() builds a fresh 30-question test: for each of the five areas and each
   difficulty level the calendar day selects two templates, which are filled with random content.
   Every generated question lists the correct option first (answer index 0); the app shuffles
   the options before showing them. */

/* ---------- random helpers ---------- */

function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function pick(arr) { return arr[rnd(0, arr.length - 1)]; }
function mix(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function sample(arr, n) { return mix(arr).slice(0, n); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* Correct numeric answer plus three distinct wrong ones, preferring the given candidates. */
function numOpts(ans, cands, min, max) {
  const lo = min === undefined ? 0 : min, hi = max === undefined ? Infinity : max;
  const out = [ans];
  cands.concat([ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, ans + 4, ans + 5]).forEach(function (c) {
    if (out.length < 4 && Number.isInteger(c) && c >= lo && c <= hi && out.indexOf(c) === -1) out.push(c);
  });
  return out;
}
function strs(arr) { return arr.map(String); }

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

/* ---------- logical ---------- */

const NAMES = ['Mara', 'Jo', 'Pim', 'Lena', 'Tariq', 'Sven', 'Ines', 'Kofi', 'Yuki', 'Noor', 'Dara', 'Emil'];
const NONSENSE = ['glims', 'torks', 'vells', 'brips', 'zarns', 'plods', 'quives', 'drems', 'snarps', 'felks', 'morbs', 'wibs', 'yats'];
const COMPARE = [
  { comp: 'taller', inv: 'shorter', top: 'tallest', bottom: 'shortest' },
  { comp: 'older', inv: 'younger', top: 'oldest', bottom: 'youngest' },
  { comp: 'faster', inv: 'slower', top: 'fastest', bottom: 'slowest' },
  { comp: 'heavier', inv: 'lighter', top: 'heaviest', bottom: 'lightest' }
];
const CONDITIONALS = [
  { p: 'it rains', q: 'the match is cancelled', P: 'It rained', notP: 'It did not rain', Q: 'The match was cancelled', notQ: 'The match was not cancelled', maybe: 'It may or may not have rained', other: 'The match was postponed' },
  { p: 'the alarm sounds', q: 'the doors lock', P: 'The alarm sounded', notP: 'The alarm did not sound', Q: 'The doors locked', notQ: 'The doors did not lock', maybe: 'The alarm may or may not have sounded', other: 'The doors are broken' },
  { p: 'the oven is on', q: 'the red light glows', P: 'The oven is on', notP: 'The oven is not on', Q: 'The red light is glowing', notQ: 'The red light is not glowing', maybe: 'The oven may or may not be on', other: 'The light is faulty' },
  { p: 'Sam passes the exam', q: 'Sam gets a certificate', P: 'Sam passed the exam', notP: 'Sam did not pass the exam', Q: 'Sam got a certificate', notQ: 'Sam did not get a certificate', maybe: 'Sam may or may not have passed the exam', other: 'Sam retook the exam' },
  { p: 'the river floods', q: 'the bridge closes', P: 'The river flooded', notP: 'The river did not flood', Q: 'The bridge closed', notQ: 'The bridge did not close', maybe: 'The river may or may not have flooded', other: 'The bridge was repaired' },
  { p: 'the battery is flat', q: 'the torch stays dark', P: 'The battery is flat', notP: 'The battery is not flat', Q: 'The torch stayed dark', notQ: 'The torch did not stay dark', maybe: 'The battery may or may not be flat', other: 'The torch is new' }
];
const BOX_ITEMS = [
  { a: 'apples', b: 'oranges', a1: 'an apple', b1: 'an orange' },
  { a: 'nuts', b: 'bolts', a1: 'a nut', b1: 'a bolt' },
  { a: 'pens', b: 'pencils', a1: 'a pen', b1: 'a pencil' },
  { a: 'coins', b: 'buttons', a1: 'a coin', b1: 'a button' },
  { a: 'spoons', b: 'forks', a1: 'a spoon', b1: 'a fork' }
];

function logChain() {
  const w = sample(NONSENSE, 3);
  return {
    prompt: 'All ' + w[0] + ' are ' + w[1] + '. All ' + w[1] + ' are ' + w[2] + '. Which statement must be true?',
    options: ['All ' + w[0] + ' are ' + w[2], 'All ' + w[2] + ' are ' + w[0], 'Some ' + w[1] + ' are not ' + w[2], 'No ' + w[0] + ' are ' + w[2]],
    explain: 'Every one of the ' + w[0] + ' is among the ' + w[1] + ', and every one of the ' + w[1] + ' is among the ' + w[2] + ', so all ' + w[0] + ' are ' + w[2] + '. The reverse does not follow.'
  };
}

function logOrder3() {
  const n = sample(NAMES, 3), c = pick(COMPARE), askTop = Math.random() < 0.5;
  const facts = mix([n[0] + ' is ' + c.comp + ' than ' + n[1] + '.', n[1] + ' is ' + c.comp + ' than ' + n[2] + '.']);
  const ans = askTop ? n[0] : n[2];
  return {
    prompt: facts.join(' ') + ' Who is the ' + (askTop ? c.top : c.bottom) + '?',
    options: [ans, n[1], askTop ? n[2] : n[0], 'It cannot be determined'],
    explain: 'From ' + c.top + ' to ' + c.bottom + ' the order is ' + n.join(', ') + '.'
  };
}

function logMember() {
  const w = sample(NONSENSE, 2), name = pick(NAMES), one = w[0].slice(0, -1), two = w[1].slice(0, -1);
  return {
    prompt: 'All ' + w[0] + ' are ' + w[1] + '. ' + name + ' is not a ' + two + '. Which statement must be true?',
    options: [name + ' is not a ' + one, name + ' is a ' + one, name + ' might be a ' + one, 'All ' + w[1] + ' are ' + w[0]],
    explain: 'Every ' + one + ' is a ' + two + '. Since ' + name + ' is not a ' + two + ', ' + name + ' cannot be a ' + one + '.'
  };
}

function logTollens() {
  const s = pick(CONDITIONALS);
  return {
    prompt: 'If ' + s.p + ', ' + s.q + '. ' + s.notQ + '. What follows?',
    options: [s.notP, s.P, s.maybe, s.other],
    explain: 'The rule says the first event always brings the second. The second did not happen, so the first cannot have happened. ' + s.notP + '.'
  };
}

function logConverse() {
  const s = pick(CONDITIONALS);
  return {
    prompt: 'If ' + s.p + ', ' + s.q + '. ' + s.Q + '. What follows?',
    options: [s.maybe, s.P, s.notP, s.other],
    explain: 'The rule only says what happens when ' + s.p + '. The result could also have another cause, so nothing certain follows.'
  };
}

function logLine5() {
  const n = sample(NAMES, 5);
  const clues = mix([
    n[0] + ' is ahead of ' + n[1] + '.',
    n[1] + ' is ahead of ' + n[3] + '.',
    n[4] + ' is behind ' + n[3] + '.',
    n[2] + ' stands between ' + n[1] + ' and ' + n[3] + '.'
  ]);
  const ask = pick([{ t: 'second in the line', i: 1 }, { t: 'in the middle of the line', i: 2 }, { t: 'fourth in the line', i: 3 }]);
  const others = sample(n.filter(function (x, i) { return i !== ask.i; }), 3);
  return {
    prompt: 'Five people stand in a single line. ' + clues.join(' ') + ' Who is ' + ask.t + '?',
    options: [n[ask.i]].concat(others),
    explain: 'The only possible order from front to back is ' + n.join(', ') + '.'
  };
}

function logSome() {
  const w = sample(NONSENSE, 3);
  return {
    prompt: 'Some ' + w[0] + ' are ' + w[1] + '. All ' + w[1] + ' are ' + w[2] + '. Which statement must be true?',
    options: ['Some ' + w[0] + ' are ' + w[2], 'All ' + w[0] + ' are ' + w[2], 'All ' + w[2] + ' are ' + w[0], 'No ' + w[2] + ' are ' + w[0]],
    explain: 'The ' + w[0] + ' that are ' + w[1] + ' must also be ' + w[2] + ', so at least some ' + w[0] + ' are ' + w[2] + '. Nothing is known about the rest.'
  };
}

function logNone() {
  const w = sample(NONSENSE, 3);
  return {
    prompt: 'No ' + w[0] + ' are ' + w[1] + '. All ' + w[2] + ' are ' + w[0] + '. Which statement must be true?',
    options: ['No ' + w[2] + ' are ' + w[1], 'Some ' + w[2] + ' are ' + w[1], 'All ' + w[1] + ' are ' + w[2], 'All ' + w[0] + ' are ' + w[2]],
    explain: 'All ' + w[2] + ' are ' + w[0] + ', and none of the ' + w[0] + ' are ' + w[1] + ', so no ' + w[2] + ' can be ' + w[1] + '.'
  };
}

function logBoxes() {
  const it = pick(BOX_ITEMS), drewA = Math.random() < 0.5;
  const drawn = drewA ? it.a : it.b, other = drewA ? it.b : it.a, drawn1 = drewA ? it.a1 : it.b1;
  const askOther = Math.random() < 0.5; // ask about the box labelled with the other item, or with the drawn item
  const onlyDrawn = 'Only ' + drawn, onlyOther = 'Only ' + other, mixed = cap(it.a) + ' and ' + it.b + ' mixed';
  const ans = askOther ? mixed : onlyOther;
  const rest = [onlyDrawn, onlyOther, mixed].filter(function (x) { return x !== ans; });
  return {
    prompt: 'Three boxes are labelled "' + cap(it.a) + '", "' + cap(it.b) + '" and "Mixed". Every label is wrong. You take one item from the box labelled "Mixed" and it is ' +
      drawn1 + '. What is in the box labelled "' + cap(askOther ? other : drawn) + '"?',
    options: [ans].concat(rest, ['It cannot be determined']),
    explain: 'The "Mixed" box is mislabelled, so it holds only ' + drawn + '. The "' + cap(other) + '" box cannot hold only ' + other +
      ', and the ' + drawn + ' are already placed, so it holds the mix. That leaves only ' + other + ' for the "' + cap(drawn) + '" box.'
  };
}

function logOrder4() {
  const n = sample(NAMES, 4), c = pick(COMPARE), askTop = Math.random() < 0.5; // true order: n0 > n1 > n2 > n3
  const facts = mix([
    n[1] + ' is ' + c.comp + ' than ' + n[2] + '.',
    n[3] + ' is ' + c.inv + ' than ' + n[2] + '.',
    n[0] + ' is ' + c.comp + ' than ' + n[1] + '.'
  ]);
  const ansI = askTop ? 1 : 2;
  return {
    prompt: facts.join(' ') + ' Who is the second ' + (askTop ? c.top : c.bottom) + '?',
    options: [n[ansI]].concat(n.filter(function (x, i) { return i !== ansI; })),
    explain: 'From ' + c.top + ' to ' + c.bottom + ' the order is ' + n.join(', ') + '.'
  };
}

/* ---------- numerical ---------- */

function seqPrompt(terms) { return 'What number comes next?  ' + terms.join(', ') + ', ?'; }

function numArith() {
  const s = rnd(1, 15), k = rnd(2, 9), t = [0, 1, 2, 3].map(function (i) { return s + i * k; }), ans = s + 4 * k;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [ans + 1, ans - 1, ans + k, ans - 2])),
    explain: 'Each number is ' + k + ' more than the one before: ' + t[3] + ' + ' + k + ' = ' + ans + '.' };
}

function numDown() {
  const k = rnd(3, 8), s = rnd(40, 70), t = [0, 1, 2, 3].map(function (i) { return s - i * k; }), ans = s - 4 * k;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [ans + 1, ans - 1, ans - k, ans + 2])),
    explain: 'Each number is ' + k + ' less than the one before: ' + t[3] + ' − ' + k + ' = ' + ans + '.' };
}

function numGeo() {
  const s = rnd(1, 5), r = pick([2, 3]), t = [0, 1, 2, 3].map(function (i) { return s * Math.pow(r, i); }), ans = t[3] * r;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [t[3] + (t[3] - t[2]), ans - s, ans + r, t[3] + t[2]])),
    explain: 'Each number is ' + (r === 2 ? 'double' : 'three times') + ' the one before: ' + t[3] + ' × ' + r + ' = ' + ans + '.' };
}

function numSquares() {
  const a = rnd(1, 4), k = rnd(0, 3), t = [0, 1, 2, 3, 4].map(function (i) { return (a + i) * (a + i) + k; }), n = a + 5, ans = n * n + k;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [ans - 1, t[4] + (t[4] - t[3]), ans + 2, (n + 1) * (n + 1) + k])),
    explain: (k ? 'Each number is a square number plus ' + k : 'These are consecutive square numbers') + ': ' + n + ' × ' + n + (k ? ' + ' + k : '') + ' = ' + ans + '.' };
}

function numDiscount() {
  let orig, pct, price;
  do { orig = pick([40, 50, 60, 80, 100, 120, 150, 200, 250]); pct = pick([10, 20, 25, 40, 50]); price = orig * (100 - pct) / 100; }
  while (!Number.isInteger(price));
  const item = pick(['jacket', 'lamp', 'backpack', 'pair of shoes', 'kettle', 'desk chair']);
  return {
    prompt: 'A ' + item + ' costs ' + price + ' after a ' + pct + '% discount. What was the original price?',
    options: strs(numOpts(orig, [price * (100 + pct) / 100, price + pct, orig + 10, orig - 5, orig + 20], price + 1)),
    explain: 'After a ' + pct + '% discount you pay ' + (100 - pct) + '% of the price. ' + price + ' ÷ ' + ((100 - pct) / 100) + ' = ' + orig + '.'
  };
}

function numAlternate() {
  const a = rnd(3, 7), b = rnd(1, a - 1), t = [rnd(2, 10)];
  for (let i = 0; i < 5; i++) t.push(t[i] + (i % 2 === 0 ? a : -b));
  const last = t[5], ans = last - b;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [last + a, ans + 1, ans - 1, last - a])),
    explain: 'The pattern alternates: add ' + a + ', then subtract ' + b + '. The next step is ' + last + ' − ' + b + ' = ' + ans + '.' };
}

function numGrowing() {
  const d = rnd(1, 4), t = [rnd(1, 9)];
  for (let i = 0; i < 4; i++) t.push(t[i] + d + i);
  const ans = t[4] + d + 4;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [t[4] + d + 3, ans + 1, ans + 2, ans - 2])),
    explain: 'The gaps grow by one each time (' + [0, 1, 2, 3].map(function (i) { return d + i; }).join(', ') + '), so the next gap is ' + (d + 4) + ': ' + t[4] + ' + ' + (d + 4) + ' = ' + ans + '.' };
}

function numDoubling() {
  const d = rnd(1, 3), t = [rnd(1, 6)];
  for (let i = 0; i < 4; i++) t.push(t[i] + d * Math.pow(2, i));
  const ans = t[4] + 16 * d;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [t[4] + 8 * d, ans - 1, ans + 1, ans + d])),
    explain: 'The gaps double each time (' + [1, 2, 4, 8].map(function (m) { return m * d; }).join(', ') + '), so the next gap is ' + 16 * d + ': ' + t[4] + ' + ' + 16 * d + ' = ' + ans + '.' };
}

function numMachines() {
  const k = pick([3, 4, 5, 6]), a = pick([2, 3]), b = pick([2, 3, 4]), M = k * a, P = M * b, ans = k * b;
  return {
    prompt: k + ' machines make ' + k + ' parts in ' + k + ' minutes. How many minutes do ' + M + ' machines need to make ' + P + ' parts?',
    options: strs(numOpts(ans, [k, P, k * a * b, M, ans * 2])),
    explain: 'One machine makes one part in ' + k + ' minutes. ' + M + ' machines make ' + M + ' parts in ' + k + ' minutes, so ' + P + ' parts take ' + ans + ' minutes.'
  };
}

function numFib() {
  const t = [rnd(1, 4), rnd(1, 5)];
  for (let i = 2; i < 6; i++) t.push(t[i - 1] + t[i - 2]);
  const ans = t[4] + t[5];
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [t[5] + t[3], ans + 1, ans - 1, t[5] * 2])),
    explain: 'Each number is the sum of the two before it: ' + t[4] + ' + ' + t[5] + ' = ' + ans + '.' };
}

function numMulAdd() {
  const m = pick([2, 3]), c = rnd(1, 3), len = m === 2 ? 5 : 4, t = [rnd(1, 4)];
  for (let i = 1; i < len; i++) t.push(t[i - 1] * m + c);
  const last = t[len - 1], ans = last * m + c;
  return { prompt: seqPrompt(t), options: strs(numOpts(ans, [last * m, ans + c, ans - 1, last + (last - t[len - 2])])),
    explain: 'Each number is the one before multiplied by ' + m + ', plus ' + c + ': ' + last + ' × ' + m + ' + ' + c + ' = ' + ans + '.' };
}

function numPipes() {
  const p = pick([[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [20, 30, 12], [6, 30, 5]]), a = p[0], b = p[1], ans = p[2];
  return {
    prompt: 'Pipe A fills a tank in ' + a + ' hours. Pipe B fills the same tank in ' + b + ' hours. How many hours do both pipes take together?',
    options: strs(numOpts(ans, [(a + b) / 2, a + b, b - a, ans + 1], 1)),
    explain: 'In one hour the pipes fill 1/' + a + ' + 1/' + b + ' = 1/' + ans + ' of the tank, so together they need ' + ans + ' hours.'
  };
}

/* ---------- verbal ---------- */

const ANALOGIES = {
  1: [
    { why: '{A} and {b} are opposites, and the opposite of {c} is {d}.', pairs: [
      ['hot', 'cold', ['warm', 'sun', 'fire']], ['up', 'down', ['high', 'over', 'above']], ['day', 'night', ['sun', 'light', 'morning']],
      ['big', 'small', ['large', 'huge', 'wide']], ['fast', 'slow', ['quick', 'speed', 'run']], ['wet', 'dry', ['water', 'rain', 'damp']],
      ['full', 'empty', ['cup', 'heavy', 'more']]] },
    { why: 'A young {a} is a {b}, and a young {c} is a {d}.', pairs: [
      ['cat', 'kitten', ['mouse', 'paw', 'purr']], ['dog', 'puppy', ['bark', 'bone', 'wolf']], ['cow', 'calf', ['milk', 'bull', 'herd']],
      ['sheep', 'lamb', ['wool', 'flock', 'goat']], ['duck', 'duckling', ['pond', 'goose', 'feather']], ['horse', 'foal', ['saddle', 'stable', 'mane']]] },
    { why: 'You use a {a} to {b}, and you use a {c} to {d}.', pairs: [
      ['pen', 'write', ['paper', 'ink', 'read']], ['knife', 'cut', ['fork', 'sharp', 'cook']], ['broom', 'sweep', ['floor', 'dust', 'mop']],
      ['needle', 'sew', ['thread', 'sharp', 'cloth']], ['shovel', 'dig', ['soil', 'garden', 'rake']], ['towel', 'dry', ['bath', 'soap', 'soft']]] }
  ],
  2: [
    { why: 'The {a} creates a {b}, and the {c} creates a {d}.', pairs: [
      ['author', 'novel', ['library', 'reader', 'chapter']], ['composer', 'symphony', ['orchestra', 'piano', 'concert']],
      ['sculptor', 'statue', ['chisel', 'museum', 'marble']], ['architect', 'building', ['brick', 'city', 'crane']],
      ['painter', 'portrait', ['brush', 'gallery', 'canvas']], ['baker', 'loaf', ['oven', 'flour', 'shop']]] },
    { why: 'A {a} is part of a {b}, and a {c} is part of a {d}.', pairs: [
      ['page', 'book', ['library', 'word', 'author']], ['petal', 'flower', ['garden', 'bee', 'scent']], ['wheel', 'car', ['road', 'tyre', 'drive']],
      ['branch', 'tree', ['leaf', 'root', 'wood']], ['finger', 'hand', ['nail', 'glove', 'thumb']], ['step', 'staircase', ['climb', 'floor', 'lift']]] },
    { why: 'A {a} works in a {b}, and a {c} works in a {d}.', pairs: [
      ['teacher', 'school', ['lesson', 'pupil', 'book']], ['doctor', 'hospital', ['nurse', 'medicine', 'patient']],
      ['chef', 'kitchen', ['recipe', 'meal', 'waiter']], ['judge', 'courtroom', ['law', 'verdict', 'lawyer']],
      ['pilot', 'cockpit', ['flight', 'passenger', 'wing']], ['farmer', 'field', ['tractor', 'crop', 'harvest']]] }
  ],
  3: [
    { why: 'A {a} makes a {b}, and a {c} makes a {d}.', pairs: [
      ['cartographer', 'map', ['compass', 'journey', 'territory']], ['lexicographer', 'dictionary', ['law', 'language', 'library']],
      ['cooper', 'barrel', ['copper', 'chicken', 'roof']], ['milliner', 'hat', ['flour', 'mill', 'shoe']]] },
    { why: 'The {a} studies {b}, and the {c} studies {d}.', pairs: [
      ['entomologist', 'insects', ['words', 'plants', 'fossils']], ['ornithologist', 'birds', ['bones', 'teeth', 'reptiles']],
      ['seismologist', 'earthquakes', ['oceans', 'weather', 'stars']], ['ichthyologist', 'fish', ['skin', 'insects', 'reptiles']],
      ['mycologist', 'fungi', ['muscles', 'bacteria', 'mosses']], ['herpetologist', 'reptiles', ['herbs', 'viruses', 'birds']]] },
    { why: '{B} is a much stronger form of {a}, and {d} is a much stronger form of {c}.', pairs: [
      ['warm', 'scorching', ['cold', 'mild', 'heat']], ['damp', 'soaked', ['dry', 'moist', 'water']], ['hungry', 'starving', ['full', 'peckish', 'food']],
      ['tired', 'exhausted', ['rested', 'sleepy', 'bed']], ['glad', 'ecstatic', ['sad', 'content', 'smile']], ['annoyed', 'furious', ['calm', 'irritated', 'shout']]] }
  ]
};

const SYNONYMS = {
  1: [['happy', 'glad', ['sad', 'angry', 'tired']], ['big', 'large', ['tiny', 'thin', 'short']], ['begin', 'start', ['finish', 'stop', 'wait']],
    ['quick', 'fast', ['slow', 'late', 'calm']], ['silent', 'quiet', ['loud', 'dark', 'empty']], ['shut', 'close', ['open', 'push', 'lift']]],
  2: [['candid', 'frank', ['sweet', 'hidden', 'cautious']], ['brief', 'short', ['bright', 'slow', 'heavy']], ['reluctant', 'unwilling', ['eager', 'relaxed', 'repeated']],
    ['abundant', 'plentiful', ['scarce', 'absent', 'expensive']], ['fragile', 'delicate', ['fragrant', 'sturdy', 'partial']], ['vacant', 'empty', ['vague', 'busy', 'distant']],
    ['rapid', 'swift', ['rough', 'steady', 'late']], ['genuine', 'authentic', ['generous', 'gentle', 'false']]],
  3: [['ubiquitous', 'omnipresent', ['unique', 'rare', 'doubtful']], ['pragmatic', 'practical', ['dogmatic', 'idealistic', 'automatic']],
    ['meticulous', 'thorough', ['careless', 'tiny', 'hurried']], ['ambiguous', 'unclear', ['ambitious', 'obvious', 'ambidextrous']],
    ['tenacious', 'persistent', ['fragile', 'tense', 'timid']], ['lucid', 'clear', ['lucky', 'murky', 'liquid']], ['frugal', 'thrifty', ['fruitful', 'lavish', 'fragile']]]
};

const ANTONYMS = {
  2: [['expand', 'contract', ['extend', 'explain', 'grow']], ['ancient', 'modern', ['old', 'antique', 'historic']], ['generous', 'stingy', ['kind', 'wealthy', 'gentle']],
    ['victory', 'defeat', ['triumph', 'battle', 'prize']], ['shallow', 'deep', ['narrow', 'low', 'wet']], ['flexible', 'rigid', ['bendy', 'soft', 'loose']]],
  3: [['ephemeral', 'enduring', ['fleeting', 'fragile', 'delicate']], ['verbose', 'concise', ['wordy', 'loud', 'fluent']],
    ['benevolent', 'malicious', ['generous', 'beneficial', 'timid']], ['diligent', 'lazy', ['careful', 'busy', 'clever']],
    ['scarce', 'abundant', ['rare', 'frightened', 'limited']], ['opaque', 'transparent', ['dark', 'solid', 'cloudy']]]
};

const ODD_GROUPS = {
  1: [
    [{ label: 'a fruit', plural: 'fruits', words: ['apple', 'banana', 'grape', 'pear', 'mango', 'cherry'] }, { label: 'a vegetable', plural: 'vegetables', words: ['carrot', 'onion', 'potato', 'spinach', 'cabbage'] }],
    [{ label: 'a vehicle', plural: 'vehicles', words: ['car', 'bus', 'truck', 'bicycle', 'tram'] }, { label: 'a piece of furniture', plural: 'pieces of furniture', words: ['chair', 'table', 'sofa', 'desk', 'wardrobe'] }],
    [{ label: 'a piece of clothing', plural: 'pieces of clothing', words: ['shirt', 'coat', 'sock', 'scarf', 'skirt'] }, { label: 'a tool', plural: 'tools', words: ['hammer', 'saw', 'drill', 'wrench', 'chisel'] }],
    [{ label: 'a colour', plural: 'colours', words: ['red', 'green', 'blue', 'yellow', 'purple'] }, { label: 'a shape', plural: 'shapes', words: ['circle', 'square', 'triangle', 'oval'] }]
  ],
  2: [
    [{ label: 'a mammal', plural: 'mammals', words: ['whale', 'bat', 'dolphin', 'otter', 'horse'] }, { label: 'a reptile', plural: 'reptiles', words: ['lizard', 'crocodile', 'tortoise', 'snake'] }],
    [{ label: 'a string instrument', plural: 'string instruments', words: ['violin', 'cello', 'harp', 'guitar'] }, { label: 'a woodwind instrument', plural: 'woodwind instruments', words: ['flute', 'bassoon', 'clarinet', 'oboe'] }],
    [{ label: 'a metal', plural: 'metals', words: ['iron', 'copper', 'zinc', 'silver', 'tin'] }, { label: 'a gemstone', plural: 'gemstones', words: ['ruby', 'emerald', 'sapphire', 'opal'] }],
    [{ label: 'a bird', plural: 'birds', words: ['eagle', 'sparrow', 'heron', 'owl'] }, { label: 'an insect', plural: 'insects', words: ['beetle', 'moth', 'wasp', 'cricket'] }],
    [{ label: 'a unit of length', plural: 'units of length', words: ['metre', 'mile', 'inch', 'yard'] }, { label: 'a unit of volume', plural: 'units of volume', words: ['litre', 'gallon', 'pint'] }],
    [{ label: 'a planet', plural: 'planets', words: ['Mars', 'Venus', 'Saturn', 'Neptune', 'Jupiter'] }, { label: 'a star', plural: 'stars', words: ['Sirius', 'Polaris', 'Vega'] }]
  ]
};

function fillWhy(tpl, a, b, c, d) {
  return tpl.replace('{A}', cap(a)).replace('{B}', cap(b)).replace('{a}', a).replace('{b}', b).replace('{c}', c).replace('{d}', d);
}

function verbAnalogy(level) {
  return function () {
    const rel = pick(ANALOGIES[level]), p = sample(rel.pairs, 2), a = p[0], c = p[1];
    return {
      prompt: cap(a[0]) + ' is to ' + a[1] + ' as ' + c[0] + ' is to …',
      options: [c[1]].concat(c[2]).map(cap),
      explain: fillWhy(rel.why, a[0], a[1], c[0], c[1])
    };
  };
}

function verbSynonym(level) {
  return function () {
    const w = pick(SYNONYMS[level]);
    return { prompt: 'Which word is closest in meaning to "' + w[0] + '"?', options: [w[1]].concat(w[2]).map(cap),
      explain: cap(w[0]) + ' means much the same as ' + w[1] + '.' };
  };
}

function verbAntonym(level) {
  return function () {
    const w = pick(ANTONYMS[level]);
    return { prompt: 'Which word is most nearly the opposite of "' + w[0] + '"?', options: [w[1]].concat(w[2]).map(cap),
      explain: 'The opposite of ' + w[0] + ' is ' + w[1] + '.' };
  };
}

function verbOdd(level) {
  return function () {
    const g = mix(pick(ODD_GROUPS[level])), main = g[0], odd = g[1], word = pick(odd.words);
    return { prompt: 'Which word does not belong with the others?', options: [word].concat(sample(main.words, 3)).map(cap),
      explain: cap(word) + ' is ' + odd.label + '. The others are ' + main.plural + '.' };
  };
}

/* ---------- spatial ---------- */

const G_V = line(50, 15, 50, 85), G_H = line(15, 50, 85, 50);
const G_D1 = line(20, 80, 80, 20), G_D2 = line(20, 20, 80, 80);
const LAYERS = [
  { n: 'vertical line', s: G_V }, { n: 'horizontal line', s: G_H },
  { n: 'rising diagonal', s: G_D1 }, { n: 'falling diagonal', s: G_D2 },
  { n: 'circle', s: shape('circle', 50, 50, 30, 'empty') }, { n: 'centre dot', s: dot(50, 50, 9) },
  { n: 'square', s: shape('square', 50, 50, 38, 'empty') }
];
const DIRS = { 0: 'up', 45: 'up-right', 90: 'right', 135: 'down-right', 180: 'down', 225: 'down-left', 270: 'left', 315: 'up-left' };
const POLY = { 3: 'Triangle', 4: 'Square', 5: 'Pentagon', 6: 'Hexagon' };
const FILL_NAME = { solid: 'Solid', empty: 'Outline', gray: 'Shaded' };

function norm(a) { return ((a % 360) + 360) % 360; }
function shapeFig(kind, fill) { return svg(shape(kind, 50, 50, kind === 'circle' ? 30 : kind === 'square' ? 28 : 32, fill)); }
function polyFig(n) { return svg(n === 0 ? shape('circle', 50, 50, 36, 'empty') : shape(n, 50, 50, 40, 'empty')); }
function dotsLabel(n) { return n + (n === 1 ? ' dot' : ' dots'); }

function spDots() {
  const s = rnd(1, 3), k = rnd(1, 2), ans = s + 3 * k, o = numOpts(ans, [ans + 1, ans - 1, ans + 2, ans - 2], 1, 9);
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence([dotsFig(s), dotsFig(s + k), dotsFig(s + 2 * k), QMARK]),
    options: o.map(dotsFig), optionLabels: o.map(dotsLabel),
    explain: (k === 1 ? 'One dot is' : 'Two dots are') + ' added each time: ' + [s, s + k, s + 2 * k].join(', ') + ', then ' + ans + '.'
  };
}

function spArrow() {
  const start = rnd(0, 7) * 45, step = pick([45, -45, 90, -90]), ans = norm(start + 3 * step), o = [ans];
  [ans + 45, ans - 45, start + 2 * step, ans + 180, ans + 90].forEach(function (a) { a = norm(a); if (o.length < 4 && o.indexOf(a) === -1) o.push(a); });
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence([0, 1, 2].map(function (i) { return arrowFig(norm(start + i * step)); }).concat([QMARK])),
    options: o.map(arrowFig), optionLabels: o.map(function (a) { return 'Arrow pointing ' + DIRS[a]; }),
    explain: 'The arrow turns ' + Math.abs(step) + '° ' + (step > 0 ? 'clockwise' : 'anticlockwise') + ' at each step, so it points ' + DIRS[ans] + ' next.'
  };
}

function spSides() {
  const up = Math.random() < 0.5, seq = up ? [3, 4, 5] : [6, 5, 4], ans = up ? 6 : 3;
  const o = [ans].concat(sample([3, 4, 5, 6].filter(function (n) { return n !== ans; }), 2), [0]);
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence(seq.map(polyFig).concat([QMARK])),
    options: o.map(polyFig), optionLabels: o.map(function (n) { return n === 0 ? 'Circle' : POLY[n]; }),
    explain: 'Each figure has one ' + (up ? 'more' : 'fewer') + ' side than the one before, so the next has ' + ans + ' sides.'
  };
}

function spCountGrid() {
  const kinds = mix(['circle', 'square', 'triangle']), counts = Math.random() < 0.5 ? [1, 2, 3] : [3, 2, 1];
  const cells = [];
  kinds.forEach(function (k) { counts.forEach(function (c) { cells.push(multiFig(k, c)); }); });
  cells[8] = QMARK;
  const o = [[kinds[2], counts[2]], [kinds[2], counts[1]], [kinds[0], counts[2]], [kinds[1], counts[2]]];
  const word = ['', 'One', 'Two', 'Three'];
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(function (x) { return multiFig(x[0], x[1]); }),
    optionLabels: o.map(function (x) { return word[x[1]] + ' ' + x[0] + (x[1] > 1 ? 's' : ''); }),
    explain: 'Each row keeps one shape, and each column has a fixed number of them. The last cell needs ' + word[counts[2]].toLowerCase() + ' ' + kinds[2] + (counts[2] > 1 ? 's' : '') + '.'
  };
}

function spOverlay() {
  const L = sample(LAYERS, 6), cells = [];
  for (let r = 0; r < 3; r++) cells.push(svg(L[2 * r].s), svg(L[2 * r + 1].s), svg(L[2 * r].s + L[2 * r + 1].s));
  cells[8] = QMARK;
  const A = L[4], B = L[5], C = L[rnd(0, 3)];
  const o = [[A, B], [A], [B, C], [A, C]];
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(function (x) { return svg(x.map(function (l) { return l.s; }).join('')); }),
    optionLabels: o.map(function (x) { return cap(x.map(function (l) { return l.n; }).join(' with ')); }),
    explain: 'In each row the third figure is the first two laid on top of each other: ' + A.n + ' with ' + B.n + '.'
  };
}

function spLatin() {
  const s = mix(['circle', 'square', 'triangle']), f = mix(['solid', 'empty', 'gray']), cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(shapeFig(s[(r + c) % 3], f[(r + 2 * c) % 3]));
  cells[8] = QMARK;
  const o = [[s[1], f[0]], [s[1], f[1]], [s[0], f[0]], [s[2], f[0]]];
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(function (x) { return shapeFig(x[0], x[1]); }),
    optionLabels: o.map(function (x) { return FILL_NAME[x[1]] + ' ' + x[0]; }),
    explain: 'Every row and column contains each shape once and each shading once. The last cell is missing a ' + s[1] + ' and the ' + FILL_NAME[f[0]].toLowerCase() + ' style.'
  };
}

function spPolyDots() {
  const up = Math.random() < 0.5, sides = up ? [3, 4, 5, 6] : [6, 5, 4, 3], dots = up ? [3, 2, 1, 0] : [0, 1, 2, 3];
  const o = [[sides[3], dots[3]], [sides[3], dots[2]], [sides[2], dots[3]], [sides[1], dots[3]]];
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence([0, 1, 2].map(function (i) { return polyDotsFig(sides[i], dots[i]); }).concat([QMARK])),
    options: o.map(function (x) { return polyDotsFig(x[0], x[1]); }),
    optionLabels: o.map(function (x) { return POLY[x[0]] + ' with ' + (x[1] === 0 ? 'no dots' : dotsLabel(x[1])); }),
    explain: 'The outline ' + (up ? 'gains' : 'loses') + ' one side at each step while the number of dots ' + (up ? 'drops' : 'rises') + ' by one: ' +
      sides[3] + ' sides and ' + (dots[3] === 0 ? 'no dots' : dotsLabel(dots[3])) + '.'
  };
}

function spAddGrid() {
  const rows = [0, 1, 2].map(function () { return [rnd(1, 4), rnd(1, 4)]; }), cells = [];
  rows.forEach(function (r) { cells.push(dotsFig(r[0]), dotsFig(r[1]), dotsFig(r[0] + r[1])); });
  cells[8] = QMARK;
  const a = rows[2][0], b = rows[2][1], ans = a + b, o = numOpts(ans, [ans + 1, ans - 1, Math.abs(a - b), ans + 2], 1, 9);
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(dotsFig), optionLabels: o.map(dotsLabel),
    explain: 'In each row the third figure has as many dots as the first two together: ' + a + ' + ' + b + ' = ' + ans + '.'
  };
}

/* ---------- working memory ---------- */

const WORDS = ['Lamp', 'River', 'Coin', 'Glove', 'Stone', 'Candle', 'Bridge', 'Feather', 'Anchor', 'Pillow', 'Rocket', 'Basket',
  'Mirror', 'Garden', 'Button', 'Ladder', 'Violin', 'Castle', 'Ticket', 'Marble', 'Tunnel', 'Saddle', 'Lemon', 'Window'];
const LETTERS = 'BCDFGHJKLMNPRSTVWXZ'.split('');
const COLOURS = ['Red', 'Blue', 'Green', 'Gold', 'Pink', 'Grey', 'White', 'Black'];
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function memo(items, seconds, label) { return { html: memoCards(items), seconds: seconds, label: label }; }

function memDigitAt() {
  const d = sample(DIGITS, 4), i = rnd(0, 3);
  return { memorize: memo(d, 5, 'Memorise these digits in order.'), prompt: 'What was the ' + ORD[i] + ' digit?',
    options: strs([d[i]].concat(d.filter(function (x, j) { return j !== i; }))),
    explain: 'The digits were ' + d.join(', ') + '. The ' + ORD[i] + ' one was ' + d[i] + '.' };
}

function memWordMissing() {
  const w = sample(WORDS, 5), shown = w.slice(0, 4);
  return { memorize: memo(shown, 6, 'Memorise these words.'), prompt: 'Which word was not in the list?',
    options: [w[4]].concat(sample(shown, 3)),
    explain: 'The list was ' + shown.join(', ') + '. ' + w[4] + ' was not shown.' };
}

function memLetterAt() {
  const l = sample(LETTERS, 4), i = pick([0, 3]);
  return { memorize: memo(l, 5, 'Memorise these letters in order.'), prompt: 'Which letter came ' + (i === 0 ? 'first' : 'last') + '?',
    options: [l[i]].concat(l.filter(function (x, j) { return j !== i; })),
    explain: 'The letters were ' + l.join(', ') + '. The ' + (i === 0 ? 'first' : 'last') + ' one was ' + l[i] + '.' };
}

function memReverse() {
  const d = sample(DIGITS, 6), r = d.slice().reverse();
  const wrong = sample([0, 1, 2, 3, 4], 3).map(function (i) { const c = r.slice(); const t = c[i]; c[i] = c[i + 1]; c[i + 1] = t; return c.join(' '); });
  return { memorize: memo(d, 7, 'Memorise these digits in order.'), prompt: 'Which option shows the digits in reverse order?',
    options: [r.join(' ')].concat(wrong),
    explain: 'The digits were ' + d.join(', ') + '. Reversed, they read ' + r.join(', ') + '.' };
}

function memNeighbour() {
  const l = sample(LETTERS, 6), after = Math.random() < 0.5, i = after ? rnd(0, 4) : rnd(1, 5), ans = l[after ? i + 1 : i - 1];
  const others = sample(l.filter(function (x) { return x !== l[i] && x !== ans; }), 3);
  return { memorize: memo(l, 6, 'Memorise these letters in order.'),
    prompt: 'Which letter came immediately ' + (after ? 'after' : 'before') + ' ' + l[i] + '?',
    options: [ans].concat(others),
    explain: 'The letters were ' + l.join(', ') + '. ' + ans + ' came straight ' + (after ? 'after' : 'before') + ' ' + l[i] + '.' };
}

function memWordAt() {
  const w = sample(WORDS, 5), i = rnd(1, 3);
  return { memorize: memo(w, 7, 'Memorise these words in order.'), prompt: 'Which word was ' + ORD[i] + ' in the list?',
    options: [w[i]].concat(sample(w.filter(function (x, j) { return j !== i; }), 3)),
    explain: 'The list was ' + w.join(', ') + '. The ' + ORD[i] + ' word was ' + w[i] + '.' };
}

function memSum() {
  const d = sample(DIGITS, 7), p = pick([[0, 6], [1, 5], [2, 4], [0, 3]]), ans = d[p[0]] + d[p[1]];
  const name = function (i) { return i === 6 ? 'last' : ORD[i]; };
  return { memorize: memo(d, 8, 'Memorise these digits in order.'),
    prompt: 'What is the sum of the ' + name(p[0]) + ' digit and the ' + name(p[1]) + ' digit?',
    options: strs(numOpts(ans, [ans + 1, ans - 1, ans + 2, ans - 2], 2)),
    explain: 'The digits were ' + d.join(', ') + '. The ' + name(p[0]) + ' and ' + name(p[1]) + ' are ' + d[p[0]] + ' and ' + d[p[1]] + ', which add up to ' + ans + '.' };
}

function memPairs() {
  const c = sample(COLOURS, 4), n = sample(DIGITS, 4), p = sample([0, 1, 2, 3], 2), ans = n[p[0]] + n[p[1]];
  return { memorize: memo(c.map(function (x, i) { return x + ' – ' + n[i]; }), 8, 'Memorise which number goes with each colour.'),
    prompt: 'What is the sum of the numbers paired with ' + c[p[0]] + ' and ' + c[p[1]] + '?',
    options: strs(numOpts(ans, [ans + 1, ans - 1, ans + 2, ans - 2], 2)),
    explain: c[p[0]] + ' was paired with ' + n[p[0]] + ' and ' + c[p[1]] + ' with ' + n[p[1]] + ', which add up to ' + ans + '.' };
}

function memBetween() {
  const l = sample(LETTERS, 7), i = rnd(0, 4), ans = l[i + 1];
  const others = sample(l.filter(function (x, j) { return j < i || j > i + 2; }), 3);
  return { memorize: memo(l, 8, 'Memorise these letters in order.'),
    prompt: 'Which letter came between ' + l[i] + ' and ' + l[i + 2] + '?',
    options: [ans].concat(others),
    explain: 'The letters were ' + l.join(', ') + '. ' + ans + ' came between ' + l[i] + ' and ' + l[i + 2] + '.' };
}

/* ---------- additional templates (used by the daily rotation) ---------- */

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const COMPASS = ['north', 'east', 'south', 'west'];
const PETS = ['cat', 'dog', 'parrot', 'rabbit', 'hamster'];

function logDays() {
  const i = rnd(0, 6), n = rnd(2, 6), fwd = Math.random() < 0.5, a = ((i + (fwd ? n : -n)) % 7 + 7) % 7;
  const o = [a];
  [a + 1, a + 6, a + 2, a + 5].forEach(function (x) { x = x % 7; if (o.length < 4 && o.indexOf(x) === -1 && x !== i) o.push(x); });
  return {
    prompt: 'Today is ' + WEEKDAYS[i] + '. What day ' + (fwd ? 'will it be in ' + n + ' days' : 'was it ' + n + ' days ago') + '?',
    options: o.map(function (x) { return WEEKDAYS[x]; }),
    explain: 'Counting ' + n + ' days ' + (fwd ? 'forward' : 'back') + ' from ' + WEEKDAYS[i] + ' gives ' + WEEKDAYS[a] + '.'
  };
}

function logPonens() {
  const w = sample(NONSENSE, 2), name = pick(NAMES), one = w[0].slice(0, -1), two = w[1].slice(0, -1);
  return {
    prompt: 'All ' + w[0] + ' are ' + w[1] + '. ' + name + ' is a ' + one + '. Which statement must be true?',
    options: [name + ' is a ' + two, name + ' is not a ' + two, name + ' might not be a ' + two, 'All ' + w[1] + ' are ' + w[0]],
    explain: 'Every ' + one + ' is a ' + two + '. ' + name + ' is a ' + one + ', so ' + name + ' must be a ' + two + '.'
  };
}

function logPets() {
  const n = sample(NAMES, 3), p = sample(PETS, 3), listed = mix(p), askWho = Math.random() < 0.5;
  const intro = n[0] + ', ' + n[1] + ' and ' + n[2] + ' each own a different pet: a ' + listed[0] + ', a ' + listed[1] + ' and a ' + listed[2] + '. ';
  const clues = mix([n[1] + ' owns the ' + p[1] + '.', n[0] + ' does not own the ' + p[2] + '.']).join(' ');
  return {
    prompt: intro + clues + (askWho ? ' Who owns the ' + p[2] + '?' : ' Which pet does ' + n[0] + ' own?'),
    options: askWho ? [n[2], n[0], n[1], 'It cannot be determined'] : ['The ' + p[0], 'The ' + p[1], 'The ' + p[2], 'It cannot be determined'],
    explain: n[1] + ' owns the ' + p[1] + '. ' + n[0] + ' does not own the ' + p[2] + ', so ' + n[0] + ' owns the ' + p[0] + ', which leaves the ' + p[2] + ' for ' + n[2] + '.'
  };
}

function logTurns() {
  const start = rnd(0, 3), moves = [0, 1, 2].map(function () { return pick([{ t: 'turn right', v: 1 }, { t: 'turn left', v: 3 }, { t: 'turn around', v: 2 }]); });
  const end = (start + moves[0].v + moves[1].v + moves[2].v) % 4;
  return {
    prompt: 'You are facing ' + COMPASS[start] + '. You ' + moves[0].t + ', then ' + moves[1].t + ', then ' + moves[2].t + '. Which direction are you facing now?',
    options: [end, (end + 1) % 4, (end + 2) % 4, (end + 3) % 4].map(function (x) { return cap(COMPASS[x]); }),
    explain: 'Following the turns one at a time from ' + COMPASS[start] + ' ends with you facing ' + COMPASS[end] + '.'
  };
}

function logLiar() {
  const n = sample(NAMES, 3), item = pick(['the last biscuit', 'the spare key', 'the red pen', 'the missing ticket']);
  const says = mix([n[0] + ' says: "' + n[1] + ' took it."', n[1] + ' says: "I did not take it."', n[2] + ' says: "I did not take it."']);
  const listed = mix(n);
  return {
    prompt: 'Exactly one of ' + listed[0] + ', ' + listed[1] + ' and ' + listed[2] + ' took ' + item + '. ' + says.join(' ') + ' Only one of these three statements is true. Who took it?',
    options: [n[2], n[0], n[1], 'It cannot be determined'],
    explain: 'If ' + n[2] + ' took it, only the statement by ' + n[1] + ' is true. If ' + n[0] + ' or ' + n[1] + ' had taken it, two statements would be true.'
  };
}

function numMissing() {
  const s = rnd(2, 12), k = rnd(2, 9), t = [0, 1, 2, 3, 4].map(function (i) { return s + i * k; }), h = rnd(1, 3), ans = t[h];
  const shown = t.map(function (x, i) { return i === h ? '?' : x; });
  return { prompt: 'Which number is missing?  ' + shown.join(', '), options: strs(numOpts(ans, [ans + 1, ans - 1, ans + 2, ans - 2])),
    explain: 'Each number is ' + k + ' more than the one before, so the missing number is ' + t[h - 1] + ' + ' + k + ' = ' + ans + '.' };
}

function numHalve() {
  const k = rnd(1, 6) * pick([1, 3, 5]), t = [16 * k, 8 * k, 4 * k, 2 * k];
  return { prompt: seqPrompt(t), options: strs(numOpts(k, [k + 1, 2 * k - 2, k - 1, 0, k + 2])),
    explain: 'Each number is half of the one before: ' + 2 * k + ' ÷ 2 = ' + k + '.' };
}

function numAverage() {
  let v, sum;
  do { v = [rnd(3, 20), rnd(3, 20), rnd(3, 20), rnd(3, 20)]; sum = v[0] + v[1] + v[2] + v[3]; } while (sum % 4 !== 0);
  const avg = sum / 4, ans = v[3];
  return {
    prompt: 'The average of four numbers is ' + avg + '. Three of them are ' + v[0] + ', ' + v[1] + ' and ' + v[2] + '. What is the fourth number?',
    options: strs(numOpts(ans, [avg, ans + 1, ans - 1, ans + 4], 1)),
    explain: 'The four numbers must add up to 4 × ' + avg + ' = ' + sum + '. ' + sum + ' − ' + v[0] + ' − ' + v[1] + ' − ' + v[2] + ' = ' + ans + '.'
  };
}

ANTONYMS[1] = [['early', 'late', ['soon', 'morning', 'quick']], ['strong', 'weak', ['tough', 'heavy', 'big']], ['clean', 'dirty', ['tidy', 'soap', 'fresh']],
  ['loud', 'quiet', ['noisy', 'sound', 'music']], ['hard', 'soft', ['solid', 'rock', 'rough']], ['buy', 'sell', ['pay', 'shop', 'price']]];

const DEFINITIONS = [
  ['a fear of confined spaces', 'claustrophobia', ['agoraphobia', 'vertigo', 'insomnia']],
  ['to make something less severe', 'mitigate', ['aggravate', 'migrate', 'imitate']],
  ['happening once every two years', 'biennial', ['biannual', 'perennial', 'bicentennial']],
  ['able to use both hands equally well', 'ambidextrous', ['ambiguous', 'ambivalent', 'amphibious']],
  ['lasting only for a short time', 'transient', ['transparent', 'permanent', 'transit']],
  ['to officially cancel a law', 'repeal', ['repel', 'appeal', 'reveal']],
  ['a word or phrase that reads the same backwards', 'palindrome', ['anagram', 'synonym', 'acronym']]
];

const MEANING_GROUPS = [
  [{ sense: 'large', words: ['huge', 'vast', 'immense', 'enormous'] }, { sense: 'small', words: ['tiny', 'minute', 'slight'] }],
  [{ sense: 'happy', words: ['joyful', 'cheerful', 'elated', 'content'] }, { sense: 'sad', words: ['gloomy', 'mournful', 'dejected'] }],
  [{ sense: 'fast', words: ['swift', 'rapid', 'brisk', 'hasty'] }, { sense: 'slow', words: ['sluggish', 'leisurely', 'plodding'] }],
  [{ sense: 'brave', words: ['bold', 'daring', 'valiant', 'fearless'] }, { sense: 'timid', words: ['meek', 'cowardly', 'fearful'] }]
];

function verbGroup(level) {
  return function () {
    const all = [].concat.apply([], ODD_GROUPS[level]), main = pick(all), w = sample(main.words, 3);
    const others = sample(all.filter(function (g) { return g !== main; }), 3);
    return { prompt: cap(w[0]) + ', ' + w[1] + ' and ' + w[2] + ' are all …', options: [main].concat(others).map(function (g) { return cap(g.plural); }),
      explain: 'They are all ' + main.plural + '.' };
  };
}

function verbDefinition() {
  const d = pick(DEFINITIONS);
  return { prompt: 'Which word means "' + d[0] + '"?', options: [d[1]].concat(d[2]).map(cap), explain: cap(d[1]) + ' means ' + d[0] + '.' };
}

function verbOddMeaning() {
  const g = mix(pick(MEANING_GROUPS)), main = g[0], odd = g[1], word = pick(odd.words);
  return { prompt: 'Which word does not belong with the others?', options: [word].concat(sample(main.words, 3)).map(cap),
    explain: cap(word) + ' means roughly "' + odd.sense + '". The others all mean roughly "' + main.sense + '".' };
}

const CORNERS = [[26, 26, 'top left'], [74, 26, 'top right'], [74, 74, 'bottom right'], [26, 74, 'bottom left']];
function cornerFig(i) { return svg(shape('square', 50, 50, 40, 'empty') + dot(CORNERS[i][0], CORNERS[i][1], 9)); }

function spCorner() {
  const start = rnd(0, 3), dir = pick([1, 3]), at = function (i) { return (start + i * dir) % 4; }, ans = at(3);
  const o = [ans, (ans + 1) % 4, (ans + 2) % 4, (ans + 3) % 4];
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence([cornerFig(at(0)), cornerFig(at(1)), cornerFig(at(2)), QMARK]),
    options: o.map(cornerFig), optionLabels: o.map(function (i) { return 'Dot in the ' + CORNERS[i][2] + ' corner'; }),
    explain: 'The dot moves one corner ' + (dir === 1 ? 'clockwise' : 'anticlockwise') + ' at each step, so it lands in the ' + CORNERS[ans][2] + ' corner.'
  };
}

function spAlternate() {
  const k = mix(['circle', 'square', 'triangle']), f = mix(['solid', 'empty', 'gray']);
  const A = [k[0], f[0]], B = [k[1], f[1]], o = [B, A, [k[1], f[2]], [k[2], f[1]]];
  const fig = function (x) { return shapeFig(x[0], x[1]); };
  return {
    prompt: 'Which figure comes next in the sequence?',
    figure: sequence([fig(A), fig(B), fig(A), QMARK]),
    options: o.map(fig), optionLabels: o.map(function (x) { return FILL_NAME[x[1]] + ' ' + x[0]; }),
    explain: 'The two figures take turns, so the ' + FILL_NAME[B[1]].toLowerCase() + ' ' + B[0] + ' comes next.'
  };
}

function spRotGrid() {
  const step = pick([45, -45, 90, -90]), starts = [0, 1, 2].map(function () { return rnd(0, 7) * 45; }), cells = [];
  starts.forEach(function (s) { [0, 1, 2].forEach(function (c) { cells.push(arrowFig(norm(s + c * step))); }); });
  cells[8] = QMARK;
  const ans = norm(starts[2] + 2 * step), o = [ans];
  [ans + 45, ans - 45, starts[2] + step, ans + 180, ans + 90].forEach(function (a) { a = norm(a); if (o.length < 4 && o.indexOf(a) === -1) o.push(a); });
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(arrowFig), optionLabels: o.map(function (a) { return 'Arrow pointing ' + DIRS[a]; }),
    explain: 'Along each row the arrow turns ' + Math.abs(step) + '° ' + (step > 0 ? 'clockwise' : 'anticlockwise') + ' from one figure to the next, so the last one points ' + DIRS[ans] + '.'
  };
}

function spSubGrid() {
  const rows = [0, 1, 2].map(function () { const b = rnd(1, 3), diff = rnd(1, 4); return [b + diff, b, diff]; }), cells = [];
  rows.forEach(function (r) { cells.push(dotsFig(r[0]), dotsFig(r[1]), dotsFig(r[2])); });
  cells[8] = QMARK;
  const a = rows[2][0], b = rows[2][1], ans = rows[2][2], o = numOpts(ans, [ans + 1, ans - 1, b, ans + 2], 1, 9);
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(dotsFig), optionLabels: o.map(dotsLabel),
    explain: 'In each row the third figure shows the first number of dots minus the second: ' + a + ' − ' + b + ' = ' + ans + '.'
  };
}

function spXor() {
  const cells = [];
  let last;
  for (let r = 0; r < 3; r++) {
    const L = sample(LAYERS, 3);
    cells.push(svg(L[0].s + L[1].s), svg(L[1].s + L[2].s), svg(L[0].s + L[2].s));
    last = L;
  }
  cells[8] = QMARK;
  const A = last[0], B = last[1], C = last[2], o = [[A, C], [A, B, C], [B], [A, B]];
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(function (x) { return svg(x.map(function (l) { return l.s; }).join('')); }),
    optionLabels: o.map(function (x) { return cap(x.map(function (l) { return l.n; }).join(' with ')); }),
    explain: 'In each row the third figure keeps only the parts that appear in exactly one of the first two figures. The ' + B.n + ' is in both, so it disappears, leaving ' + A.n + ' with ' + C.n + '.'
  };
}

function spLatinCount() {
  const s = mix(['circle', 'square', 'triangle']), n = mix([1, 2, 3]), cells = [], word = ['', 'One', 'Two', 'Three'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(multiFig(s[(r + c) % 3], n[(r + 2 * c) % 3]));
  cells[8] = QMARK;
  const o = [[s[1], n[0]], [s[1], n[1]], [s[0], n[0]], [s[2], n[0]]];
  const label = function (x) { return word[x[1]] + ' ' + x[0] + (x[1] > 1 ? 's' : ''); };
  return {
    prompt: 'Which figure completes the grid?', figure: matrix(cells),
    options: o.map(function (x) { return multiFig(x[0], x[1]); }), optionLabels: o.map(label),
    explain: 'Every row and column contains each shape once and each count (one, two, three) once. The last cell needs ' + label(o[0]).toLowerCase() + '.'
  };
}

function memColourAt() {
  const c = sample(COLOURS, 4), i = rnd(0, 3);
  return { memorize: memo(c, 5, 'Memorise these colours in order.'), prompt: 'Which colour was ' + ORD[i] + '?',
    options: [c[i]].concat(c.filter(function (x, j) { return j !== i; })),
    explain: 'The colours were ' + c.join(', ') + '. The ' + ORD[i] + ' one was ' + c[i] + '.' };
}

function memDigitMissing() {
  const d = sample(DIGITS, 5), shown = d.slice(0, 4);
  return { memorize: memo(shown, 5, 'Memorise these digits.'), prompt: 'Which digit was not shown?',
    options: strs([d[4]].concat(sample(shown, 3))),
    explain: 'The digits were ' + shown.join(', ') + '. ' + d[4] + ' was not shown.' };
}

function memCount() {
  const d = sample(DIGITS, 6), even = Math.random() < 0.5;
  const hits = d.filter(function (x) { return (x % 2 === 0) === even; }), ans = hits.length;
  return { memorize: memo(d, 7, 'Memorise these digits.'), prompt: 'How many of the digits were ' + (even ? 'even' : 'odd') + '?',
    options: strs(numOpts(ans, [ans + 1, ans - 1, ans + 2, ans - 2], 0, 6)),
    explain: 'The digits were ' + d.join(', ') + '. ' + (ans ? 'The ' + (even ? 'even' : 'odd') + ' ones were ' + hits.join(', ') + ', which makes ' + ans + '.' : 'None of them were ' + (even ? 'even' : 'odd') + '.') };
}

function memWordNeighbour() {
  const w = sample(WORDS, 5), i = rnd(0, 3), ans = w[i + 1];
  return { memorize: memo(w, 7, 'Memorise these words in order.'), prompt: 'Which word came immediately after ' + w[i] + '?',
    options: [ans].concat(w.filter(function (x) { return x !== w[i] && x !== ans; })),
    explain: 'The list was ' + w.join(', ') + '. ' + ans + ' came straight after ' + w[i] + '.' };
}

function memSorted() {
  const all = mix(DIGITS), d = all.slice(0, 6), unseen = all.slice(6);
  const asc = function (a) { return a.slice().sort(function (x, y) { return x - y; }).join(' '); };
  const wrong = unseen.map(function (u, k) { const c = d.slice(); c[k * 2] = u; return asc(c); });
  return { memorize: memo(d, 8, 'Memorise these digits.'), prompt: 'Which option shows exactly those digits, ordered from smallest to largest?',
    options: [asc(d)].concat(wrong),
    explain: 'The digits were ' + d.join(', ') + '. In order they are ' + asc(d).split(' ').join(', ') + '. Each other option contains a digit that was not shown.' };
}

function memRange() {
  const d = sample(DIGITS, 5), hi = Math.max.apply(null, d), lo = Math.min.apply(null, d), ans = hi - lo;
  return { memorize: memo(d, 8, 'Memorise these digits.'), prompt: 'What is the largest digit minus the smallest digit?',
    options: strs(numOpts(ans, [ans + 1, ans - 1, ans - 2, ans + 2], 1, 8)),
    explain: 'The digits were ' + d.join(', ') + '. The largest is ' + hi + ' and the smallest is ' + lo + ': ' + hi + ' − ' + lo + ' = ' + ans + '.' };
}

/* ---------- assembly ---------- */

const GENERATORS = {
  logical: { 1: [logChain, logDays, logOrder3, logPonens, logMember], 2: [logTollens, logPets, logLine5, logTurns, logConverse], 3: [logSome, logLiar, logBoxes, logNone, logOrder4] },
  numerical: { 1: [numArith, numHalve, numGeo, numMissing, numDown], 2: [numSquares, numDiscount, numAverage, numAlternate, numGrowing], 3: [numDoubling, numMachines, numFib, numPipes, numMulAdd] },
  verbal: { 1: [verbAnalogy(1), verbOdd(1), verbSynonym(1), verbGroup(1), verbAntonym(1)], 2: [verbAnalogy(2), verbSynonym(2), verbOdd(2), verbAntonym(2), verbGroup(2)], 3: [verbAnalogy(3), verbSynonym(3), verbDefinition, verbAntonym(3), verbOddMeaning] },
  spatial: { 1: [spDots, spArrow, spCorner, spSides, spAlternate], 2: [spCountGrid, spOverlay, spAddGrid, spRotGrid], 3: [spLatin, spPolyDots, spXor, spLatinCount, spSubGrid] },
  memory: { 1: [memDigitAt, memWordMissing, memColourAt, memLetterAt, memDigitMissing], 2: [memReverse, memNeighbour, memCount, memWordAt, memWordNeighbour], 3: [memSum, memPairs, memSorted, memBetween, memRange] }
};

const TEST_SIZE = 30; // 5 areas × 3 difficulty levels × 2 questions

/* Number of the local calendar day. It changes at midnight on the device. */
function dayNumber(date) {
  const d = date || new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/* The calendar day decides WHICH two templates each pool uses; every call then fills them with
   new random content. A pool of n templates uses numbers 2·day and 2·day+1 (wrapping round), so
   as long as n is at least 4, two consecutive days never share a template: all 30 question
   types change from one day to the next. */
function generateQuestions(day) {
  if (day === undefined) day = dayNumber();
  const out = [];
  let pool = 0;
  Object.keys(GENERATORS).forEach(function (cat) {
    [1, 2, 3].forEach(function (d) {
      const list = GENERATORS[cat][d], n = list.length, first = (2 * day + pool) % n;
      pool += 1;
      [first, (first + 1) % n].forEach(function (index, k) {
        const q = list[index]();
        q.cat = cat; q.d = d; q.answer = 0;
        q.id = cat.charAt(0).toUpperCase() + d + (k + 1);
        q.tpl = cat + d + ':' + index;
        out.push(q);
      });
    });
  });
  return out;
}

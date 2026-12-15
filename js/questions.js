/* Area descriptions and SVG figure helpers for IQ_Web (questions are built in generator.js).
   Each question: { id, cat, d (difficulty 1-3), prompt, figure?, options, answer (index), explain, memorize? }
   Options and figures may contain trusted HTML/SVG built by the helpers below. */

const CATEGORIES = {
  logical: {
    name: 'Logical reasoning',
    short: 'Logic',
    what: 'Drawing valid conclusions from rules, conditions and relationships.',
    strength: 'You follow chains of conditions reliably and avoid tempting but invalid conclusions. This supports structured problem solving, debugging and evaluating arguments.',
    develop: 'Practise separating what must be true from what merely could be true. Sketch the relationships (a line, a table, a Venn diagram) before answering, and try logic grid puzzles or syllogism drills a few times a week.'
  },
  numerical: {
    name: 'Numerical reasoning',
    short: 'Numbers',
    what: 'Spotting rules in number sequences and working with quantities.',
    strength: 'You find numerical rules quickly and handle proportions and rates with confidence. This supports data interpretation, estimation and quantitative decisions.',
    develop: 'For sequences, write the differences or ratios between neighbouring terms before guessing. For word problems, work out the rate for one unit first. Short daily mental arithmetic and estimation practice builds this quickly.'
  },
  verbal: {
    name: 'Verbal reasoning',
    short: 'Verbal',
    what: 'Understanding word meanings and the relationships between concepts.',
    strength: 'You have a broad vocabulary and see how concepts relate to one another. This supports clear communication, fast reading comprehension and learning new subjects.',
    develop: 'Read more widely and look up unfamiliar words as you meet them. For analogies, put the relationship into a full sentence ("a cartographer makes a map") and test each option against that sentence.'
  },
  spatial: {
    name: 'Spatial and pattern reasoning',
    short: 'Spatial',
    what: 'Finding visual rules and predicting how figures change.',
    strength: 'You pick out visual rules and can track several changing features at once. This supports design, engineering, navigation and reading charts or diagrams.',
    develop: 'Check one feature at a time: shape, count, shading, then rotation. In grids, compare along rows and then along columns. Jigsaws, tangrams, sketching and matrix-style puzzles all train this skill.'
  },
  memory: {
    name: 'Working memory',
    short: 'Memory',
    what: 'Holding information in mind for a short time and working with it.',
    strength: 'You retain and manipulate information over short periods without losing track. This supports following multi-step instructions, mental calculation and juggling several pieces of information.',
    develop: 'Group items into chunks of two or three and rehearse them under your breath. Linking items to a vivid image or a short story also helps. Practise with digit-span exercises, increasing the length gradually.'
  }
};

/* ---------- SVG helpers ---------- */

function svg(inner, cls) {
  return '<svg class="fig ' + (cls || '') + '" viewBox="0 0 100 100" aria-hidden="true">' + inner + '</svg>';
}

function fillAttrs(fill) {
  if (fill === 'solid') return 'fill="currentColor" stroke="currentColor" stroke-width="4"';
  if (fill === 'gray') return 'fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="4"';
  return 'fill="none" stroke="currentColor" stroke-width="4"';
}

function polyPoints(n, cx, cy, r, rotDeg) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((rotDeg === undefined ? -90 : rotDeg) + (360 / n) * i) * Math.PI / 180;
    pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
  }
  return pts.join(' ');
}

function shape(kind, cx, cy, r, fill) {
  const f = fillAttrs(fill);
  if (kind === 'circle') return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + f + '/>';
  if (kind === 'square') return '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" ' + f + '/>';
  if (kind === 'triangle') return '<polygon points="' + polyPoints(3, cx, cy + r * 0.15, r * 1.15) + '" stroke-linejoin="round" ' + f + '/>';
  if (typeof kind === 'number') return '<polygon points="' + polyPoints(kind, cx, cy, r, kind === 4 ? -45 : -90) + '" stroke-linejoin="round" ' + f + '/>';
  return '';
}

function dot(cx, cy, r) {
  return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r || 7) + '" fill="currentColor"/>';
}

function dotsFig(n) {
  const order = [[50, 50], [25, 25], [75, 75], [75, 25], [25, 75], [50, 25], [50, 75], [25, 50], [75, 50]];
  let s = '';
  for (let i = 0; i < n; i++) s += dot(order[i][0], order[i][1], 8);
  return svg(s);
}

function arrowFig(angle) {
  return svg('<g transform="rotate(' + angle + ' 50 50)">' +
    '<line x1="50" y1="84" x2="50" y2="32" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>' +
    '<polygon points="50,10 32,36 68,36" fill="currentColor"/></g>');
}

function multiFig(kind, n) {
  const xs = n === 1 ? [50] : n === 2 ? [32, 68] : [18, 50, 82];
  return svg(xs.map(function (x) { return shape(kind, x, 50, 12, 'solid'); }).join(''));
}

function line(x1, y1, x2, y2) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>';
}

function polyDotsFig(sides, dots) {
  const pos = { 0: [], 1: [[50, 50]], 2: [[40, 50], [60, 50]], 3: [[38, 58], [62, 58], [50, 40]] };
  return svg(shape(sides, 50, 50, 42, 'empty') + pos[dots].map(function (p) { return dot(p[0], p[1], 6); }).join(''));
}

const QMARK = '<div class="fig qmark" aria-label="missing figure">?</div>';

function sequence(cells) {
  return '<div class="seq">' + cells.map(function (c) { return '<div class="cell">' + c + '</div>'; }).join('') + '</div>';
}

function matrix(cells) {
  return '<div class="matrix">' + cells.map(function (c) { return '<div class="cell">' + c + '</div>'; }).join('') + '</div>';
}

function memoCards(items) {
  return '<div class="memo-cards">' + items.map(function (i) { return '<span class="memo-card">' + i + '</span>'; }).join('') + '</div>';
}


/* IQ_Web application logic: home screen, test flow, scoring and results. */
(function () {
  'use strict';

  const TEST_MINUTES = 25;
  const HISTORY_KEY = 'iqweb.history';
  const CAT_ORDER = ['logical', 'numerical', 'verbal', 'spatial', 'memory'];

  const app = document.getElementById('app');
  const headerRight = document.getElementById('headerRight');

  let state = null;       // active test
  let tickTimer = null;   // overall countdown
  let memoTimer = null;   // memorise-phase countdown

  /* ---------- utilities ---------- */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function normCdf(z) {
    // Abramowitz-Stegun approximation of the standard normal CDF
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch (e) { return []; }
  }

  function saveHistory(entry) {
    try {
      const h = loadHistory();
      h.unshift(entry);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 10)));
    } catch (e) { /* storage unavailable: history is optional */ }
  }

  function stopTimers() {
    clearInterval(tickTimer); tickTimer = null;
    clearInterval(memoTimer); memoTimer = null;
  }

  /* ---------- test construction ---------- */

  function buildOrder() {
    // Easy questions first, rotating through the five areas.
    const order = [];
    const questions = generateQuestions(); // a new set on every start
    [1, 2, 3].forEach(function (d) {
      const byCat = {};
      CAT_ORDER.forEach(function (c) {
        byCat[c] = questions.filter(function (q) { return q.cat === c && q.d === d; });
      });
      const rounds = Math.max.apply(null, CAT_ORDER.map(function (c) { return byCat[c].length; }));
      for (let k = 0; k < rounds; k++) {
        CAT_ORDER.forEach(function (c) { if (byCat[c][k]) order.push(byCat[c][k]); });
      }
    });
    return order.map(function (q) {
      return {
        q: q,
        opts: shuffle(q.options.map(function (content, i) {
          return { i: i, content: content, label: q.optionLabels ? q.optionLabels[i] : content };
        }))
      };
    });
  }

  /* ---------- home ---------- */

  function renderHome() {
    stopTimers();
    state = null;
    headerRight.innerHTML = '';
    const total = TEST_SIZE;
    const history = loadHistory();

    let html =
      '<section class="hero">' +
        '<h1>Measure how you reason</h1>' +
        '<p class="lead">' + total + ' questions across five areas of reasoning. At the end you get an estimated score, ' +
        'a profile of each area, and specific guidance on your strengths and the areas to develop.</p>' +
        '<div class="facts">' +
          '<div class="fact"><strong>' + total + '</strong><span>questions</span></div>' +
          '<div class="fact"><strong>' + TEST_MINUTES + ' min</strong><span>time limit</span></div>' +
          '<div class="fact"><strong>5</strong><span>reasoning areas</span></div>' +
        '</div>' +
        '<button class="btn primary large" id="startBtn">Start the test</button>' +
      '</section>' +
      '<section class="panel">' +
        '<h2>What the test covers</h2>' +
        '<ul class="area-list">' +
        CAT_ORDER.map(function (c) {
          return '<li><span class="chip cat-' + c + '">' + esc(CATEGORIES[c].short) + '</span>' +
            '<div><strong>' + esc(CATEGORIES[c].name) + '</strong><p>' + esc(CATEGORIES[c].what) + '</p></div></li>';
        }).join('') +
        '</ul>' +
      '</section>' +
      '<section class="panel">' +
        '<h2>Before you start</h2>' +
        '<ul class="tips">' +
          '<li>Find a quiet place. The clock keeps running once you start.</li>' +
          '<li>All 30 question types change every day at midnight, and every start fills them with new content.</li>' +
          '<li>Questions get harder as you go, and harder questions count for more.</li>' +
          '<li>Memory questions show the items once, for a few seconds. They are not shown again.</li>' +
          '<li>You can skip a question and return to it. There is no penalty for a wrong answer, so answer every question.</li>' +
          '<li>Do not use paper, a calculator or other help if you want a meaningful result.</li>' +
        '</ul>' +
      '</section>';

    if (history.length) {
      html += '<section class="panel"><h2>Your previous results</h2><table class="history"><thead><tr>' +
        '<th>Date</th><th>Score</th><th>Correct</th><th>Strongest area</th></tr></thead><tbody>' +
        history.slice(0, 5).map(function (h) {
          return '<tr><td>' + esc(new Date(h.date).toLocaleString()) + '</td><td><strong>' + h.iq + '</strong></td>' +
            '<td>' + h.correct + ' / ' + h.total + '</td><td>' + esc(h.top || '–') + '</td></tr>';
        }).join('') +
        '</tbody></table><button class="btn link" id="clearHistory">Clear history</button></section>';
    }

    app.innerHTML = html;
    document.getElementById('startBtn').addEventListener('click', startTest);
    const clear = document.getElementById('clearHistory');
    if (clear) clear.addEventListener('click', function () {
      try { localStorage.removeItem(HISTORY_KEY); } catch (e) { /* ignore */ }
      renderHome();
    });
    window.scrollTo(0, 0);
  }

  /* ---------- test ---------- */

  function startTest() {
    stopTimers();
    state = {
      items: buildOrder(),
      idx: 0,
      answers: {},        // question id -> original option index
      memoSeen: {},       // question id -> true once the memorise phase has been shown
      startedAt: Date.now(),
      endsAt: Date.now() + TEST_MINUTES * 60 * 1000,
      confirming: false
    };
    headerRight.innerHTML = '<span class="timer" id="timer" title="Time remaining"></span>';
    tickTimer = setInterval(tick, 500);
    tick();
    renderQuestion();
  }

  function tick() {
    if (!state) return;
    const left = (state.endsAt - Date.now()) / 1000;
    const el = document.getElementById('timer');
    if (el) {
      el.textContent = fmtTime(left);
      el.classList.toggle('low', left <= 120);
    }
    if (left <= 0) finishTest(true);
  }

  function answeredCount() {
    return Object.keys(state.answers).length;
  }

  function renderQuestion() {
    clearInterval(memoTimer); memoTimer = null;
    const item = state.items[state.idx];
    const q = item.q;
    const total = state.items.length;
    const cat = CATEGORIES[q.cat];

    const head =
      '<div class="q-head">' +
        '<span class="q-count">Question ' + (state.idx + 1) + ' of ' + total + '</span>' +
        '<span class="chip cat-' + q.cat + '">' + esc(cat.name) + '</span>' +
      '</div>' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + answeredCount() + '">' +
        '<div class="progress-bar" style="width:' + (answeredCount() / total * 100) + '%"></div>' +
      '</div>';

    if (q.memorize && !state.memoSeen[q.id]) {
      renderMemorise(head, item);
      return;
    }

    const chosen = state.answers[q.id];
    const isFig = !!q.optionLabels;
    let html = '<section class="panel question">' + head +
      '<h2 class="prompt">' + esc(q.prompt) + '</h2>' +
      (q.figure ? '<div class="figure">' + q.figure + '</div>' : '') +
      '<div class="options' + (isFig ? ' fig-options' : '') + '" role="radiogroup" aria-label="Answer options">' +
      item.opts.map(function (o, n) {
        return '<button type="button" class="option' + (chosen === o.i ? ' selected' : '') + '" role="radio" ' +
          'aria-checked="' + (chosen === o.i) + '" data-i="' + o.i + '"' + (isFig ? ' aria-label="' + esc(o.label) + '"' : '') + '>' +
          '<span class="key">' + (n + 1) + '</span>' +
          '<span class="opt-body">' + (isFig ? o.content : esc(o.content)) + '</span></button>';
      }).join('') +
      '</div>';

    if (state.confirming) {
      const missing = total - answeredCount();
      html += '<div class="confirm" role="alertdialog" aria-label="Finish the test">' +
        '<p><strong>' + missing + ' question' + (missing === 1 ? ' is' : 's are') + ' unanswered.</strong> ' +
        'Unanswered questions count as incorrect.</p>' +
        '<div class="confirm-actions"><button class="btn" id="goFirstMissing">Go to first unanswered</button>' +
        '<button class="btn primary" id="finishAnyway">Finish anyway</button></div></div>';
    }

    html += '<div class="nav-row">' +
        '<button class="btn" id="prevBtn"' + (state.idx === 0 ? ' disabled' : '') + '>Back</button>' +
        (state.idx < total - 1
          ? '<button class="btn primary" id="nextBtn">' + (chosen === undefined ? 'Skip' : 'Next') + '</button>'
          : '<button class="btn primary" id="finishBtn">Finish test</button>') +
      '</div>' +
      '</section>' +
      '<nav class="navigator" aria-label="Question navigator">' +
      state.items.map(function (it, n) {
        const cls = (n === state.idx ? ' current' : '') + (state.answers[it.q.id] !== undefined ? ' done' : '');
        return '<button type="button" class="nav-dot' + cls + '" data-n="' + n + '" aria-label="Go to question ' + (n + 1) +
          (state.answers[it.q.id] !== undefined ? ' (answered)' : '') + '">' + (n + 1) + '</button>';
      }).join('') +
      '</nav>';

    app.innerHTML = html;

    app.querySelectorAll('.option').forEach(function (b) {
      b.addEventListener('click', function () { choose(Number(b.dataset.i)); });
    });
    app.querySelectorAll('.nav-dot').forEach(function (b) {
      b.addEventListener('click', function () { goTo(Number(b.dataset.n)); });
    });
    const prev = document.getElementById('prevBtn');
    if (prev) prev.addEventListener('click', function () { goTo(state.idx - 1); });
    const next = document.getElementById('nextBtn');
    if (next) next.addEventListener('click', function () { goTo(state.idx + 1); });
    const fin = document.getElementById('finishBtn');
    if (fin) fin.addEventListener('click', requestFinish);
    const fa = document.getElementById('finishAnyway');
    if (fa) fa.addEventListener('click', function () { finishTest(false); });
    const gm = document.getElementById('goFirstMissing');
    if (gm) gm.addEventListener('click', function () {
      const n = state.items.findIndex(function (it) { return state.answers[it.q.id] === undefined; });
      goTo(n);
    });
  }

  function renderMemorise(head, item) {
    const q = item.q;
    const total = q.memorize.seconds;
    const until = Date.now() + total * 1000;
    app.innerHTML = '<section class="panel question memorise">' + head +
      '<h2 class="prompt">' + esc(q.memorize.label) + '</h2>' +
      '<p class="muted">You will be asked about them once they disappear. They are shown only once.</p>' +
      '<div class="figure">' + q.memorize.html + '</div>' +
      '<div class="memo-bar"><div class="memo-bar-fill" id="memoFill"></div></div>' +
      '<p class="muted center" id="memoLeft"></p>' +
      '</section>';

    function step() {
      const left = (until - Date.now()) / 1000;
      const fill = document.getElementById('memoFill');
      const txt = document.getElementById('memoLeft');
      if (!fill || !txt) { clearInterval(memoTimer); memoTimer = null; return; }
      fill.style.width = Math.max(0, left / total * 100) + '%';
      txt.textContent = Math.max(0, Math.ceil(left)) + ' s';
      if (left <= 0) {
        clearInterval(memoTimer); memoTimer = null;
        state.memoSeen[q.id] = true;
        renderQuestion();
      }
    }
    memoTimer = setInterval(step, 100);
    step();
  }

  function choose(i) {
    const q = state.items[state.idx].q;
    state.answers[q.id] = i;
    state.confirming = false;
    renderQuestion();
    const sel = app.querySelector('.option.selected');
    if (sel) sel.focus();
  }

  function goTo(n) {
    if (n < 0 || n >= state.items.length) return;
    // Leaving a memorise screen early still counts as having seen it.
    const cur = state.items[state.idx].q;
    if (cur.memorize) state.memoSeen[cur.id] = true;
    state.idx = n;
    state.confirming = false;
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function requestFinish() {
    if (answeredCount() < state.items.length) {
      state.confirming = true;
      renderQuestion();
      const c = app.querySelector('.confirm');
      if (c) c.scrollIntoView({ block: 'center' });
    } else {
      finishTest(false);
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!state || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!app.querySelector('.options')) return; // memorise phase or other screen
    if (e.key >= '1' && e.key <= '9') {
      const opt = state.items[state.idx].opts[Number(e.key) - 1];
      if (opt) { e.preventDefault(); choose(opt.i); }
    } else if (e.key === 'ArrowRight') {
      if (state.idx < state.items.length - 1) goTo(state.idx + 1);
    } else if (e.key === 'ArrowLeft') {
      goTo(state.idx - 1);
    }
  });

  /* ---------- scoring ---------- */

  function score(items, answers) {
    const cats = {};
    CAT_ORDER.forEach(function (c) { cats[c] = { earned: 0, max: 0, correct: 0, count: 0 }; });
    let earned = 0, max = 0, correct = 0;
    items.forEach(function (it) {
      const q = it.q, c = cats[q.cat];
      const ok = answers[q.id] === q.answer;
      c.max += q.d; c.count += 1; max += q.d;
      if (ok) { c.earned += q.d; c.correct += 1; earned += q.d; correct += 1; }
    });
    CAT_ORDER.forEach(function (c) { cats[c].pct = cats[c].max ? Math.round(cats[c].earned / cats[c].max * 100) : 0; });

    // Difficulty-weighted share of points, mapped onto the familiar mean-100 / SD-15 scale.
    // A weighted score of 50% maps to 100, and each 20 percentage points is one standard deviation.
    const p = max ? earned / max : 0;
    const iq = Math.round(100 + 15 * (p - 0.5) / 0.2);
    const percentile = Math.min(99, Math.max(1, Math.round(normCdf((iq - 100) / 15) * 100)));

    let band;
    if (iq >= 130) band = 'Very high';
    else if (iq >= 120) band = 'High';
    else if (iq >= 110) band = 'Above average';
    else if (iq >= 90) band = 'Average';
    else if (iq >= 80) band = 'Below average';
    else band = 'Low';

    // Classify each area.
    const pcts = CAT_ORDER.map(function (c) { return cats[c].pct; });
    const hi = Math.max.apply(null, pcts), lo = Math.min.apply(null, pcts);
    CAT_ORDER.forEach(function (c) {
      cats[c].tag = cats[c].pct >= 70 ? 'strength' : cats[c].pct < 50 ? 'develop' : 'solid';
    });
    const strengths = CAT_ORDER.filter(function (c) { return cats[c].tag === 'strength'; });
    const develop = CAT_ORDER.filter(function (c) { return cats[c].tag === 'develop'; });
    let relStrength = null, relDevelop = null;
    if (hi > lo) {
      if (!strengths.length) relStrength = CAT_ORDER.filter(function (c) { return cats[c].pct === hi; })[0];
      if (!develop.length) relDevelop = CAT_ORDER.filter(function (c) { return cats[c].pct === lo; })[0];
    }
    const byPct = function (a, b) { return cats[b].pct - cats[a].pct; };
    strengths.sort(byPct);
    develop.sort(function (a, b) { return cats[a].pct - cats[b].pct; });

    return {
      cats: cats, earned: earned, max: max, correct: correct, total: items.length,
      iq: iq, percentile: percentile, band: band,
      strengths: strengths, develop: develop, relStrength: relStrength, relDevelop: relDevelop,
      top: CAT_ORDER.filter(function (c) { return cats[c].pct === hi; })[0]
    };
  }

  function finishTest(timedOut) {
    if (!state) return;
    stopTimers();
    const used = Math.min(TEST_MINUTES * 60, (Date.now() - state.startedAt) / 1000);
    const result = score(state.items, state.answers);
    result.timeUsed = used;
    result.timedOut = timedOut;
    saveHistory({
      date: new Date().toISOString(), iq: result.iq, correct: result.correct, total: result.total,
      top: CATEGORIES[result.top].name
    });
    renderResults(result, state.items, state.answers);
    state = null;
  }

  /* ---------- results ---------- */

  function ring(iq) {
    const min = 60, max = 140, r = 70, circ = 2 * Math.PI * r;
    const frac = Math.min(1, Math.max(0, (iq - min) / (max - min)));
    return '<svg class="ring" viewBox="0 0 180 180" role="img" aria-label="Estimated score ' + iq + '">' +
      '<circle cx="90" cy="90" r="' + r + '" class="ring-track"/>' +
      '<circle cx="90" cy="90" r="' + r + '" class="ring-value" stroke-dasharray="' + (circ * frac).toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 90 90)"/>' +
      '<text x="90" y="88" class="ring-num" text-anchor="middle">' + iq + '</text>' +
      '<text x="90" y="112" class="ring-cap" text-anchor="middle">estimated score</text></svg>';
  }

  function areaCard(c, r, kind, relative) {
    const cat = CATEGORIES[c], s = r.cats[c];
    return '<article class="area-card ' + kind + '">' +
      '<h3>' + esc(cat.name) + ' <span class="pct">' + s.pct + '%</span></h3>' +
      (relative ? '<p class="muted small">' + esc(relative) + '</p>' : '') +
      '<p>' + esc(kind === 'strength' ? cat.strength : cat.develop) + '</p></article>';
  }

  function renderResults(r, items, answers) {
    headerRight.innerHTML = '';
    const tagText = { strength: 'Strength', solid: 'Solid', develop: 'Develop' };

    let summary;
    if (r.strengths.length && r.develop.length) {
      summary = 'Your profile is uneven: clear strengths alongside areas with room to grow. Targeted practice in the weaker areas will move your overall score the most.';
    } else if (r.strengths.length && !r.develop.length) {
      summary = 'Your profile is strong and well balanced, with no area falling below the halfway mark.';
    } else if (!r.strengths.length && r.develop.length) {
      summary = 'No area stood out as a clear strength on this attempt. Start with the lowest-scoring area below, where practice pays off fastest.';
    } else {
      summary = 'Your results are even across the five areas, all in the middle range.';
    }

    let html =
      '<section class="panel result-hero">' +
        ring(r.iq) +
        '<div class="result-text">' +
          '<h1>' + esc(r.band) + ' range</h1>' +
          '<p class="lead">On a standard IQ scale (average 100), a score of ' + r.iq + ' sits at about the ' +
            ordinal(r.percentile) + ' percentile.</p>' +
          '<div class="facts compact">' +
            '<div class="fact"><strong>' + r.correct + ' / ' + r.total + '</strong><span>correct</span></div>' +
            '<div class="fact"><strong>' + r.earned + ' / ' + r.max + '</strong><span>weighted points</span></div>' +
            '<div class="fact"><strong>' + fmtTime(r.timeUsed) + '</strong><span>time used</span></div>' +
          '</div>' +
          (r.timedOut ? '<p class="notice">Time ran out, so unanswered questions were counted as incorrect.</p>' : '') +
        '</div>' +
      '</section>' +

      '<section class="panel">' +
        '<h2>Your reasoning profile</h2>' +
        '<p class="muted">' + esc(summary) + '</p>' +
        '<div class="bars">' +
        CAT_ORDER.map(function (c) {
          const s = r.cats[c];
          return '<div class="bar-row">' +
            '<div class="bar-label">' + esc(CATEGORIES[c].name) + '</div>' +
            '<div class="bar-track"><div class="bar-fill ' + s.tag + '" style="width:' + Math.max(s.pct, 2) + '%"></div></div>' +
            '<div class="bar-val">' + s.pct + '%<span class="muted small"> · ' + s.correct + '/' + s.count + '</span></div>' +
            '<span class="tag ' + s.tag + '">' + tagText[s.tag] + '</span></div>';
        }).join('') +
        '</div>' +
        '<p class="muted small">Percentages are weighted by difficulty. 70% or more counts as a strength, and under 50% as an area to develop.</p>' +
      '</section>';

    html += '<section class="panel"><h2>Strengths</h2>';
    if (r.strengths.length) {
      html += '<div class="cards">' + r.strengths.map(function (c) { return areaCard(c, r, 'strength'); }).join('') + '</div>';
    } else if (r.relStrength) {
      html += '<div class="cards">' + areaCard(r.relStrength, r, 'strength', 'Your best area on this attempt, though it is below the 70% strength threshold.') + '</div>';
    } else {
      html += '<p class="muted">No single area stood out above the others on this attempt.</p>';
    }
    html += '</section>';

    html += '<section class="panel"><h2>Areas to develop</h2>';
    if (r.develop.length) {
      html += '<div class="cards">' + r.develop.map(function (c) { return areaCard(c, r, 'develop'); }).join('') + '</div>';
    } else if (r.relDevelop) {
      html += '<div class="cards">' + areaCard(r.relDevelop, r, 'develop', 'Your lowest area on this attempt, though it is not below the 50% threshold.') + '</div>';
    } else if (r.correct === r.total) {
      html += '<p class="muted">You answered every question correctly, so this test found no area to develop. A longer or harder test would be needed to find your ceiling.</p>';
    } else {
      html += '<p class="muted">No single area fell behind the others on this attempt.</p>';
    }
    html += '</section>';

    html += '<section class="panel"><h2>Review your answers</h2><div class="review">' +
      items.map(function (it, n) {
        const q = it.q, a = answers[q.id], ok = a === q.answer;
        const label = function (i) { return q.optionLabels ? q.optionLabels[i] : q.options[i]; };
        return '<details class="rev ' + (ok ? 'ok' : 'bad') + '"><summary>' +
          '<span class="rev-mark" aria-hidden="true">' + (ok ? '✓' : '✗') + '</span>' +
          '<span class="rev-n">' + (n + 1) + '.</span> ' +
          '<span class="rev-q">' + esc(q.memorize ? q.prompt + ' (memory)' : q.prompt) + '</span>' +
          '<span class="chip cat-' + q.cat + '">' + esc(CATEGORIES[q.cat].short) + '</span></summary>' +
          '<div class="rev-body">' +
            (q.figure ? '<div class="figure small-fig">' + q.figure + '</div>' : '') +
            (q.memorize ? '<div class="figure small-fig">' + q.memorize.html + '</div>' : '') +
            '<p><strong>Your answer:</strong> ' + (a === undefined ? '<em>not answered</em>' : esc(label(a))) + '</p>' +
            (ok ? '' : '<p><strong>Correct answer:</strong> ' + esc(label(q.answer)) + '</p>') +
            '<p class="muted">' + esc(q.explain) + '</p>' +
          '</div></details>';
      }).join('') +
      '</div></section>' +

      '<div class="nav-row end">' +
        '<button class="btn" id="homeBtn">Home</button>' +
        '<button class="btn" id="printBtn">Print results</button>' +
        '<button class="btn primary" id="retakeBtn">Retake the test</button>' +
      '</div>';

    app.innerHTML = html;
    document.getElementById('homeBtn').addEventListener('click', renderHome);
    document.getElementById('retakeBtn').addEventListener('click', startTest);
    document.getElementById('printBtn').addEventListener('click', function () { window.print(); });
    window.scrollTo(0, 0);
  }

  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* ---------- boot ---------- */

  document.getElementById('brandLink').addEventListener('click', function (e) {
    e.preventDefault();
    if (state && !window.confirm('Leave the test? Your progress will be lost.')) return;
    renderHome();
  });

  window.addEventListener('beforeunload', function (e) {
    if (state) { e.preventDefault(); e.returnValue = ''; }
  });

  // Exposed for automated checks.
  window.IQWeb = { score: score, buildOrder: buildOrder };

  renderHome();
})();

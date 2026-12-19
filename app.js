(function () {
  'use strict';

  var DATA = window.QUIZ_DATA || { tests: [] };
  var TESTS = DATA.tests || [];
  var TEST_BY_ID = {};
  TESTS.forEach(function (t) { TEST_BY_ID[t.id] = t; });

  var LETTERS = ['А', 'Б', 'В', 'Г', 'Д'];
  var BANK_BADGES = {
    'bank-s1': 'Навыки',
    'bank-s2': 'Лаборатория',
    'bank-s3': 'Терапия',
    'bank-s4': 'Фтизиатрия',
    'bank-s5': 'Реабилитация'
  };
  var SERIES_COLORS = {
    'pm03': 'var(--series-1)',
    'bank-s1': 'var(--series-2)',
    'bank-s2': 'var(--series-3)',
    'bank-s3': 'var(--series-4)',
    'bank-s4': 'var(--series-5)',
    'bank-s5': 'var(--series-6)',
    'bank-all': 'var(--series-7)'
  };
  var STORE = {
    theme: 'medquiz_theme_v1',
    settings: 'medquiz_settings_v1',
    history: 'medquiz_history_v1'
  };

  /* ---------- safe storage ---------- */
  var storageOk = (function () {
    try {
      var k = '__medquiz_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }

  function loadSettingsAll() {
    try {
      var obj = JSON.parse(safeGet(STORE.settings) || '{}');
      return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
    } catch (e) { return {}; }
  }
  function getSettings(testId) {
    var s = state.settings[testId] || {};
    return {
      order: s.order === 'sequential' ? 'sequential' : 'random',
      count: Math.max(0, Number(s.count) || 0),
      shuffleOptions: s.shuffleOptions !== false
    };
  }
  function saveSettings(testId, s) {
    state.settings[testId] = s;
    safeSet(STORE.settings, JSON.stringify(state.settings));
  }
  function loadHistory() {
    try {
      var obj = JSON.parse(safeGet(STORE.history) || 'null');
      if (!obj || !Array.isArray(obj.attempts)) return [];
      return obj.attempts.filter(function (a) {
        return a && typeof a.ts === 'number' && typeof a.testId === 'string' &&
          typeof a.percent === 'number' && a.percent >= 0 && a.percent <= 100 &&
          typeof a.total === 'number' && a.total > 0;
      }).slice(-300);
    } catch (e) { return []; }
  }
  function saveHistory() {
    safeSet(STORE.history, JSON.stringify({ attempts: state.history.slice(-300) }));
  }

  /* ---------- state ---------- */
  var state = {
    screen: 'home',
    setupTestId: null,
    settings: loadSettingsAll(),
    history: loadHistory(),
    chartFilter: 'all',
    run: null
  };

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    themeToggle: $('themeToggle'),
    home: $('screen-home'),
    setup: $('screen-setup'),
    quiz: $('screen-quiz'),
    result: $('screen-result'),
    testGroups: $('testGroups'),
    chartFilter: $('chartFilter'),
    storageNote: $('storageNote'),
    progressEmpty: $('progressEmpty'),
    progressContent: $('progressContent'),
    statAttempts: $('statAttempts'),
    statBest: $('statBest'),
    statLast: $('statLast'),
    statDelta: $('statDelta'),
    homeChart: $('homeChart'),
    chartLegend: $('chartLegend'),
    historyList: $('historyList'),
    historyRows: $('historyRows'),
    clearHistoryBtn: $('clearHistoryBtn'),
    setupBack: $('setupBack'),
    setupIcon: $('setupIcon'),
    setupTitle: $('setupTitle'),
    setupDesc: $('setupDesc'),
    setupMeta: $('setupMeta'),
    setupBest: $('setupBest'),
    setupCount: $('setupCount'),
    setupShuffle: $('setupShuffle'),
    setupStart: $('setupStart'),
    qCounter: $('qCounter'),
    scoreInfo: $('scoreInfo'),
    progressWrap: $('progressWrap'),
    progressBar: $('progressBar'),
    qBadge: $('qBadge'),
    qOriginal: $('qOriginal'),
    questionText: $('questionText'),
    options: $('options'),
    feedback: $('feedback'),
    fbIcon: $('fbIcon'),
    fbTitle: $('fbTitle'),
    fbText: $('fbText'),
    nextBtn: $('nextBtn'),
    quitBtn: $('quitBtn'),
    scoreRing: $('scoreRing'),
    scorePercent: $('scorePercent'),
    resultTitle: $('resultTitle'),
    resultSummary: $('resultSummary'),
    resultMeta: $('resultMeta'),
    deltaBox: $('deltaBox'),
    deltaArrow: $('deltaArrow'),
    deltaText: $('deltaText'),
    againBtn: $('againBtn'),
    retryMistakesBtn: $('retryMistakesBtn'),
    mistakesCount: $('mistakesCount'),
    homeBtn: $('homeBtn'),
    resultProgressBlock: $('resultProgressBlock'),
    resultChartSub: $('resultChartSub'),
    resultChart: $('resultChart'),
    mistakesBlock: $('mistakesBlock'),
    mistakesPill: $('mistakesPill'),
    mistakesList: $('mistakesList'),
    allDetails: $('allDetails'),
    allList: $('allList')
  };

  /* ---------- utilities ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }
  function pluralGen(n) {
    var n10 = n % 10, n100 = n % 100;
    return (n10 === 1 && n100 !== 11) ? 'вопроса' : 'вопросов';
  }
  function formatTime(ms) {
    var total = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(total / 60), s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function formatShortDate(ts) {
    var d = new Date(ts);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1);
  }
  function formatHistoryDate(ts) {
    var d = new Date(ts);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function formatDateTime(ts) {
    var d = new Date(ts);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function testShort(testId) {
    var t = TEST_BY_ID[testId];
    return t ? t.short : testId;
  }
  function seriesColor(testId) {
    return SERIES_COLORS[testId] || 'var(--series-1)';
  }

  /* ---------- theme ---------- */
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    if (themeMeta) themeMeta.setAttribute('content', t === 'dark' ? '#0a0a0a' : '#f3f3f3');
    if (el.themeToggle) {
      el.themeToggle.setAttribute('aria-label', t === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
      el.themeToggle.setAttribute('title', t === 'dark' ? 'Светлая тема' : 'Тёмная тема');
    }
  }
  function initTheme() {
    var saved = safeGet(STORE.theme);
    var theme = saved;
    if (theme !== 'dark' && theme !== 'light') {
      var prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      theme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(theme);
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    safeSet(STORE.theme, next);
  }

  /* ---------- pools & screens ---------- */
  function getTestCount(testId) {
    var t = TEST_BY_ID[testId];
    if (!t) return 0;
    return t.virtual ? (t.count || 0) : (t.questions ? t.questions.length : 0);
  }

  function getPool(testId) {
    var t = TEST_BY_ID[testId];
    if (!t) return [];
    if (t.virtual) {
      var out = [], n = 0;
      (t.sections || []).forEach(function (sid) {
        var sec = TEST_BY_ID[sid];
        if (!sec || !sec.questions) return;
        sec.questions.forEach(function (q) {
          n += 1;
          out.push({
            uid: sid + ':' + q.id,
            num: n,
            srcShort: sec.short,
            srcNum: q.id,
            q: q.q,
            options: q.options.slice(),
            correct: q.correct
          });
        });
      });
      return out;
    }
    return (t.questions || []).map(function (q) {
      return {
        uid: testId + ':' + q.id,
        num: q.id,
        srcShort: null,
        srcNum: null,
        q: q.q,
        options: q.options.slice(),
        correct: q.correct
      };
    });
  }

  function showScreen(name) {
    state.screen = name;
    el.home.classList.toggle('hidden', name !== 'home');
    el.setup.classList.toggle('hidden', name !== 'setup');
    el.quiz.classList.toggle('hidden', name !== 'quiz');
    el.result.classList.toggle('hidden', name !== 'result');
    window.scrollTo(0, 0);
  }

  function getTestStats(testId) {
    var list = state.history.filter(function (a) { return a.testId === testId; });
    if (!list.length) return { attempts: 0, best: null, last: null };
    var best = list.reduce(function (m, a) { return Math.max(m, a.percent); }, 0);
    return { attempts: list.length, best: best, last: list[list.length - 1].percent };
  }

  /* ---------- home ---------- */
  function badgeFor(test) {
    if (test.badge) return test.badge;
    if (test.virtual) return String(test.count || 'Все');
    return BANK_BADGES[test.id] || 'Банк';
  }

  function testCardHTML(test) {
    var n = getTestCount(test.id);
    var st = getTestStats(test.id);
    var progressText = st.attempts
      ? 'Лучший: ' + st.best + '% · ' + st.attempts + ' ' + plural(st.attempts, 'попытка', 'попытки', 'попыток')
      : 'Ещё не проходили';
    return '<button class="test-card' + (test.virtual ? ' featured' : '') + '" type="button" data-test-id="' + esc(test.id) + '" aria-label="Выбрать тест: ' + esc(test.title) + '">' +
      '<span class="test-card-top"><span class="test-badge">' + esc(badgeFor(test)) + '</span>' +
      '<span class="test-count">' + n + ' ' + plural(n, 'вопрос', 'вопроса', 'вопросов') + '</span></span>' +
      '<span class="test-title">' + esc(test.title) + '</span>' +
      '<span class="test-desc">' + esc(test.desc) + '</span>' +
      '<span class="test-foot"><span class="test-progress' + (st.attempts ? ' has' : '') + '">' + esc(progressText) + '</span>' +
      '<span class="test-go">Выбрать →</span></span></button>';
  }

  function renderTestCards() {
    var groups = [];
    var byGroup = {};
    TESTS.forEach(function (t) {
      var g = t.group || 'Тесты';
      if (!byGroup[g]) { byGroup[g] = []; groups.push(g); }
      byGroup[g].push(t);
    });
    var html = '';
    groups.forEach(function (g) {
      var list = byGroup[g].slice();
      list.sort(function (a, b) { return (b.virtual ? 1 : 0) - (a.virtual ? 1 : 0); });
      html += '<div class="group-label">' + esc(g) + '</div>';
      var featured = list.filter(function (t) { return t.virtual; });
      var rest = list.filter(function (t) { return !t.virtual; });
      if (featured.length) {
        html += '<div class="test-grid single">' + featured.map(testCardHTML).join('') + '</div>';
        if (rest.length) html += '<div class="test-grid" style="margin-top:10px">' + rest.map(testCardHTML).join('') + '</div>';
      } else if (rest.length === 1) {
        html += '<div class="test-grid single">' + testCardHTML(rest[0]) + '</div>';
      } else {
        html += '<div class="test-grid">' + rest.map(testCardHTML).join('') + '</div>';
      }
    });
    el.testGroups.innerHTML = html;
  }

  function renderChartFilter() {
    var cur = state.chartFilter;
    var html = '<option value="all">Все тесты</option>';
    TESTS.forEach(function (t) {
      html += '<option value="' + esc(t.id) + '">' + esc(t.short) + '</option>';
    });
    el.chartFilter.innerHTML = html;
    var valid = cur === 'all' || !!TEST_BY_ID[cur];
    el.chartFilter.value = valid ? cur : 'all';
    state.chartFilter = el.chartFilter.value;
  }

  function renderProgress() {
    if (!storageOk) {
      el.storageNote.classList.remove('hidden');
      el.storageNote.textContent = 'В этом режиме открытия браузер не разрешает локальное сохранение — после перезагрузки история и график могут не сохраниться. На опубликованном сайте по https-ссылке (или если разрешить хранение данных сайта) прогресс сохраняется.';
    } else {
      el.storageNote.classList.add('hidden');
    }
    var filter = state.chartFilter;
    var list = filter === 'all'
      ? state.history.slice()
      : state.history.filter(function (a) { return a.testId === filter; });

    if (!list.length) {
      el.progressEmpty.classList.remove('hidden');
      el.progressContent.classList.add('hidden');
      return;
    }
    el.progressEmpty.classList.add('hidden');
    el.progressContent.classList.remove('hidden');

    var last = list[list.length - 1];
    var prev = list.length > 1 ? list[list.length - 2] : null;
    var best = list.reduce(function (m, a) { return Math.max(m, a.percent); }, 0);

    el.statAttempts.textContent = String(list.length);
    el.statBest.textContent = best + '%';
    el.statLast.textContent = last.percent + '%';
    if (prev) {
      var d = last.percent - prev.percent;
      el.statDelta.textContent = d > 0 ? '+' + d + '%' : (d < 0 ? '−' + Math.abs(d) + '%' : '0%');
      el.statDelta.className = 'stat-value ' + (d > 0 ? 'good' : (d < 0 ? 'bad' : 'neutral'));
    } else {
      el.statDelta.textContent = '—';
      el.statDelta.className = 'stat-value neutral';
    }

    renderChartInto(el.homeChart, list, {
      colorByTest: filter === 'all',
      height: window.innerWidth < 600 ? 210 : 245,
      maxPoints: 24,
      ariaLabel: 'График результатов по попыткам'
    });

    if (filter === 'all') {
      var ids = [];
      list.forEach(function (a) { if (ids.indexOf(a.testId) === -1) ids.push(a.testId); });
      el.chartLegend.innerHTML = ids.map(function (id) {
        return '<span class="legend-item"><span class="legend-dot" style="background:' + seriesColor(id) + '"></span>' + esc(testShort(id)) + '</span>';
      }).join('');
    } else {
      el.chartLegend.innerHTML = '';
    }

    var rows = list.slice(-8).reverse();
    el.historyRows.innerHTML = rows.map(function (a) {
      return '<div class="history-row">' +
        '<span class="history-date">' + esc(formatHistoryDate(a.ts)) + '</span>' +
        '<span class="history-test">' + esc(a.testShort || testShort(a.testId)) + '</span>' +
        '<span class="history-result">' + a.percent + '%</span>' +
        '</div>';
    }).join('');
  }

  function renderHome() {
    renderTestCards();
    renderChartFilter();
    renderProgress();
  }

  /* ---------- setup ---------- */
  function openSetup(testId) {
    var test = TEST_BY_ID[testId];
    if (!test) return;
    state.setupTestId = testId;
    var total = getTestCount(testId);
    el.setupIcon.textContent = badgeFor(test);
    el.setupTitle.textContent = test.title;
    el.setupDesc.textContent = test.desc;
    el.setupMeta.textContent = test.group + ' · ' + total + ' ' + plural(total, 'вопрос', 'вопроса', 'вопросов') + ' · один правильный ответ из 4 (в отдельных заданиях банка — из 3)';
    var st = getTestStats(testId);
    if (st.attempts) {
      el.setupBest.textContent = 'Лучший результат: ' + st.best + '% · попыток: ' + st.attempts + ' · последний: ' + st.last + '%';
      el.setupBest.classList.remove('hidden');
    } else {
      el.setupBest.classList.add('hidden');
    }

    var counts = [0];
    [100, 50, 30, 20, 10].forEach(function (c) { if (c < total) counts.push(c); });
    var countLabels = counts.map(function (c) {
      if (c === 0) return 'Все ' + total + ' ' + plural(total, 'вопрос', 'вопроса', 'вопросов');
      return c + ' ' + plural(c, 'вопрос', 'вопроса', 'вопросов');
    });
    el.setupCount.innerHTML = counts.map(function (c, i) {
      return '<option value="' + c + '">' + esc(countLabels[i]) + '</option>';
    }).join('');

    var s = getSettings(testId);
    var radios = document.querySelectorAll('input[name="setupOrder"]');
    Array.prototype.forEach.call(radios, function (r) { r.checked = (r.value === s.order); });
    el.setupCount.value = counts.indexOf(s.count) !== -1 ? String(s.count) : '0';
    el.setupShuffle.checked = s.shuffleOptions;
    showScreen('setup');
  }

  /* ---------- quiz ---------- */
  function startRun(testId, mode, predefinedPool) {
    var test = TEST_BY_ID[testId];
    if (!test) return;
    var settings = getSettings(testId);
    var pool = predefinedPool && predefinedPool.length ? predefinedPool.slice() : getPool(testId);
    if (!pool.length) return;
    var chosen;
    if (mode === 'mistakes') {
      chosen = pool.slice();
      if (settings.order === 'sequential') {
        chosen.sort(function (a, b) { return a.num - b.num; });
      } else {
        chosen = shuffle(chosen);
      }
    } else {
      var totalPool = pool.length;
      var count = settings.count > 0 ? Math.min(settings.count, totalPool) : totalPool;
      chosen = count >= totalPool ? pool.slice() : shuffle(pool).slice(0, count);
      if (settings.order === 'sequential') {
        chosen.sort(function (a, b) { return a.num - b.num; });
      } else {
        chosen = shuffle(chosen);
      }
    }

    var questions = chosen.map(function (src) {
      var opts = settings.shuffleOptions ? shuffle(src.options) : src.options.slice();
      return {
        uid: src.uid,
        num: src.num,
        srcShort: src.srcShort || null,
        srcNum: src.srcNum || null,
        q: src.q,
        options: opts,
        correct: opts.indexOf(src.options[src.correct]),
        correctText: src.options[src.correct],
        source: src
      };
    });

    state.run = {
      testId: testId,
      mode: mode,
      questions: questions,
      idx: 0,
      correct: 0,
      answeredCount: 0,
      answers: [],
      answered: false,
      startTime: Date.now(),
      endTime: null,
      settings: { order: settings.order, count: settings.count, shuffleOptions: settings.shuffleOptions }
    };
    showScreen('quiz');
    renderQuestion();
  }

  function answerLabel(q) {
    return q.srcShort ? (q.srcShort + ' · № ' + q.srcNum) : ('№ ' + q.num);
  }

  function renderQuestion() {
    var run = state.run;
    var q = run.questions[run.idx];
    var total = run.questions.length;
    run.answered = false;

    el.qCounter.textContent = 'Вопрос ' + (run.idx + 1) + ' из ' + total;
    el.scoreInfo.textContent = 'Правильно: ' + run.correct + ' из ' + run.answeredCount;
    var pct = total ? Math.round((run.answeredCount / total) * 100) : 0;
    el.progressBar.style.width = pct + '%';
    el.progressWrap.setAttribute('aria-valuenow', String(pct));

    el.qBadge.textContent = 'Вопрос ' + (run.idx + 1);
    el.qOriginal.textContent = (run.mode === 'mistakes' ? 'Повторение ошибок · ' : '') + answerLabel(q);
    el.questionText.textContent = q.q;

    el.options.innerHTML = '';
    q.options.forEach(function (text, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.dataset.index = String(i);
      var letter = document.createElement('span');
      letter.className = 'option-letter';
      letter.textContent = LETTERS[i] || String(i + 1);
      var span = document.createElement('span');
      span.className = 'option-text';
      span.textContent = text;
      var tag = document.createElement('span');
      tag.className = 'option-tag';
      btn.appendChild(letter);
      btn.appendChild(span);
      btn.appendChild(tag);
      btn.addEventListener('click', function () { selectAnswer(i); });
      el.options.appendChild(btn);
    });

    el.feedback.className = 'feedback hidden';
    el.feedback.setAttribute('aria-hidden', 'true');
    el.fbTitle.textContent = '';
    el.fbText.textContent = '';
    el.fbIcon.textContent = '';
    el.nextBtn.classList.add('hidden');
    el.nextBtn.textContent = (run.idx === total - 1) ? 'Показать результат' : 'Следующий вопрос →';
  }

  function selectAnswer(i) {
    var run = state.run;
    if (!run || run.answered) return;
    var q = run.questions[run.idx];
    if (i < 0 || i >= q.options.length) return;

    run.answered = true;
    run.answeredCount += 1;
    var isCorrect = (i === q.correct);
    if (isCorrect) run.correct += 1;

    var chosenText = q.options[i];
    run.answers.push({
      uid: q.uid,
      label: answerLabel(q),
      question: q.q,
      options: q.options.slice(),
      chosenIndex: i,
      chosenText: chosenText,
      correctIndex: q.correct,
      correctText: q.correctText,
      isCorrect: isCorrect
    });

    var buttons = Array.prototype.slice.call(el.options.querySelectorAll('.option'));
    buttons.forEach(function (btn, idx) {
      btn.disabled = true;
      var tag = btn.querySelector('.option-tag');
      if (idx === q.correct) {
        btn.classList.add('correct');
        tag.textContent = 'Правильный ответ';
      }
      if (idx === i && !isCorrect) {
        btn.classList.add('wrong');
        tag.textContent = 'Ваш ответ';
      }
      if (idx === i && isCorrect) {
        tag.textContent = 'Ваш ответ — верно';
      }
      if (idx !== i && idx !== q.correct) {
        btn.classList.add('dim');
      }
    });

    el.feedback.className = 'feedback ' + (isCorrect ? 'good' : 'bad');
    el.feedback.removeAttribute('aria-hidden');
    el.fbIcon.textContent = isCorrect ? '✓' : '✕';
    el.fbTitle.textContent = isCorrect ? 'Верно!' : 'Неверно';
    el.fbText.textContent = isCorrect
      ? 'Вы выбрали правильный ответ: ' + q.correctText
      : 'Правильный ответ: ' + q.correctText;

    el.scoreInfo.textContent = 'Правильно: ' + run.correct + ' из ' + run.answeredCount;
    var total = run.questions.length;
    var pct = total ? Math.round((run.answeredCount / total) * 100) : 0;
    el.progressBar.style.width = pct + '%';
    el.progressWrap.setAttribute('aria-valuenow', String(pct));

    el.nextBtn.classList.remove('hidden');
    el.nextBtn.focus({ preventScroll: true });
    if (window.setTimeout) {
      window.setTimeout(function () {
        if (state.screen !== 'quiz' || !el.feedback || el.feedback.classList.contains('hidden')) return;
        try { el.feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      }, 50);
    }
  }

  function nextQuestion() {
    var run = state.run;
    if (!run || !run.answered) return;
    if (run.idx < run.questions.length - 1) {
      run.idx += 1;
      renderQuestion();
    } else {
      finishRun();
    }
  }

  function finishRun() {
    var run = state.run;
    run.endTime = Date.now();
    var test = TEST_BY_ID[run.testId];
    var total = run.questions.length;
    var pct = total ? Math.round((run.correct / total) * 100) : 0;
    var mistakes = run.answers.filter(function (a) { return !a.isCorrect; });
    var durationSec = Math.max(1, Math.round((run.endTime - run.startTime) / 1000));

    var title = 'Стоит повторить материал';
    var ringColor = 'var(--bad)';
    if (pct >= 90) { title = 'Отлично!'; ringColor = 'var(--good)'; }
    else if (pct >= 75) { title = 'Хорошо!'; ringColor = 'var(--accent)'; }
    else if (pct >= 60) { title = 'Неплохо!'; ringColor = 'var(--mid)'; }

    el.scorePercent.textContent = pct + '%';
    el.scoreRing.style.background = 'conic-gradient(' + ringColor + ' ' + (pct * 3.6) + 'deg, var(--ring-track) 0deg)';
    el.resultTitle.textContent = title;
    el.resultSummary.textContent = 'Вы ответили правильно на ' + run.correct + ' из ' + total + ' ' + pluralGen(total) + '.';
    el.resultMeta.textContent = (run.mode === 'mistakes' ? 'Повторение ошибок · ' : '') +
      (test ? 'Тест: ' + test.short + ' · ' : '') +
      'Время: ' + formatTime(run.endTime - run.startTime) + ' · Ошибок: ' + mistakes.length + '.';

    /* ----- progress: save attempt & compute delta ----- */
    run.delta = null;
    run.bestPercent = null;
    if (run.mode === 'normal' && total > 0) {
      var prevList = state.history.filter(function (a) { return a.testId === run.testId; });
      var prev = prevList.length ? prevList[prevList.length - 1] : null;
      var bestBefore = prevList.reduce(function (m, a) { return Math.max(m, a.percent); }, -1);
      var attempt = {
        ts: Date.now(),
        testId: run.testId,
        testTitle: test ? test.title : run.testId,
        testShort: test ? test.short : run.testId,
        correct: run.correct,
        total: total,
        percent: pct,
        durationSec: durationSec
      };
      state.history.push(attempt);
      if (state.history.length > 300) state.history = state.history.slice(-300);
      saveHistory();
      run.delta = prev ? (pct - prev.percent) : null;
      run.prevPercent = prev ? prev.percent : null;
      run.bestPercent = Math.max(bestBefore, pct);
      run.attempt = attempt;
    }

    el.deltaBox.className = 'delta-box';
    if (run.mode === 'mistakes') {
      el.deltaBox.classList.add('neutral');
      el.deltaArrow.textContent = '↻';
      el.deltaText.textContent = 'Повторение ошибок: этот запуск не учитывается в графике прогресса.';
    } else if (run.delta === null) {
      el.deltaBox.classList.add('neutral');
      el.deltaArrow.textContent = '★';
      el.deltaText.textContent = 'Первый результат по этому тесту. Лучший результат: ' + run.bestPercent + '%.';
    } else if (run.delta > 0) {
      el.deltaBox.classList.add('good');
      el.deltaArrow.textContent = '▲';
      el.deltaText.textContent = 'Лучше, чем в прошлый раз, на +' + run.delta + '%. Лучший результат: ' + run.bestPercent + '%' +
        (run.bestPercent === pct ? ' — это новый рекорд!' : '.');
    } else if (run.delta < 0) {
      el.deltaBox.classList.add('bad');
      el.deltaArrow.textContent = '▼';
      el.deltaText.textContent = 'Ниже прошлого результата на −' + Math.abs(run.delta) + '%. Лучший результат: ' + run.bestPercent + '%.';
    } else {
      el.deltaBox.classList.add('neutral');
      el.deltaArrow.textContent = '=';
      el.deltaText.textContent = 'Результат тот же, что и в прошлый раз (' + pct + '%). Лучший результат: ' + run.bestPercent + '%.';
    }

    /* ----- mistakes ----- */
    if (mistakes.length > 0) {
      el.mistakesBlock.classList.remove('hidden');
      el.mistakesPill.textContent = mistakes.length;
      el.retryMistakesBtn.classList.remove('hidden');
      el.mistakesCount.textContent = String(mistakes.length);
      el.mistakesList.innerHTML = mistakes.map(function (a) {
        return '<div class="review-item bad">' +
          '<div class="review-head"><span class="review-num">' + esc(a.label) + '</span><span class="review-status">Ошибка</span></div>' +
          '<div class="review-q">' + esc(a.question) + '</div>' +
          '<div class="review-ans wrong"><span>Ваш ответ:</span>' + esc(a.chosenText) + '</div>' +
          '<div class="review-ans right"><span>Правильный ответ:</span>' + esc(a.correctText) + '</div>' +
          '</div>';
      }).join('');
    } else {
      el.mistakesBlock.classList.add('hidden');
      el.retryMistakesBtn.classList.add('hidden');
      el.mistakesList.innerHTML = '';
    }

    el.allList.innerHTML = run.answers.map(function (a) {
      if (a.isCorrect) {
        return '<div class="review-item ok">' +
          '<div class="review-head"><span class="review-num">' + esc(a.label) + '</span><span class="review-status">Верно</span></div>' +
          '<div class="review-q">' + esc(a.question) + '</div>' +
          '<div class="review-ans your-right"><span>Ваш ответ:</span>' + esc(a.chosenText) + '</div>' +
          '</div>';
      }
      return '<div class="review-item bad">' +
        '<div class="review-head"><span class="review-num">' + esc(a.label) + '</span><span class="review-status">Ошибка</span></div>' +
        '<div class="review-q">' + esc(a.question) + '</div>' +
        '<div class="review-ans wrong"><span>Ваш ответ:</span>' + esc(a.chosenText) + '</div>' +
        '<div class="review-ans right"><span>Правильный ответ:</span>' + esc(a.correctText) + '</div>' +
        '</div>';
    }).join('');
    el.allDetails.open = false;

    /* ----- result mini chart ----- */
    var showChart = (run.mode === 'normal' && total > 0);
    el.resultProgressBlock.classList.toggle('hidden', !showChart);
    if (showChart) {
      var testAttempts = state.history.filter(function (a) { return a.testId === run.testId; });
      var bestAll = testAttempts.reduce(function (m, a) { return Math.max(m, a.percent); }, 0);
      el.resultChartSub.textContent = (test ? test.short : '') + ' · попыток: ' + testAttempts.length + ' · лучший: ' + bestAll + '%';
      showScreen('result');
      window.requestAnimationFrame(function () {
        if (state.screen !== 'result') return;
        renderChartInto(el.resultChart, testAttempts.slice(-12), {
          height: window.innerWidth < 600 ? 175 : 200,
          maxPoints: 12,
          colorByTest: false,
          ariaLabel: 'График результатов по этому тесту'
        });
      });
    } else {
      el.resultChart.innerHTML = '';
      showScreen('result');
    }
  }

  /* ---------- charts ---------- */
  function renderChartInto(container, attempts, opts) {
    opts = opts || {};
    if (!container) return;
    var list = attempts.slice(-(opts.maxPoints || 24));
    if (!list.length) { container.innerHTML = ''; return; }
    var width = Math.max(280, Math.round(container.clientWidth || 620));
    var height = opts.height || (window.innerWidth < 600 ? 210 : 245);
    var m = { l: width < 420 ? 36 : 42, r: 14, t: 14, b: 26 };
    var plotW = width - m.l - m.r;
    var plotH = height - m.t - m.b;
    var n = list.length;
    var xs = list.map(function (a, i) {
      return n === 1 ? m.l + plotW / 2 : m.l + i * (plotW / (n - 1));
    });
    var ys = list.map(function (a) {
      var p = Math.max(0, Math.min(100, Number(a.percent) || 0));
      return m.t + plotH * (1 - p / 100);
    });

    var svg = '<svg class="chart-svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + esc(opts.ariaLabel || 'График результатов') + '">';

    [0, 25, 50, 75, 100].forEach(function (v) {
      var y = m.t + plotH * (1 - v / 100);
      svg += '<line class="chart-grid" x1="' + m.l + '" y1="' + y.toFixed(1) + '" x2="' + (width - m.r) + '" y2="' + y.toFixed(1) + '"></line>';
      svg += '<text class="chart-axis-text" x="' + (m.l - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + v + '%</text>';
    });

    if (n > 1) {
      var pts = xs.map(function (x, i) { return x.toFixed(1) + ',' + ys[i].toFixed(1); }).join(' ');
      var area = pts + ' ' + xs[n - 1].toFixed(1) + ',' + (m.t + plotH).toFixed(1) + ' ' + xs[0].toFixed(1) + ',' + (m.t + plotH).toFixed(1);
      svg += '<polygon class="chart-area" points="' + area + '"></polygon>';
      svg += '<polyline class="chart-line" points="' + pts + '"></polyline>';
    }

    var tickSet = {};
    if (n === 1) {
      tickSet[0] = true;
    } else {
      tickSet[0] = true; tickSet[n - 1] = true;
      var maxTicks = width < 420 ? 4 : 6;
      var inner = Math.max(0, Math.min(maxTicks - 2, n - 2));
      for (var k = 1; k <= inner; k++) {
        tickSet[Math.round(k * (n - 1) / (inner + 1))] = true;
      }
    }
    Object.keys(tickSet).map(Number).sort(function (a, b) { return a - b; }).forEach(function (i) {
      var x = Math.min(width - m.r - 16, Math.max(m.l + 16, xs[i]));
      svg += '<text class="chart-axis-text" x="' + x.toFixed(1) + '" y="' + (height - 7) + '" text-anchor="middle">' + esc(formatShortDate(list[i].ts)) + '</text>';
    });

    list.forEach(function (a, i) {
      var color = opts.colorByTest ? seriesColor(a.testId) : 'var(--accent)';
      var tip = formatDateTime(a.ts) + ' · ' + (a.testShort || testShort(a.testId)) + ' · ' + a.percent + '% (' + a.correct + '/' + a.total + ')';
      svg += '<circle class="chart-point" cx="' + xs[i].toFixed(1) + '" cy="' + ys[i].toFixed(1) + '" r="' + (n > 1 ? 4.5 : 6) + '" style="fill:' + color + '"><title>' + esc(tip) + '</title></circle>';
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  /* ---------- events ---------- */
  el.themeToggle.addEventListener('click', toggleTheme);

  el.testGroups.addEventListener('click', function (e) {
    var target = e.target;
    while (target && target !== el.testGroups && !(target.classList && target.classList.contains('test-card'))) {
      target = target.parentNode;
    }
    if (target && target !== el.testGroups && target.dataset && target.dataset.testId) {
      openSetup(target.dataset.testId);
    }
  });

  el.chartFilter.addEventListener('change', function () {
    state.chartFilter = el.chartFilter.value;
    renderProgress();
  });

  el.clearHistoryBtn.addEventListener('click', function () {
    if (window.confirm('Удалить всю историю результатов и график прогресса?')) {
      state.history = [];
      saveHistory();
      renderProgress();
    }
  });

  el.setupBack.addEventListener('click', function () {
    state.setupTestId = null;
    showScreen('home');
    renderHome();
  });

  el.setupStart.addEventListener('click', function () {
    var id = state.setupTestId;
    if (!id) return;
    var checked = document.querySelector('input[name="setupOrder"]:checked');
    var order = checked ? checked.value : 'random';
    var count = Number(el.setupCount.value) || 0;
    var shuffleOptions = !!el.setupShuffle.checked;
    saveSettings(id, { order: order, count: count, shuffleOptions: shuffleOptions });
    startRun(id, 'normal');
  });

  el.nextBtn.addEventListener('click', nextQuestion);

  el.quitBtn.addEventListener('click', function () {
    if (window.confirm('Прервать тест? Текущий результат не сохранится.')) {
      state.run = null;
      showScreen('home');
      renderHome();
    }
  });

  el.againBtn.addEventListener('click', function () {
    if (state.run && state.run.testId) startRun(state.run.testId, 'normal');
  });

  el.retryMistakesBtn.addEventListener('click', function () {
    var run = state.run;
    if (!run) return;
    var wrongUids = {};
    run.answers.forEach(function (a) { if (!a.isCorrect) wrongUids[a.uid] = true; });
    var pool = run.questions.filter(function (q) { return wrongUids[q.uid]; }).map(function (q) { return q.source; });
    if (!pool.length) return;
    startRun(run.testId, 'mistakes', pool);
  });

  el.homeBtn.addEventListener('click', function () {
    state.run = null;
    showScreen('home');
    renderHome();
  });

  document.addEventListener('keydown', function (e) {
    if (state.screen !== 'quiz') return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var run = state.run;
    if (!run) return;
    if (!run.answered) {
      var key = String(e.key || '').toLowerCase();
      var idx = -1;
      if (key === '1' || key === '2' || key === '3' || key === '4') idx = Number(key) - 1;
      else if (['а', 'б', 'в', 'г'].indexOf(key) !== -1) idx = ['а', 'б', 'в', 'г'].indexOf(key);
      else if (['a', 'b', 'v', 'g'].indexOf(key) !== -1) idx = ['a', 'b', 'v', 'g'].indexOf(key);
      if (idx >= 0 && idx < run.questions[run.idx].options.length) {
        e.preventDefault();
        selectAnswer(idx);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement === el.nextBtn) return;
      e.preventDefault();
      nextQuestion();
    }
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (state.screen === 'home' && !el.progressContent.classList.contains('hidden')) {
        renderProgress();
      } else if (state.screen === 'result' && state.run && !el.resultProgressBlock.classList.contains('hidden')) {
        var attempts = state.history.filter(function (a) { return a.testId === state.run.testId; }).slice(-12);
        renderChartInto(el.resultChart, attempts, {
          height: window.innerWidth < 600 ? 175 : 200,
          maxPoints: 12,
          colorByTest: false,
          ariaLabel: 'График результатов по этому тесту'
        });
      }
    }, 160);
  });

  /* ---------- init ---------- */
  initTheme();
  renderHome();
  showScreen('home');
})();

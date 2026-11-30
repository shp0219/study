/* 유니의 곱하기·나누기 놀이터 — 화면과 상호작용 (v3)
   · 원리 체험 11종 + 단계별 퀴즈 + 힌트 그림(SVG) + 미니게임 2종 + 원리 영상 코너
   · 별/이어하기/게임 기록 저장(localStorage: uni_math_state_v1, v1·v2 상태와 호환)
   · ../gate.js(기기 승인) · ../pwa-install.js(설치 배너)가 없어도 그대로 동작합니다. */
(function () {
  'use strict';

  var D = window.MATH_DATA;
  if (!D || !D.steps || !D.steps.length) return;

  var KEY = 'uni_math_state_v1';

  /* ───────────── 작은 도우미 ───────────── */
  function $(id) { return document.getElementById(id); }
  function h(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = String(txt);
    return e;
  }
  function mkBtn(label, cls, onClick) {
    var b = h('button', cls || 'mini', label);
    b.type = 'button';
    b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      onClick(ev);
    });
    return b;
  }
  function numline(label, value, onSet, min, max, redraw) {
    var w = h('div', 'numline');
    w.appendChild(h('span', 'lab', label));
    w.appendChild(mkBtn('−', 'mini ghost', function () {
      var v = Math.max(min, value - 1);
      if (v !== value) { onSet(v); redraw(); }
    }));
    w.appendChild(h('span', 'val', value));
    w.appendChild(mkBtn('+', 'mini', function () {
      var v = Math.min(max, value + 1);
      if (v !== value) { onSet(v); redraw(); }
    }));
    return w;
  }
  function chip(label, on, onClick) {
    return mkBtn(label, 'chip' + (on ? ' on' : ''), onClick);
  }
  function dotBundle(n, cls) {
    var b = h('div', 'bundle' + (cls ? ' ' + cls : ''));
    for (var i = 0; i < n; i++) b.appendChild(h('i'));
    return b;
  }
  function appleBundle(n) {
    var b = h('div', 'bundle');
    for (var i = 0; i < n; i++) b.appendChild(h('span', 'apple'));
    return b;
  }
  function candyDots(n) {
    var c = h('span', 'pc');
    for (var i = 0; i < n; i++) c.appendChild(h('i'));
    return c;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ───────────── 저장(localStorage) ───────────── */
  function blankGames() {
    return {
      balloon: { best: { mul: 0, div: 0, mix: 0 }, plays: 0, lastScore: 0, lastStars: 0 },
      match: { bestMoves: 0, bestTime: 0, plays: 0 }
    };
  }
  function blankState() {
    return { v: 1, stars: 0, done: {}, starsByStep: {}, resume: null, updatedAt: 0, games: blankGames() };
  }
  function loadState() {
    var s = blankState();
    var raw = null;
    try { raw = window.localStorage ? window.localStorage.getItem(KEY) : null; } catch (e) { raw = null; }
    if (!raw) return s;
    var p = null;
    try { p = JSON.parse(raw); } catch (e) { return s; }
    if (!p || typeof p !== 'object') return s;

    if (p.done && typeof p.done === 'object') {
      for (var id in p.done) {
        if (D.stepsById[id] && p.done[id]) { s.done[id] = true; s.starsByStep[id] = 1; }
      }
    }
    if (p.starsByStep && typeof p.starsByStep === 'object') {
      for (var id2 in p.starsByStep) {
        if (D.stepsById[id2] && Number(p.starsByStep[id2]) > 0) s.starsByStep[id2] = 1;
      }
    }
    s.stars = 0;
    for (var id3 in s.starsByStep) { if (s.starsByStep[id3]) s.stars++; }
    if (typeof p.stars === 'number' && p.stars > s.stars) s.stars = Math.min(p.stars, D.steps.length);

    var r = p.resume;
    if (r && typeof r === 'object' && r.stepId && D.stepsById[r.stepId]) {
      var len = D.stepsById[r.stepId].questions.length;
      var qi = Number(r.qi);
      if (!isFinite(qi) || qi < 0) qi = 0;
      if (qi > len - 1) qi = len - 1;
      s.resume = {
        mode: D.stepsById[r.stepId].mode,
        stepId: r.stepId,
        tab: r.tab === 'quiz' ? 'quiz' : 'principle',
        qi: Math.floor(qi),
        score: Math.max(0, Math.floor(Number(r.score) || 0)),
        updatedAt: Number(r.updatedAt) || 0
      };
      if (s.done[s.resume.stepId]) s.resume = null;
    }
    if (typeof p.updatedAt === 'number') s.updatedAt = p.updatedAt;

    /* 게임 기록 — 예전 저장값(v1)에 없어도 안전하게 기본값으로 채운다. */
    if (p.games && typeof p.games === 'object') {
      var g = p.games;
      if (g.balloon && typeof g.balloon === 'object') {
        var b = g.balloon;
        if (b.best && typeof b.best === 'object') {
          ['mul', 'div', 'mix'].forEach(function (k) {
            var v = Math.floor(Number(b.best[k]) || 0);
            if (v > 0) s.games.balloon.best[k] = Math.min(v, 9999);
          });
        }
        s.games.balloon.plays = Math.max(0, Math.floor(Number(b.plays) || 0));
        s.games.balloon.lastScore = Math.max(0, Math.floor(Number(b.lastScore) || 0));
        s.games.balloon.lastStars = Math.max(0, Math.min(3, Math.floor(Number(b.lastStars) || 0)));
      }
      if (g.match && typeof g.match === 'object') {
        var m = g.match;
        s.games.match.plays = Math.max(0, Math.floor(Number(m.plays) || 0));
        s.games.match.bestMoves = Math.max(0, Math.floor(Number(m.bestMoves) || 0));
        s.games.match.bestTime = Math.max(0, Math.floor(Number(m.bestTime) || 0));
      }
    }
    return s;
  }
  function saveState() {
    state.updatedAt = Date.now();
    try {
      if (window.localStorage) window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* 저장 공간이 막혀 있어도 앱은 계속 동작 */ }
  }

  var state = loadState();

  /* ───────────── 화면 상태 ───────────── */
  var view = { screen: 'home', stepId: null, tab: 'principle' };
  var quiz = null;                 /* { qi, score, tries, records, locked } */
  var principleState = {};         /* 단계별 체험기 조절값 기억 */
  var GAME = null;
  var SCREENS = ['home', 'stage', 'game', 'video'];

  function setScreen(name) {
    view.screen = name;
    document.body.classList.toggle('in-stage', name === 'stage' || name === 'game' || name === 'video');
    for (var i = 0; i < SCREENS.length; i++) {
      var key = SCREENS[i];
      var el = $('screen' + key.charAt(0).toUpperCase() + key.slice(1));
      if (el) el.classList.toggle('hidden', key !== name);
    }
    if (name === 'home') renderHome();
    if (name === 'game') renderGameList();
    if (name === 'video') renderVideoList();
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  function stepStar(id) { return state.starsByStep[id] ? 1 : 0; }

  /* ───────────── 첫 화면 ───────────── */
  function renderHome() {
    $('starCount').textContent = String(state.stars);

    var r = state.resume;
    var rc = $('resumeCard');
    if (r && D.stepsById[r.stepId] && !state.done[r.stepId]) {
      var st = D.stepsById[r.stepId];
      var len = st.questions.length;
      $('resumeIcon').textContent = r.tab === 'quiz' ? '✏️' : '🧩';
      $('resumeTitle').textContent = '이어서 하기 · ' + st.title;
      $('resumeSub').textContent = r.tab === 'quiz'
        ? '문제 ' + Math.min(r.qi + 1, len) + '/' + len + ' · 지금 ' + r.score + '문제 맞혔어요'
        : '원리 체험부터 다시 볼 수 있어요';
      $('resumeGo').textContent = '이어하기';
      rc.classList.remove('hidden');
    } else {
      rc.classList.add('hidden');
    }

    var gs = $('funGameSub');
    if (gs) {
      var bb = state.games.balloon.best;
      var bestAll = Math.max(bb.mul || 0, bb.div || 0, bb.mix || 0);
      gs.textContent = bestAll > 0 ? '최고 ' + bestAll + '점 · 짝꿍 카드' : '풍선 팡팡 · 짝꿍 카드';
    }

    buildStepList($('mulSteps'), 'mul');
    buildStepList($('divSteps'), 'div');
  }

  function buildStepList(box, mode) {
    box.innerHTML = '';
    for (var i = 0; i < D.steps.length; i++) {
      var st = D.steps[i];
      if (st.mode !== mode) continue;
      var cls = 'step' + (mode === 'div' ? ' div' : '') + (st.badge && st.badge.indexOf('심화') === 0 ? ' deep' : '') + (state.done[st.id] ? ' is-done' : '');
      var b = h('button', cls);
      b.type = 'button';
      b.setAttribute('data-step', st.id);
      b.setAttribute('aria-label', st.no + '단계 ' + st.title + (state.done[st.id] ? ' 완료' : ''));

      b.appendChild(h('span', 'snum', state.done[st.id] ? '★' : String(st.no)));

      var info = h('span', 'sinfo');
      var t = h('span', 'st', st.title);
      if (st.badge) t.appendChild(h('span', 'sbadge', st.badge));
      info.appendChild(t);
      info.appendChild(h('span', 'ss', st.sub));
      b.appendChild(info);

      b.appendChild(h('span', 'sstar' + (state.done[st.id] ? ' on' : ''), state.done[st.id] ? '★' : '☆'));

      b.addEventListener('click', function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        openStep(this.getAttribute('data-step'));
      });
      box.appendChild(b);
    }
  }

  /* ───────────── 단계 화면 ───────────── */
  function openStep(id, tab, resumeData) {
    var st = D.stepsById[id];
    if (!st) return;
    if (!resumeData && state.resume && state.resume.stepId === id && !state.done[id]) {
      resumeData = { qi: state.resume.qi, score: state.resume.score };
      if (!tab) tab = state.resume.tab;
    }
    view.stepId = id;
    view.tab = tab || 'principle';
    quiz = {
      qi: resumeData ? Math.min(resumeData.qi, st.questions.length - 1) : 0,
      score: resumeData ? resumeData.score : 0,
      tries: {},
      records: {},
      locked: false
    };
    renderStage();
    setScreen('stage');
  }

  function renderStage() {
    var st = D.stepsById[view.stepId];
    $('stageTitle').textContent = st.emoji + ' ' + st.no + '. ' + st.title;
    $('stageSub').textContent = st.sub;
    $('stageStar').textContent = String(stepStar(st.id));
    $('tabQuiz').textContent = '✏️ 퀴즈 ' + st.questions.length;
    switchTab(view.tab);
  }

  function switchTab(tab) {
    var st = D.stepsById[view.stepId];
    if (!st) return;
    view.tab = tab;
    $('tabPrinciple').classList.toggle('on', tab === 'principle');
    $('tabQuiz').classList.toggle('on', tab === 'quiz');
    $('panelPrinciple').classList.toggle('hidden', tab !== 'principle');
    $('panelQuiz').classList.toggle('hidden', tab !== 'quiz');
    $('panelDone').classList.add('hidden');

    if (tab === 'principle') {
      renderPrinciple(st, $('panelPrinciple'));
    } else {
      renderQuiz(st);
    }
    rememberProgress();
  }

  function rememberProgress() {
    var st = D.stepsById[view.stepId];
    if (!st) return;
    if (state.done[st.id] && quiz && quiz.qi === 0 && quiz.score === 0) {
      state.resume = null;
      saveState();
      return;
    }
    state.resume = {
      mode: st.mode,
      stepId: st.id,
      tab: view.tab,
      qi: quiz ? quiz.qi : 0,
      score: quiz ? quiz.score : 0,
      updatedAt: Date.now()
    };
    saveState();
  }

  /* ───────────── 원리 체험기 공통 틀 ───────────── */
  function widget(step, box, defaults, build) {
    var s = principleState[step.id];
    if (!s) {
      s = {};
      for (var k in defaults) s[k] = defaults[k];
      principleState[step.id] = s;
    }
    function draw() {
      box.innerHTML = '';
      var card = h('div', 'pcard');
      card.appendChild(h('p', 'pintro', step.intro));
      if (step.howto && step.howto.length) {
        var how = h('div', 'howto');
        how.appendChild(h('b', '', '이렇게 해요'));
        var ol = h('ol');
        for (var i = 0; i < step.howto.length; i++) ol.appendChild(h('li', '', step.howto[i]));
        how.appendChild(ol);
        card.appendChild(how);
      }
      build(card, s, draw);
      box.appendChild(card);
    }
    draw();
  }

  /* ───────────── 1. 묶음 원리 ───────────── */
  function renderBundles(step, box) {
    widget(step, box, { per: 5, groups: 3 }, function (card, s, draw) {
      var vis = h('div', 'pvisual');
      var row = h('div', 'brow');
      for (var g = 0; g < s.groups; g++) row.appendChild(appleBundle(s.per));
      vis.appendChild(row);
      vis.appendChild(h('div', 'totalbox', '모두 ' + (s.per * s.groups) + '개'));

      var eq = h('div', 'eq' + (s.groups > 5 ? ' small' : ''));
      if (s.groups === 1) {
        eq.appendChild(h('span', '', s.per));
      } else {
        for (var i = 0; i < s.groups; i++) {
          if (i) eq.appendChild(h('span', 'op', '+'));
          eq.appendChild(h('span', '', s.per));
        }
      }
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', s.per + ' × ' + s.groups));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', s.per * s.groups));
      vis.appendChild(eq);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(numline('한 묶음', s.per, function (v) { s.per = v; }, 2, 9, draw));
      ctrl.appendChild(numline('묶음 수', s.groups, function (v) { s.groups = v; }, 1, 9, draw));
      card.appendChild(ctrl);
    });
  }

  /* ───────────── 2. 5단 마스터 ───────────── */
  function renderFive(step, box) {
    widget(step, box, { n: 3 }, function (card, s, draw) {
      var vis = h('div', 'pvisual');

      var clock = h('div', 'clock');
      for (var i = 0; i < 12; i++) {
        var t = h('span', 'tick' + (i < s.n ? ' on' : ''));
        t.style.transform = 'translate(-50%,-50%) rotate(' + (i * 30) + 'deg) translateY(-72px)';
        clock.appendChild(t);
      }
      var face = h('div', 'face');
      face.appendChild(h('b', '', '5 × ' + s.n));
      face.appendChild(h('em', '', (5 * s.n) + '분'));
      clock.appendChild(face);
      vis.appendChild(clock);

      var hands = h('div', 'handrow');
      for (var j = 0; j < s.n; j++) {
        var hc = h('div', 'handcard');
        hc.appendChild(h('span', 'hi', '🖐️'));
        hc.appendChild(h('span', '', '5'));
        hands.appendChild(hc);
      }
      vis.appendChild(hands);

      var skip = h('div', 'skip');
      for (var k = 1; k <= 9; k++) skip.appendChild(h('b', (k <= s.n ? 'on' : ''), String(5 * k)));
      vis.appendChild(skip);

      var eq = h('div', 'eq' + (s.n > 5 ? ' small' : ''));
      eq.appendChild(h('span', '', '5'));
      for (var m = 1; m < s.n; m++) { eq.appendChild(h('span', 'op', '+')); eq.appendChild(h('span', '', '5')); }
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', '5 × ' + s.n));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', 5 * s.n));
      vis.appendChild(eq);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(numline('몇 번', s.n, function (v) { s.n = v; }, 1, 10, draw));
      card.appendChild(ctrl);

      var quick = h('div', 'pctrl');
      for (var q = 1; q <= 10; q++) {
        (function (v) {
          quick.appendChild(chip(String(v), s.n === v, function () { s.n = v; draw(); }));
        })(q);
      }
      card.appendChild(quick);
    });
  }

  /* ───────────── 3. 2단·10단 → 3·4단 ───────────── */
  function renderBeyond(step, box) {
    widget(step, box, { mode: 'double', n: 7, table: 3 }, function (card, s, draw) {
      var vis = h('div', 'pvisual');

      if (s.mode === 'double') {
        var row = h('div', 'brow');
        row.appendChild(dotBundle(s.n));
        row.appendChild(dotBundle(s.n));
        vis.appendChild(row);
        var eq1 = h('div', 'eq');
        eq1.appendChild(h('span', '', s.n));
        eq1.appendChild(h('span', 'op', '+'));
        eq1.appendChild(h('span', '', s.n));
        eq1.appendChild(h('span', 'op', '='));
        eq1.appendChild(h('span', 'blue', '2 × ' + s.n));
        eq1.appendChild(h('span', 'op', '='));
        eq1.appendChild(h('span', 'res', 2 * s.n));
        vis.appendChild(eq1);
        vis.appendChild(h('div', 'msg', '2배는 ' + s.n + '을 한 번 더 더하는 거예요'));
      } else if (s.mode === 'ten') {
        var big = h('div', 'bignum');
        big.appendChild(h('div', 'numcard', String(s.n)));
        big.appendChild(h('span', 'arrow', '×10 →'));
        var nn = h('div', 'numcard');
        nn.appendChild(document.createTextNode(String(s.n)));
        nn.appendChild(h('span', 'zero', '0'));
        big.appendChild(nn);
        vis.appendChild(big);
        var eq2 = h('div', 'eq');
        eq2.appendChild(h('span', '', '10 × ' + s.n));
        eq2.appendChild(h('span', 'op', '='));
        eq2.appendChild(h('span', 'res', 10 * s.n));
        vis.appendChild(eq2);
        vis.appendChild(h('div', 'msg', s.n + ' 뒤에 0을 하나 붙이면 ' + (10 * s.n)));
      } else {
        var skip = h('div', 'skip');
        for (var k = 1; k <= 9; k++) skip.appendChild(h('b', (k <= s.n ? 'on' : ''), String(s.table * k)));
        vis.appendChild(skip);
        var eq3 = h('div', 'eq' + (s.n > 6 ? ' small' : ''));
        eq3.appendChild(h('span', '', String(s.table)));
        for (var m = 1; m < s.n; m++) { eq3.appendChild(h('span', 'op', '+')); eq3.appendChild(h('span', '', String(s.table))); }
        eq3.appendChild(h('span', 'op', '='));
        eq3.appendChild(h('span', 'blue', s.table + ' × ' + s.n));
        eq3.appendChild(h('span', 'op', '='));
        eq3.appendChild(h('span', 'res', s.table * s.n));
        vis.appendChild(eq3);
      }
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      var modes = [['double', '2배(짝꿍)'], ['ten', '10배(0 붙이기)'], ['skip', '3·4단 뛰어세기']];
      for (var i = 0; i < modes.length; i++) {
        (function (key, label) {
          ctrl.appendChild(chip(label, s.mode === key, function () { s.mode = key; draw(); }));
        })(modes[i][0], modes[i][1]);
      }
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('몇 번', s.n, function (v) { s.n = v; }, 1, 9, draw));
      if (s.mode === 'skip') {
        ctrl2.appendChild(chip('3단', s.table === 3, function () { s.table = 3; draw(); }));
        ctrl2.appendChild(chip('4단', s.table === 4, function () { s.table = 4; draw(); }));
      }
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 4. 6·7·8·9단 거꾸로 짝꿍 ───────────── */
  function renderFlip(step, box) {
    widget(step, box, { a: 7, b: 5, flip: false }, function (card, s, draw) {
      var rows = s.flip ? s.b : s.a;
      var cols = s.flip ? s.a : s.b;

      var vis = h('div', 'pvisual');
      var grid = h('div', 'dotgrid big' + (s.flip ? ' pink' : ''));
      grid.className = 'dotgrid big' + (s.flip ? ' pink' : '');
      grid.style.gridTemplateColumns = 'repeat(' + cols + ', 18px)';
      for (var i = 0; i < rows * cols; i++) grid.appendChild(h('i'));
      vis.appendChild(grid);
      vis.appendChild(h('div', 'totalbox', rows + '줄 × ' + cols + '칸 = ' + (s.a * s.b) + '개'));
      vis.appendChild(h('div', 'msg', s.flip ? '옆으로 돌려도 개수는 그대로예요!' : '🔄를 누르면 블록이 돌아가요'));

      var facts = h('div', 'factrow');
      var f1 = h('div', 'fact' + (s.flip ? '' : ' mul'));
      f1.appendChild(h('span', '', s.a + ' × ' + s.b + ' = ' + (s.a * s.b)));
      var f2 = h('div', 'fact' + (s.flip ? ' mul' : ''));
      f2.appendChild(h('span', '', s.b + ' × ' + s.a + ' = ' + (s.a * s.b)));
      facts.appendChild(f1); facts.appendChild(f2);
      vis.appendChild(facts);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn('🔄 뒤집기', 'mini primary', function () { s.flip = !s.flip; draw(); }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      var presets = [[7, 5], [8, 7], [9, 6], [6, 8]];
      for (var j = 0; j < presets.length; j++) {
        (function (pair) {
          ctrl2.appendChild(chip(pair[0] + ' × ' + pair[1], s.a === pair[0] && s.b === pair[1], function () {
            s.a = pair[0]; s.b = pair[1]; s.flip = false; draw();
          }));
        })(presets[j]);
      }
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 5. 한 자리 × 두 자리 쪼개기 ───────────── */
  function renderSplit(step, box) {
    widget(step, box, { two: 14, one: 3 }, function (card, s, draw) {
      var tens = Math.floor(s.two / 10) * 10;
      var ones = s.two % 10;

      var vis = h('div', 'pvisual');
      var box2 = h('div', 'splitbox');
      for (var g = 0; g < s.one; g++) {
        var grp = h('div', 'sgroup');
        grp.appendChild(h('div', 'rod', '10'));
        var og = h('div', 'ones');
        for (var i = 0; i < ones; i++) og.appendChild(h('i'));
        grp.appendChild(og);
        box2.appendChild(grp);
      }
      vis.appendChild(box2);
      vis.appendChild(h('div', 'totalbox', '모두 ' + (s.two * s.one) + '개'));

      var eq = h('div', 'eq small');
      eq.appendChild(h('span', '', s.two + ' × ' + s.one));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', '(10 × ' + s.one + ')'));
      eq.appendChild(h('span', 'op', '+'));
      eq.appendChild(h('span', 'orange', '(' + ones + ' × ' + s.one + ')'));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', tens * s.one));
      eq.appendChild(h('span', 'op', '+'));
      eq.appendChild(h('span', 'orange', ones * s.one));
      var tail = h('span', 'tail');
      tail.appendChild(h('span', 'op', '='));
      tail.appendChild(h('span', 'res', s.two * s.one));
      eq.appendChild(tail);
      vis.appendChild(eq);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(numline('두 자리', s.two, function (v) { s.two = v; }, 11, 19, draw));
      ctrl.appendChild(numline('한 자리', s.one, function (v) { s.one = v; }, 2, 9, draw));
      card.appendChild(ctrl);
    });
  }

  /* ───────────── 6. 두 자리 × 두 자리 꿀팁 (+3초 암산법) ───────────── */
  function renderTips(step, box) {
    widget(step, box, { mode: 'grid', a: 12, b: 13, n5: 14, n11: 23, n9: 14, fTens: 2, fUnit: 3 }, function (card, s, draw) {
      var vis = h('div', 'pvisual');

      if (s.mode === 'grid') {
        var tA = Math.floor(s.a / 10) * 10, oA = s.a % 10;
        var tB = Math.floor(s.b / 10) * 10, oB = s.b % 10;
        var cells = [
          [tA + ' × ' + tB, tA * tB, 'c1'], [tA + ' × ' + oB, tA * oB, 'c2'],
          [oA + ' × ' + tB, oA * tB, 'c3'], [oA + ' × ' + oB, oA * oB, 'c4']
        ];
        var cg = h('div', 'cellgrid');
        for (var i = 0; i < cells.length; i++) {
          var c = h('div', 'cell ' + cells[i][2]);
          c.appendChild(h('b', '', cells[i][0]));
          c.appendChild(h('span', '', cells[i][1]));
          cg.appendChild(c);
        }
        vis.appendChild(cg);
        var sum = 0;
        var eq = h('div', 'eq');
        for (var j = 0; j < cells.length; j++) {
          sum += cells[j][1];
          if (j) eq.appendChild(h('span', 'op', '+'));
          eq.appendChild(h('span', '', cells[j][1]));
        }
        eq.appendChild(h('span', 'op', '='));
        eq.appendChild(h('span', 'res', sum));
        vis.appendChild(eq);
        vis.appendChild(h('div', 'msg', s.a + ' × ' + s.b + ' 은 네 칸을 모두 더하면 돼요'));
      } else if (s.mode === 'x5') {
        var big = h('div', 'bignum');
        big.appendChild(h('div', 'numcard', String(s.n5 * 10)));
        big.appendChild(h('span', 'arrow', '÷2 →'));
        var r5 = h('div', 'numcard');
        r5.appendChild(document.createTextNode(String(s.n5 * 5)));
        big.appendChild(r5);
        vis.appendChild(big);
        var eq5 = h('div', 'eq');
        eq5.appendChild(h('span', '', s.n5 + ' × 5'));
        eq5.appendChild(h('span', 'op', '='));
        eq5.appendChild(h('span', 'blue', s.n5 * 10 + ' ÷ 2'));
        eq5.appendChild(h('span', 'op', '='));
        eq5.appendChild(h('span', 'res', s.n5 * 5));
        vis.appendChild(eq5);
        vis.appendChild(h('div', 'msg', '×5는 10배를 먼저 하고 반으로 나눠요'));
      } else if (s.mode === 'x11') {
        var n = s.n11, ten = Math.floor(n / 10) - Math.floor(n / 100) * 10, one = n % 10, mid = ten + one;
        var dr = h('div', 'digitrow');
        dr.appendChild(h('div', 'digit', String(ten)));
        var midBox = h('div', 'digit hi', String(mid));
        dr.appendChild(midBox);
        dr.appendChild(h('div', 'digit', String(one)));
        vis.appendChild(dr);
        var eq11 = h('div', 'eq');
        eq11.appendChild(h('span', '', n + ' × 11'));
        eq11.appendChild(h('span', 'op', '='));
        eq11.appendChild(h('span', 'res', n * 11));
        vis.appendChild(eq11);
        vis.appendChild(h('div', 'msg', mid >= 10
          ? '가운데가 10을 넘으면 앞자리에 1을 올려요 → ' + n * 11
          : ten + '과 ' + one + ' 사이에 ' + mid + '를 넣으면 ' + n * 11));
      } else if (s.mode === 'x9') {
        var big9 = h('div', 'bignum');
        big9.appendChild(h('div', 'numcard', String(s.n9 * 10)));
        big9.appendChild(h('span', 'arrow', '−' + s.n9 + ' →'));
        big9.appendChild(h('div', 'numcard', String(s.n9 * 9)));
        vis.appendChild(big9);
        var eq9 = h('div', 'eq');
        eq9.appendChild(h('span', '', s.n9 + ' × 9'));
        eq9.appendChild(h('span', 'op', '='));
        eq9.appendChild(h('span', 'blue', s.n9 * 10 + ' − ' + s.n9));
        eq9.appendChild(h('span', 'op', '='));
        eq9.appendChild(h('span', 'res', s.n9 * 9));
        vis.appendChild(eq9);
        vis.appendChild(h('div', 'msg', '×9는 10배에서 자기 자신을 하나 빼요'));
      } else {
        /* 3초 암산법 : 십의 자리가 같고 일의 자리 합이 10 */
        var t3 = s.fTens, u1 = s.fUnit, u2 = 10 - u1;
        var a3 = t3 * 10 + u1, b3 = t3 * 10 + u2;
        var front = t3 * (t3 + 1), back = u1 * u2;
        var blocks = h('div', 'bignum');
        var fb = h('div', 'numcard');
        fb.style.boxShadow = 'inset 0 0 0 2px #6fa8ff';
        fb.appendChild(h('b', '', '앞부분'));
        fb.appendChild(document.createElement('br'));
        fb.appendChild(document.createTextNode(t3 + ' × ' + (t3 + 1) + ' = ' + front));
        var ob = h('div', 'numcard');
        ob.style.boxShadow = 'inset 0 0 0 2px #ffb04d';
        ob.appendChild(h('b', '', '뒷부분'));
        ob.appendChild(document.createElement('br'));
        ob.appendChild(document.createTextNode(u1 + ' × ' + u2 + ' = ' + back));
        blocks.appendChild(fb);
        blocks.appendChild(h('span', 'arrow', '＋'));
        blocks.appendChild(ob);
        vis.appendChild(blocks);

        var joined = String(front) + (back < 10 ? '0' + back : String(back));
        var eq3 = h('div', 'eq');
        eq3.appendChild(h('span', '', a3 + ' × ' + b3));
        eq3.appendChild(h('span', 'op', '='));
        eq3.appendChild(h('span', 'blue', String(front)));
        eq3.appendChild(h('span', 'orange', back < 10 ? '0' + back : String(back)));
        eq3.appendChild(h('span', 'op', '='));
        eq3.appendChild(h('span', 'res', joined));
        vis.appendChild(eq3);
        vis.appendChild(h('div', 'msg', back < 10
          ? '뒷부분이 한 자리면 0을 붙여 두 자리로 맞춰요 → ' + (back < 10 ? '0' + back : back)
          : '앞부분 숫자와 뒷부분 숫자를 그대로 이어 붙여요'));
      }
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      var modes = [['grid', '네 칸 상자'], ['x5', '×5 꿀팁'], ['x11', '×11 꿀팁'], ['x9', '×9 꿀팁'], ['fast3', '3초 암산법 ⚡']];
      for (var m = 0; m < modes.length; m++) {
        (function (key, label) {
          ctrl.appendChild(chip(label, s.mode === key, function () { s.mode = key; draw(); }));
        })(modes[m][0], modes[m][1]);
      }
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      if (s.mode === 'grid') {
        ctrl2.appendChild(numline('앞 수', s.a, function (v) { s.a = v; }, 11, 29, draw));
        ctrl2.appendChild(numline('뒤 수', s.b, function (v) { s.b = v; }, 11, 29, draw));
      } else if (s.mode === 'x5') {
        ctrl2.appendChild(numline('어떤 수', s.n5, function (v) { s.n5 = v; }, 2, 19, draw));
      } else if (s.mode === 'x11') {
        ctrl2.appendChild(numline('어떤 수', s.n11, function (v) { s.n11 = v; }, 11, 49, draw));
      } else if (s.mode === 'x9') {
        ctrl2.appendChild(numline('어떤 수', s.n9, function (v) { s.n9 = v; }, 2, 19, draw));
      } else {
        ctrl2.appendChild(numline('십의 자리', s.fTens, function (v) { s.fTens = v; }, 1, 5, draw));
        ctrl2.appendChild(numline('앞 수의 일의 자리', s.fUnit, function (v) { s.fUnit = v; }, 1, 9, draw));
      }
      card.appendChild(ctrl2);

      if (s.mode === 'fast3') {
        var ctrl3 = h('div', 'pctrl');
        var pairs = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 9]];
        for (var p = 0; p < pairs.length; p++) {
          (function (pair) {
            var a = pair[0] * 10 + pair[1], b = pair[0] * 10 + (10 - pair[1]);
            ctrl3.appendChild(chip(a + ' × ' + b, s.fTens === pair[0] && s.fUnit === pair[1], function () {
              s.fTens = pair[0]; s.fUnit = pair[1]; draw();
            }));
          })(pairs[p]);
        }
        card.appendChild(ctrl3);
      }
    });
  }

  /* ───────────── 7. 심화 : 10배 블록 + 낱개 블록 ───────────── */
  var SPLIT10_PRESETS = [[24, 11], [24, 12], [31, 12], [32, 12], [15, 14], [115, 12], [120, 12], [213, 11]];
  function renderSplit10(step, box) {
    widget(step, box, { p: 5, b: 12, open: false }, function (card, s, draw) {
      var pairA = SPLIT10_PRESETS[s.p];
      var a = pairA[0];
      var ten = a * 10;
      var rest = a * (s.b - 10);
      var total = ten + rest;

      var vis = h('div', 'pvisual');

      /* 가로로 갈라지는 막대 : 파란 10배 블록 + 주황 낱개 블록 */
      var bar = h('div', 'bignum');
      bar.style.alignItems = 'stretch';
      var blue = h('div', 'numcard');
      blue.style.flex = '1 1 0';
      blue.style.background = '#eaf3ff';
      blue.style.boxShadow = 'inset 0 0 0 2px #6fa8ff';
      blue.appendChild(h('b', '', a + ' × 10'));
      blue.appendChild(document.createElement('br'));
      blue.appendChild(document.createTextNode(String(ten)));
      var orange = h('div', 'numcard');
      orange.style.flex = '1 1 0';
      orange.style.background = '#fff3e2';
      orange.style.boxShadow = 'inset 0 0 0 2px #ffb04d';
      orange.appendChild(h('b', '', a + ' × ' + (s.b - 10)));
      orange.appendChild(document.createElement('br'));
      orange.appendChild(document.createTextNode(String(rest)));
      bar.appendChild(blue);
      bar.appendChild(orange);
      vis.appendChild(bar);

      var eq = h('div', 'eq small');
      eq.appendChild(h('span', '', a + ' × ' + s.b));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', String(ten)));
      eq.appendChild(h('span', 'op', '+'));
      eq.appendChild(h('span', 'orange', String(rest)));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', s.open ? String(total) : '?'));
      vis.appendChild(eq);

      vis.appendChild(h('div', 'msg' + (s.open ? '' : ' wait'),
        s.open ? '두 블록을 더하면 ' + total + '이에요!' : '두 블록을 더하면 얼마일까요? 아래 버튼을 눌러 확인해 보세요'));

      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn(s.open ? '🔄 다시 가리기' : '➕ 두 블록 더해 보기', 'mini primary', function () {
        s.open = !s.open; draw();
      }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('곱하는 수', s.b, function (v) { s.b = v; s.open = false; }, 11, 15, draw));
      card.appendChild(ctrl2);

      var ctrl3 = h('div', 'pctrl');
      for (var i = 0; i < SPLIT10_PRESETS.length; i++) {
        (function (idx, p) {
          ctrl3.appendChild(chip(p[0] + '×' + p[1], s.p === idx, function () { s.p = idx; s.b = p[1]; s.open = false; draw(); }));
        })(i, SPLIT10_PRESETS[i]);
      }
      card.appendChild(ctrl3);
    });
  }

  /* ───────────── 8. 똑같이 나누어 주기 ───────────── */
  var SHARE_PRESETS = [[8, 2], [12, 3], [15, 5], [18, 3], [20, 4], [24, 4]];
  function renderShare(step, box) {
    widget(step, box, { p: 1, round: 0 }, function (card, s, draw) {
      var pair = SHARE_PRESETS[s.p];
      var total = pair[0], friends = pair[1];
      var given = s.round * friends;
      var left = total - given;

      var vis = h('div', 'pvisual');
      var row = h('div', 'platerow');
      for (var i = 0; i < friends; i++) {
        var plate = h('div', 'plate');
        plate.appendChild(h('span', 'pn', '친구 ' + (i + 1)));
        plate.appendChild(candyDots(s.round));
        plate.appendChild(h('span', 'cnt', s.round + '개'));
        row.appendChild(plate);
      }
      vis.appendChild(row);

      var basket = h('div', 'basket');
      basket.appendChild(h('span', 'bl', '남은 사탕'));
      var bc = h('span', 'bc');
      if (left > 0) { for (var k = 0; k < left; k++) bc.appendChild(h('i')); }
      else bc.appendChild(h('em', '', '0개'));
      basket.appendChild(bc);
      vis.appendChild(basket);

      if (left > 0) {
        vis.appendChild(h('div', 'msg wait', '아직 ' + left + '개 남았어요. 하나씩 담아 보세요!'));
      } else if (s.round > 0) {
        vis.appendChild(h('div', 'msg', '똑같이 나눴어요! 한 접시에 ' + s.round + '개'));
      }

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', total + ' ÷ ' + friends));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', s.round > 0 && left === 0 ? s.round : '?'));
      vis.appendChild(eq);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn('🍬 하나씩 담기', 'mini primary', function () {
        if (left >= friends) { s.round++; draw(); }
      }));
      ctrl.appendChild(mkBtn('🔄 처음부터', 'mini ghost', function () { s.round = 0; draw(); }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      for (var j = 0; j < SHARE_PRESETS.length; j++) {
        (function (idx, p) {
          ctrl2.appendChild(chip(p[0] + '÷' + p[1], s.p === idx, function () { s.p = idx; s.round = 0; draw(); }));
        })(j, SHARE_PRESETS[j]);
      }
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 9. 곱하기와 나누기는 짝꿍 ───────────── */
  function renderPair(step, box) {
    widget(step, box, { n: 3 }, function (card, s, draw) {
      var prod = 5 * s.n;
      var vis = h('div', 'pvisual');
      var row = h('div', 'brow');
      for (var g = 0; g < s.n; g++) row.appendChild(dotBundle(5));
      vis.appendChild(row);
      vis.appendChild(h('div', 'totalbox', '모두 ' + prod + '개'));

      var facts = h('div', 'factrow');
      var f1 = h('div', 'fact mul'); f1.appendChild(h('span', '', '5 × ' + s.n + ' = ' + prod));
      var f2 = h('div', 'fact d1'); f2.appendChild(h('span', '', prod + ' ÷ 5 = ' + s.n));
      var f3 = h('div', 'fact d2'); f3.appendChild(h('span', '', prod + ' ÷ ' + s.n + ' = 5'));
      facts.appendChild(f1); facts.appendChild(f2); facts.appendChild(f3);
      vis.appendChild(facts);
      vis.appendChild(h('div', 'msg', '곱하기 식 하나면 나누기 식 두 개를 알 수 있어요'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(numline('5가 몇 묶음', s.n, function (v) { s.n = v; }, 1, 10, draw));
      card.appendChild(ctrl);

      var quick = h('div', 'pctrl');
      for (var q = 1; q <= 10; q++) {
        (function (v) {
          quick.appendChild(chip(String(v), s.n === v, function () { s.n = v; draw(); }));
        })(q);
      }
      card.appendChild(quick);
    });
  }

  /* ───────────── 10. 남는 건 몇 개? ───────────── */
  function renderRemainder(step, box) {
    widget(step, box, { total: 11, friends: 3, round: 0 }, function (card, s, draw) {
      var given = s.round * s.friends;
      var left = s.total - given;

      var vis = h('div', 'pvisual');
      var row = h('div', 'platerow');
      for (var i = 0; i < s.friends; i++) {
        var plate = h('div', 'plate');
        plate.appendChild(h('span', 'pn', '친구 ' + (i + 1)));
        plate.appendChild(candyDots(s.round));
        plate.appendChild(h('span', 'cnt', s.round + '개'));
        row.appendChild(plate);
      }
      vis.appendChild(row);

      var basket = h('div', 'basket');
      basket.appendChild(h('span', 'bl', '못 담은 사탕'));
      var bc = h('span', 'bc');
      if (left > 0) { for (var k = 0; k < left; k++) bc.appendChild(h('i')); }
      else bc.appendChild(h('em', '', '0개'));
      basket.appendChild(bc);
      vis.appendChild(basket);

      if (left >= s.friends) {
        vis.appendChild(h('div', 'msg wait', '아직 똑같이 담을 수 있어요! ' + left + '개 남았어요'));
      } else if (s.round > 0) {
        vis.appendChild(h('div', 'msg', '더 담을 수 없어요. 남은 ' + left + '개가 나머지예요'));
      }

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', s.total + ' ÷ ' + s.friends));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', '', s.round > 0 ? s.round : '?'));
      eq.appendChild(h('span', 'op', '… 나머지'));
      eq.appendChild(h('span', 'res', left >= s.friends ? '?' : left));
      vis.appendChild(eq);

      if (s.round > 0 && left < s.friends) {
        var check = h('div', 'eq');
        check.appendChild(h('span', '', s.friends + ' × ' + s.round));
        check.appendChild(h('span', 'op', '+'));
        check.appendChild(h('span', 'orange', String(left)));
        check.appendChild(h('span', 'op', '='));
        check.appendChild(h('span', 'res', String(s.total)));
        vis.appendChild(check);
      }
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn('🍭 하나씩 담기', 'mini primary', function () {
        if (s.total - s.round * s.friends >= s.friends) { s.round++; draw(); }
      }));
      ctrl.appendChild(mkBtn('🔄 처음부터', 'mini ghost', function () { s.round = 0; draw(); }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('사탕', s.total, function (v) { s.total = v; s.round = 0; }, 5, 24, draw));
      ctrl2.appendChild(numline('친구', s.friends, function (v) { s.friends = v; s.round = 0; }, 2, 6, draw));
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 11. 두 자리 ÷ 한 자리 ───────────── */
  var BIGDIV_PRESETS = [[36, 3], [48, 4], [69, 3], [84, 4], [55, 5]];
  function renderBigDiv(step, box) {
    widget(step, box, { p: 0, stage: 0 }, function (card, s, draw) {
      var pair = BIGDIV_PRESETS[s.p];
      var total = pair[0], div = pair[1];
      var tens = Math.floor(total / 10) * 10, ones = total % 10;
      var tensN = tens / 10;

      var vis = h('div', 'pvisual');
      var row = h('div', 'tenrow');
      for (var i = 0; i < tensN; i++) row.appendChild(h('div', 'tens', '10'));
      vis.appendChild(row);
      var onesRow = h('div', 'ones');
      onesRow.style.maxWidth = '100%';
      for (var j = 0; j < ones; j++) onesRow.appendChild(h('i'));
      vis.appendChild(onesRow);
      vis.appendChild(h('div', 'totalbox', total + ' = ' + tens + ' + ' + ones));

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', total + ' ÷ ' + div));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', s.stage >= 3 ? total / div : '?'));
      vis.appendChild(eq);

      var lines = h('div', 'stepsline');
      var s1 = h('div', 'stepbox' + (s.stage >= 1 ? ' on' : ''));
      s1.appendChild(h('span', 'n', '1'));
      s1.appendChild(h('span', '', '10묶음 먼저: ' + tens + ' ÷ ' + div + ' = ' + (s.stage >= 1 ? tens / div : '?')));
      var s2 = h('div', 'stepbox' + (s.stage >= 2 ? ' on' : ''));
      s2.appendChild(h('span', 'n', '2'));
      s2.appendChild(h('span', '', '낱개: ' + ones + ' ÷ ' + div + ' = ' + (s.stage >= 2 ? ones / div : '?')));
      var s3 = h('div', 'stepbox' + (s.stage >= 3 ? ' on' : ''));
      s3.appendChild(h('span', 'n', '3'));
      s3.appendChild(h('span', '', '둘을 더하면: ' + (s.stage >= 1 ? tens / div : '?') + ' + ' + (s.stage >= 2 ? ones / div : '?') + ' = ' + (s.stage >= 3 ? total / div : '?')));
      lines.appendChild(s1); lines.appendChild(s2); lines.appendChild(s3);
      vis.appendChild(lines);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn(s.stage < 3 ? '다음 단계 →' : '🔄 처음부터', 'mini primary', function () {
        s.stage = s.stage < 3 ? s.stage + 1 : 0;
        draw();
      }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      for (var k = 0; k < BIGDIV_PRESETS.length; k++) {
        (function (idx, p) {
          ctrl2.appendChild(chip(p[0] + '÷' + p[1], s.p === idx, function () { s.p = idx; s.stage = 0; draw(); }));
        })(k, BIGDIV_PRESETS[k]);
      }
      card.appendChild(ctrl2);
    });
  }

  var PRINCIPLE = {
    bundles: renderBundles,
    five: renderFive,
    beyond: renderBeyond,
    flip: renderFlip,
    split: renderSplit,
    tips: renderTips,
    split10: renderSplit10,
    share: renderShare,
    pair: renderPair,
    remainder: renderRemainder,
    bigdiv: renderBigDiv
  };

  function renderPrinciple(step, box) {
    box.innerHTML = '';
    var fn = PRINCIPLE[step.kind];
    if (!fn) return;
    fn(step, box);
  }

  /* ═══════════════════════════════════════════════════════════
     힌트 그림(SVG) — 정답에 해당하는 수는 '?'로 가린다
     ═══════════════════════════════════════════════════════════ */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var COL = {
    blue: '#2f7bdd', blueBg: '#eaf3ff', blueLine: '#9cc4ff',
    orange: '#e07a1f', orangeBg: '#fff3e2', orangeLine: '#ffc98a',
    mint: '#1f9d78', mintBg: '#eafaf3', mintLine: '#a8e0c8',
    purple: '#7a5cd6', purpleBg: '#f1ecff', purpleLine: '#c3b2f0',
    pink: '#c2366a', pinkBg: '#fff0f5', pinkLine: '#ffbdd3',
    ink: '#3b3355', soft: '#8f8aa5', line: '#e0d8f0', white: '#ffffff'
  };

  function sel(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function sTxt(s, x, y, str, size, color, anchor, weight) {
    var t = sel('text', {
      x: x, y: y, 'font-size': size, fill: color || COL.ink,
      'text-anchor': anchor || 'middle', 'font-weight': weight || '700'
    });
    t.textContent = String(str);
    s.appendChild(t);
    return t;
  }
  function sBox(s, x, y, w, hh, r, fill, stroke, sw) {
    var b = sel('rect', {
      x: x, y: y, width: w, height: hh, rx: r === undefined ? 10 : r,
      fill: fill || COL.white, stroke: stroke || COL.line, 'stroke-width': sw === undefined ? 2 : sw
    });
    s.appendChild(b);
    return b;
  }
  function sDot(s, cx, cy, r, fill) {
    var c = sel('circle', { cx: cx, cy: cy, r: r, fill: fill || COL.blue });
    s.appendChild(c);
    return c;
  }
  function makeSvg() {
    var s = sel('svg', { viewBox: '0 0 320 100', class: 'vsvg', role: 'img', 'aria-hidden': 'false' });
    return s;
  }
  function finish(s, H) {
    s.setAttribute('viewBox', '0 0 320 ' + H);
    s.setAttribute('style', 'width:100%;height:auto;display:block');
  }
  function qmark(s, x, y, size) {
    sTxt(s, x, y, '?', size || 22, COL.orange, 'middle', '900');
  }
  function pillRow(s, y, text, color, bg, size) {
    /* 글자 길이에 맞춰 알약 폭을 잡고, 320 폭을 넘으면 글자를 줄인다. */
    var fs = size || 15;
    var need = Math.ceil(String(text).length * fs * 0.96 + 26);
    while (need > 304 && fs > 11) { fs -= 1; need = Math.ceil(String(text).length * fs * 0.96 + 26); }
    var w = Math.min(304, Math.max(150, need));
    sBox(s, (320 - w) / 2, y, w, 30, 15, bg || COL.orangeBg, color || COL.orangeLine, 2);
    sTxt(s, 160, y + 20, text, fs, color || COL.orange, 'middle', '900');
  }

  /* 묶음 그림 (과일/도트) */
  function vhBundles(s, v) {
    var per = v.per || 3, groups = v.groups || 2;
    var cols = Math.min(per, 3);
    var grows = Math.ceil(per / cols);
    var gw = cols * 20 + 14, gh = grows * 20 + 14;
    var perRow = Math.max(1, Math.min(groups, Math.floor(304 / (gw + 8))));
    var rows = Math.ceil(groups / perRow);
    var H = rows * (gh + 10) + 8 + 52;
    var fill = v.emoji === 'apple' ? '#ef5f5f' : COL.blue;
    for (var g = 0; g < groups; g++) {
      var r = Math.floor(g / perRow), c = g % perRow;
      var inRow = Math.min(perRow, groups - r * perRow);
      var rowW = inRow * gw + (inRow - 1) * 8;
      var x0 = (320 - rowW) / 2;
      var bx = x0 + c * (gw + 8), by = 6 + r * (gh + 10);
      sBox(s, bx, by, gw, gh, 10, COL.white, COL.orangeLine, 1.6);
      for (var i = 0; i < per; i++) {
        sDot(s, bx + 10 + (i % cols) * 20, by + 12 + Math.floor(i / cols) * 20, 6, fill);
      }
      sTxt(s, bx + gw / 2, by + gh + 13, String(per), 11, COL.soft, 'middle', '900');
    }
    pillRow(s, H - 36, '모두 몇 개일까요?  (묶음마다 ' + per + '개)');
    return H;
  }

  /* 5개 손 묶음 */
  function vhHands(s, v) {
    var n = Math.max(1, v.n || 1);
    var perRow = Math.min(n, 5);
    var cw = 54, chh = 54, gap = 8;
    var rows = Math.ceil(n / perRow);
    var H = rows * (chh + 12) + 6 + 38;
    var pos = [[13, 15], [33, 15], [23, 28], [13, 41], [33, 41]];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / perRow), c = i % perRow;
      var inRow = Math.min(perRow, n - r * perRow);
      var rowW = inRow * cw + (inRow - 1) * gap;
      var x0 = (320 - rowW) / 2;
      var bx = x0 + c * (cw + gap), by = 6 + r * (chh + 12);
      sBox(s, bx, by, cw, chh, 12, COL.white, COL.orangeLine, 2);
      for (var k = 0; k < 5; k++) sDot(s, bx + pos[k][0] + 2, by + pos[k][1] + 2, 5.4, COL.blue);
      sTxt(s, bx + 46, by + 50, '5', 10, COL.orange, 'middle', '900');
    }
    pillRow(s, H - 34, '5씩 몇 번인지 세어 보세요. 모두 몇 개?');
    return H;
  }

  /* 도트 배열 */
  function vhDots(s, v) {
    var rows = v.rows || 2, cols = v.cols || 3;
    var sp = Math.min(18, 296 / Math.max(cols, 1));
    var r = Math.max(4, Math.min(7, sp * 0.34));
    var H = rows * sp + 12 + 38;
    var gw = cols * sp, x0 = (320 - gw) / 2, y0 = 8;
    for (var i = 0; i < rows; i++) {
      for (var j = 0; j < cols; j++) {
        sDot(s, x0 + j * sp + sp / 2, y0 + i * sp + sp / 2, r, (i + j) % 2 ? '#8cbcff' : COL.blue);
      }
    }
    pillRow(s, H - 34, rows + '줄 × ' + cols + '칸, 모두 몇 개?');
    return H;
  }

  /* 두 자리 × 한 자리 : 면적 쪼개기 */
  function vhArea(s, v) {
    var a = v.a, b = v.b;
    var tens = Math.floor(a / 10) * 10, ones = a % 10;
    var total = 300, w1 = Math.round(total * tens / a), w2 = total - w1;
    var H = 150;
    var y = 8, hh = 76;
    sBox(s, 10, y, w1, hh, 12, COL.blueBg, COL.blueLine, 2);
    sBox(s, 10 + w1, y, w2, hh, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 10 + w1 / 2, y + 30, '10 × ' + b, 13, COL.blue, 'middle', '900');
    sTxt(s, 10 + w1 / 2, y + 56, '= ' + tens * b, 16, COL.blue, 'middle', '900');
    sTxt(s, 10 + w1 + w2 / 2, y + 30, ones + ' × ' + b, 13, COL.orange, 'middle', '900');
    sTxt(s, 10 + w1 + w2 / 2, y + 56, '= ' + ones * b, 16, COL.orange, 'middle', '900');
    sTxt(s, 160, y + hh + 20, '두 부분을 더하면?', 12, COL.soft, 'middle', '900');
    pillRow(s, y + hh + 30, a + ' × ' + b + ' = ?');
    return H;
  }

  /* 두 자리 × 두 자리 : 네 칸 상자 */
  function vhGrid2(s, v) {
    var a = v.a, b = v.b;
    var tA = Math.floor(a / 10) * 10, oA = a % 10;
    var tB = Math.floor(b / 10) * 10, oB = b % 10;
    var cells = [[tA, tB, COL.blue, COL.blueBg, COL.blueLine], [tA, oB, COL.orange, COL.orangeBg, COL.orangeLine],
                 [oA, tB, COL.orange, COL.orangeBg, COL.orangeLine], [oA, oB, COL.mint, COL.mintBg, COL.mintLine]];
    var H = 166, cw = 142, chh = 40;
    for (var i = 0; i < 4; i++) {
      var r = Math.floor(i / 2), c = i % 2;
      var x = 12 + c * (cw + 8), y = 8 + r * (chh + 8);
      sBox(s, x, y, cw, chh, 10, cells[i][3], cells[i][4], 2);
      sTxt(s, x + 10, y + 16, cells[i][0] + ' × ' + cells[i][1], 11, cells[i][2], 'start', '900');
      sTxt(s, x + 10, y + 33, '= ' + cells[i][0] * cells[i][1], 14, cells[i][2], 'start', '900');
    }
    sTxt(s, 160, 8 + 2 * (chh + 8) + 8, '네 칸을 모두 더하면?', 12, COL.soft, 'middle', '900');
    pillRow(s, 8 + 2 * (chh + 8) + 16, '합계는 ?');
    return H;
  }

  /* 3초 암산법 : 앞부분(파랑) + 뒷부분(주황) */
  function vhFast3(s, v) {
    var a = v.a, b = v.b;
    var t = Math.floor(a / 10), u1 = a % 10, u2 = b % 10;
    var front = t * (t + 1), back = u1 * u2;
    var backStr = back < 10 ? '0' + back : String(back);
    var H = 156;
    sBox(s, 12, 8, 142, 58, 12, COL.blueBg, COL.blueLine, 2);
    sTxt(s, 83, 26, '앞부분', 11, COL.blue, 'middle', '900');
    sTxt(s, 83, 42, t + ' × ' + (t + 1) + ' = ' + front, 14, COL.blue, 'middle', '900');
    sTxt(s, 83, 58, '백·천의 자리', 9, COL.soft, 'middle', '900');
    sBox(s, 166, 8, 142, 58, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 237, 26, '뒷부분', 11, COL.orange, 'middle', '900');
    sTxt(s, 237, 42, u1 + ' × ' + u2 + ' = ' + backStr, 14, COL.orange, 'middle', '900');
    sTxt(s, 237, 58, '십·일의 자리', 9, COL.soft, 'middle', '900');
    sTxt(s, 160, 82, '두 조각을 앞뒤로 붙이면?', 11, COL.soft, 'middle', '900');
    sBox(s, 96, 90, 128, 40, 14, COL.white, COL.purpleLine, 2);
    sTxt(s, 160, 117, '?', 24, COL.purple, 'middle', '900');
    sTxt(s, 160, 146, a + ' × ' + b + '  (' + u1 + ' + ' + u2 + ' = 10)', 11, COL.soft, 'middle', '900');
    return H;
  }

  /* 심화 : 10배 블록 + 낱개 블록 */
  function vhSplit10(s, v) {
    var a = v.a, b = v.b, k = b - 10;
    var ten = a * 10, rest = a * k, H = 164;
    var w2 = Math.max(104, Math.round(300 * k / b));   /* 낱개 블록은 글자가 들어갈 만큼은 남긴다 */
    var w1 = 300 - w2;
    sBox(s, 10, 6, w1, 46, 12, COL.blueBg, COL.blueLine, 2);
    sBox(s, 10 + w1, 6, w2, 46, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 10 + w1 / 2, 26, a + ' × 10', 12, COL.blue, 'middle', '900');
    sTxt(s, 10 + w1 / 2, 44, String(ten), 15, COL.blue, 'middle', '900');
    sTxt(s, 10 + w1 + w2 / 2, 26, a + ' × ' + k, 12, COL.orange, 'middle', '900');
    sTxt(s, 10 + w1 + w2 / 2, 44, String(rest), 15, COL.orange, 'middle', '900');
    sTxt(s, 160, 66, '10배 블록 + 낱개 블록', 10, COL.soft, 'middle', '900');
    sTxt(s, 160, 88, a + ' × ' + b + ' = ' + ten + ' + ' + rest, 13, COL.ink, 'middle', '900');
    sBox(s, 96, 98, 128, 44, 14, COL.white, COL.purpleLine, 2);
    sTxt(s, 160, 112, '둘을 더하면', 10, COL.soft, 'middle', '900');
    sTxt(s, 160, 133, '?', 22, COL.purple, 'middle', '900');
    sTxt(s, 160, 158, b + ' = 10 + ' + k + ' 로 갈라요', 10, COL.soft, 'middle', '900');
    return H;
  }

  /* 10배(0 붙이기) */
  function vhTen(s, v) {
    var n = v.n, H = 96;
    sBox(s, 34, 12, 84, 44, 12, COL.white, COL.orangeLine, 2);
    sTxt(s, 76, 41, String(n), 20, COL.orange, 'middle', '900');
    sTxt(s, 160, 41, '× 10 →', 15, COL.soft, 'middle', '900');
    sBox(s, 202, 12, 84, 44, 12, COL.blueBg, COL.blueLine, 2);
    sTxt(s, 230, 41, String(n), 20, COL.blue, 'middle', '900');
    sBox(s, 252, 20, 26, 28, 7, COL.white, COL.purpleLine, 2);
    sTxt(s, 265, 40, '?', 18, COL.purple, 'middle', '900');
    sTxt(s, 160, 74, n + ' 뒤에 0을 붙이면?', 12, COL.soft, 'middle', '900');
    return H;
  }

  /* ×5 : 10배의 반 */
  function vhHalf(s, v) {
    var a = v.a, H = 96;
    sBox(s, 14, 12, 130, 44, 12, COL.white, COL.blueLine, 2);
    sTxt(s, 79, 40, a + ' × 10 = ' + a * 10, 14, COL.blue, 'middle', '900');
    sTxt(s, 160, 40, '÷ 2', 15, COL.orange, 'middle', '900');
    sBox(s, 182, 12, 124, 44, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 244, 40, '?', 22, COL.orange, 'middle', '900');
    sTxt(s, 160, 74, '10배 한 다음 반으로 나눠요', 11, COL.soft, 'middle', '900');
    return H;
  }

  /* ×11 : 사이에 두 수의 합 넣기 */
  function vhEleven(s, v) {
    var n = v.n;
    var ten = Math.floor(n / 10), one = n % 10, mid = ten + one;
    var H = 104;
    sBox(s, 74, 12, 52, 48, 12, COL.white, COL.line, 2);
    sTxt(s, 100, 43, String(ten), 20, COL.ink, 'middle', '900');
    sBox(s, 134, 12, 52, 48, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 160, 43, '?', 20, COL.orange, 'middle', '900');
    sBox(s, 194, 12, 52, 48, 12, COL.white, COL.line, 2);
    sTxt(s, 220, 43, String(one), 20, COL.ink, 'middle', '900');
    sTxt(s, 160, 78, ten + ' + ' + one + ' = ' + mid + ' 를 가운데 넣어요', 12, COL.soft, 'middle', '900');
    return H;
  }

  /* ×9 : 10배에서 자기 자신 빼기 */
  function vhMinus9(s, v) {
    var n = v.n, H = 96;
    sBox(s, 14, 12, 130, 44, 12, COL.white, COL.blueLine, 2);
    sTxt(s, 79, 40, n + ' × 10 = ' + n * 10, 14, COL.blue, 'middle', '900');
    sTxt(s, 160, 40, '− ' + n, 15, COL.orange, 'middle', '900');
    sBox(s, 182, 12, 124, 44, 12, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 244, 40, '?', 22, COL.orange, 'middle', '900');
    sTxt(s, 160, 74, '10배에서 자기 자신을 하나 빼요', 11, COL.soft, 'middle', '900');
    return H;
  }

  /* 접시 나누기 */
  function vhShare(s, v) {
    var total = v.total, plates = v.plates;
    var sp = 15, perRowDots = Math.min(total, Math.floor(300 / sp));
    var dotRows = Math.ceil(total / perRowDots);
    var dotTop = 6, dotH = dotRows * sp;
    var plateY = dotTop + dotH + 22;
    var pw = 60, ph = 56, perRowP = Math.min(plates, 4);
    var plateRows = Math.ceil(plates / perRowP);
    var H = plateY + plateRows * (ph + 10) + 6;
    for (var i = 0; i < total; i++) {
      var r = Math.floor(i / perRowDots), c = i % perRowDots;
      var inRow = Math.min(perRowDots, total - r * perRowDots);
      var rowW = inRow * sp, x0 = (320 - rowW) / 2;
      sDot(s, x0 + c * sp + sp / 2, dotTop + r * sp + sp / 2, 5, COL.pink);
    }
    sTxt(s, 160, dotTop + dotH + 14, '전체 ' + total + '개를 ' + plates + '접시에 똑같이', 11, COL.soft, 'middle', '900');
    for (var p = 0; p < plates; p++) {
      var pr = Math.floor(p / perRowP), pc = p % perRowP;
      var inPRow = Math.min(perRowP, plates - pr * perRowP);
      var prW = inPRow * pw + (inPRow - 1) * 8;
      var px = (320 - prW) / 2 + pc * (pw + 8);
      var py = plateY + pr * (ph + 10);
      sBox(s, px, py, pw, ph, 14, COL.white, COL.orangeLine, 2);
      sTxt(s, px + pw / 2, py + 20, '접시', 10, COL.soft, 'middle', '900');
      sTxt(s, px + pw / 2, py + 45, '?', 20, COL.orange, 'middle', '900');
    }
    return H;
  }

  /* 나머지 : 묶고 남은 조각 */
  function vhRemainder(s, v) {
    var total = v.total, by = v.by;
    var full = Math.floor(total / by), left = total - full * by;
    var pw = 56, ph = 50, perRowP = Math.min(full, 4);
    var plateRows = Math.ceil(full / perRowP);
    var H = plateRows * (ph + 8) + 12 + 54 + 16;
    sTxt(s, 160, 14, '먼저 ' + by + '개씩 접시에 담아요', 11, COL.soft, 'middle', '900');
    for (var p = 0; p < full; p++) {
      var pr = Math.floor(p / perRowP), pc = p % perRowP;
      var inPRow = Math.min(perRowP, full - pr * perRowP);
      var prW = inPRow * pw + (inPRow - 1) * 7;
      var px = (320 - prW) / 2 + pc * (pw + 7);
      var py = 22 + pr * (ph + 8);
      sBox(s, px, py, pw, ph, 12, COL.white, COL.orangeLine, 2);
      sTxt(s, px + pw / 2, py + 20, '접시', 10, COL.soft, 'middle', '900');
      sTxt(s, px + pw / 2, py + 41, '?', 18, COL.orange, 'middle', '900');
    }
    var by2 = 22 + plateRows * (ph + 8) + 6;
    sBox(s, 40, by2, 240, 42, 12, COL.pinkBg, COL.pinkLine, 2);
    sTxt(s, 160, by2 + 16, '더 담을 수 없는 사탕', 10, COL.pink, 'middle', '900');
    for (var i = 0; i < left; i++) {
      sDot(s, 160 - (left - 1) * 9 + i * 18, by2 + 32, 5, COL.pink);
    }
    sTxt(s, 160, by2 + 58, '남은 사탕은 몇 개일까요?', 11, COL.soft, 'middle', '900');
    return H + 14;
  }

  /* 두 자리 ÷ 한 자리 : 10묶음 먼저 */
  function vhBigdiv(s, v) {
    var total = v.total, by = v.by;
    var tens = Math.floor(total / 10), ones = total % 10;
    var rodW = 24, rodGap = 4;
    var perRow = Math.floor(300 / (rodW + rodGap));
    var tRows = Math.ceil(tens / perRow);
    var y0 = 6;
    var H = y0 + tRows * 20 + 26 + 22 + 40;
    sTxt(s, 160, 14, total + ' = ' + (tens * 10) + ' + ' + ones, 12, COL.soft, 'middle', '900');
    for (var i = 0; i < tens; i++) {
      var r = Math.floor(i / perRow), c = i % perRow;
      var inRow = Math.min(perRow, tens - r * perRow);
      var rowW = inRow * (rodW + rodGap) - rodGap;
      var x = (320 - rowW) / 2 + c * (rodW + rodGap);
      var y = 22 + r * 20;
      sBox(s, x, y, rodW, 16, 5, COL.blueBg, COL.blueLine, 1.5);
      sTxt(s, x + rodW / 2, y + 12, '10', 9, COL.blue, 'middle', '900');
    }
    var oy = 22 + tRows * 20 + 4;
    for (var j = 0; j < ones; j++) {
      sDot(s, 160 - (ones - 1) * 7 + j * 14, oy + 8, 5, COL.orange);
    }
    sTxt(s, 160, oy + 26, '10묶음 먼저 → 낱개 나중', 10, COL.soft, 'middle', '900');
    sBox(s, 96, oy + 34, 128, 38, 12, COL.white, COL.purpleLine, 2);
    sTxt(s, 160, oy + 58, '?', 20, COL.purple, 'middle', '900');
    return H + 20;
  }

  /* 개념 카드 */
  function vhConcept(s, v) {
    var H = 116;
    sBox(s, 20, 8, 280, 50, 14, COL.blueBg, COL.blueLine, 2);
    sTxt(s, 160, 40, v.text || '', 20, COL.blue, 'middle', '900');
    sTxt(s, 160, 74, v.ask || '답은 무엇일까요?', 11, COL.soft, 'middle', '900');
    sBox(s, 128, 82, 64, 28, 14, COL.white, COL.orangeLine, 2);
    sTxt(s, 160, 102, '?', 16, COL.orange, 'middle', '900');
    return H;
  }

  function buildHintVisual(v) {
    if (!v || !v.t) return null;
    var s = makeSvg();
    var H = 100;
    switch (v.t) {
      case 'bundles': H = vhBundles(s, v); break;
      case 'hands': H = vhHands(s, v); break;
      case 'dots': H = vhDots(s, v); break;
      case 'area': H = vhArea(s, v); break;
      case 'grid2': H = vhGrid2(s, v); break;
      case 'fast3': H = vhFast3(s, v); break;
      case 'split10': H = vhSplit10(s, v); break;
      case 'ten': H = vhTen(s, v); break;
      case 'half': H = vhHalf(s, v); break;
      case 'eleven': H = vhEleven(s, v); break;
      case 'minus9': H = vhMinus9(s, v); break;
      case 'share': H = vhShare(s, v); break;
      case 'remainder': H = vhRemainder(s, v); break;
      case 'bigdiv': H = vhBigdiv(s, v); break;
      case 'concept': H = vhConcept(s, v); break;
      default: return null;
    }
    finish(s, Math.max(H, 60));
    var wrap = h('div', 'hvis');
    wrap.appendChild(s);
    return wrap;
  }

  /* ───────────── 퀴즈 ───────────── */
  function renderQuiz(step) {
    var panel = $('panelQuiz');
    panel.innerHTML = '';
    if (!quiz) quiz = { qi: 0, score: 0, tries: {}, records: {}, locked: false };
    if (quiz.qi >= step.questions.length) quiz.qi = step.questions.length - 1;

    var q = step.questions[quiz.qi];
    var answered = !!quiz.records[quiz.qi];
    quiz.locked = answered;

    var top = h('div', 'qtop');
    var dots = h('div', 'dots');
    for (var i = 0; i < step.questions.length; i++) {
      var cls = 'dot';
      if (quiz.records[i] === 'ok') cls += ' ok';
      if (i === quiz.qi && quiz.records[i] !== 'ok') cls += ' on';
      dots.appendChild(h('span', cls));
    }
    top.appendChild(dots);
    top.appendChild(h('span', 'qmeta', '문제 ' + (quiz.qi + 1) + ' / ' + step.questions.length));
    panel.appendChild(top);

    var card = h('div', 'card');
    card.appendChild(h('p', 'qtext', q.q));

    /* 힌트 상자 : 글자 설명 + 그림 */
    var hintBox = h('div', 'hintbox hidden');
    hintBox.appendChild(h('span', 'htx', q.hint));
    var vis = buildHintVisual(q.visualHint);
    if (vis) hintBox.appendChild(vis);
    hintBox.appendChild(h('div', 'hlab', '그림을 보며 직접 세어 보세요'));

    var hintBtn = mkBtn('💡 원리 힌트', 'hintbtn', function () {
      hintBox.classList.toggle('hidden');
      hintBtn.textContent = hintBox.classList.contains('hidden') ? '💡 원리 힌트' : '💡 힌트 닫기';
    });
    card.appendChild(hintBtn);
    card.appendChild(hintBox);

    var choices = h('div', 'choices');
    var long = q.choices.some(function (c) { return String(c).length > 8; });
    if (long) choices.className = 'choices one';

    var fb = h('div', 'fb hidden');
    var nextBtn = mkBtn('다음 문제 →', 'nextbtn hidden', function () {
      goNext(step);
    });

    for (var c = 0; c < q.choices.length; c++) {
      (function (value) {
        var b = h('button', 'choice', value);
        b.type = 'button';
        b.setAttribute('data-choice', String(value));
        if (answered) {
          b.disabled = true;
          if (String(value) === String(q.answer)) b.classList.add('right');
        }
        b.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          answer(step, q, value, b, choices, fb, nextBtn, hintBox, hintBtn);
        });
        choices.appendChild(b);
      })(q.choices[c]);
    }
    card.appendChild(choices);
    card.appendChild(fb);
    card.appendChild(nextBtn);
    panel.appendChild(card);

    if (answered) {
      fb.className = 'fb good';
      fb.innerHTML = '<b>🎉 ' + (quiz.records[quiz.qi] === 'ok' ? '정답이에요!' : '다시 찾았네요!') + '</b>' + escapeText(q.explain);
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
    }
  }

  function answer(step, q, value, btn, choices, fb, nextBtn, hintBox, hintBtn) {
    if (quiz.locked) return;
    var correct = String(value) === String(q.answer);

    if (correct) {
      quiz.locked = true;
      btn.classList.add('right');
      var kids = choices.querySelectorAll('.choice');
      for (var i = 0; i < kids.length; i++) kids[i].disabled = true;

      if (!quiz.tries[quiz.qi]) {
        quiz.score++;
        quiz.records[quiz.qi] = 'ok';
        fb.className = 'fb good';
        fb.innerHTML = '<b>🎉 정답이에요! 멋져요!</b>' + escapeText(q.explain);
      } else {
        quiz.records[quiz.qi] = 'retry';
        fb.className = 'fb good';
        fb.innerHTML = '<b>👏 다시 찾았네요! 좋아요!</b>' + escapeText(q.explain);
      }
      fb.classList.remove('hidden');
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      rememberProgress();
    } else {
      quiz.tries[quiz.qi] = (quiz.tries[quiz.qi] || 0) + 1;
      btn.classList.add('wrong');
      btn.disabled = true;
      /* 틀렸을 때는 정답 풀이(explain)를 보여주지 않고 원리 힌트(그림)만 연다.
         풀이는 정답을 맞힌 뒤에만 보여 줘서 스스로 다시 생각해 볼 수 있게 한다. */
      fb.className = 'fb bad';
      fb.innerHTML = '<b>아쉬워요, 괜찮아요! 힌트를 보고 다시 해 봐요 💛</b>';
      fb.classList.remove('hidden');
      hintBox.classList.remove('hidden');
      hintBtn.textContent = '💡 힌트 닫기';
    }
  }

  function escapeText(t) {
    var d = document.createElement('div');
    d.textContent = String(t);
    return d.innerHTML;
  }

  function goNext(step) {
    if (quiz.qi < step.questions.length - 1) {
      quiz.qi++;
      quiz.locked = false;
      renderQuiz(step);
      rememberProgress();
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
    } else {
      completeStage(step);
    }
  }

  function completeStage(step) {
    state.done[step.id] = true;
    state.starsByStep[step.id] = 1;
    var count = 0;
    for (var id in state.starsByStep) { if (state.starsByStep[id] && D.stepsById[id]) count++; }
    state.stars = count;
    state.resume = null;
    saveState();
    $('stageStar').textContent = String(stepStar(step.id));
    renderDone(step);
  }

  function renderDone(step) {
    $('panelPrinciple').classList.add('hidden');
    $('panelQuiz').classList.add('hidden');
    var panel = $('panelDone');
    panel.classList.remove('hidden');
    panel.innerHTML = '';

    var idx = -1;
    for (var i = 0; i < D.steps.length; i++) { if (D.steps[i].id === step.id) idx = i; }
    var next = idx >= 0 && idx + 1 < D.steps.length ? D.steps[idx + 1] : null;
    var len = step.questions.length;

    var card = h('div', 'done');
    card.appendChild(h('div', 'bigstar', '★'));
    card.appendChild(h('h2', '', step.emoji + ' ' + step.no + '. ' + step.title + ' 완성!'));
    card.appendChild(h('p', '', '별을 하나 받았어요. 정말 잘했어요!'));
    card.appendChild(h('p', '', '이제 ' + state.stars + ' / ' + D.steps.length + '개의 별을 모았어요.'));
    card.appendChild(h('div', 'sc', '퀴즈 ' + len + '문제 중 ' + quiz.score + '문제를 한 번에 맞혔어요'));

    if (next) {
      card.appendChild(mkBtn((next.mode === 'div' && step.mode === 'mul' ? '🍪 나누기 놀이터 시작 → ' : '다음 단계 → ') + next.no + '. ' + next.title, 'go', function () {
        openStep(next.id);
      }));
    }
    card.appendChild(mkBtn('🎮 게임으로 놀기', 'again', function () {
      setScreen('game');
    }));
    card.appendChild(mkBtn('🧩 원리 다시 보기', 'again', function () {
      switchTab('principle');
    }));
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () {
      setScreen('home');
    }));
    panel.appendChild(card);
  }

  /* ═══════════════════════════════════════════════════════════
     미니게임
     ═══════════════════════════════════════════════════════════ */
  function stopGameTimers() {
    if (!GAME) return;
    if (GAME.tick) { clearInterval(GAME.tick); GAME.tick = null; }
    if (GAME.hold) { clearTimeout(GAME.hold); GAME.hold = null; }
  }

  function renderGameList() {
    if (GAME) { stopGameTimers(); GAME = null; }
    $('gamePlay').classList.add('hidden');
    $('gamePlay').innerHTML = '';
    $('gameList').classList.remove('hidden');
    $('gameTitle').textContent = '🎮 게임 놀이터';
    $('gameSub').textContent = '곱하기·나누기를 게임으로 익혀요';
    $('gameStar').textContent = String(state.stars);

    var box = $('gameList');
    box.innerHTML = '';

    var bb = state.games.balloon.best;
    var bestAll = Math.max(bb.mul || 0, bb.div || 0, bb.mix || 0);

    var c1 = h('button', 'gcard');
    c1.type = 'button';
    c1.id = 'gameBalloonCard';
    c1.appendChild(h('span', 'gi', '🎈'));
    var t1 = h('span', 'gt');
    t1.appendChild(h('b', '', '풍선 팡팡'));
    t1.appendChild(h('span', '', '10문제 스피드 퀴즈 · 콤보로 점수 올리기'));
    c1.appendChild(t1);
    c1.appendChild(h('span', 'gbest', bestAll > 0 ? '최고 ' + bestAll + '점' : '도전!'));
    c1.addEventListener('click', function () { startBalloon('mix'); });
    box.appendChild(c1);

    /* 모드 선택 */
    var modeRow = h('div', 'pctrl');
    modeRow.style.marginTop = '0';
    modeRow.appendChild(chip('🍎 곱하기', true, function () { startBalloon('mul'); }));
    modeRow.appendChild(chip('🍪 나누기', false, function () { startBalloon('div'); }));
    modeRow.appendChild(chip('🎲 섞어서', false, function () { startBalloon('mix'); }));
    box.appendChild(modeRow);

    var c2 = h('button', 'gcard');
    c2.type = 'button';
    c2.id = 'gameMatchCard';
    c2.appendChild(h('span', 'gi', '🃏'));
    var t2 = h('span', 'gt');
    t2.appendChild(h('b', '', '짝꿍 카드 맞추기'));
    t2.appendChild(h('span', '', '식 카드와 답 카드를 짝지어요 · 6쌍'));
    c2.appendChild(t2);
    c2.appendChild(h('span', 'gbest', state.games.match.bestMoves > 0 ? '최고 ' + state.games.match.bestMoves + '번' : '도전!'));
    c2.addEventListener('click', function () { startMatch(); });
    box.appendChild(c2);

    box.appendChild(h('p', 'gtip', '점수와 최고 기록은 이 기기에 저장돼요.'));
  }

  /* ── 풍선 팡팡 ── */
  function pickWrong(ans, a, b) {
    var cand = [ans + a, ans - a, ans + b, ans - b, ans + 10, ans - 10, ans + 1, ans - 1];
    var out = [];
    for (var i = 0; i < cand.length && out.length < 3; i++) {
      var v = cand[i];
      if (v <= 0 || v === ans || out.indexOf(v) >= 0) continue;
      out.push(v);
    }
    var k = 2;
    while (out.length < 3) { if (k !== ans && out.indexOf(k) < 0) out.push(k); k++; }
    return out;
  }
  function makeBalloonQuestions(mode, n) {
    var qs = [];
    for (var i = 0; i < n; i++) {
      var kind = mode === 'mix' ? (Math.random() < 0.5 ? 'mul' : 'div') : mode;
      var a, b, expr, ans;
      if (kind === 'mul') {
        a = 2 + Math.floor(Math.random() * 8);
        b = 2 + Math.floor(Math.random() * 8);
        expr = a + ' × ' + b + ' = ?';
        ans = a * b;
      } else {
        b = 2 + Math.floor(Math.random() * 8);
        ans = 2 + Math.floor(Math.random() * 8);
        a = b * ans;
        expr = a + ' ÷ ' + b + ' = ?';
      }
      var wrong = pickWrong(ans, a, b);
      qs.push({ expr: expr, answer: ans, choices: shuffle([ans].concat(wrong)), kind: kind });
    }
    return qs;
  }

  function startBalloon(mode) {
    stopGameTimers();
    GAME = {
      kind: 'balloon', mode: mode, qs: makeBalloonQuestions(mode, 10),
      qi: 0, score: 0, combo: 0, bestCombo: 0, correct: 0,
      answered: false, done: false, left: 12, tick: null, hold: null
    };
    $('gameList').classList.add('hidden');
    $('gamePlay').classList.remove('hidden');
    $('gameTitle').textContent = '🎈 풍선 팡팡';
    $('gameSub').textContent = mode === 'mul' ? '곱하기 10문제' : mode === 'div' ? '나누기 10문제' : '곱하기·나누기 섞어서 10문제';
    renderBalloon();
    startBalloonTimer();
  }

  function startBalloonTimer() {
    if (GAME.tick) clearInterval(GAME.tick);
    GAME.left = 12;
    GAME.tick = setInterval(function () {
      if (!GAME || GAME.kind !== 'balloon' || GAME.answered || GAME.done) return;
      GAME.left--;
      var bar = $('gTimer');
      if (bar) {
        var pct = Math.max(0, Math.min(100, (GAME.left / 12) * 100));
        bar.style.width = pct + '%';
        var wrap = $('gTimerWrap');
        if (wrap) wrap.classList.toggle('low', pct <= 33);
      }
      if (GAME.left <= 0) answerBalloon(null);
    }, 1000);
  }

  function renderBalloon() {
    var g = GAME;
    var box = $('gamePlay');
    box.innerHTML = '';
    var q = g.qs[g.qi];

    var top = h('div', 'gtop');
    var stat = h('div', 'gstat');
    var s1 = h('span'); s1.appendChild(document.createTextNode('점수')); s1.appendChild(h('b', '', String(g.score)));
    var s2 = h('span', 'combo'); s2.appendChild(document.createTextNode('콤보')); s2.appendChild(h('b', '', String(g.combo)));
    var s3 = h('span'); s3.appendChild(document.createTextNode('문제')); s3.appendChild(h('b', '', (g.qi + 1) + '/' + g.qs.length));
    stat.appendChild(s1); stat.appendChild(s2); stat.appendChild(s3);
    top.appendChild(stat);
    box.appendChild(top);

    var tw = h('div', 'gtimer');
    tw.id = 'gTimerWrap';
    var ti = h('i');
    ti.id = 'gTimer';
    ti.style.width = Math.max(0, Math.min(100, (g.left / 12) * 100)) + '%';
    tw.appendChild(ti);
    box.appendChild(tw);

    var card = h('div', 'gq');
    card.appendChild(h('div', 'gqq', (q.kind === 'mul' ? '🍎 곱하기' : '🍪 나누기') + ' · 문제 ' + (g.qi + 1)));
    card.appendChild(h('div', 'gqe', q.expr));
    box.appendChild(card);

    var bals = h('div', 'balloons');
    for (var i = 0; i < q.choices.length; i++) {
      (function (value, idx) {
        var b = h('button', 'balloon b' + ((idx % 4) + 1), String(value));
        b.type = 'button';
        b.setAttribute('data-value', String(value));
        b.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          answerBalloon(value);
        });
        bals.appendChild(b);
      })(q.choices[i], i);
    }
    box.appendChild(bals);

    var fb = h('div', 'gfb hidden');
    fb.id = 'gFb';
    box.appendChild(fb);

    var tip = h('p', 'gtip', '12초 안에 풍선을 눌러요. 연속으로 맞히면 콤보 보너스!');
    box.appendChild(tip);
  }

  function answerBalloon(value) {
    var g = GAME;
    if (!g || g.kind !== 'balloon' || g.done || g.answered) return;
    var q = g.qs[g.qi];
    if (!q) return;
    g.answered = true;
    var ok = value !== null && String(value) === String(q.answer);
    var btns = $('gamePlay') ? $('gamePlay').querySelectorAll('.balloon') : [];
    for (var i = 0; i < btns.length; i++) {
      btns[i].disabled = true;
      if (String(btns[i].getAttribute('data-value')) === String(q.answer)) btns[i].classList.add('right');
    }

    var fb = $('gFb');
    if (ok) {
      g.correct++;
      g.combo++;
      if (g.combo > g.bestCombo) g.bestCombo = g.combo;
      g.score += 10 + Math.min(g.combo - 1, 5) * 2;
      if (fb) { fb.className = 'gfb good'; fb.textContent = g.combo >= 3 ? ('🎈 콤보 ' + g.combo + '! +' + (10 + Math.min(g.combo - 1, 5) * 2) + '점') : '🎈 정답! +' + (10 + Math.min(g.combo - 1, 5) * 2) + '점'; }
    } else {
      g.combo = 0;
      if (fb) { fb.className = 'gfb bad'; fb.textContent = '아쉬워요! 정답은 ' + q.answer + '예요'; }
    }
    g.hold = setTimeout(nextBalloon, 900);
  }

  function nextBalloon() {
    var g = GAME;
    if (!g || g.kind !== 'balloon' || g.done) return;
    if (g.hold) { clearTimeout(g.hold); g.hold = null; }
    if (g.qi < g.qs.length - 1) {
      g.qi++;
      g.answered = false;
      g.left = 12;
      renderBalloon();
      startBalloonTimer();
    } else {
      finishBalloon();
    }
  }

  function finishBalloon() {
    var g = GAME;
    if (!g || g.kind !== 'balloon') return;
    stopGameTimers();
    g.done = true;
    var stars = g.correct >= 9 ? 3 : g.correct >= 7 ? 2 : 1;
    var best = state.games.balloon.best[g.mode] || 0;
    var isBest = g.score > best;
    if (isBest) state.games.balloon.best[g.mode] = g.score;
    state.games.balloon.plays++;
    state.games.balloon.lastScore = g.score;
    state.games.balloon.lastStars = stars;
    saveState();

    var box = $('gamePlay');
    box.innerHTML = '';
    var card = h('div', 'done');
    var starLine = '';
    for (var i = 0; i < 3; i++) starLine += '<span class="star' + (i < stars ? ' on' : '') + '">★</span>';
    card.appendChild(h('div', 'bigstar', '🎈'));
    card.appendChild(h('h2', '', '풍선 팡팡 끝!'));
    card.appendChild(h('p', '', starLine + '  ' + g.qs.length + '문제 중 ' + g.correct + '문제를 맞혔어요'));
    card.appendChild(h('div', 'sc', '점수 ' + g.score + '점 · 최고 콤보 ' + g.bestCombo + (isBest ? ' · 🏆 신기록!' : ' · 최고 ' + state.games.balloon.best[g.mode] + '점')));
    card.appendChild(mkBtn('🔁 한 번 더 하기', 'go', function () { startBalloon(g.mode); }));
    card.appendChild(mkBtn('🎮 다른 게임 고르기', 'again', function () { renderGameList(); }));
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () { setScreen('home'); }));
    box.appendChild(card);
  }

  /* ── 짝꿍 카드 맞추기 ── */
  function startMatch() {
    stopGameTimers();
    var used = {};
    var pairs = [];
    while (pairs.length < 6) {
      var a = 2 + Math.floor(Math.random() * 8);
      var b = 2 + Math.floor(Math.random() * 8);
      var p = a * b;
      if (used[p]) continue;
      used[p] = true;
      pairs.push({ key: p, expr: a + ' × ' + b, ans: p });
    }
    var deck = [];
    for (var i = 0; i < pairs.length; i++) {
      deck.push({ key: pairs[i].key, text: pairs[i].expr, kind: 'expr' });
      deck.push({ key: pairs[i].key, text: String(pairs[i].ans), kind: 'ans' });
    }
    shuffle(deck);
    GAME = {
      kind: 'match', deck: deck, up: [], done2: {}, matched: 0,
      moves: 0, secs: 0, answered: false, finished: false, hold: null, tick: null
    };
    $('gameList').classList.add('hidden');
    $('gamePlay').classList.remove('hidden');
    $('gameTitle').textContent = '🃏 짝꿍 카드';
    $('gameSub').textContent = '식과 답을 짝지어요';
    renderMatch();
    GAME.tick = setInterval(function () {
      if (!GAME || GAME.kind !== 'match' || GAME.finished) return;
      GAME.secs++;
      var el = $('gMatchTime');
      if (el) el.textContent = GAME.secs + '초';
    }, 1000);
  }

  function renderMatch() {
    var g = GAME;
    var box = $('gamePlay');
    box.innerHTML = '';

    var top = h('div', 'gtop');
    var stat = h('div', 'gstat');
    var s1 = h('span'); s1.appendChild(document.createTextNode('짝')); s1.appendChild(h('b', '', g.matched + '/6'));
    var s2 = h('span'); s2.appendChild(document.createTextNode('시도')); s2.appendChild(h('b', '', String(g.moves)));
    var s3 = h('span'); s3.appendChild(document.createTextNode('시간')); s3.appendChild(h('b', '', g.secs + '초'));
    if (s3.lastChild) s3.lastChild.id = 'gMatchTime';
    stat.appendChild(s1); stat.appendChild(s2); stat.appendChild(s3);
    top.appendChild(stat);
    box.appendChild(top);

    var grid = h('div', 'cardgrid' + (g.deck.some(function (c) { return c.text.length > 6; }) ? ' exp' : ''));
    for (var i = 0; i < g.deck.length; i++) {
      var c = g.deck[i];
      var b = h('button', 'mcard');
      b.type = 'button';
      b.setAttribute('data-i', String(i));
      if (g.done2[i]) {
        b.className = 'mcard done';
        b.textContent = c.text;
        b.disabled = true;
      } else if (g.up.indexOf(i) >= 0) {
        b.className = 'mcard up';
        b.textContent = c.text;
      } else {
        b.className = 'mcard back';
        b.textContent = '?';
      }
      b.addEventListener('click', function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        flipMatchCard(Number(this.getAttribute('data-i')));
      });
      grid.appendChild(b);
    }
    box.appendChild(grid);
    box.appendChild(h('p', 'gtip', '카드를 눌러 식과 답을 짝지어 보세요.'));
  }

  function flipMatchCard(i) {
    var g = GAME;
    if (!g || g.kind !== 'match' || g.finished) return;
    if (g.done2[i] || g.up.indexOf(i) >= 0 || g.up.length >= 2) return;
    g.up.push(i);
    var card = g.deck[i];
    var el = $('gamePlay') ? $('gamePlay').querySelector('[data-i="' + i + '"]') : null;
    if (el) { el.className = 'mcard up'; el.textContent = card.text; }

    if (g.up.length === 2) {
      g.moves++;
      var a = g.deck[g.up[0]], b = g.deck[g.up[1]];
      if (a.key === b.key && a.kind !== b.kind) {
        g.done2[g.up[0]] = true;
        g.done2[g.up[1]] = true;
        g.matched++;
        g.up = [];
        renderMatch();
        if (g.matched === 6) finishMatch();
      } else {
        g.hold = setTimeout(function () {
          g.up = [];
          if (GAME && GAME.kind === 'match' && !GAME.finished) renderMatch();
        }, 700);
        var statEl = $('gamePlay') ? $('gamePlay').querySelector('.gstat') : null;
        if (statEl) {
          var nums = statEl.querySelectorAll('b');
          if (nums[1]) nums[1].textContent = String(g.moves);
        }
      }
    }
  }

  function finishMatch() {
    var g = GAME;
    if (!g || g.kind !== 'match') return;
    stopGameTimers();
    g.finished = true;
    var stars = g.moves <= 8 ? 3 : g.moves <= 11 ? 2 : 1;
    var m = state.games.match;
    var newBest = m.bestMoves === 0 || g.moves < m.bestMoves;
    if (newBest) m.bestMoves = g.moves;
    if (m.bestTime === 0 || g.secs < m.bestTime) m.bestTime = g.secs;
    m.plays++;
    saveState();

    var box = $('gamePlay');
    box.innerHTML = '';
    var card = h('div', 'done');
    var starLine = '';
    for (var i = 0; i < 3; i++) starLine += '<span class="star' + (i < stars ? ' on' : '') + '">★</span>';
    card.appendChild(h('div', 'bigstar', '🃏'));
    card.appendChild(h('h2', '', '짝꿍 카드 완성!'));
    card.appendChild(h('p', '', starLine + '  ' + g.moves + '번 만에 6쌍을 모두 맞혔어요'));
    card.appendChild(h('div', 'sc', g.moves + '번 · ' + g.secs + '초' + (newBest ? ' · 🏆 최고 기록!' : ' · 최고 ' + m.bestMoves + '번')));
    card.appendChild(mkBtn('🔁 한 번 더 하기', 'go', function () { startMatch(); }));
    card.appendChild(mkBtn('🎮 다른 게임 고르기', 'again', function () { renderGameList(); }));
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () { setScreen('home'); }));
    box.appendChild(card);
  }

  /* ═══════════════════════════════════════════════════════════
     원리 영상
     ═══════════════════════════════════════════════════════════ */
  function renderVideoList() {
    var box = $('videoList');
    if (!box) return;
    box.innerHTML = '';
    var list = D.videos || [];
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var b = h('button', 'vcard');
      b.type = 'button';
      b.setAttribute('data-video', v.id);
      var thumbWrap = h('span', 'vthumbwrap');
      var img = document.createElement('img');
      img.className = 'vthumb';
      img.loading = 'lazy';
      img.alt = '';
      img.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg';
      thumbWrap.appendChild(img);
      thumbWrap.appendChild(h('span', 'play', '▶'));
      b.appendChild(thumbWrap);
      var info = h('span', 'vinfo');
      info.appendChild(h('b', '', v.title));
      info.appendChild(h('span', 'vsub', v.channel));
      var tag = h('span', 'vtag' + (v.level === '심화' ? ' hard' : (v.level === '쉬움' || v.level === '아주 쉬움') ? ' easy' : ''), v.tag + ' · ' + v.level);
      info.appendChild(tag);
      b.appendChild(info);
      b.addEventListener('click', (function (id) {
        return function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          openVideo(id);
        };
      })(v.id));
      box.appendChild(b);
    }
  }

  function openVideo(id) {
    var v = null;
    for (var i = 0; i < (D.videos || []).length; i++) { if (D.videos[i].id === id) v = D.videos[i]; }
    if (!v) return;
    $('videoModalTitle').textContent = v.title;
    var f = $('videoFrame');
    f.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1&autoplay=1';
    var a = $('videoOpen');
    a.href = 'https://www.youtube.com/watch?v=' + v.id;
    $('videoModal').classList.remove('hidden');
  }
  function closeVideo() {
    var f = $('videoFrame');
    if (f) { f.src = 'about:blank'; f.removeAttribute('src'); }
    var m = $('videoModal');
    if (m) m.classList.add('hidden');
  }

  /* ───────────── 이벤트 연결 ───────────── */
  $('btnBack').addEventListener('click', function () {
    var st = D.stepsById[view.stepId];
    if (st && !state.done[st.id]) rememberProgress();
    setScreen('home');
  });

  $('resumeCard').addEventListener('click', function () {
    var r = state.resume;
    if (!r) return;
    openStep(r.stepId, r.tab, { qi: r.qi, score: r.score });
  });

  $('tabPrinciple').addEventListener('click', function () {
    if (!view.stepId) return;
    switchTab('principle');
  });
  $('tabQuiz').addEventListener('click', function () {
    if (!view.stepId) return;
    if (quiz && quiz.qi >= D.stepsById[view.stepId].questions.length) quiz.qi = 0;
    switchTab('quiz');
  });

  $('funGame').addEventListener('click', function () { setScreen('game'); });
  $('funVideo').addEventListener('click', function () { setScreen('video'); });

  $('btnGameBack').addEventListener('click', function () {
    if (GAME) { stopGameTimers(); GAME = null; renderGameList(); }
    else setScreen('home');
  });
  $('btnVideoBack').addEventListener('click', function () { setScreen('home'); });

  $('videoClose').addEventListener('click', function () { closeVideo(); });
  $('videoModal').addEventListener('click', function (ev) {
    if (ev.target === this) closeVideo();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'Escape' && !$('videoModal').classList.contains('hidden')) closeVideo();
  });

  /* ───────────── 시작 ───────────── */
  renderHome();
  setScreen('home');

  /* 테스트·디버그용 최소 공개(앱 동작에는 영향 없음) */
  window.UniMath = {
    KEY: KEY,
    data: D,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    openStep: openStep,
    stepStar: stepStar,
    totalStars: function () { return state.stars; },
    showScreen: setScreen,
    startBalloon: startBalloon,
    answerBalloon: answerBalloon,
    nextBalloon: nextBalloon,
    startMatch: startMatch,
    flipCard: flipMatchCard,
    openVideo: openVideo,
    closeVideo: closeVideo,
    hintVisual: function (stepId, qi) {
      var st = D.stepsById[stepId];
      if (!st) return null;
      return buildHintVisual(st.questions[qi].visualHint);
    },
    game: function () {
      if (!GAME) return null;
      var g = { kind: GAME.kind, qi: GAME.qi, score: GAME.score, combo: GAME.combo, moves: GAME.moves, secs: GAME.secs, finished: !!GAME.finished || !!GAME.done };
      if (GAME.kind === 'balloon') { g.answer = GAME.qs[GAME.qi] ? GAME.qs[GAME.qi].answer : null; g.total = GAME.qs.length; }
      if (GAME.kind === 'match') { g.matched = GAME.matched; g.deck = GAME.deck.map(function (c) { return c.text; }); }
      return g;
    },
    flushTimers: function () {
      if (!GAME) return;
      if (GAME.hold) { clearTimeout(GAME.hold); GAME.hold = null; }
      if (GAME.kind === 'match' && GAME.up.length === 2) { GAME.up = []; renderMatch(); }
    },
    stopGame: function () { stopGameTimers(); GAME = null; }
  };
})();

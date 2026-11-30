/* 유니의 곱하기·나누기 놀이터 — 화면과 상호작용
   · 원리 체험 10종 + 단계별 퀴즈 + 별/이어하기 저장(localStorage: uni_math_state_v1)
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

  /* ───────────── 저장(localStorage) ───────────── */
  function blankState() {
    return { v: 1, stars: 0, done: {}, starsByStep: {}, resume: null, updatedAt: 0 };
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

  function setScreen(name) {
    view.screen = name;
    document.body.classList.toggle('in-stage', name === 'stage');
    $('screenHome').classList.toggle('hidden', name !== 'home');
    $('screenStage').classList.toggle('hidden', name !== 'stage');
    if (name === 'home') renderHome();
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

    buildStepList($('mulSteps'), 'mul');
    buildStepList($('divSteps'), 'div');
  }

  function buildStepList(box, mode) {
    box.innerHTML = '';
    for (var i = 0; i < D.steps.length; i++) {
      var st = D.steps[i];
      if (st.mode !== mode) continue;
      var b = h('button', 'step' + (mode === 'div' ? ' div' : '') + (state.done[st.id] ? ' is-done' : ''));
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
      ctrl.appendChild(numline('몇 번', s.n, function (v) { s.n = v; }, 1, 9, draw));
      card.appendChild(ctrl);

      var quick = h('div', 'pctrl');
      for (var q = 1; q <= 9; q++) {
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
      for (var i = 0; i < presets.length; i++) {
        (function (pair) {
          ctrl2.appendChild(chip(pair[0] + ' × ' + pair[1], s.a === pair[0] && s.b === pair[1], function () {
            s.a = pair[0]; s.b = pair[1]; s.flip = false; draw();
          }));
        })(presets[i]);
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

  /* ───────────── 6. 두 자리 × 두 자리 꿀팁 ───────────── */
  function renderTips(step, box) {
    widget(step, box, { mode: 'grid', a: 12, b: 13, n5: 14, n11: 23, n9: 14 }, function (card, s, draw) {
      var vis = h('div', 'pvisual');

      if (s.mode === 'grid') {
        var tA = Math.floor(s.a / 10) * 10, oA = s.a % 10;
        var tB = Math.floor(s.b / 10) * 10, oB = s.b % 10;
        var cells = [[tA + ' × ' + tB, tA * tB, 'c1'], [tA + ' × ' + oB, tA * oB, 'c2'],
                     [oA + ' × ' + tB, oA * tB, 'c3'], [oA + ' × ' + oB, oA * oB, 'c4']];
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
        var n = s.n11, ten = Math.floor(n / 10), one = n % 10, mid = ten + one;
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
      } else {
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
      }
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      var modes = [['grid', '네 칸 상자'], ['x5', '×5 꿀팁'], ['x11', '×11 꿀팁'], ['x9', '×9 꿀팁']];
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
      } else {
        ctrl2.appendChild(numline('어떤 수', s.n9, function (v) { s.n9 = v; }, 2, 19, draw));
      }
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 7. 똑같이 나누어 주기 ───────────── */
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

  /* ───────────── 8. 곱하기와 나누기는 짝꿍 ───────────── */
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
      ctrl.appendChild(numline('5가 몇 묶음', s.n, function (v) { s.n = v; }, 1, 9, draw));
      card.appendChild(ctrl);

      var quick = h('div', 'pctrl');
      for (var q = 1; q <= 9; q++) {
        (function (v) {
          quick.appendChild(chip(String(v), s.n === v, function () { s.n = v; draw(); }));
        })(q);
      }
      card.appendChild(quick);
    });
  }

  /* ───────────── 9. 남는 건 몇 개? ───────────── */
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

  /* ───────────── 10. 두 자리 ÷ 한 자리 ───────────── */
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
      s1.appendChild(h('span', '', '10묶음 먼저: ' + tens + ' ÷ ' + div + ' = ' + tens / div));
      var s2 = h('div', 'stepbox' + (s.stage >= 2 ? ' on' : ''));
      s2.appendChild(h('span', 'n', '2'));
      s2.appendChild(h('span', '', '낱개: ' + ones + ' ÷ ' + div + ' = ' + ones / div));
      var s3 = h('div', 'stepbox' + (s.stage >= 3 ? ' on' : ''));
      s3.appendChild(h('span', 'n', '3'));
      s3.appendChild(h('span', '', '둘을 더하면: ' + tens / div + ' + ' + ones / div + ' = ' + total / div));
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

    var hintBtn = mkBtn('💡 원리 힌트', 'hintbtn', function () {
      hintBox.classList.toggle('hidden');
      hintBtn.textContent = hintBox.classList.contains('hidden') ? '💡 원리 힌트' : '💡 힌트 닫기';
    });
    card.appendChild(hintBtn);

    var hintBox = h('div', 'hintbox hidden', q.hint);
    card.appendChild(hintBox);

    var choices = h('div', 'choices');
    var long = q.choices.some(function (c) { return String(c).length > 8; });
    if (long) choices.className = 'choices one';

    var fb = h('div', 'fb hidden');
    var nextBtn = mkBtn('다음 문제 →', 'nextbtn hidden', function () {
      goNext(step);
    });

    for (var c = 0; c < q.choices.length; c++) {
      (function (value, index) {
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
      })(q.choices[c], c);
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
      /* 틀렸을 때는 정답 풀이(explain)를 보여주지 않고 원리 힌트만 연다.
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
    card.appendChild(mkBtn('🧩 원리 다시 보기', 'again', function () {
      switchTab('principle');
    }));
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () {
      setScreen('home');
    }));
    panel.appendChild(card);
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
    totalStars: function () { return state.stars; }
  };
})();

/* 혀니의 공부 놀이터 — 화면과 상호작용
   · 구성 1) 숫자 교실 5개 코너 + 구성 2) 한글 놀이터 4개 코너(미니게임 포함)
   · 코너마다 [놀이(체험)] + [퀴즈] · 미니게임 코너는 [게임] + [내 기록]
   · 별 보상 · 게임 최고 기록 · 이어하기 저장(localStorage: hyeoni_study_v1)
   · 오답이면 정답 풀이를 보여 주지 않고 힌트만 열고, 맞히면 칭찬과 풀이를 보여 줍니다.
   · ../gate.js(기기 승인) · ../pwa-install.js(설치 배너)가 없어도 그대로 동작합니다.
   · 글자를 잘 모르는 6살을 위해 큰 그림·큼직한 버튼·한국어 음성(speechSynthesis)을 씁니다. */
(function () {
  'use strict';

  var D = window.HYEONI_DATA;
  if (!D || !D.corners || !D.corners.length) return;

  var KEY = 'hyeoni_study_v1';
  var MAX_STARS = D.corners.length * 3;
  var BALLOON_ROUNDS = D.game.balloon.rounds.length;

  /* ───────────────────────── 작은 도우미 ───────────────────────── */
  function $(id) { return document.getElementById(id); }
  function h(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = String(txt);
    return e;
  }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function btn(label, cls, onClick) {
    var b = h('button', cls, label);
    b.type = 'button';
    if (onClick) b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      onClick(ev);
    });
    return b;
  }
  function text(el) { return el ? String(el.textContent || '') : ''; }
  function speakBtn(label, cls, phrase) {
    return btn(label, cls || 'mini', function () { speak(phrase); });
  }
  function consInfo(ch) {
    for (var i = 0; i < D.consonants.length; i++) if (D.consonants[i].ch === ch) return D.consonants[i];
    return null;
  }
  function vowelInfo(ch) {
    for (var i = 0; i < D.vowels.length; i++) if (D.vowels[i].ch === ch) return D.vowels[i];
    return null;
  }

  /* ───────────────────────── 한국어 음성 ───────────────────────── */
  /* 음성 합성이 없는 환경(일부 브라우저·headless·jsdom)에서도 예외 없이 조용히 넘어갑니다. */
  var lastSpoken = '';
  function speak(phrase) {
    var t = (phrase === undefined || phrase === null) ? '' : String(phrase).trim();
    if (!t) return false;
    lastSpoken = t;
    if (state && state.sound === false) return false;
    try {
      if (!('speechSynthesis' in window) || !window.speechSynthesis) return false;
      if (typeof window.SpeechSynthesisUtterance !== 'function') return false;
      var u = new window.SpeechSynthesisUtterance(t);
      u.lang = 'ko-KR';
      u.rate = 0.92;
      u.pitch = 1.05;
      try { window.speechSynthesis.cancel(); } catch (e1) { /* 무시 */ }
      window.speechSynthesis.speak(u);
      return true;
    } catch (e2) {
      return false;
    }
  }

  /* ───────────────────────── 저장(localStorage) ───────────────────────── */
  function blankState() {
    return {
      v: 1, stars: 0, done: {}, starsByCorner: {},
      best: { balloon: 0, match: 0 },
      resume: null, sound: true, updatedAt: 0
    };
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
      Object.keys(p.done).forEach(function (id) {
        if (D.byId[id] && p.done[id]) s.done[id] = true;
      });
    }
    if (p.starsByCorner && typeof p.starsByCorner === 'object') {
      Object.keys(p.starsByCorner).forEach(function (id) {
        if (!D.byId[id]) return;
        var v = Math.round(Number(p.starsByCorner[id]));
        if (isFinite(v) && v > 0) s.starsByCorner[id] = Math.min(3, v);
      });
    }
    Object.keys(s.done).forEach(function (id) {
      if (!s.starsByCorner[id]) s.starsByCorner[id] = 1;
    });
    if (p.best && typeof p.best === 'object') {
      var b = Math.round(Number(p.best.balloon));
      var m = Math.round(Number(p.best.match));
      if (isFinite(b) && b > 0 && b <= BALLOON_ROUNDS) s.best.balloon = b;
      if (isFinite(m) && m > 0) s.best.match = m;
    }
    if (p.sound === false) s.sound = false;

    if (p.resume && typeof p.resume === 'object') {
      var c = D.byId[p.resume.cornerId];
      var qi = Math.round(Number(p.resume.qi));
      var sc = Math.round(Number(p.resume.score));
      if (c && c.total > 0 && isFinite(qi) && qi >= 0 && qi < c.total) {
        s.resume = {
          cornerId: c.id,
          tab: p.resume.tab === 'quiz' ? 'quiz' : 'play',
          qi: qi,
          score: (isFinite(sc) && sc >= 0 && sc <= c.total) ? sc : 0,
          updatedAt: Number(p.resume.updatedAt) || 0
        };
      }
    }
    s.stars = starsOf(s);
    return s;
  }
  function starsOf(s) {
    var n = 0;
    Object.keys(s.starsByCorner).forEach(function (id) { n += s.starsByCorner[id] || 0; });
    return n;
  }
  function save() {
    state.stars = starsOf(state);
    state.updatedAt = Date.now();
    try {
      if (window.localStorage) window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* 저장이 막힌 환경에서도 앱은 계속 동작 */ }
  }

  var state = loadState();

  /* ───────────────────────── 화면 상태 ───────────────────────── */
  var R = {
    corner: null, tab: 'play', qi: 0, score: 0,
    answered: false, wrongs: [], hintOpen: false, finished: false
  };
  var P = {};   /* 코너별 놀이 상태 */

  function playState(id) {
    if (P[id]) return P[id];
    if (id === 'count') P[id] = { mode: 'sino', skip: 0, sel: 1 };
    else if (id === 'blank') P[id] = { mode: 'row', start: 24, topLeft: 22, open: false };
    else if (id === 'neighbors') P[id] = { n: 37 };
    else if (id === 'evenodd') P[id] = { n: 8 };
    else if (id === 'clock') P[id] = { h: 3, m: 0, step: 5 };
    else if (id === 'jamo') P[id] = { mode: 'cons', pick: 'ㄱ' };
    else if (id === 'combine') P[id] = { c: 'ㄱ', v: 'ㅏ' };
    else if (id === 'word') P[id] = { pick: 0 };
    else if (id === 'game') P[id] = { screen: 'menu', round: 0, correct: 0, tries: 0, first: null, cards: null, solved: 0, lock: false, last: '' };
    else P[id] = {};
    return P[id];
  }

  /* ───────────────────────── 첫 화면 ───────────────────────── */
  function renderHome() {
    $('appTitle').textContent = D.title;
    $('appSub').textContent = D.subtitle;
    var hdT = document.querySelector('.hd-t');
    if (hdT) hdT.classList.remove('hidden');
    $('screenHome').classList.remove('hidden');
    $('screenCorner').classList.add('hidden');
    $('btnBack').classList.add('hidden');
    renderSoundBtn();

    var stars = starsOf(state);
    $('starCount').textContent = String(stars);
    $('starMax').textContent = '/ ' + MAX_STARS;

    var doneCount = Object.keys(state.done).length;
    var msg;
    if (!doneCount) msg = '오늘은 어떤 놀이를 해 볼까요?';
    else if (doneCount >= D.corners.length) msg = '아홉 가지 놀이를 모두 해 봤어요! 정말 최고예요 🎉';
    else msg = '별 ' + stars + '개를 모았어요. 이어서 해 볼까요?';
    $('homeMsg').textContent = msg;

    renderResume();

    var list = $('cornerList');
    clear(list);
    var group = null;
    D.corners.forEach(function (c) {
      if (c.group !== group) {
        group = c.group;
        list.appendChild(groupHead(group));
      }
      list.appendChild(cornerCard(c));
    });
  }

  function groupHead(id) {
    var g = null;
    D.groups.forEach(function (x) { if (x.id === id) g = x; });
    var box = h('div', 'grouphead');
    box.appendChild(h('span', 'gi', g ? g.icon : ''));
    var t = h('span', 'gt');
    t.appendChild(h('b', '', g ? g.title : ''));
    t.appendChild(h('small', '', g ? g.sub : ''));
    box.appendChild(t);
    return box;
  }

  function cornerCard(c) {
    var b = btn('', 'corner tint-' + c.tint, function () { openCorner(c.id); });
    b.setAttribute('data-corner', c.id);
    b.appendChild(h('span', 'ci', c.icon));

    var t = h('span', 'ct');
    var ttl = h('b');
    ttl.appendChild(h('i', '', c.no));
    ttl.appendChild(document.createTextNode(c.title));
    t.appendChild(ttl);
    t.appendChild(h('span', '', c.sub));
    b.appendChild(t);

    var got = state.starsByCorner[c.id] || 0;
    var cs = h('span', 'cs');
    for (var i = 0; i < 3; i++) cs.appendChild(h('span', got > i ? 'on' : '', '★'));
    b.appendChild(cs);

    if (state.done[c.id]) b.appendChild(h('span', 'doneb', '완료'));
    return b;
  }

  function renderResume() {
    var card = $('resumeCard');
    var r = state.resume;
    if (!r || !D.byId[r.cornerId]) { card.classList.add('hidden'); return; }
    var c = D.byId[r.cornerId];
    card.classList.remove('hidden');
    card.setAttribute('data-corner', c.id);
    $('resumeTitle').textContent = c.no + ' ' + c.title + ' 이어서 하기';
    $('resumeSub').textContent = '문제 ' + (r.qi + 1) + ' / ' + c.total + ' · ' + r.score + '문제 맞혔어요';
  }

  function renderSoundBtn() {
    var b = $('btnSound');
    var on = state.sound !== false;
    b.textContent = on ? '🔊' : '🔇';
    b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    if (on) b.classList.remove('off'); else b.classList.add('off');
  }

  /* ───────────────────────── 코너 열기 ───────────────────────── */
  function openCorner(id, opts) {
    var c = D.byId[id];
    if (!c) return;
    opts = opts || {};
    var r = state.resume;
    var same = !!(r && r.cornerId === id);

    R.corner = c;
    R.qi = (typeof opts.qi === 'number') ? opts.qi : (same ? r.qi : 0);
    R.score = (typeof opts.score === 'number') ? opts.score : (same ? r.score : 0);
    if (R.qi < 0 || R.qi >= Math.max(1, c.total)) R.qi = 0;
    if (R.score < 0 || R.score > c.total) R.score = 0;
    R.answered = false;
    R.wrongs = [];
    R.hintOpen = false;
    R.finished = false;

    $('screenHome').classList.add('hidden');
    $('screenCorner').classList.remove('hidden');
    $('btnBack').classList.remove('hidden');
    var hdT = document.querySelector('.hd-t');
    if (hdT) hdT.classList.add('hidden');
    $('appTitle').textContent = c.no + ' ' + c.title;
    $('appSub').textContent = c.sub;
    $('cornerIcon').textContent = c.icon;
    $('cornerTitle').textContent = c.no + ' ' + c.title;
    $('cornerSub').textContent = c.sub;
    renderCornerStars();

    $('tabPlay').textContent = c.game ? '🎮 게임' : '🎨 놀이';
    $('tabQuiz').textContent = c.game ? '🏆 내 기록' : '❓ 퀴즈';

    var tab = opts.tab || 'play';
    if (c.game && tab === 'quiz') tab = 'play';
    setTab(tab, true);
  }

  function renderCornerStars() {
    var c = R.corner;
    var box = $('cornerStar');
    clear(box);
    if (!c) return;
    var got = state.starsByCorner[c.id] || 0;
    for (var i = 0; i < 3; i++) box.appendChild(h('span', got > i ? 'on' : '', '★'));
  }

  function setTab(tab, speakIntro) {
    if (!R.corner) return;
    R.tab = (tab === 'quiz') ? 'quiz' : 'play';
    $('tabPlay').classList.toggle('on', R.tab === 'play');
    $('tabQuiz').classList.toggle('on', R.tab === 'quiz');
    $('panelPlay').classList.toggle('hidden', R.tab !== 'play');
    $('panelQuiz').classList.add('hidden');
    $('panelDone').classList.add('hidden');

    if (R.tab === 'play') {
      renderPlay();
      if (speakIntro) speak(R.corner.play && R.corner.play.speak);
      return;
    }

    /* 미니게임 코너는 '기록' 화면 */
    if (R.corner.game) {
      renderRecords();
      return;
    }

    /* 퀴즈 탭: 완료한 코너를 다시 열면 처음부터 */
    if (R.finished) {
      R.finished = false;
      R.qi = 0;
      R.score = 0;
      R.answered = false;
      R.wrongs = [];
      R.hintOpen = false;
    }
    $('panelQuiz').classList.remove('hidden');
    saveResume();
    renderQuiz(speakIntro);
  }

  function saveResume(qi) {
    if (!R.corner || R.corner.total <= 0) return;
    var next = (typeof qi === 'number') ? qi : R.qi;
    if (next <= 0 && R.score <= 0) {
      if (state.resume && state.resume.cornerId === R.corner.id) { state.resume = null; save(); }
      return;
    }
    state.resume = {
      cornerId: R.corner.id,
      tab: R.tab,
      qi: next,
      score: R.score,
      updatedAt: Date.now()
    };
    save();
  }

  function goHome() {
    R.corner = null;
    renderHome();
  }

  /* ───────────────────────── 놀이(체험) 공통 ───────────────────────── */
  function renderPlay() {
    var panel = $('panelPlay');
    clear(panel);
    $('panelPlay').classList.remove('hidden');
    $('panelQuiz').classList.add('hidden');
    $('panelDone').classList.add('hidden');
    if (!R.corner) return;
    var kind = R.corner.play && R.corner.play.kind;
    if (kind === 'board') playBoard(panel);
    else if (kind === 'blank') playBlank(panel);
    else if (kind === 'stairs') playStairs(panel);
    else if (kind === 'parity') playParity(panel);
    else if (kind === 'clock') playClock(panel);
    else if (kind === 'jamo') playJamo(panel);
    else if (kind === 'combine') playCombine(panel);
    else if (kind === 'word') playWord(panel);
    else if (kind === 'game') renderGame(panel);
  }

  function chip(label, on, onClick, extra) {
    return btn(label, 'chip' + (on ? ' on' : '') + (extra ? ' ' + extra : ''), onClick);
  }
  function segRow(items) {
    var seg = h('div', 'seg');
    items.forEach(function (b) { seg.appendChild(b); });
    return seg;
  }
  function cardTitle(main, right) {
    var t = h('div', 'ptitle');
    t.appendChild(h('b', '', main));
    if (right !== undefined && right !== null && right !== '') t.appendChild(h('span', '', right));
    return t;
  }
  function ruleLine(txt) {
    var p = h('p', 'rule');
    p.textContent = txt;
    return p;
  }
  function tapCell(tag, cls, label, onClick, ariaLabel) {
    var b = h(tag, cls, label);
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
    b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      onClick();
    });
    b.addEventListener('keydown', function (ev) {
      if (ev && (ev.key === 'Enter' || ev.key === ' ')) {
        if (ev.preventDefault) ev.preventDefault();
        onClick();
      }
    });
    return b;
  }

  /* ══════════════ 숫자 ① 1~100 수판 ══════════════ */
  function readNum(n, mode) {
    return mode === 'nat' ? D.readNative(n) : D.readSino(n);
  }
  function playBoard(panel) {
    var c = R.corner;
    var st = playState(c.id);

    var card = h('div', 'card');
    card.appendChild(cardTitle('수판을 눌러 보세요', '1 ~ 100'));

    card.appendChild(segRow([
      chip('일·이·삼', st.mode === 'sino', function () { st.mode = 'sino'; speak('일, 이, 삼 하고 읽어 볼게요'); renderPlay(); }),
      chip('하나·둘·셋', st.mode === 'nat', function () { st.mode = 'nat'; speak('하나, 둘, 셋 하고 읽어 볼게요'); renderPlay(); })
    ]));
    card.appendChild(segRow([
      chip('10씩 뛰어 세기', st.skip === 10, function () {
        st.skip = (st.skip === 10) ? 0 : 10;
        speak(st.skip ? '열씩 뛰어 세어 볼게요' : '그냥 세어 볼게요');
        renderPlay();
      }),
      chip('5씩 뛰어 세기', st.skip === 5, function () {
        st.skip = (st.skip === 5) ? 0 : 5;
        speak(st.skip ? '다섯씩 뛰어 세어 볼게요' : '그냥 세어 볼게요');
        renderPlay();
      })
    ]));

    var box = h('div', 'readbox');
    box.appendChild(h('span', 'rn', st.sel));
    box.appendChild(h('span', 'rw', readNum(st.sel, st.mode)));
    box.appendChild(speakBtn('🔊', 'mini', readNum(st.sel, st.mode)));
    card.appendChild(box);

    card.appendChild(segRow([
      chip('◀ 이전 수', false, function () {
        if (st.sel > 1) { st.sel -= 1; speak(readNum(st.sel, st.mode)); renderPlay(); }
        else speak('하나보다 작은 수는 없어요');
      }),
      chip('다음 수 ▶', false, function () {
        if (st.sel < 100) { st.sel += 1; speak(readNum(st.sel, st.mode)); renderPlay(); }
        else speak('백이 마지막 수예요');
      })
    ]));

    var board = h('div', 'board');
    for (var n = 1; n <= 100; n++) {
      var cls = 'cell';
      if (st.skip === 10 && n % 10 === 0) cls += ' k10';
      else if (st.skip === 5 && n % 5 === 0) cls += ' k5';
      if (n === st.sel) cls += ' sel';
      (function (num) {
        board.appendChild(tapCell('div', cls, num, function () {
          st.sel = num;
          speak(readNum(num, st.mode));
          renderPlay();
        }, num + ' ' + readNum(num, st.mode)));
      })(n);
    }
    card.appendChild(board);
    panel.appendChild(card);
  }

  /* ══════════════ 숫자 ② 빈칸에 알맞은 수 ══════════════ */
  function rowFragment(start, step, count, blank, revealed, arrows) {
    var row = h('div', 'numrow');
    for (var i = 0; i < count; i++) {
      if (i > 0 && arrows) row.appendChild(h('span', 'sep', step > 0 ? '→' : '←'));
      var v = start + step * i;
      if (i === blank) {
        row.appendChild(revealed
          ? h('div', 'ncell blank on', v)
          : tapCell('div', 'ncell blank', '?', function () {}, '빈칸'));
      } else {
        row.appendChild(h('div', 'ncell', v));
      }
    }
    return row;
  }
  function gridFragment(topLeft, blank, revealed) {
    var g = h('div', 'grid3');
    for (var r = 0; r < 3; r++) {
      for (var k = 0; k < 3; k++) {
        var idx = r * 3 + k;
        var v = topLeft + r * 10 + k;
        if (idx === blank) {
          g.appendChild(revealed
            ? h('div', 'gcell blank on', v)
            : tapCell('div', 'gcell blank', '?', function () {}, '빈칸'));
        } else {
          g.appendChild(h('div', 'gcell', v));
        }
      }
    }
    return g;
  }
  function playBlank(panel) {
    var c = R.corner;
    var st = playState(c.id);

    var card = h('div', 'card');
    card.appendChild(cardTitle('빈칸을 눌러 확인해요', st.mode === 'row' ? '옆은 +1' : '아래는 +10'));
    card.appendChild(segRow([
      chip('수 줄', st.mode === 'row', function () { st.mode = 'row'; st.open = false; renderPlay(); }),
      chip('100판 조각', st.mode === 'grid', function () { st.mode = 'grid'; st.open = false; renderPlay(); })
    ]));

    if (st.mode === 'row') {
      card.appendChild(ruleLine('수 줄은 오른쪽으로 갈수록 1씩 커져요. 빈칸을 눌러 보세요.'));
      card.appendChild(rowFragment(st.start, 1, 4, 2, st.open, true));
      card.appendChild(segRow([
        chip('◀ 앞으로', false, function () { if (st.start > 1) { st.start -= 1; st.open = false; renderPlay(); } }),
        chip('뒤로 ▶', false, function () { if (st.start < 97) { st.start += 1; st.open = false; renderPlay(); } })
      ]));
      var ans = st.start + 2;
      var rb = h('div', 'readbox');
      rb.appendChild(h('span', 'rn', st.open ? ans : '?'));
      rb.appendChild(h('span', 'rw', st.open ? D.readSino(ans) + ' 이에요' : '빈칸을 눌러 보세요'));
      rb.appendChild(speakBtn('🔊', 'mini', st.open ? D.readSino(ans) + ' 이에요' : '빈칸을 눌러 보세요'));
      card.appendChild(rb);
      var blankCell = card.querySelector('.ncell.blank');
      if (blankCell && !st.open) {
        blankCell.addEventListener('click', function () {
          st.open = true;
          speak('빈칸은 ' + D.readSino(ans));
          renderPlay();
        });
      }
    } else {
      card.appendChild(ruleLine('100판은 아래로 갈수록 10씩 커져요. 빈칸을 눌러 보세요.'));
      card.appendChild(gridFragment(st.topLeft, 4, st.open));
      card.appendChild(segRow([
        chip('◀ 옆으로', false, function () { shiftGrid(st, -1); }),
        chip('옆으로 ▶', false, function () { shiftGrid(st, 1); })
      ]));
      var gans = st.topLeft + 11;
      var gb = h('div', 'readbox');
      gb.appendChild(h('span', 'rn', st.open ? gans : '?'));
      gb.appendChild(h('span', 'rw', st.open ? D.readSino(gans) + ' 이에요' : '빈칸을 눌러 보세요'));
      gb.appendChild(speakBtn('🔊', 'mini', st.open ? D.readSino(gans) + ' 이에요' : '빈칸을 눌러 보세요'));
      card.appendChild(gb);
      var gcell = card.querySelector('.gcell.blank');
      if (gcell && !st.open) {
        gcell.addEventListener('click', function () {
          st.open = true;
          speak('빈칸은 ' + D.readSino(gans));
          renderPlay();
        });
      }
    }
    panel.appendChild(card);
  }
  function shiftGrid(st, delta) {
    var v = st.topLeft + delta;
    if (v < 1 || v > 80) return;
    if (v % 10 > 8) return;
    st.topLeft = v;
    st.open = false;
    renderPlay();
  }

  /* ══════════════ 숫자 ③ 1 작은 수 · 1 큰 수 ══════════════ */
  function stairCol(value, cls, label, onClick) {
    var b = btn('', 'stair ' + cls, onClick);
    if (value === null) {
      b.appendChild(h('span', 'sv', '?'));
      b.appendChild(h('span', 'su', '빈칸'));
    } else {
      b.appendChild(h('span', 'sv', value));
      b.appendChild(h('span', 'su', D.readSino(value)));
    }
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  function stairBox(value, cls) {
    var d = h('div', 'stair ' + cls);
    if (value === null) {
      d.appendChild(h('span', 'sv', '?'));
      d.appendChild(h('span', 'su', '빈칸'));
    } else {
      d.appendChild(h('span', 'sv', value));
      d.appendChild(h('span', 'su', D.readSino(value)));
    }
    return d;
  }
  function playStairs(panel) {
    var c = R.corner;
    var st = playState(c.id);
    var n = st.n;

    var card = h('div', 'card');
    card.appendChild(cardTitle('가운데 수를 바꿔 보세요', '수 계단'));
    card.appendChild(ruleLine('수 계단은 한 칸 오르면 1씩 커져요.'));

    var stairs = h('div', 'stairs');
    stairs.appendChild(stairCol(n - 1, 'small', n - 1 + ' 하나 작은 수', function () { speak(D.readSino(n - 1)); }));
    stairs.appendChild(stairCol(n, 'mid', n + ' 가운데 수', function () { speak(D.readSino(n)); }));
    stairs.appendChild(stairCol(n + 1, 'big', n + 1 + ' 하나 큰 수', function () { speak(D.readSino(n + 1)); }));
    card.appendChild(stairs);

    var labs = h('div', 'stairlabs');
    labs.appendChild(h('span', '', '1 작은 수'));
    labs.appendChild(h('span', '', '가운데'));
    labs.appendChild(h('span', '', '1 큰 수'));
    card.appendChild(labs);

    card.appendChild(segRow([
      chip('◀ 하나 작은 쪽', false, function () {
        if (st.n > 2) { st.n -= 1; speak(D.readSino(st.n)); renderPlay(); }
      }),
      chip('하나 큰 쪽 ▶', false, function () {
        if (st.n < 99) { st.n += 1; speak(D.readSino(st.n)); renderPlay(); }
      })
    ]));

    var rb = h('div', 'readbox');
    rb.appendChild(h('span', 'rn', n));
    rb.appendChild(h('span', 'rw', D.readSino(n) + ' 옆에는 ' + D.readSino(n - 1) + ', ' + D.readSino(n + 1) + '이 있어요'));
    rb.appendChild(speakBtn('🔊', 'mini', D.readSino(n - 1) + ', ' + D.readSino(n) + ', ' + D.readSino(n + 1)));
    card.appendChild(rb);
    panel.appendChild(card);
  }

  /* ══════════════ 숫자 ④ 짝수 · 홀수 ══════════════ */
  function pairsView(n) {
    var wrap = h('div', 'pairs');
    var full = Math.floor(n / 2);
    for (var i = 0; i < full; i++) {
      var p = h('div', 'pair');
      p.appendChild(h('span', 'ball'));
      p.appendChild(h('span', 'ball'));
      wrap.appendChild(p);
    }
    if (n % 2 === 1) {
      var s = h('div', 'pair single');
      s.appendChild(h('span', 'ball'));
      wrap.appendChild(s);
    }
    return wrap;
  }
  function ballsView(n) {
    var wrap = h('div', 'ballgrid');
    for (var i = 0; i < n; i++) wrap.appendChild(h('span', 'ball'));
    return wrap;
  }
  function playParity(panel) {
    var c = R.corner;
    var st = playState(c.id);
    var n = st.n;

    var card = h('div', 'card');
    card.appendChild(cardTitle('수를 골라 보세요', '1 ~ 20'));

    var pal = h('div', 'board board20');
    for (var i = 1; i <= 20; i++) {
      (function (num) {
        var cls = 'cell' + (num === n ? ' sel' : '');
        pal.appendChild(tapCell('div', cls, num, function () {
          st.n = num;
          speak(num + '은 ' + (num % 2 === 0 ? '짝수' : '홀수') + '예요');
          renderPlay();
        }, num));
      })(i);
    }
    card.appendChild(pal);

    var even = (n % 2 === 0);
    var tag = h('div', 'paritytag ' + (even ? 'even' : 'odd'));
    tag.appendChild(document.createTextNode(even ? '둘씩 짝이 맞았어요 → ' : '하나가 혼자 남았어요 → '));
    tag.appendChild(h('b', '', even ? '짝수' : '홀수'));
    card.appendChild(tag);
    card.appendChild(pairsView(n));

    var rb = h('div', 'readbox');
    rb.appendChild(h('span', 'rn', n));
    rb.appendChild(h('span', 'rw', D.readSino(n) + '은 ' + (even ? '짝수' : '홀수') + '예요'));
    rb.appendChild(speakBtn('🔊', 'mini', D.readSino(n) + '은 ' + (even ? '짝수' : '홀수') + '예요'));
    card.appendChild(rb);
    panel.appendChild(card);
  }

  /* ══════════════ 숫자 ⑤ 전자시계 ══════════════ */
  function digiView(hh, mm, caps) {
    var d = h('div', 'digi');
    var hu = h('div', 'unit hh');
    hu.appendChild(h('span', 'num', D.pad2(hh)));
    hu.appendChild(h('span', 'cap', caps === false ? '' : '시'));
    d.appendChild(hu);
    d.appendChild(h('span', 'colon', ':'));
    var mu = h('div', 'unit mm');
    mu.appendChild(h('span', 'num', D.pad2(mm)));
    mu.appendChild(h('span', 'cap', caps === false ? '' : '분'));
    d.appendChild(mu);
    return d;
  }
  function timeCtlRow(label, value, cls, onStep, twoDigit) {
    var row = h('div', 'ctlrow ' + cls);
    row.appendChild(h('span', 'clab', label));
    row.appendChild(btn('−', 'mini', function () { onStep(-1); }));
    row.appendChild(h('span', 'cval', twoDigit ? D.pad2(value) : String(value)));
    row.appendChild(btn('+', 'mini', function () { onStep(1); }));
    return row;
  }
  function playClock(panel) {
    var c = R.corner;
    var st = playState(c.id);

    var card = h('div', 'card');
    card.appendChild(cardTitle('전자시계를 눌러 보세요', '몇 시 몇 분'));
    card.appendChild(digiView(st.h, st.m, true));

    var read = D.readTime(st.h, st.m);
    var rb = h('div', 'readbox warm');
    rb.appendChild(h('span', 'rn', D.pad2(st.h) + ':' + D.pad2(st.m)));
    rb.appendChild(h('span', 'rw', read + '이에요'));
    rb.appendChild(speakBtn('🔊', 'mini', D.speakTime(st.h, st.m)));
    card.appendChild(rb);

    card.appendChild(segRow([
      chip('정각', st.m === 0, function () { st.m = 0; st.step = 5; speak(D.speakTime(st.h, 0)); renderPlay(); }),
      chip('30분', st.m === 30, function () { st.m = 30; st.step = 5; speak(D.speakTime(st.h, 30)); renderPlay(); }),
      chip('5분씩', st.step === 5 && st.m !== 0 && st.m !== 30, function () { st.step = 5; speak('오분씩 움직여 볼게요'); renderPlay(); }),
      chip('1분씩', st.step === 1, function () { st.step = 1; speak('일분씩 움직여 볼게요'); renderPlay(); })
    ]));

    card.appendChild(timeCtlRow('시', st.h, 'blue', function (delta) {
      st.h = ((st.h - 1 + delta + 12) % 12) + 1;
      speak(D.speakTime(st.h, st.m));
      renderPlay();
    }));
    card.appendChild(timeCtlRow('분', st.m, 'warm', function (delta) {
      var step = st.step || 5;
      st.m = (st.m + delta * step + 60) % 60;
      speak(D.speakTime(st.h, st.m));
      renderPlay();
    }, true));
    panel.appendChild(card);
  }

  /* ══════════════ 한글 ① 자음·모음 소리 ══════════════ */
  function playJamo(panel) {
    var st = playState('jamo');
    var list = st.mode === 'cons' ? D.consonants : D.vowels;
    var pick = null;
    list.forEach(function (x) { if (x.ch === st.pick) pick = x; });
    if (!pick) { pick = list[0]; st.pick = pick.ch; }

    var card = h('div', 'card');
    card.appendChild(cardTitle('글자를 눌러 보세요', st.mode === 'cons' ? '자음 14자' : '모음 10자'));
    card.appendChild(segRow([
      chip('자음', st.mode === 'cons', function () {
        st.mode = 'cons'; st.pick = D.consonants[0].ch; speak('자음을 눌러 보세요'); renderPlay();
      }),
      chip('모음', st.mode === 'vow', function () {
        st.mode = 'vow'; st.pick = D.vowels[0].ch; speak('모음을 눌러 보세요'); renderPlay();
      })
    ]));

    var big = h('div', 'wordcard jamo-big');
    big.appendChild(h('span', 'wc jch', pick.ch));
    if (pick.emoji) big.appendChild(h('span', 'jem', pick.emoji));
    big.appendChild(h('span', 'jname', st.mode === 'cons' ? pick.name + ' · ' + pick.word : pick.sound));
    big.appendChild(speakBtn('🔊 다시 듣기', 'mini wide', st.mode === 'cons' ? pick.name + ', ' + pick.word : pick.sound));
    card.appendChild(big);

    var grid = h('div', 'jamogrid');
    list.forEach(function (x) {
      var b = btn(x.ch, 'jamo' + (x.ch === st.pick ? ' on' : ''), function () {
        st.pick = x.ch;
        speak(st.mode === 'cons' ? x.name + ', ' + x.word : x.sound);
        renderPlay();
      });
      b.setAttribute('data-jamo', x.ch);
      grid.appendChild(b);
    });
    card.appendChild(grid);
    panel.appendChild(card);
  }

  /* ══════════════ 한글 ② 글자 합체 ══════════════ */
  function syllableOf(st) { return D.compose(st.c, st.v); }
  function playCombine(panel) {
    var st = playState('combine');
    var syl = syllableOf(st);

    var card = h('div', 'card');
    card.appendChild(cardTitle('자음과 모음을 합쳐요', 'ㄱ + ㅏ = 가'));

    var bar = h('div', 'combinebar');
    bar.appendChild(h('span', 'cpiece', st.c));
    bar.appendChild(h('span', 'cplus', '+'));
    bar.appendChild(h('span', 'cpiece vow', st.v));
    bar.appendChild(h('span', 'cplus', '='));
    var res = btn(syl || '?', 'cresult', function () { speak(syl); });
    res.setAttribute('data-result', syl);
    bar.appendChild(res);
    card.appendChild(bar);

    var rb = h('div', 'readbox');
    rb.appendChild(h('span', 'rn', syl));
    rb.appendChild(h('span', 'rw', st.c + ' + ' + st.v + ' = ' + syl));
    rb.appendChild(speakBtn('🔊', 'mini', syl));
    card.appendChild(rb);

    var cg = h('div', 'jamogrid');
    D.consonants.forEach(function (x) {
      cg.appendChild(btn(x.ch, 'jamo' + (x.ch === st.c ? ' on' : ''), function () {
        st.c = x.ch;
        speak(syllableOf(st));
        renderPlay();
      }));
    });
    card.appendChild(cg);

    var vg = h('div', 'jamogrid');
    D.vowels.forEach(function (x) {
      vg.appendChild(btn(x.ch, 'jamo vow' + (x.ch === st.v ? ' on' : ''), function () {
        st.v = x.ch;
        speak(syllableOf(st));
        renderPlay();
      }));
    });
    card.appendChild(vg);
    panel.appendChild(card);
  }

  /* ══════════════ 한글 ③ 받침 없는 글자 ══════════════ */
  function playWord(panel) {
    var st = playState('word');
    var w = D.words[st.pick] || D.words[0];

    var card = h('div', 'card');
    card.appendChild(cardTitle('그림을 눌러 낱말을 들어요', '받침 없는 낱말'));

    var big = h('div', 'wordcard');
    big.appendChild(h('span', 'wemoji', w.emoji));
    big.appendChild(h('span', 'wc', w.word));
    big.appendChild(speakBtn('🔊 다시 듣기', 'mini wide', w.word));
    card.appendChild(big);

    var grid = h('div', 'wordgrid');
    D.words.forEach(function (x, i) {
      var b = btn('', 'wordcard-sm' + (i === st.pick ? ' on' : ''), function () {
        st.pick = i;
        speak(x.word);
        renderPlay();
      });
      b.appendChild(h('span', 'we', x.emoji));
      b.appendChild(h('span', 'ww', x.word));
      b.setAttribute('data-word', x.word);
      grid.appendChild(b);
    });
    card.appendChild(grid);
    panel.appendChild(card);
  }

  /* ══════════════ 한글 ④ 미니게임 ══════════════ */
  function gameState() { return playState('game'); }

  function renderGame(panel) {
    var g = gameState();
    if (g.screen === 'balloon') return renderBalloon(panel, g);
    if (g.screen === 'match') return renderMatch(panel, g);
    if (g.screen === 'balloonDone') return renderGameDone(panel, 'balloon', g);
    if (g.screen === 'matchDone') return renderGameDone(panel, 'match', g);
    return renderGameMenu(panel, g);
  }

  function renderGameMenu(panel, g) {
    var card = h('div', 'card');
    card.appendChild(cardTitle('미니게임', '기록에 도전!'));
    card.appendChild(ruleLine('하고 싶은 게임을 골라 보세요. 끝까지 하면 별과 최고 기록이 쌓여요.'));

    var b1 = btn('', 'gamecard', function () { startBalloon(); });
    b1.setAttribute('data-game', 'balloon');
    b1.appendChild(h('span', 'ge', '🎈'));
    var t1 = h('span', 'gt');
    t1.appendChild(h('b', '', D.game.balloon.title));
    t1.appendChild(h('small', '', D.game.balloon.how));
    b1.appendChild(t1);
    if (state.best.balloon) b1.appendChild(h('span', 'gbest', '최고 ' + state.best.balloon + '/' + BALLOON_ROUNDS));
    card.appendChild(b1);

    var b2 = btn('', 'gamecard', function () { startMatch(); });
    b2.setAttribute('data-game', 'match');
    b2.appendChild(h('span', 'ge', '🃏'));
    var t2 = h('span', 'gt');
    t2.appendChild(h('b', '', D.game.match.title));
    t2.appendChild(h('small', '', D.game.match.how));
    b2.appendChild(t2);
    if (state.best.match) b2.appendChild(h('span', 'gbest', '최고 ' + state.best.match + '번'));
    card.appendChild(b2);

    panel.appendChild(card);
  }

  function gameBar(g, title, score) {
    var bar = h('div', 'gamebar');
    bar.appendChild(btn('←', 'mini', function () {
      g.screen = 'menu';
      renderPlay();
    }));
    bar.appendChild(h('b', '', title));
    bar.appendChild(h('span', 'gscore', score));
    return bar;
  }

  function startBalloon() {
    var g = gameState();
    g.screen = 'balloon';
    g.round = 0;
    g.correct = 0;
    g.last = '';
    renderPlay();
    speak('같은 것을 찾아 풍선을 터뜨려 보세요. ' + balloonRound(g).target);
  }
  function balloonRound(g) {
    var rounds = D.game.balloon.rounds;
    return rounds[Math.min(g.round, rounds.length - 1)];
  }
  function renderBalloon(panel, g) {
    var r = balloonRound(g);
    var card = h('div', 'card');
    card.appendChild(gameBar(g, '라운드 ' + Math.min(g.round + 1, BALLOON_ROUNDS) + ' / ' + BALLOON_ROUNDS, '⭐ ' + g.correct));

    var tb = h('div', 'targetbox');
    tb.appendChild(h('span', 'ttag', '같은 것을 찾아 터뜨려요'));
    tb.appendChild(h('b', 'tval', r.target));
    tb.appendChild(speakBtn('🔊', 'mini', r.target));
    card.appendChild(tb);

    var box = h('div', 'balloons');
    r.options.forEach(function (val) {
      var b = btn('', 'balloon', function () {
        if (g.round >= BALLOON_ROUNDS) return;
        if (val === balloonRound(g).target) {
          g.correct += 1;
          g.round += 1;
          g.last = 'good';
          if (g.round >= BALLOON_ROUNDS) {
            g.screen = 'balloonDone';
            finishGame('balloon', g.correct);
            return;
          }
          renderPlay();
          speak('딱 맞았어요! ' + balloonRound(g).target);
        } else {
          g.last = 'miss';
          b.classList.add('miss');
          speak('아쉬워요. 다시 찾아보세요.');
          setTimeout(function () { b.classList.remove('miss'); }, 650);
        }
      });
      b.setAttribute('data-val', val);
      b.appendChild(h('span', 'bval', val));
      box.appendChild(b);
    });
    card.appendChild(box);
    panel.appendChild(card);
  }

  function startMatch() {
    var g = gameState();
    g.screen = 'match';
    g.tries = 0;
    g.solved = 0;
    g.first = null;
    g.lock = false;
    var cards = [];
    D.game.match.pairs.forEach(function (p) {
      cards.push({ key: p.key, face: p.emoji, kind: 'emoji' });
      cards.push({ key: p.key, face: p.word, kind: 'word' });
    });
    for (var i = cards.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = cards[i]; cards[i] = cards[j]; cards[j] = tmp;
    }
    g.cards = cards.map(function (c) {
      return { key: c.key, face: c.face, kind: c.kind, open: false, done: false };
    });
    renderPlay();
    speak('그림과 글자를 짝지어 뒤집어 보세요.');
  }
  function renderMatch(panel, g) {
    var card = h('div', 'card');
    card.appendChild(gameBar(g, '짝꿍 카드', '👉 ' + g.tries + '번'));

    var grid = h('div', 'matchgrid');
    g.cards.forEach(function (c, i) {
      var cls = 'mcard';
      if (c.done) cls += ' matched';
      else if (c.open) cls += ' open';
      var b = btn('', cls, function () { flipCard(g, i); });
      b.setAttribute('data-pair', c.key);
      b.setAttribute('data-index', i);
      b.appendChild(h('span', 'mface', (c.open || c.done) ? c.face : '?'));
      grid.appendChild(b);
    });
    card.appendChild(grid);
    card.appendChild(ruleLine('같은 짝을 찾으면 카드가 그대로 남아요.'));
    panel.appendChild(card);
  }
  function flipCard(g, i) {
    if (g.lock) return;
    var card = g.cards[i];
    if (!card || card.open || card.done) return;
    card.open = true;
    if (g.first === null) {
      g.first = i;
      renderPlay();
      return;
    }
    if (g.first === i) return;
    g.tries += 1;
    var a = g.cards[g.first];
    if (a.key === card.key) {
      a.done = true;
      card.done = true;
      a.open = false;
      card.open = false;
      g.solved += 1;
      g.first = null;
      if (g.solved >= D.game.match.pairs.length) {
        g.screen = 'matchDone';
        finishGame('match', g.tries);
        return;
      }
      renderPlay();
      speak('짝을 찾았어요!');
      return;
    }
    g.lock = true;
    renderPlay();
    speak('다시 기억해 두었다가 찾아보세요.');
    setTimeout(function () {
      g.cards.forEach(function (c) { if (!c.done) c.open = false; });
      g.first = null;
      g.lock = false;
      renderPlay();
    }, 750);
  }

  function finishGame(kind, value) {
    var stars;
    if (kind === 'balloon') {
      state.best.balloon = Math.max(state.best.balloon || 0, value);
      stars = value >= BALLOON_ROUNDS ? 3 : (value >= BALLOON_ROUNDS - 1 ? 2 : 1);
    } else {
      state.best.match = (!state.best.match || value < state.best.match) ? value : state.best.match;
      stars = value <= 8 ? 3 : (value <= 12 ? 2 : 1);
    }
    if (stars > (state.starsByCorner.game || 0)) state.starsByCorner.game = stars;
    state.done.game = true;
    save();
    renderCornerStars();
    renderPlay();
    speak(stars >= 3 ? '최고예요! 별 세 개를 받았어요!' : '잘했어요! 별 ' + stars + '개를 받았어요.');
  }

  function renderGameDone(panel, kind, g) {
    var card = h('div', 'card done');
    card.appendChild(h('div', 'deco', kind === 'balloon' ? '🎈' : '🃏'));
    var stars = state.starsByCorner.game || 0;
    var row = h('div', 'done-stars');
    for (var i = 0; i < 3; i++) row.appendChild(h('span', stars > i ? 'on' : '', '★'));
    card.appendChild(row);
    card.appendChild(h('h3', '', kind === 'balloon' ? '풍선 게임 끝!' : '짝꿍 카드 끝!'));
    card.appendChild(h('p', 'dsub', kind === 'balloon'
      ? BALLOON_ROUNDS + '개 중 ' + g.correct + '개를 맞혔어요.'
      : g.tries + '번 만에 모두 맞혔어요.'));
    card.appendChild(h('p', 'dmsg', kind === 'balloon'
      ? '최고 기록 ' + Math.max(state.best.balloon || 0, g.correct) + '개'
      : '최고 기록 ' + (state.best.match || g.tries) + '번'));

    var again = btn('🔁 다시 하기', 'donebtn main', function () {
      if (kind === 'balloon') startBalloon(); else startMatch();
    });
    card.appendChild(again);
    var menu = btn('🎮 게임 고르기', 'donebtn ghost', function () {
      g.screen = 'menu';
      renderPlay();
    });
    menu.setAttribute('data-action', 'menu');
    card.appendChild(menu);
    var home = btn('🏠 처음으로', 'donebtn ghost home', function () { goHome(); });
    home.setAttribute('data-action', 'home');
    card.appendChild(home);

    panel.appendChild(card);
  }

  function renderRecords() {
    var panel = $('panelQuiz');
    clear(panel);
    $('panelPlay').classList.add('hidden');
    $('panelDone').classList.add('hidden');
    panel.classList.remove('hidden');

    var card = h('div', 'card');
    card.appendChild(cardTitle('내 기록', '미니게임'));
    var rows = h('div', 'reclist');
    var r1 = h('div', 'recrow');
    r1.appendChild(h('span', 're', '🎈'));
    r1.appendChild(h('span', 'rt', '풍선 터뜨리기'));
    r1.appendChild(h('span', 'rv', state.best.balloon ? state.best.balloon + ' / ' + BALLOON_ROUNDS : '아직 없어요'));
    rows.appendChild(r1);
    var r2 = h('div', 'recrow');
    r2.appendChild(h('span', 're', '🃏'));
    r2.appendChild(h('span', 'rt', '짝꿍 카드'));
    r2.appendChild(h('span', 'rv', state.best.match ? state.best.match + '번' : '아직 없어요'));
    rows.appendChild(r2);
    var r3 = h('div', 'recrow');
    r3.appendChild(h('span', 're', '★'));
    r3.appendChild(h('span', 'rt', '이 코너 별'));
    r3.appendChild(h('span', 'rv', (state.starsByCorner.game || 0) + ' / 3'));
    rows.appendChild(r3);
    card.appendChild(rows);
    card.appendChild(ruleLine('풍선은 많이 맞힐수록, 짝꿍 카드는 적게 뒤집을수록 좋아요.'));

    var go = btn('🎮 게임 하러 가기', 'donebtn main', function () { setTab('play', true); });
    go.setAttribute('data-action', 'play');
    card.appendChild(go);
    var home = btn('🏠 처음으로', 'donebtn ghost home', function () { goHome(); });
    card.appendChild(home);
    panel.appendChild(card);
  }

  /* ───────────────────────── 시각 그림 ───────────────────────── */
  function renderVisual(v, mode, q) {
    if (!v) return null;
    var wrap = h('div', 'qvisual' + (mode === 'hint' ? ' hintvisual' : ''));
    var i, k;

    if (v.type === 'find') {
      var wc = h('div', 'wordcard');
      wc.appendChild(h('span', 'wc', v.word));
      wc.appendChild(speakBtn('🔊 다시 듣기', 'mini wide', v.word));
      wrap.appendChild(wc);
      if (mode === 'hint') {
        var num = Number(q && q.answer);
        var sp = h('div', 'splitnum');
        if (num === 100) {
          sp.appendChild(h('span', 'splitbox', '10'));
          sp.appendChild(h('span', 'spop', '×'));
          sp.appendChild(h('span', 'splitbox', '10'));
        } else if (num >= 10) {
          sp.appendChild(h('span', 'splitbox', String(Math.floor(num / 10) * 10)));
          sp.appendChild(h('span', 'spop', '+'));
          sp.appendChild(h('span', 'splitbox', String(num % 10)));
        }
        if (sp.firstChild) wrap.appendChild(sp);
        wrap.appendChild(ruleLine(num === 100 ? '10이 10개 모이면 백이에요.' : '십의 자리 수와 일의 자리 수를 나누어 더해 보세요.'));
      }

    } else if (v.type === 'row') {
      var row = h('div', 'numrow');
      for (i = 0; i < v.count; i++) {
        if (i > 0) row.appendChild(h('span', 'sep', (v.step || 1) > 0 ? '→' : '←'));
        var val = v.start + (v.step || 1) * i;
        if (i === v.blank) row.appendChild(h('div', 'ncell blank', '?'));
        else row.appendChild(h('div', 'ncell', val));
      }
      wrap.appendChild(row);
      if (mode === 'hint') {
        wrap.appendChild(ruleLine((v.step || 1) > 0
          ? '옆으로 한 칸 가면 ' + Math.abs(v.step || 1) + '씩 커져요. 화살표 방향으로 세어 보세요.'
          : '옆으로 한 칸 가면 ' + Math.abs(v.step || 1) + '씩 작아져요. 화살표 방향으로 세어 보세요.'));
      }

    } else if (v.type === 'grid') {
      var g = h('div', 'grid3');
      for (i = 0; i < 9; i++) {
        var gv = v.topLeft + Math.floor(i / 3) * 10 + (i % 3);
        if (i === v.blank) g.appendChild(h('div', 'gcell blank', '?'));
        else g.appendChild(h('div', 'gcell', gv));
      }
      wrap.appendChild(g);
      if (mode === 'hint') wrap.appendChild(ruleLine('100판은 아래로 한 칸 가면 10씩 커져요. 위 칸에 10을 더해 보세요.'));

    } else if (v.type === 'stairs') {
      var n = v.n;
      var ask = v.ask || 'both';
      var hideSmall = (ask === 'small' || ask === 'both');
      var hideBig = (ask === 'big' || ask === 'both');
      var stairs = h('div', 'stairs');
      stairs.appendChild(stairBox(hideSmall ? null : n - 1, 'small'));
      stairs.appendChild(stairBox(n, 'mid'));
      stairs.appendChild(stairBox(hideBig ? null : n + 1, 'big'));
      wrap.appendChild(stairs);
      var labs = h('div', 'stairlabs');
      labs.appendChild(h('span', '', '1 작은 수'));
      labs.appendChild(h('span', '', '가운데'));
      labs.appendChild(h('span', '', '1 큰 수'));
      wrap.appendChild(labs);
      if (mode === 'hint') {
        var line = h('div', 'nline');
        for (k = -3; k <= 3; k++) {
          var isHidden = (k === -1 && hideSmall) || (k === 1 && hideBig);
          var tk = h('div', 'tk' + (k === 0 ? ' hi' : '') + (isHidden ? ' q' : ''));
          tk.appendChild(h('b', '', isHidden ? '?' : String(n + k)));
          tk.appendChild(h('i'));
          line.appendChild(tk);
        }
        wrap.appendChild(line);
        wrap.appendChild(ruleLine('수는 오른쪽으로 갈수록 1씩 커져요. 가운데 수에서 한 칸만 움직여 보세요.'));
      }

    } else if (v.type === 'dots') {
      wrap.appendChild(mode === 'hint' ? pairsView(v.n) : ballsView(v.n));
      if (mode === 'hint') wrap.appendChild(ruleLine('둘씩 짝을 지어 보세요. 짝이 다 맞으면 짝수, 하나가 남으면 홀수예요.'));

    } else if (v.type === 'num') {
      if (mode === 'hint') {
        wrap.appendChild(pairsView(v.n));
        wrap.appendChild(ruleLine('둘씩 짝을 지어 보세요. 짝이 다 맞으면 짝수, 하나가 남으면 홀수예요.'));
      } else {
        var bn = h('div', 'bignum');
        bn.appendChild(h('b', '', v.n));
        wrap.appendChild(bn);
      }

    } else if (v.type === 'readtext') {
      var rt = h('div', 'readtext');
      rt.appendChild(h('b', '', v.text));
      wrap.appendChild(rt);
      wrap.appendChild(ruleLine('앞 두 칸이 시, 뒤 두 칸이 분이에요.'));

    } else if (v.type === 'clock') {
      if (mode === 'hint') {
        var lg = h('div', 'hintlegend');
        lg.appendChild(h('span', 'lg hh', '시'));
        lg.appendChild(h('span', 'lg mm', '분'));
        lg.appendChild(h('span', 'lgt', '파란 칸 = 시 · 노란 칸 = 분'));
        wrap.appendChild(lg);
      } else {
        wrap.appendChild(digiView(v.h, v.m, true));
      }

    } else if (v.type === 'letter') {
      var lc = h('div', 'wordcard');
      lc.appendChild(h('span', 'wc jch', v.ch));
      if (mode === 'hint') {
        var ci = consInfo(v.ch);
        if (ci) {
          lc.appendChild(h('span', 'jem', ci.emoji));
          lc.appendChild(h('span', 'jname', ci.word));
        }
      }
      wrap.appendChild(lc);

    } else if (v.type === 'sound') {
      var sc = h('div', 'wordcard');
      sc.appendChild(h('span', 'wc', v.sound));
      sc.appendChild(speakBtn('🔊 다시 듣기', 'mini wide', v.sound));
      wrap.appendChild(sc);

    } else if (v.type === 'vowel') {
      var vc = h('div', 'wordcard');
      vc.appendChild(h('span', 'wc jch', v.ch));
      wrap.appendChild(vc);

    } else if (v.type === 'emoji') {
      var ec = h('div', 'wordcard');
      ec.appendChild(h('span', 'wemoji', v.emoji));
      if (v.word) ec.appendChild(h('span', 'wc', v.word));
      wrap.appendChild(ec);

    } else if (v.type === 'combine') {
      var cb = h('div', 'combinebar');
      cb.appendChild(h('span', 'cpiece', v.c));
      cb.appendChild(h('span', 'cplus', '+'));
      cb.appendChild(h('span', 'cpiece vow', v.v));
      cb.appendChild(h('span', 'cplus', '='));
      cb.appendChild(h('span', 'cresult ask', '?'));
      wrap.appendChild(cb);
      if (mode === 'hint') {
        var c1 = consInfo(v.c), v1 = vowelInfo(v.v);
        wrap.appendChild(ruleLine('자음 ' + v.c + '은 "' + (c1 ? c1.sound : '') + '" 소리, 모음 ' + v.v + '는 "'
          + (v1 ? v1.sound : '') + '" 소리예요. 두 소리를 한 번에 이어서 읽어 보세요.'));
      }

    } else if (v.type === 'syllable') {
      var s1 = h('div', 'wordcard');
      s1.appendChild(h('span', 'wc jch', v.s));
      wrap.appendChild(s1);
      if (mode === 'hint') {
        wrap.appendChild(ruleLine('글자를 소리 내어 읽고, 첫소리(자음)와 가운뎃소리(모음)를 찾아보세요.'));
      }

    } else if (v.type === 'wordPic' || v.type === 'wordFirst') {
      var pc = h('div', 'wordcard');
      pc.appendChild(h('span', 'wemoji', v.emoji));
      wrap.appendChild(pc);

    } else if (v.type === 'wordSound') {
      var ws = h('div', 'wordcard');
      ws.appendChild(speakBtn('🔊 다시 듣기', 'mini wide', v.word));
      wrap.appendChild(ws);
    }
    return wrap;
  }

  /* ───────────────────────── 퀴즈 ───────────────────────── */
  function renderQuiz(speakQuestion) {
    var c = R.corner;
    var panel = $('panelQuiz');
    if (!c) return;
    clear(panel);
    $('panelPlay').classList.add('hidden');
    $('panelDone').classList.add('hidden');
    panel.classList.remove('hidden');

    var q = c.questions[R.qi];
    if (!q) return;

    var bar = h('div', 'qbar');
    for (var i = 0; i < c.total; i++) {
      bar.appendChild(h('i', i < R.qi ? 'on' : (i === R.qi ? 'cur' : '')));
    }
    panel.appendChild(bar);

    var card = h('div', 'card');
    var meta = h('div', 'qmeta');
    meta.appendChild(h('b', '', '문제 ' + (R.qi + 1) + ' / ' + c.total));
    meta.appendChild(h('span', 'qscore', '★ ' + R.score));
    card.appendChild(meta);

    card.appendChild(h('p', 'prompt', q.prompt));

    var vis = renderVisual(q.visual, 'q', q);
    if (vis) card.appendChild(vis);

    var box = h('div', 'choices' + (q.choices.length <= 2 ? ' one' : ''));
    q.choices.forEach(function (choice) {
      var wrong = R.wrongs.indexOf(choice) !== -1;
      var right = R.answered && choice === q.answer;
      var cls = 'choice';
      if (String(choice).length > 6) cls += ' long';
      if (wrong) cls += ' wrong';
      if (right) cls += ' right';
      var b = btn(String(choice), cls, function () {
        if (R.answered || wrong) return;
        answerChoice(choice, q);
      });
      b.setAttribute('data-choice', String(choice));
      if (wrong || R.answered) b.disabled = true;
      box.appendChild(b);
    });
    card.appendChild(box);

    var hintBtn = btn(R.hintOpen ? '💡 힌트 접기' : '💡 힌트 보기', 'hintbtn', function () {
      R.hintOpen = !R.hintOpen;
      renderQuiz(false);
    });
    card.appendChild(hintBtn);

    var hintBox = h('div', 'hintbox' + (R.hintOpen ? '' : ' hidden'));
    hintBox.appendChild(h('span', 'hinttag', '💡 힌트'));
    hintBox.appendChild(h('p', 'hinttext', q.hint));
    var hvis = renderVisual(q.visual, 'hint', q);
    if (hvis) hintBox.appendChild(hvis);
    card.appendChild(hintBox);

    if (R.answered) {
      var fb = h('div', 'fb good');
      fb.appendChild(document.createTextNode(pickPraise() + ' 정답이에요!'));
      fb.appendChild(h('span', 'explain', q.explain));
      card.appendChild(fb);
      var next = btn(R.qi === c.total - 1 ? '결과 보기 ▶' : '다음 문제 ▶', 'nextbtn', nextQuestion);
      card.appendChild(next);
    } else if (R.wrongs.length) {
      var bad = h('div', 'fb bad');
      bad.appendChild(document.createTextNode('아쉬워요! 힌트를 보고 다시 골라 보세요.'));
      card.appendChild(bad);
    }

    panel.appendChild(card);

    if (speakQuestion) speak(q.speak);
  }

  function pickPraise() {
    var list = ['최고예요!', '참 잘했어요!', '멋져요!', '딱 맞았어요!', '정말 잘했어요!'];
    return list[R.qi % list.length];
  }

  function answerChoice(choice, q) {
    if (R.answered) return;
    if (String(choice) === String(q.answer)) {
      R.answered = true;
      R.score += 1;
      R.hintOpen = true;
      saveResume(R.qi < R.corner.total - 1 ? R.qi + 1 : R.qi);
      renderQuiz(false);
      speak('정답이에요! ' + q.explain);
      return;
    }
    if (R.wrongs.indexOf(choice) === -1) R.wrongs.push(choice);
    R.hintOpen = true;
    saveResume();
    renderQuiz(false);
    speak('아쉬워요. 힌트를 보고 다시 골라 보세요.');
  }

  function nextQuestion() {
    var c = R.corner;
    if (!c || !R.answered) return;
    if (R.qi >= c.total - 1) { finishCorner(); return; }
    R.qi += 1;
    R.answered = false;
    R.wrongs = [];
    R.hintOpen = false;
    saveResume();
    renderQuiz(true);
  }

  function finishCorner() {
    var c = R.corner;
    if (!c) return;
    var ratio = c.total ? (R.score / c.total) : 0;
    var stars = ratio >= 1 ? 3 : (ratio >= 0.8 ? 2 : 1);
    var prev = state.starsByCorner[c.id] || 0;
    if (stars > prev) state.starsByCorner[c.id] = stars;
    state.done[c.id] = true;
    state.resume = null;
    R.finished = true;
    save();
    renderCornerStars();
    renderDone(stars);
    speak(stars >= 3 ? '다 맞혔어요! 별 세 개를 받았어요. 최고예요!' : '잘했어요! 별 ' + stars + '개를 받았어요.');
  }

  function renderDone(stars) {
    var c = R.corner;
    var panel = $('panelDone');
    clear(panel);
    $('panelPlay').classList.add('hidden');
    $('panelQuiz').classList.add('hidden');
    panel.classList.remove('hidden');

    var card = h('div', 'card done');
    card.appendChild(h('div', 'deco', stars >= 3 ? '🏆' : (stars === 2 ? '🎉' : '👏')));
    var row = h('div', 'done-stars');
    for (var i = 0; i < 3; i++) row.appendChild(h('span', stars > i ? 'on' : '', '★'));
    card.appendChild(row);
    card.appendChild(h('h3', '', c.no + ' ' + c.title + ' 완료!'));
    card.appendChild(h('p', 'dsub', c.total + '문제 중 ' + R.score + '문제를 맞혔어요.'));
    card.appendChild(h('p', 'dmsg', stars >= 3 ? '별 세 개를 다 모았어요!'
      : (stars === 2 ? '별 두 개! 한 번 더 하면 세 개예요.' : '끝까지 해 냈어요. 한 번 더 해 볼까요?')));

    var again = btn('🔁 다시 풀기', 'donebtn main', function () {
      R.qi = 0; R.score = 0; R.answered = false; R.wrongs = []; R.hintOpen = false; R.finished = false;
      state.done[c.id] = true;
      save();
      setTab('quiz', true);
    });
    again.setAttribute('data-action', 'again');
    card.appendChild(again);

    var play = btn('🎨 놀이로 돌아가기', 'donebtn ghost', function () { setTab('play', true); });
    play.setAttribute('data-action', 'play');
    card.appendChild(play);

    var home = btn('🏠 처음으로', 'donebtn ghost home', function () { goHome(); });
    home.setAttribute('data-action', 'home');
    card.appendChild(home);

    panel.appendChild(card);
  }

  /* ───────────────────────── 시작 ───────────────────────── */
  $('btnBack').addEventListener('click', function () { goHome(); });
  $('btnSound').addEventListener('click', function () {
    state.sound = state.sound === false;
    save();
    renderSoundBtn();
    if (state.sound !== false) speak('소리를 켰어요');
  });
  $('tabPlay').addEventListener('click', function () { setTab('play', true); });
  $('tabQuiz').addEventListener('click', function () { setTab('quiz', true); });
  $('resumeCard').addEventListener('click', function () {
    var r = state.resume;
    if (!r) return;
    openCorner(r.cornerId, { tab: 'quiz', qi: r.qi, score: r.score });
  });

  renderHome();

  /* 시험·디버깅용 손잡이 */
  window.HyeoniStudy = {
    data: D,
    KEY: KEY,
    get state() { return state; },
    get runtime() { return R; },
    get play() { return P; },
    get lastSpoken() { return lastSpoken; },
    stars: function () { return starsOf(state); },
    openCorner: openCorner,
    goHome: goHome,
    speak: speak
  };
})();

/* 유니혀니의 수학 놀이터 — 화면과 상호작용 (v9)
   · 더하기 3 + 빼기 3 + 곱하기 7 + 나누기 4 = 17단계 · 177문항
   · 원리 체험 17종 + 퀴즈 3형식(객관식 · 중간 식 빈칸 · ⚡ 암산 도전) + 내장 숫자 키패드
   · v5 추가 : 구구단 표(2~9단) & 단별 집중 연습(9문제 · 내장 키패드 · 기록 저장)
   · v6 : 6·7·8·9단 손가락 구구단(양손 SVG) 제거 — 거꾸로 짝꿍 격자와 도트 힌트로만 설명
   · v7 : 단별 연습에서 답이 맞으면 '확인' 없이 바로 정답 처리 후 약 0.5초 뒤 다음 문제로 자동 넘김
   · v8 : 첫 화면·단계 목록·원리 체험을 9살 눈높이로 단순화(핵심 1~2줄 + 큰 그림),
          원리 체험마다 '🎬 이 원리 영상으로 쉽게 보기' 접이식 영상(youtube-nocookie embed) 추가
   · 빈칸 채점은 고정 배열 비교가 아니라 '수학적 동치' 검사(validateBlanks)입니다.
     아이가 다른 순서로 갈라도 식이 참이면 정답으로 인정합니다.
   · 오답이면 풀이(explain)를 보여주지 않고 힌트(그림)만 노출합니다.
   · v9 : 포도 동화 스토리·모험판
          · 4개 월드(🌈 더하기 나라 → 🏝️ 빼기 섬 → ⛰️ 곱하기 산 → 🌊 나누기 바다)의 입장·응원 말풍선·클리어 대사
          · 유니/혀니 프로필을 localStorage['uni_math_state_v2'].profiles.yuni / .hyeoni 로 완전히 분리
          · 매 터치마다 현재 월드·유닛·문제 번호·별을 adventure 에 즉시 저장 → '▶ 이어서 모험하기'
   · 별/이어하기/게임 기록 저장(localStorage: uni_math_state_v2, v8 이하 v1 저장값은 유니 프로필로 이어 받음)
   · 구구단 연습 기록은 같은 키의 gugudan 필드에 따로 저장한다(별 17개 계산과 섞이지 않음).
   · ../gate.js(기기 승인) · ../pwa-install.js(설치 배너)가 없어도 그대로 동작합니다. */
/* 유니혀니의 수학 놀이터 — 화면과 상호작용 (v10)
   · 더하기 3 + 빼기 3 + 곱하기 7 + 나누기 4 = 17유닛 · 177문항
   · v10 (UI/UX 개편) : 화면 계층을 4단계로 재편했습니다.
       1) 홈 — 캐릭터 알약(👧 유니 / 👦 혀니) + 총 별 · 초대형 CTA '🚀 오늘의 모험 이어하기!'
               · 4대 연산 타일 2×2 (큰 이모지 + 짧은 이름 + 굵은 진행률 바 1/3)
       2) 보물지도 — 굽이치는 점선 길 위에 둥근 스테이지 노드(큰 번호 · 별 3칸 · 2~4단어 제목)를 지그재그 배치.
               잠금(Lock) 없이 모든 노드를 자유롭게 탭할 수 있고, 완료 노드는 별이 채워지며
               지금 할 차례인 노드만 펄스로 강조합니다. 노드 탭 → 바텀시트 [📖 원리 보기] [✏️ 문제 풀기] [🎬 영상 보기].
       3) 학습·퀴즈 — 상단 진행률 바 + 연속 콤보(3·5·10 보너스, 끊기면 부드럽게 리셋) · 40px+ 숫자 블록
               정답: 짧은 콘페티 + 별 획득 애니메이션 + 경쾌한 효과음 / 오답: 벌점 없이 캐릭터 말풍선 힌트 + SVG 그림 힌트
               세션 종료: 별(1~3)·콤보 요약 → [다시 하기] / [다음 유닛]
       4) 하단 고정 네비게이션 4탭 (64px) — 🏠 홈 / ✖️ 구구단 / 🎮 게임 / 🎬 영상(28편 썸네일 그리드)
   · v9까지 그대로 지킨 것
       · data.js 17유닛 177문항 · 원리 체험 17종 · 원리 영상 28편(youtube-nocookie embed)
       · 구구단 표(2~9단) & 단별 연습 — 정답이면 확인 없이 자동 다음 문제(guguArmAdvance)
       · 손가락 구구단은 계속 없음(6·7·8·9단은 거꾸로 짝꿍 격자·도트 힌트로만)
       · 빈칸 식 채우기 + 수학적 동치 검사(validateBlanks) + 내장 숫자 키패드(maxLenFor 완화)
       · 유니/혀니 분리 저장(uni_math_state_v2) · 매 터치 이어하기(adventure)
   · ../gate.js(기기 승인) · ../pwa-install.js(설치 배너)가 없어도 그대로 동작합니다. */

(function () {
  'use strict';

  var D = window.MATH_DATA;
  if (!D || !D.steps || !D.steps.length) return;

  var KEY = 'uni_math_state_v2';          /* v9 : 유니·혀니 프로필 분리 저장 */
  var OLD_KEY = 'uni_math_state_v1';      /* v1~v8 저장값(유니 프로필로 이어 받기) */
  var PROFILE_IDS = ['yuni', 'hyeoni'];
  var PROFILE_INFO = {
    yuni: { id: 'yuni', name: '유니', emoji: '🌞', note: '가윤' },
    hyeoni: { id: 'hyeoni', name: '혀니', emoji: '🌱', note: '강현' }
  };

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
  /* 숫자를 읽었을 때의 받침에 맞춘 조사 (2·4·5·9는 모음으로 끝남) */
  function lastD(n) { return Math.abs(Number(n)) % 10; }
  function josa(n, kind) {
    var v = (lastD(n) === 2 || lastD(n) === 4 || lastD(n) === 5 || lastD(n) === 9);
    if (kind === 'eul') return v ? '를' : '을';
    if (kind === 'i') return v ? '가' : '이';
    if (kind === 'gwa') return v ? '와' : '과';
    if (kind === 'ro') return v ? '로' : '으로';
    return '';
  }
  function J(n, kind) { return String(n) + josa(n, kind); }
  function cop(n) { return (lastD(n) === 2 || lastD(n) === 4 || lastD(n) === 5 || lastD(n) === 9) ? '예요' : '이에요'; }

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
      balloon: { best: { add: 0, sub: 0, mul: 0, div: 0, mix: 0 }, plays: 0, lastScore: 0, lastStars: 0 },
      match: { bestMoves: 0, bestTime: 0, plays: 0 }
    };
  }
  function blankGugudan() {
    return { plays: 0, stars: 0, correct: 0, total: 0, best: {}, lastStars: 0, lastMode: '' };
  }
  function blankState() {
    return {
      v: 1, stars: 0, done: {}, starsByStep: {}, resume: null, updatedAt: 0,
      world: 'add', adventure: null, cleared: {},
      games: blankGames(), gugudan: blankGugudan()
    };
  }

  /* ── 프로필 하나(유니 또는 혀니)의 저장값을 읽어 안전한 모양으로 다듬는다 ── */
  function sanitizeProfile(p) {
    var s = blankState();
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
          ['add', 'sub', 'mul', 'div', 'mix'].forEach(function (k) {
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

    /* 구구단 표·단별 연습 기록 — v1~v4 저장값에는 없으므로 없으면 기본값 그대로 둔다. */
    if (p.gugudan && typeof p.gugudan === 'object') {
      var gu = p.gugudan;
      s.gugudan.plays = Math.min(9999, Math.max(0, Math.floor(Number(gu.plays) || 0)));
      s.gugudan.stars = Math.min(9999, Math.max(0, Math.floor(Number(gu.stars) || 0)));
      s.gugudan.correct = Math.min(99999, Math.max(0, Math.floor(Number(gu.correct) || 0)));
      s.gugudan.total = Math.min(99999, Math.max(0, Math.floor(Number(gu.total) || 0)));
      s.gugudan.lastStars = Math.max(0, Math.min(3, Math.floor(Number(gu.lastStars) || 0)));
      s.gugudan.lastMode = /^([2-9]|random)$/.test(String(gu.lastMode)) ? String(gu.lastMode) : '';
      if (gu.best && typeof gu.best === 'object') {
        for (var gk in gu.best) {
          if (!/^([2-9]|random)$/.test(gk)) continue;
          var gv = Math.floor(Number(gu.best[gk]) || 0);
          if (gv > 0) s.gugudan.best[gk] = Math.min(9, gv);
        }
      }
    }

    /* v9 : 마지막으로 보던 월드 · 완주한 월드 · 멈춘 모험 위치
       (예전 data.js가 캐시에 남아 D.worldsById 가 없어도 그대로 동작하게 둔다) */
    var WB = D.worldsById || {};
    var w = String(p.world || '');
    if (WB[w]) s.world = w;
    if (p.cleared && typeof p.cleared === 'object') {
      for (var cw in p.cleared) { if (WB[cw] && p.cleared[cw]) s.cleared[cw] = true; }
    }
    var ad = p.adventure;
    if (ad && typeof ad === 'object') {
      var stAd = (ad.stepId && D.stepsById[ad.stepId]) ? D.stepsById[ad.stepId] : null;
      var wi = String(ad.world || (stAd ? stAd.mode : ''));
      if (!WB[wi]) wi = stAd ? stAd.mode : 'add';
      var qlen = stAd ? stAd.questions.length : 1;
      var aqi = Math.floor(Number(ad.qi) || 0);
      if (!isFinite(aqi) || aqi < 0) aqi = 0;
      if (aqi > qlen - 1) aqi = qlen - 1;
      s.adventure = {
        world: wi,
        stepId: stAd ? stAd.id : null,
        no: stAd ? stAd.no : 0,
        qi: aqi,
        tab: ad.tab === 'quiz' ? 'quiz' : 'principle',
        score: Math.max(0, Math.floor(Number(ad.score) || 0)),
        stars: Math.max(0, Math.floor(Number(ad.stars) || s.stars)),
        updatedAt: Number(ad.updatedAt) || 0
      };
      if (s.adventure.stepId && s.done[s.adventure.stepId]) s.adventure = null;
      if (s.adventure) s.world = s.adventure.world;
    }
    return s;
  }

  function readRaw(key) {
    try { return window.localStorage ? window.localStorage.getItem(key) : null; } catch (e) { return null; }
  }
  function parseRaw(raw) {
    if (!raw) return null;
    try {
      var p = JSON.parse(raw);
      return (p && typeof p === 'object') ? p : null;
    } catch (e) { return null; }
  }

  /* ── 저장 뿌리 ──────────────────────────────────────────────
     { v:2, active:'yuni'|'hyeoni', profiles:{ yuni:{...}, hyeoni:{...} } }
     프로필 안쪽 모양은 v1과 같아서 v1~v8 저장값을 그대로 이어 받을 수 있다. */
  function loadRoot() {
    var root = { v: 2, active: 'yuni', profiles: {}, updatedAt: 0, migrated: '' };
    var p = parseRaw(readRaw(KEY));
    var legacy = null;

    if (p && p.profiles && typeof p.profiles === 'object') {
      for (var i = 0; i < PROFILE_IDS.length; i++) {
        var id = PROFILE_IDS[i];
        root.profiles[id] = sanitizeProfile(p.profiles[id]);
      }
      root.active = PROFILE_IDS.indexOf(String(p.active)) >= 0 ? String(p.active) : 'yuni';
      if (typeof p.updatedAt === 'number') root.updatedAt = p.updatedAt;
    } else if (p && (p.done || p.starsByStep || p.resume || p.stars || p.games || p.gugudan)) {
      legacy = p;                                   /* v1~v8 저장값 → 유니 프로필 */
    } else {
      legacy = parseRaw(readRaw(OLD_KEY));          /* v2 키가 비어 있으면 예전 키도 살핀다 */
    }

    for (var j = 0; j < PROFILE_IDS.length; j++) {
      if (!root.profiles[PROFILE_IDS[j]]) root.profiles[PROFILE_IDS[j]] = blankState();
    }
    if (legacy) {
      root.profiles.yuni = sanitizeProfile(legacy);
      root.active = 'yuni';
      root.migrated = 'v1';
    }
    return root;
  }

  var ROOT = loadRoot();
  var activeProfile = ROOT.active;
  var state = ROOT.profiles[activeProfile] || blankState();
  var migratedFrom = ROOT.migrated || '';

  function saveState() {
    state.updatedAt = Date.now();
    ROOT.v = 2;
    ROOT.active = activeProfile;
    ROOT.profiles[activeProfile] = state;
    ROOT.updatedAt = state.updatedAt;
    try {
      if (window.localStorage) window.localStorage.setItem(KEY, JSON.stringify(ROOT));
    } catch (e) { /* 저장 공간이 막혀 있어도 앱은 계속 동작 */ }
  }

  function profileStars(id) {
    var p = ROOT.profiles[id];
    return p ? Math.max(0, Math.floor(Number(p.stars) || 0)) : 0;
  }

  /* 유니 ↔ 혀니 : 지금까지의 진행을 각자 저장해 두고, 고른 프로필의 상태로 갈아탄다. */
  function switchProfile(id) {
    id = String(id);
    if (PROFILE_IDS.indexOf(id) < 0 || id === activeProfile) return activeProfile;
    ROOT.profiles[activeProfile] = state;
    activeProfile = id;
    if (!ROOT.profiles[id]) ROOT.profiles[id] = blankState();
    state = ROOT.profiles[id];
    ROOT.active = id;
    view.stepId = null;
    view.tab = 'principle';
    closeSheet();
    if (D.worldsById && D.worldsById[state.world]) view.filter = state.world;
    quiz = null;
    saveState();
    setScreen('home');
    return activeProfile;
  }

  if (migratedFrom) saveState();

  /* ───────────── 화면 상태 ───────────── */
  /* ───────────── 화면 상태 (v10 : 홈 · 보물지도 · 학습 · 게임 · 영상 · 구구단) ───────────── */
  var view = {
    screen: 'home', stepId: null, tab: 'principle',
    filter: (D.worldsById && D.worldsById[state.world]) ? state.world : 'add',
    gtab: 'table', videoStep: null, sheetStep: null
  };
  var quiz = null;                 /* { qi, score, tries, records, locked, combo, bestCombo, bonus } */
  var principleState = {};         /* 단계별 체험기 조절값 기억 */
  var GAME = null;
  var GUGU = { dan: 2, cell: 0, mode: '2', drill: null, advance: null };
  var GUGU_ADVANCE_MS = 520;   /* 정답을 맞힌 뒤 자동으로 다음 문제로 넘어가기까지 */
  var SCREENS = ['home', 'map', 'stage', 'game', 'video', 'gugu'];
  var COMBO_BONUS_AT = [3, 5, 10];   /* 별 보너스를 주는 콤보 수 */

  function setScreen(name) {
    view.screen = name;
    document.body.classList.toggle('in-stage', name === 'map' || name === 'stage');
    document.body.classList.toggle('no-nav', name === 'stage');   /* 학습·퀴즈에서는 네비바를 접어 오답 방지 */
    for (var i = 0; i < SCREENS.length; i++) {
      var key = SCREENS[i];
      var el = $('screen' + key.charAt(0).toUpperCase() + key.slice(1));
      if (el) el.classList.toggle('hidden', key !== name);
    }
    renderNav(name);
    if (name === 'home') renderHome();
    if (name === 'map') renderMap();
    if (name === 'game') renderGameList();
    if (name === 'video') renderVideoList();
    if (name === 'gugu') renderGugu();
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  /* 하단 4탭 : 지금 화면만 켜고 나머지는 접는다 */
  function renderNav(name) {
    var nav = $('bottomNav');
    if (!nav) return;
    var btns = nav.querySelectorAll('.nav-btn');
    for (var i = 0; i < btns.length; i++) {
      var k = btns[i].getAttribute('data-nav');
      var on = (k === name);
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-current', on ? 'page' : 'false');
    }
  }

  function stepStar(id) { return state.starsByStep[id] ? 1 : 0; }

  /* ───────────── 포도 스토리 (v9) ───────────── */
  function worldById(id) { return (D.worldsById && D.worldsById[id]) ? D.worldsById[id] : null; }
  function worldOfStep(st) { return (st && worldById(st.world || st.mode)) ? worldById(st.world || st.mode) : null; }
  function me() { return PROFILE_INFO[activeProfile] || PROFILE_INFO.yuni; }
  function pickLine(list, n) {
    if (!list || !list.length) return '';
    var i = Math.abs(Math.floor(Number(n) || 0)) % list.length;
    return String(list[i]);
  }
  /* kind : enter(입장) · cheer(응원) · praise(정답) · oops(틀림) · clear(월드 클리어) */
  function charLine(world, kind, n) {
    if (!world) return '';
    var who = activeProfile === 'hyeoni' ? 'hyeoni' : 'yuni';
    var cheers = (world.cheer && world.cheer[who]) ? world.cheer[who] : [world[who] || ''];
    if (kind === 'clear') return world.clear || '';
    if (kind === 'praise') return '🎉 정답이에요! ' + pickLine(cheers, n + 1);
    if (kind === 'oops') return '괜찮아요, ' + me().name + '가 같이 힌트를 봐요. ' + pickLine(cheers, n + 2);
    if (kind === 'cheer') return pickLine(cheers, n);
    return pickLine(cheers, 0);                    /* enter : 스토리 원문 그대로 */
  }
  function isWorldDone(worldId) {
    var list = (D.stepsByWorld && D.stepsByWorld[worldId]) ? D.stepsByWorld[worldId] : [];
    if (!list.length) return false;
    for (var i = 0; i < list.length; i++) { if (!state.done[list[i].id]) return false; }
    return true;
  }
  function worldUnits(worldId) {
    var out = [];
    if (!D.stepsByWorld) return out;
    var list = D.stepsByWorld[worldId] || [];
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  }

  /* 단계 화면 위쪽 응원 말풍선 — 탭·문제를 옮길 때마다 그 월드의 캐릭터가 말을 건다. */
  function renderStageStory(kind, n) {
    var el = $('stageStory');
    if (!el) return;
    var st = D.stepsById[view.stepId];
    var w = worldOfStep(st);
    if (!w) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.classList.remove('hidden');
    el.innerHTML = '';
    var bub = h('div', 'bubble s');
    bub.setAttribute('data-world', w.id);
    bub.setAttribute('data-kind', kind || 'enter');
    bub.appendChild(h('span', 'bwho', me().emoji + ' ' + me().name));
    bub.appendChild(h('span', 'btx', charLine(w, kind || 'enter', n || 0)));
    el.appendChild(bub);
  }

  /* ───────────── 첫 화면 (v10) ───────────── */
  var OP_EMOJI = { add: '🌈', sub: '🏝️', mul: '⛰️', div: '🌊' };
  var OP_NAME = { add: '더하기', sub: '빼기', mul: '곱하기', div: '나누기' };
  /* 보물지도 노드에 쓰는 2~4단어 짧은 제목 (긴 유닛 제목은 노드에 넘침) */
  var STEP_SHORT = {
    add1: '10 가르기', add2: '10 만들기', add3: '큰 수 더하기',
    sub1: '10에서 빼기', sub2: '빼기 비법', sub3: '큰 수 암산',
    mul1: '묶음 원리', mul2: '5단 마스터', mul3: '2·10단', mul4: '6~9단',
    mul5: '두 자리×한', mul6: '두 자리×두', mul7: '큰 수 곱하기',
    div1: '똑같이 나누기', div2: '곱셈 짝꿍', div3: '나머지', div4: '두 자리÷한'
  };
  function stepShort(st) {
    if (!st) return '';
    return STEP_SHORT[st.id] || String(st.title || '').replace(' 놀이터', '');
  }
  function modeName(mode) { var w = worldById(mode); return w ? w.name : (OP_NAME[mode] || String(mode)); }
  function modeEmoji(mode) { var w = worldById(mode); return w ? w.emoji : (OP_EMOJI[mode] || '🧮'); }
  function modeUnits(mode) { return worldUnits(mode); }
  function modeDone(mode) {
    var list = modeUnits(mode), n = 0;
    for (var i = 0; i < list.length; i++) { if (state.done[list[i].id]) n++; }
    return n;
  }

  /* 지금 추천하는 유닛 — 멈춘 모험이 있으면 그 자리에서, 없으면 아직 안 한 첫 유닛 */
  function recommend() {
    var ad = state.adventure;
    if (ad && ad.stepId && D.stepsById[ad.stepId] && !state.done[ad.stepId]) {
      return { step: D.stepsById[ad.stepId], qi: ad.qi, tab: ad.tab === 'quiz' ? 'quiz' : 'principle', resume: true };
    }
    var r = state.resume;
    if (r && r.stepId && D.stepsById[r.stepId] && !state.done[r.stepId]) {
      return { step: D.stepsById[r.stepId], qi: r.qi, tab: r.tab === 'quiz' ? 'quiz' : 'principle', resume: true };
    }
    for (var i = 0; i < D.steps.length; i++) {
      if (!state.done[D.steps[i].id]) return { step: D.steps[i], qi: 0, tab: 'principle', resume: false };
    }
    return { step: D.steps[0], qi: 0, tab: 'principle', resume: false, allDone: true };
  }

  function renderHome() {
    if ($('starCount')) $('starCount').textContent = String(state.stars);
    if ($('footStars')) $('footStars').textContent = String(state.stars);
    renderWho();
    renderHello();
    renderCta();
    renderTiles();
    renderNav('home');
  }

  /* 누구의 모험인가요 — 👧 유니 / 👦 혀니 (진행은 각자 따로 저장) */
  function renderWho() {
    var box = $('whoRow');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < PROFILE_IDS.length; i++) {
      (function (id) {
        var info = PROFILE_INFO[id] || { name: id, emoji: '🙂' };
        var on = id === activeProfile;
        var b = mkBtn('', 'who-btn' + (on ? ' on' : ''), function () {
          if (id === activeProfile) return;
          sfx('tap');
          switchProfile(id);
        });
        b.setAttribute('data-profile', id);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', info.name + ' 모험 (' + profileStars(id) + '별)');
        b.appendChild(h('span', 'wi', id === 'hyeoni' ? '👦' : '👧'));
        b.appendChild(h('span', 'wn', info.name));
        box.appendChild(b);
      })(PROFILE_IDS[i]);
    }
  }

  /* 인사·상태 한 줄 */
  function renderHello() {
    var el = $('helloLine');
    if (!el) return;
    var left = D.steps.length - state.stars;
    el.textContent = left > 0
      ? '안녕, ' + me().name + '! 별 ' + state.stars + '개 모았어요 · ' + left + '개 남았어요'
      : '안녕, ' + me().name + '! 별 17개를 모두 모았어요 🎉';
  }

  /* 초대형 CTA : 지금 추천 유닛을 그대로 알려 주고 바로 시작 */
  function renderCta() {
    var btn = $('ctaAdventure');
    if (!btn) return;
    var r = recommend();
    var st = r.step;
    if (!st) return;
    var w = worldOfStep(st);
    btn.setAttribute('data-step', st.id);
    btn.setAttribute('data-qi', String(r.qi || 0));
    btn.setAttribute('data-tab', r.tab || 'principle');
    btn.setAttribute('data-resume', r.resume ? '1' : '0');
    btn.setAttribute('aria-label', '오늘의 모험 이어하기 · ' + st.no + '유닛 ' + st.title);
    var sub = $('ctaSub');
    if (!sub) return;
    var where = (w ? w.emoji + ' ' + w.name + ' · ' : '') + st.no + '유닛 ' + stepShort(st);
    if (r.resume) {
      var len = st.questions.length;
      sub.textContent = where + ' · ' + (r.tab === 'quiz'
        ? '문제 ' + Math.min((r.qi || 0) + 1, len) + '/' + len + '부터'
        : '원리부터 이어서');
    } else {
      sub.textContent = where + (r.allDone ? ' · 복습으로 다시!' : '부터 시작!');
    }
  }

  /* 4대 연산 큰 아이콘 타일 2×2 — 이모지 + 짧은 이름 + 굵은 진행률 바만 */
  function renderTiles() {
    var box = $('opTiles');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < D.modes.length; i++) {
      (function (m) {
        var units = modeUnits(m.id), doneN = modeDone(m.id);
        var total = units.length;
        var pct = total ? Math.round((doneN / total) * 100) : 0;
        var clear = total > 0 && doneN === total;
        var b = mkBtn('', 'tile ' + m.id + (clear ? ' is-clear' : ''), function () {
          sfx('tap'); vibrate(10);
          openArea(m.id);
        });
        b.setAttribute('data-mode', m.id);
        b.setAttribute('aria-label', modeName(m.id) + ' · 유닛 ' + doneN + '/' + total + ' 완료');
        b.appendChild(h('span', 'temoji', modeEmoji(m.id)));
        b.appendChild(h('span', 'tname', OP_NAME[m.id] || String(m.title).replace(' 놀이터', '')));
        var bar = h('span', 'tbar');
        var fill = h('i');
        fill.style.width = pct + '%';
        bar.appendChild(fill);
        b.appendChild(bar);
        var cnt = h('span', 'tcount');
        cnt.appendChild(h('b', '', doneN + '/' + total));
        cnt.appendChild(h('span', '', clear ? '완주 🌟' : pct + '%'));
        b.appendChild(cnt);
        box.appendChild(b);
      })(D.modes[i]);
    }
  }

  /* 연산 타일 → 그 영역의 보물지도 */
  function openArea(mode) {
    var m = String(mode || '');
    if (!D.worldsById || !D.worldsById[m]) return;
    view.filter = m;
    view.videoStep = null;
    state.world = m;
    saveState();
    setScreen('map');
  }

  /* ───────────── 보물지도 (지그재그 스테이지 맵 · 잠금 없음) ───────────── */
  function renderMap() {
    var mode = view.filter;
    if (!D.worldsById || !D.worldsById[mode]) mode = (D.modes[0] || {}).id || 'add';
    view.filter = mode;
    var w = worldById(mode);
    var units = modeUnits(mode);
    var doneN = modeDone(mode);
    if ($('mapTitle')) $('mapTitle').textContent = (w ? w.emoji + ' ' + w.name : OP_NAME[mode]) + ' 보물지도';
    if ($('mapSub')) {
      $('mapSub').textContent = '유닛 ' + doneN + '/' + units.length +
        (state.cleared[mode] ? ' · 완주 🌟' : ' · 어느 유닛이든 바로 열 수 있어요');
    }
    if ($('mapStar')) $('mapStar').textContent = String(state.stars);
    if ($('mapIntro')) $('mapIntro').textContent = (w && w.intro) ? w.intro : '굽이치는 점선 길을 따라 한 칸씩!';

    var box = $('stageMap');
    if (!box) return;
    box.innerHTML = '';
    var nowId = currentNodeId(mode);
    for (var i = 0; i < units.length; i++) {
      (function (st, idx) {
        if (idx > 0) {
          /* 노드 사이를 잇는 굽이치는 점선 길 (왼→오, 오→왼 번갈아) */
          var link = h('div', 'map-link');
          var toRight = (idx % 2 === 1);
          link.innerHTML = '<svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">' +
            '<path d="' + (toRight ? 'M24,0 C24,22 76,20 76,42' : 'M76,0 C76,22 24,20 24,42') + '"/></svg>';
          box.appendChild(link);
        }
        var row = h('div', 'map-row ' + (idx % 2 === 0 ? 'left' : 'right'));
        var done = !!state.done[st.id];
        var isNow = (st.id === nowId);
        var nd = h('button', 'node ' + st.mode + (done ? ' is-done' : '') + (isNow ? ' is-now' : ''));
        nd.type = 'button';
        nd.setAttribute('data-step', st.id);
        nd.setAttribute('data-done', done ? '1' : '0');
        nd.setAttribute('aria-label', st.no + '유닛 ' + st.title + (done ? ' 완료' : '') + (isNow ? ' · 지금 할 차례' : ''));
        nd.appendChild(h('span', 'nemo', st.emoji || modeEmoji(st.mode)));
        nd.appendChild(h('span', 'nno', String(st.no)));
        var stars = h('span', 'nstar');
        stars.appendChild(h('span', done ? 'on' : '', done ? '★' : '☆'));
        stars.appendChild(h('span', '', '☆'));
        stars.appendChild(h('span', '', '☆'));
        nd.appendChild(stars);
        nd.appendChild(h('span', 'nname', stepShort(st)));
        nd.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          sfx('tap');
          openSheet(st.id);
        });
        row.appendChild(nd);
        box.appendChild(row);
      })(units[i], i);
    }

    /* 지금 할 차례인 노드가 화면 가운데 오도록 자연스럽게 스크롤 */
    var cur = box.querySelector('.node.is-now');
    if (cur && cur.scrollIntoView) {
      try { cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 미지원 환경 */ }
    }
  }

  /* 이 영역에서 '지금 할 차례'인 유닛
     · 추천 유닛이 이 영역에 있으면 그것
     · 아니면 이 영역에서 마지막으로 끝낸 유닛의 다음 칸 (없으면 첫 미완료, 다 했으면 마지막) */
  function currentNodeId(mode) {
    var units = modeUnits(mode), i, lastDone = -1;
    var r = recommend();
    if (r.step && (r.step.world || r.step.mode) === mode) return r.step.id;
    for (i = 0; i < units.length; i++) { if (state.done[units[i].id]) lastDone = i; }
    for (i = lastDone + 1; i < units.length; i++) { if (!state.done[units[i].id]) return units[i].id; }
    for (i = 0; i < units.length; i++) { if (!state.done[units[i].id]) return units[i].id; }
    return units.length ? units[units.length - 1].id : null;
  }

  /* ── 노드 탭 → 바텀시트 (원리 / 문제 / 영상) ── */
  var sheetStepId = null;
  function openSheet(id) {
    var st = D.stepsById[id];
    if (!st) return;
    sheetStepId = id;
    view.sheetStep = id;
    var w = worldOfStep(st);
    if ($('sheetTitle')) $('sheetTitle').textContent = st.emoji + ' ' + st.no + '유닛 · ' + st.title;
    if ($('sheetSub')) $('sheetSub').textContent = (w ? w.emoji + ' ' + w.name + ' · ' : '') + st.sub;
    if ($('sheetStars')) $('sheetStars').textContent = (state.done[st.id] ? '★' : '☆') + '☆☆';
    if ($('sheetQuizSub')) $('sheetQuizSub').textContent = st.questions.length + '문제';
    if ($('sheetVideoSub')) {
      var vn = (st.videos || []).length;
      $('sheetVideoSub').textContent = vn ? vn + '편 원리 영상' : '이 유닛 영상 없음';
    }
    var btns = [['sheetPrinciple', 'principle'], ['sheetQuiz', 'quiz'], ['sheetVideo', 'video']];
    for (var i = 0; i < btns.length; i++) {
      var el = $(btns[i][0]);
      if (el) el.setAttribute('data-step', id);
    }
    var scrim = $('sheetScrim'), sheet = $('nodeSheet');
    if (scrim) scrim.classList.remove('hidden');
    if (sheet) { sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); }
    document.body.classList.add('sheet-open');
  }
  function closeSheet() {
    var scrim = $('sheetScrim'), sheet = $('nodeSheet');
    if (scrim) scrim.classList.add('hidden');
    if (sheet) { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('sheet-open');
  }
  function isSheetOpen() {
    var sheet = $('nodeSheet');
    return !!sheet && sheet.classList.contains('open');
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
    quiz = blankQuiz();
    quiz.qi = resumeData ? Math.min(resumeData.qi, st.questions.length - 1) : 0;
    quiz.score = resumeData ? resumeData.score : 0;
    renderStage();
    setScreen('stage');
  }

  function renderStage() {
    var st = D.stepsById[view.stepId];
    $('stageTitle').textContent = st.emoji + ' ' + st.no + '. ' + st.title;
    var wd = worldOfStep(st);
    $('stageSub').textContent = (wd ? wd.emoji + ' ' + wd.name + ' · ' : '') + st.sub;
    $('stageStar').textContent = String(stepStar(st.id));
    $('tabQuiz').textContent = '✏️ 문제 풀기';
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
      renderStageStory('enter');
    } else {
      renderQuiz(st);
    }
    rememberProgress();
  }

  function rememberProgress() {
    var st = D.stepsById[view.stepId];
    if (!st) return;
    var qiNow = quiz ? Math.max(0, Math.floor(Number(quiz.qi) || 0)) : 0;
    var scoreNow = quiz ? Math.max(0, Math.floor(Number(quiz.score) || 0)) : 0;
    var now = Date.now();
    /* 매 터치마다 : 지금 있는 월드 · 유닛 · 문제 번호 · 별을 바로 적어 둔다. */
    state.world = st.mode;
    if (state.done[st.id] && qiNow === 0 && scoreNow === 0) {
      state.resume = null;
      state.adventure = null;
      saveState();
      return;
    }
    state.adventure = {
      world: st.mode, stepId: st.id, no: st.no, qi: qiNow, tab: view.tab,
      score: scoreNow, stars: state.stars, updatedAt: now
    };
    state.resume = {
      mode: st.mode,
      stepId: st.id,
      tab: view.tab,
      qi: qiNow,
      score: scoreNow,
      updatedAt: now
    };
    saveState();
  }

  /* ───────────── 원리 체험기 공통 틀 ─────────────
     v8 : '이렇게 해요' 목록을 없애고 핵심 1~2줄(tip)만 먼저 보여 준 뒤
          큰 그림/블록 체험을 바로 붙인다. 맨 아래에는 그 원리의 영상을 접어 둔다. */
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
      card.appendChild(h('p', 'plead', step.tip || step.intro));
      build(card, s, draw);
      renderLessonVideos(step, card);
      box.appendChild(card);
    }
    draw();
  }

  /* ───────────── 원리 체험 안의 영상(접이식·누르면 그 자리에서 재생) ───────────── */
  function videoById(id) {
    var list = D.videos || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return null;
  }

  function embedUrl(id, autoplay) {
    return 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1' + (autoplay ? '&autoplay=1' : '');
  }

  function playLessonVideo(cardBox, v) {
    cardBox.innerHTML = '';
    cardBox.className = 'lvcard playing';
    cardBox.setAttribute('data-playing', v.id);
    var frame = h('div', 'lvframe');
    var ifr = document.createElement('iframe');
    ifr.setAttribute('src', embedUrl(v.id, true));
    ifr.setAttribute('title', v.title || '원리 영상');
    ifr.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    ifr.setAttribute('allowfullscreen', '');
    frame.appendChild(ifr);
    cardBox.appendChild(frame);
    var a = document.createElement('a');
    a.className = 'lvopen';
    a.href = 'https://www.youtube.com/watch?v=' + v.id;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = '유튜브 앱에서 보기';
    cardBox.appendChild(a);
  }

  function lessonVideoCard(id) {
    var v = videoById(id) || { id: id, title: '원리 영상', channel: '', level: '' };
    var box = h('div', 'lvcard');
    box.setAttribute('data-video', id);

    var thumbWrap = h('span', 'lvthumbwrap');
    var img = document.createElement('img');
    img.className = 'lvthumb';
    img.loading = 'lazy';
    img.alt = '';
    img.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
    thumbWrap.appendChild(img);
    thumbWrap.appendChild(h('span', 'lvplay', '▶'));
    box.appendChild(thumbWrap);

    var info = h('span', 'lvinfo');
    info.appendChild(h('b', '', v.title));
    info.appendChild(h('span', 'lvsub', (v.channel || '') + (v.level ? ' · ' + v.level : '')));
    box.appendChild(info);

    var btn = mkBtn('▶ 보기', 'lvgo', function () { playLessonVideo(box, v); });
    btn.setAttribute('aria-label', v.title + ' 영상 재생');
    box.appendChild(btn);
    return box;
  }

  function renderLessonVideos(step, card) {
    var ids = step.videos || [];
    if (!ids.length) return;
    var det = document.createElement('details');
    det.className = 'lvid';
    det.setAttribute('data-step', step.id);
    var sum = document.createElement('summary');
    sum.className = 'lvid-sum';
    sum.textContent = '🎬 이 원리 영상으로 쉽게 보기';
    det.appendChild(sum);
    var body = h('div', 'lvid-body');
    for (var i = 0; i < ids.length; i++) body.appendChild(lessonVideoCard(ids[i]));
    det.appendChild(body);
    card.appendChild(det);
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

  /* ───────────── 12. 10 가르기·모으기 (더하기 1) ───────────── */
  function renderTenSplit(step, box) {
    widget(step, box, { a: 3, hide: false }, function (card, s, draw) {
      var b = 10 - s.a;
      var vis = h('div', 'pvisual');
      var frame = h('div', 'tenframe');
      for (var i = 0; i < 10; i++) {
        if (i < s.a) frame.appendChild(h('i', 'a'));
        else if (s.hide) frame.appendChild(h('i', 'q', '?'));
        else frame.appendChild(h('i', 'b'));
      }
      vis.appendChild(frame);
      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', String(s.a)));
      eq.appendChild(h('span', 'op', '+'));
      eq.appendChild(h('span', s.hide ? 'purple' : 'blue', s.hide ? '?' : String(b)));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'res', '10'));
      vis.appendChild(eq);
      vis.appendChild(h('div', 'msg' + (s.hide ? ' wait' : ''),
        s.hide ? '가려진 쪽은 몇 개일까요? 짝꿍을 생각해 보세요' : s.a + '과 ' + b + '를 모으면 10이에요'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(numline('앞 수', s.a, function (v) { s.a = v; }, 1, 9, draw));
      ctrl.appendChild(mkBtn(s.hide ? '👀 다시 보기' : '🙈 짝꿍 가리기', 'mini primary', function () {
        s.hide = !s.hide; draw();
      }));
      card.appendChild(ctrl);

      var chips = h('div', 'pctrl');
      for (var k = 1; k <= 9; k++) {
        (function (v) {
          chips.appendChild(chip(String(v), s.a === v, function () { s.a = v; draw(); }));
        })(k);
      }
      card.appendChild(chips);
    });
  }

  /* ───────────── 13. 10 만들기 덧셈 (더하기 2) ───────────── */
  var MAKETEN_PRESETS = [[17, 8], [24, 9], [38, 7], [46, 8], [55, 6], [67, 5], [29, 7], [58, 9]];
  function renderMakeTen(step, box) {
    widget(step, box, { p: 0, a: 17, b: 8, open: false }, function (card, s, draw) {
      var need = 10 - (s.a % 10);
      if (s.b < need) s.b = need;
      var rest = s.b - need, ten = s.a + need, ans = s.a + s.b;

      var vis = h('div', 'pvisual');
      var bars = h('div', 'bar2');
      var seg1 = h('div', 'seg b'); seg1.textContent = s.a + ' + ' + need; bars.appendChild(seg1);
      var seg2 = h('div', 'seg m'); seg2.textContent = '= ' + ten; bars.appendChild(seg2);
      var seg3 = h('div', 'seg o'); seg3.textContent = '+ ' + rest; bars.appendChild(seg3);
      var seg4 = h('div', 'seg'); seg4.textContent = '= ' + (s.open ? ans : '?'); bars.appendChild(seg4);
      vis.appendChild(bars);
      vis.appendChild(h('div', 'totalbox', J(s.b, 'eul') + ' ' + J(need, 'gwa') + ' ' + J(rest, 'ro') + ' 갈라 10을 만들어요'));

      var eq = h('div', 'eq small');
      eq.appendChild(h('span', '', s.a + ' + ' + s.b));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', '', s.a + ' + ' + need));
      eq.appendChild(h('span', 'op', '+'));
      eq.appendChild(h('span', 'orange', String(rest)));
      eq.appendChild(h('span', 'op', '→'));
      eq.appendChild(h('span', 'blue', ten + ' + ' + rest));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', s.open ? 'res' : 'purple', s.open ? String(ans) : '?'));
      vis.appendChild(eq);
      vis.appendChild(h('div', 'msg' + (s.open ? '' : ' wait'),
        s.open ? '10을 만들고 나머지를 더하면 ' + ans + cop(ans) + '!' : '10을 만든 뒤 나머지를 더하면 얼마일까요?'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn(s.open ? '🔄 다시 가리기' : '➕ 답 확인하기', 'mini primary', function () {
        s.open = !s.open; draw();
      }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('앞 수', s.a, function (v) {
        s.a = (v % 10 === 0) ? (v + (v >= s.a ? 1 : -1)) : v;
      }, 11, 49, draw));
      ctrl2.appendChild(numline('더하는 수', s.b, function (v) { s.b = v; }, 1, 9, draw));
      card.appendChild(ctrl2);

      var chips = h('div', 'pctrl');
      for (var i = 0; i < MAKETEN_PRESETS.length; i++) {
        (function (idx, pr) {
          chips.appendChild(chip(pr[0] + '+' + pr[1], s.a === pr[0] && s.b === pr[1], function () {
            s.a = pr[0]; s.b = pr[1]; s.open = false; draw();
          }));
        })(i, MAKETEN_PRESETS[i]);
      }
      card.appendChild(chips);
    });
  }

  /* ───────────── 14. 큰 수 두 가지 가르기 (더하기 3) ───────────── */
  var TWOWAY_PRESETS = [38, 47, 68, 24, 53, 76];
  function renderTwoWay(step, box) {
    widget(step, box, { n: 38, method: '1', open: false }, function (card, s, draw) {
      var n = s.n, a = 100 + n, b = n, ans = a + b;
      var tens = Math.floor(n / 10) * 10, ones = n % 10;
      var vis = h('div', 'pvisual');

      var m1 = h('div', 'methodcard' + (s.method === '1' ? ' on' : ''));
      var h1 = h('div', 'mh');
      h1.appendChild(h('em', '', '방법 ①'));
      h1.appendChild(document.createTextNode('자릿수끼리 가르기'));
      m1.appendChild(h1);
      m1.appendChild(h('div', 'ml', (a - ones) + ' + ' + tens + ' = ' + (a - ones + tens) + '   ·   ' + ones + ' + ' + ones + ' = ' + (ones * 2)));
      m1.appendChild(h('div', 'ml', (a - ones + tens) + ' + ' + (ones * 2) + ' = ' + (s.method === '1' && s.open ? String(ans) : '?')));
      vis.appendChild(m1);

      var m2 = h('div', 'methodcard' + (s.method === '2' ? ' on' : ''));
      var h2 = h('div', 'mh');
      h2.appendChild(h('em', '', '방법 ②'));
      h2.appendChild(document.createTextNode('100 떼고 묶기'));
      m2.appendChild(h2);
      m2.appendChild(h('div', 'ml', '100 + (' + b + ' + ' + b + ') = 100 + ' + (b * 2)));
      m2.appendChild(h('div', 'ml', '100 + ' + (b * 2) + ' = ' + (s.method === '2' && s.open ? String(ans) : '?')));
      vis.appendChild(m2);

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', a + ' + ' + b));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', s.open ? 'res' : 'purple', s.open ? String(ans) : '?'));
      vis.appendChild(eq);
      vis.appendChild(h('div', 'msg' + (s.open ? '' : ' wait'),
        s.open ? '두 방법 모두 ' + J(ans, 'ro') + ' 같아요!' : '방법을 바꿔 보며 답을 확인해 보세요'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(chip('① 자릿수 가르기', s.method === '1', function () { s.method = '1'; s.open = false; draw(); }));
      ctrl.appendChild(chip('② 100 떼고 묶기', s.method === '2', function () { s.method = '2'; s.open = false; draw(); }));
      ctrl.appendChild(mkBtn(s.open ? '🔄 다시 가리기' : '➕ 답 확인하기', 'mini primary', function () {
        s.open = !s.open; draw();
      }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('끝 두 자리', s.n, function (v) {
        s.n = (v % 10 === 0) ? (v + (v >= s.n ? 1 : -1)) : v;
      }, 11, 89, draw));
      card.appendChild(ctrl2);

      var chips = h('div', 'pctrl');
      for (var i = 0; i < TWOWAY_PRESETS.length; i++) {
        (function (v) {
          chips.appendChild(chip(String(100 + v) + '+' + v, s.n === v, function () { s.n = v; s.open = false; draw(); }));
        })(TWOWAY_PRESETS[i]);
      }
      card.appendChild(chips);
    });
  }

  /* ───────────── 15. 10에서 빼기 (빼기 1) ───────────── */
  function renderTenSub(step, box) {
    widget(step, box, { n: 13, b: 5, stage: 0 }, function (card, s, draw) {
      var first = s.n - 10;
      if (s.b <= first) s.b = first + 1;
      var rest = s.b - first, ans = s.n - s.b;

      var vis = h('div', 'pvisual');
      var dots = h('div', 'ones');
      dots.style.maxWidth = '100%';
      for (var i = 0; i < s.n; i++) {
        var d = h('i');
        if (i >= 10) d.style.background = '#ff8f7a';
        dots.appendChild(d);
      }
      vis.appendChild(dots);
      vis.appendChild(h('div', 'totalbox', s.n + ' = 10 + ' + first));

      var eq = h('div', 'eq small');
      eq.appendChild(h('span', '', s.n + ' - ' + s.b));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', 'blue', s.n + ' - ' + first));
      eq.appendChild(h('span', 'op', '-'));
      eq.appendChild(h('span', 'orange', String(rest)));
      eq.appendChild(h('span', 'op', '→'));
      eq.appendChild(h('span', 'blue', '10'));
      eq.appendChild(h('span', 'op', '-'));
      eq.appendChild(h('span', 'orange', String(rest)));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', (s.stage >= 2 ? 'res' : 'purple'), s.stage >= 2 ? String(ans) : '?'));
      vis.appendChild(eq);

      var lines = h('div', 'stepsline');
      var b1 = h('div', 'stepbox' + (s.stage >= 1 ? ' on' : ''));
      b1.appendChild(h('span', 'n', '1'));
      b1.appendChild(h('span', '', '10 만들기 : ' + s.n + ' - ' + first + ' = 10'));
      var b2 = h('div', 'stepbox' + (s.stage >= 2 ? ' on' : ''));
      b2.appendChild(h('span', 'n', '2'));
      b2.appendChild(h('span', '', '남은 만큼 빼기 : 10 - ' + rest + ' = ' + (s.stage >= 2 ? ans : '?')));
      lines.appendChild(b1); lines.appendChild(b2);
      vis.appendChild(lines);
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn(s.stage < 2 ? '다음 단계 →' : '🔄 처음부터', 'mini primary', function () {
        s.stage = s.stage < 2 ? s.stage + 1 : 0; draw();
      }));
      card.appendChild(ctrl);

      var ctrl2 = h('div', 'pctrl');
      ctrl2.appendChild(numline('앞 수', s.n, function (v) { s.n = v; s.stage = 0; }, 11, 19, draw));
      ctrl2.appendChild(numline('빼는 수', s.b, function (v) { s.b = v; s.stage = 0; }, 2, 9, draw));
      card.appendChild(ctrl2);
    });
  }

  /* ───────────── 16. 두 가지 빼기 비법 (빼기 2) ───────────── */
  var ENDMATCH_PRESETS = [[41, 23], [41, 25], [75, 38], [86, 37], [52, 27], [84, 57]];
  function renderEndMatch(step, box) {
    widget(step, box, { p: 0, a: 41, b: 23, method: '-', open: false }, function (card, s, draw) {
      var a = s.a, b = s.b, ans = a - b;
      var target = Math.floor(b / 10) * 10 + (a % 10), rest = b - target, mid1 = a - target;
      var round = Math.ceil(b / 10) * 10, back = round - b, mid2 = a - round;

      var vis = h('div', 'pvisual');
      var m1 = h('div', 'methodcard' + (s.method === '-' ? ' on' : ''));
      var h1 = h('div', 'mh');
      h1.appendChild(h('em', '', '① 끝자리 맞추기'));
      m1.appendChild(h1);
      m1.appendChild(h('div', 'ml', a + ' - ' + target + ' = ' + mid1));
      m1.appendChild(h('div', 'ml', mid1 + ' - ' + rest + ' = ' + (s.method === '-' && s.open ? String(ans) : '?')));
      vis.appendChild(m1);

      var m2 = h('div', 'methodcard' + (s.method === '+' ? ' on' : ''));
      var h2 = h('div', 'mh');
      h2.appendChild(h('em', '', '② 크게 빼고 돌려주기'));
      m2.appendChild(h2);
      m2.appendChild(h('div', 'ml', a + ' - ' + round + ' = ' + mid2));
      m2.appendChild(h('div', 'ml', mid2 + ' + ' + back + ' = ' + (s.method === '+' && s.open ? String(ans) : '?')));
      vis.appendChild(m2);

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', a + ' - ' + b));
      eq.appendChild(h('span', 'op', '='));
      eq.appendChild(h('span', s.open ? 'res' : 'purple', s.open ? String(ans) : '?'));
      vis.appendChild(eq);
      vis.appendChild(h('div', 'msg' + (s.open ? '' : ' wait'),
        s.open ? '두 방법 모두 ' + ans + cop(ans) + '!' : '편한 방법을 골라 두 번에 나눠 빼 보세요'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(chip('① 끝자리 맞추기', s.method === '-', function () { s.method = '-'; s.open = false; draw(); }));
      ctrl.appendChild(chip('② 크게 빼고 돌려주기', s.method === '+', function () { s.method = '+'; s.open = false; draw(); }));
      ctrl.appendChild(mkBtn(s.open ? '🔄 다시 가리기' : '➕ 답 확인하기', 'mini primary', function () {
        s.open = !s.open; draw();
      }));
      card.appendChild(ctrl);

      var chips = h('div', 'pctrl');
      for (var i = 0; i < ENDMATCH_PRESETS.length; i++) {
        (function (pr) {
          chips.appendChild(chip(pr[0] + '-' + pr[1], s.a === pr[0] && s.b === pr[1], function () {
            s.a = pr[0]; s.b = pr[1]; s.open = false; draw();
          }));
        })(ENDMATCH_PRESETS[i]);
      }
      card.appendChild(chips);
    });
  }

  /* ───────────── 17. 0이 많은 수 암산법 (빼기 3) ───────────── */
  var MINUSONE_PRESETS = [[10000, 4384], [1000, 346], [10000, 2736], [1000, 708], [10000, 8642], [1000, 159]];
  function renderMinusOne(step, box) {
    widget(step, box, { p: 0, a: 10000, b: 4384, flip: false }, function (card, s, draw) {
      var a = s.a, b = s.b, ans = a - b;

      var vis = h('div', 'pvisual');
      var col = h('div', 'vcol');
      var r1 = h('div', 'vrow');
      r1.appendChild(h('span', '', String(a)));
      r1.appendChild(h('span', 'vv', '- ' + b));
      col.appendChild(r1);
      if (s.flip) {
        var r2 = h('div', 'vrow q');
        r2.appendChild(h('span', '', '똑같이 1씩 빼면'));
        r2.appendChild(h('span', 'vv', '↓'));
        col.appendChild(r2);
        var r3 = h('div', 'vrow');
        r3.appendChild(h('span', '', String(a - 1)));
        r3.appendChild(h('span', 'vv', '- ' + (b - 1)));
        col.appendChild(r3);
      }
      vis.appendChild(col);

      var eq = h('div', 'eq');
      eq.appendChild(h('span', '', String(a) + ' - ' + b));
      eq.appendChild(h('span', 'op', '='));
      if (s.flip) {
        eq.appendChild(h('span', 'blue', (a - 1) + ' - ' + (b - 1)));
        eq.appendChild(h('span', 'op', '='));
      }
      eq.appendChild(h('span', s.flip ? 'res' : 'purple', s.flip ? String(ans) : '?'));
      vis.appendChild(eq);
      vis.appendChild(h('div', 'msg' + (s.flip ? '' : ' wait'),
        s.flip ? '받아내림 없이 ' + ans + cop(ans) + '!' : '1씩 빼면 0으로 시작하지 않아 계산이 쉬워져요'));
      card.appendChild(vis);

      var ctrl = h('div', 'pctrl');
      ctrl.appendChild(mkBtn(s.flip ? '🔄 원래 수로' : '➖ 1씩 빼기', 'mini primary', function () {
        s.flip = !s.flip; draw();
      }));
      card.appendChild(ctrl);

      var chips = h('div', 'pctrl');
      for (var i = 0; i < MINUSONE_PRESETS.length; i++) {
        (function (pr) {
          chips.appendChild(chip(String(pr[0]) + '-' + pr[1], s.a === pr[0] && s.b === pr[1], function () {
            s.a = pr[0]; s.b = pr[1]; s.flip = false; draw();
          }));
        })(MINUSONE_PRESETS[i]);
      }
      card.appendChild(chips);
    });
  }

  var PRINCIPLE = {
    tensplit: renderTenSplit,
    maketen: renderMakeTen,
    twoway: renderTwoWay,
    tensub: renderTenSub,
    endmatch: renderEndMatch,
    minusone: renderMinusOne,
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
    /* 글자 길이에 맞춰 알약 폭을 잡고, 320 폭을 넘으면 글자를 줄인다(한글은 1글자≈1em). */
    var fs = size || 15;
    var need = Math.ceil(String(text).length * fs * 1.02 + 24);
    while (need > 312 && fs > 10) { fs -= 1; need = Math.ceil(String(text).length * fs * 1.02 + 24); }
    var w = Math.min(312, Math.max(150, need));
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
    var H = rows * (gh + 10) + 8 + 38;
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
    pillRow(s, H - 34, '모두 몇 개일까요?  (묶음마다 ' + per + '개)');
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
    var H = 148, cw = 142, chh = 40;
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
    sTxt(s, 160, 158, 'b = 10 + ' + k + ' 로 갈라요', 10, COL.soft, 'middle', '900');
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

  /* 10 가르기 : 10칸 중 앞 a칸만 채우고 나머지는 ? */
  function vhTenPair(s, v) {
    var a = v.a || 3, H = 118;
    var w = 52, gap = 6, perRow = 5;
    var x0 = (320 - (perRow * w + (perRow - 1) * gap)) / 2;
    for (var i = 0; i < 10; i++) {
      var r = Math.floor(i / perRow), c = i % perRow;
      var x = x0 + c * (w + gap), y = 6 + r * 32;
      var on = i < a;
      sBox(s, x, y, w, 26, 8, on ? COL.orangeBg : COL.white, on ? COL.orangeLine : COL.line, 1.8);
      sTxt(s, x + w / 2, y + 18, on ? '●' : '?', on ? 10 : 14, on ? COL.orange : COL.soft, 'middle', '900');
    }
    pillRow(s, H - 32, '10 = ' + a + ' + ?');
    return H;
  }

  /* 10 만들기 : b를 need와 rest로 갈라 10을 만든 뒤 더하기 */
  function vhMaketen(s, v) {
    var a = v.a, b = v.b, need = 10 - (a % 10), rest = b - need, ten = a + need;
    var H = 100;
    sBox(s, 10, 6, 50, 34, 9, COL.white, COL.line, 2);
    sTxt(s, 35, 29, String(b), 15, COL.ink, 'middle', '900');
    sTxt(s, 72, 29, '→', 13, COL.soft, 'middle', '900');
    sBox(s, 88, 6, 66, 34, 9, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 121, 29, String(need), 15, COL.orange, 'middle', '900');
    sTxt(s, 162, 29, '+', 13, COL.soft, 'middle', '900');
    sBox(s, 178, 6, 66, 34, 9, COL.blueBg, COL.blueLine, 2);
    sTxt(s, 211, 29, String(rest), 15, COL.blue, 'middle', '900');
    sTxt(s, 160, 60, b + '을 ' + need + '과 ' + rest + '로 갈라요', 10, COL.soft, 'middle', '900');
    sTxt(s, 160, 86, a + ' + ' + need + ' = ' + ten + '  →  ' + ten + ' + ' + rest + ' = ?', 12, COL.purple, 'middle', '900');
    return H;
  }

  /* 큰 수 두 가지 가르기 : 방법 ①과 ②를 나란히 */
  function vhTwoWay(s, v) {
    var a = v.a, b = v.b, tens = Math.floor(b / 10) * 10, ones = b % 10;
    var m1 = a - ones + tens;
    var H = 164;
    sBox(s, 6, 4, 308, 72, 12, COL.blueBg, COL.blueLine, 1.8);
    sTxt(s, 18, 24, '① 자릿수 가르기', 11, COL.blue, 'start', '900');
    sTxt(s, 18, 46, (a - ones) + ' + ' + tens + ' = ' + m1 + '   ·   ' + ones + ' + ' + ones + ' = ' + (ones * 2), 12, COL.blue, 'start', '900');
    sTxt(s, 18, 66, m1 + ' + ' + (ones * 2) + ' = ?', 13, COL.blue, 'start', '900');
    sBox(s, 6, 84, 308, 72, 12, COL.orangeBg, COL.orangeLine, 1.8);
    sTxt(s, 18, 104, '② 100 떼고 묶기', 11, COL.orange, 'start', '900');
    sTxt(s, 18, 126, '100 + (' + b + ' + ' + b + ') = 100 + ' + (b * 2), 12, COL.orange, 'start', '900');
    sTxt(s, 18, 146, '100 + ' + (b * 2) + ' = ?', 13, COL.orange, 'start', '900');
    return H;
  }

  /* 10에서 빼기 : n개 점 → n - first = 10 → 10 - rest = ? */
  function vhTensub(s, v) {
    var n = v.n, b = v.b, first = n - 10, rest = b - first;
    var H = 128, sp = 16;
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / 10), c = i % 10;
      sDot(s, 26 + c * sp, 14 + r * 17, 5.2, i < 10 ? COL.blue : COL.orange);
    }
    sTxt(s, 160, 58, n + ' = 10 + ' + first, 11, COL.soft, 'middle', '900');
    sTxt(s, 160, 82, n + ' - ' + first + ' = 10', 13, COL.blue, 'middle', '900');
    sTxt(s, 160, 108, '10 - ' + rest + ' = ?', 16, COL.purple, 'middle', '900');
    return H;
  }

  /* 두 가지 빼기 비법 : ① 끝자리 맞추기 / ② 크게 빼고 돌려주기 */
  function vhEndMatch(s, v) {
    var a = v.a, b = v.b;
    var target = Math.floor(b / 10) * 10 + (a % 10), rest = b - target, mid1 = a - target;
    var round = Math.ceil(b / 10) * 10, back = round - b, mid2 = a - round;
    var H = 170;
    sBox(s, 6, 4, 308, 76, 12, COL.blueBg, COL.blueLine, 1.8);
    sTxt(s, 18, 24, '① 끝자리 맞추기', 11, COL.blue, 'start', '900');
    sTxt(s, 18, 46, a + ' - ' + target + ' = ' + mid1, 13, COL.blue, 'start', '900');
    sTxt(s, 18, 68, mid1 + ' - ' + rest + ' = ?', 13, COL.blue, 'start', '900');
    sBox(s, 6, 88, 308, 76, 12, COL.orangeBg, COL.orangeLine, 1.8);
    sTxt(s, 18, 108, '② 크게 빼고 돌려주기', 11, COL.orange, 'start', '900');
    sTxt(s, 18, 130, a + ' - ' + round + ' = ' + mid2, 13, COL.orange, 'start', '900');
    sTxt(s, 18, 152, mid2 + ' + ' + back + ' = ?', 13, COL.orange, 'start', '900');
    return H;
  }

  /* 0이 많은 수 : 두 수에서 똑같이 1씩 빼기 */
  function vhBigSub(s, v) {
    var a = v.a, b = v.b, H = 152;
    sBox(s, 36, 6, 112, 34, 9, COL.white, COL.line, 2);
    sTxt(s, 92, 29, String(a), 13, COL.ink, 'middle', '900');
    sTxt(s, 160, 29, '-', 14, COL.soft, 'middle', '900');
    sBox(s, 172, 6, 112, 34, 9, COL.white, COL.line, 2);
    sTxt(s, 228, 29, String(b), 13, COL.ink, 'middle', '900');
    sTxt(s, 160, 58, '↓ 똑같이 1씩 빼기', 10, COL.soft, 'middle', '900');
    sBox(s, 36, 66, 112, 34, 9, COL.blueBg, COL.blueLine, 2);
    sTxt(s, 92, 89, String(a - 1), 13, COL.blue, 'middle', '900');
    sTxt(s, 160, 89, '-', 14, COL.soft, 'middle', '900');
    sBox(s, 172, 66, 112, 34, 9, COL.orangeBg, COL.orangeLine, 2);
    sTxt(s, 228, 89, String(b - 1), 13, COL.orange, 'middle', '900');
    sBox(s, 96, 110, 128, 36, 12, COL.white, COL.purpleLine, 2);
    sTxt(s, 160, 134, '?', 20, COL.purple, 'middle', '900');
    return H;
  }

  function buildHintVisual(v) {
    if (!v || !v.t) return null;
    var s = makeSvg();
    var H = 100;
    switch (v.t) {
      case 'tenpair': H = vhTenPair(s, v); break;
      case 'maketen': H = vhMaketen(s, v); break;
      case 'twoway': H = vhTwoWay(s, v); break;
      case 'tensub': H = vhTensub(s, v); break;
      case 'endmatch': H = vhEndMatch(s, v); break;
      case 'bigsub': H = vhBigSub(s, v); break;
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

  /* ═══════════════════════════════════════════════════════════
     v10 : 소리 · 진동 · 콘페티 · 별 애니메이션 · 진행률 · 콤보
     (없는 환경 — jsdom·구형 브라우저 — 에서는 조용히 넘어갑니다)
     ═══════════════════════════════════════════════════════════ */
  var AUDIO_CTX = null;
  function tone(freq, dur, type, gain) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!AUDIO_CTX) AUDIO_CTX = new Ctx();
      if (AUDIO_CTX.state === 'suspended' && AUDIO_CTX.resume) AUDIO_CTX.resume();
      var o = AUDIO_CTX.createOscillator();
      var g = AUDIO_CTX.createGain();
      var d = dur || 0.14;
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.value = gain || 0.05;
      o.connect(g);
      g.connect(AUDIO_CTX.destination);
      var t0 = AUDIO_CTX.currentTime;
      o.start(t0);
      try { g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); } catch (e2) { /* noop */ }
      o.stop(t0 + d);
    } catch (e) { /* 소리는 없어도 그대로 동작 */ }
  }
  /* tap(누름) · ok(정답) · bonus(콤보 보너스) · wrong(오답) · win(완료) */
  function sfx(kind) {
    if (kind === 'tap') { tone(660, 0.06, 'sine', 0.04); return; }
    if (kind === 'ok') { tone(784, 0.09, 'sine', 0.05); setTimeout(function () { tone(1046, 0.12, 'sine', 0.05); }, 85); return; }
    if (kind === 'bonus') {
      tone(880, 0.08, 'sine', 0.05);
      setTimeout(function () { tone(1174, 0.09, 'sine', 0.05); }, 80);
      setTimeout(function () { tone(1568, 0.14, 'sine', 0.05); }, 165);
      return;
    }
    if (kind === 'wrong') { tone(330, 0.15, 'triangle', 0.04); return; }
    if (kind === 'win') {
      tone(784, 0.1, 'sine', 0.05);
      setTimeout(function () { tone(988, 0.1, 'sine', 0.05); }, 110);
      setTimeout(function () { tone(1318, 0.18, 'sine', 0.05); }, 220);
    }
  }
  function vibrate(ms) {
    try { if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(ms || 12); } catch (e) { /* noop */ }
  }

  /* 말풍선 비우기 — 문제에 들어갈 때는 캐릭터 줄을 접어 두고, 정답·오답 때만 띄웁니다 */
  function clearStory() {
    var el = $('stageStory');
    if (!el) return;
    el.innerHTML = '';
    el.classList.add('hidden');
  }

  /* 짧은 콘페티 — 1.4초 뒤 스스로 지웁니다 */
  function confetti(n) {
    var box = $('confetti');
    if (!box) return;
    var colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#FF6F8E', '#4fc99b'];
    box.classList.remove('hidden');
    box.innerHTML = '';
    var count = n || 16;
    for (var i = 0; i < count; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100).toFixed(1) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.18).toFixed(2) + 's';
      s.style.width = (6 + Math.round(Math.random() * 5)) + 'px';
      s.style.height = (8 + Math.round(Math.random() * 6)) + 'px';
      box.appendChild(s);
    }
    setTimeout(function () {
      if (!box) return;
      box.innerHTML = '';
      box.classList.add('hidden');
    }, 1400);
  }

  /* 정답이면 별이 위로 떠오르는 애니메이션 */
  function flyStar() {
    try {
      var s = document.createElement('span');
      s.className = 'flystar';
      s.textContent = '★';
      s.style.left = '50%';
      s.style.top = '46%';
      document.body.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 950);
    } catch (e) { /* noop */ }
  }

  /* 식만 있는 문제(2 × 7 = ?)는 숫자를 색 블록으로 크게, 설명 문장 문제는 읽기 좋은 크기로 */
  function exprHtml(txt) {
    var esc = String(txt)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    /* 한 번에 훑어서 숫자·기호만 감싼다(두 번 치환하면 방금 넣은 태그의 = 까지 건드림) */
    return esc.replace(/([0-9]+)|([+\-×÷=])/g, function (m, num, op) {
      if (num) return '<span class="qnum">' + num + '</span>';
      return '<span class="qop">' + op + '</span>';
    });
  }
  function isExprText(txt) { return !/[\uAC00-\uD7A3]/.test(String(txt || '')); }

  /* 오답일 때 열린 힌트 그림으로 부드럽게 이동 */
  function scrollToHint(el) {
    if (!el || !el.scrollIntoView) return;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* noop */ }
  }

  /* 빈칸 식의 글자 토큰("6 × 7 = ")을 숫자(파랑)와 기호(회색)로 나눠 넣는다 */
  function appendFxText(line, txt) {
    var s = String(txt);
    var re = /([0-9]+)|([^0-9]+)/g;
    var m;
    while ((m = re.exec(s)) !== null) {
      if (m[1]) line.appendChild(h('span', 'fx num', m[1]));
      else line.appendChild(h('span', 'fx op', m[2]));
    }
  }

  /* 상단 진행률 바 */
  function answeredCount() {
    var n = 0;
    if (!quiz) return 0;
    for (var k in quiz.records) { if (quiz.records[k]) n++; }
    return n;
  }
  function quizProgress(step) {
    var wrap = h('div', 'qprog');
    var bar = h('div', 'bar');
    var fill = h('i');
    fill.id = 'qProgressBar';
    fill.style.width = Math.round((answeredCount() / step.questions.length) * 100) + '%';
    bar.appendChild(fill);
    wrap.appendChild(bar);
    var t = h('span', 'pg', answeredCount() + '/' + step.questions.length);
    t.id = 'qProgressTxt';
    wrap.appendChild(t);
    return wrap;
  }
  function paintProgress() {
    var bar = $('qProgressBar'), txt = $('qProgressTxt');
    var step = D.stepsById[view.stepId];
    if (!bar || !txt || !step) return;
    var n = answeredCount();
    bar.style.width = Math.round((n / step.questions.length) * 100) + '%';
    txt.textContent = n + '/' + step.questions.length;
  }

  /* 연속 콤보 배지 (2콤보부터 보이고, 3·5·10에서 보너스 별) */
  function comboBadge() {
    var c = quiz ? quiz.combo : 0;
    var b = h('div', 'combo' + (c < 2 ? ' off' : (c >= 5 ? ' big' : '')), c >= 2 ? '🔥 ' + c + '콤보!' : '🔥 0콤보');
    b.id = 'comboBadge';
    b.setAttribute('aria-live', 'polite');
    return b;
  }
  function paintCombo(cut) {
    var el = $('comboBadge');
    if (!el || !quiz) return;
    var c = quiz.combo;
    if (cut) {
      el.className = 'combo cut';
      el.textContent = '콤보 끊김 · 다시 모아요';
      return;
    }
    if (c < 2) { el.className = 'combo off'; el.textContent = '🔥 0콤보'; return; }
    el.className = 'combo pop' + (c >= 5 ? ' big' : '');
    el.textContent = '🔥 ' + c + '콤보!' + (COMBO_BONUS_AT.indexOf(c) >= 0 ? ' 보너스★' : '');
  }
  /* 콤보가 끊길 때 : 2콤보 이상이었으면 부드럽게 알려 주고, 아니면 조용히 접어 둡니다 */
  function cutCombo() {
    if (!quiz) return;
    var was = quiz.combo;
    quiz.combo = 0;
    if (was >= 2) paintCombo(true);
    else paintCombo(false);
  }

  function bumpCombo(firstTry) {
    if (!quiz) return;
    if (!firstTry) { quiz.combo = 0; return; }
    quiz.combo++;
    if (quiz.combo > quiz.bestCombo) quiz.bestCombo = quiz.combo;
    if (COMBO_BONUS_AT.indexOf(quiz.combo) >= 0) quiz.bonus++;
  }
  function celebrate(firstTry) {
    var bonusNow = !!(quiz && COMBO_BONUS_AT.indexOf(quiz.combo) >= 0);
    confetti(bonusNow ? 30 : 16);
    flyStar();
    sfx(bonusNow ? 'bonus' : 'ok');
    vibrate(bonusNow ? 24 : 12);
    paintCombo(false);
    paintProgress();
  }

  /* ───────────── 퀴즈 (객관식 · 빈칸 · 암산 도전) ───────────── */
  function blankQuiz() {
    return { qi: 0, score: 0, tries: {}, records: {}, locked: false, entries: {}, signs: {}, active: null, replace: false, manual: false,
             combo: 0, bestCombo: 0, bonus: 0 };
  }
  function currentQ() {
    var st = D.stepsById[view.stepId];
    if (!st || !quiz) return null;
    return st.questions[quiz.qi] || null;
  }
  function entriesFor(qi) {
    if (!quiz) return {};
    if (!quiz.entries[qi]) quiz.entries[qi] = {};
    return quiz.entries[qi];
  }
  function signOf(q) {
    if (!quiz || !q || !q.sign) return '-';
    return quiz.signs[quiz.qi] === '+' ? '+' : '-';
  }
  function answerDigits(q, i) {
    var a = (q.answers && q.answers[i] !== undefined) ? q.answers[i] : 1;
    return String(a).length;
  }
  function maxLenFor(q, i) {
    /* 한 빈칸은 그 답의 자릿수보다 한 자리까지 더 쓸 수 있다.
       (기본 풀이와 다른 갈래로 풀어도 입력할 수 있게) 가득 찬 빈칸에 숫자를 누르면 새로 쓴다. */
    return Math.max(1, Math.min(6, answerDigits(q, i) + 1));
  }

  /* 빈칸·기호 사인은 통째로 다시 그리지 않고 글자와 상태만 바꾼다(포커스 유지) */
  function refreshBlanks() {
    var panel = $('panelQuiz');
    if (!panel) return;
    var q = currentQ();
    if (!q) return;
    var ent = entriesFor(quiz.qi);
    var nodes = panel.querySelectorAll('.blank');
    for (var i = 0; i < nodes.length; i++) {
      var idx = Number(nodes[i].getAttribute('data-b'));
      var big = String(nodes[i].className).indexOf('big') >= 0;
      nodes[i].textContent = ent[idx] ? String(ent[idx]) : (big ? '?' : '□');
      var cls = 'blank' + (big ? ' big' : '');
      if (quiz.locked) cls += ' ok';
      else {
        if (!ent[idx]) cls += ' q';
        if (quiz.active === idx) cls += ' on';
      }
      nodes[i].className = cls;
    }
    var ops = panel.querySelectorAll('.opsign');
    for (var j = 0; j < ops.length; j++) ops[j].textContent = signOf(q) === '+' ? '＋' : '−';
  }

  function makeBlank(q, i, big) {
    var ent = entriesFor(quiz.qi);
    var b = h('button', 'blank' + (big ? ' big' : ''));
    b.type = 'button';
    b.setAttribute('data-b', String(i));
    b.textContent = ent[i] ? String(ent[i]) : (big ? '?' : '□');
    if (!ent[i]) b.classList.add('q');
    if (quiz.locked) b.classList.add('ok');
    else if (quiz.active === i) b.classList.add('on');
    b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (quiz.locked) return;
      quiz.active = i;
      /* 빈칸을 눌러 고른 뒤 숫자를 누르면 그 빈칸은 새로 쓴다.
         직접 고른 빈칸은 다 쓰고 나서도 저절로 다음 칸으로 넘기지 않는다(두 자리 다른 풀이 입력). */
      quiz.replace = true;
      quiz.manual = true;
      refreshBlanks();
      rememberProgress();
    });
    return b;
  }

  function makeSign(q) {
    var b = h('button', 'opsign', signOf(q) === '+' ? '＋' : '−');
    b.type = 'button';
    b.setAttribute('data-op', 'sign');
    b.setAttribute('aria-label', '＋ 와 − 기호 바꾸기');
    b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (quiz.locked) return;
      quiz.signs[quiz.qi] = signOf(q) === '-' ? '+' : '-';
      refreshBlanks();
      rememberProgress();
    });
    return b;
  }

  function makeKeypad() {
    var pad = h('div', 'keypad' + (quiz.locked ? ' lock' : ''));
    pad.id = 'keypad';
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    for (var i = 0; i < keys.length; i++) {
      (function (k) {
        var cls = 'kkey' + (k === 'del' ? ' del' : (k === 'ok' ? ' ok' : ''));
        var b = mkBtn(k === 'del' ? '← 지우기' : (k === 'ok' ? '확인' : k), cls, function () { pressKey(k); });
        b.setAttribute('data-key', k);
        pad.appendChild(b);
      })(keys[i]);
    }
    return pad;
  }

  function firstEmpty(q) {
    var ent = entriesFor(quiz.qi);
    for (var i = 0; i < q.answers.length; i++) { if (!ent[i]) return i; }
    return q.answers.length - 1;
  }

  function pressKey(k) {
    var q = currentQ();
    if (!q || quiz.locked) return;
    var type = q.type || 'mc';
    if (type === 'mc') return;
    var ent = entriesFor(quiz.qi);
    if (k === 'ok') { submitAnswer(); rememberProgress(); return; }
    var i = (quiz.active === null || quiz.active === undefined) ? firstEmpty(q) : quiz.active;
    if (ent[i] === undefined) ent[i] = '';
    if (k === 'del') {
      quiz.replace = false;
      if (ent[i]) ent[i] = ent[i].slice(0, -1);
      else if (i > 0) { quiz.active = i - 1; if (ent[i - 1]) ent[i - 1] = ent[i - 1].slice(0, -1); }
      refreshBlanks();
      rememberProgress();
      return;
    }
    if (!/^[0-9]$/.test(k)) return;
    if (quiz.replace) ent[i] = '';
    quiz.replace = false;
    if (ent[i].length >= maxLenFor(q, i)) ent[i] = '';
    ent[i] = ent[i] + k;
    quiz.active = i;
    if (type === 'fill' && !quiz.manual && ent[i].length >= answerDigits(q, i) && i < q.answers.length - 1) {
      quiz.active = i + 1;
      quiz.replace = String(ent[i + 1] || '').length >= answerDigits(q, i + 1);
    }
    refreshBlanks();
    rememberProgress();
  }

  function fbEl() {
    var panel = $('panelQuiz');
    return panel ? panel.querySelector('.fb') : null;
  }
  function softFb(msg) {
    var fb = fbEl();
    if (!fb) return;
    fb.className = 'fb soft';
    fb.textContent = msg;
    fb.classList.remove('hidden');
  }

  function vOf(x, vals) { return (x && typeof x === 'object') ? vals[x.b] : x; }

  /* 빈칸 채점 — 수학적 동치 검사. 아이가 다른 순서로 갈라도 식이 참이면 정답. */
  function validateBlanks(q, vals, sign) {
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i];
      if (typeof v !== 'number' || !isFinite(v) || v < 0 || Math.floor(v) !== v || v > 999999) return false;
    }
    var list = (sign === '+' && q.checksAlt) ? q.checksAlt : (q.checks || []);
    if (!list.length) return true;
    for (var k = 0; k < list.length; k++) {
      var c = list[k], L, R, j;
      if (c.t === 'sum') {
        L = 0;
        for (j = 0; j < c.terms.length; j++) L += vOf(c.terms[j], vals);
        R = vOf(c.value, vals);
      } else if (c.t === 'diff') {
        L = vOf(c.a, vals);
        for (j = 0; j < c.terms.length; j++) L -= vOf(c.terms[j], vals);
        R = vOf(c.value, vals);
      } else if (c.t === 'prod') {
        L = 0;
        for (j = 0; j < c.pairs.length; j++) L += vOf(c.pairs[j][0], vals) * vOf(c.pairs[j][1], vals);
        R = vOf(c.value, vals);
      } else if (c.t === 'eq') {
        L = vOf(c.x, vals);
        R = vOf(c.value, vals);
      } else if (c.t === 'rem') {
        var qq = vOf(c.q, vals), rr = vOf(c.r, vals), by = vOf(c.by, vals), tot = vOf(c.total, vals);
        if (!(qq * by + rr === tot && rr >= 0 && rr < by)) return false;
        continue;
      } else {
        return false;
      }
      if (!(Number(L) === Number(R))) return false;
    }
    return true;
  }

  function submitAnswer() {
    var st = D.stepsById[view.stepId];
    var q = st && st.questions[quiz.qi];
    if (!q || quiz.locked) return;
    var type = q.type || 'mc';
    if (type === 'mc') return;
    var ent = entriesFor(quiz.qi);
    var n = (q.answers || [1]).length;
    var vals = [];
    for (var i = 0; i < n; i++) {
      if (ent[i] === undefined || ent[i] === '') { softFb('빈칸을 모두 채워 볼까요?'); return; }
      vals.push(Number(ent[i]));
    }
    var ok;
    if (type === 'input') ok = Number(ent[0]) === Number(q.answer);
    else ok = validateBlanks(q, vals, signOf(q));
    if (ok) markCorrect(q, st);
    else markWrong(q);
  }

  function markCorrect(q, step) {
    quiz.locked = true;
    var firstTry = !quiz.tries[quiz.qi];
    if (firstTry) { quiz.score++; quiz.records[quiz.qi] = 'ok'; }
    else { quiz.records[quiz.qi] = 'retry'; }
    bumpCombo(firstTry);
    celebrate(firstTry);
    var panel = $('panelQuiz');
    refreshBlanks();
    var pad = panel.querySelector('.keypad');
    if (pad) pad.classList.add('lock');
    var fb = panel.querySelector('.fb');
    if (fb) {
      fb.className = 'fb good';
      fb.innerHTML = '<b>' + (quiz.records[quiz.qi] === 'ok' ? '🎉 정답이에요! 멋져요!' : '👏 다시 찾았네요! 좋아요!') + '</b>' + escapeText(q.explain);
    }
    var next = panel.querySelector('.nextbtn');
    if (next) {
      next.classList.remove('hidden');
      next.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      try {
        if (next.scrollIntoView) next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch (e) { /* 스크롤 미지원 환경 */ }
    }
    rememberProgress();
    renderStageStory('praise', quiz.qi);
  }

  function markWrong(q) {
    quiz.tries[quiz.qi] = (quiz.tries[quiz.qi] || 0) + 1;
    cutCombo();
    paintProgress();
    sfx('wrong');
    var panel = $('panelQuiz');
    var fb = panel.querySelector('.fb');
    if (fb) {
      fb.className = 'fb bad';
      fb.innerHTML = '<b>아쉬워요, 괜찮아요! 힌트를 보고 다시 해 봐요 💛</b>';
      fb.classList.remove('hidden');
    }
    var hintBox = panel.querySelector('.hintbox');
    var hintBtn = panel.querySelector('.hintbtn');
    if (hintBox) { hintBox.classList.remove('hidden'); scrollToHint(hintBox); }
    if (hintBtn) hintBtn.textContent = '💡 힌트 닫기';
    refreshBlanks();
    rememberProgress();
    renderStageStory('oops', quiz.qi);
  }

  function toggleHint(box, btn) {
    box.classList.toggle('hidden');
    btn.textContent = box.classList.contains('hidden') ? '💡 원리 힌트' : '💡 힌트 닫기';
  }

  function renderQuiz(step) {
    var panel = $('panelQuiz');
    panel.innerHTML = '';
    if (!quiz) quiz = blankQuiz();
    if (quiz.qi >= step.questions.length) quiz.qi = step.questions.length - 1;

    var q = step.questions[quiz.qi];
    var type = q.type || 'mc';
    var answered = !!quiz.records[quiz.qi];
    quiz.locked = answered;

    /* v10 : 상단 진행률 바 + 연속 콤보 배지 */
    panel.appendChild(quizProgress(step));
    panel.appendChild(comboBadge());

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
    if (type === 'input') card.appendChild(h('span', 'qbadge', q.badge || '⚡ 암산 도전'));
    var qtxt = String(q.q || '');
    var qp = h('p', 'qtext' + (isExprText(qtxt) ? ' expr' : ''));
    if (isExprText(qtxt)) qp.innerHTML = exprHtml(qtxt); else qp.textContent = qtxt;
    card.appendChild(qp);

    var hintBox = h('div', 'hintbox hidden');
    hintBox.appendChild(h('span', 'htx', q.hint));
    var vis = buildHintVisual(q.visualHint);
    if (vis) hintBox.appendChild(vis);
    hintBox.appendChild(h('div', 'hlab', '그림을 보며 직접 세어 보세요'));

    if (type === 'mc') {
      var hintBtn0 = mkBtn('💡 원리 힌트', 'hintbtn', function () { toggleHint(hintBox, hintBtn0); });
      card.appendChild(hintBtn0);
      card.appendChild(hintBox);
      var choices = h('div', 'choices');
      var long = q.choices.some(function (c) { return String(c).length > 8; });
      if (long) choices.className = 'choices one';
      var fb0 = h('div', 'fb hidden');
      var next0 = mkBtn('다음 문제 →', 'nextbtn hidden', function () { goNext(step); });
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
            answerChoice(step, q, value, b, choices, fb0, next0, hintBox, hintBtn0);
          });
          choices.appendChild(b);
        })(q.choices[c]);
      }
      card.appendChild(choices);
      card.appendChild(fb0);
      card.appendChild(next0);
      if (answered) {
        fb0.className = 'fb good';
        fb0.innerHTML = '<b>🎉 ' + (quiz.records[quiz.qi] === 'ok' ? '정답이에요!' : '다시 찾았네요!') + '</b>' + escapeText(q.explain);
        next0.classList.remove('hidden');
        next0.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      }
    } else {
      if (q.note) card.appendChild(h('p', 'fnote', q.note));
      var frows = h('div', 'frows');
      if (type === 'input') {
        var bigRow = h('div', 'frow');
        bigRow.appendChild(makeBlank(q, 0, true));
        frows.appendChild(bigRow);
      } else {
        for (var r = 0; r < q.rows.length; r++) {
          var rowLen = 0;
          for (var rt = 0; rt < q.rows[r].length; rt++) {
            var rtk = q.rows[r][rt];
            rowLen += (rtk && typeof rtk === 'object') ? 2 : String(rtk).length;
          }
          var line = h('div', 'frow' + (rowLen > 20 ? ' long' : ''));
          var toks = q.rows[r];
          for (var t = 0; t < toks.length; t++) {
            var tok = toks[t];
            if (tok && typeof tok === 'object') {
              if (tok.op !== undefined) line.appendChild(makeSign(q));
              else line.appendChild(makeBlank(q, tok.b, false));
            } else {
              appendFxText(line, tok);
            }
          }
          frows.appendChild(line);
        }
      }
      card.appendChild(frows);
      card.appendChild(makeKeypad());
      var fb1 = h('div', 'fb hidden');
      card.appendChild(fb1);
      var hintBtn1 = mkBtn('💡 원리 힌트', 'hintbtn', function () { toggleHint(hintBox, hintBtn1); });
      hintBtn1.style.marginTop = '10px';
      card.appendChild(hintBtn1);
      card.appendChild(hintBox);
      var next1 = mkBtn('다음 문제 →', 'nextbtn hidden', function () { goNext(step); });
      card.appendChild(next1);
      card.appendChild(h('p', 'ktip', '숫자를 누르면 빈칸에 들어가요 · ← 로 지우고 확인을 눌러요'));
      if (answered) {
        fb1.className = 'fb good';
        fb1.innerHTML = '<b>🎉 ' + (quiz.records[quiz.qi] === 'ok' ? '정답이에요!' : '다시 찾았네요!') + '</b>' + escapeText(q.explain);
        fb1.classList.remove('hidden');
        next1.classList.remove('hidden');
        next1.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      }
    }
    panel.appendChild(card);
    if (!answered && type !== 'mc') quiz.active = firstEmpty(q);
    if (type === 'mc') quiz.active = null;
    quiz.manual = false;
    refreshBlanks();
    if (answered) renderStageStory('cheer', quiz.qi);
    else clearStory();
  }

  function answerChoice(step, q, value, btn, choices, fb, nextBtn, hintBox, hintBtn) {
    if (quiz.locked) return;
    var correct = String(value) === String(q.answer);

    if (correct) {
      quiz.locked = true;
      btn.classList.add('right');
      var kids = choices.querySelectorAll('.choice');
      for (var i = 0; i < kids.length; i++) kids[i].disabled = true;
      var firstTry = !quiz.tries[quiz.qi];
      if (firstTry) { quiz.score++; quiz.records[quiz.qi] = 'ok'; }
      else { quiz.records[quiz.qi] = 'retry'; }
      bumpCombo(firstTry);
      celebrate(firstTry);
      fb.className = 'fb good';
      fb.innerHTML = '<b>' + (quiz.records[quiz.qi] === 'ok' ? '🎉 정답이에요! 멋져요!' : '👏 다시 찾았네요! 좋아요!') + '</b>' + escapeText(q.explain);
      fb.classList.remove('hidden');
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = quiz.qi === step.questions.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      rememberProgress();
      renderStageStory('praise', quiz.qi);
    } else {
      quiz.tries[quiz.qi] = (quiz.tries[quiz.qi] || 0) + 1;
      cutCombo();
      paintProgress();
      sfx('wrong');
      btn.classList.add('wrong');
      btn.disabled = true;
      /* 틀렸을 때는 정답 풀이(explain)를 보여주지 않고 원리 힌트(그림)만 연다. */
      fb.className = 'fb bad';
      fb.innerHTML = '<b>아쉬워요, 괜찮아요! 힌트를 보고 다시 해 봐요 💛</b>';
      fb.classList.remove('hidden');
      hintBox.classList.remove('hidden');
      hintBtn.textContent = '💡 힌트 닫기';
      rememberProgress();
      renderStageStory('oops', quiz.qi);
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
      quiz.active = null;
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
    state.adventure = null;
    state.world = step.mode;
    var wDone = worldOfStep(step);
    if (wDone && isWorldDone(wDone.id)) state.cleared[wDone.id] = true;
    saveState();
    $('stageStar').textContent = String(stepStar(step.id));
    renderDone(step);
  }

  /* 세션 요약 : 한 번에 맞힌 문제 수 → 별 1~3, 최고 콤보, 보너스 별 */
  function sessionStats(step) {
    var total = step.questions.length;
    var score = quiz ? Math.max(0, Math.floor(Number(quiz.score) || 0)) : 0;
    var stars = 1;
    if (score >= Math.ceil(total * 0.9)) stars = 3;
    else if (score >= Math.ceil(total * 0.7)) stars = 2;
    return {
      total: total, score: score, stars: stars,
      combo: quiz ? quiz.bestCombo : 0,
      bonus: quiz ? quiz.bonus : 0
    };
  }

  function renderDone(step) {
    $('panelPrinciple').classList.add('hidden');
    $('panelQuiz').classList.add('hidden');
    var story = $('stageStory');
    if (story) { story.innerHTML = ''; story.classList.add('hidden'); }
    var panel = $('panelDone');
    panel.classList.remove('hidden');
    panel.innerHTML = '';

    var idx = -1;
    for (var i = 0; i < D.steps.length; i++) { if (D.steps[i].id === step.id) idx = i; }
    var next = idx >= 0 && idx + 1 < D.steps.length ? D.steps[idx + 1] : null;
    var s = sessionStats(step);

    var card = h('div', 'done');
    card.appendChild(h('div', 'bigstar', '★'));
    card.appendChild(h('h2', '', step.emoji + ' ' + step.no + '. ' + step.title + ' 완성!'));

    /* 별 3칸 — 이번 세션에서 받은 별 */
    var st3 = h('div', 'stars3');
    for (var k = 0; k < 3; k++) st3.appendChild(h('span', k < s.stars ? 'on' : '', '★'));
    card.appendChild(st3);

    card.appendChild(h('p', '', s.total + '문제 중 ' + s.score + '문제를 한 번에 맞혔어요'));
    card.appendChild(h('div', 'sc',
      '최고 ' + s.combo + '콤보' + (s.bonus ? ' · 보너스 별 +' + s.bonus : '') +
      ' · 모두 ' + state.stars + '/' + D.steps.length + '별'));

    /* 캐릭터 클리어 대사 + 월드 클리어 이야기 (v9 스토리 유지) */
    var wd = worldOfStep(step);
    if (wd) {
      var clr = h('div', 'clearline');
      clr.setAttribute('data-world', wd.id);
      clr.appendChild(h('span', 'bwho', me().emoji + ' ' + me().name));
      clr.appendChild(h('span', 'btx', '🌟 ' + step.no + '유닛 완주! ' + charLine(wd, 'cheer', s.score + 1)));
      card.appendChild(clr);
      if (state.cleared[wd.id]) {
        var wc = h('div', 'worldclear');
        wc.setAttribute('data-world', wd.id);
        wc.appendChild(h('b', '', wd.emoji + ' ' + wd.name + ' 완주!'));
        wc.appendChild(h('p', '', charLine(wd, 'clear')));
        card.appendChild(wc);
      }
    }

    card.appendChild(mkBtn('🔁 다시 하기', 'again', function () {
      sfx('tap');
      openStep(step.id, 'quiz');
    }));
    if (next) {
      var nextWorld = worldOfStep(next);
      var newWorld = nextWorld && nextWorld.id !== (step.world || step.mode);
      var nextLabel = newWorld
        ? '🚩 ' + nextWorld.emoji + ' ' + nextWorld.name + ' 첫 유닛 · ' + next.no + '. ' + stepShort(next)
        : '▶ 다음 유닛 · ' + next.no + '. ' + stepShort(next);
      card.appendChild(mkBtn(nextLabel, 'go', function () { openStep(next.id); }));
    } else {
      card.appendChild(mkBtn('🏝️ 보물지도로', 'go', function () { openArea(step.world || step.mode); }));
    }
    card.appendChild(mkBtn('🏠 홈으로', 'home', function () { setScreen('home'); }));
    panel.appendChild(card);

    sfx('win');
    confetti(34);
    paintProgress();
  }

  /* ═══════════════════════════════════════════════════════════
     미니게임
     ═══════════════════════════════════════════════════════════ */
  function stopGameTimers() {
    if (!GAME) return;
    if (GAME.tick) { clearInterval(GAME.tick); GAME.tick = null; }
    if (GAME.hold) { clearTimeout(GAME.hold); GAME.hold = null; }
  }

  var GAME_LBL = { add: '➕ 더하기', sub: '➖ 빼기', mul: '✖️ 곱하기', div: '➗ 나누기', mix: '🎲 사칙연산 섞어서' };
  var GAME_KIND_LBL = { add: '➕ 더하기', sub: '➖ 빼기', mul: '✖️ 곱하기', div: '➗ 나누기' };
  var GAME_MODES = ['add', 'sub', 'mul', 'div', 'mix'];

  function renderGameList() {
    if (GAME) { stopGameTimers(); GAME = null; }
    $('gamePlay').classList.add('hidden');
    $('gamePlay').innerHTML = '';
    $('gameList').classList.remove('hidden');
    $('gameTitle').textContent = '🎮 게임 놀이터';
    $('gameSub').textContent = '사칙연산을 게임으로 익혀요';
    $('gameStar').textContent = String(state.stars);

    var box = $('gameList');
    box.innerHTML = '';

    var bb = state.games.balloon.best;
    var bestAll = 0;
    for (var bi = 0; bi < GAME_MODES.length; bi++) bestAll = Math.max(bestAll, bb[GAME_MODES[bi]] || 0);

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
    box.appendChild(gameModeRow(startBalloon, 'balloon'));

    var c2 = h('button', 'gcard');
    c2.type = 'button';
    c2.id = 'gameMatchCard';
    c2.appendChild(h('span', 'gi', '🃏'));
    var t2 = h('span', 'gt');
    t2.appendChild(h('b', '', '짝꿍 카드 맞추기'));
    t2.appendChild(h('span', '', '식 카드와 답 카드를 짝지어요 · 6쌍'));
    c2.appendChild(t2);
    c2.appendChild(h('span', 'gbest', state.games.match.bestMoves > 0 ? '최고 ' + state.games.match.bestMoves + '번' : '도전!'));
    c2.addEventListener('click', function () { startMatch('mix'); });
    box.appendChild(c2);
    box.appendChild(gameModeRow(startMatch, 'match'));

    box.appendChild(h('p', 'gtip', '모드를 골라서 시작해요 · 점수와 최고 기록은 이 기기에 저장돼요.'));
  }

  function gameModeRow(start, tag) {
    var row = h('div', 'pctrl');
    row.style.marginTop = '-4px';
    row.setAttribute('data-gamemode', tag);
    for (var i = 0; i < GAME_MODES.length; i++) {
      (function (mode) {
        var b = chip(GAME_LBL[mode], false, function () { start(mode); });
        b.setAttribute('data-mode', mode);
        row.appendChild(b);
      })(GAME_MODES[i]);
    }
    return row;
  }

  function pickKind(mode) {
    if (mode !== 'mix') return mode;
    return ['add', 'sub', 'mul', 'div'][Math.floor(Math.random() * 4)];
  }
  function makeQuestion(kind) {
    var a, b, ans, expr;
    if (kind === 'add') {
      a = 11 + Math.floor(Math.random() * 68);
      b = 2 + Math.floor(Math.random() * 7);
      ans = a + b;
      expr = a + ' + ' + b + ' = ?';
    } else if (kind === 'sub') {
      a = 21 + Math.floor(Math.random() * 68);
      b = 2 + Math.floor(Math.random() * 7);
      ans = a - b;
      expr = a + ' - ' + b + ' = ?';
    } else if (kind === 'mul') {
      a = 2 + Math.floor(Math.random() * 8);
      b = 2 + Math.floor(Math.random() * 8);
      ans = a * b;
      expr = a + ' × ' + b + ' = ?';
    } else {
      b = 2 + Math.floor(Math.random() * 8);
      ans = 2 + Math.floor(Math.random() * 8);
      a = b * ans;
      expr = a + ' ÷ ' + b + ' = ?';
    }
    return { a: a, b: b, answer: ans, expr: expr, kind: kind };
  }

  /* ── 풍선 팡팡 ── */
  function pickWrong(ans, a, b) {
    var cand = [ans + a, ans - a, ans + b, ans - b, ans + 10, ans - 10, ans + 1, ans - 1, ans + 2];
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
      var kind = pickKind(mode);
      var base = makeQuestion(kind);
      var wrong = pickWrong(base.answer, base.a, base.b);
      qs.push({ expr: base.expr, answer: base.answer, choices: shuffle([base.answer].concat(wrong)), kind: kind });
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
    $('gameSub').textContent = GAME_LBL[mode] + ' 10문제';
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
    card.appendChild(h('div', 'gqq', (GAME_KIND_LBL[q.kind] || '') + ' · 문제 ' + (g.qi + 1)));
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

    box.appendChild(h('p', 'gtip', '12초 안에 풍선을 눌러요. 연속으로 맞히면 콤보 보너스!'));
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
      if (fb) { fb.className = 'gfb good'; fb.textContent = g.combo >= 3 ? ('🎈 콤보 ' + g.combo + '! +' + (10 + Math.min(g.combo - 1, 5) * 2) + '점') : '🎈 정답! +10점'; }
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
  function makeMatchPairs(mode) {
    var pairs = [], used = {}, guard = 0;
    while (pairs.length < 6 && guard++ < 600) {
      var kind = pickKind(mode);
      var base = makeQuestion(kind);
      if (used[base.answer]) continue;
      used[base.answer] = true;
      pairs.push({ key: base.answer, expr: base.expr.replace(' = ?', ''), ans: base.answer });
    }
    return pairs;
  }

  function startMatch(mode) {
    stopGameTimers();
    mode = mode || 'mix';
    var pairs = makeMatchPairs(mode);
    var deck = [];
    for (var i = 0; i < pairs.length; i++) {
      deck.push({ key: pairs[i].key, text: pairs[i].expr, kind: 'expr' });
      deck.push({ key: pairs[i].key, text: String(pairs[i].ans), kind: 'ans' });
    }
    shuffle(deck);
    GAME = {
      kind: 'match', mode: mode, deck: deck, up: [], done2: {}, matched: 0,
      moves: 0, secs: 0, finished: false, hold: null, tick: null
    };
    $('gameList').classList.add('hidden');
    $('gamePlay').classList.remove('hidden');
    $('gameTitle').textContent = '🃏 짝꿍 카드';
    $('gameSub').textContent = GAME_LBL[mode] + ' · 식과 답을 짝지어요';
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
    card.appendChild(mkBtn('🔁 한 번 더 하기', 'go', function () { startMatch(g.mode); }));
    card.appendChild(mkBtn('🎮 다른 게임 고르기', 'again', function () { renderGameList(); }));
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () { setScreen('home'); }));
    box.appendChild(card);
  }

  /* ═══════════════════════════════════════════════════════════
     원리 영상
     ═══════════════════════════════════════════════════════════ */
  /* ═══════════════════════════════════════════════════════════
     원리 영상 — 28편 썸네일 그리드 (한 유닛만 골라서도 볼 수 있음)
     ═══════════════════════════════════════════════════════════ */
  function renderVideoList() {
    var box = $('videoList');
    if (!box) return;
    box.innerHTML = '';
    var unit = (view.videoStep && D.stepsById[view.videoStep]) ? D.stepsById[view.videoStep] : null;
    var items = [];
    var si, i;
    if (unit) {
      var ids = unit.videos || [];
      for (i = 0; i < ids.length; i++) {
        var v = videoById(ids[i]);
        if (v) items.push({ v: v, st: unit });
      }
    } else {
      for (si = 0; si < D.steps.length; si++) {
        var list = D.steps[si].videos || [];
        for (i = 0; i < list.length; i++) {
          var v2 = videoById(list[i]);
          if (v2) items.push({ v: v2, st: D.steps[si] });
        }
      }
    }

    if ($('videoTitle')) {
      $('videoTitle').textContent = unit ? '🎬 ' + unit.no + '. ' + unit.title : '🎬 원리 영상';
    }
    if ($('videoSub')) {
      $('videoSub').textContent = unit
        ? '이 유닛 원리 영상 ' + items.length + '편'
        : '짧고 쉬운 설명 영상 ' + (D.videos ? D.videos.length : items.length) + '편';
    }
    if ($('videoIntro')) {
      $('videoIntro').textContent = unit
        ? '영상을 먼저 보고 아래에서 직접 눌러 보면 훨씬 잘 기억돼요. 카드를 누르면 바로 재생돼요.'
        : '영상을 먼저 보고 놀이터에서 직접 눌러 보면 훨씬 잘 기억돼요. 카드를 누르면 바로 재생돼요.';
    }

    for (i = 0; i < items.length; i++) {
      (function (it) {
        var v = it.v;
        var b = h('button', 'vcell');
        b.type = 'button';
        b.setAttribute('data-video', v.id);
        b.setAttribute('data-step', it.st.id);
        b.setAttribute('aria-label', v.title + ' 영상 재생');

        var thumbWrap = h('span', 'vthumbwrap');
        var img = document.createElement('img');
        img.className = 'vthumb';
        img.loading = 'lazy';
        img.alt = '';
        img.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg';
        thumbWrap.appendChild(img);
        thumbWrap.appendChild(h('span', 'play', '▶'));
        b.appendChild(thumbWrap);

        b.appendChild(h('span', 'vt', v.title));
        b.appendChild(h('span', 'vsub', (it.st.no ? it.st.no + '유닛 · ' : '') + stepShort(it.st)));
        var lv = v.level === '쉬움' ? ' easy' : (v.level === '어려움' ? ' hard' : '');
        b.appendChild(h('span', 'vtag' + lv, v.tag || v.level || '원리'));
        b.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          sfx('tap');
          openVideo(v.id);
        });
        box.appendChild(b);
      })(items[i]);
    }

    if (unit) {
      var foot = h('p', 'foot');
      var allBtn = mkBtn('🎬 모든 영상 보기', 'linkbtn', function () {
        view.videoStep = null;
        renderVideoList();
      });
      foot.appendChild(allBtn);
      box.appendChild(foot);
    }
    if ($('videoTip')) {
      $('videoTip').textContent = items.length
        ? '영상은 유튜브에 있어요. 인터넷이 필요해요.'
        : '이 유닛에 연결된 영상이 없어요. 모든 영상에서 찾아보세요.';
    }
  }

  function openVideo(id) {
    var v = videoById(id);
    if (!v) return;
    $('videoModalTitle').textContent = v.title;
    var f = $('videoFrame');
    f.src = embedUrl(v.id, true);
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

  /* ═══════════════════════════════════════════════════════════
     구구단 표(2~9단) & 단별 집중 연습
     ═══════════════════════════════════════════════════════════ */
  var GUGU_DANS = [2, 3, 4, 5, 6, 7, 8, 9];
  var GUGU_NOTE = {
    2: '2씩 커져요 · 두 배',
    3: '3씩 커져요 · 3을 더하기',
    4: '4씩 커져요 · 2단의 두 배',
    5: '5씩 커져요 · 10의 반',
    6: '6씩 커져요 · 5단에 한 번 더',
    7: '7씩 커져요 · 5단에 두 번 더',
    8: '8씩 커져요 · 4단의 두 배',
    9: '9씩 커져요 · 10배에서 하나 빼기'
  };

  function guguModeLabel(mode) { return mode === 'random' ? '전체 랜덤' : String(mode) + '단'; }

  function renderGugu() {
    if (!$('guguTable')) return;
    $('guguStar').textContent = String(state.stars);
    var t = view.gtab === 'drill' ? 'drill' : 'table';
    $('tabGuguTable').classList.toggle('on', t === 'table');
    $('tabGuguDrill').classList.toggle('on', t === 'drill');
    $('guguTable').classList.toggle('hidden', t !== 'table');
    $('guguDrill').classList.toggle('hidden', t !== 'drill');
    if (t === 'table') renderGuguTable(); else renderGuguDrill();
  }

  function switchGuguTab(tab) {
    guguClearAdvance();
    view.gtab = tab === 'drill' ? 'drill' : 'table';
    renderGugu();
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  /* ── 표 : 2~9단 탭 + 칸 누르기 + 큰 설명 ── */
  function renderGuguTable() {
    var box = $('guguTable');
    if (!box) return;
    box.innerHTML = '';
    var card = h('div', 'pcard');

    var pick = h('div', 'chips');
    for (var d = 0; d < GUGU_DANS.length; d++) {
      (function (dan) {
        var b = chip(dan + '단', GUGU.dan === dan, function () {
          GUGU.dan = dan; GUGU.cell = 0; renderGuguTable();
        });
        b.setAttribute('data-dan', String(dan));
        pick.appendChild(b);
      })(GUGU_DANS[d]);
    }
    card.appendChild(pick);
    card.appendChild(h('p', 'pintro', GUGU.dan + '단 · ' + (GUGU_NOTE[GUGU.dan] || '') + ' — 칸을 누르면 크게 보여요'));

    var grid = h('div', 'gg-grid');
    for (var b2 = 1; b2 <= 9; b2++) {
      (function (bb) {
        var on = GUGU.cell === bb - 1;
        var cell = mkBtn('', 'gg-cell' + (on ? ' on' : ''), function () {
          GUGU.cell = bb - 1; renderGuguTable();
        });
        cell.setAttribute('data-cell', String(bb - 1));
        cell.setAttribute('aria-label', GUGU.dan + ' 곱하기 ' + bb + ' 는 ' + (GUGU.dan * bb));
        cell.appendChild(h('span', 'ggx', GUGU.dan + ' × ' + bb));
        cell.appendChild(h('span', 'ggy', String(GUGU.dan * bb)));
        grid.appendChild(cell);
      })(b2);
    }
    card.appendChild(grid);
    card.appendChild(guguDetail(GUGU.dan, GUGU.cell + 1));
    box.appendChild(card);
  }

  function guguDetail(a, b) {
    var p = a * b;
    var wrap = h('div', 'gg-detail');
    wrap.appendChild(h('div', 'gg-eq', a + ' × ' + b + ' = ' + p));

    var vis = h('div', 'gg-dots');
    var grid = h('div', 'dotgrid');
    grid.style.gridTemplateColumns = 'repeat(' + a + ', 11px)';
    for (var i = 0; i < p; i++) grid.appendChild(h('i'));
    vis.appendChild(grid);
    wrap.appendChild(vis);

    var why = h('div', 'gg-why');
    why.appendChild(h('p', '', a + '씩 ' + b + '번 모으면 ' + p + cop(p) + '!'));
    if (b > 1) why.appendChild(h('p', '', a + ' × ' + (b - 1) + ' = ' + (a * (b - 1)) + '에 ' + a + josa(a, 'eul') + ' 하나 더한 수'));
    if (a === 9) why.appendChild(h('p', '', '꿀팁: 10 × ' + b + ' = ' + (10 * b) + '에서 ' + b + '만큼 빼도 돼요'));
    else if (a === 5) why.appendChild(h('p', '', '꿀팁: 10 × ' + b + ' = ' + (10 * b) + '의 반이에요'));
    else if (a === 4 || a === 8) why.appendChild(h('p', '', '꿀팁: ' + (a / 2) + '단의 두 배예요'));
    else if (a === 6 || a === 7) why.appendChild(h('p', '', '꿀팁: 5 × ' + b + ' = ' + (5 * b) + '에 ' + ((a - 5) * b) + josa((a - 5) * b, 'eul') + ' 더해도 돼요'));
    wrap.appendChild(why);
    return wrap;
  }

  /* ── 단별 집중 연습 ── */
  function renderGuguDrill() {
    var box = $('guguDrill');
    if (!box) return;
    box.innerHTML = '';
    var d = GUGU.drill;
    if (!d) { box.appendChild(guguSetup()); return; }
    if (d.qi >= d.qs.length) { box.appendChild(guguResult()); return; }
    box.appendChild(guguPlay());
  }

  function guguSetup() {
    var card = h('div', 'pcard');
    card.appendChild(h('p', 'pintro', '한 단씩 골라 9문제를 풀어 보세요. 답은 아래 숫자 키패드로 눌러요. 맞히면 저절로 다음 문제로 넘어가요.'));

    var pick = h('div', 'chips');
    for (var i = 0; i < GUGU_DANS.length; i++) {
      (function (dan) {
        var b = chip(dan + '단만', GUGU.mode === String(dan), function () {
          GUGU.mode = String(dan); renderGuguDrill();
        });
        b.setAttribute('data-gmode', String(dan));
        pick.appendChild(b);
      })(GUGU_DANS[i]);
    }
    var br = chip('🎲 전체 랜덤', GUGU.mode === 'random', function () { GUGU.mode = 'random'; renderGuguDrill(); });
    br.setAttribute('data-gmode', 'random');
    pick.appendChild(br);
    card.appendChild(pick);

    var g = state.gugudan;
    card.appendChild(h('div', 'totalbox', guguModeLabel(GUGU.mode) + ' · 최고 ' + (g.best[GUGU.mode] || 0) + '/9 · 연습 ' + g.plays + '번'));
    var start = mkBtn('🚀 9문제 시작', 'nextbtn', function () { startGuguDrill(GUGU.mode); });
    start.id = 'guguStart';
    card.appendChild(start);
    card.appendChild(h('p', 'ktip', '모은 별 ' + g.stars + '개 · 맞힌 문제 ' + g.correct + ' / ' + g.total));
    return card;
  }

  function guguPlay() {
    var d = GUGU.drill;
    var q = d.qs[d.qi];
    var card = h('div', 'pcard');

    var top = h('div', 'qtop');
    var dots = h('div', 'dots');
    for (var i = 0; i < d.qs.length; i++) {
      var cls = 'dot';
      if (i < d.qi || (i === d.qi && d.locked)) cls += ' ok';
      if (i === d.qi && !d.locked) cls += ' on';
      dots.appendChild(h('span', cls));
    }
    top.appendChild(dots);
    top.appendChild(h('span', 'qmeta', '문제 ' + (d.qi + 1) + ' / ' + d.qs.length));
    card.appendChild(top);

    card.appendChild(h('span', 'qbadge', guguModeLabel(d.mode)));
    card.appendChild(h('p', 'qtext expr', q.a + ' × ' + q.b + ' = ?'));

    var rows = h('div', 'frows');
    var line = h('div', 'frow grow');
    var blank = mkBtn(d.entries ? String(d.entries) : '?', 'blank big' + (d.entries ? ' on' : ''), function () { /* 키패드로 입력 */ });
    blank.id = 'guguBlank';
    blank.setAttribute('data-b', '0');
    line.appendChild(blank);
    rows.appendChild(line);
    card.appendChild(rows);

    card.appendChild(guguKeypad());
    var fb = h('div', 'fb hidden');
    fb.id = 'guguFb';
    card.appendChild(fb);

    var hintBox = h('div', 'hintbox hidden');
    hintBox.id = 'guguHint';
    hintBox.appendChild(h('span', 'htx', guguHint(q.a, q.b)));
    var hintBtn = mkBtn('💡 힌트', 'hintbtn', function () { toggleHint(hintBox, hintBtn); });
    hintBtn.id = 'guguHintBtn';
    hintBtn.style.marginTop = '10px';
    card.appendChild(hintBtn);
    card.appendChild(hintBox);

    var next = mkBtn('다음 문제 →', 'nextbtn hidden', function () { guguNext(); });
    next.id = 'guguNext';
    card.appendChild(next);
    card.appendChild(h('p', 'ktip', '숫자를 누르면 답이 써져요 · 맞히면 저절로 다음 문제로 넘어가요'));

    if (d.locked) {
      fb.className = 'fb good';
      fb.innerHTML = '<b>🎉 정답이에요!</b>' + q.a + ' × ' + q.b + ' = ' + (q.a * q.b) + '예요.';
      next.classList.remove('hidden');
      next.textContent = d.qi === d.qs.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      guguArmAdvance(d.qi);      /* 다른 화면을 들렀다 돌아와도 이어서 자동으로 넘어가요 */
    }
    return card;
  }

  function guguKeypad() {
    var pad = h('div', 'keypad' + (GUGU.drill && GUGU.drill.locked ? ' lock' : ''));
    pad.id = 'guguKeypad';
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    for (var i = 0; i < keys.length; i++) {
      (function (k) {
        var cls = 'kkey' + (k === 'del' ? ' del' : (k === 'ok' ? ' ok' : ''));
        var b = mkBtn(k === 'del' ? '← 지우기' : (k === 'ok' ? '확인' : k), cls, function () { guguPress(k); });
        b.setAttribute('data-key', k);
        pad.appendChild(b);
      })(keys[i]);
    }
    return pad;
  }

  function guguHint(a, b) {
    if (b === 1) return '어떤 수든 한 번 있으면 그 수 그대로예요. 답을 써 보세요.';
    var prev = a * (b - 1);
    if (a === 9) return '9단은 10배에서 하나 빼요. 10 × ' + b + ' = ' + (10 * b) + ' 에서 ' + b + '만큼 빼 보세요.';
    if (a === 5) return '5단은 10의 반이에요. 10 × ' + b + ' = ' + (10 * b) + '의 반을 생각해 보세요.';
    if (a === 2) return '2단은 두 배예요. ' + b + ' + ' + b + '를 해 보세요.';
    return (b - 1) + '번째 답 ' + prev + ' 에 ' + a + '을 하나 더해 보세요.';
  }

  function guguPress(k) {
    var d = GUGU.drill;
    if (!d || d.locked || d.qi >= d.qs.length) return;
    if (k === 'ok') { guguSubmit(); return; }
    if (k === 'del') { d.entries = String(d.entries || '').slice(0, -1); refreshGuguBlank(); return; }
    if (!/^[0-9]$/.test(k)) return;
    if (String(d.entries || '').length >= 3) d.entries = '';
    d.entries = String(d.entries || '') + k;
    refreshGuguBlank();
    /* 누른 순간 답이 맞으면 '확인' 없이 바로 정답 처리 → 잠시 뒤 자동으로 다음 문제.
       두 자리 답(14·56 등)은 첫 자리만으로는 아직 맞지 않으므로 다음 자리를 기다린다. */
    var q = d.qs[d.qi];
    if (q && Number(d.entries) === q.a * q.b) guguSubmit();
  }

  /* 정답 피드백을 잠깐 보여 준 뒤 다음 문제(마지막이면 결과)로 넘어가는 타이머 */
  function guguArmAdvance(qi) {
    guguClearAdvance();
    GUGU.advance = setTimeout(function () {
      GUGU.advance = null;
      var d = GUGU.drill;
      if (!d || !d.locked || d.qi !== qi) return;      /* 이미 넘어갔거나 다른 문제 */
      if (view.screen !== 'gugu' || view.gtab !== 'drill') return;
      guguNext();
    }, GUGU_ADVANCE_MS);
  }

  function guguClearAdvance() {
    if (GUGU.advance) { clearTimeout(GUGU.advance); GUGU.advance = null; }
  }

  function refreshGuguBlank() {
    var el = $('guguBlank');
    var d = GUGU.drill;
    if (!el || !d) return;
    el.textContent = d.entries ? String(d.entries) : '?';
    el.className = 'blank big' + (d.entries ? ' on' : (d.locked ? ' ok' : ' q'));
  }

  function guguSoft(msg) {
    var fb = $('guguFb');
    if (!fb) return;
    fb.className = 'fb soft';
    fb.textContent = msg;
  }

  function guguSubmit() {
    var d = GUGU.drill;
    if (!d || d.locked) return;
    var q = d.qs[d.qi];
    if (!q) return;
    if (!d.entries) { guguSoft('숫자를 눌러 답을 써 보세요'); return; }
    var fb = $('guguFb');
    if (Number(d.entries) === q.a * q.b) {
      d.locked = true;
      d.correct++;
      if (fb) {
        fb.className = 'fb good';
        fb.innerHTML = '<b>' + (d.tries[d.qi] ? '👏 다시 찾았네요! 좋아요!' : '🎉 정답이에요! 멋져요!') + '</b>' + q.a + ' × ' + q.b + ' = ' + (q.a * q.b) + '예요.';
      }
      var blank = $('guguBlank');
      if (blank) blank.className = 'blank big ok';
      var pad = $('guguKeypad');
      if (pad) pad.classList.add('lock');
      var next = $('guguNext');
      if (next) {
        next.classList.remove('hidden');
        next.textContent = d.qi === d.qs.length - 1 ? '🌟 결과 보기' : '다음 문제 →';
      }
      guguArmAdvance(d.qi);      /* 확인을 눌렀든 숫자로 맞혔든 잠시 뒤 자동 넘김 */
    } else {
      d.tries[d.qi] = (d.tries[d.qi] || 0) + 1;
      if (fb) {
        fb.className = 'fb bad';
        fb.innerHTML = '<b>아쉬워요, 괜찮아요! 힌트를 보고 다시 해 봐요 💛</b>';
      }
      var hb = $('guguHint');
      if (hb) hb.classList.remove('hidden');
      var hbtn = $('guguHintBtn');
      if (hbtn) hbtn.textContent = '💡 힌트 닫기';
    }
  }

  function guguNext() {
    guguClearAdvance();
    var d = GUGU.drill;
    if (!d) return;
    if (d.qi < d.qs.length - 1) {
      d.qi++;
      d.locked = false;
      d.entries = '';
      renderGuguDrill();
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
    } else {
      d.qi = d.qs.length;
      finishGuguDrill();
    }
  }

  function startGuguDrill(mode) {
    guguClearAdvance();
    var m = /^([2-9]|random)$/.test(String(mode)) ? String(mode) : 'random';
    var qs = [];
    var i;
    if (m === 'random') {
      for (i = 0; i < 9; i++) qs.push({ a: 2 + Math.floor(Math.random() * 8), b: 1 + Math.floor(Math.random() * 9) });
    } else {
      var a = Number(m);
      for (i = 1; i <= 9; i++) qs.push({ a: a, b: i });
    }
    GUGU.mode = m;
    GUGU.drill = { mode: m, qs: qs, qi: 0, correct: 0, tries: {}, entries: '', locked: false };
    view.gtab = 'drill';
    renderGugu();
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  function finishGuguDrill() {
    var d = GUGU.drill;
    if (!d) return;
    var stars = d.correct >= 9 ? 3 : d.correct >= 7 ? 2 : 1;
    var g = state.gugudan;
    g.plays++;
    g.correct += d.correct;
    g.total += d.qs.length;
    g.stars += stars;
    g.lastStars = stars;
    g.lastMode = d.mode;
    if (d.correct > (g.best[d.mode] || 0)) g.best[d.mode] = d.correct;
    saveState();
    renderGugu();
  }

  function guguResult() {
    var d = GUGU.drill;
    var g = state.gugudan;
    var stars = g.lastStars;
    var card = h('div', 'done');
    card.appendChild(h('div', 'bigstar', '🌟'));
    card.appendChild(h('h2', '', guguModeLabel(d.mode) + ' 연습 끝!'));
    card.appendChild(h('p', '', d.qs.length + '문제 중 ' + d.correct + '문제를 맞혔어요'));
    var line = h('p', '');
    var sl = '';
    for (var i = 0; i < 3; i++) sl += '<span class="star' + (i < stars ? ' on' : '') + '">★</span>';
    line.innerHTML = sl;
    card.appendChild(line);
    card.appendChild(h('div', 'sc', '별 ' + stars + '개 · 최고 ' + (g.best[d.mode] || 0) + '/9 · 모두 ' + g.stars + '개 모았어요'));
    var again = mkBtn('🔁 한 번 더 하기', 'go', function () { startGuguDrill(d.mode); });
    again.id = 'guguAgain';
    card.appendChild(again);
    var toTable = mkBtn('📊 구구단 표로 보기', 'again', function () {
      GUGU.drill = null;
      switchGuguTab('table');
    });
    card.appendChild(toTable);
    card.appendChild(mkBtn('🏠 놀이터로 돌아가기', 'home', function () {
      GUGU.drill = null;
      setScreen('home');
    }));
    return card;
  }

  /* ───────────── 이벤트 연결 (v10) ───────────── */
  function bindClick(id, fn) {
    var el = $(id);
    if (el) el.addEventListener('click', fn);
  }

  /* 초대형 CTA : 추천 유닛으로 바로 (멈춘 문제가 있으면 그 문제부터) */
  bindClick('ctaAdventure', function () {
    var r = recommend();
    sfx('tap');
    vibrate(14);
    if (!r.step) return;
    if (r.allDone) { openArea(r.step.world || r.step.mode); return; }
    if (r.resume) openStep(r.step.id, r.tab, { qi: r.qi, score: r.score });
    else openStep(r.step.id, 'principle');
  });

  /* 보물지도 ← 홈 */
  bindClick('btnMapBack', function () { setScreen('home'); });

  /* 학습·퀴즈 ← 보물지도 */
  $('btnBack').addEventListener('click', function () {
    var st = D.stepsById[view.stepId];
    if (st && !state.done[st.id]) rememberProgress();
    if (st) openArea(st.world || st.mode);
    else setScreen('home');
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

  /* 하단 고정 4탭 */
  function goNav(name) {
    closeSheet();
    if (name === 'video') view.videoStep = null;
    if (name === 'home') { setScreen('home'); return; }
    if (name === 'gugu') { setScreen('gugu'); return; }
    if (name === 'game') { setScreen('game'); return; }
    if (name === 'video') { setScreen('video'); return; }
  }
  var NAV_IDS = [['navHome', 'home'], ['navGugu', 'gugu'], ['navGame', 'game'], ['navVideo', 'video']];
  for (var ni = 0; ni < NAV_IDS.length; ni++) {
    (function (id, name) {
      bindClick(id, function () { sfx('tap'); goNav(name); });
    })(NAV_IDS[ni][0], NAV_IDS[ni][1]);
  }

  /* 바텀시트 : 원리 / 문제 / 영상 */
  bindClick('sheetClose', function () { sfx('tap'); closeSheet(); });
  bindClick('sheetScrim', function () { closeSheet(); });
  bindClick('sheetPrinciple', function () {
    if (!sheetStepId) return;
    var id = sheetStepId;
    sfx('tap');
    closeSheet();
    openStep(id, 'principle');
  });
  bindClick('sheetQuiz', function () {
    if (!sheetStepId) return;
    var id = sheetStepId;
    sfx('tap');
    closeSheet();
    openStep(id, 'quiz');
  });
  bindClick('sheetVideo', function () {
    if (!sheetStepId) return;
    var id = sheetStepId;
    sfx('tap');
    closeSheet();
    openUnitVideos(id);
  });

  /* 한 유닛의 원리 영상만 모아 보기 */
  function openUnitVideos(stepId) {
    var st = D.stepsById[stepId];
    if (!st) return;
    view.videoStep = stepId;
    setScreen('video');
    var first = (st.videos || [])[0];
    if (first && $('videoList') && !$('videoList').querySelector('.vcell')) {
      /* 연결된 영상이 하나도 없을 때만 모든 영상으로 되돌린다 */
      view.videoStep = null;
      renderVideoList();
    }
  }

  /* 게임 · 영상 · 구구단 화면의 🏠 */
  $('btnGameBack').addEventListener('click', function () {
    if (GAME) { stopGameTimers(); GAME = null; renderGameList(); }
    else setScreen('home');
  });
  $('btnVideoBack').addEventListener('click', function () { view.videoStep = null; setScreen('home'); });
  bindClick('btnGuguBack', function () {
    GUGU.drill = null;
    setScreen('home');
  });
  bindClick('tabGuguTable', function () { switchGuguTab('table'); });
  bindClick('tabGuguDrill', function () { switchGuguTab('drill'); });

  /* 영상 모달 */
  $('videoClose').addEventListener('click', function () { closeVideo(); });
  $('videoModal').addEventListener('click', function (ev) {
    if (ev.target === this) closeVideo();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'Escape') {
      if (!$('videoModal').classList.contains('hidden')) { closeVideo(); return; }
      if (isSheetOpen()) closeSheet();
    }
  });

  /* 숫자 키패드를 대신할 물리 키보드 입력(태블릿 키보드·테스트용) */
  document.addEventListener('keydown', function (ev) {
    if (!ev || !quiz || view.screen !== 'stage' || view.tab !== 'quiz') return;
    var q = currentQ();
    if (!q || (q.type || 'mc') === 'mc' || quiz.locked) return;
    if (/^[0-9]$/.test(ev.key)) { pressKey(ev.key); if (ev.preventDefault) ev.preventDefault(); }
    else if (ev.key === 'Backspace') { pressKey('del'); if (ev.preventDefault) ev.preventDefault(); }
    else if (ev.key === 'Enter') { pressKey('ok'); if (ev.preventDefault) ev.preventDefault(); }
  });

  /* 구구단 연습 화면의 키보드 입력 */
  document.addEventListener('keydown', function (ev) {
    if (!ev || view.screen !== 'gugu' || view.gtab !== 'drill' || !GUGU.drill) return;
    if (GUGU.drill.qi >= GUGU.drill.qs.length) return;
    if (/^[0-9]$/.test(ev.key)) { guguPress(ev.key); if (ev.preventDefault) ev.preventDefault(); }
    else if (ev.key === 'Backspace') { guguPress('del'); if (ev.preventDefault) ev.preventDefault(); }
    else if (ev.key === 'Enter') { guguPress('ok'); if (ev.preventDefault) ev.preventDefault(); }
  });

  /* ───────────── 시작 ───────────── */
  renderHome();
  setScreen('home');

  /* 테스트·디버그용 최소 공개(앱 동작에는 영향 없음) */
  window.UniMath = {
    KEY: KEY,
    OLD_KEY: OLD_KEY,
    data: D,
    profiles: function () {
      return PROFILE_IDS.map(function (id) {
        return { id: id, name: PROFILE_INFO[id].name, stars: profileStars(id), active: id === activeProfile };
      });
    },
    activeProfile: function () { return activeProfile; },
    switchProfile: switchProfile,
    adventure: function () { return state.adventure ? JSON.parse(JSON.stringify(state.adventure)) : null; },
    cleared: function () { return JSON.parse(JSON.stringify(state.cleared)); },
    story: function (worldId, kind, n) { return charLine(worldById(worldId || view.filter), kind || 'enter', n || 0); },
    worldName: function (worldId) { var w = worldById(worldId || view.filter); return w ? w.emoji + ' ' + w.name : ''; },
    storageRoot: function () { return JSON.parse(JSON.stringify(ROOT)); },
    migrated: function () { return migratedFrom; },
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    openStep: openStep,
    currentStep: function () { return view.stepId; },
    stepStar: stepStar,
    totalStars: function () { return state.stars; },
    showScreen: setScreen,
    filter: function (m) { view.filter = m; renderHome(); return view.filter; },
    lessonVideos: function (stepId) {
      var st = D.stepsById[stepId];
      return st ? (st.videos || []).slice() : null;
    },
    tip: function (stepId) {
      var st = D.stepsById[stepId];
      return st ? (st.tip || '') : null;
    },
    startBalloon: startBalloon,
    answerBalloon: answerBalloon,
    nextBalloon: nextBalloon,
    startMatch: startMatch,
    flipCard: flipMatchCard,
    openVideo: openVideo,
    closeVideo: closeVideo,
    pressKey: pressKey,
    submit: submitAnswer,
    entries: function () { return quiz ? JSON.parse(JSON.stringify(entriesFor(quiz.qi))) : {}; },
    sign: function () { var q = currentQ(); return q ? signOf(q) : '-'; },
    toggleSign: function () {
      var q = currentQ();
      if (!q || !q.sign) return '-';
      quiz.signs[quiz.qi] = signOf(q) === '-' ? '+' : '-';
      refreshBlanks();
      return signOf(q);
    },
    question: function () {
      var q = currentQ();
      if (!q) return null;
      return { type: q.type || 'mc', qi: quiz.qi, q: q.q, sign: q.sign ? signOf(q) : null, answers: q.answers || null };
    },
    validate: function (qi, vals, sign) {
      var st = D.stepsById[view.stepId];
      var q = st && st.questions[qi];
      return q ? validateBlanks(q, vals, sign || '-') : false;
    },
    hintVisual: function (stepId, qi) {
      var st = D.stepsById[stepId];
      if (!st) return null;
      return buildHintVisual(st.questions[qi].visualHint);
    },
    game: function () {
      if (!GAME) return null;
      var g = { kind: GAME.kind, qi: GAME.qi, score: GAME.score, combo: GAME.combo, moves: GAME.moves, secs: GAME.secs, finished: !!GAME.finished || !!GAME.done };
      if (GAME.kind === 'balloon') {
        g.answer = GAME.qs[GAME.qi] ? GAME.qs[GAME.qi].answer : null;
        g.total = GAME.qs.length;
        g.mode = GAME.mode;
        g.kinds = GAME.qs.map(function (x) { return x.kind; });
        g.exprs = GAME.qs.map(function (x) { return x.expr; });
      }
      if (GAME.kind === 'match') {
        g.matched = GAME.matched;
        g.mode = GAME.mode;
        g.deck = GAME.deck.map(function (c) { return c.text; });
        g.deckKind = GAME.deck.map(function (c) { return c.kind; });
      }
      return g;
    },
    flushTimers: function () {
      if (!GAME) return;
      if (GAME.hold) { clearTimeout(GAME.hold); GAME.hold = null; }
      if (GAME.kind === 'match' && GAME.up.length === 2) { GAME.up = []; renderMatch(); }
    },
    stopGame: function () { stopGameTimers(); GAME = null; },
    /* v5~v6 : 구구단 표 & 단별 연습 */
    showGugu: function (tab) {
      if (tab === 'table' || tab === 'drill') view.gtab = tab;
      setScreen('gugu');
    },
    guguTab: function (tab) { switchGuguTab(tab); },
    pickDan: function (dan) {
      var v = Number(dan);
      if (GUGU_DANS.indexOf(v) < 0) return null;
      GUGU.dan = v; GUGU.cell = 0;
      renderGugu();
      return v;
    },
    pickCell: function (b) {
      var v = Number(b);
      if (!(v >= 1 && v <= 9)) return null;
      GUGU.cell = v - 1;
      renderGugu();
      return { dan: GUGU.dan, b: v, answer: GUGU.dan * v };
    },
    guguCell: function () { return { dan: GUGU.dan, b: GUGU.cell + 1, answer: GUGU.dan * (GUGU.cell + 1) }; },
    startGugu: startGuguDrill,
    guguKey: guguPress,
    guguNext: guguNext,
    gugu: function () {
      var d = GUGU.drill;
      if (!d) return null;
      var q = d.qs[d.qi] || null;
      return {
        mode: d.mode, qi: d.qi, total: d.qs.length, correct: d.correct,
        locked: !!d.locked, entries: d.entries,
        a: q ? q.a : null, b: q ? q.b : null, answer: q ? q.a * q.b : null
      };
    },
    guguState: function () { return JSON.parse(JSON.stringify(state.gugudan)); },
    /* v10 : 홈 타일 · 보물지도 · 바텀시트 · 콤보 */
    tiles: function () {
      return D.modes.map(function (m) {
        var units = modeUnits(m.id), done = modeDone(m.id);
        return { mode: m.id, name: OP_NAME[m.id], emoji: modeEmoji(m.id), done: done, total: units.length };
      });
    },
    recommend: function () {
      var r = recommend();
      return { stepId: r.step ? r.step.id : null, no: r.step ? r.step.no : 0, title: r.step ? r.step.title : '',
               world: r.step ? (r.step.world || r.step.mode) : '', qi: r.qi || 0, tab: r.tab, resume: !!r.resume };
    },
    openArea: openArea,
    area: function () { return view.filter; },
    mapNodes: function () {
      var box = $('stageMap');
      if (!box) return [];
      return Array.prototype.map.call(box.querySelectorAll('.node'), function (n) {
        return {
          stepId: n.getAttribute('data-step'),
          no: Number(n.querySelector('.nno') ? n.querySelector('.nno').textContent : 0),
          done: n.getAttribute('data-done') === '1',
          now: n.classList.contains('is-now'),
          pulse: n.classList.contains('is-now'),
          label: n.querySelector('.nname') ? n.querySelector('.nname').textContent : '',
          stars: n.querySelector('.nstar') ? n.querySelector('.nstar').textContent : '',
          disabled: !!n.disabled
        };
      });
    },
    nodeEl: function (stepId) {
      var box = $('stageMap');
      return box ? box.querySelector('.node[data-step="' + stepId + '"]') : null;
    },
    openSheet: openSheet,
    closeSheet: closeSheet,
    sheet: function () {
      var s = $('nodeSheet');
      var open = !!s && s.classList.contains('open');
      return {
        open: open,
        stepId: open ? s.getAttribute('data-step') || sheetStepId : sheetStepId,
        title: $('sheetTitle') ? $('sheetTitle').textContent : '',
        quizSub: $('sheetQuizSub') ? $('sheetQuizSub').textContent : '',
        buttons: ['sheetPrinciple', 'sheetQuiz', 'sheetVideo'].map(function (id) {
          var el = $(id);
          return { id: id, text: el ? el.textContent.replace(/\s+/g, ' ').trim() : '', step: el ? el.getAttribute('data-step') : null };
        })
      };
    },
    sheetButton: function (which) {
      var map = { principle: 'sheetPrinciple', quiz: 'sheetQuiz', video: 'sheetVideo' };
      var el = $(map[which]);
      if (el) el.click();
    },
    nav: function () {
      var on = document.querySelector('#bottomNav .nav-btn.on');
      return on ? on.getAttribute('data-nav') : '';
    },
    navTo: goNav,
    pressNav: function (name) {
      var map = { home: 'navHome', gugu: 'navGugu', game: 'navGame', video: 'navVideo' };
      var el = $(map[name]);
      if (el) el.click();
    },
    quizState: function () {
      if (!quiz) return null;
      return {
        qi: quiz.qi, score: quiz.score, combo: quiz.combo, bestCombo: quiz.bestCombo, bonus: quiz.bonus,
        locked: !!quiz.locked, answered: answeredCount(), records: JSON.parse(JSON.stringify(quiz.records))
      };
    },
    progress: function () {
      var step = D.stepsById[view.stepId];
      var bar = $('qProgressBar');
      return {
        answered: answeredCount(),
        total: step ? step.questions.length : 0,
        width: bar ? bar.style.width : '',
        text: $('qProgressTxt') ? $('qProgressTxt').textContent : ''
      };
    },
    comboText: function () { return $('comboBadge') ? $('comboBadge').textContent : ''; },
    comboClass: function () { return $('comboBadge') ? $('comboBadge').className : ''; },
    answerOk: function (v) { answerChoice(D.stepsById[view.stepId], currentQ(), v, null, $('panelQuiz').querySelector('.choices'), $('panelQuiz').querySelector('.fb'), $('panelQuiz').querySelector('.nextbtn'), $('panelQuiz').querySelector('.hintbox'), $('panelQuiz').querySelector('.hintbtn')); },
    session: function () { return view.stepId ? sessionStats(D.stepsById[view.stepId]) : null; },
    confettiCount: function () { return document.querySelectorAll('#confetti i').length; },
    flyStars: function () { return document.querySelectorAll('.flystar').length; },
    videoInfo: function () {
      return {
        unit: view.videoStep,
        cells: document.querySelectorAll('#videoList .vcell').length,
        title: $('videoTitle') ? $('videoTitle').textContent : '',
        sub: $('videoSub') ? $('videoSub').textContent : ''
      };
    },
    openUnitVideos: openUnitVideos,
    retry: function () { if (view.stepId) openStep(view.stepId, 'quiz'); },
    areaName: modeName, areaEmoji: modeEmoji, shortTitle: stepShort
  };
})();

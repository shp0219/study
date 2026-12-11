/* 무지개놀이터 — 앱 로직 (v11 · 학습 놀이터 + 라디오 + 역할놀이 채널 통합)
   ─ 학습 놀이터(blocks/)의 모든 영상(넘버블록스·알파블록스·블루이·리틀폭스·닥터 비녹스 …)과
     영어 라디오의 영상(동요·그림책·추천책·내 책·엘리펀트 & 피기 …), BEST 20(20시리즈)을
     한 목록으로 합쳤습니다. 유튜브 영상 ID 가 같으면 한 번만 넣습니다(중복 제거).
   ─ 위쪽에서 ‘종류(블록스·블루이·동요 …)’와 ‘시리즈 하나’를 골라 그 영상만 모아 봅니다.
   ─ 고른 목록 그대로 🔀 랜덤 연속 재생 / ▶ 순서대로 연속 재생. 30분 영어 라디오 코스도 그대로.
   ─ 학습 놀이터의 사이트워드 100단어 · 영상 학습활동(10문제) · 💎 보석 모으기를 그대로 옮겼습니다.
     저장 키(blocks.playground.*)가 같아서 지금까지 모은 보석·기록이 그대로 이어집니다.
   ─ 기기 승인 잠금은 ../gate.js 가 담당합니다(이 파일은 관여하지 않음). */
(function (global) {
  'use strict';

  var RADIO = global.RADIO_DATA || { warm: [], mid: [], main: [], hp: [], ep: [], mine: [] };
  var B20 = (global.BEST20 && global.BEST20.series && global.BEST20.series.length) ? global.BEST20 : null;
  var BD = global.BLOCKS_DATA || null;          /* blocks-data.js — 필요할 때 내려받습니다 */
  var CH = global.CHANNELS || null;             /* channels-data.js — 역할놀이 채널 6곳 */

  /* ───────────── 작은 도우미 ───────────── */
  function $(id) { return global.document.getElementById(id); }
  function setText(id, txt) { var el = $(id); if (el) el.textContent = txt; }
  function show(id, on) { var el = $(id); if (el) el.classList.toggle('hidden', !on); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : String(s));
  }
  function minutes(sec) { return Math.max(1, Math.round((sec || 0) / 60)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var r = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function thumbUrl(v) { return 'https://i.ytimg.com/vi/' + v + '/mqdefault.jpg'; }

  /* ───────────── 저장 (학습 놀이터와 같은 키 → 보석·기록이 그대로 이어짐) ───────────── */
  var K_SEEN = 'blocks.playground.seen.v1';
  var K_BEST = 'blocks.playground.learn.v1';
  var K_GEM = 'blocks.playground.gems.v1';
  var K_VID = 'blocks.playground.video.v1';
  function lsGet(k, d) { try { var v = global.localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { global.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var SEEN = {};
  (function () { var a = lsGet(K_SEEN, []); for (var i = 0; i < a.length; i++) SEEN[a[i]] = 1; })();
  var BEST = lsGet(K_BEST, {}) || {};
  var GEMS = lsGet(K_GEM, {}) || {};
  var VID = lsGet(K_VID, {}) || {};
  function gemCount() { return Object.keys(GEMS).length; }
  function saveGem() { lsSet(K_GEM, GEMS); }
  function saveBest() { lsSet(K_BEST, BEST); }
  function saveVid() { lsSet(K_VID, VID); }
  function saveSeen() { lsSet(K_SEEN, Object.keys(SEEN)); }

  /* ───────────── 소리 · 읽어 주기 ───────────── */
  var AC = null;
  function tone(freq, at, dur, type, vol) {
    try {
      if (!AC) AC = new (global.AudioContext || global.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.value = 0; o.connect(g); g.connect(AC.destination);
      var t = AC.currentTime + at;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || .16, t + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.start(t); o.stop(t + dur + .02);
    } catch (e) {}
  }
  function sndGood() { tone(660, 0, .16); tone(880, .13, .2); }
  function sndBad() { tone(220, 0, .18, 'triangle', .12); tone(180, .12, .22, 'triangle', .1); }
  function sndGem() { tone(660, 0, .14); tone(880, .12, .14); tone(1180, .24, .3); }

  var voices = [];
  function loadVoices() { try { voices = global.speechSynthesis.getVoices() || []; } catch (e) { voices = []; } }
  if ('speechSynthesis' in global) { loadVoices(); global.speechSynthesis.onvoiceschanged = loadVoices; }
  function speak(text, lang, rate) {
    if (!('speechSynthesis' in global) || !text) return;
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(text);
      u.lang = lang || 'en-US';
      u.rate = rate || .92;
      u.pitch = 1.05;
      var want = (lang || 'en-US').slice(0, 2).toLowerCase();
      var v = voices.filter(function (x) { return (x.lang || '').toLowerCase().indexOf(want) === 0; })[0];
      if (v) u.voice = v;
      global.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeech() { try { global.speechSynthesis.cancel(); } catch (e) {} }

  function toast(msg) {
    var el = document.getElementById('tst');
    if (!el) { el = document.createElement('div'); el.id = 'tst'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  function bumpGem() {
    setText('gemCount', gemCount());
    var el = $('gemTop');
    if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }

  /* ───────────── 시리즈 정의 ─────────────
     blocks  : 학습 놀이터(blocks-data.js)의 시리즈 키
     best    : BEST 20(best20.js)의 시리즈 키
     radio   : data.js 의 묶음 이름 (ep/hp/mine/mid/main)
     warmSong: data.js warm 중 동요만 골라 담기(RegExp) — '*'는 나머지 전부
     warmBook: data.js warm 중 그림책(Stage) 전부
     mainCh  : data.js main 중 채널 이름으로 골라 담기 */
  var DEFS = [
    /* 🧱 블록스 — 학습 놀이터에서 옮겨 온 영상 */
    { key: 'nb_kr', cat: 'blocks', blocks: 'nb_kr', sym: '🔢', ko: '넘버블록스', sub: '한국어 더빙', color: 'linear-gradient(135deg,#ff5a5f,#ff8f5a)' },
    { key: 'nb_en', cat: 'blocks', blocks: 'nb_en', best: 'numberblocks', sym: '🧮', ko: '넘버블록스 영어', sub: '영어 원본', color: 'linear-gradient(135deg,#6b7cff,#5aa9f8)' },
    { key: 'ab', cat: 'alpha', blocks: 'ab', best: 'alphablocks', sym: '🔤', ko: '알파블록스', sub: '파닉스', color: 'linear-gradient(135deg,#3ec1a0,#5aa9f8)' },
    { key: 'colour', cat: 'blocks', blocks: 'colour', sym: '🎨', ko: '컬러블록스', sub: '색깔 놀이', color: 'linear-gradient(135deg,#ffb020,#ff7ab6)' },
    { key: 'wonder', cat: 'blocks', blocks: 'wonder', sym: '💡', ko: '원더블록스', sub: '생각 놀이', color: 'linear-gradient(135deg,#a259ff,#5b8def)' },
    /* 🐶 블루이 — 학습 놀이터 36편 + BEST 20 6편 + 라디오 합본 */
    { key: 'bluey', cat: 'bluey', blocks: 'bluey', best: 'bluey', mainCh: /^Bluey/i, sym: '🐶', ko: '블루이', sub: 'Bluey', color: 'linear-gradient(135deg,#5aa9f8,#8c6cf0)' },
    /* 🐷 페파 피그 — BEST 20 5편 + 라디오 7편 */
    { key: 'peppa', cat: 'peppa', best: 'peppa', mainCh: /^Peppa/i, sym: '🐷', ko: '페파 피그', sub: 'Peppa Pig', color: 'linear-gradient(135deg,#ff7ab6,#ffb020)' },
    /* 🎵 동요·노래 */
    { key: 'sss', cat: 'song', best: 'sss', warmSong: /Super Simple/i, mainCh: /Super Simple/i, sym: '🎵', ko: '슈퍼 심플 송', sub: 'Super Simple Songs', color: 'linear-gradient(135deg,#ffd479,#ff9e6b)' },
    { key: 'walrus', cat: 'song', best: 'walrus', warmSong: /Singing Walrus/i, sym: '🎶', ko: '싱잉 월러스', sub: 'The Singing Walrus', color: 'linear-gradient(135deg,#5ad0c1,#5aa9f8)' },
    { key: 'sesame', cat: 'song', best: 'sesame', sym: '🐦', ko: '세서미 스트리트', sub: 'Sesame Street', color: 'linear-gradient(135deg,#ffb020,#3ec1a0)' },
    { key: 'eggschool', cat: 'song', best: 'eggschool', sym: '🚌', ko: '에그스쿨', sub: 'Egg School', color: 'linear-gradient(135deg,#ffcf6b,#ff8f5a)' },
    { key: 'song', cat: 'song', warmSong: '*', sym: '🎵', ko: '동요 모음', sub: '밝은 영어 동요', color: 'linear-gradient(135deg,#8c6cf0,#e06fa8)' },
    /* 🎭 역할놀이·일상 — 요즘 보는 영어 채널 6곳 (2026-12-09) */
    { key: 'rubybonnie', cat: 'roleplay', ch: 'rubybonnie', sym: '💗', ko: '루비와 보니', sub: 'Ruby and Bonnie', color: 'linear-gradient(135deg,#ff7ab6,#ffb020)' },
    { key: 'alice', cat: 'roleplay', ch: 'alice', sym: '👧', ko: '앨리스', sub: 'Alice', color: 'linear-gradient(135deg,#ffb020,#e06fa8)' },
    { key: 'katyadima', cat: 'roleplay', ch: 'katyadima', sym: '🧒', ko: '카티아와 디마', sub: 'Katya and Dima', color: 'linear-gradient(135deg,#5aa9f8,#8c6cf0)' },
    { key: 'vanimani', cat: 'roleplay', ch: 'vanimani', sym: '👨‍👩‍👧‍👦', ko: '바니마니', sub: 'VaniMani', color: 'linear-gradient(135deg,#3ec1a0,#5aa9f8)' },
    { key: 'vladniki', cat: 'roleplay', ch: 'vladniki', sym: '🚗', ko: '블라드와 니키', sub: 'Vlad and Niki', color: 'linear-gradient(135deg,#ff5a5f,#ffb020)' },
    { key: 'mayamary', cat: 'roleplay', ch: 'mayamary', sym: '🌸', ko: '마야와 메리', sub: 'Maya and Mary', color: 'linear-gradient(135deg,#e06fa8,#a259ff)' },
    /* 🔬 과학·자연 */
    { key: 'drbinocs', cat: 'science', blocks: 'drbinocs', sym: '🔬', ko: '닥터 비녹스', sub: '과학', color: 'linear-gradient(135deg,#3ec1a0,#2f7d5b)' },
    { key: 'scishow', cat: 'science', best: 'scishow', sym: '🔬', ko: '사이쇼 키즈', sub: 'SciShow Kids', color: 'linear-gradient(135deg,#5aa9f8,#3ec1a0)' },
    { key: 'natgeokids', cat: 'science', best: 'natgeokids', sym: '🦁', ko: '내셔널 지오그래픽 키즈', sub: 'Nat Geo Kids', color: 'linear-gradient(135deg,#ffb020,#3ec1a0)' },
    { key: 'emily', cat: 'science', best: 'emily', sym: '🧪', ko: '에밀리의 원더랩', sub: 'Emily\u2019s Wonder Lab', color: 'linear-gradient(135deg,#a259ff,#5aa9f8)' },
    /* 📚 영어 책·이야기 */
    { key: 'littlefox', cat: 'book', blocks: 'littlefox', sym: '🦊', ko: '리틀폭스 영어동화', sub: 'Little Fox', color: 'linear-gradient(135deg,#ff8f5a,#ffb020)' },
    { key: 'ep', cat: 'book', radio: 'ep', sym: '🐘', ko: '엘리펀트 & 피기', sub: 'Elephant & Piggie 25권', color: 'linear-gradient(135deg,#6c8ff0,#a86fe0)' },
    { key: 'hp', cat: 'book', radio: 'hp', sym: '📚', ko: '추천책', sub: '그림책 읽어 주기', color: 'linear-gradient(135deg,#f0a24b,#e06fa8)' },
    { key: 'mine', cat: 'book', radio: 'mine', sym: '🏠', ko: '내 책', sub: '우리 집 영어 원서', color: 'linear-gradient(135deg,#4fb477,#5aa9f8)' },
    { key: 'ort', cat: 'book', warmBook: true, sym: '📖', ko: '워밍업 그림책', sub: 'ORT Stage 1~2', color: 'linear-gradient(135deg,#5aa9f8,#8c6cf0)' },
    { key: 'ort4', cat: 'book', radio: 'mid', sym: '📕', ko: '짧은 이야기', sub: 'ORT Stage 4~6', color: 'linear-gradient(135deg,#8c6cf0,#e06fa8)' },
    { key: 'storyline', cat: 'book', best: 'storyline', sym: '📚', ko: '스토리라인 온라인', sub: 'Storyline Online', color: 'linear-gradient(135deg,#ffb020,#e06fa8)' },
    /* 🐙 탐험·애니 */
    { key: 'story', cat: 'story', radio: 'main', sym: '🎬', ko: '본 스토리', sub: '리틀폭스 합본 · 그림책', color: 'linear-gradient(135deg,#8c6cf0,#e06fa8)' },
    { key: 'octonauts', cat: 'story', best: 'octonauts', sym: '🐙', ko: '옥토넛', sub: 'Octonauts', color: 'linear-gradient(135deg,#5aa9f8,#3ec1a0)' },
    { key: 'danieltiger', cat: 'story', best: 'danieltiger', sym: '🐯', ko: '다니엘 타이거', sub: 'Daniel Tiger', color: 'linear-gradient(135deg,#ffb020,#ff8f5a)' },
    { key: 'littlebear', cat: 'story', best: 'littlebear', sym: '🐻', ko: '리틀 베어', sub: 'Little Bear', color: 'linear-gradient(135deg,#c7a06b,#8c6cf0)' },
    { key: 'curiousgeorge', cat: 'story', best: 'curiousgeorge', sym: '🐵', ko: '호기심 많은 조지', sub: 'Curious George', color: 'linear-gradient(135deg,#ffb020,#3ec1a0)' },
    { key: 'sarahduck', cat: 'story', best: 'sarahduck', sym: '🦆', ko: '사라와 오리', sub: 'Sarah and Duck', color: 'linear-gradient(135deg,#ffd479,#5aa9f8)' },
    { key: 'benholly', cat: 'story', best: 'benholly', sym: '🧚', ko: '벤과 홀리', sub: 'Ben and Holly', color: 'linear-gradient(135deg,#a259ff,#ff7ab6)' },
    { key: 'tumbleleaf', cat: 'story', best: 'tumbleleaf', sym: '🍃', ko: '텀블리프', sub: 'Tumble Leaf', color: 'linear-gradient(135deg,#3ec1a0,#c7a06b)' },
    { key: 'puffinrock', cat: 'story', best: 'puffinrock', sym: '🐧', ko: '퍼핀록', sub: 'Puffin Rock', color: 'linear-gradient(135deg,#5aa9f8,#8c6cf0)' }
  ];

  var CATS = [
    { key: 'all', sym: '✨', label: '전체' },
    { key: 'blocks', sym: '🧱', label: '블록스' },
    { key: 'alpha', sym: '🔤', label: '알파블록스' },
    { key: 'bluey', sym: '🐶', label: '블루이' },
    { key: 'peppa', sym: '🐷', label: '페파 피그' },
    { key: 'song', sym: '🎵', label: '동요·노래' },
    { key: 'roleplay', sym: '🎭', label: '역할놀이·일상' },
    { key: 'science', sym: '🔬', label: '과학·자연' },
    { key: 'story', sym: '🐙', label: '탐험·애니' },
    { key: 'book', sym: '📚', label: '영어 책' },
    { key: 'word', sym: '💬', label: '사이트워드' }
  ];

  /* ───────────── 카탈로그 만들기 ───────────── */
  var ITEMS = {};        /* sr -> [item] */
  var CATALOG = [];      /* 전체(중복 제거) */
  var QUIZ = {};         /* qk -> [문제] */
  var SW = [];           /* 사이트워드 100 */
  var SERIE = {};        /* sr -> {def, items, ko, sym, sub, count, meta...} */

  function defOf(key) { for (var i = 0; i < DEFS.length; i++) if (DEFS[i].key === key) return DEFS[i]; return null; }
  function durSec(d) {
    /* "6:57" · "1:02:11" 같은 길이 글자를 초로 */
    if (!d || typeof d !== 'string') return 0;
    var p = d.split(':'), n = 0;
    for (var i = 0; i < p.length; i++) { var v = parseInt(p[i], 10); if (isNaN(v)) return 0; n = n * 60 + v; }
    return n;
  }
  function bestSeries(key) { if (!B20) return null; for (var i = 0; i < B20.series.length; i++) if (B20.series[i].key === key) return B20.series[i]; return null; }
  function channelInfo(key) { if (!CH || !CH.channels) return null; for (var i = 0; i < CH.channels.length; i++) if (CH.channels[i].key === key) return CH.channels[i]; return null; }
  function blocksSeries(key) { if (!BD) return null; for (var i = 0; i < BD.series.length; i++) if (BD.series[i].key === key) return BD.series[i]; return null; }

  function buildCatalog() {
    ITEMS = {}; CATALOG = []; QUIZ = {}; SERIE = {};
    SW = (BD && BD.sw) ? BD.sw : [];
    var claimed = {};   /* 유튜브 ID 중복 제거 */

    /* 문제 묶음 — 학습 놀이터 493묶음 */
    if (BD && BD.quiz) { for (var qk in BD.quiz) { if (Object.prototype.hasOwnProperty.call(BD.quiz, qk)) QUIZ[qk] = BD.quiz[qk]; } }
    /* BEST 20 시리즈별 한 문제 */
    if (B20) {
      B20.series.forEach(function (se) {
        if (se.quiz && se.quiz.options && se.quiz.options.length) {
          var ans = Math.max(0, Math.min(se.quiz.options.length - 1, se.quiz.answer | 0));
          QUIZ['b20:' + se.key] = [{ t: 'think', ask: se.quiz.q, opts: se.quiz.options.slice(), a: ans,
            why: '정답은 “' + se.quiz.options[ans] + '”이에요.' }];
        }
      });
    }

    function add(def, it) {
      if (!it || !it.v) return;
      if (claimed[it.v]) return;          /* 같은 영상은 한 번만 */
      claimed[it.v] = 1;
      var arr = ITEMS[def.key] || (ITEMS[def.key] = []);
      arr.push(it);
      CATALOG.push(it);
    }
    function pushBlocks(def, bkey) {
      var arr = (BD && BD.eps) ? (BD.eps[bkey] || []) : [];
      for (var i = 0; i < arr.length; i++) {
        var e = arr[i];
        add(def, {
          v: e.vid, t: e.title + (e.title2 ? ' · ' + e.title2 : ''),
          ch: e.se || '', sec: durSec(e.dur), lv: e.learn || '', sr: def.key, cat: def.cat,
          qk: (e.q && QUIZ[e.q]) ? e.q : '', gk: e.qid || '', ep: e
        });
      }
    }
    function pushBest(def, bkey) {
      var se = bestSeries(bkey);
      if (!se) return;
      for (var i = 0; i < (se.vids || []).length; i++) {
        var v = se.vids[i];
        add(def, { v: v.v, t: v.t, ch: se.ko, sec: v.sec || 0, lv: se.age || '', sr: def.key, cat: def.cat,
          svc: se.svc || '', qk: '', gk: 'b20:' + se.key });
      }
    }
    function pushRadio(def, src) {
      var list = RADIO[src] || [];
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        add(def, { v: it.v, t: it.t, ch: it.ch || '', sec: it.sec || 0, lv: it.lv || '',
          sr: def.key, cat: def.cat, qk: '', gk: '' });
      }
    }
    function pushWarm(def, test) {
      var list = RADIO.warm || [];
      for (var i = 0; i < list.length; i++) {
        var it = list[i], isSong = (it.lv === 'Song');
        var ok = test === '*' ? isSong : (test instanceof RegExp ? (isSong && test.test(it.ch || '')) : false);
        if (!ok) continue;
        add(def, { v: it.v, t: it.t, ch: it.ch || '', sec: it.sec || 0, lv: it.lv || '',
          sr: def.key, cat: def.cat, qk: '', gk: '' });
      }
    }
    function pushMainCh(def, re) {
      var list = RADIO.main || [];
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (!re.test(it.ch || '')) continue;
        add(def, { v: it.v, t: it.t, ch: it.ch || '', sec: it.sec || 0, lv: it.lv || '',
          sr: def.key, cat: def.cat, qk: '', gk: '' });
      }
    }
    function pushChannel(def, ckey) {
      var ci = channelInfo(ckey);
      if (!ci) return;
      var vs = ci.vids || [];
      for (var i = 0; i < vs.length; i++) {
        add(def, { v: vs[i].v, t: vs[i].t, ch: ci.ko, sec: vs[i].sec || 0, lv: ci.en || '',
          sr: def.key, cat: def.cat, qk: '', gk: '' });
      }
    }

    for (var d = 0; d < DEFS.length; d++) {
      var def = DEFS[d];
      ITEMS[def.key] = ITEMS[def.key] || [];
      if (def.blocks) pushBlocks(def, def.blocks);
      if (def.best) pushBest(def, def.best);
      if (def.radio) pushRadio(def, def.radio);
      if (def.ch) pushChannel(def, def.ch);
      if (def.warmSong) pushWarm(def, def.warmSong);
      if (def.warmBook) {
        var wl = RADIO.warm || [];
        for (var w = 0; w < wl.length; w++) {
          if (wl[w].lv === 'Song') continue;
          add(def, { v: wl[w].v, t: wl[w].t, ch: wl[w].ch || '', sec: wl[w].sec || 0, lv: wl[w].lv || '',
            sr: def.key, cat: def.cat, qk: '', gk: '' });
        }
      }
      if (def.mainCh) pushMainCh(def, def.mainCh);
    }

    /* 시리즈 화면 정보 */
    for (var k = 0; k < DEFS.length; k++) {
      var df = DEFS[k], bs = blocksSeries(df.blocks), b2 = bestSeries(df.best), ci = channelInfo(df.ch);
      var arr = ITEMS[df.key] || [];
      SERIE[df.key] = {
        key: df.key, def: df, items: arr, cat: df.cat,
        sym: ci ? ci.sym : df.sym, ko: ci ? ci.ko : df.ko, sub: ci ? ci.en : df.sub, color: df.color,
        count: arr.length,
        age: b2 ? b2.age : '',
        en: b2 ? b2.en : (ci ? (ci.handle || ci.en) : (bs ? bs.sub : '')),
        intro: b2 ? b2.intro : (ci ? ci.intro : (bs ? (bs.desc || bs.sub) : '')),
        tip: b2 ? b2.tip : (ci ? ci.tip : ''),
        svc: b2 ? b2.svc : '', link: b2 ? b2.link : (ci ? ci.url : '')
      };
    }
    applySeenAsGems();
    /* App 이 이미 만들어졌다면(나중에 블록스 자료를 받았을 때) 최신 목록을 가리키게 합니다. */
    if (global.RadioApp) {
      global.RadioApp.catalog = CATALOG;
      global.RadioApp.series = SERIE;
      global.RadioApp.quiz = QUIZ;
    }
  }

  function applySeenAsGems() {
    /* 예전 학습 놀이터와 같게: 학습 기록(best)이 있으면 보석으로 쳐 줍니다. */
    if (!Object.keys(GEMS).length) {
      var changed = false;
      for (var k in BEST) { if (Object.prototype.hasOwnProperty.call(BEST, k) && BEST[k] > 0) { GEMS[k] = 1; changed = true; } }
      if (changed) saveGem();
    }
  }

  function seriesItems(key) { return ITEMS[key] || []; }
  function catItems(cat) {
    var out = [];
    for (var k = 0; k < DEFS.length; k++) if (DEFS[k].cat === cat) out = out.concat(ITEMS[DEFS[k].key] || []);
    return out;
  }
  function catDefs(cat) { return DEFS.filter(function (d) { return d.cat === cat; }); }
  /* ───────────── 첫 화면: 시리즈 아이콘 카드 ───────────── */
  function seriesCardHtml(def) {
    var n = (ITEMS[def.key] || []).length;
    var cnt = n ? (n + '편') : (!BD && def.blocks ? '…' : '0편');
    return '<button type="button" class="scard" data-sr="' + def.key + '" aria-label="' + esc(def.ko + ' ' + cnt) + '">' +
      '<span class="sc-ico" style="background:' + esc(def.color) + '">' + esc(def.sym) + '</span>' +
      '<span class="sc-ko">' + esc(def.ko) + '</span>' +
      '<span class="sc-n">' + cnt + '</span>' +
    '</button>';
  }
  function renderBoard() {
    var box = $('seriesBoard'); if (!box) return;
    var defs = S.cat === 'all' ? DEFS : catDefs(S.cat);
    var html = '';
    for (var i = 0; i < defs.length; i++) html += seriesCardHtml(defs[i]);
    if (S.cat === 'all') {
      html += '<button type="button" class="scard word" data-words="1" aria-label="사이트워드 ' + (SW.length || 100) + '개">' +
        '<span class="sc-ico">💬</span><span class="sc-ko">사이트워드</span>' +
        '<span class="sc-n">' + (SW.length || 100) + '개</span></button>';
    }
    box.innerHTML = html;
    setText('allvCount', (CATALOG.length || 0) + '편');
  }
  /* 첫 화면(시리즈 카드) ↔ 시리즈 안(영상 목록) 을 바꿔 보여 줍니다. */
  function updateHomeView() {
    var detail = !!(S.sr || S.allV);
    show('homeTop', !detail);
    show('boardWrap', !detail);
    show('listWrap', detail);
    show('seriesPlay', detail);
    var se = S.sr ? SERIE[S.sr] : null;
    setText('seriesBarCount', se ? (se.count + '편') : (S.allV ? (CATALOG.length + '편') : ''));
    show('listh', !se);
  }

  function itemByVid(v) {
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].v === v) return CATALOG[i];
    return null;
  }

  /* ───────────── 블록스 자료 비동기 로드 ───────────── */
  var blocksState = BD ? 'ready' : 'idle';
  var blocksCbs = [];
  function loadBlocks(cb) {
    if (cb) blocksCbs.push(cb);
    if (blocksState === 'ready' || blocksState === 'fail') { flushBlocks(); return; }
    if (blocksState === 'loading') return;
    blocksState = 'loading';
    var s = global.document.createElement('script');
    s.src = 'blocks-data.js?v=1';
    s.async = true;
    s.onload = function () {
      BD = global.BLOCKS_DATA || null;
      blocksState = BD ? 'ready' : 'fail';
      if (BD) buildCatalog();
      flushBlocks();
    };
    s.onerror = function () { blocksState = 'fail'; flushBlocks(); };
    (global.document.head || global.document.body).appendChild(s);
  }
  function flushBlocks() {
    var cbs = blocksCbs; blocksCbs = [];
    for (var i = 0; i < cbs.length; i++) { try { cbs[i](); } catch (e) {} }
    bumpGem();
    renderChips();
    renderBoard();
    updateHomeView();
    if (S.screen === 'home' || S.screen === 'player') renderList();
  }

  /* ───────────── 상태 ───────────── */
  var S = {
    screen: 'home',
    cat: 'all',
    sr: '',
    allV: false,              /* 첫 화면의 '전체 영상 보기' 목록인지 */
    limit: 48,
    course: null,
    variant: 0,
    mode: 'course',           /* course | random | seq | pick */
    queue: [],
    index: 0,
    playing: false,
    paused: false,
    curtain: false,
    finished: false,
    ytReady: false,
    ytFailed: false,
    pendingPlay: false,
    wakeLock: null,
    clockTimer: null,
    previewOpen: false,
    fsPseudo: false,
    fsLand: false
  };

  function setCat(key) {
    /* 종류 칩은 첫 화면의 시리즈 카드를 걸러 보여 줍니다(영상 목록으로 바로 넘어가지 않음). */
    S.cat = key; S.sr = ''; S.allV = false;
    S.limit = 48;
    renderChips(); renderBoard(); renderList(); updateHomeView();
  }
  function setSeries(key) {
    S.sr = key || ''; S.allV = false; S.limit = 60;
    renderChips(); renderList(); updateHomeView(); scrollTop();
  }
  function allVideosView(on) {
    S.allV = !!on; S.sr = ''; S.limit = 48;
    renderChips(); renderList(); updateHomeView(); scrollTop();
  }

  /* ───────────── 목록 ───────────── */
  function currentList() {
    if (S.sr) return seriesItems(S.sr);
    if (S.cat !== 'all') return catItems(S.cat);
    return CATALOG;
  }
  function listTitle() {
    if (S.sr && SERIE[S.sr]) return SERIE[S.sr].ko;
    if (S.cat === 'all') return '전체 영상';
    var c = CATS.filter(function (x) { return x.key === S.cat; })[0];
    return c ? c.label : '전체 영상';
  }
  function filterLabel() {
    if (S.sr && SERIE[S.sr]) return SERIE[S.sr].ko;
    if (S.cat === 'all') return '전체';
    var c = CATS.filter(function (x) { return x.key === S.cat; })[0];
    return c ? c.label : '전체';
  }

  function cardHtml(it) {
    var svc = it.svc ? '<span class="dur" style="right:5px;top:5px;bottom:auto;background:rgba(229,9,20,.92)">' + esc(it.svc === 'Prime Video' ? 'Prime' : 'Netflix') + '</span>' : '';
    var gem = (it.gk && GEMS[it.gk]) ? '<span class="gem" aria-label="보석 받음">💎</span>' : '';
    var dur = it.sec ? '<span class="dur">' + mmss(it.sec) + '</span>' : '';
    return '<button type="button" class="vcard" data-v="' + esc(it.v) + '" aria-label="' + esc(it.t) + ' 재생">' +
      '<span class="thumb">' +
        '<img src="' + thumbUrl(it.v) + '" alt="" width="320" height="180" loading="lazy" decoding="async">' +
        '<span class="ph" aria-hidden="true">🎬</span>' +
        dur + svc + gem +
        '<span class="badge">▶ 재생 중</span>' +
      '</span>' +
      '<span class="vt">' + esc(it.t) + '</span>' +
      '<span class="vch">' + esc(it.ch || '') + '</span>' +
    '</button>';
  }

  function headHtml(sr) {
    var se = SERIE[sr];
    if (!se) return '';
    var svc = '';
    if (se.svc && se.link) {
      svc = '<a class="sh-svc' + (se.svc === 'Prime Video' ? ' pv' : '') + '" href="' + esc(se.link) +
        '" target="_blank" rel="noopener">' + esc(se.svc) + ' 본편 ↗</a>';
    } else if (se.link) {
      svc = '<a class="sh-svc" style="background:#f1ebff;color:#5b3fb0" href="' + esc(se.link) +
        '" target="_blank" rel="noopener">공식 채널 ↗</a>';
    }
    var qz = QUIZ['b20:' + se.def.best];
    var qbtn = qz ? '<button type="button" class="sh-quiz" data-quiz="b20:' + esc(se.def.best) + '" data-qgk="b20:' + esc(se.def.best) + '">✏️ 시리즈 퀴즈 ' + qz.length + '문제</button>' : '';
    return '<div class="shead">' +
      '<div class="sh-top"><span class="sh-sym" aria-hidden="true">' + esc(se.sym) + '</span>' +
      '<b class="sh-ko">' + esc(se.ko) + '</b>' +
      (se.age ? '<span class="sh-age">' + esc(se.age) + '</span>' : '') + svc + '</div>' +
      (se.en ? '<span class="sh-en">' + esc(se.en) + '</span>' : '') +
      (se.intro ? '<p class="sh-intro">' + esc(se.intro) + '</p>' : '') +
      (se.tip ? '<p class="sh-tip">👀 ' + esc(se.tip) + '</p>' : '') + qbtn +
    '</div>';
  }

  function listNoteHtml(count) {
    if (S.sr) return '';
    if (S.cat === 'all') {
      return '<div class="solo">✨ 모두 ' + count + '편을 한곳에 모았어요. 위로 올라가 <b>시리즈 아이콘</b>에서 하나만 골라도 돼요.</div>';
    }
    var c = CATS.filter(function (x) { return x.key === S.cat; })[0];
    var n = catDefs(S.cat).length;
    return '<div class="solo">' + (c ? c.sym : '') + ' ' + (c ? c.label : '') + ' 시리즈 ' + n + '개 · ' +
      count + '편을 모았어요. 위의 <b>시리즈 아이콘</b>을 눌러 하나만 골라도 돼요.</div>';
  }

  function filterNeedsBlocks() {
    if (!BD) {
      if (S.sr) { var df = defOf(S.sr); return !!(df && df.blocks); }
      if (S.cat === 'all') return false;
      return catDefs(S.cat).some(function (d) { return !!d.blocks; });
    }
    return false;
  }

  function renderList() {
    var ids = S.screen === 'player' ? ['gridPlayer'] : ['gridHome'];
    var box = $(ids[0]);
    if (!box) return;
    var list = currentList();
    setText('listTitle', listTitle());
    setText('listCount', list.length ? (list.length + '편') : '');
    if (!list.length && filterNeedsBlocks()) {
      box.innerHTML = '<div class="loading">🧱 블록스 영상을 불러오는 중이에요…</div>';
      show(S.screen === 'player' ? 'btnMorePlayer' : 'btnMore', false);
      loadBlocks();
      return;
    }
    var html = '';
    if (S.sr) html += headHtml(S.sr);
    else html += listNoteHtml(list.length);
    var upto = Math.min(list.length, S.limit);
    for (var i = 0; i < upto; i++) html += cardHtml(list[i]);
    if (!list.length) html += '<div class="loading">아직 영상이 없어요.</div>';
    box.innerHTML = html;
    var moreId = S.screen === 'player' ? 'btnMorePlayer' : 'btnMore';
    var rest = list.length - upto;
    show(moreId, rest > 0);
    if (rest > 0) setText(moreId, '더 보기 (' + rest + '편 남음)');
    bindThumbFallback();
    updatePlayingMarks();
    updatePlayNote();
  }

  function updatePlayNote() {
    var list = currentList();
    var n = list.length;
    var lab = filterLabel();
    setText('playNote', lab + ' ' + n + '편에서 골라 이어서 재생해요 · 랜덤은 순서를 섞어요');
  }

  function bindThumbFallback() {
    var d = global.document;
    if (!d) return;
    var imgs = d.querySelectorAll('.thumb img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.getAttribute('data-bound')) continue;
      img.setAttribute('data-bound', '1');
      img.addEventListener('error', function (ev) {
        var t = ev && ev.target;
        if (t && t.parentNode) t.parentNode.classList.add('noimg');
      });
    }
  }

  /* 칩(종류 · 시리즈) */
  function chipCount(cat) {
    if (cat === 'all') return CATALOG.length;
    if (cat === 'word') return SW.length;
    return catItems(cat).length;
  }
  function renderChips() {
    var ids = ['catChips', 'tabsPlayer'];
    var html = '';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i], on = (S.cat === c.key);
      var n = chipCount(c.key);
      html += '<button type="button" class="chip' + (on ? ' on' : '') + '" data-cat="' + c.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span>' + esc(c.sym + ' ' + c.label) + '</span>' + (n ? '<i>' + n + '</i>' : '') + '</button>';
    }
    for (var a = 0; a < ids.length; a++) { var el = $(ids[a]); if (el) el.innerHTML = html; }

    /* 시리즈 칩 — 첫 화면은 시리즈 아이콘 카드라서 칩 줄은 쓰지 않습니다(없으면 그냥 넘어감). */
    var sbox = $('seriesChips');
    if (!sbox) return;
    var defs = S.cat === 'all' ? DEFS : catDefs(S.cat);
    if (S.cat === 'word' || !defs.length) { sbox.innerHTML = ''; show('seriesChips', false); return; }
    show('seriesChips', true);
    var shtml = '';
    if (S.cat !== 'all' && defs.length > 1) {
      shtml += '<button type="button" class="schip' + (!S.sr ? ' on' : '') + '" data-sr="">모두 보기</button>';
    }
    for (var d = 0; d < defs.length; d++) {
      var def = defs[d], on2 = (S.sr === def.key);
      var cnt = (ITEMS[def.key] || []).length;
      shtml += '<button type="button" class="schip' + (on2 ? ' on' : '') + '" data-sr="' + def.key + '">' +
        '<span>' + esc(def.sym + ' ' + def.ko) + '</span>' + (cnt ? '<i>' + cnt + '</i>' : '') + '</button>';
    }
    sbox.innerHTML = shtml;
  }

  /* ───────────── 첫 화면: 오늘의 코스 ───────────── */
  var TARGET_TOTAL = 1800, PICK_CAP_SEC = 1800;
  var WARM_MIN = 300, WARM_MAX = 540, MAIN_MIN = 1200;

  function cloneItem(it, seg) {
    return { v: it.v, t: it.t, ch: it.ch || '', sec: it.sec || 0, seg: seg || it.seg || '', sr: it.sr || '', qk: it.qk || '', gk: it.gk || '' };
  }
  function buildCourse(dateStr, variant) {
    variant = variant || 0;
    dateStr = dateStr || todayStr();
    var rng = mulberry32(hashSeed(dateStr + '#' + variant));
    var mainPool = shuffle((RADIO.main || []).slice(), rng);
    var mainItems = [];
    if (mainPool.length) {
      var first = cloneItem(mainPool[0], 'main');
      mainItems.push(first);
      var mainSec = first.sec || 0;
      var midPool = shuffle((RADIO.mid || []).concat(RADIO.ep || []), rng);
      var mi = 0;
      while (mainSec < MAIN_MIN && mi < midPool.length && mainItems.length < 3) {
        var extra = cloneItem(midPool[mi++], 'main');
        mainItems.push(extra); mainSec += extra.sec || 0;
      }
    }
    var mainTotal = mainItems.reduce(function (s, it) { return s + (it.sec || 0); }, 0);
    var warmTarget = clamp(TARGET_TOTAL - mainTotal, WARM_MIN, WARM_MAX);
    var warmPool = shuffle((RADIO.warm || []).slice(), rng);
    var warmItems = [], warmSec = 0, wi = 0;
    while (wi < warmPool.length && warmItems.length < 9) {
      if (warmSec >= warmTarget && warmItems.length >= 5) break;
      var w = cloneItem(warmPool[wi++], 'warm');
      warmItems.push(w); warmSec += w.sec || 0;
    }
    return { key: dateStr + '#' + variant, date: dateStr, variant: variant,
      warmSec: warmSec, mainSec: mainTotal, totalSec: warmSec + mainTotal,
      items: warmItems.concat(mainItems) };
  }
  function renderHome() {
    var c = S.course; if (!c) return;
    setText('todayLabel', c.date.replace(/-/g, '.') + ' 코스');
    setText('courseTotal', '약 ' + minutes(c.totalSec) + '분 · ' + c.items.length + '개 영상');
    var warmItems = c.items.filter(function (it) { return it.seg === 'warm'; });
    var mainItems = c.items.filter(function (it) { return it.seg !== 'warm'; });
    var html = '<div class="seg"><div class="seg-h"><b>① 워밍업</b><span>' + minutes(c.warmSec) + '분 · ' + warmItems.length + '편</span></div>';
    warmItems.forEach(function (it) { html += '<div class="row"><span class="rt">' + esc(it.t) + '</span><span class="rv">' + mmss(it.sec) + '</span></div>'; });
    html += '</div><div class="seg"><div class="seg-h"><b>② 본 스토리</b><span>' + minutes(c.mainSec) + '분</span></div>';
    mainItems.forEach(function (it) { html += '<div class="row"><span class="rt">' + esc(it.t) + '</span><span class="rv">' + mmss(it.sec) + '</span></div>'; });
    html += '</div>';
    var box = $('coursePreview'); if (box) box.innerHTML = html;
    setText('variantNote', '오늘의 조합 ' + (c.variant + 1) + '번');
  }
  function toggleCoursePreview(force) {
    var box = $('coursePreview'), btn = $('btnCourseToggle');
    if (!box) return;
    var open = (typeof force === 'boolean') ? force : !S.previewOpen;
    S.previewOpen = open;
    box.classList.toggle('hidden', !open);
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '코스 순서 접기 ▴' : '코스 순서 보기 ▾';
    }
  }

  /* ───────────── 재생 ───────────── */
  var player = null;
  var YT_API_SRC = 'https://www.youtube.com/iframe_api';

  function screenOfPlayerWrap() { return $('screenPlayer'); }

  function setScreen(name) {
    var prev = S.screen;
    S.screen = name;
    show('screenHome', name === 'home');
    show('screenPlayer', name === 'player');
    show('screenQuiz', name === 'quiz');
    show('screenWords', name === 'words');
    show('screenWord', name === 'word');
    if (name !== 'player') exitFs();
    if (name === 'home') { stopClock(); setCurtain(false); hideFinish(); updateHomeView(); }
    if (prev !== name) {
      if (name === 'home' || name === 'player') { renderChips(); renderList(); }
      scrollTop();
    }
  }
  function scrollTop() { try { if (typeof global.scrollTo === 'function') global.scrollTo(0, 0); } catch (e) {} }

  function ensureYT(cb) {
    if (player) { if (typeof cb === 'function') cb(); return; }
    if (S.ytFailed) { if (typeof cb === 'function') cb(); return; }
    if (global.YT && global.YT.Player) { createPlayer(cb); return; }
    var settled = false;
    global.onYouTubeIframeAPIReady = function () { settled = true; createPlayer(cb); };
    var tag = global.document.createElement('script');
    tag.src = YT_API_SRC; tag.async = true;
    tag.onerror = function () { if (settled) return; S.ytFailed = true; showPlayHint(true); if (typeof cb === 'function') cb(); };
    (global.document.head || global.document.body).appendChild(tag);
    global.setTimeout(function () {
      if (settled || player) return;
      if (!(global.YT && global.YT.Player)) { S.ytFailed = true; showPlayHint(true); if (typeof cb === 'function') cb(); }
    }, 12000);
  }
  function createPlayer(cb) {
    var host = $('ytFrame'); if (!host) return;
    try {
      player = new global.YT.Player(host, {
        width: '100%', height: '100%', videoId: '',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 1, iv_load_policy: 3 },
        events: {
          onReady: function () {
            S.ytReady = true;
            if (S.pendingPlay) { S.pendingPlay = false; playCurrent(); }
            if (typeof cb === 'function') cb();
          },
          onStateChange: function (e) {
            var st = e && e.data;
            if (st === 0) { onEnded(); return; }
            if (st === 1) { S.playing = true; S.paused = false; updateNowPlaying(); acquireWakeLock(); }
            if (st === 2) { S.playing = false; S.paused = true; updateNowPlaying(); releaseWakeLock(); }
          },
          onError: function () {
            global.setTimeout(function () {
              if (S.index >= S.queue.length - 1) {
                if (S.mode === 'random' || S.mode === 'seq') { S.index = 0; loadCurrent(true); updateNowPlaying(); return; }
                S.playing = false; S.paused = false; releaseWakeLock(); updateNowPlaying(); showFinish();
              } else next(true);
            }, 800);
          }
        }
      });
    } catch (err) { S.ytFailed = true; showPlayHint(true); if (typeof cb === 'function') cb(); }
  }
  function showPlayHint(on) { show('playHint', !!on); }

  function markWatched(it) {
    if (!it || !it.gk) return;
    if (!VID[it.gk]) { VID[it.gk] = 1; saveVid(); }
    if (!SEEN[it.gk]) { SEEN[it.gk] = 1; saveSeen(); }
    if (BEST[it.gk] && !GEMS[it.gk]) { GEMS[it.gk] = 1; saveGem(); sndGem(); bumpGem(); toast('💎 보석을 얻었어요!'); }
  }

  function loadCurrent(autoplay) {
    var it = S.queue[S.index];
    if (!it) return;
    updateNowPlaying();
    markWatched(it);
    if (!player) {
      S.pendingPlay = true;
      ensureYT(function () { if (player) { S.pendingPlay = false; loadCurrent(autoplay); } else showPlayHint(true); });
      return;
    }
    try {
      if (autoplay === false) player.cueVideoById(it.v);
      else player.loadVideoById(it.v);
    } catch (e) {}
    if (autoplay !== false) playCurrent();
  }
  function playCurrent() {
    if (!player) return;
    try { if (typeof player.playVideo === 'function') player.playVideo(); } catch (e) {}
    S.playing = true; S.paused = false;
    showPlayHint(false); updateNowPlaying(); acquireWakeLock();
  }
  function togglePause() {
    if (!player) { loadCurrent(true); return; }
    try {
      if (S.paused) { player.playVideo(); S.paused = false; S.playing = true; acquireWakeLock(); }
      else { player.pauseVideo(); S.paused = true; S.playing = false; releaseWakeLock(); }
    } catch (e) {}
    updateNowPlaying();
  }
  function onEnded() {
    if (S.index < S.queue.length - 1) { S.index += 1; loadCurrent(true); updateNowPlaying(); return; }
    if (S.mode === 'random') { reshuffleQueue(); S.index = 0; loadCurrent(true); updateNowPlaying(); return; }
    if (S.mode === 'seq') { S.index = 0; loadCurrent(true); updateNowPlaying(); return; }
    S.playing = false; S.paused = false;
    releaseWakeLock(); updateNowPlaying(); showFinish();
  }
  function next(force) {
    if (!S.queue.length) return;
    if (S.index < S.queue.length - 1) { S.index += 1; loadCurrent(true); updateNowPlaying(); return; }
    if (S.mode === 'random') { reshuffleQueue(); S.index = 0; loadCurrent(true); updateNowPlaying(); return; }
    if (S.mode === 'seq') { S.index = 0; loadCurrent(true); updateNowPlaying(); return; }
    if (force) return;
    S.playing = false; releaseWakeLock(); showFinish();
  }
  function prev() {
    if (!S.queue.length) return;
    if (S.index > 0) { S.index -= 1; loadCurrent(true); updateNowPlaying(); }
    else loadCurrent(true);
  }
  function reshuffleQueue() {
    var list = currentList().map(function (it) { return cloneItem(it); });
    if (list.length) S.queue = shuffle(list);
  }

  /* 재생 목록 시작 — 지금 고른 목록(전체·종류·시리즈) 그대로 */
  function startList(mode) {
    var list = currentList();
    if (!list.length) {
      if (!BD && (S.cat === 'blocks' || S.cat === 'alpha')) { toast('블록스 영상을 불러오는 중이에요'); loadBlocks(); }
      else toast('영상이 없어요');
      return;
    }
    var q = list.map(function (it) { return cloneItem(it); });
    if (mode === 'random') shuffle(q);
    S.queue = q; S.index = 0; S.mode = mode;
    S.queueLabel = filterLabel() + (mode === 'random' ? ' 🔀 랜덤' : ' ▶ 순서대로');
    S.finished = false; hideFinish();
    setScreen('player'); setCurtain(false);
    updateNowPlaying(); loadCurrent(true);
    global.setTimeout(function () { if (!S.playing) showPlayHint(true); }, 2500);
  }

  function start(course) {
    var c = course || S.course || buildCourse(todayStr(), S.variant);
    S.course = c;
    S.queue = c.items.map(function (it) { return cloneItem(it); });
    S.index = 0; S.mode = 'course';
    S.queueLabel = '🎧 오늘의 코스';
    S.finished = false; hideFinish();
    setScreen('player'); setCurtain(false);
    updateNowPlaying(); loadCurrent(true);
    global.setTimeout(function () { if (!S.playing) showPlayHint(true); }, 2500);
    return c;
  }
  function restartCourse() { return start(S.course || buildCourse(todayStr(), S.variant)); }
  function randomContinue() {
    var list = currentList().map(function (it) { return cloneItem(it); });
    if (!list.length) return;
    shuffle(list);
    var at = (S.queue || []).length;
    S.queue = (S.queue || []).concat(list);
    S.index = at;
    S.mode = 'random';
    S.queueLabel = filterLabel() + ' 🔀 랜덤';
    S.finished = false; hideFinish();
    if (S.screen !== 'player') setScreen('player');
    updateNowPlaying(); loadCurrent(true);
  }
  function changeCourse(opts) {
    opts = opts || {};
    S.variant = (S.variant || 0) + 1;
    var c = buildCourse(todayStr(), S.variant);
    S.course = c;
    if (S.screen === 'home' && !opts.autoplay) { renderHome(); return c; }
    return start(c);
  }
  function extendCourse() {
    S.variant = (S.variant || 0) + 1;
    var c = buildCourse(todayStr(), S.variant);
    var atEnd = S.index >= S.queue.length - 1;
    var startAt = S.queue.length;
    S.queue = S.queue.concat(c.items.map(function (it) { return cloneItem(it); }));
    S.course = c; S.finished = false; hideFinish();
    if (atEnd || !S.playing) { S.index = startAt; loadCurrent(true); }
    updateNowPlaying();
    return c;
  }

  /* 카드 누르기: 지금 고른 목록의 그 영상부터 순서대로 */
  function playItem(v) {
    var item = itemByVid(v);
    if (!item) return false;
    if (S.screen === 'player' && S.queue[S.index] && S.queue[S.index].v === v) {
      if (S.paused) togglePause(); else if (!S.playing) playCurrent();
      return true;
    }
    var list = currentList();
    var at = 0, found = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].v === v) { found = i; break; } }
    if (found < 0) { list = [item]; found = 0; }
    S.queue = list.slice(found).map(function (it) { return cloneItem(it); });
    S.index = 0; S.mode = 'seq';
    S.queueLabel = filterLabel() + ' ▶ 이어서';
    S.finished = false; hideFinish();
    var wasPlayer = (S.screen === 'player');
    setScreen('player'); setCurtain(false);
    updateNowPlaying(); loadCurrent(true);
    global.setTimeout(function () { if (!S.playing) showPlayHint(true); }, 2500);
    if (wasPlayer) {
      var pl = global.document.querySelector('.player');
      if (pl && typeof pl.scrollIntoView === 'function') { try { pl.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    }
    return true;
  }

  function goHome() {
    try { if (player && player.stopVideo) player.stopVideo(); } catch (e) {}
    S.playing = false; S.paused = false;
    releaseWakeLock();
    if (S.course) renderHome();
    setScreen('home');
  }
  function showFinish() {
    S.finished = true;
    exitFs();
    setText('fSub', S.queue.length + '개 영상을 다 들었어요. 더 들을까요?');
    show('finish', true); setCurtain(false);
  }
  function hideFinish() { show('finish', false); }

  /* ───────────── 듣는 순서 · 지금 재생 ───────────── */
  function currentVideoId() {
    if (S.screen !== 'player') return '';
    if (!S.queue || !S.queue.length) return '';
    var it = S.queue[S.index];
    return it ? it.v : '';
  }
  function updatePlayingMarks() {
    var d = global.document; if (!d) return;
    var cur = currentVideoId();
    var cards = d.querySelectorAll('.vcard');
    for (var i = 0; i < cards.length; i++) {
      var on = !!cur && cards[i].getAttribute('data-v') === cur;
      cards[i].classList.toggle('playing', on);
      cards[i].setAttribute('aria-current', on ? 'true' : 'false');
    }
  }
  function renderQueue() {
    var box = $('queueList'); if (!box) return;
    if (!S.queue || !S.queue.length) { box.innerHTML = ''; return; }
    var len = S.queue.length;
    var from = Math.max(0, S.index - 3);
    var to = Math.min(len, from + 45);
    var html = '';
    if (from > 0) html += '<div class="q"><span class="qtx"><b>… 앞 ' + from + '편</b></span></div>';
    for (var i = from; i < to; i++) {
      var it = S.queue[i];
      var cls = i < S.index ? 'q past' : (i === S.index ? 'q now' : 'q');
      var mark = i < S.index ? '✓' : (i === S.index ? (S.paused ? '⏸' : (S.playing ? '▶' : '•')) : '');
      html += '<div class="' + cls + '" data-i="' + i + '">' +
        '<span class="qth"><img src="' + thumbUrl(it.v) + '" alt="" loading="lazy" decoding="async"><i class="qn">' + (i + 1) + '</i></span>' +
        '<span class="qtx"><b>' + esc(it.t) + '</b><i>' + esc(it.ch || '') + (it.sec ? ' · ' + mmss(it.sec) : '') + '</i></span>' +
        '<span class="qm">' + mark + '</span></div>';
    }
    if (to < len) html += '<div class="q"><span class="qtx"><b>… 뒤 ' + (len - to) + '편</b></span></div>';
    box.innerHTML = html;
  }
  function updateQuizBtn() {
    var it = S.queue && S.queue[S.index];
    var btn = $('btnQuiz'); if (!btn) return;
    var qz = it && it.qk ? QUIZ[it.qk] : null;
    if (!qz || !qz.length) { show('btnQuiz', false); return; }
    show('btnQuiz', true);
    var done = it.gk && GEMS[it.gk];
    btn.className = 'qbtn' + (done ? ' done' : '');
    btn.innerHTML = (done ? '💎 학습활동 다시 풀기' : '✏️ 학습활동 ' + qz.length + '문제');
  }
  function updateNowPlaying() {
    var it = S.queue && S.queue[S.index];
    setText('qLabel', S.queueLabel || '듣는 순서');
    if (it) {
      setText('npTitle', it.t);
      setText('npMeta', (it.ch || '') + (it.sec ? ' · ' + mmss(it.sec) : ''));
      setText('npOrder', (S.index + 1) + ' / ' + S.queue.length);
      setText('cTitle', it.t);
      setText('cOrder', (S.index + 1) + ' / ' + S.queue.length);
      var left = 0;
      for (var i = S.index; i < Math.min(S.queue.length, S.index + 60); i++) left += (S.queue[i].sec || 0);
      setText('qNote', '남은 ' + (S.queue.length - S.index) + '편' + (left ? ' · 약 ' + minutes(left) + '분' : ''));
    } else { setText('qNote', ''); }
    setText('cPlay', S.paused ? '▶️' : '⏸');
    setText('btnPause', S.paused ? '▶️ 다시 재생' : '⏸ 일시정지');
    renderQueue(); updatePlayingMarks(); updateQuizBtn();
  }

  /* ───────────── 학습활동(퀴즈) ───────────── */
  var QS = { qk: '', gk: '', back: 'player', title: '', qi: 0, tries: 0, total: 0, firstRight: 0, reveal: false, dead: [], finished: false, newGem: false, busy: false, autoT: null };
  function resetQuiz(qk, gk, back, title) {
    /* 화면·테스트가 같은 객체를 계속 바라보도록 새로 만들지 않고 값만 바꿉니다. */
    QS.qk = qk; QS.gk = gk || ''; QS.back = back || 'player'; QS.title = title || '';
    QS.qi = 0; QS.tries = 0; QS.total = (QUIZ[qk] || []).length; QS.firstRight = 0;
    QS.reveal = false; QS.dead = []; QS.finished = false; QS.newGem = false; QS.busy = false;
    if (QS.autoT) { global.clearTimeout(QS.autoT); QS.autoT = null; }
  }
  function qTypeLabel(q) {
    return q.askEn ? '영어' : (q.t === 'say' ? '듣기' : q.t === 'build' ? '글자 조립' : q.t === 'pic' ? '그림' :
      q.t === 'count' ? '세기' : q.t === 'calc' ? '계산' : q.t === 'cmp' ? '크기 비교' : q.t === 'next' ? '다음 수' : '생각하기');
  }
  function blockColors(n) {
    var pal = ['#ff5a5f', '#ffb020', '#3ec1a0', '#5b8def', '#a259ff', '#ff7ab6'];
    var out = '';
    for (var i = 0; i < n; i++) out += '<i style="background:' + pal[i % pal.length] + '"></i>';
    return out;
  }
  function qVisual(q) {
    if (q.t === 'count') return '<div class="blkrow">' + blockColors(q.blocks || 1) + '</div>';
    if (q.t === 'calc') return '<div class="eq">' + esc(q.calc || '') + ' = ?</div>';
    if (q.t === 'build') return '<div class="parts">' + (q.parts || []).map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('<em style="font-style:normal;font-size:1.2rem">+</em>') + '</div>';
    if (q.t === 'pic') return '<div class="pic">' + esc(q.emoji || '') + '</div>';
    if (q.t === 'say') return '<button class="speakerbig" type="button" data-say="' + esc(q.say) + '" aria-label="다시 듣기">🔊</button>';
    return '';
  }
  function openQuiz(qk, gk, back, title) {
    var qs = QUIZ[qk];
    if (!qs || !qs.length) return;
    try { if (player && player.pauseVideo) player.pauseVideo(); } catch (e) {}
    resetQuiz(qk, gk, back || (S.screen === 'player' ? 'player' : 'home'), title);
    renderQuiz();
    setScreen('quiz');
    var q = qs[0];
    if (q && q.t === 'say') global.setTimeout(function () { speak(q.say, 'en-US', .85); }, 320);
  }
  function renderQuiz() {
    var box = $('screenQuiz'); if (!box) return;
    var qs = QUIZ[QS.qk] || [];
    if (!qs.length) { box.innerHTML = ''; return; }
    if (QS.finished) { box.innerHTML = resultHtml(qs); return; }
    var q = qs[QS.qi];
    var opts = (q.opts || []).map(function (o, k) {
      var ko = q.optsKo && q.optsKo[k] ? '<small>' + esc(q.optsKo[k]) + '</small>' : '';
      var cls = 'opt';
      if (QS.reveal || QS.tries >= 2) {
        if (k === q.a) cls += ' right';
        else if (QS.dead.indexOf(k) >= 0) cls += ' wrong dead';
      } else if (QS.dead.indexOf(k) >= 0) cls += ' dead';
      return '<button type="button" class="' + cls + '" data-pick="' + k + '"' + ((QS.dead.indexOf(k) >= 0 || QS.reveal) ? ' disabled' : '') + '>' +
        '<span class="idx">' + (k + 1) + '</span><span class="lbl">' + esc(o) + ko + '</span></button>';
    }).join('');
    var fb = '';
    if (QS.tries === 1 && !QS.reveal) fb = '<div class="fb hint show">아차! <b>한 번 더</b> 생각해 볼까요? 💪</div>';
    else if (QS.reveal) {
      fb = '<div class="fb ' + (QS.tries === 0 ? 'good' : 'ans') + ' show">' +
        (QS.tries === 0 ? '정답이야! 🎉 ' : '이게 정답이에요! ') + esc(q.why || '') + '</div>';
    }
    var askKo = q.askEn ? '<div class="askEn">' + esc(q.askEn) + '</div><div class="askKo">' + esc(q.ask) + '</div>'
      : '<div class="ask"><span>' + esc(q.ask) + '</span><button type="button" class="spk" data-read="' + esc(q.ask) + '" data-lang="ko-KR" aria-label="읽어 주기">🔊</button></div>';
    var extraSpk = q.askEn ? '<button type="button" class="mini" style="margin-top:10px" data-read="' + esc(q.askEn + '. ' + (q.opts || []).join(', ')) + '" data-lang="en-US">🔊 영어로 듣기</button>' : '';
    box.innerHTML = '<div class="qz">' +
      '<div class="qbar"><button type="button" class="icbtn" data-qback="1" aria-label="뒤로">←</button>' +
      '<span class="pbar"><i style="width:' + Math.round((QS.qi + 1) / qs.length * 100) + '%"></i></span>' +
      '<span class="num">' + (QS.qi + 1) + ' / ' + qs.length + '</span></div>' +
      (QS.title ? '<div class="listh" style="margin:0 2px 6px"><b>' + esc(QS.title) + '</b><span>학습활동</span></div>' : '') +
      '<div class="qcard"><span class="qtype">' + qTypeLabel(q) + '</span>' + askKo + extraSpk +
      '<div class="vis">' + qVisual(q) + '</div>' +
      '<div class="opts">' + opts + '</div>' + fb +
      '<button type="button" class="nextbtn ' + (QS.reveal ? 'show' : '') + '" data-qnext="1">' + (QS.qi + 1 === qs.length ? '결과 보기 🎉' : '다음 문제 →') + '</button>' +
      '</div></div>';
  }
  function resultHtml(qs) {
    var got = !!QS.newGem;
    var again = '';
    if (!got && !GEMS[QS.gk]) {
      again = '<button type="button" class="bigbtn" data-qvideo="1">▶ 영상 보고 보석 받기</button>';
    }
    return '<div class="result">' +
      '<div style="position:relative">' + (got ? '<div class="gemwin">💎</div><span class="spark" style="left:-52px;top:6px">✨</span><span class="spark" style="right:-54px;top:22px;animation-delay:.3s">✨</span><span class="spark" style="left:-26px;bottom:-4px;animation-delay:.6s">⭐</span><span class="spark" style="right:-30px;bottom:2px;animation-delay:.9s">✨</span>' : '<div class="gemwin">🌟</div>') + '</div>' +
      '<h2>' + (got ? '보석을 얻었어요!' : '학습활동 끝!') + '</h2>' +
      '<div class="score">' + QS.total + '문제 중 ' + QS.firstRight + '개 맞혔어요</div>' +
      '<p>' + (got ? '영상 보고 학습까지, 보석 하나 획득!' : (GEMS[QS.gk] ? '이미 받은 보석이에요. 다시 봐도 좋아요!' : '영상을 먼저 보면 보석을 받을 수 있어요')) + '</p>' +
      '<div class="btns">' + again +
      '<button type="button" class="bigbtn ghost" data-qback="1">닫기</button>' +
      '<button type="button" class="mini" data-qhome="1">🏠 처음으로</button></div></div>';
  }
  function itemByIdGk(gk) {
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].gk === gk) return CATALOG[i];
    return null;
  }
  function playByGk(gk) {
    var it = itemByIdGk(gk);
    if (!it) return false;
    /* 그 영상이 있는 시리즈로 목록을 맞추고 그 영상부터 재생합니다(학습활동 결과 화면에서). */
    if (it.sr) { S.cat = it.cat; S.sr = it.sr; S.limit = 48; renderChips(); }
    return playItem(it.v);
  }
  function finishQuiz() {
    var prev = BEST[QS.gk] || 0;
    if (QS.firstRight > prev || !(QS.gk in BEST)) { BEST[QS.gk] = Math.max(prev, QS.firstRight); saveBest(); }
    QS.newGem = false;
    if (VID[QS.gk] && !GEMS[QS.gk]) { GEMS[QS.gk] = 1; saveGem(); QS.newGem = true; sndGem(); }
    if (!GEMS[QS.gk] && !VID[QS.gk]) sndGood();
    QS.finished = true;
    renderQuiz();
    bumpGem();
  }
  function advanceQuiz() {
    if (QS.autoT) { clearTimeout(QS.autoT); QS.autoT = null; }
    if (QS.busy) return;
    QS.busy = true; global.setTimeout(function () { QS.busy = false; }, 260);
    var qs = QUIZ[QS.qk] || [];
    if (QS.qi + 1 < qs.length) {
      QS.qi++; QS.tries = 0; QS.reveal = false; QS.dead = [];
      renderQuiz();
      var q = qs[QS.qi];
      if (q && q.t === 'say') global.setTimeout(function () { speak(q.say, 'en-US', .85); }, 320);
    } else finishQuiz();
  }
  function closeQuiz() {
    if (QS.back === 'player') setScreen('player');
    else setScreen('home');
    updateNowPlaying();
  }

  /* ───────────── 사이트워드 100 ───────────── */
  function openWords() {
    S.cat = 'word'; S.sr = '';
    renderChips();
    var box = $('screenWords');
    if (!box) return;
    if (!SW.length) {
      box.innerHTML = '<div class="qbar"><button type="button" class="icbtn" data-wordsback="1">←</button><span class="num">사이트워드 100</span></div>' +
        '<div class="loading">단어 카드를 불러오는 중이에요…</div>';
      loadBlocks(function () {
        SW = (BD && BD.sw) ? BD.sw : [];
        if (S.screen === 'words') openWords();
      });
      setScreen('words');
      return;
    }
    var chips = SW.map(function (w, i) { return '<button type="button" class="swchip" data-word="' + i + '">' + esc(w.word) + '</button>'; }).join('');
    box.innerHTML = '<div class="qbar"><button type="button" class="icbtn" data-wordsback="1" aria-label="뒤로">←</button>' +
      '<span class="pbar"><i style="width:100%"></i></span><span class="num">100단어</span></div>' +
      '<div class="swhead" style="margin-top:2px"><span class="word" style="font-size:1.5rem">사이트워드 100</span></div>' +
      '<div class="swnote">자주 나오는 영어 단어 100개 · 눌러서 문장까지 들어요</div>' +
      '<div class="swgrid">' + chips + '</div>';
    setScreen('words');
  }
  function openWord(i) {
    var w = SW[i]; if (!w) { openWords(); return; }
    var box = $('screenWord');
    var sents = (w.sentences || []).map(function (x, k) {
      return '<div class="sent" data-si="' + k + '"><span class="n">' + (k + 1) + '</span><span class="tx">' +
        '<span class="en">' + esc(x.en) + '</span><span class="ko">' + esc(x.ko) + '</span></span>' +
        '<button type="button" class="snd" data-read="' + esc(x.en) + '" data-lang="en-US">🔊</button></div>';
    }).join('');
    box.innerHTML = '<div class="qbar"><button type="button" class="icbtn" data-wordsback="1" aria-label="뒤로">←</button>' +
      '<span class="pbar"><i style="width:' + Math.round((i + 1) / SW.length * 100) + '%"></i></span>' +
      '<span class="num">' + (i + 1) + ' / ' + SW.length + '</span></div>' +
      '<div class="swhead"><span class="word">' + esc(w.word) + '</span><span class="ko">' + esc(w.word_ko) + '</span></div>' +
      '<div class="swnote">' + esc(w.note || '') + '</div>' +
      '<div class="swbtns"><button type="button" data-read="' + esc(w.word) + '" data-lang="en-US">🔊 보통</button>' +
      '<button type="button" data-read="' + esc(w.word) + '" data-lang="en-US" data-rate="0.55">🐢 천천히</button></div>' +
      '<button type="button" class="mini" data-playall="' + i + '">🔁 문장 10개 이어 듣기</button>' +
      '<div class="slist">' + sents + '</div>' +
      '<div class="swbtns">' + (i > 0 ? '<button type="button" data-word="' + (i - 1) + '">← 이전 단어</button>' : '') +
      (i < SW.length - 1 ? '<button type="button" data-word="' + (i + 1) + '">다음 단어 →</button>' : '') + '</div>';
    setScreen('word');
  }
  var swStop = false;
  function playAllSentences(i) {
    var w = SW[i]; if (!w) return;
    var list = (w.sentences || []).slice();
    swStop = false;
    var k = 0;
    function mark(n, on) { var el = global.document.querySelector('.sent[data-si="' + n + '"]'); if (el) el.classList.toggle('on', !!on); }
    function done() { for (var n = 0; n < list.length; n++) mark(n, false); }
    function step() {
      if (swStop || k >= list.length) { done(); return; }
      mark(k - 1, false); mark(k, true);
      var advanced = false;
      function nxt() { if (advanced) return; advanced = true; if (swStop) return; k++; global.setTimeout(step, 420); }
      try {
        var u = new global.SpeechSynthesisUtterance(list[k].en);
        u.lang = 'en-US'; u.rate = .84;
        var v = voices.filter(function (x) { return (x.lang || '').toLowerCase().indexOf('en') === 0; })[0];
        if (v) u.voice = v;
        u.onend = nxt; u.onerror = nxt;
        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(u);
        global.setTimeout(function () { if (!advanced) nxt(); }, Math.max(1800, list[k].en.length * 80));
      } catch (e) { global.setTimeout(function () { if (!advanced) nxt(); }, 1400); }
    }
    step();
  }

  /* ───────────── 커튼 모드 ───────────── */
  function setCurtain(on) {
    S.curtain = !!on;
    var el = $('curtain'); if (el) el.classList.toggle('open', S.curtain);
    if (global.document) global.document.body.classList.toggle('curtain-on', S.curtain);
    if (S.curtain) { startClock(); updateNowPlaying(); } else stopClock();
  }
  function tickClock() {
    var d = new Date();
    setText('cClock', pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()));
  }
  function startClock() { if (S.clockTimer) return; tickClock(); S.clockTimer = global.setInterval(tickClock, 1000) || null; }
  function stopClock() { if (S.clockTimer) { global.clearInterval(S.clockTimer); S.clockTimer = null; } }

  /* ───────────── 화면 꽉 채우기 · 가로로 크게 ───────────── */
  function natFsEl() {
    var d = global.document; if (!d) return null;
    return d.fullscreenElement || d.webkitFullscreenElement || null;
  }
  function isPortraitView() {
    var w = global.innerWidth || 0, h = global.innerHeight || 0;
    if (!w || !h) return true;
    return h >= w;
  }
  function fsBtnLabel() {
    setText('ytFsLand', S.fsLand ? '🔄 세로로 보기' : '🔄 가로로 크게');
    setText('ytFsRot', S.fsLand ? '🔄 세로 복귀' : '🔄 가로 회전');
    var rot = $('ytFsRot');
    if (rot) rot.classList.toggle('hidden', !S.fsLand && !isPortraitView());
  }
  function setFsLand(on) {
    S.fsLand = !!on;
    if (global.document) global.document.body.classList.toggle('fs-land', S.fsLand);
    fsBtnLabel();
  }
  function exitFs() {
    if (!global.document) return;
    S.fsPseudo = false; setFsLand(false);
    global.document.body.classList.remove('fs-on', 'fs-native');
    var n = natFsEl();
    if (n) { try { (global.document.exitFullscreen || global.document.webkitExitFullscreen || function () {}).call(global.document); } catch (e) {} }
  }
  function enterFsLand() {
    if (!global.document || S.screen !== 'player') return;
    var n = natFsEl();
    if (n) { try { (global.document.exitFullscreen || global.document.webkitExitFullscreen || function () {}).call(global.document); } catch (e) {} }
    global.document.body.classList.remove('fs-native');
    S.fsPseudo = true;
    global.document.body.classList.add('fs-on');
    setFsLand(isPortraitView());
  }
  function toggleFsRot() {
    if (S.fsLand) { setFsLand(false); return; }
    if (!isPortraitView()) return;
    if (!S.fsPseudo && !natFsEl()) { enterFsLand(); return; }
    setFsLand(true);
  }
  function enterFs() {
    if (!global.document || S.screen !== 'player') return;
    if (S.fsPseudo || natFsEl()) return;
    var host = global.document.querySelector('#screenPlayer .player');
    if (!host) return;
    var fn = host.requestFullscreen || host.webkitRequestFullscreen;
    if (!fn) { S.fsPseudo = true; global.document.body.classList.add('fs-on'); return; }
    var p = null;
    try { p = fn.call(host); } catch (e) { S.fsPseudo = true; global.document.body.classList.add('fs-on'); return; }
    if (p && typeof p.then === 'function') {
      p.then(function () { global.document.body.classList.add('fs-native'); })
       .catch(function () { S.fsPseudo = true; global.document.body.classList.add('fs-on'); });
    } else {
      global.setTimeout(function () {
        if (!global.document) return;
        if (natFsEl()) global.document.body.classList.add('fs-native');
        else { S.fsPseudo = true; global.document.body.classList.add('fs-on'); }
      }, 160);
    }
  }
  function toggleFs() { if (S.fsPseudo || natFsEl()) exitFs(); else enterFs(); }

  /* ───────────── 화면 꺼짐 방지 ───────────── */
  function acquireWakeLock() {
    if (S.wakeLock) return;
    if (!(global.navigator && global.navigator.wakeLock)) return;
    try {
      var p = global.navigator.wakeLock.request('screen');
      if (p && typeof p.then === 'function') {
        p.then(function (sentinel) {
          S.wakeLock = sentinel;
          if (sentinel && typeof sentinel.addEventListener === 'function') sentinel.addEventListener('release', function () { S.wakeLock = null; });
        }).catch(function () { S.wakeLock = null; });
      }
    } catch (e) { S.wakeLock = null; }
  }
  function releaseWakeLock() { if (!S.wakeLock) return; try { S.wakeLock.release(); } catch (e) {} S.wakeLock = null; }
  function onVisibility() {
    if (!global.document || global.document.visibilityState !== 'visible') return;
    if (!S.playing || S.paused) return;
    releaseWakeLock(); acquireWakeLock();
  }

  /* ───────────── 이벤트 ───────────── */
  var wired = false;
  function wire() {
    if (wired) return;
    wired = true;
    var d = global.document;
    function on(id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); fn(ev); });
    }
    on('btnStart', function () { start(); });
    on('btnShuffle', function () { startList('random'); });
    on('btnSeq', function () { startList('seq'); });
    on('btnCourseToggle', function () { toggleCoursePreview(); });
    on('btnHome', goHome);
    on('btnPause', togglePause);
    on('btnNext', function () { next(false); });
    on('btnPrev', prev);
    on('btnCurtain', function () { setCurtain(true); });
    on('btnVideo', function () { setCurtain(false); });
    on('ytFsLand', function () { enterFsLand(); });
    on('ytFs', function () { toggleFs(); });
    on('ytFsRot', function () { toggleFsRot(); });
    on('ytFsClose', function () { exitFs(); });
    on('cPlay', togglePause);
    on('cNext', function () { next(false); });
    on('cPrev', prev);
    on('btnRandom', function () { randomContinue(); });
    on('btnCourse', restartCourse);
    on('btnMoreFinish', function () { extendCourse(); });
    on('btnOtherFinish', function () { changeCourse({}); });
    on('btnHomeFinish', goHome);
    on('playHint', function () { if (player) playCurrent(); else loadCurrent(true); });
    on('btnQuiz', function () {
      var it = S.queue && S.queue[S.index];
      if (it && it.qk) openQuiz(it.qk, it.gk, 'player', it.t);
    });
    on('btnMore', function () { S.limit += 48; renderList(); });
    on('btnBackBoard', function () { S.sr = ''; S.allV = false; S.limit = 48; renderChips(); renderList(); updateHomeView(); scrollTop(); });
    on('btnAllVideos', function () { allVideosView(true); });
    on('btnSeriesSeq', function () { startList('seq'); });
    on('btnSeriesRnd', function () { startList('random'); });
    on('btnMorePlayer', function () { S.limit += 48; renderList(); });
    on('gemTop', function () {
      if (SW.length) openWords(); else toast('학습활동을 풀면 💎 보석을 모아요');
    });
    var ql = $('queueList');
    if (ql) ql.addEventListener('click', function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest('[data-i]') : null;
      if (!row) return;
      var i = parseInt(row.getAttribute('data-i'), 10);
      if (!isNaN(i) && i >= 0 && i < S.queue.length) { S.index = i; loadCurrent(true); updateNowPlaying(); }
    });

    if (d && d.addEventListener) {
      d.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;

        var card = t.closest('.vcard[data-v]');
        if (card) { if (ev.preventDefault) ev.preventDefault(); playItem(card.getAttribute('data-v')); return; }

        var cat = t.closest('.chip[data-cat]');
        if (cat) {
          if (ev.preventDefault) ev.preventDefault();
          var k = cat.getAttribute('data-cat');
          if (k === 'word') { openWords(); return; }
          setCat(k);
          return;
        }
        var sc = t.closest('.schip[data-sr]');
        if (sc) {
          if (ev.preventDefault) ev.preventDefault();
          setSeries(sc.getAttribute('data-sr') || '');
          return;
        }
        var scd = t.closest('.scard[data-sr]');
        if (scd) {
          if (ev.preventDefault) ev.preventDefault();
          setSeries(scd.getAttribute('data-sr') || '');
          return;
        }
        if (t.closest('.scard[data-words]')) {
          if (ev.preventDefault) ev.preventDefault();
          openWords();
          return;
        }
        var qb = t.closest('[data-quiz]');
        if (qb) {
          if (ev.preventDefault) ev.preventDefault();
          openQuiz(qb.getAttribute('data-quiz'), qb.getAttribute('data-qgk'), 'home', '시리즈 퀴즈');
          return;
        }
        var pick = t.closest('[data-pick]');
        if (pick && !pick.disabled) {
          var kk = +pick.getAttribute('data-pick');
          var qs = QUIZ[QS.qk] || [];
          var q = qs[QS.qi]; if (!q) return;
          if (kk === q.a) {
            if (QS.tries === 0) QS.firstRight++;
            sndGood(); QS.reveal = true;
            renderQuiz();
            QS.autoT = global.setTimeout(function () { advanceQuiz(); }, 1150);
          } else {
            QS.tries++; QS.dead.push(kk); sndBad();
            if (QS.tries >= 2) QS.reveal = true;
            renderQuiz();
          }
          return;
        }
        if (t.closest('[data-qnext]')) { advanceQuiz(); return; }
        if (t.closest('[data-qback]')) { closeQuiz(); return; }
        if (t.closest('[data-qhome]')) { goHome(); return; }
        var qv = t.closest('[data-qvideo]');
        if (qv) {
          var gk2 = QS.gk;
          closeQuiz();
          playByGk(gk2);
          return;
        }
        var rd = t.closest('[data-read]');
        if (rd) { speak(rd.getAttribute('data-read'), rd.getAttribute('data-lang') || 'en-US', parseFloat(rd.getAttribute('data-rate') || '.92')); return; }
        var sy = t.closest('[data-say]');
        if (sy) { speak(sy.getAttribute('data-say'), 'en-US', .82); return; }
        var pa = t.closest('[data-playall]');
        if (pa) { playAllSentences(+pa.getAttribute('data-playall')); return; }
        var wd = t.closest('[data-word]');
        if (wd) { openWord(+wd.getAttribute('data-word')); return; }
        if (t.closest('[data-wordsback]')) {
          if (S.screen === 'word') { openWords(); }
          else { S.cat = 'all'; renderChips(); setScreen('home'); }
          return;
        }
      });
      d.addEventListener('visibilitychange', onVisibility);
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
        d.addEventListener(ev, function () {
          if (natFsEl()) { d.body.classList.add('fs-native'); return; }
          d.body.classList.remove('fs-native');
        });
      });
    }
  }

  function boot() {
    wire();
    if (BD) buildCatalog();
    S.variant = 0;
    S.course = buildCourse(todayStr(), S.variant);
    renderChips();
    renderHome();
    renderBoard();
    renderList();
    updateHomeView();
    fsBtnLabel();
    setScreen('home');
    toggleCoursePreview(false);
    tickClock();
    bumpGem();
    updatePlayNote();
    ensureYT();
    /* 라디오만 들을 때를 위해 블록스 자료는 뒤에서 조용히 미리 받아 둡니다. */
    global.setTimeout(function () { loadBlocks(); }, 900);
  }

  var App = {
    version: '12.0.0',
    data: RADIO,
    series: SERIE,
    defs: DEFS,
    cats: CATS,
    catalog: CATALOG,
    state: S,
    quiz: QUIZ,
    todayStr: todayStr,
    buildCourse: buildCourse,
    start: start,
    startList: startList,
    next: next,
    prev: prev,
    togglePause: togglePause,
    changeCourse: changeCourse,
    extendCourse: extendCourse,
    randomContinue: randomContinue,
    restartCourse: restartCourse,
    playItem: playItem,
    goHome: goHome,
    setCat: setCat,
    setSeries: setSeries,
    allVideosView: allVideosView,
    renderBoard: renderBoard,
    updateHomeView: updateHomeView,
    openQuiz: openQuiz,
    openWords: openWords,
    openWord: openWord,
    setCurtain: setCurtain,
    enterFsLand: enterFsLand,
    enterFs: enterFs,
    exitFs: exitFs,
    toggleFs: toggleFs,
    toggleFsRot: toggleFsRot,
    isFsLand: function () { return !!S.fsLand; },
    isPortraitView: isPortraitView,
    onEnded: onEnded,
    renderHome: renderHome,
    renderList: renderList,
    renderChips: renderChips,
    renderQueue: renderQueue,
    updateNowPlaying: updateNowPlaying,
    toggleCoursePreview: toggleCoursePreview,
    thumbUrl: thumbUrl,
    mmss: mmss,
    esc: esc,
    gemCount: gemCount,
    getPlayer: function () { return player; },
    blocksState: function () { return blocksState; },
    loadBlocks: loadBlocks,
    _internals: { S: S, setScreen: setScreen, currentList: currentList, QS: QS, itemByVid: itemByVid }
  };
  global.RadioApp = App;

  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(window);

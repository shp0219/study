/* 유니혀니 영어·파닉스 놀이터 — 허브 앱 (v2)
   · 입장: 👧 유니 / 👦 혀니  →  localStorage['uni_english_hub_v1'] 의 profiles.yuni / profiles.hyeoni 에 완전 분리 저장
   · 허브: 포도 동화 「소리 씨앗 숲」 4장 16유닛 모험 지도 + 영어 회화 놀이터(lv/index.html) 연결
   · 파닉스: 원리 + 읽기 시트(단어 → 짧은 구 → 문장), Web Speech API(en-US), 0.7x / 1.0x
   · 퀴즈: 듣고 고르기 · 빈칸 채우기 · 뜻 고르기 · 문장 완성 — 오답엔 힌트만, 정답이면 별 ★ → 자동 넘김
   · 모든 터치마다 즉시 저장 → ▶ 이어서 모험하기 (읽기 탭 · 퀴즈 문제 번호까지)
*/
(function () {
  'use strict';

  var D = window.PHONICS_DATA;
  if (!D) return;

  var KEY = 'uni_english_hub_v1';
  var LV_KEY = 'unihyeoni-english-v1';
  var LV_RESUME_KEY = 'unihyeoni-english-resume-v1';
  var LV_MAX_STARS = 18;                 /* 영어 놀이터: Lv.1~6 × 최대 3별 */

  var VOWELS = 'aeiou';
  var GRA = ['tch', 'dge', 'igh', 'ch', 'sh', 'th', 'wh', 'ck', 'ng', 'nk', 'qu',
    'ai', 'ay', 'ea', 'ee', 'oa', 'oo', 'ou', 'ow', 'oi', 'oy', 'au', 'aw', 'ue',
    'ar', 'er', 'ir', 'or', 'ur'];

  var ORDER = ['yuni', 'hyeoni'];
  var CHARS = {
    yuni: {
      id: 'yuni', name: '유니', role: '언니', lv: 'uni', color: '#ff7fa8', soft: '#fff0f5',
      tag: '소리 수집가', hello: '유니, 글자마다 이름이 있단다! 같이 가자! 🌸'
    },
    hyeoni: {
      id: 'hyeoni', name: '혀니', role: '동생', lv: 'hyeoni', color: '#4a9df8', soft: '#eef5ff',
      tag: '모험 대장', hello: '혀니, 노래처럼 따라 해 봐! 나도 갈래! ⚽'
    }
  };

  var STEP_NAME = { words: '단어', phrases: '짧은 구', sentences: '문장' };
  var STEPS = ['words', 'phrases', 'sentences'];

  /* ───────────────────── 캐릭터 그림 (SVG) ───────────────────── */

  function charSvg(id) {
    var bg = (id === 'hyeoni') ? '#eef5ff' : '#fff0f5';
    var body;
    if (id === 'hyeoni') {
      body = '<circle cx="32" cy="35" r="17.6" fill="#ffe0c9"/>' +
        '<path d="M15.6 33.5c0-9.6 7.3-15.6 16.4-15.6s16.4 6 16.4 15.6c0 1.2-.5 2-1.4 2.4-1-7.4-6.6-11.4-15-11.4s-14 4-15 11.4c-.9-.4-1.4-1.2-1.4-2.4z" fill="#3b3040"/>' +
        '<path d="M13 31.6a19 19 0 0 1 38 0z" fill="#5aa9ff"/>' +
        '<rect x="9.5" y="30.4" width="45" height="5.6" rx="2.8" fill="#3d8bfd"/>' +
        '<circle cx="32" cy="14.6" r="2.4" fill="#3d8bfd"/>' +
        '<ellipse cx="26" cy="36.6" rx="2" ry="2.7" fill="#3a2a3a"/>' +
        '<ellipse cx="38" cy="36.6" rx="2" ry="2.7" fill="#3a2a3a"/>' +
        '<circle cx="26.7" cy="35.7" r=".75" fill="#fff"/>' +
        '<circle cx="38.7" cy="35.7" r=".75" fill="#fff"/>' +
        '<path d="M27.6 43.4q4.4 4 8.8 0" stroke="#c2543f" stroke-width="2.1" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="21" cy="41" rx="3" ry="1.9" fill="#ffb3b3" opacity=".75"/>' +
        '<ellipse cx="43" cy="41" rx="3" ry="1.9" fill="#ffb3b3" opacity=".75"/>' +
        '<circle cx="22.4" cy="38.8" r=".75" fill="#d99a6c" opacity=".7"/>' +
        '<circle cx="41.6" cy="38.8" r=".75" fill="#d99a6c" opacity=".7"/>';
    } else {
      body = '<circle cx="11.6" cy="39" r="8.6" fill="#6b4632"/>' +
        '<circle cx="52.4" cy="39" r="8.6" fill="#6b4632"/>' +
        '<circle cx="32" cy="32" r="20.6" fill="#6b4632"/>' +
        '<circle cx="32" cy="34.4" r="17.4" fill="#ffe3cf"/>' +
        '<path d="M15 30.4c0-9.4 7.3-15.4 17-15.4s17 6 17 15.4c0 2.6-.8 4-2.4 4.6-.4-7.4-6-11.4-14.6-11.4s-14.2 4-14.6 11.4c-1.6-.6-2.4-2-2.4-4.6z" fill="#6b4632"/>' +
        '<path d="M43.8 16.4l4.8-3.4 1 5.8 5.4 1.6-4.4 3.6 1 5.6-5-2.8-4.6 3 .6-5.8-4.4-3.4z" fill="#ff7fa8"/>' +
        '<ellipse cx="26" cy="34.6" rx="2" ry="2.8" fill="#3a2a3a"/>' +
        '<ellipse cx="38" cy="34.6" rx="2" ry="2.8" fill="#3a2a3a"/>' +
        '<circle cx="26.8" cy="33.6" r=".78" fill="#fff"/>' +
        '<circle cx="38.8" cy="33.6" r=".78" fill="#fff"/>' +
        '<path d="M27.8 42.2q4.2 4 8.4 0" stroke="#c2543f" stroke-width="2.1" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="20.8" cy="39.6" rx="3.1" ry="2" fill="#ffb3b3" opacity=".8"/>' +
        '<ellipse cx="43.2" cy="39.6" rx="3.1" ry="2" fill="#ffb3b3" opacity=".8"/>';
    }
    return '<svg viewBox="0 0 64 64" role="img" aria-label="' + (id === 'hyeoni' ? '혀니' : '유니') +
      '" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="32" fill="' + bg + '"/>' +
      '<g transform="translate(32 32) scale(.76) translate(-32 -32)">' + body + '</g></svg>';
  }

  /* ───────────────────────── 상태 ───────────────────────── */

  function blankProfile() {
    return { stars: 0, done: {}, read: {}, quiz: {}, cursor: null, english: null };
  }

  var S = {
    v: 1, char: null, speed: 1, sound: true,
    profiles: { yuni: blankProfile(), hyeoni: blankProfile() }
  };

  function num(v, d) {
    return (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.floor(v) : d;
  }
  function str(v) { return typeof v === 'string' ? v : ''; }
  function knownPid(pid) {
    for (var i = 0; i < D.patterns.length; i++) if (D.patterns[i].pid === pid) return true;
    return false;
  }

  function normRead(o) {
    var r = { items: { words: [], phrases: [], sentences: [] }, last: null };
    if (!o || typeof o !== 'object') return r;
    var it = (o.items && typeof o.items === 'object') ? o.items : {};
    STEPS.forEach(function (k) {
      if (Array.isArray(it[k])) {
        r.items[k] = it[k].filter(function (x) { return typeof x === 'string'; }).slice(-400);
      }
    });
    if (o.last && typeof o.last === 'object' && STEPS.indexOf(o.last.step) >= 0 && typeof o.last.value === 'string') {
      r.last = { step: o.last.step, value: o.last.value, at: num(o.last.at, 0) };
    }
    return r;
  }

  function normQuiz(o) {
    var q = { i: 0, right: 0, done: false, tries: [], hist: [] };
    if (!o || typeof o !== 'object') return q;
    q.i = num(o.i, 0);
    q.right = num(o.right, 0);
    q.done = (o.done === true);
    if (Array.isArray(o.tries)) {
      q.tries = o.tries.filter(function (x) { return typeof x === 'number' && x >= 0 && x < 12; }).slice(0, 12);
    }
    if (Array.isArray(o.hist)) {
      q.hist = o.hist.filter(function (x) { return x && typeof x === 'object' && typeof x.i === 'number'; })
        .slice(-300).map(function (x) { return { i: num(x.i, 0), ok: (x.ok === true), c: str(x.c).slice(0, 40) }; });
    }
    return q;
  }

  function normProfile(o) {
    var p = blankProfile();
    if (!o || typeof o !== 'object') return p;
    p.stars = num(o.stars, 0);
    if (o.done && typeof o.done === 'object') {
      Object.keys(o.done).forEach(function (pid) {
        var d = o.done[pid];
        if (d && typeof d === 'object' && knownPid(pid)) p.done[pid] = { ans: num(d.ans, 0), right: num(d.right, 0) };
      });
    }
    if (o.read && typeof o.read === 'object') {
      Object.keys(o.read).forEach(function (pid) { if (knownPid(pid)) p.read[pid] = normRead(o.read[pid]); });
    }
    if (o.quiz && typeof o.quiz === 'object') {
      Object.keys(o.quiz).forEach(function (pid) { if (knownPid(pid)) p.quiz[pid] = normQuiz(o.quiz[pid]); });
    }
    if (o.cursor && typeof o.cursor === 'object') {
      if (o.cursor.course === 'english') {
        p.cursor = { course: 'english', level: Math.min(6, Math.max(1, num(o.cursor.level, 1))), at: num(o.cursor.at, 0) };
      } else if (D.byId[o.cursor.unitId]) {
        var u = D.byId[o.cursor.unitId], ok = false;
        u.patterns.forEach(function (x) { if (x.key === o.cursor.pid) ok = true; });
        p.cursor = {
          course: 'phonics', unitId: u.id, pid: ok ? o.cursor.pid : u.patterns[0].key,
          tab: (o.cursor.tab === 'quiz') ? 'quiz' : 'listen',
          step: STEPS.indexOf(o.cursor.step) >= 0 ? o.cursor.step : 'words',
          at: num(o.cursor.at, 0)
        };
      }
    }
    if (o.english && typeof o.english === 'object') {
      p.english = {
        char: (o.english.char === 'hyeoni' ? 'hyeoni' : 'yuni'),
        levels: (o.english.levels && typeof o.english.levels === 'object') ? o.english.levels : {},
        raw: (o.english.raw && typeof o.english.raw === 'object') ? o.english.raw : null,
        savedAt: num(o.english.savedAt, 0)
      };
    }
    return p;
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      S.speed = (o.speed === 0.7) ? 0.7 : 1;
      S.sound = (o.sound !== false);
      if (ORDER.indexOf(o.char) >= 0) S.char = o.char;
      if (o.profiles && typeof o.profiles === 'object') {
        ORDER.forEach(function (c) { S.profiles[c] = normProfile(o.profiles[c]); });
      }
    } catch (e) { /* 깨진 저장값은 처음부터 */ }
  }

  function save() {
    try { S.v = 1; window.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ }
  }

  var view = {
    screen: 'pick', unitId: null, pid: null, tab: 'listen', step: 'words',
    quiz: null, qs: null, quizPid: null, qi: 0, locked: false, timer: null,
    mapCh: null, unitFrom: 'home'
  };

  /* ───────────────────────── 도구 ───────────────────────── */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(arr) {
    var out = [];
    for (var i = 0; i < arr.length; i++) if (out.indexOf(arr[i]) < 0) out.push(arr[i]);
    return out;
  }

  /* ─────────────────── 글자 나누기 · 강조 위치 ─────────────────── */

  function chipsOf(word) {
    var w = String(word).toLowerCase();
    var out = [], i = 0;
    while (i < w.length) {
      var hit = null;
      for (var k = 0; k < GRA.length; k++) {
        if (w.substr(i, GRA[k].length) === GRA[k]) { hit = GRA[k]; break; }
      }
      if (!hit && i + 1 < w.length && w[i] === w[i + 1] && 'fllsz'.indexOf(w[i]) >= 0) hit = w[i] + w[i + 1];
      var t = hit || w[i];
      out.push({ t: t, s: i, e: i + t.length });
      i += t.length;
    }
    return out;
  }

  function markInfo(word, p) {
    var w = String(word).toLowerCase();
    if (!p || p.kind === 'none') return null;

    if (p.kind === 'magic') {
      var eIdx = w.lastIndexOf('e');
      if (eIdx < 2) return null;
      var vi = -1;
      for (var i = 0; i < eIdx; i++) { if (VOWELS.indexOf(w[i]) >= 0) { vi = i; break; } }
      if (vi < 0) return null;
      return { type: 'magic', range: [vi, vi + 1], silent: [eIdx, eIdx + 1] };
    }
    if (p.kind === 'blend-start' || p.kind === 'blend-end') {
      var fv = -1, lv = -1, j;
      for (j = 0; j < w.length; j++) { if (VOWELS.indexOf(w[j]) >= 0) { fv = j; break; } }
      for (j = w.length - 1; j >= 0; j--) { if (VOWELS.indexOf(w[j]) >= 0) { lv = j; break; } }
      if (fv < 0 || lv < 0) return null;
      if (p.kind === 'blend-start') {
        if (fv < 2) return null;
        return { type: 'sub', range: [0, fv] };
      }
      if (lv > w.length - 3) return null;
      return { type: 'sub', range: [lv + 1, w.length] };
    }
    if (p.kind === 'double') {
      var m = /([a-z])\1/.exec(w);
      if (!m) return null;
      return { type: 'sub', range: [m.index, m.index + 2] };
    }
    if (p.kind === 'dg' || p.kind === 'rc') {
      var set = (p.kind === 'dg') ? ['ch', 'sh', 'th'] : ['ar', 'er', 'ir', 'or', 'ur'];
      var best = -1, bestT = null;
      for (var q = 0; q < set.length; q++) {
        var at0 = w.indexOf(set[q]);
        if (at0 >= 0 && (best < 0 || at0 < best)) { best = at0; bestT = set[q]; }
      }
      if (!bestT) return null;
      return { type: 'sub', range: [best, best + bestT.length] };
    }
    var t = String(p.target || p.key || '').toLowerCase();
    if (!t) return null;
    var at = w.indexOf(t);
    if (at < 0) return null;
    return { type: 'sub', range: [at, at + t.length] };
  }

  function wordHtml(word, info) {
    if (!info) return esc(word);
    var s = info.range[0], e = info.range[1];
    if (info.type === 'magic') {
      var v = info.range[0], se = info.silent[0];
      return esc(word.slice(0, v)) + '<i class="magic">' + esc(word.slice(v, v + 1)) + '</i>' +
        esc(word.slice(v + 1, se)) + '<i class="dim">' + esc(word.slice(se, se + 1)) + '</i>' +
        esc(word.slice(se + 1));
    }
    return esc(word.slice(0, s)) + '<i>' + esc(word.slice(s, e)) + '</i>' + esc(word.slice(e));
  }

  function decorate(text, p) {
    return String(text).split(/(\s+)/).map(function (tok) {
      if (/^\s+$/.test(tok)) return tok;
      var m = /^([A-Za-z\u2019']+)([^A-Za-z]*)$/.exec(tok);
      if (!m) return esc(tok);
      var core = m[1], rest = tok.slice(core.length);
      return wordHtml(core, markInfo(core, p)) + esc(rest);
    }).join('');
  }

  function patVisual(word, p) {
    var info = markInfo(word, p);
    var w = String(word);
    var i;
    if (!info) return '<div class="patword"><span class="lt">' + esc(w[0] || '?') + '</span></div>';
    if (info.type === 'magic') {
      var cols = 'repeat(' + w.length + ',minmax(0,1fr))';
      var html = '<div class="magicword" style="grid-template-columns:' + cols + '">';
      html += '<div class="arch" style="grid-row:1;grid-column:' + (info.range[0] + 1) + ' / ' + (info.silent[0] + 2) + '"></div>';
      for (i = 0; i < w.length; i++) {
        var cls = 'lt';
        if (i === info.range[0]) cls += ' long';
        else if (i === info.silent[0]) cls += ' silent';
        html += '<span class="' + cls + '" style="grid-row:2;grid-column:' + (i + 1) + '">' + esc(w[i]) + '</span>';
      }
      return html + '</div>';
    }
    var s = info.range[0], e = info.range[1];
    var out = '<div class="patword">';
    for (i = 0; i < w.length; i++) {
      var c = (i >= s && i < e) ? 'lt hi' : 'lt';
      out += '<span class="' + c + '">' + esc(w[i]) + '</span>';
    }
    return out + '</div>';
  }

  function segRow(word, info) {
    var cs = chipsOf(word);
    return '<span class="segrow">' + cs.map(function (c) {
      var cls = 'seg';
      var s = info ? info.range[0] : -1, e = info ? info.range[1] : -1;
      if (info && info.type === 'magic') {
        if (c.s >= s && c.s < e) cls += ' magic';
        else if (info.silent && c.s >= info.silent[0] && c.s < info.silent[1]) cls += ' silent';
      } else if (c.s >= s && c.s < e) cls += ' hi';
      return '<span class="' + cls + '">' + esc(c.t) + '</span>';
    }).join('·') + '</span>';
  }

  /* ───────────────────────── 소리 ───────────────────────── */

  function synth() {
    try { return (typeof window !== 'undefined' && window.speechSynthesis) ? window.speechSynthesis : null; }
    catch (e) { return null; }
  }
  function canSpeak() {
    return !!synth() && typeof window.SpeechSynthesisUtterance === 'function';
  }
  function speak(text, rate, onEnd) {
    if (!S.sound || !text) { if (onEnd) setTimeout(onEnd, 220); return false; }
    var sy = synth();
    if (!sy) { if (onEnd) setTimeout(onEnd, 220); return false; }
    try {
      sy.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US';
      u.rate = rate || S.speed || 1;
      u.pitch = 1.05;
      if (onEnd) u.onend = onEnd;
      sy.speak(u);
      return true;
    } catch (e) { if (onEnd) setTimeout(onEnd, 220); return false; }
  }

  /* ───────────────────────── 퀴즈 만들기 (v1 그대로) ───────────────────────── */

  var ALT = {
    a: ['a', 'e', 'i', 'o'], e: ['e', 'a', 'i', 'u'], i: ['i', 'e', 'a', 'o'], o: ['o', 'a', 'u', 'e'], u: ['u', 'o', 'a', 'i'],
    ck: ['ck', 'k', 'c', 'g'], sh: ['sh', 's', 'ch', 'th'], ch: ['ch', 'c', 'sh', 'tch'], th: ['th', 't', 'f', 'sh'],
    ng: ['ng', 'n', 'nk', 'g'], nk: ['nk', 'ng', 'n', 'k'], am: ['am', 'an', 'um', 'om'], an: ['an', 'am', 'en', 'un'],
    all: ['all', 'al', 'ale', 'oll'], y: ['y', 'i', 'e', 'ay'], tch: ['tch', 'ch', 'sh', 'th'], dge: ['dge', 'ge', 'dg', 'j'],
    ge: ['ge', 'dge', 'g', 'j'], ai: ['ai', 'ay', 'a', 'ia'], ay: ['ay', 'ai', 'a', 'y'], ea: ['ea', 'ee', 'e', 'ae'],
    ee: ['ee', 'ea', 'e', 'ie'], oa: ['oa', 'ow', 'o', 'ao'], oo: ['oo', 'o', 'ou', 'ew'], au: ['au', 'aw', 'ou', 'a'],
    aw: ['aw', 'au', 'ow', 'a'], igh: ['igh', 'ie', 'i', 'ight'], ar: ['ar', 'er', 'or', 'a'], er: ['er', 'ir', 'ur', 'e'],
    ir: ['ir', 'er', 'ur', 'i'], or: ['or', 'ar', 'er', 'o'], ur: ['ur', 'er', 'ir', 'u'],
    ss: ['ss', 's', 'zz', 'll'], ll: ['ll', 'l', 'ss', 'rr'], ff: ['ff', 'f', 'ss', 'll'], zz: ['zz', 'z', 'ss', 'ff']
  };

  function hintFor(p, type) {
    if (type === 'fill') {
      if (p.kind === 'magic') return '마지막 e는 소리가 없어요. e가 앞 모음을 이름소리로 바꿔 줘요. 빈칸은 그 모음 자리예요.';
      if (p.kind === 'blend-start') return '단어를 다시 듣고, 맨 앞에 붙은 자음 두 개를 찾아보세요.';
      if (p.kind === 'blend-end') return '단어를 다시 듣고, 맨 끝에 붙은 자음 두 개를 찾아보세요.';
      if (p.kind === 'double') return 'f · l · s · z 소리로 끝나면 글자를 두 번 써요. 끝 글자를 잘 보세요.';
      return '단어를 다시 듣고, 목표 소리가 어디에서 나는지 짚어 보세요. 첫소리부터 천천히.';
    }
    if (type === 'listen') return '다시 듣고 첫소리부터 천천히 짚어 보세요. 글자 수를 세어 보는 것도 도움이 돼요.';
    if (type === 'meaning') return '각 단어를 소리 내어 읽어 보고, 뜻과 이어지는 첫소리를 찾아보세요.';
    if (type === 'sentence') return '문장을 다시 듣고, 빠진 자리에 어떤 낱말이 있었는지 떠올려 보세요.';
    if (type === 'letter') return '글자의 첫소리를 떠올려 보세요. 입 모양을 생각하면 찾기 쉬워요.';
    return '한 번 더 생각해 보고 다시 골라 보세요.';
  }

  function makeFill(word, p, rnd) {
    var info = markInfo(word, p);
    if (!info) return null;
    var s = info.range[0], e = info.range[1];
    var answer, display;
    if (info.type === 'magic') {
      answer = word.slice(s, s + 1);
      /* 모음 글자가 단어 안에 또 보이면(예: e_e) 빈칸 문제로 만들지 않음 */
      if (word.slice(s + 1).toLowerCase().indexOf(answer.toLowerCase()) >= 0) return null;
      display = word.slice(0, s) + '_' + word.slice(s + 1);
      var pool = ['a', 'e', 'i', 'o', 'u'].filter(function (v) { return v !== answer.toLowerCase(); });
      var ch = shuffle(pool, rnd).slice(0, 3);
      ch.push(answer);
      return {
        type: 'fill', word: word, audio: word, answer: answer,
        display: display.split('').join(' '),
        choices: shuffle(ch, rnd), prompt: '빈칸에 들어갈 글자를 골라요',
        hint: hintFor(p, 'fill')
      };
    }
    answer = word.slice(s, e);
    display = word.slice(0, s) + new Array(answer.length + 1).join('_') + word.slice(e);
    var choices;
    var key = answer.toLowerCase();
    if (ALT[key]) {
      choices = ALT[key].slice(0, 4);
    } else {
      var clusters = [];
      p.words.forEach(function (w) {
        var inf = markInfo(w, p);
        if (inf) { var c = w.slice(inf.range[0], inf.range[1]); if (clusters.indexOf(c) < 0) clusters.push(c); }
      });
      choices = [answer];
      shuffle(clusters.filter(function (c) { return c !== answer; }), rnd).slice(0, 3).forEach(function (c) { choices.push(c); });
      if (choices.length < 4) {
        ['a', 'e', 'i', 'o'].forEach(function (v) { if (choices.length < 4 && choices.indexOf(v) < 0) choices.push(v); });
      }
    }
    choices = shuffle(uniq(choices).slice(0, 4), rnd);
    if (choices.indexOf(answer) < 0) choices[0] = answer;
    return {
      type: 'fill', word: word, audio: word, answer: answer,
      display: display.split('').join(' '),
      choices: choices, prompt: '빈칸에 들어갈 글자를 골라요',
      hint: hintFor(p, 'fill')
    };
  }

  function pickWords(n, pool, exclude, rnd) {
    var out = [];
    var cand = shuffle(pool, rnd);
    for (var i = 0; i < cand.length && out.length < n; i++) {
      if (exclude.indexOf(cand[i]) < 0 && out.indexOf(cand[i]) < 0) out.push(cand[i]);
    }
    return out;
  }

  function buildAlphaQuiz(p) {
    var rnd = mulberry(hash(p.pid));
    var items = [], letters = p.letters;
    var idx = shuffle(letters.map(function (_, i) { return i; }), rnd);
    for (var i = 0; i < 4; i++) {
      var L = letters[idx[i]];
      var right = L[3];
      var others = pickWords(3, letters.filter(function (x) { return x[0] !== L[0]; }).map(function (x) { return x[3]; }), [right], rnd);
      items.push({
        type: 'letter', letter: L[0], sound: L[1], answer: right,
        choices: shuffle([right].concat(others), rnd),
        prompt: '“' + L[0] + '” ' + (L[0] === 'x' ? '소리로 끝나는' : '로 시작하는') + ' 단어를 골라요',
        hint: hintFor(p, 'letter'), audio: right
      });
    }
    for (var j = 0; j < 4; j++) {
      var M = letters[idx[4 + j]];
      var answer = M[3];
      var ch = shuffle(pickWords(3, letters.map(function (x) { return x[3]; }), [answer], rnd), rnd);
      items.push({
        type: 'listen', word: answer, audio: answer, answer: answer,
        choices: shuffle([answer].concat(ch), rnd),
        prompt: '소리를 듣고 맞는 단어를 골라요', hint: hintFor(p, 'listen')
      });
    }
    return items;
  }

  function buildQuiz(p) {
    if (p.letters) return buildAlphaQuiz(p);
    var rnd = mulberry(hash(p.pid));
    var items = [];
    var words = p.words.slice();
    var usable = words.filter(function (w) { return !!markInfo(w, p); });
    if (!usable.length) usable = words.slice();
    var usedForListen = [];

    /* ① 듣고 단어 고르기 2문항 */
    shuffle(usable, rnd).forEach(function (w) {
      if (items.filter(function (x) { return x.type === 'listen'; }).length >= 2) return;
      if (usedForListen.indexOf(w) >= 0) return;
      var others = pickWords(3, words, [w], rnd);
      if (others.length < 3) return;
      usedForListen.push(w);
      items.push({
        type: 'listen', word: w, audio: w, answer: w,
        choices: shuffle([w].concat(others), rnd),
        prompt: '소리를 듣고 맞는 단어를 골라요', hint: hintFor(p, 'listen')
      });
    });

    /* ② 빈칸 채우기 3문항 */
    var fillWords = shuffle(usable, rnd);
    for (var i = 0; i < fillWords.length; i++) {
      if (items.filter(function (x) { return x.type === 'fill'; }).length >= 3) break;
      var f = makeFill(fillWords[i], p, rnd);
      if (f) items.push(f);
    }

    /* ③ 뜻 보고 단어 고르기 2문항 */
    var kmKeys = Object.keys(p.km || {});
    var kmPool = shuffle(kmKeys, rnd);
    for (var k = 0; k < kmPool.length; k++) {
      if (items.filter(function (x) { return x.type === 'meaning'; }).length >= 2) break;
      var ans = kmPool[k];
      var distract = pickWords(3, kmKeys, [ans], rnd);
      if (distract.length < 3) distract = pickWords(3, words, [ans], rnd);
      if (distract.length < 3) break;
      items.push({
        type: 'meaning', ko: p.km[ans], answer: ans,
        choices: shuffle([ans].concat(distract), rnd),
        prompt: '“' + p.km[ans] + '” 를 뜻하는 영어 단어를 골라요',
        hint: hintFor(p, 'meaning')
      });
    }

    /* ④ 문장 완성 1문항 */
    var sents = shuffle(p.sentences.slice(), rnd);
    for (var s = 0; s < sents.length; s++) {
      var sent = sents[s];
      var target = null;
      var cands = shuffle(p.words, rnd);
      for (var c = 0; c < cands.length; c++) {
        var re = new RegExp('(^|[^A-Za-z])' + cands[c].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)', 'i');
        if (re.test(sent)) { target = cands[c]; break; }
      }
      if (!target) continue;
      var dis = pickWords(3, p.words, [target], rnd);
      if (dis.length < 3) break;
      items.push({
        type: 'sentence', sentence: sent, display: sent.replace(new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '＿＿＿'),
        answer: target, audio: sent,
        choices: shuffle([target].concat(dis), rnd),
        prompt: '문장 속 빈칸에 알맞은 단어를 골라요', hint: hintFor(p, 'sentence')
      });
      break;
    }
    return items;
  }

  var QUIZ_CACHE = {};
  function quizFor(p) {
    if (!QUIZ_CACHE[p.pid]) QUIZ_CACHE[p.pid] = buildQuiz(p);
    return QUIZ_CACHE[p.pid];
  }
  var TOTAL_Q = 0;
  (function () {
    D.patterns.forEach(function (p) { TOTAL_Q += quizFor(p).length; });
  })();

  /* ───────────────────────── 프로필 · 진도 ───────────────────────── */

  function prof() {
    if (!S.profiles[S.char]) S.profiles[S.char] = blankProfile();
    return S.profiles[S.char];
  }

  function patternDone(pr, pid) {
    var q = pr.quiz[pid];
    return !!(q && q.done);
  }
  function donePatterns(pr) {
    var n = 0;
    for (var i = 0; i < D.patterns.length; i++) if (patternDone(pr, D.patterns[i].pid)) n++;
    return n;
  }
  function unitStarsOf(pr, u) {
    var n = 0;
    u.patterns.forEach(function (p) { var q = pr.quiz[p.pid]; if (q && q.right) n += q.right; });
    return n;
  }
  function unitTotalOf(u) {
    var n = 0;
    u.patterns.forEach(function (p) { n += quizFor(p).length; });
    return n;
  }
  function unitDoneOf(pr, u) {
    for (var i = 0; i < u.patterns.length; i++) if (!patternDone(pr, u.patterns[i].pid)) return false;
    return true;
  }
  function unitOf(id) { return D.byId[id]; }
  function storyOf(id) { return D.story.unitOf[id] || { place: (D.byId[id] || {}).title || id, emoji: (D.byId[id] || {}).icon || '📖', line: '', yuni: '', hyeoni: '', clear: '' }; }
  function chapterOf(id) { return D.story.chapterOf[id] || null; }
  function chapterUnits(ch) {
    return ch.units.map(function (id) { return D.byId[id]; }).filter(Boolean);
  }
  function chapterProgress(ch) {
    var pr = prof(), units = chapterUnits(ch), done = 0, stars = 0;
    units.forEach(function (u) { if (unitDoneOf(pr, u)) done++; stars += unitStarsOf(pr, u); });
    return { done: done, total: units.length, stars: stars };
  }
  function frontierUnit() {
    for (var i = 0; i < D.units.length; i++) if (!unitDoneOf(prof(), D.units[i])) return D.units[i];
    return D.units[D.units.length - 1];
  }
  function curUnit() { return view.unitId ? D.byId[view.unitId] : null; }
  function curPattern() {
    var u = curUnit();
    if (!u) return null;
    for (var i = 0; i < u.patterns.length; i++) if (u.patterns[i].key === view.pid) return u.patterns[i];
    return u.patterns[0];
  }
  function charName() { return S.char ? CHARS[S.char].name : ''; }

  function cheerFor(unitId) {
    var st = storyOf(unitId);
    if (!S.char) return '';
    return st[S.char] || st.yuni || '';
  }

  /* ───────────────────────── 영어 놀이터 연결 ───────────────────────── */

  function lvStore() {
    try {
      var raw = window.localStorage.getItem(LV_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || !o.levels || typeof o.levels !== 'object') return null;
      return o;
    } catch (e) { return null; }
  }
  function lvCharOf(o) { return (o && o.char === 'hyeoni') ? 'hyeoni' : 'yuni'; }
  function englishStars() {
    var e = prof().english;
    if (!e || !e.levels) return 0;
    var s = 0;
    Object.keys(e.levels).forEach(function (k) { s += num((e.levels[k] || {}).stars, 0); });
    return s;
  }
  function englishLevelsDone() {
    var e = prof().english;
    if (!e || !e.levels) return 0;
    var n = 0;
    Object.keys(e.levels).forEach(function (k) { if (num((e.levels[k] || {}).stars, 0) > 0) n++; });
    return n;
  }

  /* lv/index.html 이 남긴 기록을 그 기록의 주인 캐릭터 몫으로 가져옵니다.
     (기록의 char 가 혀니면 혀니 프로필에만, 유니면 유니 프로필에만 저장 — 서로 섞이지 않음) */
  function syncEnglish() {
    var st = lvStore();
    if (!st) return false;
    var owner = lvCharOf(st);
    if (!S.profiles[owner]) return false;
    S.profiles[owner].english = { char: owner, levels: st.levels || {}, raw: st, savedAt: Date.now() };
    save();
    return true;
  }

  function lvResume() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LV_RESUME_KEY) || 'null');
      if (o && typeof o === 'object' && o.level) return o;
    } catch (e) { }
    return null;
  }

  function englishResumeText() {
    var r = lvResume();
    var star = englishStars();
    if (r) return charName() + ' · 영어 놀이터 Lv.' + num(r.level, 1) + ' · ' + (num(r.idx, 0) + 1) + '번째 놀이 · 별 ' + star + '개';
    return charName() + ' · 영어 놀이터 Lv.1부터 · 별 ' + star + '개';
  }

  function openEnglish() {
    if (!S.char) return;
    syncEnglish();                     /* 지금 저장소의 기록을 주인 캐릭터 몫으로 먼저 보관 */
    var pr = prof();
    var raw = {};
    if (pr.english && pr.english.raw) {
      try { raw = JSON.parse(JSON.stringify(pr.english.raw)); } catch (e) { raw = {}; }
    } else {
      var st = lvStore();
      if (st && lvCharOf(st) === S.char) raw = JSON.parse(JSON.stringify(st));
    }
    if (!raw || typeof raw !== 'object') raw = {};
    raw.char = CHARS[S.char].lv;
    if (!raw.levels || typeof raw.levels !== 'object') raw.levels = {};
    if (raw.sfx === undefined) raw.sfx = true;
    try { window.localStorage.setItem(LV_KEY, JSON.stringify(raw)); } catch (e) { }
    pr.cursor = { course: 'english', level: 1, at: Date.now() };
    save();
    try { window.location.href = 'lv/index.html'; } catch (e) { }
  }

  /* ───────────────────────── 이어하기 정보 ───────────────────────── */

  function resumeInfo() {
    if (!S.char) return null;
    var pr = prof(), c = pr.cursor;
    if (!c) return null;
    if (c.course === 'english') {
      return { course: 'english', title: '영어 놀이터 이어서', sub: englishResumeText() };
    }
    var u = D.byId[c.unitId];
    if (!u) return null;
    var p = null;
    u.patterns.forEach(function (x) { if (x.key === c.pid) p = x; });
    p = p || u.patterns[0];
    var ch = chapterOf(u.id);
    var place = storyOf(u.id).place;
    var sub, title = '이어서 모험하기';
    if (c.tab === 'quiz') {
      var qs = pr.quiz[p.pid], len = quizFor(p).length;
      if (qs && qs.done) sub = charName() + ' · ' + place + ' · 퀴즈 완료!';
      else sub = charName() + ' · ' + place + ' · 퀴즈 ' + Math.min((qs ? qs.i : 0) + 1, len) + '/' + len;
    } else {
      sub = charName() + ' · ' + place + ' · ' + (STEP_NAME[c.step] || '단어') + ' 듣기';
    }
    return { course: 'phonics', unitId: u.id, pid: p.key, tab: c.tab || 'listen', step: c.step || 'words', title: title, sub: sub };
  }

  /* ───────────────────────── 화면 ───────────────────────── */

  function show(id) {
    ['screenPick', 'screenHome', 'screenMap', 'screenUnit'].forEach(function (k) {
      var el = document.getElementById(k);
      if (el) el.classList.toggle('hidden', k !== id);
    });
  }
  function setHead(title, sub) {
    document.getElementById('appTitle').textContent = title;
    document.getElementById('appSub').textContent = sub;
  }
  function fillAvatars() {
    var list = document.querySelectorAll('[data-av]');
    for (var i = 0; i < list.length; i++) list[i].innerHTML = charSvg(list[i].getAttribute('data-av'));
  }
  function profileLine(c) {
    var pr = S.profiles[c];
    var done = donePatterns(pr);
    if (!done && !pr.stars && !pr.cursor) return '아직 모험 전 · 별 0개';
    var where = '';
    if (pr.cursor && pr.cursor.course === 'english') where = '영어 놀이터';
    else if (pr.cursor && D.byId[pr.cursor.unitId]) {
      var u = D.byId[pr.cursor.unitId], ch = chapterOf(u.id);
      where = (ch ? ch.n + '장 ' : '') + storyOf(u.id).place;
    }
    return (where ? where + ' · ' : '') + '파닉스 ' + done + '/46패턴 · 별 ' + pr.stars + '개';
  }

  function renderPick() {
    view.screen = 'pick';
    show('screenPick');
    document.getElementById('btnBack').classList.add('hidden');
    document.getElementById('btnChar').classList.add('hidden');
    setHead('유니혀니 영어·파닉스', '소리로 놀고, 영어로 말해요');
    fillAvatars();
    document.getElementById('pickStYuni').textContent = profileLine('yuni');
    document.getElementById('pickStHyeoni').textContent = profileLine('hyeoni');
  }

  function renderHome() {
    if (!S.char) { renderPick(); return; }
    view.screen = 'home';
    view.unitId = null; view.pid = null; view.qs = null; view.quiz = null; view.quizPid = null;
    show('screenHome');
    document.getElementById('btnBack').classList.add('hidden');
    document.getElementById('btnChar').classList.remove('hidden');

    var c = CHARS[S.char], pr = prof();
    document.getElementById('hdAv').innerHTML = charSvg(S.char);
    document.getElementById('homeAv').innerHTML = charSvg(S.char);

    var fr = frontierUnit();
    var frStory = storyOf(fr.id), frCh = chapterOf(fr.id);
    var allDone = unitDoneOf(pr, fr);
    document.getElementById('homeMsg').textContent = cheerFor(fr.id) || c.hello;
    setHead('유니혀니 영어·파닉스', c.name + '의 모험 · ' + (allDone ? '모든 장 완료!' : '다음은 ' + frStory.place));

    document.getElementById('starCount').textContent = pr.stars;
    document.getElementById('starMax').textContent = '/ ' + TOTAL_Q;
    var doneP = donePatterns(pr);
    document.getElementById('heroBar').style.width = Math.round(doneP / D.patterns.length * 100) + '%';
    document.getElementById('heroSub').textContent =
      '파닉스 ' + doneP + '/' + D.patterns.length + '패턴 · 영어 별 ' + englishStars() + '개';

    /* 이어서 하기 — 화면에서 가장 큰 버튼 */
    var ri = resumeInfo(), card = document.getElementById('resumeCard');
    card.classList.remove('hidden');
    var ctaTitle;
    if (ri) {
      card.classList.toggle('eng', ri.course === 'english');
      ctaTitle = '이어서 하기';
      document.getElementById('resumeSub').textContent = ri.sub;
    } else {
      card.classList.remove('eng');
      ctaTitle = allDone ? '처음부터 다시 보기' : '첫 모험 시작하기';
      document.getElementById('resumeSub').textContent = charName() + ' · ' + frStory.place + ' · ' + fr.patterns[0].label;
    }
    document.getElementById('resumeTitle').textContent = ctaTitle;
    card.setAttribute('aria-label', ctaTitle);

    /* 코스 타일 */
    document.getElementById('phBar').style.width = Math.round(doneP / D.patterns.length * 100) + '%';
    document.getElementById('enBar').style.width = Math.round(Math.min(1, englishStars() / LV_MAX_STARS) * 100) + '%';
    document.getElementById('engSub').textContent = englishLevelsDone() > 0
      ? '별 ' + englishStars() + '개 · ' + englishLevelsDone() + '단계 해냈어요'
      : '듣고 고르고 따라 말해요';
  }

  /* ───────────────────── 파닉스 모험 지도 (장 탭) ───────────────────── */

  function chapterById(id) {
    for (var i = 0; i < D.story.chapters.length; i++) {
      if (D.story.chapters[i].id === id) return D.story.chapters[i];
    }
    return D.story.chapters[0];
  }

  function goMap(chId) {
    if (!S.char) { renderPick(); return; }
    view.screen = 'map';
    var fu = frontierUnit(), fch = fu ? chapterOf(fu.id) : null;
    view.mapCh = chId || (fch ? fch.id : D.story.chapters[0].id);
    show('screenMap');
    document.getElementById('btnBack').classList.remove('hidden');
    document.getElementById('btnChar').classList.remove('hidden');
    document.getElementById('hdAv').innerHTML = charSvg(S.char);
    var ch = chapterById(view.mapCh);
    setHead('🗺️ 파닉스 모험 지도', '제' + ch.n + '장 ' + ch.name + ' · 유닛 ' + chapterUnits(ch).length + '개');
    renderMap();
    try { window.scrollTo(0, 0); } catch (e) { }
  }

  function renderMap() {
    var pr = prof(), fr = frontierUnit();
    var ch = chapterById(view.mapCh);
    var idx = D.story.chapters.indexOf(ch);

    /* 장 탭 — 현재 장은 크게 강조, 다 끝난 장은 ✓ */
    var tabs = '';
    D.story.chapters.forEach(function (c) {
      var cp = chapterProgress(c), full = cp.done >= cp.total;
      tabs += '<button class="ctab' + (c.id === ch.id ? ' on' : '') + (full ? ' done' : '') + '" data-chapter="' + c.id +
        '" aria-label="제' + c.n + '장 ' + esc(c.name) + (c.id === ch.id ? ' (보는 중)' : '') + '">' +
        '<span class="cte">' + c.emoji + '</span><b>' + c.n + '장</b>' +
        '<span class="ctp">' + (full ? '✓ 완료' : cp.done + '/' + cp.total) + '</span></button>';
    });
    document.getElementById('chapTabs').innerHTML = tabs;

    /* 고른 장의 유닛만 보여 줌 */
    var cp = chapterProgress(ch);
    var pct = Math.round(cp.done / Math.max(1, cp.total) * 100);
    var html = '<div class="chap m-' + (ch.mood || 'green') + '">' +
      '<span class="cemo">' + ch.emoji + '</span>' +
      '<span class="cn">제' + ch.n + '장</span>' +
      '<b>' + esc(ch.name) + '</b>' +
      '<p>' + esc(ch.intro) + '</p>' +
      '<div class="cprogbar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="cprogtxt">유닛 ' + cp.done + '/' + cp.total + ' 통과 · 별 ' + cp.stars + '개</span>' +
      '<p class="cgoal">🏁 다 하면 · ' + esc(ch.clear) + '</p>' +
      '</div><div class="road">';

    ch.units.forEach(function (uid) {
      var u = D.byId[uid];
      if (!u) return;
      var st = storyOf(uid);
      var done = unitDoneOf(pr, u);
      var now = (uid === fr.id);
      var got = unitStarsOf(pr, u), tot = unitTotalOf(u);
      var pd = 0;
      u.patterns.forEach(function (pp) { if (patternDone(pr, pp.pid)) pd++; });
      html += '<div class="stop' + (done ? ' done' : '') + (now ? ' now' : '') + '">' +
        '<span class="num">' + st.no + '</span>' +
        '<button class="node" data-unit="' + esc(uid) + '" aria-label="' + esc(st.place) + ' 열기">' +
        '<span class="ni">' + st.emoji + '</span>' +
        '<span class="nt"><b>' + esc(st.place) + '<em>' + esc(u.title) + '</em></b>' +
        '<span class="story">' + esc(st.line) + '</span>' +
        '<span class="nbar"><i style="width:' + Math.round(pd / Math.max(1, u.patterns.length) * 100) + '%"></i></span></span>' +
        '<span class="np"><span class="us' + (got ? '' : ' zero') + '">★ ' + got + '/' + tot + '</span>' +
        (done ? '<span class="stamp">🏅 스탬프</span>' : '') +
        '</span></button></div>';
    });
    html += '</div>';

    if (idx >= 0 && idx < D.story.chapters.length - 1) {
      var nc = D.story.chapters[idx + 1];
      html += '<button class="mapnext" data-chapter="' + nc.id + '">다음 장 ' + nc.emoji + ' 제' + nc.n + '장 ' + esc(nc.name) + ' →</button>';
    } else {
      html += '<button class="mapnext" data-home="1">🏠 처음 화면으로</button>';
    }
    document.getElementById('mapRoot').innerHTML = html;
  }

  /* ───────────────────────── 단계 화면 ───────────────────────── */

  function touch() {
    if (!view.unitId) return;
    var pr = prof();
    pr.cursor = {
      course: 'phonics', unitId: view.unitId, pid: view.pid,
      tab: view.tab, step: view.step, at: Date.now()
    };
    save();
  }

  function goUnit(unitId, pid, tab, step) {
    var u = D.byId[unitId];
    if (!u) return;
    if (view.timer) { clearTimeout(view.timer); view.timer = null; }
    view.unitFrom = (view.screen === 'map') ? 'map' : 'home';
    view.screen = 'unit';
    view.unitId = unitId;

    var target = null;
    if (pid) u.patterns.forEach(function (p) { if (p.key === pid) target = p; });
    if (!target) {
      var c = prof().cursor;
      if (c && c.course !== 'english' && c.unitId === unitId) {
        u.patterns.forEach(function (p) { if (p.key === c.pid) target = p; });
      }
    }
    if (!target) target = u.patterns[0];
    view.pid = target.key;

    var r = prof().read[view.pid];
    view.step = (step && STEPS.indexOf(step) >= 0) ? step : ((r && r.last && STEPS.indexOf(r.last.step) >= 0) ? r.last.step : 'words');
    view.tab = (tab === 'quiz') ? 'quiz' : 'listen';
    view.quiz = null; view.qs = null; view.quizPid = null; view.qi = 0; view.locked = false;

    var ch = chapterOf(u.id), st = storyOf(u.id);
    show('screenUnit');
    document.getElementById('btnBack').classList.remove('hidden');
    document.getElementById('btnChar').classList.remove('hidden');
    document.getElementById('hdAv').innerHTML = charSvg(S.char);
    setHead('유니혀니 영어·파닉스', (ch ? ch.n + '장 ' + ch.name + ' · ' : '') + st.place);
    document.getElementById('unitIcon').textContent = st.emoji;
    document.getElementById('unitTitle').textContent = st.place;
    document.getElementById('unitSub').textContent = u.title + ' · ' + u.sub;
    updateUnitStar();
    renderStoryBand();
    setTab(view.tab, true);
    touch();
  }

  function updateUnitStar() {
    var u = curUnit();
    if (!u) return;
    var pr = prof();
    document.getElementById('unitStar').textContent = '★ ' + unitStarsOf(pr, u) + '/' + unitTotalOf(u);
  }

  function renderStoryBand() {
    var u = curUnit();
    if (!u) return;
    var st = storyOf(u.id), ch = chapterOf(u.id);
    var one = (ch ? '제' + ch.n + '장 ' : '') + esc(st.line);
    document.getElementById('storyBand').innerHTML =
      '<button class="sbar" data-story="1" aria-label="이야기 펴기·접기">' +
      '<span class="stag">📖 이야기</span><span class="sone">' + one + '</span><span class="sar">▾</span>' +
      '</button>' +
      '<div class="sbody"><div class="bubble-row"><span class="av">' + charSvg(S.char) + '</span>' +
      '<div class="bubble">' + esc(cheerFor(u.id)) + '</div></div></div>';
  }

  function setTab(tab, force) {
    view.tab = (tab === 'quiz') ? 'quiz' : 'listen';
    document.getElementById('tabListen').classList.toggle('on', view.tab === 'listen');
    document.getElementById('tabQuiz').classList.toggle('on', view.tab === 'quiz');
    document.getElementById('panelListen').classList.toggle('hidden', view.tab !== 'listen');
    document.getElementById('panelQuiz').classList.toggle('hidden', view.tab !== 'quiz');
    if (view.tab === 'listen') {
      if (force || !document.getElementById('panelListen').innerHTML) renderListen();
    } else {
      startQuiz(false);
    }
    touch();
  }

  function readState(pid, create) {
    var pr = prof();
    var r = pr.read[pid];
    if (!r && create) {
      r = { items: { words: [], phrases: [], sentences: [] }, last: null };
      pr.read[pid] = r;
    }
    return r || null;
  }

  function markRead(step, value) {
    var p = curPattern();
    if (!p) return;
    var r = readState(p.pid, true);
    var arr = r.items[step] || (r.items[step] = []);
    if (arr.indexOf(value) < 0) {
      arr.push(value);
      if (arr.length > 400) arr.shift();
    }
    r.last = { step: step, value: value, at: Date.now() };
    touch();
    refreshStepCount();
  }

  function refreshStepCount() {
    var p = curPattern();
    if (!p) return;
    var c = counts(p);
    var steps = document.querySelectorAll('#panelListen .steps button');
    for (var i = 0; i < steps.length; i++) {
      var k = steps[i].getAttribute('data-step');
      var small = steps[i].querySelector('small');
      if (small && c[k]) small.textContent = c[k].read + '/' + c[k].total;
    }
  }

  function counts(p) {
    var r = readState(p.pid, false);
    var it = (r && r.items) || {};
    var total = {
      words: p.letters ? p.letters.length : p.words.length,
      phrases: p.phrases.length,
      sentences: p.sentences.length
    };
    var out = {};
    STEPS.forEach(function (k) { out[k] = { read: (it[k] || []).length, total: total[k] }; });
    return out;
  }

  function stepBtn(key, label, p) {
    var c = counts(p)[key];
    return '<button data-step="' + key + '" class="' + (view.step === key ? 'on' : '') + '">' + label +
      '<small>' + c.read + '/' + c.total + '</small></button>';
  }

  function wordGridHtml(p) {
    var r = readState(p.pid, false);
    var seen = (r && r.items.words) || [];
    var lastVal = (r && r.last && r.last.step === 'words') ? r.last.value : null;
    if (p.letters) {
      return '<div class="wordgrid">' + p.letters.map(function (L) {
        var on = (lastVal === L[3]) ? ' on' : '';
        var sn = (seen.indexOf(L[3]) >= 0) ? ' seen' : '';
        return '<button class="wcard' + on + sn + '" data-l="' + esc(L[0]) + '">' +
          '<span class="wt">' + esc(L[0]) + '</span>' +
          '<span class="segrow"><span class="seg hi">' + esc(L[1]) + '</span><span class="seg">' + esc(L[3]) + '</span></span>' +
          '</button>';
      }).join('') + '</div>';
    }
    var gridCls = 'wordgrid';
    var longest = 0;
    p.words.forEach(function (w) { if (w.length > longest) longest = w.length; });
    if (longest >= 11) gridCls += ' two';
    return '<div class="' + gridCls + '" id="wordGrid">' + p.words.map(function (w) {
      var inf = markInfo(w, p);
      var on = (lastVal === w) ? ' on' : '';
      var sn = (seen.indexOf(w) >= 0) ? ' seen' : '';
      return '<button class="wcard' + on + sn + '" data-w="' + esc(w) + '">' +
        '<span class="wt">' + wordHtml(w, inf) + '</span>' +
        segRow(w, inf) +
        '</button>';
    }).join('') + '</div>';
  }

  function linesHtml(items, p, kind) {
    var r = readState(p.pid, false);
    var seen = (r && r.items[kind]) || [];
    var lastVal = (r && r.last && r.last.step === kind) ? r.last.value : null;
    if (!items.length) {
      return '<div class="empty">이 시트에는 ' + (kind === 'phrases' ? '짧은 구' : '준비된 항목') + '가 없어요.<br>문장으로 연습해 보세요.' +
        '<br><button data-step="sentences">③ 문장 보기</button></div>';
    }
    return '<div class="lines">' + items.map(function (t) {
      var cls = 'line' + (lastVal === t ? ' on' : '') + (seen.indexOf(t) >= 0 ? ' seen' : '');
      return '<button class="' + cls + '" data-say="' + esc(t) + '" data-kind="' + kind + '"><span class="ltx">' + decorate(t, p) + '</span><span class="lic">🔊</span></button>';
    }).join('') + '</div>';
  }

  function stepBody(p) {
    if (view.step === 'words') {
      var note = p.letters
        ? '글자를 누르면 그 글자로 시작하는 단어를 읽어 줘요.'
        : '단어를 누르면 소리를 하나씩 쪼개 보여 주고 읽어 줘요.';
      return '<p class="stepnote">' + note + '</p>' + wordGridHtml(p);
    }
    if (view.step === 'phrases') {
      return '<p class="stepnote">짧은 구를 한 번에 읽어요. 누르면 읽어 줘요.</p>' + linesHtml(p.phrases, p, 'phrases');
    }
    return '<p class="stepnote">문장을 끝까지 읽어요. 누르면 읽어 줘요.</p>' + linesHtml(p.sentences, p, 'sentences');
  }

  function renderListen() {
    var u = curUnit(), p = curPattern();
    if (!u || !p) return;
    var demo = null;
    p.words.forEach(function (w) { if (!demo && markInfo(w, p)) demo = w; });
    if (!demo && p.words.length) demo = p.words[0];

    var visual = demo ? patVisual(demo, p) : '';
    var labelTxt = p.label + (demo ? ' · ' + demo : '');
    if (p.letters) {
      var L0 = p.letters[0];
      visual = '<div class="lettervis"><span class="lt hi" style="width:52px;height:56px;font-size:1.55rem">' + esc(L0[0]) +
        '</span><span class="lvsep">→</span><span class="kw">' + esc(L0[3]) + '</span>' +
        '<span class="snd">' + esc(L0[1]) + '</span></div>';
      labelTxt = L0[0] + ' · ' + L0[1] + ' ' + L0[2] + ' · ' + L0[3];
    }

    var html = '<div class="card">' +
      '<span class="ruletag">원리</span>' +
      '<p class="ruletext">' + esc(p.rule) + '</p>' +
      (p.tip ? '<p class="ruletip">' + esc(p.tip) + '</p>' : '') +
      '<div class="patwrap">' + visual + '</div>' +
      '<div class="patlabel">' + esc(labelTxt) + '</div>' +
      '</div>';

    if (u.patterns.length > 1) {
      html += '<div class="patbar">' + u.patterns.map(function (pp) {
        var q = prof().quiz[pp.pid];
        return '<button data-pat="' + esc(pp.key) + '" class="' + (pp.key === p.key ? 'on' : '') + (q && q.done ? ' done' : '') + '">' + esc(pp.label) + '</button>';
      }).join('') + '</div>';
    }

    html += '<div class="rowlabel"><b>읽는 속도</b><span class="speed">' +
      '<button data-speed="0.7" class="' + (S.speed === 0.7 ? 'on' : '') + '">느리게 0.7x</button>' +
      '<button data-speed="1" class="' + (S.speed === 1 ? 'on' : '') + '">보통 1.0x</button>' +
      '</span></div>';

    html += '<div class="steps">' + stepBtn('words', '① 단어', p) + stepBtn('phrases', '② 짧은 구', p) + stepBtn('sentences', '③ 문장', p) + '</div>';
    html += '<div class="card" id="stepBody">' + stepBody(p) + '</div>';
    document.getElementById('panelListen').innerHTML = html;
  }

  function renderStepBody() {
    var p = curPattern();
    var box = document.getElementById('stepBody');
    if (box) box.innerHTML = stepBody(p);
    var steps = document.querySelectorAll('#panelListen .steps button');
    var c = counts(p);
    for (var i = 0; i < steps.length; i++) {
      var k = steps[i].getAttribute('data-step');
      steps[i].classList.toggle('on', k === view.step);
      var small = steps[i].querySelector('small');
      if (small && c[k]) small.textContent = c[k].read + '/' + c[k].total;
    }
  }

  function animateSegs(card) {
    var segs = card.querySelectorAll('.seg');
    if (!segs.length) return;
    var i = 0;
    var gap = 300 * (S.speed === 0.7 ? 1.45 : 1);
    (function step() {
      for (var k = 0; k < segs.length; k++) segs[k].classList.remove('lit');
      if (i >= segs.length) return;
      segs[i].classList.add('lit');
      i++;
      setTimeout(step, gap);
    })();
  }

  function clearOn(sel) {
    var all = document.querySelectorAll('#panelListen ' + sel);
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
  }

  function onWordTap(btn) {
    var w = btn.getAttribute('data-w');
    var on = btn.classList.contains('on');
    clearOn('.wcard.on');
    if (on) return; /* 두 번 누르면 접기 */
    btn.classList.add('on');
    btn.classList.add('seen');
    speak(w);
    animateSegs(btn);
    markRead('words', w);
  }

  function onLetterTap(btn) {
    var l = btn.getAttribute('data-l');
    var p = curPattern();
    if (!p.letters) return;
    var L = null;
    p.letters.forEach(function (x) { if (x[0] === l) L = x; });
    if (!L) return;
    clearOn('.wcard.on');
    btn.classList.add('on');
    btn.classList.add('seen');
    speak(L[3]);
    animateSegs(btn);
    markRead('words', L[3]);
  }

  function onLineTap(btn) {
    var t = btn.getAttribute('data-say');
    var kind = btn.getAttribute('data-kind') || 'phrases';
    clearOn('.line.on');
    btn.classList.add('on');
    btn.classList.add('seen');
    speak(t);
    markRead(kind, t);
  }

  /* ───────────────────────── 퀴즈 ───────────────────────── */

  function ensureQuiz(p) {
    var pr = prof();
    var qs = pr.quiz[p.pid];
    var len = quizFor(p).length;
    if (!qs) qs = { i: 0, right: 0, done: false, tries: [], hist: [] };
    qs.i = Math.min(Math.max(0, num(qs.i, 0)), len);
    qs.right = num(qs.right, 0);
    if (qs.i >= len) qs.done = true;
    if (!Array.isArray(qs.tries)) qs.tries = [];
    if (!Array.isArray(qs.hist)) qs.hist = [];
    pr.quiz[p.pid] = qs;
    return qs;
  }

  function startQuiz(force) {
    var p = curPattern();
    if (!p) return;
    var pr = prof();
    if (force || !pr.quiz[p.pid]) {
      var len = quizFor(p).length;
      pr.quiz[p.pid] = { i: 0, right: 0, done: (len === 0), tries: [], hist: [], startedAt: Date.now() };
      save();
    }
    view.qs = ensureQuiz(p);
    view.quiz = quizFor(p);
    view.quizPid = p.pid;
    view.qi = view.qs.i;
    view.locked = false;
    renderQuiz();
  }

  function qbarHtml(qs) {
    var n = view.quiz.length, out = '';
    for (var i = 0; i < n; i++) {
      var cls = i < qs.i ? 'on' : (i === qs.i ? 'cur' : '');
      out += '<i class="' + cls + '"></i>';
    }
    return '<div class="qbar">' + out + '</div>';
  }

  function typeTag(q) {
    if (q.type === 'listen') return '듣고 고르기';
    if (q.type === 'fill') return '빈칸 채우기';
    if (q.type === 'meaning') return '뜻 고르기';
    if (q.type === 'sentence') return '문장 완성';
    if (q.type === 'letter') return '글자 소리';
    return '퀴즈';
  }

  function renderQuiz() {
    var el = document.getElementById('panelQuiz');
    var p = curPattern();
    if (!p || !el) return;
    if (!view.qs || view.quizPid !== p.pid) { startQuiz(false); return; }
    var qs = view.qs;
    if (!view.quiz || !view.quiz.length) {
      el.innerHTML = '<div class="card"><div class="empty">이 단계는 아직 퀴즈가 없어요.<br>듣기로 먼저 연습해 보세요.</div></div>';
      return;
    }
    if (qs.done) { el.innerHTML = doneHtml(qs); return; }

    var q = view.quiz[qs.i];
    view.qi = qs.i;
    var html = '<div class="card">';
    html += qbarHtml(qs);
    html += '<div class="qmeta"><b>' + (qs.i + 1) + ' / ' + view.quiz.length + '</b><span class="qscore">★ ' + prof().stars + '</span></div>';
    html += '<span class="qtag">' + typeTag(q) + '</span>';
    html += '<p class="prompt">' + esc(q.prompt) + '</p>';

    if (q.type === 'listen') {
      html += '<div class="qvisual"><button class="bigbtn" id="qPlay" aria-label="소리 듣기">' +
        '<span class="bi">🔊</span><span class="bt">눌러서 듣기</span></button></div>';
    } else if (q.type === 'fill') {
      html += '<div class="qvisual"><div class="blankword"><b>' + esc(q.display) + '</b></div>' +
        '<div style="text-align:center;margin-top:7px"><button class="bigbtn" id="qPlay" style="min-height:64px;flex-direction:row;gap:7px">' +
        '<span class="bi" style="font-size:1.3rem">🔊</span><span class="bt">단어 듣기</span></button></div></div>';
    } else if (q.type === 'sentence') {
      html += '<div class="qvisual"><div class="blankword"><b style="letter-spacing:0;font-size:1rem;color:#3a3350;line-height:1.5">' +
        decorate(q.display, p) + '</b></div></div>';
    } else if (q.type === 'meaning') {
      html += '<div class="qvisual"><div class="blankword"><b style="letter-spacing:0;color:#8a5200">' + esc(q.ko) + '</b></div></div>';
    } else if (q.type === 'letter') {
      html += '<div class="qvisual"><div class="patword" style="justify-content:center"><span class="lt hi" style="width:64px;height:70px;font-size:2rem">' + esc(q.letter) + '</span></div></div>';
    }

    html += '<div class="choices' + (q.choices.length === 3 ? ' three' : '') + '">' + q.choices.map(function (c, i) {
      var cls = 'choice' + (String(c).length > 12 ? ' long' : '');
      return '<button class="' + cls + '" data-i="' + i + '">' + esc(c) + '</button>';
    }).join('') + '</div>';
    html += '<div id="qHint"></div>';
    html += '</div>';
    el.innerHTML = html;

    view.locked = false;
    var btns = el.querySelectorAll('.choice');
    (qs.tries || []).forEach(function (ix) {
      if (btns[ix]) btns[ix].classList.add('wrong');
    });
    if (qs.tries && qs.tries.length) showHint(q);

    if (q.type === 'listen') speak(q.audio);
  }

  function showHint(q) {
    var box = document.getElementById('qHint');
    if (!box) return;
    box.innerHTML = '<div class="hintbox"><span class="hinttag">힌트</span><span class="hinttext" id="hintText">' +
      esc(q.hint) + '</span></div>';
  }

  function showGood(q) {
    var box = document.getElementById('qHint');
    if (!box) return;
    box.innerHTML = '<div class="fb good">정답이에요! ★<span class="explain">' + esc(q.answer) + '</span></div>';
    speak(q.answer);
  }

  function onChoice(idx) {
    var p = curPattern();
    if (!p || !view.qs || view.locked || view.qs.done) return;
    var qs = view.qs;
    var q = view.quiz[qs.i];
    if (!q) return;
    var btns = document.querySelectorAll('#panelQuiz .choice');
    var b = btns[idx];
    if (!b || b.classList.contains('wrong') || b.classList.contains('right')) return;
    var val = q.choices[idx];

    if (String(val) === String(q.answer)) {
      b.classList.add('right');
      view.locked = true;
      var pr = prof();
      pr.stars++;
      var d = pr.done[p.pid] || { ans: 0, right: 0 };
      d.ans++; d.right++;
      pr.done[p.pid] = d;
      qs.hist.push({ i: qs.i, ok: true, c: String(val) });
      if (qs.hist.length > 300) qs.hist.shift();
      qs.right++;
      qs.i++;
      qs.tries = [];
      if (qs.i >= view.quiz.length) qs.done = true;
      view.qi = qs.i;
      touch();
      updateUnitStar();
      showGood(q);
      view.timer = setTimeout(function () {
        view.timer = null;
        view.locked = false;
        renderQuiz();
      }, 1100);
    } else {
      b.classList.add('wrong');
      if (qs.tries.indexOf(idx) < 0) qs.tries.push(idx);
      qs.hist.push({ i: qs.i, ok: false, c: String(val) });
      if (qs.hist.length > 300) qs.hist.shift();
      touch();
      showHint(q);
    }
  }

  function nextTarget(p) {
    var u = D.byId[p.unitId];
    if (!u) return null;
    var i = -1;
    u.patterns.forEach(function (x, ix) { if (x.key === p.key) i = ix; });
    if (i >= 0 && i < u.patterns.length - 1) return { unitId: u.id, pid: u.patterns[i + 1].key };
    var ui = -1;
    D.units.forEach(function (x, ix) { if (x.id === u.id) ui = ix; });
    if (ui >= 0 && ui < D.units.length - 1) {
      var nu = D.units[ui + 1];
      return { unitId: nu.id, pid: nu.patterns[0].key };
    }
    return null;
  }

  function completionNote(p) {
    var u = D.byId[p.unitId];
    if (!u) return null;
    var pr = prof();
    if (!unitDoneOf(pr, u)) return null;
    var note = { unit: storyOf(u.id), chapter: null };
    var ch = chapterOf(u.id);
    if (ch) {
      var all = chapterUnits(ch).every(function (x) { return unitDoneOf(pr, x); });
      if (all) note.chapter = ch;
    }
    return note;
  }

  function doneHtml(qs) {
    var p = curPattern(), n = view.quiz.length, got = qs.right;
    var filled = Math.max(1, Math.min(5, Math.round(got / Math.max(1, n) * 5)));
    var s = '';
    for (var i = 0; i < 5; i++) s += '<span class="' + (i < filled ? 'on' : '') + '">★</span>';
    var note = completionNote(p);
    var nt = nextTarget(p);
    var html = '<div class="card"><div class="done">' +
      '<div class="deco">🎉</div>' +
      '<div class="done-stars">' + s + '</div>' +
      '<h3>' + n + '문제를 끝까지 풀었어요</h3>' +
      '<p class="dsub">이번에 모은 별 ★ ' + got + '개 · 모두 ' + prof().stars + '개</p>';
    if (note) {
      html += '<p class="dq">🏅 ' + esc(note.unit.place) + ' 스탬프! ' + esc(note.unit.clear) +
        (note.chapter ? '<br>' + note.chapter.emoji + ' ' + esc(note.chapter.clear) : '') + '</p>';
    }
    html += nt
      ? '<button class="donebtn main" data-next="1">다음 모험으로 출발! →</button>'
      : '<button class="donebtn main" data-home="1">모든 모험 완료! 지도 보기</button>';
    html += '<button class="donebtn ghost" data-again="1">한 번 더 풀기</button>' +
      '<button class="donebtn ghost" data-tab="listen">듣기로 돌아가기</button>' +
      '<button class="donebtn ghost" data-home="1">모험 지도로</button>' +
      '</div></div>';
    return html;
  }

  function goNextAdventure() {
    var p = curPattern();
    if (!p) return;
    var t = nextTarget(p);
    if (!t) { renderHome(); return; }
    goUnit(t.unitId, t.pid, 'listen');
  }

  /* ───────────────────────── 이벤트 ───────────────────────── */

  document.addEventListener('click', function (e) {
    var t = e.target;
    var btn = (t && t.closest) ? t.closest('button') : null;
    if (!btn) return;

    if (btn.id === 'btnBack') {
      if (view.screen === 'unit' && view.unitFrom === 'map') { goMap(view.mapCh); return; }
      renderHome(); return;
    }
    if (btn.id === 'btnChar') { renderPick(); return; }
    if (btn.id === 'btnSound') {
      S.sound = !S.sound; save();
      btn.textContent = S.sound ? '🔊' : '🔇';
      btn.classList.toggle('off', !S.sound);
      if (!S.sound && synth()) { try { synth().cancel(); } catch (err) { } }
      return;
    }
    if (btn.id === 'resumeCard') {
      var ri = resumeInfo();
      if (ri && ri.course === 'english') { openEnglish(); return; }
      if (ri) { goUnit(ri.unitId, ri.pid, ri.tab, ri.step); return; }
      var fu = frontierUnit();
      goUnit(fu.id, fu.patterns[0].key, 'listen');
      return;
    }
    if (btn.hasAttribute('data-char')) {
      var ch = btn.getAttribute('data-char');
      if (ORDER.indexOf(ch) < 0) return;
      if (S.char !== ch) {
        S.char = ch;
        view.unitId = null; view.pid = null; view.qs = null; view.quiz = null;
        save();
      }
      renderHome();
      return;
    }
    if (btn.hasAttribute('data-course')) {
      var course = btn.getAttribute('data-course');
      if (course === 'english') { openEnglish(); return; }
      goMap();
      return;
    }
    if (btn.hasAttribute('data-chapter')) { goMap(btn.getAttribute('data-chapter')); return; }
    if (btn.hasAttribute('data-story')) {
      var sb = document.getElementById('storyBand');
      if (sb) sb.classList.toggle('open');
      return;
    }
    if (btn.hasAttribute('data-unit')) { goUnit(btn.getAttribute('data-unit'), null, 'listen'); return; }
    if (btn.id === 'tabListen') { setTab('listen', false); return; }
    if (btn.id === 'tabQuiz') { setTab('quiz', false); return; }
    if (btn.hasAttribute('data-pat')) {
      view.pid = btn.getAttribute('data-pat');
      view.step = 'words';
      view.qs = null; view.quiz = null; view.quizPid = null;
      if (view.timer) { clearTimeout(view.timer); view.timer = null; }
      if (view.tab === 'quiz') { startQuiz(false); } else { renderListen(); }
      touch();
      return;
    }
    if (btn.hasAttribute('data-speed')) {
      S.speed = btn.getAttribute('data-speed') === '0.7' ? 0.7 : 1;
      save();
      var sp = document.querySelectorAll('#panelListen .speed button');
      for (var i = 0; i < sp.length; i++) sp[i].classList.toggle('on', sp[i] === btn);
      return;
    }
    if (btn.hasAttribute('data-step')) {
      view.step = btn.getAttribute('data-step');
      renderStepBody();
      touch();
      return;
    }
    if (btn.hasAttribute('data-w')) { onWordTap(btn); return; }
    if (btn.hasAttribute('data-l')) { onLetterTap(btn); return; }
    if (btn.hasAttribute('data-say')) { onLineTap(btn); return; }
    if (btn.classList.contains('choice')) {
      onChoice(parseInt(btn.getAttribute('data-i'), 10));
      return;
    }
    if (btn.id === 'qPlay') {
      var q = view.quiz && view.qs ? view.quiz[view.qs.i] : null;
      if (q) speak(q.audio || q.answer);
      return;
    }
    if (btn.hasAttribute('data-again')) { startQuiz(true); return; }
    if (btn.hasAttribute('data-next')) { goNextAdventure(); return; }
    if (btn.hasAttribute('data-tab')) { setTab(btn.getAttribute('data-tab'), false); return; }
    if (btn.hasAttribute('data-home')) { renderHome(); return; }
  });

  window.addEventListener('pagehide', function () { if (S.char) save(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (S.char) save(); }
  });
  window.addEventListener('pageshow', function (ev) {
    if (!S.char) return;
    if (ev && ev.persisted) {
      var synced = syncEnglish();
      if (view.screen === 'home') renderHome();
      else if (view.screen === 'map' && synced) renderMap();
    }
  });

  /* ───────────────────────── 시작 ───────────────────────── */

  load();
  document.getElementById('btnSound').textContent = S.sound ? '🔊' : '🔇';
  document.getElementById('btnSound').classList.toggle('off', !S.sound);
  fillAvatars();
  if (S.char) {
    syncEnglish();
    renderHome();
  } else {
    renderPick();
  }

  /* 테스트 · 디버그용 (앱 동작에는 쓰이지 않음) */
  window.PHONICS_APP = {
    key: KEY,
    lvKey: LV_KEY,
    data: D,
    state: S,
    view: view,
    quizFor: quizFor,
    buildQuiz: buildQuiz,
    nextQuestion: function () { if (view.qs) { view.qs.i++; renderQuiz(); } },
    renderListen: renderListen,
    renderHome: renderHome,
    renderPick: renderPick,
    renderMap: renderMap,
    goMap: goMap,
    markInfo: markInfo,
    chipsOf: chipsOf,
    totalQuestions: TOTAL_Q,
    canSpeak: canSpeak,
    profile: prof,
    resumeInfo: resumeInfo,
    nextTarget: nextTarget,
    unitDone: unitDoneOf,
    syncEnglish: syncEnglish,
    openEnglish: openEnglish,
    save: save,
    load: load,
    charSvg: charSvg,
    setChar: function (c) { if (ORDER.indexOf(c) >= 0) { S.char = c; save(); renderHome(); } },
    goUnit: goUnit,
    story: D.story
  };
})();

/* 유니혀니 파닉스 놀이터 — 앱 로직 (v1)
   · 원리 + 읽기 시트(단어 → 짧은 구 → 문장) : Web Speech API(en-US) 낭독, 0.7x / 1.0x
   · 퀴즈 : 듣고 고르기 · 빈칸 채우기 · 뜻 고르기 · 문장 완성
     - 틀리면 정답을 보여 주지 않고 힌트만 (다시 고를 수 있음)
     - 맞히면 별 ★ 적립 → localStorage['uni_phonics_state_v1']
*/
(function () {
  'use strict';

  var D = window.PHONICS_DATA;
  if (!D) return;

  var KEY = 'uni_phonics_state_v1';
  var VOWELS = 'aeiou';
  var GRA = ['tch', 'dge', 'igh', 'ch', 'sh', 'th', 'wh', 'ck', 'ng', 'nk', 'qu',
    'ai', 'ay', 'ea', 'ee', 'oa', 'oo', 'ou', 'ow', 'oi', 'oy', 'au', 'aw', 'ue',
    'ar', 'er', 'ir', 'or', 'ur'];

  var VNAME = { a: '에이', e: '이', i: '아이', o: '오우', u: '유' };

  /* ───────────────────────── 상태 ───────────────────────── */

  var S = { v: 1, stars: 0, speed: 1, sound: true, done: {}, last: null };

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      if (typeof o.stars === 'number' && isFinite(o.stars) && o.stars >= 0) S.stars = Math.floor(o.stars);
      S.speed = (o.speed === 0.7) ? 0.7 : 1;
      S.sound = (o.sound === false) ? false : true;
      if (o.done && typeof o.done === 'object') S.done = o.done;
      if (o.last && typeof o.last === 'object') S.last = o.last;
    } catch (e) { /* 저장값이 깨져 있으면 처음부터 */ }
  }
  function save() {
    try { S.v = 1; window.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ }
  }

  var view = {
    screen: 'home', unitId: null, pid: null, tab: 'listen',
    step: 'words', quiz: null, quizPid: null, qi: 0, locked: false, runStars: 0, timer: null, quizDone: false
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

  /* 글자 카드/문장 안에서 강조 표시 */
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

  /* 큰 패턴 시각 (매직 e는 아치로) */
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

  /* ───────────────────────── 퀴즈 만들기 ───────────────────────── */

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

  /* ───────────────────────── 첫 화면 ───────────────────────── */

  function curUnit() { return view.unitId ? D.byId[view.unitId] : null; }
  function curPattern() {
    var u = curUnit();
    if (!u) return null;
    for (var i = 0; i < u.patterns.length; i++) if (u.patterns[i].key === view.pid) return u.patterns[i];
    return u.patterns[0];
  }
  function unitStars(u) {
    var n = 0;
    u.patterns.forEach(function (p) { var d = S.done[p.pid]; if (d && d.right) n += d.right; });
    return n;
  }
  function unitTotal(u) {
    var n = 0;
    u.patterns.forEach(function (p) { n += quizFor(p).length; });
    return n;
  }

  function renderHome() {
    view.screen = 'home';
    document.getElementById('screenHome').classList.remove('hidden');
    document.getElementById('screenUnit').classList.add('hidden');
    document.getElementById('btnBack').classList.add('hidden');
    document.getElementById('appTitle').textContent = '유니혀니 파닉스 놀이터';
    document.getElementById('appSub').textContent = '소리를 듣고, 단어 · 구 · 문장으로 읽어요';

    document.getElementById('starCount').textContent = S.stars;
    document.getElementById('starMax').textContent = '/ ' + TOTAL_Q;
    var msg = '오늘은 어떤 소리를 배워 볼까요?';
    if (S.stars > 0 && S.stars < TOTAL_Q * 0.3) msg = '별을 ' + S.stars + '개 모았어요. 조금씩 늘려 가요!';
    else if (S.stars >= TOTAL_Q * 0.3 && S.stars < TOTAL_Q * 0.7) msg = '벌써 ' + S.stars + '개! 소리가 들리기 시작했어요.';
    else if (S.stars >= TOTAL_Q * 0.7) msg = '와, ' + S.stars + '개! 파닉스 마스터에 가까워졌어요.';
    document.getElementById('homeMsg').textContent = msg;

    var resume = document.getElementById('resumeCard');
    if (S.last && D.byId[S.last.unitId]) {
      var u = D.byId[S.last.unitId];
      var p = null;
      u.patterns.forEach(function (x) { if (x.key === S.last.pid) p = x; });
      document.getElementById('resumeTitle').textContent = u.title + (p ? ' · ' + p.label : '');
      document.getElementById('resumeSub').textContent = S.last.tab === 'quiz' ? '퀴즈 이어서 하기' : '듣기 이어서 하기';
      resume.classList.remove('hidden');
    } else {
      resume.classList.add('hidden');
    }

    var list = document.getElementById('levelList');
    list.innerHTML = D.levels.map(function (lv) {
      var units = D.units.filter(function (u) { return u.level === lv.id; });
      return '<div class="levelhead"><span class="li">' + lv.emoji + '</span>' +
        '<span class="lv"><b>' + esc(lv.name) + '</b><small>' + esc(lv.sub) + '</small></span></div>' +
        '<div class="units">' + units.map(function (u) {
          var got = unitStars(u), tot = unitTotal(u);
          return '<button class="unit t-' + lv.tint + '" data-unit="' + u.id + '">' +
            '<span class="ui">' + u.icon + '</span>' +
            '<span class="ut"><b>' + esc(u.title) + '</b><span>' + esc(u.sub) + '</span></span>' +
            '<span class="us' + (got ? '' : ' zero') + '">★ ' + got + '/' + tot + '</span>' +
            '</button>';
        }).join('') + '</div>';
    }).join('');
  }

  /* ───────────────────────── 단계 화면 ───────────────────────── */

  function goUnit(unitId, pid, tab) {
    var u = D.byId[unitId];
    if (!u) return;
    view.unitId = unitId;
    view.pid = pid || (S.last && S.last.unitId === unitId && S.last.pid) || u.patterns[0].key;
    var found = false;
    u.patterns.forEach(function (p) { if (p.key === view.pid) found = true; });
    if (!found) view.pid = u.patterns[0].key;
    view.tab = tab || 'listen';
    view.step = 'words';
    view.quiz = null; view.quizPid = null; view.qi = 0; view.locked = false; view.quizDone = false;
    if (view.timer) { clearTimeout(view.timer); view.timer = null; }

    document.getElementById('screenHome').classList.add('hidden');
    document.getElementById('screenUnit').classList.remove('hidden');
    document.getElementById('btnBack').classList.remove('hidden');
    var lvName = '';
    D.levels.forEach(function (lv) { if (lv.id === u.level) lvName = lv.name; });
    document.getElementById('appTitle').textContent = '유니혀니 파닉스 놀이터';
    document.getElementById('appSub').textContent = lvName + ' · ' + u.title;
    document.getElementById('unitIcon').textContent = u.icon;
    document.getElementById('unitTitle').textContent = u.title;
    document.getElementById('unitSub').textContent = u.sub;
    document.getElementById('unitStar').textContent = '★ ' + unitStars(u) + '/' + unitTotal(u);
    setTab(view.tab, true);
    S.last = { unitId: unitId, pid: view.pid, tab: view.tab };
    save();
  }

  function setTab(tab, force) {
    view.tab = tab;
    document.getElementById('tabListen').classList.toggle('on', tab === 'listen');
    document.getElementById('tabQuiz').classList.toggle('on', tab === 'quiz');
    document.getElementById('panelListen').classList.toggle('hidden', tab !== 'listen');
    document.getElementById('panelQuiz').classList.toggle('hidden', tab !== 'quiz');
    if (tab === 'listen') {
      if (force || !document.getElementById('panelListen').innerHTML) renderListen();
    } else {
      /* 패턴을 바꾼 뒤 퀴즈 탭으로 오면 그 패턴 문제로 새로 시작 */
      if (force || !view.quiz || view.quizDone || view.quizPid !== view.pid) startQuiz();
      else renderQuiz();
    }
    if (S.last && S.last.unitId === view.unitId) { S.last.tab = tab; S.last.pid = view.pid; save(); }
  }

  function stepBtn(key, label) {
    return '<button data-step="' + key + '" class="' + (view.step === key ? 'on' : '') + '">' + label + '</button>';
  }

  function wordGridHtml(p) {
    if (p.letters) {
      return '<div class="wordgrid">' + p.letters.map(function (L) {
        return '<button class="wcard" data-l="' + esc(L[0]) + '">' +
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
      return '<button class="wcard" data-w="' + esc(w) + '">' +
        '<span class="wt">' + wordHtml(w, inf) + '</span>' +
        segRow(w, inf) +
        '</button>';
    }).join('') + '</div>';
  }

  function linesHtml(items, p, kind) {
    if (!items.length) {
      return '<div class="empty">이 시트에는 ' + (kind === 'phrases' ? '짧은 구' : '준비된 항목') + '가 없어요.<br>문장으로 연습해 보세요.' +
        '<br><button data-step="sentences">③ 문장 보기</button></div>';
    }
    return '<div class="lines">' + items.map(function (t) {
      return '<button class="line" data-say="' + esc(t) + '"><span class="ltx">' + decorate(t, p) + '</span><span class="lic">🔊</span></button>';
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
    for (var i = 0; i < p.words.length; i++) { if (markInfo(p.words[i], p)) { demo = p.words[i]; break; } }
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
        return '<button data-pat="' + esc(pp.key) + '" class="' + (pp.key === p.key ? 'on' : '') + '">' + esc(pp.label) + '</button>';
      }).join('') + '</div>';
    }

    html += '<div class="rowlabel"><b>읽는 속도</b><span class="speed">' +
      '<button data-speed="0.7" class="' + (S.speed === 0.7 ? 'on' : '') + '">느리게 0.7x</button>' +
      '<button data-speed="1" class="' + (S.speed === 1 ? 'on' : '') + '">보통 1.0x</button>' +
      '</span></div>';

    html += '<div class="steps">' + stepBtn('words', '① 단어') + stepBtn('phrases', '② 짧은 구') + stepBtn('sentences', '③ 문장') + '</div>';
    html += '<div class="card" id="stepBody">' + stepBody(p) + '</div>';
    document.getElementById('panelListen').innerHTML = html;
  }

  function renderStepBody() {
    var p = curPattern();
    var box = document.getElementById('stepBody');
    if (box) box.innerHTML = stepBody(p);
    var steps = document.querySelectorAll('#panelListen .steps button');
    for (var i = 0; i < steps.length; i++) {
      steps[i].classList.toggle('on', steps[i].getAttribute('data-step') === view.step);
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

  function onWordTap(btn) {
    var w = btn.getAttribute('data-w');
    var on = btn.classList.contains('on');
    var all = document.querySelectorAll('#panelListen .wcard.on');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    if (on) return; /* 두 번 누르면 접기 */
    btn.classList.add('on');
    speak(w);
    animateSegs(btn);
  }

  function onLetterTap(btn) {
    var l = btn.getAttribute('data-l');
    var p = curPattern();
    if (!p.letters) return;
    var L = null;
    p.letters.forEach(function (x) { if (x[0] === l) L = x; });
    if (!L) return;
    var all = document.querySelectorAll('#panelListen .wcard.on');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    btn.classList.add('on');
    speak(L[3]);
    animateSegs(btn);
  }

  /* ───────────────────────── 퀴즈 화면 ───────────────────────── */

  function startQuiz() {
    var p = curPattern();
    view.quiz = quizFor(p).slice();
    view.quizPid = p.pid;
    view.qi = 0; view.locked = false; view.quizDone = false; view.runStars = 0;
    renderQuiz();
  }

  function qbarHtml() {
    var n = view.quiz.length, out = '';
    for (var i = 0; i < n; i++) {
      var cls = i < view.qi ? 'on' : (i === view.qi ? 'cur' : '');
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
    if (!view.quiz || !view.quiz.length) {
      el.innerHTML = '<div class="card"><div class="empty">이 단계는 아직 퀴즈가 없어요.<br>듣기로 먼저 연습해 보세요.</div></div>';
      return;
    }
    if (view.quizDone) { el.innerHTML = doneHtml(); return; }
    var q = view.quiz[view.qi];
    var html = '<div class="card">';
    html += qbarHtml();
    html += '<div class="qmeta"><b>' + (view.qi + 1) + ' / ' + view.quiz.length + '</b><span class="qscore">★ ' + S.stars + '</span></div>';
    html += '<span class="qtag">' + typeTag(q) + '</span>';
    html += '<p class="prompt">' + esc(q.prompt) + '</p>';

    if (q.type === 'listen') {
      html += '<div class="qvisual"><button class="bigbtn" id="qPlay" aria-label="소리 듣기">' +
        '<span class="bi">🔊</span><span class="bt">눌러서 듣기</span></button></div>';
    } else if (q.type === 'fill') {
      html += '<div class="qvisual"><div class="blankword"><b>' + esc(q.display) + '</b></div>' +
        '<div style="text-align:center;margin-top:7px"><button class="bigbtn" id="qPlay" style="min-height:52px;flex-direction:row;gap:7px">' +
        '<span class="bi" style="font-size:1.1rem">🔊</span><span class="bt">단어 듣기</span></button></div></div>';
    } else if (q.type === 'sentence') {
      html += '<div class="qvisual"><div class="blankword"><b style="letter-spacing:0;font-size:1rem;color:#3a3350;line-height:1.5">' +
        decorate(q.display, curPattern()) + '</b></div></div>';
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

    if (q.type === 'listen' && view.qi >= 0) speak(q.audio);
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
    if (view.locked || view.quizDone) return;
    var q = view.quiz[view.qi];
    var btns = document.querySelectorAll('#panelQuiz .choice');
    var b = btns[idx];
    if (!b || b.classList.contains('wrong') || b.classList.contains('right')) return;
    var val = q.choices[idx];
    if (String(val) === String(q.answer)) {
      b.classList.add('right');
      view.locked = true;
      view.runStars++;
      S.stars++;
      var d = S.done[curPattern().pid] || { ans: 0, right: 0 };
      d.ans = (d.ans || 0) + 1; d.right = (d.right || 0) + 1;
      S.done[curPattern().pid] = d;
      save();
      document.getElementById('unitStar').textContent = '★ ' + unitStars(curUnit()) + '/' + unitTotal(curUnit());
      showGood(q);
      view.timer = setTimeout(nextQuestion, 1100);
    } else {
      b.classList.add('wrong');
      showHint(q);
    }
  }

  function nextQuestion() {
    view.timer = null;
    view.qi++;
    view.locked = false;
    if (view.qi >= view.quiz.length) { view.quizDone = true; renderQuiz(); return; }
    renderQuiz();
  }

  function doneHtml() {
    var n = view.quiz.length;
    var stars = view.runStars;
    var s = '';
    for (var i = 0; i < Math.min(n, 10); i++) s += '<span class="' + (i < Math.ceil(stars / Math.max(1, n) * Math.min(n, 10)) ? 'on' : '') + '">★</span>';
    return '<div class="card"><div class="done">' +
      '<div class="deco">🎉</div>' +
      '<div class="done-stars">' + s + '</div>' +
      '<h3>' + n + '문제를 끝까지 풀었어요</h3>' +
      '<p class="dsub">이번에 모은 별 ★ ' + stars + '개 · 모두 ' + S.stars + '개</p>' +
      '<button class="donebtn main" data-again="1">한 번 더 풀기</button>' +
      '<button class="donebtn ghost" data-tab="listen">듣기로 돌아가기</button>' +
      '<button class="donebtn ghost" data-home="1">다른 단계 고르기</button>' +
      '</div></div>';
  }

  /* ───────────────────────── 이벤트 ───────────────────────── */

  document.addEventListener('click', function (e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest('button') : null;
    if (!btn) return;

    if (btn.id === 'btnBack') { renderHome(); return; }
    if (btn.id === 'btnSound') {
      S.sound = !S.sound; save();
      btn.textContent = S.sound ? '🔊' : '🔇';
      btn.classList.toggle('off', !S.sound);
      if (!S.sound && synth()) { try { synth().cancel(); } catch (err) { } }
      return;
    }
    if (btn.id === 'resumeCard') {
      if (S.last && D.byId[S.last.unitId]) goUnit(S.last.unitId, S.last.pid, S.last.tab || 'listen');
      return;
    }
    if (btn.getAttribute('data-unit')) {
      var uid = btn.getAttribute('data-unit');
      goUnit(uid, null, 'listen');
      return;
    }
    if (btn.id === 'tabListen') { setTab('listen', false); return; }
    if (btn.id === 'tabQuiz') { setTab('quiz', false); return; }
    if (btn.hasAttribute('data-pat')) {
      view.pid = btn.getAttribute('data-pat');
      view.step = 'words';
      S.last = { unitId: view.unitId, pid: view.pid, tab: view.tab };
      save();
      renderListen();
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
      return;
    }
    if (btn.hasAttribute('data-w')) { onWordTap(btn); return; }
    if (btn.hasAttribute('data-l')) { onLetterTap(btn); return; }
    if (btn.hasAttribute('data-say')) {
      var all = document.querySelectorAll('#panelListen .line.on');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      btn.classList.add('on');
      speak(btn.getAttribute('data-say'));
      return;
    }
    if (btn.classList.contains('choice')) {
      onChoice(parseInt(btn.getAttribute('data-i'), 10));
      return;
    }
    if (btn.id === 'qPlay') {
      var q = view.quiz && view.quiz[view.qi];
      if (q) speak(q.audio || q.answer);
      return;
    }
    if (btn.hasAttribute('data-again')) { startQuiz(); return; }
    if (btn.hasAttribute('data-tab')) { setTab(btn.getAttribute('data-tab'), false); return; }
    if (btn.hasAttribute('data-home')) { renderHome(); return; }
  });

  /* ───────────────────────── 시작 ───────────────────────── */

  load();
  document.getElementById('btnSound').textContent = S.sound ? '🔊' : '🔇';
  document.getElementById('btnSound').classList.toggle('off', !S.sound);
  renderHome();

  /* 테스트 · 디버그용 (앱 동작에는 쓰이지 않음) */
  window.PHONICS_APP = {
    key: KEY,
    data: D,
    state: S,
    view: view,
    quizFor: quizFor,
    buildQuiz: buildQuiz,
    nextQuestion: nextQuestion,
    renderListen: renderListen,
    markInfo: markInfo,
    chipsOf: chipsOf,
    totalQuestions: TOTAL_Q,
    canSpeak: canSpeak
  };
})();

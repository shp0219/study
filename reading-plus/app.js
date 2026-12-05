/* 리딩+ 놀이터 — 앱 로직 v2 (2026-12-05)
   · 1,016권 전체: 문장 있는 책은 한 문장씩 읽기 / 없는 책은 영상 따라 말하기
   · 역할 더빙 · 내 오디오북 · 3색 신호등+콤보 · 스티커 도감
   · 발음 판정은 judge.js 의 순수 함수(RPJudge)로 처리합니다. */
(function () {
  'use strict';

  var D = window.RP_DATA;
  var J = window.RPJudge;
  if (!D || !D.books || !D.books.length || !J) {
    document.body.innerHTML = '<p style="padding:40px;text-align:center;font-weight:800">데이터를 불러오지 못했어요.</p>';
    return;
  }

  var $ = function (s) { return document.querySelector(s); };
  var BOOKS = D.books;
  var BRANDS = D.brands || {};
  var LEVELS = D.levels || {};
  var PHON = (window.RP_PHON && window.RP_PHON.words) || {};
  var byId = {};
  BOOKS.forEach(function (b) { byId[b.id] = b; });

  var KEY = 'rp_state_v2';
  var SENT_BOOKS = BOOKS.filter(function (b) { return b.s && b.s.length; });

  var CHARS = {
    uni: { av: '🦄', nm: '유니', en: '가윤 · Amy', hi: '오늘도 읽어 볼까?' },
    hyeoni: { av: '🦖', nm: '혀니', en: '강현 · Paul', hi: '같이 읽어 볼까?' }
  };
  var STICKER_POOL = ['🦄', '🦖', '🐣', '🐼', '🦊', '🐯', '🐨', '🐸', '🐙', '🦋', '🐳', '🦉',
    '🐝', '🐢', '🦁', '🐰', '🐹', '🐧', '🦕', '🐲', '🌟', '🍀', '🚀', '🎈'];

  /* ---------------- 저장 ---------------- */
  function blankProfile() {
    return { books: {}, stickers: {}, streak: { last: '', n: 0 }, goal: { date: '', done: false }, comboBest: 0 };
  }
  function blankState() {
    return { v: 2, char: null, rate: 1, lang: 'en-US', last: '', p: { uni: blankProfile(), hyeoni: blankProfile() } };
  }
  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var base = blankState();
    if (!raw || typeof raw !== 'object') return base;
    base.char = raw.char === 'hyeoni' ? 'hyeoni' : (raw.char === 'uni' ? 'uni' : null);
    base.rate = raw.rate === 0.75 ? 0.75 : 1;
    base.lang = raw.lang === 'en-GB' ? 'en-GB' : 'en-US';
    base.last = typeof raw.last === 'string' ? raw.last : '';
    ['uni', 'hyeoni'].forEach(function (k) {
      var src = raw.p && raw.p[k];
      if (!src || typeof src !== 'object') return;
      var t = base.p[k];
      t.books = (src.books && typeof src.books === 'object') ? src.books : {};
      t.stickers = (src.stickers && typeof src.stickers === 'object') ? src.stickers : {};
      if (src.streak) { t.streak.last = src.streak.last || ''; t.streak.n = +src.streak.n || 0; }
      if (src.goal) { t.goal.date = src.goal.date || ''; t.goal.done = !!src.goal.done; }
      t.comboBest = +src.comboBest || 0;
    });
    return base;
  }
  var S = loadState();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function P() { return S.p[S.char || 'uni']; }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function yesterday() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function recOf(id) {
    var p = P();
    var r = p.books[id];
    if (!r || typeof r !== 'object') r = p.books[id] = { sc: {}, st: {}, comp: {}, flu: {}, wc: 0, wt: 0, done: false, at: '' };
    if (!r.sc) r.sc = {};
    if (!r.st) r.st = {};
    if (!r.comp) r.comp = {};
    if (!r.flu) r.flu = {};
    return r;
  }
  function stickerFor(book) {
    var h = 0;
    for (var i = 0; i < book.id.length; i++) h = (h * 31 + book.id.charCodeAt(i)) % 99991;
    return STICKER_POOL[h % STICKER_POOL.length];
  }
  function brandOf(b) { return BRANDS[b.b] || { em: '📘', short: b.b.toUpperCase(), n: b.b }; }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- 화면/알림 ---------------- */
  var curScreen = 'char';
  function show(id) {
    var el = document.getElementById('scr-' + id);
    if (!el) return;
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
    el.classList.add('active');
    curScreen = id;
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  var toastT = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }

  /* ---------------- 소리 ---------------- */
  var voices = [];
  function loadVoices() {
    try { voices = (window.speechSynthesis && speechSynthesis.getVoices()) || []; } catch (e) { voices = []; }
  }
  function pickVoice() {
    if (!voices.length) loadVoices();
    var want = S.lang === 'en-GB' ? /en[-_]GB/i : /en[-_]US/i;
    var en = voices.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
    var hit = en.filter(function (v) { return want.test(v.lang || ''); });
    var pool = hit.length ? hit : en;
    var pref = ['samantha', 'google us english', 'aria', 'jenny', 'karen', 'moira', 'alex'];
    for (var i = 0; i < pref.length; i++) {
      for (var j = 0; j < pool.length; j++) {
        if ((pool[j].name || '').toLowerCase().indexOf(pref[i]) >= 0) return pool[j];
      }
    }
    return pool[0] || null;
  }
  function canSpeak() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
  /* ---- 사전 음성(api.dictionaryapi.dev): 원어민 녹음 우선, 실패하면 TTS ---- */
  var DICT_KEY = 'rp_dict_v1';
  var dictCache = (function () {
    try { return JSON.parse(localStorage.getItem(DICT_KEY) || '{}') || {}; } catch (e) { return {}; }
  })();
  function saveDict() { try { localStorage.setItem(DICT_KEY, JSON.stringify(dictCache)); } catch (e) {} }
  function dictLookup(word) {
    var key = String(word == null ? '' : word).toLowerCase().replace(/[^a-z' -]/g, '').trim();
    if (!key) return Promise.resolve(null);
    var c = dictCache[key];
    if (c && (Date.now() - (+c.t || 0) < 1000 * 60 * 60 * 24 * 30)) return Promise.resolve(c.miss ? null : c);
    if (navigator.onLine === false || typeof fetch !== 'function') return Promise.resolve(null);
    return new Promise(function (res) {
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var done = false;
      var to = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        res(null);
      }, 2000);
      fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(key), ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) { if (!r.ok) return null; return r.json(); })
        .then(function (j) {
          if (done) return;
          done = true; clearTimeout(to);
          var e = j && j[0];
          var out = { t: Date.now(), ipa: '', us: '', uk: '', any: '' };
          if (e) {
            out.ipa = e.phonetic || '';
            var ph = e.phonetics || [];
            for (var i = 0; i < ph.length; i++) {
              if (!out.ipa && ph[i].text) out.ipa = ph[i].text;
              var a = ph[i].audio;
              if (!a) continue;
              if (/-us\.mp3/.test(a) && !out.us) out.us = a;
              else if (/-uk\.mp3/.test(a) && !out.uk) out.uk = a;
              else if (!out.any) out.any = a;
            }
          }
          dictCache[key] = out; saveDict();
          res((out.us || out.uk || out.any) ? out : null);
        })
        .catch(function () {
          if (done) return;
          done = true; clearTimeout(to);
          dictCache[key] = { t: Date.now(), miss: true }; saveDict();
          res(null);
        });
    });
  }
  function dictAudio(entry) {
    if (!entry) return '';
    if (S.lang === 'en-GB') return entry.uk || entry.any || entry.us || '';
    return entry.us || entry.any || entry.uk || '';
  }
  /* 지금 재생 중인 사전·녹음 소리 (화면을 옮기면 멈춤) */
  var curAudio = null;
  function trackAudio(a) { curAudio = a || null; return a; }
  function stopAudio() {
    if (!curAudio) return;
    var a = curAudio; curAudio = null;
    try { a.onended = null; a.onerror = null; } catch (e) {}
    try { a.pause(); } catch (e) {}
    try { a.currentTime = 0; } catch (e) {}
  }
  function ipaOf(word) {
    var key = String(word || '').toLowerCase().replace(/[^a-z' -]/g, '').trim();
    var c = dictCache[key];
    return (c && c.ipa) ? c.ipa : '';
  }
  /* 낱말 하나 재생: 사전 녹음 → 실패 시 TTS */
  function speakWord(word, rate) {
    var r = rate || 0.75;
    if (navigator.onLine === false) return speak(word, r);
    dictLookup(word).then(function (entry) {
      var url = dictAudio(entry);
      if (!url) { speak(word, r); return; }
      try {
        var a = trackAudio(new Audio(url));
        a.playbackRate = r;
        a.onerror = function () { speak(word, r); };
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function () { speak(word, r); });
      } catch (e) { speak(word, r); }
    }).catch(function () { speak(word, r); });
  }
  function speakWords(words, rate) {
    var list = (words || []).slice(0, 3);
    if (!list.length) return;
    var i = 0;
    (function step() {
      if (i >= list.length) return;
      var w = list[i++];
      dictLookup(w).then(function (entry) {
        var url = dictAudio(entry);
        if (!url) { speak(w, rate || 0.7, step); return; }
        try {
          var a = trackAudio(new Audio(url));
          a.playbackRate = rate || 0.7;
          a.onended = step;
          a.onerror = function () { speak(w, rate || 0.7, step); };
          var pr = a.play();
          if (pr && pr.catch) pr.catch(function () { speak(w, rate || 0.7, step); });
        } catch (e) { speak(w, rate || 0.7, step); }
      }).catch(function () { speak(w, rate || 0.7, step); });
    })();
  }

  var speakTimer = null, speakSeq = 0;
  function speak(text, rate, onEnd) {
    var my = ++speakSeq;               /* 이 발화의 번호 — 취소되거나 새 발화가 시작되면 무효 */
    function fire() {
      if (my !== speakSeq) return;     /* stopSpeak·새 발화로 이미 끝난 발화 */
      speakSeq++;                      /* onend 와 안전 타이머가 둘 다 불러도 한 번만 */
      clearTimeout(speakTimer); speakTimer = null;
      if (onEnd) onEnd();
    }
    if (!canSpeak()) { if (onEnd) setTimeout(fire, 900); return; }
    try {
      clearTimeout(speakTimer); speakTimer = null;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = (S.lang === 'en-GB') ? 'en-GB' : 'en-US';
      u.rate = rate || S.rate || 1;
      u.pitch = 1.02;
      var v = pickVoice();
      if (v) u.voice = v;
      u.onend = fire;
      u.onerror = fire;
      speechSynthesis.speak(u);
      if (onEnd) speakTimer = setTimeout(fire, Math.max(3500, String(text).length * 110));
    } catch (e) { fire(); }
  }
  function stopSpeak() {
    speakSeq++;                        /* 대기 중인 onEnd 콜백 무효화(취소음이 onend 로 올 때 대비) */
    try { speechSynthesis.cancel(); } catch (e) {}
    clearTimeout(speakTimer); speakTimer = null;
    stopAudio();
  }

  /* ---------------- 파형·음량 ---------------- */
  var wv = { ctx: null, stream: null, raf: null, data: [], last: 0 };
  function startWave(canvasId, onQuiet) {
    stopWave();
    var cv = document.getElementById(canvasId);
    if (!cv) return;
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.AudioContext) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      wv.stream = stream;
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      wv.ctx = ctx;
      var src = ctx.createMediaStreamSource(stream);
      var an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      var buf = new Uint8Array(an.fftSize);
      wv.data = new Array(28).fill(0);
      cv.classList.remove('hidden');
      var quietSince = 0;
      function draw() {
        an.getByteTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) { var d = (buf[i] - 128) / 128; sum += d * d; }
        var rms = Math.sqrt(sum / buf.length);
        wv.data.push(rms);
        if (wv.data.length > 28) wv.data.shift();
        var c = cv.getContext('2d');
        if (c) {
          var w = cv.width, h = cv.height;
          c.clearRect(0, 0, w, h);
          for (var k = 0; k < wv.data.length; k++) {
            var v = Math.min(1, wv.data[k] * 9);
            var bh = Math.max(4, v * h * 0.9);
            var x = (w / wv.data.length) * k + 4;
            c.fillStyle = v > 0.45 ? '#2fa86b' : (v > 0.14 ? '#ffb03a' : '#ffd3c0');
            c.beginPath();
            if (c.roundRect) c.roundRect(x, (h - bh) / 2, w / wv.data.length - 7, bh, 4);
            else c.rect(x, (h - bh) / 2, w / wv.data.length - 7, bh);
            c.fill();
          }
        }
        if (rms < 0.012) {
          if (!quietSince) quietSince = Date.now();
          else if (onQuiet && Date.now() - quietSince > 1400) { onQuiet(); onQuiet = null; }
        } else quietSince = 0;
        wv.raf = requestAnimationFrame(draw);
      }
      draw();
    }).catch(function () { /* 파형 없이도 진행 */ });
  }
  function stopWave() {
    if (wv.raf) { cancelAnimationFrame(wv.raf); wv.raf = null; }
    try { if (wv.ctx) wv.ctx.close(); } catch (e) {}
    wv.ctx = null;
    try { if (wv.stream) wv.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    wv.stream = null;
    var cvs = document.querySelectorAll('canvas.wave');
    for (var i = 0; i < cvs.length; i++) cvs[i].classList.add('hidden');
  }

  /* ---------------- 음성 인식 ---------------- */
  function SRClass() { return window.SpeechRecognition || window.webkitSpeechRecognition; }
  function hasSR() { return !!SRClass(); }
  var listening = false, recog = null;
  function stopListen() {
    listening = false;
    try { if (recog) recog.abort(); } catch (e) {}
    recog = null;
    stopWave();
  }
  function listen(opts) {
    if (!hasSR()) { opts.onFail('unsupported'); return; }
    var Ctor = SRClass();
    try { recog = new Ctor(); } catch (e) { opts.onFail('unsupported'); return; }
    recog.lang = (S.lang === 'en-GB') ? 'en-GB' : 'en-US';
    recog.interimResults = false;
    recog.continuous = false;
    recog.maxAlternatives = 5;
    listening = true;
    var t0 = Date.now(), done = false;
    var timer = setTimeout(function () {
      if (!done) { try { recog.stop(); } catch (e) {} opts.onFail('timeout'); }
    }, 13000);
    recog.onstart = function () { opts.onState('listening'); };
    recog.onresult = function (ev) {
      done = true;
      clearTimeout(timer);
      var alts = [];
      try {
        var res = ev.results[0];
        for (var i = 0; i < res.length && i < 5; i++) alts.push(res[i].transcript);
      } catch (e) {}
      opts.onResult(alts, (Date.now() - t0) / 1000);
    };
    recog.onerror = function (ev) {
      done = true;
      clearTimeout(timer);
      var er = (ev && ev.error) || '';
      if (er === 'aborted') return;
      opts.onFail(er === 'no-speech' ? 'no-speech' : (er === 'not-allowed' || er === 'service-not-allowed' || er === 'audio-capture') ? 'denied' : 'error');
    };
    recog.onend = function () {
      clearTimeout(timer);
      listening = false;
      stopWave();
      opts.onEnd && opts.onEnd();
    };
    try { recog.start(); opts.onState('start'); } catch (e) { opts.onFail('error'); }
  }

  /* ---------------- 녹음 ---------------- */
  function canRecord() { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  var rec = { obj: null, chunks: [], timer: null };
  function recordStart(maxMs, onDone, onFail) {
    if (!canRecord()) { onFail('unsupported'); return; }
    recordStop();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var chunks = [];
      try { rec.obj = new MediaRecorder(stream); } catch (e) { onFail('unsupported'); return; }
      rec.chunks = chunks;
      rec.obj.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.obj.onstop = function () {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        var blob = new Blob(chunks, { type: (rec.obj && rec.obj.mimeType) || 'audio/webm' });
        onDone(URL.createObjectURL(blob), blob);
      };
      rec.obj.start();
      rec.timer = setTimeout(function () { try { rec.obj.stop(); } catch (e) {} }, maxMs || 5000);
    }).catch(function () { onFail('denied'); });
  }
  function recordStop() {
    clearTimeout(rec.timer);
    rec.timer = null;
    try { if (rec.obj && rec.obj.state !== 'inactive') rec.obj.stop(); } catch (e) {}
  }

  /* ---------------- 홈 ---------------- */
  function applyChar() {
    var c = CHARS[S.char || 'uni'];
    $('#homeAv').textContent = c.av;
    $('#homeHi').textContent = c.nm + ', ' + c.hi;
  }
  function doneCount() {
    var n = 0, p = P();
    for (var k in p.books) if (p.books[k] && p.books[k].done) n++;
    return n;
  }
  function recommend() {
    var p = P();
    var i, b;
    /* 아직 안 읽은 문장 책 중에서 가장 짧은 책부터 (첫 책은 가볍게) */
    var cand = SENT_BOOKS.filter(function (x) { return !p.books[x.id] || !p.books[x.id].done; });
    if (cand.length) {
      cand.sort(function (a, c) { return a.s.length - c.s.length; });
      return cand[0];
    }
    for (i = 0; i < BOOKS.length; i++) {
      b = BOOKS[i];
      if (!p.books[b.id] || !p.books[b.id].done) return b;
    }
    return null;
  }
  function renderHome() {
    applyChar();
    var p = P();
    var done = doneCount();
    $('#stBooks').textContent = done;
    $('#stStickers').textContent = Object.keys(p.stickers || {}).length;
    $('#stStreak').textContent = p.streak.n || 0;

    var last = S.last && byId[S.last] ? byId[S.last] : null;
    var hero = last || recommend();
    if (!hero) {
      $('#heroK').textContent = '모두 읽었어요';
      $('#heroTitle').textContent = '축하해요! 🏆';
      $('#heroMeta').textContent = '읽은 책 ' + done + '권';
      $('#heroCta').textContent = '📚 다시 골라 보기';
    } else {
      var r = p.books[hero.id];
      var readN = r ? Object.keys(r.sc || {}).length : 0;
      var isCont = !!(last && r && readN > 0 && !r.done);
      $('#heroK').textContent = isCont ? '이어서 읽기' : '오늘의 책';
      $('#heroTitle').textContent = hero.t;
      $('#heroMeta').textContent = brandOf(hero).short + ' · ' + hero.l +
        (hero.s.length ? ' · ' + readN + '/' + hero.s.length + '문장' : ' · 영상 따라 말하기');
      $('#heroCta').textContent = isCont ? '📖 이어서 하기' : '📖 시작하기';
    }
    heroBook = hero;
    $('#heroCard').onclick = function () {
      if (heroBook) openBook(heroBook);
      else { libState.brand = 'all'; renderLib(); show('lib'); }
    };
  }
  var heroBook = null;

  /* ---------------- 책 고르기 ---------------- */
  var libState = { brand: 'all', level: 'all', limit: 40, sentOnly: false };
  function brandKeys() {
    var out = [];
    BOOKS.forEach(function (b) { if (out.indexOf(b.b) < 0) out.push(b.b); });
    return out;
  }
  function libFiltered() {
    return BOOKS.filter(function (b) {
      if (libState.sentOnly && !(b.s && b.s.length)) return false;
      if (libState.brand !== 'all' && b.b !== libState.brand) return false;
      if (libState.level !== 'all' && b.l !== libState.level) return false;
      return true;
    });
  }
  function renderLib() {
    var keys = brandKeys();
    var sentN = SENT_BOOKS.length;
    $('#brandChips').innerHTML =
      '<button class="chip' + (libState.brand === 'all' ? ' on' : '') + '" type="button" data-brand="all">전체 ' + BOOKS.length + '</button>' +
      '<button class="chip' + (libState.sentOnly ? ' on' : '') + '" type="button" data-sent="1">🎤 문장 있는 책 ' + sentN + '</button>' +
      keys.map(function (k) {
        var n = BOOKS.filter(function (b) { return b.b === k; }).length;
        return '<button class="chip' + (libState.brand === k ? ' on' : '') + '" type="button" data-brand="' + k + '">' +
          esc(brandOf({ b: k }).em) + ' ' + esc(brandOf({ b: k }).short) + ' ' + n + '</button>';
      }).join('');

    var levels = [];
    BOOKS.forEach(function (b) {
      if (libState.brand !== 'all' && b.b !== libState.brand) return;
      if (libState.sentOnly && !(b.s && b.s.length)) return;
      if (levels.indexOf(b.l) < 0) levels.push(b.l);
    });
    $('#levelChips').innerHTML = '<button class="chip sm' + (libState.level === 'all' ? ' on' : '') + '" type="button" data-level="all">모든 단계</button>' +
      levels.map(function (l) {
        return '<button class="chip sm' + (libState.level === l ? ' on' : '') + '" type="button" data-level="' + esc(l) + '">' + esc(l) + '</button>';
      }).join('');

    var list = libFiltered();
    $('#libMeta').textContent = (libState.sentOnly ? '문장 있는 책 ' : '') + list.length + '권';
    var slice = list.slice(0, libState.limit);
    var html = slice.map(function (b) {
      var p = P();
      var r = p.books[b.id];
      var readN = r ? Object.keys(r.sc || {}).length : 0;
      var mark = r && r.done ? '🏅' : (readN ? '📖' : '');
      return '<button class="book" type="button" data-open="' + b.id + '">' +
        '<div class="em">' + esc(brandOf(b).em) + '</div>' +
        '<div class="tx"><b>' + esc(b.t) + '</b><span>' + esc(brandOf(b).short + ' · ' + b.l) +
        (b.s.length ? ' · ' + b.s.length + '문장' : ' · 영상') + '</span></div>' +
        '<div class="rt"><span class="dot">' + mark + '</span>' + (readN && b.s.length ? readN + '/' + b.s.length : '') + '</div>' +
        '</button>';
    }).join('');
    if (list.length > slice.length) {
      html += '<button class="more" type="button" data-more="1">더 보기 (' + (list.length - slice.length) + '권)</button>';
    }
    if (!list.length) html = '<div class="empty">조건에 맞는 책이 없어요.<br>다른 단계를 골라 보세요.</div>';
    $('#libList').innerHTML = html;
  }

  /* ---------------- 책 표지 ---------------- */
  var curBook = null;
  function openBook(book) {
    if (!book) return;
    curBook = book;
    S.last = book.id; save();
    $('#bkTitle').textContent = book.t;
    $('#bkMeta').textContent = brandOf(book).short + ' · ' + book.l;
    $('#bkCover').textContent = brandOf(book).em;
    $('#bkTitle2').textContent = book.t;
    $('#bkMeta2').textContent = brandOf(book).n + ' · ' + book.l + (book.s.length ? ' · ' + book.s.length + '문장' : ' · 영상 1편');
    var modes = [];
    if (book.s.length) modes.push({ k: 'read', em: '📖', t: '한 문장씩 읽기', d: '듣고, 따라 읽고, 신호등으로 확인' });
    if (book.mode === 'duet') modes.push({ k: 'duet', em: '🎭', t: '역할 더빙', d: '제럴드와 피기, 주고받기 역할극' });
    if (book.s.length) modes.push({ k: 'rec', em: '🎙', t: '내 오디오북 만들기', d: '문장마다 내 목소리를 담아요' });
    modes.push({ k: 'video', em: '📺', t: '영상 따라 말하기', d: book.s.length ? '유튜브 영상으로 한 번 더' : '유튜브 영상을 보며 따라 읽어요' });
    $('#bkModes').innerHTML = modes.map(function (m) {
      return '<button class="mode" type="button" data-mode="' + m.k + '"><span class="em">' + m.em + '</span>' +
        '<span><b>' + esc(m.t) + '</b><span>' + esc(m.d) + '</span></span><span class="go">›</span></button>';
    }).join('');
    $('#bkNote').textContent = book.src === '자체작성'
      ? '✍️ 이 책의 대화 문장은 원문을 확인하지 못해 제목·시리즈에 맞춰 자체 작성했어요.'
      : '';
    show('book');
  }

  /* ---------------- 1단계 워밍업 ---------------- */
  var warm = null, warmNext = null;
  function buildWarm(book, next) {
    var items = [];
    var words = (book.w || []).slice(0, 3);
    var koPool = [], enPool = [];
    var bookKo = [], bookEn = [];
    function addKo(v) { if (v && bookKo.indexOf(v) < 0) bookKo.push(v); }
    function addEn(v) { if (v && bookEn.indexOf(v) < 0) bookEn.push(v); }
    (book.w || []).forEach(function (w) { addKo(w[1]); addEn(w[0]); });
    (book.s || []).forEach(function (sn) {
      (sn.g || []).forEach(function (g) { addKo(g[1]); addEn(g[0]); });
    });
    SENT_BOOKS.forEach(function (b) {
      (b.w || []).forEach(function (w) {
        if (w[1] && koPool.indexOf(w[1]) < 0) koPool.push(w[1]);
        if (w[0] && enPool.indexOf(w[0]) < 0) enPool.push(w[0]);
      });
    });
    function shuffleIn(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function pick(pools, ans, n, filter) {
      if (!Array.isArray(pools[0])) pools = [pools];
      var out = [];
      for (var pi = 0; pi < pools.length && out.length < n; pi++) {
        var cand = pools[pi].filter(function (x) {
          return x !== ans && out.indexOf(x) < 0 && (!filter || filter(x));
        });
        shuffleIn(cand);
        out = out.concat(cand.slice(0, n - out.length));
      }
      return out;
    }
    words.forEach(function (w, i) {
      var type = i % 2 === 0 ? 'meaning' : 'sound';
      var ans = type === 'meaning' ? w[1] : w[0];
      var others = type === 'meaning'
        ? pick([bookKo, koPool], ans, 2)
        : pick([bookEn, enPool], ans, 2, function (x) { return x.indexOf(' ') < 0 && Math.abs(x.length - ans.length) <= 4; });
      if (others.length < 2) others = others.concat(pick(type === 'meaning' ? [koPool] : [enPool], ans, 2 - others.length));
      var opts = [];
      [ans].concat(others).forEach(function (x) { if (x != null && x !== '' && opts.indexOf(x) < 0) opts.push(x); });
      opts = opts.slice(0, 3);   /* 보기가 같은 말로 두 번 나오지 않게 */
      for (var k = opts.length - 1; k > 0; k--) {
        var j = Math.floor(Math.random() * (k + 1)), t = opts[k]; opts[k] = opts[j]; opts[j] = t;
      }
      items.push({ type: type, word: w[0], ko: w[1], ans: ans, opts: opts, wrong: 0, done: false });
    });
    return { book: book, i: 0, items: items, right: 0, locked: false, next: next };
  }
  function renderWarm() {
    var it = warm.items[warm.i];
    if (!it) { warmFinish(); return; }
    $('#warmMeta').textContent = warm.book.t + ' · ' + (warm.i + 1) + '/' + warm.items.length;
    $('#warmFb').textContent = ''; $('#warmFb').className = 'fb';
    var sound = it.type === 'sound';
    $('#warmTag').textContent = sound ? '잘 듣고, 들린 낱말을 골라요' : '이 낱말의 뜻은?';
    var wEl = $('#warmWord');
    wEl.textContent = sound ? '🔊' : it.word;
    wEl.className = 'word' + (sound ? ' small' : '');
    $('#warmHint').textContent = sound ? '소리를 듣고 같은 낱말을 찾아요' : '뜻을 골라 보세요';
    $('#warmSpk').textContent = sound ? '🔊 다시 듣기' : '🔊 낱말 듣기';
    $('#warmSpk').onclick = function () { speak(it.word, 0.78); };
    $('#warmOpts').innerHTML = it.opts.map(function (o, i) {
      return '<button class="opt" type="button" data-opt="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + esc(o) + '</span></button>';
    }).join('');
    var btns = $('#warmOpts').querySelectorAll('.opt');
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () { answerWarm(this); };
    if (sound) setTimeout(function () { speak(it.word, 0.78); }, 380);
  }
  function answerWarm(btn) {
    if (warm.locked) return;
    var it = warm.items[warm.i];
    var ok = it.opts[+btn.getAttribute('data-opt')] === it.ans;
    if (ok) {
      warm.locked = true;
      btn.classList.add('ok');
      if (!it.wrong) warm.right++;
      it.done = true;
      $('#warmFb').className = 'fb good';
      $('#warmFb').textContent = it.type === 'sound' ? '딱 맞았어요! ' + it.word : '딱 맞았어요! ' + it.word + ' = ' + it.ko;
      speak(it.word, 0.85);
      setTimeout(function () {
        warm.locked = false;
        warm.i++;
        if (warm.i >= warm.items.length) warmFinish();
        else renderWarm();
      }, 900);
    } else {
      it.wrong++;
      btn.classList.add('no'); btn.disabled = true;
      $('#warmFb').className = 'fb bad';
      $('#warmFb').textContent = '아쉬워요, 다시 골라 봐요!';
      if (it.type === 'sound') speak(it.word, 0.72);
    }
  }
  function warmFinish() {
    var r = recOf(warm.book.id);
    r.wt = warm.items.length; r.wc = warm.right; save();
    var next = warm.next;
    if (next === 'duet') startDuet(warm.book);
    else if (next === 'rec') startRead(warm.book, 'rec', 0);
    else startRead(warm.book, 'read', firstUnread(warm.book));
  }
  function firstUnread(book) {
    var r = recOf(book.id);
    for (var i = 0; i < book.s.length; i++) if (r.sc[i] == null) return i;
    return 0;
  }
  function startMode(book, mode) {
    if (mode === 'video') { startVideo(book); return; }
    if (mode === 'duet') {
      if (book.w && book.w.length) { warm = buildWarm(book, 'duet'); renderWarm(); show('warm'); }
      else startDuet(book);
      return;
    }
    if (book.s.length && book.w && book.w.length) {
      warm = buildWarm(book, mode);
      renderWarm();
      show('warm');
      return;
    }
    if (mode === 'rec') startRead(book, 'rec', 0);
    else startRead(book, 'read', firstUnread(book));
  }

  /* ---------------- 2단계 읽기 ---------------- */
  var rd = null;
  function startRead(book, mode, idx, queue) {
    curBook = book;
    rd = {
      book: book, mode: mode || 'read', idx: idx || 0,
      queue: queue || null, qpos: 0,
      combo: 0, played: {}, finished: false,
      recs: {}, result: null, tokens: []
    };
    if (queue) { rd.idx = queue[0]; }
    S.last = book.id; save();
    show('read');
    renderRead();
  }
  function readTotal() { return rd.queue ? rd.queue.length : rd.book.s.length; }
  function readPos() { return rd.queue ? rd.qpos : rd.idx; }
  function renderRead() {
    var b = rd.book, sn = b.s[rd.idx];
    if (!sn) { finishBook(); return; }
    stopListen(); stopSpeak(); stopWave();
    $('#readCnt').textContent = readPos() + 1 + '/' + readTotal();
    $('#readBar').style.width = Math.round(readPos() / Math.max(1, readTotal()) * 100) + '%';
    rd.tokens = J.tokens(sn.e);
    $('#senText').innerHTML = rd.tokens.map(function (t, i) {
      return '<span class="w" data-w="' + i + '">' + esc(t) + '</span>';
    }).join(' ');
    $('#senText').querySelectorAll('.w').forEach(function (el) {
      el.onclick = function () {
        var w = rd.tokens[+this.getAttribute('data-w')];
        this.classList.add('tap');
        var self = this;
        setTimeout(function () { self.classList.remove('tap'); }, 400);
        speakWord(w, 0.7);
      };
    });
    $('#senKo').textContent = sn.k || '';
    $('#senKo').classList.toggle('hidden', !koOn);
    $('#btnKo').classList.toggle('on', koOn);
    $('#whoTag').classList.toggle('hidden', !(rd.mode === 'duet'));
    if (rd.mode === 'duet') {
      $('#whoPill').textContent = sn.spk === 'g' ? '제럴드 차례' : '피기 차례';
    }
    $('#resultLine').classList.add('hidden');
    $('#heardLine').classList.add('hidden');
    $('#tipLine').classList.add('hidden');
    $('#comboPill').classList.add('hidden');
    $('#btnMissed').classList.add('hidden');
    $('#btnCompare').classList.add('hidden');
    $('#btnPrev').disabled = readPos() === 0;
    var lastOne = readPos() >= readTotal() - 1;
    $('#btnNext').textContent = lastOne ? (rd.queue ? '복습 끝내기 ›' : '다 읽었어요 ›') : '다음 ›';
    setMicIdle();
    setActionForMode();
    updateLangBtn();
    if (!rd.played[rd.idx]) {
      rd.played[rd.idx] = 1;
      setTimeout(function () { if (curScreen === 'read' && rd && rd.idx === (rd.queue ? rd.queue[rd.qpos] : rd.idx)) speak(sn.e, S.rate); }, 420);
    }
  }
  var koOn = false;
  function setActionForMode() {
    var mic = $('#btnMic'), label = $('#micLabel');
    mic.classList.remove('live', 'rec');
    if (rd.mode === 'rec') {
      if (!canRecord()) {
        rd.mode = 'read';
        label.textContent = '녹음을 쓸 수 없어 직접 읽고 넘어가요';
        $('#btnSelf').classList.add('on');
        return;
      }
      label.textContent = '누르면 내 목소리를 5초 담아요';
      $('#btnSelf').classList.remove('on');
    } else {
      if (!hasSR()) {
        label.textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
        $('#btnSelf').classList.add('on');
        $('#btnCompare').classList.toggle('hidden', !canRecord());
      } else {
        label.textContent = '누르고 따라 읽어요';
      }
    }
  }
  function setMicIdle() {
    var mic = $('#btnMic');
    mic.classList.remove('live', 'rec');
    $('#micLabel').classList.remove('live');
    if (!rd) return;
    if (rd.mode === 'rec') $('#micLabel').textContent = '누르면 내 목소리를 5초 담아요';
    else if (!hasSR()) $('#micLabel').textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
    else $('#micLabel').textContent = '누르고 따라 읽어요';
  }

  function paintWords(tokens) {
    var els = $('#senText').querySelectorAll('.w');
    for (var i = 0; i < els.length; i++) {
      var t = tokens[i];
      els[i].classList.remove('ok', 'part', 'no');
      if (!t) continue;
      if (t.state === 'ok') els[i].classList.add('ok');
      else if (t.state === 'part') els[i].classList.add('part');
      else els[i].classList.add('no');
    }
  }

  function tipHtml(lines) {
    return lines.map(function (l) {
      var ipa = ipaOf(l.w);
      return (l.w ? '<b>' + esc(l.w) + '</b>' : '') +
        (ipa ? ' <span style="color:#a4957e;font-weight:800">' + esc(ipa) + '</span>' : '') +
        ' — ' + esc(l.text);
    }).join('<br>');
  }
  /* 틀린 낱말의 교정 팁: CMUdict(묵음·강세) → 규칙 기반 순서 */
  function renderTips(res) {
    var box = $('#tipLine');
    var bad = (res.tokens || []).filter(function (t) { return t.state !== 'ok'; }).slice(0, 2);
    var lines = [];
    bad.forEach(function (t) {
      var w = String(t.raw).replace(/[^A-Za-z' -]/g, '').trim();
      var ph = J.phonTips(w, PHON)[0];
      var base = J.wordTip(t.raw, t.heard);
      var text = ph ? ph.text : (base || '');
      if (text) lines.push({ w: w, text: text });
    });
    if (!lines.length) {
      /* 틀린 낱말의 '들은 말'이 없을 때: 문장 속 낱말의 음소 팁 → 일반 안내 */
      var toks = (res.tokens || []);
      for (var i = 0; i < toks.length && lines.length < 2; i++) {
        var w0 = String(toks[i].raw).replace(/[^A-Za-z' -]/g, '').trim();
        if (w0.length < 3) continue;
        var ph0 = J.phonTips(w0, PHON)[0];
        if (ph0) lines.push({ w: w0, text: ph0.text });
      }
      if (!lines.length) lines.push({ w: '', text: '천천히 한 번 더 또박또박 읽어 볼까요?' });
    }
    box.classList.remove('hidden');
    box.innerHTML = tipHtml(lines);
    lines.forEach(function (l) {
      if (ipaOf(l.w)) return;
      dictLookup(l.w).then(function (entry) {
        if (!entry || !entry.ipa || curScreen !== 'read') return;
        box.innerHTML = tipHtml(lines);
      }).catch(function () {});
    });
  }

  function updateLangBtn() {
    var b = $('#btnLang');
    if (!b) return;
    b.textContent = S.lang === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US';
  }

  function handleResult(alts, seconds) {
    var sn = rd.book.s[rd.idx];
    var res = J.score(sn.e, alts, seconds);
    rd.result = res;
    paintWords(res.tokens);
    var sig = res.grade === 'green' ? '🟢' : res.grade === 'yellow' ? '🟡' : '🔴';
    var txt = res.grade === 'green' ? '완벽해요!' : res.grade === 'yellow' ? '좋아요!' : '한 번 더!';
    $('#signal').textContent = sig;
    $('#signalText').textContent = txt;
    $('#resultLine').classList.remove('hidden');
    if (res.grade !== 'red') {
      rd.combo++;
      if (rd.combo > (P().comboBest || 0)) { P().comboBest = rd.combo; save(); }
      if (rd.combo >= 2) {
        $('#comboPill').classList.remove('hidden');
        $('#comboPill').textContent = '🔥 ' + rd.combo + ' 연속';
      }
    } else {
      rd.combo = 0;
      $('#comboPill').classList.add('hidden');
    }
    if (res.heard) {
      $('#heardLine').classList.remove('hidden');
      $('#heardLine').textContent = '들은 말: ' + res.heard;
    }
    renderTips(res);
    if (res.tokens.some(function (t) { return t.state !== 'ok'; })) $('#btnMissed').classList.remove('hidden');

    var r = recOf(rd.book.id);
    var prev = r.sc[rd.idx];
    if (prev == null || res.acc > prev) r.sc[rd.idx] = res.acc;
    var rank = { green: 3, yellow: 2, red: 1 };
    if (!r.st[rd.idx] || rank[res.grade] > rank[r.st[rd.idx]]) r.st[rd.idx] = res.grade;
    r.comp[rd.idx] = res.completeness;
    if (res.fluency != null) r.flu[rd.idx] = res.fluency;
    save();
  }

  function micAction() {
    if (!rd) return;
    if (rd.mode === 'rec') {
      if (!canRecord()) { toast('이 브라우저는 녹음을 지원하지 않아요'); return; }
      $('#btnMic').classList.add('rec');
      $('#micLabel').classList.add('live');
      $('#micLabel').textContent = '녹음 중… 5초 동안 읽어 보세요';
      startWave('wave', function () { $('#micLabel').textContent = '조금만 더 크게 말해보자! 🔊'; });
      recordStart(5000, function (url) {
        stopWave();
        $('#btnMic').classList.remove('rec');
        $('#micLabel').classList.remove('live');
        rd.recs[rd.idx] = url;
        storeRec(rd.book.id, rd.idx, url);
        $('#micLabel').textContent = '녹음 완료! ▶ 로 들어 보세요';
        $('#btnCompare').classList.remove('hidden');
        $('#resultLine').classList.remove('hidden');
        $('#signal').textContent = '🎙';
        $('#signalText').textContent = '내 목소리를 담았어요';
        var r = recOf(rd.book.id);
        if (r.sc[rd.idx] == null) r.sc[rd.idx] = 0.75;
        if (!r.st[rd.idx]) r.st[rd.idx] = 'yellow';
        r.comp[rd.idx] = 1;
        r.mode = 'rec';
        r.recN = Object.keys(rd.recs).length;
        save();
        playUrl(url);
      }, function (why) {
        stopWave();
        rd.mode = 'read';
        setMicIdle();
        toast(why === 'denied' ? '마이크를 쓸 수 없어요. 직접 읽고 넘어가요.' : '녹음을 시작하지 못했어요');
        $('#btnSelf').classList.add('on');
      });
      return;
    }
    if (listening) { stopListen(); setMicIdle(); return; }
    $('#btnMic').classList.add('live');
    $('#micLabel').classList.add('live');
    $('#micLabel').textContent = '잘 듣고 있어요… 크게 읽어 봐요!';
    startWave('wave', function () { $('#micLabel').textContent = '조금만 더 크게 말해보자! 🔊'; });
    listen({
      onState: function (s) { if (s === 'listening') $('#micLabel').textContent = '잘 듣고 있어요… 크게 읽어 봐요!'; },
      onResult: function (alts, seconds) {
        stopWave();
        $('#btnMic').classList.remove('live');
        $('#micLabel').classList.remove('live');
        setMicIdle();
        if (alts && alts.length) handleResult(alts, seconds);
        else { $('#resultLine').classList.remove('hidden'); $('#signal').textContent = '🔴'; $('#signalText').textContent = '잘 못 들었어요. 다시!'; }
      },
      onFail: function (why) {
        stopWave();
        $('#btnMic').classList.remove('live');
        setMicIdle();
        $('#btnSelf').classList.add('on');
        $('#btnCompare').classList.toggle('hidden', !canRecord());
        if (why === 'denied') toast('마이크를 쓸 수 없어요. 직접 읽고 넘어가요.');
        else if (why === 'no-speech') { $('#resultLine').classList.remove('hidden'); $('#signal').textContent = '🔴'; $('#signalText').textContent = '소리가 안 들렸어요. 다시!'; }
        else if (why === 'timeout') { $('#resultLine').classList.remove('hidden'); $('#signal').textContent = '🔴'; $('#signalText').textContent = '다시 한 번 읽어 볼까요?'; }
        else toast('목소리를 알아듣지 못했어요. 직접 읽고 넘어가요.');
      }
    });
  }

  function selfMark() {
    var r = recOf(rd.book.id);
    if (r.sc[rd.idx] == null) r.sc[rd.idx] = 0.7;
    if (!r.st[rd.idx]) r.st[rd.idx] = 'yellow';
    r.comp[rd.idx] = 1;
    save();
    $('#resultLine').classList.remove('hidden');
    $('#signal').textContent = '🟡';
    $('#signalText').textContent = '스스로 읽었어요!';
    var els = $('#senText').querySelectorAll('.w');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('no');
  }

  function playUrl(url) {
    if (!url) return null;
    try { var a = trackAudio(new Audio(url)); a.play(); return a; } catch (e) { return null; }
  }
  function comparePlay() {
    var mine = rd && rd.recs[rd.idx];
    var sn = rd && rd.book.s[rd.idx];
    if (!sn) return;
    if (!mine) { speak(sn.e, 0.7); return; }
    var a = playUrl(mine);
    var after = function () { speak(sn.e, S.rate); };
    if (a) a.onended = after; else after();
  }

  /* ---------------- 오디오북 저장(세션) ---------------- */
  var recStore = {};
  function storeRec(bookId, idx, url) {
    if (!recStore[bookId]) recStore[bookId] = {};
    recStore[bookId][idx] = url;
  }
  function playBookRecs(book) {
    var map = recStore[book.id] || {};
    var idxs = Object.keys(map).map(Number).sort(function (a, b) { return a - b; });
    if (!idxs.length) { toast('아직 담은 목소리가 없어요'); return; }
    var i = 0;
    function next() {
      if (i >= idxs.length) { toast('내가 더빙한 책 끝! 🎧'); return; }
      var a = playUrl(map[idxs[i]]);
      i++;
      if (a) a.onended = next; else next();
    }
    toast('내가 더빙한 책을 들려줄게요 🎧');
    next();
  }

  function nextSentence() {
    stopListen(); stopSpeak();
    if (rd.queue) {
      if (rd.qpos >= rd.queue.length - 1) { var bq = rd.book; rd.queue = null; showReport(bq); return; }
      rd.qpos++; rd.idx = rd.queue[rd.qpos];
      renderRead(); return;
    }
    if (rd.idx >= rd.book.s.length - 1) { finishBook(); return; }
    rd.idx++; renderRead();
  }
  function prevSentence() {
    stopListen(); stopSpeak();
    if (rd.queue) { if (rd.qpos === 0) return; rd.qpos--; rd.idx = rd.queue[rd.qpos]; }
    else { if (rd.idx === 0) return; rd.idx--; }
    renderRead();
  }

  /* ---------------- 역할 더빙 ---------------- */
  var duet = null;
  function startDuet(book) {
    curBook = book;
    duet = { book: book, idx: 0, child: 'p', busy: false, combo: 0, played: {} };
    S.last = book.id; save();
    show('duet');
    renderDuet();
    stepDuet();
  }
  function renderDuet() {
    var b = duet.book;
    $('#duetCnt').textContent = (duet.idx + 1) + '/' + b.s.length;
    $('#duetBar').style.width = Math.round(duet.idx / Math.max(1, b.s.length) * 100) + '%';
    $('#duetResult').classList.add('hidden');   /* 앞 문장의 신호등이 남지 않게 */
    $('#duetLines').innerHTML = b.s.slice(0, 12).map(function (sn, i) {
      var me = sn.spk === duet.child;
      return '<div class="line' + (me ? ' me' : '') + (i === duet.idx ? ' on' : '') + '">' +
        '<div class="who">' + (me ? CHARS[S.char || 'uni'].av : '🐘') + '</div>' +
        '<div class="txt">' + esc(sn.e) + (koOn ? '<span class="ko">' + esc(sn.k) + '</span>' : '') + '</div>' +
        '</div>';
    }).join('');
    var sn = b.s[duet.idx];
    var mine = sn && sn.spk === duet.child;
    $('#duetLabel').textContent = mine ? '네 차례! 마이크를 눌러요' : '제럴드가 말해요…';
    $('#duetMic').classList.toggle('hidden', !mine);
    $('#btnSwap').textContent = duet.child === 'p' ? '🔄 제럴드 역으로' : '🔄 피기 역으로';
  }
  function stepDuet() {
    var b = duet.book;
    if (duet.idx >= b.s.length) { complete(duet.book); return; }
    var sn = b.s[duet.idx];
    if (sn.spk !== duet.child) {
      duet.busy = true;
      speak(sn.e, S.rate, function () {
        duet.busy = false;
        duet.idx++;
        if (duet.idx >= b.s.length) { complete(duet.book); return; }
        renderDuet();
        stepDuet();
      });
    } else {
      renderDuet();
    }
  }
  function duetMic() {
    if (!duet) return;
    var sn = duet.book.s[duet.idx];
    if (!sn || sn.spk !== duet.child) return;
    if (!hasSR()) {
      $('#duetLabel').textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
      $('#duetResult').classList.remove('hidden');
      $('#duetSignal').textContent = '🟡';
      $('#duetText').textContent = '직접 읽고 다음을 눌러요';
      return;
    }
    $('#duetMic').classList.add('live');
    $('#duetLabel').textContent = '잘 듣고 있어요…';
    startWave('wave2', function () { $('#duetLabel').textContent = '조금만 더 크게 말해보자! 🔊'; });
    listen({
      onState: function () {},
      onResult: function (alts, seconds) {
        stopWave();
        $('#duetMic').classList.remove('live');
        var res = J.score(sn.e, alts, seconds);
        var sig = res.grade === 'green' ? '🟢' : res.grade === 'yellow' ? '🟡' : '🔴';
        $('#duetResult').classList.remove('hidden');
        $('#duetSignal').textContent = sig;
        $('#duetText').textContent = res.grade === 'green' ? '완벽해요!' : res.grade === 'yellow' ? '좋아요!' : '한 번 더!';
        var r = recOf(duet.book.id);
        r.sc[duet.idx] = Math.max(r.sc[duet.idx] || 0, res.acc);
        r.st[duet.idx] = r.st[duet.idx] || res.grade;
        save();
        $('#duetLabel').textContent = '다음을 누르면 제럴드가 대답해요';
      },
      onFail: function (why) {
        stopWave();
        $('#duetMic').classList.remove('live');
        $('#duetLabel').textContent = why === 'denied' ? '마이크를 쓸 수 없어요. 직접 읽고 다음!' : '다시 한 번 읽어 볼까요?';
        $('#duetResult').classList.remove('hidden');
        $('#duetSignal').textContent = '🟡';
        $('#duetText').textContent = '직접 읽고 다음을 눌러도 돼요';
      }
    });
  }
  function duetNext() {
    if (!duet) return;
    stopListen(); stopSpeak();
    duet.idx++;
    if (duet.idx >= duet.book.s.length) { complete(duet.book); return; }
    renderDuet();
    stepDuet();
  }

  /* ---------------- 영상 따라 말하기 ---------------- */
  var vid = null;
  function startVideo(book) {
    curBook = book;
    vid = { book: book, recUrl: null };
    $('#videoTitle').textContent = book.t;
    $('#videoFb').textContent = '';
    var yt = $('#ytOpen');
    if (yt) yt.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(book.v);
    $('#videoFrame').innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(book.v) +
      '?rel=0&playsinline=1&modestbranding=1" title="' + esc(book.t) +
      '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    show('video');
  }
  function videoDone() {
    complete(vid.book);
  }

  /* ---------------- 완료·리포트 ---------------- */
  function finishBook() {
    if (!rd || rd.finished) return;
    rd.finished = true;
    complete(rd.book);
  }
  function complete(book) {
    var r = recOf(book.id);
    r.done = true;
    r.at = today();
    save();
    awardAndReport(book);
  }
  function awardAndReport(book) {
    var p = P();
    var first = !p.stickers[book.id];
    if (first) {
      p.stickers[book.id] = { e: stickerFor(book), at: today(), t: book.t };
      p.goal.date = today(); p.goal.done = true;
      if (p.streak.last !== today()) {
        p.streak.n = p.streak.last === yesterday() ? (p.streak.n || 0) + 1 : 1;
        p.streak.last = today();
      }
      save();
    }
    showReport(book);
    if (first) toast('🎉 새 스티커를 받았어요!');
  }
  function showReport(book) {
    var r = recOf(book.id);
    var p = P();
    var st = p.stickers[book.id];
    $('#rSticker').textContent = st ? st.e : stickerFor(book);
    $('#rTitle').textContent = '책을 다 읽었어요!';
    $('#rBook').textContent = book.t + ' · ' + brandOf(book).short + ' ' + book.l;

    var g = 0, y = 0, red = 0, accSum = 0, compSum = 0, fluSum = 0, n = 0, misses = [];
    for (var i = 0; i < book.s.length; i++) {
      var s = r.st[i];
      if (s === 'green') g++;
      else if (s === 'yellow') y++;
      else if (s === 'red') { red++; misses.push(i); }
      else if (r.sc[i] != null) { y++; }
      if (r.sc[i] != null) { accSum += r.sc[i]; n++; }
      if (r.comp[i] != null) compSum += r.comp[i];
      if (r.flu[i] != null) fluSum += r.flu[i];
    }
    var lights = $('#rLights');
    if (book.s.length) {
      lights.classList.remove('hidden');
      lights.innerHTML =
        '<span class="light g"><i></i>' + g + '</span>' +
        '<span class="light y"><i></i>' + y + '</span>' +
        '<span class="light r"><i></i>' + red + '</span>';
    } else {
      lights.classList.add('hidden');
    }

    var dims = $('#rDims');
    if (r.mode === 'rec' && book.s.length) {
      var recN = Math.min(+r.recN || 0, book.s.length);
      dims.classList.remove('hidden');
      dims.innerHTML =
        dim(Math.round(recN / book.s.length * 100), '🎙', '녹음') +
        dim(Math.round(compSum / Math.max(1, n) * 100), '🧩', '완성도');
    } else if (n) {
      var acc = Math.round(accSum / n * 100);
      var comp = Math.round(compSum / n * 100);
      var flu = fluSum ? Math.round(fluSum / n * 100) : null;
      dims.classList.remove('hidden');
      dims.innerHTML =
        dim(acc, '🎯', '정확성') +
        dim(comp, '🧩', '완성도') +
        (flu == null ? '' : dim(flu, '💨', '유창성'));
    } else {
      dims.classList.add('hidden');
    }

    if (misses.length) {
      $('#rMissWrap').classList.remove('hidden');
      $('#rMiss').innerHTML = misses.slice(0, 5).map(function (i) {
        return '<div class="mi"><span class="no">' + (i + 1) + '</span><span>' + esc(book.s[i].e) + '</span></div>';
      }).join('');
      $('#btnReview').classList.remove('hidden');
    } else {
      $('#rMissWrap').classList.add('hidden');
      $('#btnReview').classList.add('hidden');
    }
    var hasRecs = recStore[book.id] && Object.keys(recStore[book.id]).length;
    $('#btnAlbum').classList.toggle('hidden', !hasRecs);
    reportBook = book;
    show('report');
  }
  function dim(val, em, name) {
    return '<div class="dim"><span class="ico">' + em + '</span><span class="nm">' + name + '</span>' +
      '<span class="bar"><i style="width:' + val + '%"></i></span><span class="val">' + val + '%</span></div>';
  }
  var reportBook = null;

  /* ---------------- 스티커 도감 ---------------- */
  function renderAlbum() {
    var p = P();
    var ids = Object.keys(p.stickers || {});
    $('#albumMeta').textContent = ids.length + ' / ' + BOOKS.length + '권';
    $('#albumEmpty').classList.toggle('hidden', ids.length > 0);
    var sorted = ids.slice().sort(function (a, b) {
      return (p.stickers[b].at || '').localeCompare(p.stickers[a].at || '');
    });
    var cells = sorted.map(function (id) {
      var s = p.stickers[id];
      return '<div class="cell"><div class="e">' + esc(s.e) + '</div><span class="t">' + esc(s.t || id) + '</span></div>';
    });
    var target = Math.max(9, cells.length);
    while (cells.length < target) {
      cells.push('<div class="cell lock"><div class="e">❔</div><span class="t">다음 책에서</span></div>');
    }
    $('#albumGrid').innerHTML = cells.join('');
  }

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    $('#charBtns').querySelectorAll('.charbtn').forEach(function (b) {
      b.onclick = function () {
        S.char = this.getAttribute('data-char'); save();
        renderHome(); show('home');
        toast(CHARS[S.char].nm + '야, 반가워!');
      };
    });
    $('#btnSwitch').onclick = function () {
      $('#charBtns').querySelectorAll('.charbtn').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-char') === S.char);
      });
      show('char');
    };
    $('#btnLib').onclick = function () { renderLib(); show('lib'); };
    $('#btnStickers').onclick = function () { renderAlbum(); show('stickers'); };

    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-back],[data-brand],[data-level],[data-sent],[data-more],[data-open],[data-mode]') : null;
      if (!t) return;
      if (t.hasAttribute('data-back')) {
        var to = t.getAttribute('data-back');
        if (to === 'home') renderHome();
        if (to === 'lib') renderLib();
        show(to);
        return;
      }
      if (t.hasAttribute('data-brand')) { libState.brand = t.getAttribute('data-brand'); libState.level = 'all'; libState.limit = 40; renderLib(); return; }
      if (t.hasAttribute('data-level')) { libState.level = t.getAttribute('data-level'); libState.limit = 40; renderLib(); return; }
      if (t.hasAttribute('data-sent')) { libState.sentOnly = !libState.sentOnly; libState.level = 'all'; libState.limit = 40; renderLib(); return; }
      if (t.hasAttribute('data-more')) { libState.limit += 40; renderLib(); return; }
      if (t.hasAttribute('data-open')) { openBook(byId[t.getAttribute('data-open')]); return; }
      if (t.hasAttribute('data-mode')) { startMode(curBook, t.getAttribute('data-mode')); return; }
    });

    /* 워밍업 */
    $('#warmBack').onclick = function () { renderHome(); show('home'); };
    $('#warmSkip').onclick = function () {
      var b = curBook;
      if (warm && warm.next === 'duet') startDuet(b);
      else if (warm && warm.next === 'rec') startRead(b, 'rec', 0);
      else startRead(b, 'read', firstUnread(b));
    };

    /* 읽기 */
    $('#readBack').onclick = function () { stopListen(); stopSpeak(); renderHome(); show('home'); };
    $('#btnListen').onclick = function () { if (rd) speak(rd.book.s[rd.idx].e, S.rate); };
    $('#btnRate').onclick = function () {
      S.rate = S.rate === 1 ? 0.75 : 1;
      this.textContent = S.rate === 1 ? '1.0x' : '0.75x';
      this.classList.toggle('on', S.rate === 0.75);
      save();
      if (rd) speak(rd.book.s[rd.idx].e, S.rate);
    };
    $('#btnKo').onclick = function () {
      koOn = !koOn;
      $('#senKo').classList.toggle('hidden', !koOn);
      this.classList.toggle('on', koOn);
    };
    $('#btnLang').onclick = function () {
      S.lang = S.lang === 'en-GB' ? 'en-US' : 'en-GB';
      save(); updateLangBtn();
      toast(S.lang === 'en-GB' ? '영국 발음으로 들려줄게요 🇬🇧' : '미국 발음으로 들려줄게요 🇺🇸');
      if (rd) speak(rd.book.s[rd.idx].e, S.rate);
      if (duet && duet.book.s[duet.idx]) speak(duet.book.s[duet.idx].e, S.rate);
    };
    $('#btnYt').onclick = function () {
      if (!rd) return;
      var url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(rd.book.v);
      try { window.open(url, '_blank', 'noopener'); } catch (e) { try { location.href = url; } catch (e2) {} }
      toast('원어민 영상으로 억양을 들어 봐요 🎬');
    };
    $('#btnMic').onclick = micAction;
    $('#btnSelf').onclick = selfMark;
    $('#btnCompare').onclick = comparePlay;
    $('#btnMissed').onclick = function () {
      if (!rd || !rd.result) return;
      var words = rd.result.tokens.filter(function (t) { return t.state !== 'ok'; }).map(function (t) { return t.raw; });
      if (words.length) speakWords(words, 0.7);
    };
    $('#btnNext').onclick = nextSentence;
    $('#btnPrev').onclick = prevSentence;

    /* 더빙 */
    $('#duetBack').onclick = function () { stopListen(); stopSpeak(); renderHome(); show('home'); };
    $('#duetMic').onclick = duetMic;
    $('#duetNext').onclick = duetNext;
    $('#btnSwap').onclick = function () {
      if (!duet) return;
      duet.child = duet.child === 'p' ? 'g' : 'p';
      duet.idx = 0; duet.combo = 0;
      toast(duet.child === 'p' ? '이번엔 피기 역!' : '이번엔 제럴드 역!');
      renderDuet(); stepDuet();
    };

    /* 영상 */
    $('#videoBack').onclick = function () { renderHome(); show('home'); };
    $('#videoDone').onclick = videoDone;
    $('#videoMic').onclick = function () {
      if (!canRecord()) { $('#videoFb').className = 'fb bad'; $('#videoFb').textContent = '이 브라우저는 녹음을 지원하지 않아요'; return; }
      recordStart(8000, function (url) {
        vid.recUrl = url;
        $('#videoFb').className = 'fb good';
        $('#videoFb').textContent = '내 목소리를 담았어요';
        storeRec(vid.book.id, 0, url);
        $('#btnAlbum').classList.remove('hidden');
        playUrl(url);
      }, function () { $('#videoFb').className = 'fb bad'; $('#videoFb').textContent = '마이크를 쓸 수 없어요'; });
    };

    /* 리포트 */
    $('#btnReview').onclick = function () {
      var b = reportBook || curBook;
      var r = recOf(b.id);
      var q = [];
      for (var i = 0; i < b.s.length; i++) if (r.st[i] === 'red' || (r.sc[i] != null && r.sc[i] < 0.85)) q.push(i);
      if (!q.length) { toast('복습할 문장이 없어요'); return; }
      startRead(b, 'read', q[0], q);
    };
    $('#btnNextBook').onclick = function () {
      var b = reportBook || curBook;
      var i = BOOKS.indexOf(b);
      var next = null;
      for (var k = i + 1; k < BOOKS.length; k++) {
        if (!P().books[BOOKS[k].id] || !P().books[BOOKS[k].id].done) { next = BOOKS[k]; break; }
      }
      if (!next) { for (var j = 0; j < i; j++) if (!P().books[BOOKS[j].id] || !P().books[BOOKS[j].id].done) { next = BOOKS[j]; break; } }
      if (next) openBook(next);
      else { renderHome(); show('home'); }
    };
    $('#btnAlbum').onclick = function () { playBookRecs(reportBook || curBook); };
    $('#btnHome').onclick = function () { renderHome(); show('home'); };

    if (window.speechSynthesis) {
      loadVoices();
      try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stopListen(); stopSpeak(); recordStop(); stopWave(); }
    });
    window.addEventListener('pagehide', function () { stopListen(); stopSpeak(); recordStop(); stopWave(); });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); } catch (e) {}
  }

  var inited = false;
  function init() {
    if (inited) return;
    inited = true;
    bind();
    registerSW();
    $('#btnRate').textContent = S.rate === 1 ? '1.0x' : '0.75x';
    $('#btnRate').classList.toggle('on', S.rate === 0.75);
    updateLangBtn();
    $('#charBtns').querySelectorAll('.charbtn').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-char') === S.char);
    });
    if (!S.char) { show('char'); return; }
    renderHome();
    show('home');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트용 노출 */
  window.RP_APP = { state: function () { return S; }, openBook: openBook, startRead: startRead, judge: J, dict: dictLookup, phon: PHON };
})();

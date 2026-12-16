/* 저절로 교재 놀이터 — 쏠뷰(SolveU) 공개 교재 자료(음원·단어·음가)로 만든 학습 화면
   · 교재(권) → 단원(Unit) → [이북 · 음원 · 카드 · 워크북] 순서로 이어서 씁니다. */
(function () {
  'use strict';

  var D = window.SV_DATA;
  var BOOKS = D.books;
  var BY = {};
  BOOKS.forEach(function (b) { BY[b.code] = b; });

  /* 페이지 자료가 없는 단원(알파벳 등)은 단어로 한 쪽을 만들어 둔다 */
  BOOKS.forEach(function (b) {
    b.units.forEach(function (u) {
      if (!u.pages || !u.pages.length) {
        u.pages = [{ p: 1, label: '단어', labelKo: '단어 익히기', audio: null,
          words: u.words || [], sents: u.sents || [], wt: [], st: [], se: [] }];
      }
    });
  });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 한글 표기가 '발음'인 교재(파닉스)와 '뜻'인 교재를 구분 — 화면 문구를 데이터에 맞춘다 */
  function isPron(b) { return !!(b && b.mode === 'pron'); }
  function koWord(b) { return isPron(b) ? '발음' : '뜻'; }

  /* ───────── 저장 ───────── */
  var K_PROG = 'sv.v1.prog', K_LAST = 'sv.v1.last', K_RATE = 'sv.v1.rate';
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var PROG = load(K_PROG, {});           // {code:{n:{done,stars,page,ts}}}
  var LAST = load(K_LAST, null);         // {code,n,tab}
  var RATE = load(K_RATE, 1);

  function uProg(code, n) {
    PROG[code] = PROG[code] || {};
    return PROG[code][n] || (PROG[code][n] = { done: false, stars: 0, page: 0, ts: 0 });
  }
  function touch(code, n, patch) {
    var p = uProg(code, n);
    Object.keys(patch || {}).forEach(function (k) { p[k] = patch[k]; });
    p.ts = Date.now();
    save(K_PROG, PROG);
    LAST = { code: code, n: n, tab: lastTab };
    save(K_LAST, LAST);
  }
  function bookDone(code) {
    var b = BY[code], c = 0;
    (PROG[code] || {});
    b.units.forEach(function (u) { if ((PROG[code] || {})[u.n] && PROG[code][u.n].done) c++; });
    return c;
  }

  /* ───────── 소리 ───────── */
  var AU = document.createElement('audio');
  AU.preload = 'metadata';
  AU.setAttribute('playsinline', '');
  AU.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0';
  if (document.body) document.body.appendChild(AU);
  else document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(AU); });
  var A = { src: null, rate: RATE, stopAt: null, tick: null, endCb: null };

  AU.addEventListener('timeupdate', function () {
    var t = AU.currentTime;
    if (A.tick) A.tick(t);
    if (A.stopAt != null && t >= A.stopAt) {
      A.stopAt = null; A.tick = null;
      var cb = A.endCb; A.endCb = null;
      AU.pause();
      if (cb) cb();
    }
  });
  AU.addEventListener('ended', function () {
    var cb = A.endCb; A.endCb = null; A.tick = null; A.stopAt = null;
    if (cb) cb();
  });
  AU.addEventListener('error', function () { A.endCb = null; A.tick = null; A.stopAt = null; });

  function play(o) {
    o = o || {};
    if (!o.src) return;
    A.rate = (o.rate != null ? o.rate : A.rate) || 1;
    A.tick = o.tick || null;
    A.stopAt = (o.stopAt != null ? o.stopAt : null);
    A.endCb = o.endCb || null;
    var start = o.start || 0;
    var go = function () {
      try { AU.currentTime = start; } catch (e) {}
      AU.playbackRate = A.rate;
      var p = AU.play();
      if (p && p.catch) p.catch(function () {});
    };
    if (A.src !== o.src) {
      A.src = o.src; AU.src = o.src; AU.load();
      AU.addEventListener('loadedmetadata', go, { once: true });
    } else {
      go();
    }
  }
  function stopAudio() { try { AU.pause(); } catch (e) {} A.stopAt = null; A.endCb = null; A.tick = null; playing = null; }

  var SPEAK_OK = ('speechSynthesis' in window);
  function speak(text, rate) {
    if (!SPEAK_OK) return false;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = (rate || 1) * 0.92;
      var v = speechSynthesis.getVoices().filter(function (x) { return /^en(-|_)/i.test(x.lang); })[0];
      if (v) u.voice = v;
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  /* 단어별 음원 구간(교재 음원의 단어 타임코드 이용, 글자별 음원 파일 w.a 포함) */
  function wordAudioMap(unit) {
    var map = {};
    unit.pages.forEach(function (p) {
      if (!p.words || !p.words.length) return;
      var wt = p.wt || [];
      p.words.forEach(function (w, i) {
        var key = w.w.toLowerCase();
        if (map[key]) return;
        if (w.a) {
          // 글자 하나에 전용 MP3가 있는 경우(ph1 Unit 1 알파벳 음가 등)
          map[key] = { src: w.a, start: 0, stop: null, m: w.m };
          return;
        }
        if (!p.audio) return;
        if (wt.length && wt[i] != null) {
          var s = wt[i];
          var e = (wt[i + 1] != null ? wt[i + 1] - 0.12 : (s + 2.6));
          map[key] = { src: p.audio, start: s, stop: e, m: w.m };
        } else {
          map[key] = { src: p.audio, start: 0, stop: null, m: w.m, whole: true };
        }
      });
    });
    return map;
  }

  /* 알파벳 한 글자 음가 MP3 찾기 (ph1 Unit 1의 words[].a) — 음가 카드에서도 파일로 재생 */
  var LETTER_AUDIO = null;
  function letterAudioMap() {
    if (LETTER_AUDIO) return LETTER_AUDIO;
    LETTER_AUDIO = {};
    var u1 = BY.ph1 ? BY.ph1.units.filter(function (x) { return x.n === 1; })[0] : null;
    if (u1) (u1.words || []).forEach(function (w) {
      if (w.a) LETTER_AUDIO[String(w.w).toLowerCase()] = { src: w.a, start: 0, stop: null };
    });
    return LETTER_AUDIO;
  }

  function playWord(unit, w, map, rate) {
    var a = (map || wordAudioMap(unit))[String(w).toLowerCase()];
    if (a && !a.whole) { play({ src: a.src, start: a.start, stopAt: a.stop, rate: rate }); return true; }
    var said = speak(w, rate);
    if (a && !said) { play({ src: a.src, start: 0, rate: rate }); return true; }
    return said || !!a;
  }

  /* ───────── 라우터 ───────── */
  var VIEW = { name: 'home' };
  var lastTab = 'ebook';
  var quizCache = {};

  function go(hash) {
    if (location.hash === '#' + hash) route(); else location.hash = hash;
  }

  function route() {
    var h = (location.hash || '').replace(/^#/, '') || '/home';
    var p = h.split('/').filter(Boolean);
    stopAudio();
    A.tick = null;
    if (p[0] === 'b' && p[1] && BY[p[1]]) {
      var code = p[1];
      if (p[2] === 'u' && p[3]) {
        VIEW = { name: 'unit', code: code, n: +p[3], tab: p[4] || 'ebook' };
      } else {
        VIEW = { name: 'book', code: code };
      }
    } else if (p[0] === 'all') {
      VIEW = { name: 'all', kind: p[1] || 'audio', code: p[2] || BOOKS[0].code, n: p[3] ? +p[3] : null };
    } else if (p[0] === 'record') {
      VIEW = { name: 'record' };
    } else {
      VIEW = { name: 'home' };
    }
    render();
    window.scrollTo(0, 0);
  }

  /* ───────── 헤더 · 하단 탭 ───────── */
  function setHead(icon, title, sub, back) {
    $('#hdIco').textContent = icon || '📚';
    $('#hdTitle').textContent = title || '저절로 교재 놀이터';
    $('#hdSub').textContent = sub || '쏠뷰 교재로 듣고 읽고 풀어요';
    $('#hdBack').style.display = back ? 'grid' : 'none';
  }
  function setNav(k) {
    $$('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.nav === k); });
  }
  $('#hdBack').addEventListener('click', function () {
    if (VIEW.name === 'unit') go('/b/' + VIEW.code);
    else if (VIEW.name === 'book') go('/home');
    else go('/home');
  });
  $$('.tabbar button').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.dataset.nav;
      if (v === 'home') go('/home');
      else if (v === 'record') go('/record');
      else go('/all/' + v);
    });
  });

  /* ───────── 렌더 ───────── */
  var main = $('#main');
  function render() {
    if (VIEW.name === 'home') return renderHome();
    if (VIEW.name === 'book') return renderBook();
    if (VIEW.name === 'unit') return renderUnit();
    if (VIEW.name === 'all') return renderAll();
    if (VIEW.name === 'record') return renderRecord();
  }

  function pct(code) {
    var b = BY[code];
    return Math.round(bookDone(code) / b.units.length * 100);
  }

  function renderHome() {
    setHead('📚', '저절로 교재 놀이터', '쏠뷰 교재로 듣고 읽고 풀어요', false);
    setNav('home');

    var last = LAST && BY[LAST.code] ? LAST : null;
    var nextTxt, nextHref, nextSub;
    if (last) {
      var lu = BY[last.code].units.filter(function (u) { return u.n === last.n; })[0];
      nextTxt = BY[last.code].short + ' · Unit ' + last.n;
      nextSub = lu ? lu.title : '';
      nextHref = '#/b/' + last.code + '/u/' + last.n + '/' + (last.tab || 'ebook');
    } else {
      nextTxt = '파닉스 1 · Unit 1';
      nextSub = '알파벳 소리부터 시작해요';
      nextHref = '#/b/ph1/u/1/ebook';
    }

    var html = '';
    html += '<a class="resume pop" href="' + nextHref + '">' +
      '<span class="lbl">이어서 하기</span>' +
      '<span class="t">' + esc(nextTxt) + '</span>' +
      '<span class="s">' + esc(nextSub) + '</span>' +
      '<span class="cta">▶ 계속하기</span>' +
      '</a>';

    html += '<div class="sec-t"><span class="em">📗</span>교재 고르기</div>';
    BOOKS.forEach(function (b) {
      var done = bookDone(b.code), total = b.units.length, pc = pct(b.code);
      html += '<a class="book pop" href="#/b/' + b.code + '" style="--c1:' + b.tint + ';--c2:' + b.tint2 + ';--ink:' + b.ink + '">' +
        '<div class="ico">' + b.icon + '</div>' +
        '<div class="mid">' +
        '<h2>' + esc(b.title) + '</h2>' +
        '<div class="bar"><i style="width:' + pc + '%"></i></div>' +
        '</div>' +
        '<div class="cnt">' + done + '/' + total + '</div>' +
        '<div class="arrow">›</div>' +
        '</a>';
    });

    html += '<div class="foot">쏠뷰 교재 자료 · 가정 학습용</div>';

    main.innerHTML = html;
  }

  function renderBook() {
    var b = BY[VIEW.code];
    setHead(b.icon, b.short, b.level + ' · ' + b.units.length + '단원', true);
    setNav('');
    var done = bookDone(b.code), pc = pct(b.code);

    var html = '<section class="bhead pop" style="--c1:' + b.tint + ';--c2:' + b.tint2 + ';--ink:' + b.ink + '">' +
      '<div class="row"><span class="ic">' + b.icon + '</span><h2>' + esc(b.title) + '</h2>' +
      '<span class="n">' + done + '/' + b.units.length + '</span></div>' +
      '<div class="bar"><i style="width:' + pc + '%"></i></div>' +
      '</section>';

    b.units.forEach(function (u) {
      var p = (PROG[b.code] || {})[u.n] || {};
      var rng = unitPageRange(u);
      html += '<div class="unit" data-unit="' + u.n + '" style="--c1:' + b.tint + ';--c2:' + b.tint2 + ';--ink:' + b.ink + '">' +
        '<div class="n">' + u.n + '</div>' +
        '<div class="t"><span class="tt">' + esc(u.title) + '</span>' +
        (rng ? '<span class="tr">' + esc(rng) + '</span>' : '') + '</div>' +
        (p.done ? '<span class="st">✓</span>' : '<span class="st todo">›</span>') +
        '</div>';
    });

    if (hasRes(b)) {
      var allRes = b.res.filter(function (x) { return !x.u; });
      var perUnit = b.res.filter(function (x) { return !!x.u; }).length;
      html += '<details class="resbox"><summary>📄 원본 PDF 자료 ' + b.res.length + '개</summary>' +
        '<div class="res-intro">단원별 PDF ' + perUnit + '개는 각 단원의 <b>📄 원본 자료</b>에서 볼 수 있어요.</div>';
      allRes.forEach(function (it) { html += resRow(b, it); });
      html += '</details>';
    }

    main.innerHTML = html;
    $$('.unit', main).forEach(function (el) {
      el.addEventListener('click', function () {
        go('/b/' + b.code + '/u/' + el.dataset.unit + '/ebook');
      });
    });
  }

  /* ───────── 단원 화면 ───────── */
  function unitOf(code, n) {
    return BY[code].units.filter(function (u) { return u.n === n; })[0];
  }

  function renderUnit() {
    var b = BY[VIEW.code], u = unitOf(VIEW.code, VIEW.n);
    if (!u) return go('/b/' + VIEW.code);
    lastTab = VIEW.tab || 'ebook';
    setHead(b.icon, b.short, 'Unit ' + u.n, true);
    setNav('');

    var idx = b.units.indexOf(u);
    var prev = b.units[idx - 1], next = b.units[idx + 1];
    var p = uProg(b.code, u.n);

    var html = '<section class="uhead pop">' +
      '<h2>' + esc(u.title) + '</h2>' +
      '<div class="row2">' +
      '<button class="nav" id="uPrev" aria-label="이전 단원"' + (prev ? '' : ' disabled') + '>‹</button>' +
      '<div class="pos">' + (idx + 1) + ' / ' + b.units.length + '</div>' +
      '<button class="nav" id="uNext" aria-label="다음 단원"' + (next ? '' : ' disabled') + '>›</button>' +
      '<button class="donebtn' + (p.done ? ' on' : '') + '" id="uDone">' + (p.done ? '✓ 완료' : '완료') + '</button>' +
      '</div>' +
      '</section>';

    html += '<div class="tabs">' +
      tabBtn('ebook', '📖', '이북') + tabBtn('audio', '🎧', '음원') +
      tabBtn('cards', '🃏', '카드') + tabBtn('workbook', '✏️', '워크북') +
      '</div>';
    if (hasRes(b)) {
      html += '<div class="tabs-extra"><button data-tab="res" class="' + (VIEW.tab === 'res' ? 'on' : '') + '">📄 원본 자료</button></div>';
    }
    html += '<div id="tabBody"></div>';

    main.innerHTML = html;
    if (prev) $('#uPrev').addEventListener('click', function () { go('/b/' + b.code + '/u/' + prev.n + '/' + lastTab); });
    if (next) $('#uNext').addEventListener('click', function () { go('/b/' + b.code + '/u/' + next.n + '/' + lastTab); });
    var db = $('#uDone');
    if (db) db.addEventListener('click', function () {
      var cur = uProg(b.code, u.n);
      if (cur.done) { touch(b.code, u.n, { done: false }); }
      else { touch(b.code, u.n, { done: true, stars: cur.stars || 1 }); spark(db); }
      renderUnit();
    });
    $$('.tabs button, .tabs-extra button', main).forEach(function (el) {
      el.addEventListener('click', function () { go('/b/' + b.code + '/u/' + u.n + '/' + el.dataset.tab); });
    });

    var body = $('#tabBody');
    if (VIEW.tab === 'audio') renderAudioTab(body, b, u);
    else if (VIEW.tab === 'cards') renderCardsTab(body, b, u);
    else if (VIEW.tab === 'workbook') renderWorkbook(body, b, u);
    else if (VIEW.tab === 'res' && hasRes(b)) renderResTab(body, b, u);
    else renderEbook(body, b, u);
  }

  function tabBtn(k, e, t) {
    return '<button data-tab="' + k + '" class="' + (VIEW.tab === k ? 'on' : '') + '">' +
      '<span class="e">' + e + '</span>' + t + '</button>';
  }

  /* ───────── 원본 PDF 자료 (쏠뷰 선생님 자료) ───────── */
  function hasRes(b) { return !!(b && b.res && b.res.length); }

  function resRow(b, it) {
    var sub = (/PDF/.test(it.t) ? '' : 'PDF · ') + (it.u ? 'Unit ' + it.u : '전체');
    return '<a class="resrow" href="' + esc(it.f) + '" target="_blank" rel="noopener">' +
      '<span class="ri">📄</span>' +
      '<span class="rt"><b>' + esc(it.t) + '</b><span>' + esc(sub) + '</span></span>' +
      '<span class="ro">열기 ›</span></a>';
  }

  function renderResTab(root, b, u) {
    var mine = b.res.filter(function (x) { return x.u === u.n; });
    var all = b.res.filter(function (x) { return !x.u; });
    var html = '<div class="sec-t" style="margin-top:0"><span class="em">📄</span>Unit ' + u.n + ' 원본 자료</div>';
    html += '<div class="res-intro">쏠뷰 자료실 원본 PDF예요. 누르면 새 창에서 열리고, 오른쪽 위 ↓로 저장하거나 인쇄할 수 있어요.</div>';
    if (!mine.length && !all.length) html += '<div class="card empty">이 단원은 준비된 자료가 없어요.</div>';
    mine.forEach(function (it) { html += resRow(b, it); });
    if (all.length) {
      html += '<div class="sec-t"><span class="em">📁</span>교재 전체 자료</div>';
      all.forEach(function (it) { html += resRow(b, it); });
    }
    root.innerHTML = html;
  }

  /* ───────── 책 쪽 고르기 (쪽 칩 · 쪽 목록) ───────── */
  function pageNoText(page, i) { return (page && page.p) ? 'p.' + page.p : (i + 1) + '쪽'; }
  function pageName(page, i) { return (page && (page.labelKo || page.label)) || ('쪽 ' + (i + 1)); }
  function pageChipInner(page, i) {
    if (page && page.p) return '<i>p.</i>' + page.p;
    return (i + 1) + '<i class="suf">쪽</i>';
  }
  /* 이 쪽번호(p)가 실제 종이책 쪽인지 — 음원 파일 이름이 p24.mp3처럼 그 쪽번호를 담고 있으면 실제 책 쪽.
     단어·문장을 한 쪽씩 묶어 만든 단원(스타터·그래머, 알파벳·문장 단원)은 파일 이름이 g0.mp3·u01_w.mp3라
     p값이 책 쪽이 아니므로 숫자를 보여 주지 않는다. */
  function pageNoIsBookPage(pg) {
    var a = (pg && pg.audio) || '';
    var m = /\/p(\d+)\.(mp3|m4a|ogg)$/i.exec(a);
    return !!(m && +m[1] === pg.p);
  }
  /* 단원의 책 쪽 범위 — 실제 쪽번호가 있으면 'p.24~33 · 10쪽', 없으면 '이북 10쪽' */
  function unitPageRange(u) {
    var pages = u.pages || [];
    if (pages.length < 2) return '';
    var ps = pages.filter(function (p) {
      return typeof p.p === 'number' && p.p > 0 && pageNoIsBookPage(p);
    }).map(function (p) { return p.p; });
    if (ps.length === pages.length) {
      var min = Math.min.apply(null, ps), max = Math.max.apply(null, ps);
      return 'p.' + min + (max !== min ? '~' + max : '') + ' · ' + pages.length + '쪽';
    }
    return '이북 ' + pages.length + '쪽';
  }
  /* 활성 칩이 가운데로 오게 가로 스크롤 (페이지 세로 스크롤은 건드리지 않음) */
  function centerChip(pick) {
    if (!pick) return;
    var on = $('.chip.on', pick);
    if (!on) return;
    var d = on.getBoundingClientRect().left - pick.getBoundingClientRect().left;
    pick.scrollLeft = Math.max(0, pick.scrollLeft + d - (pick.clientWidth - on.offsetWidth) / 2);
  }
  /* 아래에서 올라오는 쪽 목록 시트 */
  var sheetEl = null;
  function closePageSheet() {
    if (sheetEl) { sheetEl.parentNode && sheetEl.parentNode.removeChild(sheetEl); sheetEl = null; }
  }
  function openPageSheet(u, onPick) {
    closePageSheet();
    var rows = (u.pages || []).map(function (pg, i) {
      return '<button class="row' + (i === ebState.page ? ' on' : '') + '" data-i="' + i + '"' +
        (i === ebState.page ? ' aria-current="true"' : '') + '>' +
        '<span class="no">' + (i + 1) + '쪽</span>' +
        '<span class="lb">' + esc(pageNoText(pg, i) + ' · ' + pageName(pg, i)) + '</span>' +
        '</button>';
    }).join('');
    var el = document.createElement('div');
    el.className = 'pgsheet';
    el.innerHTML = '<div class="sh">' +
      '<div class="shh"><b>📖 책 쪽 고르기</b><button class="x" aria-label="닫기">✕</button></div>' +
      '<div class="list">' + rows + '</div></div>';
    document.body.appendChild(el);
    sheetEl = el;

    var list = $('.list', el);
    el.addEventListener('click', function (e) { if (e.target === el) closePageSheet(); });
    $('.x', el).addEventListener('click', closePageSheet);
    $$('.row', el).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = +btn.dataset.i;
        closePageSheet();
        if (i !== ebState.page) onPick(i);
      });
    });
    var act = $('.row.on', el);
    if (act && list) list.scrollTop = Math.max(0, act.offsetTop - list.clientHeight / 2 + act.offsetHeight / 2);
  }

  /* ───────── 이북 ───────── */
  var ebState = { key: null, page: 0, showMean: false, auto: false, follow: false, chain: false };
  var playing = null;   // {kind:'page'|'word'|'sent', i}

  function renderEbook(root, b, u) {
    var key = b.code + ':' + u.n;
    var total = u.pages.length;
    if (ebState.key !== key) {
      ebState.key = key;
      ebState.page = (uProg(b.code, u.n).page || 0);
      ebState.auto = false;
      ebState.chain = false;
      playing = null;
    }
    if (ebState.page >= total) ebState.page = 0;

    var page = u.pages[ebState.page];
    var rate = RATE;

    var html = '';
    var wordAudioCnt = (page.words || []).filter(function (w) { return !!w.a; }).length;

    html += '<div class="playbar">' +
      '<button class="pp" id="ebPlay">' + (playing && playing.kind === 'page' ? '❚❚' : '▶') + '</button>' +
      '<div class="info"><b>' + (page.audio ? (pageAudioLabel(page)) : (wordAudioCnt ? '글자 소리 · ' + wordAudioCnt + '개' : '이 쪽은 소리 없이 익혀요')) + '</b>' +
      '<span id="ebPos">' + (u.n === 1 && b.code === 'ph1' ? '글자를 누르면 소리를 들려줘요' : '단어를 누르면 그 단어만 들려줘요') + '</span></div>' +
      '<button class="rate" id="ebRate">' + rate.toFixed(1) + '×</button>' +
      '</div>';

    html += '<div class="mini">' +
      '<button class="btn sm" id="ebMean">' + (ebState.showMean ? koWord(b) + ' 가리기' : koWord(b) + ' 보기') + '</button>' +
      '<button class="btn sm' + (ebState.follow ? ' pri' : '') + '" id="ebFollow">따라 읽기</button>' +
      '<button class="btn sm' + (ebState.auto ? ' pri' : '') + '" id="ebAuto">자동 넘김</button>' +
      '</div>';

    // 쪽 고르기 칩 — 한 번에 원하는 책 쪽으로 이동
    if (total > 1) {
      html += '<div class="pgpick' + (total <= 4 ? ' few' : '') + '" id="ebPick" role="group" aria-label="책 쪽 바로 고르기">' +
        u.pages.map(function (pg, i) {
          return '<button class="chip' + (i === ebState.page ? ' on' : '') + '" data-i="' + i + '"' +
            (i === ebState.page ? ' aria-current="true"' : '') +
            ' aria-label="' + esc((i + 1) + '쪽 · ' + pageNoText(pg, i) + ' ' + pageName(pg, i)) + '">' +
            pageChipInner(pg, i) + '</button>';
        }).join('') + '</div>';
    }

    html += '<div class="page pop" id="ebPage" style="margin-top:11px">' + pageInner(u, page, ebState) + '</div>';

    html += '<div class="pbar">' +
      '<button class="pv" id="ebPrev"' + (ebState.page === 0 ? ' disabled' : '') + '>‹</button>' +
      (total > 1
        ? '<button class="pick" id="ebPickBtn" aria-label="책 쪽 목록에서 고르기"><span><b>' + (ebState.page + 1) + '</b> / ' + total + ' 쪽</span><span class="caret">▾</span></button>'
        : '<div class="cnt"><b>' + (ebState.page + 1) + '</b> / ' + total + ' 쪽</div>') +
      '<button class="pv" id="ebNext"' + (ebState.page === total - 1 ? ' disabled' : '') + '>›</button>' +
      '</div>';

    root.innerHTML = html;
    bindEbook(root, b, u, page);
    if (total > 1) centerChip($('#ebPick'));
    if (ebState.chain) {
      ebState.chain = false;
      setTimeout(function () { playPage(); }, 260);
    }
  }

  function pageAudioLabel(page) {
    return 'p.' + (page.p || 1) + ' · ' + (page.labelKo || page.label);
  }

  function pageInner(u, page, st) {
    var cap = '<div class="cap">' +
      '<span class="lb">' + esc(page.labelKo || page.label || '학습') + '</span>' +
      '<span class="pg">p.' + (page.p || 1) + '</span>' +
      '</div>';

    var body = '<div class="body">';
    if (u.sounds && u.sounds.length && !page.words.length && !page.sents.length) {
      body += '<div class="sndgrid">' + u.sounds.map(function (s) {
        return '<div class="snd"><b>' + esc(s.s) + '</b><span>' + esc(s.k) + '</span></div>';
      }).join('') + '</div>';
    } else if (page.words && page.words.length) {
      body += '<div class="wgrid">' + page.words.map(function (w, i) {
        return '<button class="wd" data-w="' + i + '">' +
          '<span class="sp">🔊</span>' +
          '<span class="w">' + esc(w.w) + '</span>' +
          '<span class="m' + (st.showMean ? '' : ' hide') + '">' + esc(w.m || '') + '</span>' +
          '</button>';
      }).join('') + '</div>';
    } else if (page.sents && page.sents.length) {
      body += '<div class="slist">' + page.sents.map(function (s, i) {
        return '<button class="sent" data-s="' + i + '">' + esc(s.e) +
          '<span class="k">' + (st.showMean ? esc(s.k || '') : '···') + '</span></button>';
      }).join('') + '</div>';
    } else {
      body += '<div class="empty">이 쪽은 준비된 자료가 없어요.</div>';
    }
    body += '</div>';
    return cap + body;
  }

  function bindEbook(root, b, u, page) {
    var map = wordAudioMap(u);
    var rate = RATE;

    function redraw() {
      var el = $('#ebPage');
      if (el) el.innerHTML = pageInner(u, page, ebState);
      bindWords();
    }
    function bindWords() {
      $$('#ebPage .wd').forEach(function (el) {
        el.addEventListener('click', function () {
          var i = +el.dataset.w;
          var w = page.words[i];
          playing = { kind: 'word', i: i };
          el.classList.add('on');
          setTimeout(function () { el.classList.remove('on'); }, 900);
          playWord(u, w.w, map, rate);
        });
      });
      $$('#ebPage .sent').forEach(function (el) {
        el.addEventListener('click', function () {
          var i = +el.dataset.s;
          playing = { kind: 'sent', i: i };
          if (page.audio && page.st && page.st[i] != null) {
            play({ src: page.audio, start: page.st[i], stopAt: (page.se && page.se[i] != null ? page.se[i] + 0.15 : null), rate: rate });
          } else {
            speak(page.sents[i].e, rate);
          }
          highlightSent(i);
        });
      });
      var mb = $('#ebPage [data-mean]');
      if (mb) mb.addEventListener('click', function () { ebState.showMean = !ebState.showMean; redraw(); });
    }
    bindWords();

    function highlightSent(i) {
      $$('#ebPage .sent').forEach(function (el, j) { el.classList.toggle('on', i === j); });
    }

    $('#ebPrev').addEventListener('click', function () {
      if (ebState.page > 0) { ebState.auto = false; ebState.page--; savePage(false); }
    });
    $('#ebNext').addEventListener('click', function () {
      if (ebState.page < u.pages.length - 1) { ebState.auto = false; ebState.page++; savePage(false); }
    });

    // 쪽 칩 · 쪽 목록으로 바로 이동 (자동 넘김·재생 중인 소리는 정리하고 진행률 저장)
    function jumpTo(i) {
      ebState.page = i;
      ebState.auto = false;
      savePage(false);
    }
    $$('#ebPick .chip').forEach(function (el) {
      el.addEventListener('click', function () {
        var i = +el.dataset.i;
        if (i !== ebState.page) jumpTo(i);
      });
    });
    var pickBtn = $('#ebPickBtn');
    if (pickBtn) pickBtn.addEventListener('click', function () { openPageSheet(u, jumpTo); });

    function savePage(chain) {
      stopAudio();
      touch(b.code, u.n, { page: ebState.page });
      ebState.chain = !!chain;
      renderEbook($('#tabBody'), b, u);
    }

    $('#ebRate').addEventListener('click', function () {
      RATE = RATE === 1 ? 0.8 : (RATE === 0.8 ? 1.2 : 1);
      save(K_RATE, RATE);
      AU.playbackRate = RATE;
      $('#ebRate').textContent = RATE.toFixed(1) + '×';
    });

    $('#ebMean').addEventListener('click', function () {
      ebState.showMean = !ebState.showMean;
      $('#ebMean').textContent = ebState.showMean ? koWord(b) + ' 가리기' : koWord(b) + ' 보기';
      redraw();
    });

    $('#ebAuto').addEventListener('click', function () {
      ebState.auto = !ebState.auto;
      this.textContent = '자동 넘김';
      this.classList.toggle('pri', ebState.auto);
      if (ebState.auto && !(playing && playing.kind === 'page')) playPage();
    });

    $('#ebFollow').addEventListener('click', function () {
      ebState.follow = !ebState.follow;
      this.classList.toggle('pri', ebState.follow);
      if (ebState.follow) { stopAudio(); playPage(); }
    });

    var pp = $('#ebPlay');
    function setPP(on) { pp.textContent = on ? '❚❚' : '▶'; }
    pp.addEventListener('click', function () {
      if (playing && playing.kind === 'page') { stopAudio(); playing = null; setPP(false); return; }
      playPage();
    });

    function clearHi() {
      $$('#ebPage .wd').forEach(function (el) { el.classList.remove('on'); });
      $$('#ebPage .sent').forEach(function (el) { el.classList.remove('on'); });
    }

    function nextPage() {
      if (ebState.page < u.pages.length - 1) { ebState.page++; savePage(true); }
      else { ebState.auto = false; ebState.chain = false; }
    }

    function playPage() {
      if (ebState.follow && page.audio && page.wt && page.wt.length && page.words && page.words.length) return playFollow();
      if (!page.audio) {
        // 한 쪽 음원이 없는 경우(알파벳 등): 글자별 MP3가 있으면 파일로, 없으면 TTS로 하나씩
        var words = (page.words || []).map(function (w) { return w.w; });
        if (!words.length && u.sounds) words = u.sounds.map(function (s) { return s.s; });
        if (!words.length) return;
        var wmap = wordAudioMap(u);
        var smap = letterAudioMap();
        playing = { kind: 'page' };
        setPP(true);
        (function seq(i) {
          if (!playing || playing.kind !== 'page') return;
          if (i >= words.length) {
            playing = null; setPP(false);
            $$('#ebPage .wd').forEach(function (x) { x.classList.remove('on'); });
            if (ebState.auto) nextPage();
            return;
          }
          var wd = String(words[i]).replace(/-/g, ' ');
          var a = wmap[wd.toLowerCase()] || smap[wd.toLowerCase()];
          var el = $('#ebPos');
          if (el) el.textContent = words[i];
          $$('#ebPage .wd').forEach(function (x, j) { x.classList.toggle('on', j === i); });
          if (a && a.src) {
            play({ src: a.src, start: a.start || 0, stopAt: a.stop, rate: RATE,
              endCb: function () { setTimeout(function () { seq(i + 1); }, 260); } });
          } else {
            speak(wd, RATE);
            setTimeout(function () { seq(i + 1); }, 1150);
          }
        })(0);
        return;
      }
      playing = { kind: 'page' };
      setPP(true);
      var hasW = page.wt && page.wt.length && page.words && page.words.length;
      play({
        src: page.audio, start: 0, rate: RATE,
        tick: function (t) {
          var pos = '';
          if (hasW) {
            var cur = -1;
            for (var i = 0; i < page.wt.length; i++) if (t >= page.wt[i] - 0.05) cur = i;
            $$('#ebPage .wd').forEach(function (el, j) { el.classList.toggle('on', j === cur); });
            if (cur >= 0 && page.words[cur]) pos = page.words[cur].w + ' · ' + (page.words[cur].m || '');
          } else if (page.st && page.st.length) {
            var cs = -1;
            for (var k = 0; k < page.st.length; k++) if (t >= page.st[k] - 0.05) cs = k;
            $$('#ebPage .sent').forEach(function (el, j) { el.classList.toggle('on', j === cs); });
            if (cs >= 0) pos = '문장 ' + (cs + 1);
          }
          var el = $('#ebPos');
          if (el && pos) el.textContent = pos;
        },
        endCb: function () {
          playing = null; setPP(false); clearHi();
          if (ebState.auto) nextPage();
        }
      });
    }

    function playFollow() {
      var n = Math.min(page.words.length, page.wt.length);
      playing = { kind: 'page' };
      setPP(true);
      (function seq(i) {
        if (!playing || playing.kind !== 'page') return;
        if (i >= n) {
          playing = null; setPP(false); clearHi();
          var e0 = $('#ebPos'); if (e0) e0.textContent = '따라 읽기 끝! 잘했어요';
          if (ebState.auto) nextPage();
          return;
        }
        var s = page.wt[i];
        var e = (i + 1 < n) ? (page.wt[i + 1] - 0.15) : (s + 2.4);
        $$('#ebPage .wd').forEach(function (el, j) { el.classList.toggle('on', j === i); });
        var pos = $('#ebPos');
        if (pos) pos.textContent = page.words[i].w + ' · 큰 소리로 따라 해 봐요';
        play({
          src: page.audio, start: s, stopAt: e, rate: RATE,
          endCb: function () {
            setTimeout(function () { if (playing && playing.kind === 'page') seq(i + 1); }, ebState.follow ? 1500 : 0);
          }
        });
      })(0);
    }
  }

  /* ───────── 음원 탭 ───────── */
  function renderAudioTab(root, b, u) {
    var tracks = [];
    u.pages.forEach(function (p, i) {
      if (p.audio) {
        tracks.push({ i: i, t: 'p.' + (p.p || 1) + ' · ' + (p.labelKo || p.label), d: (p.words.length ? '단어 ' + p.words.length + '개' : (p.sents.length ? '문장 ' + p.sents.length + '개' : '')),
          src: p.audio, words: p.words, sents: p.sents, wt: p.wt, st: p.st });
        return;
      }
      // 글자별 전용 MP3가 있는 쪽(ph1 Unit 1 알파벳 음가): 한 글자씩 트랙으로
      (p.words || []).forEach(function (w) {
        if (!w.a) return;
        tracks.push({ i: i, t: w.w + ' · ' + (w.m || '글자 소리'), d: '글자 소리', src: w.a, words: [w], wt: [0] });
      });
    });
    if (u.audio && u.audio.word && !tracks.length) tracks.push({ i: 0, t: '단어 음원', d: '', src: u.audio.word, words: u.words, wt: u.wt });
    if (u.audio && u.audio.sent) tracks.push({ i: 99, t: '문장 음원', d: '문장 ' + u.sents.length + '개', src: u.audio.sent, sents: u.sents, st: u.st });

    var html = '<div class="sec-t" style="margin-top:0"><span class="em">🎧</span>Unit ' + u.n + ' 음원</div>';
    if (!tracks.length) html += '<div class="card empty">이 단원은 QR 음원이 없어요. 카드에서 글자 소리를 들을 수 있어요.</div>';
    tracks.forEach(function (t, k) {
      html += '<div class="trk" data-k="' + k + '">' +
        '<div class="pl">▶</div>' +
        '<div class="mid"><div class="t">' + esc(t.t) + '</div><div class="d">' + esc(t.d || '') + '</div></div>' +
        '<div class="go">›</div></div>';
    });
    html += '<div class="playbar" style="margin-top:10px">' +
      '<button class="pp" id="atAll">▶</button>' +
      '<div class="info"><b>전체 이어 듣기</b><span id="atPos">이 단원 음원을 차례대로</span></div>' +
      '<button class="rate" id="atRate">' + RATE.toFixed(1) + '×</button>' +
      '</div>';
    root.innerHTML = html;

    var playingIdx = -1;
    function setPP(on) { var e = $('#atAll'); if (e) e.textContent = on ? '❚❚' : '▶'; }

    $$('.trk', root).forEach(function (el) {
      el.addEventListener('click', function () {
        var t = tracks[+el.dataset.k];
        $$('.trk', root).forEach(function (x) { x.classList.remove('on'); });
        el.classList.add('on');
        playingIdx = +el.dataset.k;
        setPP(true);
        play({ src: t.src, start: 0, rate: RATE, tick: function () {}, endCb: function () { el.classList.remove('on'); playingIdx = -1; setPP(false); } });
      });
    });

    $('#atAll').addEventListener('click', function () {
      if (playingIdx >= 0) { stopAudio(); setPP(false); playingIdx = -1; return; }
      setPP(true);
      (function seq(k) {
        if (k >= tracks.length) { setPP(false); playingIdx = -1; var e = $('#atPos'); if (e) e.textContent = '끝까지 들었어요!'; return; }
        var t = tracks[k];
        playingIdx = k;
        $$('.trk', root).forEach(function (x, j) { x.classList.toggle('on', j === k); });
        if (t.wt && t.words) {
          play({ src: t.src, start: 0, rate: RATE, tick: function (tm) {
            var cur = -1; for (var i = 0; i < t.wt.length; i++) if (tm >= t.wt[i] - 0.05) cur = i;
            var e = $('#atPos'); if (e && cur >= 0 && t.words[cur]) e.textContent = (k + 1) + '/' + tracks.length + ' · ' + t.words[cur].w;
          }, endCb: function () { seq(k + 1); } });
        } else {
          play({ src: t.src, start: 0, rate: RATE, endCb: function () { seq(k + 1); } });
        }
        var e2 = $('#atPos'); if (e2) e2.textContent = (k + 1) + '/' + tracks.length + ' · ' + t.t;
      })(0);
    });

    $('#atRate').addEventListener('click', function () {
      RATE = RATE === 1 ? 0.8 : (RATE === 0.8 ? 1.2 : 1);
      save(K_RATE, RATE); AU.playbackRate = RATE;
      this.textContent = RATE.toFixed(1) + '×';
    });
  }

  /* ───────── 카드 탭 ───────── */
  var cardState = { i: 0, flip: false, deck: [], game: null };

  function buildDeck(b, u) {
    var deck = [];
    var uwords = (u.words || []).map(function (w) { return w.w; });
    if (u.sounds && u.sounds.length) {
      var la = letterAudioMap();
      u.sounds.forEach(function (s) {
        var letters = String(s.s).replace(/-/g, '').toLowerCase();
        var ex = uwords.filter(function (w) { return String(w).toLowerCase().indexOf(letters) >= 0; }).slice(0, 3);
        if (ex.length < 3) {
          uwords.forEach(function (w) { if (ex.length < 3 && ex.indexOf(w) < 0) ex.push(w); });
        }
        deck.push({ kind: 'sound', front: s.s, back: s.k, hint: '글자 소리', say: String(s.s).replace(/-/g, ' '), ex: ex,
          seg: la[String(s.s).toLowerCase()] || null });
      });
    }
    var map = wordAudioMap(u);
    var ko = koWord(b);
    var wordSlice = (b.code === 'ph1' && u.n === 1) ? u.words : u.words.slice(0, 24);
    wordSlice.forEach(function (w) {
      var a = map[w.w.toLowerCase()];
      deck.push({ kind: 'word', front: w.w, back: w.m || '', hint: ko, say: w.w, seg: (a && !a.whole) ? a : null });
    });
    if (!u.words.length && u.sents.length) {
      u.sents.slice(0, 12).forEach(function (s) {
        deck.push({ kind: 'sent', front: s.e, back: s.k || '', hint: ko === '발음' ? '발음' : '문장', say: s.e });
      });
    }
    return deck;
  }

  function renderCardsTab(root, b, u) {
    var bcode = b.code + ':' + u.n;
    if (!cardState.key || cardState.key !== bcode) {
      cardState = { key: bcode, i: 0, flip: false, deck: buildDeck(b, u), game: null };
    }
    var deck = cardState.deck;
    if (!deck.length) {
      root.innerHTML = '<div class="card empty">이 단원에는 카드로 만들 단어가 없어요.</div>';
      return;
    }
    var c = deck[cardState.i];

    var html = '<div class="fcwrap"><div class="fc k-' + c.kind + (cardState.flip ? ' flip' : '') + '" id="fc" style="--c1:' + b.tint + ';--c2:' + b.tint2 + ';--ink:' + b.ink + '">' +
      '<div class="face front">' +
      '<span class="hint">' + (c.kind === 'sound' ? '이 글자, 어떻게 읽을까?' : esc(c.hint)) + '</span>' +
      '<span class="word">' + esc(c.front) + '</span>' +
      '<span class="tip">카드를 누르면 뒤집혀요</span>' +
      '</div>' +
      '<div class="face back">' +
      '<span class="hint">' + esc(c.hint) + '</span>' +
      '<span class="mean">' + esc(c.back || '—') + '</span>' +
      (c.kind === 'sound'
        ? '<span class="sndbig">' + esc(c.front) + ' 소리</span>' +
          (c.ex && c.ex.length ? '<div class="exlist">' + c.ex.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '')
        : '<span class="sndbig">🔊 눌러서 소리 듣기</span>') +
      '</div>' +
      '</div></div>';

    html += '<div class="cbar">' +
      '<button class="btn sm" id="cPrev">‹ 이전</button>' +
      '<div class="ccnt">' + (cardState.i + 1) + ' / ' + deck.length + '</div>' +
      '<button class="btn sm" id="cNext">다음 ›</button>' +
      '</div>' +
      '<div class="mini">' +
      '<button class="btn sm" id="cSay">🔊 소리 듣기</button>' +
      '<button class="btn sm" id="cShuffle">🔀 섞기</button>' +
      '<button class="btn sm" id="cGame">🎯 듣기 게임</button>' +
      '</div>';

    html += '<div id="gameBox"></div>';
    root.innerHTML = html;

    function redraw() { renderCardsTab(root, b, u); }
    function say() {
      var cc = cardState.deck[cardState.i];
      if (cc.kind === 'sound') {
        if (cc.seg && cc.seg.src) { play({ src: cc.seg.src, start: cc.seg.start || 0, stopAt: cc.seg.stop, rate: RATE }); return; }
        speak(cc.front.replace(/-/g, ' '), RATE);
        return;
      }
      if (cc.seg) play({ src: cc.seg.src, start: cc.seg.start, stopAt: cc.seg.stop, rate: RATE });
      else speak(cc.say || cc.front, RATE);
    }

    $('#fc').addEventListener('click', function () {
      cardState.flip = !cardState.flip;
      $('#fc').classList.toggle('flip', cardState.flip);
      if (cardState.flip) say();
    });
    $('#cPrev').addEventListener('click', function () {
      cardState.i = (cardState.i - 1 + deck.length) % deck.length; cardState.flip = false;
      stopAudio(); redraw();
    });
    $('#cNext').addEventListener('click', function () {
      cardState.i = (cardState.i + 1) % deck.length; cardState.flip = false;
      stopAudio(); redraw();
    });
    $('#cSay').addEventListener('click', say);
    $('#cShuffle').addEventListener('click', function () {
      for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      cardState.i = 0; cardState.flip = false; stopAudio(); redraw();
    });
    $('#cGame').addEventListener('click', function () { startListenGame(root, b, u, deck); });
  }

  function startListenGame(root, b, u, deck) {
    // 소리(음원)를 듣고 단어를 고르는 미니 게임
    var pool = deck.filter(function (c) { return c.kind === 'word'; });
    if (pool.length < 4) { $('#gameBox').innerHTML = '<div class="card empty" style="margin-top:10px">단어가 4개 이상 있어야 게임을 할 수 있어요.</div>'; return; }
    var q = pool[Math.floor(Math.random() * pool.length)];
    var others = pool.filter(function (c) { return c.front !== q.front; });
    var opts = [q];
    while (opts.length < 4 && others.length) opts.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
    opts.sort(function () { return Math.random() - 0.5; });

    var html = '<div class="qbox" style="margin-top:11px">' +
      '<p class="qq">🔊 소리를 듣고 맞는 단어를 골라요</p>' +
      '<div class="minientry" style="margin-top:8px"><button class="btn sm pri" id="lgSay">🔊 다시 듣기</button></div>' +
      '<div class="opts" id="lgOpts">' + opts.map(function (o, i) {
        return '<button class="opt" data-w="' + esc(o.front) + '"><span class="kd">' + (i + 1) + '</span>' + esc(o.front) + '</button>';
      }).join('') + '</div>' +
      '<div class="fb" id="lgFb"></div>' +
      '<div class="qfoot"><button class="btn" id="lgAgain">다른 문제</button></div>' +
      '</div>';
    $('#gameBox').innerHTML = html;

    function say() {
      if (q.seg) play({ src: q.seg.src, start: q.seg.start, stopAt: q.seg.stop, rate: RATE });
      else speak(q.say || q.front, RATE);
    }
    $('#lgSay').addEventListener('click', say);
    setTimeout(say, 250);
    $('#lgAgain').addEventListener('click', function () { startListenGame(root, b, u, deck); });

    $$('#lgOpts .opt').forEach(function (el) {
      el.addEventListener('click', function () {
        var ok = el.dataset.w.toLowerCase() === q.front.toLowerCase();
        el.classList.add(ok ? 'ok' : 'no');
        if (!ok) {
          $$('#lgOpts .opt').forEach(function (x) { if (x.dataset.w.toLowerCase() === q.front.toLowerCase()) x.classList.add('ok'); });
        } else {
          spark(el);
        }
        var fb = $('#lgFb');
        fb.className = 'fb ' + (ok ? 'ok' : 'no');
        fb.textContent = ok ? '정답이에요! ' + q.front + ' = ' + (q.back || '') : '다시 들어 볼까요? 정답은 ' + q.front;
      });
    });
  }

  /* ───────── 워크북 ───────── */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function shuffle(r, arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function sentenceAudioMap(u) {
    var map = {};
    (u.pages || []).forEach(function (p) {
      if (!p.audio || !p.sents || !p.sents.length || !p.st || !p.st.length) return;
      p.sents.forEach(function (s, i) {
        var k = String(s.e).toLowerCase();
        if (map[k]) return;
        if (p.st[i] == null) return;
        map[k] = { src: p.audio, start: p.st[i], stop: (p.se && p.se[i] != null ? p.se[i] + 0.12 : p.st[i] + 3) };
      });
    });
    return map;
  }

  function buildQuiz(b, u) {
    var r = rng(hash(b.code + ':' + u.n));
    var map = wordAudioMap(u);
    var words = u.words.filter(function (w) { return w.w && w.m; });
    var items = [];
    var pron = isPron(b);                       // 파닉스 = 한글이 발음
    var ko = koWord(b);                          // '발음' / '뜻'
    var allMean = [];
    BOOKS.forEach(function (bb) {
      if (isPron(bb) !== pron) return;           // 발음 교재 문제에는 발음만, 뜻 교재 문제에는 뜻만 보기로
      bb.units.forEach(function (uu) { uu.words.forEach(function (w) { if (w.m) allMean.push(w.m); }); });
    });
    if (!allMean.length) u.words.forEach(function (w) { if (w.m) allMean.push(w.m); });
    var hintLabel = pron ? '발음' : '힌트';

    function distractMean(correct) {
      var out = [], guard = 0;
      while (out.length < 3 && guard++ < 60) {
        var m = pick(r, allMean);
        if (m && m !== correct && out.indexOf(m) < 0) out.push(m);
      }
      return out;
    }

    // 1) 소리 듣고 단어 고르기
    var withAudio = words.filter(function (w) { var a = map[w.w.toLowerCase()]; return a && !a.whole; });
    shuffle(r, withAudio).slice(0, 2).forEach(function (w) {
      var a = map[w.w.toLowerCase()];
      var others = shuffle(r, words.filter(function (x) { return x.w !== w.w; })).slice(0, 3);
      if (others.length < 3) return;
      items.push({
        type: 'listen', q: '소리를 듣고 맞는 단어를 골라요',
        seg: { src: a.src, start: a.start, stop: a.stop },
        options: shuffle(r, [w.w].concat(others.map(function (x) { return x.w; }))),
        answer: w.w, hint: w.m, hintLabel: hintLabel
      });
    });

    // 2) 한글 고르기 (뜻 / 발음)
    shuffle(r, words).slice(0, 2).forEach(function (w) {
      if (!w.m) return;
      var opts = shuffle(r, [w.m].concat(distractMean(w.m)));
      items.push({ type: 'mean', q: '이 단어의 ' + ko + '은 무엇일까요?', big: w.w, options: opts, answer: w.m, say: w.w, seg: (map[w.w.toLowerCase()] && !map[w.w.toLowerCase()].whole) ? map[w.w.toLowerCase()] : null });
    });

    // 3) 한글 보고 단어 고르기
    shuffle(r, words).slice(0, 2).forEach(function (w) {
      var others = shuffle(r, words.filter(function (x) { return x.w !== w.w; })).slice(0, 3);
      if (others.length < 3) return;
      items.push({ type: 'word', q: '이 ' + ko + '에 맞는 단어를 골라요', big: w.m, options: shuffle(r, [w.w].concat(others.map(function (x) { return x.w; }))), answer: w.w, hint: '' });
    });

    // 4) 받아쓰기(듣고 쓰기)
    var dict = withAudio.slice(0, 2);
    dict.forEach(function (w) {
      var a = map[w.w.toLowerCase()];
      items.push({ type: 'dict', q: '듣고 그대로 써 보세요', seg: { src: a.src, start: a.start, stop: a.stop }, answer: w.w, hint: w.m, hintLabel: hintLabel, say: w.w });
    });

    // 5) 철자 조립
    var spell = words.filter(function (w) { return w.w.replace(/\s/g, '').length >= 2 && w.w.length <= 12; });
    shuffle(r, spell).slice(0, 1).forEach(function (w) {
      items.push({ type: 'spell', q: '글자를 순서대로 눌러 단어를 만들어요', answer: w.w, hint: w.m, hintLabel: hintLabel, say: w.w,
        letters: shuffle(r, w.w.split('')) });
    });

    // 6) 문장 뜻 고르기 (한글이 발음인 파닉스·읽기 단원은 건너뜀)
    if (u.sents && u.sents.length >= 2 && u.kind !== 'reading' && !pron) {
      var s = pick(r, u.sents);
      var others = shuffle(r, u.sents.filter(function (x) { return x.e !== s.e; })).slice(0, 3);
      if (others.length === 3 && s.k) {
        items.push({ type: 'sentmean', q: '이 문장의 뜻은 무엇일까요?', big: s.e, options: shuffle(r, [s.k].concat(others.map(function (x) { return x.k; }))), answer: s.k, say: s.e });
      }
    }
    // 7) 음가 카드(파닉스)
    if (u.sounds && u.sounds.length >= 2) {
      var snd = pick(r, u.sounds);
      var sOthers = shuffle(r, u.sounds.filter(function (x) { return x.s !== snd.s; })).slice(0, 3);
      if (sOthers.length === 3) {
        items.push({ type: 'sound', q: '이 글자 덩어리의 소리는?', big: snd.s, options: shuffle(r, [snd.k].concat(sOthers.map(function (x) { return x.k; }))), answer: snd.k });
      }
    }

    // 8) 문장만 있는 단원(읽기·파닉스 문장 단원)은 문장 문제로 더 채웁니다
    if (items.length < 8 && u.sents && u.sents.length >= 4) {
      var sa = sentenceAudioMap(u);
      var pool = u.sents.filter(function (s) { return s.e; });
      var seq = shuffle(r, pool);
      var k = 0;
      while (items.length < 8 && k < seq.length) {
        var s2 = seq[k++];
        var others2 = shuffle(r, pool.filter(function (x) { return x.e !== s2.e; })).slice(0, 3);
        if (others2.length < 3) continue;
        var seg = sa[String(s2.e).toLowerCase()];
        if (!seg) continue;
        items.push({
          type: 'sentlisten', q: '문장을 듣고 맞는 문장을 골라요',
          seg: seg, say: s2.e,
          options: shuffle(r, [s2.e].concat(others2.map(function (x) { return x.e; }))),
          answer: s2.e, hint: s2.k || ''
        });
      }
    }

    return items.slice(0, 8);
  }

  var wbState = { key: null, idx: 0, answered: {}, correct: 0, done: false, items: [] };

  function renderWorkbook(root, b, u) {
    var key = b.code + ':' + u.n;
    if (wbState.key !== key) {
      wbState = { key: key, idx: 0, answered: {}, correct: 0, done: false, items: buildQuiz(b, u) };
    }
    var items = wbState.items;
    if (!items.length) { root.innerHTML = '<div class="card empty">이 단원은 아직 문제가 없어요.</div>'; return; }

    if (wbState.done) {
      var stars = wbState.correct >= Math.ceil(items.length * 0.9) ? 3 : (wbState.correct >= Math.ceil(items.length * 0.7) ? 2 : 1);
      touch(b.code, u.n, { done: true, stars: Math.max(stars, uProg(b.code, u.n).stars || 0) });
      root.innerHTML = '<div class="card done pop">' +
        '<div class="stamp">🏅</div>' +
        '<h3>Unit ' + u.n + ' 워크북 완성!</h3>' +
        '<p>' + items.length + '문제 중 ' + wbState.correct + '문제를 맞혔어요</p>' +
        '<div class="st">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' +
        '<div class="qfoot" style="margin-top:14px">' +
        '<button class="btn" id="wbAgain">한 번 더</button>' +
        '<button class="btn pri" id="wbNext">다음 단원 ›</button>' +
        '</div></div>';
      $('#wbAgain').addEventListener('click', function () {
        wbState = { key: key, idx: 0, answered: {}, correct: 0, done: false, items: buildQuiz(b, u) };
        renderWorkbook(root, b, u);
      });
      $('#wbNext').addEventListener('click', function () {
        var idx = b.units.indexOf(u);
        if (b.units[idx + 1]) go('/b/' + b.code + '/u/' + b.units[idx + 1].n + '/workbook');
        else go('/b/' + b.code);
      });
      return;
    }

    var it = items[wbState.idx];
    var answered = wbState.answered[wbState.idx];
    var html = '<div class="qhead"><span class="qt">✏️ 워크북</span><span class="stars">' + '★'.repeat(Math.min(3, Math.round(wbState.correct / Math.max(1, items.length) * 3))) + '</span><span class="qn">' + (wbState.idx + 1) + ' / ' + items.length + '</span></div>';
    html += '<div class="qbox pop">';
    html += '<p class="qq">' + esc(it.q) + '</p>';

    if (it.big) html += '<div class="qq"><span class="' + (/[a-zA-Z]/.test(it.big) ? 'en' : 'kr') + '">' + esc(it.big) + '</span></div>';

    if (it.type === 'listen' || it.type === 'dict' || it.type === 'sentlisten') {
      html += '<div style="margin-top:10px"><button class="btn pri" id="wbSay">🔊 소리 듣기</button></div>';
    }
    if (it.type === 'mean' || it.type === 'sentmean' || it.type === 'spell') {
      if (it.say) html += '<div style="margin-top:8px"><button class="btn sm" id="wbSay2">🔊 소리 듣기</button></div>';
    }

    if (it.options) {
      html += '<div class="opts" id="wbOpts">' + it.options.map(function (o, i) {
        var cls = 'opt';
        if (answered) {
          if (o === it.answer) cls += ' ok';
          else if (o === answered.picked) cls += ' no';
        }
        return '<button class="' + cls + '" data-o="' + esc(o) + '"><span class="kd">' + (i + 1) + '</span>' + esc(o) + '</button>';
      }).join('') + '</div>';
    } else if (it.type === 'dict') {
      html += '<div class="entry"><input id="wbIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="듣고 써 보세요"' +
        (answered ? ' value="' + esc(answered.text) + '" disabled' : '') + '><button class="btn pri" id="wbOk"' + (answered ? ' disabled' : '') + '>확인</button></div>';
    } else if (it.type === 'spell') {
      html += '<div class="slot" id="wbSlot">' + ((answered && answered.built) || []).map(function (c, i) {
        return '<button class="tile" data-slot="' + i + '">' + esc(c) + '</button>';
      }).join('') + '</div>';
      html += '<div class="tiles" id="wbTiles">' + it.letters.map(function (c, i) {
        var used = answered && answered.used && answered.used.indexOf(i) >= 0;
        return '<button class="tile' + (used ? ' used' : '') + '" data-t="' + i + '">' + esc(c) + '</button>';
      }).join('') + '</div>';
      if (!answered) html += '<div class="qfoot"><button class="btn pri" id="wbCheck">확인</button></div>';
    }

    html += '<div class="fb' + (answered ? (answered.ok ? ' ok' : ' no') : '') + '" id="wbFb">' +
      (answered ? (answered.ok ? '정답이에요! 👍' : '아쉬워요. 정답은 ' + esc(it.answer)) + (it.hint ? '<span class="hintline">' + (it.hintLabel || '힌트') + ': ' + esc(it.hint) + '</span>' : '') : '') +
      '</div>';

    if (answered) {
      html += '<div class="qfoot"><button class="btn pri" id="wbNextQ">' + (wbState.idx === items.length - 1 ? '결과 보기 ›' : '다음 문제 ›') + '</button></div>';
    }
    html += '</div>';

    root.innerHTML = html;

    function sayIt() {
      if (it.seg) play({ src: it.seg.src, start: it.seg.start, stopAt: it.seg.stop, rate: RATE });
      else speak(it.say || it.big || it.answer, RATE);
    }
    var s1 = $('#wbSay'), s2 = $('#wbSay2');
    if (s1) s1.addEventListener('click', sayIt);
    if (s2) s2.addEventListener('click', sayIt);
    if ((it.type === 'listen' || it.type === 'dict' || it.type === 'sentlisten') && !answered) setTimeout(sayIt, 320);

    function answer(ok, picked, extra) {
      wbState.answered[wbState.idx] = Object.assign({ ok: ok, picked: picked }, extra || {});
      if (ok) wbState.correct++;
      renderWorkbook(root, b, u);
    }

    $$('#wbOpts .opt').forEach(function (el) {
      el.addEventListener('click', function () {
        if (wbState.answered[wbState.idx]) return;
        var ok = el.dataset.o === it.answer;
        if (ok) spark(el);
        answer(ok, el.dataset.o);
      });
    });

    var okBtn = $('#wbOk');
    if (okBtn) {
      var chk = function () {
        var v = ($('#wbIn').value || '').trim();
        if (!v) return;
        var norm = function (s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); };
        var ok = norm(v) === norm(it.answer);
        if (ok) spark($('#wbIn'));
        answer(ok, v, { text: v });
      };
      okBtn.addEventListener('click', chk);
      $('#wbIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') chk(); });
    }

    var slot = $('#wbSlot'), tiles = $('#wbTiles');
    if (slot && tiles) {
      var built = (wbState.answered[wbState.idx] && wbState.answered[wbState.idx].built) || [];
      var used = (wbState.answered[wbState.idx] && wbState.answered[wbState.idx].used) || [];
      $$('#wbTiles .tile').forEach(function (el) {
        el.addEventListener('click', function () {
          if (wbState.answered[wbState.idx]) return;
          var i = +el.dataset.t;
          if (used.indexOf(i) >= 0) return;
          used.push(i); built.push(it.letters[i]);
          drawSpell(built, used);
        });
      });
      function drawSpell(b2, u2) {
        slot.innerHTML = b2.map(function (c, i) { return '<button class="tile" data-slot="' + i + '">' + esc(c) + '</button>'; }).join('');
        $$('#wbTiles .tile').forEach(function (el, i) { el.classList.toggle('used', u2.indexOf(i) >= 0); });
        $$('#wbSlot .tile').forEach(function (el) {
          el.addEventListener('click', function () {
            if (wbState.answered[wbState.idx]) return;
            var i = +el.dataset.slot;
            built.splice(i, 1); used.splice(i, 1);
            drawSpell(built, used);
          });
        });
      }
      var checkBtn = $('#wbCheck');
      if (checkBtn) checkBtn.addEventListener('click', function () {
        var word = built.join('');
        var ok = word.toLowerCase() === it.answer.toLowerCase();
        if (ok) spark(slot);
        answer(ok, word, { built: built, used: used });
      });
    }

    var nq = $('#wbNextQ');
    if (nq) nq.addEventListener('click', function () {
      if (wbState.idx === items.length - 1) { wbState.done = true; }
      else wbState.idx++;
      renderWorkbook(root, b, u);
    });
  }

  function spark(el) {
    try {
      var r = el.getBoundingClientRect();
      for (var i = 0; i < 5; i++) {
        var s = document.createElement('div');
        s.className = 'spark';
        s.textContent = ['⭐', '✨', '🌟', '💛', '🎉'][i % 5];
        s.style.left = (r.left + r.width / 2 - 10 + (Math.random() * 50 - 25)) + 'px';
        s.style.top = (r.top + r.height / 2 - 14) + 'px';
        document.body.appendChild(s);
        setTimeout(function (n) { return function () { n.remove(); }; }(s), 1000);
      }
    } catch (e) {}
  }

  /* ───────── 전체 보기 ───────── */
  function renderAll() {
    if (VIEW.kind === 'cards') return renderAllCards();
    setHead('🎧', '음원 모아보기', '교재별 음원을 이어서 들어요', true);
    setNav('audio');
    var b = BY[VIEW.code] || BOOKS[0];
    var html = '<div class="tabs">' + BOOKS.map(function (bb) {
      return '<button data-b="' + bb.code + '" class="' + (bb.code === b.code ? 'on' : '') + '"><span class="e">' + bb.icon + '</span>' + esc(bb.short) + '</button>';
    }).join('') + '</div>';
    html += '<div class="sec-t"><span class="em">🎧</span>' + esc(b.title) + ' · ' + b.units.length + '단원</div>';
    b.units.forEach(function (u) {
      var n = u.pages.reduce(function (c, p) {
        if (p.audio) return c + 1;
        return c + (p.words || []).filter(function (w) { return !!w.a; }).length;
      }, 0) + (u.audio && u.audio.sent && !u.pages.length ? 2 : 0);
      html += '<div class="trk" data-u="' + u.n + '">' +
        '<div class="pl">' + u.n + '</div>' +
        '<div class="mid"><div class="t">Unit ' + u.n + ' · ' + esc(u.title) + '</div>' +
        '<div class="d">' + (n || 0) + '개 음원 · 단어 ' + u.words.length + (u.sents.length ? ' · 문장 ' + u.sents.length : '') + '</div></div>' +
        '<div class="go">›</div></div>';
    });
    main.innerHTML = html;
    $$('.tabs button', main).forEach(function (el) {
      el.addEventListener('click', function () { go('/all/audio/' + el.dataset.b); });
    });
    $$('.trk', main).forEach(function (el) {
      el.addEventListener('click', function () { go('/b/' + b.code + '/u/' + el.dataset.u + '/audio'); });
    });
  }

  function renderAllCards() {
    setHead('🃏', '카드 모아보기', '단어·문장 플래시카드', true);
    setNav('cards');
    var b = BY[VIEW.code] || BOOKS[0];
    var html = '<div class="tabs">' + BOOKS.map(function (bb) {
      return '<button data-b="' + bb.code + '" class="' + (bb.code === b.code ? 'on' : '') + '"><span class="e">' + bb.icon + '</span>' + esc(bb.short) + '</button>';
    }).join('') + '</div>';
    html += '<div class="sec-t"><span class="em">🃏</span>' + esc(b.title) + ' · 카드 고르기</div>';
    html += '<div class="grid2">' + b.units.map(function (u) {
      var cnt = buildDeck(b, u).length;
      return '<a class="mini-b" href="#/b/' + b.code + '/u/' + u.n + '/cards" style="--c1:' + b.tint + ';--c2:' + b.tint2 + '">' +
        '<span class="e">' + b.icon + '</span><b>Unit ' + u.n + '</b><span>' + esc(u.title) + ' · 카드 ' + cnt + '장</span></a>';
    }).join('') + '</div>';
    main.innerHTML = html;
    $$('.tabs button', main).forEach(function (el) {
      el.addEventListener('click', function () { go('/all/cards/' + el.dataset.b); });
    });
  }

  /* ───────── 기록 ───────── */
  function renderRecord() {
    setHead('⭐', '내 기록', '단원별 별과 도장', false);
    setNav('record');
    var html = '', totalDone = 0, totalStars = 0;
    BOOKS.forEach(function (b) {
      var d = bookDone(b.code);
      totalDone += d;
      var rows = '';
      b.units.forEach(function (u) {
        var p = (PROG[b.code] || {})[u.n] || {};
        totalStars += (p.stars || 0);
        rows += '<div class="trk"><div class="pl">' + u.n + '</div><div class="mid"><div class="t">' + esc(u.title) + '</div>' +
          '<div class="d">' + (p.done ? '완료 · ' + '★'.repeat(p.stars || 1) + '☆'.repeat(3 - (p.stars || 1)) : '아직') + '</div></div>' +
          '<div class="go">' + (p.done ? '✅' : '›') + '</div></div>';
      });
      html += '<div class="sec-t"><span class="em">' + b.icon + '</span>' + esc(b.title) + ' · ' + d + '/' + b.units.length + '</div>' + rows;
    });
    main.innerHTML =
      '<section class="bhead pop" style="--c1:#efe7ff;--c2:#e6f2ff;--ink:#5b4b93">' +
      '<div class="row"><span class="ic">⭐</span><h2>모은 별 ' + totalStars + '개</h2></div>' +
      '<div class="k" style="margin-top:6px;font-size:.85rem;font-weight:800;color:#7b7099">완료한 단원 ' + totalDone + '개 · 워크북을 끝내면 별을 받아요</div></section>' + html;
  }

  /* 시작 */
  window.addEventListener('hashchange', route);
  window.addEventListener('hashchange', closePageSheet);
  route();
})();

/* 유니혀니 영어·파닉스 놀이터 — 🎬 추천 영어 영상 BEST 20 (2026-12-09)
   ─ ../best20.js(window.BEST20) 를 읽어 20개 시리즈를 시트로 보여 줍니다.
   ─ 2026-12-09 보강: 시리즈마다 4~6편(20시리즈 111편). 영상 목록은 이 파일이 아니라 ../best20.js 한 곳에만 있습니다.
   ─ 기존 파닉스·영어 놀이터 화면(app.js)은 건드리지 않고, 이 파일 하나로만 동작합니다.
   ─ 영상은 youtube-nocookie.com 으로 넣고(패밀리 링크 허용 도메인), '가로로 크게'·'화면 꽉 채우기'를 제공합니다. */
(function () {
  'use strict';

  var D = window.BEST20;
  if (!D || !D.series || !D.series.length) return;

  var FLAT = [];
  for (var i = 0; i < D.series.length; i++) {
    for (var j = 0; j < D.series[i].vids.length; j++) {
      FLAT.push({ k: D.series[i].key, v: D.series[i].vids[j].v });
    }
  }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : String(s));
  }
  function seriesOf(k) {
    for (var i = 0; i < D.series.length; i++) if (D.series[i].key === k) return D.series[i];
    return null;
  }
  function $id(id) { return document.getElementById(id); }

  /* ───────── 시트 뼈대 ───────── */
  var sheet = document.createElement('div');
  sheet.id = 'vbSheet';
  sheet.className = 'vb-sheet hidden';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'vbTitle');
  sheet.innerHTML =
    '<div class="vb-head">' +
      '<button type="button" id="vbClose" class="vb-x" aria-label="닫기">✕</button>' +
      '<div class="vb-ht"><b id="vbTitle">' + esc(D.title) + '</b>' +
      '<span>' + esc(D.source) + ' · ' + D.series.length + '시리즈</span></div>' +
    '</div>' +
    '<div class="vb-body" id="vbBody"></div>';
  document.body.appendChild(sheet);

  var player = document.createElement('div');
  player.id = 'vbPlayer';
  player.className = 'vb-player hidden';
  player.innerHTML =
    '<div class="vb-stage" id="vbStage">' +
      '<div class="vb-frame" id="vbFrame"></div>' +
      '<div class="vb-pbar">' +
        '<button type="button" id="vbRot" class="vb-px" aria-label="가로·세로 전환">🔄</button>' +
        '<button type="button" id="vbPClose" class="vb-px" aria-label="영상 닫기">✕</button>' +
        '<div class="vb-pt"><b id="vbPTitle"></b><span id="vbPSub"></span></div>' +
      '</div>' +
    '</div>' +
    '<div class="vb-fsrow">' +
      '<button type="button" id="vbLand" class="vb-fs land">🔄 가로로 크게</button>' +
      '<button type="button" id="vbFull" class="vb-fs">⛶ 화면 꽉 채우기</button>' +
    '</div>' +
    '<div class="vb-nav">' +
      '<button type="button" id="vbPrev" class="vb-nv">⏮ 이전</button>' +
      '<button type="button" id="vbNext" class="vb-nv">다음 ⏭</button>' +
    '</div>' +
    '<p class="vb-pnote" id="vbPNote"></p>';
  document.body.appendChild(player);

  /* ───────── 시리즈 목록 ───────── */
  function seriesHtml(se) {
    var svc = se.svc
      ? '<span class="vb-badge' + (se.svc === 'Prime Video' ? ' pv' : '') + '">' + esc(se.svc) + '</span>'
      : '';
    var vids = '';
    for (var i = 0; i < se.vids.length; i++) {
      var v = se.vids[i];
      vids += '<button type="button" class="vb-v" data-v="' + esc(v.v) + '" data-k="' + esc(se.key) + '"' +
        ' aria-label="' + esc(v.t) + ' 재생">' +
        '<span class="vb-th"><img src="https://i.ytimg.com/vi/' + esc(v.v) + '/mqdefault.jpg" alt=""' +
        ' width="320" height="180" loading="lazy" decoding="async">' +
        '<span class="vb-dur">' + mmss(v.sec) + '</span><span class="vb-play" aria-hidden="true">▶</span></span>' +
        '<span class="vb-vt">' + esc(v.t) + '</span></button>';
    }
    var expr = '';
    if (se.expr && se.expr.length) {
      expr = '<div class="vb-expr">';
      for (var e = 0; e < se.expr.length; e++) {
        expr += '<span>' + esc(se.expr[e].en) + ' <i>' + esc(se.expr[e].ko) + '</i></span>';
      }
      expr += '</div>';
    }
    var quiz = '';
    if (se.quiz && se.quiz.options) {
      quiz = '<div class="vb-quiz" data-ans="' + (se.quiz.answer | 0) + '">' +
        '<b>🧠 ' + esc(se.quiz.q) + '</b><div class="vb-opts">';
      for (var q = 0; q < se.quiz.options.length; q++) {
        quiz += '<button type="button" class="vb-opt" data-i="' + q + '">' + esc(se.quiz.options[q]) + '</button>';
      }
      quiz += '</div></div>';
    }
    var link = (se.svc && se.link)
      ? '<a class="vb-svc' + (se.svc === 'Prime Video' ? ' pv' : '') + '" href="' + esc(se.link) +
        '" target="_blank" rel="noopener">' + esc(se.svc) + '에서 본편 보기 ↗</a>'
      : '';
    return '<section class="vb-se" data-k="' + esc(se.key) + '">' +
      '<button type="button" class="vb-seh" data-open="' + esc(se.key) + '" aria-expanded="false">' +
        '<span class="vb-sym" aria-hidden="true">' + esc(se.sym) + '</span>' +
        '<span class="vb-tx"><b>' + esc(se.ko) + '</b><i>' + esc(se.en) + ' · ' + esc(se.age) + '</i></span>' +
        svc + '<span class="vb-ar" aria-hidden="true">▾</span></button>' +
      '<div class="vb-seb"><p class="vb-intro">' + esc(se.intro) + '</p>' + expr +
        '<p class="vb-tip">👀 ' + esc(se.tip) + '</p>' +
        '<div class="vb-vids">' + vids + '</div>' + quiz + link + '</div></section>';
  }

  function buildSheet() {
    var html = '<div class="vb-note">' + esc(D.note) + '</div>';
    for (var i = 0; i < D.series.length; i++) html += seriesHtml(D.series[i]);
    $id('vbBody').innerHTML = html;
  }

  /* ───────── 열고 닫기 ───────── */
  var lastFocus = null;
  var popping = 0;          /* 우리가 history.back() 을 부를 때 popstate 를 한 번 무시하기 위한 표시 */
  function openSheet() {
    lastFocus = document.activeElement;
    buildSheet();
    sheet.classList.remove('hidden');
    document.body.classList.add('vb-lock');
    try { history.pushState({ vb: 'sheet' }, ''); } catch (e) {}
    try { $id('vbClose').focus(); } catch (e) {}
  }
  function closeSheet(byPop) {
    sheet.classList.add('hidden');
    if (player.classList.contains('hidden')) document.body.classList.remove('vb-lock');
    if (!byPop) { popping++; try { history.back(); } catch (e) { popping--; } }
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
  }

  /* ───────── 영상 재생 ───────── */
  var cur = -1;
  function renderVideo(k, v) {
    for (var i = 0; i < FLAT.length; i++) { if (FLAT[i].v === v) { cur = i; break; } }
    var se = seriesOf(k) || {};
    var title = '';
    var vids = se.vids || [];
    for (var j = 0; j < vids.length; j++) { if (vids[j].v === v) title = vids[j].t; }
    $id('vbPTitle').textContent = (se.sym ? se.sym + ' ' : '') + title;
    $id('vbPSub').textContent = (se.ko || '') + ' · ' + (se.age || '') + ' · 유튜브 공식 영상';
    $id('vbFrame').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v) +
      '?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="' + esc(title) + '"' +
      ' allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"' +
      ' referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
    var ex = (se.expr && se.expr[0]) ? '💬 ' + se.expr[0].en + ' · ' + se.expr[0].ko + '   ' : '';
    $id('vbPNote').textContent = se.tip ? ex + '👀 ' + se.tip : '';
  }
  function openVideo(k, v) {
    renderVideo(k, v);
    player.classList.remove('hidden');
    document.body.classList.add('vb-lock');
    try { history.pushState({ vb: 'video' }, ''); } catch (e) {}
  }
  function closeVideo(byPop) {
    resetFs();
    player.classList.add('hidden');
    $id('vbFrame').innerHTML = '';
    if (sheet.classList.contains('hidden')) document.body.classList.remove('vb-lock');
    if (!byPop) { popping++; try { history.back(); } catch (e) { popping--; } }
  }
  function step(delta) {
    if (cur < 0) return;
    var n = cur + delta;
    if (n < 0) n = FLAT.length - 1;
    if (n >= FLAT.length) n = 0;
    $id('vbFrame').innerHTML = '';
    renderVideo(FLAT[n].k, FLAT[n].v);
  }

  /* ───────── 가로로 크게 · 화면 꽉 채우기 ───────── */
  function isPortrait() {
    var w = window.innerWidth || 0, h = window.innerHeight || 0;
    if (!w || !h) return true;
    return h >= w;
  }
  function toggleLand() {
    var d = document;
    var nat = d.fullscreenElement || d.webkitFullscreenElement;
    if (nat) { try { (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d); } catch (e) {} }
    if (!isPortrait() && !player.classList.contains('vb-land')) {
      /* 이미 가로 화면(태블릿)이면 회전 없이 꽉 채우기만 */
      toggleFull();
      return;
    }
    player.classList.toggle('vb-land');
    $id('vbLand').textContent = player.classList.contains('vb-land') ? '🔄 세로로 보기' : '🔄 가로로 크게';
  }
  function toggleFull() {
    var d = document;
    var stage = $id('vbStage');
    var nat = d.fullscreenElement || d.webkitFullscreenElement;
    if (nat || player.classList.contains('vb-fill')) {
      if (nat) {
        try { (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d); } catch (e) {}
      }
      player.classList.remove('vb-fill');
      $id('vbFull').textContent = '⛶ 화면 꽉 채우기';
      return;
    }
    var fn = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (!fn) { player.classList.add('vb-fill'); $id('vbFull').textContent = '⛶ 작게 보기'; return; }
    var p = null;
    try { p = fn.call(stage); } catch (e) { player.classList.add('vb-fill'); $id('vbFull').textContent = '⛶ 작게 보기'; return; }
    if (p && p.then) {
      p.then(function () { $id('vbFull').textContent = '⛶ 작게 보기'; })
       .catch(function () { player.classList.add('vb-fill'); $id('vbFull').textContent = '⛶ 작게 보기'; });
    } else {
      window.setTimeout(function () {
        if (d.fullscreenElement || d.webkitFullscreenElement) $id('vbFull').textContent = '⛶ 작게 보기';
        else { player.classList.add('vb-fill'); $id('vbFull').textContent = '⛶ 작게 보기'; }
      }, 200);
    }
  }
  function resetFs() {
    var d = document;
    var nat = d.fullscreenElement || d.webkitFullscreenElement;
    if (nat) {
      try { (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d); } catch (e) {}
    }
    player.classList.remove('vb-land', 'vb-fill');
    $id('vbLand').textContent = '🔄 가로로 크게';
    $id('vbFull').textContent = '⛶ 화면 꽉 채우기';
  }

  /* ───────── 이벤트 ───────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var card = t.closest('#bestCard');
    if (card) { ev.preventDefault(); openSheet(); return; }

    if (t.closest('#vbClose')) { ev.preventDefault(); closeSheet(false); return; }
    if (t.closest('#vbPClose')) { ev.preventDefault(); resetFs(); closeVideo(false); return; }
    if (t.closest('#vbLand') || t.closest('#vbRot')) { ev.preventDefault(); toggleLand(); return; }
    if (t.closest('#vbFull')) { ev.preventDefault(); toggleFull(); return; }
    if (t.closest('#vbPrev')) { ev.preventDefault(); step(-1); return; }
    if (t.closest('#vbNext')) { ev.preventDefault(); step(1); return; }

    var seh = t.closest('.vb-seh[data-open]');
    if (seh) {
      ev.preventDefault();
      var sec = seh.closest('.vb-se');
      var open = !sec.classList.contains('open');
      sec.classList.toggle('open', open);
      seh.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }

    var opt = t.closest('.vb-opt');
    if (opt) {
      ev.preventDefault();
      var box = opt.closest('.vb-quiz');
      var ans = parseInt(box.getAttribute('data-ans'), 10) || 0;
      var opts = box.querySelectorAll('.vb-opt');
      for (var i = 0; i < opts.length; i++) {
        opts[i].classList.remove('right', 'wrong');
        opts[i].disabled = true;
      }
      opt.classList.add(parseInt(opt.getAttribute('data-i'), 10) === ans ? 'right' : 'wrong');
      opts[ans].classList.add('right');
      return;
    }

    var vbtn = t.closest('.vb-v[data-v]');
    if (vbtn) {
      ev.preventDefault();
      openVideo(vbtn.getAttribute('data-k'), vbtn.getAttribute('data-v'));
      return;
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (!player.classList.contains('hidden')) { resetFs(); closeVideo(false); return; }
    if (!sheet.classList.contains('hidden')) closeSheet(false);
  });

  window.addEventListener('popstate', function () {
    if (popping > 0) { popping--; return; }
    if (!player.classList.contains('hidden')) { closeVideo(true); return; }
    if (!sheet.classList.contains('hidden')) closeSheet(true);
  });

  var fsc = function () {
    var d = document;
    var nat = d.fullscreenElement || d.webkitFullscreenElement;
    if (!nat && player.classList.contains('vb-fill')) return;      /* CSS 꽉 채우기는 그대로 */
    if (!nat) $id('vbFull').textContent = '⛶ 화면 꽉 채우기';
  };
  document.addEventListener('fullscreenchange', fsc);
  document.addEventListener('webkitfullscreenchange', fsc);

  /* ───────── 홈 카드 문구 ───────── */
  var sub = $id('bestSub');
  if (sub) sub.textContent = D.series.length + '개 시리즈 · 영상 ' + FLAT.length + '편';
  var gsub = $id('bestGuess');
  if (gsub) gsub.textContent = String(FLAT.length);
})();

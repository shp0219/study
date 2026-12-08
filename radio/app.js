/* 유니혀니 영어 라디오 · 앱 로직 (v8 · 🌟 BEST 20 탭 추가)
   ─ 날짜 시드로 매일 다른 30분 코스를 만들고, 유튜브 IFrame API 로 이어서 재생합니다.
   ─ 화면 맨 위에 큰 썸네일 그리드(전체 / 동요·워밍업 / 짧은 이야기 / 본 스토리 / 📚 추천책 / 🐘 엘리펀트 & 피기)를 두고,
     그림을 누르면 그 영상부터 바로 재생되며 같은 그룹의 다음 영상으로 자연스럽게 이어집니다.
   ─ 재생 중인 영상은 카드에 ▶ 재생 중 배지 + 보라 테두리로 표시합니다.
   ─ 커튼 모드(어두운 흘려듣기 화면) ↔ 영상 보기 전환, Wake Lock 으로 화면 꺼짐 방지.
   ─ '가로로 크게'(CSS 90도 고정 오버레이) · '화면 꽉 채우기'(전체화면 요청, 안 되면 오버레이).
   ─ 기기 승인 잠금은 ../gate.js 가 담당합니다(이 파일은 관여하지 않음). */
(function (global) {
  'use strict';

  var DATA = global.RADIO_DATA || { warm: [], mid: [], main: [] };

  /* ───────────── 🌟 BEST 20 (2026-12-09) ─────────────
     ../best20.js 의 window.BEST20 을 라디오 목록 모양으로 펼칩니다.
     · 20개 시리즈 111편(2026-12-09 보강, 시리즈마다 4~6편). 각 항목에 sr(시리즈 key)를 달아 두어
       그리드에서 시리즈별 머리글을 그립니다.
     · 30분 자동 코스(DATA.warm·mid·main)에는 넣지 않습니다 — 아이가 직접 고르는 보물창고입니다. */
  var B20 = global.BEST20 && global.BEST20.series ? global.BEST20 : null;
  if (B20) {
    var bflat = [];
    for (var bi = 0; bi < B20.series.length; bi++) {
      var bse = B20.series[bi], bv = bse.vids || [];
      for (var bj = 0; bj < bv.length; bj++) {
        bflat.push({ v: bv[bj].v, t: bv[bj].t, ch: bse.ko, sec: bv[bj].sec || 0, lv: bse.age,
                     seg: 'main', sr: bse.key, svc: bse.svc || '' });
      }
    }
    DATA.best = bflat;
  }
  function bestSeriesOf(key) {
    if (!B20) return null;
    for (var i = 0; i < B20.series.length; i++) { if (B20.series[i].key === key) return B20.series[i]; }
    return null;
  }

  /* ───────────── 작은 도우미 ───────────── */
  function cloneItem(it, seg) {
    return { v: it.v, t: it.t, ch: it.ch, sec: it.sec, seg: seg || it.seg };
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : String(s));
  }
  function minutes(sec) { return Math.max(1, Math.round((sec || 0) / 60)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 날짜 시드: FNV-1a 해시 → mulberry32 난수 */
  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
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
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /* ───────────── 영상 고르기 목록(카탈로그) ─────────────
     data.js 의 묶음을 그대로 쓰되, 화면용 큰 탭 이름만 붙입니다.
     · song  = warm (동요 + ORT Stage 1~2 짧은 책)
     · short = mid  (ORT Stage 4~6 짧은 이야기)
     · story = main (Little Fox · Peppa · Bluey 합본)
     · hp    = hp   (📚 추천책 모음)
     · ep    = ep   (🐘 엘리펀트 & 피기 모음 — 25권 전권)  */
  var GROUPS = [
    /* 🌟 BEST 20 — 전직 교사 엄마가 고른 20개 시리즈(2026-12-09). 맨 앞에 두어 눈에 띄게. */
    { key: 'best',  label: '🌟 BEST 20', name: 'BEST 20', seg: 'main', src: 'best' },
    { key: 'song',  label: '🎵 동요·워밍업', name: '동요·워밍업', seg: 'warm', src: 'warm' },
    { key: 'short', label: '📖 짧은 이야기', name: '짧은 이야기', seg: 'main', src: 'mid'  },
    { key: 'story', label: '🎬 본 스토리',   name: '본 스토리',   seg: 'main', src: 'main' },
    /* 📚 내 책 — 유니가 집에서 보는 영어 원서 10권(2026-12-03 사진). 30분 자동 코스에는 넣지 않습니다. */
    { key: 'mine',  label: '📚 내 책', name: '내 책', seg: 'main', src: 'mine' },
    /* 📚 추천책 — 따로 모아 둔 모음(30분 자동 코스에는 넣지 않음) */
    { key: 'hp',    label: '📚 추천책', name: '추천책', seg: 'main', src: 'hp' },
    /* 🐘 엘리펀트 & 피기 — 시리즈 25권을 한자리에. '짧은 이야기' 후보로 30분 코스에도 쓰입니다. */
    { key: 'ep',    label: '🐘 엘리펀트 & 피기', name: '엘리펀트 & 피기', seg: 'main', src: 'ep' }
  ];
  var TABS = [{ key: 'all', label: '전체' }];
  for (var t0 = 0; t0 < GROUPS.length; t0++) TABS.push({ key: GROUPS[t0].key, label: GROUPS[t0].label });

  function groupInfo(key) {
    for (var i = 0; i < GROUPS.length; i++) { if (GROUPS[i].key === key) return GROUPS[i]; }
    return null;
  }
  function buildCatalog() {
    var out = [];
    for (var i = 0; i < GROUPS.length; i++) {
      var g = GROUPS[i], list = DATA[g.src] || [];
      for (var j = 0; j < list.length; j++) {
        var it = list[j];
        out.push({
          v: it.v, t: it.t, ch: it.ch || '', sec: it.sec || 0, lv: it.lv || '',
          g: g.key, gi: j, sr: it.sr || '', svc: it.svc || ''
        });
      }
    }
    return out;
  }
  var CATALOG = buildCatalog();
  function groupItems(key) {
    var out = [];
    for (var i = 0; i < CATALOG.length; i++) { if (CATALOG[i].g === key) out.push(CATALOG[i]); }
    return out;
  }
  function findItem(v) {
    for (var i = 0; i < CATALOG.length; i++) { if (CATALOG[i].v === v) return CATALOG[i]; }
    return null;
  }
  function thumbUrl(v) { return 'https://i.ytimg.com/vi/' + v + '/mqdefault.jpg'; }

  /* ───────────── 코스 만들기 ───────────── */
  var TARGET_TOTAL = 1800;      /* 30분 */
  var PICK_CAP_SEC = 1800;      /* 썸네일을 눌렀을 때 이어 듣는 양(30분쯤) */
  var WARM_MIN = 300, WARM_MAX = 540;   /* 5~9분 */
  var MAIN_MIN = 1200;          /* 본 스토리 최소 20분 */

  function buildCourse(dateStr, variant) {
    variant = variant || 0;
    dateStr = dateStr || todayStr();
    var rng = mulberry32(hashSeed(dateStr + '#' + variant));

    /* ② 본 스토리 먼저: Little Fox 합본 1편 (+ 짧으면 ORT 중급으로 20분 채우기) */
    var mainPool = shuffle((DATA.main || []).slice(), rng);
    var mainItems = [];
    if (mainPool.length) {
      var first = cloneItem(mainPool[0], 'main');
      mainItems.push(first);
      var mainSec = first.sec;
      var midPool = shuffle((DATA.mid || []).concat(DATA.ep || []), rng);
      var mi = 0;
      while (mainSec < MAIN_MIN && mi < midPool.length && mainItems.length < 3) {
        var extra = cloneItem(midPool[mi++], 'main');
        mainItems.push(extra);
        mainSec += extra.sec;
      }
    }

    /* ① 워밍업: 남은 시간을 5~9분으로 채우기 (ORT Stage 1~2 짧은 책 + 동요) */
    var mainTotal = mainItems.reduce(function (s, it) { return s + it.sec; }, 0);
    var warmTarget = clamp(TARGET_TOTAL - mainTotal, WARM_MIN, WARM_MAX);
    var warmPool = shuffle((DATA.warm || []).slice(), rng);
    var warmItems = [], warmSec = 0, wi = 0;
    var warmCap = 9;
    while (wi < warmPool.length && warmItems.length < warmCap) {
      if (warmSec >= warmTarget && warmItems.length >= 5) break;
      var w = cloneItem(warmPool[wi++], 'warm');
      warmItems.push(w);
      warmSec += w.sec;
    }

    var items = warmItems.concat(mainItems);
    return {
      key: dateStr + '#' + variant,
      date: dateStr,
      variant: variant,
      warmSec: warmSec,
      mainSec: mainTotal,
      totalSec: warmSec + mainTotal,
      items: items
    };
  }

  /* ───────────── 상태 ───────────── */
  var S = {
    screen: 'home',
    course: null,
    queue: [],
    index: 0,
    playing: false,
    paused: false,
    curtain: false,
    finished: false,
    ytReady: false,
    ytFailed: false,
    pendingPlay: false,
    variant: 0,
    wakeLock: null,
    wakeLockSupported: null,
    clockTimer: null,
    /* 새 UI 상태 */
    filter: 'all',
    queueLabel: '오늘의 코스',
    previewOpen: false,
    /* 전체화면 · 가로로 크게 */
    fsPseudo: false,   /* CSS 고정 오버레이(fs-on) 사용 중 */
    fsLand: false      /* CSS 90도 회전(fs-land) 사용 중 */
  };
  var player = null;
  var YT_API_SRC = 'https://www.youtube.com/iframe_api';

  function $(id) { return global.document.getElementById(id); }
  function setText(id, txt) { var el = $(id); if (el) el.textContent = txt; }
  function show(id, on) { var el = $(id); if (el) el.classList.toggle('hidden', !on); }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ───────────── 첫 화면: 코스 요약 ───────────── */
  function renderHome() {
    var c = S.course;
    if (!c) return;
    setText('todayLabel', c.date.replace(/-/g, '.') + ' 코스');
    setText('courseTotal', '약 ' + minutes(c.totalSec) + '분 · ' + c.items.length + '개 영상');

    var html = '';
    var warmItems = c.items.filter(function (it) { return it.seg === 'warm'; });
    var mainItems = c.items.filter(function (it) { return it.seg !== 'warm'; });
    html += '<div class="seg"><div class="seg-h"><b>① 워밍업</b><span>' + minutes(c.warmSec) + '분 · ' +
      warmItems.length + '편</span></div>';
    warmItems.forEach(function (it) {
      html += '<div class="row"><span class="rt">' + esc(it.t) + '</span><span class="rv">' +
        mmss(it.sec) + '</span></div>';
    });
    html += '</div>';
    html += '<div class="seg"><div class="seg-h"><b>② 본 스토리</b><span>' + minutes(c.mainSec) + '분</span></div>';
    mainItems.forEach(function (it) {
      html += '<div class="row"><span class="rt">' + esc(it.t) + '</span><span class="rv">' +
        mmss(it.sec) + '</span></div>';
    });
    html += '</div>';
    var box = $('coursePreview');
    if (box) box.innerHTML = html;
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

  /* ───────────── 큰 탭 + 썸네일 그리드 ───────────── */
  function renderTabs() {
    var ids = ['tabsHome', 'tabsPlayer'];
    for (var i = 0; i < ids.length; i++) {
      var box = $(ids[i]);
      if (!box) continue;
      var html = '';
      for (var j = 0; j < TABS.length; j++) {
        var tb = TABS[j];
        var n = tb.key === 'all' ? CATALOG.length : groupItems(tb.key).length;
        var on = S.filter === tb.key;
        html += '<button type="button" class="tab' + (on ? ' on' : '') + '" data-f="' + tb.key + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="tl">' + esc(tb.label) + '</span><i>' + n + '</i></button>';
      }
      box.innerHTML = html;
    }
  }

  function filteredList() {
    return S.filter === 'all' ? CATALOG.slice() : groupItems(S.filter);
  }

  function cardHtml(it) {
    var svc = it.svc
      ? '<span class="svcb' + (it.svc === 'Prime Video' ? ' pv' : '') + '">' + esc(it.svc) + '</span>'
      : '';
    return '<button type="button" class="vcard" data-v="' + esc(it.v) + '"' +
      ' aria-label="' + esc(it.t) + ' 바로 재생">' +
      '<span class="thumb">' +
        '<img src="' + thumbUrl(it.v) + '" alt="" width="320" height="180" loading="lazy" decoding="async">' +
        '<span class="ph" aria-hidden="true">🎬</span>' +
        '<span class="dur">' + mmss(it.sec) + '</span>' +
        svc +
        '<span class="badge">▶ 재생 중</span>' +
      '</span>' +
      '<span class="vt">' + esc(it.t) + '</span>' +
      '<span class="vch">' + esc(it.ch) + '</span>' +
    '</button>';
  }

  /* 시리즈 머리글 — 소개·추천 연령·대표 표현·시청 팁 + 넷플릭스/프라임비디오 본편 안내 */
  function seriesHeadHtml(se, first) {
    var svc = '';
    if (se.svc && se.link) {
      svc = '<a class="sh-svc' + (se.svc === 'Prime Video' ? ' pv' : '') + '" href="' + esc(se.link) +
        '" target="_blank" rel="noopener">' + esc(se.svc) + ' 본편 ↗</a>';
    }
    var expr = '';
    if (se.expr && se.expr.length) {
      expr = '<div class="sh-expr">';
      for (var i = 0; i < se.expr.length; i++) {
        expr += '<span>' + esc(se.expr[i].en) + ' <i>' + esc(se.expr[i].ko) + '</i></span>';
      }
      expr += '</div>';
    }
    return '<div class="shead' + (first ? ' first' : '') + '" data-sr="' + esc(se.key) + '">' +
      '<div class="sh-top"><span class="sh-sym" aria-hidden="true">' + esc(se.sym) + '</span>' +
      '<b class="sh-ko">' + esc(se.ko) + '</b><span class="sh-age">' + esc(se.age) + '</span>' + svc + '</div>' +
      '<span class="sh-en">' + esc(se.en) + '</span>' +
      '<p class="sh-intro">' + esc(se.intro) + '</p>' + expr +
      '<p class="sh-tip">👀 ' + esc(se.tip) + '</p></div>';
  }

  function bestNoteHtml() {
    return '<div class="bnote"><b>' + esc(B20.title) + ' · ' + B20.series.length + '시리즈</b>' +
      esc(B20.source) + '<br>' + esc(B20.note) + '</div>';
  }

  function gridIdForScreen() { return S.screen === 'home' ? 'gridHome' : 'gridPlayer'; }

  function renderGrid() {
    var list = filteredList();
    var html = '';
    if (B20 && S.filter === 'best') {
      /* 시리즈별 머리글을 카드 사이에 끼워 그립니다(칸 전체를 쓰는 .shead). */
      html += bestNoteHtml();
      var curKey = '';
      for (var b = 0; b < list.length; b++) {
        if (list[b].sr !== curKey) {
          curKey = list[b].sr;
          var se = bestSeriesOf(curKey);
          if (se) html += seriesHeadHtml(se, b === 0);
        }
        html += cardHtml(list[b]);
      }
    } else {
      for (var i = 0; i < list.length; i++) html += cardHtml(list[i]);
    }
    /* 화면에 보이는 쪽 그리드만 그립니다(태블릿에서 썸네일 요청이 두 배가 되지 않도록). */
    var ids = ['gridHome', 'gridPlayer'];
    var active = gridIdForScreen();
    for (var j = 0; j < ids.length; j++) {
      var box = $(ids[j]);
      if (box) box.innerHTML = (ids[j] === active) ? html : '';
    }
    bindThumbFallback();
    updatePlayingMarks();
  }

  /* 썸네일이 안 열리면(지역 차단·삭제) 빈 그림 대신 🎬 자리표시를 보여 줍니다. */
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

  /* 재생 화면에서만 '지금 재생 중'으로 봅니다(홈으로 나오면 재생이 멈추기 때문). */
  function currentVideoId() {
    if (S.screen !== 'player') return '';
    if (!S.queue || !S.queue.length) return '';
    var it = S.queue[S.index];
    return it ? it.v : '';
  }

  /* 재생 중인 카드만 골라 ▶ 재생 중 배지 + 테두리를 켭니다(그리드를 다시 그리지 않음). */
  function updatePlayingMarks() {
    var d = global.document;
    if (!d) return;
    var cur = currentVideoId();
    var cards = d.querySelectorAll('.vcard');
    for (var i = 0; i < cards.length; i++) {
      var on = !!cur && cards[i].getAttribute('data-v') === cur;
      cards[i].classList.toggle('playing', on);
      cards[i].setAttribute('aria-current', on ? 'true' : 'false');
    }
  }

  function setFilter(key) {
    if (key !== 'all' && !groupInfo(key)) return;
    if (S.filter === key) return;
    S.filter = key;
    renderTabs();
    renderGrid();
  }

  /* ───────────── 듣는 순서 ───────────── */
  function renderQueue() {
    var box = $('queueList');
    if (!box) return;
    if (!S.queue || !S.queue.length) { box.innerHTML = ''; return; }
    var html = '';
    S.queue.forEach(function (it, i) {
      var cls = i < S.index ? 'q past' : (i === S.index ? 'q now' : 'q');
      var mark = i < S.index ? '✓' : (i === S.index ? (S.paused ? '⏸' : (S.playing ? '▶' : '•')) : '');
      html += '<div class="' + cls + '" data-i="' + i + '">' +
        '<span class="qth"><img src="' + thumbUrl(it.v) + '" alt="" loading="lazy" decoding="async">' +
          '<i class="qn">' + (i + 1) + '</i></span>' +
        '<span class="qtx"><b>' + esc(it.t) + '</b><i>' + esc(it.ch || '') + ' · ' + mmss(it.sec) + '</i></span>' +
        '<span class="qm">' + mark + '</span></div>';
    });
    box.innerHTML = html;
  }

  function updateNowPlaying() {
    var it = S.queue && S.queue[S.index];
    setText('qLabel', S.queueLabel || '듣는 순서');
    if (it) {
      setText('npTitle', it.t);
      setText('npMeta', (it.ch || '') + ' · ' + mmss(it.sec));
      setText('npOrder', (S.index + 1) + ' / ' + S.queue.length);
      setText('cTitle', it.t);
      setText('cOrder', (S.index + 1) + ' / ' + S.queue.length + ' · 남은 ' +
        Math.max(0, S.queue.length - S.index - 1) + '곡');
      var left = 0;
      for (var i = S.index; i < S.queue.length; i++) left += (S.queue[i].sec || 0);
      setText('qNote', '남은 ' + (S.queue.length - S.index) + '곡 · ' + minutes(left) + '분');
    } else {
      setText('qNote', '');
    }
    setText('cPlay', S.paused ? '▶️' : '⏸');
    setText('btnPause', S.paused ? '▶️ 다시 재생' : '⏸ 일시정지');
    if (global.document) global.document.body.classList.toggle('is-paused', !!S.paused);
    renderQueue();
    updatePlayingMarks();
  }

  function tickClock() {
    var d = new Date();
    setText('cClock', pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()));
  }
  function startClock() {
    if (S.clockTimer) return;
    tickClock();
    S.clockTimer = global.setInterval(tickClock, 1000) || null;
  }
  function stopClock() {
    if (S.clockTimer) { global.clearInterval(S.clockTimer); S.clockTimer = null; }
  }

  function scrollTop() {
    try { if (typeof global.scrollTo === 'function') global.scrollTo(0, 0); } catch (e) {}
  }

  function setScreen(name) {
    var prev = S.screen;
    S.screen = name;
    show('screenHome', name === 'home');
    show('screenPlayer', name === 'player');
    if (name !== 'player') {
      /* 재생 화면을 벗어나면 전체화면/가로 오버레이를 먼저 걷어 홈 화면이 가려지지 않게 합니다. */
      exitFs();
    }
    if (name === 'home') {
      stopClock();
      setCurtain(false);
      hideFinish();
    }
    if (prev !== name) {
      renderTabs();
      renderGrid();
      scrollTop();
    }
  }

  /* ───────────── 유튜브 플레이어 ───────────── */
  function ensureYT(cb) {
    if (player) { if (typeof cb === 'function') cb(); return; }
    if (S.ytFailed) { if (typeof cb === 'function') cb(); return; }
    if (global.YT && global.YT.Player) { createPlayer(cb); return; }

    var settled = false;
    global.onYouTubeIframeAPIReady = function () { settled = true; createPlayer(cb); };
    var tag = global.document.createElement('script');
    tag.src = YT_API_SRC;
    tag.async = true;
    tag.onerror = function () {
      if (settled) return;
      S.ytFailed = true; showPlayHint(true);
      if (typeof cb === 'function') cb();
    };
    (global.document.head || global.document.body).appendChild(tag);
    global.setTimeout(function () {
      if (settled || player) return;
      if (!(global.YT && global.YT.Player)) {
        S.ytFailed = true; showPlayHint(true);
        if (typeof cb === 'function') cb();
      }
    }, 12000);
  }

  function createPlayer(cb) {
    var host = $('ytFrame');
    if (!host) return;
    try {
      player = new global.YT.Player(host, {
        width: '100%',
        height: '100%',
        videoId: '',
        playerVars: {
          autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1,
          controls: 1, fs: 1, iv_load_policy: 3
        },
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
            /* 영상 하나가 막혀도 코스가 멈추지 않게 다음으로 넘어갑니다.
               마지막 영상이 막힌 경우에는 코스 끝 화면을 띄워 멈추지 않게 합니다. */
            global.setTimeout(function () {
              if (S.index >= S.queue.length - 1) {
                S.playing = false; S.paused = false;
                releaseWakeLock(); updateNowPlaying(); showFinish();
              } else next(true);
            }, 800);
          }
        }
      });
    } catch (err) {
      S.ytFailed = true;
      showPlayHint(true);
      if (typeof cb === 'function') cb();
    }
  }

  function showPlayHint(on) {
    show('playHint', !!on);
  }

  function loadCurrent(autoplay) {
    var it = S.queue[S.index];
    if (!it) return;
    updateNowPlaying();
    if (!player) {
      S.pendingPlay = true;
      ensureYT(function () {
        if (player) { S.pendingPlay = false; loadCurrent(autoplay); }
        else showPlayHint(true);
      });
      return;
    }
    try {
      if (autoplay === false) player.cueVideoById(it.v);
      else player.loadVideoById(it.v);
    } catch (e) { /* 아래 playCurrent 에서 다시 시도 */ }
    if (autoplay !== false) playCurrent();
  }

  function playCurrent() {
    if (!player) return;
    try {
      if (typeof player.playVideo === 'function') player.playVideo();
    } catch (e) {}
    S.playing = true;
    S.paused = false;
    showPlayHint(false);
    updateNowPlaying();
    acquireWakeLock();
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
    if (S.index < S.queue.length - 1) {
      S.index += 1;
      loadCurrent(true);
      updateNowPlaying();
      return;
    }
    S.playing = false;
    S.paused = false;
    releaseWakeLock();
    updateNowPlaying();
    showFinish();
  }

  function next(force) {
    if (!S.queue.length) return;
    if (S.index < S.queue.length - 1) {
      S.index += 1;
      loadCurrent(true);
      updateNowPlaying();
      return;
    }
    if (force) return;
    S.playing = false;
    releaseWakeLock();
    showFinish();
  }

  function prev() {
    if (!S.queue.length) return;
    if (S.index > 0) { S.index -= 1; loadCurrent(true); updateNowPlaying(); }
    else { loadCurrent(true); }
  }

  /* ───────────── 재생 시작 · 코스 전환 ───────────── */
  function start(course) {
    var c = course || S.course || buildCourse(todayStr(), S.variant);
    S.course = c;
    S.queue = c.items.slice();
    S.index = 0;
    S.queueLabel = '🎧 오늘의 코스';
    S.finished = false;
    hideFinish();
    setScreen('player');
    setCurtain(false);
    updateNowPlaying();
    loadCurrent(true);
    /* 유튜브가 첫 프레임을 그릴 시간을 조금 준 뒤 안내를 띄웁니다. */
    global.setTimeout(function () { if (!S.playing) showPlayHint(true); }, 2500);
    return c;
  }

  function restartCourse() {
    return start(S.course || buildCourse(todayStr(), S.variant));
  }

  /* 🔀 랜덤 코스 이어듣기: 듣던 순서 뒤에 새 랜덤 코스를 붙이고 그 첫 영상부터 재생합니다. */
  function randomContinue() {
    S.variant = (S.variant || 0) + 1;
    var c = buildCourse(todayStr(), S.variant);
    var at = (S.queue || []).length;
    S.course = c;
    S.queue = (S.queue || []).concat(c.items.slice());
    S.index = at;
    S.queueLabel = '🔀 랜덤 코스 ' + (S.variant + 1) + '번째';
    S.finished = false;
    hideFinish();
    if (S.screen !== 'player') setScreen('player');
    updateNowPlaying();
    loadCurrent(true);
    return c;
  }

  function changeCourse(opts) {
    opts = opts || {};
    S.variant = (S.variant || 0) + 1;
    var c = buildCourse(todayStr(), S.variant);
    S.course = c;
    if (opts.keepScreen === 'home' || S.screen === 'home') {
      renderHome();
      if (opts.autoplay) start(c);
      return c;
    }
    start(c);
    return c;
  }

  function extendCourse() {
    S.variant = (S.variant || 0) + 1;
    var c = buildCourse(todayStr(), S.variant);
    var atEnd = S.index >= S.queue.length - 1;
    var startAt = S.queue.length;
    S.queue = S.queue.concat(c.items);
    S.course = c;
    S.finished = false;
    hideFinish();
    renderQueue();
    setText('npOrder', (S.index + 1) + ' / ' + S.queue.length);
    if (atEnd || !S.playing) {
      S.index = startAt;
      loadCurrent(true);
    }
    updateNowPlaying();
    return c;
  }

  /* 🎬 썸네일을 눌렀을 때: 그 영상부터, 같은 그룹의 다음 영상들로 자연스럽게 이어집니다. */
  function playItem(v) {
    var item = findItem(v);
    if (!item) return false;
    if (S.screen === 'player' && currentVideoId() === v) {
      if (S.paused) togglePause(); else if (!S.playing) playCurrent();
      return true;
    }
    var fromPlayer = (S.screen === 'player');
    var group = groupItems(item.g);
    var startAt = 0;
    for (var i = 0; i < group.length; i++) { if (group[i].v === v) { startAt = i; break; } }
    var items = [];
    var seg = groupInfo(item.g).seg;
    var acc = 0;
    /* 누른 영상부터 그 그룹의 다음 영상들로 30분쯤 이어 듣습니다(최소 두 곡). */
    for (var j = startAt; j < group.length; j++) {
      if (items.length >= 2 && acc >= PICK_CAP_SEC) break;
      items.push(cloneItem(group[j], seg));
      acc += group[j].sec || 0;
    }
    if (!items.length) items = [cloneItem(item, seg)];

    S.queue = items;
    S.index = 0;
    S.queueLabel = groupInfo(item.g).label + ' 이어듣기';
    S.finished = false;
    hideFinish();
    S.filter = item.g;
    if (S.screen === 'player') { renderTabs(); renderGrid(); }
    setScreen('player');
    setCurtain(false);
    updateNowPlaying();
    loadCurrent(true);
    global.setTimeout(function () { if (!S.playing) showPlayHint(true); }, 2500);
    if (fromPlayer) {
      var pl = global.document.querySelector('.player');
      if (pl && typeof pl.scrollIntoView === 'function') {
        try { pl.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        catch (e) { try { pl.scrollIntoView(); } catch (e2) {} }
      }
    }
    return true;
  }

  function goHome() {
    try { if (player && player.stopVideo) player.stopVideo(); } catch (e) {}
    S.playing = false;
    S.paused = false;
    releaseWakeLock();
    if (S.course) renderHome();
    setScreen('home');
  }

  function showFinish() {
    S.finished = true;
    /* 코스 끝 화면이 전체화면·가로 오버레이 뒤에 가려지지 않게 먼저 걷어냅니다. */
    exitFs();
    setText('fSub', S.queue.length + '개 영상을 다 들었어요. 더 들을까요?');
    show('finish', true);
    setCurtain(false);
  }
  function hideFinish() { show('finish', false); }

  /* ───────────── 커튼 모드 ───────────── */
  function setCurtain(on) {
    S.curtain = !!on;
    var el = $('curtain');
    if (el) el.classList.toggle('open', S.curtain);
    if (global.document) global.document.body.classList.toggle('curtain-on', S.curtain);
    if (S.curtain) { startClock(); updateNowPlaying(); }
    else { stopClock(); }
  }

  /* ───────────── 화면 꽉 채우기 · 가로로 크게 (v4) ─────────────
     · '가로로 크게'는 requestFullscreen() 도 screen.orientation.lock() 도 쓰지 않고,
       CSS position:fixed 90도 회전 오버레이(body.fs-land) 하나만 띄웁니다.
       (reading/index.html 과 같은 방식)
     · resize / orientationchange 에서 회전 상태를 자동으로 켜거나 끄지 않습니다.
       회전은 오직 사용자가 '가로로 크게' · '가로 회전/세로 복귀' · '작게 보기'를 눌렀을 때만 바뀝니다.
       → 가로↔세로가 저절로 반복되는 일이 없습니다. */
  function natFsEl() {
    var d = global.document;
    if (!d) return null;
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
    /* 이미 가로 화면(태블릿)에서는 돌릴 것이 없으므로 오버레이의 회전 버튼을 감춥니다. */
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
    S.fsPseudo = false;
    setFsLand(false);
    global.document.body.classList.remove('fs-on', 'fs-native');
    var n = natFsEl();
    if (n) {
      try { (global.document.exitFullscreen || global.document.webkitExitFullscreen || function () {}).call(global.document); }
      catch (e) {}
    }
  }
  function enterFsLand() {
    if (!global.document || S.screen !== 'player') return;
    var n = natFsEl();
    if (n) {
      try { (global.document.exitFullscreen || global.document.webkitExitFullscreen || function () {}).call(global.document); }
      catch (e) {}
    }
    global.document.body.classList.remove('fs-native');
    S.fsPseudo = true;
    global.document.body.classList.add('fs-on');
    /* 폰·태블릿이 세로일 때만 90도 회전. 이미 가로 화면이면 회전 없이 꽉 채우기만. */
    setFsLand(isPortraitView());
  }
  function toggleFsRot() {
    if (S.fsLand) { setFsLand(false); return; }            /* 세로 복귀: 오버레이는 두고 회전만 해제 */
    if (!isPortraitView()) return;                        /* 이미 가로 화면이면 돌리지 않음 */
    if (!S.fsPseudo && !natFsEl()) { enterFsLand(); return; }
    setFsLand(true);
  }
  function enterFs() {
    /* ⛶ 화면 꽉 채우기: 회전 없이 지금 방향 그대로 전체화면만 */
    if (!global.document || S.screen !== 'player') return;
    if (S.fsPseudo || natFsEl()) return;
    var host = global.document.querySelector('#screenPlayer .player');
    if (!host) return;
    var fn = host.requestFullscreen || host.webkitRequestFullscreen;
    if (!fn) { S.fsPseudo = true; global.document.body.classList.add('fs-on'); return; }
    var p = null;
    try { p = fn.call(host); }
    catch (e) { S.fsPseudo = true; global.document.body.classList.add('fs-on'); return; }
    if (p && typeof p.then === 'function') {
      p.then(function () { global.document.body.classList.add('fs-native'); })
       .catch(function () { S.fsPseudo = true; global.document.body.classList.add('fs-on'); });   /* 기기가 거절하면 오버레이로 */
    } else {
      global.setTimeout(function () {
        if (!global.document) return;
        if (natFsEl()) global.document.body.classList.add('fs-native');
        else { S.fsPseudo = true; global.document.body.classList.add('fs-on'); }
      }, 160);
    }
  }
  function toggleFs() {
    if (S.fsPseudo || natFsEl()) exitFs();
    else enterFs();
  }

  /* ───────────── 화면 꺼짐 방지 (Wake Lock) ───────────── */
  function wakeSupported() {
    return !!(global.navigator && global.navigator.wakeLock && typeof global.navigator.wakeLock.request === 'function');
  }
  function acquireWakeLock() {
    if (S.wakeLock) return;
    if (!wakeSupported()) { S.wakeLockSupported = false; return; }
    S.wakeLockSupported = true;
    try {
      var p = global.navigator.wakeLock.request('screen');
      if (p && typeof p.then === 'function') {
        p.then(function (sentinel) {
          S.wakeLock = sentinel;
          if (sentinel && typeof sentinel.addEventListener === 'function') {
            sentinel.addEventListener('release', function () { S.wakeLock = null; });
          }
        }).catch(function () { S.wakeLock = null; });
      }
    } catch (e) { S.wakeLock = null; }
  }
  function releaseWakeLock() {
    if (!S.wakeLock) return;
    try { S.wakeLock.release(); } catch (e) {}
    S.wakeLock = null;
  }
  function onVisibility() {
    if (!global.document) return;
    if (global.document.visibilityState !== 'visible') return;
    if (!S.playing || S.paused) return;
    /* 화면이 다시 보이면 잠금을 새로 걸어 둡니다(숨는 동안 브라우저가 풀어 놓기 때문). */
    releaseWakeLock();
    acquireWakeLock();
  }

  /* ───────────── 이벤트 연결 ───────────── */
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
    on('btnOtherHome', function () { changeCourse({ keepScreen: 'home' }); });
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
    var ql = $('queueList');
    if (ql) ql.addEventListener('click', function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest('[data-i]') : null;
      if (!row) return;
      var i = parseInt(row.getAttribute('data-i'), 10);
      if (!isNaN(i) && i >= 0 && i < S.queue.length) {
        S.index = i; loadCurrent(true); updateNowPlaying();
      }
    });
    /* 썸네일 카드·큰 탭은 두 화면에 같은 모양으로 그려지므로 문서에서 한 번에 받습니다. */
    if (d && d.addEventListener) {
      d.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        var card = t.closest('.vcard[data-v]');
        if (card) {
          if (ev.preventDefault) ev.preventDefault();
          playItem(card.getAttribute('data-v'));
          return;
        }
        var tab = t.closest('.tab[data-f]');
        if (tab) {
          if (ev.preventDefault) ev.preventDefault();
          setFilter(tab.getAttribute('data-f'));
        }
      });
      d.addEventListener('visibilitychange', onVisibility);
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
        d.addEventListener(ev, function () {
          /* 들어가고 나가는 것만 반영합니다. 회전(fs-land)·오버레이(fs-on) 상태는 여기서 건드리지 않습니다. */
          if (natFsEl()) { d.body.classList.add('fs-native'); return; }
          d.body.classList.remove('fs-native');
        });
      });
    }
  }

  function boot() {
    wire();
    S.variant = 0;
    S.filter = 'all';
    S.course = buildCourse(todayStr(), S.variant);
    renderTabs();
    renderGrid();
    renderHome();
    fsBtnLabel();
    setScreen('home');
    toggleCoursePreview(false);
    tickClock();
    /* 첫 화면에서 미리 플레이어를 준비해 두면, 시작 버튼을 누른 그 순간에
       바로 재생을 걸 수 있어 태블릿에서도 소리와 함께 자동 재생됩니다. */
    ensureYT();
  }

  /* 테스트/다른 화면에서 쓰는 공개 API */
  var App = {
    version: '8.0.0',
    data: DATA,
    catalog: CATALOG,
    groups: GROUPS,
    tabs: TABS,
    state: S,
    todayStr: todayStr,
    buildCourse: buildCourse,
    hashSeed: hashSeed,
    start: start,
    next: next,
    prev: prev,
    togglePause: togglePause,
    changeCourse: changeCourse,
    extendCourse: extendCourse,
    randomContinue: randomContinue,
    restartCourse: restartCourse,
    playItem: playItem,
    setFilter: setFilter,
    goHome: goHome,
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
    renderTabs: renderTabs,
    renderGrid: renderGrid,
    renderQueue: renderQueue,
    updateNowPlaying: updateNowPlaying,
    updatePlayingMarks: updatePlayingMarks,
    toggleCoursePreview: toggleCoursePreview,
    thumbUrl: thumbUrl,
    mmss: mmss,
    esc: esc,
    getPlayer: function () { return player; },
    _internals: { S: S, setScreen: setScreen }
  };
  global.RadioApp = App;

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(window);

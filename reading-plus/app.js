/* 리딩+ 놀이터 — 앱 로직 v10 (2026-12-06)
   · v10: 더빙·오디오북 '완성본 듣기' — 역할 더빙에서 내 대사를 실제 녹음(MediaRecorder → IndexedDB)하고,
         끝나면 상대역은 TTS로 읽어 주는 오디오북 플레이어에서 처음부터 끝까지 끊김 없이 들려줍니다.
         화면은 아이 눈높이로 단순화 — 홈(큰 카드+버튼 3개) · 책 표지(핵심 모드 3개) ·
         따라 읽기(듣기·따라 읽기·이전/다음 + ⚙️ 설정 안으로 보조 옵션) · 더빙·스튜디오·플레이어 집중형.
   · v9: 가윤·강현 남매 성우 오디오북 — 누가 읽을지(가윤/강현/남매) 정하고 문장마다 목소리 주인을 골라
         채점 없이 녹음(MediaRecorder → IndexedDB 보관)한 뒤, 내 목소리 + Web Audio로 만든 잔잔한 배경음이
         어우러진 '가윤·강현 오디오북'으로 이어서 들려줍니다. 엄마·동생한테 들려주기 전용 재생·보관함 포함.
   · v5: 발음을 맞히면(초록) 칭찬을 잠깐 보여 주고 자동으로 다음 문장/다음 쪽으로 넘김
         (읽기·영상 화면 '자동 넘김 ON/OFF' 토글, 기본 ON·localStorage 저장, 직접 넘기면 타이머 취소)
   · v4: 뒤로 가거나 앱을 꺼도 마지막 책·모드·문장·더빙 역할 그대로 이어하기
   · v3: 발음 판정을 아이 목소리에 맞춰 관대하게(judge.js) — 격려 문구를 judge의 message로 표시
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
    uni: { nm: '유니', en: '가윤 · Amy', hi: '오늘도 읽어 볼까?' },
    hyeoni: { nm: '혀니', en: '강현 · Paul', hi: '같이 읽어 볼까?' }
  };

  /* ---------------- 그림(SVG) — 이모지 대신 직접 그린 일러스트 ---------------- */
  var MASCOT = {
    uni: '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><linearGradient id="uMane" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#7CFBE0"/><stop offset=".55" stop-color="#9B7BFF"/><stop offset="1" stop-color="#FF6FAE"/>' +
      '</linearGradient></defs>' +
      '<path d="M36 48c-11 5-17 17-15 31 2 11 9 18 17 21-6-11-6-21-2-29 4-9 5-17 0-23z" fill="url(#uMane)"/>' +
      '<path d="M41 34c-9 0-17 8-19 19 8-7 17-7 23-3 5 4 7 10 6 16 6-5 10-13 8-21-2-7-10-11-18-11z" fill="url(#uMane)" opacity=".92"/>' +
      '<path d="M44 31 38 12c9 2 15 8 17 17z" fill="#FFD9EA"/>' +
      '<path d="M77 31 85 13c-9 1-15 8-18 16z" fill="#FFD9EA"/>' +
      '<path d="M60 7 69 33H51z" fill="#FFC94A"/>' +
      '<path d="M56 20h8M54 26h12" stroke="#DC9C17" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="60" cy="64" rx="30" ry="30" fill="#FFE8F3"/>' +
      '<ellipse cx="60" cy="75" rx="20" ry="15" fill="#FFF7FC"/>' +
      '<ellipse cx="49" cy="59" rx="4.3" ry="5.1" fill="#2B1C33"/>' +
      '<ellipse cx="71" cy="59" rx="4.3" ry="5.1" fill="#2B1C33"/>' +
      '<circle cx="50.6" cy="56.8" r="1.6" fill="#fff"/><circle cx="72.6" cy="56.8" r="1.6" fill="#fff"/>' +
      '<ellipse cx="40" cy="71" rx="5" ry="2.8" fill="#FF9BC4" opacity=".75"/>' +
      '<ellipse cx="80" cy="71" rx="5" ry="2.8" fill="#FF9BC4" opacity=".75"/>' +
      '<circle cx="57" cy="74" r="1.5" fill="#D887AE"/><circle cx="63" cy="74" r="1.5" fill="#D887AE"/>' +
      '<path d="M55 80c3 4 7 4 10 0" stroke="#C96D9A" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '</svg>',
    hyeoni: '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><linearGradient id="dBody" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#6FF0C6"/><stop offset="1" stop-color="#26B992"/>' +
      '</linearGradient></defs>' +
      '<path d="M37 33 40 13 53 26z" fill="#FF6FAE"/>' +
      '<path d="M54 27 59 6 72 25z" fill="#FF6FAE"/>' +
      '<path d="M73 26 82 14 85 33z" fill="#FF6FAE"/>' +
      '<ellipse cx="60" cy="66" rx="32" ry="28" fill="url(#dBody)"/>' +
      '<ellipse cx="60" cy="80" rx="24" ry="14" fill="#9BFFDC"/>' +
      '<circle cx="49" cy="57" r="6.2" fill="#0C2A26"/><circle cx="71" cy="57" r="6.2" fill="#0C2A26"/>' +
      '<circle cx="51" cy="54.6" r="2" fill="#fff"/><circle cx="73" cy="54.6" r="2" fill="#fff"/>' +
      '<circle cx="52" cy="76" r="1.6" fill="#0E6B58"/><circle cx="68" cy="76" r="1.6" fill="#0E6B58"/>' +
      '<path d="M50 83c4 4 9 4 13 0" stroke="#0E6B58" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M40 94c6 4 34 4 40 0" stroke="#1F9E80" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>' +
      '</svg>'
  };
  function mascot(k) { return MASCOT[k === 'hyeoni' ? 'hyeoni' : 'uni']; }
  var ELEPHANT = '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<ellipse cx="13" cy="30" rx="9" ry="12" fill="#A9C4E8"/>' +
    '<ellipse cx="51" cy="30" rx="9" ry="12" fill="#A9C4E8"/>' +
    '<circle cx="32" cy="29" r="15" fill="#C7DBF5"/>' +
    '<path d="M32 37v13c0 5 8 5 8 0v-4" stroke="#C7DBF5" stroke-width="6.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="26" cy="26" r="2.4" fill="#1E2B44"/><circle cx="38" cy="26" r="2.4" fill="#1E2B44"/>' +
    '<circle cx="27" cy="25.2" r=".8" fill="#fff"/><circle cx="39" cy="25.2" r=".8" fill="#fff"/>' +
    '</svg>';

  /* 책 표지 — 브랜드 색 + 직접 그린 글리프 */
  var BRAND_COLOR = {
    tt: '#FF8A5B', raz: '#4EA8DE', ort: '#3DDC97', icr: '#FF6FAE', pyr: '#5CC8FF',
    ngk: '#FFC94A', sch: '#8B7BFF', hr: '#4FD1C5', usb: '#C9A0FF', enp: '#FF94B8', pep: '#FF5FA2'
  };
  var brandColor = function (b) { return BRAND_COLOR[b] || '#4EA8DE'; };
  var GLYPH = {
    tt: '<rect x="10" y="17" width="17" height="12" rx="2.5"/><path d="M27 21h5l4 5v3h-9"/><circle cx="16" cy="31.5" r="3"/><circle cx="32" cy="31.5" r="3"/>',
    raz: '<path d="M10 36 24 11l14 25"/><path d="M17.5 27h13"/>',
    ort: '<path d="M24 8 33 22H15z"/><path d="M24 17 36 31H12z"/><path d="M24 31v8"/>',
    icr: '<circle cx="16.5" cy="17" r="3"/><circle cx="24" cy="14" r="3"/><circle cx="31.5" cy="17" r="3"/><path d="M16 28c0-5 16-5 16 0 0 4.5-4 7-8 7s-8-2.5-8-7z"/>',
    pyr: '<ellipse cx="24" cy="25" rx="9" ry="13"/><path d="M24 22v4M20 34h8"/><circle cx="21" cy="20" r="1.4" fill="#fff"/>',
    ngk: '<circle cx="24" cy="24" r="12"/><path d="M12 24h24"/><path d="M24 12c6 6 6 18 0 24-6-6-6-18 0-24z"/>',
    sch: '<path d="M24 16c-5-3-10-3-13-2v18c3-1 8-1 13 2 5-3 10-3 13-2V14c-3-1-8-1-13 2z"/><path d="M24 16v18"/>',
    hr: '<rect x="10" y="13" width="20" height="6" rx="1.8"/><rect x="12" y="21" width="20" height="6" rx="1.8"/><rect x="9" y="29" width="22" height="6" rx="1.8"/>',
    usb: '<path d="M14 21c0-5 4-9 10-9s10 4 10 9v7c0 5-4 9-10 9s-10-4-10-9z"/><circle cx="20" cy="22" r="2.2"/><circle cx="28" cy="22" r="2.2"/><path d="M23 28l1 2 1-2"/>',
    enp: '<text x="24" y="21" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="15" font-weight="800" fill="#fff" stroke="none" letter-spacing="-.8">E&amp;P</text><path d="M14 27h20"/>',
    pep: '<circle cx="24" cy="24" r="11"/><ellipse cx="24" cy="27" rx="5" ry="4"/><circle cx="22" cy="27" r="1.3" fill="#fff"/><circle cx="26" cy="27" r="1.3" fill="#fff"/><path d="M14 15l3 5M34 15l-3 5"/>'
  };
  function coverSVG(book) {
    var c = brandColor(book.b);
    return '<svg viewBox="0 0 48 48" role="img" aria-label="' + esc(book.t || '') + ' 표지">' +
      '<rect width="48" height="48" fill="' + c + '"/>' +
      '<circle cx="40" cy="7" r="10" fill="#fff" opacity=".14"/>' +
      '<path d="M0 34h48v14H0z" fill="#000" opacity=".14"/>' +
      '<g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".96">' +
      (GLYPH[book.b] || GLYPH.sch) + '</g>' +
      '<rect x="0" y="0" width="4" height="48" fill="#000" opacity=".22"/>' +
      '</svg>';
  }

  /* 별 배지 8종 — 모두 커스텀 SVG */
  var BADGES = [
    { k: 'star', svg: '<path d="M32 6l7.4 15.6L56 24 44 35.4 47 53 32 45l-15 8 3-17.6L8 24l16.6-2.4z" fill="#FFC94A"/><path d="M32 15l4 8.4 8 .8-6 5.6 1.6 8.8L32 34.4 24.4 38.6 26 29.8l-6-5.6 8-.8z" fill="#FFF3C4" opacity=".85"/>' },
    { k: 'shield', svg: '<path d="M32 6l20 6v16c0 14-9 24-20 29-11-5-20-15-20-29V12z" fill="#3FE7C4"/><path d="M32 15l13 4v9c0 9-6 16-13 20-7-4-13-11-13-20v-9z" fill="#0B3B33" opacity=".22"/><path d="M24 32l6 6 11-12" stroke="#04231F" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    { k: 'diamond', svg: '<path d="M32 8l18 14-18 30L14 22z" fill="#5CC8FF"/><path d="M32 8l18 14H14z" fill="#9FE4FF"/><path d="M32 8v44M14 22h36" stroke="#0B2D45" stroke-width="1.4" opacity=".22"/>' },
    { k: 'bolt', svg: '<path d="M37 4 13 36h13l-3 24 24-32H33z" fill="#FFC94A"/><path d="M37 4 13 36h11z" fill="#FFE79B"/>' },
    { k: 'crown', svg: '<path d="M9 23l9 6 6-13 8 13 8-13 6 13 9-6-4 27H13z" fill="#9B7BFF"/><path d="M16 44h33l-1 6H17z" fill="#FFC94A"/><circle cx="9" cy="22" r="3.2" fill="#FFC94A"/><circle cx="55" cy="22" r="3.2" fill="#FFC94A"/><circle cx="32" cy="16" r="3.2" fill="#FFC94A"/>' },
    { k: 'planet', svg: '<circle cx="32" cy="31" r="15" fill="#5CC8FF"/><circle cx="27" cy="26" r="4.2" fill="#B9ECFF" opacity=".8"/><ellipse cx="32" cy="33" rx="27" ry="9" fill="none" stroke="#FFC94A" stroke-width="4" transform="rotate(-18 32 33)"/>' },
    { k: 'heart', svg: '<path d="M32 55C18 45 8 37 8 25a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 12-10 20-24 30z" fill="#FF6FAE"/><path d="M18 22c2-4 6-5 9-2" stroke="#FFD3E6" stroke-width="3" fill="none" stroke-linecap="round"/>' },
    { k: 'trophy', svg: '<path d="M18 10h28v10c0 8-6 14-14 14s-14-6-14-14z" fill="#FFC94A"/><path d="M18 14H10v4c0 6 4 9 9 9M46 14h8v4c0 6-4 9-9 9" stroke="#FFC94A" stroke-width="3.4" fill="none"/><path d="M32 34v10M22 52h20M26 44h12" stroke="#FFC94A" stroke-width="4.4" stroke-linecap="round"/>' },
    { k: 'rocket', svg: '<path d="M32 5c9 7 13 16 13 25l-13 8-13-8c0-9 4-18 13-25z" fill="#5CC8FF"/><circle cx="32" cy="23" r="5" fill="#0B2D45"/><path d="M19 32 12 44l9-3M45 32l7 12-9-3" fill="#FF6FAE"/><path d="M28 42h8l-4 9z" fill="#FFC94A"/>' },
    { k: 'cloud', svg: '<path d="M17 42a10 10 0 0 1 1-19.6A13.5 13.5 0 0 1 43 25a9 9 0 0 1 1 17z" fill="#B9ECFF"/><path d="M22 34h20" stroke="#5CC8FF" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>' },
    { k: 'flower', svg: '<g fill="#FF8AC2"><circle cx="32" cy="14" r="8"/><circle cx="32" cy="50" r="8"/><circle cx="14" cy="32" r="8"/><circle cx="50" cy="32" r="8"/><circle cx="19" cy="19" r="7"/><circle cx="45" cy="19" r="7"/><circle cx="19" cy="45" r="7"/><circle cx="45" cy="45" r="7"/></g><circle cx="32" cy="32" r="9" fill="#FFC94A"/>' },
    { k: 'openbook', svg: '<path d="M32 20c-6-4-13-4-17-2v26c4-2 11-2 17 2 6-4 13-4 17-2V18c-4-2-11-2-17 2z" fill="#8B7BFF"/><path d="M32 20v26" stroke="#3A2A6E" stroke-width="2.4"/><path d="M20 26h7M20 32h7M37 26h7M37 32h7" stroke="#E7E2FF" stroke-width="2.2" stroke-linecap="round"/>' }
  ];
  function badgeIndex(book) {
    var h = 0, id = String(book.id || '');
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 99991;
    return h % BADGES.length;
  }
  function badgeSVG(book, size, idx) {
    var b = BADGES[typeof idx === 'number' && idx >= 0 ? idx % BADGES.length : badgeIndex(book)];
    return '<svg viewBox="0 0 64 64" width="' + (size || 64) + '" height="' + (size || 64) +
      '" role="img" aria-label="별 배지">' + b.svg + '</svg>';
  }

  /* 작은 아이콘 */
  var ICONS = {
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10v16H5.5A1.5 1.5 0 0 1 4 18.5zM14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14z"/>',
    duet: '<path d="M4 6h9v7H8l-4 3zM20 9h-4v6h-4l4 4V15"/><circle cx="8" cy="9.5" r=".9" fill="currentColor"/><circle cx="11" cy="9.5" r=".9" fill="currentColor"/>',
    mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5 15 12l-5 2.5z"/>',
    play: '<path d="M8 5.5 18 12 8 18.5z"/>',
    pause: '<rect x="6.2" y="3.8" width="4.6" height="16.4" rx="1"/><rect x="13.2" y="3.8" width="4.6" height="16.4" rx="1"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12h14v8H5zM12 8v12"/><path d="M12 8C9 8 6.5 6.8 7.5 4.8 8.4 3 11 4 12 8zM12 8c3 0 5.5-1.2 4.5-3.2C15.6 3 13 4 12 8z"/>',
    star: '<path d="M12 3l2.5 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.8 19.6l1.1-6L3.5 9.4l6-.8z"/>',
    speaker: '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>',
    pieces: '<path d="M10 3h4v3a2 2 0 1 0 0 4v3h-4v-2a2 2 0 1 0 0-4z"/><path d="M14 13h3a2 2 0 1 0 4 0h2v4h-3a2 2 0 1 0-4 0h-2z"/>'
  };
  function icon(name, size) {
    return '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- 저장 ---------------- */
  function blankProfile() {
    return { books: {}, stickers: {}, streak: { last: '', n: 0 }, goal: { date: '', done: false }, comboBest: 0, prog: {} };
  }
  function blankState() {
    return {
      v: 2, char: null, rate: 1, lang: 'en-US', auto: true, last: '',
      cast: {},      /* 책마다 누가 읽는지(가윤/강현/남매) + 역할·문장별 목소리 */
      abprog: {},    /* 오디오북 녹음 이어하기 위치 */
      abLast: '',    /* 마지막으로 만든 오디오북 */
      bgm: true,     /* 오디오북 배경음 */
      p: { uni: blankProfile(), hyeoni: blankProfile() }
    };
  }
  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var base = blankState();
    if (!raw || typeof raw !== 'object') return base;
    base.char = raw.char === 'hyeoni' ? 'hyeoni' : (raw.char === 'uni' ? 'uni' : null);
    base.rate = raw.rate === 0.75 ? 0.75 : 1;
    base.lang = raw.lang === 'en-GB' ? 'en-GB' : 'en-US';
    base.auto = raw.auto === false ? false : true;   /* 자동 넘김 — 저장된 값이 없으면 켜진 상태 */
    base.last = typeof raw.last === 'string' ? raw.last : '';
    base.cast = (raw.cast && typeof raw.cast === 'object') ? raw.cast : {};
    base.abprog = (raw.abprog && typeof raw.abprog === 'object') ? raw.abprog : {};
    base.abLast = typeof raw.abLast === 'string' ? raw.abLast : '';
    base.bgm = raw.bgm === false ? false : true;
    ['uni', 'hyeoni'].forEach(function (k) {
      var src = raw.p && raw.p[k];
      if (!src || typeof src !== 'object') return;
      var t = base.p[k];
      t.books = (src.books && typeof src.books === 'object') ? src.books : {};
      t.stickers = (src.stickers && typeof src.stickers === 'object') ? src.stickers : {};
      if (src.streak) { t.streak.last = src.streak.last || ''; t.streak.n = +src.streak.n || 0; }
      if (src.goal) { t.goal.date = src.goal.date || ''; t.goal.done = !!src.goal.done; }
      t.comboBest = +src.comboBest || 0;
      t.prog = (src.prog && typeof src.prog === 'object') ? src.prog : {};
      /* 예전에 받은 별은 받은 순서대로 배지를 돌려 입힙니다(같은 모양이 몰리지 않게) */
      var sIds = Object.keys(t.stickers).sort(function (a, b) {
        return String((t.stickers[a] || {}).at || '').localeCompare(String((t.stickers[b] || {}).at || '')) || String(a).localeCompare(String(b));
      });
      sIds.forEach(function (id, i) {
        if (t.stickers[id] && typeof t.stickers[id].bi !== 'number') t.stickers[id].bi = i % BADGES.length;
      });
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
  function brandOf(b) { return BRANDS[b.b] || { short: b.b.toUpperCase(), n: b.b }; }

  /* ---------------- 이어하기 진행 저장 ----------------
     책마다 마지막으로 보던 모드(read·duet)·문장 위치·더빙 역할을 남겨,
     뒤로 가거나 앱을 꺼도 딱 멈춘 자리에서 이어 갑니다. */
  function progOf(id) {
    var p = P();
    var pr = p.prog && p.prog[id];
    if (!pr || typeof pr !== 'object') return null;
    var i = Math.floor(+pr.i || 0);
    return { mo: pr.mo === 'duet' ? 'duet' : pr.mo === 'video' ? 'video' : 'read', i: i > 0 ? i : 0, role: pr.role === 'g' ? 'g' : 'p', at: +pr.at || 0 };
  }
  function saveProg(id, mo, idx, extra) {
    if (!id) return;
    var p = P();
    if (!p.prog) p.prog = {};
    var prev = p.prog[id] || {};
    p.prog[id] = {
      mo: mo === 'duet' ? 'duet' : mo === 'video' ? 'video' : 'read',
      i: Math.max(0, Math.floor(+idx || 0)),
      role: (extra && extra.role) || prev.role || 'p',
      at: Date.now()
    };
    save();
  }
  function clearProg(id) {
    var p = P();
    if (p.prog && p.prog[id]) { delete p.prog[id]; save(); }
  }
  function bookDone(b) {
    var r = P().books[b.id];
    return !!(r && r.done);
  }
  /* 이어할 지점 — 새로 저장된 진행이 없어도, 예전에 문장을 읽어 둔 책이면 처음 안 읽은 문장부터 */
  function resumePoint(b) {
    var pr = progOf(b.id);
    if (pr) return pr;
    if (!b || !b.s || !b.s.length || bookDone(b)) return null;
    var r = P().books[b.id];
    var readN = r ? Object.keys(r.sc || {}).length : 0;
    if (!readN) return null;
    return { mo: 'read', i: firstUnread(b), role: 'p', at: 0 };
  }
  function progNum(b) {
    var pr = resumePoint(b);
    if (!pr || !b.s || !b.s.length || bookDone(b)) return '';
    return (Math.min(pr.i, b.s.length - 1) + 1) + '/' + b.s.length;
  }
  /* 홈·최근 책에서 바로 이어 열기 */
  function resumeBook(b) {
    if (!b) return;
    var pr = resumePoint(b);
    if (!pr || !b.s || !b.s.length) { openBook(b); return; }
    if (pr.mo === 'video' && b.v) startVideo(b);
    else if (pr.mo === 'duet') startDuet(b, pr.i, pr.role);
    else startRead(b, 'read', pr.i);
  }
  /* 지금 화면의 위치를 즉시 저장 (뒤로 가기·화면 끔·앱 종료) */
  function saveNow() {
    if (rd && rd.book && !rd.queue) saveProg(rd.book.id, rd.mode, rd.idx);
    else if (duet && duet.book) saveProg(duet.book.id, 'duet', duet.idx, { role: duet.child });
    else if (curScreen === 'video' && vs && vs.book && vs.book.s && vs.book.s.length) saveProg(vs.book.id, 'video', vs.idx);
  }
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
    clearAuto();                     /* 화면을 옮기면 예약된 자동 넘김은 취소 */
    /* 성우 오디오북 화면을 떠나면 녹음·재생·배경음을 함께 정리합니다 */
    if (curScreen === 'studio' && id !== 'studio') { try { recordEnd(); } catch (e) {} stopWave(); }
    if (curScreen === 'duet' && id !== 'duet') {
      if (duet && duet.recording) { duet.recording = false; try { recordEnd(); } catch (e) {} }
      stopSpeak(); stopAudio(); stopWave();
    }
    if (curScreen === 'audiobook' && id !== 'audiobook') { try { abClose(); } catch (e) {} }
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
    el.classList.add('active');
    curScreen = id;
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  var toastT = null, toastC = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); clearTimeout(toastC);
    toastT = setTimeout(function () {
      t.classList.remove('on');
      toastC = setTimeout(function () { if (!t.classList.contains('on')) t.textContent = ''; }, 260);
    }, 1900);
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
  function speak(text, rate, onEnd, pitch) {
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
      u.pitch = (typeof pitch === 'number' && pitch > 0) ? pitch : 1.02;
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
  var wv = { ctx: null, raf: null, data: [] };
  function startWaveWithStream(stream, canvasId, onQuiet) {
    stopWave();
    var cv = document.getElementById(canvasId);
    if (!cv || !stream) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      var ctx = new Ctx();
      /* 안드로이드에서 마이크 권한 직후 AudioContext가 suspended로 남는 경우가 있습니다 */
      if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
      var src = ctx.createMediaStreamSource(stream);
      var an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      wv.ctx = ctx;
      var buf = new Uint8Array(an.fftSize);
      wv.data = new Array(28).fill(0);
      cv.classList.remove('hidden');
      var quietSince = 0;
      function draw() {
        if (!wv.ctx) return;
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
            c.fillStyle = v > 0.45 ? '#3FE7C4' : (v > 0.14 ? '#5CC8FF' : 'rgba(150,180,230,.32)');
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
    } catch (e) { /* 파형이 없어도 녹음은 계속 */ }
  }
  function stopWave() {
    if (wv.raf) { cancelAnimationFrame(wv.raf); wv.raf = null; }
    var ctx = wv.ctx; wv.ctx = null;
    try { if (ctx && ctx.state !== 'closed') ctx.close(); } catch (e) {}
    var cvs = document.querySelectorAll('canvas.wave');
    for (var i = 0; i < cvs.length; i++) cvs[i].classList.add('hidden');
  }
  function cleanupStream(stream) {
    if (!stream) return;
    try {
      var ts = stream.getTracks ? stream.getTracks() : [];
      for (var i = 0; i < ts.length; i++) { try { ts[i].stop(); } catch (e) {} }
    } catch (e) {}
  }

  /* ---------------- 듣기 UI(파형 대신 호흡하는 막대) ---------------- */
  var listenUI = 1;
  function setEq(on) {
    var eq = document.getElementById(listenUI === 2 ? 'eqBars2' : listenUI === 3 ? 'eqBars3' : 'eqBars');
    if (eq) eq.classList.toggle('hidden', !on);
    if (!on) setInterim(listenUI, '');
  }
  function setInterim(ui, text) {
    var el = document.getElementById(ui === 2 ? 'liveText2' : ui === 3 ? 'liveText3' : 'liveText');
    if (!el) return;
    if (text) { el.textContent = '“' + text + '”'; el.classList.remove('hidden'); }
    else { el.textContent = ''; el.classList.add('hidden'); }
  }

  /* ---------------- 음성 인식 ---------------- */
  function SRClass() { return window.SpeechRecognition || window.webkitSpeechRecognition; }
  function hasSR() { return !!SRClass(); }
  var SR_ERR = {
    'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'no-mic',
    'network': 'network', 'language-not-supported': 'unsupported'
  };
  var SR_FAIL = {
    denied: '마이크 사용을 허락해 주세요. 주소창 옆 자물쇠에서 마이크를 켜면 돼요.',
    'no-mic': '핸드폰 마이크를 찾지 못했어요. 이어폰을 빼고 다시 해 봐요.',
    'network': '인터넷이 약해서 목소리를 못 알아들었어요. 잠시 뒤 다시!',
    'no-speech': '소리가 안 들렸어요. 핸드폰을 입 가까이 대고 다시 읽어 봐요.',
    'no-result': '잘 못 들었어요. 한 번 더 또박또박!',
    'unsupported': '이 브라우저는 목소리 알아듣기를 못 해요. 직접 읽고 넘어가요.',
    'error': '목소리를 알아듣지 못했어요. 다시 한 번!'
  };
  var listening = false, recog = null, listenToken = 0;
  function stopListen() {
    listening = false;
    listenToken++;                 /* 지금 듣던 인식은 결과를 버립니다(화면 이동·직접 중지) */
    var r = recog; recog = null;
    try { if (r) r.abort(); } catch (e) {}
    setEq(false);
  }
  /* SpeechRecognition 하나로 듣습니다 — getUserMedia를 함께 열지 않아 마이크 충돌이 없습니다.
     안드로이드 크롬 대응(v5):
       ① continuous = false — 안드로이드에서는 continuous = true일 때 "a rug" 같은 1~2낱말을
          final로 올리지 않고 onend로 넘겨 결과를 통째로 잃는 일이 잦습니다.
          말끝 감지와 isFinal은 브라우저에 맡깁니다.
       ② lastInterim — 그래도 isFinal 없이 끝나는 경우가 있어, 마지막 중간 인식 문자열을
          버리지 않고 반드시 채점 후보에 넣습니다(finals가 비어 있어도 구제).
       ③ 아무 소리도 못 듣고 1.2초 안에(또는 no-speech로) 끝나면 다시 누르지 않아도 1회 자동 재시도. */
  function listen(opts) {
    opts = opts || {};
    if (!hasSR()) { if (opts.onFail) opts.onFail('unsupported'); return; }
    var token = listenToken;
    var finals = [], lastInterim = '', ended = false, spoken = false, errCode = '';
    var startedAt = Date.now(), tries = 0, tryStartedAt = startedAt;
    var stopTimer = null, hardTimer = null, retryTimer = null, curR = null;
    /* 짧은 구절(a rug)은 다 읽고도 1.4초를 기다리면 너무 늦어서, 더 빨리 끝낸다 */
    var shortTarget = false;
    try {
      var tWords = opts.target ? J.tokens(opts.target).length : 0;
      shortTarget = tWords > 0 && tWords <= 2;
    } catch (e) {}
    listening = true;

    function clearTimers() {
      clearTimeout(stopTimer); clearTimeout(hardTimer); clearTimeout(retryTimer);
      stopTimer = hardTimer = retryTimer = null;
    }
    function armSilence(ms) {
      clearTimeout(stopTimer);
      stopTimer = setTimeout(function () { try { if (curR) curR.stop(); } catch (e) {} }, ms);
    }
    /* 채점 후보 — final 조각들 + 마지막 중간 인식(isFinal이 안 온 경우의 구명줄) */
    function collectAlts() {
      var alts = [];
      for (var i = 0; i < finals.length; i++) {
        var f = finals[i] && finals[i].trim();
        if (f) alts.push(f);
      }
      var li = (lastInterim || '').trim();
      if (li) {
        var dup = false;
        for (var k = 0; k < alts.length; k++) {
          if (alts[k].toLowerCase() === li.toLowerCase()) { dup = true; break; }
        }
        if (!dup) alts.push(li);
      }
      if (alts.length > 1) alts.push(alts.join(' '));   /* 문장을 끊어 읽어도 전체로도 채점 */
      return alts;
    }
    function finish(forceFail) {
      if (ended) return;
      ended = true;
      clearTimers();
      listening = false;
      if (recog === curR) recog = null;
      if (token !== listenToken) return;   /* 중간에 그만두었으면 조용히 끝냅니다 */
      if (opts.onEnd) opts.onEnd();
      var alts = collectAlts();
      if (alts.length) { if (opts.onResult) opts.onResult(alts, (Date.now() - startedAt) / 1000); return; }
      if (forceFail) { if (opts.onFail) opts.onFail(forceFail); return; }
      if (errCode && SR_ERR[errCode]) { if (opts.onFail) opts.onFail(SR_ERR[errCode]); return; }
      if (opts.onFail) opts.onFail(spoken ? 'no-result' : 'no-speech');
    }
    function startTry() {
      if (ended || token !== listenToken) return;
      tries++;
      tryStartedAt = Date.now();
      var Ctor = SRClass(), r;
      try { r = new Ctor(); } catch (e) { finish('unsupported'); return; }
      curR = r;
      recog = r;
      r.lang = (S.lang === 'en-GB') ? 'en-GB' : 'en-US';
      r.interimResults = true;      /* 말하는 동안 중간 글자를 바로 보여 줍니다 */
      r.continuous = false;         /* 안드로이드 호환: 브라우저가 말끝을 감지해 isFinal을 올리게 */
      r.maxAlternatives = 5;
      r.onstart = function () { if (opts.onState) opts.onState('listening'); };
      r.onaudiostart = function () { spoken = true; armSilence(5000); };
      r.onsoundstart = function () { spoken = true; if (opts.onState) opts.onState('speech'); armSilence(2400); };
      r.onspeechstart = function () { spoken = true; if (opts.onState) opts.onState('speech'); armSilence(2400); };
      r.onspeechend = function () { armSilence(shortTarget ? 900 : 1400); };
      r.onaudioend = function () { armSilence(900); };
      r.onnomatch = function () { armSilence(900); };
      r.onresult = function (ev) {
        spoken = true;
        var interim = '';
        try {
          var from = (typeof ev.resultIndex === 'number') ? ev.resultIndex : 0;
          for (var i = from; i < ev.results.length; i++) {
            var res = ev.results[i];
            if (res.isFinal) {
              for (var a = 0; a < res.length && a < 5; a++) {
                var fa = (res[a] && res[a].transcript) || '';
                if (fa.trim()) finals.push(fa.trim());
              }
            } else interim += (res[0] && res[0].transcript) || '';
          }
        } catch (e) {}
        if (interim) lastInterim = interim;   /* ★ isFinal이 안 와도 이 말은 꼭 채점합니다 */
        if (interim) {
          if (opts.onInterim) opts.onInterim(interim);
          var quick = false;
          if (shortTarget) { try { quick = J.score(opts.target, [interim], null).acc >= 0.85; } catch (e) {} }
          armSilence(quick ? 700 : 1800);
        }
        else if (finals.length) armSilence(650);
      };
      r.onerror = function (ev) {
        errCode = (ev && ev.error) || 'error';
        if (errCode === 'aborted') { ended = true; return; }
        if (errCode === 'no-speech' && (finals.length || lastInterim)) return;
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || errCode === 'audio-capture' || errCode === 'network') {
          try { r.abort(); } catch (e) {}
          finish(SR_ERR[errCode]);
          return;
        }
        armSilence(150);
      };
      r.onend = function () {
        if (ended) return;
        if (token !== listenToken) { finish(''); return; }
        var heardSomething = finals.length > 0 || !!(lastInterim && lastInterim.trim());
        var quick = (Date.now() - tryStartedAt) < 1200;
        var soft = errCode === 'no-speech' || errCode === 'no-result' || !errCode;
        /* 아무 것도 못 듣고 아주 빨리(또는 no-speech로) 끝났으면 딱 한 번 스스로 다시 듣습니다 */
        if (!heardSomething && tries < 2 && soft && (quick || errCode === 'no-speech' || !spoken)) {
          clearTimers();
          listening = true;
          retryTimer = setTimeout(startTry, quick ? 120 : 250);
          return;
        }
        finish('');
      };
      try {
        r.start();
        armSilence(7000);          /* 아무 소리도 없으면 7초 뒤 정리 */
        if (opts.onState && tries === 1) opts.onState('start');
      } catch (e) {
        if (tries < 2) { retryTimer = setTimeout(startTry, 250); return; }
        ended = true; listening = false; recog = null;
        if (opts.onFail) opts.onFail('error');
      }
    }
    /* 전체 한 번 듣기는 최대 14초 */
    hardTimer = setTimeout(function () { try { if (curR) curR.stop(); } catch (e) {} }, 14000);
    startTry();
  }

  /* ---------------- 녹음 ---------------- */
  function canRecord() { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  function pickRecordMime() {
    if (!window.MediaRecorder) return '';
    if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < list.length; i++) { try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {} }
    return '';
  }
  function mapMediaErr(err) {
    var n = (err && (err.name || err.code)) || '';
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return 'denied';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError') return 'no-mic';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'busy';
    if (n === 'OverconstrainedError' || n === 'ConstraintNotSatisfiedError') return 'busy';
    return 'error';
  }
  var REC_FAIL = {
    denied: '마이크 사용을 허락해 주세요. 주소창 옆 자물쇠에서 마이크를 켜 주세요.',
    'no-mic': '핸드폰 마이크를 찾지 못했어요. 이어폰을 빼고 다시 해 봐요.',
    'busy': '다른 앱이 마이크를 쓰고 있어요. 통화·녹음 앱을 닫고 다시 해 봐요.',
    'unsupported': '이 브라우저는 녹음을 지원하지 않아요. 직접 읽고 넘어가요.',
    'empty': '소리가 담기지 않았어요. 마이크 가까이에서 다시 읽어 봐요.',
    'rec-error': '녹음이 중간에 멈췄어요. 한 번 더 해 볼까요?',
    'error': '녹음을 시작하지 못했어요. 한 번 더 해 볼까요?'
  };
  var rec = { obj: null, timer: null, stream: null, perms: null, discard: null };
  var recSeq = 0;
  function recordStart(maxMs, onDone, onFail, opts) {
    opts = opts || {};
    if (!canRecord()) { onFail('unsupported'); return; }
    recordStop();
    var my = ++recSeq;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then(function (stream) {
        var tracks = [];
        try { tracks = stream.getAudioTracks ? stream.getAudioTracks() : []; } catch (e) {}
        if (!tracks.length) { cleanupStream(stream); onFail('no-mic'); return; }
        var mime = pickRecordMime();
        var chunks = [], discarded = false, mr = null;
        try { mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 64000 }) : new MediaRecorder(stream); }
        catch (e) {
          try { mr = new MediaRecorder(stream); } catch (e2) { cleanupStream(stream); onFail('unsupported'); return; }
        }
        rec.obj = mr; rec.stream = stream; rec.discard = function () { discarded = true; };
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onerror = function () {
          cleanupStream(stream);
          if (my !== recSeq || discarded) return;
          clearTimeout(rec.timer); rec.timer = null; rec.obj = null; rec.stream = null; stopWave();
          onFail('rec-error');
        };
        mr.onstop = function () {
          var type = mr.mimeType || mime || 'audio/webm';
          cleanupStream(stream);
          if (my !== recSeq || discarded) return;
          clearTimeout(rec.timer); rec.timer = null; rec.obj = null; rec.stream = null;
          stopWave();
          var blob = new Blob(chunks, { type: type });
          if (!blob.size) { onFail('empty'); return; }
          onDone(URL.createObjectURL(blob), blob);
        };
        try { mr.start(250); } catch (e) { cleanupStream(stream); onFail('rec-error'); return; }
        if (opts.canvas) startWaveWithStream(stream, opts.canvas, opts.onQuiet);
        rec.timer = setTimeout(function () { try { if (mr.state !== 'inactive') mr.stop(); } catch (e) {} }, maxMs || 5000);
      })
      .catch(function (err) { onFail(mapMediaErr(err)); });
  }
  function recordStop() {
    clearTimeout(rec.timer); rec.timer = null;
    if (rec.discard) { try { rec.discard(); } catch (e) {} rec.discard = null; }
    var mr = rec.obj; rec.obj = null;
    var stream = rec.stream; rec.stream = null;
    if (mr && mr.state !== 'inactive') { try { mr.stop(); } catch (e) {} }
    cleanupStream(stream);
    stopWave();
  }
  /* 녹음을 버리지 않고 지금까지 담긴 소리로 끝내기(성우 오디오북에서 마이크를 다시 누를 때) */
  function recordEnd() {
    clearTimeout(rec.timer); rec.timer = null;
    var mr = rec.obj;
    if (mr && mr.state !== 'inactive') { try { mr.stop(); } catch (e) {} }
  }

  /* ---------------- 홈 ---------------- */
  function applyChar() {
    var c = CHARS[S.char || 'uni'];
    $('#homeAv').innerHTML = mascot(S.char || 'uni');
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
    var stN = Object.keys(p.stickers || {}).length;
    var sl = $('#homeStat');
    if (sl) sl.textContent = '읽은 책 ' + done + '권 · 모은 별 ' + stN + '개 · ' + (p.streak.n || 0) + '일 연속';
    renderHomeAudio();

    var last = S.last && byId[S.last] ? byId[S.last] : null;
    var hero = last || recommend();
    var heroResume = false;
    if (!hero) {
      $('#heroK').textContent = '모두 읽었어요';
      $('#heroTitle').textContent = '축하해요!';
      $('#heroMeta').textContent = '읽은 책 ' + done + '권';
      $('#heroCta').textContent = '다시 골라 보기';
    } else {
      var pr = last ? resumePoint(hero) : null;
      heroResume = !!(pr && !bookDone(hero));
      if (heroResume) {
        $('#heroK').textContent = '이어서 읽기';
        $('#heroTitle').textContent = hero.t;
        $('#heroMeta').textContent = (pr.mo === 'duet' ? '역할 더빙' : '따라 읽기') + ' · ' +
          (Math.min(pr.i, hero.s.length - 1) + 1) + '/' + hero.s.length + '문장';
        $('#heroCta').textContent = '이어서 하기';
      } else {
        var r = p.books[hero.id];
        var readN = r ? Object.keys(r.sc || {}).length : 0;
        $('#heroK').textContent = '오늘의 책';
        $('#heroTitle').textContent = hero.t;
        $('#heroMeta').textContent = brandOf(hero).short + ' · ' + hero.l +
          (hero.s.length ? ' · ' + readN + '/' + hero.s.length + '문장' : ' · 영상 따라 말하기');
        $('#heroCta').textContent = '시작하기';
      }
    }
    heroBook = hero;
    $('#heroCard').onclick = function () {
      if (heroBook) { if (heroResume) resumeBook(heroBook); else openBook(heroBook); }
      else { libState.brand = 'all'; renderLib(); show('lib'); }
    };
  }
  var heroBook = null;

  /* ---------------- 책 고르기 ---------------- */
  var libState = { brand: 'all', level: 'all', limit: 40, sentOnly: false, q: '' };
  function brandKeys() {
    var out = [];
    BOOKS.forEach(function (b) { if (out.indexOf(b.b) < 0) out.push(b.b); });
    return out;
  }
  function normQ(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function libMatch(b, q) {
    if (!q) return true;
    var br = BRANDS[b.b];
    var hay = [b.t, b.l, b.lraw || '', b.b, br ? br.n : '', br ? br.short : ''].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }
  function libFiltered() {
    var q = normQ(libState.q);
    return BOOKS.filter(function (b) {
      if (libState.sentOnly && !(b.s && b.s.length)) return false;
      if (libState.brand !== 'all' && b.b !== libState.brand) return false;
      if (libState.level !== 'all' && b.l !== libState.level) return false;
      if (!libMatch(b, q)) return false;
      return true;
    });
  }
  function renderLib() {
    var keys = brandKeys();
    var sentN = SENT_BOOKS.length;
    var q = normQ(libState.q);
    $('#brandChips').innerHTML =
      '<button class="chip' + (libState.brand === 'all' ? ' on' : '') + '" type="button" data-brand="all">전체 <span class="cn">' + BOOKS.length + '</span></button>' +
      '<button class="chip' + (libState.sentOnly ? ' on' : '') + '" type="button" data-sent="1">소리내어 읽기 <span class="cn">' + sentN + '</span></button>' +
      keys.map(function (k) {
        var n = BOOKS.filter(function (b) { return b.b === k; }).length;
        return '<button class="chip' + (libState.brand === k ? ' on' : '') + '" type="button" data-brand="' + k + '">' +
          '<span style="width:8px;height:8px;border-radius:50%;background:' + brandColor(k) + ';display:inline-block;flex:none"></span>' +
          esc(brandOf({ b: k }).short) + ' <span class="cn">' + n + '</span></button>';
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
    $('#libMeta').textContent = (q ? '“' + libState.q.trim() + '” ' : (libState.sentOnly ? '소리내어 읽기 ' : '')) + list.length + '권';
    var slice = list.slice(0, libState.limit);
    var html = slice.map(function (b) {
      var p = P();
      var r = p.books[b.id];
      var readN = r ? Object.keys(r.sc || {}).length : 0;
      var mark = r && r.done ? '<span class="dot">' + icon('star', 15) + '</span>' : (readN ? '<span class="dot">' + icon('book', 14) + '</span>' : '');
      var pn = progNum(b);
      return '<button class="book" type="button" data-open="' + b.id + '">' +
        '<span class="cov">' + coverSVG(b) + '</span>' +
        '<span class="tx"><b>' + esc(b.t) + '</b><span>' + esc(brandOf(b).short + ' · ' + b.l) +
        (b.s.length ? ' · ' + b.s.length + '문장' : ' · 영상') + (pn ? ' · ' + pn + ' 이어하기' : '') + '</span></span>' +
        '<span class="rt">' + mark + (readN && b.s.length ? readN + '/' + b.s.length : '') + '</span>' +
        '</button>';
    }).join('');
    if (list.length > slice.length) {
      html += '<button class="more" type="button" data-more="1">더 보기 (' + (list.length - slice.length) + '권)</button>';
    }
    if (!list.length) html = '<div class="empty">조건에 맞는 책이 없어요.<br>검색어나 단계를 바꿔 보세요.</div>';
    $('#libList').innerHTML = html;
    var sx = $('#libSearchClear');
    if (sx) sx.classList.toggle('hidden', !libState.q);
  }

  /* ---------------- 책 표지 ---------------- */
  var curBook = null;
  function openBook(book) {
    if (!book) return;
    curBook = book;
    S.last = book.id; save();
    $('#bkTitle').textContent = book.t;
    $('#bkMeta').textContent = brandOf(book).short + ' · ' + book.l;
    $('#bkCover').innerHTML = coverSVG(book);
    $('#bkTitle2').textContent = book.t;
    $('#bkMeta2').textContent = brandOf(book).n + ' · ' + book.l + (book.s.length ? ' · ' + book.s.length + '문장' : (book.v ? ' · 영상 1편' : ''));
    var modes = [];
    var sum = aSummary(book.id);
    var pr = resumePoint(book);
    var pn = progNum(book);
    if (sum.n) modes.push({ k: 'listen', em: 'play', t: '🎧 만든 책 듣기', d: '녹음 ' + sum.n + '/' + book.s.length + '문장 · 나머지는 읽어 줘요', cls: 'listen' });
    if (book.s.length) modes.push({ k: 'read', em: 'book', t: '따라 읽기', d: '듣고, 따라 읽고, 별 받기' });
    if (book.mode === 'duet') modes.push({ k: 'duet', em: 'duet', t: '역할 더빙', d: '제럴드·피기와 주고받기' });
    if (book.s.length) modes.push({ k: 'studio', em: 'mic', t: '오디오북 만들기', d: '내 목소리로 한 권을 녹음해요', cls: 'big' });
    if (book.v) modes.push({ k: 'video', em: 'video', t: '영상 따라 말하기', d: book.s.length ? '영상 보며 대본으로 한 줄씩' : '유튜브 영상을 보며 따라 읽어요' });
    var modesHtml = modes.map(function (m) {
      return '<button class="mode' + (m.cls ? ' ' + m.cls : '') + '" type="button" data-mode="' + m.k + '"><span class="em">' + icon(m.em, 22) + '</span>' +
        '<span><b>' + esc(m.t) + '</b><span>' + esc(m.d) + '</span></span><span class="go">›</span></button>';
    }).join('');
    /* 이어할 곳이 있으면 맨 위에 바로가기 — 탭하면 워밍업 건너뛰고 그 문장으로 */
    if (pr && pn) {
      modesHtml =
        '<button class="mode resume" type="button" data-resume="' + book.id + '">' +
        '<span class="em">' + icon('play', 22) + '</span>' +
        '<span><b>이어서 ' + (pr.mo === 'duet' ? '더빙하기' : '읽기') + '</b>' +
        '<span>' + pn + '문장에서 바로 시작해요</span></span><span class="go">›</span></button>' + modesHtml;
    }
    $('#bkModes').innerHTML = modesHtml;
    $('#bkNote').textContent = book.src === '자체작성' ? '※ 자체 작성 대화' : '';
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
    if (sound) {
      wEl.innerHTML = '<span style="color:#FFC94A;display:inline-flex">' + icon('speaker', 58) + '</span>';
    } else wEl.textContent = it.word;
    wEl.className = 'word' + (sound ? ' small' : '');
    $('#warmHint').textContent = sound ? '소리를 듣고 같은 낱말을 찾아요' : '뜻을 골라 보세요';
    $('#warmSpk').innerHTML = icon('speaker', 17) + (sound ? ' 다시 듣기' : ' 낱말 듣기');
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
    else startRead(warm.book, 'read', firstUnread(warm.book));
  }
  function firstUnread(book) {
    var r = recOf(book.id);
    for (var i = 0; i < book.s.length; i++) if (r.sc[i] == null) return i;
    return 0;
  }
  function startMode(book, mode) {
    if (!book) return;
    if (mode === 'cast' || mode === 'studio') { openCast(book); return; }
    if (mode === 'listen') { openAB(book, { auto: true }); return; }
    var pr = resumePoint(book);
    var canResume = !!(pr && !bookDone(book) && book.s && book.s.length);
    if (mode === 'video') { startVideo(book); return; }
    /* 저장된 자리가 있으면 워밍업부터 다시 시키지 않고 그 문장으로 바로 */
    if (canResume) {
      if (mode === 'duet' && pr.mo === 'duet') { startDuet(book, pr.i, pr.role); return; }
      if (mode !== 'duet' && pr.mo !== 'duet') { startRead(book, 'read', pr.i); return; }
    }
    if (mode === 'duet') {
      if (book.w && book.w.length) { warm = buildWarm(book, 'duet'); renderWarm(); show('warm'); }
      else startDuet(book);
      return;
    }
    if (book.s.length && book.w && book.w.length) {
      warm = buildWarm(book, 'read');
      renderWarm();
      show('warm');
      return;
    }
    startRead(book, 'read', firstUnread(book));
  }

  /* ---------------- 자동 넘김 (발음 초록이면 잠깐 칭찬 → 다음 문장) -------------
     · 읽기·영상 화면 도구 줄의 '자동 넘김 ON/OFF' 토글. 기본 ON, localStorage(rp_state_v2)에 저장
     · 초록 판정을 보여 주고 1.15초 쉬었다가 다음 문장/다음 쪽으로 넘깁니다(마지막이면 리포트).
     · 그 사이 이전·다음·뒤로·마이크를 누르면 타이머를 지워 두 번 넘어가지 않게 합니다.
     · 노랑·빨강은 넘기지 않고 그대로 재도전합니다. */
  var AUTO_MS = 1150;
  var autoTimer = null, recWatch = null;
  function autoOn() { return S.auto !== false; }
  function clearAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (recWatch) { clearTimeout(recWatch); recWatch = null; }
  }
  function paintAuto() {
    var on = autoOn();
    [['#btnAuto', '읽기'], ['#vAuto', '영상']].forEach(function (p) {
      var el = $(p[0]);
      if (!el) return;
      el.textContent = '자동 넘김 ' + (on ? 'ON' : 'OFF');
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function toggleAuto() {
    S.auto = !autoOn();
    save();
    clearAuto();
    paintAuto();
    toast(S.auto ? '자동 넘김 켜짐 — 잘 읽으면 다음으로 넘어가요' : '자동 넘김 꺼짐 — 다음 버튼으로 넘어가요');
  }
  function autoAfterGreen(kind) {
    clearAuto();
    if (!autoOn()) return;
    if (kind === 'video') {
      var vb = vs && vs.book, vi = vs && vs.idx;
      if (!vb || !vb.s || !vb.s.length) return;
      autoTimer = setTimeout(function () {
        autoTimer = null;
        if (curScreen !== 'video' || !vs || vs.book !== vb || vs.idx !== vi) return;
        if (vs.idx >= vs.book.s.length - 1) videoDone();
        else vGo(vs.idx + 1);
      }, AUTO_MS);
      return;
    }
    var rb = rd && rd.book, ri = rd && rd.idx;
    if (!rb) return;
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (curScreen !== 'read' || !rd || rd.book !== rb) return;
      var pos = rd.queue ? rd.queue[rd.qpos] : rd.idx;
      if (pos !== ri) return;          /* 그새 다른 문장으로 옮겨 갔으면 넘기지 않음 */
      nextSentence();
    }, AUTO_MS);
  }

  /* 오디오북 만들기 — 내 녹음을 다시 들려준 뒤 끝나면 자동으로 다음 문장 (자동 넘김 ON일 때만) */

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
    var stBox = $('#readSettings');
    if (stBox) { stBox.classList.add('hidden'); var gb = $('#btnSettings'); if (gb) { gb.classList.remove('on'); gb.setAttribute('aria-expanded', 'false'); } }
    S.last = book.id; save();
    /* 최근 읽은 책에도 바로 뜨게 */
    var rr0 = recOf(book.id); rr0.at = today();
    if (!rd.queue) saveProg(book.id, rd.mode, rd.idx);
    show('read');
    renderRead();
  }
  function readTotal() { return rd.queue ? rd.queue.length : rd.book.s.length; }
  function readPos() { return rd.queue ? rd.qpos : rd.idx; }
  function renderRead() {
    var b = rd.book, sn = b.s[rd.idx];
    if (!sn) { finishBook(); return; }
    clearAuto();                       /* 문장이 바뀌면 예약된 자동 넘김은 취소 */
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
    /* the + 모음/자음('더/디') — 읽기 전에 한 줄로 짚어 준다 */
    var thEl = $('#theHint');
    if (thEl) {
      var ths = J.theTips ? J.theTips(sn.e) : [];
      if (ths.length) { thEl.textContent = ths[0].text; thEl.classList.remove('hidden'); }
      else { thEl.textContent = ''; thEl.classList.add('hidden'); }
    }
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
    if (!rd.queue) saveProg(rd.book.id, rd.mode, rd.idx);
    if (!rd.played[rd.idx]) {
      rd.played[rd.idx] = 1;
      setTimeout(function () { if (curScreen === 'read' && rd && rd.idx === (rd.queue ? rd.queue[rd.qpos] : rd.idx)) speak(sn.e, S.rate); }, 420);
    }
  }
  var koOn = false;
  function setActionForMode() {
    var label = $('#micLabel');
    if (!hasSR()) {
      label.textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
      $('#btnSelf').classList.add('on');
      $('#btnCompare').classList.toggle('hidden', !canRecord());
    } else {
      label.textContent = '누르고 따라 읽어요';
    }
  }
  function setMicIdle() {
    var mic = $('#btnMic');
    mic.classList.remove('live', 'rec');
    $('#micLabel').classList.remove('live');
    if (listenUI === 1) setEq(false);
    if (!rd) return;
    if (!hasSR()) $('#micLabel').textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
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
      if (!l.w) return esc(l.text);
      var ipa = ipaOf(l.w);
      return '<b>' + esc(l.w) + '</b>' +
        (ipa ? ' <span style="color:#a4957e;font-weight:800">' + esc(ipa) + '</span>' : '') +
        ' — ' + esc(l.text);
    }).join('<br>');
  }
  /* 틀린 낱말의 교정 팁: CMUdict(묵음·강세) → 규칙 기반 순서
     + the + 모음/자음('더/디') 발음 팁은 문장에 the가 있으면 항상 한 줄 보여 준다. */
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
      /* 틀린 낱말의 '들은 말'이 없을 때: 문장 속 낱말의 음소 팁 */
      var toks = (res.tokens || []);
      for (var i = 0; i < toks.length && lines.length < 2; i++) {
        var w0 = String(toks[i].raw).replace(/[^A-Za-z' -]/g, '').trim();
        if (w0.length < 3) continue;
        var ph0 = J.phonTips(w0, PHON)[0];
        if (ph0) lines.push({ w: w0, text: ph0.text });
      }
    }
    var sn = rd && rd.book && rd.book.s[rd.idx];
    if (sn && J.theTips) {
      J.theTips(sn.e).slice(0, 2).forEach(function (t) { lines.push({ w: '', text: t.text }); });
    }
    if (!lines.length) {
      if (res.grade === 'green') { box.textContent = ''; box.classList.add('hidden'); return; }
      lines.push({ w: '', text: '천천히 한 번 더 또복또복 읽어 볼까요?' });
    }
    box.classList.remove('hidden');
    box.innerHTML = tipHtml(lines);
    lines.forEach(function (l) {
      if (!l.w || ipaOf(l.w)) return;
      dictLookup(l.w).then(function (entry) {
        if (!entry || !entry.ipa || curScreen !== 'read') return;
        box.innerHTML = tipHtml(lines);
      }).catch(function () {});
    });
  }

  function updateLangBtn() {
    var b = $('#btnLang');
    if (!b) return;
    b.textContent = S.lang === 'en-GB' ? 'UK' : 'US';
  }

  function handleResult(alts, seconds) {
    var sn = rd.book.s[rd.idx];
    var res = J.score(sn.e, alts, seconds);
    rd.result = res;
    paintWords(res.tokens);
    var txt = res.message || (res.grade === 'green' ? '정말 잘 읽었어요!' : res.grade === 'yellow' ? '거의 다 맞았어요! 한 번 더 읽어볼까요?' : '한 번 더 천천히 읽어볼까요?');
    showSignal(res.grade, txt);
    if (res.grade !== 'red') {
      rd.combo++;
      if (rd.combo > (P().comboBest || 0)) { P().comboBest = rd.combo; save(); }
      if (rd.combo >= 2) {
        $('#comboPill').classList.remove('hidden');
        $('#comboPill').textContent = rd.combo + ' 연속';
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
    /* 발음을 맞혔으면 잠깐 칭찬을 보여 주고 자동으로 다음 문장으로 */
    if (res.grade === 'green') autoAfterGreen('read');
    else clearAuto();
  }

  function showSignal(grade, text) {
    var el = $('#signal');
    if (el) el.className = 'signal' + (grade ? ' ' + grade : '');
    $('#signalText').textContent = text || '';
    $('#resultLine').classList.remove('hidden');
  }
  function failMic(why) {
    var msg = SR_FAIL[why] || SR_FAIL.error;
    $('#btnSelf').classList.add('on');
    $('#btnCompare').classList.toggle('hidden', !canRecord());
    if (why === 'denied' || why === 'no-mic' || why === 'busy' || why === 'unsupported') {
      toast(msg);
      showSignal('red', '직접 읽고 넘어가도 돼요');
    } else {
      showSignal('red', why === 'no-speech' ? '소리가 안 들렸어요. 다시!' : '한 번 더 읽어 볼까요?');
      $('#tipLine').classList.remove('hidden');
      $('#tipLine').textContent = msg;
    }
  }

  function micAction() {
    if (!rd) return;
    clearAuto();                       /* 다시 읽어 볼 때는 자동 넘김 취소 */
    if (listening) { stopListen(); setMicIdle(); return; }
    if (!hasSR()) { failMic('unsupported'); return; }
    /* TTS·사전 MP3를 완전히 멈추고 살짝 쉬었다가 마이크를 엽니다(오디오 세션 충돌 방지) */
    stopSpeak(); stopAudio();
    var mic = $('#btnMic'), label = $('#micLabel');
    mic.classList.add('live'); label.classList.add('live');
    label.textContent = '듣고 있어요… 크게 읽어 봐요!';
    listenUI = 1; setEq(true); setInterim(1, '');
    setTimeout(function () {
      listen({
        target: rd && rd.book.s[rd.idx] ? rd.book.s[rd.idx].e : '',
        onState: function (s) { if (s === 'speech') label.textContent = '잘 듣고 있어요!'; },
        onInterim: function (txt) { setInterim(1, txt); },
        onEnd: function () { mic.classList.remove('live'); label.classList.remove('live'); setEq(false); },
        onResult: function (alts, seconds) {
          setMicIdle();
          if (alts && alts.length) handleResult(alts, seconds);
          else showSignal('red', '잘 못 들었어요. 다시!');
        },
        onFail: function (why) { setMicIdle(); failMic(why); }
      });
    }, 160);
  }


  function selfMark() {
    clearAuto();
    var r = recOf(rd.book.id);
    if (r.sc[rd.idx] == null) r.sc[rd.idx] = 0.7;
    if (!r.st[rd.idx]) r.st[rd.idx] = 'yellow';
    r.comp[rd.idx] = 1;
    save();
    showSignal('yellow', '스스로 읽었어요!');
    $('#tipLine').classList.add('hidden');
    $('#heardLine').classList.add('hidden');
    var els = $('#senText').querySelectorAll('.w');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('no');
  }

  function playUrl(url) {
    if (!url) return null;
    try { var a = trackAudio(new Audio(url)); a.play(); return a; } catch (e) { return null; }
  }
  function comparePlay() {
    clearAuto();
    var mine = rd && rd.recs[rd.idx];
    var sn = rd && rd.book.s[rd.idx];
    if (!sn) return;
    if (!mine) { speak(sn.e, 0.7); return; }
    var a = playUrl(mine);
    var after = function () { speak(sn.e, S.rate); };
    if (a) a.onended = after; else after();
  }

  /* ---------------- 오디오북 녹음은 성우 스튜디오(scr-studio) 하나로 ----------------
     v10: scr-read의 휘발성 녹음(recStore)을 없앴습니다. 모든 녹음은 문장별 조각으로
     IndexedDB에 저장되어 새로고침·앱 종료 뒤에도 '우리 오디오북'에서 다시 들을 수 있습니다. */

  function nextSentence() {
    clearAuto();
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
    clearAuto();
    stopListen(); stopSpeak();
    if (rd.queue) { if (rd.qpos === 0) return; rd.qpos--; rd.idx = rd.queue[rd.qpos]; }
    else { if (rd.idx === 0) return; rd.idx--; }
    renderRead();
  }

  /* ---------------- 역할 더빙 (내 대사 녹음 → 완성된 더빙 듣기) ----------------
     · 안드로이드 크롬은 MediaRecorder와 SpeechRecognition을 동시에 열면 마이크가 충돌합니다.
       그래서 더빙에서는 SpeechRecognition을 쓰지 않고, 내 차례에 목소리만 녹음합니다.
     · 녹음은 문장 조각으로 IndexedDB에 저장되고, 상대역 대사는 TTS로 읽어 줍니다.
     · 다 읽으면 리포트에서 '🎧 완성된 더빙 듣기'로 내 목소리 + 상대역 TTS를 이어서 듣습니다. */
  var duet = null;
  function startDuet(book, idx, role) {
    curBook = book;
    var start = Math.max(0, Math.min(Math.floor(+idx || 0), book.s.length - 1));
    duet = { book: book, idx: start, child: role === 'g' ? 'g' : 'p', busy: false, recording: false };
    S.last = book.id; save();
    var rd0 = recOf(book.id); rd0.at = today();
    rd0.mode = 'duet';
    saveProg(book.id, 'duet', duet.idx, { role: duet.child });
    show('duet');
    renderDuet();
    stepDuet();
  }
  function duetSn() { return duet && duet.book.s[duet.idx]; }
  function duetMine() { var sn = duetSn(); return !!(sn && sn.spk === duet.child); }
  function duetPartnerName(sn) { return sn && sn.spk === 'p' ? '피기' : '제럴드'; }
  function setDuetIdle() {
    var lb = $('#duetLabel');
    if (!lb || !duet) return;
    var mine = duetMine();
    var clip = aclip(duet.book.id, duet.idx);
    lb.textContent = mine
      ? (clip ? '또 누르면 다시 녹음해요' : '내 차례! 마이크를 눌러 읽어요')
      : duetPartnerName(duetSn()) + '가 읽어 줘요…';
  }
  function renderDuet() {
    var b = duet.book, sn = b.s[duet.idx];
    if (!sn) return;
    $('#duetCnt').textContent = (duet.idx + 1) + '/' + b.s.length;
    $('#duetBar').style.width = Math.round((duet.idx + 1) / Math.max(1, b.s.length) * 100) + '%';
    $('#duetResult').classList.add('hidden');
    stopListen();
    var mine = duetMine();
    var clip = aclip(b.id, duet.idx);
    $('#duetLines').innerHTML =
      '<div class="duetcard' + (mine ? ' me' : '') + '">' +
        '<div class="dwho">' + (mine ? mascot(S.char || 'uni') : ELEPHANT) + '</div>' +
        '<div class="dname">' + (mine ? (CHARS[S.char || 'uni'].nm + ' 차례') : (duetPartnerName(sn) + ' 차례')) + '</div>' +
        '<div class="dtxt">' + esc(sn.e) + '</div>' +
        (koOn ? '<div class="dko">' + esc(sn.k || '') + '</div>' : '') +
      '</div>';
    var mic = $('#duetMic');
    mic.classList.toggle('hidden', !mine);
    mic.classList.remove('rec', 'live');
    mic.innerHTML = icon('mic', 28) + (clip ? ' 다시 녹음' : ' 내 차례 녹음');
    $('#duetNext').textContent = duet.idx >= b.s.length - 1 ? '다 읽었어요 ›' : '다음 ›';
    $('#duetPrev').disabled = duet.idx === 0;
    setDuetIdle();
    saveProg(b.id, 'duet', duet.idx, { role: duet.child });
  }
  function stepDuet() {
    if (!duet) return;
    var b = duet.book;
    if (duet.idx >= b.s.length) { complete(b); return; }
    var sn = duetSn();
    if (sn && sn.spk !== duet.child) {
      duet.busy = true;
      speak(sn.e, S.rate, function () {
        if (!duet) return;
        duet.busy = false;
        if (curScreen !== 'duet') return;
        duet.idx++;
        if (duet.idx >= b.s.length) { complete(b); return; }
        renderDuet();
        stepDuet();
      }, 0.88);
    }
  }
  function playDuetBack(url, i0) {
    var a = playUrl(url);
    var done = false;
    var next = function () {
      if (done) return; done = true;
      if (!duet || duet.idx !== i0 || curScreen !== 'duet') return;
      duet.idx++;
      if (duet.idx >= duet.book.s.length) { complete(duet.book); return; }
      renderDuet();
      stepDuet();
    };
    if (a) { try { a.onended = next; } catch (e) {} }
    var c = aclip(duet && duet.book.id, i0);
    setTimeout(next, ((c && c.ms) || 6000) + 1600);
  }
  function duetMic() {
    if (!duet) return;
    var sn = duetSn();
    if (!sn || sn.spk !== duet.child) return;
    if (duet.recording) { recordEnd(); return; }        /* 녹음 중이면 여기서 끝내기 */
    if (!canRecord()) {
      toast(REC_FAIL.unsupported);
      $('#duetResult').classList.remove('hidden');
      $('#duetSignal').className = 'signal yellow';
      $('#duetText').textContent = '녹음 없이 다음으로 넘어가도 돼요';
      return;
    }
    stopSpeak(); stopAudio();
    var mic = $('#duetMic'), label = $('#duetLabel');
    var i0 = duet.idx, own = S.char || 'uni';
    var words = 0;
    try { words = J.tokens(sn.e).length; } catch (e) {}
    var maxMs = Math.min(12000, Math.max(3500, 1000 + words * 800));
    duet.busy = true; duet.recording = true;
    mic.classList.add('rec'); label.classList.add('live');
    label.textContent = '마이크 준비 중…';
    setTimeout(function () {
      if (!duet || duet.idx !== i0) { if (duet) { duet.busy = false; duet.recording = false; } mic.classList.remove('rec'); return; }
      label.textContent = '녹음 중… 다 읽으면 마이크를 다시 눌러요';
      var started = Date.now();
      recordStart(maxMs, function (url, blob) {
        duet.recording = false; duet.busy = false;
        mic.classList.remove('rec'); label.classList.remove('live');
        var ms = Date.now() - started;
        aSaveClip(duet.book, i0, own, blob, ms);
        var r = recOf(duet.book.id);
        r.mode = 'duet';
        if (r.sc[i0] == null) r.sc[i0] = 0.85;
        if (!r.st[i0]) r.st[i0] = 'yellow';
        r.comp[i0] = 1;
        r.recN = aSummary(duet.book.id).n;
        save();
        label.textContent = '내 목소리 담았어요!';
        $('#duetResult').classList.remove('hidden');
        $('#duetSignal').className = 'signal green';
        $('#duetText').textContent = '잘 읽었어요!';
        mic.innerHTML = icon('mic', 28) + ' 다시 녹음';
        playDuetBack(url, i0);
      }, function (why) {
        duet.recording = false; duet.busy = false;
        mic.classList.remove('rec'); label.classList.remove('live');
        toast(REC_FAIL[why] || REC_FAIL.error);
        setDuetIdle();
      }, {
        canvas: 'wave2',
        onQuiet: function () {
          /* 다 읽고 조용해지면 알아서 녹음을 마칩니다 */
          if (!duet || !rec.obj) return;
          if (Date.now() - started > 1400) {
            try { if ($('#duetLabel')) $('#duetLabel').textContent = '녹음 끝!'; } catch (e) {}
            recordEnd();
          }
        }
      });
    }, 220);
  }
  function duetNext() {
    if (!duet) return;
    stopSpeak(); stopAudio();
    if (duet.recording) { duet.recording = false; recordEnd(); }
    duet.idx++;
    if (duet.idx >= duet.book.s.length) { complete(duet.book); return; }
    renderDuet();
    stepDuet();
  }
  function duetPrev() {
    if (!duet) return;
    stopSpeak(); stopAudio();
    if (duet.recording) { duet.recording = false; recordEnd(); }
    if (duet.idx <= 0) return;
    duet.idx--;
    renderDuet();
    stepDuet();
  }


  /* ---------------- 영상 따라 말하기 (영상 + 페이지별 대본 + 한 줄 발음 체크) ----------------
     유튜브 영상을 위에 두고, 아래에 책에 적힌 영어 대본을 한 쪽(한 줄)씩 띄웁니다.
     · ◀ ▶ · 쪽 목록으로 넘기고, 읽은 쪽은 saveProg(book.id,'video',idx)로 남겨 이어 읽기
     · 🔊 들어보기(TTS) → 🎤 따라 읽기(SpeechRecognition) → RPJudge 3색 신호등·교정 팁 */
  var vid = null, vs = null;
  function vSn() { return vs && vs.book.s && vs.book.s[vs.idx]; }
  function startVideo(book) {
    if (!book || !book.v) { toast('이 책은 영상이 없어요. 직접 읽어 봐요!'); return; }
    clearAuto();
    curBook = book;
    vid = { book: book, recUrl: null };
    var has = !!(book.s && book.s.length);
    var pr = progOf(book.id);
    var start = 0;
    if (has && pr && pr.mo === 'video') start = Math.max(0, Math.min(pr.i, book.s.length - 1));
    vs = { book: book, idx: start, ko: false, tokens: [], result: null };
    $('#videoTitle').textContent = book.t;
    $('#videoFb').textContent = '';
    $('#videoFb').className = 'fb';
    var yt = $('#ytOpen');
    if (yt) yt.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(book.v);
    $('#videoFrame').innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(book.v) +
      '?rel=0&playsinline=1&modestbranding=1" title="' + esc(book.t) +
      '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    $('#vScript').classList.toggle('hidden', !has);
    $('#vNoScript').classList.toggle('hidden', has);
    $('#vNoScriptHelp').classList.toggle('hidden', has);
    /* 대본이 있으면 마지막 쪽의 '다 읽었어요 ›'가 끝내기라서 아래 큰 버튼은 숨깁니다 */
    $('#videoDone').classList.toggle('hidden', has);
    if (has) renderVScript();
    else { stopListen(); stopSpeak(); }
    show('video');
  }
  function renderVScript() {
    if (!vs || !vSn()) return;
    clearAuto();                       /* 쪽이 바뀌면 예약된 자동 넘김은 취소 */
    var b = vs.book, n = b.s.length, sn = b.s[vs.idx];
    stopListen(); stopSpeak();
    $('#vCount').textContent = (vs.idx + 1) + '쪽 / ' + n + '쪽';
    $('#vPrev').disabled = vs.idx === 0;
    $('#vNext').disabled = vs.idx >= n - 1;
    var jump = $('#vJump');
    if (jump.options.length !== n) {
      var html = '';
      for (var i = 0; i < n; i++) {
        var short = String(b.s[i].e || '');
        if (short.length > 26) short = short.slice(0, 26) + '…';
        html += '<option value="' + i + '">' + (i + 1) + '쪽 · ' + esc(short) + '</option>';
      }
      jump.innerHTML = html;
    }
    jump.value = String(vs.idx);
    vs.tokens = J.tokens(sn.e);
    vs.result = null;
    $('#vSen').innerHTML = vs.tokens.map(function (t, i) {
      return '<span class="w" data-w="' + i + '">' + esc(t) + '</span>';
    }).join(' ');
    $('#vSen').querySelectorAll('.w').forEach(function (el) {
      el.onclick = function () {
        var w = vs.tokens[+this.getAttribute('data-w')];
        this.classList.add('tap');
        var self = this;
        setTimeout(function () { self.classList.remove('tap'); }, 400);
        speakWord(w, 0.7);
      };
    });
    $('#vKo').textContent = sn.k || '';
    $('#vKo').classList.toggle('hidden', !vs.ko);
    $('#vKoBtn').classList.toggle('on', vs.ko);
    var th = $('#vThe'), ths = J.theTips ? J.theTips(sn.e) : [];
    if (ths.length) { th.textContent = ths[0].text; th.classList.remove('hidden'); }
    else { th.textContent = ''; th.classList.add('hidden'); }
    $('#vRate').textContent = S.rate === 1 ? '1.0x' : '0.75x';
    $('#vRate').classList.toggle('on', S.rate === 0.75);
    $('#vSignal').className = 'signal';
    $('#vSignalText').textContent = '';
    $('#vResultLine').classList.add('hidden');
    $('#vHeard').classList.add('hidden');
    $('#vTip').classList.add('hidden');
    $('#vMissed').classList.add('hidden');
    $('#vPrevBtn').disabled = vs.idx === 0;
    $('#vNextBtn').textContent = vs.idx >= n - 1 ? '다 읽었어요 ›' : '다음 쪽 ›';
    vMicIdle();
    saveProg(b.id, 'video', vs.idx);
  }
  function vGo(i) {
    if (!vs || !vs.book.s.length) return;
    clearAuto();                       /* 직접 쪽을 넘길 때는 자동 넘김 취소 */
    var n = vs.book.s.length;
    i = Math.max(0, Math.min(i, n - 1));
    if (i === vs.idx) return;
    vs.idx = i;
    renderVScript();
    try { $('#vSen').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
  }
  function vMicIdle() {
    var btn = $('#vMic');
    if (btn) btn.classList.remove('live');
    var lb = $('#vMicLabel');
    if (lb) lb.textContent = '따라 읽기';
    if (listenUI === 3) setEq(false);
  }
  function vPlay() { if (vSn()) speak(vSn().e, S.rate); }
  function vHandleResult(alts, seconds) {
    var sn = vSn();
    if (!sn) return;
    var res = J.score(sn.e, alts, seconds);
    vs.result = res;
    var els = $('#vSen').querySelectorAll('.w');
    for (var i = 0; i < els.length; i++) {
      var t = res.tokens[i];
      els[i].classList.remove('ok', 'part', 'no');
      if (!t) continue;
      if (t.state === 'ok') els[i].classList.add('ok');
      else if (t.state === 'part') els[i].classList.add('part');
      else els[i].classList.add('no');
    }
    $('#vSignal').className = 'signal' + (res.grade ? ' ' + res.grade : '');
    $('#vSignalText').textContent = res.message || (res.grade === 'green' ? '정말 잘 읽었어요!' : res.grade === 'yellow' ? '거의 다 맞았어요! 한 번 더 읽어볼까요?' : '한 번 더 천천히 읽어볼까요?');
    $('#vResultLine').classList.remove('hidden');
    if (res.heard) { $('#vHeard').classList.remove('hidden'); $('#vHeard').textContent = '들은 말: ' + res.heard; }
    vTips(res);
    $('#vMissed').classList.toggle('hidden', !res.tokens.some(function (t) { return t.state !== 'ok'; }));
    var r = recOf(vs.book.id);
    var prev = r.sc[vs.idx];
    if (prev == null || res.acc > prev) r.sc[vs.idx] = res.acc;
    var rank = { green: 3, yellow: 2, red: 1 };
    if (!r.st[vs.idx] || rank[res.grade] > rank[r.st[vs.idx]]) r.st[vs.idx] = res.grade;
    r.comp[vs.idx] = res.completeness;
    if (res.fluency != null) r.flu[vs.idx] = res.fluency;
    save();
    /* 발음을 맞혔으면 잠깐 칭찬을 보여 주고 자동으로 다음 쪽으로 */
    if (res.grade === 'green') autoAfterGreen('video');
    else clearAuto();
  }
  function vTips(res) {
    var box = $('#vTip');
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
      var toks = res.tokens || [];
      for (var i = 0; i < toks.length && lines.length < 2; i++) {
        var w0 = String(toks[i].raw).replace(/[^A-Za-z' -]/g, '').trim();
        if (w0.length < 3) continue;
        var ph0 = J.phonTips(w0, PHON)[0];
        if (ph0) lines.push({ w: w0, text: ph0.text });
      }
    }
    var sn = vSn();
    if (sn && J.theTips) J.theTips(sn.e).slice(0, 2).forEach(function (t) { lines.push({ w: '', text: t.text }); });
    if (!lines.length) {
      if (res.grade === 'green') { box.textContent = ''; box.classList.add('hidden'); return; }
      lines.push({ w: '', text: '천천히 한 번 더 또박또박 읽어 볼까요?' });
    }
    box.classList.remove('hidden');
    box.innerHTML = tipHtml(lines);
  }
  function vMicAction() {
    if (!vs || !vSn()) return;
    clearAuto();                       /* 다시 읽어 볼 때는 자동 넘김 취소 */
    if (listening) { stopListen(); vMicIdle(); return; }
    if (!hasSR()) {
      $('#vSignal').className = 'signal red';
      $('#vSignalText').textContent = '이 브라우저는 목소리 알아듣기를 못 해요';
      $('#vResultLine').classList.remove('hidden');
      toast(SR_FAIL.unsupported);
      return;
    }
    stopSpeak(); stopAudio();
    var btn = $('#vMic'), lb = $('#vMicLabel');
    btn.classList.add('live');
    if (lb) lb.textContent = '듣고 있어요…';
    listenUI = 3; setEq(true); setInterim(3, '');
    setTimeout(function () {
      listen({
        target: vSn() ? vSn().e : '',
        onState: function (s) { if (s === 'speech' && lb) lb.textContent = '듣는 중!' },
        onInterim: function (txt) { setInterim(3, txt); },
        onEnd: function () { btn.classList.remove('live'); if (listenUI === 3) setEq(false); },
        onResult: function (alts, seconds) {
          vMicIdle();
          if (alts && alts.length) vHandleResult(alts, seconds);
          else {
            $('#vSignal').className = 'signal red';
            $('#vSignalText').textContent = '잘 못 들었어요. 다시!';
            $('#vResultLine').classList.remove('hidden');
          }
        },
        onFail: function (why) {
          vMicIdle();
          toast(SR_FAIL[why] || SR_FAIL.error);
          $('#vSignal').className = 'signal red';
          $('#vSignalText').textContent = why === 'no-speech' ? '소리가 안 들렸어요. 다시!' : '한 번 더 읽어 볼까요?';
          $('#vResultLine').classList.remove('hidden');
          if (SR_FAIL[why]) { $('#vTip').classList.remove('hidden'); $('#vTip').textContent = SR_FAIL[why]; }
        }
      });
    }, 160);
  }
  function videoDone() {
    if (!vid) return;
    clearAuto();
    stopListen(); stopSpeak();
    complete(vid.book);
  }

  /* ---------------- 완료·리포트 ---------------- */
  function finishBook() {
    if (!rd || rd.finished) return;
    clearAuto();
    rd.finished = true;
    complete(rd.book);
  }
  function complete(book) {
    var r = recOf(book.id);
    r.done = true;
    r.at = today();
    clearProg(book.id);   /* 끝까지 읽었으니 다음엔 처음부터 */
    save();
    awardAndReport(book);
  }
  function awardAndReport(book) {
    var p = P();
    var first = !p.stickers[book.id];
    if (first) {
      var bi = Object.keys(p.stickers).length % BADGES.length;
      p.stickers[book.id] = { bi: bi, k: BADGES[bi].k, at: today(), t: book.t };
      p.goal.date = today(); p.goal.done = true;
      if (p.streak.last !== today()) {
        p.streak.n = p.streak.last === yesterday() ? (p.streak.n || 0) + 1 : 1;
        p.streak.last = today();
      }
      save();
    }
    showReport(book);
    if (first) toast('새 별을 받았어요!');
  }
  function showReport(book) {
    var r = recOf(book.id);
    var p = P();
    var st = p.stickers[book.id];
    var sum = aSummary(book.id);
    var duetEnd = (r.mode === 'duet');
    $('#rSticker').innerHTML = badgeSVG(book, 116, st && typeof st.bi === 'number' ? st.bi : undefined);
    $('#rTitle').textContent = duetEnd ? '더빙을 끝냈어요!' : '책을 다 읽었어요!';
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
    if (book.s.length && !duetEnd) {
      lights.classList.remove('hidden');
      lights.innerHTML =
        '<span class="light g"><i></i>' + g + '</span>' +
        '<span class="light y"><i></i>' + y + '</span>' +
        '<span class="light r"><i></i>' + red + '</span>';
    } else {
      lights.classList.add('hidden');
    }

    var dims = $('#rDims');
    if (duetEnd && book.s.length) {
      dims.classList.remove('hidden');
      dims.innerHTML =
        dim(Math.round(sum.n / book.s.length * 100), 'mic', '내 목소리') +
        dim(100, 'star', '다 읽음');
    } else if (n) {
      var acc = Math.round(accSum / n * 100);
      var comp = Math.round(compSum / n * 100);
      var flu = fluSum ? Math.round(fluSum / n * 100) : null;
      dims.classList.remove('hidden');
      dims.innerHTML =
        dim(acc, 'target', '정확성') +
        dim(comp, 'pieces', '완성도') +
        (flu == null ? '' : dim(flu, 'star', '유창성'));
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
    var abWrap = $('#rABWrap');
    if (abWrap) abWrap.classList.toggle('hidden', !sum.n);
    $('#btnAlbum').classList.toggle('hidden', !sum.n);
    if (sum.n) {
      var who = (sum.own.uni && sum.own.hyeoni) ? '가윤·강현 남매' : (sum.own.hyeoni ? '강현이' : '가윤이');
      if ($('#btnAB')) $('#btnAB').textContent = duetEnd ? '🎧 완성된 더빙 듣기' : '🎧 완성된 오디오북 듣기';
      if ($('#rABNote')) {
        $('#rABNote').textContent = duetEnd
          ? '내 목소리 ' + sum.n + '문장 · ' + (book.s.length - sum.n) + '문장은 읽어 줘요'
          : who + ' 목소리 ' + sum.n + '/' + book.s.length + '문장 담김';
      }
    }
    reportBook = book;
    show('report');
  }
  function dim(val, ic, name) {
    return '<div class="dim"><span class="ico">' + icon(ic, 16) + '</span><span class="nm">' + name + '</span>' +
      '<span class="bar"><i style="width:' + val + '%"></i></span><span class="val">' + val + '%</span></div>';
  }
  var reportBook = null;

  /* ---------------- 스티커 도감 ---------------- */
  function renderAlbum() {
    var p = P();
    var ids = Object.keys(p.stickers || {});
    $('#albumMeta').textContent = ids.length.toLocaleString('ko-KR') + ' / ' + BOOKS.length.toLocaleString('ko-KR') + '권';
    $('#albumEmpty').classList.toggle('hidden', ids.length > 0);
    var sorted = ids.slice().sort(function (a, b) {
      return (p.stickers[b].at || '').localeCompare(p.stickers[a].at || '');
    });
    var cells = sorted.map(function (id) {
      var s = p.stickers[id];
      var bk = byId[id] || { id: id, t: id };
      return '<div class="cell"><div class="e">' + badgeSVG(bk, 56, typeof s.bi === 'number' ? s.bi : undefined) + '</div><span class="t">' + esc(s.t || bk.t || id) + '</span></div>';
    });
    var target = Math.max(9, cells.length);
    while (cells.length < target) {
      cells.push('<div class="cell lock"><div class="e"><svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="5 6"/><text x="32" y="41" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">?</text></svg></div><span class="t">다음 책에서</span></div>');
    }
    $('#albumGrid').innerHTML = cells.join('');
  }

  /* ============================================================
     가윤·강현 남매 성우 오디오북 (v9)
     · 누가 읽을지(가윤/강현/남매) 정하고, 문장마다 목소리 주인을 고른 뒤
       채점 없이 성우처럼 녹음합니다(MediaRecorder → IndexedDB에 보관).
     · 완성하면 내 목소리 + Web Audio로 직접 만든 잔잔한 배경음이 어우러진
       '가윤·강현 오디오북'으로 이어서 들려줍니다(외부 음원·네트워크 없음).
     ============================================================ */
  var KID = {
    uni: { id: 'uni', nm: '가윤', tag: '가윤이', cls: 'uni', en: 'Amy' },
    hyeoni: { id: 'hyeoni', nm: '강현', tag: '강현이', cls: 'hyeoni', en: 'Paul' }
  };
  function kid(id) { return KID[id === 'hyeoni' ? 'hyeoni' : 'uni']; }
  function ownerName(o) { return kid(o).nm; }
  function ownerTag(o) { return kid(o).tag; }

  /* ---------------- 누가 읽는지(캐스팅) ---------------- */
  function castOf(book) {
    var c = (S.cast && book && S.cast[book.id]) || null;
    if (!c || typeof c !== 'object') c = {};
    var out = {
      who: c.who === 'uni' ? 'uni' : (c.who === 'hyeoni' ? 'hyeoni' : 'both'),
      g: c.g === 'hyeoni' ? 'hyeoni' : 'uni',
      p: c.p === 'uni' ? 'uni' : 'hyeoni',
      first: c.first === 'hyeoni' ? 'hyeoni' : 'uni',
      map: (c.map && typeof c.map === 'object') ? c.map : {}
    };
    if (out.g === out.p) out.p = out.g === 'uni' ? 'hyeoni' : 'uni';   /* 한 사람이 두 역할을 맡지 않게 */
    return out;
  }
  function saveCast(book, c) {
    if (!book) return;
    if (!S.cast) S.cast = {};
    S.cast[book.id] = c; save();
  }
  /* 문장마다 이 문장을 읽는 사람 — 남매면 역할(제럴드/피기) 또는 번갈아, 직접 고른 문장이 우선 */
  function ownerAt(book, idx) {
    var c = castOf(book), i = Math.max(0, Math.floor(+idx || 0));
    if (c.who !== 'both') return c.who;
    var m = c.map[i];
    if (m === 'uni' || m === 'hyeoni') return m;
    var sn = book && book.s && book.s[i];
    if (book && book.mode === 'duet' && sn && sn.spk) {
      if (sn.spk === 'g') return c.g;
      if (sn.spk === 'p') return c.p;
    }
    return (i % 2 === 0) ? c.first : (c.first === 'uni' ? 'hyeoni' : 'uni');
  }

  /* ---------------- 녹음 보관소(IndexedDB) ----------------
     · 앱을 꺼도 남도록 문장별 녹음 조각을 IndexedDB에 저장합니다.
     · IndexedDB를 못 쓰면 이번 실행 동안만 메모리에 담아 둡니다. */
  var ADB = { p: null, db: null, failed: false, mem: {}, url: {} };
  function adbOpen() {
    if (ADB.p) return ADB.p;
    ADB.p = new Promise(function (res) {
      var idb = window.indexedDB;
      if (!idb) { ADB.failed = true; res(false); return; }
      var done = false;
      var to = setTimeout(function () { if (!done) { done = true; ADB.failed = true; res(false); } }, 3000);
      var req;
      try { req = idb.open('rp_audiobook_v1', 1); } catch (e) { done = true; ADB.failed = true; res(false); return; }
      req.onupgradeneeded = function () {
        try {
          var db = req.result;
          if (!db.objectStoreNames.contains('clips')) db.createObjectStore('clips', { keyPath: 'k' });
        } catch (e) {}
      };
      req.onsuccess = function () {
        if (done) return;
        done = true; clearTimeout(to);
        ADB.db = req.result;
        res(true);
      };
      req.onerror = function () { if (done) return; done = true; clearTimeout(to); ADB.failed = true; res(false); };
      req.onblocked = function () { if (done) return; done = true; clearTimeout(to); res(false); };
    });
    return ADB.p;
  }
  function adbLoadAll() {
    return adbOpen().then(function (ok) {
      if (!ok || !ADB.db) return false;
      return new Promise(function (res) {
        try {
          var out = {};
          var tx = ADB.db.transaction('clips', 'readonly');
          var req = tx.objectStore('clips').openCursor();
          req.onsuccess = function () {
            var cur = req.result;
            if (!cur) { ADB.mem = out; res(true); return; }
            var v = cur.value || {};
            if (v.bookId && typeof v.idx === 'number') {
              if (!out[v.bookId]) out[v.bookId] = {};
              out[v.bookId][v.idx] = {
                owner: v.owner === 'hyeoni' ? 'hyeoni' : 'uni',
                blob: v.blob || null, at: +v.at || 0, ms: +v.ms || 0, type: v.type || ''
              };
            }
            cur.continue();
          };
          req.onerror = function () { res(false); };
        } catch (e) { res(false); }
      });
    });
  }
  function aclip(bookId, idx) {
    if (bookId && typeof bookId === 'object') bookId = bookId.id;
    var m = ADB.mem[bookId];
    return (m && m[idx]) || null;
  }
  function aclipUrl(bookId, idx) {
    var c = aclip(bookId, idx);
    if (!c || !c.blob) return '';
    var k = bookId + '#' + idx;
    if (ADB.url[k]) return ADB.url[k];
    try { ADB.url[k] = URL.createObjectURL(c.blob); } catch (e) { return ''; }
    return ADB.url[k];
  }
  function aSaveClip(book, idx, owner, blob, ms) {
    if (!book || !blob) return null;
    var bid = book.id;
    if (!ADB.mem[bid]) ADB.mem[bid] = {};
    var oldKey = bid + '#' + idx;
    if (ADB.url[oldKey]) { try { URL.revokeObjectURL(ADB.url[oldKey]); } catch (e) {} delete ADB.url[oldKey]; }
    var rec2 = {
      owner: owner === 'hyeoni' ? 'hyeoni' : 'uni', blob: blob,
      at: Date.now(), ms: Math.max(0, Math.round(+ms || 0)), type: (blob && blob.type) || ''
    };
    ADB.mem[bid][idx] = rec2;
    S.abLast = bid;
    if (S.abprog && S.abprog[bid]) { S.abprog[bid].i = Math.max(0, Math.floor(+idx || 0)); S.abprog[bid].at = Date.now(); }
    save();
    adbOpen().then(function (ok) {
      if (!ok || !ADB.db) return;
      try {
        var tx = ADB.db.transaction('clips', 'readwrite');
        tx.objectStore('clips').put({
          k: oldKey, bookId: bid, idx: idx, owner: rec2.owner, at: rec2.at, ms: rec2.ms,
          type: rec2.type, title: book.t || '', blob: blob
        });
      } catch (e) {}
    });
    return rec2;
  }
  function aSummary(bookId) {
    if (bookId && typeof bookId === 'object') bookId = bookId.id;
    var m = ADB.mem[bookId] || {}, idxs = [], own = { uni: 0, hyeoni: 0 }, at = 0, ms = 0;
    Object.keys(m).forEach(function (k) {
      var i = +k, r = m[k];
      if (!r) return;
      idxs.push(i);
      own[r.owner === 'hyeoni' ? 'hyeoni' : 'uni']++;
      at = Math.max(at, +r.at || 0);
      ms += +r.ms || 0;
    });
    idxs.sort(function (a, b) { return a - b; });
    return { id: bookId, idxs: idxs, n: idxs.length, own: own, at: at, ms: ms };
  }
  function aBooks() {
    return Object.keys(ADB.mem)
      .filter(function (id) { return !!byId[id]; })
      .map(function (id) { return { book: byId[id], sum: aSummary(id) }; })
      .filter(function (r) { return r.sum.n > 0; })
      .sort(function (a, b) { return b.sum.at - a.sum.at; });
  }
  function aDrop(bookId) {
    if (bookId && typeof bookId === 'object') bookId = bookId.id;
    var m = ADB.mem[bookId] || {};
    Object.keys(m).forEach(function (i) {
      var k = bookId + '#' + i;
      if (ADB.url[k]) { try { URL.revokeObjectURL(ADB.url[k]); } catch (e) {} delete ADB.url[k]; }
    });
    delete ADB.mem[bookId];
    if (S.abprog) delete S.abprog[bookId];
    if (S.abLast === bookId) S.abLast = '';
    save();
    adbOpen().then(function (ok) {
      if (!ok || !ADB.db) return;
      try {
        var tx = ADB.db.transaction('clips', 'readwrite');
        var st = tx.objectStore('clips');
        var req = st.openCursor();
        req.onsuccess = function () {
          var cur = req.result;
          if (!cur) return;
          if (cur.value && cur.value.bookId === bookId) cur.delete();
          cur.continue();
        };
      } catch (e) {}
    });
  }
  function nextMissing(bookId) {
    var b = byId[bookId];
    if (!b || !b.s || !b.s.length) return 0;
    for (var i = 0; i < b.s.length; i++) if (!aclip(bookId, i)) return i;
    var pr = S.abprog && S.abprog[bookId];
    return pr ? Math.max(0, Math.min(+pr.i || 0, b.s.length - 1)) : 0;
  }
  function saveAbProg(id, i) {
    if (!id) return;
    if (!S.abprog) S.abprog = {};
    if (i < 0) delete S.abprog[id];
    else S.abprog[id] = { i: Math.max(0, Math.floor(+i || 0)), at: Date.now() };
    save();
  }

  /* ---------------- 배경음(BGM) — Web Audio로 직접 만듭니다 ----------------
     · Cmaj9–Am9–Fmaj9–G6/9를 아주 느리게 잇는 따뜻한 패드 + 가끔 울리는 작은 종소리.
     · 목소리가 나오는 동안은 살짝 줄여(dock) 말소리가 잘 들리게 합니다. */
  var bgm = { ctx: null, master: null, timer: null, on: false, duck: false, beat: 0, next: 0 };
  var BGM_CHORDS = [
    [48, 55, 59, 62, 64],
    [45, 52, 55, 59, 60],
    [41, 48, 52, 55, 57],
    [43, 50, 53, 55, 57]
  ];
  var BGM_BELLS = [72, 74, 76, 79, 81, 84];
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function bgmCtx() {
    if (bgm.ctx) return bgm.ctx;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      bgm.ctx = new Ctx();
      bgm.master = bgm.ctx.createGain();
      bgm.master.gain.value = 0.0001;
      bgm.master.connect(bgm.ctx.destination);
    } catch (e) { bgm.ctx = null; bgm.master = null; }
    return bgm.ctx;
  }
  function bgmSetDuck(on) {
    bgm.duck = !!on;
    if (!bgm.ctx || !bgm.master) return;
    try {
      var t = bgm.ctx.currentTime, g = bgm.master.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.linearRampToValueAtTime(on ? 0.16 : 0.5, t + (on ? 0.25 : 0.8));
    } catch (e) {}
  }
  function bgmVoice(midi, at, dur, vol, type) {
    if (!bgm.ctx || !bgm.master) return;
    try {
      var ctx = bgm.ctx, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = mtof(midi);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(bgm.master);
      o.start(at); o.stop(at + dur + 0.1);
    } catch (e) {}
  }
  function bgmTick() {
    if (!bgm.on || !bgm.ctx) return;
    var ctx = bgm.ctx;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    var guard = 0;
    while (bgm.next < ctx.currentTime + 1.2 && guard++ < 8) {
      var ch = BGM_CHORDS[bgm.beat % BGM_CHORDS.length], at = bgm.next;
      ch.forEach(function (m) { bgmVoice(m, at, 5.8, 0.05, 'sine'); });
      bgmVoice(ch[0] - 12, at, 6.2, 0.03, 'triangle');
      if (bgm.beat % 2 === 0) {
        bgmVoice(BGM_BELLS[bgm.beat % BGM_BELLS.length], at + 0.9, 1.7, 0.034, 'sine');
        bgmVoice(BGM_BELLS[(bgm.beat + 3) % BGM_BELLS.length], at + 2.9, 1.9, 0.028, 'sine');
      }
      bgm.next += 4.8; bgm.beat++;
    }
  }
  function bgmStart() {
    if (S.bgm === false) return;
    if (!bgmCtx()) return;
    try { if (bgm.ctx.state === 'suspended' && bgm.ctx.resume) bgm.ctx.resume(); } catch (e) {}
    if (!bgm.on) {
      bgm.on = true;
      bgm.next = bgm.ctx.currentTime + 0.2;
      bgm.beat = 0;
      try {
        var t = bgm.ctx.currentTime, g = bgm.master.gain;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0.0001, g.value), t);
        g.linearRampToValueAtTime(bgm.duck ? 0.16 : 0.5, t + 1.6);
      } catch (e) {}
    }
    if (!bgm.timer) bgm.timer = setInterval(bgmTick, 300);
    bgmTick();
  }
  function bgmStop() {
    bgm.on = false;
    if (bgm.timer) { clearInterval(bgm.timer); bgm.timer = null; }
    if (bgm.ctx && bgm.master) {
      try {
        var t = bgm.ctx.currentTime, g = bgm.master.gain;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0.0001, g.value), t);
        g.linearRampToValueAtTime(0.0001, t + 0.5);
      } catch (e) {}
    }
  }

  /* ---------------- 캐스팅 화면 ---------------- */
  var castBook = null;
  function openCast(book) {
    if (!book) return;
    if (!book.s || !book.s.length) { toast('문장이 있는 책에서 오디오북을 만들 수 있어요'); return; }
    castBook = book;
    if (!S.cast || !S.cast[book.id]) saveCast(book, castOf(book));
    renderCast();
    show('cast');
  }
  function roleRowHtml(key, nm, cur) {
    return '<div class="roleline"><span class="rn">' + nm + ' 역</span>' +
      '<div class="rolepick">' +
      ['uni', 'hyeoni'].map(function (k) {
        return '<button type="button" class="rpick ' + k + (cur === k ? ' on' : '') + '" data-role="' + key + '" data-kid="' + k + '">' + ownerTag(k) + '</button>';
      }).join('') +
      '</div></div>';
  }
  function renderCast() {
    var b = castBook;
    if (!b) return;
    var c = castOf(b);
    $('#castTitle').textContent = b.t;
    $('#castMeta').textContent = brandOf(b).short + ' · ' + b.l + ' · ' + b.s.length + '문장';
    $('#castCover').innerHTML = coverSVG(b);
    var opts = [
      { k: 'uni', nm: '가윤', en: 'Amy · 혼자', d: '가윤이가 모든 문장을 읽어요' },
      { k: 'hyeoni', nm: '강현', en: 'Paul · 혼자', d: '강현이가 모든 문장을 읽어요' },
      { k: 'both', nm: '남매 같이', en: '가윤 + 강현', d: '문장마다 역할을 나눠 읽어요' }
    ];
    $('#castWho').innerHTML = opts.map(function (o) {
      var art = o.k === 'both' ? (mascot('uni') + mascot('hyeoni')) : mascot(o.k);
      return '<button class="who ' + o.k + (c.who === o.k ? ' on' : '') + '" type="button" data-who="' + o.k + '">' +
        '<span class="art">' + art + '</span>' +
        '<b>' + o.nm + '</b><span class="en">' + o.en + '</span><span class="d">' + o.d + '</span></button>';
    }).join('');
    var role = $('#castRole');
    if (c.who === 'both') {
      role.classList.remove('hidden');
      role.innerHTML = b.mode === 'duet'
        ? '<div class="roleh">역할 정하기</div>' + roleRowHtml('g', '제럴드', c.g) + roleRowHtml('p', '피기', c.p)
        : '<div class="roleh">먼저 읽는 사람</div><div class="rolepick wide">' +
          '<button type="button" class="rpick uni' + (c.first === 'uni' ? ' on' : '') + '" data-first="uni">가윤이 먼저</button>' +
          '<button type="button" class="rpick hyeoni' + (c.first === 'hyeoni' ? ' on' : '') + '" data-first="hyeoni">강현이 먼저</button>' +
          '</div>';
    } else role.classList.add('hidden');
    if ($('#castListHint')) $('#castListHint').textContent = b.s.length + '문장';
    $('#castList').innerHTML = b.s.map(function (sn, i) {
      var o = ownerAt(b, i);
      return '<button class="cline" type="button" data-own="' + i + '">' +
        '<span class="no">' + (i + 1) + '</span>' +
        '<span class="tx">' + esc(sn.e) + '</span>' +
        '<span class="ow ' + o + '">' + ownerName(o) + '</span></button>';
    }).join('');
    $('#castStart').textContent = c.who === 'both' ? '남매 오디오북 녹음 시작' : ownerName(c.who) + ' 오디오북 녹음 시작';
  }

  /* ---------------- 성우 스튜디오(채점 없는 녹음) ---------------- */
  var studio = null, stKoOn = false;
  function startStudio(book, idx) {
    if (!book || !book.s || !book.s.length) return;
    var i = Math.max(0, Math.min(Math.floor(+idx || 0), book.s.length - 1));
    studio = { book: book, idx: i, url: '', busy: false, started: 0, ms: 0, tick: null };
    stopListen(); stopSpeak(); stopAudio(); bgmStop();
    S.last = book.id; save();
    show('studio');
    renderStudio();
  }
  function studioOwner() { return studio ? ownerAt(studio.book, studio.idx) : 'uni'; }
  function setStudioIdle() {
    var mic = $('#stMic'), lb = $('#stLabel');
    if (!mic) return;
    mic.classList.remove('rec');
    lb.classList.remove('live');
    if (!studio) return;
    if (!canRecord()) { lb.textContent = '이 브라우저는 녹음을 지원하지 않아요 — 건너뛰기로 넘어가요'; return; }
    var have = aclip(studio.book.id, studio.idx);
    lb.textContent = have ? '다시 눌러 새로 녹음하거나, 다음 문장으로 넘어가요' : '마이크를 누르면 바로 녹음돼요';
  }
  function renderStudio() {
    if (!studio) return;
    var b = studio.book, i = studio.idx, sn = b.s[i];
    if (!sn) { finishStudio(); return; }
    stopSpeak(); stopAudio(); stopWave();
    if (studio.tick) { clearInterval(studio.tick); studio.tick = null; }
    studio.url = '';
    var own = studioOwner(), k = kid(own);
    $('#stBook').textContent = b.t;
    $('#stCnt').textContent = (i + 1) + ' / ' + b.s.length;
    $('#stBar').style.width = Math.round(i / Math.max(1, b.s.length) * 100) + '%';
    $('#stWho').className = 'stwho ' + k.cls;
    $('#stWho').innerHTML = '<i class="dot"></i>' + k.tag + ' 차례' +
      (b.mode === 'duet' && sn.spk ? ' · ' + (sn.spk === 'g' ? '제럴드' : '피기') + ' 역' : '');
    studio.tokens = J.tokens(sn.e);
    $('#stSen').innerHTML = studio.tokens.map(function (t, n) {
      return '<span class="w" data-w="' + n + '">' + esc(t) + '</span>';
    }).join(' ');
    $('#stSen').querySelectorAll('.w').forEach(function (el) {
      el.onclick = function () {
        var w = studio && studio.tokens[+this.getAttribute('data-w')];
        this.classList.add('tap');
        var self = this;
        setTimeout(function () { self.classList.remove('tap'); }, 380);
        if (w) speakWord(w, 0.7);
      };
    });
    $('#stKo').textContent = sn.k || '';
    $('#stKo').classList.toggle('hidden', !stKoOn);
    $('#stKoBtn').classList.toggle('on', stKoOn);
    var have = aclip(b.id, i);
    $('#stHave').classList.toggle('hidden', !have);
    if (have) $('#stHave').textContent = ownerTag(have.owner) + ' 목소리가 이미 담겨 있어요 · 다시 녹음하면 새 목소리로 바뀌어요';
    $('#stReplay').classList.toggle('hidden', canRecord() ? !have : !aSummary(b.id).n);
    $('#stNext').textContent = i >= b.s.length - 1 ? '오디오북 완성하기 ›' : '다음 문장 ›';
    $('#stSkip').textContent = i >= b.s.length - 1 ? '이 문장 건너뛰고 완성' : '이 문장 건너뛰기';
    setStudioIdle();
    saveAbProg(b.id, i);
  }
  function studioEndRec() {
    if (studio && studio.tick) { clearInterval(studio.tick); studio.tick = null; }
    recordEnd();
  }
  function studioMic() {
    if (!studio || studio.busy) return;
    if (!canRecord()) { toast(REC_FAIL.unsupported); return; }
    if (rec.obj) { studioEndRec(); return; }          /* 녹음 중이면 여기서 끝내기 */
    stopSpeak(); stopAudio(); bgmStop();
    var mic = $('#stMic'), lb = $('#stLabel');
    var i0 = studio.idx, own = studioOwner();
    var words = 0;
    try { words = J.tokens(studio.book.s[i0].e).length; } catch (e) {}
    var maxMs = Math.min(12000, Math.max(3000, 1000 + words * 700));
    studio.busy = true;
    studio.started = Date.now();
    mic.classList.add('rec'); lb.classList.add('live');
    lb.textContent = '마이크 준비 중…';
    setTimeout(function () {
      if (!studio || studio.idx !== i0) { if (studio) studio.busy = false; mic.classList.remove('rec'); return; }
      lb.textContent = '녹음 중… 다 읽으면 마이크를 다시 눌러요';
      studio.tick = setInterval(function () {
        if (!studio || !rec.obj) return;
        var s = Math.floor((Date.now() - studio.started) / 1000);
        if (lb) lb.textContent = '녹음 중… ' + s + '초 · 다 읽으면 마이크를 다시';
      }, 500);
      recordStart(maxMs, function (url, blob) {
        var ms = Date.now() - studio.started;
        if (studio.tick) { clearInterval(studio.tick); studio.tick = null; }
        studio.busy = false;
        mic.classList.remove('rec'); lb.classList.remove('live');
        aSaveClip(studio.book, i0, own, blob, ms);
        studio.url = url; studio.ms = ms;
        lb.textContent = ownerTag(own) + ' 목소리 담았어요!';
        $('#stHave').classList.remove('hidden');
        $('#stHave').textContent = '방금 녹음했어요 · 마음에 안 들면 다시 녹음해도 돼요';
        $('#stReplay').classList.remove('hidden');
        playStudioBack(url);
        toast(ownerTag(own) + ' 목소리 저장!');
      }, function (why) {
        if (studio.tick) { clearInterval(studio.tick); studio.tick = null; }
        studio.busy = false;
        mic.classList.remove('rec'); lb.classList.remove('live');
        toast(REC_FAIL[why] || REC_FAIL.error);
        setStudioIdle();
      }, {
        canvas: 'stWave',
        onQuiet: function () {
          /* 다 읽고 1.4초쯤 조용하면 알아서 녹음을 마칩니다(2초 안쪽이면 그대로 기다림) */
          if (!studio || !rec.obj) return;
          if (Date.now() - studio.started > 1800) { try { if ($('#stLabel')) $('#stLabel').textContent = '녹음 끝!'; } catch (e) {} studioEndRec(); }
        }
      });
    }, 240);
  }
  function playStudioBack(url) {
    var a = playUrl(url);
    if (!a) return;
    var box = $('#stSen');
    var ws = box ? box.querySelectorAll('.w') : [];
    function paint(f) {
      for (var i = 0; i < ws.length; i++) ws[i].classList.toggle('said', f * ws.length >= i + 0.001);
    }
    paint(0);
    a.ontimeupdate = function () {
      var d = a.duration || 0;
      paint(d ? Math.min(1, a.currentTime / d) : 0.5);
    };
    a.onended = function () {
      paint(1);
      setTimeout(function () { for (var i = 0; i < ws.length; i++) ws[i].classList.remove('said'); }, 900);
    };
  }
  function studioNext() {
    if (!studio) return;
    stopSpeak(); stopAudio(); recordEnd(); stopWave();
    if (studio.tick) { clearInterval(studio.tick); studio.tick = null; }
    studio.busy = false;
    if (studio.idx >= studio.book.s.length - 1) { finishStudio(); return; }
    studio.idx++;
    renderStudio();
  }
  function finishStudio() {
    var b = studio && studio.book;
    if (!b) return;
    stopSpeak(); stopAudio(); recordEnd(); stopWave(); bgmStop();
    var r = recOf(b.id); r.at = today(); save();
    saveAbProg(b.id, -1);
    S.abLast = b.id; save();
    var sum = aSummary(b.id);
    studio = null;
    if (!sum.n) { toast('아직 담은 목소리가 없어요'); renderHome(); show('home'); return; }
    openAB(b, { auto: true, from: 0 });
  }

  /* ---------------- 가윤·강현 오디오북 플레이어 ---------------- */
  var ab = { book: null, pos: 0, playing: false, audio: null, timer: null, ttsTimer: null, gift: false, tokens: [], back: 'home' };
  function openAB(book, opts) {
    opts = opts || {};
    if (!book || !book.s || !book.s.length) return;
    abClose();
    ab.book = book;
    ab.gift = !!opts.gift;
    ab.playing = false;
    ab.warned = false;
    ab.pos = Math.max(0, Math.min(Math.floor(+opts.from || 0), book.s.length - 1));
    ab.back = curScreen === 'audiobook' ? 'shelf' : curScreen;
    S.abLast = book.id; save();
    renderAB();
    show('audiobook');
    if (opts.auto !== false) {
      setTimeout(function () {
        if (ab.book === book && curScreen === 'audiobook' && !ab.playing) abPlay();
      }, 420);
    }
  }
  function abClose() {
    ab.playing = false;
    if (ab.timer) { clearTimeout(ab.timer); ab.timer = null; }
    if (ab.ttsTimer) { clearInterval(ab.ttsTimer); ab.ttsTimer = null; }
    stopSpeak();
    if (ab.audio) {
      try { ab.audio.onended = null; ab.audio.onerror = null; ab.audio.ontimeupdate = null; ab.audio.pause(); } catch (e) {}
      ab.audio = null;
    }
    bgmStop();
  }
  function paintABPlay() {
    var b = $('#abPlay');
    if (!b) return;
    b.innerHTML = ab.playing ? icon('pause', 30) : icon('play', 30);
    b.setAttribute('aria-label', ab.playing ? '잠시 멈춤' : '재생');
    b.classList.toggle('on', ab.playing);
    var pl = $('#abPlaying');
    if (pl) pl.classList.toggle('hidden', !ab.playing);
  }
  function renderAB() {
    var b = ab.book;
    if (!b) return;
    var sum = aSummary(b.id);
    $('#abCover').innerHTML = coverSVG(b);
    $('#abTitle').textContent = b.t;
    var who = (sum.own.uni && sum.own.hyeoni) ? '가윤·강현 남매'
      : (sum.own.hyeoni ? '강현이' : '가윤이');
    $('#abMeta').textContent = (sum.n ? who + ' 목소리 ' : '') + sum.n + '/' + b.s.length + '문장' + (sum.n < b.s.length ? ' · 나머지는 읽어 줘요' : '');
    $('#abGift').classList.toggle('hidden', !ab.gift);
    $('#abBgm').classList.toggle('on', S.bgm !== false);
    $('#abBgm').setAttribute('aria-pressed', S.bgm !== false ? 'true' : 'false');
    $('#abBgm').textContent = '배경음 ' + (S.bgm !== false ? 'ON' : 'OFF');
    if ($('#abLinesHint')) $('#abLinesHint').textContent = b.s.length + '문장';
    $('#abLines').innerHTML = b.s.map(function (sn, i) {
      var r = aclip(b.id, i);
      var o = r ? r.owner : ownerAt(b, i);
      return '<button type="button" class="abline' + (r ? ' has' : ' miss') + '" data-abline="' + i + '">' +
        '<span class="ow ' + (r ? o : 'none') + '">' + (r ? ownerName(o) : '읽어줌') + '</span>' +
        '<span class="tx">' + esc(sn.e) + '</span></button>';
    }).join('');
    $('#abEnd').classList.add('hidden');
    paintAB(ab.pos);
    paintABPlay();
  }
  function paintAB(i) {
    var b = ab.book;
    if (!b) return;
    var sn = b.s[i];
    if (!sn) return;
    var r = aclip(b.id, i), o = r ? r.owner : ownerAt(b, i);
    ab.tokens = J.tokens(sn.e);
    $('#abNow').innerHTML = '<span class="abwho ' + (r ? o : 'none') + '">' +
      (r ? ownerTag(o) + ' 목소리' : '읽어 주는 목소리') + '</span>' +
      '<div class="absen">' + ab.tokens.map(function (t, n) { return '<span class="w" data-w="' + n + '">' + esc(t) + '</span>'; }).join(' ') + '</div>' +
      '<div class="abko">' + esc(sn.k || '') + '</div>';
    $('#abCount').textContent = (i + 1) + ' / ' + b.s.length;
    $('#abBar').style.width = Math.round((i + 1) / Math.max(1, b.s.length) * 100) + '%';
    var lines = $('#abLines') ? $('#abLines').querySelectorAll('.abline') : [];
    for (var k = 0; k < lines.length; k++) {
      var on = +lines[k].getAttribute('data-abline') === i;
      lines[k].classList.toggle('on', on);
      if (on) { try { lines[k].scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    }
  }
  function abPaintWords(f) {
    var box = $('#abNow');
    if (!box) return;
    var ws = box.querySelectorAll('.w');
    for (var i = 0; i < ws.length; i++) ws[i].classList.toggle('said', f * ws.length > i);
  }
  function abPlay() {
    var b = ab.book;
    if (!b) return;
    if (ab.pos >= b.s.length) ab.pos = 0;
    if (ab.playing) return;
    ab.playing = true;
    paintABPlay();
    bgmStart();
    abStep(true);
  }
  /* 이 문장을 누가 읽는지 — 상대역(녹음 없는 문장)은 낮은 목소리 TTS로 읽어 줍니다 */
  function abChild(b) {
    var m = (b && ADB.mem[b.id]) || {}, cnt = { uni: 0, hyeoni: 0 };
    Object.keys(m).forEach(function (k) {
      var r = m[k];
      if (r) cnt[r.owner === 'hyeoni' ? 'hyeoni' : 'uni']++;
    });
    if (cnt.uni || cnt.hyeoni) return cnt.hyeoni > cnt.uni ? 'hyeoni' : 'uni';
    return S.char || 'uni';
  }
  function abLinePitch(b, i) {
    if (!b || b.mode !== 'duet') return 0;
    var sn = b.s[i];
    if (!sn || !sn.spk) return 0;
    var c = castOf(b);
    var who = sn.spk === 'g' ? c.g : c.p;
    return who === abChild(b) ? 0 : 0.86;
  }
  /* 녹음이 없는 문장은 TTS로 이어 읽습니다 — 가윤/강현 목소리와 자연스럽게 번갈아 들려요 */
  function abSpeakLine(i) {
    var b = ab.book, sn = b && b.s[i];
    if (!sn) { ab.pos++; abStep(); return; }
    var words = (ab.tokens && ab.tokens.length) || 1;
    var est = Math.max(1200, words * 430 + 500);
    var t0 = Date.now();
    bgmSetDuck(true);
    abPaintWords(0);
    if (ab.ttsTimer) { clearInterval(ab.ttsTimer); ab.ttsTimer = null; }
    ab.ttsTimer = setInterval(function () {
      if (!ab.playing) return;
      abPaintWords(Math.min(1, (Date.now() - t0) / est));
    }, 120);
    speak(sn.e, S.rate, function () {
      if (ab.ttsTimer) { clearInterval(ab.ttsTimer); ab.ttsTimer = null; }
      if (!ab.playing) return;
      bgmSetDuck(false);
      abPaintWords(1);
      ab.timer = setTimeout(function () {
        ab.timer = null;
        if (!ab.playing) return;
        ab.pos++; abStep();
      }, 420);
    }, abLinePitch(b, i));
  }
  function abStep() {
    var b = ab.book;
    if (!b) return;
    if (ab.timer) { clearTimeout(ab.timer); ab.timer = null; }
    if (ab.pos >= b.s.length) { abFinish(); return; }
    paintAB(ab.pos);
    var url = aclipUrl(b.id, ab.pos);
    if (!url) { abSpeakLine(ab.pos); return; }
    var a = playUrl(url);
    ab.audio = a;
    if (!a) { ab.pos++; abStep(); return; }
    bgmSetDuck(true);
    var durMs = (aclip(b.id, ab.pos) || {}).ms || 3000;
    a.ontimeupdate = function () {
      var d = a.duration || (durMs / 1000);
      abPaintWords(d ? Math.min(1, a.currentTime / d) : 0);
    };
    a.onended = function () {
      ab.audio = null;
      bgmSetDuck(false);
      abPaintWords(1);
      ab.timer = setTimeout(function () {
        ab.timer = null;
        if (!ab.playing) return;
        ab.pos++; abStep();
      }, 520);
    };
    a.onerror = function () {
      ab.audio = null; bgmSetDuck(false);
      if (!ab.playing) return;
      ab.pos++; abStep();
    };
    var pr = a.play();
    if (pr && pr.catch) pr.catch(function () {
      /* 자동재생이 막힌 브라우저(아이폰 등) — 재생 버튼을 누르면 됩니다 */
      if (!ab.warned) { ab.warned = true; toast('재생 버튼을 누르면 오디오북이 시작돼요'); }
    });
  }
  function abPause() {
    ab.playing = false;
    if (ab.timer) { clearTimeout(ab.timer); ab.timer = null; }
    if (ab.ttsTimer) { clearInterval(ab.ttsTimer); ab.ttsTimer = null; }
    stopSpeak();
    if (ab.audio) {
      try { ab.audio.onended = null; ab.audio.ontimeupdate = null; ab.audio.pause(); } catch (e) {}
      ab.audio = null;
    }
    bgmSetDuck(false);
    bgmStop();
    paintABPlay();
  }
  function abToggle() { if (ab.playing) abPause(); else abPlay(); }
  function abGo(i) {
    if (!ab.book) return;
    var was = ab.playing;
    abPause();
    ab.pos = Math.max(0, Math.min(Math.floor(+i || 0), ab.book.s.length - 1));
    paintAB(ab.pos);
    if (was) abPlay();
  }
  function abFinish() {
    ab.playing = false;
    paintABPlay();
    bgmStop();
    var b = ab.book;
    if (!b) return;
    var sum = aSummary(b.id);
    $('#abEnd').classList.remove('hidden');
    $('#abEndTitle').textContent = ab.gift ? '엄마·동생한테 다 들려줬어요!' : '오디오북을 다 들었어요!';
    $('#abEndMsg').textContent = sum.n >= b.s.length
      ? '우리 목소리로 만든 한 권이 완성됐어요.'
      : '녹음 ' + sum.n + '문장과 읽어 주는 ' + (b.s.length - sum.n) + '문장을 다 들었어요.';
    $('#abMore').classList.toggle('hidden', sum.n >= b.s.length);
  }
  function abToggleBgm() {
    S.bgm = S.bgm === false ? true : false;
    save();
    $('#abBgm').classList.toggle('on', S.bgm !== false);
    $('#abBgm').setAttribute('aria-pressed', S.bgm !== false ? 'true' : 'false');
    $('#abBgm').textContent = '배경음 ' + (S.bgm !== false ? 'ON' : 'OFF');
    if (S.bgm === false) bgmStop();
    else if (ab.playing) bgmStart();
  }
  function abBack() {
    var to = ab.back;
    abPause();
    if (to === 'report' && reportBook) { showReport(reportBook); return; }
    if (to === 'shelf') { renderShelf(); show('shelf'); return; }
    if (to === 'book' && (curBook || ab.book)) { openBook(curBook || ab.book); return; }
    if (to === 'cast' && castBook) { openCast(castBook); return; }
    renderHome(); show('home');
  }

  /* ---------------- 오디오북 보관함 ---------------- */
  function renderShelf() {
    var rows = aBooks();
    var meta = $('#shelfMeta');
    if (meta) meta.textContent = rows.length ? rows.length + '권 · 우리 목소리로 만든 책' : '책 한 권으로 시작해 보세요';
    var box = $('#shelfList');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<div class="empty">아직 만든 오디오북이 없어요.<br>책을 골라 <b>가윤·강현 오디오북</b>을 녹음해 보세요.<br><span class="tiny">짧은 책부터 하면 금방 완성돼요.</span></div>' +
        '<button class="btn small" type="button" data-abstart="1" style="margin-top:6px">짧은 책으로 첫 오디오북 만들기</button>';
      return;
    }
    box.innerHTML = '<button class="abnew" type="button" data-abstart="1">+ 새 오디오북 만들기</button>' + rows.map(function (r) {
      var b = r.book, s = r.sum;
      var who = (s.own.uni && s.own.hyeoni) ? '가윤·강현 남매' : (s.own.hyeoni ? '강현이' : '가윤이');
      var done = s.n >= b.s.length;
      return '<div class="abcard">' +
        '<button class="main" type="button" data-abopen="' + b.id + '">' +
          '<span class="cov">' + coverSVG(b) + '</span>' +
          '<span class="tx"><b>' + esc(b.t) + '</b>' +
            '<span class="sm">' + who + ' 목소리 · ' + s.n + '/' + b.s.length + '문장' + (done ? ' · 완성!' : '') + '</span>' +
            '<span class="chips"><i class="uni">가윤 ' + s.own.uni + '</i><i class="hyeoni">강현 ' + s.own.hyeoni + '</i></span>' +
          '</span><span class="go">' + icon('play', 20) + '</span>' +
        '</button>' +
        '<div class="acts">' +
          '<button type="button" class="act gift" data-abgift="' + b.id + '">엄마·동생한테 들려주기</button>' +
          '<button type="button" class="act" data-abrec="' + b.id + '">' + (done ? '다시 녹음' : '이어서 녹음') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }
  function renderHomeAudio() {
    var wrap = $('#homeAudio');
    if (!wrap) return;
    var rows = aBooks();
    if (!rows.length) { wrap.classList.add('hidden'); wrap.innerHTML = ''; return; }
    var r = rows[0], b = r.book, s = r.sum;
    var who = (s.own.uni && s.own.hyeoni) ? '가윤·강현 남매' : (s.own.hyeoni ? '강현이' : '가윤이');
    wrap.classList.remove('hidden');
    wrap.innerHTML = '<div class="hah">우리 오디오북 <span>NEW</span></div>' +
      '<button class="hal" type="button" data-abopen="' + b.id + '">' +
        '<span class="cov">' + coverSVG(b) + '</span>' +
        '<span class="tx"><b>' + esc(b.t) + '</b><span>' + who + ' · ' + s.n + '/' + b.s.length + '문장</span></span>' +
        '<span class="go">' + icon('play', 18) + '</span></button>' +
      '<button class="hag" type="button" data-abgift="' + b.id + '">엄마·동생한테 들려주기</button>';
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
    $('#btnShelf').onclick = function () { renderShelf(); show('shelf'); };

    /* ---- 가윤·강현 성우 오디오북 ---- */
    $('#castBack').onclick = function () {
      if (castBook) openBook(castBook);
      else { renderHome(); show('home'); }
    };
    $('#scr-cast').addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-who],[data-role],[data-first],[data-own]') : null;
      if (!t || !castBook) return;
      var c = castOf(castBook);
      if (t.hasAttribute('data-who')) {
        c.who = t.getAttribute('data-who');
        saveCast(castBook, c); renderCast(); return;
      }
      if (t.hasAttribute('data-role')) {
        var key = t.getAttribute('data-role'), v = t.getAttribute('data-kid');
        if (key === 'g') { c.g = v; if (c.p === v) c.p = (v === 'uni' ? 'hyeoni' : 'uni'); }
        else { c.p = v; if (c.g === v) c.g = (v === 'uni' ? 'hyeoni' : 'uni'); }
        c.map = {};                       /* 역할을 바꾸면 문장별 수동 배정은 지워 기본 역할을 따릅니다 */
        saveCast(castBook, c); renderCast(); return;
      }
      if (t.hasAttribute('data-first')) {
        c.first = t.getAttribute('data-first');
        c.map = {};
        saveCast(castBook, c); renderCast(); return;
      }
      if (t.hasAttribute('data-own')) {
        var i = +t.getAttribute('data-own');
        c.map[i] = ownerAt(castBook, i) === 'uni' ? 'hyeoni' : 'uni';
        saveCast(castBook, c); renderCast(); return;
      }
    });
    $('#castStart').onclick = function () { if (castBook) startStudio(castBook, nextMissing(castBook.id)); };
    $('#stBack').onclick = function () {
      stopSpeak(); stopAudio(); recordEnd(); stopWave(); bgmStop();
      var b = studio && studio.book;
      if (b) openCast(b);
      else { renderHome(); show('home'); }
    };
    $('#stListen').onclick = function () { if (studio) speak(studio.book.s[studio.idx].e, S.rate); };
    $('#stReplay').onclick = function () {
      if (!studio) return;
      var url = aclipUrl(studio.book.id, studio.idx);
      if (!url) { toast('아직 담은 목소리가 없어요'); return; }
      stopSpeak(); stopAudio();
      playStudioBack(url);
    };
    $('#stKoBtn').onclick = function () {
      stKoOn = !stKoOn;
      $('#stKo').classList.toggle('hidden', !stKoOn);
      this.classList.toggle('on', stKoOn);
    };
    $('#stMic').onclick = studioMic;
    $('#stNext').onclick = studioNext;
    $('#stSkip').onclick = function () { if (!studio) return; stopAudio(); studioNext(); };

    $('#abBack').onclick = abBack;
    $('#abPlay').onclick = abToggle;
    $('#abPrev').onclick = function () { abGo(ab.pos - 1); };
    $('#abNext').onclick = function () { abGo(ab.pos + 1); };
    $('#abBgm').onclick = abToggleBgm;
    $('#abAgain').onclick = function () { abGo(0); abPlay(); };
    $('#abMore').onclick = function () { var b = ab.book; if (b) startStudio(b, nextMissing(b.id)); };
    $('#abShelf').onclick = function () { renderShelf(); show('shelf'); };
    $('#btnAB').onclick = function () { var b = reportBook || curBook; if (b) openAB(b, { auto: true }); };
    $('#btnGift').onclick = function () { var b = reportBook || curBook; if (b) openAB(b, { auto: true, gift: true }); };
    $('#abLines').addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-abline]') : null;
      if (!t) return;
      abGo(+t.getAttribute('data-abline'));
    });
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-abopen],[data-abgift],[data-abrec],[data-abstart]') : null;
      if (!t) return;
      if (t.hasAttribute('data-abstart')) {
        var pick = recommend();
        if (pick) openCast(pick); else toast('책을 먼저 골라 주세요');
        return;
      }
      var b = byId[t.getAttribute('data-abopen') || t.getAttribute('data-abgift') || t.getAttribute('data-abrec')];
      if (!b) return;
      if (t.hasAttribute('data-abgift')) { openAB(b, { auto: true, gift: true }); return; }
      if (t.hasAttribute('data-abrec')) { startStudio(b, nextMissing(b.id)); return; }
      openAB(b, { auto: true });
    });

    /* 책 검색 */
    var si = $('#libSearch'), sx = $('#libSearchClear');
    if (si) {
      si.value = libState.q || '';
      si.addEventListener('input', function () {
        libState.q = this.value; libState.limit = 40; renderLib();
      });
      si.addEventListener('search', function () {
        libState.q = this.value; libState.limit = 40; renderLib();
      });
      si.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); this.blur(); }
      });
    }
    if (sx) {
      sx.onclick = function () {
        libState.q = ''; libState.limit = 40;
        if (si) { si.value = ''; try { si.focus(); } catch (e) {} }
        renderLib();
      };
    }

    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-back],[data-brand],[data-level],[data-sent],[data-more],[data-open],[data-mode],[data-resume],[data-fresh]') : null;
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
      if (t.hasAttribute('data-resume')) { resumeBook(byId[t.getAttribute('data-resume')] || curBook); return; }
      if (t.hasAttribute('data-fresh')) {
        var fb = byId[t.getAttribute('data-fresh')] || curBook;
        if (!fb) return;
        var oldpr = progOf(fb.id);
        clearProg(fb.id);
        if (oldpr && oldpr.mo === 'duet' && fb.mode === 'duet') startDuet(fb, 0, oldpr.role);
        else if (fb.s && fb.s.length) startRead(fb, 'read', 0);
        else openBook(fb);
        return;
      }
      if (t.hasAttribute('data-open')) { openBook(byId[t.getAttribute('data-open')]); return; }
      if (t.hasAttribute('data-mode')) { startMode(curBook, t.getAttribute('data-mode')); return; }
    });

    /* 워밍업 */
    $('#warmBack').onclick = function () { renderHome(); show('home'); };
    $('#warmSkip').onclick = function () {
      var b = curBook;
      if (warm && warm.next === 'duet') startDuet(b);
      else startRead(b, 'read', firstUnread(b));
    };

    /* 읽기 */
    $('#readBack').onclick = function () { clearAuto(); saveNow(); stopListen(); stopSpeak(); renderHome(); show('home'); };
    $('#btnListen').onclick = function () { clearAuto(); if (rd) speak(rd.book.s[rd.idx].e, S.rate); };
    $('#btnAuto').onclick = toggleAuto;
    $('#btnSettings').onclick = function () {
      var box = $('#readSettings');
      var open = box.classList.contains('hidden');
      box.classList.toggle('hidden', !open);
      this.classList.toggle('on', open);
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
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
      toast(S.lang === 'en-GB' ? '영국 발음으로 들려줄게요' : '미국 발음으로 들려줄게요');
      if (rd) speak(rd.book.s[rd.idx].e, S.rate);
      if (duet && duet.book.s[duet.idx]) speak(duet.book.s[duet.idx].e, S.rate);
    };
    $('#btnYt').onclick = function () {
      if (!rd) return;
      if (!rd.book.v) { toast('이 책은 억양 영상이 없어요. 직접 읽어 봐요!'); return; }
      var url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(rd.book.v);
      try { window.open(url, '_blank', 'noopener'); } catch (e) { try { location.href = url; } catch (e2) {} }
      toast('원어민 영상으로 억양을 들어 봐요');
    };
    $('#btnMic').onclick = micAction;
    $('#btnSelf').onclick = selfMark;
    $('#btnCompare').onclick = comparePlay;
    $('#btnMissed').onclick = function () {
      if (!rd || !rd.result) return;
      clearAuto();
      var words = rd.result.tokens.filter(function (t) { return t.state !== 'ok'; }).map(function (t) { return t.raw; });
      if (words.length) speakWords(words, 0.7);
    };
    $('#btnNext').onclick = nextSentence;
    $('#btnPrev').onclick = prevSentence;

    /* 더빙 */
    $('#duetBack').onclick = function () {
      saveNow(); stopListen(); stopSpeak();
      if (duet && duet.recording) { duet.recording = false; recordEnd(); }
      var db = duet && duet.book;
      if (db) openBook(db); else { renderHome(); show('home'); }
    };
    $('#duetMic').onclick = duetMic;
    $('#duetNext').onclick = duetNext;
    $('#duetPrev').onclick = duetPrev;
    $('#btnSwap').onclick = function () {
      if (!duet) return;
      duet.child = duet.child === 'p' ? 'g' : 'p';
      duet.idx = 0; duet.combo = 0;
      toast(duet.child === 'p' ? '이번엔 피기 역!' : '이번엔 제럴드 역!');
      renderDuet(); stepDuet();
    };

    /* 영상 + 대본 */
    $('#videoBack').onclick = function () { clearAuto(); saveNow(); stopListen(); stopSpeak(); renderHome(); show('home'); };
    $('#videoDone').onclick = videoDone;
    $('#vAuto').onclick = toggleAuto;
    $('#vPrev').onclick = function () { if (vs) vGo(vs.idx - 1); };
    $('#vNext').onclick = function () { if (vs) vGo(vs.idx + 1); };
    $('#vPrevBtn').onclick = function () { if (vs) vGo(vs.idx - 1); };
    $('#vNextBtn').onclick = function () {
      if (!vs) return;
      if (vs.idx >= vs.book.s.length - 1) videoDone();
      else vGo(vs.idx + 1);
    };
    $('#vJump').onchange = function () { vGo(+this.value); };
    $('#vListen').onclick = function () { clearAuto(); vPlay(); };
    $('#vMic').onclick = vMicAction;
    $('#vKoBtn').onclick = function () {
      if (!vs) return;
      vs.ko = !vs.ko;
      $('#vKo').classList.toggle('hidden', !vs.ko);
      this.classList.toggle('on', vs.ko);
    };
    $('#vRate').onclick = function () {
      S.rate = S.rate === 1 ? 0.75 : 1;
      save();
      this.textContent = S.rate === 1 ? '1.0x' : '0.75x';
      this.classList.toggle('on', S.rate === 0.75);
      if (vSn()) speak(vSn().e, S.rate);
    };
    $('#vSelf').onclick = function () {
      if (!vs || !vSn()) return;
      clearAuto();
      var r = recOf(vs.book.id);
      if (r.sc[vs.idx] == null) r.sc[vs.idx] = 0.7;
      if (!r.st[vs.idx]) r.st[vs.idx] = 'yellow';
      r.comp[vs.idx] = 1;
      save();
      $('#vSignal').className = 'signal yellow';
      $('#vSignalText').textContent = '스스로 읽었어요!';
      $('#vResultLine').classList.remove('hidden');
      $('#vTip').classList.add('hidden');
      $('#vHeard').classList.add('hidden');
    };
    $('#vMissed').onclick = function () {
      if (!vs || !vs.result) return;
      clearAuto();
      var words = vs.result.tokens.filter(function (t) { return t.state !== 'ok'; }).map(function (t) { return t.raw; });
      if (words.length) speakWords(words, 0.7);
    };
    $('#videoMic').onclick = function () {
      if (!canRecord()) { $('#videoFb').className = 'fb bad'; $('#videoFb').textContent = '이 브라우저는 녹음을 지원하지 않아요'; return; }
      stopSpeak(); stopAudio();
      $('#videoFb').className = 'fb';
      $('#videoFb').textContent = '마이크 준비 중…';
      setTimeout(function () {
        recordStart(8000, function (url, blob) {
          vid.recUrl = url;
          $('#videoFb').className = 'fb good';
          $('#videoFb').textContent = '내 목소리를 담았어요';
          if (blob) aSaveClip(vid.book, 0, S.char || 'uni', blob, 8000);
          playUrl(url);
        }, function (why) {
          $('#videoFb').className = 'fb bad';
          $('#videoFb').textContent = REC_FAIL[why] || REC_FAIL.error;
        });
      }, 260);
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
    $('#btnAlbum').onclick = function () { var b = reportBook || curBook; if (b) openAB(b, { auto: true }); };
    $('#btnHome').onclick = function () { renderHome(); show('home'); };

    if (window.speechSynthesis) {
      loadVoices();
      try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { saveNow(); stopListen(); stopSpeak(); recordStop(); stopWave(); }
    });
    window.addEventListener('pagehide', function () { saveNow(); stopListen(); stopSpeak(); recordStop(); stopWave(); });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;   /* 이 페이지를 열 때 이미 구버전 SW가 잡고 있었는지 */
    var reloaded = false;
    function reloadOnce() {
      if (reloaded) return;
      reloaded = true;
      try { location.reload(); } catch (e) {}
    }
    try {
      /* 새 SW가 활성화(claim)되면 딱 한 번만 최신 코드로 다시 열기 — 녹음·읽기 중 무한 새로고침 방지 */
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController) return;      /* 첫 설치·첫 방문이면 그대로 씁니다 */
        reloadOnce();
      });
      navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
        try { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); } catch (e) {}
        try { reg.update(); } catch (e) {}
      }).catch(function () {});
    } catch (e) {}
  }

  var inited = false;
  function init() {
    if (inited) return;
    inited = true;
    bind();
    registerSW();
    $('#charBtns').querySelectorAll('.charbtn').forEach(function (b) {
      var art = b.querySelector('.art');
      if (art) art.innerHTML = mascot(b.getAttribute('data-char'));
    });
    $('#btnRate').textContent = S.rate === 1 ? '1.0x' : '0.75x';
    $('#btnRate').classList.toggle('on', S.rate === 0.75);
    updateLangBtn();
    paintAuto();
    $('#charBtns').querySelectorAll('.charbtn').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-char') === S.char);
    });
    if (!S.char) { show('char'); return; }
    renderHome();
    show('home');
    /* 보관해 둔 우리 오디오북을 불러옵니다(IndexedDB) */
    adbLoadAll().then(function (ok) {
      if (!ok) return;
      if (curScreen === 'home') renderHome();
      else if (curScreen === 'shelf') renderShelf();
      else if (curScreen === 'book' && curBook) openBook(curBook);
      else if (curScreen === 'audiobook' && ab.book && !ab.playing) renderAB();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트용 노출 */
  window.RP_APP = {
    state: function () { return S; }, openBook: openBook, startRead: startRead, startMode: startMode, byId: byId,
    judge: J, dict: dictLookup, phon: PHON,
    /* 검수용: 발음 결과 화면·저장 상태 확인 */
    handleResult: handleResult, prog: progOf, saveNow: saveNow, screen: function () { return curScreen; },
    /* 영상 대본 검수용 */
    startVideo: startVideo, vResult: vHandleResult, vState: function () { return vs; }, vGo: vGo,
    auto: function () { return { on: autoOn(), pending: !!autoTimer }; },
    toggleAuto: toggleAuto, autoTimerMs: function () { return AUTO_MS; },
    nextSentence: nextSentence, prevSentence: prevSentence, videoDone: videoDone,
    /* 성우 오디오북 검수용 */
    castOf: castOf, ownerAt: ownerAt, openCast: openCast, renderCast: renderCast,
    castBook: function () { return castBook; }, startStudio: startStudio,
    studioState: function () { return studio; }, studioNext: studioNext, studioMic: studioMic,
    openAB: openAB, abState: function () { return ab; }, abPlay: abPlay, abPause: abPause, abGo: abGo,
    abStep: abStep, abFinish: abFinish, bgmState: function () { return { on: bgm.on, duck: bgm.duck, hasCtx: !!bgm.ctx, beat: bgm.beat }; },
    aclip: aclip, aSummary: aSummary, aBooks: aBooks, renderShelf: renderShelf, renderHome: renderHome,
    showReport: showReport,
    nextMissing: nextMissing, saveClipTest: aSaveClip, dropAudio: aDrop
  };
})();

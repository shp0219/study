/* 혀니의 공부 놀이터 — 학습 데이터
   · 구성 1) 숫자 교실 5개 코너 48문항
   · 구성 2) 한글 놀이터 4개 코너(자음·모음 10문항 / 글자 합체 9문항 / 받침 없는 글자 10문항 / 미니게임 2종)
   · 코너마다 [놀이(체험)] + [퀴즈]로 이루어집니다. (미니게임 코너는 [게임] + [기록])
   · 이 파일은 화면(app.js)과 분리된 순수 데이터입니다.
   · 한국어 수 읽기(일·이·삼 / 하나·둘·셋 / 시각 읽기)와 한글 조합도 여기서 만들어 화면과 시험이 함께 씁니다. */
(function (global) {
  'use strict';

  /* ═════════════════════ 한국어 수 읽기 ═════════════════════ */
  var SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var NAT_ONE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  var NAT_TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

  function readSino(n) {
    n = Math.round(Number(n));
    if (!isFinite(n) || n < 1 || n > 100) return String(n);
    if (n === 100) return '백';
    if (n < 10) return SINO[n];
    var t = Math.floor(n / 10);
    var o = n % 10;
    return (t === 1 ? '십' : SINO[t] + '십') + (o ? SINO[o] : '');
  }
  function readNative(n) {
    n = Math.round(Number(n));
    if (!isFinite(n) || n < 1 || n > 100) return String(n);
    if (n === 100) return '백';
    if (n < 10) return NAT_ONE[n];
    var t = Math.floor(n / 10);
    var o = n % 10;
    return NAT_TEN[t] + (o ? NAT_ONE[o] : '');
  }
  function readTime(h, m) {
    h = Math.round(Number(h));
    m = Math.round(Number(m));
    if (m === 0) return h + '시 정각';
    return h + '시 ' + m + '분';
  }
  function speakTime(h, m) { return readTime(h, m) + '이에요'; }
  function pad2(n) {
    n = Math.round(Number(n));
    return (n < 10 ? '0' : '') + n;
  }

  /* ═════════════════════ 한글 조합 ═════════════════════ */
  /* 초성 14자 · 중성 10자만 씁니다(받침 없음). */
  var CONSONANTS = [
    { ch: 'ㄱ', name: '기역', word: '기린', emoji: '🦒', sound: '그', cho: 0 },
    { ch: 'ㄴ', name: '니은', word: '나비', emoji: '🦋', sound: '느', cho: 2 },
    { ch: 'ㄷ', name: '디귿', word: '다람쥐', emoji: '🐿️', sound: '드', cho: 3 },
    { ch: 'ㄹ', name: '리을', word: '라면', emoji: '🍜', sound: '르', cho: 5 },
    { ch: 'ㅁ', name: '미음', word: '모자', emoji: '🎩', sound: '므', cho: 6 },
    { ch: 'ㅂ', name: '비읍', word: '바나나', emoji: '🍌', sound: '브', cho: 7 },
    { ch: 'ㅅ', name: '시옷', word: '사과', emoji: '🍎', sound: '스', cho: 9 },
    { ch: 'ㅇ', name: '이응', word: '오리', emoji: '🦆', sound: '응', cho: 11 },
    { ch: 'ㅈ', name: '지읒', word: '자동차', emoji: '🚗', sound: '즈', cho: 12 },
    { ch: 'ㅊ', name: '치읓', word: '치즈', emoji: '🧀', sound: '츠', cho: 14 },
    { ch: 'ㅋ', name: '키읔', word: '코끼리', emoji: '🐘', sound: '크', cho: 15 },
    { ch: 'ㅌ', name: '티읕', word: '토끼', emoji: '🐰', sound: '트', cho: 16 },
    { ch: 'ㅍ', name: '피읖', word: '포도', emoji: '🍇', sound: '프', cho: 17 },
    { ch: 'ㅎ', name: '히읗', word: '호랑이', emoji: '🐯', sound: '흐', cho: 18 }
  ];
  var VOWELS = [
    { ch: 'ㅏ', sound: '아', emoji: '👶', jung: 0 },
    { ch: 'ㅑ', sound: '야', emoji: '⚾', jung: 2 },
    { ch: 'ㅓ', sound: '어', emoji: '🐠', jung: 4 },
    { ch: 'ㅕ', sound: '여', emoji: '🦊', jung: 6 },
    { ch: 'ㅗ', sound: '오', emoji: '🖐️', jung: 8 },
    { ch: 'ㅛ', sound: '요', emoji: '🎵', jung: 12 },
    { ch: 'ㅜ', sound: '우', emoji: '☔', jung: 13 },
    { ch: 'ㅠ', sound: '유', emoji: '🥛', jung: 17 },
    { ch: 'ㅡ', sound: '으', emoji: '😚', jung: 18 },
    { ch: 'ㅣ', sound: '이', emoji: '🦷', jung: 20 }
  ];
  var CHO = {}, JUNG = {}, CONS_BY_CH = {}, VOWEL_BY_CH = {}, JUNG_BY_CH = {};
  CONSONANTS.forEach(function (c) { CHO[c.ch] = c.cho; CONS_BY_CH[c.ch] = c; });
  VOWELS.forEach(function (v) { JUNG[v.ch] = v.jung; JUNG_BY_CH[v.ch] = v.jung; VOWEL_BY_CH[v.ch] = v; });

  /* 자음 + 모음 → 한 글자 (받침 없음) */
  function compose(cCh, vCh) {
    if (!(cCh in CHO) || !(vCh in JUNG)) return '';
    return String.fromCharCode(0xAC00 + CHO[cCh] * 21 * 28 + JUNG[vCh] * 28);
  }
  /* '가' → { c:'ㄱ', v:'ㅏ' } */
  function decompose(s) {
    if (!s || s.length !== 1) return null;
    var code = s.charCodeAt(0) - 0xAC00;
    if (code < 0 || code > 11171) return null;
    var cho = Math.floor(code / 588);
    var jung = Math.floor((code % 588) / 28);
    var jong = code % 28;
    var c = null, v = null;
    CONSONANTS.forEach(function (x) { if (x.cho === cho) c = x.ch; });
    VOWELS.forEach(function (x) { if (x.jung === jung) v = x.ch; });
    if (jong !== 0 || !c || !v) return null;
    return { c: c, v: v };
  }

  /* ═════════════════════ 문제 만들기 도우미 ═════════════════════ */
  function findQ(word, answer, choices, hint, explain) {
    return {
      prompt: '이 수를 찾아보세요',
      speak: '이 수를 찾아보세요. ' + word,
      visual: { type: 'find', word: word },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function skipQ(prompt, start, step, answer, choices, hint, explain) {
    return {
      prompt: prompt,
      speak: prompt + '. ' + start + '부터 ' + Math.abs(step) + '씩 ' + (step > 0 ? '커지는' : '작아지는') + ' 수예요.',
      visual: { type: 'row', start: start, step: step, count: 4, blank: 3, arrow: true },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function rowQ(prompt, start, blank, answer, choices, hint, explain) {
    return {
      prompt: prompt, speak: prompt,
      visual: { type: 'row', start: start, step: 1, count: 4, blank: blank, arrow: true },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function gridQ(prompt, topLeft, blank, answer, choices, hint, explain) {
    return {
      prompt: prompt, speak: prompt,
      visual: { type: 'grid', topLeft: topLeft, blank: blank, arrow: true },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function nearQ(prompt, n, ask, answer, choices, hint, explain) {
    return {
      prompt: prompt, speak: prompt,
      visual: { type: 'stairs', n: n, ask: ask },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function parityQ(prompt, visual, answer, choices, hint, explain) {
    return {
      prompt: prompt, speak: prompt, visual: visual,
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function clockQ(h, m, answer, choices, hint, explain) {
    return {
      prompt: '전자시계는 몇 시 몇 분일까요?',
      speak: '전자시계를 보고 몇 시 몇 분인지 골라 보세요. ' + pad2(h) + '시 ' + pad2(m) + '분.',
      visual: { type: 'clock', h: h, m: m },
      choices: choices, answer: answer, hint: hint, explain: explain,
      time: readTime(h, m)
    };
  }
  /* 한글 문제 도우미 */
  function letterQ(ch, answer, choices, hint, explain) {
    return {
      prompt: '이 글자의 이름을 고르세요', speak: '이 글자의 이름을 고르세요.',
      visual: { type: 'letter', ch: ch },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function soundQ(sound, choices, answer, hint, explain) {
    return {
      prompt: '이 소리의 모음을 고르세요', speak: '이 소리의 모음을 골라 보세요. ' + sound,
      visual: { type: 'sound', sound: sound },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function firstQ(emoji, word, choices, answer, hint, explain) {
    return {
      prompt: '그림의 첫소리 글자를 고르세요', speak: '그림을 보고 첫소리 글자를 골라 보세요.',
      visual: { type: 'emoji', emoji: emoji, word: word },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function vowelQ(ch, answer, choices, hint, explain) {
    return {
      prompt: '이 모음의 소리를 고르세요', speak: '이 모음의 소리를 골라 보세요.',
      visual: { type: 'vowel', ch: ch },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function combineQ(c, v, answer, choices, hint, explain) {
    return {
      prompt: '두 글자를 합치면 무엇이 될까요?',
      speak: '자음 ' + c + '와 모음 ' + v + '를 합치면 무엇이 될까요?',
      visual: { type: 'combine', c: c, v: v },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function splitQ(s, answer, choices, hint, explain) {
    return {
      prompt: '이 글자를 만드는 짝을 고르세요',
      speak: '이 글자를 만드는 자음과 모음을 골라 보세요.',
      visual: { type: 'syllable', s: s },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function picQ(emoji, word, choices, answer, hint, explain) {
    return {
      prompt: '그림에 맞는 글자를 고르세요', speak: '그림에 맞는 글자를 골라 보세요.',
      visual: { type: 'wordPic', emoji: emoji, word: word },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function wordSoundQ(word, choices, answer, hint, explain) {
    return {
      prompt: '들려주는 낱말을 찾아보세요', speak: '들려주는 낱말을 찾아보세요. ' + word,
      visual: { type: 'wordSound', word: word },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }
  function wordFirstQ(emoji, word, choices, answer, hint, explain) {
    return {
      prompt: '그림의 첫 글자를 고르세요', speak: '그림을 보고 첫 글자를 골라 보세요.',
      visual: { type: 'wordFirst', emoji: emoji, word: word },
      choices: choices, answer: answer, hint: hint, explain: explain
    };
  }

  var PARITY = ['짝수', '홀수'];

  /* ═════════════════════ 코너 목록 ═════════════════════ */
  var DATA = {
    version: 1,
    title: '혀니의 공부 놀이터',
    shortTitle: '혀니 놀이터',
    subtitle: '숫자와 한글을 누르며 소리로 배워요',
    groups: [
      { id: 'num', icon: '🔢', title: '숫자 교실', sub: '수 세기부터 전자시계까지' },
      { id: 'hangul', icon: '🔤', title: '한글 놀이터', sub: '소리부터 글자 합체까지' }
    ],
    corners: [

      /* ══════════════ 숫자 ① 1~100 수 세기 ══════════════ */
      {
        id: 'count', group: 'num', no: '①', icon: '🔢', tint: 'blue',
        title: '1~100 수 세기', sub: '수판을 눌러 소리로 세어 봐요',
        intro: '수판의 수를 누르면 소리로 읽어 줘요. 하나·둘·셋으로도 읽어 볼 수 있어요.',
        play: { kind: 'board', speak: '수판의 수를 눌러 보세요. 누르면 소리로 읽어 줘요.' },
        questions: [
          findQ('스물일곱', '27', ['27', '26', '37', '72'],
            "'스물'은 20, '일곱'은 7이에요. 20 다음에 7칸 더 가 보세요.",
            '스물일곱은 27이에요. 20 + 7 = 27이지요.'),
          findQ('예순', '60', ['60', '16', '6', '61'],
            "'예순'은 열이 여섯 번이에요. 10, 20, 30 … 하고 여섯 번 세어 보세요.",
            '예순은 60이에요. 10이 6개 모인 수예요.'),
          findQ('마흔여덟', '48', ['48', '45', '84', '49'],
            "'마흔'은 40, '여덟'은 8이에요. 40 다음에 8칸 더 가 보세요.",
            '마흔여덟은 48이에요. 40 + 8 = 48이지요.'),
          findQ('백', '100', ['10', '100', '50', '99'],
            '두 자리 수 중에 가장 큰 수는 99예요. 그다음 수를 수판 마지막 칸에서 찾아보세요.',
            '백은 100이에요. 99 다음 수라서 수판의 마지막 칸에 있어요.'),
          skipQ('10씩 뛰어 세어요', 10, 10, '40', ['40', '31', '50', '14'],
            '10씩 뛰면 10, 20, 30 … 이에요. 30 다음에 10을 한 번 더 더해 보세요.',
            '10, 20, 30, 40 — 10씩 뛰면 30 다음은 40이에요.'),
          skipQ('10씩 뛰어 세어요', 50, 10, '80', ['80', '71', '90', '60'],
            '50, 60, 70 … 하고 10씩 커지고 있어요. 70 다음에 10을 더해 보세요.',
            '50, 60, 70, 80 — 10씩 뛰면 70 다음은 80이에요.'),
          skipQ('5씩 뛰어 세어요', 5, 5, '20', ['20', '16', '25', '30'],
            '5, 10, 15 — 5씩 커지고 있어요. 15 다음에 5를 더해 보세요.',
            '5, 10, 15, 20 — 5씩 뛰면 15 다음은 20이에요.'),
          skipQ('5씩 뛰어 세어요', 35, 5, '50', ['50', '46', '55', '40'],
            '35, 40, 45 — 5씩 커지고 있어요. 45 다음에 5를 더해 보세요.',
            '35, 40, 45, 50 — 5씩 뛰면 45 다음은 50이에요.'),
          skipQ('10씩 거꾸로 세어요', 40, -10, '10', ['10', '15', '30', '50'],
            '40, 30, 20 — 10씩 작아지고 있어요. 20에서 10을 빼 보세요.',
            '40, 30, 20, 10 — 10씩 거꾸로 가면 20 다음은 10이에요.'),
          skipQ('5씩 거꾸로 세어요', 20, -5, '5', ['5', '4', '6', '15'],
            '20, 15, 10 — 5씩 작아지고 있어요. 10에서 5를 빼 보세요.',
            '20, 15, 10, 5 — 5씩 거꾸로 가면 10 다음은 5예요.')
        ]
      },

      /* ══════════════ 숫자 ② 빈칸에 알맞은 수 ══════════════ */
      {
        id: 'blank', group: 'num', no: '②', icon: '🕳️', tint: 'green',
        title: '빈칸에 알맞은 수', sub: '이어지는 수 줄과 100판 조각',
        intro: '수 줄은 옆으로 갈수록 1씩 커져요. 100판은 아래로 갈수록 10씩 커져요. 빈칸을 눌러 확인해 보세요.',
        play: { kind: 'blank', speak: '수 줄은 옆으로 갈수록 1씩 커져요. 백판은 아래로 갈수록 10씩 커져요.' },
        questions: [
          rowQ('빈칸에 알맞은 수를 고르세요', 24, 2, '26', ['26', '25', '27', '36'],
            '수 줄은 오른쪽으로 갈수록 1씩 커져요. 25 바로 다음 수를 생각해 보세요.',
            '25, 26, 27 — 빈칸은 26이에요. 옆으로 한 칸 가면 1씩 커져요.'),
          rowQ('빈칸에 알맞은 수를 고르세요', 44, 2, '46', ['46', '45', '47', '56'],
            '44, 45, ?, 47 — 45 다음 수를 생각해 보세요.',
            '44, 45, 46, 47 — 빈칸은 46이에요.'),
          rowQ('빈칸에 알맞은 수를 고르세요', 68, 2, '70', ['70', '69', '71', '60'],
            '68, 69, ?, 71 — 69 다음 수를 생각해 보세요. 일의 자리가 9 다음에 어떻게 되는지 보세요.',
            '68, 69, 70, 71 — 69 다음은 70이에요. 일의 자리 9 다음은 0이 되고 십의 자리가 하나 커져요.'),
          rowQ('빈칸에 알맞은 수를 고르세요', 97, 3, '100', ['100', '101', '10', '90'],
            '97, 98, 99 — 99 다음 수는 두 자리 수 중에 가장 큰 수 다음이에요.',
            '97, 98, 99, 100 — 99 다음은 100이에요.'),
          rowQ('빈칸에 알맞은 수를 고르세요', 29, 0, '29', ['29', '28', '39', '30'],
            '빈칸 오른쪽 수는 30이에요. 30보다 1 작은 수를 생각해 보세요.',
            '29, 30, 31, 32 — 빈칸은 29예요. 30보다 1 작은 수지요.'),
          gridQ('100판 조각의 빈칸에 알맞은 수를 고르세요', 22, 4, '33', ['33', '32', '34', '43'],
            '100판은 아래로 한 칸 가면 10씩 커져요. 23 아래 칸은 23 + 10이에요.',
            '23 아래 칸은 33이에요. 100판에서 아래로 가면 10씩 커져요.'),
          gridQ('100판 조각의 빈칸에 알맞은 수를 고르세요', 34, 4, '45', ['45', '44', '46', '35'],
            '아래 칸은 10씩 커져요. 위 칸 35보다 10 큰 수를 생각해 보세요.',
            '35 아래 칸은 45예요. 위아래로 한 칸씩 10씩 커지고 작아져요.'),
          gridQ('100판 조각의 빈칸에 알맞은 수를 고르세요', 56, 4, '67', ['67', '66', '68', '77'],
            '아래 칸은 10씩 커져요. 57 아래 칸을 생각해 보세요.',
            '57 아래 칸은 67이에요. 100판에서 아래로 가면 10씩 커져요.'),
          gridQ('100판 조각의 빈칸에 알맞은 수를 고르세요', 60, 3, '70', ['70', '69', '71', '80'],
            '아래 칸은 10씩 커져요. 60 아래 칸이 바로 빈칸이에요.',
            '60 아래 칸은 70이에요. 같은 줄에서 아래로 한 칸 가면 10씩 커져요.')
        ]
      },

      /* ══════════════ 숫자 ③ 1 작은 수 · 1 큰 수 ══════════════ */
      {
        id: 'neighbors', group: 'num', no: '③', icon: '🪜', tint: 'purple',
        title: '1 작은 수 · 1 큰 수', sub: '수 계단에서 앞뒤 수 찾기',
        intro: '가운데 수를 바꾸면 왼쪽은 1 작은 수, 오른쪽은 1 큰 수가 돼요. 계단을 눌러 소리로 들어 보세요.',
        play: { kind: 'stairs', speak: '가운데 수를 바꾸면 왼쪽은 하나 작은 수, 오른쪽은 하나 큰 수가 돼요.' },
        questions: [
          nearQ('37보다 1 큰 수는 얼마일까요?', 37, 'big', '38', ['38', '36', '47', '39'],
            '1 큰 수는 오른쪽으로 한 칸 간 수예요. 37 다음에 오는 수를 생각해 보세요.',
            '37보다 1 큰 수는 38이에요. 37 + 1 = 38이지요.'),
          nearQ('37보다 1 작은 수는 얼마일까요?', 37, 'small', '36', ['36', '38', '35', '26'],
            '1 작은 수는 왼쪽으로 한 칸 간 수예요. 37 바로 앞에 오는 수를 생각해 보세요.',
            '37보다 1 작은 수는 36이에요. 37 − 1 = 36이지요.'),
          nearQ('50보다 1 작은 수는 얼마일까요?', 50, 'small', '49', ['49', '51', '48', '40'],
            '50 바로 앞에 오는 수를 생각해 보세요. 일의 자리가 9인 수예요.',
            '50보다 1 작은 수는 49예요. 50 − 1 = 49지요.'),
          nearQ('59보다 1 큰 수는 얼마일까요?', 59, 'big', '60', ['60', '58', '61', '70'],
            '59 다음 수예요. 일의 자리 9 다음에 어떻게 되는지 보세요.',
            '59보다 1 큰 수는 60이에요. 59 + 1 = 60이지요.'),
          nearQ('80보다 1 작은 수는 얼마일까요?', 80, 'small', '79', ['79', '81', '78', '70'],
            '80 바로 앞 수예요. 80에서 1을 빼 보세요.',
            '80보다 1 작은 수는 79예요. 80 − 1 = 79지요.'),
          nearQ('99보다 1 큰 수는 얼마일까요?', 99, 'big', '100', ['100', '98', '101', '91'],
            '99 다음 수예요. 두 자리 수 중에 가장 큰 수 다음에는 무엇이 올까요?',
            '99보다 1 큰 수는 100이에요. 99 + 1 = 100이지요.'),
          nearQ('45보다 1 작은 수와 1 큰 수를 함께 고르세요', 45, 'both', '44와 46', ['44와 46', '44와 45', '45와 46', '43와 47'],
            '45 양옆에 있는 수를 보세요. 왼쪽은 1 작은 수, 오른쪽은 1 큰 수예요.',
            '45의 1 작은 수는 44, 1 큰 수는 46이에요.'),
          nearQ('12보다 1 작은 수와 1 큰 수를 함께 고르세요', 12, 'both', '11와 13', ['11와 13', '10와 14', '11와 12', '13와 15'],
            '12 양옆에 있는 수를 보세요. 바로 한 칸만 움직여요.',
            '12의 1 작은 수는 11, 1 큰 수는 13이에요.'),
          nearQ('61보다 1 작은 수는 얼마일까요?', 61, 'small', '60', ['60', '62', '59', '71'],
            '61 바로 앞 수예요. 61에서 1을 빼 보세요.',
            '61보다 1 작은 수는 60이에요. 61 − 1 = 60이지요.')
        ]
      },

      /* ══════════════ 숫자 ④ 짝수 · 홀수 ══════════════ */
      {
        id: 'evenodd', group: 'num', no: '④', icon: '🍬', tint: 'pink',
        title: '짝수 · 홀수 알기', sub: '둘씩 짝지어 보고 알아봐요',
        intro: '사탕을 둘씩 짝지어 보세요. 둘씩 짝이 딱 맞으면 짝수, 하나가 혼자 남으면 홀수예요.',
        play: { kind: 'parity', speak: '사탕을 둘씩 짝지어 보세요. 둘씩 짝이 맞으면 짝수, 하나가 남으면 홀수예요.' },
        questions: [
          parityQ('8은 짝수일까요, 홀수일까요?', { type: 'num', n: 8 }, '짝수', PARITY,
            '8을 둘씩 짝지어 보세요. 혼자 남는 사탕이 있는지 살펴보세요.',
            '8은 둘씩 짝지으면 4쌍으로 딱 맞아요. 그래서 짝수예요.'),
          parityQ('7은 짝수일까요, 홀수일까요?', { type: 'num', n: 7 }, '홀수', PARITY,
            '7을 둘씩 짝지어 보세요. 마지막에 사탕이 하나 남는지 살펴보세요.',
            '7은 둘씩 짝지으면 3쌍이 되고 사탕 하나가 남아요. 그래서 홀수예요.'),
          parityQ('사탕이 몇 개일까요? 짝수일까요, 홀수일까요?', { type: 'dots', n: 6 }, '짝수', PARITY,
            '사탕을 둘씩 묶어 보세요. 남는 사탕이 있는지 살펴보세요.',
            '6개는 둘씩 3쌍으로 딱 맞아요. 그래서 짝수예요.'),
          parityQ('사탕이 몇 개일까요? 짝수일까요, 홀수일까요?', { type: 'dots', n: 9 }, '홀수', PARITY,
            '사탕을 둘씩 묶어 보세요. 마지막에 하나가 남는지 살펴보세요.',
            '9개는 둘씩 4쌍이 되고 하나가 남아요. 그래서 홀수예요.'),
          parityQ('12는 짝수일까요, 홀수일까요?', { type: 'num', n: 12 }, '짝수', PARITY,
            '12를 둘씩 짝지어 보세요. 일의 자리 수가 0, 2, 4, 6, 8이면 짝수예요.',
            '12는 둘씩 6쌍으로 딱 맞아요. 그래서 짝수예요.'),
          parityQ('5는 짝수일까요, 홀수일까요?', { type: 'num', n: 5 }, '홀수', PARITY,
            '5를 둘씩 짝지어 보세요. 하나가 남는지 살펴보세요.',
            '5는 둘씩 2쌍이 되고 하나가 남아요. 그래서 홀수예요.'),
          parityQ('짝수인 수를 고르세요', { type: 'none' }, '16', ['13', '16', '19', '21'],
            '일의 자리 수가 0, 2, 4, 6, 8인 수가 짝수예요. 일의 자리만 살펴보세요.',
            '16은 일의 자리 수가 6이라 짝수예요. 둘씩 짝지으면 8쌍으로 맞아요.'),
          parityQ('홀수인 수를 고르세요', { type: 'none' }, '17', ['10', '14', '17', '20'],
            '일의 자리 수가 1, 3, 5, 7, 9인 수가 홀수예요. 일의 자리만 살펴보세요.',
            '17은 일의 자리 수가 7이라 홀수예요. 둘씩 짝지으면 하나가 남아요.'),
          parityQ('사탕이 몇 개일까요? 짝수일까요, 홀수일까요?', { type: 'dots', n: 14 }, '짝수', PARITY,
            '사탕을 둘씩 묶어 보세요. 남는 사탕이 있는지 살펴보세요.',
            '14개는 둘씩 7쌍으로 딱 맞아요. 그래서 짝수예요.'),
          parityQ('사탕이 몇 개일까요? 짝수일까요, 홀수일까요?', { type: 'dots', n: 19 }, '홀수', PARITY,
            '사탕을 둘씩 묶어 보세요. 마지막에 하나가 남는지 살펴보세요.',
            '19개는 둘씩 9쌍이 되고 하나가 남아요. 그래서 홀수예요.')
        ]
      },

      /* ══════════════ 숫자 ⑤ 전자시계 ══════════════ */
      {
        id: 'clock', group: 'num', no: '⑤', icon: '⏰', tint: 'orange',
        title: '전자시계 읽기', sub: '몇 시 몇 분인지 소리로 읽어요',
        intro: '파란 칸은 시, 노란 칸은 분이에요. 분이 00이면 정각이라고 읽어요.',
        play: { kind: 'clock', speak: '전자시계를 눌러 시간을 바꿔 보세요. 파란 칸은 시, 노란 칸은 분이에요.' },
        questions: [
          clockQ(3, 0, '3시 정각', ['3시 정각', '3시 30분', '4시 정각', '2시 정각'],
            '분 칸이 00이면 정각이라고 읽어요. 파란 시 칸부터 읽어 보세요.',
            '03 : 00은 3시 정각이에요. 분이 00이니까 정각이라고 해요.'),
          clockQ(7, 30, '7시 30분', ['7시 30분', '7시 3분', '8시 30분', '7시 정각'],
            '파란 칸은 시, 노란 칸은 분이에요. 두 칸을 차례로 읽어 보세요.',
            '07 : 30은 7시 30분이에요. 시는 7, 분은 30이지요.'),
          clockQ(11, 15, '11시 15분', ['11시 15분', '11시 50분', '1시 15분', '11시 5분'],
            '노란 분 칸의 두 숫자를 그대로 읽어요. 15는 십오예요.',
            '11 : 15는 11시 15분이에요. 분이 15니까 15분이지요.'),
          clockQ(9, 0, '9시 정각', ['9시 정각', '9시 30분', '10시 정각', '8시 정각'],
            '분 칸이 00이면 정각이에요. 파란 시 칸을 읽어 보세요.',
            '09 : 00은 9시 정각이에요.'),
          clockQ(12, 30, '12시 30분', ['12시 30분', '12시 13분', '2시 30분', '12시 정각'],
            '시 칸은 12, 분 칸은 30이에요. 차례로 읽어 보세요.',
            '12 : 30은 12시 30분이에요. 점심시간이지요.'),
          clockQ(6, 5, '6시 5분', ['6시 5분', '6시 50분', '5시 6분', '6시 15분'],
            '분 칸이 05면 5분이에요. 앞의 0은 읽지 않아요.',
            '06 : 05는 6시 5분이에요. 분 칸 05는 5분이지요.'),
          clockQ(5, 7, '5시 7분', ['5시 7분', '5시 17분', '7시 5분', '5시 40분'],
            '분 칸 07은 7분이에요. 앞의 0은 읽지 않고 뒤 숫자만 읽어요.',
            '05 : 07은 5시 7분이에요. 분이 0으로 시작하면 뒤 숫자만 읽어요.'),
          clockQ(10, 45, '10시 45분', ['10시 45분', '10시 54분', '11시 45분', '10시 15분'],
            '시 칸은 10, 분 칸은 45예요. 분 칸을 먼저 보지 말고 시 칸부터 읽어 보세요.',
            '10 : 45는 10시 45분이에요.'),
          {
            prompt: '4시 10분을 전자시계로 고르세요',
            speak: '4시 10분을 전자시계로 골라 보세요.',
            visual: { type: 'readtext', text: '4시 10분' },
            choices: ['04:10', '04:01', '10:04', '05:10'],
            answer: '04:10',
            hint: '시는 앞 두 칸, 분은 뒤 두 칸에 써요. 4시는 04, 10분은 10이에요.',
            explain: '4시 10분은 04 : 10으로 써요. 앞 두 칸이 시, 뒤 두 칸이 분이에요.'
          },
          clockQ(8, 35, '8시 35분', ['8시 35분', '8시 30분', '9시 35분', '8시 5분'],
            '분 칸 35는 30에서 5만큼 더 간 분이에요. 시 칸부터 읽어 보세요.',
            '08 : 35는 8시 35분이에요.')
        ]
      },

      /* ══════════════ 한글 ① 자음·모음 소리 ══════════════ */
      {
        id: 'jamo', group: 'hangul', no: '①', icon: '🔤', tint: 'sky',
        title: '자음·모음 소리', sub: '글자를 누르면 소리가 나요',
        intro: '자음과 모음을 누르면 이름과 소리를 읽어 줘요. 그림도 함께 나와요.',
        play: { kind: 'jamo', speak: '자음과 모음을 누르면 이름과 소리를 읽어 줘요.' },
        questions: [
          letterQ('ㄱ', '기역', ['기역', '니은', '디귿', '리을'],
            "'ㄱ'은 기린의 첫소리예요. 그림을 떠올리며 이름을 생각해 보세요.",
            "'ㄱ'의 이름은 기역이에요. 기린, 가방, 고양이의 첫소리예요."),
          firstQ('🦋', '나비', ['ㄴ', 'ㄷ', 'ㅁ', 'ㄹ'], 'ㄴ',
            '나비를 소리 내어 보세요. 첫소리가 무엇인지 들어 보세요.',
            '나비는 나로 시작해요. 첫소리 글자는 ㄴ이에요.'),
          soundQ('아', ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'], 'ㅏ',
            '입을 크게 벌리고 "아" 하고 소리 내어 보세요.',
            '"아"는 ㅏ 소리예요. ㅏ는 오른쪽에 긴 줄이 있어요.'),
          {
            prompt: '이 글자가 들어간 낱말을 고르세요',
            speak: '이 글자가 들어간 낱말을 골라 보세요.',
            visual: { type: 'letter', ch: 'ㅁ', ask: 'word' },
            choices: ['모자', '나비', '사과', '토끼'], answer: '모자',
            hint: '그림을 떠올려 보세요. 머리에 쓰는 것이에요.',
            explain: 'ㅁ으로 시작하는 낱말은 모자예요. 모, 자 모두 ㅁ이 들어 있어요.'
          },
          firstQ('🐘', '코끼리', ['ㅋ', 'ㄱ', 'ㅌ', 'ㅍ'], 'ㅋ',
            '코끼리를 소리 내어 보세요. 첫소리를 들어 보세요.',
            '코끼리는 코로 시작해요. 첫소리 글자는 ㅋ이에요.'),
          soundQ('오', ['ㅗ', 'ㅜ', 'ㅛ', 'ㅡ'], 'ㅗ',
            '입을 오므리고 "오" 하고 소리 내어 보세요.',
            '"오"는 ㅗ 소리예요. ㅗ는 위쪽에 짧은 줄이 있어요.'),
          letterQ('ㅅ', '시옷', ['시옷', '지읒', '치읓', '히읗'],
            "'ㅅ'은 사과의 첫소리예요. 이름을 생각해 보세요.",
            "'ㅅ'의 이름은 시옷이에요. 사과, 사자, 우산의 첫소리예요."),
          firstQ('🍇', '포도', ['ㅍ', 'ㅂ', 'ㅎ', 'ㅁ'], 'ㅍ',
            '포도를 소리 내어 보세요. 첫소리를 들어 보세요.',
            '포도는 포로 시작해요. 첫소리 글자는 ㅍ이에요.'),
          vowelQ('ㅠ', '유', ['유', '우', '요', '으'],
            '입술을 오므려 "유" 하고 소리 내어 보세요.',
            'ㅠ의 소리는 유예요. 우유의 유와 같아요.'),
          firstQ('🐯', '호랑이', ['ㅎ', 'ㅅ', 'ㅈ', 'ㅊ'], 'ㅎ',
            '호랑이를 소리 내어 보세요. 첫소리를 들어 보세요.',
            '호랑이는 호로 시작해요. 첫소리 글자는 ㅎ이에요.')
        ]
      },

      /* ══════════════ 한글 ② 글자 합체 ══════════════ */
      {
        id: 'combine', group: 'hangul', no: '②', icon: '🧩', tint: 'mint',
        title: '글자 합체 놀이', sub: '자음 + 모음을 합쳐 글자 만들기',
        intro: '자음 하나와 모음 하나를 고르면 글자가 만들어져요. 큰 글자를 눌러 소리로 들어 보세요.',
        play: { kind: 'combine', speak: '자음과 모음을 골라 글자를 만들어 보세요.' },
        questions: [
          combineQ('ㄱ', 'ㅏ', '가', ['가', '거', '고', '구'],
            "'ㄱ'은 그, 'ㅏ'는 아 소리예요. 두 소리를 이어서 읽어 보세요.",
            "'ㄱ'과 'ㅏ'를 합치면 '가'예요. 그 + 아 = 가!"),
          combineQ('ㄴ', 'ㅏ', '나', ['나', '너', '노', '누'],
            "'ㄴ'은 느, 'ㅏ'는 아 소리예요. 이어서 읽어 보세요.",
            "'ㄴ'과 'ㅏ'를 합치면 '나'예요. 느 + 아 = 나!"),
          combineQ('ㅁ', 'ㅏ', '마', ['마', '머', '모', '무'],
            "'ㅁ'은 므, 'ㅏ'는 아 소리예요. 이어서 읽어 보세요.",
            "'ㅁ'과 'ㅏ'를 합치면 '마'예요. 므 + 아 = 마!"),
          combineQ('ㅅ', 'ㅏ', '사', ['사', '서', '소', '수'],
            "'ㅅ'은 스, 'ㅏ'는 아 소리예요. 이어서 읽어 보세요.",
            "'ㅅ'과 'ㅏ'를 합치면 '사'예요. 스 + 아 = 사!"),
          combineQ('ㅂ', 'ㅗ', '보', ['보', '바', '부', '버'],
            "'ㅂ'은 브, 'ㅗ'는 오 소리예요. 이어서 읽어 보세요.",
            "'ㅂ'과 'ㅗ'를 합치면 '보'예요. 브 + 오 = 보!"),
          splitQ('다', 'ㄷ + ㅏ', ['ㄷ + ㅏ', 'ㄱ + ㅏ', 'ㄷ + ㅓ', 'ㄴ + ㅏ'],
            "'다'를 소리 내어 읽고, 첫소리와 가운뎃소리를 찾아보세요.",
            "'다'는 ㄷ과 ㅏ로 만들어져요. ㄷ + ㅏ = 다!"),
          splitQ('우', 'ㅇ + ㅜ', ['ㅇ + ㅜ', 'ㅇ + ㅗ', 'ㅁ + ㅜ', 'ㅇ + ㅠ'],
            "'우'를 소리 내어 읽고, 첫소리와 가운뎃소리를 찾아보세요.",
            "'우'는 ㅇ과 ㅜ로 만들어져요. ㅇ + ㅜ = 우!"),
          combineQ('ㅎ', 'ㅏ', '하', ['하', '허', '호', '후'],
            "'ㅎ'은 흐, 'ㅏ'는 아 소리예요. 이어서 읽어 보세요.",
            "'ㅎ'과 'ㅏ'를 합치면 '하'예요. 흐 + 아 = 하!"),
          splitQ('지', 'ㅈ + ㅣ', ['ㅈ + ㅣ', 'ㅈ + ㅡ', 'ㅊ + ㅣ', 'ㅅ + ㅣ'],
            "'지'를 소리 내어 읽고, 첫소리와 가운뎃소리를 찾아보세요.",
            "'지'는 ㅈ과 ㅣ로 만들어져요. ㅈ + ㅣ = 지!")
        ]
      },

      /* ══════════════ 한글 ③ 받침 없는 글자 ══════════════ */
      {
        id: 'word', group: 'hangul', no: '③', icon: '📖', tint: 'violet',
        title: '받침 없는 글자', sub: '그림과 소리로 낱말 익히기',
        intro: '그림을 보고, 소리를 듣고 받침 없는 쉬운 낱말을 골라 보세요.',
        play: { kind: 'word', speak: '그림을 누르면 낱말을 읽어 줘요.' },
        questions: [
          wordSoundQ('나무', ['나무', '바다', '모자', '구두'], '나무',
            "'나'로 시작하고 두 글자예요. 나무를 떠올려 보세요.",
            '들려준 낱말은 나무예요. 나 + 무, 두 글자예요.'),
          picQ('🦁', '사자', ['사자', '나무', '바다', '오리'], '사자',
            "'사'로 시작해요. 사자를 소리 내어 보세요.",
            '사자 그림이에요. 사 + 자, 두 글자예요.'),
          picQ('🌊', '바다', ['바다', '나무', '구두', '우유'], '바다',
            "'바'로 시작해요. 그림을 소리 내어 보세요.",
            '바다 그림이에요. 바 + 다, 두 글자예요.'),
          wordFirstQ('🎩', '모자', ['모', '자', '바', '나'], '모',
            '모자를 소리 내어 보세요. 첫 글자를 들어 보세요.',
            '모자의 첫 글자는 모예요. 모 + 자로 되어 있어요.'),
          wordSoundQ('우유', ['우유', '오리', '구두', '나비'], '우유',
            "'우'로 시작하고 두 글자예요. 마시는 것이에요.",
            '들려준 낱말은 우유예요. 우 + 유, 두 글자예요.'),
          picQ('🦛', '하마', ['하마', '사자', '나비', '포도'], '하마',
            "'하'로 시작해요. 그림을 소리 내어 보세요.",
            '하마 그림이에요. 하 + 마, 두 글자예요.'),
          wordFirstQ('🍇', '포도', ['포', '도', '보', '토'], '포',
            '포도를 소리 내어 보세요. 첫 글자를 들어 보세요.',
            '포도의 첫 글자는 포예요. 포 + 도로 되어 있어요.'),
          picQ('👞', '구두', ['구두', '모자', '바다', '하마'], '구두',
            "'구'로 시작해요. 발에 신는 것이에요.",
            '구두 그림이에요. 구 + 두, 두 글자예요.'),
          wordSoundQ('나비', ['나비', '나무', '바다', '하마'], '나비',
            "'나'로 시작하고 두 글자예요. 날아다니는 것이에요.",
            '들려준 낱말은 나비예요. 나 + 비, 두 글자예요.'),
          picQ('🦆', '오리', ['오리', '우유', '사자', '구두'], '오리',
            "'오'로 시작해요. 그림을 소리 내어 보세요.",
            '오리 그림이에요. 오 + 리, 두 글자예요.')
        ]
      },

      /* ══════════════ 한글 ④ 미니게임 ══════════════ */
      {
        id: 'game', group: 'hangul', no: '④', icon: '🎮', tint: 'sun',
        title: '한글·숫자 미니게임', sub: '풍선 터뜨리기 · 짝꿍 카드',
        intro: '풍선을 터뜨리고, 짝꿍 카드를 맞혀 보세요. 최고 기록에 도전!',
        game: true,
        play: { kind: 'game', speak: '미니게임을 골라 보세요. 풍선 터뜨리기와 짝꿍 카드가 있어요.' },
        questions: []
      }
    ],

    /* ── 한글 자료 ── */
    consonants: CONSONANTS,
    vowels: VOWELS,

    /* ── 받침 없는 낱말 ── */
    words: [
      { word: '나무', emoji: '🌳' }, { word: '바다', emoji: '🌊' },
      { word: '구두', emoji: '👞' }, { word: '모자', emoji: '🎩' },
      { word: '우유', emoji: '🥛' }, { word: '사자', emoji: '🦁' },
      { word: '포도', emoji: '🍇' }, { word: '하마', emoji: '🦛' },
      { word: '오리', emoji: '🦆' }, { word: '나비', emoji: '🦋' }
    ],

    /* ── 미니게임 ── */
    game: {
      balloon: {
        title: '풍선 터뜨리기',
        how: '위에 있는 글자·숫자와 같은 풍선을 터뜨려요.',
        rounds: [
          { target: '가', options: ['가', '나', '다', '마', '사', '아'] },
          { target: '7', options: ['7', '1', '4', '9', '3', '6'] },
          { target: '모자', options: ['모자', '나무', '바다', '우유', '사자', '오리'] },
          { target: 'ㅏ', options: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] },
          { target: '하', options: ['하', '가', '다', '마', '바', '사'] },
          { target: '12', options: ['12', '21', '2', '20', '11', '22'] },
          { target: '나비', options: ['나비', '나무', '하마', '구두', '포도', '사자'] },
          { target: 'ㅁ', options: ['ㅁ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅂ', 'ㅅ'] }
        ]
      },
      match: {
        title: '짝꿍 카드',
        how: '그림 카드와 글자 카드를 짝지어 뒤집어요.',
        pairs: [
          { key: 'p1', word: '사자', emoji: '🦁' },
          { key: 'p2', word: '나무', emoji: '🌳' },
          { key: 'p3', word: '포도', emoji: '🍇' },
          { key: 'p4', word: '오리', emoji: '🦆' }
        ]
      }
    }
  };

  /* ── 색인 · 검증용 계산 ── */
  DATA.byId = {};
  DATA.corners.forEach(function (c, i) {
    c.index = i;
    DATA.byId[c.id] = c;
    c.questions = (c.questions || []).map(function (q) {
      q.choices = q.choices.map(String);
      q.answer = String(q.answer);
      return q;
    });
    c.total = c.questions.length;
  });

  DATA.readSino = readSino;
  DATA.readNative = readNative;
  DATA.readTime = readTime;
  DATA.speakTime = speakTime;
  DATA.pad2 = pad2;
  DATA.compose = compose;
  DATA.decompose = decompose;

  global.HYEONI_DATA = DATA;
})(window);

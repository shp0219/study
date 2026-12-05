/* 리딩+ 놀이터 — 발음 판정 순수 함수 모음 (v3, 2026-12-05)
   · 마이크·브라우저 없이도 돌아가도록 정규화·정렬·3단계 판정·유창성 계산을
     모두 이 파일의 순수 함수로 분리했습니다. (node 단위 테스트: tools/test_judge.js)
   · v3: 짧은 관사(a·an·the) 인식 보강 + the의 '더/디' 발음 팁.
   · v2: 사람(아이) 목소리를 참고하는 관대한 채점.
     - 한국어 화자·초등 저학년이 자주 내는 소리(r/l, f/p, v/b, th→s·d, p/b, t/d, k/g, z/j 등)를
       '같은 소리'로 보고, 한 글자만 다른 낱말은 부분 점수를 줍니다.
     - 관사 a/an/the, be동사·조동사, 짧은 전치사처럼 아이가 흘리기 쉬운 말은 가중치를 낮춰
       감점을 거의 하지 않습니다.
     - Web Speech API가 아이 목소리를 잘못 알아들은 경우(I→eye/hi, two→to/too, for→four,
       fly→fry, pig→big 등)도 맞게 읽은 것으로 봅니다.
     - 통과 기준을 낮추고 격려 문구를 함께 돌려줍니다. */
(function (root) {
  'use strict';

  /* 축약형 → 편 발음 그대로의 낱말들 */
  var CONTRACT = {
    "i'm": ['i', 'am'], "i’m": ['i', 'am'], "im": ['i', 'am'],
    "it's": ['it', 'is'], "it’s": ['it', 'is'],
    "that's": ['that', 'is'], "that’s": ['that', 'is'],
    "what's": ['what', 'is'], "what’s": ['what', 'is'],
    "let's": ['let', 'us'], "let’s": ['let', 'us'],
    "he's": ['he', 'is'], "she's": ['she', 'is'],
    "there's": ['there', 'is'], "here's": ['here', 'is'],
    "i've": ['i', 'have'], "we've": ['we', 'have'], "they've": ['they', 'have'], "you've": ['you', 'have'],
    "i'll": ['i', 'will'], "you'll": ['you', 'will'], "we'll": ['we', 'will'], "they'll": ['they', 'will'],
    "i'd": ['i', 'would'], "you'd": ['you', 'would'],
    "can't": ['can', 'not'], "can’t": ['can', 'not'], "cannot": ['can', 'not'],
    "won't": ['will', 'not'], "won’t": ['will', 'not'],
    "don't": ['do', 'not'], "don’t": ['do', 'not'],
    "doesn't": ['does', 'not'], "doesn’t": ['does', 'not'],
    "didn't": ['did', 'not'], "didn’t": ['did', 'not'],
    "isn't": ['is', 'not'], "isn’t": ['is', 'not'],
    "aren't": ['are', 'not'], "aren’t": ['are', 'not'],
    "wasn't": ['was', 'not'], "wasn’t": ['was', 'not'],
    "weren't": ['were', 'not'], "weren’t": ['were', 'not'],
    "couldn't": ['could', 'not'], "couldn’t": ['could', 'not'],
    "wouldn't": ['would', 'not'], "wouldn’t": ['would', 'not'],
    "shouldn't": ['should', 'not'], "shouldn’t": ['should', 'not'],
    "you're": ['you', 'are'], "you’re": ['you', 'are'],
    "we're": ['we', 'are'], "we’re": ['we', 'are'],
    "they're": ['they', 'are'], "they’re": ['they', 'are'],
    "gonna": ['going', 'to'], "wanna": ['want', 'to'], "gotta": ['got', 'to']
  };

  /* 동음이의어·아이가 비슷하게 들리는 말은 같은 소리로 묶는다 */
  var HOMO = {
    to: 'tu', too: 'tu', two: 'tu',
    see: 'si', sea: 'si', c: 'si',
    hear: 'hir', here: 'hir',
    there: 'ther', their: 'ther', theyre: 'ther',
    one: 'wun', won: 'wun',
    by: 'bai', bye: 'bai', buy: 'bai',
    right: 'rait', write: 'rait',
    know: 'no', no: 'no',
    for: 'for', four: 'for',
    son: 'son', sun: 'son',
    be: 'bi', bee: 'bi',
    meet: 'mit', meat: 'mit',
    tail: 'tail', tale: 'tail',
    hair: 'hair', hare: 'hair',
    blue: 'blu', blew: 'blu',
    night: 'nait', knight: 'nait',
    way: 'wei', weigh: 'wei',
    wear: 'wer', where: 'wer',
    which: 'wich', witch: 'wich',
    whole: 'hol', hole: 'hol',
    would: 'wud', wood: 'wud',
    its: 'its', "it's": 'its',
    i: 'i', eye: 'i', aye: 'i', hi: 'i',
    week: 'wik', weak: 'wik',
    flower: 'flaur', flour: 'flaur',
    plain: 'plein', plane: 'plein',
    road: 'roud', rode: 'roud',
    ant: 'ant', aunt: 'ant',
    eight: 'eit', ate: 'eit',
    mail: 'meil', male: 'meil',
    pair: 'pear', pear: 'pear',
    wait: 'weit', weight: 'weit',
    sail: 'seil', sale: 'seil',
    sew: 'so', so: 'so',
    knew: 'nu', new: 'nu',
    weather: 'wether', whether: 'wether',
    read: 'rid', reed: 'rid',
    board: 'bord', bored: 'bord',
    dear: 'dir', deer: 'dir',
    ball: 'bol', bawl: 'bol',
    bear: 'ber', bare: 'ber'
  };

  /* 아이(한국어 화자)가 자주 섞는 소리 짝 — 한 글자만 달라도 0.3 비용만 준다 */
  var CONF = {};
  (function (pairs) {
    for (var i = 0; i < pairs.length; i++) {
      CONF[pairs[i].charAt(0) + pairs[i].charAt(1)] = 1;
      CONF[pairs[i].charAt(1) + pairs[i].charAt(0)] = 1;
    }
  })([
    'rl',            /* r ↔ l  (fly↔fry, play↔pray) */
    'pf', 'pb', 'bv', 'fv', 'pv',   /* f↔p, p↔b, v↔b */
    'td', 'tb', 'db',                /* t↔d */
    'kg', 'kc', 'gc', 'qk', 'cq',    /* k↔g, c=k */
    'sz', 'zj', 'sj',                /* s↔z, z↔j */
    'cd', 'tj', 'dj', 'sd', 'zd', 'fd', /* th(→t/d/s/z/f) 계열 */
    'sh', 'ch', 'sj2',               /* sh↔ch */
    'mn', 'mb', 'nm', 'bp',
    'wv', 'wh', 'wu', 'wo', 'ow',
    'dt', 'gd'
  ]);

  var VOWEL = { a: 1, e: 1, i: 1, o: 1, u: 1, y: 1 };

  function isVowel(ch) { return !!VOWEL[ch]; }

  function clean(w) {
    return String(w == null ? '' : w)
      .toLowerCase()
      .replace(/[^a-z0-9'’]/g, '');
  }

  /* 한국어 화자의 모음 덧붙임('bookeu'→'book', 'keikeu'→'keik')을 가볍게 다듬는다 */
  function trimEpenthesis(s) {
    return String(s)
      .replace(/([bcdfgklmnprstvwz])eu$/, '$1')
      .replace(/([bcdfgklmnprstvwz])eu([bcdfgklmnprstvwz])/g, '$1$2')
      .replace(/([bcdfgklmnprstvwz])u$/, '$1');
  }

  /* 낱말 하나 → 비교용 소리 단위 문자열 */
  function canonWord(word) {
    var w = clean(word);
    if (!w) return '';
    return w.replace(/’/g, "'");
  }

  /* 낱말 하나 → 비교용 소리 단위 배열 (축약형은 여러 단위로) */
  function normUnit(word) {
    var w = canonWord(word);
    if (!w) return [];
    if (CONTRACT[w]) return CONTRACT[w].slice();
    if (/'s$/.test(w)) w = w.slice(0, -2);
    else w = w.replace(/'/g, '');
    w = trimEpenthesis(w);
    if (!w) return [];
    return [HOMO[w] || w];
  }

  function tokens(text) {
    return String(text == null ? '' : text).trim().split(/\s+/).filter(Boolean);
  }

  function unitize(text) {
    var toks = tokens(text);
    var units = [];
    for (var i = 0; i < toks.length; i++) {
      var parts = normUnit(toks[i]);
      for (var j = 0; j < parts.length; j++) units.push({ n: parts[j], ti: i });
    }
    return { toks: toks, units: units };
  }

  /* ---------- 낱말 가중치 ----------
     관사·be동사·짧은 전치사처럼 흘려도 뜻이 거의 안 흔들리는 말은 낮게,
     뜻을 뒤집는 not/no·의문사는 높게, 나머지(명사·동사·형용사)는 1.0 */
  var FUNC = {
    a: 0.25, an: 0.25, the: 0.25,
    is: 0.5, am: 0.5, are: 0.5, was: 0.5, were: 0.5, be: 0.5, been: 0.5, being: 0.5,
    do: 0.5, does: 0.5, did: 0.5, will: 0.5, would: 0.5, shall: 0.5, should: 0.5,
    can: 0.6, could: 0.55, may: 0.5, might: 0.5, must: 0.55,
    have: 0.6, has: 0.6, had: 0.6, get: 0.7, got: 0.7,
    to: 0.4, of: 0.4, in: 0.45, on: 0.45, at: 0.4, with: 0.45, by: 0.4, from: 0.45,
    for: 0.55, up: 0.45, down: 0.5, out: 0.45, off: 0.45, over: 0.55, under: 0.55, into: 0.45,
    and: 0.3, or: 0.3, but: 0.45, so: 0.3, as: 0.3, than: 0.3, then: 0.35, if: 0.45,
    because: 0.5, when: 0.55, what: 0.7, where: 0.7, who: 0.6, why: 0.7, how: 0.7,
    i: 0.4, you: 0.4, he: 0.4, she: 0.4, it: 0.4, we: 0.4, they: 0.4,
    me: 0.4, him: 0.4, her: 0.4, us: 0.4, them: 0.4,
    my: 0.5, your: 0.5, his: 0.5, its: 0.5, our: 0.5, their: 0.5,
    this: 0.5, that: 0.5, these: 0.5, those: 0.5,
    not: 0.7, no: 0.65, never: 0.7, very: 0.5, too: 0.45, just: 0.45,
    there: 0.35, here: 0.45, all: 0.5, some: 0.5, one: 0.5, two: 0.6
  };

  function weight(raw) {
    var w = canonWord(raw).replace(/'s$/, '');
    w = w.replace(/'/g, '');
    if (FUNC[w] != null) return FUNC[w];
    return 1;
  }

  var LEV_CACHE = {};

  /* 자모 한 쌍의 바꿔쓰기 비용 */
  function chCost(a, b) {
    if (a === b) return 0;
    if (CONF[a + b]) return 0.3;
    if (isVowel(a) && isVowel(b)) return 0.4;
    if (a === 'h' || b === 'h') return 0.35;      /* h는 약하게 */
    return 1;
  }

  /* 소리까지 고려한 편집 거리 */
  function levCost(a, b) {
    var key = a + '|' + b;
    if (LEV_CACHE[key] != null) return LEV_CACHE[key];
    var m = a.length, n = b.length, i, j;
    if (!m) return LEV_CACHE[key] = n;
    if (!n) return LEV_CACHE[key] = m;
    var prev = new Array(n + 1), cur = new Array(n + 1);
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        var sub = prev[j - 1] + chCost(a.charAt(i - 1), b.charAt(j - 1));
        var del = prev[j] + (a.charAt(i - 1) === 'h' ? 0.35 : isVowel(a.charAt(i - 1)) ? 0.5 : 1);
        var ins = cur[j - 1] + (b.charAt(j - 1) === 'h' ? 0.35 : isVowel(b.charAt(j - 1)) ? 0.5 : 1);
        cur[j] = Math.min(sub, del, ins);
      }
      for (j = 0; j <= n; j++) prev[j] = cur[j];
    }
    return LEV_CACHE[key] = prev[n];
  }

  /* 복수 -s/-es, 3인칭 -s, 과거 -ed, 진행 -ing, 비교 -er/-est 를 떼어 본다 */
  function stem(w) {
    var s = String(w || '');
    if (s.length <= 3) return s;
    if (/ies$/.test(s)) return s.slice(0, -3) + 'y';
    if (/(ches|shes|sses|xes|zes)$/.test(s)) return s.slice(0, -2);
    if (/es$/.test(s)) return s.slice(0, -2);
    if (/s$/.test(s) && !/ss$/.test(s)) return s.slice(0, -1);
    if (/ied$/.test(s)) return s.slice(0, -3) + 'y';
    if (/ed$/.test(s)) return s.slice(0, -2);
    if (/ing$/.test(s)) return s.length > 5 ? s.slice(0, -3) : s.slice(0, -3);
    if (/er$/.test(s)) return s.slice(0, -2);
    if (/est$/.test(s)) return s.slice(0, -3);
    return s;
  }

  /* ---------- 관사 a·an·the ----------
     Web Speech API는 짧고 강세 없는 관사를 다른 소리로 적는 일이 잦습니다.
     a  ← uh/ah/eh/oh/er/or/our/her/are (아이가 '어'라고 말할 때)
     the ← da/de/di/thee/ze/za (한국어 화자의 '더/디')
     a와 the는 아이가 꼭 배워야 할 구별이라 서로 섞지 않습니다. */
  /* hey·hi·i 처럼 '에이/아이'로 들리는 소리도 a로 봅니다(짧은 구절에서 잦은 오인식). */
  var ART_A = { a: 1, an: 1, uh: 1, ah: 1, eh: 1, oh: 1, er: 1, or: 1, our: 1, her: 1, are: 1, um: 1, un: 1, en: 1, in: 1,
    hey: 1, heh: 1, ha: 1, hai: 1, aye: 1, ai: 1, i: 1, hi: 1 };
  var ART_THE = { the: 1, thee: 1, da: 1, de: 1, di: 1, du: 1, duh: 1, ze: 1, za: 1 };
  function isArticle(u) { return u === 'a' || u === 'an' || u === 'the'; }
  function articleMatch(target, heard) {
    if (target === 'the') return !!ART_THE[heard];
    return !!ART_A[heard];
  }

  /* 낱말 하나의 닮은 정도 0~1 */
  function simScore(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    /* 0) 관사 오인식 — a/an과 the는 각자의 소리만 인정 */
    if (isArticle(a) && articleMatch(a, b)) return 0.9;

    /* 1) 복수·시제 꼬리만 다른 경우 (pigs/pig, walked/walk, running/run) */
    var sa = stem(a), sb = stem(b);
    if (sa === sb && Math.min(sa.length, sb.length) >= 2) return 0.9;
    if (sa.length >= 2 && sb.length >= 2) {
      if (sa === b || sb === a) return 0.9;
    }

    /* 2) 한쪽이 다른 쪽에 들어 있는 경우 — 붙여 말하기/띄어 알아듣기 */
    var short = Math.min(a.length, b.length);
    if (short >= 3 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) {
      return short >= 4 ? 0.78 : 0.7;
    }

    /* 3) 한 글자만 아이가 섞는 소리로 바뀐 경우 (fly→fry, pig→big, very→berry) */
    if (a.length === b.length && a.length >= 2) {
      var diff = 0, okPair = true;
      for (var i = 0; i < a.length; i++) {
        if (a.charAt(i) === b.charAt(i)) continue;
        diff++;
        if (!CONF[a.charAt(i) + b.charAt(i)] && !(isVowel(a.charAt(i)) && isVowel(b.charAt(i)))) {
          okPair = false;
          break;
        }
      }
      if (okPair && diff === 1) return 0.86;
    }

    /* 4) 소리 고려 편집 거리 — 글자 수에 견줘 얼마나 가까운가 */
    var L = Math.max(a.length, b.length);
    var r = 1 - levCost(a, b) / L;
    if (r <= 0.4) return 0;
    var out = r >= 0.5 ? Math.min(0.9, 0.5 + 1.6 * (r - 0.5)) : (r - 0.4) * 1.6;
    /* 첫소리가 아예 다른 긴 낱말은 '맞게 읽음'까지는 올리지 않는다 (house↔bus 같은 것) */
    if (a.length >= 3 && b.length >= 3 && a.charAt(0) !== b.charAt(0) &&
        !CONF[a.charAt(0) + b.charAt(0)] &&
        !(isVowel(a.charAt(0)) && isVowel(b.charAt(0)))) {
      out = Math.min(out, 0.7);
    }
    return out;
  }

  /* 예전 이름(참/거짓) 호환: 닮았으면 참 */
  function similar(a, b) { return simScore(a, b) >= 0.7; }

  function lev(a, b) {
    var m = a.length, n = b.length, i, j;
    if (!m) return n;
    if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1);
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      for (j = 0; j <= n; j++) prev[j] = cur[j];
    }
    return prev[n];
  }

  /* 'arug'처럼 관사가 뒷낱말에 붙어 한 낱말로 들린 경우 'a rug'로 나눠 본다 */
  function gluedSplit(tok, targetUnits) {
    var w = canonWord(tok);
    /* 'irug'·'uhrug'처럼 a가 모음 소리로 붙어 들린 경우도 나눠 봅니다 */
    var arts = ['the', 'an', 'a', 'uh', 'ah', 'er', 'ir', 'i'];
    for (var t = 0; t < targetUnits.length; t++) if (targetUnits[t] === w) return null;  /* 목표 낱말 그대로면 나누지 않음 */
    for (var i = 0; i < arts.length; i++) {
      var ar = arts[i];
      if (w.indexOf(ar) !== 0) continue;
      var rest = w.slice(ar.length);
      if (rest.length < 2) continue;
      for (var j = 0; j < targetUnits.length; j++) {
        if (isArticle(targetUnits[j])) continue;
        /* 뒷낱말이 거의 그대로일 때만 나눔 ('apple'을 'a pple'로 쪼개지 않게) */
        if (simScore(targetUnits[j], rest) >= 0.85) return [ar, rest];
      }
    }
    return null;
  }
  function heardVariants(alt, targetUnits) {
    var toks = tokens(alt);
    var hasArt = false;
    for (var k = 0; k < targetUnits.length; k++) if (isArticle(targetUnits[k])) hasArt = true;
    var list = [toks];
    if (hasArt) {
      for (var i = 0; i < toks.length && list.length < 8; i++) {
        var sp = gluedSplit(toks[i], targetUnits);
        if (!sp) continue;
        var cur = list.slice();
        for (var c = 0; c < cur.length && list.length < 8; c++) {
          list.push(cur[c].slice(0, i).concat(sp, cur[c].slice(i + 1)));
        }
      }
    }
    var out = list.map(function (t) { return t.join(' '); });
    return out.filter(function (v, i2, a) { return a.indexOf(v) === i2; });
  }

  function emptyBest(T) {
    return {
      acc: 0, matched: [], heard: '', heardUnits: [], contentHit: 0, wordHit: 0,
      tokens: T.toks.map(function (raw) { return { raw: raw, state: 'no', parts: 0, hit: 0, heard: '', sim: 0 }; })
    };
  }

  /* 후보 발화(문자열 배열) 중 가장 잘 맞은 것을 고른다.
     단순 일치 개수가 아니라 '가중 닮은 정도'의 합이 가장 큰 정렬을 고릅니다. */
  function align(target, alts) {
    var T = unitize(target);
    var n = T.units.length;
    var wt = [], wsum = 0, i, j, k;
    for (i = 0; i < n; i++) { wt[i] = weight(T.toks[T.units[i].ti]); wsum += wt[i]; }
    var best = emptyBest(T);
    if (!n || !wsum) return best;
    var tUnits = T.units.map(function (u) { return u.n; });

    (alts || []).forEach(function (alt) {
      heardVariants(alt, tUnits).forEach(function (hv) {
      var H = unitize(hv);
      var m = H.units.length;
      if (!m) return;
      var dp = [], sim = [];
      for (i = 0; i <= n; i++) dp.push(new Array(m + 1));
      for (j = 0; j <= m; j++) dp[n][j] = 0;
      for (i = 0; i <= n; i++) dp[i][m] = 0;
      for (i = n - 1; i >= 0; i--) {
        sim[i] = [];
        for (j = m - 1; j >= 0; j--) {
          var v = simScore(T.units[i].n, H.units[j].n);
          sim[i][j] = v;
          var take = v * wt[i] + dp[i + 1][j + 1];
          dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1], take);
        }
      }
      /* 되짚어 가며 어느 들은 말이 어느 목표 낱말에 붙었는지 기록 */
      var hue = new Array(n), hsim = new Array(n);
      for (i = 0; i < n; i++) { hue[i] = -1; hsim[i] = 0; }
      i = 0; j = 0;
      while (i < n && j < m) {
        var s = sim[i][j], takeV = s * wt[i] + dp[i + 1][j + 1];
        if (s > 0 && takeV >= dp[i + 1][j] - 1e-9 && takeV >= dp[i][j + 1] - 1e-9) {
          hue[i] = j; hsim[i] = s; i++; j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
        else j++;
      }
      /* 짧은 구절(a rug·an apple)에서 관사가 통째로 안 들렸어도 핵심 낱말이 다 맞으면
         관사를 읽은 것으로 본다. 다른 관사가 또렷이 들린 경우(a↔the)에는 채점하지 않는다. */
      var heardArt = false;
      for (j = 0; j < m; j++) if (isArticle(H.units[j].n)) { heardArt = true; break; }
      if (!heardArt && T.toks.length <= 3) {
        var contentAll = true, hasArtU = false;
        for (i = 0; i < n; i++) {
          if (isArticle(T.units[i].n)) { hasArtU = true; continue; }
          if (hsim[i] < 0.8) contentAll = false;
        }
        if (hasArtU && contentAll) {
          for (i = 0; i < n; i++) {
            if (isArticle(T.units[i].n) && hue[i] < 0) hsim[i] = 0.9;
          }
        }
      }
      var total = 0;
      for (i = 0; i < n; i++) total += hsim[i] * wt[i];
      var acc = total / wsum;
      if (acc > best.acc + 1e-9) {
        var perTok = [];
        for (k = 0; k < T.toks.length; k++) perTok.push({ w: 0, sum: 0, heard: [], n: 0, num: 0 });
        for (i = 0; i < n; i++) {
          var ti = T.units[i].ti, p = perTok[ti];
          p.w += wt[i]; p.sum += hsim[i] * wt[i]; p.n++;
          if (hsim[i] > 0) p.num++;
          if (hue[i] >= 0) p.heard.push(H.units[hue[i]].n);
        }
        var toks = T.toks.map(function (raw, idx) {
          var p = perTok[idx];
          /* 기호만 있는 낱말(-, · 등)은 견줄 소리가 없으니 통과로 둔다 */
          if (!p.n) return { raw: raw, state: 'ok', parts: 0, hit: 0, heard: '', sim: 1 };
          var ts = p.sum / p.w;
          var st = ts >= 0.8 ? 'ok' : ts >= 0.42 ? 'part' : 'no';
          return { raw: raw, state: st, parts: p.n, hit: p.num, heard: p.heard.join(' '), sim: ts };
        });
        var wordHit = toks.length ? toks.filter(function (t) { return t.state === 'ok'; }).length / toks.length : 0;
        var cT = 0, cH = 0;
        toks.forEach(function (t) {
          if (weight(t.raw) < 0.7) return;
          cT++;
          if (t.sim >= 0.6) cH++;
        });
        best = {
          acc: acc,
          matched: toks.map(function (t) { return t.state === 'ok'; }),
          heard: String(alt),
          heardUnits: H.units.map(function (u) { return u.n; }),
          contentHit: cT ? cH / cT : 1,
          wordHit: wordHit,
          tokens: toks
        };
      }
      });
    });
    return best;
  }


  /* 3단계 판정 — 아이에게는 관대하게, 정말 못 읽은 때만 빨강 */
  function grade(acc, toks) {
    var wordHit = 0;
    if (toks && toks.length) {
      wordHit = toks.filter(function (t) { return t.state === 'ok'; }).length / toks.length;
    }
    /* 핵심 낱말(명사·동사 등)을 제대로 읽었는지 — 엉뚱한 낱말을 읽어도 초록이 되지 않게 */
    var cT = 0, cH = 0;
    (toks || []).forEach(function (t) {
      if (weight(t.raw) < 0.7) return;
      cT++;
      if (t.sim >= 0.6) cH++;
    });
    var contentHit = cT ? cH / cT : 1;
    if ((acc >= 0.55 || (wordHit >= 0.5 && acc >= 0.45)) && contentHit >= 0.6) return 'green';
    if (acc >= 0.35) return 'yellow';
    if (cT && cH / cT >= 0.5) return 'yellow';
    return 'red';
  }

  /* 초록/노랑/빨강에 붙는 격려 문구 */
  function message(g, toks) {
    var wordHit = (toks && toks.length)
      ? toks.filter(function (t) { return t.state === 'ok'; }).length / toks.length : 0;
    if (g === 'green') return '정말 잘 읽었어요!';
    var praise = praiseWord(toks);
    if (g === 'yellow') {
      /* 낱말을 절반 넘게 읽었으면 '거의 다 맞았어요', 몇 개만 읽었으면 그 낱말을 칭찬 */
      if (wordHit >= 0.4) return '거의 다 맞았어요! 한 번 더 읽어볼까요?';
      if (praise) return '"' + praise + '" 잘 읽었어요! 한 번 더 읽어볼까요?';
      return '한 번 더 천천히 읽어볼까요?';
    }
    if (praise) return '"' + praise + '" 아주 잘 읽었어요! 한 번 더 해 볼까요?';
    return '한 번 더 천천히 읽어볼까요?';
  }

  /* 빨강이어도 아이가 맞게 읽은 핵심 낱말 하나를 찾아 칭찬한다 */
  function praiseWord(toks) {
    var best = null, bestSim = 0;
    (toks || []).forEach(function (t) {
      if (weight(t.raw) < 0.7) return;
      var w = String(t.raw).replace(/[^A-Za-z' -]/g, '').trim();
      if (!w || w.length < 2) return;
      if (t.sim > bestSim) { bestSim = t.sim; best = w; }
    });
    return bestSim >= 0.6 ? best : null;
  }

  /* 유창성: 말한 시간(초) 대 원문 길이 */
  function fluencySeconds(text, seconds) {
    var n = unitize(text).units.length;
    var expected = Math.max(0.9, n * 0.42);
    if (!seconds || seconds <= 0) return null;
    var r = seconds / expected;
    if (r <= 0.45) return 0.3;
    if (r <= 0.75) return 0.65;
    if (r <= 1.6) return 1;
    if (r <= 2.4) return Math.max(0.4, 1 - (r - 1.6) * 0.55);
    return 0.4;
  }

  function completeness(toks) {
    if (!toks || !toks.length) return 0;
    var c = toks.filter(function (t) { return t.state === 'ok' || t.state === 'part'; }).length;
    return c / toks.length;
  }

  /* 자주 틀리는 소리 → 한 줄 교정 팁 (맞게 읽은 낱말에는 붙이지 않음) */
  function wordTip(target, heard) {
    var t = clean(target), h = clean(heard);
    if (!t || !h) return null;
    if (t === h) return null;
    if (/th/.test(t) && !/th/.test(h)) return '혀를 살짝 물고 th!';
    if (/[rl]/.test(t) && /[rl]/.test(h) && t !== h) {
      if ((t.indexOf('r') >= 0 && h.indexOf('l') >= 0) || (t.indexOf('l') >= 0 && h.indexOf('r') >= 0)) {
        return 'r은 혀를 말고, l은 혀끝을 붙여요!';
      }
    }
    if (/f/.test(t) && /[pbv]/.test(h) && !/f/.test(h)) return '윗니로 아랫입술을 물고 f!';
    if (/v/.test(t) && /[bp]/.test(h) && !/v/.test(h)) return 'v는 입술을 울려요!';
    if (/sh/.test(t) && /ch/.test(h)) return 'sh는 조용히 "쉬잇"!';
    if (/ch/.test(t) && /sh/.test(h)) return 'ch는 짧게 "취"!';
    if (/s$/.test(t) && !/s$/.test(h)) return '끝에 s 소리도 꼭!';
    if (/ed$/.test(t) && !/ed$/.test(h)) return '끝의 -ed 소리를 살려요!';
    if (/ng$/.test(t) && !/ng$/.test(h)) return '끝의 -ng는 코로 울려요!';
    return null;
  }

  /* the + 다음 낱말의 첫소리 → '더'/'디' 한 줄 팁
     모음 소리 앞이면 '디'(/ðiː/), 자음 소리 앞이면 '더'("더").
     hour·honest처럼 h가 조용한 말과 university·one처럼 /juː/·/w/로 시작하는 말은 예외로 다룹니다. */
  var THE_SILENT_H = /^(hour|honest|honor|honour|heir)/;
  var THE_YOU_SOUND = /^(uni|use|usu|uten|eu|uk|one\b|once|ouija)/;
  function theSay(next) {
    var w = clean(next);
    if (!w) return '';
    if (THE_SILENT_H.test(w)) return 'vowel';
    if (THE_YOU_SOUND.test(w)) return 'cons';
    if (/^[aeiou]/.test(w)) return 'vowel';
    return 'cons';
  }
  function theTips(text) {
    var toks = tokens(text);
    var out = [];
    for (var i = 0; i < toks.length - 1; i++) {
      if (canonWord(toks[i]) !== 'the') continue;
      var next = clean(toks[i + 1]);
      if (!next) continue;
      var kind = theSay(next);
      out.push({
        word: 'the ' + next, next: next, kind: kind,
        text: '💡 the + ' + (kind === 'vowel' ? '모음' : '자음') + '(' + next + ') → \'' +
          (kind === 'vowel' ? '디' : '더') + '\'라고 읽어요!'
      });
    }
    return out;
  }

  /* CMUdict 음소로 보는 묵음·강세·th 팁 (사전에 없는 낱말은 빈 배열) */
  function phonTips(word, dict) {
    var w = clean(word);
    var out = [];
    if (!w) return out;
    var p = dict && (dict[w] || dict[w.replace(/'/g, '')]);
    if (!p || typeof p !== 'string') return out;
    var phones = p.split(' ');
    var last = phones[phones.length - 1];
    if (/^kn/.test(w) && phones[0] === 'N') out.push({ text: '앞의 k는 조용해요. "나이트"처럼!' });
    if (/^wr/.test(w) && phones[0] === 'R') out.push({ text: 'w는 조용해요. "라이트"처럼!' });
    if (/^gn/.test(w) && phones[0] === 'N') out.push({ text: '앞의 g는 조용해요' });
    if (/^ps/.test(w) && phones[0] === 'S') out.push({ text: '앞의 p는 조용해요' });
    if (/mb$/.test(w) && last === 'M') out.push({ text: '끝의 b는 조용해요. "램"처럼!' });
    if (/stle$/.test(w)) out.push({ text: '가운데 t는 조용해요' });
    if (/^(hour|honest|honor|heir)/.test(w)) out.push({ text: '앞의 h는 조용해요' });
    if (/gh/.test(w) && !/(^| )(G|F)( |$)/.test(p)) out.push({ text: 'gh는 대개 조용해요' });
    if (/th/.test(w) && /(^| )(TH|DH)( |$)/.test(p)) out.push({ text: 'th는 혀끝을 살짝 물고 바람을 내보내요' });
    var vowels = [];
    for (var i = 0; i < phones.length; i++) if (/^[A-Z]+[012]$/.test(phones[i])) vowels.push(phones[i]);
    if (vowels.length >= 2) {
      var si = -1;
      for (var k = 0; k < vowels.length; k++) if (/1$/.test(vowels[k])) { si = k; break; }
      if (si >= 0) out.push({ text: '강세는 ' + (si + 1) + '번째 음절에 힘을 주세요' });
    }
    return out.slice(0, 2);
  }

  function tips(toks, limit) {
    var out = [];
    (toks || []).forEach(function (tk) {
      if (tk.state === 'ok') return;
      var line = wordTip(tk.raw, tk.heard);
      if (line) out.push({ word: String(tk.raw).replace(/[^A-Za-z' -]/g, ''), text: line });
    });
    var seen = {};
    var uniq = [];
    for (var i = 0; i < out.length; i++) {
      if (seen[out[i].text]) continue;
      seen[out[i].text] = 1;
      uniq.push(out[i]);
      if (uniq.length >= (limit || 2)) break;
    }
    return uniq;
  }

  /* 결과 한 번에 계산 */
  function score(target, alts, seconds) {
    var res = align(target, alts || []);
    var g = grade(res.acc, res.tokens);
    return {
      acc: res.acc,
      grade: g,
      tokens: res.tokens,
      heard: res.heard,
      completeness: completeness(res.tokens),
      fluency: fluencySeconds(target, seconds),
      tips: tips(res.tokens, 2),
      contentHit: res.contentHit,
      wordHit: res.wordHit,
      message: message(g, res.tokens)
    };
  }

  var API = {
    version: '3.0',
    normUnit: normUnit,
    tokens: tokens,
    unitize: unitize,
    lev: lev,
    levCost: levCost,
    simScore: simScore,
    similar: similar,
    align: align,
    grade: grade,
    weight: weight,
    message: message,
    fluencySeconds: fluencySeconds,
    completeness: completeness,
    wordTip: wordTip,
    theTips: theTips,
    theSay: theSay,
    phonTips: phonTips,
    tips: tips,
    score: score
  };

  root.RPJudge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

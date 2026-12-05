/* 리딩+ 놀이터 — 발음 판정 순수 함수 모음 (v1)
   마이크·브라우저 없이도 돌아가도록, 정규화·정렬·3단계 판정·유창성 계산을
   모두 이 파일의 순수 함수로 분리했습니다. (node 단위 테스트: tools/test_judge.js) */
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
    "they're": ['they', 'are'], "they’re": ['they', 'are']
  };

  /* 동음이의어는 같은 소리로 묶는다 (아이 발음을 맞다고 봐 준다) */
  var HOMO = {
    to: 'tu', too: 'tu', two: 'tu',
    see: 'si', sea: 'si',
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
    its: 'its', "it's": 'its'
  };

  function clean(w) {
    return String(w == null ? '' : w)
      .toLowerCase()
      .replace(/[^a-z0-9'’]/g, '');
  }

  /* 낱말 하나 → 비교용 소리 단위 배열 */
  function normUnit(word) {
    var w = clean(word);
    if (!w) return [];
    var key = w.replace(/’/g, "'");
    if (CONTRACT[key]) return CONTRACT[key].slice();
    if (CONTRACT[w]) return CONTRACT[w].slice();
    if (/'s$/.test(key)) w = key.replace(/'s$/, '');
    else w = key.replace(/'/g, '');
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

  function lev(a, b) {
    var m = a.length, n = b.length, i, j;
    if (!m) return n;
    if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1);
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      for (j = 0; j <= n; j++) prev[j] = cur[j];
    }
    return prev[n];
  }

  /* 같은 소리로 봐도 되는가: 완전 일치 또는 한 글자 차이(4글자 이상) */
  function similar(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.length >= 4 && b.length >= 4 && a.charAt(0) === b.charAt(0)) {
      if (Math.abs(a.length - b.length) <= 1 && lev(a, b) <= 1) return true;
    }
    return false;
  }

  /* 후보 발화(문자열 배열) 중 가장 잘 맞은 것을 고른다 */
  function align(target, alts) {
    var T = unitize(target);
    var totalU = T.units.length;
    var best = {
      acc: 0, matched: [], heard: '', heardUnits: [],
      tokens: T.toks.map(function (raw) { return { raw: raw, state: 'no', parts: 0, hit: 0, heard: '' }; })
    };
    if (!totalU) return best;
    (alts || []).forEach(function (alt) {
      var H = unitize(alt);
      if (!H.units.length) return;
      var n = totalU, m = H.units.length, i, j;
      var dp = [];
      for (i = 0; i <= n; i++) { dp.push(new Array(m + 1)); dp[i][m] = 0; }
      for (j = 0; j <= m; j++) dp[n][j] = 0;
      for (i = n - 1; i >= 0; i--) {
        for (j = m - 1; j >= 0; j--) {
          dp[i][j] = similar(T.units[i].n, H.units[j].n)
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      var matched = new Array(n), hitHeard = new Array(n);
      for (i = 0; i < n; i++) { matched[i] = false; hitHeard[i] = -1; }
      i = 0; j = 0;
      while (i < n && j < m) {
        if (similar(T.units[i].n, H.units[j].n)) { matched[i] = true; hitHeard[i] = j; i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
        else j++;
      }
      var hit = 0;
      for (i = 0; i < n; i++) if (matched[i]) hit++;
      var acc = hit / n;
      if (acc > best.acc) {
        var parts = T.toks.map(function () { return 0; });
        var hits = T.toks.map(function () { return 0; });
        var heardBy = T.toks.map(function () { return []; });
        for (i = 0; i < n; i++) {
          var ti = T.units[i].ti;
          parts[ti]++;
          if (matched[i]) {
            hits[ti]++;
            var hu = H.units[hitHeard[i]];
            if (hu) heardBy[ti].push(hu.n);
          }
        }
        var states = T.toks.map(function (raw, k) {
          if (!parts[k]) return { raw: raw, state: 'ok', parts: 0, hit: 0, heard: '' };
          if (hits[k] === parts[k]) return { raw: raw, state: 'ok', parts: parts[k], hit: hits[k], heard: heardBy[k].join(' ') };
          if (hits[k] > 0) return { raw: raw, state: 'part', parts: parts[k], hit: hits[k], heard: heardBy[k].join(' ') };
          return { raw: raw, state: 'no', parts: parts[k], hit: 0, heard: '' };
        });
        best = {
          acc: acc, matched: states.map(function (s) { return s.state === 'ok'; }),
          heard: String(alt), heardUnits: H.units.map(function (u) { return u.n; }),
          tokens: states
        };
      }
    });
    return best;
  }

  function grade(acc, toks) {
    var red = (toks || []).filter(function (t) { return t.state === 'no'; }).length;
    if (acc >= 0.85 && red === 0) return 'green';
    if (acc >= 0.55) return 'yellow';
    return 'red';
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

  /* 자주 틀리는 소리 → 한 줄 교정 팁 */
  function wordTip(target, heard) {
    var t = clean(target), h = clean(heard);
    if (!t) return null;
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
      tips: tips(res.tokens, 2)
    };
  }

  var API = {
    version: '1.0',
    normUnit: normUnit,
    tokens: tokens,
    unitize: unitize,
    lev: lev,
    similar: similar,
    align: align,
    grade: grade,
    fluencySeconds: fluencySeconds,
    completeness: completeness,
    wordTip: wordTip,
    phonTips: phonTips,
    tips: tips,
    score: score
  };

  root.RPJudge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

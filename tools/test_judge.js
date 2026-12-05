/* 리딩+ 발음 판정 회귀 테스트
   실행: node tools/test_judge.js   (리포지토리 루트에서)
   · 아이가 흘리기 쉬운 말·한국어 화자 특유의 소리·Web Speech API 오인식을 '맞게 읽음'으로 보는지 확인합니다.
   · 실제 책 문장 1,032개를 그대로 읽었을 때 모두 100% 초록인지도 확인합니다. */
var fs = require('fs');
var path = require('path');
var J = require(path.join(__dirname, '..', 'reading-plus', 'judge.js'));

/* expect: 'green' = 초록이어야 함, 'yellow+' = 노랑 이상, 'red' = 빨강이어야 함 */
var CASES = [
  { t: 'Pigs cannot fly.', a: ['pigs cannot fly'], ex: 'green', note: '완벽' },
  { t: 'Pigs cannot fly.', a: ['pigs can not fly'], ex: 'green', note: 'cannot → can not' },
  { t: 'Pigs cannot fly.', a: ['bigs can not fry'], ex: 'green', note: 'p/b · l/r' },
  { t: 'Pigs cannot fly.', a: ['pig can fly'], ex: 'green', note: '복수 -s · not 누락' },
  { t: 'I see a big cat.', a: ['i see big cat'], ex: 'green', note: '관사 a 누락' },
  { t: 'I see a big cat.', a: ['eye see a big cat'], ex: 'green', note: 'I → eye' },
  { t: 'I have two apples.', a: ['i have to apples'], ex: 'green', note: 'two → to' },
  { t: 'Where is my blue pen?', a: ['wear my blue pen'], ex: 'green', note: 'where → wear · is 누락' },
  { t: 'Three little pigs.', a: ['sree little pig'], ex: 'green', note: 'th → s · 복수 누락' },
  { t: 'He runs very fast.', a: ['he run beri past'], ex: 'green', note: '3인칭 -s · v/b · f/p' },
  { t: 'They mixed cement.', a: ['dey mikst semen'], ex: 'yellow+', note: 'th → d · x/ks · c/s' },
  { t: 'The quick brown fox jumps over the lazy dog.', a: ['the kwik brown pokes jump over the lazy dog'], ex: 'green', note: 'qu → k · f/p' },
  { t: 'Do you like apples?', a: ['do you like apul'], ex: 'green', note: 'apple → apul' },
  { t: 'Today is Trucksgiving!', a: ['today is truck giving'], ex: 'green', note: '붙은 낱말이 나뉨' },
  { t: 'The sun is hot.', a: ['sun hot'], ex: 'yellow+', note: '관사+be동사 누락' },
  { t: 'It is raining today.', a: ['it rain today'], ex: 'green', note: 'be동사·-ing 누락' },
  { t: 'Close your books.', a: ['close book'], ex: 'green', note: 'your·복수 누락' },
  { t: 'Open the door, please.', a: ['open door'], ex: 'yellow+', note: '절반만 들림' },
  { t: 'The boy sees the blue bird.', a: ['boy sea blue'], ex: 'yellow+', note: '관사·bird 누락' },
  { t: 'She has a red ball.', a: ['she has a red'], ex: 'yellow+', note: 'ball 누락' },
  { t: 'The sun is hot.', a: ['monkey banana'], ex: 'red', note: '전혀 다른 말' },
  { t: 'I want to eat an apple.', a: ['monkey banana'], ex: 'red', note: '전혀 다른 말' },
  { t: 'She has a red ball.', a: ['she'], ex: 'red', note: '한 낱말만' },
  { t: 'The sun is hot.', a: [], ex: 'red', note: '아무것도 못 들음' },
  { t: 'Pigs cannot fly.', a: ['pigs cannot fry', 'pigs cannot fly'], ex: 'green', note: '후보 여러 개 중 최선' },
  { t: 'I see a big cat.', a: ['um i see a big cat uh'], ex: 'green', note: '군더더기 섞임' },
  /* 관사 a·an — 짧은 구절에서 Web Speech API가 자주 다르게 듣는 경우 */
  { t: 'A rug.', a: ['a rug'], ex: 'green', note: 'a rug 완벽' },
  { t: 'A rug.', a: ['uh rug'], ex: 'green', note: 'a → uh' },
  { t: 'A rug.', a: ['ah rug'], ex: 'green', note: 'a → ah' },
  { t: 'A rug.', a: ['oh rug'], ex: 'green', note: 'a → oh' },
  { t: 'A rug.', a: ['er rug'], ex: 'green', note: 'a → er' },
  { t: 'A rug.', a: ['her rug'], ex: 'green', note: 'a → her' },
  { t: 'A rug.', a: ['are rug'], ex: 'green', note: 'a → are' },
  { t: 'A rug.', a: ['rug'], ex: 'green', note: 'a 탈락 — rug만 들림' },
  { t: 'A rug.', a: ['arug'], ex: 'green', note: 'a가 rug에 붙어 1낱말' },
  { t: 'A rug.', a: ['a log'], ex: 'green', note: 'rug → log (r/l·u/o)' },
  { t: 'A rug.', a: ['a rock'], ex: 'green', note: 'rug → rock' },
  { t: 'A rug.', a: ['the rug'], ex: 'green', note: '다른 관사지만 내용어가 맞아 전체는 초록' },
  { t: 'A rug.', a: ['hey rug'], ex: 'green', note: 'a → hey (안드로이드 오인식)' },
  { t: 'A rug.', a: ['a hug'], ex: 'green', note: 'rug → hug' },
  { t: 'A rug.', a: ['a run'], ex: 'green', note: 'rug → run' },
  { t: 'A rug.', a: ['a rag'], ex: 'green', note: 'rug → rag' },
  { t: 'A rug.', a: ['irug'], ex: 'green', note: 'i+rug (a를 i로 들음)' },
  { t: 'An apple.', a: ['an apple'], ex: 'green', note: 'an apple 완벽' },
  { t: 'An apple.', a: ['a apple'], ex: 'green', note: 'an → a' },
  { t: 'An apple.', a: ['uh apple'], ex: 'green', note: 'an → uh' },
  { t: 'An apple.', a: ['hey apple'], ex: 'green', note: 'an → hey' },
  { t: 'An apple.', a: ['apple'], ex: 'green', note: 'an 탈락' },
  { t: 'An apple.', a: ['anapple'], ex: 'green', note: 'an이 붙어 1낱말' },
  /* the — 한국어 화자의 '더/디' */
  { t: 'The rug.', a: ['the rug'], ex: 'green', note: 'the 완벽' },
  { t: 'The rug.', a: ['da rug'], ex: 'green', note: 'the → da(더)' },
  { t: 'The rug.', a: ['de rug'], ex: 'green', note: 'the → de(더)' },
  { t: 'The rug.', a: ['thee rug'], ex: 'green', note: 'the → thee(디)' },
  { t: 'The rug.', a: ['ze rug'], ex: 'green', note: 'the → ze' },
  { t: 'The rug.', a: ['rug'], ex: 'green', note: 'the 탈락' },
  { t: 'The rug.', a: ['therug'], ex: 'green', note: 'the가 붙어 1낱말' }
];

/* 관사 낱말이 화면에서 어떤 색(ok/part/no)으로 칠해져야 하는지 — a와 the는 섞지 않는다 */
var TOKEN_CASES = [
  { t: 'A rug.', a: 'uh rug', tok: 'a', state: 'ok', note: 'a → uh' },
  { t: 'A rug.', a: 'arug', tok: 'a', state: 'ok', note: 'a 붙은 말' },
  { t: 'A rug.', a: 'rug', tok: 'a', state: 'ok', note: 'a 탈락' },
  { t: 'A rug.', a: 'hey rug', tok: 'a', state: 'ok', note: 'a → hey' },
  { t: 'A rug.', a: 'irug', tok: 'a', state: 'ok', note: 'a → i+rug' },
  { t: 'A rug.', a: 'the rug', tok: 'a', state: 'no', note: 'the로 읽으면 a는 빨강' },
  { t: 'The rug.', a: 'da rug', tok: 'the', state: 'ok', note: 'the → 더' },
  { t: 'The rug.', a: 'di rug', tok: 'the', state: 'ok', note: 'the → 디' },
  { t: 'The rug.', a: 'a rug', tok: 'the', state: 'no', note: 'a로 읽으면 the는 빨강' },
  { t: 'The elephant.', a: 'the elephant', tok: 'the', state: 'ok', note: '모음 앞 the' }
];

/* the + 모음/자음 발음 팁 */
var THE_CASES = [
  { s: 'the apple', next: 'apple', kind: 'vowel', say: '디' },
  { s: 'the rug', next: 'rug', kind: 'cons', say: '더' },
  { s: 'the hour', next: 'hour', kind: 'vowel', say: '디', note: 'h 묵음' },
  { s: 'the honest boy', next: 'honest', kind: 'vowel', say: '디', note: 'h 묵음' },
  { s: 'the university', next: 'university', kind: 'cons', say: '더', note: '/juː/' },
  { s: 'the one', next: 'one', kind: 'cons', say: '더', note: '/w/' },
  { s: 'the elephant and the pig', next: 'pig', kind: 'cons', say: '더', note: '문장 속 여러 the' }
];

var RANK = { red: 1, yellow: 2, green: 3 };
function ok(grade, ex) {
  if (ex === 'green') return grade === 'green';
  if (ex === 'yellow+') return RANK[grade] >= 2;
  return grade === 'red';
}

var fail = 0;
CASES.forEach(function (c, i) {
  var r = J.score(c.t, c.a, null);
  var pass = ok(r.grade, c.ex);
  if (!pass) fail++;
  console.log((pass ? '✓' : '✗') + ' ' + (i + 1) + '. ' + c.t + ' ← "' + (c.a[0] || '(없음)') + '"  ' +
    r.grade + ' ' + Math.round(r.acc * 100) + '%  (' + c.note + ')  ' + r.message);
});

TOKEN_CASES.forEach(function (c, i) {
  var r = J.score(c.t, [c.a], null);
  var tk = null;
  for (var k = 0; k < r.tokens.length; k++) if (String(r.tokens[k].raw).toLowerCase().replace(/[^a-z]/g, '') === c.tok) { tk = r.tokens[k]; break; }
  var pass = !!tk && tk.state === c.state;
  if (!pass) fail++;
  console.log((pass ? '✓' : '✗') + ' 관사' + (i + 1) + '. ' + c.t + ' ← "' + c.a + '"  ' + c.tok + '=' + (tk ? tk.state + ' ' + Math.round(tk.sim * 100) + '%' : '없음') + '  (' + c.note + ')');
});

THE_CASES.forEach(function (c, i) {
  var tips = J.theTips(c.s);
  var hit = null;
  for (var k = 0; k < tips.length; k++) if (tips[k].next === c.next) { hit = tips[k]; break; }
  var pass = !!hit && hit.kind === c.kind && hit.text.indexOf("'" + c.say + "'") >= 0;
  if (!pass) fail++;
  console.log((pass ? '✓' : '✗') + ' the' + (i + 1) + '. ' + c.s + ' → ' + (hit ? hit.kind + ' ' + hit.text : '팁 없음') + (c.note ? '  (' + c.note + ')' : ''));
});

/* 책 문장 전수: 그대로 읽으면 100% 초록 */
var g = { window: {} };
if (typeof global !== 'undefined') global.window = g.window;
eval(fs.readFileSync(path.join(__dirname, '..', 'reading-plus', 'data.js'), 'utf8'));
var D = g.window.RP_DATA, bad = 0, n = 0;
if (D && D.books) {
  D.books.forEach(function (b) {
    (b.s || []).forEach(function (sn) {
      if (!sn || typeof sn.e !== 'string') return;
      n++;
      var r = J.score(sn.e, [sn.e], null);
      if (!(r.acc >= 0.999) || r.grade !== 'green') { bad++; if (bad <= 5) console.log('  ✗ 그대로 읽기: ' + sn.e + ' ' + r.grade); }
    });
  });
}
console.log('\n문장 ' + n + '개 · 그대로 읽기 실패 ' + bad + ' · 케이스 실패 ' + fail + ' / ' + (CASES.length + TOKEN_CASES.length + THE_CASES.length));
process.exit(fail || bad ? 1 : 0);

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
  { t: 'I see a big cat.', a: ['um i see a big cat uh'], ex: 'green', note: '군더더기 섞임' }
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
console.log('\n문장 ' + n + '개 · 그대로 읽기 실패 ' + bad + ' · 케이스 실패 ' + fail + ' / ' + CASES.length);
process.exit(fail || bad ? 1 : 0);

/* 유니혀니 영어·파닉스 놀이터 — 파닉스 학습 데이터 (v2)
   · v2: 단어·구·문장·퀴즈 원리 데이터는 v1 그대로,
         포도 동화 「소리 씨앗 숲」의 4장 · 16유닛 장소/응원/클리어 대사를 STORY로 더했습니다.
   자료 출처: Reading Universe 「Free Read Sheets for Each Phonics Skill」
   https://readinguniverse.org/article/explore-teaching-topics/word-recognition/phonics/free-read-sheets-for-each-phonics-skill
   각 스킬의 Student Read Sheet(PDF)에서 단어(Words)·짧은 구(Phrases)·문장(Sentences)을 그대로 옮겼습니다.
   · words / phrases / sentences : 시트에 실린 그대로
   · km : 뜻 힌트용 한국어 뜻(퀴즈에 쓰는 단어만)
   · kind / target : 단어 안에서 강조(하이라이트)할 글자와 음소 쪼개기 기준
       sub        — target 글자를 첫 위치에서 강조
       magic      — 매직 e(모음은 이름소리, 끝 e는 소리 없음)
       blend-start/ blend-end — 첫/끝 자음군
       double     — 겹자음(FLOSS)
       none       — 강조 없음
   · letters : 알파벳 음가 단계 전용
*/
(function (global) {
  'use strict';

  function P(key, label, opt) {
    var p = { key: key, label: label, words: [], phrases: [], sentences: [], km: {}, kind: 'sub', target: key };
    if (opt) for (var k in opt) if (Object.prototype.hasOwnProperty.call(opt, k)) p[k] = opt[k];
    return p;
  }

  /* ─────────────────────────── 🌱 기초 파닉스 ─────────────────────────── */

  var ALPHABET = [
    ['a', '/æ/', '애', 'apple', '사과'],
    ['b', '/b/', '브', 'ball', '공'],
    ['c', '/k/', '크', 'cat', '고양이'],
    ['d', '/d/', '드', 'dog', '강아지'],
    ['e', '/e/', '에', 'egg', '달걀'],
    ['f', '/f/', '프', 'fish', '물고기'],
    ['g', '/g/', '그', 'goat', '염소'],
    ['h', '/h/', '흐', 'hat', '모자'],
    ['i', '/ɪ/', '이', 'ink', '잉크'],
    ['j', '/dʒ/', '즈', 'jam', '잼'],
    ['k', '/k/', '크', 'kite', '연'],
    ['l', '/l/', '을', 'leaf', '나뭇잎'],
    ['m', '/m/', '므', 'map', '지도'],
    ['n', '/n/', '느', 'nest', '둥지'],
    ['o', '/ɒ/', '오', 'octopus', '문어'],
    ['p', '/p/', '프', 'pig', '돼지'],
    ['q', '/kw/', '쿠', 'queen', '여왕'],
    ['r', '/r/', '르', 'rock', '돌'],
    ['s', '/s/', '스', 'sun', '해'],
    ['t', '/t/', '트', 'top', '팽이'],
    ['u', '/ʌ/', '어', 'umbrella', '우산'],
    ['v', '/v/', '브', 'van', '밴'],
    ['w', '/w/', '우', 'web', '거미줄'],
    ['x', '/ks/', '크스', 'fox', '여우'],
    ['y', '/j/', '이', 'yam', '고구마'],
    ['z', '/z/', '즈', 'zebra', '얼룩말']
  ];

  var L_BASIC = [
    {
      id: 'alphabet', level: 'basic', icon: '🔤', title: '알파벳 소리', sub: 'a ~ z 26글자 음가',
      patterns: [P('alphabet', 'a ~ z', {
        kind: 'none',
        rule: '글자마다 소리가 하나씩 있어요. 글자를 보며 그 소리로 읽어요.',
        tip: '글자를 누르면 그 글자로 시작하는 단어를 읽어 줘요.',
        letters: ALPHABET,
        words: ['apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'goat', 'hat', 'ink', 'jam',
          'kite', 'leaf', 'map', 'nest', 'octopus', 'pig', 'queen', 'rock', 'sun', 'top',
          'umbrella', 'van', 'web', 'fox', 'yam', 'zebra'],
        phrases: ['got a dog', 'tag a dog', 'a mop', 'got a pot', 'tap a cap', 'a top', 'a map', 'a red hat'],
        sentences: ['I see a cat.', 'A dog can run.', 'The sun is hot.', 'I got a map.', 'Tap the top.'],
        km: { apple: '사과', ball: '공', cat: '고양이', dog: '강아지', egg: '달걀', fish: '물고기', hat: '모자', map: '지도', sun: '해', web: '거미줄' }
      })]
    },
    {
      id: 'short-a', level: 'basic', icon: '🍎', title: '단모음 a', sub: 'cat · map · hat',
      patterns: [P('a', 'a', {
        rule: "짧은 a는 입을 크게 벌려 '애'. 받침이 있으면 짧게 끊어 읽어요.",
        tip: 'c - a - t 처럼 소리를 하나씩 짚고, 이어서 cat',
        words: ['rat', 'had', 'map', 'sat', 'hat', 'cab', 'mad', 'bat', 'lap', 'sad', 'lab', 'nag', 'dad', 'pan', 'tan', 'man'],
        phrases: ['dad is sad', 'is a nag', 'a map', 'the cab', 'in the lab', 'tap the map'],
        sentences: ['The dad is sad.', 'It is on the map.', 'He is in the lab.'],
        km: { rat: '쥐', map: '지도', hat: '모자', cab: '택시', sad: '슬픈', bat: '박쥐·방망이', lab: '실험실', dad: '아빠', pan: '냄비', man: '남자' }
      })]
    },
    {
      id: 'short-e', level: 'basic', icon: '🥚', title: '단모음 e', sub: 'pet · red · web',
      patterns: [P('e', 'e', {
        rule: "짧은 e는 입을 살짝 벌리고 '에'. 짧고 납작한 소리예요.",
        tip: 'p - e - t 를 또박또박, 이어서 pet',
        words: ['men', 'leg', 'pet', 'red', 'ten', 'beg', 'yet', 'fed', 'web', 'wet', 'bed', 'pen', 'net', 'set'],
        phrases: ['on my leg', 'the men', 'was red', 'see a web', 'the pet', 'is wet'],
        sentences: ['The dot on my leg was red.', 'The pet is wet.', 'The men see a web.'],
        km: { men: '남자들', leg: '다리', pet: '반려동물', red: '빨간', ten: '열', web: '거미줄', bed: '침대', pen: '펜', net: '그물' }
      })]
    },
    {
      id: 'short-i', level: 'basic', icon: '🐟', title: '단모음 i', sub: 'fin · pin · kid',
      patterns: [P('i', 'i', {
        rule: "짧은 i는 입꼬리를 옆으로 당겨 '이'. 짧게 '이' 소리만 내요.",
        tip: 'f - i - n 을 짚고, 이어서 fin',
        words: ['fin', 'dig', 'lip', 'big', 'hid', 'pit', 'rip', 'pin', 'kid', 'wig', 'sip', 'fit', 'Tim'],
        phrases: ['got the wig', 'the pin', 'a sip', 'I hid', 'had a fit', 'fit the wig'],
        sentences: ['I got the wig from mom.', 'Tim had a fit.', 'I hid the pin in a box.'],
        km: { fin: '지느러미', dig: '파다', lip: '입술', big: '큰', pit: '구덩이·씨', pin: '핀', kid: '아이', wig: '가발', sip: '한 모금', fit: '맞다·짜증' }
      })]
    },
    {
      id: 'short-o', level: 'basic', icon: '🐙', title: '단모음 o', sub: 'hot · log · pot',
      patterns: [P('o', 'o', {
        rule: "짧은 o는 입을 동그랗게 하고 '오'. 짧게 '아'에 가까운 소리예요.",
        tip: 'h - o - t 을 짚고, 이어서 hot',
        words: ['rod', 'hot', 'sob', 'not', 'hop', 'cot', 'mop', 'got', 'mom', 'log', 'nod', 'pot', 'top', 'Bob'],
        phrases: ['on the log', 'hop up', 'did nod', 'I sob', 'the pot', 'the hot pot'],
        sentences: ['Can you hop up on the log?', 'My mom will nod when I sob.', 'Can you get the pot from the box?'],
        km: { rod: '막대', hot: '뜨거운', sob: '훌쩍이다', hop: '깡충 뛰다', mop: '대걸레', got: '받았다', mom: '엄마', log: '통나무', nod: '끄덕이다', pot: '냄비' }
      })]
    },
    {
      id: 'short-u', level: 'basic', icon: '☕', title: '단모음 u', sub: 'tub · cup · bug',
      patterns: [P('u', 'u', {
        rule: "짧은 u는 입을 조금 벌리고 '어'. 턱을 살짝 내리고 짧게 내요.",
        tip: 't - u - b 을 짚고, 이어서 tub',
        words: ['tub', 'hut', 'rug', 'nut', 'cup', 'cut', 'mud', 'gum', 'hug', 'mug', 'fun', 'pup', 'bug', 'hum'],
        phrases: ['a mug', 'had fun', 'the tub', 'the pup', 'in the hut', 'the bug'],
        sentences: ['The pup had fun in the tub.', 'The mug is hot.', 'The bug is in the hut.'],
        km: { tub: '욕조', hut: '오두막', rug: '깔개', nut: '견과', cup: '컵', cut: '자르다', mud: '진흙', gum: '껌', hug: '포옹', mug: '머그컵', fun: '재미', pup: '강아지' }
      })]
    },
    {
      id: 'digraph', level: 'basic', icon: '🔠', title: '이중자음 ch·sh·th', sub: 'chin · ship · thin',
      patterns: [
        P('ch', 'ch', {
          rule: 'c와 h가 만나면 하나의 소리 /ch/ (취).',
          tip: 'ch는 한 덩어리 소리라 한 번에 읽어요.',
          kind: 'sub', target: 'ch',
          words: ['chin', 'chop', 'chat', 'chip', 'chum', 'Chad', 'chest', 'rich', 'much', 'such'],
          phrases: ['on my chin', 'chat with Tim', 'chop it up', 'is my chum', 'had a chip'],
          sentences: ['I got a cut on my chin.', 'Chad will chat with Tim.', 'Can you chop it up?', 'Cal is my chum.', 'I had a chip with dip.'],
          km: { chin: '턱', chop: '자르다', chat: '이야기하다', chip: '조각·칩', chum: '친구', rich: '부유한' }
        }),
        P('sh', 'sh', {
          rule: 's와 h가 만나면 하나의 소리 /sh/ (쉬).',
          tip: "조용히 하라는 '쉬~' 소리예요.",
          kind: 'sub', target: 'sh',
          words: ['shot', 'cash', 'shut', 'wish', 'shed', 'fish', 'shop', 'dish', 'rash', 'rush'],
          phrases: ['got a shot', 'get the cash', 'shut it', 'did wish', 'in the shed'],
          sentences: ['I got a shot in my leg.', 'Can you get the cash from the box?', 'Did you shut it off?', 'Josh did wish for a fish.', 'I saw a bug in the shed.'],
          km: { shot: '주사·발사', cash: '현금', shut: '닫다', wish: '바라다', shed: '창고', fish: '물고기', shop: '가게', dish: '접시' }
        }),
        P('th', 'th', {
          rule: 't와 h가 만나면 /th/ (번데기 소리). 혀끝을 이 사이에 살짝.',
          tip: 'this, thin처럼 혀끝을 살짝 물고 바람을 내요.',
          kind: 'sub', target: 'th',
          words: ['thin', 'bath', 'with', 'moth', 'path', 'them', 'this', 'then', 'math', 'thick'],
          phrases: ['is thin', 'in the bath', 'with Chad', 'big moth', 'on the path'],
          sentences: ['The dog is thin.', 'Can you get in the bath?', 'I will go with Chad on the path.', 'This is a big moth.', 'I will do math with them.'],
          km: { thin: '얇은', bath: '목욕', moth: '나방', path: '오솔길', them: '그들', this: '이것', then: '그때', math: '수학', thick: '두꺼운' }
        }),
        P('review', 'ch·sh·th 섞어 읽기', {
          rule: 'ch·sh·th가 한 문장 안에 섞여 있어도 하나씩 또박또박 읽어요.',
          tip: '문장을 먼저 듣고, 이어서 따라 읽어 보세요.',
          kind: 'dg', target: '',
          words: ['shop', 'dish', 'rush', 'chat', 'thin', 'math', 'chip', 'fish', 'this', 'shut'],
          phrases: ['get the cash', 'in the bath', 'on my chin', 'big moth', 'in the shed'],
          sentences: [
            'Josh shut the lid on the box.',
            'Beth will go to the mall with her chum Pam.',
            'Chad ran on the path to get his pet.',
            'Do you like to do math?',
            'I have to go in the bath.',
            'The fish is on the dish.',
            'I will get cash from dad.',
            'Kim is in a rush to get to the shop.',
            'Tan can chop up the log.',
            'The kid has a bad rash.'
          ],
          km: { shop: '가게', dish: '접시', math: '수학', cash: '현금', fish: '물고기' }
        })
      ]
    }
  ];

  /* ─────────────────────────── 🚀 점프 파닉스 ─────────────────────────── */

  var L_JUMP = [
    {
      id: 'blends', level: 'jump', icon: '🧩', title: '자음군 Blends', sub: 'frog · sled · nest',
      patterns: [
        P('begin', '앞 자음군', {
          rule: '자음 두 개가 붙어 있어도 소리는 각각 살려서 이어 읽어요. f-r-o-g → frog',
          tip: '두 자음을 빠르게 이어 붙이면 한 소리처럼 들려요.',
          kind: 'blend-start',
          words: ['frog', 'snap', 'drag', 'skin', 'trash', 'grab', 'clip', 'plug', 'sled', 'drop', 'twig', 'skip', 'smash', 'glad', 'twin', 'spin', 'flat', 'swim'],
          phrases: ['his twin', 'can snap', 'on my skin', 'can grab it', 'will clip it', 'will plug', 'got the twig', 'can skip', 'drag and drop', 'so glad'],
          sentences: [
            'Drag the sled to the shed.',
            'I am glad I did not drop the frog.',
            'The cup will smash if I drop it.',
            'Get the trash to the bin.',
            'Ben and his twin can skip.',
            'I got the twig from the box.',
            'The bug was on my skin.',
            'Dad will plug it in.'
          ],
          km: { frog: '개구리', snap: '딱 부러뜨리다', drag: '끌다', trash: '쓰레기', grab: '움켜쥐다', sled: '썰매', twig: '잔가지', glad: '기쁜', twin: '쌍둥이', swim: '수영하다' }
        }),
        P('end', '끝 자음군', {
          rule: '단어 끝에 자음이 두 개 붙어도 둘 다 소리 내요. n-e-s-t → nest',
          tip: '끝소리를 흘리지 말고 또박또박 맺어 주세요.',
          kind: 'blend-end',
          words: ['nest', 'silk', 'pump', 'risk', 'self', 'gasp', 'elk', 'wisp', 'raft', 'twist', 'pond', 'lift', 'film', 'wilt', 'fist', 'vent', 'lend', 'dusk', 'shelf', 'tent'],
          phrases: ['in the tent', 'at dusk', 'bend and twist', 'spent the cash', 'lift the shelf', 'blast it off', 'take a risk', 'a new trend', 'pump it up', 'film the skit', 'on the pond', 'it was swift'],
          sentences: [
            'Dad will stand in the tent until dusk.',
            'Jake spent all his cash at the mall.',
            'The class will film the skit.',
            'I love crisp crust on my pizza.',
            'Jan will lift the shelf to get the book that fell.',
            'The branches bend and twist in the wind.'
          ],
          km: { nest: '둥지', silk: '비단', risk: '위험', self: '자기', pond: '연못', lift: '들어 올리다', film: '영화·필름', fist: '주먹', dusk: '해질녘', tent: '텐트' }
        }),
        P('drtr', 'dr · tr', {
          rule: 'd-r은 /드르/, t-r은 /트르/로 굴려 읽어요. drag, trip',
          tip: 'r 소리를 살짝 굴려 주세요.',
          kind: 'blend-start',
          words: ['drip', 'trot', 'drag', 'tram', 'trim', 'drum', 'trip', 'drop', 'trash', 'drab'],
          phrases: ['his trash', 'can trot', 'on the tram', 'will trim', 'got a drum', 'did not trip'],
          sentences: ['Drag the sled to the shed.', 'I did not drop the flag.', 'Get the trash to the bin.', 'I got on the tram at six.', 'Stan will get a trim.', 'I got a big drum at the mall.', 'I will go on a fun trip!'],
          km: { drip: '뚝뚝 떨어지다', trot: '속보로 걷다', drag: '끌다', tram: '전차', trim: '다듬다', drum: '북', trip: '여행', drop: '떨어뜨리다' }
        })
      ]
    },
    {
      id: 'glued', level: 'jump', icon: '🔗', title: '글루드 사운드', sub: '-am · -all · -ng · -nk',
      patterns: [
        P('am', '-am', {
          rule: 'a와 m이 붙어 /암/ 하고 한 덩어리로 들려요. j-a-m → jam',
          tip: "끝의 '암'을 한 소리처럼 붙여 읽어요.",
          kind: 'sub', target: 'am',
          words: ['jam', 'ram', 'ham', 'yam', 'Pam', 'dam', 'Cam', 'bam', 'Sam', 'camp', 'lamp', 'damp', 'ramp'],
          phrases: ['in a jam', 'the big ram', 'hot yam', 'at camp', 'is damp', 'the ramp'],
          sentences: ['I had a big yam.', 'I got the jam.', 'Can I get the ham?', 'The ram is damp.', 'Is the lamp hot?', 'I go to camp.', 'Cam got into a big jam.'],
          km: { jam: '잼', ram: '숫양', ham: '햄', yam: '고구마', camp: '캠프', lamp: '램프', damp: '축축한', ramp: '경사로' }
        }),
        P('an', '-an', {
          rule: 'a와 n이 붙어 /안/ 한 덩어리. m-a-n → man',
          tip: "끝의 '안'을 붙여 읽어요.",
          kind: 'sub', target: 'an',
          words: ['man', 'pan', 'tan', 'ran', 'can', 'Dan', 'hand', 'sand', 'band', 'van'],
          phrases: ['the man', 'a pan', 'can run', 'in the sand', 'on my hand', 'the tan pup'],
          sentences: ['The tan pup ran to the man.', 'I have a pot and a pan.', 'Bob is mad at Dan.', 'I got a cup for the man.', 'I got a cut on my hand.', 'I can dig in the sand.'],
          km: { man: '남자', pan: '냄비', tan: '볕에 탄', ran: '달렸다', can: '할 수 있다', hand: '손', sand: '모래', van: '밴' }
        }),
        P('all', '-all', {
          rule: 'a와 ll이 붙어 /올/. b-a-ll → ball',
          tip: "끝의 '올'을 한 소리로 붙여 읽어요.",
          kind: 'sub', target: 'all',
          words: ['hall', 'tall', 'fall', 'call', 'all', 'mall', 'ball', 'wall', 'small', 'stall'],
          phrases: ['in the hall', 'the big ball', 'got a call', 'did not fall', 'up the wall', 'at the mall'],
          sentences: ['I got the big ball.', 'Do not run in the hall.', 'Can I call my mom?', 'I got a box at the mall.', 'I see a tall wall.'],
          km: { hall: '복도', tall: '키 큰', fall: '넘어지다', call: '부르다', mall: '쇼핑몰', ball: '공', wall: '벽', small: '작은' }
        }),
        P('ng', '-ng', {
          rule: 'n과 g가 붙어 코로 울리는 /응/. s-i-ng → sing',
          tip: '코가 울리는 소리예요.',
          kind: 'sub', target: 'ng',
          words: ['sing', 'hang', 'lungs', 'song', 'rang', 'thing', 'long', 'hung', 'bang', 'ring', 'wing', 'sang', 'fangs'],
          phrases: ['sang the song', 'two fangs', 'long wings', 'will bang on it', 'rang the bell', 'hung it up'],
          sentences: ['The big dog has two fangs.', 'Dad sang a song to mom.', 'We rang the bell when it was time to go.', 'The black bug has long wings.', 'Ming hung up her new dress.', 'Kim will bang on the tom-toms.'],
          km: { sing: '노래하다', hang: '걸다', song: '노래', thing: '것', long: '긴', ring: '반지·종소리', wing: '날개', bang: '쿵 치다' }
        }),
        P('nk', '-nk', {
          rule: 'n과 k가 붙어 /응크/. b-a-nk → bank',
          tip: '코로 울리고 k에서 딱 끊어요.',
          kind: 'sub', target: 'nk',
          words: ['bank', 'tank', 'sank', 'thank', 'rank', 'yank', 'link', 'mink', 'sink', 'think', 'pink', 'wink', 'honk', 'junk', 'bunk', 'trunk', 'bonk', 'chunk'],
          phrases: [],
          sentences: ['The pup will yank the ball from my hand.', 'I think I will get a pink ball at the mall.', 'Can you put the junk in the trash bin?'],
          km: { bank: '은행', tank: '탱크', sank: '가라앉았다', thank: '고마워하다', link: '연결', sink: '싱크대', think: '생각하다', pink: '분홍', wink: '윙크', trunk: '줄기·트렁크' }
        })
      ]
    },
    {
      id: 'ck', level: 'jump', icon: '🧦', title: '-ck 규칙', sub: 'sock · luck · duck',
      patterns: [P('ck', 'ck', {
        rule: '짧은 모음 바로 뒤의 /크/ 소리는 ck로 써요. sock, duck',
        tip: '모음이 짧으면 ck, 길면 k예요.',
        kind: 'sub', target: 'ck',
        words: ['sock', 'back', 'luck', 'neck', 'quick', 'deck', 'sick', 'lock', 'pack', 'duck', 'quack', 'check', 'thick', 'shock', 'chick'],
        phrases: ['a red sock', 'in the back', 'has luck', 'on my neck', 'did it quick', 'on the deck', 'a sick chick', 'duck will quack', 'did check', 'will lock', 'a thick pack', 'in shock'],
        sentences: ['I saw a red sock on the path.', 'I will go to the deck in the back.', 'The vet will check the sick chick.', 'I got a cut on my neck.', 'I was quick to lock the shed.', 'The duck will quack at the fish.', 'I got a thick pack of gum.', 'I was in shock at my luck!'],
        km: { sock: '양말', back: '등·뒤', luck: '운', neck: '목', quick: '빠른', deck: '갑판', sick: '아픈', lock: '잠그다', pack: '꾸러미', duck: '오리', thick: '두꺼운' }
      })]
    },
    {
      id: 'floss', level: 'jump', icon: '🌸', title: 'FLOSS 겹자음', sub: 'puff · tell · jazz',
      patterns: [P('floss', 'ff · ll · ss · zz', {
        rule: '짧은 단어 끝이 f·l·s·z 소리면 글자를 두 번 써요. puff, tell, pass, jazz',
        tip: 'f l s z → ff ll ss zz 로 두 번!',
        kind: 'double',
        words: ['puff', 'tell', 'pass', 'jazz', 'toss', 'spill', 'press', 'buzz', 'staff', 'chill', 'shell', 'sniff', 'fizz', 'cross', 'fluff', 'bass', 'dress', 'floss', 'stuff', 'fuzz', 'spell', 'drill', 'chess', 'yell', 'grill'],
        phrases: ['can tell me', 'likes jazz', 'will toss', 'a pink shell', 'got a chill', 'will cross', 'the black dress', 'plays chess', 'on the grill', 'has stuff'],
        sentences: ['Mom said, "Tell dad to put the hot dogs on the grill!"', 'I saw a pink shell in the hot sand.', 'Can you get the drill from the shed?', 'I had the chills when I was ill.', 'I will cross the path.'],
        km: { puff: '한 모금·불다', tell: '말하다', pass: '지나가다', jazz: '재즈', toss: '던지다', spill: '쏟다', press: '누르다', buzz: '윙윙거리다', shell: '껍질', dress: '드레스', chess: '체스', grill: '구이' }
      })]
    },
    {
      id: 'y', level: 'jump', icon: '🪁', title: 'y가 모음일 때', sub: 'cry · candy · puppy',
      patterns: [
        P('yi', 'y = /아이/', {
          rule: '한 음절 단어 끝의 y는 /아이/로 읽어요. my, cry, sky',
          tip: 'y가 i처럼 이름소리를 내요.',
          kind: 'sub', target: 'y',
          words: ['by', 'my', 'shy', 'cry', 'fly', 'dry', 'try', 'why', 'spy', 'fry', 'sly', 'sky'],
          phrases: ['did cry', 'a sly fox', 'will spy', 'is not shy'],
          sentences: ['Why did you fry the fish?', 'The sly fox will try to get the chick in the pen.'],
          km: { shy: '수줍은', cry: '울다', fly: '날다', dry: '마른', try: '해 보다', spy: '몰래 보다·첩자', sly: '교활한', sky: '하늘' }
        }),
        P('ye', 'y = /이/', {
          rule: '긴 단어 끝의 y는 /이/로 읽어요. candy, puppy, happy',
          tip: '이름소리가 아니라 짧은 이 소리예요.',
          kind: 'sub', target: 'y',
          words: ['mommy', 'daddy', 'twenty', 'fifty', 'thrifty', 'candy', 'plenty', 'clumsy', 'puppy', 'pantry', 'hefty', 'baby', 'nifty', 'retry'],
          phrases: ['a soft puppy', 'twenty chips', 'fifty kids', 'is clumsy', 'is not shy', 'mommy and daddy'],
          sentences: ['There are twenty socks in the basket.', 'I got plenty of candy at the mall.', 'Nate is a clumsy kid.', 'There are plenty of snacks in the pantry.', 'I got twenty bags of candy at the shop.'],
          km: { mommy: '엄마', daddy: '아빠', twenty: '스무', fifty: '쉰', candy: '사탕', plenty: '많음', clumsy: '서투른', puppy: '강아지', pantry: '식료품 저장실', baby: '아기' }
        })
      ]
    },
    {
      id: 'magic-e', level: 'jump', icon: '🪄', title: '매직 e', sub: 'cake · bike · home',
      patterns: [
        P('ae', 'a_e', {
          rule: '끝의 e는 소리 없이, 앞 모음 a를 이름소리 /에이/로 바꿔요. c-a-k-e → cake',
          tip: 'e가 한 칸 건너뛰어 a를 톡 치고 이름을 알려 줘요.',
          kind: 'magic', target: 'a',
          words: ['name', 'gate', 'make', 'plane', 'late', 'bake', 'blame', 'shade', 'shame', 'plate', 'flake', 'shake', 'cake', 'grape', 'date'],
          phrases: ['felt shame', 'to be late', 'shake it off', 'on the plate', 'on the plane', 'in the shade', 'in the gate', 'bake the cake', 'do not blame'],
          sentences: ['I do not want to be late for my date with Kate.', 'Jake put cake and chips on his plate.', 'To get to Beth\u2019s house, you have to go in the gate and then up the path.', 'Do not blame mom for the mess that you made.'],
          km: { name: '이름', gate: '대문', make: '만들다', plane: '비행기', late: '늦은', bake: '굽다', plate: '접시', cake: '케이크', grape: '포도', shade: '그늘' }
        }),
        P('ie', 'i_e', {
          rule: '끝의 e가 앞 i를 이름소리 /아이/로 바꿔요. b-i-k-e → bike',
          tip: 'e는 조용히, i는 이름을 말해요.',
          kind: 'magic', target: 'i',
          words: ['fine', 'line', 'white', 'pine', 'pipe', 'hide', 'bribe', 'wipe', 'drive', 'slime', 'five', 'bride', 'nine', 'twine', 'slide', 'bike'],
          phrases: ['it is mine', 'wipe the slime', 'are ripe', 'saw it glide', 'use twine', 'slide down', 'got a dime', 'on the line', 'bride in white'],
          sentences: ['Mom had to wipe the slime off of Jack\u2019s bike.', 'I like to eat grapes that are ripe.', 'I had to use twine to close the bag.', 'I saw the kite glide in the sky.', 'The class will walk in line down the hall.'],
          km: { fine: '좋은', line: '줄', white: '흰', pine: '소나무', pipe: '관', hide: '숨다', wipe: '닦다', drive: '운전하다', five: '다섯', nine: '아홉', bike: '자전거' }
        }),
        P('oe', 'o_e', {
          rule: '끝의 e가 앞 o를 이름소리 /오우/로 바꿔요. h-o-m-e → home',
          tip: 'o가 이름을 말하고 e는 조용해요.',
          kind: 'magic', target: 'o',
          words: ['robe', 'cone', 'home', 'rode', 'hope', 'pole', 'globe', 'phone', 'slope', 'bone', 'hole', 'vote', 'note', 'rope'],
          phrases: ['on the globe', 'down the slope', 'bike broke', 'the cute kid'],
          sentences: ['Tom puts on his robe when he gets home.', 'The dog dug a hole for his bone.'],
          km: { robe: '가운', cone: '원뿔', home: '집', rode: '탔다', hope: '희망', globe: '지구본', phone: '전화', slope: '비탈', bone: '뼈', hole: '구멍', vote: '투표' }
        }),
        P('eeue', 'e_e · u_e', {
          rule: 'e_e는 /이-/, u_e는 /유-/. 끝 e가 앞 모음을 이름소리로!',
          tip: 'flute, cute, theme',
          kind: 'magic', target: 'u',
          words: ['theme', 'Steve', 'eve', 'Pete', 'use', 'rule', 'tube', 'cute', 'June', 'rude', 'mute', 'flute', 'mule', 'tune', 'cube', 'fuse'],
          phrases: ['Steve and Pete', 'is the theme', 'got the cube', 'can mute', 'in June', 'a long tube', 'not rude', 'so cute'],
          sentences: ['Steve and Pete are not here.', 'What is the new theme for the class?', 'Kate played a tune on her flute.', 'You cannot be rude in class.', 'In June it is very hot.', 'The baby is so cute.'],
          km: { theme: '주제', use: '쓰다', rule: '규칙', tube: '관', cute: '귀여운', June: '6월', rude: '무례한', mute: '소리 끄다', flute: '플루트', tune: '곡조', cube: '정육면체' }
        }),
        P('mix', '매직 e 섞어 읽기', {
          rule: 'a_e·i_e·o_e·u_e를 한 번에 섞어 읽어 봐요.',
          tip: '어떤 모음이 이름을 말하는지 찾아보세요.',
          kind: 'magic', target: 'a',
          words: ['shake', 'slide', 'globe', 'cute', 'plane', 'grape', 'broke', 'drive', 'rude', 'slope', 'eve', 'use', 'flute', 'bride', 'white', 'home'],
          phrases: ['on the globe', 'drive the truck', 'play the flute', 'bride in white', 'drank the shake', 'swing and slide', 'down the slope', 'on the plane', 'bike broke', 'the cute kid'],
          sentences: ['Jane\u2019s bike broke when it fell down the slope.', 'Eve likes to play the flute.', 'Pete drank the shake with his snack.', 'Nate saw a bride in a white dress.', 'The cute kid was not rude on the plane.', 'Mike will swing and slide with his friends.'],
          km: { shake: '흔들다', slide: '미끄럼틀', globe: '지구본', cute: '귀여운', plane: '비행기', grape: '포도', broke: '망가졌다', drive: '운전하다', rude: '무례한', flute: '플루트' }
        })
      ]
    }
  ];

  /* ─────────────────────────── ⭐ 마스터 파닉스 ─────────────────────────── */

  var L_MASTER = [
    {
      id: 'rcontrol', level: 'master', icon: '🏴‍☠️', title: 'R-통제 모음', sub: 'ar · er · ir · or · ur',
      patterns: [
        P('ar', 'ar', {
          rule: 'a 뒤에 r이 오면 /아r/로 길게 늘어져요. car, star, farm',
          tip: 'r이 앞 모음을 데리고 가요.',
          kind: 'sub', target: 'ar',
          words: ['carp', 'art', 'tart', 'barn', 'card', 'scarf', 'chart', 'charm', 'yarn', 'ark', 'march', 'shark', 'farm', 'dark', 'far', 'yard', 'star', 'spark', 'start', 'smart', 'artist', 'darling', 'garden', 'harvest', 'snarl'],
          phrases: ['with much charm', 'dark in the park', 'will march', 'the barking dog', 'on the farm', 'is so smart', 'it was hard', 'in the yard', 'can start', 'ball of yarn', 'big shark', 'warm scarf'],
          sentences: ['I see a star from the parking lot.', 'Mark the chart with a red pen.', 'It is dark in the park.', 'It can be harsh and cold in the winter.', 'I got a scarf as a gift.', 'The cat can play with the ball of yarn.', 'My class likes to march in a line.', 'There is a red barn on the farm.', 'We can plant seeds in the garden.'],
          km: { art: '미술', barn: '헛간', card: '카드', scarf: '목도리', shark: '상어', farm: '농장', dark: '어두운', star: '별', garden: '정원' }
        }),
        P('er', 'er', {
          rule: 'e 뒤에 r이 오면 /어r/. her, sister, mother',
          tip: '단어 끝 -er은 /어/처럼 가볍게.',
          kind: 'sub', target: 'er',
          words: ['clerk', 'perk', 'stern', 'herd', 'verb', 'fern', 'sister', 'permit', 'brother', 'gather', 'under', 'perhaps', 'hamster', 'silver', 'lobster', 'hermit', 'mother', 'father', 'monster', 'butter'],
          phrases: ['under the shelter', 'saw the clerk', 'is a verb', 'after a late dinner', 'is not stern', 'a huge lobster', 'silver and gold', 'gather the herd', 'the hermit crab', 'get a cool perk'],
          sentences: ['My brother and mother hid under the shelter.', 'Mike’s sister has a bad temper.', 'I like to have bread and butter with my dinner.', 'The monster gave the kids a scare.', 'The farmer will gather the herd of cows.', 'I got silver and gold star stickers.', 'The hermit crab shed his shell.'],
          km: { sister: '자매', brother: '형제', under: '아래', mother: '어머니', father: '아버지', monster: '괴물', butter: '버터', silver: '은', lobster: '바닷가재' }
        }),
        P('ir', 'ir', {
          rule: 'i 뒤에 r이 오면 /어r/. bird, girl, shirt',
          tip: 'er·ur과 같은 소리예요.',
          kind: 'sub', target: 'ir',
          words: ['shirt', 'firm', 'birth', 'bird', 'first', 'dirt', 'squirt', 'quirk', 'twirl', 'thirst', 'thirty', 'whirl', 'skirt', 'third', 'swirl', 'confirm'],
          phrases: ['confirm the date', 'thirteen shirts', 'with a firm grasp', 'will squirt', 'saw thirty birds', 'in the dirt', 'the squirming kid', 'twirl the skirt'],
          sentences: ['The bird sat in the dirt.', 'The hose will squirt the kids.', 'The girl did a twirl in the skirt.', 'I held the bar with a firm grasp.', 'We will pick up the dirty shirts.'],
          km: { shirt: '셔츠', bird: '새', first: '첫째', dirt: '흙', thirst: '갈증', skirt: '치마', third: '셋째', birth: '출생' }
        }),
        P('or', 'or', {
          rule: 'o 뒤에 r이 오면 /오r/. horn, fork, storm',
          tip: '입을 동그랗게 하고 r로 마무리해요.',
          kind: 'sub', target: 'or',
          words: ['born', 'sort', 'form', 'worn', 'snort', 'torch', 'horn', 'corn', 'storm', 'thorn', 'fork', 'torn', 'sport', 'short', 'porch', 'story'],
          phrases: ['honk the horn', 'sort the candy', 'is not short', 'on the back porch', 'will form a line', 'has a thorn', 'page was torn', 'were worn out', 'a big storm', 'kid was born', 'lit the torch', 'got a fork'],
          sentences: ['The thorn got stuck in my arm.', 'The story is about a big storm.', 'She got a fork from the bag.', 'Did you forget to set the clock?', 'The pants were worn out and had a hole.', 'The book was torn.', 'I will sort all of the candy.', 'My class will form a line in the hall.', 'We lit the torch on the back porch.'],
          km: { born: '태어난', sort: '분류하다', horn: '뿔·경적', corn: '옥수수', storm: '폭풍', thorn: '가시', fork: '포크', short: '짧은', porch: '현관', story: '이야기' }
        }),
        P('ur', 'ur', {
          rule: 'u 뒤에 r이 오면 /어r/. fur, turn, church',
          tip: 'er·ir과 같은 소리예요.',
          kind: 'sub', target: 'ur',
          words: ['hurl', 'slur', 'lurk', 'fur', 'church', 'blurb', 'curl', 'burp', 'churn', 'turn', 'burn', 'burst', 'sturdy', 'curt', 'return', 'disturb', 'surf', 'turf', 'slurp', 'blurt'],
          phrases: ['on the curb', 'slurp it up', 'got a burn', 'in the church', 'do not disturb', 'is not sturdy', 'burst of wind', 'went surfing', 'on the turf', 'a big burst'],
          sentences: ['The burn still hurts.', 'There was a burst of flames.', 'Crank and turn the churn.', 'Do not blurt out the number.', 'We went into the church at ten.', 'Do not disturb me while I sleep.', 'I sat on the curb and waited for dad.', 'I like to surf the big waves.'],
          km: { fur: '털', church: '교회', curl: '곱슬', turn: '돌다', burn: '타다', surf: '서핑하다', return: '돌아가다', disturb: '방해하다' }
        }),
        P('mix', '섞어 읽기', {
          rule: 'ar·er·ir·or·ur을 섞어도 r이 앞 모음을 데려가는 건 같아요.',
          tip: '모음+r 덩어리를 한 번에 읽어요.',
          kind: 'rc', target: '',
          words: ['started', 'stirs', 'torches', 'chart', 'parking', 'surfed', 'burned', 'porch', 'thirst', 'charm', 'birth', 'squirm', 'turn', 'church', 'harvest', 'hornet', 'border', 'market', 'fork', 'sharp'],
          phrases: ['stir the broth', 'surf the waves', 'fork and plate', 'birds will fly', 'the stern clerk', 'mark the chart', 'harvest the crops', 'at the market', 'a hornet’s nest', 'on the border'],
          sentences: ['Jane will stir the broth and then she will eat it for dinner.', 'The clerk likes to surf the waves on his day off.', 'The farmer will harvest the crops and sell them at the market.', 'Stan will mark the chart and then give it to his boss.', 'Yang saw a hornet’s nest in the tall pine tree.', 'The birds will fly over the border where it is warmer.', 'Can you put the fork and plate next to the sink?'],
          km: { chart: '도표', market: '시장', fork: '포크', turn: '돌다', church: '교회', border: '경계', harvest: '수확' }
        })
      ]
    },
    {
      id: 'vowelteam', level: 'master', icon: '🌈', title: '모음팀 Vowel Teams', sub: 'ai · ee · oa · oo …',
      patterns: [
        P('ai', 'ai', {
          rule: 'a와 i가 손잡고 /에이/. rain, train, mail',
          tip: '두 글자가 한 소리를 내요.',
          kind: 'sub', target: 'ai',
          words: ['aim', 'quail', 'aid', 'fail', 'pain', 'braid', 'chain', 'rain', 'train', 'mail', 'tail', 'paid', 'trail', 'snail', 'brain', 'stain', 'hail', 'maid', 'claim', 'drain'],
          phrases: ['in his brain', 'rain and hail', 'a huge stain', 'see a quail', 'got the mail', 'did not fail', 'in the drain', 'in your brain', 'wag the tail'],
          sentences: ['I was in pain after I stepped on the nail.', 'I do not want to fail the math quiz.', 'I have to go to training for my new job.', 'It does not always thunder when it rains.', 'The dog wags his tail when he is happy.', 'The brass chain is strong.', 'Mom’s ring fell down the drain!', 'Dad got a check in the mail.'],
          km: { rain: '비', train: '기차', mail: '우편', tail: '꼬리', snail: '달팽이', brain: '뇌', chain: '사슬', pain: '아픔', quail: '메추라기' }
        }),
        P('ay', 'ay', {
          rule: '단어 끝에서는 ai 대신 ay를 써요. play, day, stay',
          tip: '끝소리 /에이/는 ay로 마무리!',
          kind: 'sub', target: 'ay',
          words: ['way', 'pay', 'say', 'play', 'may', 'stay', 'gray', 'pray', 'spray', 'tray', 'haystack', 'display', 'daytime', 'pathway', 'birthday', 'hayride', 'driveway', 'stingray', 'subway', 'sway'],
          phrases: ['will pray', 'can display', 'on the hayride', 'in the driveway', 'may spray it', 'in the daytime', 'gray stingray', 'can’t pay', 'on his birthday'],
          sentences: ['On Monday, I will take the subway to my uncle’s work.', 'I made my payment at the bank.', 'Jack was running in the hallway when he fell and cut his leg.', 'Jay has a birthday in May.', 'I parked the car in the driveway.', 'The jet will stay in the long line on the runway.', 'The branches sway in the wind.', 'We all jumped in the tall haystack on the farm.'],
          km: { way: '길', pay: '지불하다', say: '말하다', play: '놀다', stay: '머물다', gray: '회색', tray: '쟁반', birthday: '생일', subway: '지하철', driveway: '진입로' }
        }),
        P('ea', 'ea', {
          rule: 'e와 a가 손잡고 /이-/. eat, read, team',
          tip: '대부분 /이-/로 읽어요.',
          kind: 'sub', target: 'ea',
          words: ['heat', 'weak', 'meat', 'beans', 'mean', 'read', 'leaf', 'hear', 'teach', 'cream', 'scream', 'dream', 'speak', 'beat', 'peak', 'cheat', 'reach', 'least', 'deal', 'beast', 'heal', 'feast', 'streak', 'team'],
          phrases: ['mom will speak', 'feast of meat', 'reach the top', 'beat the team', 'at the peak', 'did not cheat', 'made a deal', 'teach math', 'had the least', 'in my dream', 'will not heal', 'turned up the heat'],
          sentences: ['Mom will speak to dad and make a plan for the trip.', 'We had a feast of meat.', 'It will take a long time to reach the top of the peak.', 'I will read the story about ice cream to the little kids.', 'In my dream, I will beat the best team.', 'Do not cheat on the test.', 'I made a deal with my pal Mike.', 'I want to teach math when I get older.', 'If the cut stays clean, it will heal.', 'My sister has the least candy.', 'We turned up the heat in the winter.'],
          km: { heat: '열', meat: '고기', read: '읽다', leaf: '잎', teach: '가르치다', cream: '크림', dream: '꿈', team: '팀', beans: '콩', beach: '해변' }
        }),
        P('ee', 'ee', {
          rule: 'e 두 개가 나란히 오면 /이-/. tree, sleep, green',
          tip: '길게 /이-/ 하고 웃는 입 모양이에요.',
          kind: 'sub', target: 'ee',
          words: ['meet', 'week', 'tree', 'beet', 'peek', 'green', 'sleet', 'heel', 'creek', 'speech', 'sleep', 'queen', 'speed', 'creep', 'bleed', 'screen', 'cheer', 'sweep', 'greedy', 'street'],
          phrases: ['sweep then sleep', 'meet the queen', 'made a speech', 'creep and peek', 'need for speed', 'ate the beets', 'full of greed', 'cheered for me', 'in the creek', 'was bleeding', 'on the screen', 'car did screech'],
          sentences: ['You need to sweep and then you can go to sleep.', 'I will meet the king and queen at the party.', 'Jack made a long speech in his class.', 'Beth will creep to bed and peek out from under the blanket.', 'I ate a beet and did not like it.', 'The man was full of greed.', 'Will you cheer for me at the game?', 'I saw a huge fish in the creek.', 'The cut will bleed if it is deep.', 'We will watch a film on the big screen.'],
          km: { meet: '만나다', week: '주', tree: '나무', green: '초록', sleep: '자다', queen: '여왕', speed: '속도', street: '거리', cheer: '응원하다', creek: '개울' }
        }),
        P('igh', 'igh', {
          rule: 'i와 gh가 만나 /아이/로 길게. light, night, high',
          tip: 'gh는 소리 없이 i만 이름을 말해요.',
          kind: 'sub', target: 'igh',
          words: ['high', 'sigh', 'thigh', 'light', 'night', 'fight', 'slight', 'might', 'bright', 'tight', 'fright', 'knight'],
          phrases: ['way up high', 'a big sigh', 'the bright light', 'day or night', 'will not fight', 'might go', 'see no light', 'is too tight', 'got a fright'],
          sentences: ['Fred got a fright when he walked into the class.', 'I might have to dim the bright light.', 'The high stack is slightly tilting.', 'Do not fight with your sister.', 'Mom sighed when Stan said he was going to be late.', 'The dress is too tight.', 'I might go to the party later.'],
          km: { high: '높은', sigh: '한숨', light: '빛', night: '밤', fight: '싸우다', bright: '밝은', tight: '꽉 끼는', knight: '기사' }
        }),
        P('oa', 'oa', {
          rule: 'o와 a가 손잡고 /오우/. boat, road, coat',
          tip: '입을 동그랗게 시작해 우로 마무리해요.',
          kind: 'sub', target: 'oa',
          words: ['moan', 'soak', 'load', 'soap', 'oak', 'road', 'float', 'toast', 'goal', 'boast', 'loan', 'foam', 'loaf', 'throat', 'coast', 'croak', 'boat', 'coat', 'goat'],
          phrases: ['off the coast', 'toad will croak', 'will foam', 'can grab the coat', 'will load it', 'don’t boast', 'can loan it', 'the big oak tree', 'a cute goat', 'got the soap', 'did not float', 'score the goal'],
          sentences: ['I ate oatmeal today before I went to class.', 'The toad is croaking and the duck is quacking.', 'Soap can float and make foam in the sink.', 'I have to take a coat with me in case it rains.', 'We watched the boat coast on the river.', 'The sick goat moaned in pain until the vet gave it a pill.', 'The big oak has been there for a long time.', 'I will load the bags into the trunk.', 'Will you loan me your new shirt?', 'I hit the puck into the goal.'],
          km: { soap: '비누', road: '길', float: '뜨다', toast: '토스트', goal: '골', boat: '배', coat: '코트', goat: '염소', oak: '참나무', loaf: '덩어리 빵' }
        }),
        P('oo', 'oo (book)', {
          rule: 'oo는 책·발 소리에서 짧은 /우/. book, look, foot',
          tip: '입을 살짝 오므려 짧게 우.',
          kind: 'sub', target: 'oo',
          words: ['took', 'look', 'shook', 'hook', 'cook', 'brook', 'stood', 'wood', 'foot', 'hood', 'nook', 'rookie', 'footprints', 'overcook', 'bookstore', 'overbook', 'barefoot', 'childhood', 'wool'],
          phrases: ['read the book', 'took a look', 'shook it up', 'cook with mom', 'stood in line', 'chopped the wood', 'had a hood', 'in the nook', 'left footprints', 'overcooked cake', 'made from wool', 'at the bookstore'],
          sentences: ['The shirt is made from wool so it kept me warm.', 'I sat in a nook to look at the book.', 'Can you take a look at my art?', 'Jack is chopping the wood so he can make a fire.', 'The cub left footprints by the brook.', 'We stood in line for a long time.', 'Mom did not overcook the cake.'],
          km: { took: '가져갔다', look: '보다', cook: '요리하다', wood: '나무', foot: '발', hood: '모자·후드', book: '책', wool: '양털' }
        }),
        P('oob', 'oo (broom)', {
          rule: 'oo는 달·방 소리에서 긴 /우-/. moon, pool, food',
          tip: '입을 오므려 길게 우-.',
          kind: 'sub', target: 'oo',
          words: ['spoon', 'spool', 'boost', 'gloomy', 'proof', 'booth', 'stool', 'snoop', 'mushroom', 'classroom', 'bathroom', 'rooster', 'balloon', 'food', 'pool', 'moon', 'zoo', 'boots', 'roof', 'soon'],
          phrases: ['not soon', 'a big boom', 'doom and gloom', 'on the roof', 'to the moon', 'in the pool', 'to cool off', 'at the zoo', 'big boots', 'is the groom', 'fork and spoon', 'boost it up', 'spool of yarn', 'will not snoop', 'a red balloon', 'saw a rooster', 'ate the mushroom', 'in the classroom'],
          sentences: ['The carpool will be here soon to pick us up.', 'I ate the food with a spoon.', 'I do not wish to go to the moon.', 'I went swimming in the pool to cool off.', 'I got new red boots for my birthday.', 'It was a big boom of thunder.', 'Do not snoop in your brother’s room!'],
          km: { spoon: '숟가락', moon: '달', pool: '수영장', food: '음식', roof: '지붕', boots: '부츠', zoo: '동물원', balloon: '풍선', mushroom: '버섯', classroom: '교실' }
        }),
        P('au', 'au', {
          rule: 'a와 u가 만나 /오-/. haul, launch, cause',
          tip: '입을 크게 벌려 오-.',
          kind: 'sub', target: 'au',
          words: ['August', 'haul', 'vault', 'fault', 'haunt', 'launch', 'author', 'exhaust', 'cause', 'pause', 'caution', 'fraud', 'applaud', 'laundry', 'gauze', 'staunch'],
          phrases: ['July and August', 'haul the boxes', 'in the vault', 'not my fault', 'launch the rocket', 'is the author', 'cause the crash', 'pause the t.v.', 'wrap with gauze', 'lots of laundry', 'use caution', 'a staunch fan'],
          sentences: ['It was my brother’s fault that the glass broke.', 'The rocket will launch from the base.', 'What was the cause of the crash?', 'Can you haul the boxes into the truck?', 'I placed the money in the vault.', 'I have a lot of laundry to do.', 'Please use caution when you cross the lane.', 'Who is the author of the story?'],
          km: { haul: '끌어 나르다', fault: '잘못', launch: '발사하다', author: '작가', cause: '원인', pause: '멈추다', caution: '주의', laundry: '빨래', August: '8월' }
        }),
        P('aw', 'aw', {
          rule: '단어 끝에서는 au 대신 aw를 써요. saw, draw, paw',
          tip: '끝소리 /오-/는 aw로!',
          kind: 'sub', target: 'aw',
          words: ['jaw', 'paw', 'saw', 'law', 'raw', 'claw', 'slaw', 'flaw', 'draw', 'straw', 'hawk', 'lawn', 'dawn', 'brawl', 'awful'],
          phrases: ['felt awful', 'hurt his jaw', 'saw a hawk', 'sharp claws', 'has flaws', 'loves to draw', 'got a straw', 'cut the lawn', 'woke at dawn'],
          sentences: ['I needed a straw for my shake.', 'His jaw hurt after he went to the dentist.', 'Dawn loves to draw pictures of her pets.', 'Greg cut the lawn and trimmed the bushes.', 'The dog hurt its paw when it stepped on glass.', 'I saw a hawk fly in the sky.'],
          km: { jaw: '턱', paw: '앞발', saw: '보았다·톱', law: '법', claw: '발톱', draw: '그리다', straw: '빨대', lawn: '잔디', dawn: '새벽', hawk: '매' }
        })
      ]
    },
    {
      id: 'spelling', level: 'master', icon: '✏️', title: '스펠링 규칙', sub: '-tch · -dge · -ge',
      patterns: [
        P('tch', '-tch', {
          rule: '짧은 모음 바로 뒤 /치/ 소리는 tch로 써요. catch, match, witch',
          tip: 'ch 앞에 t를 하나 더! 모음이 길면 ch만.',
          kind: 'sub', target: 'tch',
          words: ['itch', 'scratch', 'match', 'snatch', 'witch', 'ditch', 'pitch', 'crutch', 'batch', 'snitch', 'etch', 'thatch', 'switch', 'fetch', 'patch', 'stitch', 'notch', 'sketch', 'latch', 'clutch', 'catch'],
          phrases: ['will fetch it', 'patch the pants', 'get a stitch', 'first notch', 'will sketch it', 'the big latch', 'can clutch', 'does itch', 'will scratch', 'lit the match', 'can snatch', 'the witch', 'in the ditch', 'made a batch'],
          sentences: ['The puppy will fetch the ball.', 'Mom will patch the rip in my pants.', 'I got a stitch for the cut on my chin.', 'I use the notch on my belt.', 'I will sketch the sunset.', 'There is a big latch on the gate.', 'I can clutch my dad’s hand.', 'The bug bite on my leg does itch.', 'Do not scratch the bug bite.', 'The witch has a black hat.'],
          km: { match: '성냥·시합', witch: '마녀', fetch: '가져오다', patch: '깁다', stitch: '바늘땀', sketch: '스케치하다', latch: '빗장', scratch: '긁다', catch: '잡다', ditch: '도랑' }
        }),
        P('dge', '-dge', {
          rule: '짧은 모음 바로 뒤 /지/ 소리는 dge로 써요. badge, bridge, fudge',
          tip: 'j 소리지만 dge로 씁니다.',
          kind: 'sub', target: 'dge',
          words: ['wedge', 'ridge', 'dodge', 'fudge', 'ledge', 'pledge', 'budge', 'bridge', 'hedge', 'smudge', 'dredge', 'nudge', 'badge', 'lodge', 'judge', 'edge'],
          phrases: ['gold badge', 'edge of the ledge', 'in the lodge', 'with the judge', 'got the wedge', 'on the ridge', 'will dodge it', 'sticky fudge', 'will not budge', 'made a pledge', 'on the bridge', 'cut the hedge', 'smudge the ink', 'dredge it up', 'nudge the cat'],
          sentences: ['I had fudge for a snack.', 'My mom got a badge at the mall.', 'Do not put the glass on the ledge or it will crack.', 'I will go to the lodge with my pal Tess.', 'My dad will not budge from the bed.', 'The truck went over the bridge at six.', 'I am not good at dodgeball.', 'Do not smudge the wet ink.', 'The class said the pledge and then started to work.', 'The farmer cut the tall hedge.'],
          km: { wedge: '쐐기', bridge: '다리', fudge: '퍼지', badge: '배지', lodge: '오두막', judge: '판사', pledge: '서약', hedge: '울타리', edge: '가장자리' }
        }),
        P('ge', '-dge · -ge', {
          rule: '긴 모음 뒤 /지/ 소리는 ge로 써요. cage, stage, page',
          tip: '모음이 길면 d를 빼고 ge만!',
          kind: 'sub', target: 'ge',
          words: ['cage', 'stage', 'page', 'charge', 'urge', 'huge', 'cringe', 'lunge', 'hinge'],
          phrases: ['in the cage', 'on the stage', 'not in charge', 'feels the urge', 'on the page', 'did a lunge', 'a huge crane', 'will cringe'],
          sentences: ['What page are we reading from?', 'I am not in charge of planning the party.', 'I feel the urge to help those in need.', 'There is a huge crane next to the bridge.', 'The birds do not like being kept in a cage.', 'I do not like being on stage.'],
          km: { cage: '새장', stage: '무대', page: '쪽', huge: '거대한', charge: '책임', urge: '충동', hinge: '경첩' }
        })
      ]
    }
  ];

  /* ─────────────── v2 스토리 · 모험 지도 (포도 동화) ─────────────── */

  var CHAPTERS = [
    { id: 'ch1', n: 1, name: '소리 씨앗 숲', emoji: '🌲', mood: 'green',
      intro: '9살 유니와 6살 혀니가 알파벳 소리 씨앗을 찾아 소리 숲에 들어간다.',
      clear: '첫 소리 씨앗을 심었어요! 모음 계곡으로!',
      units: ['alphabet'] },
    { id: 'ch2', n: 2, name: '모음 계곡', emoji: '🌈', mood: 'blue',
      intro: '두 아이는 단모음과 이중자음, 자음군이 만드는 신나는 계곡을 지난다.',
      clear: '모음 계곡을 지나 마법 소리 언덕으로!',
      units: ['short-a', 'short-e', 'short-i', 'short-o', 'short-u', 'digraph', 'blends'] },
    { id: 'ch3', n: 3, name: '마법 소리 언덕', emoji: '✨', mood: 'sun',
      intro: '붙은소리와 매직e, 모음 y가 숨겨진 마법 언덕에서 소리가 반짝인다.',
      clear: '마법 소리 언덕 정상! 긴낱말 바다로!',
      units: ['glued', 'ck', 'floss', 'y', 'magic-e'] },
    { id: 'ch4', n: 4, name: '긴낱말 바다', emoji: '🌊', mood: 'purple',
      intro: '마지막 바다에서 -tch/-dge, R모음, 모음팀을 지나 긴낱말 성에 도착한다.',
      clear: '긴낱말 성에 도착! 모든 모험 완료!',
      units: ['rcontrol', 'vowelteam', 'spelling'] }
  ];

  /* 출처: 사과가 전달한 「0-podo_phonics_story.txt」 — 챕터 4장과 1~7유닛은 원문 그대로.
     다만 원본 파일이 8유닛 {"u":8,"place":"자음군 다리","emoji 에서 잘려 있어,
     8유닛 emoji(🌉)와 9~16유닛 장소·응원·클리어 대사는 같은 말투로 이어 쓴 것입니다. */
  var UNIT_STORY = {
    alphabet: {
      no: 1, place: '알파벳 마을', emoji: '🐾',
      line: '글자 친구 26명이 소리 씨앗을 하나씩 나눠 줘요.',
      yuni: '유니, 글자마다 이름이 있단다!', hyeoni: '혀니, 노래처럼 따라 해 봐!',
      clear: '첫 소리 씨앗을 심었어요!'
    },
    'short-a': {
      no: 2, place: '사과 언덕', emoji: '🍎',
      line: '사과 나무 아래에서 고양이가 “애” 하고 인사해요.',
      yuni: "a는 '애' 소리, 유니가 또렷하게!", hyeoni: "혀니도 '애' 하고 웃어 보자!",
      clear: '짧은 a 소리 완성!'
    },
    'short-e': {
      no: 3, place: '달걀 언덕', emoji: '🥚',
      line: '둥지의 달걀이 “에” 하고 노래해요.',
      yuni: "e는 '에', 유니 목소리 반짝반짝!", hyeoni: "혀니, '에' 소리 발가락으로 밟아 보자!",
      clear: '단모음 e 잡았어요!'
    },
    'short-i': {
      no: 4, place: '이슬 동굴', emoji: '💧',
      line: '이슬방울이 “이” 하고 반짝이며 떨어져요.',
      yuni: "i는 '이', 유니가 가리켜!", hyeoni: "혀니도 '이' 하고 손가락 세워!",
      clear: '맑은 i 소리 만났어요!'
    },
    'short-o': {
      no: 5, place: '오렌지 언덕', emoji: '🍊',
      line: '동그란 오렌지가 “오” 하고 언덕을 굴러가요.',
      yuni: "o는 '오', 입을 동그랗게!", hyeoni: "혀니도 '오' 하고 박수!",
      clear: '동그란 o 완성!'
    },
    'short-u': {
      no: 6, place: '우산 호수', emoji: '🚤',
      line: '우산 배를 타고 “우” 하고 물장구를 쳐요.',
      yuni: "u는 '우', 유니가 배 저어!", hyeoni: "혀니도 '우' 하고 물장구!",
      clear: '단모음 u 도착!'
    },
    digraph: {
      no: 7, place: '쉿 소리 숲', emoji: '🤫',
      line: 'ch·sh·th 친구들이 “쉿” 하고 속삭여요.',
      yuni: 'ch, sh, th를 유니와 찾아 보자!', hyeoni: '혀니, 쉿 소리 조심해!',
      clear: '이중자음 셋 잡았어요!'
    },
    blends: {
      no: 8, place: '자음군 다리', emoji: '🌉',
      line: '개구리가 폴짝, 썰매가 쌩, 다리 위에서 소리가 붙어요.',
      yuni: '유니, 앞 자음 두 개를 붙여서 폴짝!', hyeoni: '혀니, frog! f-r-o-g 한 번에!',
      clear: '자음군 다리를 건넜어요!'
    },
    glued: {
      no: 9, place: '메아리 골짜기', emoji: '🗣️',
      line: '골짜기 벽이 “am, all, ng, nk” 하고 메아리쳐요.',
      yuni: '유니, 붙은 소리 메아리 따라 해 봐!', hyeoni: '혀니, 메아리가 혀니를 불러, 으응!',
      clear: '붙은소리 메아리 완성!'
    },
    ck: {
      no: 10, place: '양말 동굴', emoji: '🧦',
      line: '양말 요정이 “크” 소리 도장을 쿵쿵 찍어요.',
      yuni: '유니, 짧은 모음 뒤엔 ck, 콕 찍어!', hyeoni: '혀니, sock! 양말 신고 쿵쿵!',
      clear: 'ck 도장 꾹 찍었어요!'
    },
    floss: {
      no: 11, place: '꽃잎 들판', emoji: '🌸',
      line: '바람이 불면 f·l·s·z 꽃이 두 번씩 피어요.',
      yuni: '유니, 끝 글자를 한 번 더, 꽃잎처럼!', hyeoni: '혀니, puff! 후 불면 f가 둘!',
      clear: '겹자음 꽃이 활짝 폈어요!'
    },
    y: {
      no: 12, place: '연날리기 언덕', emoji: '🪁',
      line: '연이 하늘에서 “아이” 하고 노래해요.',
      yuni: "유니, y는 '아이'도 '이'도 된단다!", hyeoni: "혀니, 연 따라 '아이~'!",
      clear: 'y 소리 연이 하늘 높이!'
    },
    'magic-e': {
      no: 13, place: '마법 지팡이 성', emoji: '🪄',
      line: 'e 요정이 지팡이를 흔들어 모음을 바꿔요.',
      yuni: '유니, e 요정이 모음을 이름소리로 바꿔!', hyeoni: '혀니, cake! e는 조용히 뒤에!',
      clear: '매직 e 마법 성공!'
    },
    rcontrol: {
      no: 14, place: '해적 보물섬', emoji: '🏴‍☠️',
      line: '해적선이 ar·er·ir·or·ur 보물을 찾아 항해해요.',
      yuni: '유니, r이 모음을 데리고 항해한단다!', hyeoni: '혀니, ar! 보물 상자 열어!',
      clear: 'R모음 보물을 찾았어요!'
    },
    vowelteam: {
      no: 15, place: '무지개 다리', emoji: '🌈',
      line: '모음 친구 둘이 손을 잡고 무지개 다리를 놔요.',
      yuni: '유니, 모음 둘이 손잡으면 새 소리!', hyeoni: "혀니, ee! 길게 '이~'!",
      clear: '모음팀 무지개 완성!'
    },
    spelling: {
      no: 16, place: '긴낱말 성', emoji: '🏰',
      line: '마법 연필이 -tch·-dge 철자를 사알짝 적어요.',
      yuni: '유니, -tch, -dge 마법 연필로 적어 보자!', hyeoni: "혀니, -dge! '지' 소리엔 dge!",
      clear: '긴낱말 성 도착! 모든 모험 완료!'
    }
  };

  var STORY = {
    source: '포도 동화 「소리 씨앗 숲」 (사과 전달 0-podo_phonics_story.txt)',
    chapters: CHAPTERS,
    units: UNIT_STORY,
    unitOf: {},
    chapterOf: {},
    order: []
  };
  CHAPTERS.forEach(function (c) {
    c.units.forEach(function (uid) {
      STORY.chapterOf[uid] = c;
      STORY.order.push(uid);
    });
  });
  Object.keys(UNIT_STORY).forEach(function (uid) {
    STORY.unitOf[uid] = UNIT_STORY[uid];
  });

  /* ─────────────────────────── 조립 ─────────────────────────── */

  var LEVELS = [
    { id: 'basic', emoji: '🌱', name: '기초 파닉스', sub: '알파벳 소리 · 단모음 · 이중자음', tint: 'green' },
    { id: 'jump', emoji: '🚀', name: '점프 파닉스', sub: '자음군 · 글루드 · 매직 e', tint: 'blue' },
    { id: 'master', emoji: '⭐', name: '마스터 파닉스', sub: 'R-통제 · 모음팀 · 스펠링', tint: 'purple' }
  ];

  var UNITS = L_BASIC.concat(L_JUMP, L_MASTER);
  var BY_ID = {};
  var PATTERNS = [];
  UNITS.forEach(function (u) {
    BY_ID[u.id] = u;
    u.patterns.forEach(function (p) {
      p.unitId = u.id;
      p.pid = u.id + ':' + p.key;
      p.icon = u.icon;
      PATTERNS.push(p);
    });
  });

  global.PHONICS_DATA = {
    version: 2,
    story: STORY,
    levels: LEVELS,
    units: UNITS,
    byId: BY_ID,
    patterns: PATTERNS,
    source: {
      title: 'Reading Universe — Free Read Sheets for Each Phonics Skill',
      url: 'https://readinguniverse.org/article/explore-teaching-topics/word-recognition/phonics/free-read-sheets-for-each-phonics-skill'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

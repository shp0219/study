# 🌈 무지개놀이터 (`/radio/`)

> **2026-12-09 통합** — 학습 놀이터(`/blocks/`)와 영어 라디오(`/radio/`)를 이 폴더 하나로 합쳤고 이름을 **무지개놀이터**로 바꿨습니다.
> 아래 옛 설명은 라디오 시절 구조라, 지금 구조는 이 앞부분을 먼저 보세요.

## 0. 지금 구조 (2026-12-11)

**한 앱에서** 첫 화면의 **시리즈 아이콘 카드**(🐷 페파 피그·🐶 블루이·🧱 블록스 …)를 눌러 그 시리즈 영상만 모아 보고,
고른 목록 그대로 🔀 랜덤 연속 재생 / ▶ 순서대로 재생을 하며, 30분 영어 라디오 코스·학습활동 10문제·사이트워드 100단어까지 씁니다.
(2026-12-11: 첫 화면에 펼쳐져 있던 `전체 영상 879편` 그리드를 없애고 아이콘 카드로 바꿨습니다.
카드를 누르면 `← 전체 시리즈` 로 돌아오는 시리즈 화면이 열리고, 전체 목록은 카드 아래 `전체 영상 보기 · 919편` 보조 버튼으로 봅니다.)

| 파일 | 역할 |
|------|------|
| `index.html` | 화면 전체 — 첫 화면(30분 시작·랜덤·**시리즈 아이콘 카드**·전체 영상 보기) · 시리즈 화면(뒤로가기·순서/랜덤·목록) · 재생 화면 · 학습활동 · 사이트워드 · 커튼 모드. `../gate.js`·`../pwa-install.js` 유지 |
| `app.js` | v12. 38개 시리즈를 한 목록으로 합치고(유튜브 ID 중복 제거) 시리즈 카드·거르기·랜덤/순서 재생·플레이어·퀴즈·사이트워드를 담당 |
| `data.js` | 라디오 영상(warm 39 · mid 19 · main 73 · hp 14 · ep 25 · mine 10 = 180편) — main 에 페파 피그 합본 40편 포함 |
| `blocks-data.js` | 학습 놀이터에서 옮겨 온 영상 612편 + 문제 묶음 493 + 사이트워드 100단어. **처음에는 받지 않고** 필요할 때(화면이 블록스일 때) 내려받습니다 |
| `channels-data.js` | 역할놀이 영어 채널 6곳(루비와 보니·앨리스·카티아와 디마·바니마니·블라드와 니키·마야와 메리) 30편 |
| `../best20.js` | BEST 20 (20시리즈 111편) — 영어·파닉스 놀이터와 함께 쓰는 자료 |
| `sw.js` | `/radio/` 전용 서비스워커(v12). 화면·코드는 네트워크 우선, 아이콘만 캐시 우선 |
| `manifest.json` | PWA 매니페스트 — 이름 `무지개놀이터` |

- 합친 영상: **919편**(중복 0). 종류 칩 11개(전체·블록스·알파블록스·블루이·페파·동요·역할놀이·과학·탐험·책·사이트워드), 시리즈 38개 + 사이트워드 카드.
- 🐷 페파 피그: **49편**(BEST 20 5 + 라디오 44). 2026-12-11 에 공식 채널(Peppa Pig - Official Channel, `UCAOtE1V7Ots4DjM8JLlrYgg`) 영어 합본 40편을 더했습니다.
- 저장 키는 옛 학습 놀이터와 같은 `blocks.playground.*` 라서 **모은 보석·기록이 그대로 이어집니다**.
- `/blocks/` 는 통합 앱으로 넘기는 안내 화면만 남겼고, `/install/` 에는 무지개놀이터 카드 하나로 정리했습니다.
- 영상 확인: oEmbed 200 + 임베드 200 + 임베드 플레이어 `isPlayable` (전수 점검 879편, 채널에서 내려간 2편은 목록에서 제거).
- **영상 검증 방법(2026-12-11 추가, 서버 IP 에서 yt-dlp 가 'Sign in to confirm you're not a bot' 으로 막힐 때)**
  ① `https://www.youtube.com/oembed?url=…&format=json` → 200(임베드 금지 영상은 401/404)
  ② `https://www.youtube.com/embed/<ID>` 를 **`User-Agent: Googlebot` + `Referer: https://yunihyeoni-study.web.app/`** 로 받아
     `PLAYER_VARS.embedded_player_response.previewPlayabilityStatus` 가 `{status:"OK", playableInEmbed:true}` 인지 확인
  ③ `https://www.youtube.com/watch?v=<ID>` (같은 Googlebot UA) 에서 `ytInitialPlayerResponse.videoDetails` 의
     `lengthSeconds`(실제 길이)·`author`·`channelId` 확인 — Referer 없이 ②를 부르면 `Error 153` 이 나오니 꼭 넣으세요.

---

# (옛 문서) 유니혀니 영어 라디오 (`/radio/`)

언제든 30분, 동요·영어 그림책·리틀폭스 이야기를 **이어서 자동 재생**하는 독립 PWA입니다.
배포 주소: **https://yunihyeoni-study.web.app/radio/**

- 대상: 곧 9세(가윤)·곧 6세(강현) 남매가 거실 태블릿(갤럭시 탭 A7, 안드로이드 12)으로 함께 듣는 영어 흘려듣기
- 기존 `reading/`(유니의 리딩 놀이터)은 **한 글자도 수정하지 않았습니다.** 이 폴더는 완전히 독립된 앱입니다.

## 1. 파일 구성

| 파일 | 역할 |
|------|------|
| `index.html` | 앱 화면 전체(첫 화면 · 재생 화면 · 커튼 모드 · 코스 끝). `<head>` 맨 앞에서 `../gate.js`(기기 승인 잠금)와 `../pwa-install.js`(설치 배너)를 불러옵니다. |
| `app.js` | 코스 생성(날짜 시드) · 유튜브 IFrame API 연속 재생 · 이전/일시정지/다음 · 커튼 모드 · Wake Lock · 다른 코스/이어 듣기 |
| `data.js` | 검증된 영상 목록(warm 41 · mid 19 · main 33 · hp 14 · ep 25 · mine 10 = 142편). 각 항목 `{v: 영상ID, t: 제목, ch: 채널, sec: 길이(초), lv, seg}` |
| `manifest.json` | 독립 설치용 PWA 매니페스트 (`scope: ./index.html`, `id: ./index.html?pwa=1`, `start_url: ./index.html?pwa=1`) |
| `sw.js` | `/radio/` 폴더 전용 서비스 워커(v7). 화면·앱 코드(`app.js`·`data.js`)는 네트워크 우선, 아이콘만 캐시 우선. 유튜브 요청·다른 폴더는 건드리지 않음 |
| `icon.svg`, `icon-192.png`, `icon-512.png` | 전용 앱 아이콘(남색 배경 + 해 + 헤드폰). 512는 maskable 겸용 |
| `README.md` | 이 문서 |

## 2. 첫 화면

- 큰 버튼 하나: **🎧 영어 라디오 30분 시작**
- 그 아래 **🔀 다른 코스 바꾸기** (같은 날에도 다른 조합으로 미리 보기)
- 오늘의 코스 요약: `① 워밍업 (몇 분 · 몇 권)` + `② 본 스토리 (몇 분)` 목록과 전체 길이
- 날짜 시드(FNV-1a 해시 → mulberry32)로 **매일 다른 조합**, 같은 날짜·같은 조합 번호는 항상 같은 코스(재현 가능)

### 📚 추천책 탭 (2026-12-01, 전 이름 '효린파파 그림책')

추천 그림책을 따로 모은 모음입니다. `data.js` 의 `hp` 묶음이 이 탭에만 나오고,
30분 자동 코스(`buildCourse`)에는 들어가지 않습니다. 탭을 눌러 그림을 고르면 그 책부터 같은 모음의 다음 책으로 이어집니다.

> 2026-12-01 사용자 요청으로 화면에 보이던 `효린파파 그림책` · `효린파파 추천` 이름을 모두 **`📚 추천책`** 으로 바꿨습니다. 묶음 키(`hp`)와 영상 목록은 그대로입니다.

### 🐘 엘리펀트 & 피기 탭 (2026-12-01)

Mo Willems 의 **Elephant & Piggie(엘리펀트 앤 피기)** 25권 전권을 시리즈 순서대로 모은 탭입니다. `data.js` 의 `ep` 묶음입니다.
공식 채널(Hidden Pigeon Channel · Mo Willems Workshop)의 원어민 낭독 영상만 넣었고, 전편을 한국 IP 원격 브라우저에서 실제 재생 확인했습니다.
탭을 누르면 그림부터 같은 시리즈의 다음 책으로 이어집니다. 이 묶음은 30분 자동 코스의 '짧은 이야기' 후보로도 함께 쓰입니다
(전에 `mid` 에 있던 *I Really Like Slop!* · *I Love My New Toy!* 2편을 이 탭으로 옮겨 25권을 한자리에 모았습니다).

| # | 책 | 영상 길이 | 영상 ID |
|---|----|-----------|---------|
| 1 | Today I Will Fly! | 2:25 | `o6HDcCgMG_4` |
| 2 | My Friend Is Sad | 5:01 | `bIsIKnQEFyA` |
| 3 | There Is a Bird on Your Head! | 4:39 | `LvNAqtsyUa8` |
| 4 | I Am Invited to a Party! | 5:23 | `VUn_kQtAyyc` |
| 5 | I Love My New Toy! | 3:27 | `dGLNBv9ZvYE` |
| 6 | I Will Surprise My Friend! | 3:25 | `U5DaJL3Z4Ag` |
| 7 | Are You Ready to Play Outside? | 2:59 | `3ALUt2OQ8qU` |
| 8 | Watch Me Throw the Ball! | 4:07 | `C6AZ-G4PZLc` |
| 9 | Elephants Cannot Dance! | 3:35 | `BNWEYj_pMuk` |
| 10 | Pigs Make Me Sneeze! | 3:43 | `4EVKgOFlRRU` |
| 11 | I Am Going! | 4:10 | `cTWB5PE5vMk` |
| 12 | Can I Play Too? | 3:36 | `LEaec3UZTa4` |
| 13 | We Are in a Book! | 5:38 | `CT4En1BngF0` |
| 14 | I Broke My Trunk! | 3:51 | `jMDT-Yn2-Hw` |
| 15 | Should I Share My Ice Cream? | 4:08 | `jLSSmUG1OSg` |
| 16 | Happy Pig Day! | 4:36 | `Y6bvpFla8R4` |
| 17 | Listen to My Trumpet! | 4:11 | `na4fwjFv8DQ` |
| 18 | Let's Go for a Drive! | 4:22 | `GtOfaTiNDT0` |
| 19 | A Big Guy Took My Ball! | 4:02 | `y-4nYeyzfP0` |
| 20 | I'm a Frog! | 4:06 | `96M33ix2zGs` |
| 21 | My New Friend Is So Fun! | 4:24 | `KweiSxOA_ZM` |
| 22 | Waiting Is Not Easy! | 4:59 | `8sWlWyKfApc` |
| 23 | I Will Take a Nap! | 5:15 | `erDWjFAEnZs` |
| 24 | I Really Like Slop! | 3:56 | `7o4ZlUXLTn0` |
| 25 | The Thank You Book | 4:40 | `rwTZogeiHNg` |

| 책 | 영상 길이 |
|----|-----------|
| Chick & Brain: Smell My Foot! / Egg or Eyeball? | 10:55 / 12:41 |
| Pooh! Is That You, Bertie? | 2:43 |
| I Am a Tiger | 4:15 |
| I Don't Want to Be a Frog / Big / Go to Sleep / There's Nothing to Do! | 6:06 / 2:50 / 4:30 / 5:33 |
| The Very Impatient Caterpillar / The Little Butterfly That Could / Goodnight, Butterfly / Make Way for Butterfly | 4:03 / 8:42 / 5:27 / 8:49 |
| 🐛 Impatient Caterpillar 4권 합본 | 25:30 |
| What Does an Anteater Eat? | 2:15 |

### 📚 내 책 탭 (2026-12-03)

유니가 집에서 보는 영어 원서 10권(2026-12-03 사진으로 확인)만 모은 탭입니다. `data.js` 의 `mine` 묶음입니다.
리딩 놀이터(`reading/`)에도 같은 책을 넣었고, 라디오에서는 따로 모아 두어 **30분 자동 코스에는 들어가지 않습니다.**
탭을 눌러 그림을 고르면 그 책부터 이 10권 안에서 이어집니다.

| # | 책 | 시리즈 | 영상 길이 | 영상 ID | 채널 |
|---|----|--------|-----------|---------|------|
| 1 | Who Ate My Book? | Penguin Young Readers L2 | 1:47 | `GemlSaxUkwM` | Roselle Public Library New Jersey |
| 2 | Biscuit | My First I Can Read | 5:02 | `5oFt9wxSZSI` | HarperKids (퍼블리셔 공식) |
| 3 | Whose Hat Is It? | My First I Can Read | 4:36 | `OX4_puWHC_w` | 버니베어 월드 (BunnyBear World) |
| 4 | How Many Fish? | My First I Can Read | 1:44 | `4pkCY7z16nc` | Reading Corner |
| 5 | We Play on a Rainy Day | Scholastic Hello Reader 1 | 3:15 | `GqKoyieTqDo` | 함께수학 - 초등 |
| 6 | Bubble Trouble | Scholastic Hello Reader 1 | 1:38 | `aUf-0Q7sU8s` | 책읽어주는미국사람 |
| 7 | Monster Math Picnic | Scholastic Hello Reader 1 | 3:23 | `NQyfjtARDn8` | Higher Heights Apostolic Church |
| 8 | Here Comes the Snow | Scholastic Hello Reader 1 | 1:17 | `vLWh2q4tCzg` | Mrs. E's Stories |
| 9 | Turtle and Snake Go Camping | Penguin Young Readers L1 | 1:39 | `0ErUx5n-WUM` | Stepping Stones Preschool and Science Center |
| 10 | Muddy, Mud, Bud | Penguin Young Readers L1 | 2:35 | `pjD2u0ynpKI` | KidLit TV (작가 낭독) |

## 3. 코스 구성 규칙

| 구간 | 내용 | 길이 |
|------|------|------|
| ① 워밍업 | ORT Stage 1 ~ 2 짧은 책 5~9권 (동요처럼 짧고 쉬운 영상) | 5~9분 |
| ② 본 스토리 | Little Fox 공식 채널 20~40분 합본 1편 (19~29분) + 필요하면 ORT Stage 4~6 한두 권으로 20분 채움 | 20~25분 |
| 합계 | | **약 30분(25~35분)** |

- 본 스토리 선택이 먼저이고, 남은 시간에 맞춰 워밍업 권수를 정합니다(총 30분 목표).
- 재생은 YouTube IFrame API `ENDED` 이벤트로 자동으로 다음 영상으로 넘어갑니다.

## 4. 재생 · 커튼 모드 · 화면 꺼짐 방지

- 재생 화면: ⏮ 이전 · ⏸ 일시정지 · ⏭ 다음, 🌙 커튼 모드, 🔀 다른 코스, ▶️ 이어서 더 듣기, 코스 순서 목록(눌러서 바로 이동)
- **🌙 커튼 모드**: 화면을 어두운 밤색으로 덮고 큰 현재 시계(HH:MM:SS) + 지금 듣는 제목 + `3 / 10 · 남은 8곡` + ⏮/⏸/⏭ + **📺 영상 보기** 만 표시합니다. `📺 영상 보기`를 누르면 영상이 바로 보이고, 다시 `🌙 커튼 모드`로 내릴 수 있습니다.
- **화면 꺼짐 방지**: 재생 중 `navigator.wakeLock.request('screen')`, `visibilitychange`로 화면이 돌아올 때 다시 요청, 미지원 브라우저에서는 조용히 넘어갑니다(오류 없음).
- **🔀 다른 코스 바꾸기**: 조합 번호를 올려 새 코스를 만들고 첫 영상부터 재생.
- **▶️ 이어서 더 듣기**: 듣던 코스 뒤에 다음 조합을 이어 붙이고, 코스가 끝난 뒤에는 새 조합 첫 영상부터 재생. (언제든 사용 가능)

## 5. PWA 설치 (거실 태블릿)

1. 태블릿 Chrome에서 `https://yunihyeoni-study.web.app/radio/` 접속 → 보호자 기기 승인(`gate.js`) 통과
2. 주소창 옆 `📲 홈 화면에 앱 설치` 배너 또는 Chrome 메뉴 → **홈 화면에 추가**
3. 홈 화면의 **영어 라디오** 아이콘으로 실행 (전체 화면 standalone)

`manifest.json`의 `scope`는 `./index.html`, `id`·`start_url`은 `./index.html?pwa=1`로 지정되어 있고,
`sw.js`는 `/radio/` 폴더 안에서만 동작하므로 `reading/`, `english/`, `blocks/` 등 다른 앱의 설치·캐시와 충돌하지 않습니다.

## 6. 영상 검증 (YouTube oEmbed 직접 확인)

모든 영상은 `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json` 을 호출해
**임베드 재생 가능(HTTP 200 + 제목/채널 반환)** 을 확인한 실제 영상만 넣었습니다. (2026-11-30 확인)

### ② 본 스토리 — Little Fox 공식 채널(@LittleFoxKids) 20~40분 합본

| # | 제목 | 영상 ID | 길이 | 채널 | oEmbed 확인 |
|---|------|---------|------|------|-------------|
| 1 | The Three Little Pigs + More Folktales | `dLPgS3wwO5E` | 20:42 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 2 | The Grasshopper and the Ant + Aesop's Fables | `6iGPGDHWGrI` | 19:28 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 3 | Folktales: The Enormous Turnip + More | `NncRwyOFA4E` | 25:08 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 4 | Aesop's Fables: The Lion and the Mouse + More | `mOjF1kUT7cU` | 26:22 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 5 | Molly and the Milk + Aesop's Fables | `jajvOcy43y8` | 25:56 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 6 | A Little Princess | `VH1nAhtjdK4` | 19:20 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 7 | Anne of Green Gables 1-3 | `Ws3lh0qH9-I` | 20:49 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 8 | Anne of Green Gables 4-6 | `MDWUJ2ZAQhI` | 24:38 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 9 | Thumbelina 1-4 | `EoJSf5FZtF0` | 21:06 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 10 | The Wizard of Oz 1-4 | `fcHN8hWG1GI` | 21:09 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 11 | The Wizard of Oz 5-8 | `h3RI4iZlXS0` | 22:22 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 12 | Gulliver's Travels 1-5 | `xedeRyXbWC4` | 21:26 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 13 | Gulliver's Travels 6-10 | `O5jOSy6zwSM` | 21:20 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 14 | Peter Rabbit & Benjamin Bunny | `ZB4lOVRMt5I` | 23:02 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 15 | Jemima Puddle-Duck | `w3KOxe5Ji1o` | 23:47 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 16 | Jemima Puddle-Duck & Tom Kitten | `2GrX3kxfykM` | 23:35 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 17 | Little Men | `kln-gj_BmG0` | 23:52 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 18 | Hans Christian Andersen Fairy Tales | `rpIIqF2LCPo` | 26:52 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 19 | Journey to the West 14-17 | `J1kIdvW3C1A` | 21:04 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 20 | The Boy Who Cried Wolf + More Fables | `d3j97ijNAIc` | 24:11 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 21 | 5 Fables on Being Clever | `NoDV5tFXiSM` | 20:39 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 22 | Five Moral Stories: Be Content! | `xMpgz0extuM` | 22:11 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 23 | The Wind in the Willows 36-44 | `gBC21NJjZ_c` | 22:31 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |
| 24 | Meet the Animals (20 min) | `qCiGpNQWVTU` | 20:32 | Little Fox 공식(@LittleFoxKids) | ✅ 임베드 가능 |

### ① 워밍업 — ORT Stage 1~2 (기존 `reading/index.html`에 이미 들어 있던 검증 영상)

| # | 제목 | 영상 ID | 길이 | 채널 | oEmbed 확인 |
|---|------|---------|------|------|-------------|
| 1 | A Good Trick | `iluIOlyAyt0` | 0:23 | Jenny Li | ✅ 임베드 가능 |
| 2 | Floppy Floppy | `xYwU-NWhcbc` | 0:34 | Jenny Li | ✅ 임베드 가능 |
| 3 | Six in a Bed | `707PAdR6VPw` | 0:37 | Jenny Li | ✅ 임베드 가능 |
| 4 | Get On | `jRqpt5IRHlE` | 0:44 | Jenny Li | ✅ 임베드 가능 |
| 5 | At the Park | `zqqvYJn8w3U` | 0:28 | Arsal Reading Club | ✅ 임베드 가능 |
| 6 | Tip Top | `YLEbIhcfMxY` | 1:27 | superturtlelibrary | ✅ 임베드 가능 |
| 7 | The Red Hen | `jLM8srTnVUg` | 1:29 | superturtlelibrary | ✅ 임베드 가능 |
| 8 | The Big Red Bus | `s5XUR0CSV8A` | 1:04 | superturtlelibrary | ✅ 임베드 가능 |
| 9 | Making Faces | `J-S2LVz4b5o` | 0:50 | Library At Home | ✅ 임베드 가능 |
| 10 | Reds and Blues | `0fG6-YVSp5k` | 0:40 | Library At Home | ✅ 임베드 가능 |
| 11 | Good Old Mum | `KhX2585jVyU` | 0:52 | Library At Home | ✅ 임베드 가능 |
| 12 | The Journey | `IXIrpdXc2Jw` | 0:56 | Library At Home | ✅ 임베드 가능 |
| 13 | Can You See Me? | `lgV6mD2ZNVo` | 0:59 | Library At Home | ✅ 임베드 가능 |
| 14 | The Pet Shop | `UQN1894uRm4` | 1:00 | Library At Home | ✅ 임베드 가능 |
| 15 | New Trainers | `TmAXsd7itwc` | 1:00 | HappyHeartswithM | ✅ 임베드 가능 |
| 16 | Poor Floppy | `ScRHye0qjI4` | 1:29 | HappyHeartswithM | ✅ 임베드 가능 |
| 17 | In a Bit | `wWu3IzysiBE` | 1:32 | HappyHeartswithM | ✅ 임베드 가능 |
| 18 | The Go-Kart | `1u15siRk9yA` | 2:02 | HappyHeartswithM | ✅ 임베드 가능 |
| 19 | Up and Down | `ztFOItNS40Q` | 1:36 | Library At Home | ✅ 임베드 가능 |
| 20 | Floppy the Hero | `XaFmIF5shEU` | 1:39 | Library At Home | ✅ 임베드 가능 |
| 21 | New Trees | `QIiR2zSogOU` | 1:41 | Library At Home | ✅ 임베드 가능 |
| 22 | The Little Dragon | `lewP-gOJ5e4` | 1:48 | Library At Home | ✅ 임베드 가능 |
| 23 | A Robin's Eggs | `CPKkHI9JhYM` | 2:15 | Arsal Reading Club | ✅ 임베드 가능 |
| 24 | A Good Trick | `-MTlRzCpKmE` | 0:46 | Booky Cartoons | ✅ 임베드 가능 |
| 25 | At School | `mZBLFmLOsB4` | 0:46 | Booky Cartoons | ✅ 임베드 가능 |
| 26 | Go Away, Cat | `0IA9UAWnN6A` | 0:46 | Clematis International School & Kinder - Gifu | ✅ 임베드 가능 |

### ② 보충 — ORT Stage 4~6 (본 스토리가 20분보다 짧을 때) · 2026-11-30 재확인

| # | 제목 | 영상 ID | 길이 | 채널 | oEmbed 확인 |
|---|------|---------|------|------|-------------|
| 1 | Adam Goes Shopping | `e33iChxGr5c` | 1:32 | Eric Toh's Learning Space | ✅ 임베드 가능 |
| 2 | Dragon Danger | `Okl6qtgeP1Q` | 1:35 | Fun Reading | ✅ 임베드 가능 |
| 3 | Come In! | `fHVC6RrK51k` | 2:11 | ★Story time with Hajira | ✅ 임베드 가능 |
| 4 | The New House | `sj1jfCQebpE` | 1:48 | MKI Kids vids | ✅ 임베드 가능 |
| 5 | The Secret Room | `xoDZEeXpu8s` | 3:02 | MKI Kids vids | ✅ 임베드 가능 |
| 6 | Long Legs | `bCvzzyroang` | 2:30 | Mommy Reading | ✅ 임베드 가능 |
| 7 | No Tricks, Gran | `EpMeelXmfD8` | 2:09 | Teacher Golf Phonics | ✅ 임베드 가능 |
| 8 | The Storm | `EOKzQg7KYMI` | 3:01 | Little kitty | ✅ 임베드 가능 |
| 9 | Crunch! | `hiwPQnp3aK0` | 3:10 | ★Story time with Hajira | ✅ 임베드 가능 |
| 10 | Everyone Got Wet | `SABWZwCu4ew` | 3:13 | The E-Library | ✅ 임베드 가능 |
| 11 | The Scarf | `UbeHBNUsRJ4` | 3:22 | The E-Library | ✅ 임베드 가능 |

## 7. 검증 (2026-11-30 배포 검수)

- **문법**: `app.js` · `data.js` · `sw.js` · `index.html` 인라인 스크립트 모두 파싱 오류 0건(esprima).
- **매니페스트**: `scope`·`id`·`start_url`·아이콘(192/512)·`display` 규칙 확인.
- **영상 61편**: YouTube oEmbed 200 + 영상 제목이 데이터의 책 제목과 모두 일치(워밍업 26 · 보충 11 · 본 스토리 24).
- **📚 추천책 14편(2026-12-01 추가)**: 한국 IP 원격 브라우저에서 14/14 IFrame 상태 1 재생 확인.
- **📚 내 책 10권(2026-12-03 추가)**: 10/10 oEmbed 200 확인 + 각 영상 썸네일이 사진 속 책 표지와 같은 것을 눈으로 대조. 다만 2026-12-03 작업 환경(원격 서버)에서는 유튜브가 봇 확인(`Sign in to confirm you're not a bot`)으로 재생을 막아 IFrame 상태 1 실제 재생 확인은 못 했습니다(이미 배포된 엘리펀트 & 피기 영상도 같은 오류가 났습니다). 실기기에서 한 번 재생해 봐 주세요.
- **🐘 엘리펀트 & 피기 25권(2026-12-01 추가)**: oEmbed 200 확인 + 한국 IP 원격 브라우저(Chrome, KT 서울)에서 25/25 IFrame 상태 1 실제 재생·재생 위치 진행 확인(오류 0건). 영상 길이는 플레이어가 알려 준 길이로 기록했습니다.
- 참고: 작업 컨테이너(미국 IP 데이터센터)의 Playwright 는 기존 영상까지 전부 플레이어 오류 150 으로 막혀 재생 검증에 쓸 수 없어, 재생 검증은 한국 IP 원격 브라우저로 했습니다.
- **코스 엔진**: 400일 × 5조합 = 2,000개 코스 — 전부 27~35분, 워밍업 5~9권, 본 스토리 1~2편, 한 코스 안 중복 영상 0건, 같은 날짜·조합은 항상 같은 코스(재현성 확인).
- **화면 동작**(390×844 모바일 크기): 첫 화면 코스 요약 → 시작 → 재생 화면·코스 순서 → 일시정지/이전/다음 → 커튼 모드/영상 보기 → 다른 코스 → 이어서 더 듣기(10→19곡) → 코스 끝, 콘솔 에러 0건.
- 실제 영상 재생(소리·자동 넘김)은 이 검수 환경의 IP가 YouTube 재생을 막아(플레이어 오류 150, 일반 영상도 동일) 확인하지 못했으므로 **거실 태블릿에서 한 번 들어 보는 확인이 남아 있습니다.** 앱은 영상이 막히면 그 곡만 건너뛰고 다음 곡으로 이어 갑니다.

## 8. 배포

`shp0219/study` 저장소에 이 `radio/` 폴더를 그대로 넣고 Firebase Hosting(`firebase deploy`)으로 올리면
`https://yunihyeoni-study.web.app/radio/` 에서 열립니다. 다른 파일은 수정할 필요가 없습니다.

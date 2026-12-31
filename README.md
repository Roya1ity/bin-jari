# 빈자리

반에 간식을 돌리려는 학부모가 전날 밤에 여는 서비스. [과자 돌리기]를 누르면 먹는 자리는 「바삭」 하고 먹고, 알레르기로 못 먹거나 아직 모르는 자리만 과자가 그대로 남아 조용하다. 그때 AI가 실제로 한 말이 뜬다. 새우깡을 권한 ChatGPT가 견과류를 걱정하는 동안, 새우 알레르기인 14번이 「저는요?」 하고 다시 일어난다.

이 반을 주소로 선생님께 보내면, 선생님 휴대폰에서도 같은 반이 바삭거린다. 모르는 자리를 고쳐 되돌려 보낼 수 있다.

https://roya1ity.github.io/bin-jari/

## 쓴 GenRank.com API 경로

| 경로 | 받는 것 | 화면에서 쓰는 곳 |
|---|---|---|
| `GET https://www.genrank.com/api/v2/runs?language=ko` | 가장 새 측정 주 | 측정 기간, 다음 측정일 |
| `GET https://www.genrank.com/api/v2/categories/products-food-snacks/questions?language=ko` | 과자 질문 목록 | 질문 화면 10개 |
| `GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&week={주}` | 그 주 AI 답 원문, 답에 나온 과자 이름 | 과자 목록, 과자 화면 155개, 센 숫자 모두 |

부르는 코드는 `scripts/pull.mjs`. 받은 답은 `data/weeks.json`에 주마다 쌓고, 이미 받은 주는 다시 부르지 않는다. 화면의 숫자는 빌드할 때 이 파일에서 센다(`scripts/count.mjs`).

## 실행

Node.js 20 이상. 설치할 패키지는 없고, 받은 자료가 저장소에 있어 키 없이도 돌아간다.

```
npm test
npm run build
node scripts/serve.mjs    # http://localhost:4173
```

새 주 받기: `.env.example`을 `.env`로 복사해 `GENRANK_API_KEY`를 채우고 `npm run pull`. 키는 저장소와 화면에 넣지 않는다. 저장소 Secrets에 키를 넣으면 `.github/workflows/weekly.yml`이 월요일마다 받는다.

## 이 자료에서 찾은 것

2026년 10월 25일부터 12월 27일까지 10주, 과자 질문 10개에 AI 8곳이 한 답 592편을 세었다.

- **과자를 권하면서 바삭하다고 한 답은 429편, 알레르기를 말한 답은 30편이다.** 바삭 소리가 나다가 못 먹는 자리만 조용해지는 첫 장면은 이 숫자에서 나왔다.
- **새우깡을 권한 답 78편 가운데 새우를 조심하라고 한 답은 0편이다. 4편은 견과류를 조심하라고 했다**(모두 ChatGPT). 「매운 새우깡」까지 넣은 84편의 원문에서 새우가 나온 문장 18개를 모두 읽어 확인했다.
- 땅콩, 오징어처럼 재료가 이름에 적힌 과자로 넓히면 답 140편이고, 그 재료를 조심하라고 짚은 답은 1편이다(11월 15일 네이버 AI탭, 오징어땅콩 미니).
- 바삭하다고 한 답은 429편, 알레르기를 말한 답은 30편이다. 바삭 소리가 나다가 못 먹는 자리만 조용해지는 장면은 이 숫자에서 나왔다.

세는 법: 「알레르기」나 「알러지」라고 쓴 문장에서 과자 이름을 지우고 재료를 찾는다. 땅콩은 「견과류」라고만 써도 짚은 것으로 넣는다. 알레르기라는 말 없이 조심하라고 쓴 답은 세지 못한다. 이름에 재료가 적힌 과자를 권하면서 알레르기를 말한 답은 7편이고, 그 문장과 GenRank.com 링크는 첫 화면에 모두 있다.

## 휴대폰 화면

| 처음 열면 | AI가 엉뚱한 재료를 걱정할 때 | 조용한 자리 | 이제 할 일 | 자료를 못 받으면 |
|---|---|---|---|---|
| ![첫 화면](docs/first.png) | ![저는요](docs/worry.png) | ![조용한 자리](docs/stop.png) | ![이제 할 일](docs/next.png) | ![못 받음](docs/fail.png) |

꾸밈은 `static/phone.css`(휴대폰)와 `static/wide.css`(960px부터)에 있다. 색과 글꼴, 교실 자리표는 이렇게 정했다.

```css
:root{--ink:#1c1a17;--yellow:#ffd21f;--cookie:#a4540f;--no:#e0231c;--head:"LINE Seed KR",sans-serif}
h1{font-size:36px;line-height:1.28;letter-spacing:-.03em}   /* 결과 한 줄 */
.stage{background:var(--yellow)}                            /* 과자 봉지 한 면 */
#desks{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}  /* 다섯 자리씩 네 줄 */
.desk.no .dough{fill:var(--no)}                             /* 빨강은 못 먹는 자리에만 */
.go button{min-height:56px;border-radius:28px}
```

폭 320부터 1280까지 일곱 곳에서 잰 값은 [docs/phone.md](docs/phone.md)에 있다. 옆으로 넘침 0, 가장 낮은 단추 44px, 가장 낮은 글자 대비 4.7이다.

## 결과 다음에 할 일

차례는 `static/next.js`가 정하고, 지금 할 것 하나만 검은 단추다. 시험은 `test/share.test.mjs`.

1. 포장 뒷면 확인하기: 읽어 주기, 사진 찍기, 눌러서 체크
2. 못 먹는 자리에 줄 과자 정하기
3. 선생님께 보내기: 글과 함께 우리 반 주소가 간다. 받은 사람은 가입 없이 같은 반을 열어 고치고 되돌려 보낸다(`static/share.js`). 주소에는 자리 번호와 알레르기만 있고 이름은 없다. `#` 뒤라 서버로 가지 않는다.
4. 전날 저녁에 한 번 더 보기: 달력 알림

다시 여는 때: 되돌아온 반을 열 때, 전날 저녁 알림이 울릴 때, 월요일에 새 AI 답이 나올 때. 저장한 반과 새로 나온 과자가 첫 화면에 먼저 나온다.

## 느릴 때, 비었을 때, 오류일 때

글과 시간은 `static/load.js`, 시험은 `test/load.test.mjs`. 주소를 열면 바로 볼 수 있다.

| 언제 | 화면에 나오는 글 | 보기 |
|---|---|---|
| 4초가 넘음 | 과자 자료를 받는 데 4초가 넘었습니다. 기다리는 동안 반 자리와 새우깡은 그대로 쓸 수 있습니다. [다시 시도] | [?try=slow](https://roya1ity.github.io/bin-jari/?try=slow) |
| API 자료를 못 받음 | 과자 자료를 받지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요. 저장한 반은 그대로 있습니다. [다시 시도] | [?try=fail](https://roya1ity.github.io/bin-jari/?try=fail) |
| 자료가 비었음 | 이번 측정에는 과자 이름이 없습니다. 지난 측정은 GenRank.com에서 볼 수 있습니다. [다시 시도] | [?try=empty](https://roya1ity.github.io/bin-jari/?try=empty) |
| 마이크를 못 씀 | 이 브라우저는 받아쓰기가 안 됩니다. 포장을 보고 눌러서 체크해 주세요. | [?try=mic](https://roya1ity.github.io/bin-jari/?try=mic) |
| 새 측정을 못 받음 | ○월 ○일 뒤 자료를 아직 받지 못해 지난 자료를 보여 드립니다. | |

## 화면마다 있는 주소

| 주소 | 내용 | 이어진 GenRank.com 페이지 |
|---|---|---|
| `/` | 반에 돌려 보기, 찾은 것 | 카테고리 |
| `/snack/`, `/snack/{과자}/` 155개 | 그 과자를 꺼낸 AI와 측정한 날 | 브랜드 |
| `/ask/`, `/ask/{질문}/` 10개 | 질문마다 AI가 알레르기를 말한 편수와 문장 | 질문 |

과자와 질문마다 주소를 만드는 곳은 `scripts/build.mjs`의 `put(`이다. 제목, 설명, 공유 그림이 화면마다 다르고, 내용은 첫 HTML에 들어 있다. 숫자를 누르면 그 숫자가 나온 GenRank.com 페이지가 열린다.

## 싣지 않은 것

알레르기 표시 자료는 싣지 않는다. 제품과 생산 시기마다 달라서, 모아 둔 자료가 틀리면 아이가 다칠 수 있다. 쓰는 사람이 손에 든 포장을 보고 확인한다.

## 만든 방법

참가와 공개는 사람이 정하고, 검토를 거듭 시켜 고쳤다. 주제 고르기, 코드, 화면, 글, 시연 영상 녹화는 Claude(Claude Code)가 했다.

출처: GenRank.com

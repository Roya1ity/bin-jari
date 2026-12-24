# 빈자리

반에 간식을 돌리기 전날 밤에 여는 서비스. AI가 추천한 과자를 고르고 포장 뒷면을 보며 체크하면 알레르기 때문에 못 먹는 자리가 비어 보인다.

## 실행

Node.js 20 이상. 설치할 패키지는 없다.

```
npm test
npm run build
node scripts/serve.mjs    # http://localhost:4173
```

새 자료 받기: `.env.example`을 `.env`로 복사해 `GENRANK_API_KEY`를 채우고 `npm run pull`. 키는 저장소와 화면에 넣지 않는다.

## 쓰는 GenRank.com 자료

`GET /api/v2/questions/results?slugs=…&language=ko` 한 요청으로 질문 셋을 받는다.

| 질문 | slug |
|---|---|
| 사무실 간식으로 인기 있는 과자 추천해 줘 | `food-snacks-best-office-snack` |
| 가성비 좋은 과자는? | `snacks-offer-value-money-ko` |
| 아이들 간식으로 좋은 과자 추천해 줘 (측정 종료) | `food-snacks-best-child-snack` |

응답에서 AI별 답변 글(알레르기를 말했는지), 답에 나온 이름, 측정 주를 쓴다. 받은 것은 `data/answers.json`에 둔다. 지금은 키를 GitHub에 두지 않아 손으로 `npm run pull`을 돌려 올린다. 저장소 Secrets에 `GENRANK_API_KEY`를 넣으면 `.github/workflows/weekly.yml`이 월요일마다 새로 받아 화면을 다시 만든다. 못 받으면 지난 자료를 그대로 쓰고, 화면에 측정한 날짜가 나온다.

## 포장 표시

알레르기 표시 자료는 싣지 않는다. 표시는 제품, 공장, 생산 시기에 따라 바뀌어서 미리 모아 둔 자료가 틀리면 아이가 다칠 수 있다. 쓰는 사람이 손에 든 포장 뒷면을 보고 두 번에 나눠 체크한다.

1. 「○○ 함유」라고 적힌 것
2. 「같은 시설에서 제조」라고 적힌 것 (못 찾으면 못 찾았다고 남긴다)

체크한 것은 그 기기에만 저장하고, 한 달이 지나면 새 봉지일 수 있어 다시 체크하게 한다. 처음 열면 나오는 「연습용 과자」는 실제 제품이 아니다.

## 판정

`static/judge.js`. 들어 있으면 못 먹음, 섞일 수 있거나 그 문구를 못 찾았거나 아직 체크하지 않았으면 확인, 둘 다 아니면 「체크한 표시에 없음 · 포장 보고 주기」. 이름은 받지 않고, 고른 알레르기는 그 기기에만 저장한다.

## 만든 방법

참가와 공개는 사람이 정하고, 검토를 거듭 시켜 고쳤다. 주제 고르기, 코드, 화면, 글, 시연 영상 녹화는 Claude(Claude Code)가 했다.

출처: GenRank.com

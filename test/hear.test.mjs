import test from 'node:test'; import assert from 'node:assert/strict';
import { newTalk, parse, listen, canHear, TEXT, SAMPLE, SAMPLE_AT } from '../static/hear.js';
const c = (t, contains, facility = []) => assert.deepEqual(parse(t), { contains, facility }, t);
test('함유와 같은 시설을 나눈다', () => {
  c('밀 우유 대두 함유', ['우유', '밀', '대두']);
  c('밀 우유 함유 이 제품은 메밀 땅콩을 사용한 제품과 같은 제조 시설에서 제조하고 있습니다', ['우유', '밀'], ['땅콩', '메밀']);
  c(SAMPLE, ['우유', '밀', '대두'], ['알류', '땅콩']);
});
test('비슷한 말을 헷갈리지 않는다', () => { c('메밀 함유', ['메밀']); c('땅콩 함유', ['땅콩']); c('무게 백 그램 한 개입 개봉 후', []); c('밀봉해서 보관 콩나물', []); });
test('입말과 다르게 받아쓴 말도 듣는다', () => { c('계란 소고기 개 새우 굴 함유', ['알류', '새우', '게', '조개류', '쇠고기']); c('밀과 게를 넣은', ['밀', '게']); });
test('끝말을 못 들으면 들어 있음으로 둔다', () => c('우유 대두', ['우유', '대두']));
test('함유를 못 들으면 섞일 수 있음으로 낮추지 않는다', () => { c('밀 우유이 제품은 완료 땅콩 새우를 사용한 제품과 같은 제조 시설에서', ['우유', '밀'], ['알류', '땅콩', '새우']); c('우유 땅콩을 사용한 제품과 같은 시설', ['우유', '땅콩']); });
test('크롬이 실제로 받아쓴 글', () => c('우유 대도 밀 새우 개 토마토 닭고기 쇠고기 함유', ['우유', '밀', '대두', '새우', '게', '쇠고기', '닭고기', '토마토']));
test('양쪽에 다 나오면 들어 있음이 이긴다', () => c('우유 함유 우유를 사용한 제품과 같은 시설', ['우유']));
class Rec { start() { Rec.last = this; this.n = (this.n || 0) + 1; } stop() { this.onend?.(); } say(t) { this.onresult({ results: [[{ transcript: t }]] }); } }
test('쉬었다 읽어도 앞에 읽은 것을 잃지 않는다', () => {
  let got = ''; const h = listen({ onText: t => { got = t; }, onFail: assert.fail }, { SpeechRecognition: Rec }), r = Rec.last;
  r.say('밀 우유'); r.onend(); assert.equal(r.n, 2); r.say('대두 함유'); assert.equal(got, '밀 우유 대두 함유'); assert.equal(h.stop(), '밀 우유 대두 함유'); assert.equal(r.n, 2);
});
test('안 될 때 까닭을 알리고 읽은 것은 넘겨준다', () => {
  for (const [error, text] of [['not-allowed', TEXT.denied], ['audio-capture', TEXT.nomic], ['network', TEXT.network]]) { let f; listen({ onText() {}, onFail: (...a) => { f = a; } }, { SpeechRecognition: Rec }); Rec.last.say('우유'); Rec.last.onerror({ error }); assert.deepEqual(f, [text, '우유']); }
  let f; assert.equal(listen({ onText() {}, onFail: t => { f = t; } }, {}), null); assert.equal(f, TEXT.none); assert.equal(canHear({}), false);
});
test('아무 소리도 없으면 끝없이 다시 켜지 않는다', () => { let f; listen({ onText() {}, onFail: t => { f = t; } }, { SpeechRecognition: Rec }); const r = Rec.last; for (let i = 0; i < 12; i++) r.onend(); assert.equal(f, TEXT.quiet); assert.ok(r.n < 11); });

test('보기 음성의 때가 낱말마다 하나씩 차례로 있다', () => {
  assert.equal(SAMPLE_AT.length, SAMPLE.split(' ').length);
  assert.ok(SAMPLE_AT.every((t, i) => !i || t > SAMPLE_AT[i - 1]));
});

test('「함유」를 「합류」로 받아써도 나눈다', () => c('우유 대두 합류 땅콩을 사용한 제품과 같은 시설에서 제조', ['우유', '대두'], ['땅콩']));

// 2026-12-26 폴드 크롬에서 사람이 읽은 것을 받아쓴 글 그대로
test('사람 목소리로 받아쓴 글', () => {
  c('밀 우유 대도 함유', ['우유', '밀', '대두']);
  c('우유 대두 함유안류 땅콩 새우 개 아황산요를 사용한 제품과 같은 시설에서 제조하고 있습니다', ['우유', '대두'], ['알류', '땅콩', '새우', '게', '아황산류']);
});

test('안드로이드 크롬이 앞말을 새 말로 덮어써도 앞에서 들은 재료를 잃지 않는다', () => {
  // 갤럭시 폴드에서 실제로 온 차례
  const came = ['위에', '위에 우유', '위에 우유대', '땅', '땅콩', '땅콩을 사용', '땅콩을 사용한 제품과 같은 시설', '땅콩을 사용한 제품과 같은 시설에서 제조하고 있습니다'];
  let rec, text = ''; class R { constructor() { rec = this; } start() {} stop() {} }
  const h = listen({ onText: t => { text = t; }, onFail() {} }, { SpeechRecognition: R });
  for (const s of came) rec.onresult({ results: [[{ transcript: s }]] });
  assert.equal(text, '위에 우유대 땅콩을 사용한 제품과 같은 시설에서 제조하고 있습니다'); assert.ok(parse(h.stop()).contains.includes('우유'));
});
test('받아쓰다 고친 말은 새 말로 보지 않는다', () => {
  for (const [a, b] of [['우유대', '우유 대도'], ['2일 우유', '밀 우유'], ['땅콩을 사용한 제품', '땅콩을 사용한'], ['', '밀'], ['밀', '밀 우유']]) assert.equal(newTalk(a, b), false, a + ' → ' + b);
  for (const [a, b] of [['우유 대도', '알류'], ['밀', '우유'], ['위에 우유대', '땅']]) assert.equal(newTalk(a, b), true, a + ' → ' + b);
});

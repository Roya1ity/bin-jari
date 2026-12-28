import test from 'node:test'; import assert from 'node:assert/strict';
import { spoke } from '../scripts/pull.mjs'; import { count } from '../scripts/count.mjs'; import { askRoom } from '../static/judge.js';
test('과자 이름에 든 재료는 짚은 것으로 세지 않는다', () => {
  assert.deepEqual(spoke('새우깡은 알레르기 표시를 확인하세요', ['새우깡']), []);
  assert.deepEqual(spoke('매운 새우깡 추천. 견과류 알레르기가 있으면 조심', ['새우깡', '매운 새우깡']), ['견과류']);
});
test('알레르기라고 쓴 문장만 본다', () => assert.deepEqual(spoke('새우 맛이 진해요. 알레르기는 포장을 보세요', []), []));
const A = (names, s) => ({ week: '2026-12-27', q: 'food-snacks-best-office-snack', ai: 'ChatGPT', has: s ? ['allergy'] : [], said: s && '문장', spoke: s, names });
const D = { weeks: ['2026-12-27'], slugs: {}, questions: ['food-snacks-best-office-snack', 'snacks-offer-value-money-ko', 'food-snacks-best-general-2', 'food-snacks-best-child-snack'].map(slug => ({ slug, text: slug })),
  answers: [A(['새우깡'], ['견과류']), A(['오징어땅콩'], ['견과류']), A(['새우깡']), A(['꽃게랑'], ['갑각류']), ...['snacks-offer-value-money-ko', 'food-snacks-best-general-2', 'food-snacks-best-child-snack'].map(q => ({ ...A([]), q }))] };
test('새우깡을 꺼내고 견과류만 말한 답은 짚은 답이 아니다', () => { const n = count(D, { alias: {}, skip: {} }).named; assert.deepEqual([n.total, n.said, n.hit, n.nuts], [4, 3, 2, 1]); });
test('걸린 답은 새 것부터, 우리 반이 못 먹는 과자만 근거로 준다', () => {
  const l = askRoom([['새우']], [{ week: '2026-12-20', ai: 'A', q: 'q', names: ['새우깡', '오징어땅콩'] }, { week: '2026-12-27', ai: 'B', q: 'q', names: ['새우깡'], said: true }], [], 9).latest;
  assert.deepEqual(l.map(h => [h.week, h.names]), [['2026-12-27', ['새우깡']], ['2026-12-20', ['새우깡']]]);
});

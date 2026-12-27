import test from 'node:test'; import assert from 'node:assert/strict';
import { turns, unsay, wake, sound, GAP, LOUD } from '../static/answer.js'; import { parse, pending } from '../static/hear.js';
test('들어 있으면 저요, 모르면 저도 봐 주세요, 받은 자리는 대답하지 않는다', () => {
  const t = turns([{ i: 6, state: 'no' }, { i: 1, state: 'ok' }, { i: 13, state: 'ask' }, { i: 2, state: 'look' }]);
  assert.deepEqual(t.map(x => [x.i, x.text, x.clip, x.at]), [[6, '저요!', 'me', 0], [13, '저도 봐 주세요', 'look', GAP]]);
});
test('같은 말은 셋까지만 소리 내고 말풍선은 모두 뜬다', () => {
  const t = turns(Array.from({ length: 6 }, (_, i) => ({ i, state: 'no' })));
  assert.equal(t.length, 6); assert.equal(t.filter(x => x.clip).length, LOUD);
});
test('폰이 제 소리를 받아써도 읽은 말과 판정이 그대로다', () => {
  assert.equal(unsay('밀 우유 저요 대두 함유 저도 봐 주세요 알류'), '밀 우유 대두 함유 알류');
  assert.deepEqual(parse('밀 우유 저요! 대두 함유 저도 봐주세요'), parse('밀 우유 대두 함유'));
});
test('소리를 못 내는 브라우저에서도 멈추지 않는다', async () => { assert.equal(await wake({}), false); await sound('me'); });
test('「같은 시설」이 올지 모르는 재료는 정해질 때까지 대답을 미루고, 자리는 먼저 비운다', () => {
  assert.deepEqual(pending('밀 우유 함유 땅콩'), ['땅콩']); assert.ok(parse('밀 우유 함유 땅콩').contains.includes('땅콩'));
  assert.deepEqual(pending('밀 우유 함유 땅콩을 사용한 제품과 같은 시설에서 제조'), []);
  assert.deepEqual(pending('밀 우유'), []); assert.deepEqual(pending('밀 함유 우유 함유'), []); assert.deepEqual(pending('우유 함유 우유'), []);
});

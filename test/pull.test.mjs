import test from 'node:test'; import assert from 'node:assert/strict'; import { shape, words } from '../scripts/pull.mjs'; import { count } from '../scripts/count.mjs';
const res = (text, status = 'ok') => ({ model_id: 'openai/gpt-6-luna', status, response_text: text, entities: [{ name: '빈츠', slug: '빈츠' }] });
test('API 응답을 화면 자료로 바꾼다', () => { const slugs = {}, r = shape({ question: { slug: 'q' }, week_start: '2026-12-20', responses: [res('**알레르기** 표시를 확인. 바삭해요'), res('', 'empty')] }, slugs);
  assert.equal(r.length, 1); assert.deepEqual([r[0].ai, r[0].has, r[0].said, r[0].names], ['ChatGPT', ['allergy', 'crisp'], '알레르기 표시를 확인', ['빈츠']]); assert.equal(slugs['빈츠'], '빈츠'); });
test('답에 딸린 광고 주소 줄은 세지 않는다', () => assert.equal(words('본문\n알레르기 ibp=oshop'), '본문'));
const A = (week, q, names, has = []) => ({ week, q, ai: 'ChatGPT', has, names });
const qs = ['food-snacks-best-office-snack', 'snacks-offer-value-money-ko', 'food-snacks-best-general-2', 'food-snacks-best-child-snack'];
const D = { weeks: ['2026-12-13', '2026-12-20'], slugs: {}, questions: qs.map(slug => ({ slug, text: slug, ended: false })), answers: [
  ...qs.map(q => A('2026-12-20', q, [])), A('2026-12-13', qs[0], ['가', '오징어땅콩'], ['allergy']), A('2026-12-20', qs[0], ['가 큰 것', '나', '묶음', '오징어땅콩'])] };
test('다른 이름을 합치고, 뺀 이름을 빼고, 처음 나온 것만 고른다', () => { const c = count(D, { alias: { '가 큰 것': '가' }, skip: { 묶음: '' } }); const s = n => c.snacks.find(x => x.name === n);
  assert.deepEqual([s('가').total, s('가').said, s('가').fresh, s('나').fresh, s('묶음')], [2, 1, false, true, undefined]); assert.deepEqual([c.hero.total, c.hero.said, c.next, c.total], [2, 1, '2026-12-27', 6]); });
test('이번 주에 답이 비어도 멈추지 않는다', () => assert.equal(count({ ...D, answers: qs.map(q => A('2026-12-20', q, [])) }, { alias: {}, skip: {} }).hero.total, 0));
test('AI마다 세고, 이름에 재료가 적힌 과자를 꺼낸 답을 센다', () => { const c = count({ ...D, answers: [...D.answers, { ...A('2026-12-20', qs[1], ['새우깡'], ['crisp']), ai: 'Gemini' }] }, { alias: {}, skip: {} });
  assert.deepEqual(c.ais, [{ key: 'ChatGPT', total: 6, said: 1, crisp: 0 }, { key: 'Gemini', total: 1, said: 0, crisp: 1 }]); assert.deepEqual([c.named.total, c.named.said, c.named.top[0]?.name], [3, 1, '오징어땅콩']); });

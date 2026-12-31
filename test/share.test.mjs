import test from 'node:test'; import assert from 'node:assert/strict';
import { toLink, fromLink, letter } from '../static/share.js'; import { nextSteps, nowStep } from '../static/next.js'; import { OTHER } from '../static/judge.js'; import { count } from '../scripts/count.mjs';
const room = Array.from({ length: 20 }, () => []); room[6] = ['우유']; room[13] = ['새우', '게']; room[19] = [OTHER];
const label = { status: 'confirmed', contains: ['밀', '새우'], facility: ['땅콩'], on: '2027-01-04' }, now = new Date('2027-01-05T12:00');
const hash = (r = room, s = '새우깡', l = label) => toLink('https://x/', r, s, l).split('#')[1];
test('보낸 반이 그대로 열린다', () => { const g = fromLink('#' + hash(), now); assert.deepEqual(g.room, room); assert.equal(g.snack, '새우깡'); assert.deepEqual(g.label, label); });
test('섞일 수 있는 문구를 못 찾은 것과 없는 것을 나눈다', () => { assert.equal(fromLink(hash(room, 'a', { ...label, facility: null }), now).label.facility, null); assert.deepEqual(fromLink(hash(room, 'a', { ...label, facility: [] }), now).label.facility, []); });
test('한 달 넘은 체크는 버리고 반만 연다', () => { const g = fromLink(hash(), new Date('2027-03-01')); assert.equal(g.label, null); assert.deepEqual(g.room, room); });
test('이상한 주소는 통째로 버린다', () => { for (const b of ['', '99', '0', '20_21.1', '20_7.99', '20_7', '20_7.x', '20_7.1_7.2', '20_7.1.1', 'x_7.1', '20_7.constructor']) assert.equal(fromLink('b=' + b), null, b); assert.equal(fromLink('#ours'), null); assert.equal(fromLink(''), null); });
test('보내는 글에 확인한 것, 못 한 것, 주소가 있다', () => { const t = letter(room, [{ name: '새우깡', label: null }, { name: '가', label }], 'https://x/#b'); assert.match(t, /이름에 새우가 적혀 있음, 나머지는 포장 확인 전/); assert.match(t, /1월 4일 포장 뒷면에서 확인/); assert.match(t, /https:\/\/x\/#b/); });
const S = o => nextSteps({ kids: 3, stuck: 1, checked: null, filled: false, guest: false, nextWeek: '1월 3일', ...o });
test('할 일은 포장, 대신 줄 과자, 보내기, 다시 보기 차례', () => { assert.deepEqual(S().map(s => s.id), ['back', 'swap', 'send', 'again']); assert.equal(nowStep(S()), 0); assert.equal(nowStep(S({ checked: '1월 4일' })), 1); assert.equal(nowStep(S({ checked: '1월 4일', filled: true })), 2); });
test('받은 사람에게는 되돌려 보내기, 빈 반에는 자리 고르기', () => { assert.match(S({ guest: true }).find(s => s.id === 'send').title, /되돌려/); assert.equal(S({ kids: 0 })[0].id, 'seats'); assert.ok(!S({ stuck: 0 }).some(s => s.id === 'swap')); });
test('권한 과자의 재료 대신 다른 재료를 조심하라고 한 답을 센다', () => {
  const qs = ['food-snacks-best-office-snack', 'snacks-offer-value-money-ko', 'food-snacks-best-general-2', 'food-snacks-best-child-snack'];
  const A = (names, spoke, q = qs[0]) => ({ week: '2026-12-27', q, ai: 'ChatGPT', has: spoke ? ['allergy'] : [], said: spoke && '문장', spoke, names });
  const w = count({ weeks: ['2026-12-27'], slugs: {}, questions: qs.map(slug => ({ slug, text: slug })), answers: [A(['새우깡'], ['견과류']), A(['새우깡'], ['갑각류']), A(['새우깡'], []), A(['새우깡']), ...qs.slice(1).map(q => A([], undefined, q))] }, { alias: {}, skip: {} }).warn.새우깡;
  assert.deepEqual([w.total, w.hit, w.off, w.instead], [4, 1, 1, ['견과류']]);
});

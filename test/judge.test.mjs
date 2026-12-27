import test from 'node:test'; import assert from 'node:assert/strict';
import { ALLERGENS, OTHER, judge, seatAll, fillEmpty, readLabel, inName } from '../static/judge.js';
const L=(contains,facility=[])=>({status:'confirmed',contains,facility});
test('들어 있으면 못 먹음',()=>assert.equal(judge(['우유'],L(['우유','밀'])).state,'no'));
test('같은 시설이면 확인',()=>assert.equal(judge(['땅콩'],L(['밀'],['땅콩'])).state,'ask'));
test('시설 문구를 못 봤으면 확인',()=>assert.equal(judge(['땅콩'],L(['밀'],null)).state,'ask'));
test('표시를 모르면 확인',()=>assert.equal(judge(['땅콩'],undefined).state,'ask'));
test('알레르기 없는 자리는 표시와 상관없음',()=>assert.equal(judge([],undefined).state,'ok'));
test('여럿 중 하나라도 들면 못 먹음',()=>assert.deepEqual(judge(['땅콩','우유'],L(['우유'],['땅콩'])).why,['우유']));
test('세기',()=>{const r=seatAll([[],['우유'],['땅콩']],L(['우유'],['땅콩']));assert.deepEqual([r.ok,r.no,r.ask],[1,1,1])});
test('빈자리 채우기',()=>{const a={name:'가',label:L(['우유'])},b={name:'나',label:L(['밀'])},c={name:'다',label:L(['우유','밀'])};
 const r=fillEmpty([[],['우유'],['밀']],c,[a,b,c]);assert.equal(r.left.length,0);assert.equal(r.picks.length,2)});
test('채울 게 없으면 남는다',()=>{const c={name:'다',label:L(['우유'])};assert.deepEqual(fillEmpty([['우유']],c,[c]).left,[0])});
test('표시에 없어도 알레르기 자리는 포장을 보고 주기',()=>assert.equal(judge(['우유'],L(['밀'])).state,'look'));
test('그 밖은 늘 확인',()=>assert.equal(judge([OTHER],L(['밀'])).state,'ask'));
const D=new Date('2026-12-24T12:00'),V=(o={})=>({contains:['밀'],facility:[],on:'2026-12-20',...o});
test('저장한 체크를 꺼낸다',()=>assert.deepEqual(readLabel(V(),D).contains,['밀']));
test('한 달 지난 체크는 다시 보게 한다',()=>{assert.equal(readLabel(V({on:'2026-11-20'}),D),null);assert.ok(readLabel(V({on:'2026-11-24'}),D))});
test('망가졌거나 모르는 이름이 있으면 버린다',()=>{for(const v of [null,{},V({contains:'밀'}),V({facility:undefined}),V({contains:['밀','모름']}),V({facility:['모름']}),V({on:'x'}),V({on:undefined})])assert.equal(readLabel(v,D),null)});
test('모든 알레르기 x 네 가지 표시에서 잘못 풀리지 않는다',()=>{for(const a of ALLERGENS){assert.equal(judge([a],L([a])).state,'no');assert.equal(judge([a],L([],[a])).state,'ask');assert.equal(judge([a],L([],null)).state,'ask');assert.equal(judge([a],null).state,'ask');assert.equal(judge([a],L([],[])).state,'look')}});
test('그 밖은 시설 문구가 없어도 그 까닭으로 알린다',()=>assert.equal(judge([OTHER],L(['밀'],null)).reason,'other'));
test('이름에 땅콩이 있으면 포장을 보기 전에도 못 먹음',()=>{const r=judge(['땅콩','호두'],null,'오징어땅콩');assert.deepEqual([r.state,r.why,r.reason],['no',['땅콩'],'name']);assert.equal(judge(['우유'],null,'오징어땅콩').state,'ask')});
test('이름에 있으면 체크에서 빠뜨려도 풀리지 않는다',()=>assert.equal(judge(['땅콩'],L([]),'오징어땅콩').state,'no'));
test('○○맛은 이름만으로 단정하지 않되 괜찮다고도 하지 않는다',()=>{assert.deepEqual(inName('마가렛트 호두과자맛'),[]);assert.equal(judge(['호두'],null,'마가렛트 호두과자맛').state,'ask')});
test('대신 놓을 과자도 이름을 본다',()=>assert.deepEqual(fillEmpty([['새우']],{name:'가',label:null},[{name:'새우깡',label:L([])}]).left,[0]));

import { askRoom } from '../static/judge.js';
const NAMED_A = [
  { week: '2026-12-20', ai: 'A', names: ['새우깡', '오징어땅콩'], said: false },
  { week: '2026-12-27', ai: 'A', names: ['새우깡'], said: true },
  { week: '2026-12-27', ai: 'B', names: ['오징어집'], said: false },
];
const AIS = [{ key: 'A', total: 5 }, { key: 'B', total: 4 }];
test('우리 반 알레르기에 걸리는 AI 답만, 한 답은 한 번만 센다', () => {
  const o = askRoom([[], ['새우', '땅콩']], NAMED_A, AIS, 9);
  assert.equal(o.hits, 2); assert.equal(o.said, 1);
  assert.deepEqual(o.rows, [{ ai: 'A', total: 5, hit: 2, said: 1 }]);
  assert.deepEqual(o.top, [{ name: '새우깡', n: 2 }, { name: '오징어땅콩', n: 1 }]);
  assert.match(o.line, /2번 자리/);
});
test('이름으로 알 수 없는 알레르기는 0편이라 하지 않고 못 센다고 적는다', () => {
  const o = askRoom([['우유'], ['알류']], NAMED_A, AIS, 9);
  assert.equal(o.hits, 0); assert.match(o.title.join(' '), /이름으로 못 셉니다/); assert.match(o.note, /우유, 알류.*포장/);
  assert.match(askRoom([['우유', '새우']], NAMED_A, AIS, 9).note, /우유도 .*이 숫자에 없습니다/);
});
test('걸린 답이 없어도 괜찮다고 하지 않는다', () => {
  assert.match(askRoom([['메밀']], NAMED_A, AIS, 9).line, /없다는 뜻은 아닙니다/);
  assert.match(askRoom([[]], NAMED_A, AIS, 9).title.join(' '), /먼저 눌러/);
});

import test from 'node:test'; import assert from 'node:assert/strict';
import { munch, SPAN } from '../static/cookie.js';
const room = l => l.map((state, i) => ({ i, state }));
test('바삭거리는 것은 먹어도 되는 자리뿐이다', () => assert.deepEqual(munch(room(['ok', 'no', 'ask', 'look', 'ok'])).map(x => x.i).sort(), [0, 4]));
test('35명이 다 먹어도 한 번씩만, 정한 시간 안에 시작한다', () => { const m = munch(room(Array(35).fill('ok'))); assert.equal(new Set(m.map(x => x.i)).size, 35); assert.ok(m.at(-1).at <= SPAN); });
test('먹을 자리가 없으면 아무 소리도 없다', () => assert.deepEqual(munch(room(['no', 'ask'])), []));

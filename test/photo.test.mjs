import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePhoto, merge, skew, rotate, boxes, order, cutout } from '../static/photo.js';

test('「함유」 앞은 들어 있음, 「시설」 앞은 섞일 수 있음', () => {
  const r = parsePhoto('합성향료 우유,대두,밀,새우,게,\n토마토,닭고기,쇠고기 함유\n포장재질 폴리에틸렌\n이 제품은 땅콩을 사용한 제품과 같은 시설에서 제조');
  assert.deepEqual(r.contains, ['우유', '밀', '대두', '새우', '게', '쇠고기', '닭고기', '토마토']); assert.deepEqual(r.facility, ['땅콩']); assert.equal(r.found, true); assert.deepEqual(r.odd, []);
});
test('쉼표를 못 읽어 붙어 버린 한 글자 재료도 떼어 낸다', () => { assert.deepEqual(parsePhoto('합성향료 대두밀함유').contains, ['밀', '대두']); assert.deepEqual(parsePhoto('메밀 함유').contains, ['메밀']); });
test('「페닐알라닌 함유」는 알레르기 칸이 아니다', () => { assert.equal(parsePhoto('아스파탐(감미료,페닐알라닌 함유)').found, false); assert.equal(parsePhoto('아스파탐(감미료,페널알리닌함유)').found, false); });
test('칸 안에 모르는 글자가 끼면 확실하다고 하지 않는다', () => {
  const a = parsePhoto('합성향료 대두, 일 함유'); assert.deepEqual(a.odd, ['일']); assert.equal(merge(a, a).sure, false);
  const b = parsePhoto('합성향료 대두, 밀 함유'); assert.equal(merge(b, b).sure, true);
});
test('두 번 읽은 것이 다르면 둘 다 남기고 확실하다고 하지 않는다', () => { const m = merge(parsePhoto('우유, 대두 함유'), parsePhoto('우유, 땅콩 함유')); assert.deepEqual(m.contains, ['우유', '대두', '땅콩']); assert.equal(m.sure, false); });
test('「함유」를 못 읽으면 못 찾았다고 한다', () => { const r = parsePhoto('유통기한 후면표기일까지'); assert.equal(r.found, false); assert.equal(merge(r, r).sure, false); });
test('닫는 괄호나 「혼합」을 잘못 읽어도 칸을 찾는다', () => assert.equal(parsePhoto('간장베이스 혼입분말\n건미역(미역:\n대두밀, 돼지고기,쇠고기 함유\n용기').found, true));

const page = () => { const w = 400, h = 300, data = new Uint8ClampedArray(w * h * 4).fill(255); for (let y = 40; y < 260; y++) if (y % 20 < 9) for (let x = 40; x < 360; x++) if (x % 7 < 4) { const i = (y * w + x) * 4; data[i] = data[i + 1] = data[i + 2] = 20; } return { data, w, h }; };
test('기울어진 만큼 잰다', () => { for (const a of [0, 4, -10, 20]) assert.ok(Math.abs(skew(rotate(page(), a)) - a) <= 1, `${a}도를 ${skew(rotate(page(), a))}도로`); });
test('휜 줄은 기울기를 따라 묶고, 위에서 아래 왼쪽에서 오른쪽으로 읽는다', () => {
  const w = 200, h = 100, map = new Float32Array(w * h); for (let x = 20; x < 180; x++) for (let k = 0; k < 8; k++) map[(Math.round(20 + x * .1) + k) * w + x] = 1;
  const [b] = boxes(map, w, h); assert.ok(Math.abs(b.slope - .1) < .02); assert.ok(b.h < 24);
  assert.deepEqual(order([{ x: 100, y: 11, w: 9, h: 10 }, { x: 0, y: 40, w: 9, h: 10 }, { x: 0, y: 10, w: 9, h: 10 }]).map(r => r.map(o => [o.x, o.y])), [[[0, 10], [100, 11]], [[0, 40]]]);
});
test('「함유」 줄을 잘라 준다', () => { const c = cutout(page(), [{ text: '우유 함유', x: 40, y: 100, w: 200, h: 20 }]); assert.ok(c.w > 200 && c.h > 30); assert.equal(cutout(page(), [{ text: '유통기한', x: 0, y: 0, w: 9, h: 9 }]), null); });

import test from 'node:test'; import assert from 'node:assert/strict'; import { load, TEXT } from '../static/load.js';
const run = async (get, o) => { const said = []; const d = await load('x', (t, retry) => said.push([t, retry]), { get, ...o }); return { d, said }; };
const res = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 500, json: async () => body });
const good = { snacks: [{ name: '빈츠' }] };
test('받는 중이라고 알리고 자료를 돌려준다', async () => { const r = await run(res(good)); assert.deepEqual(r.d, good); assert.deepEqual(r.said, [[TEXT.wait, false]]); });
test('늦으면 늦다고 알리고, 그래도 오면 쓴다', async () => { const r = await run(async () => { await new Promise(k => setTimeout(k, 40)); return res(good)(); }, { slowMs: 5 }); assert.deepEqual(r.said.at(-1), [TEXT.slow, true]); assert.deepEqual(r.d, good); });
test('끊기거나 서버가 잘못되거나 깨진 자료면 다시 시도를 준다', async () => { for (const get of [async () => { throw new TypeError(); }, res(good, false), async () => ({ ok: true, json: async () => { throw new SyntaxError(); } })]) { const r = await run(get); assert.equal(r.d, null); assert.deepEqual(r.said.at(-1), [TEXT.fail, true]); } });
test('너무 오래 걸리면 끊고 알린다', async () => { const r = await run((u, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(new Error()))), { slowMs: 5, stopMs: 20 }); assert.deepEqual(r.said.map(s => s[0]), [TEXT.wait, TEXT.slow, TEXT.fail]); });
test('과자가 하나도 없으면 비었다고 알린다', async () => { for (const b of [{ snacks: [] }, {}]) assert.deepEqual((await run(res(b))).said.at(-1), [TEXT.empty, true]); });

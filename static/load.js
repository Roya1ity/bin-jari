// 과자 자료(data.json)를 받는다. 받는 중, 늦음, 실패, 비어 있음을 모두 화면에 글로 알린다.
// say(글, 다시시도)는 과자 목록 자리에 글과 [다시 시도] 단추를 그린다. 그동안 반 자리는 그대로 쓸 수 있다.
export const TEXT = {
  wait: '과자 자료를 받고 있습니다.',
  slow: '과자 자료를 받는 데 4초가 넘었습니다. 기다리는 동안 반 자리와 오징어땅콩은 그대로 쓸 수 있습니다.',
  fail: '과자 자료를 받지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요. 저장한 반은 그대로 있습니다.',
  empty: '이번 측정에는 과자 이름이 없습니다. 지난 측정은 GenRank.com에서 볼 수 있습니다.',
};
export const SLOW_MS = 4000, STOP_MS = 15000;
export async function load(url, say, { ask = new AbortController(), slowMs = SLOW_MS, stopMs = STOP_MS, get = fetch } = {}) {
  say(TEXT.wait, false);
  const slow = setTimeout(() => say(TEXT.slow, true), slowMs), stop = setTimeout(() => ask.abort(), stopMs);
  try {
    const r = await get(url, { signal: ask.signal });
    if (!r.ok) throw new Error(`자료 서버 ${r.status}`);
    const d = await r.json();
    if (!Array.isArray(d.snacks) || !d.snacks.length) { say(TEXT.empty, true); return null; }
    return d;
  } catch { say(TEXT.fail, true); return null; }
  finally { clearTimeout(slow); clearTimeout(stop); }
}

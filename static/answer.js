// 못 먹는 자리가 대답한다. 들어 있으면 「저요!」, 섞일 수 있거나 아직 모르면 「저도 봐 주세요」.
// 소리가 막히거나 꺼져 있어도 말풍선은 늘 뜬다. 소리는 me.mp3, look.mp3(AI로 만든 음성) 둘뿐이다.
export const SAY = { no: ['me', '저요!'], ask: ['look', '저도 봐 주세요'] };
// 여러 자리가 한꺼번에 걸리면 한 명씩 대답한다. 같은 말은 셋까지만 소리 내고 나머지는 말풍선만 띄운다.
export const GAP = 420, LOUD = 3;
export function turns(seats) {
  const n = { no: 0, ask: 0 };
  return seats.filter(s => SAY[s.state]).map((s, k) => ({ i: s.i, state: s.state, text: SAY[s.state][1], at: k * GAP, clip: ++n[s.state] <= LOUD ? SAY[s.state][0] : null, rate: 1 + ((s.i % 5) - 2) * .03 }));
}
// 폰이 자기 소리를 다시 받아쓴 것은 읽은 말에서 뺀다. 재료 이름이 아니어서 판정에는 처음부터 쓰이지 않는다.
export const unsay = t => t.replace(/저요[!.]?|저도\s*봐\s*주\s*세요[.]?/g, ' ').replace(/\s+/g, ' ').trim();
// 브라우저는 사람이 누른 뒤에만 소리를 낸다. 단추를 누를 때 wake()를 부르고, 안 되면 조용히 넘어간다.
let ctx = null, clips = null;
export async function wake(w = globalThis) {
  try {
    const AC = w.AudioContext || w.webkitAudioContext; if (!AC) return false;
    ctx ||= new AC(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
    clips ||= Promise.all(['me', 'look'].map(async n => { const r = await fetch(`${n}.mp3`); if (!r.ok) throw new Error(n); return [n, await ctx.decodeAudioData(await r.arrayBuffer())]; })).then(Object.fromEntries).catch(() => { clips = null; return {}; });
    return !!(await clips).me;
  } catch { return false; }
}
export async function sound(clip, rate = 1) {
  if (!ctx || !clips || !clip) return;
  const buf = (await clips)[clip]; if (!buf || ctx.state !== 'running') return;
  const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(ctx.destination); s.start();
}

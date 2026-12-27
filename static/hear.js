// 포장 뒷면을 소리 내어 읽으면 받아쓴 글에서 알레르기 재료를 찾는다.
// 들은 것은 자리를 비우기만 한다. 못 들었다고 해서 없다고 하지 않고, 마지막에 사람이 포장과 견줘 본다.
import { ALLERGENS } from './judge.js';
export const TEXT = {
  start: '「밀, 우유, 대두 함유」 봉지 뒷면에 적힌 것을 이렇게 소리 내어 읽으면 됩니다.',
  privacy: '받아쓰기는 브라우저 회사(구글 · 애플 등)가 합니다. 이 사이트는 소리를 녹음하거나 저장하지 않습니다.',
  none: '이 브라우저는 받아쓰기가 안 됩니다. 포장을 보고 눌러서 체크해 주세요.',
  denied: '마이크가 꺼져 있습니다. 주소창 옆 설정에서 켜거나, 포장을 보고 눌러서 체크해 주세요.',
  nomic: '이 기기에서 마이크를 찾지 못했습니다. 포장을 보고 눌러서 체크해 주세요.',
  network: '받아쓰기에 연결하지 못했습니다. 인터넷을 확인하거나, 포장을 보고 눌러서 체크해 주세요.',
  quiet: '아직 소리가 안 들립니다. 폰을 가까이 두고 읽어 주세요.',
  nothing: '알레르기 재료를 듣지 못했습니다. 없다는 뜻이 아닙니다. 포장을 보고 직접 눌러 주세요.',
  review: '들은 것을 눌러 두었습니다. 포장과 견줘 보고 빠진 것을 더 누르세요.',
};
// 앞에 있을수록 먼저 본다. 메밀을 밀로, 땅콩을 콩으로 듣지 않게 긴 말을 앞에 둔다.
const LONG = [['메밀', '메밀'], ['땅콩|피넛', '땅콩'], ['호두', '호두'], ['대두|대도|메주콩|콩가루|콩기름', '대두'], ['우유|분유|유청|치즈|버터', '우유'], ['계란|달걀|난류|난백|난황|알류|알루|안류|완료', '알류'], ['밀가루|소맥|통밀', '밀'], ['새우', '새우'], ['꽃게|게살', '게'], ['오징어', '오징어'], ['조개|전복|홍합', '조개류'], ['고등어', '고등어'], ['돼지고기|돈육', '돼지고기'], ['쇠고기|소고기|우육', '쇠고기'], ['닭고기|계육', '닭고기'], ['복숭아', '복숭아'], ['토마토', '토마토'], ['아황산', '아황산류']];
// 「대도」 「완료」는 크롬이 대두 · 알류를 잘못 받아쓴 말이다(합성 목소리로 재서 찾음). 「안류」는 폰에서 사람이 읽은 「알류」다.
// 한 글자 말은 따로 떨어져 있을 때만. 「게」는 「개」로 받아쓰는 일이 많다.
const SHORT = { 밀: '밀', 게: '게', 개: '게', 잣: '잣', 굴: '조개류', 콩: '대두' };
const RE = new RegExp(`${LONG.map(([p]) => `(${p})`).join('|')}|(?<![가-힣])([밀게개잣굴콩])(?=$|[^가-힣]|(?:을|를|과|와|이|가|도|은|는|하고|이랑|랑)(?![가-힣]))`, 'g');
const find = s => [...s.matchAll(RE)].map(m => SHORT[m.at(-1)] || LONG[m.slice(1, -1).findIndex(Boolean)][1]);
const MARK = /함유|합류|[이본]\s*제품은|같은\s*(?:제조\s*|생산\s*)?(?:시설|라인|공장|공정)/g;
// 「밀, 우유 함유」는 들어 있음, 「땅콩을 사용한 제품과 같은 시설에서 제조」는 섞일 수 있음.
// 받아쓰기가 「함유」를 빠뜨리거나 「합류」로 적기도 한다(폰에서 사람 목소리로 잼). 어느 쪽인지 모르면 들어 있음으로 둔다(엄한 쪽).
export function parse(text) {
  const contains = new Set(), facility = new Set(); let from = 0, split = false;
  for (const m of text.matchAll(MARK)) {
    for (const a of find(text.slice(from, m.index))) (/시설|라인|공장|공정/.test(m[0]) && split ? facility : contains).add(a);
    split = true;
    from = m.index + m[0].length;
  }
  for (const a of find(text.slice(from))) contains.add(a);
  const sort = s => ALLERGENS.filter(a => s.has(a));
  return { contains: sort(contains), facility: sort(facility).filter(a => !contains.has(a)) };
}
// 「함유」를 한 번 들은 뒤의 재료는 뒤에 「같은 시설」이 올 수 있다. 자리는 엄한 쪽으로 비우되, 대답은 정해질 때까지 미룬다.
export function pending(text) {
  const end = [...text.matchAll(MARK)].at(-1); if (!end) return [];
  const cut = end.index + end[0].length, sure = parse(text.slice(0, cut)).contains;
  return find(text.slice(cut)).filter(a => !sure.includes(a));
}
export const canHear = (w = globalThis) => !!(w.SpeechRecognition || w.webkitSpeechRecognition);
// 안드로이드 크롬은 잠깐 쉬었다 읽으면 끝났다는 신호 없이 앞말을 새 말로 덮어쓴다(갤럭시 폴드에서 잼).
// 고쳐 쓴 것이면 글자가 이어지고, 새 말이면 거의 안 겹친다. 헷갈리면 새 말로 보고 앞말을 간직한다(놓치는 것보다 낫다).
export function newTalk(before, after) {
  const a = before.replace(/\s/g, ''), b = after.replace(/\s/g, ''); if (!a) return false; if (a.length === 1) return !b.includes(a);
  const pairs = [...a].slice(1).map((c, i) => a[i] + c); return pairs.filter(p => b.includes(p)).length / pairs.length < .3;
}
// 말을 쉬면 브라우저가 받아쓰기를 끝내므로, 다 읽었다고 할 때까지 앞 글을 간직한 채 다시 켠다.
export function listen({ onText, onFail, onQuiet = () => {} }, w = globalThis) {
  const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Rec) { onFail(TEXT.none); return null; }
  let kept = '', now = '', on = true, dead = 0; const rec = new Rec();
  rec.lang = 'ko-KR'; rec.continuous = true; rec.interimResults = true;
  const all = () => `${kept} ${now}`.trim();
  const fail = t => { if (on) { on = false; onFail(t, all()); } };
  rec.onresult = e => { dead = 0; const next = [...e.results].map(r => r[0].transcript).join(' '); if (newTalk(now, next)) kept = all(); now = next; if (on) onText(all()); };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') fail(TEXT.denied); else if (e.error === 'audio-capture') fail(TEXT.nomic); else if (e.error === 'no-speech') onQuiet(TEXT.quiet); else if (e.error !== 'aborted') fail(TEXT.network); };
  rec.onend = () => { kept = all(); now = ''; if (!on) return; if (++dead > 8) return fail(TEXT.quiet); try { rec.start(); } catch { fail(TEXT.network); } };
  try { rec.start(); } catch { fail(TEXT.network); return null; }
  return { stop() { on = false; try { rec.stop(); } catch {} return all(); } };
}
// 마이크 없이 볼 수 있는 보기. 실제 제품의 표시가 아니다.
export const SAMPLE = '밀, 우유, 대두 함유. 알류, 땅콩을 사용한 제품과 같은 시설에서 제조하고 있습니다.';
// read.mp3에서 낱말마다 그 말이 들리는 때(초)
export const SAMPLE_AT = [.3, 1.5, 2.6, 3.3, 5.2, 6.7, 7.4, 8, 8.8, 9.4, 10.4, 10.9];

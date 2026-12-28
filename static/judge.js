// 한 아이와 한 과자를 견준다. 표시를 다 보지 못했으면 괜찮다고 하지 않는다.
export const ALLERGENS = ['알류','우유','밀','대두','땅콩','호두','잣','메밀','새우','게','오징어','조개류','고등어','돼지고기','쇠고기','닭고기','복숭아','토마토','아황산류'];
// 표시 의무 19가지 밖(아몬드 · 캐슈넛 · 참깨 등). 포장에 안 적힐 수 있어 늘 직접 보게 한다.
export const OTHER = '그 밖';
// 과자 이름에 그대로 적힌 재료. 「○○맛」은 향만 넣은 것일 수 있어 단정하지 않고 포장 확인으로 둔다.
const NAMED = [[/땅콩|피넛/, '땅콩'], [/호두/, '호두'], [/새우/, '새우'], [/오징어/, '오징어'], [/꽃게/, '게'], [/메밀/, '메밀']];
export const inName = name => /맛/.test(name) ? [] : NAMED.filter(([re]) => re.test(name)).map(([, a]) => a);
// 우리 반이 AI 답대로 샀다면: 답에 나온 과자 이름만 보고도 못 먹는 자리가 있는 답을 센다.
// named = GenRank.com 답 가운데 이름에 재료가 적힌 과자를 꺼낸 것 [{ week, ai, names, said }]. 한 답은 한 번만 센다.
export function askRoom(room, named, ais, total) {
  const kids = [...new Set(room.flat())], can = NAMED.map(([, a]) => a), seen = kids.filter(a => can.includes(a)), blind = kids.filter(a => !can.includes(a));
  const bad = n => inName(n).some(a => seen.includes(a)), hits = named.filter(a => a.names.some(bad)), said = hits.filter(a => a.said).length;
  const seats = room.flatMap((a, i) => a.some(x => seen.includes(x)) ? [i + 1] : []);
  const rows = ais.map(a => { const l = hits.filter(h => h.ai === a.key); return { ai: a.key, total: a.total, hit: l.length, said: l.filter(h => h.said).length }; }).filter(r => r.hit).sort((a, b) => b.hit - a.hit || b.total - a.total);
  const names = new Map(); for (const n of hits.flatMap(h => [...new Set(h.names)].filter(bad))) names.set(n, (names.get(n) || 0) + 1);
  const top = [...names].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([name, n]) => ({ name, n }));
  const title = !kids.length ? ['알레르기가 있는 자리를', '먼저 눌러 주세요'] : !seen.length ? ['우리 반 알레르기는', '과자 이름으로 못 셉니다'] : hits.length ? ['우리 반이 못 먹는 과자를', `AI 답 ${hits.length}편이 꺼냈습니다`] : ['이름에 드러난 과자는', '아직 없습니다'];
  const line = !kids.length ? `AI 답 ${total}편을 우리 반 알레르기에 맞춰 셉니다.` : !seen.length ? '' : hits.length ? `받은 답 ${total}편을 우리 반 알레르기(${seen.join(', ')})에 맞춰 세었습니다. ${seats.map(n => n + '번').join(', ')} 자리가 못 먹는 과자를 꺼낸 ${hits.length}편 중 알레르기를 말한 답은 ${said}편입니다.` : `받은 답 ${total}편에 이름만 보고 알 수 있는 ${seen.join(', ')} 과자는 없었습니다. 들어 있는 과자가 없다는 뜻은 아닙니다.`;
  const note = blind.length ? `${blind.map(a => a === OTHER ? '그 밖의 재료' : a).join(', ')}${seen.length ? '도 살펴야 하지만 이 숫자에 없습니다. ' : ' 알레르기는 과자 이름만 보고 알 수 없습니다. '}포장 뒷면을 봐야 합니다.` : seen.length ? '이름에 적힌 재료만 셌습니다. 실제로는 더 많을 수 있으니 포장 뒷면을 보세요.' : '';
  // 숫자의 근거: 걸린 답을 새 것부터 다섯 편. 화면에서 그 질문의 GenRank.com 페이지로 잇는다.
  const latest = hits.toSorted((a, b) => b.week.localeCompare(a.week) || a.ai.localeCompare(b.ai)).slice(0, 5).map(h => ({ week: h.week, ai: h.ai, q: h.q, said: h.said, names: [...new Set(h.names)].filter(bad) }));
  return { hits: hits.length, said, rows, top, latest, title, line, note };
}
export function judge(allergies, label, name = '') {
  if (!allergies.length) return { state: 'ok', why: [] };
  const named = allergies.filter(a => inName(name).includes(a));
  if (named.length) return { state: 'no', why: named, reason: 'name' };
  // 알레르기가 있는 자리는 표시에 없더라도 'ok'가 아니라 'look'(포장을 보고 주기)이 가장 좋은 결과다
  if (!label || label.status !== 'confirmed') return { state: 'ask', why: [], reason: 'nolabel' };
  const hit = allergies.filter(a => label.contains.includes(a));
  if (hit.length) return { state: 'no', why: hit, reason: 'contains' };
  if (allergies.includes(OTHER)) return { state: 'ask', why: [], reason: 'other' };
  if (label.facility === null) return { state: 'ask', why: [], reason: 'nofacility' };
  const near = allergies.filter(a => label.facility.includes(a));
  if (near.length) return { state: 'ask', why: near, reason: 'facility' };
  return { state: 'look', why: [] };
}
export function seatAll(room, label, name = '') {
  const seats = room.map(a => judge(a, label, name));
  const count = s => seats.filter(x => x.state === s).length;
  return { seats, ok: count('ok'), no: count('no'), ask: count('ask'), look: count('look') };
}
// 처음 고른 과자를 못 받는 자리마다 대신 놓을 과자를 찾는다. 되도록 적은 가짓수로.
export function fillEmpty(room, first, snacks) {
  let left = room.map((a, i) => i).filter(i => ['no', 'ask'].includes(judge(room[i], first.label, first.name).state));
  const picks = [];
  while (left.length) {
    let best = null;
    for (const s of snacks) {
      if (s.name === first.name) continue;
      const got = left.filter(i => judge(room[i], s.label, s.name).state === 'look');
      if (got.length && (!best || got.length > best.got.length)) best = { snack: s, got };
    }
    if (!best) break;
    picks.push(best);
    left = left.filter(i => !best.got.includes(i));
  }
  return { picks, left };
}
// 저장해 둔 체크를 꺼낼 때 쓴다. 모르는 이름은 버리고, 한 달이 지났으면 새 봉지일 수 있어 다시 보게 한다.
export const KEEP_DAYS = 30;
export function readLabel(v, today = new Date()) {
  if (!v || !Array.isArray(v.contains) || !(v.facility === null || Array.isArray(v.facility))) return null;
  const age = Math.floor((today - new Date(v.on + 'T00:00')) / 864e5);
  if (!(age >= -1 && age <= KEEP_DAYS)) return null;
  const known = l => l.filter(a => ALLERGENS.includes(a));
  // 저장된 이름 가운데 모르는 것이 있으면 빠뜨린 채 괜찮다고 할 수 있으니 통째로 다시 체크하게 한다
  if (known(v.contains).length !== v.contains.length || (v.facility && known(v.facility).length !== v.facility.length)) return null;
  return { status: 'confirmed', contains: v.contains, facility: v.facility, on: v.on };
}

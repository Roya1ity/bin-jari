// 한 아이와 한 과자를 견준다. 표시를 다 보지 못했으면 괜찮다고 하지 않는다.
export const ALLERGENS = ['알류','우유','밀','대두','땅콩','호두','잣','메밀','새우','게','오징어','조개류','고등어','돼지고기','쇠고기','닭고기','복숭아','토마토','아황산류'];
// 표시 의무 19가지 밖(아몬드 · 캐슈넛 · 참깨 등). 포장에 안 적힐 수 있어 늘 직접 보게 한다.
export const OTHER = '그 밖';
export function judge(allergies, label) {
  if (!allergies.length) return { state: 'ok', why: [] };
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
export function seatAll(room, label) {
  const seats = room.map(a => judge(a, label));
  const count = s => seats.filter(x => x.state === s).length;
  return { seats, ok: count('ok'), no: count('no'), ask: count('ask'), look: count('look') };
}
// 처음 고른 과자를 못 받는 자리마다 대신 놓을 과자를 찾는다. 되도록 적은 가짓수로.
export function fillEmpty(room, first, snacks) {
  let left = room.map((a, i) => i).filter(i => judge(room[i], first.label).state !== 'ok' && judge(room[i], first.label).state !== 'look');
  const picks = [];
  while (left.length) {
    let best = null;
    for (const s of snacks) {
      if (s.name === first.name) continue;
      const got = left.filter(i => judge(room[i], s.label).state === 'look');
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

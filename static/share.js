// 우리 반을 주소 하나로 보낸다. 받은 사람은 가입 없이 같은 반에 과자를 돌려 보고, 모르는 자리를 고쳐 되돌려 보낸다.
// 자리 번호와 알레르기만 담는다. # 뒤는 서버로 가지 않으므로 이 사이트도 볼 수 없다.
import { ALLERGENS, OTHER, inName, readLabel } from './judge.js';
const CODE = [...ALLERGENS, OTHER];
const pack = l => l.map(a => CODE.indexOf(a)).join('.');
const unpack = s => s ? s.split('.').map(n => /^\d+$/.test(n) ? CODE[n] : undefined) : [];
export function toLink(base, room, snack, label) {
  const p = new URLSearchParams({ b: [room.length, ...room.flatMap((a, i) => a.length ? [`${i + 1}.${pack(a)}`] : [])].join('_'), s: snack });
  if (label) { p.set('d', label.on); p.set('c', pack(label.contains)); if (label.facility) p.set('f', pack(label.facility)); }
  return `${base}#${p}`;
}
// 조금이라도 이상한 주소는 통째로 버린다. 일부만 읽으면 알레르기가 있는 자리를 빠뜨린다.
export function fromLink(hash, today = new Date()) {
  const p = new URLSearchParams(String(hash).replace(/^#/, '')); if (!p.has('b')) return null;
  const [size, ...seats] = p.get('b').split('_'); if (!/^\d{1,2}$/.test(size) || +size < 1 || +size > 35) return null;
  const room = Array.from({ length: +size }, () => []);
  for (const s of seats) {
    const [n, ...rest] = s.split('.'), list = unpack(rest.join('.'));
    if (!/^\d{1,2}$/.test(n) || !room[n - 1] || room[n - 1].length || !list.length || list.some(a => !a) || new Set(list).size !== list.length) return null;
    room[n - 1] = list;
  }
  let label = null;
  if (p.has('d')) { const c = unpack(p.get('c')), f = p.has('f') ? unpack(p.get('f')) : null; if ([...c, ...(f || [])].some(a => !a)) return null; label = readLabel({ contains: c, facility: f, on: p.get('d') }, today); }
  return { room, snack: (p.get('s') || '').slice(0, 60), label };
}
const ga = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가';
const md = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
// 선생님께 보내는 글. 확인한 것과 못 한 것을 나눠 적는다.
export function letter(room, picks, link) {
  const lines = ['안녕하세요. 반 간식으로 준비하려는 과자의 알레르기 표시를 보내 드립니다.'];
  for (const s of picks) lines.push(s.label?.status === 'confirmed' ? `- ${s.name}: ${s.label.contains.join(', ') || '표시된 것 없음'} 들어 있음${s.label.facility?.length ? `, ${s.label.facility.join(', ')} 섞일 수 있음` : s.label.facility === null ? ', 섞일 수 있는 것은 확인 못 함' : ''} (${md(s.label.on)} 포장 뒷면에서 확인)` : `- ${s.name}: ${inName(s.name).length ? `이름에 ${inName(s.name).join(', ')}${ga(inName(s.name).at(-1))} 적혀 있음, ` : ''}나머지는 포장 확인 전`);
  const al = [...new Set(room.flat())].map(a => a === OTHER ? '표시 의무가 없는 재료(견과류 등)' : a);
  if (al.length) lines.push(`${al.join(', ')} 알레르기가 있는 아이가 있다고 알고 있습니다. 이 과자를 먹어도 되는지, 다른 것을 준비할지 보호자께 확인 부탁드립니다.`);
  lines.push('제가 모르는 알레르기가 있으면 아래 주소에서 그 자리를 눌러 적은 뒤 되돌려 보내 주세요. 이름은 들어 있지 않습니다.', link);
  return lines.join('\n');
}

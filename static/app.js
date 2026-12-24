import { ALLERGENS, OTHER, judge, seatAll, fillEmpty, readLabel } from './judge.js';
const $ = id => document.getElementById(id);
const { snacks, sets } = JSON.parse($('data').textContent);
const KEY = 'binjari-room', BACK = 'binjari-back';
// 처음 온 사람이 써 보는 가짜 과자. 진짜 과자를 하나라도 체크하면 목록에서 사라진다.
const DEMO = { name: '연습용 과자', demo: true, calls: [], label: { status: 'confirmed', contains: ['밀', '우유', '대두'], facility: ['땅콩'] } };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const sample = () => { const r = Array.from({ length: 20 }, () => []); r[6] = ['우유']; r[13] = ['알류']; r[16] = ['땅콩', '호두']; return r; };
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length && v.every(Array.isArray)) return v.slice(0, 35).map(a => a.filter(x => x === OTHER || ALLERGENS.includes(x))); } catch {} return null; };
let saved = load(), room = saved || sample(), setId = sets[0].id, others = [], editing = 0, all = false;
const wanted = new URLSearchParams(location.search).get('snack');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let backs = {}; try { backs = JSON.parse(localStorage.getItem(BACK)) || {}; } catch {}
for (const s of snacks) s.label = Object.hasOwn(backs, s.name) ? readLabel(backs[s.name]) : null;
const confirmed = () => snacks.filter(s => s.label);
let current = snacks.find(s => s.name === wanted) || confirmed()[0] || DEMO;
const an = a => ({ 알류: '알류(달걀)', 조개류: '조개류(굴 · 전복 · 홍합)', [OTHER]: '그 밖(아몬드 · 캐슈넛 · 참깨 등)' })[a] || a;
const save = () => { saved = room; try { localStorage.setItem(KEY, JSON.stringify(room)); } catch { $('roomnote').textContent = '이 브라우저는 저장을 막아 두어서 창을 닫으면 지워집니다.'; } };
const saveBack = (s, label) => { s.label = label; if (label) backs[s.name] = { contains: label.contains, facility: label.facility, on: label.on }; else delete backs[s.name]; try { localStorage.setItem(BACK, JSON.stringify(backs)); } catch {} };
const color = s => { let h = 7; for (const c of s.name) h = (h * 31 + c.codePointAt(0)) % 997; return ['#7a3b2e', '#2f5d8a', '#b8860b', '#3f6b45', '#8a3a5a', '#4a4a4a'][h % 6]; };
const pack = s => { const p = el('i', { className: 'pack', ariaHidden: 'true' }); p.style.setProperty('--c', color(s)); return p; };
const places = () => room.map(a => { for (const s of [current, ...others]) { const j = judge(a, s.label); if (j.state === 'ok' || j.state === 'look') return { snack: s, ...j }; } return { snack: null, ...judge(a, current.label) }; });

function drawDesks(drop) {
  $('size').textContent = `${room.length}명`;
  $('desks').replaceChildren(...places().map((p, i) => {
    const a = room[i], word = p.state === 'look' ? `${p.snack.name}, 표시에 없음, 포장 보고 주기` : p.snack ? (p.snack === current ? '받음' : `${p.snack.name} 받음`) : p.state === 'no' ? '못 먹음' : '포장 확인';
    const b = el('button', { type: 'button', className: `desk ${p.state}${drop ? ' drop' : ''}`, ariaLabel: `${i + 1}번 자리, ${a.length ? a.join(', ') + ' 알레르기' : '알레르기 없음'}, ${word}` });
    b.style.setProperty('--i', i);
    b.append(p.snack ? pack(p.snack) : el('i', { className: 'gap', textContent: p.state === 'no' ? '' : '?' }), el('span', { textContent: a.length ? a[0] + (a.length > 1 ? ` +${a.length - 1}` : '') : i + 1 }));
    b.onclick = () => openKid(i);
    return el('li', {}, b);
  }));
}
const why = (r, i) => r.reason === 'contains' ? `${r.why.join(', ')} 들어 있음` : r.reason === 'facility' ? `${r.why.join(', ')} 섞일 수 있음` : r.reason === 'other' ? '표시 의무가 없는 재료라 포장의 원재료를 직접 봐야 함' : r.state === 'look' ? '체크한 표시에 없음 · 포장 보고 주기' : r.reason === 'nofacility' ? '들어 있다는 표시는 없음 · 섞일 수 있는지는 모름' : '포장을 아직 체크하지 않음';

const md = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
function drawResult() {
  const r = seatAll(room, current.label), box = $('result'), kids = room.filter(a => a.length).length;
  const head = !current.label && r.ask ? `${r.ask}명은 포장을 봐야 압니다` : r.no || r.ask ? [r.no && `${r.no}명이 못 먹습니다`, r.ask && `${r.ask}명은 확인이 필요합니다`].filter(Boolean).join(', ') : kids ? '체크한 표시에는 걸리는 것이 없습니다' : '알레르기를 넣은 자리가 없습니다';
  const rest = places().filter(p => !p.snack).length;
  $('board').textContent = others.length ? `${[current, ...others].map(s => s.name).join(', ')} · ${rest ? `${rest}명이 아직 비어 있습니다` : '빈자리가 없습니다'}` : `${current.name} · ${head}`;
  const list = el('ul', { className: 'why' }, ...r.seats.flatMap((s, i) => s.state === 'ok' ? [] : [el('li', { className: s.state }, el('b', { textContent: `${i + 1}번` }), el('span', { textContent: why(s) }))]));
  const src = current.label && !current.demo ? el('dl', { className: 'label' }, ...[['들어 있음', current.label.contains.join(', ') || '적힌 것 없음'], ['섞일 수 있음', current.label.facility === null ? '문구를 못 찾음' : current.label.facility.join(', ') || '적힌 것 없음'], ['체크한 날', md(current.label.on)]].map(([t, d]) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d })))) : '';
  const gen = current.link ? el('p', { className: 'small' }, el('a', { href: current.link, textContent: `GenRank.com에서 ${current.name} 보기` })) : '';
  const act = el('div', { className: 'act' });
  if (r.no + r.ask) {
    const f = fillEmpty(room, current, confirmed());
    if (others.length) act.append(el('p', {}, `대신 놓은 과자: ${others.map(s => s.name).join(', ')}. 체크한 표시에 그 알레르기가 없는 과자입니다. 괜찮다는 뜻은 아니니 포장 뒷면을 보고 보호자에게 물어본 뒤 주세요.`), btn('빼기', () => { others = []; draw(); }));
    else if (f.picks.length) act.append(btn(`대신 살펴볼 과자: ${f.picks.map(p => p.snack.name).join(', ')}`, () => { others = f.picks.map(p => p.snack); draw(true); }, true));
    if (f.left.length && current.label && !current.demo) act.append(el('p', { className: 'warn', textContent: `${f.left.map(i => i + 1 + '번').join(', ')} 자리에 놓을 과자가 아직 없습니다. 다른 과자도 포장을 보고 체크하면 여기서 찾아 드립니다.` }));
  }
  if (current.demo) { box.replaceChildren(el('h2', { textContent: head }), list, el('p', { className: 'small', textContent: '실제 제품이 아닌 연습용입니다. 위에서 가져온 과자를 고르고 포장 뒷면을 체크하세요.' })); return; }
  act.append(btn('선생님께 보낼 글 복사', copy));
  const when = el('input', { type: 'date', id: 'when', ariaLabel: '나눠 주는 날' });
  act.append(el('div', { className: 'remind' }, el('label', { htmlFor: 'when', textContent: '나눠 주는 날' }), when, btn('전날 저녁 알림 받기', () => remind(when.value))));
  box.replaceChildren(el('h2', { textContent: head }), list, act, src, gen);
}
const btn = (t, f, main) => el('button', { type: 'button', textContent: t, className: main ? 'main' : '', onclick: f });

function remind(v) {
  if (!v) { $('when').focus(); return; }
  const d = new Date(v + 'T00:00'); d.setDate(d.getDate() - 1);
  const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const names = [current, ...others].map(s => s.name).join('\\, ');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//binjari//ko', 'BEGIN:VEVENT', `UID:${day}-${Date.now()}@binjari`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T200000`, `DTEND:${day}T201000`, `SUMMARY:${names} 포장 뒷면 보기`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:알레르기 표시 확인', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: '간식-포장-확인.ics' }); a.click(); URL.revokeObjectURL(a.href);
}
async function copy(e) {
  const lines = [`안녕하세요. 반 간식으로 준비하려는 과자의 알레르기 표시를 보내 드립니다.`];
  for (const s of [current, ...others]) lines.push(s.label?.status === 'confirmed' ? `- ${s.name}: ${s.label.contains.join(', ') || '표시된 것 없음'} 들어 있음${s.label.facility?.length ? `, ${s.label.facility.join(', ')} 섞일 수 있음` : s.label.facility === null ? ', 섞일 수 있는 것은 확인 못 함' : ''} (${md(s.label.on)} 포장 뒷면에서 확인)` : `- ${s.name}: 포장 확인 전`);
  const al = [...new Set(room.flat())].map(a => a === OTHER ? '표시 의무가 없는 재료(견과류 등)' : a);
  if (al.length) lines.push(`${al.join(', ')} 알레르기가 있는 아이가 있다고 알고 있습니다. 이 과자를 먹어도 되는지, 다른 것을 준비할지 보호자께 확인 부탁드립니다.`);
  lines.push('제가 모르는 알레르기가 있는 아이가 있으면 알려 주세요.');
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); e.target.textContent = '복사했습니다'; }
  catch { e.target.replaceWith(el('textarea', { value: text, rows: 7, ariaLabel: '선생님께 보낼 글' })); }
}
function drawPicks() {
  const set = sets.find(s => s.id === setId);
  $('sets').replaceChildren(...sets.map(s => { const b = btn(s.label, () => { setId = s.id; drawPicks(); }); b.ariaPressed = String(s.id === setId); return b; }));
  $('asked').replaceChildren(el('a', { href: set.url, textContent: `「${set.question}」` }), ` · ${set.day} 측정`);
  const calls = s => s.calls.filter(c => c.set === setId).length;
  const mine = [...(confirmed().length ? [] : [DEMO]), ...snacks.filter(s => calls(s))].map(s => { const r = seatAll(room, s.label); return { s, r, empty: r.no + r.ask, known: !!s.label }; })
    .sort((a, b) => b.known - a.known || a.r.no - b.r.no || a.empty - b.empty || calls(b.s) - calls(a.s));
  const shown = all ? mine : mine.slice(0, 8);
  if (!shown.some(x => x.s === current)) { const c = mine.find(x => x.s === current); if (c) shown.splice(-1, 1, c); }
  $('snacks').replaceChildren(...shown.map(({ s, r, known }) => {
    const b = el('button', { type: 'button', className: 'snack', ariaPressed: String(s === current) }, pack(s), el('b', { textContent: s.name }), el('span', { textContent: s.demo ? '실제 제품 아님' : known ? `못 먹음 ${r.no} · 확인 ${r.ask}` : `AI ${calls(s)}곳이 부름` }));
    b.onclick = () => { current = s; others = []; draw(true); if ($('board').getBoundingClientRect().top < 0) $('board').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    return b;
  }), ...(mine.length > 8 ? [btn(all ? '줄이기' : `나머지 ${mine.length - 8}개 보기`, () => { all = !all; drawPicks(); })] : []));
}
function openKid(i) {
  editing = i; $('kidtitle').textContent = `${i + 1}번 자리의 알레르기`;
  $('allergens').replaceChildren(...[...ALLERGENS, OTHER].map(a => el('label', {}, el('input', { type: 'checkbox', value: a, checked: room[i].includes(a) }), el('span', { textContent: an(a) }))));
  $('kid').returnValue = ''; $('kid').showModal();
}
$('kid').onclose = () => {
  const v = $('kid').returnValue; if (!v) return;
  room[editing] = v === 'clear' ? [] : [...$('allergens').querySelectorAll('input:checked')].map(x => x.value);
  others = []; save(); draw(); $('desks').children[editing]?.firstChild.focus();
};
// 포장 뒷면을 두 번에 나눠 본다: 「○○ 함유」, 그다음 「같은 시설에서 제조」
let step = 1, has = new Set(), near = new Set();
function openBack() {
  if (current.demo) { $('sets').scrollIntoView({ block: 'center' }); $('snacks').querySelectorAll('.snack')[1]?.focus(); return; }
  step = 1; has = new Set(current.label?.contains); near = new Set(current.label?.facility || []);
  drawBack(); $('back').showModal();
}
function drawBack() {
  const set = step === 1 ? has : near, ours = new Set(room.flat());
  $('backtitle').textContent = `${current.name} 포장 뒷면 ${step}/2`;
  $('backhelp').textContent = step === 1 ? '「○○ 함유」라고 적힌 것을 모두 누르세요. 보통 원재료명 옆이나 아래의 네모 칸에 있습니다.' : '「○○를 사용한 제품과 같은 시설에서 제조」라고 적힌 것을 모두 누르세요.';
  const chips = l => el('div', { className: 'allergens' }, ...l.map(a => { const c = el('input', { type: 'checkbox', value: a, checked: set.has(a) }); c.onchange = () => { c.checked ? set.add(a) : set.delete(a); next.textContent = word(); }; return el('label', {}, c, el('span', { textContent: an(a) })); }));
  const list = ALLERGENS.filter(a => step === 1 || !has.has(a)), first = list.filter(a => ours.has(a)), rest = list.filter(a => !ours.has(a));
  $('backlist').replaceChildren(...(first.length ? [el('h3', { textContent: '우리 반에 있는 알레르기' }), chips(first), el('h3', { textContent: '나머지' })] : []), chips(rest));
  const word = () => `${set.size ? `${set.size}개 적혀 있음` : '하나도 안 적혀 있음'} · ${step === 1 ? '다음' : '저장'}`;
  const next = btn(word(), () => { if (step === 1) { step = 2; for (const a of has) near.delete(a); drawBack(); } else done([...near]); }, true);
  $('backrow').replaceChildren(next, ...(step === 1 ? [btn('닫기', () => $('back').close())] : [btn('이 문구를 못 찾겠어요', () => done(null)), btn('이전', () => { step = 1; drawBack(); })]));
  $('back').scrollTop = 0;
}
function done(facility) {
  saveBack(current, { status: 'confirmed', contains: ALLERGENS.filter(a => has.has(a)), facility: facility && ALLERGENS.filter(a => facility.includes(a)), on: today() });
  others = []; $('back').close(); draw(true); $('check').focus();
}
$('check').onclick = openBack;
$('more').onclick = () => { if (room.length < 35) { room.push([]); save(); draw(); } };
$('less').onclick = () => { if (room.length > 1 && !room.at(-1).length) { room.pop(); save(); draw(); } else if (room.length > 1) $('roomnote').textContent = '마지막 자리에 알레르기가 있어 빼지 않았습니다. 먼저 지워 주세요.'; };
function draw(drop) {
  if (saved) $('roomnote').textContent = '이 기기에 저장된 우리 반입니다. 책상을 눌러 바꾸세요.';
  $('check').classList.toggle('main', !current.label);
  $('check').textContent = current.demo ? '내가 산 과자 고르기' : current.label ? '포장 다시 체크하기' : '포장 뒷면 보고 체크하기';
  drawPicks(); drawDesks(drop); drawResult();
}
draw(true);

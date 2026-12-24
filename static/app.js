import { ALLERGENS, OTHER, inName, judge, seatAll, fillEmpty, readLabel } from './judge.js';
const $ = id => document.getElementById(id);
const hero = { ...JSON.parse($('hero').textContent), label: null };
let snacks = [hero], sets = [], info = null;
const KEY = 'binjari-room', BACK = 'binjari-back', PLAN = 'binjari-plan';
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const sample = () => { const r = Array.from({ length: 20 }, () => []); r[6] = ['우유']; r[13] = ['알류']; r[16] = ['땅콩', '호두']; return r; };
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length && v.every(Array.isArray)) return v.slice(0, 35).map(a => a.filter(x => x === OTHER || ALLERGENS.includes(x))); } catch {} return null; };
let saved = load(), room = saved || sample(), setId = '', others = [], editing = 0, all = false;
const wanted = new URLSearchParams(location.search).get('snack');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let backs = {}; try { backs = JSON.parse(localStorage.getItem(BACK)) || {}; } catch {}
const withBack = s => { s.label = Object.hasOwn(backs, s.name) ? readLabel(backs[s.name]) : null; return s; };
withBack(hero);
let plan = null; try { plan = JSON.parse(localStorage.getItem(PLAN)); } catch {}
if (!plan || typeof plan.snack !== 'string') plan = null;
const savePlan = p => { plan = { ...plan, ...p }; try { localStorage.setItem(PLAN, JSON.stringify(plan)); } catch {} };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const jd = (s, a) => judge(a, s.label, s.name);
const confirmed = () => snacks.filter(s => s.label);
let current = hero, passed = false, run = 0;
const an = a => ({ 알류: '알류(달걀)', 조개류: '조개류(굴 · 전복 · 홍합)', [OTHER]: '그 밖(아몬드 · 캐슈넛 · 참깨 등)' })[a] || a;
const save = () => { saved = room; try { localStorage.setItem(KEY, JSON.stringify(room)); } catch { $('roomnote').textContent = '이 브라우저는 저장을 막아 두어서 창을 닫으면 지워집니다.'; } };
const saveBack = (s, label) => { s.label = label; if (label) backs[s.name] = { contains: label.contains, facility: label.facility, on: label.on }; else delete backs[s.name]; try { localStorage.setItem(BACK, JSON.stringify(backs)); } catch {} };
const color = s => { let h = 7; for (const c of s.name) h = (h * 31 + c.codePointAt(0)) % 997; return ['#7a3b2e', '#2f5d8a', '#b8860b', '#3f6b45', '#8a3a5a', '#4a4a4a'][h % 6]; };
const pack = s => { const p = el('i', { className: 'pack', ariaHidden: 'true' }); p.style.setProperty('--c', color(s)); return p; };
const places = () => room.map(a => { for (const s of [current, ...others]) { const j = jd(s, a); if (j.state === 'ok' || j.state === 'look') return { snack: s, ...j }; } return { snack: null, ...jd(current, a) }; });

function desk(i, p) {
  const a = room[i], word = !p ? '아직 안 돌림' : p.state === 'look' ? `${p.snack.name}, 표시에 없음, 포장 보고 주기` : p.snack ? (p.snack === current ? '받음' : `${p.snack.name} 받음`) : p.state === 'no' ? '못 먹음' : '포장 확인';
  const b = el('button', { type: 'button', className: `desk ${p ? p.state : 'wait'}`, ariaLabel: `${i + 1}번 자리, ${a.length ? a.join(', ') + ' 알레르기' : '알레르기 없음'}, ${word}` });
  b.append(p?.snack ? pack(p.snack) : el('i', { className: 'gap', textContent: !p ? '' : p.state === 'no' ? '못 먹음' : '?' }), el('span', { textContent: a.length ? a[0] + (a.length > 1 ? ` +${a.length - 1}` : '') : i + 1 }));
  b.onclick = () => openKid(i);
  return el('li', {}, b);
}
function drawDesks() {
  const all = passed ? places() : [];
  $('size').textContent = `${room.length}명`;
  $('desks').replaceChildren(...room.map((_, i) => desk(i, all[i])));
}
// 과자가 1번 책상부터 넘어간다. 못 먹거나 모르는 자리에서 멈췄다가, 그 자리를 비우고 다음으로 간다.
const nap = ms => new Promise(r => setTimeout(r, ms));
async function pass() {
  const me = ++run, all = places(), floor = $('desks').parentElement;
  floor.querySelector('.fly')?.remove();
  if (calm()) { passed = true; draw(); return; }
  passed = false; draw(); $('pass').textContent = '건너뛰기'; $('board').textContent = `${current.name} 돌리는 중`;
  const fly = pack(current); fly.classList.add('fly'); floor.append(fly);
  const stops = all.filter(p => !p.snack).length, rest = Math.min(1100, 5000 / (stops || 1)), step = Math.min(110, 2600 / room.length);
  for (const [i, p] of all.entries()) {
    const d = $('desks').children[i], f = floor.getBoundingClientRect(), r = d.getBoundingClientRect();
    fly.style.transform = `translate(${r.left - f.left + r.width / 2 - fly.offsetWidth / 2}px,${r.top - f.top + 4}px)`;
    await nap(step); if (me !== run) return;
    d.replaceWith(desk(i, p));
    if (!p.snack) { $('board').textContent = `${i + 1}번에서 멈춤 · ${p.state === 'no' ? `${p.why.join(', ')} 못 먹음` : `${room[i].join(', ')} 포장을 봐야 앎`}`; $('desks').children[i].firstChild.classList.add('stop'); await nap(rest); if (me !== run) return; $('desks').children[i].firstChild.classList.remove('stop'); }
  }
  fly.remove(); passed = true; draw();
}
const halt = () => { run++; $('desks').parentElement.querySelector('.fly')?.remove(); };
$('pass').onclick = () => { if ($('desks').parentElement.querySelector('.fly')) { halt(); passed = true; draw(); } else pass(); };
const why = (r, i) => r.reason === 'name' ? `${r.why.join(', ')} · 과자 이름에 적혀 있음` : r.reason === 'contains' ? `${r.why.join(', ')} 들어 있음` : r.reason === 'facility' ? `${r.why.join(', ')} 섞일 수 있음` : r.reason === 'other' ? '표시 의무가 없는 재료라 포장의 원재료를 직접 봐야 함' : r.state === 'look' ? '체크한 표시에 없음 · 포장 보고 주기' : r.reason === 'nofacility' ? '들어 있다는 표시는 없음 · 섞일 수 있는지는 모름' : '포장을 아직 체크하지 않음';

const md = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
function drawResult() {
  const r = seatAll(room, current.label, current.name), box = $('result'), kids = room.filter(a => a.length).length;
  const head = !current.label && r.ask ? `${r.no ? `${r.no}명이 못 먹습니다, ` : ''}${r.ask}명은 포장을 봐야 압니다` : r.no || r.ask ? [r.no && `${r.no}명이 못 먹습니다`, r.ask && `${r.ask}명은 확인이 필요합니다`].filter(Boolean).join(', ') : kids ? '체크한 표시에는 걸리는 것이 없습니다' : '알레르기를 넣은 자리가 없습니다';
  box.hidden = !passed;
  if (!passed) { $('board').textContent = `${current.name} · ${room.length}명에게 돌리기 전`; return; }
  const rest = places().filter(p => !p.snack).length;
  $('board').textContent = others.length ? `${[current, ...others].map(s => s.name).join(', ')} · ${rest ? `${rest}명이 아직 비어 있습니다` : '빈자리가 없습니다'}` : `${current.name} · ${r.no || r.ask ? [r.no && `${r.no}명 못 먹음`, r.ask && `${r.ask}명 확인 필요`].filter(Boolean).join(' · ') : head}`;
  const list = el('ul', { className: 'why' }, ...r.seats.flatMap((s, i) => s.state === 'ok' ? [] : [el('li', { className: s.state }, el('b', { textContent: `${i + 1}번` }), el('span', { textContent: why(s) }))]));
  const src = current.label ? el('dl', { className: 'label' }, ...[['들어 있음', current.label.contains.join(', ') || '적힌 것 없음'], ['섞일 수 있음', current.label.facility === null ? '문구를 못 찾음' : current.label.facility.join(', ') || '적힌 것 없음'], ['체크한 날', md(current.label.on)]].map(([t, d]) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d })))) : '';
  const gen = current.link ? el('p', { className: 'small' }, `이 과자를 꺼낸 AI 답 ${current.total}편 중 알레르기를 말한 답 ${current.said}편. `, el('a', { href: current.link, textContent: `GenRank.com에서 ${current.name} 보기` })) : '';
  const act = el('div', { className: 'act' });
  if (r.no + r.ask) {
    const f = fillEmpty(room, current, confirmed());
    if (others.length) act.append(el('p', {}, `대신 놓은 과자: ${others.map(s => s.name).join(', ')}. 체크한 표시에 그 알레르기가 없는 과자입니다. 괜찮다는 뜻은 아니니 포장 뒷면을 보고 보호자에게 물어본 뒤 주세요.`), btn('빼기', () => { others = []; draw(); }));
    else if (f.picks.length) act.append(btn(`대신 살펴볼 과자: ${f.picks.map(p => p.snack.name).join(', ')}`, () => { others = f.picks.map(p => p.snack); draw(); }, true));
    if (f.left.length && current.label) act.append(el('p', { className: 'warn', textContent: `${f.left.map(i => i + 1 + '번').join(', ')} 자리에 놓을 과자가 아직 없습니다. 다른 과자도 포장을 보고 체크하면 여기서 찾아 드립니다.` }));
  }
  act.append(btn('선생님께 보낼 글 복사', copy));
  const when = el('input', { type: 'date', id: 'when', value: plan?.on >= today() ? plan.on : '', min: today() });
  act.append(el('div', { className: 'remind' }, el('label', { htmlFor: 'when', textContent: '나눠 주는 날' }), when, btn('전날 저녁 알림 받기', () => remind(when.value))));
  box.replaceChildren(el('h2', { textContent: head }), list, act, src, gen);
}
const btn = (t, f, main) => el('button', { type: 'button', textContent: t, className: main ? 'main' : '', onclick: f });

function remind(v) {
  if (!v) { $('when').focus(); return; }
  const d = new Date(v + 'T00:00'); d.setDate(d.getDate() - 1); savePlan({ on: v, snack: current.name });
  const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const names = [current, ...others].map(s => s.name).join('\\, ');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//binjari//ko', 'BEGIN:VEVENT', `UID:${day}-${Date.now()}@binjari`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T200000`, `DTEND:${day}T201000`, `SUMMARY:${names} 포장 뒷면 보기`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:알레르기 표시 확인', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: '간식-포장-확인.ics' }); a.click(); URL.revokeObjectURL(a.href);
}
async function copy(e) {
  const lines = [`안녕하세요. 반 간식으로 준비하려는 과자의 알레르기 표시를 보내 드립니다.`];
  for (const s of [current, ...others]) lines.push(s.label?.status === 'confirmed' ? `- ${s.name}: ${s.label.contains.join(', ') || '표시된 것 없음'} 들어 있음${s.label.facility?.length ? `, ${s.label.facility.join(', ')} 섞일 수 있음` : s.label.facility === null ? ', 섞일 수 있는 것은 확인 못 함' : ''} (${md(s.label.on)} 포장 뒷면에서 확인)` : `- ${s.name}: ${inName(s.name).length ? `이름에 ${inName(s.name).join(', ')}이(가) 적혀 있음, ` : ''}나머지는 포장 확인 전`);
  const al = [...new Set(room.flat())].map(a => a === OTHER ? '표시 의무가 없는 재료(견과류 등)' : a);
  if (al.length) lines.push(`${al.join(', ')} 알레르기가 있는 아이가 있다고 알고 있습니다. 이 과자를 먹어도 되는지, 다른 것을 준비할지 보호자께 확인 부탁드립니다.`);
  lines.push('제가 모르는 알레르기가 있는 아이가 있으면 알려 주세요.');
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); e.target.textContent = '복사했습니다'; }
  catch { e.target.replaceWith(el('textarea', { value: text, rows: 7, ariaLabel: '선생님께 보낼 글' })); }
}
const say = (text, retry) => $('snacks').replaceChildren(el('p', { className: 'state', role: 'status', textContent: text }), ...(retry ? [btn('다시 시도', loadData)] : []));
function drawPicks() {
  if (!info) return;
  const tabs = [{ id: 'new', label: '이번에 처음' }, ...sets], set = sets.find(s => s.id === setId);
  $('sets').replaceChildren(...tabs.map(s => { const b = btn(s.label, () => { setId = s.id; all = false; drawPicks(); }); b.ariaPressed = String(s.id === setId); return b; }));
  const late = Date.parse(today()) > Date.parse(info.next) + 3 * 864e5;
  if (set) $('asked').replaceChildren(el('a', { href: set.url, textContent: `「${set.question}」` }), ` · ${md(set.week)} 측정${set.ended ? '으로 끝난 질문' : ''}`);
  else $('asked').textContent = `지난 ${info.weeks - 1}주에는 없다가 ${md(info.week)} 측정에서 처음 나온 과자`;
  if (late) $('asked').append(`. ${md(info.next)} 뒤 자료를 아직 받지 못해 지난 자료를 보여 드립니다.`);
  const calls = s => s.calls.filter(c => !set || c.set === setId).length;
  const mine = snacks.filter(s => set ? calls(s) : s.fresh).map(s => { const r = seatAll(room, s.label, s.name); return { s, r, known: !!s.label }; })
    .sort((a, b) => b.known - a.known || (a.known ? a.r.no - b.r.no || a.r.ask - b.r.ask : 0) || calls(b.s) - calls(a.s));
  if (!mine.length) return say(set ? '이 질문의 답에는 과자 이름이 없었습니다. 다른 질문을 골라 주세요.' : `이번 측정에는 처음 나온 과자가 없습니다. 다음 측정은 ${md(info.next)}입니다.`);
  const shown = all ? mine : mine.slice(0, 6);
  if (!shown.some(x => x.s === current)) { const c = mine.find(x => x.s === current); if (c) shown.splice(-1, 1, c); }
  $('snacks').replaceChildren(...shown.map(({ s, r, known }) => {
    const b = el('button', { type: 'button', className: 'snack', ariaPressed: String(s === current) }, pack(s), el('b', { textContent: s.name }), el('span', { textContent: known ? `못 먹음 ${r.no} · 확인 ${r.ask}` : inName(s.name).length ? `이름에 ${inName(s.name).join(', ')}` : `답 ${s.total}편 중 알레르기 ${s.said}` }));
    b.onclick = () => { current = s; others = []; savePlan({ snack: s.name }); if ($('board').getBoundingClientRect().top < 0 || innerWidth <= 820) $('board').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); pass(); };
    return b;
  }), ...(mine.length > 6 ? [btn(all ? '줄이기' : `나머지 ${mine.length - 6}개 보기`, () => { all = !all; drawPicks(); })] : []));
}
// 과자 자료를 받는다. 늦으면 늦다고, 못 받으면 못 받았다고 알리고 그동안 반 자리는 그대로 쓸 수 있게 둔다.
const SLOW = '과자 자료를 받는 데 4초가 넘었습니다. 기다리는 동안 반 자리와 오징어땅콩은 그대로 쓸 수 있습니다.';
const FAIL = '과자 자료를 받지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요. 저장한 반은 그대로 있습니다.';
let asking = null;
async function loadData() {
  asking?.abort(); const ask = asking = new AbortController();
  say('과자 자료를 받고 있습니다.');
  const slow = setTimeout(() => say(SLOW, true), 4000), stop = setTimeout(() => ask.abort(), 15000);
  try {
    const r = await fetch('./data.json', { signal: ask.signal }); if (!r.ok) throw new Error(r.status);
    const d = await r.json(); if (ask !== asking) return;
    if (!Array.isArray(d.snacks) || !d.snacks.length) { say('이번 측정에는 과자 이름이 없습니다. 지난 측정은 GenRank.com에서 볼 수 있습니다.', true); return; }
    snacks = d.snacks.map(s => s.name === hero.name ? Object.assign(hero, s) : withBack(s)); sets = d.sets; info = d;
    setId = saved ? 'new' : sets[0].id;
    const name = wanted || plan?.snack, found = snacks.find(s => s.name === name);
    if (wanted && !found) $('roomnote').textContent = `「${wanted}」은 이번 목록에 없어 ${hero.name}으로 보여 드립니다.`;
    if (found && found !== current) { halt(); current = found; passed = !!saved && !wanted; draw(); } else drawPicks();
    if (saved) hello();
  } catch { if (ask === asking) say(FAIL, true); }
  finally { clearTimeout(slow); clearTimeout(stop); }
}
// 다시 온 사람에게는 저장한 반과 새로 나온 과자를 먼저 보여 준다
function hello() {
  const kids = room.filter(a => a.length).length, fresh = snacks.filter(s => s.fresh).length, on = plan?.on >= today() ? plan.on : null;
  const left = on ? Math.round((Date.parse(on) - Date.parse(today())) / 864e5) : 0;
  $('intro').className = 'intro again';
  $('intro').replaceChildren(el('h1', { textContent: `우리 반 ${room.length}명` }), el('div', { className: 'lead' },
    el('p', { textContent: on ? `${md(on)}에 ${current.name} 나눠 주기, ${left ? `${left}일 남음` : '오늘'}` : `알레르기가 있는 자리 ${kids}곳을 저장해 두었습니다.` }),
    btn(`${md(info.week)}에 처음 나온 과자 ${fresh}개 보기`, () => { setId = 'new'; drawPicks(); $('pick').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }),
    el('p', { className: 'small', textContent: `GenRank.com 다음 측정 ${md(info.next)}` })));
}
function openKid(i) {
  editing = i; $('kidtitle').textContent = `${i + 1}번 자리의 알레르기`;
  $('allergens').replaceChildren(...[...ALLERGENS, OTHER].map(a => el('label', {}, el('input', { type: 'checkbox', value: a, checked: room[i].includes(a) }), el('span', { textContent: an(a) }))));
  $('kid').returnValue = ''; $('kid').showModal();
}
$('kid').onclose = () => {
  const v = $('kid').returnValue; if (!v) return;
  room[editing] = v === 'clear' ? [] : [...$('allergens').querySelectorAll('input:checked')].map(x => x.value);
  others = []; halt(); save(); draw(); $('desks').children[editing]?.firstChild.focus();
};
// 포장 뒷면을 두 번에 나눠 본다: 「○○ 함유」, 그다음 「같은 시설에서 제조」
let step = 1, has = new Set(), near = new Set();
function openBack() {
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
  others = []; savePlan({ snack: current.name }); $('back').close(); $('board').scrollIntoView({ block: 'nearest' }); $('pass').focus({ preventScroll: true }); pass();
}
$('check').onclick = openBack;
$('more').onclick = () => { if (room.length < 35) { room.push([]); halt(); save(); draw(); } };
$('less').onclick = () => { if (room.length > 1 && !room.at(-1).length) { room.pop(); halt(); save(); draw(); } else if (room.length > 1) $('roomnote').textContent = '마지막 자리에 알레르기가 있어 빼지 않았습니다. 먼저 지워 주세요.'; };
function draw() {
  if (saved && !$('roomnote').textContent.startsWith('이 브라우저')) $('roomnote').textContent = '이 기기에 저장된 우리 반입니다. 책상을 눌러 바꾸세요.';
  $('pass').textContent = passed ? '다시 돌리기' : '과자 돌리기';
  $('pass').classList.toggle('main', !passed); $('check').classList.toggle('main', passed && !current.label);
  $('check').textContent = current.label ? '포장 다시 체크' : '포장 뒷면 체크';
  drawPicks(); drawDesks(); drawResult();
}
if (saved) passed = true;
draw(); loadData();

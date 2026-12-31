import { ALLERGENS, OTHER, inName, judge, seatAll, askRoom, fillEmpty, readLabel } from './judge.js';
import { load } from './load.js';
import { nextSteps, nowStep } from './next.js';
import { toLink, fromLink, letter } from './share.js';
import { TEXT, SAMPLE, SAMPLE_AT, parse, pending, listen } from './hear.js';
import { turns, unsay, wake, sound, crunch } from './answer.js';
import { COOKIE, BITE, munch } from './cookie.js';
const $ = id => document.getElementById(id);
const hero = { ...JSON.parse($('hero').textContent), label: null };
let snacks = [hero], sets = [], info = null;
const KEY = 'binjari-room', BACK = 'binjari-back', PLAN = 'binjari-plan';
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const sample = () => { const r = Array.from({ length: 20 }, () => []); r[6] = ['우유']; r[13] = ['새우']; r[16] = ['땅콩', '호두']; return r; };
const loadRoom = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length && v.every(Array.isArray)) return v.slice(0, 35).map(a => a.filter(x => x === OTHER || ALLERGENS.includes(x))); } catch {} return null; };
// 받은 주소로 열면 그 반을 보여 주고, 저장해 둔 내 반은 건드리지 않는다
let guest = fromLink(location.hash);
let saved = guest ? null : loadRoom(), room = guest?.room || saved || sample(), setId = '', others = [], editing = 0, all = false;
const wanted = guest?.snack || new URLSearchParams(location.search).get('snack');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let backs = {}; try { backs = JSON.parse(localStorage.getItem(BACK)) || {}; } catch {}
const withBack = s => { s.label = guest ? (s.name === guest.snack ? guest.label : null) : Object.hasOwn(backs, s.name) ? readLabel(backs[s.name]) : null; return s; };
withBack(hero);
let plan = null; try { plan = JSON.parse(localStorage.getItem(PLAN)); } catch {}
if (guest || !plan || typeof plan.snack !== 'string') plan = null;
const savePlan = p => { if (guest) return; plan = { ...plan, ...p }; try { localStorage.setItem(PLAN, JSON.stringify(plan)); } catch {} };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const jd = (s, a) => judge(a, s.label, s.name);
const confirmed = () => snacks.filter(s => s.label);
let current = hero, passed = false, run = 0;
// 안 될 때 화면을 누구나 볼 수 있게 한 주소: ?try=slow, ?try=fail, ?try=empty, ?try=mic. 첫 번만 그렇게 하고 [다시 시도]부터는 진짜로 받는다.
let trial = new URLSearchParams(location.search).get('try');
const TRY = { slow: async (u, o) => { await nap(8000); return fetch(u, o); }, fail: async () => { throw new Error('try'); }, empty: async () => ({ ok: true, json: async () => ({ snacks: [] }) }) };
const an = a => ({ 알류: '알류(달걀)', 조개류: '조개류(굴 · 전복 · 홍합)', [OTHER]: '그 밖(아몬드 · 캐슈넛 · 참깨 등)' })[a] || a;
// 고른 과자가 바뀌면 위 설명의 숫자와 링크도 그 과자 것으로 바꾼다
let greeted = false;
const nums = l => l.map(i => `${i + 1}번`).join(', ');
const warnOf = s => (info?.warn || {})[s.name] || (s === hero ? hero.warn : null);
// 이 과자를 권한 AI가 이름에 적힌 재료를 조심하라고 했는지. 이름에 재료가 없으면 알레르기를 말했는지만 적는다
const told = () => { const w = warnOf(current), n = current.name;
  return el('a', { className: 'told', href: '#named' }, ...(w ? [el('span', { textContent: `AI 답 ${w.total}편이 ${n}${ul(n)} 권했는데` }), el('b', { textContent: `${w.what.join(', ')}${ul(w.what.at(-1))} 조심하라는 답은 ${w.hit}편` }), el('span', { textContent: w.off ? `${w.off}편은 ${w.instead.join(', ')}${ul(w.instead.at(-1))} 조심하라고 했습니다` : 'AI가 한 말 보기' })]
    : [el('span', { textContent: `AI 답 ${current.total}편이 ${n}${ul(n)} 권했는데` }), el('b', { textContent: `알레르기를 말한 답은 ${current.said}편` }), el('span', { textContent: 'AI가 한 말 보기' })])); };
const drawLead = () => { if (greeted || !hero.span) return;
  if (passed) { const s = seatAll(room, current.label, current.name).seats, on = st => s.flatMap((x, i) => x.state === st ? [i] : []), no = on('no'), ask = on('ask'), look = on('look');
    const line = [no.length ? `${nums(no)}은 못 먹습니다.` : '', ask.length ? `${nums(ask)}은 포장을 봐야 압니다.` : '', look.length ? `${nums(look)}은 표시에 없지만 포장을 보고 주세요.` : ''].filter(Boolean).join(' ') || '알레르기를 적은 자리가 없습니다. 자리를 눌러 적어 보세요.';
    $('lead').replaceChildren(el('p', {}, el('b', { textContent: line })), told()); return; }
  $('lead').replaceChildren(el('p', {}, el('b', { textContent: guest ? '받은 반입니다. 돌려 보고, 모르는 자리가 있으면 눌러 적어 주세요.' : '먹는 자리는 바삭, 알레르기로 못 먹는 자리는 조용합니다.' }))); };
const save = () => { if (guest) return; saved = room; try { localStorage.setItem(KEY, JSON.stringify(room)); } catch { $('roomnote').textContent = '이 브라우저는 저장을 막아 두어서 창을 닫으면 지워집니다.'; } };
const saveBack = (s, label) => { s.label = label; if (guest) return; if (label) backs[s.name] = { contains: label.contains, facility: label.facility, on: label.on }; else delete backs[s.name]; try { localStorage.setItem(BACK, JSON.stringify(backs)); } catch {} };
const places = () => room.map(a => { for (const s of [current, ...others]) { const j = jd(s, a); if (j.state === 'ok' || j.state === 'look') return { snack: s, ...j }; } return { snack: null, ...jd(current, a) }; });

function desk(i, p) {
  const a = room[i], word = !p ? '아직 안 돌림' : p.state === 'look' ? `${p.snack.name}, 표시에 없음, 포장 보고 주기` : p.snack ? (p.snack === current ? '받음' : `${p.snack.name} 받음`) : p.state === 'no' ? '못 먹음' : '포장 확인';
  const b = el('button', { type: 'button', innerHTML: COOKIE, className: `desk ${p ? p.state : 'wait'}`, ariaLabel: `${i + 1}번 자리, ${a.length ? a.join(', ') + ' 알레르기' : '알레르기 없음'}, ${word}` });
  if (p?.snack && p.snack !== current) b.classList.add('other');
  b.append(el('span', { textContent: a.length ? a[0] + (a.length > 1 ? `+${a.length - 1}` : '') : i + 1 }), ...(p && !p.snack ? [el('b', { ariaHidden: 'true', textContent: p.state === 'no' ? '✕' : '?' })] : []));
  b.querySelector('.crumbs').setAttribute('transform', `rotate(${i * 67 % 360} 50 50)`); // 부스러기는 자리마다 다르게 흩어진다
  b.onclick = () => openKid(i);
  return el('li', {}, b);
}
function drawDesks() {
  if (ear) return;
  const all = passed ? places() : [];
  $('size').textContent = `${room.length}명`;
  $('desks').replaceChildren(...room.map((_, i) => desk(i, all[i])));
}
// 걸린 자리가 벌떡 일어나 대답한다. 자리는 읽는 동안 다시 그려지므로 말풍선은 따로 위에 얹는다.
let mute = false; try { mute = localStorage.getItem('binjari-mute') === '1'; } catch {}
let bubbles = [];
const hush = () => { for (const t of bubbles) clearTimeout(t); bubbles = []; document.querySelectorAll('.say').forEach(n => n.remove()); };
// 폰이 듣는 동안(quiet)에는 소리를 내지 않는다. 소리가 나가면 안드로이드 크롬이 그 뒤의 말을 못 듣는다(갤럭시 폴드에서 잼).
// 그때는 말풍선과 진동으로 알리고, 다 읽은 뒤 rollcall이 목소리로 한 번에 대답한다.
function answer(seats, quiet = false) {
  if (quiet && !mute) navigator.vibrate?.(seats.some(s => s.state === 'no') ? [80, 60, 80] : 80);
  for (const t of turns(seats)) bubbles.push(setTimeout(() => {
    const d = $('desks').children[t.i]; if (!d) return;
    const n = el('b', { className: `say ${t.state}`, ariaHidden: 'true', textContent: seats.find(x => x.i === t.i)?.text || t.text }); d.parentElement.parentElement.append(n);
    const max = $('desks').offsetWidth - n.offsetWidth; n.style.left = `${Math.max(0, Math.min(max, d.offsetLeft + (d.offsetWidth - n.offsetWidth) / 2))}px`; n.style.top = `${d.offsetTop - n.offsetHeight + 2}px`;
    d.firstChild.classList.add('stop'); if (!mute && !quiet) sound(t.clip, t.rate);
    bubbles.push(setTimeout(() => n.remove(), 1700));
  }, t.at));
}
const rollcall = label => { for (const t of turns(room.map((a, i) => ({ i, ...judge(a, label, current.name) })).filter(s => s.state === 'no' || s.reason === 'facility'))) bubbles.push(setTimeout(() => { if (!mute) sound(t.clip, t.rate); }, 300 + t.at)); };
$('mute').onclick = () => { mute = !mute; try { localStorage.setItem('binjari-mute', mute ? '1' : '0'); } catch {} drawMute(); };
const drawMute = () => { $('mute').textContent = mute ? '소리 켜기' : '소리 끄기'; };
// 먹는 자리가 여기저기서 바삭거리다 멎는다. 잠깐 조용해지고, 과자가 그대로 남은 자리가 한 명씩 대답한다.
const nap = ms => new Promise(r => setTimeout(r, ms));
let rolling = false;
async function pass() {
  const me = ++run, all = places(), floor = $('desks'), live = () => me === run; greeted = false;
  if (calm()) { passed = true; draw(); return; }
  passed = false; draw(); rolling = true; $('lead').parentElement.classList.add('ran', 'rolling'); $('pass').textContent = '건너뛰기';
  const order = munch(all.map((p, i) => ({ i, state: p.state }))); let ate = 0;
  $('board').replaceChildren(current.name, el('br'), order.length ? '바삭' : '조용합니다'); $('board').ariaLive = 'off'; // 세는 동안에는 화면 읽기가 숫자마다 끼어들지 않게 한다
  await Promise.all(order.map(async ({ i, at }, k) => {
    await nap(at);
    for (let n = 1; n <= 3; n++) { if (!live()) return; floor.children[i].firstChild.classList.add(`bite${n}`); if (!mute) crunch(i + n, n === 1 ? .9 : .5); await nap(BITE); }
    if (!live()) return; floor.children[i].replaceWith(desk(i, all[i])); $('board').lastChild.textContent = `바삭 ${++ate}`;
  }));
  if (!live()) return; $('board').ariaLive = 'polite';
  const quiet = all.flatMap((p, i) => p.snack ? [] : [i]);
  if (quiet.length) { await nap(900); if (!live()) return; }
  const rest = Math.min(1000, 4500 / (quiet.length || 1));
  for (const i of quiet) {
    const p = all[i]; floor.children[i].replaceWith(desk(i, p));
    $('board').replaceChildren(`${i + 1}번 ${p.why[0] || room[i][0]}`, el('br'), p.state === 'no' ? '못 먹습니다' : '포장을 봐야 압니다');
    answer([{ i, state: p.state }]); await nap(rest); if (!live()) return;
  }
  await worry(all, live); if (!live()) return;
  rolling = false; passed = true; draw();
}
// AI가 실제로 한 말을 띄운다. 엉뚱한 재료를 걱정하는 동안, 이름에 적힌 재료 때문에 못 먹는 자리가 다시 일어난다.
async function worry(all, live) {
  const w = warnOf(current), left = all.flatMap((p, i) => p.reason === 'name' ? [i] : []); if (!w?.quote || !left.length) return;
  hush(); $('board').replaceChildren(`${w.quote.ai}${/[가-힣]$/.test(w.quote.ai) && (w.quote.ai.charCodeAt(w.quote.ai.length - 1) - 0xac00) % 28 ? '은' : '는'}`, el('br'), `${w.instead[0]}${ul(w.instead[0])} 걱정합니다`);
  // 못 먹는 자리를 가리지 않게 제목 아래에 띄운다. 폰이 짧아도 이때는 보인다
  const box = $('lead'), n = el('p', { className: 'said' }, `「${w.quote.said}」`, el('small', { textContent: `${w.quote.ai}, ${md(w.quote.week)}. ${current.name}${ul(current.name)} 권하면서 한 말` })); box.replaceChildren(n); box.classList.add('talk');
  await nap(2600); if (live()) { answer(left.slice(0, 3).map(i => ({ i, state: 'no', text: '저는요?' }))); await nap(1800); }
  box.classList.remove('talk');
}
const halt = () => { run++; $('lead').classList.remove('talk'); $('board').ariaLive = 'polite'; rolling = false; hush(); if (ear) dropEar(true); };
$('pass').onclick = () => { if (rolling) { halt(); passed = true; draw(); } else { wake(); pass(); } };
const why = (r, i) => r.reason === 'name' ? `과자 이름에 ${r.why.join(', ')}${/[가-힣]$/.test(r.why.at(-1)) && (r.why.at(-1).charCodeAt(r.why.at(-1).length - 1) - 0xac00) % 28 ? '이' : '가'} 적혀 있음` : r.reason === 'contains' ? `${r.why.join(', ')} 들어 있음` : r.reason === 'facility' ? `${r.why.join(', ')} 섞일 수 있음` : r.reason === 'other' ? '표시 의무가 없는 재료라 포장의 원재료를 직접 봐야 함' : r.state === 'look' ? '체크한 표시에 없음, 포장 보고 주기' : r.reason === 'nofacility' ? '들어 있다는 표시는 없음, 섞일 수 있는지는 모름' : '포장을 아직 체크하지 않음';

const md = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
function drawResult() {
  const r = seatAll(room, current.label, current.name), box = $('result'), kids = room.filter(a => a.length).length;
  box.hidden = !passed; $('board').classList.toggle('long', [current, ...others].map(s => s.name).join(', ').length > 9);
  $('work').classList.toggle('solo', !passed);
  if (!passed) { $('lead').parentElement.classList.remove('ran'); $('board').replaceChildren(`${current.name}${ul(current.name)}`, el('br'), '반에 돌리면?'); return; }
  const rest = places().filter(p => !p.snack).length;
  $('board').replaceChildren(others.length ? `${[current, ...others].map(s => s.name).join(', ')}` : `${current.name} `, el('br'), others.length ? (rest ? `${rest}명이 아직 비어 있습니다` : '빈자리가 없습니다') : r.no + r.ask ? `${r.no + r.ask + r.look}명이 조용합니다` : kids ? '표시에는 없습니다' : '모두 바삭');
  const list = el('ul', { className: 'why' }, ...r.seats.flatMap((s, i) => s.state === 'ok' ? [] : [el('li', { className: s.state }, el('b', { textContent: `${i + 1}번` }), el('span', { textContent: why(s) }))]));
  const src = current.label ? el('dl', { className: 'label' }, ...[['들어 있음', current.label.contains.join(', ') || '적힌 것 없음'], ['섞일 수 있음', current.label.facility === null ? '문구를 못 찾음' : current.label.facility.join(', ') || '적힌 것 없음'], ['체크한 날', md(current.label.on)]].map(([t, d]) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d })))) : '';
  const gen = current.link ? el('p', { className: 'small' }, ...(current === hero ? [] : [`이 과자를 꺼낸 AI 답 ${current.total}편 중 ${current.said}편만 알레르기를 말했습니다. `]), el('a', { href: current.link, textContent: `GenRank.com에서 ${current.name} 보기` })) : '';
  // 결과 다음에 할 일을 차례로 적고, 지금 할 것 하나만 검은 단추로 둔다
  const act = el('ol', { className: 'next' }), swap = [];
  if (r.no + r.ask) {
    const f = fillEmpty(room, current, confirmed());
    if (others.length) swap.push(el('p', {}, `대신 놓은 과자: ${others.map(s => s.name).join(', ')}. 체크한 표시에 그 알레르기가 없는 과자입니다. 괜찮다는 뜻은 아니니 포장 뒷면을 보고 보호자에게 물어본 뒤 주세요.`), btn('빼기', () => { others = []; draw(); }));
    else if (f.picks.length) swap.push(btn(`대신 살펴볼 과자: ${f.picks.map(p => p.snack.name).join(', ')}`, () => { others = f.picks.map(p => p.snack); draw(); }));
    if (f.left.length && current.label) swap.push(el('p', { className: 'warn', textContent: `${f.left.map(i => i + 1 + '번').join(', ')} 자리에 놓을 과자가 아직 없습니다. 다른 과자도 포장을 보고 체크하면 여기서 찾아 드립니다.` }));
  }
  const when = el('input', { type: 'date', id: 'when', value: plan?.on >= today() ? plan.on : '', min: today() });
  // 단계마다 여기서 바로 누를 것
  const doing = {
    seats: () => [btn('자리 고르러 가기', () => $('board').scrollIntoView({ block: 'start' }))],
    back: () => current.label ? [] : [btn('포장 읽어 주기', () => $('read').click()), btn('사진 찍기', () => $('shot').click()), btn('눌러서 체크', () => openBack())],
    swap: () => [...swap, ...(others.length && !rest ? [] : [btn('다른 과자 고르기', () => { $('pick').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); $('sets').querySelector('button')?.focus({ preventScroll: true }); })])],
    send: () => [...(navigator.share ? [btn(guest ? '되돌려 보내기' : '선생님께 보내기', share)] : []), btn('글과 주소 복사', copy), ...(guest ? [btn('이 반을 내 휴대폰에 저장', keep)] : [])],
    again: () => [el('div', { className: 'remind' }, el('label', { htmlFor: 'when', textContent: '나눠 주는 날' }), when, btn('전날 저녁 알림 받기', () => remind(when.value)))],
  };
  const steps = nextSteps({ kids, stuck: r.no + r.ask, checked: current.label && md(current.label.on), filled: !!others.length && !rest, guest: !!guest, nextWeek: info && Date.parse(info.next) >= Date.parse(today()) ? md(info.next) : '' }), now = nowStep(steps);
  act.append(...steps.map(({ id, title, how, done }, i) => { const kidsOf = doing[id](); if (i === now) kidsOf.find(k => k.tagName === 'BUTTON')?.classList.add('main'); return el('li', { className: done ? 'done' : '' }, el('b', { textContent: `${i + 1}. ${title}${done ? ', 했음' : ''}` }), ...(how ? [el('p', { className: 'small', textContent: how })] : []), el('div', { className: 'act' }, ...kidsOf)); }));
  const o = info?.named ? askRoom(room, info.named, info.ais, info.total) : null;
  const heard = o?.hits ? el('p', {}, el('a', { href: '#ours', textContent: `AI 답 ${info.total}편 중 ${o.hits}편이 우리 반이 못 먹는 과자를 꺼냈습니다` })) : '';
  box.replaceChildren(el('h2', { textContent: current.label ? '체크한 결과' : '조용한 자리' }), list, room.length > kids ? el('p', { className: 'small', textContent: '알레르기를 적지 않은 자리는 먹는 것으로 셌습니다. 모르는 자리가 있으면 먼저 물어보세요.' }) : '', heard, el('h2', { textContent: '이제 할 일' }), act, src, gen);
}
const ul = w => { const c = w.codePointAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 ? (c % 28 ? '을' : '를') : '을(를)'; };
const btn = (t, f, main) => el('button', { type: 'button', textContent: t, className: main ? 'main' : '', onclick: f });

function remind(v) {
  if (!v) { $('when').focus(); return; }
  const d = new Date(v + 'T00:00'); d.setDate(d.getDate() - 1); savePlan({ on: v, snack: current.name });
  const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const names = [current, ...others].map(s => s.name).join('\\, ');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//binjari//ko', 'BEGIN:VEVENT', `UID:${day}-${Date.now()}@binjari`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T200000`, `DTEND:${day}T201000`, `SUMMARY:${names} 포장 뒷면 보기`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:알레르기 표시 확인', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: '간식-포장-확인.ics' }); a.click(); URL.revokeObjectURL(a.href);
}
const mail = () => letter(room, [current, ...others], toLink(location.origin + location.pathname, room, current.name, current.label));
// 받은 반을 내 휴대폰에 남긴다. 저장해 둔 반이 있으면 먼저 묻는다
function keep(e) {
  if (loadRoom() && e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = '저장해 둔 반이 지워집니다. 그래도 저장'; return; }
  const label = current.label; guest = null; history.replaceState(null, '', location.pathname); save();
  try { plan = JSON.parse(localStorage.getItem(PLAN)); } catch {} // 정해 둔 나눠 주는 날은 그대로 둔다
  if (label) saveBack(current, label); savePlan({ snack: current.name }); draw();
}
// 휴대폰에서는 보내기 창을 열어 카카오톡이나 문자로 바로 보낸다. 없는 기기에서는 복사만 나온다.
async function share() { try { await navigator.share({ text: mail() }); } catch (e) { if (e.name !== 'AbortError') copy({ target: [...document.querySelectorAll('.next button')].find(b => b.textContent === '글과 주소 복사') }); } }
async function copy(e) {
  const text = mail();
  try { await navigator.clipboard.writeText(text); e.target.textContent = '복사했습니다'; }
  catch { e.target.replaceWith(el('textarea', { value: text, rows: 7, ariaLabel: '선생님께 보낼 글' })); }
}
// 자리의 알레르기가 바뀔 때마다 GenRank.com 답 전부를 우리 반에 맞춰 다시 센다. 자료를 못 받았으면 첫 HTML의 보기 반 숫자를 감춘다.
function drawOurs() {
  if (!info?.named) { $('ours').hidden = !!saved; return; }
  const o = askRoom(room, info.named, info.ais, info.total); $('ours').hidden = false;
  $('ourtitle').replaceChildren(o.title[0], el('br'), o.title[1]); $('ourline').textContent = o.line; $('ournote').textContent = o.note;
  $('ourtable').hidden = !o.rows.length;
  $('ourrows').replaceChildren(...o.rows.map(r => el('tr', {}, el('th', { scope: 'row', textContent: r.ai }), ...[r.total, r.hit, r.said].map(n => el('td', { textContent: n })))));
  const link = (href, textContent) => el('a', { className: 'src', href, textContent });
  $('ourtop').replaceChildren(...(o.top.length ? ['많이 걸린 과자: ', ...o.top.flatMap((t, i) => [...(i ? [', '] : []), link(info.brands[t.name], `${t.name} ${t.n}편`)])] : []));
  $('ourlatest').previousElementSibling.hidden = !o.latest.length;
  $('ourlatest').replaceChildren(...o.latest.map(h => el('li', { className: 'call' }, link(info.asks[h.q].url, `「${info.asks[h.q].text}」`), el('span', { textContent: `${h.ai}, ${h.names.join(', ')}${ul(h.names.at(-1))} 꺼냄, ${h.said ? '알레르기를 말함' : '알레르기는 말하지 않음'}` }), el('span', { className: 'small', textContent: `${h.week.slice(0, 4)}년 ${md(h.week)} 측정` }))));
}
const say = (text, retry) => $('snacks').replaceChildren(el('p', { className: 'state', role: 'status', textContent: text }), ...(retry ? [btn('다시 시도', loadData)] : []));
function drawPicks() {
  if (!info) return;
  const tabs = [{ id: 'new', label: '처음 나옴' }, ...sets], set = sets.find(s => s.id === setId);
  $('sets').replaceChildren(...tabs.map(s => { const b = btn(s.label, () => { setId = s.id; all = false; drawPicks(); }); b.ariaPressed = String(s.id === setId); return b; }));
  const late = Date.parse(today()) > Date.parse(info.next) + 3 * 864e5;
  if (set) $('asked').replaceChildren(el('a', { href: set.url, textContent: `「${set.question}」` }), `, ${md(set.week)} 측정${set.ended ? '으로 끝난 질문' : ''}`);
  else $('asked').textContent = `지난 ${info.weeks - 1}주에는 없다가 ${md(info.week)} 측정에서 처음 나온 과자`;
  $('asked').append('. 오른쪽은 ' + info.weeks + '주 동안 이 과자가 나온 답과 그중 알레르기를 말한 답입니다.');
  if (late) $('asked').append(` ${md(info.next)} 뒤 자료를 아직 받지 못해 지난 자료를 보여 드립니다.`);
  const calls = s => s.calls.filter(c => !set || c.set === setId).length;
  const mine = snacks.filter(s => set ? calls(s) : s.fresh).map(s => { const r = seatAll(room, s.label, s.name); return { s, r, known: !!s.label }; })
    .sort((a, b) => b.known - a.known || (a.known ? a.r.no - b.r.no || a.r.ask - b.r.ask : 0) || calls(b.s) - calls(a.s));
  if (!mine.length) return say(set ? '이 질문의 답에는 과자 이름이 없었습니다. 다른 질문을 골라 주세요.' : `이번 측정에는 처음 나온 과자가 없습니다. 다음 측정은 ${md(info.next)}입니다.`);
  const shown = all ? mine : mine.slice(0, 6);
  if (!shown.some(x => x.s === current)) { const c = mine.find(x => x.s === current); if (c) shown.splice(-1, 1, c); }
  $('snacks').replaceChildren(...shown.map(({ s, r, known }) => {
    const b = el('button', { type: 'button', className: 'snack', ariaPressed: String(s === current) }, el('b', { textContent: s.name }), el('span', { textContent: known ? `못 먹음 ${r.no}, 확인 ${r.ask}` : inName(s.name).length ? `이름에 ${inName(s.name).join(', ')}` : `${s.total}편 중 ${s.said}편` }));
    b.onclick = () => { halt(); wake(); current = s; others = []; savePlan({ snack: s.name }); if ($('board').getBoundingClientRect().top < 0 || innerWidth < 960) $('board').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); pass(); };
    return b;
  }), ...(mine.length > 6 ? [btn(all ? '줄이기' : `나머지 ${mine.length - 6}개 보기`, () => { all = !all; drawPicks(); })] : []));
}
// 자료 받기는 load.js. 늦음, 실패, 빈 자료를 알리는 글도 거기 있다.
let asking = null;
async function loadData() {
  asking?.abort(); const ask = asking = new AbortController();
  const get = TRY[trial] || fetch; if (trial !== 'mic') trial = null;
  const d = await load('./data.json', (text, retry) => { if (ask === asking) say(text, retry); }, { ask, get });
  if (!d || ask !== asking) return;
  snacks = d.snacks.map(s => s.name === hero.name ? Object.assign(hero, s) : withBack(s)); sets = d.sets; info = d;
  setId = saved ? 'new' : sets[0].id;
  const name = wanted || plan?.snack, found = snacks.find(s => s.name === name);
  if (wanted && !found) $('roomnote').textContent = `「${wanted}」은 이번 목록에 없어 ${hero.name}으로 보여 드립니다.`;
  if (found && found !== current) { halt(); current = found; passed = !!saved && !wanted; draw(); } else if (ear) { drawPicks(); drawOurs(); } else draw();
  if (saved) hello();
}
// 다시 온 사람에게는 저장한 반과 새로 나온 과자를 먼저 보여 준다
function hello() {
  greeted = true;
  const kids = room.filter(a => a.length).length, fresh = snacks.filter(s => s.fresh).length, now = askRoom(room, (info.named || []).filter(a => a.week === info.week), info.ais || [], 0), on = plan?.on >= today() ? plan.on : null;
  const left = on ? Math.round((Date.parse(on) - Date.parse(today())) / 864e5) : 0;
  $('lead').replaceChildren(el('p', { textContent: on ? `${md(on)}에 ${current.name} 나눠 주기, ${left ? `${left}일 남았습니다` : '오늘입니다'}.` : `우리 반 ${room.length}명, 알레르기가 있는 자리 ${kids}곳을 저장해 두었습니다.` }),
    el('p', { className: 'small' }, el('a', { href: '#pick', textContent: `${md(info.week)}에 처음 나온 과자 ${fresh}개 보기` }), ...(now.hits ? [', ', el('a', { href: '#ours', textContent: `이번 답 ${now.hits}편이 우리 반이 못 먹는 과자를 꺼냄` })] : []), `, 다음 측정은 ${md(info.next)}`));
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
// 포장 뒷면을 소리 내어 읽으면 걸리는 자리가 하나씩 빈다. 다 읽으면 들은 것을 눌러 둔 채 포장 체크를 연다.
let ear = null;
function startEar(demo = false) {
  halt(); const mine = ear = { demo, text: '', off: new Set(), say: demo ? '보기 포장을 읽고 있습니다. 실제 과자의 표시가 아닙니다.' : TEXT.start };
  const onText = t => { if (ear !== mine) return; mine.text = unsay(t); mine.say = ''; drawEar(); };
  if (demo) play(mine, onText);
  else {
    const onFail = (t, got) => setTimeout(() => { if (ear === mine) miss(t, got); });
    if (trial === 'mic') { onFail(TEXT.none); return; }
    const onQuiet = t => { if (ear === mine) { mine.say = t; drawEar(); } };
    setTimeout(() => { if (!mine.text) onQuiet(TEXT.quiet); }, 7000); // 브라우저가 아무 신호도 안 줄 때가 있다(갤럭시 폴드에서 봄)
    const h = listen({ onText, onFail, onQuiet });
    if (!h) return;
    mine.stop = h.stop;
  }
  drawEar(); $('board').scrollIntoView({ block: 'nearest' });
}
// 마이크를 못 쓰면 까닭을 적은 포장 체크를 바로 연다. 그때까지 들은 것은 눌러 둔다.
function miss(text, got) { ear = null; draw(); openBack(got ? parse(got) : null, text); }
function endEar() {
  if (ear.demo) { const done = ear.done; dropEar(); if (done) startEar(); return; }
  const got = parse(unsay(ear.stop())); hush(); ear = null; draw(); rollcall({ status: 'confirmed', ...got });
  const missed = [...new Set(room.flat())].filter(a => a !== OTHER && !got.contains.includes(a) && !got.facility.includes(a));
  openBack(got, got.contains.length + got.facility.length ? TEXT.review + (missed.length ? ` 우리 반 알레르기 가운데 ${missed.join(', ')} 소리는 못 들었습니다. 포장에 있는지 꼭 보세요.` : '') : TEXT.nothing);
}
function dropEar(quiet) { hush(); const e = ear; ear = null; e.stop?.(); e.voice?.pause(); if (!quiet) draw(); }
// 보기는 미리 만든 음성을 틀고, 그 말이 나오는 때에 맞춰 글자를 보탠다. 소리가 막히거나 끊기면 시계로 이어 간다.
async function play(mine, onText) {
  const a = mine.voice = new Audio('read.mp3'); let sound = false, t0 = performance.now(), last = 0, seen = t0;
  try { sound = await Promise.race([a.play().then(() => true), nap(2500)]) === true; } catch {}
  if (!sound) a.pause();
  t0 = seen = performance.now();
  const clock = () => {
    const now = performance.now();
    if (sound && a.currentTime !== last) { last = a.currentTime; seen = now; }
    if (sound && now - seen > 1500) { sound = false; a.pause(); t0 = now - last * 1000; }
    return sound ? a.currentTime : (now - t0) / 1000;
  };
  let t = '';
  for (const [i, w] of SAMPLE.split(' ').entries()) { while (ear === mine && clock() < SAMPLE_AT[i]) await nap(50); if (ear !== mine) return a.pause(); t += ` ${w}`; onText(t.trim()); }
  await nap(700); if (ear === mine) { mine.done = true; drawEar(); }
}
const num = i => `${i + 1}번`;
function drawEar() {
  const { contains, facility } = parse(ear.text), open = pending(ear.text), label = { status: 'confirmed', contains, facility };
  // 이름만으로 이미 빨간 자리도 그 재료를 읽는 순간에 대답한다. 안 그러면 듣기만 하는 사람은 괜찮은 줄 안다.
  const heard = [...contains, ...facility], ready = p => p.reason === 'name' ? p.why.some(w => heard.includes(w)) : !p.why.every(w => open.includes(w));
  const seats = room.map(a => { const j = judge(a, label, ear.demo ? '' : current.name); return j.state === 'no' || j.reason === 'facility' ? { snack: null, ...j } : null; });
  $('size').textContent = `${room.length}명`; $('desks').replaceChildren(...seats.map((p, i) => desk(i, p)));
  const fresh = seats.flatMap((p, i) => p && !ear.off.has(i + p.state) && ready(p) ? [i] : []);
  for (const i of fresh) ear.off.add(i + seats[i].state);
  if (fresh.length && ear.text) answer(fresh.map(i => ({ i, state: seats[i].state })), !ear.demo);
  if (fresh.length && ear.text) ear.last = fresh; // 읽기 전부터 이름만으로 걸린 자리는 빨갛게만 두고 안내 글을 먼저 보여 준다
  const was = (ear.last || []).filter(i => seats[i]), hard = was.filter(i => seats[i].state === 'no'), l = hard.length ? hard : was, // 섞여 있으면 못 먹는 자리부터 말한다
    no = seats.filter(p => p?.state === 'no').length, ask = seats.filter(p => p?.state === 'ask').length;
  $('board').classList.remove('long');
  $('board').replaceChildren(...(ear.done ? [`${no}명 못 먹고`, el('br'), `${ask}명 확인`] : l.length ? [[...new Set(l.flatMap(i => seats[i].why))].join(', '), el('br'), `${l.map(num).join(', ')} ${seats[l[0]].state === 'no' ? '못 먹습니다' : '확인'}`] : ear.demo ? ['포장 뒷면을', el('br'), '읽고 있습니다'] : ['듣고 있습니다', el('br'), '읽어 주세요']));
  $('lead').hidden = true; $('heard').hidden = false; $('result').hidden = true; $('work').classList.add('solo');
  $('heard').classList.toggle('got', !!ear.text && !ear.say && !ear.demo); $('heardtext').textContent = ear.text ? `「${ear.text}」` : ear.say; $('heardnote').textContent = ear.demo ? '보기 포장입니다. 실제 과자의 표시가 아닙니다.' : ear.say && ear.text ? ear.say : TEXT.privacy;
  $('pass').hidden = $('check').hidden = $('shot').hidden = true; $('read').hidden = false; $('read').classList.add('main'); $('read').textContent = ear.demo ? (ear.done ? '내 포장으로 하기' : '그만 보기') : '다 읽었습니다'; $('demo').textContent = ear.done ? '처음으로' : '그만하기'; $('demo').hidden = ear.demo && !ear.done;
}
// 포장 뒷면을 두 번에 나눠 본다: 「○○ 함유」, 그다음 「같은 시설에서 제조」
let hasCut = false, notes = ['', ''], step = 1, has = new Set(), near = new Set();
function openBack(got, note = '', cut = null, small = '') {
  hasCut = !!cut; if (cut) { const c = el('canvas', { width: cut.w, height: cut.h }); c.getContext('2d').putImageData(new ImageData(cut.data, cut.w, cut.h), 0, 0); $('backcut').src = c.toDataURL('image/jpeg', .9); }
  step = 1; has = new Set(got ? got.contains : current.label?.contains); near = new Set((got ? got.facility : current.label?.facility) || []);
  notes = [note, small || note];
  drawBack(); $('back').showModal();
}
function drawBack() {
  const set = step === 1 ? has : near, ours = new Set(room.flat());
  $('backcut').hidden = $('backhelp').hidden = false; if (step === 1 && hasCut) $('backhelp').hidden = true; else $('backcut').hidden = true; // 잘라 낸 사진은 「함유」 칸이라 첫 화면에서만 보여 준다
  $('backnote').textContent = notes[step - 1]; $('backnote').hidden = !notes[step - 1];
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
// 사진으로 읽기: 사진은 이 기기 안에서만 읽고 보내지 않는다. 읽은 것은 눌러 두기만 하고, 잘라 낸 칸을 보며 사람이 견준다.
const SHOT = {
  how: '「○○ 함유」 칸이 화면에 꽉 차게, 가까이서 찍어 주세요.',
  first: '처음 한 번은 글자 읽는 파일 33MB를 받습니다. 와이파이에서 쓰는 것이 좋습니다. 사진은 이 기기 안에서만 읽고 어디로도 보내지 않습니다.',
  sure: '사진에서 읽은 것을 눌러 두었습니다. 잘라 낸 칸과 견줘 보고 빠진 것을 더 누르세요.',
  odd: '글자가 또렷하지 않아 빠뜨린 것이 있을 수 있습니다. 포장을 직접 보고 하나씩 확인하세요.',
  none: '「함유」 칸을 못 찾았습니다. 없다는 뜻이 아닙니다. 더 가까이서 다시 찍거나, 포장을 보고 직접 눌러 주세요.',
  net: '파일을 받지 못했습니다. 인터넷을 확인하고 다시 찍거나, 포장을 보고 눌러서 체크해 주세요.',
  run: '이 기기에서는 사진을 읽지 못했습니다. 포장을 보고 눌러서 체크해 주세요.',
  small: '이 글은 글씨가 작아 사진으로는 자주 놓칩니다. 포장에서 직접 찾아보세요.',
  bad: '이 사진은 열 수 없습니다. 다른 사진을 골라 주세요.',
};
let eye = null, busy = null; // eye: 읽는 일꾼, busy: 지금 읽고 있는 사진
function openSnap(text = SHOT.how, note = SHOT.first) { $('snaptext').textContent = text; $('snapnote').textContent = note; $('snappick').hidden = $('snapfile').hidden = false; $('snapoff').textContent = '닫기'; if (!$('snap').open) $('snap').showModal(); }
const stopLook = () => { busy = null; eye?.terminate(); eye = null; };
$('snapoff').onclick = () => $('snap').close();
$('snap').onclose = () => { if (busy) stopLook(); };
$('shot').onclick = () => { halt(); draw(); openSnap(); };
for (const id of ['photo', 'photo2']) $(id).onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; wake();
  let pic; try { pic = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return openSnap(SHOT.bad); }
  const k = Math.min(1, 1920 / Math.max(pic.width, pic.height)), c = el('canvas', { width: Math.round(pic.width * k), height: Math.round(pic.height * k) }), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(pic, 0, 0, c.width, c.height); pic.close();
  const d = x.getImageData(0, 0, c.width, c.height); look(d);
};
function look(d) {
  if (busy) stopLook(); const mine = busy = {};
  $('snappick').hidden = $('snapfile').hidden = true; $('snapoff').textContent = '그만하기'; $('snaptext').textContent = '사진을 읽을 준비를 하고 있습니다.'; $('snapnote').textContent = '사진은 이 기기 안에서만 읽습니다.'; if (!$('snap').open) $('snap').showModal();
  const end = (got, note, cut) => { if (mine !== busy) return; busy = null; $('snap').close(); openBack(got, note, cut, got ? SHOT.small : ''); if (got) rollcall({ status: 'confirmed', ...got }); };
  eye ??= new Worker('photo-worker.js', { type: 'module' });
  eye.onerror = () => { end(null, SHOT.run); eye = null; };
  eye.onmessage = ({ data: m }) => {
    if (mine !== busy) return;
    if (m.load) $('snaptext').textContent = `글자 읽는 파일을 받고 있습니다. ${Math.round(m.load * 100)}%`;
    else if (m.step !== undefined) $('snaptext').textContent = m.step < 2 ? '사진을 읽고 있습니다.' : '한 번 더 읽어 견주고 있습니다.';
    else if (m.fail) end(null, SHOT[m.fail]);
    else if (m.done) { const r = m.done; end({ contains: r.contains, facility: r.facility }, r.sure ? SHOT.sure : r.found ? SHOT.odd : SHOT.none, r.cut); }
  };
  eye.postMessage({ data: d.data, w: d.width, h: d.height });
}
$('check').onclick = () => openBack();
$('read').onclick = () => { wake(); if (ear) endEar(); else startEar(); };
$('demo').onclick = () => { wake(); if (ear) dropEar(); else startEar(true); };
$('more').onclick = () => { if (room.length < 35) { room.push([]); halt(); save(); draw(); } };
$('less').onclick = () => { if (room.length > 1 && !room.at(-1).length) { room.pop(); halt(); save(); draw(); } else if (room.length > 1) $('roomnote').textContent = '마지막 자리에 알레르기가 있어 빼지 않았습니다. 먼저 지워 주세요.'; };
function draw() {
  if (ear) { drawPicks(); return drawEar(); }
  $('lead').parentElement.classList.remove('rolling'); $('lead').hidden = false; $('heard').hidden = true; $('read').textContent = '포장 읽어 주기'; $('demo').textContent = '읽는 모습 보기'; $('pass').hidden = false; $('read').hidden = $('check').hidden = $('shot').hidden = $('demo').hidden = !passed; $('board').closest('.stage').classList.toggle('idle', !passed && !saved);
  if (guest) $('roomnote').textContent = '받은 반입니다. 고쳐도 내가 저장해 둔 반은 바뀌지 않습니다.';
  if (saved && !$('roomnote').textContent.startsWith('이 브라우저')) $('roomnote').textContent = '이 기기에 저장된 우리 반입니다. 자리를 눌러 바꾸세요.';
  $('pass').textContent = passed ? '다시 돌리기' : '과자 돌리기';
  $('pass').classList.toggle('main', !passed); $('read').classList.toggle('main', passed && !current.label);
  $('check').textContent = current.label ? '눌러서 다시 체크' : '눌러서 체크';
  drawLead(); drawPicks(); drawDesks(); drawResult(); drawOurs();
}
if (saved) passed = true;
drawMute();
draw(); loadData();

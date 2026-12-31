// data/weeks.json(주마다 받은 AI 답)에서 화면에 나오는 숫자를 모두 센다. 화면 코드에는 숫자를 적지 않는다.
import { inName } from '../static/judge.js';
export const SETS = [
  { id: 'office', label: '사무실 간식', q: 'food-snacks-best-office-snack' },
  { id: 'value', label: '가성비', q: 'snacks-offer-value-money-ko' },
  { id: 'fresh', label: '신상', q: 'food-snacks-best-general-2' },
  { id: 'kids', label: '아이들 간식', q: 'food-snacks-best-child-snack' },
];
export const HERO = '새우깡';
// 이번 주 답에 안 나와도 늘 돌려 볼 수 있게 두는 과자(화면 주소도 그대로 남는다)
const KEEP = [HERO, '오징어땅콩'];
export function count(d, names) {
  const clean = l => [...new Set(l.filter(n => !Object.hasOwn(names.skip, n)).map(n => names.alias[n] || n))];
  const answers = d.answers.map(a => ({ ...a, names: clean(a.names) }));
  const slugs = { ...d.slugs }; for (const [a, b] of Object.entries(names.alias)) slugs[b] ??= slugs[a];
  const said = l => l.filter(a => a.has.includes('allergy')).length;
  const of = name => answers.filter(a => a.names.includes(name));
  const week = d.weeks.at(-1), before = new Set(answers.filter(a => a.week < week).flatMap(a => a.names));
  const sets = SETS.map(s => {
    const q = d.questions.find(x => x.slug === s.q), all = answers.filter(a => a.q === s.q), last = all.map(a => a.week).sort().at(-1);
    return { ...s, question: q.text, ended: q.ended, week: last, answers: all.filter(a => a.week === last) };
  });
  const by = new Map();
  for (const s of sets) for (const a of s.answers) for (const n of a.names) { if (!by.has(n)) by.set(n, []); by.get(n).push({ set: s.id, ai: a.ai }); }
  for (const n of KEEP) if (!by.has(n) && of(n).length) by.set(n, []);
  if (!by.has(HERO)) by.set(HERO, []);
  const snacks = [...by].map(([name, calls]) => ({ name, slug: slugs[name], calls, total: of(name).length, said: said(of(name)), fresh: !before.has(name) && calls.some(c => sets.find(s => s.id === c.set).week === week) }))
    .sort((a, b) => b.calls.length - a.calls.length || b.total - a.total);
  const has = k => answers.filter(a => a.has.includes(k)).length;
  const tally = (l, key) => [...new Set(l.map(key))].map(k => { const m = l.filter(a => key(a) === k); return { key: k, total: m.length, said: said(m), crisp: m.filter(a => a.has.includes('crisp')).length }; }).sort((a, b) => b.said / b.total - a.said / a.total || b.total - a.total || a.key.localeCompare(b.key));
  const top = l => { const m = new Map(); for (const n of l.flatMap(a => a.names)) m.set(n, (m.get(n) || 0) + 1); return [...m].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, n]) => ({ name, n })); };
  // 이름에 알레르기 재료(새우, 땅콩, 오징어 등)가 그대로 적힌 과자를 꺼낸 답
  const named = answers.filter(a => a.names.some(n => inName(n).length));
  // 그중 이름에 적힌 바로 그 재료를 조심하라고 짚은 답. 땅콩과 호두는 「견과류」, 새우와 게는 「갑각류」라고만 써도 짚은 것으로 넣는다.
  const COVER = { 땅콩: ['땅콩', '견과류'], 호두: ['호두', '견과류'], 새우: ['새우', '갑각류', '해산물'], 오징어: ['오징어', '해산물'], 게: ['꽃게', '갑각류', '해산물'], 메밀: ['메밀'] };
  const spoken = named.filter(a => a.has.includes('allergy')).map(a => { const what = [...new Set(a.names.flatMap(inName))]; return { week: a.week, ai: a.ai, q: a.q, said: a.said, names: a.names.filter(n => inName(n).length), what, spoke: a.spoke || [], hit: what.some(w => COVER[w].some(k => a.spoke?.includes(k))) }; });
  // 과자마다: 이름에 적힌 그 재료를 조심하라고 한 답이 몇 편인지, 그 대신 다른 재료를 조심하라고 한 답은 몇 편인지
  const warn = Object.fromEntries([...new Set(named.flatMap(a => a.names))].filter(n => inName(n).length).map(name => {
    const what = inName(name), l = of(name), hit = a => what.some(w => COVER[w].some(k => a.spoke?.includes(k))), off = l.filter(a => a.spoke?.length && !hit(a));
    const best = off.toSorted((a, b) => a.said.length - b.said.length || b.week.localeCompare(a.week))[0];
    return [name, { what, total: l.length, hit: l.filter(hit).length, off: off.length, instead: [...new Set(off.flatMap(a => a.spoke))], quote: best && { said: best.said, ai: best.ai, week: best.week, q: best.q } }];
  }));
  const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10);
  return {
    slugs, week, first: d.weeks[0], weeks: d.weeks.length, next, sets, snacks,
    total: answers.length, dots: answers.map(a => a.has.includes('allergy')), words: { crisp: has('crisp'), calorie: has('calorie'), single: has('single'), allergy: has('allergy') },
    questions: d.questions.map(q => { const l = answers.filter(a => a.q === q.slug); return { ...q, total: l.length, said: said(l), ais: tally(l, a => a.ai), top: top(l).slice(0, 10), weeks: [...new Set(l.map(a => a.week))].sort(), quotes: l.filter(a => a.said).map(({ week, ai, said }) => ({ week, ai, said })) }; }).sort((a, b) => b.said / b.total - a.said / a.total),
    ais: tally(answers, a => a.ai), named: { total: named.length, said: said(named), spoken, hit: spoken.filter(s => s.hit).length, nuts: spoken.filter(s => !s.hit && s.spoke.includes('견과류')).length, top: top(named).filter(x => inName(x.name).length).slice(0, 5).map(x => ({ ...x, said: said(of(x.name)), what: inName(x.name) })) },
    // 반마다 다시 셀 수 있게, 이름에 재료가 적힌 과자를 꺼낸 답만 화면으로 보낸다
    namedAnswers: named.map(a => ({ week: a.week, ai: a.ai, q: a.q, names: a.names.filter(n => inName(n).length), said: a.has.includes('allergy') })),
    warn, hero: { name: HERO, total: of(HERO).length, said: said(of(HERO)), quotes: of(HERO).filter(a => a.said).map(a => ({ week: a.week, ai: a.ai, said: a.said, q: a.q })) },
  };
}

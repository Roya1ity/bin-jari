// data/weeks.json(9주 치 AI 답)에서 화면에 나오는 숫자를 모두 센다. 화면 코드에는 숫자를 적지 않는다.
export const SETS = [
  { id: 'office', label: '사무실 간식', q: 'food-snacks-best-office-snack' },
  { id: 'value', label: '가성비', q: 'snacks-offer-value-money-ko' },
  { id: 'fresh', label: '신상', q: 'food-snacks-best-general-2' },
  { id: 'kids', label: '아이들 간식', q: 'food-snacks-best-child-snack' },
];
export const HERO = '오징어땅콩';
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
  if (!by.has(HERO)) by.set(HERO, []);
  const snacks = [...by].map(([name, calls]) => ({ name, slug: slugs[name], calls, total: of(name).length, said: said(of(name)), fresh: !before.has(name) && calls.some(c => sets.find(s => s.id === c.set).week === week) }))
    .sort((a, b) => b.calls.length - a.calls.length || b.total - a.total);
  const has = k => answers.filter(a => a.has.includes(k)).length;
  const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10);
  return {
    week, first: d.weeks[0], weeks: d.weeks.length, next, sets, snacks,
    total: answers.length, dots: answers.map(a => a.has.includes('allergy')), words: { crisp: has('crisp'), calorie: has('calorie'), single: has('single'), allergy: has('allergy') },
    questions: d.questions.map(q => { const l = answers.filter(a => a.q === q.slug); return { ...q, total: l.length, said: said(l) }; }).sort((a, b) => b.said / b.total - a.said / a.total),
    hero: { name: HERO, total: of(HERO).length, said: said(of(HERO)), quotes: of(HERO).filter(a => a.said).map(a => ({ week: a.week, ai: a.ai, said: a.said, q: a.q })) },
  };
}

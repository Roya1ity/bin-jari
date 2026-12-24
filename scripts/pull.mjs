// GenRank.com API를 한 번 읽어(질문 셋을 한 요청으로) data/answers.json을 바꾼다.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const QUESTIONS = [
  { id: 'office', label: '사무실 간식', slug: 'food-snacks-best-office-snack' },
  { id: 'value', label: '가성비 과자', slug: 'snacks-offer-value-money-ko' },
  { id: 'kids', label: '아이들 간식', slug: 'food-snacks-best-child-snack' },
];
const AI = [[/naver-ai-mode/i, '네이버 AI탭'], [/naver-ai-overview/i, '네이버 AI 브리핑'], [/gpt|openai/i, 'ChatGPT'], [/claude/i, 'Claude'], [/gemini/i, 'Gemini'], [/ai-overview/i, '구글 AI 개요'], [/google-ai-mode/i, '구글 AI 모드'], [/copilot/i, 'Copilot']];
const nameOf = (m, id) => { for (const [re, n] of AI) if (re.test(`${id} ${m?.name}`)) return n; return m?.name || id; };
export function shape(results, previous) {
  const slugs = { ...previous.slugs };
  const sets = results.map((r, i) => {
    const q = QUESTIONS.find(x => x.slug === r.question.slug) || QUESTIONS[i];
    return { id: q.id, label: q.label, question: r.question.text, path: 'q/' + q.slug, week: r.week_start, ended: r.question.status === 'retired',
      answers: r.responses.filter(a => a.status === 'ok' && a.response_text).map(a => {
        for (const e of a.entities) slugs[e.name] = e.slug;
        return { ai: nameOf(r.models.find(m => m.model_id === a.model_id), a.model_id), allergy: /알레르기|알러지/.test(a.response_text), names: a.entities.map(e => e.name) };
      }) };
  });
  return { origin: 'api', sets, slugs };
}
async function get(path) {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다. .env.example을 보세요.');
  const r = await fetch('https://www.genrank.com/api/v2' + path, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`GenRank.com ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../data/answers.json', import.meta.url), old = JSON.parse(readFileSync(file, 'utf8'));
  const all = [];
  const got = await get(`/questions/results?slugs=${QUESTIONS.map(q => q.slug).join(',')}&language=ko`);
  for (const q of QUESTIONS) { const r = got.results.find(x => x.question.slug === q.slug); if (!r) throw new Error(`${q.slug} 결과가 오지 않아 지난 자료를 그대로 둡니다.`); all.push(r); }
  const next = shape(all, old);
  if (next.sets.some(s => !s.answers.length)) throw new Error('답이 빈 질문이 있어 지난 자료를 그대로 둡니다.');
  writeFileSync(file, JSON.stringify(next, null, 1));
  console.log('받은 측정 주:', next.sets.map(s => s.week).join(', '));
}

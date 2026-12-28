// GenRank.com API에서 과자 질문의 주마다 나온 답을 받아 data/weeks.json에 쌓는다. 이미 받은 주는 다시 부르지 않는다.
//   GET /runs?language=ko                                   어느 주가 측정됐는지
//   GET /categories/products-food-snacks/questions          과자 질문 목록(끝난 질문 포함)
//   GET /questions/{slug}/results?language=ko&week={주}     그 주 AI 답 원문과 답에 나온 이름
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const FIRST_WEEK = '2026-10-25';
const AI = [[/naver-ai-mode/i, '네이버 AI탭'], [/naver-ai-overview/i, '네이버 AI 브리핑'], [/gpt|openai/i, 'ChatGPT'], [/claude/i, 'Claude'], [/gemini/i, 'Gemini'], [/ai-overview/i, '구글 AI 개요'], [/google-ai-mode/i, '구글 AI 모드'], [/copilot/i, 'Copilot']];
export const aiName = id => AI.find(([re]) => re.test(id))?.[1] || id;
// 답에 딸려 온 광고 주소 줄은 AI가 한 말이 아니라서 빼고 센다
export const words = t => t.replace(/https?:\S+/g, '').split('\n').filter(l => !/ibp=oshop/.test(l)).join('\n');
export const WORDS = { allergy: /알레르기|알러지/, crisp: /바삭/, calorie: /칼로리|kcal/i, single: /개별\s?포장|낱개/ };
// 알레르기라고 쓴 문장이 어떤 재료를 짚었는지. 과자 이름은 지우고 본다(「새우깡」을 새우를 짚은 것으로 세지 않게).
const SPOKE = [['견과류', /견과/], ['갑각류', /갑각류/], ['해산물', /해산물|해물/], ['땅콩', /땅콩/], ['호두', /호두/], ['새우', /새우/], ['오징어', /오징어/], ['꽃게', /꽃게/], ['메밀', /메밀/]];
export function spoke(text, names) {
  const t = [...names].sort((a, b) => b.length - a.length).reduce((s, n) => s.replaceAll(n, ' '), text);
  const lines = (t.match(/[^.!?\n]*(알레르기|알러지)[^.!?\n]*/g) || []).join('\n');
  return SPOKE.filter(([, re]) => re.test(lines)).map(([k]) => k);
}
export function shape(r, slugs) {
  return r.responses.filter(a => a.status === 'ok' && a.response_text).map(a => {
    for (const e of a.entities) slugs[e.name] = e.slug;
    const t = words(a.response_text), has = Object.keys(WORDS).filter(k => WORDS[k].test(t));
    const said = has.includes('allergy') ? t.match(/[^.\n]*(알레르기|알러지)[^.\n]*/)[0].replace(/[*|#]/g, '').trim().slice(0, 140) : undefined;
    return { week: r.week_start, q: r.question.slug, ai: aiName(a.model_id), has, said, spoke: said === undefined ? undefined : spoke(t, a.entities.map(e => e.name)), names: [...new Set(a.entities.map(e => e.name))] };
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(path) {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다. .env.example을 보세요.');
  for (let n = 0; ; n++) {
    const r = await fetch('https://www.genrank.com/api/v2' + path, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429 && n < 2) { await wait(61000); continue; } // 1분 횟수를 넘으면 다음 1분까지 쉰다
    if (r.status === 404) return null; // 그 주에 묻지 않은 질문
    if (!r.ok) throw new Error(`GenRank.com ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.json();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../data/weeks.json', import.meta.url);
  const d = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { weeks: [], questions: [], slugs: {}, answers: [] };
  // /runs는 최근 몇 주만 준다. 첫 주부터 가장 새 주까지 이레 간격으로 묻는다.
  const last = (await get('/runs?language=ko')).runs.filter(r => r.scope === 'national' && r.status === 'completed').map(r => r.week_start).sort().at(-1);
  const weeks = []; for (let t = Date.parse(FIRST_WEEK); t <= Date.parse(last); t += 7 * 864e5) weeks.push(new Date(t).toISOString().slice(0, 10));
  const qs = (await get('/categories/products-food-snacks/questions?language=ko')); const list = qs.questions || qs.results;
  for (const week of weeks) {
    if (d.weeks.includes(week)) continue;
    const got = [];
    for (const q of list) { const r = await get(`/questions/${q.slug}/results?language=ko&week=${week}`); if (r?.week_start === week) got.push(...shape(r, d.slugs)); await wait(1050); }
    if (!got.length) throw new Error(`${week} 답이 비어 있어 지난 자료를 그대로 둡니다.`);
    d.answers.push(...got); d.weeks.push(week); d.weeks.sort(); d.answers.sort((a, b) => a.week.localeCompare(b.week) || a.q.localeCompare(b.q));
    console.log(week, got.length + '편');
  }
  d.questions = list.map(q => ({ slug: q.slug, text: q.text || q.question, ended: q.status === 'retired' })).filter(q => d.answers.some(a => a.q === q.slug));
  writeFileSync(file, JSON.stringify(d).replace(/\{"week"/g, '\n$&'));
  console.log('주', d.weeks.length, '· 질문', d.questions.length, '· 답', d.answers.length);
}

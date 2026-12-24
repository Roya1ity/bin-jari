import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { count } from './count.mjs';
const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, '');
const G = 'https://www.genrank.com/ko-kr/';
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = count(read('weeks.json'), read('names.json'));
const day = w => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const md = w => { const [, m, d] = w.split('-').map(Number); return `${m}월 ${d}일`; };
const Q = slug => G + 'q/' + slug;
const snacks = data.snacks.map(s => ({ ...s, page: s.name.replace(/[\s/]+/g, '-'), link: s.slug ? G + 'e/' + encodeURIComponent(s.slug) : null }));
const hero = { ...snacks.find(s => s.name === data.hero.name), ...data.hero };
const span = `${md(data.first)}부터 ${md(data.week)}까지 ${data.weeks}주`;

const layout = ({ title, desc, path, body, depth = 0, app = false }) => {
  const r = depth ? '../'.repeat(depth) : './';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${encodeURI(path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${encodeURI(path)}"><meta property="og:image" content="${SITE}/og.png">
<link rel="icon" href="${r}icon.svg"><link rel="preconnect" href="https://cdn.jsdelivr.net"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="${r}style.css"></head>
<body><header class="top"><a class="name" href="${r}">빈자리</a><a href="${r}snack/">AI가 부른 과자</a></header>${body}
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (AI 답변과 과자 이름)</p>
<p>알레르기 표시는 제품 · 공장 · 생산 시기에 따라 바뀝니다. 그래서 이 사이트는 과자마다 무엇이 들었는지 미리 적어 두지 않습니다. 결과는 직접 체크한 내용과 과자 이름에 적힌 재료로만 나옵니다. 알레르기가 있는 아이는 보호자에게 먼저 물어보세요. AI가 많이 부른 순서는 품질이나 안전의 순서가 아닙니다.</p></footer>
${app ? `<script type="application/json" id="hero">${JSON.stringify({ name: hero.name, slug: hero.slug, link: hero.link, calls: hero.calls, total: hero.total, said: hero.said }).replace(/</g, '\\u003c')}</script><script type="module" src="${r}app.js"></script>` : ''}</body></html>`;
};
const bar = (label, n, me) => `<li${me ? ' class="me"' : ''}><span>${label}</span><i style="width:${(n / data.total * 100).toFixed(1)}%"></i><b>${n}편</b></li>`;
const home = `<main id="app"><div class="intro" id="intro"><h1>${esc(hero.name)}을<br>반에 돌리면?</h1>
<div class="lead"><p>AI가 이 과자를 꺼낸 답 ${hero.total}편 중<br>알레르기를 말한 답 <strong>${hero.said}편</strong></p>
<div class="ticks" role="img" aria-label="답 ${hero.total}편 가운데 ${hero.said}편">${Array.from({ length: hero.total }, (_, i) => `<i${i < hero.said ? ' class="on"' : ''}></i>`).join('')}</div>
<p class="small"><a href="${hero.link}">GenRank.com ${esc(hero.name)}</a> · ${span}</p></div></div>
<div class="work"><section class="room" aria-label="우리 반 자리">
<div class="floor"><div class="board" id="board" aria-live="polite">화면을 준비하고 있습니다</div><div class="go"><button type="button" id="pass" class="main">과자 돌리기</button><button type="button" id="check">포장 뒷면 체크</button></div><ol id="desks"></ol></div>
<div class="roomhead"><p id="roomnote">보기로 넣은 반입니다. 책상을 눌러 우리 반에 맞게 바꾸세요.</p><div class="count"><button type="button" id="less" aria-label="한 자리 빼기">−</button><b id="size">20명</b><button type="button" id="more" aria-label="한 자리 더하기">+</button></div></div>
<noscript><p class="warn">이 화면은 자바스크립트가 켜져 있어야 과자를 돌려 볼 수 있습니다. <a href="./snack/">과자 목록</a>은 그대로 보입니다.</p></noscript>
</section>
<section class="side"><div class="pick" id="pick"><h2>다른 과자로 해 보기</h2><div id="sets" class="sets" role="group" aria-label="AI에게 물은 질문"></div><p id="asked" class="small"></p><div id="snacks" class="snacks"></div></div>
<div id="result" class="result" hidden></div></section></div>
<section class="found"><h2>과자를 물은 AI 답 ${data.total}편,<br>알레르기는 ${data.words.allergy}편만 말했습니다</h2>
<ul class="bars">${bar('바삭하다', data.words.crisp)}${bar('칼로리', data.words.calorie)}${bar('개별 포장 · 낱개', data.words.single)}${bar('알레르기', data.words.allergy, true)}</ul>
<p class="small">${span} 동안 GenRank.com이 과자 질문 ${data.questions.length}개로 받은 답을 모두 세었습니다. 그 말이 한 번이라도 나오면 한 편입니다. 「알레르기 유발 성분 무함유」 같은 제품 설명도 들어 있어, 조심하라는 말은 이보다 적습니다.</p></section>
<section class="found two"><div><h2>알레르기를 말한 ${hero.said}편의 문장</h2><ul class="quotes">${hero.quotes.map(q => `<li><p>${esc(q.said)}</p><span class="small">${esc(q.ai)} · ${day(q.week)} · <a href="${Q(q.q)}">질문 보기</a></span></li>`).join('')}</ul><p class="small">나머지 ${hero.total - hero.said}편에는 알레르기라는 말이 없습니다. ${esc(hero.name)}과 함께 나온 다른 과자를 두고 한 말일 수도 있습니다.</p></div>
<div><h2>무엇을 물었느냐에 따라</h2><ul class="list ask">${data.questions.map(q => `<li><a href="${Q(q.slug)}">${esc(q.text)}</a><span>${q.total}편 중 <b>${q.said}편</b></span></li>`).join('')}</ul><p class="small">8편짜리 두 질문은 ${md(data.first)}에만 측정했습니다. 물어볼 때 누가 먹을지, 어떤 알레르기가 있는지 같이 적으세요.</p></div></section>
<dialog id="kid"><form method="dialog"><h2 id="kidtitle"></h2><p class="small">이름은 받지 않습니다. 고른 내용은 이 기기에만 남습니다.</p><div id="allergens" class="allergens"></div><div class="row"><button class="main" value="ok">저장</button><button value="clear">알레르기 없음</button></div></form></dialog>
<dialog id="back" aria-labelledby="backtitle"><h2 id="backtitle"></h2><p id="backhelp"></p><div id="backlist"></div><div class="row" id="backrow"></div></dialog></main>`;

const dist = new URL('../dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
const paths = [];
const put = (path, html) => { const d = new URL(encodeURI(path), dist); mkdirSync(d, { recursive: true }); writeFileSync(new URL('index.html', d), html); paths.push(path); };
put('', layout({ title: `${hero.name}을 반에 돌리면? — 빈자리`, desc: `AI가 ${hero.name}을 꺼낸 답 ${hero.total}편 중 알레르기를 말한 답은 ${hero.said}편. 과자를 우리 반 책상에 돌려 보고 못 먹는 자리를 미리 봅니다.`, path: '', body: home, app: true }));
writeFileSync(new URL('data.json', dist), JSON.stringify({ week: data.week, next: data.next, weeks: data.weeks, snacks: snacks.map(({ name, link, calls, total, said, fresh, page }) => ({ name, link, calls, total, said, fresh, page })), sets: data.sets.map(s => ({ id: s.id, label: s.label, question: s.question, url: Q(s.q), week: s.week, ended: s.ended })) }));
put('snack/', layout({ title: 'AI가 부른 과자 — 빈자리', desc: `AI가 간식으로 부른 과자 ${snacks.length}개와, 어느 AI가 불렀는지.`, path: 'snack/', depth: 1, body: `<main class="read"><h1>AI가 부른 과자</h1><p>질문 ${data.sets.length}개의 답에 나온 과자 ${snacks.length}개입니다. 오른쪽 숫자는 ${data.weeks}주 동안 그 과자를 꺼낸 답과, 그 답에 알레르기라는 말이 있던 수입니다. 안전한 순서가 아닙니다.</p><ul class="list">${snacks.map(s => `<li><a href="./${encodeURIComponent(s.page)}/">${esc(s.name)}</a><span>답 ${s.total}편 중 알레르기 ${s.said}편</span></li>`).join('')}</ul></main>` }));
for (const s of snacks) {
  const ais = [...new Set(s.calls.map(c => c.ai))];
  put(`snack/${s.page}/`, layout({ title: `${s.name}, 우리 반에 돌려도 될까요? — 빈자리`, depth: 2, path: `snack/${s.page}/`,
    desc: `${s.name}: ${data.weeks}주 동안 AI 답 ${s.total}편에 나왔고 알레르기를 말한 답은 ${s.said}편입니다. 포장 뒷면을 체크하고 못 먹는 자리를 확인하세요.`,
    body: `<main class="read"><h1>${esc(s.name)}</h1><p>${data.weeks}주 동안 AI 답 ${s.total}편이 이 과자를 꺼냈고, 그중 알레르기를 말한 답은 ${s.said}편입니다. 알레르기 표시는 포장 뒷면에서 직접 확인하세요.</p><p><a class="main" href="../../?snack=${encodeURIComponent(s.name)}">우리 반에 돌려 보기</a></p>
${ais.length ? '<h2>가장 새 측정에서 꺼낸 AI</h2>' : ''}<ul class="list">${data.sets.filter(q => s.calls.some(c => c.set === q.id)).map(q => `<li class="call"><a href="${Q(q.q)}">${esc(q.question)}</a><span>${esc(s.calls.filter(c => c.set === q.id).map(c => c.ai).join(', '))}</span><span class="small">${day(q.week)} 측정</span></li>`).join('')}</ul>
${s.link ? `<p><a href="${s.link}">GenRank.com에서 ${esc(s.name)} 보기</a></p>` : ''}</main>` }));
}
for (const f of ['style.css', 'app.js', 'judge.js', 'icon.svg']) copyFileSync(new URL('../static/' + f, import.meta.url), new URL(f, dist));
if (existsSync(new URL('../static/og.png', import.meta.url))) copyFileSync(new URL('../static/og.png', import.meta.url), new URL('og.png', dist));
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${SITE}/${encodeURI(p)}</loc></url>`).join('')}</urlset>`);
console.log(`화면 ${paths.length}개 · 과자 ${snacks.length}개`);

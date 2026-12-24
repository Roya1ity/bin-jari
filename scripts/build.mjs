import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, '');
const G = 'https://www.genrank.com/ko-kr/';
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = read('answers.json');
// 같은 과자의 다른 이름을 합치고, 묶음 상품 · 브랜드 이름은 뺀다
const names = read('names.json');
for (const [a, b] of Object.entries(names.alias)) data.slugs[b] ??= data.slugs[a];
for (const s of data.sets) for (const a of s.answers) a.names = [...new Set(a.names.filter(n => !names.skip[n]).map(n => names.alias[n] || n))];
const day = w => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const entity = n => data.slugs[n] ? G + 'e/' + encodeURIComponent(data.slugs[n]) : null;

// 과자마다 어느 질문에서 어느 AI가 불렀는지 모은다
const by = new Map();
for (const s of data.sets) for (const a of s.answers) for (const n of new Set(a.names)) {
  if (!by.has(n)) by.set(n, { name: n, calls: [] });
  by.get(n).calls.push({ set: s.id, ai: a.ai });
}
const snacks = [...by.values()].map(s => ({ ...s, slug: s.name.replace(/\s+/g, '-'), link: entity(s.name) })).sort((a, b) => b.calls.length - a.calls.length);
const mention = data.sets.map(s => ({ ...s, said: s.answers.filter(a => a.allergy).length, of: s.answers.length }));
const main = mention[0], kids = mention.find(s => s.id === 'kids');

const layout = ({ title, desc, path, body, depth = 0, app = false }) => {
  const r = depth ? '../'.repeat(depth) : './';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${encodeURI(path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${encodeURI(path)}"><meta property="og:image" content="${SITE}/og.png">
<link rel="icon" href="${r}icon.svg"><link rel="preconnect" href="https://cdn.jsdelivr.net"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="${r}style.css"></head>
<body><header class="top"><a class="name" href="${r}">빈자리</a><a href="${r}snack/">AI가 부른 과자</a></header>${body}
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (AI 답변과 과자 이름)</p>
<p>알레르기 표시는 제품 · 공장 · 생산 시기에 따라 바뀝니다. 그래서 이 사이트는 과자마다 무엇이 들었는지 미리 적어 두지 않습니다. 결과는 직접 체크한 내용으로만 나옵니다. 알레르기가 있는 아이는 보호자에게 먼저 물어보세요. AI가 많이 부른 순서는 품질이나 안전의 순서가 아닙니다.</p></footer>
${app ? `<script type="application/json" id="data">${JSON.stringify({ snacks, sets: mention.map(({ id, label, question, path, week, ended, said, of }) => ({ id, label, question, url: G + path, week, day: day(week), ended, said, of })) }).replace(/</g, '\\u003c')}</script><script type="module" src="${r}app.js"></script>` : ''}</body></html>`;
};
const home = `<main id="app"><div class="intro"><h1>이 과자, 우리 반에<br>돌려도 될까요?</h1>
<p>AI가 추천한 과자를 고르고 포장 뒷면을 보며 체크하세요. 알레르기 때문에 못 먹는 자리가 비어 보입니다.</p></div>
<div class="work"><section class="room" aria-label="우리 반 자리">
<div class="roomhead"><p id="roomnote">보기로 넣은 반입니다. 책상을 눌러 알레르기를 바꾸세요.</p><div class="count"><button type="button" id="less" aria-label="한 자리 빼기">−</button><b id="size">20명</b><button type="button" id="more" aria-label="한 자리 더하기">+</button></div></div>
<div class="floor"><div class="board" id="board" aria-live="polite">과자를 고르세요</div><button type="button" id="check" class="check"></button><ol id="desks"></ol></div>
</section>
<section class="side"><div class="pick"><h2>AI가 부른 과자</h2><div id="sets" class="sets" role="group" aria-label="AI에게 물은 질문"></div><p id="asked" class="small"></p><div id="snacks" class="snacks"></div></div>
<div id="result" class="result"></div></section></div>
<section class="found"><h2>「사무실 간식」이라고 물으면<br>AI ${main.of}곳 중 ${main.said}곳만 알레르기를 말했습니다</h2>
<p>「아이들 간식」으로 물은 답에서는 ${kids.of}곳 중 ${kids.said}곳이 말했습니다. 두 질문은 측정한 주가 다릅니다. 물어볼 때 누가 먹을지, 어떤 알레르기가 있는지 같이 적으세요.</p>
<div class="said">${mention.map(s => `<div><h3>${esc(s.question)}</h3><ul>${s.answers.map(a => `<li class="${a.allergy ? 'yes' : ''}"><span>${esc(a.ai)}</span><b>${a.allergy ? '말함' : '말 안 함'}</b></li>`).join('')}</ul><p class="small"><a href="${G + s.path}">GenRank.com에서 답변 보기</a> · ${day(s.week)} 측정${s.ended ? ' (이 질문은 측정을 마침)' : ''}</p></div>`).join('')}</div></section>
<dialog id="kid"><form method="dialog"><h2 id="kidtitle"></h2><p class="small">이름은 받지 않습니다. 고른 내용은 이 기기에만 남습니다.</p><div id="allergens" class="allergens"></div><div class="row"><button class="main" value="ok">저장</button><button value="clear">알레르기 없음</button></div></form></dialog>
<dialog id="back" aria-labelledby="backtitle"><h2 id="backtitle"></h2><p id="backhelp"></p><div id="backlist"></div><div class="row" id="backrow"></div></dialog></main>`;

const dist = new URL('../dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
const paths = [];
const put = (path, html) => { const d = new URL(encodeURI(path), dist); mkdirSync(d, { recursive: true }); writeFileSync(new URL('index.html', d), html); paths.push(path); };
put('', layout({ title: '빈자리 — 이 과자, 우리 반에 돌려도 될까요?', desc: 'AI가 추천한 과자를 우리 반 책상에 놓아 보고, 알레르기 때문에 못 먹는 아이 자리를 미리 봅니다.', path: '', body: home, app: true }));
put('snack/', layout({ title: 'AI가 부른 과자 — 빈자리', desc: `AI가 간식으로 부른 과자 ${snacks.length}개와, 어느 AI가 불렀는지.`, path: 'snack/', depth: 1, body: `<main class="read"><h1>AI가 부른 과자</h1><p>질문 ${data.sets.length}개의 답에 나온 과자 ${snacks.length}개입니다. 많이 부른 순서이며, 알레르기에 안전한 순서가 아닙니다.</p><ul class="list">${snacks.map(s => `<li><a href="./${encodeURIComponent(s.slug)}/">${esc(s.name)}</a><span>${new Set(s.calls.map(c => c.ai)).size}곳이 부름</span></li>`).join('')}</ul></main>` }));
for (const s of snacks) {
  const ais = [...new Set(s.calls.map(c => c.ai))];
  put(`snack/${s.slug}/`, layout({ title: `${s.name}, 우리 반에 돌려도 될까요? — 빈자리`, depth: 2, path: `snack/${s.slug}/`,
    desc: `${s.name}: AI ${ais.length}곳(${ais.join(', ')})이 간식으로 불렀습니다. 포장 뒷면을 체크하고 못 먹는 자리를 확인하세요.`,
    body: `<main class="read"><h1>${esc(s.name)}</h1><p>AI ${ais.length}곳이 간식으로 불렀습니다. 알레르기 표시는 포장 뒷면에서 직접 확인하세요.</p><p><a class="main" href="../../?snack=${encodeURIComponent(s.name)}">포장 보고 체크하기</a></p>
<h2>이 과자를 부른 AI</h2><ul class="list">${data.sets.filter(q => s.calls.some(c => c.set === q.id)).map(q => `<li class="call"><a href="${G + q.path}">${esc(q.question)}</a><span>${esc(s.calls.filter(c => c.set === q.id).map(c => c.ai).join(', '))}</span><span class="small">${day(q.week)} 측정</span></li>`).join('')}</ul>
${s.link ? `<p><a href="${s.link}">GenRank.com에서 ${esc(s.name)} 보기</a></p>` : ''}</main>` }));
}
for (const f of ['style.css', 'app.js', 'judge.js', 'icon.svg']) copyFileSync(new URL('../static/' + f, import.meta.url), new URL(f, dist));
if (existsSync(new URL('../static/og.png', import.meta.url))) copyFileSync(new URL('../static/og.png', import.meta.url), new URL('og.png', dist));
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${SITE}/${encodeURI(p)}</loc></url>`).join('')}</urlset>`);
console.log(`화면 ${paths.length}개 · 과자 ${snacks.length}개`);

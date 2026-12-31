import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync, cpSync } from 'node:fs';
import { count } from './count.mjs';
import { askRoom } from '../static/judge.js';
import { COOKIE } from '../static/cookie.js';
const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, '');
const G = 'https://www.genrank.com/ko-kr/';
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = count(read('weeks.json'), read('names.json'));
const day = w => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const md = w => { const [, m, d] = w.split('-').map(Number); return `${m}월 ${d}일`; };
const Q = slug => G + 'q/' + slug, CAT = G + 'c/products-food-snacks';
export const file = s => s.replace(/[\\/:*?"<>|&'()+!%#\s]+/g, '-');
const card = name => existsSync(new URL(`../static/og/${encodeURIComponent(file(name))}.jpg`, import.meta.url)) ? `og/${encodeURIComponent(file(name))}.jpg` : 'og.png';
export const snacks = data.snacks.map(s => ({ ...s, page: s.name.replace(/[\s/]+/g, '-'), link: s.slug ? G + 'e/' + encodeURIComponent(s.slug) : null }));
const hero = { ...snacks.find(s => s.name === data.hero.name), ...data.hero, warn: data.warn[data.hero.name] };
const brand = name => data.slugs[name] ? G + 'e/' + encodeURIComponent(data.slugs[name]) : CAT; // 과자마다 GenRank.com 페이지
const src = (href, text) => `<a class="src" href="${href}">${text}</a>`; // 숫자를 누르면 그 숫자가 나온 GenRank.com 페이지가 열린다
const span = `${md(data.first)}부터 ${md(data.week)}까지 ${data.weeks}주`;

// 첫 HTML에는 보기 반(7번 우유, 14번 새우, 17번 땅콩 · 호두)으로 센 것을 넣고, 자리를 바꾸면 app.js가 같은 함수로 다시 센다
const sampleRoom = Array.from({ length: 20 }, (_, i) => ({ 6: ['우유'], 13: ['새우'], 16: ['땅콩', '호두'] })[i] || []);
const ours = askRoom(sampleRoom, data.namedAnswers, data.ais, data.total);
const never = data.ais.filter(a => !a.said), crispest = never.toSorted((a, b) => b.crisp / b.total - a.crisp / a.total)[0];
// 링크가 섞인 상품 설명은 문장이 아니라서 옮기지 않고 몇 편인지만 적는다
const ask = slug => data.questions.find(q => q.slug === slug)?.text || slug;
const ul = w => { const c = w.codePointAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 ? (c % 28 ? '을' : '를') : '을(를)'; };
const tidy = s => s.replace(/^[-•\s]+/, ''), prose = x => !x.said.includes('](');
export const asks = data.questions.map(q => ({ ...q, page: q.slug.replace(/-ko$/, ''), ads: q.quotes.filter(x => !prose(x)).length, quotes: q.quotes.filter(prose) }));

const dots = `<section class="found" id="fact"><h2>AI 답 ${data.total}편 중 바삭 ${data.words.crisp}편,<br>알레르기는 ${data.words.allergy}편</h2><div class="field" role="img" aria-label="답 ${data.total}편 가운데 ${data.words.allergy}편">${data.dots.map(on => on ? '<i class="on"></i>' : '<i></i>').join('')}</div><p class="words">과자를 권하면서 바삭하다는 말은 자주 하고, 누가 못 먹는지는 거의 말하지 않았습니다. 칼로리는 ${data.words.calorie}편, 낱개 포장은 ${data.words.single}편에 나왔습니다.</p><p class="small">점 하나가 답 한 편입니다. 빨간 점은 알레르기를 말한 답이고, 왼쪽 위부터 측정한 순서입니다. ${span} 동안 <a href="${CAT}">GenRank.com이 과자 질문 ${data.questions.length}개로 받은 답</a>을 모두 세었습니다. 그 말이 한 번이라도 나오면 한 편입니다. 「알레르기 유발 성분 무함유」 같은 제품 설명도 들어 있어, 조심하라는 말은 이보다 적습니다.</p></section>`;
const aiTable = `${crispest ? `<section class="found two pair"><div><h2>${esc(crispest.key)}는 답 ${crispest.total}편 중<br>${crispest.crisp}편에서 바삭하다고 했고<br>알레르기는 ${crispest.said}편입니다</h2><p>${never.length > 1 ? `${esc(never.filter(a => a !== crispest).map(a => a.key).join(', '))}도 알레르기를 한 번도 말하지 않았습니다. ` : ''}GenRank.com이 AI ${data.ais.length}곳에 같은 질문을 했습니다. 어디에 물었느냐에 따라 조심하라는 말을 아예 못 들을 수 있습니다.</p></div>
<div><table class="ais"><thead><tr><th scope="col">AI</th><th scope="col">받은 답</th><th scope="col">바삭</th><th scope="col">알레르기</th></tr></thead><tbody>${data.ais.map(a => `<tr${a.said ? '' : ' class="never"'}><th scope="row">${esc(a.key)}</th><td>${a.total}</td><td>${a.crisp}</td><td>${a.said}</td></tr>`).join('')}</tbody></table><p class="small">단위는 편. 「알레르기」나 「알러지」라고 쓴 답만 셌습니다. 견과류가 들었다고만 쓴 답은 넣지 않았습니다. ${data.ais.some(a => a.total < data.ais[data.ais.length - 1].total) ? '받은 답이 적은 AI는 도중에 측정이 끝난 곳입니다. ' : ''}<a href="${CAT}">${span}, GenRank.com 측정</a></p></div></section>
` : ''}`;
const layout = ({ title, desc, path, body, depth = 0, app = false, og = 'og.png' }) => {
  const r = depth ? '../'.repeat(depth) : './';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${encodeURI(path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${encodeURI(path)}"><meta property="og:image" content="${SITE}/${og}">
<link rel="icon" href="${r}icon.svg"><link rel="preconnect" href="https://cdn.jsdelivr.net"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/fonts-archive/LINESeedKR/subsets/LINESeedKR-dynamic-subset.css"><link rel="stylesheet" href="${r}phone.css"><link rel="stylesheet" href="${r}wide.css" media="(min-width:960px)"></head>
<body${app ? '' : ' class="read-page"'}><header><div class="top"><a class="name" href="${r}">빈자리</a><nav><a href="${r}ask/">AI에게 물은 말</a><a href="${r}snack/">과자 목록</a></nav></div></header>${body}
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (AI 답변과 과자 이름)</p>
<p>알레르기 표시는 제품 · 공장 · 생산 시기에 따라 바뀝니다. 그래서 이 사이트는 과자마다 무엇이 들었는지 미리 적어 두지 않습니다. 결과는 직접 체크한 내용과 과자 이름에 적힌 재료로만 나옵니다. 알레르기가 있는 아이는 보호자에게 먼저 물어보세요. AI가 많이 부른 순서는 품질이나 안전의 순서가 아닙니다.</p></footer>
${app ? `<script type="application/json" id="hero">${JSON.stringify({ name: hero.name, slug: hero.slug, link: hero.link, calls: hero.calls, total: hero.total, said: hero.said, warn: hero.warn, span }).replace(/</g, '\\u003c')}</script><script type="module" src="${r}app.js"></script>` : ''}</body></html>`;
};
const home = `<main id="app"><section class="stage idle" aria-label="우리 반 자리"><div class="wrap"><h1 id="board" aria-live="polite">${esc(hero.name)}을<br>반에 돌리면?</h1>
<div class="lead" id="lead"><p><b>먹는 자리는 바삭, 알레르기로 못 먹는 자리는 조용합니다.</b></p><p class="small" hidden></p></div>
<div class="lead" id="heard" hidden><p id="heardtext"></p><p class="small" id="heardnote"></p></div>
<div class="seats"><ol id="desks">${Array.from({ length: 20 }, (_, i) => `<li><button type="button" class="desk wait">${COOKIE}<span>${({ 6: '우유', 13: '새우', 16: '땅콩+1' })[i] || i + 1}</span></button></li>`).join('')}</ol></div>
<div class="go"><button type="button" id="pass" class="main">과자 돌리기</button><button type="button" id="read" hidden>포장 읽어 주기</button><div class="also"><button type="button" id="shot" hidden>사진 찍기</button><button type="button" id="demo" hidden>읽는 모습 보기</button><button type="button" id="check" hidden>눌러서 체크</button><button type="button" id="mute">소리 끄기</button></div></div>
<div class="roomhead"><p id="roomnote">보기로 넣은 반입니다. 자리를 눌러 우리 반에 맞게 바꾸세요.</p><div class="count"><button type="button" id="less" aria-label="한 자리 빼기">−</button><b id="size">20명</b><button type="button" id="more" aria-label="한 자리 더하기">+</button></div></div>
<noscript><p>이 화면은 자바스크립트가 켜져 있어야 과자를 돌려 볼 수 있습니다. <a href="./snack/">과자 목록</a>은 그대로 보입니다.</p></noscript></div></section>
<div class="wrap"><div class="work solo" id="work"><div id="result" class="result" hidden></div><section class="pick" id="pick"><h2>다른 과자로 해 보기</h2><div id="sets" class="sets" role="group" aria-label="AI에게 물은 질문"></div><p id="asked" class="small"></p><div id="snacks" class="snacks"><p class="state" role="status">과자 자료를 받고 있습니다.</p></div></section></div>
<section class="found two" id="named"><div><h2>${hero.name}을 권하면서<br>${hero.warn.instead.join(', ')}를 걱정했습니다</h2><p>AI가 ${hero.name}을 권한 답 ${hero.warn.total}편 가운데 ${hero.warn.what.join(', ')}를 조심하라고 한 답은 ${hero.warn.hit}편이고, ${hero.warn.off}편은 ${hero.warn.instead.join(', ')}를 조심하라고 했습니다. 그 말만 믿고 사면 ${hero.warn.what.join(', ')} 알레르기가 있는 자리가 빕니다.</p><p>땅콩이나 오징어처럼 다른 재료가 이름에 적힌 과자까지 넓혀도, 답 ${data.named.total}편 중 그 재료를 짚은 답은 ${data.named.hit}편입니다.</p><ul class="list ask">${data.named.top.map(t => { const s = snacks.find(x => x.name === t.name); return `<li>${s ? `<a href="./snack/${encodeURIComponent(s.page)}/">${esc(t.name)}</a>` : `<b>${esc(t.name)}</b>`}<span>${src(brand(t.name), `${t.n}편 중 <b>${t.said}편</b>`)}</span></li>`; }).join('')}</ul><p class="small">오른쪽 숫자는 그 과자를 꺼낸 답과, 알레르기라는 말이 있던 답입니다. 숫자를 누르면 GenRank.com의 그 과자 페이지가 열립니다. <a href="${CAT}">${span}, GenRank.com 측정</a></p></div>
<div><h3>알레르기를 말한 ${data.named.said}편이 쓴 문장</h3><ul class="quotes">${data.named.spoken.toReversed().map(q => `<li${q.hit ? ' class="hit"' : ''}><p>${esc(tidy(q.said))}</p><p class="small">${esc(q.names.join(', '))}${ul(q.names.at(-1))} 꺼낸 답. ${q.hit ? '이름에 적힌 재료를 짚었습니다' : `${esc(q.what.join(', '))} 이야기는 없습니다`}. ${src(Q(q.q), `${esc(q.ai)}, ${day(q.week)}`)}</p></li>`).join('')}</ul><p class="small">알레르기라고 쓴 문장에 그 재료가 나오면 짚은 것으로 셌습니다. 땅콩은 견과류라고만 써도 넣었습니다. 알레르기라는 말 없이 조심하라고 쓴 답은 세지 못합니다.</p></div></section>
<section class="found two pair" id="ours"><div><h2 id="ourtitle">${ours.title.map(esc).join('<br>')}</h2><p id="ourline">${esc(ours.line)}</p><p id="ournote">${esc(ours.note)}</p></div>
<div><p class="small" id="ourtop">${ours.top.length ? `많이 걸린 과자: ${ours.top.map(t => src(brand(t.name), `${esc(t.name)} ${t.n}편`)).join(', ')}` : ''}</p><details class="more"><summary>어느 AI가 언제 꺼냈는지 보기</summary><table class="ais" id="ourtable"><thead><tr><th scope="col">AI</th><th scope="col">받은 답</th><th scope="col">걸린 답</th><th scope="col">알레르기</th></tr></thead><tbody id="ourrows">${ours.rows.map(r => `<tr><th scope="row">${esc(r.ai)}</th><td>${r.total}</td><td>${r.hit}</td><td>${r.said}</td></tr>`).join('')}</tbody></table><h3>가장 새로 걸린 답</h3><ul class="list" id="ourlatest">${ours.latest.map(h => `<li class="call">${src(Q(h.q), `「${esc(ask(h.q))}」`)}<span>${esc(h.ai)}, ${esc(h.names.join(', '))}${ul(h.names.at(-1))} 꺼냄, ${h.said ? '알레르기를 말함' : '알레르기는 말하지 않음'}</span><span class="small">${day(h.week)} 측정</span></li>`).join('')}</ul><p class="small">걸린 답은 우리 반이 못 먹는 과자를 꺼낸 답이고, 알레르기는 그중 알레르기를 말한 답입니다. 단위는 편. 과자 이름에 땅콩, 호두, 새우, 오징어, 게, 메밀이 적힌 것만 셉니다. <a href="${CAT}">${span}, GenRank.com 측정</a></p></details></div></section>
</div>
<dialog id="kid"><form method="dialog"><h2 id="kidtitle"></h2><p class="small">이름은 받지 않습니다. 고른 내용은 이 기기에만 남습니다.</p><div id="allergens" class="allergens"></div><div class="row"><button class="main" value="ok">저장</button><button value="clear">알레르기 없음</button></div></form></dialog>
<dialog id="snap" aria-labelledby="snaptitle"><h2 id="snaptitle">포장 뒷면 찍기</h2><p id="snaptext"></p><p class="small" id="snapnote"></p><div class="row"><label class="main file" id="snappick"><input type="file" id="photo" accept="image/*" capture="environment">사진 찍기</label><label class="file" id="snapfile"><input type="file" id="photo2" accept="image/*">있는 사진 고르기</label><button type="button" id="snapoff">닫기</button></div></dialog>
<dialog id="back" aria-labelledby="backtitle"><h2 id="backtitle"></h2><p id="backnote" class="note" role="status" hidden></p><img id="backcut" alt="사진에서 잘라 낸 「함유」 칸" hidden><p id="backhelp"></p><div id="backlist"></div><div class="row" id="backrow"></div></dialog></main>`;

const dist = new URL('../dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
const paths = [];
const put = (path, html) => { const d = new URL(encodeURI(path), dist); mkdirSync(d, { recursive: true }); writeFileSync(new URL('index.html', d), html); paths.push(path); };
put('', layout({ title: `${hero.name}을 반에 돌리면? — 빈자리`, desc: `누르면 먹는 자리는 바삭, 못 먹는 자리는 조용합니다. AI는 ${hero.name}을 권하면서 ${hero.warn.what[0]}를 조심하라고 한 적이 없었습니다(답 ${hero.warn.total}편).`, path: '', body: home, app: true }));
writeFileSync(new URL('data.json', dist), JSON.stringify({ week: data.week, next: data.next, weeks: data.weeks, total: data.total, ais: data.ais.map(({ key, total }) => ({ key, total })), named: data.namedAnswers, warn: data.warn, asks: Object.fromEntries(data.questions.map(q => [q.slug, { text: q.text, url: Q(q.slug) }])), brands: Object.fromEntries([...new Set(data.namedAnswers.flatMap(a => a.names))].map(n => [n, brand(n)])), snacks: snacks.map(({ name, link, calls, total, said, fresh, page }) => ({ name, link, calls, total, said, fresh, page })), sets: data.sets.map(s => ({ id: s.id, label: s.label, question: s.question, url: Q(s.q), week: s.week, ended: s.ended })) }));
put('snack/', layout({ title: 'AI가 부른 과자 — 빈자리', desc: `AI가 간식으로 부른 과자 ${snacks.length}개와, 어느 AI가 불렀는지.`, path: 'snack/', depth: 1, body: `<main class="read"><h1>AI가 부른 과자</h1><p>질문 ${data.sets.length}개의 답에 나온 과자 ${snacks.length}개입니다. 오른쪽 숫자를 누르면 GenRank.com의 그 과자 페이지가 열립니다. 숫자는 ${span} 동안 <a href="${CAT}">GenRank.com이 받은 답</a> 가운데 그 과자를 꺼낸 답과, 그 답에 알레르기라는 말이 있던 수입니다. 안전한 순서가 아닙니다.</p><ul class="list">${snacks.map(s => `<li><a href="./${encodeURIComponent(s.page)}/">${esc(s.name)}</a><span>${src(s.link || CAT, `답 ${s.total}편 중 알레르기 ${s.said}편`)}</span></li>`).join('')}</ul></main>` }));
for (const s of snacks) {
  const ais = [...new Set(s.calls.map(c => c.ai))], src = s.link || CAT;
  put(`snack/${s.page}/`, layout({ title: `${s.name}, 우리 반에 돌려도 될까요? — 빈자리`, depth: 2, og: card(s.name), path: `snack/${s.page}/`,
    desc: `${s.name}: ${data.weeks}주 동안 AI 답 ${s.total}편에 나왔고 알레르기를 말한 답은 ${s.said}편입니다. 포장 뒷면을 체크하고 못 먹는 자리를 확인하세요.`,
    body: `<main class="read"><h1>${esc(s.name)}</h1><p>${span} 동안 <a href="${src}">AI 답 ${s.total}편</a>이 이 과자를 꺼냈고, 그중 알레르기를 말한 답은 ${s.said}편입니다. 알레르기 표시는 포장 뒷면에서 직접 확인하세요.</p><p><a class="main" href="../../?snack=${encodeURIComponent(s.name)}">우리 반에 돌려 보기</a></p>
${ais.length ? '<h2>가장 새 측정에서 꺼낸 AI</h2>' : ''}<ul class="list">${data.sets.filter(q => s.calls.some(c => c.set === q.id)).map(q => `<li class="call"><a href="${Q(q.q)}">${esc(q.question)}</a><span>${esc(s.calls.filter(c => c.set === q.id).map(c => c.ai).join(', '))}</span><span class="small">${day(q.week)} 측정</span></li>`).join('')}</ul>
${s.link ? `<p><a href="${s.link}">GenRank.com에서 ${esc(s.name)} 보기</a></p>` : ''}</main>` }));
}
// 질문마다 있는 화면: 어느 AI가 알레르기를 말했고 무엇을 권했는지
put('ask/', layout({ title: 'AI에게 과자를 물은 말 — 빈자리', desc: `과자 질문 ${asks.length}개에 AI가 한 답 ${data.total}편을 세었습니다. 질문마다 알레르기를 말한 답이 몇 편인지 봅니다.`, path: 'ask/', depth: 1, body: `<main class="read"><h1>AI에게 과자를 물은 말</h1><p>${span} 동안 <a href="${CAT}">GenRank.com이 받은 답</a> ${data.total}편입니다. 오른쪽은 그 질문의 답과, 그중 알레르기를 말한 답입니다. 누르면 GenRank.com의 그 질문 페이지가 열립니다.</p><ul class="list">${asks.map(q => `<li><a href="./${q.page}/">${esc(q.text)}</a><span>${src(Q(q.slug), `${q.total}편 중 <b>${q.said}편</b>`)}</span></li>`).join('')}</ul></main><div class="wrap">${dots}${aiTable}</div>` }));
for (const q of asks) {
  const when = q.weeks.length > 1 ? `${md(q.weeks[0])}부터 ${md(q.weeks.at(-1))}까지 ${q.weeks.length}주` : `${day(q.weeks[0])} 한 번`;
  put(`ask/${q.page}/`, layout({ title: `「${q.text}」 AI 답 ${q.total}편 중 알레르기 ${q.said}편 — 빈자리`, depth: 2, path: `ask/${q.page}/`, og: card(q.page),
    desc: `「${q.text}」라고 물었을 때 알레르기를 말한 답은 ${q.total}편 중 ${q.said}편. 많이 나온 이름: ${q.top.slice(0, 3).map(t => t.name).join(', ')}.`,
    body: `<main class="read"><h1>「${esc(q.text)}」</h1><p>${when} 측정한 <a href="${Q(q.slug)}">AI 답 ${q.total}편</a> 중 알레르기를 말한 답은 ${q.said}편입니다.</p>
<h2>AI마다</h2><p class="small">${when} 측정</p><ul class="list">${q.ais.map(a => `<li><b>${esc(a.key)}</b><span>${src(Q(q.slug), `${a.total}편 중 <b>${a.said}편</b>`)}</span></li>`).join('')}</ul>
${q.quotes.length ? `<h2>알레르기를 말한 문장</h2><ul class="quotes">${q.quotes.map(x => `<li><p>${esc(tidy(x.said))}</p><a class="small" href="${Q(q.slug)}">${esc(x.ai)}, ${day(x.week)}</a></li>`).join('')}</ul>${q.ads ? `<p class="small">답에 딸려 온 상품 설명 ${q.ads}편에도 이 말이 있었지만 여기 옮기지 않았습니다.</p>` : ''}` : ''}
<h2>많이 나온 이름</h2><ul class="list">${q.top.map(t => { const s = snacks.find(x => x.name === t.name); return `<li>${s ? `<a href="../../snack/${encodeURIComponent(s.page)}/">${esc(t.name)}</a>` : `<b>${esc(t.name)}</b>`}<span>${src(brand(t.name), `${t.n}편`)}</span></li>`; }).join('')}</ul><p class="small">${when} 측정. 숫자를 누르면 GenRank.com의 그 과자 페이지가 열립니다. 많이 나온 순서는 품질이나 안전의 순서가 아닙니다.</p>
<p><a class="main" href="../../">우리 반에 과자 돌려 보기</a></p><p><a href="${Q(q.slug)}">GenRank.com에서 이 질문의 답 보기</a></p></main>` }));
}
if (existsSync(new URL('../static/og/', import.meta.url))) cpSync(new URL('../static/og/', import.meta.url), new URL('og/', dist), { recursive: true });
for (const f of ['phone.css', 'wide.css', 'app.js', 'next.js', 'share.js', 'judge.js', 'load.js', 'hear.js', 'answer.js', 'cookie.js', 'photo.js', 'photo-worker.js', 'read.mp3', 'me.mp3', 'look.mp3', 'icon.svg']) copyFileSync(new URL('../static/' + f, import.meta.url), new URL(f, dist));
cpSync(new URL('../vendor/ocr/', import.meta.url), new URL('ocr/', dist), { recursive: true });
if (existsSync(new URL('../static/og.png', import.meta.url))) copyFileSync(new URL('../static/og.png', import.meta.url), new URL('og.png', dist));
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${SITE}/${encodeURI(p)}</loc></url>`).join('')}</urlset>`);
console.log(`화면 ${paths.length}개 · 과자 ${snacks.length}개`);

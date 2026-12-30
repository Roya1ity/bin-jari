// 과자와 질문마다 공유 그림(1200x630)을 만들어 static/og/에 둔다. 이미 있는 것은 건너뛴다. 숫자는 주마다 바뀌어 넣지 않는다.
// 이 컴퓨터의 크롬을 쓴다(Node.js 22 이상). 그림이 없는 새 과자는 static/og.png가 대신 나온다.
import { spawn } from 'node:child_process'; import { mkdirSync, mkdtempSync, existsSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { snacks, asks, file } from './build.mjs';
import { COOKIE } from '../static/cookie.js';
const out = new URL('../static/og/', import.meta.url), port = 9437, nap = ms => new Promise(r => setTimeout(r, ms)); mkdirSync(out, { recursive: true });
const todo = [...snacks.map(s => [s.name, s.name, '우리 반에 돌려도 될까요?']), ...asks.map(q => [q.page, `「${q.text}」`, '알레르기를 말한 AI는 몇 곳일까요?'])].map(([id, big, small]) => ({ to: new URL(encodeURIComponent(file(id)) + '.jpg', out), big, small })).concat({ to: new URL('../static/og.png', import.meta.url), big: '오징어땅콩을 반에 돌리면?', small: '먹는 자리는 바삭, 못 먹는 자리는 조용' }).filter(t => !existsSync(t.to));
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const p = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'og-')), 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 60 && !tab; i++) { await nap(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
const cmd = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = expression => cmd('Runtime.evaluate', { expression, awaitPromise: true });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
const html = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/fonts-archive/LINESeedKR/subsets/LINESeedKR-dynamic-subset.css"><style>*{margin:0;box-sizing:border-box}body{height:630px;padding:0 72px;display:grid;grid-template-columns:1fr 400px;gap:56px;align-items:center;background:#ffd21f;color:#1c1a17;font-family:"LINE Seed KR";font-weight:700;letter-spacing:-.03em;word-break:keep-all;overflow-wrap:anywhere}h1{line-height:1.25}p{font-size:34px;margin-top:28px}div div{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}i{aspect-ratio:1}svg{display:block;width:100%}.dough,.crumbs{fill:#a4540f}.holes{fill:#7f3d07}.bites{display:none}i:not(.left) :is(.dough,.holes),.left .crumbs{display:none}</style><section><h1></h1><p></p></section><div><div>${Array.from({ length: 20 }, (_, i) => `<i${[6, 13, 16].includes(i) ? ' class="left"' : ''}>${COOKIE.replace('class="crumbs"', `class="crumbs" transform="rotate(${i * 67 % 360} 50 50)"`)}</i>`).join('')}</div></div>`;
await js(`document.write(${JSON.stringify(html)});document.close()`); await nap(1500);
for (const t of todo) {
  await js(`(async()=>{const h=document.querySelector('h1');h.textContent=${JSON.stringify(t.big)};document.querySelector('p').textContent=${JSON.stringify(t.small)};let z=88;do h.style.fontSize=(z-=4)+'px';while(z>40&&(h.offsetHeight>380||h.scrollWidth>h.clientWidth));await document.fonts.ready;await new Promise(r=>setTimeout(r,60));await document.fonts.ready})()`);
  writeFileSync(t.to, Buffer.from((await cmd('Page.captureScreenshot', String(t.to).endsWith('.png') ? { format: 'png' } : { format: 'jpeg', quality: 80 })).data, 'base64'));
}
console.log(`공유 그림 ${todo.length}개`); await cmd('Browser.close').catch(() => {}); p.kill(); process.exit(0);

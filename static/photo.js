// 포장 사진에서 글자를 읽어 알레르기 재료를 찾는다. 사진은 기기 밖으로 나가지 않는다.
// 글자 읽기는 PP-OCRv5(PaddleOCR, Apache-2.0) 모델을 ONNX Runtime Web(MIT)으로 돌린다. 앞뒤 계산(바로 세우기, 글줄 찾기, 자르기, 판정)은 이 파일이 한다.
// 그림은 { data: RGBA, w, h }로만 다뤄서 화면과 시험(Node)이 같은 코드를 쓴다.
import { ALLERGENS } from './judge.js';

// 기울기: 작게 줄인 흑백 그림의 테두리 점을 여러 각도로 눌러 보고, 글줄이 가장 또렷한 각도를 고른다.
// 글줄을 반듯한 네모로 자르므로 4도만 기울어도 재료를 놓친다(잰 값). 그래서 읽기 전에 꼭 세운다.
export function skew(img, max = 30) {
  const k = Math.min(1, 700 / Math.max(img.w, img.h)), w = Math.round(img.w * k), h = Math.round(img.h * k), g = new Float32Array(w * h), s = resize(img, 0, 0, img.w, img.h, w, h).data;
  for (let i = 0; i < g.length; i++) g[i] = s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11;
  const d = new Float32Array(w * h); let sum = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; sum += d[i] = Math.abs(g[i + 1] - g[i - 1]) + Math.abs(g[i + w] - g[i - w]); }
  const cut = sum / d.length * 2.2, all = []; for (let i = 0; i < d.length; i++) if (d[i] > cut) all.push(i);
  const step = Math.max(1, Math.floor(all.length / 24000)), pts = all.filter((_, i) => i % step === 0);
  const score = a => { const sn = Math.sin(a * Math.PI / 180), cs = Math.cos(a * Math.PI / 180), b = new Float32Array(2 * (w + h)); for (const i of pts) b[Math.round(Math.floor(i / w) * cs - (i % w) * sn) + w]++; let q = 0; for (let i = 1; i < b.length; i++) q += (b[i] - b[i - 1]) ** 2; return q; };
  let best = 0, top = -1; const tryAt = a => { const v = score(a); if (v > top) { top = v; best = a; } };
  for (let a = -max; a <= max; a++) tryAt(a);
  const near = best; for (let a = near - .8; a <= near + .8; a += .2) tryAt(a);
  return Math.abs(best) > max - 1 ? 0 : best; // 끝까지 갔으면 못 잰 것이다(둥근 컵). 세우지 않고 그대로 읽는다
}

export function rotate(img, deg) {
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), w = Math.ceil(Math.abs(img.w * c) + Math.abs(img.h * s)), h = Math.ceil(Math.abs(img.w * s) + Math.abs(img.h * c)), out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - w / 2, dy = y - h / 2, u = dx * c + dy * s + img.w / 2 - .5, v = dy * c - dx * s + img.h / 2 - .5, x0 = Math.floor(u), y0 = Math.floor(v), o = (y * w + x) * 4; out[o + 3] = 255;
    if (x0 < 0 || y0 < 0 || x0 >= img.w - 1 || y0 >= img.h - 1) { out[o] = out[o + 1] = out[o + 2] = 34; continue; }
    const fx = u - x0, fy = v - y0, i = (y0 * img.w + x0) * 4, j = i + img.w * 4;
    for (let k = 0; k < 3; k++) out[o + k] = (img.data[i + k] * (1 - fx) + img.data[i + 4 + k] * fx) * (1 - fy) + (img.data[j + k] * (1 - fx) + img.data[j + 4 + k] * fx) * fy;
  }
  return { data: out, w, h };
}

// 그림의 한 네모를 W x H로. 줄일 때는 겹치는 점을 평균 내고, 늘릴 때는 사이를 잇는다.
export function resize(img, x0, y0, bw, bh, W, H, slope = 0) {
  const out = new Uint8ClampedArray(W * H * 4), sx = bw / W, sy = bh / H, nx = Math.max(1, Math.round(sx)), ny = Math.max(1, Math.round(sy)), D = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
      const u = Math.min(img.w - 1, Math.max(0, x0 + (x + (p + .5) / nx) * sx - .5)), v = Math.min(img.h - 1, Math.max(0, y0 + (y + (q + .5) / ny) * sy - .5 + slope * ((x + (p + .5) / nx) * sx - bw / 2))), a = Math.floor(u), c = Math.floor(v), fx = u - a, fy = v - c, i = (c * img.w + a) * 4, i2 = i + (a < img.w - 1 ? 4 : 0), j = c < img.h - 1 ? img.w * 4 : 0;
      const A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, E = fx * fy;
      r += D[i] * A + D[i2] * B + D[i + j] * C + D[i2 + j] * E; g += D[i + 1] * A + D[i2 + 1] * B + D[i + j + 1] * C + D[i2 + j + 1] * E; b += D[i + 2] * A + D[i2 + 2] * B + D[i + j + 2] * C + D[i2 + j + 2] * E;
    }
    const n = nx * ny, o = (y * W + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return { data: out, w: W, h: H };
}

// 두 번째로 읽을 때는 명암을 넓힌다. 같은 사진을 다르게 두 번 읽어 견주려는 것이다.
export function stretch(img) {
  const n = new Uint32Array(256), D = img.data; for (let i = 0; i < D.length; i += 4) n[(D[i] * 77 + D[i + 1] * 151 + D[i + 2] * 28) >> 8]++;
  const at = f => { let s = 0, i = 0; for (; i < 255 && (s += n[i]) < f * D.length / 4; i++); return i; }, lo = at(.01), hi = Math.max(lo + 40, at(.99)), k = 255 / (hi - lo), out = new Uint8ClampedArray(D.length);
  for (let i = 0; i < D.length; i += 4) { out[i] = (D[i] - lo) * k; out[i + 1] = (D[i + 1] - lo) * k; out[i + 2] = (D[i + 2] - lo) * k; out[i + 3] = 255; }
  return { data: out, w: img.w, h: img.h };
}

// 글자일 확률 그림에서 이어진 덩어리를 글줄로 묶는다. 봉지는 휘어 있어 줄마다 기울기가 달라서, 줄의 기울기(slope)를 따로 잰다.
export function boxes(map, w, h) {
  const seen = new Uint8Array(w * h), out = [], st = [];
  for (let i0 = 0; i0 < map.length; i0++) {
    if (seen[i0] || map[i0] < .3) continue;
    let x1 = w, x2 = 0, sum = 0; const px = []; st.push(i0); seen[i0] = 1;
    while (st.length) { const i = st.pop(), x = i % w, y = (i - x) / w; px.push(i); sum += map[i]; if (x < x1) x1 = x; if (x > x2) x2 = x;
      for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]]) if (ok && !seen[j] && map[j] >= .3) { seen[j] = 1; st.push(j); } }
    const n = px.length, bw = x2 - x1 + 1; if (n < 12 || sum / n < .55) continue;
    let mx = 0, my = 0, xx = 0, xy = 0; for (const i of px) { mx += i % w; my += Math.floor(i / w); } mx /= n; my /= n;
    for (const i of px) { const dx = i % w - mx; xx += dx * dx; xy += dx * (Math.floor(i / w) - my); }
    let slope = xx ? xy / xx : 0, lo = 1e9, hi = -1e9; if (bw < 40 || Math.abs(slope) > .35) slope = 0;
    for (const i of px) { const d = Math.floor(i / w) - my - slope * (i % w - mx); if (d < lo) lo = d; if (d > hi) hi = d; }
    const bh = hi - lo + 1; if (bh < 4) continue;
    const pad = bw * bh * PAD / (2 * (bw + bh)), mid = (x1 + x2) / 2; // 모델은 글자보다 조금 안쪽만 칠하므로 둘레를 넓힌다
    out.push({ x: x1 - pad, y: my + slope * (mid - mx) + lo - pad, w: bw + 2 * pad, h: bh + 2 * pad, slope });
  }
  return out;
}
const PAD = 1.6;

// 위에서 아래로, 같은 줄이면 왼쪽부터.
export function order(list) {
  const rows = []; for (const b of [...list].sort((a, c) => a.y + a.h / 2 - c.y - c.h / 2)) { const m = b.y + b.h / 2, r = rows.find(r => Math.abs(r.m - m) < Math.min(r.h, b.h) * .45); if (r) { r.l.push(b); r.m = (r.m * (r.l.length - 1) + m) / r.l.length; } else rows.push({ m, h: b.h, l: [b] }); }
  return rows.sort((a, b) => a.m - b.m).map(r => r.l.sort((a, b) => a.x - b.x));
}

const tensor = (img, mean, std) => { const n = img.w * img.h, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) t[k * n + i] = (img.data[i * 4 + 2 - k] / 255 - mean[k]) / std[k]; return t; };
// ort: onnxruntime. det, rec: 불러온 모델. dict: 글자 목록(첫 줄은 빈칸 표시).
export function reader({ ort, det, rec, dict }) {
  const run = async (s, t, dims) => { const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', t, dims) }); return r[s.outputNames[0]]; };
  return async function read(img, side) {
    const k = side / Math.max(img.w, img.h), W = Math.max(32, Math.round(img.w * k / 32) * 32), H = Math.max(32, Math.round(img.h * k / 32) * 32);
    const m = await run(det, tensor(resize(img, 0, 0, img.w, img.h, W, H), [.485, .456, .406], [.229, .224, .225]), [1, 3, H, W]);
    const rows = order(boxes(m.data, W, H).map(b => ({ x: b.x * img.w / W, y: b.y * img.h / H, w: b.w * img.w / W, h: b.h * img.h / H, slope: b.slope * (img.h / H) / (img.w / W) })));
    const lines = [];
    for (const row of rows) { const parts = []; for (const b of row) {
      const w = Math.min(4800, Math.max(48, Math.ceil(b.w * 48 / b.h / 16) * 16)), o = await run(rec, tensor(resize(img, b.x, b.y, b.w, b.h, w, 48, b.slope), [.5, .5, .5], [.5, .5, .5]), [1, 3, 48, w]), [, T, N] = o.dims;
      let s = '', last = 0; for (let t = 0; t < T; t++) { let c = 0, v = -1; for (let j = 0; j < N; j++) if (o.data[t * N + j] > v) { v = o.data[t * N + j]; c = j; } if (c && c !== last) s += dict[c] ?? ''; last = c; }
      if (s.trim()) parts.push(s.trim());
    } if (parts.length) { const x = row[0].x, y = Math.min(...row.map(b => b.y)); lines.push({ text: parts.join(' '), x, y, w: Math.max(...row.map(b => b.x + b.w)) - x, h: Math.max(...row.map(b => b.y + b.h)) - y }); } }
    return lines;
  };
}

const WORD = { 메밀: /메밀/, 땅콩: /땅콩|피넛/, 호두: /호두/, 대두: /대두|콩기름|콩가루/, 우유: /우유|분유|유청|치즈|버터/, 알류: /계란|달걀|난류|난백|난황|전란|알류/, 밀: /밀가루|소맥|통밀|(?<![가-힣])밀(?![가-힣])/, 새우: /새우/, 게: /꽃게|게살|(?<![가-힣])게(?![가-힣])/, 오징어: /오징어/, 조개류: /조개|전복|홍합|(?<![가-힣])굴(?![가-힣])/, 고등어: /고등어/, 돼지고기: /돼지고기|돈육/, 쇠고기: /쇠고기|소고기|우육/, 닭고기: /닭고기|계육/, 복숭아: /복숭아/, 토마토: /토마토/, 아황산류: /아황산/, 잣: /(?<![가-힣])잣(?![가-힣])/ };
// 쉼표를 못 읽어 「대두밀함유」로 붙어도 한 글자 재료(밀, 게, 잣, 굴)를 떼어 내게, 긴 재료 이름 앞뒤를 먼저 띄운다.
const apart = s => s.replace(/메밀|땅콩|호두|대두|우유|계란|달걀|난류|알류|새우|오징어|조개류?|고등어|돼지고기|쇠고기|소고기|닭고기|복숭아|토마토|아황산류?|함유/g, ' $& ');
const find = s => ALLERGENS.filter(a => WORD[a]?.test(apart(s)));
// 「함유」까지는 들어 있음, 그 뒤 「시설 · 혼입」까지는 섞일 수 있음.
// 「함유」 칸을 못 찾았거나 그 앞에서 재료를 하나도 못 찾으면 found가 거짓이고, 칸 안에 모르는 글자가 끼어 있으면 odd에 담는다(「대두, 일 함유」의 「일」).
export function parsePhoto(text) {
  const s = text.replace(/페[가-힣]{2,5}\s*함유/g, ' '), ends = [...s.matchAll(/함유/g)], mark = [...s.matchAll(/시설|혼입/g)].at(-1), fac = mark && (!ends.length || ends[0].index < mark.index) ? mark : null, end = ends.filter(m => !fac || m.index < fac.index).at(-1);
  const contains = find(end ? s.slice(0, end.index) : s), facility = fac ? find(s.slice(end ? end.index : 0, fac.index)).filter(a => !contains.includes(a)) : [];
  const words = end ? apart(s.slice(0, end.index).replace(/\([^()]{0,30}\)/g, ' ')).split(/[^가-힣A-Za-z0-9]+/).filter(Boolean).slice(-24).reverse() : [], odd = []; let hit = 0;
  for (let i = 0; i < words.length; i++) { if (find(words[i]).length) { hit++; continue; } if (words.slice(i + 1, i + 3).some(w => find(w).length)) odd.push(words[i]); else break; }
  return { found: !!end && hit > 0, contains, facility, odd };
}
// 두 번 읽은 것을 합친다. 한 번이라도 나온 재료는 남기고, 두 번이 똑같고 모르는 글자도 없을 때만 sure다.
export function merge(a, b) {
  const both = k => ALLERGENS.filter(x => a[k].includes(x) || b[k].includes(x)), contains = both('contains');
  return { contains, facility: both('facility').filter(x => !contains.includes(x)), found: a.found || b.found, sure: a.found && b.found && !a.odd.length && !b.odd.length && a.contains.join() === b.contains.join() };
}
// 사람이 눈으로 견줄 수 있게 「함유」가 적힌 줄 둘레를 사진에서 잘라 준다.
export function cutout(img, lines) {
  const at = lines.findLastIndex(l => /함유/.test(l.text) && !/페[가-힣]{2,5}\s*함유/.test(l.text)); if (at < 0) return null;
  const l = lines[at], h = l.h, y0 = Math.max(0, Math.round(l.y - h * 1.2)), y1 = Math.min(img.h, Math.round(l.y + h * 1.5)), x0 = Math.max(0, Math.round(l.x - h)), x1 = Math.min(img.w, Math.round(l.x + l.w + h));
  const k = Math.min(3, 900 / (x1 - x0)); return resize(img, x0, y0, x1 - x0, y1 - y0, Math.round((x1 - x0) * k), Math.round((y1 - y0) * k));
}
export async function readPack(read, img, step = () => {}) {
  const a = skew(img), up = Math.abs(a) > .5 ? rotate(img, -a) : img; step(1);
  const t = l => parsePhoto(l.map(x => x.text).join('\n')), one = await read(up, 960), a1 = t(one); step(2);
  const second = a1.found ? up : img, two = await read(stretch(second), 1280); // 세워서 못 찾았으면 세우지 않은 채로 다시 읽는다
  return { ...merge(a1, t(two)), cut: cutout(up, one) || cutout(second, two) };
}

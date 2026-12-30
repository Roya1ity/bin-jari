// 자리마다 놓이는 과자 한 개. 먹는 자리는 세 번 베어 물려 부스러기만 남고, 못 먹는 자리는 처음 모양 그대로 남는다.
const at = (r, k, n) => `${(50 + r * Math.cos(2 * Math.PI * k / n)).toFixed(1)}" cy="${(50 + r * Math.sin(2 * Math.PI * k / n)).toFixed(1)}"`;
const ring = (n, r, size) => Array.from({ length: n }, (_, k) => `<circle cx="${at(r, k, n)} r="${size}"/>`).join('');
export const COOKIE = `<svg class="cookie" viewBox="0 0 100 100" aria-hidden="true"><g class="dough"><circle cx="50" cy="50" r="42"/>${ring(18, 42, 7.5)}</g><g class="holes">${ring(12, 36, 2)}</g><g class="bites"><circle cx="88" cy="20" r="27"/><circle cx="14" cy="26" r="30"/><circle cx="62" cy="88" r="36"/></g><g class="crumbs"><circle cx="22" cy="80" r="4"/><circle cx="33" cy="89" r="2.5"/><circle cx="80" cy="76" r="3.5"/><circle cx="71" cy="88" r="2.5"/></g></svg>`;
// 먹는 순서. 줄 맞춰 먹지 않고 여기저기서 바삭거린다. 반이 커도 3초 안에 끝난다.
export const BITE = 170, SPAN = 2600;
export function munch(seats) {
  const eat = seats.filter(s => s.state === 'ok').map(s => s.i).sort((a, b) => (a * 7 + 3) % 37 - (b * 7 + 3) % 37);
  const gap = Math.min(150, SPAN / (eat.length || 1));
  return eat.map((i, k) => ({ i, at: Math.round(k * gap) }));
}

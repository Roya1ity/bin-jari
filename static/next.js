// 과자를 돌린 다음 할 일을 차례로 정한다. 화면은 app.js의 drawResult가 이 순서 그대로 그리고, 지금 할 것 하나만 검은 단추로 둔다.
//   1 포장 뒷면 확인하기 → 2 못 먹는 자리에 줄 과자 정하기 → 3 선생님께 보내기(받은 사람은 되돌려 보내기) → 4 전날 저녁에 한 번 더 보기
export function nextSteps({ kids, stuck, checked, filled, guest, nextWeek }) {
  if (!kids) return [{ id: 'seats', title: '알레르기가 있는 자리 누르기', how: '아직 아무 자리에도 알레르기가 없습니다.', done: false }, send(guest), again(nextWeek)];
  return [
    { id: 'back', title: '포장 뒷면 확인하기', how: checked ? `${checked}에 체크했습니다.` : '이름에 안 적힌 재료는 포장에만 있습니다.', done: !!checked },
    ...(stuck ? [{ id: 'swap', title: '못 먹는 자리에 줄 과자 정하기', how: '', done: filled }] : []),
    send(guest), again(nextWeek),
  ];
}
const send = guest => guest ? { id: 'send', title: '고친 반 되돌려 보내기', how: '모르는 알레르기를 자리에 적었으면 보낸 분에게 다시 보내 주세요.', done: false }
  : { id: 'send', title: '선생님께 보내기', how: '받은 분도 같은 반에 과자를 돌려 보고, 모르는 자리를 고쳐 되돌려 보낼 수 있습니다. 이름은 담기지 않습니다.', done: false };
const again = nextWeek => ({ id: 'again', title: '전날 저녁에 한 번 더 보기', how: nextWeek ? `AI 답은 주마다 다시 받습니다. 다음은 ${nextWeek}입니다.` : '', done: false });
// 지금 할 것: 아직 안 한 것 가운데 첫째
export const nowStep = steps => steps.findIndex(s => !s.done);

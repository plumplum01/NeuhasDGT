/**
 * 스토리보드 흐름 = 하나의 phase 상태 머신.
 *
 *  empty      빈 책상
 *  arriving   공문서가 고양이를 태운 채 하늘에서 내려옴           (S1)
 *  onPaper    고양이가 종이 위에서 안 비킴. 종이를 3번 당겨야 함    (S2)
 *  revealing  고양이가 기지개 켜고 책상으로 비켜 앉음. 꼬리가 13번째 줄에서 빠짐
 *  revealed   공문서 전체 공개. 보따리 탭 대기
 *  zeroG      보따리가 풀리며 무중력. 주운 물건이 떠다님          (S3)
 *  batting    고양이가 물건 하나를 앞발로 툭 침
 *  gravity    중력 복귀. 나머지는 보따리로, 하나는 붙임 칸으로 떨어짐
 *  placed     행운 아이템이 붙임 칸에 놓임, 꼬리표가 타이핑됨
 *  leaving    고양이가 보따리를 들고 점으로 흩어짐                (S4)
 *  margin     여백에 손글씨 코멘트 가능 (본론 밖)
 *
 *  무중력은 zeroG ~ gravity 구간에서만 쓴다. (원칙: 떠오르는 건 고양이가 주운 것들뿐)
 */

export type Phase =
  | 'empty'
  | 'arriving'
  | 'onPaper'
  | 'revealing'
  | 'revealed'
  | 'zeroG'
  | 'batting'
  | 'gravity'
  | 'placed'
  | 'leaving'
  | 'margin'

/** 종이를 몇 번 당겨야 고양이가 비키는지 */
export const PULLS_TO_REVEAL = 3

/** 자동으로 넘어가는 phase와 대기 시간(ms). reduced motion이면 짧게. */
export function autoAdvance(phase: Phase, reduced: boolean): [number, Phase] | null {
  switch (phase) {
    case 'empty':
      return [500, 'arriving']
    case 'revealing':
      return [reduced ? 500 : 1400, 'revealed']
    case 'zeroG':
      return [reduced ? 600 : 2200, 'batting']
    case 'batting':
      return [reduced ? 300 : 900, 'gravity']
    case 'placed':
      return [1800, 'leaving']
    case 'leaving':
      return [1400, 'margin']
    default:
      return null
  }
}

export const isZeroG = (p: Phase) => p === 'zeroG' || p === 'batting'
export const hasField = (p: Phase) => p === 'zeroG' || p === 'batting' || p === 'gravity'
export const isPlaced = (p: Phase) => p === 'placed' || p === 'leaving' || p === 'margin'
export const catOnPaper = (p: Phase) => p === 'empty' || p === 'arriving' || p === 'onPaper'
export const bundleVisible = (p: Phase) =>
  p === 'revealing' || p === 'revealed' || hasField(p) || p === 'placed' || p === 'leaving'

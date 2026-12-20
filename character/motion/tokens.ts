/**
 * 모션 토큰. 감도 조절은 여기서만 한다.
 *
 * 원칙
 * - 무중력: 느리고 저항이 적다 (damping 높음, 바운스 부드러움)
 * - 중력 복귀: 짧고 단단하다 (g 큼, 반발 낮음)
 *
 * px 값은 기준 폭 440px 기준이며, 실제 화면 폭에 비례해 스케일된다.
 */
export const BASE_WIDTH = 440

export const MOTION = {
  arrival: {
    /** 종이+고양이가 하늘에서 내려오는 시간(s) */
    duration: 2.6,
    swayX: ['0%', '-5%', '4%', '-2%', '0%'],
    swayRotate: [-9, 6, -4, 1.5, 0],
  },
  pull: {
    /** 드래그로 1회 당김으로 인정되는 거리(px) */
    threshold: 40,
    /** 당김 횟수별 종이 탄성: 1회차는 같이 딸려옴, 2회차는 고양이가 버팀 */
    elastic: [0.5, 0.1, 0.45],
  },
  zeroG: {
    /** 보따리에서 튀어나오는 초기 속도 범위(px/s) */
    launchSpeed: [140, 270] as const,
    /** 프레임당 감쇠 (60fps 기준). 1에 가까울수록 오래 떠다님 */
    damping: 0.985,
    /** 표류 가속도(px/s^2). 멈추지 않고 계속 둥실거리게 함 */
    drift: 32,
    /** 벽 반발 계수 */
    restitution: 0.7,
    /** 고양이가 친 물건이 붙임 칸 위로 끌려가는 스프링 */
    batSpring: { k: 22, dampingRatio: 0.75, hoverAbove: 70 },
  },
  gravity: {
    /** 중력 가속도(px/s^2) */
    g: 2400,
    /** 붙임 칸 착지 반발 */
    restitution: 0.28,
    /** 이 속도 이하로 튀면 착지로 판정(px/s) */
    restSpeed: 140,
  },
  itemSize: 44,
} as const

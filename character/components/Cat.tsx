import { useMemo } from 'react'
import { motion, type MotionValue, type TargetAndTransition, type Transition, type Variants } from 'framer-motion'

/**
 * 고양이자리 고양이 (플레이스홀더 일러스트).
 * - 대사 없음. 성격은 포즈와 동작으로만 표현한다.
 * - 몸 위의 점과 선 = 원래 별자리였던 흔적.
 */
export type CatPose =
  | 'loaf'     // 종이 위 식빵 자세
  | 'resist'   // 앞발로 종이 꾹 누르고 버팀
  | 'stretch'  // 귀찮다는 듯 기지개
  | 'sit'      // 책상에 비켜 앉음
  | 'float'    // 무중력에서 둥실
  | 'bat'      // 앞발로 물건 툭
  | 'tend'     // 보따리를 앞발로 툭툭 건드림 (열어 보라는 신호)
  | 'reach'    // 같은 자세, 움직임 줄이기 설정용 정지 버전
  | 'dissolve' // 점으로 흩어지며 떠남
  | 'gone'

export type CatLayout = {
  left: string | string[]
  top: string | string[]
  width: string | string[]
} & TargetAndTransition

const body: Variants = {
  loaf: { rotate: 0, scaleX: 1, scaleY: 1, y: 0, opacity: 1, transition: { duration: 0.3 } },
  resist: {
    rotate: -5, scaleX: 1.04, scaleY: 0.96, y: 0, opacity: 1,
    transition: { type: 'spring', stiffness: 320, damping: 16 },
  },
  stretch: {
    scaleX: [1, 1.16, 1], scaleY: [1, 0.8, 1], rotate: 0, y: 0, opacity: 1,
    transition: { duration: 0.55, ease: 'easeInOut' },
  },
  sit: {
    rotate: 0, scaleX: 1, scaleY: 1, y: 0, opacity: 1,
    transition: { type: 'spring', stiffness: 260, damping: 14 },
  },
  float: {
    y: [0, -8, 0], rotate: [-2, 2, -2], scaleX: 1, scaleY: 1, opacity: 1,
    transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
  },
  bat: {
    rotate: [0, -7, 5, 0], y: -6, scaleX: 1, scaleY: 1, opacity: 1,
    transition: { duration: 0.6 },
  },
  tend: {
    rotate: [0, -5, 0, 0], y: [0, -1, 0, 0], scaleX: 1, scaleY: 1, opacity: 1,
    transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut', times: [0, 0.35, 0.5, 1] },
  },
  reach: { rotate: -3, y: 0, scaleX: 1, scaleY: 1, opacity: 1, transition: { duration: 0.2 } },
  dissolve: {
    opacity: 0, scaleX: 0.85, scaleY: 0.85, y: -10,
    transition: { duration: 0.8, delay: 0.2 },
  },
  gone: { opacity: 0, transition: { duration: 0 } },
}

const paw: Variants = {
  loaf: { opacity: 0, x: 0, y: 0, rotate: 0 },
  resist: { opacity: 1, x: -6, y: 1, rotate: 0, transition: { type: 'spring', stiffness: 400, damping: 18 } },
  stretch: { opacity: 0 },
  sit: { opacity: 0 },
  float: { opacity: 0 },
  bat: {
    opacity: [0, 1, 1, 0], x: [0, -10, -18, 0], y: [0, -18, -6, 0], rotate: [0, -35, 10, 0],
    transition: { duration: 0.6 },
  },
  tend: {
    opacity: 1, x: [0, -30, -30, 0], y: [0, -6, -3, 0], rotate: [0, -8, -8, 0],
    transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut', times: [0, 0.35, 0.5, 1] },
  },
  reach: { opacity: 1, x: -26, y: -4, rotate: -8, transition: { duration: 0.2 } },
  dissolve: { opacity: 0 },
  gone: { opacity: 0 },
}

const OPEN_EYES: CatPose[] = ['sit', 'float', 'bat', 'tend', 'reach']
/** 보따리 쪽(왼쪽)을 바라보는 포즈 */
const LOOKS_LEFT: CatPose[] = ['tend', 'reach']

export function Cat({
  pose,
  layout,
  layoutTransition,
  x,
}: {
  pose: CatPose
  layout: CatLayout
  layoutTransition: Transition
  x: MotionValue<number>
}) {
  const particles = useMemo(
    () =>
      DOTS.map(([cx, cy]) => ({
        cx,
        cy,
        dx: (Math.random() - 0.5) * 120,
        dy: -60 - Math.random() * 120,
        delay: Math.random() * 0.3,
      })),
    [],
  )
  const eyesOpen = OPEN_EYES.includes(pose)
  const look = LOOKS_LEFT.includes(pose) ? -2.4 : 0

  return (
    <motion.div
      className="cat"
      data-pose={pose}
      initial={false}
      animate={layout}
      transition={layoutTransition}
      style={{ x }}
    >
      <motion.svg
        viewBox="0 0 200 150"
        variants={body}
        initial={false}
        animate={pose}
        style={{ originX: 0.5, originY: 1 }}
        aria-hidden
      >
        {/* tail */}
        <path
          d="M172 120 C198 114 200 86 182 82"
          fill="none"
          stroke="var(--cat)"
          strokeWidth="11"
          strokeLinecap="round"
        />
        {/* loaf body */}
        <path
          d="M28 122 C26 74 66 54 108 54 C150 54 180 76 180 112 C180 134 160 142 104 142 C48 142 28 136 28 122 Z"
          fill="var(--cat)"
        />
        {/* head */}
        <circle cx="64" cy="74" r="34" fill="var(--cat)" />
        <path d="M36 56 L42 24 L64 42 Z" fill="var(--cat)" />
        <path d="M72 42 L92 22 L96 52 Z" fill="var(--cat)" />
        <path d="M44 48 L46 33 L56 42 Z" fill="var(--cat-inner)" />
        <path d="M78 42 L89 32 L90 48 Z" fill="var(--cat-inner)" />

        {/* eyes: closed (deadpan) / half-open */}
        <motion.g animate={{ opacity: eyesOpen ? 0 : 1 }} stroke="var(--cat-dot)" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M46 76 q6 5 12 0" />
          <path d="M70 76 q6 5 12 0" />
        </motion.g>
        <motion.g animate={{ opacity: eyesOpen ? 1 : 0 }}>
          <circle cx="52" cy="75" r="6" fill="var(--cat-dot)" />
          <circle cx="76" cy="75" r="6" fill="var(--cat-dot)" />
          <ellipse cx={52 + look} cy="75" rx="1.9" ry="4.4" fill="var(--cat)" />
          <ellipse cx={76 + look} cy="75" rx="1.9" ry="4.4" fill="var(--cat)" />
        </motion.g>
        <circle cx="64" cy="86" r="2" fill="var(--cat-inner)" />

        {/* constellation trace on the back */}
        <polyline
          points={DOTS.map((d) => d.join(',')).join(' ')}
          fill="none"
          stroke="var(--cat-dot)"
          strokeOpacity=".45"
          strokeWidth="1"
        />
        {DOTS.map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i === 2 ? 3.2 : 2.3} fill="var(--cat-dot)" />
        ))}

        {/* front paw */}
        <motion.g variants={paw} initial={false} animate={pose} style={{ originX: '40px', originY: '138px' }}>
          <ellipse cx="34" cy="138" rx="13" ry="7" fill="var(--cat)" stroke="var(--cat-inner)" strokeWidth="1" />
        </motion.g>
      </motion.svg>

      {pose === 'dissolve' &&
        particles.map((p, i) => (
          <motion.span
            key={i}
            className="cat-particle"
            style={{ left: `${(p.cx / 200) * 100}%`, top: `${(p.cy / 150) * 100}%` }}
            initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            animate={{ opacity: 0, x: p.dx, y: p.dy, scale: 0.4 }}
            transition={{ duration: 1.1, delay: p.delay, ease: 'easeOut' }}
          />
        ))}
    </motion.div>
  )
}

const DOTS: [number, number][] = [
  [104, 80],
  [124, 70],
  [148, 82],
  [162, 104],
  [130, 114],
  [106, 104],
]

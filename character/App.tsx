import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, type Transition } from 'framer-motion'
import { SIGNS, getDailyFortune, type SignId } from './data/fortune'
import {
  PULLS_TO_REVEAL,
  autoAdvance,
  bundleVisible,
  catOnPaper,
  hasField,
  isPlaced,
  isZeroG,
  type Phase,
} from './state/flow'
import { MOTION } from './motion/tokens'
import { Desk } from './components/Desk'
import { OfficialDocument } from './components/OfficialDocument'
import { Cat, type CatLayout, type CatPose } from './components/Cat'
import { Bundle } from './components/Bundle'
import { ZeroGField } from './components/ZeroGField'
import type { Note } from './components/MarginNotes'

// 고양이 위치 (stage 기준 %)
const CAT_ON_PAPER: CatLayout = { left: '9%', top: '17%', width: '82%' }
const CAT_ON_DESK: CatLayout = { left: '33%', top: '71%', width: '30%' }
const CAT_HOP: CatLayout = {
  left: ['9%', '12%', '33%'],
  top: ['17%', '8%', '71%'],
  width: ['82%', '50%', '30%'],
}

export default function App() {
  const reduced = !!useReducedMotion()
  const [date, setDate] = useState(() => new Date())
  const [userSign, setUserSign] = useState<SignId>(() => loadSign())
  const fortune = useMemo(() => getDailyFortune(date, userSign), [date, userSign])

  const [phase, setPhase] = useState<Phase>('empty')
  const [pulls, setPulls] = useState(0)
  const [pressing, setPressing] = useState(false)
  const [runId, setRunId] = useState(0)
  const paperX = useMotionValue(0)
  const still = useMotionValue(0)

  const stageRef = useRef<HTMLDivElement>(null)
  const bundleRef = useRef<HTMLButtonElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)

  const [notes, setNotes] = useNotes(fortune.dateKey, userSign)

  const replay = useCallback(() => {
    setPhase('empty')
    setPulls(0)
    setPressing(false)
    paperX.set(0)
    setRunId((r) => r + 1)
  }, [paperX])

  useEffect(() => {
    replay()
  }, [fortune.dateKey, userSign, replay])

  // 자동 진행
  useEffect(() => {
    const next = autoAdvance(phase, reduced)
    if (!next) return
    const id = window.setTimeout(() => setPhase(next[1]), next[0])
    return () => window.clearTimeout(id)
  }, [phase, reduced, runId])

  // S2: 종이 당기기
  const registerPull = useCallback(() => {
    if (phase !== 'onPaper') return
    const n = pulls + 1
    setPulls(n)
    if (n >= PULLS_TO_REVEAL) setPhase('revealing')
  }, [phase, pulls])

  const onCornerTap = useCallback(() => {
    if (phase !== 'onPaper') return
    setPressing(true)
    animate(paperX, [0, 26, 0], { duration: 0.5, ease: 'easeOut' }).then(() => setPressing(false))
    registerPull()
  }, [phase, paperX, registerPull])

  // 위치 측정 (stage 기준 px)
  const getStageRect = useCallback(() => stageRef.current?.getBoundingClientRect() ?? null, [])
  const centerOf = useCallback((el: Element | null) => {
    const st = stageRef.current?.getBoundingClientRect()
    if (!el || !st) return null
    const r = el.getBoundingClientRect()
    return { x: r.left - st.left + r.width / 2, y: r.top - st.top + r.height / 2 }
  }, [])
  const getOrigin = useCallback(() => {
    const c = centerOf(bundleRef.current)
    return c ? { x: c.x, y: c.y + (bundleRef.current?.getBoundingClientRect().height ?? 0) * 0.15 } : null
  }, [centerOf])
  const getSlot = useCallback(() => centerOf(slotRef.current), [centerOf])

  // 고양이 상태
  const pose = catPose(phase, pulls, pressing, reduced)
  const catLayout: CatLayout =
    catOnPaper(phase) ? CAT_ON_PAPER : phase === 'revealing' && !reduced ? CAT_HOP : CAT_ON_DESK
  const catTransition: Transition =
    phase === 'revealing'
      ? { duration: reduced ? 0.3 : 0.75, delay: reduced ? 0 : 0.5, ease: [0.3, 0, 0.2, 1] }
      : { duration: 0 }
  const catFollowsPaper = phase === 'onPaper' && pulls === 0

  // 낙하 레이어 (종이 + 고양이)
  const drop =
    phase === 'empty'
      ? { y: '-115%', x: '0%', rotate: -8 }
      : phase === 'arriving' && !reduced
        ? { y: ['-115%', '0%'], x: MOTION.arrival.swayX as unknown as string[], rotate: MOTION.arrival.swayRotate as unknown as number[] }
        : { y: '0%', x: '0%', rotate: 0 }
  const dropTransition: Transition =
    phase === 'arriving'
      ? {
          y: { duration: reduced ? 0.6 : MOTION.arrival.duration, ease: [0.22, 0.7, 0.3, 1] },
          x: { duration: MOTION.arrival.duration, ease: 'easeInOut' },
          rotate: { duration: MOTION.arrival.duration, ease: 'easeInOut' },
        }
      : { duration: 0 }

  const stageClass = [
    'stage',
    isZeroG(phase) ? 'is-zero-g' : '',
    phase === 'gravity' ? 'is-landing' : '',
  ].join(' ')

  return (
    <>
      <DevBar
        date={date}
        setDate={setDate}
        userSign={userSign}
        setUserSign={(s) => {
          setUserSign(s)
          saveSign(s)
        }}
        onReplay={replay}
        phase={phase}
      />

      <div className={stageClass} ref={stageRef} data-phase={phase}>
        <Desk />

        <Bundle
          ref={bundleRef}
          visible={bundleVisible(phase)}
          open={hasField(phase)}
          leaving={phase === 'leaving'}
          interactive={phase === 'revealed'}
          onOpen={() => phase === 'revealed' && setPhase('zeroG')}
        />

        <motion.div
          className="drop-layer"
          initial={false}
          animate={drop}
          transition={dropTransition}
          onAnimationComplete={() => setPhase((p) => (p === 'arriving' ? 'onPaper' : p))}
        >
          <OfficialDocument
            fortune={fortune}
            userSign={userSign}
            phase={phase}
            paperX={paperX}
            dragEnabled={phase === 'onPaper'}
            elastic={MOTION.pull.elastic[Math.min(pulls, MOTION.pull.elastic.length - 1)]}
            onDragStart={() => setPressing(true)}
            onDragEnd={(dx) => {
              setPressing(false)
              if (Math.abs(dx) > MOTION.pull.threshold) registerPull()
            }}
            onCornerTap={onCornerTap}
            slotRef={slotRef}
            placed={isPlaced(phase)}
            notes={notes}
            notesEnabled={phase === 'margin'}
            onNotesChange={setNotes}
          />

          {phase !== 'margin' && (
            <Cat
              key={runId}
              pose={pose}
              layout={catLayout}
              layoutTransition={catTransition}
              x={catFollowsPaper ? paperX : still}
            />
          )}
        </motion.div>

        {hasField(phase) && (
          <ZeroGField
            key={runId}
            phase={phase as 'zeroG' | 'batting' | 'gravity'}
            items={fortune.floating}
            luckyId={fortune.lucky.item.id}
            reduced={reduced}
            getStageRect={getStageRect}
            getOrigin={getOrigin}
            getSlot={getSlot}
            onLanded={() => setPhase((p) => (p === 'gravity' ? 'placed' : p))}
          />
        )}

        <Hint phase={phase} pulls={pulls} />
      </div>
    </>
  )
}

function catPose(phase: Phase, pulls: number, pressing: boolean, reduced: boolean): CatPose {
  switch (phase) {
    case 'empty':
    case 'arriving':
      return 'loaf'
    case 'onPaper':
      // 2회차 당김: 앞발로 꾹 눌러 버팀
      return pressing && pulls === 1 ? 'resist' : 'loaf'
    case 'revealing':
      return 'stretch'
    case 'revealed':
      // 보따리를 앞발로 툭툭 건드리며 열어 보라고 알린다 (자는 모습이 아니다)
      return reduced ? 'reach' : 'tend'
    case 'zeroG':
      return 'float'
    case 'batting':
      return 'bat'
    case 'leaving':
      return 'dissolve'
    case 'margin':
      return 'gone'
    default:
      return 'sit'
  }
}

/** 고양이 대사가 아닌, 아주 작은 UI 어포던스 문구 */
function Hint({ phase, pulls }: { phase: Phase; pulls: number }) {
  let text = ''
  if (phase === 'onPaper') text = pulls === 0 ? '표지 귀퉁이를 당겨 보세요' : ''
  if (phase === 'revealed') text = '보따리를 눌러 보세요'
  if (phase === 'margin') text = '여백을 눌러 끄적여 보세요'
  return (
    <motion.p className="hint" key={text} initial={{ opacity: 0 }} animate={{ opacity: text ? 1 : 0 }} transition={{ delay: 1.2, duration: 0.6 }}>
      {text || ' '}
    </motion.p>
  )
}

function DevBar({
  date,
  setDate,
  userSign,
  setUserSign,
  onReplay,
  phase,
}: {
  date: Date
  setDate: (d: Date) => void
  userSign: SignId
  setUserSign: (s: SignId) => void
  onReplay: () => void
  phase: Phase
}) {
  const shift = (n: number) => {
    const d = new Date(date)
    d.setDate(d.getDate() + n)
    setDate(d)
  }
  return (
    <div className="devbar">
      <a href="../" aria-label="공동 캘린더로 돌아가기">캘린더</a>
      <button type="button" onClick={() => shift(-1)} aria-label="이전 날">‹</button>
      <span>{date.getMonth() + 1}/{date.getDate()}</span>
      <button type="button" onClick={() => shift(1)} aria-label="다음 날">›</button>
      <select value={userSign} onChange={(e) => setUserSign(e.target.value as SignId)} aria-label="내 별자리">
        {SIGNS.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
      <button type="button" onClick={onReplay}>다시 보기</button>
      <code>{phase}</code>
    </div>
  )
}

// --- persistence (light, per-browser) ------------------------------------

function loadSign(): SignId {
  try {
    const v = localStorage.getItem('zcf:sign') as SignId | null
    if (v && SIGNS.some((s) => s.id === v)) return v
  } catch {
    /* storage unavailable */
  }
  return 'leo'
}
function saveSign(s: SignId) {
  try {
    localStorage.setItem('zcf:sign', s)
  } catch {
    /* ignore */
  }
}

function useNotes(dateKey: string, sign: SignId): [Note[], (n: Note[]) => void] {
  const key = `zcf:notes:${dateKey}:${sign}`
  const [notes, setNotes] = useState<Note[]>([])
  useEffect(() => {
    try {
      setNotes(JSON.parse(localStorage.getItem(key) || '[]'))
    } catch {
      setNotes([])
    }
  }, [key])
  const update = useCallback(
    (n: Note[]) => {
      setNotes(n)
      try {
        localStorage.setItem(key, JSON.stringify(n))
      } catch {
        /* ignore */
      }
    },
    [key],
  )
  return [notes, update]
}

import { useEffect, useRef } from 'react'
import type { Item } from '../data/fortune'
import { BASE_WIDTH, MOTION } from '../motion/tokens'
import { ItemGlyph } from './ItemGlyph'

/**
 * 보따리 속 물건들의 무중력 → 중력 복귀 시뮬레이션.
 *
 *  zeroG    : 보따리에서 튀어나와 감쇠하며 둥실 표류, 벽에 부드럽게 튕김
 *  batting  : 고양이가 친 행운 아이템만 붙임 칸 위로 스프링처럼 끌려감
 *  gravity  : 나머지는 보따리로 떨어져 사라지고, 행운 아이템은 붙임 칸에 떨어져 착지
 *
 * React 리렌더 없이 rAF에서 transform을 직접 쓴다.
 */
type FieldPhase = 'zeroG' | 'batting' | 'gravity'
interface Pt {
  x: number
  y: number
}
interface Body {
  item: Item
  lucky: boolean
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  seed: number
  state: 'live' | 'done' | 'landed'
}

export function ZeroGField(props: {
  phase: FieldPhase
  items: Item[]
  luckyId: string
  reduced: boolean
  getStageRect: () => DOMRect | null
  getOrigin: () => Pt | null
  getSlot: () => Pt | null
  onLanded: () => void
}) {
  const els = useRef<(HTMLDivElement | null)[]>([])
  const live = useRef(props)
  live.current = props

  useEffect(() => {
    const p = live.current
    const rect = p.getStageRect()
    if (!rect) return
    const s = rect.width / BASE_WIDTH
    const o0 = p.getOrigin() ?? { x: rect.width * 0.45, y: rect.height * 0.8 }
    const { launchSpeed, damping, drift, restitution, batSpring } = MOTION.zeroG
    const { g, restitution: landRest, restSpeed } = MOTION.gravity

    const bodies: Body[] = p.items.map((item) => {
      const ang = ((-160 + Math.random() * 140) * Math.PI) / 180
      const sp = (launchSpeed[0] + Math.random() * (launchSpeed[1] - launchSpeed[0])) * s * (p.reduced ? 0.4 : 1)
      return {
        item,
        lucky: item.id === p.luckyId,
        x: o0.x,
        y: o0.y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        rot: Math.random() * 40 - 20,
        vr: Math.random() * 90 - 45,
        seed: Math.random() * Math.PI * 2,
        state: 'live',
      }
    })

    let raf = 0
    let last = performance.now()
    const t0 = last
    let landedCalled = false
    const half = (MOTION.itemSize * s) / 2
    const k = batSpring.k
    const c = 2 * Math.sqrt(k) * batSpring.dampingRatio

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const t = (now - t0) / 1000
      const cur = live.current
      const r = cur.getStageRect() ?? rect
      const w = r.width
      const h = r.height
      const ph = cur.phase
      const slot = cur.getSlot()
      const origin = cur.getOrigin() ?? o0
      const damp = Math.pow(damping, dt * 60)

      for (const b of bodies) {
        if (b.state !== 'live') continue

        if (ph === 'gravity') {
          if (b.lucky && slot) {
            // 붙임 칸으로 떨어져 착지
            b.x += (slot.x - b.x) * Math.min(1, dt * 12)
            b.vy += g * s * dt
            b.y += b.vy * dt
            b.rot += (0 - b.rot) * Math.min(1, dt * 8)
            if (b.y >= slot.y) {
              b.y = slot.y
              if (Math.abs(b.vy) < restSpeed * s) {
                b.vy = 0
                b.rot = 0
                b.state = 'landed'
              } else {
                b.vy = -b.vy * landRest
              }
            }
          } else {
            // 보따리로 회수
            b.x += (origin.x - b.x) * Math.min(1, dt * 5)
            if (b.y < origin.y) {
              b.vy = Math.max(b.vy, 0) + g * s * dt
              b.y += b.vy * dt
            } else {
              b.y += (origin.y - b.y) * Math.min(1, dt * 8)
            }
            if (b.y >= origin.y - 4 * s && Math.abs(b.x - origin.x) < 30 * s) b.state = 'done'
          }
          continue
        }

        if (ph === 'batting' && b.lucky && slot) {
          // 고양이가 툭: 붙임 칸 위로 끌려감 (살짝 언더댐핑 → 바운스 느낌)
          const tx = slot.x
          const ty = slot.y - batSpring.hoverAbove * s
          b.vx += ((tx - b.x) * k - b.vx * c) * dt
          b.vy += ((ty - b.y) * k - b.vy * c) * dt
          b.vr *= damp
          b.x += b.vx * dt
          b.y += b.vy * dt
          b.rot += b.vr * dt
          continue
        }

        // 무중력 표류
        const a = drift * s * (cur.reduced ? 0.3 : 1)
        b.vx += Math.sin(t * 0.9 + b.seed) * a * dt
        b.vy += Math.cos(t * 0.7 + b.seed * 1.3) * a * dt
        b.vx *= damp
        b.vy *= damp
        b.vr *= damp
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.rot += b.vr * dt

        const minX = half
        const maxX = w - half
        const minY = h * 0.06 + half
        const maxY = h * 0.95 - half
        if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * restitution }
        if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * restitution }
        if (b.y < minY) { b.y = minY; b.vy = Math.abs(b.vy) * restitution }
        if (b.y > maxY) { b.y = maxY; b.vy = -Math.abs(b.vy) * restitution }
      }

      bodies.forEach((b, i) => {
        const el = els.current[i]
        if (!el) return
        el.style.transform = `translate3d(${b.x - half}px, ${b.y - half}px, 0) rotate(${b.rot}deg)`
        if (b.state === 'done') el.style.opacity = '0'
      })

      if (!landedCalled && bodies.some((b) => b.lucky && b.state === 'landed')) {
        landedCalled = true
        cur.onLanded()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const size = `calc(${MOTION.itemSize} / ${BASE_WIDTH} * 100cqw)`
  return (
    <div className="zg-layer" aria-hidden>
      {props.items.map((item, i) => (
        <div
          key={item.id}
          ref={(el) => {
            els.current[i] = el
          }}
          className="zg-item"
          style={{ width: size, height: size }}
        >
          <ItemGlyph item={item} size={MOTION.itemSize} />
        </div>
      ))}
    </div>
  )
}

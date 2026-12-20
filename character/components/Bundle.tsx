import { forwardRef } from 'react'
import { motion } from 'framer-motion'

/** 보따리. 탭하면 매듭이 풀리고 무중력이 시작된다. */
export const Bundle = forwardRef<
  HTMLButtonElement,
  { visible: boolean; open: boolean; leaving: boolean; interactive: boolean; onOpen: () => void }
>(function Bundle({ visible, open, leaving, interactive, onOpen }, ref) {
  return (
    <motion.button
      ref={ref}
      type="button"
      className={`bundle ${interactive ? 'is-hinting' : ''}`}
      aria-label="보따리 풀기"
      disabled={!interactive}
      onClick={onOpen}
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: visible && !leaving ? 1 : 0,
        y: leaving ? -18 : visible ? 0 : 10,
        scale: leaving ? 0.8 : 1,
      }}
      transition={{ duration: leaving ? 0.8 : 0.4, delay: visible && !leaving && !open ? 0.9 : 0 }}
    >
      <svg viewBox="0 0 100 80" aria-hidden>
        {/* closed: knotted cloth */}
        <motion.g animate={{ opacity: open ? 0 : 1, scaleY: open ? 0.6 : 1 }} style={{ originY: 1 }}>
          <path d="M18 70 C6 70 8 38 30 32 L70 32 C92 38 94 70 82 70 Z" fill="var(--bundle)" />
          <path d="M38 34 C30 18 36 8 44 14 L50 26 L56 14 C64 8 70 18 62 34 Z" fill="var(--bundle-dark)" />
          <circle cx="50" cy="30" r="6" fill="var(--bundle-dark)" />
          {[[30, 50], [50, 56], [70, 48], [40, 62], [62, 62]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" fill="var(--bundle-dot)" />
          ))}
        </motion.g>
        {/* open: cloth spread flat */}
        <motion.g animate={{ opacity: open ? 1 : 0 }}>
          <path d="M4 66 L28 52 L72 52 L96 66 L72 76 L28 76 Z" fill="var(--bundle)" />
          {[[30, 64], [50, 68], [70, 62]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" fill="var(--bundle-dot)" />
          ))}
        </motion.g>
      </svg>
    </motion.button>
  )
})

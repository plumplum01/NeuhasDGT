/** 진부한 사무실 책상. 무중력일 때 소품이 살짝 떠오른다(.liftable). */
export function Desk() {
  return (
    <div className="desk" aria-hidden>
      <div className="desk-surface" />
      <div className="liftable mug" style={{ ['--d' as string]: '0.2s' }}>
        <svg viewBox="0 0 60 60">
          <path d="M10 14 H44 V46 a6 6 0 0 1 -6 6 H16 a6 6 0 0 1 -6 -6 Z" fill="#f3f1ec" stroke="#cfc8bb" />
          <path d="M44 22 h4 a7 7 0 0 1 0 14 h-4" fill="none" stroke="#cfc8bb" strokeWidth="4" />
          <ellipse cx="27" cy="15" rx="16" ry="3.5" fill="#6b4a33" />
        </svg>
      </div>
      <div className="liftable pen" style={{ ['--d' as string]: '0.7s' }}>
        <svg viewBox="0 0 100 10">
          <rect x="0" y="2" width="86" height="6" rx="3" fill="#2f3446" />
          <path d="M86 2 L98 5 L86 8 Z" fill="#c9b9a0" />
        </svg>
      </div>
    </div>
  )
}

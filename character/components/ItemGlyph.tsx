import { useId } from 'react'
import type { Item } from '../data/fortune'

/** 주운 물건 일러스트 (플레이스홀더). 실제 에셋으로 교체 예정. */
export function ItemGlyph({ item, size = 44 }: { item: Item; size?: number }) {
  const gid = useId()
  const c = item.color
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={item.name} role="img">
      {item.kind === 'hairtie' && (
        <g>
          <circle cx="24" cy="24" r="13" fill="none" stroke={c} strokeWidth="6" />
          <rect x="34" y="19" width="7" height="10" rx="2" fill={c} stroke="rgba(0,0,0,.15)" />
        </g>
      )}
      {item.kind === 'button' && (
        <g>
          <circle cx="24" cy="24" r="15" fill={c} stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="10" fill="none" stroke="rgba(0,0,0,.12)" />
          {[[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]].map(([dx, dy], i) => (
            <circle key={i} cx={24 + dx} cy={24 + dy} r="1.8" fill="rgba(0,0,0,.35)" />
          ))}
        </g>
      )}
      {item.kind === 'receipt' && (
        <g>
          <path
            d="M13 8 H35 V38 l-3 3 -3 -3 -3 3 -3 -3 -3 3 -3 -3 -3 3 -2 -3 Z"
            fill={c}
            stroke="#c9c3b5"
            transform="rotate(-6 24 24)"
          />
          <g stroke="#bdb6a6" strokeWidth="1.5" transform="rotate(-6 24 24)">
            <line x1="17" y1="15" x2="31" y2="15" />
            <line x1="17" y1="20" x2="28" y2="20" />
            <line x1="17" y1="25" x2="31" y2="25" />
            <line x1="17" y1="30" x2="25" y2="30" />
          </g>
        </g>
      )}
      {item.kind === 'shard' && (
        <g>
          <circle cx="24" cy="24" r="16" fill={c} opacity=".18" />
          <path d="M24 9 L28 21 L39 22 L30 29 L33 40 L24 33 L15 40 L18 29 L9 22 L20 21 Z" fill={c} />
        </g>
      )}
      {item.kind === 'key' && (
        <g fill={c} stroke="rgba(0,0,0,.2)">
          <circle cx="15" cy="24" r="8" />
          <circle cx="15" cy="24" r="3" fill="#fbfaf6" />
          <rect x="21" y="22" width="20" height="4" rx="1" />
          <rect x="33" y="26" width="3" height="5" />
          <rect x="38" y="26" width="3" height="7" />
        </g>
      )}
      {item.kind === 'marble' && (
        <g>
          <defs>
            <radialGradient id={gid} cx="35%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fff" stopOpacity=".95" />
              <stop offset="35%" stopColor={c} stopOpacity=".9" />
              <stop offset="100%" stopColor={c} />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="13" fill={`url(#${gid})`} stroke="rgba(0,0,0,.15)" />
        </g>
      )}
      {item.kind === 'ticket' && (
        <g transform="rotate(8 24 24)">
          <path
            d="M8 15 H40 V20 a4 4 0 0 0 0 8 V33 H8 V28 a4 4 0 0 0 0 -8 Z"
            fill={c}
            stroke="rgba(0,0,0,.18)"
          />
          <line x1="28" y1="16" x2="28" y2="32" stroke="rgba(0,0,0,.3)" strokeDasharray="2 2" />
        </g>
      )}
      {item.kind === 'feather' && (
        <g transform="rotate(-30 24 24)">
          <path d="M24 6 C34 14 34 30 24 42 C14 30 14 14 24 6 Z" fill={c} stroke="#cfcbc2" />
          <line x1="24" y1="10" x2="24" y2="44" stroke="#bdb8ad" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  )
}

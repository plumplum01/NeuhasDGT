import { useEffect, useRef, useState } from 'react'

/** 본론 밖: 공문서 위에 얹히는 손글씨 코멘트 */
export interface Note {
  id: string
  x: number // % of paper width
  y: number // % of paper height
  text: string
  rot: number
  author?: string
}

export function MarginNotes({
  notes,
  enabled,
  onChange,
}: {
  notes: Note[]
  enabled: boolean
  onChange: (n: Note[]) => void
}) {
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null)
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (draft) inputRef.current?.focus()
  }, [draft])

  const commit = () => {
    if (draft && text.trim()) {
      onChange([
        ...notes,
        { id: crypto.randomUUID(), x: draft.x, y: draft.y, text: text.trim(), rot: Math.random() * 6 - 3 },
      ])
    }
    setDraft(null)
    setText('')
  }

  return (
    <div
      className={`margin-layer ${enabled ? 'enabled' : ''}`}
      onClick={(e) => {
        if (!enabled || e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        // 오른쪽 끝을 누르면 글이 종이 밖으로 넘치지 않게 시작점을 당겨준다
        const x = Math.min(((e.clientX - r.left) / r.width) * 100, 52)
        setDraft({ x, y: ((e.clientY - r.top) / r.height) * 100 })
      }}
    >
      {notes.map((n) => (
        <span
          key={n.id}
          className="note"
          style={{ left: `${n.x}%`, top: `${n.y}%`, rotate: `${n.rot}deg` }}
          title="두 번 눌러 지우기"
          onDoubleClick={() => enabled && onChange(notes.filter((m) => m.id !== n.id))}
        >
          {n.text}
        </span>
      ))}
      {draft && (
        <input
          ref={inputRef}
          className="note note-input"
          style={{ left: `${draft.x}%`, top: `${draft.y}%` }}
          value={text}
          maxLength={40}
          placeholder="끄적끄적"
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') {
              setDraft(null)
              setText('')
            }
          }}
        />
      )}
    </div>
  )
}

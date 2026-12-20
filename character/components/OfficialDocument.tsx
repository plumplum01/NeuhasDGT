import type { RefObject } from 'react'
import { motion, useReducedMotion, type MotionValue } from 'framer-motion'
import { luckyLabel, type DailyFortune, type SignId } from '../data/fortune'
import { catOnPaper, type Phase } from '../state/flow'
import { ItemGlyph } from './ItemGlyph'
import { MarginNotes, type Note } from './MarginNotes'
import { Typewriter } from './Typewriter'

/**
 * 하늘의 별자리 관리 부서에서 내려온 오늘의 공문서 (본론).
 * - 본문: 자기계발서풍 지침
 * - 순위: 12별자리 + 취소선 그어진 13번째 줄(고양이자리)
 * - 붙임: 고양이 보따리에서 떨어진 행운 물품
 * - 여백: 손글씨 코멘트 레이어 (본론 밖)
 */
export function OfficialDocument({
  fortune,
  userSign,
  phase,
  paperX,
  dragEnabled,
  elastic,
  onDragStart,
  onDragEnd,
  onCornerTap,
  slotRef,
  placed,
  notes,
  notesEnabled,
  onNotesChange,
}: {
  fortune: DailyFortune
  userSign: SignId
  phase: Phase
  paperX: MotionValue<number>
  dragEnabled: boolean
  elastic: number
  onDragStart: () => void
  onDragEnd: (offsetX: number) => void
  onCornerTap: () => void
  slotRef: RefObject<HTMLDivElement | null>
  placed: boolean
  notes: Note[]
  notesEnabled: boolean
  onNotesChange: (n: Note[]) => void
}) {
  const me = fortune.ranking.find((s) => s.id === userSign)
  const reduced = !!useReducedMotion()
  const covered = catOnPaper(phase)

  return (
    <motion.div
      className={`paper ${dragEnabled ? 'is-draggable' : ''}`}
      style={{ x: paperX }}
      drag={dragEnabled ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={elastic}
      dragMomentum={false}
      onDragStart={onDragStart}
      onDragEnd={(_, info) => onDragEnd(info.offset.x)}
    >
      <div className="paper-inner liftable" style={{ ['--d' as string]: '0s' }}>
        <dl className="meta">
          <dt>문서번호</dt>
          <dd>{fortune.docNo}</dd>
          <dt>일&emsp;&emsp;자</dt>
          <dd>{fortune.dateLabel}</dd>
          <dt>수&emsp;&emsp;신</dt>
          <dd>{me?.name}</dd>
          <dt>제&emsp;&emsp;목</dt>
          <dd className="doc-subject">오늘의 지침</dd>
        </dl>

        {/* 1은 내 별자리에게만 온 내용, 2는 모두가 같이 보는 내용. 머리말로 둘을 구분한다 */}
        <section className="doc-section is-mine">
          <p className="doc-head">
            <span className="doc-num">1. <mark className="sign-mark">{me?.name}</mark> 지침</span>
            <span className="doc-scope">오늘 {fortune.myRank}위</span>
          </p>
          <p className="quote">{fortune.quote}</p>
        </section>

        <section className="doc-section">
          <p className="doc-head">
            <span className="doc-num">2. 일일 순위</span>
            <span className="doc-scope is-common">12별자리 공통</span>
          </p>
          <ol className="rank">
            {fortune.ranking.map((s, i) => (
              <li key={s.id} className={s.id === userSign ? 'is-me' : undefined}>
                <span className="rank-no">{i + 1}</span>
                <span>{s.name}</span>
              </li>
            ))}
          </ol>
          <div className="row13">
            <span className="rank-no">13</span>
            <s>고양이자리</s>
            <span className="row13-note">(1922 삭제)</span>
            {phase === 'revealing' && (
              <motion.span
                className="tail-over"
                initial={{ x: '0%', opacity: 1 }}
                animate={{ x: '120%', opacity: 0 }}
                transition={{ delay: 0.85, duration: 0.6, ease: 'easeIn' }}
              />
            )}
          </div>
        </section>

        <section className="doc-section attach">
          <div className="attach-text">
            <p>
              <span className="doc-num">붙임</span>&ensp;행운 물품 1점.
            </p>
            <p className="attach-line">{placed ? <Typewriter text={luckyLabel(fortune)} delay={250} /> : ' '}</p>
          </div>
          <div className="slot" ref={slotRef}>
            {placed && (
              <span className="slot-item">
                <ItemGlyph item={fortune.lucky.item} size={44} />
              </span>
            )}
          </div>
        </section>

        <footer className="doc-footer">
          <span>별자리 관리 부서</span>
          <span className="seal">관리부서<br />직인</span>
        </footer>

        <MarginNotes notes={notes} enabled={notesEnabled} onChange={onNotesChange} />

      </div>

      {/* 표지: 첫 장을 덮어서 붙임 칸 같은 내용이 눌러 보고 싶은 버튼처럼 보이지 않게 한다 */}
      <motion.div
        className={`cover ${covered ? '' : 'is-open'}`}
        initial={false}
        animate={covered ? { x: '0%', rotate: 0 } : { x: '-125%', rotate: -7 }}
        transition={
          covered
            ? { duration: 0 }
            : { duration: reduced ? 0.3 : 0.8, delay: reduced ? 0 : 0.7, ease: [0.5, 0, 0.75, 0] }
        }
        aria-hidden={!covered}
      >
        <div className="cover-frame">
          <div>
            <p className="cover-org">별자리 관리 부서</p>
            <p className="cover-title">오늘의 지침</p>
          </div>
          <div className="cover-bottom">
            <p className="cover-meta">
              {fortune.dateLabel}
              <br />
              {fortune.docNo} · 수신 {me?.name}
            </p>
            <span className="seal">관리부서<br />직인</span>
          </div>
        </div>
        {dragEnabled && (
          <button
            type="button"
            className="corner"
            aria-label="종이 당기기"
            onClick={(e) => {
              e.stopPropagation()
              onCornerTap()
            }}
          />
        )}
      </motion.div>
    </motion.div>
  )
}

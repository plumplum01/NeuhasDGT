import { useNavigationIntent } from "./navigation";
import {
  useRef,
  useLayoutEffect,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { dateKey, parts, weekday } from "../calendar";
import { dayName, weekdays } from "./controls";
import { earliest } from "./editions";

export const week = 7;
const label = (count: number) => (count === week ? "1주" : count + "일");

export function PeriodSlider({
  count,
  change,
}: {
  count: number;
  change: (n: number) => void;
}) {
  return (
    <div className="period">
      <button
        aria-label="하루 보기"
        aria-pressed={count === 1}
        onClick={() => change(1)}
      >
        1일
      </button>
      <div className="rail" style={{ "--step": count - 1 } as CSSProperties}>
        <input
          type="range"
          aria-label="표시 일수"
          aria-valuetext={count === week ? "1주, 7일" : label(count)}
          min={1}
          max={week}
          step={1}
          value={count}
          onChange={(e) => change(e.currentTarget.valueAsNumber)}
        />
        <span aria-hidden="true">{count}</span>
      </div>
      <button
        aria-label="일주일 보기"
        aria-pressed={count === week}
        onClick={() => change(week)}
      >
        1주
      </button>
    </div>
  );
}

export function periodName(start: number, end: number) {
  const a = parts(start),
    b = parts(end);
  const year = (d: Date) => d.getUTCFullYear() + "년 ";
  const month = (d: Date) => d.getUTCMonth() + 1 + "월 ";
  return (
    year(a) +
    month(a) +
    a.getUTCDate() +
    "일 – " +
    (a.getUTCFullYear() === b.getUTCFullYear() ? "" : year(b)) +
    (a.getUTCMonth() === b.getUTCMonth() ? "" : month(b)) +
    b.getUTCDate() +
    "일"
  );
}

type BoardProps = {
  start: number;
  end: number;
  today: number;
  go: (d: number) => void;
  openDay: (d: number) => void;
  children: (date: number) => ReactNode;
};

export function PeriodBoard({
  start,
  end,
  today,
  go,
  openDay,
  children,
}: BoardProps) {
  const box = useRef<HTMLDivElement>(null);
  const axis = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    active: boolean;
  } | null>(null);
  const suppress = useRef(false);
  const { active: gesture, begin, events } = useNavigationIntent();
  const anchor = useRef<number | null>(null);
  const release = useRef<() => void>(() => {});
  const origin = Math.max(earliest, start - 3);
  const final = Math.min(today, end + 3);
  const count = end - start + 1;
  const dates = Array.from(
    { length: final - origin + 1 },
    (_, i) => origin + i,
  );

  // Adjacent days are pre-rendered for horizontal gestures. Keep the same visible
  // columns when scrolling into a new range, including a partial week on phones.
  useLayoutEffect(() => {
    const el = box.current!;
    gesture.current = false;
    let space = 0,
      width = 0,
      timer: number;
    function layout() {
      const available = el.clientWidth - axis.current!.offsetWidth;
      if (available === space) return;
      space = available;
      const visible = Math.min(count, Math.max(1, Math.floor(space / 126)));
      width = space / visible;
      el.style.setProperty("--column", width + "px");
      el.scrollLeft =
        anchor.current === null
          ? (end - origin + 1) * width - space
          : (anchor.current - origin) * width;
      anchor.current = null;
    }
    layout();
    const resize = new ResizeObserver(layout);
    resize.observe(el);
    function settle() {
      if (!width || drag.current?.active) return;
      if (el.clientWidth - axis.current!.offsetWidth !== space) {
        layout();
        return;
      }
      const left = el.scrollLeft;
      const first = origin + Math.round(left / width);
      const last = origin + Math.round((left + space) / width) - 1;
      if (gesture.current && (first < start || last > end)) {
        const target = first < start ? first + count - 1 : last;
        const next = Math.min(today, Math.max(earliest + count - 1, target));
        if (next !== end) {
          anchor.current = Math.max(
            next - count + 1,
            Math.min(first, next + 1 - Math.round(space / width)),
          );
          go(next);
        }
      } else {
        const x = Math.min(
          (end - origin + 1) * width - space,
          Math.max((start - origin) * width, (first - origin) * width),
        );
        if (Math.abs(x - left) > 1) el.scrollLeft = x;
      }
    }
    function scroll() {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    }
    release.current = scroll;
    el.addEventListener("scroll", scroll);
    return () => {
      clearTimeout(timer);
      resize.disconnect();
      el.removeEventListener("scroll", scroll);
    };
  }, [start, end, origin, count, go, today]);

  function move(e: KeyboardEvent<HTMLDivElement>) {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-rank]",
    );
    if (!button) return;
    let date = Number(button.closest<HTMLElement>("[data-day]")!.dataset.day);
    let rank = Number(button.dataset.rank);
    switch (e.key) {
      case "ArrowLeft":
        date--;
        break;
      case "ArrowRight":
        date++;
        break;
      case "ArrowUp":
        rank--;
        break;
      case "ArrowDown":
        rank++;
        break;
      case "Home":
        rank = 1;
        break;
      case "End":
        rank = 12;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (date < start || date > end) return;
    const next = e.currentTarget.querySelector<HTMLButtonElement>(
      '[data-day="' + date + '"] [data-rank="' + rank + '"]',
    );
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  return (
    <div
      className="period-board"
      ref={box}
      role="region"
      aria-label={periodName(start, end) + " 별자리 순위"}
      {...events}
      onKeyDown={move}
      onPointerDown={(e) => {
        suppress.current = false;
        if (e.pointerType === "mouse" && e.button === 0)
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            active: false,
          };
      }}
      onPointerMove={(e) => {
        const p = drag.current;
        if (!p || !e.buttons) return;
        const dx = e.clientX - p.x;
        if (
          !p.active &&
          Math.abs(dx) > 6 &&
          Math.abs(dx) > Math.abs(e.clientY - p.y)
        ) {
          p.active = true;
          begin();
          suppress.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.classList.add("dragging");
        }
        if (p.active) e.currentTarget.scrollLeft = p.left - dx;
      }}
      onLostPointerCapture={(e) => {
        drag.current = null;
        e.currentTarget.classList.remove("dragging");
        release.current();
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onClickCapture={(e) => {
        if (e.detail && suppress.current) {
          e.stopPropagation();
          suppress.current = false;
        }
      }}
    >
      <div className="period-strip">
        <div className="rank-scale" ref={axis}>
          <span className="day-label">순위</span>
          {Array.from({ length: 12 }, (_, i) => (
            <span className="position" key={i}>
              {i + 1}
              <small>위</small>
            </span>
          ))}
        </div>
        {dates.map((d) => (
          <section
            className="date-notes"
            data-day={d}
            inert={d < start || d > end}
            aria-label={dayName(d)}
            key={d}
          >
            <button
              className="day-label"
              aria-current={d === today ? "date" : undefined}
              aria-label={dayName(d) + " 하루 보기"}
              onClick={() => openDay(d)}
            >
              <time dateTime={dateKey(d)}>
                {parts(d).getUTCMonth() + 1}.{parts(d).getUTCDate()}
              </time>
              <span>{weekdays[weekday(d)]}</span>
              {d === today && <b>오늘</b>}
            </button>
            {children(d)}
          </section>
        ))}
      </div>
    </div>
  );
}

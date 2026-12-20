import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ListCollapse,
  List,
} from "lucide-react";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-sans-kr";
import "@fontsource/nanum-pen-script";
import "../character/style.css";
import "../character/poster.css";
import "./ranking.css";
import { Button } from "../character/components/ui/button";
import { Hatto } from "../character/components/art";
import { FortuneTile } from "./tile";
import { Masthead } from "../character/components/masthead";
import { signs } from "../character/fortune";
import { dateKey, parts, today, weekday } from "../calendar";
import { editions, earliest, initialDay, type Reading } from "./editions";
import {
  dayName,
  Details,
  MonthPicker,
  SignPicker,
  weekdays,
} from "./controls";

const bounded = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const highlightKey = "neuhas.calendar.highlight.v1";
function savedSign(): number | null {
  try {
    const value = localStorage.getItem(highlightKey);
    if (value !== null && signs[Number(value)]) return Number(value);
  } catch {
    /* Storage is optional. */
  }
  return null;
}
const ranks = signs.map((_, i) => i + 1);
const reduced = matchMedia("(prefers-reduced-motion:reduce)");

function App() {
  const grid = useRef<HTMLDivElement>(null);
  const axis = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [now, setNow] = useState(today);
  const [revision, setRevision] = useState(0);
  const press = useMemo(() => editions(now), [now, revision]);
  const [override, setSign] = useState(() => savedSign());
  const sign = override ?? press.memberSign;
  const [day, setDay] = useState(() => initialDay(now));
  const anchor = useRef(day);
  const [detail, setDetail] = useState<{ day: number; result: Reading } | null>(
    null,
  );
  const [size, setSize] = useState({ count: 7, width: 0 });
  const { count, width } = size;
  const [first, setFirst] = useState(day - count + 1);
  const [cursor, setCursor] = useState({ day, rank: 1 });
  const todayReading = press.rows(now).find((r) => r.sign === sign)!;
  const last = first + count - 1;
  const activeDay = day >= first && day <= last ? day : last;
  const limit = (d: number) => bounded(d, earliest, now - count + 1);

  useEffect(() => {
    const timer = setInterval(() => setNow(today()), 30000);
    const update = () => setRevision((n) => n + 1);
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);
  useLayoutEffect(() => {
    const box = grid.current!;
    const observer = new ResizeObserver(() => {
      const space = box.clientWidth - axis.current!.offsetWidth;
      const count =
        space >= 1050
          ? 7
          : space >= 780
            ? 5
            : space >= 468
              ? 3
              : space >= 280
                ? 2
                : 1;
      setSize({ count, width: space / count });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  // Keep the chosen day visible on resize. Only the viewport and its neighbors are mounted.
  useLayoutEffect(() => {
    if (!width) return;
    const start = limit(anchor.current - count + 1);
    setFirst(start);
    grid.current!.scrollLeft = (start - earliest) * width;
  }, [width, count]);
  useLayoutEffect(() => {
    anchor.current = activeDay;
  }, [activeDay]);

  function go(d: number, focusDay = d) {
    const next = limit(d - count + 1);
    const target = bounded(focusDay, earliest, now);
    setDay(target);
    setCursor((c) => ({ ...c, day: target }));
    const box = grid.current!;
    const smooth = !reduced.matches && Math.abs(next - first) <= count * 2;
    if (!smooth) setFirst(next);
    box.scrollTo({
      left: (next - earliest) * width,
      behavior: smooth ? "smooth" : "instant",
    });
  }
  function move(e: KeyboardEvent<HTMLButtonElement>, d: number, rank: number) {
    const moves: Record<string, number[]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      Home: [0, 1 - rank],
      End: [0, 12 - rank],
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    const [x, y] = moves[e.key];
    const next = bounded(d + x, earliest, now);
    const nextRank = bounded(rank + y, 1, 12);
    const el = grid.current!.querySelector<HTMLButtonElement>(
      '[data-day="' + next + '"] [data-rank="' + nextRank + '"]',
    );
    if (!el) return;
    setDay(next);
    setCursor({ day: next, rank: nextRank });
    el.focus({ preventScroll: true });
    el.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "instant",
    });
  }
  useEffect(() => {
    const box = grid.current!;
    function align() {
      if (!width || drag.current?.active) return;
      const x = Math.round(box.scrollLeft / width) * width;
      if (Math.abs(x - box.scrollLeft) > 1)
        box.scrollTo({
          left: x,
          behavior: reduced.matches ? "instant" : "smooth",
        });
    }
    box.addEventListener("scrollend", align);
    return () => box.removeEventListener("scrollend", align);
  }, [width]);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    active: boolean;
  } | null>(null);
  const suppress = useRef(false);
  const columns = Array.from(
    { length: count + 6 },
    (_, i) => first + i - 3,
  ).filter((d) => d >= earliest && d <= now);
  const tabDay = bounded(cursor.day, first, last);

  return (
    <>
      <Masthead onHome={() => go(now)}>
        <span className="current-view" aria-current="page">
          <CalendarDays />
          운세 캘린더
        </span>
        <Button asChild variant="ghost">
          <a href="./schedule.html" aria-label="내 일정">
            <CalendarCheck />
            <span>내 일정</span>
          </a>
        </Button>
        <span className="divider" />
        <SignPicker
          sign={sign}
          choose={(i) => {
            setSign(i);
            try {
              localStorage.setItem(highlightKey, String(i));
            } catch {
              /* Keep in-memory selection. */
            }
          }}
        />
      </Masthead>
      <main className="almanac">
        <div className="toolbar">
          <h1 className="sr-only">별자리 운세 캘린더</h1>
          <MonthPicker
            day={activeDay}
            today={now}
            go={(d) => go(d + Math.floor(count / 2), d)}
          />
          <div className="pagination">
            <Button
              variant="ghost"
              size="icon"
              aria-label="이전 날짜"
              disabled={first === earliest}
              onClick={() => go(last - count)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                go(now);
                grid.current!.scrollTop = 0;
              }}
            >
              오늘
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="다음 날짜"
              disabled={last === now}
              onClick={() => go(last + count)}
            >
              <ChevronRight />
            </Button>
          </div>
          <button
            className="today-note"
            aria-label={
              "오늘 " +
              signs[sign][0] +
              " " +
              todayReading.rank +
              "위 운세 보기"
            }
            data-step="result"
            onClick={() => setDetail({ day: now, result: todayReading })}
          >
            <span>
              오늘 {signs[sign][0]}는 <b>{todayReading.rank}위!</b>
            </span>
            <Hatto />
          </button>
        </div>
        <div
          ref={grid}
          className="ranking-grid"
          data-compact={compact || undefined}
          role="region"
          aria-label="날짜별 별자리 운세 순위"
          onScroll={(e) => {
            if (!width) return;
            const start = limit(
              earliest + Math.round(e.currentTarget.scrollLeft / width),
            );
            if (start !== first) {
              setFirst(start);
            }
          }}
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
              suppress.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.classList.add("dragging");
            }
            if (p.active) e.currentTarget.scrollLeft = p.left - dx;
          }}
          onLostPointerCapture={(e) => {
            e.currentTarget.classList.remove("dragging");
            drag.current = null;
          }}
          onPointerUp={(e) => {
            if (drag.current?.active) {
              const box = e.currentTarget;
              box.scrollTo({
                left: Math.round(box.scrollLeft / width) * width,
                behavior: reduced.matches ? "instant" : "smooth",
              });
            }
            drag.current = null;
          }}
          onClickCapture={(e) => {
            if (suppress.current && e.detail) {
              e.stopPropagation();
              suppress.current = false;
            }
          }}
        >
          <div
            className="strip"
            style={{
              width:
                width * (now - earliest + 1) + (axis.current?.offsetWidth ?? 0),
            }}
          >
            <div className="rank-axis" ref={axis}>
              <div className="date-head">순위</div>
              {ranks.map((n) => (
                <div className="position" key={n}>
                  {n}
                  <small>위</small>
                </div>
              ))}
            </div>
            {width > 0 &&
              columns.map((d) => (
                <section
                  key={d}
                  data-day={d}
                  aria-label={dayName(d)}
                  className="edition"
                  style={{ left: (d - earliest) * width, width }}
                >
                  <h2
                    className="date-head"
                    data-selected={(d === day && d !== now) || undefined}
                    aria-current={d === now ? "date" : undefined}
                  >
                    <time dateTime={dateKey(d)}>
                      {parts(d).getUTCMonth() !==
                        parts(activeDay).getUTCMonth() && (
                        <small>{parts(d).getUTCMonth() + 1}/</small>
                      )}
                      {parts(d).getUTCDate()}
                    </time>
                    <span>{weekdays[weekday(d)]}</span>
                    {d === now && <b>오늘</b>}
                  </h2>
                  {press.rows(d).map((result) => (
                    <FortuneTile
                      key={result.sign}
                      date={dayName(d)}
                      result={result}
                      highlighted={result.sign === sign}
                      current={tabDay === d && cursor.rank === result.rank}
                      onKeyDown={(e) => move(e, d, result.rank)}
                      onClick={() => {
                        setCursor({ day: d, rank: result.rank });
                        setDay(d);
                        setDetail({ day: d, result });
                      }}
                    />
                  ))}
                </section>
              ))}
          </div>
        </div>
        <div className="colophon">
          <span>뉴하스 타임즈 · 예시 운세</span>
          <button aria-pressed={compact} onClick={() => setCompact(!compact)}>
            {compact ? <List /> : <ListCollapse />}
            {compact ? "운세 요약 보기" : "순위만 보기"}
          </button>
        </div>
      </main>
      {detail && <Details {...detail} onClose={() => setDetail(null)} />}
    </>
  );
}

createRoot(document.getElementById("reader")!).render(<App />);

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "../character/components/ui/button";
import { ReadingCard } from "../character/components/reading";
import { Hatto, Zodiac } from "../character/components/art";
import { signs } from "../character/fortune";
import { monthStart, parts, weekStart, weekday } from "../calendar";
import { earliest, type Reading } from "./editions";

export const weekdays = "일월화수목금토";
export const monthName = (day: number) => {
  const d = parts(day);
  return d.getUTCFullYear() + "년 " + (d.getUTCMonth() + 1) + "월";
};
export const dayName = (day: number) =>
  monthName(day) +
  " " +
  parts(day).getUTCDate() +
  "일 " +
  weekdays[weekday(day)] +
  "요일";

function Popup({
  label,
  trigger,
  children,
  kind,
}: {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  kind: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    setOpen(false);
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div
      className={"chooser " + kind}
      ref={ref}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") close();
      }}
    >
      <Button
        variant="ghost"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {trigger}
        <ChevronDown />
      </Button>
      {open && <div className="options">{children(close)}</div>}
    </div>
  );
}

export function SignPicker({
  sign,
  choose,
}: {
  sign: number;
  choose: (i: number) => void;
}) {
  return (
    <Popup
      label={"내 별자리 설정, " + signs[sign][0]}
      kind="sign-picker"
      trigger={
        <>
          <Zodiac sign={sign} />
          {signs[sign][0]}
        </>
      }
    >
      {(close) => (
        <>
          <strong>내 별자리 설정</strong>
          <div className="signs">
            {signs.map(([name, range], i) => (
              <button
                key={name}
                aria-pressed={i === sign}
                onClick={() => {
                  choose(i);
                  close();
                }}
              >
                <Zodiac sign={i} />
                <span>
                  {name}
                  <small>{range}</small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Popup>
  );
}

type Dates = { day: number; today: number; go: (day: number) => void };
function Month({ day, today, go }: Dates) {
  const [month, setMonth] = useState(monthStart(day));
  const start = weekStart(month);
  return (
    <>
      <div className="picker-title">
        <Button
          variant="ghost"
          size="icon"
          aria-label="이전 달"
          disabled={month <= earliest}
          onClick={() => setMonth(monthStart(month, -1))}
        >
          <ChevronLeft />
        </Button>
        <b>{monthName(month)}</b>
        <Button
          variant="ghost"
          size="icon"
          aria-label="다음 달"
          disabled={month >= monthStart(today)}
          onClick={() => setMonth(monthStart(month, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="mini">
        {Array.from(weekdays, (w) => (
          <span key={w}>{w}</span>
        ))}
        {Array.from({ length: 42 }, (_, i) => start + i).map((d) => (
          <button
            key={d}
            className={monthStart(d) !== month ? "other" : ""}
            aria-current={d === today ? "date" : undefined}
            aria-pressed={d === day}
            disabled={d < earliest || d > today}
            aria-label={dayName(d)}
            onClick={() => go(d)}
          >
            {parts(d).getUTCDate()}
          </button>
        ))}
      </div>
    </>
  );
}
export function MonthPicker({
  day,
  today,
  go,
  range,
}: Dates & { range?: string }) {
  return (
    <Popup
      kind="month-picker"
      label={"날짜 선택, " + (range ?? dayName(day))}
      trigger={
        range ??
        monthName(day) +
          " · " +
          parts(day).getUTCDate() +
          " " +
          weekdays[weekday(day)]
      }
    >
      {(close) => (
        <Month
          day={day}
          today={today}
          go={(d) => {
            go(d);
            close();
          }}
        />
      )}
    </Popup>
  );
}

export function Details({
  day,
  result,
  onClose,
}: {
  day: number;
  result: Reading;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current!.showModal();
  }, []);
  return (
    <dialog
      className="result-sheet"
      ref={dialog}
      aria-label={signs[result.sign][0] + " 운세"}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div data-step="result">
        <Button
          variant="ghost"
          size="icon"
          aria-label="닫기"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </Button>
        <Hatto />
        <ReadingCard date={dayName(day)} result={result} />
      </div>
    </dialog>
  );
}

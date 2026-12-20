import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type KeyboardEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ChartNoAxesColumn,
  Volume2,
  VolumeX,
  List,
} from "lucide-react";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-sans-kr";
import "@fontsource/nanum-pen-script";
import "../character/style.css";
import "../character/poster.css";
import "./ranking.css";
import { Button } from "../character/components/ui/button";
import { Masthead } from "../character/components/masthead";
import { HattoEditor } from "../character/components/art";
import { chime, hop } from "../character/components/feedback";
import { signs } from "../character/fortune";
import { today, dateKey } from "../calendar";
import { earliest, editions, initialDay, type Reading } from "./editions";
import { FortuneTile } from "./tile";
import { DayPages } from "./day-pages";
import { Details, MonthPicker, SignPicker } from "./controls";

const highlightKey = "neuhas.calendar.highlight.v1";
function savedSign() {
  try {
    const value = localStorage.getItem(highlightKey);
    if (value !== null && signs[Number(value)]) return Number(value);
  } catch {
    /* The calendar works without local storage. */
  }
  return null;
}

function App() {
  const [now, setNow] = useState(today);
  const [day, setDay] = useState(() => initialDay(now));
  const [revision, setRevision] = useState(0);
  const press = useMemo(() => editions(now), [now, revision]);
  const [muted, setMuted] = useState(press.muted);
  const [override, setSign] = useState(savedSign);
  const sign = override ?? press.memberSign;
  const [compact, setCompact] = useState(false);
  const [detail, setDetail] = useState<Reading | null>(null);
  const [speech, setSpeech] = useState<{ text: string; mood: string } | null>(
    null,
  );
  const talkIndex = useRef(0);
  const selected = press.rows(day).find((r) => r.sign === sign)!;
  const isToday = day === now;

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
  useEffect(() => {
    if (!speech) return;
    const timer = setTimeout(() => setSpeech(null), 3600);
    return () => clearTimeout(timer);
  }, [speech]);
  function tell(text: string, mood: string) {
    setSpeech({ text, mood });
    if (!muted) chime();
  }
  function talk() {
    const replies = [
      signs[sign][0] + "는 " + selected.rank + "위야. " + selected.forecast,
      selected.advice,
    ];
    const i = talkIndex.current++ % replies.length;
    tell(replies[i], i ? "edit" : "wink");
  }

  const go = useCallback(
    (target: number) => {
      const date = Math.max(earliest, Math.min(now, target));
      setDay(date);
      setSpeech(null);
      setDetail(null);
      talkIndex.current = 0;
      const url = new URL(location.href);
      if (date === now) url.searchParams.delete("times");
      else url.searchParams.set("times", dateKey(date));
      history.replaceState(null, "", url);
      window.scrollTo(0, 0);
    },
    [now],
  );
  function pageTo(target: number) {
    if (
      target !== day &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      document.querySelector(".day-pages")?.animate(
        [
          {
            translate: (target < day ? "-24px" : "24px") + " 0",
            opacity: 0.55,
          },
          { translate: "0 0", opacity: 1 },
        ],
        { duration: 220, easing: "ease-out" },
      );
    }
    go(target);
  }
  function move(e: KeyboardEvent<HTMLButtonElement>, rank: number) {
    const stride = matchMedia("(max-width:760px)").matches ? 1 : 3;
    const next: Record<string, number> = {
      ArrowLeft: rank - 1,
      ArrowRight: rank + 1,
      ArrowUp: rank - stride,
      ArrowDown: rank + stride,
      Home: 1,
      End: 12,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    const dest = Math.max(1, Math.min(12, next[e.key]));
    const el = e.currentTarget
      .closest("section")
      ?.querySelector<HTMLButtonElement>('[data-rank="' + dest + '"]');
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  return (
    <>
      <Masthead onHome={() => pageTo(now)}>
        <Button asChild variant="ghost">
          <a href="./schedule.html" aria-label="내 일정">
            <CalendarDays />
            <span>내 일정</span>
          </a>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="효과음"
          aria-pressed={!muted}
          onClick={() => {
            if (muted) chime();
            setMuted(!muted);
          }}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
        <span className="divider" />
        <SignPicker
          sign={sign}
          choose={(i) => {
            setSign(i);
            setSpeech(null);
            talkIndex.current = 0;
            try {
              localStorage.setItem(highlightKey, String(i));
            } catch {
              /* Keep this session's selection. */
            }
          }}
        />
      </Masthead>
      <main id="team" className="almanac">
        <div className="heading">
          <button className="small" onClick={() => setDetail(selected)}>
            <ChevronLeft />내 운세
          </button>
          <button
            className="small"
            aria-pressed={compact}
            onClick={() => setCompact(!compact)}
          >
            {compact ? <List /> : <ChartNoAxesColumn />}
            {compact ? "운세 요약 보기" : "순위만 보기"}
          </button>
          <button className="small" onClick={() => pageTo(now)}>
            <CalendarCheck />
            오늘
          </button>
        </div>
        <div className="feature">
          <div className="friends-intro">
            <div className="art">
              <HattoEditor
                mood={speech?.mood}
                onPet={() => tell("잠깐 쉬었다 갈까?", "love")}
                onTalk={talk}
              />
            </div>
            <div className="friends-heading">
              <div className="date">
                <button
                  aria-label="이전 날짜"
                  disabled={day === earliest}
                  onClick={() => pageTo(day - 1)}
                >
                  <ChevronLeft />
                </button>
                <MonthPicker day={day} today={now} go={pageTo} />
                <button
                  aria-label="다음 날짜"
                  disabled={isToday}
                  onClick={() => pageTo(day + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
              <h1 id="friends-title">
                {isToday ? "오늘" : "이날"} 별자리 운세는?
              </h1>
              <div id="speech" hidden={!speech} role="status">
                {speech?.text}
              </div>
            </div>
          </div>
          <div className="notes" data-compact={compact || undefined}>
            <DayPages day={day} today={now} go={go}>
              {(d) =>
                press.rows(d).map((result) => (
                  <FortuneTile
                    key={result.sign + "-" + (d === day) + "-" + compact}
                    result={result}
                    highlighted={result.sign === sign}
                    onKeyDown={(e) => move(e, result.rank)}
                    onOpen={() => {
                      hop();
                      if (!muted) chime();
                    }}
                    onDetail={() => setDetail(result)}
                  />
                ))
              }
            </DayPages>
          </div>
        </div>
        <footer>
          <span>뉴하스 타임즈 · 운세 캘린더</span>
          <span>예시 운세</span>
        </footer>
      </main>
      {detail && (
        <Details day={day} result={detail} onClose={() => setDetail(null)} />
      )}
    </>
  );
}
createRoot(document.getElementById("reader")!).render(<App />);

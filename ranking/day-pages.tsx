import { useNavigationIntent } from "./navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { earliest } from "./editions";
import { dayName } from "./controls";

type Props = {
  day: number;
  today: number;
  go: (d: number) => void;
  children: (d: number) => ReactNode;
};

// The native scroller keeps a neighboring page on either side. Recenter after momentum
// stops, preserving the new page by date and keeping off-screen notes out of the tab order.
export function DayPages({ day, today, go, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const dragged = useRef(false);
  const { active: gesture, begin, events } = useNavigationIntent();
  const origin = Math.max(earliest, day - 1);
  const pages = [day - 1, day, day + 1].filter(
    (d) => d >= earliest && d <= today,
  );
  useLayoutEffect(() => {
    const box = ref.current!;
    gesture.current = false;
    let width = 0;
    const center = () => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      box.scrollLeft = (day - origin) * width;
    };
    center();
    const resize = new ResizeObserver(center);
    resize.observe(box);
    let timer: number;
    function settle() {
      // WebKit can dispatch scrollend before ResizeObserver on a narrower viewport.
      if (width !== box.clientWidth) {
        center();
        return;
      }
      if (drag.current?.active || !width) return;
      // Focusing or expanding a note can re-snap a scroll container in some
      // browsers. Only a swipe, drag or horizontal wheel may change the date.
      if (!gesture.current) {
        box.scrollLeft = (day - origin) * width;
        return;
      }
      const next = origin + Math.round(box.scrollLeft / box.clientWidth);
      if (next !== day && next >= earliest && next <= today) go(next);
    }
    function scroll() {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 120);
    }
    box.addEventListener("scroll", scroll);
    box.addEventListener("scrollend", settle);
    return () => {
      clearTimeout(timer);
      resize.disconnect();
      box.removeEventListener("scroll", scroll);
      box.removeEventListener("scrollend", settle);
    };
  }, [day, today, origin, go]);
  return (
    <div
      className="day-pages"
      ref={ref}
      role="region"
      aria-label="날짜별 별자리 운세"
      {...events}
      onPointerDown={(e) => {
        dragged.current = false;
        if (e.pointerType === "mouse" && e.button === 0)
          drag.current = { x: e.clientX, y: e.clientY, active: false };
      }}
      onPointerMove={(e) => {
        const p = drag.current;
        if (!p || !e.buttons) return;
        const dx = e.clientX - p.x;
        const box = e.currentTarget;
        if (
          !p.active &&
          Math.abs(dx) > 6 &&
          Math.abs(dx) > Math.abs(e.clientY - p.y)
        ) {
          p.active = true;
          dragged.current = true;
          begin();
          box.setPointerCapture(e.pointerId);
          box.classList.add("dragging");
        }
        if (p.active) box.scrollLeft = (day - origin) * box.clientWidth - dx;
      }}
      onPointerUp={(e) => {
        const p = drag.current;
        drag.current = null;
        if (!p?.active) return;
        const box = e.currentTarget;
        const dx = p.x - e.clientX;
        const step =
          Math.abs(dx) > Math.min(80, box.clientWidth / 5) ? Math.sign(dx) : 0;
        box.scrollTo({
          left: (day - origin + step) * box.clientWidth,
          behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "instant"
            : "smooth",
        });
      }}
      onLostPointerCapture={(e) => {
        e.currentTarget.classList.remove("dragging");
        drag.current = null;
      }}
      onClickCapture={(e) => {
        if (dragged.current && e.detail) {
          e.stopPropagation();
          dragged.current = false;
        }
      }}
    >
      {pages.map((d) => (
        <section
          key={d}
          data-day={d}
          aria-label={dayName(d)}
          className="edition"
          inert={d !== day}
        >
          {children(d)}
        </section>
      ))}
    </div>
  );
}

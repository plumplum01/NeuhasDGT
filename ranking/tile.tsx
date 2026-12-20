import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEventHandler,
} from "react";
import { ChevronRight, Expand } from "lucide-react";
import mark from "../character/mark.svg";
import { dayName } from "./controls";
import { signs } from "../character/fortune";
import type { Reading } from "./editions";

type FortuneTileProps = {
  result: Reading;
  highlighted: boolean;
  date?: number;
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>;
  onOpen: () => void;
  onDetail: () => void;
};

// Use the same reading-row / member / advice contract as the character team's memberRow.
export function FortuneTile({
  result,
  highlighted,
  date,
  onKeyDown,
  onOpen,
  onDetail,
}: FortuneTileProps) {
  const { rank, sign, advice } = result;
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  // Keep comparisons in different columns open, but never hide a keyboard
  // destination under another note in the same desktop column.
  useEffect(() => {
    if (!open) return;
    const row = trigger.current!.closest("article")!;
    function dismiss(event: Event) {
      if (!matchMedia("(min-width: 761px)").matches) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest("dialog")) return;
      const other = target.closest(".reading-row");
      if (other === row) return;
      if (!other || other.getAttribute("data-column") === row.dataset.column) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <article
      className="reading-row"
      data-sign={sign}
      data-column={date ?? (rank - 1) % 3}
      data-above={rank > 6 || undefined}
      data-highlight={highlighted || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }
      }}
    >
      <button
        ref={trigger}
        className="member fortune"
        data-rank={rank}
        data-top={rank <= 3 || undefined}
        aria-label={
          (date === undefined ? "" : dayName(date) + " ") +
          rank +
          "위 " +
          signs[sign][0] +
          (highlighted ? " 나" : "")
        }
        aria-expanded={open}
        aria-controls={id}
        onKeyDown={onKeyDown}
        onClick={() => {
          setOpen(!open);
          if (!open) {
            onOpen();
            requestAnimationFrame(() =>
              document
                .getElementById(id)
                ?.scrollIntoView({ block: "nearest", inline: "nearest" }),
            );
          }
        }}
      >
        <span className="meta">
          <span className="rank">
            {rank}
            <small>위</small>
          </span>
          <b>{signs[sign][0]}</b>
          {highlighted && <span className="tag me">나</span>}
          <ChevronRight size={16} />
        </span>
      </button>
      <div className="advice" id={id} hidden={!open}>
        <p>
          <img width="22" height="22" alt="하또의 조언" src={mark} />
          {advice}
        </p>
        <div className="actions">
          <button className="small" aria-haspopup="dialog" onClick={onDetail}>
            <Expand size={14} />
            크게 보기
          </button>
        </div>
      </div>
    </article>
  );
}

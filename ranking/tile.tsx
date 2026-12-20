import { useId, useRef, useState, type KeyboardEventHandler } from "react";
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
  const { rank, sign, forecast, advice } = result;
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const phrase =
    ("phrase" in result &&
      typeof result.phrase === "string" &&
      result.phrase) ||
    forecast.split(" ").slice(0, 2).join(" ");
  const start = highlighted ? forecast.indexOf(phrase) : -1;
  return (
    <article
      className="reading-row"
      data-sign={sign}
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
        aria-label={
          date === undefined
            ? undefined
            : dayName(date) +
              " " +
              rank +
              "위 " +
              signs[sign][0] +
              " " +
              forecast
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
          {highlighted && <span className="tag me">선택</span>}
          <ChevronRight size={16} />
        </span>
        <span className="forecast">
          {start < 0 ? (
            forecast
          ) : (
            <>
              {forecast.slice(0, start)}
              <mark>{phrase}</mark>
              {forecast.slice(start + phrase.length)}
            </>
          )}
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

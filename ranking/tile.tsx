import type { KeyboardEventHandler } from "react";
import { Zodiac } from "../character/components/art";
import { signs } from "../character/fortune";
import type { Reading } from "./editions";

type FortuneTileProps = {
  date: string;
  result: Reading;
  highlighted: boolean;
  current: boolean;
  onKeyDown: KeyboardEventHandler<HTMLButtonElement>;
  onClick: () => void;
};

export function FortuneTile({
  date,
  result,
  highlighted,
  current,
  onKeyDown,
  onClick,
}: FortuneTileProps) {
  const { rank, sign, forecast } = result;
  const name = signs[sign][0];
  return (
    <button
      className="fortune"
      data-rank={rank}
      data-highlight={highlighted || undefined}
      tabIndex={current ? 0 : -1}
      aria-label={date + " " + rank + "위 " + name + " " + forecast}
      aria-haspopup="dialog"
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      <span>
        <Zodiac sign={sign} />
        {name}
      </span>
      <span>{forecast}</span>
    </button>
  );
}

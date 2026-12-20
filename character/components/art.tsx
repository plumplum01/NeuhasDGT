import { glyph } from "../zodiac";
import hatto from "../hatto.svg?raw";

// Only static, repository-owned SVG markup is injected here.
export function Zodiac({ sign }: { sign: number }) {
  return (
    <span
      className="zodiac-icon"
      dangerouslySetInnerHTML={{ __html: glyph(sign) }}
    />
  );
}

const peeking = { __html: hatto.replace("0 0 540 484", "0 0 540 298") };
export function Hatto() {
  return (
    <span
      className="hatto"
      aria-hidden="true"
      dangerouslySetInnerHTML={peeking}
    />
  );
}

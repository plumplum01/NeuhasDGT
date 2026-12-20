import { useRef } from "react";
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

const full = { __html: hatto };
export function HattoEditor({
  mood,
  onPet,
  onTalk,
}: {
  mood?: string;
  onPet: () => void;
  onTalk: () => void;
}) {
  const touch = useRef<{ x: number; id: number; petted: boolean } | null>(null);
  return (
    <button
      id="editor"
      className="hatto"
      aria-label="하또와 대화하기"
      title="하또를 누르거나 쓰다듬어 보세요"
      data-mood={mood}
      dangerouslySetInnerHTML={full}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        touch.current = { x: e.clientX, id: e.pointerId, petted: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const p = touch.current;
        if (
          e.buttons &&
          p?.id === e.pointerId &&
          !p.petted &&
          Math.abs(e.clientX - p.x) > 32
        ) {
          p.petted = true;
          onPet();
        }
      }}
      onPointerCancel={() => (touch.current = null)}
      onClick={(e) => {
        if (!e.detail || !touch.current?.petted) onTalk();
      }}
    />
  );
}

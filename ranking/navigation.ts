import { useRef, type WheelEvent } from "react";

// Focus, layout and native scroll restoration may also move a scroll container.
// Only consume a neighboring date after horizontal input, including its momentum.
export function useNavigationIntent() {
  const active = useRef(false);
  function begin() {
    active.current = true;
  }
  function reset() {
    active.current = false;
  }
  return {
    active,
    begin,
    events: {
      onWheel(e: WheelEvent) {
        if (e.deltaX || e.shiftKey) begin();
      },
      onTouchMove: begin,
      onPointerDownCapture: reset,
      onKeyDownCapture: reset,
    },
  };
}

import { dateKey, minutes, time, type Appointment } from "./calendar";
import { make } from "./ui";
// Defer pointer capture so a stationary click still opens its original target.
export function beginDrag(
  down: PointerEvent,
  grid: HTMLElement,
  axis: HTMLElement,
  hour: number,
  events: Appointment[],
  commit: (item: Appointment) => Promise<void>,
) {
  if (down.button !== 0 || down.pointerType === "touch") return;
  const target = down.target as HTMLElement;
  if (!target.closest(".slots,.head") || target.closest(".bundle")) return;
  const card = target.closest<HTMLElement>(".card");
  const event = card && events.find((e) => e.id === card.dataset.id);
  const px = (n: number) => n + "px";
  const initial = grid.scrollLeft,
    box = grid.getBoundingClientRect();
  let active = false,
    ghost: HTMLElement | undefined,
    drop: Appointment | undefined;
  const shiftY = card ? down.clientY - card.getBoundingClientRect().top : 0;
  function movePointer(e: PointerEvent) {
    const dx = e.clientX - down.clientX,
      dy = e.clientY - down.clientY;
    if (!active) {
      if ((card ? Math.hypot(dx, dy) : Math.abs(dx)) < 6) return;
      active = true;
      grid.setPointerCapture(down.pointerId);
      grid.classList.add("dragging");
      card?.classList.add("source");
    }
    if (!event) {
      grid.scrollLeft = initial - dx;
      return;
    }
    const hit = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".slots");
    if (!hit || e.clientX < box.left + axis.offsetWidth) {
      ghost?.remove();
      drop = undefined;
      return;
    }
    const day = Number(hit.parentElement!.dataset.day);
    const duration = minutes(event.end) - minutes(event.start);
    const start = Math.max(
      0,
      Math.min(
        1439 - duration,
        Math.abs(dy) < 7
          ? minutes(event.start)
          : Math.round(
              ((e.clientY - hit.getBoundingClientRect().top - shiftY) / hour) *
                4,
            ) * 15,
      ),
    );
    if (drop?.date === dateKey(day) && drop?.start === time(start)) return;
    ghost?.remove();
    drop = {
      ...event,
      date: dateKey(day),
      start: time(start),
      end: time(start + duration),
    };
    ghost = make(
      hit,
      "div",
      "ghost " + event.category,
      drop.start + " – " + drop.end + "  " + event.title,
    );
    ghost.style.top = px((start * hour) / 60);
    ghost.style.height = px(Math.max(26, (duration * hour) / 60 - 3));
  }
  function finish(e: Event) {
    window.removeEventListener("pointermove", movePointer);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    window.removeEventListener("blur", finish);
    window.removeEventListener("keydown", escape);
    if (!active) return;
    if (grid.hasPointerCapture(down.pointerId))
      grid.releasePointerCapture(down.pointerId);
    grid.classList.remove("dragging");
    card?.classList.remove("source");
    ghost?.remove();
    const prevent = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
    };
    grid.addEventListener("click", prevent, { once: true, capture: true });
    setTimeout(() => grid.removeEventListener("click", prevent, true), 0);
    if (
      e.type === "pointerup" &&
      drop &&
      event &&
      (drop.date !== event.date || drop.start !== event.start)
    )
      void commit(drop);
  }
  function escape(e: KeyboardEvent) {
    if (e.key === "Escape") finish(e);
  }
  window.addEventListener("pointermove", movePointer);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
  window.addEventListener("blur", finish);
  window.addEventListener("keydown", escape);
}

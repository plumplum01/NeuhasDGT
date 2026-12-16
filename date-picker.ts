import {
  dateKey,
  dayOf,
  monthStart,
  parts,
  today,
  weekday,
  weekStart,
} from "./calendar";
import { get, make, motion } from "./ui";

const weekdays = "일월화수목금토";
const minimum = dayOf("1000-01-01");
const maximum = dayOf("9999-12-31");
const clamp = (d: number) => Math.min(maximum, Math.max(minimum, d));
function dateLabel(day: number) {
  const d = parts(day);
  return (
    d.getUTCFullYear() +
    "년 " +
    (d.getUTCMonth() + 1) +
    "월 " +
    d.getUTCDate() +
    "일 (" +
    weekdays[weekday(day)] +
    ")"
  );
}
// Browsing moves the focus only. Choosing a day updates the editor draft.
export function initDatePicker(
  editor: HTMLDialogElement,
  field: HTMLInputElement,
) {
  const trigger = get<HTMLButtonElement>("#dateTrigger");
  const picker = get<HTMLElement>("#datePicker");
  const grid = get("#pickerGrid");
  const month = get<HTMLButtonElement>("#pickerMonth");
  const back = get<HTMLButtonElement>("#pickerBack");
  const next = get<HTMLButtonElement>("#pickerNext");
  let cursor = today(),
    months = false;

  function sync() {
    const label = dateLabel(dayOf(field.value));
    get("#dateTrigger span").textContent = label;
    trigger.setAttribute("aria-label", "날짜, " + label);
  }
  function position() {
    if (!picker.matches(":popover-open")) return;
    const rect = trigger.getBoundingClientRect();
    const { offsetHeight: h, offsetWidth: w } = picker;
    const above = rect.top - 6 - h,
      below = rect.bottom + 6;
    const top =
      below + h <= innerHeight - 8
        ? below
        : above >= 8
          ? above
          : Math.min(below, innerHeight - h - 8);
    picker.style.top = Math.max(8, top) + "px";
    picker.style.left =
      Math.max(8, Math.min(innerWidth - w - 8, rect.left)) + "px";
  }
  function close() {
    picker.hidePopover();
    trigger.focus({ preventScroll: true });
  }
  function select(day: number) {
    field.value = dateKey(day);
    sync();
    field.dispatchEvent(new Event("input", { bubbles: true }));
    close();
  }
  function shiftMonth(n: number) {
    const end = monthStart(cursor, n + 1) - 1;
    cursor = clamp(
      Math.min(monthStart(cursor, n) + parts(cursor).getUTCDate() - 1, end),
    );
  }
  function draw(focus = false) {
    const selected = dayOf(field.value),
      current = today();
    const year = parts(cursor).getUTCFullYear();
    const start = monthStart(cursor);
    const unit = months ? "해" : "달";
    next.setAttribute("aria-label", "다음 " + unit);
    back.setAttribute("aria-label", "이전 " + unit);
    next.disabled = months ? year === 9999 : start === monthStart(maximum);
    back.disabled = months ? year === 1000 : start === minimum;
    get("#pickerMonth span").textContent =
      year +
      "년" +
      (months ? "" : " " + (parts(cursor).getUTCMonth() + 1) + "월");
    month.title = months ? "날짜 선택" : "월 선택";
    grid.classList.toggle("months", months);
    grid.setAttribute("aria-label", months ? "월" : "날짜");
    grid.replaceChildren();
    if (!months) for (const d of weekdays) make(grid, "span", "", d);
    for (let i = 0; i < (months ? 12 : 42); i++) {
      const day = months
        ? monthStart(cursor, i - parts(cursor).getUTCMonth())
        : weekStart(start) + i;
      const button = make(
        grid,
        "button",
        "",
        months ? i + 1 + "월" : String(parts(day).getUTCDate()),
      );
      button.type = "button";
      button.disabled = day < minimum || day > maximum;
      button.tabIndex = day === (months ? start : cursor) ? 0 : -1;
      button.classList.toggle("outside", !months && monthStart(day) !== start);
      button.setAttribute(
        "aria-pressed",
        String(day === (months ? monthStart(selected) : selected)),
      );
      if (day === (months ? monthStart(current) : current))
        button.setAttribute("aria-current", months ? "true" : "date");
      if (!months) button.setAttribute("aria-label", dateLabel(day));
      button.onclick = () => {
        if (!months) {
          select(day);
          return;
        }
        shiftMonth(i - parts(cursor).getUTCMonth());
        months = false;
        draw(true);
      };
    }
    position();
    if (focus)
      grid
        .querySelector<HTMLButtonElement>('[tabindex="0"]')
        ?.focus({ preventScroll: true });
  }
  function page(n: number) {
    shiftMonth(n * (months ? 12 : 1));
    draw();
  }
  back.onclick = () => page(-1);
  next.onclick = () => page(1);
  month.onclick = () => {
    months = !months;
    draw(true);
  };
  get("#pickerToday").onclick = () => select(today());
  grid.onkeydown = (e) => {
    const step = months ? 3 : 7;
    const offset: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -step,
      ArrowDown: step,
    };
    if (e.key in offset) {
      if (months) shiftMonth(offset[e.key]);
      else cursor = clamp(cursor + offset[e.key]);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      shiftMonth(
        (e.key === "PageUp" ? -1 : 1) * (months || e.shiftKey ? 12 : 1),
      );
    } else return;
    e.preventDefault();
    draw(true);
  };
  picker.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    if (e.key === "Tab") {
      const buttons = Array.from(
        picker.querySelectorAll<HTMLButtonElement>(
          'button:not(:disabled):not([tabindex="-1"])',
        ),
      );
      const index = buttons.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      const target = buttons[index + (e.shiftKey ? -1 : 1)];
      e.preventDefault();
      if (target) target.focus();
      else {
        close();
        if (!e.shiftKey) get("[name=start]").focus();
      }
    }
  };
  // A native popover is in the top layer, so scrolling the editor cannot clip the grid.
  trigger.setAttribute("popovertarget", picker.id);
  picker.addEventListener("beforetoggle", (e) => {
    const opening = (e as ToggleEvent).newState === "open";
    trigger.setAttribute("aria-expanded", String(opening));
    if (opening) {
      cursor = dayOf(field.value);
      months = false;
      draw();
    }
  });
  picker.addEventListener("toggle", () => {
    if (!picker.matches(":popover-open")) return;
    position();
    grid
      .querySelector<HTMLButtonElement>('[tabindex="0"]')
      ?.focus({ preventScroll: true });
    motion(
      picker,
      [
        { opacity: 0, transform: "scale(.98)" },
        { opacity: 1, transform: "none" },
      ],
      180,
    );
  });
  window.addEventListener("resize", position);
  editor.addEventListener("scroll", position);
  editor.addEventListener("close", () => picker.hidePopover());
  return sync;
}

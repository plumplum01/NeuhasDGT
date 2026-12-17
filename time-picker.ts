import { pad, time } from "./calendar";
import { make, motion, placePicker } from "./ui";

function parseTime(value: string) {
  const match = /^(\d{1,2}):?(\d{2})$/.exec(value.trim());
  if (!match || +match[1] > 23 || +match[2] > 59) return null;
  return +match[1] * 60 + +match[2];
}
function duration(total: number) {
  const hours = Math.floor(total / 60),
    mins = total % 60;
  return [hours ? hours + "시간" : "", mins ? mins + "분" : ""]
    .filter(Boolean)
    .join(" ");
}

export function initTimePickers(
  editor: HTMLDialogElement,
  start: HTMLInputElement,
  end: HTMLInputElement,
) {
  function normalize(input: HTMLInputElement) {
    const n = parseTime(input.value);
    if (n === null) return false;
    input.value = time(n);
    return true;
  }
  function updateEnd() {
    const from = parseTime(start.value),
      to = parseTime(end.value);
    if (from !== null && to !== null && from >= to)
      end.value = time(Math.min(1439, from + 60));
  }
  for (const input of [start, end]) {
    const field = input.parentElement!;
    const popup = field.querySelector<HTMLElement>(".time-list")!;
    const isOpen = () => popup.matches(":popover-open");
    const position = () => placePicker(popup, field);
    const headings = make(popup, "div", "time-headings");
    const columns = make(popup, "div", "time-columns");
    const footer = make(popup, "div", "time-footer");
    const summary = make(footer, "span");
    summary.setAttribute("aria-live", "polite");
    const done = make(footer, "button", "", "완료");
    done.type = "button";
    done.tabIndex = -1;
    let value = 0,
      minimum = 0,
      original = "",
      changed = false;
    const maximum = input === start ? 1438 : 1439;
    type Unit = "hours" | "minutes";
    let unit: Unit = "hours";
    const clamp = (n: number) => Math.max(minimum, Math.min(maximum, n));
    const hour = () => Math.floor(value / 60);
    function range(key: Unit) {
      return key === "hours"
        ? [Math.floor(minimum / 60), Math.floor(maximum / 60)]
        : [
            Math.max(0, minimum - hour() * 60),
            Math.min(59, maximum - hour() * 60),
          ];
    }
    function column(key: Unit, label: string, count: number) {
      make(headings, "span", "", label);
      const col = make(columns, "div", "time-column");
      col.id = popup.id + "-" + key;
      col.setAttribute("role", "listbox");
      col.setAttribute("aria-label", label);
      for (let i = 0; i < count; i++) {
        const option = make(col, "div", "time-option", pad(i));
        option.id = col.id + "-" + i;
        option.setAttribute("role", "option");
        option.setAttribute("aria-label", i + label);
        option.onclick = () => {
          if (option.getAttribute("aria-disabled") !== "true") choose(key, i);
        };
      }
      return col;
    }
    const lists = {
      hours: column("hours", "시", 24),
      minutes: column("minutes", "분", 60),
    };
    function paint(center = false) {
      for (const key of ["hours", "minutes"] as const) {
        const col = lists[key],
          [lo, hi] = range(key);
        const selected = key === "hours" ? hour() : value % 60;
        const current = col.children[selected] as HTMLElement;
        col.classList.toggle("active", key === unit);
        if (key === unit)
          input.setAttribute("aria-activedescendant", current.id);
        Array.from(col.children).forEach((option, i) => {
          option.setAttribute("aria-selected", String(i === selected));
          option.setAttribute("aria-disabled", String(i < lo || i > hi));
        });
        if (!isOpen()) continue;
        const y = current.offsetTop,
          h = current.offsetHeight;
        if (center) col.scrollTop = y - (col.clientHeight - h) / 2;
        else if (y < col.scrollTop) col.scrollTop = y;
        else if (y + h > col.scrollTop + col.clientHeight)
          col.scrollTop = y + h - col.clientHeight;
      }
      const from = parseTime(start.value);
      summary.textContent =
        input === end && from !== null && value > from
          ? duration(value - from)
          : time(value);
    }
    function choose(key: Unit, n: number) {
      unit = key;
      const [lo, hi] = range(key);
      const part = Math.max(lo, Math.min(hi, n));
      value = clamp(
        key === "hours" ? part * 60 + (value % 60) : hour() * 60 + part,
      );
      input.value = time(value);
      changed = true;
      paint(true);
    }
    function finish() {
      if (!changed) choose(unit, unit === "hours" ? hour() : value % 60);
      popup.hidePopover();
      input.focus({ preventScroll: true });
      input.select();
    }
    done.onclick = finish;
    popup.onmousedown = (e) => e.preventDefault();
    popup.addEventListener("beforetoggle", (event) => {
      const opening = (event as ToggleEvent).newState === "open";
      input.setAttribute("aria-expanded", String(opening));
      if (opening) {
        original = input.value;
        changed = false;
        unit = "hours";
        const from = parseTime(start.value);
        minimum = input === end && from !== null ? Math.min(1439, from + 1) : 0;
        value = clamp(parseTime(original) ?? minimum);
        paint();
      } else {
        input.removeAttribute("aria-activedescendant");
        if (changed) {
          if (input === start) updateEnd();
          input.form?.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    });
    popup.addEventListener("toggle", () => {
      if (!isOpen()) return;
      input.focus({ preventScroll: true });
      position();
      paint(true);
      motion(
        popup,
        [
          { opacity: 0, transform: "scale(.98)" },
          { opacity: 1, transform: "none" },
        ],
        180,
      );
    });
    input.onclick = () => {
      if (!isOpen()) popup.showPopover();
      input.select();
    };
    input.oninput = () => {
      if (isOpen()) {
        changed = false;
        popup.hidePopover();
      }
    };
    input.onchange = () => {
      if (normalize(input) && input === start) updateEnd();
    };
    input.onkeydown = (e) => {
      if (e.isComposing) return;
      const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      if (!isOpen() && !step) {
        if (e.key === "Enter" && input === start && normalize(start))
          updateEnd();
        return;
      }
      if (e.key === "Tab") {
        popup.hidePopover();
        return;
      }
      if (
        !step &&
        !["Escape", "Enter", "ArrowLeft", "ArrowRight"].includes(e.key)
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        input.value = original;
        changed = false;
        popup.hidePopover();
      } else if (e.key === "Enter") finish();
      else if (step) {
        if (!isOpen()) popup.showPopover();
        choose(unit, (unit === "hours" ? hour() : value % 60) + step);
      } else {
        unit = e.key === "ArrowLeft" ? "hours" : "minutes";
        paint();
      }
    };
    window.addEventListener("resize", position);
    editor.addEventListener("scroll", position);
    editor.addEventListener("close", () => popup.hidePopover());
  }
  return () => [start, end].find((input) => !normalize(input));
}

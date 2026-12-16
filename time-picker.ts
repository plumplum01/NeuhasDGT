import { time } from "./calendar";
import { check, make, motion, placePicker } from "./ui";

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
    const list = field.querySelector<HTMLElement>("[role=listbox]")!;
    const isOpen = () => list.matches(":popover-open");
    const position = () => {
      if (isOpen()) {
        list.style.setProperty(
          "--time-width",
          Math.max(146, field.offsetWidth) + "px",
        );
        placePicker(list, field);
      }
    };
    let active = 0;
    function highlight(i: number, center = false) {
      const options = list.children;
      options[active]?.classList.remove("active");
      active = Math.max(0, Math.min(options.length - 1, i));
      const option = options[active] as HTMLElement;
      option.classList.add("active");
      input.setAttribute("aria-activedescendant", option.id);
      const y = option.offsetTop,
        h = option.offsetHeight;
      if (center) list.scrollTop = y - (list.clientHeight - h) / 2;
      else if (y < list.scrollTop + 5) list.scrollTop = y - 5;
      else if (y + h > list.scrollTop + list.clientHeight - 5)
        list.scrollTop = y + h - list.clientHeight + 5;
    }
    function choose(option: HTMLElement) {
      input.value = option.dataset.time!;
      if (input === start) updateEnd();
      list.hidePopover();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus({ preventScroll: true });
      input.select();
    }
    function render() {
      list.replaceChildren();
      const from = parseTime(start.value);
      const current = parseTime(input.value);
      const min = input === end && from !== null ? Math.min(1439, from + 1) : 0;
      const max = input === start ? 1438 : 1439;
      const choices = new Set<number>();
      for (let n = Math.ceil(min / 15) * 15; n <= max; n += 15) choices.add(n);
      if (input === end) choices.add(1439);
      if (current !== null && current >= min && current <= max)
        choices.add(current);
      active = 0;
      for (const n of [...choices].sort((a, b) => a - b)) {
        const value = time(n);
        const option = make(list, "div", "time-option", value);
        option.id = list.id + "-" + n;
        option.dataset.time = value;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(n === current));
        if (input === end && from !== null && n > from)
          make(option, "small", "", duration(n - from));
        if (n === current) {
          active = list.childElementCount - 1;
          if (input === start) option.append(check());
        }
        option.onclick = () => choose(option);
      }
    }
    list.onmousedown = (e) => e.preventDefault();
    list.addEventListener("beforetoggle", (event) => {
      const opening = (event as ToggleEvent).newState === "open";
      input.setAttribute("aria-expanded", String(opening));
      if (opening) render();
      else input.removeAttribute("aria-activedescendant");
    });
    list.addEventListener("toggle", () => {
      if (!isOpen()) return;
      input.focus({ preventScroll: true });
      position();
      highlight(active, true);
      motion(
        list,
        [
          { opacity: 0, transform: "scale(.98)" },
          { opacity: 1, transform: "none" },
        ],
        180,
      );
    });
    input.onclick = () => {
      if (!isOpen()) list.showPopover();
      input.select();
    };
    input.oninput = () => {
      if (isOpen()) list.hidePopover();
    };
    input.onchange = () => {
      if (normalize(input) && input === start) updateEnd();
    };
    input.onkeydown = (e) => {
      if (e.isComposing) return;
      const arrow = e.key === "ArrowUp" || e.key === "ArrowDown";
      if (!isOpen() && !arrow) {
        if (e.key === "Enter" && input === start && normalize(start))
          updateEnd();
        return;
      }
      if (e.key === "Tab") {
        list.hidePopover();
        return;
      }
      if (!arrow && e.key !== "Escape" && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        list.hidePopover();
        return;
      }
      if (e.key === "Enter") {
        choose(list.children[active] as HTMLElement);
        return;
      }
      if (!isOpen()) list.showPopover();
      highlight(active + (e.key === "ArrowUp" ? -1 : 1));
    };
    window.addEventListener("resize", position);
    editor.addEventListener("scroll", position);
    editor.addEventListener("close", () => list.hidePopover());
  }
  return () => [start, end].find((input) => !normalize(input));
}

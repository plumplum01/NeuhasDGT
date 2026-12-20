import { initTimePickers } from "./time-picker";
import { initDatePicker } from "./date-picker";
import { beginDrag } from "./drag";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import "./character/theme.css";
import {
  categories,
  keys,
  type Appointment,
  type Category,
  dateKey,
  dayOf,
  weekday,
  weekStart,
  monthStart,
  parts,
  today,
  time,
  minutes,
  layout,
  repository,
  storageKey,
} from "./calendar";
import {
  get,
  make,
  initIcons,
  symbol,
  check,
  place,
  motion,
  reduced,
} from "./ui";

initIcons();
const grid = get("#grid"),
  track = get("#timeline"),
  axis = get("#axis"),
  mini = get("#mini"),
  empty = get<HTMLButtonElement>("#empty");
const editor = get<HTMLDialogElement>("#editor"),
  panel = get<HTMLDialogElement>("#panel"),
  form = get<HTMLFormElement>("form"),
  query = get<HTMLInputElement>("#query");
const field = (name: string) => get<HTMLInputElement>("[name=" + name + "]");
const validateTimes = initTimePickers(editor, field("start"), field("end"));
const syncDatePicker = initDatePicker(editor, field("date"));
const hour = parseFloat(
  getComputedStyle(document.documentElement).getPropertyValue("--hour"),
);
const days = "일월화수목금토",
  px = (n: number) => n + "px";
const monthLabel = (day: number) =>
  parts(day).getUTCFullYear() + "년 " + (parts(day).getUTCMonth() + 1) + "월";
const label = (d: number) =>
  parts(d).getUTCMonth() +
  1 +
  "월 " +
  parts(d).getUTCDate() +
  "일 (" +
  days[weekday(d)] +
  ")";
const enabled = new Set<Category>(keys);
const columns = new Map<number, HTMLElement>();
let events: Appointment[] = [],
  byDay = new Map<number, Appointment[]>();
let selected = today(),
  first = weekStart(selected),
  month = monthStart(selected),
  count = 7,
  preferred = 7,
  width = 0,
  origin = 0;
let cursor = 540,
  keyboard = false,
  busy = false,
  blocked = false;
const buffer = 80;
function indexEvents() {
  byDay = new Map();
  for (const e of events
    .filter((e) => enabled.has(e.category))
    .sort((a, b) => a.start.localeCompare(b.start))) {
    const day = dayOf(e.date);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(e);
  }
}
function reload() {
  try {
    events = repository.load();
    blocked = false;
    indexEvents();
  } catch {
    blocked = true;
    notice("일정을 읽을 수 없습니다. 저장소를 확인하고 새로고침하세요.", true);
  }
  get<HTMLButtonElement>("#add").disabled = blocked;
}
function updateMini() {
  const wasFocused = mini.contains(document.activeElement);
  const focusIndex = Array.from(mini.children).indexOf(document.activeElement!);
  get("#month").textContent = monthLabel(month);
  mini.replaceChildren();
  for (const d of days) make(mini, "span", "", d);
  const start = weekStart(month);
  for (let d = start; d < start + 42; d++) {
    const b = make(mini, "button", "", String(parts(d).getUTCDate()));
    b.setAttribute("aria-label", label(d));
    b.classList.toggle("dim", monthStart(d) !== month);
    b.classList.toggle("selected", visible(d));
    b.classList.toggle("picked", d === selected);
    b.tabIndex =
      d === (monthStart(selected) === month ? selected : month) ? 0 : -1;
    b.onkeydown = (e) => {
      const offset: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
      };
      if (!(e.key in offset)) return;
      e.stopPropagation();
      e.preventDefault();
      const next = d + offset[e.key];
      month = monthStart(next);
      updateMini();
      (mini.children[7 + next - weekStart(month)] as HTMLElement).focus();
    };
    if (d === today()) b.setAttribute("aria-current", "date");
    b.onclick = () => {
      go(count === 7 ? weekStart(d) : d, d);
      if (innerWidth <= 960) toggleSidebar(false);
    };
  }
  if (wasFocused)
    (mini.children[focusIndex] as HTMLElement)?.focus({ preventScroll: true });
}
function toggleSidebar(open: boolean) {
  document.body.classList.toggle("collapsed", !open);
  get("main").inert = open && innerWidth <= 960;
  if (open) get("#collapse").focus();
  else get("#menu").focus();
}
get("#collapse").onclick = () => toggleSidebar(false);
get("#menu").onclick = () => toggleSidebar(true);
const compact = matchMedia("(max-width:960px)");
document.body.classList.toggle("collapsed", compact.matches);
compact.onchange = () => toggleSidebar(!compact.matches);
get("#back").onclick = () => {
  month = monthStart(month, -1);
  updateMini();
};
get("#forward").onclick = () => {
  month = monthStart(month, 1);
  updateMini();
};
for (const key of keys) {
  const row = make(get("#filters"), "label", key);
  const box = make(row, "input");
  box.type = "checkbox";
  box.checked = true;
  box.id = key;
  make(row, "span", "box").append(check());
  row.append(categories[key]);
  box.onchange = () => {
    box.checked ? enabled.add(key) : enabled.delete(key);
    refresh();
  };
  get<HTMLSelectElement>("[name=category]").add(
    new Option(categories[key], key),
  );
}
function visible(d: number) {
  return d >= first && d < first + count;
}
function heading() {
  const a = parts(first),
    b = parts(first + count - 1);
  get("#heading").textContent =
    monthLabel(first) +
    (a.getUTCMonth() === b.getUTCMonth()
      ? ""
      : a.getUTCFullYear() !== b.getUTCFullYear()
        ? " – " + monthLabel(first + count - 1)
        : " – " + (b.getUTCMonth() + 1) + "월");
  const hasEvents = Array.from({ length: count }, (_, i) =>
    byDay.has(first + i),
  ).some(Boolean);
  empty.hidden = hasEvents || blocked;
  empty.textContent = enabled.size
    ? "일정이 없습니다  ·  ＋ 일정 추가"
    : "모든 캘린더 표시";
  updateMini();
}
empty.onclick = () => {
  if (enabled.size) add();
  else {
    for (const k of keys) {
      enabled.add(k);
      get<HTMLInputElement>("#" + k).checked = true;
    }
    refresh();
  }
};
const now = new Date(),
  offset = -now.getTimezoneOffset() / 60;
make(axis, "div", "zone", "GMT" + (offset >= 0 ? "+" : "") + offset);
for (let h = 0; h < 24; h++) make(axis, "div", "hour", h ? time(h * 60) : "");
function drawItems(day: number, slots: HTMLElement) {
  slots.replaceChildren();
  make(slots, "div", "slot-focus");
  for (const cluster of layout(byDay.get(day) ?? [], hour)) {
    const lanes = Math.max(...cluster.map((c) => c.lane)) + 1;
    if (lanes > Math.max(1, Math.floor(width / 76))) {
      const firstBlock = cluster[0];
      const list = make(slots, "button", "bundle");
      make(
        list,
        "b",
        "",
        firstBlock.event.start + " · 일정 " + cluster.length + "개",
      );
      const size =
        Math.max(...cluster.map((c) => c.top + c.height)) - firstBlock.top;
      for (const block of cluster.slice(
        0,
        Math.min(3, Math.floor((size - 31) / 22)),
      )) {
        make(list, "span", block.event.category, block.event.title);
      }
      list.style.top = px(firstBlock.top);
      list.style.height = px(size);
      list.onclick = () =>
        showPanel(
          "list",
          cluster.map((c) => c.event),
          day,
        );
      continue;
    }
    for (const { event: e, top, height, lane } of cluster) {
      const card = make(slots, "button", "card " + e.category);
      card.dataset.id = e.id;
      const narrow = width / lanes < 112,
        small = height < 49;
      card.classList.toggle("small", small);
      card.classList.toggle("narrow", narrow);
      Object.assign(card.style, {
        top: px(top),
        height: px(height),
        width: "calc(" + 100 / lanes + "% - 6px)",
        left: "calc(" + (100 * lane) / lanes + "% + 3px)",
      });
      const title = make(card, "b");
      if (!narrow) title.append(symbol(e));
      make(title, "span", "", e.title);
      const range = e.start + " – " + e.end;
      make(card, "small", "", small || narrow ? e.start : range);
      card.title = [e.title, range, e.memo].join(" · ");
      card.setAttribute("aria-label", label(day) + " " + e.title + " " + range);
      card.onclick = () => edit(e, card.getBoundingClientRect());
    }
  }
}
function dayColumn(day: number) {
  const col = make(track, "div", "column");
  col.dataset.day = String(day);
  col.style.width = px(width);
  const head = make(col, "button", "head");
  head.setAttribute("aria-label", label(day) + " 선택");
  make(head, "span", "", days[weekday(day)]);
  make(head, "b", "", String(parts(day).getUTCDate()));
  head.onclick = () => {
    selected = day;
    month = monthStart(day);
    keyboard = false;
    sync();
    updateMini();
  };
  const slots = make(col, "div", "slots");
  slots.onclick = (e) => {
    if (e.target !== slots) return;
    const start = Math.min(
      1410,
      Math.max(
        0,
        Math.floor(
          ((e.clientY - slots.getBoundingClientRect().top) * 2) / hour,
        ) * 30,
      ),
    );
    selected = day;
    sync();
    updateMini();
    edit(draft(day, start), new DOMRect(e.clientX, e.clientY, 0, 0));
  };
  drawItems(day, slots);
  columns.set(day, col);
  return col;
}
function sync() {
  const d = new Date(),
    m = d.getHours() * 60 + d.getMinutes();
  for (const [day, col] of columns) {
    col.classList.toggle("today", day === today());
    col.classList.toggle("chosen", day === selected);
    col.style.setProperty("--now", px((m * hour) / 60));
    col.classList.toggle("keyboard", keyboard && day === selected);
    col.style.setProperty("--cursor", px((cursor * hour) / 60));
    col.querySelector(".slot-focus")!.textContent = "+ " + time(cursor);
    for (const b of col.querySelectorAll("button"))
      b.tabIndex = visible(day) ? 0 : -1;
    col
      .querySelector("button")!
      .setAttribute("aria-pressed", String(day === selected));
  }
}
// Keep native momentum scrolling. Only mount the viewport and two spare days per side.
function render() {
  const axisWidth = axis.offsetWidth;
  for (const [day, col] of columns)
    if (day < first - 2 || day >= first + count + 2) {
      col.remove();
      columns.delete(day);
    }
  for (let day = first - 2; day < first + count + 2; day++) {
    const col = columns.get(day) ?? dayColumn(day);
    const after = columns.get(day + 1);
    if (after && col.nextElementSibling !== after)
      track.insertBefore(col, after);
    col.style.left = px(axisWidth + (day - origin) * width);
  }
  sync();
  heading();
}
function refresh() {
  indexEvents();
  for (const [day, col] of columns)
    drawItems(day, col.querySelector(".slots")!);
  sync();
  heading();
}
function recenter(fraction = 0) {
  destination = undefined;
  origin = first - buffer;
  grid.scrollLeft = (buffer + fraction) * width;
  render();
}
function limit() {
  return innerWidth < 360 ? 1 : innerWidth < 760 ? 3 : 7;
}
function resize() {
  if (count !== Math.min(preferred, limit())) {
    changeView(preferred);
    return;
  }
  width = (grid.clientWidth - axis.offsetWidth) / count;
  track.style.width = px((2 * buffer + count) * width + axis.offsetWidth);
  for (const col of columns.values()) col.remove();
  columns.clear();
  recenter();
}
let idle = 0,
  frame = 0,
  destination: number | undefined;
function onScroll() {
  frame = 0;
  hint.remove();
  const day = origin + Math.round(grid.scrollLeft / width);
  if (day !== first) {
    first = day;
    if (destination === undefined && !visible(selected)) selected = first;
    month = monthStart(visible(selected) ? selected : first);
    render();
  }
  clearTimeout(idle);
  idle = window.setTimeout(() => {
    destination = undefined;
    if (!visible(selected)) {
      selected = first;
      sync();
      updateMini();
    }
    if (Math.abs(first - origin - buffer) > 30)
      recenter(grid.scrollLeft / width + origin - first);
  }, 180);
}
grid.onscroll = () => {
  if (!frame) frame = requestAnimationFrame(onScroll);
};
function go(day: number, pick: number) {
  selected = pick;
  month = monthStart(pick);
  keyboard = false;
  const delta = day - first;
  if (
    Math.abs(delta) > count * 2 ||
    Math.abs(day - origin - buffer) > buffer - 2
  ) {
    first = day;
    recenter();
    if (delta)
      motion(track, [
        {
          opacity: 0.55,
          transform: "translateX(" + Math.sign(delta) * 16 + "px)",
        },
        { opacity: 1, transform: "none" },
      ]);
  } else {
    destination = day;
    grid.scrollTo({
      left: (day - origin) * width,
      behavior: reduced() ? "instant" : "smooth",
    });
    sync();
    heading();
    if (!delta) onScroll();
  }
}
function move(n: number) {
  const target = (destination ?? first) + n * count;
  go(target, target);
}
function home() {
  go(count === 7 ? weekStart(today()) : today(), today());
}
get("#today").onclick = home;
get("#prev").onclick = () => move(-1);
get("#next").onclick = () => move(1);
function changeView(n: number) {
  preferred = n;
  count = Math.min(n, limit());
  first = count === 7 ? weekStart(selected) : selected;
  for (const b of document.querySelectorAll<HTMLButtonElement>(
    "#view button",
  )) {
    b.disabled = Number(b.value) > limit();
    b.setAttribute("aria-pressed", String(Number(b.value) === count));
    b.onclick = () => changeView(Number(b.value));
  }
  resize();
}
let editing: Appointment | undefined,
  anchor: DOMRect | undefined,
  deleted: Appointment | undefined,
  toastTimer = 0;
function draft(day: number, start: number): Appointment {
  return {
    id: "",
    title: "",
    date: dateKey(day),
    start: time(start),
    end: time(Math.min(1439, start + 60)),
    category: [...enabled][0] ?? "personal",
    memo: "",
  };
}
function add() {
  if (!blocked) edit(draft(selected, keyboard ? cursor : 540));
}
get("#add").onclick = add;
function swatch() {
  get("#swatch").className = field("category").value;
}
field("category").onchange = swatch;
function edit(item: Appointment, rect?: DOMRect) {
  if (busy || blocked) return;
  editing = item;
  anchor = rect;
  for (const key of [
    "title",
    "category",
    "date",
    "start",
    "end",
    "memo",
  ] as const)
    field(key).value = item[key];
  get("#mode").textContent = item.id ? "일정 수정" : "새 일정";
  cards()
    .find((c) => c.dataset.id === item.id)
    ?.classList.add("editing");
  get("#remove").hidden = !item.id;
  get("output").textContent = "";
  swatch();
  syncDatePicker();
  editor.showModal();
  place(editor, rect);
  field("title").focus();
  field("title").select();
  motion(editor, [
    { opacity: 0, transform: "scale(.97) translateY(3px)" },
    { opacity: 1, transform: "none" },
  ]);
}
let pendingReload = false;
function applyExternalChange() {
  pendingReload = false;
  deleted = undefined;
  get("#notice").hidden = true;
  reload();
  refresh();
}
editor.onclose = () => {
  get<HTMLElement>(".editing")?.classList.remove("editing");
  if (pendingReload) applyExternalChange();
};
const closeEditor = () => {
  if (!busy) editor.close();
};
get("#close").onclick = get("#cancel").onclick = closeEditor;
editor.oncancel = (e) => {
  if (busy) e.preventDefault();
};
new ResizeObserver(() => {
  if (editor.open) place(editor, anchor);
}).observe(editor);
window.addEventListener("resize", () => {
  if (editor.open) place(editor);
});
function notice(message: string, persistent = false) {
  clearTimeout(toastTimer);
  const n = get("#notice");
  get("#notice span").textContent = message;
  get("#undo").hidden = !deleted;
  n.hidden = false;
  // Keep the undo hit target stationary even when a save notice is replaced.
  n.getAnimations().forEach((animation) => animation.cancel());
  motion(n, [{ opacity: 0 }, { opacity: 1 }], 160);
  if (!persistent)
    toastTimer = window.setTimeout(
      () => {
        n.hidden = true;
        deleted = undefined;
      },
      deleted ? 9000 : 2600,
    );
}
function alertError(message: string) {
  if (editor.open) get("output").textContent = message;
  else notice(message, true);
}
const cards = () => Array.from(track.querySelectorAll<HTMLElement>(".card"));
async function commit(item: Appointment, remove = false, restore = false) {
  if (busy || blocked) return;
  busy = true;
  const save = get<HTMLButtonElement>("#save");
  save.disabled = true;
  const status = window.setTimeout(() => {
    if (editor.open) get("output").textContent = "저장 중…";
  }, 120);
  const exists = events.some((e) => e.id === item.id);
  const next = remove
    ? events.filter((e) => e.id !== item.id)
    : exists
      ? events.map((e) => (e.id === item.id ? item : e))
      : [...events, item];
  try {
    await repository.save(next);
  } catch (e) {
    alertError(
      e instanceof Error && e.message === "conflict"
        ? "다른 탭에서 변경됐습니다. 초안을 복사하고 닫은 후 다시 열어 주세요."
        : "저장 실패 · 저장 공간과 브라우저 권한을 확인하세요.",
    );
    return;
  } finally {
    clearTimeout(status);
    busy = false;
    save.disabled = false;
  }
  const positions = new Map(
    cards().map((c) => [c.dataset.id, c.getBoundingClientRect()]),
  );
  const old = positions.get(item.id);
  const previous = events.find((e) => e.id === item.id);
  if (remove && old) {
    const copy = cards()
      .find((c) => c.dataset.id === item.id)!
      .cloneNode(true) as HTMLElement;
    document.body.append(copy);
    copy.inert = true;
    Object.assign(copy.style, {
      position: "fixed",
      left: px(old.x),
      top: px(old.y),
      width: px(old.width),
      pointerEvents: "none",
    });
    const anim = motion(
      copy,
      [{ opacity: 1 }, { opacity: 0, transform: "scale(.94)" }],
      160,
    );
    if (anim) anim.onfinish = () => copy.remove();
    else copy.remove();
  }
  if (editor.open) editor.close();
  events = next;
  if (!remove) {
    enabled.add(item.category);
    get<HTMLInputElement>("#" + item.category).checked = true;
    selected = dayOf(item.date);
    month = monthStart(selected);
    if (!visible(selected)) {
      first = selected;
      recenter();
    }
    const y = (minutes(item.start) * hour) / 60;
    if (
      (!previous ||
        previous.start !== item.start ||
        previous.date !== item.date ||
        !old) &&
      (y < grid.scrollTop || y > grid.scrollTop + grid.clientHeight - 116)
    )
      grid.scrollTop = Math.max(0, y - 120);
  }
  refresh();
  for (const { c, rect } of cards().map((c) => ({
    c,
    rect: c.getBoundingClientRect(),
  }))) {
    const prev = positions.get(c.dataset.id);
    if (
      prev &&
      (prev.left !== rect.left ||
        prev.top !== rect.top ||
        prev.width !== rect.width)
    ) {
      motion(c, [
        {
          transformOrigin: "left top",
          transform:
            "translate(" +
            px(prev.left - rect.left) +
            "," +
            px(prev.top - rect.top) +
            ") scaleX(" +
            prev.width / rect.width +
            ")",
        },
        { transformOrigin: "left top", transform: "none" },
      ]);
    } else if (!prev)
      motion(c, [
        { opacity: 0, transform: "scale(.97) translateY(4px)" },
        { opacity: 1, transform: "none" },
      ]);
  }
  if (remove) deleted = item;
  if (restore) deleted = undefined;
  notice(
    remove
      ? "일정을 삭제했습니다"
      : restore
        ? "일정을 복원했습니다"
        : "저장했습니다",
  );
  grid.focus({ preventScroll: true });
}
function undo() {
  if (deleted) void commit(deleted, false, true);
}
get("#undo").onclick = undo;
get("#remove").onclick = () => {
  if (editing?.id) void commit(editing, true);
};
form.addEventListener("keydown", (event) => {
  if (
    event.key === "Enter" &&
    !event.isComposing &&
    event.target instanceof HTMLInputElement
  ) {
    event.preventDefault();
    form.requestSubmit();
  }
});
form.onsubmit = (e) => {
  e.preventDefault();
  const invalidTime = validateTimes();
  if (invalidTime) {
    alertError("시간은 00:00부터 23:59까지 입력하세요.");
    invalidTime.focus();
    return;
  }
  const item = { ...editing!, ...Object.fromEntries(new FormData(form)) };
  item.title = item.title.trim();
  if (!item.title) {
    alertError("일정 제목을 입력하세요.");
    field("title").focus();
    return;
  }
  if (item.start >= item.end) {
    alertError("종료 시간을 시작 시간 이후로 설정하세요.");
    field("end").focus();
    return;
  }
  item.id ||=
    crypto.randomUUID?.() ??
    crypto.getRandomValues(new Uint32Array(4)).join("-");
  void commit(item);
};
form.oninput = () => {
  get("output").textContent = "";
};
const shortcuts = [
  ["일정 추가", "N"],
  ["검색", "/"],
  ["오늘", "T"],
  ["이전 · 다음 기간", "←  →"],
  ["일 · 3일 · 주", "1  3  7"],
  ["시간 선택", "↑  ↓"],
  ["작성 · 저장", "Enter"],
  ["닫기", "Esc"],
  ["삭제 실행 취소", "Ctrl / ⌘ Z"],
];
function showPanel(
  mode: "help" | "search" | "list",
  items = events,
  day = selected,
) {
  const result = get("#results");
  get("#panelTitle").textContent =
    mode === "help"
      ? "키보드 단축키"
      : mode === "search"
        ? "일정 검색"
        : label(day);
  query.hidden = mode !== "search";
  query.value = "";
  function results() {
    result.replaceChildren();
    if (mode === "help") {
      for (const [text, key] of shortcuts)
        make(make(result, "div", "shortcut", text), "kbd", "", key);
      return;
    }
    const q = query.value.trim().toLowerCase();
    const matches = items
      .filter((e) => (e.title + " " + e.memo).toLowerCase().includes(q))
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    if (!matches.length) make(result, "p", "", "일정이 없습니다");
    for (const e of matches) {
      const row = make(result, "button", e.category);
      row.title = e.title;
      make(row, "span", "", e.title);
      make(
        row,
        "small",
        "",
        (mode === "list" ? "" : e.date + "  ") + e.start + " – " + e.end,
      );
      row.onclick = () => {
        panel.close();
        edit(e);
      };
    }
  }
  query.oninput = results;
  results();
  panel.showModal();
  if (!query.hidden) query.focus();
  motion(panel, [
    { opacity: 0, transform: "translateY(8px)" },
    { opacity: 1, transform: "none" },
  ]);
}
get("#panel button").onclick = () => panel.close();
get("#search").onclick = () => showPanel("search");
get("#help").onclick = () => showPanel("help");
for (const dialog of [editor, panel]) {
  // The browser hides an open popover before the backdrop click reaches us.
  let dismissPopover = false;
  dialog.onpointerdown = () => {
    dismissPopover = !!dialog.querySelector(":popover-open");
  };
  dialog.onclick = (e) => {
    if (e.target !== dialog || busy || dismissPopover) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  };
}
window.addEventListener("keydown", (e) => {
  if (e.isComposing || editor.open || panel.open) return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key === "z" && deleted) {
      e.preventDefault();
      undo();
    }
    return;
  }
  if (e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === "escape" && get("main").inert) {
    toggleSidebar(false);
    return;
  }
  if (key === "?") showPanel("help");
  else if (get("main").inert) return;
  else if (key === "/") {
    e.preventDefault();
    showPanel("search");
  } else if (key === "t") home();
  else if (key === "n") {
    e.preventDefault();
    add();
  } else if (["1", "3", "7"].includes(key)) changeView(Number(key));
  else if (key === "enter" && e.target === grid) {
    e.preventDefault();
    add();
  } else if (key === "arrowleft" || key === "arrowright") {
    e.preventDefault();
    const direction = key === "arrowleft" ? -1 : 1;
    if (e.target === grid) {
      selected += direction;
      if (!visible(selected))
        go(selected < first ? selected : selected - count + 1, selected);
      keyboard = true;
      sync();
      updateMini();
    } else move(direction);
  } else if (key === "arrowup" || key === "arrowdown") {
    e.preventDefault();
    grid.focus({ preventScroll: true });
    keyboard = true;
    cursor = Math.min(
      1410,
      Math.max(0, cursor + (key === "arrowup" ? -30 : 30)),
    );
    const y = (cursor * hour) / 60;
    if (y < grid.scrollTop || y + 120 > grid.scrollTop + grid.clientHeight)
      grid.scrollTop = Math.max(0, y - 120);
    sync();
  }
});
grid.onblur = () => {
  keyboard = false;
  sync();
};
window.addEventListener("resize", () => {
  for (const b of document.querySelectorAll<HTMLButtonElement>("#view button"))
    b.disabled = Number(b.value) > limit();
});
const hint = document.createElement("div");
hint.className = "hint";
grid.onpointermove = (e) => {
  const target = e.target as HTMLElement;
  if (
    e.pointerType === "touch" ||
    e.buttons ||
    !target.matches(".slots") ||
    keyboard ||
    blocked
  ) {
    hint.remove();
    return;
  }
  const start = Math.floor((e.offsetY / hour) * 2) * 30;
  if (hint.parentElement !== target || hint.dataset.start !== String(start)) {
    hint.dataset.start = String(start);
    hint.textContent = "+ " + time(start);
    hint.style.top = px((start * hour) / 60);
    target.append(hint);
  }
};
grid.onpointerleave = () => hint.remove();
grid.onpointerdown = (e) => {
  hint.remove();
  if (!busy) beginDrag(e, grid, axis, hour, events, commit);
};
window.addEventListener("storage", (e) => {
  if (e.key === storageKey || e.key === null) {
    if (editor.open || busy) pendingReload = true;
    else {
      panel.close();
      applyExternalChange();
    }
  }
});
reload();
changeView(innerWidth < 560 ? 1 : innerWidth < 960 ? 3 : 7);
new ResizeObserver(resize).observe(grid);
grid.scrollTop = hour * 6.7;
setInterval(() => {
  sync();
  updateMini();
}, 60000);

import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import { calendarStories, validDay } from "./character/edition";
import {
  createIcons,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  PanelLeft,
} from "lucide";
import {
  categories,
  dateKey,
  shift,
  weekStart,
  time,
  minutes,
  repository,
} from "./calendar";
if (innerWidth <= 960) document.body.classList.add("collapsed");
createIcons({ icons: { ChevronLeft, ChevronRight, Plus, X, PanelLeft } });
const $ = (selector) => document.querySelector(selector);
const grid = $("#grid"),
  timeline = $("#timeline"),
  dialog = $("dialog"),
  form = $("form"),
  fields = form.elements;
const weekdays = "일월화수목금토";
const hourHeight = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--hour"),
  ),
  buffer = 21;
let events = [];
try {
  events = repository.load();
} catch {
  alert("저장된 일정을 읽을 수 없습니다. 브라우저 저장소를 확인하세요.");
  throw Error("Storage unavailable");
}
let first = weekStart(new Date()),
  month = new Date(),
  count = 7,
  width,
  origin,
  editing;
const enabled = new Set(Object.keys(categories));
// Show the newspaper overlay only when entering through the team view.
const issueDay = new URLSearchParams(location.search).get("times");
const stories = validDay(issueDay) ? calendarStories(issueDay) : [];
if (stories.length) {
  first = new Date(issueDay + "T12:00");
  count = innerWidth < 700 ? 1 : 3;
  $("#view").value = String(count);
  $(".fortune-link").href = "./character/?day=" + issueDay;
  $(".fortune-link").lastChild.textContent = "뉴하스 타임즈";
}
function element(parent, tag, label = "", className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = label;
  parent.append(node);
  return node;
}
for (const [key, [name, color]] of Object.entries(categories)) {
  const label = element($("#filters"), "label");
  const box = element(label, "input");
  box.type = "checkbox";
  box.checked = true;
  box.style.accentColor = color;
  label.append(name);
  box.onchange = () => {
    box.checked ? enabled.add(key) : enabled.delete(key);
    draw();
  };
  fields.category.add(new Option(name, key));
}
const monthTitle = (d) => d.getFullYear() + "년 " + (d.getMonth() + 1) + "월";
function mini() {
  $("#month").textContent = monthTitle(month);
  const container = $("#mini");
  container.replaceChildren();
  for (const day of weekdays) element(container, "span", day);
  const start = weekStart(new Date(month.getFullYear(), month.getMonth(), 1));
  for (let i = 0; i < 42; i++) {
    const d = shift(start, i),
      key = dateKey(d);
    const button = element(container, "button", d.getDate());
    if (d.getMonth() != month.getMonth()) button.classList.add("dim");
    if (key >= dateKey(first) && key <= dateKey(shift(first, count - 1)))
      button.classList.add("selected");
    if (key === dateKey(new Date())) button.classList.add("current");
    button.onclick = () => jump(d);
  }
}
function updateHeading() {
  const middle = shift(first, Math.floor(count / 2));
  $("#heading").textContent = monthTitle(middle);
  month = middle;
  mini();
}
function jump(d) {
  first = d;
  draw();
}
function goToday() {
  jump(count === 7 ? weekStart(new Date()) : new Date());
}
$("#today").onclick = goToday;
$("#view").onchange = (e) => {
  count = Number(e.target.value);
  jump(first);
};
$("#prev").onclick = () => jump(shift(first, -count));
$("#next").onclick = () => jump(shift(first, count));
$("#back").onclick = () => {
  month.setDate(1);
  month.setMonth(month.getMonth() - 1);
  mini();
};
$("#forward").onclick = () => {
  month.setDate(1);
  month.setMonth(month.getMonth() + 1);
  mini();
};
$("#menu").onclick = () => document.body.classList.toggle("collapsed");
$("#add").onclick = () => {
  const today = dateKey(new Date());
  edit(
    null,
    today >= dateKey(first) && today <= dateKey(shift(first, count - 1))
      ? today
      : dateKey(first),
    540,
  );
};
function draw() {
  width = (grid.clientWidth - 72) / count;
  origin = first;
  timeline.replaceChildren();
  const axis = element(timeline, "div", "", "axis");
  const offset = -new Date().getTimezoneOffset() / 60;
  element(axis, "div", "GMT" + (offset >= 0 ? "+" : "") + offset, "head");
  for (let h = 0; h < 24; h++)
    element(axis, "div", h ? time(h * 60) : "", "hour");
  for (let i = -buffer; i < count + buffer; i++) {
    const date = shift(first, i),
      key = dateKey(date);
    const column = element(timeline, "div", "", "column");
    column.style.width = width + "px";
    const head = element(column, "div", "", "head");
    element(head, "span", weekdays[date.getDay()]);
    element(
      head,
      "b",
      date.getDate(),
      key === dateKey(new Date()) ? "current" : "",
    );
    const slots = element(column, "div", "", "slots");
    slots.onclick = (e) => {
      if (e.target === slots)
        edit(null, key, Math.floor((e.offsetY / hourHeight) * 2) * 30);
    };
    const items = events
      .concat(stories)
      .filter((e) => e.date === key && enabled.has(e.category))
      .sort((a, b) => a.start.localeCompare(b.start));
    // Give simultaneous events separate lanes within each connected group.
    let group = [],
      until = -1;
    for (const item of items) {
      const start = minutes(item.start),
        end = minutes(item.end);
      if (start >= until) group = [];
      until = Math.max(until, end, start + 30);
      const card = element(slots, "button", "", "card");
      const [, accent, background, color] = categories[item.category];
      Object.assign(card.style, {
        top: (start * hourHeight) / 60 + "px",
        height: Math.max(36, ((end - start) * hourHeight) / 60 - 3) + "px",
        background,
        color,
        borderColor: accent,
      });
      element(card, "b", item.title);
      element(card, "small", item.start + " – " + item.end);
      card.title =
        item.title + " " + item.start + " – " + item.end + " " + item.memo;
      if (stories.includes(item)) {
        card.dataset.story = item.story;
        card.onclick = () =>
          location.assign("./character/?day=" + key + "&event=" + item.story);
      } else card.onclick = () => edit(item);
      group.push(card);
      group.forEach((c, index) => {
        c.style.left = "calc(" + (100 * index) / group.length + "% + 3px)";
        c.style.width = "calc(" + 100 / group.length + "% - 6px)";
      });
    }
  }
  grid.scrollLeft = Math.round(buffer * width);
  updateHeading();
}
let timer;
grid.onscroll = () => {
  const delta = Math.round(grid.scrollLeft / width) - buffer;
  const d = shift(origin, delta);
  if (dateKey(first) !== dateKey(d)) {
    first = d;
    updateHeading();
  }
  clearTimeout(timer);
  if (Math.abs(delta) > 7) timer = setTimeout(draw, 120);
};
function edit(item, date, start) {
  editing = item;
  const values = item ?? {
    date,
    start: time(start),
    end: time(Math.min(start + 60, 1439)),
    category: [...enabled][0] ?? "personal",
    title: "",
    memo: "",
  };
  for (const key of ["title", "start", "end", "category", "memo", "date"])
    fields[key].value = values[key];
  $("h3").textContent = item ? "일정 수정" : "새 일정";
  $("#remove").hidden = !item;
  $("output").value = "";
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
function commit(next, item) {
  try {
    repository.save(next);
  } catch {
    $("output").value = "저장 실패. 브라우저 저장 공간을 확인하세요.";
    return;
  }
  events = next;
  dialog.close();
  if (item) {
    enabled.add(item.category);
    $("#filters").children[
      Object.keys(categories).indexOf(item.category)
    ].firstChild.checked = true;
    if (
      item.date < dateKey(first) ||
      item.date > dateKey(shift(first, count - 1))
    )
      first = new Date(item.date + "T12:00");
    grid.scrollTop = Math.max(0, (minutes(item.start) * hourHeight) / 60 - 160);
  }
  draw();
}
form.onsubmit = (e) => {
  e.preventDefault();
  const item = Object.fromEntries(new FormData(form));
  item.title = item.title.trim();
  if (!item.title || item.start >= item.end) {
    $("output").value =
      "제목을 입력하고 종료 시간을 시작 시간 이후로 설정하세요.";
    return;
  }
  item.id =
    editing?.id ??
    crypto.randomUUID?.() ??
    crypto.getRandomValues(new Uint32Array(4)).join("-");
  commit(
    editing
      ? events.map((event) => (event.id === item.id ? item : event))
      : [...events, item],
    item,
  );
};
$("#remove").onclick = () => {
  if (confirm("이 일정을 삭제할까요?"))
    commit(events.filter((e) => e.id !== editing.id));
};
new ResizeObserver(draw).observe(grid);
draw();
grid.scrollTop = (stories.length ? 11.7 : 6.75) * hourHeight;

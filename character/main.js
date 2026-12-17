import "@fontsource-variable/noto-sans-kr";
import "@fontsource-variable/inter-tight";
import "@fontsource/nanum-pen-script";
import "./style.css";
import "./poster.css";
import { dateKey, shift } from "../calendar.js";
import { signs, dailyRanking } from "./fortune.js";
import { showReader } from "./reader.jsx";
import {
  people,
  meetings,
  pressForToday,
  issueFor,
  savePress,
  validDay,
  rehearsal,
} from "./edition.js";
import { paint, $, button as btn, avatar, icon, safe } from "./ui.js";
import hatto from "./hatto.svg?raw";
import hattoMark from "./mark.svg";

let today = dateKey(new Date());
const params = new URLSearchParams(location.search);
let day =
  validDay(params.get("day")) && params.get("day") <= today
    ? params.get("day")
    : today;
const store = pressForToday(today);
let me = store.me,
  page,
  noteIndex = 0,
  audio,
  speechTimer,
  toastTimer;
const dialog = $("dialog");
const editor = $("#editor");
let stage = "welcome";
editor.innerHTML = hatto;
const dateOf = () => new Date(day + "T12:00");
const stamp = (d) =>
  new Date(d + "T12:00").toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
    year: "numeric",
  });
const fortune = (i) => page.rows.find((row) => row.sign === page.signs[i]);
const eventTitle = (i) =>
  [meetings[i].start, meetings[i].title].filter(Boolean).join(" ");

const numbered = (items, fn) => items.map((item, i) => fn(item, i)).join("");
const choices = (list, value) =>
  numbered(
    list,
    (title, i) =>
      `<option value="${i}" ${i === value ? "selected" : ""}>${safe(title)}</option>`,
  );
const linkToCalendar = () => `../?times=${day}`;
const label = (name, html) => `<label>${name}${html}</label>`;
const textField = (name, placeholder, max = 65, required = true) =>
  `<input name="${name}" maxlength="${max}" placeholder="${placeholder}" ${required ? 'required pattern=".*\\S.*"' : ""}>`;
const submit = (title) => `<button class="primary submit">${title}</button>`;
const eventField = (value = 2, allDay = true) =>
  label(
    "공동 일정",
    `<select name="event">${choices(
      meetings.slice(0, allDay ? 4 : 3).map((_, i) => eventTitle(i)),
      value,
    )}</select>`,
  );
const summary = (txt) => `<p class="sub">${txt}</p>`;
const quote = (txt) => `<blockquote>${safe(txt)}</blockquote>`;
const tag = (text, cls = "") => `<span class="tag ${cls}">${text}</span>`;

function tell(text, action = "wink", link) {
  if (stage !== "team") {
    toast(text);
    return;
  }
  editor.dataset.mood = action;
  const node = $("#speech");
  node.textContent = text;
  if (link) {
    const [action, label, index] = link;
    node.insertAdjacentHTML("beforeend", btn(action, label + " ↗", "", index));
  }
  node.hidden = false;
  clearTimeout(speechTimer);
  speechTimer = setTimeout(
    () => {
      node.hidden = true;
      delete editor.dataset.mood;
    },
    link ? 9000 : 3600,
  );
  chime();
}
function chime() {
  if (store.muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  for (const [i, hz] of [660, 990].entries()) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      start = audio.currentTime + i * 0.07;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  }
}
function toast(text) {
  const toastNode = $("#toast");
  (dialog.open ? dialog : document.body).append(toastNode);
  toastNode.textContent = text;
  $("#toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").hidden = true), 3500);
}
function save() {
  if (!savePress(store))
    toast("브라우저 저장 공간을 사용할 수 없어 현재 화면에만 남아요.");
}
function notify(target, text, action, index) {
  page.alerts.unshift({ target, text, action, index, read: false });
}
function teamNotice(text, action, index) {
  people.forEach((_, i) => {
    if (i !== me) notify(i, text, action, index);
  });
}
function modal(title, body, handler) {
  $("#speech").hidden = true;
  $(".panel").innerHTML =
    `<div class="modal-title"><h2 id="dialog-title">${title}</h2><button data-action="close" aria-label="닫기">${icon("x")}</button></div><div class="content">${body}</div>`;
  const form = dialog.querySelector("form");
  if (handler && form)
    form.onsubmit = (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      for (const key in values) values[key] = values[key].trim();
      handler(values);
    };
  paint();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    dialog.close();
};
function finish(text, mood) {
  dialog.close();
  save();
  render();
  tell(text, mood);
}
function navigate(nextDay, target = nextDay === today ? "welcome" : "team") {
  if (!validDay(nextDay) || nextDay > today) return;
  stage = target;
  day = nextDay;
  strokes = 0;
  page = store.issues[day] ??= issueFor(day, store.signs);
  noteIndex = 0;
  dialog.close();
  $("#speech").hidden = true;
  window.scrollTo(0, 0);
  history.replaceState(null, "", day === today ? "./" : "?day=" + day);
  save();
  render();
}
function memberRow(i) {
  const row = fortune(i);
  const self = i === me;
  const story = page.articles.findLastIndex((a) => a.owner === i);
  const review =
    story < 0
      ? ""
      : btn(
          "article",
          page.articles[story].published
            ? "하루 요약 보기"
            : self
              ? "운세 리뷰"
              : "리뷰 참여",
          "small",
          story,
        );
  const share = self
    ? btn("pin", "일정에 연결", "small")
    : btn("lend", people[i] + "에게 운세 공유", "small", i);
  const phrase = row.phrase || row.forecast.split(" ").slice(0, 2).join(" ");
  const forecast = self
    ? row.forecast.replace(
        phrase,
        `<mark draggable="true" title="공동 일정으로 끌어 놓기">${phrase}</mark>`,
      )
    : row.forecast;
  return `<div class="reading-row" data-person="${i}">
    <button class="member" data-action="member" data-index="${i}" aria-expanded="false" aria-controls="advice-${i}">
      <span class="meta"><b>${people[i]}</b>${self ? tag("나", "me") : ""}
        <span class="muted">${signs[row.sign][0]}</span><span class="rank">${row.rank}<small>위</small></span>
        ${icon("chevron-right")}
      </span>
      <span class="forecast">${forecast}</span>
    </button>
    <div class="advice" id="advice-${i}" hidden>
      <p><img src="${hattoMark}" alt="하또의 조언" width="22" height="22"/>${row.advice}</p>
      <div class="actions">${review}${share}</div>
    </div>
  </div>`;
}
function toggleAdvice(button) {
  const detail = document.getElementById(button.getAttribute("aria-controls"));
  detail.hidden = !detail.hidden;
  button.setAttribute("aria-expanded", String(!detail.hidden));
  if (!detail.hidden) {
    chime();
    editor.animate(
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-5px) rotate(-4deg)" },
        { transform: "translateY(0)" },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 320,
        easing: "ease-out",
      },
    );
    detail.scrollIntoView({ block: "nearest" });
  }
}
function render() {
  const seen = page.readings?.[me]?.sign === page.signs[me];
  const unread = Object.values(store.issues).some((issue) =>
    issue.alerts.some((a) => a.target === me && !a.read),
  );
  showReader({
    day,
    me,
    muted: store.muted,
    stage,
    unread,
    seen,
    mood: seen ? page.readings[me].mood : null,
    result: stage === "result" ? fortune(me) : null,
    calendar: linkToCalendar(),
    play: chime,
  });
  $("#team").hidden = stage !== "team";
  if (stage !== "team") {
    for (const id of ["members", "events", "press", "notes", "speech"])
      $("#" + id).replaceChildren();
    return;
  }
  const articles = page.articles;
  $("#edition").textContent = articles.some((a) => a.published)
    ? "하루 요약"
    : "오늘의 운세";

  $("#team time").dateTime = day;
  $("#team time").textContent = stamp(day);
  $("#next").disabled = day >= today;
  document
    .querySelectorAll(".calendar-link")
    .forEach((a) => (a.href = linkToCalendar()));
  $("#friends-title").textContent =
    day === today ? "오늘 우리 셋의 운세는?" : "이날 우리 셋의 운세는?";
  const order = [me, ...people.map((_, i) => i).filter((i) => i !== me)];
  $("#members").innerHTML = order.map(memberRow).join("");
  const mark = $("#members mark");
  mark.ondragstart = (event) => {
    event.dataTransfer.setData("text/plain", mark.textContent);
    $("#events").classList.add("receiving");
  };
  mark.ondragend = () => $("#events").classList.remove("receiving");
  $("#events").innerHTML =
    meetings
      .slice(0, 3)
      .map((m, i) => {
        const list = articles.filter((a) => a.event === i),
          loans = page.loans.filter((l) => l.event === i && involved(l));
        const marker = list.length
          ? tag(list.some((a) => a.published) ? "리뷰 완료" : "리뷰 중", "edit")
          : loans.length
            ? tag("공유", "luck")
            : page.notes.some((n) => n.event === i)
              ? tag("메모")
              : "";
        return btn(
          "event",
          `<span class="clock">${m.start}</span><i class="bullet b${i}"></i><b>${m.title}</b>${marker}${icon("chevron-right")}`,
          "row event",
          i,
        );
      })
      .join("") +
    page.loans
      .map((l, i) =>
        l.accepted && [l.from, l.to].includes(me)
          ? btn(
              "loan",
              `<span class="clock">${rehearsal(l).start}</span>${safe(l.task)}${icon("check")}`,
              "row event",
              i,
            )
          : "",
      )
      .join("");
  for (const row of document.querySelectorAll("#events [data-action=event]")) {
    row.ondragover = (e) => {
      if (!$("#events").classList.contains("receiving")) return;
      e.preventDefault();
      row.classList.add("over");
    };
    row.ondragleave = () => row.classList.remove("over");
    row.ondrop = (e) => {
      e.preventDefault();
      row.classList.remove("over");
      if ($("#events").classList.contains("receiving"))
        lend(undefined, Number(row.dataset.index));
    };
  }
  const note = page.notes[noteIndex];
  const revealed = note && (note.owner === me || me in note.guesses);
  $("#notes").innerHTML = note
    ? `<div class="slip">${btn("note", `<small>${eventTitle(note.event)}</small><b>“${safe(note.text)}”</b><span>${revealed ? people[note.owner] + "의 메모" : "작성자 확인"} ${icon("arrow-right")}</span>`, "note", noteIndex)}${page.notes.length > 1 ? btn("cycle", `${noteIndex + 1}/${page.notes.length} ${icon("chevron-right")}`, "cycle") : ""}</div>`
    : btn("write", "첫 메모 쓰기 " + icon("plus"), "empty");
  $("#press").innerHTML =
    `<div class="heading"><h2>운세 리뷰</h2>${btn("pin", icon("plus") + "새 리뷰", "small")}</div>` +
    (articles.length
      ? numbered(articles, (a, i) =>
          btn(
            "article",
            tag(a.published ? "하루 요약" : a.verdict || "예상", "edit") +
              `<b>${eventTitle(a.event)}</b><span>${people[a.owner]} · ${safe(a.prediction)}</span>${a.published ? `<strong>→ ${safe(finalText(a))}</strong>` : ""}${icon("arrow-right")}`,
            "story row",
            i,
          ),
        )
      : btn(
          "pin",
          "일정에 운세를 연결해 보세요. " + icon("arrow-right"),
          "empty",
        ));
  paint();
}
function phraseField(selected = 0) {
  const row = fortune(me);
  const text = row.forecast.split(" ");
  const phrases = [
    row.phrase || text.slice(0, Math.ceil(text.length / 2)).join(" "),
    row.forecast,
    row.advice,
  ];
  return `<fieldset><legend>운세 문구</legend>${numbered(phrases, (phrase, i) => `<label class="radio"><input type="radio" name="quote" value="${phrase}" ${i === selected ? "checked" : ""}><span>${phrase}</span></label>`)}</fieldset>`;
}
function pin(i = 2) {
  modal(
    "일정에 운세 연결",
    `<form>${phraseField()}${eventField(i)}${label("예상 결과 (선택)", textField("prediction", "예: 시안 확정", 55, false))}
    ${summary("팀원 모두가 볼 수 있어요. 일정이 끝나면 운세 리뷰에 결과를 남겨 보세요.")}
    ${submit(icon("pencil-line") + "일정에 연결")}</form>`,
    (v) => {
      const a = {
        owner: me,
        event: +v.event,
        quote: v.quote,
        prediction: v.prediction || v.quote,
        verdict: "",
        edits: [],
        footnotes: [],
        published: false,
      };
      page.articles.push(a);
      teamNotice(
        people[me] + "의 운세가 " + eventTitle(a.event) + "에 연결됐어요.",
        "article",
        page.articles.length - 1,
      );
      finish("일정에 연결했어. 끝나면 결과를 알려줘.", "edit");
    },
  );
}
const finalText = (a) => a.edits[a.chosen]?.text || a.prediction;
function article(i) {
  const a = page.articles[i],
    own = a.owner === me;
  const top =
    tag(eventTitle(a.event), "edit") +
    quote(a.quote) +
    `<p class="byline">${people[a.owner]}의 예상 · ${safe(a.prediction)}</p>`;
  const footnotes = numbered(
    a.footnotes,
    (n) => `<p class="footnote">* ${people[n.by]} &nbsp; ${safe(n.text)}</p>`,
  );
  if (a.published) {
    modal(
      "하루 요약",
      `${top}<div class="final"><span class="seal">저장 완료</span>${tag(a.verdict)}<p>${a.edits.length ? "<del>" + safe(a.prediction) + "</del>" : ""}</p><h3>${safe(finalText(a))}</h3>${a.edits.length ? summary(people[a.edits[a.chosen].by] + " 작성") : ""}${footnotes}</div>
      ${own ? btn("remember", icon("bookmark") + (a.remember ? "하또의 기억에서 빼기" : "하또에게 기억시키기"), "outline wide", i) : ""}${btn("close", "닫기", "primary wide")}`,
    );
    return;
  }
  let body = top;
  if (own) {
    body += `<h3>예상과 얼마나 비슷했나요?</h3><div class="stack">${["적중", "반만 맞음", "빗나감"].map((s, k) => btn("verdict", s, a.verdict === s ? "primary" : "outline", i * 3 + k)).join("")}</div>`;
  } else {
    body += a.verdict
      ? tag(a.verdict, "edit")
      : summary("결과나 코멘트를 남길 수 있어요.");
  }
  body +=
    numbered(
      a.edits,
      (edit, k) =>
        `<p class="edit-line"><b>${people[edit.by]}</b> ${safe(edit.text)}</p>`,
    ) + footnotes;
  body += summary("작성자 · " + people[me]);
  body += `<form><div class="inline"><select name="kind" aria-label="참여 방식"><option value="edits">결과</option><option value="footnotes">코멘트</option></select>${textField("text", "내용 입력")}${submit("추가")}</div></form>`;
  if (own && a.verdict)
    body += btn(
      "publish",
      "하루 요약 확인 " + icon("arrow-right"),
      "primary wide",
      i,
    );
  if (!own)
    body += summary(
      people[a.owner] + " 님이 결과를 선택하고 하루 요약을 저장해요.",
    );
  body += btn(
    "profile",
    "다른 멤버로 참여하기 " + icon("repeat-2"),
    "small switcher",
    i,
  );
  modal("운세 리뷰", body, (v) => {
    a[v.kind].push({ by: me, text: v.text });
    if (!own)
      notify(
        a.owner,
        people[me] + "의 새 " + (v.kind === "edits" ? "결과" : "코멘트"),
        "article",
        i,
      );
    save();
    article(i);
  });
}
function publish(i) {
  const a = page.articles[i];
  if (a.owner !== me || !a.verdict || a.published) return;
  if (!a.edits.length && a.verdict !== "적중") {
    toast("실제 결과를 먼저 추가해 주세요.");
    return;
  }
  modal(
    "하루 요약 확인",
    `<form>${quote(a.prediction)}${
      a.edits.length
        ? label(
            "요약에 포함할 결과",
            `<select name="chosen">${choices(
              a.edits.map((e) => people[e.by] + " · " + e.text),
              a.edits.length - 1,
            )}</select>`,
          )
        : tag("예상과 일치")
    }
    ${numbered(a.footnotes, (n) => summary("* " + people[n.by] + " · " + safe(n.text)))}
    <label class="check"><input type="checkbox" name="memory">다음 일정에서 하또가 이 리뷰를 다시 보여 주기</label>
    ${summary("예상과 결과를 함께 저장해요. 저장 후에는 수정할 수 없어요.")}${submit(icon("check") + "하루 요약 저장")}</form>`,
    (v) => {
      Object.assign(a, {
        chosen: Number(v.chosen || 0),
        published: true,
        remember: !!v.memory,
      });
      teamNotice(people[me] + " 님이 하루 요약을 저장했어요.", "article", i);
      save();
      render();
      article(i);
      chime();
    },
  );
}
function writeNote(i = 3) {
  modal(
    "익명 메모",
    `<form>${phraseField(i === 3 ? 1 : 0)}${eventField(i)}${label("메모 내용", textField("text", "오늘은 순두부집에서 제육 시킬 예정.", 65))}
    ${summary("팀원이 작성자를 확인하면 이름과 별자리, 운세가 함께 보여요.")}
    <label class="check"><input type="checkbox" name="remember">다음 일정에서 하또가 이 메모를 다시 보여 주기</label>
    ${submit("메모 남기기")}</form>`,
    (v) => {
      page.notes.push({
        owner: me,
        quote: v.quote,
        event: +v.event,
        text: v.text,
        guesses: {},
        remember: !!v.remember,
      });
      noteIndex = page.notes.length - 1;
      teamNotice("새 익명 메모가 있어요.", "note", noteIndex);
      finish("이름은 가려 뒀어.", "wink");
    },
  );
}
function note(i) {
  const n = page.notes[i],
    own = n.owner === me,
    revealed = own || me in n.guesses;
  let body =
    tag(eventTitle(n.event)) + quote(n.quote) + `<h3>“${safe(n.text)}”</h3>`;
  if (!revealed) {
    body +=
      summary("누가 쓴 메모일까요? 선택은 나만 볼 수 있어요.") +
      `<div class="stack">${numbered(people, (name, k) => (k === me ? "" : btn("guess", avatar(k) + name, "outline", i * 4 + k)))}</div>` +
      btn(
        "guess",
        `<span class="ear-cover"><span>이름</span></span><span>작성자 바로 보기</span>`,
        "folded",
        i * 4 + 3,
      );
  } else {
    const r = fortune(n.owner);
    body +=
      `<div class="signed">${avatar(n.owner)}<b>${people[n.owner]}</b> ${signs[r.sign][0]} · ${r.rank}위</div>` +
      summary(r.forecast);
    if (!own && n.guesses[me] !== 3)
      body += tag(
        n.guesses[me] === n.owner ? "맞혔어요." : "다른 멤버가 쓴 메모예요.",
        "edit",
      );
    if (own)
      body += btn(
        "remember-note",
        icon("bookmark") +
          (n.remember ? "하또의 기억에서 빼기" : "하또에게 기억시키기"),
        "small",
        i,
      );
    body += btn(
      "event",
      "일정 보기 " + icon("arrow-right"),
      "primary wide",
      n.event,
    );
  }
  modal("익명 메모", body);
  const fold = $(".folded");
  if (fold) {
    let start;
    fold.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      start = e.clientX;
      fold.setPointerCapture(e.pointerId);
    };
    fold.onpointermove = (e) => {
      if (start === undefined || !e.buttons) return;
      const distance = Math.abs(e.clientX - start);
      fold.style.setProperty("--turn", Math.min(70, distance) + "deg");
      if (distance > 55) {
        start = undefined;
        fold.click();
      }
    };
    fold.onpointercancel = () => {
      start = undefined;
      fold.style.removeProperty("--turn");
    };
  }
}
function involved(loan) {
  return loan.to === me || loan.from === me;
}
function lend(to = (me + 2) % 3, event = to === 2 ? 1 : 2) {
  if (to === me) to = (me + 2) % 3;
  modal(
    "운세 공유",
    `<form>${phraseField()}
    <div class="twocol">${label("받는 멤버", `<select name="to">${numbered(people, (name, i) => (i === me ? "" : `<option value="${i}" ${i === to ? "selected" : ""}>${name}</option>`))}</select>`)}
    ${eventField(event, false)}</div>
    ${label("한마디", textField("text", "발표 잘하고 와.", 60, false))}
    <label class="check"><input name="help" type="checkbox">일정 전 10분 약속 제안</label>
    <div id="task" hidden>${label("함께할 일", textField("task", "발표 리허설", 32, false))}
      <label class="check"><input name="memory" type="checkbox">다음에도 하또가 이 약속을 제안하기</label>
    </div>
    ${summary("공유한 운세와 후기는 두 사람만 볼 수 있어요. 약속은 수락 후 두 사람의 캘린더에 추가돼요.")}
    ${submit("운세 보내기 " + icon("send"))}</form>`,
    (v) => {
      const loan = {
        from: me,
        to: +v.to,
        event: +v.event,
        quote: v.quote,
        text: v.text,
        task: v.help ? v.task || "함께하는 10분" : "",
        accepted: false,
        remember: !!(v.help && v.memory),
      };
      page.loans.push(loan);
      notify(
        loan.to,
        people[me] + " 님이 운세를 공유했어요.",
        "loan",
        page.loans.length - 1,
      );
      finish(people[loan.to] + "에게 운세를 보냈어.", "love");
    },
  );
  const form = dialog.querySelector("form");
  form.elements.help.onchange = (e) => ($("#task").hidden = !e.target.checked);
}
function previousOffer(event, to) {
  for (const d of Object.keys(store.issues)
    .filter((d) => d < day)
    .sort()
    .reverse()) {
    const offer = store.issues[d].loans.findLast(
      (l) =>
        l.from === me &&
        l.event === event &&
        l.to === to &&
        l.accepted &&
        l.remember,
    );
    if (offer) return offer;
  }
}
function reschedule(i) {
  const l = page.loans[i];
  const times = [0, 5, 10, 15, 20, 30].map((gap) => {
    const slot = rehearsal({ ...l, gap });
    return { gap, label: slot.start + "–" + slot.end };
  });
  modal(
    "다른 시간 제안",
    `<form>${quote(l.task)}
    ${label(
      "함께할 10분",
      `<select name="gap">${times
        .filter((t) => t.gap !== (l.gap || 0))
        .map((t) => `<option value="${t.gap}">${t.label}</option>`)
        .join("")}</select>`,
    )}
    ${summary("상대방이 수락하면 캘린더에 추가돼요.")}${submit("새 시간 제안하기")}</form>`,
    (v) => {
      l.gap = +v.gap;
      l.waitingFor = me === l.from ? l.to : l.from;
      notify(l.waitingFor, people[me] + "의 새 시간 제안", "loan", i);
      save();
      loan(i);
    },
  );
}
function loan(i) {
  const l = page.loans[i],
    received = l.to === me;
  if (!involved(l)) return;
  let body =
    tag(eventTitle(l.event), "luck") +
    quote(l.quote) +
    `<h3>${people[l.from]} → ${people[l.to]}</h3><p>${safe(l.text)}</p>`;
  if (l.task) {
    const r = rehearsal(l);
    body += `<div class="box">${safe(r.title)} · ${r.start}–${r.end} ${tag(l.accepted ? "수락 완료" : l.declined ? "거절됨" : "수락 대기")}</div>`;
    if ((l.waitingFor ?? l.to) === me && !l.accepted && !l.declined)
      body += `<div class="stack">${btn("accept", "수락하고 일정 추가", "primary", i)}${btn("decline", "약속 거절", "outline", i)}</div>${btn("reschedule", "다른 시간 제안", "small switcher", i)}`;
    if (l.accepted && l.from === me)
      body += btn(
        "remember-offer",
        icon("bookmark") +
          (l.remember ? "하또의 기억에서 빼기" : "다음에도 이 약속 제안하기"),
        "small switcher",
        i,
      );
    if (l.accepted)
      body += `<a class="small" href="${linkToCalendar()}">캘린더에서 확인 ${icon("arrow-up-right")}</a>`;
  }
  if (l.reply) body += quote(l.reply) + summary(people[l.to] + "의 후기");
  else if (received && (!l.task || l.accepted || l.declined)) {
    body += `<form>${label("후기", textField("reply", "덕분에 발표 잘 끝냈어."))}${submit("후기 보내기")}</form>`;
  }
  if (!received && !l.reply)
    body += btn(
      "profile",
      "다른 멤버로 전환 " + icon("repeat-2"),
      "small switcher",
    );
  modal("운세 공유", body, (v) => {
    l.reply = v.reply;
    notify(l.from, people[me] + "의 후기가 왔어요.", "loan", i);
    finish("후기를 보냈어.", "love");
  });
}
function memoryOf(event) {
  for (const d of Object.keys(store.issues)
    .filter((d) => d < day)
    .sort()
    .reverse()) {
    const issue = store.issues[d];
    const story = issue.articles.findLastIndex(
      (a) => a.published && a.remember && a.event === event,
    );
    if (story !== -1)
      return {
        target: d + "_article_" + story,
        text: finalText(issue.articles[story]),
      };
    const note = issue.notes.findLastIndex(
      (n) =>
        n.remember && n.event === event && (n.owner === me || me in n.guesses),
    );
    if (note !== -1)
      return { target: d + "_note_" + note, text: issue.notes[note].text };
  }
}
function eventView(i) {
  const memory = memoryOf(i);
  const line = (act, k, title, detail) =>
    btn(
      act,
      `<b>${title}</b><span>${safe(detail)}</span>${icon("chevron-right")}`,
      "row item",
      k,
    );
  const stories = numbered(page.articles, (a, k) =>
    a.event !== i
      ? ""
      : line(
          "article",
          k,
          a.published ? "하루 요약" : "운세 리뷰",
          people[a.owner] + " · " + (a.published ? finalText(a) : a.prediction),
        ),
  );
  const notes = numbered(page.notes, (n, k) =>
    n.event !== i ? "" : line("note", k, "익명 메모", n.text),
  );
  const gifts = numbered(page.loans, (l, k) =>
    l.event !== i || !involved(l)
      ? ""
      : line(
          "loan",
          k,
          "운세 공유",
          people[l.from] +
            " → " +
            people[l.to] +
            (l.reply ? " · 후기 도착" : ""),
        ),
  );
  modal(
    eventTitle(i),
    `${summary(stamp(day) + " · 지영, 우성, 서연")}
    ${memory ? btn("revisit", "지난 기록 · “" + safe(memory.text) + "” " + icon("arrow-up-right"), "box memory", memory.target) : ""}
    ${stories + notes + gifts || summary("아직 연결된 운세나 메모가 없어요.")}
    <div class="stack">${btn("pin", "일정에 연결", "primary", i)}${i < 3 ? btn("lendForEvent", "운세 공유", "outline", i) : ""}${btn("write", "메모 쓰기", "outline", i)}</div>`,
  );
}
function profile(story) {
  modal(
    "멤버 전환",
    summary(
      "이 브라우저에서 세 사람의 역할을 바꿔 보세요. 실제 메시지는 전송되지 않아요.",
    ) +
      numbered(people, (name, i) =>
        btn(
          "switch",
          avatar(i) +
            `<b>${name}</b>${tag(signs[page.signs[i]][0])}${i === me ? icon("check") : icon("chevron-right")}`,
          "row",
          i,
        ),
      ) +
      btn("signs", "내 별자리 설정 " + icon("chevron-right"), "small switcher"),
  );
  if (story !== undefined)
    dialog
      .querySelectorAll('[data-action="switch"]')
      .forEach((b) => (b.dataset.article = story));
}
function settings() {
  modal(
    "내 별자리 설정",
    `<form>${label(
      people[me] + "의 별자리",
      `<select name="sign">${choices(
        signs.map((s) => s.join("   ")),
        store.signs[me],
      )}</select>`,
    )}
    ${summary("오늘 운세를 공유하거나 리뷰, 메모를 남겼다면 내일부터 적용돼요.")}${submit("저장")}</form>`,
    (v) => {
      store.signs[me] = +v.sign;
      const current = store.issues[today];
      const locked =
        current.articles.some((a) => a.owner === me) ||
        current.notes.some((n) => n.owner === me) ||
        current.loans.some((l) => l.from === me);
      if (!locked && current.signs[me] !== +v.sign) {
        current.signs[me] = +v.sign;
        if (day === today) stage = "welcome";
      }
      finish(locked ? "내일부터 반영할게." : "오늘 별자리를 바꿨어.");
    },
  );
}
function ranking() {
  const last = dailyRanking(dateKey(shift(dateOf(), -1)));
  modal(
    "별자리 전체 순위",
    summary(stamp(day) + " · 전날 대비 · 예시") +
      numbered(page.rows, (r) => {
        const delta = last.find((x) => x.sign === r.sign).rank - r.rank;
        return btn(
          "zodiac",
          `<b>${r.rank}위</b>${signs[r.sign][0]} ${r.sign === page.signs[me] ? tag("나", "me") : ""}<span class="${delta > 0 ? "up" : "down"}">${delta ? (delta > 0 ? "▲ " : "▼ ") + Math.abs(delta) : "–"}</span>${icon("chevron-right")}`,
          "row zodiac",
          r.sign,
        );
      }),
  );
}
function inbox() {
  const rows = Object.keys(store.issues)
    .sort()
    .reverse()
    .flatMap((d) => store.issues[d].alerts.map((a, i) => ({ a, i, d })))
    .filter(({ a }) => a.target === me);
  modal(
    "알림",
    rows
      .map(({ a, i, d }) =>
        btn(
          "alert",
          `${tag(a.read ? d.slice(5) : "NEW", "edit")}<span>${safe(a.text)}</span>${icon("chevron-right")}`,
          "row",
          d + "_" + i,
        ),
      )
      .join("") || summary("아직 알림이 없어요."),
  );
}
function archive() {
  modal(
    "아카이브",
    btn("weekly", icon("book-open") + "위클리", "primary wide") +
      summary("날짜별 운세와 하루 요약을 확인하세요.") +
      Object.keys(store.issues)
        .sort()
        .reverse()
        .map((d) => {
          const issue = store.issues[d],
            published = issue.articles.filter((a) => a.published);
          return btn(
            "past",
            `<b>${stamp(d)}</b>${tag(published.length ? "하루 요약 " + published.length : "운세", "edit")}${icon("chevron-right")}`,
            "row",
            d,
          );
        })
        .join("") +
      btn("pick", "날짜 선택", "outline wide"),
  );
}
function weekly() {
  const dates = Array.from({ length: 7 }, (_, i) =>
    dateKey(shift(dateOf(), -i)),
  );
  const entries = dates
    .map((d) => {
      const issue = store.issues[d];
      if (!issue) return "";
      const articleRows = numbered(issue.articles, (a, i) =>
        a.published
          ? btn(
              "revisit",
              tag("하루 요약", "edit") +
                safe(finalText(a)) +
                icon("arrow-right"),
              "row",
              d + "_article_" + i,
            )
          : "",
      );
      const noteRows = numbered(issue.notes, (n, i) =>
        btn(
          "revisit",
          tag("메모") + safe(n.text) + icon("arrow-right"),
          "row",
          d + "_note_" + i,
        ),
      );
      const loanRows = numbered(issue.loans, (l, i) =>
        l.reply && involved(l)
          ? btn(
              "revisit",
              tag("후기", "luck") + safe(l.reply) + icon("arrow-right"),
              "row",
              d + "_loan_" + i,
            )
          : "",
      );
      return articleRows || noteRows || loanRows
        ? `<h3>${stamp(d)}</h3>${articleRows + noteRows + loanRows}`
        : "";
    })
    .join("");
  modal(
    "위클리",
    summary(dates[6] + " — " + dates[0]) +
      (entries || summary("최근 7일간 기록이 없어요.")),
  );
}
let strokes = 0;
function chat() {
  const open = page.articles.findLastIndex(
    (a) => a.owner === me && !a.published,
  );
  if (open !== -1) {
    const story = page.articles[open];
    tell(
      meetings[story.event].title + "에서 “" + story.prediction + "” 어땠어?",
      "edit",
      ["article", "운세 리뷰", open],
    );
    return;
  }
  const pending = page.loans.findIndex((l) =>
    l.task && !l.accepted && !l.declined
      ? (l.waitingFor ?? l.to) === me
      : l.to === me && !l.reply,
  );
  if (pending !== -1) {
    const gift = page.loans[pending];
    tell(
      gift.from === me
        ? people[gift.to] + "의 새 시간 제안이 왔어."
        : people[gift.from] + "이 공유한 운세, 볼까?",
      "love",
      ["loan", "운세 확인", pending],
    );
    return;
  }
  const memory = memoryOf(2);
  const hidden = page.notes.findIndex(
    (n) => n.owner !== me && !(me in n.guesses),
  );
  const lines = [];
  for (const [event] of meetings.slice(0, 3).entries()) {
    for (const [to] of people.entries()) {
      const offer = previousOffer(event, to);
      if (
        offer &&
        !page.loans.some(
          (l) => l.from === me && l.to === to && l.event === event,
        )
      )
        lines.push([
          people[to] + " · 이번에도 “" + offer.task + "” 같이 할까?",
          "edit",
          ["repeat", "제안 준비", event * 3 + to],
        ]);
    }
  }
  if (memory)
    lines.push([
      "지난 회의, 기억나? “" + memory.text + "”",
      "edit",
      ["revisit", "다시 읽기", memory.target],
    ]);
  const friend = (me + 1 + (strokes % (people.length - 1))) % people.length;
  lines.push([
    `${people[friend]}의 운세는 ${fortune(friend).rank}위야. ${fortune(friend).forecast}`,
    "wink",
  ]);
  if (hidden !== -1)
    lines.push(["새 메모가 있어.", "wink", ["note", "메모 보기", hidden]]);
  lines.push(["오늘 운세에 한마디 남겨 볼까?", "love", ["write", "메모 쓰기"]]);
  tell(...lines[strokes++ % lines.length]);
}
let touch;
editor.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  touch = { x: e.clientX, id: e.pointerId };
  editor.setPointerCapture(e.pointerId);
};
editor.onpointermove = (e) => {
  if (
    e.buttons &&
    touch?.id === e.pointerId &&
    !touch.petted &&
    Math.abs(e.clientX - touch.x) > 32
  ) {
    touch.petted = true;
    tell("잠깐 쉬었다 갈까?", "love");
  }
};
editor.onpointercancel = () => (touch = null);
editor.onclick = (e) => {
  if (!e.detail || !touch?.petted) chat();
};
function showStage(next) {
  stage = next;
  strokes = 0;
  $("#speech").hidden = true;
  window.scrollTo(0, 0);
  render();
  if (stage === "team") $("#editor").focus({ preventScroll: true });
}
function act(action, raw, node) {
  const i = raw == null ? undefined : Number(raw);
  switch (action) {
    case "close":
      dialog.close();
      break;
    case "home":
      navigate(today);
      break;
    case "mood":
      showStage("mood");
      break;
    case "start":
      stage = page.readings?.[me]?.sign === page.signs[me] ? "result" : "mood";
      render();
      chime();
      break;
    case "answer":
      page.readings ??= {};
      page.readings[me] = { sign: page.signs[me], mood: i ?? null };
      save();
      chime();
      showStage("result");
      break;
    case "result":
      showStage(
        day === today && page.readings?.[me]?.sign !== page.signs[me]
          ? "welcome"
          : "result",
      );
      break;
    case "team":
      showStage("team");
      break;
    case "prev":
    case "next":
      navigate(dateKey(shift(dateOf(), action === "prev" ? -1 : 1)));
      break;
    case "past":
      navigate(raw);
      break;
    case "pick":
      modal(
        "날짜 선택",
        `<form><input name="date" aria-label="날짜" type="date" value="${day}" required min="2000-01-01" max="${today}">${submit("운세 보기")}</form>`,
        (v) => navigate(v.date),
      );
      break;
    case "archive":
      archive();
      break;
    case "weekly":
      weekly();
      break;
    case "revisit": {
      const [d, kind, id] = raw.split("_");
      navigate(d, "team");
      act(kind, id);
      break;
    }
    case "profile":
      profile(raw || undefined);
      break;
    case "signs":
      settings();
      break;
    case "switch": {
      me = store.me = i;
      strokes = 0;
      save();
      dialog.close();
      if (node.dataset.article || day !== today) {
        showStage("team");
        if (node.dataset.article) article(+node.dataset.article);
      } else showStage("welcome");
      break;
    }
    case "member":
      toggleAdvice(node);
      break;
    case "ranking":
      ranking();
      break;
    case "zodiac": {
      const r = page.rows.find((row) => row.sign === i);
      modal(
        signs[i][0] + " · " + r.rank + "위",
        quote(r.forecast) +
          summary(r.advice) +
          btn("ranking", "전체 순위로", "outline wide"),
      );
      break;
    }
    case "pin":
      pin(i);
      break;
    case "article":
      article(i);
      break;
    case "verdict": {
      const index = Math.floor(i / 3);
      page.articles[index].verdict = ["적중", "반만 맞음", "빗나감"][i % 3];
      save();
      article(index);
      break;
    }
    case "remember":
    case "remember-note": {
      const a = action === "remember" ? page.articles[i] : page.notes[i];
      a.remember = !a.remember;
      save();
      action === "remember" ? article(i) : note(i);
      break;
    }
    case "publish":
      publish(i);
      break;
    case "write":
      writeNote(i);
      break;
    case "cycle":
      noteIndex = (noteIndex + 1) % page.notes.length;
      render();
      break;
    case "note":
      note(i);
      break;
    case "guess": {
      const index = Math.floor(i / 4);
      page.notes[index].guesses[me] = i % 4;
      save();
      note(index);
      chime();
      break;
    }
    case "event":
      eventView(i);
      break;
    case "lendForEvent":
      lend(undefined, i);
      break;
    case "repeat": {
      const to = i % 3,
        event = Math.floor(i / 3);
      lend(to, event);
      dialog.querySelector("[name=help]").click();
      dialog.querySelector("[name=task]").value = previousOffer(event, to).task;
      break;
    }
    case "lend":
      lend(i);
      break;
    case "loan":
      loan(i);
      break;
    case "remember-offer": {
      const offer = page.loans[i];
      if (offer.from === me) {
        offer.remember = !offer.remember;
        save();
        loan(i);
      }
      break;
    }
    case "reschedule":
      reschedule(i);
      break;
    case "accept":
    case "decline": {
      const l = page.loans[i];
      if ((l.waitingFor ?? l.to) !== me || l.accepted || l.declined) break;
      l.accepted = action === "accept";
      l.declined = !l.accepted;
      notify(
        me === l.to ? l.from : l.to,
        people[me] + (l.accepted ? "의 10분 약속 수락" : "의 10분 약속 거절"),
        "loan",
        i,
      );
      save();
      render();
      loan(i);
      break;
    }
    case "inbox":
      inbox();
      break;
    case "alert": {
      const [d, id] = raw.split("_");
      const entry = store.issues[d].alerts[id];
      entry.read = true;
      navigate(
        d,
        d === today &&
          store.issues[d].readings?.[me]?.sign !== store.issues[d].signs[me]
          ? "welcome"
          : "team",
      );
      act(entry.action, entry.index);
      break;
    }
    case "info":
      modal(
        "뉴하스 타임즈",
        summary(
          "친구들과 오늘의 별자리 운세와 순위를 함께 보세요. 이름을 누르면 하또가 조언을 들려줘요.",
        ) +
          summary(
            "프로토타입 데이터는 현재 브라우저에만 저장됩니다. 익명 메모는 이름을 임시로 가려요. 팀원이 직접 작성자를 확인할 수 있어요. 공동 캘린더의 시연 일정은 개인 일정과 별도로 표시됩니다.",
          ) +
          '<a class="small" href="https://www.asahi.co.jp/ohaasa/week/horoscope/" target="_blank" rel="noopener noreferrer">오하아사 공식 페이지 ↗</a>',
      );
      break;
    case "sound":
      store.muted = !store.muted;
      save();
      render();
      chime();
      break;
  }
}
document.addEventListener("click", (event) => {
  const b = event.target.closest("button[data-action]");
  if (b)
    act(
      b.dataset.action,
      b.hasAttribute("data-index") && b.dataset.index !== ""
        ? b.dataset.index
        : undefined,
      b,
    );
});
const linkedEvent =
  /^[0-3]$/.test(params.get("event")) && params.get("day") === day;
navigate(
  day,
  day !== today || (linkedEvent && store.issues[day]?.readings?.[me])
    ? "team"
    : "welcome",
);
if (linkedEvent) eventView(+params.get("event"));
function checkDay() {
  const newDate = dateKey(new Date());
  if (today === newDate || dialog.open) return;
  const follow = day === today;
  today = newDate;
  store.issues[today] ??= issueFor(today, store.signs);
  if (follow) navigate(today);
  else save();
}
document.addEventListener("visibilitychange", checkDay);
setInterval(checkDay, 30000);

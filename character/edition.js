import { dateKey, shift, minutes, time } from "../calendar.js";
import { dailyRanking } from "./fortune.js";

export const people = ["지영", "우성", "서연"];
export const defaults = [10, 4, 2];
export const meetings = [
  { title: "팀 점심", start: "12:30", end: "13:30", category: "social" },
  { title: "서연의 발표", start: "15:00", end: "15:30", category: "personal" },
  { title: "기획 회의", start: "16:00", end: "17:00", category: "work" },
  { title: "오늘 하루" },
];
const key = "neuhas.times.demo.v1";
export const validDay = (day) =>
  /^\d{4}-\d\d-\d\d$/.test(day) && dateKey(new Date(day + "T12:00")) === day;

export function loadPress() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data?.issues && data.signs) {
      // Update only app-generated labels. Leave members' free text intact.
      for (const issue of Object.values(data.issues)) {
        for (const review of issue.articles) {
          if (review.verdict === "정정 요청") review.verdict = "빗나감";
        }
        for (const alert of issue.alerts) {
          alert.text = alert.text
            .replace("이름이 접힌 기고가 왔어요.", "새 익명 메모가 있어요.")
            .replace("의 석간이 도착했어요.", " 님이 하루 요약을 저장했어요.")
            .replace("의 새 교정문", "의 새 결과")
            .replace("의 새 각주", "의 새 코멘트")
            .replace("의 행운이 도착했어요.", " 님이 운세를 공유했어요.")
            .replace("의 응원만 주고받기", "의 10분 약속 거절");
        }
      }
      return data;
    }
  } catch {
    /* Continue with a local session. */
  }
  return { me: 0, signs: [...defaults], issues: {}, muted: true };
}

export function savePress(press) {
  try {
    localStorage.setItem(key, JSON.stringify(press));
    return true;
  } catch {
    return false;
  }
}

// Demo headlines for the first edition. Each sign has one result for all readers.
export function issueFor(day, signs, demo = false) {
  const rows = dailyRanking(day);
  const samples = [
    [
      "당신의 한마디가",
      "모두의 동의",
      "를 얻는 날이에요.",
      "회의에서 아껴 둔 의견을 먼저 꺼내 보세요.",
    ],
    [
      "익숙한 곳에서",
      "새로운 도전",
      "을 하게 됩니다.",
      "점심에는 늘 고르던 메뉴를 바꿔 보세요.",
    ],
    [
      "뜻밖의 순간에",
      "든든한 지원군",
      "이 나타나요.",
      "혼자 고민하던 일을 동료에게 털어놓으세요.",
    ],
  ];
  for (const row of rows) {
    const sample = demo && samples[defaults.indexOf(row.sign)];
    if (sample) {
      const [lead, phrase, end, advice] = sample;
      Object.assign(row, {
        lead,
        phrase,
        end,
        forecast: lead + " " + phrase + end,
        advice,
      });
    }
  }
  return {
    signs: [...signs],
    rows,
    notes: [],
    loans: [],
    articles: [],
    alerts: [],
  };
}
export function pressForToday(today) {
  const press = loadPress();
  if (!Object.keys(press.issues).length) {
    const yesterday = dateKey(shift(new Date(today + "T12:00"), -1));
    const old = issueFor(yesterday, press.signs, true);
    old.articles.push({
      owner: 0,
      event: 2,
      quote: "모두의 동의",
      prediction: "시안 확정",
      verdict: "반만 맞음",
      edits: [{ by: 1, text: "저녁 메뉴 만장일치" }],
      footnotes: [{ by: 2, text: "표결 3초, 회의 2시간." }],
      published: true,
      chosen: 0,
      remember: true,
    });
    press.issues[yesterday] = old;
    const first = issueFor(today, press.signs, true);
    first.notes.push({
      owner: 1,
      event: 0,
      quote: "새로운 도전",
      text: "오늘은 순두부집에서 제육 시킬 예정.",
      guesses: {},
      remember: false,
    });
    press.issues[today] = first;
  }
  return press;
}
export function rehearsal(loan) {
  const end = minutes(meetings[loan.event].start) - (loan.gap || 0);
  return {
    title: loan.task,
    start: time(end - 10),
    end: time(end),
    category: "work",
  };
}
export function calendarStories(day) {
  const press = loadPress(),
    issue = press.issues[day];
  if (!issue) return [];
  const extras = issue.loans.filter(
    (l) => l.accepted && [l.from, l.to].includes(press.me),
  );
  return [...meetings.slice(0, 3), ...extras.map(rehearsal)].map(
    (meeting, i) => {
      const event = i < 3 ? i : extras[i - 3].event;
      const articles = issue.articles.filter((a) => a.event === event);
      const mark = articles.some((a) => a.published)
        ? "✓ "
        : articles.length
          ? "? "
          : "";
      return {
        ...meeting,
        date: day,
        title: mark + meeting.title,
        memo: "뉴하스 타임즈 · 일정 보기",
        story: event,
      };
    },
  );
}

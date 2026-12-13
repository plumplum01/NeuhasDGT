export const categories = {
  personal: ["개인", "#9363ed", "#eee6ff", "#6638b9"],
  work: ["업무", "#528ff2", "#e2efff", "#2963b4"],
  social: ["약속", "#f18568", "#ffebe2", "#ba502e"],
  health: ["운동", "#39b996", "#dbf6ec", "#13795d"],
};
export const pad = (n) => String(n).padStart(2, "0");
export const dateKey = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export function shift(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
export const weekStart = (d) => shift(d, -d.getDay());
export const time = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const storageKey = "orbit.local.events.v1";
export const repository = {
  load() {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null) return JSON.parse(raw);
    const events =
      import.meta.env.VITE_DEMO_EVENTS === "false" ? [] : examples();
    this.save(events);
    return events;
  },
  save(events) {
    localStorage.setItem(storageKey, JSON.stringify(events));
  },
};
function examples() {
  const sunday = weekStart(new Date());
  return [
    [0, 10, 2, "브런치 모임", "social"],
    [0, 15, 1.5, "독서 시간", "personal"],
    [1, 9, 1, "주간 팀 미팅", "work"],
    [1, 12, 1.5, "지민과 점심", "social"],
    [1, 17, 1, "필라테스", "health"],
    [2, 10.5, 2, "기획안 작성", "work"],
    [2, 14, 1.5, "도예 클래스", "personal"],
    [3, 8, 1, "모닝 러닝", "health"],
    [3, 11.5, 1, "디자인 리뷰", "work"],
    [3, 16, 2, "전시 관람", "social"],
    [4, 9.5, 1.5, "영어 공부", "personal"],
    [4, 13, 2, "프로젝트 회의", "work"],
    [5, 10, 1, "요가", "health"],
    [5, 14.5, 1.5, "카페에서 작업", "personal"],
    [5, 18, 2, "친구들과 저녁", "social"],
    [6, 11, 2, "한강 피크닉", "social"],
    [6, 16, 1.5, "테니스", "health"],
  ].map(([day, hour, length, title, category], id) => ({
    id: String(id),
    date: dateKey(shift(sunday, day)),
    start: time(hour * 60),
    end: time((hour + length) * 60),
    title,
    category,
    memo: "",
  }));
}

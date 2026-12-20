export const categories = {
  personal: "개인",
  work: "업무",
  social: "약속",
  health: "운동",
} as const;
export type Category = keyof typeof categories;
export const keys = Object.keys(categories) as Category[];
export type Appointment = {
  id: string;
  date: string;
  start: string;
  end: string;
  category: Category;
  title: string;
  memo: string;
};
export const pad = (n: number) => String(n).padStart(2, "0");
export const time = (m: number) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
export const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
// Day indices describe local calendar dates. UTC arithmetic avoids DST jumps.
const DAY = 86400000;
export const dayOf = (iso: string) => Date.parse(iso + "T00:00:00Z") / DAY;
// The character view passes a local Date, the calendar passes a day index.
export function dateKey(day: number | Date): string {
  return day instanceof Date
    ? [day.getFullYear(), pad(day.getMonth() + 1), pad(day.getDate())].join("-")
    : new Date(day * DAY).toISOString().slice(0, 10);
}
export function shift(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
export function today() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
}
export const parts = (day: number) => new Date(day * DAY);
export const weekday = (day: number) => parts(day).getUTCDay();
export const weekStart = (day: number) => day - weekday(day);
export function monthStart(day: number, delta = 0) {
  const d = parts(day);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1) / DAY;
}
export const storageKey = "orbit.local.events.v1";
function valid(e: Appointment) {
  return (
    e &&
    typeof e.id === "string" &&
    typeof e.title === "string" &&
    typeof e.memo === "string" &&
    keys.includes(e.category) &&
    /^\d{4}-\d\d-\d\d$/.test(e.date) &&
    dateKey(dayOf(e.date)) === e.date &&
    [e.start, e.end].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) &&
    e.start < e.end
  );
}
export interface ScheduleStore {
  load(): Appointment[];
  save(events: Appointment[]): Promise<void>;
}
let snapshot: string | null;
export const repository: ScheduleStore = {
  load() {
    snapshot = localStorage.getItem(storageKey);
    if (snapshot !== null) {
      const data = JSON.parse(snapshot);
      if (!Array.isArray(data) || !data.every(valid))
        throw Error("invalid data");
      return data;
    }
    const initial =
      import.meta.env.VITE_DEMO_EVENTS === "false" ? [] : examples();
    const raw = JSON.stringify(initial);
    localStorage.setItem(storageKey, raw);
    snapshot = raw;
    return initial;
  },
  async save(events) {
    if (localStorage.getItem(storageKey) !== snapshot) throw Error("conflict");
    const raw = JSON.stringify(events);
    localStorage.setItem(storageKey, raw);
    snapshot = raw;
  },
};
function examples(): Appointment[] {
  const sunday = weekStart(today());
  const list: [number, number, number, string, Category][] = [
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
  ];
  return list.map(([day, hour, length, title, category], id) => ({
    id: String(id),
    date: dateKey(sunday + day),
    start: time(hour * 60),
    end: time((hour + length) * 60),
    title,
    category,
    memo: "",
  }));
}
// Partition only concurrent intervals. Tiny cards still reserve a readable hit area.
export function layout(items: Appointment[], hour: number) {
  type Block = {
    event: Appointment;
    top: number;
    height: number;
    lane: number;
  };
  const clusters: Block[][] = [];
  let ends: number[] = [];
  for (const event of items) {
    const top = (minutes(event.start) * hour) / 60;
    const height = Math.max(25, (minutes(event.end) * hour) / 60 - top - 3);
    if (ends.every((end) => end <= top)) {
      clusters.push([]);
      ends = [];
    }
    let lane = ends.findIndex((end) => end <= top);
    if (lane < 0) lane = ends.length;
    ends[lane] = top + height;
    clusters[clusters.length - 1].push({ event, top, height, lane });
  }
  return clusters;
}

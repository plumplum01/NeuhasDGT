import { dateKey, dayOf } from "../calendar";
import { dailyRanking, signs } from "../character/fortune";
import { defaults, pressForToday, validDay } from "../character/edition";

export type Reading = ReturnType<typeof dailyRanking>[number];
export const earliest = dayOf("2000-01-01");
export function initialDay(today: number) {
  const day = new URLSearchParams(location.search).get("times");
  return day && validDay(day)
    ? Math.min(today, Math.max(earliest, dayOf(day)))
    : today;
}

// Only accept complete permutations from storage. Old or incomplete records stay intact.
function complete(rows: unknown): rows is Reading[] {
  return (
    Array.isArray(rows) &&
    rows.length === signs.length &&
    rows.every(
      (r, i) =>
        r?.rank === i + 1 &&
        Number.isInteger(r.sign) &&
        signs[r.sign] &&
        typeof r.forecast === "string" &&
        typeof r.advice === "string",
    ) &&
    new Set(rows.map((r) => r.sign)).size === signs.length
  );
}

// Read the character edition without saving it or marking anyone's result as opened.
export function editions(today: number) {
  const press = pressForToday(dateKey(today));
  const memberSign = press.signs?.[press.me];
  return {
    muted: press.muted !== false,
    memberSign:
      Number.isInteger(memberSign) && signs[memberSign]
        ? (memberSign as number)
        : defaults[0],
    rows(day: number): Reading[] {
      const key = dateKey(day);
      const saved = press.issues[key]?.rows;
      return complete(saved) ? saved : dailyRanking(key);
    },
  };
}

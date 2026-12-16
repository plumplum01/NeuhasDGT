import {
  createIcons,
  createElement,
  PanelLeft,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  ChevronDown,
  Search,
  Plus,
  Keyboard,
  X,
  AlignLeft,
  Trash2,
  CornerDownLeft,
  BookOpen,
  Users,
  Heart,
  Activity,
  BriefcaseBusiness,
  Coffee,
  Dumbbell,
  Palette,
  Sun,
  Utensils,
  NotebookPen,
  Headphones,
  Languages,
  Footprints,
  Image,
  Check,
  Flower2,
} from "lucide";
import type { Appointment } from "./calendar";
export const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
export function make<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  cls = "",
  label = "",
) {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = label;
  parent.append(n);
  return n;
}
export function initIcons() {
  createIcons({
    icons: {
      PanelLeft,
      ChevronLeft,
      ChevronRight,
      CalendarDays,
      Clock,
      ChevronDown,
      Search,
      Plus,
      Keyboard,
      X,
      AlignLeft,
      Trash2,
      CornerDownLeft,
    },
  });
}
export const check = () => createElement(Check);
const defaults = {
  personal: Heart,
  work: BriefcaseBusiness,
  social: Users,
  health: Activity,
};
const symbols: [RegExp, typeof Heart][] = [
  [/러닝|산책/, Footprints],
  [/회의|미팅/, Users],
  [/점심|저녁/, Utensils],
  [/브런치|커피/, Coffee],
  [/독서/, BookOpen],
  [/카페/, Headphones],
  [/공부/, Languages],
  [/도예/, Palette],
  [/기획/, NotebookPen],
  [/요가/, Flower2],
  [/전시/, Image],
  [/피크닉/, Sun],
  [/테니스|필라테스/, Dumbbell],
];
export const symbol = (e: Appointment) =>
  createElement(
    symbols.find(([r]) => r.test(e.title))?.[1] ?? defaults[e.category],
  );
export const reduced = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export function motion(node: HTMLElement, frames: Keyframe[], duration = 210) {
  if (!reduced())
    return node.animate(frames, {
      duration,
      easing: "cubic-bezier(.2,.75,.24,1)",
    });
}
export function place(dialog: HTMLDialogElement, rect?: DOMRect) {
  dialog.style.margin = rect ? "0" : "auto";
  dialog.style.inset = "auto";
  if (!rect) {
    dialog.style.inset = "0";
    return;
  }
  const { offsetWidth: w, offsetHeight: h } = dialog;
  const right = rect.right + 10;
  const x = right + w < innerWidth ? right : rect.left - w - 10;
  dialog.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px";
  dialog.style.top =
    Math.max(8, Math.min(innerHeight - h - 8, rect.top - 30)) + "px";
  dialog.style.transformOrigin = (x < rect.left ? "right" : "left") + " 45px";
}

export function placePicker(picker: HTMLElement, trigger: HTMLElement) {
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

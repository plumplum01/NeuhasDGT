import { people } from "./edition";
import {
  createIcons,
  Archive,
  ArrowUpRight,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChartNoAxesColumn,
  Check,
  Clover,
  Gift,
  Info,
  Newspaper,
  PenLine,
  PencilLine,
  Plus,
  Repeat2,
  Send,
  Stamp,
  Volume2,
  VolumeX,
  X,
  Bookmark,
  BookOpen,
} from "lucide";
const icons = {
  Archive,
  ArrowUpRight,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChartNoAxesColumn,
  Check,
  Clover,
  Gift,
  Info,
  Newspaper,
  PenLine,
  PencilLine,
  Plus,
  Repeat2,
  Send,
  Stamp,
  Volume2,
  VolumeX,
  X,
  Bookmark,
  BookOpen,
};
export const paint = () => createIcons({ icons });
export const $ = (s) => document.querySelector(s);
export const icon = (name) => `<i data-lucide="${name}"></i>`;
export const safe = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const button = (action, label, cls = "", index = "") =>
  `<button type="button" data-action="${action}" data-index="${index}" class="${cls}">${label}</button>`;
export const avatar = (i) =>
  `<span class="avatar" aria-hidden="true">${people[i][0]}</span>`;

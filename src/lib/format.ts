import { differenceInCalendarDays, format, isPast, isToday } from "date-fns";
import { he } from "date-fns/locale/he";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

export function formatDate(date: Date | string | null | undefined, lang: Lang) {
  if (!date) return "";
  return lang === "he" ? format(new Date(date), "d MMM yyyy", { locale: he }) : format(new Date(date), "MMM d, yyyy");
}

/** "Dec 8", for ranges and day headings. */
export function formatDayMonth(date: Date, lang: Lang) {
  return lang === "he" ? format(date, "d MMM", { locale: he }) : format(date, "MMM d");
}

export function formatDateInput(date: Date | string | null | undefined) {
  if (!date) return "";
  return format(new Date(date), "yyyy-MM-dd");
}

export function dueLabel(date: Date | string, lang: Lang) {
  const days = differenceInCalendarDays(new Date(date), new Date());
  if (days < 0) return t(lang, "overdueDays", -days);
  if (days === 0) return t(lang, "dueToday");
  if (days === 1) return t(lang, "dueTomorrow");
  return t(lang, "dueInDays", days);
}

export function dueStatus(date: Date | string): "overdue" | "today" | "upcoming" {
  const d = new Date(date);
  if (isToday(d)) return "today";
  if (isPast(d)) return "overdue";
  return "upcoming";
}

import en from "../../messages/en.json";
import kk from "../../messages/kk.json";
import ru from "../../messages/ru.json";
import tr from "../../messages/tr.json";
import type { Locale } from "./types";

/** Human label for a time-window key such as `tomorrow_morning`; unknown values pass through. */
export function timeLabel(value: string, locale: Locale): string {
  const table: Record<string, string> = { ru, kk, en, tr }[locale]?.time ?? ru.time;
  return table[value] ?? value;
}

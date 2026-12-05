"use client";

import { useLocale } from "next-intl";
import type { Locale, MatchReason } from "@/lib/types";
import { tLocal } from "@/lib/utils";

const CODE_LABEL: Record<string, { ru: string; kk: string; en: string; tr: string }> = {
  skill: { ru: "Навык", kk: "Дағды", en: "Skill", tr: "Beceri" },
  district: { ru: "Район", kk: "Аудан", en: "District", tr: "Semt" },
  time: { ru: "Время", kk: "Уақыт", en: "Time", tr: "Zaman" },
  trust: { ru: "Доверие", kk: "Сенім", en: "Trust", tr: "Güven" },
  urgency: { ru: "Срочность", kk: "Шұғылдық", en: "Urgency", tr: "Aciliyet" },
  language: { ru: "Язык", kk: "Тіл", en: "Language", tr: "Dil" },
};

const CODES = ["skill", "district", "time", "trust"] as const;

export function ScoreBars({ reasons }: { reasons: MatchReason[] }) {
  const locale = useLocale() as Locale;

  return (
    <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {CODES.map((code, i) => {
        const weight = reasons.find((r) => r.code === code)?.weight ?? 0;
        const value = Math.round(weight * 100);
        return (
          <li key={code} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 text-xs">
            <span className="text-muted-foreground">{tLocal(CODE_LABEL[code], locale)}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span
                className="animate-grow-x block h-full rounded-full bg-primary"
                style={{ width: `${value}%`, animationDelay: `${150 + i * 90}ms` }}
              />
            </span>
            <span className="text-right font-bold tabular-nums">{value}</span>
          </li>
        );
      })}
    </ul>
  );
}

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

export function ScoreBars({
  reasons,
  score,
}: {
  reasons: MatchReason[];
  score: number;
}) {
  const locale = useLocale() as Locale;
  const byCode = ["skill", "district", "time", "trust"] as const;

  return (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Match</span>
        <span className="font-semibold text-primary">{Math.round(score * 100)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.round(score * 100)}%` }}
        />
      </div>
      <ul className="space-y-1.5">
        {byCode.map((code) => {
          const reason = reasons.find((r) => r.code === code);
          const w = reason?.weight ?? 0;
          return (
            <li key={code} className="grid grid-cols-[72px_1fr_36px] items-center gap-2 text-[11px]">
              <span className="text-muted-foreground">
                {tLocal(CODE_LABEL[code], locale)}
              </span>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-accent/90"
                  style={{ width: `${Math.round(w * 100)}%` }}
                />
              </div>
              <span className="text-right tabular-nums text-muted-foreground">
                {Math.round(w * 100)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

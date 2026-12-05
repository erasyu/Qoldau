import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { CATEGORY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { listVolunteers } from "@/lib/store";
import type { Locale } from "@/lib/types";
import { tLocal } from "@/lib/utils";

type Props = { params: Promise<{ locale: string }> };

export default async function PeoplePage({ params }: Props) {
  const { locale: loc } = await params;
  setRequestLocale(loc);
  const locale = loc as Locale;
  const t = await getTranslations("people");
  const volunteers = listVolunteers();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{t("subtitle")}</p>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {volunteers.map((v) => (
          <li
            key={v.id}
            className="border-t-2 border-primary bg-card p-5 shadow-[var(--shadow-panel)]"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">{v.name}</h2>
              {v.verified && (
                <span className="inline-flex items-center gap-1 text-xs text-primary">
                  <BadgeCheck className="size-3.5" aria-hidden />
                  {t("verified")}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {v.university ?? "Almaty"} ·{" "}
              {tLocal(DISTRICTS[v.district].name, locale)}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {tLocal(v.bio, locale)}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {v.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                >
                  {tLocal(CATEGORY_META[s].label, locale)}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs font-medium">
              {v.rating.toFixed(1)} · {v.completedCount} {t("done")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { BadgeCheck, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/states";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import type { HelpCategory, Locale, Volunteer } from "@/lib/types";
import { cn, tLocal } from "@/lib/utils";

const SKILLS = Object.keys(CATEGORY_META).filter((k) => k !== "other") as HelpCategory[];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

export function PeopleList({ volunteers }: { volunteers: Omit<Volunteer, "telegram">[] }) {
  const t = useTranslations("people");
  const locale = useLocale() as Locale;
  const [skill, setSkill] = useState<HelpCategory | null>(null);
  const shown = skill ? volunteers.filter((v) => v.skills.includes(skill)) : volunteers;

  return (
    <>
      <div role="group" aria-label={t("filter")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {[null, ...SKILLS].map((s) => (
          <button
            key={s ?? "all"}
            type="button"
            aria-pressed={skill === s}
            onClick={() => setSkill(s)}
            className={cn(
              "min-h-11 shrink-0 rounded-[10px] border px-4 text-sm font-bold transition-colors",
              skill === s
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:border-primary",
            )}
          >
            {s ? tLocal(CATEGORY_META[s].label, locale) : t("all")}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState className="mt-6" title={t("emptyTitle")} body={t("emptyBody")}>
          <button type="button" className="btn btn-ghost" onClick={() => setSkill(null)}>
            {t("reset")}
          </button>
          <Link href="/volunteer" className="btn btn-primary">
            {t("join")}
          </Link>
        </EmptyState>
      ) : (
        // a cast list: one line of the credits per person
        <ul className="mt-6 grid gap-x-12 lg:grid-cols-2">
          {shown.map((v) => (
            <li key={v.id} className="flex gap-4 border-t border-border py-6">
              <span
                aria-hidden
                className="grid size-14 shrink-0 place-items-center rounded-full bg-primary font-display text-base font-semibold text-primary-foreground"
              >
                {initials(v.name)}
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">
                  {v.name}
                  {v.verified && (
                    <BadgeCheck className="ml-1.5 inline size-5 align-[-4px] text-primary" aria-label={t("verified")} />
                  )}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {v.university ?? "Almaty"}, {tLocal(DISTRICTS[v.district].name, locale)}
                </p>
                <p className="mt-3 max-w-[52ch] text-[15px]">{tLocal(v.bio, locale)}</p>
                <p className="mt-3 text-sm font-bold text-primary">
                  {v.skills.map((s) => tLocal(CATEGORY_META[s].label, locale)).join(", ")}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  <span title={t("rating", { value: v.rating.toFixed(1) })}>{v.rating.toFixed(1)}</span>
                  <span className="ml-2">
                    {v.completedCount} {t("done")}
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

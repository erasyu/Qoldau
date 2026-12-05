import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { matchVolunteers } from "@/lib/match";
import { getRequest, listVolunteers } from "@/lib/store";
import type { Locale } from "@/lib/types";
import { tLocal } from "@/lib/utils";

type Props = { params: Promise<{ locale: string; id: string }> };

export default async function BoardDetailPage({ params }: Props) {
  const { locale: loc, id } = await params;
  setRequestLocale(loc);
  const locale = loc as Locale;
  const t = await getTranslations("board");
  const tr = await getTranslations("request");
  const request = getRequest(id);
  if (!request) notFound();

  const matches = matchVolunteers(request, listVolunteers(), 3);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/board" className="text-sm text-primary hover:underline">
        ← {t("title")}
      </Link>

      <h1 className="mt-4 font-display text-2xl font-semibold sm:text-3xl">
        {tLocal(request.parsed.summary, locale)}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {request.requesterName} ·{" "}
        {tLocal(CATEGORY_META[request.parsed.category].label, locale)} ·{" "}
        {tLocal(URGENCY_META[request.parsed.urgency], locale)}
        {request.parsed.district
          ? ` · ${tLocal(DISTRICTS[request.parsed.district].name, locale)}`
          : ""}
      </p>
      <p className="mt-4 rounded-[12px] bg-muted/60 p-4 text-sm">
        {request.parsed.rawText}
      </p>

      <h2 className="mt-10 font-display text-lg font-semibold">{tr("matches")}</h2>
      <ul className="mt-4 space-y-4">
        {matches.map((m) => (
          <li
            key={m.volunteer.id}
            className="border-l-2 border-primary bg-card px-4 py-4 shadow-[var(--shadow-panel)]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-semibold">
                {m.volunteer.name}
                {m.volunteer.verified && (
                  <BadgeCheck className="ml-1 inline size-4 text-primary" />
                )}
              </p>
              <span className="text-sm font-semibold text-primary">
                {Math.round(m.score * 100)}%
              </span>
            </div>
            <p className="mt-2 text-sm">{tLocal(m.explanation, locale)}</p>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {m.reasons.map((r, i) => (
                <li key={`${r.code}-${i}`}>· {tLocal(r.label, locale)}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <Link
        href="/request"
        className="mt-8 inline-flex rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        {tr("demo")}
      </Link>
    </div>
  );
}

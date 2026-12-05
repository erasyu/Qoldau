import { ArrowLeft, BadgeCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { ScoreBars } from "@/components/score-bars";
import { EmptyState } from "@/components/states";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { matchVolunteers } from "@/lib/match";
import { getRequest, getVolunteer, listVolunteers } from "@/lib/store";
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
  const assigned = request.assignedVolunteerId
    ? getVolunteer(request.assignedVolunteerId)
    : null;
  const category = tLocal(CATEGORY_META[request.parsed.category].label, locale);
  const district = request.parsed.district
    ? tLocal(DISTRICTS[request.parsed.district].name, locale)
    : null;

  return (
    <>
      <PageHead
        title={district ? `${category}, ${district}` : category}
        lead={tLocal(request.parsed.summary, locale)}
      >
        <Link href="/board" className="btn btn-outline-light">
          <ArrowLeft className="size-4" aria-hidden />
          {t("title")}
        </Link>
      </PageHead>

      <div className="shell grid items-start gap-8 pb-20 pt-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="panel p-5">
          <h2 className="text-sm font-semibold">{t("rawText")}</h2>
          <blockquote className="mt-3 border-l-2 border-accent pl-4">
            {request.parsed.rawText}
          </blockquote>
          <dl className="credits mt-6 border-t border-border pt-5">
            <dt>{tr("name")}</dt>
            <dd>{request.requesterName}</dd>
            <dt>{tr("urgency")}</dt>
            <dd>{tLocal(URGENCY_META[request.parsed.urgency], locale)}</dd>
            {district && (
              <>
                <dt>{t("district")}</dt>
                <dd>{district}</dd>
              </>
            )}
          </dl>
          {assigned && (
            <p className="mt-5 font-bold text-primary">
              {tr("acceptedWith", { name: assigned.name })}
            </p>
          )}
        </aside>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{tr("matches")}</h2>
          {matches.length === 0 && <EmptyState title={tr("noMatches")} />}
          {matches.map((m) => (
            <article key={m.volunteer.id} className="rounded-[16px] border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold">
                  {m.volunteer.name}
                  {m.volunteer.verified && (
                    <BadgeCheck
                      className="ml-1.5 inline size-5 align-[-4px] text-primary"
                      aria-label={tr("verified")}
                    />
                  )}
                </h3>
                <span className="font-display text-2xl font-semibold tabular-nums text-primary">
                  {Math.round(m.score * 100)}%
                </span>
              </div>
              <p className="mt-3 border-l-2 border-accent pl-4 text-sm">
                {tLocal(m.explanation, locale)}
              </p>
              <ScoreBars reasons={m.reasons} />
            </article>
          ))}
          <Link href="/request" className="btn btn-primary mt-3">
            {t("emptyCta")}
          </Link>
        </section>
      </div>
    </>
  );
}

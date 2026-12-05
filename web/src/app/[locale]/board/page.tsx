import {
  BookOpen,
  Car,
  ChevronRight,
  HandHeart,
  House,
  Languages,
  Pill,
  ShoppingBag,
  Smartphone,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead } from "@/components/page-head";
import { EmptyState } from "@/components/states";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { openRequestsSorted } from "@/lib/store";
import type { HelpCategory, HelpRequest, Locale } from "@/lib/types";
import { cn, tLocal } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

const ICONS: Record<HelpCategory, typeof Car> = {
  transport: Car,
  medicine: Pill,
  companionship: Users,
  tech: Smartphone,
  education: BookOpen,
  food: ShoppingBag,
  home: House,
  translation: Languages,
  other: HandHeart,
};

const STATUS_KEY = {
  open: "open",
  matched: "matched",
  accepted: "accepted",
  in_progress: "inProgress",
  done: "done",
  cancelled: "done",
} as const;

const isUrgent = (r: HelpRequest) =>
  r.parsed.urgency === "high" || r.parsed.urgency === "critical";

export default async function BoardPage({ params }: Props) {
  const { locale: loc } = await params;
  setRequestLocale(loc);
  const locale = loc as Locale;
  const t = await getTranslations("board");
  const requests = openRequestsSorted();
  const groups = [
    { key: "urgentGroup", urgent: true, items: requests.filter(isUrgent) },
    { key: "otherGroup", urgent: false, items: requests.filter((r) => !isUrgent(r)) },
  ] as const;

  return (
    <>
      <PageHead title={t("title")} lead={t("subtitle")}>
        <Link href="/request" className="btn btn-light">
          {t("emptyCta")}
        </Link>
      </PageHead>

      <div className="shell space-y-10 pb-20 pt-6">
        {requests.length === 0 && (
          <EmptyState title={t("empty")}>
            <Link href="/request" className="btn btn-primary">
              {t("emptyCta")}
            </Link>
          </EmptyState>
        )}

        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <section key={group.key}>
                <h2 className="flex items-baseline gap-3 text-xl font-semibold">
                  {t(group.key)}
                  <span className="text-base font-light tabular-nums text-muted-foreground">
                    {group.items.length}
                  </span>
                </h2>
                <ul className="mt-4 space-y-2">
                  {group.items.map((r) => {
                    const Icon = ICONS[r.parsed.category] ?? HandHeart;
                    return (
                      <li key={r.id}>
                        <Link
                          href={`/board/${r.id}`}
                          className={cn(
                            "group flex items-start gap-4 rounded-[16px] border bg-card p-4 transition-colors hover:border-primary sm:items-center sm:p-5",
                            group.urgent ? "border-accent/50 border-l-4 border-l-accent" : "border-border",
                          )}
                        >
                          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-muted text-primary">
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-3 font-bold sm:line-clamp-2">
                              {tLocal(r.parsed.summary, locale)}
                            </span>
                            <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                              <span>{tLocal(CATEGORY_META[r.parsed.category].label, locale)}</span>
                              {r.parsed.district && (
                                <span>{tLocal(DISTRICTS[r.parsed.district].name, locale)}</span>
                              )}
                              <span>{r.requesterName}</span>
                              <span className="font-bold text-primary">{t(STATUS_KEY[r.status])}</span>
                              {group.urgent && (
                                <span className="font-bold text-accent-ink">
                                  {tLocal(URGENCY_META[r.parsed.urgency], locale)}
                                </span>
                              )}
                            </span>
                          </span>
                          <ChevronRight
                            className="hidden size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 sm:block"
                            aria-hidden
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ),
        )}
      </div>
    </>
  );
}

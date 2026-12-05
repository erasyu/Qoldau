import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { openRequestsSorted } from "@/lib/store";
import type { Locale } from "@/lib/types";
import { tLocal } from "@/lib/utils";

type Props = { params: Promise<{ locale: string }> };

export default async function BoardPage({ params }: Props) {
  const { locale: loc } = await params;
  setRequestLocale(loc);
  const locale = loc as Locale;
  const t = await getTranslations("board");
  const requests = openRequestsSorted();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>

      {requests.length === 0 ? (
        <p className="mt-10 text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="mt-8 divide-y divide-border border-y border-border">
          {requests.map((r) => {
            const urgent =
              r.parsed.urgency === "high" || r.parsed.urgency === "critical";
            return (
              <li key={r.id}>
                <Link
                  href={`/board/${r.id}`}
                  className="flex flex-col gap-2 py-5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">
                      {tLocal(r.parsed.summary, locale)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {tLocal(CATEGORY_META[r.parsed.category].label, locale)}
                      {r.parsed.district
                        ? ` · ${tLocal(DISTRICTS[r.parsed.district].name, locale)}`
                        : ""}
                      {" · "}
                      {r.requesterName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={
                        urgent
                          ? "rounded-[10px] bg-accent px-2 py-1 font-semibold text-accent-foreground"
                          : "rounded-[10px] bg-muted px-2 py-1 text-muted-foreground"
                      }
                    >
                      {tLocal(URGENCY_META[r.parsed.urgency], locale)}
                    </span>
                    <span className="text-muted-foreground">
                      {r.status === "matched" ? t("matched") : t("open")}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

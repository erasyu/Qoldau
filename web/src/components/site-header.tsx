"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { routing, type AppLocale } from "@/i18n/routing";

const LOCALE_LABEL: Record<AppLocale, string> = {
  ru: "RU",
  kk: "KK",
  en: "EN",
  tr: "TR",
};

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-display text-lg font-semibold tracking-tight text-primary sm:text-xl"
        >
          Qoldau
        </Link>

        <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
          <Link href="/request" className="hover:text-foreground transition-colors">
            {t("request")}
          </Link>
          <Link href="/board" className="hover:text-foreground transition-colors">
            {t("board")}
          </Link>
          <Link href="/people" className="hover:text-foreground transition-colors">
            {t("people")}
          </Link>
          <Link href="/#how" className="hover:text-foreground transition-colors">
            {t("how")}
          </Link>
          <Link href="/jury" className="hover:text-foreground transition-colors">
            {t("jury")}
          </Link>
          <Link href="/admin" className="hover:text-foreground transition-colors">
            {t("admin")}
          </Link>
          <Link href="/report" className="hover:text-foreground transition-colors">
            {t("report")}
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <div
            className="flex rounded-[10px] border border-border bg-card p-0.5"
            role="group"
            aria-label="Language"
          >
            {routing.locales.map((l) => (
              <Link
                key={l}
                href={pathname || "/"}
                locale={l}
                className={cn(
                  "rounded-[8px] px-1.5 py-1 text-[11px] font-medium transition-colors sm:px-2 sm:text-xs",
                  l === locale
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {LOCALE_LABEL[l]}
              </Link>
            ))}
          </div>
          <Link
            href="/volunteer"
            className="hidden rounded-[10px] border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted md:inline-flex"
          >
            {t("volunteer")}
          </Link>
          <Link
            href="/request"
            className="inline-flex rounded-[10px] bg-primary px-2.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:px-3 sm:text-sm"
          >
            {t("request")}
          </Link>
        </div>
      </div>
    </header>
  );
}

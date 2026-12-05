"use client";

import { Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LOCALE_LABEL: Record<AppLocale, string> = {
  ru: "RU",
  kk: "KK",
  en: "EN",
  tr: "TR",
};

const LINKS = [
  ["/request", "request"],
  ["/board", "board"],
  ["/people", "people"],
  ["/#how", "how"],
  ["/jury", "jury"],
  ["/report", "report"],
] as const;

function onScroll(notify: () => void) {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
}

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const atTop = useSyncExternalStore(
    onScroll,
    () => window.scrollY < 40,
    () => true,
  );
  // on the landing page the header floats over the sky until the film starts
  const clear = pathname === "/" && atTop && !open;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        clear
          ? "border-transparent bg-transparent"
          : "border-border/70 bg-background/92 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-[var(--header-h)] max-w-[84rem] items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className={cn(
            "font-display text-lg font-bold tracking-tight text-primary transition-opacity sm:text-xl",
            // the hero already says the name very loudly
            clear && "pointer-events-none opacity-0",
          )}
          tabIndex={clear ? -1 : undefined}
        >
          Qoldau
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-semibold xl:flex">
          {LINKS.slice(1).map(([href, key]) => (
            <Link
              key={key}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="whitespace-nowrap border-b-2 border-transparent py-1 text-foreground/75 transition-colors hover:text-foreground aria-[current=page]:border-accent aria-[current=page]:text-foreground"
            >
              {t(key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex" role="group" aria-label={t("language")}>
            {routing.locales.map((l) => (
              <Link
                key={l}
                href={pathname || "/"}
                locale={l}
                hrefLang={l}
                aria-current={l === locale ? "true" : undefined}
                className={cn(
                  "grid min-h-9 min-w-8 place-items-center rounded-[8px] text-xs font-bold transition-colors",
                  l === locale
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:bg-primary/10",
                )}
              >
                {LOCALE_LABEL[l]}
              </Link>
            ))}
          </div>
          <Link href="/volunteer" className="btn btn-ghost hidden whitespace-nowrap 2xl:inline-flex">
            {t("volunteer")}
          </Link>
          <Link href="/request" className="btn btn-primary hidden whitespace-nowrap sm:inline-flex">
            {t("request")}
          </Link>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-[10px] text-foreground hover:bg-primary/10 xl:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={t("menu")}
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="site-menu" className="animate-rise border-t border-border bg-background xl:hidden">
          <ul className="mx-auto max-w-[84rem] px-4 py-3 sm:px-6">
            {[...LINKS, ["/volunteer", "volunteer"] as const].map(([href, key]) => (
              <li key={key} className="border-b border-border/60 last:border-0">
                <Link
                  href={href}
                  onClick={() => setOpenOn(null)}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex min-h-12 items-center font-display text-base font-semibold aria-[current=page]:text-primary"
                >
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

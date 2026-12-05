import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  HandHeart,
  Languages,
  MapPinned,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <section className="hero-atmosphere relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:pt-24">
          <div>
            <p className="animate-rise font-display text-sm font-medium tracking-wide text-primary">
              {t("hero.brand")}
            </p>
            <h1 className="animate-rise animate-rise-delay-1 mt-4 max-w-xl text-4xl font-semibold text-foreground sm:text-5xl lg:text-6xl">
              {t("hero.headline")}
            </h1>
            <p className="animate-rise animate-rise-delay-2 mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
              {t("hero.sub")}
            </p>
            <div className="animate-rise animate-rise-delay-3 mt-8 flex flex-wrap gap-3">
              <Link
                href="/request"
                className="inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                {t("hero.ctaPrimary")}
              </Link>
              <Link
                href="/volunteer"
                className="inline-flex min-h-11 items-center rounded-[10px] border border-border bg-card/70 px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                {t("hero.ctaSecondary")}
              </Link>
            </div>
          </div>

          <div className="animate-rise animate-rise-delay-2 relative hidden min-h-[280px] lg:block">
            <div className="absolute inset-0 rounded-[16px] border border-border/60 bg-card/40 p-6 shadow-[var(--shadow-panel)] backdrop-blur-sm">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="size-4 text-accent" aria-hidden />
                Live match preview
              </div>
              <p className="mt-4 font-display text-lg text-foreground">
                «Нужен кто-то завтра утром в Алатау свозить бабушку к врачу,
                срочно»
              </p>
              <div className="mt-6 space-y-3">
                {[
                  { name: "Айгерим", why: "медицина · Алмалы · 94%" },
                  { name: "Сабина", why: "сопровождение · Жетысу · 88%" },
                  { name: "Арман", why: "транспорт · Турксиб · 81%" },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between border-l-2 border-primary bg-background/70 px-3 py-2"
                  >
                    <span className="font-medium">{row.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {row.why}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">
          {t("trust.title")}
        </h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["explain", ShieldCheck],
              ["local", MapPinned],
              ["urgent", Timer],
              ["langs", Languages],
            ] as const
          ).map(([key, Icon]) => (
            <div key={key} className="space-y-2">
              <Icon className="size-5 text-primary" aria-hidden />
              <h3 className="font-display text-base font-semibold">
                {t(`trust.items.${key}.title`)}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t(`trust.items.${key}.text`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="border-y border-border/70 bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            {t("how.title")}
          </h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {(["s1", "s2", "s3"] as const).map((key, i) => (
              <li key={key} className="relative">
                <span className="font-display text-4xl text-primary/25">
                  {i + 1}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold">
                  {t(`how.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t(`how.${key}.text`)}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <Link
              href="/request"
              className="inline-flex items-center gap-2 rounded-[10px] bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
            >
              <HandHeart className="size-4" aria-hidden />
              {t("hero.ctaPrimary")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

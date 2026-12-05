import { Phone } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead } from "@/components/page-head";
import { Link } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

export default async function JuryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("jury");

  return (
    <>
      <PageHead title={t("title")} lead={t("lead")}>
        <Link href="/request" className="btn btn-accent">
          {t("cta")}
        </Link>
      </PageHead>

      <div className="shell max-w-4xl! pb-20 pt-8">
        <section>
          <h2 className="text-2xl font-semibold">{t("problemTitle")}</h2>
          <p className="mt-4 max-w-[62ch] text-lg sm:text-xl">{t("problemBody")}</p>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold">{t("aiTitle")}</h2>
          <ul className="mt-5">
            {(["ai1", "ai2", "ai3"] as const).map((key) => (
              <li key={key} className="border-t border-border py-5 text-[17px]">
                {t(key)}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 rounded-[16px] bg-forest-deep p-6 text-[#f4f7f5] sm:p-10">
          <h2 className="text-2xl font-semibold">{t("demoTitle")}</h2>
          <ol className="mt-6">
            {(["demo1", "demo2", "demo3", "demo4"] as const).map((key, i) => (
              <li key={key} className="flex gap-5 border-t border-white/15 py-4">
                <span className="w-8 shrink-0 font-display text-2xl font-light text-[#f0b762]" aria-hidden>
                  {i + 1}
                </span>
                <span className="self-center">{t(key)}</span>
              </li>
            ))}
          </ol>
          <Link href="/request" className="btn btn-light mt-6">
            {t("cta")}
          </Link>
        </section>

        <section className="mt-14 flex flex-col gap-5 border-l-4 border-accent pl-6 sm:flex-row sm:items-start">
          <a href="tel:103" className="flex shrink-0 items-center gap-2 font-display text-5xl font-bold text-destructive">
            <Phone className="size-8" aria-hidden />
            103
          </a>
          <div>
            <h2 className="text-xl font-semibold">{t("ethicsTitle")}</h2>
            <p className="mt-2 max-w-[60ch] text-muted-foreground">{t("ethicsBody")}</p>
          </div>
        </section>

        <section className="mt-14 border-t border-border pt-8">
          <h2 className="text-xl font-semibold">{t("nextTitle")}</h2>
          <p className="mt-3 max-w-[62ch] text-muted-foreground">{t("nextBody")}</p>
        </section>
      </div>
    </>
  );
}

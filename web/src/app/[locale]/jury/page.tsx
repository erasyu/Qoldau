import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

export default async function JuryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("jury");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="font-display text-sm font-medium text-primary">Qoldau</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-3 text-muted-foreground">{t("lead")}</p>

      <section className="mt-10 space-y-3">
        <h2 className="font-display text-xl font-semibold">{t("problemTitle")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("problemBody")}
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-xl font-semibold">{t("aiTitle")}</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>{t("ai1")}</li>
          <li>{t("ai2")}</li>
          <li>{t("ai3")}</li>
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-xl font-semibold">{t("demoTitle")}</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>{t("demo1")}</li>
          <li>{t("demo2")}</li>
          <li>{t("demo3")}</li>
          <li>{t("demo4")}</li>
        </ol>
        <Link
          href="/request"
          className="mt-4 inline-flex rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {t("cta")}
        </Link>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-xl font-semibold">{t("ethicsTitle")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("ethicsBody")}
        </p>
      </section>

      <section className="mt-8 space-y-3 border-t border-border pt-8">
        <h2 className="font-display text-xl font-semibold">{t("nextTitle")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("nextBody")}
        </p>
      </section>
    </div>
  );
}

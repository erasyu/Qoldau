import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReportQr } from "@/components/report-qr";
import { Link } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

const REPO = "https://github.com/erasyu/Qoldau";
const REPORT_MD = "https://github.com/erasyu/Qoldau/blob/main/REPORT.md";

export default async function ReportPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("report");
  const localReport = `http://localhost:3000/${locale}/report`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="font-display text-sm font-medium text-primary">Qoldau</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-3 text-muted-foreground">{t("lead")}</p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <ReportQr url={REPORT_MD} label={t("qrGithub")} />
        <ReportQr url={localReport} label={t("qrLocal")} />
      </div>

      <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-display text-xl font-semibold text-foreground">
          {t("doneTitle")}
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>{t("d1")}</li>
          <li>{t("d2")}</li>
          <li>{t("d3")}</li>
          <li>{t("d4")}</li>
          <li>{t("d5")}</li>
          <li>{t("d6")}</li>
        </ul>
      </section>

      <section className="mt-10 space-y-3 rounded-[16px] border border-accent/30 bg-accent/10 p-5">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {t("ethicsTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("ethicsBody")}</p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-display text-xl font-semibold">{t("riskTitle")}</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>{t("r1")}</li>
          <li>{t("r2")}</li>
          <li>{t("r3")}</li>
          <li>{t("r4")}</li>
        </ul>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/request"
          className="rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {t("ctaDemo")}
        </Link>
        <a
          href={REPO}
          target="_blank"
          rel="noreferrer"
          className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold"
        >
          GitHub
        </a>
      </div>
    </div>
  );
}

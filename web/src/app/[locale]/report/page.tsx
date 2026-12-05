import { Check, ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead } from "@/components/page-head";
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
    <>
      <PageHead title={t("title")} lead={t("lead")}>
        <Link href="/request" className="btn btn-light">
          {t("ctaDemo")}
        </Link>
        <a href={REPO} target="_blank" rel="noreferrer" className="btn btn-outline-light">
          GitHub
        </a>
      </PageHead>

      <div className="shell grid items-start gap-12 pb-20 pt-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-12">
          <section>
            <h2 className="text-2xl font-semibold">{t("doneTitle")}</h2>
            <ul className="mt-5">
              {(["d1", "d2", "d3", "d4", "d5", "d6"] as const).map((key) => (
                <li key={key} className="flex gap-4 border-t border-border py-4">
                  <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0">{t(key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-l-4 border-accent pl-6">
            <h2 className="text-xl font-semibold">{t("ethicsTitle")}</h2>
            <p className="mt-2 max-w-[60ch] text-muted-foreground">{t("ethicsBody")}</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold">{t("riskTitle")}</h2>
            <ul className="mt-5">
              {(["r1", "r2", "r3", "r4"] as const).map((key) => (
                <li key={key} className="flex gap-4 border-t border-border py-4">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0">{t(key)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="order-first grid gap-4 sm:grid-cols-2 lg:order-last lg:grid-cols-1">
          <ReportQr url={REPORT_MD} label={t("qrGithub")} />
          <ReportQr url={localReport} label={t("qrLocal")} />
        </aside>
      </div>
    </>
  );
}

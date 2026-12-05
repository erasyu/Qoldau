import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead } from "@/components/page-head";
import { PeopleList } from "@/components/people-list";
import { Link } from "@/i18n/navigation";
import { listVolunteers } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export default async function PeoplePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("people");
  // the Telegram handle stays on the server
  const volunteers = listVolunteers().map((v) => ({ ...v, telegram: undefined }));

  return (
    <>
      <PageHead title={t("title")} lead={t("subtitle")}>
        <Link href="/volunteer" className="btn btn-light">
          {t("join")}
        </Link>
      </PageHead>
      <div className="shell pb-20 pt-6">
        <PeopleList volunteers={volunteers} />
      </div>
    </>
  );
}

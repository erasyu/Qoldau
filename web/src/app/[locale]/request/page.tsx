import { setRequestLocale } from "next-intl/server";
import { RequestForm } from "@/components/request-form";

type Props = { params: Promise<{ locale: string }> };

export default async function RequestPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RequestForm />;
}

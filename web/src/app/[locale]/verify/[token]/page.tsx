import { setRequestLocale } from "next-intl/server";
import { VerifyClient } from "@/components/verify-client";

type Props = { params: Promise<{ locale: string; token: string }> };

export default async function VerifyPage({ params }: Props) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  return <VerifyClient token={token} />;
}

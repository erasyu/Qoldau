import { setRequestLocale } from "next-intl/server";
import { VolunteerForm } from "@/components/volunteer-form";

type Props = { params: Promise<{ locale: string }> };

export default async function VolunteerPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VolunteerForm />;
}

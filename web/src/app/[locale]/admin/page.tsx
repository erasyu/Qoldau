import { setRequestLocale } from "next-intl/server";
import { AdminPanel } from "@/components/admin-panel";

type Props = { params: Promise<{ locale: string }> };

export default async function AdminPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AdminPanel />;
}

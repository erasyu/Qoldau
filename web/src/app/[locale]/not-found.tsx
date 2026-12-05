"use client";

import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/states";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("states");
  return (
    <div className="shell max-w-2xl! py-16">
      <EmptyState title={t("notFoundTitle")} body={t("notFoundBody")}>
        <Link href="/" className="btn btn-primary">
          {t("home")}
        </Link>
      </EmptyState>
    </div>
  );
}

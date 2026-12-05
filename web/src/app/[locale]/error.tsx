"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/states";

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("states");
  return (
    <div className="shell max-w-2xl! py-16">
      <ErrorState title={t("errorTitle")} body={t("errorBody")}>
        <button type="button" onClick={reset} className="btn btn-primary">
          {t("retry")}
        </button>
      </ErrorState>
    </div>
  );
}

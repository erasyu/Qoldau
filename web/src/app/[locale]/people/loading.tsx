import { useTranslations } from "next-intl";
import { SkeletonRows } from "@/components/states";

export default function Loading() {
  const t = useTranslations("common");
  return (
    <div className="shell py-10">
      <div className="skeleton mb-8 h-28 w-full" />
      <SkeletonRows rows={4} label={t("loading")} />
    </div>
  );
}

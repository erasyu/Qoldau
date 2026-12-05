import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  return (
    <footer className="mt-auto bg-forest-deep text-[#cfe0d8]">
      <div className="shell flex flex-col gap-6 py-10 text-sm sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-2xl font-bold text-[#f4f7f5]">Qoldau</p>
          <p className="mt-2">{t("line")}</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          {(["request", "volunteer", "board", "people", "jury", "report"] as const).map((key) => (
            <Link key={key} href={`/${key}`} className="py-1 hover:text-white hover:underline">
              {nav(key)}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

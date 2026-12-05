"use client";

import { Check, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { PageHead } from "@/components/page-head";
import { ErrorState, SuccessState } from "@/components/states";
import { Link } from "@/i18n/navigation";
import { CATEGORY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { timeLabel } from "@/lib/time";
import type { DistrictId, HelpCategory, Locale } from "@/lib/types";
import { cn, tLocal } from "@/lib/utils";

const SKILLS = Object.keys(CATEGORY_META).filter((k) => k !== "other") as HelpCategory[];

const AVAIL = [
  "weekday_day",
  "weekday_evening",
  "weekend_day",
  "weekend_evening",
] as const;

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border px-4 text-sm font-bold transition-colors",
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card hover:border-primary",
      )}
    >
      {pressed && <Check className="size-4" aria-hidden />}
      {children}
    </button>
  );
}

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export function VolunteerForm() {
  const t = useTranslations("volunteer");
  const locale = useLocale() as Locale;
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [district, setDistrict] = useState<DistrictId>("almaly");
  const [skills, setSkills] = useState<HelpCategory[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [telegram, setTelegram] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, district, skills, availability, bio, telegram, locale }),
      });
      if (!res.ok) throw new Error("fail");
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  function again() {
    setName("");
    setSkills([]);
    setAvailability([]);
    setBio("");
    setTelegram("");
    setDone(false);
  }

  const ready = Boolean(name.trim()) && skills.length > 0;

  return (
    <>
      <PageHead title={t("title")} lead={t("subtitle")} />
      <div className="shell max-w-3xl! pb-20 pt-8">
        {done ? (
          <SuccessState title={t("successTitle", { name: name.trim() })} body={t("success")}>
            <Link href="/people" className="btn btn-light">
              {t("seeNetwork")}
            </Link>
            <Link href="/board" className="btn btn-outline-light">
              {t("seeBoard")}
            </Link>
            <button type="button" onClick={again} className="btn btn-outline-light">
              {t("another")}
            </button>
          </SuccessState>
        ) : (
          <form onSubmit={onSubmit} className="panel space-y-6 p-5 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-bold">{t("name")}</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("namePlaceholder")}
                  autoComplete="name"
                  className="field"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-bold">{t("district")}</span>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value as DistrictId)}
                  className="field"
                >
                  {Object.values(DISTRICTS).map((d) => (
                    <option key={d.id} value={d.id}>
                      {tLocal(d.name, locale)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset>
              <legend className="text-sm font-bold">{t("skills")}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <Chip key={s} pressed={skills.includes(s)} onClick={() => setSkills(toggle(skills, s))}>
                    {tLocal(CATEGORY_META[s].label, locale)}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-bold">{t("availability")}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVAIL.map((a) => (
                  <Chip
                    key={a}
                    pressed={availability.includes(a)}
                    onClick={() => setAvailability(toggle(availability, a))}
                  >
                    {timeLabel(a, locale)}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold">{t("bio")}</span>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t("bioPlaceholder")}
                className="field"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold">{t("telegram")}</span>
              <input
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="@username"
                autoCapitalize="none"
                className="field"
              />
            </label>

            {failed && <ErrorState title={t("title")} body={t("errorBody")} />}

            <div>
              <button type="submit" disabled={loading || !ready} className="btn btn-primary w-full">
                {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {loading ? t("sending") : t("submit")}
              </button>
              {!ready && <p className="mt-2 text-center text-xs text-muted-foreground">{t("needSkill")}</p>}
            </div>
          </form>
        )}
      </div>
    </>
  );
}

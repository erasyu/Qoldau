"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CATEGORY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import type { DistrictId, HelpCategory, Locale } from "@/lib/types";
import { tLocal } from "@/lib/utils";

const SKILLS = Object.keys(CATEGORY_META).filter(
  (k) => k !== "other",
) as HelpCategory[];

const AVAIL = [
  "weekday_day",
  "weekday_evening",
  "weekend_day",
  "weekend_evening",
] as const;

export function VolunteerForm() {
  const t = useTranslations("volunteer");
  const locale = useLocale() as Locale;
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [district, setDistrict] = useState<DistrictId>("almaly");
  const [skills, setSkills] = useState<HelpCategory[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [telegram, setTelegram] = useState("");

  function toggleSkill(s: HelpCategory) {
    setSkills((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  }

  function toggleAvail(a: string) {
    setAvailability((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a],
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          district,
          skills,
          availability,
          bio,
          telegram,
          locale,
        }),
      });
      if (!res.ok) throw new Error("fail");
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-primary">
          {t("success")}
        </h1>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto max-w-xl space-y-5 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("name")}</span>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("district")}</span>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value as DistrictId)}
          className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
        >
          {Object.values(DISTRICTS).map((d) => (
            <option key={d.id} value={d.id}>
              {tLocal(d.name, locale)}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="text-sm font-medium">{t("skills")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleSkill(s)}
              className={`rounded-[10px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                skills.includes(s)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {tLocal(CATEGORY_META[s].label, locale)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium">{t("availability")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {AVAIL.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => toggleAvail(a)}
              className={`rounded-[10px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                availability.includes(a)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("bio")}</span>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("telegram")}</span>
        <input
          value={telegram}
          onChange={(e) => setTelegram(e.target.value)}
          placeholder="@username"
          className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <button
        type="submit"
        disabled={loading || !name || skills.length === 0}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";
import { CATEGORY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import type { DistrictId, HelpCategory, Locale, LocalizedString } from "@/lib/types";
import { tLocal } from "@/lib/utils";

type Payload = {
  request: {
    id: string;
    status: string;
    requesterName: string;
    summary: LocalizedString;
    category: HelpCategory;
    district: DistrictId | null;
    verifiedAt?: string;
    verifiedByName?: string;
  };
  volunteer: { id: string; name: string } | null;
};

export function VerifyClient({ token }: { token: string }) {
  const t = useTranslations("verify");
  const locale = useLocale() as Locale;
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/verify/${encodeURIComponent(token)}`);
        if (!res.ok) throw new Error("missing");
        const json = (await res.json()) as Payload;
        if (!cancelled) {
          setData(json);
          if (json.volunteer?.name) setName(json.volunteer.name);
        }
      } catch {
        if (!cancelled) setError(t("notFound"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, t]);

  async function confirm() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerName: name }),
      });
      if (!res.ok) throw new Error("fail");
      const json = (await res.json()) as {
        request: Payload["request"];
        already?: boolean;
      };
      setData((prev) =>
        prev
          ? {
              ...prev,
              request: {
                ...prev.request,
                ...json.request,
                summary: prev.request.summary,
                category: prev.request.category,
                district: prev.request.district,
              },
            }
          : prev,
      );
    } catch {
      setError(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden />
        {t("loading")}
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  if (!data) return null;
  const { request, volunteer } = data;
  const verified = Boolean(request.verifiedAt);

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <p className="font-display text-sm font-medium text-primary">Qoldau</p>
      <h1 className="mt-2 font-display text-2xl font-semibold">
        {verified ? t("doneTitle") : t("title")}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {verified ? t("doneBody") : t("subtitle")}
      </p>

      <section className="mt-6 rounded-[16px] border border-border bg-card p-5 shadow-[var(--shadow-panel)]">
        <p className="text-xs text-muted-foreground">{t("client")}</p>
        <p className="font-medium">{request.requesterName}</p>
        <p className="mt-3 text-sm">{tLocal(request.summary, locale)}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {tLocal(CATEGORY_META[request.category].label, locale)}
          {request.district
            ? ` · ${tLocal(DISTRICTS[request.district].name, locale)}`
            : ""}
          {volunteer ? ` · ${volunteer.name}` : ""}
        </p>
      </section>

      {verified ? (
        <div className="mt-6 flex items-start gap-2 rounded-[12px] bg-primary/10 p-4 text-sm">
          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <div>
            <p className="font-medium text-primary">{t("verified")}</p>
            <p className="text-muted-foreground">
              {request.verifiedByName} ·{" "}
              {request.verifiedAt
                ? new Date(request.verifiedAt).toLocaleString(locale)
                : ""}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t("yourName")}</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </label>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={submitting || name.trim().length < 2}
            onClick={confirm}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            {t("confirm")}
          </button>
        </div>
      )}
    </div>
  );
}

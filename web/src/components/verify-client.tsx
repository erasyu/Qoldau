"use client";

import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PageHead } from "@/components/page-head";
import { EmptyState, ErrorState, SkeletonRows, SuccessState } from "@/components/states";
import { Link } from "@/i18n/navigation";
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

type Load = "loading" | "ready" | "missing" | "offline";

export function VerifyClient({ token }: { token: string }) {
  const t = useTranslations("verify");
  const ts = useTranslations("states");
  const locale = useLocale() as Locale;
  const [data, setData] = useState<Payload | null>(null);
  const [load, setLoad] = useState<Load>("loading");
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/verify/${encodeURIComponent(token)}`);
        if (cancelled) return;
        if (!res.ok) {
          setLoad(res.status === 404 ? "missing" : "offline");
          return;
        }
        const json = (await res.json()) as Payload;
        if (cancelled) return;
        setData(json);
        if (json.volunteer?.name) setName(json.volunteer.name);
        setLoad("ready");
      } catch {
        if (!cancelled) setLoad("offline");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, attempt]);

  function retry() {
    setLoad("loading");
    setAttempt((n) => n + 1);
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitFailed(false);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerName: name }),
      });
      if (!res.ok) throw new Error("fail");
      const json = (await res.json()) as { request: Payload["request"]; already?: boolean };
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
      window.scrollTo({ top: 0 });
    } catch {
      setSubmitFailed(true);
    } finally {
      setSubmitting(false);
    }
  }

  const verified = Boolean(data?.request.verifiedAt);

  return (
    <>
      <PageHead title={t("title")} lead={load === "ready" && !verified ? t("subtitle") : undefined} />
      <div className="shell max-w-xl! pb-20 pt-6">
        {load === "loading" && <SkeletonRows rows={2} label={t("loading")} />}

        {load === "missing" && (
          <EmptyState title={t("notFound")} body={t("notFoundBody")}>
            <Link href="/" className="btn btn-ghost">
              {ts("home")}
            </Link>
          </EmptyState>
        )}

        {load === "offline" && (
          <ErrorState title={t("loadError")} body={t("loadErrorBody")}>
            <button type="button" onClick={retry} className="btn btn-primary">
              {t("retry")}
            </button>
          </ErrorState>
        )}

        {load === "ready" && data && (
          <div className="space-y-5">
            {verified && (
              <SuccessState title={t("doneTitle")} body={t("doneBody")}>
                <p className="font-bold">
                  {t("verified")}: {data.request.verifiedByName},{" "}
                  {data.request.verifiedAt && new Date(data.request.verifiedAt).toLocaleString(locale)}
                </p>
              </SuccessState>
            )}

            <section className="panel p-5">
              <p className="font-medium">{tLocal(data.request.summary, locale)}</p>
              <dl className="credits mt-5 border-t border-border pt-5">
                <dt>{t("client")}</dt>
                <dd>{data.request.requesterName}</dd>
                <dt>{t("category")}</dt>
                <dd>{tLocal(CATEGORY_META[data.request.category].label, locale)}</dd>
                {data.request.district && (
                  <>
                    <dt>{t("district")}</dt>
                    <dd>{tLocal(DISTRICTS[data.request.district].name, locale)}</dd>
                  </>
                )}
                {data.volunteer && (
                  <>
                    <dt>{t("volunteer")}</dt>
                    <dd>{data.volunteer.name}</dd>
                  </>
                )}
              </dl>
            </section>

            {!verified && (
              <form onSubmit={confirm} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-bold">{t("yourName")}</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field"
                    autoComplete="name"
                    required
                  />
                </label>
                {submitFailed && (
                  <p role="alert" className="text-sm font-bold text-destructive">
                    {t("error")}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting || name.trim().length < 2}
                  className="btn btn-primary min-h-14 w-full text-base"
                >
                  {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {t("confirm")}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  );
}

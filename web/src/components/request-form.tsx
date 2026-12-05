"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Loader2, Sparkles } from "lucide-react";
import { ProofQr } from "@/components/proof-qr";
import { ScoreBars } from "@/components/score-bars";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import type { HelpRequest, Locale, MatchResult, RequestStatus } from "@/lib/types";
import { tLocal } from "@/lib/utils";

const DEMO_TEXT =
  "Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно";

export function RequestForm() {
  const t = useTranslations("request");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const [name, setName] = useState("Гульнара А.");
  const [contact, setContact] = useState("@gulnara_demo");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [status, setStatus] = useState<RequestStatus | null>(null);

  async function runMatch(payload: {
    text: string;
    requesterName: string;
    contact: string;
  }) {
    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, locale }),
      });
      if (!res.ok) throw new Error("fail");
      const data = (await res.json()) as {
        request: HelpRequest;
        matches: MatchResult[];
      };
      setRequest(data.request);
      setMatches(data.matches);
      setStatus(data.request.status);
    } catch {
      setError(tc("error"));
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runMatch({
      text,
      requesterName: name || "Anonymous",
      contact,
    });
  }

  async function runDemo() {
    setName("Гульнара А.");
    setContact("@gulnara_demo");
    setText(DEMO_TEXT);
    await runMatch({
      text: DEMO_TEXT,
      requesterName: "Гульнара А.",
      contact: "@gulnara_demo",
    });
  }

  async function patchStatus(
    next: RequestStatus,
    volunteerId?: string,
  ) {
    if (!request) return;
    const res = await fetch(`/api/requests/${request.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: next,
        assignedVolunteerId: volunteerId ?? request.assignedVolunteerId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { request: HelpRequest };
      setRequest((prev) => ({ ...(prev ?? data.request), ...data.request }));
      setStatus(data.request.status);
    }
  }

  const parsed = request?.parsed;
  const assigned = matches.find(
    (m) => m.volunteer.id === request?.assignedVolunteerId,
  );

  const proofUrl = useMemo(() => {
    if (!request?.verifyToken || typeof window === "undefined") return null;
    return `${window.location.origin}/${locale}/verify/${request.verifyToken}`;
  }, [request?.verifyToken, locale]);

  // Poll until volunteer scans QR and confirms
  useEffect(() => {
    if (!request?.id || status !== "in_progress" || !request.verifyToken) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/requests/${request.id}`);
      if (!res.ok) return;
      const data = (await res.json()) as { request: HelpRequest };
      if (data.request.status === "done" || data.request.verifiedAt) {
        setRequest(data.request);
        setStatus(data.request.status);
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [request?.id, request?.verifyToken, status]);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
          <button
            type="button"
            onClick={runDemo}
            disabled={loading}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/20"
          >
            <Sparkles className="size-4 text-accent" aria-hidden />
            {t("demo")}
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("name")}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
            autoComplete="name"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("contact")}</span>
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("text")}</span>
          <textarea
            required
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("placeholder")}
            className="w-full resize-y rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || text.trim().length < 8}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:w-auto"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("parsing")}
            </>
          ) : (
            t("submit")
          )}
        </button>

        {status && (
          <ol className="flex flex-wrap gap-2 text-xs">
            {(
              [
                ["matched", t("stepMatched")],
                ["accepted", t("stepAccepted")],
                ["in_progress", t("stepProgress")],
                ["done", t("stepDone")],
              ] as const
            ).map(([key, label]) => {
              const order = ["matched", "accepted", "in_progress", "done"];
              const active =
                order.indexOf(status === "open" ? "matched" : status) >=
                order.indexOf(key);
              return (
                <li
                  key={key}
                  className={`rounded-[8px] px-2.5 py-1 font-medium ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {label}
                </li>
              );
            })}
          </ol>
        )}
      </form>

      <div className="space-y-6">
        {parsed && (
          <section className="animate-rise rounded-[16px] border border-border bg-card p-5 shadow-[var(--shadow-panel)]">
            <h2 className="font-display text-lg font-semibold">{t("parsed")}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">{t("category")}</dt>
                <dd className="font-medium">
                  {tLocal(CATEGORY_META[parsed.category].label, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("urgency")}</dt>
                <dd className="font-medium">
                  <span
                    className={
                      parsed.urgency === "high" || parsed.urgency === "critical"
                        ? "text-accent"
                        : undefined
                    }
                  >
                    {tLocal(URGENCY_META[parsed.urgency], locale)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("district")}</dt>
                <dd className="font-medium">
                  {parsed.district
                    ? tLocal(DISTRICTS[parsed.district].name, locale)
                    : t("noDistrict")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("time")}</dt>
                <dd className="font-medium">{parsed.timeWindow ?? "—"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">{t("confidence")}</dt>
                <dd className="font-medium">
                  {Math.round(parsed.confidence * 100)}% ·{" "}
                  {parsed.source === "groq"
                    ? t("sourceGroq")
                    : parsed.source === "gemini"
                      ? t("sourceGemini")
                      : t("sourceRule")}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              {tLocal(parsed.summary, locale)}
            </p>
          </section>
        )}

        {parsed && matches.length === 0 && (
          <p className="rounded-[12px] border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            {t("noMatches")}
          </p>
        )}

        {matches.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">{t("matches")}</h2>
            {matches.map((m, i) => {
              const isAssigned = request?.assignedVolunteerId === m.volunteer.id;
              return (
                <article
                  key={m.volunteer.id}
                  className={`animate-rise border-l-2 bg-card px-4 py-4 shadow-[var(--shadow-panel)] ${
                    isAssigned ? "border-accent" : "border-primary"
                  }`}
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold">
                        {m.volunteer.name}
                        {m.volunteer.verified && (
                          <BadgeCheck
                            className="ml-1 inline size-4 text-primary"
                            aria-label="verified"
                          />
                        )}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {m.volunteer.university ?? "Almaty"} ·{" "}
                        {tLocal(DISTRICTS[m.volunteer.district].name, locale)}
                      </p>
                    </div>
                    {!request?.assignedVolunteerId && (
                      <button
                        type="button"
                        onClick={() => patchStatus("accepted", m.volunteer.id)}
                        className="rounded-[10px] bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                      >
                        {t("accept")}
                      </button>
                    )}
                  </div>
                  <p className="mt-3 text-sm">
                    <span className="font-medium text-primary">{t("why")}: </span>
                    {tLocal(m.explanation, locale)}
                  </p>
                  <ScoreBars reasons={m.reasons} score={m.score} />
                </article>
              );
            })}
          </section>
        )}

        {status === "accepted" && assigned && (
          <div className="rounded-[16px] border border-border bg-muted/50 p-4">
            <p className="text-sm font-medium">
              {t("acceptedWith", { name: assigned.volunteer.name })}
            </p>
            <button
              type="button"
              onClick={() => patchStatus("in_progress")}
              className="mt-3 rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              {t("startHelp")}
            </button>
          </div>
        )}

        {status === "in_progress" && proofUrl && (
          <div className="rounded-[16px] border border-accent/40 bg-accent/10 p-4">
            <p className="font-display text-base font-semibold">{t("proofTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("proofBody")}</p>
            <div className="mt-4">
              <ProofQr url={proofUrl} />
            </div>
            <p className="mt-3 break-all text-center text-[11px] text-muted-foreground">
              {proofUrl}
            </p>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {t("proofWait")}
            </p>
          </div>
        )}

        {status === "done" && (
          <div className="rounded-[16px] border border-primary/30 bg-primary/10 p-4">
            <p className="font-display text-lg font-semibold text-primary">
              {t("doneTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t("doneBody")}</p>
            {request?.verifiedByName && (
              <p className="mt-2 text-sm font-medium text-primary">
                {t("verifiedBy", { name: request.verifiedByName })}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

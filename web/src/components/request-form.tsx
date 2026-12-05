"use client";

import { BadgeCheck, Check, Copy, ExternalLink, Loader2, Phone, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHead } from "@/components/page-head";
import { ProofQr } from "@/components/proof-qr";
import { ScoreBars } from "@/components/score-bars";
import { EmptyState, ErrorState, SkeletonRows, SuccessState } from "@/components/states";
import { CATEGORY_META, URGENCY_META } from "@/lib/categories";
import { DISTRICTS } from "@/lib/districts";
import { timeLabel } from "@/lib/time";
import type { HelpRequest, Locale, MatchResult, RequestStatus } from "@/lib/types";
import { cn, tLocal } from "@/lib/utils";

const DEMO_TEXT =
  "Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно";
const DEMO_NAME = "Гульнара А.";
const DEMO_CONTACT = "@gulnara_demo";

const STEPS = ["matched", "accepted", "in_progress", "done"] as const;

type Payload = { text: string; requesterName: string; contact: string };

export function RequestForm() {
  const t = useTranslations("request");
  const locale = useLocale() as Locale;
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<Payload | null>(null);
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  async function runMatch(payload: Payload) {
    setLoading(true);
    setFailed(null);
    setActionFailed(false);
    setRequest(null);
    setMatches([]);
    setStatus(null);
    reveal();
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
      setFailed(payload);
    } finally {
      setLoading(false);
    }
  }

  /** Bring the result column into view when it sits below the fold or was scrolled past. */
  function reveal() {
    requestAnimationFrame(() => {
      const node = result.current;
      if (!node) return;
      const { top } = node.getBoundingClientRect();
      if (top < 70 || top > window.innerHeight * 0.6) {
        node.scrollIntoView({ block: "start" });
      }
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runMatch({ text, requesterName: name || "Anonymous", contact });
  }

  async function runDemo() {
    setName(DEMO_NAME);
    setContact(DEMO_CONTACT);
    setText(DEMO_TEXT);
    await runMatch({ text: DEMO_TEXT, requesterName: DEMO_NAME, contact: DEMO_CONTACT });
  }

  function reset() {
    setRequest(null);
    setMatches([]);
    setStatus(null);
    setFailed(null);
    setActionFailed(false);
    setText("");
    textarea.current?.focus();
  }

  async function patchStatus(next: RequestStatus, volunteerId?: string) {
    if (!request || pending) return;
    setPending(volunteerId ?? next);
    setActionFailed(false);
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: next,
          assignedVolunteerId: volunteerId ?? request.assignedVolunteerId,
        }),
      });
      if (!res.ok) throw new Error("fail");
      const data = (await res.json()) as { request: HelpRequest };
      setRequest((prev) => ({ ...(prev ?? data.request), ...data.request }));
      setStatus(data.request.status);
      reveal();
    } catch {
      setActionFailed(true);
    } finally {
      setPending(null);
    }
  }

  const parsed = request?.parsed;
  const assigned = matches.find((m) => m.volunteer.id === request?.assignedVolunteerId);
  const urgent = parsed?.urgency === "high" || parsed?.urgency === "critical";

  const proofUrl = useMemo(() => {
    if (!request?.verifyToken || typeof window === "undefined") return null;
    return `${window.location.origin}/${locale}/verify/${request.verifyToken}`;
  }, [request?.verifyToken, locale]);

  async function copyLink() {
    if (!proofUrl) return;
    try {
      await navigator.clipboard.writeText(proofUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: the link is printed on screen anyway
    }
  }

  // Poll until volunteer scans QR and confirms
  useEffect(() => {
    if (!request?.id || status !== "in_progress" || !request.verifyToken) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/requests/${request.id}`);
        if (!res.ok) return;
        const data = (await res.json()) as { request: HelpRequest };
        if (data.request.status === "done" || data.request.verifiedAt) {
          setRequest(data.request);
          setStatus(data.request.status);
        }
      } catch {
        // offline for a moment: the next tick tries again
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [request?.id, request?.verifyToken, status]);

  const step = status ? Math.max(0, STEPS.indexOf(status as (typeof STEPS)[number])) : -1;
  const stepLabels = [t("stepMatched"), t("stepAccepted"), t("stepProgress"), t("stepDone")];

  return (
    <>
      <PageHead title={t("title")} lead={t("subtitle")}>
        <button type="button" onClick={runDemo} disabled={loading} className="btn btn-accent">
          <Sparkles className="size-4" aria-hidden />
          {t("demo")}
        </button>
      </PageHead>

      <div className="shell grid items-start gap-8 pb-20 pt-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-10">
        <form onSubmit={onSubmit} className="panel space-y-5 p-5 sm:p-6">
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">{t("text")}</span>
            <textarea
              ref={textarea}
              required
              minLength={8}
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("placeholder")}
              className="field resize-y"
              aria-describedby="text-hint"
            />
            <span id="text-hint" className="block text-xs text-muted-foreground">
              {t("textHint")}
            </span>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">{t("name")}</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("namePlaceholder")}
              className="field"
              autoComplete="name"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">{t("contact")}</span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={t("contactPlaceholder")}
              className="field"
            />
          </label>

          <button
            type="submit"
            disabled={loading || text.trim().length < 8}
            className="btn btn-primary w-full"
          >
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {loading ? t("parsing") : t("submit")}
          </button>

          {request && (
            <button type="button" onClick={reset} className="btn btn-ghost w-full">
              {t("newRequest")}
            </button>
          )}
        </form>

        <div ref={result} className="min-w-0 scroll-mt-24 space-y-6" aria-live="polite">
          {loading && (
            <>
              <p className="flex items-center gap-2 font-display text-lg font-semibold">
                <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
                {t("matching")}
              </p>
              <SkeletonRows rows={3} label={t("matching")} />
            </>
          )}

          {failed && (
            <ErrorState title={t("errorTitle")} body={t("errorBody")}>
              <button type="button" className="btn btn-primary" onClick={() => runMatch(failed)}>
                {t("retry")}
              </button>
            </ErrorState>
          )}

          {!loading && !failed && !request && (
            <EmptyState title={t("idleTitle")} body={t("idleBody")}>
              <ul className="w-full space-y-2">
                {(["ex1", "ex2", "ex3"] as const).map((key) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => {
                        setText(t(key));
                        textarea.current?.focus();
                      }}
                      className="w-full border-l-2 border-primary/40 py-2 pl-4 text-left text-[15px] transition-colors hover:border-accent hover:bg-muted/60"
                    >
                      {t(key)}
                    </button>
                  </li>
                ))}
              </ul>
            </EmptyState>
          )}

          {status && (
            <ol aria-label={t("journey")} className="grid grid-cols-4">
              {stepLabels.map((label, i) => (
                <li
                  key={STEPS[i]}
                  aria-current={i === step ? "step" : undefined}
                  className="relative flex flex-col items-center gap-2 text-center"
                >
                  {/* the thread between two people */}
                  {i > 0 && (
                    <span
                      className={cn(
                        "absolute right-1/2 top-[13px] z-0 h-0.5 w-full",
                        i <= step ? "bg-accent" : "bg-border",
                      )}
                      aria-hidden
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 grid size-7 place-items-center rounded-full border-2 text-xs font-bold transition-colors",
                      i <= step
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {i < step || status === "done" ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn("text-xs sm:text-sm", i === step ? "font-bold" : "text-muted-foreground")}>
                    {label}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {actionFailed && (
            <p role="alert" className="rounded-[10px] border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-bold text-destructive">
              {t("actionError")}
            </p>
          )}

          {status === "accepted" && assigned && (
            <section className="animate-rise rounded-[16px] border-2 border-primary bg-card p-5 sm:p-6">
              <p className="font-display text-lg font-semibold">
                {t("acceptedWith", { name: assigned.volunteer.name })}
              </p>
              <button
                type="button"
                onClick={() => patchStatus("in_progress")}
                disabled={pending !== null}
                className="btn btn-primary mt-4"
              >
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {t("startHelp")}
              </button>
            </section>
          )}

          {status === "in_progress" && proofUrl && (
            <section className="animate-rise panel grid items-center gap-6 border-2 border-accent p-5 sm:grid-cols-[1fr_auto] sm:p-6">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-accent-ink">
                  <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden />
                  {t("inProgress")}
                </p>
                <h2 className="mt-3 text-xl font-semibold">{t("proofTitle")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{t("proofBody")}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={proofUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
                    <ExternalLink className="size-4" aria-hidden />
                    {t("proofOpen")}
                  </a>
                  <button type="button" onClick={copyLink} className="btn btn-ghost">
                    {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    {copied ? t("proofCopied") : t("proofCopy")}
                  </button>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">{t("proofWait")}</p>
              </div>
              <div>
                <ProofQr url={proofUrl} />
                <p className="mx-auto mt-2 max-w-[240px] break-all text-center text-[11px] text-muted-foreground">
                  {proofUrl}
                </p>
              </div>
            </section>
          )}

          {status === "done" && (
            <SuccessState title={t("doneTitle")} body={t("doneBody")}>
              {request?.verifiedByName && (
                <p className="w-full font-bold">{t("verifiedBy", { name: request.verifiedByName })}</p>
              )}
              <button type="button" onClick={reset} className="btn btn-light">
                {t("newRequest")}
              </button>
            </SuccessState>
          )}

          {parsed && (
            <section className="animate-rise panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">{t("parsed")}</h2>
              {parsed.urgency === "critical" && (
                <a href="tel:103" className="mt-4 flex items-center gap-3 rounded-[10px] bg-destructive px-4 py-3 text-sm font-bold text-white">
                  <Phone className="size-5 shrink-0" aria-hidden />
                  {t("critical103")}
                </a>
              )}
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">{t("category")}</dt>
                  <dd className="mt-1 font-bold">{tLocal(CATEGORY_META[parsed.category].label, locale)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("urgency")}</dt>
                  <dd className="mt-1 font-bold">
                    <span className={cn(urgent && "rounded-[6px] bg-accent px-2 py-0.5 text-accent-foreground")}>
                      {tLocal(URGENCY_META[parsed.urgency], locale)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("district")}</dt>
                  <dd className="mt-1 font-bold">
                    {parsed.district ? tLocal(DISTRICTS[parsed.district].name, locale) : t("noDistrict")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("time")}</dt>
                  <dd className="mt-1 font-bold">
                    {parsed.timeWindow ? timeLabel(parsed.timeWindow, locale) : "—"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">
                {tLocal(parsed.summary, locale)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {t("confidence")}: {Math.round(parsed.confidence * 100)}% (
                {parsed.source === "groq"
                  ? t("sourceGroq")
                  : parsed.source === "gemini"
                    ? t("sourceGemini")
                    : t("sourceRule")}
                )
              </p>
            </section>
          )}

          {request && matches.length === 0 && <EmptyState title={t("matches")} body={t("noMatches")} />}

          {matches.length > 0 && status !== "done" && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t("matches")}</h2>
              {matches.map((m, i) => {
                const isAssigned = request?.assignedVolunteerId === m.volunteer.id;
                const sidelined = Boolean(request?.assignedVolunteerId) && !isAssigned;
                return (
                  <article
                    key={m.volunteer.id}
                    className={cn(
                      "animate-rise rounded-[16px] border bg-card p-5",
                      isAssigned ? "border-2 border-accent" : "border-border",
                    )}
                    style={{ animationDelay: `${120 + i * 140}ms` }}
                  >
                    <div className={cn(sidelined && "opacity-60")}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold sm:text-lg">
                            {m.volunteer.name}
                            {m.volunteer.verified && (
                              <BadgeCheck
                                className="ml-1.5 inline size-5 align-[-4px] text-primary"
                                aria-label={t("verified")}
                              />
                            )}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {m.volunteer.university ?? "Almaty"},{" "}
                            {tLocal(DISTRICTS[m.volunteer.district].name, locale)}
                          </p>
                        </div>
                        <p className="shrink-0 text-right">
                          <span className="block font-display text-3xl font-semibold tabular-nums text-primary">
                            {Math.round(m.score * 100)}%
                          </span>
                          <span className="text-xs text-muted-foreground">{t("score")}</span>
                        </p>
                      </div>
                      {!sidelined && (
                        <>
                          <p className="mt-4 border-l-2 border-accent pl-4 text-sm">
                            <span className="font-bold">{t("why")}: </span>
                            {tLocal(m.explanation, locale)}
                          </p>
                          <ScoreBars reasons={m.reasons} />
                        </>
                      )}
                    </div>
                    {!request?.assignedVolunteerId && (
                      <button
                        type="button"
                        onClick={() => patchStatus("accepted", m.volunteer.id)}
                        disabled={pending !== null}
                        className={cn("btn mt-4 w-full sm:w-auto", i === 0 ? "btn-primary" : "btn-ghost")}
                      >
                        {pending === m.volunteer.id && <Loader2 className="size-4 animate-spin" aria-hidden />}
                        {t("accept")}
                      </button>
                    )}
                    {isAssigned && (
                      <p className="mt-4 flex items-center gap-2 text-sm font-bold text-accent-ink">
                        <Check className="size-4" aria-hidden />
                        {t("accepted")}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

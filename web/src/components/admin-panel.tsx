"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { PROJECT_ROLES, ROLE_LABEL, normalizeTelegram } from "@/lib/roles";
import type { Locale, ProjectContact, ProjectRole } from "@/lib/types";
import { tLocal } from "@/lib/utils";

const PIN_KEY = "qoldau_admin_pin";

export function AdminPanel() {
  const t = useTranslations("admin");
  const locale = useLocale() as Locale;
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contacts, setContacts] = useState<ProjectContact[]>([]);
  const [name, setName] = useState("");
  const [telegram, setTelegram] = useState("");
  const [role, setRole] = useState<ProjectRole>("operator");
  const [telegramAllowed, setTelegramAllowed] = useState(true);
  const [note, setNote] = useState("");

  const headers = useCallback(
    () => ({
      "Content-Type": "application/json",
      "x-admin-pin": pin,
    }),
    [pin],
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/contacts", { headers: headers() });
    if (res.status === 401) {
      setAuthed(false);
      setError(t("badPin"));
      return;
    }
    if (!res.ok) {
      setError(t("error"));
      return;
    }
    const data = (await res.json()) as { contacts: ProjectContact[] };
    setContacts(data.contacts);
    setAuthed(true);
    setError(null);
    sessionStorage.setItem(PIN_KEY, pin);
  }, [headers, pin, t]);

  useEffect(() => {
    const saved = sessionStorage.getItem(PIN_KEY);
    if (saved) setPin(saved);
  }, []);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    await load();
  }

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        name,
        telegram: normalizeTelegram(telegram),
        role,
        telegramAllowed,
        note,
      }),
    });
    if (!res.ok) {
      setError(t("addFail"));
      return;
    }
    setName("");
    setTelegram("");
    setNote("");
    await load();
  }

  async function toggleTg(c: ProjectContact) {
    await fetch(`/api/contacts/${c.id}`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({ telegramAllowed: !c.telegramAllowed }),
    });
    await load();
  }

  async function changeRole(c: ProjectContact, next: ProjectRole) {
    await fetch(`/api/contacts/${c.id}`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({ role: next }),
    });
    await load();
  }

  async function remove(c: ProjectContact) {
    if (normalizeTelegram(c.telegram) === "erasyu") {
      setError(t("keepOwner"));
      return;
    }
    await fetch(`/api/contacts/${c.id}`, {
      method: "DELETE",
      headers: headers(),
    });
    await load();
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("loginHint")}</p>
        <form onSubmit={onLogin} className="mt-6 space-y-3">
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={t("pin")}
            className="w-full rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
            autoComplete="current-password"
          />
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            {t("enter")}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <form
        onSubmit={onAdd}
        className="grid gap-3 rounded-[16px] border border-border bg-card p-5 shadow-[var(--shadow-panel)] sm:grid-cols-2"
      >
        <h2 className="font-display text-lg font-semibold sm:col-span-2">
          {t("addTitle")}
        </h2>
        <label className="block space-y-1 text-sm">
          <span>{t("name")}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-[10px] border border-border bg-background px-3 py-2"
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t("telegram")}</span>
          <input
            value={telegram}
            onChange={(e) => setTelegram(e.target.value)}
            placeholder="@username"
            className="w-full rounded-[10px] border border-border bg-background px-3 py-2"
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t("role")}</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as ProjectRole)}
            className="w-full rounded-[10px] border border-border bg-background px-3 py-2"
          >
            {PROJECT_ROLES.map((r) => (
              <option key={r} value={r}>
                {tLocal(ROLE_LABEL[r], locale)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={telegramAllowed}
            onChange={(e) => setTelegramAllowed(e.target.checked)}
          />
          {t("tgAllowed")}
        </label>
        <label className="block space-y-1 text-sm sm:col-span-2">
          <span>{t("note")}</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-[10px] border border-border bg-background px-3 py-2"
          />
        </label>
        {error && (
          <p className="text-sm text-destructive sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground sm:col-span-2 sm:w-fit"
        >
          {t("add")}
        </button>
      </form>

      <section>
        <h2 className="font-display text-lg font-semibold">{t("listTitle")}</h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {contacts.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">
                  {c.name}{" "}
                  <span className="text-primary">@{c.telegram}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.note || "—"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={c.role}
                  onChange={(e) =>
                    changeRole(c, e.target.value as ProjectRole)
                  }
                  className="rounded-[8px] border border-border bg-card px-2 py-1 text-xs"
                >
                  {PROJECT_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {tLocal(ROLE_LABEL[r], locale)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => toggleTg(c)}
                  className={`rounded-[8px] px-2 py-1 text-xs font-medium ${
                    c.telegramAllowed
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {c.telegramAllowed ? t("tgOn") : t("tgOff")}
                </button>
                <button
                  type="button"
                  onClick={() => remove(c)}
                  className="rounded-[8px] border border-border px-2 py-1 text-xs text-destructive"
                >
                  {t("remove")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

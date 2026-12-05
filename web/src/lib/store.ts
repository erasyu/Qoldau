import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { normalizeTelegram } from "./roles";
import { SEED_REQUESTS, SEED_VOLUNTEERS } from "./seed";
import type { HelpRequest, ProjectContact, ProjectRole, Volunteer } from "./types";
import { uid } from "./utils";

type Db = {
  volunteers: Volunteer[];
  requests: HelpRequest[];
  contacts: ProjectContact[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const globalStore = globalThis as unknown as {
  __qoldau?: Db;
};

function seedContacts(): ProjectContact[] {
  return [
    {
      id: "c-erasyu",
      name: "Erasyu",
      telegram: "erasyu",
      role: "admin",
      telegramAllowed: true,
      note: "Владелец / админ проекта",
      createdAt: new Date().toISOString(),
    },
  ];
}

function seed(): Db {
  return {
    volunteers: structuredClone(SEED_VOLUNTEERS),
    requests: structuredClone(SEED_REQUESTS),
    contacts: seedContacts(),
  };
}

function ensureContacts(db: Db): Db {
  if (!Array.isArray(db.contacts) || db.contacts.length === 0) {
    db.contacts = seedContacts();
  }
  const hasErasyu = db.contacts.some(
    (c) => normalizeTelegram(c.telegram) === "erasyu",
  );
  if (!hasErasyu) {
    db.contacts.unshift(...seedContacts());
  }
  return db;
}

function loadFromDisk(): Db | null {
  try {
    if (!existsSync(DATA_FILE)) return null;
    const raw = readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Db;
    if (!parsed.volunteers?.length) return null;
    return ensureContacts(parsed);
  } catch {
    return null;
  }
}

function persist(db: Db) {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (e) {
    console.warn("persist failed", e);
  }
}

function db(): Db {
  if (!globalStore.__qoldau) {
    globalStore.__qoldau = loadFromDisk() ?? seed();
    persist(globalStore.__qoldau);
  } else {
    ensureContacts(globalStore.__qoldau);
  }
  return globalStore.__qoldau;
}

export function listVolunteers() {
  return db().volunteers;
}

export function getVolunteer(id: string) {
  return db().volunteers.find((v) => v.id === id);
}

export function addVolunteer(v: Volunteer) {
  const store = db();
  store.volunteers.unshift(v);
  persist(store);
  return v;
}

export function listRequests() {
  return [...db().requests].sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  );
}

export function getRequest(id: string) {
  return db().requests.find((r) => r.id === id);
}

export function addRequest(r: HelpRequest) {
  const store = db();
  store.requests.unshift(r);
  persist(store);
  return r;
}

export function updateRequest(
  id: string,
  patch: Partial<HelpRequest>,
): HelpRequest | null {
  const store = db();
  const idx = store.requests.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const next = { ...store.requests[idx], ...patch };
  // When help starts, issue QR token for post-work volunteer scan
  if (
    patch.status === "in_progress" &&
    !next.verifyToken
  ) {
    next.verifyToken = uid("vfy").replace(/^vfy-/, "");
  }
  store.requests[idx] = next;
  persist(store);
  return store.requests[idx];
}

export function getRequestByVerifyToken(token: string) {
  const t = token.trim();
  if (!t) return null;
  return db().requests.find((r) => r.verifyToken === t) ?? null;
}

export function verifyRequestByToken(
  token: string,
  verifiedByName: string,
): HelpRequest | null {
  const store = db();
  const idx = store.requests.findIndex((r) => r.verifyToken === token.trim());
  if (idx < 0) return null;
  const current = store.requests[idx];
  if (current.verifiedAt) return current;
  store.requests[idx] = {
    ...current,
    status: "done",
    verifiedAt: new Date().toISOString(),
    verifiedByName: verifiedByName.trim() || "Volunteer",
  };
  persist(store);
  return store.requests[idx];
}

export function openRequestsSorted() {
  const urgencyRank = { critical: 0, high: 1, normal: 2, low: 3 };
  return listRequests()
    .filter(
      (r) =>
        r.status === "open" ||
        r.status === "matched" ||
        r.status === "accepted" ||
        r.status === "in_progress",
    )
    .sort((a, b) => {
      const ua = urgencyRank[a.parsed.urgency];
      const ub = urgencyRank[b.parsed.urgency];
      if (ua !== ub) return ua - ub;
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    });
}

export function listContacts() {
  return [...db().contacts].sort((a, b) => a.name.localeCompare(b.name));
}

export function getContactByTelegram(handle: string) {
  const n = normalizeTelegram(handle);
  return db().contacts.find((c) => normalizeTelegram(c.telegram) === n);
}

export function isTelegramAllowed(handle: string | undefined | null): {
  ok: boolean;
  contact?: ProjectContact;
  reason: "ok" | "no_username" | "not_listed" | "blocked";
} {
  if (!handle) return { ok: false, reason: "no_username" };
  const contact = getContactByTelegram(handle);
  if (!contact) return { ok: false, reason: "not_listed" };
  if (!contact.telegramAllowed) return { ok: false, contact, reason: "blocked" };
  return { ok: true, contact, reason: "ok" };
}

export function addContact(input: {
  name: string;
  telegram: string;
  role: ProjectRole;
  telegramAllowed?: boolean;
  note?: string;
}): ProjectContact {
  const store = db();
  const telegram = normalizeTelegram(input.telegram);
  if (!telegram) throw new Error("telegram_required");
  if (store.contacts.some((c) => normalizeTelegram(c.telegram) === telegram)) {
    throw new Error("telegram_exists");
  }
  const contact: ProjectContact = {
    id: uid("c"),
    name: input.name.trim() || telegram,
    telegram,
    role: input.role,
    telegramAllowed: input.telegramAllowed ?? true,
    note: input.note?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  store.contacts.unshift(contact);
  persist(store);
  return contact;
}

export function updateContact(
  id: string,
  patch: Partial<
    Pick<ProjectContact, "name" | "telegram" | "role" | "telegramAllowed" | "note">
  >,
): ProjectContact | null {
  const store = db();
  const idx = store.contacts.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  const next = { ...store.contacts[idx], ...patch };
  if (patch.telegram) next.telegram = normalizeTelegram(patch.telegram);
  store.contacts[idx] = next;
  persist(store);
  return next;
}

export function removeContact(id: string): boolean {
  const store = db();
  const target = store.contacts.find((c) => c.id === id);
  if (!target) return false;
  if (normalizeTelegram(target.telegram) === "erasyu") {
    throw new Error("keep_owner");
  }
  store.contacts = store.contacts.filter((c) => c.id !== id);
  persist(store);
  return true;
}

export function resetStore() {
  globalStore.__qoldau = seed();
  persist(globalStore.__qoldau);
  return globalStore.__qoldau;
}

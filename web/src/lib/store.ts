import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { SEED_REQUESTS, SEED_VOLUNTEERS } from "./seed";
import type { HelpRequest, Volunteer } from "./types";

type Db = {
  volunteers: Volunteer[];
  requests: HelpRequest[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const globalStore = globalThis as unknown as {
  __qoldau?: Db;
};

function seed(): Db {
  return {
    volunteers: structuredClone(SEED_VOLUNTEERS),
    requests: structuredClone(SEED_REQUESTS),
  };
}

function loadFromDisk(): Db | null {
  try {
    if (!existsSync(DATA_FILE)) return null;
    const raw = readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Db;
    if (!parsed.volunteers?.length) return null;
    return parsed;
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
  store.requests[idx] = { ...store.requests[idx], ...patch };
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

export function resetStore() {
  globalStore.__qoldau = seed();
  persist(globalStore.__qoldau);
  return globalStore.__qoldau;
}

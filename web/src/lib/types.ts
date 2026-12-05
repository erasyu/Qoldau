export type Locale = "ru" | "kk" | "en" | "tr";

export type Urgency = "low" | "normal" | "high" | "critical";

export type HelpCategory =
  | "transport"
  | "medicine"
  | "companionship"
  | "tech"
  | "education"
  | "food"
  | "home"
  | "translation"
  | "other";

export type DistrictId =
  | "almaly"
  | "alatau"
  | "auezov"
  | "bostandyk"
  | "jetsu"
  | "medeu"
  | "nauryzbai"
  | "turksib";

export type RequestStatus =
  | "open"
  | "matched"
  | "accepted"
  | "in_progress"
  | "done"
  | "cancelled";

export interface LocalizedString {
  ru: string;
  kk: string;
  en: string;
  tr: string;
}

export interface Volunteer {
  id: string;
  name: string;
  university?: string;
  district: DistrictId;
  skills: HelpCategory[];
  languages: Locale[];
  availability: string[];
  bio: LocalizedString;
  rating: number;
  completedCount: number;
  verified: boolean;
  telegram?: string;
}

export interface ParsedRequest {
  category: HelpCategory;
  urgency: Urgency;
  district: DistrictId | null;
  timeWindow: string | null;
  summary: LocalizedString;
  rawText: string;
  confidence: number;
  source: "rule" | "groq" | "gemini";
}

export interface HelpRequest {
  id: string;
  createdAt: string;
  status: RequestStatus;
  requesterName: string;
  contact?: string;
  parsed: ParsedRequest;
  assignedVolunteerId?: string;
  /** One-time proof QR for volunteer to scan after help */
  verifyToken?: string;
  verifiedAt?: string;
  verifiedByName?: string;
}

export interface MatchReason {
  code: "skill" | "district" | "time" | "language" | "urgency" | "trust";
  weight: number;
  label: LocalizedString;
}

export interface MatchResult {
  volunteer: Volunteer;
  score: number;
  reasons: MatchReason[];
  explanation: LocalizedString;
}

/** Project access roles (Telegram allowlist + admin panel). */
export type ProjectRole =
  | "admin"
  | "operator"
  | "volunteer"
  | "requester"
  | "designer"
  | "mentor";

export interface ProjectContact {
  id: string;
  name: string;
  telegram: string; // without @, normalized lowercase
  role: ProjectRole;
  /** Can talk to the Telegram bot */
  telegramAllowed: boolean;
  note?: string;
  createdAt: string;
}

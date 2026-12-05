import type { LocalizedString, ProjectRole } from "./types";

export const PROJECT_ROLES: ProjectRole[] = [
  "admin",
  "operator",
  "volunteer",
  "requester",
  "designer",
  "mentor",
];

export const ROLE_LABEL: Record<ProjectRole, LocalizedString> = {
  admin: {
    ru: "Админ",
    kk: "Админ",
    en: "Admin",
    tr: "Yönetici",
  },
  operator: {
    ru: "Оператор демо",
    kk: "Демо операторы",
    en: "Demo operator",
    tr: "Demo operatörü",
  },
  volunteer: {
    ru: "Волонтёр",
    kk: "Ерікті",
    en: "Volunteer",
    tr: "Gönüllü",
  },
  requester: {
    ru: "Запрашивающий",
    kk: "Сұраныс иесі",
    en: "Requester",
    tr: "Talep sahibi",
  },
  designer: {
    ru: "Дизайнер",
    kk: "Дизайнер",
    en: "Designer",
    tr: "Tasarımcı",
  },
  mentor: {
    ru: "Ментор / жюри",
    kk: "Ментор / қазы",
    en: "Mentor / judge",
    tr: "Mentor / jüri",
  },
};

export function normalizeTelegram(handle: string): string {
  return handle.trim().replace(/^@+/, "").toLowerCase();
}

/** Roles that may use Telegram bot by default when added. */
export function defaultTelegramAllowed(role: ProjectRole): boolean {
  return role === "admin" || role === "operator" || role === "requester";
}

import { DISTRICTS } from "./districts";
import type {
  HelpRequest,
  Locale,
  LocalizedString,
  MatchReason,
  MatchResult,
  Volunteer,
} from "./types";

const URGENCY_BOOST: Record<string, number> = {
  low: 0,
  normal: 0.05,
  high: 0.12,
  critical: 0.2,
};

function L(
  ru: string,
  kk: string,
  en: string,
  tr: string,
): LocalizedString {
  return { ru, kk, en, tr };
}

function districtScore(
  volunteerDistrict: Volunteer["district"],
  requestDistrict: HelpRequest["parsed"]["district"],
): { score: number; reason: MatchReason | null } {
  if (!requestDistrict) {
    return {
      score: 0.35,
      reason: {
        code: "district",
        weight: 0.35,
        label: L(
          "Район не указан — учитываем готовность выезжать",
          "Аудан көрсетілмеген — шығуға дайындығын есептейміз",
          "District unknown — counting travel readiness",
          "Semt belirtilmedi — seyahat hazırlığı sayılıyor",
        ),
      },
    };
  }
  if (volunteerDistrict === requestDistrict) {
    return {
      score: 1,
      reason: {
        code: "district",
        weight: 1,
        label: L(
          `В том же районе (${DISTRICTS[requestDistrict].name.ru})`,
          `Сол ауданда (${DISTRICTS[requestDistrict].name.kk})`,
          `Same district (${DISTRICTS[requestDistrict].name.en})`,
          `Aynı semt (${DISTRICTS[requestDistrict].name.tr})`,
        ),
      },
    };
  }
  const neighbors = DISTRICTS[requestDistrict].neighbors;
  if (neighbors.includes(volunteerDistrict)) {
    return {
      score: 0.7,
      reason: {
        code: "district",
        weight: 0.7,
        label: L(
          `Соседний район (${DISTRICTS[volunteerDistrict].name.ru})`,
          `Қомсу ауданы (${DISTRICTS[volunteerDistrict].name.kk})`,
          `Neighboring district (${DISTRICTS[volunteerDistrict].name.en})`,
          `Komşu semt (${DISTRICTS[volunteerDistrict].name.tr})`,
        ),
      },
    };
  }
  return {
    score: 0.25,
    reason: {
      code: "district",
      weight: 0.25,
      label: L(
        "Другой район — дольше добраться",
        "Басқа аудан — жету ұзағырақ",
        "Farther district — longer travel",
        "Uzak semt — daha uzun yol",
      ),
    },
  };
}

function skillScore(
  volunteer: Volunteer,
  category: HelpRequest["parsed"]["category"],
): { score: number; reason: MatchReason | null } {
  if (volunteer.skills.includes(category)) {
    return {
      score: 1,
      reason: {
        code: "skill",
        weight: 1,
        label: L(
          "Навык совпадает с типом помощи",
          "Дағды көмек түріне сәйкес",
          "Skill matches the help type",
          "Beceri yardım türüyle eşleşiyor",
        ),
      },
    };
  }
  if (category === "other") {
    return {
      score: 0.5,
      reason: {
        code: "skill",
        weight: 0.5,
        label: L(
          "Универсальный запрос — широкий профиль",
          "Жалпы сұраныс — кең профиль",
          "Open request — broad profile",
          "Genel talep — geniş profil",
        ),
      },
    };
  }
  return { score: 0.15, reason: null };
}

function timeScore(
  volunteer: Volunteer,
  timeWindow: string | null,
): { score: number; reason: MatchReason | null } {
  if (!timeWindow) {
    return {
      score: 0.5,
      reason: {
        code: "time",
        weight: 0.5,
        label: L(
          "Время гибкое",
          "Уақыт икемді",
          "Flexible timing",
          "Esnek zaman",
        ),
      },
    };
  }
  const soft =
    timeWindow.includes("tomorrow") || timeWindow.includes("morning")
      ? ["weekday_day", "weekend_day", "weekday_evening"]
      : [timeWindow];
  const hit = volunteer.availability.some(
    (a) => soft.includes(a) || a === timeWindow,
  );
  if (hit) {
    return {
      score: 1,
      reason: {
        code: "time",
        weight: 1,
        label: L(
          "Свободен в нужное окно",
          "Қажетті уақытта бос",
          "Available in the needed window",
          "İstenen zaman aralığında müsait",
        ),
      },
    };
  }
  return {
    score: 0.2,
    reason: {
      code: "time",
      weight: 0.2,
      label: L(
        "Окно частично пересекается",
        "Уақыт ішінара сәйкес",
        "Partial time overlap",
        "Kısmi zaman örtüşmesi",
      ),
    },
  };
}

function trustScore(volunteer: Volunteer): MatchReason {
  const weight = Math.min(1, volunteer.rating / 5) * 0.6 +
    Math.min(1, volunteer.completedCount / 40) * 0.4;
  return {
    code: "trust",
    weight,
    label: L(
      `Рейтинг ${volunteer.rating.toFixed(1)} · ${volunteer.completedCount} дел${volunteer.verified ? " · проверен" : ""}`,
      `Рейтинг ${volunteer.rating.toFixed(1)} · ${volunteer.completedCount} іс${volunteer.verified ? " · тексерілген" : ""}`,
      `Rating ${volunteer.rating.toFixed(1)} · ${volunteer.completedCount} done${volunteer.verified ? " · verified" : ""}`,
      `Puan ${volunteer.rating.toFixed(1)} · ${volunteer.completedCount} iş${volunteer.verified ? " · doğrulanmış" : ""}`,
    ),
  };
}

function buildExplanation(
  volunteer: Volunteer,
  reasons: MatchReason[],
  score: number,
): LocalizedString {
  const pct = Math.round(score * 100);
  const top = reasons
    .filter((r) => r.weight >= 0.5)
    .slice(0, 3)
    .map((r) => r.label);
  const join = (loc: Locale) => top.map((t) => t[loc]).join("; ");
  return L(
    `${volunteer.name} — совпадение ${pct}%. ${join("ru")}.`,
    `${volunteer.name} — сәйкестік ${pct}%. ${join("kk")}.`,
    `${volunteer.name} — ${pct}% match. ${join("en")}.`,
    `${volunteer.name} — %${pct} eşleşme. ${join("tr")}.`,
  );
}

export function matchVolunteers(
  request: HelpRequest,
  volunteers: Volunteer[],
  limit = 3,
): MatchResult[] {
  const { category, district, timeWindow, urgency } = request.parsed;
  const boost = URGENCY_BOOST[urgency] ?? 0;

  const scored: MatchResult[] = volunteers.map((volunteer) => {
    const skill = skillScore(volunteer, category);
    const dist = districtScore(volunteer.district, district);
    const time = timeScore(volunteer, timeWindow);
    const trust = trustScore(volunteer);

    const reasons = [skill.reason, dist.reason, time.reason, trust].filter(
      Boolean,
    ) as MatchReason[];

    const base =
      skill.score * 0.4 + dist.score * 0.3 + time.score * 0.2 + trust.weight * 0.1;
    const score = Math.min(1, base + boost);

    return {
      volunteer,
      score,
      reasons,
      explanation: buildExplanation(volunteer, reasons, score),
    };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .sort((a, b) => {
      // Urgent requests: prefer higher skill+district even if scores close
      if (urgency === "high" || urgency === "critical") {
        return b.score - a.score;
      }
      return b.score - a.score;
    });
}

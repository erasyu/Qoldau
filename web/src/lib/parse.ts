import { CATEGORY_META } from "./categories";
import { DISTRICTS, DISTRICT_ALIASES } from "./districts";
import { timeLabel } from "./time";
import type {
  DistrictId,
  HelpCategory,
  Locale,
  LocalizedString,
  ParsedRequest,
  Urgency,
} from "./types";

function detectDistrict(text: string): DistrictId | null {
  const lower = text.toLowerCase();
  for (const [alias, id] of Object.entries(DISTRICT_ALIASES)) {
    if (lower.includes(alias)) return id;
  }
  return null;
}

function detectCategory(text: string): { category: HelpCategory; hits: number } {
  const lower = text.toLowerCase();
  let best: HelpCategory = "other";
  let bestHits = 0;
  for (const [cat, meta] of Object.entries(CATEGORY_META) as [
    HelpCategory,
    (typeof CATEGORY_META)[HelpCategory],
  ][]) {
    if (cat === "other") continue;
    const hits = meta.keywords.filter((k) => lower.includes(k)).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = cat;
    }
  }
  return { category: best, hits: bestHits };
}

function detectUrgency(text: string): Urgency {
  const lower = text.toLowerCase();
  if (
    /критич|очень срочн|сейчас же|өте шұғыл|right now|acil\s*acil|hayati/.test(
      lower,
    )
  ) {
    return "critical";
  }
  if (/срочн|шұғыл|urgent|acil|asap|сегодня|бүгін|bugün/.test(lower)) {
    return "high";
  }
  if (/когда-нибудь|не срочн|low priority|acil değil/.test(lower)) {
    return "low";
  }
  return "normal";
}

function detectTimeWindow(text: string): string | null {
  const lower = text.toLowerCase();
  if (/завтра утр|ертең таң|tomorrow morning|yarın sabah/.test(lower)) {
    return "tomorrow_morning";
  }
  if (/завтра|ертең|tomorrow|yarın/.test(lower)) return "tomorrow";
  if (/вечер|кеш|evening|akşam/.test(lower)) return "weekday_evening";
  if (/утр|таң|morning|sabah/.test(lower)) return "weekday_day";
  if (/выходн|демалыс|weekend|hafta sonu/.test(lower)) return "weekend_day";
  if (/будн|жұмыс күн|weekday|hafta içi/.test(lower)) return "weekday_evening";
  return null;
}

function buildSummary(
  category: HelpCategory,
  urgency: Urgency,
  district: DistrictId | null,
  timeWindow: string | null,
  raw: string,
): LocalizedString {
  const cat = CATEGORY_META[category].label;
  const short = raw.trim().slice(0, 140);
  const d = district ? DISTRICTS[district].name : null;
  const urgent = urgency === "high" || urgency === "critical";
  return {
    ru: `${urgent ? "Срочно. " : ""}${cat.ru}${d ? ` · ${d.ru}` : ""}${timeWindow ? ` · ${timeLabel(timeWindow, "ru")}` : ""}. ${short}`,
    kk: `${urgent ? "Шұғыл. " : ""}${cat.kk}${d ? ` · ${d.kk}` : ""}${timeWindow ? ` · ${timeLabel(timeWindow, "kk")}` : ""}. ${short}`,
    en: `${urgent ? "Urgent. " : ""}${cat.en}${d ? ` · ${d.en}` : ""}${timeWindow ? ` · ${timeLabel(timeWindow, "en")}` : ""}. ${short}`,
    tr: `${urgent ? "Acil. " : ""}${cat.tr}${d ? ` · ${d.tr}` : ""}${timeWindow ? ` · ${timeLabel(timeWindow, "tr")}` : ""}. ${short}`,
  };
}

/** Map free-form LLM time phrases onto volunteer availability keys. */
function normalizeTimeWindow(value: string | null | undefined): string | null {
  if (!value) return null;
  const lower = value.toLowerCase();
  if (/tomorrow_morning|завтра утр|ертең таң|yarın sabah/.test(lower)) {
    return "tomorrow_morning";
  }
  if (/tomorrow|завтра|ертең|yarın/.test(lower)) return "tomorrow";
  if (/weekend|выходн|демалыс|hafta sonu/.test(lower)) return "weekend_day";
  if (/evening|вечер|кеш|akşam/.test(lower)) return "weekday_evening";
  if (/morning|утр|таң|sabah|day|день|күн/.test(lower)) return "weekday_day";
  if (
    [
      "weekday_day",
      "weekday_evening",
      "weekend_day",
      "weekend_evening",
      "tomorrow",
      "tomorrow_morning",
    ].includes(value)
  ) {
    return value;
  }
  return value;
}

function mergeParsed(
  parsed: Partial<ParsedRequest>,
  rawText: string,
  source: ParsedRequest["source"],
): ParsedRequest {
  const fallback = parseRequestRuleBased(rawText);
  const timeRaw =
    parsed.timeWindow === undefined ? fallback.timeWindow : parsed.timeWindow;
  return {
    category: parsed.category ?? fallback.category,
    urgency: parsed.urgency ?? fallback.urgency,
    district:
      parsed.district === undefined ? fallback.district : parsed.district,
    timeWindow: normalizeTimeWindow(timeRaw) ?? fallback.timeWindow,
    summary: parsed.summary ?? fallback.summary,
    rawText,
    confidence: parsed.confidence ?? 0.9,
    source,
  };
}

const PARSE_PROMPT = (rawText: string, locale: Locale) =>
  `Extract a structured help request from this free-form text (locale hint: ${locale}).
Return ONLY JSON (no markdown):
{"category":"transport|medicine|companionship|tech|education|food|home|translation|other","urgency":"low|normal|high|critical","district":"almaly|alatau|auezov|bostandyk|jetsu|medeu|nauryzbai|turksib|null","timeWindow":"string|null","summary":{"ru":"...","kk":"...","en":"...","tr":"..."},"confidence":0.0}
Text: """${rawText}"""`;

/** Deterministic parser — works without API keys (demo + fallback). */
export function parseRequestRuleBased(rawText: string): ParsedRequest {
  const { category, hits } = detectCategory(rawText);
  const urgency = detectUrgency(rawText);
  const district = detectDistrict(rawText);
  const timeWindow = detectTimeWindow(rawText);
  const confidence = Math.min(
    0.95,
    0.45 + hits * 0.12 + (district ? 0.15 : 0) + (timeWindow ? 0.1 : 0),
  );

  return {
    category,
    urgency,
    district,
    timeWindow,
    summary: buildSummary(category, urgency, district, timeWindow, rawText),
    rawText,
    confidence,
    source: "rule",
  };
}

async function parseWithGroq(
  rawText: string,
  locale: Locale,
): Promise<ParsedRequest | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You extract structured volunteer help requests. Reply with JSON only.",
          },
          { role: "user", content: PARSE_PROMPT(rawText, locale) },
        ],
      }),
    });
    if (!res.ok) {
      console.warn("Groq parse failed", res.status, await res.text());
      return null;
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<ParsedRequest>;
    return mergeParsed(parsed, rawText, "groq");
  } catch (e) {
    console.warn("Groq parse error", e);
    return null;
  }
}

async function parseWithGemini(
  rawText: string,
  locale: Locale,
): Promise<ParsedRequest | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: PARSE_PROMPT(rawText, locale) }] }],
          generationConfig: { temperature: 0.2 },
        }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<ParsedRequest>;
    return mergeParsed(parsed, rawText, "gemini");
  } catch {
    return null;
  }
}

export async function parseRequest(
  rawText: string,
  locale: Locale = "ru",
): Promise<ParsedRequest> {
  const groq = await parseWithGroq(rawText, locale);
  if (groq) return groq;
  const gemini = await parseWithGemini(rawText, locale);
  if (gemini) return gemini;
  return parseRequestRuleBased(rawText);
}

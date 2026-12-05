import { Bot, webhookCallback } from "grammy";
import { matchVolunteers } from "@/lib/match";
import { parseRequest } from "@/lib/parse";
import { addRequest, listVolunteers } from "@/lib/store";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

function getBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const bot = new Bot(token);
  const webBase = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  bot.command("start", async (ctx) => {
    await ctx.reply(
      "Qoldau — помощь находит нужные руки.\n\n" +
        "/help <текст> — разобрать запрос и подобрать волонтёров\n" +
        "/board — открыть веб-доску\n\n" +
        "EN: /help <text>\nTR: /help <metin>\nKK: /help <мәтін>",
    );
  });

  bot.command("board", async (ctx) => {
    await ctx.reply(`${webBase}/ru/board`);
  });

  bot.command("help", async (ctx) => {
    const text = ctx.match?.toString().trim();
    if (!text || text.length < 8) {
      await ctx.reply(
        "Пример:\n/help Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно",
      );
      return;
    }

    await ctx.reply("Разбираю запрос…");
    const parsed = await parseRequest(text, "ru");
    const request = addRequest({
      id: uid("r"),
      createdAt: new Date().toISOString(),
      status: "matched",
      requesterName: ctx.from?.username
        ? `@${ctx.from.username}`
        : ctx.from?.first_name || "Telegram",
      contact: ctx.from?.username ? `@${ctx.from.username}` : undefined,
      parsed,
    });
    const matches = matchVolunteers(request, listVolunteers(), 3);
    const lines = matches.map((m, i) => {
      const pct = Math.round(m.score * 100);
      return `${i + 1}. ${m.volunteer.name} — ${pct}%\n   ${m.explanation.ru}`;
    });
    await ctx.reply(
      `Поняли: ${parsed.summary.ru}\nУверенность: ${Math.round(parsed.confidence * 100)}%\n\n` +
        `Топ волонтёров:\n\n${lines.join("\n\n")}\n\n` +
        `Веб: ${webBase}/ru/request`,
    );
  });

  return bot;
}

export async function POST(req: Request) {
  const bot = getBot();
  if (!bot) {
    return Response.json(
      { error: "TELEGRAM_BOT_TOKEN not set" },
      { status: 503 },
    );
  }
  return webhookCallback(bot, "std/http")(req);
}

export async function GET() {
  return Response.json({
    ok: true,
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    hint: "Set TELEGRAM_BOT_TOKEN and webhook to /api/telegram",
  });
}

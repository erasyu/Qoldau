import { Bot, webhookCallback } from "grammy";
import { matchVolunteers } from "@/lib/match";
import { parseRequest } from "@/lib/parse";
import { addRequest, isTelegramAllowed, listVolunteers } from "@/lib/store";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

function getBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const bot = new Bot(token);
  const webBase = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  async function gate(ctx: {
    from?: { username?: string };
    reply: (t: string) => Promise<unknown>;
  }) {
    const check = isTelegramAllowed(ctx.from?.username);
    if (check.ok) return check.contact;
    if (check.reason === "no_username") {
      await ctx.reply("Нужен публичный @username для allowlist Qoldau.");
    } else if (check.reason === "blocked") {
      await ctx.reply("Telegram-доступ выключен.");
    } else {
      await ctx.reply(
        "Доступ закрыт. Нужен аккаунт из allowlist Qoldau (команда проекта).",
      );
    }
    return null;
  }

  bot.command("start", async (ctx) => {
    const contact = await gate(ctx);
    if (!contact) return;
    await ctx.reply(
      `Qoldau — помощь находит нужные руки.\nРоль: ${contact.role}\n\n` +
        "/help <текст> — подобрать волонтёров\n/board — веб-доска\n\n" +
        `Web: ${webBase}/ru`,
    );
  });

  bot.command("board", async (ctx) => {
    if (!(await gate(ctx))) return;
    await ctx.reply(`${webBase}/ru/board`);
  });

  bot.command("help", async (ctx) => {
    const contact = await gate(ctx);
    if (!contact) return;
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
      requesterName: `@${contact.telegram}`,
      contact: `@${contact.telegram}`,
      parsed,
    });
    const matches = matchVolunteers(request, listVolunteers(), 3);
    const lines = matches.map((m, i) => {
      const pct = Math.round(m.score * 100);
      return `${i + 1}. ${m.volunteer.name} — ${pct}%\n   ${m.explanation.ru}`;
    });
    await ctx.reply(
      `Поняли: ${parsed.summary.ru}\nУверенность: ${Math.round(parsed.confidence * 100)}% · ${parsed.source}\n\n` +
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
    hint: "Allowlist from seed contacts. Local: start.bat uses long-poll.",
  });
}

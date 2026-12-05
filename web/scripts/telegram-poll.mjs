/**
 * Local Telegram long-polling — talks to local Next API.
 * Allowlist: only contacts with telegramAllowed in admin panel.
 */
import { Bot } from "grammy";
import { loadEnvLocal } from "./load-env.mjs";

loadEnvLocal();

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN missing in web/.env.local");
  process.exit(1);
}

const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const bot = new Bot(token);

async function gate(ctx) {
  const username = ctx.from?.username;
  const res = await fetch(
    `${base}/api/contacts?check=${encodeURIComponent(username || "")}`,
  );
  const data = await res.json();
  if (data.ok) return data.contact;
  if (data.reason === "no_username") {
    await ctx.reply(
      "Нужен публичный @username в Telegram, чтобы пройти allowlist Qoldau.",
    );
  } else if (data.reason === "blocked") {
    await ctx.reply(
      "Ваш аккаунт в списке, но Telegram-доступ выключен. Админ: /admin на сайте.",
    );
  } else {
    await ctx.reply(
      `Доступ закрыт. Разрешённые аккаунты добавляет админ (@Erasyu) в панели:\n${base}/ru/admin`,
    );
  }
  return null;
}

bot.command("start", async (ctx) => {
  const contact = await gate(ctx);
  if (!contact) return;
  await ctx.reply(
    `Qoldau — помощь находит нужные руки.\nРоль: ${contact.role}\n\n` +
      `/help <текст> — разобрать и подобрать волонтёров\n` +
      `/board — веб-доска\n` +
      `/whoami — ваш доступ\n\n` +
      `Web: ${base}/ru`,
  );
});

bot.command("whoami", async (ctx) => {
  const contact = await gate(ctx);
  if (!contact) return;
  await ctx.reply(
    `${contact.name} · @${contact.telegram}\nРоль: ${contact.role}\nTelegram: ${contact.telegramAllowed ? "разрешён" : "выключен"}`,
  );
});

bot.command("board", async (ctx) => {
  const contact = await gate(ctx);
  if (!contact) return;
  await ctx.reply(`${base}/ru/board`);
});

bot.command("help", async (ctx) => {
  const contact = await gate(ctx);
  if (!contact) return;

  const text = String(ctx.match || "").trim();
  if (text.length < 8) {
    await ctx.reply(
      "Пример:\n/help Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно",
    );
    return;
  }
  await ctx.reply("Разбираю запрос…");
  try {
    const res = await fetch(`${base}/api/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        requesterName: `@${contact.telegram}`,
        contact: `@${contact.telegram}`,
        locale: "ru",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      await ctx.reply("Матч не удался. Сайт запущен? (start.bat)");
      return;
    }
    const lines = (data.matches || [])
      .map(
        (m, i) =>
          `${i + 1}. ${m.volunteer.name} — ${Math.round(m.score * 100)}%\n   ${m.explanation.ru}`,
      )
      .join("\n\n");
    const engine = data.engine || data.request?.parsed?.source || "?";
    await ctx.reply(
      `${data.request.parsed.summary.ru}\nAI: ${engine}\n\n${lines}\n\n${base}/ru/request`,
    );
  } catch (e) {
    console.error(e);
    await ctx.reply("Ошибка связи с сайтом. Проверь start.bat / порт 3000.");
  }
});

bot.catch((err) => console.error("Bot error", err));

bot.start({
  onStart: (info) =>
    console.log(`Qoldau Telegram poll @${info.username} → ${base}`),
});

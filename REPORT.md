# Отчёт о работе — Qoldau (Case 4)

**Хакатон:** Tech QyzPU Niğde Hack · AI and Social Solutions  
**Репозиторий:** https://github.com/erasyu/Qoldau  
**Команда:** разработка (Erasyu + AI) · дизайн (Aikyn)

## Проблема
Запросы о помощи тонут в чатах. Волонтёр с навыками и временем не видит нужный запрос.

## Решение
Qoldau принимает свободный текст → AI разбирает (тип / срочность / район / время) → подбирает волонтёров с объяснением «почему» → Invite → In progress → Done.

## Что сделано (функционал)
- Web-приложение на 4 языках: RU / KK / EN / TR
- Demo Mode для железобетонного демо жюри
- Explainable match + score bars
- Доска срочных запросов + карточка матча
- Сеть волонтёров (seed Алматы / ҚызПУ / ментор TR)
- Telegram-бот с allowlist (@Erasyu)
- QR-верификация помощи: клиент показывает → волонтёр сканирует
- Groq LLM parse + rule fallback без ключа
- `start.bat` / `stop.bat` — сайт + бот вместе
- Этика: критическая медицина → 103
- Страница для жюри `/jury` + этот отчёт `/report` + QR

## Стек (0₸)
Next.js · next-intl · Groq · grammY · локальный file store · Vercel не требуется

## Риски и меры
| Риск | Мера |
|---|---|
| Нет интернета / Groq лежит | Rule-based parser всегда работает |
| Демо ломается на сцене | Demo Mode + seed + backup сценарий в DEMO.md |
| Чужой Telegram спамит бота | Allowlist контактов |
| Секреты в git | `.env.local` / APIAI / TGtock в `.gitignore` |
| Дизайн «сырой» | DESIGN.md + бриф другу (3D scroll story) |
| Критические мед. случаи | Явный дисклеймер 103 |
| Refresh убивает данные | Persist `.data/store.json` |

## Как показать жюри
1. `start.bat`
2. `/ru/request` → Demo Mode → полный цикл до Done
3. Переключить TR
4. Telegram `/help …` с аккаунта из allowlist
5. QR / отчёт: `/ru/report`

## Статус для дизайнера
Функциональный каркас готов. Нужна визуальная проработка + 3D scroll-story (см. `FRIEND_BRIEF.md`).

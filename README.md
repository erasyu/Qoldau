# Qoldau — Tech QyzPU Niğde Hack (Case 4)

AI-подбор волонтёров к запросам о помощи по навыкам, району и времени — с объяснением каждого совпадения.

Языки: **RU / KK / EN / TR**. Каналы: **Web + Telegram** (локально, 0₸).

## Быстрый старт (Windows)

1. Ключи только в `web/.env.local` (см. `web/.env.example`).  
   Не коммить `APIAI.txt` / `TGtock.txt` / `.env.local`.
2. Двойной клик **`start.bat`** — поднимет сайт + Telegram long-poll и свяжет их.
3. Открыть http://localhost:3000/ru  
4. Остановить всё: **`stop.bat`**

### Демо жюри
`/ru/request` → **Demo Mode** → score bars + why → Invite → In progress → Done → язык **TR**.

Telegram: `/start` затем  
`/help Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно`

## Стек
Next.js · next-intl · Groq (LLM parse) · rule fallback · grammY · file store

## Документы
- `PRODUCT.md` · `CONCEPT.md` · `DESIGN.md` · `WINNING.md` · `DEMO.md`

## Для дизайнера (Aikyn)
Клонируй репо, правь UI по `DESIGN.md`. Секреты не пушь — свой локальный `web/.env.local` (попроси у тимлида).

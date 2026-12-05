# Qoldau — концепт победы (Case 4)

## One-liner
Помощь находит нужные руки: AI матчит запрос и волонтёра по навыкам, месту и времени — и объясняет, почему.

## Проблема (из кейса)
Запросы и предложения тонут в чатах. Нуждающийся не знает к кому идти. Волонтёр с навыками и временем не видит запрос. Помощь опаздывает.

## Решение
1. Свободный текст / голос / Telegram → структурированный запрос (тип, срочность, район, окно времени)
2. Scoring: skills ∩ + район + availability + urgency boost
3. Топ-N с **explainable why** на человеческом языке (4 языка)
4. Accept → In progress → Done
5. Срочные в отдельной очереди

## User flows
### Нуждающийся
Landing → «Нужна помощь» → текст → preview разбора → топ волонтёров + why → выбрать → статус

### Волонтёр
Landing → «Стать волонтёром» → профиль (навыки, район, окна) → лента подходящих → принять → done

### Telegram
`/help <текст>` → матч в ответе бота + ссылка в веб  
`/volunteer` → краткая регистрация

## Почему жюри даст 1 место
| Критерий | Как закрываем |
|---|---|
| AI | Парсинг + scoring + NL explanation |
| Social impact | Реальные сценарии Алматы / ЖенПУ |
| Trust | Why-блоки, статусы, прозрачность |
| Completeness | Web + TG + 4 языка + seed |
| Demo | 120 секунд от текста до матча |

## Scope
### Must
- Landing 4 языка
- Create request + AI parse
- Match + why
- Volunteer profiles + seed
- Urgency priority
- Accept / complete
- Telegram bot (free)
- Offline-fallback matcher (без API key тоже работает)

### Nice
- Карта районов (статичная SVG Алматы)
- Рейтинг после выполнения
- Экспорт отчёта для НКО

### Cut
- Платные SMS, OAuth-соцсети, сложный чат 1:1

## Стек (0₸)
- Next.js App Router + TypeScript + Tailwind
- next-intl (ru/kk/en/tr)
- JSON file store (демо) → легко сменить на Supabase free
- Gemini Flash (optional key) + rule-based fallback
- grammY Telegram bot
- Deploy: Vercel Hobby

## Название и тон
**Qoldau** — спокойный, тёплый, уверенный. Не «стартап-хайп», а гражданская инфраструктура доверия.

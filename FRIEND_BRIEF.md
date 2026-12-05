# Бриф — визуал Qoldau (Case 4)

Работа **локально** (без GitHub App / invite). Токены: `DESIGN.md`  
(Unbounded + Manrope, forest green `#0F5C45`, без Inter / purple / cream+terracotta)

## Миссия
Сайт **дорого · кинематографично · доверчиво**. Жюри должно захотеть присоединиться.  
Если снять логотип с первого экрана и страница «как любой стартап» — **провал**, переделай.

## Must
1. **Лендинг = титры фильма при скролле.** Сцены помощи с 3D (лёгкие GLB / R3F, Draco, FPS на ноуте демо):
   - свозят бабушку к врачу  
   - продукты соседу  
   - настройка телефона / eGov  
   - урок / перевод студенту  
2. Hero первого экрана: бренд **Qoldau** + 1 headline + 1 фраза + CTA + full-bleed атмосфера. Без статов, карточек, pill-кластеров в hero.
3. Стилизуй весь UI под `DESIGN.md`, смелее по art direction (не SaaS-шаблон):  
   `request` · `board` · `people` · `volunteer` · `jury` · `report` · `verify`.
4. Состояния: **loading / empty / error / success** на операционных экранах.
5. i18n: новые строки сразу в `web/messages/{ru,kk,en,tr}.json`.
6. Перед «готово»: скрины **desktop 1440** и **mobile 390**, один fix-pass.

## Nice
- GSAP / ScrollTrigger + микро-motion; уважай `prefers-reduced-motion`
- Lucide, без emoji-иконок
- Motion: минимум 2–3 осмысленных жеста (не шум)

## Не ломай
- Demo Mode: parse → match → invite → in progress → **QR у клиента → scan волонтёром → done**
- API: `/api/match`, `/api/verify`, `/api/requests`, Telegram allowlist (seed)
- i18n routing `/ru|/kk|/en|/tr`
- Секреты: не трогай `.env.local`, `APIAI.txt`, `TGtock.txt`; ключи не коммить

## Локальный запуск
```bash
cd web && npm install && npm run dev
# или из корня: start.bat
```

Коммит: `design: cinematic scroll story + UI polish`

# Бриф для дизайнера (Aikyn) — Qoldau

Репо: https://github.com/erasyu/Qoldau  
Ветка: `main`  
Дизайн-токены: `DESIGN.md` (не ломай без причины: Unbounded + Manrope, forest green, без Inter/purple)

## Твоя миссия
Сделать сайт **дорого / кинематографично / доверчиво**, чтобы жюри захотело присоединиться.

### Must
1. **Scroll-story как титры фильма** на лендинге: при скролле проходят «сцены помощи» (3D-модели / композиции):
   - свозят бабушку к врачу
   - продукты соседу
   - настройка телефона / eGov
   - урок / перевод для студента
2. Стилизовать весь UI под `DESIGN.md`, но смелее по art direction (не шаблон SaaS).
3. Проработать состояния: loading / empty / error / success на request, board, people, admin.
4. Сохранить 4 языка (строки в `web/messages/*.json` — новые ключи добавляй во все 4 файла).
5. Не трогай секреты. `.env.local` тебе не нужен для чистого UI; для проверки логики попроси тимлида `start.bat` или моки.

### Nice
- Микро-motion (GSAP/scroll), `prefers-reduced-motion`
- 3D: R3F + лёгкие GLB (Draco), не убивать FPS на ноутбуке демо
- Иконки Lucide, без emoji

### Не ломай
- Demo Mode flow: parse → match → accept → in progress → done
- API routes `/api/match`, `/api/contacts`, Telegram allowlist
- i18n routing `/ru|/kk|/en|/tr`

## Как сдать
```bash
git clone https://github.com/erasyu/Qoldau.git
cd Qoldau
# правки...
git checkout -b design/aikyn
git add -A
git commit -m "design: cinematic scroll story + UI polish"
git push -u origin design/aikyn
# или сразу в main, если договорились
```

Потом напиши в чат: что поменял + скрины desktop 1440 / mobile 390.

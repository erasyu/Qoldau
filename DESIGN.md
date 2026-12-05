# DESIGN.md — Qoldau

## Brief
- Product: Qoldau — AI volunteer ↔ help matching for Almaty
- Audience: people in need, student volunteers, hackathon jury + TR mentors
- Modes: Persuade (landing) + Operate (app)
- Personality: civic · warm · trustworthy
- 3D role: none

## Visual world
**«Горный воздух Алматы»** — спокойная гражданская инфраструктура, не SaaS-фиолетовый стартап.

Метафора: протянутая рука / соседская сеть. Светлая «снежная» бумага + глубокий хвойный ink + янтарь срочности. Без cream+terracotta, без indigo/purple glow, без Inter.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| --background | #F4F7F5 | #0E1512 | page |
| --foreground | #12201A | #E8EEEA | body |
| --primary | #0F5C45 | #3D9B78 | main CTA / brand |
| --primary-foreground | #F4F7F5 | #06110C | on primary |
| --accent | #C9781A | #E0A04A | urgency / highlight |
| --accent-foreground | #1A1208 | #1A1208 | on accent |
| --muted | #E4EBE6 | #1A2420 | subtle surfaces |
| --muted-foreground | #4A5C54 | #9AABA2 | secondary text |
| --card | #FFFFFF | #15201B | panels |
| --border | #C9D5CE | #2A3832 | dividers |
| --destructive | #B42318 | #F97066 | errors / critical |
| --ring | #0F5C45 | #3D9B78 | focus |
| --surface-hero | radial soft green mist over #F4F7F5 | deep forest wash | landing atmosphere |

## Typography
- Display: **Unbounded** (Cyrillic + Latin) — бренд, hero, крупные числа
- Text: **Manrope** (Cyrillic + Latin + Turkish) — UI, body
- Scale: 14 / 16 / 18 / 22 / 28 / 36 / 48 / 64
- Body 1.55; headings 1.1; display tracking -0.02em
- No Inter / Roboto / Arial / system-ui as brand face

## Spacing, radius, elevation
- Spacing: 4 8 12 16 24 32 48 64 96 128
- Radius: control 10px · panel 16px · hero media 0 (full-bleed)
- Shadows: one soft ambient `0 12px 40px rgba(18,32,26,0.08)` — only under elevated operate panels, never on landing hero cards cluster

## Motion
- 150 / 250 / 400 ms
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)`
- Hero: one orchestrated entrance (brand → headline → CTA)
- Match results: staggered fade of why-rows
- `prefers-reduced-motion: reduce` → opacity only / instant

## Layout rules
- Landing first viewport: brand Qoldau + one headline + one sentence + CTA pair + full-bleed atmospheric plane — no stats strip, no card grid in hero
- Operate screens: left clarity, right result; one primary action
- Cards only for interactive match/volunteer rows (selection), not decoration
- Multilingual: UI strings via i18n; never hardcode only RU

## Components
- Buttons: solid primary; ghost secondary; accent only for «Срочно»
- Why-block: left border accent + short sentence (trust signal)
- Urgency pill: accent fill, not rainbow tags
- Nav: brand left, lang switcher, 2 CTAs
- Forms: large text areas, clear labels, live parse preview

## Do / Don't
- Do: explain every match; show Almaty districts; 4 languages; calm trust
- Don't: purple gradients; emoji icons; generic feature-card trios; dark-mode-first; pill spam; Inter

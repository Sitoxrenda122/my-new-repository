# ShuleVibes — Soma Kijanja (Study Smart)

Free study app for Tanzanian learners, Standard 1 to Form 6 (PSLE / CSEE / ACSEE, NECTA).

## Idea

- **100% free.** No payment, premium, subscription, M-Pesa or locked features. Everyone gets everything.
- Clean, fast, **offline-first**, works on cheap Android phones.
- Large buttons (min 48px), large text, simple vertical lists like WhatsApp / M-Pesa.
- Bilingual UI: English and Kiswahili.

## Brand

**App icon (Version C):** rounded square, yellow `#FACC15` background, green `#14532D` open book with white
pages in the centre, white graduation cap above the book. No text, no gradient, no shadow.

| Role      | Colour    | Use |
|-----------|-----------|-----|
| Primary   | `#FFFFFF` | Main background, header |
| Secondary | `#FACC15` | Main buttons, highlights (black text on yellow) |
| Accent    | `#14532D` | Small accents only: logo, active tab, progress bar, icons |
| Text      | `#111111` | All text |

**No AI slop:** no gradients, no purple, no glassmorphism, no sparkles, no bento grid, no circular rings,
no fake data.

## Screens

### Onboarding
1. **Welcome** — logo, "Karibu to ShuleVibes", "Soma Kijanja, Study Smart",
   "For Standard 1 to Form 6 - 100% Free", yellow **Get Started**.
2. **Choose language** — "Choose your language / Chagua lugha yako", two big options English / Kiswahili,
   yellow **Continue**.
3. **Sign up** — Name, School, Class (Standard 1–7, Form 1–6), Email, Subjects interested
   (multi-select chips), yellow **Create Account**.

### After sign up — only 4 pages (bottom tabs)
1. **Home** — "Good morning, Amina · Form 3", Today's Learning (subject first, e.g. Biology, Mathematics),
   Your Progress (big percentage + straight bar), Continue Learning.
2. **Study – Masomo** — subjects that have content plus the learner's own choices; inside each: Past Papers 2015–2026, 1-page Notes, Flashcards. Offline.
3. **Exercise – Mazoezi** — Quiz (10 questions + timer), Mock Exam NECTA-style with timer, Past Results list.
4. **Profile – Wasifu** — name + class header, School, Email, Edit Profile, progress per subject
   (simple bars), Settings: Language, Notifications, Log Out.

*Spec V2 (replaces V1): "Karibu to ShuleVibes", subject-first Today's Learning, big progress %,
"Continue Learning", Edit Profile.*

## Technical decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Platform | Installable PWA (Vite + Preact + TypeScript) | Runs on any cheap Android browser, installs to home screen, no store or SDK needed, tiny bundle |
| Offline | Service worker (vite-plugin-pwa / Workbox) precaches app + all content | Works with no data bundle after first load |
| Accounts / data | Stored on the device (`localStorage`) | App is free with no server to pay for; nothing leaves the phone |
| Content | JSON files per subject, bundled into the app | Offline, easy to extend |
| Past papers | PDFs dropped in `public/papers/<subject>/<year>.pdf`, listed in `public/papers/index.json` | Real NECTA papers only — years not yet added show "Not added yet" (no fake data) |
| Notifications | Local reminder via the Notification API when enabled and no study yet today | No server needed |

## Content model (`src/content/<subject>.json`)

```json
{
  "id": "biology",
  "name": { "en": "Biology", "sw": "Biolojia" },
  "level": "olevel",
  "notes": [ { "topic": "Cell Biology", "points": ["...", "..."] } ],
  "flashcards": [ { "q": "...", "a": "..." } ],
  "questions": [ { "q": "...", "options": ["A", "B", "C", "D"], "answer": 0, "explain": "..." } ]
}
```

- **Quiz:** 10 random questions from the subject bank, 10-minute countdown, score + review.
- **Mock exam (NECTA style):** Section A multiple choice (up to 20 items), Section B matching items
  (built from flashcards), countdown timer, auto-marked, NECTA-style grade (A–F).
- **Progress per subject:** average of notes read (%) and best quiz/mock score (%).

## Scope of first release

- Full app flow (onboarding + 4 pages) in English and Kiswahili.
- Seed content for O-level subjects: Biology, Chemistry, Physics, Mathematics, English, Kiswahili,
  History, Geography, Civics.
- Other subjects / levels appear in the list and say "content coming" instead of showing invented material.

## Run

```
npm install
npm run dev       # local development
npm run build     # production build in dist/ (deploy to any static host)
```

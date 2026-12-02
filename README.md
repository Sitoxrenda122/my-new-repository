# ShuleVibes - Soma Kijanja

A free study app for Tanzanian learners, Standard 1 to Form 6 (PSLE, CSEE, ACSEE).
No payments, no ads, works offline.

## Get the app

- **Android (APK):** [Download ShuleVibes.apk](https://github.com/Sitoxrenda122/my-new-repository/releases/latest/download/ShuleVibes.apk)
  Open the file on your phone and allow "Install unknown apps" when Android asks.
- **Any phone browser:** <https://sitoxrenda122.github.io/my-new-repository/>
  In Chrome, tap ⋮ → *Add to Home screen* to install it. It works offline after the first visit.

## What's inside

- Notes, flashcards and 10-question quizzes for 9 subjects (Form 1-4 content)
- NECTA-style mock exams with grades A-F and answer review
- Past Papers: add your own PDFs and read them in the app, plus links to NECTA's official site
- English and Kiswahili, light and dark mode, daily study reminder

Learning content was drafted with AI help and should be checked by a teacher.

## Developers

```bash
npm install
npm run dev        # local dev server
npm run build      # production web build (dist/)
npx cap sync android && cd android && ./gradlew assembleRelease   # Android APK
```

The website is deployed to GitHub Pages automatically on every push to `main`
(`.github/workflows/pages.yml`). Release signing reads `android/keystore.properties`,
which is git-ignored; keep the keystore and its passwords private and backed up.

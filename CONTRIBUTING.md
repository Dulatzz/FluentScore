# Contributing to FluentScore Open

Thank you for helping. Code, translations, learning content, bug reports and accessibility
feedback are all welcome.

## Before you start

- Read the [Code of Conduct](CODE_OF_CONDUCT.md).
- For anything larger than a small fix, open an issue first and describe the change.
- Security problems go to [SECURITY.md](SECURITY.md), not to public issues.

## Set up

Follow "Run it locally" in the [README](README.md). A Gemini key is not needed for most work.

## Rules for changes

**Three languages.** Every interface string lives in `frontend/src/app/core/dict.ts` as
`[English, Russian, Kazakh]`. A new string needs all three. If you cannot write one of them, add
your best version and say so in the pull request; a native speaker will check it.

**Privacy by default.** A change must not:
- send user content to any service without the user's AI consent (`accounts.has_ai_consent`);
- add analytics, adverts, trackers, third-party fonts or scripts loaded from other domains;
- store voice recordings;
- collect a new kind of personal data without updating `PRIVACY.md`, the privacy page,
  `accounts.export` and `accounts.erase`.

**Accessibility.** Every control needs a visible label or an `aria-label`, works with the
keyboard, and keeps text contrast at WCAG 2.2 AA. Check pages at 390 px wide.

**Honest AI.** Bands from AI are always shown as estimates, with "How is this band made?" and
"The band looks wrong" next to them.

**Checks before a pull request.**

```bash
cd frontend
npx ngc -p tsconfig.app.json --noEmit    # type-check, including templates
npx ng build
```

and start the backend once to make sure it imports.

## Learning content

Content in `backend/content/*.json`, `frontend/src/app/prep/` and
`frontend/src/app/shared/speaking-topics.ts` is CC BY-SA 4.0. Contribute only material you wrote
yourself or that is under a compatible open licence, and name the source. Do not copy texts from
published IELTS books or official tests. After editing the JSON files run
`python -m backend.content.load_content` to check them.

## Licence of contributions

By sending a pull request you agree that your code is licensed under the GNU AGPL-3.0-or-later and
your learning content under CC BY-SA 4.0, the same licences as the rest of the project.

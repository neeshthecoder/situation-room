# Personal news wall

A private, single-user web app for Avaneesh: live news channels, headlines by desk, and a markets section, all on one page. The design is finished. Three additions came on 28 December 2026: instability scores, Polymarket odds and even sector tiles. The job is to make it real without redesigning it.

## The design is fixed

- `design/reference.html` is the source of truth. It runs from a double-click and every control works. Read its markup, CSS and `PAL.Black` colours directly; never estimate a value from a screenshot.
- The top section was redesigned on 28 December 2026: a large video on the left, a world map on the right. The reference shows the current version.
- `design/desktop-1440.png` and `design/phone-390.png` show the expected result.
- Port the markup and inline values as they are. Do not add a component library's look, rounded corners, shadows, gradients, icons, badges, all-caps labels, a monospace face or entrance animations.
- Do not add sections, labels or features that are not in the reference or `SPEC.md`. If something seems missing, ask.
- Every number, headline and score in the reference is a sample. None of it goes into the app.
- The font is Schibsted Grotesk, self-hosted from `design/assets/`. Keep tabular numerals on.
- The small renderer at the bottom of `reference.html` exists only so the file runs alone. Do not port it.

## Rules

- Keep running costs at zero unless Avaneesh agrees to a cost first.
- Keep API keys on the server and out of git.
- Tune the instability score only in `server/instability.config.js`, and Polymarket choices and pins in `server/polymarket.config.js`.
- The instability method follows World Monitor's published page. Never copy its code (AGPL), scrape its site or call its API.
- Polymarket is for reading only: no trading, wallets or accounts.
- Never invent data. If a source fails, show the last good value with its time, or say it is unavailable.
- Show each publisher's own headline, unedited, with a link to that exact article.
- Compare against the reference at 1440 px and 390 px before calling any visual work done.
- Read `SPEC.md` before starting a milestone, and stop for review after each one.

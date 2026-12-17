# Onboarding redesign

Approved mock: `.superpowers/mockups/onboarding-v2.html`.

## Goal

A more interactive first run, eight screens long. Users pick up to 3 habits, which are then used on every
following practice screen.

## Screens (`/welcome`)

| # | Screen | Skip | Saves |
|---|--------|------|-------|
| 1 | **Welcome** — "Hi, {username}" / "No reds. Not perfect days." A week stamps in mark by mark (G G Y G Y G G, joined by a chain), then "7 days · no reds this week" and a 7 seal land. Loops; static final frame under reduced motion. CTA "Let’s begin". | → 3 | – |
| 2 | **Why it works** — "Streaks don’t die on busy days. They die on lazy days." Two strips of the same week: *All or nothing* (busy Thursday = Missed, 0 days) vs *No Reds* (busy Thursday = Minimum, 4 days). Three beats: Target / Minimum / Missed lines. | → 3 | – |
| 3 | **What to improve** — "What do you want to get better at?" 8 starter cards (Workout, Read, Diet, Walk, Meditate, Sleep, Water, Journal) showing "from {minimum}", plus "Add your own" (name only). Up to 3; the rest disable at 3. "N of 3 picked". Next needs ≥ 1. | none | – |
| 4 | **Two levels** — "Every habit has a small and a full version." One block per pick with Minimum and Target fields (starters prefilled, custom empty). Tip line. "Create N habit(s)" needs every field; creates them, then marks the account onboarded. | none | habits, onboarded |
| 5 | **Marking** — "Marking is one tap." Today rows for the picked habits (Target / Minimum / Missed, stamp + wash). "or just say it": a mic button plays a sample (“Read done, workout minimum.”) and marks the first two rows Target and Minimum. | none | nothing |
| 6 | **Progress & seals** — "Keep the chain. Earn seals." A week grid (two days ago → four days ahead) for the habits; the first habit starts with two Targets, the second with one. Past and today cells cycle unmarked → Target → Minimum → Missed. Below it, the real Streaks table (Now · Seal · Best) and a hint ("Tap {name}’s today to make it 3 days in a row." → "First seal earned. Next one at 7 days."). A ladder shows the 3 / 7 / 15 / 30 / +30 seals. | none | nothing |
| 7 | **Install** — "{names} are on your Today." / "Put it on your home screen." Real app icon, iPhone/Android tabs, three steps. **Left out when the app already runs from the home screen.** CTA "Next". | none | – |
| 8 | **Tasks** — "One-offs go in Tasks." An add field and three sample tasks (one "carried 2 days"). Ticking one strikes it through and sinks it; typing adds a row. A line says the mic adds tasks too. CTA "Go to Today". | none | nothing |

## Rules

- Progress dots match the number of screens actually shown (7 when Install is left out).
- Existing habits (a replay from Me, or an account that already has habits): screen 3 reads "You already have
  habits." with Next. Next marks the account onboarded (never on a replay). Screen 4 is skipped, and screens 5 and 6
  use the first 3 active habits.
- Creating is resumable: if creating one habit fails, the error shows, the fields stay as typed, and a retry creates
  only the habits not yet made.
- The "Minimums allowed in a row" stepper, the practice picker and note, and the install "server wakes" note are
  removed. `WakingNotice` already covers slow wakes.
- The streak in the sample week follows the server's rule. A Missed or an unmarked past day resets it, an unmarked
  today doesn't, and one Minimum past the user's limit in a row starts a new streak at 1.

## Code

- `onboarding/` gets new screens: `WelcomeStep`, `WhyStep`, `GoalsStep`, `LevelsStep`, `MarkStep`, `ProgressStep`
  and `TasksStep`. `InstallStep` is updated.
- The old `HowStep`, `PracticeStep`, `PlaygroundStep` and `FirstHabitStep` are deleted, along with their tests.
- `playground.ts` becomes `sampleStreak(marks, todayIndex, limit)`.
- `StreakList` is split into a presentational `StreakTable` (rows in) and the data-bound `StreakList`.
- `lib/badge.ts` exports `isInstalled()`.
- `starters.ts` holds 8 starters with concrete levels.

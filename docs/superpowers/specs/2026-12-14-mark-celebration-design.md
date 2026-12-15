# Mark celebration: tear-off slip and milestone seal

Marking a habit Target or Minimum on Today moves its row into Done at once. The tap is celebrated on a "slip": a copy of
the row left where it was, which gets the stamp and then tears off. Streak milestones put a rubber seal on the slip.
Between milestones, each Today row keeps its last earned seal and a progress track to the next one.
Mockups: `.superpowers/mockups/mark-to-done.html` (option 3), `.superpowers/mockups/streak-milestones.html` (option 1)
and `.superpowers/mockups/streak-earned.html`.

## Tear-off slip (every Target or Minimum tap on Today)

- The row moves to Done on the same render as today (no change to `TodayPage` ordering). It appears there quietly.
- A slip is drawn over the row's old position: the name, the streak line showing the new count, and the stamp, on the
  done wash (`wash-green` for Target, `wash-yellow` for Minimum). The mark buttons are not drawn. Its top edge is torn
  (a scalloped 6px band) and it has a shadow `0 10px 24px rgb(29 27 24 / 0.18)`.
- On the slip the stamp thuds: 420ms, `cubic-bezier(0.2, 0.9, 0.3, 1.25)`, from scale 2.1 and −9° to rest, with an ink
  ring spreading from 0.9 to 1.5 scale and fading over 520ms (starting at 170ms) and a 1.5px dip of the row's top line
  (260ms, starting at 150ms). Minimum uses the existing gentler press instead of the thud and no ring.
- After the hold (460ms, or the milestone hold below) the slip peels: 520ms, `cubic-bezier(0.55, 0, 0.75, 0.2)`,
  rotating to 9° about its top-left (15% 0), moving 60px right and 220px down, fading to 0. Then it is removed.
- At the same time, rows whose position changed slide from their old place to the new one (FLIP, 300ms,
  `cubic-bezier(0.3, 0.7, 0.2, 1)`). The FLIP runs only for the render caused by a Today tap, never for data refreshes.
- The slip has `pointer-events: none` and `aria-hidden="true"`. Several slips can be on screen at once.
- Unchanged: marking from the cell picker, voice marking, Week view, onboarding, Missed, and un-marking. None of these
  draw a slip (see the earned seal section for the done row's label).

## Milestone seal

**Milestones** are streaks of 3, 7, 15, 30, and every multiple of 30 after (60, 90, 120…). A pure function holds the rule:

```ts
// web/src/features/today/milestone.ts
export type MilestoneTier = 3 | 7 | 15 | 30
export function milestoneFor(streak: number): MilestoneTier | null
// 3 → 3, 7 → 7, 15 → 15, 30/60/90… → 30, anything else → null
```

**When it fires.** In `HabitCard.mark(color)`, a milestone is predicted when all of these hold:

- `color` is GREEN or YELLOW and the cell was unmarked before the tap (not RED, not already GREEN or YELLOW).
- The streak is known (`streak !== undefined`) and trusted: checked before the new save starts, there is no pending
  check-in mutation (`CHECK_IN_KEY`, read with `queryClient.getMutationCache().findAll`) whose vars have this
  `habitId`. That covers both a save in flight and marks queued offline, e.g. yesterday's mark still waiting to sync.
- It is not a Minimum that restarts the streak (`yellowResets && color === 'YELLOW'`).
- This habit has not shown a seal in this period yet (an in-memory set keyed by `habitId:periodStart`), so un-marking
  and re-marking does not repeat it.

The new streak is `streak + 1`. The server counts only closed periods while today's is still open, so this matches what
the server reports after sync, and needs no network.

**The seal.** It replaces the stamp on the slip. It is round, sits 14px from the slip's right edge (6px at tier 30), is
vertically centred, and rests at −8°, opacity 0.92. Green (`cell-green`) for Target, mustard (`yellow-ink`) for Minimum.
It is an inline SVG: an outer ring (3.2 stroke on a 100 viewBox), an inner circle (r 28, 1.4 stroke), the number in
Bricolage 700 in the centre, and the habit's unit in Geist Mono 500 on a circular path: "DAYS UNBROKEN",
"WEEKS UNBROKEN", or "IN A ROW" (from `streakText`), repeated to fill the ring.

| Tier | Size | Extra | Hold before the peel |
|---|---|---|---|
| 3 | 54px | none | 1300ms |
| 7 | 66px | none | 1600ms |
| 15 | 74px | double ring (r 42.5, 1.4 stroke) | 1900ms |
| 30 | 112px | double ring, hangs below the slip, paper confetti | 2400ms |

- Seal landing: 480ms with the stamp easing, from scale 2.3 and −22° to rest at −8°, plus a ring spreading from the
  seal's edge (560ms, starting at 200ms).
- Confetti (tier 30 only): 26 paper bits, 5–10 × 3–9px, in `cell-green`, `wash-green`, `cell-yellow`, `wash-yellow`,
  `binding` and `paper-2` (never red). They are thrown upward from the seal's centre, starting at 180ms, then fall and
  fade over 1000–1500ms. They are `aria-hidden` and non-interactive.
- Haptics: a milestone uses a longer pattern than the plain Target one (`hapticMilestone` in `lib/haptics.ts`):
  `[12, 50, 24, 60, 36]`.

## Earned seal and progress track (Today rows)

Every Today habit row, open or done, carries its streak's progress. `lastMilestone(streak)` is the highest milestone
≤ the streak (0 if none) and `nextMilestone(streak)` is the lowest milestone above it (3, 7, 15, 30, then 60, 90…).

- **Earned seal.** When `lastMilestone > 0`, a small seal sits at the right end of the row's top line, vertically centred:
  38px (44px from 30), −8°, opacity 0.92, always `cell-green` whatever the day's mark. It is an SVG with an outer ring
  (6 stroke on a 100 viewBox), a second ring from 15 (r 37, 3 stroke), and the number in Bricolage 700. It has no ring
  text. It stays until the streak breaks: a streak of 0 shows no seal.
- **Done rows drop the TARGET / MINIMUM stamp.** The wash says which, and the right end holds the seal or stays empty. The
  word stays for screen readers (`sr-only`). With no visible label, the 240ms `animate-stamp` press has nothing to play
  on, so marks from the cell picker or voice just show the done row; their haptics are unchanged.
- **Progress track.** A line under the streak line, 6px below it: the last milestone, a bar, then the next milestone, in
  Geist Mono 10px `faint` with 6px gaps. The bar is 62% of the row's text column, 4px tall, rounded, on `rule`, filled
  with `cell-green` to `(streak − last) / (next − last)`. On a done wash the bar's ground and numbers are the wash ink at
  16% and 60%, and Minimum rows fill with `yellow-ink`. The fill animates its width over 600ms
  (`cubic-bezier(0.3, 0.7, 0.2, 1)`, starting at 200ms) when the value changes. The track is `aria-hidden`; a separate
  `sr-only` line reads "Next milestone 15, 3 to go".
- Rows grow by about 10px. Week, Month, Progress and the cell picker are unchanged.

**The streak shown right after a mark.** The streaks query refreshes only after the server sync, so the row would show
the old count until then (and all day offline). Today therefore shows a predicted streak: after a Today tap from an
unmarked cell, `streak + 1` (or 1 when a Minimum restarts the streak) is kept in memory against `habitId:periodStart`,
with the streak it was based on. While the row is done and the server still reports that base streak, the row shows the
prediction; once the server's value changes, the server wins. An un-marked row ignores it. The streak line, track and
earned seal all read it. It uses the same trust check as the milestone prediction: if the streak isn't trusted, no
prediction is stored.

**After a milestone tap**, the row in Done shows its new small seal landing (480ms, scale 2.3 and −22° to rest at −8°),
delayed by the tier's hold so it lands as the slip starts to peel; until then the right end is empty. Its track refills
from empty in the new range (600ms, starting at 200ms).

## Accessibility

- A polite live region in `TodayPage` announces milestones only: "Read 20 pages, 7 days unbroken." (`streakText` wording).
- With reduced motion there is no slip, no slide, no confetti and no track animation. On a milestone the row's earned
  seal changes without the landing, and the live region announces it.

## Structure

- `milestone.ts`: `milestoneFor`, `lastMilestone`, `nextMilestone`, and `predictStreak({ cellState, color, streak, yellowResets, trusted })`,
  which returns the streak right after the tap, or `null` when it can't be known. `HabitCard` then derives the tier with `milestoneFor`.
- `HabitCard`: on a Today tap, calls `onMarked({ habitId, name, color, rect, streak, streakLine, unit, milestone })` with the article's
  `getBoundingClientRect()` taken before the save.
- `TearSlips.tsx` (new): an overlay owned by `TodayPage`, positioned inside the habit list's `relative` wrapper (not fixed to the screen). It renders one slip per tap, placed from its rect relative to that wrapper, and
  removes each slip when its peel ends (with a timeout backstop of hold + 520ms + 300ms). `Seal.tsx` (new) is the SVG seal in two variants: `slip` (with the ring text)
  and `row` (number only). `StreakTrack.tsx` (new) is the progress track.
- `predictedStreak.ts` (new): the in-memory map of predicted streaks with `usePredictedStreak(habitId, periodStart, server, done)`.
- `TodayPage`: keeps the slips state, runs the one-shot FLIP after the tap's render (`useLayoutEffect` with the row
  rects recorded before the change), and owns the live region.
- CSS in `index.css`: `slip`, `slip-peel`, `seal-land`, and a reduced-motion override.
- `DESIGN.md`: the "Done row" section describes the slip, the seals, the track, and the dropped stamp label.

## Tests

- `milestone.test.ts`: tiers (2 → null, 3, 7, 15, 30, 45 → null, 60 and 90 → 30), and each skip rule in
  `predictStreak`.
- `TodayPage` tests: a Target tap on an unmarked row with streak 6 renders a slip with a 7 seal and announces it;
  streak 5 renders a slip with no seal; a Minimum at the yellow limit shows no seal; marking from the picker renders no
  slip; with reduced motion there is no slip and the row's seal shows the new milestone.
- `HabitCard` behaviour is tested in `TodayPage.test.tsx`: streak 9 shows a 7 seal and a 7 → 15 track; streak 2 shows no seal and 0 → 3; a done row has no
  visible TARGET label but keeps it for screen readers; after a Target tap with streak 14 the row shows 15 before the
  streaks query refreshes.
- `milestone.test.ts` also covers `lastMilestone` and `nextMilestone` (0 → 0/3, 7 → 7/15, 29 → 15/30, 30 → 30/60).

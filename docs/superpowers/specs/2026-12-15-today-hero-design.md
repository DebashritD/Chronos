# Today hero carousel

## Goal

Today's summary (a 21px headline and a muted line) is styled like a habit row and gets lost. Replace it with a compact
hero: a row of swipeable panels that advance on their own. One panel covers how the day is going; the others push the
user to keep streaks going, restart a broken one, and finish today's tasks.

Mockup: `.superpowers/mockups/today-hero-carousel.html` (gitignored), compact washed-paper version.

## Panels

Each panel is 96px tall, `rounded-[10px]`, with padding `11px 14px 10px`. Contents:

- A kicker: 9.5px, semibold, tracking `0.18em`, uppercase.
- A headline: display face, 17px, line height 1.25, semibold, one line, ellipsis.
- A line: 13px, one line, ellipsis.
- A footer graphic along the bottom.
- A 58px badge on the right, vertically centred. Text stops at 74% of the width so it never runs under the badge.

A panel appears only when it has something to say. They always come in this order:

| # | Panel    | Shown when                                    | Ground                               |
|---|----------|-----------------------------------------------|--------------------------------------|
| 1 | Comeback | a habit qualifies (below)                     | `bg-wash-yellow`                     |
| 2 | Streak   | at least one habit is due today and a rule matches | `bg-wash-green`                 |
| 3 | Today    | at least one habit is due today               | `bg-paper`, `border border-rule-2`   |
| 4 | Tasks    | at least one task is open or done today       | `bg-paper`, `border border-rule-2`   |

"Due today" means `todayItems(data)` is non-empty, i.e. the same condition under which the habit list renders.
Comeback and Streak show only when a habit is due today, and so does Today. If no habit is due (no habits, or every
habit is upcoming), the hero shows the Tasks panel alone, or nothing at all.

### Comeback

**Which habit:** among today's items whose cell is `PENDING`, those whose streak has `current === 0` and `best >= 3`.
If more than one qualifies, take the highest `best`. Ties go to the earlier one in item order.

**Text:**
- Kicker "Comeback", in `wash-yellow-ink`.
- Headline "Start {name} again".
- Line "Best was {best} {unit}. Mark it to restart."
  - Example: "Best was 21 days. Mark it to restart."
  - `{unit}` is "day(s)" for daily habits, "week(s)" for weekly ones and "in a row" for every-N-days ones, so an
    every-N-days habit reads "Best was 4 in a row."

**Footer:** the habit's last up to 5 closed cells from this week's `cells`, oldest first, followed by one dashed dot for
today.
- A closed cell is one before `current.periodStart` with state `GREEN`, `YELLOW`, `RED` or `GREY`.
- Dot fills: GREEN → `bg-cell-green`, YELLOW → `bg-cell-yellow`, RED → `bg-cell-red`, GREY → `bg-rule-2`.
- Today's dot has a 1.5px dashed `wash-yellow-ink` border.
- Dots are 10px, 4px apart, followed by a mono "today" label.
- With no closed cells this week, the footer shows only today's dot and the label.

**Badge:** a dashed circle in `wash-yellow-ink`, 2.5px, showing a display-face "1" and a mono "DAY" (or "WEEK" for
weekly habits, "TIME" for every-N-days ones).

**Once the habit is marked**, its cell leaves `PENDING` and the panel goes away.

The panel can't tell yesterday's slip from a long lapse, so a habit that keeps going red stays here. That is intended:
it keeps showing the way back.

### Streak

The panel follows the first rule that matches. Candidates are today's `PENDING` items, excluding the Comeback habit.
`s` is the habit's `current` streak.

1. **Seal today**: a candidate where `milestoneFor(s + 1) !== null`.
   - Pick the one with the highest tier, then the highest `s`.
   - Headline "{name}: {s + 1} seal today".
   - Line "{streakText(s)}. {last}". `{last}` is "Target keeps it." when a Minimum would reset the streak
     (`atYellowLimit(streak)`), else "Minimum counts."
2. **Keep going**: the candidate with the highest `s >= 1`.
   - Headline "Keep {name} going".
   - Line "{streakText(s)}. {next − s} to its {next} seal.", where `next = nextMilestone(s)`.
3. **All safe**: no item is `PENDING`, and at least one of today's habits has a shown streak ≥ 1.
   - Shown streak: `shownStreak(habitId, periodStart, server current, done)`, so it includes today's prediction.
   - Headline "Every streak safe today".
   - Line "Longest: {name}, {streakText(s)}." for the longest shown streak.
4. **First seal**: there are candidates (all at `s === 0`, since rule 2 didn't match).
   - Headline "3 days earns a seal".
   - Line "Start {name} today." with the first candidate.

Otherwise (all marked and no streaks) the panel isn't shown.

**Footer:** the existing `StreakTrack` range `lastMilestone(s)` → `nextMilestone(s)`.
- Uses `s` for rules 1, 2 and 4.
- Uses the longest shown streak for rule 3.
- Inks are `wash-green-ink`.

**Badge:** a 58px double-ring seal in `cell-green`, rotated −10°, the same art as the row `Seal`, sized up.
- Rules 1, 2 and 4 show the milestone being worked toward: `s + 1` for rule 1, `nextMilestone(s)` for rules 2 and 4.
- Rule 3 shows the longest shown streak's `lastMilestone`, or the streak itself if it is below 3.

Kicker "Streak" in `wash-green-ink`. The line is `wash-green-ink` at 80%.

### Today

Reuses `todaySummary(items, now, streakOf)` as it is.
- Kicker "Today" in `text-accent`.
- Headline: `summary.headline`, in `text-cell-green` when `tone === 'green'`.
- Line: `summary.line`.

**Footer:** one 5px segment per item, 3px apart, at most 150px wide.
- GREEN → `bg-cell-green`, YELLOW → `bg-cell-yellow`, RED → `bg-cell-red`, otherwise `bg-paper-2`.
- The bar is `role="img"` with `aria-label={summary.label}`, so it is no longer an `sr-only` span.

**Badge:** a 58px ring.
- The track is `paper-2`.
- Arcs run clockwise from 12 o'clock in order: green, yellow, red, each sized as its share of the total.
- The centre shows "{marked}/{total}" in the display face.

### Tasks

Data comes from `useTasks()` and `splitTasks(tasks, useTaskToday())` (`open`, `done`). Shown when
`open.length + done.length > 0`.

- Kicker "Tasks" in `text-accent`.
- Headline:
  - "{open.length} left today" when tasks are open;
  - "All {done.length} done" when none are.
- Line:
  - If any open task was scheduled before today, name the oldest: "{text} has waited {n} days", where
    `n = days(today − scheduledOn)`. Use "1 day" when n is 1.
  - Otherwise, if tasks are open, "Next: {open[0].text}".
  - If none are open: "Nothing left on the list."

**Footer:** one round dot per task, at most 8, done first and then open.
- Done dots: 11px, `bg-cell-green`.
- Open dots: 11px, 1.5px `border-ring`, matching the round checkbox on the Tasks page.
- Then a mono "Tasks →".

**Badge:** the same 58px ring as Today, with a single green arc for `done / (open + done)` and "{done}/{open + done}" in
the centre.

The whole panel is a `Link` to `/tasks`. It replaces `TasksLine`, which is deleted.

## Carousel behaviour

- **Layout:**
  - A horizontal scroll-snap track (`snap-x snap-mandatory`, hidden scrollbar). Each panel is `flex: 0 0 100%`, 10px
    apart.
  - On phones it bleeds to the pane edges like done rows: `-mx-5`, with track padding `px-5` and `scroll-px-5`.
  - From `md`, it sits inside the column (`md:mx-0`, `md:px-0`).
  - Placed where `TodaySummary` and `TasksLine` were: after `SyncStatus`, margin `mt-3.5 mb-1.5`.
- **Dots:**
  - One button per panel, centred 7px below the track; hidden when there is only one panel.
  - Inactive dots are 6×6 `bg-rule-2`. The active one widens to 26px, and an `ink` fill grows across it over the
    dwell time.
- **Auto-advance:**
  - Every 6 s, looping from the last panel back to the first with a smooth scroll.
  - It pauses for 12 s after a swipe or a dot tap.
  - It also pauses while the pointer is over the hero or focus is inside it, and while the document is hidden.
  - It never runs with one panel or under `prefers-reduced-motion`. With reduced motion, dot taps jump without smooth
    scrolling.
- **Which panel is active:**
  - The active index follows the scroll position, `round(scrollLeft / (panelWidth + gap))`.
  - When the set of panels changes (e.g. Comeback disappears after a mark), keep the same panel active by key if it's
    still there, else go to index 0.
- **Countdown:** stays in the header, unchanged.

## Accessibility

- The hero is a `section` with `aria-roledescription="carousel"` and `aria-label="Today at a glance"`.
- Each panel is `role="group"`, `aria-roledescription="slide"`, `aria-label="{i} of {n}: {Kicker}"`.
- The track is `aria-live="off"`: auto-advance never moves focus or announces anything. Every panel stays in the DOM
  and readable in order.
- Dots are `button`s labelled "Show {Kicker}", with `aria-current="true"` on the active one, and have 44px tap targets
  via padding.
- Badges and footers are `aria-hidden`, except the Today segment bar (labelled, above). The Tasks link's accessible name
  is its headline + line.
- The existing `sr-only` countdown and day stay as they are.

## Dark theme

Only existing tokens are used. `wash-*`, `paper`, `rule-2`, `ring`, `cell-*` and `accent` already have dark values, so no
new tokens are needed. Check contrast of `wash-yellow-ink` on `wash-yellow` and `wash-green-ink` on `wash-green` in
both themes: they are the done-row pairs, already ≥ 4.5:1.

## Code shape

`features/today/hero/`:
- `heroPanels.ts`: pure functions that build the panel data.
  - `comebackPanel(items, streakFor)`
  - `streakPanel(items, streakFor, shown)`
  - `tasksPanel(tasks, today)`
  - Each returns a typed panel object or `null`.
  - The Today panel is built from `Summary` directly.
- `TodayHero.tsx`: the carousel (track, dots, timer, pause logic) and the four panel views.
  - It gets the panel list in order and renders nothing when the list is empty.
- `HeroRing.tsx`: the shared 58px ring, taking `arcs: {color, value}[]`, `total` and `label`.

`TodayPage` builds the panel list and renders `<TodayHero>`. `TodaySummaryView.tsx` and `TasksLine` are removed.
`todaySummary.ts` stays.

## Testing

- `heroPanels.test.ts`:
  - each Streak rule and its order;
  - excluding the Comeback habit from Streak;
  - "Target keeps it." at the yellow limit;
  - the units for weekly and every-N-days habits;
  - Comeback picking the highest best, the dots from closed cells, and no panel once marked;
  - Tasks: the headline and line variants, including the oldest carried-over task, singular "day", all done, and
    hidden when nothing is open or done.
- `TodayHero` tests (Vitest + Testing Library):
  - panel order and hiding;
  - the dots' labels and `aria-current`;
  - auto-advance with fake timers, the 12 s pause after a dot tap, no timer under reduced motion or with one panel;
  - the Tasks panel linking to `/tasks`.
- Update `TodayPage.test.tsx` where it relied on the old summary heading or "tasks left today".

## Docs

DESIGN.md: replace the Today summary entry with a "Today hero" component entry (sizes, panels, timing). Drop the
"N tasks left today" line.

## Out of scope

- Week, Best and Coming-up panels.
- Swiping to dismiss a panel.
- Remembering the last viewed panel across reloads.

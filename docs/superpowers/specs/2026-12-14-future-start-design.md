# Future start dates

Habits can be created with a start date after today. Until it arrives, the habit is listed as upcoming rather than due.

## Rule

A habit is **upcoming** while its first period has not begun: `periodContaining(habit, today) === null`
(`web/src/features/today/localTodayWeek.ts`, mirroring the server's `HabitSchedule.periodContaining`). A weekly habit's
first period starts on the Monday of its start week, so a weekly habit starting later this week is already current.
"Today" is the device's date in the user's timezone (`useToday`).

## API

- `HabitService.create` no longer rejects a `startDate` after the user's today. No other server change: before the
  first period the habit has no `current`, its week cells are `NOT_DUE`, and streaks don't count it.
- "Change schedule" (successor habits) still starts today.

## Web

- **Habits list and edit sheet:** the schedule line reads "starts Mon 21 Dec" (`formatDay`) instead of "since 21 Dec"
  while the habit is upcoming.
- **Today:** a "Starting soon" section after Done, only when some active habit is upcoming. It is derived on the device
  from the saved habits list, so it works offline.
  - Heading: the Done heading's style (11px, 600, 0.22em, uppercase, muted), with the same 24px above and 10px below.
  - One ruled row per habit, soonest first: the name in display 17px ink, and on the right the start in mono 12px muted:
    "tomorrow", or `formatDay` ("Mon 21 Dec"). Rows are not interactive.
  - When every habit is upcoming, Today shows the header and this section only: no summary, no empty state, no Speak button.
- Badge count, Week and Month are unchanged (an upcoming habit has no current period).

## Tests

- API: creating a habit with a future start date succeeds and the week shows it with no current period.
- `TodayPage`: the section lists upcoming habits with "tomorrow"/date text; all-upcoming hides the summary.
- `HabitsPage`: "starts" wording for an upcoming habit.

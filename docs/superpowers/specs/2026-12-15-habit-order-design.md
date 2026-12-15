# Habit order

**Status:** Draft, 2026-12-15

## Goal

Let people choose the order of their habits. Today, Week, Month and Streaks all follow that one order. It can only be changed on the Habits page.

## Behaviour

- On the Habits page, every row in the **Current** list (active and paused habits) gets two icon buttons, **Move up** and **Move down**. They sit one above the other on the right, below the Archive button, so a phone row keeps its full width for the name.
  - Move up is disabled on the first row, and Move down on the last.
  - Archived rows don't get these buttons.
- Each tap swaps the habit with the row next to it in the Current list. The Habits page list updates straight away (optimistic update). Today, Week, Month and Streaks update once the server confirms the move.
- Every view lists habits in this order:
  - Today: open habits come first in this order, then done habits in this order. Done habits still drop to the bottom.
  - The Week grid, the Month habit list, the Streaks list, and the hero's panel choices where several habits tie.
- A new habit goes to the bottom.
- An unarchived habit returns to the place it held before it was archived, relative to the others.
- Existing users see no change until their first move, because the order falls back to creation order.
- A rescheduled habit takes over the old habit's position (`insertSuccessor` copies it), so it stays in the same place.

## Data

- Migration `V8__habit_position.sql` adds `ALTER TABLE habit ADD COLUMN position INTEGER;` (nullable).
- `HabitRepository.findByProfile` sorts by `ORDER BY position NULLS LAST, id`. Every server view (the habits list, Today, Week, Month and Streaks through `StatsService`) reads habits through this, so no other query changes.

## API

`POST /api/habits/{id}/move` with body `{"direction": "UP" | "DOWN"}`.

It runs in one transaction:

1. Load all habits in the habit's profile, in the current order.
2. If any `position` is null, renumber them all `1..n` in that order.
3. Among the profile's current habits (`ACTIVE` and `PAUSED`), find the neighbour in the given direction and swap the two positions. Archived habits keep their positions but are skipped as neighbours.
4. Return `204`.

Errors:
- 404 if the habit isn't the caller's (`requireOwned`).
- 409 `INVALID_STATE` if the habit is archived, the same as other invalid lifecycle actions.
- At the top or bottom, the move does nothing and still returns 204, so double taps are harmless.

## Web

- In `features/habits/api.ts`, add `useMoveHabit()`, a `useMutation` with these settings:
  - `scope: { id: 'habit-order' }`, so quick taps are sent one at a time, in order.
  - `onMutate` swaps the habit with its neighbour in the cached `['habits', profile, 'current']` list.
  - `onSettled` refreshes `['habits']` and `['stats']`, which is what the existing `useInvalidateHabits` does.
  - `onError` puts the cached list back and shows the page's existing error line.
- In `HabitsPage.tsx`, add the buttons to the `row()` of Current habits:
  - `ChevronUp` / `ChevronDown` (lucide, size 20, strokeWidth 1.6) in the existing `IconButton`, stacked under the Archive button on the right.
  - Labels "Move {name} up" / "Move {name} down".
  - Disabled at the ends.
- Offline: the move waits like the other Habits page actions (TanStack pauses it), and the optimistic swap shows straight away. It isn't added to the mark/task sync queue.

## Testing

- API, in `HabitIntegrationTest`:
  - Before any move, the list is in creation order.
  - Moving down swaps two habits; `GET /api/habits` and the week stats come back in the new order.
  - A move skips an archived neighbour.
  - Moves at the top or bottom don't change anything.
  - An archived habit gives 409.
  - Someone else's habit gives 404.
- Web:
  - `HabitsPage.test.tsx`: the buttons are present on Current rows and not on archived rows; they are disabled at the ends; tapping Move down calls the endpoint and the list reorders.

## Out of scope

- Dragging.
- Reordering from Today or the progress views.
- Hiding a habit from some views.
- A separate order per view.

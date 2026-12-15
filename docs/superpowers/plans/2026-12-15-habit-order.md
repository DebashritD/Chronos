# Habit order Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** People can move habits up and down on the Habits page, and every view follows that order.

**Architecture:**
- A nullable `habit.position` column.
- One repository sort, `position NULLS LAST, id`, which every view reads through.
- A server endpoint that swaps a habit with its neighbour.
- The web app has ↑/↓ buttons with an optimistic swap of the cached list.

**Tech Stack:** Spring Boot, JdbcClient, Flyway, Postgres, React 19, TanStack Query v5, Vitest.

## Global Constraints

- Only the Habits page can reorder habits, and only Current (active or paused) habits.
- Endpoint: `POST /api/habits/{id}/move` with body `{"direction":"UP"|"DOWN"}`. It returns 204; 409 `INVALID_STATE` for an archived habit; 404 for someone else's habit.
- Labels "Move {name} up" / "Move {name} down". Move up is disabled on the first row and Move down on the last.

---

### Task 1: API ordering and the move endpoint

**Files:**
- Create: `api/src/main/resources/db/migration/V8__habit_position.sql`
- Create: `api/src/main/java/com/chronos/habit/MoveHabitRequest.java`
- Modify: `HabitRepository.java` (`findByProfile` order; add `renumber`, `currentIdsInOrder`, `swapPositions`; `insertSuccessor` copies `position`)
- Modify: `HabitService.java` (add `move`), `HabitController.java` (add the endpoint)
- Test: `api/src/test/java/com/chronos/habit/HabitIntegrationTest.java`

- [ ] Write failing tests:
  - a move reorders `GET /api/habits` and `/api/stats/week`;
  - a move skips an archived neighbour;
  - moves at the top or bottom do nothing;
  - an archived habit gives 409;
  - someone else's habit gives 404;
  - a rescheduled habit keeps its place.
- [ ] Run `./mvnw -q test -Dtest=HabitIntegrationTest` and expect failures.
- [ ] Implement the migration, repository, service and controller.
- [ ] Run the tests again and expect them to pass. Then run the full `./mvnw -q test`.
- [ ] Commit.

### Task 2: Web ↑/↓ buttons

**Files:**
- Modify: `web/src/features/habits/api.ts` (add `useMoveHabit`)
- Modify: `web/src/features/habits/HabitsPage.tsx` (the arrow column for Current rows)
- Modify: `DESIGN.md` (add a line about the Habits page)
- Test: `web/src/features/habits/HabitsPage.test.tsx`

- [ ] Write failing tests:
  - Current rows have the arrows, and archived rows don't;
  - the arrows are disabled at the ends;
  - Move down on Read sends `POST /api/habits/1/move {"direction":"DOWN"}`, and Run is then listed first.
- [ ] Run `npx vitest run src/features/habits` and expect failures.
- [ ] Implement `useMoveHabit`:
  - `scope: { id: 'habit-order' }`;
  - `onMutate` swaps the item in `['habits', profile, 'current']` and keeps the previous list;
  - `onError` restores the previous list;
  - `onSettled` invalidates `['habits']` and `['stats']`.
- [ ] Add the arrow column to the page.
- [ ] Run the vitest checks above, then tsc (`npx tsc -b --noEmit`) and lint (`npm run -s lint`).
- [ ] Commit.

# Future Start Dates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let habits be created with a start date after today, and show them as upcoming until they begin.

**Architecture:** The server drops its "not in the future" check; everything downstream already treats a habit before its
first period as having no current period. The web derives "upcoming" on the device from the saved habits list using the
existing `periodContaining`, shows "starts …" on Habits, and adds a "Starting soon" section to Today.

**Tech Stack:** Spring Boot (Java 21, MockMvc integration tests), React + TanStack Query + Tailwind v4, Vitest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-14-future-start-design.md`

## Global Constraints

- Upcoming ⇔ `habit.status === 'ACTIVE' && periodContaining(habit, today) === null`.
- "today" is `useToday()` from `web/src/features/stats/localToday.ts` (device date in the user's timezone).
- Start text: `"tomorrow"` when the start date is today + 1, otherwise `formatDay(startDate)` ("Mon 21 Dec").
- "Starting soon" heading copies the Done heading classes: `mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase`.
- Commits are signed via Secretive; make one commit at the end (the user approves one prompt).

---

### Task 1: API accepts a future start date

**Files:**
- Modify: `api/src/main/java/com/chronos/habit/HabitService.java:49-52`
- Test: `api/src/test/java/com/chronos/habit/HabitIntegrationTest.java`

- [ ] **Step 1: Write the failing test.** In `rejectsInvalidHabits`, delete the block posting `"startDate": "2026-11-19"`. Add:

```java
    @Test
    void createsAHabitStartingInTheFuture() throws Exception {
        mvc.perform(create("""
                        {"name": "Yoga", "minText": "a", "targetText": "b", "frequency": "DAILY", "startDate": "2026-11-21"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startDate").value("2026-11-21"));
        mvc.perform(get("/api/stats/week").with(as(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.habits[0].name").value("Yoga"))
                .andExpect(jsonPath("$.habits[0].current").doesNotExist());
    }
```

- [ ] **Step 2: Run, expect FAIL (400).** `cd api && ./gradlew test --tests 'com.chronos.habit.HabitIntegrationTest' -q`
- [ ] **Step 3: Implement.** Replace lines 49–52 with:

```java
        LocalDate startDate = request.startDate() == null ? userService.today(userId) : request.startDate();
```

(remove the now-unused `today` local if nothing else uses it).
- [ ] **Step 4: Run, expect PASS.** Same command, plus `./gradlew test -q` for the whole API.

### Task 2: Upcoming helper and "starts" wording on Habits

**Files:**
- Create: `web/src/features/habits/upcoming.ts`, `web/src/features/habits/upcoming.test.ts`
- Modify: `web/src/features/habits/HabitsPage.tsx` (schedule line), `web/src/features/habits/HabitForm.tsx` (edit sheet schedule line)
- Test: `web/src/features/habits/HabitsPage.test.tsx`

**Interfaces — Produces:**
- `isUpcoming(habit: Habit, today: string): boolean`
- `upcomingHabits(habits: Habit[] | undefined, today: string): Habit[]` (sorted by `startDate`)
- `startText(startDate: string, today: string): string`
- `sinceText(habit: Habit, today: string): string` → `"starts Mon 21 Dec"` or `"since 21 Nov"`

- [ ] **Step 1: Failing unit test** `upcoming.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import type { Habit } from '../../api/types'
import { isUpcoming, sinceText, startText, upcomingHabits } from './upcoming'

const habit = (id: number, over: Partial<Habit>): Habit => ({ id, name: `H${id}`, minText: 'a', targetText: 'b',
  frequency: 'DAILY', startDate: '2026-11-01', status: 'ACTIVE', yellowCap: true, ...over })

describe('upcoming', () => {
  it('is upcoming only while active and before the first period', () => {
    expect(isUpcoming(habit(1, { startDate: '2026-11-19' }), '2026-11-18')).toBe(true)
    expect(isUpcoming(habit(1, { startDate: '2026-11-18' }), '2026-11-18')).toBe(false)
    expect(isUpcoming(habit(1, { startDate: '2026-11-19', status: 'PAUSED' }), '2026-11-18')).toBe(false)
    // Weekly: the first period is the Monday of the start week, so Fri 20 Nov's week has begun on Wed 18 Nov.
    expect(isUpcoming(habit(1, { frequency: 'WEEKLY', startDate: '2026-11-20' }), '2026-11-18')).toBe(false)
  })

  it('lists upcoming habits soonest first', () => {
    const list = [habit(1, { startDate: '2026-11-25' }), habit(2, {}), habit(3, { startDate: '2026-11-19' })]
    expect(upcomingHabits(list, '2026-11-18').map((h) => h.id)).toEqual([3, 1])
    expect(upcomingHabits(undefined, '2026-11-18')).toEqual([])
  })

  it('words the start', () => {
    expect(startText('2026-11-19', '2026-11-18')).toBe('tomorrow')
    expect(startText('2026-11-23', '2026-11-18')).toBe('Mon 23 Nov')
    expect(sinceText(habit(1, { startDate: '2026-11-23' }), '2026-11-18')).toBe('starts Mon 23 Nov')
    expect(sinceText(habit(1, {}), '2026-11-18')).toBe('since 1 Nov')
  })
})
```

- [ ] **Step 2: Run, expect FAIL (module missing).** `cd web && npx vitest run src/features/habits/upcoming.test.ts`
- [ ] **Step 3: Implement** `upcoming.ts`:

```ts
import type { Habit } from '../../api/types'
import { addDays, formatDay, formatDayMonth } from '../../lib/dates'
import { periodContaining } from '../today/localTodayWeek'

/** An active habit whose first period hasn't begun (the server gives it no current period yet). */
export function isUpcoming(habit: Habit, today: string): boolean {
  return habit.status === 'ACTIVE' && periodContaining(habit, today) === null
}

export function upcomingHabits(habits: Habit[] | undefined, today: string): Habit[] {
  return (habits ?? []).filter((habit) => isUpcoming(habit, today)).sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/** "tomorrow" or "Mon 21 Dec". */
export function startText(startDate: string, today: string): string {
  return startDate === addDays(today, 1) ? 'tomorrow' : formatDay(startDate)
}

/** The schedule line's date part: "starts Mon 21 Dec" while upcoming, else "since 21 Nov". */
export function sinceText(habit: Habit, today: string): string {
  return isUpcoming(habit, today) ? `starts ${formatDay(habit.startDate)}` : `since ${formatDayMonth(habit.startDate)}`
}
```

- [ ] **Step 4: Use it.** In `HabitsPage.tsx` and `HabitForm.tsx`, replace `since {formatDayMonth(habit.startDate)}` with `{sinceText(habit, today)}`, where `const today = useToday()` (import from `../stats/localToday`) is called at the component top level. Drop `formatDayMonth` imports that become unused.
- [ ] **Step 5: Page test** in `HabitsPage.test.tsx`:

```ts
  it('says when an upcoming habit starts', async () => {
    const yoga: Habit = { ...read, id: 9, name: 'Yoga', startDate: '2099-01-05' }
    api((r) => (r.method === 'GET' && r.url === '/api/habits' ? jsonResponse([yoga]) : undefined))
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    const row = await screen.findByRole('listitem', { name: 'Yoga' })
    expect(within(row).getByText(/daily · starts Mon 5 Jan/)).toBeInTheDocument()
  })
```

- [ ] **Step 6: Run, expect PASS.** `npx vitest run src/features/habits`

### Task 3: "Starting soon" on Today

**Files:**
- Create: `web/src/features/today/UpcomingList.tsx`
- Modify: `web/src/features/today/TodayPage.tsx`
- Test: `web/src/features/today/TodayPage.test.tsx`

**Interfaces — Consumes:** `upcomingHabits`, `startText` (Task 2); `useToday` (stats/localToday).

- [ ] **Step 1: Failing tests** in `TodayPage.test.tsx` (system time is 18 Nov 06:30Z):

```ts
  it('lists habits starting soon after the rest', async () => {
    const habits: Habit[] = [
      { id: 7, name: 'Yoga', minText: '1 pose', targetText: '20 min', frequency: 'DAILY', startDate: '2026-11-20',
        status: 'ACTIVE', yellowCap: true },
      { id: 9, name: 'Climb', minText: 'a', targetText: 'b', frequency: 'DAILY', startDate: '2026-11-19',
        status: 'ACTIVE', yellowCap: true },
    ]
    api((r) => (r.url === '/api/habits' ? jsonResponse(habits) : undefined))
    renderWithProviders(<TodayPage />)

    const soon = await screen.findByRole('region', { name: 'Starting soon' })
    expect(within(soon).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Climbtomorrow', 'YogaFri 20 Nov'])
  })

  it('shows only the starting-soon list when every habit is upcoming', async () => {
    const yoga: Habit = { id: 7, name: 'Yoga', minText: '1 pose', targetText: '20 min', frequency: 'DAILY',
      startDate: '2026-11-20', status: 'ACTIVE', yellowCap: true }
    api((r) => (r.url === '/api/habits' ? jsonResponse([yoga]) : undefined), { ...week, habits: [week.habits[6]] })
    renderWithProviders(<TodayPage />)

    expect(await screen.findByRole('region', { name: 'Starting soon' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Create your first habit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /marked/ })).not.toBeInTheDocument()
  })
```

(`week.habits[6]` is Yoga with `current: null`. Climb (id 9) isn't in the week; the list is from habits.)

- [ ] **Step 2: Run, expect FAIL.** `npx vitest run src/features/today/TodayPage.test.tsx`
- [ ] **Step 3: Component** `UpcomingList.tsx`:

```tsx
import type { Habit } from '../../api/types'
import { startText } from '../habits/upcoming'

/** Habits whose first period is still ahead: name and when it starts. Nothing to mark yet, so rows aren't buttons. */
export function UpcomingList({ habits, today }: { habits: Habit[]; today: string }) {
  if (habits.length === 0) return null
  return (
    <section aria-labelledby="starting-soon">
      <h2 id="starting-soon" className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">Starting soon</h2>
      <ul>
        {habits.map((habit) => (
          <li key={habit.id} className="flex items-baseline justify-between gap-4 border-b border-rule py-2.5 last:border-b-0">
            <span className="min-w-0 font-display text-[17px] leading-tight break-words text-ink">{habit.name}</span>
            <span className="flex-none font-mono text-[12px] text-muted">{startText(habit.startDate, today)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

- [ ] **Step 4: Wire into `TodayPage.tsx`.** After `const items = todayItems(data)`:

```tsx
  const upcoming = upcomingHabits(habits.data, data.today)
  const allUpcoming = upcoming.length > 0 && upcoming.length === (habits.data ?? []).length
```

Change the body condition from `data.habits.length === 0 ? <EmptyState…/> : <>summary + list</>` to:

```tsx
        {allUpcoming ? null : data.habits.length === 0 ? (/* EmptyState unchanged */) : (<>{/* summary + list unchanged */}</>)}
        <UpcomingList habits={upcoming} today={data.today} />
        {data.habits.length > 0 && !allUpcoming && <SpeakButton />}
```

- [ ] **Step 5: Run, expect PASS**, then the whole web suite, typecheck and lint: `npx vitest run && npx tsc -b --noEmit && npm run lint`

### Task 4: Docs, visual check, commit

- [ ] **Step 1:** DESIGN.md: add a "Starting soon" paragraph under Today's components describing the section (copy the spec's Today bullet).
- [ ] **Step 2:** Visual check at 390×844: sign up, create one habit due today (mark it Target) and one starting tomorrow (Start date field), screenshot Today and confirm the Done gap and the Starting soon section.
- [ ] **Step 3: Commit** spec, plan, code and docs together:

```bash
git add docs/superpowers/specs/2026-12-14-future-start-design.md docs/superpowers/plans/2026-12-14-future-start.md api web/src DESIGN.md
git commit -m "Allow habits to start in the future; list them under Starting soon on Today"
git push
```

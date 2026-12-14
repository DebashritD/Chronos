# Mark Celebration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On Today, a Target/Minimum tap leaves a tear-off slip that gets the stamp (or a milestone seal at 3, 7, 15, 30, 60…) and peels away, while every row shows its last earned seal and a progress track to the next milestone.

**Architecture:** Pure milestone rules (`milestone.ts`) and a tiny in-memory store of predicted streaks (`predictedStreak.ts`) feed `HabitCard`, which renders the row seal and track and reports each Today tap to `TodayPage`. `TodayPage` owns a `TearSlips` overlay (absolute, over the habit list), a one-shot FLIP of the rows, and a polite live region. All motion is CSS keyframes in `index.css`; reduced motion renders no slip.

**Tech Stack:** React 19, TypeScript, TanStack Query v5, Tailwind v4, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-14-mark-celebration-design.md` (read it first).

## Global Constraints

- Work on `main` in `/Users/debashrit.das/Playspace/Chronos`. Commits are signed via Secretive and block until the user approves on their device; that is expected. End every commit message with `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`. Do not push.
- Never commit `PRODUCT.md` or `.impeccable/config.json` (both untracked on purpose).
- Run checks from `web/`: `npx vitest run <files>`, `npx tsc -b`, `npm run lint`. The lint baseline is exactly 2 warnings (`only-export-components` in `SyncStatus.tsx` and `AccountPage.tsx`); do not add any.
- Don't reassign module-level variables from React components (oxlint `react(globals)`); module state lives in plain `.ts` modules behind functions.
- Milestones: 3, 7, 15, 30, then every multiple of 30. Seal holds: 3 → 1300ms, 7 → 1600ms, 15 → 1900ms, 30 → 2400ms; plain slip hold 460ms; peel 520ms.
- Stamp easing: `cubic-bezier(0.2, 0.9, 0.3, 1.25)`. Slide easing: `cubic-bezier(0.3, 0.7, 0.2, 1)`.
- Seals are `cell-green` everywhere except a Minimum slip's seal, which is `yellow-ink`.
- Confetti colours never include red: `cell-green`, `wash-green`, `cell-yellow`, `wash-yellow`, `binding`, `paper-2`.
- jsdom has no `Element.animate` and fires no `animationend`; guard `el.animate?.(…)` and always back animation-driven removal with a timeout.
- Vite dev server for visual checks: `npx vite --port 5191 --strictPort` (port 5173 belongs to another project). Playwright scripts must run from inside `web/`.

---

### Task 1: Milestone rules

**Files:**
- Create: `web/src/features/today/milestone.ts`
- Test: `web/src/features/today/milestone.test.ts`

**Interfaces:**
- Produces:
  - `type MilestoneTier = 3 | 7 | 15 | 30`
  - `milestoneFor(streak: number): MilestoneTier | null`
  - `lastMilestone(streak: number): number`
  - `nextMilestone(streak: number): number`
  - `predictStreak(p: { cellState: CellState; color: Color; streak: number | undefined; yellowResets: boolean; trusted: boolean }): number | null`
  - `SEAL_HOLD: Record<MilestoneTier, number>`, `PLAIN_HOLD = 460`, `PEEL_MS = 520`

- [ ] **Step 1: Write the failing test**

```ts
// web/src/features/today/milestone.test.ts
import { describe, expect, it } from 'vitest'
import { lastMilestone, milestoneFor, nextMilestone, predictStreak } from './milestone'

describe('milestones', () => {
  it('celebrates 3, 7, 15, 30 and every 30 after', () => {
    expect([2, 3, 4, 7, 15, 29, 30, 45, 60, 90].map(milestoneFor)).toEqual([null, 3, null, 7, 15, null, 30, null, 30, 30])
  })

  it('knows the milestone behind and ahead of a streak', () => {
    expect([0, 2, 3, 7, 14, 29, 30, 34, 60].map(lastMilestone)).toEqual([0, 0, 3, 7, 7, 15, 30, 30, 60])
    expect([0, 2, 3, 7, 14, 29, 30, 34, 60].map(nextMilestone)).toEqual([3, 3, 7, 15, 15, 30, 60, 60, 90])
  })
})

describe('predictStreak', () => {
  const base = { cellState: 'PENDING', color: 'GREEN', streak: 6, yellowResets: false, trusted: true } as const

  it('adds one for a Target or Minimum on an unmarked period', () => {
    expect(predictStreak(base)).toBe(7)
    expect(predictStreak({ ...base, color: 'YELLOW' })).toBe(7)
  })

  it('restarts at 1 for a Minimum past the yellow limit', () => {
    expect(predictStreak({ ...base, color: 'YELLOW', yellowResets: true })).toBe(1)
    expect(predictStreak({ ...base, color: 'GREEN', yellowResets: true })).toBe(7)
  })

  it('makes no guess for a miss, a changed mark, an unknown or untrusted streak', () => {
    expect(predictStreak({ ...base, color: 'RED' })).toBeNull()
    expect(predictStreak({ ...base, cellState: 'RED' })).toBeNull()
    expect(predictStreak({ ...base, cellState: 'YELLOW' })).toBeNull()
    expect(predictStreak({ ...base, streak: undefined })).toBeNull()
    expect(predictStreak({ ...base, trusted: false })).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `web/`): `npx vitest run src/features/today/milestone.test.ts`
Expected: FAIL, cannot resolve `./milestone`.

- [ ] **Step 3: Write the implementation**

```ts
// web/src/features/today/milestone.ts
import type { CellState, Color } from '../../api/types'

export type MilestoneTier = 3 | 7 | 15 | 30

/** How long a slip stays before it peels: longer for bigger milestones. */
export const SEAL_HOLD: Record<MilestoneTier, number> = { 3: 1300, 7: 1600, 15: 1900, 30: 2400 }
export const PLAIN_HOLD = 460
export const PEEL_MS = 520

/** The celebration tier when a streak lands exactly on a milestone: 3, 7, 15, 30, then every 30. */
export function milestoneFor(streak: number): MilestoneTier | null {
  if (streak === 3 || streak === 7 || streak === 15) return streak as MilestoneTier
  return streak >= 30 && streak % 30 === 0 ? 30 : null
}

/** The highest milestone at or below the streak; 0 before the first. */
export function lastMilestone(streak: number): number {
  if (streak >= 30) return 30 * Math.floor(streak / 30)
  return [15, 7, 3].find((m) => streak >= m) ?? 0
}

/** The lowest milestone above the streak. */
export function nextMilestone(streak: number): number {
  return [3, 7, 15, 30].find((m) => streak < m) ?? 30 * (Math.floor(streak / 30) + 1)
}

interface PredictInput {
  cellState: CellState
  color: Color
  /** The streak the server last reported; it counts closed periods only, so an open period isn't in it yet. */
  streak: number | undefined
  /** True when a Minimum now would restart the streak (the habit is at its yellow limit). */
  yellowResets: boolean
  /** False while an earlier mark for this habit is still queued, so `streak` may be stale. */
  trusted: boolean
}

/** The streak right after a Today tap, before the server confirms it; null when it can't be known. */
export function predictStreak({ cellState, color, streak, yellowResets, trusted }: PredictInput): number | null {
  if (color === 'RED' || cellState !== 'PENDING' || streak === undefined || !trusted) return null
  return color === 'YELLOW' && yellowResets ? 1 : streak + 1
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/today/milestone.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add web/src/features/today/milestone.ts web/src/features/today/milestone.test.ts
git commit -m "Add streak milestone rules

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 2: Predicted streaks and the pending-mark check

**Files:**
- Create: `web/src/features/today/predictedStreak.ts`
- Test: `web/src/features/today/predictedStreak.test.ts`
- Modify: `web/src/features/checkin/queue.ts` (add `hasPendingCheckIn` after `pendingCheckIns`)
- Test: `web/src/features/checkin/queue.test.ts` (one new `it`)

**Interfaces:**
- Produces:
  - `predict(habitId: number, periodStart: string, value: number, base: number): void`
  - `shownStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined`
  - `usePredictedStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined`
  - `claimSeal(habitId: number, periodStart: string): boolean`
  - `resetPredictions(): void` (tests only)
  - `hasPendingCheckIn(queryClient: QueryClient, habitId: number): boolean` in `features/checkin/queue.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// web/src/features/today/predictedStreak.test.ts
import { afterEach, describe, expect, it } from 'vitest'
import { claimSeal, predict, resetPredictions, shownStreak } from './predictedStreak'

describe('predicted streaks', () => {
  afterEach(() => resetPredictions())

  it('shows the prediction on a done row while the server still reports the old streak', () => {
    predict(5, '2026-11-18', 15, 14)
    expect(shownStreak(5, '2026-11-18', 14, true)).toBe(15)
    expect(shownStreak(5, '2026-11-18', 14, false)).toBe(14)
    expect(shownStreak(5, '2026-11-19', 14, true)).toBe(14)
  })

  it('lets the server win once its value changes', () => {
    predict(5, '2026-11-18', 1, 9)
    expect(shownStreak(5, '2026-11-18', 9, true)).toBe(1)
    expect(shownStreak(5, '2026-11-18', 1, true)).toBe(1)
    expect(shownStreak(5, '2026-11-18', 10, true)).toBe(10)
  })

  it('claims a seal once per habit and period', () => {
    expect(claimSeal(5, '2026-11-18')).toBe(true)
    expect(claimSeal(5, '2026-11-18')).toBe(false)
    expect(claimSeal(5, '2026-11-19')).toBe(true)
  })
})
```

Add to `web/src/features/checkin/queue.test.ts` (extend the import from `./queue` with `hasPendingCheckIn`), inside `describe('check-in queue', …)`:

```ts
  it('tells whether a mark for a habit is still waiting', async () => {
    stubApi(() => noContent())
    onlineManager.setOnline(false)
    mark(GREEN)

    await waitFor(() => expect(hasPendingCheckIn(queryClient, 1)).toBe(true))
    expect(hasPendingCheckIn(queryClient, 2)).toBe(false)

    onlineManager.setOnline(true)
    await waitFor(() => expect(hasPendingCheckIn(queryClient, 1)).toBe(false))
  })
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/today/predictedStreak.test.ts src/features/checkin/queue.test.ts`
Expected: FAIL, `./predictedStreak` missing and `hasPendingCheckIn` not exported.

- [ ] **Step 3: Write the implementation**

```ts
// web/src/features/today/predictedStreak.ts
import { useSyncExternalStore } from 'react'

/**
 * Streaks shown on Today right after a tap, before the server's refresh (which waits for the sync, or all day offline).
 * In memory only: a reload falls back to the server's value.
 */
interface Prediction {
  value: number
  /** The server's streak the prediction was based on; once the server reports anything else, it wins. */
  base: number
}

const predictions = new Map<string, Prediction>()
const sealed = new Set<string>()
const listeners = new Set<() => void>()
let version = 0

const keyOf = (habitId: number, periodStart: string) => `${habitId}:${periodStart}`

function changed(): void {
  version++
  listeners.forEach((listener) => listener())
}

export function predict(habitId: number, periodStart: string, value: number, base: number): void {
  predictions.set(keyOf(habitId, periodStart), { value, base })
  changed()
}

/** The streak to show for a habit's period: the prediction while the row is done and the server hasn't moved yet. */
export function shownStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined {
  const prediction = predictions.get(keyOf(habitId, periodStart))
  return done && prediction && server === prediction.base ? prediction.value : server
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePredictedStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined {
  useSyncExternalStore(subscribe, () => version)
  return shownStreak(habitId, periodStart, server, done)
}

/** True the first time this habit's period earns a seal, so un-marking and re-marking doesn't celebrate again. */
export function claimSeal(habitId: number, periodStart: string): boolean {
  const key = keyOf(habitId, periodStart)
  if (sealed.has(key)) return false
  sealed.add(key)
  return true
}

/** For tests: forget every prediction and claimed seal. */
export function resetPredictions(): void {
  predictions.clear()
  sealed.clear()
  changed()
}
```

In `web/src/features/checkin/queue.ts`, add after `pendingCheckIns`:

```ts
/** Whether a mark for this habit is still queued or in flight, so the cached streak may not include it yet. */
export function hasPendingCheckIn(queryClient: QueryClient, habitId: number): boolean {
  return queryClient
    .getMutationCache()
    .findAll({ mutationKey: CHECK_IN_KEY, status: 'pending' })
    .some((mutation) => (mutation.state.variables as CheckInVars | undefined)?.habitId === habitId)
}
```

(`CheckInVars` is already imported in `queue.ts` via `import { patchWeek, type CheckInVars } from './patchWeek'`.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/features/today/predictedStreak.test.ts src/features/checkin/queue.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/features/today/predictedStreak.ts web/src/features/today/predictedStreak.test.ts web/src/features/checkin/queue.ts web/src/features/checkin/queue.test.ts
git commit -m "Predict a habit's streak right after a mark

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 3: Earned seal, progress track and predicted streak on the row

**Files:**
- Create: `web/src/features/today/Seal.tsx`
- Create: `web/src/features/today/StreakTrack.tsx`
- Modify: `web/src/features/today/HabitCard.tsx`
- Modify: `web/src/lib/haptics.ts`
- Modify: `web/src/index.css` (inside `@layer components`, after `.stamp`; and the top-level reduced-motion block)
- Test: `web/src/features/today/TodayPage.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`lastMilestone`, `nextMilestone`, `milestoneFor`, `predictStreak`, `SEAL_HOLD`), Task 2 (`usePredictedStreak`, `predict`, `claimSeal`, `hasPendingCheckIn`, `resetPredictions`).
- Produces:
  - `Seal({ n: number; variant: 'slip' | 'row'; unit?: string; className?: string })`: SVG, `aria-hidden`.
  - `StreakTrack({ streak: number; tone: 'open' | 'GREEN' | 'YELLOW'; refill?: boolean })`; root has `data-track="<lo>-<hi>"`.
  - Row seal wrapper `<span data-seal="<n>">` at the right end of a row.
  - `hapticMilestone(): void` in `lib/haptics.ts`.
  - `HabitCard` article gets `data-flip={habit.id}` (used by Task 4).
  - Inside `HabitCard.mark`, local values `predicted: number | null` and `celebrate: MilestoneTier | null` (Task 4 reads them).

- [ ] **Step 1: Write the failing tests**

In `TodayPage.test.tsx`:

1. Add imports: `import { resetPredictions } from './predictedStreak'`.
2. In the top-level `afterEach`, add `resetPredictions()`.
3. Add a helper under `weekWith`:

```ts
/** The streaks fixture with one habit's current streak (and optionally its yellow run) changed. */
function streaksWith(habitId: number, current: number, yellowRun = 0): Streak[] {
  return streaks.map((s) => (s.habitId === habitId ? { ...s, current, yellowRun } : s))
}
```

4. Replace the `[data-stamp]` assertions (the done row no longer shows a label):
   - In 'vibrates on a tap and stamps the row once saved' (rename to 'vibrates on a tap and washes the row once saved'): replace the `waitFor(... '[data-stamp]' ...)` line with `await waitFor(() => expect(stretch).toHaveTextContent('Minimum done'))`.
   - In 'collapses a habit into Done once it is on target, stamping the row' (rename to '…on target'): delete `expect(stretch.querySelector('[data-stamp]')).not.toBeNull()`.
   - In 'collapses a habit into a stamped row under Done when Minimum is marked' (rename to '…into a washed row…'): replace with `expect(stretch).toHaveTextContent('Minimum done')`.
   - In 'marks offline at once and sends nothing until back online': replace with `await waitFor(() => expect(stretch).toHaveTextContent('Minimum done'))`.
   - In 'answers a miss with a kind word instead of a stamp': replace with `expect(stretch.querySelector('[data-seal]')).toBeNull()`.
   - In 'warns when a minimum uses up the limit and stamps the card' (rename to '…and washes the card'): replace with `expect(stretch).toHaveTextContent('Minimum done')`.

5. Add new tests inside `describe('TodayPage', …)`:

```ts
  it('shows each row’s earned seal and its track to the next milestone', async () => {
    api()
    renderWithProviders(<TodayPage />)

    const read = await screen.findByRole('article', { name: 'Read' })
    await waitFor(() => expect(read.querySelector('[data-seal]')?.getAttribute('data-seal')).toBe('7'))
    expect(read.querySelector('[data-track]')?.getAttribute('data-track')).toBe('7-15')
    expect(read).toHaveTextContent('Next milestone 15, 3 to go')

    const stretch = screen.getByRole('article', { name: 'Stretch' })
    expect(stretch.querySelector('[data-seal]')).toBeNull()
    expect(stretch.querySelector('[data-track]')?.getAttribute('data-track')).toBe('0-3')
  })

  it('drops the visible TARGET label on done rows but keeps it for screen readers', async () => {
    api()
    renderWithProviders(<TodayPage />)

    const read = await screen.findByRole('article', { name: 'Read' })
    expect(read).toHaveTextContent('Target hit')
    expect(within(read).queryByText('TARGET')).toBeNull()
  })

  it('shows the new streak, seal and track right after a tap, before the streaks refresh', async () => {
    let after = false
    api((r) => {
      if (r.method === 'PUT') {
        after = true
        return jsonResponse({ periodStart: '2026-11-18', color: 'GREEN', note: null })
      }
      if (r.url.startsWith('/api/stats/week')) return jsonResponse(after ? weekWith(5, 'GREEN') : week)
      if (r.url === '/api/stats/streaks') return jsonResponse(streaksWith(5, 14))
      return undefined
    })
    const { user } = renderWithProviders(<TodayPage />)

    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 14'))
    await user.click(within(stretch).getByRole('button', { name: 'Target' }))

    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 15'))
    expect(stretch.querySelector('[data-seal]')?.getAttribute('data-seal')).toBe('15')
    expect(stretch.querySelector('[data-track]')?.getAttribute('data-track')).toBe('15-30')
  })

  it('restarts the shown streak when a Minimum past the limit restarts it', async () => {
    let after = false
    api((r) => {
      if (r.method === 'PUT') {
        after = true
        return jsonResponse({ periodStart: '2026-11-18', color: 'YELLOW', note: null })
      }
      if (r.url.startsWith('/api/stats/week')) return jsonResponse(after ? weekWith(5, 'YELLOW') : week)
      if (r.url === '/api/stats/streaks') return jsonResponse(streaksWith(5, 9, 2))
      return undefined
    })
    const { user } = renderWithProviders(<TodayPage />)

    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 9'))
    await user.click(within(stretch).getByRole('button', { name: /^Minimum/ }))

    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 1'))
    expect(stretch.querySelector('[data-seal]')).toBeNull()
  })
```

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `npx vitest run src/features/today/TodayPage.test.tsx`
Expected: the four new tests FAIL (no `[data-seal]` / `[data-track]`, streak stays 14 / 9; 'Current streak 1' never shows). The edited existing tests may already pass.

- [ ] **Step 3: Add the haptic**

In `web/src/lib/haptics.ts`, add below `hapticMark`:

```ts
/** A longer buzz for reaching a streak milestone. */
export function hapticMilestone(): void {
  try {
    navigator.vibrate?.([12, 50, 24, 60, 36])
  } catch {
    // Best-effort, as above.
  }
}
```

- [ ] **Step 4: Create `Seal.tsx`**

```tsx
// web/src/features/today/Seal.tsx
import { useId } from 'react'

const RING = 'M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0'

/**
 * A round rubber seal with a streak milestone. `row`: the small earned seal at a row's right end (number only).
 * `slip`: the big seal that lands on a tear-off slip, with the habit's unit around the ring. Colour is `currentColor`.
 */
export function Seal({ n, variant, unit = '', className = '' }: { n: number; variant: 'slip' | 'row'; unit?: string; className?: string }) {
  const pathId = useId()
  const double = n >= 15
  if (variant === 'row') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
        {double && <circle cx="50" cy="50" r="37" fill="none" stroke="currentColor" strokeWidth="3" />}
        <text x="50" y={n < 10 ? 65 : 63} textAnchor="middle" fontSize={n < 10 ? 46 : n < 100 ? 40 : 30} letterSpacing="-2"
          fill="currentColor" className="font-display font-bold">{n}</text>
      </svg>
    )
  }
  const word = `${unit.toUpperCase()} · `
  const ring = word.repeat(word.length < 12 ? 3 : 2).trim()
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      <defs><path id={pathId} d={RING} /></defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="3.2" />
      {double && <circle cx="50" cy="50" r="42.5" fill="none" stroke="currentColor" strokeWidth="1.4" />}
      <circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <text fontSize="9.6" letterSpacing="1.5" fill="currentColor" className="font-mono font-medium">
        <textPath href={`#${pathId}`} textLength="228" lengthAdjust="spacing">{ring}</textPath>
      </text>
      <text x="50" y="61" textAnchor="middle" fontSize={n < 100 ? 32 : 26} fill="currentColor" className="font-display font-bold">{n}</text>
    </svg>
  )
}

export default Seal
```

- [ ] **Step 5: Create `StreakTrack.tsx`**

```tsx
// web/src/features/today/StreakTrack.tsx
import { lastMilestone, nextMilestone } from './milestone'

const TONES = {
  open: { ink: 'text-faint', ground: 'bg-rule', fill: 'bg-cell-green' },
  GREEN: { ink: 'text-wash-green-ink/60', ground: 'bg-wash-green-ink/16', fill: 'bg-cell-green' },
  YELLOW: { ink: 'text-wash-yellow-ink/60', ground: 'bg-wash-yellow-ink/16', fill: 'bg-yellow-ink' },
} as const

/** A thin bar from the last milestone to the next. `refill` replays the fill from empty (a milestone was just reached). */
export function StreakTrack({ streak, tone, refill = false }: { streak: number; tone: keyof typeof TONES; refill?: boolean }) {
  const lo = lastMilestone(streak)
  const hi = nextMilestone(streak)
  const { ink, ground, fill } = TONES[tone]
  return (
    <>
      <div aria-hidden="true" data-track={`${lo}-${hi}`} className={`mt-1.5 flex items-center gap-1.5 font-mono text-[10px] ${ink}`}>
        <span className="min-w-2 flex-none text-right">{lo}</span>
        <span className={`relative h-1 flex-none basis-[62%] overflow-hidden rounded-full ${ground}`}>
          <i key={lo} data-refill={refill ? '' : undefined} style={{ width: `${((streak - lo) / (hi - lo)) * 100}%` }}
            className={`track-fill absolute inset-y-0 left-0 rounded-full ${fill}`} />
        </span>
        <span className="flex-none">{hi}</span>
      </div>
      <p className="sr-only">Next milestone {hi}, {hi - streak} to go</p>
    </>
  )
}

export default StreakTrack
```

- [ ] **Step 6: Add the CSS**

In `web/src/index.css`, inside `@layer components { … }` right after the `.stamp { … }` rule:

```css
  /* Streak progress: the fill slides to a new value, or refills from empty when a milestone is reached */
  .track-fill {
    transition: width 600ms cubic-bezier(0.3, 0.7, 0.2, 1) 200ms;
  }
  .track-fill[data-refill] {
    animation: track-refill 600ms cubic-bezier(0.3, 0.7, 0.2, 1) 200ms backwards;
  }
  @keyframes track-refill {
    from { width: 0; }
  }
  /* A row's earned seal landing after its milestone slip (the delay is the tier's hold, set inline) */
  .seal-land {
    animation: seal-land 480ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  }
  @keyframes seal-land {
    0% { opacity: 0; transform: scale(2.3) rotate(-22deg); }
    45% { opacity: 0.95; transform: scale(0.9) rotate(-6deg); }
    70% { transform: scale(1.04) rotate(-9deg); }
    100% { opacity: 0.92; transform: rotate(-8deg); }
  }
```

In the top-level `@media (prefers-reduced-motion: reduce) { … }` block at the end of the file, after the `*, *::before, *::after` rule, add:

```css
  /* No landing or refill: the seal and the track simply show their new state (a delay would hide them meanwhile). */
  .seal-land, .track-fill[data-refill] {
    animation: none !important;
  }
```

- [ ] **Step 7: Update `HabitCard.tsx`**

Imports: remove `import { Stamp } from './Stamp'`; add

```tsx
import { useQueryClient } from '@tanstack/react-query'
import { hapticMark, hapticMilestone } from '../../lib/haptics'
import { hasPendingCheckIn } from '../checkin/queue'
import { lastMilestone, milestoneFor, predictStreak, SEAL_HOLD, type MilestoneTier } from './milestone'
import { claimSeal, predict, usePredictedStreak } from './predictedStreak'
import { Seal } from './Seal'
import { StreakTrack } from './StreakTrack'
```

(replace the existing `hapticMark` import line.)

Add a row-seal component above `HabitCard`:

```tsx
/** The last earned milestone at a row's right end; `landAfter` (ms) delays its landing to when the slip peels. */
function RowSeal({ n, landAfter, onLanded }: { n: number; landAfter: number | null; onLanded(): void }) {
  return (
    <span data-seal={n} onAnimationEnd={onLanded} style={landAfter === null ? undefined : { animationDelay: `${landAfter}ms` }}
      className={`flex-none -rotate-8 text-cell-green opacity-92 ${n >= 30 ? 'size-11' : 'size-[38px]'} ${landAfter === null ? '' : 'seal-land'}`}>
      <Seal variant="row" n={n} className="size-full" />
    </span>
  )
}
```

Inside `HabitCard`, after the existing `useState`/`useRef` lines:

```tsx
  const queryClient = useQueryClient()
  const [landAfter, setLandAfter] = useState<number | null>(null)
  const periodStart = cell.periodStart ?? cell.date
```

and after `const stamped = …`:

```tsx
  const shown = usePredictedStreak(habit.id, periodStart, streak, stamped)
  const earned = shown === undefined ? 0 : lastMilestone(shown)
```

Replace `mark` with:

```tsx
  async function mark(color: Color): Promise<void> {
    if (cell.state === color) return
    setError(null)
    setPopped(null)
    const predicted = predictStreak({ cellState: cell.state, color, streak, yellowResets,
      trusted: !hasPendingCheckIn(queryClient, habit.id) })
    const tier: MilestoneTier | null = predicted === null ? null : milestoneFor(predicted)
    const celebrate = tier !== null && claimSeal(habit.id, periodStart) ? tier : null
    if (celebrate) hapticMilestone()
    else hapticMark(color)
    if (predicted !== null && streak !== undefined) predict(habit.id, periodStart, predicted, streak)
    if (celebrate) setLandAfter(SEAL_HOLD[celebrate])
    try {
      await saveCheckIn.mutateAsync({ habitId: habit.id, periodStart, color, note: cell.note })
      // A miss gets a quiet word instead of the wash.
      setPopped(color === 'RED' ? null : color)
      setMissedJustNow(color === 'RED')
    } catch (err) {
      setError(messageFor(err))
    }
  }
```

Change the streak line to read the shown streak, and add the track and seal pieces:

```tsx
  const streakLine = <StreakLine habit={habit} cell={cell} streak={shown} now={now} className={`mt-0.5 ${stamped ? 'text-ink/75' : 'text-muted'}`} />
  const track = shown !== undefined && (
    <StreakTrack streak={shown} tone={stamped ? (cell.state as 'GREEN' | 'YELLOW') : 'open'} refill={landAfter !== null} />
  )
  // Keyed by the number, so a new milestone mounts a fresh seal and its delayed landing starts from the top.
  const seal = earned > 0 && <RowSeal key={earned} n={earned} landAfter={landAfter} onLanded={() => setLandAfter(null)} />
```

Stamped layout: add `data-flip={habit.id}` to the `<article>`, add `{track}` right after `{streakLine}`, and replace the `<Stamp … />` line with `{seal}`. (The existing `<p className="sr-only">{STATE_LABEL[cell.state]}</p>` stays: that is the screen-reader label.)

Open layout: add `data-flip={habit.id}` to the `<article>`, and wrap the heading, streak line and track with the seal:

```tsx
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className={name}>
            {/* unchanged button */}
          </h2>
          {streakLine}
          {track}
        </div>
        {seal}
      </div>
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx vitest run src/features/today`
Expected: PASS. If an existing test asserts a streak value after a tap, it now sees the predicted value (`streak + 1`); update that assertion to the predicted number, since that is the specified behaviour.

- [ ] **Step 9: Type check and lint**

Run: `npx tsc -b && npm run lint`
Expected: no type errors; lint still exactly 2 warnings. If `-rotate-8`, `opacity-92` or `/16` aren't generated by this Tailwind version, use `rotate-[-8deg]`, `opacity-[0.92]`, `/[0.16]`.

- [ ] **Step 10: Commit**

```bash
git add web/src/features/today/Seal.tsx web/src/features/today/StreakTrack.tsx web/src/features/today/HabitCard.tsx web/src/lib/haptics.ts web/src/index.css web/src/features/today/TodayPage.test.tsx
git commit -m "Show each habit's earned seal and progress to the next milestone

Done rows drop the TARGET/MINIMUM label (the wash says which); the streak shows the new count straight after a tap.

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 4: Tear-off slips, row slide and milestone announcement

**Files:**
- Create: `web/src/features/today/TearSlips.tsx`
- Modify: `web/src/features/today/HabitCard.tsx` (new `onMarked` prop)
- Modify: `web/src/features/today/TodayPage.tsx`
- Modify: `web/src/index.css`
- Test: `web/src/features/today/TodayPage.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`MilestoneTier`, `SEAL_HOLD`, `PLAIN_HOLD`, `PEEL_MS`), Task 3 (`Seal`, `data-flip` on articles, `predicted`/`celebrate` inside `mark`), `Stamp` from `./Stamp`, `streakText` from `./streakText`, `REDUCED_MOTION_QUERY`/`useMediaQuery` from `../../lib/useMediaQuery`.
- Produces:
  - `interface TodayMark { habitId: number; name: string; color: 'GREEN' | 'YELLOW'; rect: { top: number; left: number; right: number; height: number }; streak: number | null; streakLine: string | null; unit: string; milestone: MilestoneTier | null }`
  - `interface Slip extends TodayMark { id: number; top: number; left: number; right: number }`
  - `TearSlips({ slips: Slip[]; onDone(id: number): void })`; each slip root has `data-slip="<habitId>"`; a slip seal has `data-seal="<streak>"`.
  - `HabitCard` prop `onMarked?(mark: TodayMark): void`, called for Today Target/Minimum taps only.

- [ ] **Step 1: Write the failing tests**

Add `import { stubMedia } from '../../test/touch'` to `TodayPage.test.tsx`, then inside `describe('TodayPage', …)`:

```ts
  function markStretch(current: number, color: 'GREEN' | 'YELLOW' = 'GREEN', yellowRun = 0) {
    let after = false
    api((r) => {
      if (r.method === 'PUT') {
        after = true
        return jsonResponse({ periodStart: '2026-11-18', color, note: null })
      }
      if (r.url.startsWith('/api/stats/week')) return jsonResponse(after ? weekWith(5, color) : week)
      if (r.url === '/api/stats/streaks') return jsonResponse(streaksWith(5, current, yellowRun))
      return undefined
    })
    return renderWithProviders(<TodayPage />)
  }

  it('tears off a slip with a seal when a tap reaches a milestone, and says so', async () => {
    const { user } = markStretch(6)
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 6'))
    await user.click(within(stretch).getByRole('button', { name: 'Target' }))

    const slip = document.querySelector('[data-slip="5"]')
    expect(slip).not.toBeNull()
    expect(slip).toHaveAttribute('aria-hidden', 'true')
    expect(slip?.querySelector('[data-seal]')?.getAttribute('data-seal')).toBe('7')
    expect(screen.getByText('Stretch, 7 days unbroken.')).toBeInTheDocument()
  })

  it('tears off a plain slip off a milestone', async () => {
    const { user } = markStretch(4)
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 4'))
    await user.click(within(stretch).getByRole('button', { name: 'Target' }))

    const slip = document.querySelector('[data-slip="5"]')
    expect(slip).not.toBeNull()
    expect(slip?.querySelector('[data-seal]')).toBeNull()
    expect(slip).toHaveTextContent('TARGET')
  })

  it('gives a mustard seal to a Minimum that reaches a milestone', async () => {
    const { user } = markStretch(2, 'YELLOW')
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 2'))
    await user.click(within(stretch).getByRole('button', { name: /^Minimum/ }))

    const seal = document.querySelector('[data-slip="5"] [data-seal]')
    expect(seal?.getAttribute('data-seal')).toBe('3')
    expect(seal).toHaveClass('text-yellow-ink')
  })

  it('has no seal for a Minimum that restarts the streak', async () => {
    const { user } = markStretch(6, 'YELLOW', 2)
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 6'))
    await user.click(within(stretch).getByRole('button', { name: /^Minimum/ }))

    expect(document.querySelector('[data-slip="5"]')).not.toBeNull()
    expect(document.querySelector('[data-slip="5"] [data-seal]')).toBeNull()
  })

  it('draws no slip for a mark made in the picker', async () => {
    const { user } = markStretch(6)
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await user.click(within(stretch).getByRole('button', { name: 'Stretch' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /target/i }))

    await waitFor(() => expect(stretch).toHaveTextContent('Target hit'))
    expect(document.querySelector('[data-slip]')).toBeNull()
  })

  it('with reduced motion, draws no slip but still shows the new seal and says so', async () => {
    stubMedia({ mobile: true, reduced: true })
    const { user } = markStretch(6)
    const stretch = await screen.findByRole('article', { name: 'Stretch' })
    await waitFor(() => expect(stretch).toHaveTextContent('Current streak 6'))
    await user.click(within(stretch).getByRole('button', { name: 'Target' }))

    await waitFor(() => expect(stretch.querySelector('[data-seal]')?.getAttribute('data-seal')).toBe('7'))
    expect(document.querySelector('[data-slip]')).toBeNull()
    expect(screen.getByText('Stretch, 7 days unbroken.')).toBeInTheDocument()
  })
```

(If the picker's Target button has a different accessible name, look it up in `features/checkin/CellPicker.tsx` and match it; keep the assertion that no `[data-slip]` exists.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/today/TodayPage.test.tsx`
Expected: the new slip tests FAIL (no `[data-slip]`, no announcement). The picker test may pass already; that's fine.

- [ ] **Step 3: Create `TearSlips.tsx`**

```tsx
// web/src/features/today/TearSlips.tsx
import type { CSSProperties } from 'react'
import { PLAIN_HOLD, SEAL_HOLD, type MilestoneTier } from './milestone'
import { Seal } from './Seal'
import { Stamp } from './Stamp'

/** A Today tap on Target or Minimum, as HabitCard reports it. */
export interface TodayMark {
  habitId: number
  name: string
  color: 'GREEN' | 'YELLOW'
  /** The row's box before the mark (viewport coordinates). */
  rect: { top: number; left: number; right: number; height: number }
  /** The predicted streak after the mark, when known. */
  streak: number | null
  /** "15 days unbroken", when the streak is known. */
  streakLine: string | null
  /** The ring words for a seal: "days unbroken", "weeks unbroken" or "in a row". */
  unit: string
  milestone: MilestoneTier | null
}

/** A mark's slip, placed within the habit list's wrapper. */
export interface Slip extends TodayMark {
  id: number
  top: number
  left: number
  right: number
}

const SEAL_SIZE: Record<MilestoneTier, string> = { 3: 'size-[54px]', 7: 'size-[66px]', 15: 'size-[74px]', 30: 'size-[112px]' }
const BIT_COLORS = ['bg-cell-green', 'bg-wash-green', 'bg-cell-yellow', 'bg-wash-yellow', 'bg-binding', 'bg-paper-2']

/** 26 paper bits with fixed (pseudo-random) throws, so renders stay pure. */
const BITS = Array.from({ length: 26 }, (_, i) => {
  const rand = (salt: number) => {
    const x = Math.sin((i + 1) * salt) * 10000
    return x - Math.floor(x)
  }
  const angle = ((-90 + (rand(12.9) - 0.5) * 150) * Math.PI) / 180
  const speed = 150 * (0.5 + rand(78.2) * 0.6)
  return {
    color: BIT_COLORS[i % BIT_COLORS.length],
    style: {
      width: `${5 + rand(3.1) * 5}px`,
      height: `${3 + rand(4.7) * 6}px`,
      '--dx': `${Math.cos(angle) * speed}px`,
      '--dy': `${Math.sin(angle) * speed}px`,
      '--fall': `${160 + rand(9.3) * 140}px`,
      '--rot': `${(rand(5.5) - 0.5) * 720}deg`,
      '--dur': `${1000 + rand(6.6) * 500}ms`,
    } as CSSProperties,
  }
})

function Confetti() {
  // Thrown from the 112px seal's centre (6px + 56px from the slip's right edge).
  return (
    <span className="absolute top-1/2 right-[62px]">
      {BITS.map((bit, i) => <i key={i} style={bit.style} className={`confetti absolute rounded-[1px] ${bit.color}`} />)}
    </span>
  )
}

function TearSlip({ slip, onDone }: { slip: Slip; onDone(): void }) {
  const hold = slip.milestone ? SEAL_HOLD[slip.milestone] : PLAIN_HOLD
  const green = slip.color === 'GREEN'
  return (
    <div data-slip={slip.habitId}
      onAnimationEnd={(event) => { if (event.animationName === 'slip-peel') onDone() }}
      style={{ top: slip.top, left: slip.left, right: slip.right, height: slip.rect.height, '--hold': `${hold}ms` } as CSSProperties}
      className={`slip absolute -mx-5 flex items-center gap-4 px-5 py-2.5 md:-mx-3 md:rounded-[6px] md:px-3 ${green ? 'bg-wash-green' : 'bg-wash-yellow'}`}>
      <div className="slip-dip min-w-0 flex-1">
        <p className="font-display text-[20px] leading-tight break-words text-ink">{slip.name}</p>
        {slip.streakLine && <p className="mt-0.5 font-mono text-[12px] text-ink/75">{slip.streakLine}</p>}
      </div>
      {slip.milestone && slip.streak !== null ? (
        <span data-seal={slip.streak}
          className={`slip-seal absolute top-1/2 ${slip.milestone === 30 ? 'right-1.5' : 'right-3.5'} ${SEAL_SIZE[slip.milestone]} ${green ? 'text-cell-green' : 'text-yellow-ink'}`}>
          <Seal variant="slip" n={slip.streak} unit={slip.unit} className="size-full" />
        </span>
      ) : (
        <span className={`relative flex-none ${green ? 'slip-thud' : 'animate-stamp'}`}>
          <Stamp color={slip.color} pressed={false} onDone={() => {}} />
        </span>
      )}
      {slip.milestone === 30 && <Confetti />}
    </div>
  )
}

/** Over the habit list: one slip per Today tap, each stamped (or sealed) and then torn off. Never interactive. */
export function TearSlips({ slips, onDone }: { slips: Slip[]; onDone(id: number): void }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {slips.map((slip) => <TearSlip key={slip.id} slip={slip} onDone={() => onDone(slip.id)} />)}
    </div>
  )
}

export default TearSlips
```

- [ ] **Step 4: Add the slip CSS**

In `web/src/index.css`, inside `@layer components`, after the `.seal-land` keyframes from Task 3:

```css
  /* A Today tap's tear-off slip: stamped (or sealed) where the row was, then peeled away after --hold */
  .slip {
    transform-origin: 15% 0;
    box-shadow: 0 10px 24px rgb(29 27 24 / 0.18);
    animation: slip-peel 520ms cubic-bezier(0.55, 0, 0.75, 0.2) var(--hold) both;
  }
  /* Torn top edge, in the slip's own wash */
  .slip::before {
    content: '';
    position: absolute;
    inset: -3px 0 auto;
    height: 6px;
    background: radial-gradient(circle at 5px 6px, transparent 2.5px, currentColor 3px);
    background-size: 10px 6px;
    color: inherit;
  }
  .slip.bg-wash-green::before { color: var(--color-wash-green); }
  .slip.bg-wash-yellow::before { color: var(--color-wash-yellow); }
  @keyframes slip-peel {
    0% { transform: none; opacity: 1; }
    25% { transform: rotate(-1deg) translateY(2px); }
    100% { transform: rotate(9deg) translate(60px, 220px); opacity: 0; }
  }
  .slip-dip {
    animation: slip-dip 260ms ease-out 150ms both;
  }
  @keyframes slip-dip {
    0%, 100% { transform: none; }
    35% { transform: translateY(1.5px); }
  }
  .slip-thud {
    animation: slip-thud 420ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  }
  .slip-thud::after {
    content: '';
    position: absolute;
    inset: -6px -8px;
    border: 1.5px solid var(--color-cell-green);
    border-radius: 6px;
    animation: seal-spread 520ms ease-out 170ms both;
  }
  @keyframes slip-thud {
    0% { opacity: 0; transform: scale(2.1) rotate(-9deg); }
    45% { opacity: 1; transform: scale(0.92) rotate(-2deg); }
    70% { transform: scale(1.04) rotate(0); }
    100% { opacity: 1; transform: none; }
  }
  .slip-seal {
    animation: slip-seal 480ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  }
  .slip-seal::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid currentColor;
    border-radius: 50%;
    animation: seal-spread 560ms ease-out 200ms both;
  }
  @keyframes slip-seal {
    0% { opacity: 0; transform: translateY(-50%) scale(2.3) rotate(-22deg); }
    45% { opacity: 0.95; transform: translateY(-50%) scale(0.9) rotate(-6deg); }
    70% { transform: translateY(-50%) scale(1.04) rotate(-9deg); }
    100% { opacity: 0.92; transform: translateY(-50%) rotate(-8deg); }
  }
  @keyframes seal-spread {
    from { opacity: 0.7; transform: scale(0.9); }
    to { opacity: 0; transform: scale(1.5); }
  }
  .confetti {
    left: 0;
    top: 0;
    animation: confetti var(--dur) cubic-bezier(0.2, 0.6, 0.4, 1) 180ms both;
  }
  @keyframes confetti {
    0% { transform: translate(0, 0) rotate(0); opacity: 1; }
    32% { transform: translate(calc(var(--dx) * 0.9), var(--dy)) rotate(calc(var(--rot) * 0.4)); opacity: 1; }
    100% { transform: translate(calc(var(--dx) * 1.25), calc(var(--dy) + var(--fall))) rotate(var(--rot)); opacity: 0; }
  }
```

- [ ] **Step 5: Report Today taps from `HabitCard`**

In `HabitCard.tsx`:
- Add imports: `import type { TodayMark } from './TearSlips'` and `import { streakText } from './streakText'`.
- Add to `HabitCardProps`:

```ts
  /** A Today tap on Target or Minimum (not the picker), with the row's box before it moves. */
  onMarked?(mark: TodayMark): void
```

- Destructure `onMarked` in the signature.
- In `mark`, right after `if (celebrate) setLandAfter(SEAL_HOLD[celebrate])` and before `try`:

```tsx
    const box = articleRef.current?.getBoundingClientRect()
    if (color !== 'RED' && box) {
      const words = predicted === null ? null : streakText(habit.frequency, predicted)
      onMarked?.({
        habitId: habit.id,
        name: habit.name,
        color,
        rect: { top: box.top, left: box.left, right: box.right, height: box.height },
        streak: predicted,
        streakLine: words && (words.count === null ? words.rest : `${words.count} ${words.rest}`),
        unit: streakText(habit.frequency, 2).rest,
        milestone: celebrate,
      })
    }
```

- [ ] **Step 6: Wire `TodayPage.tsx`**

Imports to add:

```tsx
import { useLayoutEffect } from 'react'   // merge into the existing react import
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { PEEL_MS, PLAIN_HOLD, SEAL_HOLD } from './milestone'
import { TearSlips, type Slip, type TodayMark } from './TearSlips'
```

Add these hooks right after `const invalidatedAt = useRef<number | null>(null)` (before any early return):

```tsx
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const [slips, setSlips] = useState<Slip[]>([])
  const [announcement, setAnnouncement] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  // Row tops just before a Today tap, so the rows can slide (FLIP) once the list reorders.
  const flipFrom = useRef<Map<string, number> | null>(null)
  const nextSlipId = useRef(0)

  useLayoutEffect(() => {
    const from = flipFrom.current
    const list = listRef.current
    if (!from || !list) return
    const moved = [...list.querySelectorAll<HTMLElement>('[data-flip]')].flatMap((el) => {
      const was = from.get(el.dataset.flip ?? '')
      const dy = was === undefined ? 0 : was - el.getBoundingClientRect().top
      return dy ? [{ el, dy }] : []
    })
    // The tap's own render only adds the slip; wait for the render that reorders the rows.
    if (moved.length === 0) return
    flipFrom.current = null
    for (const { el, dy } of moved) {
      el.animate?.([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' })
    }
  })

  function onMarked(mark: TodayMark): void {
    if (mark.milestone !== null && mark.streakLine) setAnnouncement(`${mark.name}, ${mark.streakLine}.`)
    const list = listRef.current
    if (reduced || !list) return
    const box = list.getBoundingClientRect()
    const from = new Map([...list.querySelectorAll<HTMLElement>('[data-flip]')].map((el) => [el.dataset.flip ?? '', el.getBoundingClientRect().top]))
    // The marked row itself appears in Done without sliding; its slip covers the old spot.
    from.delete(String(mark.habitId))
    flipFrom.current = from
    window.setTimeout(() => { if (flipFrom.current === from) flipFrom.current = null }, 1000)
    nextSlipId.current += 1
    const id = nextSlipId.current
    setSlips((all) => [...all, { ...mark, id, top: mark.rect.top - box.top, left: mark.rect.left - box.left, right: box.right - mark.rect.right }])
    const hold = mark.milestone ? SEAL_HOLD[mark.milestone] : PLAIN_HOLD
    // animationend can be missed (hidden tab); this is the backstop.
    window.setTimeout(() => dropSlip(id), hold + PEEL_MS + 300)
  }

  function dropSlip(id: number): void {
    setSlips((all) => all.filter((slip) => slip.id !== id))
  }
```

In the JSX, replace the list block:

```tsx
            <div className="flex flex-col *:last:border-b-0">
              …
            </div>
```

with a relative wrapper around the same list plus the overlay (the list's own children and classes stay as they are):

```tsx
            <div ref={listRef} className="relative">
              <div className="flex flex-col *:last:border-b-0">
                {/* One flat keyed list, so a card that moves into Done keeps its state. */}
                {ordered.flatMap((item, i) => {
                  const s = streakFor(item.habit.id)
                  const habitCard = (
                    <HabitCard key={item.habit.id} habit={item.habit} cell={item.cell} streak={s?.current}
                      yellowLimit={atYellowLimit(s) ? s.yellowLimit : undefined} now={now} onOpen={() => setPicked(item)}
                      onMarked={onMarked} />
                  )
                  return i === firstDone
                    ? [<h2 key="done" data-flip="done" className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">Done</h2>, habitCard]
                    : [habitCard]
                })}
              </div>
              <TearSlips slips={slips} onDone={dropSlip} />
            </div>
```

Add the live region right after `<h1 className="sr-only">Today</h1>`:

```tsx
        <p role="status" className="sr-only">{announcement}</p>
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npx vitest run src/features/today`
Expected: PASS. If an older test does `screen.getByRole('status')` unscoped and now finds two, scope it with `within(article)` as the miss test already does.

- [ ] **Step 8: Type check and lint**

Run: `npx tsc -b && npm run lint`
Expected: clean; still exactly 2 lint warnings.

- [ ] **Step 9: Commit**

```bash
git add web/src/features/today/TearSlips.tsx web/src/features/today/HabitCard.tsx web/src/features/today/TodayPage.tsx web/src/index.css web/src/features/today/TodayPage.test.tsx
git commit -m "Tear off a stamped slip for each Today mark, with a seal on milestones

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 5: Visual check and DESIGN.md

**Files:**
- Modify: `DESIGN.md` ("### Done row" section)
- Temporary (delete before committing): `web/.preview/`, `web/.shot.mjs`

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Run the whole web suite**

Run (from `web/`): `npx vitest run && npx tsc -b && npm run lint`
Expected: all tests pass (previous total was 369 plus the new ones); tsc clean; 2 lint warnings.

- [ ] **Step 2: Look at it in a browser**

Start Vite in the background from `web/`: `npx vite --port 5191 --strictPort`. Log in with a test account, or stub as earlier sessions did, and on a phone-sized (390×844) Playwright page:
1. Screenshot Today at rest: rows with and without a seal, tracks, done rows without TARGET/MINIMUM.
2. Mark a habit Target (off a milestone) and screenshot at ~250ms (slip with stamp thud) and ~700ms (slip peeling, rows slid up).
3. If possible, mark a habit whose streak reaches a milestone and screenshot at ~600ms (big seal on the slip) and ~2200ms (row seal landed in Done, track refilled).
4. Repeat 1 in dark theme (`document.documentElement.dataset.theme = 'dark'`).

Fix anything that overlaps, clips or misaligns (the seal must not cover the streak text; the torn edge must match the wash; the 112px seal may hang below the slip). Then stop Vite and delete the temporary files.

- [ ] **Step 3: Update DESIGN.md**

Replace the "### Done row" paragraph with:

```markdown
### Done row
A habit marked Target or Minimum on Today becomes a washed row: wash-green or wash-yellow behind it and a 1 px paper gap between rows. There is no visible level label: the wash says which, and "Target hit" / "Minimum done" stay for screen readers. On phones the wash bleeds 20 px past the content to the tab pane's edges; from `md` up it is a tile with a 6 px radius and 12 px of side padding. Onboarding's practice row keeps the TARGET / MINIMUM stamp and its 240 ms press.

**Earned seal and progress track.** Every Today row, open or done, shows its last streak milestone (3, 7, 15, 30, then every 30) as a small round seal at the right end: 38 px (44 px from 30), −8°, 92% opacity, always `cell-green`, with a second ring from 15. Under the streak line, a 4 px track spans 62% of the text column from the last milestone to the next, with both numbers in mono 10 px `faint` at its ends; the fill is `cell-green` (`yellow-ink` on a Minimum row), and on a wash the ground and numbers are the wash ink at 16% and 60%. A streak of 0 has no seal and a 0 → 3 track. Right after a tap the row shows the predicted streak (`streak + 1`) until the server's refresh.

**Tear-off slip.** A Target or Minimum tap on Today moves the row into Done at once. A copy of the row, the slip, stays where it was: the stamp thuds onto it (420 ms, scale 2.1 and −9° to rest, an ink ring spreading over 520 ms, a 1.5 px dip), then after 460 ms it peels away (520 ms, rotating to 9° about its top-left, dropping 220 px, fading out) with a torn top edge and a soft shadow. The rows below slide up together (FLIP, 300 ms). Slips never take taps, and the picker, voice, Week view and Missed draw none.

**Milestone seal.** When the tap reaches a milestone, the slip gets a round rubber seal instead of the stamp, green for Target and mustard for Minimum, with the number in Bricolage 700 and "DAYS UNBROKEN" / "WEEKS UNBROKEN" / "IN A ROW" around the ring. It grows with the tier and holds the slip longer: 3 → 54 px, 1.3 s; 7 → 66 px, 1.6 s; 15 → 74 px with a double ring, 1.9 s; 30 and every 30 after → 112 px hanging off the slip with 26 paper bits of confetti, 2.4 s. The row's small seal lands in Done as the slip peels, and its track refills from empty. Each habit's period celebrates once, and only when the streak is certain (no marks for it still waiting to sync). A polite live region says "Read 20 pages, 7 days unbroken."

Under reduced motion there is no slip, slide, confetti or refill; the seal and track simply change.
```

- [ ] **Step 4: Commit**

```bash
git add DESIGN.md
git commit -m "Document the tear-off slip, milestone seals and streak track

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

Do not push; ask the user first.

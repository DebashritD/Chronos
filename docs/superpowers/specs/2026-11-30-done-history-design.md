# Done history (30 days)

Approved mock: `.superpowers/mockups/done-history.html`, option A, with all actions.

## What the user sees

- **Tasks:** when the history isn't empty, a quiet "Done · N in 30 days ›" row sits at the end of the page and links to `/tasks/done`.
- **Done page (`/tasks/done`):**
  - A "‹ Tasks" back link, the profile switch, and the title "Done". The Tasks tab stays lit.
  - Tasks done in the last 30 days, starting from yesterday (today's done tasks stay on Tasks).
  - Grouped by day, newest first. Each group has a heading ("Yesterday", or a weekday and date such as "Fri 28 Nov") and a count.
  - Each row has a green circle, the task text, and a "carried N days" line when it was done after the day it was scheduled.
  - Footnote: "Done tasks older than 30 days are cleared."
- **Actions:**
  - Tapping the circle un-ticks the task: done is cleared, it moves to today (end of the list), and a "Moved to today · Undo" bar appears.
  - Holding a row (or right-clicking it) opens a menu:
    - Not done, back to today: the same as tapping the circle.
    - Do again today: a new task with the same text, added to today. The old task stays in the history.
    - Delete: shows "Task deleted · Undo".

## API

- `GET /api/tasks/done?profile=`: the profile's tasks with `done_on` from today−30 up to yesterday, sorted by `done_on` descending, then by `created_at`.
- **Retention:** `TaskService.HISTORY_DAYS = 30`.
  - Both `GET /api/tasks` and `GET /api/tasks/done` first delete the profile's tasks whose `done_on` is before today−30.
  - It is one indexed `DELETE` (`task_profile_ix`). There is no scheduled job, because Render sleeps.
- No schema change.

## Web

- `useDoneTasks()` reads the query key `['tasks', profileId, 'done']`. It sits under `TASKS_KEY`, so the sync refetch and the delete patch cover it.
- Changes go through the existing offline queue (`put` or `delete`). When the Done page un-ticks a task or undoes a delete, it updates the history cache itself, because a queued `put` only patches the main list.
- `DonePage` is new; `TaskRow` and `TaskMenu` are reused where they fit, otherwise the Done page has its own small row and menu.

## Testing

- **API integration tests:**
  - The window covers −30 days through yesterday and is ordered.
  - Other profiles and users are excluded.
  - The purge runs on list.
- **Web tests:**
  - The Done row shows its count and links to the Done page.
  - Grouping and headings.
  - Un-tick sends the put and shows Undo.
  - Do again creates a new task.
  - Delete with Undo.

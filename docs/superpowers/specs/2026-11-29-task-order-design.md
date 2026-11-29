# Task order and long-press menu

Mock: `.superpowers/mockups/task-order.html`

## Goal

Let people rank tasks by priority by holding a task and dragging it, in both the open Today list and Later. Holding and letting go without moving opens a menu of row actions.

## Gesture (touch)

- Hold a row for 400 ms without moving more than 8 px. The row lifts (shadow, slight scale) and `navigator.vibrate?.(10)` fires.
- Moving before 400 ms cancels the hold, so the existing row swipe (left) and page scroll (vertical) behave exactly as today.
- After the lift, the page doesn't scroll. The row follows the finger; the other rows slide to open a gap where it will land. Within 64 px of the viewport's top or bottom edge, the window auto-scrolls.
- Release after moving: the row drops into the gap. If its index changed, one task is saved with a new `position`.
- Release without moving more than 8 px after the lift: the menu opens.
- Rows get `select-none` and `-webkit-touch-callout: none`, so iOS shows no text selection or callout.
- Done rows don't lift and have no menu, the same as swipe.

## Menu

A `BottomSheet` titled with the task text.

- Today: Edit · Move to Later · Move to top · Delete
- Later: Edit · Do today · Move to top · Delete

Move to top is hidden on the first row. Delete is shown in the accent colour and goes through the usual undo bar. Edit opens the row's inline editor.

The `contextmenu` event (right-click, or the keyboard menu key on a focused row button) opens the same menu. That gives a keyboard and desktop route for Move to top. The browser's own menu is suppressed.

## Order model

Task gets a nullable `position` (double).

- Sort key in Today: `position ?? createdAtMs`, ascending, with ties broken by `createdAt` then `id`.
- Sort key in Later: `position ?? -createdAtMs`, ascending, so unranked Later tasks stay newest first.
- Done today: unchanged (by `createdAt`).
- Drop at index i: position = midpoint of the neighbour keys. At the top it is first key − 1000; at the bottom, last key + 1000.
- Move to Later: position = top of Later. Do today (button or menu): position = bottom of Today.
- New tasks keep `position = null`, which already lands them at the bottom of Today and the top of Later.
- Undo after delete restores the saved position.

Moves save through the existing offline task queue (`PUT /api/tasks/{id}`), so ordering works offline.

## API

- `V6__task_position.sql`: `ALTER TABLE task ADD COLUMN position DOUBLE PRECISION`.
- `TaskRequest` and `TaskResponse` gain `Double position`. The upsert writes it on insert and on update.
- The server's list order is unchanged; the client sorts.

## Testing

- `taskDates`: sorting by position and fallback, and `positionAt` (top, middle, bottom).
- API: a position round-trips and is updated.
- `TasksPage`: the contextmenu menu actions (Move to top, Move to Later, Do today, Delete with undo, Edit). Long press with fake timers: the lift, then release opens the menu.
- `useDragReorder` pure helper `dropIndex(y, midpoints)`.
- Screenshots of the lifted row and the menu.

# Habit edit sheet, change schedule, delete forever

Mock: `.superpowers/mockups/habit-delete.html` (approved)

## Edit in a sheet

The pencil on a habit opens a `BottomSheet` titled "Edit {name}" instead of the inline form. It holds the same `HabitForm` (Name, Minimum, Target, Limit minimums), with Save and Cancel.

## Change schedule (active habits only)

- Under the texts, the sheet shows the schedule in mono ("daily · since 1 Nov") and a "Change schedule" text button.
- Tapping the button expands a "New schedule" section in the same sheet: Frequency (Daily / Every N days / Weekly), plus Every when the frequency is Every N days. The section has a "Keep {current}" button that collapses it.
- While the section is open, the explanation reads: "{name} on its {current} schedule moves to Archived with its history. A new {name} starts today and keeps your {run} run going until a day is missed." When the run is 0, the last part is just "A new {name} starts today."
- The submit button becomes "Start new schedule". It is disabled while the chosen schedule equals the current one.
- Submitting saves the texts (`PUT /api/habits/{id}`), then calls `POST /api/habits/{id}/reschedule` with `{frequency, intervalDays}`.

### Server: reschedule

- The old habit must be ACTIVE (otherwise 409 INVALID_STATE). The interval is validated like create.
- In one transaction:
  1. Any check-in on the old habit with `period_start = today` moves to the new habit, so today isn't counted twice.
  2. The old habit's streak is computed: the profile's yellow limit when `yellow_cap` is on, starting from the old habit's own carried values.
  3. The old habit is archived, with its pause opened today as usual.
  4. A new habit is inserted: same profile, name, texts and yellow cap; the new frequency and interval; start = today; `carried_run` = the old current streak; `carried_yellows` = the old yellow run.
- Returns the new habit.

### Streak carry

- `V7__habit_carry.sql` adds `carried_run INT NOT NULL DEFAULT 0` and `carried_yellows INT NOT NULL DEFAULT 0`.
- `HabitTimeline.streak(maxYellows, carriedRun, carriedYellows)` starts `current` and `best` at `carriedRun` and `yellowRun` at `carriedYellows`. Any RED or GREY resets them as usual.

## Delete forever (archived only)

- Archived rows show a trash icon (lucide `Trash2`, label "Delete {name}") next to Restore.
- The icon opens a sheet titled "Delete {name}?". Body: "This deletes the habit and all its history. Past days lose its marks, and streaks are recounted without it. This can't be undone." A muted second line: "Want to keep the history? Leave it archived."
- Buttons: Cancel (outline, auto width) and "Delete forever" (accent fill, flex-1, no wrap).
- `DELETE /api/habits/{id}` returns 204 only for an ARCHIVED habit the user owns; an active or paused habit gets 409; another user's habit gets 404. Check-ins and pauses cascade.

## Testing

- API: delete (archived 204 and gone; active 409; other user 404); reschedule (old archived, new active with the same texts, today's mark moved, carried run reported by `/api/stats/streaks`, paused 409, bad interval 400); `HabitTimeline` carried streak (continues, then resets on red).
- Web: the edit sheet saves; Change schedule calls update then reschedule and the button is disabled when unchanged; delete asks for confirmation and calls DELETE.

# Profiles (Personal / Work) — design

## Goal
One login keeps two separate sets of habits and tasks, Personal and Work, and switching between them takes one tap.

## Decisions
- **Fully separate.** Every tab shows only the active profile; there is no combined view.
- **Exactly two profiles.** Personal (position 1) and Work (position 2). Both can be renamed (1–24 characters).
- **Each profile has its own streak rule** (Minimums allowed in a row). The timezone stays one setting for the whole account.
- **Work is off by default.** It's turned on in Me. Turning it off hides Work and its data; turning it back on brings everything back. While Work is off, no switcher shows and the app behaves exactly as it does today.
- **The active profile is remembered on each device** (last used). If it's missing or Work is off, the app falls back to Personal.
- **Approach A.** Data is scoped by profile on the server, and the client sends the profile on each request. The server keeps no "active profile" state.

## Data (migration V5__profiles.sql)
```
profile(id BIGSERIAL PK, user_id FK app_user ON DELETE CASCADE, position SMALLINT CHECK (position IN (1,2)),
        name VARCHAR(24) NOT NULL, max_yellows INT NOT NULL DEFAULT 2 CHECK (1..7),
        enabled BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (user_id, position))
```
- Backfill one Personal row per existing user, copying `app_user.max_yellows`.
- `habit.profile_id` and `task.profile_id`: BIGINT NOT NULL, referencing profile, indexed. Existing rows are backfilled to the user's Personal profile.
- `app_user.max_yellows` is dropped once it has been copied.
- Signup creates the Personal profile.

## API
- `GET /api/auth/me` adds `profiles: [{id, position, name, maxYellows, enabled}]`, ordered by position. Work appears only after it has been turned on at least once. `maxYellows` on Me stays and mirrors Personal, for older clients.
- `PUT /api/auth/me {maxYellows}` keeps working for older clients and updates Personal.
- Profile-scoped calls take `?profile=<id>`:
  - `GET /api/habits`, `POST /api/habits`;
  - `GET /api/tasks`, `PUT /api/tasks/{id}` (the profile is used only when the task is first created; an existing task keeps its profile);
  - `GET /api/stats/week|month|streaks`.
- A missing `?profile=` means Personal, so old cached clients keep working.
- A profile that belongs to another user, or a Work profile that's turned off, returns 404.
- Calls that address an existing habit or task by id (edit, pause, archive, check-ins, task delete) don't change; ownership is still checked through the user.
- `PATCH /api/profiles/{id} {name?, maxYellows?}` returns the profile.
- `PUT /api/profiles/work {enabled: boolean}` creates the Work profile (named "Work", streak rule 2) on first enable, otherwise sets `enabled`. It returns the profile.
- Streaks use each habit's profile `max_yellows`, together with that habit's `yellowCap`.

## Web
- **Profile state.** `useProfile()` returns `{active, profiles, setActive}`. The active id is saved in localStorage under `chronos.profile` and cleared on logout. It resolves to Personal when the saved id isn't an enabled profile. A helper `withProfile(path)` appends `?profile=`.
- **Cache.** Query keys for habits, tasks and stats include the profile id, e.g. `['habits', pid, status]`. The `['stats']` and `['habits']` invalidation prefixes still match. Switching shows the cached data for that profile right away.
- **Offline queue.** Habits and tasks carry `profileId`. A queued task change sends its own task's `profileId`, so it lands in the right profile after a switch.
- **ProfileSwitch (A2).** Two small uppercase labels (11px, 600, 0.2em tracking). The active one is ink with the 2px accent underline used by the tab bar; the other is `muted` (DESIGN.md keeps text off `faint`). Each label has a tap target of at least 44px. It's rendered only when Work is enabled, and it has `role="group"` with `aria-pressed` on each label.
  - Today: in the right header column above the month, so the header height doesn't change.
  - Tasks and Progress: on the right of the eyebrow line (Tasks keeps its "x of y done" count on the title row).
- **Me → Profile section** (top of Me):
  - the switch, as two equal buttons;
  - a "Work profile" on/off toggle;
  - "Rename" for the active profile;
  - "Minimums allowed in a row" for the active profile (moved here from the Streak rule section, which is removed).
  - The habit management links below act on the active profile.
- Switching closes any open picker or sheet and keeps the current tab.
- **Onboarding** is unchanged; new accounts start in Personal, and the playground stepper writes Personal's streak rule.

## Errors
- If Work is turned off on another device, the refreshed Me no longer lists it as enabled, so the active profile resolves back to Personal.
- A rename that fails validation shows the existing inline field error.

## Testing
- API integration:
  - Personal and Work habits, tasks and stats are kept apart.
  - A missing `?profile=` means Personal.
  - Another user's profile → 404; a Work profile that's turned off → 404.
  - Turning Work on, off and on again keeps its data.
  - The streak rule is applied per profile.
  - `PUT /api/tasks/{id}` doesn't move an existing task.
- Web:
  - ProfileSwitch is hidden when Work is off and switches the active profile.
  - Query keys and URLs carry the profile.
  - The saved id falls back to Personal.
  - The Me Profile section toggles Work, renames, and edits the streak rule.

## Out of scope
More than two profiles, a combined view, moving a habit between profiles, and switching automatically on a schedule.

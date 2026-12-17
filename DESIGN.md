---
name: No Reds
description: A habit tracker drawn as a tear-off calendar pad, light paper bound in dark board, with ink marks and rubber stamps.
colors:
  paper: "#f7f3ea"
  paper-2: "#e9e2d4"
  binding: "#2c2a27"
  on-binding: "#f7f3ea"
  ink: "#1d1b18"
  muted: "#665e53"
  faint: "#a89f8f"
  ring: "#857d70"
  rule: "#e3dbcb"
  rule-2: "#d6ccb9"
  accent: "#b0361f"
  cell-green: "#1a7a43"
  cell-yellow: "#c08a00"
  yellow-ink: "#8a6200"
  wash-green: "#c6d8c5"
  wash-yellow: "#e6d4a4"
  wash-green-ink: "#146236"
  wash-yellow-ink: "#6e4e00"
  cell-red: "#c4391f"
  score-0: "#c4391f"
  score-1: "#d9761a"
  score-2: "#c08a00"
  score-3: "#7a9a2a"
  score-4: "#1a7a43"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "78px"
    fontWeight: 700
    lineHeight: 0.85
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Bricolage Grotesque, Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  title-sm:
    fontFamily: "Bricolage Grotesque, Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  control:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  meta:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    fontFeature: "tnum"
  stamp:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 500
    letterSpacing: "0.14em"
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.22em"
rounded:
  none: "0px"
  stamp: "6px"
  button: "8px"
  full: "9999px"
spacing:
  row: "16px"
  section-gap: "28px"
  section-pad: "20px"
  sheet-x: "24px"
  sheet-x-md: "40px"
  touch: "44px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  button-text:
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    height: "44px"
  button-icon:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "44px"
  button-icon-hover:
    backgroundColor: "{colors.paper-2}"
  input-underline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "10px 0"
  tab-bar:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.muted}"
    typography: "{typography.control}"
    height: "60px"
  tab-bar-active:
    textColor: "{colors.ink}"
  done-row-target:
    backgroundColor: "{colors.wash-green}"
    textColor: "{colors.wash-green-ink}"
    typography: "{typography.stamp}"
    padding: "10px 20px"
  done-row-minimum:
    backgroundColor: "{colors.wash-yellow}"
    textColor: "{colors.wash-yellow-ink}"
    typography: "{typography.stamp}"
    padding: "10px 20px"
  score-day:
    rounded: "{rounded.full}"
    size: "34px"
  score-day-full:
    backgroundColor: "{colors.score-4}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    size: "34px"
---

# Design System: No Reds

## Overview

**Creative North Star: "The Tear-off Calendar Pad"**

Every screen is one sheet torn from a desk calendar. A dark binding board runs across the top with a row of punched holes; below it hangs a single warm paper sheet with a perforated top edge and a thin stack of sheets showing underneath. Nothing floats on the sheet. Content is set straight onto the paper and divided the way a ledger is divided, with hairline rules, so the whole app reads as printed matter that a person marks by hand.

The marks carry the meaning. A habit's day is a filled dot (Target), a half-filled dot (Minimum), an ✕ (Missed), or an empty circle (open or still ahead). A habit that is done on Today gets a soft wash of its mark's colour and a small mono label. Display type is an ink-trapped workshop grotesque for dates, names and numerals; the interface is a quiet grotesque; anything counted, timed or stamped is in a date-stamp mono.

The palette is quiet paper and ink, with colour reserved for the marks themselves and one brick-red accent for orientation (today, the active tab, section labels). Density is calm and single-column on phones, with generous ruled rows and 44 px touch targets throughout.

**Key Characteristics:**
- One paper sheet per screen under a punched binding; no cards, no boxes inside it.
- Sections and rows separated only by 1 px rules.
- State is always a shape (● ◐ ✕ ○), never colour alone.
- Display grotesque for names and numerals, sans for interface, mono for meta, counts and stamps.
- Light only (`color-scheme: light`); no glows, no blur.

## Colors

Warm off-white paper and near-black ink, with mark colours that look like stamp-pad inks and a single brick-red accent.

### Primary
- **Brick Accent** (accent): today's column tint (at 6%) and letter, the 1.5 px ring around today on the month calendar, the active tab underline, the active Week/Month underline, section labels, urgent countdowns, the account initial stamp, the PAUSED stamp, and Log out.

### Secondary (mark inks)
- **Ledger Green** (cell-green): Target dots, Target counts and lines.
- **Mustard Fill** (cell-yellow): the filled half of a Minimum dot. Graphics only.
- **Mustard Ink** (yellow-ink): Minimum text, the outline of Minimum dots, the "restarts streak" warning.
- **Done washes** (wash-green, wash-yellow, with wash-green-ink and wash-yellow-ink for the label): the background of a done row on Today. Light washes are green at 22% and mustard at 30% over paper; dark ones are 10% and 14%. The label inks keep ≥ 4.5:1 on their wash, and the streak line and note on a wash use ink at 75%.
- **Correction Red** (cell-red): the Missed ✕, Missed counts, inline errors.

### Tertiary (score scale)
- **Daily Score Ramp** (score-0 → score-4): the month wall calendar, red through orange, mustard and olive to green. Steps 0–3 are tinted at 30% behind ink numerals; step 4 is solid with paper numerals.

### Neutral
- **Sheet Paper** (paper): the page sheet, dialogs and the cell picker.
- **Underleaf** (paper-2): the body behind the sheet, the mobile tab bar, the holes punched in the binding, pressed states on icon and choice buttons.
- **Binding Board** (binding): the top strip and PWA theme colour; at 45% it is the backdrop behind sheets and dialogs.
- **Binding Type** (on-binding): the wordmark and desktop tabs on the binding. It stays light in both themes.
- **Ink** (ink): primary text, filled buttons, focus outlines.
- **Pencil** (muted): secondary text, notes, inactive tabs, meta lines.
- **Faint Pencil** (faint): decorative only, never text: dashed dividers between Today's choice buttons, the paused dash, the month calendar's unmarked-day ring, and the strikethrough line on done tasks.
- **Ring** (ring): the open-today circle.
- **Rule** (rule): row separators.
- **Rule Heavy** (rule-2): section separators, input underlines, outline-button borders, future-day circles, the hatched unmarked share.

### Named Rules
**The Ink-Only Text Rule.** Text uses ink, muted, accent, cell-green, yellow-ink or cell-red, each at least 4.5:1 on paper. Text never uses cell-yellow or faint.

**The Colour Belongs to Marks Rule.** Green, mustard and red appear only on marks, stamps, counts, the score scale and the done-row washes. Chrome and surfaces stay paper, ink and rules.

### Dark theme ("Lamplight")
The same pad read under a lamp: warm charcoal paper, not black, and cream ink. Only the token values change. Every component uses the same roles, so nothing is restyled per screen.
- **Values:** paper `#1d1b18`, paper-2 `#28251f`, binding `#0e0d0b`, on-binding `#efe8da`, ink `#efe8da`, muted `#a99f8e`, faint `#6f675a`, ring `#8c8375`, rule `#2d2a25`, rule-2 `#3b3730`, accent `#e8694d`, cell-green `#3fae6a`, cell-yellow `#d9a21f`, yellow-ink `#e2b13e`, cell-red `#ee6548`, and score-0..4 `#ee6548` `#e98a3a` `#d9a21f` `#97b843` `#3fae6a`. Each text colour stays at or above 4.5:1 on paper.
- **Mechanism:** the overrides live in `:root[data-theme='dark']` in `@layer base` with `color-scheme: dark`. The stacked sheet edges and the select chevron each have a dark variant.
- **Choice:** a System / Light / Dark segmented control under Appearance on Me. The active segment is filled ink. It is stored per device in localStorage `theme`, and System removes the key and follows `prefers-color-scheme` live.
- **No flash:** an inline script in `index.html` sets `data-theme` and the `theme-color` meta (`#2c2a27` light, `#0e0d0b` dark) before first paint.

## Typography

**Display Font:** Bricolage Grotesque (variable, optical sizes; with Hanken Grotesk, system-ui)
**Body Font:** Hanken Grotesk (with ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono (with ui-monospace, Menlo)

**Character:** A workshop grotesque. Bricolage's ink traps and optical sizes give the big printed things (dates, names, numerals) a hand-cut, letterpress feel while staying legible small; Hanken Grotesk is a quiet, open interface face; Geist Mono reads like a date stamp, with clean tabular figures. All three are self-hosted through `@fontsource` (Bricolage as the `opsz` variable font, latin subset), and the body sets tabular numerals so ticking countdowns don't jitter.

### Hierarchy
- **Display** (Bricolage 700, 54–78 px, line-height 0.85–1, −0.04em): today's date numeral (78 px), the large % Target figure (54 px), the account stepper value (40 px).
- **Headline** (Bricolage 600, 29–38 px, line-height ~1.05, −0.03em): page titles ("Habits", the username), the sign-in headline.
- **Title** (Bricolage 600, 15–26 px, tight, −0.03em): habit names (20 px on Today, 16–19 px in grids and lists), the Today hero headline (17 px), sheet titles (26 px), week and month navigation; streak numbers in 700.
- **Body** (Hanken Grotesk 400–600, 14–16 px): sentences, notes, buttons (15 px, 600 for ink buttons), choice buttons (14 px, 500). Inputs are 16 px.
- **Meta** (Geist Mono 400–500, 11–13 px): streak lines, frequencies, countdowns, counts, legends and stamps (13 px, 0.14em, capitals).
- **Label / eyebrow** (Hanken Grotesk 600, 10–11 px, uppercase, 0.14–0.22em): used both above a page title ("Your pad", "Progress", "Account", Today's weekday) and as the heading of a ruled section ("Streaks", "Daily score", "Timezone"), in accent; weekday letters over grid columns, in muted.

### Named Rules
**The Two Weight Display Rule.** `font-display` defaults to Bricolage 600 at −0.03em. Big numerals (date, % Target, stepper, streak counts) step up to 700 at −0.04em. Nothing lighter than 600 and nothing heavier than 700; the display face is never set for sentences.

**The Mono Means Measured Rule.** Anything counted, timed or stamped is mono. Names and prose are never mono.

## Layout

A single sheet, centred, capped at 1080 px. Sheet padding is 24 px on phones and 40 px from `md` up; the top padding is 28 px (40 px on desktop). Content stacks in one column on phones; sections follow one another with a 28 px gap above a `rule-2` line and 20 px below it. Rows inside a section are about 16 px top and bottom, divided by `rule`. Today's habit rows are tighter: 10 px top and bottom, 2 px from name to streak line, 4 px above the mark buttons (still 44 px tall).

On phones a fixed 60 px tab bar sits at the bottom (plus the safe-area inset), and the sheet pads 88 px at the bottom to clear it. From `md` up the tab bar disappears; the binding grows to 56 px and carries the display wordmark and the four text tabs, and the binding's punched holes are dropped. Today adds a side column on `lg` separated by a vertical rule.

Grids are seven columns, Monday first. Every tappable thing is at least 44 px tall (44 × 44 for icon buttons).

## Elevation & Depth

Flat. Depth is told through paper, not light: the sheet sits on `paper-2`, its stacked edges are five hard 2 px offset bands below it, and its top edge is perforated against the binding. Nothing on the sheet itself casts a shadow. Overlays (dialogs, the cell picker) are another paper sheet over a 45% binding wash; dialogs and the small floating notices that sit above the sheet carry a soft shadow so they read as lifted.

### Shadow Vocabulary
- **Sheet stack** (`box-shadow: 0 2px 0 #ddd5c4, 0 4px 0 #f1ebdf, 0 6px 0 #d8cfbe, 0 8px 0 #efe8da, 0 10px 0 #d3c9b6`): only under the main sheet, to show the pad's remaining pages.
- **Stamp double rule** (`box-shadow: inset 0 0 0 2px paper, inset 0 0 0 3.5px currentColor`): the inner rule of every rubber stamp; not depth.
- **Floating pill** (`box-shadow: 0 6px 18px rgb(29 27 24 / 0.25)`): the phone "+ New habit" pill, which floats above the tab bar; removed from `md` up.
- **Dialog lift** (`box-shadow: 0 20px 50px rgb(29 27 24 / 0.25)`): the yellow-limit dialog and the Account confirm dialog.
- **Notice lift** (`box-shadow: 0 8px 24px rgb(29 27 24 / 0.3)`): the sync toast and the desktop waking notice, both ink pills over the sheet.
- **Refresh chip** (`box-shadow: 0 6px 18px rgb(29 27 24 / 0.18)`): the "Offline" note when you pull to refresh without a connection.

### Named Rules
**The Paper Not Light Rule.** Depth comes from paper layers, perforations and stacked edges. No glows, no blur, no soft card shadows on the sheet; soft shadows are reserved for things floating above it.

## Shapes

Mostly square and ruled: rows and sections have no corners at all, and inputs are a single underline. Rounding is kept for things a hand would hold or press: 8 px on ink and outline buttons, 6 px on stamps and desktop done rows, full circles for icon buttons, marks, score days and the floating pill. Repeating patterns are drawn with gradients: punched holes (22 px pitch), the perforation (10 px pitch), and 45° hatching for unmarked or paused stretches. Week lines and period brackets are 1.5 px.

## Components

### Buttons
Plain and pressable, like a pen on paper.
- **Shape:** gently rounded (8 px); icon buttons are circles.
- **Ink:** ink fill, paper text, 15 px Hanken Grotesk 600, 20 px side padding, 44 px tall; hover drops to 90% opacity. The default for saving and submitting.
- **Outline:** a 1.5 px `rule-2` border with ink text, 500 weight. For the secondary choice beside an ink button ("Use this device").
- **Text:** ink text with a 2 px `rule-2` underline offset 6 px, turning ink on hover. For low-key actions and empty-state links.
- **Icon:** 44 px circle, ink line icon, `paper-2` fill on hover and press.
- **Focus:** buttons and links show a 2 px ink outline with a 2 px offset. Underline inputs and the frequency select drop the outline (`focus:outline-none`) and show focus by their underline turning ink.
- **Disabled:** 50% opacity (icon buttons 40%).

### Inputs / Fields
- **Style:** no box; a 1 px `rule-2` underline, transparent background, 16 px ink text, muted placeholder.
- **Focus:** the underline turns ink.
- **Error:** a short line of cell-red text below the field.

### Navigation
- **Phone:** a `paper-2` bar with four text tabs in the order Today · Tasks · Progress · Me, in 13 px Hanken Grotesk 600, no icons. Inactive tabs are muted; the active one is ink with a 2 px accent underline.
- **Desktop:** the same four tabs in the binding, on-binding at 65% when inactive and full on-binding with an accent underline when active.
- **Manage habits** is reached from Me (an outline button on the Me sheet opens `/habits`), not a tab; Me stays lit while it is open.
- **Habit edit** opens a bottom sheet ("Edit {name}") with the texts and the yellow limit, then the schedule in mono (its date part reads "starts Mon 21 Dec" while the habit hasn't begun, as on the Habits list, else "since 21 Nov") with a "Change schedule" text button (active habits only). That button expands a "New schedule" section in the same sheet (never a sheet on a sheet). It explains that the old habit moves to Archived and a new one starts today, keeping the run. The submit becomes "Start new schedule", disabled until the schedule differs, and "Keep {current}" collapses it. Archived rows add a trash icon before Restore. It opens a "Delete {name}?" sheet with an outline Cancel and an accent-filled "Delete forever" that fills the rest of the row.
- **Habit order** is set only on the Habits page: Current rows stack a muted ↑/↓ pair under the Archive button (faded at the ends; archived rows have none). That one order drives Today, Week, Month and Streaks.
- **View toggles** (Week / Month) use the same text-and-underline pattern. Habit frequency is a native `<select>` on an underline with a chevron (`.select-chevron`), not a toggle.

### Marks
The pad's alphabet, drawn as 16 px SVG and always paired with a text label.
- **Target:** solid cell-green dot.
- **Minimum:** paper dot with a 1.6 px yellow-ink outline, left half filled cell-yellow.
- **Missed:** cell-red ✕, 2.2 px round-capped strokes.
- **Open:** paper circle with a 1.5 px ring stroke.
- **Future:** paper circle with a 1.2 px rule-2 stroke.
- **Paused:** a short faint dash.
- **Not due:** nothing.
- **Bright and dim:** in each row, every Missed mark is at full strength, and so is everything after the last Missed. Non-Missed marks before the last Missed drop to 30%.
- **Runs:** adjacent daily marks are joined by a 1.5 px line in the mark's colour; longer periods are a 1.5 px bracket with end ticks and the dot centred on it.

### Binding holes (status light)
On phones the binding's punched holes double as the app's status light, drawn as an overlay on the same 22px grid so nothing moves. In priority order: **offline**, every hole becomes a still ring; **pull to refresh**, holes darken to `muted` one by one from the left as you pull, then a **ripple** (a soft 132px band crossing the row every 1.4s) runs while it refreshes; **uploading** changes shows the same ripple from the moment a save starts (screen readers get "Syncing N…"); **server waking** (a request pending over 3s) makes the whole row breathe over 2.4s. Reduced motion holds the ripple and breathing as a still 55% dim. The desktop binding has no holes, so desktop keeps the "Offline" date-line note and the waking toast.

### Done row
A habit marked Target or Minimum on Today becomes a washed row: wash-green or wash-yellow behind it and a 1 px paper gap between rows. There is no visible level label: the wash says which, and "Target hit" / "Minimum done" stay for screen readers. On phones the wash bleeds 20 px past the content to the tab pane's edges; from `md` up it is a tile with a 6 px radius and 12 px of side padding. Onboarding's practice row keeps the TARGET / MINIMUM stamp and its 240 ms press.

**Earned seal and progress track.** Every Today row, open or done, shows its last streak milestone (3, 7, 15, 30, then every 30) as a small round seal at the right end: 38 px (44 px from 30), −8°, 92% opacity, always `cell-green`, with a second ring from 15. Under the streak line, a 4 px track spans 62% of the text column from the last milestone to the next, with both numbers in mono 10 px `faint` at its ends; the fill is `cell-green` (`yellow-ink` on a Minimum row), and on a wash the ground and numbers are the wash ink at 16% and 60%. A streak of 0 has no seal and a 0 → 3 track. Right after a tap the row shows the predicted streak (`streak + 1`) until the server's refresh.

**Tear-off slip.** A Target or Minimum tap on Today moves the row into Done at once. A copy of the row, the slip, stays where it was: the stamp thuds onto it (420 ms, scale 2.1 and −9° to rest, an ink ring spreading over 520 ms, a 1.5 px dip), then after 460 ms it peels away (520 ms, rotating to 9° about its top-left, dropping 220 px, fading out) with a torn top edge and a soft shadow. The rows below slide up together (FLIP, 300 ms). Slips never take taps, and the picker, voice, Week view and Missed draw none.

**Milestone seal.** When the tap reaches a milestone, the slip gets a round rubber seal instead of the stamp, green for Target and mustard for Minimum, with the number in Bricolage 700 and "DAYS UNBROKEN" / "WEEKS UNBROKEN" / "IN A ROW" around the ring. It grows with the tier and holds the slip longer: 3 → 54 px, 1.3 s; 7 → 66 px, 1.6 s; 15 → 74 px with a double ring, 1.9 s; 30 and every 30 after → 112 px hanging off the slip with 26 paper bits of confetti, 2.4 s. The row's small seal lands in Done as the slip peels, and its track refills from empty. Each habit's period celebrates once, and only when the streak is certain (no marks for it still waiting to sync). A polite live region says "Read 20 pages, 7 days unbroken."

Under reduced motion there is no slip, slide, confetti or refill; the seal and track simply change.

### Today hero
Under the Today header there is a row of 96 px panels, 10 px apart, radius 10 px, that you can swipe through. On phones it reaches the pane edges like done rows. The order is fixed, and a panel only shows when it has something to say:
- **Comeback** (`wash-yellow`) appears for an open habit whose streak broke after reaching 3. It reads "Start {name} again · Best was 21 days." It shows up to 5 of this week's closed marks as dots, then a dashed dot for today, and has a dashed "1 DAY" ring on the right.
- **Streak** (`wash-green`) takes the first of these that applies: a seal today's mark would earn, the longest open streak to keep going, every streak safe, or the first seal at 3. It has a streak track and a 58 px seal rotated −10°.
- **Today** (paper with a `rule-2` border) shows the day summary's headline and line, a 5 px segment per habit, and a ring of green, yellow and red arcs around "marked/total".
- **Tasks** (paper with a `rule-2` border) links to Tasks. It shows how many are left and the task that has waited longest, round dots that match the task checkboxes, and a green "done/total" ring.

Kickers are 9.5 px, 600 weight, uppercase. Headlines are Bricolage 600 at 17 px (line height 1.25, so descenders aren't clipped) and lines are 13 px, each on one line and cut off with an ellipsis. The hero advances every 6 s and loops; the active dot widens to 26 px and fills with ink over that time. A swipe or a dot tap pauses it for 12 s, and swiping on it never switches tabs. Hover, keyboard focus or a hidden tab holds it. Reduced motion stops it.

### Starting soon
When an active habit's start date is still ahead, Today ends with a "Starting soon" section after Done. It is derived on the device from the saved habits list, so it works offline. The heading is styled like the Done heading (11px, 600, 0.22em, uppercase, muted) with the same 24px above and 10px below. Each habit gets one ruled row, soonest first: the name in Bricolage 17px ink, and on the right the start in mono 12px muted, "tomorrow" or "Mon 21 Dec". Rows are not interactive. When every habit is upcoming, Today shows only the header, the hero's Tasks panel if there are tasks, and this section: no habit panels, no empty state, no Speak button.

### Rubber Stamp
A 2.5 px border with a 6 px radius and an inner rule. It frames the accent initial on Me and the small PAUSED stamp on Habits.

### Choice Row
Today's open row: a display name, a mono streak line, then three equal 44 px buttons, "● Target", "◐ Minimum", "✕ Missed", split by dashed faint dividers, with `paper-2` on press.

### Task row
An 18px circle that matches the habit marks: an open `ring` circle until done, then the solid green Target circle. The text is Hanken 15px (the add and edit inputs stay 16px so iOS doesn't zoom). Done rows turn `muted` and are struck through with a `faint` 1px line drawn left to right over 280ms like a pen stroke (line by line when the text wraps; rows loaded already done don't animate), and sink below open rows. The carry-over age is mono 12px muted ("carried 3 days"). Later rows have a dashed `ring` circle and a "Do today" text button. Swiping left shows an ink panel ("Move to Later", then "Delete"; Later rows show only "Delete"), and deleting shows an Undo bar for 5s. While a row is being edited, "Later" (open rows) and "Delete" text buttons follow the input, so mouse, keyboard and screen-reader users can do the same without a swipe. The add field ends in a plus; while it is open, Today/Later pill chips appear under it with an ink "Add" button at the right end of that row. The button is disabled until there is text. Adding clears the field and keeps focus (and the keyboard) for the next task, and Enter does the same.

Holding an open row (or a Later row) for 0.4s lifts it: scale 1.02, 8px corners, a soft `0 14px 30px` shadow, and a 10ms vibration where supported. Dragging moves it while the rows in between slide 150ms to open the gap; near the screen edge the page scrolls. Letting go in place opens the row menu, a bottom sheet titled with the task: Edit, Move to Later (or Do today), Move to top (not on the first row), and Delete in `accent`. Right-click or the menu key opens the same sheet. Order is kept per list (Today, Later); new tasks go to the bottom of Today or the top of Later, and done rows don't move.

### Done history
When something was done in the last 30 days (before today), Tasks ends with a ruled link row: "Done" in Hanken 15px semibold, and on the right "N in 30 days" in mono 12px muted with a chevron. It opens the Done page (`/tasks/done`), which has a "‹ Tasks" back link, a "Last 30 days" eyebrow with the profile switch, and "Done" with a mono count. The Tasks tab stays lit. Tasks are grouped by day, newest first. Each day has a Bricolage 17px heading ("Yesterday", then "Tue 24 Nov") with a mono count over a `rule-2` line. Rows are task rows with a solid green circle and unstruck ink text; the carry note is computed against the day the task was done. Tapping the circle un-ticks the task and moves it to the bottom of today ("Moved to today", Undo). Holding for 0.4s, or right-clicking, opens a sheet: Not done, back to today; Do again today (a new copy, "Added to today"); and Delete in `accent`. None of these lift or drag the row. A centred mono footnote says done tasks older than 30 days are cleared; the server deletes them when tasks are read.

### Locked marks (read-only picker)

The API allows changes only within the last 7 days. Older Target, Minimum, Missed and unmarked cells in Week view still open the cell picker, but read-only: the name, period and streak line, then one ruled row with the mark (18px), its label and hint, the note in 15px ink, and a mono 12px muted line, "Older than 7 days, so it can't be changed." There are no choice buttons, Clear or note field. Future and not-due cells stay untappable.

### First load (`PageLoading`)

When a page has nothing cached, it shows ruled skeleton rows in the shape of its list: a 40px paper-2 circle and two paper-2 bars over a rule line, with a soft pulse that reduced motion stops. A screen-reader "Loading…" is the status text. Offline, the "Connect to load…" line sits above the rows. Long waits are explained by the Shell (the binding's holes breathing on phones, the "Waking the server…" toast on desktop), not by the page.

### Voice marking ("Speak")
Today (when there are habits) and Tasks have a 56px round ink FAB showing only a lucide mic (named "Speak" for screen readers), in the New habit button's place above the tab bar (`md:` bottom-right corner). A 64px spacer below the content keeps the last row clear of it. Tapping it starts the browser's speech recognition inside the tap and opens a "Listening…" sheet: an 80px `accent` circle with a mic that pulses (motion-safe), settled words in Bricolage 21px ink with the still-guessed words in `muted`, a hint, then "Done talking" (ink) and Cancel. Listening stops after a 2.5s pause. When the browser can't listen (no API, mic blocked, offline), the "Say it" sheet opens instead: a text field ("What happened today"), a hint to use the keyboard's own mic, a `paper-2` box of mono examples, then Check and Cancel. If voice was refused, the sheet says "Voice isn’t available here. Use your keyboard’s mic instead."

Both lead to "Is this right?": the transcript in mono 12px muted between curly quotes, then ruled rows with the name in Bricolage 17px and a mono kind ("habit", "task", "new task", "no match") and a 44px pill on the right. Habit pills show the mark and its colour and cycle Target → Minimum → Missed. Task pills toggle Done ↔ Skip (dashed, muted). New tasks show an ink "Adding" pill. Unmatched text is muted, in quotes, with an outline "Add as task" pill that turns into "Adding". "Save N" (ink, counts what will be saved) and "Try again" end the sheet. Saving goes through the same offline queues as tapping, closes the sheet and shows a "Saved N" Undo bar that reverts every change. Matching is on the device: mark words (done/half/skip and friends), fuzzy names, "add …" for new tasks. A "missed" task is left alone.

### App badge
Me › Appearance ends with a ruled "Badge on app icon" row (Hanken 15px semibold, a 12px muted hint, and a Switch). It is off by default and saved on the device. While it's on, a mono 12px muted line shows the count ("5 now · 2 habits, 3 tasks"), and the app icon shows the same number: unmarked habit periods plus open tasks today in the active profile, cleared at 0. The number updates whenever the app is open or syncs; with the app closed it keeps the last number. On iPhone (Home Screen app) turning it on first asks for notification permission, because iOS only shows badges for apps that may notify; No Reds sends no notifications. Where it can't work, the switch is disabled with a 13px reason: Android ("Android doesn’t show badges for web apps."), iPhone Safari (add to the Home Screen first), other browsers (install the app), and, in `accent`, iPhone with notifications refused (where to turn them on).

### Profile switch
Shown only while the Work profile is on. Two uppercase labels (11px, 600, 0.2em tracking) with the tab bar's language: the active profile is ink over a 2px accent underline, the other is `muted`. Each label has a 44px tap target, and negative margins keep its row from growing. On Today it sits above the month in the right header column; on Tasks and Progress it sits at the right end of the eyebrow line. Me shows it on its "Account" eyebrow line too. Me's order is Habits, Streak rule (for the active profile, named on the right while Work is on), Timezone, Profiles (a Rename row per profile while Work is on, then the "Work profile" switch), and a "Change password ›" row that opens a bottom sheet. Switching remounts the tab, so any open picker or sheet closes.

### Switch
An on/off pill (46×28): ink track when on, `rule-2` when off, with a paper knob. `role="switch"` with a 44px tap target. Used for settings that apply at once, like "Work profile".

### Progress
Week and Month have no headline: the Week/Month toggle sits right under the "Progress" eyebrow. Week rows show only the habit name (no frequency line) and are 44 px tall, so with about five habits the Streaks section fits on a phone screen without scrolling. Neither view has a % distribution bar.

### Streaks List
A ruled section under the week (and in Today's desktop sidebar). The heading row is the "Streaks" eyebrow with three muted 11px column labels on the right: Now, Seal, Best. Each 48 px row shows the name in 18px display, the current streak as a 22px bold numeral (45% opacity at 0), the seal for the current streak in `cell-green` and the best seal ever reached in `muted` at 75%. Both seals are 30 px, at −8°, using Today's row seal (3, 7, 15, 30, then every 30; a second ring from 15). Without a seal there's a dashed `rule-2` ring. Rows follow the habit order.

### Daily Score Calendar
A seven-column wall calendar of 34 px circles with 15 px display numerals in their score colour (see Colors); unmarked, today and future days are empty rings. Today also gets a 1.5 px `accent` outline, offset 2 px.

### Onboarding (/welcome)
Eight screens on a single sheet under the binding, with no tab bar: Welcome, Why it works, Goals, Two levels, Try it, Progress, Install (left out when already installed) and Tasks. The top row has dots (the current one is an 18px ink pill) and a muted "Skip" on the first two screens only; Skip jumps to Goals. Each screen has an accent label, a display heading (34px, or 30px for long ones) that takes focus on arrival, and a full-width ink button pinned to the bottom, with an optional mono footnote. Welcome loops a week hero (marks pop in, links draw, the 7 seal lands), static under reduced motion. Goals is a two-column grid of starter cards ("from {minimum}" in mono) that turn ink when picked, max 3, plus a dashed "Add your own" field. Two levels shows a Minimum and Target underline input per pick; habits are created here. Try it, Progress and Tasks are practice: they reuse the real row wash, stamp, week marks, streak table and task strike with local state only, and say "practice only · nothing is saved". Hints are accent "→" lines.

## Do's and Don'ts

### Do:
- **Do** put each screen on one paper sheet under the binding, with sections divided by `rule-2` lines and rows by `rule` lines.
- **Do** draw every state as its shape (● ◐ ✕ ○) and pair it with a word; the user-facing words are Target, Minimum and Missed.
- **Do** set names and numerals in Bricolage Grotesque (600, numerals 700), interface in Hanken Grotesk, and counts, times and stamps in Geist Mono.
- **Do** keep every touch target at least 44 px and show the 2 px ink focus outline.
- **Do** keep Missed marks bright and dim the earlier marks (30%) before the last Missed in a row.
- **Do** let reduced motion stop every animation.

### Don't:
- **Don't** put cards, rounded boxes, background panels, glows or backdrop blur on the sheet.
- **Don't** use cell-yellow or faint for text; Minimum text is yellow-ink.
- **Don't** use "yellow" or "green" in copy; "red" appears only in "No red" / "off red".
- **Don't** set Bricolage below 600, above 700, or for sentences.
- **Don't** add a second accent colour, or a dark theme other than Lamplight.

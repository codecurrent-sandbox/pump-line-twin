---
name: PX-200 line twin
description: An illustrated isometric shop floor where every quality gate is a sign carrying its requirement ID.
colors:
  teal: "#0f9f8f"
  teal-ink: "#0b7a6d"
  teal-soft: "#dcf5ee"
  red: "#dc2626"
  red-ink: "#b91c1c"
  red-soft: "#fde2e2"
  red-wash: "#fff5f5"
  red-line: "#fca5a5"
  amber: "#d97706"
  amber-signal: "#f59e0b"
  amber-soft: "#fef3c7"
  blue: "#1d4ed8"
  ink: "#17202b"
  ink-2: "#5b6878"
  surface: "#ffffff"
  floor: "#f4f6f8"
  line: "#d5dce4"
  divider: "#e8edf2"
  indicator-off: "#c5ccd5"
  floor-grid: "#e3e8ed"
  walkway-tape: "#facc15"
  belt-charcoal: "#2a303a"
  carton-kraft: "#e7cfa5"
  pallet-wood: "#d9a066"
  lamp-green: "#22c55e"
typography:
  display:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 750
    letterSpacing: "-0.02em"
    fontFeature: '"tnum"'
  headline:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 750
    letterSpacing: "-0.01em"
  title:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
  control:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 650
  body:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  label:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
  caption:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  chip:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
  mono:
    fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "12.5px"
    fontWeight: 400
  req-id:
    fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 700
  area-label:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
  callout-name:
    fontFamily: "-apple-system, 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 750
  gate-sign:
    fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "16px"
    fontWeight: 800
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  xxl: "14px"
  full: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  xxl: "16px"
components:
  tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  tag-warn:
    textColor: "{colors.amber}"
  tag-env-prod:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.surface}"
  tag-env-dev:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.surface}"
  tag-new-build:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.display}"
    rounded: "{rounded.xl}"
    padding: "10px 16px 12px"
  kpi-card-warn:
    textColor: "{colors.red-ink}"
  kpi-card-bad:
    backgroundColor: "{colors.red-soft}"
    textColor: "{colors.red-ink}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xxl}"
    padding: "14px 16px"
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-hover:
    backgroundColor: "#f1f4f7"
  button-toggle-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  chip-pass:
    backgroundColor: "{colors.teal-soft}"
    textColor: "{colors.teal-ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  chip-fail:
    backgroundColor: "{colors.red-soft}"
    textColor: "{colors.red-ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  chip-in-process:
    backgroundColor: "#e0ecff"
    textColor: "{colors.blue}"
    typography: "{typography.chip}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  chip-new:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
    typography: "{typography.chip}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  req-tag:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-ink}"
    typography: "{typography.req-id}"
    rounded: "{rounded.sm}"
    padding: "1px 6px"
  list-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 6px"
  list-row-hover:
    backgroundColor: "{colors.floor}"
  list-row-selected:
    backgroundColor: "#e6f6f3"
  wash-block:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-ink}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
  gate-sign:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red-ink}"
    typography: "{typography.gate-sign}"
    rounded: "7px"
    height: "32px"
  gate-sign-new:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
  callout-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.callout-name}"
    rounded: "{rounded.lg}"
    width: "156px"
  status-dot:
    backgroundColor: "{colors.indicator-off}"
    rounded: "{rounded.full}"
    size: "10px"
  status-dot-running:
    backgroundColor: "{colors.teal}"
  status-dot-blocked:
    backgroundColor: "{colors.amber}"
  status-dot-down:
    backgroundColor: "{colors.red}"
  status-blocked:
    backgroundColor: "{colors.amber-soft}"
    textColor: "#92400e"
    rounded: "{rounded.full}"
    height: "22px"
    width: "60px"
  status-down:
    backgroundColor: "{colors.red-soft}"
    textColor: "{colors.red-ink}"
---

# Design System: PX-200 line twin

## Overview

**Creative North Star: "The Illustrated Shop Floor"**

The twin is a technical illustration of a daylight plant floor, not a dashboard with a picture in it. An axonometric drawing of the line takes the widest column and all spare height: white stations with teal roofs, stack lights and amber robot arms over a charcoal belt, yellow walkway tape on a light gridded floor, a red hatched quarantine cage in front, kraft cartons stacking on a pallet at the end. Every quality gate stands on the floor as a sign carrying its requirement ID, so a quality decision reads as a place on the line, not as a red number.

Around the drawing sits a compact working layer in the system UI face: one band of six KPI cards, a right-hand column of white panels and a presenter bar. It is dense (13px body) but heavy-weighted, because it is watched over a compressed screen share. Motion belongs to the line: units glide along the belt and divert into the cage, arms nudge, a down station's lamp blinks; the only announcement is a new build and the gate it brings. The confirmed rejection is the dark KPI-tile control room: the page never goes dark and the tiles never become the hero. Where the build departs from its direction, this file follows the build: the robot arms are amber, and the scene takes everything but a 340px side column.

**Key Characteristics:**
- Daylight: a pale radial backdrop, a light floor, white borderless cards on one soft ink shadow.
- Solids drawn in axonometric projection and lit from the upper left; signs, lamps, labels and callouts stay flat and upright.
- Teal for the healthy line, amber for blocked or warning, red for stop, each paired with a word, an ID or a position.
- A requirement ID in a mono tag wherever a quality decision appears.
- System fonts only; identifiers in mono.

## Colors

A cool slate-and-white daylight palette in which plant signal colors carry all state, and a few warm materials (tape, kraft, wood) make the floor believable.

### Primary
- **Line Teal** (#0f9f8f): the line's own color and its healthy pulse: station roofs, the Live dot, the PROD tag, a running station's callout dot, the calibration needle in spec, focus rings, the selection glow on a unit, the new-build pulse.
- **Deep Teal** (#0b7a6d): text on teal tints (Shipped, Pass), the Shipped floor label and the roofs' shaded side.
- **Teal Mist** (#dcf5ee): fills of the Shipped and Pass chips.

### Secondary
- **Quarantine Red** (#dc2626): stop and divert: gate-sign frames, the cage mesh and hazard stripes, the red stack lamp, a down station's callout dot, failed values, an out-of-spec needle, diverting units, the outline of a new gate's chute, the "New in this build" chip.
- **Gate Red Ink** (#b91c1c): red text: requirement IDs, gate-sign lettering, the cage label, quarantined KPI numerals, error messages.
- **Red Tint** (#fde2e2): fills of the Quarantined and Fail chips and the out-of-spec KPI card.
- **Requirement Wash** (#fff5f5): the ground behind requirement IDs: ID tags, the quarantine reason in a device history record, a gate row added by a new build.
- **Red Outline** (#fca5a5): the 1.5px border of ID tags and the stroke of a callout card whose last result failed or is out of spec.

### Tertiary
- **Caution Amber** (#d97706): UI amber: the Reconnecting tag, the DEV tag, a blocked station's callout dot, the waiting count on a callout card, the robot arms' front face.
- **Signal Amber** (#f59e0b): lit amber: the amber stack lamp, a blocked unit's screen, the dot of a switched-on presenter fault, the arms' top face.
- **Amber Tint** (#fef3c7): reserved for amber washes; no element uses it today.
- **Process Blue** (#1d4ed8): units in process: the pump's screen and the "On the line" chip.

### Neutral
- **Plant Ink** (#17202b): primary text, and the fill of the new-build tag and of a switched-on presenter toggle. Every UI shadow is tinted with it.
- **Slate Ink** (#5b6878): secondary text: labels, units, metadata, empty states.
- **White** (#ffffff): cards, panels, tags, buttons, callout cards, station bodies, unit tops.
- **Floor** (#f4f6f8): the floor plate and list-row hover.
- **Control Line** (#d5dce4): the 1px inset ring of the ghost button.
- **Row Rule** (#e8edf2): 1px dividers between list rows.
- **Indicator Gray** (#c5ccd5): dots that are off: an idle station's callout dot, a presenter fault that is switched off.
- The page backdrop is a fixed radial gradient (#f6f8fa at the center, #e3e8ee at 70%, #d9dfe6 at the edge), so the floor reads as lit from the middle.

### Materials
- **Floor Grid** (#e3e8ed): 1px grid lines on the floor plate.
- **Walkway Tape** (#facc15): the two safety-tape strips along the line.
- **Belt Charcoal** (#2a303a): the conveyor belt; rollers in #4a5260.
- **Kraft** (#e7cfa5): carton tops; #d9b98a front, #c9a473 side.
- **Pallet Wood** (#d9a066): the pallet top; #c08a4f front, #a8743d side.
- **Lamp Green** (#22c55e): the green stack lamp, lit while a station runs.

### Named Rules
**The Stack-Light Rule.** State color follows the plant's stack light: teal (green on the lamp itself) for running and passing, amber for blocked or warning, red for down or quarantined, gray for idle, blue for in process. A state color never stands alone: it rides with a word, a requirement ID or a position (which lamp is lit, a unit inside the cage), and blocked or down stations always say so in words.

**The Signed Decision Rule.** A quality decision is never anonymous red. Every gate sign, quarantined row and quarantine reason carries its requirement ID in a mono tag.

**The Daylight Rule.** The page is never dark. Dark appears only in objects: the belt, chute beds, station window recesses, and ink-filled toggles and tags.

## Typography

**Display Font:** the system UI stack (-apple-system, Segoe UI, system-ui, sans-serif)
**Body Font:** the same system UI stack
**Label/Mono Font:** the system mono stack (ui-monospace, SF Mono, Menlo, Consolas, monospace)

**Character:** A native, heavy-weighted sans for everything people read and a plain mono for everything a machine printed. Weight, not size, carries most of the hierarchy, so labels survive video compression.

### Hierarchy
- **Display** (750, 30px, -0.02em, tabular figures): KPI numerals; 24px at 700px wide and below.
- **Headline** (750, 22px, -0.01em): the line title in the header.
- **Title** (700, 14px): panel headings.
- **Control** (650, 13.5px): button labels; header tags use 13px at 650.
- **Body** (400, 13px): list rows, record fields, the header subtitle.
- **Label** (600, 12.5px): KPI labels in Slate Ink; the unit beside a KPI numeral is 12.5px at 400.
- **Caption** (400, 12px): row explanations, measurement lists, timestamps.
- **Chip** (700, 11.5px): disposition and result chips.
- **Mono** (400, 12.5px): serials in lists; elsewhere mono takes the size of its line (the build version, firmware versions, readouts), and the serial heading a device history record is 14px at 700.
- **Requirement ID** (mono, 700, 12px): ID tags; 11px inside a recent-unit row.

Scene lettering is sized in the scene's own units (viewBox 1250 × 680), which render at about 0.83× in a 1440px-wide window:
- **Area label** (800, 20): "Quarantine cage · n" and "Shipped · n" on the floor.
- **Callout name** (750, 16): station names on callout cards; the last result sits at 700 in the same size, status words at 12 and the gauge label at 12.5, both 700.
- **Gate sign** (mono, 800, 16): requirement IDs on gate signs.

### Named Rules
**The Machine-Text Rule.** Identifiers are mono: serials, requirement IDs, build hashes, firmware versions and measured values in a device history record. Words stay in the UI face, and so do KPI numerals, with tabular figures.

**The Heavy-Ink Rule.** Working text spans only 11–14px, so weight carries the hierarchy: titles, values, chips and signs step up to 700–800 while running text stays at 400.

**The System-Stack Rule.** No web fonts and no font CDNs: the twin must render on any network.

## Layout

A full-height page in four rows, 12px apart, inside 14px 22px 16px padding: the header, a band of six KPI cards (10px gaps), the main area, and the presenter bar. The main area has two columns 16px apart: the scene takes everything left of a fixed 340px side column; the side column stacks panels 12px apart, scrolls on its own, and its last panel grows to fill. Focus mode (the F key or the Focus line button) hides the side column, so the floor takes the full width for screen sharing.

The scene is one SVG (viewBox 1250 × 680) that scales to fit its column, capped at the viewport height minus 230px. Its projection is fixed: one unit along the line moves (0.84, 0.25) on screen, one unit toward the viewer (−0.56, 0.40), one unit up (0, −1). The line runs left to right and slightly downhill: six stations 190 units apart, callout cards in one row above them with the line placed low enough that the first station's stack light clears the cards, gate signs on posts in front of the belt, the quarantine cage in front of the later stations, the pallet at the end.

At 1100px and below the page scrolls, the side column drops below the scene and the KPI band wraps to three columns; at 700px and below it wraps to two and the numerals drop to 24px. Spacing is dense and steps by 2px: 6, 8, 10, 12, 14 and 16px.

### Named Rules
**The Floor-First Rule.** The floor takes the widest column and all spare height, and the full width in focus mode. KPI cards stay in one band above it, panels stay in the 340px column beside it, and nothing overlays the drawing except its own callouts.

## Elevation & Depth

Hybrid. The DOM layer floats on soft ambient shadows tinted with Plant Ink, and DOM cards carry no borders. The scene builds depth from the projection itself, from three-tone face shading and from blurred contact shadows (plain black at 13%) under stations and the belt.

### Shadow Vocabulary
- **Card lift** (`box-shadow: 0 1px 2px rgba(23, 32, 43, 0.12), 0 6px 16px rgba(23, 32, 43, 0.07)`): header tags, KPI cards, panels.
- **Button lift** (`box-shadow: 0 1px 2px rgba(23, 32, 43, 0.14)`): buttons; tighter, so they read as pressable rather than floating.
- **Ghost ring** (`box-shadow: inset 0 0 0 1px #d5dce4`): the ghost button, outlined instead of lifted.
- **Callout lift** (`filter: drop-shadow(0 4px 8px rgba(23, 32, 43, 0.08))`): callout cards in the scene, together with a 1.5-unit #dbe2ea stroke.
- **Contact shadow** (black at 13% opacity, Gaussian blur 6): the footprint under each station and under the belt.
- **Selection glow** (`filter: drop-shadow(0 0 3px rgba(15, 159, 143, 0.95)) drop-shadow(0 0 8px rgba(15, 159, 143, 0.6))`): the selected unit.
- **Lamp halo** (a 13-unit circle in the lamp's color at 25%): behind the lit stack lamp.

### Named Rules
**The Three-Face Light Rule.** Every solid on the floor is a projected box drawn in its material's three tones (top, front, right side), lit from the upper left, so the right side is never lighter than the front.

## Shapes

Soft rectangles over hard axonometric geometry. DOM shapes are rounded rectangles whose radius grows with the object; status words ride in full pills; indicators are 8–10px dots. The scene is all parallelograms from the projection, plus two hazard textures: red-and-white stripes at 45° (7-unit bands) on the floor around the cage, and a red crosshatch mesh (8-unit cells) on the cage walls inside a 2.5-unit red frame. Borders are rare: 1px Row Rules between list items, a 1.5px Red Outline on ID tags, a 2-unit red frame on gate signs.

### Named Rules
**The Growing Radius Rule.** Radius grows with the object: 6px for ID tags and list rows, 7 units for gate signs, 8px for header tags and wash blocks, 10px for buttons and callout cards, 12px for KPI cards, 14px for panels. Status words ride in full pills.

**The Signs-Face-You Rule.** Solids are projected; signs, stack lamps, callout cards and floor labels are drawn flat and upright, facing the viewer, so lettering is never skewed.

## Components

### Buttons
Quiet white keys that lift slightly; the presenter's switches are the only buttons that change color.
- **Shape:** gently rounded (10px), 36px high, 14px side padding, 8px between dot and label.
- **Primary:** White on Button lift with a Plant Ink label at 13.5px/650.
- **Hover / Focus:** the fill eases to #f1f4f7 over 150ms; focus shows a 3px Line Teal outline offset by 2px (the same ring as on list rows and the new-build tag). While a request runs, buttons drop to 60% opacity with a progress cursor.
- **Presenter toggle:** a 9px dot before the label, Indicator Gray when off; switched on, the button fills with Plant Ink, the label turns white and the dot Signal Amber. The bar is led by "PRESENTER" in 12.5px/700 Slate Ink caps with 0.06em tracking.
- **Ghost:** White with the Ghost ring instead of a lift: the record's Back button, and the presenter bar's Focus line toggle ("Show side panel" while on).

### Chips
- **Style:** full pills, 11.5px/700, 2px 8px padding, a tint fill with ink text of the same hue; they never wrap.
- **State:** Shipped and Pass in Teal Mist with Deep Teal; Quarantined and Fail in Red Tint with Gate Red Ink; "On the line" in #e0ecff with Process Blue; "New in this build" in solid Quarantine Red with white text.

### Requirement-ID tag
The mono tag that signs every quality decision: Requirement Wash fill, 1.5px Red Outline, Gate Red Ink at 12px/700, 6px radius, 1px 6px padding; 11px with 0 5px padding inside a recent-unit row. It never wraps.

### Header tags
32px White tags on Card lift, 8px radius, 13px/650: Live (a Line Teal dot; Caution Amber text and dot while reconnecting), the environment in white caps with 0.04em tracking (on Line Teal for PROD, on Caution Amber for DEV), and Build with the version in mono (a commit SHA cut to seven characters). When the server runs another build than the page loaded, a Plant Ink "New build live · reload" tag sends out a teal ring every 1.6s.

### Cards / Containers
- **KPI card:** White, 12px radius, 10px 16px 12px padding, Card lift; a Slate Ink label above the numeral with its unit beside it. Quarantined above zero turns the numeral Gate Red Ink; out-of-spec shipped above zero fills the card with Red Tint and turns label and numeral red.
- **Panel:** White, 14px radius, 14px 16px padding, Card lift, a 14px/700 heading; list rows inside are divided by 1px Row Rules.
- **Wash block:** the quarantine reason in a device history record: Requirement Wash, 8px radius, 8px 10px padding, Gate Red Ink at 13px/600, led by its ID tag.

### List rows
Recent units are full-width row buttons (6px radius, 8px 6px padding): the serial in mono (its finish time in the tooltip) and a disposition chip; a quarantined row adds a caption line with the ID tag and the reason. Rows hover to Floor and select to #e6f6f3; selecting a row, a callout or a unit on the floor replaces the side panels with that unit's device history record until Back.

### Factory floor (signature)
- **Floor:** the Floor plate with a 1px #cfd6de edge and Floor Grid lines, two Walkway Tape strips along the line, a pale green (#bbf7d0) patch under the pallet.
- **Stations:** White boxes on a contact shadow; a dark window recess (#0e1726) whose glass tints with state (#7dd3fc at 35% running, 12% idle, #fcd34d blocked, #f87171 down, eased over 250ms); a Line Teal roof; a Caution Amber robot arm reaching over the belt that nudges every 1.6s while the station runs; a three-lamp stack light (red, amber, green) on a #475569 pole, where the lit lamp gets a halo and red blinks once a second while the station is down.
- **Belt:** Belt Charcoal on a steel frame and legs, with rollers every 24 units.
- **Units:** small pump boxes (white top, light gray faces, a Process Blue screen) that glide along the belt; a blocked unit's screen turns Signal Amber; a diverted unit turns red with a white screen and slides down its gate's chute (and along a steel lane where one is needed) into the cage, where quarantined units stay.
- **Gates:** for every quality rule, a slate post in front of its station holding a White sign with a 2-unit Quarantine Red frame and the requirement ID in mono, above a chute to the cage. A rule the running build added (compared with the build before it, remembered per environment) fades in as a solid red sign that then glows five times, and its chute, outlined in red, drops 18 units into place over 700ms (cubic-bezier(0.16, 1, 0.3, 1)).
- **Quarantine cage:** hazard-striped floor, a red base, crosshatch mesh walls and the "Quarantine cage · n" label in Gate Red Ink.
- **Pallet:** a wood pallet where up to six kraft cartons stack as units ship, labelled "Shipped · n" in Deep Teal.

### Station callout
A White card (156 units wide, 10 radius, Callout lift) above each station on a #94a3b8 leader line: a 10-unit status dot in the state color (its word in the tooltip) before the station name, the last result (replaced by the words "Blocked: next full" in amber ink or "Station down" in red while the station is blocked or down), red when it failed or is out of spec, followed by the waiting count ("+n") in Caution Amber. The calibration card adds a spec gauge: a #e5eaf0 track, a #99e2d4 band for ±spec on a ±10 % scale, and a 5-unit needle in Line Teal that turns red outside the band. The current serial shows in the card's tooltip; a card with a unit at its station opens that unit's record and outlines in Line Teal on hover.

### Named Rules
**The Line-Is-the-Motion Rule.** Only the line moves: units glide, arms nudge, a down lamp blinks. The only announcements are the new-build pulse and a new gate arriving; nothing else is staged, and every loop stops under reduced motion.

## Do's and Don'ts

### Do:
- **Do** sign every quality decision with its requirement ID in a mono tag: a gate sign on the floor, an ID tag in lists and in the device history record.
- **Do** pair every state color with a word, an ID or a position, in the stack-light mapping: teal running or passing, amber blocked or warning, red down or quarantined, gray idle, blue in process.
- **Do** draw new floor objects through the shared projection in `src/web/iso.ts`, as three-tone boxes with the right side darkest.
- **Do** keep DOM cards White and borderless on Card lift (`0 1px 2px` and `0 6px 16px`, tinted with Plant Ink).
- **Do** set serials, requirement IDs, build hashes and firmware versions in the system mono stack.
- **Do** keep "simulation, not a medical device" in the header subtitle.
- **Do** stop every looping animation under `prefers-reduced-motion`.

### Don't:
- **Don't** build the dark KPI-tile control room: no dark page or theme, and no wall of tiles; the KPIs stay one band of six cards above the floor (three or two columns on narrow windows).
- **Don't** show a quality decision as anonymous red.
- **Don't** skew lettering into the floor plane; signs, labels and callouts stay upright.
- **Don't** let anything but the line's own callouts overlay the floor drawing.
- **Don't** add web fonts or font CDNs.
- **Don't** add logos or brand colors of any real company; the product and every value are fictitious.

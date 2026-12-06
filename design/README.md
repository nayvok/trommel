# Trommel design studio prototype

A clickable, running mock of the whole GUI: same libadwaita surfaces, same
Russian copy, live values and mock flows. It exists so a concept can be
approved before anything is written in `crates/cli/src/gui.rs`.

**Status:** concept A is implemented in the app. The studio remains the
surface reference for the dashboard, dialogs and small flows; `02-presets.html`
and `03-settings.html` document the retired pages and are historical. Concepts
B and C remain rejected alternatives.

Two shells are available, because the GTK app inherits the desktop theme:
**Yaru** (Ubuntu, orange accent) and **Adwaita** (stock GNOME, blue accent),
each in light and dark. Component metrics and colours are copied from the
libadwaita 1.9.1 stylesheet installed on the target, not invented: header bar
47 px, window controls 24 px circles in 34 px hit areas with 3 px spacing,
buttons 34 px with a 9 px radius, cards 12 px, dialogs 15 px, alerts 18 px
with 44 px responses, rows 55 px, switch 46×26, view switcher 34 px, popover
15 px with 8 px content inset, 32 px menu items and 6 px separator margins,
dialog footer 10/12/12 px. Pages use the real
AdwPreferencesPage 24/12 px margins and 24 px group rhythm; dialog widths and
heights follow the `content_width` / `content_height` values in `gui.rs`
(600×716 for Settings, 600×700, 640×720, 580×640, 540×700, 540×520, 640×560).
The window frame is the app's default 880×760.

Open `12-map.html` first: it links every screen. The prototype runs as plain
static files, no build step; open any file directly or serve the directory.

## What is here

| File | Surface |
| --- | --- |
| `01-dashboard.html` | Dashboard: hero hashrate + Start/Stop, GPU cards, pool and shares, notes |
| `02-presets.html` | Historical Presets page: rows, active preset, miner library entry (now a switcher popover) |
| `03-settings.html` | Historical Settings page: behavior, hashrate watchdog, GPU, actions (now a dialog) |
| `04-preset-editor.html` | Preset editor dialog (coin/pool, wallet, miner, GPU, advanced) |
| `05-miner-library.html` | Miner library dialog (versions, verification, per-preset pins, A/B) |
| `06-miner-install.html` | Miner install dialog (catalogue version, import, HTTPS source) |
| `07-gpu-tune.html` | GPU tuning dialog (power, locks, "now", apply to) |
| `08-gpu-presets.html` | Saved GPU preset manager |
| `09-history.html` | Local history dialog (1 h / 24 h / 7 d chart, CSV) |
| `10-apply-alert.html` | "Apply changes?" alert (restart / stop / cancel) |
| `11-delete-preset.html` | "Delete preset?" alert over the preset editor |
| `12-map.html` | Screen map and the "what you can click" notes |
| `13-concept-a.html` | **Concept A (implemented)**: one screen, settings in the app menu, presets in the Rig row |
| `14-concept-b.html` | **Concept** B: the active preset as the window title, settings in the menu |
| `15-concept-c.html` | **Concept** C: a Settings pill in the header, presets in a dialog |

`assets/` holds the shared layer:

- `tokens.css` — the two shells × two schemes, with the palette taken from
  libadwaita 1.9.1 (`window_bg_color`, `card_bg_color`, `dialog_bg_color`,
  accent colours) and the Yaru values measured from `docs/images`. Also the
  type scale, radii, spacing and motion. Every screen reads from it; a style
  change happens here once.
- `early.js` — resolves the stored shell and scheme before the first paint.
- `trommel.svg` — the shipped application icon, used by the About dialog.
- `adw.css` — the libadwaita replica. Class names map to GTK widgets:
  `.headerbar` / `.switcher` / `.windowcontrols` (AdwToolbarView,
  AdwViewSwitcherTitle, GtkWindowControls), `.popover` (GtkPopoverMenu),
  `.prefs` / `.group` / `.boxed` / `.row` (AdwPreferencesPage, Group,
  ActionRow, EntryRow, SwitchRow, SpinRow, ComboRow), `.banner`, `.toast`,
  `.dialog` (AdwDialog), `.alert` (AdwAlertDialog), plus the app's own
  `.hero`, `.gpu-card`, `.bubble`, `.pill`, `.chip`.
- `mock.js` — the mock rig: presets, cards, miner versions, the scenarios,
  the one-second tick, the toast/banner/alert wiring and the screen renderers
  for the three main pages. The large surfaces are authored as static HTML in
  their own file over a backdrop rendered by the mock; small dialogs that are
  presented on top of another surface (About, restore stock, rename/delete GPU
  preset, a blocked miner removal, GPU presets picker, the concept settings and
  presets dialogs) are built in place by the same runtime.
- `concept.css` — only the three concept boards: their side notes, the app
  chrome variants (plain title, preset title button, Settings pill), the preset
  picker and the settings/presets dialogs. The original 01–12 never load it.

## The mock

The control strip under each frame is not part of the app:

- **Состояние** switches the whole rig between eight review states: two cards
  mining, one card, no NVIDIA GPU, `trommeld` offline, an external miner,
  no preset (first run), a pinned miner version that is not installed, and an
  overheated card.
- **Оформление** switches the shell: Yaru (Ubuntu) or Adwaita (stock GNOME).
- **Тема** cycles System → Light → Dark, like Settings → Appearance.
- **Карта** opens the screen map; the arrow resets the mock.

State lives in `localStorage` under `trommel.studio`, so Start/Stop, a dirty
draft, a chosen scenario and the theme survive navigation between screens.
Values tick once per second while the miner runs; the sparklines and the
history chart are drawn from the same timer.

What actually works: Start with its "Запускаю…" state, Stop, GPU participation
switches (they mark a draft and show the banner), Apply → the restart/stop
alert when the miner runs and a toast otherwise, preset switching, the theme,
the app menu popover (Open log / About / Quit with the Ctrl+Q accelerator),
the About dialog, miner install with its footer status and the URL/checksum
expander, the A/B benchmark, verifying or removing a miner version (with the
"in use" blocker), the history range and card switch with a redrawn chart,
renaming/deleting a GPU preset, restoring stock once the miner is stopped,
combo-row dropdowns everywhere, and Esc-free navigation through real links
between screens. The window controls are live too: the middle one maximises
and restores the frame.

The three concept boards add their own interactions without touching 01–12:
A opens the app menu and a preset picker from the Rig row, B opens a preset
dropdown anchored to the window title, C opens a searchable Settings dialog
from the header pill and a presets dialog from the Rig row. All of them use
the same mock rig and the same per-surface links as the rest of the studio.

What is deliberately absent: the tray menu, the first-run wizard, and the real
file picker behind "Import binary" (it shows a toast). The miner log opens in
the desktop's text viewer in the real app, so the prototype only says which
path it would open. Everything is a mock — no D-Bus, no `nvidia-smi`, no
network, no files.

## Conventions

- One screen per file, numbered in reading order; dialogs render over the
  page they are opened from and the backdrop keeps only its surfaces, so the
  overlay is the only reading surface. The header and page are `inert` while a
  dialog is open: a modal cannot be clicked through, and Escape closes the top
  overlay first.
- The concept boards 13–15 are separate frames, clearly marked and listed at
  the bottom of the map. Concept A now describes the app; 14/15 are kept as the
  rejected alternatives.
- Secondary dialogs that the app presents over another dialog (About, restore
  stock, rename/delete a GPU preset, the blocked miner removal) are created by
  `mock.js` as a second `.dialog-layer`, so they really open, close and stack
  without leaving the current artboard.
- Copy is the Russian translation of the source strings in
  `crates/cli/src/gui.rs`. English stays the source in code.
- Every screen is a real page with real `<a href>` links, so the studio draws
  the flow between screens and the prototype can be clicked through.

## Porting a screen to code

The prototype is a wireframe with the app's exact layout, not a new design
system. Each file maps to one builder in `gui.rs`:

| Prototype | Code |
| --- | --- |
| `01-dashboard.html` | dashboard section of the main window builder (the only page) |
| `02-presets.html` | retired; the live surface is `populate_preset_menu` |
| `03-settings.html` | retired; the live surface is `build_settings_dialog` |
| `04-preset-editor.html` | `preset_editor_dialog` |
| `05-miner-library.html` | `miner_library_dialog` |
| `06-miner-install.html` | miner install dialog |
| `07-gpu-tune.html` | GPU tuning dialog |
| `08-gpu-presets.html` | GPU presets manager |
| `09-history.html` | `history_dialog` |
| `10-apply-alert.html`, `11-delete-preset.html` | the two `AdwAlertDialog`s |
| `13-concept-a.html` | implemented navigation shell: header menu, settings dialog, preset switcher |
| `14–15-concept-*.html` | rejected navigation alternatives |

Keep the rules from [docs/design.md](../docs/design.md): one primary action
per surface, no colour without a word, dialogs put secondary actions on the
left of the footer, and the GPU card stays non-clickable. The prototype does
not override those rules; where a screenshot and the spec disagree the
prototype follows the spec.

Adding a screen: copy the shell of an existing file, set `data-screen` and
`data-active` on `<body>`, put the content in `[data-slot="view"]` (or author
a static dialog inside `.dialog-layer`) and call `Mock.boot(...)`.

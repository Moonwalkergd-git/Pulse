# pulse — practice lab

A static, GitHub Pages-friendly alternation / CPS / sequence trainer with a Monkeytype-style interface. No build step, no account, no server.

## Use it
- **First valid key press starts the timer.** No start button.
- `tab` then `enter` restarts. `esc` opens the command palette (themes, modes, times, presets, data).
- Click a keycap to rebind it (keyboard or mouse buttons).
- Themes live in the palette (`themes` in the nav); arrow through them to preview.
- Stats: rate over time, consistency, 12-week activity, per-input records, mode averages.
- Sessions, settings and up to 30 saved presets are stored in `localStorage`. Export/import JSON from the history page.

## Deploy
Upload the **contents** of this folder to a repo root (`index.html` beside `assets/`), then Settings → Pages → deploy from `main` / root.

## Notes
- Fonts load from Google Fonts; offline it falls back to system monospace.
- Browsers throttle timers in background tabs — keep the tab focused.

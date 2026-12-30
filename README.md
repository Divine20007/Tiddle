# The Universe of Tiddle

The personal digital biography of **Divine Godson** (@liltiddle). A living record of what he cares about, what he is learning, what he is building, and the person he is becoming.

## The concept

The site is built in three layers that never fight for the same space:

1. **The cosmos** — a dark nebula with a slow drifting glow, subtle grid, and film grain. Everything sits on this.
2. **The instrument** — the terminal chrome: header, mono labels, telemetry, and the **star map** that replaces a traditional menu. The arm sweeps lazily when idle, swings to point at any star you hover or lock, and the **OPEN** button at the hub carries you there.
3. **The journal** — the personal content is printed on paper: ivory cards with ink rules, like field-journal pages floating in space.

## Navigation

- **The surface** (home) — one map, four stars: Vibe, Projects, Skills, About.
- **The deep** (About) — the same instrument, eight rooms: Origin, Stories, Now, Principles, Catalogue, Goals, Contact, Garden.
- Every content page has a back-link, and a **prev / next chapter nav** at the bottom.

Pick a star → hit **OPEN** (or click the star twice). `Esc` unlocks a selection.

## Structure

```
index.html   all 13 views (hash-routed SPA, no build step)
styles.css   one design system — tokens, components, 2 breakpoints
script.js    star maps, router, chapter nav, focus management
```

- No frameworks, no build step, no dependencies beyond three Google Fonts.
- All views live in one HTML file; the router swaps them via `location.hash` and manages focus, titles, and meta descriptions per view.
- Respects `prefers-reduced-motion` (no sweep, no twinkle, no drift).
- Keyboard: stars and OPEN are focusable, `Enter`/`Space` act, `Esc` cancels.

## Editing content

Everything is plain HTML. Each view is a `<section class="view" id="view-…">`.
Shared building blocks: `.paper-card` (personal), `.glass-card` (technical),
`.kicker`, `.section-kicker`, `.grid--2 / --3 / --sidebar`, `.chips`, `.timeline`.

## Deploy

Static site — works on GitHub Pages, Vercel, or Netlify as-is. Point the host at the repo root.

## Credits

Built by Divine Godson, with help from z.ai. The star map says hi.

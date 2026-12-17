# Kite — personal tracker

A small, fast web app in a funky, flat-colour, bento-tiled style that keeps four things in one place: **tasks with reminders**, **daily habits with streaks**, **expenses**, and **study progress**. No accounts, no build step, no server. Open it and it works.

Everything is plain HTML, CSS and JavaScript. You can read it, edit it and host it for free.

---

## What's inside

**Today (dashboard)** — what needs you right now: tasks due today and overdue, habits still unticked, this month's spend against your budget, and study progress.

**Tasks** — due date, optional reminder time, priority, tags and notes. Filter by today/late, upcoming, all open or done. A task with a reminder time pops a browser notification while Kite is open in a tab.

**Habits** — tick a habit for today, watch the streak grow. Every habit shows a 14-day strip; tap any square to fix a day you forgot. Streaks and best-streak are worked out automatically.

**Money** — log an expense with a category and note. See the month's total, budget left, average per day, a category breakdown and the month's full list. Switch months with the date picker at the top.

**Study** — group topics under subjects, tick them off, and see progress per subject and overall.

**Settings** — dark/light theme, currency symbol, monthly budget, notification permission, JSON backup export/import, and a reset.

---

## Hosting it on GitHub Pages

1. Create a new repository on GitHub, e.g. `kite`.
2. Upload everything in this folder to the repo root (or push it with git):
   ```bash
   cd kite
   git init
   git add .
   git commit -m "Kite personal tracker"
   git branch -M main
   git remote add origin https://github.com/<your-username>/kite.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. In a minute your app is live at `https://<your-username>.github.io/kite/`.

To open it on your phone, visit that URL and use **Add to Home Screen** — it then opens full screen like an app.

To try it locally before pushing, run `python3 -m http.server` in this folder and open `http://localhost:8000`. (Opening `index.html` directly by double-click mostly works, but browsers restrict `localStorage` on `file://`, so your data may not stick — use the local server or the hosted URL.)

---

## How your data is stored

Your data lives in your browser's `localStorage` under the key `kite.tracker.v1`. That means:

- It is **private** — nothing leaves the device, there is no server and no analytics.
- It is **per browser and per device**. Phone and laptop keep separate copies.
- Clearing site data, or using private/incognito mode, wipes it.

To move between devices, use **Settings → Export backup** (downloads a `.json` file) and **Import backup** on the other device. Export before you clear your browser data.

If you ever want true sync, the cleanest next step is a small backend (Supabase or Firebase free tier) and swapping the four functions in `assets/store.js` for API calls — the rest of the app does not care where the data comes from.

---

## File map

```
index.html                 page shell, loads the scripts in order
assets/style.css           all styling, themes as CSS variables at the top
assets/store.js            data: load, save, seed samples, export/import
assets/app.js              helpers, router, event wiring, toasts, modals, reminders
assets/views.dashboard.js  the Today screen
assets/views.tasks.js      tasks screen + task editor
assets/views.habits.js     habits screen
assets/views.expenses.js   money screen
assets/views.study.js      study screen
assets/views.settings.js   settings screen
```

Each screen registers itself with `App.view('name', { render })`, its buttons with `App.action('name', fn)` and its forms with `App.form('name', fn)`. Buttons in the HTML carry `data-action="name"`, forms carry `data-form="name"`. Adding a screen means adding one file and one `<script>` tag in `index.html`.

## The look: funky organic + bento

Three things carry the design.

**Flat colour blocks.** The app is warm paper (`--paper`) with ink-black text. Everything that matters sits in a solid colour block — yellow, mint, orange, coral, lilac — and text on those blocks is always dark (`--on-color`), in both themes. The colour variables live at the top of `assets/style.css`:

```css
--yellow: #ffd23f;  --orange: #ff8a3d;  --coral: #ff5c5c;
--mint:   #4fd1a5;  --lilac:  #cbb6ff;  --blue:  #6b93ff;
```

**Organic shapes.** No two corners match. Cards use big asymmetric radii (`border-radius: 40px`), list rows are `22px 22px 22px 8px`, checkboxes are `50% 50% 50% 22%` circles, and the logo blob slowly changes shape with a `wobble` keyframe. Three blurred blobs sit behind everything in `.bg-deco` (fixed, `pointer-events: none`), and a grain layer over the whole page (`body::after`, an inline SVG turbulence) keeps the flat colours from looking like plastic.

**Bento.** The Today screen is a 12-column grid of tiles with different spans:

```css
.tile-hero { grid-column: span 8; }   /* greeting, ink block */
.tile-cta  { grid-column: span 4; }   /* new task */
.tile-stat { grid-column: span 3; }   /* four colour tiles */
.tile-wide { grid-column: span 8; }   /* focus list */
.tile-side { grid-column: span 4; }   /* habits, lilac */
.tile-half { grid-column: span 6; }   /* upcoming + money */
```

Colour is applied per tile with a class: `tile-ink`, `tile-yellow`, `tile-mint`, `tile-orange`, `tile-coral`, `tile-lilac`. Change a tile's class in `assets/views.dashboard.js` and its colour follows.

Below 1080px the tiles go 12-wide and the stats go two-up; below 720px everything stacks and the sidebar becomes the floating dark pill at the bottom.

**Theme.** Light is the default (paper + ink). Dark flips `--paper`, `--card` and `--ink`, while the colour tiles stay bright so they still pop. Toggle it from the sidebar or Settings. Every theme selector is written as `html[data-theme="..."]` — without the `html` prefix, any element carrying a `data-theme` attribute (like the theme buttons themselves) would inherit the other theme's variables.

**Charts.** `App.donut()` in `assets/app.js` draws the ring with a `conic-gradient` and a solid centre — no library. `App.CAT_COLORS` is the category palette used by the donut and the legend.

## Notes

- Sample data loads on the very first visit so the app isn't empty. Clear it with the banner button on the Today screen.
- Reminder notifications only fire while a Kite tab is open. On iPhone, notifications require the app to be added to the Home Screen first.
- The version stamp is in the bottom-left of the sidebar and in Settings.

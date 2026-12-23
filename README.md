# cyberpunk-resume-template

Reusable, responsive, accessible cyberpunk-themed resume website template with **fictional sample information**, **configurable content**, **lightweight (zero runtime) dependencies**, and **reliable navigation**.

## Demo content (fictional)

All sample data in `config.json` is fictional (persona "Kairo Vex", company "Null Sector Labs", `.example.net` email/links) and is provided for template demonstration only. Replace `config.json` with your own content — no build step required.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Semantic HTML5 shell: skip link, nav, sections (home, about, experience, skills, projects, contact), footer |
| `config.json` | Content configuration — the single place to edit resume content |
| `app.js` | Vanilla JS: loads `config.json`, renders content, scrollspy nav, mobile menu |
| `style.css` | Cyberpunk design tokens, responsive layout, accessibility styles |
| `verify.js` | Structural/accessibility verification (run locally or in CI) |
| `.github/workflows/ci.yml` | CI: installs nothing, runs `node verify.js` on push/PR |

## Quick start

```bash
# 1. Clone
git clone https://github.com/Vision1224/cyberpunk-resume-template.git
cd cyberpunk-resume-template

# 2. Serve (any static server works; plain file:// also works)
python3 -m http.server 8000   # or: npx serve .  /  npx http-server .
# then open http://localhost:8000

# 3. Edit config.json — name, roles, skills, projects, contact. Refresh to see changes.

# 4. Run verification
node verify.js
```

No npm install, no build tool, no framework, no external fonts, no tracking.

## Configurable content

Edit `config.json` keys:

- `site.title` — browser tab / page title
- `site.tagline` — subtitle under the role
- `person.name / role / summary / location / email / phone`
- `person.links[]` — label + url (renders in hero contacts)
- `experience[]` — role, company, period, location, bullets[]
- `skills[]` — plain strings rendered as chips
- `projects[]` — name, desc, links[] (label + url)
- `contact.note` / `contact.label` — contact section text and button

Missing keys are tolerated; the page renders with empty fallbacks.

## Responsive & navigation

- **Mobile (< 640px)**: hamburger menu (`aria-expanded`, `aria-controls`), single-column stack, full-width cards.
- **Tablet/desktop**: two-column hero, multi-column project grid.
- **Navigation**: fixed header, anchor links to sections, IntersectionObserver scrollspy sets `aria-current="page"` on the active link, smooth scroll (honors `prefers-reduced-motion`).

## Accessibility

- Skip-to-content link (visible on focus)
- Semantic landmarks (`header`, `nav`, `main`, `section`, `footer`, `article`)
- Heading hierarchy h1 → h2 → h3
- `aria-current` on active nav link; `aria-label`/`aria-controls` on toggle
- Focus-visible high-contrast outline
- Text contrasts meet WCAG AA on the default theme (body text ≈ 16.7:1 on background)
- Respects `prefers-reduced-motion`

> Contrast note: the neon magenta (`#ff00ff`) is used for decorative borders only — never for body text — to keep contrast reliable.

## CI

`.github/workflows/ci.yml` runs `node verify.js` on every push and pull request. It validates:

- `config.json` is valid JSON with required keys
- `index.html` contains required sections/ids
- every nav link target exists in the page
- CSS declares a mobile media query
- key color contrasts meet WCAG thresholds

## Limitations

- Content is fetched via `fetch(config.json)`; opening `index.html` as `file://` works in modern browsers, but some locked-down environments block cross-origin fetches — serve via any static server if the page shows "Loading…" forever.
- No build step, bundler, or CSS framework by design; customize `style.css` design tokens at the top of the file.
- Fictional sample data must be replaced before any real-world use.

## Next acceptance gate

1. `node verify.js` passes locally.
2. CI workflow passes on push.
3. Manual check: open on desktop and a mobile viewport; tab through the page to confirm focus order and skip link.
4. Commit on top of `73e241c` (initial commit) — do not rewrite history.

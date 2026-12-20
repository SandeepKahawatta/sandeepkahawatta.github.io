# The Daily Dev — Client Edition redesign

## Reference
- design-reference/daily-dev.html and .png = visual spec ONLY.
  Inline-styled mockup. Never copy its <x-dc> runtime or script.

## Hard rules
- HEADER: date row, masthead, nav row and ticker keep their current
  look, but live INSIDE the front-page <Sheet> (Step 9B). The
  condensed sticky bar follows Step 9.
- Every new section must work in BOTH normal and Night Ed. modes.
- Motion: CSS only (no new animation libraries). Everything stops
  under @media (prefers-reduced-motion: reduce).
- Accessibility: real <a>/<button>/<label>, alt text on images,
  text contrast 4.5:1, tap targets at least 44px.
- Content lives in a typed data file (content/edition.ts), not
  hard-coded in JSX.
- Never invent facts or numbers. Missing data = [PLACEHOLDER].
- Never use `git worktree remove --force`, `rm -rf` or any recursive
  delete that can follow links into node_modules.
- Never touch node_modules while a dev server is running; stop it
  first or ask me.
- Worktrees must not link to the main node_modules.
- Never use `git add -A` or `git add .`. Stage files by name, and
  show me `git status` before every commit.

## Tokens
Light: paper #FBFAF7, ink #111111, desk #1C1A17, red #E10D17,
red-text #C70A13, muted #4F4A43, rule #C9C2B4, pen #1D3E9E,
cork #8A6A47, yellow #F2C200, cyan #00A0D6, magenta #E0157F
Night: paper #1A1815, ink #EDE6D6, desk #0B0A09, red #E10D17,
red-text #FF5A5F, muted #A89F90, rule #4A443C, pen #8FB0FF

## Fonts
Header keeps its current fonts. New sections: Playfair Display
(700/900/italic), Source Serif 4, Courier Prime (400/700),
Caveat (700), Special Elite.

## Workflow
Plan first → wait for my approval → apply → stop.
At the end of every step, show screenshots at 1440px and 390px,
in both normal and Night Ed.
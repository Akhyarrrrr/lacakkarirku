# Design: The Highlighter Planner

LacakKarirku looks like a planner page you mark up while job hunting: white dotted paper, navy ink, highlighters for state, a pink marker for your own notes. Light only. The source of truth for values is `src/app/tokens.css`; shared classes live in `src/app/globals.css`.

## Colour

| Role | Token | Value | Use |
|---|---|---|---|
| Paper | `--paper` | `#ffffff` | Page and cards; the body carries a 22px dot grid (`--dot` `#d9deeb`) |
| Ink | `--ink` | `#1d2240` | Text, 2px outlines, the add button |
| Soft ink | `--ink-soft` / `--ink-faint` | `#4a5070` / `#646a8a` | Secondary text (both pass 4.5:1 on white) |
| Lemon | `--hl-lemon` | `#fff06a` | Primary action, active nav, today's pick, Saved stage |
| Sky | `--hl-sky` | `#a9dcff` | Logo, Applied stage, links' underline |
| Pink | `--hl-pink` | `#ffb3da` | Search title, In process stage |
| Mint | `--hl-mint` | `#8ff5c9` | Tape, Closed stage, jobs already in Applications |
| Apricot | `--hl-apricot` | `#ffd29e` | CV page, flags' wash (`--notice-wash`) |
| Marker | `--pen` | `#c41e63` | The user's handwriting: notes, due dates, a strong fit's circle |
| Tick | `--tick` | `#12945f` | Matching reasons, the save circle, "Saved!" |
| Sticky | `--sticky` | `#fff3a3` | Follow-ups, summaries |

Highlighters are fills behind ink, never text colours.

## Type

- Gabarito (400–800) for everything printed. Headings 800, tracking -0.02em, line-height 1.05.
- Caveat (600–700) only for what the user would write by hand: the fit number, notes under a title, due dates, "Saved!".

## Components

- `.box`: white card, 2px ink outline, 20px corners, soft shadow.
- `.mark` (+ `.mark-sky|pink|mint|apricot`): a highlighter stroke behind a title. `.mark-sweep.on` draws it once.
- `.tape`: the source taped to the top of a job card.
- `.postit`: sticky note for follow-ups and summaries.
- `.btn` outlined; `.btn-pen` lemon primary; `.btn-quiet` text only; `.btn-lg` 56px.
- `.field`, `.chip`, `.notice`, `.label` for forms and flags.
- `FitRing`: the fit number circled in marker (pink at 4–5, grey below).
- `PageHeader`: title with a highlighter and an optional handwritten note.

## Motion

One authored moment per action: the highlighter sweeps across a card's title as it comes up, a green circle or pencil strike follows the swipe, and "Saved!" stamps in. Everything respects `prefers-reduced-motion`.

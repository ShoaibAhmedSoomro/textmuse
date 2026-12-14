# TextMuse design

Everything lives in `docs/style.css`. Change a token there and every page follows.

## Principles
- The tool is the home page: three numbered parts (1 Paste your text, 2 Humanize, 3 Copy your new text) and nothing else.
- Plain words. Every instruction fits in one short sentence. Name buttons by what they do ("Open a file", "Try another version").
- Calm and restrained: neutral grounds, one green accent, the system font. No promotion, badges or decoration.
- Light and dark follow the visitor's system setting.

## Tokens (light / dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f4f5f7` | `#0f1113` | Page ground |
| `--surface` | `#ffffff` | `#181b1f` | Panes and boxes |
| `--ink` | `#15171c` | `#eef0f3` | Text |
| `--ink-2` | `#555c69` | `#a4abb7` | Secondary text |
| `--line` | `#e0e3e8` | `#2a2f36` | Borders and dividers |
| `--accent` | `#13704e` | `#4cc790` | Primary buttons, links, step numbers |
| `--accent-soft` | `#e2f1e9` | `#14281f` | Step numbers, highlights, key notes |

Type: system UI stack (`system-ui`, SF Pro, Segoe UI Variable). Body 1rem/1.6; page titles clamp(2rem, 4.5vw, 2.75rem) with -0.025em tracking; section titles 1.375rem.

Radius 10px (buttons), 12–14px (boxes). One shadow token, used sparingly.

## Components
- `.bar`: sticky translucent top bar with the brand, a "Works offline" badge on the tool page, and Help / Open the tool.
- `.work`: the tool grid. Desktop: input pane (1) with the controls (2) under it on the left, output pane (3) on the right. Under 860px everything stacks in that order.
- `.pane`: white box with a head (`.pane-title` + `.num` step number + tools), a body (textarea or `.output`) and a foot (word count / stats).
- `.btn-go`: the one large primary button. `.seg`: Light / Medium / Strong segmented control built from radio inputs. `.check`: checkbox rows. `.more`: "More options" disclosure.
- `.output mark`: soft green highlight on changed words; the title attribute shows the original.
- `.file-chip`: green strip naming the opened file. `.drop.is-over`: dashed drop target. `.toast`: short status message at the bottom.
- `.page`: reading layout, 46rem wide, 68ch lines. `.qa`: questions as native `<details>`. `.note-key`: tinted box for the one thing to remember. `.guides`: link boxes. `.foot`: footer links.

## Brand mark
`docs/assets/logo.svg`: a green rounded square with three text lines and a mint dot. The app icons (`icon-192.png`, `icon-512.png`, `icon-maskable.png`) are drawn from the same shapes.

## Cache busting
Pages link `style.css?v=N`, `engine.js?v=N`, `docx.js?v=N` and `logo.svg?v=N`. When you change one, bump `N` in the pages and in `docs/sw.js` (and its `CACHE` name) so browsers and the offline copy pick it up.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
People with no technical background who have a piece of writing (an essay, report, email, or document) and want it to read more naturally. They paste text or open a file, press one button, and copy the result.

## Product Purpose
TextMuse rewrites stiff, robotic-sounding wording into plain, natural wording while keeping the meaning, facts, formatting and (by default) the exact word count. Success: a first-time visitor gets a rewritten result without reading anything or asking for help.

## Positioning
Runs entirely on the visitor's device: no server, no AI model, no account, works offline. Facts, numbers, equations, citations and Word formatting are left intact.

## Operating Context
Static HTML/CSS/JS in `docs/`, no build step. Opens directly from disk (file://) or from any static host; a service worker keeps an offline copy when served over http(s).

## Capabilities and Constraints
- One tool: paste or open text, choose Light/Medium/Strong, Humanize, copy or download.
- File types: Word .docx (formatting kept, saved back as .docx), .txt, .md, .tex.
- Word count is kept exactly when "Keep the same word count" is on (default).
- About 260 rewriting rules in `docs/engine.js`. No sentence restructuring, grammar checking or fact checking.
- Text never leaves the device unless the user turns on the optional AI (their own key, their chosen provider); only settings are stored, in localStorage, never the key.

## Brand Commitments
- Name: TextMuse. No author credits, donation, sponsor, badge, social-proof or comparison content anywhere.
- Voice: plain, short, friendly sentences a non-technical person understands. No hype, no detector-evasion promises.

## Evidence on Hand
No testimonials, metrics or screenshots are to be shown. Do not invent any.

## Product Principles
1. The tool is the home page; nothing stands between the visitor and the first result.
2. Every instruction fits in one short sentence.
3. When something goes wrong, say so plainly and offer one obvious next step.
4. Private by construction: no network requests with user text, except the opt-in AI the user switches on each visit.
5. No promotion, ever.

## Accessibility & Inclusion
WCAG 2.2 AA contrast, full keyboard use, visible focus, respects reduced motion and the system light/dark setting.

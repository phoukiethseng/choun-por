---
name: Choun Por
description: The application interface for a Khmer poster studio.
---

# Design System: Choun Por

## Overview

Keep the workspace quiet enough for the poster to be the visual focus. Apply this guidance to the library, editor, and Info Management. Poster artwork has its own palette, typography, and ornament rules.

## Colors

Use the shared variables in [`src/styles.css`](src/styles.css): deep teal `--ink` (`#173c3a`) for emphasis and primary actions, `--paper` (`#fbfcf9`) and `--cream` (`#eef3ee`) for surfaces, `--muted` (`#64746f`) for secondary text, and `--line` (`#d8e1dc`) for borders and separators. Reserve gold for subtle accents and `--danger` (`#9e3f35`) for destructive actions and errors.

## Typography

Use the self-hosted DM Sans and Kantumruy Pro UI stack. Let Khmer text use its natural tracking, leave room for vowel and diacritic marks, and check the line height with actual Khmer strings. Use the app's responsive `rem` sizing for chrome. Poster display and body fonts are chosen separately through the [preset system](docs/preset-curation.md).

## Layout

Keep one clear primary action per task. In Info Management, keep the search, category tabs, and add action above the directory. Use portraits and names for recipient cards and message excerpts for sign-offs. On phones, stack the cards in one column. Open one record in a dedicated editor, and restore the search and directory position on return. Follow the [stable-controls rules](docs/ui-design-rules.md) so changing a status, tab, or language does not shift neighbouring controls.

## Components

Reuse existing buttons, selects, icons, and focus styles. Use a visible selected state that preserves the item's dimensions. Keep destructive actions visually secondary and retain confirmation for record deletion. In bilingual forms, write the visible label in both languages and allow multiline text where it is supported.

## Do's and Don'ts

- **Do** verify the main task in Khmer and English at desktop and mobile widths, including keyboard focus, long text, and empty states.
- **Do** keep decorative Khmer artwork and fonts when reviewing the poster canvas. Use the [artwork provenance notes](docs/poster-artwork-provenance.md) when changing them.
- **Don't** let decorative treatments compete with the artwork or introduce a separate UI font, palette, or set of control styles without a project-wide reason.

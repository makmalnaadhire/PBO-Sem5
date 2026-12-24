# EduTrax Design Direction

EduTrax is a public accessibility reporting and audit service for Kota Balikpapan, Indonesia. It covers public institutions, service offices, and public facilities in the city. The interface borrows from printed public records: warm paper, dark forest ink, one rust accent, editorial serif headings, and numbered ledger entries. It should read like a civic record that Balikpapan residents can inspect, not a SaaS dashboard.

Design Read: public-service accessibility reporting for residents, institutions, and auditors in Kota Balikpapan, in an editorial-documentary visual language, dial ENERGY 1 / RHYTHM 1 / MOTION 1.

## Dials

- ENERGY 1: calm, direct, readable. The task on each screen leads.
- RHYTHM 1: consistent masthead, two-column auth composition, single-column account views. Consistency helps people move between auth screens.
- MOTION 1: hover, focus, and color transitions only. No entrance animation or looping motion.

## Typography

- Plus Jakarta Sans for body and controls: designed in Jakarta, familiar to the Indonesian public-service audience, with clear letterforms for long labels and form text.
- Newsreader for headings: an editorial serif that gives reports and account pages the feel of a public record.
- Body size stays at 1rem or larger. Headings use fluid `clamp()` sizing.

## Palette

| Token | Light | Dark | Reason |
| --- | --- | --- | --- |
| background | `#F4EFE4` | `#0F1714` | Warm paper in light mode, deep ink in dark mode; keeps the record metaphor. |
| surface | `#FFFDF7` | `#16211C` | Separates the active form from the page without a shadow. |
| foreground | `#1B2822` | `#F3EFE5` | High-contrast ink for body and headings. |
| muted | `#4F5D55` | `#ADBBB2` | Secondary copy and hints, still above 6:1 contrast. |
| primary | `#174B3A` | `#2F735B` | Deep forest for primary actions and the wordmark. |
| primary-hover | `#0F3A2C` | `#265F4B` | Darker hover keeps white button text above 7:1 in both themes. |
| accent | `#964E1F` | `#E9B083` | Rust used sparingly for links, focus rings, and ledger numbers. |
| line-strong | `#7C7568` | `#84968C` | 3:1+ control borders on both surfaces. |

Status colors: warning `#7A5315` on `#F8EFD8`, success `#1F6848` on `#EAF4EE`, error `#A1291F` on `#FBEDEA`; dark tokens use `#F0C46F` on `#2F2717`, `#93D9B3` on `#142E23`, `#FF9D91` on `#341B18`. Every pair is paired with a text label, never color alone.

## Layout and Interaction Reasons

- The masthead subtitle and footer name Kota Balikpapan on every page so the service scope is visible without explanation.
- Header, main, and footer share a centered 1440px container with 48px desktop gutters so laptop screens use their width without edge-to-edge lines, and admin/account pages no longer sit in a narrow center column.
- Auth screens use one narrative column for role context and one form column separated by a rule; this keeps the form focused and explains where each role lands after login.
- Master audit uses numbered ledger entries for zone and indicator lists with inline forms beside the relevant row, then a separate weight editor and version history so admin edits one layer at a time without nested cards or modals.
- Moderation lists each report as a ledger row and opens the required reason form inline inside that row, so the archive decision stays attached to the report and the warning text is visible before confirmation.
- One bordered form surface carries the task. No nested cards, gradients, glass, glow, or decorative illustrations.
- Numbered ledger entries are the identity motif and carry sequence or role meaning, not decoration.
- Inputs and buttons are at least 44 px tall with visible labels, 3:1+ borders, and a 2 px focus ring using the accent or its dark-theme counterpart.
- Password inputs include one inline eye button to reveal or mask the typed value, because mistyped passwords on phone keyboards are a common failure; the button has a 44 px target, a dynamic accessible label, and uses an inline SVG rather than an icon library.
- Empty, loading, and error states name the cause and the next action.
- A working light/dark toggle is available in the header and respects `prefers-color-scheme` until the user chooses.
- No logo, avatar, statistics, or testimonials are invented; the wordmark is plain text.

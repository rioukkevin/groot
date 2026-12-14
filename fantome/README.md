# Fantôme

The portfolio as one calm editorial page, plus a chat that answers by **showing**:
a second cursor (the AI's) moves, clicks, scrolls, opens and highlights the answer
on the page, then hands control back. The design reference is the validated
prototype in `design-explorations/fantome/` (index.html + app.js + ghost.js +
tours.js), published at https://claude.ai/artifact/8trQpXHTDN6brwseqvfppN.

## Layout and ownership

```
content/                 data — site.{fr,en}.json, types.ts, index.ts (getContent)
fantome/
  index.tsx              <Fantome locale content /> — the page body
  i18n.ts                interface strings, fr/en (never content about Kévin)
  ui/                    sections and panels (server components where possible)
  chat/                  the chat bar, replies, suggestions            (phase 2)
  ghost/                 cursor engine, tours, path planner             (phase 2)
shared/llm/              intent models, tiers, slots                    (phase 3)
ml/                      training data and trainers                     (phase 3)
```

Dependency direction: `fantome → content, shared`; never the reverse.

## The DOM contract between the page and the cursor

The cursor never calls into React: it finds elements by `data-target`, moves to
them, and clicks them like a person would (`el.click()`), so every path it takes
is a path a visitor can take by hand. The page must therefore expose:

| `data-target` | element | clicking it |
| --- | --- | --- |
| `nav-profile`, `nav-method`, `nav-roles`, `nav-projects`, `nav-stack`, `nav-contact` | menu links | scrolls to the section |
| `profile`, `availability`, `now` | profile section, availability line, "now" block | — |
| `method`, `method-stage-0..3` | method section, each stage (Humain, Besoin, IA, Dév) | — |
| `roles`, `role-<key>`, `role-<key>-toggle`, `role-<key>-section-<i>` | roles section, one role, its expand control, one of its sections | toggle expands/collapses (`aria-expanded`); roles start expanded, so check it before clicking or the click hides the section you meant to show |
| `education` | education block | — |
| `projects`, `project-<key>` | projects index, one row | row opens the project panel |
| `panel`, `panel-close`, `panel-gallery`, `panel-gallery-prev`, `panel-gallery-next`, `panel-section-<i>` (i = paragraph index), `panel-next` | the project panel and its parts; all but `panel` exist only once a project has been opened | close / previous, next image / next project |
| `stack`, `stack-<group index>`, `soft-skills` | stack groups, soft skills | — |
| `contact`, `email`, `email-copy`, `link-github`, `link-linkedin`, `cv`, `cv-fr`, `cv-en`, `contact-form` | contact block and its parts | copy / open link / open PDF |
| `rates`, `rates-toggle` | rates (hidden by default; the chat first dispatches `window.dispatchEvent(new Event("fantome:reveal-rates"))`, exported as `REVEAL_RATES_EVENT` from `fantome/events.ts`) | toggle opens/closes the list |
| `lang-toggle` | FR/EN switch | navigates to the other locale, same hash |

Section ids are the same in both locales: `profile`, `method`, `roles`
(with `education` inside), `projects`, `stack`, `contact`. Styling hooks the
cursor relies on: highlightable text is wrapped in `.t` (marked with
`.hl` then `.on`), hover is mirrored by `.ai-hover`, a method stage lights with
`.lit`, and horizontal/vertical scrollers carry `data-sx` / `data-sy`.

Roles are expanded by default (the detail of experiences is always visible);
the toggle exists so the cursor can still act on it. Rates are the only thing
hidden by default.

## Contact

The form posts `POST /api/contact` with JSON `{ name, email, message, locale }`
and gets `200 { ok: true }` or `400 { error }` (Resend sends the mail, as before).
The email address is always shown as text too.

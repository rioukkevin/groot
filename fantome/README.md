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
| `menu-toggle` | the menu button in the fixed header; `aria-expanded` says whether the drawer is open | opens / closes the menu drawer |
| `menu-drawer` | the menu, a drawer from the left; `inert` and off screen while closed. Open, its items have settled after `MENU_OPEN_MS`; closed, it is gone after `MENU_CLOSE_MS` (both in `fantome/ui/motion.ts`). Esc and a click on the veil close it too | — |
| `nav-profile`, `nav-method`, `nav-roles`, `nav-projects`, `nav-stack`, `nav-games`, `nav-contact` | menu links, inside `menu-drawer` | closes the drawer and scrolls to the section |
| `profile`, `availability`, `now` | profile section, availability line, "now" block | — |
| `method`, `method-stage-0..3` | method section, each stage (Humain, Besoin, IA, Dév) | — |
| `roles`, `role-<key>`, `role-<key>-toggle`, `role-<key>-section-<i>` | roles section, one role, its expand control, one of its sections | toggle expands/collapses (`aria-expanded`); roles start expanded, so check it before clicking or the click hides the section you meant to show |
| `role-<key>-project-<projectKey>` | a project chip inside an expanded role (from `Role.projects` in content) | opens that project's panel, like a project row |
| `education` | education block | — |
| `projects`, `project-<key>` | projects index, one row | row opens the project panel |
| `panel`, `panel-close`, `panel-gallery`, `panel-gallery-prev`, `panel-gallery-next`, `panel-section-<i>` (i = paragraph index), `panel-next` | the project panel and its parts; all but `panel` exist only once a project has been opened | close / previous, next image / next project |
| `panel-role` | "Réalisé chez / Built at <company>" in the open panel, when the project belongs to a role (derived from `Role.projects` by `roleOfProject`) | closes the panel, scrolls to that role, expands it if collapsed, flashes it lime |
| `stack`, `stack-<group index>`, `soft-skills` | stack groups, soft skills | — |
| `games` | the mini-games section (`#games`) | — |
| `games-tab-<tictactoe\|connect4\|nim>` | one game's tab (`role="tab"`, `aria-selected`) | shows that game at once (the previous one slides out over ~320 ms, `inert`); the others keep their state |
| `game-board` | the board of the game shown (only one at a time) | its cells, columns or matches are `<button data-move>`; the AI's own turns click them through `fantome/ghost/api.ts`, so leave them to the game |
| `nim-take-<1\|2\|3>` | in Nim (one row, take 1 to 3, last match loses), the match that takes that many: the last three of the row, only while Nim is shown | takes the matches; like the other moves, a visitor's or the AI's own, so tours leave it alone |
| `game-restart` | the shown game's "Nouvelle partie" button | starts a new game; whoever did not start the last one starts |
| `contact`, `email`, `email-copy`, `link-github`, `link-linkedin`, `cv`, `cv-fr`, `cv-en`, `contact-form` | contact block and its parts | copy / open link / open PDF |
| `contact-kind`, `contact-kind-<cdi\|freelance\|question\|other>` | the form's subject group, one subject chip | the chip checks its radio; CDI and freelance reveal the groups below |
| `contact-project`, `contact-project-<web\|mobile\|architecture\|lead\|other>` | kind of role or project (CDI, freelance only), one chip | toggles its checkbox (several allowed) |
| `contact-workmode`, `contact-workmode-<onsite\|hybrid\|remote>` | work mode (CDI only), one chip | checks its radio |
| `contact-budget`, `contact-budget-<lt6k\|6-15k\|15-40k\|gt40k\|unsure>` | budget (freelance only), one chip | checks its radio |
| `contact-timing`, `contact-timing-<asap\|1-2m\|3-6m\|flexible>` | start (CDI, freelance only), one chip | checks its radio |
| `contact-you` | name, email, company fields | — |
| `rates`, `rates-toggle` | rates (hidden by default; the chat first dispatches `window.dispatchEvent(new Event("fantome:reveal-rates"))`, exported as `REVEAL_RATES_EVENT` from `fantome/events.ts`) | toggle opens/closes the list |
| `lang-toggle` | FR/EN switch | navigates to the other locale, same hash |

nav-* items are only clickable once the drawer is open: open it via menu-toggle (check aria-expanded) first.

Section ids are the same in both locales: `profile`, `method`, `roles`
(with `education` inside), `projects`, `stack`, `games`, `contact`. Styling hooks the
cursor relies on: highlightable text is wrapped in `.t` (marked with
`.hl` then `.on`), hover is mirrored by `.ai-hover`, a method stage lights with
`.lit`, and horizontal/vertical scrollers carry `data-sx` / `data-sy`.
The design system (type and space scales, the four radius tokens, what lime
means) is documented with its tokens at the top of `app/globals.css`.

Roles are expanded by default (the detail of experiences is always visible);
the toggle exists so the cursor can still act on it. Rates are the only thing
hidden by default.

## Contact

The form posts `POST /api/contact` with JSON
`{ kind, name, email, company?, message, locale, project?, workMode?, budget?, timing?, website }`:
`kind` is `cdi | freelance | question | other` (required); `project` is a list of
`web | mobile | architecture | lead | other` (CDI and freelance); `workMode` is
`onsite | hybrid | remote` (CDI); `budget` is `lt6k | 6-15k | 15-40k | gt40k | unsure`
(freelance); `timing` is `asap | 1-2m | 3-6m | flexible` (CDI and freelance);
`website` is the honeypot. Unknown values are refused; a choice that does not
apply to `kind` is dropped. The keys and rules live in `lib/contact.ts`
(`check`, shared by the form and the route), the fr/en labels in
`fantome/ui/contact/strings.ts`. Answers: `200 { ok: true }`, `400 { error }`,
`429` (per-IP throttle), `503` (no Resend key), `502` (Resend refused or failed).
Resend sends the mail to Kévin with the visitor as reply-to, the choices
named in English at the top. The email address is always shown as text too.

## Driving the cursor from another module

The chat owns the cursor's engine; other modules (the games) drive the same
cursor through `fantome/ghost/api.ts`, never through the engine itself:

```ts
import { getGhost, useGhost } from "@/fantome/ghost/api";

const ghost = getGhost(); // null until the chat has mounted; ask at call time
if (ghost) {
  await ghost.whenIdle(); // optional: let a chat tour finish first
  const done = await ghost.play(cell, { label: "joue" }); // move, hover, click: one run
  if (!done) applyMoveAtOnce(); // cancelled: the visitor took back, or the chat took over
}
```

| call | does |
| --- | --- |
| `getGhost()` / `useGhost()` | the API (or null), `{ ghost, busy }` in React; `subscribeGhost(fn)` outside it |
| `busy`, `whenIdle()` | a run is on (a chat tour or another module's) / wait until none is |
| `play(el, o?)` | scroll into view if needed, glide, hover (`hoverMs`, 220), click: one run |
| `moveTo(el, o?)`, `click(el, o?)` | the halves of `play`, each its own run |
| `drive(fn, o?)` | any choreography as one run; `fn(g)` gets the `Gestures` (`move`, `moveTo(x, y)`, `hover`, `click`, `scroll`, `wait`, `label`); let their `Cancelled` errors propagate |
| `park()`, `cancel()` | fly back above the chat bar / stop the current run |

Rules:

- Every call resolves `true` when it completed, `false` when cancelled. Humans
  always win: a wheel, a touch, a click outside the chat, Esc or a navigation
  key cancels any run, and a question in the chat replaces it.
- Runs from other modules are quiet and rest where they end by default (no
  pilot banner, no "you took back" line, no flight back to the chat bar);
  `{ quiet: false }` and `{ park: true }` restore the chat's behaviour.
- The click is a real `el.click()`, so the event is untrusted
  (`isTrusted === false`): disabled buttons ignore it, use `aria-disabled`.
- Under reduced motion or the instant speed, the cursor jumps instead of
  travelling, and draws no trail.

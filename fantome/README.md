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
  ui/hero/               the hero, built live by the AI cursor (see "The hero")
  chat/                  the chat bar, replies, suggestions            (phase 2)
  ghost/                 cursor engine, tours, path planner             (phase 2)
  skynet/                easter egg: "skynet" in the chat, the AI is taken over (red accent, its own voice, Pandora locked)
  eggs/                  chat easter eggs: Pandora/Jarvis answers (orb cursor, violet accent), TL;DR express visit,
                         mood by the visitor's hour (night z's, wake sparkle), troll captcha on 3 sends in 3 s
  devnote/               easter egg: a console note for developers, linking to the form with a hidden "dev" subject
  inspector/             easter egg (desktop): the Konami code opens a component picker; a drawer shows the source
                         (sources.gen.json, from scripts/gen-inspector-sources.ts on predev/prebuild) and live data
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
| `profile`, `availability`, `now` | the hero (`#profile`, fantome/ui/hero), its availability pill, its "now" block. Inside `profile`, tours also use `.about .t` (the about paragraphs, under the first screen) | — |
| `method`, `method-stage-0..3` | method section, each stage (Humain, Besoin, IA, Dév) | — |
| `roles`, `role-<key>`, `role-<key>-toggle`, `role-<key>-section-<i>` | roles section, one role, its expand control, one of its sections | toggle expands/collapses (`aria-expanded`); roles start expanded, so check it before clicking or the click hides the section you meant to show |
| `role-<key>-tech` | the technologies used in an expanded role (grey tags, from `Role.technologies` in content); absent when the list is empty | — |
| `role-<key>-project-<projectKey>` | a project chip inside an expanded role (from `Role.projects` in content) | opens that project's panel, like a project row |
| `education` | education block | — |
| `projects`, `project-<key>` | projects index, one row | row opens the project panel |
| `panel`, `panel-close`, `panel-gallery`, `panel-gallery-prev`, `panel-gallery-next`, `panel-section-<i>` (i = paragraph index), `panel-next` | the project panel and its parts; all but `panel` exist only once a project has been opened | close / previous, next image / next project |
| `panel-role` | "Réalisé chez / Built at <company>" in the open panel, when the project belongs to a role (derived from `Role.projects` by `roleOfProject`) | closes the panel, scrolls to that role, expands it if collapsed, flashes it lime |
| `stack`, `stack-<group index>`, `soft-skills`, `ai-skills`, `ai-skills-<line index>` | stack groups, soft skills, the AI table (below the soft skills, a lime card) | — |
| `games` | the mini-games section (`#games`) | — |
| `games-tab-<tictactoe\|connect4\|nim>` | one game's tab (`role="tab"`, `aria-selected`) | shows that game at once (the previous one slides out over ~320 ms, `inert`); the others keep their state |
| `game-board` | the board of the game shown (only one at a time) | its cells, columns or matches are `<button data-move>`; the AI's own turns click them through `fantome/ghost/api.ts`, so leave them to the game |
| `nim-take-<1\|2\|3>` | in Nim (one row, take 1 to 3, last match loses), the match that takes that many: the last three of the row, only while Nim is shown | takes the matches; like the other moves, a visitor's or the AI's own, so tours leave it alone |
| `game-restart` | the shown game's "Nouvelle partie" button | starts a new game; whoever did not start the last one starts |
| `contact`, `email`, `email-copy`, `link-github`, `link-linkedin`, `cv`, `cv-fr`, `cv-en`, `contact-form` | contact block and its parts | copy / open link / open PDF |
| `contact-kind`, `contact-kind-<cdi\|freelance\|question\|other\|dev>` | the form's subject group, one subject chip | the chip checks its radio; CDI and freelance reveal the groups below; `dev` exists only with `?dev=<code>` in the address |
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

## The hero

`fantome/ui/hero/` is the top section (`#profile`). Its first screen arrives
as a wireframe, a dot grid with a dashed slot per piece, and the real AI
cursor builds it in front of the visitor, one piece by hand (about 9 s):
it fetches the availability pill from beyond the top-left corner and drags
it into its slot, types the name (the clip follows the cursor), drags the
photo into its frame, pulls the tagline out of the chat bar, pastes the
"now" block askew and drags it until it snaps to the column's guide, and
stretches the call to action by its right handle. Then the wireframe clears,
the scroll cue shows and the run ends with the cursor parked, idle.

- `Hero.tsx` (server) renders the final layout; `build.ts` only poses pieces
  with CSS variables and clips, so nothing moves in the layout and a tour can
  land on any piece at any time. `Director.tsx` (client) starts the run,
  `field.ts` paints the dot grid (canvas 2D, lit by the AI cursor and the
  visitor's pointer), `strings.ts` holds the build's labels, `hero.css` is
  scoped under `.hero-build`.
- The section's `data-build` is `draft` (server), `play` (building) or
  `done`. Any click, wheel, touch or key, or a question in the chat, settles
  `done` at once. Reduced motion, a load scrolled past the
  hero or with another section's hash, and a language switch go straight to
  `done`. Without a running script, CSS shows the finished hero after 3 s.
- The run is a quiet `drive()` through `ghost/api.ts`; it replaces the
  chat's own entrance and ends parked, so whatever waits for an idle cursor
  follows it.

## Contact

The form posts `POST /api/contact` with JSON
`{ kind, name, email, company?, message, locale, project?, workMode?, budget?, timing?, website }`:
`kind` is `cdi | freelance | question | other | dev` (required; `dev` is offered only from the console's link); `project` is a list of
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
| `say(text, { kind?, near? })`, `hush()` | one line in the speech bubble next to the cursor (and the screen readers' live region) / take it away |
| `wave(on)` | the parked cursor turns into a waving hand (`#ghost.wave`; still under reduced motion); refused while a run is on or the chat's answer is shown, taken away when a run starts. The method shows it while its AI stage is in front |

Rules:

- Every call resolves `true` when it completed, `false` when cancelled. Humans
  always win: a wheel, a touch, a click outside the chat, Esc or a navigation
  key cancels any run, and a question in the chat replaces it.
- Runs from other modules are quiet and rest where they end by default (no
  pilot banner, no "you took back" line, no flight back to the chat bar);
  `{ quiet: false }` and `{ park: true }` restore the chat's behaviour.
- The click is a real `el.click()`, so the event is untrusted
  (`isTrusted === false`): disabled buttons ignore it, use `aria-disabled`.
- Under reduced motion, the cursor jumps instead of
  travelling, and draws no trail.

## The speech bubble

The AI talks only through a bubble that follows its cursor (`ghost/bubble.ts`,
styled in `bubble.css`); the chat bar keeps the loop (Humain, Besoin, IA,
Dév), the suggestions and the question. Pure parts, tested in `tests/speech.test.ts`:
`ghost/speech.ts` (who may speak), `ghost/perch.ts` (where the bubble sits),
`games/commentary.ts` (what a game remarks on, and how often).

- `answer`: the chat's reply, one per question, replacing whatever is shown;
  a script with several `say` steps (the guided tour) says one per step.
- `comment` (the default for other modules): never over an answer still being
  read. The games remark on the first move, one strong move of the visitor's
  per game, now and then their own move (two visitor moves apart at least,
  half the time), and always on the result.
- `welcome`: once per visit (`sessionStorage` `fantome.welcomed`), after the
  entrance, not on a deep link, not while the visitor types, and never over
  another module's run (it goes as soon as one starts).

A line stays its reading time (by length) once typed, and at least until the
run that said it ends. A click on it, Esc, a take-back or a new question makes
it go. The bubble keeps clear of the cursor, its label, the element pointed at
(or `near`), the header, the pilot banner and the chat bar, and flips near
the edges. Reduced motion: no typing, no travel, a fade.

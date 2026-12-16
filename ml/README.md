# Intent models

Two tiers of classifier, one model per language in each. They pick which part
of the page answers a question — the AI cursor then moves there — and the
answer is the page's own content, so a model never states a fact and cannot
invent one. `shared/llm/understand.ts` is the one entry the page calls:

```ts
understand(question, locale, content) // → { intent, confidence, runnerUp, tier, unsure, project?, role?, game? }
```

`unsure` is the gate the eval numbers below go through: confidence under 0.5,
or less than 0.15 ahead of the runner-up. `game` (`tictactoe`, `connect4`, `nim`) is
the mini-game a `play_game` question names, found by keyword ("morpion",
"puissance 4", "allumettes"…). `project` and `role` are content
keys found by name or alias in the question (`shared/llm/slots.ts`), looked
for only when the intent is about projects (`get_project`, `get_photos`,
`list_projects`) or roles (`get_role`, `list_roles`); a named one narrows the
list intent to the single one.

| tier  | file                          | size    | intents | when it answers                         |
| ----- | ----------------------------- | ------- | ------- | --------------------------------------- |
| light | `public/models/intent-{lang}.json`   | 257 KB  | 15      | from the first keystroke                |
| full  | `public/models/chat-{lang}.<hash>.bin` | 6.70 MB | 30      | once the page has loaded and gone quiet |

```bash
bun run ml:train          # light tier · ~75s · python3, no dependencies
bun run ml:parity         # light tier · browser features == trainer features
bun run ml:train:chat     # full tier · ~1 min · uv brings numpy
bun run ml:parity:chat    # full tier · browser features == trainer features
bun run ml:eval:chat      # full tier · the shipped .bin, run by the browser code, matches the trainer
```

## Why not a small language model

A model that *writes* fluent, factual prose does not exist at these sizes —
100 MB is roughly the floor, and that is a per-visitor download. What was
actually missing was not writing but *deciding*: which tool answers this
question. Deciding fits in 256 KB; deciding well, with typos, lead-ins,
text-message spellings and the other language mixed in, fits in 6.7 MB.

## The light tier

Hashed character n-grams (3–5, plus whole words) into 7 168 buckets, feeding
multinomial logistic regression, quantised to int8. Trained by `train.py` on
`data.py`: templates crossed with slot fills. Fourteen intents: profile,
availability, rates, contact, roles, one role, projects, one project, skills,
education, CV, approach, tour, games, unknown. Held-out accuracy is 88%
(en) and 88% (fr); on the independent eval through the same gate as the full
tier, about 70% — a stopgap for the first seconds, not the model that matters.

## The full tier

fastText-shaped: hashed character n-grams (3–6), whole words, word bigrams
and a token-count marker → an int8 embedding table → mean pool → a 48-unit
ReLU layer → softmax over 30 intents. The table is 418 043 buckets × 16
dims; that number is derived from the byte budget downwards (the largest
prime that fits), so each file is exactly 6 699 888 bytes. More buckets means
fewer hash collisions, which is the one thing that gets better with size here.

Trained by `train_chat.py` on `data/<lang>/`:

- `templates.*.json` — phrasings per intent, with `{company}` `{project}`
  `{tech}` `{when}` `{work}` placeholders filled from `slots.json`;
- `questions.*.json` — the golden set: a thousand questions per language,
  written the way visitors type them and labelled with intent. They are
  always trained on (never held out). `questions.fantome.json` is the
  acceptance test in `tests/intent.test.ts`: 124 questions per language over
  every intent, a third of them about Kévin in the third person, labelled with the project or role they name;
- `unknown.json` — what the site cannot answer, so the model can say so;
- `eval.json` — an independent test set, written without sight of the
  templates. Short questions get written the same way twice ("your email",
  "merci"), so the trainer sets aside every eval row that also appears among
  the templates, in either language, and reports the rest separately. That
  unseen-only number is the one that matters, and the one the header carries.

Each row is noised at build time (`chat_augment.py`): keyboard-aware typos,
lead-ins and tails, a lost word, casing, punctuation. Each model also learns
about half of the other language's rows, because visitors on /fr type English
and vice versa. Held-out is by template, not by row, so the number is honest.

Unseen-only eval through the 0.5/0.15 gate: 91.4% (en, 443 rows) and 93.0%
(fr, 459 rows); top-1 95.0% and 94.6%. Being unsure about nonsense counts as
right. One seed is one draw: retraining the same data with seeds 11 and 22
moves these by one to two points. Averaged over the three seeds and on the
same rows, the data before `templates.visitors.json` scored 91.6% (en) and
93.3% (fr), the data now 91.8% and 94.0%.

Blind sets were written by someone who never saw the training data, and
were measured before being merged into `eval.json`:

- the method (`get_approach`, 25 rows): 72% (en), 80% (fr);
- questions about Kévin in the third person (60 rows): 90% (en), 97% (fr) —
  88% for both before the third-person round, 72% for the terminal models;
  the guided tour (`get_tour`, 15 rows): 87% (en), 67% (fr); `help` (8 rows):
  75%, 88%. The tour and help numbers were taken after a second pass of
  templates written on seeing only these aggregates, not the rows.
- the mini-games (`play_game`): a first set of 30 rows per language was
  not kept blind (its writer's report quoted rows, typos and names, and the
  templates and the game keywords were written after reading it). On a
  second set written afterwards and scored once, untouched: 87% (en) and
  77% (fr) with the full tier, every miss unsure rather than wrong; the game
  is found in 15 and 16 of 18 rows that name one, with no false hits; the 25
  contrast rows (contact, help, tour, skills, other games) hold at 92% and
  88%. The light tier gets 43% and 27% of these: it is the full tier that
  carries this intent.

`bun test tests/intent.test.ts` runs `questions.fantome.json` through the
shipped files and `understand()`: every row must land on its intent, sure,
with its project or role, on the full tier; the light tier must get at least
80% of the rows it has a label for.

### The visitor prompt sets

`tests/data/prompts.fr.json` and `prompts.en.json` hold 3 000 prompts each,
written blind (no sight of `ml/data`), the way visitors type them: tu and
vous or native and non-native English, third person, recruiters and the
curious, one word to long context, chat spelling and typos, over the 30
intents, with the project, role or game they name. None is trained on
(checked against every training row and every template with its slots
filled), and none must ever be: write new templates from the aggregates
`ml:bench` prints, not from its rows. A second blind labelling agreed on
2 982 (fr) and 2 975 (en) labels; the others are marked `ambiguous`.

`tests/prompts.test.ts` scores what the page does with each prompt
(`understand()` then `respond()`) against regression floors, overall and per
intent, set from three seeds (a single intent moves 4 to 5 points between
seeds). On the shipped models:

| | right | acts on the wrong intent | suggestions | names picked up |
| --- | --- | --- | --- | --- |
| fr | 85.7% (was 76.9%) | 3.7% (5.4%) | 10.6% (17.7%) | 98.6% (91.9%) |
| en | 86.1% (was 80.7%) | 3.4% (6.0%) | 10.5% (13.3%) | 95.8% (95.4%) |

The "was" column is before `templates.visitors.json` in each language,
written in rounds by someone who saw only the per-intent scores and the
confusion counts, never a prompt; every template that matched a prompt was
then dropped. Those rounds were steered by these sets, so their scores are
optimistic; `eval.json` above is the independent figure. Names are also
matched through one typo ("pandroa", "tecnhis", "puissace 4").

```bash
bun run ml:bench            # fr: per intent, the frequent confusions
bun run ml:bench en         # the same in English
bun run ml:bench --misses   # and every miss
```

### File layout

```
"KRNN" · uint32 LE header length (2048) · JSON header, space-padded ·
int8 table (buckets × dim) · float32 head: w1 (48×16), b1, w2 (30×48), b2
```

The header carries the labels, the per-dimension dequantisation scales and
the training stats. `public/models/chat-manifest.json` points the browser at
the current file; the hash in the name lets `next.config.ts` mark it immutable.

## The hand-over

`shared/llm/model-tiers.ts` fetches the full model after `load`, on an idle
callback, streaming so the page can show what is arriving with the file's own
numbers (`subscribeTiers`, `getTierSnapshot`). It skips the download under data saver. When the
file has parsed, `classify()` in `shared/llm/intent.ts` starts using it; the
visitor is not told, except by the better answers.

## The parity tests

`shared/llm/intent.ts` and `shared/llm/chat-model.ts` re-implement the two
feature extractors in TypeScript. Each must agree bucket-for-bucket with its
Python original or every prediction degrades silently, without ever throwing.
`parity.mjs` and `parity_chat.mts` run the same inputs through both sides;
`eval_chat.mts` goes further and runs the shipped file through the browser's
inference code, checking every prediction and confidence against the trainer's.

## Degradation

If the full model never arrives, the light one keeps answering. If the light
one 404s, `understand()` returns `unknown` and `unsure`; under the floors it
returns `unsure`. Either way the chat offers suggestions instead of moving
the cursor. The feature gets worse, never absent.

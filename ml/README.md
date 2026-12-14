# Intent models

Two tiers of classifier, one model per language in each. They pick which part
of the page answers a question — the AI cursor then moves there — and the
answer is the page's own content, so a model never states a fact and cannot
invent one. `shared/llm/understand.ts` is the one entry the page calls:

```ts
understand(question, locale, content) // → { intent, confidence, runnerUp, tier, unsure, project?, role? }
```

`unsure` is the gate the eval numbers below go through: confidence under 0.5,
or less than 0.15 ahead of the runner-up. `project` and `role` are content
keys found by name or alias in the question (`shared/llm/slots.ts`), looked
for only when the intent is about projects (`get_project`, `get_photos`,
`list_projects`) or roles (`get_role`, `list_roles`); a named one narrows the
list intent to the single one.

| tier  | file                          | size    | intents | when it answers                         |
| ----- | ----------------------------- | ------- | ------- | --------------------------------------- |
| light | `public/models/intent-{lang}.json`   | 252 KB  | 13      | from the first keystroke                |
| full  | `public/models/chat-{lang}.<hash>.bin` | 6.70 MB | 28      | once the page has loaded and gone quiet |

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

Hashed character n-grams (3–5, plus whole words) into 8 192 buckets, feeding
multinomial logistic regression, quantised to int8. Trained by `train.py` on
`data.py`: templates crossed with slot fills. Thirteen intents: profile,
availability, rates, contact, roles, one role, projects, one project, skills,
education, CV, approach, unknown. Held-out accuracy is 90%
(en) and 87% (fr); on the independent eval through the same gate as the full
tier, about 70% — a stopgap for the first seconds, not the model that matters.

## The full tier

fastText-shaped: hashed character n-grams (3–6), whole words, word bigrams
and a token-count marker → an int8 embedding table → mean pool → a 48-unit
ReLU layer → softmax over 28 intents. The table is 418 073 buckets × 16
dims; that number is derived from the byte budget downwards (the largest
prime that fits), so each file is exactly 6 699 976 bytes. Dropping two
terminal-only intents (`clear`, `set_voice`) and adding `get_approach` moved
it from 418 051. More buckets means
fewer hash collisions, which is the one thing that gets better with size here.

Trained by `train_chat.py` on `data/<lang>/`:

- `templates.*.json` — phrasings per intent, with `{company}` `{project}`
  `{tech}` `{when}` `{work}` placeholders filled from `slots.json`;
- `questions.*.json` — the golden set: a thousand questions per language,
  written the way visitors type them and labelled with intent. They are
  always trained on (never held out). `questions.fantome.json` is the
  acceptance test in `tests/intent.test.ts`: 84 questions per language over
  every intent, labelled with the project or role they name;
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

Unseen-only eval through the 0.5/0.15 gate: 94.1% (en, 287 rows) and 95.1%
(fr, 305 rows); top-1 96.9% and 95.4%. The same rows through the previous
(terminal) models: 75.3% and 78.0%, or 89.6% and 91.9% leaving out
`get_approach`, which they did not know. One caveat: a second round of
`get_approach` templates was written after the first round's misses were
printed, so that intent's eval rows flatter it. The honest number for it is a
blind set written afterwards by someone who never saw the data, merged into
`eval.json` only once measured: 72% (en) and 80% (fr) of 25 rows, every other
intent 59/60. Being unsure about nonsense counts as right.

`bun test tests/intent.test.ts` runs `questions.fantome.json` through the
shipped files and `understand()`: every row must land on its intent, sure,
with its project or role, on the full tier; the light tier must get at least
80% of the rows it has a label for.

### File layout

```
"KRNN" · uint32 LE header length (2048) · JSON header, space-padded ·
int8 table (buckets × dim) · float32 head: w1 (48×16), b1, w2 (28×48), b2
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

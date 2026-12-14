# groot — Kévin Riou's portfolio

One page per language (`/fr`, `/en`), called **Fantôme**: a calm editorial page
plus a chat that answers by showing things on the page. Next.js 16 + React 19,
run with Bun. There is no CMS and no database: the content is static JSON in
the repo, and the pages are prerendered at build.

## Run it

```bash
bun install
bun dev          # http://localhost:3000 → redirects to /en or /fr
bun test         # unit tests
bun run lint
bunx tsc --noEmit
bun run build    # what Vercel runs
```

Only one environment variable matters, see `.env.example`:

- `RESEND_API_KEY`: sends the contact form. Without it, the form answers 503.
- `NEXT_PUBLIC_SITE_URL` (optional): the canonical origin. Vercel's production
  URL is used when it is unset.

## Edit the content

Everything the site says about Kévin is in `content/`:

| file | what |
| --- | --- |
| `content/site.fr.json`, `content/site.en.json` | the content, one file per language |
| `content/types.ts` | its shape (`SiteContent`), with a comment on each field |
| `content/index.ts` | `getContent(locale)`, the only way code reads it |

To change something, edit both JSON files: they share the same keys in the same
order. Then run `bun test`. It checks that both languages list the same projects
and roles, and that every image and CV path exists. Commit and push, and the
deploy rebuilds the pages.

- **Profile**: `profile.sections_md` holds markdown blocks. `now` is a fenced
  ```` ```diff ```` block where `+` lines are current facts (the MCP tools read
  those). `rates` and `contact` are `- **label** · value` lists.
- **Projects**: `projects[]`. Order in the file is order on the page. `images`
  are public paths, thumbnail first.
- **Images**: `public/projects/<key>/…` (compressed JPG/GIF). The portrait is
  `public/me.jpg`. The CVs are `public/cv/Kevin-RIOU-CV-{fr,en}.pdf`: drop a new
  export under the same name to update one.
- **Interface strings** (buttons, labels) are not content. They live in
  `fantome/i18n.ts`.

## Layout

```
app/(site)/[locale]/   the page, its layout and its share card (prerendered /en, /fr)
app/api/contact/       POST { name, email, message, locale } → Resend
app/api/portfolio-mcp/ read-only MCP server over the content (JSON-RPC)
app/.well-known/       MCP discovery document
app/llms.txt, llms-full.txt, sitemap.ts, robots.ts
content/               the static content (see above)
fantome/               the page UI, see fantome/README.md
lib/                   llms.txt builder, MCP tool definitions, contact validation
shared/content/        locale plumbing, plain facts derived from the markdown blocks
shared/seo/            metadata, JSON-LD, share card, in-page WebMCP
shared/markdown/       small markdown parser and renderer
shared/llm/, ml/       the in-browser intent models and their training
proxy.ts               sends a bare path to /en or /fr (cookie, then Accept-Language, then country)
```

## For machines

The same content is served as `/llms.txt` and `/llms-full.txt` (`?lang=fr`).
A read-only MCP server runs at `/api/portfolio-mcp`, discoverable at
`/.well-known/mcp.json`. The page registers the same tools with WebMCP when the
browser supports it.

import { getContent } from "@/content";
import { llmsTxt, requestedLocale } from "@/lib/llms";

/**
 * /llms.txt — the convention for handing a language model a clean read of the site.
 * `?lang=fr` serves the French; the default follows Accept-Language.
 */
export function GET(req: Request) {
  const locale = requestedLocale(req);
  return new Response(llmsTxt(getContent(locale), locale, false), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

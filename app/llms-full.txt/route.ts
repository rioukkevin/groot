import { getContent } from "@/content";
import { llmsTxt, requestedLocale } from "@/lib/llms";

/**
 * /llms-full.txt — every word, for a model that wants the whole thing.
 * `?lang=fr` serves the French; the default follows Accept-Language.
 */
export function GET(req: Request) {
  const locale = requestedLocale(req);
  return new Response(llmsTxt(getContent(locale), locale, true), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

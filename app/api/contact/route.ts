import { Resend } from "resend";

import { clean, validate } from "@/lib/contact";

export const runtime = "nodejs";

const TO = "riou.kkevin@gmail.com";
const FROM = "portfolio <contact@nare.li>";

/**
 * Best-effort per-IP throttle. Serverless instances are not shared, so this
 * slows a single client hammering one instance rather than acting as a real
 * global limit — a speed bump, not a guarantee.
 */
const hits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 3;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const error = (message: string, status: number) => Response.json({ error: message }, { status });

/**
 * The contact form: validates server-side, then mails Kévin through Resend
 * with the visitor as reply-to. `website` is a honeypot a person never fills.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error("Malformed request.", 400);
  }

  // A bot filled the hidden field: answer 200 so it cannot tell it was caught.
  if (typeof body === "object" && body !== null && clean((body as { website?: unknown }).website, 200)) {
    return Response.json({ ok: true });
  }

  const msg = validate(body);
  if ("error" in msg) return error(msg.error, 400);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  if (rateLimited(ip)) return error("Too many messages in a short window. Try again in a minute.", 429);

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("[contact] RESEND_API_KEY is not set");
    return error("The mail service is not configured on this deployment.", 503);
  }

  try {
    const { error: refused } = await new Resend(key).emails.send({
      from: FROM,
      to: TO,
      replyTo: msg.email,
      subject: `Portfolio · ${msg.name}`,
      text: `${msg.message}\n\n--\n${msg.name} <${msg.email}> · ${msg.locale}\nSent from the portfolio.`,
    });
    if (refused) {
      console.error("[contact] resend error", refused);
      return error("The mail service refused the message. Try again shortly.", 502);
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[contact] send failed", e);
    return error(`Could not send just now. Email ${TO} directly.`, 502);
  }
}

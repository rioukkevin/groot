import { existsSync } from "node:fs";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { getContent } from "@/content";
import { POST } from "@/app/api/contact/route";
import { check, composeEmail, validate } from "@/lib/contact";
import { llmsTxt } from "@/lib/llms";
import { TOOLS, toolByName } from "@/lib/mcp-tools";
import { contactChannels, email, listPairs, nowLines, plainText, rates, roleOfProject } from "@/shared/content/derive";
import { LOCALES } from "@/shared/content/locale";
import { personJsonLd } from "@/shared/seo/seo";

import type { ContactMessage } from "@/lib/contact";

const en = getContent("en");
const fr = getContent("fr");

describe("static content", () => {
  test("both locales name the same projects and roles, in the same order", () => {
    expect(fr.projects.map((p) => p.key)).toEqual(en.projects.map((p) => p.key));
    expect(fr.roles.map((r) => r.key)).toEqual(en.roles.map((r) => r.key));
  });
  test("every image, portrait and CV it points to exists under public/", () => {
    for (const locale of LOCALES) {
      const c = getContent(locale);
      const paths = [...c.projects.flatMap((p) => p.images), c.portrait, c.cv.fr, c.cv.en];
      const missing = paths.filter((p) => !existsSync(join(process.cwd(), "public", p)));
      expect(missing).toEqual([]);
    }
  });
  test("roles link existing projects, each project to at most one role, the same in both locales", () => {
    expect(fr.roles.map((r) => r.projects ?? [])).toEqual(en.roles.map((r) => r.projects ?? []));
    const keys = new Set(en.projects.map((p) => p.key));
    const linked = en.roles.flatMap((r) => r.projects ?? []);
    expect(linked.filter((k) => !keys.has(k))).toEqual([]);
    expect(new Set(linked).size).toBe(linked.length);
    expect(roleOfProject(en, "diagevol")?.key).toBe("alpha8");
    expect(roleOfProject(en, "nope")).toBeUndefined();
  });
});

describe("derived facts", () => {
  test("reads the contact and rates lists", () => {
    expect(email(en)).toBe("riou.kkevin@gmail.com");
    expect(contactChannels(en).map((c) => c.label)).toContain("github");
    expect(rates(fr).length).toBeGreaterThan(0);
    expect(listPairs("- **a** · b `c`\nnot a pair")).toEqual([{ label: "a", value: "b c" }]);
  });
  test("now is the added lines of the diff", () => {
    expect(nowLines(en)).toContain(en.profile.availability);
  });
  test("plain text drops markup", () => {
    expect(plainText("- **x** · y\n\n```diff\n")).toBe("x · y");
  });
});

describe("machine-readable views", () => {
  test("llms.txt carries the profile, every project, and the CVs", () => {
    const txt = llmsTxt(en, "en", false);
    expect(txt).toContain(`# ${en.profile.name}`);
    for (const p of en.projects) expect(txt).toContain(`### ${p.name}`);
    expect(txt).toContain(en.cv.fr);
  });
  test("JSON-LD names the person and links github", () => {
    const ld = personJsonLd(fr, "fr");
    const person = ld["@graph"][0] as { name: string; sameAs: string[] };
    expect(person.name).toBe(fr.profile.name);
    expect(person.sameAs).toContain("https://github.com/rioukkevin");
  });
  test("every MCP tool answers", () => {
    for (const t of TOOLS) {
      expect(() => JSON.stringify(t.run({ key: "britch", query: "react" }, en))).not.toThrow();
    }
    expect(toolByName("get_project")?.run({ key: "britch" }, en)).toMatchObject({ key: "britch" });
    const found = toolByName("search_content")?.run({ query: "typescript" }, en) as { skills: string[] };
    expect(found.skills.length).toBeGreaterThan(0);
  });
});

describe("contact validation", () => {
  const base = { name: "Ada", email: "ada@example.com", message: "Hello\nthere", locale: "fr" as const };
  const cdi = { ...base, kind: "cdi", project: ["web", "mobile"], workMode: "hybrid", timing: "asap" };
  test("accepts the contract, keeps newlines, and fills what is absent", () => {
    expect(validate(cdi)).toEqual({
      ...base,
      kind: "cdi",
      company: "",
      project: ["web", "mobile"],
      workMode: "hybrid",
      budget: null,
      timing: "asap",
    });
    expect(validate({ ...base, kind: "question" })).toMatchObject({ kind: "question", project: [], timing: null });
  });
  test("drops the choices that do not apply to the subject", () => {
    // A budget is a mission's, a work mode a CDI's; a question carries neither.
    expect(validate({ ...cdi, budget: "lt6k" })).toMatchObject({ budget: null, workMode: "hybrid" });
    expect(validate({ ...cdi, kind: "freelance", budget: "lt6k" })).toMatchObject({ budget: "lt6k", workMode: null });
    expect(validate({ ...cdi, kind: "other" })).toMatchObject({ project: [], workMode: null, timing: null });
    expect(validate({ ...cdi, project: ["web", "web"] })).toMatchObject({ project: ["web"] });
  });
  test("refuses what the contract does not allow", () => {
    expect(validate(null)).toHaveProperty("error");
    expect(validate({ ...cdi, name: " " })).toEqual({ error: "Missing: name" });
    expect(validate({ ...base })).toEqual({ error: "Missing: kind" });
    expect(validate({ locale: "en" })).toEqual({ error: "Missing: kind, name, email, message" });
    expect(validate({ ...cdi, email: "nope" })).toEqual({ error: "Invalid email address." });
    expect(validate({ ...cdi, locale: "de" })).toEqual({ error: "Invalid locale." });
    expect(validate({ ...cdi, kind: "internship" })).toEqual({ error: "Invalid kind." });
    expect(validate({ ...cdi, project: ["web", "blockchain"] })).toEqual({ error: "Invalid project." });
    expect(validate({ ...cdi, project: "web" })).toEqual({ error: "Invalid project." });
    expect(validate({ ...cdi, workMode: "mars" })).toEqual({ error: "Invalid workMode." });
    expect(validate({ ...cdi, timing: "yesterday" })).toEqual({ error: "Invalid timing." });
    // Unknown values are refused even where the choice would be dropped.
    expect(validate({ ...cdi, budget: "a lot" })).toEqual({ error: "Invalid budget." });
  });
  test("reports every problem per field for the form", () => {
    expect(check({ locale: "fr", email: "x" })).toEqual({
      problems: { kind: "missing", name: "missing", email: "invalid", message: "missing" },
    });
  });
  test("composes the email with the choices named in English", () => {
    const msg = validate({ ...cdi, company: "Acme" }) as ContactMessage;
    const { subject, text } = composeEmail(msg);
    expect(subject).toBe("Portfolio · Permanent role (CDI) · Ada (Acme)");
    expect(text).toContain("Web application, Mobile app");
    expect(text).toContain("Hybrid");
    expect(text).toContain("As soon as possible");
    expect(text).not.toContain("Budget");
    expect(text).toContain("Hello\nthere");
    const q = composeEmail(validate({ ...base, kind: "question" }) as ContactMessage);
    expect(q.subject).toBe("Portfolio · Question · Ada");
  });
});

describe("contact route (never sends: no key, or refused before sending)", () => {
  const post = (body: unknown, ip: string) =>
    POST(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
  const valid = { kind: "freelance", name: "Ada", email: "ada@example.com", message: "Hi", locale: "en", budget: "unsure" };
  const key = process.env.RESEND_API_KEY;
  // .env.local holds a real key and Bun loads it: remove it so nothing can be mailed.
  beforeAll(() => void delete process.env.RESEND_API_KEY);
  afterAll(() => void (key !== undefined && (process.env.RESEND_API_KEY = key)));

  test("400 on malformed or invalid bodies", async () => {
    expect((await post("{nope", "10.0.0.1")).status).toBe(400);
    const res = await post({ ...valid, kind: "" }, "10.0.0.1");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Missing: kind" });
  });
  test("the honeypot answers 200 and stops there", async () => {
    const res = await post({ ...valid, website: "spam.example" }, "10.0.0.2");
    expect(res.status).toBe(200);
  });
  test("a valid body reaches the mailer: 503 without a key, then 429 past the limit", async () => {
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await post(valid, "10.0.0.3")).status);
    expect(codes).toEqual([503, 503, 503, 429]);
  });
});

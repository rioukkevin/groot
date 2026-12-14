import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { getContent } from "@/content";
import { validate } from "@/lib/contact";
import { llmsTxt } from "@/lib/llms";
import { TOOLS, toolByName } from "@/lib/mcp-tools";
import { contactChannels, email, listPairs, nowLines, plainText, rates } from "@/shared/content/derive";
import { LOCALES } from "@/shared/content/locale";
import { personJsonLd } from "@/shared/seo/seo";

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
  const ok = { name: "Ada", email: "ada@example.com", message: "Hello\nthere", locale: "fr" as const };
  test("accepts the contract and keeps newlines in the message", () => {
    expect(validate(ok)).toEqual(ok);
  });
  test("refuses what the contract does not allow", () => {
    expect(validate(null)).toHaveProperty("error");
    expect(validate({ ...ok, name: " " })).toEqual({ error: "Missing: name" });
    expect(validate({ ...ok, email: "nope" })).toEqual({ error: "Invalid email address." });
    expect(validate({ ...ok, locale: "de" })).toEqual({ error: "Invalid locale." });
  });
});

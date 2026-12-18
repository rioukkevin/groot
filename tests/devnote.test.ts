import { describe, expect, test } from "bun:test";

import { DEV_CODE, devLink, parseDevCode } from "@/fantome/devnote/code";
import { contactStrings } from "@/fantome/ui/contact/strings";
import { KINDS, VISIBLE_KINDS, composeEmail, validate } from "@/lib/contact";

import type { ContactMessage } from "@/lib/contact";

describe("the console's code", () => {
  test("is read from the query string, case aside", () => {
    expect(parseDevCode(`?dev=${DEV_CODE}`)).toBe(DEV_CODE);
    expect(parseDevCode("?dev=console-42")).toBe("CONSOLE-42");
    expect(parseDevCode("?x=1&dev=%20abc%20")).toBe("ABC");
  });
  test("is null when absent or malformed", () => {
    expect(parseDevCode("")).toBeNull();
    expect(parseDevCode("?dev=")).toBeNull();
    expect(parseDevCode("?dev=-42")).toBeNull();
    expect(parseDevCode("?dev=<script>")).toBeNull();
    expect(parseDevCode("?dev=a%0Ab")).toBeNull();
    expect(parseDevCode(`?dev=${"A".repeat(25)}`)).toBeNull();
  });
  test("travels in a link to the locale's contact form", () => {
    const link = devLink("https://example.com", "fr");
    expect(link).toBe(`https://example.com/fr?dev=${DEV_CODE}#write`);
    expect(parseDevCode(new URL(link).search)).toBe(DEV_CODE);
  });
  test("opens the message, in both languages", () => {
    expect(contactStrings("fr").devCode("X")).toBe("Code console : X\n\n");
    expect(contactStrings("en").devCode("X")).toBe("Console code: X\n\n");
  });
});

describe("the developer subject", () => {
  const dev = {
    kind: "dev",
    name: "Ada",
    email: "ada@example.com",
    message: "Code console : CONSOLE-42\n\nHi",
    locale: "fr",
  };
  test("is hidden from the visible subjects but accepted by the server", () => {
    expect(VISIBLE_KINDS).not.toContain("dev" as never);
    expect(KINDS).toContain("dev");
    expect(validate(dev)).toMatchObject({ kind: "dev", message: dev.message });
  });
  test("carries no other choice", () => {
    expect(validate({ ...dev, project: ["web"], workMode: "remote", budget: "lt6k", timing: "asap" })).toMatchObject({
      project: [],
      workMode: null,
      budget: null,
      timing: null,
    });
  });
  test("still needs the rest of the form", () => {
    expect(validate({ ...dev, name: "" })).toEqual({ error: "Missing: name" });
    expect(validate({ ...dev, email: "nope" })).toEqual({ error: "Invalid email address." });
    expect(validate({ ...dev, kind: "DEV" })).toEqual({ error: "Invalid kind." });
  });
  test("is named in the email Kévin receives", () => {
    const { subject, text } = composeEmail(validate(dev) as ContactMessage);
    expect(subject).toBe("Portfolio · Developer (console easter egg) · Ada");
    expect(text).toContain("Subject    Developer (console easter egg)");
    expect(text).toContain("CONSOLE-42");
  });
});

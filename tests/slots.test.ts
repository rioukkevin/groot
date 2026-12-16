/**
 * The named things inside a question, with the slips visitors make typing
 * them, and the guards that keep a hesitant model from acting on a name.
 *
 *   bun test tests/slots.test.ts
 */
import { describe, expect, test } from "bun:test";

import { getContent } from "@/content";
import { respond } from "@/fantome/chat/respond";
import { firstGoal } from "@/fantome/ghost/tours";
import { strings } from "@/fantome/i18n";
import { findGame, findProject, findRole, near } from "@/shared/llm/slots";

import type { Understanding } from "@/shared/llm/understand";

const fr = getContent("fr");

describe("a name with a typo is still that name", () => {
  test("one letter added, dropped, changed, or two swapped", () => {
    for (const w of ["pandroa", "pandor", "pandoraa", "pandira"]) expect(near(w, "pandora")).toBe(true);
    expect(near("pandoar", "pandora")).toBe(true);
  });

  test("never two slips, never short words", () => {
    expect(near("pnadroa", "pandora")).toBe(false);
    expect(near("smrt", "smart")).toBe(false);
    expect(near("start", "smart")).toBe(false);
  });

  test("projects, companies and games", () => {
    expect(findProject("Parle moi de Pandroa", fr, true)).toBe("pandora");
    expect(findProject("Mucsintime, c'est quoi ?", fr, true)).toBe("muscintime");
    expect(findProject("son extension VS Code", fr, true)).toBe("vscode-commit");
    expect(findProject("son jarvis", fr, true)).toBe("pandora");
    expect(findRole("Qu'est-ce qu'il faisait chez Techins ?", fr, true)).toBe("technis");
    expect(findRole("Son expérience chez Triskallia ?", fr, true)).toBe("triskalia");
    expect(findRole("Parle moi d'Euredan", fr, true)).toBe("triskalia");
    expect(findGame("une partie de puissace 4 ?")).toBe("connect4");
    expect(findGame("on joue au mopion")).toBe("tictactoe");
    expect(findGame("une partie d'allumetes")).toBe("nim");
  });

  test("a real word next to a name is not a slip", () => {
    expect(findRole("quelles technos chez lui ?", fr, true)).toBeUndefined();
  });
});

describe("a hesitant model does not act on a guess", () => {
  const ctx = (question: string) => ({ content: fr, locale: "fr" as const, t: strings("fr"), question, last: null });
  const u = (intent: string, second: string, extra: Partial<Understanding> = {}): Understanding => ({
    intent,
    confidence: 0.3,
    runnerUp: 0.2,
    second,
    tier: "full",
    unsure: true,
    ...extra,
  });

  test("AI named, but the model hesitates with a greeting: suggestions", () => {
    expect(respond(u("get_approach", "greeting"), ctx("bonjour madame l'IA")).kind).toBe("line");
  });

  test("AI named, the model hesitates between the method and the skills: the AI table", () => {
    const r = respond(u("get_approach", "get_skills"), ctx("comment il utilise l'IA"));
    expect(r.kind).toBe("tour");
  });

  test("the CV in English is the English CV, whatever the page", () => {
    const r = respond(
      { intent: "get_resume", confidence: 0.9, runnerUp: 0, tier: "full", unsure: false },
      ctx("le CV en anglais"),
    );
    expect(r.kind === "tour" && firstGoal(r.script)).toMatchObject({ kind: "page", ref: { target: "cv-en" } });
  });
});

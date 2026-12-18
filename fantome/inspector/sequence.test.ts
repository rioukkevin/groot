/**
 * The Konami code's key logic (fantome/inspector/sequence.ts), and that every
 * component the inspector can show has its source in the generated file.
 *
 *   bun test fantome/inspector
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { FILES } from "./files";
import sources from "./sources.gen.json";
import { CODE, complete, step } from "./sequence";

const run = (keys: string[]) => keys.reduce((p, k) => step(p, k), 0);

describe("konami sequence", () => {
  test("the whole code completes, Start not needed", () => {
    expect(complete(run([...CODE]))).toBe(true);
    expect(CODE).toHaveLength(10);
  });

  test("letters are read case-insensitively", () => {
    expect(complete(run([...CODE.slice(0, 8), "B", "A"]))).toBe(true);
  });

  test("a wrong key resets", () => {
    expect(run(["arrowup", "arrowup", "arrowdown", "x"])).toBe(0);
    expect(run(["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "a"])).toBe(0);
  });

  test("a stutter keeps what still starts the code", () => {
    expect(run(["arrowup", "arrowup", "arrowup"])).toBe(2);
    expect(complete(run(["arrowup", ...CODE]))).toBe(true);
    expect(run(["arrowup", "arrowup", "arrowdown", "arrowup"])).toBe(1);
  });

  test("progress counts each correct key", () => {
    CODE.forEach((_, i) => expect(run([...CODE.slice(0, i + 1)])).toBe(i + 1));
  });
});

describe("inspector sources", () => {
  test("every listed component exists and is in the generated file", () => {
    const root = join(import.meta.dir, "..", "..");
    for (const f of FILES) {
      expect(existsSync(join(root, f))).toBe(true);
      expect(typeof (sources as Record<string, string>)[f]).toBe("string");
    }
  });
});

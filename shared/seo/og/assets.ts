import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { CardAssets } from "./card";

/**
 * The card's bytes, from assets/og: static Geist faces (next/og's renderer
 * reads TTF, not WOFF2, and not variable fonts) and the portrait that
 * scripts/gen-icons.ts writes. Read through process.cwd() so the deployment's
 * file tracing keeps them next to the route.
 */
export async function loadCardAssets(): Promise<CardAssets> {
  const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));
  const [regular, medium, mono, portrait] = await Promise.all([
    asset("Geist-Regular.ttf"),
    asset("Geist-Medium.ttf"),
    asset("GeistMono-Medium.ttf"),
    asset("portrait.jpg"),
  ]);
  return { regular, medium, mono, portrait };
}

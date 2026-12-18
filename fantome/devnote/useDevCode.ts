"use client";

import { useSyncExternalStore } from "react";

import { parseDevCode } from "./code";

// The address does not change under the form in a way it must follow: read once per render.
const subscribe = () => () => {};
const fromAddress = () => parseDevCode(window.location.search);
const onServer = () => null;

/**
 * The console code in the page's address (`?dev=CONSOLE-42`), or null. Null on
 * the server and during hydration, so the markup matches; the code arrives on
 * the render right after. A reload keeps it, since it stays in the address.
 */
export function useDevCode(): string | null {
  return useSyncExternalStore(subscribe, fromAddress, onServer);
}

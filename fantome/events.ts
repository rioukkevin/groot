/**
 * Window events the page listens to. The chat dispatches them; nothing else
 * reaches into the page's state.
 */

/** Unhides the rates block (hidden until the chat is asked about rates). */
export const REVEAL_RATES_EVENT = "fantome:reveal-rates";

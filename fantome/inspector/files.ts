/**
 * The components the inspector can show, as paths from the repo root. The
 * generator (scripts/gen-inspector-sources.ts) copies their source into
 * sources.gen.json, loaded only once the Konami code is typed.
 */
export const FILES = [
  "fantome/ui/hero/Hero.tsx",
  "fantome/ui/Method.tsx",
  "fantome/ui/Roles.tsx",
  "fantome/ui/Role.tsx",
  "fantome/ui/Projects.tsx",
  "fantome/ui/ProjectPanel.tsx",
  "fantome/ui/Stack.tsx",
  "fantome/games/Games.tsx",
  "fantome/games/boards/TicTacToe.tsx",
  "fantome/games/boards/Connect4.tsx",
  "fantome/games/boards/Nim.tsx",
  "fantome/ui/Contact.tsx",
  "fantome/ui/ContactForm.tsx",
  "fantome/ui/CopyEmail.tsx",
  "fantome/ui/Rates.tsx",
  "fantome/ui/Header.tsx",
  "fantome/ui/Menu.tsx",
  "fantome/ui/LangToggle.tsx",
  "fantome/ui/Footer.tsx",
  "fantome/chat/Chat.tsx",
] as const;

export type SourceFile = (typeof FILES)[number];

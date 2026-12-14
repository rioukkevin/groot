import type { Locale } from "@/shared/content/locale";

/** The mini-games' words, fr/en. Never an em dash in visible text. */
const fr = {
  title: "Mini-jeux",
  lede: "Jouez contre l'IA. À son tour, elle prend le curseur et joue comme une personne : vous voyez chaque coup avant qu'il tombe.",
  gamesLabel: "Choisir un jeu",
  games: { tictactoe: "Morpion", connect4: "Puissance 4", nim: "Nim" },
  level: "Niveau",
  levels: { easy: "Facile", normal: "Normal", hard: "Imbattable" },
  score: "Score de la session",
  you: "Vous",
  ai: "IA",
  turn: {
    you: "À vous de jouer.",
    think: "L'IA réfléchit…",
    wait: "L'IA attend que le curseur se libère…",
    play: "L'IA joue.",
  },
  end: { you: "Vous gagnez.", ai: "L'IA gagne.", draw: "Match nul." },
  starts: { you: "Vous commencez.", ai: "L'IA commence." },
  restart: "Nouvelle partie",
  again: "Rejouer",
  cursor: "joue",
  rules: {
    tictactoe: "Alignez trois symboles, en ligne, en colonne ou en diagonale. Vous jouez les ronds, l'IA les croix.",
    connect4: "Choisissez une colonne : le pion tombe tout en bas. Alignez quatre pions, dans n'importe quel sens.",
    nim: "Quatre rangées de 1, 3, 5 et 7 allumettes. À chaque tour, retirez-en autant que vous voulez, mais dans une seule rangée. Celui qui prend la dernière allumette perd.",
  },
  hint: {
    tictactoe: "",
    connect4: "",
    nim: "Touchez une allumette : elle part avec toutes celles à sa droite.",
  },
  cell: (row: number, col: number, who: "you" | "ai" | null) =>
    `Ligne ${row}, colonne ${col}, ${who === "you" ? "votre rond" : who === "ai" ? "croix de l'IA" : "vide"}`,
  column: (col: number, free: number) =>
    free ? `Colonne ${col}, ${free} place${free > 1 ? "s" : ""} libre${free > 1 ? "s" : ""}` : `Colonne ${col}, pleine`,
  match: (row: number, take: number) =>
    `Rangée ${row} : prendre ${take} allumette${take > 1 ? "s" : ""}`,
  rowLeft: (row: number, n: number) => `Rangée ${row}, ${n} allumette${n > 1 ? "s" : ""}`,
};

export type GameStrings = typeof fr;

const en: GameStrings = {
  title: "Mini-games",
  lede: "Play against the AI. On its turn it takes the cursor and plays like a person: you see every move before it lands.",
  gamesLabel: "Pick a game",
  games: { tictactoe: "Tic-tac-toe", connect4: "Connect four", nim: "Nim" },
  level: "Level",
  levels: { easy: "Easy", normal: "Normal", hard: "Unbeatable" },
  score: "Session score",
  you: "You",
  ai: "AI",
  turn: {
    you: "Your move.",
    think: "The AI is thinking…",
    wait: "The AI is waiting for the cursor…",
    play: "The AI plays.",
  },
  end: { you: "You win.", ai: "The AI wins.", draw: "Draw." },
  starts: { you: "You start.", ai: "The AI starts." },
  restart: "New game",
  again: "Play again",
  cursor: "plays",
  rules: {
    tictactoe: "Line up three marks in a row, a column or a diagonal. You play the circles, the AI the crosses.",
    connect4: "Pick a column: the piece falls to the bottom. Line up four pieces, in any direction.",
    nim: "Four rows of 1, 3, 5 and 7 matches. On your turn, take as many as you like, but from a single row. Whoever takes the last match loses.",
  },
  hint: {
    tictactoe: "",
    connect4: "",
    nim: "Tap a match: it goes with every match to its right.",
  },
  cell: (row, col, who) => `Row ${row}, column ${col}, ${who === "you" ? "your circle" : who === "ai" ? "AI's cross" : "empty"}`,
  column: (col, free) => (free ? `Column ${col}, ${free} free slot${free > 1 ? "s" : ""}` : `Column ${col}, full`),
  match: (row, take) => `Row ${row}: take ${take} match${take > 1 ? "es" : ""}`,
  rowLeft: (row, n) => `Row ${row}, ${n} match${n > 1 ? "es" : ""}`,
};

export const gameStrings = (locale: Locale): GameStrings => (locale === "en" ? en : fr);

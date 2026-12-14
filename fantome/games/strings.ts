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
    nim: "Une rangée de 17 allumettes (18 quand l'IA commence). À tour de rôle, prenez 1, 2 ou 3 allumettes. Celui qui prend la dernière a perdu.",
  },
  hint: {
    tictactoe: "",
    connect4: "",
    nim: "Touchez l'une des trois dernières allumettes : elle part avec celles qui la suivent.",
  },
  cell: (row: number, col: number, who: "you" | "ai" | null) =>
    `Ligne ${row}, colonne ${col}, ${who === "you" ? "votre rond" : who === "ai" ? "croix de l'IA" : "vide"}`,
  column: (col: number, free: number) =>
    free ? `Colonne ${col}, ${free} place${free > 1 ? "s" : ""} libre${free > 1 ? "s" : ""}` : `Colonne ${col}, pleine`,
  match: (take: number) => `Prendre ${take} allumette${take > 1 ? "s" : ""}`,
  left: (n: number) => (n ? `${n} allumette${n > 1 ? "s" : ""} en jeu` : "Plus d'allumette"),
  /** The AI's remarks in its speech bubble during a game (commentary.ts decides when). */
  talk: {
    start: [
      "C'est parti. Je vous préviens, je compte tout.",
      "Nouvelle partie. Que le meilleur gagne, de préférence moi.",
      "On joue ! Je promets d'être beau joueur.",
    ],
    ai: [
      "Hmm, celle-là, je la sentais bien.",
      "À vous. Prenez votre temps, je ne m'ennuie jamais.",
      "Coup joué. Je fais semblant de ne pas calculer.",
      "Je ne dis rien, mais je n'en pense pas moins.",
    ],
    strong: ["Bien vu. Vous avez du métier.", "Ah. Celle-là, je ne l'avais pas vue venir.", "Joli coup. Je prends note."],
    /** Nim, the visitor found the trick (leave 1 mod 4). */
    nim: ["Vous avez trouvé le truc des multiples de quatre, je me trompe ?", "Hmm. Vous comptez aussi bien que moi, on dirait."],
    end: {
      you: ["Bravo, vous m'avez eu. Kévin n'en saura rien.", "Gagné ! Je demande une revanche, par principe."],
      ai: ["Partie pour moi. Une revanche ?", "Je gagne celle-ci. Sans rancune ?"],
      draw: ["Match nul. Personne ne perd la face.", "Égalité. On se quitte bons amis."],
    },
  },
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
    nim: "A row of 17 matches (18 when the AI starts). Take turns removing 1, 2 or 3 matches. Whoever takes the last one loses.",
  },
  hint: {
    tictactoe: "",
    connect4: "",
    nim: "Tap one of the last three matches: it goes with the ones after it.",
  },
  cell: (row, col, who) => `Row ${row}, column ${col}, ${who === "you" ? "your circle" : who === "ai" ? "AI's cross" : "empty"}`,
  column: (col, free) => (free ? `Column ${col}, ${free} free slot${free > 1 ? "s" : ""}` : `Column ${col}, full`),
  match: (take) => `Take ${take} match${take > 1 ? "es" : ""}`,
  left: (n) => (n ? `${n} match${n > 1 ? "es" : ""} left` : "No match left"),
  talk: {
    start: [
      "Here we go. Fair warning, I count everything.",
      "New game. May the best player win, preferably me.",
      "Let's play! I promise to be a good sport.",
    ],
    ai: [
      "Hmm, I had a good feeling about that one.",
      "Your move. Take your time, I never get bored.",
      "Done. I'm pretending I didn't calculate that.",
      "I'm not saying anything. I'm thinking it, though.",
    ],
    strong: ["Well spotted. You've done this before.", "Oh. Didn't see that one coming.", "Nice move. Duly noted."],
    nim: ["You found the multiples-of-four trick, didn't you?", "Hmm. You count as well as I do, it seems."],
    end: {
      you: ["Well played, you got me. Kévin will never know.", "You win! I demand a rematch, on principle."],
      ai: ["That one's mine. Rematch?", "I take this one. No hard feelings?"],
      draw: ["A draw. Nobody loses face.", "A tie. We part as friends."],
    },
  },
};

export const gameStrings = (locale: Locale): GameStrings => (locale === "en" ? en : fr);

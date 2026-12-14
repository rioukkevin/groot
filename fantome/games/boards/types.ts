import type { RefObject } from "react";

import type { Round } from "../useMatch";
import type { GameStrings } from "../strings";

/** What every board receives from its match. */
export interface BoardProps<S, M> {
  round: Round<S, M>;
  press(m: M): void;
  t: GameStrings;
  /** The board's root: the AI looks its move up here by `data-move`. */
  boardRef: RefObject<HTMLDivElement | null>;
  /** Only the shown board carries `data-target="game-board"`. */
  active: boolean;
}

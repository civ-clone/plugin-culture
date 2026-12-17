import { AdditionalDataRegistry } from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import PlayerTile from '@civ-clone/core-player-world/PlayerTile';
/** A city's culture, as a client shows it. */
export type CityCulture = {
  /** What it has gathered towards its next tile. */
  stored: number;
  /** What its next tile costs. */
  cost: number;
  /** Whether it has a tile left to grow into, as of the start of its player's turn. */
  canGrow: boolean;
  /** The tiles it could buy with gold that its player has seen, the best first, each at its price. */
  purchases: {
    x: number;
    y: number;
    cost: number;
  }[];
  /** Every tile it could come to hold, as far as `MAXIMUM_DISTANCE`: what the city screen's map shows round it. */
  reach: {
    x: number;
    y: number;
  }[];
};
/** A city's culture, as a client shows it. */
export declare const cityCulture: (city: City, game?: Game) => CityCulture;
/**
 * Whether `player` has met whoever holds the tile, or holds it themself: its borders are drawn either way, but a client
 *  is only to name a player once met. `false` where no one holds it.
 */
export declare const hasMetHolder: (
  playerTile: PlayerTile,
  game?: Game
) => boolean;
/** Each of the player's cities' culture, as `culture`, and of each tile they know, `holderMet`. */
export declare const getAdditionalData: (game?: Game) => AdditionalData[];
export declare const register: (
  game?: Game,
  additionalDataRegistry?: AdditionalDataRegistry
) => void;
export default register;

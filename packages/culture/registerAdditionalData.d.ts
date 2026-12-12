import { AdditionalDataRegistry } from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
/** A city's culture, as a client shows it. */
export type CityCulture = {
  /** What it has gathered towards its next tile. */
  stored: number;
  /** What its next tile costs. */
  cost: number;
  /** Whether it has a tile left to grow into, as of the start of its player's turn. */
  canGrow: boolean;
};
/** A city's culture, as a client shows it. */
export declare const cityCulture: (city: City, game?: Game) => CityCulture;
/** Each of the player's cities' culture, as `culture`. */
export declare const getAdditionalData: (game?: Game) => AdditionalData[];
export declare const register: (
  game?: Game,
  additionalDataRegistry?: AdditionalDataRegistry
) => void;
export default register;

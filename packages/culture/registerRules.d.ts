import { Requirement } from '@civ-clone/core-requirement/Requirement';
import Wonder from '@civ-clone/core-wonder/Wonder';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
export declare const ROUTE_JOBS: string[];
export declare const cultureWonders: (typeof Wonder)[];
/** The advance each Wonder of culture needs, as `game.requirements` entries. */
export declare const requiresAdvance: Requirement[];
/**
 * Whether `city` has a tile it could grow into, as of the start of its player's turn, without searching for one: the
 *  search is done once a turn, not each time the city is sent. `null` before its first turn.
 */
export declare const canGrow: (city: City, game?: Game) => boolean | null;
/** The culture rules of the tickable Culture add-on, and its computer players' strategy, in `game`. */
export declare const register: (game: Game) => void;
export default register;

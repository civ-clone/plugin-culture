import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Tile from '@civ-clone/core-world/Tile';
/**
 * Whether `city` has a tile free that one of its citizens could work: asked before its borders take in a tile, so a
 *  city that had none, and made specialists for want of one, puts one back to work on it (`workClaimed`).
 */
export declare const hasFreeTile: (game: Game, city: City) => boolean;
/**
 * `city` has just come to hold `tile`. If it had no tile free before (`hadFreeTile`, from `hasFreeTile`), a citizen of
 *  it made a specialist of the default kind (an Entertainer, in Civ1) for want of a tile goes to work it, as a city
 *  that grows puts its new citizen to work (plugin-culture#9). A city that had a tile free kept its specialists by
 *  choice, so they're left as they are; so are specialists of any other kind.
 */
export declare const workClaimed: (
  game: Game,
  city: City,
  tile: Tile,
  hadFreeTile: boolean
) => void;
export default workClaimed;

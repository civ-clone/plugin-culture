import Action from '@civ-clone/core-goody-hut/Action';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * What enters a hut that a city's borders take in, in place of a unit: the rules' hut outcomes ask only who entered it
 *  and where (`player()` and `tile()`), and whether it is one of the units that scatter a hut, which this is not. It is
 *  no unit, so nothing registers it: an outcome that gives a unit gives one of the rules' own, on the hut's square.
 */
export declare const borderVisitor: (player: Player, tile: Tile) => Unit;
export declare const opening: WeakSet<GoodyHut>,
  outcomes: WeakMap<GoodyHut, Action>;
/**
 * Each hut on `tiles` opens for `city`'s player, with whatever outcome the game's own rules give a unit of theirs that
 *  entered it, and the engine's listeners are told (`culture:hut-claimed`, with the hut, the city, the outcome and the
 *  units standing on it as it opened): a city's borders take in a hut as Settlers stopping by it would. The hut goes whatever its outcome. A barbarian city's borders scatter it, as a barbarian unit
 *  does.
 */
export declare const openHuts: (
  game: Game,
  city: City,
  tiles: Tile[],
  scatters: (player: Player) => boolean
) => void;
export default openHuts;

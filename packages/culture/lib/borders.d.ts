import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import Game from '@civ-clone/core-game/Game';
import Tile from '@civ-clone/core-world/Tile';
/**
 * Whether `city` could come to hold `tile`: no city holds it, no other player's city stands on it or works it, and it
 *  isn't too far.
 */
export declare const claimable: (game: Game, city: City, tile: Tile) => boolean;
/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the one it makes most of, and
 *  of those alike, the first by where it is. `null` when there is none.
 */
export declare const nextTile: (game: Game, city: City) => Tile | null;
/**
 * `city` holds its own tile, taken from whoever held it, and those beside it that it could hold: as it is founded,
 *  or for a city from before the game had territory.
 */
export declare const found: (game: Game, city: City) => void;
/**
 * `player` sees `tiles`, which its cities hold (plugin-culture#14): a square its borders take in is on its map, as in
 *  Civilization V. Only squares not seen before are told of. A player with no map, as the barbarians may be, sees none.
 */
export declare const reveal: (
  game: Game,
  player: Player,
  tiles: Tile[]
) => void;

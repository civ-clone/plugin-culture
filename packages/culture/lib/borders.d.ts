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
 * What `tile` is worth to `city`: the `BorderTileValue` rules' values, summed. The add-on's own is the yield the city
 *  would get from working it.
 */
export declare const tileValue: (game: Game, city: City, tile: Tile) => number;
/**
 * The yield `city` would get from working `tile`, whatever its kinds: the add-on's own `BorderTileValue`. Nothing for a
 *  tile the city can't work, one beyond its own tiles (`City#tiles`), as Civ1's and Civ2's cities can't work the
 *  ring past their fat cross: another rule can still give such a tile worth, for a resource, say.
 */
export declare const yieldValue: (city: City, tile: Tile) => number;
/**
 * `tiles` in the order `city` would take them, best first: worth most to the city (`tileValue`);
 *  of those alike, land before water; then nearer the city; then by where it is, `y` then `x`. Not Civilization V's
 *  plot influence, which weighs distance first: a city takes what it would work, as I asked for it.
 */
export declare const byValue: (game: Game, city: City, tiles: Tile[]) => Tile[];
/** The tiles beside `city`'s territory that it could hold, each once. */
export declare const frontier: (game: Game, city: City) => Tile[];
/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the best (`byValue`). `null` when
 *  there is none.
 */
export declare const nextTile: (game: Game, city: City) => Tile | null;
/**
 * `city` holds its own tile, taken from whoever held it, and those beside it that it could hold: as it is founded,
 *  or for a city from before the game had territory.
 */
export declare const found: (game: Game, city: City) => void;
/**
 * `player` sees `tiles`, which its cities hold (plugin-culture#14), and the ring of tiles round them
 *  (web-renderer#2333): a player sees one tile past its borders, as in Civilization V. Only tiles not seen before are
 *  told of, each once. A player with no map, as the barbarians may be, sees none.
 */
export declare const reveal: (
  game: Game,
  player: Player,
  tiles: Tile[]
) => void;

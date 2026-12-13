import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Tile from '@civ-clone/core-world/Tile';
/** How many tiles a player has bought with gold, as Civilization V's `GetNumPlotsBought` counts them. */
export declare class TilesBought extends DataObject {
  private _count;
  private _player;
  constructor(player: Player, count?: number);
  /** How many. */
  count(): number;
  /** One more. */
  increment(): void;
  player(): Player;
}
export declare class TilesBoughtRegistry extends EntityRegistry<TilesBought> {
  private _byPlayer;
  constructor();
  /** How many tiles `player` has bought with gold. */
  countFor(player: Player): number;
  /** The player's count, made the first time it's asked for. */
  forPlayer(player: Player): TilesBought;
  register(...entries: TilesBought[]): void;
  unregister(...entries: TilesBought[]): void;
}
/** Each player's tiles bought with gold, saved with the game. */
export declare const tilesBought: import('@civ-clone/core-game/Extension').Extension<TilesBoughtRegistry>;
/**
 * The tiles `city` could buy with gold: those beside its territory it could hold (`claimable`), as it would take them
 *  with culture, the best first (`byValue`).
 */
export declare const buyableTiles: (game: Game, city: City) => Tile[];
/**
 * Whether `tile` has a special resource, as Civilization V asks `getResourceType`: a terrain feature, but a river, which
 *  Civilization V has as a feature of a tile's edge, or Civ1's grassland Shield, which isn't a resource there but a
 *  shield on every other grassland tile, by a pattern (the engine marks nothing else as a special).
 */
export declare const hasResource: (game: Game, tile: Tile) => boolean;
/**
 * The gold `tile` costs `city`, as `CvCity::GetBuyPlotCost` and `CvPlayer::GetBuyPlotCost` have it: 50, and 5 more for
 *  each tile its player has bought; then, the further the tile is than the nearest it could buy, a third more for each
 *  tile further, less a whole for a resource, never below the base; rounded down to 5. Civilization V measures distance
 *  by its influence path (1 to 3 a tile, by terrain); here, by the city's own distance. `candidates` are the tiles it
 *  could buy, if they're known already.
 */
export declare const goldPrice: (
  game: Game,
  city: City,
  tile: Tile,
  candidates?: Tile[]
) => number;
/** `player`'s treasury of gold, if they have one. */
export declare const goldTreasury: (
  game: Game,
  player: Player
) => PlayerTreasury | null;
/** A tile a city could buy, and its price. */
export type TilePurchase = {
  tile: Tile;
  cost: number;
};
/** What `city` could buy with gold, the best first, each at its price. */
export declare const tilePurchases: (game: Game, city: City) => TilePurchase[];
/**
 * What `city`'s player could buy there that they have seen, the best first, each at its price: what the page is told,
 *  so a tile never seen isn't named, nor its special given away by its price.
 */
export declare const seenPurchases: (game: Game, city: City) => TilePurchase[];
/**
 * `city` buys `tile` with its player's gold, at `cost` if that's given (what the player was shown): if it could buy
 *  it, at that price, and its player has the gold. Returns what it paid, or `null` if it didn't buy it. What the city
 *  does with the tile then (its player sees it, a hut on it opens) is `bought`'s.
 */
export declare const buyTile: (
  game: Game,
  city: City,
  tile: Tile,
  cost?: number | null,
  bought?: (city: City, tile: Tile) => void
) => number | null;

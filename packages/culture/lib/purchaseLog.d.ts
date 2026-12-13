import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Tile from '@civ-clone/core-world/Tile';
/**
 * A tile bought with gold: the city, the tile, the price it was offered at, and how much its player's gold went down
 *  by. Kept for the harness to check, apart from the rules so that reading it registers nothing.
 */
export type GoldPurchase = {
  city: City;
  tile: Tile;
  cost: number;
  spent: number;
};
/** Keeps the tiles bought with gold in `game` from now on, for the harness to check. */
export declare const logPurchases: (game: Game) => void;
/** Notes a tile bought with gold, in a game whose purchases are kept. */
export declare const recordPurchase: (
  game: Game,
  purchase: GoldPurchase
) => void;
/** The tiles bought with gold in `game` since `logPurchases`, oldest first: none, if they weren't kept. */
export declare const purchaseLog: (game: Game) => GoldPurchase[];
export default purchaseLog;

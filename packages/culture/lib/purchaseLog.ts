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

const logs = new WeakMap<Game, GoldPurchase[]>();

/** The tiles bought with gold in `game`, while it has run in this process, oldest first. */
export const purchaseLog = (game: Game): GoldPurchase[] => {
  const log = logs.get(game) ?? [];

  logs.set(game, log);

  return log;
};

export default purchaseLog;

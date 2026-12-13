import {
  AI_BUY_TILE_CHANCE,
  AI_BUY_TILE_RESERVE,
  AI_BUY_TILE_VALUE,
} from '../numbers';
import { goldTreasury, hasResource, tilePurchases } from '../lib/purchases';
import BeforeTurn from '@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Tile from '@civ-clone/core-world/Tile';
import { tileValue } from '../lib/borders';

/**
 * A computer player buys a tile now and then, before its turn: at most one a turn, in one of its cities chosen by
 *  chance (`AI_BUY_TILE_CHANCE` each), the best it could buy (as its borders would take them) that's worth
 *  `AI_BUY_TILE_VALUE` or has a resource, while its gold would cover `AI_BUY_TILE_RESERVE` times the price.
 */
export class BuyTileStrategy extends Strategy {
  private _buy: (city: City, tile: Tile, cost: number) => boolean;
  private _game: Game;

  constructor(
    game: Game,
    buy: (city: City, tile: Tile, cost: number) => boolean
  ) {
    super(game.rules);

    this._buy = buy;
    this._game = game;
  }

  attempt(action: PlayerAction): boolean {
    if (!(action instanceof BeforeTurn)) {
      return false;
    }

    const game = this._game,
      player = action.value() as Player,
      treasury = goldTreasury(game, player);

    if (treasury === null) {
      return false;
    }

    return game.cities.getByPlayer(player).some((city): boolean => {
      // The chance first, so a city not asked costs no search.
      if (game.rng() >= AI_BUY_TILE_CHANCE) {
        return false;
      }

      const purchase = tilePurchases(game, city).find(
        ({ tile, cost }) =>
          cost * AI_BUY_TILE_RESERVE <= treasury.value() &&
          (tileValue(game, city, tile) >= AI_BUY_TILE_VALUE ||
            hasResource(game, tile))
      );

      return (
        purchase !== undefined && this._buy(city, purchase.tile, purchase.cost)
      );
    });
  }
}

export default BuyTileStrategy;

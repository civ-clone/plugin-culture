import {
  ADDITIONAL_TILE_GOLD,
  AI_BUY_TILE_CHANCE,
  AI_BUY_TILE_RESERVE,
  AI_BUY_TILE_VALUE,
  BASE_TILE_GOLD,
} from '../numbers';
import { goldTreasury, seenPurchases, tilesBought } from '../lib/purchases';
import BeforeTurn from '@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Tile from '@civ-clone/core-world/Tile';
import { tileValue } from '../lib/borders';

/**
 * A computer player buys a tile now and then, before its turn: at most one a turn, the best it could buy (as its
 *  borders would take them) that's worth `AI_BUY_TILE_VALUE` to the city (`BorderTileValue`, so a resource counts as a
 *  rule set says it's worth), while its gold is at least `AI_BUY_TILE_RESERVE` times the price; then by chance
 *  (`AI_BUY_TILE_CHANCE` a city). The game's random numbers are drawn only for a city with such a tile, so a game in
 *  which no one could buy plays as it would without the add-on's purchases.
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

    const gold = treasury.value(),
      // The least a tile could cost it now: none is priced below this.
      cheapest =
        BASE_TILE_GOLD +
        ADDITIONAL_TILE_GOLD * game.extension(tilesBought).countFor(player);

    if (cheapest * AI_BUY_TILE_RESERVE > gold) {
      return false;
    }

    return game.cities.getByPlayer(player).some((city): boolean => {
      const purchase = seenPurchases(game, city).find(
        ({ tile, cost }) =>
          cost * AI_BUY_TILE_RESERVE <= gold &&
          tileValue(game, city, tile) >= AI_BUY_TILE_VALUE
      );

      return (
        purchase !== undefined &&
        game.rng() < AI_BUY_TILE_CHANCE &&
        this._buy(city, purchase.tile, purchase.cost)
      );
    });
  }
}

export default BuyTileStrategy;

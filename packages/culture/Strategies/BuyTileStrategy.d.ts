import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Tile from '@civ-clone/core-world/Tile';
/**
 * A computer player buys a tile now and then, before its turn: at most one a turn, in one of its cities chosen by
 *  chance (`AI_BUY_TILE_CHANCE` each), the best it could buy (as its borders would take them) that's worth
 *  `AI_BUY_TILE_VALUE` or has a resource, while its gold would cover `AI_BUY_TILE_RESERVE` times the price.
 */
export declare class BuyTileStrategy extends Strategy {
  private _buy;
  private _game;
  constructor(
    game: Game,
    buy: (city: City, tile: Tile, cost: number) => boolean
  );
  attempt(action: PlayerAction): boolean;
}
export default BuyTileStrategy;

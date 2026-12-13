import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Tile from '@civ-clone/core-world/Tile';
/**
 * A computer player buys a tile now and then, before its turn: at most one a turn, the best it could buy (as its
 *  borders would take them) that's worth `AI_BUY_TILE_VALUE` to the city (`BorderTileValue`, so a resource counts as a
 *  rule set says it's worth), while its gold is at least `AI_BUY_TILE_RESERVE` times the price; then by chance
 *  (`AI_BUY_TILE_CHANCE` a city). The game's random numbers are drawn only for a city with such a tile, so a game in
 *  which no one could buy plays as it would without the add-on's purchases.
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

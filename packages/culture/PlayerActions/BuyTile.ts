import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Tile from '@civ-clone/core-world/Tile';

/**
 * A standing offer to buy a tile beside a city's borders with the player's gold, which the player takes when they
 *  choose (`buy`), as in Civilization V. What buying costs and does is the add-on's, handed in as `buy`. Its value is
 *  the city, which a client already holds; the tiles it could buy, and their prices, are the city's own data.
 */
export class BuyTile extends PlayerAction<City> {
  static readonly transient = ['_buy'];

  private _buy: (city: City, tile: Tile, cost: number | null) => boolean;

  constructor(
    player: Player,
    city: City,
    buy: (city: City, tile: Tile, cost: number | null) => boolean
  ) {
    super(player, city);

    this._buy = buy;
  }

  /** Buys `tile`, at `cost` if that's given (what the player was shown): whether it was bought. */
  buy(tile: Tile, cost: number | null = null): boolean {
    return this._buy(this.value(), tile, cost);
  }

  city(): City {
    return this.value();
  }
}

export default BuyTile;

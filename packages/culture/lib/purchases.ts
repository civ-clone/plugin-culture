import {
  ADDITIONAL_TILE_GOLD,
  BASE_TILE_GOLD,
  RESOURCE_TILE_INFLUENCE,
  TILE_GOLD_DISTANCE_DIVISOR,
  TILE_GOLD_DISTANCE_MULTIPLIER,
  TILE_GOLD_ROUNDING,
} from '../numbers';
import { byValue, frontier } from './borders';
import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import TileResource from '../Rules/TileResource';
import isResource from '@civ-clone/base-terrain-feature/lib/isResource';
import Tile from '@civ-clone/core-world/Tile';
import { defineExtension } from '@civ-clone/core-game/Extension';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

/** How many tiles a player has bought with gold, as Civilization V's `GetNumPlotsBought` counts them. */
export class TilesBought extends DataObject {
  private _count: number;
  private _player: Player;

  constructor(player: Player, count: number = 0) {
    super();

    this._count = count;
    this._player = player;

    this.addKey('count', 'player');
  }

  /** How many. */
  count(): number {
    return this._count;
  }

  /** One more. */
  increment(): void {
    this._count++;
  }

  player(): Player {
    return this._player;
  }
}

export class TilesBoughtRegistry extends EntityRegistry<TilesBought> {
  private _byPlayer = new Map<Player, TilesBought>();

  constructor() {
    super(TilesBought);
  }

  /** How many tiles `player` has bought with gold. */
  countFor(player: Player): number {
    return this._byPlayer.get(player)?.count() ?? 0;
  }

  /** The player's count, made the first time it's asked for. */
  forPlayer(player: Player): TilesBought {
    const existing = this._byPlayer.get(player);

    if (existing !== undefined) {
      return existing;
    }

    const bought = new TilesBought(player);

    this.register(bought);

    return bought;
  }

  register(...entries: TilesBought[]): void {
    super.register(...entries);

    entries.forEach((entry) => this._byPlayer.set(entry.player(), entry));
  }

  unregister(...entries: TilesBought[]): void {
    super.unregister(...entries);

    entries.forEach((entry) => {
      if (this._byPlayer.get(entry.player()) === entry) {
        this._byPlayer.delete(entry.player());
      }
    });
  }
}

/** Each player's tiles bought with gold, saved with the game. */
export const tilesBought = defineExtension('culture:tiles-bought', {
  create: () => new TilesBoughtRegistry(),
  disposition: 'state',
});

/**
 * The tiles `city` could buy with gold: those beside its territory it could hold (`claimable`), as it would take them
 *  with culture, the best first (`byValue`).
 */
export const buyableTiles = (game: Game, city: City): Tile[] =>
  byValue(game, city, frontier(game, city));

/**
 * Whether `tile` has a special resource, as Civilization V asks `getResourceType`: a feature that's a resource
 *  (`isResource`: anything but a watercourse, which Civilization V has as a feature of a tile's edge), unless a
 *  `TileResource` rule says it isn't.
 */
export const hasResource = (game: Game, tile: Tile): boolean =>
  game.terrainFeatures
    .getByTerrain(tile.terrain())
    .some(
      (feature) =>
        isResource(feature) &&
        game.rules
          .process(TileResource, tile, feature)
          .every((answer: unknown) => answer !== false)
    );

/**
 * The gold `tile` costs `city`, as `CvCity::GetBuyPlotCost` and `CvPlayer::GetBuyPlotCost` have it: 50, and 5 more for
 *  each tile its player has bought; then, the further the tile is than the nearest it could buy, a third more for each
 *  tile further, less a whole for a resource, never below the base; rounded down to 5. Civilization V measures distance
 *  by its influence path (1 to 3 a tile, by terrain); here, by the city's own distance. `candidates` are the tiles it
 *  could buy, if they're known already.
 */
export const goldPrice = (
  game: Game,
  city: City,
  tile: Tile,
  candidates: Tile[] = buyableTiles(game, city)
): number => {
  const base =
      BASE_TILE_GOLD +
      ADDITIONAL_TILE_GOLD *
        game.extension(tilesBought).countFor(city.player()),
    distance = (candidate: Tile): number => city.tile().distanceFrom(candidate),
    nearest = Math.min(distance(tile), ...candidates.map(distance)),
    factor =
      100 +
      Math.floor(
        ((distance(tile) - nearest) * TILE_GOLD_DISTANCE_MULTIPLIER) /
          TILE_GOLD_DISTANCE_DIVISOR
      ) +
      (hasResource(game, tile) ? RESOURCE_TILE_INFLUENCE : 0),
    cost = factor > 100 ? Math.floor((base * factor) / 100) : base;

  return Math.floor(cost / TILE_GOLD_ROUNDING) * TILE_GOLD_ROUNDING;
};

/** `player`'s treasury of gold, if they have one. */
export const goldTreasury = (
  game: Game,
  player: Player
): PlayerTreasury | null =>
  game.playerTreasuries.filter(
    (treasury) => treasury.player() === player && treasury.yield() === Gold
  )[0] ?? null;

/** A tile a city could buy, and its price. */
export type TilePurchase = { tile: Tile; cost: number };

/** What `city` could buy with gold, the best first, each at its price. */
export const tilePurchases = (game: Game, city: City): TilePurchase[] => {
  const candidates = buyableTiles(game, city);

  return candidates.map((tile) => ({
    tile,
    cost: goldPrice(game, city, tile, candidates),
  }));
};

/**
 * What `city`'s player could buy there that they have seen, the best first, each at its price: what the page is told,
 *  so a tile never seen isn't named, nor its special given away by its price.
 */
export const seenPurchases = (game: Game, city: City): TilePurchase[] => {
  const playerWorld = game.playerWorlds
    .getBy('player', city.player())
    .find((candidate) => candidate.player() === city.player());

  return tilePurchases(game, city).filter(
    ({ tile }) => playerWorld?.includes(tile) === true
  );
};

/**
 * `city` buys `tile` with its player's gold, at `cost` if that's given (what the player was shown): if it could buy
 *  it, at that price, and its player has the gold. Returns what it paid, or `null` if it didn't buy it. What the city
 *  does with the tile then (its player sees it, a hut on it opens) is `bought`'s.
 */
export const buyTile = (
  game: Game,
  city: City,
  tile: Tile,
  cost: number | null = null,
  bought: (city: City, tile: Tile) => void = () => {}
): number | null => {
  // Of the tiles its player has seen only, as the page is told them: one never seen can't be bought, nor its price
  //  learnt by trying.
  const purchase = seenPurchases(game, city).find(
      (candidate) => candidate.tile === tile
    ),
    treasury = goldTreasury(game, city.player());

  if (
    purchase === undefined ||
    treasury === null ||
    (cost !== null && cost !== purchase.cost) ||
    treasury.value() < purchase.cost
  ) {
    return null;
  }

  treasury.subtract(purchase.cost);
  game.extension(tilesBought).forPlayer(city.player()).increment();
  game.extension(tileOwners).claim(tile, city);
  bought(city, tile);

  return purchase.cost;
};

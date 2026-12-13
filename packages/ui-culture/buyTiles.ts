import { City, Coordinate, PlayerTile } from '@civ-clone/ui-protocol/types';
import {
  CityMapExtent,
  CityTileAction,
  CityTileActionContext,
  CityTileActionEntry,
} from '@civ-clone/ui-city/components/lib/cityMapTiles';
import ConfirmationWindow from '@civ-clone/ui-component-window/ConfirmationWindow';
import { t } from 'i18next';

/** A tile a city could buy with gold, and its price, as `@civ-clone/culture` sends it with the city's `culture`. */
export type TilePurchase = { x: number; y: number; cost: number };

const isTile = (value: unknown): value is Coordinate =>
  typeof value === 'object' &&
  value !== null &&
  Number.isInteger((value as Coordinate).x) &&
  Number.isInteger((value as Coordinate).y);

// The city's `culture`, as far as tile buying reads it: none for a city that isn't the player's own.
const cultureOf = (
  city: City
): { purchases: TilePurchase[]; reach: Coordinate[] } | null => {
  const culture = (city as { culture?: unknown }).culture as
    | { purchases?: unknown; reach?: unknown }
    | undefined;

  if (typeof culture !== 'object' || culture === null) {
    return null;
  }

  return {
    purchases: Array.isArray(culture.purchases)
      ? culture.purchases.filter(
          (purchase): purchase is TilePurchase =>
            isTile(purchase) && Number.isFinite((purchase as TilePurchase).cost)
        )
      : [],
    reach: Array.isArray(culture.reach) ? culture.reach.filter(isTile) : [],
  };
};

/** What `city` could buy with gold, the best first. */
export const purchasesOf = (city: City): TilePurchase[] =>
  cultureOf(city)?.purchases ?? [];

/**
 * What `city` could buy with gold on the tiles its map shows, the best first: those its player's world has, terrain
 *  and all, as the map draws only the tiles the player knows.
 */
export const shownPurchasesOf = (city: City): TilePurchase[] => {
  const purchases = purchasesOf(city);

  if (purchases.length === 0) {
    return [];
  }

  const known = new Set(
    (city.player.world.tiles ?? [])
      .filter(({ terrain }) => terrain._ !== 'Unknown')
      .map(({ x, y }) => `${x},${y}`)
  );

  return purchases.filter(({ x, y }) => known.has(`${x},${y}`));
};

/** The gold `city`'s player has. */
export const goldOf = (city: City): number =>
  (
    (city.player as { treasuries?: { yield: { _: string }; value: number }[] })
      .treasuries ?? []
  ).find(({ yield: treasuryYield }) => treasuryYield._ === 'Gold')?.value ?? 0;

const asText = { interpolation: { escapeValue: false } };

// What the page sends to buy one: the action's name, the city's id, and the tile with the price it was shown, which
//  the worker matches to the price standing now. A price that has changed since isn't paid.
declare global {
  interface TransportPlayerActionMap {
    BuyTile: { id: string; x: number; y: number; cost: number };
  }
}

/** Asks the player, then buys `purchase` for `city`. */
export const confirmPurchase = (
  city: City,
  purchase: TilePurchase,
  context: CityTileActionContext,
  tile: string
): void => {
  new ConfirmationWindow(
    t('City.culture.buyTitle'),
    t('City.culture.buyBody', {
      tile,
      cost: purchase.cost,
      gold: goldOf(city),
      ...asText,
    }),
    () =>
      context.transport.send('action', {
        name: 'BuyTile',
        id: city.id,
        x: purchase.x,
        y: purchase.y,
        cost: purchase.cost,
      })
  );
};

/**
 * A tile in words, told apart from others of its terrain: its terrain and where it is, as the map's tooltips say where
 *  a unit is.
 */
export const tileName = (
  tile: Pick<PlayerTile, 'terrain' | 'x' | 'y'>
): string =>
  t('City.culture.tileName', {
    terrain: t(`${tile.terrain._}.name`, {
      defaultValue: tile.terrain._,
      ns: 'world',
    }),
    x: tile.x,
    y: tile.y,
    ...asText,
  });

/** The city screen's map shows every tile the city could come to hold, round its own (civ-clone/web-renderer#1976). */
export const cultureReach: CityMapExtent = {
  order: 10,
  tiles: (city) => cultureOf(city)?.reach ?? [],
};

/**
 * A click on a tile the city could buy buys it, once the player says so: offered with its price, or said to be short
 *  of gold. The renderer asks only for a city the player can change: a screen that only shows one has no buttons.
 */
export const buyTileAction: CityTileActionEntry = {
  order: 10,
  action: (tile, city, context): CityTileAction | null => {
    const purchase = purchasesOf(city).find(
      ({ x, y }) => x === tile.x && y === tile.y
    );

    if (purchase === undefined) {
      return null;
    }

    const gold = goldOf(city),
      enabled = gold >= purchase.cost;

    return {
      enabled,
      label: t('City.culture.buyTile', { cost: purchase.cost, ...asText }),
      // Its price on the tile, so the tiles to buy are seen on the map at a glance.
      mark: t('City.culture.buyMark', { cost: purchase.cost, ...asText }),
      ...(enabled
        ? {}
        : { reason: t('City.culture.shortOfGold', { gold, ...asText }) }),
      run: () => confirmPurchase(city, purchase, context, tileName(tile)),
    };
  },
};

import { City, Coordinate } from '@civ-clone/ui-protocol/types';

// What `@civ-clone/culture` sends with each of the player's cities (`culture`), as the page reads it. With nothing of
//  the page's own, so the harness can read it too (`integration/play.ts`).

/** A tile a city could buy with gold, and its price, as `@civ-clone/culture` sends it with the city's `culture`. */
export type TilePurchase = { x: number; y: number; cost: number };

export const isTile = (value: unknown): value is Coordinate =>
  typeof value === 'object' &&
  value !== null &&
  Number.isInteger((value as Coordinate).x) &&
  Number.isInteger((value as Coordinate).y);

/** The city's `culture`, as far as tile buying reads it: none for a city that isn't the player's own. */
export const cultureOf = (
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

import { City, Coordinate } from '@civ-clone/ui-protocol/types';
import { cultureOf, isTile, purchasesOf } from './cultureData';
import { t } from 'i18next';

// With nothing of the page's own, so the harness can check it against the game's rules (`integration/play.ts`).

const asText = { interpolation: { escapeValue: false } };

/**
 * The tiles of `city`'s own it can't work, as Culture has it: a city works any tile its player's borders hold, so
 *  those neither its player's cities hold nor it can buy, each with why: the rival's city whose borders hold it, as
 *  the player last saw them, or that the city's own don't reach it. None for a city whose borders aren't sent (a game
 *  without Culture, or another player's city).
 */
export const unusableTiles = (
  city: City
): { x: number; y: number; reason: string }[] => {
  const territory = (city as { territory?: unknown }).territory;

  if (cultureOf(city) === null || !Array.isArray(territory)) {
    return [];
  }

  const key = ({ x, y }: Coordinate): string => `${x},${y}`,
    held = new Set(territory.filter(isTile).map(key)),
    forSale = new Set(purchasesOf(city).map(key)),
    // Every other city the player knows of, by the tiles its borders hold: its name, or, for one of the player's
    //  own, whose tiles the city can work, nothing.
    holders = new Map<string, string | null>();

  (city.player.world.tiles ?? []).forEach(({ city: other }) => {
    const theirs = (other as { territory?: unknown } | null)?.territory;

    if (other === null || other.id === city.id || !Array.isArray(theirs)) {
      return;
    }

    theirs.filter(isTile).forEach((tile) => {
      if (!holders.has(key(tile))) {
        holders.set(
          key(tile),
          other.player?.id === city.player.id ? null : other.name
        );
      }
    });
  });

  return city.tiles
    .filter(
      (tile) =>
        tile.id !== city.tile.id &&
        !held.has(key(tile)) &&
        !forSale.has(key(tile)) &&
        holders.get(key(tile)) !== null
    )
    .map(({ x, y }) => {
      const holder = holders.get(`${x},${y}`);

      return {
        x,
        y,
        reason:
          holder === undefined
            ? t('City.culture.outsideBorders')
            : t('City.culture.heldBy', { city: holder, ...asText }),
      };
    });
};

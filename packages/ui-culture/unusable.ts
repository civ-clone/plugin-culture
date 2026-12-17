import { City, Coordinate } from '@civ-clone/ui-protocol/types';
import { cultureOf, isTile } from './cultureData';
import { t } from 'i18next';

// With nothing of the page's own, so the harness can check it against the game's rules (`integration/play.ts`).

const asText = { interpolation: { escapeValue: false } };

const key = ({ x, y }: Coordinate): string => `${x},${y}`;

const territoryOf = (city: unknown): Coordinate[] | null => {
  const territory = (city as { territory?: unknown } | null)?.territory;

  return Array.isArray(territory) ? territory.filter(isTile) : null;
};

// Who holds what, as a player's page has it: the tiles their own cities' borders hold now, and those of each rival's
//  city they know of, as they last saw them.
type Holders = { own: Set<string>; rivals: Map<string, string> };

// Worked out once for a player's data while it stays as it is: the city's map asks for one draw's buttons and
//  shading, so asked again, synchronously, it's the same. Dropped once the draw is done, as the data changes in place.
let holdersCache: WeakMap<object, Holders> | null = null;

const holdersFor = (player: City['player']): Holders => {
  if (holdersCache === null) {
    holdersCache = new WeakMap();
    queueMicrotask(() => {
      holdersCache = null;
    });
  }

  const cached = holdersCache.get(player);

  if (cached !== undefined) {
    return cached;
  }

  const own = new Set<string>(),
    rivals = new Map<string, string>(),
    known = (player.world.tiles ?? [])
      .map(({ city }) => city)
      .filter((city): city is City => city !== null && city !== undefined),
    // The player's own cities: the list on the player where it's sent, and any of theirs on the map.
    ownCities = [
      ...(((player as { cities?: unknown }).cities as City[] | undefined) ??
        []),
      ...known.filter((city) => city.player?.id === player.id),
    ];

  ownCities.forEach((city) =>
    territoryOf(city)?.forEach((tile) => own.add(key(tile)))
  );

  // A rival's borders as last seen never take a tile the player's own cities hold now.
  known
    .filter((city) => city.player?.id !== player.id)
    .forEach((city) =>
      territoryOf(city)?.forEach((tile) => {
        const at = key(tile);

        if (!own.has(at) && !rivals.has(at)) {
          rivals.set(at, city.name);
        }
      })
    );

  const holders = { own, rivals };

  holdersCache.set(player, holders);

  return holders;
};

/**
 * The tiles of `city`'s own it can't work, as Culture has it: a city works any tile its player's borders hold, so
 *  every other but its own, those it could buy too, each with why: the rival's city whose borders hold it, as the
 *  player last saw them, or that it's outside the city's borders. None for a city whose borders aren't sent (a game
 *  without Culture, or another player's city).
 */
export const unusableTiles = (
  city: City
): { x: number; y: number; reason: string }[] => {
  const territory = territoryOf(city);

  if (cultureOf(city) === null || territory === null) {
    return [];
  }

  const held = new Set(territory.map(key)),
    { own, rivals } = holdersFor(city.player);

  return city.tiles
    .filter(
      (tile) =>
        tile.id !== city.tile.id && !held.has(key(tile)) && !own.has(key(tile))
    )
    .map(({ x, y, holder: player }) => {
      const holder = rivals.get(`${x},${y}`);

      return {
        x,
        y,
        reason:
          holder === undefined
            ? // A rival's city the player hasn't found.
              player && player.id !== city.player.id
              ? t('City.culture.heldByRival')
              : t('City.culture.outsideBorders')
            : t('City.culture.heldBy', { city: holder, ...asText }),
      };
    });
};

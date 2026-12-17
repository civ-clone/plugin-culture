import BuyTile from '@civ-clone/culture/PlayerActions/BuyTile';
import City from '@civ-clone/core-city/City';
import Culture from '@civ-clone/base-yield-culture/Culture';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import Notification from '@civ-clone/ui-protocol/Notification';
import Monument from '@civ-clone/base-city-improvement-monument/Monument';
import {
  ADDITIONAL_TILE_GOLD,
  BASE_TILE_GOLD,
  FIRST_TILE_CULTURE,
  MAXIMUM_DISTANCE,
} from '@civ-clone/culture/numbers';
import { contribute } from '@civ-clone/ui-worker-client/contributions';
import Tile from '@civ-clone/core-world/Tile';
import { territoryOf } from '@civ-clone/core-territory/registerAdditionalData';

// The hut outcomes there are words for: the sets' own, and Religion's. Any other is told as a hut opened.
const told = [
  'Advance',
  'Barbarians',
  'City',
  'FaithGoodyHut',
  'Gold',
  'Nomads',
  'ProphetRumoursGoodyHut',
  'Unit',
];

// How much a hut's outcome gave, for one that says (its gold, by `amount()`), as the renderer's own hut notice reads it.
const amountOf = (action: object | null): { amount?: number } => {
  const { amount } = (action ?? {}) as { amount?: unknown },
    value: unknown = typeof amount === 'function' ? amount.call(action) : null;

  return typeof value === 'number' ? { amount: value } : {};
};

// Culture's worker part, loaded in a game that has it:
//  - another player's city shows its territory, as last seen and only on the tiles the player has seen, so its borders
//    are drawn as the player's own are without giving away land they haven't;
//  - each tile a player knows goes again as who holds it changes (core-territory's `holder`), so a rival's borders show
//    on it whether or not the player has found their city;
//  - what a city has gathered towards its next tile is its player's own: a Diplomat investigating it isn't told;
//  - Culture is a concept in the Civilopedia, linked to the Monument, its numbers the add-on's;
//  - a hut a city's borders take in is told to its player, with what it gave;
//  - a player who buys a tile with gold from the city screen does, at the price they were shown, and the page is sent
//    what changed; one that can't be bought is told, and the city's prices sent again.
contribute('@civ-clone/ui-culture', {
  actionHandlers: [
    [
      BuyTile,
      async (ctx, action, found: BuyTile): Promise<boolean> => {
        const { x, y, cost } = action as {
            x?: unknown;
            y?: unknown;
            cost?: unknown;
          },
          tile =
            Number.isInteger(x) && Number.isInteger(y)
              ? found
                  .city()
                  .tile()
                  .map()
                  .get(x as number, y as number)
              : null;

        if (
          tile === null ||
          typeof cost !== 'number' ||
          !found.buy(tile, cost)
        ) {
          console.warn(
            `tile not bought in ${String(action.id)}: ${String(x)},${String(
              y
            )} for ${String(cost)}`
          );

          // The city's purchases as they stand now, so the page doesn't keep one that has gone.
          ctx.patches.cities();

          return false;
        }

        // The player's gold, the tile, and their cities, whose borders and purchases changed.
        ctx.patches.player();
        ctx.patches.tile(tile);
        ctx.patches.cities();

        return false;
      },
    ],
  ],
  notifications: [
    // A purchase the player asked for that was refused: told, as the city's prices are sent again.
    [
      'culture:tile-not-bought',
      (ctx, city: City) =>
        ctx.view.owns(city.player())
          ? new Notification('Culture.tile-not-bought', { city }, true)
          : null,
    ],
    // Not where the renderer's own notice of the hut is told to them already: it gave something, and one of their units
    //  stood on it as it opened (an aircraft passing over, in Civ2), not one the outcome put there (plugin-culture#16).
    [
      'culture:hut-claimed',
      (
        ctx,
        goodyHut: GoodyHut,
        city: City,
        action: object | null,
        present: { player(): ReturnType<City['player']> }[] = []
      ) =>
        ctx.view.owns(city.player()) &&
        !(
          action !== null &&
          present.some((unit): boolean => ctx.view.owns(unit.player()))
        )
          ? new Notification(
              `Culture.hut-claimed.${
                action === null
                  ? 'Nothing'
                  : told.includes(action.constructor.name)
                  ? action.constructor.name
                  : 'Other'
              }`,
              { city, ...amountOf(action) },
              true
            )
          : null,
    ],
  ],
  foreign: {
    City: {
      // As last seen, and to each player only on the tiles they've seen, so it doesn't give away the shape of land they
      //  haven't (plugin-culture#4); sent again as they come to see one of its tiles.
      territory: {
        read: (city) => territoryOf(city),
        forViewer: (territory, viewer) =>
          Array.isArray(territory)
            ? territory.filter(
                (tile) =>
                  tile !== null &&
                  typeof tile === 'object' &&
                  !Array.isArray(tile) &&
                  viewer.seen(tile.x as number, tile.y as number)
              )
            : null,
        onTile: (territory, x, y) =>
          Array.isArray(territory) &&
          territory.some(
            (tile) =>
              tile !== null &&
              typeof tile === 'object' &&
              !Array.isArray(tile) &&
              tile.x === x &&
              tile.y === y
          ),
      },
    },
  },
  ownerOnly: { City: ['culture'] },
  tilesChangedBy: [['territory:changed', (_viewer, tile: Tile) => [tile]]],
  // Its text says the add-on's numbers as they are (plugin-culture#5).
  civilopedia: () => [
    {
      Item: Culture,
      kind: 'concept',
      links: [Monument],
      values: {
        firstTile: FIRST_TILE_CULTURE,
        reach: MAXIMUM_DISTANCE,
        firstTileGold: BASE_TILE_GOLD,
        moreGold: ADDITIONAL_TILE_GOLD,
      },
    },
  ],
});

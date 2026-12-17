import {
  AdditionalDataRegistry,
  instance as additionalDataRegistryInstance,
} from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Game from '@civ-clone/core-game/Game';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { canGrow } from './registerRules';
import Player from '@civ-clone/core-player/Player';
import PlayerTile from '@civ-clone/core-player-world/PlayerTile';
import { nextTileCost } from './lib/cost';
import { MAXIMUM_DISTANCE } from './numbers';
import { seenPurchases } from './lib/purchases';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

/** A city's culture, as a client shows it. */
export type CityCulture = {
  /** What it has gathered towards its next tile. */
  stored: number;
  /** What its next tile costs. */
  cost: number;
  /** Whether it has a tile left to grow into, as of the start of its player's turn. */
  canGrow: boolean;
  /** The tiles it could buy with gold that its player has seen, the best first, each at its price. */
  purchases: { x: number; y: number; cost: number }[];
  /** Every tile it could come to hold, as far as `MAXIMUM_DISTANCE`: what the city screen's map shows round it. */
  reach: { x: number; y: number }[];
};

/** A city's culture, as a client shows it. */
export const cityCulture = (
  city: City,
  game: Game = defaultGame
): CityCulture => {
  const store = game.extension(cultureStores).getByCity(city);

  return {
    stored: store?.value() ?? 0,
    cost: nextTileCost(game, city),
    // Before its first turn, a city has room: it has just been founded.
    canGrow: canGrow(city, game) ?? true,
    purchases: seenPurchases(game, city).map(({ tile, cost }) => ({
      x: tile.x(),
      y: tile.y(),
      cost,
    })),
    reach: city
      .tile()
      .getSurroundingArea(MAXIMUM_DISTANCE)
      .entries()
      .filter((tile) => city.tile().distanceFrom(tile) <= MAXIMUM_DISTANCE)
      .map((tile) => ({ x: tile.x(), y: tile.y() })),
  };
};

/**
 * Whether `player` has met whoever holds the tile, or holds it themself: its borders are drawn either way, but a client
 *  is only to name a player once met. `false` where no one holds it.
 */
export const hasMetHolder = (
  playerTile: PlayerTile,
  game: Game = defaultGame
): boolean => {
  const player: Player = playerTile.player(),
    holder = game.extension(tileOwners).ownerOf(playerTile.tile());

  return (
    holder !== null &&
    (holder === player ||
      game.interactions
        .getByPlayers(player, holder)
        .some((interaction) => interaction instanceof Contact))
  );
};

/** Each of the player's cities' culture, as `culture`, and of each tile they know, `holderMet`. */
export const getAdditionalData = (
  game: Game = defaultGame
): AdditionalData[] => [
  new AdditionalData(
    City,
    'culture',
    (city: City): CityCulture => cityCulture(city, game)
  ),
  new AdditionalData(PlayerTile, 'holderMet', (playerTile: PlayerTile) =>
    hasMetHolder(playerTile, game)
  ),
];

export const register = (
  game: Game = defaultGame,
  additionalDataRegistry: AdditionalDataRegistry = additionalDataRegistryInstance
): void => additionalDataRegistry.register(...getAdditionalData(game));

// The plugin loader imports each package for this side effect.
register();

export default register;

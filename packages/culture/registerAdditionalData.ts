import {
  AdditionalDataRegistry,
  instance as additionalDataRegistryInstance,
} from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { nextTile } from './lib/borders';
import { tileCost } from './numbers';

/** A city's culture, as a client shows it. */
export type CityCulture = {
  /** What it has gathered towards its next tile. */
  stored: number;
  /** What its next tile costs. */
  cost: number;
  /** Where its next tile is, if it has one to grow into. */
  next: { x: number; y: number } | null;
};

/** A city's culture, as a client shows it. */
export const cityCulture = (
  city: City,
  game: Game = defaultGame
): CityCulture => {
  const store = game
      .extension(cultureStores)
      .entries()
      .find((entry) => entry.city() === city),
    next = nextTile(game, city);

  return {
    stored: store?.value() ?? 0,
    cost: tileCost(store?.spentOn() ?? 0),
    next: next === null ? null : { x: next.x(), y: next.y() },
  };
};

/** Each of the player's cities' culture, as `culture`. */
export const getAdditionalData = (
  game: Game = defaultGame
): AdditionalData[] => [
  new AdditionalData(
    City,
    'culture',
    (city: City): CityCulture => cityCulture(city, game)
  ),
];

export const register = (
  game: Game = defaultGame,
  additionalDataRegistry: AdditionalDataRegistry = additionalDataRegistryInstance
): void => additionalDataRegistry.register(...getAdditionalData(game));

// The plugin loader imports each package for this side effect.
register();

export default register;

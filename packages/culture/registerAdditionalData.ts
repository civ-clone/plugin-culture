import {
  AdditionalDataRegistry,
  instance as additionalDataRegistryInstance,
} from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { canGrow } from './registerRules';
import { tileCost } from './numbers';

/** A city's culture, as a client shows it. */
export type CityCulture = {
  /** What it has gathered towards its next tile. */
  stored: number;
  /** What its next tile costs. */
  cost: number;
  /** Whether it has a tile left to grow into, as of the start of its player's turn. */
  canGrow: boolean;
};

/** A city's culture, as a client shows it. */
export const cityCulture = (
  city: City,
  game: Game = defaultGame
): CityCulture => {
  const store = game.extension(cultureStores).getByCity(city);

  return {
    stored: store?.value() ?? 0,
    cost: tileCost(store?.spentOn() ?? 0),
    // Before its first turn, a city has room: it has just been founded.
    canGrow: canGrow(city, game) ?? true,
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

import { HILLTOP_STATUE_TILE_COST, tileCost } from '../numbers';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import { HilltopStatue } from '@civ-clone/base-wonder-culture/HilltopStatue';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';

/** Whether `city`'s player has a Hilltop Statue standing in any of its cities. */
export const hasHilltopStatue = (game: Game, city: City): boolean =>
  game.wonders
    .entries()
    .some(
      (wonder): boolean =>
        wonder instanceof HilltopStatue &&
        !wonder.city().destroyed() &&
        wonder.city().player() === city.player()
    );

/** The culture `city`'s next tile costs: `tileCost`, a third less with a Hilltop Statue (plugin-culture#11). */
export const nextTileCost = (game: Game, city: City): number => {
  const cost = tileCost(
    game.extension(cultureStores).getByCity(city)?.spentOn() ?? 0
  );

  return hasHilltopStatue(game, city)
    ? Math.floor(cost * HILLTOP_STATUE_TILE_COST)
    : cost;
};

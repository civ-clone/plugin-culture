import CultureStore, { cultureStores } from './CultureStore';
import City from '@civ-clone/core-city/City';
import CityDestroyed from '@civ-clone/core-city/Rules/Destroyed';
import Criterion from '@civ-clone/core-rule/Criterion';
import Culture from './Culture';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Yield from '@civ-clone/core-yield/Yield';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import processCityYields from '@civ-clone/base-player/lib/processCityYields';

/**
 * Culture in `game`: a yield, saved and loaded, collected at each player's turn start into each city's store, as their
 *  food, shields and trade are. What produces it, and what it buys, is a rules package's.
 */
export const register = (game: Game): void => {
  game.classes.register(Culture, CultureStore);

  game.rules.register(
    new TurnStart(
      'base-yield-culture:player/turn-start/process-culture',
      new Effect((player: Player): void =>
        processCityYields(player, [Culture], game.cities, game.rules)
      )
    ),
    new ProcessYield(
      'base-yield-culture:city/process-yield/culture',
      new Criterion(
        (cityYield: Yield): boolean => cityYield instanceof Culture
      ),
      new Effect((cityYield: Yield, city: City): void =>
        game.extension(cultureStores).forCity(city).add(cityYield.value())
      )
    ),
    // A city gone keeps no culture.
    new CityDestroyed(
      'base-yield-culture:city/destroyed/store',
      new Effect((city: City): void => {
        const stores = game.extension(cultureStores),
          store = stores.entries().find((entry) => entry.city() === city);

        if (store !== undefined) {
          stores.unregister(store);
        }
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;

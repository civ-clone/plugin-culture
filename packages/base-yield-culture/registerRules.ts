import CultureStore, { cultureStores } from './CultureStore';
import City from '@civ-clone/core-city/City';
import CityDestroyed from '@civ-clone/core-city/Rules/Destroyed';
import Criterion from '@civ-clone/core-rule/Criterion';
import Culture from './Culture';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import Yield from '@civ-clone/core-yield/Yield';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { reduceYield } from '@civ-clone/core-yield/lib/reduceYields';

/**
 * Culture in `game`: a yield, saved and loaded, collected at each player's turn start into each city's store, as their
 *  food, shields and trade are. What produces it, and what it buys, is a rules package's.
 */
export const register = (game: Game): void => {
  // The turn each city's culture was last collected in.
  const collected = new WeakMap<City, number>();

  game.classes.register(Culture, CultureStore);

  game.rules.register(
    // A city's culture is collected from the yields the set's own pass at the turn's start works out for it, as it
    //  processes the first of them, so its yields aren't worked out again for culture alone (plugin-culture#1). Once a
    //  turn, whichever pass gets there first: another add-on's own pass (Religion's faith), or the set's trade going
    //  to gold and science, hands the same yields to these rules again.
    new ProcessYield(
      'base-yield-culture:city/process-yield/culture',
      new Criterion(
        (cityYield: Yield, city: City): boolean =>
          !city.destroyed() && collected.get(city) !== game.turn.value()
      ),
      new Effect((cityYield: Yield, city: City, cityYields: Yield[]): void => {
        // Every rule's criteria are checked before any effect runs, so the set's own rule for this yield (food running
        //  out) may have destroyed the city since: a store made for it now would outlive it, saved for good.
        if (city.destroyed()) {
          return;
        }

        collected.set(city, game.turn.value());
        game
          .extension(cultureStores)
          .forCity(city)
          .add(reduceYield(cityYields, Culture));
      })
    ),
    // A city gone keeps no culture.
    new CityDestroyed(
      'base-yield-culture:city/destroyed/store',
      new Effect((city: City): void => {
        const stores = game.extension(cultureStores),
          store = stores.getByCity(city);

        if (store !== null) {
          stores.unregister(store);
        }
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;

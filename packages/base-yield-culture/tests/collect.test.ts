import City from '@civ-clone/core-city/City';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Culture from '../Culture';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import Terrain from '@civ-clone/core-terrain/Terrain';
import World from '@civ-clone/core-world/World';
import Yield from '@civ-clone/core-yield/Yield';
import { cultureStores } from '../CultureStore';
import { expect } from 'chai';
import processCityYields from '@civ-clone/base-player/lib/processCityYields';
import register from '../registerRules';

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

// A set's base yields, and another add-on's, as their own passes process them.
class Food extends Yield {}
class Trade extends Yield {}
class Faith extends Yield {}

// A game with Culture and one city of one player making 3 culture a turn, whose yields are counted as they're worked out.
const setUp = async () => {
  const game = new Game();
  let workedOut = 0;

  register(game);
  game.rules.register(
    new CityYield(
      'culture-test:city/yield/culture',
      new Effect((): Yield => {
        workedOut++;

        return new Culture(3);
      })
    )
  );

  const world = await new World(
      new PlainsGenerator(8, 8),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    city = new City(player, world.get(3, 3), 'City', game.rules);

  game.cities.register(city);

  return {
    game,
    player,
    city,
    pass: (...YieldTypes: (typeof Yield)[]): void =>
      processCityYields(player, YieldTypes, game.cities, game.rules),
    store: (): number => game.extension(cultureStores).forCity(city).value(),
    workedOut: (): number => workedOut,
  };
};

describe('base-yield-culture: collecting culture', (): void => {
  it("should collect a city's culture in the set's own pass, without working out its yields again", async (): Promise<void> => {
    const { pass, store, workedOut } = await setUp();

    pass(Food, Trade);

    expect(store()).to.equal(3);
    expect(workedOut()).to.equal(1);
  });

  it("should collect it once a turn, however many passes hand the city's yields over", async (): Promise<void> => {
    const { game, pass, store } = await setUp();

    pass(Food, Trade);
    pass(Faith);

    expect(store()).to.equal(3);

    game.turn.increment();
    pass(Food, Trade);

    expect(store()).to.equal(6);
  });

  it('should collect nothing for a city that is gone', async (): Promise<void> => {
    const { game, city, pass } = await setUp();

    city.destroy();
    pass(Food);

    expect(game.extension(cultureStores).getByCity(city)).to.equal(null);
  });
});

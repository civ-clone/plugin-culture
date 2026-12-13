import {
  GrandGallery,
  GrandMuseum,
  HilltopStatue,
  MarbleTemple,
} from '@civ-clone/base-wonder-culture/Wonders';
import Build from '@civ-clone/core-city-build/Rules/Build';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Colosseum from '@civ-clone/base-city-improvement-colosseum/Colosseum';
import Culture from '@civ-clone/base-yield-culture/Culture';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Library from '@civ-clone/base-city-improvement-library/Library';
import Philosophy from '@civ-clone/base-science-advance-philosophy/Philosophy';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import Wonder from '@civ-clone/core-wonder/Wonder';
import World from '@civ-clone/core-world/World';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import { nextTileCost } from '../lib/cost';
import register from '../registerRules';
import { tileCost } from '../numbers';

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

// Another of the sets' Wonders.
class Pyramids extends Wonder {}

const setUp = async () => {
  const game = new Game();

  register(game);
  game.rules.register(
    new Tiles(
      'culture-test:city/tiles',
      new Effect((city: City): Tileset => city.tile().getSurroundingArea(2))
    )
  );

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    city = new City(
      player,
      world.get(5, 5),
      'City',
      game.rules,
      game.workedTiles
    ),
    research = new PlayerResearch(player, game.advances, game.rules),
    // The culture the city's buildings and Wonders give it a turn.
    culture = (): number =>
      game.rules
        .process(CityYield, city, [])
        .flat()
        .filter((value: YieldValue): boolean => value instanceof Culture)
        .reduce((sum: number, value: YieldValue) => sum + value.value(), 0),
    build = (Built: typeof CityImprovement): void => {
      const built = new Built(city, game.rules);

      game.cityImprovements.register(built);

      if (built instanceof Wonder) {
        game.wonders.register(built);
      }
    },
    // Whether the city may build `Item`, as far as Culture's rules say.
    mayBuild = (Item: typeof CityImprovement): boolean =>
      game.rules
        .get(Build)
        .filter((rule) => rule.id()?.startsWith('culture:'))
        .filter((rule) => rule.validate(city, Item))
        .every((rule) => rule.process(city, Item).validate());

  game.cities.register(city);
  game.playerResearch.register(research);

  return { game, city, research, culture, build, mayBuild };
};

describe('culture: more buildings, and Wonders of culture', (): void => {
  it('should give culture for a Colosseum and a Library, as a Monument does', async (): Promise<void> => {
    const { culture, build } = await setUp(),
      before = culture();

    build(Colosseum);
    build(Library);

    expect(culture() - before).to.equal(2);
  });

  it('should give each Wonder of culture its own culture, and every other Wonder 1', async (): Promise<void> => {
    const { culture, build } = await setUp(),
      before = culture();

    build(Pyramids);
    expect(culture() - before).to.equal(1);

    build(MarbleTemple);
    expect(culture() - before).to.equal(1 + 6);

    build(GrandGallery);
    build(GrandMuseum);
    build(HilltopStatue);
    expect(culture() - before).to.equal(1 + 6 + 8 + 10 + 5);
  });

  it("should say in the Civilopedia that every Wonder gives 1, on every Wonder's page but those of culture", async (): Promise<void> => {
    const { game } = await setUp(),
      [rule] = game.rules
        .get(CityYield)
        .filter((rule) => rule.id() === 'culture:city/yield/wonders'),
      [effect] = rule.descriptions();

    expect(effect).to.deep.equal({
      type: 'city_yield',
      subject: Wonder,
      yield: Culture,
      value: 1,
      notOn: [MarbleTemple, GrandGallery, GrandMuseum, HilltopStatue],
    });
  });

  it('should let a city build a Wonder of culture only once its player knows its advance', async (): Promise<void> => {
    const { research, mayBuild } = await setUp();

    expect(mayBuild(MarbleTemple)).to.equal(false);

    research.addAdvance(Philosophy);

    expect(mayBuild(MarbleTemple)).to.equal(true);
    expect(mayBuild(GrandGallery)).to.equal(false);
  });

  it("should take a third off its player's tiles once it has a Hilltop Statue", async (): Promise<void> => {
    const { game, city, build } = await setUp();

    expect(nextTileCost(game, city)).to.equal(tileCost(0));

    build(HilltopStatue);

    expect(nextTileCost(game, city)).to.equal(
      Math.floor((tileCost(0) * 2) / 3)
    );
  });
});

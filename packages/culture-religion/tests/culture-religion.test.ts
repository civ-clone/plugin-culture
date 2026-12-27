import {
  ANCESTOR_TALES_CULTURE,
  HOLY_CITY_CULTURE,
  TEMPLE_CHANTS_CULTURE,
} from '../numbers';
import { AncestorTalesBelief, TempleChantsBelief } from '../Beliefs';
import {
  pantheonBeliefs,
  religionBeliefs,
} from '@civ-clone/core-religion/BeliefRegistry';
import { BeliefType } from '@civ-clone/core-religion/Belief';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Culture from '@civ-clone/base-yield-culture/Culture';
import FoundedReligion from '@civ-clone/core-religion/FoundedReligion';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import Religion from '@civ-clone/core-religion/Religion';
import Shrine from '@civ-clone/religion/Shrine';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import Terrain from '@civ-clone/core-terrain/Terrain';
import World from '@civ-clone/core-world/World';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import register, { religionsOf } from '../registerRules';
import registerReligion from '@civ-clone/religion/registerRules';
import { stateOf } from '@civ-clone/religion/lib/state';

class OurReligion extends Religion {}
class TheirReligion extends Religion {}

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

// A game with these rules and two cities of one player, whose religions are as each test says.
const setUp = async () => {
  const game = new Game(),
    religions = {
      pantheon: null as BeliefType | null,
      followed: [] as [City, BeliefType][],
      holy: [] as City[],
    };

  register(game, {
    pantheonBelief: () => religions.pantheon,
    follows: (city, belief) =>
      religions.followed.some(
        ([followed, held]) => followed === city && held === belief
      ),
    holyCity: (city) => religions.holy.includes(city),
  });

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    city = new City(
      player,
      world.get(3, 3),
      'City',
      game.rules,
      game.workedTiles
    ),
    other = new City(
      player,
      world.get(8, 8),
      'Other',
      game.rules,
      game.workedTiles
    ),
    // The culture `of` makes a turn by these rules.
    culture = (of: City = city): number =>
      game.rules
        .process(CityYield, of, [])
        .flat()
        .filter((value: YieldValue): boolean => value instanceof Culture)
        .reduce((sum: number, value: YieldValue) => sum + value.value(), 0),
    build = (Built: typeof CityImprovement, at: City = city): void => {
      game.cityImprovements.register(new Built(at, game.rules));
    };

  return { game, religions, city, other, culture, build };
};

describe('Culture and Religion together', (): void => {
  it('offers its beliefs as Religion offers its own, as classes a save can name', async (): Promise<void> => {
    const { game } = await setUp();

    expect(game.extension(pantheonBeliefs).entries()).to.include(
      AncestorTalesBelief
    );
    expect(game.extension(religionBeliefs).entries()).to.include(
      TempleChantsBelief
    );
    expect(game.classes.get('AncestorTalesBelief')).to.equal(
      AncestorTalesBelief
    );
    expect(game.classes.get('TempleChantsBelief')).to.equal(TempleChantsBelief);
  });

  it('gives culture for a Shrine only with the Ancestor Tales pantheon', async (): Promise<void> => {
    const { religions, culture, build } = await setUp();

    build(Shrine);
    expect(culture()).to.equal(0);

    religions.pantheon = TempleChantsBelief;
    expect(culture()).to.equal(0);

    religions.pantheon = AncestorTalesBelief;
    expect(culture()).to.equal(ANCESTOR_TALES_CULTURE);
  });

  it('gives culture for a Temple only in a city following a religion with Temple Chants', async (): Promise<void> => {
    const { religions, city, other, culture, build } = await setUp();

    religions.followed.push([city, TempleChantsBelief]);
    expect(culture()).to.equal(0);

    build(Temple);
    build(Temple, other);
    expect(culture()).to.equal(TEMPLE_CHANTS_CULTURE);
    expect(culture(other)).to.equal(0);
  });

  it('gives a holy city culture of its own', async (): Promise<void> => {
    const { religions, city, other, culture } = await setUp();

    religions.holy.push(city);
    expect(culture()).to.equal(HOLY_CITY_CULTURE);
    expect(culture(other)).to.equal(0);
  });

  it('asks Religion which cities are holy: one until a Great Prophet extinguishes it', async (): Promise<void> => {
    const { city, game, other } = await setUp();

    registerReligion(game);

    const state = stateOf(game)!,
      found = (Type: typeof Religion, holy: City): FoundedReligion => {
        const religion = new FoundedReligion(
          Type,
          new Player(game.rules),
          holy,
          1,
          state.founded()
        );

        state.founded().register(religion);

        return religion;
      },
      theirs = found(TheirReligion, city),
      ours = found(OurReligion, other),
      holy = (): boolean[] =>
        [city, other].map((city) => religionsOf(game).holyCity(city));

    expect(holy()).to.eql([true, true]);

    state.extinguish(city, theirs, ours);

    expect(holy()).to.eql([false, true]);
  });
});

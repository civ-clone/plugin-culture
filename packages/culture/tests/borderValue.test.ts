import { Land, Water } from '@civ-clone/core-terrain/Types';
import BorderTileValue from '../Rules/BorderTileValue';
import City from '@civ-clone/core-city/City';
import CityTileYield from '@civ-clone/core-city/Rules/CityTileYield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Food from '@civ-clone/base-terrain-yield-food/Food';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import Player from '@civ-clone/core-player/Player';
import Production from '@civ-clone/base-terrain-yield-production/Production';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import TileYield from '@civ-clone/core-world/Rules/Yield';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import World from '@civ-clone/core-world/World';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';

// Where a tile is, for chai to compare: a tile itself is too big for it to print.
const at = (tile: Tile | null) => (tile === null ? null : [tile.x(), tile.y()]);
import { nextTile } from '../lib/borders';
import register from '../registerRules';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}
class Ocean extends Water {}

// A world of plains, 12 tiles a side, with ocean where `water` says.
const setUp = async (water: (x: number, y: number) => boolean) => {
  const game = new Game();

  register(game);
  // The tiles a city can work: Civ1's fat cross, the tiles within two, but its corners.
  game.rules.register(
    new Tiles(
      new Effect(
        (city: City): Tileset =>
          Tileset.from(
            ...Tileset.fromSurrounding(city.tile(), 2).filter(
              (tile: Tile) => city.tile().distanceFrom(tile) < 2.5
            )
          )
      )
    )
  );

  class MapGenerator extends Generator {
    async generate(): Promise<Terrain[]> {
      return new Array(this.height() * this.width())
        .fill(0)
        .map(
          (_, index): Terrain =>
            water(index % this.width(), Math.floor(index / this.width()))
              ? new Ocean()
              : new Plains()
        );
    }
  }

  const world = await new World(
      new MapGenerator(12, 12),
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
    );

  game.cities.register(city);

  return { game, world, city, owners: game.extension(tileOwners) };
};

// Each tile's own yields: plains 1 food and 1 shield, ocean `ocean` food, and `extra` where it says.
const yields = (
  game: Game,
  ocean: number,
  extra: (tile: Tile) => YieldValue[] = () => []
): void =>
  game.rules.register(
    new TileYield(
      'culture-test:tile/yield',
      new Effect((tile: Tile): YieldValue[] => [
        ...(tile.isWater()
          ? [new Food(ocean)]
          : [new Food(1), new Production(1)]),
        ...extra(tile),
      ])
    )
  );

describe('culture: which tile a city holds next', (): void => {
  it("should take a fish ocean tile, worth more to the city than plains, before them, whatever Civilization V's influence says", async (): Promise<void> => {
    const fish = (x: number, y: number) => x === 5 && y === 7,
      { game, world, city } = await setUp(fish);

    // Ocean 1 food; with its fish, 3.
    yields(game, 1, (tile) => (fish(tile.x(), tile.y()) ? [new Food(2)] : []));

    expect(at(nextTile(game, city))).to.eql([5, 7]);
  });

  it('should count what the city would get from working a tile, a belief adding ocean yield included', async (): Promise<void> => {
    const ocean = (x: number, y: number) => x === 5 && y === 7,
      { game, world, city } = await setUp(ocean);

    yields(game, 1);

    // Plains first: ocean's 1 food is less than their 2.
    expect(at(nextTile(game, city))).to.not.eql([5, 7]);

    // As Religion's belief gives an ocean tile 1 food and 1 shield more, to a city working it.
    game.rules.register(
      new CityTileYield(
        'culture-test:city/tile-yield/ocean',
        new Criterion((city: City, tile: Tile): boolean => tile.isWater()),
        new Effect((city: City, tile: Tile, tileYields: YieldValue[]): void => {
          tileYields.push(new Food(1), new Production(1));
        })
      )
    );

    expect(at(nextTile(game, city))).to.eql([5, 7]);
  });

  it('should take land before water, of tiles worth the same', async (): Promise<void> => {
    // The ocean tile is the first by where it is, so only land first puts plains before it.
    const ocean = (x: number, y: number) => y === 3,
      { game, world, city } = await setUp(ocean);

    yields(game, 2);

    expect(nextTile(game, city)!.isLand()).to.equal(true);
    expect(world.get(5, 3).isWater()).to.equal(true);
  });

  it('should take the nearer, of tiles worth the same on the same ground', async (): Promise<void> => {
    const { game, world, city, owners } = await setUp(() => false);

    yields(game, 1);
    // A tile two from the city held as well, so tiles three from it are beside the city's territory too.
    owners.claim(world.get(5, 3), city);

    const next = nextTile(game, city)!;

    expect(city.tile().distanceFrom(next)).to.equal(2);
    // Without the nearer first, (5, 2), three away, would be first by where it is.
    expect(city.tile().distanceFrom(world.get(5, 2))).to.equal(3);
  });

  it("should take a tile it could work before a richer one beyond its own tiles, which it couldn't", async (): Promise<void> => {
    const ocean = (x: number, y: number) => x === 5 && y === 2,
      { game, world, city, owners } = await setUp(ocean);

    // Ocean 3 food, worth more than plains' 2, but three from the city: past the tiles it could work.
    yields(game, 3);
    owners.claim(world.get(5, 3), city);

    expect(city.tiles().includes(world.get(5, 2))).to.equal(false);
    console.log(
      'DBG',
      at(nextTile(game, city)),
      city.tiles().length,
      require('../lib/borders')
        .frontier(game, city)
        .map((t: Tile) => [
          t.x(),
          t.y(),
          require('../lib/borders').tileValue(game, city, t),
        ])
    );
    expect(city.tile().distanceFrom(nextTile(game, city)!)).to.equal(2);
  });

  it("should follow what a rule set's BorderTileValue adds, as a luxury's worth to the civilization", async (): Promise<void> => {
    const { game, world, city } = await setUp(() => false);

    yields(game, 1);

    const before = nextTile(game, city);

    game.rules.register(
      new BorderTileValue(
        'culture-test:border/value/luxury',
        new Criterion(
          (city: City, tile: Tile): boolean => tile === world.get(7, 7)
        ),
        new Effect((): number => 5)
      )
    );

    expect(at(before)).to.not.eql([7, 7]);
    expect(at(nextTile(game, city))).to.eql([7, 7]);
  });
});

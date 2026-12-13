import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainWorkSite from '@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite';
import Tile from '@civ-clone/core-world/Tile';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import register from '../registerRules';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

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
    rival = new Player(game.rules),
    found = (owner: Player, x: number, y: number): City => {
      const city = new City(
        owner,
        world.get(x, y),
        'City',
        game.rules,
        game.workedTiles
      );

      game.cities.register(city);

      return city;
    },
    // Whether `player`'s workers, of their own accord, may do `job` on `tile`.
    mayWork = (tile: Tile, job: string, by: Player = player): boolean =>
      game.rules
        .process(TerrainWorkSite, tile, by, job, null)
        .every((allowed: boolean): boolean => allowed);

  return { game, world, player, rival, found, mayWork };
};

describe('culture: automated workers keep to their borders', (): void => {
  it('should let them do any work on tiles their player holds', async (): Promise<void> => {
    const { found, mayWork, player, world } = await setUp();

    found(player, 5, 5);

    // Beside the city: held from its founding.
    ['irrigation', 'mine', 'road', 'railroad', 'cleanPollution'].forEach(
      (job: string): void => {
        expect(mayWork(world.get(5, 6), job), job).to.equal(true);
      }
    );
  });

  it('should keep them to roads and railroads on tiles nobody holds', async (): Promise<void> => {
    const { found, mayWork, player, world } = await setUp(),
      outside = world.get(5, 9);

    found(player, 5, 5);

    expect(mayWork(outside, 'road')).to.equal(true);
    expect(mayWork(outside, 'railroad')).to.equal(true);
    expect(mayWork(outside, 'irrigation')).to.equal(false);
    expect(mayWork(outside, 'mine')).to.equal(false);
    expect(mayWork(outside, 'cleanPollution')).to.equal(false);
    expect(mayWork(outside, 'clearForest')).to.equal(false);
  });

  it('should keep them to roads and railroads on tiles another player holds', async (): Promise<void> => {
    const { found, mayWork, player, rival, world } = await setUp(),
      theirs = world.get(1, 2);

    found(player, 5, 5);
    found(rival, 1, 1);

    expect(mayWork(theirs, 'irrigation', rival)).to.equal(true);
    expect(mayWork(theirs, 'irrigation')).to.equal(false);
    expect(mayWork(theirs, 'cleanPollution')).to.equal(false);
    expect(mayWork(theirs, 'road')).to.equal(true);
  });
});

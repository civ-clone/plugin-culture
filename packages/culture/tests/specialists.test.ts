import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Specialist from '@civ-clone/core-city/Specialist';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import WorkedTile from '@civ-clone/core-city/WorkedTile';
import World from '@civ-clone/core-world/World';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { expect } from 'chai';
import register from '../registerRules';
import { tileCost } from '../numbers';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

class Entertainer extends Specialist {}
class Scientist extends Specialist {}

// A game with Culture, in which a city works its own tiles and the two rings round them and makes Entertainers, and
//  one city, seen whole by its player, that works every tile it holds.
const setUp = async () => {
  const game = new Game();

  register(game);
  game.rules.register(
    new Tiles(
      'culture-test:city/tiles',
      new Effect((city: City): Tileset => city.tile().getSurroundingArea(2))
    )
  );
  game.availableSpecialists.register(Entertainer, Scientist);

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    playerWorld = new PlayerWorld(player, world, game.rules),
    owners = game.extension(tileOwners);

  game.playerWorlds.register(playerWorld);
  playerWorld.register(...world.entries());

  const city = new City(
    player,
    world.get(5, 5),
    'City',
    game.rules,
    game.workedTiles
  );

  game.cities.register(city);
  owners
    .tilesOf(city)
    .filter((tile: Tile): boolean => tile !== city.tile())
    .forEach((tile: Tile): void =>
      game.workedTiles.register(new WorkedTile(tile, city))
    );

  const grow = (): Tile => {
    const before = owners.tilesOf(city);

    game.extension(cultureStores).forCity(city).add(tileCost(0));
    game.rules.process(TurnStart, player);

    const [claimed] = owners
      .tilesOf(city)
      .filter((tile: Tile): boolean => !before.includes(tile));

    return claimed;
  };

  return { game, world, player, city, owners, grow };
};

describe('culture: citizens back to work as borders grow', (): void => {
  it("should put an Entertainer made for want of a tile to work on the tile the city's borders take in", async (): Promise<void> => {
    const { game, city, grow } = await setUp();

    game.specialists.register(new Entertainer(city));

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed)?.city()).to.equal(city);
    expect(game.specialists.getByCity(city)).to.have.length(0);
  });

  it('should leave Entertainers where the city had a tile free, and specialists of another kind', async (): Promise<void> => {
    const { game, city, grow } = await setUp(),
      [freed] = game.workedTiles
        .getByCity(city)
        .filter((workedTile) => workedTile.tile() !== city.tile());

    game.workedTiles.unregister(freed);
    game.specialists.register(new Entertainer(city));

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed)).to.equal(null);
    expect(game.specialists.getByCity(city)).to.have.length(1);

    const other = await setUp();

    other.game.specialists.register(new Scientist(other.city));

    const otherClaimed = other.grow();

    expect(other.game.workedTiles.getByTile(otherClaimed)).to.equal(null);
    expect(other.game.specialists.getByCity(other.city)).to.have.length(1);
  });
});

describe('culture: a game loaded from a save', (): void => {
  it('should give a city from before Culture its territory, show its player what it holds, and stop it working what it doesn’t hold', async (): Promise<void> => {
    const { game, world, player, city, owners } = await setUp(),
      // As a save from before had it: the city works a tile it doesn't hold, holds none, and its player sees only it.
      outside = world.get(5, 7);

    owners.releaseCity(city);
    game.workedTiles.register(new WorkedTile(outside, city));

    const playerWorld = new PlayerWorld(player, world, game.rules);

    game.playerWorlds.unregister(...game.playerWorlds.entries());
    game.playerWorlds.register(playerWorld);
    playerWorld.register(city.tile());

    game.engine.emit('game:loaded');

    expect(owners.tilesOf(city)).to.have.length(9);
    expect(
      owners.tilesOf(city).every((tile) => playerWorld.includes(tile))
    ).to.equal(true);
    expect(game.workedTiles.getByTile(outside)).to.equal(null);
  });

  it('should change nothing in a game saved with it all in place', async (): Promise<void> => {
    const { game, city, owners } = await setUp(),
      held = owners.tilesOf(city),
      worked = game.workedTiles.getByCity(city);

    game.engine.emit('game:loaded');

    expect(owners.tilesOf(city)).to.eql(held);
    expect(game.workedTiles.getByCity(city)).to.eql(worked);
  });
});

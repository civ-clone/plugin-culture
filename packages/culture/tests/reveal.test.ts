import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import VisibilityChanged from '@civ-clone/core-player-world/Rules/Player/VisibilityChanged';
import Tileset from '@civ-clone/core-world/Tileset';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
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
    playerWorld = new PlayerWorld(player, world, game.rules),
    owners = game.extension(tileOwners),
    // Whether `player` sees every tile its cities hold.
    seesAll = (): boolean =>
      game.cities
        .getByPlayer(player)
        .flatMap((city) => owners.tilesOf(city))
        .every((tile) => playerWorld.includes(tile));

  game.playerWorlds.register(playerWorld);

  // How many times each square was told of as seen.
  const told = new Map<unknown, number>();

  game.rules.register(
    new VisibilityChanged(
      new Effect((tile: unknown): void => {
        told.set(tile, (told.get(tile) ?? 0) + 1);
      })
    )
  );

  return { game, world, player, playerWorld, owners, seesAll, told };
};

describe('culture: claimed squares are seen', (): void => {
  it('should show a player the squares its city holds as it is founded, and those it buys', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners, seesAll, told } =
        await setUp(),
      city = new City(
        player,
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    expect(owners.tilesOf(city).length).to.equal(9);
    expect(seesAll()).to.equal(true);

    const held = owners.tilesOf(city).length;

    game.extension(cultureStores).forCity(city).add(tileCost(0));
    game.rules.process(TurnStart, player);

    expect(owners.tilesOf(city).length).to.equal(held + 1);
    expect(seesAll()).to.equal(true);
    expect(playerWorld.entries().length).to.equal(held + 1);
    // Each told of once.
    expect(Array.from(told.values()).every((count) => count === 1)).to.equal(
      true
    );
    expect(told.size).to.equal(held + 1);
  });

  it('should show a player the squares of a city it takes, at once', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners } = await setUp(),
      other = new Player(game.rules),
      city = new City(
        other,
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    expect(playerWorld.entries().length).to.equal(0);

    // Which processes `Captured`.
    city.capture(player);

    expect(
      owners.tilesOf(city).every((tile) => playerWorld.includes(tile))
    ).to.equal(true);
    expect(owners.tilesOf(city).length).to.equal(9);
  });

  it('should show a player at its turn’s start the squares its cities hold that it hasn’t seen', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners, seesAll } = await setUp(),
      city = new City(
        player,
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    // As a city taken from another player would hold squares its new player hasn't seen.
    const far = world.get(5, 7);

    owners.claim(far, city);

    expect(playerWorld.includes(far)).to.equal(false);

    game.rules.process(TurnStart, player);

    expect(seesAll()).to.equal(true);
  });

  it('should show nothing to a player with no map, and not fail', async (): Promise<void> => {
    const { game, world, owners } = await setUp(),
      other = new Player(game.rules),
      city = new City(
        other,
        world.get(2, 2),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    expect(owners.tilesOf(city).length).to.equal(9);
    expect(() => game.rules.process(TurnStart, other)).not.to.throw();
  });
});

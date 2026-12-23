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
import Tile from '@civ-clone/core-world/Tile';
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
    // Every tile `player`'s cities hold, and those beside them.
    bordersAndRing = (): Set<Tile> =>
      new Set(
        game.cities
          .getByPlayer(player)
          .flatMap((city) => owners.tilesOf(city))
          .flatMap((tile) => [tile, ...tile.getNeighbours()])
      ),
    // Whether `player` sees all of those, and nothing further out.
    seesRing = (): boolean =>
      Array.from(bordersAndRing()).every((tile) =>
        playerWorld.includes(tile)
      ) && playerWorld.entries().length === bordersAndRing().size;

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

  return { game, world, player, playerWorld, owners, seesRing, told };
};

describe('culture: claimed tiles, and the ring round them, are seen', (): void => {
  it('should show a player one tile past its borders as its city is founded, and as they grow (web-renderer#2333)', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners, seesRing, told } =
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
    expect(seesRing()).to.equal(true);

    const held = owners.tilesOf(city).length;

    game.extension(cultureStores).forCity(city).add(tileCost(0));
    game.rules.process(TurnStart, player);

    expect(owners.tilesOf(city).length).to.equal(held + 1);
    expect(seesRing()).to.equal(true);
    // Each told of once.
    expect(Array.from(told.values()).every((count) => count === 1)).to.equal(
      true
    );
    expect(told.size).to.equal(playerWorld.entries().length);
  });

  it('should show a player the tiles of a city it takes, and the ring round them, at once', async (): Promise<void> => {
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
    // 3 by 3, and the ring: 5 by 5.
    expect(playerWorld.entries().length).to.equal(25);
  });

  it('should show a player at its turn’s start the tiles its cities hold, and those beside them, that it hasn’t seen', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners, seesRing } =
        await setUp(),
      city = new City(
        player,
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    // As a city taken from another player would hold tiles its new player hasn't seen.
    const far = world.get(5, 8);

    owners.claim(far, city);

    expect(playerWorld.includes(far)).to.equal(false);

    game.rules.process(TurnStart, player);

    expect(seesRing()).to.equal(true);
  });

  it('should show the ring as a game saved before it was seen loads', async (): Promise<void> => {
    const { game, world, player, playerWorld, owners, seesRing } =
        await setUp(),
      city = new City(
        player,
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      ),
      far = world.get(5, 8);

    game.cities.register(city);
    owners.claim(far, city);
    playerWorld.register(far);

    expect(seesRing()).to.equal(false);

    game.engine.emit('game:loaded');

    expect(seesRing()).to.equal(true);
  });

  it('should leave another player’s map as it was', async (): Promise<void> => {
    const { game, world, player, playerWorld } = await setUp(),
      other = new Player(game.rules),
      otherWorld = new PlayerWorld(other, world, game.rules);

    game.playerWorlds.register(otherWorld);
    game.cities.register(
      new City(player, world.get(5, 5), 'City', game.rules, game.workedTiles)
    );

    expect(playerWorld.entries().length).to.equal(25);
    expect(otherWorld.entries().length).to.equal(0);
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

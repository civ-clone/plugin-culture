import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import CanFoundCity from '@civ-clone/core-city/Rules/CanFoundCity';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import CityCreated from '@civ-clone/core-city/Rules/Created';
import Effect from '@civ-clone/core-rule/Effect';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import WorkedTile from '@civ-clone/core-city/WorkedTile';
import World from '@civ-clone/core-world/World';
import { canGrow } from '../registerRules';
import { expect } from 'chai';
import register from '../registerRules';
import { tileCost } from '../numbers';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}

// A world of plains, `size` tiles a side.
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
  // The area a city can work: its tile and the two rings round it.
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
    [first, second] = [new Player(game.rules), new Player(game.rules)],
    addCity = (tile: Tile, owner: Player): City => {
      const city = new City(owner, tile, 'City', game.rules, game.workedTiles);

      game.cities.register(city);

      return city;
    },
    owners = game.extension(tileOwners),
    turnStart = (player: Player): void => {
      game.rules.process(TurnStart, player);
    };

  return { game, world, first, second, addCity, owners, turnStart };
};

describe('culture: borders', (): void => {
  it('should give a city its own tile and those beside it as it is founded', async (): Promise<void> => {
    const { world, first, addCity, owners } = await setUp(),
      tile = world.get(5, 5),
      city = addCity(tile, first);

    expect(owners.cityOf(tile)).to.equal(city);
    expect(owners.tilesOf(city)).to.have.length(
      1 + tile.getNeighbours().length
    );
    tile
      .getNeighbours()
      .forEach((neighbour) =>
        expect(owners.ownerOf(neighbour)).to.equal(first)
      );
  });

  it("should give a city its territory before a set's rules, registered first, give its citizen a tile", async (): Promise<void> => {
    const game = new Game(),
      seen: boolean[] = [];

    // As a set's `work-city-tile` rule is: registered before the add-on's, at the default priority.
    game.rules.register(
      new CityCreated(
        'culture-test:city/created/work',
        new Effect((city: City): void => {
          seen.push(
            game.workedTiles.tileCanBeWorkedBy(
              city.tile().getNeighbours()[0],
              city
            )
          );
        })
      )
    );
    register(game);

    const world = await new World(
        new PlainsGenerator(12, 12),
        game.rules,
        game.landMasses
      ).build(),
      city = new City(
        new Player(game.rules),
        world.get(5, 5),
        'City',
        game.rules,
        game.workedTiles
      );

    game.cities.register(city);

    expect(seen).to.deep.equal([true]);
  });

  it("should leave another player's tiles to them, and stop their cities working them", async (): Promise<void> => {
    const { game, world, first, second, addCity, owners } = await setUp(),
      mine = addCity(world.get(3, 5), first),
      theirs = addCity(world.get(5, 5), second),
      // Beside both: held by the first founded.
      between = world.get(4, 5);

    expect(owners.cityOf(between)).to.equal(mine);
    expect(game.workedTiles.tileCanBeWorkedBy(between, theirs)).to.equal(false);
    expect(game.workedTiles.tileCanBeWorkedBy(between, mine)).to.equal(true);
    // Unheld: nobody's to work, as in Civilization V.
    expect(
      game.workedTiles.tileCanBeWorkedBy(world.get(9, 9), theirs)
    ).to.equal(false);
  });

  it("should let a city work any tile its player holds, a sibling city's included, and no tile beyond", async (): Promise<void> => {
    const { game, world, first, addCity, owners } = await setUp(),
      city = addCity(world.get(3, 5), first),
      sibling = addCity(world.get(6, 5), first),
      // Held by the sibling, within this city's area.
      siblings = world.get(5, 5),
      // Within this city's area, held by nobody.
      unheld = world.get(3, 7);

    expect(owners.cityOf(siblings)).to.equal(sibling);
    expect(owners.ownerOf(unheld)).to.equal(null);
    expect(game.workedTiles.tileCanBeWorkedBy(world.get(4, 5), city)).to.equal(
      true
    );
    expect(game.workedTiles.tileCanBeWorkedBy(siblings, city)).to.equal(true);
    expect(game.workedTiles.tileCanBeWorkedBy(unheld, city)).to.equal(false);
  });

  it("should stop a city working a tile its player doesn't hold, as a save from before this rule may have, at the start of its turn", async (): Promise<void> => {
    const { game, world, first, addCity, owners, turnStart } = await setUp(),
      city = addCity(world.get(5, 5), first),
      unheld = world.get(5, 7);

    expect(owners.ownerOf(unheld)).to.equal(null);

    game.workedTiles.register(new WorkedTile(unheld, city));

    turnStart(first);

    expect(game.workedTiles.getByTile(unheld)).to.equal(null);
  });

  it("should refuse a city on a tile another player holds, and allow one on a player's own or nobody's (civ-clone/web-renderer#1973)", async (): Promise<void> => {
    const { game, world, first, second, addCity } = await setUp(),
      mayFound = (tile: Tile, player: Player): boolean =>
        game.rules
          .process(CanFoundCity, tile, player)
          .every((allowed: boolean): boolean => allowed);

    addCity(world.get(5, 5), first);

    expect(mayFound(world.get(5, 6), second)).to.equal(false);
    expect(mayFound(world.get(5, 6), first)).to.equal(true);
    expect(mayFound(world.get(5, 9), second)).to.equal(true);
  });

  it('should buy the next tile beside its borders once its culture covers it, one a turn', async (): Promise<void> => {
    const { game, world, first, addCity, owners, turnStart } = await setUp(),
      city = addCity(world.get(5, 5), first),
      held = owners.tilesOf(city).length,
      store = game.extension(cultureStores).forCity(city);

    store.add(tileCost(0) - 1);
    turnStart(first);

    expect(owners.tilesOf(city)).to.have.length(held);

    store.add(1 + tileCost(1) + tileCost(2));
    turnStart(first);

    expect(owners.tilesOf(city)).to.have.length(held + 1);
    expect(store.spentOn()).to.equal(1);
    expect(store.value()).to.equal(tileCost(1) + tileCost(2));

    const [bought] = owners.tilesOf(city).slice(-1);

    expect(world.get(5, 5).distanceFrom(bought)).to.equal(2);
    expect(
      owners
        .tilesOf(city)
        .slice(0, -1)
        .some((tile) => tile.isNeighbourOf(bought))
    ).to.equal(true);
    expect(canGrow(city, game)).to.equal(true);
  });

  it('should release what a destroyed city held', async (): Promise<void> => {
    const { world, first, addCity, owners } = await setUp(),
      city = addCity(world.get(5, 5), first);

    city.destroy();

    expect(owners.tilesOf(city)).to.eql([]);
    expect(owners.entries()).to.eql([]);
  });

  it("should move a city's tiles with it when it changes hands, and stop the old player's cities working them", async (): Promise<void> => {
    const { game, world, first, second, addCity, owners } = await setUp(),
      lost = addCity(world.get(3, 5), first),
      kept = addCity(world.get(6, 5), first),
      // Held by the city lost, worked by the one kept, as a player may.
      tile = world.get(4, 5);

    expect(owners.cityOf(tile)).to.equal(lost);

    game.workedTiles.register(new WorkedTile(tile, kept));

    const told: Tile[] = [];

    game.engine.on('territory:changed', (changed: Tile) => told.push(changed));

    lost.transfer(second);

    expect(owners.ownerOf(tile)).to.equal(second);
    expect(game.workedTiles.getByTile(tile)).to.equal(null);
    // Each is said to have changed, so that those who know it are told whose it is now.
    expect(told).to.include.members([...owners.tilesOf(lost)]);
  });

  it("should free a city's tiles from the old player's cities before a set's rules, registered first, give its new player's citizens tiles", async (): Promise<void> => {
    const game = new Game(),
      seen: boolean[] = [];

    // As a set's `reassign-workers` rule is: registered before the add-on's, at the default priority.
    game.rules.register(
      new Transferred(
        'culture-test:city/transferred/work',
        new Effect((city: City): void => {
          seen.push(game.workedTiles.getByTile(world.get(4, 5)) === null);
        })
      )
    );
    register(game);

    const world = await new World(
        new PlainsGenerator(12, 12),
        game.rules,
        game.landMasses
      ).build(),
      [first, second] = [new Player(game.rules), new Player(game.rules)],
      addCity = (tile: Tile): City => {
        const city = new City(
          first,
          tile,
          'City',
          game.rules,
          game.workedTiles
        );

        game.cities.register(city);

        return city;
      },
      lost = addCity(world.get(3, 5)),
      kept = addCity(world.get(6, 5));

    game.workedTiles.register(new WorkedTile(world.get(4, 5), kept));

    lost.transfer(second);

    expect(seen).to.deep.equal([true]);
  });
});

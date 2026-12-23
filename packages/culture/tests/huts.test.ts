import City from '@civ-clone/core-city/City';
import Discovered from '@civ-clone/core-goody-hut/Rules/Discovered';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import GoodyHutAction from '@civ-clone/core-goody-hut/Action';
import HutAction from '@civ-clone/core-goody-hut/Rules/Action';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import World from '@civ-clone/core-world/World';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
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

// A hut's outcome, as a set's would be: who it was for, and where.
class Treasure extends GoodyHutAction {}

// Who each outcome was for, and where, as plain marks: a failing deep comparison of players walks the whole game.
const marks = (
  given: { player: Player; tile: Tile }[],
  player: Player,
  tile: Tile
): boolean[] =>
  given.map((entry) => entry.player === player && entry.tile === tile);

const setUp = async () => {
  const game = new Game(),
    given: { player: Player; tile: Tile }[] = [];

  register(game);
  game.rules.register(
    new Tiles(
      'culture-test:city/tiles',
      new Effect((city: City): Tileset => city.tile().getSurroundingArea(2))
    ),
    // A set's huts: one outcome, recorded as it's performed; the set takes the hut away itself.
    new HutAction(
      new Effect(
        (goodyHut: GoodyHut, unit: Unit): GoodyHutAction =>
          new (class extends Treasure {
            perform(): void {
              given.push({ player: unit.player(), tile: unit.tile() });
            }
          })(goodyHut, unit)
      )
    ),
    new Discovered(
      new Effect((goodyHut: GoodyHut): void => {
        game.goodyHuts.unregister(goodyHut);
      })
    ),
    new Discovered(
      new Effect((goodyHut: GoodyHut, unit: Unit): void =>
        goodyHut.action(goodyHut.actions(unit)[0])
      )
    )
  );

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    first = new Player(game.rules),
    hutOn = (tile: Tile): GoodyHut => {
      const goodyHut = new GoodyHut(tile, game.rules);

      game.goodyHuts.register(goodyHut);

      return goodyHut;
    },
    addCity = (tile: Tile, owner: Player): City => {
      const city = new City(owner, tile, 'City', game.rules, game.workedTiles);

      game.cities.register(city);

      return city;
    },
    claimed: [GoodyHut, City, GoodyHutAction | null, Unit[]][] = [];

  game.engine.on('culture:hut-claimed', (...args) =>
    claimed.push(args as [GoodyHut, City, GoodyHutAction | null, Unit[]])
  );

  return { game, world, first, given, hutOn, addCity, claimed };
};

describe('culture: huts under borders', (): void => {
  it('should open a hut beside a city as it is founded, for its player', async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity, claimed } =
        await setUp(),
      tile = world.get(5, 6),
      goodyHut = hutOn(tile),
      city = addCity(world.get(5, 5), first);

    expect(marks(given, first, tile)).to.deep.equal([true]);
    expect(game.goodyHuts.getByTile(tile) === null).to.equal(true);
    expect(claimed).to.have.length(1);
    expect(claimed[0][0] === goodyHut).to.equal(true);
    expect(claimed[0][1] === city).to.equal(true);
    expect(claimed[0][2]).to.be.instanceOf(Treasure);
    // With no unit on it as it opened.
    expect(claimed[0][3]).to.deep.equal([]);
  });

  it('should leave a hut on the ring of tiles its player sees past the borders (web-renderer#2333)', async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity } = await setUp(),
      playerWorld = new PlayerWorld(first, world, game.rules),
      tile = world.get(5, 7);

    game.playerWorlds.register(playerWorld);
    hutOn(tile);
    addCity(world.get(5, 5), first);

    expect(playerWorld.includes(tile)).to.equal(true);
    expect(given.length).to.equal(0);
    expect(game.goodyHuts.getByTile(tile) === null).to.equal(false);
  });

  it('should open a hut its borders grow over, and leave one beyond them', async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity } = await setUp(),
      city = addCity(world.get(5, 5), first),
      store = game.extension(cultureStores).forCity(city),
      owners = game.extension(tileOwners),
      // Every tile two from the city has a hut: the first it buys is one of them.
      huts = world
        .entries()
        .filter((tile) => world.get(5, 5).distanceFrom(tile) === 2)
        .map((tile) => hutOn(tile));

    store.add(tileCost(0));
    game.rules.process(TurnStart, first);

    const [bought] = owners.tilesOf(city).slice(-1);

    expect(marks(given, first, bought)).to.deep.equal([true]);
    expect(game.goodyHuts.getByTile(bought) === null).to.equal(true);
    expect(game.goodyHuts.entries()).to.have.length(huts.length - 1);
  });

  it("should open a hut already standing in a player's borders at the start of their turn, as in a save from before", async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity } = await setUp(),
      tile = world.get(5, 6);

    addCity(world.get(5, 5), first);
    hutOn(tile);

    expect(given).to.have.length(0);

    game.rules.process(TurnStart, first);

    expect(marks(given, first, tile)).to.deep.equal([true]);
    expect(game.goodyHuts.getByTile(tile) === null).to.equal(true);
  });

  it("should leave a hut another player's unit stands on until the square is clear", async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity } = await setUp(),
      second = new Player(game.rules),
      tile = world.get(5, 6),
      unit = new (class extends Unit {})(null, second, tile, game.rules);

    game.units.register(unit);
    hutOn(tile);
    addCity(world.get(5, 5), first);

    expect(given).to.have.length(0);
    expect(game.goodyHuts.getByTile(tile) !== null).to.equal(true);

    game.units.unregister(unit);
    game.rules.process(TurnStart, first);

    expect(marks(given, first, tile)).to.deep.equal([true]);
  });

  it("should open a hut the player's own unit stands on, and say the unit was there (plugin-culture#16)", async (): Promise<void> => {
    const { game, world, first, given, hutOn, addCity, claimed } =
        await setUp(),
      tile = world.get(5, 6),
      unit = new (class extends Unit {})(null, first, tile, game.rules);

    game.units.register(unit);
    hutOn(tile);
    addCity(world.get(5, 5), first);

    expect(marks(given, first, tile)).to.deep.equal([true]);
    expect(claimed).to.have.length(1);
    expect(claimed[0][3]).to.have.length(1);
    expect(claimed[0][3][0] === unit).to.equal(true);
  });

  it("should scatter a hut a barbarian city's borders take in", async (): Promise<void> => {
    const { game, world, given, hutOn, addCity, claimed } = await setUp(),
      barbarians = new Player(game.rules),
      tile = world.get(5, 6);

    barbarians.setCivilization(new Barbarian());
    hutOn(tile);
    addCity(world.get(5, 5), barbarians);

    expect(given).to.have.length(0);
    expect(claimed).to.have.length(0);
    expect(game.goodyHuts.getByTile(tile) === null).to.equal(true);
  });
});

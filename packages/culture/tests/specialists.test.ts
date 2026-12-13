import BuyTile from '../PlayerActions/BuyTile';
import City from '@civ-clone/core-city/City';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import Grow from '@civ-clone/core-city-growth/Rules/Grow';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Specialist from '@civ-clone/core-city/Specialist';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import TileOwner from '@civ-clone/core-territory/TileOwner';
import TileReassigned from '@civ-clone/core-city/Rules/TileReassigned';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import WorkedTile from '@civ-clone/core-city/WorkedTile';
import World from '@civ-clone/core-world/World';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { expect } from 'chai';
import { forcedSpecialists } from '../lib/specialists';
import { goldPrice } from '../lib/purchases';
import { hydrate, registerClasses, save } from '@civ-clone/core-save-game';
import register from '../registerRules';
import { tileCost } from '../numbers';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}
class Testers extends Civilization {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

class Entertainer extends Specialist {}
class Scientist extends Specialist {}

// A set's own placing of a citizen, as Civ1's: on a tile of the city's it can work, if there is one, or else as an
//  Entertainer.
const place = (game: Game, city: City): void => {
  const [free] = city
    .tiles()
    .filter(
      (tile: Tile): boolean =>
        tile !== city.tile() &&
        game.workedTiles.getByTile(tile) === null &&
        game.workedTiles.tileCanBeWorkedBy(tile, city)
    );

  if (free !== undefined) {
    game.workedTiles.register(new WorkedTile(free, city));

    return;
  }

  game.specialists.register(new Entertainer(city));
};

// What a game needs to be saved and loaded, as a host gives it, and what a set gives a city: its tiles (its own and the
//  two rings round them), a tile for a citizen whose tile is taken, and one for a citizen born as it grows.
const setRules = (game: Game): void => {
  register(game);
  registerClasses(game);
  game.classes.register(
    Plains as never,
    TileOwner as never,
    Testers as never,
    Gold as never,
    Entertainer as never,
    Scientist as never
  );
  game.engine.registerPlugins({ '@civ-clone/culture': '0.0.0' });
  game.rules.register(
    new Tiles(
      'culture-test:city/tiles',
      new Effect((city: City): Tileset => city.tile().getSurroundingArea(2))
    ),
    new TileReassigned(
      'culture-test:city/tile-reassigned',
      new Effect((city: City): void => place(game, city))
    ),
    new Grow(
      'culture-test:city/grow',
      new Effect((cityGrowth: CityGrowth): void =>
        place(game, cityGrowth.city())
      )
    )
  );
  game.availableSpecialists.register(Entertainer, Scientist);
};

// A game with Culture and one city, seen whole by its player, that works every tile it holds.
const setUp = async () => {
  const game = new Game();

  setRules(game);

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    playerWorld = new PlayerWorld(player, world, game.rules),
    treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
    owners = game.extension(tileOwners);

  player.setCivilization(new Testers());
  game.players.register(player);
  game.playerWorlds.register(playerWorld);
  playerWorld.register(...world.entries());
  treasury.add(1000);
  game.playerTreasuries.register(treasury);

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

  // The city's borders take in a tile with culture, at its player's turn start.
  const grow = (): Tile => {
    const before = owners.tilesOf(city);

    game.extension(cultureStores).forCity(city).add(tileCost(0));
    game.rules.process(TurnStart, player);

    const [claimed] = owners
      .tilesOf(city)
      .filter((tile: Tile): boolean => !before.includes(tile));

    return claimed;
  };

  // A tile the city works stops being its player's, and its rules make the citizen an Entertainer, having no other.
  const loseTile = (): Specialist => {
    owners.release(world.get(5, 6));
    game.engine.emit('game:loaded');

    const [specialist] = game.specialists.getByCity(city);

    return specialist;
  };

  const cityGrowth = new CityGrowth(city, game.rules);

  return {
    game,
    world,
    player,
    city,
    owners,
    grow,
    loseTile,
    growCity: (): void => cityGrowth.grow(),
    offer: (): BuyTile | undefined =>
      player
        .actions()
        .find((action): action is BuyTile => action instanceof BuyTile),
  };
};

// `game` saved, and loaded into a new game with the same rules.
const reload = (game: Game): Game => {
  const loaded = new Game();

  setRules(loaded);
  hydrate(JSON.parse(JSON.stringify(save(game))), loaded);

  return loaded;
};

// The loaded game's city's borders take in a tile with culture, at its player's turn start.
const growLoaded = (loaded: Game): Tile => {
  const [city] = loaded.cities.entries(),
    owners = loaded.extension(tileOwners),
    before = owners.tilesOf(city!);

  loaded.extension(cultureStores).forCity(city!).add(tileCost(0));
  loaded.rules.process(TurnStart, city!.player());

  const [claimed] = owners
    .tilesOf(city!)
    .filter((tile: Tile): boolean => !before.includes(tile));

  return claimed;
};

// Entities are compared by identity, as plain marks: a failing deep comparison of them walks the whole game.
describe('culture: citizens back to work as borders grow', (): void => {
  it('should put a citizen made an Entertainer as its tile stopped being its player’s to work on a tile its borders take in', async (): Promise<void> => {
    const { game, city, grow, loseTile } = await setUp();

    expect(loseTile()).to.be.instanceOf(Entertainer);

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed)?.city() === city).to.equal(true);
    expect(game.specialists.getByCity(city)).to.have.length(0);
    expect(game.extension(forcedSpecialists).entries()).to.have.length(0);
  });

  it('should put a citizen born an Entertainer for want of a tile its borders cover to work on a tile they take in', async (): Promise<void> => {
    const { game, city, grow, growCity } = await setUp();

    growCity();

    expect(game.specialists.getByCity(city)).to.have.length(1);

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed)?.city() === city).to.equal(true);
    expect(game.specialists.getByCity(city)).to.have.length(0);
  });

  it('should leave an Entertainer a player made, even once growth has put a citizen on the tile it left', async (): Promise<void> => {
    const { game, city, world, grow, growCity } = await setUp(),
      freed = game.workedTiles.getByTile(world.get(5, 6))!,
      // The player makes a worker an Entertainer, to keep the city calm.
      entertainer = new Entertainer(city);

    game.workedTiles.unregister(freed);
    game.specialists.register(entertainer);

    // The city grows, and its new citizen works the tile the Entertainer left.
    growCity();

    expect(
      game.workedTiles.getByTile(world.get(5, 6))?.city() === city
    ).to.equal(true);

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed) === null).to.equal(true);
    expect(
      game.specialists
        .getByCity(city)
        .map((specialist) => specialist === entertainer)
    ).to.eql([true]);
  });

  it('should leave a specialist forced by Culture once its player has changed it', async (): Promise<void> => {
    const { game, city, grow, loseTile } = await setUp(),
      forced = loseTile(),
      // The player changes it to a Scientist and back: an Entertainer of their choosing.
      chosen = new Entertainer(city);

    game.specialists.unregister(forced);
    game.specialists.register(chosen);

    const claimed = grow();

    expect(game.workedTiles.getByTile(claimed) === null).to.equal(true);
    expect(
      game.specialists
        .getByCity(city)
        .map((specialist) => specialist === chosen)
    ).to.eql([true]);
    expect(game.extension(forcedSpecialists).entries()).to.have.length(0);
  });

  it('should put a citizen forced to be an Entertainer to work on a tile bought with gold', async (): Promise<void> => {
    const { game, world, city, loseTile, offer } = await setUp(),
      tile = world.get(5, 7);

    loseTile();

    expect(offer()!.buy(tile, goldPrice(game, city, tile))).to.equal(true);
    expect(game.workedTiles.getByTile(tile)?.city() === city).to.equal(true);
    expect(game.specialists.getByCity(city)).to.have.length(0);
  });

  it('should keep which specialists Culture forced through a save, and put them to work after it', async (): Promise<void> => {
    const { game, loseTile } = await setUp();

    loseTile();

    expect(
      JSON.stringify(save(game)).includes('"type":"ForcedSpecialists"')
    ).to.equal(true);

    const loaded = reload(game),
      [city] = loaded.cities.entries(),
      forced = loaded.extension(forcedSpecialists).getByCity(city!);

    expect(forced !== null && forced.city() === city).to.equal(true);
    expect(
      forced!
        .specialists()
        .map((specialist) =>
          loaded.specialists.getByCity(city!).includes(specialist)
        )
    ).to.eql([true]);

    const claimed = growLoaded(loaded);

    expect(loaded.workedTiles.getByTile(claimed)?.city() === city).to.equal(
      true
    );
    expect(loaded.specialists.getByCity(city!)).to.have.length(0);
  });

  it('should save none of the specialists Culture forced that are gone, and put none to work after loading', async (): Promise<void> => {
    const { game, loseTile } = await setUp(),
      forced = loseTile();

    // The city's rules take it away, as the city shrinks.
    game.specialists.unregister(forced);

    const saved = JSON.stringify(save(game));

    expect(saved.includes('"type":"ForcedSpecialists"')).to.equal(false);

    const loaded = reload(game),
      [loadedCity] = loaded.cities.entries();

    expect(loaded.extension(forcedSpecialists).entries()).to.have.length(0);

    const claimed = growLoaded(loaded);

    expect(loaded.workedTiles.getByTile(claimed) === null).to.equal(true);
    expect(loaded.specialists.getByCity(loadedCity!)).to.have.length(0);
  });

  it('should forget the specialists Culture forced in a city that is destroyed', async (): Promise<void> => {
    const { game, city, loseTile } = await setUp();

    loseTile();
    city.destroy();

    expect(game.extension(forcedSpecialists).entries()).to.have.length(0);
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
    expect(game.workedTiles.getByTile(outside) === null).to.equal(true);
  });

  it('should leave a hut its new territory takes in to open at its player’s turn start, not during the load', async (): Promise<void> => {
    const { game, world, player, city, owners } = await setUp(),
      goodyHut = new GoodyHut(world.get(5, 6), game.rules);

    owners.releaseCity(city);
    game.goodyHuts.register(goodyHut);

    game.engine.emit('game:loaded');

    expect(owners.cityOf(world.get(5, 6)) === city).to.equal(true);
    expect(game.goodyHuts.getByTile(world.get(5, 6)) === goodyHut).to.equal(
      true
    );

    game.rules.process(TurnStart, player);

    expect(game.goodyHuts.entries()).to.have.length(0);
  });

  it('should change nothing in a game saved with it all in place', async (): Promise<void> => {
    const { game, city, owners } = await setUp(),
      held = owners.tilesOf(city),
      worked = game.workedTiles.getByCity(city);

    game.engine.emit('game:loaded');

    expect(
      owners.tilesOf(city).every((tile, index) => tile === held[index])
    ).to.equal(true);
    expect(owners.tilesOf(city)).to.have.length(held.length);
    expect(
      game.workedTiles
        .getByCity(city)
        .every((workedTile, index) => workedTile === worked[index])
    ).to.equal(true);
    expect(game.workedTiles.getByCity(city)).to.have.length(worked.length);
    expect(game.specialists.getByCity(city)).to.have.length(0);
    expect(game.extension(forcedSpecialists).entries()).to.have.length(0);
  });
});

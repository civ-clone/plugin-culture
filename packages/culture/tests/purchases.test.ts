import BeforeTurn from '@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn';
import BuyTile from '../PlayerActions/BuyTile';
import BuyTileStrategy from '../Strategies/BuyTileStrategy';
import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Food from '@civ-clone/base-terrain-yield-food/Food';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { HilltopStatue } from '@civ-clone/base-wonder-culture/HilltopStatue';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Production from '@civ-clone/base-terrain-yield-production/Production';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import TileYield from '@civ-clone/core-world/Rules/Yield';
import World from '@civ-clone/core-world/World';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import {
  goldPrice,
  hasResource,
  seenPurchases,
  tilePurchases,
  tilesBought,
} from '../lib/purchases';
import { hydrate, registerClasses, save } from '@civ-clone/core-save-game';
import Civilization from '@civ-clone/core-civilization/Civilization';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Criterion from '@civ-clone/core-rule/Criterion';
import TileResource from '../Rules/TileResource';
import Watercourse from '@civ-clone/base-terrain-feature/lib/Watercourse';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import TileOwner from '@civ-clone/core-territory/TileOwner';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import purchaseLog, { logPurchases } from '../lib/purchaseLog';
import register from '../registerRules';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

class Plains extends Land {}
class Gems extends TerrainFeature {}
class Creek extends Watercourse {}
class Bonus extends TerrainFeature {}
class Testers extends Civilization {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

// What a game needs to be saved and loaded, as a host gives it: the classes, and what it was played with.
const saveable = (game: Game): void => {
  registerClasses(game);
  game.classes.register(
    Plains as never,
    TileOwner as never,
    Testers as never,
    Gold as never
  );
  game.engine.registerPlugins({ '@civ-clone/culture': '0.0.0' });
};

// The tiles a city can work: Civ1's fat cross, the tiles within two, but its corners.
const fatCross = (game: Game): void =>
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

// A world of plains, each 1 food and 1 shield, and `rich` 3 food more; a city at (5, 5) with `gold`, whose player
//  has seen the whole world.
const setUp = async (
  gold: number,
  rich: (tile: Tile) => boolean = () => false,
  seen: (tile: Tile) => boolean = () => true
) => {
  const game = new Game();

  register(game);
  saveable(game);
  fatCross(game);
  logPurchases(game);
  game.rules.register(
    new TileYield(
      'culture-test:tile/yield',
      new Effect((tile: Tile): YieldValue[] => [
        new Food(rich(tile) ? 4 : 1),
        new Production(1),
      ])
    )
  );

  const world = await new World(
      new PlainsGenerator(12, 12),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    playerWorld = new PlayerWorld(player, world, game.rules),
    treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
    city = new City(
      player,
      world.get(5, 5),
      'City',
      game.rules,
      game.workedTiles
    );

  player.setCivilization(new Testers());
  playerWorld.register(...world.entries().filter(seen));
  game.playerWorlds.register(playerWorld);
  game.players.register(player);
  treasury.add(gold);
  game.playerTreasuries.register(treasury);
  game.cities.register(city);

  const offer = (): BuyTile | undefined =>
    player
      .actions()
      .find((action): action is BuyTile => action instanceof BuyTile);

  return { game, world, player, playerWorld, treasury, city, offer };
};

describe('culture: buying tiles with gold', (): void => {
  it('should price a tile as Civilization V does: 50, 5 more for each bought, a third more for each tile further, rounded down to 5', async (): Promise<void> => {
    const { game, world, city, player } = await setUp(1000),
      owners = game.extension(tileOwners),
      near = world.get(5, 3);

    expect(goldPrice(game, city, near)).to.equal(50);

    // A tile held two away puts tiles three away beside the city's borders: one further than the nearest, 50 × 133%.
    owners.claim(near, city);
    expect(goldPrice(game, city, world.get(5, 2))).to.equal(65);
    expect(goldPrice(game, city, world.get(5, 7))).to.equal(50);

    game.extension(tilesBought).forPlayer(player).increment();
    expect(goldPrice(game, city, world.get(5, 7))).to.equal(55);
  });

  it('should buy a tile beside its borders, taking the price from its player, and refuse one it could not hold or afford', async (): Promise<void> => {
    const { game, world, city, treasury, player, offer } = await setUp(60),
      owners = game.extension(tileOwners),
      action = offer()!;

    expect(action).to.be.instanceOf(BuyTile);
    // Three away: not beside its borders.
    expect(action.buy(world.get(5, 2))).to.equal(false);
    // At a price it wasn't offered at.
    expect(action.buy(world.get(5, 7), 45)).to.equal(false);
    expect(action.buy(world.get(5, 7), 50)).to.equal(true);
    expect(owners.cityOf(world.get(5, 7))).to.equal(city);
    expect(treasury.value()).to.equal(10);
    expect(game.extension(tilesBought).countFor(player)).to.equal(1);
    expect(
      purchaseLog(game).map(({ cost, spent }) => [cost, spent])
    ).to.deep.equal([[50, 50]]);

    // Held already.
    expect(action.buy(world.get(5, 7))).to.equal(false);
    // Offered still, whatever it could buy, so a purchase asked for is refused by the rules, which say so.
    expect(offer()).to.be.instanceOf(BuyTile);
  });

  it('should show its player the tiles beside one it buys, at once', async (): Promise<void> => {
    // What founding the city shows: its borders and the ring round them.
    const { world, playerWorld, offer } = await setUp(
        60,
        undefined,
        (tile) => Math.abs(tile.x() - 5) <= 2 && Math.abs(tile.y() - 5) <= 2
      ),
      beside = [4, 5, 6].map((x) => world.get(x, 8));

    expect(beside.some((tile) => playerWorld.includes(tile))).to.equal(false);
    expect(offer()!.buy(world.get(5, 7), 50)).to.equal(true);
    expect(beside.every((tile) => playerWorld.includes(tile))).to.equal(true);
    expect(playerWorld.entries().length).to.equal(28);
  });

  it("should refuse a tile its player hasn't the gold for, at the price it was offered, and say so", async (): Promise<void> => {
    const { game, world, city, treasury, offer } = await setUp(40),
      told: unknown[][] = [];

    game.engine.on('culture:tile-not-bought', (...args: unknown[]) =>
      told.push(args)
    );

    expect(offer()!.buy(world.get(5, 7), 50)).to.equal(false);
    expect(treasury.value()).to.equal(40);
    expect(game.extension(tileOwners).cityOf(world.get(5, 7))).to.equal(null);
    expect(told.length).to.equal(1);
    expect(told[0]![0] === city && told[0]![1] === world.get(5, 7)).to.equal(
      true
    );
  });

  it('should take a resource off the price of a tile further away, as Civilization V does', async (): Promise<void> => {
    const { game, world, city } = await setUp(1000);

    game.extension(tileOwners).claim(world.get(5, 3), city);
    expect(goldPrice(game, city, world.get(5, 2))).to.equal(65);

    game.terrainFeatures.register(new Gems(world.get(5, 2).terrain()));

    // 100 + 33 - 100: below the base, so the base.
    expect(hasResource(game, world.get(5, 2))).to.equal(true);
    expect(goldPrice(game, city, world.get(5, 2))).to.equal(50);
  });

  it("should count neither a watercourse nor a feature a rule set's TileResource says isn't one as a resource", async (): Promise<void> => {
    const { game, world } = await setUp(1000),
      tile = world.get(5, 2);

    game.terrainFeatures.register(
      new Creek(tile.terrain()),
      new Bonus(tile.terrain())
    );

    expect(hasResource(game, tile)).to.equal(true);

    // As a rule set would say of Civ1's grassland Shield, part of the terrain there rather than a special.
    game.rules.register(
      new TileResource(
        new Criterion(
          (tile: Tile, feature: TerrainFeature) => feature instanceof Bonus
        ),
        new Effect((): boolean => false)
      )
    );

    expect(hasResource(game, tile)).to.equal(false);
  });

  it('should refuse to buy a tile its player has never seen, at any price', async (): Promise<void> => {
    const { game, world, treasury, offer } = await setUp(
      1000,
      () => false,
      (tile) => tile.x() !== 5 || tile.y() !== 7
    );

    expect(offer()!.buy(world.get(5, 7), 50)).to.equal(false);
    expect(offer()!.buy(world.get(5, 7))).to.equal(false);
    expect(treasury.value()).to.equal(1000);
  });

  it('should tell the page only the tiles its player has seen', async (): Promise<void> => {
    const { game, world, city } = await setUp(
      1000,
      () => false,
      (tile) => tile.x() !== 5 || tile.y() !== 7
    );

    const listed = (purchases: { tile: Tile }[]) =>
      purchases.some(({ tile }) => tile === world.get(5, 7));

    expect(listed(tilePurchases(game, city))).to.equal(true);
    expect(listed(seenPurchases(game, city))).to.equal(false);
  });

  it('should keep the tiles a player has bought through a save, so the next costs 55', async (): Promise<void> => {
    const { game, world, offer } = await setUp(1000);

    expect(offer()!.buy(world.get(5, 7), 50)).to.equal(true);

    const loaded = new Game();

    register(loaded);
    saveable(loaded);
    fatCross(loaded);
    hydrate(JSON.parse(JSON.stringify(save(game))), loaded);

    const [city] = loaded.cities.entries();

    expect(loaded.extension(tilesBought).countFor(city!.player())).to.equal(1);
    expect(goldPrice(loaded, city!, city!.tile().map().get(5, 3))).to.equal(55);
  });

  it("should not be cheaper for a Hilltop Statue, whose third off is culture's alone", async (): Promise<void> => {
    const { game, world, city } = await setUp(1000),
      before = goldPrice(game, city, world.get(5, 7));

    game.wonders.register(new HilltopStatue(city, game.rules));

    expect(goldPrice(game, city, world.get(5, 7))).to.equal(before);
  });

  it('should list what a city could buy, the best first', async (): Promise<void> => {
    const { game, world, city } = await setUp(
      1000,
      (tile) => tile === world.get(5, 7)
    );

    const [best] = tilePurchases(game, city);

    // Compared by parts: a tile's own comparison walks the world.
    expect(best!.tile === world.get(5, 7)).to.equal(true);
    expect(best!.cost).to.equal(50);
  });

  it('should have a computer player buy a rich tile when its gold is plentiful, and not when it is short', async (): Promise<void> => {
    const rich = (tile: Tile) => tile.x() === 5 && tile.y() === 7,
      { game, world, city, player, treasury } = await setUp(1000, rich),
      strategy = game.strategies
        .entries()
        .find((candidate) => candidate instanceof BuyTileStrategy)!;

    // As if the chance always came up.
    (game as { rng: () => number }).rng = Object.assign(() => 0, game.rng);

    treasury.set(90);
    strategy.attempt(new BeforeTurn(player, player));
    expect(game.extension(tileOwners).cityOf(world.get(5, 7))).to.equal(null);

    treasury.set(1000);
    strategy.attempt(new BeforeTurn(player, player));
    expect(game.extension(tileOwners).cityOf(world.get(5, 7))).to.equal(city);
    expect(treasury.value()).to.equal(950);
  });

  it('should have a computer player buy no tile worth less than AI_BUY_TILE_VALUE, however much gold it has', async (): Promise<void> => {
    const { game, player, treasury } = await setUp(1000),
      strategy = game.strategies
        .entries()
        .find((candidate) => candidate instanceof BuyTileStrategy)!;

    (game as { rng: () => number }).rng = Object.assign(() => 0, game.rng);

    // Plains, 2 a tile: none worth buying.
    strategy.attempt(new BeforeTurn(player, player));
    expect(treasury.value()).to.equal(1000);
  });

  it("should have a computer player buy no tile it couldn't work for its resource alone", async (): Promise<void> => {
    const { game, world, city, player, treasury } = await setUp(1000),
      strategy = game.strategies
        .entries()
        .find((candidate) => candidate instanceof BuyTileStrategy)!,
      gems = world.get(5, 2);

    (game as { rng: () => number }).rng = Object.assign(() => 0, game.rng);
    // A tile two away held, so the gems three away are beside the city's borders, past the tiles it could work.
    game.extension(tileOwners).claim(world.get(5, 3), city);
    game.terrainFeatures.register(new Gems(gems.terrain()));

    strategy.attempt(new BeforeTurn(player, player));
    expect(game.extension(tileOwners).cityOf(gems)).to.equal(null);
    expect(treasury.value()).to.equal(1000);
  });

  it('should have a computer player draw no random number where it could buy nothing', async (): Promise<void> => {
    const rich = (tile: Tile) => tile.x() === 5 && tile.y() === 7,
      { game, player, treasury } = await setUp(90, rich),
      strategy = game.strategies
        .entries()
        .find((candidate) => candidate instanceof BuyTileStrategy)!;
    let draws = 0;

    (game as { rng: () => number }).rng = Object.assign(() => {
      draws++;

      return 1;
    }, game.rng);

    // Short of gold, then with the gold but nothing worth buying (plains only once the rich tile is held).
    strategy.attempt(new BeforeTurn(player, player));
    expect(draws).to.equal(0);

    treasury.set(1000);
    strategy.attempt(new BeforeTurn(player, player));
    expect(draws).to.equal(1);
  });
});

import BeforeTurn from '@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn';
import BuyTile from '../PlayerActions/BuyTile';
import BuyTileStrategy from '../Strategies/BuyTile';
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
import { goldPrice, tilePurchases, tilesBought } from '../lib/purchases';
import purchaseLog from '../lib/purchaseLog';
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

// A world of plains, each 1 food and 1 shield, and `rich` 3 food more; a city at (5, 5) with `gold`.
const setUp = async (
  gold: number,
  rich: (tile: Tile) => boolean = () => false
) => {
  const game = new Game();

  register(game);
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
    treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
    city = new City(
      player,
      world.get(5, 5),
      'City',
      game.rules,
      game.workedTiles
    );

  treasury.add(gold);
  game.playerTreasuries.register(treasury);
  game.cities.register(city);

  const offer = (): BuyTile | undefined =>
    player
      .actions()
      .find((action): action is BuyTile => action instanceof BuyTile);

  return { game, world, player, treasury, city, offer };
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

    // Held already, and none it can afford now: no offer.
    expect(action.buy(world.get(5, 7))).to.equal(false);
    expect(offer()).to.equal(undefined);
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
});

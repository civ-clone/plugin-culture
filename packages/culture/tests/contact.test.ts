import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { Land } from '@civ-clone/core-terrain/Types';
import MakesContact from '@civ-clone/library-diplomacy/Rules/Unit/MakesContact';
import { hasMetHolder } from '../registerAdditionalData';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import Player from '@civ-clone/core-player/Player';
import PlayerTile from '@civ-clone/core-player-world/PlayerTile';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Tileset from '@civ-clone/core-world/Tileset';
import Unit from '@civ-clone/core-unit/Unit';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import register from '../registerRules';

class Plains extends Land {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

class Warrior extends Unit {}

describe('culture: contact at borders', (): void => {
  it("should have a unit in or beside another player's borders make contact with them, and no one else", async (): Promise<void> => {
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
      [ours, theirs] = [new Player(game.rules), new Player(game.rules)],
      // Who the rules have a unit of ours at `x`, `y` make contact with.
      contactAt = (x: number, y: number): Player[] =>
        game.rules
          .process(
            MakesContact,
            new Warrior(null, ours, world.get(x, y), game.rules)
          )
          .flat(),
      cityAt = (tile: Tile, player: Player): City => {
        const city = new City(
          player,
          tile,
          'City',
          game.rules,
          game.workedTiles
        );

        game.cities.register(city);

        return city;
      };

    cityAt(world.get(5, 5), theirs);
    cityAt(world.get(1, 1), ours);

    // Their borders are their city's tile and those beside it: (4..6, 4..6).
    expect(contactAt(5, 6).map((player) => player === theirs)).to.deep.equal([
      true,
    ]);
    // Beside them.
    expect(contactAt(5, 7).map((player) => player === theirs)).to.deep.equal([
      true,
    ]);
    // Further off, or in our own borders, no one.
    expect(contactAt(5, 8)).to.have.length(0);
    expect(contactAt(1, 2)).to.have.length(0);
  });

  it('should say whether a player has met who holds a tile they know, and have those tiles sent again as they meet', async (): Promise<void> => {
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
      [ours, theirs] = [new Player(game.rules), new Player(game.rules)],
      told: Tile[] = [],
      met = (x: number, y: number): boolean =>
        hasMetHolder(new PlayerTile(world.get(x, y), ours), game);

    (
      [
        [5, 5, theirs],
        [1, 1, ours],
      ] as [number, number, Player][]
    ).forEach(([x, y, player]) =>
      game.cities.register(
        new City(player, world.get(x, y), 'City', game.rules, game.workedTiles)
      )
    );

    // Theirs, our own, and no one's.
    expect([met(5, 6), met(1, 2), met(8, 8)]).to.eql([false, true, false]);

    game.engine.on('territory:changed', (tile: Tile) => told.push(tile));
    makeContact(game.interactions, ours, theirs, game.rules);

    expect([met(5, 6), met(1, 2), met(8, 8)]).to.eql([true, true, false]);
    expect(told).to.include(world.get(5, 6));
  });
});

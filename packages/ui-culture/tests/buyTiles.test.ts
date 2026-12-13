import './lib/renderer';
import { buyTileAction, cultureReach } from '../buyTiles';
import { asked } from './lib/ConfirmationWindow';
import { expect } from 'chai';
import i18next from 'i18next';

// A city of the player's, as the worker sends it with Culture's data, and the player's gold.
const city = (gold: number) =>
    ({
      id: 'City-1',
      player: {
        treasuries: [{ yield: { _: 'Gold' }, value: gold }],
        world: { tiles: [] },
      },
      culture: {
        stored: 0,
        cost: 15,
        canGrow: true,
        purchases: [{ x: 5, y: 7, cost: 50 }],
        reach: [
          { x: 5, y: 7 },
          { x: 5, y: 2 },
        ],
      },
    } as never),
  tile = (x: number, y: number) =>
    ({ x, y, terrain: { _: 'Plains' } } as never),
  sent: unknown[] = [],
  context = () => ({
    transport: { send: (...args: unknown[]) => sent.push(args) } as never,
  });

describe('ui-culture: buying a tile from the city screen', (): void => {
  before(async (): Promise<void> => {
    // Once for every test file: a second init would drop the translations the first loaded.
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  it("should show every tile the city could come to hold on its map, and nothing for a city that isn't the player's", (): void => {
    expect(cultureReach.tiles(city(0))).to.eql([
      { x: 5, y: 7 },
      { x: 5, y: 2 },
    ]);
    expect(cultureReach.tiles({ id: 'City-2' } as never)).to.eql([]);
  });

  it('should offer a tile the city could buy at its price, and buy it once the player says so', (): void => {
    const action = buyTileAction.action(tile(5, 7), city(120), context())!;

    // Its label for its tooltip and the keyboard, and its price marked on the tile with the gold's icon (the yield's
    //  mark, which the renderer draws as its icon, stood in for by its name in brackets).
    expect([action.label, action.mark, action.enabled]).to.eql([
      'Buy for 50 [Gold]gold',
      '[Gold]50',
      true,
    ]);
    expect(buyTileAction.action(tile(5, 2), city(120), context())).to.equal(
      null
    );

    asked.length = 0;
    sent.length = 0;
    action.run();

    expect(asked.map(({ title, body }) => [title, body])).to.eql([
      [
        'Buy a tile with [Gold]gold',
        'Buy the Plains tile at 5, 7 for 50 [Gold]gold? You have 120. The city holds it at once.',
      ],
    ]);
    expect(sent).to.eql([]);

    asked[0]!.ok();

    expect(sent).to.eql([
      ['action', { name: 'BuyTile', id: 'City-1', x: 5, y: 7, cost: 50 }],
    ]);
  });

  it("should say why a tile can't be bought when the player is short of gold", (): void => {
    const action = buyTileAction.action(tile(5, 7), city(30), context())!;

    expect([action.enabled, action.reason, action.mark]).to.eql([
      false,
      'you have 30 [Gold]gold',
      '[Gold]50',
    ]);
  });
});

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

  it("should say which of the city's own tiles it can't work, and why: held by a rival's city, or outside its borders", (): void => {
    // The city at 5,5, holding 5,6; 5,7 for sale; 6,5 held by Kish, a rival's; 5,4 held by Lagash, another of the
    //  player's cities, which it can work, though Kish held it when the player last saw Kish's borders; 4,5 held by
    //  no one.
    const ownTiles = [
        { id: 'Tile-55', x: 5, y: 5 },
        { id: 'Tile-56', x: 5, y: 6 },
        { id: 'Tile-57', x: 5, y: 7 },
        { id: 'Tile-65', x: 6, y: 5 },
        { id: 'Tile-54', x: 5, y: 4 },
        { id: 'Tile-45', x: 4, y: 5 },
      ],
      lagash = {
        id: 'City-3',
        name: 'Lagash',
        player: { id: 'Player-1' },
        territory: [{ x: 5, y: 4 }],
      },
      kish = {
        id: 'City-2',
        name: 'Kish',
        player: { id: 'Player-2' },
        territory: [
          { x: 7, y: 5 },
          { x: 6, y: 5 },
          { x: 5, y: 4 },
        ],
      },
      held = (tiles: { city: unknown }[]) => ({
        ...(city(0) as object),
        tile: ownTiles[0],
        tiles: ownTiles,
        territory: [
          { x: 5, y: 5 },
          { x: 5, y: 6 },
        ],
        player: {
          ...(city(0) as any).player,
          id: 'Player-1',
          world: { tiles },
        },
      }),
      ur = { x: 5, y: 5, city: { id: 'City-1', name: 'Ur', territory: [] } },
      expected = [
        // One it could buy is said too: it can't work it until it does.
        { x: 5, y: 7, reason: "outside the city's borders" },
        { x: 6, y: 5, reason: "held by Kish, a rival's city" },
        { x: 4, y: 5, reason: "outside the city's borders" },
      ];

    // Kish before Lagash on the map, and after it: the player's own city's borders win either way.
    expect(
      cultureReach.unusable!(
        held([
          ur,
          { x: 7, y: 5, city: kish },
          { x: 5, y: 3, city: lagash },
        ]) as never
      )
    ).to.eql(expected);
    expect(
      cultureReach.unusable!(
        held([
          ur,
          { x: 5, y: 3, city: lagash },
          { x: 7, y: 5, city: kish },
        ]) as never
      )
    ).to.eql(expected);

    // The player's own cities, where the player's list of them is sent, though none of them is on the map's tiles.
    const listed = held([ur, { x: 7, y: 5, city: kish }]) as any;

    listed.player.cities = [lagash];

    expect(cultureReach.unusable!(listed as never)).to.eql(expected);

    // A city whose borders aren't sent: none said.
    expect(
      cultureReach.unusable!({ ...listed, territory: undefined } as never)
    ).to.eql([]);
    expect(cultureReach.unusable!({ id: 'City-2' } as never)).to.eql([]);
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

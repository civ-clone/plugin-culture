import './lib/renderer';
import BuyTile from '@civ-clone/culture/PlayerActions/BuyTile';
import { contributed } from './lib/contributions';
import {
  ADDITIONAL_TILE_GOLD,
  BASE_TILE_GOLD,
  FIRST_TILE_CULTURE,
  MAXIMUM_DISTANCE,
} from '@civ-clone/culture/numbers';
import { expect } from 'chai';
import i18next from 'i18next';

// Culture's worker part, as web-renderer's worker loads it.
const handler = async () => {
  await import('../worker');

  const [, handle] = (
    contributed.get('@civ-clone/ui-culture').actionHandlers as [
      unknown,
      (...args: unknown[]) => Promise<boolean>
    ][]
  ).find(([Action]) => Action === BuyTile)!;

  return handle;
};

// A player's city offering to buy tiles, which buys one when `buys` says so, and what the page is sent.
const setUp = (buys: boolean) => {
  const tile = { x: 5, y: 7 },
    bought: unknown[][] = [],
    patched: unknown[][] = [],
    found = {
      city: () => ({
        tile: () => ({
          map: () => ({
            get: (x: number, y: number) =>
              x === tile.x && y === tile.y ? tile : null,
          }),
        }),
      }),
      buy: (...args: unknown[]) => {
        bought.push(args);

        return buys;
      },
    },
    ctx = {
      patches: {
        player: () => patched.push(['player']),
        tile: (patchedTile: unknown) => patched.push(['tile', patchedTile]),
        cities: () => patched.push(['cities']),
      },
    };

  return { tile, bought, patched, found, ctx };
};

describe("ui-culture: the worker's purchase of a tile", (): void => {
  it('should buy the tile the page names, at the price it was shown, and send what changed', async (): Promise<void> => {
    const handle = await handler(),
      { tile, bought, patched, found, ctx } = setUp(true);

    expect(
      await handle(
        ctx,
        { name: 'BuyTile', id: 'City-1', x: 5, y: 7, cost: 50 },
        found
      )
    ).to.equal(false);
    expect(bought.length).to.equal(1);
    expect(bought[0]![0] === tile && bought[0]![1] === 50).to.equal(true);
    expect(patched.map(([what]) => what)).to.eql(['player', 'tile', 'cities']);
    expect(patched[1]![1] === tile).to.equal(true);
  });

  it("should send the city's prices again when the tile isn't bought", async (): Promise<void> => {
    const handle = await handler(),
      { bought, patched, found, ctx } = setUp(false);

    await handle(
      ctx,
      { name: 'BuyTile', id: 'City-1', x: 5, y: 7, cost: 50 },
      found
    );

    expect(bought.length).to.equal(1);
    expect(patched).to.eql([['cities']]);
  });

  it('should buy nothing for a message without a tile or a price', async (): Promise<void> => {
    const handle = await handler(),
      { bought, patched, found, ctx } = setUp(true),
      warn = console.warn;

    console.warn = () => {};

    try {
      await handle(
        ctx,
        { name: 'BuyTile', id: 'City-1', x: '5', y: 7, cost: 50 },
        found
      );
      await handle(ctx, { name: 'BuyTile', id: 'City-1', x: 5, y: 7 }, found);
    } finally {
      console.warn = warn;
    }

    expect(bought.length).to.equal(0);
    expect(patched).to.eql([['cities'], ['cities']]);
  });
});

describe("ui-culture: the notice of a tile that wasn't bought", (): void => {
  before(async (): Promise<void> => {
    // Once for every test file: a second init would drop the translations the first loaded.
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  it('should tell only the player whose city it was', async (): Promise<void> => {
    await handler();

    const [, notice] = (
        contributed.get('@civ-clone/ui-culture').notifications as [
          string,
          (...args: unknown[]) => { key: string } | null
        ][]
      ).find(([event]) => event === 'culture:tile-not-bought')!,
      player = {},
      city = { player: () => player },
      view = (owner: unknown) => ({
        view: { owns: (candidate: unknown) => candidate === owner },
      });

    expect(notice(view(player), city)?.key).to.equal('Culture.tile-not-bought');
    // What it says, pointing to the city's map for the prices as they are now.
    expect(
      i18next.t('Culture.tile-not-bought.body', {
        ns: 'notification',
        city: 'Niani',
        interpolation: { escapeValue: false },
      })
    ).to.match(
      /^Niani couldn't buy that tile: .* The city's map has the prices as they are now\.$/
    );
    expect(
      i18next.t('Culture.tile-not-bought.title', { ns: 'notification' })
    ).to.equal('Tile not bought');
    expect(notice(view({}), city)).to.equal(null);
  });
});

describe("ui-culture: the notice of a hut a city's borders take in", (): void => {
  it("should tell the city's player, but not where their own unit stood on it and is told by the renderer's own notice", async (): Promise<void> => {
    await handler();

    class Gold {
      amount(): number {
        return 25;
      }
    }

    const [, notice] = (
        contributed.get('@civ-clone/ui-culture').notifications as [
          string,
          (...args: unknown[]) => { key: string } | null
        ][]
      ).find(([event]) => event === 'culture:hut-claimed')!,
      player = {},
      city = { player: () => player },
      goodyHut = { tile: () => ({}) },
      ctx = { view: { owns: (candidate: unknown) => candidate === player } },
      own = { player: () => player },
      rival = { player: () => ({}) };

    expect(notice(ctx, goodyHut, city, new Gold(), [])?.key).to.equal(
      'Culture.hut-claimed.Gold'
    );
    // From before the units on it were sent.
    expect(notice(ctx, goodyHut, city, new Gold())?.key).to.equal(
      'Culture.hut-claimed.Gold'
    );
    expect(notice(ctx, goodyHut, city, new Gold(), [rival])?.key).to.equal(
      'Culture.hut-claimed.Gold'
    );
    expect(notice(ctx, goodyHut, city, new Gold(), [own])).to.equal(null);
    // With nothing performed, the renderer says nothing, so this does.
    expect(notice(ctx, goodyHut, city, null, [own])?.key).to.equal(
      'Culture.hut-claimed.Nothing'
    );
  });
});

describe("ui-culture: Culture's Civilopedia page", (): void => {
  before(async (): Promise<void> => {
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  it("should say the add-on's numbers as they are, through the values its entry is given", async (): Promise<void> => {
    await handler();

    const [entry] = (
        contributed.get('@civ-clone/ui-culture').civilopedia as () => {
          values: Record<string, number>;
        }[]
      )(),
      text = i18next.t('Civilopedia.text.Culture', entry.values);

    expect(entry.values).to.eql({
      firstTile: FIRST_TILE_CULTURE,
      reach: MAXIMUM_DISTANCE,
      firstTileGold: BASE_TILE_GOLD,
      moreGold: ADDITIONAL_TILE_GOLD,
    });
    expect(text).not.to.include('{{');
    expect(text).to.include(`up to ${MAXIMUM_DISTANCE} tiles away`);
    expect(text).to.include(
      `: ${BASE_TILE_GOLD} for your first, ${ADDITIONAL_TILE_GOLD} more for each after it`
    );
    expect(text).to.include(`The first tile costs ${FIRST_TILE_CULTURE} `);
  });
});

describe("ui-culture: a rival city's territory", (): void => {
  it('should send each player only the tiles of it they have seen', async (): Promise<void> => {
    await handler();

    const { forViewer } = contributed.get('@civ-clone/ui-culture').foreign.City
        .territory as {
        forViewer: (
          value: unknown,
          viewer: { seen(x: number, y: number): boolean }
        ) => unknown;
      },
      territory = [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
      ],
      seeing =
        (...seen: number[]) =>
        (x: number) =>
          seen.includes(x);

    expect(forViewer(territory, { seen: seeing(1, 2) })).to.eql([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ]);
    expect(forViewer(territory, { seen: seeing(3) })).to.eql([{ x: 3, y: 1 }]);
    expect(forViewer(territory, { seen: seeing() })).to.eql([]);
    expect(forViewer(null, { seen: seeing(1) })).to.equal(null);
  });

  it('should send a tile again to those who know it as who holds it changes', async (): Promise<void> => {
    await handler();

    const [[event, tilesOf]] = contributed.get('@civ-clone/ui-culture')
        .tilesChangedBy as [
        string,
        (viewer: unknown, tile: unknown) => unknown
      ][],
      tile = {};

    expect(event).to.equal('territory:changed');
    expect(tilesOf({}, tile)).to.eql([tile]);
  });

  it('should say which tiles it holds, so a player who sees one is sent the city again', async (): Promise<void> => {
    await handler();

    const { onTile } = contributed.get('@civ-clone/ui-culture').foreign.City
        .territory as {
        onTile: (value: unknown, x: number, y: number) => boolean;
      },
      territory = [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
      ];

    expect(onTile(territory, 2, 1)).to.equal(true);
    expect(onTile(territory, 1, 2)).to.equal(false);
    expect(onTile(null, 1, 1)).to.equal(false);
  });
});

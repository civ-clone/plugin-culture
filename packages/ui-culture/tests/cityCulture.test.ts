import './lib/renderer';
import './lib/document';
import type { Element } from './lib/document';
import { cityCultureSection } from '../CityCulture';
import { expect } from 'chai';
import i18next from 'i18next';

// A city of the player's with two ocean tiles to buy, as the worker sends it with Culture's data.
const city = {
  id: 'City-1',
  player: {
    treasuries: [{ yield: { _: 'Gold' }, value: 120 }],
    world: {
      tiles: [
        { x: 5, y: 7, terrain: { _: 'Ocean' } },
        { x: 6, y: 7, terrain: { _: 'Ocean' } },
      ],
    },
  },
  territory: [],
  culture: {
    stored: 0,
    cost: 15,
    canGrow: true,
    purchases: [
      { x: 5, y: 7, cost: 50 },
      { x: 6, y: 7, cost: 55 },
    ],
    reach: [],
  },
} as never;

describe('ui-culture: the city section, where the city could buy a tile', (): void => {
  before(async (): Promise<void> => {
    // Once for every test file: a second init would drop the translations the first loaded.
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  const rendered = (shown: object, readOnly = false) =>
    cityCultureSection.render(
      shown as never,
      {
        readOnly,
        transport: {},
      } as never
    ) as unknown as Element;

  it('should list no tiles to buy, as the city map marks them', (): void => {
    expect(rendered(city).all('button')).to.eql([]);
    expect(rendered(city).all('ul')).to.eql([]);
  });

  it('should say choosing a tile marked on the map buys it, from the least one costs', (): void => {
    expect(
      rendered(city)
        .all('p')
        .map(({ textContent }) => textContent)
    ).to.eql([
      'Holds 0 tiles',
      'Next tile: 0 of 15 [Culture]culture',
      'Choose a tile marked with its price on the map to buy it, from 50 [Gold]gold.',
    ]);
    expect(rendered(city).all('p')[2]!.className).to.equal(
      'city-culture-buy-hint'
    );
  });

  it("should price from the tiles the map marks, not one the player doesn't know", (): void => {
    const unseen = {
      ...(city as object),
      player: {
        ...(city as any).player,
        world: {
          tiles: [
            { x: 4, y: 7, terrain: { _: 'Unknown' } },
            ...(city as any).player.world.tiles,
          ],
        },
      },
      culture: {
        ...(city as any).culture,
        purchases: [
          { x: 4, y: 7, cost: 20 },
          { x: 3, y: 7, cost: 30 },
          ...(city as any).culture.purchases,
        ],
      },
    };
    const nothingShown = {
      ...unseen,
      culture: {
        ...(unseen as any).culture,
        purchases: [
          { x: 4, y: 7, cost: 20 },
          { x: 3, y: 7, cost: 30 },
        ],
      },
    };

    expect(rendered(unseen).all('p')[2]!.textContent).to.equal(
      'Choose a tile marked with its price on the map to buy it, from 50 [Gold]gold.'
    );
    expect(rendered(nothingShown).all('p').length).to.equal(2);
  });

  it("should say how much gold the player has where it's less than any tile costs", (): void => {
    const poor = {
      ...(city as object),
      player: {
        ...(city as any).player,
        treasuries: [{ yield: { _: 'Gold' }, value: 30 }],
      },
    };

    expect(rendered(poor).all('p')[2]!.textContent).to.equal(
      'Choose a tile marked with its price on the map to buy it, from 50 [Gold]gold; you have 30.'
    );
  });

  it('should say nothing of buying where the city can buy nothing, or the screen only shows it', (): void => {
    const none = {
      ...(city as object),
      culture: { ...(city as any).culture, purchases: [] },
    };

    expect(rendered(none).all('p').length).to.equal(2);
    expect(rendered(city, true).all('p').length).to.equal(2);
  });
});

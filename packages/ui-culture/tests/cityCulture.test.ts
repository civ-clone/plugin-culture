import './lib/renderer';
import './lib/document';
import type { Element } from './lib/document';
import { cityCultureSection } from '../CityCulture';
import { expect } from 'chai';
import i18next from 'i18next';
import { pointed } from './lib/cityMapTiles';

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

describe("ui-culture: the city section's tiles to buy", (): void => {
  before(async (): Promise<void> => {
    // Once for every test file: a second init would drop the translations the first loaded.
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  const buttons = () =>
    (
      cityCultureSection.render(city, {
        readOnly: false,
        transport: {},
      } as never) as unknown as Element
    ).all('button');

  it('should name each tile by where it is, so two of one terrain can be told apart', (): void => {
    expect(
      buttons().map((button) =>
        button.children.map(({ textContent }) => textContent)
      )
    ).to.eql([
      ['Ocean tile at 5, 7 for 50 gold'],
      ['Ocean tile at 6, 7 for 55 gold'],
    ]);
  });

  it("should keep each button's words in one label, so the gold's icon stays beside them", (): void => {
    expect(
      buttons().map((button) => [
        button.children.length,
        button.children[0]?.className,
      ])
    ).to.eql([
      [1, 'btn-label'],
      [1, 'btn-label'],
    ]);
  });

  it('should point out the tile on the city map while the pointer or the keyboard is on its button', (): void => {
    const [, second] = buttons();

    pointed.length = 0;
    second!.fire('mouseenter');
    second!.fire('mouseleave');
    second!.fire('focus');
    second!.fire('blur');

    expect(pointed).to.eql([{ x: 6, y: 7 }, null, { x: 6, y: 7 }, null]);
  });
});

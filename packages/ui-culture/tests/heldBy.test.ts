import './lib/renderer';
import { expect } from 'chai';
import heldByRows from '../heldBy';
import i18next from 'i18next';

type City = { id: string; name: string; leader: string };

// The rows as page.ts registers them, the renderer's namers stood in for: they're web-renderer's, and tested there.
const rows = heldByRows<City>({
    player: (city) => `King ${city.leader}`,
    city: (city) => city.name,
  }),
  holding = (city: City | null) => (): City | null => city,
  rome: City = { id: '1', name: "Rome & Ostia's", leader: 'Caesar' };

describe('ui-culture: who holds a square, in its tooltip', (): void => {
  before(async (): Promise<void> => {
    // Once for every test file: a second init would drop the translations the first loaded.
    if (!i18next.isInitialized) {
      await i18next.init({ lng: 'en', defaultNS: 'default', ns: ['default'] });
    }
    await import('../translations/en');
  });

  it("should name the player and the city holding a square, names with & and ' unescaped", (): void => {
    expect(rows({ city: null }, 'p1', { holder: holding(rome) })).to.eql([
      ['Held by', "King Caesar (Rome & Ostia's)"],
    ]);
  });

  it('should say nothing over a square no one holds, nor over the holding city’s own', (): void => {
    expect(rows({ city: null }, 'p1', { holder: holding(null) })).to.eql([]);
    expect(rows({ city: { id: '1' } }, 'p1', { holder: holding(rome) })).to.eql(
      []
    );
    expect(
      rows({ city: { id: '2' } }, 'p1', { holder: holding(rome) })
    ).to.have.length(1);
  });
});

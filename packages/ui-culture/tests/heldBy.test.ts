import './lib/renderer';
import { expect } from 'chai';
import heldByRows from '../heldBy';
import i18next from 'i18next';

type Player = { id: string; leader: string };
type City = { id: string; name: string; player: Player };

// The rows as page.ts registers them, the renderer's namers stood in for: they're web-renderer's, and tested there.
const rows = heldByRows<City, Player>({
    player: ({ leader }) => `King ${leader}`,
    city: (city) => city.name,
  }),
  holding = (city: City | null) => (): City | null => city,
  caesar: Player = { id: 'p2', leader: 'Caesar' },
  rome: City = { id: '1', name: "Rome & Ostia's", player: caesar };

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

  it('should name only the player where the city holding it isn’t known, once met, and not the one looking', (): void => {
    const over = (holder: Player | null, holderMet: boolean = true) =>
      rows({ city: null, holder, holderMet }, 'p1', { holder: holding(null) });

    expect(over(caesar)).to.eql([['Held by', 'King Caesar']]);
    expect(over(caesar, false)).to.eql([
      ['Held by', "a civilization you haven't met"],
    ]);
    expect(over({ id: 'p1', leader: 'Elizabeth' })).to.eql([]);
    expect(over(null)).to.eql([]);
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

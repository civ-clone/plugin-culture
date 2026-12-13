import { expect } from 'chai';
import heldByRows from '../heldBy';
import i18next from 'i18next';

// The renderer's own strings these rows use, as web-renderer's protocol package has them, in short.
const setUp = async (): Promise<void> => {
  await i18next.init({
    lng: 'en',
    defaultNS: 'default',
    ns: ['default'],
    resources: {
      en: {
        default: {
          'Generic.city-name': '{{- name}}',
          'Generic.leader-name': 'Leader {{- leader}}',
          'Generic.unknown-civilization-start': 'An unknown civilization',
        },
      },
    },
  });
  await import('../translations/en');
};

const city = (id: string, name: string, leader: string | null) => ({
  id,
  name,
  originalPlayer: { civilization: { _: 'Romans' } },
  player: {
    civilization: { leader: leader === null ? null : { _: leader } },
  },
});

describe('ui-culture: who holds a square, in its tooltip', (): void => {
  before(setUp);

  it("should name the leader and the city holding a square, names with & and ' unescaped", (): void => {
    expect(heldByRows(city('1', "Rome & Ostia's", 'Caesar'), null)).to.eql([
      ['Held by', "Leader Caesar (Rome & Ostia's)"],
    ]);
  });

  it('should say nothing over a square no one holds, nor over the holding city’s own', (): void => {
    expect(heldByRows(null, null)).to.eql([]);
    expect(heldByRows(city('1', 'Rome', 'Caesar'), { id: '1' })).to.eql([]);
    expect(heldByRows(city('1', 'Rome', 'Caesar'), { id: '2' })).to.have.length(
      1
    );
  });

  it('should say an unknown civilization holds it when the page has no leader for its player', (): void => {
    expect(heldByRows(city('1', 'Rome', null), null)).to.eql([
      ['Held by', 'An unknown civilization (Rome)'],
    ]);
  });
});

import { TOptions, t } from 'i18next';

/** What the row reads of the city that holds a square, as the page has it (`City` in `@civ-clone/ui-protocol/types`). */
export type HeldBy = {
  id: string;
  name: string;
  originalPlayer: { civilization: { _: string } };
  player: { civilization?: { leader?: { _: string } | null } | null };
};

// The tooltip sets these as text, so i18next's HTML escaping would show a name with `&` or `'` in it escaped.
const text = (key: string, options: TOptions = {}): string =>
  t(key, { ...options, interpolation: { escapeValue: false } });

/**
 * The tooltip row over a square another city's borders take in (web-renderer#1992): "Held by: Caesar (Rome)", its
 *  player's leader as the talks name them, and the city as the map names it. None over a square no one holds, nor over
 *  the city's own, whose tooltip already names it.
 */
export const heldByRows = (
  city: HeldBy | null,
  tileCity: { id: string } | null
): [string, string][] => {
  if (city === null || tileCity?.id === city.id) {
    return [];
  }

  const leader = city.player.civilization?.leader?._;

  return [
    [
      text('SquareTooltip.held-by'),
      text('SquareTooltip.held-by-city', {
        leader:
          leader === undefined
            ? text('Generic.unknown-civilization-start')
            : text('Generic.leader-name', { leader, player: city.player }),
        city: text('Generic.city-name', {
          civilization: city.originalPlayer.civilization._,
          name: city.name,
        }),
      }),
    ],
  ];
};

export default heldByRows;

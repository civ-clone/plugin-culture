import { t } from 'i18next';

/** A square, and what the map can say of it, as `squareTooltipRows` gives them (`@civ-clone/ui-hud`). */
type HeldSquare = { city: { id: string } | null };
type HeldContext<City> = { holder(): City | null };

/** How the renderer names a city's player and the city: the talks' `playerName`, the map's `cityNameText`. */
export type Namers<City> = {
  player: (city: City) => string;
  city: (city: City) => string;
};

/**
 * The tooltip rows over a square another city's borders take in (web-renderer#1992), as `squareTooltipRows` asks for
 *  them: "Held by: King Caesar (Rome)", its player as the talks name them and the city as the map names it. None over
 *  a square no one holds, nor over the city's own, whose tooltip already names it. The map asks only about squares the
 *  player has seen.
 */
export const heldByRows =
  <City extends { id: string }>(name: Namers<City>) =>
  (
    tile: HeldSquare,
    playerId: string | null,
    context: HeldContext<City>
  ): [string, string][] => {
    const city = context.holder();

    if (city === null || tile.city?.id === city.id) {
      return [];
    }

    // Set as text, so i18next's HTML escaping would show a name with `&` or `'` in it escaped.
    return [
      [
        t('SquareTooltip.held-by'),
        t('SquareTooltip.held-by-city', {
          leader: name.player(city),
          city: name.city(city),
          interpolation: { escapeValue: false },
        }),
      ],
    ];
  };

export default heldByRows;

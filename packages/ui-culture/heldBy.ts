import { t } from 'i18next';

/** A square, and what the map can say of it, as `squareTooltipRows` gives them (`@civ-clone/ui-hud`). */
type HeldSquare<Player> = {
  city: { id: string } | null;
  holder?: Player | null;
  /** Whether the player looking has met `holder`: the add-on's own (`hasMetHolder`). */
  holderMet?: boolean;
};
type HeldContext<City> = { holder(): City | null };

/** How the renderer names a player and a city: the talks' `playerName`, the map's `cityNameText`. */
export type Namers<City, Player> = {
  player: (player: Player) => string;
  city: (city: City) => string;
};

/**
 * The tooltip rows over a square another city's borders take in (web-renderer#1992), as `squareTooltipRows` asks for
 *  them: "Held by: King Caesar (Rome)", its player as the talks name them and the city as the map names it, or only
 *  the player for a rival's city the player looking hasn't found, and not even them until they've met. None over a square
 *  no one holds, nor over the city's own, whose tooltip already names it. The map asks only about squares the player has
 *  seen.
 */
export const heldByRows =
  <City extends { id: string; player: Player }, Player extends { id: string }>(
    name: Namers<City, Player>
  ) =>
  (
    tile: HeldSquare<Player>,
    playerId: string | null,
    context: HeldContext<City>
  ): [string, string][] => {
    const city = context.holder();

    if (city === null) {
      return tile.holder && tile.holder.id !== playerId
        ? [
            [
              t('SquareTooltip.held-by'),
              tile.holderMet
                ? name.player(tile.holder)
                : t('SquareTooltip.held-by-unmet'),
            ],
          ]
        : [];
    }

    if (tile.city?.id === city.id) {
      return [];
    }

    // Set as text, so i18next's HTML escaping would show a name with `&` or `'` in it escaped.
    return [
      [
        t('SquareTooltip.held-by'),
        t('SquareTooltip.held-by-city', {
          leader: name.player(city.player),
          city: name.city(city),
          interpolation: { escapeValue: false },
        }),
      ],
    ];
  };

export default heldByRows;

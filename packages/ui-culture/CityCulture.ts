import { CitySection } from '@civ-clone/ui-city/components/lib/citySections';
import { goldOf, shownPurchasesOf } from './buyTiles';
import { t } from 'i18next';

// As `@civ-clone/culture` sends it with each of the player's cities (`culture`).
type CityCulture = {
  stored: number;
  cost: number;
  canGrow: boolean;
};

const cultureOf = (city: object): CityCulture | null => {
  const culture = (city as { culture?: unknown }).culture;

  return typeof culture === 'object' &&
    culture !== null &&
    typeof (culture as CityCulture).stored === 'number' &&
    typeof (culture as CityCulture).cost === 'number'
    ? (culture as CityCulture)
    : null;
};

/**
 * The city screen's Culture section: how many tiles the city holds, and how much of its next tile's culture it has
 *  gathered, or that it has no tile left to grow into; then, where it could buy a tile with gold, that choosing one
 *  marked with its price on the city's map buys it (civ-clone/web-renderer#1976), and the least one costs.
 */
export const cityCultureSection: CitySection = {
  column: 'yields',
  order: 72,
  title: () => t('City.culture.title'),
  render: (city, context) => {
    const culture = cultureOf(city);

    // Nothing sent: a game without Culture.
    if (culture === null) {
      return null;
    }

    const section = document.createElement('div'),
      held = document.createElement('p'),
      next = document.createElement('p'),
      territory = (city as { territory?: unknown }).territory;

    section.className = 'city-culture';
    held.textContent = t('City.culture.tiles', {
      count: Array.isArray(territory) ? territory.length : 0,
    });
    next.textContent =
      culture.canGrow === false
        ? t('City.culture.noTile')
        : t('City.culture.nextTile', {
            stored: culture.stored,
            cost: culture.cost,
          });

    section.append(held, next);

    // Where the city could buy a tile: that choosing one marked on the map buys it, and the least one marked costs.
    //  Only where the player can: a screen that only shows the city has no buttons on its map.
    const purchases = shownPurchasesOf(city);

    if (purchases.length > 0 && !context.readOnly) {
      const hint = document.createElement('p'),
        cost = Math.min(...purchases.map(({ cost }) => cost)),
        gold = goldOf(city);

      hint.className = 'city-culture-buy-hint';
      // Short of gold for any: how much the player has, as the tiles' tooltips say.
      hint.textContent =
        gold < cost
          ? t('City.culture.buyHintShort', { cost, gold })
          : t('City.culture.buyHint', { cost });
      section.append(hint);
    }

    return section;
  },
};

export default cityCultureSection;

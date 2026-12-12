import { CitySection } from '@civ-clone/ui-city/components/lib/citySections';
import { t } from 'i18next';

// As `@civ-clone/culture` sends it with each of the player's cities (`culture`).
type CityCulture = {
  stored: number;
  cost: number;
  next: { x: number; y: number } | null;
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
 *  gathered, or that it has no tile left to grow into.
 */
export const cityCultureSection: CitySection = {
  column: 'yields',
  order: 72,
  title: () => t('City.culture.title'),
  render: (city) => {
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
      culture.next === null
        ? t('City.culture.noTile')
        : t('City.culture.nextTile', {
            stored: culture.stored,
            cost: culture.cost,
          });

    section.append(held, next);

    return section;
  },
};

export default cityCultureSection;

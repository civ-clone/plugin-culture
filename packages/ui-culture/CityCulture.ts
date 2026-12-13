import { CitySection } from '@civ-clone/ui-city/components/lib/citySections';
import { confirmPurchase, goldOf, purchasesOf, tileName } from './buyTiles';
import { highlightCityTile } from '@civ-clone/ui-city/components/lib/cityMapTiles';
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
 *  gathered, or that it has no tile left to grow into; then the tiles it could buy with gold, the best first, each a
 *  button that asks and buys it (civ-clone/web-renderer#1976), as a click on it on the map does.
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

    const purchases = purchasesOf(city);

    if (purchases.length > 0) {
      const heading = document.createElement('p'),
        list = document.createElement('ul'),
        gold = goldOf(city),
        tiles = new Map(
          (city.player.world.tiles ?? []).map((tile) => [
            `${tile.x},${tile.y}`,
            tile,
          ])
        );

      heading.textContent = t('City.culture.toBuy');
      list.className = 'city-culture-buy';

      purchases.forEach((purchase) => {
        const item = document.createElement('li'),
          tile = tiles.get(`${purchase.x},${purchase.y}`),
          name = tile === undefined ? '' : tileName(tile),
          words = t('City.culture.toBuyItem', {
            tile: name,
            cost: purchase.cost,
            interpolation: { escapeValue: false },
          });

        if (context.readOnly) {
          item.textContent = words;
        } else {
          const buy = document.createElement('button'),
            // The words as one item of the button's, so the gold's icon the page draws in them stays beside the word,
            //  as the system's buttons keep theirs (web-renderer#1996).
            label = document.createElement('span'),
            // The tile on the city's map, pointed out while the pointer or the keyboard is on its button.
            point = (on: boolean) => () =>
              highlightCityTile(on ? { x: purchase.x, y: purchase.y } : null);

          buy.type = 'button';
          buy.className = 'btn-secondary';
          label.className = 'btn-label';
          label.textContent = words;
          buy.append(label);
          buy.addEventListener('mouseenter', point(true));
          buy.addEventListener('focus', point(true));
          buy.addEventListener('mouseleave', point(false));
          buy.addEventListener('blur', point(false));
          buy.disabled = gold < purchase.cost;
          buy.addEventListener('click', () =>
            confirmPurchase(city, purchase, context, name)
          );
          item.append(buy);
        }

        list.append(item);
      });

      section.append(heading, list);
    }

    return section;
  },
};

export default cityCultureSection;

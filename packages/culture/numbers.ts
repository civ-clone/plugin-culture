// The add-on's numbers, each from Civilization V's (its `Defines` and buildings) unless said otherwise, at the scale of
//  the sets' own shields: a Civ1 Temple costs 40.

/** The culture a city's first tile bought by culture costs: `CULTURE_COST_FIRST_PLOT`. */
export const FIRST_TILE_CULTURE = 15;

/** Each later tile costs more, as `CULTURE_COST_LATER_PLOT_MULTIPLIER` and `_EXPONENT` have it. */
export const LATER_TILE_MULTIPLIER = 10;
export const LATER_TILE_EXPONENT = 1.1;

/**
 * How far from its city a tile can be for the city to come to hold it. Civilization V's is 5
 *  (`MAXIMUM_ACQUIRE_PLOT_DISTANCE`); here it's the sets' work area, 2, and one ring beyond it, so a border shows
 *  where the city's land ends.
 */
export const MAXIMUM_DISTANCE = 3;

/*
 * How a city chooses its next tile isn't Civilization V's plot influence (`PLOT_INFLUENCE_*`), which weighs distance
 *  first, so a city took plains towards its neighbours before a richer ocean tile: a deliberate departure, as I asked
 *  for. It takes the tile worth most to it (`BorderTileValue`: the yield it would get from working it, nothing for a
 *  tile it couldn't work, and whatever a rule set adds), then land before water, then the nearer, then by where it is (`byValue` in `lib/borders.ts`).
 */

/** The Monument: a city's first culture of its own. Civilization V's costs 40 and gives 2. */
export const MONUMENT_COST = 30;
export const MONUMENT_CULTURE = 2;
/** A computer player builds one in a city from this size, as it builds the city's other first buildings. */
export const MONUMENT_FROM_SIZE = 2;
export const MONUMENT_PRIORITY = 0.5;

/** What the sets' own buildings give, as Civilization V's Palace, Temple and Cathedral do (gods and kings). */
export const PALACE_CULTURE = 1;
export const TEMPLE_CULTURE = 1;
export const CATHEDRAL_CULTURE = 1;
/** And each Wonder: Civilization V's ancient and classical ones give 1. */
export const WONDER_CULTURE = 1;

/**
 * More of the sets' own buildings (plugin-culture#11): the Colosseum gives 1, as Civilization V's Amphitheater does. Civ5
 *  gives the Library, the University and the Courthouse none; here each gives 1, the harness's judgement.
 */
export const COLOSSEUM_CULTURE = 1;
export const LIBRARY_CULTURE = 1;
export const UNIVERSITY_CULTURE = 1;
export const COURTHOUSE_CULTURE = 1;

/**
 * The Wonders of culture (plugin-culture#11), one an era: Civilization V's cost × ¾, as the Monument's is, rounded to
 *  tens, and its culture, with 2 for each of its Great Work slots, counted as filled, as the sets have no Great Works.
 *  None gets `WONDER_CULTURE` as well.
 *  - The Marble Temple, Civ5's Parthenon: 250, 4 and an art slot.
 *  - The Grand Gallery, the Uffizi: 625, 2 and three art slots.
 *  - The Grand Museum, the Louvre: 750, 2 and four art slots.
 *  - The Hilltop Statue, Cristo Redentor: 1,250 and 5; and as vanilla's cuts policies' cost by a third, its player's
 *    tiles bought with culture cost a third less.
 */
export const MARBLE_TEMPLE_COST = 190;
export const MARBLE_TEMPLE_CULTURE = 6;
export const GRAND_GALLERY_COST = 470;
export const GRAND_GALLERY_CULTURE = 8;
export const GRAND_MUSEUM_COST = 560;
export const GRAND_MUSEUM_CULTURE = 10;
export const HILLTOP_STATUE_COST = 940;
export const HILLTOP_STATUE_CULTURE = 5;
/** What the Hilltop Statue leaves of a tile's cost to its player. */
export const HILLTOP_STATUE_TILE_COST = 2 / 3;

/** The culture the next tile costs a city that has bought `bought` tiles by culture. */
export const tileCost = (bought: number): number =>
  Math.floor(
    FIRST_TILE_CULTURE +
      Math.pow(LATER_TILE_MULTIPLIER * bought, LATER_TILE_EXPONENT)
  );

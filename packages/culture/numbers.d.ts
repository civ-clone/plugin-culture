/** The culture a city's first tile bought by culture costs: `CULTURE_COST_FIRST_PLOT`. */
export declare const FIRST_TILE_CULTURE = 15;
/** Each later tile costs more, as `CULTURE_COST_LATER_PLOT_MULTIPLIER` and `_EXPONENT` have it. */
export declare const LATER_TILE_MULTIPLIER = 10;
export declare const LATER_TILE_EXPONENT = 1.1;
/**
 * How far from its city a tile can be for the city to come to hold it. Civilization V's is 5
 *  (`MAXIMUM_ACQUIRE_PLOT_DISTANCE`); here it's the sets' work area, 2, and one ring beyond it, so a border shows
 *  where the city's land ends.
 */
export declare const MAXIMUM_DISTANCE = 3;
/**
 * How a city chooses its next tile, the cheapest first, as `PLOT_INFLUENCE_*` have it: further away costs more, water
 *  more, and each of the tile's yields to the city's player less. A tile the city can work costs less than one beyond.
 */
export declare const INFLUENCE_DISTANCE = 100;
export declare const INFLUENCE_WATER = 25;
export declare const INFLUENCE_YIELD = -10;
export declare const INFLUENCE_WORKABLE = -50;
/** The Monument: a city's first culture of its own. Civilization V's costs 40 and gives 2. */
export declare const MONUMENT_COST = 30;
export declare const MONUMENT_CULTURE = 2;
/** A computer player builds one in a city from this size, as it builds the city's other first buildings. */
export declare const MONUMENT_FROM_SIZE = 2;
export declare const MONUMENT_PRIORITY = 0.5;
/** What the sets' own buildings give, as Civilization V's Palace, Temple and Cathedral do (gods and kings). */
export declare const PALACE_CULTURE = 1;
export declare const TEMPLE_CULTURE = 1;
export declare const CATHEDRAL_CULTURE = 1;
/** And each Wonder: Civilization V's ancient and classical ones give 1. */
export declare const WONDER_CULTURE = 1;
/** The culture the next tile costs a city that has bought `bought` tiles by culture. */
export declare const tileCost: (bought: number) => number;

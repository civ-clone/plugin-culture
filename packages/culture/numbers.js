"use strict";
// The add-on's numbers, each from Civilization V's (its `Defines` and buildings) unless said otherwise, at the scale of
//  the sets' own shields: a Civ1 Temple costs 40.
Object.defineProperty(exports, "__esModule", { value: true });
exports.tileCost = exports.WONDER_CULTURE = exports.CATHEDRAL_CULTURE = exports.TEMPLE_CULTURE = exports.PALACE_CULTURE = exports.MONUMENT_PRIORITY = exports.MONUMENT_FROM_SIZE = exports.MONUMENT_CULTURE = exports.MONUMENT_COST = exports.INFLUENCE_WORKABLE = exports.INFLUENCE_YIELD = exports.INFLUENCE_WATER = exports.INFLUENCE_DISTANCE = exports.MAXIMUM_DISTANCE = exports.LATER_TILE_EXPONENT = exports.LATER_TILE_MULTIPLIER = exports.FIRST_TILE_CULTURE = void 0;
/** The culture a city's first tile bought by culture costs: `CULTURE_COST_FIRST_PLOT`. */
exports.FIRST_TILE_CULTURE = 15;
/** Each later tile costs more, as `CULTURE_COST_LATER_PLOT_MULTIPLIER` and `_EXPONENT` have it. */
exports.LATER_TILE_MULTIPLIER = 10;
exports.LATER_TILE_EXPONENT = 1.1;
/**
 * How far from its city a tile can be for the city to come to hold it. Civilization V's is 5
 *  (`MAXIMUM_ACQUIRE_PLOT_DISTANCE`); here it's the sets' work area, 2, and one ring beyond it, so a border shows
 *  where the city's land ends.
 */
exports.MAXIMUM_DISTANCE = 3;
/**
 * How a city chooses its next tile, the cheapest first, as `PLOT_INFLUENCE_*` have it: further away costs more, water
 *  more, and each of the tile's yields to the city's player less. A tile the city can work costs less than one beyond.
 */
exports.INFLUENCE_DISTANCE = 100;
exports.INFLUENCE_WATER = 25;
exports.INFLUENCE_YIELD = -10;
exports.INFLUENCE_WORKABLE = -50;
/** The Monument: a city's first culture of its own. Civilization V's costs 40 and gives 2. */
exports.MONUMENT_COST = 30;
exports.MONUMENT_CULTURE = 2;
/** A computer player builds one in a city from this size, as it builds the city's other first buildings. */
exports.MONUMENT_FROM_SIZE = 2;
exports.MONUMENT_PRIORITY = 0.5;
/** What the sets' own buildings give, as Civilization V's Palace, Temple and Cathedral do (gods and kings). */
exports.PALACE_CULTURE = 1;
exports.TEMPLE_CULTURE = 1;
exports.CATHEDRAL_CULTURE = 1;
/** And each Wonder: Civilization V's ancient and classical ones give 1. */
exports.WONDER_CULTURE = 1;
/** The culture the next tile costs a city that has bought `bought` tiles by culture. */
const tileCost = (bought) => Math.floor(exports.FIRST_TILE_CULTURE +
    Math.pow(exports.LATER_TILE_MULTIPLIER * bought, exports.LATER_TILE_EXPONENT));
exports.tileCost = tileCost;
//# sourceMappingURL=numbers.js.map
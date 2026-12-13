"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TEMPLE_CHANTS_WEIGHT = exports.ANCESTOR_TALES_WEIGHT_WITHOUT_SHRINE = exports.ANCESTOR_TALES_WEIGHT = exports.HOLY_CITY_CULTURE = exports.TEMPLE_CHANTS_CULTURE = exports.ANCESTOR_TALES_CULTURE = void 0;
/** The culture each of a player's Shrines makes with the Ancestor Tales pantheon: Civilization V's 1 (Ancestor Worship). */
exports.ANCESTOR_TALES_CULTURE = 1;
/** The culture a Temple makes in a city following a religion that holds Temple Chants: Civilization V's 2 (Choral Music). */
exports.TEMPLE_CHANTS_CULTURE = 2;
/** The culture a religion's holy city makes, whoever holds it. */
exports.HOLY_CITY_CULTURE = 1;
/**
 * How much a computer player wants each belief, beside Religion's own (its BELIEF_WEIGHT is 1, Devotion's 2): a little
 *  more than most, as culture grows a city's borders; Ancestor Tales only once the player has a Shrine, and less than
 *  most before then, as pantheon beliefs are one player's each.
 */
exports.ANCESTOR_TALES_WEIGHT = 1.25;
exports.ANCESTOR_TALES_WEIGHT_WITHOUT_SHRINE = 0.75;
exports.TEMPLE_CHANTS_WEIGHT = 1.5;
//# sourceMappingURL=numbers.js.map
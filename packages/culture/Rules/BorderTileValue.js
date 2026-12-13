"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BorderTileValue = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * What a tile is worth to a city, as it chooses which to hold next and which to buy: every rule's value, summed. The
 *  add-on's own is the yield the city would get from working the tile (`City#tileYields`). A rule set adds what else a
 *  tile would bring its civilization in the same units, as a luxury's happiness or a strategic resource's units, and
 *  the order the city chooses in follows, with no change to how it chooses.
 */
class BorderTileValue extends Rule_1.default {
}
exports.BorderTileValue = BorderTileValue;
exports.default = BorderTileValue;
//# sourceMappingURL=BorderTileValue.js.map
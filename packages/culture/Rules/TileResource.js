"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TileResource = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * Whether a feature on a tile counts as a resource where a tile's gold price asks (`hasResource`): one any rule says
 *  `false` for doesn't. With none, every feature but a watercourse does (`isResource`), Civ1's grassland Shield
 *  included, which a rule set that has it as part of the terrain rather than a special says `false` for.
 */
class TileResource extends Rule_1.default {
}
exports.TileResource = TileResource;
exports.default = TileResource;
//# sourceMappingURL=TileResource.js.map
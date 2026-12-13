"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nextTileCost = exports.hasHilltopStatue = void 0;
const numbers_1 = require("../numbers");
const HilltopStatue_1 = require("@civ-clone/base-wonder-culture/HilltopStatue");
const CultureStore_1 = require("@civ-clone/base-yield-culture/CultureStore");
/** Whether `city`'s player has a Hilltop Statue standing in any of its cities. */
const hasHilltopStatue = (game, city) => game.wonders
    .entries()
    .some((wonder) => wonder instanceof HilltopStatue_1.HilltopStatue &&
    !wonder.city().destroyed() &&
    wonder.city().player() === city.player());
exports.hasHilltopStatue = hasHilltopStatue;
/** The culture `city`'s next tile costs: `tileCost`, a third less with a Hilltop Statue (plugin-culture#11). */
const nextTileCost = (game, city) => {
    var _a, _b;
    const cost = (0, numbers_1.tileCost)((_b = (_a = game.extension(CultureStore_1.cultureStores).getByCity(city)) === null || _a === void 0 ? void 0 : _a.spentOn()) !== null && _b !== void 0 ? _b : 0);
    return (0, exports.hasHilltopStatue)(game, city)
        ? Math.floor(cost * numbers_1.HILLTOP_STATUE_TILE_COST)
        : cost;
};
exports.nextTileCost = nextTileCost;
//# sourceMappingURL=cost.js.map
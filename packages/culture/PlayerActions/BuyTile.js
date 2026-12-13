"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuyTile = void 0;
const PlayerAction_1 = __importDefault(require("@civ-clone/core-player/PlayerAction"));
/**
 * A standing offer to buy a tile beside a city's borders with the player's gold, which the player takes when they
 *  choose (`buy`), as in Civilization V. What buying costs and does is the add-on's, handed in as `buy`. Its value is
 *  the city, which a client already holds; the tiles it could buy, and their prices, are the city's own data.
 */
class BuyTile extends PlayerAction_1.default {
    constructor(player, city, buy) {
        super(player, city);
        this._buy = buy;
    }
    /** Buys `tile`, at `cost` if that's given (what the player was shown): whether it was bought. */
    buy(tile, cost = null) {
        return this._buy(this.value(), tile, cost);
    }
    city() {
        return this.value();
    }
}
exports.BuyTile = BuyTile;
BuyTile.transient = ['_buy'];
exports.default = BuyTile;
//# sourceMappingURL=BuyTile.js.map
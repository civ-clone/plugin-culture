"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuyTileStrategy = void 0;
const numbers_1 = require("../numbers");
const purchases_1 = require("../lib/purchases");
const BeforeTurn_1 = __importDefault(require("@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn"));
const Strategy_1 = __importDefault(require("@civ-clone/core-strategy/Strategy"));
const borders_1 = require("../lib/borders");
/**
 * A computer player buys a tile now and then, before its turn: at most one a turn, in one of its cities chosen by
 *  chance (`AI_BUY_TILE_CHANCE` each), the best it could buy (as its borders would take them) that's worth
 *  `AI_BUY_TILE_VALUE` or has a resource, while its gold would cover `AI_BUY_TILE_RESERVE` times the price.
 */
class BuyTileStrategy extends Strategy_1.default {
    constructor(game, buy) {
        super(game.rules);
        this._buy = buy;
        this._game = game;
    }
    attempt(action) {
        if (!(action instanceof BeforeTurn_1.default)) {
            return false;
        }
        const game = this._game, player = action.value(), treasury = (0, purchases_1.goldTreasury)(game, player);
        if (treasury === null) {
            return false;
        }
        return game.cities.getByPlayer(player).some((city) => {
            // The chance first, so a city not asked costs no search.
            if (game.rng() >= numbers_1.AI_BUY_TILE_CHANCE) {
                return false;
            }
            const purchase = (0, purchases_1.tilePurchases)(game, city).find(({ tile, cost }) => cost * numbers_1.AI_BUY_TILE_RESERVE <= treasury.value() &&
                ((0, borders_1.tileValue)(game, city, tile) >= numbers_1.AI_BUY_TILE_VALUE ||
                    (0, purchases_1.hasResource)(game, tile)));
            return (purchase !== undefined && this._buy(city, purchase.tile, purchase.cost));
        });
    }
}
exports.BuyTileStrategy = BuyTileStrategy;
exports.default = BuyTileStrategy;
//# sourceMappingURL=BuyTileStrategy.js.map
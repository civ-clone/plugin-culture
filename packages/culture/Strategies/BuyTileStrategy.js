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
 * A computer player buys a tile now and then, before its turn: at most one a turn, the best it could buy (as its
 *  borders would take them) that's worth `AI_BUY_TILE_VALUE` to the city (`BorderTileValue`, so a resource counts as a
 *  rule set says it's worth), while its gold is at least `AI_BUY_TILE_RESERVE` times the price; then by chance
 *  (`AI_BUY_TILE_CHANCE` a city). The game's random numbers are drawn only for a city with such a tile, so a game in
 *  which no one could buy plays as it would without the add-on's purchases.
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
        const gold = treasury.value(), 
        // The least a tile could cost it now: none is priced below this.
        cheapest = numbers_1.BASE_TILE_GOLD +
            numbers_1.ADDITIONAL_TILE_GOLD * game.extension(purchases_1.tilesBought).countFor(player);
        if (cheapest * numbers_1.AI_BUY_TILE_RESERVE > gold) {
            return false;
        }
        return game.cities.getByPlayer(player).some((city) => {
            const purchase = (0, purchases_1.seenPurchases)(game, city).find(({ tile, cost }) => cost * numbers_1.AI_BUY_TILE_RESERVE <= gold &&
                (0, borders_1.tileValue)(game, city, tile) >= numbers_1.AI_BUY_TILE_VALUE);
            return (purchase !== undefined &&
                game.rng() < numbers_1.AI_BUY_TILE_CHANCE &&
                this._buy(city, purchase.tile, purchase.cost));
        });
    }
}
exports.BuyTileStrategy = BuyTileStrategy;
exports.default = BuyTileStrategy;
//# sourceMappingURL=BuyTileStrategy.js.map
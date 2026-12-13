"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.getAdditionalData = exports.cityCulture = void 0;
const AdditionalDataRegistry_1 = require("@civ-clone/core-data-object/AdditionalDataRegistry");
const AdditionalData_1 = __importDefault(require("@civ-clone/core-data-object/AdditionalData"));
const City_1 = __importDefault(require("@civ-clone/core-city/City"));
const CultureStore_1 = require("@civ-clone/base-yield-culture/CultureStore");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const registerRules_1 = require("./registerRules");
const cost_1 = require("./lib/cost");
const numbers_1 = require("./numbers");
const purchases_1 = require("./lib/purchases");
/** A city's culture, as a client shows it. */
const cityCulture = (city, game = defaultGame_1.defaultGame) => {
    var _a, _b;
    const store = game.extension(CultureStore_1.cultureStores).getByCity(city);
    return {
        stored: (_a = store === null || store === void 0 ? void 0 : store.value()) !== null && _a !== void 0 ? _a : 0,
        cost: (0, cost_1.nextTileCost)(game, city),
        // Before its first turn, a city has room: it has just been founded.
        canGrow: (_b = (0, registerRules_1.canGrow)(city, game)) !== null && _b !== void 0 ? _b : true,
        purchases: (0, purchases_1.tilePurchases)(game, city).map(({ tile, cost }) => ({
            x: tile.x(),
            y: tile.y(),
            cost,
        })),
        reach: city
            .tile()
            .getSurroundingArea(numbers_1.MAXIMUM_DISTANCE)
            .entries()
            .filter((tile) => city.tile().distanceFrom(tile) <= numbers_1.MAXIMUM_DISTANCE)
            .map((tile) => ({ x: tile.x(), y: tile.y() })),
    };
};
exports.cityCulture = cityCulture;
/** Each of the player's cities' culture, as `culture`. */
const getAdditionalData = (game = defaultGame_1.defaultGame) => [
    new AdditionalData_1.default(City_1.default, 'culture', (city) => (0, exports.cityCulture)(city, game)),
];
exports.getAdditionalData = getAdditionalData;
const register = (game = defaultGame_1.defaultGame, additionalDataRegistry = AdditionalDataRegistry_1.instance) => additionalDataRegistry.register(...(0, exports.getAdditionalData)(game));
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)();
exports.default = exports.register;
//# sourceMappingURL=registerAdditionalData.js.map
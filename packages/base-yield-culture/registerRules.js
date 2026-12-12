"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const CultureStore_1 = __importStar(require("./CultureStore"));
const Destroyed_1 = __importDefault(require("@civ-clone/core-city/Rules/Destroyed"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Culture_1 = __importDefault(require("./Culture"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const ProcessYield_1 = __importDefault(require("@civ-clone/core-city/Rules/ProcessYield"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const processCityYields_1 = __importDefault(require("@civ-clone/base-player/lib/processCityYields"));
/**
 * Culture in `game`: a yield, saved and loaded, collected at each player's turn start into each city's store, as their
 *  food, shields and trade are. What produces it, and what it buys, is a rules package's.
 */
const register = (game) => {
    game.classes.register(Culture_1.default, CultureStore_1.default);
    game.rules.register(new TurnStart_1.default('base-yield-culture:player/turn-start/process-culture', new Effect_1.default((player) => (0, processCityYields_1.default)(player, [Culture_1.default], game.cities, game.rules))), new ProcessYield_1.default('base-yield-culture:city/process-yield/culture', new Criterion_1.default((cityYield) => cityYield instanceof Culture_1.default), new Effect_1.default((cityYield, city) => game.extension(CultureStore_1.cultureStores).forCity(city).add(cityYield.value()))), 
    // A city gone keeps no culture.
    new Destroyed_1.default('base-yield-culture:city/destroyed/store', new Effect_1.default((city) => {
        const stores = game.extension(CultureStore_1.cultureStores), store = stores.entries().find((entry) => entry.city() === city);
        if (store !== undefined) {
            stores.unregister(store);
        }
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
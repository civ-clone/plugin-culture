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
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const reduceYields_1 = require("@civ-clone/core-yield/lib/reduceYields");
/**
 * Culture in `game`: a yield, saved and loaded, collected at each player's turn start into each city's store, as their
 *  food, shields and trade are. What produces it, and what it buys, is a rules package's.
 */
const register = (game) => {
    // The turn each city's culture was last collected in.
    const collected = new WeakMap();
    game.classes.register(Culture_1.default, CultureStore_1.default);
    game.rules.register(
    // A city's culture is collected from the yields the set's own pass at the turn's start works out for it, as it
    //  processes the first of them, so its yields aren't worked out again for culture alone (plugin-culture#1). Once a
    //  turn, whichever pass gets there first: another add-on's own pass (Religion's faith), or the set's trade going
    //  to gold and science, hands the same yields to these rules again.
    new ProcessYield_1.default('base-yield-culture:city/process-yield/culture', new Criterion_1.default((cityYield, city) => !city.destroyed() && collected.get(city) !== game.turn.value()), new Effect_1.default((cityYield, city, cityYields) => {
        // Every rule's criteria are checked before any effect runs, so the set's own rule for this yield (food running
        //  out) may have destroyed the city since: a store made for it now would outlive it, saved for good.
        if (city.destroyed()) {
            return;
        }
        collected.set(city, game.turn.value());
        game
            .extension(CultureStore_1.cultureStores)
            .forCity(city)
            .add((0, reduceYields_1.reduceYield)(cityYields, Culture_1.default));
    })), 
    // A city gone keeps no culture.
    new Destroyed_1.default('base-yield-culture:city/destroyed/store', new Effect_1.default((city) => {
        const stores = game.extension(CultureStore_1.cultureStores), store = stores.getByCity(city);
        if (store !== null) {
            stores.unregister(store);
        }
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildMonument = void 0;
const numbers_1 = require("../numbers");
const CityBuild_1 = __importDefault(require("@civ-clone/core-city-build/CityBuild"));
const Monument_1 = __importDefault(require("@civ-clone/base-city-improvement-monument/Monument"));
const Strategy_1 = __importDefault(require("@civ-clone/core-strategy/Strategy"));
/**
 * A computer player builds a Monument in each city of theirs once it has grown to `MONUMENT_FROM_SIZE`, when it next
 *  chooses what to build, while a unit stands in it: one with none builds its defender first, as the computer players'
 *  own choice has it. The cheap checks come first, and what the city can build, which asks the rules, last.
 */
class BuildMonument extends Strategy_1.default {
    constructor(ruleRegistry, cityGrowths, cityImprovements, units) {
        super(ruleRegistry);
        this._cityGrowths = cityGrowths;
        this._cityImprovements = cityImprovements;
        this._units = units;
    }
    handles(action) {
        if (!(action.value() instanceof CityBuild_1.default)) {
            return false;
        }
        const cityBuild = action.value(), city = cityBuild.city();
        return (this._cityGrowths.getByCity(city).size() >= numbers_1.MONUMENT_FROM_SIZE &&
            this._units.getByTile(city.tile()).length > 0 &&
            !this._cityImprovements
                .getByCity(city)
                .some((improvement) => improvement instanceof Monument_1.default) &&
            cityBuild.available().some((item) => item.item() === Monument_1.default));
    }
    attempt(action) {
        if (!this.handles(action)) {
            return false;
        }
        action.value().build(Monument_1.default);
        return true;
    }
}
exports.BuildMonument = BuildMonument;
exports.default = BuildMonument;
//# sourceMappingURL=BuildMonument.js.map
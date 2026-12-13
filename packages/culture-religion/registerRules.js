"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.religionsOf = void 0;
const numbers_1 = require("./numbers");
const Beliefs_1 = require("./Beliefs");
const BeliefRegistry_1 = require("@civ-clone/core-religion/BeliefRegistry");
const Yield_1 = __importDefault(require("@civ-clone/core-city/Rules/Yield"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Culture_1 = __importDefault(require("@civ-clone/base-yield-culture/Culture"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Shrine_1 = __importDefault(require("@civ-clone/religion/Shrine"));
const Temple_1 = __importDefault(require("@civ-clone/base-city-improvement-temple/Temple"));
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const state_1 = require("@civ-clone/religion/lib/state");
/** What `game`'s religions are, as Religion's state of the game has them: none, until Religion's rules are in it. */
const religionsOf = (game) => ({
    pantheonBelief: (player) => { var _a, _b; return (_b = (_a = (0, state_1.stateOf)(game)) === null || _a === void 0 ? void 0 : _a.belief(player)) !== null && _b !== void 0 ? _b : null; },
    follows: (city, belief) => {
        const state = (0, state_1.stateOf)(game);
        // Whether the belief is held at all is quicker to ask than which religion the city follows.
        return (state !== null &&
            state.heldBeliefs().isHeld(belief) &&
            state.holds(state.majority(city), belief));
    },
    holyCity: (city) => {
        var _a, _b;
        return (_b = (_a = (0, state_1.stateOf)(game)) === null || _a === void 0 ? void 0 : _a.founded().entries().some((founded) => founded.holyCity() === city)) !== null && _b !== void 0 ? _b : false;
    },
});
exports.religionsOf = religionsOf;
/**
 * Culture and Religion together in `game`:
 *  - the Ancestor Tales pantheon belief: each of the player's Shrines makes 1 culture;
 *  - the Temple Chants follower belief: a Temple in a city following the religion makes 2 culture;
 *  - a religion's holy city makes 1 culture, whoever holds it.
 * The beliefs are offered after Religion's own, and a computer player wants them a little more than most (Ancestor
 *  Tales once it has a Shrine).
 */
const register = (game, religions = (0, exports.religionsOf)(game)) => {
    game.classes.register(Beliefs_1.AncestorTalesBelief, Beliefs_1.TempleChantsBelief);
    game.extension(BeliefRegistry_1.pantheonBeliefs).register(Beliefs_1.AncestorTalesBelief);
    game.extension(BeliefRegistry_1.religionBeliefs).register(Beliefs_1.TempleChantsBelief);
    const has = (city, Building) => game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof Building), culture = (name, gives, value) => new Yield_1.default(`culture-religion:city/yield/${name}`, new Criterion_1.default((city) => gives(city)), new Effect_1.default(() => new Culture_1.default(value, `culture-religion:${name}`)));
    const state = (0, state_1.stateOf)(game);
    state === null || state === void 0 ? void 0 : state.weigh(Beliefs_1.AncestorTalesBelief, (player) => game.cities.getByPlayer(player).some((city) => has(city, Shrine_1.default))
        ? numbers_1.ANCESTOR_TALES_WEIGHT
        : numbers_1.ANCESTOR_TALES_WEIGHT_WITHOUT_SHRINE);
    state === null || state === void 0 ? void 0 : state.weigh(Beliefs_1.TempleChantsBelief, numbers_1.TEMPLE_CHANTS_WEIGHT);
    game.rules.register(culture('ancestor-tales', (city) => religions.pantheonBelief(city.player()) === Beliefs_1.AncestorTalesBelief &&
        has(city, Shrine_1.default), numbers_1.ANCESTOR_TALES_CULTURE), culture('temple-chants', (city) => has(city, Temple_1.default) && religions.follows(city, Beliefs_1.TempleChantsBelief), numbers_1.TEMPLE_CHANTS_CULTURE), culture('holy-city', (city) => religions.holyCity(city), numbers_1.HOLY_CITY_CULTURE));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
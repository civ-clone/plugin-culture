"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const numbers_1 = require("./numbers");
const borders_1 = require("./lib/borders");
const BuildMonument_1 = __importDefault(require("./Strategies/BuildMonument"));
const BuildPriority_1 = __importDefault(require("@civ-clone/core-city-build/Rules/BuildPriority"));
const CanBeWorked_1 = __importDefault(require("@civ-clone/core-city/Rules/CanBeWorked"));
const Captured_1 = __importDefault(require("@civ-clone/core-city/Rules/Captured"));
const Cathedral_1 = __importDefault(require("@civ-clone/base-city-improvement-cathedral/Cathedral"));
const Created_1 = __importDefault(require("@civ-clone/core-city/Rules/Created"));
const Destroyed_1 = __importDefault(require("@civ-clone/core-city/Rules/Destroyed"));
const Yield_1 = __importDefault(require("@civ-clone/core-city/Rules/Yield"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Culture_1 = __importDefault(require("@civ-clone/base-yield-culture/Culture"));
const Description_1 = __importDefault(require("@civ-clone/core-rule/Description"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Monument_1 = __importDefault(require("@civ-clone/base-city-improvement-monument/Monument"));
const Palace_1 = __importDefault(require("@civ-clone/base-city-improvement-palace/Palace"));
const Temple_1 = __importDefault(require("@civ-clone/base-city-improvement-temple/Temple"));
const TileReassigned_1 = __importDefault(require("@civ-clone/core-city/Rules/TileReassigned"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const BuildCost_1 = require("@civ-clone/core-city-build/Rules/BuildCost");
const CultureStore_1 = require("@civ-clone/base-yield-culture/CultureStore");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
/** The culture rules of the tickable Culture add-on, and its computer players' strategy, in `game`. */
const register = (game) => {
    const owners = game.extension(TileOwner_1.tileOwners), has = (city, Improvement) => game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof Improvement), 
    // A building's culture, with its line in the Civilopedia.
    buildingCulture = (Improvement, value, name) => new Yield_1.default(`culture:city/yield/${name}`, new Criterion_1.default((city) => has(city, Improvement)), new Effect_1.default(() => new Culture_1.default(value, `culture:${name}`)), new Description_1.default({
        type: 'city_yield',
        subject: Improvement,
        yield: Culture_1.default,
        value,
    })), 
    // Every tile worked by a city of a player other than the one holding it, other than a city's own, stops being
    //  worked, and its city chooses another, as one a rival's unit stands on does.
    releaseHeldTiles = () => game.workedTiles
        .entries()
        .filter((workedTile) => {
        const holder = owners.ownerOf(workedTile.tile());
        return (holder !== null &&
            workedTile.tile() !== workedTile.city().tile() &&
            holder !== workedTile.city().player());
    })
        .forEach((workedTile) => {
        game.workedTiles.unregister(workedTile);
        game.rules.process(TileReassigned_1.default, workedTile.city(), workedTile.tile());
    }), 
    // A city that holds no tile holds its first: one founded before the game had territory, or made other than by
    //  founding (a hut's).
    ensureFounded = (city) => {
        if (owners.tilesOf(city).length === 0) {
            (0, borders_1.found)(game, city);
        }
    }, 
    // The city buys the next tile it would hold, if its culture covers it: one a turn, as in Civilization V.
    grow = (city) => {
        const store = game.extension(CultureStore_1.cultureStores).forCity(city), cost = (0, numbers_1.tileCost)(store.spentOn());
        if (store.value() < cost) {
            return;
        }
        const tile = (0, borders_1.nextTile)(game, city);
        if (tile === null) {
            return;
        }
        store.spend(cost);
        owners.claim(tile, city);
    };
    game.availableCityBuildItems.register(Monument_1.default);
    game.classes.register(Monument_1.default);
    game.rules.register(
    // A city holds its own tile and those beside it as it is founded.
    new Created_1.default('culture:city/created/territory', new Effect_1.default((city) => {
        (0, borders_1.found)(game, city);
        releaseHeldTiles();
    })), 
    // A city gone holds nothing.
    new Destroyed_1.default('culture:city/destroyed/territory', new Effect_1.default((city) => owners.releaseCity(city))), 
    // A city taken takes its tiles to its new player: the old player's cities stop working them, and it stops working
    //  any of theirs.
    new Captured_1.default('culture:city/captured/territory', new Effect_1.default(() => releaseHeldTiles())), 
    // At the start of each of their turns, each of a player's cities buys a tile with its culture, if it has enough.
    new TurnStart_1.default('culture:player/turn-start/borders', new Effect_1.default((player) => {
        const cities = game.cities.getByPlayer(player);
        cities.forEach((city) => ensureFounded(city));
        cities.forEach((city) => grow(city));
    })), 
    // A tile another player holds can't be worked.
    new CanBeWorked_1.default('culture:city/can-be-worked/territory', new Effect_1.default((tile, city) => {
        const holder = owners.ownerOf(tile);
        return holder === null || holder === city.player();
    })), 
    // The Monument: any city can build it.
    ...(0, BuildCost_1.buildCost)(Monument_1.default, numbers_1.MONUMENT_COST, 'culture:city/build-cost'), new BuildPriority_1.default('culture:city/build-priority/monument', new Criterion_1.default((cityBuild, BuildItem) => BuildItem === Monument_1.default &&
        game.cityGrowth.getByCity(cityBuild.city()).size() >=
            numbers_1.MONUMENT_FROM_SIZE), new Effect_1.default(() => numbers_1.MONUMENT_PRIORITY)), 
    // What makes culture: the Monument, and the sets' own Palace, Temple and Cathedral.
    buildingCulture(Monument_1.default, numbers_1.MONUMENT_CULTURE, 'monument'), buildingCulture(Palace_1.default, numbers_1.PALACE_CULTURE, 'palace'), buildingCulture(Temple_1.default, numbers_1.TEMPLE_CULTURE, 'temple'), buildingCulture(Cathedral_1.default, numbers_1.CATHEDRAL_CULTURE, 'cathedral'), 
    // And each Wonder in the city.
    new Yield_1.default('culture:city/yield/wonders', new Criterion_1.default((city) => game.wonders.getByCity(city).length > 0), new Effect_1.default((city) => new Culture_1.default(game.wonders.getByCity(city).length * numbers_1.WONDER_CULTURE, 'culture:wonders'))));
    game.strategies.register(new BuildMonument_1.default(game.rules, game.cityGrowth, game.cityImprovements, game.units));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
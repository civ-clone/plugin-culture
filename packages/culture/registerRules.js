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
exports.register = exports.canGrow = exports.requiresAdvance = exports.cultureWonders = void 0;
const numbers_1 = require("./numbers");
const borders_1 = require("./lib/borders");
const BorderTileValue_1 = __importDefault(require("./Rules/BorderTileValue"));
const huts_1 = require("./lib/huts");
const ActionPerformed_1 = __importDefault(require("@civ-clone/core-goody-hut/Rules/ActionPerformed"));
const isBarbarian_1 = __importDefault(require("@civ-clone/base-civilization-barbarian/isBarbarian"));
const Wonders_1 = require("@civ-clone/base-wonder-culture/Wonders");
const Banking_1 = __importDefault(require("@civ-clone/base-science-advance-banking/Banking"));
const Requirement_1 = require("@civ-clone/core-requirement/Requirement");
const Build_1 = __importDefault(require("@civ-clone/core-city-build/Rules/Build"));
const BuildMonument_1 = __importDefault(require("./Strategies/BuildMonument"));
const Colosseum_1 = __importDefault(require("@civ-clone/base-city-improvement-colosseum/Colosseum"));
const Courthouse_1 = __importDefault(require("@civ-clone/base-city-improvement-courthouse/Courthouse"));
const Democracy_1 = __importDefault(require("@civ-clone/base-science-advance-democracy/Democracy"));
const Library_1 = __importDefault(require("@civ-clone/base-city-improvement-library/Library"));
const Philosophy_1 = __importDefault(require("@civ-clone/base-science-advance-philosophy/Philosophy"));
const Plastics_1 = __importDefault(require("@civ-clone/base-science-advance-plastics/Plastics"));
const University_1 = __importDefault(require("@civ-clone/base-city-improvement-university/University"));
const Wonder_1 = __importDefault(require("@civ-clone/core-wonder/Wonder"));
const cost_1 = require("./lib/cost");
const BuildPriority_1 = __importDefault(require("@civ-clone/core-city-build/Rules/BuildPriority"));
const CanBeWorked_1 = __importDefault(require("@civ-clone/core-city/Rules/CanBeWorked"));
const CanFoundCity_1 = __importDefault(require("@civ-clone/core-city/Rules/CanFoundCity"));
const TerrainWorkSite_1 = __importStar(require("@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite"));
const Captured_1 = __importDefault(require("@civ-clone/core-city/Rules/Captured"));
const Cathedral_1 = __importDefault(require("@civ-clone/base-city-improvement-cathedral/Cathedral"));
const Created_1 = __importDefault(require("@civ-clone/core-city/Rules/Created"));
const Destroyed_1 = __importDefault(require("@civ-clone/core-city/Rules/Destroyed"));
const Yield_1 = __importDefault(require("@civ-clone/core-city/Rules/Yield"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Culture_1 = __importDefault(require("@civ-clone/base-yield-culture/Culture"));
const Description_1 = __importDefault(require("@civ-clone/core-rule/Description"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const Contact_1 = __importDefault(require("@civ-clone/base-diplomacy-interaction-contact/Contact"));
const Created_2 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Interaction/Created"));
const MakesContact_1 = __importDefault(require("@civ-clone/library-diplomacy/Rules/Unit/MakesContact"));
const Monument_1 = __importDefault(require("@civ-clone/base-city-improvement-monument/Monument"));
const Palace_1 = __importDefault(require("@civ-clone/base-city-improvement-palace/Palace"));
const Temple_1 = __importDefault(require("@civ-clone/base-city-improvement-temple/Temple"));
const TileReassigned_1 = __importDefault(require("@civ-clone/core-city/Rules/TileReassigned"));
const Transferred_1 = __importDefault(require("@civ-clone/core-city/Rules/Transferred"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const BuildCost_1 = require("@civ-clone/core-city-build/Rules/BuildCost");
const CultureStore_1 = require("@civ-clone/base-yield-culture/CultureStore");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
const purchases_1 = require("./lib/purchases");
const BuyTile_1 = __importDefault(require("./PlayerActions/BuyTile"));
const specialists_1 = require("./lib/specialists");
const Grow_1 = __importDefault(require("@civ-clone/core-city-growth/Rules/Grow"));
const purchaseLog_1 = require("./lib/purchaseLog");
const BuyTileStrategy_1 = __importDefault(require("./Strategies/BuyTileStrategy"));
const Action_1 = __importDefault(require("@civ-clone/core-player/Rules/Action"));
/** The Wonders of culture (plugin-culture#11): each with its cost, its culture, and the advance it needs. */
const wonders = [
    [Wonders_1.MarbleTemple, numbers_1.MARBLE_TEMPLE_COST, numbers_1.MARBLE_TEMPLE_CULTURE, Philosophy_1.default],
    [Wonders_1.GrandGallery, numbers_1.GRAND_GALLERY_COST, numbers_1.GRAND_GALLERY_CULTURE, Banking_1.default],
    [Wonders_1.GrandMuseum, numbers_1.GRAND_MUSEUM_COST, numbers_1.GRAND_MUSEUM_CULTURE, Democracy_1.default],
    [Wonders_1.HilltopStatue, numbers_1.HILLTOP_STATUE_COST, numbers_1.HILLTOP_STATUE_CULTURE, Plastics_1.default],
];
exports.cultureWonders = wonders.map(([WonderType]) => WonderType);
/** The advance each Wonder of culture needs, as `game.requirements` entries. */
exports.requiresAdvance = (0, Requirement_1.table)('culture:city/build/requires-advance', 'requires', wonders.map(([WonderType, , , AdvanceType]) => [WonderType, AdvanceType]));
// Each game's cities' room to grow, by the game, for what reads it outside the rules: the data the client is sent.
const growthOf = new WeakMap();
/**
 * Whether `city` has a tile it could grow into, as of the start of its player's turn, without searching for one: the
 *  search is done once a turn, not each time the city is sent. `null` before its first turn.
 */
const canGrow = (city, game = defaultGame_1.defaultGame) => { var _a, _b; return (_b = (_a = growthOf.get(game)) === null || _a === void 0 ? void 0 : _a.get(city)) !== null && _b !== void 0 ? _b : null; };
exports.canGrow = canGrow;
/** The culture rules of the tickable Culture add-on, and its computer players' strategy, in `game`. */
const register = (game) => {
    const owners = game.extension(TileOwner_1.tileOwners), 
    // The Wonders of culture in `city`'s, not counted among its other Wonders.
    otherWonders = (city) => game.wonders
        .getByCity(city)
        .filter((wonder) => !exports.cultureWonders.some((WonderType) => wonder instanceof WonderType)).length, has = (city, Improvement) => game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof Improvement), 
    // A building's culture, with its line in the Civilopedia.
    buildingCulture = (Improvement, value, name) => new Yield_1.default(`culture:city/yield/${name}`, new Criterion_1.default((city) => has(city, Improvement)), new Effect_1.default(() => new Culture_1.default(value, `culture:${name}`)), new Description_1.default({
        type: 'city_yield',
        subject: Improvement,
        yield: Culture_1.default,
        value,
    })), 
    // Every tile worked by a city whose player doesn't hold it, other than a city's own, stops being worked, and its
    //  city chooses another, as one a rival's unit stands on does: a city works only its player's territory, as in
    //  Civilization V. A citizen its rules make a specialist instead, for want of a tile, is Culture's doing, to be put
    //  back to work when its borders take in a tile (`workClaimed`).
    releaseHeldTiles = () => game.workedTiles
        .entries()
        .filter((workedTile) => workedTile.tile() !== workedTile.city().tile() &&
        owners.ownerOf(workedTile.tile()) !== workedTile.city().player())
        .forEach((workedTile) => {
        game.workedTiles.unregister(workedTile);
        (0, specialists_1.forcing)(game, workedTile.city(), () => {
            game.rules.process(TileReassigned_1.default, workedTile.city(), workedTile.tile());
        });
    }), 
    // Has a city's tiles sent again: one taken takes its tiles, which stay its own, so nothing else says they're another
    //  player's now.
    changedHands = (city) => owners
        .tilesOf(city)
        .forEach((tile) => game.engine.emit('territory:changed', tile)), 
    // A city that holds no tile holds its first: one founded before the game had territory, as one loaded from a save
    //  made before Culture was ticked would be, if a set could add it.
    ensureFounded = (city) => {
        if (owners.tilesOf(city).length === 0) {
            foundCity(city);
        }
    }, 
    // The city buys the next tile it would hold, if its culture covers it: one a turn, as in Civilization V.
    grow = (city) => {
        const store = game.extension(CultureStore_1.cultureStores).forCity(city), cost = (0, cost_1.nextTileCost)(game, city);
        if (store.value() < cost) {
            return;
        }
        const tile = (0, borders_1.nextTile)(game, city);
        if (tile === null) {
            return;
        }
        store.spend(cost);
        owners.claim(tile, city);
        (0, borders_1.reveal)(game, city.player(), [tile]);
        (0, specialists_1.workClaimed)(game, city, tile);
    }, 
    // A city holds its first tiles, and opens any hut on them.
    foundCity = (city) => {
        (0, borders_1.found)(game, city);
        (0, borders_1.reveal)(game, city.player(), owners.tilesOf(city));
        (0, huts_1.openHuts)(game, city, owners.tilesOf(city), isBarbarian_1.default);
    }, 
    // Whether each city has a tile it could grow into, as of the start of its player's turn: what the page is told.
    canGrow = new Map(), 
    // Each growing city's specialists before its rules place its new citizen.
    growing = new Map(), 
    // A city buys a tile with gold: its player sees it, and a hut on it opens for them. One it can't buy (its price
    //  has changed since the player was shown it, or their gold has gone) is told (`culture:tile-not-bought`).
    buy = (city, tile, cost) => {
        var _a, _b;
        const before = (_b = (_a = (0, purchases_1.goldTreasury)(game, city.player())) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
        // What the purchase took, before a hut on the tile gives any gold back.
        let spent = 0;
        const paid = (0, purchases_1.buyTile)(game, city, tile, cost, (city, tile) => {
            var _a, _b;
            spent = before - ((_b = (_a = (0, purchases_1.goldTreasury)(game, city.player())) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0);
            (0, borders_1.reveal)(game, city.player(), [tile]);
            (0, specialists_1.workClaimed)(game, city, tile);
            (0, huts_1.openHuts)(game, city, [tile], isBarbarian_1.default);
        });
        if (paid === null) {
            game.engine.emit('culture:tile-not-bought', city, tile);
            return false;
        }
        (0, purchaseLog_1.recordPurchase)(game, { city, tile, cost: paid, spent });
        return true;
    };
    game.availableCityBuildItems.register(Monument_1.default, ...exports.cultureWonders);
    // Each Wonder of culture needs its advance: a rule each, and the Civilopedia says so.
    game.requirements.add((entry) => entry.relation !== 'requires'
        ? []
        : [
            new Build_1.default(entry.id, entry.subject, new Criterion_1.default((city, BuildItem) => BuildItem === entry.subject), new Effect_1.default((city) => new Criterion_1.default(() => (0, Requirement_1.met)(entry, (target) => game.playerResearch
                .getBy('player', city.player())
                .some((research) => research.completed(target)))))),
        ], ...exports.requiresAdvance);
    game.classes.register(Monument_1.default, purchases_1.TilesBought, specialists_1.ForcedSpecialists, ...exports.cultureWonders);
    game.rules.register(
    // What a tile is worth to a city, as it chooses which to hold or buy: the yield it would get from working it.
    new BorderTileValue_1.default('culture:border/value/yield', new Effect_1.default((city, tile) => (0, borders_1.yieldValue)(city, tile))), 
    // Buying a tile with gold (as in Civilization V): offered in each of a player's cities, whatever it could buy, so a
    //  purchase the page asks for always reaches `buy`, which says why one it refuses wasn't made.
    new Action_1.default('culture:player/action/buy-tile', new Effect_1.default((player) => game.cities
        .getByPlayer(player)
        .map((city) => new BuyTile_1.default(player, city, buy)))), 
    // A city holds its own tile and those beside it as it is founded: first, before a set's rules give its citizen a
    //  tile to work, which it may only take from the city's territory.
    new Created_1.default('culture:city/created/territory', new Priorities_1.High(), new Effect_1.default((city) => {
        (0, borders_1.found)(game, city);
        releaseHeldTiles();
    })), 
    // And opens any hut on them: last, once the city is whole, as what tells its player of the hut sends the city.
    new Created_1.default('culture:city/created/huts', new Priorities_1.Low(), new Effect_1.default((city) => {
        (0, borders_1.reveal)(game, city.player(), owners.tilesOf(city));
        (0, huts_1.openHuts)(game, city, owners.tilesOf(city), isBarbarian_1.default);
    })), 
    // A city that grows while tiles round it are kept from it by Culture alone, and whose rules make its new citizen a
    //  specialist, has had one forced on it by Culture too: first, what it had before the set's rules place the
    //  citizen, and last, what they made.
    new Grow_1.default('culture:city/grow/before', new Priorities_1.High(), new Effect_1.default((cityGrowth) => {
        growing.set(cityGrowth.city(), game.specialists.getByCity(cityGrowth.city()));
    })), new Grow_1.default('culture:city/grow/forced-specialists', new Priorities_1.Low(), new Effect_1.default((cityGrowth) => {
        const city = cityGrowth.city(), before = growing.get(city);
        growing.delete(city);
        if (before !== undefined && (0, specialists_1.wantsTile)(game, city)) {
            (0, specialists_1.recordForced)(game, city, before);
        }
    })), 
    // A city gone holds nothing.
    new Destroyed_1.default('culture:city/destroyed/territory', new Effect_1.default((city) => {
        owners.releaseCity(city);
        canGrow.delete(city);
        (0, specialists_1.forgetForced)(game, city);
    })), 
    // A city taken takes its tiles to its new player: the old player's cities stop working them, and it stops working
    //  any of theirs. First, before a set's rules give its citizens tiles to work, so they can take the ones freed.
    new Captured_1.default('culture:city/captured/territory', new Priorities_1.High(), new Effect_1.default((city) => {
        releaseHeldTiles();
        changedHands(city);
        // Its tiles are its new player's, on their map at once with those beside them: before the set's rules give its citizens tiles.
        if (!city.destroyed()) {
            (0, borders_1.reveal)(game, city.player(), owners.tilesOf(city));
        }
    })), 
    // And so does one that changes hands otherwise, in a civil war.
    new Transferred_1.default('culture:city/transferred/territory', new Priorities_1.High(), new Effect_1.default((city) => {
        releaseHeldTiles();
        changedHands(city);
        // Its tiles are its new player's, on their map at once with those beside them: before the set's rules give its citizens tiles.
        if (!city.destroyed()) {
            (0, borders_1.reveal)(game, city.player(), owners.tilesOf(city));
        }
    })), 
    // At the start of each of their turns, each of a player's cities buys a tile with its culture, if it has enough.
    new TurnStart_1.default('culture:player/turn-start/borders', new Effect_1.default((player) => {
        const cities = game.cities.getByPlayer(player);
        // Every player's standing cities, not only this player's (the registry keeps those destroyed): a city of a
        //  save made before Culture was ticked holds nothing yet, and its tiles would otherwise be released below,
        //  as no one's.
        game.cities
            .entries()
            .filter((city) => !city.destroyed())
            .forEach((city) => ensureFounded(city));
        cities.forEach((city) => grow(city));
        // Every tile their cities hold, and those beside them, are on their map: any still unseen are seen now.
        cities.forEach((city) => (0, borders_1.reveal)(game, player, owners.tilesOf(city)));
        // A hut still standing in this player's borders opens for them: one taken in before huts opened, in a save
        //  from then.
        game.goodyHuts.entries().forEach((goodyHut) => {
            const city = owners.cityOf(goodyHut.tile());
            if (city !== null && city.player() === player) {
                (0, huts_1.openHuts)(game, city, [goodyHut.tile()], isBarbarian_1.default);
            }
        });
        // However a tile came to be held by another player, none of theirs stays worked by these cities.
        releaseHeldTiles();
        cities.forEach((city) => canGrow.set(city, (0, borders_1.frontier)(game, city).length > 0));
    })), 
    // A hut a city's borders take in opens for its player (plugin-culture#10): what it gave is kept, to be told.
    new ActionPerformed_1.default('culture:goody-hut/action-performed/claimed', new Criterion_1.default((goodyHut) => huts_1.opening.has(goodyHut)), new Effect_1.default((goodyHut, action) => {
        huts_1.outcomes.set(goodyHut, action);
    })), 
    // A unit that stands in or beside another player's borders makes contact with them, as one beside their units
    //  does (plugin-culture#13, as in Civilization V): the set's own contact rules make it, whoever asks.
    new MakesContact_1.default('culture:unit/makes-contact/territory', new Effect_1.default((unit) => Array.from(new Set([unit.tile(), ...unit.tile().getNeighbours()]
        .map((tile) => owners.ownerOf(tile))
        .filter((holder) => holder !== null && holder !== unit.player()))))), 
    // Two who meet can name each other on the tiles they hold (`holderMet`), so those are sent again.
    new Created_2.default('culture:interaction/created/met', new Criterion_1.default((interaction) => interaction instanceof Contact_1.default), new Effect_1.default((interaction) => interaction
        .players()
        .flatMap((player) => game.cities.getByPlayer(player))
        .forEach(changedHands))), 
    // A city works only tiles its player holds, any of its cities' (Civilization V), and its own.
    new CanBeWorked_1.default('culture:city/can-be-worked/territory', new Effect_1.default((tile, city) => tile === city.tile() || owners.ownerOf(tile) === city.player())), 
    // No city is founded on a tile another player holds (civ-clone/web-renderer#1973): Settlers, a hut's tribe, and the
    //  computer players' choice of site all ask.
    new CanFoundCity_1.default('culture:city/can-found-city/territory', new Effect_1.default((tile, player) => {
        const holder = owners.ownerOf(tile);
        return holder === null || holder === player;
    })), 
    // A worker working of its own accord (a computer player's, or a player's on Automate) works only tiles its player
    //  holds (civ-clone/plugin-culture#26), apart from roads and railroads, which it builds wherever connections need
    //  them. A player's own orders are unrestricted.
    new TerrainWorkSite_1.default('culture:unit/terrain-work-site/territory', new Effect_1.default((tile, player, job) => (0, TerrainWorkSite_1.isRouteJob)(job) || owners.ownerOf(tile) === player)), 
    // The Monument: any city can build it.
    ...(0, BuildCost_1.buildCost)(Monument_1.default, numbers_1.MONUMENT_COST, 'culture:city/build-cost'), 
    // The Wonders of culture: what each costs. Each is offered once its player knows its advance (`requiresAdvance`),
    //  and built once in the world, as the sets' Wonders are, by the sets' own rules for any Wonder.
    ...wonders.flatMap(([WonderType, cost]) => (0, BuildCost_1.buildCost)(WonderType, cost, 'culture:city/build-cost')), new BuildPriority_1.default('culture:city/build-priority/monument', new Criterion_1.default((cityBuild, BuildItem) => BuildItem === Monument_1.default &&
        game.cityGrowth.getByCity(cityBuild.city()).size() >=
            numbers_1.MONUMENT_FROM_SIZE), new Effect_1.default(() => numbers_1.MONUMENT_PRIORITY)), 
    // What makes culture: the Monument, and the sets' own Palace, Temple and Cathedral.
    buildingCulture(Monument_1.default, numbers_1.MONUMENT_CULTURE, 'monument'), buildingCulture(Palace_1.default, numbers_1.PALACE_CULTURE, 'palace'), buildingCulture(Temple_1.default, numbers_1.TEMPLE_CULTURE, 'temple'), buildingCulture(Cathedral_1.default, numbers_1.CATHEDRAL_CULTURE, 'cathedral'), 
    // And more of the sets' own (plugin-culture#11).
    buildingCulture(Colosseum_1.default, numbers_1.COLOSSEUM_CULTURE, 'colosseum'), buildingCulture(Library_1.default, numbers_1.LIBRARY_CULTURE, 'library'), buildingCulture(University_1.default, numbers_1.UNIVERSITY_CULTURE, 'university'), buildingCulture(Courthouse_1.default, numbers_1.COURTHOUSE_CULTURE, 'courthouse'), 
    // The Wonders of culture, each its own.
    ...wonders.map(([WonderType, , culture]) => new Yield_1.default(`culture:city/yield/${WonderType.name}`, new Criterion_1.default((city) => game.wonders
        .getByCity(city)
        .some((wonder) => wonder instanceof WonderType)), new Effect_1.default(() => new Culture_1.default(culture, `culture:${WonderType.name}`)), new Description_1.default({
        type: 'city_yield',
        subject: WonderType,
        yield: Culture_1.default,
        value: culture,
    }))), 
    // And each other Wonder in the city: said on every Wonder's page but those of culture, which say their own.
    new Yield_1.default('culture:city/yield/wonders', new Criterion_1.default((city) => otherWonders(city) > 0), new Effect_1.default((city) => new Culture_1.default(otherWonders(city) * numbers_1.WONDER_CULTURE, 'culture:wonders')), new Description_1.default({
        type: 'city_yield',
        subject: Wonder_1.default,
        yield: Culture_1.default,
        value: numbers_1.WONDER_CULTURE,
        notOn: exports.cultureWonders,
    })));
    growthOf.set(game, canGrow);
    // A game loaded from a save (the engine's `game:loaded`, after its state is back and before anyone moves) is put
    //  right at once, not at its next turn's start, as a load doesn't start one: a save from before Culture had a rule
    //  has its cities' territory, its players' maps of what they hold, and no city working a tile its player doesn't
    //  hold (plugin-culture#9, #20). One from before the ring round its borders was seen has it seen now (web-renderer
    //  #2333). A save made with all of these does nothing here. A hut its cities' new territory takes in opens at its
    //  player's next turn start, as one in a save from before huts opened does, not during the load.
    game.engine.on('game:loaded', () => {
        const cities = game.cities.entries().filter((city) => !city.destroyed());
        cities
            .filter((city) => owners.tilesOf(city).length === 0)
            .forEach((city) => (0, borders_1.found)(game, city));
        cities.forEach((city) => (0, borders_1.reveal)(game, city.player(), owners.tilesOf(city)));
        releaseHeldTiles();
    });
    game.strategies.register(new BuyTileStrategy_1.default(game, buy), new BuildMonument_1.default(game.rules, game.cityGrowth, game.cityImprovements, game.units));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
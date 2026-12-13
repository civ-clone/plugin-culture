"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buyTile = exports.seenPurchases = exports.tilePurchases = exports.goldTreasury = exports.goldPrice = exports.hasResource = exports.buyableTiles = exports.tilesBought = exports.TilesBoughtRegistry = exports.TilesBought = void 0;
const numbers_1 = require("../numbers");
const borders_1 = require("./borders");
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const TileResource_1 = __importDefault(require("../Rules/TileResource"));
const isResource_1 = __importDefault(require("@civ-clone/base-terrain-feature/lib/isResource"));
const Extension_1 = require("@civ-clone/core-game/Extension");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
/** How many tiles a player has bought with gold, as Civilization V's `GetNumPlotsBought` counts them. */
class TilesBought extends DataObject_1.DataObject {
    constructor(player, count = 0) {
        super();
        this._count = count;
        this._player = player;
        this.addKey('count', 'player');
    }
    /** How many. */
    count() {
        return this._count;
    }
    /** One more. */
    increment() {
        this._count++;
    }
    player() {
        return this._player;
    }
}
exports.TilesBought = TilesBought;
class TilesBoughtRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(TilesBought);
        this._byPlayer = new Map();
    }
    /** How many tiles `player` has bought with gold. */
    countFor(player) {
        var _a, _b;
        return (_b = (_a = this._byPlayer.get(player)) === null || _a === void 0 ? void 0 : _a.count()) !== null && _b !== void 0 ? _b : 0;
    }
    /** The player's count, made the first time it's asked for. */
    forPlayer(player) {
        const existing = this._byPlayer.get(player);
        if (existing !== undefined) {
            return existing;
        }
        const bought = new TilesBought(player);
        this.register(bought);
        return bought;
    }
    register(...entries) {
        super.register(...entries);
        entries.forEach((entry) => this._byPlayer.set(entry.player(), entry));
    }
    unregister(...entries) {
        super.unregister(...entries);
        entries.forEach((entry) => {
            if (this._byPlayer.get(entry.player()) === entry) {
                this._byPlayer.delete(entry.player());
            }
        });
    }
}
exports.TilesBoughtRegistry = TilesBoughtRegistry;
/** Each player's tiles bought with gold, saved with the game. */
exports.tilesBought = (0, Extension_1.defineExtension)('culture:tiles-bought', {
    create: () => new TilesBoughtRegistry(),
    disposition: 'state',
});
/**
 * The tiles `city` could buy with gold: those beside its territory it could hold (`claimable`), as it would take them
 *  with culture, the best first (`byValue`).
 */
const buyableTiles = (game, city) => (0, borders_1.byValue)(game, city, (0, borders_1.frontier)(game, city));
exports.buyableTiles = buyableTiles;
/**
 * Whether `tile` has a special resource, as Civilization V asks `getResourceType`: a feature that's a resource
 *  (`isResource`: anything but a watercourse, which Civilization V has as a feature of a tile's edge), unless a
 *  `TileResource` rule says it isn't.
 */
const hasResource = (game, tile) => game.terrainFeatures
    .getByTerrain(tile.terrain())
    .some((feature) => (0, isResource_1.default)(feature) &&
    game.rules
        .process(TileResource_1.default, tile, feature)
        .every((answer) => answer !== false));
exports.hasResource = hasResource;
/**
 * The gold `tile` costs `city`, as `CvCity::GetBuyPlotCost` and `CvPlayer::GetBuyPlotCost` have it: 50, and 5 more for
 *  each tile its player has bought; then, the further the tile is than the nearest it could buy, a third more for each
 *  tile further, less a whole for a resource, never below the base; rounded down to 5. Civilization V measures distance
 *  by its influence path (1 to 3 a tile, by terrain); here, by the city's own distance. `candidates` are the tiles it
 *  could buy, if they're known already.
 */
const goldPrice = (game, city, tile, candidates = (0, exports.buyableTiles)(game, city)) => {
    const base = numbers_1.BASE_TILE_GOLD +
        numbers_1.ADDITIONAL_TILE_GOLD *
            game.extension(exports.tilesBought).countFor(city.player()), distance = (candidate) => city.tile().distanceFrom(candidate), nearest = Math.min(distance(tile), ...candidates.map(distance)), factor = 100 +
        Math.floor(((distance(tile) - nearest) * numbers_1.TILE_GOLD_DISTANCE_MULTIPLIER) /
            numbers_1.TILE_GOLD_DISTANCE_DIVISOR) +
        ((0, exports.hasResource)(game, tile) ? numbers_1.RESOURCE_TILE_INFLUENCE : 0), cost = factor > 100 ? Math.floor((base * factor) / 100) : base;
    return Math.floor(cost / numbers_1.TILE_GOLD_ROUNDING) * numbers_1.TILE_GOLD_ROUNDING;
};
exports.goldPrice = goldPrice;
/** `player`'s treasury of gold, if they have one. */
const goldTreasury = (game, player) => {
    var _a;
    return (_a = game.playerTreasuries.filter((treasury) => treasury.player() === player && treasury.yield() === Gold_1.default)[0]) !== null && _a !== void 0 ? _a : null;
};
exports.goldTreasury = goldTreasury;
/** What `city` could buy with gold, the best first, each at its price. */
const tilePurchases = (game, city) => {
    const candidates = (0, exports.buyableTiles)(game, city);
    return candidates.map((tile) => ({
        tile,
        cost: (0, exports.goldPrice)(game, city, tile, candidates),
    }));
};
exports.tilePurchases = tilePurchases;
/**
 * What `city`'s player could buy there that they have seen, the best first, each at its price: what the page is told,
 *  so a tile never seen isn't named, nor its special given away by its price.
 */
const seenPurchases = (game, city) => {
    const playerWorld = game.playerWorlds
        .getBy('player', city.player())
        .find((candidate) => candidate.player() === city.player());
    return (0, exports.tilePurchases)(game, city).filter(({ tile }) => (playerWorld === null || playerWorld === void 0 ? void 0 : playerWorld.includes(tile)) === true);
};
exports.seenPurchases = seenPurchases;
/**
 * `city` buys `tile` with its player's gold, at `cost` if that's given (what the player was shown): if it could buy
 *  it, at that price, and its player has the gold. Returns what it paid, or `null` if it didn't buy it. What the city
 *  does with the tile then (its player sees it, a hut on it opens) is `bought`'s.
 */
const buyTile = (game, city, tile, cost = null, bought = () => { }) => {
    // Of the tiles its player has seen only, as the page is told them: one never seen can't be bought, nor its price
    //  learnt by trying.
    const purchase = (0, exports.seenPurchases)(game, city).find((candidate) => candidate.tile === tile), treasury = (0, exports.goldTreasury)(game, city.player());
    if (purchase === undefined ||
        treasury === null ||
        (cost !== null && cost !== purchase.cost) ||
        treasury.value() < purchase.cost) {
        return null;
    }
    treasury.subtract(purchase.cost);
    game.extension(exports.tilesBought).forPlayer(city.player()).increment();
    game.extension(TileOwner_1.tileOwners).claim(tile, city);
    bought(city, tile);
    return purchase.cost;
};
exports.buyTile = buyTile;
//# sourceMappingURL=purchases.js.map
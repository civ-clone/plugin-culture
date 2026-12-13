"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgetForced = exports.workClaimed = exports.wantsTile = exports.forcing = exports.recordForced = exports.forcedSpecialists = exports.ForcedSpecialistsRegistry = exports.ForcedSpecialists = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const WorkedTile_1 = __importDefault(require("@civ-clone/core-city/WorkedTile"));
const Extension_1 = require("@civ-clone/core-game/Extension");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
/**
 * The specialists a city's rules made of its citizens because Culture's borders left them no tile (plugin-culture#9):
 *  those made as a tile they worked stopped being their player's, or as the city grew with tiles round it its player
 *  doesn't hold. Kept by the specialist, not counted, so one a player has since changed, or put to work, is theirs.
 */
class ForcedSpecialists extends DataObject_1.DataObject {
    constructor(city, specialists = []) {
        super();
        this._city = city;
        this._specialists = specialists;
        this.addKey('city', 'specialists');
    }
    add(...specialists) {
        this._specialists.push(...specialists);
    }
    city() {
        return this._city;
    }
    remove(specialist) {
        this._specialists = this._specialists.filter((candidate) => candidate !== specialist);
    }
    specialists() {
        return this._specialists.slice();
    }
}
exports.ForcedSpecialists = ForcedSpecialists;
class ForcedSpecialistsRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(ForcedSpecialists);
        this._byCity = new Map();
    }
    /** The city's, if Culture has forced any of its citizens to be specialists. */
    getByCity(city) {
        var _a;
        return (_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : null;
    }
    register(...entries) {
        super.register(...entries);
        entries.forEach((entry) => this._byCity.set(entry.city(), entry));
    }
    unregister(...entries) {
        super.unregister(...entries);
        entries.forEach((entry) => {
            if (this._byCity.get(entry.city()) === entry) {
                this._byCity.delete(entry.city());
            }
        });
    }
}
exports.ForcedSpecialistsRegistry = ForcedSpecialistsRegistry;
/** The specialists Culture has forced in each city, saved with the game. */
exports.forcedSpecialists = (0, Extension_1.defineExtension)('culture:forced-specialists', {
    create: () => new ForcedSpecialistsRegistry(),
    disposition: 'state',
});
// `city`'s specialists that Culture forced and that are still as they were made: none a player has since changed or
//  put to work. Those gone are forgotten, and so is the city once none is left.
const stillForced = (game, city) => {
    const registry = game.extension(exports.forcedSpecialists), forced = registry.getByCity(city);
    if (forced === null) {
        return [];
    }
    const current = game.specialists.getByCity(city);
    forced
        .specialists()
        .filter((specialist) => !current.includes(specialist))
        .forEach((specialist) => forced.remove(specialist));
    if (forced.specialists().length === 0) {
        registry.unregister(forced);
    }
    return forced.specialists();
};
/**
 * Keeps the specialists `city` has now that it didn't have `before` as Culture's doing: made of citizens its rules
 *  found no tile for, as Culture took one from them or kept one from them.
 */
const recordForced = (game, city, before) => {
    const made = game.specialists
        .getByCity(city)
        .filter((specialist) => !before.includes(specialist));
    if (made.length === 0 || city.destroyed()) {
        return;
    }
    const registry = game.extension(exports.forcedSpecialists), existing = registry.getByCity(city);
    if (existing !== null) {
        existing.add(...made);
        return;
    }
    registry.register(new ForcedSpecialists(city, made));
};
exports.recordForced = recordForced;
/**
 * Runs `reassign`, the city's rules choosing what its citizens work once Culture has taken a tile from them, and keeps
 *  any specialist it made of them as Culture's doing.
 */
const forcing = (game, city, reassign) => {
    const before = game.specialists.getByCity(city);
    reassign();
    (0, exports.recordForced)(game, city, before);
};
exports.forcing = forcing;
/**
 * Whether one of `city`'s tiles is kept from it by Culture alone: on its player's map, worked by no city, but not held
 *  by its player. A specialist made as the city grows while it has one is made for want of a tile its borders don't
 *  cover.
 */
const wantsTile = (game, city) => {
    const owners = game.extension(TileOwner_1.tileOwners);
    return city
        .tiles()
        .some((tile) => tile !== city.tile() &&
        owners.ownerOf(tile) !== city.player() &&
        game.workedTiles.getByTile(tile) === null &&
        game.playerWorlds
            .getBy('player', city.player())
            .some((playerWorld) => playerWorld.includes(tile)));
};
exports.wantsTile = wantsTile;
// Whether `city` could put a citizen to work on `tile`: one of its own tiles, on its player's map, that no city works
//  and that the rules let it work.
const workable = (game, city, tile) => tile !== city.tile() &&
    city.tiles().includes(tile) &&
    game.workedTiles.getByTile(tile) === null &&
    game.playerWorlds
        .getBy('player', city.player())
        .some((playerWorld) => playerWorld.includes(tile)) &&
    game.workedTiles.tileCanBeWorkedBy(tile, city);
/**
 * `city` has just come to hold `tile`. If Culture's borders forced any of its citizens to be specialists (`forcing`),
 *  one of them goes to work it, as a city that grows puts its new citizen to work (plugin-culture#9). Specialists a
 *  player chose, or has changed since, are left as they are.
 */
const workClaimed = (game, city, tile) => {
    if (!workable(game, city, tile)) {
        return;
    }
    const [specialist] = stillForced(game, city);
    if (specialist === undefined) {
        return;
    }
    game.extension(exports.forcedSpecialists).getByCity(city).remove(specialist);
    stillForced(game, city);
    game.specialists.unregister(specialist);
    game.workedTiles.register(new WorkedTile_1.default(tile, city));
};
exports.workClaimed = workClaimed;
/** A city gone has no specialists for Culture to put back to work. */
const forgetForced = (game, city) => {
    const registry = game.extension(exports.forcedSpecialists), forced = registry.getByCity(city);
    if (forced !== null) {
        registry.unregister(forced);
    }
};
exports.forgetForced = forgetForced;
exports.default = exports.workClaimed;
//# sourceMappingURL=specialists.js.map
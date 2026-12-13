"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.workClaimed = exports.hasFreeTile = void 0;
const WorkedTile_1 = __importDefault(require("@civ-clone/core-city/WorkedTile"));
// Whether `city` could put a citizen to work on `tile`: one of its own tiles, on its player's map, that no city works
//  and that the rules let it work.
const workable = (game, city, tile) => tile !== city.tile() &&
    game.workedTiles.getByTile(tile) === null &&
    game.playerWorlds
        .getBy('player', city.player())
        .some((playerWorld) => playerWorld.includes(tile)) &&
    game.workedTiles.tileCanBeWorkedBy(tile, city);
/**
 * Whether `city` has a tile free that one of its citizens could work: asked before its borders take in a tile, so a
 *  city that had none, and made specialists for want of one, puts one back to work on it (`workClaimed`).
 */
const hasFreeTile = (game, city) => city.tiles().some((tile) => workable(game, city, tile));
exports.hasFreeTile = hasFreeTile;
/**
 * `city` has just come to hold `tile`. If it had no tile free before (`hadFreeTile`, from `hasFreeTile`), a citizen of
 *  it made a specialist of the default kind (an Entertainer, in Civ1) for want of a tile goes to work it, as a city
 *  that grows puts its new citizen to work (plugin-culture#9). A city that had a tile free kept its specialists by
 *  choice, so they're left as they are; so are specialists of any other kind.
 */
const workClaimed = (game, city, tile, hadFreeTile) => {
    if (hadFreeTile || !city.tiles().includes(tile)) {
        return;
    }
    const [DefaultType] = game.availableSpecialists.entries();
    if (DefaultType === undefined || !workable(game, city, tile)) {
        return;
    }
    const specialist = game.specialists
        .getByCity(city)
        .find((candidate) => candidate instanceof DefaultType);
    if (specialist === undefined) {
        return;
    }
    game.specialists.unregister(specialist);
    game.workedTiles.register(new WorkedTile_1.default(tile, city));
};
exports.workClaimed = workClaimed;
exports.default = exports.workClaimed;
//# sourceMappingURL=specialists.js.map
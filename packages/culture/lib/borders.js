"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reveal = exports.found = exports.nextTile = exports.claimable = void 0;
const numbers_1 = require("../numbers");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
/**
 * Whether `city` could come to hold `tile`: no city holds it, no other player's city stands on it or works it, and it
 *  isn't too far.
 */
const claimable = (game, city, tile) => {
    if (game.extension(TileOwner_1.tileOwners).cityOf(tile) !== null) {
        return false;
    }
    if (city.tile().distanceFrom(tile) > numbers_1.MAXIMUM_DISTANCE) {
        return false;
    }
    const standing = game.cities.getByTile(tile);
    if (standing !== null && standing !== city) {
        return false;
    }
    const worked = game.workedTiles.getByTile(tile);
    return worked === null || worked.city().player() === city.player();
};
exports.claimable = claimable;
/** What `city` makes of `tile`, as it chooses which to hold next: lower is better. */
const influence = (game, city, tile) => city.tile().distanceFrom(tile) * numbers_1.INFLUENCE_DISTANCE +
    (tile.isWater() ? numbers_1.INFLUENCE_WATER : 0) +
    numbers_1.INFLUENCE_YIELD *
        tile
            .yields(city.player())
            .reduce((total, tileYield) => total + tileYield.value(), 0) +
    (city.tiles().includes(tile) ? numbers_1.INFLUENCE_WORKABLE : 0);
/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the one it makes most of, and
 *  of those alike, the first by where it is. `null` when there is none.
 */
const nextTile = (game, city) => {
    var _a, _b;
    const held = game.extension(TileOwner_1.tileOwners).tilesOf(city), seen = new Set(held), candidates = [];
    held.forEach((tile) => tile.getNeighbours().forEach((neighbour) => {
        if (seen.has(neighbour)) {
            return;
        }
        seen.add(neighbour);
        if ((0, exports.claimable)(game, city, neighbour)) {
            candidates.push(neighbour);
        }
    }));
    return ((_b = (_a = candidates
        .map((tile) => ({ tile, cost: influence(game, city, tile) }))
        .sort((a, b) => a.cost - b.cost || a.tile.y() - b.tile.y() || a.tile.x() - b.tile.x())[0]) === null || _a === void 0 ? void 0 : _a.tile) !== null && _b !== void 0 ? _b : null);
};
exports.nextTile = nextTile;
/**
 * `city` holds its own tile, taken from whoever held it, and those beside it that it could hold: as it is founded,
 *  or for a city from before the game had territory.
 */
const found = (game, city) => {
    const owners = game.extension(TileOwner_1.tileOwners);
    if (owners.cityOf(city.tile()) !== city) {
        owners.release(city.tile());
        owners.claim(city.tile(), city);
    }
    city
        .tile()
        .getNeighbours()
        .filter((tile) => (0, exports.claimable)(game, city, tile))
        .forEach((tile) => owners.claim(tile, city));
};
exports.found = found;
/**
 * `player` sees `tiles`, which its cities hold (plugin-culture#14): a square its borders take in is on its map, as in
 *  Civilization V. Only squares not seen before are told of. A player with no map, as the barbarians may be, sees none.
 */
const reveal = (game, player, tiles) => {
    const playerWorld = game.playerWorlds
        .getBy('player', player)
        .find((candidate) => candidate.player() === player);
    if (playerWorld === undefined) {
        return;
    }
    const unseen = tiles.filter((tile) => !playerWorld.includes(tile));
    if (unseen.length > 0) {
        playerWorld.register(...unseen);
    }
};
exports.reveal = reveal;
//# sourceMappingURL=borders.js.map
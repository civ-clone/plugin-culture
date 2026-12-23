"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reveal = exports.found = exports.nextTile = exports.frontier = exports.byValue = exports.yieldValue = exports.tileValue = exports.claimable = void 0;
const BorderTileValue_1 = __importDefault(require("../Rules/BorderTileValue"));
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
/**
 * What `tile` is worth to `city`: the `BorderTileValue` rules' values, summed. The add-on's own is the yield the city
 *  would get from working it.
 */
const tileValue = (game, city, tile) => game.rules
    .process(BorderTileValue_1.default, city, tile)
    .reduce((total, value) => typeof value === 'number' && Number.isFinite(value)
    ? total + value
    : total, 0);
exports.tileValue = tileValue;
/**
 * The yield `city` would get from working `tile`, whatever its kinds: the add-on's own `BorderTileValue`. Nothing for a
 *  tile the city can't work, one beyond its own tiles (`City#tiles`), as Civ1's and Civ2's cities can't work the
 *  ring past their fat cross: another rule can still give such a tile worth, for a resource, say.
 */
const yieldValue = (city, tile) => {
    var _a;
    return ((_a = city.tiles()) === null || _a === void 0 ? void 0 : _a.includes(tile)) === true
        ? city
            .tileYields(tile)
            .reduce((total, tileYield) => total + tileYield.value(), 0)
        : 0;
};
exports.yieldValue = yieldValue;
/**
 * `tiles` in the order `city` would take them, best first: worth most to the city (`tileValue`);
 *  of those alike, land before water; then nearer the city; then by where it is, `y` then `x`. Not Civilization V's
 *  plot influence, which weighs distance first: a city takes what it would work, as I asked for it.
 */
const byValue = (game, city, tiles) => tiles
    .map((tile) => ({
    tile,
    value: (0, exports.tileValue)(game, city, tile),
    water: tile.isWater() ? 1 : 0,
    distance: city.tile().distanceFrom(tile),
}))
    .sort((a, b) => b.value - a.value ||
    a.water - b.water ||
    a.distance - b.distance ||
    a.tile.y() - b.tile.y() ||
    a.tile.x() - b.tile.x())
    .map(({ tile }) => tile);
exports.byValue = byValue;
/** The tiles beside `city`'s territory that it could hold, each once. */
const frontier = (game, city) => {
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
    return candidates;
};
exports.frontier = frontier;
/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the best (`byValue`). `null` when
 *  there is none.
 */
const nextTile = (game, city) => { var _a; return (_a = (0, exports.byValue)(game, city, (0, exports.frontier)(game, city))[0]) !== null && _a !== void 0 ? _a : null; };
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
 * `player` sees `tiles`, which its cities hold (plugin-culture#14), and the ring of tiles round them
 *  (web-renderer#2333): a player sees one tile past its borders, as in Civilization V. Only tiles not seen before are
 *  told of, each once. A player with no map, as the barbarians may be, sees none.
 */
const reveal = (game, player, tiles) => {
    const playerWorld = game.playerWorlds
        .getBy('player', player)
        .find((candidate) => candidate.player() === player);
    if (playerWorld === undefined) {
        return;
    }
    const seen = new Set(tiles.flatMap((tile) => [tile, ...tile.getNeighbours()])), unseen = Array.from(seen).filter((tile) => !playerWorld.includes(tile));
    if (unseen.length > 0) {
        playerWorld.register(...unseen);
    }
};
exports.reveal = reveal;
//# sourceMappingURL=borders.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openHuts = exports.outcomes = exports.opening = exports.borderVisitor = void 0;
/**
 * What enters a hut that a city's borders take in, in place of a unit: the rules' hut outcomes ask only who entered it
 *  and where (`player()` and `tile()`), and whether it is one of the units that scatter a hut, which this is not. It is
 *  no unit, so nothing registers it: an outcome that gives a unit gives one of the rules' own, on the hut's square.
 */
const borderVisitor = (player, tile) => ({
    player: () => player,
    tile: () => tile,
    city: () => null,
    destroyed: () => false,
});
exports.borderVisitor = borderVisitor;
// The huts a city's borders are opening, and the outcome each gave, as the rules performed it (`ActionPerformed`), for
//  what tells the player: kept only while the hut is being opened.
exports.opening = new WeakSet(), exports.outcomes = new WeakMap();
/**
 * Each hut on `tiles` opens for `city`'s player, with whatever outcome the game's own rules give a unit of theirs that
 *  entered it, and the engine's listeners are told (`culture:hut-claimed`): a city's borders take in a hut as Settlers
 *  stopping by it would. The hut goes whatever its outcome. A barbarian city's borders scatter it, as a barbarian unit
 *  does.
 */
const openHuts = (game, city, tiles, scatters) => tiles.forEach((tile) => {
    var _a;
    const goodyHut = game.goodyHuts.getByTile(tile);
    if (goodyHut === null) {
        return;
    }
    if (scatters(city.player())) {
        game.goodyHuts.unregister(goodyHut);
        return;
    }
    exports.opening.add(goodyHut);
    try {
        goodyHut.process((0, exports.borderVisitor)(city.player(), tile));
    }
    finally {
        exports.opening.delete(goodyHut);
    }
    // Whatever the rules did, the hut is gone: one whose rules didn't take it away would be opened again each turn.
    if (game.goodyHuts.getByTile(tile) === goodyHut) {
        game.goodyHuts.unregister(goodyHut);
    }
    game.engine.emit('culture:hut-claimed', goodyHut, city, (_a = exports.outcomes.get(goodyHut)) !== null && _a !== void 0 ? _a : null);
    exports.outcomes.delete(goodyHut);
});
exports.openHuts = openHuts;
exports.default = exports.openHuts;
//# sourceMappingURL=huts.js.map
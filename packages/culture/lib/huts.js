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
// A hut taken away, and the page told, so its square is drawn without it: the sets' own outcomes tell it as they
//  are performed.
const remove = (game, goodyHut) => {
    game.goodyHuts.unregister(goodyHut);
    game.engine.emit('goody-hut:removed', goodyHut);
};
/**
 * Each hut on `tiles` opens for `city`'s player, with whatever outcome the game's own rules give a unit of theirs that
 *  entered it, and the engine's listeners are told (`culture:hut-claimed`, with the hut, the city, the outcome and the
 *  units standing on it as it opened): a city's borders take in a hut as Settlers stopping by it would. The hut goes whatever its outcome. A barbarian city's borders scatter it, as a barbarian unit
 *  does.
 */
const openHuts = (game, city, tiles, scatters) => tiles.forEach((tile) => {
    var _a;
    const goodyHut = game.goodyHuts.getByTile(tile);
    if (goodyHut === null) {
        return;
    }
    if (scatters(city.player())) {
        remove(game, goodyHut);
        return;
    }
    // Not while another player's unit stands on it (a barbarian, or an aircraft that passes over huts): what the hut
    //  gives would be put beside it. It opens at the start of a later turn, once the square is clear.
    if (game.units
        .getByTile(tile)
        .some((unit) => unit.player() !== city.player())) {
        return;
    }
    // The units on it as it opens, before an outcome puts any there: those the renderer's own notice of the outcome
    //  is told to (plugin-culture#16).
    const present = game.units.getByTile(tile);
    exports.opening.add(goodyHut);
    try {
        goodyHut.process((0, exports.borderVisitor)(city.player(), tile));
    }
    finally {
        exports.opening.delete(goodyHut);
    }
    // Whatever the rules did, the hut is gone: one whose rules didn't take it away would be opened again each turn.
    if (game.goodyHuts.getByTile(tile) === goodyHut) {
        remove(game, goodyHut);
    }
    game.engine.emit('culture:hut-claimed', goodyHut, city, (_a = exports.outcomes.get(goodyHut)) !== null && _a !== void 0 ? _a : null, present);
    exports.outcomes.delete(goodyHut);
});
exports.openHuts = openHuts;
exports.default = exports.openHuts;
//# sourceMappingURL=huts.js.map
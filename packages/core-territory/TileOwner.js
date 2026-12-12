"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tileOwners = exports.TileOwnerRegistry = exports.TileOwner = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/**
 * A tile held by a city, and so by the city's player: its territory. Whoever holds the city holds the tile, so a city
 *  taken takes its territory with it.
 */
class TileOwner extends DataObject_1.DataObject {
    constructor(tile, city) {
        super();
        this._city = city;
        this._tile = tile;
        this.addKey('city', 'tile');
    }
    city() {
        return this._city;
    }
    player() {
        return this._city.player();
    }
    tile() {
        return this._tile;
    }
}
exports.TileOwner = TileOwner;
/** Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. */
class TileOwnerRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(TileOwner);
        this._byCity = new Map();
        this._byTile = new Map();
    }
    /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
    claim(tile, city) {
        const existing = this._byTile.get(tile);
        if (existing !== undefined) {
            return existing.city() === city;
        }
        this.register(new TileOwner(tile, city));
        return true;
    }
    /** The city holding `tile`, if any does. */
    cityOf(tile) {
        var _a, _b;
        return (_b = (_a = this._byTile.get(tile)) === null || _a === void 0 ? void 0 : _a.city()) !== null && _b !== void 0 ? _b : null;
    }
    /** The player holding `tile`, through one of their cities, if any does. */
    ownerOf(tile) {
        var _a, _b;
        return (_b = (_a = this._byTile.get(tile)) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null;
    }
    register(...owners) {
        owners.forEach((owner) => {
            var _a;
            if (this._byTile.has(owner.tile())) {
                throw new TypeError(`Tile ${owner.tile().x()}, ${owner.tile().y()} is already held.`);
            }
            super.register(owner);
            this._byTile.set(owner.tile(), owner);
            const ofCity = (_a = this._byCity.get(owner.city())) !== null && _a !== void 0 ? _a : [];
            ofCity.push(owner);
            this._byCity.set(owner.city(), ofCity);
        });
    }
    /** `tile` is no longer held, by any city. */
    release(tile) {
        const existing = this._byTile.get(tile);
        if (existing !== undefined) {
            this.unregister(existing);
        }
    }
    /** Every tile `city` holds. */
    releaseCity(city) {
        var _a;
        this.unregister(...((_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : []));
    }
    /** The tiles `city` holds, in the order it came to hold them. */
    tilesOf(city) {
        var _a;
        return ((_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : []).map((owner) => owner.tile());
    }
    unregister(...owners) {
        owners.forEach((owner) => {
            var _a;
            if (this._byTile.get(owner.tile()) !== owner) {
                return;
            }
            super.unregister(owner);
            this._byTile.delete(owner.tile());
            const ofCity = ((_a = this._byCity.get(owner.city())) !== null && _a !== void 0 ? _a : []).filter((candidate) => candidate !== owner);
            if (ofCity.length > 0) {
                this._byCity.set(owner.city(), ofCity);
            }
            else {
                this._byCity.delete(owner.city());
            }
        });
    }
}
exports.TileOwnerRegistry = TileOwnerRegistry;
/** Who holds each tile, saved with the game. */
exports.tileOwners = (0, Extension_1.defineExtension)('core-territory:owners', {
    create: () => new TileOwnerRegistry(),
    disposition: 'state',
});
exports.default = TileOwner;
//# sourceMappingURL=TileOwner.js.map
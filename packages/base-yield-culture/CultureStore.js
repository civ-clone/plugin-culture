"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cultureStores = exports.CultureStoreRegistry = exports.CultureStore = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/** How much culture a city has gathered, and how many tiles it has spent culture on. */
class CultureStore extends DataObject_1.DataObject {
    constructor(city, value = 0, spentOn = 0) {
        super();
        this._city = city;
        this._spentOn = spentOn;
        this._value = value;
        this.addKey('city', 'spentOn', 'value');
    }
    add(value) {
        this._value += value;
    }
    city() {
        return this._city;
    }
    /** How many times culture has been spent from the store: the tiles it has bought the city. */
    spentOn() {
        return this._spentOn;
    }
    /** Takes `value` from the store, if it has that much, counting it as one more spent. Returns whether it did. */
    spend(value) {
        if (value > this._value) {
            return false;
        }
        this._value -= value;
        this._spentOn++;
        return true;
    }
    value() {
        return this._value;
    }
}
exports.CultureStore = CultureStore;
class CultureStoreRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(CultureStore);
        this._byCity = new Map();
    }
    /** The city's store, if it has one yet. */
    getByCity(city) {
        var _a;
        return (_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : null;
    }
    /** The city's store, made the first time it is asked for, so a city from before has one too. */
    forCity(city) {
        const existing = this._byCity.get(city);
        if (existing !== undefined) {
            return existing;
        }
        const store = new CultureStore(city);
        this.register(store);
        return store;
    }
    register(...stores) {
        super.register(...stores);
        stores.forEach((store) => this._byCity.set(store.city(), store));
    }
    unregister(...stores) {
        super.unregister(...stores);
        stores.forEach((store) => {
            if (this._byCity.get(store.city()) === store) {
                this._byCity.delete(store.city());
            }
        });
    }
}
exports.CultureStoreRegistry = CultureStoreRegistry;
/** Each city's culture, saved with the game. */
exports.cultureStores = (0, Extension_1.defineExtension)('base-yield-culture:stores', {
    create: () => new CultureStoreRegistry(),
    disposition: 'state',
});
exports.default = CultureStore;
//# sourceMappingURL=CultureStore.js.map
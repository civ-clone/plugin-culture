import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** How much culture a city has gathered, and how many tiles it has spent culture on. */
export class CultureStore extends DataObject {
  private _city: City;
  private _spentOn: number;
  private _value: number;

  constructor(city: City, value: number = 0, spentOn: number = 0) {
    super();

    this._city = city;
    this._spentOn = spentOn;
    this._value = value;

    this.addKey('city', 'spentOn', 'value');
  }

  add(value: number): void {
    this._value += value;
  }

  city(): City {
    return this._city;
  }

  /** How many times culture has been spent from the store: the tiles it has bought the city. */
  spentOn(): number {
    return this._spentOn;
  }

  /** Takes `value` from the store, if it has that much, counting it as one more spent. Returns whether it did. */
  spend(value: number): boolean {
    if (value > this._value) {
      return false;
    }

    this._value -= value;
    this._spentOn++;

    return true;
  }

  value(): number {
    return this._value;
  }
}

export class CultureStoreRegistry extends EntityRegistry<CultureStore> {
  private _byCity = new Map<City, CultureStore>();

  constructor() {
    super(CultureStore);
  }

  /** The city's store, if it has one yet. */
  getByCity(city: City): CultureStore | null {
    return this._byCity.get(city) ?? null;
  }

  /** The city's store, made the first time it is asked for, so a city from before has one too. */
  forCity(city: City): CultureStore {
    const existing = this._byCity.get(city);

    if (existing !== undefined) {
      return existing;
    }

    const store = new CultureStore(city);

    this.register(store);

    return store;
  }

  register(...stores: CultureStore[]): void {
    super.register(...stores);

    stores.forEach((store) => this._byCity.set(store.city(), store));
  }

  unregister(...stores: CultureStore[]): void {
    super.unregister(...stores);

    stores.forEach((store) => {
      if (this._byCity.get(store.city()) === store) {
        this._byCity.delete(store.city());
      }
    });
  }
}

/** Each city's culture, saved with the game. */
export const cultureStores = defineExtension('base-yield-culture:stores', {
  create: () => new CultureStoreRegistry(),
  disposition: 'state',
});

export default CultureStore;

import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
/** How much culture a city has gathered, and how many tiles it has spent culture on. */
export declare class CultureStore extends DataObject {
  private _city;
  private _spentOn;
  private _value;
  constructor(city: City, value?: number, spentOn?: number);
  add(value: number): void;
  city(): City;
  /** How many times culture has been spent from the store: the tiles it has bought the city. */
  spentOn(): number;
  /** Takes `value` from the store, if it has that much, counting it as one more spent. Returns whether it did. */
  spend(value: number): boolean;
  value(): number;
}
export declare class CultureStoreRegistry extends EntityRegistry<CultureStore> {
  private _byCity;
  constructor();
  /** The city's store, if it has one yet. */
  getByCity(city: City): CultureStore | null;
  /** The city's store, made the first time it is asked for, so a city from before has one too. */
  forCity(city: City): CultureStore;
  register(...stores: CultureStore[]): void;
  unregister(...stores: CultureStore[]): void;
}
/** Each city's culture, saved with the game. */
export declare const cultureStores: import('@civ-clone/core-game/Extension').Extension<CultureStoreRegistry>;
export default CultureStore;

import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
/**
 * A tile held by a city, and so by the city's player: its territory. Whoever holds the city holds the tile, so a city
 *  taken takes its territory with it.
 */
export declare class TileOwner extends DataObject {
    private _city;
    private _tile;
    constructor(tile: Tile, city: City);
    city(): City;
    player(): Player;
    tile(): Tile;
}
/** Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. */
export declare class TileOwnerRegistry extends EntityRegistry<TileOwner> {
    private _byCity;
    private _byTile;
    constructor();
    /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
    claim(tile: Tile, city: City): boolean;
    /** The city holding `tile`, if any does. */
    cityOf(tile: Tile): City | null;
    /** The player holding `tile`, through one of their cities, if any does. */
    ownerOf(tile: Tile): Player | null;
    register(...owners: TileOwner[]): void;
    /** `tile` is no longer held, by any city. */
    release(tile: Tile): void;
    /** Every tile `city` holds. */
    releaseCity(city: City): void;
    /** The tiles `city` holds, in the order it came to hold them. */
    tilesOf(city: City): Tile[];
    unregister(...owners: TileOwner[]): void;
}
/** Who holds each tile, saved with the game. */
export declare const tileOwners: import("@civ-clone/core-game/Extension").Extension<TileOwnerRegistry>;
export default TileOwner;

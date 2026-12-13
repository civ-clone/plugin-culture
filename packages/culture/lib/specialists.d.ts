import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Game from '@civ-clone/core-game/Game';
import Specialist from '@civ-clone/core-city/Specialist';
import { SpecialistRegistry } from '@civ-clone/core-city/SpecialistRegistry';
import Tile from '@civ-clone/core-world/Tile';
/**
 * The specialists a city's rules made of its citizens because Culture's borders left them no tile (plugin-culture#9):
 *  those made as a tile they worked stopped being their player's, or as the city grew with tiles round it its player
 *  doesn't hold. Kept by the specialist, not counted, so one a player has since changed, or put to work, is theirs.
 */
export declare class ForcedSpecialists extends DataObject {
  private _city;
  private _specialists;
  constructor(city: City, specialists?: Specialist[]);
  add(...specialists: Specialist[]): void;
  city(): City;
  remove(specialist: Specialist): void;
  /** Keeps only the specialists `keep` says to. */
  retain(keep: (specialist: Specialist) => boolean): void;
  specialists(): Specialist[];
}
export declare class ForcedSpecialistsRegistry extends EntityRegistry<ForcedSpecialists> {
  private _byCity;
  private _specialists;
  constructor(specialists: SpecialistRegistry);
  /**
   * Each city's, of the specialists still as Culture forced them: one a player has since changed or put to work, or
   *  that its city's rules have taken away, is forgotten, so a save holds none that's gone, and a city with none left
   *  is forgotten too.
   */
  entries(): ForcedSpecialists[];
  /** The city's, if Culture has forced any of its citizens to be specialists that are still as it forced them. */
  getByCity(city: City): ForcedSpecialists | null;
  private prune;
  register(...entries: ForcedSpecialists[]): void;
  unregister(...entries: ForcedSpecialists[]): void;
}
/** The specialists Culture has forced in each city, saved with the game. */
export declare const forcedSpecialists: import('@civ-clone/core-game/Extension').Extension<ForcedSpecialistsRegistry>;
/**
 * Keeps the specialists `city` has now that it didn't have `before` as Culture's doing: made of citizens its rules
 *  found no tile for, as Culture took one from them or kept one from them.
 */
export declare const recordForced: (
  game: Game,
  city: City,
  before: Specialist[]
) => void;
/**
 * Runs `reassign`, the city's rules choosing what its citizens work once Culture has taken a tile from them, and keeps
 *  any specialist it made of them as Culture's doing.
 */
export declare const forcing: (
  game: Game,
  city: City,
  reassign: () => void
) => void;
/**
 * Whether one of `city`'s tiles is kept from it by Culture alone: on its player's map, worked by no city, but not held
 *  by its player. A specialist made as the city grows while it has one is made for want of a tile its borders don't
 *  cover.
 */
export declare const wantsTile: (game: Game, city: City) => boolean;
/**
 * `city` has just come to hold `tile`. If Culture's borders forced any of its citizens to be specialists (`forcing`),
 *  one of them goes to work it, as a city that grows puts its new citizen to work (plugin-culture#9). Specialists a
 *  player chose, or has changed since, are left as they are.
 */
export declare const workClaimed: (game: Game, city: City, tile: Tile) => void;
/** A city gone has no specialists for Culture to put back to work. */
export declare const forgetForced: (game: Game, city: City) => void;
export default workClaimed;

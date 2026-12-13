import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Game from '@civ-clone/core-game/Game';
import Specialist from '@civ-clone/core-city/Specialist';
import Tile from '@civ-clone/core-world/Tile';
import WorkedTile from '@civ-clone/core-city/WorkedTile';
import { defineExtension } from '@civ-clone/core-game/Extension';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

/**
 * The specialists a city's rules made of its citizens because Culture's borders left them no tile (plugin-culture#9):
 *  those made as a tile they worked stopped being their player's, or as the city grew with tiles round it its player
 *  doesn't hold. Kept by the specialist, not counted, so one a player has since changed, or put to work, is theirs.
 */
export class ForcedSpecialists extends DataObject {
  private _city: City;
  private _specialists: Specialist[];

  constructor(city: City, specialists: Specialist[] = []) {
    super();

    this._city = city;
    this._specialists = specialists;

    this.addKey('city', 'specialists');
  }

  add(...specialists: Specialist[]): void {
    this._specialists.push(...specialists);
  }

  city(): City {
    return this._city;
  }

  remove(specialist: Specialist): void {
    this._specialists = this._specialists.filter(
      (candidate: Specialist): boolean => candidate !== specialist
    );
  }

  specialists(): Specialist[] {
    return this._specialists.slice();
  }
}

export class ForcedSpecialistsRegistry extends EntityRegistry<ForcedSpecialists> {
  private _byCity = new Map<City, ForcedSpecialists>();

  constructor() {
    super(ForcedSpecialists);
  }

  /** The city's, if Culture has forced any of its citizens to be specialists. */
  getByCity(city: City): ForcedSpecialists | null {
    return this._byCity.get(city) ?? null;
  }

  register(...entries: ForcedSpecialists[]): void {
    super.register(...entries);

    entries.forEach((entry) => this._byCity.set(entry.city(), entry));
  }

  unregister(...entries: ForcedSpecialists[]): void {
    super.unregister(...entries);

    entries.forEach((entry) => {
      if (this._byCity.get(entry.city()) === entry) {
        this._byCity.delete(entry.city());
      }
    });
  }
}

/** The specialists Culture has forced in each city, saved with the game. */
export const forcedSpecialists = defineExtension('culture:forced-specialists', {
  create: () => new ForcedSpecialistsRegistry(),
  disposition: 'state',
});

// `city`'s specialists that Culture forced and that are still as they were made: none a player has since changed or
//  put to work. Those gone are forgotten, and so is the city once none is left.
const stillForced = (game: Game, city: City): Specialist[] => {
  const registry = game.extension(forcedSpecialists),
    forced = registry.getByCity(city);

  if (forced === null) {
    return [];
  }

  const current = game.specialists.getByCity(city);

  forced
    .specialists()
    .filter((specialist: Specialist): boolean => !current.includes(specialist))
    .forEach((specialist: Specialist): void => forced.remove(specialist));

  if (forced.specialists().length === 0) {
    registry.unregister(forced);
  }

  return forced.specialists();
};

/**
 * Keeps the specialists `city` has now that it didn't have `before` as Culture's doing: made of citizens its rules
 *  found no tile for, as Culture took one from them or kept one from them.
 */
export const recordForced = (
  game: Game,
  city: City,
  before: Specialist[]
): void => {
  const made = game.specialists
    .getByCity(city)
    .filter((specialist: Specialist): boolean => !before.includes(specialist));

  if (made.length === 0 || city.destroyed()) {
    return;
  }

  const registry = game.extension(forcedSpecialists),
    existing = registry.getByCity(city);

  if (existing !== null) {
    existing.add(...made);

    return;
  }

  registry.register(new ForcedSpecialists(city, made));
};

/**
 * Runs `reassign`, the city's rules choosing what its citizens work once Culture has taken a tile from them, and keeps
 *  any specialist it made of them as Culture's doing.
 */
export const forcing = (game: Game, city: City, reassign: () => void): void => {
  const before = game.specialists.getByCity(city);

  reassign();
  recordForced(game, city, before);
};

/**
 * Whether one of `city`'s tiles is kept from it by Culture alone: on its player's map, worked by no city, but not held
 *  by its player. A specialist made as the city grows while it has one is made for want of a tile its borders don't
 *  cover.
 */
export const wantsTile = (game: Game, city: City): boolean => {
  const owners = game.extension(tileOwners);

  return city
    .tiles()
    .some(
      (tile: Tile): boolean =>
        tile !== city.tile() &&
        owners.ownerOf(tile) !== city.player() &&
        game.workedTiles.getByTile(tile) === null &&
        game.playerWorlds
          .getBy('player', city.player())
          .some((playerWorld) => playerWorld.includes(tile))
    );
};

// Whether `city` could put a citizen to work on `tile`: one of its own tiles, on its player's map, that no city works
//  and that the rules let it work.
const workable = (game: Game, city: City, tile: Tile): boolean =>
  tile !== city.tile() &&
  city.tiles().includes(tile) &&
  game.workedTiles.getByTile(tile) === null &&
  game.playerWorlds
    .getBy('player', city.player())
    .some((playerWorld) => playerWorld.includes(tile)) &&
  game.workedTiles.tileCanBeWorkedBy(tile, city);

/**
 * `city` has just come to hold `tile`. If Culture's borders forced any of its citizens to be specialists (`forcing`),
 *  one of them goes to work it, as a city that grows puts its new citizen to work (plugin-culture#9). Specialists a
 *  player chose, or has changed since, are left as they are.
 */
export const workClaimed = (game: Game, city: City, tile: Tile): void => {
  if (!workable(game, city, tile)) {
    return;
  }

  const [specialist] = stillForced(game, city);

  if (specialist === undefined) {
    return;
  }

  game.extension(forcedSpecialists).getByCity(city)!.remove(specialist);
  stillForced(game, city);
  game.specialists.unregister(specialist);
  game.workedTiles.register(new WorkedTile(tile, city));
};

/** A city gone has no specialists for Culture to put back to work. */
export const forgetForced = (game: Game, city: City): void => {
  const registry = game.extension(forcedSpecialists),
    forced = registry.getByCity(city);

  if (forced !== null) {
    registry.unregister(forced);
  }
};

export default workClaimed;

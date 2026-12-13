import {
  INFLUENCE_DISTANCE,
  INFLUENCE_WATER,
  INFLUENCE_WORKABLE,
  INFLUENCE_YIELD,
  MAXIMUM_DISTANCE,
} from '../numbers';
import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import Game from '@civ-clone/core-game/Game';
import Tile from '@civ-clone/core-world/Tile';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';

/**
 * Whether `city` could come to hold `tile`: no city holds it, no other player's city stands on it or works it, and it
 *  isn't too far.
 */
export const claimable = (game: Game, city: City, tile: Tile): boolean => {
  if (game.extension(tileOwners).cityOf(tile) !== null) {
    return false;
  }

  if (city.tile().distanceFrom(tile) > MAXIMUM_DISTANCE) {
    return false;
  }

  const standing = game.cities.getByTile(tile);

  if (standing !== null && standing !== city) {
    return false;
  }

  const worked = game.workedTiles.getByTile(tile);

  return worked === null || worked.city().player() === city.player();
};

/** What `city` makes of `tile`, as it chooses which to hold next: lower is better. */
const influence = (game: Game, city: City, tile: Tile): number =>
  city.tile().distanceFrom(tile) * INFLUENCE_DISTANCE +
  (tile.isWater() ? INFLUENCE_WATER : 0) +
  INFLUENCE_YIELD *
    tile
      .yields(city.player())
      .reduce((total, tileYield) => total + tileYield.value(), 0) +
  (city.tiles().includes(tile) ? INFLUENCE_WORKABLE : 0);

/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the one it makes most of, and
 *  of those alike, the first by where it is. `null` when there is none.
 */
export const nextTile = (game: Game, city: City): Tile | null => {
  const held = game.extension(tileOwners).tilesOf(city),
    seen = new Set<Tile>(held),
    candidates: Tile[] = [];

  held.forEach((tile) =>
    tile.getNeighbours().forEach((neighbour) => {
      if (seen.has(neighbour)) {
        return;
      }

      seen.add(neighbour);

      if (claimable(game, city, neighbour)) {
        candidates.push(neighbour);
      }
    })
  );

  return (
    candidates
      .map((tile) => ({ tile, cost: influence(game, city, tile) }))
      .sort(
        (a, b) =>
          a.cost - b.cost || a.tile.y() - b.tile.y() || a.tile.x() - b.tile.x()
      )[0]?.tile ?? null
  );
};

/**
 * `city` holds its own tile, taken from whoever held it, and those beside it that it could hold: as it is founded,
 *  or for a city from before the game had territory.
 */
export const found = (game: Game, city: City): void => {
  const owners = game.extension(tileOwners);

  if (owners.cityOf(city.tile()) !== city) {
    owners.release(city.tile());
    owners.claim(city.tile(), city);
  }

  city
    .tile()
    .getNeighbours()
    .filter((tile) => claimable(game, city, tile))
    .forEach((tile) => owners.claim(tile, city));
};

/**
 * `player` sees `tiles`, which its cities hold (plugin-culture#14): a square its borders take in is on its map, as in
 *  Civilization V. Only squares not seen before are told of. A player with no map, as the barbarians may be, sees none.
 */
export const reveal = (game: Game, player: Player, tiles: Tile[]): void => {
  const playerWorld = game.playerWorlds
    .getBy('player', player)
    .find((candidate) => candidate.player() === player);

  if (playerWorld === undefined) {
    return;
  }

  const unseen = tiles.filter((tile) => !playerWorld.includes(tile));

  if (unseen.length > 0) {
    playerWorld.register(...unseen);
  }
};

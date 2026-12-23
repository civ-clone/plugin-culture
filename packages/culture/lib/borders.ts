import BorderTileValue from '../Rules/BorderTileValue';
import { MAXIMUM_DISTANCE } from '../numbers';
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

/**
 * What `tile` is worth to `city`: the `BorderTileValue` rules' values, summed. The add-on's own is the yield the city
 *  would get from working it.
 */
export const tileValue = (game: Game, city: City, tile: Tile): number =>
  game.rules
    .process(BorderTileValue, city, tile)
    .reduce(
      (total: number, value: unknown): number =>
        typeof value === 'number' && Number.isFinite(value)
          ? total + value
          : total,
      0
    );

/**
 * The yield `city` would get from working `tile`, whatever its kinds: the add-on's own `BorderTileValue`. Nothing for a
 *  tile the city can't work, one beyond its own tiles (`City#tiles`), as Civ1's and Civ2's cities can't work the
 *  ring past their fat cross: another rule can still give such a tile worth, for a resource, say.
 */
export const yieldValue = (city: City, tile: Tile): number =>
  city.tiles()?.includes(tile) === true
    ? city
        .tileYields(tile)
        .reduce((total, tileYield) => total + tileYield.value(), 0)
    : 0;

/**
 * `tiles` in the order `city` would take them, best first: worth most to the city (`tileValue`);
 *  of those alike, land before water; then nearer the city; then by where it is, `y` then `x`. Not Civilization V's
 *  plot influence, which weighs distance first: a city takes what it would work, as I asked for it.
 */
export const byValue = (game: Game, city: City, tiles: Tile[]): Tile[] =>
  tiles
    .map((tile) => ({
      tile,
      value: tileValue(game, city, tile),
      water: tile.isWater() ? 1 : 0,
      distance: city.tile().distanceFrom(tile),
    }))
    .sort(
      (a, b) =>
        b.value - a.value ||
        a.water - b.water ||
        a.distance - b.distance ||
        a.tile.y() - b.tile.y() ||
        a.tile.x() - b.tile.x()
    )
    .map(({ tile }) => tile);

/** The tiles beside `city`'s territory that it could hold, each once. */
export const frontier = (game: Game, city: City): Tile[] => {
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

  return candidates;
};

/**
 * The tile `city` would hold next: of those beside its territory that it could hold, the best (`byValue`). `null` when
 *  there is none.
 */
export const nextTile = (game: Game, city: City): Tile | null =>
  byValue(game, city, frontier(game, city))[0] ?? null;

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
 * `player` sees `tiles`, which its cities hold (plugin-culture#14), and the ring of tiles round them
 *  (web-renderer#2333): a player sees one tile past its borders, as in Civilization V. Only tiles not seen before are
 *  told of, each once. A player with no map, as the barbarians may be, sees none.
 */
export const reveal = (game: Game, player: Player, tiles: Tile[]): void => {
  const playerWorld = game.playerWorlds
    .getBy('player', player)
    .find((candidate) => candidate.player() === player);

  if (playerWorld === undefined) {
    return;
  }

  const seen = new Set<Tile>(
      tiles.flatMap((tile) => [tile, ...tile.getNeighbours()])
    ),
    unseen = Array.from(seen).filter((tile) => !playerWorld.includes(tile));

  if (unseen.length > 0) {
    playerWorld.register(...unseen);
  }
};

import Action from '@civ-clone/core-goody-hut/Action';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';

/**
 * What enters a hut that a city's borders take in, in place of a unit: the rules' hut outcomes ask only who entered it
 *  and where (`player()` and `tile()`), and whether it is one of the units that scatter a hut, which this is not. It is
 *  no unit, so nothing registers it: an outcome that gives a unit gives one of the rules' own, on the hut's square.
 */
export const borderVisitor = (player: Player, tile: Tile): Unit =>
  ({
    player: (): Player => player,
    tile: (): Tile => tile,
    city: (): null => null,
    destroyed: (): boolean => false,
  } as unknown as Unit);

// The huts a city's borders are opening, and the outcome each gave, as the rules performed it (`ActionPerformed`), for
//  what tells the player: kept only while the hut is being opened.
export const opening = new WeakSet<GoodyHut>(),
  outcomes = new WeakMap<GoodyHut, Action>();

// A hut taken away, and the page told, so its square is drawn without it: the sets' own outcomes tell it as they
//  are performed.
const remove = (game: Game, goodyHut: GoodyHut): void => {
  game.goodyHuts.unregister(goodyHut);
  game.engine.emit('goody-hut:removed', goodyHut);
};

/**
 * Each hut on `tiles` opens for `city`'s player, with whatever outcome the game's own rules give a unit of theirs that
 *  entered it, and the engine's listeners are told (`culture:hut-claimed`, with the hut, the city, the outcome and the
 *  units standing on it as it opened): a city's borders take in a hut as Settlers stopping by it would. The hut goes whatever its outcome. A barbarian city's borders scatter it, as a barbarian unit
 *  does.
 */
export const openHuts = (
  game: Game,
  city: City,
  tiles: Tile[],
  scatters: (player: Player) => boolean
): void =>
  tiles.forEach((tile: Tile): void => {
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
    if (
      game.units
        .getByTile(tile)
        .some((unit): boolean => unit.player() !== city.player())
    ) {
      return;
    }

    // The units on it as it opens, before an outcome puts any there: those the renderer's own notice of the outcome
    //  is told to (plugin-culture#16).
    const present = game.units.getByTile(tile);

    opening.add(goodyHut);

    try {
      goodyHut.process(borderVisitor(city.player(), tile));
    } finally {
      opening.delete(goodyHut);
    }

    // Whatever the rules did, the hut is gone: one whose rules didn't take it away would be opened again each turn.
    if (game.goodyHuts.getByTile(tile) === goodyHut) {
      remove(game, goodyHut);
    }

    game.engine.emit(
      'culture:hut-claimed',
      goodyHut,
      city,
      outcomes.get(goodyHut) ?? null,
      present
    );
    outcomes.delete(goodyHut);
  });

export default openHuts;

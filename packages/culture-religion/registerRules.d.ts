import { BeliefType } from '@civ-clone/core-religion/Belief';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/** What these rules read of a game's religions: Religion's state of the game, or a stand-in for it in a test. */
export type Religions = {
  /** The belief `player`'s pantheon holds, if they have one. */
  pantheonBelief(player: Player): BeliefType | null;
  /** Whether `city` follows a religion that holds `belief`. */
  follows(city: City, belief: BeliefType): boolean;
  /** Whether `city` is a religion's holy city. */
  holyCity(city: City): boolean;
};
/** What `game`'s religions are, as Religion's state of the game has them: none, until Religion's rules are in it. */
export declare const religionsOf: (game: Game) => Religions;
/**
 * Culture and Religion together in `game`:
 *  - the Ancestor Tales pantheon belief: each of the player's Shrines makes 1 culture;
 *  - the Temple Chants follower belief: a Temple in a city following the religion makes 2 culture;
 *  - a religion's holy city makes 1 culture, whoever holds it.
 * The beliefs are offered after Religion's own, and a computer player wants them a little more than most (Ancestor
 *  Tales once it has a Shrine).
 */
export declare const register: (game: Game, religions?: Religions) => void;
export default register;

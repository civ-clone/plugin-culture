import Belief, { FollowerBelief } from '@civ-clone/core-religion/Belief';
/** A pantheon belief: each of the player's Shrines makes culture. Civilization V's Ancestor Worship, as Brave New World has it. */
export declare class AncestorTalesBelief extends Belief {}
/** A follower belief: a Temple in a city following the religion makes culture. Civilization V's Choral Music. */
export declare class TempleChantsBelief extends FollowerBelief {}

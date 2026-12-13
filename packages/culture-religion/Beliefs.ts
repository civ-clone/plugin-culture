import Belief, { FollowerBelief } from '@civ-clone/core-religion/Belief';

// The beliefs Culture and Religion have together, offered after Religion's own. What each does is `registerRules`'s.

/** A pantheon belief: each of the player's Shrines makes culture. Civilization V's Ancestor Worship, as Brave New World has it. */
export class AncestorTalesBelief extends Belief {}

/** A follower belief: a Temple in a city following the religion makes culture. Civilization V's Choral Music. */
export class TempleChantsBelief extends FollowerBelief {}

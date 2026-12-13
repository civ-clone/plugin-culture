import City from '@civ-clone/core-city/City';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
/**
 * What a tile is worth to a city, as it chooses which to hold next and which to buy: every rule's value, summed. The
 *  add-on's own is the yield the city would get from working the tile (`City#tileYields`). A rule set adds what else a
 *  tile would bring its civilization in the same units, as a luxury's happiness or a strategic resource's units, and
 *  the order the city chooses in follows, with no change to how it chooses.
 */
export declare class BorderTileValue extends Rule<[City, Tile], number> {}
export default BorderTileValue;

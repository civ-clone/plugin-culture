import Rule from '@civ-clone/core-rule/Rule';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
/**
 * Whether a feature on a tile counts as a resource where a tile's gold price asks (`hasResource`): one any rule says
 *  `false` for doesn't. With none, every feature but a watercourse does (`isResource`), Civ1's grassland Shield
 *  included, which a rule set that has it as part of the terrain rather than a special says `false` for.
 */
export declare class TileResource extends Rule<
  [Tile, TerrainFeature],
  boolean
> {}
export default TileResource;

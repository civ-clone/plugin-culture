// web-renderer's `@civ-clone/ui-city/components/lib/cityMapTiles` stood in for, as it isn't on npm: each tile pointed
//  out on the city map is kept, or `null` where the pointing was taken away.
export const pointed: ({ x: number; y: number } | null)[] = [];

export const highlightCityTile = (tile: { x: number; y: number } | null) =>
  pointed.push(tile);

import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
/** Whether `city`'s player has a Hilltop Statue standing in any of its cities. */
export declare const hasHilltopStatue: (game: Game, city: City) => boolean;
/** The culture `city`'s next tile costs: `tileCost`, a third less with a Hilltop Statue (plugin-culture#11). */
export declare const nextTileCost: (game: Game, city: City) => number;

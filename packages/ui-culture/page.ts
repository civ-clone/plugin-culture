/// <reference path="./images.d.ts" />
import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import { buyTileAction, cultureReach } from './buyTiles';
import {
  cityMapExtents,
  cityTileActions,
} from '@civ-clone/ui-city/components/lib/cityMapTiles';
import { citySections } from '@civ-clone/ui-city/components/lib/citySections';
import { playerActions } from '@civ-clone/ui-client/lib/playerActions';
import cityCultureSection from './CityCulture';
import culture from './art/culture.png';
import grandGallery from './art/wonders/grandgallery.png';
import grandMuseum from './art/wonders/grandmuseum.png';
import hilltopStatue from './art/wonders/hilltopstatue.png';
import marbleTemple from './art/wonders/marbletemple.png';
import monument from './art/buildings/monument.png';
import drawCulture, { CULTURE_DRAWING_VERSION } from './drawCulture';
import { landmarkLooks } from '@civ-clone/ui-map/lib/landmarkLooks';
import { City, Player } from '@civ-clone/ui-protocol/types';
import { cityNameText } from '@civ-clone/ui-client/components/lib/city';
import heldByRows from './heldBy';
import { playerName } from '@civ-clone/ui-client/lib/interactionLabels';
import { pluginArt } from '@civ-clone/ui-assets/lib/pluginArt';
import { squareTooltipRows } from '@civ-clone/ui-hud/components/Map/squareTooltipRows';
import { yieldKinds } from '@civ-clone/ui-assets/lib/yieldKinds';

/**
 * Culture's page part, loaded in a game that has it:
 *  - Culture gets a row in the city screen, after Faith's place, and the city screen a section with the city's tiles
 *    and its next;
 *  - on the 3D map, a city's Monument stands among its houses as a small temple (a Wonder of culture stands on a site
 *    of its own, as any Wonder the map has no look for);
 *  - the Monument and each Wonder of culture have their pictures in each pixel-art pack and Civilization's imported set;
 *  - Culture has its icon, a note of music, in each pixel-art pack and Civilization's imported set; on the 3D map it's
 *    drawn in code, as the map's own yields are (`drawCulture.ts`).
 *  - the tooltip over a square another city's borders take in says who holds it (`heldBy.ts`), for squares the player
 *    has seen, as the map asks only of those.
 *  - the city screen's map shows every tile the city could come to hold, marks each it could buy with gold with its
 *    price, and a click on one buys it once the player says so (`buyTiles.ts`); the Culture section says so.
 * The borders themselves are the map's own, drawn from who holds each tile (`holder`).
 * Everything is registered through `scope`, so it goes when the game is left.
 */
export default (scope: GameScope): void => {
  scope.register(yieldKinds, 'Culture', {
    icon: 'city/culture',
    order: 67,
    row: true,
    drawn: { version: CULTURE_DRAWING_VERSION, draw: drawCulture },
  });
  scope.register(citySections, 'culture', cityCultureSection);
  scope.register(cityMapExtents, 'culture', cultureReach);
  scope.register(cityTileActions, 'culture', buyTileAction);
  // Buying a tile is offered on the city screen, not among the player's actions.
  scope.register(playerActions, 'BuyTile', { panel: 'elsewhere' });
  scope.register(squareTooltipRows, 'culture', {
    order: 10,
    rows: heldByRows<City, Player>({
      player: playerName,
      city: cityNameText,
    }),
  });
  scope.register(landmarkLooks, 'Monument', { like: 'Temple', scale: 0.5 });
  scope.register(pluginArt, 'culture-icons', {
    packs: ['civ1-pixelart', 'hex-pixelart', 'iso-pixelart', 'civ1'],
    sprites: { 'city/culture': culture },
  });
  scope.register(pluginArt, 'culture-buildings', {
    packs: ['civ1-pixelart', 'hex-pixelart', 'iso-pixelart', 'civ1'],
    sprites: { 'city-improvements/monument': monument },
  });
  scope.register(pluginArt, 'culture-wonders', {
    packs: ['civ1-pixelart', 'hex-pixelart', 'iso-pixelart', 'civ1'],
    sprites: {
      'wonders/marbletemple': marbleTemple,
      'wonders/grandgallery': grandGallery,
      'wonders/grandmuseum': grandMuseum,
      'wonders/hilltopstatue': hilltopStatue,
    },
  });
};

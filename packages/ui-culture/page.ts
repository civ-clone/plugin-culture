/// <reference path="./images.d.ts" />
import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import { citySections } from '@civ-clone/ui-city/components/lib/citySections';
import cityCultureSection from './CityCulture';
import culture from './art/culture.png';
import grandGallery from './art/wonders/grandgallery.png';
import grandMuseum from './art/wonders/grandmuseum.png';
import hilltopStatue from './art/wonders/hilltopstatue.png';
import marbleTemple from './art/wonders/marbletemple.png';
import drawCulture, { CULTURE_DRAWING_VERSION } from './drawCulture';
import { landmarkLooks } from '@civ-clone/ui-map/lib/landmarkLooks';
import { pluginArt } from '@civ-clone/ui-assets/lib/pluginArt';
import { yieldKinds } from '@civ-clone/ui-assets/lib/yieldKinds';

/**
 * Culture's page part, loaded in a game that has it:
 *  - Culture gets a row in the city screen, after Faith's place, and the city screen a section with the city's tiles
 *    and its next;
 *  - on the 3D map, a city's Monument stands among its houses as a small temple, and each Wonder of culture as the
 *    nearest of the map's own buildings, larger;
 *  - each Wonder of culture has its picture in each pixel-art pack and Civilization's imported set;
 *  - Culture has its icon, a note of music, in each pixel-art pack and Civilization's imported set; on the 3D map it's
 *    drawn in code, as the map's own yields are (`drawCulture.ts`).
 * The borders themselves are the map's own, drawn from each city's `territory`.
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
  scope.register(landmarkLooks, 'Monument', { like: 'Temple', scale: 0.5 });
  scope.register(landmarkLooks, 'MarbleTemple', { like: 'Temple', scale: 1.3 });
  scope.register(landmarkLooks, 'GrandGallery', {
    like: 'Library',
    scale: 1.3,
  });
  scope.register(landmarkLooks, 'GrandMuseum', { like: 'Palace', scale: 1.2 });
  scope.register(landmarkLooks, 'HilltopStatue', {
    like: 'Cathedral',
    scale: 0.8,
  });
  scope.register(pluginArt, 'culture-icons', {
    packs: ['civ1-pixelart', 'hex-pixelart', 'iso-pixelart', 'civ1'],
    sprites: { 'city/culture': culture },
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

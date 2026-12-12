// Culture's token as the 3D map draws it (#1463), in the style of the map's own (`@civ-clone/ui-client/lib/drawnIcons`):
//  a note of music, purple, as the pixel-art icon is. Drawn in a box one unit across, from its top left, `y` down the
//  page.

import { line, solid } from '@civ-clone/ui-client/lib/drawnIcons';

/** Which drawing this is: change it with the drawing, so a picture of the old one isn't used. */
export const CULTURE_DRAWING_VERSION = '1';

export const drawCulture = (context: CanvasRenderingContext2D): void => {
  // The stem.
  line(
    context,
    () => {
      context.moveTo(0.64, 0.74);
      context.lineTo(0.64, 0.1);
    },
    '#2e1046',
    0.1
  );
  // The flag.
  line(
    context,
    () => {
      context.moveTo(0.64, 0.1);
      context.quadraticCurveTo(0.9, 0.2, 0.86, 0.42);
    },
    '#2e1046',
    0.08
  );
  // The head: an oval, tilted, purple.
  solid(
    context,
    () => {
      context.ellipse(0.44, 0.76, 0.24, 0.17, -0.4, 0, Math.PI * 2);
    },
    '#a85cd6',
    '#2e1046'
  );
  // Its shine.
  context.beginPath();
  context.ellipse(0.36, 0.72, 0.07, 0.04, -0.4, 0, Math.PI * 2);
  context.fillStyle = '#e2bef8';
  context.fill();
};

export default drawCulture;

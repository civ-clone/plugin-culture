// Culture's token as the 3D map draws it (#1463), in the style of the map's own (`@civ-clone/ui-client/lib/drawnIcons`):
//  a note of music, bright purple, as the pixel-art icon is. Drawn in a box one unit across, from its top left, `y` down the
//  page.

import { line, solid } from '@civ-clone/ui-client/lib/drawnIcons';

/** Which drawing this is: change it with the drawing, so a picture of the old one isn't used. */
export const CULTURE_DRAWING_VERSION = '2';

export const drawCulture = (context: CanvasRenderingContext2D): void => {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  // The stem and the flag, each bright over a dark edge, so they show on any ground.
  (
    [
      ['#2a1038', 0.06],
      ['#c274f2', 0],
    ] as const
  ).forEach(([colour, edge]) => {
    line(
      context,
      () => {
        context.moveTo(0.64, 0.74);
        context.lineTo(0.64, 0.12);
      },
      colour,
      0.12 + edge
    );
    line(
      context,
      () => {
        context.moveTo(0.64, 0.12);
        context.quadraticCurveTo(0.9, 0.22, 0.86, 0.46);
      },
      colour,
      0.12 + edge
    );
  });
  // The head: an oval, tilted, purple.
  solid(
    context,
    () => {
      context.ellipse(0.44, 0.76, 0.26, 0.18, -0.4, 0, Math.PI * 2);
    },
    '#c274f2',
    '#2a1038'
  );
  // Its shine.
  context.beginPath();
  context.ellipse(0.36, 0.72, 0.07, 0.04, -0.4, 0, Math.PI * 2);
  context.fillStyle = '#f8e2ff';
  context.fill();
};

export default drawCulture;

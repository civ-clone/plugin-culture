// What the translations import of the renderer, which isn't on npm, resolved to stand-ins (`./yieldMark`). Imported
//  first by a test that loads them.
import Module from 'module';

const stood = new Map<string, string>([
    ['@civ-clone/ui-protocol/yieldMark', require.resolve('./yieldMark')],
    [
      '@civ-clone/ui-component-window/ConfirmationWindow',
      require.resolve('./ConfirmationWindow'),
    ],
    [
      '@civ-clone/ui-city/components/lib/cityMapTiles',
      require.resolve('./cityMapTiles'),
    ],
    [
      '@civ-clone/ui-worker-client/contributions',
      require.resolve('./contributions'),
    ],
    ['@civ-clone/ui-protocol/Notification', require.resolve('./Notification')],
  ]),
  resolve = (Module as any)._resolveFilename;

(Module as any)._resolveFilename = function (
  request: string,
  ...rest: unknown[]
): string {
  return stood.get(request) ?? resolve.call(this, request, ...rest);
};

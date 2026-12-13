// web-renderer's `@civ-clone/ui-component-window/ConfirmationWindow` stood in for, as it isn't on npm: each one asked is
//  kept, with what it says, so a test can say yes to it.
export const asked: { title: string; body: string; ok: () => void }[] = [];

export class ConfirmationWindow {
  constructor(title: string, body: string, ok: () => void) {
    asked.push({ title, body, ok });
  }
}

export default ConfirmationWindow;

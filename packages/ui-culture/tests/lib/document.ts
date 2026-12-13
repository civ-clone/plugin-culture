// The little of a page's `document` the city section builds with, as the tests have no browser: elements that keep
//  their children, their text and their listeners, for a test to read and to fire.
export class Element {
  children: Element[] = [];
  className = '';
  disabled = false;
  textContent = '';
  type = '';
  listeners = new Map<string, (() => void)[]>();

  constructor(public tagName: string) {}

  append(...children: Element[]): void {
    this.children.push(...children);
  }

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  fire(type: string): void {
    (this.listeners.get(type) ?? []).forEach((listener) => listener());
  }

  /** Every element under this one, by its tag name. */
  all(tagName: string): Element[] {
    return this.children.flatMap((child) => [
      ...(child.tagName === tagName ? [child] : []),
      ...child.all(tagName),
    ]);
  }
}

(globalThis as { document?: unknown }).document = {
  createElement: (tagName: string) => new Element(tagName),
};

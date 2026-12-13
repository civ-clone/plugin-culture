// web-renderer's `@civ-clone/ui-worker-client/contributions` stood in for, as it isn't on npm: what each package
//  contributes to the worker is kept, by the package's name, for a test to call.
export const contributed = new Map<string, any>();

export const contribute = (name: string, contribution: unknown): void => {
  contributed.set(name, contribution);
};

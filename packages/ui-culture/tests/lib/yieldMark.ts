// web-renderer's `@civ-clone/ui-protocol/yieldMark` stood in for, as it isn't on npm: the translations mark the
//  yields they name (civ-clone/web-renderer#1995), which the renderer draws as icons and tests there. Marked here as
//  the yield's name in brackets, so a test sees where each mark is.
export const yieldMark = (group: string): string => `[${group}]`;

export default yieldMark;

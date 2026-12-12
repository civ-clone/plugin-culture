// The page's bundler inlines a `.png` as a data URL, which a sprite can be (`PluginSprite`).
declare module '*.png' {
  const url: string;

  export default url;
}

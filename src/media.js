// Replaced by esbuild only when building the downloadable edition.
export const media = (file) =>
  (typeof __BUNDLED_MEDIA__ !== 'undefined' && __BUNDLED_MEDIA__?.[file]) || './' + file;

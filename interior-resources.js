const rendererTextures = new WeakMap();
const sharedTextures = new WeakSet();

// The outgoing unit keeps these textures alive until the replacement has drawn.
// Each renderer can then reuse both the baked image and its uploaded copy.
export function useInteriorTextures(renderer) {
  let entries = rendererTextures.get(renderer);
  if (!entries) {
    entries = new Map();
    rendererTextures.set(renderer, entries);
  }
  const held = new Set();
  return {
    get(key, build) {
      let entry = entries.get(key);
      if (!entry) {
        const value = build();
        const textures = Array.isArray(value) ? value : [value];
        for (const texture of textures) sharedTextures.add(texture);
        entry = {value, textures, users:0};
        entries.set(key, entry);
      }
      if (!held.has(key)) {
        held.add(key);
        entry.users++;
      }
      return entry.value;
    },
    dispose() {
      for (const key of held) {
        const entry = entries.get(key);
        if (--entry.users === 0) {
          for (const texture of entry.textures) texture.dispose();
          entries.delete(key);
        }
      }
      held.clear();
    }
  };
}

export function isSharedInteriorTexture(texture) {
  return sharedTextures.has(texture);
}

export function geometryCache(build) {
  const entries = new Map();
  const get = (...dimensions) => {
    const key = dimensions.join('/');
    let geometry = entries.get(key);
    if (!geometry) {
      geometry = build(...dimensions);
      entries.set(key, geometry);
    }
    return geometry;
  };
  get.clear = () => entries.clear();
  return get;
}

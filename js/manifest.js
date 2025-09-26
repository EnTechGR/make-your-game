// js/manifest.js
// Asset manifest + preloader (global). Vanilla JS, no modules.
window.MANIFEST = {
  images: {
    'bg_default': 'assets/background.jpg',
    'bricks': 'assets/images/blocks_bricks.png',
    'spritesheet': 'assets/BasicArkanoidPack.png',
    // story images
    'intro': 'assets/intro.jpeg',
    'lvl1': 'assets/lvl1.jpeg',
    'end': 'assets/end.jpeg'
  },
  audio: {
    // optionally add sounds later, keep structure ready
    // 'hit': 'assets/audio/hit.wav'
  }
};

(function () {
  const _cache = new Map();

  function _loadImage(name, url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { _cache.set(name, img); resolve({ name, ok: true }); };
      img.onerror = () => { console.warn('[AssetLoader] image failed:', url); _cache.set(name, null); resolve({ name, ok: false }); };
      // cache-bust in dev; in prod you can remove or replace with ?v=SCENES_VERSION
      img.src = url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now();
    });
  }

  function _loadAudio(name, url) {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.oncanplaythrough = () => { _cache.set(name, audio); resolve({ name, ok: true }); };
      audio.onerror = () => { console.warn('[AssetLoader] audio failed:', url); _cache.set(name, null); resolve({ name, ok: false }); };
      audio.src = url;
      audio.load();
    });
  }

  async function load(manifest, { onProgress } = {}) {
    const { images = {}, audio = {} } = manifest || {};
    const entries = [
      ...Object.entries(images).map(([k, v]) => ({ type: 'image', name: k, url: v })),
      ...Object.entries(audio).map(([k, v]) => ({ type: 'audio', name: k, url: v })),
    ];
    const tasks = [];
    let done = 0, total = entries.length || 1;

    for (const e of entries) tasks.push(e.type === 'image' ? _loadImage(e.name, e.url) : _loadAudio(e.name, e.url));
    for (const p of tasks) p.then(() => { done++; onProgress && onProgress({ done, total, pct: Math.round(done / total * 100) }); });

    await Promise.all(tasks);
    return _cache;
  }

  function get(name) { return _cache.get(name) || null; }
  function cache() { return _cache; }

  window.AssetLoader = { load, get, cache };
})();

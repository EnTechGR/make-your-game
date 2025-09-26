// js/assets.js
window.Assets = {
  image(name) { return window.AssetLoader?.get(name) || null; },
  audio(name) { return window.AssetLoader?.get(name) || null; }
};

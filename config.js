// One place to point the game at a server and a sprite host.
// Leave serverUrl empty to auto-detect: the Worker serves /api on the same origin,
// while GitHub Pages has no API and stays in single-player.
// Leave assetBase empty to load sprites from assets/animations in this repo.
// To serve a large sprite library from R2, set assetBase to the bucket's public URL,
// for example "https://sprites.example.com/animations".
window.VPET_CONFIG = {
  serverUrl: "",
  assetBase: "",
};

// ------------------------------------------------------------------ stage 8: the east island, the town and Palm Street (rules)
// The island and the bridge are built by 03b_town.js. This file has what happens in the game: getting there, old saves and the first-time hints.
function upgradeStage8() {                                   // a world saved before stage 8 only has the farm island: build the east half and the bridge now
  addEast(S.seed); S.stage8Intro = true;
}
function goTown() {                                          // Test options: stand at the end of the bridge, on the new island
  const e = bridgeEnds(); if (e.x1 < 0) { toast('There is no bridge in this world.', 3); return; }
  [P.x, P.y, P.z] = [e.x1 + 4.5, GROUND + 1, BRIDGE_Z + .5]; P.yaw = P.bodyYaw = Math.PI / 2; P.vx = P.vy = P.vz = 0; P.climb = null; P.onGround = false;
  setMode('play'); toast('The new island.', 2);
}
function stage8Hints(delay) {
  const d = delay || 0;
  setTimeout(() => S.mode === 'play' && toast('New: a bridge on the east shore of the farm island leads to a new island with the town and Palm Street. Menu, Test options, Go to town takes you there quickly.', 10), d);
}

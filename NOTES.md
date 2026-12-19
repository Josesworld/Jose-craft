# Notes for the next build session

Read this first instead of the whole game. Edit the parts in `src/`, then run `./build.sh` to rebuild `index.html`.

**Status: stages 1 and 2 are done.** Next up is stage 3 (tools and crafting), see the end of this file.

## How it's built

- Plain WebGL 1, no libraries, no image files. All textures are painted by code into a 16x16-pixel tile atlas (16 x 16 tiles; rows 0-7 are used).
- World: 128 x 128 x 64 blocks, one byte per block, island in the sea. Spawn at (64.5, 23, 62.5). Sea level y=18, farm ground top block y=22.
- Chunks are 16 x 16 columns, rebuilt when a block in or next to them changes.
- Save: run-length-encoded world plus player, bag, growth timers, crops, rain, in localStorage key `jose-hideout-3d-v1` (save format `v: 2`; `v: 1` saves from stage 1 are upgraded on load). Also export/import as a JSON file.

## Files in src/

| File | What's in it |
|---|---|
| 01_head.html | Page, CSS, HUD, touch buttons, menus, help text |
| 02_blocks.js | Helpers, noise, block list (`B`, `BD`), texture painting, Jose's textures, item icons |
| 02b_farm.js | Stage 2 data and art: `CROPS` table, new blocks (bed, tilled soil, crop), hoe, can, seeds, harvested crops, all their textures |
| 03_world.js | World array, `generate()` (terrain, ores, pond, cabin with bed, trees, boulders), inventory `addItem` |
| 04_gl.js | WebGL setup, shader, matrices, chunk meshing with ambient occlusion, Jose/item/sky/rain meshes |
| 05_play.js | `setBlock`, growth rules, water flow, leaf decay, dropped items, particles, player physics, camera, raycast, dig and `placeBlock` (the "Use" button) |
| 05b_farm.js | Stage 2 rules: hoe, watering can, planting, harvest, `newDay()` (growth, rain), sleeping, starter kit, aim label |
| 06_render.js | Drawing a frame (sky, world, Jose, water, rain), sounds |
| 07_ui.js | Hotbar, bag, toasts, menus, save/load |
| 08_input.js | Keyboard, mouse, touch, gamepad, main loop, start-up |

## Rules worth knowing

- Mud with open sky and no water next to it: mud, then sprouting mud after 18 s, then grass after 18 s more.
- Dirt with open sky and grass next to it turns into grass after 30 s. Covered grass turns into dirt.
- Saplings grow into trees after 100 to 180 s (never round Jose).
- Day clock: 2 game minutes per real second (a day is 12 minutes). Starts Day 1, 7:00 am.
- `window.__jose` exposes the game state for automated tests (see "Testing" below).

### Farming (stage 2)

- **Use** (right click / F / touch Use / gamepad LT) does: sleep if aiming at a bed, else the held item's job (hoe, can, seeds), else place a block. Holding Use repeats for the hoe and can only.
- Hoe on grass or dirt (clears long grass or a flower above it) gives dry tilled soil (`B.FARM_DRY`). Needs air above. Digging it gives dirt. A solid block built on top turns it back to dirt.
- Seeds on tilled soil make a `B.CROP` block (non-solid, drawn like a sapling). Crop details live in the `crops` Map (block index -> `{ t: crop number, d: days grown }`), not in the world array. `setBlock` removes the record when the plant is replaced.
- Watering can: slot field `w` = splashes left, `CAN_MAX` = 20. Use on dry tilled soil (aim at the plant or the soil) makes it wet (`B.FARM_WET`) for one splash. Aim at pond water and Use to refill.
- `newDay()` runs at every midnight (`checkNewDay()` in the loop) and when Jose sleeps: each crop on wet soil gets `d + 1` (until ripe), then all soil dries out. 20% chance of rain: rain wets every tilled soil with open sky above and shows rain streaks and a grey sky (`S.rain`, lasts until the next midnight).
- Growth pictures: ripe at `d >= days`; stages 0 to 2 are `floor(d / days * 3)`, stage 3 is ripe.
- Digging a ripe crop gives 1 crop item (id `VEG0 + n`) and a 50% chance of 1 seed back. Cucumber, tomato and corn have `regrow > 0`: the plant stays and goes back to `d = days - regrow`. Digging an unripe plant needs a ~1 s hold (`cropHard`) and gives the seed back. Digging the soil under a plant uproots it the same way.
- Long grass drops a random seed 12% of the time (also when cleared with the hoe).
- Sleeping: Use on a bed after 6 pm or before 5 am. Fade to black, then 7:00 am. Beds can be placed anywhere (a bed is a full block for now). `generate()` puts one in the cabin's north-west corner (62, 23, 52).
- Starter kit (`giveStarterKit()`): hoe, watering can, 6 turnip seeds, 4 potato seeds. Old saves get it too, plus a bed (`upgradeOldSave()`).
- Item ids: 110 hoe, 111 watering can, 120-127 seeds (same order as `CROPS`), 130-137 harvested crops. Tools have `max: 1` in `ITEMS` so they never stack.
- The aim label under the crosshair (`aimText()`) tells Jose what a crop needs (day x of y, needs water, ready).

## Jose's colours (from the 2D game)

Skin #e0ae84, hair and beard #5a3b26, hat #8a5a2b / #6b4420 / #b9824a, plaid #a23b32 / #7d2a25 / #c75a4e, braces #3a2a1e, jeans #3d4f73, boots #4a3020.

## Crop numbers (from the 2D game, all in `CROPS` in 02b_farm.js)

Crops (season, seed price, days, regrow days, sell): turnip (spring, 120, 4, 0, 60), potato (spring, 150, 7, 0, 80), cucumber (spring, 200, 9, 5, 60), cabbage (spring, 500, 14, 0, 250), tomato (summer, 200, 9, 3, 60), corn (summer, 300, 14, 3, 100), onion (summer, 150, 7, 0, 80), carrot (autumn, 300, 7, 0, 120). Watering can holds 20 splashes, refilled at the pond. Rain chance 20% waters everything. Tool levels: Standard, Copper, Silver, Gold.

**Not enforced yet:** seasons (every crop grows any time), prices (no shop, no money), tool levels (one standard hoe and can). `CROPS` already stores `season`, `seedPrice` and `sell` for stage 4.

## Testing

Headless Chrome with Playwright works (`/usr/bin/google-chrome`, args `--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Open `index.html` with `file://`, wait for `window.__jose`, then drive the game: set `P.x/y/z/yaw/pitch`, call `__jose.step(n)` (n frames of 1/30 s, also renders) so `__jose.target` updates, then `placeBlock()` or hold `input.digBtn`. Other hooks: `crops`, `newDay()`, `snapshot()`, `applySave()`, `atlas` (the texture canvas, handy for checking pictures). Pin the rain dice by replacing `Math.random` around `newDay()`.

## Decisions made in stage 2 (change if you disagree)

- Seasons, prices and selling were left for stage 4, as in the README plan.
- Harvests give a seed back 50% of the time and long grass drops seeds, so there is no shop yet but Jose never gets stuck without seeds. In stage 4 consider lowering this once seeds can be bought.
- One crop per harvest (matches the 2D game's sell values).
- Crops only grow if the soil is wet at midnight. A dry night just pauses growth; plants never die.

## Stage 3 ideas (tools and crafting)

Workbench, axe, pickaxe, fences, chests, torches, copper upgrades (tool levels Standard, Copper, Silver, Gold). The hoe and watering can are the first tools: they need a `lvl` field next to `w` in the slot, and a bigger `CAN_MAX` per level. Right now digging is the same speed with any item in hand; tools should speed up the matching blocks.

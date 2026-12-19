# Notes for the next build session

Read this first instead of the whole game. Edit the parts in `src/`, then run `./build.sh` to rebuild `index.html`.

## How it's built

- Plain WebGL 1, no libraries, no image files. All textures are painted by code into a 16x16-pixel tile atlas.
- World: 128 x 128 x 64 blocks, one byte per block, island in the sea. Spawn at (64.5, 23, 62.5). Sea level y=18, farm ground top block y=22.
- Chunks are 16 x 16 columns, rebuilt when a block in or next to them changes.
- Save: run-length-encoded world plus player, bag, growth timers, in localStorage key `jose-hideout-3d-v1`. Also export/import as a JSON file.

## Files in src/

| File | What's in it |
|---|---|
| 01_head.html | Page, CSS, HUD, touch buttons, menus, help text |
| 02_blocks.js | Helpers, noise, block list (`B`, `BD`), texture painting, Jose's textures, item icons |
| 03_world.js | World array, `generate()` (terrain, ores, pond, cabin, trees, boulders), inventory `addItem` |
| 04_gl.js | WebGL setup, shader, matrices, chunk meshing with ambient occlusion, Jose/item/sky meshes |
| 05_play.js | `setBlock`, growth rules, water flow, leaf decay, dropped items, particles, player physics, camera, raycast, dig and place |
| 06_render.js | Drawing a frame (sky, world, Jose, water), sounds |
| 07_ui.js | Hotbar, bag, toasts, menus, save/load |
| 08_input.js | Keyboard, mouse, touch, gamepad, main loop, start-up |

## Rules worth knowing

- Mud with open sky and no water next to it: mud, then sprouting mud after 18 s, then grass after 18 s more.
- Dirt with open sky and grass next to it turns into grass after 30 s. Covered grass turns into dirt.
- Saplings grow into trees after 100 to 180 s (never round Jose).
- Day clock: 2 game minutes per real second. Starts Day 1, 7:00 am.
- `window.__jose` exposes the game state for automated tests.

## Jose's colours (from the 2D game)

Skin #e0ae84, hair and beard #5a3b26, hat #8a5a2b / #6b4420 / #b9824a, plaid #a23b32 / #7d2a25 / #c75a4e, braces #3a2a1e, jeans #3d4f73, boots #4a3020.

## Farming numbers to bring over from the 2D game (stage 2)

Crops (season, seed price, days, regrow days, sell): turnip (spring, 120, 4, 0, 60), potato (spring, 150, 7, 0, 80), cucumber (spring, 200, 9, 5, 60), cabbage (spring, 500, 14, 0, 250), tomato (summer, 200, 9, 3, 60), corn (summer, 300, 14, 3, 100), onion (summer, 150, 7, 0, 80), carrot (autumn, 300, 7, 0, 120). Watering can holds 20 splashes, refilled at the pond. Rain chance 20% waters everything. Tool levels: Standard, Copper, Silver, Gold.

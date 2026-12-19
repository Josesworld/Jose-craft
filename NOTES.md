# Notes for the next build session

Read this first instead of the whole game. Edit the parts in `src/`, then run `./build.sh` to rebuild `index.html`.

**Status: stages 1, 2, 3 and 4 are done.** Left for later: seasons and a furnace, see the end of this file.

## How it's built

- Plain WebGL 1, no libraries, no image files. All textures are painted by code into a 16x16-pixel tile atlas (16 x 16 tiles; rows 0-11 are used).
- World: 128 x 128 x 64 blocks, one byte per block, island in the sea. Spawn at (64.5, 23, 62.5). Sea level y=18, farm ground top block y=22.
- Chunks are 16 x 16 columns, rebuilt when a block in or next to them changes.
- Every vertex is 7 numbers: x y z, u v, shade, torch light. Chunk meshes are built with all 7 (`upload(arr, old, 7)`); the small meshes (Jose, items, sky) are built with 6 and `upload` pads them.
- Save: run-length-encoded world plus player, bag, growth timers, crops, chests, rain, in localStorage key `jose-hideout-3d-v1` (save format `v: 4`; older saves are upgraded on load). Also export/import as a JSON file.

## Files in src/

| File | What's in it |
|---|---|
| 01_head.html | Page, CSS, HUD, touch buttons, menus (bag, crafting, chest), help text |
| 02_blocks.js | Helpers, noise, block list (`B`, `BD`), texture painting, Jose's textures, item icons (`icon(id, lvl)`) |
| 02b_farm.js | Stage 2 data and art: `CROPS` table, bed, tilled soil, crop, hoe, can, seeds, harvested crops |
| 02c_craft.js | Stage 3 data and art: workbench, fence, torch, chest, stick, copper bar, axe, pickaxe, shovel, copper tool pictures, `RECIPES`, which tool digs which block |
| 03_world.js | World array, `generate()`, inventory `addItem(id, n, ex)`, the `light` array and `torches` set |
| 04_gl.js | WebGL setup, shader (sun/torch light), chunk meshing with ambient occlusion and torch light, thin shapes (`emitBox`, `emitShape` for fence and torch), Jose/item/sky/rain meshes |
| 05_play.js | `setBlock`, growth rules, water flow, leaf decay, dropped items, particles, player physics (fence is 1.5 high), camera, raycast, dig and `placeBlock` (the "Use" button) |
| 05b_farm.js | Stage 2 rules: hoe, watering can (3 x 3 when copper), planting, harvest, `newDay()`, sleeping, starter kit, aim label |
| 05c_craft.js | Stage 3 rules: `toolMult`, crafting (`whyNot`, `craft`), chests, torch light (`lightFlood`, `relightAround`, `rebuildLighting`) |
| 06_render.js | Drawing a frame (sky, world, Jose, water, rain), sounds |
| 07_ui.js | Hotbar, bag, toasts, menus, hints, save/load |
| 07b_craft_ui.js | Crafting screen, chest screen, `openCraft`, `openChest` |
| 02d_market.js | Stage 4 data and art: blocks 26-34, items 104-108 and 115-116, `SELL` prices, `ANI` animal table, silver/gold recipes, atlas rows 10-11 |
| 05d_market.js | Stage 4 rules: money, selling, buying, animals (place, lift, wander, feed, produce), gate, `upgradeStage4()` for old saves |
| 07c_market_ui.js | The market screen |
| 08_input.js | Keyboard, mouse, touch, gamepad, main loop, start-up |

## Rules worth knowing

- Mud with open sky and no water next to it: mud, then sprouting mud after 18 s, then grass after 18 s more.
- Dirt with open sky and grass next to it turns into grass after 30 s. Covered grass turns into dirt.
- Saplings grow into trees after 100 to 180 s (never round Jose).
- Day clock: 2 game minutes per real second (a day is 12 minutes). Starts Day 1, 7:00 am.
- `window.__jose` exposes the game state for automated tests (see "Testing" below).

### Farming (stage 2)

- **Use** (right click / F / touch Use / gamepad LT) does: sleep if aiming at a bed, open a workbench or chest, else the held item's job (hoe, can, seeds), else place a block. Holding Use repeats for the hoe and can only.
- Hoe on grass or dirt (clears long grass or a flower above it) gives dry tilled soil (`B.FARM_DRY`). Needs air above. Digging it gives dirt. A solid block built on top turns it back to dirt.
- Seeds on tilled soil make a `B.CROP` block (non-solid, drawn like a sapling). Crop details live in the `crops` Map (block index -> `{ t: crop number, d: days grown }`), not in the world array. `setBlock` removes the record when the plant is replaced.
- Watering can: slot field `w` = splashes left, `canMax(slot)` = 20 (40 for copper). Use on dry tilled soil makes it wet (`B.FARM_WET`) for one splash. Aim at pond water and Use to refill.
- `newDay()` runs at every midnight (`checkNewDay()` in the loop) and when Jose sleeps: each crop on wet soil gets `d + 1` (until ripe), then all soil dries out. 20% chance of rain: rain wets every tilled soil with open sky above and shows rain streaks and a grey sky (`S.rain`, lasts until the next midnight).
- Growth pictures: ripe at `d >= days`; stages 0 to 2 are `floor(d / days * 3)`, stage 3 is ripe.
- Digging a ripe crop gives 1 crop item (id `VEG0 + n`) and a 25% chance of 1 seed back (50% before stage 4). Cucumber, tomato and corn have `regrow > 0`: the plant stays and goes back to `d = days - regrow`. Digging an unripe plant needs a ~1 s hold (`cropHard`) and gives the seed back. Digging the soil under a plant uproots it the same way.
- Long grass drops hay 35% and a seed 5% of the time (`grassDrop()`, also when cleared with the hoe).
- Sleeping: Use on a bed after 6 pm or before 5 am. Fade to black, then 7:00 am. Beds can be placed anywhere (a bed is a full block for now). `generate()` puts one in the cabin's north-west corner (62, 23, 52).
- Starter kit (`giveStarterKit()`): hoe, watering can, 6 turnip seeds, 4 potato seeds. Old saves get it too, plus a bed (`upgradeOldSave()`).
- Item ids: 101 coal, 102 stick, 103 copper bar, 110 hoe, 111 watering can, 112 axe, 113 pickaxe, 114 shovel, 120-127 seeds (same order as `CROPS`), 130-137 harvested crops. Tools have `max: 1` in `ITEMS` so they never stack.
- The aim label under the crosshair (`aimText()`) tells Jose what a crop needs (day x of y, needs water, ready).

### Tools and crafting (stage 3)

- Block ids 22 workbench, 23 fence, 24 torch, 25 chest (`B.WORKBENCH`, `B.FENCE`, `B.TORCH`, `B.CHEST`).
- **Tool levels:** a slot may have `lvl` (0 or missing = Standard, 1 = Copper; `LEVEL_NAMES`). Saved as the 4th number of an inventory entry `[id, n, water or null, lvl]`. Silver (2) and Gold (3) were added in stage 4.
- **Digging speed:** `BD[block].tool` is `'axe'` (log, planks, bed, workbench, fence, chest), `'pick'` (stone, coal ore, copper ore) or `'shovel'` (grass, dirt, sand, mud, sprouting mud, tilled soil). The matching tool digs `TOOL_SPEED[lvl]` times faster (2.5 Standard, 4 Copper). Other tools and bare hands are 1. Nothing needs a tool: stone still drops by hand.
- **Copper hoe** tills a 3 x 3 patch. **Copper can** holds 40 and waters a 3 x 3 patch (1 splash per dry block).
- **Recipes** are in `RECIPES` (02c_craft.js): `{ out: [item, n], cost: [[item, n], ...], bench }` or `{ up: tool, cost }` (upgrade a Standard tool to Copper, in place, keeping its slot). By hand: planks (1 log -> 4), sticks (2 planks -> 4), workbench (4 planks), torches (1 coal + 1 stick -> 4). At a workbench: chest, fence, axe, pickaxe, shovel, copper bar (2 copper ore + 1 coal, "melted at the workbench", there is no furnace), and the five copper upgrades (bars: hoe 2, can 3, axe 3, pickaxe 3, shovel 2).
- **Crafting screen:** key C, or Bag then Crafting, or Use on a workbench. `S.bench` says whether bench recipes are open; it is also true when a workbench is within a few blocks (`nearBench()`).
- **Chest:** 27 slots in the `chests` Map (block index -> array of slots), saved in `chests` in the save. Digging a chest drops everything inside (`dropChest`). Tapping works the same as the bag (`moveSlot`).
- **Fence:** drawn as a post with rails to neighbouring fences and solid walls. For collision it is 1.5 blocks high (see `hits()`, `onFencePost()` in 05_play.js) so Jose can't hop over, but he can stand on one.
- **Torch:** floor only until stage 4 added wall torches (needs a solid block below; it drops if the block is dug away). Not solid. Light is level 12 at the torch, 1 less per block, stopped by opaque blocks (`light` array, `lightFlood`). A new torch floods light; removing a torch or changing a wall near a torch re-lights the area (`relightAround`, queued in `lightQ` and run by `lightTick()`). The shader shows the brighter of sun/night and torch light, so torches only show at dusk and night. `rebuildLighting()` rebuilds everything after a load (torches are found by scanning the world, so they are not in the save).
- Dropped tools keep their level and water (`ents[i].ex = { lvl, w }`, `addItem(id, n, ex)`).

### Market, animals, silver and gold (stage 4)

- **Build order in `build.sh`** matters: the new files are `02d_market.js`, `05d_market.js`, `07c_market_ui.js`.
- **Block ids:** 26 market stall, 27 gate (closed), 28 gate (open, `noPlace`), 29 silver ore, 30 gold ore, 31-34 wall torches facing +x, -x, +z, -z (`WTXP WTXM WTZP WTZM`, `noPlace`, drop a normal torch). `placeable` now also needs `!BD[id].noPlace`. Block ids must stay below 256 (one byte per block).
- **Item ids:** 104 hay, 105 egg, 106 milk, 107 silver bar, 108 gold bar, 115 chicken, 116 cow (`ANIMAL0 + k`, an animal in the bag).
- **Money:** `S.money`, starts at 200, shown in the HUD (`updateCoinHud()`). Use on the market opens the market screen (`openMarket()`, mode `'market'`, closed with Esc, E or the button).
- **Prices:** `SELL` in 02d_market.js: egg 40, milk 130, copper bar 100, silver bar 250, gold bar 600, crops use `CROPS[i].sell`. Seed cost is the 2D game's `seedPrice / 10` rounded (turnip 12, potato 15, ... cabbage 50). Hay is 4. Chicken 300, cow 1000. Max 12 animals.
- **Animals:** an array `animals` of `{k, x, y, z, yaw, fed, ready, hx, hz, ...}`. They are bought as bag items and set down inside a pen (Use while holding one, aimed at the ground), because they can't be herded. Hold Dig on one for 0.8 s to pick it up. They wander (`animalTick`), stay within 10 blocks of where they were set down, can't enter water, and can't cross a fence or a shut gate (`animalHits`: fence/closed gate count as 1.5 high). Use on an animal with hay feeds it (once a day). At the next midnight (`animalsNewDay`) fed animals become `ready` (an egg or milk icon floats above them) and the fed flag resets. Use on a ready animal collects the product. Unfed animals give nothing but never die.
- **Gate:** Use toggles `GATE` / `GATE_OPEN`. Closed it blocks like a fence; open it can be walked through. It can't be shut while Jose or an animal stands in it. It draws as two posts with rails, or the panel swung open.
- **Wall torch:** a torch aimed at the side of a solid block becomes a wall torch (`wtFor(nx, nz)`). Same light as a floor torch. It drops if the block behind it is dug away (`detachTorches`).
- **Silver and gold:** `addDeepOres()` in 03_world.js puts silver at y 12 and below and gold at y 9 and below (about 700 and 330 blocks). Silver and gold bars are made at the workbench (silver: 2 ore + 1 coal, gold: 2 ore + 2 coal). Upgrades are `{ up, to: 2 }` (silver bars: hoe 2, can 3, axe 3, pickaxe 3, shovel 2) and `{ up, to: 3 }` (gold bars: hoe 3, can 4, axe 4, pickaxe 4, shovel 3). Levels 0 to 3: Standard, Copper, Silver, Gold. `TOOL_SPEED = [2.5, 4, 5.5, 7.5]`. `LEVEL_R = [0, 1, 2, 3]`: the hoe tills and the can waters a (2r+1) x (2r+1) patch (1, 3, 5, 7). Can sizes 20, 40, 60, 80 (`canMax`).
- **Seed drops lowered:** harvest gives a seed back 25% of the time (was 50%). Long grass now drops hay 35% and a seed 5% (`grassDrop()`).
- **Save `v: 4`** adds `money` and `animals: [[k, x, y, z, fed, ready, hx, hz], ...]`. Loading an older save calls `upgradeStage4()`: 200 coins, silver and gold ore added into the old world with a seeded random, a market stall near the cabin (or in the bag if there is no room), and a one-off intro hint.

## Jose's colours (from the 2D game)

Skin #e0ae84, hair and beard #5a3b26, hat #8a5a2b / #6b4420 / #b9824a, plaid #a23b32 / #7d2a25 / #c75a4e, braces #3a2a1e, jeans #3d4f73, boots #4a3020.

## Crop numbers (from the 2D game, all in `CROPS` in 02b_farm.js)

Crops (season, seed price, days, regrow days, sell): turnip (spring, 120, 4, 0, 60), potato (spring, 150, 7, 0, 80), cucumber (spring, 200, 9, 5, 60), cabbage (spring, 500, 14, 0, 250), tomato (summer, 200, 9, 3, 60), corn (summer, 300, 14, 3, 100), onion (summer, 150, 7, 0, 80), carrot (autumn, 300, 7, 0, 120). Watering can holds 20 splashes, refilled at the pond. Rain chance 20% waters everything. Tool levels: Standard, Copper, Silver, Gold.

**Not enforced yet:** seasons (every crop grows any time; `CROPS[i].season` is stored but unused).

## Testing

Headless Chrome with Playwright works (`/usr/bin/google-chrome`, args `--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Open `index.html` with `file://`, wait for `window.__jose`, then drive the game: set `P.x/y/z/yaw/pitch`, call `__jose.step(n)` (n frames of 1/30 s, also renders) so `__jose.target` updates, then `placeBlock()` or hold `input.digBtn`. Other hooks: `crops`, `newDay()`, `snapshot()`, `applySave()`, `atlas`, and for stage 3 `RECIPES`, `craft(r)`, `whyNot(r)`, `countItem(id)`, `openCraft(bench)`, `openChest(x,y,z)`, `chests`, `torches`, `lightAt(x,y,z)`, `toolMult(block)`, `ents`, `dig`. Stage 4 adds `animals`, `money` (get/set), `ANI`, `SELL`, `sellItem(id, all)`, `sellEverything()`, `buySeed`, `buyHay`, `buyAnimal(k)`, `placeAnimal`, `liftAnimal`, `animalUse(animal)`, `pickAnimal(maxDist)`, `animalsNewDay()`, `toggleGate`, `upgradeStage4()`. Pin the rain dice by replacing `Math.random` around `newDay()`.

Tips: `inv[sel]` is the held slot, so a test that overwrites a hotbar slot also removes the tool that was there. Stage 3 was tested with a script that crafts the whole chain, times digging with each tool, tills and waters 3 x 3, places torches and checks the light numbers, walks into a fence and stands on top of it, uses the chest through real clicks, and saves and loads (including a stage 2 save).

## Decisions made in stages 2, 3 and 4 (change if you disagree)

- Prices and selling were left for stage 4 and are now done. Seasons are still not built.
- Until stage 4 harvests gave a seed back 50% of the time, so Jose never got stuck without seeds. Stage 4 lowered this to 25% because seeds can now be bought.
- One crop per harvest (matches the 2D game's sell values).
- Crops only grow if the soil is wet at midnight. A dry night just pauses growth; plants never die.
- Stage 3: new worlds still start with only the hoe, can and seeds. The first axe has to be crafted (log -> planks -> sticks -> workbench -> axe), which is the point of the stage.
- Stage 3: no furnace. Copper bars are a workbench recipe. A furnace block would be an easy later addition (one more recipe station).
- Stage 3: torches were floor-only, chests and workbenches have no facing, fences had no gate (stage 4 added wall torches and a gate).
- Stage 3: tools never wear out.
- Stage 4: seasons were NOT built (the user picked market, animals and metals). Every crop still grows all year.
- Stage 4: animals are bought as items and placed in a pen (no herding), and are picked up by holding Dig. One feeding per day, product next morning.
- Stage 4: seeds cost the 2D game's price divided by 10, so a turnip crop (sells 60) is clearly worth it. Free seeds are rarer.
- Stage 4: no furnace; silver and gold bars are workbench recipes like copper.
- Stage 4: wall torches only point at the four sides of a block (no ceiling torches).

## Phone

Some phone previews (for example the viewer that opens a downloaded `index.html`) forbid gamepads, so `navigator.getGamepads()` throws a SecurityError. `pollPad()` in 08_input.js catches that and stops asking (`padBlocked`); before this fix every frame failed and the screen stayed black. Any new browser feature that may be blocked in an embedded page needs the same try/catch.

## Testing stage 4

`tests/stage4.js` drives the game in headless Chrome (needs Playwright, set `PLAYWRIGHT=` if it isn't in `/opt/npm-tools`). Run `node tests/stage4.js`: it prints PASS or FAIL for 33 checks (selling and buying through real button clicks, pen and gate rules, feeding and produce, lifting an animal, wall torches, all 15 upgrade recipes, speeds, patch sizes, v3 and v4 saves). Animals wander at random, so a test that aims at one has to park the other animals out of the way and reset `P.y`, velocity and pitch (compute pitch from `S.eye`).

## Ideas for stage 5

Seasons (only the season's crops grow, `CROPS[i].season` is ready), a furnace block for the metal bars, animal breeding or more animals (sheep, pigs), selling by chest or shipping box, tool upgrade costs in coins, more shop items (fertiliser, bigger bag).

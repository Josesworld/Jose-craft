# Notes for the next build session

Read this first instead of the whole game. Edit the parts in `src/`, then run `./build.sh` to rebuild `index.html`.

**Status: stages 1, 2, 3, 4, 5 and 6 are done.** Left for later: see "Ideas for stage 7" at the end of this file.

## How it's built

- Plain WebGL 1, no libraries, no image files. All textures are painted by code into a 16x16-pixel tile atlas (32 x 32 tiles = 512 x 512 px since stage 5; rows 0-18 are used, see the stage 5 and 6 sections).
- World: 128 x 128 x 64 blocks, one byte per block, island in the sea. Spawn at (64.5, 23, 62.5). Sea level y=18, farm ground top block y=22.
- Chunks are 16 x 16 columns, rebuilt when a block in or next to them changes.
- Every vertex is 7 numbers: x y z, u v, shade, torch light. Chunk meshes are built with all 7 (`upload(arr, old, 7)`); the small meshes (Jose, items, sky) are built with 6 and `upload` pads them.
- Save: run-length-encoded world plus player, bag, growth timers, crops, chests, rain, in localStorage key `jose-hideout-3d-v1` (save format `v: 6`; older saves are upgraded on load). Also export/import as a JSON file.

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
| 02e_seasons.js | Stage 5 data and art: `SEASONS`, `SEASON_LEN`, blocks 35-38 (keg, jar, press, ice), `MACH` table, wine/preserve/cheese items and prices, machine recipes, the machine, ice and per-crop wine and jam pictures, season colours (`SPAL`, `paintSeasonTiles`) |
| 05e_seasons.js | Stage 5 rules: calendar (`calOf`, `calNow`, `seasonDate`), `plantWhy`, ice (`setIce`), `seasonLook`/`seasonSync`, `changeSeason`, machines (`loadMachine`, `collectMachine`, `spillMachine`, `machineAim`), `upgradeStage5()`, `seasonHints` |
| 07d_machine_ui.js | The machine screen (`openMachine`, `renderMachine`) |
| 02f_stage6.js | Stage 6 data and art: blocks 39-40 (furnace, shipping box), items fertiliser, wool, truffle, sheep and pig, `SELL` for wool and truffle, `ANI` entries for sheep and pig, recipes, prices and rules numbers (`FERT_PRICE`, `BAG_STEPS`, `BIRTH_CHANCE`, `GROW_NIGHTS`), atlas row 18 |
| 05f_stage6.js | Stage 6 rules: shipping box pool (`ship`, `shipPut`, `shipTake`, `shipPay`), fertiliser (`fertUse`), shop buying (`buyFert`, `buyBag`, `buyToolUpgrade`, `upgradeCoins`), `upgradeStage6()` for old saves, `stage6Hints` |
| 07e_ship_ui.js | The shipping box screen (`openShip`, `renderShip`) |
| 08_input.js | Keyboard, mouse, touch, gamepad, main loop, start-up |

## Rules worth knowing

- Mud with open sky and no water next to it: mud, then sprouting mud after 18 s, then grass after 18 s more.
- Dirt with open sky and grass next to it turns into grass after 30 s. Covered grass turns into dirt.
- Saplings grow into trees after 100 to 180 s (never round Jose).
- Day clock: 2 game minutes per real second (a day is 12 minutes). Starts Spring 1, 7:00 am.
- `window.__jose` exposes the game state for automated tests (see "Testing" below).

### Farming (stage 2)

- **Use** (right click / F / touch Use / gamepad LT) does: sleep if aiming at a bed, open a workbench or chest, else the held item's job (hoe, can, seeds), else place a block. Holding Use repeats for the hoe and can only.
- Hoe on grass or dirt (clears long grass or a flower above it) gives dry tilled soil (`B.FARM_DRY`). Needs air above. Digging it gives dirt. A solid block built on top turns it back to dirt.
- Seeds on tilled soil make a `B.CROP` block (non-solid, drawn like a sapling). Crop details live in the `crops` Map (block index -> `{ t: crop number, d: days grown }`), not in the world array. `setBlock` removes the record when the plant is replaced.
- Watering can: slot field `w` = splashes left, `canMax(slot)` = 20 (40 for copper). Use on dry tilled soil makes it wet (`B.FARM_WET`) for one splash. Aim at pond water and Use to refill.
- `newDay()` runs at every midnight (`checkNewDay()` in the loop) and when Jose sleeps: each crop of the current season on wet soil gets `d + 1` (until ripe), then all soil dries out. 20% chance of rain (snow in winter, which does not water): rain wets every tilled soil with open sky above and shows rain streaks and a grey sky (`S.rain`, lasts until the next midnight).
- Growth pictures: ripe at `d >= days`; stages 0 to 2 are `floor(d / days * 3)`, stage 3 is ripe.
- Digging a ripe crop gives 1 crop item (id `VEG0 + n`) and a 25% chance of 1 seed back (50% before stage 4). Plants with `regrow > 0` (several, see stage 5): the plant stays and goes back to `d = days - regrow`. Digging an unripe plant needs a ~1 s hold (`cropHard`) and gives the seed back. Digging the soil under a plant uproots it the same way.
- Long grass drops hay 35% and a seed 5% of the time (`grassDrop()`, also when cleared with the hoe).
- Sleeping: Use on a bed after 6 pm or before 5 am. Fade to black, then 7:00 am. Beds can be placed anywhere (a bed is a full block for now). `generate()` puts one in the cabin's north-west corner (62, 23, 52).
- Starter kit (`giveStarterKit()`): hoe, watering can, 6 turnip seeds, 4 potato seeds. Old saves get it too, plus a bed (`upgradeOldSave()`).
- Item ids: 101 coal, 102 stick, 103 copper bar, 110 hoe, 111 watering can, 112 axe, 113 pickaxe, 114 shovel, 120-127 seeds and 130-137 harvested crops for crops 0-7 (stage 5 added 140-146 and 150-156 for crops 8-14: always use `seedOf(ci)`, `vegOf(ci)`, `cropOfSeed(id)`, `cropOfVeg(id)`, never `SEED0 + ci`). Tools have `max: 1` in `ITEMS` so they never stack.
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

### Seasons, more crops and machines (stage 5)

- **Build order in `build.sh`:** `02e_seasons.js` after `02d`, `05e_seasons.js` after `05d`, `07d_machine_ui.js` after `07c`.
- **Calendar:** `SEASONS = ['Spring', 'Summer', 'Fall', 'Winter']`, `SEASON_LEN = 10` (one number: change it and everything follows; a year is 4 x that). `S.cal0` is the day index that counted as Spring 1. `calOf(day)` gives `{ s: season 0-3, d: day of season 1-10, y: year, left: days after today }`; `calNow()` uses `S.lastDay`. Top-left box: `clockText()` ("Spring 3, 7:00 am, rain") and `clockSub()` ("Year 1 \u00b7 7 days left in Spring", element `#clockS`). Toasts name the date with `seasonDate(day)`.
- **15 crops.** `CROPS[i]` is `{ key, name, season, si, seedPrice, days: 3, days2d, regrow, regrow2d, sell, color }`. Every crop ripens after `GROW_DAYS = 3` watered days (the user asked for this; the 2D game's day counts are kept in `days2d`). `regrow` is derived from the 2D number (`regrowFor`: 3 or more gives 2, 1-2 gives 1, 0 gives none). Seed prices (2D / 10) and sell values are the 2D game's, so long-growing crops (pineapple 500, pumpkin 250, cabbage 250) are now very profitable for 3 days of work: rebalance if it feels too easy. Spring: turnip, potato, cucumber, cabbage, strawberry. Summer: tomato, corn, onion, pineapple, pumpkin. Fall: carrot, eggplant, sweet potato, green pepper, spinach. Four growth pictures each, drawn in `paintCrop()` (02b), plus a seed packet and a crop picture.
- **Atlas:** 32 x 32 tiles. Rows 0-11 are as before (first 16 columns). Row 12-13: growth pictures of crops 8-14 (`n = (ci - 8) * 4 + stage`), row 14: their seed packets (cols 0-6) and crops (cols 8-14), row 15: wine bottles, row 16: preserve jars (col = crop number), row 17: keg top, keg side, jar top, jar side, press top, press side, cheese, ice. The fragment shader asks for `highp` float when the phone has it (the bigger sheet needs precise UVs).
- **Season rules.** At a new season (`newDay()` in 05b calls `changeSeason(from, to)` in 05e): every crop whose season is not the new one dies (block removed, record deleted) and a toast says how many; the pond freezes or thaws; grass colours change. Only crops of the current season grow. `plantWhy(ci)` refuses a wrong-season seed ("Tomato is a Summer crop...") and a seed with fewer than 3 days left (planting must be by day 7 of 10). At dawn on the last day there is a warning. Seeds are only for sale in their own season (`buySeed` refuses; the market lists this season's first, the others without buttons) and long grass only drops current-season seeds (none in winter). Seeds already in the bag are kept. Tilled soil is not reset in winter (the 2D game did that; this one doesn't).
- **Winter:** nothing grows, no seeds are sold, it snows instead of rains on 1 day in 5 (`S.rain` is still the flag; `rainWaters()` is false in winter; snow is white points falling slowly in `render()`; the clock says ", snow"). Machines keep working. The sea does not freeze.
- **Ice:** block 38 `B.ICE`, solid, `noPlace`, drops nothing. `setIce(on)` turns every water block above sea level that has no water above it (the pond's top layer; the layer below stays water) into ice, or all ice back into water. `seasonSync()` (look + ice) runs at a season change, after loading, in a new world and in the test hook `setSeason`. Jose is lifted out of new ice. Digging ice leaves a block of water (a hole to fill the can: `waterInSight` and `wetNear` count ice too). Holes refreeze when the game is loaded in winter.
- **Season look:** `paintSeasonTiles(si)` repaints `grassTop`, `grassSide`, `leaves`, `tallgrass` with `SPAL[si]` (spring is exactly the old picture). `seasonLook(si)` re-uploads the atlas to the GPU and clears the icon caches. `seasonSky` tints daylight a little (warm in fall, cool in winter).
- **Machines:** blocks 35 keg, 36 preserves jar, 37 cheese press (`isMachine(b)`). `MACH[block]` = `{ days, mult, cap: 6 }`: keg 2 days x3 (wine), jar 1 day x2 (preserves), press 1 day x2.5 (milk to cheese, 325). State: the `machines` Map, block index to `{ in, out, n, ready }` where `ready` is a day index (`S.lastDay + days`). Use on a machine (`placeBlock`) opens its screen (`openMachine(x,y,z)`, mode `'machine'`, closed by Esc, E or the button; `renderMachine()` in 07d reuses `mkRow`). One kind of crop at a time, up to 6; topping up a running batch is allowed; finished batches must be collected first. A finished machine shows its product floating above it. Digging a machine returns the product (done) or the crop (still working). `newDay()` says how many machines finished. The aim label shows the state (`machineAim`).
- **Items:** 117 cheese, 160-174 wine (`WINE0 + crop`), 180-194 preserves (`JAM0 + crop`), named like "Tomato wine". Sold at the market for 3x, 2x and 2.5x (`SELL`; also included in "Sell all").
- **Recipes (workbench):** keg 8 planks + 3 copper bars, preserves jar 6 stone + 2 copper bars, cheese press 6 planks + 4 stone + 3 copper bars. The 2D game sold machines (8000, 5000, 6000 coins); to buy them at the market instead, add rows to `renderMarket()` at roughly a tenth of that.
- **Save `v: 5`** adds `cal0` and `mach: [[blockIndex, in, out, n, ready], ...]`. An older save goes through `upgradeStage5()`: `cal0 = lastDay` (so the loaded day is Spring 1, Year 1), no machines, one-off season hints (`S.seasonIntro`). Crops already in the ground that are not spring crops stay, don't grow, and die when spring ends.
- **Test hooks added:** `setSeason(si, day)` (jumps the calendar without running days), `calOf`, `calNow`, `seasonDate`, `seedOf`, `vegOf`, `plantWhy`, `rainWaters`, `setIce`, `MACH`, `machines`, `loadMachine`, `collectMachine`, `openMachine`, `renderMachine`, `machReady`, `WINE0`, `JAM0`, `CHEESE`, `clockText`, `clockSub`, `T`, `cropTileName`, `breakBlock`, `waterInSight`, `aimText`, `grassDrop`, `xyzOf`, `hits`, `upgradeStage5`.

### Furnace, more animals, shipping box and shop upgrades (stage 6)

- **Build order in `build.sh`:** `02f_stage6.js` after `02e`, `05f_stage6.js` after `05e`, `07e_ship_ui.js` after `07d`.
- **Block ids:** 39 furnace (`B.FURNACE`), 40 shipping box (`B.SHIPBOX`). **Item ids:** 109 fertiliser (`FERT`), 118 sheep, 119 pig (animals in the bag), 195 wool, 196 truffle. Block ids stay below 256.
- **Furnace:** 10 stone at the workbench. All three bar recipes (copper, silver, gold) are now `furn: true` instead of `bench: true`, so the workbench no longer makes bars. Use on a furnace (`placeBlock`) opens the crafting screen in furnace mode: `openCraft(false, true)` sets `S.furn` and `S.furnOnly`, and `renderCraft` then lists only the furnace recipes under the title "Furnace". `nearFurnace()` (and `nearBench()`) use `nearBlock(id)` in 07b, so a furnace within a few blocks also opens the recipes in the normal crafting screen (key C); `whyNot` says "You need a furnace for that" otherwise. The furnace counts as a torch for light (`isTorchB`), so it glows. Tool upgrades with bars still happen at the workbench.
- **Sheep and pigs:** added to the `ANI` table (sheep 600 coins, wool 80; pig 1200 coins, truffle 160). Item ids 117 and 116 are taken (cheese, cow), so each animal has its own `item` field and `animalOfItem(id)` / `isAnimalItem(id)` replace the old `ANIMAL0 + k` sum (`buyAnimal`, `placeAnimal`, `liftAnimal` all use them). `MAX_ANIMALS` is now 16. Sheep and pigs have their own boxy meshes (`AM.sheep`, `AM.pig` in 04_gl.js; branches in `drawAnimal`). Feeding and collecting work as for chickens and cows.
- **Breeding:** `animalsNewDay()` (05d): babies age first (`baby` counts down nights), then for each kind, two fed, grown animals within 8 blocks of each other give a birth with probability `BIRTH_CHANCE` (0.5) if the farm is not full (16). The baby appears next to its mother with `baby = GROW_NIGHTS` (3) and is drawn at 0.6 size. A baby cannot be fed, cannot be picked up (otherwise lifting it would give a full-grown animal item) and gives no product. The morning message says "A baby chick was born!" (`births` array). Chicks and cows have baby names too (`kid` in `ANI`: chick, calf, lamb, piglet).
- **Shipping box:** 10 planks + 1 copper bar at the workbench. Use on it opens its screen (`openShip()`, mode `'ship'`, closed with Esc/E/I or the button). It is **one shared pool**, not per box: the `ship` Map (item id -> count) holds what was put in, `shipCount`, `shipValue`. Put in 1 / Put in all / Ship everything / Take back. `shipPay()` runs in `newDay()` and pays market prices (`SELL`, so crops, wine, jam and cheese all count) at midnight with a news message, then empties the pool. Only things that have a `SELL` price (what the market buys) can be put in.
- **Fertiliser:** 20 coins at the market (Buy 1 / Buy 10). Use on a young crop (not ripe) puts `f: 1` in its `crops` record (`fertUse`). The next night on wet soil, `newDay()` adds 2 days instead of 1 (capped at ripe) and clears the flag; a dry night keeps it. Fertilised crops say so in the aim label.
- **Bigger bag:** the bag starts at 27 slots. The market sells 36 slots for 500 coins and then 45 for 1500 (`BAG_STEPS`, `bagStep()`, `buyBag()`). `addItem` and the screens use `inv.length`; the bag and chest grids rebuild when it changes. The hotbar (first 9 slots) is unchanged. The size is saved implicitly by the length of the saved bag.
- **Tool upgrades for coins:** market section "Farm shop" lists every upgrade the bag can take (`upgradeRecipes()`) with a Pay button. Price (`upgradeCoins`) is twice what the bars would sell for, e.g. copper hoe 400, copper can 600, silver hoe 1000, gold can 4800 (15 prices in all). Bars can still be used at the workbench instead.
- **Save `v: 6`** adds `ship: [[item, n], ...]`, a 4th value `f` on each crop `[i, t, d, f]` and a 9th value `baby` on each animal. Older saves go through `upgradeStage6()`: empty box, no fertiliser flags, and **one furnace is put in the bag** (otherwise nobody with an old save could melt ore) with a one-off intro hint (`S.stage6Intro`). A new world gets no free furnace.
- **Test hooks added:** `FERT`, `WOOL`, `TRUFFLE`, `ship`, `shipCount`, `shipValue`, `shipPut`, `shipPutAll`, `shipTake`, `shipPay`, `openShip`, `renderShip`, `fertUse`, `buyFert`, `bagStep`, `buyBag`, `upgradeCoins`, `upgradeRecipes`, `buyToolUpgrade`, `upgradeStage6`, `animalOfItem`, `nearFurnace`, `nearBench`, `renderMarket`, `renderCraft`, `births`, `upTo`, `recipeTitle`, `newAnimal`.
- **Test quirks:** the game's own animation loop keeps running in the background, so a test sets `a.t = 999` on animals to keep them still. Birth and rain dice are pinned by replacing `Math.random` (the `__night()` helper in `tests/stage6.js`). `newWorld()` regenerates the whole world, so re-flatten the test field after calling it.

## Jose's colours (from the 2D game)

Skin #e0ae84, hair and beard #5a3b26, hat #8a5a2b / #6b4420 / #b9824a, plaid #a23b32 / #7d2a25 / #c75a4e, braces #3a2a1e, jeans #3d4f73, boots #4a3020.

## Crop numbers (from the 2D game, all in `CROPS` in 02b_farm.js)

Crops (season, seed price, days, regrow days, sell): turnip (spring, 120, 4, 0, 60), potato (spring, 150, 7, 0, 80), cucumber (spring, 200, 9, 5, 60), cabbage (spring, 500, 14, 0, 250), tomato (summer, 200, 9, 3, 60), corn (summer, 300, 14, 3, 100), onion (summer, 150, 7, 0, 80), carrot (autumn, 300, 7, 0, 120), pineapple (summer, 1000, 20, 5, 500), eggplant (autumn, 120, 9, 3, 80), sweet potato (autumn, 300, 5, 2, 120), green pepper (autumn, 150, 7, 2, 40), strawberry (spring, 150, 9, 2, 30), pumpkin (summer, 500, 15, 0, 250), spinach (autumn, 200, 6, 0, 80). In the 3D game every crop takes 3 days (the 2D day counts are in `days2d`). Watering can holds 20 splashes, refilled at the pond. Rain chance 20% waters everything. Tool levels: Standard, Copper, Silver, Gold.

Seasons are enforced since stage 5 (`CROPS[i].si`: 0 spring, 1 summer, 2 fall; the 2D game's "autumn" shows as "Fall").

## Testing

Headless Chrome with Playwright works (`/usr/bin/google-chrome`, args `--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Open `index.html` with `file://`, wait for `window.__jose`, then drive the game: set `P.x/y/z/yaw/pitch`, call `__jose.step(n)` (n frames of 1/30 s, also renders) so `__jose.target` updates, then `placeBlock()` or hold `input.digBtn`. Other hooks: `crops`, `newDay()`, `snapshot()`, `applySave()`, `atlas`, and for stage 3 `RECIPES`, `craft(r)`, `whyNot(r)`, `countItem(id)`, `openCraft(bench)`, `openChest(x,y,z)`, `chests`, `torches`, `lightAt(x,y,z)`, `toolMult(block)`, `ents`, `dig`. Stage 4 adds `animals`, `money` (get/set), `ANI`, `SELL`, `sellItem(id, all)`, `sellEverything()`, `buySeed`, `buyHay`, `buyAnimal(k)`, `placeAnimal`, `liftAnimal`, `animalUse(animal)`, `pickAnimal(maxDist)`, `animalsNewDay()`, `toggleGate`, `upgradeStage4()`. Stage 5 hooks are listed in its section. Pin the rain dice by replacing `Math.random` around `newDay()`, or set `S.rain` and use `setSeason`/`S.time` to move through days (`S.time = (S.lastDay + 1) * 1440 + 5; checkNewDay(true)` runs one midnight).

Tips: `inv[sel]` is the held slot, so a test that overwrites a hotbar slot also removes the tool that was there. Stage 3 was tested with a script that crafts the whole chain, times digging with each tool, tills and waters 3 x 3, places torches and checks the light numbers, walks into a fence and stands on top of it, uses the chest through real clicks, and saves and loads (including a stage 2 save).

## Decisions made in stages 2, 3, 4 and 5 (change if you disagree)

- Prices and selling were left for stage 4 and are now done. Seasons are still not built.
- Until stage 4 harvests gave a seed back 50% of the time, so Jose never got stuck without seeds. Stage 4 lowered this to 25% because seeds can now be bought.
- One crop per harvest (matches the 2D game's sell values).
- Crops only grow if the soil is wet at midnight. A dry night just pauses growth; plants never die.
- Stage 3: new worlds still start with only the hoe, can and seeds. The first axe has to be crafted (log -> planks -> sticks -> workbench -> axe), which is the point of the stage.
- Stage 3: no furnace. Copper bars were a workbench recipe (stage 6 moved all bars to a furnace).
- Stage 3: torches were floor-only, chests and workbenches have no facing, fences had no gate (stage 4 added wall torches and a gate).
- Stage 3: tools never wear out.
- Stage 4: seasons were NOT built (the user picked market, animals and metals). Stage 5 built them.
- Stage 4: animals are bought as items and placed in a pen (no herding), and are picked up by holding Dig. One feeding per day, product next morning.
- Stage 4: seeds cost the 2D game's price divided by 10, so a turnip crop (sells 60) is clearly worth it. Free seeds are rarer.
- Stage 4: no furnace; silver and gold bars were workbench recipes like copper (stage 6 moved them too).
- Stage 4: wall torches only point at the four sides of a block (no ceiling torches).
- Stage 5: **a season is 10 days** (`SEASON_LEN`). The 2D game has 30, far too long for a 12-minute day. With 3-day crops, 10 days allows 3 harvests (days 1, 4, 7, 10) and planting up to day 7. A year is 40 days. A day is 12 real minutes, so a season is about 2 hours of play and a year about 8 hours (less when Jose sleeps through the night). If that feels slow, a 7-day season still allows 2 harvests; it is the one number `SEASON_LEN`.
- Stage 5: **"all crops 3 days"** (the user's answer) was read as every crop, old and new, ripening after 3 watered days. Regrowing crops still regrow (1 or 2 days). Sell prices and seed prices were not touched, so the 2D game's slow crops are very rewarding now. Offer a rebalance.
- Stage 5: machines are **crafted at the workbench** (not bought), because the game is about crafting. Each holds 6 (the 2D press had no limit). Changing to buying is a small edit.
- Stage 5: old crops die at the end of their season (like the 2D game, `cropsDieAtSeasonEnd`). Crops that are still in the ground when a new season starts are removed with no refund, and the news message says how many.
- Stage 5: the pond freezes in winter and Jose can walk on it (the 2D game's pond stayed open; ice was the user's idea). The sea stays open.
- Stage 5: no rain in winter (the 2D game too): the 1-in-5 weather is snow, which does not water the soil.
- Stage 5: an old save starts a new calendar on the day it is loaded (Spring 1, Year 1) rather than guessing a date.
- Stage 6: the user chose all four ideas (furnace, more animals, shipping box, shop upgrades) and said **leave the crop prices alone**. Crops ripen in 3 days but still sell at the 2D game's slow-crop prices, so pineapple (500) and cabbage (250) are still very rewarding. Offer a rebalance later if it feels too easy.
- Stage 6: the furnace is a separate screen (it only lists melting) and takes over bar-making completely. Old saves get one free furnace; new worlds must craft theirs from 10 stone.
- Stage 6: animals are capped at 16 in total (sheep and pigs share the cap) so a big herd cannot slow the game down. Babies count towards the cap.
- Stage 6: fertiliser is a flag on the crop record (`f`), not a soil state. It is used up on the next watered night.
- Stage 6: the shipping box is one pool for the whole farm, so it does not matter how many boxes are built. It pays at midnight at the normal market price (no bonus, no fee).
- Stage 6: coin tool upgrades cost twice the bars' sell value, so melting the ore and using bars is always the cheaper route. The coin route is for people who have no ore.
- Stage 6: bag sizes are 27, then 36 for 500 coins, then 45 for 1500 (the bag stays 9 slots wide).

## Phone

Some phone previews (for example the viewer that opens a downloaded `index.html`) forbid gamepads, so `navigator.getGamepads()` throws a SecurityError. `pollPad()` in 08_input.js catches that and stops asking (`padBlocked`); before this fix every frame failed and the screen stayed black. Any new browser feature that may be blocked in an embedded page needs the same try/catch. `tests/phone.js` now plays the game on a 390 x 780 touch screen inside a sandboxed iframe where `localStorage` and `getGamepads()` both throw (it serves the page from a tiny local web server because headless Chrome crashes on a sandboxed `srcdoc`): tap Play, winter snow, ice, the market and machine screens by finger, then a whole 41-day year. Run it after every stage. Two lessons from writing it: take screenshots last (in the phone emulation a screenshot can leave later touch taps a few pixels off), and keep the top-left date box narrow on touch screens (`body.touch #clock` in 01_head.html) so it does not run under the Bag, View and menu buttons.

## Testing

Four test files, all run with node and print PASS or FAIL: `tests/stage4.js`, `tests/stage5.js`, `tests/stage6.js`, `tests/phone.js`. Counts at the end of stage 6: stage4 33, stage5 32, stage6 39, phone 18, all passing. `tests/stage4.js` drives the game in headless Chrome (needs Playwright, set `PLAYWRIGHT=` if it isn't in `/opt/npm-tools`). Run `node tests/stage4.js`: it prints PASS or FAIL for 33 checks (selling and buying through real button clicks, pen and gate rules, feeding and produce, lifting an animal, wall torches, all 15 upgrade recipes, speeds, patch sizes, v3 and v4 saves; it switches to Fall to buy carrot seeds because seeds are seasonal now). Animals wander at random, so a test that aims at one has to park the other animals out of the way and reset `P.y`, velocity and pitch (compute pitch from `S.eye`).

## Ideas for stage 7

A loom (wool into cloth or yarn to sell), a mill or oil press for more machines, sheep that regrow wool on a schedule instead of daily, a barn or coop block that holds animals without fencing, fishing in the pond, a crop price rebalance (the user said leave it in stage 6), selling to a shipping box that also pays a small bonus, a shop for new decorations.

**Stage 5 tests:** `tests/stage5.js` has 32 checks: all 15 crops have 4 different growth pictures and no two pictures share an atlas square, the 10-day calendar and year, planting rules, 3-day ripening, regrow, season change killing crops, wrong-season crops not growing, seasonal seeds in the market and grass, winter ice and thaw, snow, the three machines (loading, timing, prices, screen, digging), saving (v5 round trip, v4 upgrade, winter save), the grass and leaf colours per season, and no page errors. It also writes screenshots to `$SHOTS`.

**Stage 6 tests:** `tests/stage6.js` has 39 checks: the 16 new pictures on atlas row 18, the furnace (recipes, light, nearby rule, its screen, melting by click, aim label), the four animal kinds and prices, buying and placing sheep and pigs, wool and truffle, every breeding case (none for unfed, mixed kinds, far apart, a single animal, a baby only, a full farm and a bad dice roll; a birth when everything is right; babies cannot be fed or lifted; growing up after 3 nights), the shipping box (recipe, screen by clicks, take back, ship everything, saving, midnight pay), fertiliser (buying, one use, young plants only, 2 days in one night, dry night keeps it), the bigger bag (27, 36, 45, no more) and its screens, all 15 coin tool prices, saving v6 and upgrading a v5 save, and no page errors. Run it with `SHOTS=/tmp/shots node tests/stage6.js` to get screenshots. `tests/phone.js` now also taps through the furnace, shipping box and bigger bag on a phone-sized touch screen.

# Jose's Hideout 3D

A blocky 3D farming and building game starring Jose, the farmer from *Jose's Hideout Farm*.

**To play:** open `index.html` in a web browser (Chrome, Edge, Safari or Firefox). It works offline and saves your world in that browser.

## Stage 1

- Jose in 3D: straw hat, full beard, red plaid shirt with braces, work jeans, brown boots.
- A small island with Jose's log cabin, a pond with a muddy bank, woods, boulders and a mountain.
- Dig blocks and place them to build. Wood, stone, coal, copper, dirt, sand and mud.
- Mud grows grass: put mud on dry ground with open sky above and it sprouts, then turns into grass.
- Saplings from leaves grow into new trees. Water fills any hole dug next to it.
- Day and night (a day lasts 12 minutes). No monsters.
- Keyboard and mouse, touch screen, or gamepad.

## Stage 4 (this version): market, animals, silver and gold

- A market stall stands next to the cabin. Use it to sell crops, eggs, milk and metal bars, and to buy seeds and hay. You start with 200 coins, shown at the top left.
- Buy a chicken or a cow, hold it and Use it inside a fenced pen to set it down. Feed each animal hay every day and it gives an egg or milk the next morning (Use on it to collect). Hold Dig on an animal to pick it up again.
- Fence gates (2 planks and 4 sticks at the workbench). Use opens and shuts them. Animals can't climb fences or pass a shut gate.
- Silver and gold ore deep in the mountain. Melt it into bars at the workbench and upgrade tools to Silver and then Gold. Better tools dig faster, and the hoe and can cover more: Silver 5 x 5, Gold 7 x 7.
- Torches can now be stuck on the side of a wall.
- Seeds from harvests and long grass are rarer now that seeds can be bought.
- Worlds saved in earlier stages still load and get the market, 200 coins and the new ore.

## Stage 3: tools and crafting

- A crafting screen (press C, or Bag then Crafting). By hand: logs make planks, planks make sticks and a workbench, coal and a stick make torches.
- A workbench makes an axe, pickaxe, shovel, chest and fence. The right tool digs much faster: an axe on wood, a pickaxe on stone and ore, a shovel on dirt, grass, sand and mud.
- Copper: dig copper ore deep in the stone, melt it into bars at the workbench, and upgrade the hoe, watering can, axe, pickaxe and shovel. A copper hoe tills and a copper can waters a 3 x 3 patch, and the can holds 40 splashes.
- Chests store things (dig one up and it spills). Fences are one and a half blocks high.
- Torches light up the night around them.
- Worlds saved in stages 1 and 2 still load.

## Stage 2: farming

- A hoe, a watering can and seeds to start with. Till grass or dirt into soil, plant seeds, water them.
- Eight crops with the numbers from the 2D game: turnip, potato, cucumber, cabbage, tomato, corn, onion, carrot. Each has four growth pictures, from sprout to ripe.
- Crops grow overnight, but only on wet soil. The can holds 20 splashes and is refilled at the pond. One day in five it rains and waters every open field.
- Sleep in the bed in your cabin (after 6 pm) to skip the night and wake up at 7 am. You can place more beds anywhere.
- Harvest ripe crops by digging them. Cucumbers, tomatoes and corn keep growing and give more. Seeds come back from harvests, and long grass sometimes hides one.
- Worlds saved in stage 1 still load, and get the new tools and a bed.

## Coming next

- Seasons (only the season's crops grow) and a furnace.

## Files

- `index.html` is the whole game in one file. This is the one you open to play.
- `src/` holds the same game split into smaller parts, which are easier to change.
- `build.sh` joins the parts in `src/` back into `index.html`.
- `NOTES.md` is a short summary for whoever works on the game next.
- `tests/stage4.js` is an automatic check of stage 4 (runs the game in a headless browser).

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

## Stage 3 (this version): tools and crafting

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

- Stage 4: extras (selling crops, animals, seasons, silver and gold tools).

## Files

- `index.html` is the whole game in one file. This is the one you open to play.
- `src/` holds the same game split into smaller parts, which are easier to change.
- `build.sh` joins the parts in `src/` back into `index.html`.
- `NOTES.md` is a short summary for whoever works on the game next.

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

## Stage 6 (this version): furnace, sheep and pigs, shipping box, shop

- **Furnace** (8 stone and 2 coal, made at a workbench). It glows like a torch. Metal bars are now melted at a furnace instead of a workbench. Stand within a few steps of one, or press Use on it.
- **Sheep and pigs:** sheep give wool (85 coins) and pigs give truffles (120 coins). They are bought, set down and fed like chickens and cows. The farm now holds 16 animals.
- **Babies:** two fed animals of the same kind that stand close together can have a baby overnight (4 chances in 10). A baby is small, can't be fed or carried, and grows up after 3 nights.
- **Shipping box** (10 planks and 1 copper bar). Put in anything the market buys. At midnight it pays full price for everything in it and empties itself.
- **Fertiliser** (30 coins, or 2 from 6 hay): a fertilised plant grows 2 days per watered night, so a crop ripens in 2 days instead of 3.
- **Bigger bag:** two extra rows of 9 slots for 400 and then 1200 coins (27, 36 and 45 slots).
- **Prices rebalanced:** crops pay less than before (every crop now takes 3 days), and tool upgrades cost coins on top of the bars: copper 100, silver 250, gold 600.
- Worlds saved in earlier stages still load. They keep their bag size and get a one-off explanation of what is new.

## Stage 5: seasons, more crops and machines

- **Four seasons:** Spring, Summer, Fall and Winter, 10 days each (a year is 40 days). The date is in the top-left box, with the days left in the season.
- **Each crop has its season.** It only grows then, its seeds are only sold then, and it dies when the season ends. The market lists this season's seeds first. Plant by day 7 of a season so the crop can ripen.
- **Winter** is a quiet month: nothing grows, the pond freezes into ice (dig a block of ice to make a hole and fill the can) and it snows instead of rains. The grass and the leaves change colour with the season.
- **15 crops:** the 8 from before plus pineapple, eggplant, sweet potato, green pepper, strawberry, pumpkin and spinach, with the 2D game's prices. Every crop ripens after 3 watered days.
- **Machines** made at the workbench: a keg (crops into wine in 2 days, worth 3 times), a preserves jar (crops into preserves in 1 day, worth 2 times) and a cheese press (milk into cheese in 1 day, worth 2.5 times). Use one to load it and to collect. They work in winter too. Sell the results at the market.
- Worlds saved in earlier stages still load. They start a calendar on the day you load them (Spring 1).

## Stage 4: market, animals, silver and gold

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

- Ideas are listed in `NOTES.md` (selling animals, a loom for wool, and more).

## Files

- `index.html` is the whole game in one file. This is the one you open to play.
- `src/` holds the same game split into smaller parts, which are easier to change.
- `build.sh` joins the parts in `src/` back into `index.html`.
- `NOTES.md` is a short summary for whoever works on the game next.
- `tests/stage4.js`, `tests/stage5.js`, `tests/stage6.js` and `tests/phone.js` are automatic checks (they run the game in a headless browser; `phone.js` plays it on a phone-sized touch screen).

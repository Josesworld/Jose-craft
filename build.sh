#!/bin/sh
# Joins the parts in src/ into index.html
cd "$(dirname "$0")"
cat src/01_head.html src/02_blocks.js src/02b_farm.js src/02c_craft.js src/02d_market.js src/02e_seasons.js src/02f_stage6.js src/02g_stage7.js src/02h_town.js src/02i_people.js src/03_world.js src/03b_town.js src/03c_town.js src/04_gl.js src/05_play.js src/05b_farm.js src/05c_craft.js src/05d_market.js src/05e_seasons.js src/05f_stage6.js src/05g_stage7.js src/05h_testmode.js src/05i_town.js src/05j_people.js src/06_render.js src/07_ui.js src/07b_craft_ui.js src/07c_market_ui.js src/07d_machine_ui.js src/07e_ship_ui.js src/07f_barn_ui.js src/08_input.js > index.html
printf "</script>\n</body>\n</html>\n" >> index.html
echo "Built index.html"

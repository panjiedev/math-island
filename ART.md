# 美术素材说明

岛屿背景位于 [public/art/island.png](public/art/island.png)，用内置图像生成工具制作。以下为最终提示词。

> Create one premium finished 2D GAME LEVEL background illustration, ultra-wide LANDSCAPE 16:9. Original charming sunny seaside RPG world map. A whole beautiful emerald island floating in bright luminous tropical turquoise lagoon water, high bird's eye three-quarter orthographic view from above, NO sky/horizon. Island fills the screen almost edge to edge with wavy beach and grassy ledges. Art directed polished cozy anime farming game illustration, hand-painted gouache, very appealing bold readable chibi buildings with rich saturated terracotta and teal roofs, crisp dark warm colored linework, beautiful sunlit highlights, lush trees, tiny flowers, sand, rocks, sparkling white coastal foam, dappled soft cast shadows. Designed, not busy. The entire middle is a WALKABLE sunny grassy village plaza with a wide ivory ochre walking path ring and radiating paths connecting buildings. Center of plaza is entirely flat, open, a pretty empty circular paved medallion with subtle compass rose in the paving stones at exact image center, NO buildings or objects there. No people.
> Essential layout: EXACTLY EIGHT prominent unique adorable landmark buildings laid out as a large oval around the open center, equally sized, distinct and well separated. Each house occupies ~13% of the image width. TOP ROW from left to right: (1) at x25% y25% teal roof railway station with a big round clock and tiny steam train, (2) at x50% y21% tall iconic red and ivory striped lighthouse with glowing golden lantern and a couple of rocky outcrops behind, (3) x75% y25% stone windmill with big white blades and golden wheat. MIDDLE LEFT at x14% y50% a colorful fruit shop with striped awning and apples in crates, MIDDLE RIGHT at x86% y50% a pink cake bakery with giant strawberry shortcake roof. BOTTOM ROW from left to right: x25% y73% a little wood workshop with blue roof and timber planks, x50% y80% little wooden harbor wharf extending into the water with crates and a small cute white sailed boat, x75% y73% a fantasy midnight blue domed astronomy observatory with a golden telescope. Each location approachable via winding paths. Keep some beach and water visible all around, island silhouette horizontal. Clear warm morning colors. Professional high quality game asset, NO UI, absolutely no lettering or words or labels, no badges, no text, no buttons, no borders, no characters, no symbols above the buildings.

角色、伙伴和影怪为直接编写的 SVG，位于 [public/art](public/art)。题目插图由 [MathArt.vue](src/MathArt.vue) 根据题目参数绘制。地图交互点依据 1672 × 941 坐标系在 [places.ts](src/places.ts) 定义。

## 群岛远航地图

三座岛的背景各自使用内置图像生成工具绘制，任务点和角色在 [IslandField.vue](src/IslandField.vue) 中叠加。BOSS、奖品及岛屿收藏品为原创 SVG。以下为生成背景时使用的共同提示和各岛场景提示。

> Create one premium, finished 2D RPG playable island map background, landscape 16:9. High bird's-eye 3/4 orthographic view, NO sky or horizon. Cozy original anime adventure game world, rich gouache-painted colors, bold crisp warm dark outlines, sunlit chibi landmarks, luminous detail with convincing little cast shadows, readable and beautifully art directed. A single standalone island fills the frame nearly edge to edge, sea with white foam on all sides. CAREFUL composition critical for interactive game. Three clear distinct landmarks only, in a triangle around a LARGE OPEN CENTRAL PATH JUNCTION. A spacious empty flat circular platform in the north center at x50% y26% for a guardian to appear later, backed by an epic natural landmark. A single large whimsical building on the left at x23% y48%. Another building on the right at x77% y48%. A wide winding trail connects these three landmarks to a clear open empty flat plaza in the middle and continues straight down to a short arrival pier at x50% y84%, with a little boat. Keep middle and center bottom unobstructed. The island is uninhabited. Background asset ONLY. Absolutely NO people, creatures, words, text, lettering, labels, numbers, arrows, badges, icons, paths made of dots, UI, borders or watermark.

[coral.png](public/art/coral.png)

> Bright tropical CORAL island: luminous clear turquoise ocean, golden sands, palms, abundant giant pink branching corals and shells around the shoreline, tropical flowers, colorful cliffs. Left building is a pearl farm with a giant open lavender seashell with a single huge glowing white pearl. Right is an adorable mint seaside shop under a red-and-ivory striped awning, shells in baskets, starfish decorations. Northern circular platform of sand and engraved sea tiles backed by a majestic coral-encrusted pink rock arch and little waterfalls. Warm sunny vacation mood. Wide gentle cream sand walkways.

[ice.png](public/art/ice.png)

> Magical aurora ICE island: deep sparkling sapphire and violet sea with ice floes, brilliant icy blue cliffs, snowy fir trees, aurora-colored crystals. Left landmark is an arched suspended timber and turquoise ice block bridge crossing a little blue chasm between the path and a tiny cottage, prominently visible. Right landmark is an adorable astronomy observatory with a midnight-blue dome, brass telescope, yellow glowing windows. The north platform is a circular frozen arena with a faint snowflake pattern backed by a glacier cave framed with huge faceted blue crystals and aurora green illumination. Cool soft twilight with warm lanterns, vivid and uplifting. Pale blue walkways.

[volcano.png](public/art/volcano.png)

> Cozy volcanic forge island: vibrant orange lava streams flowing beneath basalt pillar cliffs, highlights of lush ruby-red autumn trees and golden grass, patches of jade foliage. Deep teal ocean, steam where lava meets water. Left landmark is a crystal mine entrance framed with timbers and a little rail cart full of shining gold ore. Right landmark is a cute chunky dwarven blacksmith forge building with copper roof, glowing furnace, anvil, pipes and chimney. North is a broad circular flat obsidian platform with a gold stone ring, backed by an epic small glowing volcano and bright orange lava falls to either side. Safe warm tan walkways cross the lava on bridges. Exciting fiery sunset palette, inviting for children.

## 主岛传说 · 雷云鲸

[StormWhale.vue](src/StormWhale.vue) 用原创 SVG 绘制鲸鱼、云鬃和闪电角。[StormStage.vue](src/StormStage.vue) 分层绘制海面、灯塔、小船、晴空和彩虹，复用芽芽与当前头饰。道具、鲸的表情和天气随章节与攻防变化。开启系统的「减少动态效果」后，场景切换保留关键画面，取消连续动画。

## 云朵派对

三张天空背景使用内置图像生成工具制作，保留原尺寸，转为 WebP 后放在 `public/art`。以下为每张图使用的共同提示词和各自追加的场景描述。

> Create one finished 2D storybook game background, wide landscape 16:9, for an original children's sky-jumping game. Looking out through the sky high above an ocean of soft billowy clouds. The entire middle 50% of the frame is clear open luminous sky with lovely atmospheric color gradation, only faraway hazy clouds at the bottom. Frame the LEFT and RIGHT edges with charming floating scenery at mid height, and clouds spilling into bottom corners with a feeling of great depth. Beautiful hand-painted anime gouache, bold readable chibi shapes, crisp fine colored outlines, saturated colors, luscious soft modeling, dappled light, sparkling rim lights, magical uplifting mood. Background illustration ONLY. No text, characters, faces, track, foreground platforms, markings, UI, border or watermarks.

[海风草原](public/art/sky-breeze.webp)

> SEA BREEZE MEADOW. Bright turquoise summer sky. On the left a beautiful little red-roofed cream windmill with big white sails on a lush floating green meadow, narrow waterfall flowing into clouds. Wild daisies and yellow flowers, willow trees and an inviting little wooden fence. A little orange and white striped hot air balloon in the distance on the right. Fresh sunlight and cobalt shadows.

[莓果糖谷](public/art/sky-berry.webp)

> BERRY VALLEY. A luminous peach and bubblegum pink sunset, tangerine light. On the left, a delicious floating cake island topped with a beautiful strawberry shortcake cottage with a giant shiny red strawberry on the roof, melty white whipped cream frills. On the right wafer sticks, pink candy trees, twisting candy canes and smaller floating cakes with cherries. Big juicy berries framed by bright mint leaves and white strawberry flowers at the outer corners.

[月光星河](public/art/sky-moon.webp)

> MOON RIVER. A magical deep sapphire blue starlit sky, milky way and a wisp of turquoise aurora, periwinkle and violet moonlit clouds. On the left a beautiful soaring little fantasy observatory tower with midnight blue conical roof with golden finial on a floating island studded with turquoise crystals and a thin waterfall sparkling with reflected moonlight. On the right a large slim glowing golden crescent moon and delicate shooting stars. Dreamy, never scary.

主岛入口的彩虹云在 [PartyBadge.vue](src/PartyBadge.vue) 中用 SVG 绘制。三件头饰采用芽芽的 128 × 128 坐标系，分别保存在 [飞行风镜](public/art/hat-breeze.svg)、[草莓蝴蝶结](public/art/hat-berry.svg) 和 [星月魔法帽](public/art/hat-moon.svg)。[Sprout.vue](src/Sprout.vue) 和主岛的 Phaser 场景使用同一套图层。

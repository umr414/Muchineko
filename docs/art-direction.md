# Muchineko art and sound

Built-in Imagegen generated the transparent source drawings from the supplied Muchineko concept and successive character studies. All twelve selected PNGs are in [art](../art). The source photos are not distributed with the game.

## The cat

The run cycle uses separate poses for stretch, front contact, gathering, rear contact and push-off. [Rusty Animator’s cat run breakdown](https://rustyanimator.com/cat-run-cycle/) informed the sequence. [Aseprite’s guide to sheets](https://aseprite.org/docs/sprite-sheet/) and [its onion-skinning guide](https://aseprite.org/docs/onion-skinning/) informed how I organized the cels and checked their alignment along a common floor line.

![The eight running cels in each weight class](animation-check.png)

The first two rows in each action sheet form the eight-frame gallop. The last row supplies crouch, cover and contact poses. Each cel contains a complete drawing. The [light](../art/neko-light.png), [round](../art/neko-round.png) and [heavy](../art/neko-heavy.png) sheets use the same ordering. The six [seated drawings](../art/neko-rest.png) supply the homecoming poses and app icon.

![Jump sequences and slides at three weights](motion.png)

The [jump and slide sheets](motion-art.md) add twelve airborne drawings and a dedicated slide for each weight. The importer registers the jump poses around the centre of the painted silhouette. Rising speed drives the first six poses. Distance to the predicted landing drives the next six. The sequence can speed up during a dive or slow down on a long drop.

The title and pause portraits use one 3D model. During a grooming cycle the near paw rises for two licks, sweeps behind the ear and strokes the cheek. The portrait keeps a separate clock while the game is paused. The small version uses bolder contours and lighter screentone.

The importer checks transparent margins, writes source rectangles to `web/frames.js` and maps the drawings to the game palette, then produces lossless WebP textures. Only the cat’s fur reaches pure white. The paper grain is painted before the player, so it never tints the white coat. Weight changes select a different sheet while the cat is on a surface. The minimum interval between switches prevents flashing at a weight boundary.

## Scenery

| Back to front | Where it comes from |
| --- | --- |
| Sky, sun, birds and distant city silhouettes | `web/atmosphere.js` with drawings and a Canvas fallback in `web/sky.js` |
| Towers | [Skyline](../art/skyline.png) |
| Upper cloud banks | [Clouds](../art/clouds.png), two moving passes |
| Middle neighborhood | [Apartments](../art/apartments.png) |
| Road and shops | [Shopfronts](../art/shops.png) and a drawn street |
| Power poles | `web/poles.js` draws supports and slack cables between their insulators |
| Playable structures | `web/lines.js` draws the five city levels. `web/city.js` draws the original rooftops and obstacles. |

The sky changes with the camera elevation. Simple vertical gradients separate the neighborhoods and fade out near the road. The pole layer scrolls faster than the buildings and slower than the playable roofs.

The shared ramp in [palette.js](../web/palette.js) goes from ink `#111111` through slate `#85898B` to warm paper `#F0EADD`. Vermilion `#DC3024` marks the sun, climb flags and hazard stripes. The sun fades vertically into whatever sky lies behind it. The GPU pass layers gradient fog between buildings, softens distant shadows and lets light through gaps in the skyline. Grain and the vignette apply to the background only.

## Controls and lettering

[Apple’s introduction to Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) describes the material’s relationship with underlying content and changing light. [Kube’s refraction study](https://kube.io/blog/liquid-glass-css-svg/) illustrates how the profile of a glass edge affects displacement. Muchineko uses its own [WebGL 2 implementation](../web/glass.js). Each control has a rounded distance field with a curved edge. The surface normal bends rays into the current game image using a refractive index of 1.49. The renderer varies the blur by surface depth, adds reflections at grazing angles, adjusts the tint to the scene and places a small glint at the point of contact. A second, less expensive path uses successive rounded clips and samples of the game image when WebGL is unavailable.

[Space Grotesk](https://fonts.floriankarsten.com/space-grotesk) provides the geometric numerals and lettering inspired by [Aeonik Fono](https://cotypefoundry.com/our-fonts/aeonik-fono). Zen Maru Gothic supplies the Japanese. A pair of slim strokes separates **WEIGHT** from **体重** and each route name from its Japanese caption. All fonts are bundled. Japanese copy is decorative, with English labels left intact.

## Animated title

![Title and 3D cat](opening.png)

The [mascot](../web/mascot.js) uses a 3D mesh with articulated ears, whiskers, paws and tail. The first WebGL pass writes the coat pattern, shade and depth. A second pass reads neighboring depths to draw ink around the silhouette and short creases between the paws. A rotated dot grid is adapted from [GameShipKit’s MIT-licensed Manga Screentone shader](https://godotshaders.com/shader/manga-screentone-post-process-dots-lines-crosshatch-ink-outlines/). The attribution and license are at the top of the script. [Maxime Heckel’s outline study](https://blog.maximeheckel.com/posts/moebius-style-post-processing/) informed the treatment of edges. Three repeating offsets give the lines a slight hand-drawn wobble at six changes per second. A software rasterizer can draw the same pose without WebGL.

The [title scene](../web/foyer.js) layers distant buildings, slack wires, a commuter train, a rooftop and a folded paper plane. The cat turns and reaches as the user changes routes and lessons. The large title contracts into the corner wordmark. A single glass highlight travels between route rows and changes shape to sit under the practice tabs. Text fades overlap the camera movements.

[The camera](../web/passage.js) keeps the sun at half the screen width and height. The menu, high sky and roofs share the same sun radius at the transition. Glow around the sun and tins uses local gradients. The 2D city, sprites, 3D title and controls all render live.

| Practice | Automatic retry |
| --- | --- |
| ![Practice tabs](guide.png) | ![Score at the top of a retry](recap.png) |

## Building the waterfront

The title lake uses two moving sets of normals and samples the shoreline through them. The normal field follows the small-wave approach in [NVIDIA’s water simulation chapter](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models). [The 2D water reflection tutorial](https://gamedevserj.github.io/posts/2d-water-shader-tutorial/) illustrates how a surface can reflect a separate scene texture. The [lake shader](../web/water.js) and Canvas fallback use the distant bank before the train and cat are drawn. The reflection stays clear of the moving train. Its highlights use warm paper over the slate water.

The [sun texture](../web/sun.js) contains the vertical fade of the disc and several scales of bloom. The title, high sky, Canvas backdrop and atmosphere shader sample that same disc at the center of the viewport. On the upper route, two layers of hand-drawn cloud banks cross the towers at different speeds. The [foreground structures](../web/lines.js) sit on street footings or on cross-arms attached to poles. Slack cables use both poles’ coordinates. The older [Linear route](../web/city.js) retains its own facades and canopies.

## Sound

The original instrumental **Last Light** and the city ambience **Distant City** were made for Muchineko using OpenAI Sound. The 84-second musical loop and 33.75-second street loop have crossfades baked into the audio before compression. [The mixer](../web/mix.js) decodes the local files on the first interaction, then schedules their levels and the music filter on the Web Audio clock. Pausing softens the percussion. The climb takes the city farther away. Both tracks return without restarting when the cat reaches the ground.

[The effects](../web/sound.js) are synthesized with oscillators, envelopes, filtered noise, a short stereo room and a shared compressor. Weight changes pitch and landing energy. Paw contacts change with the surface. [The audio test](../tests/audio.cjs) compares the loudest weighted 100 ms of each foreground cue and checks for excessive peaks when multiple events coincide. The repeated footfalls are deliberately quieter. Music and effects have separate gains ahead of the compressor. The effects gain includes the room echoes and city loop. Moving either slider applies a 25 ms ramp to avoid clicks.

## Imagegen prompts

The first entry is the design study. The remaining entries correspond to the selected source files. All used the built-in image generation tool with transparency enabled.

### Cat pose study

```text
Asset type: production 2D side-scrolling mobile game sprite sheet, true transparent background.
Input image 1 is the user's game concept. Extract and adapt ONLY the plump little black and white cat jumping inside the phone. Redraw him as twelve clean animation cels, NOT a poster. Keep the distinctive profile, whimsical Japanese ink-drawing character, round tiny chubby mochi soft body, little short chubby legs with rounded paws, short upward-curving black tail, black ears with one dark patch covering the back of the head and one rounded small black patch on the rump. Unmistakably a cute Japanese pet cat, dot eyes, tiny cat mouth and nose, three delicate whiskers, subtle pale peach cheek marks. Face toward the RIGHT in absolutely every frame. Warm charcoal-black fine crisp ink outline, FUR IS SOLID PURE OPAQUE BRIGHT WHITE #FFFFFF. Flat traditional Japanese animation cels. No off-white tint, no color cast, no collar, no shadows, no gradient. Each cel is small, clean and tactile, beautiful timeless minimalist Japanese stationery character art. No texture on white fur.
LAYOUT IS CRITICAL: landscape canvas 3:2 aspect ratio. Exactly FOUR regularly spaced columns and THREE regularly spaced rows, 12 separate cats in total, one complete isolated cat in the center of EACH equal rectangular cell, wide transparent gutters on all sides, invisible grid. Cat head stays the same size and design throughout. No touching neighboring sprites, no crop. Show all four paws in natural side view with the far legs staggered behind the near ones. Make each silhouette clearly different as a successive animation frame. No labels, frames, text, numbers, dividers, ground line, scenery or effects.
The first TWO ROWS are consecutive frames of ONE lively, physically correct 8-frame gallop cycle, reading left to right:
Row 1: (1) suspended long leap, forepaws reach right, back paws extend left, belly low. (2) first forepaw lands, the other still reaches ahead, hind legs trailing. (3) both forepaws pass under the chest, hips lifting, hind paws swing forward. (4) spine arches, front legs fold up, rear paws curl underneath, cat gathers to a compact little ball midair.
Row 2: (5) rear feet reach forward to touch down under belly while forepaws curl over them; (6) rear legs crouch planted under hips, head lifts, both front paws raised; (7) hind legs pushing backward on the ground, chest tilts up and front paws reach forward; (8) long powerful takeoff, last back paw pushes off far behind, arms stretching forward.
Row 3: separate jump sequence of the same cat: (9) low compressed crouch with all paws together preparing to pounce, (10) diagonal leap up to the right, little extended paws like the reference image, (11) falling diagonally down to the right with both front paws out, back arched and black tail up high, (12) soft squat landing on all four paws, eyes squeezed shut.
Only the spaces between sprites should be transparent, keep every cat's white coat fully opaque.
```

### neko-light.png

```text
Edit target: the supplied transparent cat sprite sheet. Preserve the exact 4 column x 3 row layout, the count of twelve cels, one in each cell, their poses, proportions, coat pattern, and right facing direction. This is a precise character design revision for the original game's player. Make BOTH little eyes clearly visible on the cat's cute face in the eleven open-eyed frames. Move the black ear patch just enough toward the back of the head to leave the cheek and nearest eye area white, and give him two tiny matching round charcoal eyes, small triangular nose, a tiny w-shaped mouth and very fine whiskers, rosy dash at the cheek. He should look like a sweet Japanese white stationery cat, calm and focused ahead with the same face, not looking upward. Keep the white part SOLID NEUTRAL PURE WHITE #FFFFFF, warm charcoal ink stroke, crisp and consistent, simple minimal Japanese manga pet drawing, no gradients, no tint in the white fur, no fur texture. Keep the black tiny curved tail and the spot on his back. Final bottom right frame has happy squeezed shut eyes on landing. Same exact 8 galloping cels, then 4 pounce cels, exactly 12 isolated whole cats. The spaces between sprites are fully transparent, no drop shadow, no halos or ground, no letters or extra objects, no graphic effects.
```

### neko-round.png

```text
Edit only the belly size on this 4 column by 3 row transparent sprite sheet of the user's black-and-white cat. This is the second, PLUMP in-between weight form after eating food. Increase the volume of the torso of every cat by about one third with a more prominently curved white belly, round chest, rounded backside and a soft higher arch at the back. They should be chunky, fluffy marshmallow-shaped and noticeably rounder but still able to run. Retain a separation between legs, and the original short expressive paws visibly in their same poses on each frame. Character consistency is essential: keep the same size head, same dot eyes visible, happy tiny w mouth, same marks on the black ears and rump, peach cheek marks and black curved tail. Clean crisp hand-inked Japanese animated cels, PURE SOLID WHITE flat #FFFFFF fur and same fine near-black contour. Each frame looks to the right. Don't change the positions, pose order, margins or number of cells, exactly 12, four per row, three rows. No visible grid, no effects, no shadows, no background elements, preserve the genuinely transparent background and keep the fur opaque.
```

### neko-heavy.png

```text
Editing a Japanese cartoon cat running sprite sheet for a side scroller. Make one strong design change to this exact source image: this is his MAXIMUM WEIGHT form. Every one of the twelve right-facing cats is now EXTREMELY FAT AND ROUND, almost spherical like a big mochi rice cake, with a very heavy round white ball body and tiny cute paws visible on its perimeter. Exaggerate the belly DRASTICALLY: much higher domed back rising to the ears, much deeper round droopy belly filling all the space below the chin down to the toes and a broader rounded rear. Keep the head size and appearance, both tiny eyes, little W mouth, cheek blush, black ears, black back patch and short black tail tip. Preserve the original frame-by-frame changes of leg pose, so that it animates. Keep every cel centered in its original cell, with transparent margins and no touching adjacent frames. Exact same twelve positions in three rows of four, same running/pounce motion, same facing direction. Pure bright #FFFFFF opaque flat white fur, beautiful thin black ink contours, no shadow, no numbers, no outside elements, true transparent background.
```

### neko-rest.png

```text
Edit the provided cat animation art into a small resting and homecoming sprite sheet for the same Japanese game. Preserve the exact black-and-white cat design from the first reference: tiny oval dot eyes, little w mouth, blush marks, asymmetrical black cap and ears with a white face and forehead, curved black tail, pure bright white #FFFFFF coat and a black patch on the rear side. The second reference shows the character at maximum weight. New layout is SIX separate cats in a regular grid of three columns, two rows. Landscape canvas 3:2. Redraw all six seated in the same position, almost frontal three-quarter turn to the right, their tails curled on the ground to the left and cute front paws resting together. Like simple Japanese stationery characters. Row one, all eyes open and content smiling, from left to right (1) a little slim cat sitting upright, (2) same height but plump cat sitting with rounded curvy sides and (3) same face and size of head on a very big spherical super chubby mochi cat, sitting with big round sides. Row two, same three sitting cats, same poses, same order, same height and shape as row one, only the eyes are shut in a happy curved upward smile and mouths opened in a little meow. Keep all twelve paws and tails within the cells. Fine consistent near-black outlines, simple confident minimal drawing. Solid white fur, ONLY the area outside the cats fully transparent. Wide transparent margins all around each of the six, no text, no additional objects, no ground lines, no drop shadow, no visible grid.
```

### apartments.png

```text
Production artwork for a beautiful minimalist Japanese 2D rooftop jumping game. Draw a very wide horizontal side-scroller PARALLAX LAYER, a single continuous cut-out strip of Japanese town buildings from a pure side elevation, entirely on a TRANSPARENT BACKGROUND. Panorama aspect 3:1. A richly designed but quiet Japanese cityscape in the late Showa era, viewed directly broadside, orthographic, all building verticals upright, no convergence. Edge to edge across the whole canvas from the very left edge to the very right edge without margin. Solid contiguous building facades fill to the bottom edge. NO sky, ground, sun, clouds, mountains, mist or distant scenery, leave negative space between and above rooftop silhouettes actually transparent. The roofs make a lively skyline with a range of varying height, 3-7 storey concrete apartment blocks with thin balcony railings, rooftop water tanks and TV aerials, smaller tiled townhouses, occasional telephone pole and slack cable, a few very small muted vermilion details, a persimmon vertical shop sign, cloth hung out to dry, potted plants. No people, no readable text, no cars. Densely populated yet minimal and airy, with a few iconic rooftop silhouettes clearly separated. A printed Japanese travel illustration, exquisite clean flat shapes in a very limited palette of warm rice-paper ivory, pale honey, dusted deep blue-green and light sage green, terracotta red accents. Colored shadows on side walls. Finely observed small details but very understated, soft and calm, flat graphic, restrained fine indigo drafting lines, very subtle washi print grain. Elegant hand painted game background. No 3D render or dramatic shadows. Large simple areas of solid color in sunlight and in shade. Use the full width, no cutout outline or border, true alpha behind the buildings.
```

### skyline.png

```text
Add a new DISTANT layer asset for this same game, using the attached Japanese neighborhood strictly as a palette and medium guide. Change ALL architecture to a beautiful distant Japanese high-rise skyline. Extremely wide 3:1 horizontal panorama for a scrolling game background. One uninterrupted strip of dozens of Japanese city office towers and urban skyscrapers, soft layered muted blue-green and warm apricot, dusty petrol and cream, early morning sunlight on one side. Include one slender vermilion and ivory lattice communications tower resembling the shape of Tokyo Tower around 70% across the image. Mostly modern slim towers with antennas. Thoughtful variation in building heights but balanced masses, open valleys and a few very tall spires. Delicate miniature architectural windows, simple subdued graphic shapes, slightly textured screenprinted Japanese travel poster art. Perfectly flat parallel upright verticals front orthographic city elevation, not looking down, no perspective. Cropped through the building bodies at the bottom edge, spanning ALL THE WAY across right to left edge with zero blank space at ends. Skyline floats above an opaque dense base of highrises extending to the lower edge. No ground, no street shops, no people, no foreground houses, no clouds, no sun, no hills, no sky, no labels or text, no wires. Absolutely transparent background in every space above and behind the roofs, no glow or border.
```

### shops.png

```text
An additional wraparound STREET LAYER for the same Japanese side scroller. Match the attached apartment strip illustration as a style reference only. Change subject and architecture to a charming low shopping street. Draw it straight-on side elevation without perspective, in the same elegant restrained Japanese travel-poster minimalism, confident clean lines, washi texture and flat cel-painted sunlit shapes. Extremely wide horizontal panorama 3:1. A seamless row of charming 1–2 story Japanese wooden shophouses with dusty blue-green tiled eaves, ivory plaster, gentle soft indigo shadows, natural wood slats, canvas awnings, a few persimmon noren curtains and little hanging red lanterns. Mix in a single small red vending machine, one simple bicycle leaned against a shop front, a couple of potted plants, a narrow stairway, one Japanese utility pole, and ONE airy soft-pink flowering cherry tree rising above the shops. Some details but beautifully neat. Charming authentic street in Japan, calm in the morning light. All four sides should be usable for game composition. Fill the full width edge-to-edge and extend the row of buildings to the left and right edges with no margin. Shop bottoms all sit along the very bottom edge on the same straight line, no pavement or ground in the image. Big clean negative TRANSPARENT spaces above and in between the roofs and branch silhouettes. True alpha cutout with a crisp edge, no exterior glow. No sky, no clouds, no mountains, no far city or buildings behind the row, no people or cars, no text or lettering, no labels, no borders. The subject is only a long strip of low storefronts with varied heights.
```

### clouds.png

```text
Illustration-story. Production sky layer asset for a minimalist Japanese rooftop game, extremely wide 3:1 panoramic canvas, true transparent background. The ONLY subject is a wide single continuous bank of white clouds rolling along the lower edge, with large puffy sculpted cumulus clouds on both ends of the panorama and a lower, almost flat broken bank in the middle. Broad calm shapes like a modern Japanese woodblock print. Flat layered colors, warm rice-white highlights, pale apricot undersides, a little mist blue-green shadow, subtle soft screenprint paper grain and a few fine curling outlines defining rolling forms. Airy sunny morning. Simple and graphic, serene Showa travel print. Edge-to-edge left and right to loop seamlessly in a 2D game. The clouds fill the bottom edge completely. Clear alpha cutout around their upper edges so the game sky can show through. No horizon, no blue sky or colored backdrop, no landscape, sun, buildings, people or text. No dark outline.
```

# Muchineko　むちねこ

Run home across the city as a black-and-white cat. Eat along the way, but leave yourself enough spring for the next gap.

**[Download the Android APK](https://github.com/umr414/Muchineko/releases/download/v1.6.0/Muchineko.apk)** · [Play in a browser](https://umr414.github.io/Muchineko/motion/play.html?build=1.6.0) · [All downloads](https://github.com/umr414/Muchineko/releases/latest) · [Art, sound and shader notes](docs/art-direction.md)

![Muchineko at the station](docs/opening.png)

## Play on Android

Download [Muchineko.apk](https://github.com/umr414/Muchineko/releases/download/v1.6.0/Muchineko.apk) on your phone, open the file and choose **Install**. Play in portrait or landscape. With auto-rotate enabled, turn the phone during a run to switch views. The game includes all its artwork, fonts, music and city ambience and works offline. The app saves progress and preferences separately from your browser.

**Screen size** starts at 85% on Android and 100% in a browser. Use the sliders icon on the title or pause screen to adjust it from 65% to 115%. A smaller value shows more of the course. The HUD scales with the cat, and the title keeps its original size.

## Play in a browser

You can open Routes and the practice guide while the city loads. If you tap Play early, the camera rises to the sun. The ring tracks completed artwork files. Tap Back to return to the menu, or wait for the camera to descend and start the run.

[Open the game](https://umr414.github.io/Muchineko/motion/play.html?build=1.6.0) in either orientation. This link checks for a fresh version, even if you have the previous one open. On Android, you can use Chrome’s **Add to Home screen** option. Once the first cache installation finishes, the game works offline.

For a standalone copy, download `Muchineko.html` from [Releases](https://github.com/umr414/Muchineko/releases/latest) and open it in a browser. To host it yourself, extract `Muchineko-Web.zip` and serve the extracted folder over HTTPS or localhost. Both downloads include all the game art, audio and fonts.

**Play** takes you to the selected course. **Routes** lets you pick a layout, then a course. **Endless** starts an infinite run with the current layout. The **?** opens a practice area. Try a quick tap, then hold the next jump. Each run starts on a flat stretch with over five seconds before the first gap.

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Start | Play | Space or Enter |
| Jump | Tap or click anywhere in the play area | Space, W or ↑ |
| Jump higher | Hold longer, or swipe up for a full jump | Hold Space, W or ↑ |
| Slide on the ground or dive in the air | Swipe or drag down | S or ↓ |
| Select a course | Routes, then a row and Play | R, arrows, Enter |
| Change layout | Layered or Linear in Routes | L on the Routes screen |
| Practice a jump | ? then tap the sky | H, then Space |
| Endless | Endless | E on the title |
| Pause or go back | Pause or back arrow | P or Escape |
| Retry from the same seed | Retry on the pause screen | R during a run |
| Adjust screen size, music and effects | Sliders icon on the title or pause screen | Tab to a slider, then use the arrow keys |
| Mute or restore all audio | Speaker on the title or pause screen | Focus the speaker, then Enter |

Hold longer to jump higher. Weight also affects height. Slide to glide under an obstacle, then jump directly out of the slide. After the first six seconds, the cat and the scrolling speed up gradually. The game supports portrait and landscape. Landscape gives the widest view of upcoming gaps.

## Test from a phone on Wi-Fi

Connect the phone and the computer to the same trusted private Wi-Fi. For a fresh copy, run `npm run bundle` on the computer. Then run `npm run wifi` in the project directory. Open the printed address in Chrome on the phone. If the computer has more than one network adapter, pass the active Wi-Fi IPv4 address with `npm run wifi -- 192.168.1.20`. Use the computer’s current address, which can change when it reconnects.

This preview binds to that adapter on TCP port 4175. Other devices on the same subnet can load the game while the server runs. Only the self-contained HTML is served. Keep the computer awake. Use Ctrl+C in the serving terminal to stop the preview. The default desktop preview stays on loopback.

If the address works on the computer but the phone times out, check for guest Wi-Fi isolation or a Windows Firewall block. A firewall exception, if needed, should be limited to the serving app, private profile, Wi-Fi interface, local subnet and TCP port 4175. [Microsoft’s Windows Firewall guide](https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/windows-firewall/rules) covers application blocks and rule precedence.

## Two layouts

- **Layered** generates five simultaneous paths from the utility wires to the street. Higher paths have tighter gaps. Missing one can land you on a platform much farther down. The lower paths have longer platforms with more hazards. Jump near the red chevrons, then jump again from the raised step to climb. Slide under signs or through cones, drums and crates. Jump over other barriers. A collision costs up to three snacks.
- **Linear** keeps the original full-height buildings. The route rises and dips, sometimes splitting into two paths before they meet on a common rooftop.

| Layered | Linear |
| --- | --- |
| ![Crossing the utility poles](docs/upper-route.png) | ![Old rooftop and awning](docs/linear.png) |
| ![Street level](docs/lower-route.png) | ![Landing on the original roofs](docs/linear-late.png) |

Each layout offers Morning walk, Above the wires, Home by dusk and Endless. Finite courses rank successful finishes by snacks. Endless keeps a snack record alongside your best distance. Check the pause or results screen to see both. Best results are saved locally for each layout and course, together with the layout preference and sound setting.

## Snacks and weight

At each fork, look for the line of snacks. Follow its arc up to the wires or drop with it to the street. Other paths stay open. Retry repeats the trail, while a new seed can lead you a different way.

| Food | Score |
| --- | --- |
| Kibble, fish, paw biscuit | 1 |
| Rice ball, dango, nigiri | 2 |
| Milk | 3 |
| Tin, bento | 5 |

Eating makes the cat rounder. Weight shortens jumps, accelerates falls and adds force to landings. Running on solid ground helps shed weight. **Endless** decides food placement when it first approaches the visible area. At 45% weight a new treat has half its normal chance to appear. At 90% and above no new treats appear. Anything already on screen stays in place.

After a fall the camera flies up to the sun and automatically returns to the same course. Tap the score or press P at the top to pause the retry and view the results. From the pause screen, Routes lets you start a different run.

| Routes | Pause |
| --- | --- |
| ![Route selection](docs/routes.png) | ![Glass controls](docs/glass.png) |

## Audio

Audio starts on the first interaction. **Last Light** is an original instrumental lo-fi loop. Independent city ambience grows softer above the wires and stronger near the road. Both loops keep their position while the camera travels and while you pause. Open the sliders on the title or pause screen to preview the mix. Music starts at 85% and sound effects at 60%. The effects slider also controls the city ambience. Both levels save automatically. The speaker controls the whole mix. Muting or leaving the page fades the master level before suspending audio.

| Sound settings | Belly slide |
| --- | --- |
| ![Sound levels](docs/sound.png) | ![Sliding along the roof](docs/slide.png) |

## Development

Use Node 20.12 or newer. Run `npm install` once. For browser tests, install Playwright Chromium or set `CHROME_CHANNEL` to `msedge` or `chrome` if available.

| Command | Result |
| --- | --- |
| `npm start` | Serve the [local game](http://127.0.0.1:4173/). Set `PORT` to use another port. |
| `npm test` | Check the 120 Hz simulation, procedural layouts, controls, collision and Endless. |
| `npm run bundle` | Rebuild the web cache, offline HTML and web ZIP. |
| `npm run build` | Refresh the web bundle and create a signed, aligned APK at `dist/Muchineko.apk`. |
| `npm run test:package` | Check that both the APK and web ZIP contain the current game assets. |
| `npm run wifi` | Start the single-file preview on one private IPv4 interface. |
| `npm run test:wifi` | Check which clients, files and request methods the Wi-Fi preview allows. |
| `npm run test:startup` | Hold back one texture and test early Play, cancellation, retry and reduced motion. |
| `npm run test:web` | Check the current bundle, glass optics, audio, responsive UI, touch, keyboard, camera, retries and offline play. |
| `npm run test:finish` | Play both layouts through the browser, compare scores and advance to the next course. Append `-- --offline` to test the single HTML file without a server. |
| `npm run test:settings` | Check independent levels, touch and keyboard control, mute, pause and saved settings. |
| `npm run test:display` | Check Android zoom, HUD layout, screen rotation, touch gestures and saved preferences. |
| `npm run test:motion` | Check grooming on the title and pause screens with both renderers and reduced motion. |
| `npm run test:audio` | Check foreground loudness, all nine treats, landing impact, simultaneous effects and mute. Set `VERBOSE=1` for individual levels. |
| `npm run assets` | Rebuild the WebP art and sprite coordinates from the twelve source PNGs. See the [motion sheets and prompts](docs/motion-art.md). |
| `npm run icons` | Render the app icons from the seated cat. |

Use [Morning walk, seed 42](http://127.0.0.1:4173/?route=0&seed=42&layout=layered) to repeat a route. The URL accepts `route` from 0 to 3, `seed` from 0 to 4294967295 and `layout=layered` or `layout=linear`. The generator uses separate random streams for architecture and food. In Endless the simulation removes old blocks behind the viewport.

The sky, lake and controls use WebGL 2 with Canvas fallbacks. The 3D cat uses WebGL or a software rasterizer. Try `?lite=1&softcat=1` to test the fallback path. Reduced motion skips long camera travel. Space Grotesk and Zen Maru Gothic licenses are included in [web/fonts](web/fonts).

The Android build uses JDK 17, SDK Platform 36 and Build Tools 36.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to your installations. On the first build, the script creates a local signing key outside the repository. Keep it private and reuse it for updates to your own builds.

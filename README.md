# Starglade

[![Sola and Vesk clash above Aster Reach](./starglade.jpg)](https://kevintngo.github.io/starglade-astra/)

**[Play Starglade in your browser](https://kevintngo.github.io/starglade-astra/)**

Choose one of 200 Pilots and fight across three arenas. Push three lanes, take down the pylons and break the enemy orrery. Each 5v5 match runs on your device with four allied bots and five opponents.

## Languages

The browser build ships with Simplified Chinese and English. On a first visit the game follows your browser language: any `zh` locale opens in Simplified Chinese, everything else in English. The choice is remembered, and you can change it at any time under **Settings → Language** — on the title screen, in the pause menu, or during a match. Pilot names stay in their original Latin spelling; menus, tutorials, Pilots, abilities, items and match text are translated.

Translation sources live in [`i18n-src/`](./i18n-src); the runtime is `assets/i18n.js` and the Chinese copy is `assets/i18n-zh.js`. Edit the source chunks, then run `node i18n-src/build.mjs` to rebuild the dictionary.

## Getting started

Open **Play** to browse 200 Pilots. Each position has 40 specialists. Search by name or outfit, filter by position, or turn the page with the arrows. On touchscreens you can also swipe across the portraits. Select an ability to see its animation and read how it works.

Switch between **Aster Reach**, **Hotel Palma**, and **Jackpot City** at the top of the Pilot screen. The arena changes the scenery and every Pilot’s outfit while keeping the same routes, rules, and stats. Choose a position and bot difficulty, then select **Start match**. The game supports desktop, portrait and landscape layouts in browsers with WebGL 2.

You can also change the setting under **Pause → Change Pilot**. Previewing another theme leaves your paused match intact. Your choice takes effect when you start a new match.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | Right-click the ground | Drag the left stick |
| Attack | Right-click a target | Tap or aim the attack button |
| Cast | Hold Q, W, E or R, aim and release | Drag a skill and release |
| Shop | Press P | Tap your gold |
| Pause | Press Esc | Tap pause |

This repository hosts the browser release built with Three.js. The game plays music and voice lines after you interact with it. For offline play, use **Save** in the game settings.

[Third-party notices](./third-party.txt) · [Source Sans 3 license](./art/deck/fonts/source-sans-3-OFL.txt) · [Spectral license](./art/deck/fonts/spectral-OFL.txt)

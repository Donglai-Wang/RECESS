# 🔔 RECESS

**A cartoon schoolyard shooter in a single HTML file.** Download one file, double-click it, and play with friends over LAN or the internet. There's nothing to install and no server to run.

### ⬇️ [Download RECESS.html](https://github.com/Donglai-Wang/RECESS/releases/latest/download/RECESS.html) · then open it in Chrome or Edge

![RECESS](docs/doc_title.jpg)

## Why it's fun

- 🏃 **Fast, smooth movement:** sprint, slide, slide-jump, bunny-hop and climb ledges.
- 🔫 **11 chunky cartoon guns and 3 grenades**, each with its own silhouette, reload and inspect animation.
- 🔪 **Knives that feel great to swing:** Shank, Butterfly, Karambit (CS-style grip) and M9 Bayonet. Every hit has hit-stop, blood and a punchy sound, and every knife has its own flips, twirls and inspects.
- 💎 **12 knife finishes to unlock:** Crimson Web, Case Hardened, Tiger Tooth, Fade, Marble Fade, Doppler Sapphire / Ruby / Black Pearl, Gamma Doppler, Emerald and the burning **INFERNO**. Top finishes leave glowing swing trails and burst into colour on every hit.
- 💣 **Defusal**, a real bomb mode: buy phase, economy, one life per round. You type the arming code on the bomb and snip wires to defuse it, and a KA-BOOM ends the round.
- 🎡 **FUNLAND**, an amusement-park map you can play with. Ride the carousel and the Ferris wheel, bounce on trampolines, get fired out of a cannon, shoot the gallery ducks, ring the strength tester and dunk the clown.
- 🤖 **Smart bots** fill every empty seat. They group up, throw smokes and flashes, rotate, retake sites and pre-aim corners.
- 🎨 **Graffiti sprays** (press X), style medals (AIRBORNE, NO-SCOPE, COLLATERAL…), Valorant-style kill sounds, big ROUND WON / VICTORY celebrations, and ranks and XP from Freshman to Principal.
- 🩸 **Cartoon gore** with flying limbs and bodies that crumple and bleed. You can switch it to confetti in Settings.

| | |
|---|---|
| ![Menu](docs/doc_menu.jpg) | ![FUNLAND](docs/doc_funland.jpg) |
| ![Defusal](docs/doc_defusal.jpg) | ![Karambit](docs/doc_karambit.jpg) |
| ![Loadout](docs/doc_loadout.jpg) | ![Finishes](docs/doc_finishes.jpg) |

## Modes

| Mode | |
|---|---|
| **Defusal** | 5v5 attack/defend with a bomb. You buy guns, armour and grenades between rounds, and sides swap at half-time. |
| **Free-for-All** | First to the kill limit wins. |
| **Gun Game** | Every kill gives you the next gun on a 12-weapon ladder. A knife kill on the last rung wins. If you get knifed, you drop a level. |
| **Prop Hunt** | Hiders turn into desks, cones and teddy bears. Seekers hunt them, but every wrong shot costs HP. |

**Maps:**
- **Recess High:** campus, courtyard, gym, bus lot and sniper tower.
- **Portables:** a tight Defusal map.
- **FUNLAND:** the amusement park.

## Play with friends

1. One player clicks **HOST A ROOM** and reads out the 5-letter room code.
2. Everyone else types the code next to **JOIN**, or clicks **FIND ROOMS** to see open rooms.
3. No internet, or the code doesn't connect? Use **No-internet link** in the menu. You swap two copy-paste codes once and then play over the local network.

Up to 12 players; bots fill the rest. Everyone needs the **same** `RECESS.html` file.

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | Move | Shift | Sprint |
| C / Ctrl | Crouch / slide | Space | Jump / climb |
| Left mouse | Shoot / slash | Right mouse | Aim / heavy stab |
| R | Reload | 1–4, wheel | Switch weapon |
| V | Quick knife | F | Inspect |
| X | Graffiti spray | E | Plant, defuse, pick up, interact |
| B | Buy menu (Defusal) | G | Drop weapon |
| Tab | Scoreboard | Enter / T | Chat |
| Esc | Pause and room code | | |

It runs on school and office PCs with integrated graphics. If it stutters, open **Settings** and set *Graphics → Low*, *Render scale → 70%*, *Cartoon outlines → Off*.

## Build from source

Everything is plain JavaScript in `src/`. One command packs the game, three.js, PeerJS, the sounds and the fonts into a single HTML file:

```
node build.js        # → dist/RECESS.html
```

- `src/NN_name.js`: game code, joined in filename order.
- `src/template.html`: the page, the CSS and the menus.
- `assets/`: sound effects, music and fonts (licences in `assets/sfx/LICENSES.md`).
- `tools/shot.js` and `tools/scen/`: a headless Chrome harness used to screenshot and simulate matches.

## Contributors

- **[Donglai Wang](https://github.com/Donglai-Wang)**: creator, game design and direction, playtesting.
- **[Tim Wu](https://github.com/timwu172)**: creator of the lite eddition 
- **Claude** (Anthropic): AI pair programmer.
  

## Credits

- [three.js](https://threejs.org) (MIT) and [PeerJS](https://peerjs.com) (MIT).
- Fonts: **Bangers** by Vernon Adams (SIL OFL 1.1) and **Permanent Marker** by Font Diner (Apache 2.0).
- Sound effects: real recordings from the Free Firearm Sound Library, Kenney, OpenGameArt and Freesound contributors, almost all CC0. **"Sound effects by DailySounds (https://dailysounds.org), CC-BY 4.0"** covers two files. The per-file list is in `assets/sfx/LICENSES.md` and on the in-game Credits screen.
- Menu music: "Simple Action Beat" by LushoGames (CC0).

## License

[MIT](LICENSE) © 2026 Donglai Wang Tim Wu. Third-party assets keep their own licences (see Credits).

[![make.fun bounty](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?ref=e6t2yqk1)
[![make.fun rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Past-Tang/best-dungeon-crawler-20261226/rank.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?ref=e6t2yqk1)
[![make.fun reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Past-Tang/best-dungeon-crawler-20261226/reward.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?ref=e6t2yqk1)

# Embervault: The Sunken Astrolabe

**Embervault: The Sunken Astrolabe** is an original offline 3D isometric torchlit action dungeon crawler built with Three.js and procedural WebAudio for the [make.fun Best Dungeon Crawler Game bounty](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?ref=e6t2yqk1).

Guide **Solenne, Lantern-Vanguard**, across three escalating subterranean floors — the **Sunken Astrolabe Vaults**, the **Alchemical Jade Catacombs**, and the **Sanctum of the Sunken Colossus** — wielding distinct weapons that transform combat geometry, looting glowing relics off carved flagstones, choosing between rune-sealed Next-Room Doors (*Weapon Reliquary*, *Alchemical Shrine*, *Elite Vault*, *Boss Sanctum*), and confronting **Vaelgor, The Brass Bell-Colossus**.

## Highlights

- **45° Diamond-Isometric Multi-Room Dungeon Architecture**: Continuous multi-chamber 3D dungeon vistas with connected stone corridor bridges, see-through wrought-iron portcullis archways revealing neighbouring Treasure Reliquaries, Healing Shrines, and Descending Stone Stairwells, cutaway near-parapets, procedural bump-mapped flagstones, and dynamic `PCFSoftShadowMap` torch shadows.
- **Tactile Environmental Combat**: Shatter explosive Alchemical Oil Urns into blazing fire-zones and ignite unlit runic braziers to burn and expose foes (`+25%` damage vulnerability).
- **Gear That Visibly Changes Combat**:
  - *Sunforged Broadsword*: Blazing `145°` golden-orange crescent cleave with heavy knockback and *Solar Judgement Slam*.
  - *Stormglass Twin-Glaive*: Whirling `360°` electric-cyan spin that arcs chain lightning across nearby monsters.
  - *Frostfire Astral Staff*: Fires a 3-bolt spread volley of piercing crystalline projectiles plus an aimed *Astrolabe Shatter Nova*.
  - *Sun-King Astrolabe Halberd*: Legendary `185°` molten eclipse sweep that launches a burning crescent wave.
- **High-Contrast Monster Bestiary & 3-Floor Escalation**: Battle crowned *Crypt Bone-Knights*, flanking *Clockwork Cinder-Stalkers*, glistening *Alchemical Mire-Slimes*, levitating *Arcane Lich-Priests*, magma-veined *Crimson Gargoyle Executioners*, and *Vaelgor, The Brass Bell-Colossus*.
- **Complete Dungeon HUD & Non-Occluding Gear Drawer**: Always-visible Ruby Health & Cyan Astral Ward bars, live Explored-Floor Minimap with door reward icons, 6-slot quick gear belt, glowing floor loot beams, and a `[I]` left-side Equipment & 12-Slot Backpack Drawer.

## Controls

| Input | Action |
| --- | --- |
| `W A S D` / Arrow Keys | Isometric camera-aligned movement |
| `Mouse Cursor` | Ground aim reticle & attack direction |
| `Left-Click` / `J` | Aimed primary weapon combo |
| `Right-Click` / `R` | Equipped weapon special skill |
| `Space` / `Shift` | Invulnerable dash-roll with afterimage |
| `E` | Pick up / equip floor loot, open chest, or enter unlocked door |
| `Q` | Quaff Ruby Sun-Vial (`+65 HP`, `+30 Ward`) |
| `1 - 6` | Quick-swap backpack gear or use belt slot |
| `I` / `Tab` | Toggle Left-Side Equipment & 12-Slot Inventory Drawer |
| `M` | Toggle procedural WebAudio synth & sound effects |

## Local Play & Dossier Build

Requires Node.js 22.18+ and a desktop browser:

```bash
node serve.ts
# Open http://localhost:8080

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source Structure (`game/`)

- `game/index.html` & `game/dungeon-hud.css` — Static offline page and high-contrast dungeon HUD layout
- `game/src/dungeon-main.js` — Fixed-timestep loop, input bindings, and room/floor transitions
- `game/src/seeded-rng.js` — Deterministic Mulberry32 PRNG utilities
- `game/src/gear-and-loot-catalog.js` — Weapons, offhand shields, astral charms, loot tables, and stat solver
- `game/src/dungeon-floor-generator.js` — Multi-room floor graphs, door reward routing, and tile/hazard layouts
- `game/src/isometric-camera-rig.js` — Elevated 3/4 isometric camera follow, hit-shake, floor aim raycast, and 3D-to-2D projection
- `game/src/torchlight-room-builder.js` — Procedural carved stone textures, cutaway archways, flickering braziers, chests, and doors
- `game/src/hero-character-rig.js` — 3D Lantern-Vanguard knight mesh rig and dynamic weapon swapping
- `game/src/hero-combat-controller.js` — Responsive movement, dash-roll, aimed melee arcs, staff volleys, and specials
- `game/src/monster-bestiary.js` — 3D monster meshes and Boss Colossus rig construction
- `game/src/monster-ai-director.js` — Monster flanking, mortar/AoE telegraphs, and 3-phase Colossus boss behavior
- `game/src/floor-loot-and-inventory.js` — Rotating 3D floor loot drops, rarity light-pillars, pickup, and 12-slot backpack management
- `game/src/combat-vfx-and-audio.js` — Crescent slash meshes, chain lightning, projectiles, floating damage numbers, and WebAudio synth
- `game/src/hud-and-minimap-ui.js` — Health/ward HUD, explored-floor canvas minimap, 6-slot belt, and left-side gear comparison drawer
- `game/src/deterministic-shot-scenes.js` — Deterministic gameplay staging for `?shot=` browser captures

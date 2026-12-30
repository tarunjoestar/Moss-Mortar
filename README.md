# Moss & Mortar *(The Blighted Orchard)*

A standalone cozy 2D top-down pixel-art life-sim RPG created inside `MossAndMortar/` (leaving the original `Stardew Valley/` folder completely untouched and using 100% original code, procedural pixel art, Web Audio sound synthesis, and storyline).

## How to Launch
- **Option 1 (Standalone Windows EXE — Recommended):** Double-click `MossAndMortar.exe` (242.5 KB single-file executable with all 15 game files embedded and a custom icon — you can copy just `MossAndMortar.exe` anywhere!). Saves persist in `%LOCALAPPDATA%\MossAndMortar\Profile`. To rebuild after edits, run `powershell -ExecutionPolicy Bypass -File build-exe.ps1`.
- **Option 2 (Browser / Dev):** Double-click `start-game.bat` or open `index.html` directly in any modern browser.
- **Option 3 (Local HTTP server):** Run `python -m http.server 8080` inside `MossAndMortar/` and visit `http://localhost:8080`.

## 12-Stage WebGL 2 Rendering Pipeline (Zero External Image Files)
1. Procedural layered-noise materials (`grass`, `moss`, `path`, `tilled`, `wet`, `cobble`, `brick`, `wood`, `bark`, `plaster`, `roof`, `glass`, `cliff`) + layered leaf-cluster trees on crooked branches + ridged-noise valley hills.
2. Central-difference normal maps + 3-scale animated water ripples + interactive footstep & fishing bobber ripple rings.
3. Per-material roughness maps + GGX Cook-Torrance microfacet specular highlight + Fresnel sky reflections.
4. Ambient occlusion under trees, crowns, fences, wall bases, crops, Conservatory arches, and pond edges/dock.
5. Analytical HDRI physical sky dome (misty dawn → midday → golden afternoon → deep twilight/stars) with 2 parallax layers of lit fBM clouds.
6. Two-cascade soft PCF-filtered sun shadows (sharp near farmstead + wide valley).
7. Planar reflection rendered from a mirrored upper scene, distorted by ripples & weighted by Fresnel.
8. Warm backlit subsurface scattering through tree canopies, crop leaves, flower petals, and thin water edges.
9. Particles with gravity & curl-noise wind (spring pollen & dandelion seeds, till/chop dust motes, water splashes, swirling autumn leaves, glowing dusk fireflies).
10. Shadow-gated volumetric light shafts through morning valley mist & Conservatory glass arches.
11. Smooth camera follow + subtle tilt-shift DoF along far valley edges + soft action/pan motion blur (`Shift` to dash!).
12. HDR separable Gaussian bloom + ACES Filmic tone curve + warm/cool split-tone grade + per-season LUT + vignette + fine paper film grain.
- **Performance:** Automatic dynamic internal render resolution (`0.6 → 1.0`), plus `Auto / High / Eco` graphics quality presets and live `Render Stage (1–12)` slider in **Menu / Settings**.

## Major Storyline Changes (Compared to Stardew Valley)
1. **No Grandpa / No Corporate Escape:** You are a **burnt-out urban botanist** who spent your savings buying **Brackenroot Estate**—a neglected terraced orchard beside Oakhaven Valley's cracked **Clocktower Conservatory**.
2. **No Cartoon Villain (The Quiet Feud):** There is no JojaCorp. Oakhaven is divided between two empathetic factions:
   - **Old Guard (Heritage Track):** Fears losing local folklore, cedar craft, and heirloom recipes.
   - **New Wave (Progress Track):** Fears the valley will wither without brick walkways, glassworks, and rail access.
   - Your dialogue choices and Bulletin Board favors dynamically transform Oakhaven Square's **visual architecture** (mossy timber & folklore garlands vs. brick paving & brass glass sconces — or a **Blended** aesthetic).
3. **The Clocktower Conservatory & Soil Vitality:** Four seasonal wings (*Glass Atelier*, *Geothermal Vault*, *Brass Rail Atrium*, *Sundial Core*) replace generic Community Center bundles. Each wing requires crops, resources, **and 1 Social Favor keepsake** earned from a core NPC, gradually lifting the blight and multiplying crop growth speed (`Tier 0 → Tier 4`).
4. **Ambered Seeds & Memory Mystery:** Rare sap-encased **Ambered Seeds** buried in deep roots, fished from the Moss Pond, or mined in the Root Caves are decoded by **Dr. Mireille Voss** into any-season **Memory Crops** (*Lantern Fig*, *Clockwork Pear*, *Glimmer Moss*, *Solstice Rose*). Each decoded seed unlocks a **Journal Fragment** revealing the true, bittersweet compromise behind the *Amber Freeze*.
5. **Original Cast & Landmarks:**
   - **Dr. Mireille Voss** (*Voss Herbarium*) — Decodes Ambered Seeds, grants the *Pruning Key*.
   - **Toma Finch** (*Hearth & Crumb Café*) — Sells stamina meals, rescues you past 1:00 AM, grants the *Copper Bellows*.
   - **Pip Hale** (*Ridge Radio Tower*) — Broadcasts weather & Soil Vitality, grants the *Prism Dial*.
   - **Cassian Mercer** (*Mercer Vineyard*) — Reluctant heir central to the Old Guard / New Wave arc, grants the *Mercer Rail Seal*.
   - **Briar** (*Forest Well Moss-Sprite*) — Trades blueprints & glowing seeds for bakery dishes and preserves.

## Controls
- **Move:** `WASD` / Arrow Keys (or Gamepad Left Stick)
- **Dash:** Hold `Shift` while moving (triggers subtle action motion blur)
- **Use Tool / Plant / Harvest / Eat / Place Machine:** `Space` or Left Click
- **Interact (NPCs, Doors, Conservatory Wings, Shipping Bin, Aging Barrels, Bulletin Board):** `E`
- **Hotbar:** `1`–`8` (or click slots)
- **Menus:** `I` Bag · `C` Craft & Cross-Breed · `J` Journal & Memory Fragments · `M` Fast-Travel Map · `Esc` Settings (10/15/20 min day speed, reduced motion, audio toggle, key remapping, JSON save export/import)
- **Fishing:** Hold `Space` or Left Mouse to keep the green bar over the fish icon!

## Project Structure
- `MossAndMortar.exe` — Standalone single-file Windows executable (`242.5 KB`, all 15 game files embedded + custom icon)
- `build-exe.ps1` / `launcher/Program.cs` / `launcher/moss.ico` — Rebuilds the `.exe` using Windows' built-in 64-bit `csc.exe`
- `index.html` / `styles.css` / `start-game.bat` — Zero-build browser launcher and cozy parchment-and-brass UI
- `data/strings.js` — Externalized localization string table (dialogue, lore, UI labels)
- `data/catalog.js` — Crops, Memory Crops, hybrids, resources, recipes, Conservatory wings, NPCs, quests
- `src/audio.js` — Procedural Web Audio SFX + per-character text-bleep voice synthesis
- `src/sprites.js` — Crisp character & item-icon drawing helpers for hotbar/inventory/UI
- `src/materials.js` — Procedural layered-noise albedo, height, normal & roughness generator + layered trees & ridged valley hills
- `src/particles.js` — Curl-wind pollen, dandelion seeds, dust/wood bursts, water splashes, autumn leaves, fireflies & water ripple rings
- `src/state.js` — Simulation state, Soil Vitality, faction reputation, day advance, auto-save + backup day slot
- `src/maps.js` — 5 connected maps (`farm`, `town`, `conservatory`, `ridge`, procedural `mine` floors 1–8)
- `src/world_draw.js` — 2.5D PBR G-buffer painter (`albedo`, `normal`, `rough`, `ao`, `shadowNear`, `shadowFar`, `sss`, `water`, `emissive`, `reflect`)
- `src/post_gl.js` — WebGL 2 GLSL multi-pass renderer (HDRI sky, Cook-Torrance specular, PCF shadows, planar reflections, SSS, volumetric shafts, DoF, motion blur, bloom & ACES filmic grade)
- `src/renderer.js` — Orchestrator with dynamic internal resolution scaling, `Auto / High / Eco` presets & fishing overlay
- `src/engine.js` — Game loop, smooth camera, collision, farming/mining/fishing mechanics, `Shift` dash & gamepad support
- `src/ui.js` — HUD, typewriter dialogue, Conservatory panels, shops, crafting/cross-breeding, settings, render stage slider & key rebinding

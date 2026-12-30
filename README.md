#  Moss & Mortar (The Blighted Orchard)

A standalone cozy 2D top-down life-sim RPG created inside `MossAndMortar/`
(leaves the original `Stardew Valley/` folder untouched; 100% original code,
procedural materials, Web Audio synthesis, and storyline).

## How to Launch
- Windows EXE: Double-click `MossAndMortar.exe` (242.5 KB, all 15 game files embedded;
  saves persist in `%LOCALAPPDATA%\MossAndMortar\Profile`).
- Rebuild EXE: `powershell -ExecutionPolicy Bypass -File build-exe.ps1`
- Browser: Double-click `start-game.bat` or open `index.html`.
- Local server: `python -m http.server 8080` → http://localhost:8080

## Controls
- Move: WASD / Arrow Keys (or Gamepad Left Stick)
- Dash: Hold Shift
- Use Tool / Plant / Harvest / Eat / Place Machine: Space or Left Click
- Interact: E
- Hotbar: 1–8 (or click slots)
- Menus: I Bag · C Craft & Cross-Breed · J Journal · M Map · Esc Settings
- Fishing: Hold Space or Left Mouse to keep the green bar over the fish icon

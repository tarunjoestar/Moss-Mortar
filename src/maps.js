// Moss & Mortar — Connected World Map Definitions & Procedural Cave Floor Generator
window.MM = window.MM || {};

(function () {
  window.MM.TILE = 32;

  function fillRect(grid, x, y, w, h, val) {
    for (let j = y; j < y + h; j++) {
      if (j < 0 || j >= grid.length) continue;
      for (let i = x; i < x + w; i++) {
        if (i < 0 || i >= grid[0].length) continue;
        grid[j][i] = val;
      }
    }
  }

  function makeGrid(w, h, base) {
    return Array.from({ length: h }, () => Array(w).fill(base));
  }

  // Tile types:
  // 'grass', 'path', 'water', 'wall', 'wood_floor', 'stone_floor', 'glass_floor',
  // 'soil_area' (farmable grass), 'cave_floor', 'cave_wall', 'rail', 'vineyard'
  function buildFarm() {
    const w = 30, h = 22;
    const g = makeGrid(w, h, 'grass');
    // Border trees/hedges
    fillRect(g, 0, 0, w, 1, 'wall');
    fillRect(g, 0, h - 1, w, 1, 'wall');
    fillRect(g, 0, 0, 1, h, 'wall');
    fillRect(g, w - 1, 0, 1, h, 'wall');

    // Openings (portals)
    fillRect(g, 14, 0, 3, 2, 'path'); // North to Conservatory
    fillRect(g, 25, 0, 2, 2, 'path'); // NE to Ridge Tower
    fillRect(g, 29, 9, 1, 3, 'path'); // East to Town

    // Main paths
    fillRect(g, 14, 1, 3, 7, 'path');
    fillRect(g, 5, 6, 22, 2, 'path');
    fillRect(g, 25, 1, 2, 6, 'path');
    fillRect(g, 19, 9, 11, 2, 'path');
    fillRect(g, 2, 13, 4, 2, 'path'); // To Root Caves

    // Farmable soil clearing
    fillRect(g, 5, 9, 13, 8, 'soil_area');

    // Moss Pond (fishing & watering refill) + gentle irrigation stream entering from north-east hills
    fillRect(g, 20, 12, 7, 5, 'water');
    g[12][20] = 'grass'; g[12][26] = 'grass';
    g[16][20] = 'grass'; g[16][26] = 'grass';
    // Irrigation stream feeding the pond from top-right
    fillRect(g, 22, 1, 2, 11, 'water');
    // Wooden bridge crossing the stream on the main east path
    fillRect(g, 22, 6, 2, 2, 'wood_floor');
    fillRect(g, 22, 9, 2, 2, 'wood_floor');

    // Cottage footprint (solid)
    fillRect(g, 4, 2, 5, 4, 'wall');
    // Cave rocky mound
    fillRect(g, 1, 11, 3, 3, 'cave_wall');

    const objects = [
      { id: 'cottage', type: 'building', kind: 'cottage', x: 4, y: 2, w: 5, h: 4, label: 'Brackenroot Cottage' },
      { id: 'dock', type: 'decor', kind: 'dock', x: 19, y: 14, w: 3, h: 1, label: 'Moss Pond Dock' },
      { id: 'door_cottage', type: 'interact', kind: 'sleep', x: 6, y: 5, label: 'Sleep / Radio / Bench' },
      { id: 'shipping_bin', type: 'interact', kind: 'shipping_bin', x: 9, y: 5, label: 'Shipping Bin' },
      { id: 'craft_bench', type: 'interact', kind: 'craft_bench', x: 11, y: 5, label: 'Craft & Cross-Breed Bench' },
      { id: 'sign_cons', type: 'interact', kind: 'sign', x: 13, y: 2, label: 'North: Clocktower Conservatory' },
      { id: 'sign_ridge', type: 'interact', kind: 'sign', x: 24, y: 2, label: 'NE: Ridge Tower & Forest Well' },
      { id: 'sign_town', type: 'interact', kind: 'sign', x: 27, y: 8, label: 'East: Oakhaven Square' },
      { id: 'sign_mine', type: 'interact', kind: 'sign', x: 4, y: 12, label: 'West: Root Caves' }
    ];

    const fences = [
      [5,8],[6,8],[7,8],[8,8],[9,8],[10,8],[11,8],[12,8],[16,8],[17,8],
      [4,9],[4,10],[4,11],[4,15],[4,16],
      [5,17],[6,17],[7,17],[8,17],[9,17],[10,17],[11,17]
    ];

    const portals = [
      { x: 14, y: 0, w: 3, h: 1, to: 'conservatory', tx: 11.5, ty: 15.2 },
      { x: 25, y: 0, w: 2, h: 1, to: 'ridge', tx: 13, ty: 17.2 },
      { x: 29, y: 9, w: 1, h: 3, to: 'town', tx: 1.6, ty: 11 },
      { x: 2, y: 14, w: 2, h: 1, to: 'mine', tx: 11, ty: 13.8 }
    ];

    const trees = [
      [2, 2], [2, 6], [10, 2], [19, 2], [21, 3], [28, 3],
      [2, 18], [5, 19], [9, 19], [14, 19], [18, 19], [27, 19], [28, 16]
    ];

    const puddles = [
      { x: 15.5, y: 6.8, rx: 16, ry: 8 },
      { x: 13.2, y: 14.3, rx: 13, ry: 6 },
      { x: 27.2, y: 10.6, rx: 14, ry: 7 }
    ];

    return { id: 'farm', w, h, grid: g, objects, portals, trees, fences, puddles, solidExtras: [[2, 11], [1, 12], [2, 12]] };
  }

  function buildTown() {
    const w = 30, h = 22;
    const g = makeGrid(w, h, 'grass');
    fillRect(g, 0, 0, w, 1, 'wall');
    fillRect(g, 0, h - 1, w, 1, 'wall');
    fillRect(g, 0, 0, 1, h, 'wall');
    fillRect(g, w - 1, 0, 1, h, 'wall');

    fillRect(g, 0, 10, 1, 3, 'path'); // West exit to Farm

    // Plaza roads
    fillRect(g, 1, 10, 26, 3, 'stone_floor');
    fillRect(g, 11, 8, 8, 6, 'stone_floor');
    fillRect(g, 14, 13, 3, 5, 'path');
    fillRect(g, 8, 7, 2, 3, 'path');
    fillRect(g, 20, 7, 2, 3, 'path');

    // Buildings (solid)
    fillRect(g, 5, 3, 6, 4, 'wall'); // Voss Herbarium
    fillRect(g, 17, 3, 6, 4, 'wall'); // Hearth & Crumb Bakery

    // Vineyard strip
    fillRect(g, 9, 15, 12, 3, 'vineyard');

    // Rail Spur track along bottom (becomes active gleaming rail in Autumn Wing)
    fillRect(g, 1, 19, 28, 2, 'rail');

    const objects = [
      { id: 'herbarium', type: 'building', kind: 'herbarium', x: 5, y: 3, w: 6, h: 4, label: 'Voss Herbarium' },
      { id: 'bakery', type: 'building', kind: 'bakery', x: 17, y: 3, w: 6, h: 4, label: 'Hearth & Crumb Café' },
      { id: 'door_herbarium', type: 'interact', kind: 'herbarium_shop', x: 8, y: 6, label: 'Seed Shop & Amber Decoder' },
      { id: 'door_bakery', type: 'interact', kind: 'bakery_shop', x: 20, y: 6, label: 'Bakery Counter' },
      { id: 'bulletin', type: 'interact', kind: 'bulletin', x: 14, y: 8, label: 'Oakhaven Bulletin Board' },
      { id: 'fountain', type: 'interact', kind: 'monument', x: 14, y: 11, label: 'Valley Square Fountain' },
      { id: 'rail_cart', type: 'interact', kind: 'rail_market', x: 23, y: 18, label: 'Rail Spur Market' }
    ];

    const portals = [
      { x: 0, y: 10, w: 1, h: 3, to: 'farm', tx: 27.4, ty: 10 }
    ];

    const trees = [
      [2, 2], [13, 2], [15, 2], [25, 2], [27, 4], [27, 15], [3, 15], [5, 16]
    ];

    return { id: 'town', w, h, grid: g, objects, portals, trees, solidExtras: [[14, 11]] };
  }

  function buildConservatory() {
    const w = 24, h = 18;
    const g = makeGrid(w, h, 'glass_floor');
    fillRect(g, 0, 0, w, 2, 'wall');
    fillRect(g, 0, h - 1, w, 1, 'wall');
    fillRect(g, 0, 0, 2, h, 'wall');
    fillRect(g, w - 2, 0, 2, h, 'wall');

    fillRect(g, 10, 17, 4, 1, 'path'); // South exit

    // Inner stone ring around the Sundial Tree
    fillRect(g, 9, 6, 6, 6, 'stone_floor');
    fillRect(g, 10, 7, 4, 4, 'grass');
    // Central walkways
    fillRect(g, 11, 11, 2, 6, 'path');
    fillRect(g, 5, 8, 4, 2, 'path');
    fillRect(g, 15, 8, 4, 2, 'path');

    const objects = [
      { id: 'sundial_tree', type: 'interact', kind: 'sundial', x: 11, y: 8, w: 2, h: 2, label: 'The Mechanical Sundial Tree' },
      { id: 'wing_spring', type: 'interact', kind: 'wing', wingId: 'spring', x: 5, y: 5, label: 'Spring Wing · Glass Atelier' },
      { id: 'wing_summer', type: 'interact', kind: 'wing', wingId: 'summer', x: 18, y: 5, label: 'Summer Wing · Geothermal Vault' },
      { id: 'wing_autumn', type: 'interact', kind: 'wing', wingId: 'autumn', x: 5, y: 12, label: 'Autumn Wing · Brass Rail Atrium' },
      { id: 'wing_winter', type: 'interact', kind: 'wing', wingId: 'winter', x: 18, y: 12, label: 'Winter Wing · Sundial Core' }
    ];

    const portals = [
      { x: 10, y: 17, w: 4, h: 1, to: 'farm', tx: 15, ty: 2.2 }
    ];

    return { id: 'conservatory', w, h, grid: g, objects, portals, trees: [], solidExtras: [[11, 8], [12, 8], [11, 9], [12, 9]] };
  }

  function buildRidge() {
    const w = 26, h = 20;
    const g = makeGrid(w, h, 'grass');
    fillRect(g, 0, 0, w, 1, 'wall');
    fillRect(g, 0, h - 1, w, 1, 'wall');
    fillRect(g, 0, 0, 1, h, 'wall');
    fillRect(g, w - 1, 0, 1, h, 'wall');

    fillRect(g, 12, 19, 3, 1, 'path'); // South exit to Farm
    fillRect(g, 12, 10, 3, 9, 'path');
    fillRect(g, 9, 9, 10, 2, 'path');

    // Pip's Radio Tower
    fillRect(g, 8, 4, 3, 3, 'wall');
    // Quiet mossy pool near Forest Well
    fillRect(g, 17, 13, 5, 3, 'water');

    const objects = [
      { id: 'radio_tower', type: 'building', kind: 'radio_tower', x: 8, y: 4, w: 3, h: 3, label: 'Ridge Radio Tower' },
      { id: 'radio_console', type: 'interact', kind: 'radio', x: 9, y: 6, label: 'Shortwave Forecast Mast' },
      { id: 'forest_well', type: 'interact', kind: 'forest_well', x: 19, y: 10, label: 'Briar\'s Forest Well' }
    ];

    const portals = [
      { x: 12, y: 19, w: 3, h: 1, to: 'farm', tx: 25.5, ty: 2.2 }
    ];

    const trees = [
      [3, 3], [5, 5], [14, 3], [18, 3], [22, 5], [23, 8],
      [3, 11], [5, 14], [4, 17], [9, 16], [22, 17]
    ];

    return { id: 'ridge', w, h, grid: g, objects, portals, trees, solidExtras: [[19, 10]] };
  }

  function generateMineFloor(floor) {
    const w = 24, h = 18;
    const g = makeGrid(w, h, 'cave_floor');
    fillRect(g, 0, 0, w, 2, 'cave_wall');
    fillRect(g, 0, h - 1, w, 1, 'cave_wall');
    fillRect(g, 0, 0, 2, h, 'cave_wall');
    fillRect(g, w - 2, 0, 2, h, 'cave_wall');

    const objects = [
      { id: 'ladder_up', type: 'interact', kind: 'mine_up', x: 11, y: 15, label: 'Ascend Ladder' },
      { id: 'ladder_down', type: 'interact', kind: 'mine_down', x: 11, y: 3, label: `Descend to Floor ${floor + 1}` }
    ];

    const portals = [];
    const nodes = [];
    const slimes = [];
    const rngSeed = floor * 997 + (window.MM.state ? window.MM.state.dayCount : 1) * 37;
    let s = rngSeed;
    function rand() {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    }

    const used = new Set(['11,15', '11,14', '11,13', '11,3', '11,4']);
    const count = 18 + Math.min(12, floor * 2);
    for (let i = 0; i < count; i++) {
      const x = 3 + Math.floor(rand() * (w - 6));
      const y = 4 + Math.floor(rand() * (h - 7));
      const k = `${x},${y}`;
      if (used.has(k)) continue;
      used.add(k);
      const r = rand();
      let nodeType = 'stone';
      if (r < 0.08 + (floor >= 4 ? 0.04 : 0)) nodeType = 'amber_node';
      else if (floor >= 4 && r < 0.24) nodeType = 'crystal_vein';
      else if (floor >= 4 && r < 0.48) nodeType = 'silver_vein';
      else if (r < 0.36) nodeType = 'copper_vein';
      else if (r < 0.50) nodeType = 'sap_root';
      nodes.push({ id: `n_${floor}_${i}`, x, y, type: nodeType, hp: nodeType === 'stone' ? 2 : 3 });
    }

    // Gentle sap slimes (1 to 3)
    const slimeCount = Math.min(3, 1 + Math.floor(floor / 3));
    for (let i = 0; i < slimeCount; i++) {
      const sx = 5 + Math.floor(rand() * (w - 10));
      const sy = 5 + Math.floor(rand() * (h - 9));
      slimes.push({
        id: `sl_${floor}_${i}`,
        x: sx * 32,
        y: sy * 32,
        vx: (rand() > 0.5 ? 1 : -1) * 32,
        vy: (rand() > 0.5 ? 1 : -1) * 20,
        hp: 2 + Math.floor(floor / 3),
        hitTimer: 0
      });
    }

    return { id: 'mine', floor, w, h, grid: g, objects, portals, trees: [], solidExtras: [], nodes, slimes };
  }

  window.MM.Maps = {
    farm: buildFarm(),
    town: buildTown(),
    conservatory: buildConservatory(),
    ridge: buildRidge(),
    generateMineFloor
  };
})();

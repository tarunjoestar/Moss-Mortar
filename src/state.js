// Moss & Mortar — Core Simulation State, Inventory, Progression, Factions & Auto-Backup Save System
window.MM = window.MM || {};

(function () {
  const SAVE_KEY = 'moss_and_mortar_save_v1';
  const BACKUP_KEY = 'moss_and_mortar_backup_v1';
  const SETTINGS_KEY = 'moss_and_mortar_settings_v1';

  const DEFAULT_KEYS = {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    use: 'Space',
    interact: 'KeyE',
    inventory: 'KeyI',
    map: 'KeyM',
    journal: 'KeyJ',
    craft: 'KeyC'
  };

  function defaultSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({ dayMinutes: 15, reducedMotion: false, sound: true, gamepad: true, gfxQuality: 'auto', renderStage: 12, keys: Object.assign({}, DEFAULT_KEYS) }, parsed);
      }
    } catch {}
    return { dayMinutes: 15, reducedMotion: false, sound: true, gamepad: true, gfxQuality: 'auto', renderStage: 12, keys: Object.assign({}, DEFAULT_KEYS) };
  }

  function saveSettings(settings) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
  }

  function initialFarmTiles() {
    const tiles = {};
    // Starter cleared & tilled plot so players immediately see the loop
    const preTilled = [[8,11],[9,11],[10,11],[8,12],[9,12],[10,12]];
    for (const [x, y] of preTilled) {
      tiles[`${x},${y}`] = { tilled: true, watered: false, crop: null };
    }
    // Starter crop halfway grown (gives gratifying Day 1-2 harvest!)
    tiles['8,11'] = { tilled: true, watered: true, crop: { id: 'turnip', growth: 2, quality: 0 } };
    tiles['9,11'] = { tilled: true, watered: true, crop: { id: 'turnip', growth: 2, quality: 0 } };

    // Scatter organic debris (weeds, twigs, stones, deep roots hiding Ambered Seeds!)
    const debris = [
      [5,9,'weed'],[6,9,'stone'],[7,10,'twig'],[12,9,'deep_root'],[14,10,'stone'],[15,11,'weed'],
      [16,12,'twig'],[17,9,'deep_root'],[11,14,'stone'],[13,15,'weed'],[15,14,'deep_root'],
      [6,15,'twig'],[7,16,'weed'],[12,16,'stone'],[16,16,'twig'],[14,13,'weed'],[5,13,'stone'],
      [17,14,'weed'],[10,15,'twig'],[13,12,'stone'],[16,10,'weed']
    ];
    for (const [x, y, type] of debris) {
      tiles[`${x},${y}`] = { debris: type };
    }
    return tiles;
  }

  function createNewState() {
    const state = {
      version: 1,
      introSeen: false,
      dayCount: 1,
      seasonIndex: 0, // 0 spring, 1 summer, 2 autumn, 3 winter
      day: 1,
      timeMinutes: 390, // 06:30 AM
      weather: 'sunny',
      gold: 160,
      energy: 100,
      maxEnergy: 100,
      waterLevel: 12,
      maxWater: 12,
      mapId: 'farm',
      mineFloor: 1,
      px: 10 * 32,
      py: 7 * 32,
      dir: 'down',
      selectedSlot: 0,
      hotbar: [
        'hoe', 'watering_can', 'pickaxe', 'axe', 'fishing_rod', 'seed_turnip', 'hearth_loaf', null
      ],
      inventory: {
        hoe: 1,
        watering_can: 1,
        pickaxe: 1,
        axe: 1,
        fishing_rod: 1,
        seed_turnip: 6,
        hearth_loaf: 2,
        amber_seed: 1 // Gives players an immediate narrative hook to visit Dr. Mireille Voss!
      },
      farmTiles: initialFarmTiles(),
      machines: [], // { x, y, type: 'sprinkler'|'adv_sprinkler'|'aging_barrel'|'sun_lamp', processing: { input, out, daysLeft } }
      shippingBin: {},
      lastShipSummary: null,
      wings: {
        spring: { restored: false, donated: {} },
        summer: { restored: false, donated: {} },
        autumn: { restored: false, donated: {} },
        winter: { restored: false, donated: {} }
      },
      reputation: {
        heritage: 20, // Old Guard
        progress: 20  // New Wave
      },
      hearts: {
        mireille: 20,
        toma: 15,
        pip: 10,
        cassian: 10,
        briar: 0
      },
      talkedToday: {},
      giftedToday: {},
      favorsClaimed: {},
      choicesMade: {},
      questsDone: {},
      decodedCount: 0,
      fragmentsUnlocked: [],
      solsticeSeen: false,
      stats: {
        cropsHarvested: 0,
        fishCaught: 0,
        seedsDecoded: 0,
        totalEarned: 0
      }
    };
    return state;
  }

  function getSeason(st) {
    return window.MM.SEASONS[st.seasonIndex % 4];
  }

  function getSoilVitality(st) {
    // 0 = blighted (0.75x speed), 1 = Tier 1 (1.0x), 2 = Tier 2 (1.25x), 3 = Tier 3 (1.55x), 4 = Peak (2.0x!)
    return Object.values(st.wings).filter(w => w.restored).length;
  }

  function getTownAlignment(st) {
    const h = st.reputation.heritage;
    const p = st.reputation.progress;
    const diff = h - p;
    if (Math.abs(diff) <= 20) return 'blended';
    return diff > 0 ? 'heritage' : 'progress';
  }

  function addItem(st, id, qty = 1) {
    if (!id || !window.MM.ITEMS[id] || qty <= 0) return;
    st.inventory[id] = (st.inventory[id] || 0) + qty;
    // Auto-place into an empty hotbar slot if consumable/seed/resource and not already present
    const item = window.MM.ITEMS[id];
    if (!st.hotbar.includes(id) && (item.type === 'seed' || item.type === 'food' || item.type === 'machine')) {
      const empty = st.hotbar.findIndex(s => s === null);
      if (empty !== -1) st.hotbar[empty] = id;
    }
  }

  function removeItem(st, id, qty = 1) {
    if ((st.inventory[id] || 0) < qty) return false;
    st.inventory[id] -= qty;
    if (st.inventory[id] <= 0) {
      delete st.inventory[id];
      const idx = st.hotbar.indexOf(id);
      if (idx !== -1) st.hotbar[idx] = null;
    }
    return true;
  }

  function hasItem(st, id, qty = 1) {
    return (st.inventory[id] || 0) >= qty;
  }

  function pickWeather(st) {
    const season = getSeason(st);
    const winterDone = st.wings.winter.restored;
    const r = Math.random();
    if (winterDone && r < 0.14) return 'firefly_rain';
    if (winterDone && r < 0.24) return 'meteor_shower';
    if (r < 0.26) return season === 'winter' ? 'breeze' : 'rain';
    if (r < 0.36) return 'storm';
    if (r < 0.54) return 'breeze';
    return 'sunny';
  }

  function advanceDay(st, rescuedByToma = false) {
    // 1. Process shipping bin with New Wave tourist multiplier!
    const progressBonus = 1 + Math.min(0.35, st.reputation.progress / 400) + (st.wings.autumn.restored ? 0.12 : 0);
    const entries = [];
    let total = 0;
    for (const [id, qty] of Object.entries(st.shippingBin)) {
      const item = window.MM.ITEMS[id];
      if (!item || !item.sell) continue;
      const earned = Math.round(item.sell * qty * progressBonus);
      total += earned;
      entries.push({ id, name: item.name, qty, earned });
    }
    st.gold += total;
    st.stats.totalEarned += total;
    st.shippingBin = {};
    st.lastShipSummary = {
      day: st.day,
      season: getSeason(st),
      entries,
      total,
      bonusPct: Math.round((progressBonus - 1) * 100),
      rescuedByToma
    };

    // 2. Advance calendar & weather
    st.dayCount += 1;
    st.day += 1;
    if (st.day > window.MM.DAYS_PER_SEASON) {
      st.day = 1;
      st.seasonIndex = (st.seasonIndex + 1) % 4;
    }
    st.weather = pickWeather(st);
    st.timeMinutes = rescuedByToma ? 450 : 390; // 07:30 if rescued, 06:30 otherwise
    st.energy = rescuedByToma ? 85 : st.maxEnergy;
    st.talkedToday = {};
    st.giftedToday = {};

    // 3. Apply sprinklers
    const rainWater = st.weather === 'rain' || st.weather === 'storm' || st.weather === 'firefly_rain';
    const vit = getSoilVitality(st);
    const growthGain = vit === 0 ? 0.78 : vit === 1 ? 1.0 : vit === 2 ? 1.25 : vit === 3 ? 1.55 : 2.0;

    // 4. Grow watered crops
    for (const [key, tile] of Object.entries(st.farmTiles)) {
      if (tile.crop) {
        if (tile.watered || rainWater) {
          tile.crop.growth = Math.min(window.MM.CROPS[tile.crop.id].days, tile.crop.growth + growthGain);
          // Soil vitality chance to upgrade quality tier
          if (vit >= 1 && Math.random() < vit * 0.12) {
            tile.crop.quality = Math.min(2, (tile.crop.quality || 0) + 1);
          }
        }
        tile.watered = rainWater;
      } else if (tile.tilled) {
        tile.watered = rainWater;
      }
    }

    // 5. Machine processing & sprinkler watering
    for (const m of st.machines) {
      if (m.type === 'sprinkler' || m.type === 'adv_sprinkler') {
        const rad = m.type === 'adv_sprinkler' ? 2 : 1;
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (dx === 0 && dy === 0) continue;
            const k = `${m.x + dx},${m.y + dy}`;
            if (st.farmTiles[k] && st.farmTiles[k].tilled) {
              st.farmTiles[k].watered = true;
            }
          }
        }
      } else if (m.type === 'aging_barrel' && m.processing && m.processing.daysLeft > 0) {
        m.processing.daysLeft -= 1;
      }
    }

    // 6. Gentle seasonal debris sprout on empty soil
    if (Math.random() < 0.35) {
      const rx = 5 + Math.floor(Math.random() * 13);
      const ry = 9 + Math.floor(Math.random() * 8);
      const rk = `${rx},${ry}`;
      if (!st.farmTiles[rk]) {
        st.farmTiles[rk] = { debris: Math.random() < 0.18 ? 'deep_root' : (Math.random() < 0.5 ? 'weed' : 'twig') };
      }
    }

    // 7. Reset player softly inside farm beside cottage
    st.mapId = 'farm';
    st.px = 6 * 32;
    st.py = 6.2 * 32;
    st.dir = 'down';

    saveGame(st, true);
  }

  function saveGame(st, rotateBackup = false) {
    try {
      if (rotateBackup) {
        const prev = localStorage.getItem(SAVE_KEY);
        if (prev) localStorage.setItem(BACKUP_KEY, prev);
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(st));
      return true;
    } catch {
      return false;
    }
  }

  function loadGame(fromBackup = false) {
    try {
      const raw = localStorage.getItem(fromBackup ? BACKUP_KEY : SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Object.assign(createNewState(), parsed);
    } catch {
      return null;
    }
  }

  function hasSave(backup = false) {
    try { return !!localStorage.getItem(backup ? BACKUP_KEY : SAVE_KEY); } catch { return false; }
  }

  function formatTime(mins) {
    const h24 = Math.floor(mins / 60) % 24;
    const m = Math.floor(mins % 60 / 10) * 10;
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  }

  window.MM.State = {
    defaultSettings,
    saveSettings,
    createNewState,
    getSeason,
    getSoilVitality,
    getTownAlignment,
    addItem,
    removeItem,
    hasItem,
    advanceDay,
    saveGame,
    loadGame,
    hasSave,
    formatTime
  };
})();

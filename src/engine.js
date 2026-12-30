// Moss & Mortar — Real-Time Loop, Movement, Collision, Tools, Fishing, Mines & Gamepad Support
window.MM = window.MM || {};

(function () {
  const T = window.MM.TILE;

  const engine = {
    canvas: null,
    ctx: null,
    running: false,
    paused: false,
    modalOpen: false,
    state: null,
    currentMap: null,
    mineCache: {},
    settings: window.MM.State.defaultSettings(),
    keysDown: new Set(),
    runtime: {
      moving: false,
      animFrame: 0,
      swingTimer: 0,
      shake: 0,
      fadeAlpha: 0,
      nearObj: null,
      floats: [],
      fishing: null,
      camX: 0,
      camY: 0,
      motionX: 0,
      motionY: 0,
      rippleTimer: 0,
      settings: null
    },
    lastTs: 0,
    onUpdateHud: () => {},
    onOpenModal: () => {},
    onNotify: () => {}
  };

  function getMap(id, floor = 1) {
    if (id === 'mine') {
      const k = `${engine.state.dayCount}_${floor}`;
      if (!engine.mineCache[k]) engine.mineCache[k] = window.MM.Maps.generateMineFloor(floor);
      return engine.mineCache[k];
    }
    return window.MM.Maps[id];
  }

  function addFloat(wx, wy, text, color = '#ffe99e') {
    engine.runtime.floats.push({ x: wx, y: wy, text, color, life: 1.4 });
  }

  function isSolidTile(map, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
    const t = map.grid[ty][tx];
    if (t === 'wall' || t === 'water' || t === 'cave_wall') return true;
    if (map.solidExtras && map.solidExtras.some(e => e[0] === tx && e[1] === ty)) return true;
    if (map.id === 'farm') {
      const td = engine.state.farmTiles[`${tx},${ty}`];
      if (td && td.debris && (td.debris === 'stone' || td.debris === 'deep_root')) return true;
      if (engine.state.machines.some(m => m.x === tx && m.y === ty)) return true;
    }
    if (map.id === 'mine' && map.nodes.some(n => n.x === tx && n.y === ty)) return true;
    return false;
  }

  function canWalkTo(map, px, py) {
    const padX = 7, padY = 18;
    const corners = [
      [px + padX, py + padY],
      [px + T - padX, py + padY],
      [px + padX, py + T - 3],
      [px + T - padX, py + T - 3]
    ];
    return corners.every(([cx, cy]) => !isSolidTile(map, Math.floor(cx / T), Math.floor(cy / T)));
  }

  function switchMap(toId, tx, ty, floor = 1) {
    engine.state.mapId = toId;
    if (toId === 'mine') engine.state.mineFloor = floor;
    engine.currentMap = getMap(toId, engine.state.mineFloor);
    engine.state.px = tx * T;
    engine.state.py = ty * T;
    engine.runtime.fadeAlpha = 0.85;
    window.MM.Audio.playClick();
    engine.onUpdateHud();
  }

  function spendEnergy(amount) {
    if (engine.state.energy < amount) {
      engine.onNotify(window.MM.STRINGS.ui.noEnergy);
      return false;
    }
    engine.state.energy = Math.max(0, engine.state.energy - amount);
    return true;
  }

  function facingTile() {
    const st = engine.state;
    const fx = Math.floor((st.px + 16) / T) + (st.dir === 'left' ? -1 : st.dir === 'right' ? 1 : 0);
    const fy = Math.floor((st.py + 16) / T) + (st.dir === 'up' ? -1 : st.dir === 'down' ? 1 : 0);
    return [fx, fy];
  }

  function startFishing() {
    if (!spendEnergy(4)) return;
    window.MM.Audio.playSplash();
    if (window.MM.Particles) {
      const [fx, fy] = facingTile();
      window.MM.Particles.addRipple(fx * T + 16, fy * T + 16, 1.35);
      window.MM.Particles.spawnBurst('water', fx * T + 16, fy * T + 16, 12);
    }
    engine.runtime.fishing = {
      barY: 95,
      barH: 52,
      fishY: 60,
      fishVy: 38,
      progress: 0.35
    };
    engine.onNotify(window.MM.STRINGS.ui.fishingPrompt);
  }

  function finishFishing(success) {
    const st = engine.state;
    engine.runtime.fishing = null;
    if (!success) {
      addFloat(st.px + 16, st.py, 'Escaped...', '#c4b8a8');
      return;
    }
    const r = Math.random();
    if (r < 0.22) {
      window.MM.State.addItem(st, 'amber_seed', 1);
      addFloat(st.px + 16, st.py, '+1 Ambered Seed!', '#ffd859');
      engine.onNotify('You fished up a glowing Ambered Seed! Take it to Dr. Mireille Voss.');
    } else if (r < 0.38 && (st.timeMinutes >= 1020 || st.weather === 'rain' || st.weather === 'firefly_rain')) {
      window.MM.State.addItem(st, 'lantern_eel', 1);
      addFloat(st.px + 16, st.py, '+1 Lantern Eel!', '#ffcf61');
    } else if (r < 0.6) {
      window.MM.State.addItem(st, 'glass_minnow', 1);
      addFloat(st.px + 16, st.py, '+1 Glass Minnow', '#a8eef5');
    } else if (r < 0.8) {
      window.MM.State.addItem(st, 'sun_perch', 1);
      addFloat(st.px + 16, st.py, '+1 Sun Perch', '#f5c75d');
    } else {
      window.MM.State.addItem(st, 'moss_carp', 1);
      addFloat(st.px + 16, st.py, '+1 Moss Carp', '#78cf7d');
    }
    st.stats.fishCaught += 1;
    window.MM.Audio.playHarvest();
    engine.onUpdateHud();
  }

  function useActiveItem() {
    if (engine.modalOpen || engine.paused || engine.runtime.fishing) return;
    const st = engine.state;
    const map = engine.currentMap;
    const itemId = st.hotbar[st.selectedSlot];
    const [fx, fy] = facingTile();
    const key = `${fx},${fy}`;
    engine.runtime.swingTimer = 0.16;

    // Harvest ripe crop even with empty hand or tool
    if (map.id === 'farm' && st.farmTiles[key] && st.farmTiles[key].crop) {
      const td = st.farmTiles[key];
      const crop = window.MM.CROPS[td.crop.id];
      if (td.crop.growth >= crop.days) {
        window.MM.State.addItem(st, crop.yield, 1);
        st.stats.cropsHarvested += 1;
        addFloat(fx * T + 16, fy * T, `+1 ${window.MM.ITEMS[crop.yield].name}`, '#a8ffad');
        window.MM.Audio.playHarvest();
        td.crop = null;
        engine.onUpdateHud();
        return;
      }
    }

    if (!itemId) return;
    const item = window.MM.ITEMS[itemId];
    if (!item) return;

    // Eat food
    if (item.type === 'food' && item.energy) {
      window.MM.State.removeItem(st, itemId, 1);
      st.energy = Math.min(st.maxEnergy, st.energy + item.energy);
      addFloat(st.px + 16, st.py, `+${item.energy} Stamina`, '#8cf5a0');
      window.MM.Audio.playHarvest();
      engine.onUpdateHud();
      return;
    }

    // Place machine on farm
    if (item.type === 'machine' && map.id === 'farm') {
      if (fx >= 0 && fy >= 0 && !isSolidTile(map, fx, fy) && map.grid[fy][fx] !== 'water') {
        window.MM.State.removeItem(st, itemId, 1);
        st.machines.push({ x: fx, y: fy, type: item.machine, processing: null });
        addFloat(fx * T + 16, fy * T, `Placed ${item.name}`, '#ffe599');
        window.MM.Audio.playPlant();
        engine.onUpdateHud();
      }
      return;
    }

    // Plant seed
    if (item.type === 'seed' && map.id === 'farm') {
      const td = st.farmTiles[key];
      if (!td || !td.tilled || td.crop) {
        engine.onNotify('Till soil with the Iron Hoe first.');
        return;
      }
      const season = window.MM.State.getSeason(st);
      if (item.season !== 'any' && item.season !== season) {
        engine.onNotify(`That seed grows in ${window.MM.STRINGS.seasons[item.season]}!`);
        return;
      }
      window.MM.State.removeItem(st, itemId, 1);
      td.crop = { id: item.crop, growth: 0, quality: 0 };
      window.MM.Audio.playPlant();
      addFloat(fx * T + 16, fy * T, 'Planted!', '#a8f0b5');
      engine.onUpdateHud();
      return;
    }

    // Tools
    if (item.type === 'tool') {
      const tType = map.grid[fy] && map.grid[fy][fx];

      if (item.tool === 'watering_can') {
        if (tType === 'water') {
          st.waterLevel = st.maxWater;
          window.MM.Audio.playWater();
          addFloat(fx * T + 16, fy * T, 'Can Refilled!', '#9eeeff');
          engine.onUpdateHud();
          return;
        }
        if (map.id === 'farm' && st.farmTiles[key] && st.farmTiles[key].tilled) {
          if (st.waterLevel <= 0) {
            engine.onNotify(window.MM.STRINGS.ui.emptyCan);
            return;
          }
          if (!spendEnergy(2)) return;
          st.waterLevel -= 1;
          st.farmTiles[key].watered = true;
          window.MM.Audio.playWater();
          if (window.MM.Particles) window.MM.Particles.spawnBurst('water', fx * T + 16, fy * T + 16, 10);
          engine.onUpdateHud();
        }
        return;
      }

      if (item.tool === 'fishing_rod') {
        if (tType === 'water') startFishing();
        else engine.onNotify('Face the Moss Pond water to cast your line!');
        return;
      }

      if (item.tool === 'hoe' && map.id === 'farm') {
        if (tType === 'soil_area') {
          const td = st.farmTiles[key];
          if (!td) {
            if (!spendEnergy(3)) return;
            st.farmTiles[key] = { tilled: true, watered: false, crop: null };
            window.MM.Audio.playTill();
            if (window.MM.Particles) window.MM.Particles.spawnBurst('dust', fx * T + 16, fy * T + 16, 9);
            engine.onUpdateHud();
          }
        }
        return;
      }

      if (item.tool === 'axe' && map.id === 'farm') {
        const td = st.farmTiles[key];
        if (td && (td.debris === 'weed' || td.debris === 'twig' || td.debris === 'deep_root')) {
          if (!spendEnergy(3)) return;
          window.MM.Audio.playChop();
          if (window.MM.Particles) window.MM.Particles.spawnBurst('wood', fx * T + 16, fy * T + 16, 10);
          engine.runtime.shake = 0.08;
          if (td.debris === 'weed') {
            window.MM.State.addItem(st, 'fiber', 2);
            addFloat(fx * T + 16, fy * T, '+2 Fiber', '#92e08d');
          } else if (td.debris === 'twig') {
            window.MM.State.addItem(st, 'wood', 2);
            addFloat(fx * T + 16, fy * T, '+2 Timber', '#d4a373');
          } else if (td.debris === 'deep_root') {
            window.MM.State.addItem(st, 'sap', 2);
            if (Math.random() < 0.65) {
              window.MM.State.addItem(st, 'amber_seed', 1);
              addFloat(fx * T + 16, fy * T, '+Ambered Seed!', '#ffd859');
            } else {
              addFloat(fx * T + 16, fy * T, '+2 Amber Sap', '#ffb84d');
            }
          }
          delete st.farmTiles[key];
          engine.onUpdateHud();
        }
        return;
      }

      if (item.tool === 'pickaxe') {
        if (map.id === 'farm' && st.farmTiles[key] && st.farmTiles[key].debris === 'stone') {
          if (!spendEnergy(3)) return;
          window.MM.Audio.playMine();
          window.MM.State.addItem(st, 'stone', 2);
          addFloat(fx * T + 16, fy * T, '+2 Stone', '#cfd6dc');
          delete st.farmTiles[key];
          engine.runtime.shake = 0.08;
          engine.onUpdateHud();
          return;
        }
        if (map.id === 'mine') {
          // Check slime strike first
          const slime = map.slimes.find(s => Math.hypot(s.x - fx * T, s.y - fy * T) < 34);
          if (slime) {
            slime.hp -= 1;
            slime.hitTimer = 0.16;
            window.MM.Audio.playMine();
            engine.runtime.shake = 0.1;
            if (slime.hp <= 0) {
              map.slimes = map.slimes.filter(s => s !== slime);
              window.MM.State.addItem(st, 'sap', 2);
              if (Math.random() < 0.25) window.MM.State.addItem(st, 'amber_seed', 1);
              addFloat(slime.x + 16, slime.y, '+2 Amber Sap', '#ffb84d');
            }
            engine.onUpdateHud();
            return;
          }
          const node = map.nodes.find(n => n.x === fx && n.y === fy);
          if (node) {
            if (!spendEnergy(4)) return;
            node.hp -= 1;
            window.MM.Audio.playMine();
            engine.runtime.shake = 0.09;
            if (node.hp <= 0) {
              map.nodes = map.nodes.filter(n => n !== node);
              if (node.type === 'amber_node') {
                window.MM.State.addItem(st, 'amber_seed', 1);
                window.MM.State.addItem(st, 'sap', 1);
                addFloat(fx * T + 16, fy * T, '+1 Ambered Seed!', '#ffd859');
              } else if (node.type === 'crystal_vein') {
                window.MM.State.addItem(st, 'crystal_shard', 1);
                addFloat(fx * T + 16, fy * T, '+1 Prism Shard', '#9eeeff');
              } else if (node.type === 'silver_vein') {
                window.MM.State.addItem(st, 'silver_ore', 2);
                addFloat(fx * T + 16, fy * T, '+2 Silver Ore', '#dce8f2');
              } else if (node.type === 'copper_vein') {
                window.MM.State.addItem(st, 'copper_ore', 2);
                addFloat(fx * T + 16, fy * T, '+2 Copper Ore', '#f08b4c');
              } else if (node.type === 'sap_root') {
                window.MM.State.addItem(st, 'sap', 2);
                addFloat(fx * T + 16, fy * T, '+2 Amber Sap', '#ffb84d');
              } else {
                window.MM.State.addItem(st, 'stone', 2);
                addFloat(fx * T + 16, fy * T, '+2 Stone', '#cfd6dc');
              }
              engine.onUpdateHud();
            }
          }
        }
      }
    }
  }

  function interactNearby() {
    if (engine.modalOpen || engine.paused || engine.runtime.fishing) return;
    const st = engine.state;
    const map = engine.currentMap;

    // 1. Check nearby Aging Barrel on farm
    if (map.id === 'farm') {
      const barrel = st.machines.find(m => m.type === 'aging_barrel' && Math.hypot(m.x * T - st.px, m.y * T - st.py) < 48);
      if (barrel) {
        if (barrel.processing && barrel.processing.daysLeft <= 0) {
          window.MM.State.addItem(st, barrel.processing.out, 1);
          addFloat(barrel.x * T + 16, barrel.y * T, `+1 ${window.MM.ITEMS[barrel.processing.out].name}`, '#ffe478');
          barrel.processing = null;
          window.MM.Audio.playHarvest();
          engine.onUpdateHud();
          return;
        }
        if (!barrel.processing) {
          const active = st.hotbar[st.selectedSlot];
          if (active && window.MM.ITEMS[active]) {
            const it = window.MM.ITEMS[active];
            let out = null;
            if (active === 'sap') out = 'oak_syrup';
            else if (it.memory) out = 'moss_wine';
            else if (active.includes('mint') || active.includes('sage') || active.includes('clover') || active.includes('truffle')) out = 'herb_tonic';
            else if (it.type === 'crop') out = 'aged_cider';
            if (out && window.MM.State.removeItem(st, active, 1)) {
              barrel.processing = { out, daysLeft: 1 };
              addFloat(barrel.x * T + 16, barrel.y * T, 'Aging... (1 day)', '#d4a373');
              window.MM.Audio.playPlant();
              engine.onUpdateHud();
              return;
            }
          }
          engine.onNotify('Hold sap, a herb, fruit, or Memory Crop on your hotbar to age it!');
          return;
        }
        engine.onNotify(`Barrel is aging ${window.MM.ITEMS[barrel.processing.out].name}...`);
        return;
      }
    }

    // 2. Check nearby NPC
    for (const npc of Object.values(window.MM.NPCS)) {
      if (npc.map !== map.id) continue;
      if (Math.hypot(npc.x * T - st.px, npc.y * T - st.py) < 60) {
        engine.onOpenModal('npc', { npcId: npc.id });
        return;
      }
    }

    // 3. Check nearby world object
    const obj = engine.runtime.nearObj;
    if (!obj) return;
    if (obj.kind === 'sleep') {
      engine.onOpenModal('sleep_confirm');
    } else if (obj.kind === 'shipping_bin') {
      engine.onOpenModal('shipping_bin');
    } else if (obj.kind === 'craft_bench') {
      engine.onOpenModal('craft');
    } else if (obj.kind === 'herbarium_shop') {
      engine.onOpenModal('shop_herbarium');
    } else if (obj.kind === 'bakery_shop') {
      engine.onOpenModal('shop_bakery');
    } else if (obj.kind === 'bulletin') {
      engine.onOpenModal('bulletin');
    } else if (obj.kind === 'wing') {
      engine.onOpenModal('wing', { wingId: obj.wingId });
    } else if (obj.kind === 'sundial') {
      engine.onOpenModal('sundial');
    } else if (obj.kind === 'rail_market') {
      if (!st.wings.autumn.restored) engine.onNotify(window.MM.STRINGS.ui.railLocked);
      else engine.onOpenModal('shop_rail');
    } else if (obj.kind === 'radio') {
      engine.onOpenModal('radio');
    } else if (obj.kind === 'forest_well') {
      engine.onOpenModal('briar_trade');
    } else if (obj.kind === 'monument') {
      const al = window.MM.State.getTownAlignment(st);
      engine.onNotify(
        al === 'heritage' ? window.MM.STRINGS.ui.heritageDesc :
        al === 'progress' ? window.MM.STRINGS.ui.progressDesc :
        window.MM.STRINGS.ui.blendedDesc
      );
    } else if (obj.kind === 'sign') {
      engine.onNotify(obj.label);
    } else if (obj.kind === 'mine_up') {
      if (st.mineFloor <= 1) switchMap('farm', 4.2, 14);
      else switchMap('mine', 11, 4.5, st.mineFloor - 1);
    } else if (obj.kind === 'mine_down') {
      if (st.mineFloor >= 3 && !st.wings.summer.restored) {
        engine.onNotify(window.MM.STRINGS.ui.caveDeepLocked);
      } else if (st.mineFloor >= 8) {
        engine.onNotify('You reached the deepest warm root bed for now!');
      } else {
        switchMap('mine', 11, 14, st.mineFloor + 1);
      }
    }
  }

  function pollGamepad() {
    if (!engine.settings.gamepad || !navigator.getGamepads) return { mx: 0, my: 0 };
    const gp = navigator.getGamepads()[0];
    if (!gp) return { mx: 0, my: 0 };
    const mx = Math.abs(gp.axes[0]) > 0.2 ? gp.axes[0] : 0;
    const my = Math.abs(gp.axes[1]) > 0.2 ? gp.axes[1] : 0;
    return { mx, my };
  }

  function step(dt) {
    const st = engine.state;
    const rt = engine.runtime;
    rt.settings = engine.settings;
    if (rt.fadeAlpha > 0) rt.fadeAlpha = Math.max(0, rt.fadeAlpha - dt * 2.5);
    if (rt.swingTimer > 0) rt.swingTimer = Math.max(0, rt.swingTimer - dt);
    if (rt.shake > 0) rt.shake = Math.max(0, rt.shake - dt);
    if (window.MM.Particles) {
      window.MM.Particles.update(dt, st, engine.currentMap, 960, 640, !!rt.lowPower);
    }

    // Floating pickups
    for (const f of rt.floats) {
      f.y -= dt * 24;
      f.life -= dt;
    }
    rt.floats = rt.floats.filter(f => f.life > 0);

    if (engine.paused || engine.modalOpen) return;

    // Fishing minigame update
    if (rt.fishing) {
      const f = rt.fishing;
      const holding = engine.keysDown.has(engine.settings.keys.use) || engine.keysDown.has('MouseLeft');
      f.barY += (holding ? -145 : 125) * dt;
      f.barY = Math.max(0, Math.min(180 - f.barH, f.barY));
      f.fishY += f.fishVy * dt;
      if (f.fishY < 8 || f.fishY > 160) f.fishVy *= -1;
      if (Math.random() < dt * 1.4) f.fishVy = (Math.random() - 0.5) * 140;
      const inside = f.fishY + 6 >= f.barY && f.fishY + 6 <= f.barY + f.barH;
      f.progress += (inside ? 0.36 : -0.22) * dt;
      if (f.progress >= 1) finishFishing(true);
      else if (f.progress <= 0) finishFishing(false);
      return;
    }

    // In-game clock (10 / 15 / 20 real-time min per 1200 in-game minutes)
    const dayRealSec = (engine.settings.dayMinutes || 15) * 60;
    st.timeMinutes += (1200 / dayRealSec) * dt;
    if (st.timeMinutes >= 1500) { // 01:00 AM collapse rescue by Toma Finch!
      window.MM.State.advanceDay(st, true);
      engine.mineCache = {};
      engine.currentMap = getMap(st.mapId);
      engine.onOpenModal('sleep_summary');
      engine.onUpdateHud();
      return;
    }

    // Movement
    let mx = 0, my = 0;
    const keys = engine.settings.keys;
    if (engine.keysDown.has(keys.left) || engine.keysDown.has('ArrowLeft')) mx -= 1;
    if (engine.keysDown.has(keys.right) || engine.keysDown.has('ArrowRight')) mx += 1;
    if (engine.keysDown.has(keys.up) || engine.keysDown.has('ArrowUp')) my -= 1;
    if (engine.keysDown.has(keys.down) || engine.keysDown.has('ArrowDown')) my += 1;
    const gp = pollGamepad();
    mx += gp.mx;
    my += gp.my;

    rt.moving = mx !== 0 || my !== 0;
    const dashing = engine.keysDown.has('ShiftLeft') || engine.keysDown.has('ShiftRight');
    if (rt.moving) {
      const len = Math.hypot(mx, my);
      const speed = (dashing ? 220 : 132) * dt;
      const dx = (mx / len) * speed;
      const dy = (my / len) * speed;
      if (Math.abs(mx) > Math.abs(my)) st.dir = mx < 0 ? 'left' : 'right';
      else st.dir = my < 0 ? 'up' : 'down';

      if (canWalkTo(engine.currentMap, st.px + dx, st.py)) st.px += dx;
      if (canWalkTo(engine.currentMap, st.px, st.py + dy)) st.py += dy;
      rt.animFrame += dt * (dashing ? 24 : 16);

      // Gentle footstep ripple rings on adjacent water / puddles!
      rt.rippleTimer += dt;
      if (rt.rippleTimer > 0.24 && window.MM.Particles) {
        rt.rippleTimer = 0;
        const tx = Math.floor((st.px + 16) / T), ty = Math.floor((st.py + 22) / T);
        const nearWater = [-1, 0, 1].some(oy => [-1, 0, 1].some(ox => engine.currentMap.grid[ty + oy] && engine.currentMap.grid[ty + oy][tx + ox] === 'water'));
        if (nearWater) window.MM.Particles.addRipple(st.px + 16, st.py + 24, 0.72);
      }
    }

    // Smooth camera follow + action/pan velocity for motion blur (Stage 11)
    const viewH = engine.currentMap.id === 'mine' ? 640 : (engine.currentMap.id === 'conservatory' ? 548 : 518);
    const targetCamX = Math.max(0, Math.min(engine.currentMap.w * T - 960, st.px + 16 - 480));
    const targetCamY = Math.max(0, Math.min(engine.currentMap.h * T - viewH, st.py + 16 - viewH / 2));
    const prevCamX = rt.camX, prevCamY = rt.camY;
    rt.camX += (targetCamX - rt.camX) * Math.min(1, dt * 8.5);
    rt.camY += (targetCamY - rt.camY) * Math.min(1, dt * 8.5);
    const panVx = (rt.camX - prevCamX) / Math.max(0.01, dt);
    const panVy = (rt.camY - prevCamY) / Math.max(0.01, dt);
    rt.motionX = rt.motionX * 0.75 + (panVx * 0.015 + (rt.swingTimer > 0 ? 1.8 : 0)) * 0.25;
    rt.motionY = rt.motionY * 0.75 + (panVy * 0.015) * 0.25;

    // Check map portals
    const ptx = (st.px + 16) / T;
    const pty = (st.py + 22) / T;
    for (const p of engine.currentMap.portals) {
      if (ptx >= p.x && ptx < p.x + p.w && pty >= p.y && pty < p.y + p.h) {
        switchMap(p.to, p.tx, p.ty);
        break;
      }
    }

    // Update nearby interactive object
    let best = null, bestDist = 56;
    for (const obj of engine.currentMap.objects) {
      if (obj.type !== 'interact') continue;
      const d = Math.hypot((obj.x + (obj.w || 1) / 2) * T - (st.px + 16), (obj.y + (obj.h || 1) / 2) * T - (st.py + 16));
      if (d < bestDist) { bestDist = d; best = obj; }
    }
    rt.nearObj = best;

    // Gentle sap slimes in Root Caves
    if (engine.currentMap.id === 'mine') {
      for (const sl of engine.currentMap.slimes) {
        if (sl.hitTimer > 0) sl.hitTimer -= dt;
        const nx = sl.x + sl.vx * dt;
        const ny = sl.y + sl.vy * dt;
        if (isSolidTile(engine.currentMap, Math.floor((nx + 16) / T), Math.floor((sl.y + 16) / T))) sl.vx *= -1;
        else sl.x = nx;
        if (isSolidTile(engine.currentMap, Math.floor((sl.x + 16) / T), Math.floor((ny + 16) / T))) sl.vy *= -1;
        else sl.y = ny;

        if (Math.hypot(sl.x - st.px, sl.y - st.py) < 22 && sl.hitTimer <= 0) {
          sl.hitTimer = 0.9;
          st.energy = Math.max(0, st.energy - 6);
          rt.shake = 0.14;
          window.MM.Audio.playHurt();
          addFloat(st.px + 16, st.py, '-6 Stamina', '#ff9982');
          engine.onUpdateHud();
        }
      }
    }
  }

  function loop(ts) {
    if (!engine.running) return;
    const dt = Math.min(0.05, (ts - engine.lastTs) / 1000);
    engine.lastTs = ts;
    step(dt);
    window.MM.Renderer.render(engine.canvas, engine.state, engine.currentMap, engine.runtime);
    requestAnimationFrame(loop);
  }

  engine.init = function (canvas, callbacks) {
    engine.canvas = canvas;
    engine.ctx = null; // Managed as WebGL 2 context inside MM.Renderer / MM.PostGL
    engine.runtime.settings = engine.settings;
    engine.onUpdateHud = callbacks.onUpdateHud || (() => {});
    engine.onOpenModal = callbacks.onOpenModal || (() => {});
    engine.onNotify = callbacks.onNotify || (() => {});
    window.MM.Audio.setEnabled(engine.settings.sound);

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
      window.MM.Audio.unlock();
      if (engine.rebindCb) {
        engine.rebindCb(e.code);
        engine.rebindCb = null;
        return;
      }
      engine.keysDown.add(e.code);
      if (e.code.startsWith('Digit')) {
        const n = Number(e.code.replace('Digit', '')) - 1;
        if (n >= 0 && n < 8) {
          engine.state.selectedSlot = n;
          window.MM.Audio.playClick();
          engine.onUpdateHud();
        }
      }
      if (!engine.running) return;
      if (e.code === engine.settings.keys.use) useActiveItem();
      else if (e.code === engine.settings.keys.interact) interactNearby();
      else if (e.code === engine.settings.keys.inventory) engine.onOpenModal('inventory');
      else if (e.code === engine.settings.keys.map) engine.onOpenModal('map');
      else if (e.code === engine.settings.keys.journal) engine.onOpenModal('journal');
      else if (e.code === engine.settings.keys.craft) engine.onOpenModal('craft');
      else if (e.code === 'Escape') engine.onOpenModal('escape');
    });
    window.addEventListener('keyup', (e) => engine.keysDown.delete(e.code));

    canvas.addEventListener('mousedown', () => {
      window.MM.Audio.unlock();
      engine.keysDown.add('MouseLeft');
      if (engine.running && !engine.modalOpen && !engine.runtime.fishing) useActiveItem();
    });
    window.addEventListener('mouseup', () => engine.keysDown.delete('MouseLeft'));
  };

  engine.start = function (state) {
    engine.state = state;
    window.MM.state = state;
    engine.mineCache = {};
    engine.currentMap = getMap(state.mapId, state.mineFloor);
    const viewH = engine.currentMap.id === 'mine' ? 640 : (engine.currentMap.id === 'conservatory' ? 548 : 518);
    engine.runtime.camX = Math.max(0, Math.min(engine.currentMap.w * T - 960, state.px + 16 - 480));
    engine.runtime.camY = Math.max(0, Math.min(engine.currentMap.h * T - viewH, state.py + 16 - viewH / 2));
    engine.runtime.settings = engine.settings;
    engine.running = true;
    engine.lastTs = performance.now();
    window.MM.Audio.playDayStart();
    engine.onUpdateHud();
    requestAnimationFrame(loop);
  };

  engine.sleepNow = function () {
    window.MM.State.advanceDay(engine.state, false);
    engine.mineCache = {};
    engine.currentMap = getMap(engine.state.mapId);
    engine.onOpenModal('sleep_summary');
    engine.onUpdateHud();
  };

  engine.switchMap = switchMap;
  engine.addFloat = addFloat;
  engine.useActiveItem = useActiveItem;
  engine.interactNearby = interactNearby;
  window.MM.Engine = engine;
})();

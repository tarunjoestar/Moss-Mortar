// Moss & Mortar — 2.5D PBR G-Buffer World Painter (albedo, normal, rough, ao, shadow, sss, water, emissive, reflect)
// Zero external image files — every texture comes from MM.Materials procedural noise maps.
window.MM = window.MM || {};

(function () {
  const T = window.MM.TILE;

  const SEASON_TINTS = {
    spring: { grass: [1.0, 1.05, 0.94], hillFar: '#6b9187', hillNear: '#47784d', leafShift: 0 },
    summer: { grass: [0.98, 1.08, 0.84], hillFar: '#5d8b8c', hillNear: '#3b7341', leafShift: 1 },
    autumn: { grass: [1.26, 0.98, 0.56], hillFar: '#8c7d7a', hillNear: '#8a5d3b', leafShift: 2 },
    winter: { grass: [0.95, 1.06, 1.18], hillFar: '#889fb3', hillNear: '#5c7885', leafShift: 3 }
  };

  function makeBuf(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, ctx: c.getContext('2d') };
  }

  function createBuffers(w, h) {
    return {
      w, h,
      albedo: makeBuf(w, h),
      normal: makeBuf(w, h),
      rough: makeBuf(w, h),
      ao: makeBuf(w, h),
      shadowNear: makeBuf(w, h),
      shadowFar: makeBuf(w, h),
      sss: makeBuf(w, h),
      water: makeBuf(w, h),
      emissive: makeBuf(w, h),
      reflect: makeBuf(w, h)
    };
  }

  function makePatterns(ctx, mats) {
    const p = {};
    for (const [k, m] of Object.entries(mats)) {
      p[k] = {
        a: ctx.createPattern(m.albedo, 'repeat'),
        n: ctx.createPattern(m.normal, 'repeat'),
        r: ctx.createPattern(m.rough, 'repeat')
      };
    }
    return p;
  }

  // Compute physical sun angle & direction from timeMinutes (0360=6am .. 1500=1am)
  function getSunState(timeMinutes) {
    // Daylight span: 5:30 AM (330) to 8:30 PM (1230)
    const dayT = Math.max(-0.2, Math.min(1.2, (timeMinutes - 330) / 900));
    const elev = Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI); // 0 horizon -> 1 zenith
    const az = (dayT - 0.5) * Math.PI * 0.92; // -east -> +west
    const sx = Math.sin(az) * (0.9 - elev * 0.35);
    const sy = 0.25 + elev * 0.85;
    const sz = Math.cos(az) * 0.5 + 0.35;
    const len = Math.hypot(sx, sy, sz);
    const isNight = elev < 0.08;
    const isMorningMist = dayT > 0 && dayT < 0.32;
    return { dayT, elev, sx: sx / len, sy: sy / len, sz: sz / len, isNight, isMorningMist };
  }

  function drawClippedMat(b, pats, matName, x, y, w, h, ox = 0, oy = 0, tint = null) {
    const p = pats[matName];
    if (!p) return;
    b.albedo.ctx.save();
    b.albedo.ctx.translate(ox, oy);
    b.albedo.ctx.fillStyle = p.a;
    b.albedo.ctx.fillRect(x - ox, y - oy, w, h);
    if (tint) {
      b.albedo.ctx.fillStyle = tint;
      b.albedo.ctx.fillRect(x - ox, y - oy, w, h);
    }
    b.albedo.ctx.restore();

    b.normal.ctx.save();
    b.normal.ctx.translate(ox, oy);
    b.normal.ctx.fillStyle = p.n;
    b.normal.ctx.fillRect(x - ox, y - oy, w, h);
    b.normal.ctx.restore();

    b.rough.ctx.save();
    b.rough.ctx.translate(ox, oy);
    b.rough.ctx.fillStyle = p.r;
    b.rough.ctx.fillRect(x - ox, y - oy, w, h);
    b.rough.ctx.restore();
  }

  function drawDistantConservatory(ctx, cx, baseY, scale, alpha, st, fillCol) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillCol;
    // Central Clocktower spire + side glass wings
    ctx.fillRect(-16, -68, 32, 68);
    ctx.beginPath(); ctx.moveTo(-20, -68); ctx.lineTo(0, -96); ctx.lineTo(20, -68); ctx.closePath(); ctx.fill();
    // Side domes
    ctx.beginPath(); ctx.arc(-44, -22, 26, Math.PI, 0); ctx.lineTo(-16, 0); ctx.lineTo(-70, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(44, -22, 26, Math.PI, 0); ctx.lineTo(70, 0); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
    // Clockface glow when wings restore
    const vit = window.MM.State.getSoilVitality(st);
    ctx.fillStyle = vit > 0 ? 'rgba(255, 224, 130, 0.92)' : 'rgba(180, 200, 195, 0.45)';
    ctx.beginPath(); ctx.arc(0, -48, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTreeShadow(ctx, x, y, shx, shy, radiusX, radiusY, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x + shx, y + shy, radiusX, radiusY, Math.atan2(shy, shx) * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCharacterRich(aCtx, aoCtx, shCtx, x, y, opts, shx, shy) {
    const dir = opts.dir || 'down';
    const frame = opts.frame || 0;
    const moving = !!opts.moving;
    const bob = moving ? Math.sin(frame * 0.45) * 1.8 : Math.sin(performance.now() * 0.003 + (opts.seed || 0)) * 0.7;
    const isSprite = !!opts.isSprite;

    // Ground AO & dynamic sun shadow
    aoCtx.fillStyle = 'rgba(0,0,0,0.42)';
    aoCtx.beginPath(); aoCtx.ellipse(x + 16, y + 29, isSprite ? 9 : 11, 4.5, 0, 0, Math.PI * 2); aoCtx.fill();
    drawTreeShadow(shCtx, x + 16, y + 28, shx * 0.42, shy * 0.34, isSprite ? 8 : 11, 5.5, 0.55);

    const by = y + bob;
    if (isSprite) {
      aCtx.fillStyle = '#2d6e4c';
      aCtx.beginPath(); aCtx.arc(x + 16, by + 16, 8, 0, Math.PI * 2); aCtx.fill();
      aCtx.fillStyle = '#78f5c7';
      aCtx.beginPath(); aCtx.arc(x + 16, by + 13, 6, 0, Math.PI * 2); aCtx.fill();
      aCtx.fillStyle = '#38875b';
      aCtx.beginPath(); aCtx.ellipse(x + 16, by + 7, 10, 4, -0.2, 0, Math.PI * 2); aCtx.fill();
      aCtx.fillStyle = '#10291e';
      aCtx.fillRect(x + 13, by + 12, 2, 2.5);
      aCtx.fillRect(x + 17, by + 12, 2, 2.5);
      return;
    }

    const stepL = moving ? Math.sin(frame * 0.45) * 2.5 : 0;
    // Boots
    aCtx.fillStyle = '#3b281e';
    aCtx.fillRect(x + 10, by + 23 + stepL * 0.4, 5, 5);
    aCtx.fillRect(x + 17, by + 23 - stepL * 0.4, 5, 5);
    // Coat & rounded torso
    aCtx.fillStyle = opts.coat || '#487a57';
    aCtx.beginPath(); aCtx.roundRect(x + 7, by + 13, 18, 12, 4); aCtx.fill();
    aCtx.fillStyle = opts.shirt || '#6ca378';
    aCtx.fillRect(x + 11, by + 15, 10, 8);
    if (opts.apron) { aCtx.fillStyle = '#ede0c7'; aCtx.fillRect(x + 10, by + 17, 12, 8); }
    // Head
    aCtx.fillStyle = opts.skin || '#ecc4a4';
    aCtx.beginPath(); aCtx.arc(x + 16, by + 9, 7.2, 0, Math.PI * 2); aCtx.fill();
    // Hair
    aCtx.fillStyle = opts.hair || '#4a3123';
    aCtx.beginPath(); aCtx.arc(x + 16, by + 6.5, 7.6, Math.PI, 0); aCtx.fill();
    if (dir !== 'up') {
      const ex = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
      aCtx.fillStyle = '#241916';
      aCtx.fillRect(x + 12.5 + ex, by + 9, 2, 2.4);
      aCtx.fillRect(x + 17.5 + ex, by + 9, 2, 2.4);
    }
    if (opts.hat) {
      // Wide woven botanical sunhat
      aCtx.fillStyle = '#c4985a';
      aCtx.beginPath(); aCtx.ellipse(x + 16, by + 3.5, 12, 4, 0, 0, Math.PI * 2); aCtx.fill();
      aCtx.fillStyle = '#d9b574';
      aCtx.beginPath(); aCtx.arc(x + 16, by + 3, 7, Math.PI, 0); aCtx.fill();
      aCtx.fillStyle = '#558758';
      aCtx.fillRect(x + 9.5, by + 2, 13, 1.8);
    }
    if (opts.glasses) {
      aCtx.strokeStyle = '#2e3c45'; aCtx.lineWidth = 1.2;
      aCtx.strokeRect(x + 10.5, by + 8.5, 4.2, 2.8);
      aCtx.strokeRect(x + 17, by + 8.5, 4.2, 2.8);
    }
  }

  function renderBuffers(b, lib, st, map, runtime, stage) {
    const W = b.w, H = b.h;
    const season = window.MM.State.getSeason(st);
    const sTint = SEASON_TINTS[season];
    const align = window.MM.State.getTownAlignment(st);
    const sun = getSunState(st.timeMinutes);
    const timeSec = performance.now() / 1000;
    const showVista = map.id !== 'mine';
    const horizonH = showVista ? (map.id === 'conservatory' ? 92 : 122) : 0;

    // Reset all G-buffers
    b.albedo.ctx.clearRect(0, 0, W, H);
    b.normal.ctx.fillStyle = 'rgb(128,128,255)'; b.normal.ctx.fillRect(0, 0, W, H);
    b.rough.ctx.fillStyle = 'rgb(220,220,220)'; b.rough.ctx.fillRect(0, 0, W, H);
    b.ao.ctx.clearRect(0, 0, W, H);
    b.shadowNear.ctx.clearRect(0, 0, W, H);
    b.shadowFar.ctx.clearRect(0, 0, W, H);
    b.sss.ctx.clearRect(0, 0, W, H);
    b.water.ctx.clearRect(0, 0, W, H);
    b.emissive.ctx.clearRect(0, 0, W, H);
    b.reflect.ctx.clearRect(0, 0, W, H);

    const aCtx = b.albedo.ctx;
    const nCtx = b.normal.ctx;
    const rCtx = b.rough.ctx;
    const aoCtx = b.ao.ctx;
    const snCtx = b.shadowNear.ctx;
    const sfCtx = b.shadowFar.ctx;
    const sssCtx = b.sss.ctx;
    const wCtx = b.water.ctx;
    const eCtx = b.emissive.ctx;
    const refCtx = b.reflect.ctx;

    const pats = b._pats || (b._pats = makePatterns(aCtx, lib.mats));

    // Dynamic camera offset — center maps narrower than viewport (e.g. Conservatory/Mine)!
    const viewH = H - horizonH;
    const mapWpx = map.w * T, mapHpx = map.h * T;
    const camX = mapWpx < W ? Math.floor((mapWpx - W) / 2) : Math.floor(Math.max(0, Math.min(mapWpx - W, runtime.camX)));
    const camY = mapHpx < viewH ? Math.floor((mapHpx - viewH) / 2) : Math.floor(Math.max(0, Math.min(mapHpx - viewH, runtime.camY)));
    const shx = -sun.sx * 46;
    const shy = Math.max(8, 28 - sun.elev * 14);

    // Fill outer background margin for narrow interior maps (Conservatory/Mine)
    if (map.id === 'conservatory') {
      aCtx.fillStyle = '#1f2c2a';
      aCtx.fillRect(0, horizonH, W, H - horizonH);
    } else if (map.id === 'mine') {
      aCtx.fillStyle = '#1a1514';
      aCtx.fillRect(0, 0, W, H);
    }

    // ------------------------------------------------------------------
    // 1. VALLEY HILLS HORIZON (Ridged Noise + Distant Conservatory Vista)
    // ------------------------------------------------------------------
    if (showVista) {
      // Leave top sky transparent when stage >= 5 so real HDRI Sky shader shines behind!
      if (stage < 5) {
        const sg = aCtx.createLinearGradient(0, 0, 0, horizonH + 20);
        sg.addColorStop(0, '#6ba3c7');
        sg.addColorStop(1, '#dcebd8');
        aCtx.fillStyle = sg;
        aCtx.fillRect(0, 0, W, horizonH + 20);
      }

      // Far ridged hills with subtle parallax
      const farX = -(camX * 0.12) % W;
      aCtx.drawImage(lib.hillsFar, farX, horizonH - 110, W, 130);
      aCtx.drawImage(lib.hillsFar, farX + W, horizonH - 110, W, 130);
      // Distant Clocktower Conservatory on ridge when on farm/town/ridge
      if (map.id !== 'conservatory') {
        drawDistantConservatory(aCtx, W * 0.52 - camX * 0.08, horizonH - 12, 0.92, 0.85, st, '#3d5e58');
        drawDistantConservatory(refCtx, W * 0.52 - camX * 0.08, 128, 1.05, 0.72, st, '#36524e');
      }
      // Near ridged hills
      const nearX = -(camX * 0.25) % W;
      aCtx.drawImage(lib.hillsNear, nearX, horizonH - 84, W, 102);
      aCtx.drawImage(lib.hillsNear, nearX + W, horizonH - 84, W, 102);

      // Copy hills into Planar Reflection buffer (upside down silhouette for pond/stream!)
      refCtx.drawImage(lib.hillsFar, farX, 60, W, 110);
      refCtx.drawImage(lib.hillsNear, nearX, 82, W, 92);

      // Soft horizon moss mist tint
      const hg = aCtx.createLinearGradient(0, horizonH - 18, 0, horizonH + 24);
      hg.addColorStop(0, 'rgba(220, 238, 224, 0.22)');
      hg.addColorStop(1, 'rgba(220, 238, 224, 0)');
      aCtx.fillStyle = hg;
      aCtx.fillRect(0, horizonH - 18, W, 42);

      // Make sure grass normals/roughness don't get stuck blank behind distant ridge alpha
      nCtx.fillStyle = 'rgb(128,128,255)'; nCtx.fillRect(0, 0, W, horizonH);
    }

    // ------------------------------------------------------------------
    // 2. WORLD SPACE TERRAIN (Procedural Materials + Normals + Roughness)
    // ------------------------------------------------------------------
    aCtx.save(); nCtx.save(); rCtx.save(); aoCtx.save(); snCtx.save(); sfCtx.save(); sssCtx.save(); wCtx.save(); eCtx.save();
    [aCtx, nCtx, rCtx, aoCtx, snCtx, sfCtx, sssCtx, wCtx, eCtx].forEach(c => c.translate(-camX, -camY + horizonH));

    // Base meadow / cave floor / conservatory mossy limestone floor
    const baseMat = map.id === 'mine' ? 'cliff' : (map.id === 'conservatory' ? 'cobble' : 'grass');
    const seasonGrassTint = season === 'autumn' ? 'rgba(195,120,40,0.28)'
      : season === 'winter' ? 'rgba(190,220,240,0.42)'
      : season === 'summer' ? 'rgba(220,210,70,0.10)' : null;
    drawClippedMat(b, pats, baseMat, 0, 0, map.w * T, map.h * T, 0, 0, map.id === 'conservatory' ? 'rgba(150, 196, 184, 0.25)' : (baseMat === 'grass' ? seasonGrassTint : null));

    // Per-tile terrain overlays
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        const type = map.grid[y][x];
        const px = x * T, py = y * T;
        if (type === 'path') {
          drawClippedMat(b, pats, 'path', px, py, T, T);
        } else if (type === 'soil_area') {
          // Gentle warm meadow warmth (subtle so no sharp rectangle seam shows!)
          aCtx.fillStyle = 'rgba(116, 86, 44, 0.06)';
          aCtx.fillRect(px, py, T, T);
        } else if (type === 'stone_floor') {
          const mat = align === 'progress' ? 'brick' : 'cobble';
          drawClippedMat(b, pats, mat, px, py, T, T);
        } else if (type === 'wood_floor') {
          drawClippedMat(b, pats, 'wood', px, py, T, T);
          aoCtx.fillStyle = 'rgba(0,0,0,0.28)';
          aoCtx.fillRect(px, py + T - 3, T, 4);
        } else if (type === 'vineyard') {
          drawClippedMat(b, pats, 'tilled', px, py, T, T);
          if (x % 2 === 0) {
            drawClippedMat(b, pats, 'bark', px + 13, py + 2, 6, 28);
            aCtx.fillStyle = '#3d7a3c';
            aCtx.beginPath(); aCtx.arc(px + 16, py + 12, 10, 0, Math.PI * 2); aCtx.fill();
            sssCtx.fillStyle = 'rgba(120,210,90,0.55)';
            sssCtx.beginPath(); sssCtx.arc(px + 16, py + 12, 10, 0, Math.PI * 2); sssCtx.fill();
            if (season === 'autumn' || season === 'summer') {
              aCtx.fillStyle = '#7d3c85';
              aCtx.beginPath(); aCtx.arc(px + 13, py + 16, 3.5, 0, Math.PI * 2); aCtx.fill();
            }
          }
        } else if (type === 'rail') {
          drawClippedMat(b, pats, 'cliff', px, py, T, T);
          const rep = st.wings.autumn.restored;
          drawClippedMat(b, pats, 'wood', px + 6, py + 4, 6, T - 8);
          drawClippedMat(b, pats, 'wood', px + 20, py + 4, 6, T - 8);
          aCtx.fillStyle = rep ? '#e0b458' : '#70635a';
          aCtx.fillRect(px, py + 8, T, 3.5);
          aCtx.fillRect(px, py + 21, T, 3.5);
          rCtx.fillStyle = rep ? 'rgb(50,50,50)' : 'rgb(190,190,190)';
          rCtx.fillRect(px, py + 8, T, 3.5);
          rCtx.fillRect(px, py + 21, T, 3.5);
        } else if (type === 'water') {
          // Soft mossy bank underneath water edges
          drawClippedMat(b, pats, 'moss', px, py, T, T);
          // Mark water mask (R=water surface, G=depth, B=foam/edge)
          const edge = (
            (map.grid[y - 1] && map.grid[y - 1][x] !== 'water') ||
            (map.grid[y + 1] && map.grid[y + 1][x] !== 'water') ||
            (map.grid[y][x - 1] !== 'water') ||
            (map.grid[y][x + 1] !== 'water')
          );
          wCtx.fillStyle = edge ? 'rgb(255,140,220)' : 'rgb(255,255,40)';
          wCtx.fillRect(px, py, T, T);
          aCtx.fillStyle = edge ? 'rgba(52, 118, 128, 0.85)' : 'rgba(34, 86, 108, 0.92)';
          aCtx.fillRect(px, py, T, T);
          rCtx.fillStyle = 'rgb(16,16,16)'; // mirror-like roughness for water!
          rCtx.fillRect(px, py, T, T);
          if (edge) {
            aoCtx.fillStyle = 'rgba(0,0,0,0.28)';
            aoCtx.fillRect(px, py, T, T);
            sssCtx.fillStyle = 'rgba(95, 225, 210, 0.45)';
            sssCtx.fillRect(px, py, T, T);
          }
        } else if (type === 'cave_wall') {
          drawClippedMat(b, pats, 'cliff', px, py, T, T);
          aoCtx.fillStyle = 'rgba(0,0,0,0.38)';
          aoCtx.fillRect(px, py + T - 4, T, 8);
        } else if (type === 'wall') {
          if (map.id === 'conservatory') {
            drawClippedMat(b, pats, 'glass', px, py, T, T);
            aoCtx.fillStyle = 'rgba(0,0,0,0.28)';
            aoCtx.fillRect(px, py + T - 5, T, 10);
            // Cast arched shadow across conservatory floor!
            sfCtx.fillStyle = 'rgba(0,0,0,0.38)';
            sfCtx.fillRect(px + shx * 0.4, py + shy * 0.6, T * 0.85, T * 1.15);
          } else {
            drawClippedMat(b, pats, 'moss', px, py, T, T);
            aoCtx.fillStyle = 'rgba(0,0,0,0.3)';
            aoCtx.fillRect(px, py, T, T);
          }
        }
      }
    }

    // Rain puddles (glossy water masks that reflect sky & ripples!)
    if (map.puddles && (st.weather === 'rain' || st.weather === 'storm' || st.timeMinutes < 560)) {
      for (const pd of map.puddles) {
        const px = pd.x * T, py = pd.y * T;
        wCtx.fillStyle = 'rgb(220,90,150)';
        wCtx.beginPath(); wCtx.ellipse(px, py, pd.rx, pd.ry, 0.1, 0, Math.PI * 2); wCtx.fill();
        rCtx.fillStyle = 'rgb(20,20,20)';
        rCtx.beginPath(); rCtx.ellipse(px, py, pd.rx, pd.ry, 0.1, 0, Math.PI * 2); rCtx.fill();
      }
    }

    // Bank stones around pond (with AO!)
    if (map.id === 'farm') {
      const bankStones = [[19.9,12.8,7],[20.3,16.7,9],[26.7,12.9,8],[26.8,16.2,7],[21.8,11.8,6],[24.4,11.9,6]];
      for (const [bx, by, br] of bankStones) {
        const px = bx * T, py = by * T;
        aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
        aoCtx.beginPath(); aoCtx.ellipse(px, py + br * 0.6, br * 1.25, br * 0.7, 0, 0, Math.PI * 2); aoCtx.fill();
        drawClippedMat(b, pats, 'cliff', px - br, py - br * 0.7, br * 2, br * 1.5);
      }

      // Sculpted Rounded Mossy Cave Arch Mound on left edge (layered cliff boulders + vines + inner amber glow!)
      aCtx.save();
      aCtx.beginPath();
      aCtx.ellipse(2.5 * T, 12.6 * T, 1.95 * T, 1.75 * T, 0, Math.PI * 0.92, Math.PI * 2.08);
      aCtx.lineTo(4.2 * T, 14.0 * T);
      aCtx.lineTo(0.8 * T, 14.0 * T);
      aCtx.closePath();
      aCtx.clip();
        drawClippedMat(b, pats, 'cliff', 0.5 * T, 10.6 * T, 4.0 * T, 3.6 * T);
        drawClippedMat(b, pats, 'moss', 0.5 * T, 10.5 * T, 4.0 * T, 1.35 * T);
      aCtx.restore();
      // Mossy stone arch frame
      aCtx.fillStyle = '#524b47';
      aCtx.beginPath(); aCtx.arc(2.5 * T, 13.7 * T, 28, Math.PI, 0); aCtx.fill();
      // Dark interior cave opening with subtle warm amber lantern glow
      aCtx.fillStyle = '#14100f';
      aCtx.beginPath(); aCtx.arc(2.5 * T, 13.75 * T, 20, Math.PI, 0); aCtx.fill();
      const cg = aCtx.createRadialGradient(2.5 * T, 13.5 * T, 2, 2.5 * T, 13.5 * T, 22);
      cg.addColorStop(0, 'rgba(255, 178, 72, 0.35)');
      cg.addColorStop(1, 'rgba(20, 14, 12, 0)');
      aCtx.fillStyle = cg;
      aCtx.beginPath(); aCtx.arc(2.5 * T, 13.75 * T, 20, Math.PI, 0); aCtx.fill();
      eCtx.fillStyle = 'rgba(255, 176, 84, 0.35)';
      eCtx.beginPath(); eCtx.arc(2.5 * T, 13.6 * T, 20, Math.PI, 0); eCtx.fill();
      // Hanging moss vines
      aCtx.fillStyle = '#3f7840';
      for (const vx of [1.8, 2.2, 2.85, 3.1]) {
        aCtx.fillRect(vx * T, 12.1 * T, 4, 18);
      }
      aoCtx.fillStyle = 'rgba(0,0,0,0.48)';
      aoCtx.beginPath(); aoCtx.ellipse(2.5 * T, 13.95 * T, 58, 12, 0, 0, Math.PI * 2); aoCtx.fill();
      sfCtx.fillStyle = 'rgba(0,0,0,0.42)';
      sfCtx.beginPath(); sfCtx.ellipse(2.5 * T + shx * 0.4, 13.9 * T + shy * 0.3, 62, 24, 0, 0, Math.PI * 2); sfCtx.fill();
    }

    // ------------------------------------------------------------------
    // 3. FARM TILES (Tilled / Wet Normal+Roughness, Crops, Debris, Fences)
    // ------------------------------------------------------------------
    if (map.id === 'farm') {
      for (const [key, td] of Object.entries(st.farmTiles)) {
        const [tx, ty] = key.split(',').map(Number);
        const px = tx * T, py = ty * T;
        if (td.tilled) {
          drawClippedMat(b, pats, td.watered ? 'wet' : 'tilled', px + 2, py + 2, T - 4, T - 4);
          aoCtx.fillStyle = 'rgba(0,0,0,0.22)';
          aoCtx.strokeStyle = 'rgba(0,0,0,0.26)';
          aoCtx.lineWidth = 3;
          aoCtx.strokeRect(px + 2, py + 2, T - 4, T - 4);
        }
        if (td.debris === 'stone') {
          aoCtx.fillStyle = 'rgba(0,0,0,0.42)';
          aoCtx.beginPath(); aoCtx.ellipse(px + 16, py + 24, 12, 6, 0, 0, Math.PI * 2); aoCtx.fill();
          snCtx.fillStyle = 'rgba(0,0,0,0.4)';
          snCtx.beginPath(); snCtx.ellipse(px + 16 + shx * 0.25, py + 24 + shy * 0.18, 11, 5, 0, 0, Math.PI * 2); snCtx.fill();
          aCtx.save(); aCtx.beginPath(); aCtx.roundRect(px + 6, py + 11, 20, 15, 6); aCtx.clip();
          drawClippedMat(b, pats, 'cliff', px + 6, py + 11, 20, 15);
          aCtx.restore();
        } else if (td.debris === 'twig') {
          drawTreeShadow(snCtx, px + 16, py + 22, shx * 0.2, shy * 0.15, 10, 4, 0.35);
          drawClippedMat(b, pats, 'bark', px + 6, py + 17, 20, 5);
          drawClippedMat(b, pats, 'bark', px + 14, py + 11, 5, 10);
        } else if (td.debris === 'weed') {
          aoCtx.fillStyle = 'rgba(0,0,0,0.32)';
          aoCtx.beginPath(); aoCtx.ellipse(px + 16, py + 24, 9, 4, 0, 0, Math.PI * 2); aoCtx.fill();
          aCtx.fillStyle = '#3f8a42';
          for (let i = -1; i <= 1; i++) {
            aCtx.beginPath(); aCtx.ellipse(px + 16 + i * 5, py + 16, 3.5, 9, i * 0.35, 0, Math.PI * 2); aCtx.fill();
            sssCtx.fillStyle = 'rgba(130,220,90,0.55)';
            sssCtx.beginPath(); sssCtx.ellipse(px + 16 + i * 5, py + 16, 3.5, 9, i * 0.35, 0, Math.PI * 2); sssCtx.fill();
          }
        } else if (td.debris === 'deep_root') {
          aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
          aoCtx.beginPath(); aoCtx.ellipse(px + 16, py + 25, 13, 6, 0, 0, Math.PI * 2); aoCtx.fill();
          drawClippedMat(b, pats, 'bark', px + 6, py + 11, 20, 15);
          aCtx.fillStyle = '#ffb838';
          aCtx.beginPath(); aCtx.arc(px + 16, py + 18, 5.5, 0, Math.PI * 2); aCtx.fill();
          eCtx.fillStyle = 'rgba(255, 195, 70, 0.85)';
          eCtx.beginPath(); eCtx.arc(px + 16, py + 18, 12, 0, Math.PI * 2); eCtx.fill();
        }
        if (td.crop) {
          const def = window.MM.CROPS[td.crop.id];
          if (def) {
            const pct = td.crop.growth / def.days;
            const sway = Math.sin(timeSec * 2.5 + tx * 0.8 + ty * 0.4) * 1.6;
            aoCtx.fillStyle = 'rgba(0,0,0,0.34)';
            aoCtx.beginPath(); aoCtx.ellipse(px + 16, py + 24, 9 + pct * 3, 4.5, 0, 0, Math.PI * 2); aoCtx.fill();
            drawTreeShadow(snCtx, px + 16, py + 24, shx * 0.25, shy * 0.18, 8 + pct * 4, 4, 0.38);

            // Layered leaf blades + crop blossom
            const rad = 4 + pct * 6.5;
            aCtx.fillStyle = def.leaf;
            for (let i = 0; i < 3; i++) {
              const ang = -0.6 + i * 0.6;
              aCtx.beginPath();
              aCtx.ellipse(px + 16 + sway + (i - 1) * 4, py + 20 - pct * 5, rad * 0.7, rad, ang, 0, Math.PI * 2);
              aCtx.fill();
              // Subsurface scattering mask on leaves & flower petals!
              sssCtx.fillStyle = 'rgba(135, 225, 95, 0.72)';
              sssCtx.beginPath();
              sssCtx.ellipse(px + 16 + sway + (i - 1) * 4, py + 20 - pct * 5, rad * 0.7, rad, ang, 0, Math.PI * 2);
              sssCtx.fill();
            }
            if (pct >= 0.95) {
              aCtx.fillStyle = def.color;
              aCtx.beginPath(); aCtx.arc(px + 16 + sway, py + 12, 6.5, 0, Math.PI * 2); aCtx.fill();
              aCtx.fillStyle = 'rgba(255,255,240,0.6)';
              aCtx.beginPath(); aCtx.arc(px + 14 + sway, py + 10, 2, 0, Math.PI * 2); aCtx.fill();
              if (def.glow || window.MM.State.getSoilVitality(st) >= 4) {
                eCtx.fillStyle = 'rgba(255, 225, 130, 0.75)';
                eCtx.beginPath(); eCtx.arc(px + 16 + sway, py + 12, 13, 0, Math.PI * 2); eCtx.fill();
              }
            }
          }
        }
      }

      // Softly round off the top-most stream mouth into the meadow hills
      const msd = aCtx.createLinearGradient(0, 1 * T, 0, 2.5 * T);
      msd.addColorStop(0, 'rgba(205, 226, 210, 0.35)');
      msd.addColorStop(1, 'rgba(205, 226, 210, 0)');
      aCtx.fillStyle = msd;
      aCtx.fillRect(22 * T, 1 * T, 2 * T, 1.5 * T);
      // Rounded mossy pond bank lip + reeds + lily pads
      aCtx.strokeStyle = 'rgba(66, 104, 58, 0.85)';
      aCtx.lineWidth = 6;
      aCtx.beginPath(); aCtx.roundRect(20 * T + 4, 12 * T + 4, 7 * T - 8, 5 * T - 8, 28); aCtx.stroke();
      wCtx.save();
      wCtx.clearRect(20 * T, 12 * T, 7 * T, 5 * T);
      wCtx.fillStyle = 'rgb(255,255,40)';
      wCtx.beginPath(); wCtx.roundRect(20 * T + 6, 12 * T + 6, 7 * T - 12, 5 * T - 12, 26); wCtx.fill();
      wCtx.strokeStyle = 'rgb(255,140,210)'; wCtx.lineWidth = 8;
      wCtx.beginPath(); wCtx.roundRect(20 * T + 9, 12 * T + 9, 7 * T - 18, 5 * T - 18, 24); wCtx.stroke();
      wCtx.restore();
      // Lily pads & reeds
      for (const [lx, ly, lr] of [[24.8,14.8,8],[25.3,15.3,6],[22.3,15.8,7],[25.6,13.6,7]]) {
        aCtx.fillStyle = '#3f8a48';
        aCtx.beginPath(); aCtx.arc(lx * T, ly * T, lr, 0.3, Math.PI * 2 - 0.3); aCtx.lineTo(lx * T, ly * T); aCtx.closePath(); aCtx.fill();
        sssCtx.fillStyle = 'rgba(130, 225, 100, 0.75)';
        sssCtx.beginPath(); sssCtx.arc(lx * T, ly * T, lr, 0, Math.PI * 2); sssCtx.fill();
      }
      // Fences with auto-tiled horizontal / vertical connectors + base AO & soft cast shadows
      if (map.fences) {
        const fset = new Set(map.fences.map(([x, y]) => `${x},${y}`));
        for (const [fx, fy] of map.fences) {
          const px = fx * T, py = fy * T;
          aoCtx.fillStyle = 'rgba(0,0,0,0.34)';
          aoCtx.fillRect(px + 6, py + 22, 20, 8);
          drawTreeShadow(snCtx, px + 16, py + 24, shx * 0.32, shy * 0.22, 13, 5, 0.42);
          drawClippedMat(b, pats, 'wood', px + 12, py + 6, 8, 22);
          if (fset.has(`${fx - 1},${fy}`)) drawClippedMat(b, pats, 'wood', px, py + 11, 14, 4);
          if (fset.has(`${fx + 1},${fy}`)) drawClippedMat(b, pats, 'wood', px + 18, py + 11, 14, 4);
          if (fset.has(`${fx - 1},${fy}`) || fset.has(`${fx + 1},${fy}`)) drawClippedMat(b, pats, 'wood', px, py + 18, T, 3.5);
          if (fset.has(`${fx},${fy - 1}`)) drawClippedMat(b, pats, 'wood', px + 14, py, 4, 8);
          if (fset.has(`${fx},${fy + 1}`)) drawClippedMat(b, pats, 'wood', px + 14, py + 24, 4, 8);
          nCtx.fillStyle = 'rgb(128,128,255)'; nCtx.fillRect(px + 11, py + 5, 10, 22);
        }
      }

      // Placed farm machines
      for (const m of st.machines) {
        const mx = m.x * T, my = m.y * T;
        aoCtx.fillStyle = 'rgba(0,0,0,0.4)';
        aoCtx.beginPath(); aoCtx.ellipse(mx + 16, my + 26, 12, 5, 0, 0, Math.PI * 2); aoCtx.fill();
        if (m.type === 'sun_lamp') {
          drawClippedMat(b, pats, 'bark', mx + 13, my + 12, 6, 16);
          aCtx.fillStyle = '#ffe994';
          aCtx.beginPath(); aCtx.arc(mx + 16, my + 9, 7, 0, Math.PI * 2); aCtx.fill();
          eCtx.fillStyle = 'rgba(255, 224, 120, 0.95)';
          eCtx.beginPath(); eCtx.arc(mx + 16, my + 9, 26, 0, Math.PI * 2); eCtx.fill();
        } else if (m.type === 'aging_barrel') {
          drawClippedMat(b, pats, 'wood', mx + 5, my + 4, 22, 24);
          aCtx.fillStyle = '#3b2b20';
          aCtx.fillRect(mx + 4, my + 10, 24, 3);
          aCtx.fillRect(mx + 4, my + 20, 24, 3);
        } else {
          aCtx.fillStyle = m.type === 'adv_sprinkler' ? '#e0b051' : '#5e9182';
          aCtx.beginPath(); aCtx.arc(mx + 16, my + 16, 9, 0, Math.PI * 2); aCtx.fill();
          rCtx.fillStyle = 'rgb(40,40,40)';
          rCtx.beginPath(); rCtx.arc(mx + 16, my + 16, 9, 0, Math.PI * 2); rCtx.fill();
        }
      }
    }

    // ------------------------------------------------------------------
    // 4. OBJECTS, BUILDINGS, DOCK, CONSERVATORY ARCHES & TREES
    // ------------------------------------------------------------------
    for (const obj of map.objects) {
      const px = obj.x * T, py = obj.y * T;
      const pw = (obj.w || 1) * T, ph = (obj.h || 1) * T;
      // Wooden dock over pond edge — erase water mask under dock planks so no ripples leak onto wood!
      if (obj.kind === 'dock') {
        wCtx.clearRect(px, py + 2, pw, ph - 4);
        aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
        aoCtx.fillRect(px - 4, py + 4, pw + 8, ph + 4);
        drawClippedMat(b, pats, 'wood', px, py + 2, pw, ph - 4);
        drawClippedMat(b, pats, 'bark', px + 4, py + 2, 6, ph + 8);
        drawClippedMat(b, pats, 'bark', px + pw - 10, py + 2, 6, ph + 8);
      } else if (obj.type === 'building') {
        // Wall base AO + wide soft building shadow
        aoCtx.fillStyle = 'rgba(0,0,0,0.48)';
        aoCtx.fillRect(px - 4, py + ph - 6, pw + 8, 18);
        sfCtx.fillStyle = 'rgba(0,0,0,0.45)';
        sfCtx.beginPath();
        sfCtx.moveTo(px + 8, py + ph);
        sfCtx.lineTo(px + pw, py + ph);
        sfCtx.lineTo(px + pw + shx * 0.9, py + ph + shy * 0.95);
        sfCtx.lineTo(px + shx * 0.9, py + ph + shy * 0.95);
        sfCtx.closePath(); sfCtx.fill();

        // Plaster / Brick walls
        const wallMat = (obj.kind !== 'cottage' && align === 'progress') ? 'brick' : 'plaster';
        drawClippedMat(b, pats, wallMat, px + 4, py + 42, pw - 8, ph - 42);
        // Stone chimney with subtle smoke puff
        drawClippedMat(b, pats, 'cliff', px + pw - 36, py - 10, 18, 26);
        // Timber framing
        drawClippedMat(b, pats, 'wood', px + 4, py + 42, 9, ph - 42);
        drawClippedMat(b, pats, 'wood', px + pw - 13, py + 42, 9, ph - 42);
        drawClippedMat(b, pats, 'wood', px + 4, py + 60, pw - 8, 5);
        // Glazed tile roof with moss!
        drawClippedMat(b, pats, 'roof', px - 6, py + 4, pw + 12, 46);
        // Neutral soft top ridge trim
        aCtx.fillStyle = '#473026'; aCtx.fillRect(px - 8, py + 2, pw + 16, 6);
        // Glowing warm windows with wooden shutters & mullions (emissive bloom at dusk/night!)
        const winGlow = Math.max(0.18, (st.timeMinutes - 880) / 360);
        const w1x = px + 22, w2x = px + pw - 46;
        [w1x, w2x].forEach(wx => {
          aCtx.fillStyle = '#5c3f2b'; aCtx.fillRect(wx - 4, py + 64, 32, 28);
          aCtx.fillStyle = obj.kind === 'herbarium' ? '#8ed4db' : '#f2c361';
          aCtx.fillRect(wx, py + 66, 24, 24);
          aCtx.strokeStyle = '#5c3f2b'; aCtx.lineWidth = 2;
          aCtx.beginPath(); aCtx.moveTo(wx + 12, py + 66); aCtx.lineTo(wx + 12, py + 90);
          aCtx.moveTo(wx, py + 78); aCtx.lineTo(wx + 24, py + 78); aCtx.stroke();
          nCtx.fillStyle = 'rgb(128,128,255)'; nCtx.fillRect(wx, py + 66, 24, 24);
          rCtx.fillStyle = 'rgb(22,22,22)'; rCtx.fillRect(wx, py + 66, 24, 24);
          eCtx.fillStyle = obj.kind === 'herbarium'
            ? `rgba(140, 235, 245, ${0.42 * winGlow})`
            : `rgba(255, 195, 85, ${Math.min(0.95, 0.25 + winGlow)})`;
          eCtx.fillRect(wx - 8, py + 58, 40, 40);
        });
        // Arched wooden door
        drawClippedMat(b, pats, 'wood', px + pw / 2 - 14, py + 74, 28, 52);
        aCtx.fillStyle = '#e0b458';
        aCtx.beginPath(); aCtx.arc(px + pw / 2 + 8, py + 100, 2.5, 0, Math.PI * 2); aCtx.fill();

        // Mirror cottage/buildings in Planar Reflection buffer
        refCtx.fillStyle = '#4f3a30';
        refCtx.fillRect(px - camX, 46, pw, 62);
      } else if (obj.kind === 'shipping_bin') {
        aoCtx.fillStyle = 'rgba(0,0,0,0.4)'; aoCtx.fillRect(px, py + 24, 32, 8);
        drawClippedMat(b, pats, 'wood', px + 2, py + 6, 28, 24);
        aCtx.fillStyle = '#e0b458'; aCtx.fillRect(px + 12, py + 15, 8, 5);
      } else if (obj.kind === 'craft_bench') {
        aoCtx.fillStyle = 'rgba(0,0,0,0.4)'; aoCtx.fillRect(px, py + 24, 32, 8);
        drawClippedMat(b, pats, 'wood', px + 2, py + 10, 28, 18);
        aCtx.fillStyle = st.wings.spring.restored ? '#80f0a8' : '#b8b0a5';
        aCtx.fillRect(px + 8, py + 5, 16, 7);
      } else if (obj.kind === 'bulletin') {
        aoCtx.fillStyle = 'rgba(0,0,0,0.38)'; aoCtx.fillRect(px + 2, py + 24, 28, 8);
        drawClippedMat(b, pats, 'wood', px + 3, py + 4, 26, 20);
        drawClippedMat(b, pats, 'plaster', px + 6, py + 7, 20, 14);
      } else if (obj.kind === 'monument') {
        aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
        aoCtx.beginPath(); aoCtx.ellipse(px + 16, py + 24, 24, 14, 0, 0, Math.PI * 2); aoCtx.fill();
        drawClippedMat(b, pats, align === 'progress' ? 'brick' : 'cobble', px - 8, py - 4, 48, 36);
        wCtx.fillStyle = 'rgb(255,200,140)'; wCtx.fillRect(px, py + 3, 32, 22);
        aCtx.fillStyle = '#4794ab'; aCtx.fillRect(px, py + 3, 32, 22);
      } else if (obj.kind === 'sundial') {
        const vit = window.MM.State.getSoilVitality(st);
        aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
        aoCtx.beginPath(); aoCtx.ellipse(px + 32, py + 54, 48, 18, 0, 0, Math.PI * 2); aoCtx.fill();
        // Ornate brass clock dial plinth
        drawClippedMat(b, pats, 'cobble', px + 2, py + 22, 60, 34);
        aCtx.strokeStyle = '#e0b458'; aCtx.lineWidth = 4;
        aCtx.beginPath(); aCtx.arc(px + 32, py + 38, 22, 0, Math.PI * 2); aCtx.stroke();
        aCtx.fillStyle = '#2d3b38';
        aCtx.beginPath(); aCtx.arc(px + 32, py + 38, 19, 0, Math.PI * 2); aCtx.fill();
        const ang = timeSec * (0.4 + vit * 0.35);
        aCtx.strokeStyle = '#ffe285'; aCtx.lineWidth = 3;
        aCtx.beginPath(); aCtx.moveTo(px + 32, py + 38); aCtx.lineTo(px + 32 + Math.cos(ang) * 14, py + 38 + Math.sin(ang) * 14); aCtx.stroke();
        // Living mechanical tree trunk & layered glowing canopy
        drawClippedMat(b, pats, 'bark', px + 22, py - 24, 20, 48);
        aCtx.fillStyle = vit >= 4 ? '#56c79c' : vit >= 2 ? '#59a658' : '#4e6e50';
        aCtx.beginPath(); aCtx.ellipse(px + 32, py - 34, 44, 26, 0, 0, Math.PI * 2); aCtx.fill();
        aCtx.fillStyle = vit >= 4 ? '#98ffda' : vit >= 2 ? '#8ed973' : '#739475';
        aCtx.beginPath(); aCtx.ellipse(px + 26, py - 42, 28, 16, 0, 0, Math.PI * 2); aCtx.fill();
        const sgr = sssCtx.createRadialGradient(px + 32, py - 34, 4, px + 32, py - 34, 46);
        sgr.addColorStop(0, 'rgba(145, 245, 165, 0.75)');
        sgr.addColorStop(1, 'rgba(145, 245, 165, 0)');
        sssCtx.fillStyle = sgr;
        sssCtx.beginPath(); sssCtx.arc(px + 32, py - 34, 46, 0, Math.PI * 2); sssCtx.fill();
        const egr = eCtx.createRadialGradient(px + 32, py + 8, 4, px + 32, py + 8, 52);
        egr.addColorStop(0, `rgba(255, 224, 128, ${0.28 + vit * 0.1})`);
        egr.addColorStop(1, 'rgba(255, 224, 128, 0)');
        eCtx.fillStyle = egr;
        eCtx.beginPath(); eCtx.arc(px + 32, py + 8, 52, 0, Math.PI * 2); eCtx.fill();
      } else if (obj.kind === 'wing') {
        const def = window.MM.CONSERVATORY_WINGS.find(w => w.id === obj.wingId);
        const done = st.wings[obj.wingId].restored;
        drawClippedMat(b, pats, 'cobble', px, py + 2, 32, 30);
        aCtx.fillStyle = done ? def.color : '#8a8278';
        aCtx.beginPath(); aCtx.arc(px + 16, py + 14, 10, 0, Math.PI * 2); aCtx.fill();
        if (done) {
          const wg = eCtx.createRadialGradient(px + 16, py + 14, 2, px + 16, py + 14, 26);
          wg.addColorStop(0, 'rgba(255, 232, 150, 0.55)');
          wg.addColorStop(1, 'rgba(255, 232, 150, 0)');
          eCtx.fillStyle = wg;
          eCtx.beginPath(); eCtx.arc(px + 16, py + 14, 26, 0, Math.PI * 2); eCtx.fill();
        }
      } else if (obj.kind === 'forest_well') {
        drawClippedMat(b, pats, 'cobble', px + 2, py + 6, 28, 24);
        wCtx.fillStyle = 'rgb(255,200,150)'; wCtx.fillRect(px + 6, py + 10, 20, 12);
        eCtx.fillStyle = 'rgba(120, 245, 199, 0.72)';
        eCtx.beginPath(); eCtx.arc(px + 16, py + 12, 26, 0, Math.PI * 2); eCtx.fill();
      } else if (obj.kind === 'rail_market') {
        drawClippedMat(b, pats, st.wings.autumn.restored ? 'brick' : 'wood', px - 6, py + 2, 44, 24);
        aCtx.fillStyle = st.wings.autumn.restored ? '#e0b458' : '#70685f';
        aCtx.fillRect(px - 8, py - 6, 48, 12);
      } else if (obj.kind === 'sign') {
        drawClippedMat(b, pats, 'wood', px + 6, py + 6, 20, 12);
        drawClippedMat(b, pats, 'bark', px + 14, py + 16, 4, 14);
      } else if (obj.kind === 'mine_up' || obj.kind === 'mine_down') {
        aCtx.fillStyle = obj.kind === 'mine_up' ? '#8c6943' : '#1b1514';
        aCtx.fillRect(px + 6, py + 4, 20, 24);
        drawClippedMat(b, pats, 'wood', px + 8, py + 6, 3, 20);
        drawClippedMat(b, pats, 'wood', px + 21, py + 6, 3, 20);
      }
    }

    // Mine nodes & slimes
    if (map.id === 'mine') {
      for (const n of map.nodes) {
        const nx = n.x * T, ny = n.y * T;
        aoCtx.fillStyle = 'rgba(0,0,0,0.45)';
        aoCtx.beginPath(); aoCtx.ellipse(nx + 16, ny + 25, 12, 6, 0, 0, Math.PI * 2); aoCtx.fill();
        aCtx.save(); aCtx.beginPath(); aCtx.roundRect(nx + 6, ny + 10, 20, 16, 5); aCtx.clip();
        drawClippedMat(b, pats, 'cliff', nx + 6, ny + 10, 20, 16);
        aCtx.restore();
        if (n.type === 'amber_node') {
          aCtx.fillStyle = '#ffbe38'; aCtx.beginPath(); aCtx.arc(nx + 16, ny + 16, 7, 0, Math.PI * 2); aCtx.fill();
          eCtx.fillStyle = 'rgba(255, 195, 70, 0.9)'; eCtx.beginPath(); eCtx.arc(nx + 16, ny + 16, 20, 0, Math.PI * 2); eCtx.fill();
        } else if (n.type === 'crystal_vein') {
          aCtx.fillStyle = '#92ebff'; aCtx.fillRect(nx + 12, ny + 5, 8, 15);
          eCtx.fillStyle = 'rgba(130, 232, 255, 0.8)'; eCtx.beginPath(); eCtx.arc(nx + 16, ny + 14, 18, 0, Math.PI * 2); eCtx.fill();
        } else if (n.type === 'copper_vein') {
          aCtx.fillStyle = '#e07d42'; aCtx.fillRect(nx + 10, ny + 13, 10, 7);
        } else if (n.type === 'silver_vein') {
          aCtx.fillStyle = '#dce8f2'; aCtx.fillRect(nx + 10, ny + 13, 10, 7);
        }
      }
      for (const sl of map.slimes) {
        const hop = Math.abs(Math.sin(timeSec * 5 + sl.x)) * 5;
        aCtx.fillStyle = sl.hitTimer > 0 ? '#ffffff' : '#e0a238';
        aCtx.beginPath(); aCtx.ellipse(sl.x + 16, sl.y + 20 - hop, 10, 8, 0, 0, Math.PI * 2); aCtx.fill();
        eCtx.fillStyle = 'rgba(240, 170, 50, 0.45)';
        eCtx.beginPath(); eCtx.arc(sl.x + 16, sl.y + 18 - hop, 14, 0, Math.PI * 2); eCtx.fill();
      }
    }

    // Actors (NPCs + Player) sorted by Y
    const actors = [];
    for (const npc of Object.values(window.MM.NPCS)) {
      if (npc.map !== map.id) continue;
      actors.push({
        y: npc.y * T,
        draw: () => drawCharacterRich(aCtx, aoCtx, snCtx, npc.x * T, npc.y * T, {
          coat: npc.color, shirt: npc.color, hair: npc.hair, skin: npc.skin,
          isSprite: npc.id === 'briar', glasses: npc.id === 'mireille', apron: npc.id === 'toma', seed: npc.x + npc.y
        }, shx, shy)
      });
    }
    actors.push({
      y: st.py,
      draw: () => drawCharacterRich(aCtx, aoCtx, snCtx, st.px, st.py, {
        dir: st.dir, moving: runtime.moving, frame: runtime.animFrame, coat: '#487a57', shirt: '#6ba87a', hat: true
      }, shx, shy)
    });
    // Sort + draw layered procedural trees AFTER actors behind them
    if (map.trees) {
      map.trees.forEach(([tx, ty], i) => {
        actors.push({
          y: ty * T + 22,
          draw: () => {
            const spr = lib.trees[season][i % lib.trees[season].length];
            const sway = Math.sin(timeSec * 1.2 + tx * 0.7) * 2.2;
            const px = tx * T + 16 - spr.width / 2;
            const py = ty * T + 34 - spr.height;
            // Ambient occlusion directly under trunk & crown
            aoCtx.fillStyle = 'rgba(0,0,0,0.48)';
            aoCtx.beginPath(); aoCtx.ellipse(tx * T + 16, ty * T + 24, 34, 13, 0, 0, Math.PI * 2); aoCtx.fill();
            // Soft cast shadow from sun vector across field/stream!
            drawTreeShadow(sfCtx, tx * T + 16, ty * T + 24, shx * 0.85, shy * 0.72, 42, 18, 0.56);
            aCtx.drawImage(spr, px + sway, py);
            // Clear water mask underneath opaque tree crown so ripples/reflections NEVER leak onto foliage!
            wCtx.save();
            wCtx.globalCompositeOperation = 'destination-out';
            wCtx.beginPath(); wCtx.ellipse(tx * T + 16 + sway, ty * T - 44, 52, 42, 0, 0, Math.PI * 2); wCtx.fill();
            wCtx.fillRect(tx * T + 6 + sway, ty * T - 14, 20, 40);
            wCtx.restore();
            // Smooth spherical crown normal under layered tree sprite (prevents background grass noise bleeding through!)
            nCtx.fillStyle = 'rgb(122, 114, 245)';
            nCtx.beginPath(); nCtx.ellipse(tx * T + 16 + sway, ty * T - 44, 52, 38, 0, 0, Math.PI * 2); nCtx.fill();
            rCtx.fillStyle = 'rgb(218, 218, 218)';
            rCtx.beginPath(); rCtx.ellipse(tx * T + 16 + sway, ty * T - 44, 52, 38, 0, 0, Math.PI * 2); rCtx.fill();
            // Soft radial subsurface scattering mask on sunlit canopy (zero hard ellipse seam!)
            const sg = sssCtx.createRadialGradient(tx * T + 16 + sway, ty * T - 52, 6, tx * T + 16 + sway, ty * T - 44, 54);
            sg.addColorStop(0, season === 'autumn' ? 'rgba(255, 165, 65, 0.65)' : 'rgba(130, 225, 95, 0.58)');
            sg.addColorStop(1, 'rgba(130, 225, 95, 0)');
            sssCtx.fillStyle = sg;
            sssCtx.beginPath(); sssCtx.arc(tx * T + 16 + sway, ty * T - 44, 54, 0, Math.PI * 2); sssCtx.fill();
            // Soft silhouette in Planar Reflection buffer
            refCtx.fillStyle = season === 'autumn' ? 'rgba(148, 78, 38, 0.5)' : 'rgba(42, 82, 44, 0.5)';
            refCtx.beginPath(); refCtx.ellipse(tx * T + 16 - camX, 92, 28, 36, 0, 0, Math.PI * 2); refCtx.fill();
          }
        });
      });
    }
    actors.sort((a, b) => a.y - b.y);
    for (const ac of actors) ac.draw();

    // Targeting reticle
    const fx = Math.floor((st.px + 16) / T) + (st.dir === 'left' ? -1 : st.dir === 'right' ? 1 : 0);
    const fy = Math.floor((st.py + 16) / T) + (st.dir === 'up' ? -1 : st.dir === 'down' ? 1 : 0);
    if (fx >= 0 && fy >= 0 && fx < map.w && fy < map.h && map.id !== 'conservatory') {
      aCtx.strokeStyle = 'rgba(255, 244, 180, 0.75)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(fx * T + 2, fy * T + 2, T - 4, T - 4);
    }

    // Tool swing flash
    if (runtime.swingTimer > 0) {
      aCtx.fillStyle = 'rgba(255, 242, 180, 0.55)';
      aCtx.beginPath(); aCtx.arc(fx * T + 16, fy * T + 16, 15, 0, Math.PI * 2); aCtx.fill();
    }

    // Interactive prompt & floating texts
    if (runtime.nearObj && runtime.nearObj.label) {
      const ox = runtime.nearObj.x * T + 16;
      const oy = runtime.nearObj.y * T - 14;
      aCtx.font = 'bold 10px monospace';
      const w = Math.max(64, aCtx.measureText('[E] ' + runtime.nearObj.label).width + 12);
      aCtx.fillStyle = 'rgba(24, 20, 16, 0.88)';
      aCtx.fillRect(ox - w / 2, oy - 12, w, 17);
      aCtx.fillStyle = '#fff0c2'; aCtx.textAlign = 'center';
      aCtx.fillText('[E] ' + runtime.nearObj.label, ox, oy);
    }
    for (const f of runtime.floats) {
      aCtx.globalAlpha = Math.max(0, Math.min(1, f.life));
      aCtx.font = 'bold 11px monospace'; aCtx.textAlign = 'center';
      aCtx.fillStyle = '#1b1612'; aCtx.fillText(f.text, f.x + 1, f.y + 1);
      aCtx.fillStyle = f.color || '#ffe99e'; aCtx.fillText(f.text, f.x, f.y);
      aCtx.globalAlpha = 1;
    }

    [aCtx, nCtx, rCtx, aoCtx, snCtx, sfCtx, sssCtx, wCtx, eCtx].forEach(c => c.restore());

    // Stage 9 particles drawn into albedo + HDR bloom emissive buffer
    if (stage >= 9 && window.MM.Particles) {
      window.MM.Particles.drawToBuffers(aCtx, eCtx, camX, camY, horizonH, st, W, H);
    }

    return { sun, horizonH, camX, camY };
  }

  window.MM.WorldDraw = {
    createBuffers,
    renderBuffers,
    getSunState
  };
})();

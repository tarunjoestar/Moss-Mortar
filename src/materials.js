// Moss & Mortar — Procedural Noise Material Synthesizer (NO image files!)
// Generates tileable albedo, height, central-difference normal, and roughness textures
// for: grass, moss, path, tilled, wet, cobble, wood, bark, plaster, roof, glass, cliff, brick.
// Also precomputes layered leaf-cluster tree sprites on crooked branches & ridged-noise valley hills.
window.MM = window.MM || {};

(function () {
  // Deterministic 2D hash & tileable value noise
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  function tileNoise(x, y, period, seed) {
    const px = ((x % period) + period) % period;
    const py = ((y % period) + period) % period;
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = smooth(px - ix);
    const fy = smooth(py - iy);
    const ix1 = (ix + 1) % period;
    const iy1 = (iy + 1) % period;
    const a = hash2(ix, iy, seed);
    const b = hash2(ix1, iy, seed);
    const c = hash2(ix, iy1, seed);
    const d = hash2(ix1, iy1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  function fbmTile(u, v, baseFreq, octaves, seed) {
    let sum = 0, amp = 0.5, norm = 0, freq = baseFreq;
    for (let o = 0; o < octaves; o++) {
      sum += amp * tileNoise(u * freq, v * freq, freq, seed + o * 31);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  }

  function ridgedTile(u, v, baseFreq, octaves, seed) {
    let sum = 0, amp = 0.5, norm = 0, freq = baseFreq;
    for (let o = 0; o < octaves; o++) {
      const n = tileNoise(u * freq, v * freq, freq, seed + o * 57);
      const r = 1 - Math.abs(n * 2 - 1);
      sum += amp * r * r;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  }

  function clamp(v, lo = 0, hi = 255) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Generate height, albedo, roughness & central-difference normal maps for a named material
  function buildMaterial(name, size, evalFn, normalStrength = 2.4) {
    const albedoC = makeCanvas(size, size);
    const normalC = makeCanvas(size, size);
    const roughC = makeCanvas(size, size);
    const aCtx = albedoC.getContext('2d');
    const nCtx = normalC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const aImg = aCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const res = evalFn(u, v, x, y);
        const idx = y * size + x;
        heights[idx] = res.h;
        const p = idx * 4;
        aImg.data[p] = clamp(res.rgb[0]);
        aImg.data[p + 1] = clamp(res.rgb[1]);
        aImg.data[p + 2] = clamp(res.rgb[2]);
        aImg.data[p + 3] = 255;

        const rv = clamp(res.r * 255);
        rImg.data[p] = rv;
        rImg.data[p + 1] = rv;
        rImg.data[p + 2] = rv;
        rImg.data[p + 3] = 255;
      }
    }

    // Derive tangent-space normal map from heightfield via central differences
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * normalStrength;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * normalStrength;
        const len = Math.hypot(-dx, -dy, 1);
        const p = (y * size + x) * 4;
        nImg.data[p] = clamp(((-dx / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 1] = clamp(((-dy / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 2] = clamp(((1 / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return { name, size, albedo: albedoC, normal: normalC, rough: roughC, heights };
  }

  // Build layered procedural foliage tree sprite (crooked bark branches + leaf clusters)
  function buildTreeSprite(season, variant, lowPower) {
    const w = 136, h = 152;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const seed = variant * 131 + 17;

    const pal = {
      spring: { leafDark: '#2f6336', leafMid: '#4c9448', leafLit: '#86cc62', accent: '#f5c4cf' },
      summer: { leafDark: '#21542c', leafMid: '#3a7d3c', leafLit: '#79bd51', accent: '#ffe680' },
      autumn: { leafDark: '#6b2d1b', leafMid: '#b55628', leafLit: '#e89d3c', accent: '#ffd06b' },
      winter: { leafDark: '#365257', leafMid: '#587d82', leafLit: '#b8d7db', accent: '#edf7fa' }
    }[season];

    const cx = w / 2;
    const baseY = h - 18;

    // Trunk & crooked branches with procedural bark grain
    const drawBranch = (x1, y1, x2, y2, thick) => {
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wob = Math.sin(t * Math.PI * 2 + seed) * (thick * 0.14);
        const bx = lerp(x1, x2, t) + wob;
        const by = lerp(y1, y2, t);
        const r = lerp(thick, thick * 0.42, t);
        ctx.fillStyle = '#4a3222';
        ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b4a33';
        ctx.beginPath(); ctx.arc(bx - r * 0.25, by - r * 0.1, r * 0.6, 0, Math.PI * 2); ctx.fill();
        // Bark vertical groove
        ctx.fillStyle = 'rgba(32, 20, 14, 0.45)';
        ctx.fillRect(bx + r * 0.1, by - r * 0.4, 1.5, r * 0.8);
      }
    };

    // Root flares
    drawBranch(cx - 4, baseY - 12, cx - 18, baseY + 2, 7);
    drawBranch(cx + 4, baseY - 12, cx + 19, baseY + 2, 7);
    // Main trunk
    drawBranch(cx, baseY - 4, cx + (variant % 2 === 0 ? 3 : -3), baseY - 62, 12);
    // Boughs
    drawBranch(cx, baseY - 52, cx - 28, baseY - 76, 6);
    drawBranch(cx, baseY - 55, cx + 30, baseY - 74, 6);
    drawBranch(cx, baseY - 62, cx + 4, baseY - 94, 5.5);

    // Layered leaf clusters (back dark -> mid -> sunlit crown top)
    const clusters = [
      [cx - 28, baseY - 78, 28], [cx + 29, baseY - 76, 27], [cx, baseY - 66, 30],
      [cx - 18, baseY - 96, 28], [cx + 18, baseY - 94, 28], [cx, baseY - 108, 30],
      [cx - 32, baseY - 62, 20], [cx + 34, baseY - 62, 20]
    ];
    const leafCount = lowPower ? 18 : 34;

    const drawClusterLayer = (dx, dy, col, scale, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      clusters.forEach(([ox, oy, rad], ci) => {
        for (let i = 0; i < leafCount; i++) {
          const a = hash2(i, ci, seed + 5) * Math.PI * 2;
          const dist = Math.sqrt(hash2(ci, i, seed + 9)) * rad * scale;
          const lx = ox + dx + Math.cos(a) * dist;
          const ly = oy + dy + Math.sin(a) * dist * 0.82;
          const lr = 4 + hash2(i * 3, ci, seed + 13) * 6;
          ctx.beginPath();
          ctx.ellipse(lx, ly, lr, lr * 0.72, a, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    };

    // Deep interior crown ambient occlusion
    drawClusterLayer(0, 6, '#1a2e1f', 1.0, 0.85);
    drawClusterLayer(-2, 2, pal.leafDark, 0.98, 0.95);
    drawClusterLayer(-3, -2, pal.leafMid, 0.9, 0.95);
    // Sunlit upper-left crown highlights
    drawClusterLayer(-6, -8, pal.leafLit, 0.72, 0.82);

    // Subtle seasonal blossoms / fruit / snow flecks
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < (lowPower ? 10 : 22); i++) {
      const ci = i % 6;
      const [ox, oy, rad] = clusters[ci];
      const a = hash2(i, 77, seed) * Math.PI * 2;
      const dist = hash2(77, i, seed) * rad * 0.75;
      ctx.beginPath();
      ctx.arc(ox + Math.cos(a) * dist, oy + Math.sin(a) * dist * 0.75 - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Separate canopy translucent mask for Subsurface Scattering pass!
    return c;
  }

  // Generate wide ridged-noise valley hills silhouette strip (background behind farmstead)
  function buildHillsLayer(w, h, freq, seed, amp, colorTop, colorBot) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, colorTop);
    grad.addColorStop(1, colorBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) {
      const u = x / w;
      const r = ridgedTile(u, 0.25, freq, 4, seed);
      const y = h - (0.28 + r * amp) * h;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit ridge rim
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const u = x / w;
      const r = ridgedTile(u, 0.25, freq, 4, seed);
      const y = h - (0.28 + r * amp) * h;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    return c;
  }

  function createLibrary(lowPower = false) {
    const size = lowPower ? 128 : 256;
    const oct = lowPower ? 3 : 4;

    const mats = {
      grass: buildMaterial('grass', size, (u, v) => {
        const n1 = fbmTile(u, v, 6, oct, 11);
        const blade = tileNoise(u * 32, v * 20, 32, 19);
        const h = n1 * 0.65 + blade * 0.35;
        const mossPatch = Math.max(0, fbmTile(u, v, 4, 3, 29) - 0.56) * 2.2;
        let rgb = lerpRGB([68, 118, 56], [116, 166, 78], h);
        rgb = lerpRGB(rgb, [54, 96, 58], mossPatch * 0.65);
        // Subtle morning dew sheen on blade tips
        const r = clamp(0.86 - blade * 0.14 - mossPatch * 0.05, 0.55, 0.96);
        return { h, rgb, r };
      }, 2.2),

      moss: buildMaterial('moss', size, (u, v) => {
        const n = fbmTile(u, v, 8, oct, 43);
        const h = ridgedTile(u, v, 10, 3, 47) * 0.5 + n * 0.5;
        return { h, rgb: lerpRGB([46, 86, 44], [108, 152, 68], h), r: 0.94 };
      }, 2.8),

      path: buildMaterial('path', size, (u, v) => {
        const n = fbmTile(u, v, 8, oct, 61);
        const grit = tileNoise(u * 24, v * 24, 24, 67);
        const h = n * 0.7 + grit * 0.3;
        return { h, rgb: lerpRGB([170, 140, 102], [218, 192, 148], h), r: 0.89 };
      }, 2.0),

      tilled: buildMaterial('tilled', size, (u, v) => {
        const furrow = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + fbmTile(u, v, 4, 2, 71) * 0.9);
        const clump = fbmTile(u, v, 14, 3, 73);
        const h = furrow * 0.65 + clump * 0.35;
        return { h, rgb: lerpRGB([98, 66, 42], [148, 106, 70], h), r: 0.92 };
      }, 3.6),

      wet: buildMaterial('wet', size, (u, v) => {
        const furrow = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + fbmTile(u, v, 4, 2, 71) * 0.9);
        const clump = fbmTile(u, v, 14, 3, 73);
        const h = furrow * 0.62 + clump * 0.38;
        // Wet soil is darker & glossy in troughs!
        const puddle = furrow < 0.28 ? 1 : 0;
        return {
          h,
          rgb: lerpRGB([46, 30, 20], [82, 56, 36], h),
          r: puddle ? 0.14 : lerp(0.32, 0.2, 1 - furrow)
        };
      }, 3.4),

      cobble: buildMaterial('cobble', size, (u, v) => {
        const sx = u * 6;
        const row = Math.floor(v * 6);
        const sy = v * 6;
        const offset = (row % 2) * 0.5;
        const fx = (sx + offset) % 1;
        const fy = sy % 1;
        const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
        const stoneH = Math.min(1, edge * 6.5);
        const grain = fbmTile(u, v, 10, 3, 89);
        const moss = edge < 0.13 ? 1 - edge / 0.13 : 0;
        const h = stoneH * 0.72 + grain * 0.28;
        let rgb = lerpRGB([112, 114, 106], [176, 174, 162], h);
        rgb = lerpRGB(rgb, [74, 112, 62], moss * 0.72);
        return { h, rgb, r: moss > 0.3 ? 0.92 : 0.68 };
      }, 3.8),

      brick: buildMaterial('brick', size, (u, v) => {
        const row = Math.floor(v * 8);
        const fx = ((u * 4) + (row % 2) * 0.5) % 1;
        const fy = (v * 8) % 1;
        const mortar = fx < 0.06 || fy < 0.1;
        const grain = fbmTile(u, v, 12, 3, 97);
        const h = mortar ? 0.18 : 0.75 + grain * 0.25;
        const rgb = mortar ? [196, 186, 168] : lerpRGB([148, 86, 68], [192, 122, 92], grain);
        return { h, rgb, r: mortar ? 0.94 : 0.62 };
      }, 3.2),

      wood: buildMaterial('wood', size, (u, v) => {
        const plank = (v * 5) % 1;
        const seam = plank < 0.06 || plank > 0.94;
        const grain = fbmTile(u * 0.5, v * 4, 8, 3, 101);
        const h = seam ? 0.15 : 0.62 + grain * 0.38;
        const rgb = seam ? [62, 40, 24] : lerpRGB([124, 84, 52], [178, 130, 82], grain);
        return { h, rgb, r: 0.72 };
      }, 2.6),

      bark: buildMaterial('bark', size, (u, v) => {
        const ridge = ridgedTile(u * 2, v * 0.5, 6, 3, 109);
        const n = fbmTile(u, v, 10, 3, 113);
        const h = ridge * 0.65 + n * 0.35;
        return { h, rgb: lerpRGB([64, 44, 30], [118, 86, 62], h), r: 0.94 };
      }, 3.8),

      plaster: buildMaterial('plaster', size, (u, v) => {
        const n = fbmTile(u, v, 6, 3, 127);
        const speck = tileNoise(u * 24, v * 24, 24, 131);
        const h = n * 0.75 + speck * 0.25;
        return { h, rgb: lerpRGB([212, 196, 170], [238, 224, 198], h), r: 0.88 };
      }, 1.4),

      roof: buildMaterial('roof', size, (u, v) => {
        const row = Math.floor(v * 8);
        const fx = ((u * 8) + (row % 2) * 0.5) % 1;
        const fy = (v * 8) % 1;
        const curve = Math.sin(fy * Math.PI);
        const grain = fbmTile(u, v, 8, 3, 137);
        const moss = Math.max(0, fbmTile(u, v, 4, 3, 139) - 0.62) * 2.5;
        const h = curve * 0.7 + grain * 0.3;
        let rgb = lerpRGB([74, 52, 46], [126, 76, 62], h);
        rgb = lerpRGB(rgb, [76, 118, 66], moss * 0.7);
        // Glazed tile highlights vs matte moss
        return { h, rgb, r: moss > 0.25 ? 0.92 : 0.28 };
      }, 3.5),

      glass: buildMaterial('glass', size, (u, v) => {
        const gx = (u * 4) % 1;
        const gy = (v * 4) % 1;
        const frame = gx < 0.06 || gy < 0.06;
        const ripple = fbmTile(u, v, 6, 2, 149);
        const h = frame ? 0.95 : 0.35 + ripple * 0.08;
        const rgb = frame ? [72, 96, 92] : lerpRGB([176, 224, 220], [218, 245, 242], ripple);
        return { h, rgb, r: frame ? 0.42 : 0.08 };
      }, 2.4),

      cliff: buildMaterial('cliff', size, (u, v) => {
        const r = ridgedTile(u, v, 5, oct, 157);
        const strata = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + r * 3.5);
        const h = r * 0.7 + strata * 0.3;
        return { h, rgb: lerpRGB([68, 64, 62], [136, 128, 118], h), r: 0.88 };
      }, 4.0)
    };

    const trees = {};
    ['spring', 'summer', 'autumn', 'winter'].forEach(season => {
      trees[season] = [
        buildTreeSprite(season, 0, lowPower),
        buildTreeSprite(season, 1, lowPower)
      ];
    });

    return {
      size,
      lowPower,
      mats,
      trees,
      hillsFar: buildHillsLayer(960, 170, 3, 211, 0.56, '#628378', '#3c5a52'),
      hillsNear: buildHillsLayer(960, 140, 5, 227, 0.48, '#4e784f', '#2f5236')
    };
  }

  window.MM.Materials = {
    createLibrary,
    hash2,
    fbmTile,
    ridgedTile
  };
})();

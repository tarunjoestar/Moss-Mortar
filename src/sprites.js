// Moss & Mortar — Crisp Pixel-Art Drawing Primitives (32x32 tile scale, 16x16 logical art)
window.MM = window.MM || {};

(function () {
  const SEASON_PALETTES = {
    spring: {
      grassA: '#68a357',
      grassB: '#5c944c',
      grassSpeck: '#7db867',
      pathA: '#d4bd94',
      pathB: '#c4ab81',
      waterA: '#4a8ea6',
      waterB: '#62abc2',
      foliageA: '#4c8f4c',
      foliageB: '#67b35d',
      blossom: '#f7c6cf',
      ambient: 'rgba(180,235,170,0.03)'
    },
    summer: {
      grassA: '#70ab49',
      grassB: '#62993f',
      grassSpeck: '#8ec45a',
      pathA: '#dec48e',
      pathB: '#ccb078',
      waterA: '#3e88a8',
      waterB: '#58a8c7',
      foliageA: '#3d8242',
      foliageB: '#5ca84f',
      blossom: '#ffe066',
      ambient: 'rgba(255,220,140,0.04)'
    },
    autumn: {
      grassA: '#9e9c4c',
      grassB: '#8d8b41',
      grassSpeck: '#b8ad58',
      pathA: '#ccb087',
      pathB: '#ba9d73',
      waterA: '#497c91',
      waterB: '#6198ad',
      foliageA: '#b85c32',
      foliageB: '#d9883b',
      blossom: '#f2c14e',
      ambient: 'rgba(235,150,70,0.05)'
    },
    winter: {
      grassA: '#c6d6db',
      grassB: '#b5c8cf',
      grassSpeck: '#dce8ec',
      pathA: '#a6a19c',
      pathB: '#948f8a',
      waterA: '#49708c',
      waterB: '#6e9ab8',
      foliageA: '#486b6e',
      foliageB: '#8fb4ba',
      blossom: '#e8f5fa',
      ambient: 'rgba(170,210,245,0.07)'
    }
  };

  function pxRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function drawCharacter(ctx, x, y, opts) {
    const dir = opts.dir || 'down';
    const frame = opts.frame || 0;
    const moving = !!opts.moving;
    const bob = moving ? Math.sin(frame * 0.45) * 1.6 : Math.sin(performance.now() * 0.003 + (opts.seed || 0)) * 0.6;
    const stepL = moving ? Math.sin(frame * 0.45) * 2.5 : 0;
    const stepR = -stepL;
    const isSprite = !!opts.isSprite;

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 22, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 29, isSprite ? 8 : 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const by = y + bob;

    if (isSprite) {
      // Briar the Moss-Sprite: glowing floating lantern-leaf spirit!
      const glow = ctx.createRadialGradient(x + 16, by + 18, 2, x + 16, by + 18, 24);
      glow.addColorStop(0, 'rgba(120, 245, 199, 0.52)');
      glow.addColorStop(1, 'rgba(120, 245, 199, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 10, by - 8, 52, 52);

      // Tiny moss cloak body
      pxRect(ctx, x + 10, by + 14, 12, 10, '#3e8a6c');
      pxRect(ctx, x + 12, by + 10, 8, 8, '#78f5c7');
      // Leaf hat
      pxRect(ctx, x + 8, by + 8, 16, 4, '#2d6e4c');
      pxRect(ctx, x + 13, by + 4, 6, 5, '#59b574');
      // Eyes
      pxRect(ctx, x + 13, by + 13, 2, 2, '#143326');
      pxRect(ctx, x + 17, by + 13, 2, 2, '#143326');
      return;
    }

    // Boots / Legs
    pxRect(ctx, x + 10, by + 23 + stepL * 0.4, 5, 5, '#3b2c24');
    pxRect(ctx, x + 17, by + 23 + stepR * 0.4, 5, 5, '#3b2c24');

    // Coat / Torso
    pxRect(ctx, x + 8, by + 14, 16, 11, opts.coat || '#4f7a5a');
    pxRect(ctx, x + 10, by + 15, 12, 8, opts.shirt || '#6b9c74');
    if (opts.apron) {
      pxRect(ctx, x + 10, by + 17, 12, 8, '#e8dcc5');
    }

    // Arms
    const swing = moving ? Math.sin(frame * 0.45) * 2 : 0;
    pxRect(ctx, x + 5, by + 15 + swing * 0.4, 4, 7, opts.coat || '#4f7a5a');
    pxRect(ctx, x + 23, by + 15 - swing * 0.4, 4, 7, opts.coat || '#4f7a5a');

    // Head
    pxRect(ctx, x + 9, by + 4, 14, 11, opts.skin || '#ecc4a4');
    // Hair
    const hair = opts.hair || '#4d3426';
    pxRect(ctx, x + 8, by + 2, 16, 5, hair);
    if (dir === 'up') {
      pxRect(ctx, x + 8, by + 4, 16, 9, hair);
    } else {
      pxRect(ctx, x + 8, by + 4, 2, 7, hair);
      pxRect(ctx, x + 22, by + 4, 2, 7, hair);
      // Eyes
      const ex = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
      pxRect(ctx, x + 12 + ex, by + 9, 2, 2, '#241c1a');
      pxRect(ctx, x + 18 + ex, by + 9, 2, 2, '#241c1a');
      // Subtle blush
      ctx.fillStyle = 'rgba(218, 122, 110, 0.35)';
      ctx.fillRect(x + 10 + ex, by + 11, 2, 2);
      ctx.fillRect(x + 20 + ex, by + 11, 2, 2);
    }

    // Optional botanical hat for the player
    if (opts.hat) {
      pxRect(ctx, x + 6, by + 2, 20, 3, '#c9a367');
      pxRect(ctx, x + 9, by - 1, 14, 4, '#d9b77c');
      pxRect(ctx, x + 9, by + 1, 14, 1, '#588c5b');
    }
    if (opts.glasses) {
      pxRect(ctx, x + 11, by + 9, 4, 2, '#2f3d47');
      pxRect(ctx, x + 17, by + 9, 4, 2, '#2f3d47');
    }
  }

  function drawItemIcon(ctx, itemId, x, y, size = 24) {
    const item = window.MM.ITEMS[itemId];
    if (!item) return;
    const s = size;
    const cx = x + s / 2;
    const cy = y + s / 2;

    if (item.type === 'tool') {
      if (item.tool === 'hoe') {
        pxRect(ctx, cx - s * 0.3, cy + s * 0.05, s * 0.55, s * 0.14, '#8f603a');
        pxRect(ctx, cx + s * 0.12, cy - s * 0.28, s * 0.2, s * 0.42, '#99a6b0');
      } else if (item.tool === 'watering_can') {
        pxRect(ctx, cx - s * 0.22, cy - s * 0.12, s * 0.45, s * 0.36, '#d9a44c');
        pxRect(ctx, cx + s * 0.18, cy - s * 0.22, s * 0.22, s * 0.14, '#b88233');
        pxRect(ctx, cx - s * 0.34, cy - s * 0.18, s * 0.14, s * 0.24, '#9c6e2c');
      } else if (item.tool === 'pickaxe') {
        pxRect(ctx, cx - s * 0.07, cy - s * 0.1, s * 0.14, s * 0.48, '#8f603a');
        pxRect(ctx, cx - s * 0.34, cy - s * 0.24, s * 0.68, s * 0.18, '#8498a8');
      } else if (item.tool === 'axe') {
        pxRect(ctx, cx - s * 0.08, cy - s * 0.1, s * 0.14, s * 0.48, '#8f603a');
        pxRect(ctx, cx - s * 0.02, cy - s * 0.3, s * 0.34, s * 0.28, '#95a1ad');
      } else if (item.tool === 'fishing_rod') {
        ctx.strokeStyle = '#9e7042';
        ctx.lineWidth = Math.max(2, s * 0.1);
        ctx.beginPath();
        ctx.moveTo(x + s * 0.2, y + s * 0.8);
        ctx.lineTo(x + s * 0.72, y + s * 0.2);
        ctx.stroke();
        ctx.strokeStyle = '#d4f2f7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + s * 0.72, y + s * 0.2);
        ctx.lineTo(x + s * 0.78, y + s * 0.72);
        ctx.stroke();
      }
      return;
    }

    if (item.type === 'seed') {
      pxRect(ctx, cx - s * 0.28, cy - s * 0.28, s * 0.56, s * 0.58, '#c9ae85');
      pxRect(ctx, cx - s * 0.22, cy - s * 0.18, s * 0.44, s * 0.42, item.color);
      pxRect(ctx, cx - s * 0.12, cy - s * 0.06, s * 0.24, s * 0.18, '#fff6e0');
      return;
    }

    if (item.id === 'amber_seed') {
      pxRect(ctx, cx - s * 0.26, cy - s * 0.3, s * 0.52, s * 0.6, '#ff9d26');
      pxRect(ctx, cx - s * 0.18, cy - s * 0.22, s * 0.36, s * 0.42, '#ffd859');
      pxRect(ctx, cx - s * 0.06, cy - s * 0.08, s * 0.12, s * 0.16, '#4d7a47');
      return;
    }

    if (item.type === 'machine') {
      pxRect(ctx, cx - s * 0.3, cy - s * 0.28, s * 0.6, s * 0.56, item.color);
      pxRect(ctx, cx - s * 0.2, cy - s * 0.34, s * 0.4, s * 0.12, '#3d3026');
      pxRect(ctx, cx - s * 0.1, cy - s * 0.08, s * 0.2, s * 0.18, '#fff3bf');
      return;
    }

    if (item.type === 'keepsake') {
      pxRect(ctx, cx - s * 0.24, cy - s * 0.24, s * 0.48, s * 0.48, item.color);
      pxRect(ctx, cx - s * 0.1, cy - s * 0.1, s * 0.2, s * 0.2, '#ffffff');
      return;
    }

    if (item.type === 'fish') {
      pxRect(ctx, cx - s * 0.3, cy - s * 0.14, s * 0.5, s * 0.28, item.color);
      pxRect(ctx, cx + s * 0.16, cy - s * 0.22, s * 0.16, s * 0.44, item.color);
      pxRect(ctx, cx - s * 0.22, cy - s * 0.06, s * 0.08, s * 0.08, '#1a2421');
      return;
    }

    // Crops / Resources / Food / Artisan
    pxRect(ctx, cx - s * 0.26, cy - s * 0.22, s * 0.52, s * 0.48, item.color);
    if (item.type === 'crop') {
      pxRect(ctx, cx - s * 0.12, cy - s * 0.34, s * 0.24, s * 0.14, '#56a653');
    }
    if (item.memory) {
      ctx.strokeStyle = 'rgba(255, 240, 175, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - s * 0.3, cy - s * 0.26, s * 0.6, s * 0.56);
    }
  }

  window.MM.Sprites = {
    SEASON_PALETTES,
    pxRect,
    drawCharacter,
    drawItemIcon
  };
})();

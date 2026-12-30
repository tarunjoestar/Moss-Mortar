// Moss & Mortar — Particles (pollen, dandelion seeds, dust motes, splashes, autumn leaves, fireflies)
// & Interactive Water Ripple Rings (footsteps & fishing bobber bending the water surface)
window.MM = window.MM || {};

(function () {
  const MAX_RIPPLES = 12;

  const sys = {
    ambient: [],
    burst: [],
    ripples: [], // { wx, wy, age, strength }
    initialized: false
  };

  function seedAmbient(count = 64) {
    sys.ambient = [];
    for (let i = 0; i < count; i++) {
      sys.ambient.push({
        x: Math.random() * 1120,
        y: Math.random() * 720,
        vx: (Math.random() - 0.5) * 18,
        vy: 8 + Math.random() * 18,
        size: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.8,
        kind: i % 4 === 0 ? 'dandelion' : 'pollen'
      });
    }
    sys.initialized = true;
  }

  function spawnBurst(kind, wx, wy, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI + Math.random() * Math.PI * 2;
      const spd = kind === 'water' ? 40 + Math.random() * 65 : 22 + Math.random() * 52;
      sys.burst.push({
        kind,
        x: wx + (Math.random() - 0.5) * 10,
        y: wy + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'water' ? 68 : 28),
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: kind === 'water' ? 2.5 + Math.random() * 2 : 2 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2
      });
    }
  }

  function addRipple(wx, wy, strength = 1.0) {
    sys.ripples.push({ wx, wy, age: 0, strength });
    if (sys.ripples.length > MAX_RIPPLES) sys.ripples.shift();
  }

  // Simple curl-like wind vector field
  function windCurl(x, y, t) {
    const wx = Math.sin(y * 0.008 + t * 0.65) * 24 + Math.cos(x * 0.005 + t * 0.35) * 12;
    const wy = Math.cos(x * 0.007 + t * 0.55) * 8;
    return [wx, wy];
  }

  function update(dt, st, map, W, H, lowPower) {
    const targetCount = lowPower ? 36 : 72;
    if (!sys.initialized || Math.abs(sys.ambient.length - targetCount) > 8) seedAmbient(targetCount);
    const t = performance.now() / 1000;
    const season = window.MM.State.getSeason(st);
    const isDusk = st.timeMinutes >= 1080 || st.weather === 'firefly_rain';

    // Update ambient valley particles
    for (const p of sys.ambient) {
      const [wx, wy] = windCurl(p.x, p.y, t);
      if (st.weather === 'rain' || st.weather === 'storm') {
        p.x += (st.weather === 'storm' ? -150 : -55) * dt;
        p.y += (st.weather === 'storm' ? 420 : 290) * dt;
      } else if (st.weather === 'meteor_shower') {
        p.x += -190 * dt;
        p.y += 120 * dt;
      } else if (isDusk) {
        // Glowing fireflies gently hover with curl wind!
        p.x += (wx * 0.6 + Math.sin(t * 2 + p.phase) * 14) * dt;
        p.y += (wy * 0.8 + Math.cos(t * 1.7 + p.phase) * 12) * dt;
      } else if (season === 'autumn') {
        p.x += (wx * 0.8 + 18) * dt;
        p.y += (34 + Math.sin(t * 3 + p.phase) * 14) * dt;
        p.rot += p.vrot * dt;
      } else if (season === 'winter') {
        p.x += (wx * 0.45 - 10) * dt;
        p.y += (26 + p.size * 6) * dt;
      } else {
        // Spring / Summer drifting pollen & dandelion seeds
        p.x += (wx * 0.65 + 10) * dt;
        p.y += (wy * 0.5 + 8) * dt;
      }

      if (p.y > H + 18) { p.y = -12; p.x = Math.random() * (W + 80); }
      if (p.y < -20) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x < -30) { p.x = W + 20; p.y = Math.random() * H; }
      if (p.x > W + 30) { p.x = -20; p.y = Math.random() * H; }
    }

    // Update gravity-affected burst particles (dust motes, water droplets)
    for (const b of sys.burst) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += (b.kind === 'water' ? 210 : 75) * dt;
      b.vx *= 0.96;
      b.life -= dt;
    }
    sys.burst = sys.burst.filter(b => b.life > 0);

    // Update expanding water ripples
    for (const r of sys.ripples) r.age += dt;
    sys.ripples = sys.ripples.filter(r => r.age < 2.2);
  }

  function drawToBuffers(aCtx, eCtx, camX, camY, horizonH, st, W, H) {
    const t = performance.now() / 1000;
    const season = window.MM.State.getSeason(st);
    const isDusk = st.timeMinutes >= 1080 || st.weather === 'firefly_rain';

    // Ambient screen-space particles
    for (const p of sys.ambient) {
      if (st.weather === 'rain' || st.weather === 'storm') {
        aCtx.strokeStyle = 'rgba(205, 232, 255, 0.45)';
        aCtx.lineWidth = 1.2;
        aCtx.beginPath();
        aCtx.moveTo(p.x, p.y);
        aCtx.lineTo(p.x + (st.weather === 'storm' ? 6 : 2.5), p.y - 12);
        aCtx.stroke();
      } else if (st.weather === 'meteor_shower') {
        const g = eCtx.createLinearGradient(p.x, p.y, p.x + 28, p.y - 18);
        g.addColorStop(0, 'rgba(215, 240, 255, 0.95)');
        g.addColorStop(1, 'rgba(130, 180, 255, 0)');
        eCtx.strokeStyle = g;
        eCtx.lineWidth = 2;
        eCtx.beginPath();
        eCtx.moveTo(p.x, p.y);
        eCtx.lineTo(p.x + 28, p.y - 18);
        eCtx.stroke();
      } else if (isDusk) {
        const pulse = 0.45 + 0.55 * Math.sin(t * 4.5 + p.phase);
        const col = st.weather === 'firefly_rain' ? `rgba(195, 255, 130, ${pulse})` : `rgba(255, 224, 105, ${pulse})`;
        aCtx.fillStyle = col;
        aCtx.beginPath(); aCtx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); aCtx.fill();
        if (eCtx) {
          const gr = eCtx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, 9);
          gr.addColorStop(0, st.weather === 'firefly_rain' ? `rgba(195, 255, 130, ${pulse * 0.62})` : `rgba(255, 220, 95, ${pulse * 0.62})`);
          gr.addColorStop(0.35, `rgba(255, 200, 75, ${pulse * 0.18})`);
          gr.addColorStop(1, 'rgba(255, 200, 75, 0)');
          eCtx.fillStyle = gr;
          eCtx.beginPath(); eCtx.arc(p.x, p.y, 9, 0, Math.PI * 2); eCtx.fill();
        }
      } else if (season === 'autumn') {
        aCtx.save();
        aCtx.translate(p.x, p.y);
        aCtx.rotate(p.rot);
        aCtx.fillStyle = p.phase > 3 ? '#d96b34' : '#eba438';
        aCtx.beginPath(); aCtx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2); aCtx.fill();
        aCtx.restore();
      } else if (season === 'winter') {
        aCtx.fillStyle = 'rgba(240, 248, 255, 0.72)';
        aCtx.beginPath(); aCtx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2); aCtx.fill();
      } else {
        // Spring / Summer pollen & dandelion seeds
        aCtx.fillStyle = p.kind === 'dandelion' ? 'rgba(255, 252, 232, 0.85)' : 'rgba(255, 240, 175, 0.58)';
        aCtx.beginPath(); aCtx.arc(p.x, p.y, p.kind === 'dandelion' ? 2.4 : 1.5, 0, Math.PI * 2); aCtx.fill();
        if (p.kind === 'dandelion') {
          aCtx.strokeStyle = 'rgba(255,255,245,0.45)';
          aCtx.lineWidth = 0.8;
          aCtx.beginPath(); aCtx.moveTo(p.x, p.y); aCtx.lineTo(p.x + 4, p.y - 4); aCtx.stroke();
        }
      }
    }

    // World-space burst particles
    for (const b of sys.burst) {
      const sx = b.x - camX;
      const sy = b.y - camY + horizonH;
      const alpha = Math.max(0, b.life / b.maxLife);
      if (b.kind === 'water') {
        aCtx.fillStyle = `rgba(175, 232, 255, ${alpha * 0.9})`;
        aCtx.beginPath(); aCtx.arc(sx, sy, b.size, 0, Math.PI * 2); aCtx.fill();
      } else if (b.kind === 'dust') {
        aCtx.fillStyle = `rgba(196, 166, 128, ${alpha * 0.75})`;
        aCtx.beginPath(); aCtx.arc(sx, sy, b.size, 0, Math.PI * 2); aCtx.fill();
      } else if (b.kind === 'wood') {
        aCtx.fillStyle = `rgba(162, 114, 68, ${alpha * 0.9})`;
        aCtx.fillRect(sx - 2, sy - 1, 4, 2.5);
      } else {
        aCtx.fillStyle = `rgba(255, 236, 150, ${alpha * 0.9})`;
        aCtx.beginPath(); aCtx.arc(sx, sy, b.size, 0, Math.PI * 2); aCtx.fill();
      }
    }
  }

  window.MM.Particles = {
    sys,
    spawnBurst,
    addRipple,
    update,
    drawToBuffers
  };
})();

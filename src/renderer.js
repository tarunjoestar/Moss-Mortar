// Moss & Mortar — Unified Renderer Orchestrator (WebGL 2 PBR + Dynamic Resolution Scaling + Low-Power Auto-Preset)
window.MM = window.MM || {};

(function () {
  let postGL = null;
  let matLib = null;
  let bufs = null;
  let overlayC = null;
  let lastLowPower = null;
  let initTried = false;

  // Dynamic resolution tracker
  const perf = {
    scale: 1.0,
    avgMs: 16.0,
    lastFrame: performance.now(),
    adjustTimer: 0
  };

  function detectLowPower(settings) {
    if (settings.gfxQuality === 'eco') return true;
    if (settings.gfxQuality === 'high') return false;
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const lowCores = (navigator.hardwareConcurrency || 4) <= 4;
    return isMobile || lowCores;
  }

  function render(canvas, st, map, runtime) {
    const settings = runtime.settings;
    const stage = typeof settings.renderStage === 'number' ? settings.renderStage : 12;
    const lowPower = detectLowPower(settings);

    // Measure rolling frame time for dynamic internal render resolution
    const now = performance.now();
    const frameMs = Math.min(120, now - perf.lastFrame);
    perf.lastFrame = now;
    perf.avgMs = perf.avgMs * 0.92 + frameMs * 0.08;
    perf.adjustTimer += frameMs;
    if (settings.gfxQuality !== 'high' && perf.adjustTimer > 650) {
      perf.adjustTimer = 0;
      if (perf.avgMs > 28 && perf.scale > 0.6) perf.scale = Math.max(0.6, perf.scale - 0.1);
      else if (perf.avgMs < 18 && perf.scale < 1.0) perf.scale = Math.min(1.0, perf.scale + 0.05);
    }
    const effScale = lowPower ? Math.min(perf.scale, 0.8) : perf.scale;

    const baseW = 960, baseH = 640;
    const rw = Math.floor(baseW * effScale);
    const rh = Math.floor(baseH * effScale);
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw;
      canvas.height = rh;
    }

    // Initialize procedural noise materials + WebGL 2 post-processor once
    if (!matLib || lastLowPower !== lowPower) {
      matLib = window.MM.Materials.createLibrary(lowPower);
      lastLowPower = lowPower;
    }
    if (!bufs) {
      bufs = window.MM.WorldDraw.createBuffers(baseW, baseH);
    }
    if (!initTried) {
      initTried = true;
      postGL = window.MM.PostGL.createPostGL(canvas);
    }

    // Paint G-buffers (albedo, normal, rough, ao, shadowNear, shadowFar, sss, water, emissive, reflect)
    const info = window.MM.WorldDraw.renderBuffers(bufs, matLib, st, map, runtime, stage);

    if (postGL) {
      postGL.renderFrame(bufs, {
        timeSec: now / 1000,
        stage,
        lowPower,
        seasonIndex: st.seasonIndex % 4,
        horizonH: info.horizonH,
        sun: info.sun,
        isConservatory: map.id === 'conservatory',
        isMine: map.id === 'mine',
        camX: info.camX,
        camY: info.camY,
        motionX: runtime.motionX || 0,
        motionY: runtime.motionY || 0,
        ripples: window.MM.Particles ? window.MM.Particles.sys.ripples : []
      });
    } else {
      // Safe Canvas 2D fallback if WebGL 2 is unavailable
      const ctx2d = canvas.getContext('2d');
      ctx2d.drawImage(bufs.albedo.c, 0, 0, rw, rh);
    }

    // Render crisp fishing minigame overlay cleanly on top via dedicated tiny 2D canvas if active
    renderFishingOverlay(runtime);
    runtime.renderScale = effScale;
    runtime.lowPower = lowPower;
  }

  function renderFishingOverlay(runtime) {
    if (!runtime.fishing) {
      if (overlayC) overlayC.style.display = 'none';
      return;
    }
    if (!overlayC) {
      overlayC = document.createElement('canvas');
      overlayC.width = 64; overlayC.height = 220;
      overlayC.style.cssText = 'position:fixed;right:18%;top:50%;transform:translateY(-50%);z-index:15;pointer-events:none;border-radius:8px;box-shadow:0 12px 32px rgba(0,0,0,0.5)';
      document.body.appendChild(overlayC);
    }
    overlayC.style.display = 'block';
    const ctx = overlayC.getContext('2d');
    const f = runtime.fishing;
    ctx.clearRect(0, 0, 64, 220);
    ctx.fillStyle = 'rgba(26, 30, 24, 0.92)';
    ctx.fillRect(0, 0, 64, 220);
    ctx.fillStyle = '#2d4d5c';
    ctx.fillRect(10, 20, 26, 180);
    ctx.fillStyle = 'rgba(110, 224, 152, 0.85)';
    ctx.fillRect(12, 20 + f.barY, 22, f.barH);
    ctx.fillStyle = '#ffcf61';
    ctx.fillRect(16, 20 + f.fishY, 14, 12);
    ctx.fillStyle = '#1b201b';
    ctx.fillRect(44, 20, 10, 180);
    ctx.fillStyle = '#78f5c7';
    const fh = 180 * Math.max(0, Math.min(1, f.progress));
    ctx.fillRect(44, 20 + 180 - fh, 10, fh);
  }

  window.MM.Renderer = { render, perf };
})();

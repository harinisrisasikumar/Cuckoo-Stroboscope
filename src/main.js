(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not acquire 2D rendering context.");
  }

  const viewport = {
    width: 0,
    height: 0,
    dpr: 1,
  };

  const state = {
    elapsed: 0,
    lastTimestamp: 0,
    fps: 0,
    frameCount: 0,
    fpsTimer: 0,
  };

  /**
   * Synchronizes the backing store resolution with the CSS display size
   * and devicePixelRatio for sharp rendering on HiDPI displays.
   */
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    if (
      viewport.width === width &&
      viewport.height === height &&
      viewport.dpr === dpr
    ) {
      return;
    }

    viewport.width = width;
    viewport.height = height;
    viewport.dpr = dpr;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Advances simulation state by delta time (seconds).
   */
  function update(dt) {
    state.elapsed += dt;
    state.frameCount += 1;
    state.fpsTimer += dt;

    if (state.fpsTimer >= 0.5) {
      state.fps = Math.round(state.frameCount / state.fpsTimer);
      state.frameCount = 0;
      state.fpsTimer = 0;
    }
  }

  /**
   * Renders the current frame to the responsive canvas.
   */
  function render() {
    const { width, height, dpr } = viewport;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    ctx.clearRect(0, 0, width, height);

    // Subtle radial backdrop
    const bgGrad = ctx.createRadialGradient(
      cx,
      cy,
      minDim * 0.04,
      cx,
      cy,
      Math.max(width, height) * 0.75
    );
    bgGrad.addColorStop(0, "#192033");
    bgGrad.addColorStop(1, "#0d111a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Responsive calibration grid
    const gridStep = Math.max(32, Math.round(minDim / 14));
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = cx % gridStep; x < width; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = cy % gridStep; y < height; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Stroboscope test dial to verify responsive scaling & animation loop
    const radius = minDim * 0.22;
    const tickCount = 24;
    const rotation = state.elapsed * 0.6;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    for (let i = 0; i < tickCount; i += 1) {
      const angle = (i / tickCount) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const innerR = radius * (isMajor ? 0.78 : 0.86);
      const outerR = radius;

      ctx.strokeStyle = isMajor
        ? "rgba(245, 196, 81, 0.85)"
        : "rgba(148, 179, 255, 0.35)";
      ctx.lineWidth = isMajor ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
      ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
      ctx.stroke();
    }

    ctx.restore();

    // Center label
    ctx.fillStyle = "rgba(235, 240, 250, 0.9)";
    ctx.font = `600 ${Math.max(14, Math.round(minDim * 0.03))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CUCKOO STROBOSCOPE", cx, cy);

    // Subtle viewport diagnostics in bottom-left
    ctx.fillStyle = "rgba(154, 166, 190, 0.7)";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      `${width}x${height} | DPR ${dpr.toFixed(2)} | ${state.fps} FPS`,
      16,
      height - 14
    );
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }

    // Clamp dt to avoid huge jumps when switching tabs
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(loop);
  }

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
  }
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  window.requestAnimationFrame(loop);
})();

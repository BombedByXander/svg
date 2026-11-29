(() => {
  const palette = [
    [30, 242, 202], [102, 255, 105], [38, 159, 255],
    [170, 104, 255], [255, 77, 166], [255, 159, 88]
  ];

  class VaultedAurora extends HTMLElement {
    connectedCallback() {
      this.stop();
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "display:block;width:100%;height:100%;";
      this.replaceChildren(canvas);
      const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
      const inkCanvas = document.createElement("canvas");
      const inkCtx = inkCanvas.getContext("2d", { alpha: false });
      if (!ctx || !inkCtx) return;

      let width = 1, height = 1, scale = 1, frame = 0, last = 0, elapsed = 0;
      let columns = 0, rows = 0, dye = new Float32Array(0), next = new Float32Array(0), pixels;
      const sources = palette.map((_, i) => ({ phase: Math.random() * Math.PI * 2, speed: .22 + Math.random() * .38, lane: i / palette.length }));
      const resize = () => {
        const box = this.getBoundingClientRect();
        width = Math.max(1, box.width); height = Math.max(1, box.height);
        scale = Math.min(1, (devicePixelRatio || 1) * .68, 1100 / width, 760 / height);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        columns = Math.max(100, Math.min(230, Math.round(width / 5)));
        rows = Math.max(64, Math.min(140, Math.round(height / 5)));
        inkCanvas.width = columns; inkCanvas.height = rows;
        dye = new Float32Array(columns * rows * 3);
        next = new Float32Array(dye.length);
        pixels = inkCtx.createImageData(columns, rows);
        seedInk();
        paint();
      };
      const seedInk = () => {
        // Lay in broad ribbons first so the scene is colorful immediately.
        for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
          const u = x / columns, v = y / rows;
          const ribbon = Math.exp(-Math.pow((v - .53 - .10 * Math.sin(u * 5.2)) / .19, 2));
          const side = Math.exp(-Math.pow((v - .28 - .10 * Math.sin(u * 4.1 + 1.4)) / .24, 2));
          const c = Math.floor((u * 5.2 + .25) % palette.length);
          const i = (y * columns + x) * 3;
          dye[i] = ribbon * (palette[c][0] / 255) * .26 + side * .08;
          dye[i + 1] = ribbon * (palette[c][1] / 255) * .24 + side * .04;
          dye[i + 2] = ribbon * (palette[c][2] / 255) * .3 + side * .1;
        }
      };
      const flow = (u, v, t) => {
        const a = 6.4 * v + .8 * Math.sin(5.1 * u - t * .32) + t * .36;
        const b = 5.5 * u + .72 * Math.sin(4.2 * v + t * .25) - t * .29;
        const c = 9.1 * (u + v * .66) + 1.1 * Math.sin(3.7 * u - t * .42);
        const vx = 6.4 * Math.cos(a) + .72 * Math.cos(b) + 3.3 * Math.cos(c);
        const vy = -(.8 * Math.cos(5.1 * u - t * .32) * Math.cos(a) - 5.5 * Math.sin(b) + 6.006 * Math.cos(c));
        return [vx * .012, vy * .012];
      };
      const advance = dt => {
        const fade = Math.pow(.976, dt * 30);
        for (let y = 0; y < rows; y++) {
          const v = y / rows;
          for (let x = 0; x < columns; x++) {
            const u = x / columns;
            const [vx, vy] = flow(u, v, elapsed);
            const sx = Math.max(0, Math.min(columns - 1.001, x - vx * dt * columns));
            const sy = Math.max(0, Math.min(rows - 1.001, y - vy * dt * rows));
            const x0 = sx | 0, y0 = sy | 0, x1 = Math.min(columns - 1, x0 + 1), y1 = Math.min(rows - 1, y0 + 1);
            const fx = sx - x0, fy = sy - y0, i = (y * columns + x) * 3;
            const i00 = (y0 * columns + x0) * 3, i10 = (y0 * columns + x1) * 3;
            const i01 = (y1 * columns + x0) * 3, i11 = (y1 * columns + x1) * 3;
            for (let k = 0; k < 3; k++) {
              const top = dye[i00 + k] * (1 - fx) + dye[i10 + k] * fx;
              const bottom = dye[i01 + k] * (1 - fx) + dye[i11 + k] * fx;
              next[i + k] = (top * (1 - fy) + bottom * fy) * fade;
            }
          }
        }
        [dye, next] = [next, dye];
        // Continuously pour colored ink into the currents at irregular points.
        for (let n = 0; n < sources.length; n++) {
          const s = sources[n], t = elapsed * s.speed + s.phase;
          const u = .5 + .43 * Math.sin(t * .71 + s.lane * 5.7) + .07 * Math.sin(t * 1.9 + s.phase);
          const v = .5 + .33 * Math.sin(t * .93 + s.lane * 7.1) + .1 * Math.cos(t * .57 + s.phase * 1.4);
          const radius = .035 + .018 * (1 + Math.sin(t * 1.7));
          const rx = columns * radius, ry = rows * radius * 1.45;
          const color = palette[n];
          const minX = Math.max(0, Math.floor(u * columns - rx * 3)), maxX = Math.min(columns - 1, Math.ceil(u * columns + rx * 3));
          const minY = Math.max(0, Math.floor(v * rows - ry * 3)), maxY = Math.min(rows - 1, Math.ceil(v * rows + ry * 3));
          for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
            const dx = (x / columns - u) / radius, dy = (y / rows - v) / (radius * 1.45);
            const amount = Math.exp(-(dx * dx + dy * dy) * 1.65) * dt * .66;
            const i = (y * columns + x) * 3;
            for (let k = 0; k < 3; k++) dye[i + k] = Math.min(1, dye[i + k] + color[k] / 255 * amount);
          }
        }
      };
      const paint = () => {
        const data = pixels.data;
        for (let i = 0; i < dye.length; i += 3) {
          const p = (i / 3) * 4;
          // Gentle contrast preserves rich color while letting overlap glow.
          data[p] = Math.min(255, dye[i] * 520);
          data[p + 1] = Math.min(255, dye[i + 1] * 520);
          data[p + 2] = Math.min(255, dye[i + 2] * 520);
          data[p + 3] = 255;
        }
        inkCtx.putImageData(pixels, 0, 0);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.fillStyle = "#070a10"; ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "screen";
        // A soft bloom and a sharper liquid body make the ink feel luminous.
        ctx.save(); ctx.filter = `blur(${Math.max(10, Math.min(width, height) * .055)}px)`;
        ctx.globalAlpha = .78; ctx.drawImage(inkCanvas, -width * .02, -height * .01, width * 1.04, height * 1.02); ctx.restore();
        ctx.globalAlpha = .88; ctx.filter = "none"; ctx.drawImage(inkCanvas, 0, 0, width, height);
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        const shade = ctx.createRadialGradient(width * .5, height * .5, Math.min(width, height) * .13, width * .5, height * .5, Math.max(width, height) * .8);
        shade.addColorStop(0, "rgba(2,4,8,0)"); shade.addColorStop(1, "rgba(2,4,8,.42)");
        ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height);
      };
      const tick = now => {
        frame = 0;
        if (document.hidden) return;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const interval = reduced ? 1000 / 15 : 1000 / 30;
        if (now - last >= interval) {
          const dt = Math.min(.05, last ? (now - last) / 1000 : interval / 1000);
          elapsed += dt * (reduced ? .55 : 1);
          advance(dt); paint(); last = now;
        }
        frame = requestAnimationFrame(tick);
      };
      const start = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(tick); };
      this.resizeObserver = new ResizeObserver(resize); this.resizeObserver.observe(this);
      this.onVisibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
      document.addEventListener("visibilitychange", this.onVisibility);
      window.addEventListener("resize", resize, { passive: true });
      this.onResize = resize;
      this.stop = () => {
        cancelAnimationFrame(frame); frame = 0; this.resizeObserver?.disconnect();
        document.removeEventListener("visibilitychange", this.onVisibility);
        window.removeEventListener("resize", this.onResize);
      };
      resize(); start();
    }
    stop() { this.cleanup?.(); }
    disconnectedCallback() { this.stop(); }
  }
  if (!customElements.get("vaulted-aurora")) customElements.define("vaulted-aurora", VaultedAurora);
})();

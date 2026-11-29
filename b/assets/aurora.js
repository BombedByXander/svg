(() => {
  const COLORS = ["#eaf6ff", "#7fdfff", "#4aa6ff", "#b783ff", "#ff6cae"];
  const SPRITES = [
    [
      ["..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##..."],
      ["..#.....#..", "#..#...#..#", "#.#######.#", "###.###.###", "###########", ".#########.", "..#.....#..", ".#.......#."]
    ],
    [
      ["....####....", ".##########.", "############", "###..##..###", "############", "...##..##...", "..##.##.##..", "##........##"],
      ["....####....", ".##########.", "############", "###..##..###", "############", "..###..###..", ".##..##..##.", "..##....##.."]
    ]
  ];
  const NLINES = 16, NVERT = 18;
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const blueShade = (hue, saturation, lightness) => {
    const s = saturation / 100, l = lightness / 100;
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = l - chroma / 2;
    const sectors = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0] : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma] : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
    return sectors.map(channel => Math.round((channel + m) * 255));
  };
  const palette = COLORS.map(rgb);
  const random = (() => { let seed = 0x51ed270b; return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();

  class VaultedArcade extends HTMLElement {
    connectedCallback() {
      this.stop();
      this.dataset.crucible = "arcade";
      this.replaceChildren();
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "display:block;width:100%;height:100%;";
      const scanlines = document.createElement("div"); scanlines.className = "arcade-scanlines";
      const vignette = document.createElement("div"); vignette.className = "arcade-vignette";
      this.append(canvas, scanlines, vignette);
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      const P = 3, intensity = 1, speed = 1;
      let width = 1, height = 1, dpr = 1, raf = 0, last = 0, time = 0, gridOffset = 0;
      let stars = [], sprites = [];
      const bg = `rgb(${(4 + palette[2][0] * .01) | 0},${(6 + palette[2][1] * .012) | 0},${(10 + palette[2][2] * .018) | 0})`;
      const buildStars = () => {
        stars = [];
        const farCount = Math.min(360, Math.max(12, Math.round(width * height / 2600)));
        for (const [layer, count] of [[2, farCount], [1, Math.round(farCount * .5)], [0, Math.round(farCount * .16)]]) {
          for (let i = 0; i < count; i++) {
            stars.push({ x: random() * width, y: random() * height, layer,
              vy: (layer === 0 ? 34 : layer === 1 ? 18 : 8) * (.75 + random() * .5),
              alpha: layer === 0 ? .85 : layer === 1 ? .6 : .32,
              phase: random() * Math.PI * 2, freq: layer === 0 ? 2.2 + random() * 2.4 : layer === 1 ? 1.2 + random() * 1.6 : 0 });
          }
        }
      };
      const buildSprites = () => {
        const refreshShift = Math.random() * 4;
        sprites = Array.from({ length: 8 }, (_, i) => ({
          // Evenly distribute the first wave so the aliens are visible at startup.
          x: width * (i + .5) / 8,
          y: Math.max(height * .12, 40) + height * (.12 + random() * .38),
          dir: random() < .5 ? 1 : -1, vx: 34 + random() * 34, scale: 1.2 + random() * .32,
          type: random() < .5 ? 0 : 1,
          color: blueShade(198 + i * 4.5 + refreshShift + Math.random() * 1.2, 78 + Math.random() * 16, 56 + Math.random() * 12),
          phase: random() * 10, flap: 1.4 + random() * .9
        }));
      };
      const resize = () => {
        const box = this.getBoundingClientRect(); width = Math.max(1, box.width); height = Math.max(1, box.height);
        dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
        buildStars(); buildSprites(); gridOffset = 0; draw(0, 0, true);
      };
      const block = (x, y, size, color, alpha) => {
        if (alpha <= .01) return;
        ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${Math.min(alpha, 1)})`;
        ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, size, size);
      };
      const drawGrid = offset => {
        const horizon = Math.round(height * .66), floorHeight = height - horizon;
        if (floorHeight <= 4) return;
        const center = width / 2, color = palette[1], thick = Math.max(1, Math.round(P * .6));
        for (let k = 0; k < NLINES; k++) {
          const p = ((k + offset) % NLINES) / NLINES, perspective = p * p, y = horizon + floorHeight * perspective;
          const fade = .12 + .88 * p;
          ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${.06 * fade})`;
          ctx.fillRect(0, Math.round(y), width, thick);
          for (let v = 0; v <= NVERT; v++) {
            const baseX = (v / NVERT) * width * 2 - width * .5, x = center + (baseX - center) * perspective;
            if (x >= -P && x <= width + P) block(x, y, P, color, .16 * fade);
          }
        }
      };
      const draw = (dt, t, frozen = false) => {
        ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
        if (!frozen) gridOffset = (gridOffset + dt * speed * 1.1) % NLINES;
        drawGrid(frozen ? 0 : gridOffset);
        for (const star of stars) {
          if (!frozen) { star.y += star.vy * speed * dt; if (star.y > height + P) star.y -= height + P * 2; }
          const color = palette[star.layer], twinkle = star.freq && !frozen ? .55 + .45 * Math.sin(star.phase + t * star.freq) : .9;
          const alpha = Math.min(star.alpha * twinkle * intensity, 1), x = Math.round(star.x / P) * P, y = Math.round(star.y / P) * P;
          if (star.layer === 0) {
            block(x, y, P, color, alpha); block(x - P, y, P, color, alpha * .7); block(x + P, y, P, color, alpha * .7);
            block(x, y - P, P, color, alpha * .7); block(x, y + P, P, color, alpha * .7);
          } else block(x, y, P, color, alpha);
        }
        for (const s of sprites) {
          const frames = SPRITES[s.type], blockSize = P * 2 * s.scale;
          if (!frozen) {
            s.x += s.vx * s.dir * speed * dt;
            if (s.dir === 1 && s.x > width + 80 || s.dir === -1 && s.x < -80) {
              s.dir = random() < .5 ? 1 : -1; s.type = random() < .5 ? 0 : 1;
              s.vx = 22 + random() * 28; s.y = Math.max(height * .12, 40) + random() * height * .42;
              s.x = s.dir === 1 ? -100 - random() * width * .8 : width + 100 + random() * width * .8;
            }
          }
          const rows = frames[frozen ? 0 : Math.floor(s.phase + t * s.flap) % frames.length];
          const x0 = Math.round(s.x / P) * P, y0 = Math.round(s.y / P) * P;
          const color = s.color;
          const halo = ctx.createRadialGradient(x0 + rows[0].length * blockSize / 2, y0 + rows.length * blockSize / 2, 0,
            x0 + rows[0].length * blockSize / 2, y0 + rows.length * blockSize / 2, 58 * s.scale);
          halo.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},.24)`);
          halo.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
          ctx.fillStyle = halo;
          ctx.fillRect(x0 - 58 * s.scale, y0 - 58 * s.scale, rows[0].length * blockSize + 116 * s.scale, rows.length * blockSize + 116 * s.scale);
          ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},1)`;
          for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) if (rows[r][c] === "#") ctx.fillRect(x0 + c * blockSize, y0 + r * blockSize, blockSize, blockSize);
        }
        ctx.globalCompositeOperation = "source-over";
      };
      const tick = now => {
        raf = 0; if (document.hidden) return;
        const dt = Math.min(.1, last ? (now - last) / 1000 : 1 / 60); last = now; time += dt;
        draw(dt, time); raf = requestAnimationFrame(tick);
      };
      const start = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
      this.observer = new ResizeObserver(resize); this.observer.observe(this); resize();
      this.onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start(); };
      this.onResize = resize;
      document.addEventListener("visibilitychange", this.onVisibility); window.addEventListener("resize", resize, { passive: true }); start();
      this.cleanup = () => { cancelAnimationFrame(raf); this.observer?.disconnect(); document.removeEventListener("visibilitychange", this.onVisibility); window.removeEventListener("resize", this.onResize); };
    }
    stop() { this.cleanup?.(); }
    disconnectedCallback() { this.stop(); }
  }
  if (!customElements.get("vaulted-aurora")) customElements.define("vaulted-aurora", VaultedArcade);
})();

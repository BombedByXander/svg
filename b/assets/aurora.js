(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const palette = [
    [35, 237, 190], [42, 181, 157], [134, 255, 112],
    [93, 145, 255], [171, 113, 255], [255, 103, 164], [255, 156, 115]
  ];
  const rgba = (color, alpha) => `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;

  class VaultedAurora extends HTMLElement {
    connectedCallback() {
      this.stop();
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "display:block;width:100%;height:100%;";
      this.replaceChildren(canvas);
      const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
      if (!ctx) return;

      let width = 1, height = 1, scale = 1, frame = 0, lastFrame = 0, time = 0, running = true;
      const random = Math.random;
      const blobs = Array.from({ length: 9 }, (_, i) => ({
        x: .08 + random() * .84, y: .08 + random() * .84,
        rangeX: .045 + random() * .1, rangeY: .045 + random() * .1,
        radius: .2 + random() * .21, angle: random() * Math.PI * 2,
        rate: .24 + random() * .42, phase: random() * 12,
        color: (i + Math.floor(random() * palette.length)) % palette.length,
        tint: (i + 3) % palette.length,
        gustX: 0, gustY: 0, targetX: 0, targetY: 0, gustIn: random() * 2
      }));
      const particles = Array.from({ length: 126 }, () => ({
        x: random(), y: random(), age: random(), phase: random() * 8,
        speed: .008 + random() * .018, size: .45 + random() * 1.1,
        color: Math.floor(random() * palette.length)
      }));

      const resize = () => {
        const box = this.getBoundingClientRect();
        width = Math.max(1, box.width);
        height = Math.max(1, box.height);
        scale = Math.min(1, (window.devicePixelRatio || 1) * .68, 1100 / width, 760 / height);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        paint(0, 0);
      };
      const paint = (elapsed, dt) => {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#070a0e";
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "screen";

        // Soft, overlapping pigment clouds drift on independent paths.
        for (let i = 0; i < blobs.length; i++) {
          const blob = blobs[i];
          blob.gustIn -= dt;
          if (blob.gustIn <= 0) {
            blob.targetX = (random() - .5) * .1;
            blob.targetY = (random() - .5) * .1;
            blob.gustIn = .8 + random() * 2.7;
          }
          blob.gustX += (blob.targetX - blob.gustX) * Math.min(1, dt * .28);
          blob.gustY += (blob.targetY - blob.gustY) * Math.min(1, dt * .28);
          const angle = elapsed * blob.rate + blob.phase;
          const x = (blob.x + Math.sin(angle) * blob.rangeX + blob.gustX) * width;
          const y = (blob.y + Math.cos(angle * .73) * blob.rangeY + blob.gustY) * height;
          const pulse = .88 + .12 * Math.sin(elapsed * (.22 + blob.rate * .18) + blob.phase);
          const rx = Math.max(width, height) * blob.radius * pulse;
          const ry = rx * (.48 + .28 * (.5 + .5 * Math.sin(angle * .61)));

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(blob.angle + Math.sin(angle * .42) * .22);
          const cloud = ctx.createRadialGradient(0, 0, rx * .025, 0, 0, rx);
          cloud.addColorStop(0, rgba(palette[blob.color], .16));
          cloud.addColorStop(.28, rgba(palette[blob.color], .105));
          cloud.addColorStop(.62, rgba(palette[blob.tint], .045));
          cloud.addColorStop(1, rgba(palette[blob.tint], 0));
          ctx.fillStyle = cloud;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // A second, offset bloom gives each cloud a lopsided liquid edge.
          const offsetX = Math.sin(angle * 1.31) * rx * .24;
          const offsetY = Math.cos(angle * .91) * ry * .25;
          const bloom = ctx.createRadialGradient(offsetX, offsetY, 0, offsetX, offsetY, rx * .56);
          bloom.addColorStop(0, rgba(palette[blob.tint], .105));
          bloom.addColorStop(.52, rgba(palette[blob.color], .045));
          bloom.addColorStop(1, rgba(palette[blob.color], 0));
          ctx.fillStyle = bloom;
          ctx.beginPath();
          ctx.ellipse(offsetX, offsetY, rx * .7, ry * .78, Math.sin(angle) * .17, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Dim, moving flecks travel through the clouds instead of sitting as a star grid.
        for (const particle of particles) {
          const drift = elapsed * particle.speed;
          const x = ((particle.x + drift + Math.sin(elapsed * .21 + particle.phase) * .018) % 1) * width;
          const y = ((particle.y + Math.cos(elapsed * .18 + particle.phase) * .025 + 1) % 1) * height;
          const alpha = .12 + .12 * (.5 + .5 * Math.sin(elapsed * .8 + particle.phase));
          ctx.beginPath();
          ctx.fillStyle = rgba(palette[particle.color], alpha);
          ctx.arc(x, y, particle.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalCompositeOperation = "source-over";
        const shade = ctx.createRadialGradient(width * .5, height * .48, Math.min(width, height) * .12,
          width * .5, height * .48, Math.max(width, height) * .76);
        shade.addColorStop(0, "rgba(3,6,10,0)");
        shade.addColorStop(1, "rgba(3,6,10,.5)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, width, height);
      };
      const tick = now => {
        frame = 0;
        if (!running || document.hidden) return;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const interval = reduced ? 1000 / 15 : 1000 / 30;
        if (now - lastFrame >= interval) {
          const dt = Math.min(.1, lastFrame ? (now - lastFrame) / 1000 : interval / 1000);
          time += dt * (reduced ? .28 : 1);
          paint(time, dt);
          lastFrame = now;
        }
        frame = requestAnimationFrame(tick);
      };
      const start = () => { if (!frame && running && !document.hidden) frame = requestAnimationFrame(tick); };
      this.cancelAnimation = () => { running = false; cancelAnimationFrame(frame); frame = 0; };
      this.resizeObserver = new ResizeObserver(resize);
      this.resizeObserver.observe(this);
      this.onVisibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
      this.onResize = resize;
      document.addEventListener("visibilitychange", this.onVisibility);
      window.addEventListener("resize", resize, { passive: true });
      resize();
      start();
    }
    stop() {
      this.cancelAnimation?.();
      this.resizeObserver?.disconnect();
      if (this.onVisibility) document.removeEventListener("visibilitychange", this.onVisibility);
      if (this.onResize) window.removeEventListener("resize", this.onResize);
    }
    disconnectedCallback() { this.stop(); }
  }
  if (!customElements.get("vaulted-aurora")) customElements.define("vaulted-aurora", VaultedAurora);
})();

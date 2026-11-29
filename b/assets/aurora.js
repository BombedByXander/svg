(() => {
  const colors = ["#5df4d1", "#27c7aa", "#b8ff68", "#6fb7ff", "#d98dff", "#ff8fbd"];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  class VaultedAurora extends HTMLElement {
    connectedCallback() {
      this.stop();
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "display:block;width:100%;height:100%;";
      this.replaceChildren(canvas);

      const context = canvas.getContext("2d", { alpha: true, desynchronized: true });
      if (!context) return;
      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const field = [
        { x: .22, y: .56, spin: 1, radius: .29, tint: 0 },
        { x: .58, y: .39, spin: -1, radius: .25, tint: 3 },
        { x: .84, y: .64, spin: 1, radius: .3, tint: 4 }
      ];
      let width = 1, height = 1, scale = 1, particles = [], stars = [];
      let frame = 0, lastFrame = 0, elapsed = 0, running = true;
      const random = Math.random;
      const makeParticle = (seed = false) => {
        const x = random() * width, y = random() * height;
        return { x, y, history: Array.from({ length: 8 }, () => ({ x, y })),
          speed: 16 + random() * 40, phase: random() * Math.PI * 2,
          wobble: .5 + random() * 1.8, gustX: 0, gustY: 0, gustTargetX: 0, gustTargetY: 0,
          gustTimer: random() * .8, hue: Math.floor(random() * colors.length),
          life: seed ? random() * 1 : .35 + random() * .65 };
      };
      const resize = () => {
        const rect = this.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        scale = Math.min(window.devicePixelRatio || 1, 1.35);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        const count = clamp(Math.round(width * height / 5000), 150, 310);
        particles = Array.from({ length: count }, () => makeParticle(true));
        stars = Array.from({ length: clamp(Math.round(width * height / 11000), 75, 190) }, () => ({
          x: random() * width, y: random() * height, r: .35 + random() * .9,
          a: .1 + random() * .34, p: random() * 8
        }));
        paint(0, true);
      };
      const paint = (time, staticFrame = false) => {
        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";
        for (const star of stars) {
          const twinkle = staticFrame || motion.matches ? 1 : .72 + .28 * Math.sin(time * .0011 + star.p);
          context.beginPath();
          context.fillStyle = `rgba(206,242,221,${star.a * twinkle})`;
          context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
          context.fill();
        }

        // Three soft, offset wells make the current field feel deep rather than banded.
        context.globalCompositeOperation = "screen";
        for (let index = 0; index < field.length; index++) {
          const well = field[index], pulse = staticFrame ? 1 : .92 + .08 * Math.sin(time * .00032 + index * 2.1);
          const x = well.x * width + Math.sin(time * .00017 + index * 4) * width * .035;
          const y = well.y * height + Math.cos(time * .00021 + index * 3) * height * .045;
          const radius = Math.max(width, height) * well.radius * pulse;
          const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
          gradient.addColorStop(0, colors[well.tint] + "40");
          gradient.addColorStop(.32, colors[(well.tint + 1) % colors.length] + "24");
          gradient.addColorStop(1, colors[well.tint] + "00");
          context.fillStyle = gradient;
          context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }

        // Asymmetric orbital filaments spiral around offset magnetic wells.
        for (let index = 0; index < field.length; index++) {
          const well = field[index];
          const cx = well.x * width + Math.sin(time * .00017 + index * 4) * width * .035;
          const cy = well.y * height + Math.cos(time * .00021 + index * 3) * height * .045;
          for (let strand = 0; strand < 4; strand++) {
            const color = colors[(well.tint + strand) % colors.length];
            const phase = time * (.00018 + strand * .000028) * well.spin + strand * 1.61 + index * 2.4;
            const rx = width * (.13 + strand * .035);
            const ry = height * (.19 + strand * .038);
            context.beginPath();
            for (let step = 0; step <= 132; step++) {
              const progress = step / 132;
              const angle = phase + progress * Math.PI * (1.45 + strand * .12);
              const rough = 1 + .075 * Math.sin(angle * 3.2 + phase * .7) + .035 * Math.sin(angle * 7.1 - phase);
              const swell = .93 + progress * .12 + .035 * Math.sin(time * .0004 + strand + index);
              const x = cx + Math.cos(angle) * rx * rough * swell;
              const y = cy + Math.sin(angle) * ry * rough * swell;
              if (step === 0) context.moveTo(x, y); else context.lineTo(x, y);
            }
            context.strokeStyle = color + "17";
            context.lineWidth = strand % 2 ? 7 : 11;
            context.stroke();
            context.strokeStyle = color + (strand % 2 ? "57" : "3d");
            context.lineWidth = strand % 2 ? .72 : 1.05;
            context.stroke();
          }
        }

        // Motes follow a curling, locally turbulent vector field with short light trails.
        context.globalCompositeOperation = "lighter";
        for (const particle of particles) {
          let vx = 8 + Math.sin(particle.y * .004 + time * .00036 + particle.phase) * 17;
          let vy = Math.cos(particle.x * .0032 - time * .00029 + particle.phase) * 12;
          for (const well of field) {
            const dx = particle.x - well.x * width;
            const dy = particle.y - well.y * height;
            const distance = Math.max(34, Math.hypot(dx, dy));
            const reach = Math.max(width, height) * well.radius;
            const influence = Math.exp(-distance / reach);
            const swirl = well.spin * (24 + particle.speed * .65) * influence;
            vx += (-dy / distance) * swirl;
            vy += (dx / distance) * swirl;
            const pulse = Math.sin(distance * .014 - time * .001 + particle.phase) * 5 * influence;
            vx += dx / distance * pulse;
            vy += dy / distance * pulse;
          }
          const turbulence = Math.sin(particle.y * .011 + time * .0009 + particle.phase) * particle.wobble;
          const dt = staticFrame || motion.matches ? 0 : Math.min(.04, (time - lastFrame) / 1000 || 0);
          particle.gustTimer -= dt;
          if (particle.gustTimer <= 0) {
            particle.gustTargetX = (random() - .5) * 34;
            particle.gustTargetY = (random() - .5) * 30;
            particle.gustTimer = .22 + random() * 1.15;
          }
          particle.gustX += (particle.gustTargetX - particle.gustX) * Math.min(1, dt * 1.7);
          particle.gustY += (particle.gustTargetY - particle.gustY) * Math.min(1, dt * 1.7);
          vx += turbulence * 7 + particle.gustX;
          vy += Math.cos(particle.x * .009 - time * .0008 + particle.phase) * particle.wobble * 6 + particle.gustY;
          particle.history.pop();
          particle.history.unshift({ x: particle.x, y: particle.y });
          particle.x += vx * dt;
          particle.y += vy * dt;
          particle.life -= dt * (.035 + particle.speed * .00025);
          if (particle.x < -20 || particle.x > width + 20 || particle.y < -20 || particle.y > height + 20 || particle.life <= 0) {
            Object.assign(particle, makeParticle());
          }
          const alpha = (.13 + particle.life * .18) * (motion.matches ? .55 : 1);
          context.beginPath();
          for (let point = particle.history.length - 1; point >= 0; point--) {
            const sample = particle.history[point];
            if (point === particle.history.length - 1) context.moveTo(sample.x, sample.y);
            else context.lineTo(sample.x, sample.y);
          }
          context.strokeStyle = colors[particle.hue] + Math.round(alpha * 255).toString(16).padStart(2, "0");
          context.lineWidth = .55 + particle.life * .75;
          context.stroke();
          context.beginPath();
          context.fillStyle = colors[particle.hue] + "a8";
          context.arc(particle.x, particle.y, .45 + particle.life * .7, 0, Math.PI * 2);
          context.fill();
        }
        context.globalCompositeOperation = "source-over";
      };
      const tick = now => {
        if (!running || document.hidden) { frame = 0; return; }
        if (motion.matches) {
          if (!lastFrame) paint(now, true);
          frame = 0;
          return;
        }
        if (now - lastFrame >= 32) {
          elapsed += Math.min(.05, (now - (lastFrame || now)) / 1000);
          paint(elapsed * 1000);
          lastFrame = now;
        }
        frame = requestAnimationFrame(tick);
      };
      const start = () => { if (!frame && running && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick); };
      this.cancelAnimation = () => { running = false; cancelAnimationFrame(frame); frame = 0; };
      this.motionQuery = motion;
      this.resizeObserver = new ResizeObserver(resize);
      this.resizeObserver.observe(this);
      this.onVisibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
      this.onMotion = () => { cancelAnimationFrame(frame); frame = 0; paint(elapsed * 1000, motion.matches); start(); };
      document.addEventListener("visibilitychange", this.onVisibility);
      motion.addEventListener?.("change", this.onMotion);
      window.addEventListener("resize", resize, { passive: true });
      this.onResize = resize;
      resize();
      start();
    }

    stop() {
      this.cancelAnimation?.();
      this.resizeObserver?.disconnect();
      if (this.onVisibility) document.removeEventListener("visibilitychange", this.onVisibility);
      if (this.onMotion) this.motionQuery?.removeEventListener?.("change", this.onMotion);
      if (this.onResize) window.removeEventListener("resize", this.onResize);
      if (this.timer) clearInterval(this.timer);
    }

    disconnectedCallback() { this.stop(); }
  }

  if (!customElements.get("vaulted-aurora")) customElements.define("vaulted-aurora", VaultedAurora);
})();

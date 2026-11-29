(() => {
  const vertexSource = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;
  const fragmentSource = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float value = 0.0, amplitude = 0.5;
      mat2 turn = mat2(1.62, 1.18, -1.18, 1.62);
      for (int octave = 0; octave < 4; octave++) {
        value += amplitude * noise(p);
        p = turn * p + vec2(2.7, 8.3);
        amplitude *= 0.5;
      }
      return value;
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution;
      float aspect = u_resolution.x / u_resolution.y;
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      float t = u_time * 0.055;

      vec2 warp = vec2(
        fbm(p * 1.65 + vec2(2.7 + t * 0.42, 5.1 - t * 0.26)),
        fbm(p * 1.65 + vec2(8.2 - t * 0.31, 1.4 + t * 0.37))
      );
      vec2 twist = vec2(
        fbm(p * 3.0 + warp * 2.25 + vec2(1.3 - t * 0.22, 7.4 + t * 0.34)),
        fbm(p * 3.0 + warp * 2.25 + vec2(6.1 + t * 0.29, 2.3 - t * 0.38))
      );
      vec2 fluid = p + (warp - 0.5) * 0.92 + (twist - 0.5) * 0.31;
      float cloud = fbm(fluid * 2.65 + vec2(t * 0.15, -t * 0.11));
      float detail = fbm(fluid * 5.2 + twist * 1.35 + vec2(-t * 0.27, t * 0.19));
      float vapor = fbm(fluid * 3.4 + warp * 1.5 + vec2(2.8 + t * 0.12, 4.1 - t * 0.16));

      vec2 c1 = vec2(-0.38 + 0.12 * sin(t * 0.52), 0.08 + 0.12 * cos(t * 0.39));
      vec2 c2 = vec2(0.18 + 0.14 * sin(t * 0.33 + 1.7), -0.15 + 0.12 * cos(t * 0.47));
      vec2 c3 = vec2(0.55 + 0.08 * cos(t * 0.41 + 2.8), 0.23 + 0.13 * sin(t * 0.36 + 0.9));
      float d1 = length((fluid - c1) * vec2(1.0, 0.87));
      float d2 = length((fluid - c2) * vec2(0.83, 1.0));
      float d3 = length((fluid - c3) * vec2(1.0, 0.92));
      float teal = (1.0 - smoothstep(0.06, 0.86, d1)) * smoothstep(0.32, 0.78, cloud + detail * 0.18);
      float blue = (1.0 - smoothstep(0.04, 0.72, d2)) * smoothstep(0.28, 0.76, vapor + detail * 0.22);
      float rose = (1.0 - smoothstep(0.05, 0.78, d3)) * smoothstep(0.33, 0.8, detail + cloud * 0.19);
      float green = (1.0 - smoothstep(0.1, 0.68, length(fluid - vec2(-0.02, 0.36)))) * smoothstep(0.36, 0.79, vapor);
      float caustic = pow(max(0.0, 1.0 - abs(fbm(fluid * 6.7 + twist * 2.1 + vec2(t * 0.22, -t * 0.17)) - 0.52) * 8.5), 5.0);
      float fine = pow(max(0.0, 1.0 - abs(detail - 0.53) * 9.0), 6.0);

      vec3 color = vec3(0.009, 0.014, 0.023);
      color += teal * vec3(0.015, 0.37, 0.29);
      color += blue * vec3(0.055, 0.16, 0.43);
      color += rose * vec3(0.4, 0.075, 0.25);
      color += green * vec3(0.2, 0.38, 0.075);
      color += caustic * vec3(0.11, 0.28, 0.24) * smoothstep(0.4, 0.78, cloud);
      color += fine * vec3(0.18, 0.14, 0.28) * 0.28;

      float vignette = 1.0 - smoothstep(0.3, 1.15, length((uv - 0.5) * vec2(aspect * 0.76, 1.0)));
      color *= mix(0.48, 1.08, vignette);
      float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.018;
      color += grain;
      color = pow(max(color, 0.0), vec3(0.88));
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  class VaultedAurora extends HTMLElement {
    connectedCallback() {
      this.stop();
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "display:block;width:100%;height:100%;";
      this.replaceChildren(canvas);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      let frame = 0, lastFrame = 0, running = true, width = 1, height = 1;
      let gl = null, program = null, timeLocation = null, sizeLocation = null, fallback = null;

      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power", desynchronized: true });
      if (gl) {
        const vertex = compile(gl.VERTEX_SHADER, vertexSource);
        const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
        if (vertex && fragment) {
          program = gl.createProgram();
          gl.attachShader(program, vertex);
          gl.attachShader(program, fragment);
          gl.linkProgram(program);
          gl.deleteShader(vertex);
          gl.deleteShader(fragment);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            program = null;
          }
        }
      }
      if (program) {
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, "a_position");
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        timeLocation = gl.getUniformLocation(program, "u_time");
        sizeLocation = gl.getUniformLocation(program, "u_resolution");
      } else {
        fallback = canvas.getContext("2d", { alpha: false, desynchronized: true });
      }

      const drawFallback = time => {
        if (!fallback) return;
        fallback.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
        fallback.fillStyle = "#080b11";
        fallback.fillRect(0, 0, width, height);
        const colors = ["#1bd6ae", "#567dff", "#a45cff", "#f25c9b", "#b8ff68"];
        for (let i = 0; i < colors.length; i++) {
          const x = width * (.13 + i * .19) + Math.sin(time * .00015 + i * 1.8) * width * .09;
          const y = height * (.25 + (i % 3) * .25) + Math.cos(time * .00019 + i * 2.1) * height * .14;
          const radius = Math.max(width, height) * (.28 + .05 * Math.sin(time * .00017 + i));
          const gradient = fallback.createRadialGradient(x, y, 0, x, y, radius);
          gradient.addColorStop(0, colors[i] + "65");
          gradient.addColorStop(.45, colors[i] + "23");
          gradient.addColorStop(1, colors[i] + "00");
          fallback.fillStyle = gradient;
          fallback.fillRect(0, 0, width, height);
        }
      };
      const resize = () => {
        const rect = this.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        const scale = Math.min(1, (window.devicePixelRatio || 1) * .78, 1280 / width, 800 / height);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        if (gl && program) {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.useProgram(program);
          gl.uniform2f(sizeLocation, canvas.width, canvas.height);
        }
        render(0, true);
      };
      const render = (time, still = false) => {
        if (gl && program) {
          gl.useProgram(program);
          gl.uniform1f(timeLocation, still || reduced.matches ? 0 : time * .001);
          gl.uniform2f(sizeLocation, canvas.width, canvas.height);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else drawFallback(still || reduced.matches ? 0 : time);
      };
      const tick = now => {
        frame = 0;
        if (!running || document.hidden) return;
        if (reduced.matches) { render(0, true); return; }
        if (now - lastFrame >= 32) {
          render(now);
          lastFrame = now;
        }
        frame = requestAnimationFrame(tick);
      };
      const start = () => {
        if (!frame && running && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
      };
      this.cancelAnimation = () => { running = false; cancelAnimationFrame(frame); frame = 0; };
      this.motionQuery = reduced;
      this.resizeObserver = new ResizeObserver(resize);
      this.resizeObserver.observe(this);
      this.onVisibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
      this.onMotion = () => { cancelAnimationFrame(frame); frame = 0; render(0, reduced.matches); start(); };
      this.onResize = resize;
      document.addEventListener("visibilitychange", this.onVisibility);
      reduced.addEventListener?.("change", this.onMotion);
      window.addEventListener("resize", resize, { passive: true });
      resize();
      start();
    }
    stop() {
      this.cancelAnimation?.();
      this.resizeObserver?.disconnect();
      if (this.onVisibility) document.removeEventListener("visibilitychange", this.onVisibility);
      if (this.onMotion) this.motionQuery?.removeEventListener?.("change", this.onMotion);
      if (this.onResize) window.removeEventListener("resize", this.onResize);
    }
    disconnectedCallback() { this.stop(); }
  }
  if (!customElements.get("vaulted-aurora")) customElements.define("vaulted-aurora", VaultedAurora);
})();

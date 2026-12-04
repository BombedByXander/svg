(() => {
  "use strict";

  const COMPLETE_KEY = "vaulted-first-run-v1";
  const SETTINGS_KEY = "10ednm8";
  const ASSET_ROOT = new URL("./", document.currentScript?.src || new URL("assets/vaulted-first-run.js", location.origin + "/").href).href;
  const WALLPAPERS = [
    { name: "Sunset Alps", file: "sunset-alps.jpg", thumb: "sunset-alps.jpg" },
    { name: "Green Canopy", file: "green-leaves.jpg", thumb: "green-leaves.jpg" },
    { name: "Mavericks", file: "mavericks.jpg", thumb: "mavericks.jpg" },
    { name: "Lofoten", file: "lofoten.jpg", thumb: "lofoten.jpg" },
  ];
  const ENGINES = [
    { id: "brave", name: "Brave", note: "Private search, by default" },
    { id: "duckduckgo", name: "DuckDuckGo", note: "Search without tracking" },
    { id: "google", name: "Google", note: "A familiar search experience" },
    { id: "bing", name: "Bing", note: "Microsoft search" },
    { id: "startpage", name: "Startpage", note: "Google results, more privacy" },
    { id: "ecosia", name: "Ecosia", note: "Search and support reforestation" },
  ];
  const COLORS = ["#c9b4ff", "#a9c8ff", "#f0a9ca", "#e8a77c", "#8fcbb8", "#e9d38a"];
  let shadow = null;
  let state = { step: 0, accent: COLORS[0], background: WALLPAPERS[0], backgroundTouched: false, engine: "brave" };
  let overlay = null;
  let accentStyleInstalled = false;

  // Keep a reference to the app's closed shadow root so its sidebar can inherit the chosen tint.
  const attachShadow = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (options) {
    const root = attachShadow.call(this, options);
    if (this.id === "_jig29al") shadow = root;
    return root;
  };

  const readSettings = () => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem("cherri_settings");
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  };

  const tintSidebar = () => {
    if (!shadow) return;
    const sidebar = shadow.querySelector(".vaulted-topnav");
    if (!sidebar) return;
    if (overlay) {
      shadow.host.style.setProperty("--accent", state.accent, "important");
      shadow.host.style.setProperty("--accent-2", state.accent, "important");
      shadow.host.style.setProperty("--accent-glow", `color-mix(in srgb, ${state.accent} 32%, transparent)`, "important");
    }
    const glassHost = sidebar.querySelector(":scope > .vaulted-reactbits-glass-host");
    if (glassHost) { window.VaultedReactBitsSurfaces?.unmount?.(glassHost); glassHost.remove(); }
    shadow.host.style.setProperty("position", "fixed", "important");
    shadow.host.style.setProperty("inset", "0", "important");
    shadow.host.style.setProperty("width", "100vw", "important");
    shadow.host.style.setProperty("height", "100dvh", "important");
    shadow.host.style.setProperty("margin", "0", "important");
    shadow.host.style.setProperty("padding", "0", "important");
    const collapsed = sidebar.classList.contains("vaulted-sidebar-collapsed");
    const sidebarWidth = collapsed ? "72px" : "240px";
    const shell = shadow.querySelector(".glass-shell.vaulted-topnav-shell");
    if (shell) {
      shell.style.setProperty("position", "fixed", "important");
      shell.style.setProperty("inset", "0", "important");
      shell.style.setProperty("display", "grid", "important");
      const toolbarHeight = matchMedia("(max-width:680px)").matches ? "41px" : "49px";
      shell.style.setProperty("grid-template-rows", `${toolbarHeight} minmax(0,1fr)`, "important");
      shell.style.setProperty("grid-template-columns", `${sidebarWidth} minmax(0,1fr)`, "important");
      shell.style.setProperty("width", "100%", "important");
      shell.style.setProperty("height", "100dvh", "important");
      shell.style.setProperty("margin", "0", "important");
      shell.style.setProperty("padding", "0", "important");
      shell.style.setProperty("gap", "0", "important");
      shell.style.setProperty("border-radius", "14px", "important");
      shell.style.setProperty("overflow", "hidden", "important");
      shell.style.setProperty("box-sizing", "border-box", "important");
      shell.style.setProperty("background", "transparent", "important");
    }
    const toolbar = shadow.querySelector(".vaulted-browser-toolbar");
    if (toolbar) {
      toolbar.style.setProperty("grid-area", "1 / 1 / 2 / 3", "important");
      const toolbarHeight = matchMedia("(max-width:680px)").matches ? "41px" : "49px";
      toolbar.style.setProperty("height", toolbarHeight, "important");
      toolbar.style.setProperty("min-height", toolbarHeight, "important");
      toolbar.style.setProperty("max-height", toolbarHeight, "important");
      toolbar.style.setProperty("margin", "0", "important");
      toolbar.style.setProperty("top", "0", "important");
      toolbar.style.setProperty("transform", "none", "important");
      toolbar.style.setProperty("border-radius", "0", "important");
      toolbar.style.setProperty("background", "color-mix(in srgb, var(--accent) 12%, var(--bg-1-base) 18%)", "important");
      toolbar.style.setProperty("background-image", "none", "important");
      toolbar.style.setProperty("backdrop-filter", "blur(20px) saturate(1.18)", "important");
      toolbar.style.setProperty("-webkit-backdrop-filter", "blur(20px) saturate(1.18)", "important");
      toolbar.style.setProperty("box-shadow", "none", "important");
    }
    sidebar.style.setProperty("grid-area", "2 / 1 / 3 / 2", "important");
    sidebar.style.setProperty("width", sidebarWidth, "important");
    sidebar.style.setProperty("min-width", sidebarWidth, "important");
    sidebar.style.setProperty("max-width", sidebarWidth, "important");
    sidebar.style.setProperty("flex-basis", sidebarWidth, "important");
    sidebar.style.setProperty("align-self", "stretch", "important");
    sidebar.style.setProperty("margin", "0", "important");
    sidebar.style.setProperty("transform", "none", "important");
    sidebar.style.setProperty("border", "0", "important");
    sidebar.style.setProperty("border-right", "0", "important");
    sidebar.style.setProperty("border-radius", "0", "important");
    sidebar.style.setProperty("box-shadow", "none", "important");
    sidebar.style.setProperty("background", "color-mix(in srgb, var(--accent) 22%, var(--bg-1-base) 6%)", "important");
    sidebar.style.setProperty("backdrop-filter", "blur(22px) saturate(1.15)", "important");
    sidebar.style.setProperty("-webkit-backdrop-filter", "blur(22px) saturate(1.15)", "important");
    const pageInset = shadow.querySelector(".vaulted-page-inset");
    const urlbar = shadow.querySelector(".vaulted-urlbar");
    if (urlbar) {
      urlbar.style.setProperty("background", "color-mix(in srgb, var(--accent) 10%, var(--bg-2-base) 18%)", "important");
      urlbar.style.setProperty("background-image", "none", "important");
      urlbar.style.setProperty("backdrop-filter", "blur(20px) saturate(1.18)", "important");
      urlbar.style.setProperty("-webkit-backdrop-filter", "blur(20px) saturate(1.18)", "important");
      urlbar.style.setProperty("color", "var(--bright-text)", "important");
    }
    if (pageInset) {
      pageInset.style.setProperty("grid-area", "2 / 2 / 3 / 3", "important");
      pageInset.style.setProperty("margin", "0", "important");
      pageInset.style.setProperty("padding", "0", "important");
      pageInset.style.setProperty("min-width", "0", "important");
      pageInset.style.setProperty("min-height", "0", "important");
    }
    const scene = shadow.querySelector(".vaulted-home-scene");
    if (scene) {
      scene.style.setProperty("background", "transparent", "important");
      const arcade = scene.querySelector("vaulted-aurora");
      if (arcade) arcade.style.setProperty("display", "none", "important");
    }
    if (!accentStyleInstalled) {
      const rules = document.createElement("style");
      rules.textContent = `
        :host, :host * { scrollbar-color: color-mix(in srgb,var(--accent) 64%,transparent) transparent; }
        :host *::-webkit-scrollbar-thumb { background: color-mix(in srgb,var(--accent) 64%,transparent)!important; border-radius:999px!important; }
        :host *::-webkit-scrollbar-thumb:hover { background:var(--accent)!important; }
        .vaulted-sidebar-tab.is-active,.vaulted-sidebar-tab.is-active>button:first-child { border-color:var(--accent)!important; background:color-mix(in srgb,var(--accent) 24%,var(--bg-2-base))!important; box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 24%,transparent)!important; }
        .vaulted-sidebar-heading button { border-color:color-mix(in srgb,var(--accent) 48%,transparent)!important; background:var(--accent)!important; color:#111!important; }
        .vaulted-nav-item>button[aria-current="page"] { border-color:color-mix(in srgb,var(--accent) 42%,transparent)!important; background:color-mix(in srgb,var(--accent) 14%,transparent)!important; color:var(--bright-text)!important; box-shadow:inset 3px 0 var(--accent)!important; }
        .vaulted-nav-item>button:hover { border-color:color-mix(in srgb,var(--accent) 28%,transparent)!important; color:var(--bright-text)!important; }
        .vaulted-topnav { border:0!important; border-right:0!important; outline:0!important; box-shadow:none!important; }
        :host(.vaulted-home-active.vaulted-home-active) .vaulted-topnav>.vaulted-reactbits-glass-host { display:none!important; }
        :host .glass-shell.glass-shell.vaulted-topnav-shell>.vaulted-topnav.vaulted-topnav,
        :host(.vaulted-home-active.vaulted-home-active) .glass-shell.glass-shell.vaulted-topnav-shell>.vaulted-topnav.vaulted-topnav { background:color-mix(in srgb,var(--accent) 22%,var(--bg-1-base) 6%)!important; background-image:none!important; -webkit-backdrop-filter:blur(22px) saturate(1.15)!important; backdrop-filter:blur(22px) saturate(1.15)!important; }
        :host .glass-shell.glass-shell.vaulted-topnav-shell>.vaulted-browser-toolbar.vaulted-browser-toolbar,
        :host(.vaulted-home-active.vaulted-home-active) .glass-shell.glass-shell.vaulted-topnav-shell>.vaulted-browser-toolbar.vaulted-browser-toolbar { background:color-mix(in srgb,var(--accent) 12%,var(--bg-1-base) 18%)!important; background-image:none!important; -webkit-backdrop-filter:blur(20px) saturate(1.18)!important; backdrop-filter:blur(20px) saturate(1.18)!important; box-shadow:none!important; }
        @media(min-width:601px){.vaulted-browser-toolbar .vaulted-urlbar.vaulted-urlbar{left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;width:min(420px,38vw)!important;min-width:0!important;max-width:calc(100% - 220px)!important;border-radius:16px!important}}
        @media(max-width:600px){.vaulted-browser-toolbar .vaulted-urlbar.vaulted-urlbar{position:relative!important;left:auto!important;top:auto!important;transform:none!important;width:auto!important;min-width:0!important;max-width:none!important;flex:1 1 auto!important;border-radius:16px!important}}
        .vaulted-topnav-shell>.vaulted-home-scene { background:transparent!important; }
        .vaulted-home-scene>vaulted-aurora { display:none!important; }
        .vaulted-page-inset>.relative.flex.min-h-0.flex-1 { background:none!important; }
        .vaulted-page-frame { display:none!important; }
        .vaulted-page-surface { border-radius:14px!important; }
        .vaulted-topnav-shell::after { content:none!important; display:none!important; }
        .vaulted-sidebar-collapse:hover { border-color:var(--accent)!important; }
        .vaulted-urlbar:focus-within,#f.searchbar:focus-within,.home-search:focus-within { border-color:var(--accent)!important; box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 20%,transparent)!important; }
        .vaulted-browser-toolbar button:hover { color:var(--accent)!important; }
      `;
      shadow.append(rules);
      accentStyleInstalled = true;
    }
  };

  const savePreferences = () => {
    const current = readSettings();
    const next = {
      ...current,
      theme: "custom",
      themeDefaultVersion: 5,
      customTheme: { ...current.customTheme, mode: "dark", accent: state.accent },
      background: state.backgroundTouched ? {
        ...current.background,
        type: "image",
        value: `${ASSET_ROOT}wallpapers/${state.background.file}`,
        blur: 0,
        opacity: 100,
      } : (current.background || { type: "none", value: "", blur: 0, opacity: 100 }),
      searchEngine: state.engine,
    };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch { /* The app will still use the current preview for this session. */ }
    tintSidebar();
  };

  const style = document.createElement("style");
  style.textContent = `
    .vfr-overlay{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:rgba(5,5,7,.38);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:Lexend,Inter,ui-sans-serif,system-ui,sans-serif;color:#f4f3f7}
    .vfr-panel{width:min(560px,100%);max-height:min(690px,calc(100dvh - 44px));display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.13);border-radius:23px;background:rgba(25,24,27,.94);box-shadow:0 26px 90px rgba(0,0,0,.52),inset 0 1px rgba(255,255,255,.06)}
    .vfr-head{padding:20px 22px 0}.vfr-progress{display:flex;gap:7px}.vfr-progress span{height:3px;flex:1;border-radius:9px;background:rgba(255,255,255,.11)}.vfr-progress span.on{background:#e9e7eb}
    .vfr-steps{display:flex;gap:28px;margin-top:10px;color:#77747d;font-size:11px}.vfr-steps .on{color:#f1eff4}
    .vfr-content{overflow:auto;padding:21px 22px 24px}.vfr-eyebrow{margin:0 0 5px;color:#92909a;font-size:11px;letter-spacing:.02em}.vfr-title{margin:0;font-size:24px;line-height:1.2;font-weight:600;letter-spacing:-.045em}.vfr-subtitle{margin:7px 0 21px;color:#a4a1aa;font-size:13px;line-height:1.55}.vfr-label{margin:0 0 9px;color:#aaa7b0;font-size:11px}
    .vfr-colors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.vfr-color{position:relative;display:grid;gap:9px;text-align:left;padding:10px;border-radius:14px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.025);color:inherit;cursor:pointer}.vfr-color:hover,.vfr-wall:hover,.vfr-engine:hover{background:rgba(255,255,255,.07)}.vfr-color.sel,.vfr-wall.sel,.vfr-engine.sel{border-color:rgba(255,255,255,.84);box-shadow:0 0 0 1px rgba(255,255,255,.16)}.vfr-preview{height:38px;border-radius:8px;background:#0f0f12;padding:9px;display:grid;gap:5px}.vfr-preview:before,.vfr-preview:after{content:"";height:5px;border-radius:9px;background:rgba(255,255,255,.18);width:78%}.vfr-preview:after{width:53%;background:var(--swatch)}.vfr-dot{position:absolute;top:20px;left:20px;width:10px;height:10px;border-radius:50%;background:var(--swatch);box-shadow:0 0 13px color-mix(in srgb,var(--swatch),transparent 35%)}.vfr-color-name{font-size:12px;color:#c4c1c9}.vfr-custom{display:flex;align-items:center;gap:11px;margin-top:12px;padding:10px 12px;border:1px solid rgba(255,255,255,.09);border-radius:13px;color:#b6b3bc;font-size:12px}.vfr-custom input{width:34px;height:30px;border:0;padding:0;background:transparent;cursor:pointer}
    .vfr-wallpapers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.vfr-wall{padding:5px;border-radius:15px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.025);color:#eee;cursor:pointer;text-align:left}.vfr-wall img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;background:#111}.vfr-wall span{display:block;padding:8px 5px 5px;font-size:12px}
    .vfr-engines{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.vfr-engine{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid rgba(255,255,255,.09);border-radius:13px;background:rgba(255,255,255,.025);color:#eee;text-align:left;cursor:pointer}.vfr-radio{width:14px;height:14px;flex:none;margin-top:2px;border:1px solid #777;border-radius:50%}.vfr-engine.sel .vfr-radio{border:4px solid #eee}.vfr-engine b{display:block;font-size:12px;font-weight:550}.vfr-engine small{display:block;margin-top:3px;color:#8f8c95;font-size:10px;line-height:1.4}
    .vfr-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 20px;border-top:1px solid rgba(255,255,255,.08)}.vfr-footnote{color:#85818b;font-size:11px}.vfr-actions{display:flex;gap:8px}.vfr-btn{border:0;border-radius:11px;padding:10px 18px;font:inherit;font-size:12px;font-weight:500;cursor:pointer}.vfr-back{background:transparent;color:#c5c2ca}.vfr-next{background:#efedf1;color:#17161a}.vfr-next:hover{filter:brightness(.92)}
    @media(max-width:480px){.vfr-overlay{padding:12px}.vfr-panel{max-height:calc(100dvh - 24px);border-radius:19px}.vfr-head{padding:17px 17px 0}.vfr-content{padding:19px 17px}.vfr-steps{gap:17px}.vfr-title{font-size:22px}.vfr-colors{grid-template-columns:repeat(2,minmax(0,1fr))}.vfr-foot{padding:12px 15px}.vfr-footnote{max-width:150px;line-height:1.4}}
    @media(prefers-reduced-motion:reduce){.vfr-overlay *{scroll-behavior:auto!important}}
  `;
  document.head.append(style);

  function render() {
    const steps = ["look", "background", "engine"];
    const stepMarkup = state.step === 0
      ? `<p class="vfr-label">theme color</p><div class="vfr-colors">${COLORS.map((color, i) => `<button class="vfr-color ${state.accent.toLowerCase() === color ? "sel" : ""}" type="button" data-color="${color}" style="--swatch:${color}" aria-label="${["Lilac", "Blue", "Rose", "Amber", "Sage", "Sand"][i]} theme"><span class="vfr-preview"></span><i class="vfr-dot"></i><span class="vfr-color-name">${["Lilac", "Blue", "Rose", "Amber", "Sage", "Sand"][i]}</span></button>`).join("")}</div><label class="vfr-custom">Choose any color<input type="color" value="${state.accent}" aria-label="Choose any theme color"></label>`
      : state.step === 1
        ? `<p class="vfr-label">wallpaper</p><div class="vfr-wallpapers">${WALLPAPERS.map((wallpaper) => `<button class="vfr-wall ${state.background.file === wallpaper.file ? "sel" : ""}" type="button" data-wall="${wallpaper.file}" aria-label="Choose ${wallpaper.name} wallpaper"><img src="${ASSET_ROOT}wallpapers/thumbs/${wallpaper.thumb}" alt=""><span>${wallpaper.name}</span></button>`).join("")}</div>`
        : `<p class="vfr-label">search engine</p><div class="vfr-engines">${ENGINES.map((engine) => `<button class="vfr-engine ${state.engine === engine.id ? "sel" : ""}" type="button" data-engine="${engine.id}" aria-pressed="${state.engine === engine.id}"><i class="vfr-radio"></i><span><b>${engine.name}</b><small>${engine.note}</small></span></button>`).join("")}</div>`;
    const titles = ["Pick your look", "Pick a background", "Pick a search engine"];
    const descriptions = ["Choose an accent color for your search bar, buttons, and browser controls.", "Set the scene with one of these wallpapers. You can change it any time in Settings.", "Choose the search engine Vaulted uses when you search from the home bar."];
    overlay.innerHTML = `<section class="vfr-panel" role="dialog" aria-modal="true" aria-labelledby="vfr-title"><header class="vfr-head"><div class="vfr-progress">${steps.map((_, i) => `<span class="${i <= state.step ? "on" : ""}"></span>`).join("")}</div><div class="vfr-steps">${steps.map((name, i) => `<span class="${i === state.step ? "on" : ""}">${name}</span>`).join("")}</div></header><main class="vfr-content"><p class="vfr-eyebrow">WELCOME TO VAULTED</p><h1 class="vfr-title" id="vfr-title">${titles[state.step]}</h1><p class="vfr-subtitle">${descriptions[state.step]}</p>${stepMarkup}</main><footer class="vfr-foot"><span class="vfr-footnote">Your choices can be changed later in Settings.</span><div class="vfr-actions">${state.step ? `<button class="vfr-btn vfr-back" type="button" data-back>Back</button>` : ""}<button class="vfr-btn vfr-next" type="button" data-next>${state.step === 2 ? "Finish" : "Next"}</button></div></footer></section>`;
    overlay.querySelectorAll("[data-color]").forEach((button) => button.addEventListener("click", () => {
      state.accent = button.dataset.color; savePreferences(); render();
    }));
    overlay.querySelector('input[type="color"]')?.addEventListener("input", (event) => {
      state.accent = event.target.value;
      overlay.querySelectorAll("[data-color]").forEach((button) => button.classList.remove("sel"));
      savePreferences();
    });
    overlay.querySelectorAll("[data-wall]").forEach((button) => button.addEventListener("click", () => {
      state.background = WALLPAPERS.find((item) => item.file === button.dataset.wall) || WALLPAPERS[0]; state.backgroundTouched = true; savePreferences(); render();
    }));
    overlay.querySelectorAll("[data-engine]").forEach((button) => button.addEventListener("click", () => {
      state.engine = button.dataset.engine; savePreferences(); render();
    }));
    overlay.querySelector("[data-back]")?.addEventListener("click", () => { state.step -= 1; render(); });
    overlay.querySelector("[data-next]")?.addEventListener("click", () => {
      if (state.step === 1) state.backgroundTouched = true;
      if (state.step < 2) { state.step += 1; render(); return; }
      savePreferences();
      try { localStorage.setItem(COMPLETE_KEY, "1"); } catch {}
      location.reload();
    });
  }

  function start() {
    const current = readSettings();
    const savedAccent = current.customTheme?.accent || "";
    const computedAccent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    state.accent = /^#[\da-f]{6}$/i.test(savedAccent) ? savedAccent
      : /^#[\da-f]{6}$/i.test(computedAccent) ? computedAccent : COLORS[0];
    state.engine = ENGINES.some((item) => item.id === current.searchEngine) ? current.searchEngine : "brave";
    const savedBackground = current.background?.value || "";
    state.background = WALLPAPERS.find((item) => savedBackground.endsWith(item.file)) || WALLPAPERS[0];
    const observer = new MutationObserver(() => {
      if (!shadow?.querySelector(".vaulted-topnav")) return;
      tintSidebar();
      observer.disconnect();
    });
    const checkRoot = () => {
      if (!shadow) return false;
      if (shadow.querySelector(".vaulted-topnav")) { tintSidebar(); return true; }
      observer.observe(shadow, { subtree: true, childList: true });
      return false;
    };
    if (!checkRoot()) {
      const timer = setInterval(() => { if (checkRoot()) clearInterval(timer); }, 100);
      setTimeout(() => { clearInterval(timer); observer.disconnect(); }, 15000);
    }
    window.addEventListener("cherri:settings", () => requestAnimationFrame(tintSidebar));
    try { if (localStorage.getItem(COMPLETE_KEY)) return; } catch {}
    overlay = document.createElement("div");
    overlay.className = "vfr-overlay";
    overlay.addEventListener("keydown", (event) => { if (event.key === "Escape") event.stopPropagation(); });
    document.body.append(overlay);
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start, 450), { once: true });
  else setTimeout(start, 450);
})();

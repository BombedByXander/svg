(() => {
  const STORE = "vaulted-solar-screen-assistant-v1";
  const API = "https://text.pollinations.ai/openai";
  const MODEL = "openai-large";
  const state = {
    stream: null,
    video: null,
    visible: false,
    pinned: false,
    busy: false,
    messages: [],
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "{}");
    state.pinned = saved.pinned === true;
    state.visible = state.pinned;
    state.messages = Array.isArray(saved.messages)
      ? saved.messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string").slice(-40)
      : [];
  } catch {}

  const icon = (name) => {
    const paths = {
      screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
      pin: '<path d="m16 3 5 5-4 1-4 4-1 5-3-3-5 5-2-2 5-5-3-3 5-1 4-4z"/>',
      stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
      close: '<path d="m18 6-12 12M6 6l12 12"/>',
      send: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths[name] || "";
    return svg;
  };

  const persist = () => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ pinned: state.pinned, messages: state.messages.slice(-40) }));
    } catch {}
  };
  const makeButton = (label, className, graphic, action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.append(graphic, document.createTextNode(label));
    button.addEventListener("click", action);
    return button;
  };

  function addStyles() {
    if (document.getElementById("va-screen-assistant-style")) return;
    const style = document.createElement("style");
    style.id = "va-screen-assistant-style";
    style.textContent = `
      .va-screen-tools{display:flex;gap:8px;align-items:center;margin-top:12px}
      .va-screen-share{display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:0 13px;border:1px solid color-mix(in srgb,var(--accent,#a99aff) 38%,transparent);border-radius:10px;background:color-mix(in srgb,var(--accent,#a99aff) 12%,var(--bg-2,#171923));color:var(--bright-text,#fff);font:600 12px/1 system-ui,sans-serif;cursor:pointer}
      .va-screen-share:hover{background:color-mix(in srgb,var(--accent,#a99aff) 20%,var(--bg-2,#171923))}
      .va-screen-share svg,.va-screen-panel svg{width:16px;height:16px;flex:none}
      .va-screen-panel{position:fixed;z-index:2147483000;right:18px;top:86px;width:min(390px,calc(100vw - 24px));height:min(620px,calc(100dvh - 110px));display:flex;flex-direction:column;overflow:hidden;border:1px solid #ffffff25;border-radius:16px;background:color-mix(in srgb,#11131b 92%,transparent);color:#f5f4f8;box-shadow:0 22px 70px #0009;backdrop-filter:blur(24px);font:14px/1.45 system-ui,sans-serif}
      .va-screen-panel[hidden]{display:none}
      .va-screen-panel-head{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;border-bottom:1px solid #ffffff16}
      .va-screen-panel-title{min-width:0;flex:1;font-weight:650;font-size:13px;letter-spacing:.01em}
      .va-screen-panel-state{display:flex;align-items:center;gap:6px;color:#aaa8b4;font-size:11px;white-space:nowrap}
      .va-screen-dot{width:7px;height:7px;border-radius:50%;background:#85818e}.va-screen-dot.live{background:#ef7095;box-shadow:0 0 10px #ef709577}
      .va-screen-icon-button{display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid #ffffff1d;border-radius:9px;background:#ffffff08;color:#dedce6;cursor:pointer}
      .va-screen-icon-button:hover{background:#ffffff17}.va-screen-pin.is-pinned{color:#d1c4ff;border-color:#a99aff77;background:#a99aff19}
      .va-screen-panel-status{padding:10px 14px;color:#b1afbb;font-size:11px;border-bottom:1px solid #ffffff10}
      .va-screen-panel-status strong{color:#efb1c3;font-weight:600}
      .va-screen-feed{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:14px}
      .va-screen-empty{margin:auto;max-width:260px;text-align:center;color:#aaa8b4;font-size:12px}
      .va-screen-empty b{display:block;margin-bottom:7px;color:#f5f4f8;font-size:14px}
      .va-screen-msg{max-width:90%;padding:10px 12px;border:1px solid #ffffff14;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}
      .va-screen-msg.user{align-self:flex-end;background:#a99aff20;border-color:#a99aff38}.va-screen-msg.assistant{align-self:flex-start;background:#ffffff09}
      .va-screen-composer{display:flex;align-items:center;gap:8px;padding:10px;border-top:1px solid #ffffff16}
      .va-screen-composer input{min-width:0;flex:1;height:42px;padding:0 12px;border:1px solid #ffffff20;border-radius:10px;outline:0;background:#090a0f;color:#f5f4f8;font:13px system-ui,sans-serif}
      .va-screen-composer input:focus{border-color:#a99aff88}.va-screen-composer input::placeholder{color:#96939f}
      .va-screen-send{display:grid;place-items:center;width:42px;height:42px;border:0;border-radius:10px;background:#c0b3ff;color:#171320;cursor:pointer}.va-screen-send:disabled{opacity:.45;cursor:wait}
      .va-screen-panel-foot{padding:0 14px 12px;color:#85818e;font-size:10px}
      @media(max-width:600px){.va-screen-panel{right:8px;top:auto;bottom:8px;width:calc(100vw - 16px);height:min(68dvh,560px)}}
    `;
    document.head.append(style);
  }

  function panel() {
    let el = document.getElementById("va-screen-assistant");
    if (el) return el;
    addStyles();
    el = document.createElement("aside");
    el.id = "va-screen-assistant";
    el.className = "va-screen-panel";
    el.setAttribute("aria-label", "Pinned solar.AI screen conversation");
    el.innerHTML = `<header class="va-screen-panel-head"><div class="va-screen-panel-title">solar.AI <span style="color:#a9a5b4;font-weight:450">· Screen helper</span></div><div class="va-screen-panel-state"><i class="va-screen-dot"></i><span></span></div><button type="button" class="va-screen-icon-button va-screen-pin" title="Pin across Vaulted tabs" aria-label="Pin across Vaulted tabs"></button><button type="button" class="va-screen-icon-button va-screen-stop" title="Stop screen sharing" aria-label="Stop screen sharing"></button><button type="button" class="va-screen-icon-button va-screen-close" title="Close panel" aria-label="Close panel"></button></header><div class="va-screen-panel-status"></div><div class="va-screen-feed" role="log" aria-live="polite"></div><form class="va-screen-composer"><input aria-label="Ask about your screen" placeholder="Ask about what's on screen…" autocomplete="off"><button class="va-screen-send" type="submit" aria-label="Ask solar.AI"></button></form><div class="va-screen-panel-foot">Only a still frame is sent when you ask. Stop sharing any time.</div>`;
    el.querySelector(".va-screen-pin").append(icon("pin"));
    el.querySelector(".va-screen-stop").append(icon("stop"));
    el.querySelector(".va-screen-close").append(icon("close"));
    el.querySelector(".va-screen-send").append(icon("send"));
    el.querySelector(".va-screen-pin").addEventListener("click", () => {
      state.pinned = !state.pinned;
      state.visible = state.pinned || state.visible;
      persist();
      render();
    });
    el.querySelector(".va-screen-stop").addEventListener("click", stopSharing);
    el.querySelector(".va-screen-close").addEventListener("click", () => {
      state.visible = false;
      state.pinned = false;
      persist();
      render();
    });
    el.querySelector("form").addEventListener("submit", ask);
    document.body.append(el);
    return el;
  }

  function render() {
    const el = panel();
    el.hidden = !state.visible;
    const live = Boolean(state.stream?.getVideoTracks().some((t) => t.readyState === "live"));
    el.querySelector(".va-screen-dot").classList.toggle("live", live);
    el.querySelector(".va-screen-panel-state span").textContent = live ? "Sharing" : "Not sharing";
    const pin = el.querySelector(".va-screen-pin");
    pin.classList.toggle("is-pinned", state.pinned);
    pin.title = state.pinned ? "Unpin panel" : "Pin across Vaulted tabs";
    pin.setAttribute("aria-label", pin.title);
    el.querySelector(".va-screen-stop").disabled = !live;
    el.querySelector(".va-screen-stop").style.opacity = live ? "1" : ".4";
    el.querySelector(".va-screen-panel-status").innerHTML = live
      ? "Your screen is available to solar.AI. Ask a question to send the current frame. <strong>Pin this panel</strong> to keep it over other Vaulted tabs."
      : "Screen sharing is off. Start it again from the solar.AI page; your chat is saved here.";
    const feed = el.querySelector(".va-screen-feed");
    feed.replaceChildren();
    if (!state.messages.length) {
      const empty = document.createElement("div");
      empty.className = "va-screen-empty";
      empty.innerHTML = "<b>Ask about what you're looking at</b>Share a tab, window, or entire screen. solar.AI reads a fresh snapshot only when you send a question.";
      feed.append(empty);
    }
    for (const message of state.messages) {
      const bubble = document.createElement("div");
      bubble.className = `va-screen-msg ${message.role}`;
      bubble.textContent = message.text;
      feed.append(bubble);
    }
    feed.scrollTop = feed.scrollHeight;
    const input = el.querySelector("input");
    el.querySelector(".va-screen-send").disabled = state.busy || !live;
    input.disabled = state.busy || !live;
    input.placeholder = live ? "Ask about what's on screen…" : "Start sharing from solar.AI first…";
  }

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      alert("Screen sharing needs a supported browser and a secure connection (HTTPS).");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      state.stream = stream;
      state.video = video;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        state.stream = null;
        state.video = null;
        render();
      }, { once: true });
      state.visible = true;
      state.messages.push({ role: "assistant", text: "Screen sharing is on. You can ask me about what’s visible. Pin this chat if you want it to stay over your other Vaulted tabs." });
      persist();
      render();
    } catch (error) {
      state.stream?.getTracks().forEach((track) => track.stop());
      state.stream = null;
      state.video = null;
      render();
      if (error?.name !== "AbortError" && error?.name !== "NotAllowedError") {
        alert(`Could not start screen sharing: ${error?.message || "Please try again."}`);
      }
    }
  }

  function stopSharing() {
    state.stream?.getTracks().forEach((track) => track.stop());
    state.stream = null;
    state.video = null;
    render();
  }

  function captureFrame() {
    const video = state.video;
    if (!video || !video.videoWidth || !video.videoHeight) throw new Error("The shared screen is not ready yet. Try again in a moment.");
    const scale = Math.min(1, 1280 / video.videoWidth, 800 / video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.getContext("2d", { alpha: false }).drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.76);
  }

  async function ask(event) {
    event.preventDefault();
    const el = panel();
    const input = el.querySelector("input");
    const question = input.value.trim();
    if (!question || state.busy || !state.stream) return;
    let image;
    try { image = captureFrame(); } catch (error) {
      state.messages.push({ role: "assistant", text: error.message });
      render();
      persist();
      return;
    }
    state.messages.push({ role: "user", text: question }, { role: "assistant", text: "Looking at the shared screen…", pending: true });
    input.value = "";
    state.busy = true;
    persist();
    render();
    const status = el.querySelector(".va-screen-panel-status");
    status.textContent = "Sending one screen snapshot for this answer…";
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      let response;
      try {
        response = await fetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            model: MODEL,
            private: true,
            messages: [{ role: "user", content: [
              { type: "text", text: `Answer the user's question about this current screen snapshot. Be concise, use visible context, and solve visible problems step by step when useful. User asks: ${question}` },
              { type: "image_url", image_url: { url: image, detail: "high" } },
            ] }],
          }),
          signal: controller.signal,
        });
      } finally { clearTimeout(timer); }
      if (!response.ok) throw new Error(`Vision service returned ${response.status}.`);
      const data = await response.json();
      const result = data?.choices?.[0]?.message?.content;
      const answer = Array.isArray(result) ? result.map((part) => part.text || "").join("\n").trim() : String(result || "").trim();
      if (!answer) throw new Error("The AI returned an empty answer. Try asking again.");
      state.messages = state.messages.filter((m) => !m.pending);
      state.messages.push({ role: "assistant", text: answer });
    } catch (error) {
      state.messages = state.messages.filter((m) => !m.pending);
      const message = error?.name === "AbortError"
        ? "That took too long. Check your connection and ask again."
        : /Failed to fetch|NetworkError/i.test(error?.message || "")
          ? "Could not reach the vision service. Check your connection and try again."
          : error?.message || "Sorry, I couldn't read that screen. Try again.";
      state.messages.push({ role: "assistant", text: message });
    } finally {
      state.busy = false;
      persist();
      render();
      if (state.stream) el.querySelector("input").focus();
    }
  }

  function attachControls() {
    const header = document.querySelector(".vaulted-ai-header");
    if (!header || header.querySelector(".va-screen-tools")) return;
    addStyles();
    const tools = document.createElement("div");
    tools.className = "va-screen-tools";
    const share = makeButton("Share a screen or tab", "va-screen-share", icon("screen"), () => {
      if (state.stream?.getVideoTracks().some((track) => track.readyState === "live")) {
        state.visible = true;
        render();
      } else startSharing();
    });
    share.title = "Choose a browser tab, window, or entire screen in the browser prompt";
    tools.append(share);
    header.append(tools);
  }

  let hasSeenAssistant = false;
  const routeObserve = new MutationObserver(() => {
    attachControls();
    const onAssistantPage = Boolean(document.querySelector(".vaulted-ai"));
    if (onAssistantPage) hasSeenAssistant = true;
    else if (hasSeenAssistant && !state.pinned && state.visible) {
      state.visible = false;
      render();
    }
  });
  routeObserve.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { attachControls(); render(); }, { once: true });
  else { attachControls(); render(); }
})();

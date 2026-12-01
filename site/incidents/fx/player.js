(() => {
  "use strict";

  const base = new URL(".", document.currentScript.src);
  const registry = window.CMClips ||= Object.create(null);
  const sources = new Map();
  const active = new WeakMap();
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const viewBox = "0 0 760 382";
  const svgNS = "http://www.w3.org/2000/svg";

  for (const [source, codes] of Object.entries({
    "original.js": ["A1", "A2", "C1", "E1"],
    "paper-terminal.js": ["A3", "A4", "B1", "B2", "B3", "B4"],
    "mirror-meter.js": ["C2", "C3", "C4", "D1", "D2", "D3", "D4"],
    "environment.js": ["E2", "E3", "E4"],
    "special-01.js": ["SP-01", "SP-02", "SP-03", "SP-04", "SP-05", "SP-06"],
    "special-07.js": ["SP-07", "SP-08", "SP-09", "SP-10", "SP-11", "SP-12"]
  })) {
    for (const code of codes) sources.set(code, source);
  }
  const loading = new Map();
  let audioContext;

  function loadScene(code) {
    if (registry[code]) return Promise.resolve(registry[code]);
    const source = sources.get(code);
    if (!source) return Promise.reject(new Error(`未知异常动效 ${code}`));
    if (!loading.has(source)) {
      loading.set(source, new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.async = true;
        script.src = new URL(source, base).href;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`无法载入异常动效脚本 ${source}`));
        document.head.append(script);
      }).finally(() => loading.delete(source)));
    }
    return loading.get(source).then(() => {
      if (!registry[code]) throw new Error(`异常动效 ${code} 未注册`);
      return registry[code];
    });
  }

  function openAudio() {
    if (window.ChengmingAudioEngine) {
      if (!ChengmingAudioEngine.getState().soundEnabled) return;
      return ChengmingAudioEngine.getAudioGraph()?.context;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext ||= new Audio();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
      return audioContext;
    } catch {
      return undefined;
    }
  }

  function createSound(cue, text, context = openAudio()) {
    const speechSynthesis = window.speechSynthesis;
    let pulse;
    let speech;
    let stopOnMute;
    let strikePlayed = false;
    let voicePlayed = false;

    return {
      render(elapsed) {
        if (!strikePlayed && elapsed >= cue.cueMs && context?.state === "running") {
          strikePlayed = true;
          const now = context.currentTime;
          const gain = context.createGain();
          pulse = gain;
          gain.gain.setValueAtTime(.035, now);
          gain.gain.exponentialRampToValueAtTime(.001, now + .16);
          gain.connect(window.ChengmingAudioEngine?.getAudioGraph()?.output || context.destination);
          for (const hz of [124, 318, 467]) {
            const tone = context.createOscillator();
            tone.type = "triangle";
            tone.frequency.value = hz;
            tone.connect(gain);
            tone.start(now);
            tone.stop(now + .16);
            tone.onended = () => {
              tone.disconnect();
              if (hz === 467 && pulse === gain) {
                gain.disconnect();
                pulse = undefined;
              }
            };
          }
        }
        if (!voicePlayed && elapsed >= cue.voiceMs) {
          voicePlayed = true;
          const voice = speechSynthesis?.getVoices().find(item => item.localService && /^zh\b/i.test(item.lang));
          const settings = window.ChengmingAudioEngine?.getState();
          if (!voice || !cue.defaultValue || settings?.soundEnabled === false) return;
          speech = new SpeechSynthesisUtterance(text || cue.defaultValue);
          speech.voice = voice;
          speech.lang = voice.lang;
          speech.volume = .32 * (settings?.volume ?? 1);
          speech.rate = .82;
          stopOnMute = () => {
            const state = window.ChengmingAudioEngine?.getState();
            if (!state?.soundEnabled || state.volume === 0) speechSynthesis.cancel();
          };
          document.addEventListener('cm:audiochange', stopOnMute);
          speech.onend = speech.onerror = () => {
            document.removeEventListener('cm:audiochange', stopOnMute);
            speech = undefined;
          };
          speechSynthesis.speak(speech);
        }
      },
      dispose() {
        if (stopOnMute) document.removeEventListener('cm:audiochange', stopOnMute);
        if (speech) speechSynthesis.cancel();
        if (pulse) pulse.disconnect();
        pulse = undefined;
        speech = undefined;
      }
    };
  }

  function sceneSeed(seed) {
    if (Number.isFinite(seed)) return Math.max(0, Math.min(1, seed));
    if (typeof seed !== "string" || !seed) return Math.random();
    let hash = 2166136261;
    for (const character of seed) hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
    return (hash >>> 0) / 4294967296;
  }

  function play(host, code, options = {}) {
    code = String(code ?? "").trim().toUpperCase().replace(/^SP(\d{2})$/, "SP-$1");
    active.get(host)?.dispose();

    const surface = document.createElement("div");
    surface.dataset.cmCaseFx = code;
    surface.style.cssText = "display:block;width:100%;min-width:0;aspect-ratio:var(--cm-case-fx-ratio,760/382);overflow:hidden;background:#101923;pointer-events:none";
    const svg = document.createElementNS(svgNS, "svg");
    svg.style.cssText = 'display:block;width:100%;height:100%;overflow:hidden;font-family:"PingFang SC","Microsoft YaHei UI","Microsoft YaHei",system-ui,sans-serif;--mono:"IBM Plex Mono","Cascadia Mono",Consolas,"Microsoft YaHei UI",monospace';
    svg.setAttribute("viewBox", viewBox);
    if (options.decorative) {
      surface.setAttribute("aria-hidden", "true");
    } else {
      surface.setAttribute("role", "img");
      surface.setAttribute("aria-busy", "true");
    }
    const art = document.createElementNS(svgNS, "g");
    svg.append(art);
    surface.attachShadow({ mode: "open" }).append(svg);
    host.append(surface);

    let animator;
    let queuedFrame;
    let observer;
    let animationId;
    let sound;
    let disposed = false;
    const reduce = () => Boolean(options.reduce) || systemMotion.matches;
    const context = options.audio && !options.still && !reduce() && code === "SP-03" ? openAudio() : undefined;

    function dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(animationId);
      observer?.disconnect();
      sound?.dispose();
      surface.remove();
      if (active.get(host) === handle) active.delete(host);
    }

    function render(progress, frameOptions) {
      if (disposed) return;
      cancelAnimationFrame(animationId);
      sound?.dispose();
      const frame = [Math.min(1, Math.max(0, progress)), frameOptions];
      if (animator) animator(...frame);
      else queuedFrame = frame;
    }

    const ready = loadScene(code).then(clip => {
      if (disposed) return false;
      const variant = options.variant ?? clip.options?.[0]?.value;
      const framing = clip.options?.find(choice => choice.value === variant);
      const audio = framing?.audio ?? clip.audio;
      const text = String(options.text ?? "").trim();
      const seed = sceneSeed(options.seed);
      animator = clip.mount(art, { ...options, variant, text, seed });
      const compactView = framing?.viewport || clip.compactViewport || clip.viewport;
      if (compactView) {
        function sizeScene() {
          svg.setAttribute("viewBox", surface.clientWidth < 520 ? compactView : viewBox);
        }
        sizeScene();
        observer = new ResizeObserver(sizeScene);
        observer.observe(surface);
      }
      if (!options.decorative) {
        surface.setAttribute("aria-label", framing?.description || clip.description || clip.title);
        surface.removeAttribute("aria-busy");
      }
      if (queuedFrame || options.still) {
        animator(...(queuedFrame || [0]));
        return true;
      }
      if (reduce()) {
        animator(1);
        options.onComplete?.();
        return true;
      }
      animator(0);
      if (options.audio && audio) {
        const audibleText = Array.from(text).slice(0, clip.input?.maxLength || text.length).join("");
        sound = createSound(audio, audibleText, context);
      }
      const start = performance.now();
      function tick(now) {
        if (!surface.isConnected) {
          dispose();
          return;
        }
        const elapsed = Math.max(0, now - start);
        const reduced = reduce();
        const progress = reduced ? 1 : Math.min(1, elapsed / (framing?.duration || clip.duration));
        if (reduced) sound?.dispose();
        else sound?.render(elapsed);
        animator(progress);
        if (progress < 1) animationId = requestAnimationFrame(tick);
        else options.onComplete?.();
      }
      animationId = requestAnimationFrame(tick);
      return true;
    }).catch(error => {
      if (!disposed) {
        dispose();
        options.onError?.(error);
      }
      return false;
    });
    const handle = { dispose, ready, render };
    active.set(host, handle);
    return handle;
  }

  window.CMCaseFX = { play, createSound };
})();

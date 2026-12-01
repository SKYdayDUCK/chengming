(() => {
  "use strict";

  const groups = [
    ["A", "纸票", "纸质单据与热敏小票", 4],
    ["B", "终端", "内网终端与电子代码", 4],
    ["C", "镜面", "光学镜面、玻璃与视窗", 4],
    ["D", "仪表", "门禁、电子秤与传感器", 4],
    ["E", "环境", "照明、液体与物理接触", 4],
    ["SP", "专属", "核心结局专属演出", 12]
  ].map(([id, short, name, count]) => ({
    id, short, name, ids: Array.from({length: count}, (_, index) =>
      id === "SP" ? "SP-" + String(index + 1).padStart(2, "0") : id + (index + 1))
  }));

  const byId = id => document.getElementById(id);
  const clips = window.CMClips || {};
  const poolTabs = byId("pool-tabs");
  const choices = byId("choices");
  const picker = byId("clip-picker");
  const viewport = byId("scene");
  const poster = byId("offline-poster");
  const art = byId("scene-art");
  const submit = byId("submit");
  const restore = byId("return");
  const motion = byId("motion");
  const audio = byId("audio");
  const branch = byId("variant");
  const text = byId("sample-text");
  const startDecision = byId("start-decision");
  const submitDecision = byId("decision-submit");
  const frames = [...document.querySelectorAll("[data-frame]")];
  const stills = [0, .47, 1];
  const phases = ["征兆", "触发", "结局"];
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 720px)");
  const loadedIds = groups.flatMap(group => group.ids).filter(id => typeof clips[id]?.mount === "function");
  const loaded = new Set(loadedIds);
  const missing = groups.flatMap(group => group.ids).filter(id => !loaded.has(id));

  let selected = "";
  let groupId = "";
  let seed = .5;
  let glassImpact;
  let animator;
  let currentFrame = -1;
  let animationId = 0;
  let deadline = 0;
  let lastSecond = -1;
  let userMotion = false;
  let sound;

  function showError(message) {
    const notice = byId("load-error");
    notice.hidden = !message;
    notice.textContent = message;
  }

  function appendOption(control, value, label) {
    control.add(new Option(label, value));
  }

  function scenario() {
    const clip = clips[selected];
    const option = clip.options?.find(item => item.value === branch.value);
    return {...clip, ...option};
  }

  function updateViewport() {
    const box = mobile.matches && selected ? scenario().viewport : null;
    viewport.setAttribute("viewBox", box || "0 0 760 382");
  }

  function showCaption(frame, sample) {
    if (currentFrame === frame) return;
    currentFrame = frame;
    byId("caption-stage").textContent = phases[frame];
    byId("caption-detail").textContent = sample.captions[frame];
    frames.forEach((button, index) => button.setAttribute("aria-pressed", String(index === frame)));
  }

  function syncDecisionButtons() {
    const canDecide = selected === "SP-07";
    const active = Boolean(deadline);
    startDecision.hidden = !canDecide || active;
    submitDecision.hidden = !canDecide || !active;
    branch.disabled = active;
    submit.hidden = active;
  }

  function stopSound() {
    sound?.dispose();
    sound = undefined;
  }

  function stop(leaveSound = false) {
    cancelAnimationFrame(animationId);
    animationId = 0;
    if (!leaveSound) stopSound();
    if (deadline) animator = undefined;
    deadline = 0;
    syncDecisionButtons();
  }

  function mount(variant = branch.value, fromDecision = false) {
    const sample = scenario();
    art.replaceChildren();
    animator = sample.mount(art, {variant, text: text.value, seed, fromDecision, glassImpact});
    poster.setAttribute("display", "none");
    byId("scene-description").textContent = variant === "decision"
      ? "固定轿厢机位。跨过门槛后有三秒核销时限。"
      : sample.description;
    byId("scene-duration").textContent = variant === "decision" ? "3 秒内核销" : `${sample.duration / 1000} 秒`;
    updateViewport();
  }

  function seek(frame, {fromPlayback = false} = {}) {
    const inDecision = Boolean(deadline);
    stop(fromPlayback);
    if (inDecision) mount();
    const sample = scenario();
    animator((sample.frames || stills)[frame]);
    currentFrame = -1;
    showCaption(frame, sample);
    byId("submit-label").textContent = frame ? "从头重播" : sample.action;
  }

  function showDefaultFrame() {
    seek(motion.checked ? 2 : 0);
  }

  function setBranchSettings() {
    const sample = scenario();
    byId("audio-wrap").hidden = !sample.audio;
    byId("parameters").hidden = !sample.audio && !sample.options?.length && !sample.input;
    mount();
    showDefaultFrame();
  }

  function renderChoices(group) {
    byId("collection-label").textContent = group.name;
    const items = group.ids.filter(id => loaded.has(id));
    byId("collection-count").textContent = items.length + " 段";
    choices.replaceChildren();
    picker.replaceChildren();
    for (const id of items) {
      const button = document.createElement("button");
      const code = document.createElement("span");
      const name = document.createElement("b");
      button.type = "button";
      button.className = "choice";
      button.dataset.clip = id;
      code.textContent = id;
      name.textContent = clips[id].title;
      button.append(code, name);
      button.addEventListener("click", () => select(id, true));
      choices.append(button);
      appendOption(picker, id, id + " · " + clips[id].title);
    }
  }

  function select(id, writeHash = false) {
    if (!loaded.has(id)) return;
    stop();
    if (selected !== id) seed = Math.random();
    if (selected !== id && id === "C1") glassImpact = window.CMGlass.sampleImpact();
    selected = id;
    const group = groups.find(item => item.ids.includes(id));
    if (groupId !== group.id) {
      groupId = group.id;
      renderChoices(group);
    }
    for (const button of poolTabs.children) button.setAttribute("aria-pressed", String(button.dataset.pool === groupId));
    for (const button of choices.children) button.setAttribute("aria-pressed", String(button.dataset.clip === id));
    picker.value = id;

    const clip = clips[id];
    byId("clip-id").textContent = id;
    byId("scene-title").textContent = clip.title;
    byId("scene-code").textContent = clip.code === id ? group.name : clip.code;
    branch.replaceChildren();
    for (const option of clip.options || []) appendOption(branch, option.value, option.label);
    byId("variant-wrap").hidden = !clip.options?.length;
    byId("sample-text-wrap").hidden = !clip.input;
    byId("sample-text-label").textContent = clip.input?.label || "";
    text.maxLength = clip.input?.maxLength ?? 18;
    text.value = clip.input?.defaultValue ?? "";
    audio.checked = false;
    submit.disabled = false;
    restore.disabled = false;
    frames.forEach(button => { button.disabled = false; });
    syncDecisionButtons();
    setBranchSettings();

    if (writeHash && location.hash !== "#" + id) {
      history.pushState(null, "", "#" + id);
    }
    const activeChoice = [...choices.children].find(button => button.dataset.clip === id);
    const top = activeChoice.offsetTop;
    const bottom = top + activeChoice.offsetHeight;
    if (top < choices.scrollTop) choices.scrollTop = top;
    if (bottom > choices.scrollTop + choices.clientHeight) choices.scrollTop = bottom - choices.clientHeight;
  }

  function play(reseed = false) {
    if (deadline) return;
    if (reseed && (currentFrame !== 0 || animationId || selected === "C1")) {
      stop();
      seed = Math.random();
      if (selected === "C1") glassImpact = window.CMGlass.sampleImpact();
      mount();
    }
    if (motion.checked) {
      seek(2);
      return;
    }
    seek(0);
    const sample = scenario();
    if (audio.checked && sample.audio) sound = window.CMCaseFX?.createSound(sample.audio, text.value.trim());
    byId("submit-label").textContent = "从头重播";
    const start = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(1, elapsed / sample.duration);
      sound?.render(elapsed);
      if (progress === 1) {
        seek(2, {fromPlayback: true});
        return;
      }
      animator(progress);
      const beats = sample.frames || stills;
      if (progress >= Math.min(.39, beats[1])) showCaption(1, sample);
      animationId = requestAnimationFrame(tick);
    }
    animationId = requestAnimationFrame(tick);
  }

  function concludeDecision(exempt) {
    if (!deadline) return;
    const choice = exempt && performance.now() < deadline ? "H07" : "H06";
    const refocus = document.activeElement === submitDecision;
    stop();
    branch.value = choice;
    mount(choice, true);
    play();
    if (refocus) restore.focus();
  }

  function enterDecision() {
    if (selected !== "SP-07") return;
    stop();
    deadline = performance.now() + 3000;
    mount("decision");
    syncDecisionButtons();
    submitDecision.focus({preventScroll: true});
    currentFrame = -1;
    lastSecond = -1;
    frames.forEach(button => button.setAttribute("aria-pressed", "false"));
    byId("caption-stage").textContent = "等待核销";
    function tick(now) {
      const remaining = Math.max(0, Math.min(3000, deadline - now));
      if (!remaining) {
        concludeDecision(false);
        return;
      }
      const seconds = Math.ceil(remaining / 1000);
      const changed = seconds !== lastSecond;
      if (changed) {
        lastSecond = seconds;
        byId("caption-detail").textContent = `门槛外还剩 ${seconds} 秒。可提交官方豁免。`;
      }
      if (changed || !motion.checked) animator(0, {decisionRemaining: motion.checked ? seconds * 1000 : remaining});
      animationId = requestAnimationFrame(tick);
    }
    tick(performance.now());
  }

  function trackMotion() {
    if (motion.checked && selected && !deadline) seek(2);
  }

  function followHash() {
    const id = location.hash.slice(1).toUpperCase();
    const next = loaded.has(id) ? id : loadedIds[0];
    if (next && next !== selected) select(next);
  }

  for (const group of groups) {
    const button = document.createElement("button");
    const tag = document.createElement("em");
    const label = document.createElement("span");
    button.type = "button";
    button.dataset.pool = group.id;
    button.setAttribute("aria-label", group.id + " 组 · " + group.name);
    button.setAttribute("aria-pressed", "false");
    tag.textContent = group.id;
    label.textContent = group.short;
    button.append(tag, label);
    const firstId = group.ids.find(id => loaded.has(id));
    button.disabled = !firstId;
    button.addEventListener("click", () => {
      if (groupId !== group.id) select(firstId, true);
    });
    poolTabs.append(button);
  }

  showError(missing.length ? "部分样片未载入。" + missing.join("、") : "");
  if (!loadedIds.length) {
    byId("scene-title").textContent = "样片未载入";
    showError("未找到样片文件。请保留试映页、试映文件夹和站点的目录结构。");
    return;
  }

  motion.disabled = false;
  picker.disabled = false;
  picker.addEventListener("change", () => select(picker.value, true));
  branch.addEventListener("change", () => { stop(); setBranchSettings(); });
  text.addEventListener("input", () => { stop(); mount(); showDefaultFrame(); });
  audio.addEventListener("change", () => { if (!audio.checked) stopSound(); });
  submit.addEventListener("click", () => play(true));
  restore.addEventListener("click", () => seek(0));
  startDecision.addEventListener("click", enterDecision);
  submitDecision.addEventListener("click", () => concludeDecision(true));
  frames.forEach((button, index) => button.addEventListener("click", () => seek(index)));
  motion.checked = systemMotion.matches;
  motion.addEventListener("change", () => { userMotion = true; trackMotion(); });
  systemMotion.addEventListener("change", event => {
    if (userMotion) return;
    motion.checked = event.matches;
    trackMotion();
  });
  mobile.addEventListener("change", updateViewport);
  window.addEventListener("hashchange", followHash);
  window.addEventListener("popstate", followHash);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && deadline) {
      seek(0);
      startDecision.focus();
    }
  });
  followHash();
})();

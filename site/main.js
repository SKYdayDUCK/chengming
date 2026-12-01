/* =========================================================
   澄明科技 · 楼里还亮着
   滚动越深，页面越“不对劲”。
   ========================================================= */
(() => {
'use strict';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rand  = (a = 0, b = 1) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const root = document.documentElement;
const body = document.body;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const main = $('#main');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* ---------------- 存档 ---------------- */
const LS = 'chengming_employee_v1';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
let infected = saved?.infected === true;
let empName = typeof saved?.name === 'string' ? saved.name.trim().slice(0,12) : '';
let employmentId = typeof saved?.employmentId === 'string' ? saved.employmentId : '';
const save = () => {
  try { localStorage.setItem(LS, JSON.stringify({ infected, name: empName, employmentId })); }
  catch {}
  document.dispatchEvent(new Event('cmidentitychange'));
};
const displayName = () => empName || '新员工';
const applyName = () => $$('.you-name').forEach(el => el.textContent = empName || (el.closest('.badge') ? '新员工' : '本人'));

const state = {
  c: 0, orb: 1, dark: 0,
  mx: innerWidth / 2, my: innerHeight / 2,   // 实际鼠标
  fx: innerWidth / 2, fy: innerHeight / 2,   // 手电（略带延迟）
  stage: -1, entered: false, startTime: 0, scriptLock: false
};

/* =========================================================
   首页现场声（灯管、脚步与终端提示音）
   ========================================================= */
const audio = (() => {
  let ctx, master, out, started = false, on = false;
  let humGain, noiseGain, noiseBuf, nextBeat = 0;

  function makeNoise(sec = 2) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function start() {
    if (started) { on = true; return; }
    const graph = window.ChengmingAudioEngine.getAudioGraph();
    if (!graph) return;
    ctx = graph.context;
    master = ctx.createGain(); master.gain.value = 0; master.connect(graph.output);
    master.gain.setTargetAtTime(.9, ctx.currentTime, 1.2);
    out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.connect(master);
    noiseBuf = makeNoise(2);

    // 日光灯电流声
    humGain = ctx.createGain(); humGain.gain.value = 0;
    const hF = ctx.createBiquadFilter(); hF.type = 'bandpass'; hF.frequency.value = 120; hF.Q.value = 3;
    const h = ctx.createOscillator(); h.type = 'sawtooth'; h.frequency.value = 50;
    h.connect(hF); hF.connect(humGain); humGain.connect(out); h.start();

    // 空气噪声 / 风
    noiseGain = ctx.createGain(); noiseGain.gain.value = 0;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const nF = ctx.createBiquadFilter(); nF.type = 'bandpass'; nF.frequency.value = 420; nF.Q.value = .8;
    n.connect(nF); nF.connect(noiseGain); noiseGain.connect(out); n.start();

    started = true; on = true;
  }
  function update(c) {
    if (!started) return;
    const t = ctx.currentTime;
    humGain.gain.setTargetAtTime(on ? sstep(.55, .9, c) * .07 : 0, t, .5);
    noiseGain.gain.setTargetAtTime(on ? sstep(.45, 1, c) * .06 : 0, t, .8);
    if (on && c > .74 && t > nextBeat && !state.scriptLock) {
      thump(t, .55); thump(t + .2, .35);
      nextBeat = t + lerp(1.15, .5, sstep(.74, 1, c));
    }
  }
  function thump(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(35, t + .18);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .25);
  }
  function blip(c) {
    if (!started || !on) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = rand(600, 3200);
    g.gain.setValueAtTime(.025 * c, t); g.gain.exponentialRampToValueAtTime(.0001, t + rand(.03, .09));
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .1);
  }
  function burst(dur = .15, vol = .12, freq = 2000) {
    if (!started || !on) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .5;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, rand(0, 1.5)); s.stop(t + dur + .02);
  }
  const tick  = () => burst(.018, .05, 4500);
  const flick = () => { burst(.05, .18, 900); burst(.12, .06, 180); };
  function scream() {
    if (!started || !on) return;
    const t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(1.1, t + .02); g.gain.setTargetAtTime(.0001, t + .95, .18);
    const sh = ctx.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 9); }
    sh.curve = curve; sh.connect(g); g.connect(master);
    [233, 247, 311, 349, 466, 622, 740].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 1.1);
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 23 + i * 3; vg.gain.value = f * .06;
      v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + 1.5);
      o.connect(sh); o.start(t); o.stop(t + 1.5);
    });
    const s = ctx.createBufferSource(), hf = ctx.createBiquadFilter(); s.buffer = noiseBuf;
    hf.type = 'highpass'; hf.frequency.value = 700; s.connect(hf); hf.connect(sh); s.start(t); s.stop(t + 1.4);
    thump(t, 1); thump(t + .02, 1);
  }
  function silence() { if (started) master.gain.setTargetAtTime(0, ctx.currentTime, .03); }
  function restore() { if (started && on) master.gain.setTargetAtTime(.9, ctx.currentTime, 1.5); }
  function sync() {
    on = state.entered && window.ChengmingAudioEngine.getState().soundEnabled;
    if (on && !started) start();
  }
  return { sync, update, blip, burst, tick, flick, scream, silence, restore };
})();

/* =========================================================
   进入页
   ========================================================= */
const gate = $('#gate');
if (infected) {
  gate.classList.add('returning');
  body.classList.add('infected');
  $('#gateTitle').textContent = `欢迎返回内网，${displayName()}。`;
  $('#gateSub').innerHTML = '系统提示您上一周期未完成离楼签退。<br>工位 A-17 照明与终端权限保持在线状态。';
  $('#enterSound').textContent = '进入员工视图';
  $('#enterMute').textContent = '静音进入';
}
applyName();
gate.addEventListener('cancel', event => event.preventDefault());
gate.showModal();
$('#enterSound').addEventListener('click', () => enter(true));
$('#enterMute').addEventListener('click', () => enter(false));

function enter(sound) {
  if (state.entered) return;
  state.entered = true;
  state.startTime = performance.now();
  window.ChengmingAudioEngine.setEnabled(sound);
  audio.sync();
  gate.classList.add('gone');
  gate.close();
  body.classList.remove('locked');
  for (const region of [$('#nav'), main, $('#foot')]) region.inert = false;
  splitHero();
  initAlts();
  setTimeout(() => body.classList.add('loaded'), 300);
  $$('.reveal').forEach(el => io.observe(el));
  const {hash} = location;
  const section = ['#careers', '#night', '#rules', '#manifesto', '#people', '#products', '#security87'].includes(hash)
    ? $(hash) || (hash === '#security87' ? $('.shift-slip') : null) : null;
  const target = section || $('.hero-title');
  target.tabIndex = -1;
  target.focus({preventScroll: true});
  section?.scrollIntoView();
  document.dispatchEvent(new Event('cm:homeenter'));
}

/* ---------------- Hero 标题逐字入场 ---------------- */
function splitHero() {
  const ht = $('.hero-title');
  if (infected || motion.matches) return;
  let i = 0;
  ht.innerHTML = ht.innerHTML.split(/<br\s*\/?>/).map((line, li) =>
    [...line].map((ch) => {
      const d = (.25 + i * .05).toFixed(2);
      const k = i++;
      if (ch === ' ') return ch;
      if (li === 1) {
        const hue = 228 + (k - 6) * 9;
        return `<span class="ch g" style="animation-delay:${d}s;--g:hsl(${hue} 85% 58%)">${ch}</span>`;
      }
      return `<span class="ch" style="animation-delay:${d}s">${ch}</span>`;
    }).join('')
  ).join('<br>');
}

/* =========================================================
   文字“替换”系统：当腐化度越过阈值时，文字被悄悄改写
   ========================================================= */
let alts = [];
const GLYPHS = '澄明架构在册工号门禁滞留归档核销█▓▒░＃％＆？！000000异常';
function initAlts() {
  alts = $$('[data-alt]').map(el => {
    const orig = el.innerHTML, alt = el.dataset.alt;
    const variants = [orig,alt].map(html => ({text:copyLines(html), className:'cm-copy-lines'}));
    const copy = CM.reserveText(el, variants, Boolean(el.closest('#nav,.mrow,.foot-brand')));
    return { el, copy, orig, alt, t: +el.dataset.t, on: false, busy: false };
  });
}
function copyLines(html) {
  const template = document.createElement('template');
  template.innerHTML = html.replace(/<br\s*\/?>/g, '\n');
  return template.content.textContent;
}
function scramble(a, html) {
  if (motion.matches) { a.copy.innerHTML = html; return; }
  a.busy = true;
  const target = copyLines(html);
  a.copy.classList.add('cm-copy-lines','cm-copy-scramble');
  let f = 0; const frames = 14;
  const iv = setInterval(() => {
    f++;
    a.copy.textContent = [...target].map(character => /\s/.test(character) || Math.random() < f / frames
      ? character : GLYPHS[Math.random() * GLYPHS.length | 0]).join('');
    if (f >= frames) {
      clearInterval(iv);
      a.copy.classList.remove('cm-copy-lines','cm-copy-scramble');
      a.copy.innerHTML = html;
      a.busy = false;
    }
  }, 42);
}
function updateAlts(c) {
  for (const a of alts) {
    const personnel = infected && a.el.closest('#hero,#people,#rules,#careers');
    const want = Boolean(personnel) || c >= a.t;
    if (want !== a.on && !a.busy) { a.on = want; scramble(a, want ? a.alt : a.orig); }
  }
}

/* =========================================================
   滚动 → 腐化度采样
   ========================================================= */
const secs = $$('main > section').map(el => ({
  el, c: +el.dataset.c || 0, orb: +(el.dataset.orb || 0), dark: +(el.dataset.dark || 0)
}));
function sample() {
  const mid = innerHeight * .5;
  let out = { c: secs[0].c, orb: secs[0].orb, dark: secs[0].dark };
  for (let i = 0; i < secs.length; i++) {
    const r = secs[i].el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) {
      const s = secs[i], n = secs[i + 1] || s;
      const t = sstep(.5, 1, (mid - r.top) / r.height);
      out = { c: lerp(s.c, n.c, t), orb: lerp(s.orb, n.orb, t), dark: lerp(s.dark, n.dark, t) };
      break;
    }
    if (i === secs.length - 1 && r.bottom <= mid) out = { c: secs[i].c, orb: secs[i].orb, dark: secs[i].dark };
  }
  return out;
}

/* ---------------- 背景 / 前景色 ---------------- */
const BG = [[0,[245,245,242]],[.15,[240,238,233]],[.3,[206,202,195]],[.42,[104,99,95]],[.52,[24,22,21]],[.7,[12,8,8]],[.86,[5,1,1]],[1,[0,0,0]]];
function bgAt(c) {
  for (let i = 1; i < BG.length; i++) if (c <= BG[i][0]) {
    const [a, ca] = BG[i - 1], [b, cb] = BG[i], t = (c - a) / (b - a);
    return ca.map((v, k) => Math.round(lerp(v, cb[k], t)));
  }
  return BG[BG.length - 1][1];
}
let lastTheme = '';
function applyColors(c) {
  const [r, g, b] = bgAt(c);
  root.style.setProperty('--bg', `rgb(${r},${g},${b})`);
  root.style.setProperty('--c', c.toFixed(3));
  const theme = c > .4 ? (c > .75 ? 'blood' : 'dark') : 'light';
  if (theme === lastTheme) return;
  lastTheme = theme;
  const T = {
    light: ['#0d0d10', 'rgba(13,13,16,.58)', 'rgba(13,13,16,.1)', 'rgba(255,255,255,.62)'],
    dark:  ['#e6e1da', 'rgba(230,225,218,.55)', 'rgba(230,225,218,.12)', 'rgba(255,255,255,.04)'],
    blood: ['#d9cdc4', 'rgba(217,180,170,.5)', 'rgba(160,30,30,.28)', 'rgba(60,0,0,.18)']
  }[theme];
  ['--fg', '--fg2', '--line', '--card'].forEach((k, i) => root.style.setProperty(k, T[i]));
}

/* ---------------- 阶段 ---------------- */
const STAGES = [0, .12, .25, .4, .55, .72, .88];
const TITLES = [
  '澄明科技 | 智慧空间与全天候办公生态',
  '澄明科技 | 智慧空间与全天候办公生态',
  '澄明科技 | 正在同步门禁状态',
  '澄明科技 | 提醒：尚未完成离楼签退',
  '澄明内网 | EHR 考勤校验中',
  '澄明内网 | 收到红色合规提示请在三分钟内回复',
  '澄明中心 | 晚班时间 23:47'
];
function applyStage(c) {
  let s = 0;
  for (let i = 0; i < STAGES.length; i++) if (c >= STAGES[i]) s = i;
  if (s === state.stage) return;
  state.stage = s;
  window.CMPortal?.takeover(c);
  for (let i = 1; i < STAGES.length; i++) body.classList.toggle('s' + i, s >= i);
  document.dispatchEvent(new Event('cm:homeaudio'));
  if (!document.hidden) document.title = TITLES[s];
  $('#headcount').textContent = (s >= 4 || infected) ? '12,484' : '12,483';
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (state.stage >= 3 || infected)) document.title = '澄明内网 | 请返回当前工位页面';
  else document.title = TITLES[Math.max(0, state.stage)];
});

/* =========================================================
   鼠标 / 光标
   ========================================================= */
const ring = $('#ring');
let ringX = state.mx, ringY = state.my;
function onMove(x, y) {
  state.mx = x; state.my = y;
}
addEventListener('pointermove', e => onMove(e.clientX, e.clientY), { passive: true });
addEventListener('touchmove', e => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });
document.addEventListener('pointerover', e => {
  ring.classList.toggle('hover', !!e.target.closest('a,button,.card,.job,input'));
});

/* ---------------- 卡片 3D 倾斜 ---------------- */
$$('.tilt').forEach(card => {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    const inv = state.stage >= 3 ? -1.6 : 1;          // 后期：卡片会“躲开”你
    card.style.setProperty('--x', px * 100 + '%');
    card.style.setProperty('--y', py * 100 + '%');
    card.style.transform = `rotateX(${(.5 - py) * 8 * inv}deg) rotateY(${(px - .5) * 10 * inv}deg)`;
  });
  card.addEventListener('pointerleave', () => card.style.transform = '');
});

/* =========================================================
   入场观察器 / 数字滚动
   ========================================================= */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .2 });

const countIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  countIO.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, sep = el.dataset.sep, suf = el.dataset.suffix || '';
  const digits = Number(el.dataset.digits || 0);
  const format = new Intl.NumberFormat('en-US', {
    useGrouping: Boolean(sep), minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  if (motion.matches || end === 0) { el.textContent = format.format(end) + suf; return; }
  const t0 = performance.now(), dur = 1500;
  function step(now) {
    const p = clamp((now - t0) / dur);
    const value = end * (1 - (1 - p) ** 3);
    el.textContent = format.format(value) + suf;
    if (p < 1) requestAnimationFrame(step);
  }
  step(t0);
}), { threshold: .6 });
$$('[data-count]').forEach(el => countIO.observe(el));
$$('.chart i').forEach((el, i) => el.style.setProperty('--i', i));

/* ---------------- 宣言逐字点亮 ---------------- */
const words = $('#words');
(() => {
  const txt = words.textContent.trim();
  const badStart = txt.indexOf('为研发与运营团队');
  words.innerHTML = [...txt].map((ch, i) => `<span class="w${i >= badStart && badStart >= 0 ? ' bad' : ''}">${ch}</span>`).join('');
})();
const wordSpans = $$('.w', words);
const whisper = $('.whisper');
function updWords() {
  const r = words.getBoundingClientRect();
  if (r.bottom < -200 || r.top > innerHeight + 200) return;
  const p = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .35));
  const n = Math.floor(p * wordSpans.length * 1.05);
  wordSpans.forEach((s, i) => s.classList.toggle('on', i < n));
  whisper.classList.toggle('in', p >= .98);
}

/* ---------------- 大楼裁切展开 ---------------- */
const towerFrame = $('#towerFrame');
function updTower() {
  const r = towerFrame.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp((innerHeight - r.top) / (innerHeight + r.height * .4));
  towerFrame.style.setProperty('--inset', (lerp(12, 0, sstep(0, .75, p))).toFixed(2) + '%');
  towerFrame.style.setProperty('--ty', (-p * 12).toFixed(2) + '%');
}

/* ---------------- 申请表 ---------------- */
const form = $('#applyForm');
const nameInput = $('#nameInput');
const applyButton = $('#applyBtn');
const applyMessage = $('#applyMsg');
const offerLink = $('.cm-offer-link');
const initialLabel = applyButton.textContent;
const initialMessage = applyMessage.textContent;
const initialLink = offerLink.textContent;
const confirmation = name => `${name}，已为您预配工位 A-17，请于报到后按规程佩戴实体工牌。`;
const registration = name => `${name}，您的 A-17 工位及实体工牌已生效。`;
const applyLabel = CM.reserveText(applyButton, [initialLabel, '工位已预配', '入职登记已完成'], true);
const applyCopy = CM.reserveText(applyMessage, [initialMessage, ...[confirmation, registration].map(copy => ({
  text: copy('姓名'.repeat(6)), className: 'apply-confirmation'
}))]);

function renderApplication() {
  const registered = infected || Boolean(empName);
  nameInput.disabled = registered;
  if (registered) nameInput.value = displayName();
  applyButton.disabled = registered;
  applyLabel.textContent = infected ? '入职登记已完成' : registered ? '工位已预配' : initialLabel;
  applyMessage.classList.toggle('hired', registered);
  applyCopy.classList.toggle('apply-confirmation', registered);
  applyCopy.textContent = infected ? registration(displayName()) : registered ? confirmation(empName) : initialMessage;
  offerLink.textContent = infected ? '前往本人资产移交页' : initialLink;
}

function syncApplication() {
  const identity = CMEmployee.read();
  if ((identity.kind === 'employee') !== infected || identity.name === empName) return;
  empName = identity.name;
  if (!empName) nameInput.value = '';
  applyName();
  renderApplication();
}

renderApplication();
document.addEventListener('cmidentitychange', renderApplication);
addEventListener('storage', event => { if (!event.key || event.key === LS) syncApplication(); });
addEventListener('pageshow', syncApplication);
addEventListener('focus', syncApplication);
form.addEventListener('submit', e => {
  e.preventDefault();
  if (infected || empName || CMEmployee.read().kind !== 'visitor') {
    syncApplication();
    return;
  }
  const v = nameInput.value.trim().slice(0, 12);
  if (!v) return;
  empName = v; save(); applyName();
  window.CMPortal?.showOnce('P02', 0, applyMessage, applyButton, {applicant: v});
  audio.burst(.3, .15, 300); audio.blip(1);
});

/* ---------------- 夜景滴落 ---------------- */
const night = $('#night');
new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) night.classList.add('bleed'); }), { threshold: .15 }).observe(night);

/* =========================================================
   走廊：灯每熄灭一次，他就靠近一点
   ========================================================= */
const cor = $('#corridor'), corImg = $('#corImg'), corBlack = $('#corBlack'), corClock = $('#corClock');
const corLines = $$('.cor-lines p').map(p => ({ p, r: p.dataset.r.split(',').map(Number) }));
const corridorCuts = [.29, .54, .76];
const corridorStills = [1, 1.48, 2.34, 3.65];
let corFrame = 0, corDarkUntil = 0;
function updCorridor() {
  const r = cor.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp(-r.top / (r.height - innerHeight));
  const frame = corridorCuts.filter(cut => p >= cut).length;
  const now = performance.now();
  if (frame > corFrame && !motion.matches) {
    corDarkUntil = now + 200;
    audio.flick();
  } else if (frame < corFrame) {
    corDarkUntil = 0;
  }
  corFrame = frame;
  const dark = !motion.matches && now < corDarkUntil;
  corImg.style.transform = `scale(${corridorStills[frame]})`;
  corBlack.style.opacity = dark ? 1 : sstep(.9, .99, p);
  corLines.forEach(({p: line, r: [start, end]}) => line.classList.toggle('on', p >= start && p < end && !dark));
  const elapsed = Math.floor(p * 120);
  corClock.textContent = `23:${47 + Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;
}

/* ---------------- 夜景扭曲 ---------------- */
const turb = $('#turb'), disp = $('#disp');
let warpFrame = 0;
function updWarp(c) {
  warpFrame++;
  const r = night.getBoundingClientRect();
  const inNight = r.bottom > 0 && r.top < innerHeight;
  if (main.classList.contains('tear')) return;
  if (inNight && warpFrame % 4 === 0) {
    turb.setAttribute('seed', (Math.random() * 100) | 0);
    disp.setAttribute('scale', (Math.random() < .08 ? rand(30, 70) : rand(2, 9)).toFixed(1));
  }
}

/* =========================================================
   故障调度
   ========================================================= */
const glTargets = $$('h2,h3,.quote,.rules p,.job b,.lead,.eyebrow,.stat b,.brand-name,.links a,.night-sub,.who,.fcard b');
function glitchTick(c) {
  if (state.scriptLock) return;
  if (c > .22 && Math.random() < (c - .22) * .06) {
    const vis = glTargets.filter(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    const el = vis[Math.random() * vis.length | 0];
    if (el) {
      el.classList.add('gl');
      setTimeout(() => el.classList.remove('gl'), rand(70, 260));
      audio.blip(c);
    }
  }
  if (c > .52 && Math.random() < (c - .52) * .014) {
    main.classList.add('tear');
    disp.setAttribute('scale', rand(40, 120).toFixed(0));
    turb.setAttribute('seed', (Math.random() * 100) | 0);
    audio.burst(.14, .14, rand(300, 3000));
    setTimeout(() => main.classList.remove('tear'), rand(90, 240));
  }
  if (c > .7 && Math.random() < .004) {
    body.style.setProperty('--jx', rand(-14, 14) + 'px');
    body.style.setProperty('--jy', rand(-10, 10) + 'px');
    body.classList.add('jolt');
    setTimeout(() => body.classList.remove('jolt'), 70);
  }
}

/* =========================================================
   粒子球 → 眼睛
   ========================================================= */
const cv = $('#orb'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const N = innerWidth < 700 ? 900 : 1800;
const SP = new Float32Array(N * 3), EY = new Float32Array(N * 3);
(function genPoints() {
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), th = i * ga;
    SP[i * 3] = Math.cos(th) * r; SP[i * 3 + 1] = y; SP[i * 3 + 2] = Math.sin(th) * r;

    // 眼睛：半宽 1.5，眼睑 + 睫毛 + 虹膜（相对瞳孔）+ 稀疏眼白
    let ex, ey, tp = 0;
    const k = Math.random();
    const lid = (u, up) => (up ? -.62 : .5) * Math.pow(Math.max(0, 1 - u * u), .85);
    if (k < .3) {                              // 眼睑轮廓
      const u = rand(-1, 1), up = Math.random() < .55;
      ex = u * 1.5; ey = lid(u, up) + rand(-.012, .012);
    } else if (k < .38) {                       // 睫毛
      const u = rand(-.85, .85), L = rand(.05, .28);
      const ang = -Math.PI / 2 + u * .9;
      ex = u * 1.5 + Math.cos(ang) * L; ey = lid(u, true) + Math.sin(ang) * L;
    } else if (k < .82) {                       // 虹膜环
      const a = rand(0, Math.PI * 2), rr = .17 + Math.pow(Math.random(), 1.6) * .27;
      ex = Math.cos(a) * rr; ey = Math.sin(a) * rr; tp = 1;
    } else {                                    // 眼白里的血丝
      const u = rand(-.95, .95);
      ex = u * 1.5; ey = rand(lid(u, true), lid(u, false)) * .92;
    }
    EY[i * 3] = ex; EY[i * 3 + 1] = ey; EY[i * 3 + 2] = tp;
  }
})();
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
resize();
addEventListener('resize', resize);

let rotY = 0, pupX = 0, pupY = 0, orbX = innerWidth * .7, blinkT = 0, nextBlink = 3000, spasm = 0;
function drawOrb(now) {
  const a = state.orb;
  cv.style.opacity = a.toFixed(3);
  if (a < .01) return;
  ctx.clearRect(0, 0, W, H);
  const c = state.c;
  const m = infected ? 1 : sstep(.62, .97, c);
  const heroMode = scrollY < innerHeight * .7 && W > 900 && !infected;
  orbX += ((heroMode ? W * .71 : W * .5) - orbX) * .05;
  const orbY = H * .5;
  const R = Math.min(W, H) * (heroMode ? .3 : .3) * (1 + m * .55);

  rotY += .0022 + c * .006;
  const ry = rotY + (state.mx / W - .5) * .7 * (1 - m);
  const rx = -.28 + (state.my / H - .5) * .5 * (1 - m);
  const cyR = Math.cos(ry), syR = Math.sin(ry), cxR = Math.cos(rx), sxR = Math.sin(rx);

  // 瞳孔追随鼠标
  const tpx = clamp((state.mx - orbX) / (W * .5), -1, 1) * .62;
  const tpy = clamp((state.my - orbY) / (H * .5), -1, 1) * .16;
  pupX += (tpx - pupX) * .12; pupY += (tpy - pupY) * .12;

  // 眨眼
  if (m > .7 && now > nextBlink) { blinkT = 1; nextBlink = now + rand(2200, 6000); }
  let b = 1;
  if (blinkT > 0) { blinkT -= .07; b = Math.abs(Math.cos((1 - Math.max(0, blinkT)) * Math.PI)) * .95 + .05; }

  // 颜色
  const hue = lerp(228, 360, sstep(.28, .7, c));
  const sat = lerp(82, 92, c);
  const lig = c < .45 ? 56 : lerp(56, 48, sstep(.45, 1, c));

  // 光晕
  const glow = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, R * 1.6);
  glow.addColorStop(0, `hsla(${hue},90%,65%,${(.22 + m * .15).toFixed(2)})`);
  glow.addColorStop(1, `hsla(${hue},90%,65%,0)`);
  ctx.globalAlpha = 1; ctx.fillStyle = glow;
  ctx.fillRect(orbX - R * 1.6, orbY - R * 1.6, R * 3.2, R * 3.2);

  ctx.fillStyle = `hsl(${hue} ${sat}% ${lig}%)`;
  if (c > .6 && Math.random() < .006) spasm = 1;
  spasm *= .9;
  const jit = (c > .35 ? (c - .35) * .05 : 0) + spasm * .25;
  const t = now * .001;

  for (let i = 0; i < N; i++) {
    const i3 = i * 3;
    let x = SP[i3], y = SP[i3 + 1], z = SP[i3 + 2];
    // 后期球体表面开始“鼓包”
    if (c > .2) {
      const bump = 1 + (c - .2) * .22 * Math.sin(x * 6 + t * 1.3) * Math.sin(y * 5 - t);
      x *= bump; y *= bump; z *= bump;
    }
    const x1 = x * cyR - z * syR, z1 = x * syR + z * cyR;
    const y1 = y * cxR - z1 * sxR, z2 = y * sxR + z1 * cxR;

    let vis = 1, fx = x1, fy = y1, fz = z2;
    if (m > 0) {
      let ex = EY[i3], ey = EY[i3 + 1];
      if (EY[i3 + 2] === 1) {
        ex += pupX; ey += pupY;
        const u = ex / 1.5;
        const top = -.62 * Math.pow(Math.max(0, 1 - u * u), .85), bot = .5 * Math.pow(Math.max(0, 1 - u * u), .85);
        if (ey < top || ey > bot) vis = 1 - m;
      }
      ey *= b;
      fx = lerp(x1, ex, m); fy = lerp(y1, ey, m); fz = lerp(z2, .6, m);
    }
    if (jit) { fx += (Math.random() - .5) * jit; fy += (Math.random() - .5) * jit; }
    const depth = (fz + 1) * .5;
    const size = .7 + depth * 1.9;
    ctx.globalAlpha = (.12 + depth * .88) * vis;
    ctx.fillRect(orbX + fx * R, orbY + fy * R, size, size);
  }
  ctx.globalAlpha = 1;
}

/* ---------------- 胶片颗粒 ---------------- */
const gcv = $('#grain'), gctx = gcv.getContext('2d');
gcv.width = 180; gcv.height = 100;
const gimg = gctx.createImageData(180, 100);
let gFrame = 0;
function drawGrain(c) {
  gcv.style.opacity = (.035 + c * .22).toFixed(3);
  if (++gFrame % 2) return;
  const d = gimg.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  gctx.putImageData(gimg, 0, 0);
}

/* =========================================================
   主循环
   ========================================================= */
const prog = $('#progress');
function loop(now) {
  requestAnimationFrame(loop);
  if (!state.entered) return;

  const s = sample();
  let cT = s.c;
  if (infected) cT = Math.max(cT, .14);
  state.c    += (cT - state.c) * .07;
  state.orb  += (s.orb - state.orb) * .06;
  state.dark += ((state.scriptLock ? 0 : s.dark) - state.dark) * .08;

  const c = state.c;
  applyColors(c);
  applyStage(c);
  updateAlts(c);

  // 手电筒（轻微延迟 + 抖动）
  const delayed = window.CMPointerField?.point;
  if (delayed) {
    state.fx = delayed.x; state.fy = delayed.y;
  } else if (!root.hasAttribute('data-pointer-lag')) {
    state.fx += (state.mx - state.fx) * (motion.matches ? 1 : .14);
    state.fy += (state.my - state.fy) * (motion.matches ? 1 : .14);
  }
  const flick = !motion.matches && c > .75 && Math.random() < .03 ? rand(.7, 1) : 0;
  root.style.setProperty('--mx', state.fx.toFixed(1) + 'px');
  root.style.setProperty('--my', state.fy.toFixed(1) + 'px');
  root.style.setProperty('--dark', Math.max(state.dark, flick * state.dark * 1.05).toFixed(3));

  // 光标
  ringX += (state.mx - ringX) * .2; ringY += (state.my - ringY) * .2;
  ring.style.transform = `translate(${ringX}px,${ringY}px)`;

  // 进度条
  const max = document.documentElement.scrollHeight - innerHeight;
  prog.style.setProperty('--p', (scrollY / Math.max(1, max)).toFixed(4));

  updTower();
  updWords();
  updCorridor();
  if (!motion.matches) { updWarp(c); glitchTick(c); }
  drawOrb(now);
  drawGrain(c);
  audio.update(c);
}
requestAnimationFrame(loop);

/* =========================================================
   结局：考勤确认
   ========================================================= */
const endSec = $('#end'), term = $('#term'), badgeWrap = $('#badgeWrap');
const scareEl = $('#scare'), blackout = $('#blackout');
const d = new Date();
$('#badgeDate').textContent = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

let endStarted = false;
new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting && !endStarted && state.entered) { endStarted = true; runEnd(); }
}), { threshold: .3 }).observe(endSec);

const pd = e => e.preventDefault();
const pk = e => {
  if (e.defaultPrevented || e.target.closest?.('button, input, select, textarea, [role="slider"]')) return;
  if ([' ', 'PageUp', 'PageDown', 'End', 'Home', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
};
function lockScroll(on) {
  const f = on ? 'addEventListener' : 'removeEventListener';
  window[f]('wheel', pd, { passive: false });
  window[f]('touchmove', pd, { passive: false });
  window[f]('keydown', pk, { passive: false });
  body.toggleAttribute('data-cm-attendance-takeover', on);
  document.dispatchEvent(new Event('cm:homeaudio'));
}

async function typeLine(text, cls) {
  const span = document.createElement('span');
  if (cls) span.className = cls;
  term.appendChild(span);
  const cur = term.querySelector('.cur') || document.createElement('span');
  cur.className = 'cur'; term.appendChild(cur);
  for (const ch of text) {
    span.textContent += ch;
    if (ch !== ' ') audio.tick();
    if (!motion.matches) await sleep(cls ? 34 : 23);
  }
  term.insertBefore(document.createTextNode('\n'), cur);
  await sleep(motion.matches ? 60 : cls ? 440 : 200);
}

async function runEnd() {
  if (infected) {
    term.innerHTML = '';
    await typeLine(`> 检测到在册员工 ${displayName()} 重新接入内网终端。`);
    await typeLine('> 您的工牌状态正常，挂绳色标校验通过。', 'r');
    await typeLine('> 历史滞留记录已自动合并至今日考勤。');
    badgeWrap.classList.add('show');
    window.CMPortal?.returnAttendance(term);
    return;
  }
  state.scriptLock = true;
  lockScroll(true);
  window.scrollTo({ top: endSec.offsetTop + term.offsetTop - innerHeight * .22, behavior: 'smooth' });
  await sleep(900);

  const ms = performance.now() - state.startTime;
  const hh = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const mm = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
  const ss = String(Math.floor(ms / 1000) % 60).padStart(2, '0');

  term.innerHTML = '';
  await typeLine('> 澄明科技 EHR 门禁联控系统 v8.7');
  await typeLine('> 正在核验当前终端考勤数据……');
  await typeLine(`> 姓名：${displayName()}`);
  await typeLine('> 入楼核验 ………… 已记录');
  await typeLine('> 离楼签退 ………… 未检索到记录', 'r');
  await typeLine(`> 当前连续在楼时长 ${hh}:${mm}:${ss}`);
  await typeLine('> 依据澄明员工通用管理总则第十五条：');
  await typeLine('> 未完成五方注销流程前，系统自动延续在册编制与工位绑定。', 'r');
  await typeLine('> 正在生成内部通行凭证与 A-17 资产清单……');
  await sleep(700);
  await typeLine('> 提示：晚间在工区留岗期间，请勿随意回头张望非办公区域。', 'r');

  // 死寂
  if (!motion.matches) {
    await sleep(1400);
    audio.silence();
    blackout.classList.add('on');
    await sleep(400);
    scareEl.classList.add('on');
    audio.restore();
    audio.scream();
    for (let i = 0; i < 7; i++) {
      await sleep(rand(70, 150));
      scareEl.classList.toggle('inv');
    }
    await sleep(380);
    scareEl.classList.remove('on', 'inv');
    await sleep(900);
  }

  // 入职
  if (window.CMEmployee?.owner()) {
    location.reload();
    return;
  }
  if (CMEmployee.read().kind === 'offer') syncApplication();
  employmentId = window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  infected = true; save();
  window.CMPapers?.inheritVisitor();
  body.classList.add('infected');
  state.stage = -1;
  badgeWrap.classList.add('show');
  blackout.classList.remove('on');
  window.CMPortal?.issueBadge(badgeWrap);
  state.scriptLock = false;
  lockScroll(false);
  await sleep(200);
  badgeWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ---------------- 调试：?y=像素 直接跳到指定位置（静音） ---------------- */
const qs = new URLSearchParams(location.search);
if (qs.has('y')) {
  enter(false);
  setTimeout(() => window.scrollTo(0, +qs.get('y')), 50);
}

/* ---------------- 声音按钮 / 重置 ---------------- */
document.addEventListener('cm:audiochange', audio.sync);
$('#resetBtn').addEventListener('click', () => {
  CM.clear();
  window.CMPapers?.clearSession();
  window.CMCaseState?.clear();
  try { localStorage.removeItem(LS); } catch (e) {}
  window.scrollTo(0, 0);
  location.reload();
});

})();

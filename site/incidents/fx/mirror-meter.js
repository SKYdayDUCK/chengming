(() => {
  const assets = new URL('../../assets/', document.currentScript.src).href;
  const mono = 'Consolas, Microsoft YaHei, monospace';
  const sans = 'Microsoft YaHei, PingFang SC, sans-serif';
  const ink = '#cbdae6';
  const dim = '#8b9eaf';
  const ice = '#8ce0ed';
  const amber = '#efba7b';
  let nextId = 0;

  const clamp = value => Math.max(0, Math.min(1, value));
  const ramp = (time, start, end) => clamp((time - start) / (end - start));
  const smooth = value => value * value * (3 - 2 * value);
  const mix = (from, to, amount) => from + (to - from) * amount;
  const pos = value => Number(value).toFixed(2);
  const get = (g, name) => g.querySelector(`[data-part="${name}"]`);
  const attr = (node, name, value) => node.setAttribute(name, value);

  function label(x, y, value, { size = 13, fill = ink, align = 'start', type = sans, extra = '' } = {}) {
    return `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${align}" font-family="${type}" font-size="${size}" ${extra}>${value}</text>`;
  }

  function mount(g, title, source, markup) {
    const id = `cm-mirror-meter-${++nextId}`;
    g.innerHTML = `
      <defs>
        <linearGradient id="${id}-body" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#1c2834"/><stop offset="1" stop-color="#0c131d"/>
        </linearGradient>
        <linearGradient id="${id}-glass" x2="1" y2="1">
          <stop stop-color="#233849"/><stop offset=".55" stop-color="#142532"/><stop offset="1" stop-color="#101924"/>
        </linearGradient>
        <pattern id="${id}-grain" width="8" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 1.5h8" stroke="#bed2de" opacity=".055"/><path d="M1 5.5h1m4 1h1" stroke="#90b8cf" opacity=".12"/>
        </pattern>
      </defs>
      <path d="M0 0H760V382H0Z" fill="#131e29"/>
      <path d="M0 48H760M0 335H760" stroke="#2b3b49"/>
      <rect x="21" y="18" width="718" height="346" rx="7" fill="url(#${id}-body)" stroke="#425364"/>
      <path d="M34 57.5h692m-692 269h692" stroke="#495c6d" opacity=".75"/>
      <g fill="#60778b"><circle cx="34" cy="31" r="2"/><circle cx="726" cy="31" r="2"/><circle cx="34" cy="351" r="2"/><circle cx="726" cy="351" r="2"/></g>
      ${label(48, 43, title, { size: 14 })}
      ${label(710, 43, source, { size: 12, fill: dim, align: 'end', type: mono })}
      ${markup(id)}`;
    return id;
  }

  function panel(x, y, width, height, fill = '#101a25') {
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="${fill}" stroke="#435869"/>
      <path d="M${x + 8} ${y + 20}v-12h12m${width - 40} 0h12v12m-12 ${height - 40}h12v12h-12m-${width - 40} 0h-12v-12" fill="none" stroke="#6e899c" opacity=".45"/>`;
  }

  function mirrorFigure(id, name, x, y, isBarber, mirror) {
    const color = mirror ? '#909c9a' : '#c0baa7';
    return `<g transform="translate(${x} ${y})" fill="none" stroke="${color}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
      ${isBarber
        ? `<path d="M-51 59q50-10 102 0l-5 17h-92zM-34 76h68v8h-68Z" fill="#192020" stroke="#686a63"/><path d="M-45 42v20m90-20v20M-36 78v24m72-24v24m-58 1h44" stroke="url(#${id}-metal)" stroke-width="5"/>`
        : '<path d="M-64 92h128M-32 91l11-45m53 45L21 46" stroke="#677477"/>'}
      <path d="M-47 65l5-24c5-15 19-21 26-22L-11 4h22l6 15c10 2 26 9 29 24l4 22Z" fill="url(#${id}-cape)" stroke="#6c7a75"/>
      <path d="M-33 36q5 17 3 28m7-32 12 11 12 19m23-29q-4 11 0 28m8-20 7 18" stroke="#8a9587" opacity=".28"/>
      <path d="M-14 18Q-1 27 16 19" stroke="#b8b1a1" stroke-width="2"/>
      <g data-part="${name}-head">
        <path d="M-23-24q-8-6-7 3t8 9M23-24q8-6 7 3t-8 9" fill="#7f7366" stroke="#8d8679"/>
        <path d="M-24-31q1-24 24-26 23 2 24 26l-4 21Q17 1 7 8q-8 6-16 0-12-9-13-20Z" fill="url(#${id}-face)" stroke="#8f8d7a"/>
        <path d="M-23-21q-7-20 7-33 22-14 36 3 7 8 3 26l-6-11q-1-9-5-10-15 15-33 9Z" fill="#272c28" stroke="#4b5048"/>
        <path d="M-18-24q4-3 11-2m14 0q7-1 10 2M-16-21h6m19 0h6M0-21l-3 10 5 1m-8 5q6 3 12 0" stroke="#413b37" opacity=".84"/>
        <path d="M-18-17q2 14 12 20m18-18q5 0 7-2" stroke="#c1ab92" opacity=".54"/>
      </g>
      ${isBarber ? `<g data-part="${name}-movement" transform="translate(45 -32)">
        <path data-part="${name}-upper" d="M0 0h29l24-3L29-5 0-1Zm0-1-8-7q-12-5-11 3t14 4" fill="url(#${id}-metal)"/>
        <path data-part="${name}-lower" d="M0 0h29l24 3-24 2L0 1Zm0 1-8 7q-9 7-12 0t12-5" fill="url(#${id}-metal)"/>
        <circle cx="1" cy="0" r="2.3" fill="#798b86" stroke="#e3e2d2"/>
      </g>` : `<g data-part="${name}-movement"><path d="M30 35l19 16 16-23" stroke="#73807a" stroke-width="8"/><path d="M64 31l4-6 5-11m-6 13 1-14m-2 15-7-9" stroke="#a89a83" stroke-width="3"/></g>`}
    </g>`;
  }

  const C2 = {
    title: '镜像动作 600ms 延迟脱节', code: 'C2', duration: 1320, frames: [0, .65, 1],
    description: '实景动作先停。镜中对应动作晚 600 毫秒收尾，倒影最后稍稍偏头。',
    action: '重放动作',
    captions: ['实景与镜面同框记录，剪刀分开。', '实景的剪刀已经合拢，镜面仍在收拢。', '镜面晚 600 毫秒收尾，停在偏头的角度。'],
    options: [
      { value: 'salon', label: '理发室剪刀' },
      { value: 'double', label: '静音舱二重身', captions: ['舱内抬手试探，玻璃上有相似的人影。', '舱内手势已停，玻璃上的手臂仍在抬起。', '玻璃上的动作晚 600 毫秒收尾；人影偏头。'] },
      { value: 'normal', label: '同步记录', captions: ['两路记录同时启动。', '两侧剪刀同帧合拢。', '两路动作同时停止，记录偏差为零。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      const isBarber = variant !== 'double';
      const delay = variant === 'normal' ? 0 : 600;
      mount(g, '光学比对记录', isBarber ? '7F 西侧 / 理发室' : '静音舱 / 门边玻璃', id => `
        <defs>
          <clipPath id="${id}-actual"><path d="M58 110H361V273H58Z"/></clipPath>
          <clipPath id="${id}-reflection"><path d="M399 110H702V273H399Z"/></clipPath>
          <linearGradient id="${id}-silver" x2="1" y2=".38">
            <stop stop-color="#acb9b3" stop-opacity=".16"/><stop offset=".18" stop-color="#6f9693" stop-opacity=".06"/><stop offset=".73" stop-color="#8eaaa2" stop-opacity=".18"/><stop offset="1" stop-color="#c6c4b0" stop-opacity=".42"/>
          </linearGradient>
          <linearGradient id="${id}-face" x2="1" y2=".35"><stop stop-color="#695e54"/><stop offset=".45" stop-color="#a29481"/><stop offset="1" stop-color="#413f38"/></linearGradient>
          <linearGradient id="${id}-cape" x2="1" y2=".7"><stop stop-color="#4e5b55"/><stop offset=".44" stop-color="#283b38"/><stop offset="1" stop-color="#16282a"/></linearGradient>
          <linearGradient id="${id}-metal" x2="0" y2="1"><stop stop-color="#dbe1d8"/><stop offset=".5" stop-color="#627370"/><stop offset="1" stop-color="#b3b7aa"/></linearGradient>
        </defs>
        ${panel(47, 72, 325, 239, `url(#${id}-glass)`)}
        ${panel(388, 72, 325, 239, `url(#${id}-glass)`)}
        <g clip-path="url(#${id}-actual)">
          <image href="${assets}${isBarber ? 'salon' : 'booth'}.webp" x="58" y="103" width="303" height="171" preserveAspectRatio="xMidYMid slice" opacity=".64"/>
          <path d="M58 110h303v163H58Z" fill="#151e22" opacity=".35"/>
          ${mirrorFigure(id, 'actual', 204, 180, isBarber, false)}
        </g>
        <g clip-path="url(#${id}-reflection)">
          <image href="${assets}${isBarber ? 'salon' : 'booth'}.webp" x="0" y="104" width="308" height="172" preserveAspectRatio="xMidYMid slice" opacity=".48" transform="translate(705 0) scale(-1 1)"/>
          <path d="M399 110h303v163H399Z" fill="#172827" opacity=".58"/>
          ${mirrorFigure(id, 'reflection', 545, 180, isBarber, true)}
          <path d="M405 110l14 163h258l11-163Z" fill="url(#${id}-silver)" stroke="#849a90" stroke-width=".8"/>
          <path d="M410 111l14 162m246 0 11-162" stroke="#17312e" opacity=".62"/>
        </g>
        <path d="M58 108h303m38 0h303M58 274h303m38 0h303" stroke="#506b7b" opacity=".55"/>
        <path d="M403 255l133-141h39L443 255m116 0 133-141h12L571 255" fill="#b9d9ec" opacity=".07"/>
        <path d="M58 110h303v162H58Zm341 0h303v162H399Z" fill="url(#${id}-grain)"/>
        ${label(65, 96, '实景框')} ${label(406, 96, '镜面框')}
        <circle cx="348" cy="91" r="3" fill="${ice}"/><circle data-part="light" cx="689" cy="91" r="3" fill="${ice}"/>
        ${label(65, 296, '', { extra: 'data-part="actual-state"' })}
        ${label(406, 296, '', { extra: 'data-part="reflection-state"' })}
        ${label(710, 349, '0 ms', { size: 16, type: mono, align: 'end', fill: ice, extra: 'data-part="deviation"' })}
        ${label(48, 349, '动作时间偏差', { size: 12, fill: dim })}`);
      const phases = ['actual', 'reflection'].map(name => ({
        head: get(g, `${name}-head`), movement: get(g, `${name}-movement`), state: get(g, `${name}-state`),
        upper: get(g, `${name}-upper`), lower: get(g, `${name}-lower`)
      }));
      const deviation = get(g, 'deviation');
      const light = get(g, 'light');
      const end = 420 + 24 * seed;
      return progress => {
        const time = progress * C2.duration;
        phases.forEach(({ head, movement, state, upper, lower }, index) => {
          const localTime = time - index * delay;
          const movementProgress = smooth(ramp(localTime, 80, end));
          const turning = index && delay ? smooth(ramp(localTime, end - 115, end)) : 0;
          attr(head, 'transform', `rotate(${pos(turning * (10 + seed * 4))} 0 -15)`);
          if (isBarber) {
            const angle = mix(20, 1.5, movementProgress);
            attr(upper, 'transform', `rotate(${-angle} 1 0)`);
            attr(lower, 'transform', `rotate(${angle} 1 0)`);
            attr(movement, 'transform', `translate(${pos(45 - 8 * movementProgress)} -32)`);
          } else {
            attr(movement, 'transform', `rotate(${pos(-86 * movementProgress)} 30 35)`);
          }
          state.textContent = localTime < 80 ? '待动作' : localTime < end ? '动作进行中' : '动作已停止';
        });
        const drift = delay && time >= end;
        attr(light, 'fill', drift ? amber : ice);
        attr(deviation, 'fill', drift ? amber : ice);
        deviation.textContent = `${drift ? Math.round(Math.min(delay, time - end)) : 0} ms`;
      };
    }
  };

  const C3 = {
    title: '玻璃内壁急促结雾', code: 'C3', duration: 1600, frames: [0, .51, 1],
    description: '新风停转，水汽沿视口内壁四边向中心蔓延，1.2 秒内背景失焦至 10 px。',
    action: '调阅玻璃视口',
    captions: ['玻璃清晰，新风运行，舱外无人。', '新风停转，水汽由内壁四边向中间漫过去。', '背景失焦，雾里留下手掌形的空处。'],
    options: [
      { value: 'palm', label: '静音舱手掌' },
      { value: 'face', label: '宿舍镜面人脸', captions: ['深夜镜面仍能照出瓷砖和门框。', '水汽沿镜框向中间蔓延。', '边缘完全失焦，中央留下一块人脸形的空处。'] },
      { value: 'normal', label: '正常换气', captions: ['新风运行，玻璃清晰。', '扇叶持续转动，边缘凝结散去。', '视口保持清晰。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      const face = variant === 'face';
      const normal = variant === 'normal';
      const opening = face
        ? 'M358 143C383 118 435 133 439 174c4 29-13 64-38 70-23 5-45-21-52-47-6-23-4-42 9-54Z'
        : 'M363 247c-9-12-11-26-22-37-9-9-29-21-26-30 5-14 22 1 35 9l-13-35c-4-11 3-14 9-4l14 24-8-38c-3-14 7-15 11-3l11 36-2-48c-1-13 10-14 12 0l7 47 8-37c3-12 13-9 11 2l-5 54 9-13c8-11 17-5 11 8l-12 28c-4 12-12 20-16 37Z';
      const id = mount(g, '玻璃视口 / 内壁结露', face ? '员工宿舍 / 卫生间' : '静音舱 / 新风回路', prefix => `
        <defs>
          <clipPath id="${prefix}-window"><rect x="64" y="79" width="632" height="232" rx="7"/></clipPath>
          <clipPath id="${prefix}-opening"><path d="${opening}"/></clipPath>
          <filter id="${prefix}-focus" x="-15%" width="130%" y="-30%" height="160%"><feGaussianBlur data-part="blur" stdDeviation="0"/></filter>
          <filter id="${prefix}-soft-edge"><feGaussianBlur stdDeviation="3.5"/></filter>
          <mask id="${prefix}-fog-cut" maskUnits="userSpaceOnUse" x="64" y="79" width="632" height="232"><rect x="64" y="79" width="632" height="232" fill="white"/><path d="${opening}" fill="black" filter="url(#${prefix}-soft-edge)"/></mask>
          <radialGradient id="${prefix}-steam">
            <stop stop-color="#d3e6e1" stop-opacity=".8"/><stop offset=".58" stop-color="#bbd4d1" stop-opacity=".58"/><stop offset="1" stop-color="#9bb8b8" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${prefix}-bead" cx=".42" cy=".73" r=".65">
            <stop stop-color="#263e40" stop-opacity=".2"/><stop offset=".65" stop-color="#314c51" stop-opacity=".33"/><stop offset="1" stop-color="#d3ebe8" stop-opacity=".89"/>
          </radialGradient>
          <g id="${prefix}-room">
            <rect x="54" y="69" width="652" height="252" fill="#374e5a"/>
            <path d="M54 84h652v36H54Zm0 173h652v64H54Z" fill="#435c65"/>
            <path d="M54 98h652m-652 24h652M54 157h652m-652 48h652m-652 49h652m-652 21h652m-652 23h652M137 120v137m85-137v137m313-137v137m85-137v137" stroke="#213942" opacity=".78"/>
            <path d="M274 100h220v196H274Z" fill="#263d46" stroke="#8397a0" stroke-width="4"/>
            <path d="M290 111h185v187H290Z" fill="#1d313c"/><path d="M275 276h219m-38-45h14" stroke="#879ca3" stroke-width="4"/>
            <path d="M126 125h93M541 125h93" stroke="#bfe3e7" stroke-width="4" opacity=".57"/>
            <path d="M481 116v171" stroke="#70878f"/>
            <image href="${assets}${face ? 'washroom-after' : 'booth'}.webp" x="54" y="69" width="652" height="252" preserveAspectRatio="xMidYMid slice" opacity=".81"/>
            <path d="M54 69h652v252H54Z" fill="#16252e" opacity=".24"/>
            <path d="M273 83v223m211-223v223" stroke="#577574" opacity=".33"/>
          </g>
        </defs>
        ${panel(47, 70, 666, 250, '#263946')}
        <g clip-path="url(#${prefix}-window)">
          <use href="#${prefix}-room" filter="url(#${prefix}-focus)"/>
          <g data-part="opening" clip-path="url(#${prefix}-opening)" opacity="0"><use href="#${prefix}-room"/></g>
          <g mask="url(#${prefix}-fog-cut)">
            <g data-part="fog" fill="url(#${prefix}-steam)">
              ${[[87, 98], [172, 77], [271, 86], [384, 81], [505, 86], [620, 74], [686, 119], [664, 232], [674, 299], [565, 311], [460, 307], [332, 309], [209, 309], [102, 302], [69, 225], [80, 172]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1"/>`).join('')}
            </g>
            <g data-part="condensation" opacity="0">
              ${Array.from({ length: 208 }, (_, i) => {
                const x = 68 + ((i * 137.57 + seed * 17) % 625);
                const y = 80 + ((i * 83.71 + seed * 23) % 232);
                const radius = i % 13 === 0 ? 2.65 : .43 + i % 7 * .177;
                const edgeDistance = Math.min(x - 64, 696 - x, y - 79, 311 - y);
                return `<g data-distance="${pos(edgeDistance)}" transform="translate(${pos(x)} ${pos(y)})">
                  <ellipse rx="${pos(radius)}" ry="${pos(radius * 1.31)}" fill="url(#${prefix}-bead)"/>
                  <circle cx="${pos(-radius * .38)}" cy="${pos(-radius * .62)}" r="${pos(radius * .22)}" fill="#eff5e7" opacity=".66"/>
                </g>`;
              }).join('')}
              ${[[91,117], [124,178], [651,111], [674,164], [617,196]].map(([x, y]) => `
                <g transform="translate(${x} ${y})">
                  <path data-part="drip-track" d="M0 0q-3 18 0 35t-2 41" fill="none" stroke="#607d7e" stroke-width="1.2"/>
                  <g data-part="drip-tip"><ellipse rx="2.2" ry="3.4" fill="url(#${prefix}-bead)"/><circle cx="-.65" cy="-1.2" r=".55" fill="#eef5e4"/></g>
                </g>`).join('')}
            </g>
          </g>
          <path d="M72 208l134-125h42L101 218m439 92 154-144v34L578 310" fill="#dcf5f8" opacity=".08"/>
          <rect x="64" y="79" width="632" height="232" fill="url(#${prefix}-grain)"/>
        </g>
        <circle cx="63" cy="345" r="11" fill="#213441" stroke="#587380"/>
        <path data-part="fan" d="M63 345c1-9 7-9 6-5-1 2-3 4-6 5m0 0c-9 0-9 7-5 6 3-1 4-3 5-6m0 0c5 6 9 4 7 1-2-2-4-2-7-1Z" fill="${ice}"/>
        ${label(85, 349, '', { extra: 'data-part="fan-state"' })}
        ${label(710, 349, '', { size: 12, type: mono, align: 'end', fill: ice, extra: 'data-part="focus-value"' })}`);
      const droplets = [...g.querySelectorAll('[data-distance]')].map(dot => [dot, Number(dot.dataset.distance)]);
      const tracks = [...g.querySelectorAll('[data-part="drip-track"]')];
      const tips = [...g.querySelectorAll('[data-part="drip-tip"]')];
      const fog = [...get(g, 'fog').children];
      const blur = g.querySelector(`[id="${id}-focus"] feGaussianBlur`);
      const openingLayer = get(g, 'opening');
      const condensation = get(g, 'condensation');
      const fan = get(g, 'fan');
      const fanState = get(g, 'fan-state');
      const focusValue = get(g, 'focus-value');
      return progress => {
        const time = progress * C3.duration;
        const fogged = normal ? .055 * Math.sin(Math.PI * progress) : smooth(ramp(time, 105, 1305));
        attr(blur, 'stdDeviation', pos(10 * fogged));
        attr(openingLayer, 'opacity', normal ? 0 : pos(fogged * .94));
        attr(condensation, 'opacity', normal ? pos(fogged * .36) : pos(fogged * .95));
        fog.forEach((ellipse, index) => {
          attr(ellipse, 'rx', pos(mix(2, 163 + index % 4 * 16, fogged)));
          attr(ellipse, 'ry', pos(mix(1, 131 + index % 5 * 9, fogged)));
          attr(ellipse, 'opacity', pos(fogged * .92));
        });
        droplets.forEach(([dot, distance]) => {
          attr(dot, 'opacity', pos(smooth(ramp(fogged * 128 - distance, 0, 26))));
        });
        tracks.forEach((track, index) => {
          const running = normal ? 0 : smooth(ramp(time, 575 + index * 69, 1290 + index * 51));
          const reach = running * (35 + (index % 3) * 13);
          attr(track, 'stroke-dasharray', `${pos(reach)} 90`);
          attr(track, 'opacity', pos(.54 * running));
          attr(tips[index], 'transform', `translate(${pos(-2.2 * Math.sin(running * 2))} ${pos(reach)})`);
          attr(tips[index], 'opacity', pos(smooth(ramp(running, 0, .19))));
        });
        attr(fan, 'transform', `rotate(${pos((normal ? time : Math.min(105, time)) * .68)} 63 345)`);
        attr(fan, 'fill', normal || time < 105 ? ice : dim);
        fanState.textContent = face ? '镜面内侧' : normal || time < 105 ? '新风运行' : '新风停转';
        focusValue.textContent = `背景模糊 ${pos(10 * fogged)} px`;
      };
    }
  };

  function opticalArt(variant, seed) {
    if (variant === 'dining-stare') {
      return `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M224 106h312v119H224Zm25 0v119m262-119v119m-146-119v100m24-100v100" opacity=".32"/>
        <path d="M321 233h123l29 31H286Zm3 29v22m115-22v22" fill="#182b36" opacity=".9"/>
        <path d="M355 229v-36q0-20 26-20t30 20v36m-51-11 54-5m-50-28 24 35m-6-20 51 21" fill="#263b49"/>
        <ellipse cx="420" cy="225" rx="24" ry="6" opacity=".55"/>
        <g data-part="diner-head">
          <path d="M357 161c0-18 11-30 23-30s23 12 23 30c0 16-11 29-23 29s-23-13-23-29Z" fill="#2d4250"/>
          <path d="M367 155q13-6 26 0m-23 6h4m12 0h4m-14 14h9" opacity=".75"/>
        </g>
        <path data-part="diner-chopsticks" d="M418 205l28-8m-26 13 29-8"/>
      </g>`;
    }
    if (variant === 'static') {
      return `<g fill="none" stroke="currentColor" opacity=".87">
        ${Array.from({ length: 22 }, (_, index) => {
          const y = 101 + index * 8.5;
          const offset = Math.sin(index * 2.79 + seed) * 18;
          return `<path d="M214 ${y}h${pos(125 + offset)}l18 -3h${pos(81 - offset)}l24 4h84" stroke-width="${index % 4 === 0 ? 2.25 : 1}" opacity="${pos(.32 + index % 7 / 10)}"/>`;
        }).join('')}
        <path d="M242 147h136m13 0h118m-261 73h95l17-6h88m9 0h51" stroke-width="3"/>
      </g>`;
    }
    return `<g fill="none" stroke="currentColor" stroke-width="2.1" style="stroke-linejoin:round">
      <path d="M380 104l88 47v79l-88 52-88-52v-79Z"/><path d="M380 120l71 42v57l-71 43-71-43v-57Z" opacity=".68"/>
      <path d="M380 133v119m-71-33 142-57m-142 0 142 57m-121-26 50-43 50 43-50 40Z" opacity=".63"/>
      <path d="M331 193q49-53 98 0-49 53-98 0Z" stroke-width="3"/>
      <path d="M380 168l15 25-15 25-15-25Z" fill="currentColor" opacity=".6"/>
      <circle cx="380" cy="193" r="5" fill="#203242"/>
      <path d="M380 104v-9m-88 56-9-5m185 5 9-5m-185 84-9 6m185-6 9 6m-97 46v10" opacity=".7"/>
    </g>`;
  }

  const C4 = {
    title: '跨维凝视色散失焦', code: 'C4', duration: 1600, frames: [0, .52, 1],
    description: '焦点附近的红蓝通道逐渐错开，图形轻微旋转拉伸，约 1.5 秒后取景整体失焦。',
    action: '重放对焦记录',
    captions: ['徽标在焦点中心，轮廓清楚。', '红蓝通道在焦点两侧分离，线条轻微拉伸。', '取景框内整体失焦，图像向光轴后方退开。'],
    options: [
      { value: 'emblem', label: '展厅客户徽标' },
      { value: 'static', label: '大礼堂大屏灰纹', captions: ['灰纹集中在大屏中段。', '灰纹出现红蓝重边，线条轻微扭转。', '大屏轮廓和灰纹一道失焦。'] },
      { value: 'normal', label: '正常对焦', captions: ['图形进入取景框。', '镜组往返寻找焦点，轮廓逐渐转清。', '各色通道对齐，焦点锁定。'] },
      { value: 'dining-stare', label: '靠窗食客', captions: ['食客低头抬筷。', '筷子停住，食客回头。', '两道重影沿同一张桌面分开。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      const normal = variant === 'normal';
      const dining = variant === 'dining-stare';
      const source = dining ? '员工食堂 / 靠窗餐桌' : variant === 'static' ? '大礼堂 / 主屏回放' : '展厅 / 客户素材';
      const background = dining ? 'canteen' : variant === 'static' ? 'auditorium' : 'exhibit';
      mount(g, '光学取景 / 焦点校准', source, id => `
        <defs>
          <clipPath id="${id}-view"><rect x="61" y="77" width="638" height="236" rx="5"/></clipPath>
          <filter id="${id}-defocus" x="-30%" width="160%" y="-30%" height="160%"><feGaussianBlur data-part="defocus" stdDeviation="0"/></filter>
          <radialGradient id="${id}-vignette"><stop stop-color="#59778b" stop-opacity=".45"/><stop offset="1" stop-color="#090e17" stop-opacity=".65"/></radialGradient>
          <linearGradient id="${id}-glass-edge" x2="1" y2=".85"><stop stop-color="#b6c0bf" stop-opacity=".32"/><stop offset=".29" stop-color="#8a9e99" stop-opacity="0"/><stop offset=".81" stop-color="#62767c" stop-opacity=".06"/><stop offset="1" stop-color="#9dbcb6" stop-opacity=".23"/></linearGradient>
          <g id="${id}-optics">${opticalArt(variant, seed)}</g>
        </defs>
        ${panel(47, 69, 666, 251, `url(#${id}-glass)`)}
        <g clip-path="url(#${id}-view)">
          <rect x="61" y="77" width="638" height="236" fill="url(#${id}-vignette)"/>
          <g data-part="view" filter="url(#${id}-defocus)">
            <image href="${assets}${background}.webp" x="42" y="62" width="677" height="267" preserveAspectRatio="xMidYMid slice" opacity=".47"/>
            <path d="M48 72h660v247H48Z" fill="#07131b" opacity=".49"/>
            <ellipse data-part="lens-ghost" cx="528" cy="145" rx="27" ry="13" fill="none" stroke="#b4cbc0" stroke-width="2" opacity="0"/>
            <path d="M94 105h572v177H94Zm25 16h522v148H119Zm39 16h445v118H158Z" fill="none" stroke="#577181" opacity=".45"/>
            <path d="M94 194h97m378 0h97M380 78v15m0 201v19" stroke="#617b8e" stroke-dasharray="4 6" opacity=".64"/>
            <g data-part="red" color="#c45f7a" opacity="0"><use href="#${id}-optics"/></g>
            <g data-part="blue" color="#529ae5" opacity="0"><use href="#${id}-optics"/></g>
            <g data-part="main" color="#c5d4d8"><use href="#${id}-optics"/></g>
          </g>
          <path d="M61 77H699V313H61Z" fill="url(#${id}-glass-edge)" pointer-events="none"/>
          <path d="M63 311h634l-9-7H72Z" fill="#090f14" opacity=".62"/>
          <path d="M76 105V92h17m574 0h17v13m0 177v15h-17m-574 0H76v-15" stroke="#a1bbc9" fill="none"/>
          <path d="M372 194h16m-8-8v16" stroke="#c7dbe4" opacity=".38"/>
          <rect x="61" y="77" width="638" height="236" fill="url(#${id}-grain)"/>
        </g>
        ${label(48, 349, '', { extra: 'data-part="focus-state"' })}
        ${label(710, 349, '', { size: 12, align: 'end', type: mono, extra: 'data-part="scale"' })}`);
      const defocus = get(g, 'defocus');
      const optics = get(g, 'view');
      const channels = ['red', 'blue', 'main'].map(name => get(g, name));
      const focusState = get(g, 'focus-state');
      const scaleLabel = get(g, 'scale');
      const dinerHead = get(g, 'diner-head');
      const chopsticks = get(g, 'diner-chopsticks');
      const ghost = get(g, 'lens-ghost');
      return progress => {
        const time = progress * C4.duration;
        if (dining) {
          const turn = smooth(ramp(time, 320, 670));
          attr(dinerHead, 'transform', `translate(${pos(9 * (1 - turn))} 0) rotate(${pos(24 * (1 - turn))} 380 170)`);
          attr(chopsticks, 'transform', `rotate(${pos(13 * (1 - turn) * Math.sin(time / 74))} 418 205)`);
        }
        const separation = normal ? 0 : smooth(ramp(time, 115, 1030));
        const failure = normal ? 0 : smooth(ramp(time, 1130, 1500));
        const blur = normal ? 3.7 * (1 - smooth(ramp(time, 0, 680))) : .45 * separation + 7.8 * failure;
        const distance = 17 * separation * (1 - failure * .46);
        const tension = 7 * separation * (1 - failure);
        attr(defocus, 'stdDeviation', pos(blur));
        attr(optics, 'transform', `translate(380 194) scale(${pos(1 - .18 * failure)}) translate(-380 -194)`);
        attr(ghost, 'transform', `translate(${pos(separation * 40 - failure * 18)} ${pos(failure * 26)}) scale(1 ${pos(1 + failure * .4)})`);
        attr(ghost, 'opacity', normal ? 0 : pos(separation * (.18 + .22 * failure)));
        channels.forEach((channel, index) => {
          const side = [1, -1, 0][index];
          attr(channel, 'transform', `translate(${pos(side * distance)} ${pos(-side * distance * (.23 + .08 * seed))}) rotate(${pos(tension * (side || .36))} 380 194) translate(380 194) scale(${pos(1 + .10 * separation)} ${pos(1 - .07 * separation)}) translate(-380 -194)`);
          attr(channel, 'opacity', side ? pos(separation * .88) : pos(1 - .32 * separation));
        });
        const failed = failure > .89;
        focusState.textContent = failed ? '对焦未锁定' : separation > .12 ? '光轴偏移' : '校准中';
        if (normal && time > 680) focusState.textContent = '焦点已锁定';
        attr(focusState, 'fill', failed ? amber : ink);
        scaleLabel.textContent = `红蓝通道偏差 ${pos(distance * 2)} px`;
      };
    }
  };

  function diningDistance(g, approach) {
    const first = 134;
    const last = 618;
    const tableGap = (last - first) / 4;
    mount(g, '监控回放 / 桌距复核', '员工食堂 / 靠窗餐区', () => `
      ${panel(47, 72, 665, 240)}
      <path d="M75 118h111m-111 4h111m-102-8v13m93-13v13" stroke="#739aab" fill="none"/>
      ${label(80, 105, '靠窗')}
      ${label(673, 105, '出口', {align: 'end'})}
      ${Array.from({length: 5}, (_, index) => {
        const x = first + index * tableGap;
        return `<rect x="${x - 34}" y="149" width="68" height="54" rx="4" fill="${index === 0 ? '#4a3336' : '#203647'}" stroke="#546f81"/>
          <path d="M${x - 19} 143h38m-38 66h38" stroke="#617d8d" stroke-width="5" stroke-linecap="round"/>
          ${label(x, 181, index === 0 ? '已就座' : '空桌', {align: 'middle', size: 12})}`;
      }).join('')}
      <path d="M${first} 257H${last}" stroke="#3d5668" stroke-dasharray="5 5"/>
      <line data-part="dining-range" x1="${first}" x2="${last}" y1="257" y2="257" stroke="${ice}" stroke-width="2"/>
      <circle cx="${first}" cy="257" r="6" fill="${amber}"/>
      <circle data-part="dining-position" cx="${last}" cy="257" r="6" fill="${ice}"/>
      ${label(49, 350, '', {extra: 'data-part="dining-count"'})}`);
    const position = get(g, 'dining-position');
    const range = get(g, 'dining-range');
    const count = get(g, 'dining-count');
    return progress => {
      const step = smooth(ramp(progress, .17, .72));
      const x = approach ? mix(last, first + tableGap * 2, step) : last;
      const close = approach && step > .9;
      attr(position, 'cx', pos(x));
      attr(range, 'x2', pos(x));
      attr(position, 'fill', close ? amber : ice);
      attr(range, 'stroke', close ? amber : ice);
      count.textContent = close ? '相隔 1 张空桌 / 距离不足' :
        approach && step > .4 ? '相隔 2 张空桌' : '相隔 3 张空桌 / 靠出口一侧';
    };
  }

  const segmentPaths = [
    'M5 1h18l3 3-3 3H5L2 4Z', 'M25 8l3-3 3 3v17l-3 3-3-3Z', 'M25 32l3-3 3 3v17l-3 3-3-3Z',
    'M5 50h18l3 3-3 3H5l-3-3Z', 'M0 32l3-3 3 3v17l-3 3-3-3Z', 'M0 8l3-3 3 3v17l-3 3-3-3Z', 'M5 25h18l3 3-3 3H5l-3-3Z'
  ];
  const segments = ['012345', '12', '01643', '01623', '5612', '05623', '056432', '012', '0123456', '012356'];

  function digits(element, value, color = ice) {
    const previous = element.getAttribute('data-reading');
    if (previous === `${value}${color}`) return;
    attr(element, 'data-reading', `${value}${color}`);
    let x = 0;
    element.innerHTML = [...value].map(digit => {
      const start = x;
      x += digit === '.' ? 14 : 38;
      let glyph = digit === '.' ? '<circle cx="4" cy="53" r="3.5"/>' : '<path d="M2 28h23v5H2Zm9-9h5v23h-5Z"/>';
      if (segments[digit]) {
        glyph = segmentPaths.map((path, index) => `<path d="${path}" opacity="${segments[digit].includes(index) ? 1 : .12}"/>`).join('');
      }
      return `<g transform="translate(${start} 0)" fill="${color}">${glyph}</g>`;
    }).join('');
  }

  function grid(x, y, width, height, rows = 4, columns = 6) {
    const horizontal = Array.from({ length: rows + 1 }, (_, index) => `M${x} ${pos(y + index * height / rows)}h${width}`).join(' ');
    const vertical = Array.from({ length: columns + 1 }, (_, index) => `M${pos(x + index * width / columns)} ${y}v${height}`).join(' ');
    return `<path d="${horizontal} ${vertical}" fill="none" stroke="#324758" stroke-width="1" opacity=".85"/>`;
  }

  function sampleLine(values, elapsed, duration, x, width, yForValue, step = 20) {
    const count = Math.floor(elapsed / step);
    const samples = Array.from({ length: count + 1 }, (_, index) => index * step);
    if (samples[count] !== elapsed) samples.push(elapsed);
    return samples.map(time => `${pos(x + width * time / duration)},${pos(yForValue(values(time)))}`).join(' ');
  }

  function line(name, color, { width = 2.5 } = {}) {
    return `<polyline data-part="${name}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }

  const D1 = {
    title: '负载/体重曲线归零后自回升', code: 'D1', duration: 1800, frames: [0, .52, 1],
    description: '空载归零，停一秒后按固定步进重新加重。仪表和历史曲线取自同一组重量读数。',
    action: '重放负载记录',
    captions: ['离席前压力为 62.4 kg。', '座面已空，数值归零并保持一秒。', '重量自行回升至 62.4 kg，曲线锁成水平线。'],
    options: [
      { value: 'seat', label: '空椅 / 62.4 kg' },
      { value: 'lift', label: '空梯 / +68 kg', captions: ['轿厢载荷记录为 +68 kg。', '轿厢已空，读数归零并停留一秒。', '无人进入，载荷按步进涨至 +68 kg。'] },
      { value: 'scale', label: '空秤 / 8 g', captions: ['称重台记录为 8.0 g。', '秤盘已空，读数归零并停留一秒。', '秤盘空置，读数重新锁在 8.0 g。'] },
      { value: 'normal', label: '正常回零', captions: ['离席前压力为 62.4 kg。', '空椅传感器回到零值。', '座面保持空置，读数持续为零。'] }
    ],
    mount(g, { variant }) {
      const scale = variant === 'scale';
      const lift = variant === 'lift';
      const inspection = variant === 'inspection-seat';
      const double = variant === 'double-seat';
      const lighting = variant === 'desk-light' || variant === 'night-light';
      const standby = variant === 'exhibit-power';
      const normal = variant === 'normal' || inspection;
      const initial = lighting ? 420 : standby ? 1 : scale ? 8 : lift ? 68 : 62.4;
      const maximum = double ? 124.8 : initial;
      const unit = lighting ? 'lx' : standby ? '' : scale ? 'g' : 'kg';
      const release = 190;
      const returnAt = release + 1000;
      const steps = 6;
      const stepMs = 73;
      const finalStep = returnAt + stepMs * (steps - 1);
      const values = time => {
        if (time < release || standby) return initial;
        if (normal || time < returnAt) return 0;
        return maximum * Math.min(steps, 1 + Math.floor((time - returnAt) / stepMs)) / steps;
      };
      const name = lighting ? '照度传感器 / 桌灯回路' : standby ? '展厅 / 待机遥测' : '压力传感器 / 载荷回放';
      const location = scale ? 'B1 / 电子称重台' : lift ? 'B 组二号梯 / 载荷监测'
        : standby ? '1–2F / 西翼展厅' : inspection || double || lighting ? '体验馆 / A-17' : '压力传感器 / 理发座椅';
      mount(g, name, location, id => `
        <defs>
          <linearGradient id="${id}-cell" x2="0" y2="1"><stop stop-color="#455853"/><stop offset=".42" stop-color="#76817a"/><stop offset=".58" stop-color="#2e3c3d"/><stop offset="1" stop-color="#576966"/></linearGradient>
          <linearGradient id="${id}-display" x2=".8" y2="1"><stop stop-color="#b8d4cb" stop-opacity=".19"/><stop offset=".65" stop-color="#86a49f" stop-opacity=".035"/><stop offset="1" stop-color="#86a49f" stop-opacity="0"/></linearGradient>
        </defs>
        ${panel(47, 73, 245, 240)} ${panel(306, 73, 407, 240)}
        ${label(65, 102, lighting ? '当前照度' : standby ? '总闸触点' : '当前载荷')} ${label(322, 102, standby ? '待机回传 / 心跳' : '传感器读数 / 历史曲线')}
        <circle data-part="led" cx="267" cy="96" r="4" fill="${ice}"/>
        <rect x="63" y="124" width="211" height="95" rx="4" fill="#08131c" stroke="#394c5c"/>
        <g data-part="digits" transform="translate(82 144) scale(${double ? .86 : .98})"/>
        ${label(255, 202, unit, { size: 14, align: 'end', type: mono, fill: dim })}
        <path d="M64 125h208v13L66 174Z" fill="url(#${id}-display)"/>
        <rect x="72" y="235" width="53" height="57" rx="3" fill="#0b151d" stroke="#435655"/>
        <g data-part="loaded" fill="#aad9e6" stroke="#aad9e6">
          ${scale ? '<path d="M89 247h18v10H89z" fill="none"/>' : '<circle cx="99" cy="242" r="3"/><path d="M96 249h6l5 9H93Z"/>'}
        </g>
        <path data-part="load-plate" d="M77 266h42l-3 6H81Z" fill="url(#${id}-cell)" stroke="#a1aba0"/>
        <path d="M81 286h35m-32-1 2-9m27 9-2-9" stroke="#576b66" stroke-width="2"/>
        ${label(130, 273, '', { extra: 'data-part="seat-state"' })}
        ${grid(366, 134, 321, 131)}
        ${label(357, 142, standby ? '在线' : `${maximum}`, { size: 12, align: 'end', type: mono, fill: dim })}
        ${label(357, 269, '0.0', { size: 12, align: 'end', type: mono, fill: dim })}
        ${label(366, 289, '0 s', { size: 11, type: mono, fill: dim })}
        ${label(687, 289, '1.8 s', { size: 11, type: mono, fill: dim, align: 'end' })}
        <path d="M${366 + 321 * release / D1.duration} 134v131" stroke="#66737e" stroke-dasharray="3 4"/>
        <path d="M${366 + 321 * returnAt / D1.duration} 134v131" stroke="#9aae9b" stroke-dasharray="1 5" opacity=".5"/>
        <rect data-part="locked-weight" x="${366 + 321 * finalStep / D1.duration}" y="134" width="${321 * (1 - finalStep / D1.duration)}" height="131" fill="#ae8d60" opacity="0"/>
        ${line('line', ice)}<circle data-part="cursor" r="4.5" fill="${ice}"/>
        ${label(48, 349, '', { extra: 'data-part="load-state"' })}
        ${label(710, 349, '', { size: 12, type: mono, align: 'end', fill: dim, extra: 'data-part="load-time"' })}`);
      const reading = get(g, 'digits');
      const trace = get(g, 'line');
      const marker = get(g, 'cursor');
      const lamp = get(g, 'led');
      const load = get(g, 'loaded');
      const plate = get(g, 'load-plate');
      const lockedWeight = get(g, 'locked-weight');
      const seatState = get(g, 'seat-state');
      const loadState = get(g, 'load-state');
      const loadTime = get(g, 'load-time');
      const y = value => 265 - value / maximum * 131;
      return progress => {
        const time = progress * D1.duration;
        const current = values(time);
        const unoccupied = time >= release;
        const returned = !normal && time >= returnAt;
        const color = returned ? amber : ice;
        const display = standby ? String(Number(!unoccupied)) : lighting ? current.toFixed(0) : current.toFixed(1);
        digits(reading, lift && current ? `+${Math.round(current)}` : display, color);
        attr(trace, 'points', sampleLine(values, time, D1.duration, 366, 321, y, 5));
        attr(trace, 'stroke', color);
        attr(marker, 'cx', 366 + 321 * progress);
        attr(marker, 'cy', y(current));
        attr(marker, 'fill', color);
        attr(lamp, 'fill', color);
        attr(load, 'opacity', unoccupied ? .16 : 1);
        const flex = unoccupied ? 4 * (1 - smooth(ramp(time, release, release + 95))) : 4;
        attr(plate, 'transform', `translate(0 ${pos(flex)})`);
        attr(lockedWeight, 'opacity', returned && !standby && !lighting ? pos(.18 * smooth(ramp(time, finalStep, finalStep + 75))) : 0);
        seatState.textContent = lighting ? '座垫：62.4 kg' : standby ? (unoccupied ? '总闸断开' : '总闸接通') : unoccupied ? '载体空置' : '载荷存在';
        loadState.textContent = standby && unoccupied ? '待机回传持续更新'
          : lighting && returned ? '防误关保护 / 补光恢复' : lighting && unoccupied ? '回路断开 / 照度归零'
          : time >= finalStep && returned ? '异常载荷锁定' : returned ? '空载 / 读数回升' : unoccupied ? '空载 / 读数归零' : '采样中';
        loadTime.textContent = `${Math.round(time)} ms`;
      };
    }
  };

  function lobbyTurnstile(g, variant) {
    const safe = variant === 'turnstile';
    const struck = variant === 'turnstile-strike';
    mount(g, '门禁仪表 / 门翼联动', '1F / 旋转门 A', id => `
      ${panel(47, 72, 323, 240)} ${panel(388, 72, 325, 240)}
      ${label(65, 99, '门翼位置')} ${label(406, 99, '大厅通行记录')}
      <clipPath id="${id}-turnstile"><circle cx="209" cy="197" r="76"/></clipPath>
      <image href="${assets}lobby.webp" x="129" y="117" width="160" height="160" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-turnstile)" opacity=".21"/>
      <circle cx="209" cy="197" r="72" fill="#17303a" fill-opacity=".4" stroke="#475e68"/>
      <circle cx="209" cy="197" r="79" fill="none" stroke="#607786" stroke-width="3"
        stroke-dasharray="195 53" transform="rotate(13 209 197)"/>
      <g data-part="wings" transform="translate(209 197)" stroke="${ice}" stroke-width="3">
        <path d="M-3 1v-72h6v72Zm3-2 64 36-4 5-61-37Zm1 1-64 38-3-5 65-35Z" fill="#8fa8b2" fill-opacity=".41" stroke="#90a2ac" stroke-width="1"/>
        <path d="M-2-7v-59m10 69 50 29m-65-29-51 28" stroke="#d1dfdd" stroke-width="1" opacity=".6"/>
        <path d="M0 0v-76 M0 0l65.8 38 M0 0l-65.8 38"/><circle r="5" fill="#182a34"/>
        <circle cy="-64" r="3" fill="${amber}" stroke="none"/>
      </g>
      ${label(416, 164, '入楼')} <g data-part="entry" transform="translate(466 136) scale(.8)"/>
      ${label(564, 164, '离楼')} <g data-part="exit" transform="translate(614 136) scale(.8)"/>
      ${label(417, 223, '安保通道　外 → 内', {size:12,fill:dim})}
      <g data-part="lamps">${[0,1,2,3,4].map(i => `<rect x="${418 + i * 51}" y="239" width="41" height="8" rx="2"/>`).join('')}</g>
      ${label(417, 288, '门磁闭锁')} ${label(62, 349, '', {extra:'data-part="status"'})}`);
    const wings = get(g, 'wings'), entry = get(g, 'entry'), lamps = get(g, 'lamps').children;
    const status = get(g, 'status');
    digits(get(g, 'exit'), '00', ice);
    return progress => {
      const stopped = !safe && progress >= .45;
      const angle = safe ? 360 * smooth(progress) : (struck ? 103 : 147) * Math.min(1, progress / .45);
      attr(wings, 'transform', `translate(209 197) rotate(${pos(angle)})`);
      digits(entry, safe && progress >= .95 ? '01' : '00', ice);
      for (let i = 0; i < lamps.length; i++) attr(lamps[i], 'fill', stopped && progress >= .45 + i * .10 ? amber : '#283746');
      status.textContent = stopped ? (struck ? '第三片门翼急停 / 安保清场' : '通道余宽一格 / 安保清场')
        : safe && progress >= .95 ? '门翼回到入口 / 离楼记录 00' : '门翼转动';
    };
  }

  const D2 = {
    title: '进出计数与门磁脱钩', code: 'D2', duration: 1450, frames: [0, .53, 1],
    description: '门磁与人数分别回放。闭锁线维持水平，人数却单独跳变。',
    action: '核查门磁与人数',
    captions: ['门磁闭锁，区内计数为 02。', '闭锁信号没有抬起，人数却从 02 跳到 01。', '门磁没有记录开门，区域计数仍为 01。'],
    options: [
      { value: 'server', label: '核心机房 / 02 → 01' },
      { value: 'turnstile', label: '旋转门 / 00 → 01', description: '门翼转过一圈回到大厅，入楼计数增加，离楼计数仍为零。', captions: ['入楼与离楼计数均为 00。', '准星随门翼转动，门磁闭锁。', '门翼复位，入楼 01，离楼 00。'] },
      { value: 'turnstile-strike', label: '旋转门 / 拍打玻璃', description: '第三片门翼急停。安保通道灯由外向内亮起，门磁保持闭锁。', captions: ['门翼开始转动。', '第三片门翼在横档前急停。', '安保通道的灯全部亮起。'] },
      { value: 'turnstile-force', label: '旋转门 / 硬挤卡门', description: '门翼把通道夹到一格宽。安保通道由外向内亮灯，离楼计数仍为零。', captions: ['门翼开始转动。', '可通行的宽度只剩一格。', '安保通道完成封锁。'] },
      { value: 'normal', label: '正常刷卡出门', captions: ['门磁闭锁，区内计数为 02。', '刷卡开门，人数从 02 变为 01。', '门磁复位，离场记录已产生。'] },
      { value: 'dining-clear', label: '餐区 / 三桌之隔', captions: ['靠窗桌已有一名食客。', '中间三张餐桌空着。', '靠出口落座，仍相隔三张空桌。'] },
      { value: 'dining-distance', label: '餐区 / 距离不足', captions: ['从出口侧端盘走近。', '桌距缩短为两张。', '仅一张空桌相隔。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      if (variant === 'dining-clear' || variant === 'dining-distance') return diningDistance(g, variant === 'dining-distance');
      if (variant?.startsWith('turnstile')) return lobbyTurnstile(g, variant);
      const normal = variant === 'normal';
      const corridor = variant === 'corridor';
      const start = corridor ? 0 : 2;
      const end = 1;
      const changeAt = 630 + seed * 40;
      const door = time => normal && time >= 350 && time < 970 ? 1 : 0;
      const count = time => time < changeAt ? start : end;
      mount(g, '门禁仪表 / 进出回放', corridor ? '87F / 走廊 C' : 'B2 / 气密门', id => `
        <defs>
          <clipPath id="${id}-airlock"><path d="M67 130h69v80H67Z"/></clipPath>
          <linearGradient id="${id}-airlock-steel" x2="1" y2=".25"><stop stop-color="#203340"/><stop offset=".34" stop-color="#637f85"/><stop offset=".52" stop-color="#334d59"/><stop offset=".85" stop-color="#293d4b"/><stop offset="1" stop-color="#7c9596"/></linearGradient>
        </defs>
        ${panel(47, 72, 325, 240)} ${panel(388, 72, 325, 240)}
        ${label(64, 100, '门磁状态')} ${label(405, 100, '区域人数计数')}
        <circle data-part="door-led" cx="348" cy="94" r="4" fill="${ice}"/>
        <g clip-path="url(#${id}-airlock)">
          <path d="M68 132h66v76H68Z" fill="#0a151a" stroke="#6e8a8d" stroke-width="3"/>
          <path d="M72 207l28-42 32 42m-57-8h53" stroke="#273941" fill="none"/>
          <g data-part="door-left">
            <path d="M74 137h25v65H74Z" fill="url(#${id}-airlock-steel)" stroke="#8ba1ad"/>
            <path d="M79 143h14v42H79Z" fill="#183038" fill-opacity=".64" stroke="#65918d" stroke-width=".7"/>
            <path d="M80 170l13-20m2 25h2" stroke="#aec7ba" stroke-width="1.1" opacity=".66"/>
          </g>
          <g data-part="door-right">
            <path d="M102 137h26v65h-26Z" fill="url(#${id}-airlock-steel)" stroke="#8ba1ad"/>
            <path d="M107 143h15v42h-15Z" fill="#183038" fill-opacity=".64" stroke="#65918d" stroke-width=".7"/>
            <path d="M109 170l13-20m-18 25h2" stroke="#aec7ba" stroke-width="1.1" opacity=".66"/>
          </g>
        </g>
        <path d="M68 132h66v76H68Z" fill="none" stroke="#6d868b" stroke-width="2"/>
        <path data-part="bolt" d="M96 190h9" stroke="#aed9d8" stroke-width="2.5"/>
        ${label(157, 173, '', { size: 27, fill: ice, extra: 'data-part="door-state"' })}
        ${label(157, 199, '', { size: 11, fill: dim, extra: 'data-part="door-log"' })}
        <g data-part="digits" transform="translate(418 137) scale(1.12)"/>
        ${label(512, 196, '人', { size: 14, fill: dim })}
        <g fill="none" stroke="#94b9cc" stroke-width="2">
          <g data-part="person-a"><circle cx="609" cy="153" r="9"/><path d="M593 188v-5a16 16 0 0 1 32 0v5Z"/></g>
          <g data-part="person-b"><circle cx="658" cy="153" r="9"/><path d="M642 188v-5a16 16 0 0 1 32 0v5Z"/></g>
        </g>
        ${grid(90, 228, 257, 57, 2, 5)} ${grid(431, 228, 257, 57, 2, 5)}
        ${label(82, 237, '开', { size: 10, align: 'end', fill: dim })}
        ${label(82, 282, '闭', { size: 10, align: 'end', fill: dim })}
        ${label(423, 237, '02', { size: 10, align: 'end', fill: dim, type: mono })}
        ${label(423, 286, '00', { size: 10, align: 'end', fill: dim, type: mono })}
        <g data-part="event-guides" fill="none" opacity="0">
          ${[90,431].map(x => `<path d="M${pos(x + 257 * changeAt / D2.duration)} 223v65" stroke="#bb9e7b" stroke-dasharray="2 4"/>`).join('')}
          <circle cx="${pos(90 + 257 * changeAt / D2.duration)}" cy="280" r="5" stroke="${ice}"/>
        </g>
        ${line('door-trace', ice)} ${line('count-trace', amber)}
        <circle data-part="door-cursor" r="3" fill="${ice}"/><circle data-part="count-cursor" r="3" fill="${amber}"/>
        ${label(48, 349, '', { extra: 'data-part="audit"' })}
        ${label(710, 349, '', { size: 12, type: mono, align: 'end', fill: dim, extra: 'data-part="elapsed"' })}`);
      const doorReadout = get(g, 'door-state');
      const doorLog = get(g, 'door-log');
      const left = get(g, 'door-left');
      const right = get(g, 'door-right');
      const bolt = get(g, 'bolt');
      const guides = get(g, 'event-guides');
      const number = get(g, 'digits');
      const occupants = ['person-a', 'person-b'].map(name => get(g, name));
      const traces = ['door-trace', 'count-trace'].map(name => get(g, name));
      const cursors = ['door-cursor', 'count-cursor'].map(name => get(g, name));
      const audit = get(g, 'audit');
      const elapsed = get(g, 'elapsed');
      return progress => {
        const time = progress * D2.duration;
        const doorOpen = door(time);
        const persons = count(time);
        const changed = time >= changeAt;
        const anomaly = changed && !normal;
        const positions = [90, 431];
        const values = [door, count];
        const y = [value => 280 - 47 * value, value => 280 - 23.5 * value];
        attr(left, 'transform', `translate(${-12 * doorOpen} 0)`);
        attr(right, 'transform', `translate(${12 * doorOpen} 0)`);
        attr(bolt, 'opacity', doorOpen ? 0 : .78);
        attr(guides, 'opacity', anomaly ? pos(smooth(ramp(time, changeAt, changeAt + 145)) * .83) : 0);
        doorReadout.textContent = doorOpen ? '打开' : '闭锁';
        doorLog.textContent = normal && time >= 350 ? '刷卡记录 1 条' : '刷卡记录 0 条';
        digits(number, `0${persons}`, anomaly ? amber : ice);
        occupants.forEach((person, index) => attr(person, 'opacity', persons > index ? .9 : .16));
        traces.forEach((trace, index) => {
          attr(trace, 'points', sampleLine(values[index], time, D2.duration, positions[index], 257, y[index], 4));
          attr(cursors[index], 'cx', positions[index] + 257 * progress);
          attr(cursors[index], 'cy', y[index](values[index](time)));
        });
        attr(traces[1], 'stroke', anomaly ? amber : ice);
        attr(cursors[1], 'fill', anomaly ? amber : ice);
        audit.textContent = anomaly ? '有人数变更 / 无对应门磁事件' : changed ? '人数变更与门磁记录匹配' : '两路信号采集中';
        attr(audit, 'fill', anomaly ? amber : ink);
        elapsed.textContent = corridor ? changed ? '23:47 红外重启' : time > 275 ? '23:46 清场' : '23:45 断电' : `${Math.round(time)} ms`;
      };
    }
  };

  function frost(seed) {
    return Array.from({ length: 49 }, (_, index) => {
      const side = index % 4;
      const long = 56 + (index * 93.27 + seed * 46) % 647;
      const short = 82 + (index * 51.52 + seed * 17) % 219;
      const x = side === 0 ? 53 + index % 9 : side === 1 ? 708 - index % 9 : long;
      const y = side < 2 ? short : side === 2 ? 75 + index % 9 : 308 - index % 9;
      const angle = [0, 180, 90, 270][side] + (index % 5 - 2) * 12;
      const scale = .46 + index % 8 * .13;
      return `<g transform="translate(${pos(x)} ${pos(y)}) rotate(${angle}) scale(${scale})" opacity="0">
        <path d="M0 0h26M4 0l6-6m-4 6 7 6m-2-6 6-5m-4 5 7 5m-4-5 5-4m-1 4 5 4" opacity=".69"/>
        <path d="M10-6v3m3 9-3-1m8-7 2-2m0 9-3-1M7-3h3" opacity=".48"/>
        <circle cx="1" cy="0" r="2" fill="#a8d5d6" stroke="none" opacity=".48"/>
      </g>`;
    }).join('');
  }

  const D3 = {
    title: '温湿度与配速谐振告警', code: 'D3', duration: 1640, frames: [0, .48, 1],
    description: '温度读数用一秒从 24.0°C 跌到 17.5°C。健身房仪表会卡在禁区配速，面板作 15 Hz 水平微颤。',
    action: '回放传感器读数',
    captions: ['冷通道温度为 24.0°C。', '温度快速下降，面板边缘析出冰晶。', '一秒内降至 17.5°C，冷通道触发低温告警。'],
    options: [
      { value: 'temperature', label: '冷通道骤降' },
      { value: 'pace-99', label: '配速锁在 9.9', captions: ['跑步机读数随带速上升。', '读数卡在 9.9，仪表横向微颤。', '配速仍锁在 9.9，仪表持续显示 15 Hz 谐振告警。'] },
      { value: 'pace-130', label: '配速锁在 13.0', captions: ['跑步机读数正常刷新。', '读数卡在 13.0，仪表横向微颤。', '配速仍锁在 13.0，仪表持续显示 15 Hz 谐振告警。'] },
      { value: 'normal', label: '温度稳定', captions: ['冷通道温度为 24.0°C。', '温度只有小幅波动。', '读数稳定，低温阈值未触发。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      const pace = variant === 'pace-99' || variant === 'pace-130';
      const normal = variant === 'normal';
      const limit = variant === 'pace-130' ? 13 : 9.9;
      const lockedAt = 475;
      const startsAt = 130;
      const fullDrop = startsAt + 1000;
      const value = time => pace ? mix(8.3, limit, ramp(time, 0, lockedAt)) : normal ? 24 + Math.sin(time / 550) * .08 : mix(24, 17.5, ramp(time, startsAt, fullDrop));
      const low = pace ? 8 : 17;
      const high = pace ? 14 : 25;
      const toY = reading => 265 - (reading - low) / (high - low) * 135;
      mount(g, pace ? '跑步机 / 配速监测' : '冷通道 / 温湿度监测', pace ? '6F / 跑步区' : 'B2 / 核心机房', id => `
        <defs>
          <linearGradient id="${id}-chill" x2=".95" y2="1"><stop stop-color="#c5e6e2" stop-opacity=".49"/><stop offset=".24" stop-color="#8fb7bd" stop-opacity=".04"/><stop offset=".76" stop-color="#8fb7bd" stop-opacity=".04"/><stop offset="1" stop-color="#c5e6e2" stop-opacity=".45"/></linearGradient>
          <pattern id="${id}-screen-slots" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 0h4" stroke="#98bfb9" stroke-width=".65" opacity=".22"/></pattern>
        </defs>
        <g data-part="instrument">
          ${panel(47, 72, 666, 240)}
          <path d="M48 77q0-4 6-4h653l-8 7H58v219l-10 6Z" fill="#6b8b8b" opacity=".12"/>
          <path d="M53 306h656v-8l-5 4H58Z" fill="#060c12" opacity=".72"/>
          <path d="M314 89v205" stroke="#435869"/>
          ${label(65, 100, pace ? '配速读数' : '环境温度')}
          ${label(333, 100, pace ? '读数记录 / 设备谐振' : '采样记录 / 低温阈值')}
          <circle data-part="led" cx="286" cy="94" r="4" fill="${ice}"/>
          <rect x="65" y="120" width="226" height="104" rx="4" fill="#08131c" stroke="#405566"/>
          <g data-part="digits" transform="translate(84 144) scale(1.02)"/>
          <path d="M67 121h222v103H67Z" fill="url(#${id}-screen-slots)" opacity=".48"/>
          <path d="M65 121h226l-62 18H65Z" fill="#a4c4c0" opacity=".07"/>
          ${label(273, 203, pace ? 'km/h' : '°C', { size: 14, type: mono, align: 'end', fill: dim })}
          ${label(66, 252, '', { fill: dim, extra: 'data-part="secondary"' })}
          ${label(66, 281, '', { extra: 'data-part="primary"' })}
          ${grid(377, 130, 307, 135, 4, 6)}
          <path d="M377 ${pos(toY(pace ? limit : 18))}h307" stroke="#b17f58" stroke-dasharray="5 4"/>
          ${label(367, 137, high.toFixed(1), { size: 11, type: mono, align: 'end', fill: dim })}
          ${label(367, 267, low.toFixed(1), { size: 11, type: mono, align: 'end', fill: dim })}
          ${label(377, 288, '0 s', { size: 11, type: mono, fill: dim })}
          ${label(684, 288, '1.64 s', { size: 11, type: mono, align: 'end', fill: dim })}
          ${line('trace', ice)}<circle data-part="cursor" r="4" fill="${ice}"/>
          <path data-part="crystal-edge" d="M50 79 57 75H708l3 5v228h-7V87H58v216h-8Z" fill="url(#${id}-chill)" opacity="0"/>
          <g data-part="frost" stroke="#b4e6ef" fill="none" stroke-width="1.2" stroke-linecap="round">${pace || normal ? '' : frost(seed)}</g>
        </g>
        ${label(48, 349, '', { extra: 'data-part="status"' })}
        ${label(710, 349, '', { size: 12, type: mono, align: 'end', fill: dim, extra: 'data-part="clock"' })}`);
      const instrument = get(g, 'instrument');
      const flakes = [...get(g, 'frost').children];
      const rim = get(g, 'crystal-edge');
      const reading = get(g, 'digits');
      const trace = get(g, 'trace');
      const marker = get(g, 'cursor');
      const led = get(g, 'led');
      const secondary = get(g, 'secondary');
      const primary = get(g, 'primary');
      const status = get(g, 'status');
      const clock = get(g, 'clock');
      return progress => {
        const time = progress * D3.duration;
        const current = value(time);
        const alarm = pace ? time >= lockedAt : current < 18;
        const icy = ramp(time, 400, fullDrop);
        const offset = pace ? Math.sin(2 * Math.PI * 15 * (time - lockedAt) / 1000) * ramp(time, lockedAt, lockedAt + 85) * (2.2 + seed * .5) : 0;
        attr(instrument, 'transform', `translate(${pos(offset)} 0)`);
        const color = alarm ? amber : ice;
        digits(reading, current.toFixed(1), color);
        attr(trace, 'points', sampleLine(value, time, D3.duration, 377, 307, toY));
        attr(marker, 'cx', 377 + 307 * progress);
        attr(marker, 'cy', toY(current));
        attr(marker, 'fill', color);
        attr(led, 'fill', color);
        attr(rim, 'opacity', pace || normal ? 0 : pos(.89 * smooth(ramp(icy, 0, .82))));
        flakes.forEach((flake, index) => attr(flake, 'opacity', pos(smooth(ramp(icy, index % 9 * .07, .92)) * (.47 + index % 4 * .11))));
        secondary.textContent = pace ? `横向振动 ${alarm ? '15' : '0'} Hz` : `相对湿度 ${Math.round(48 + (normal ? 0 : 16 * icy))}%`;
        primary.textContent = pace ? alarm ? '配速读数冻结' : '带速采集中' : '低温阈值 18.0°C';
        status.textContent = alarm ? pace ? '禁区配速 / 谐振告警' : '冷通道低温告警' : '连续采样';
        attr(status, 'fill', color);
        clock.textContent = `${Math.round(time)} ms`;
      };
    }
  };

  function audioPulse(time, variant, seed) {
    const t = time - 220 - seed * 24;
    if (t < 0) return 0;
    if (variant === 'steps') {
      const count = Math.floor(t / 244);
      const phase = t % 244;
      return Math.min(.99, .44 + count * .11) * Math.exp(-phase / 44) * Math.sin(.135 * phase);
    }
    if (variant === 'voice') {
      const phase = t % 430;
      const syllables = [[6, 83, .78], [121, 130, .9], [287, 110, .5]];
      const envelope = syllables.reduce((level, [from, length, gain]) => {
        const amount = ramp(phase, from, from + length);
        return level + gain * Math.sin(Math.PI * amount) ** 2;
      }, 0);
      return envelope * (.68 * Math.sin(t * .31) + .25 * Math.sin(t * .63) + .07 * Math.sin(t * .9));
    }
    const phase = t % 291;
    return Math.exp(-phase / 29) * (.66 * Math.sin(phase * .49) + .32 * Math.sin(phase * .93));
  }

  function soundTrack(name, y, title) {
    return `${panel(47, y, 666, 117)}
      ${label(63, y + 26, title)}
      ${label(209, y + 26, '', { size: 11, type: mono, fill: dim, align: 'end', extra: `data-part="level-${name}"` })}
      <path d="M224 ${y + 12}v93" stroke="#435869"/>
      <path d="M236 ${y + 13}h459v88H236Z" fill="#0b151a" stroke="#566b6c" stroke-width=".85"/>
      <path d="M237 ${y + 14}h458l-12 6H247Z" fill="#a4b2a3" opacity=".12"/>
      ${grid(243, y + 18, 447, 79, 2, 6)}
      <path d="M243 ${y + 57.5}h447" stroke="#526c68" stroke-width=".7" opacity=".65"/>
      ${Array.from({ length: 12 }, (_, index) => `<rect data-meter="${name}" x="${63 + index * 12}" y="${y + 53 - index * 1.7}" width="9" height="${13 + index * 1.7}" rx="1"/>`).join('')}
      <path data-part="peak-${name}" d="M63 ${y + 51}v19" stroke="#d1d5b4" stroke-width="1" opacity="0"/>
      ${label(63, y + 88, '−∞', { size: 11, fill: dim, type: mono })}
      ${label(209, y + 88, '0 dBFS', { size: 11, fill: dim, type: mono, align: 'end' })}
      <g data-part="impacts-${name}" fill="#cdae80">
        ${Array.from({ length: 7 }, () => `<path d="M-4 ${y + 20}h8l-4 3Z" opacity="0"/>`).join('')}
      </g>
      ${line(name, name === 'left' ? ice : amber, { width: 1.6 })}
      <circle data-part="${name}-now" r="3" fill="${name === 'left' ? ice : amber}"/>`;
  }

  const D4 = {
    title: '双声道拾音波形背离', code: 'D4', duration: 1720, frames: [0, .52, 1],
    description: '左声道保持静默零电平。右侧备用轨自己出现有节律的脉冲。',
    action: '重放两条拾音轨',
    captions: ['两条拾音轨起始静默。', '左声道保持零电平，右侧备用轨录到规律掌声。', '空场未发现声源，备用轨留下连续掌声。'],
    options: [
      { value: 'clap', label: '礼堂掌声' },
      { value: 'steps', label: '楼道上行脚步', captions: ['实景拾音静默。', '暗处备用轨出现由远及近的脚步脉冲。', '左声道始终为零，右轨脚步逐步接近。'] },
      { value: 'voice', label: '深夜工位语音', captions: ['本人未说话，两路静默。', '左声道平直，右轨拾到分成数段的语音电平。', '本人声轨始终为零，备用轨留有语音记录。'] },
      { value: 'normal', label: '正常双轨拾音', captions: ['两条拾音轨起始静默。', '现场掌声同时进入两条拾音轨。', '两轨脉冲的起点保持同步。'] }
    ],
    mount(g, { variant, seed = 0 }) {
      const normal = variant === 'normal';
      const source = variant === 'steps' ? '安全楼道 / 转角监听' : variant === 'voice' ? '办公层 / 工位拾音' : '大礼堂 / 空场拾音';
      mount(g, '声源监测 / 双轨回放', source, () => `
        ${soundTrack('left', 70, '左声道 / 实景')}
        ${soundTrack('right', 197, '右声道 / 备用轨')}
        ${label(48, 349, '', { extra: 'data-part="monitor-status"' })}
        ${label(710, 349, '', { size: 12, type: mono, align: 'end', fill: dim, extra: 'data-part="tape-position"' })}`);
      const tracks = ['left', 'right'].map(name => ({
        trace: get(g, name), marker: get(g, `${name}-now`), level: get(g, `level-${name}`),
        bars: [...g.querySelectorAll(`[data-meter="${name}"]`)],
        peakHold: get(g, `peak-${name}`),
        impacts: [...get(g, `impacts-${name}`).children]
      }));
      const status = get(g, 'monitor-status');
      const tape = get(g, 'tape-position');
      const signal = [time => normal ? .72 * audioPulse(time, variant, seed) : 0, time => audioPulse(time, variant, seed)];
      const interval = variant === 'steps' ? 244 : variant === 'voice' ? 430 : 291;
      return progress => {
        const time = progress * D4.duration;
        const signalPresent = time >= 235 + seed * 24;
        tracks.forEach(({ trace, marker, level, bars, peakHold, impacts }, index) => {
          const waveform = signal[index];
          const baseline = index ? 254.5 : 127.5;
          const y = reading => baseline - reading * 37;
          const peak = Math.max(...Array.from({ length: 41 }, (_, sample) => Math.abs(waveform(Math.max(0, time - sample * 2)))));
          const active = peak >= .035;
          const decibels = active ? Math.round(20 * Math.log10(peak)) : null;
          const activeBars = active ? Math.max(1, Math.ceil((decibels + 31) * .39)) : 0;
          const held = Math.max(...Array.from({ length: 31 }, (_, sample) => Math.abs(waveform(Math.max(0, time - sample * 8.5)))));
          const holdBar = clamp((20 * Math.log10(Math.max(.025, held)) + 31) / 31) * 11;
          attr(trace, 'points', sampleLine(waveform, time, D4.duration, 243, 447, y, 3));
          attr(marker, 'cx', 243 + 447 * progress);
          attr(marker, 'cy', y(waveform(time)));
          level.textContent = active ? `${decibels} dBFS` : '静默';
          bars.forEach((bar, barIndex) => attr(bar, 'fill', barIndex < activeBars ? barIndex > 8 ? amber : ice : '#263c4b'));
          attr(peakHold, 'transform', `translate(${pos(8 + holdBar * 12)} 0)`);
          attr(peakHold, 'opacity', held > .035 ? .87 : 0);
          impacts.forEach((mark, sample) => {
            const onset = 220 + seed * 24 + (variant === 'voice' ? 6 : 0) + interval * sample;
            attr(mark, 'transform', `translate(${pos(243 + 447 * onset / D4.duration)} 0)`);
            attr(mark, 'opacity', (index || normal) && time >= onset ? .36 : 0);
          });
        });
        status.textContent = !signalPresent ? '正在采集双轨' : normal ? '双轨起点同步' : '实景静默 / 备用轨检出信号';
        attr(status, 'fill', signalPresent && !normal ? amber : ink);
        tape.textContent = `${Math.round(time)} ms`;
      };
    }
  };

  Object.assign(window.CMClips ||= {}, { C2, C3, C4, D1, D2, D3, D4 });
})();

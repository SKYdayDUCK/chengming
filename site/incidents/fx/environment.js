(() => {
  const assets = new URL('../../assets/', document.currentScript.src).href;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = (progress, from, to) => {
    const amount = clamp((progress - from) / (to - from));
    return amount * amount * (3 - 2 * amount);
  };
  const samples = seed => {
    let state = Math.round(seed * 1_000_000) + 18571;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  };
  let mountCount = 0;

  function mountHousing(g, night) {
    g.innerHTML = `
      <rect width="760" height="382" fill="#202c30"/>
      <rect x="122" y="39" width="516" height="303" rx="2" fill="#eeece0" stroke="#a6aba5"/>
      <path d="M147 114h466m-466 95h466m-466 99h466" stroke="#b1b6ae" stroke-dasharray="4 5"/>
      <text x="150" y="77" font-size="24" font-weight="700" fill="#303f43">双人间入住交接</text>
      <text x="610" y="78" text-anchor="end" font-size="14" fill="#425457">15F / 房型联</text>
      <text x="151" y="144" font-size="13" fill="#526265">住户 000000 · 签名栏 1 / 1</text>
      <path d="M151 183h241" stroke="#8c9893"/>
      <path d="m164 169 12-8 10 12 12-11 12 7 11-9 8 11 15-9 8 6" fill="none" stroke="#2d4658" stroke-width="2"/>
      <g stroke="#68756e" stroke-width="1.6" fill="#c9cdc0">
        <path d="M449 153a9 9 0 1 1 15 7l3 16h-15l4-16a9 9 0 0 1-7-7Z"/>
        <path data-housing="key" d="M525 153a9 9 0 1 1 15 7l3 16h-15l4-16a9 9 0 0 1-7-7Z"/>
        <rect x="153" y="231" width="189" height="45" rx="3"/>
        <rect x="394" y="231" width="189" height="45" rx="3"/>
        <rect x="157" y="236" width="38" height="35" fill="#f9fbf5"/>
        <rect x="398" y="236" width="38" height="35" fill="#f9fbf5"/>
      </g>
      <circle cx="206" cy="240" r="5" fill="#a99c72"/>
      <circle data-housing="lamp" cx="449" cy="240" r="5" fill="#ffd58c"/>
      <circle data-housing="glow" cx="449" cy="240" r="17" fill="#ffcb74" fill-opacity=".30"/>
      <text x="204" y="263" font-size="13" fill="#314648">本人床位</text>
      <text x="447" y="263" font-size="13" fill="#314648">相邻床位</text>
      <text data-housing="status" x="153" y="324" font-size="14" fill="#526265"></text>`;
    const get = part => g.querySelector(`[data-housing="${part}"]`);
    const key = get('key');
    const lamp = get('lamp');
    const glow = get('glow');
    const status = get('status');
    return progress => {
      const duplicate = smooth(progress, .13, .58);
      const power = night ? smooth(progress, .48, .77) : 0;
      key.setAttribute('opacity', duplicate);
      key.setAttribute('transform', `translate(${-72 * (1 - duplicate)} 0)`);
      lamp.setAttribute('opacity', power || .16);
      glow.setAttribute('opacity', power);
      status.textContent = night && power > .65 ? '23:30 后：相邻床位阅读灯已启动' : duplicate > .7 ? '备用钥匙已交付：2 把' : '复核钥匙交付数量';
    };
  }

  const poolViews = {
    'pool-closed': ['近侧梯口', '开放牌熄灭 · 封池浮标', '水环已抵达近侧梯口'],
    'pool-dark': ['跳台侧', '监控追踪 · 跳台边缘', '跳台侧仍无橙色制服'],
    'pool-none': ['值守岗与外侧泳道', '值守椅无人', '外侧泳道 · 水线突变'],
    'pool-alone': ['池面手环定位', '同伴正在上岸', '池内只剩一条手环读数'],
    'pool-markers': ['池底相机', '水下标线进入画面', '同一块水底标线再次进入画面']
  };

  function mountPool(g, variant) {
    const id = 'cm-e3-pool-' + ++mountCount;
    const [camera, initial, final] = poolViews[variant];
    const closed = variant === 'pool-closed';
    const underwater = variant === 'pool-markers';
    const guard = variant === 'pool-dark';
    const unmanned = variant === 'pool-none';
    const alone = variant === 'pool-alone';
    const waterline = 'M102 228 Q244 221 372 236 T651 246';
    const marker = '<path d="M324 161H436M380 161V218" stroke="#123338" stroke-width="17"/><path d="M413 147H427" stroke="#a1bdb2" stroke-width="4"/>';
    g.innerHTML = `
      <defs>
        <clipPath id="${id}-frame"><rect width="760" height="382"/></clipPath>
        <linearGradient id="${id}-water" x2="0" y2="1">
          <stop stop-color="#112d30"/><stop offset=".55" stop-color="#416567"/><stop offset="1" stop-color="#102d32"/>
        </linearGradient>
        <radialGradient id="${id}-vignette">
          <stop offset=".46" stop-color="#010d13" stop-opacity="0"/><stop offset="1" stop-color="#010d13" stop-opacity=".63"/>
        </radialGradient>
      </defs>
      <g data-pool-evidence="${variant}" clip-path="url(#${id}-frame)">
        <rect width="760" height="382" fill="#122529"/>
        <g data-pool-view>
          ${underwater ? `
            <rect width="760" height="382" fill="url(#${id}-water)"/>
            <image href="${assets}incident-pool.webp" x="-20" y="-339" width="800" height="765" opacity=".25" preserveAspectRatio="none"/>
            <g fill="none" stroke="#6b9690" stroke-width="1.5" opacity=".55">
              <path d="M303 55 87 383M346 54 254 383M414 54 504 383M458 54 678 383M174 120H586M125 172H633M65 245H694M0 351H760"/>
            </g>
            <g data-pool-bottom-mark><path d="M387 80 386 386" stroke="#173c41" stroke-width="14"/>${marker}</g>
            <g data-pool-bottom-mark>${marker}</g>
          ` : `
            <image href="${assets}incident-pool.webp" x="${closed ? -29 : -49}" y="-57" width="820" height="461" preserveAspectRatio="none"/>
            ${closed ? `
              <g fill="none" stroke="#93ded9">
                ${Array.from({length: 3}, () => '<ellipse data-pool-ring cx="438" cy="214" rx="8" ry="2" stroke-width="2"/>').join('')}
              </g>
            ` : guard ? `
              <path d="M465 129h67l-7 6h-57l-10 20h-6Z" fill="#5c7270" stroke="#93a5a1" stroke-width="1.6"/>
              <g data-pool-shadow transform="translate(500 63)">
                <ellipse cx="14" cy="9" rx="8" ry="9" fill="#171e21" stroke="#69797a"/>
                <path d="M7 20Q14 17 22 20l8 27-5 5-4-14 1 20 3 16h-8l-3-23-4 23H2l5-30-4 8-5-3Z" fill="#10191e" stroke="#56676b"/>
              </g>
            ` : unmanned ? `
              <g fill="none" stroke="#a2b0a7" stroke-width="2.2">
                <path d="M504 70h18l-2 19h-16l-4 5h26l-4-5m-18 3-9 49m27-49 8 49m-31-8h28m-27-10h25m-23-9h22m-20-9h17"/>
                <path d="${waterline}" data-pool-waterline stroke="#9adadc" stroke-width="2.5"/>
              </g>
            ` : `
              <g fill="none" stroke="#aad1cc">
                <path data-pool-companion d="M657 208Q595 180 560 118M710 228Q658 183 609 119" stroke-width="2" stroke-dasharray="5 7"/>
                <path d="M310 275Q353 259 405 249" stroke-width="2.2" stroke-dasharray="4 6"/>
                <circle cx="405" cy="249" r="8"/><circle cx="405" cy="249" r="3" fill="#bbf4ed"/>
              </g>
            `}
          `}
        </g>
        <rect width="760" height="382" fill="url(#${id}-vignette)"/>
        <path d="M75 0h611v46H75zm0 338h611v44H75z" fill="#09161b" fill-opacity=".78"/>
        <text x="96" y="29" fill="#c7dcd9" font-size="17">6F 恒温泳池  /  ${camera}</text>
        <text data-pool-status x="96" y="366" fill="#e0ece6" font-size="18">${initial}</text>
      </g>`;
    const status = g.querySelector('[data-pool-status]');
    const rings = [...g.querySelectorAll('[data-pool-ring]')];
    const view = g.querySelector('[data-pool-view]');
    const silhouette = g.querySelector('[data-pool-shadow]');
    const line = g.querySelector('[data-pool-waterline]');
    const companion = g.querySelector('[data-pool-companion]');
    const marks = g.querySelectorAll('[data-pool-bottom-mark]');
    return progress => {
      const approach = smooth(progress, .07, .94);
      status.textContent = progress >= .95 ? final : initial;
      if (closed) rings.forEach((ring, index) => {
        const travel = smooth(progress, .04 + index * .13, .94);
        const width = 14 + (304 - index * 53) * travel;
        ring.setAttribute('rx', width);
        ring.setAttribute('ry', width * .286);
        ring.setAttribute('opacity', .58 - index * .11);
      });
      else if (guard) {
        view.setAttribute('transform', `translate(${-25 * approach} ${-8 * approach}) scale(${1 + .052 * approach})`);
        silhouette.setAttribute('opacity', .42 + approach * .54);
      } else if (unmanned) {
        const surge = smooth(progress, .47, .78);
        line.setAttribute('d', `M102 228 Q244 221 372 236 T${548 - 28 * surge} ${238 + 55 * surge} Q612 244 651 246`);
      } else if (alone) companion.setAttribute('opacity', 1 - approach);
      else {
        const first = smooth(progress, .02, .49);
        const repeat = smooth(progress, .44, .96);
        marks[0].setAttribute('transform', `translate(0 ${first * 241})`);
        marks[1].setAttribute('transform', `translate(${-42 * repeat} ${-163 + repeat * 212}) scale(${1 + repeat * .18})`);
        marks[1].setAttribute('opacity', repeat);
      }
    };
  }

  Object.assign(window.CMClips ||= {}, {
    E2: {
      title: '照明回路断续频闪与掩蔽',
      code: 'E2',
      description: '顶灯局部断电三次，单次熄灭约 250 毫秒。视线随趴伏动作落到桌面的斜光和木纹上。',
      action: '压低视线',
      captions: ['顶灯正常，工位仍可辨认', '第二次断灯，视线低过桌沿', '亮处退至画面上缘，桌面木纹进入近景'],
      duration: 1750,
      viewport: '75 0 611 382',
      mount(g, { seed = 0.5 } = {}) {
        const id = `cm-e2-${++mountCount}`;
        const random = samples(seed);
        const fibers = Array.from({ length: 130 }, () => {
          const x = -64 + random() * 888;
          const y = 26 + random() * 240;
          const length = 30 + random() * 210;
          const rise = (x - 346) * 0.03 + random() * 8;
          const color = random() > 0.49 ? '#bf996e' : '#241b15';
          return `<path d="M${x} ${y} q${length / 2} ${rise / 4} ${length} ${rise}" stroke="${color}" stroke-width="${0.35 + random() * 1.2}" opacity="${0.1 + random() * 0.24}"/>`;
        }).join('');
        g.innerHTML = `
          <defs>
            <radialGradient id="${id}-spill"><stop stop-color="#d9e7d8" stop-opacity=".66"/><stop offset=".48" stop-color="#a6c7ae" stop-opacity=".16"/><stop offset="1" stop-color="#a6c7ae" stop-opacity="0"/></radialGradient>
            <linearGradient id="${id}-wood" x1="0" y1="0" x2=".44" y2="1">
              <stop stop-color="#1b1b18"/><stop offset=".43" stop-color="#514031"/><stop offset=".73" stop-color="#79604a"/><stop offset="1" stop-color="#332a23"/>
            </linearGradient>
            <radialGradient id="${id}-woodlight"><stop stop-color="#aba17d" stop-opacity=".69"/><stop offset="1" stop-color="#aba17d" stop-opacity="0"/></radialGradient>
            <linearGradient id="${id}-desk-edge" x2="0" y2="1"><stop stop-color="#24211b"/><stop offset=".21" stop-color="#65543d"/><stop offset=".52" stop-color="#30281e"/><stop offset="1" stop-color="#171814"/></linearGradient>
            <linearGradient id="${id}-specular" x2=".77" y2="1"><stop stop-color="#c7b697" stop-opacity=".26"/><stop offset="1" stop-color="#aa9a7b" stop-opacity="0"/></linearGradient>
            <radialGradient id="${id}-vignette"><stop offset=".52" stop-color="#070b0c" stop-opacity="0"/><stop offset="1" stop-color="#070b0c" stop-opacity=".63"/></radialGradient>
            <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency=".16 .83" numOctaves="2" seed="4" stitchTiles="stitch"/>
              <feColorMatrix type="saturate" values="0"/>
            </filter>
            <clipPath id="${id}-bounds"><rect width="760" height="382"/></clipPath>
            <clipPath id="${id}-surface"><path d="M-65 36 Q234 24 455 37 L825 59 V330 H-65Z"/></clipPath>
          </defs>
          <g clip-path="url(#${id}-bounds)">
            <rect width="760" height="382" fill="#111a17"/>
            <g data-camera>
              <image href="${assets}desk-late.webp" x="-26" y="-54" width="812" height="455" preserveAspectRatio="none"/>
              <rect data-photo-shadow x="-35" y="-55" width="856" height="487" fill="#0a1211" opacity="0"/>
              <ellipse data-spill cx="351" cy="96" rx="260" ry="133" fill="url(#${id}-spill)"/>
              <g transform="translate(334 56) rotate(4)">
                <path d="M-58 -64 L-48 -6 M48 -64 L52 -7" fill="none" stroke="#181f1c" stroke-width="1.4"/>
                <path d="M-75 -6 L77 -8 85 1 77 16 -77 14 -86 7Z" fill="#171c1b" stroke="#41463e"/>
                <path d="M-77 1 L77 -1 74 10 -76 9Z" fill="#323a35"/>
                <path data-fixture d="M-76 2 L77 0 74 8 -75 8Z" fill="#d2e0cf"/>
                <path data-diffuser d="M-73 4 72 2m-143 4 141-2" stroke="#eaf0d9" stroke-width=".7" opacity=".57"/>
                <path d="M-79 11 L75 11" stroke="#50514b" stroke-width=".7" opacity=".6"/>
                <circle cx="-81" cy="6" r="1.2" fill="#5b6057"/><circle cx="80" cy="4" r="1.2" fill="#5b6057"/>
              </g>
            </g>
            <g data-table>
              <path d="M-65 33 Q234 21 455 34 L825 57 V78 Q276 44 -65 56Z" fill="url(#${id}-desk-edge)" stroke="#171814" stroke-width="4"/>
              <g clip-path="url(#${id}-surface)">
                <path d="M-65 36 Q234 24 455 37 L825 59 V330 H-65Z" fill="url(#${id}-wood)"/>
                <rect x="-65" y="23" width="890" height="308" filter="url(#${id}-grain)" opacity=".16" style="mix-blend-mode:soft-light"/>
                <g fill="none">${fibers}</g>
                <ellipse data-table-light cx="512" cy="74" rx="221" ry="51" fill="url(#${id}-woodlight)" transform="rotate(5 512 74)"/>
                <path data-table-gloss d="M366 29 555 44 642 163 537 149 451 107Z" fill="url(#${id}-specular)" opacity=".56"/>
                <path d="M-65 37 Q234 25 455 38 L825 60" fill="none" stroke="#8a7960" stroke-width="1.3" opacity=".56"/>
                <path d="M31 84 Q188 82 344 113 M77 119 Q205 115 405 148 M317 190 Q509 193 783 224" fill="none" stroke="#33251c" stroke-width="1" opacity=".65"/>
                <g transform="translate(614 58) skewX(-20) rotate(7)">
                  <path d="M3 5 H120 V49 H3Z" fill="#181714" opacity=".6"/>
                  <path d="M0 0 H117 V43 H0Z" fill="#857d67"/>
                  <path d="M0 42 H117 V46 H0Z" fill="#4c4539"/>
                  <path d="M7 9 H100 M7 16 H102 M7 23 H87 M7 30 H58" stroke="#4f4b3b" stroke-width=".6" opacity=".72"/>
                </g>
              </g>
            </g>
            <rect width="760" height="382" fill="url(#${id}-vignette)" pointer-events="none"/>
          </g>`;
        const camera = g.querySelector('[data-camera]');
        const table = g.querySelector('[data-table]');
        const fixture = g.querySelector('[data-fixture]');
        const diffuser = g.querySelector('[data-diffuser]');
        const backdrop = g.querySelector('[data-photo-shadow]');
        const spill = g.querySelector('[data-spill]');
        const tableLight = g.querySelector('[data-table-light]');
        const gloss = g.querySelector('[data-table-gloss]');
        const cutoffs = [142, 580, 1078];
        return progress => {
          const duck = smooth(progress, 0.16, 0.91);
          const milliseconds = progress * 1750;
          const cutoff = cutoffs.find(start => milliseconds >= start && milliseconds < start + 250);
          const dark = cutoff !== undefined;
          const afterglow = dark ? Math.exp(-(milliseconds - cutoff) / 31) : 1;
          const tilt = (seed - 0.5) * duck * 4;
          camera.setAttribute('transform', `translate(${(-26 * duck).toFixed(2)} ${(-71 * duck).toFixed(2)}) scale(${(1 + 0.12 * duck).toFixed(4)}) rotate(${tilt.toFixed(2)} 380 190)`);
          table.setAttribute('transform', `translate(0 ${(355 - duck * 204).toFixed(2)}) rotate(${(tilt * 0.55).toFixed(2)} 380 35) scale(1 ${(0.64 + duck * 0.36).toFixed(3)})`);
          fixture.setAttribute('fill', dark ? '#323a35' : '#d2e0cf');
          diffuser.setAttribute('opacity', (.61 * afterglow).toFixed(3));
          backdrop.setAttribute('opacity', (.38 * (1 - afterglow)).toFixed(3));
          spill.setAttribute('opacity', (.49 * afterglow * (1 - .44 * duck)).toFixed(3));
          tableLight.setAttribute('opacity', (.085 + .38 * afterglow).toFixed(3));
          gloss.setAttribute('opacity', (.18 + .51 * afterglow).toFixed(3));
          gloss.setAttribute('transform', `translate(${(-116 * duck).toFixed(2)} ${(31 * duck).toFixed(2)})`);
        };
      }
    },
    E3: {
      title: '门底阴影与白泡漫延',
      code: 'E3',
      description: '两只鞋尖停在门底，截断门缝暖光。发泡的湿痕贴着地砖缝拐弯，漫过黄线。',
      action: '查看门槛',
      captions: ['闭合门扇下还有一线暖光', '两只鞋尖停在门前，白泡沫沿砖缝拐弯', '湿痕漫过黄线，鞋尖留在原处'],
      duration: 1720,
      viewport: '75 0 611 382',
      options: [
        { value: 'combined', label: '鞋影与泡沫' },
        {
          value: 'shadow', label: '门底鞋影',
          description: '门扇保持闭合，两道鞋尖的影子停在门前并截断暖光。',
          captions: ['闭合门扇下还有一线暖光', '两道鞋影挡住暖光', '门没有打开，鞋影仍停在原处']
        },
        {
          value: 'foam', label: '白泡越线',
          description: '白泡从门槛下渗出，顺地砖缝拐弯，漫过黄色警戒线。',
          captions: ['门槛外的砖面尚干', '白泡沿砖缝向前渗出', '泡沫已经漫过黄线']
        },
        {
          value: 'water', label: '浊水越线',
          description: '深色浊水沿砖缝聚拢，湿痕越过黄线向近处扩散。',
          captions: ['门槛外的砖面尚干', '浊水在砖缝处聚成湿痕', '浊水越过黄线，流向近处']
        }
      ],
      mount(g, { variant = '', text = '', seed = 0.5 } = {}) {
        if (variant === 'housing' || variant === 'housing-night') return mountHousing(g, variant === 'housing-night');
        if (Object.hasOwn(poolViews, variant)) return mountPool(g, variant);
        const id = `cm-e3-${++mountCount}`;
        const mode = String(variant || text);
        const water = /water|浊水|污水|龙头/i.test(mode);
        const shadowOnly = /shadow|鞋影|鞋尖|借纸|敲门|猫眼|隔板/i.test(mode);
        const fluidOnly = water || /foam|白泡|泡沫|洗衣|二号机/i.test(mode);
        const random = samples(seed);
        const path = 'M423 199 C425 219 448 245 453 269 Q455 276 454 279 L466 279 Q473 279 475 285 C482 310 508 339 532 386';
        const grout = [-212, 24, 217, 411, 603, 798, 1025].map(x => `<path d="M${380 + (x - 380) * 0.18} 193 L${x} 382"/>`).join('');
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-floor" x2="0" y2="1"><stop stop-color="#3c3b34"/><stop offset=".4" stop-color="#5c5a50"/><stop offset="1" stop-color="#333a38"/></linearGradient>
            <linearGradient id="${id}-door" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#2d3432"/><stop offset=".54" stop-color="#41433a"/><stop offset="1" stop-color="#242f2d"/></linearGradient>
            <linearGradient id="${id}-light" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e5bd7a" stop-opacity=".83"/><stop offset=".46" stop-color="#bc8e4d" stop-opacity=".26"/><stop offset="1" stop-color="#bc8e4d" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-shadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1b201e"/><stop offset=".66" stop-color="#242623" stop-opacity=".91"/><stop offset="1" stop-color="#2b2b23" stop-opacity=".31"/></linearGradient>
            <linearGradient id="${id}-stream-gloss" gradientUnits="userSpaceOnUse" x1="431" y1="197" x2="532" y2="382"><stop stop-color="#edcf91" stop-opacity=".52"/><stop offset=".33" stop-color="#cdc9a5" stop-opacity=".26"/><stop offset=".66" stop-color="#b3b8ad" stop-opacity=".13"/><stop offset="1" stop-color="#a4beb1" stop-opacity=".42"/></linearGradient>
            <radialGradient id="${id}-foam"><stop stop-color="#50635e"/><stop offset=".74" stop-color="#93a5a0"/><stop offset="1" stop-color="#dbe3cf"/></radialGradient>
            <radialGradient id="${id}-vignette"><stop offset=".45" stop-color="#070c0e" stop-opacity="0"/><stop offset="1" stop-color="#070c0e" stop-opacity=".6"/></radialGradient>
            <filter id="${id}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .73" numOctaves="3" seed="8"/><feColorMatrix type="saturate" values="0"/></filter>
            <filter id="${id}-soft" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
            <clipPath id="${id}-bounds"><rect width="760" height="382"/></clipPath>
            <clipPath id="${id}-floor-clip"><path d="M135 195 H630 L760 221 V382 H0 V223Z"/></clipPath>
          </defs>
          <g clip-path="url(#${id}-bounds)">
            <rect width="760" height="382" fill="#293231"/>
            <path d="M0 0 H132 V209 L0 238Z" fill="#2d3430"/>
            <path d="M760 0 H636 V207 L760 233Z" fill="#253233"/>
            <path d="M0 195 L135 174 V209 L0 237Z M760 194 L629 176 V209 L760 234Z" fill="#1c2524"/>
            <path d="M135 195 H630 L760 221 V382 H0 V223Z" fill="url(#${id}-floor)"/>
            <g clip-path="url(#${id}-floor-clip)" fill="none">
              <g stroke="#211f1b" stroke-width="1.7" opacity=".55">${grout}<path d="M-4 228 H765 M-4 279 H765 M-4 350 H765 M420 194 L455 279 M471 279 L530 382"/></g>
              <g stroke="#858476" stroke-width=".8" opacity=".36" transform="translate(1 1)">${grout}<path d="M-4 228 H765 M-4 279 H765 M-4 350 H765 M420 194 L455 279 M471 279 L530 382"/></g>
              <path d="M-4 308 L765 303 765 316 -4 321Z" fill="#aa8948" opacity=".84"/>
              <path d="M-4 309 L765 304" stroke="#e0ba6e" opacity=".58"/>
              <path d="M-4 311 L65 311 M143 310 L166 310 M222 310 L355 310 M509 308 L543 307 M596 307 L688 306 M264 319 H322" stroke="#565145" opacity=".58" stroke-width="1.1"/>
            </g>
            <path d="M150 189 H609 L675 257 Q380 281 76 256Z" fill="url(#${id}-light)" filter="url(#${id}-soft)" opacity=".78"/>
            <g data-shoes>
              <path d="M293 190 Q314 186 337 191 L359 229 Q362 247 346 253 Q315 260 295 249 Q285 243 287 235Z" fill="url(#${id}-shadow)" filter="url(#${id}-soft)"/>
              <path d="M381 189 Q404 186 422 190 L446 236 Q449 247 440 250 Q420 260 389 253 Q376 251 376 241Z" fill="url(#${id}-shadow)" filter="url(#${id}-soft)"/>
            </g>
            <path d="M127 0 H152 V203 L133 215 L122 208V0Z" fill="#131b1b"/>
            <path d="M609 0 H636 V210 L628 217 607 204Z" fill="#131d1d"/>
            <path d="M143 0 H155 V200 L144 205Z M609 0 H623 V205 L610 201Z" fill="#5a5850"/>
            <path d="M151 0 H611 V191 L601 196 H160 L151 192Z" fill="url(#${id}-door)" stroke="#181f1e" stroke-width="2"/>
            <path d="M167 0 H175 V171 L587 173 V0" fill="none" stroke="#6c6b5d" stroke-width="1.4" opacity=".42"/>
            <path d="M159 176 L604 178 V192 L598 196 161 194Z" fill="#292c27" stroke="#4c4a3f" stroke-width=".8"/>
            <path d="M175 169 588 171m-403 8 381 1m-418 22 463 1" stroke="#ada58a" stroke-width=".75" opacity=".24"/>
            <path d="M153 198 Q384 196 610 199" fill="none" stroke="#ebbd7e" stroke-width="2.2" opacity=".82"/>
            <g data-toes fill="#20241f">
              <path d="M293 194 H337 L340 201 Q329 205 294 203Z"/><path d="M381 194 H422 L427 201 Q414 206 381 204Z"/>
            </g>
            <path d="M141 205 Q359 201 623 206" fill="none" stroke="#101815" opacity=".48"/>
            <rect width="760" height="382" filter="url(#${id}-grain)" opacity=".13" style="mix-blend-mode:soft-light"/>
            <g data-fluid fill="none">
              <path d="${path}" data-stream stroke="#141e1d" stroke-width="24" opacity=".55" stroke-linecap="round" filter="url(#${id}-soft)"/>
              <path d="${path}" data-stream stroke="${water ? '#332e22' : '#768d85'}" stroke-width="${water ? 12 : 8}" opacity=".74" stroke-linecap="round"/>
              <path d="${path}" data-stream stroke="url(#${id}-stream-gloss)" stroke-width="${water ? 4.5 : 3.5}" opacity=".89" stroke-linecap="round"/>
              <ellipse data-stream-front rx="${water ? 12 : 6.5}" ry="${water ? 3.8 : 4.1}" fill="#c2c5a8" fill-opacity=".39" stroke="#485c54" stroke-width=".55"/>
              <g data-droplets></g>
            </g>
            <rect width="760" height="382" fill="url(#${id}-vignette)" pointer-events="none"/>
          </g>`;
        const shoes = g.querySelector('[data-shoes]');
        const toes = g.querySelector('[data-toes]');
        const fluid = g.querySelector('[data-fluid]');
        const streams = [...g.querySelectorAll('[data-stream]')];
        const streamLength = streams[0].getTotalLength();
        const count = water ? 38 : 110;
        const droplets = Array.from({ length: count }, (_, i) => {
          const position = (i + random()) / count;
          const point = streams[0].getPointAtLength(position * streamLength);
          const cluster = 0.66 + 0.34 * Math.sin(position * 42) ** 2;
          const spread = (random() - 0.5) * (9 + position * 29) * cluster;
          const radius = (0.8 + random() * 4.6) * (0.35 + position * 0.9);
          const darkness = random();
          return { position, x: point.x + spread, y: point.y + spread * 0.5, radius, darkness };
        });
        g.querySelector('[data-droplets]').innerHTML = droplets.map(({ x, y, radius, darkness }, i) => (
          water
            ? `<path data-droplet d="M${x} ${y} q${radius} -1 ${radius * 3} 0" stroke="${darkness > 0.65 ? '#a19170' : '#3b3223'}" stroke-width="${0.5 + darkness}" stroke-linecap="round"/>`
            : `<g data-droplet transform="translate(${x} ${y})"><ellipse rx="${radius}" ry="${radius * .62}" fill="url(#${id}-foam)" stroke="${i % 3 ? '#eef0da' : '#6e8278'}" stroke-width=".53"/><path d="M${-radius * .56} ${-radius * .26}q${radius * .25} ${-radius * .32} ${radius * .78} ${-radius * .12}" fill="none" stroke="#e5e9ce" stroke-width=".42"/></g>`
        )).join('');
        const bubbles = [...g.querySelectorAll('[data-droplet]')];
        const front = g.querySelector('[data-stream-front]');
        return progress => {
          const arrival = smooth(progress, 0.13, 0.46);
          const offset = (seed - 0.5) * 14;
          const depth = 0.2 + 0.8 * arrival;
          shoes.setAttribute('transform', `translate(${offset.toFixed(2)} ${(194 * (1 - depth)).toFixed(2)}) scale(1 ${depth.toFixed(3)})`);
          toes.setAttribute('transform', `translate(${offset.toFixed(2)} 0)`);
          shoes.setAttribute('opacity', fluidOnly ? '0' : (arrival * 0.97).toFixed(3));
          toes.setAttribute('opacity', fluidOnly ? '0' : arrival.toFixed(3));
          const reach = smooth(progress, 0.11, 0.97);
          fluid.setAttribute('opacity', shadowOnly || reach === 0 ? '0' : '1');
          streams.forEach((line, i) => {
            const length = Math.max(0, (reach - i * 0.013 * (1 - reach)) * streamLength);
            line.setAttribute('stroke-dasharray', `${length.toFixed(2)} ${(streamLength + 20).toFixed(2)}`);
          });
          const edge = streams[0].getPointAtLength(reach * streamLength);
          front.setAttribute('cx', edge.x.toFixed(2));
          front.setAttribute('cy', edge.y.toFixed(2));
          front.setAttribute('opacity', (0.78 * Math.sin(Math.PI * reach)).toFixed(3));
          bubbles.forEach((bubble, i) => {
            const { position, darkness } = droplets[i];
            const rising = smooth(reach, position - 0.03, position + 0.024);
            bubble.setAttribute('opacity', (rising * (0.54 + darkness * 0.41)).toFixed(3));
          });
        };
      }
    },
    E4: {
      title: '工牌背光熄灭与注销打穿',
      code: 'E4',
      description: '实体工牌从绿灯待命转为灰灯，挂绳蓝色色标剥落。注销头压穿照片，孔内露出压台。',
      action: '注销工牌',
      captions: ['工牌通电，绿光透过卡套', '背光退出，挂绳色标起翘脱落', '冲头撤回，能从人像上的孔看见压台'],
      duration: 1620,
      viewport: '132 12 508 318',
      mount(g, { seed = 0.5 } = {}) {
        const id = `cm-e4-${++mountCount}`;
        const random = samples(seed);
        const fragments = Array.from({ length: 10 }, (_, i) => ({
          x: 385 + random() * 7,
          y: 57 + i * 3.1,
          dx: 17 + random() * 37,
          dy: 39 + random() * 67,
          width: 2 + random() * 5,
          color: i % 3 === 0 ? '#89a9b8' : '#3c788e'
        }));
        g.innerHTML = `
          <defs>
            <radialGradient id="${id}-counter"><stop stop-color="#374545"/><stop offset=".59" stop-color="#1d2a2b"/><stop offset="1" stop-color="#101a1d"/></radialGradient>
            <radialGradient id="${id}-halo"><stop stop-color="#4b9d77" stop-opacity=".67"/><stop offset="1" stop-color="#4b9d77" stop-opacity="0"/></radialGradient>
            <linearGradient id="${id}-card" x2=".55" y2="1"><stop stop-color="#ccd4d0"/><stop offset=".54" stop-color="#9eaeb0"/><stop offset="1" stop-color="#7c9399"/></linearGradient>
            <linearGradient id="${id}-laminate" x2=".7" y2="1"><stop stop-color="#d9eef0" stop-opacity=".0"/><stop offset=".49" stop-color="#e3f5f7" stop-opacity=".28"/><stop offset="1" stop-color="#dce7ec" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-steel" x2="1" y2=".1"><stop stop-color="#172020"/><stop offset=".18" stop-color="#2c3938"/><stop offset=".46" stop-color="#6c7d7b"/><stop offset=".72" stop-color="#344344"/><stop offset="1" stop-color="#121b1d"/></linearGradient>
            <linearGradient id="${id}-nib" x2="1" y2="0"><stop stop-color="#101819"/><stop offset=".35" stop-color="#9bafaa"/><stop offset=".65" stop-color="#7b908e"/><stop offset="1" stop-color="#222e30"/></linearGradient>
            <linearGradient id="${id}-burr" x2="0" y2="1"><stop stop-color="#b9ccc1"/><stop offset=".35" stop-color="#75827d"/><stop offset=".47" stop-color="#202729"/><stop offset="1" stop-color="#75968d"/></linearGradient>
            <pattern id="${id}-brushed" width="3" height="2" patternUnits="userSpaceOnUse"><path d="M0 .5h3M1 1.3h1" stroke="#c1cbc0" stroke-width=".35" opacity=".45"/></pattern>
            <pattern id="${id}-weave" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#303c3b"/><path d="M0 .5 H4 M0 2.5 H4 M.5 0 V4 M2.5 0 V4" stroke="#a3ab95" stroke-width=".36" opacity=".27"/></pattern>
            <filter id="${id}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".61" numOctaves="3" seed="8"/><feColorMatrix type="saturate" values="0"/></filter>
            <filter id="${id}-soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
            <clipPath id="${id}-bounds"><rect width="760" height="382"/></clipPath>
            <clipPath id="${id}-portrait"><rect x="271" y="170" width="95" height="112" rx="2"/></clipPath>
            <mask id="${id}-hole" maskUnits="userSpaceOnUse" x="240" y="111" width="290" height="209">
              <rect x="240" y="111" width="290" height="209" fill="white"/><ellipse data-hole cx="327" cy="224" rx="0" ry="0" fill="black"/>
            </mask>
          </defs>
          <g clip-path="url(#${id}-bounds)">
            <rect width="760" height="382" fill="url(#${id}-counter)"/>
            <rect width="760" height="382" filter="url(#${id}-grain)" opacity=".13" style="mix-blend-mode:soft-light"/>
            <path d="M98 96 L659 67 M68 331 L694 312 M148 349 634 332" stroke="#718484" stroke-width="1" opacity=".15"/>
            <g data-object>
              <ellipse cx="393" cy="307" rx="211" ry="36" fill="#090d10" opacity=".82" filter="url(#${id}-soft)"/>
              <path d="M237 256 H505 L544 299 531 322 H231 L215 302Z" fill="#152020" stroke="#425350" stroke-width="1.3"/>
              <path d="M215 302 H544 L531 322 H231Z" fill="#121b1c" stroke="#42514e"/>
              <path d="M230 305 H531" stroke="#5b6964" stroke-width=".7" opacity=".53"/>
              <path d="M244 152 H517 L511 299 H247Z" fill="#263234" stroke="#536562"/>
              <path d="M244 152 H517 L511 299 H247Z" fill="url(#${id}-brushed)" opacity=".48"/>
              <path d="M270 166 H493 M270 181 H493 M270 196 H493 M270 211 H493 M270 226 H493 M270 241 H493 M270 256 H493" stroke="#546764" stroke-width="1.5" opacity=".49"/>
              <g data-green>
                <ellipse cx="377" cy="215" rx="171" ry="105" fill="url(#${id}-halo)" filter="url(#${id}-soft)"/>
                <path d="M253 151 H511 V286 Q510 299 495 299 H269 Q254 299 253 286Z" fill="none" stroke="#65b486" stroke-width="6" opacity=".77"/>
              </g>
              <path d="M432 -15 C416 26 374 43 383 89 L387 114" fill="none" stroke="#0d1415" stroke-width="25" opacity=".66"/>
              <path d="M427 -15 C408 24 371 45 380 89 L384 113" fill="none" stroke="#242b29" stroke-width="19"/>
              <path d="M427 -15 C408 24 371 45 380 89 L384 113" fill="none" stroke="url(#${id}-weave)" stroke-width="15"/>
              <path data-strap-mark d="M381 51 Q375 62 378 82 L388 80 Q386 65 393 54Z" fill="#598da3" stroke="#88a6ac" stroke-width=".65"/>
              <path data-strap-curl d="M380 56 Q371 66 382 72 L392 69 Q384 64 393 55Z" fill="#a1b5b8" stroke="#607e85" stroke-width=".9" opacity="0"/>
              <g data-fragments>${fragments.map(({ x, y, width, color }) => `<path d="M${x} ${y} l${width} 1 -2.5 4 -${width * 0.72} -3Z" fill="${color}" opacity="0"/>`).join('')}</g>
              <g mask="url(#${id}-hole)">
                <rect x="250" y="114" width="270" height="182" rx="12" fill="#223637" stroke="#4f6666" stroke-width="2.5"/>
                <rect x="254" y="116" width="260" height="176" rx="9" fill="url(#${id}-card)" stroke="#d4ddd6" stroke-width="1.2"/>
                <path d="M255 153 H513 V163 H255Z" fill="#567b91"/>
                <path d="M255 162 H513" stroke="#84a6b5" stroke-width="1.3"/>
                <rect x="271" y="170" width="95" height="112" rx="2" fill="#556969" stroke="#435553"/>
                <image href="${assets}badge-photo.jpg" x="269" y="169" width="99" height="129" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-portrait)"/>
                <path d="M274 173 H364 V280" fill="none" stroke="#c4d7d2" stroke-width=".8" opacity=".3"/>
                <text x="272" y="143" fill="#213f4d" font-size="15" font-weight="700" letter-spacing="3" font-family="'Microsoft YaHei',sans-serif">澄明科技</text>
                <text x="385" y="204" fill="#283c46" font-size="16" letter-spacing="3" font-family="Consolas,monospace">000000</text>
                <text x="485" y="144" fill="#285671" font-size="19" text-anchor="end" font-weight="700" font-family="Consolas,monospace">P0</text>
                <path d="M385 216 H496 M385 225 H481 M385 237 H496" stroke="#44585d" stroke-width="1" opacity=".57"/>
                <path d="M385 260 H386 M389 260 H392 M397 260 H398 M403 260 H405 M408 260 H409 M413 260 H418 M423 260 H425 M432 260 H434 M437 260 H439 M444 260 H450 M454 260 H456 M460 260 H461 M467 260 H471 M474 260 H477 M480 260 H481 M487 260 H489 M493 260 H496" stroke="#435b5d" stroke-width="15"/>
                <path d="M258 164 H361 L483 290 H377Z" fill="url(#${id}-laminate)" opacity=".47"/>
                <path d="M262 286 H500" stroke="#c6dbd9" opacity=".63"/>
                <rect x="373" y="121" width="24" height="6" rx="3" fill="#253838" stroke="#698586" stroke-width=".7"/>
              </g>
              <path d="M383 96 C373 96 373 103 374 112 L377 123 391 123 394 111 C395 101 392 97 383 96Z" fill="none" stroke="url(#${id}-nib)" stroke-width="3.5"/>
              <ellipse data-hole-rim cx="327" cy="224" rx="0" ry="0" fill="none" stroke="#d0dbd5" stroke-width="1.4" opacity="0"/>
              <g data-cut-fibers opacity="0">
                <path d="M312 224q3 6 8 8l3-1 3 3 3-2 3 1 6-3 5-7-2 9-8 5-4-.7-3 2-7-2-5-4Z" fill="url(#${id}-burr)"/>
                <path d="m313 224-2-3m4-8 2 1m17-2 3 2 3 1m-11 20 2 1m-9-2 1 2m17-10 3-3" stroke="#c0d1c7" stroke-width=".7" opacity=".79"/>
              </g>
              <g data-chip-rest opacity="0" transform="translate(459 304) rotate(14)">
                <ellipse cx="1" cy="2" rx="13" ry="5" fill="#101918"/>
                <path d="M-13-1q2-5 11-6 10 .5 13 5l-1 3q-9 3-21 .5Z" fill="#516c67" stroke="#859e96" stroke-width=".7"/>
                <path d="M-9-1q7-4 17-1m-16 3q3 .5 12 .5" stroke="#bfccc0" opacity=".6" fill="none"/>
              </g>
              <g data-chip opacity="0">
                <ellipse cx="327" cy="224" rx="15" ry="12" fill="#526568" stroke="#bccac3" stroke-width="1.2"/>
                <path d="M316 226 Q323 215 337 220" fill="none" stroke="#738785" stroke-width="2" opacity=".6"/>
              </g>
              <rect x="481" y="309" width="22" height="6" rx="3" fill="#63706b" stroke="#303d3d"/>
              <rect data-led x="483" y="310.5" width="18" height="3" rx="1.5" fill="#91d7aa"/>
              <g data-punch>
                <path d="M314 213 H340 V224 Q328 232 314 224Z" fill="url(#${id}-nib)" stroke="#362f28" stroke-width=".7"/>
                <path d="M294 157 H359 L356 203 Q345 213 327 213 Q308 213 298 203Z" fill="url(#${id}-steel)" stroke="#5f726e" stroke-width="1"/>
                <path d="M294 157 H359 L356 203 Q345 213 327 213 Q308 213 298 203Z" fill="url(#${id}-brushed)" opacity=".43"/>
                <ellipse cx="327" cy="157" rx="33" ry="9" fill="#70817e" stroke="#a4b2ad" stroke-width="1"/>
                <path d="M299 169 Q327 182 354 169 M299 175 Q327 188 354 175 M300 181 Q327 193 353 181" stroke="#151d1e" stroke-width="1.3" opacity=".77" fill="none"/>
                <path d="M314 157 V-93 H339 V157 Q326 162 314 157Z" fill="url(#${id}-nib)" stroke="#6a7d79" stroke-width=".8"/>
                <path d="M322 -90 V154" stroke="#b4c1b9" stroke-width=".8" opacity=".67"/>
              </g>
            </g>
          </g>`;
        const object = g.querySelector('[data-object]');
        const green = g.querySelector('[data-green]');
        const led = g.querySelector('[data-led]');
        const mark = g.querySelector('[data-strap-mark]');
        const curl = g.querySelector('[data-strap-curl]');
        const pieces = [...g.querySelector('[data-fragments]').children];
        const punch = g.querySelector('[data-punch]');
        const hole = g.querySelector('[data-hole]');
        const rim = g.querySelector('[data-hole-rim]');
        const fibers = g.querySelector('[data-cut-fibers]');
        const chip = g.querySelector('[data-chip]');
        const rest = g.querySelector('[data-chip-rest]');
        return progress => {
          const power = 1 - smooth(progress, 0.16, 0.4);
          const peel = smooth(progress, 0.28, 0.55);
          const impact = smooth(progress, 0.55, 0.65);
          const withdraw = smooth(progress, 0.73, 0.93);
          const strike = smooth(progress, 0.629, 0.658) - smooth(progress, 0.661, 0.73);
          const fall = smooth(progress, 0.68, 1.02);
          object.setAttribute('transform', `translate(${(strike * 2.9).toFixed(2)} ${(strike * 1.6).toFixed(2)}) rotate(${(-7 + (seed - 0.5) * 4 + strike * 0.8).toFixed(2)} 381 213)`);
          green.setAttribute('opacity', power.toFixed(3));
          led.setAttribute('fill', power < .035 ? '#5d6864' : '#91d7aa');
          led.setAttribute('opacity', (.49 + power * .51).toFixed(3));
          mark.setAttribute('opacity', (1 - peel).toFixed(3));
          curl.setAttribute('opacity', (Math.sin(peel * Math.PI) * 0.9).toFixed(3));
          curl.setAttribute('transform', `translate(${(-peel * 11).toFixed(2)} ${(peel * 6).toFixed(2)}) rotate(${(peel * 34).toFixed(2)} 383 65)`);
          pieces.forEach((piece, i) => {
            const { x, y, dx, dy } = fragments[i];
            const released = smooth(progress, 0.34 + i * 0.009, 0.7 + i * 0.017);
            piece.setAttribute('transform', `translate(${(released * dx).toFixed(2)} ${(released * released * dy).toFixed(2)}) rotate(${(released * (i % 2 ? -93 : 120)).toFixed(2)} ${x} ${y})`);
            piece.setAttribute('opacity', (Math.sin(released * Math.PI) * 0.95).toFixed(3));
          });
          punch.setAttribute('transform', `translate(0 ${(-176 * (1 - impact + withdraw)).toFixed(2)})`);
          const cut = smooth(progress, 0.624, 0.674);
          [hole, rim].forEach(ellipse => {
            ellipse.setAttribute('rx', (cut * 16).toFixed(2));
            ellipse.setAttribute('ry', (cut * 12.3).toFixed(2));
          });
          rim.setAttribute('opacity', (cut * 0.87).toFixed(3));
          fibers.setAttribute('opacity', (cut * withdraw * .93).toFixed(3));
          rest.setAttribute('opacity', smooth(progress, 0.91, .98).toFixed(3));
          chip.setAttribute('opacity', (Math.sin(fall * Math.PI) * (1 - smooth(progress, 0.91, 0.99))).toFixed(3));
          chip.setAttribute('transform', `translate(${(fall * 132).toFixed(2)} ${(fall * fall * 80).toFixed(2)}) rotate(${(fall * 101).toFixed(2)} 327 224) translate(327 224) scale(1 ${(1 - fall * 0.42).toFixed(2)}) translate(-327 -224)`);
        };
      }
    }
  });
})();

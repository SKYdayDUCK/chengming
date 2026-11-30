(() => {
  'use strict';

  const assets = new URL('../../assets/', document.currentScript.src).href;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const range = (progress, start, end) => clamp((progress - start) / (end - start));
  const smooth = (value) => value * value * (3 - 2 * value);
  const ease = (progress, start, end) => smooth(range(progress, start, end));
  const lerp = (from, to, part) => from + (to - from) * part;
  const byId = (group, id) => group.querySelector(`#${id}`);
  const opacity = (node, value) => node.setAttribute('opacity', value.toFixed(3));
  const transform = (node, value) => node.setAttribute('transform', value);
  const mono = 'ui-monospace,Consolas,Microsoft YaHei UI,monospace';
  const photo = (name, x, y, width, height, extra = '') =>
    `<image href="${assets}${name}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" ${extra}/>`;

  function mountThreshold(group, { variant, text } = {}) {
    const isDecision = variant === 'decision';
    const exempt = variant === 'H07';
    const liveFailure = variant === 'H06-live';
    group.innerHTML = `
      <defs>
        <clipPath id="sp07-door"><path d="M179 65H581V311H179Z"/></clipPath>
        <clipPath id="sp07-hall"><path d="M158 59H603V307H158Z"/></clipPath>
        <linearGradient id="sp07-metal"><stop stop-color="#131c22"/><stop offset=".48" stop-color="#485558"/><stop offset=".54" stop-color="#26373c"/><stop offset="1" stop-color="#121b20"/></linearGradient>
        <linearGradient id="sp07-floor" x2="0" y2="1"><stop stop-color="#273534"/><stop offset="1" stop-color="#090f14"/></linearGradient>
        <linearGradient id="sp07-shadow" x2="0" y2="1"><stop stop-color="#051317" stop-opacity=".48"/><stop offset=".52" stop-color="#0b161b" stop-opacity=".02"/><stop offset="1" stop-color="#03080a" stop-opacity=".77"/></linearGradient>
        <linearGradient id="sp07-tile" x2="0" y2="1"><stop stop-color="#4b5c60"/><stop offset="1" stop-color="#111f24"/></linearGradient>
      </defs>
      <rect width="760" height="382" fill="#0c1218"/>
      <path d="M0 382V0H80L174 63V311L101 382ZM760 382V0H680L586 63V311L659 382Z" fill="url(#sp07-metal)"/>
      <path d="M80 0H680L586 63H174ZM0 382H760L581 306H179Z" fill="url(#sp07-floor)"/>
      <path d="M105 0 189 64M653 0 571 64M101 382 197 315M662 382 562 315" stroke="#9aa29b" opacity=".24"/>
      <rect x="173" y="62" width="414" height="254" fill="#030607"/>
      <g clip-path="url(#sp07-door)">
        <g clip-path="url(#sp07-hall)">
          ${photo('booth.webp', 174, 64, 417, 250)}
          <rect id="sp07-light" x="179" y="61" width="402" height="249" fill="#06171c" opacity=".38"/>
          <path d="M179 276 243 270H518L581 276V311H179Z" fill="url(#sp07-tile)" opacity=".72"/>
          <path d="M241 300H519M263 286H497M327 270 283 309M431 270 464 309" stroke="#c5c8a6" opacity=".32"/>
          <rect x="179" y="63" width="402" height="248" fill="url(#sp07-shadow)"/>
          <path id="sp07-hall-glow" d="M193 72H565L555 77H200Z" fill="#ffedc6" opacity=".65"/>
          <rect id="sp07-dark" x="178" y="64" width="404" height="248" fill="#020305" opacity="0"/>
        </g>
      </g>
      <path d="M175 315V63H585V315M184 315V69H576V315" fill="none" stroke="#667676" stroke-width="5"/>
      <path d="M175 312H585L621 333H139Z" fill="url(#sp07-metal)" stroke="#607778"/>
      <path d="M194 315H566M185 319H574M174 325H586" stroke="#b4bb9f" opacity=".57"/>
      <path d="M247 340 162 381M392 334V382M509 340 598 381M80 372H680" stroke="#74958d" opacity=".30"/>
      <text x="26" y="32" fill="#a1b2a8" font-size="11" letter-spacing="1.4" font-family="${mono}">R-03 返层监控</text>
      <text x="734" y="32" fill="#a1b2a8" font-size="11" text-anchor="end" letter-spacing="1.4" font-family="${mono}">轿厢内朝向办公层</text>
      <g id="sp07-timer">
        <path d="M317 15H443V58H317Z" fill="#11191e" stroke="#685055"/>
        <text id="sp07-seconds" x="380" y="40" fill="#ffa691" font-size="24" text-anchor="middle" font-family="${mono}">03.00</text>
        <path d="M328 49H432" stroke="#523f43" stroke-width="2"/>
        <path id="sp07-meter" d="M328 49H432" stroke="#e28871" stroke-width="2" pathLength="1" stroke-dasharray="1 1"/>
      </g>
      <g id="sp07-badge" opacity="0">
        <ellipse cy="9" rx="57" ry="14" fill="#020508" opacity=".7"/>
        <path d="M-41-6C-67-19-54-39-35-29C-24-23-36-13-36-10" fill="none" stroke="#44658c" stroke-width="3"/>
        <rect x="-35" y="-21" width="71" height="43" rx="3" fill="#b8c8c9" stroke="#51666a" stroke-width="2"/>
        <rect x="-31" y="-17" width="63" height="7" fill="#345578"/>
        <rect x="-30" y="-6" width="16" height="18" fill="#81989c"/>
        <path d="M-28 10Q-28 3-22 3Q-16 3-16 10M-26-1A4 4 0 1 0-18-1A4 4 0 1 0-26-1" fill="#405d67"/>
        <text id="sp07-badge-name" x="-9" y="2" font-size="8" fill="#203741" font-family="${mono}">宋巡</text>
        <path d="M-9 8H23M-9 12H15" stroke="#637984" stroke-width=".7"/>
      </g>
      <g id="sp07-seal" opacity="0">
        <rect x="-122" y="-30" width="244" height="60" rx="4" fill="#352a1a" fill-opacity=".76" stroke="#d4a859" stroke-width="2"/>
        <rect x="-116" y="-24" width="232" height="48" rx="2" fill="none" stroke="#b38c49" stroke-dasharray="9 1 4 2"/>
        <path d="M-103 0l13 10 20-22" fill="none" stroke="#f4cc77" stroke-width="2.5"/>
        <text x="14" y="7" fill="#f4cc77" font-size="26" font-weight="750" text-anchor="middle" letter-spacing="2">官方豁免已核销</text>
      </g>
      <path d="M0 354H760V382H0Z" fill="#0b141a" fill-opacity=".90"/>
      <text id="sp07-status" x="26" y="373" fill="#bec7ba" font-family="${mono}" font-size="12">${isDecision ? '已跨出轿厢 · 裁定中' : '轿门已开'}</text>
      <text x="734" y="373" text-anchor="end" fill="#8f9e9b" font-size="10" letter-spacing="1.5">门槛机位 · 固定视角</text>`;

    const timer = byId(group, 'sp07-timer');
    const seconds = byId(group, 'sp07-seconds');
    const meter = byId(group, 'sp07-meter');
    const light = byId(group, 'sp07-light');
    const glow = byId(group, 'sp07-hall-glow');
    const dark = byId(group, 'sp07-dark');
    const badge = byId(group, 'sp07-badge');
    const seal = byId(group, 'sp07-seal');
    const status = byId(group, 'sp07-status');
    if (liveFailure) {
      const name = Array.from(String(text || '').trim() || '本人');
      const badgeName = byId(group, 'sp07-badge-name');
      badgeName.textContent = name.length <= 5 ? name.join('') : '本人';
      badgeName.setAttribute('font-size', name.length > 4 ? '6' : '8');
    }
    return (progress, { decisionRemaining = 3000 } = {}) => {
      const remaining = Math.max(0, Math.min(3000, decisionRemaining));
      opacity(timer, isDecision ? 1 : 0);
      seconds.textContent = (remaining / 1000).toFixed(2).padStart(5, '0');
      meter.setAttribute('stroke-dashoffset', 1 - remaining / 3000);
      const roomLight = ease(progress, .24, .58);
      const lightingCut = ease(progress, .44, .56);
      const flicker = progress >= .29 && progress < .44 ? .24 + .36 * Math.sin((progress - .29) * 92) ** 2 : 0;
      opacity(light, exempt ? .37 * (1 - roomLight) : .37);
      opacity(glow, exempt ? .64 + .3 * roomLight : (.64 - flicker) * (1 - lightingCut));
      opacity(dark, isDecision || exempt ? 0 : Math.max(lightingCut * .99, flicker));
      const slide = ease(progress, .51, .92);
      opacity(badge, isDecision || exempt ? 0 : ease(progress, .49, .59));
      transform(badge, `translate(${lerp(432, 367, slide)} ${lerp(256, 334, slide)}) rotate(${lerp(-13, -22, slide)}) scale(${lerp(.35, .88, slide)} ${lerp(.25, .68, slide)})`);
      const sealIn = ease(progress, .31, .43);
      opacity(seal, !isDecision && exempt ? sealIn : 0);
      transform(seal, `translate(380 ${lerp(268, 314, sealIn)}) rotate(-5) scale(${lerp(1.27, 1, sealIn)} .78)`);
      const failure = liveFailure ? '第三秒之后 · 无豁免返层' : 'H06  无豁免返层失联记录';
      status.textContent = isDecision ? '已跨出轿厢 · 裁定中' : exempt
        ? (progress >= .43 ? 'H07  核销成于门槛外' : '已跨出轿厢 · 核销申请已提交')
        : (progress >= .55 ? failure : '已跨出轿厢 · 无豁免');
    };
  }

  const heelWave = [0, -1, 0, -2, 4, -7, 13, -19, 11, -8, 6, -2, 1, 0, -1, 0, -2, 1, -3, 10, -17, 15, -10, 5, -2, 0, -1, 1, -3, 3, -5, 18, -29, 17, -9, 6, -5, 2, -2, 0, 1, -1, 0];
  const secondWave = [0, 1, -2, 0, -3, 5, -11, 14, -4, 5, -2, 0, -2, 1, -3, 2, -11, 18, -16, 9, -4, 1, -2, 0, -1, 1, 0, -2, 0, -1, 1, -4, 8, -16, 11, -6, 2, -1, 0, 1, -1, 0, 0];
  const waveform = (samples) => samples.map((sample, index) => `${index === 0 ? 'M' : 'L'}${(index * 6.3).toFixed(1)},${sample}`).join(' ');

  function mountTracks(group) {
    const heel = waveform(heelWave);
    const second = waveform(secondWave);
    group.innerHTML = `
      <defs>
        <linearGradient id="sp08-water" x2="0" y2="1"><stop stop-color="#091619" stop-opacity=".15"/><stop offset="1" stop-color="#031316" stop-opacity=".7"/></linearGradient>
        <pattern id="sp08-grid" width="28" height="22" patternUnits="userSpaceOnUse"><path d="M28 0H0V22" fill="none" stroke="#4a6d6a" stroke-opacity=".42" stroke-width=".65"/></pattern>
        <clipPath id="sp08-plot"><rect x="27" y="81" width="488" height="249"/></clipPath>
      </defs>
      ${photo('conduit.webp', 0, 0, 760, 382)}
      <rect width="760" height="382" fill="url(#sp08-water)"/>
      <rect x="17" y="16" width="726" height="350" rx="5" fill="#06161a" fill-opacity=".53" stroke="#92bab0" stroke-opacity=".6"/>
      <text x="32" y="43" font-size="12" fill="#a1c9bd" letter-spacing="2" font-family="${mono}">B-07 管廊执法仪</text>
      <text x="727" y="43" text-anchor="end" font-size="11" fill="#c1d5c9" font-family="${mono}">三轨声纹比对</text>
      <path d="M27 58H731" stroke="#7da49b" opacity=".38"/>
      <rect x="27" y="73" width="488" height="260" rx="2" fill="#041416" fill-opacity=".84" stroke="#456862"/>
      <rect x="27" y="81" width="488" height="249" fill="url(#sp08-grid)"/>
      <g fill="none" stroke="#79978d" opacity=".46"><path d="M28 125H514M28 206H514M28 286H514"/></g>
      <g id="sp08-live" font-family="${mono}">
        <text x="40" y="101" fill="#a0cfc8" font-size="11">CH-01  巡检员甲</text>
        <text x="40" y="182" fill="#a0cfc8" font-size="11">CH-02  巡检员乙</text>
        <path d="${heel}" fill="none" stroke="#8ac9bd" stroke-width="1.5" transform="translate(190 125)"/>
        <path d="${second}" fill="none" stroke="#68a9ac" stroke-width="1.5" transform="translate(173 206)"/>
      </g>
      <text id="sp08-unknown-name" x="40" y="262" fill="#f0c27d" font-size="11" font-family="${mono}">CH-03  未知声源</text>
      <g clip-path="url(#sp08-plot)" fill="none" stroke-linejoin="round">
        <g id="sp08-reference" opacity="0">
          <path d="M145 206H471" stroke="#5b7f74" stroke-width="1" stroke-dasharray="4 5"/>
          <path d="${heel}" stroke="#8ef0ce" stroke-width="4.5" opacity=".76" transform="translate(156 206)"/>
          <text x="40" y="183" fill="#95d5b9" font-size="11" font-family="${mono}">CH-01  十分钟前</text>
        </g>
        <path id="sp08-unknown" d="${heel}" stroke="#ffcb7b" stroke-width="1.8" transform="translate(232 286)"/>
        <g id="sp08-match" opacity="0" font-family="${mono}">
          <path d="M357.6 176V228M357.6 177H451" stroke="#eac885" stroke-dasharray="3 3"/>
          <circle cx="357.6" cy="177" r="5" stroke="#f2d2a0"/>
          <text x="451" y="166" text-anchor="end" fill="#f2d2a0" font-size="11">左鞋跟拖擦</text>
          <text x="42" y="300" fill="#f2d2a0" font-size="14">步频与拖擦尖峰重合 100%</text>
        </g>
      </g>
      <g transform="translate(632 196)" fill="none">
        <circle r="89" fill="#042020" fill-opacity=".83" stroke="#618a7f"/>
        <circle r="67" stroke="#547d72" stroke-dasharray="3 4"/><circle r="45" stroke="#447168"/><circle r="22" stroke="#447168"/>
        <path d="M-76 0H76M0-76V76M-48-48 48 48M-48 48 48-48" stroke="#568176" opacity=".55"/>
        <path d="M-8 1h16v9H-8ZM-4 1l-4-8H8L4 1" fill="#94c7b5" stroke="#94c7b5" stroke-width="1"/>
        <path id="sp08-sweep" d="M0 0V-78A78 78 0 0 1 23-74Z" fill="#7bc6a9" fill-opacity=".2" stroke="#7bc6a9" stroke-opacity=".45"/>
        <g id="sp08-contact"><circle r="7" stroke="#f5c477" stroke-opacity=".48"/><circle r="3.2" fill="#f5c477"/></g>
        <text x="0" y="-101" text-anchor="middle" fill="#abcabf" font-size="10" letter-spacing="1.4">执法仪朝向</text>
        <text x="0" y="106" text-anchor="middle" fill="#abcabf" font-size="10" letter-spacing="1.4">正后方</text>
      </g>
      <text id="sp08-distance" x="632" y="326" text-anchor="middle" fill="#f0c27d" font-family="${mono}" font-size="17">— m</text>
      <text x="32" y="351" fill="#9fbcb3" font-family="${mono}" font-size="10" letter-spacing=".8">采样段 03 · 左足触地与拖擦</text>`;

    const live = byId(group, 'sp08-live');
    const unknownName = byId(group, 'sp08-unknown-name');
    const reference = byId(group, 'sp08-reference');
    const unknown = byId(group, 'sp08-unknown');
    const match = byId(group, 'sp08-match');
    const sweep = byId(group, 'sp08-sweep');
    const contact = byId(group, 'sp08-contact');
    const distance = byId(group, 'sp08-distance');
    return (progress) => {
      const isolate = ease(progress, .21, .43);
      const align = ease(progress, .43, .76);
      const lock = ease(progress, .76, .89);
      opacity(live, 1 - isolate);
      opacity(unknownName, 1 - lock);
      opacity(reference, ease(progress, .39, .57));
      transform(unknown, `translate(${lerp(232, 156, align)} ${lerp(286, 206, align)})`);
      opacity(match, lock);
      transform(sweep, `rotate(${lerp(-41, 180, range(progress, .1, .79))})`);
      const bearing = Math.PI * lerp(.51, 1, align);
      const radius = lerp(72, 22, align);
      transform(contact, `translate(${Math.sin(bearing) * radius} ${-Math.cos(bearing) * radius})`);
      opacity(contact, ease(progress, .44, .63));
      distance.textContent = progress >= .76 ? '0.5 m' : '— m';
    };
  }

  function mountArchives(group) {
    const ticks = Array.from({ length: 60 }, (_, index) => {
      const major = index % 5 === 0;
      return `<path d="M0-51V-${major ? 43 : 47}" stroke-width="${major ? 2 : .7}" transform="rotate(${index * 6})"/>`;
    }).join('');
    const faces = Array.from({ length: 4 }, (_, index) => `
      <g id="sp09-day-${index}">
        <path d="M0 0H278V123H0Z" fill="${['#e5e3cc', '#d9e0d6', '#d9e0d6', '#d9e0d6'][index]}" stroke="#8b9a8a"/>
        <path d="M0 62H278" stroke="#7f9082" stroke-width=".65"/>
        <path d="M11 11V112H267" stroke="#5d7a69" stroke-opacity=".55" fill="none"/>
        <text x="139" y="76" text-anchor="middle" fill="#233f37" font-size="52" font-weight="730" font-family="${mono}">Day ${index === 0 ? '0' : `+${index}`}</text>
      </g>`).reverse().join('');
    group.innerHTML = `
      <defs>
        <clipPath id="sp09-left"><rect width="355" height="382"/></clipPath>
        <linearGradient id="sp09-vig" x2="0" y2="1"><stop stop-color="#141b10" stop-opacity=".42"/><stop offset=".65" stop-color="#10180f" stop-opacity=".08"/><stop offset="1" stop-color="#0a1211" stop-opacity=".91"/></linearGradient>
        <linearGradient id="sp09-office" x2="0" y2="1"><stop stop-color="#253931"/><stop offset="1" stop-color="#0c1d1b"/></linearGradient>
        <linearGradient id="sp09-oxidize" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#a66d30" stop-opacity=".18"/><stop offset=".56" stop-color="#a56f33" stop-opacity=".62"/><stop offset="1" stop-color="#ca9c59" stop-opacity=".62"/></linearGradient>
        <linearGradient id="sp09-fold" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#967541" stop-opacity=".13"/><stop offset=".52" stop-color="#4b431f" stop-opacity=".72"/><stop offset="1" stop-color="#ffedbb" stop-opacity=".55"/></linearGradient>
        <radialGradient id="sp09-clockface"><stop stop-color="#e9e4bf"/><stop offset=".80" stop-color="#d7d1aa"/><stop offset="1" stop-color="#9c9d78"/></radialGradient>
        <clipPath id="sp09-cal"><rect width="278" height="124"/></clipPath>
      </defs>
      <g clip-path="url(#sp09-left)">
        ${photo('archives.webp', 0, 0, 355, 382)}
        <rect width="355" height="382" fill="url(#sp09-vig)"/>
        <path d="M0 0H130L119 289 0 327Z" fill="#5b5d43" stroke="#3f4633" opacity=".24"/>
        <path d="M13 62 103 52M15 203 99 182" stroke="#afb18d" opacity=".34"/>
        <path d="M13 234 113 218V288L13 309Z" fill="#292e24" stroke="#777c61"/>
        <g id="sp09-drawer">
          <path d="M14 239 112 223 106 288 8 310Z" fill="#68684b" stroke="#3c4637"/>
          <path d="M8 310 106 288V293L8 315Z" fill="#22291f"/>
          <path d="M38 271 74 263 74 277 38 286Z" fill="#383e32" stroke="#abb28b"/>
          <path d="M47 273 67 268" stroke="#c4bd95" opacity=".6"/>
        </g>
        <path id="sp09-ruler" d="M118 262H171l22-18m-75 13v10m53-10v10" stroke="#c7c5a2" opacity="0" fill="none"/>
        <text id="sp09-mm" x="182" y="229" fill="#ddd7ab" font-size="13" font-family="${mono}" opacity="0">+2 mm</text>
        <g transform="translate(211 118)">
          <circle r="65" cx="4" cy="7" fill="#101810" opacity=".58"/>
          <circle r="64" fill="#292e25" stroke="#98a080" stroke-width="2"/>
          <circle r="56" fill="url(#sp09-clockface)" stroke="#424b37" stroke-width="3"/>
          <g stroke="#414936">${ticks}</g>
          <g fill="#414936" font-size="11" font-family="${mono}" text-anchor="middle"><text x="0" y="-30">12</text><text x="35" y="4">3</text><text x="0" y="39">6</text><text x="-36" y="4">9</text></g>
          <path d="M0 0V-24" stroke="#30372d" stroke-width="4" stroke-linecap="round" transform="rotate(278.5)"/>
          <path d="M0 0V-36" stroke="#30372d" stroke-width="2.4" stroke-linecap="round" transform="rotate(102)"/>
          <path d="M0 11V-42" stroke="#9d4b3b" stroke-width="1.1"/>
          <circle r="3.7" fill="#424c34"/>
        </g>
        <path d="M147 193H275V220H147Z" fill="#1a251c" stroke="#7c8060"/>
        <text x="211" y="211" text-anchor="middle" fill="#e3ddae" font-family="${mono}" font-size="16">09:17:00</text>
        <text x="19" y="31" fill="#dedbb3" font-size="11" font-family="${mono}" letter-spacing="1.8">A-04 档案层</text>
        <text x="19" y="355" fill="#dfdbb2" font-size="13" font-family="${mono}">巡档员停留两小时</text>
      </g>
      <path d="M355 0H760V382H355Z" fill="url(#sp09-office)"/>
      <path d="M355 0V382" stroke="#989f8b" opacity=".66"/>
      <path d="M395 49H722M395 336H722" stroke="#546e60"/>
      <text x="391" y="31" fill="#b5cfc2" font-size="11" font-family="${mono}" letter-spacing="1.8">主楼 EHR · 考勤账历</text>
      <rect x="415" y="70" width="287" height="147" rx="5" fill="#0b1916" stroke="#758f7c"/>
      <g transform="translate(420 81)" clip-path="url(#sp09-cal)">${faces}</g>
      <path d="M440 75q0-10 7-10t7 10v12m208-12q0-10 7-10t7 10v12" fill="none" stroke="#8e9e8a" stroke-width="3"/>
      <g transform="translate(436 230) rotate(-4)">
        <path d="M0 5H240l17 16v76H0Z" fill="#080f0c" opacity=".62" transform="translate(3 4)"/>
        <path d="M0 0H240l17 16v76H0Z" fill="#ddd7b8" stroke="#a9a785"/>
        <path id="sp09-age" d="M129 0H240L257 16V92H129Z" fill="url(#sp09-oxidize)" opacity="0"/>
        <path d="M125 0h10v92h-10Z" fill="url(#sp09-fold)" opacity=".64"/>
        <path d="M240 0v16h17" fill="#c0b797" stroke="#a9a785"/>
        <text x="13" y="24" fill="#465443" font-weight="700" font-size="15">休假审批单</text>
        <path d="M13 32H243M13 64H243M13 81H243" stroke="#78816c" stroke-opacity=".56"/>
        <text x="13" y="49" fill="#4b5b46" font-size="11" font-family="${mono}">事由  档案层巡查</text>
        <text x="140" y="49" fill="#4b5b46" font-size="11" font-family="${mono}">考勤差额  三天</text>
        <text x="13" y="76" fill="#675b43" font-size="10" font-family="${mono}">提前三天获批</text>
        <g id="sp09-approved" opacity="0">
          <path d="M149 65l89 0v18h-89Z" stroke="#734a32" stroke-width="1.4" fill="none"/>
          <text x="194" y="78" text-anchor="middle" fill="#734a32" font-weight="700" font-size="11">年假抵扣完成</text>
        </g>
      </g>
      <text id="sp09-ehr-status" x="395" y="355" fill="#c2d2be" font-size="13" font-family="${mono}">核对纸质假单</text>`;

    const drawer = byId(group, 'sp09-drawer');
    const ruler = byId(group, 'sp09-ruler');
    const millimetres = byId(group, 'sp09-mm');
    const calendar = Array.from({ length: 3 }, (_, index) => byId(group, `sp09-day-${index}`));
    const age = byId(group, 'sp09-age');
    const approved = byId(group, 'sp09-approved');
    const status = byId(group, 'sp09-ehr-status');
    return (progress) => {
      const slide = ease(progress, .12, .33);
      transform(drawer, `translate(${-2 * slide} ${2 * slide})`);
      opacity(ruler, slide * .8);
      opacity(millimetres, ease(progress, .28, .37));
      for (const [index, face] of calendar.entries()) {
        const turn = ease(progress, .13 + index * .212, .32 + index * .212);
        transform(face, `translate(${turn * 2} ${turn * 141}) skewX(${turn * 12}) scale(1 ${lerp(1, .25, turn)})`);
        opacity(face, 1 - turn ** 4);
      }
      opacity(age, ease(progress, .35, .87));
      opacity(approved, ease(progress, .8, .93));
      status.textContent = progress >= .88 ? '已批假期与年假核销 · 在册状态保留' : '核对纸质假单';
    };
  }

  function mountLift(group) {
    group.innerHTML = `
      <defs>
        <clipPath id="sp10-opening"><path d="M105 83H496V310H105Z"/></clipPath>
        <linearGradient id="sp10-panel"><stop stop-color="#2b383b"/><stop offset=".19" stop-color="#5a6868"/><stop offset=".79" stop-color="#333f41"/><stop offset="1" stop-color="#20292c"/></linearGradient>
        <linearGradient id="sp10-floor" x2="0" y2="1"><stop stop-color="#333b39"/><stop offset="1" stop-color="#161e22"/></linearGradient>
        <linearGradient id="sp10-trim"><stop stop-color="#151e22"/><stop offset=".41" stop-color="#53605c"/><stop offset="1" stop-color="#242e31"/></linearGradient>
        <linearGradient id="sp10-light" x2="0" y2="1"><stop stop-color="#ded1a2" stop-opacity=".75"/><stop offset="1" stop-color="#cab68b" stop-opacity=".04"/></linearGradient>
      </defs>
      <rect width="760" height="382" fill="#10181d"/>
      <path d="M0 0H640L506 80H91ZM0 382H640L501 310H105Z" fill="url(#sp10-floor)"/>
      <path d="M0 0 91 80V310L0 382ZM640 0 507 80V310L640 382Z" fill="url(#sp10-trim)"/>
      <path d="M0 255 74 243M510 243 634 267" stroke="#9aa597" stroke-width="6" opacity=".42"/>
      <g clip-path="url(#sp10-opening)">
        <path d="M103 80H498V311H103Z" fill="#030506"/>
        <g id="sp10-lobby" opacity="0">
          ${photo('lift.webp', 102, 77, 398, 236)}
          <path d="M102 297H500V310H102Z" fill="#b1a581" opacity=".33"/>
          <rect x="421" y="107" width="56" height="24" rx="1" fill="#273332" fill-opacity=".9"/>
          <text x="449" y="124" text-anchor="middle" fill="#e5e5cb" font-size="14" font-family="${mono}">12F</text>
        </g>
        <g id="sp10-left-door" transform="translate(-197 0)">
          <path d="M103 81H301V311H103Z" fill="url(#sp10-panel)" stroke="#9ba297" stroke-width="1.1"/>
          <path d="M294 84V308" stroke="#abb2a2" opacity=".52"/>
          <path d="M278 86V306" stroke="#263737" opacity=".57"/>
        </g>
        <g id="sp10-right-door" transform="translate(197 0)">
          <path d="M301 81H499V311H301Z" fill="url(#sp10-panel)" stroke="#9ba297" stroke-width="1.1"/>
          <path d="M306 84V308" stroke="#abb2a2" opacity=".47"/>
          <path d="M322 86V306" stroke="#263737" opacity=".61"/>
        </g>
      </g>
      <path d="M94 311V75H507V311M102 309H500" stroke="#86958e" stroke-width="4" fill="none"/>
      <path d="M102 309H500L542 330H59Z" fill="url(#sp10-trim)" stroke="#78867f"/>
      <path d="M107 312H496M93 318H508M80 324H524" stroke="#a0aa9c" opacity=".50"/>
      <path id="sp10-spill" d="M106 310H497L600 382H8Z" fill="url(#sp10-light)" opacity="0"/>
      <rect x="166" y="16" width="269" height="45" rx="3" fill="#101b1e" stroke="#71817a"/>
      <text id="sp10-level" x="181" y="45" fill="#c8d9c6" font-size="21" font-family="${mono}">— —</text>
      <text id="sp10-alarm" x="418" y="43" text-anchor="end" fill="#ff9f85" font-size="13" font-family="${mono}">+68kg 超载请最靠门人员退梯</text>
      <g transform="translate(525 122)">
        <path d="M0 0H91V160H0Z" fill="#283838" stroke="#72847b"/>
        <text x="46" y="18" fill="#b4bfae" text-anchor="middle" font-size="10" font-family="${mono}">B 组二号梯</text>
        <g fill="#172427" stroke="#76918a"><rect x="12" y="32" width="29" height="28" rx="2"/><rect id="sp10-button" x="49" y="32" width="29" height="28" rx="2" stroke="#86b39e"/><rect x="12" y="68" width="29" height="28" rx="2"/><rect x="49" y="68" width="29" height="28" rx="2"/><rect x="12" y="106" width="66" height="32" rx="2"/></g>
        <g fill="#c5d9c6" font-size="11" text-anchor="middle" font-family="${mono}"><text x="26" y="50">14</text><text x="64" y="50">12F</text><text x="26" y="87">11</text><text x="64" y="87">10</text><text x="45" y="126">关门</text></g>
      </g>
      <g id="sp10-employee" transform="translate(466 295)">
        <ellipse cy="48" rx="33" ry="10" fill="#081114" opacity=".52"/>
        <path id="sp10-arm" d="M26-59Q52-61 61-41" stroke="#36464a" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M-24 9l-6 35h16l14-32L7 44h16l-3-37Z" fill="#263b43" stroke="#81968f"/>
        <path d="M-22-64Q0-73 23-64L39-48 24-19 19 13H-24l-3-33-13-27Z" fill="#314750" stroke="#92a097"/>
        <path d="M-15-63l14 5 15-5m-15 8V7" fill="none" stroke="#788981" stroke-opacity=".52"/>
        <path d="M-12-75q-8-11-6-24q3-17 19-17q18 0 19 19q0 16-9 23l-3 6H-7Z" fill="#243239" stroke="#87988e"/>
        <path id="sp10-nose" d="M18-102l7 9-6 5m-9-19 7 2" fill="none" stroke="#9cab9f" stroke-width="1.2"/>
      </g>
      <g id="sp10-walk" opacity="0">
        <path d="M390 320C365 311 326 303 298 275" fill="none" stroke="#d5d3ab" stroke-dasharray="4 5"/>
        <path d="M296 276l3 8 7-9" fill="none" stroke="#d5d3ab"/>
      </g>
      <path d="M638 0H760V382H638Z" fill="#0c171c" stroke="#647572"/>
      <g font-family="${mono}">
        <text x="652" y="28" fill="#a1b8ae" font-size="10" letter-spacing="1.8">退梯记录</text>
        <path d="M653 62V264" stroke="#536966"/>
        <g id="sp10-step1" fill="#ea9f8b"><circle cx="653" cy="72" r="3"/><text x="664" y="77" font-size="11">暗层开门</text><text x="664" y="96" font-size="9">载荷 +68kg</text></g>
        <g id="sp10-step2" fill="#bdd0be" opacity=".23"><circle cx="653" cy="132" r="3"/><text x="664" y="137" font-size="11">选 12F</text><text x="664" y="156" font-size="9">背对轿门</text></g>
        <g id="sp10-step3" fill="#bdd0be" opacity=".23"><circle cx="653" cy="192" r="3"/><text x="664" y="197" font-size="11">12F 开门</text><text x="664" y="216" font-size="9">最靠门者退出</text></g>
        <g id="sp10-step4" fill="#d5dabc" opacity=".23"><circle cx="653" cy="253" r="3"/><text x="664" y="258" font-size="11">载荷归零</text></g>
      </g>
      <path d="M0 353H638V382H0Z" fill="#0b1419" fill-opacity=".85"/>
      <text id="sp10-status" x="24" y="372" fill="#b4c9bd" font-size="13" font-family="${mono}">轿门外无楼层标号</text>`;

    const left = byId(group, 'sp10-left-door');
    const right = byId(group, 'sp10-right-door');
    const lobby = byId(group, 'sp10-lobby');
    const spill = byId(group, 'sp10-spill');
    const level = byId(group, 'sp10-level');
    const alarm = byId(group, 'sp10-alarm');
    const button = byId(group, 'sp10-button');
    const employee = byId(group, 'sp10-employee');
    const arm = byId(group, 'sp10-arm');
    const face = byId(group, 'sp10-nose');
    const walk = byId(group, 'sp10-walk');
    const step2 = byId(group, 'sp10-step2');
    const step3 = byId(group, 'sp10-step3');
    const step4 = byId(group, 'sp10-step4');
    const status = byId(group, 'sp10-status');

    return (progress) => {
      const press = ease(progress, .12, .24);
      const turn = ease(progress, .14, .34);
      const close = ease(progress, .28, .57);
      const open = ease(progress, .64, .81);
      const exit = ease(progress, .78, .95);
      const gap = (1 - close + open) * 197;
      transform(left, `translate(${-gap} 0)`);
      transform(right, `translate(${gap} 0)`);
      opacity(lobby, progress >= .61 ? 1 : 0);
      opacity(spill, open * .65);
      button.setAttribute('fill', press > .6 ? '#397457' : '#172427');
      transform(employee, `translate(${lerp(454, 297, exit)} ${lerp(299, 238, exit)}) scale(${lerp(1, .5, exit)})`);
      opacity(employee, 1 - ease(progress, .92, .99));
      opacity(face, 1 - turn);
      arm.setAttribute('d', `M26-59Q${lerp(33, 76, press * (1 - open))}-${lerp(51, 104, press * (1 - open))} ${lerp(38, 135, press * (1 - open))}-${lerp(25, 127, press * (1 - open))}`);
      opacity(walk, open * (1 - exit));
      level.textContent = progress >= .61 ? '12F' : '— —';
      alarm.textContent = progress >= .92 ? '载荷 0.0 kg' : '+68kg 超载请最靠门人员退梯';
      alarm.setAttribute('fill', progress >= .92 ? '#a6d4b7' : '#ff9f85');
      opacity(step2, .23 + .77 * press);
      opacity(step3, .23 + .77 * open);
      opacity(step4, .23 + .77 * ease(progress, .92, 1));
      status.textContent = progress >= .92 ? 'LF-03  亮层合规退梯'
        : progress >= .75 ? '12F 亮层已开 · 退梯'
          : progress >= .25 ? '12F 键亮 · 背对轿门等候' : '轿门外无楼层标号';
    };
  }

  function mountWashroom(group) {
    const stalls = [1, 2, 3, 4, 5].map((number) => {
      const x = 49 + (number - 1) * 64;
      return `<g transform="translate(${x} 91)"><rect width="64" height="99" fill="#102a31"/><path d="M0 0H64V99H46M24 99H0Z" fill="none" stroke="#86b3ae" stroke-width="1.6"/>
        <path d="M23 98v-22m0 0a22 22 0 0 1 22 22" fill="none" stroke="#517e7d"/>
        <path d="M24 31h16v18q0 8-8 8t-8-8Zm-3-6h22v7H21Z" fill="none" stroke="#7ba39f" stroke-width=".9"/>
        <text x="32" y="16" fill="#b9d3cd" font-family="${mono}" font-size="10" text-anchor="middle">0${number}</text></g>`;
    }).join('');
    group.innerHTML = `
      <defs>
        <pattern id="sp11-grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#6b999a" stroke-width=".65" stroke-opacity=".3"/></pattern>
        <pattern id="sp11-wall-grain" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-2 7 7-2M2 9 9 2" stroke="#79a19d" stroke-width=".8" stroke-opacity=".6"/></pattern>
        <linearGradient id="sp11-fade" x2="0" y2="1"><stop stop-color="#0c1f24" stop-opacity=".46"/><stop offset="1" stop-color="#0b181e" stop-opacity=".81"/></linearGradient>
        <clipPath id="sp11-secret-clip"><rect id="sp11-reveal" x="367" y="80" width="0" height="115"/></clipPath>
      </defs>
      <rect width="760" height="382" fill="#0c2228"/>
      <rect x="16" y="53" width="523" height="301" fill="url(#sp11-grid)" stroke="#4b7579"/>
      <rect x="539" width="221" height="382" fill="#102027"/>
      ${photo('washroom-after.webp', 539, 0, 221, 382)}
      <rect x="539" width="221" height="382" fill="url(#sp11-fade)"/>
      <path d="M539 0V382" stroke="#759e9b" opacity=".6"/>
      <text x="24" y="31" fill="#aad1c7" font-family="${mono}" font-size="12" letter-spacing="1.5">标准办公层 · 卫生间竣工平面</text>
      <text x="517" y="31" text-anchor="end" fill="#aac5c0" font-family="${mono}" font-size="11">在册隔间 05</text>
      <rect x="46" y="90" width="323" height="176" fill="#1e3940" fill-opacity=".51"/>
      <path d="M46 90H369V266H132M92 266H46V90" fill="none" stroke="#7ca5a0" stroke-width="2"/>
      ${stalls}
      <path d="M47 193H369M47 275H92M132 275H369" stroke="#79a6a1" stroke-opacity=".5" stroke-width=".7"/>
      <path d="M47 90H369M47 266H89M134 266H369" stroke="url(#sp11-wall-grain)" stroke-width="7"/>
      <g clip-path="url(#sp11-secret-clip)">
        <path d="M365 90H449V190H421M395 190H365Z" fill="#15292b" stroke="#d39579" stroke-width="1.8"/>
        <path d="M395 190v-25m0 0a25 25 0 0 1 25 25" fill="none" stroke="#c79075"/>
        <path d="M366 87H449V198" stroke="url(#sp11-wall-grain)" fill="none" stroke-width="8"/>
        <path d="M395 166h25" stroke="#dca08a" stroke-dasharray="3 4"/>
        <text x="406" y="119" fill="#f1b49b" font-family="${mono}" font-size="10" text-anchor="middle">第六隔间</text>
        <text x="406" y="138" fill="#dca893" font-family="${mono}" font-size="10" text-anchor="middle">门牌空白</text>
      </g>
      <rect id="sp11-bearing-wall" x="365" y="90" width="8" height="176" fill="url(#sp11-wall-grain)" stroke="#7ba0a0" stroke-width=".8"/>
      <text id="sp11-original" x="397" y="230" fill="#93b7b0" font-family="${mono}" font-size="10">原承重墙</text>
      <path d="M92 266v-40a40 40 0 0 1 40 40" fill="none" stroke="#648d87" stroke-width="1"/>
      <path id="sp11-outdoor" d="M92 265h40" stroke="#a6c3b4" stroke-width="2.4"/>
      <path d="M56 294H469M56 335H469" stroke="#94b8af" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M92 279H132" stroke="#f1b99a" stroke-width="1.4" stroke-dasharray="3 3"/>
      <path d="M132 279H159" stroke="#a0b4a8" stroke-width="1"/>
      <text x="162" y="282" fill="#d8c3a9" font-family="${mono}" font-size="10">卫生间外门门槛</text>
      <text x="295" y="239" fill="#86aba3" font-family="${mono}" font-size="11">门内 · 洗手区</text>
      <text x="295" y="319" fill="#a6c6bc" font-family="${mono}" font-size="11">门外 · 办公走廊</text>
      <path id="sp11-route" d="M330 146L330 225 112 225 112 312" stroke="#d7d3a1" stroke-width="1.8" fill="none" stroke-dasharray="5 4" opacity="0"/>
      <g id="sp11-cursor" transform="translate(330 146)" font-family="${mono}">
        <circle id="sp11-pin" r="9" fill="#8f4137" stroke="#f5a994" stroke-width="1.5"/>
        <circle r="2.5" fill="#e4d9b3"/>
      </g>
      <g transform="translate(555 43)">
        <rect width="188" height="296" rx="12" fill="#111b1f" stroke="#60797b" stroke-width="1.5"/>
        <path d="M9 48H179M9 220H179" stroke="#4c6263"/>
        <path d="M72 11h43" stroke="#818f83" stroke-width="3" stroke-linecap="round"/>
        <circle cx="24" cy="33" r="10" fill="#914b47"/>
        <text x="24" y="38" fill="#ffdac9" font-weight="750" font-size="14" text-anchor="middle">!</text>
        <text x="41" y="38" fill="#e0cfc1" font-size="12">红色确认消息</text>
        <text x="16" y="79" fill="#a2b9ad" font-size="11">发件人　合规中心</text>
        <text x="16" y="102" fill="#e1e4ce" font-size="13">请回复已收到。</text>
        <text id="sp11-time" x="16" y="142" fill="#e3a58d" font-family="${mono}" font-size="24">03:00</text>
        <text x="16" y="163" fill="#96aaa3" font-size="10">消息确认剩余时间</text>
        <text id="sp11-where" x="16" y="194" fill="#cdbba8" font-size="11">当前位置　隔间内</text>
        <rect id="sp11-send" x="16" y="237" width="156" height="38" rx="4" fill="#4e2e31" stroke="#946459"/>
        <g id="sp11-lock" transform="translate(32 254)" fill="none" stroke="#f3a58c" stroke-width="1.6">
          <rect x="-4" y="-2" width="8" height="8" rx="1"/>
          <path d="M-2.8-2v-3a2.8 2.8 0 0 1 5.6 0v3"/>
        </g>
        <text id="sp11-send-text" x="94" y="261" fill="#ecc1ac" text-anchor="middle" font-size="12">发送已收到</text>
      </g>
      <text id="sp11-log" x="24" y="373" fill="#b0cbc1" font-family="${mono}" font-size="12">WR-01 / WR-02  卫生间位置核验</text>`;

    const wall = byId(group, 'sp11-bearing-wall');
    const reveal = byId(group, 'sp11-reveal');
    const original = byId(group, 'sp11-original');
    const route = byId(group, 'sp11-route');
    const cursor = byId(group, 'sp11-cursor');
    const pin = byId(group, 'sp11-pin');
    const door = byId(group, 'sp11-outdoor');
    const timer = byId(group, 'sp11-time');
    const where = byId(group, 'sp11-where');
    const send = byId(group, 'sp11-send');
    const sendText = byId(group, 'sp11-send-text');
    const lock = byId(group, 'sp11-lock');
    const log = byId(group, 'sp11-log');
    return (progress) => {
      const room = ease(progress, .04, .34);
      const journey = range(progress, .32, .86);
      const firstTurn = 79 / 384;
      const secondTurn = 297 / 384;
      const x = journey <= firstTurn ? 330 : lerp(330, 112, range(journey, firstTurn, secondTurn));
      const y = journey <= secondTurn ? lerp(146, 225, range(journey, 0, firstTurn)) : lerp(225, 312, range(journey, secondTurn, 1));
      const outdoors = y >= 279;
      const sent = progress >= .89;
      const remaining = 180 - Math.floor(range(progress, .18, .89) * 178);
      const opening = ease(progress, .7, .78);
      reveal.setAttribute('width', Math.round(room * 87));
      transform(wall, `translate(${room * 77} 0) scale(1 ${lerp(1, .61, room)})`);
      wall.setAttribute('y', 90 / lerp(1, .61, room));
      opacity(original, 1 - room * .6);
      opacity(route, ease(progress, .28, .39) * .58);
      transform(cursor, `translate(${x} ${y})`);
      transform(door, `rotate(${-86 * opening} 92 265)`);
      pin.setAttribute('fill', outdoors ? '#497e69' : '#8f4137');
      opacity(lock, outdoors ? 0 : 1);
      send.setAttribute('fill', outdoors ? '#315849' : '#4e2e31');
      send.setAttribute('stroke', outdoors ? '#78a894' : '#946459');
      sendText.setAttribute('fill', outdoors ? '#d5e4cb' : '#ecc1ac');
      sendText.textContent = sent ? '已收到 · 已发送' : '发送已收到';
      timer.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
      where.textContent = outdoors ? '当前位置　卫生间外' : journey > firstTurn ? '当前位置　卫生间内' : '当前位置　隔间内';
      log.textContent = sent ? 'WR-02  门外确认已送达 · 位置校验通过' : 'WR-01 / WR-02  卫生间位置核验';
    };
  }

  function mountServer(group) {
    const serration = Array.from({ length: 55 }, (_, index) => `L${326 - index * 6} ${index % 2 === 0 ? 134 : 128}`).join('');
    const badge = (number, id, label, x, angle) => `
      <g id="sp12-badge${number}" transform="translate(${x} 263) rotate(${angle})" opacity="0">
        <path d="M17 12C-16-13 16-31 33-12L43 3" fill="none" stroke="${number === 1 ? '#638997' : '#72928d'}" stroke-width="4"/>
        <rect x="3" y="5" width="111" height="67" rx="4" fill="#101614" opacity=".42"/>
        <rect width="111" height="67" rx="3" fill="#ced9d3" stroke="#8caba5"/>
        <path d="M1 7H110V19H1Z" fill="#3c6269"/>
        <path d="M43 4H68" stroke="#78988c" stroke-width="2" stroke-linecap="round"/>
        <rect x="8" y="25" width="25" height="26" fill="#91a7a0"/>
        <path d="M10 49q1-12 11-12t11 12m-17-15a5.5 5.5 0 1 1 11 0 5.5 5.5 0 0 1-11 0" fill="#5b7872"/>
        <text x="40" y="39" fill="#3e5b58" font-size="10" font-family="${mono}">${label}</text>
        <text x="40" y="53" fill="#315451" font-size="11" font-weight="730" font-family="${mono}">${id}</text>
        <path d="M8 58H99" stroke="#597b78" stroke-opacity=".7"/>
      </g>`;
    group.innerHTML = `
      <defs>
        <clipPath id="sp12-gate"><rect x="64" y="68" width="284" height="267"/></clipPath>
        <linearGradient id="sp12-wall" x2="0" y2="1"><stop stop-color="#293a41"/><stop offset="1" stop-color="#131e26"/></linearGradient>
        <linearGradient id="sp12-door-metal"><stop stop-color="#19292e"/><stop offset=".48" stop-color="#46595b"/><stop offset="1" stop-color="#22353b"/></linearGradient>
        <linearGradient id="sp12-glass" x2="1" y2="0"><stop stop-color="#163038" stop-opacity=".63"/><stop offset=".36" stop-color="#8fbcbd" stop-opacity=".16"/><stop offset="1" stop-color="#122a30" stop-opacity=".43"/></linearGradient>
        <clipPath id="sp12-view"><rect x="126" y="99" width="136" height="160" rx="2"/></clipPath>
        <pattern id="sp12-graph" width="34" height="13" patternUnits="userSpaceOnUse"><path d="M34 0H0V13" fill="none" stroke="#7ca497" stroke-opacity=".32" stroke-width=".65"/></pattern>
      </defs>
      <rect width="760" height="382" fill="url(#sp12-wall)"/>
      <path d="M0 357H397L352 332H49Z" fill="#303e3d"/>
      <path d="M49 335 12 382M343 335 393 382M75 353H332" fill="none" stroke="#58716c" opacity=".43"/>
      <path d="M47 335V58H362V335Z" fill="#111d24" stroke="#495b5a" stroke-width="5"/>
      <g clip-path="url(#sp12-gate)">
        ${photo('server-after.webp', 64, 68, 284, 267, 'opacity=".78"')}
        <rect x="64" y="68" width="284" height="267" fill="#101b21" fill-opacity=".34"/>
        <g id="sp12-door" transform="translate(-266 0)">
          <rect x="64" y="68" width="284" height="267" fill="url(#sp12-door-metal)" stroke="#879890" stroke-width="2"/>
          <path d="M74 78H338V324H74Z" fill="none" stroke="#819491" stroke-opacity=".35"/>
          <rect x="122" y="95" width="144" height="168" rx="4" fill="#10232a" stroke="#82958f" stroke-width="3"/>
          <g clip-path="url(#sp12-view)">
            ${photo('server-after.webp', 126, 99, 136, 160, 'opacity=".64"')}
            <rect x="126" y="99" width="136" height="160" fill="url(#sp12-glass)"/>
            <path d="M120 212 247 94h16L127 229ZM126 244 264 115v7L126 250Z" fill="#b2d1c4" opacity=".11"/>
          </g>
          <path d="M255 271H327V291H255Z" fill="#23343b" stroke="#80918b"/>
          <path d="M266 278H316V285H266Z" fill="#788b83"/>
          <path d="M331 86V320" stroke="#81928c" stroke-opacity=".47" stroke-width="1.4"/>
          <text x="196" y="306" fill="#a3b9ac" font-size="10" text-anchor="middle" letter-spacing="4">气密门</text>
        </g>
      </g>
      <path d="M61 335V64H353V335" stroke="#637874" stroke-width="4" fill="none"/>
      <rect x="349" y="172" width="21" height="31" rx="2" fill="#142326" stroke="#6a827b"/>
      <rect id="sp12-bolt" x="353" y="182" width="12" height="10" rx="1" fill="#51625d" stroke="#84968b" transform="translate(0 0)"/>
      <rect x="355" y="99" width="15" height="45" rx="2" fill="#202d2e" stroke="#647771"/>
      <circle id="sp12-lamp" cx="362.5" cy="111" r="3.4" fill="#b89761"/>
      <text x="24" y="33" fill="#bad2c9" font-size="12" font-family="${mono}" letter-spacing="1.5">B2 · 核心机房外门</text>
      <text id="sp12-lock-local" x="24" y="366" fill="#b5c6bb" font-size="12" font-family="${mono}">01:12   双人同步离场</text>
      <g transform="translate(394 19)">
        <rect width="345" height="188" rx="4" fill="#0c2127" stroke="#769089"/>
        <path d="M12 37H333M12 96H333" stroke="#557870"/>
        <text x="15" y="26" fill="#9bbeb5" font-size="11" font-family="${mono}" letter-spacing="1.4">门外终端 · 离场核验</text>
        <text x="16" y="58" fill="#8cae9f" font-size="11">刷卡离场</text>
        <text x="190" y="58" fill="#8cae9f" font-size="11">室内滞留</text>
        <text id="sp12-exit" x="16" y="84" fill="#b9dcca" font-size="23" font-family="${mono}">0 人</text>
        <text id="sp12-count" x="190" y="84" fill="#dec794" font-size="23" font-family="${mono}">02 人</text>
        <text x="16" y="115" fill="#9bbeb5" font-size="10" font-family="${mono}">门磁状态</text>
        <text id="sp12-state" x="325" y="115" text-anchor="end" fill="#dec794" font-size="10" font-family="${mono}">待落锁</text>
        <rect x="16" y="122" width="311" height="49" fill="url(#sp12-graph)" stroke="#557870" stroke-opacity=".62"/>
        <path d="M18 154H324" stroke="#5b897c" stroke-width="1"/>
        <path id="sp12-pulse" d="M18 154H231l3-3 2-16 2 18 2-5 4 6H324" fill="none" stroke="#a2d7bc" stroke-width="2" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <path id="sp12-pulse-mark" d="M236 127V168" stroke="#eac587" stroke-width=".9" stroke-dasharray="3 3" opacity="0"/>
      </g>
      <g transform="translate(400 218) rotate(-1.8)">
        <path d="M2 3H334V136H2Z" fill="#0c1416" fill-opacity=".47"/>
        <path d="M0 0H331V128${serration}H0Z" fill="#c5c9b2" stroke="#8d9c86"/>
        <path d="M10 37H322M12 111H319" stroke="#788b7b" stroke-dasharray="3 2"/>
        <path d="M309 12H322V25H309Z" fill="none" stroke="#6d8377"/>
        <text x="12" y="25" fill="#3d5c51" font-weight="730" font-size="15">双人交接凭条</text>
        <text x="320" y="25" fill="#3d5c51" text-anchor="end" font-family="${mono}" font-size="10">B2  /  01:12</text>
        <text id="sp12-signatures" x="12" y="123" fill="#3d5c51" font-family="${mono}" font-size="10">离场工号：——</text>
      </g>
      ${badge(1, 'B2-014', '同行甲', 425, -5)}
      ${badge(2, 'B2-027', '同行乙', 566, 4)}`;

    const door = byId(group, 'sp12-door');
    const bolt = byId(group, 'sp12-bolt');
    const lamp = byId(group, 'sp12-lamp');
    const local = byId(group, 'sp12-lock-local');
    const departed = byId(group, 'sp12-exit');
    const count = byId(group, 'sp12-count');
    const state = byId(group, 'sp12-state');
    const pulse = byId(group, 'sp12-pulse');
    const mark = byId(group, 'sp12-pulse-mark');
    const signatures = byId(group, 'sp12-signatures');
    const badge1 = byId(group, 'sp12-badge1');
    const badge2 = byId(group, 'sp12-badge2');
    return (progress) => {
      const close = ease(progress, .13, .59);
      const locked = progress >= .64;
      const spike = ease(progress, .72, .9);
      transform(door, `translate(${lerp(-266, 0, close)} 0)`);
      transform(bolt, `translate(${-13 * ease(progress, .57, .64)} 0)`);
      lamp.setAttribute('fill', locked ? '#8fc7a9' : '#b89761');
      state.textContent = locked ? '闭锁' : '待落锁';
      state.setAttribute('fill', locked ? '#a2d7bc' : '#dec794');
      departed.textContent = `${progress >= .27 ? 2 : progress >= .2 ? 1 : 0} 人`;
      count.textContent = progress >= .36 ? '01 人' : '02 人';
      pulse.setAttribute('stroke-dashoffset', 1 - (.65 * ease(progress, .32, .7) + .35 * spike));
      opacity(mark, ease(progress, .78, .82) * .74);
      opacity(badge1, ease(progress, .14, .26));
      opacity(badge2, ease(progress, .21, .33));
      signatures.textContent = progress >= .27 ? '离场工号：B2-014 / B2-027' : progress >= .2 ? '离场工号：B2-014' : '离场工号：——';
      local.textContent = locked ? '外门闭锁 · 离场并上报' : '01:12   双人同步离场';
    };
  }

  const thresholdCaptions = [
    '轿门敞开，监控固定在轿厢内。',
    '跨出门槛后未提交豁免，走廊照明短暂抖动。',
    '照明熄灭，宋巡失联。工牌沿地砖滑回轿厢。'
  ];

  Object.assign(window.CMClips ||= {}, {
    'SP-07': {
      title: '无豁免返层失联记录／核销成于门槛外',
      code: 'H06／H07 · R-03 复古茶歇厅',
      description: '轿厢内的固定机位记录两种返层结果。跨出轿门后出现三秒裁定窗。',
      action: '回放返层分支',
      captions: thresholdCaptions,
      duration: 2250,
      compactViewport: '130 8 500 367',
      options: [
        {
          value: 'H06', label: '无豁免',
          description: '未提交豁免。走廊照明出现短促抖动，只有宋巡的工牌沿地砖滑回轿厢。',
          action: '回放无豁免返层', captions: thresholdCaptions
        },
        {
          value: 'H07', label: '提交豁免',
          description: '跨出轿门后提交官方豁免。核销章压在门槛分界线上，走廊恢复平稳常亮。',
          action: '回放官方豁免核销',
          captions: ['轿门敞开，监控固定在轿厢内。', '跨出门槛后提交官方豁免，金色核销章落下。', '门槛处显示核销成功，走廊照明恢复常亮。']
        }
      ],
      mount: mountThreshold
    },
    'SP-08': {
      title: '第三声轨步频重合',
      code: 'H09 · B-07 联通管廊',
      description: '前两条现行声轨淡出，未知声源与巡检员甲十分钟前的左鞋跟波形叠合。',
      action: '比对三轨声纹',
      captions: ['执法仪记录巡检员甲、巡检员乙和未知声源。', '剥离两条现行声轨，将第三声轨平移至十分钟前的样本。', '步频与左鞋跟拖擦完全重合，声源停在执法仪正后方 0.5 米。'],
      duration: 2400,
      mount: mountTracks
    },
    'SP-09': {
      title: '档案层两小时与主楼三日',
      code: 'H11 · A-04 档案迷宫',
      description: '档案层时钟定格在 09:17，主楼 EHR 日历翻过三天，纸质假单折缝一侧逐渐泛黄。',
      action: '核对档案层与主楼考勤',
      captions: ['档案层挂钟定格于 09:17，抽屉滑出两毫米。', '主楼 EHR 日历连续翻过三天，纸质假单沿折缝泛黄。', '假期提前三天获批，剩余天数以年假足额抵扣，考勤保留在册。'],
      duration: 2450,
      mount: mountArchives
    },
    'SP-10': {
      title: '亮层合规退梯',
      code: 'LF-03 · B 组二号客梯',
      description: '无标号暗层开门时出现 +68kg 超载。先选亮灯层 12F 并背对轿门，抵达合法站台后最靠门者退梯。',
      action: '回放并发告警退梯',
      captions: ['轿门向无标号暗层敞开，出现 +68kg 超载提示。', '按下 12F 楼层键并背对轿门，轿门在告警中闭合。', '抵达 12F，最靠门的员工越过门槛，载荷归零。'],
      duration: 2450,
      mount: mountLift
    },
    'SP-11': {
      title: '第六门夹层与红叹号冲突',
      code: 'WR-01／WR-02 · 标准办公层卫生间',
      description: '平面图的承重墙退开，露出无号隔间。红色确认消息须等走出卫生间大门后才能回复。',
      action: '回放门外确认',
      captions: ['竣工图原承重墙退开，最里侧显出无门牌的第六隔间。', '离开隔间后仍在卫生间内，确认键保持锁定。', '越过卫生间外门门槛，发送键解锁，在三分钟内只回复「已收到」。'],
      duration: 2450,
      mount: mountWashroom
    },
    'SP-12': {
      title: '第三个刷卡信号',
      code: 'SV-06 · B2 核心机房',
      description: '两人同步刷卡离场，终端仍显示室内滞留一人。外门锁闭后，门磁记录多出一次短促波动。',
      action: '核验双人离场与门磁记录',
      captions: ['两名同行者并肩刷卡，双人凭条写入两枚工号。', '屏幕显示刷卡离场两人、室内滞留一人，气密门合拢落锁。', '离场并上报。闭锁状态下的门磁曲线出现尖峰，凭条依旧只有两枚工号。'],
      duration: 2300,
      mount: mountServer
    }
  });
})();

(() => {
  const full = (g, tag) => g.querySelector(`[data-shot="${tag}"]`);
  const parts = (g, tag) => Array.from(g.querySelectorAll(`[data-shot="${tag}"]`));
  const attr = (node, key, value) => node.setAttribute(key, String(value));
  const opacity = (node, value) => attr(node, 'opacity', value);
  const range = (p, from, to) => Math.max(0, Math.min(1, (p - from) / (to - from)));
  const smooth = (p) => p * p * (3 - 2 * p);
  const ease = (p, from, to) => smooth(range(p, from, to));
  const translate = (node, x, y) => attr(node, 'transform', `translate(${x} ${y})`);
  const assets = new URL('../../assets/', document.currentScript.src).href;
  const photo = (file, x, y, width, height) => `<image href="${assets}${file}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`;
  const mono = 'Consolas, monospace';
  let count = 0;

  function mountMealWindow(g, text) {
    const id = `meal-window-${++count}`;
    const name = Array.from(text || '未登记菜品').slice(0, 12);
    const teeth = 'M411 314l10-2 8 3 10-4 9 3 11-2 9 2 12-4 12 3 10-2 12 4 11-5 13 3 10-4 12 4 12-2 12 3 11-4 13 3 10-4 11 4';
    g.innerHTML = `
      <defs>
        <radialGradient id="${id}-night" cx="69%" cy="53%" r="72%"><stop stop-color="#050908" stop-opacity="0"/><stop offset="1" stop-color="#010504" stop-opacity=".87"/></radialGradient>
        <linearGradient id="${id}-paper" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#c0bba2"/><stop offset=".64" stop-color="#a29e85"/><stop offset="1" stop-color="#6b7160"/></linearGradient>
        <linearGradient id="${id}-slit" x2="0" y2="1"><stop stop-color="#080f0d"/><stop offset=".75" stop-color="#0b1a15"/><stop offset="1" stop-color="#4d6658"/></linearGradient>
        <pattern id="${id}-thermal" width="8" height="5" patternUnits="userSpaceOnUse"><path d="M0 1h8M2 3h4" stroke="#363b31" stroke-width=".5" opacity=".18"/></pattern>
        <clipPath id="${id}-opening"><path d="M314 179L760 174V237L314 226Z"/></clipPath>
        <filter id="${id}-blur"><feGaussianBlur stdDeviation="4.4"/></filter>
      </defs>
      <rect width="760" height="382" fill="#060d0b"/>
      ${photo('canteen-after.webp', 0, 0, 760, 382)}
      <image data-shot="photo" href="${assets}incident-shutter.webp" width="760" height="382" preserveAspectRatio="xMidYMid slice"/>
      <rect width="760" height="382" fill="url(#${id}-night)"/>
      <g data-shot="push">
        <g clip-path="url(#${id}-opening)">
          <path data-shot="slit-shade" d="M310 171Q560 149 760 154V244l-460-4Z" fill="url(#${id}-slit)"/>
          <use href="#${id}-frame-source" opacity=".55"/>
          <g data-shot="clip-hit" fill="none" stroke="#a8b8ad" stroke-width="1" opacity="0">
            <path d="M436 181v12l-3 4h7l-4-4m-1 4v3h3v-3"/>
            <path d="M472 180v12l-3 4h7l-4-4m-1 4v3h3v-3"/>
          </g>
          <g data-shot="shutter">
            <path d="M309 167H760V220L309 226Z" fill="#18221f"/>
            <use href="#${id}-frame-source"/>
          </g>
          <path data-shot="slit-left" d="M312 207L523 210 518 219 524 232 312 228Z" fill="#050a08"/>
          <path data-shot="slit-right" d="M522 210L760 216V244L524 232 518 219Z" fill="#050a08"/>
          <text data-shot="spoken" x="515" y="220" fill="#dce4ce" opacity="0" text-anchor="middle" font-size="${name.length > 8 ? 13 : 17}" font-weight="620" letter-spacing="1.45"></text>
        </g>
        <ellipse cx="521" cy="341" rx="152" ry="30" fill="#090f0d" opacity=".76" filter="url(#${id}-blur)"/>
        <g data-shot="upper">
          <path d="${teeth}L620 256 456 252Z" fill="#09100c" transform="translate(3 5)" opacity=".75" filter="url(#${id}-blur)"/>
          <path d="${teeth}L620 256 456 252Z" fill="url(#${id}-paper)" stroke="#a7a793" stroke-width=".7"/>
          <path d="${teeth}L620 256 456 252Z" fill="url(#${id}-thermal)"/>
          <text x="458" y="273" font-size="11" fill="#31362b">夜宵出餐联</text>
          <path d="M446 281L604 283" stroke="#555649" opacity=".69" stroke-width=".6" stroke-dasharray="4 2"/>
          <text x="442" y="305" font-family="${mono}" font-size="22" font-weight="700" fill="#262a23">B</text>
          <text x="491" y="303" font-size="10" fill="#393b2e">出餐口</text>
          <path d="M533 303l46 1" stroke="#484a3d" stroke-width=".8"/>
        </g>
        <g data-shot="lower">
          <path d="${teeth}L579 369 386 362Z" fill="#060d0a" transform="translate(3 5)" opacity=".82" filter="url(#${id}-blur)"/>
          <path d="${teeth}L579 369 386 362Z" fill="url(#${id}-paper)" stroke="#b8b39a" stroke-width=".9"/>
          <path d="${teeth}L579 369 386 362Z" fill="url(#${id}-thermal)"/>
          <text x="424" y="344" font-family="${mono}" font-size="24" font-weight="700" fill="#262a23">1</text>
          <path d="M413 348L591 353" stroke="#585647" stroke-width=".7" opacity=".71" stroke-dasharray="4 3"/>
          <text data-shot="named" x="452" y="344" font-size="${name.length > 9 ? 11 : 16}" font-weight="750" fill="#2b1b18"></text>
        </g>
      </g>
      <defs><image id="${id}-frame-source" href="${assets}incident-shutter.webp" width="760" height="382" preserveAspectRatio="xMidYMid slice"/></defs>`;

    const shot = name => full(g, name);
    const source = g.querySelector(`#${id}-frame-source`);
    shot('photo').addEventListener('error', event => {
      event.currentTarget.remove();
      source.remove();
    }, {once: true});
    const push = shot('push');
    const shutter = shot('shutter');
    const slitShade = shot('slit-shade');
    const clipHit = shot('clip-hit');
    const left = shot('slit-left');
    const right = shot('slit-right');
    const top = shot('upper');
    const bottom = shot('lower');
    const spoken = shot('spoken');
    const named = shot('named');
    const reveal = (node, time, start, end) => {
      const value = name.slice(0, Math.ceil(name.length * range(time, start, end))).join('');
      if (node.textContent !== value) node.textContent = value;
    };

    return p => {
      const t = 4600 * p;
      const feed = ease(t, 490, 1330);
      const paperSplit = ease(t, 1640, 2050);
      const slitOpen = ease(t, 2180, 3000);
      const slitSplit = ease(t, 3170, 3620);
      const creep = .045 * ease(t, 2200, 3830);
      attr(push, 'transform', `translate(${-527 * creep} ${-218 * creep}) scale(${1 + creep})`);
      translate(shutter, 0, 42 - 99 * slitOpen);
      opacity(slitShade, .79 - .54 * slitOpen);
      translate(left, -215 * slitSplit, 0);
      translate(right, 244 * slitSplit, 0);
      attr(top, 'transform', `translate(${-29 * paperSplit} ${58 * (1 - feed) - 8 * paperSplit}) rotate(${-2 * paperSplit} 495 314)`);
      attr(bottom, 'transform', `translate(${28 * paperSplit} ${58 * (1 - feed) + 4 * paperSplit}) rotate(${2.4 * paperSplit} 506 310)`);
      opacity(top, feed);
      opacity(bottom, feed);
      opacity(clipHit, .69 * ease(t, 2910, 2980) * (1 - ease(t, 3070, 3230)));
      translate(clipHit, 2 * Math.sin(t * .039) * (1 - ease(t, 3000, 3250)), 0);
      reveal(named, t, 1120, 1570);
      reveal(spoken, t, 3310, 4100);
      opacity(spoken, .91 * ease(t, 3280, 3610));
    };
  }

  const clips = {
    'SP-01': {
      title: '在册生效',
      code: 'P02',
      description: 'A-17 工位完成预配后，首页考勤终端签发蓝色 P0 实体工牌。',
      action: '提交姓名并查看考勤终端',
      captions: ['终端依次打印工位预配、入楼与离楼检索结果。', '打印结束后黑屏 0.4 秒，摄像头扫描线随即亮起。', '蓝色 P0 工牌刻录姓名和工号 000000，签退栏保持空白。'],
      duration: 2300,
      frames: [.24, .7, 1],
      input: { label: '工牌姓名', defaultValue: '本人', maxLength: 16 },
      mount(g, { text } = {}) {
        const id = `s1-${++count}`;
        const name = Array.from(String(text || '本人').trim() || '本人').slice(0, 16);
        const logRows = ['> A-17 工位预配完成', '> 入楼已记', '> 离楼未检索', '> 已录入实体工牌签发队列'];
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-bezel" x2=".84" y2="1"><stop stop-color="#505653"/><stop offset=".12" stop-color="#252c2b"/><stop offset=".47" stop-color="#111716"/><stop offset=".81" stop-color="#242b2a"/><stop offset="1" stop-color="#0c1112"/></linearGradient>
            <linearGradient id="${id}-glass" x1=".22" y1="0" x2=".91" y2=".92"><stop stop-color="#b1c5bd" stop-opacity=".26"/><stop offset=".33" stop-color="#e4f0de" stop-opacity=".02"/><stop offset=".74" stop-color="#080d10" stop-opacity=".09"/><stop offset="1" stop-color="#a4aaa3" stop-opacity=".19"/></linearGradient>
            <linearGradient id="${id}-laminate" x1="0" y1=".1" x2=".2" y2="1"><stop stop-color="#f1ffff" stop-opacity=".35"/><stop offset=".16" stop-color="#d5e7ec" stop-opacity=".09"/><stop offset=".4" stop-color="#8faed0" stop-opacity="0"/><stop offset=".79" stop-color="#112336" stop-opacity=".21"/><stop offset="1" stop-color="#a3cdd8" stop-opacity=".25"/></linearGradient>
            <radialGradient id="${id}-screen" cx="42%" cy="29%" r="82%"><stop stop-color="#214238"/><stop offset=".68" stop-color="#122a22"/><stop offset="1" stop-color="#050c0c"/></radialGradient>
            <filter id="${id}-defocus"><feGaussianBlur stdDeviation="5"/></filter>
            <filter id="${id}-badge-contact" x="-25%" y="-60%" width="150%" height="225%"><feGaussianBlur stdDeviation="6"/></filter>
            <linearGradient id="${id}-blue" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#2a6298"/><stop offset=".52" stop-color="#153f70"/><stop offset="1" stop-color="#101f40"/></linearGradient>
            <linearGradient id="${id}-scan" y2="1" x2="0"><stop stop-color="#c7e9f4" stop-opacity="0"/><stop offset="1" stop-color="#c7e9f4" stop-opacity=".35"/></linearGradient>
            <pattern id="${id}-grid" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 .5H5" stroke="#96e7bb" stroke-opacity=".10"/></pattern>
            <clipPath id="${id}-write"><rect data-shot="write" x="346" y="139" width="0" height="115"/></clipPath>
          </defs>
          <rect width="760" height="382" fill="#060a09"/>
          <g opacity=".61" filter="url(#${id}-defocus)">${photo('desk-late.webp', -12, -9, 784, 408)}</g>
          <rect x="19" y="18" width="722" height="355" rx="13" fill="#000" opacity=".78" filter="url(#${id}-badge-contact)"/>
          <rect x="19" y="14" width="722" height="354" rx="12" fill="url(#${id}-bezel)" stroke="#5a615c" stroke-opacity=".69"/>
          <path d="M31 366h698M31 17h698" stroke="#79837c" stroke-opacity=".45"/>
          <rect x="29" y="24" width="702" height="333" rx="7" fill="#060909" stroke="#030505" stroke-width="2"/>
          <path d="M36 352H724" stroke="#747f72" stroke-opacity=".32"/>
          <circle cx="380" cy="20" r="3.8" fill="#080d0f" stroke="#58675f" stroke-width=".65"/>
          <circle cx="379" cy="19" r=".85" fill="#99b7b4"/>
          <g data-shot="terminal" font-family="${mono}">
            <rect x="33" y="29" width="694" height="324" rx="4" fill="url(#${id}-screen)"/>
            <rect x="33" y="29" width="694" height="324" fill="url(#${id}-grid)"/>
            <path d="M58 89H702M58 312H702" stroke="#70bc8a" stroke-opacity=".45"/>
            <text x="59" y="71" font-size="18" fill="#aae7c2">澄明科技 · 首页考勤终端</text>
            <text x="702" y="70" text-anchor="end" font-size="12" fill="#77b096">EHR / A-17</text>
            ${logRows.map((row, index) => `<text data-shot="log" x="59" y="${130 + index * 37}" font-size="19" fill="${index === 2 ? '#afc7ad' : '#a6e8ba'}">${row}</text>`).join('')}
            <rect data-shot="cursor" x="59" y="275" width="10" height="18" fill="#9be0af"/>
            <text x="59" y="335" font-size="12" fill="#83b69d">本地终端 · 通行凭据打印</text>
          </g>
          <g data-shot="etch" opacity="0">
            <rect x="32" y="29" width="696" height="325" fill="#080e15"/>
            <path d="M155 114V65h50m350 0h50v49m0 156v49h-50m-350 0h-50v-49" fill="none" stroke="#b7d6e4" stroke-width="2"/>
            <path d="M376 58h8m-8 267h8m-238-129h8m452 0h8" stroke="#719cad"/>
            <text x="173" y="88" fill="#95b2c8" font-family="${mono}" font-size="11">前置摄像头 · 本地截帧</text>
            <circle cx="586" cy="86" r="4" fill="#bddfea"/>
            <path d="M211 276Q380 299 551 276L551 292Q380 315 211 292Z" fill="#000" opacity=".8" filter="url(#${id}-badge-contact)"/>
            <rect x="209" y="109" width="344" height="182" rx="10" fill="#0b1c2b" stroke="#253c47"/>
            <rect x="208" y="106" width="344" height="182" rx="10" fill="url(#${id}-blue)" stroke="#7eadc8" stroke-opacity=".78"/>
            <rect x="209" y="107" width="342" height="180" rx="9" fill="url(#${id}-laminate)"/>
            <path d="M221 108h318m-321 177h320" stroke="#c0dddf" stroke-opacity=".31"/>
            <path data-shot="glint" d="M218 112Q386 104 542 111" stroke="#e5f6f4" stroke-opacity=".67" fill="none"/>
            <path d="M224 119h311v154H224z" fill="none" stroke="#a9cce5" stroke-opacity=".3"/>
            <rect x="359" y="111" width="42" height="7" rx="3.5" fill="#080e15" stroke="#8fb5d0" stroke-opacity=".55"/>
            <path d="M226 252h103m15-120h189" stroke="#82aecd" stroke-opacity=".48"/>
            <rect x="226" y="135" width="98" height="112" fill="#172b40" stroke="#83a2c0" stroke-opacity=".65"/>
            <g data-shot="portrait" opacity="0">${photo('badge-photo.jpg', 227, 136, 96, 110)}<rect x="227" y="136" width="96" height="110" fill="#41648a" opacity=".24"/></g>
            <text x="226" y="269" fill="#b6d3e7" font-size="11">澄明科技</text>
            <text x="347" y="153" fill="#99bed9" font-size="11">姓名</text>
            <text x="347" y="202" fill="#99bed9" font-size="11">工号</text>
            <text x="347" y="259" fill="#99bed9" font-size="11">签退</text>
            <path d="M385 258h148" stroke="#86b0cf" stroke-opacity=".65"/>
            <text x="531" y="204" text-anchor="end" fill="#d3edf5" font-size="13">P0 见习</text>
            <g clip-path="url(#${id}-write)">
              <text data-shot="name" x="347" y="180" fill="#edf8fd" font-size="${name.length > 13 ? 11 : name.length > 11 ? 13 : name.length > 8 ? 16 : 22}" font-weight="700"></text>
              <text x="346" y="229" fill="#edf8fd" font-size="25" letter-spacing="3" font-family="${mono}">000000</text>
            </g>
            <g data-shot="beam" opacity="0"><rect x="163" y="0" width="434" height="23" fill="url(#${id}-scan)"/><path d="M163 23h434" fill="none" stroke="#d7f1fe" stroke-width="1.5"/></g>
            <text data-shot="issued" x="550" y="307" text-anchor="end" fill="#a9d5dc" font-size="13">在册生效</text>
          </g>
          <path data-shot="reflection" d="M34 30H727V95Q524 51 427 119T34 198Z" fill="url(#${id}-glass)" opacity=".39" pointer-events="none"/>
          <circle data-shot="lens" cx="380" cy="20" r="1.15" fill="#c3ede7" opacity="0"/>`;
        const terminal = full(g, 'terminal');
        const rows = parts(g, 'log');
        const cursor = full(g, 'cursor');
        const etch = full(g, 'etch');
        const write = full(g, 'write');
        const portrait = full(g, 'portrait');
        const beam = full(g, 'beam');
        const issued = full(g, 'issued');
        const glint = full(g, 'glint');
        const reflection = full(g, 'reflection');
        const lens = full(g, 'lens');
        full(g, 'name').textContent = name.join('');
        return (p) => {
          const time = p * 2300;
          const scanning = ease(time, 1360, 1780);
          opacity(terminal, time < 960 ? 1 : 0);
          rows.forEach((row, i) => {
            const length = Math.ceil(logRows[i].length * range(time, 40 + i * 195, 215 + i * 195));
            row.textContent = logRows[i].slice(0, length);
          });
          opacity(cursor, time > 790 && time < 945 ? 1 : 0);
          opacity(etch, ease(time, 1360, 1460));
          opacity(portrait, ease(time, 1460, 1800));
          attr(write, 'width', 188 * ease(time, 1490, 1860));
          translate(beam, 0, 52 + (scanning * 217));
          opacity(beam, ease(time, 1360, 1420) * (1 - ease(time, 1780, 1980)));
          opacity(issued, ease(time, 1880, 2040));
          opacity(glint, .2 + .68 * scanning * (1 - ease(time, 1760, 2080)));
          opacity(reflection, time >= 960 && time < 1360 ? .83 : .32);
          opacity(lens, .9 * ease(time, 1360, 1430));
        };
      }
    },

    'SP-02': {
      title: '门外同等通行权限',
      code: 'P05',
      description: '87F 走廊 C 在清场后发生三次照明断开，门外人员的权限最终与本人一致。',
      action: '回放门内避险监控',
      captions: ['23:47:00，第一处熄灯切面后，门外人影距内侧玻璃门 4.2 米。', '照明第二次恢复时，人影已到 1.8 米，门框始终在原处。', '0.4 米处的工牌紧贴玻璃，卡套折痕与内侧门把手同时下压。'],
      duration: 2450,
      frames: [.14, .46, 1],
      options: [{ value: 'crouch', label: '趴伏视角' }, { value: 'wall', label: '面壁视角' }],
      mount(g, { variant } = {}) {
        const id = `s2-${++count}`;
        g.innerHTML = `
          <defs>
            <clipPath id="${id}-door"><rect x="172" y="30" width="452" height="294" rx="1"/></clipPath>
            <pattern id="${id}-ribs" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M1 0v4" stroke="#c7e5d4" stroke-opacity=".12"/><path d="M3 0v4" stroke="#030f14" stroke-opacity=".32"/></pattern>
            <linearGradient id="${id}-jamb"><stop stop-color="#172322"/><stop offset=".31" stop-color="#586a63"/><stop offset=".49" stop-color="#9ca69b"/><stop offset=".59" stop-color="#263a37"/><stop offset="1" stop-color="#121f1f"/></linearGradient>
            <linearGradient id="${id}-sleeve" x2=".82" y2="1"><stop stop-color="#d2ded0" stop-opacity=".85"/><stop offset=".28" stop-color="#829c91" stop-opacity=".49"/><stop offset=".66" stop-color="#c5d7c7" stop-opacity=".52"/><stop offset="1" stop-color="#516761" stop-opacity=".85"/></linearGradient>
            <radialGradient id="${id}-backlit" cx="52%" cy="47%" r="40%"><stop stop-color="#17312b" stop-opacity=".94"/><stop offset=".58" stop-color="#17312b" stop-opacity=".55"/><stop offset="1" stop-color="#17312b" stop-opacity="0"/></radialGradient>
            <filter id="${id}-close"><feGaussianBlur stdDeviation="6.4"/></filter>
            <linearGradient id="${id}-light" x2="0" y2="1"><stop stop-color="#a7d8bd" stop-opacity=".22"/><stop offset="1" stop-color="#162825" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-metal"><stop stop-color="#54736b"/><stop offset=".5" stop-color="#a4b6a6"/><stop offset="1" stop-color="#486059"/></linearGradient>
            <linearGradient id="${id}-desk" x2="0" y2="1"><stop stop-color="#483c2c"/><stop offset="1" stop-color="#1c1a15"/></linearGradient>
            <filter id="${id}-blur"><feGaussianBlur stdDeviation="2.3"/></filter>
          </defs>
          <rect width="760" height="382" fill="#0a1112"/>
          <g opacity=".45" filter="url(#${id}-close)">${photo('booth-after.webp', -12, -8, 784, 405)}</g>
          <g data-shot="camera">
            <g clip-path="url(#${id}-door)">
              <g filter="url(#${id}-blur)">${photo('corridor.jpg', 166, 23, 464, 308)}</g>
              <rect data-shot="initial" x="172" y="30" width="452" height="294" fill="url(#${id}-backlit)"/>
              <g data-shot="mid" opacity="0" filter="url(#${id}-blur)">${photo('corridor.jpg', -372, -296, 1540, 892)}</g>
              <g data-shot="near" opacity="0">${photo('door-night.webp', 172, 30, 452, 294)}<rect x="172" y="30" width="452" height="294" fill="#102724" opacity=".18"/></g>
              <rect x="172" y="30" width="452" height="294" fill="url(#${id}-ribs)" opacity=".55"/>
              <path data-shot="glass-glare" d="M189 30H618V55L179 183V114L338 30Z" fill="url(#${id}-light)" opacity=".55"/>
              <g data-shot="stuck" transform="translate(457 156) rotate(-7)" opacity="0">
                <rect x="-3" y="-2" width="64" height="76" rx="5" fill="#050b0d" opacity=".92" filter="url(#${id}-blur)"/>
                <path d="M1 0q19 3 56 0l4 65q-4 7-13 7H0q4-23 1-72Z" fill="url(#${id}-sleeve)" stroke="#c9d8c5" stroke-opacity=".59"/>
                <path d="M4 2h52l1 2H5Z" fill="#d8e9d1" opacity=".6"/>
                <rect x="5" y="7" width="49" height="53" rx="1" fill="#25435a"/>
                <path d="M13 17h32v15H13z" fill="#8798a2"/><path d="M14 38h30m-30 6h25m-25 7h14" stroke="#adc3c6" opacity=".65"/>
                <path d="M4 15q25-6 53-7v4L4 19Z" fill="#d9e6d9" opacity=".27"/>
                <path d="M4 3q20 2 54-1l4 61q-3 8-12 11H3" fill="none" stroke="#b3ccba" stroke-opacity=".32" filter="url(#${id}-blur)"/>
                <g data-shot="crease" opacity=".22"><path d="M0 9L19 33l23 7 17-8M19 33l-7 36m30-29 7 29" fill="none" stroke="#0c1e24" stroke-width="2.4" transform="translate(1.4 1.7)"/><path d="M0 9L19 33l23 7 17-8M19 33l-7 36m30-29 7 29" fill="none" stroke="#e4f1d8" stroke-width="1"/></g>
              </g>
              <rect data-shot="dim" x="172" y="30" width="452" height="294" fill="#03100e" opacity="0"/>
            </g>
            <path d="M162 25h468v307H162zM170 31v294m454-294v294" fill="none" stroke="url(#${id}-jamb)" stroke-width="10"/>
            <path d="M165 34v288m461-288v288" stroke="#080f11" stroke-width="2" opacity=".77"/>
            <path d="M180 41v277m436-277v277" stroke="#9bb0aa" opacity=".31"/>
            <path d="M175 33h443v291H175z" fill="none" stroke="#96ac9b" stroke-opacity=".55"/>
            <path d="M162 334h468l19 14H144z" fill="#222b29" stroke="#56635d"/>
            <path d="M176 37h443" stroke="#4d625a" stroke-width="5"/>
            <path data-shot="lamp" d="M330 36h131" stroke="#a6c5ae" stroke-width="4"/>
            <rect x="580" y="182" width="23" height="62" rx="4" fill="#293d37" stroke="#7e9789"/>
            <g data-shot="handle"><circle cx="591" cy="202" r="8.6" fill="#6d8c7b" stroke="#adc3ae"/><path d="M590 202h-69" fill="none" stroke="#1d312d" stroke-width="9" stroke-linecap="round" transform="translate(0 3)"/><path d="M590 202h-69" fill="none" stroke="url(#${id}-metal)" stroke-width="7" stroke-linecap="round"/></g>
          </g>
          <g data-shot="desk" opacity="0"><path d="M0 337l128-20 632 39v26H0z" fill="url(#${id}-desk)" stroke="#837354"/><path d="M26 348q270 2 600 24M15 359q213-9 643 22m-629-38q130 3 391 15" fill="none" stroke="#967d59" stroke-opacity=".3"/></g>
          <g data-shot="wall" opacity="0"><path d="M634 0h158v382H623z" fill="#263230" stroke="#506059"/><path d="M652 0l-12 382m41-382-12 382m67-382-4 382" stroke="#9fae90" stroke-opacity=".11"/><path d="M641 109l104-5m-109 98 109-5m-113 101 113-5" stroke="#111d1b" stroke-opacity=".7"/></g>
          <rect data-shot="loss" width="760" height="382" fill="#010606" opacity="0"/>
          <g font-family="${mono}">
            <rect x="22" y="28" width="125" height="69" rx="3" fill="#101a1b" stroke="#3f635b"/>
            <text x="35" y="52" fill="#95b7a7" font-size="13">87F · 走廊 C</text>
            <text data-shot="clock" x="34" y="78" fill="#d6e5ce" font-size="18">23:47:00</text>
            <rect x="591" y="291" width="147" height="64" rx="3" fill="#101a1b" fill-opacity=".95" stroke="#3f635b"/>
            <text x="606" y="315" font-size="11" fill="#a5bcad">门外距门</text><text data-shot="meter" x="605" y="340" font-size="23" fill="#d0e8d7">—</text>
            <text data-shot="grant" x="725" y="337" text-anchor="end" fill="#c4dcb9" font-size="10">同等权限</text>
          </g>`;
        const shot = (tag) => full(g, tag);
        const initial = shot('initial');
        const mid = shot('mid');
        const near = shot('near');
        const dim = shot('dim');
        const loss = shot('loss');
        const glare = shot('glass-glare');
        const lamp = shot('lamp');
        const stuck = shot('stuck');
        const handle = shot('handle');
        const crease = shot('crease');
        const meter = shot('meter');
        const clock = shot('clock');
        const grant = shot('grant');
        const desk = shot('desk');
        const wall = shot('wall');
        const camera = shot('camera');
        return (p) => {
          const time = p * 2450;
          const dark = (time >= 40 && time < 240) || (time >= 680 && time < 880) || (time >= 1320 && time < 1520);
          const stage = time < 240 ? 0 : time < 880 ? 1 : time < 1520 ? 2 : 3;
          const press = ease(time, 1700, 2030);
          const duck = variant === 'observe' ? 0 : ease(time, 1790, 2370);
          opacity(initial, stage === 0 ? 1 : 0);
          opacity(mid, stage === 2 ? 1 : 0);
          opacity(near, stage === 3 ? 1 : 0);
          opacity(stuck, stage === 3 ? 1 : 0);
          opacity(dim, dark ? .68 : 0);
          opacity(loss, dark ? .69 : 0);
          opacity(lamp, dark ? .04 : .86);
          opacity(glare, dark ? .08 : stage === 3 ? .28 : .55);
          opacity(crease, .22 + .63 * press);
          attr(stuck, 'transform', `translate(457 ${156 + 3 * press}) rotate(${-7 + 2 * press}) scale(1 ${1 - .055 * press})`);
          attr(handle, 'transform', `rotate(${-18 * press} 591 202)`);
          translate(camera, variant === 'wall' ? -47 * duck : 0, -35 * duck);
          translate(desk, 0, 48 - 54 * duck);
          opacity(desk, variant === 'wall' ? 0 : duck);
          translate(wall, 108 - 143 * duck, 0);
          opacity(wall, variant === 'wall' ? duck : 0);
          meter.textContent = ['—', '4.2 m', '1.8 m', '0.4 m'][stage];
          clock.textContent = ['23:47:00', '23:47:00', '23:48:00', '23:49:00'][stage];
          opacity(grant, ease(time, 1840, 2130));
        };
      }
    },

    'SP-03': {
      title: '不存在的窗口',
      code: 'B1 夜宵',
      description: '盘内餐食抽检正常，确认取餐时却提交了 B1 夜宵名录以外的菜品。',
      action: '确认取餐并打印出餐联',
      captions: ['出餐联沿斜向齿孔撕开，B1 的末位跌落一行。', '窗口编号空白，卷闸门只抬起一只碗的高度。', '两枚空号夹相碰，卷闸后逐字念出刚点的越界菜名。'],
      duration: 2380,
      frames: [.35, .56, 1],
      input: { label: '本轮越界菜名', defaultValue: '清汤細面', maxLength: 12 },
      audio: { cueMs: 1280, voiceMs: 1500, defaultValue: '清汤細面' },
      options: [
        {value: 'default', label: '夜宵出餐联'},
        {value: 'meal', label: '夜宵卷闸', viewport: '220 13 507 368', duration: 4600,
          audio: {cueMs: 2990, voiceMs: 3320, defaultValue: '未登记菜品'}}
      ],
      mount(g, { text, variant } = {}) {
        if (variant === 'meal') return mountMealWindow(g, text);
        const id = `s3-${++count}`;
        const name = Array.from(String(text || '清汤細面').trim() || '清汤細面').slice(0, 12);
        const teeth = 'M87 183l10-5 7 3 9-6 8 3 8-5 8 2 9-6 8 3 9-5 7 2 9-5 8 2 9-5 7 2 9-5 8 2 8-5 8 2 9-5 7 2 9-5 7 2 9-5 7 2 9-5 8 2 9-5 7 2 9-5 7 2 9-5 8 2 9-5 8 2 8-5 8 2';
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-paper" x2="1" y2="1"><stop stop-color="#e4decd"/><stop offset="1" stop-color="#b5ab93"/></linearGradient>
            <linearGradient id="${id}-slot" x2="0" y2="1"><stop stop-color="#061311"/><stop offset=".73" stop-color="#436c64"/><stop offset="1" stop-color="#a4c7ae"/></linearGradient>
             <clipPath id="${id}-opening"><path d="M314 173L760 167V233L314 225Z"/></clipPath>
            <clipPath id="${id}-real-steel"><path d="M305 132L760 126V197L305 201Z"/></clipPath>
            <clipPath id="${id}-empty-slot"><path d="M423 179h61v25l-61 1Z"/></clipPath>
            <filter id="${id}-contact" x="-20%" y="-25%" width="145%" height="155%"><feGaussianBlur stdDeviation="5.5"/></filter>
            <linearGradient id="${id}-counter" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="#070c0c" stop-opacity="0"/><stop offset=".42" stop-color="#090e0d" stop-opacity=".76"/><stop offset="1" stop-color="#020605" stop-opacity=".96"/></linearGradient>
            <linearGradient id="${id}-paper-face" x1=".1" x2=".71" y1="0" y2="1"><stop stop-color="#e8debd" stop-opacity="0"/><stop offset=".58" stop-color="#291f18" stop-opacity=".27"/><stop offset=".79" stop-color="#fff4d4" stop-opacity=".13"/><stop offset="1" stop-color="#4b4233" stop-opacity=".26"/></linearGradient>
            <pattern id="${id}-thermal" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 1.5h4" stroke="#2c211b" stroke-opacity=".09"/></pattern>
          </defs>
          <rect width="760" height="382" fill="#10151a"/>
          ${photo('canteen-after.webp', 0, 0, 760, 382)}
          <image href="${assets}incident-shutter.webp" width="760" height="382" preserveAspectRatio="xMidYMid slice"/>
          <path d="M0 243L760 222V382H0Z" fill="url(#${id}-counter)"/>
          <g clip-path="url(#${id}-opening)">
            <path data-shot="light" d="M314 199L760 192V240L314 233Z" fill="url(#${id}-slot)"/>
            <g clip-path="url(#${id}-empty-slot)">${photo('incident-shutter.webp', 96, 0, 760, 382)}</g>
            <g data-shot="shutter">
              <path d="M310 170H760V223L310 227Z" fill="#182322"/>
              <g clip-path="url(#${id}-real-steel)" transform="translate(0 27)">${photo('incident-shutter.webp', 0, 0, 760, 382)}</g>
              <path d="M314 222L760 217v3L314 225Z" fill="#526861"/>
              <path d="M314 225L760 221" fill="none" stroke="#010807" stroke-width="2"/>
            </g>
            <g data-shot="clip" stroke="#899c90" fill="#303f38" opacity="0"><path d="M436 181v11l-3.5 6h7l-3.5-6m-2 6v4h4v-4"/><rect x="434" y="180" width="4" height="4" rx=".6"/></g>
            <g data-shot="clip" stroke="#98aca1" fill="#303f38" opacity="0"><path d="M471 179v11l-3.5 6h7l-3.5-6m-2 6v4h4v-4"/><rect x="469" y="178" width="4" height="4" rx=".6"/></g>
            <path data-shot="ring" d="M452 196l10-7" stroke="#b2cbb1" stroke-opacity=".7" stroke-width=".85"/>
          </g>
          <g transform="translate(-20 17) rotate(-5 243 181)" font-family="${mono}">
            <path d="M92 97H391l12 205L85 311Z" fill="#020705" opacity=".88" filter="url(#${id}-contact)"/>
            <g data-shot="upper">
              <path d="${teeth}L391 64H87Z" fill="#080c0a" transform="translate(2 5)" opacity=".60"/>
              <path d="${teeth}L391 64H87Z" fill="url(#${id}-paper)"/>
              <path d="${teeth}L391 64H87Z" fill="url(#${id}-thermal)"/>
              <path d="${teeth}L391 64H87Z" fill="url(#${id}-paper-face)" stroke="#f9e9c8" stroke-opacity=".49" stroke-width=".7"/>
              <text x="109" y="96" fill="#35423b" font-size="12">澄明科技 · 员工食堂</text>
              <path d="M109 104h260" stroke="#7b7867" stroke-dasharray="3 2"/>
              <text x="109" y="140" fill="#20241c" font-size="29" font-weight="700">B</text>
              <text x="151" y="139" fill="#20241c" font-size="19" font-weight="700">夜宵出餐联</text>
            </g>
            <g data-shot="lower">
              <path d="${teeth}L391 294H87Z" fill="#080c0a" transform="translate(2 5)" opacity=".65"/>
              <path d="${teeth}L391 294H87Z" fill="url(#${id}-paper)"/>
              <path d="${teeth}L391 294H87Z" fill="url(#${id}-thermal)"/>
              <path d="${teeth}L391 294H87Z" fill="url(#${id}-paper-face)" stroke="#f9e9c8" stroke-opacity=".49" stroke-width=".7"/>
              <path d="M108 202h263m-263 46h263" stroke="#7b7867" stroke-dasharray="3 2"/>
              <text x="109" y="192" fill="#33372b" font-size="12">窗口编号</text>
              <path d="M188 192h177" stroke="#7d7662"/>
              <text x="109" y="230" fill="#33372b" font-size="12">菜品</text>
              <text data-shot="dish" x="189" y="231" fill="#20241d" font-size="${name.length > 9 ? 13 : 17}" font-weight="700"></text>
              <text x="109" y="274" fill="#454331" font-size="11">23:47 · 抽检结果正常</text>
            </g>
            <text data-shot="one" x="125" y="140" fill="#20241c" font-size="29" font-weight="700">1</text>
          </g>
          <g data-shot="said" opacity="0">
            <rect x="88" y="318" width="584" height="45" rx="4" fill="#080c0d" fill-opacity=".89" stroke="#566359" stroke-opacity=".68"/>
            <path data-shot="wave" d="M111 340h31" stroke="#a0b8a8" fill="none"/>
            <text x="158" y="345" fill="#a4b6ad" font-size="12">卷闸后</text>
            <text data-shot="sub" x="380" y="348" fill="#e6e8d2" text-anchor="middle" font-size="23" letter-spacing="2"></text>
          </g>`;
        const shot = (tag) => full(g, tag);
        const upper = shot('upper');
        const lower = shot('lower');
        const one = shot('one');
        const shutter = shot('shutter');
        const light = shot('light');
        const clips = parts(g, 'clip');
        const ring = shot('ring');
        const said = shot('said');
        const sub = shot('sub');
        const wave = shot('wave');
        shot('dish').textContent = name.join('');
        return (p) => {
          const time = p * 2380;
          const feed = ease(time, 20, 370);
          const torn = ease(time, 480, 840);
          const drop = ease(time, 615, 905);
          translate(upper, -13 * torn, -17 * (1 - feed) - 4 * torn);
          attr(lower, 'transform', `translate(${11 * torn} ${-17 * (1 - feed) + 9 * torn}) rotate(${4 * torn} 95 183)`);
          translate(one, -13 * torn + 17 * drop, -17 * (1 - feed) - 4 * torn + 28 * drop);
          translate(shutter, 0, -51 * ease(time, 907, 1280));
          opacity(light, .16 * ease(time, 967, 1340));
          const swing = Math.max(0, 1 - Math.abs(time - 1280) / 245);
          const angle = 13 * swing * Math.cos((time - 1280) / 49);
          attr(clips[0], 'transform', `translate(${swing * 11} 0) rotate(${-angle} 436 181)`);
          attr(clips[1], 'transform', `translate(${swing * -11} 0) rotate(${angle} 471 179)`);
          clips.forEach(clip => opacity(clip, .77 * ease(time, 1020, 1240)));
          opacity(ring, swing ** 5 * .57);
          opacity(said, ease(time, 1450, 1550));
          const length = Math.ceil(name.length * range(time, 1490, 2050));
          sub.textContent = length ? `「${name.slice(0, length).join('')}${length === name.length ? '」' : ''}` : '';
          const voice = time > 1500 && time < 2060 ? Math.abs(Math.sin(time / 23)) : .13;
          attr(wave, 'd', `M111 340h4l3 ${-voice * 8} 4 ${voice * 15} 5 ${-voice * 13} 4 ${voice * 6}h10`);
        };
      }
    },

    'SP-04': {
      title: '五方签字注销完成',
      code: 'G16',
      description: '五方签章、实体工牌注销与旋转门核验全部完成，员工正式离楼。',
      action: '提交五方签字并注销工牌',
      captions: ['五联单据从导师至合规依次落下五枚实体印章。', '打孔器压下，工牌右上角的注销孔打穿「已注销」字样。', '大厅 5200 K 冷白照明褪去，旋转门外首次显露上海街景与自然日光。'],
      duration: 2500,
      frames: [.38, .56, 1],
      mount(g) {
        const id = `s4-${++count}`;
        const roles = ['导师', '总监', 'HR', '行政', '合规'];
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-cold" x2="0" y2="1"><stop stop-color="#a9c6cf"/><stop offset="1" stop-color="#89a6ac" stop-opacity=".06"/></linearGradient>
            <linearGradient id="${id}-reflected" x1="0" x2=".11" y1="0" y2="1"><stop stop-color="#d5e0db" stop-opacity=".27"/><stop offset=".4" stop-color="#7f9a9b" stop-opacity=".07"/><stop offset=".7" stop-color="#223c45" stop-opacity=".11"/><stop offset="1" stop-color="#839186" stop-opacity=".4"/></linearGradient>
            <linearGradient id="${id}-threshold" x2=".18" y2="1"><stop stop-color="#efd8a2" stop-opacity=".48"/><stop offset="1" stop-color="#efd8a2" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-edge" x2="1" y2="0"><stop stop-color="#3b4442"/><stop offset=".28" stop-color="#e9e4ce"/><stop offset=".47" stop-color="#868a7c"/><stop offset=".67" stop-color="#2b3a3a"/><stop offset="1" stop-color="#8e9991"/></linearGradient>
            <linearGradient id="${id}-card" x1=".2" y1="0" x2=".77" y2="1"><stop stop-color="#547994"/><stop offset=".18" stop-color="#315c78"/><stop offset=".77" stop-color="#1f4059"/><stop offset="1" stop-color="#315569"/></linearGradient>
            <filter id="${id}-contact" x="-22%" y="-70%" width="150%" height="240%"><feGaussianBlur stdDeviation="4"/></filter>
            <linearGradient id="${id}-indoor" x2="1" y2="1"><stop stop-color="#0f1d26"/><stop offset="1" stop-color="#38444a"/></linearGradient>
            <linearGradient id="${id}-paper"><stop stop-color="#d4cdb8"/><stop offset="1" stop-color="#f4eed9"/></linearGradient>
            <linearGradient id="${id}-punch" x2="0" y2="1"><stop stop-color="#85989c"/><stop offset=".3" stop-color="#61797f"/><stop offset=".9" stop-color="#1a2d34"/></linearGradient>
            <mask id="${id}-badge"><rect width="760" height="382" fill="#fff"/><circle data-shot="hole" cx="334" cy="250" r="0" fill="#000"/></mask>
            <clipPath id="${id}-street"><path d="M446 87q0-50 141-50t141 50v233H446Z"/></clipPath>
          </defs>
          <rect width="760" height="382" fill="url(#${id}-indoor)"/>
          ${photo('lobby-after.webp', 0, 0, 760, 382)}
          <rect width="760" height="382" fill="#0c1720" opacity=".6"/>
          <path d="M445 87q0-53 143-53t142 53v235H445z" fill="#111a20" stroke="#b4bdaf" stroke-opacity=".7" stroke-width="4"/>
          <g clip-path="url(#${id}-street)">
            <g opacity=".33">${photo('lobby-after.webp', 413, 24, 325, 302)}</g>
            <g data-shot="street" opacity="0">
              <svg x="443" y="36" width="289" height="290" viewBox="488 121 266 253" preserveAspectRatio="xMidYMid slice">
                ${photo('hero-building.jpg', 0, 0, 760, 382)}
              </svg>
              <rect data-shot="day" x="445" y="35" width="288" height="290" fill="#e9dfbb" opacity="0"/>
              <path data-shot="clouds" d="M433 69Q543 117 739 108V159Q544 158 433 108Z" fill="#fff9e9" opacity="0" filter="url(#${id}-contact)"/>
            </g>
            <g data-shot="leaf">
              <path d="M583 73L461 92V304L583 320Z" fill="url(#${id}-reflected)" stroke="#c8d0c5" stroke-opacity=".55"/>
              <path d="M461 95L581 79M463 299L580 315" stroke="#d4daca" stroke-opacity=".69"/>
              <path d="M465 203l113-8m-111 11 109-8" stroke="#7a8c8a" stroke-width="1.8"/>
              <path d="M480 99l86-12v23l-86 27Z" fill="#c4d2ce" opacity=".16"/>
            </g>
            <path d="M584 73l139 18v217l-139 12z" fill="url(#${id}-reflected)" stroke="#b9c4ba" stroke-opacity=".44"/>
            <path d="M584 73v247" stroke="url(#${id}-edge)" stroke-width="6"/>
          </g>
          <path d="M446 87q0-50 142-50t142 50v232H446Z" fill="none" stroke="url(#${id}-edge)" stroke-width="5"/>
          <path d="M447 94q143-23 281 0m-282 217q142 19 283 0" fill="none" stroke="#c6cfc2" stroke-opacity=".37"/>
          <path d="M447 318h281l10 15H435z" fill="#8c8e7e" fill-opacity=".36" stroke="#9caaa3"/>
          <path data-shot="floor-light" d="M481 313L686 314 754 382H430Z" fill="url(#${id}-threshold)" opacity="0" filter="url(#${id}-contact)"/>
          <rect data-shot="cold" x="0" y="0" width="760" height="382" fill="url(#${id}-cold)" opacity=".32"/>
          <g transform="rotate(-2 224 155)" font-family="${mono}">
            <rect x="43" y="72" width="371" height="131" rx="2" fill="#070c0d" opacity=".8" filter="url(#${id}-contact)"/>
            <path d="M45 190l364 1 1 9-365 2Z" fill="#a5977e" stroke="#d6c8ab" stroke-width=".65"/>
            <path d="M45 196l364-1m-362 4 362-2" stroke="#f1e7ca" stroke-opacity=".56" stroke-width=".65"/>
            <rect x="45" y="69" width="366" height="128" rx="2" fill="url(#${id}-paper)" stroke="#a59c85"/>
            <text x="63" y="95" font-size="16" fill="#263331" font-weight="bold">离楼注销 · 五联签章单</text>
            <path d="M57 105h343m-343 75h343" stroke="#827a66" stroke-dasharray="3 2"/>
            ${roles.map((role, index) => {
              const cx = 91 + index * 68;
              return `<rect x="${cx - 30}" y="110" width="60" height="63" fill="#afad97" fill-opacity=".13" stroke="#888775" stroke-width=".7"/><text x="${cx}" y="125" font-size="11" text-anchor="middle" fill="#4b5145">${role}</text><g data-shot="stamp" data-x="${cx}" transform="translate(${cx} 151)" fill="none" stroke="#8d4437" opacity="0"><circle r="22" stroke-width="2"/><circle r="18" stroke-width=".7" stroke-dasharray="1.7 1"/><path d="M-11 6h22m-10-15l3 4 5 1-4 3 1 5-5-3-5 3 1-5-4-3 5-1z" stroke-width=".8"/><text y="13" text-anchor="middle" fill="#934b3b" stroke="none" font-size="8">签讫</text></g>`;
            }).join('')}
            <g data-shot="stamper" opacity="0">
              <ellipse cy="12" rx="25" ry="7" fill="#34291f" opacity=".25"/>
              <path d="M-23 0h46v8q-22 9-46 0Z" fill="#393337" stroke="#71615a"/>
              <ellipse rx="23" ry="6" fill="#795846" stroke="#b18f70"/>
              <path d="M-9 0v-14q-15-8-8-20 3-6 17-8 14 2 17 8 7 12-8 20V0z" fill="#725339" stroke="#b18965"/>
              <path d="M-13-31q4-9 13-8" fill="none" stroke="#d3ad80" opacity=".5"/>
            </g>
            <text x="63" y="191" font-size="8" fill="#625b49">澄明科技 · 注销存根</text>
          </g>
          <path d="M137 286H355l10 47H130Z" fill="#080e10" opacity=".69" filter="url(#${id}-contact)"/>
          <g data-shot="badge" mask="url(#${id}-badge)" font-family="${mono}">
            <rect x="132" y="230" width="228" height="100" rx="7" fill="#152a34" stroke="#536d71"/>
            <rect x="132" y="227" width="228" height="100" rx="7" fill="url(#${id}-card)" stroke="#879e9f"/>
            <path d="M140 228h211" stroke="#d2e1d0" stroke-opacity=".52"/>
            <path d="M144 240h200v75H144z" fill="none" stroke="#90aeb0" stroke-opacity=".5"/>
            <rect x="218" y="231" width="56" height="7" rx="3.5" fill="#171d26" stroke="#5e7882"/>
            <text x="152" y="260" fill="#a6bdc4" font-size="11">实体工牌</text>
            <text x="151" y="293" fill="#d6e6df" font-size="22" letter-spacing="3">000000</text>
            <text x="334" y="254" text-anchor="middle" fill="#e3e8da" font-size="11">已注销</text>
            <path d="M152 303h181" stroke="#677d86"/>
          </g>
          <circle data-shot="edge-shadow" cx="334.8" cy="251.4" r="0" fill="none" stroke="#101b22" stroke-width="1.4"/>
          <circle data-shot="edge" cx="334" cy="250" r="0" fill="none" stroke="#aeb5a5" stroke-width="1.1"/>
          <g data-shot="punch" opacity="0"><path d="M300 191h68l15 22v24h-82z" fill="url(#${id}-punch)" stroke="#9aa9a9"/><rect x="321" y="227" width="26" height="22" rx="3" fill="url(#${id}-edge)" stroke="#a3b1ab"/><ellipse cx="334" cy="247" rx="12" ry="3.1" fill="#3c4e4e" stroke="#84938e" stroke-width=".6"/><path d="M308 211h58" stroke="#b1bfc0" stroke-opacity=".35"/></g>
          <g fill="#d5e0d5" font-family="${mono}" font-size="13">
            <rect x="445" y="342" width="283" height="26" rx="2" fill="#101a19" stroke="#617063"/>
            <text data-shot="temperature" x="587" y="360" text-anchor="middle">大厅照明 · 5200 K</text>
          </g>`;
        const shot = (tag) => full(g, tag);
        const stamps = parts(g, 'stamp');
        const stamper = shot('stamper');
        const punch = shot('punch');
        const hole = shot('hole');
        const edge = shot('edge');
        const edgeShadow = shot('edge-shadow');
        const floorLight = shot('floor-light');
        const street = shot('street');
        const cold = shot('cold');
        const leaf = shot('leaf');
        const day = shot('day');
        const clouds = shot('clouds');
        const temperature = shot('temperature');
        return (p) => {
          const time = p * 2500;
          stamps.forEach((stamp, i) => {
            const landing = ease(time, 234 + i * 201, 280 + i * 201);
            const cx = Number(stamp.getAttribute('data-x'));
            attr(stamp, 'transform', `translate(${cx} ${151 - (1 - landing) * 10}) scale(${1 + (1 - landing) * .32}) rotate(${(i - 2) * 9})`);
            opacity(stamp, landing);
          });
          const stampIndex = Math.max(0, Math.min(4, Math.floor((time - 130) / 201)));
          const stroke = time - (130 + stampIndex * 201);
          const stampDrop = ease(stroke, 10, 104) * (1 - ease(stroke, 113, 186));
          translate(stamper, 91 + stampIndex * 68, 86 + 60 * stampDrop);
          opacity(stamper, ease(stroke, 0, 26) * (1 - ease(stroke, 156, 190)));
          const hit = ease(time, 1280, 1380);
          const recoil = ease(time, 1410, 1600);
          translate(punch, 0, -22 + 26 * hit - 25 * recoil);
          opacity(punch, ease(time, 1110, 1220) * (1 - recoil));
          attr(hole, 'r', time >= 1374 ? 8.5 : 0);
          attr(edge, 'r', time >= 1374 ? 9 : 0);
          attr(edgeShadow, 'r', time >= 1374 ? 8.8 : 0);
          const exterior = ease(time, 1440, 2260);
          opacity(cold, .23 * (1 - exterior));
          opacity(street, exterior);
          translate(clouds, -32 + 68 * exterior, 0);
          opacity(clouds, .27 * exterior * (1 - ease(time, 1960, 2500)));
          opacity(day, .16 * exterior);
          opacity(floorLight, ease(time, 1650, 2330));
          attr(leaf, 'transform', `translate(583 0) scale(${1 - .92 * exterior} 1) translate(-583 0)`);
          temperature.textContent = time < 2030 ? '大厅照明 · 5200 K' : '自然日光 · 正式离楼';
        };
      }
    },

    'SP-05': {
      title: '单方离职协议失保',
      code: 'G23',
      description: 'HR 约谈第三站递出单方自愿离职书，正式五方核验仍有空白。',
      action: '在单方自愿离职书签名',
      captions: ['本人签下最后一笔，单方文件下方四个审批框立即坍缩。', '工牌原有的在册保护熄灭，五方注销记录的行政、合规两栏仍空白。', '旋转门沿同一方向转完一圈，终点再次落到大厅。'],
      duration: 2410,
      frames: [.43, .55, 1],
      mount(g) {
        const id = `s5-${++count}`;
        const boxes = ['导师确认', '总监确认', '资产结清', '合规复核'];
        const official = [['导师', '签讫'], ['总监', '签讫'], ['HR', '缺件'], ['行政', ''], ['合规', '']];
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-desk" x2="1" y2="1"><stop stop-color="#453d37"/><stop offset="1" stop-color="#151b22"/></linearGradient>
            <linearGradient id="${id}-paper" x2="0" y2="1"><stop stop-color="#e0d9bd"/><stop offset="1" stop-color="#c5b89c"/></linearGradient>
            <linearGradient id="${id}-badge" x2="1" y2="1"><stop stop-color="#456474"/><stop offset="1" stop-color="#1c293a"/></linearGradient>
            <clipPath id="${id}-fields"><rect x="48" y="160" width="409" height="75"/></clipPath>
            <filter id="${id}-contact" x="-22%" y="-28%" width="150%" height="160%"><feGaussianBlur stdDeviation="3.8"/></filter>
            <linearGradient id="${id}-creased" x2="0" y2="1"><stop stop-color="#2b261d" stop-opacity="0"/><stop offset=".64" stop-color="#2b231d" stop-opacity=".48"/><stop offset=".69" stop-color="#fcf0c5" stop-opacity=".68"/><stop offset="1" stop-color="#4b4233" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-pen" x2="0" y2="1"><stop stop-color="#829590"/><stop offset=".18" stop-color="#394541"/><stop offset=".5" stop-color="#191e21"/><stop offset=".7" stop-color="#292b2d"/><stop offset=".83" stop-color="#9caaa0"/><stop offset="1" stop-color="#3c4542"/></linearGradient>
            <radialGradient id="${id}-led"><stop stop-color="#c8ffb9" stop-opacity=".83"/><stop offset=".38" stop-color="#adf99f" stop-opacity=".34"/><stop offset="1" stop-color="#a9f2a1" stop-opacity="0"/></radialGradient>
            <linearGradient id="${id}-display" x2=".78" y2="1"><stop stop-color="#869da0" stop-opacity=".31"/><stop offset=".6" stop-color="#536d79" stop-opacity="0"/><stop offset="1" stop-color="#b7c9b4" stop-opacity=".2"/></linearGradient>
          </defs>
          <rect width="760" height="382" fill="url(#${id}-desk)"/>
          <g filter="url(#${id}-contact)">${photo('meeting-after.webp', -5, -4, 770, 391)}</g>
          <rect width="760" height="382" fill="#181f28" opacity=".36"/>
          <path d="M0 160L461 120 539 382H0Z" fill="url(#${id}-desk)" opacity=".76"/>
          <g font-family="${mono}">
            <g transform="rotate(-2 232 146)">
              <path d="M44 37L464 39 452 240 51 243Z" fill="#080b0d" opacity=".84" filter="url(#${id}-contact)"/>
              <path d="M43 36Q164 34 432 32L454 45 451 231Q279 224 57 235L45 228Z" fill="url(#${id}-paper)" stroke="#b5ab92" stroke-width=".8"/>
              <path d="M432 32L431 46l23-1m-397 190q110-7 178-5" fill="none" stroke="#8e8069" stroke-opacity=".67" stroke-width=".75"/>
              <text x="65" y="55" font-size="11" letter-spacing="1" fill="#504940">人力资源部 · 第三站约谈</text>
              <text x="65" y="85" font-size="24" font-weight="700" fill="#292c29">单方自愿离职书</text>
              <path d="M64 99h362m-362 13h362" stroke="#706858" stroke-opacity=".44"/>
              <text x="65" y="148" font-size="12" fill="#50473b">本人签名</text>
              <path d="M133 146h209" fill="none" stroke="#574f40" stroke-opacity=".6"/>
              <path data-shot="signature" d="M173 117l6 6m-32 9q24-9 48-4l-8 10m-22-4 18-2m-9-2-2 37m0-23q-12 13-22 15m23-14 26 13m36-37q6 5 2 21m12-20 2 18m9-22 1 22m-27 8-10 15q12-8 37-1 19 6 38 1" pathLength="100" fill="none" stroke="#342931" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="100" stroke-dashoffset="100"/>
              <g clip-path="url(#${id}-fields)">
                <path data-shot="crease-sheet" d="M44 174Q233 174 453 171V229Q223 218 44 230Z" fill="url(#${id}-creased)" opacity="0"/>
                <g>${boxes.map((label, index) => {
                const x = 63 + index * 94;
                return `<g data-shot="fold" data-x="${x}"><rect x="${x}" y="172" width="84" height="42" fill="#baae93" fill-opacity=".56" stroke="#746654" stroke-width=".9"/><path d="M${x + 11} 202h62" stroke="#8d7c63"/><text x="${x + 42}" y="191" text-anchor="middle" fill="#524939" font-size="10">${label}</text></g>`;
                }).join('')}</g>
                <path data-shot="foldMarks" d="M63 214h84m10 0h84m10 0h84m10 0h84" stroke="#7f6c56" stroke-opacity=".62"/>
              </g>
              <g data-shot="pen" opacity="0">
                <ellipse cx="64" cy="9" rx="62" ry="5" fill="#2f2a20" opacity=".61" filter="url(#${id}-contact)"/>
                <path d="M0 0l18-5h15V5H18Z" fill="url(#${id}-pen)" stroke="#25302e" stroke-width=".7"/>
                <path d="M29-6H156v12H29Z" fill="url(#${id}-pen)" stroke="#283536"/>
                <path d="M39-2h78m-90-2h8m-5 8h6" stroke="#b4c5b6" stroke-opacity=".51" stroke-width=".7"/>
                <path d="M95-6q13-4 58 0" fill="none" stroke="#949d8d" stroke-width="1.6"/>
              </g>
            </g>
            <g>
              <rect x="48" y="265" width="315" height="88" rx="3" fill="#080a0a" opacity=".85" transform="rotate(1 205 311)" filter="url(#${id}-contact)"/>
              <rect x="47" y="261" width="310" height="89" rx="3" fill="#d1c9ae" stroke="#a09578" transform="rotate(1 205 311)"/>
              <text x="62" y="282" font-size="12" fill="#3e413a">正式五方注销单 · 核验存根</text>
              ${official.map(([label, value], i) => `<rect x="${59 + i * 58}" y="291" width="53" height="43" fill="${i > 2 ? '#d9d1b6' : '#a79e87'}" fill-opacity=".45" stroke="#8f846c"/><text x="${85 + i * 58}" y="306" fill="#554c3c" text-anchor="middle" font-size="10">${label}</text><text x="${85 + i * 58}" y="324" fill="#855043" text-anchor="middle" font-size="10">${value}</text>`).join('')}
            </g>
            <g transform="rotate(9 420 300)">
              <path d="M386 248l14 16 17-1 11-19" fill="none" stroke="#385263" stroke-width="8"/>
              <rect x="374" y="262" width="98" height="89" rx="7" fill="#080e12" opacity=".79" filter="url(#${id}-contact)"/>
              <rect x="372" y="258" width="97" height="87" rx="6" fill="url(#${id}-badge)" stroke="#7e9695"/>
              <path d="M376 263h88l-10 27-74 32Z" fill="url(#${id}-display)" opacity=".65"/>
              <rect x="404" y="262" width="32" height="5" rx="2.5" fill="#121e26"/>
              <path d="M383 276h74v56h-74z" fill="none" stroke="#a8b8ae" stroke-opacity=".32"/>
              <text x="391" y="295" fill="#aabcbd" font-size="9">实体工牌</text>
              <text x="391" y="310" fill="#c9d4cf" font-size="12">000000</text>
              <rect x="387" y="317" width="63" height="13" rx="2" fill="#151d1b" stroke="#6d897b" stroke-opacity=".48"/>
              <ellipse data-shot="led" cx="395" cy="324" rx="24" ry="17" fill="url(#${id}-led)"/>
              <circle data-shot="indicator" cx="393" cy="324" r="2.7" fill="#9ad5a4"/>
              <text data-shot="protection" x="421" y="327" text-anchor="middle" fill="#b8ddb0" font-size="8">在册保护</text>
            </g>
            <g>
              <rect x="496" y="41" width="231" height="307" rx="7" fill="#050809" opacity=".8" filter="url(#${id}-contact)"/>
              <rect x="492" y="35" width="236" height="313" rx="8" fill="#182625" stroke="#56635c" stroke-width=".8"/>
              <rect x="496" y="38" width="228" height="305" rx="5" fill="#0e1c23" fill-opacity=".94" stroke="#536a74"/>
              <path d="M498 40H722V141L498 196Z" fill="url(#${id}-display)" opacity=".68"/>
              <path d="M510 79h199m-199 226h199" stroke="#627f88" stroke-opacity=".56"/>
              <text x="514" y="63" fill="#a3b8b9" font-size="13">一楼旋转门 · 门禁路线</text>
              <text x="611" y="108" text-anchor="middle" fill="#7e9399" font-size="11">楼外</text>
              <path d="M571 121h78m-72 144h65" stroke="#637c7e" stroke-width="4"/>
              <path d="M568 120h22m43 0h22" stroke="#956355" stroke-width="4"/>
              <path d="M606 129l10-10m-10 0l10 10" stroke="#c18770" stroke-width="1.5"/>
              <circle cx="610" cy="192" r="62" fill="#1c3339" stroke="#7e9899" stroke-width="1.7"/>
              <circle cx="610" cy="192" r="47" fill="none" stroke="#6c9a98" stroke-dasharray="3 4" opacity=".55"/>
              <g data-shot="gate" stroke="#77a0a3"><path d="M552 192h116m-58-58v116" stroke-width="4" stroke-opacity=".65"/><path d="M558 185h44m15 0h46m-46-13v-30m0 64v37" stroke-opacity=".38"/></g>
              <path d="M610 247a55 55 0 1 1 38-15" fill="none" stroke="#d0aa6f" stroke-width="1.5" stroke-opacity=".8"/>
              <path d="M649 223l-1 10 10-2" fill="none" stroke="#d0aa6f" stroke-width="1.5"/>
              <circle data-shot="route" cx="610" cy="247" r="4" fill="#e2c487" stroke="#131f22" stroke-width="1.2"/>
              <text x="609" y="285" text-anchor="middle" fill="#d9c6a2" font-size="12">大厅</text>
              <text data-shot="status" x="610" y="325" text-anchor="middle" fill="#c9a47d" font-size="12">等待正式注销核验</text>
            </g>
          </g>`;
        const shot = (tag) => full(g, tag);
        const signature = shot('signature');
        const length = signature.getTotalLength();
        const pen = shot('pen');
        const sheet = shot('crease-sheet');
        const glow = shot('led');
        const folds = parts(g, 'fold');
        const foldMarks = shot('foldMarks');
        const indicator = shot('indicator');
        const protection = shot('protection');
        const gate = shot('gate');
        const route = shot('route');
        const status = shot('status');
        return (p) => {
          const time = p * 2410;
          const signed = ease(time, 200, 965);
          attr(signature, 'stroke-dashoffset', (1 - signed) * 100);
          const tip = signature.getPointAtLength(signed * length);
          attr(pen, 'transform', `translate(${tip.x} ${tip.y - 9 * ease(time, 966, 1060)}) rotate(${-27 - 14 * ease(time, 966, 1060)})`);
          opacity(pen, ease(time, 92, 205) * (1 - ease(time, 976, 1060)));
          folds.forEach((slot, index) => {
            const collapse = ease(time, 965 + 16 * index, 1132 + 16 * index);
            const x = Number(slot.getAttribute('data-x')) + 42;
            attr(slot, 'transform', `translate(${x} ${193 + 18 * collapse}) scale(${1 - .06 * collapse} ${1 - .96 * collapse}) skewX(${-9 * collapse}) translate(${-x} -193)`);
            opacity(slot, 1 - collapse);
          });
          opacity(foldMarks, ease(time, 975, 1070) * (1 - ease(time, 1110, 1320)));
          opacity(sheet, ease(time, 965, 1050) * (1 - .66 * ease(time, 1140, 1350)));
          const alive = time < 995;
          opacity(glow, .88 * (1 - ease(time, 985, 1050)));
          attr(indicator, 'fill', alive ? '#9ad5a4' : '#777c77');
          attr(protection, 'fill', alive ? '#b8ddb0' : '#aba7a0');
          const angle = 360 * ease(time, 1020, 2130);
          attr(gate, 'transform', `rotate(${angle} 610 192)`);
          attr(route, 'transform', `rotate(${angle} 610 192)`);
          status.textContent = time < 1050 ? '等待正式注销核验' : time < 2120 ? '单向通行 · 回导中' : '回导大厅 · 在册保护已失效';
        };
      }
    },

    'SP-06': {
      title: '温室静止与主楼日影',
      code: 'H02',
      description: 'W-17 花房内水柱与翻书人静止，顶棚外主楼日影从东墙移到西墙。',
      action: '回放花房与主楼双时钟记录',
      captions: ['壶口水滴、长椅上的人和掀起的书页停留在同一位置。', '顶棚阴影由东墙扫至西墙，窗外的光线随之偏移。', '花房内仍是同一帧，右下角主楼 EHR 考勤钟已快进 120 分钟。'],
      duration: 2440,
      mount(g) {
        const id = `s6-${++count}`;
        g.innerHTML = `
          <defs>
            <clipPath id="${id}-roof"><path d="M0 0H760V135L680 83 608 44 451 84 388 133 317 166 292 104 214 164 159 129 113 174 73 132 0 164Z"/></clipPath>
            <clipPath id="${id}-far-panes"><path d="M422 283v-85q5-102 120-132 53-8 111 29 34 22 55 65v127H422Z"/></clipPath>
            <filter id="${id}-penumbra" x="-28%" y="-32%" width="160%" height="165%"><feGaussianBlur stdDeviation="4.8"/></filter>
            <filter id="${id}-contact" x="-22%" y="-36%" width="150%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
            <linearGradient id="${id}-timber" x2="0" y2="1"><stop stop-color="#92754d"/><stop offset=".25" stop-color="#6c553c"/><stop offset=".67" stop-color="#49392a"/><stop offset=".84" stop-color="#1f271d"/><stop offset="1" stop-color="#715639"/></linearGradient>
            <linearGradient id="${id}-coat" x1=".13" x2=".82" y1=".12" y2=".94"><stop stop-color="#62705b"/><stop offset=".23" stop-color="#444e40"/><stop offset=".66" stop-color="#232e2b"/><stop offset=".9" stop-color="#182521"/><stop offset="1" stop-color="#39483b"/></linearGradient>
            <linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="#a6906c"/><stop offset=".38" stop-color="#77624c"/><stop offset=".74" stop-color="#57463a"/><stop offset="1" stop-color="#4f4236"/></linearGradient>
            <linearGradient id="${id}-pages" x2=".7" y2="1"><stop stop-color="#d4c7a2"/><stop offset=".48" stop-color="#bfb28a"/><stop offset=".59" stop-color="#8e8365"/><stop offset="1" stop-color="#ded4aa"/></linearGradient>
            <linearGradient id="${id}-shadow" x2="1" y2=".5"><stop stop-color="#162d2f" stop-opacity="0"/><stop offset=".48" stop-color="#172d31" stop-opacity=".62"/><stop offset=".94" stop-color="#13252d" stop-opacity=".43"/><stop offset="1" stop-color="#152b31" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-sun" x2=".7" y2="1"><stop stop-color="#f2e1a9" stop-opacity=".7"/><stop offset="1" stop-color="#f0cc80" stop-opacity=".08"/></linearGradient>
            <linearGradient id="${id}-floor" x2="0" y2="1"><stop stop-color="#1a2821" stop-opacity="0"/><stop offset="1" stop-color="#0b170e"/></linearGradient>
            <linearGradient id="${id}-pot" x1=".1" x2=".8" y1=".08" y2="1"><stop stop-color="#87948a"/><stop offset=".24" stop-color="#4b665d"/><stop offset=".4" stop-color="#819187"/><stop offset=".67" stop-color="#3b544b"/><stop offset="1" stop-color="#1b3330"/></linearGradient>
            <linearGradient id="${id}-water" x2=".9" y2="1"><stop stop-color="#d3e3c4"/><stop offset=".55" stop-color="#adcdb6"/><stop offset="1" stop-color="#6a9c8f"/></linearGradient>
          </defs>
          <rect width="760" height="382" fill="#203a28"/>
          ${photo('glasshouse.webp', 0, 0, 760, 382)}
          <path d="M0 0h760v44H0z" fill="#14251f" opacity=".30"/>
          <g clip-path="url(#${id}-roof)">
            <g data-shot="shade">
              <path d="M-328-25H58l205 164-27 47H-191Z" fill="url(#${id}-shadow)" opacity=".85" filter="url(#${id}-penumbra)"/>
              <path d="M-226-18h13L-38 194h-20Zm68 0h14L30 197H10Zm66 0h17L96 192H74Zm63-4h16l178 217h-24Z" fill="#152722" opacity=".41" filter="url(#${id}-penumbra)"/>
            </g>
          </g>
          <g clip-path="url(#${id}-far-panes)">
            <path data-shot="sun" d="M125 63Q234 163 365 290H224L87 97Z" fill="url(#${id}-sun)" opacity=".68" filter="url(#${id}-penumbra)"/>
            <path data-shot="outside" d="M451 125h182l-17 169H407Z" fill="url(#${id}-shadow)" opacity=".67" filter="url(#${id}-penumbra)"/>
          </g>
          <path d="M0 263q360 51 760 18v101H0z" fill="url(#${id}-floor)" opacity=".86"/>
          <path data-shot="cast" d="M308 315l82-40h22l-29 52-20 19h-73zm124 15 38-52h11l-28 60-12 11-31 1Zm36 14 35-66h9l-22 74-23 6H443Z" fill="#152323" opacity=".42" filter="url(#${id}-penumbra)"/>
          <g data-shot="frozen" aria-label="水柱与翻书人保持静止">
            <path d="M101 316L270 303 344 339 68 359 49 343Z" fill="#050e0d" opacity=".89" filter="url(#${id}-contact)"/>
            <path d="M82 308l1 38m203-46 4 37M75 279l6 30m209-43 7 33" stroke="#242a22" stroke-width="8"/>
            <path d="M86 313l2 26m202-38 4 31" stroke="#7c8066" stroke-opacity=".53" stroke-width="1.2"/>
            <path d="M62 268l220-13 15 11-224 15zm13 16 209-13 12 10-211 13zm-6 13 223-11 16 12-227 13z" fill="url(#${id}-timber)" stroke="#937450" stroke-opacity=".72"/>
            <path d="M66 269L281 258m-199 28 199-12m-199 25 213-10" stroke="#ba955f" stroke-opacity=".46" stroke-width=".85"/>
            <g stroke="#293f38" stroke-width="1.2">
              <path d="M153 220q13-17 38-14l27 18-12 53-44 9-19-15z" fill="url(#${id}-coat)"/>
              <path d="M154 269q19-5 42 2l20 28-21 6-26-17-12 19-23 3 1-10z" fill="#2a3833"/>
              <path d="M172 299q3 17 9 34h-14l-17-25m57-12 11 33-15 4-19-29" fill="#253533"/>
              <path d="M154 286q8-1 16-7m-17 18 10-8m-5 19 7 3m28-15 11 11m-6 9 8 2m-33 6 5 3" stroke="#829487" stroke-opacity=".28" fill="none" stroke-width=".9"/>
              <path d="M166 331l16 1 7 4 1 3-28 3-7-3 2-4zm37 1 14-1 11 5 3 3h-32l-2-3z" fill="#19221f"/>
              <path d="M157 339l30-2m13 1 28-2" fill="none" stroke="#7a7c68" stroke-opacity=".55" stroke-width=".7"/>
              <path d="M150 220q-10-9-7-32t25-24q15 2 21 16l-4 8 6 14-9 5-8 1-6 15z" fill="url(#${id}-skin)"/>
              <path d="M143 203q-14-38 15-44 20-4 31 16-8-1-11 6-8 4-13 2l-8 6-4 18z" fill="#242d28" stroke="#303d32"/>
              <path d="M139 187q1-21 18-26 14-5 26 6m-39 13 9-9m-10 14 15-16m-10 22 9-8" fill="none" stroke="#92957b" stroke-opacity=".29" stroke-width=".75"/>
              <path d="M179 188l5 1m0 11 5 2m-23-18q-8 4-5 12l4 3m-5 7 15-2-3 9m12-21 4 6" fill="none" stroke="#3a3129" stroke-width=".95"/>
              <path d="M174 181q7-7 13-4m2 21 1 3-5 1" fill="none" stroke="#cbb58a" stroke-opacity=".53" stroke-width=".75"/>
              <path d="M162 231l16 21 35-2 2 10-47 7-16-23" fill="url(#${id}-coat)"/>
              <path d="M206 245l12-9 9 4-4 9-11 5m-4 6 8 4 8-4 4-7-14 1" fill="url(#${id}-skin)"/>
              <path d="M215 249l10-13 24-1-14 22-15 5-13-6z" fill="url(#${id}-pages)"/>
              <path d="M216 252q13-13 11-30 7 12 6 24l-12 14-3-4" fill="url(#${id}-pages)" stroke="#83856b"/>
              <path d="M228 256l11-13m-12 15 12-11" fill="none" stroke="#7e815f" stroke-width=".8"/>
              <path d="M154 224q7 29 21 32l20-4m-43 18q12 7 24 7m-12 18 10 1m15-18 17 11m-41-104q7-3 13-2m2 7 5 3" stroke="#bacc9f" stroke-opacity=".24" fill="none" stroke-width=".8"/>
              <path d="M216 250q11-13 11-27" fill="none" stroke="#f0e3bd" stroke-opacity=".61" stroke-width=".7"/>
            </g>
            <g>
              <ellipse cx="386" cy="330" rx="68" ry="14" fill="#070e0b" opacity=".82" filter="url(#${id}-contact)"/>
              <path d="M376 302h66l-11 35h-45z" fill="#5b4934" stroke="#796650"/><ellipse cx="409" cy="303" rx="34" ry="10" fill="#282f23" stroke="#9c825c"/>
              <path d="M406 301q-6-22-25-29m29 30q5-24 23-30m-26 29q4-31 1-48" stroke="#566852" fill="none"/>
              <path d="M379 271q16-5 22 17-17 0-22-17m53-1q14-11 19 2-15 13-27 14m-18-33q13 4 5 23-11-12-5-23" fill="#536a3d" stroke="#72845b"/>
              <path d="M307 248q-29-33-11-43 19-10 43 27" fill="none" stroke="#1d3935" stroke-width="8.2"/>
              <path d="M307 245q-25-30-9-40 16-7 38 24" fill="none" stroke="url(#${id}-pot)" stroke-width="6.2"/>
              <path d="M305 243q-24-31-6-38 13-4 24 9" fill="none" stroke="#c5c8b0" stroke-opacity=".42" stroke-width=".85" stroke-linecap="round"/>
              <path d="M305 237l24-15q13 12 22 31 5 12-7 17l-39 5q-13-5-13-14t13-24Z" fill="url(#${id}-pot)" stroke="#a0ab99" stroke-opacity=".64"/>
              <ellipse cx="318.7" cy="229.5" rx="16.2" ry="3.1" transform="rotate(-34 318.7 229.5)" fill="#263631" stroke="#bbc5aa" stroke-opacity=".64" stroke-width="1.2"/>
              <path d="M343 246l24-17 19 6-4 9-13-4-17 16" fill="url(#${id}-pot)" stroke="#a2aea0" stroke-opacity=".64"/>
              <ellipse cx="383.4" cy="239" rx="2.1" ry="4.4" transform="rotate(27 383.4 239)" fill="#142b28" stroke="#9caba1" stroke-opacity=".46"/>
              <path d="M300 258q1 9 12 12m2 1 8-1m37-31 9-8 13 4" stroke="#b3c1ad" stroke-opacity=".39" stroke-width=".8" fill="none"/>
              <path d="M383 237q9 8 17 16t11 34q-1 4-3 1-4-14-6-24-6-13-20-22Z" fill="url(#${id}-water)" stroke="#406a62" stroke-opacity=".82" stroke-width=".7"/>
              <path d="M384 239q15 10 20 23l4 15m.4 3 1 6" fill="none" stroke="#eef2dc" stroke-width=".82" stroke-linecap="round"/>
              <path d="M410 290q5 6 1 8-3 0-2-4Zm4 9 1 3-1.6 1-1-1.3Z" fill="#bdd8c5" stroke="#5a8478" stroke-width=".55"/>
              <ellipse cx="411" cy="302" rx="13" ry="2.1" fill="none" stroke="#b4c4a1" stroke-opacity=".38" stroke-width=".55"/>
            </g>
          </g>
          <g font-family="${mono}">
            <rect x="21" y="18" width="324" height="32" rx="3" fill="#111e19" fill-opacity=".88" stroke="#73877a"/>
            <text x="35" y="39" fill="#d2ddd0" font-size="12">W-17 · 花房前景：同一帧</text>
            <path d="M592 76h141" stroke="#d3c6a3" stroke-opacity=".8"/><circle data-shot="sunClock" cx="595" cy="76" r="4" fill="#f1d899"/>
            <text x="589" y="65" fill="#e7dec1" font-size="11">东墙</text><text x="734" y="65" text-anchor="end" fill="#e7dec1" font-size="11">西墙</text>
            <rect x="490" y="282" width="248" height="78" rx="5" fill="#101f23" fill-opacity=".96" stroke="#758d87"/>
            <text x="508" y="305" fill="#b1c5b7" font-size="12">主楼 EHR 考勤钟</text>
            <text data-shot="clock" x="508" y="340" fill="#ebead1" font-size="27" letter-spacing="1">13:20</text>
            <text data-shot="delta" x="720" y="337" fill="#d4c899" text-anchor="end" font-size="15">+00 分钟</text>
          </g>`;
        const shot = (tag) => full(g, tag);
        const shade = shot('shade');
        const sun = shot('sun');
        const outside = shot('outside');
        const cast = shot('cast');
        const clock = shot('clock');
        const delta = shot('delta');
        const sunClock = shot('sunClock');
        const pad = (value) => String(value).padStart(2, '0');
        return (p) => {
          const elapsed = range(p * 2440, 180, 2180);
          translate(shade, 520 * elapsed - 8, 0);
          translate(sun, 548 * elapsed, 0);
          translate(outside, 286 * elapsed - 107, 0);
          attr(cast, 'transform', `translate(${197 * elapsed} 0) skewX(${-7 + 18 * elapsed})`);
          attr(sunClock, 'cx', 595 + 134 * elapsed);
          const minutes = Math.floor(120 * elapsed);
          const mainTime = 800 + minutes;
          clock.textContent = `${pad(Math.floor(mainTime / 60))}:${pad(mainTime % 60)}`;
          delta.textContent = `+${pad(minutes)} 分钟`;
        };
      }
    }
  };

  Object.assign(window.CMClips ||= {}, clips);
})();

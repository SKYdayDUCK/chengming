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
            <linearGradient id="${id}-blue" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#2a6298"/><stop offset=".52" stop-color="#153f70"/><stop offset="1" stop-color="#101f40"/></linearGradient>
            <linearGradient id="${id}-scan" y2="1" x2="0"><stop stop-color="#c7e9f4" stop-opacity="0"/><stop offset="1" stop-color="#c7e9f4" stop-opacity=".35"/></linearGradient>
            <pattern id="${id}-grid" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 .5H5" stroke="#96e7bb" stroke-opacity=".10"/></pattern>
            <clipPath id="${id}-write"><rect data-shot="write" x="346" y="139" width="0" height="115"/></clipPath>
          </defs>
          <rect width="760" height="382" fill="#060a09"/>
          <rect x="21" y="17" width="718" height="348" rx="9" fill="#111918" stroke="#2a3934"/>
          <rect x="31" y="27" width="698" height="328" rx="5" fill="#020605" stroke="#010302" stroke-width="2"/>
          <g data-shot="terminal" font-family="${mono}">
            <rect x="33" y="29" width="694" height="324" rx="4" fill="#10291f"/>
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
            <rect x="208" y="106" width="344" height="182" rx="10" fill="#0007" transform="translate(5 7)"/>
            <rect x="208" y="106" width="344" height="182" rx="10" fill="url(#${id}-blue)" stroke="#7eadc8"/>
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
          </g>`;
        const terminal = full(g, 'terminal');
        const rows = parts(g, 'log');
        const cursor = full(g, 'cursor');
        const etch = full(g, 'etch');
        const write = full(g, 'write');
        const portrait = full(g, 'portrait');
        const beam = full(g, 'beam');
        const issued = full(g, 'issued');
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
            <pattern id="${id}-ribs" width="9" height="8" patternUnits="userSpaceOnUse"><rect width="2" height="8" fill="#b6e3d0" opacity=".09"/><path d="M5 0v8" stroke="#051516" stroke-opacity=".27"/></pattern>
            <linearGradient id="${id}-light" x2="0" y2="1"><stop stop-color="#a7d8bd" stop-opacity=".22"/><stop offset="1" stop-color="#162825" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-metal"><stop stop-color="#54736b"/><stop offset=".5" stop-color="#a4b6a6"/><stop offset="1" stop-color="#486059"/></linearGradient>
            <linearGradient id="${id}-desk" x2="0" y2="1"><stop stop-color="#483c2c"/><stop offset="1" stop-color="#1c1a15"/></linearGradient>
            <filter id="${id}-blur"><feGaussianBlur stdDeviation="2.3"/></filter>
          </defs>
          <rect width="760" height="382" fill="#0d1818"/>
          <path d="M0 0H760V30H0zM25 32h96v285H25zM661 31h74v287h-74z" fill="#172627" stroke="#233635"/>
          <path d="M26 103h95m-95 156h95m540-156h74m-74 156h74" stroke="#293935"/>
          <g data-shot="camera">
            <g clip-path="url(#${id}-door)">
              ${photo('corridor.jpg', 170, 28, 456, 300)}
              <rect x="172" y="29" width="452" height="300" fill="#184138" opacity=".23"/>
              <g data-shot="initial"><rect x="172" y="30" width="452" height="297" fill="#152c2b" opacity=".50"/><rect x="315" y="115" width="167" height="125" fill="#1b3533" opacity=".42" filter="url(#${id}-blur)"/></g>
              <g data-shot="mid" opacity="0">
                <g transform="translate(308 51) scale(1.15)" fill="#152927" filter="url(#${id}-blur)"><path d="M52 15q23-8 34 11t-5 40l-3 13 31 12 11 80-22 3-13-48-6 51 10 64-28 3-11-66-11 65H11l10-68-2-69-11 49-20-4 8-59 41-17 3-15q-12-34 12-45Z"/><path d="M40 78l17 53 24-53" fill="none" stroke="#516f60" stroke-width="2"/><rect x="50" y="125" width="20" height="27" rx="1" fill="#699183"/></g>
              </g>
              <g data-shot="near" opacity="0">${photo('door-night.webp', 172, 30, 452, 294)}<rect x="172" y="30" width="452" height="294" fill="#15322b" opacity=".37"/></g>
              <rect x="172" y="30" width="452" height="294" fill="url(#${id}-ribs)"/>
              <rect x="172" y="30" width="452" height="294" fill="url(#${id}-light)"/>
              <g data-shot="stuck" transform="translate(457 156) rotate(-7)" opacity="0">
                <rect x="-3" y="-4" width="64" height="77" rx="5" fill="#102520" opacity=".85"/>
                <path d="M0 0h59v69H0z" fill="#a2c1ac" stroke="#dbebd9" stroke-width="2"/>
                <rect x="5" y="7" width="49" height="53" rx="1" fill="#25435a"/>
                <path d="M13 17h32v15H13z" fill="#8798a2"/><path d="M14 38h30m-30 6h25m-25 7h14" stroke="#adc3c6" opacity=".65"/>
                <path data-shot="crease" d="M0 9L19 33l23 7 17-8M19 33l-7 36m30-29 7 29" fill="none" stroke="#f4ffe8" stroke-width="1.4" opacity=".22"/>
              </g>
              <rect data-shot="dim" x="172" y="30" width="452" height="294" fill="#03100e" opacity="0"/>
            </g>
            <path d="M162 25h468v307H162zM170 31v294m454-294v294" fill="none" stroke="#4b635d" stroke-width="8"/>
            <path d="M175 33h443v291H175z" fill="none" stroke="#96ac9b" stroke-opacity=".55"/>
            <path d="M162 334h468l19 14H144z" fill="#222b29" stroke="#56635d"/>
            <path d="M176 37h443" stroke="#4d625a" stroke-width="5"/>
            <path data-shot="lamp" d="M330 36h131" stroke="#a6c5ae" stroke-width="4"/>
            <rect x="580" y="182" width="23" height="62" rx="4" fill="#293d37" stroke="#7e9789"/>
            <g data-shot="handle"><circle cx="591" cy="202" r="8.6" fill="#6d8c7b" stroke="#adc3ae"/><path d="M590 202h-69" fill="none" stroke="#1d312d" stroke-width="9" stroke-linecap="round" transform="translate(0 3)"/><path d="M590 202h-69" fill="none" stroke="url(#${id}-metal)" stroke-width="7" stroke-linecap="round"/></g>
          </g>
          <g data-shot="desk" opacity="0"><path d="M0 337l128-20 632 39v26H0z" fill="url(#${id}-desk)" stroke="#837354"/><path d="M26 348q270 2 600 24M15 359q213-9 643 22m-629-38q130 3 391 15" fill="none" stroke="#967d59" stroke-opacity=".3"/></g>
          <g data-shot="wall" opacity="0"><path d="M634 0h158v382H623z" fill="#263230" stroke="#506059"/><path d="M652 0l-12 382m41-382-12 382m67-382-4 382" stroke="#9fae90" stroke-opacity=".11"/><path d="M641 109l104-5m-109 98 109-5m-113 101 113-5" stroke="#111d1b" stroke-opacity=".7"/></g>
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
          opacity(dim, dark ? .82 : 0);
          opacity(lamp, dark ? .12 : .86);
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
      mount(g, { text } = {}) {
        const id = `s3-${++count}`;
        const name = Array.from(String(text || '清汤細面').trim() || '清汤細面').slice(0, 12);
        const teeth = 'M87 183l10-5 7 3 9-6 8 3 8-5 8 2 9-6 8 3 9-5 7 2 9-5 8 2 9-5 7 2 9-5 8 2 8-5 8 2 9-5 7 2 9-5 7 2 9-5 7 2 9-5 8 2 9-5 7 2 9-5 7 2 9-5 8 2 9-5 8 2 8-5 8 2';
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-paper" x2="1" y2="1"><stop stop-color="#e4decd"/><stop offset="1" stop-color="#b5ab93"/></linearGradient>
            <linearGradient id="${id}-slot" x2="0" y2="1"><stop stop-color="#061311"/><stop offset=".73" stop-color="#436c64"/><stop offset="1" stop-color="#a4c7ae"/></linearGradient>
            <pattern id="${id}-slats" width="7" height="11" patternUnits="userSpaceOnUse"><rect width="7" height="11" fill="#2c3334"/><path d="M0 .8h7m-7 8h7" stroke="#111b1b"/><path d="M0 2h7" stroke="#71756d" stroke-opacity=".55"/></pattern>
            <clipPath id="${id}-opening"><rect x="458" y="51" width="242" height="190" rx="2"/></clipPath>
            <pattern id="${id}-thermal" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 1.5h4" stroke="#2c211b" stroke-opacity=".09"/></pattern>
          </defs>
          <rect width="760" height="382" fill="#10151a"/>
          ${photo('canteen-after.webp', 0, 0, 760, 382)}
          <rect width="760" height="382" fill="#101416" opacity=".57"/>
          <path d="M426 270h301v15H426z" fill="#262a27" stroke="#7a7868"/>
          <rect x="444" y="38" width="270" height="231" rx="3" fill="#191b1c" stroke="#636158" stroke-width="2"/>
          <g clip-path="url(#${id}-opening)">
            <rect x="458" y="51" width="242" height="190" fill="#090f10"/>
            <rect data-shot="light" x="458" y="179" width="242" height="64" fill="url(#${id}-slot)"/>
            <path d="M623 225q7-38 24-51l12 38 20 30h-59z" fill="#101e1d" opacity=".8"/>
            <g data-shot="shutter"><rect x="458" y="44" width="242" height="191" fill="url(#${id}-slats)"/><rect x="458" y="229" width="242" height="9" fill="#3c4741" stroke="#82847b" stroke-opacity=".55"/><path d="M568 232h24" stroke="#aaa99a" stroke-linecap="round" stroke-width="2"/></g>
          </g>
          <path d="M454 36h251v16H454zM450 241h259v9H450z" fill="#333934" stroke="#74756a"/>
          <path d="M481 258h205" stroke="#909080" stroke-width="2"/>
          <g data-shot="clip" stroke="#b3b4a3" fill="#535650"><path d="M562 258v11l-5 8h10l-5-8m-2 8v4h4v-4"/><rect x="559" y="256" width="6" height="5" rx="1"/></g>
          <g data-shot="clip" stroke="#b3b4a3" fill="#535650"><path d="M577 258v11l-5 8h10l-5-8m-2 8v4h4v-4"/><rect x="574" y="256" width="6" height="5" rx="1"/></g>
          <path data-shot="ring" d="M581 266q12 6 0 14m5-18q16 10 0 22" stroke="#b2cbb1" fill="none"/>
          <g transform="rotate(-3 243 181)" font-family="${mono}">
            <g data-shot="upper">
              <path d="${teeth}L391 64H87Z" fill="#080c0a" transform="translate(2 5)" opacity=".60"/>
              <path d="${teeth}L391 64H87Z" fill="url(#${id}-paper)"/>
              <path d="${teeth}L391 64H87Z" fill="url(#${id}-thermal)"/>
              <text x="109" y="96" fill="#35423b" font-size="12">澄明科技 · 员工食堂</text>
              <path d="M109 104h260" stroke="#7b7867" stroke-dasharray="3 2"/>
              <text x="109" y="140" fill="#20241c" font-size="29" font-weight="700">B</text>
              <text x="151" y="139" fill="#20241c" font-size="19" font-weight="700">夜宵出餐联</text>
            </g>
            <g data-shot="lower">
              <path d="${teeth}L391 294H87Z" fill="#080c0a" transform="translate(2 5)" opacity=".65"/>
              <path d="${teeth}L391 294H87Z" fill="url(#${id}-paper)"/>
              <path d="${teeth}L391 294H87Z" fill="url(#${id}-thermal)"/>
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
            <rect x="88" y="318" width="584" height="45" rx="4" fill="#080c0d" stroke="#34424a"/>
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
          translate(shutter, 0, -36 * ease(time, 907, 1280));
          opacity(light, ease(time, 967, 1340));
          const swing = Math.max(0, 1 - Math.abs(time - 1280) / 245);
          const angle = 19 * swing * Math.cos((time - 1280) / 49);
          attr(clips[0], 'transform', `rotate(${-angle} 562 258)`);
          attr(clips[1], 'transform', `rotate(${angle} 577 258)`);
          opacity(ring, swing * .7);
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
        const roadBuildings = [[449, 145, 34, 70], [482, 116, 16, 98], [498, 142, 29, 76], [527, 130, 19, 93], [545, 157, 21, 75], [567, 135, 22, 83], [589, 150, 25, 69], [619, 112, 18, 110], [640, 150, 14, 77], [654, 131, 44, 93], [699, 105, 34, 132]];
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-cold" x2="0" y2="1"><stop stop-color="#a9c6cf"/><stop offset="1" stop-color="#89a6ac" stop-opacity=".06"/></linearGradient>
            <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#829ba6"/><stop offset=".7" stop-color="#d7c9a2"/><stop offset="1" stop-color="#eae0b9"/></linearGradient>
            <linearGradient id="${id}-indoor" x2="1" y2="1"><stop stop-color="#0f1d26"/><stop offset="1" stop-color="#38444a"/></linearGradient>
            <linearGradient id="${id}-paper"><stop stop-color="#d4cdb8"/><stop offset="1" stop-color="#f4eed9"/></linearGradient>
            <linearGradient id="${id}-punch" x2="0" y2="1"><stop stop-color="#85989c"/><stop offset=".3" stop-color="#61797f"/><stop offset=".9" stop-color="#1a2d34"/></linearGradient>
            <pattern id="${id}-windows" width="8" height="7" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="3" height="2" fill="#d6d1b4" opacity=".35"/></pattern>
            <mask id="${id}-badge"><rect width="760" height="382" fill="#fff"/><circle data-shot="hole" cx="334" cy="250" r="0" fill="#000"/></mask>
            <clipPath id="${id}-street"><path d="M446 87q0-50 141-50t141 50v233H446Z"/></clipPath>
          </defs>
          <rect width="760" height="382" fill="url(#${id}-indoor)"/>
          ${photo('lobby-after.webp', 0, 0, 760, 382)}
          <rect width="760" height="382" fill="#0c1720" opacity=".6"/>
          <path d="M445 87q0-53 143-53t142 53v235H445z" fill="#111a20" stroke="#c1cabf" stroke-width="4"/>
          <g data-shot="street" opacity="0" clip-path="url(#${id}-street)">
            <rect x="445" y="35" width="287" height="290" fill="url(#${id}-sky)"/>
            <g data-shot="clouds" fill="#ece9da" opacity=".58"><path d="M435 122q42-44 96-31 28-29 79-6 32-21 79 3l57 9v34l-48-10-89 2-117-8z"/><path d="M431 159q96-32 161-5l172 0v8l-174 3-160 6z" fill="#8b9a99"/></g>
            ${roadBuildings.map(([x, y, w, h], index) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${['#7d867d', '#738889', '#9a9a80'][index % 3]}"/><rect x="${x + 2}" y="${y + 3}" width="${w - 4}" height="${h - 5}" fill="url(#${id}-windows)"/>`).join('')}
            <path d="M598 211l4-61h5l5 61h-3l-3-39v39zm5-72V82h2v57m-1-57V69h1v13" fill="#596d72"/>
            <ellipse cx="604.5" cy="148" rx="10" ry="8" fill="#7c7770"/><ellipse cx="604.5" cy="123" rx="6.6" ry="5.4" fill="#7f7d72"/>
            <path d="M450 209q19-19 41-10l34-5 22 14 18-9 22 11 23-15 40 11 26-10 32 7 29-13v37H450Z" fill="#556c58"/>
            <path d="M445 222h289v32H445z" fill="#b3ac93"/><path d="M446 253h286v76H446z" fill="#646c68"/><path d="M445 273l292-14m-292 50l285-27" stroke="#beb9a4" stroke-width="2" stroke-dasharray="13 8"/>
            <path d="M450 299l117-10 10 7-127 14zm0 14l137-13 10 7-147 19zm38 7l117-13 11 7-114 13z" fill="#ded5b7" opacity=".77"/>
            <g data-shot="bus"><rect x="546" y="234" width="82" height="20" rx="4" fill="#49665c" stroke="#263c37"/><path d="M549 240h76v5h-76z" fill="#cdd9ca"/><path d="M559 239v7m15-7v7m15-7v7m15-7v7" stroke="#48665b" stroke-width="2"/><circle cx="562" cy="254" r="4" fill="#30403c"/><circle cx="615" cy="254" r="4" fill="#30403c"/></g>
            <path d="M495 210v46m0-46h13m181 8v37m0-37h-13" stroke="#46594d" stroke-width="2"/><circle cx="507" cy="211" r="2" fill="#aab982"/>
            <rect data-shot="day" x="445" y="35" width="288" height="290" fill="#e9dfbb" opacity="0"/>
          </g>
          <g data-shot="leaf" fill="#97abac" fill-opacity=".20" stroke="#b1bdb4" stroke-opacity=".65"><path d="M584 75l40 8v224l-40 10zm0 0l-42 8v223l42 11z"/><path d="M572 194h41" stroke-width="3"/></g>
          <path d="M447 94h280m-281 216h283m-145-246v255" stroke="#b3bdba" stroke-width="2" stroke-opacity=".75"/>
          <path d="M447 318h281l10 15H435z" fill="#8c8e7e" fill-opacity=".36" stroke="#9caaa3"/>
          <rect data-shot="cold" x="0" y="0" width="760" height="382" fill="url(#${id}-cold)" opacity=".32"/>
          <g transform="rotate(-2 224 155)" font-family="${mono}">
            <rect x="45" y="69" width="366" height="128" rx="2" fill="#070c0d" opacity=".55" transform="translate(5 6)"/>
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
          <g data-shot="badge" mask="url(#${id}-badge)" font-family="${mono}">
            <rect x="132" y="227" width="228" height="100" rx="7" fill="#223f59" stroke="#879e9f"/>
            <path d="M144 240h200v75H144z" fill="none" stroke="#90aeb0" stroke-opacity=".5"/>
            <rect x="218" y="231" width="56" height="7" rx="3.5" fill="#171d26" stroke="#5e7882"/>
            <text x="152" y="260" fill="#a6bdc4" font-size="11">实体工牌</text>
            <text x="151" y="293" fill="#d6e6df" font-size="22" letter-spacing="3">000000</text>
            <text x="334" y="254" text-anchor="middle" fill="#e3e8da" font-size="11">已注销</text>
            <path d="M152 303h181" stroke="#677d86"/>
          </g>
          <circle data-shot="edge" cx="334" cy="250" r="0" fill="none" stroke="#aeb5a5" stroke-width="1.5"/>
          <g data-shot="punch" opacity="0"><path d="M300 191h68l15 22v24h-82z" fill="url(#${id}-punch)" stroke="#9aa9a9"/><rect x="321" y="227" width="26" height="22" rx="3" fill="#7d9192" stroke="#a3b1ab"/><path d="M308 211h58" stroke="#b1bfc0" stroke-opacity=".35"/></g>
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
        const street = shot('street');
        const cold = shot('cold');
        const leaf = shot('leaf');
        const day = shot('day');
        const clouds = shot('clouds');
        const bus = shot('bus');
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
          const exterior = ease(time, 1440, 2260);
          opacity(cold, .4 * (1 - exterior));
          opacity(street, exterior);
          translate(clouds, -23 + 44 * exterior, 0);
          translate(bus, 48 - 109 * exterior, 0);
          opacity(day, exterior * (.2 + .06 * Math.sin(time / 125)));
          attr(leaf, 'transform', `translate(${150 * exterior} 0) scale(${1 - .35 * exterior} 1)`);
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
        const official = [['导师', '签讫'], ['总监', '签讫'], ['HR', '第三站'], ['行政', ''], ['合规', '']];
        g.innerHTML = `
          <defs>
            <linearGradient id="${id}-desk" x2="1" y2="1"><stop stop-color="#453d37"/><stop offset="1" stop-color="#151b22"/></linearGradient>
            <linearGradient id="${id}-paper" x2="0" y2="1"><stop stop-color="#e0d9bd"/><stop offset="1" stop-color="#c5b89c"/></linearGradient>
            <linearGradient id="${id}-badge" x2="1" y2="1"><stop stop-color="#456474"/><stop offset="1" stop-color="#1c293a"/></linearGradient>
            <clipPath id="${id}-fields"><rect x="48" y="160" width="409" height="75"/></clipPath>
          </defs>
          <rect width="760" height="382" fill="url(#${id}-desk)"/>
          ${photo('meeting-after.webp', 0, 0, 760, 382)}
          <rect width="760" height="382" fill="#181f28" opacity=".78"/>
          <g font-family="${mono}">
            <g transform="rotate(-2 232 146)">
              <rect x="49" y="35" width="410" height="199" rx="3" fill="#090a0c" opacity=".65" transform="translate(6 6)"/>
              <rect x="43" y="31" width="410" height="200" rx="3" fill="url(#${id}-paper)" stroke="#b5ab92"/>
              <text x="65" y="55" font-size="11" letter-spacing="1" fill="#504940">人力资源部 · 第三站约谈</text>
              <text x="65" y="85" font-size="24" font-weight="700" fill="#292c29">单方自愿离职书</text>
              <path d="M64 99h362m-362 13h362" stroke="#706858" stroke-opacity=".44"/>
              <text x="65" y="148" font-size="12" fill="#50473b">本人签名</text>
              <path d="M133 146h209" fill="none" stroke="#574f40" stroke-opacity=".6"/>
              <path data-shot="signature" d="M173 117l6 6m-32 9q24-9 48-4l-8 10m-22-4 18-2m-9-2-2 37m0-23q-12 13-22 15m23-14 26 13m36-37q6 5 2 21m12-20 2 18m9-22 1 22m-27 8-10 15q12-8 37-1 19 6 38 1" pathLength="100" fill="none" stroke="#342931" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="100" stroke-dashoffset="100"/>
              <g clip-path="url(#${id}-fields)">${boxes.map((label, index) => {
                const x = 63 + index * 94;
                return `<g data-shot="fold" data-x="${x}"><rect x="${x}" y="172" width="84" height="42" fill="#baae93" fill-opacity=".56" stroke="#746654" stroke-width=".9"/><path d="M${x + 11} 202h62" stroke="#8d7c63"/><text x="${x + 42}" y="191" text-anchor="middle" fill="#524939" font-size="10">${label}</text></g>`;
              }).join('')}<path data-shot="foldMarks" d="M63 214h84m10 0h84m10 0h84m10 0h84" stroke="#927c5e" stroke-opacity=".55"/></g>
            </g>
            <g>
              <rect x="47" y="261" width="310" height="89" rx="3" fill="#d1c9ae" stroke="#a09578" transform="rotate(1 205 311)"/>
              <text x="62" y="282" font-size="12" fill="#3e413a">正式五方注销单 · 核验存根</text>
              ${official.map(([label, value], i) => `<rect x="${59 + i * 58}" y="291" width="53" height="43" fill="${i > 2 ? '#d9d1b6' : '#a79e87'}" fill-opacity=".45" stroke="#8f846c"/><text x="${85 + i * 58}" y="306" fill="#554c3c" text-anchor="middle" font-size="10">${label}</text><text x="${85 + i * 58}" y="324" fill="#855043" text-anchor="middle" font-size="10">${value}</text>`).join('')}
            </g>
            <g transform="rotate(9 420 300)">
              <path d="M386 248l14 16 17-1 11-19" fill="none" stroke="#385263" stroke-width="8"/>
              <rect x="372" y="258" width="97" height="87" rx="6" fill="url(#${id}-badge)" stroke="#7e9695"/>
              <rect x="404" y="262" width="32" height="5" rx="2.5" fill="#121e26"/>
              <path d="M383 276h74v56h-74z" fill="none" stroke="#a8b8ae" stroke-opacity=".32"/>
              <text x="391" y="295" fill="#aabcbd" font-size="9">实体工牌</text>
              <text x="391" y="310" fill="#c9d4cf" font-size="12">000000</text>
              <rect x="387" y="317" width="63" height="13" rx="2" fill="#29382e"/>
              <circle data-shot="indicator" cx="393" cy="324" r="2.7" fill="#9ad5a4"/>
              <text data-shot="protection" x="421" y="327" text-anchor="middle" fill="#b8ddb0" font-size="8">在册保护</text>
            </g>
            <g>
              <rect x="496" y="38" width="228" height="305" rx="5" fill="#0e1c23" fill-opacity=".94" stroke="#536a74"/>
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
          folds.forEach((slot, index) => {
            const collapse = ease(time, 965 + 16 * index, 1132 + 16 * index);
            const x = Number(slot.getAttribute('data-x')) + 42;
            attr(slot, 'transform', `translate(${x} 193) scale(${1 - .94 * collapse} ${1 - .98 * collapse}) translate(${-x} -193)`);
            opacity(slot, 1 - collapse);
          });
          opacity(foldMarks, ease(time, 975, 1070) * (1 - ease(time, 1110, 1320)));
          const alive = time < 995;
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
            <clipPath id="${id}-light"><path d="M17 19H743V269H17z"/></clipPath>
            <linearGradient id="${id}-shadow" x2="1" y2=".5"><stop stop-color="#162d2f" stop-opacity="0"/><stop offset=".48" stop-color="#172d31" stop-opacity=".62"/><stop offset=".94" stop-color="#13252d" stop-opacity=".43"/><stop offset="1" stop-color="#152b31" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}-sun" x2=".7" y2="1"><stop stop-color="#f2e1a9" stop-opacity=".7"/><stop offset="1" stop-color="#f0cc80" stop-opacity=".08"/></linearGradient>
            <linearGradient id="${id}-floor" x2="0" y2="1"><stop stop-color="#1a2821" stop-opacity="0"/><stop offset="1" stop-color="#0b170e"/></linearGradient>
            <linearGradient id="${id}-pot" x2="1" y2="1"><stop stop-color="#9ea89a"/><stop offset=".52" stop-color="#5c7466"/><stop offset="1" stop-color="#203b37"/></linearGradient>
            <linearGradient id="${id}-water" x2=".9" y2="1"><stop stop-color="#d3e3c4"/><stop offset=".55" stop-color="#adcdb6"/><stop offset="1" stop-color="#6a9c8f"/></linearGradient>
          </defs>
          <rect width="760" height="382" fill="#203a28"/>
          ${photo('glasshouse.webp', 0, 0, 760, 382)}
          <path d="M0 0h760v44H0z" fill="#14251f" opacity=".34"/>
          <rect data-shot="ambient" width="760" height="382" fill="#253f40" opacity=".13"/>
          <g clip-path="url(#${id}-light)">
            <path data-shot="sun" d="M32 0h130l151 256-70 27Z" fill="url(#${id}-sun)"/>
            <g data-shot="shade">
              <path d="M-110 0H92l213 251H65Z" fill="url(#${id}-shadow)"/>
              <path d="M-68 0h19l198 260h-22zM-14 0H5l198 260h-22zM42 0h15l199 260h-18zM-33 50l170-9 10 12-170 9zm39 59 172-11 12 14-173 14zm50 69 178-14 10 13-178 15z" fill="#132523" opacity=".27"/>
            </g>
          </g>
          <path d="M0 257q360 55 760 20v105H0z" fill="url(#${id}-floor)"/>
          <g aria-label="水柱与翻书人保持静止">
            <ellipse cx="221" cy="334" rx="176" ry="27" fill="#0d1b14" opacity=".65"/>
            <path d="M62 268l220-13 15 11-224 15zm13 16 209-13 12 10-211 13zm-6 13 223-11 16 12-227 13z" fill="#67523d" stroke="#937450"/>
            <path d="M82 308l1 38m203-46 4 37M75 279l6 30m209-43 7 33" stroke="#29382b" stroke-width="7"/>
            <path d="M92 282l162-9m-164 27 175-9m-160-14 20-1" stroke="#ac8859" stroke-opacity=".45"/>
            <g stroke="#293f38" stroke-width="1.2">
              <path d="M153 220q13-17 38-14l27 18-12 53-44 9-19-15z" fill="#5b6354"/>
              <path d="M154 269q19-5 42 2l20 28-29 6-20-18-12 23-33-2 9-14z" fill="#3d554e"/>
              <path d="M172 299l10 34h-15l-15-23m56-14 9 34-14 3-19-30" fill="#2f4341"/>
              <path d="M165 331h18l8 8-34 2-1-5zm37 1 15-1 13 8h-32z" fill="#242f2a"/>
              <path d="M150 220q-10-9-7-32t25-24q15 2 21 16l-4 8 6 14-9 5-8 1-6 15z" fill="#a78a67"/>
              <path d="M143 203q-14-38 15-44 20-4 31 16-8-1-11 6-8 4-13 2l-8 6-4 18z" fill="#2d3631" stroke="#334239"/>
              <path d="M162 231l16 21 35-2 2 10-47 7-16-23" fill="#6c7161"/>
              <path d="M206 245l12-9 9 4-4 9-11 5m-4 6 8 4 8-4 4-7-14 1" fill="#ae9572"/>
              <path d="M215 249l10-13 24-1-14 22-15 5-13-6z" fill="#c3bc98"/>
              <path d="M216 252q13-13 11-30 7 12 6 24l-12 14-3-4" fill="#e0d5b3" stroke="#83856b"/>
              <path d="M228 256l11-13m-12 15 12-11" fill="none" stroke="#7e815f" stroke-width=".8"/>
            </g>
            <g>
              <ellipse cx="386" cy="324" rx="65" ry="20" fill="#0f1b13" opacity=".73"/>
              <path d="M376 302h66l-11 35h-45z" fill="#5b4934" stroke="#796650"/><ellipse cx="409" cy="303" rx="34" ry="10" fill="#282f23" stroke="#9c825c"/>
              <path d="M406 301q-6-22-25-29m29 30q5-24 23-30m-26 29q4-31 1-48" stroke="#566852" fill="none"/>
              <path d="M379 271q16-5 22 17-17 0-22-17m53-1q14-11 19 2-15 13-27 14m-18-33q13 4 5 23-11-12-5-23" fill="#536a3d" stroke="#72845b"/>
              <path d="M307 248q-29-33-11-43 19-10 43 27" fill="none" stroke="#879a8a" stroke-width="7"/>
              <path d="M304 237l27-17 23 38-10 12-39 5-13-14z" fill="url(#${id}-pot)" stroke="#a0ab99"/><path d="M343 246l24-17 19 6-4 9-13-4-17 16" fill="url(#${id}-pot)" stroke="#889b8a"/><path d="M305 239l28-17" stroke="#bbc5a7" stroke-width="2"/>
              <path d="M383 239q17 11 22 26t5 24" fill="none" stroke="url(#${id}-water)" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>
              <path d="M391 246q15 13 15 25m2 5 1 4" fill="none" stroke="#eef2dc" stroke-width=".8" stroke-linecap="round"/>
              <ellipse cx="411" cy="294" rx="1.55" ry="3.5" fill="#cde4cf"/><circle cx="413" cy="300" r="1.3" fill="#a8d1b5"/>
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
        const ambient = shot('ambient');
        const clock = shot('clock');
        const delta = shot('delta');
        const sunClock = shot('sunClock');
        const pad = (value) => String(value).padStart(2, '0');
        return (p) => {
          const elapsed = range(p * 2440, 180, 2180);
          translate(shade, 486 * elapsed - 16, 0);
          translate(sun, 378 * elapsed - 36, 0);
          opacity(ambient, .09 + .15 * elapsed);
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

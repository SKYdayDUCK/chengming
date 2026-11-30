(() => {
  "use strict";

  const ink = "#423e37";
  const dim = "#93a497";
  const green = "#b9d4b9";
  const mono = "Consolas, monospace";
  const sans = "'Microsoft YaHei', 'PingFang SC', sans-serif";
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const span = (value, from, to) => clamp((value - from) / (to - from));
  const smooth = (value) => value * value * (3 - 2 * value);
  const ease = (value, from, to) => smooth(span(value, from, to));
  const opacity = (element, value) => element.setAttribute("opacity", value.toFixed(3));
  const move = (element, x, y) => element.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  const by = (root, part) => root.querySelector(`[data-pt="${part}"]`);
  const safe = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
  const line = (x, y, text, size = 16, fill = ink, options = "") =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${options}>${safe(text)}</text>`;
  const numeric = (x, y, text, size = 16, fill = dim, options = "") =>
    line(x, y, text, size, fill, `font-family="${mono}" ${options}`);

  function desk(seed, dark = false) {
    const fibers = Array.from({ length: 160 }, (_, index) => {
      const x = ((index * 83.47 + seed * 31) % 750).toFixed(1);
      const y = ((index * 29.19 + seed * 8) % 382).toFixed(1);
      const length = 3 + index % 15;
      return `<path d="M${x} ${y}h${length}" opacity="${index % 4 === 0 ? .17 : .07}"/>`;
    }).join("");
    return `<rect width="760" height="382" fill="${dark ? "#242924" : "#55524a"}"/>
      <path d="M0 309l760 19v54H0z" fill="#171a17" opacity=".34"/>
      <path d="M0 314l760 19M0 318l760 19" stroke="#aa9f85" opacity=".14"/>
      <g stroke="${dark ? "#a3a18a" : "#e1d5ab"}" stroke-width=".7">${fibers}</g>`;
  }

  function terminal(seed, title, address, body) {
    const grilles = Array.from({ length: 15 }, (_, index) =>
      `<path d="M${565 + index * 5} 345v8"/>`).join("");
    return `<g font-family="${sans}">
      ${desk(seed, true)}
      <path d="M63 25H697L717 49V350L693 370H65L42 352V51Z" fill="#111611"/>
      <rect x="43" y="23" width="674" height="339" rx="15" fill="#343a32" stroke="#666e5e" stroke-width="2"/>
      <path d="M62 35H697L708 48V333H53V49Z" fill="#1d241e" stroke="#111711" stroke-width="2"/>
      <rect x="68" y="49" width="624" height="275" rx="4" fill="#132019" stroke="#070e09" stroke-width="3"/>
      <rect x="70" y="51" width="620" height="33" fill="#26362c"/>
      <path d="M70 83.5H690" stroke="#4b6151"/>
      ${line(86, 73, title, 17, green, 'font-weight="600"')}
      ${numeric(677, 72, address, 12, "#a4b7a7", 'text-anchor="end"')}
      ${body}
      <path d="M56 333H704" stroke="#6a7061" opacity=".44"/>
      <circle cx="78" cy="347" r="3" fill="#819a69"/>
      <circle cx="78" cy="347" r="6.5" fill="none" stroke="#171d16"/>
      ${numeric(94, 352, "INTRANET", 10, "#a5aa95", 'letter-spacing="1.2"')}
      <g stroke="#171d17" stroke-width="2">${grilles}</g>
      <path d="M667 344h25v8h-25z" fill="#262d24" stroke="#555c4c"/>
    </g>`;
  }

  const signature = "M257 205q18-9 39-7m-23-13q4 13-6 32m7-15 20 12m-3-23q11 2 22-3m-17 1q-3 10-10 20m9-10 17 8m-32 5q19-1 33 2m3-16q13-9 38-10m-28-4q2 20-11 36m17-22q1 9-2 15m9-15 8 12m-1-29q4 16 0 30m-9 4q22-3 39-12m-15-15q11 2 20-1m-14-9q4 11-2 27m5-8 15 5m-30 9q23 2 42-9m-9 10q9 0 25-11 11-9 21-8 9 0 7 3";

  const copyForms = {
    asset: { title: "工位资产签收联", number: "A-17 / 02", subject: "A-17 工位资产" },
    visitor: { title: "访客双联登记凭条", number: "VISITOR / 02", subject: "访客姓名比对", timeLabel: "登记姓名" },
    meal: { title: "食堂双联签收小票", number: "CA-05 / 02", subject: "餐食签收", first: "12:06:00", second: "12:06:14" },
    "dining-pair": { title: "食堂双联签收小票", number: "CA-07 / 02", subject: "夜宵签收", timeLabel: "出票时间", first: "首联 · 00:18", second: "副联 · 00:18" }
  };

  function makeCopy(g, { seed = .5, variant, text } = {}) {
    const skew = (seed - .5) * 1.3;
    const form = Object.hasOwn(copyForms, variant) ? copyForms[variant] : {};
    const visitorName = Array.from(text || "本人").slice(0, 16).join("");
    const first = variant === "visitor" ? `首联 · ${visitorName}` : form.first || "2026-11-30  17:14:08";
    const second = variant === "visitor" ? `副联 · ${visitorName}` : form.second || "2026-12-01  17:14:08";
    g.innerHTML = `<g font-family="${sans}">
      ${desk(seed)}
      <g transform="rotate(${skew - 3} 391 202)">
        <rect x="154" y="65" width="468" height="270" fill="#292a24" opacity=".5"/>
        <rect x="143" y="59" width="467" height="268" fill="#62727c" stroke="#343f49"/>
        <rect x="139" y="52" width="467" height="270" fill="#c0c8c3" stroke="#697b7a"/>
        <path d="M155 75H589M561 286h28M561 297h28M561 308h28" fill="none" stroke="#7a8d8b"/>
      </g>
      <g transform="rotate(${skew} 380 191)">
        <rect x="129" y="44" width="474" height="274" fill="#25261f" opacity=".4"/>
        <rect x="122" y="37" width="473" height="274" fill="#d9d0ba" stroke="#988d76"/>
        <path d="M123 38H594V78H123Z" fill="#e8dfc7"/>
        <path d="M135 47h447v252H135zM136 88h446M136 113h446M136 154h446M136 229h446M136 272h446M230 113v159" fill="none" stroke="#9a927d" stroke-width="1"/>
        <path d="M135 231h449M135 275h449" fill="none" stroke="#f5ebd2"/>
        ${line(147, 76, form.title || "双联签收凭条", 23, ink, 'font-weight="700"')}
        ${numeric(463, 74, form.number || "NO. 87-C · 017", 14, "#60594c")}
        ${line(148, 141, "交接事项", 16)}
        ${line(250, 141, form.subject || "工单已交接", 19)}
        ${line(148, 199, "签收笔迹", 16)}
        ${variant === "dining-pair" ? line(466, 199, "工号 ______", 14) : ""}
        ${line(148, 254, form.timeLabel || "签收时刻", 16)}
        ${numeric(250, 254, first, 17, "#34404c")}
        <g data-pt="copy" opacity="0">
          <path d="${signature}" transform="translate(2 2)" fill="none" stroke="#254363" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".17"/>
          <path d="${signature}" transform="translate(2 2)" fill="none" stroke="#1b446d" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
          ${numeric(252, 289, second, 17, "#1c4067")}
        </g>
        <path data-pt="sign" d="${signature}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" fill="none" stroke="#242929" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>`;
    const sign = by(g, "sign");
    const copy = by(g, "copy");
    return (progress) => {
      sign.setAttribute("stroke-dashoffset", 1 - ease(progress, .03, .38));
      opacity(copy, ease(progress, .57, .96));
    };
  }

  function localTimestamp(date) {
    const pad = (value, digits = 2) => String(value).padStart(digits, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
  }

  const punchForms = {
    received: ["员工食堂", "餐食异常接收联", "异常餐食上报", "食堂当班窗口", "待接收", "接收登记完成", "已接收", "03 / 01"],
    "empty-tray": ["员工食堂", "空盘归还联", "餐牌核对", "B1 夜宵窗口", "待回收", "餐盘回收完成", "未扣餐费", "CA-06 / 01"],
    "canteen-access": ["员工食堂", "餐区门禁留档", "侧门越线", "食堂当班窗口", "待归档", "归档登记完成", "行政留档", "CA-01 / 01"],
    "canteen-late": ["员工食堂", "清场滞留留档", "结束铃后未离席", "食堂当班窗口", "待归档", "归档登记完成", "行政留档", "CA-08 / 01"],
    "personnel-cleared": ["员工服务中心", "人事业务签收联", "本人手续复核", "人事承办柜台", "待核验", "复核签收完成", "已核验", "HR-016 / 01"],
    "personnel-waived": ["行政合规中心", "违规豁免核销回执", "本人一次核销", "员工合规终端", "待提交", "指定留档已核销", "官方豁免已核销", "EHR-025 / 01"],
    "personnel-quota": ["行政合规中心", "低危工作异常调令", "P8 月度配额核对", "合规审核台账", "本月尚未用", "本月配额已用", "", "MG-021 / 01"]
  };

  function makePunch(g, { seed = .5, variant = "" } = {}) {
    const form = Object.hasOwn(punchForms, variant) ? punchForms[variant] : null;
    const [issuer, title, issue, department, pendingLabel, doneLabel, stampLabel, serial] = form ||
      ["行政合规中心", "行为留档通知单", "超时登记", "行政合规中心", "待归档", "归档登记完成", "行政留档", "AC-019 / 01"];
    const useStamp = form ? Boolean(stampLabel) : /章|印|stamp|留档/.test(variant);
    const stampColor = variant === "personnel-waived" ? "#80521b" : "#762c34";
    const turn = (seed - .5) * 2.4;
    const timestamp = localTimestamp(new Date());
    const page = "M109 48H638V331H109Z";
    const hole = "M531 244a12 12 0 1 0 24 0 12 12 0 1 0-24 0Z";
    const handle = useStamp ? `<g transform="rotate(-8 520 245)">
      <rect x="413" y="209" width="205" height="54" rx="3" fill="#562b29" stroke="#a45c51"/>
      <path d="M449 209v-19q0-13 15-15h102q15 2 15 15v19" fill="#733b37" stroke="#ad6256"/>
      <path d="M421 240H608M476 188h80" stroke="#c47d6b" opacity=".55"/>
      <rect x="419" y="250" width="191" height="10" fill="#2e1c1b"/>
    </g>` : `<g transform="rotate(-14 543 244)">
      <path d="M530 250h136q14 0 19 10v16H530q-8 0-8-10v-6q0-10 8-10Z" fill="#222625" stroke="#778076"/>
      <path d="M533 252h118v6H534q-6-1-1-6Z" fill="#626c5e"/>
      <path d="M536 228h119v19H535q-9 0-9-9t10-10Z" fill="#25201e" stroke="#3c3b34"/>
      <path d="M534 204h123q25 0 25 21v12H534q-12 0-12-14v-7q0-12 12-12Z" fill="#69312e" stroke="#9e6053" stroke-width="2"/>
      <path d="M535 211h119q13 0 17 8l-136 4q-8 0 0-12Z" fill="#8c534a"/>
      <path d="M536 231h106M541 215h86" stroke="#ba7667" stroke-opacity=".46"/>
      <circle cx="653" cy="232" r="5" fill="#323a33" stroke="#a1a396"/>
      <path d="M537 244v13m10-13v13" stroke="#a4a99a" stroke-width="3"/>
    </g>`;
    g.innerHTML = `<g font-family="${sans}">
      ${desk(seed)}
      <g data-pt="shake">
        <g transform="rotate(${turn} 380 191)">
          <rect x="118" y="59" width="530" height="282" fill="#20221d" opacity=".5"/>
          <path data-pt="sheet" d="${page}" fill="#ddd4bf" fill-rule="evenodd" stroke="#ab9f86"/>
          <path d="M126 62H620V107H126Z" fill="#ece2ca"/>
          <path d="M126 109h494M126 158h494M126 210h494M126 275h494M126 313h494M237 110v165" fill="none" stroke="#a59a84"/>
          ${line(140, 95, issuer, 22, ink, 'font-weight="700"')}
          ${line(318, 95, title, 22, ink, 'font-weight="700"')}
          ${line(142, 141, "事项", 17)}
          ${line(260, 141, issue, 21)}
          ${line(142, 194, "处理单位", 17)}
          ${line(260, 194, department, 18)}
          ${line(142, 250, "单据状态", 17)}
          ${line(260, 250, pendingLabel, 22, "#474239", 'data-pt="pending"')}
          ${line(260, 250, doneLabel, 22, "#6b292e", 'data-pt="done" opacity="0"')}
          ${numeric(143, 298, serial, 15, "#675f50")}
          <g data-pt="mark" opacity="0">${useStamp ? `
            <g transform="rotate(-8 520 245)" fill="${stampColor}">
              <rect x="414" y="217" width="203" height="59" rx="2" fill="none" stroke="${stampColor}" stroke-width="2.6"/>
              <path d="M424 247h186m-175-29h12m51 55h14m46-54h19" fill="none" stroke="${stampColor}" stroke-width=".8"/>
              ${line(515, 241, stampLabel, 20, stampColor, 'text-anchor="middle" font-weight="700" letter-spacing="4"')}
              ${numeric(515, 263, timestamp, 12, stampColor, 'text-anchor="middle"')}
            </g>` : `
              <circle cx="543" cy="244" r="14" fill="none" stroke="#9c8d72" stroke-width="1.3" stroke-dasharray="18 7 28 2"/>
              <path d="M534 235q8-8 15-3m-17 16q4 8 12 8" fill="none" stroke="#e9e0cb" stroke-width="1.4"/>
              <g data-pt="disc"><ellipse cx="543" cy="244" rx="10.5" ry="10.5" fill="#c7bca0" stroke="#a79779"/></g>`}
          </g>
        </g>
        <g data-pt="handle">${handle}</g>
      </g>
    </g>`;
    const sheet = by(g, "sheet");
    const pending = by(g, "pending");
    const done = by(g, "done");
    const mark = by(g, "mark");
    const machine = by(g, "handle");
    const shake = by(g, "shake");
    const disc = by(g, "disc");
    return (progress) => {
      const press = ease(progress, .08, .47);
      const release = ease(progress, .53, .95);
      const struck = progress >= .47;
      const impact = span(progress, .47, .47 + 80 / 1350);
      move(machine, 154 * (1 - press) + 161 * release, -148 * (1 - press) - 158 * release);
      move(shake, struck ? Math.sin(impact * 12) * (1 - impact) * 3.1 : 0, struck ? (1 - impact) * 1.8 : 0);
      sheet.setAttribute("d", struck && !useStamp ? page + hole : page);
      opacity(pending, struck ? 0 : 1);
      opacity(done, struck ? 1 : 0);
      opacity(mark, struck ? .91 : 0);
      if (disc) {
        const fall = span(progress, .48, .78);
        disc.setAttribute("transform", `translate(${543 + fall * 33} ${244 + fall * fall * 70}) rotate(${fall * 74}) scale(1 ${1 - fall * .6}) translate(-543 -244)`);
      }
    };
  }

  const overwriteFields = {
    attendance: ["员工考勤终端", "考勤服务 / 交班查询", "上期未签退", "并入今日"],
    song: ["员工服务台账", "实物签收 / 宋巡记录", "茶具台账", "13F 门禁空白"],
    job: ["招聘发布终端", "岗位发布 / 招聘目录", "餐饮与行政", "13F 茶歇运维"],
    booking: ["会议预约终端", "会议空间 / 占用记录", "释放待确认", "占用确认 × 2"],
    auditorium: ["礼堂场务终端", "场务服务 / 散场记录", "已闭馆", "椅位待清点"]
  };

  function makeOverwrite(g, { seed = .5, variant } = {}) {
    const contextual = Object.hasOwn(overwriteFields, variant);
    const [title, heading, before, after] = contextual ? overwriteFields[variant]
      : ["人员综合管理", "考勤服务  /  离楼查询", "离楼签退", "无离楼记录"];
    const count = Math.max(before.length, after.length);
    const from = Array.from(before.padEnd(count));
    const to = Array.from(after.padEnd(count));
    const slot = Math.min(57, 396 / count);
    const stagger = Math.min(.128, .68 / (count - 1));
    const cells = from.map((character, index) => {
      const x = 266 + slot * index;
      const width = slot - 6;
      return `<g>
        <rect x="${x}" y="148" width="${width}" height="61" rx="3" fill="#263a2b" stroke="#46604b"/>
        <path d="M${x + 1} 150h${width - 2}v28h${2 - width}Z" fill="#304634"/>
        <g data-pt="flip">
          ${line(x + width / 2, 190, character, Math.min(33, width - 6), "#c9dec8", 'data-pt="char" text-anchor="middle" font-weight="600"')}
        </g>
        <path d="M${x} 177.5h${width}" stroke="#111d15" stroke-opacity=".77"/>
        <path d="M${x + 1} 180.5h${width - 2}" stroke="#687963" stroke-opacity=".3"/>
      </g>`;
    }).join("");
    g.innerHTML = terminal(seed, title, "OA / 02",
      `<rect x="70" y="85" width="620" height="237" fill="#0a140e" opacity="0" data-pt="shade"/>
      <path d="M87 123H672M87 228H672M87 273H672" stroke="#415847" fill="none"/>
      ${line(89, 113, heading, 18, green)}
      ${line(89, 185, contextual ? "当前字段" : "当前业务", 18, dim)}
      ${cells}
      ${line(89, 258, contextual ? "终端编号" : "人员工号", 17, dim)}
      ${numeric(267, 260, contextual ? "OA / 02" : "018627", 20, green)}
      ${line(89, 303, "数据来源", 17, dim)}
      ${line(267, 303, contextual ? "园区内网" : "办公楼门禁接口", 17, green)}
      ${numeric(655, 304, "OA-1172", 12, dim, 'text-anchor="end"')}`);
    const pairs = [...g.querySelectorAll('[data-pt="flip"]')].map((face) => [face, by(face, "char")]);
    const shade = by(g, "shade");
    return (progress) => {
      opacity(shade, .74 * ease(progress, .18, .95));
      pairs.forEach(([face, character], index) => {
        const t = span(progress, .14 + stagger * index, .30 + stagger * index);
        const scale = Math.max(.035, Math.abs(Math.cos(t * Math.PI)));
        character.textContent = t < .5 ? from[index] : to[index];
        face.setAttribute("transform", `translate(0 178) scale(1 ${scale}) translate(0 -178)`);
      });
    };
  }

  function makeTimeout(g, { seed = .5 } = {}) {
    const start = 936 + Math.floor(seed * 40);
    const stripes = Array.from({ length: 18 }, (_, index) => {
      const x = index * 18 - 40;
      return `<path d="M${x} 55l55-55h7l-55 55Z"/>`;
    }).join("");
    g.innerHTML = terminal(seed, "消息终端", "MSG / RED",
      `<rect x="87" y="100" width="371" height="210" rx="4" fill="#222521" stroke="#755451"/>
      <rect x="87" y="100" width="371" height="210" rx="4" fill="none" stroke="#e65955" stroke-width="1" opacity="0" data-pt="red"/>
      <circle cx="115" cy="127" r="11" fill="#692e2e" stroke="#ba625d"/>
      ${line(115, 133, "!", 16, "#f1b4ad", 'text-anchor="middle" font-weight="700"')}
      ${line(135, 134, "红色确认", 20, "#dbcac2", 'font-weight="600"')}
      <rect x="102" y="147" width="171" height="58" rx="2" fill="#171515" stroke="#554644"/>
      ${numeric(113, 188, String(start), 36, "#e39189", 'data-pt="timer" letter-spacing="3"')}
      ${numeric(203, 187, "ms", 15, "#b07b75")}
      ${line(101, 231, "回复内容", 18, "#b7bdb1")}
      <rect x="102" y="241" width="340" height="54" rx="2" fill="#18221a" stroke="#65725f"/>
      ${line(117, 274, "等待回复", 19, "#a2ac9d")}
      <g data-pt="block" opacity="0">
        <svg x="103" y="242" width="338" height="52" overflow="hidden">
          <rect width="338" height="52" fill="#353936"/>
          <g fill="#595d58">${stripes}</g>
        </svg>
        ${line(272, 275, "输入锁定", 21, "#eeeee4", 'text-anchor="middle" style="paint-order:stroke" stroke="#333732" stroke-width="3"')}
      </g>
      <path d="M479 101v209" stroke="#3d4e41"/>
      ${line(498, 129, "审计日志", 19, green)}
      <path d="M497 141h172" stroke="#3d4e41"/>
      <g data-pt="audit" opacity="0">
        <path d="M497 153H668V240H497Z" fill="#241d1a" stroke="#63453b"/>
        <path d="M497 153v87" stroke="#9f5148" stroke-width="3"/>
        ${line(511, 185, "超时未复", 23, "#e5aea4", 'font-weight="600"')}
        ${line(511, 220, "只读", 16, "#bca399")}
        <path d="M627 200h16v13h-16zM631 200v-4a4 4 0 0 1 8 0v4" fill="none" stroke="#ad8b80" stroke-width="1.2"/>
      </g>`);
    const red = by(g, "red");
    const timer = by(g, "timer");
    const block = by(g, "block");
    const audit = by(g, "audit");
    return (progress) => {
      const countdown = span(progress, 0, .65);
      const elapsed = countdown === 1;
      timer.textContent = String(Math.ceil(start * (1 - countdown))).padStart(3, "0");
      opacity(red, elapsed ? .24 : .18 + (1 - Math.cos(countdown * Math.PI * 10)) * .28);
      opacity(block, elapsed ? 1 : 0);
      opacity(audit, ease(progress, .662, .83));
      move(audit, 0, 4 * (1 - ease(progress, .662, .83)));
    };
  }

  function makeWhiteDocuments(g, { seed = .5 } = {}) {
    const documents = Array.from({ length: 4 }, (_, index) => `<g data-pt="document" opacity="0">
      <rect x="155" y="97" width="418" height="162" fill="#060908" opacity=".67"/>
      <rect x="151" y="92" width="418" height="162" rx="1" fill="#fff" stroke="#a6adab"/>
      ${index === 3 ? numeric(554, 242, "018627   21:14:08", 13, "#333a37", 'text-anchor="end"') : ""}
    </g>`).join("");
    g.innerHTML = terminal(seed, "图书馆馆内检索", "LIB / 04",
      `<rect x="91" y="100" width="578" height="43" rx="1" fill="#25392d" stroke="#56725e"/>
      <path d="M117 117a6 6 0 1 0 0 12 6 6 0 1 0 0-12m4 10 7 7" stroke="#8aa38e" fill="none" stroke-width="1.7"/>
      ${line(139, 129, "无编号旧建筑图集", 19, green)}
      ${line(623, 128, "检索", 17, green)}
      <path d="M92 167h576M92 208h576M92 248h576M92 288h576" stroke="#344b3b" fill="none"/>
      ${line(98, 195, "馆藏记录", 16, dim)}
      ${numeric(98, 232, "20F / 07", 15, green)}
      <svg x="70" y="84" width="620" height="238" viewBox="70 84 620 238" overflow="hidden">
        ${documents}
      </svg>`);
    const sheets = [...g.querySelectorAll('[data-pt="document"]')];
    return (progress) => {
      sheets.forEach((sheet, index) => {
        const start = .16 + index * (200 / 1500);
        const rise = ease(progress, start, start + .16);
        opacity(sheet, ease(progress, start, start + .09));
        move(sheet, index * 27 * rise, (index === 0 ? 63 : 31) * (1 - rise) + index * 17 * rise);
      });
    };
  }

  function rewindMeeting(g, seed) {
    g.innerHTML = terminal(seed, "西翼 / 会议控制联", "MEETING / 000000", `
      <path d="M89 134h582M89 197h582M89 264h582" stroke="#405747"/>
      ${line(101, 124, "外部终端", 17, dim)}
      ${line(290, 124, "全向麦 / 投屏已断开", 20, green)}
      ${line(101, 173, "室内面板", 17, dim)}
      ${line(290, 173, "等待室内回应", 20, green, 'data-pt="room-response"')}
      ${line(101, 229, "会议刻度", 17, dim)}
      <rect x="280" y="214" width="335" height="19" rx="2" fill="#243b2d" stroke="#557060"/>
      <rect x="284" y="218" width="0" height="11" rx="1" fill="#a3c5ae" data-pt="extension"/>
      ${line(101, 297, "恢复回执", 17, dim)}
      ${line(290, 297, "续时已恢复 / 000000", 19, "#d6aa75", 'data-pt="restored" opacity="0"')}`);
    const response = by(g, "room-response");
    const extension = by(g, "extension");
    const restored = by(g, "restored");
    return progress => {
      const returned = ease(progress, .39, .86);
      response.textContent = progress < .31 ? "等待室内回应" : "本人 000000 / 驳回";
      extension.setAttribute("width", 328 * returned);
      opacity(restored, ease(progress, .73, .91));
    };
  }

  function makeRewind(g, { seed = .5, variant } = {}) {
    if (variant === "meeting-restore") return rewindMeeting(g, seed);
    const dates = ["2026-12-01", "2026-11-30", "2026-09-08", "2026-04-17", "2025-11-13", "2025-02-24", "2024-12-02", "2024-09-21", "2023-10-06", "2023-02-11", "2022-08-14", "2022-03-26", "2021-10-02", "2021-05-00", "2021-05-00", "2021-05-00"];
    const at = 13;
    const rows = Array.from({ length: 4 }, (_, index) => `<g data-pt="history" transform="translate(0 ${46 * index})">
      <rect x="0" y="0" width="548" height="46" fill="#284030" fill-opacity="${index % 2 ? .27 : .45}"/>
      <path d="M0 45.5h548" stroke="#3c5746"/>
      ${numeric(14, 30, dates[index], 23, green, 'data-pt="date"')}
      ${numeric(228, 30, "018627", 22, green, 'data-pt="worker"')}
      ${line(408, 30, "提交", 18, dim, 'data-pt="operation"')}
    </g>`).join("");
    g.innerHTML = terminal(seed, "档案提交日志", "ARC / 21",
      `<rect x="87" y="98" width="548" height="39" fill="#253729"/>
      ${line(101, 123, "提交日期", 17, dim)}
      ${line(315, 123, "操作工号", 17, dim)}
      ${line(495, 123, "动作", 17, dim)}
      <svg x="87" y="139" width="548" height="141" overflow="hidden">
        ${rows}
      </svg>
      <rect x="648" y="139" width="18" height="141" rx="2" fill="#18231a" stroke="#49604e"/>
      <path d="M652 145h10l-5-5Z" fill="#758c76"/>
      <path d="M652 272h10l-5 5Z" fill="#758c76"/>
      <rect x="651" y="235" width="12" height="28" rx="1" fill="#718774" data-pt="thumb"/>
      <path d="M87 285h583" stroke="#405747"/>
      ${line(91, 308, "归档接口", 16, dim)}
      ${numeric(197, 307, "ANCHOR: 2021-05-00", 16, "#d6aa75", 'data-pt="anchor" opacity="0"')}
      ${line(632, 307, "已锁定", 16, "#d6aa75", 'text-anchor="end" data-pt="locked" opacity="0"')}`);
    const history = [...g.querySelectorAll('[data-pt="history"]')].map((row) => ({
      row, date: by(row, "date"), id: by(row, "worker"), operation: by(row, "operation")
    }));
    const thumb = by(g, "thumb");
    const anchor = by(g, "anchor");
    const locked = by(g, "locked");
    return (progress) => {
      const rewind = ease(progress, .13, .78) * at;
      const stopped = rewind === at;
      const step = Math.floor(rewind);
      const fraction = rewind - step;
      history.forEach(({ row, date, id, operation }, index) => {
        const rowDate = dates[Math.min(step + index, dates.length - 1)];
        move(row, 0, 46 * (index - fraction));
        date.textContent = rowDate;
        id.textContent = stopped ? "000000" : String(18627 - (step + index) * 237 + index * 4).padStart(6, "0");
        operation.textContent = stopped ? "只读" : "提交";
        date.setAttribute("fill", stopped ? "#e2be91" : green);
      });
      thumb.setAttribute("y", 235 - 85 * rewind / at);
      opacity(anchor, stopped ? 1 : 0);
      opacity(locked, stopped ? 1 : 0);
    };
  }

  Object.assign(window.CMClips ||= {}, {
    A3: {
      title: "蓝黑复写重影透印",
      code: "A3", duration: 1600, viewport: "112 30 500 312",
      description: "黑色签名落笔后约 0.3 秒，纸背洇出一模一样的蓝黑笔迹，两行时间相差一天。",
      action: "签收",
      frames: [0, .68, 1],
      captions: ["双联凭条等待签收。", "第一层笔迹已经落定，纸背开始透蓝。", "复写笔锋向右下偏 2 像素，时间戳晚一天。"],
      mount: makeCopy
    },
    A4: {
      title: "红色行政注销/留档打孔",
      code: "A4", duration: 1350, viewport: "98 45 558 301",
      description: "行政器具从单据右上角压下，状态栏留下镂空圆孔或带本机时间戳的留档章。",
      action: "登记留档",
      frames: [0, .5, 1],
      captions: ["行为留档通知单等待登记。", "行政器具压入单据状态栏。", "状态栏留下留档标记。"],
      mount: makePunch
    },
    B1: {
      title: "字段逐格覆写接管",
      code: "B1", duration: 1470, viewport: "69 77 622 246",
      description: "业务字段逐格翻牌，从「离楼签退」改写为「无离楼记录」，页面版式保持原位。",
      action: "查询离楼",
      captions: ["人员综合管理显示「离楼签退」。", "当前业务从左到右逐格翻转。", "终端停在「无离楼记录」。"],
      mount: makeOverwrite
    },
    B2: {
      title: "红叹号倒计时锁死",
      code: "B2", duration: 1450, viewport: "75 89 608 232",
      description: "消息弹窗的毫秒提示归零，斜纹覆盖输入框，右侧写入只读审计日志。",
      action: "打开红色确认",
      frames: [0, .64, 1],
      captions: ["红色确认仍可回复。", "边框呼吸，毫秒提示接近归零。", "输入锁定，审计日志记为「超时未复」。"],
      mount: makeTimeout
    },
    B3: {
      title: "纯白文档溢屏遮蔽",
      code: "B3", duration: 1500, viewport: "71 84 617 241",
      description: "检索框弹出纯白文档，再隔 0.2 秒依次右下叠出三层，底角只露出工号和检索时间。",
      action: "检索旧图集",
      captions: ["终端已输入无编号旧建筑图集。", "空白文档从搜索框弹出，开始层叠。", "最上层文档的底角留有检索工号与时刻。"],
      mount: makeWhiteDocuments
    },
    B4: {
      title: "时间轴反向卷回",
      code: "B4", duration: 1600, viewport: "77 91 605 225",
      description: "档案滚动条急退，年份从 2026 倒卷，最终所有行定格在 2021-05-00 与 000000。",
      action: "调阅提交日志",
      captions: ["档案提交日志位于 2026 年。", "时间轴急速倒卷，记录换成旧批次。", "日期锁在 2021-05-00，操作工号全部归零。"],
      mount: makeRewind
    }
  });
})();

(() => {
  "use strict";

  const definitions = `
  <defs>
    <linearGradient id="stage-bg" x2=".65" y2="1">
      <stop stop-color="#f4f7fd"/><stop offset="1" stop-color="#dce5f2"/>
    </linearGradient>
    <linearGradient id="device" x2="0" y2="1">
      <stop stop-color="#d7dce6"/><stop offset=".55" stop-color="#adb8ca"/><stop offset="1" stop-color="#758399"/>
    </linearGradient>
    <linearGradient id="heat-paper" x2=".16" y2="1">
      <stop stop-color="#aaa79b"/><stop offset=".13" stop-color="#ede9dd"/><stop offset=".57" stop-color="#f8f5ea"/><stop offset="1" stop-color="#ece8da"/>
    </linearGradient>
    <linearGradient id="receipt-paper" x2=".86" y2="1">
      <stop stop-color="#faf9f4"/><stop offset="1" stop-color="#e5e5dc"/>
    </linearGradient>
    <linearGradient id="case-metal" x2="0" y2="1">
      <stop stop-color="#596c81"/><stop offset=".22" stop-color="#b3c3cf"/><stop offset=".74" stop-color="#8195a4"/><stop offset="1" stop-color="#536478"/>
    </linearGradient>
    <linearGradient id="museum-light" x2=".15" y2="1">
      <stop stop-color="#b1c5d3"/><stop offset=".59" stop-color="#647f90"/><stop offset="1" stop-color="#263b48"/>
    </linearGradient>
    <linearGradient id="case-glare" x2=".9" y2="1">
      <stop stop-color="#fff" stop-opacity=".46"/><stop offset=".67" stop-color="#bde8ff" stop-opacity=".04"/><stop offset="1" stop-color="#d3efff" stop-opacity=".23"/>
    </linearGradient>
    <linearGradient id="block-light" x2=".8" y2="1">
      <stop stop-color="#e7f1f3"/><stop offset="1" stop-color="#6e8998"/>
    </linearGradient>
    <radialGradient id="ink-bloom">
      <stop stop-color="#521a20" stop-opacity=".95"/><stop offset=".64" stop-color="#591922" stop-opacity=".79"/><stop offset="1" stop-color="#681a24" stop-opacity="0"/>
    </radialGradient>
    <pattern id="tile" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M0 26V0h26" fill="none" stroke="#8a9fbb" stroke-width=".55" opacity=".31"/>
    </pattern>
    <pattern id="paper-fiber" width="9" height="7" patternUnits="userSpaceOnUse">
      <path d="M1 2h1m4 3h1m-5 1h.4m4-5h.25" fill="none" stroke="#695a43" stroke-width=".35" opacity=".52"/>
    </pattern>
    <pattern id="barcode" width="11" height="25" patternUnits="userSpaceOnUse">
      <path d="M1 0v25m2.5-25v25m6-25v25" stroke="#33343b" stroke-width=".9"/><path d="M6.7 0v25" stroke="#33343b" stroke-width="2"/>
    </pattern>
    <pattern id="windows" width="10" height="9" patternUnits="userSpaceOnUse">
      <path d="M0 9V0h10" fill="none" stroke="#263e56" stroke-width="1" opacity=".58"/>
    </pattern>
    <filter id="object-shadow" x="-.2" y="-.2" width="1.4" height="1.5">
      <feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#192e50" flood-opacity=".23"/>
    </filter>
    <g id="stage-decoration">
      <rect x="-5" y="-5" width="770" height="392" fill="url(#stage-bg)"/>
      <rect x="-5" y="-5" width="770" height="392" fill="url(#tile)"/>
      <path d="M46 45V31h14m640 0h14v14M46 334v14h14m640 0h14v-14" stroke="#8c9cb4" fill="none"/>
    </g>
    <clipPath id="heat-top"><rect x="302" y="181" width="133" height="23"/></clipPath>
    <g id="heat-word" font-weight="700" font-size="29" fill="#262729">
      <text x="309" y="214">无人刷卡</text>
    </g>
    <g id="receipt">
      <rect x="175" y="43" width="410" height="288" rx="3" fill="url(#receipt-paper)" stroke="#c7c6bf"/>
      <rect x="175" y="43" width="410" height="288" rx="3" fill="url(#paper-fiber)" opacity=".31"/>
      <path d="M193 64h374m-374 73h374m-374 48h374m-374 49h374m-374 42h374m-374 31h374" stroke="#b8bbba" fill="none" stroke-dasharray="3 3"/>
      <g fill="#424952" font-family="var(--mono)" font-size="11">
        <text x="201" y="83">CHENGMING / STAFF SERVICES</text><text x="488" y="83">R–03 · 副联</text>
        <text x="201" y="159">办理事项</text><text x="465" y="159">交接记录</text>
        <text x="201" y="210">校验结果</text><text x="466" y="210">本人匹配</text>
        <text x="201" y="257">留存联次</text><text x="465" y="257">归档副联</text>
        <text x="201" y="297">CM–R03–00</text>
      </g>
      <text x="200" y="116" font-size="25" font-weight="700" fill="#243047">交接回执</text>
      <path d="M418 140v134" stroke="#c2c5c2"/>
      <rect x="467" y="285" width="87" height="14" fill="url(#barcode)"/>
      <g transform="rotate(-10 465 186)" fill="#9c3c45" stroke="#a04b52">
        <rect x="421" y="159" width="88" height="53" rx="4" fill="none" stroke-width="2"/>
        <rect x="425" y="163" width="80" height="45" rx="2" fill="none" stroke-width=".7"/>
        <text x="465" y="192" text-anchor="middle" font-size="18" font-weight="700" fill="#9c3c45" stroke="none">收讫</text>
      </g>
      <path d="M186 50v271m386-271v271" fill="none" stroke="#fff" opacity=".68"/>
    </g>
    <clipPath id="receipt-top"><path d="M160 31h445v147l-64-1-17 4-23-4-25 2-62-1-32 4-34-3-29 5-14-3-29 3-45-2-33 3-38-1z"/></clipPath>
    <clipPath id="receipt-bottom"><path d="M160 185l38 1 33-3 45 2 29-3 14 3 29-5 34 3 32-4 62 1 25-2 23 4 17-4 64 1v168H160z"/></clipPath>
    <clipPath id="pane-window"><rect x="129" y="69" width="502" height="229" rx="2"/></clipPath>
    <clipPath id="pane-a"><path d="M112 53h324l-20 60-45 39-24 49-49 25-128 1-58 18z"/></clipPath>
    <clipPath id="pane-b"><path d="M436 53h210v125l-95-22-49 13-43-21-43-35z"/></clipPath>
    <clipPath id="pane-c"><path d="M416 113l43 35 43 21 49-13 95 22v76l-67-17-84 3-42-26-106-13 24-49z"/></clipPath>
    <clipPath id="pane-d"><path d="M112 245l58-18 128-1 49-25 106 13 42 26 84-3 67 17v69H112z"/></clipPath>
    <g id="museum-scene">
      <rect x="94" y="45" width="575" height="280" fill="url(#museum-light)"/>
      <path d="M95 57l177 34h216l169-31-158 99H270z" fill="#b8cdd4" opacity=".7"/>
      <path d="M96 57l181 63v112L96 306zm570 1l-181 59v111l181 77z" fill="#4b6374" opacity=".76"/>
      <rect x="273" y="118" width="216" height="111" rx="1" fill="#718b9b"/>
      <path d="M273 119h216m-216 50h216m-216 59h216M331 119v110m49-110v110m49-110v110" stroke="#a2bac6" stroke-width="1.8" opacity=".64"/>
      <path d="M211 106v140m-35-152v168m380-155v142m32-152v170M105 124l167 26m-167 40 167-2m388-64-171 26m171 40-171-2" stroke="#c0d5df" stroke-width="1.8" fill="none" opacity=".38"/>
      <path d="M95 304l184-83h211l170 83z" fill="#415564"/>
      <path d="M101 291h555m-518-19h481m-435-19h389M270 304l59-82m-122 82 96-82m83 82-5-82m72 82-42-82m104 82-89-82" stroke="#8195a1" stroke-width=".8" fill="none" opacity=".7"/>
      <path d="M216 252l153-42 162 33-153 47z" fill="#ced8dc" stroke="#a7b7c0"/>
      <path d="M216 252l162 38v15l-162-37z" fill="#607988"/><path d="M378 290l153-47v16l-153 46z" fill="#455a6a"/>
      <path d="M244 253l139 27 121-35-137-28z" fill="#8caaab"/><path d="M286 254l115 21 65-20-116-23z" fill="#647985"/>
      <g stroke="#3f5c70" stroke-width="1">
        <path d="M311 219l42 8v37l-42-9z" fill="#bac9d0"/><path d="M353 227l29-12v38l-29 11z" fill="#8095a0"/><path d="M311 219l30-13 41 9-29 12z" fill="#e0e9e9"/>
        <path d="M355 114l51 10v129l-51-13z" fill="url(#block-light)"/><path d="M406 124l36-18v129l-36 18z" fill="#55768b"/><path d="M355 114l35-17 52 9-36 18z" fill="#e2edf0"/>
        <path d="M355 120l51 10v114l-51-12z" fill="url(#windows)"/><path d="M362 116v118m19-113v118m17-115v119M410 131l27-14m-27 26 27-14m-27 26 27-14m-27 27 27-14m-27 26 27-14m-27 26 27-14m-27 26 27-14m-27 26 27-14m-27 26 27-14" fill="none" stroke-width="1" opacity=".8"/>
        <path d="M424 199l38 7v52l-38-9z" fill="#a7b9c3"/><path d="M462 206l19-9v51l-19 10z" fill="#6a8597"/><path d="M424 199l19-10 38 8-19 9z" fill="#d6e2e3"/>
      </g>
      <path d="M357 232l48 12m-86-6 30 7m78-18 31 7m-30 5 31 7m-98-87 39 8m19 1 17-8m-17 24 17-8" stroke="#ffe7aa" stroke-width="2.3" opacity=".87"/>
      <path d="M149 71h106l-75 227h-37zM461 69h46l-76 229h-37z" fill="url(#case-glare)" opacity=".6"/>
      <path d="M178 73h402" stroke="#e2f3fc" stroke-width="4" opacity=".62"/>
    </g>
  </defs>
  <use href="#stage-decoration"/>`;
  const print = `
  <g>
    <rect x="206" y="45" width="348" height="94" rx="10" fill="url(#device)" stroke="#607187" filter="url(#object-shadow)"/>
    <path d="M212 117h336v20H212z" fill="#596678"/>
    <rect x="224" y="103" width="312" height="18" rx="4" fill="#28313b" stroke="#4f5d71" stroke-width="2"/>
    <rect x="230" y="58" width="98" height="27" rx="3" fill="#232d3b"/>
    <circle cx="244" cy="72" r="3" fill="#d7a254"/>
    <text x="254" y="76" fill="#d3e4f0" font-family="var(--mono)" font-size="11">队列 286</text>
    <g fill="#465a75" font-family="var(--mono)" font-size="9">
      <text x="454" y="73">CM / 文印终端</text>
    </g>
    <g id="heat-sheet">
      <path d="M248 111h264v211l-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4-8-4-8 4z" fill="url(#heat-paper)" stroke="#b9b5a7" filter="url(#object-shadow)"/>
      <rect x="249" y="112" width="262" height="204" fill="url(#paper-fiber)" opacity=".46"/>
      <path d="M263 152h234m-234 28h234m-234 84h234" stroke="#918d83" fill="none" stroke-dasharray="3 3"/>
      <g fill="#434547" font-family="var(--mono)" font-size="11">
        <text x="267" y="143">CHENGMING / 文印留存联</text>
        <text x="267" y="171">作业来源</text><text x="430" y="171">未分配</text>
        <text x="267" y="285">CM–P04</text><text x="437" y="285">286 / 286</text>
      </g>
      <rect x="268" y="292" width="100" height="13" fill="url(#barcode)" opacity=".73"/>
      <use href="#heat-word" clip-path="url(#heat-top)"/>
      <g id="heat-slices"></g>
      <g id="heat-threads" fill="none" stroke="#262729" stroke-linecap="round">
        <path d="M358 219q-1 12 2 29" stroke-width="2.2"/>
        <path d="M381 222q2 17 0 26" stroke-width="1.8"/>
        <path d="M394 221q1 11-1 22" stroke-width="1.3"/>
      </g>
    </g>
    <path d="M227 106h306v6H227z" fill="#222c37"/>
  </g>`;
  const tear = `
  <g>
    <rect x="144" y="35" width="472" height="305" rx="7" fill="#8698ae" opacity=".18"/>
    <rect x="157" y="42" width="446" height="289" rx="4" fill="#dce3ee" stroke="#a9b7c8"/>
    <g filter="url(#object-shadow)">
      <g id="tear-upper" clip-path="url(#receipt-top)">
        <use href="#receipt"/>
      </g>
      <g id="tear-lower" clip-path="url(#receipt-bottom)">
        <use href="#receipt"/>
        <text id="tear-digit" x="260" y="297" fill="#424952" font-family="var(--mono)" font-size="11">1</text>
      </g>
      <path id="tear-perforation" d="M175 186l23 0 33-3 45 2 29-3 14 3 29-5 34 3 32-4 62 1 25-2 23 4 17-4h44" fill="none" stroke="#666f7b" stroke-width="1.15" stroke-dasharray="1 4" stroke-linecap="round"/>
    </g>
  </g>`;
  const glass = `
  <g>
    <rect x="115" y="55" width="530" height="254" rx="5" fill="url(#case-metal)" stroke="#53687c" filter="url(#object-shadow)"/>
    <rect x="127" y="67" width="506" height="233" rx="2" fill="#273a47" stroke="#344d60" stroke-width="4"/>
    <g clip-path="url(#pane-window)">
      <g id="pane-piece-a" clip-path="url(#pane-a)"><use href="#museum-scene"/></g>
      <g id="pane-piece-b" clip-path="url(#pane-b)">
        <use href="#museum-scene"/>
        <g id="pane-reflection" opacity="0">
          <path d="M543 158q0-21 17-28l13-6v-8c-5-4-8-12-8-18 0-10 6-16 15-16 10 0 16 7 16 16 0 8-3 15-8 19v7l12 6q14 8 15 24l-34-3z" fill="#1a2d3a" stroke="#a6c1ca" stroke-width=".7" stroke-opacity=".45"/>
          <path d="M569 97q2-11 11-11m-30 67q5-17 24-22" fill="none" stroke="#bbcfd8" stroke-width="1" opacity=".42"/>
        </g>
      </g>
      <g id="pane-piece-c" clip-path="url(#pane-c)"><use href="#museum-scene"/></g>
      <g id="pane-piece-d" clip-path="url(#pane-d)"><use href="#museum-scene"/></g>
      <path id="pane-seams" d="M112 245l58-18 128-1 49-25 24-49 45-39 20-60m-20 60 43 35 43 21 49-13 95 22m-299 23 106 13 42 26 84-3 67 17" fill="none" stroke="#d9f5ff" stroke-width="1.25" opacity=".18"/>
      <path id="pane-fern" d="M512 236q12-35 49-64m-45 54 22-6-14-4m-4 0 25-7-17-6m1 5 23-8-15-7m1 6 21-8-11-5m-1 3 20-9-9-2m-44 48-7-16m12 5-6-19m13 9-4-19m12 10-3-20" fill="none" stroke="#d4e7c2" stroke-width="1.35" opacity="0"/>
    </g>
    <rect x="129" y="69" width="502" height="229" rx="2" fill="none" stroke="#b6c8d3" stroke-width="1.2"/>
    <rect x="118" y="316" width="524" height="19" rx="2" fill="#e9eff5" stroke="#bac7d6"/>
    <text x="132" y="329" fill="#415272" font-family="var(--mono)" font-size="10">展柜 03 / 沙盘玻璃侧向透光校准</text>
    <text x="603" y="329" fill="#415272" text-anchor="end" font-family="var(--mono)" font-size="11">42°</text>
  </g>`;
  const ink = `
  <g>
    <rect x="169" y="50" width="422" height="283" rx="3" fill="url(#receipt-paper)" stroke="#bfc4c6" filter="url(#object-shadow)"/>
    <rect x="170" y="51" width="420" height="281" fill="url(#paper-fiber)" opacity=".44"/>
    <path d="M191 73h378m-378 69h378m-378 37h378m-378 108h378" stroke="#bcc2c5" fill="none"/>
    <g fill="#485771" font-family="var(--mono)" font-size="11">
      <text x="202" y="97">CHENGMING / RETENTION COPY</text>
      <text x="517" y="97">A–04</text>
      <text x="202" y="165">本人签收</text>
      <text x="202" y="309">文控与信息安全组</text>
      <text x="497" y="309">归档副联</text>
    </g>
    <text x="201" y="127" fill="#26324b" font-size="22" font-weight="700">考勤留存联</text>
    <path d="M199 247h361" stroke="#aab2be" stroke-dasharray="2 3"/>
    <g id="ink-signature">
      <path d="M320 199l3 4m-18 5q-4 1-5 10m4-7q21-9 38-7l-5 8m-29 11q10-3 24-5m-12-5q4 7-1 25m0-13q-5 7-17 15m20-14q11 9 22 12M365 201q1 3 4 6m-8 9q7-7 11-7-7 9-7 19m4-11q5 2 3 8m10-17q6-10 12-10-7 8-7 17m10-15q-4 9-4 18m10-17q-3 11-3 18m-39 11q9-3 16-1 17 11 39 7" fill="none" stroke="#283041" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M398 237q13 1 18-1" fill="none" stroke="#2c2d3b" stroke-width="2.3" stroke-linecap="round"/>
    </g>
    <g id="ink-second" opacity="0"><use href="#ink-signature" x="62" y="38"/><text x="493" y="277" fill="#6a3c45" font-size="10">纸背复写</text></g>
    <text id="ink-pen-count" x="387" y="309" fill="#6a3c45" font-size="11" opacity="0">现场登记用笔 · 1 支</text>
    <ellipse id="ink-pool" cx="415" cy="237" rx="4" ry="2" fill="url(#ink-bloom)" opacity=".5"/>
    <path id="ink-trail" d="M415 237 C416 241 413 247 416 252 S419 261 418 265" fill="none" stroke="#531b24" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse id="ink-drop" cx="418" cy="266" rx="2.5" ry="3.6" fill="#601d27"/>
    <g id="ink-residue" fill="url(#ink-bloom)">
      <ellipse cx="418" cy="275" rx="5.2" ry="3.2"/><ellipse cx="427" cy="277" rx="1.7" ry="1.3"/>
    </g>
  </g>`;

  const smooth = value => {
    const x = Math.min(1, Math.max(0, value));
    return x * x * (3 - 2 * x);
  };

  function slide(element, x, y, angle = 0, cx = 380, cy = 186) {
    element.setAttribute("transform", `translate(${x} ${y}) rotate(${angle} ${cx} ${cy})`);
  }

  function mountPrint(g, {seed}) {
    g.innerHTML = definitions + print;
    const select = id => g.querySelector("#" + id);
    const sheet = select("heat-sheet");
    const defs = g.querySelector("defs");
    const letters = select("heat-slices");
    const ns = g.namespaceURI;
    const elements = [];
    for (let x = 303; x < 430; x += 3) {
      const clip = document.createElementNS(ns, "clipPath");
      clip.id = "heat-fiber-" + x;
      const box = document.createElementNS(ns, "rect");
      box.setAttribute("x", x);
      box.setAttribute("y", "204");
      box.setAttribute("width", "3.08");
      box.setAttribute("height", "63");
      clip.append(box);
      defs.append(clip);
      const holder = document.createElementNS(ns, "g");
      holder.setAttribute("clip-path", `url(#${clip.id})`);
      const slice = document.createElementNS(ns, "use");
      slice.setAttribute("href", "#heat-word");
      holder.append(slice);
      letters.append(holder);
      const distance = Math.abs(x - 367) / 60;
      const intensity = Math.max(0, 1 - distance) ** 1.15 * (.74 + .26 * Math.sin(x * .13) ** 2);
      elements.push({slice, intensity});
    }
    const threads = Array.from(select("heat-threads").children);
    return p => {
      slide(sheet, 0, 8 * smooth(p / .12));
      const sag = smooth((p - .37) / .54);
      for (const {slice, intensity} of elements) {
        const stretch = 1 + sag * intensity * (1.47 + .22 * seed);
        slice.setAttribute("transform", `translate(0 ${204 * (1 - stretch)}) scale(1 ${stretch})`);
      }
      threads.forEach((thread, index) => {
        const growth = smooth((p - .51 - index * .036) / .44);
        thread.setAttribute("opacity", growth * (.89 - index * .075));
        const origin = 216 + index * 2;
        thread.setAttribute("transform", `translate(0 ${origin * (1 - growth)}) scale(1 ${growth})`);
      });
    };
  }

  function mountTear(g, {seed, variant}) {
    g.innerHTML = definitions + tear;
    const upper = g.querySelector("#tear-upper");
    const lower = g.querySelector("#tear-lower");
    const digit = g.querySelector("#tear-digit");
    const perforation = g.querySelector("#tear-perforation");
    if (variant === "cup-receipt" || variant === "leave-receipt") {
      const leave = variant === "leave-receipt";
      const fields = {
        "R–03 · 副联": leave ? "A–04 · 副联" : "R–03 · 15:00",
        "交接回执": leave ? "休假审批与核销" : "宋巡杯具领用联",
        "交接记录": leave ? "批准 2 天" : "茶具盘点",
        "本人匹配": leave ? "审批有效" : "15:00 收讫",
        "归档副联": leave ? "扣减 3 天" : "半联 · 留存",
        "CM–R03–00": leave ? "CM–A04–00" : "CM–R03–00"
      };
      for (const field of g.querySelectorAll("#receipt text")) {
        if (Object.hasOwn(fields, field.textContent)) field.textContent = fields[field.textContent];
      }
      if (leave) digit.textContent = "3";
    }
    return p => {
      const tension = smooth((p - .08) / .27);
      const pull = smooth((p - .22) / .63);
      const drop = smooth((p - .57) / .37);
      slide(upper, -31 * pull, -8 * tension, -.9 * pull);
      slide(lower, 35 * pull, 8 * tension, (1.15 + .31 * seed) * pull);
      slide(digit, (2 + 3 * seed) * drop, 20 * drop, 7 * drop, 260, 297);
      perforation.setAttribute("opacity", 1 - pull);
    };
  }

  function mountGlass(g, {seed}) {
    g.innerHTML = definitions + glass;
    const pieces = ["a", "b", "c", "d"].map(letter => g.querySelector("#pane-piece-" + letter + " use"));
    const fern = g.querySelector("#pane-fern");
    const seams = g.querySelector("#pane-seams");
    const reflection = g.querySelector("#pane-reflection");
    return p => {
      const shift = smooth((p - .1) / .73);
      const settle = smooth((p - .63) / .35);
      const emerge = smooth((p - .72) / .26);
      slide(pieces[0], 9 * shift, -8 * shift, -.7 * shift);
      slide(pieces[1], -19 * shift + 3 * settle, 12 * shift, 1.1 * shift);
      slide(pieces[2], (28 + 5 * seed) * shift - 4 * settle, -13 * shift, -1.3 * shift);
      slide(pieces[3], -16 * shift, 10 * shift, .65 * shift);
      seams.setAttribute("opacity", .15 + .67 * shift);
      fern.setAttribute("opacity", .41 - .19 * shift);
      slide(fern, 10 * shift, -8 * shift, 3 * shift, 520, 208);
      slide(reflection, -13 * shift, 7 * shift, 2.3 * shift, 580, 112);
      reflection.setAttribute("opacity", .76 * emerge);
    };
  }

  function mountInk(g, {seed}) {
    g.innerHTML = definitions + ink;
    const select = id => g.querySelector("#" + id);
    const pool = select("ink-pool");
    const trail = select("ink-trail");
    const drop = select("ink-drop");
    const residue = select("ink-residue");
    const copy = select("ink-second");
    const count = select("ink-pen-count");
    const length = trail.getTotalLength();
    trail.setAttribute("stroke-dasharray", `${length} ${length}`);
    return p => {
      const soak = smooth((p - .1) / .27);
      const flow = smooth((p - .42) / .26);
      const fall = smooth((p - .66) / .18);
      const stain = smooth((p - .8) / .2);
      const duplicate = smooth((p - .7) / .29);
      const tip = trail.getPointAtLength(length * flow);
      pool.setAttribute("rx", 2.6 + (3.1 + seed) * soak);
      pool.setAttribute("ry", 1.2 + 1.4 * soak);
      pool.setAttribute("opacity", .22 + .65 * soak);
      trail.setAttribute("stroke-dashoffset", length * (1 - flow));
      trail.setAttribute("opacity", .82 * soak);
      drop.setAttribute("cx", tip.x);
      drop.setAttribute("cy", tip.y + 9 * fall);
      drop.setAttribute("rx", 1.2 + .65 * soak - .4 * fall);
      drop.setAttribute("ry", 1.3 + 1.5 * flow - .7 * fall);
      drop.setAttribute("opacity", .89 * (soak - stain));
      residue.setAttribute("opacity", .72 * stain);
      copy.setAttribute("opacity", .83 * duplicate);
      count.setAttribute("opacity", duplicate);
    };
  }

  Object.assign(window.CMClips ||= {}, {
    A1: {
      title: "热敏字迹熔化", code: "文印室 / CM–P04", action: "抽出热敏小票",
      viewport: "192 36 376 301", duration: 1600, frames: [0, .54, 1],
      description: "文印终端吐出一张未刷卡的热敏小票",
      captions: [
        "无人刷卡，文印机却自行吐纸。队列计数仍是 286。",
        "进纸停顿 0.4 秒。“无人刷卡”四个字的下半截沿着纸纤维往下拉。",
        "纸上留下三缕长短不齐的黑痕，票号与队列计数仍然清晰。"
      ],
      mount: mountPrint
    },
    A2: {
      title: "骑缝齿孔错位撕裂", code: "员工服务台 / R–03", action: "强制通过校验",
      viewport: "120 34 520 311", duration: 1500,
      description: "交接回执沿横向齿孔分成两联",
      captions: [
        "交接回执已印出“本人匹配”，收讫章横跨上下两联。",
        "纸沿齿孔裂开，上联向左退，下联向右错出。",
        "两半收讫章错位。下联编号的最后一位 1 掉到下一行。"
      ],
      mount: mountTear
    },
    C1: {
      title: "展罩分片折射破碎", code: "西翼企业展厅 / 展柜 03", action: "拍摄柜内倒影",
      viewport: "110 49 540 287", duration: 1660, frames: [0, .49, 1],
      description: "展柜金属外框固定，玻璃内的沙盘倒影折成四片",
      captions: [
        "取景角度对齐至 42°，玻璃内侧映出一段缺角的蕨叶。",
        "按下快门，窗角内的楼层与反光折成四片，视角各不相同。",
        "外框和铭牌完好。右上方最远的一片玻璃最后才映出柜前人影。"
      ],
      mount: mountGlass
    },
    E1: {
      title: "笔锋暗红渗墨", code: "文控归档 / A–04", action: "确认代签",
      viewport: "152 46 456 294", duration: 1600, frames: [0, .58, 1],
      description: "考勤留存联上出现两处相同笔锋的落款",
      captions: [
        "留存联上已有宋巡的签名，签收字完整可辨。",
        "末笔渗出细细的暗红墨。墨在纸纤维间停顿片刻，随后向下坠一格。",
        "纸背透出第二处相同笔锋的签名。现场登记用笔只有一支。"
      ],
      mount: mountInk
    }
  });
})();

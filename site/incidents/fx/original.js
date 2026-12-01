(() => {
  "use strict";

  const assets = new URL('../../assets/', document.currentScript.src);
  const canteenPhoto = new URL('canteen-after.webp', assets);

  const definitions = `
  <defs>
    <linearGradient id="stage-bg" x2=".65" y2="1">
      <stop stop-color="#f4f7fd"/><stop offset="1" stop-color="#dce5f2"/>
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
      <rect x="175" y="43" width="410" height="288" rx="3" fill="url(#paper-stock)" stroke="#a49c83"/>
      <rect x="175" y="43" width="410" height="288" rx="3" fill="url(#paper-fiber)" opacity=".68"/>
      <rect x="175" y="43" width="410" height="288" rx="3" fill="url(#paper-wear)" opacity=".54"/>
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
      <g transform="rotate(-10 465 186)" fill="#7a3b3f" stroke="#805754" stroke-dasharray="25 1 7 .6 46 .8">
        <rect x="421" y="159" width="88" height="53" rx="4" fill="none" stroke-width="2"/>
        <rect x="425" y="163" width="80" height="45" rx="2" fill="none" stroke-width=".7"/>
        <text x="465" y="192" text-anchor="middle" font-size="18" font-weight="700" opacity=".82" stroke="none">收讫</text>
      </g>
      <path d="M186 50v271m386-271v271" fill="none" stroke="#fff" opacity=".68"/>
    </g>
    <clipPath id="receipt-top"><path d="M160 31h445v147l-64-1-17 4-23-4-25 2-62-1-32 4-34-3-29 5-14-3-29 3-45-2-33 3-38-1z"/></clipPath>
    <clipPath id="receipt-bottom"><path d="M160 185l38 1 33-3 45 2 29-3 14 3 29-5 34 3 32-4 62 1 25-2 23 4 17-4 64 1v168H160z"/></clipPath>
    <clipPath id="pane-window"><rect x="129" y="69" width="502" height="229" rx="2"/></clipPath>
    <clipPath id="pane-a"><polygon/></clipPath>
    <clipPath id="pane-b"><polygon/></clipPath>
    <clipPath id="pane-c"><polygon/></clipPath>
    <clipPath id="pane-d"><polygon/></clipPath>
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
  function paperSet(photo, x, y, light = '#f0d6a6') {
    return `
    <defs>
      <radialGradient id="paper-set-light" cx="${x}%" cy="${y}%" r="65%"><stop stop-color="${light}" stop-opacity=".18"/><stop offset=".72" stop-color="#080e11" stop-opacity=".25"/><stop offset="1" stop-color="#050a0c" stop-opacity=".85"/></radialGradient>
      <linearGradient id="paper-bench" x2=".36" y2="1"><stop stop-color="#24292b"/><stop offset=".38" stop-color="#494942"/><stop offset=".68" stop-color="#242828"/><stop offset="1" stop-color="#12191b"/></linearGradient>
      <linearGradient id="paper-stock" x2=".26" y2="1"><stop stop-color="#cfcbaf"/><stop offset=".28" stop-color="#eee7d0"/><stop offset=".64" stop-color="#d7ceaf"/><stop offset="1" stop-color="#bcb397"/></linearGradient>
      <linearGradient id="paper-controller" x2=".23" y2="1"><stop stop-color="#68706b"/><stop offset=".26" stop-color="#414944"/><stop offset=".77" stop-color="#242e2d"/><stop offset="1" stop-color="#141b1a"/></linearGradient>
      <filter id="paper-room-blur"><feGaussianBlur stdDeviation="3.4"/></filter>
      <filter id="paper-pressure-blur"><feGaussianBlur stdDeviation="1.05"/></filter>
      <pattern id="paper-wear" width="21" height="13" patternUnits="userSpaceOnUse"><path d="M1 5h4m2-4 3 1m4 4h4m-9 4 1-.4m7 2h4" stroke="#e6d8b6" stroke-width=".48" opacity=".34"/><path d="M0 11h4m4-4 4 1m5 1h4" stroke="#191f1d" stroke-width=".48" opacity=".33"/></pattern>
    </defs>
    <rect width="760" height="382" fill="#172022"/>
    <image href="${new URL(photo, assets)}" width="760" height="382" preserveAspectRatio="xMidYMid slice" filter="url(#paper-room-blur)" opacity=".76"/>
    <rect width="760" height="382" fill="#081012" opacity=".45"/>
    <path d="M-40 119L794 96V413H-12Z" fill="url(#paper-bench)" opacity=".89"/>
    <path d="M-40 119L794 96V413H-12Z" fill="url(#paper-wear)" opacity=".28"/>
    <rect width="760" height="382" fill="url(#paper-set-light)"/>`;
  }

  const thermalEdge = 'M246 111H514V318l-9-1-4 4-12-3-8 2-13-1-5 4-7-2-9 1-8-4-12 1-8 4-8-2-11 1-7-4-14 4-7-2-9 1-5-4-9 4-12-1-13 3-11-4-10 2-7-2-11 1-9-2-11 3-12-2-9 4-18-5Z';
  const print = `
  <g>
    <defs><clipPath id="heat-feed"><rect x="204" y="111" width="353" height="271"/></clipPath></defs>
    <path d="M219 42q-11 0-16 11l-16 72q-3 15 12 21h361q13-3 13-19l-16-73q-3-12-16-12Z" fill="#101716" stroke="#27302c" filter="url(#object-shadow)"/>
    <path d="M220 43q-11 0-14 11l-11 65q-1 9 8 12h351q9-1 8-11l-12-66q-2-11-13-11Z" fill="url(#paper-controller)" stroke="#aaaa8a" stroke-opacity=".32"/>
    <path d="M220 43q-11 0-14 11l-11 65q-1 9 8 12h351q9-1 8-11l-12-66q-2-11-13-11Z" fill="url(#paper-wear)" opacity=".4"/>
    <path d="M220 49H537m-329 45h344m-345 3h347" stroke="#adb19b" stroke-width=".7" opacity=".32"/>
    <g stroke="#141d1b" stroke-width="2.6" opacity=".72"><path d="M354 60h72m-73 5h74m-75 5h76m-77 5h78m-79 5h80"/></g>
    <rect x="224" y="102" width="312" height="20" rx="4" fill="#131818" stroke="#687168" stroke-width="1.4"/>
    <rect x="230" y="58" width="102" height="27" rx="3" fill="#11191b" stroke="#7a8074" stroke-opacity=".6"/>
    <circle cx="244" cy="72" r="3" fill="#caa974"/>
    <circle cx="244" cy="72" r="5" fill="#caa974" opacity=".24" filter="url(#paper-pressure-blur)"/>
    <text x="254" y="76" fill="#bbc7b4" font-family="var(--mono)" font-size="11">队列 286</text>
    <g fill="#b3b3a0" font-family="var(--mono)" font-size="9">
      <text x="454" y="73">CM / 文印终端</text>
    </g>
    <g clip-path="url(#heat-feed)"><g id="heat-sheet">
      <path d="${thermalEdge}" transform="translate(3 5)" fill="#080c0a" opacity=".65" filter="url(#paper-room-blur)"/>
      <path d="${thermalEdge}" fill="url(#paper-stock)" stroke="#d5ccb3" stroke-width=".6"/>
      <path d="${thermalEdge}" fill="url(#paper-fiber)" opacity=".67"/>
      <path d="${thermalEdge}" fill="url(#paper-wear)" opacity=".56"/>
      <path d="M247 113h266v11q-131 30-266 4Z" fill="#594f3e" opacity=".31" filter="url(#paper-pressure-blur)"/>
      <path d="M251 128v179m258-171v174" stroke="#fff1c8" stroke-width="1.1" opacity=".36"/>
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
        <path d="M354 216q1 7 2 10q-.9 5 .6 9q-1 6 3 20" stroke-width="2.6"/>
        <path d="M378 217q1 4 .7 8q2.7 5 .6 11q1.6 3 .7 11q2.1 3 1.7 11" stroke-width="1.8"/>
        <path d="M397 216q-2 6-.6 10q-1.2 4 0 10q-2.2 4-.4 9" stroke-width="1.3"/>
      </g>
      <path id="heat-wet" d="M354 214q22 7 43 1m-40 13 2 10m21-4 1 11" stroke="#776858" stroke-width="1.5" fill="none" filter="url(#paper-pressure-blur)" opacity="0"/>
    </g></g>
    <path d="M227 105h306v7H227z" fill="#121a1a"/><path d="M230 105h299" stroke="#b6b4a0" stroke-width=".7" opacity=".4"/>
  </g>`;
  const tear = `
  <g>
    <path d="M139 33l484 9 2 299-478 12Z" fill="#080c0c" opacity=".62" filter="url(#paper-room-blur)"/>
    <path d="M144 29l471 8 3 301-474 10Z" fill="url(#paper-controller)" stroke="#797e71" stroke-width="1.1"/>
    <path d="M152 36l456 9 2 285-458 9Z" fill="url(#paper-wear)" stroke="#a3a28d" stroke-width=".7" opacity=".55"/>
    <g>
      <g id="tear-upper">
        <g clip-path="url(#receipt-top)"><use href="#receipt"/></g>
        <g id="tear-upper-edge" opacity="0"/>
      </g>
      <g id="tear-lower">
        <g clip-path="url(#receipt-bottom)">
          <use href="#receipt"/>
          <text id="tear-digit" x="260" y="297" fill="#424952" font-family="var(--mono)" font-size="11">1</text>
        </g>
        <g id="tear-lower-edge" opacity="0"/>
      </g>
      <path id="tear-perforation" d="M175 186l23 0 33-3 45 2 29-3 14 3 29-5 34 3 32-4 62 1 25-2 23 4 17-4h44" fill="none" stroke="#595149" stroke-width="1.2" stroke-dasharray="1.3 4" stroke-linecap="round"/>
    </g>
  </g>`;
  const glass = `
  <g>
    <rect x="115" y="55" width="530" height="254" rx="5" fill="url(#case-metal)" stroke="#53687c" filter="url(#object-shadow)"/>
    <rect x="127" y="67" width="506" height="233" rx="2" fill="#273a47" stroke="#344d60" stroke-width="4"/>
    <g clip-path="url(#pane-window)">
      <use href="#museum-scene"/>
      <g id="pane-piece-a" clip-path="url(#pane-a)"><use href="#museum-scene"/></g>
      <g id="pane-piece-b" clip-path="url(#pane-b)"><use href="#museum-scene"/></g>
      <g id="pane-piece-c" clip-path="url(#pane-c)"><use href="#museum-scene"/></g>
      <g id="pane-piece-d" clip-path="url(#pane-d)"><use href="#museum-scene"/></g>
      <g id="pane-shadow" opacity="0">
        <g id="pane-reflection">
          <path d="M543 158q0-21 17-28l13-6v-8c-5-4-8-12-8-18 0-10 6-16 15-16 10 0 16 7 16 16 0 8-3 15-8 19v7l12 6q14 8 15 24l-34-3z" fill="#1a2d3a" stroke="#a6c1ca" stroke-width=".7" stroke-opacity=".45"/>
          <path d="M569 97q2-11 11-11m-30 67q5-17 24-22" fill="none" stroke="#bbcfd8" stroke-width="1" opacity=".42"/>
        </g>
      </g>
      <path id="pane-fern" d="M512 236q12-35 49-64m-45 54 22-6-14-4m-4 0 25-7-17-6m1 5 23-8-15-7m1 6 21-8-11-5m-1 3 20-9-9-2m-44 48-7-16m12 5-6-19m13 9-4-19m12 10-3-20" fill="none" stroke="#d4e7c2" stroke-width="1.35" opacity="0"/>
      <foreignObject x="129" y="69" width="502" height="229" pointer-events="none">
        <div xmlns="http://www.w3.org/1999/xhtml" id="pane-fracture" style="position:relative;width:100%;height:100%;overflow:hidden"></div>
      </foreignObject>
    </g>
    <rect x="129" y="69" width="502" height="229" rx="2" fill="none" stroke="#b6c8d3" stroke-width="1.2"/>
    <rect x="118" y="316" width="524" height="19" rx="2" fill="#e9eff5" stroke="#bac7d6"/>
    <text x="132" y="329" fill="#415272" font-family="var(--mono)" font-size="10">展柜 03 / 沙盘玻璃侧向透光校准</text>
    <text x="603" y="329" fill="#415272" text-anchor="end" font-family="var(--mono)" font-size="11">42°</text>
  </g>`;
  const ink = `
  <g>
    <path d="M165 57L590 53 599 336 166 348Z" fill="#101714" opacity=".75" filter="url(#paper-room-blur)"/>
    <path d="M179 58L600 53 604 325 590 337 168 339Z" fill="#8b8979" stroke="#666e62"/>
    <path d="M169 52Q241 47 312 51L591 49 590 317Q582 326 572 334L170 335Z" fill="url(#paper-stock)" stroke="#d0c4a1" stroke-width=".7"/>
    <path d="M169 52Q241 47 312 51L591 49 590 317Q582 326 572 334L170 335Z" fill="url(#paper-fiber)" opacity=".7"/>
    <path d="M169 52Q241 47 312 51L591 49 590 317Q582 326 572 334L170 335Z" fill="url(#paper-wear)" opacity=".58"/>
    <path d="M572 333l8-15 10-1Z" fill="#b1a787" stroke="#d8caaa" stroke-opacity=".7"/>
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
    <g id="ink-second" opacity="0">
      <use href="#ink-signature" x="60.8" y="38.7" opacity=".33" filter="url(#paper-pressure-blur)"/>
      <use href="#ink-signature" x="62" y="38" opacity=".65"/>
      <text x="493" y="277" fill="#655451" font-size="10">纸背复写</text>
    </g>
    <text id="ink-pen-count" x="387" y="309" fill="#6a3c45" font-size="11" opacity="0">现场登记用笔 · 1 支</text>
    <ellipse id="ink-pool" cx="415" cy="237" rx="4" ry="2" fill="url(#ink-bloom)" opacity=".5"/>
    <path id="ink-fiber" d="M411 238q4-3 8 1m-4 1q.5 5 4 6m-4-2q-2 3 0 7m2 3-1 4m2 2 2 4" fill="none" stroke="#522b2b" stroke-width="3" opacity="0" filter="url(#paper-pressure-blur)"/>
    <path id="ink-trail" d="M415 237 C416 241 413 247 416 252 S419 261 418 265" fill="none" stroke="#531b24" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse id="ink-drop" cx="418" cy="266" rx="2.5" ry="3.6" fill="#601d27"/>
    <ellipse id="ink-glint" cx="418" cy="266" rx=".52" ry="1.15" fill="#b98378"/>
    <g id="ink-residue" fill="url(#ink-bloom)">
      <path d="M408 273q4 0 5-2 3-1 4 .4 2-2 4 1 1 2 6 2l2 1-4 .3-3 2-2-1-4 1-3-1-4 .1 2-2Z"/>
      <ellipse cx="418" cy="275" rx="5.2" ry="2.7"/><ellipse cx="427" cy="277" rx="1.7" ry="1.3"/>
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
    g.innerHTML = definitions + paperSet('print-after.webp', 49, 32) + print;
    const select = id => g.querySelector("#" + id);
    const sheet = select("heat-sheet");
    const wet = select("heat-wet");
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
      const feed = smooth((p - .06) / .22);
      slide(sheet, 0, -19 * (1 - feed), -.38 * (1 - feed));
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
      wet.setAttribute('opacity', .57 * smooth((p - .42) / .24) * (1 - smooth((p - .67) / .28)));
    };
  }

  function tearStock(g, seed) {
    const points = Array.from({length: 79}, (_, i) => {
      const x = 171 + i * (419 / 78) + Math.sin(i * 3.1 + seed) * 1.6;
      const bite = Math.sin(i * 13.7 + seed * 61);
      const y = 184 + Math.sin(i * .098 + seed) * 4.1 + bite * (i % 11 === 0 ? 4.8 : 2.5);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });
    const edge = `M${points.map(point => point.join(' ')).join('L')}`;
    const outline = offset => points.map(([x, y]) => `${x} ${y + offset}`).join('L');
    g.querySelector('#receipt-top path').setAttribute('d', `${edge}L602 30H160L160 185Z`);
    g.querySelector('#receipt-bottom path').setAttribute('d', `${edge}L602 350H160L160 185Z`);
    const strands = (sign) => points.slice(2, -2).map(([x,y], i) => {
      const dx = Math.sin(i * 8.19 + seed) * (1 + i % 3);
      const dy = sign * (1.1 + (i * 7 % 20) * .14);
      return `M${x} ${y}q${dx * .63} ${dy * .39} ${dx} ${dy}`;
    }).join('');
    const upper = g.querySelector('#tear-upper-edge');
    const lower = g.querySelector('#tear-lower-edge');
    for (const [edgeGroup, sign] of [[upper, 1], [lower, -1]]) {
      edgeGroup.innerHTML = `<path d="M${outline(sign * -1.4)}" fill="none" stroke="#534e40" stroke-opacity=".44" stroke-width="2.3"/>
        <path d="${edge}" fill="none" stroke="#eadbb8" stroke-width="1.1"/>
        <path d="${strands(sign)}" fill="none" stroke="#eee0c0" stroke-width=".55" stroke-linecap="round"/>`;
    }
    return [upper, lower, edge];
  }

  function mountTear(g, {seed, variant}) {
    g.innerHTML = definitions + paperSet('desk-late.webp', 51, 41) + tear;
    const upper = g.querySelector("#tear-upper");
    const lower = g.querySelector("#tear-lower");
    const digit = g.querySelector("#tear-digit");
    const perforation = g.querySelector("#tear-perforation");
    const [upperEdge, lowerEdge, seam] = tearStock(g, seed);
    perforation.setAttribute('d', seam);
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
      const pull = smooth((p - .25) / .47);
      const recoil = .82 * smooth((p - .62) / .24);
      const drop = smooth((p - .57) / .37);
      slide(upper, -32 * pull + 4 * recoil, -13 * pull, -2.1 * tension + .55 * recoil);
      slide(lower, 38 * pull - 3 * recoil, 15 * pull, (1.82 + .31 * seed) * tension - .51 * recoil);
      slide(digit, (2 + 3 * seed) * drop, 20 * drop, 7 * drop, 260, 297);
      perforation.setAttribute("opacity", 1 - pull);
      upperEdge.setAttribute('opacity', pull);
      lowerEdge.setAttribute('opacity', pull);
    };
  }

  function mountGlass(g, {seed, glassImpact = window.CMGlass.sampleImpact()}) {
    g.innerHTML = definitions + glass;
    const fracture = window.CMGlass.mount(g.querySelector("#pane-fracture"), {impact: glassImpact, variant: "case", size: [502, 229]});
    const letters = ["a", "b", "c", "d"];
    const pieces = letters.map(letter => g.querySelector("#pane-piece-" + letter + " use"));
    const shadow = g.querySelector("#pane-shadow");
    const fern = g.querySelector("#pane-fern");
    const reflection = g.querySelector("#pane-reflection");
    const paneRight = {x: 502, y: 0};
    let closest = Infinity;
    fracture.sectors.forEach((sector, index) => {
      const letter = letters[index];
      g.querySelector("#pane-" + letter + " polygon").setAttribute("points", sector.map(({x, y}) => `${129 + x},${69 + y}`).join(" "));
      const distance = Math.min(...sector.map(({x, y}) => Math.hypot(x - paneRight.x, y - paneRight.y)));
      if (distance < closest) {
        closest = distance;
        shadow.setAttribute("clip-path", `url(#pane-${letter})`);
      }
    });
    return p => {
      const shift = smooth((p - .24) / .58);
      const settle = smooth((p - .63) / .35);
      const emerge = smooth((p - .72) / .26);
      slide(pieces[0], 8 * shift, -6 * shift, -.7 * shift);
      slide(pieces[1], -14 * shift + 3 * settle, 10 * shift, 1.1 * shift);
      slide(pieces[2], (19 + 5 * seed) * shift - 4 * settle, -9 * shift, -1.3 * shift);
      slide(pieces[3], -11 * shift, 8 * shift, .65 * shift);
      fracture.render((p - .15) / .62);
      fern.setAttribute("opacity", .41 - .19 * shift);
      slide(fern, 10 * shift, -8 * shift, 3 * shift, 520, 208);
      slide(reflection, -13 * shift, 7 * shift, 2.3 * shift, 580, 112);
      shadow.setAttribute("opacity", .76 * emerge);
    };
  }

  let mealInkCount = 0;

  function mountMealInk(g) {
    const id = `meal-ink-${++mealInkCount}`;
    const paper = 'M304 121 L472 119 Q482 184 492 318 L485 320 477 316 466 321 457 319 449 322 437 319 428 322 415 318 402 320 391 319 380 323 368 320 359 322 347 319 335 322 324 320 314 322 296 318 Z';
    const hand = 'M778 251 Q707 250 649 237 Q618 228 591 218 Q568 212 548 218 L512 230 Q499 234 491 223 L465 191 Q458 184 451 188 Q444 192 449 201 L467 232 Q459 234 453 229 L405 205 Q393 199 388 207 Q384 214 397 221 L444 246 Q448 250 441 252 L376 231 Q362 228 360 235 Q358 243 371 248 L435 270 Q440 273 434 276 L379 267 Q367 266 367 274 Q368 281 381 284 L440 297 Q449 301 460 312 Q473 326 501 326 L543 326 Q586 332 612 346 Q666 372 764 379 L794 300 Z';
    g.innerHTML = `
      <defs>
        <radialGradient id="${id}-room" cx="47%" cy="40%" r="66%"><stop stop-color="#061314" stop-opacity=".35"/><stop offset="1" stop-color="#010707" stop-opacity=".92"/></radialGradient>
        <linearGradient id="${id}-steel" x2=".26" y2="1"><stop stop-color="#465352"/><stop offset=".31" stop-color="#2b3839"/><stop offset=".62" stop-color="#586260"/><stop offset="1" stop-color="#1e2424"/></linearGradient>
        <linearGradient id="${id}-paper" x2=".13" y2="1"><stop stop-color="#a39f89"/><stop offset=".23" stop-color="#d4cdb0"/><stop offset=".68" stop-color="#cbc3a7"/><stop offset="1" stop-color="#a8a48f"/></linearGradient>
        <radialGradient id="${id}-light" cx="50%" cy="52%"><stop stop-color="#ffeec0" stop-opacity=".22"/><stop offset="1" stop-color="#ffebbf" stop-opacity="0"/></radialGradient>
        <pattern id="${id}-brushed" width="87" height="9" patternUnits="userSpaceOnUse"><path d="M2 1h44m13 3h19M1 7h78" stroke="#d9ddc9" stroke-width=".5" opacity=".27"/></pattern>
        <pattern id="${id}-thermal" width="9" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h9M3 4h4" stroke="#3a3328" stroke-width=".54" opacity=".2"/></pattern>
        <clipPath id="${id}-feed"><rect x="285" y="119" width="225" height="218"/></clipPath>
        <clipPath id="${id}-plate"><path d="M171 131 Q178 123 201 121H570 Q588 121 596 132L666 361Q671 375 644 379H115Q96 378 100 365Z"/></clipPath>
        <clipPath id="${id}-sign"><rect data-meal-ink="write" x="375" y="264" width="0" height="46"/></clipPath>
        <filter id="${id}-soft"><feGaussianBlur stdDeviation="2.3"/></filter>
      </defs>
      <rect width="760" height="382" fill="#0a1415"/>
      <image href="${canteenPhoto}" width="760" height="382" preserveAspectRatio="xMidYMid slice"/>
      <rect width="760" height="382" fill="url(#${id}-room)"/>
      <g data-meal-ink="closeup">
        <ellipse cx="386" cy="347" rx="310" ry="52" fill="#040909" filter="url(#${id}-soft)"/>
        <path d="M157 142Q172 123 195 122H580Q597 125 611 151L676 365Q680 378 654 386L119 393Q82 387 91 368Z" fill="#101919" stroke="#293735" stroke-width="3"/>
        <path d="M171 131 Q178 123 201 121H570 Q588 121 596 132L666 361Q671 375 644 379H115Q96 378 100 365Z" fill="url(#${id}-steel)" stroke="#9d9e80" stroke-opacity=".4" stroke-width="1.5"/>
        <g clip-path="url(#${id}-plate)">
          <rect x="96" y="121" width="575" height="258" fill="url(#${id}-brushed)" opacity=".42"/>
          <ellipse cx="390" cy="228" rx="262" ry="168" fill="url(#${id}-light)"/>
          <path d="M160 329H610M135 353H636" stroke="#131d1d" stroke-opacity=".58"/>
          <path d="M160 331H610M135 354H636" stroke="#a9a78a" stroke-opacity=".24"/>
          <text x="182" y="317" fill="#bbbaa0" opacity=".4" font-size="12" letter-spacing="1.8">03</text>
          <g clip-path="url(#${id}-feed)">
            <g data-meal-ink="paper">
              <path d="${paper}" fill="#0b100d" transform="translate(5 5)" opacity=".79" filter="url(#${id}-soft)"/>
              <path d="${paper}" fill="url(#${id}-paper)" stroke="#d4c8a7" stroke-opacity=".37"/>
              <path d="${paper}" fill="url(#${id}-thermal)"/>
              <path d="M319 176H467M317 230H475M310 271H481" fill="none" stroke="#544c3a" stroke-opacity=".61" stroke-dasharray="4 3"/>
              <text x="322" y="166" font-size="17" font-weight="650" fill="#30322a">称重小票</text>
              <text x="322" y="201" font-size="12" fill="#514a39">三号智能称重台</text>
              <text x="323" y="258" font-size="12" fill="#514a39">领取人</text>
              <text x="393" y="257" font-size="28" font-weight="680" fill="#332925">签</text>
              <text data-meal-ink="letter" x="421" y="257" font-size="28" font-weight="680" fill="#442528">收</text>
              <ellipse data-meal-ink="stain" cx="436" cy="256" rx="15" ry="5" fill="#4c151b" filter="url(#${id}-soft)"/>
              <path data-meal-ink="trail" d="M435 252 C433 265 439 270 436 282S440 298 439 318" fill="none" stroke="#4c151a" stroke-width="2.8" stroke-linecap="round"/>
              <ellipse data-meal-ink="bead" cx="439" cy="317" rx="4.2" ry="7.4" fill="#310b11"/>
              <ellipse data-meal-ink="glint" cx="438" cy="318" rx="1.05" ry="2.25" fill="#a86a66"/>
              <g clip-path="url(#${id}-sign)"><text x="383" y="297" transform="rotate(-4 416 285)" font-size="25" font-weight="650" fill="#482424" opacity=".68">签收</text></g>
            </g>
          </g>
          <g data-meal-ink="first"><path d="${hand}" fill="#050707" transform="translate(763 12) scale(-1 1)" filter="url(#${id}-soft)"/></g>
          <g data-meal-ink="second"><path d="${hand}" fill="#040707" filter="url(#${id}-soft)"/></g>
        </g>
        <path d="M272 105Q274 97 287 97H489Q504 98 507 107L512 123H265Z" fill="#1c2929" stroke="#757c68" stroke-opacity=".55"/>
        <path d="M281 116H497L499 124H278Z" fill="#050c0d"/>
        <path d="M286 104H491" stroke="#a1a38c" stroke-opacity=".38"/>
      </g>`;

    const shot = name => g.querySelector(`[data-meal-ink="${name}"]`);
    const closeup = shot('closeup');
    const paperFeed = shot('paper');
    const letter = shot('letter');
    const stain = shot('stain');
    const trail = shot('trail');
    const bead = shot('bead');
    const glint = shot('glint');
    const first = shot('first');
    const second = shot('second');
    const write = shot('write');
    const length = trail.getTotalLength();
    trail.setAttribute('stroke-dasharray', `${length} ${length}`);
    const fade = (node, value) => node.setAttribute('opacity', value);
    const ease = (t, start, end) => smooth((t - start) / (end - start));

    return p => {
      const t = p * 4700;
      const feed = ease(t, 460, 1330);
      const seep = ease(t, 1500, 2320);
      const press = ease(t, 2760, 3590);
      const reach = ease(t, 2050, 2420);
      const release = ease(t, 3430, 3780);
      const push = ease(t, 2750, 3860) * .061;
      closeup.setAttribute('transform', `translate(${-382 * push} ${-249 * push}) scale(${1 + push})`);
      paperFeed.setAttribute('transform', `translate(0 ${-213 * (1 - feed)})`);
      fade(letter, .69 + .31 * ease(t, 1280, 1610));
      fade(stain, .7 * seep);
      trail.setAttribute('stroke-dashoffset', length * (1 - seep));
      fade(bead, ease(t, 2160, 2450));
      fade(glint, .63 * ease(t, 2240, 2490));
      first.setAttribute('transform', `translate(${-122 * (1 - reach + release)} ${-22 + 23 * release})`);
      fade(first, .54 * reach * (1 - release));
      second.setAttribute('transform', `translate(${179 * (1 - press)} ${-17 * (1 - press)})`);
      fade(second, .69 * ease(t, 2720, 3210));
      write.setAttribute('width', 64 * ease(t, 3640, 4290));
    };
  }

  function mountInk(g, {seed, variant}) {
    if (variant === 'meal') return mountMealInk(g);
    g.innerHTML = definitions + paperSet('desk-late.webp', 56, 27, '#dfc495') + ink;
    const select = id => g.querySelector("#" + id);
    const pool = select("ink-pool");
    const trail = select("ink-trail");
    const drop = select("ink-drop");
    const residue = select("ink-residue");
    const copy = select("ink-second");
    const count = select("ink-pen-count");
    const fiber = select('ink-fiber');
    const glint = select('ink-glint');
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
      glint.setAttribute('cx', tip.x - .58);
      glint.setAttribute('cy', tip.y + 9 * fall - .55);
      glint.setAttribute('opacity', .67 * (soak - stain));
      fiber.setAttribute('opacity', .64 * smooth((p - .13) / .7));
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
        "按下快门，裂纹从玻璃内一点向外分叉。楼层与反光折成四片。",
        "外框和铭牌完好。右上方最远的一片玻璃最后才映出柜前人影。"
      ],
      mount: mountGlass
    },
    E1: {
      title: "笔锋暗红渗墨", code: "文控归档 / A–04", action: "确认代签",
      viewport: "152 46 456 294", duration: 1600, frames: [0, .58, 1],
      description: "考勤留存联上出现两处相同笔锋的落款",
      options: [
        {value: 'default', label: '考勤留存联'},
        {value: 'meal', label: '称重小票', viewport: '149 32 466 338', duration: 4700,
          description: '称重小票的签收字渗出暗红墨，第二道手影从另一侧压上秤台。'}
      ],
      captions: [
        "留存联上已有宋巡的签名，签收字完整可辨。",
        "末笔渗出细细的暗红墨。墨在纸纤维间停顿片刻，随后向下坠一格。",
        "纸背透出第二处相同笔锋的签名。现场登记用笔只有一支。"
      ],
      mount: mountInk
    }
  });
})();

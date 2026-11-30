(() => {
  'use strict';
  const volumes = [
    ['TP311.1', '计算机科学专著', '03', '计算机 程序 软件 编译'],
    ['TU311', '建筑结构图集', '07', '建筑 结构 图集 剖面'],
    ['Z4 / CM', '澄明内部出版物', '05', '澄明 内刊 技术 出版'],
  ];
  const colors = ['#746249','#494f45','#a89069','#887056','#c4ad82','#68736a','#665746','#b9aa88','#8b664a'];
  function aisle(row) {
    let art = '<defs><linearGradient id="lib-depth" x2="0" y2="1"><stop stop-color="#c6bca5"/><stop offset=".6" stop-color="#efe7d2"/><stop offset="1" stop-color="#99846a"/></linearGradient><radialGradient id="lib-ray"><stop stop-color="#fff8da" stop-opacity=".84"/><stop offset="1" stop-color="#c8bea3" stop-opacity="0"/></radialGradient></defs><rect width="650" height="330" fill="url(#lib-depth)"/><path d="M0 330 272 185h102L650 330" fill="#b6a68c"/>';
    for (let k = 0; k < 10; k++) art += '<path d="M'+(k*94-110)+' 330 323 159" stroke="#857967" stroke-opacity=".35"/>';
    for (let k = 0; k < 5; k++) art += '<path d="M'+(35+k*59)+' '+(k*16)+'H'+(615-k*59)+'" stroke="#918a76" stroke-width="'+(4-k*.6)+'"/>';
    art += '<path d="M288 124h68v78h-68z" fill="#d0cdb4"/><path d="M297 131h20v57h-20zm28 0h22v57h-22z" fill="#eee9cf"/>';
    for (const side of [0,1]) {
      art += '<g transform="'+(side ? 'translate(650) scale(-1 1)' : '')+'">';
      for (let n=6;n>=0;n--) {
        const f=Math.pow(.67,n), g=f*.67, x=315-320*f, xx=315-320*g, top=124-113*f, next=124-113*g;
        const y = (band, ratio) => 124-113*ratio+band*292*ratio;
        art+='<path d="M'+x+' '+top+'L'+xx+' '+next+'V'+y(1,g)+'L'+x+' '+y(1,f)+'Z" fill="#4e4b3e"/>';
        for (let s=0;s<4;s++) {
          for(let b=0;b<11;b++) {
            const a=(b+.05)/11, end=(b+.95)/11, left=x+(xx-x)*a, right=x+(xx-x)*end, fa=f+(g-f)*a, fb=f+(g-f)*end, base=(s+1)/4-.016, height=.133+.057*((b*7+s*11+n)%8)/7;
            art+='<path fill="'+colors[(b*2+s*5+n+side)%colors.length]+'" d="M'+left+' '+y(base,fa)+'L'+right+' '+y(base,fb)+' '+right+' '+y(base-height,fb)+' '+left+' '+y(base-height,fa)+'Z"/>';
          }
          art+='<path d="M'+x+' '+y((s+1)/4,f)+'L'+xx+' '+y((s+1)/4,g)+'" stroke="#c5b496" stroke-width="'+(1+3*f)+'"/>';
        }
        art+='<path d="M'+x+' '+top+'V'+y(1,f)+'" stroke="#544e40" stroke-width="'+(2+8*f)+'"/>';
      }
      art+='</g>';
    }
    return art+'<ellipse cx="322" cy="155" rx="145" ry="150" fill="url(#lib-ray)"/><path d="M260 0h116l-19 8h-78z" fill="#f7f0ca"/><path d="M298 84h49l-7 4h-34z" fill="#fff9df"/><g transform="translate(46 40)"><rect width="69" height="39" rx="1" fill="#e4d8b9" stroke="#7a715b"/><circle cx="5" cy="5" r="1.5" fill="#70684f"/><text x="35" y="28" text-anchor="middle" fill="#494b3e" font-family="Georgia" font-size="26">'+row+'</text></g>';
  }
  function stack() {
    let art='<rect width="650" height="330" fill="#49483c"/><path d="M0 28h650v15H0zm0 142h650v16H0z" fill="#aea081"/>';
    for (let r=0;r<2;r++) for(let i=0;i<25;i++) {
      const x=i*28-12, bottom=167+r*141, h=80+(i*11+r*5)%37;
      art+='<g transform="translate('+x+' '+(bottom-h)+')"><rect width="24" height="'+h+'" rx="2" fill="'+colors[(i+r*3)%9]+'"/><path d="M3 3v'+(h-6)+'m3 -15h13m-13 -4h13" fill="none" stroke="#dfcfb0" stroke-opacity=".45"/><rect x="7" y="13" width="10" height="24" fill="#e5d5af" opacity=".64"/></g>';
    }
    return art+'<path d="M266 306 275 195l35 3-7 111z" fill="#554a37" stroke="#c9b99a"/><path d="m281 211 14 1m-15 7 14 1" stroke="#a9996e"/><rect x="541" y="57" width="77" height="35" rx="2" fill="#929087" stroke="#c1baaa"/><circle cx="547" cy="63" r="2" fill="#665638"/><path d="M552 72l51 1m-39 4h35" stroke="#e4decb"/><path d="M593 92h16l-1 7-6-4-6 4z" fill="#97b4bb"/>';
  }
  function documentArt(kind) {
    if (kind==='tag') return '<rect width="650" height="330" fill="#524d3e"/><path d="M0 110h650M0 221h650" stroke="#3e392d" stroke-width="5"/><g transform="rotate(-2 325 165)"><rect x="120" y="84" width="410" height="141" rx="4" fill="#aeaba1" stroke="#d6d0be" stroke-width="4"/><g fill="#796b50"><circle cx="139" cy="103" r="6"/><circle cx="510" cy="205" r="6"/></g><text x="325" y="169" text-anchor="middle" font-family="monospace" font-size="48" letter-spacing="5" fill="#484940">B2 / R-07</text><path d="M381 226h95l-4 33-18-5-11 8-11-4-22 4-6-7-20 4z" fill="#92afaf"/><text x="396" y="247" fill="#425c5b" font-size="13">核心机房</text></g>';
    let art='<rect width="650" height="330" fill="#675d49"/><path d="M62 45q97-29 260 2 128-27 263-2v236q-141-18-263 15-139-30-260-16z" fill="#cec3a4" stroke="#4e4638" stroke-width="5"/><path d="M66 38q115-19 256 10 146-30 258-8v229q-140-10-258 18-132-27-256-18z" fill="#e7dcc1"/><path d="M322 48v239" stroke="#ad9e82" stroke-width="4"/>';
    for(let i=0;i<5;i++) art+='<path d="M96 '+(91+i*23)+'l143 8v-8h32M112 70v135m38-134v132m60-129v131m45-128v133" stroke="#867761" stroke-width=".7" fill="none"/>';
    if(kind==='book') return art+'<path d="M358 110l120-14 55 53-122 18zm18 42v56l116-15v-51m-81 25v49" fill="none" stroke="#8b7a64"/><text x="473" y="250" fill="#8b7a64" font-family="monospace">PL. XVII</text>';
    art+='<g transform="rotate(-7 435 164)"><path d="m368 85 30-27h148v198H366z" fill="#b7a77f" opacity=".4"/><path d="m362 80 30-27h148v196H360z" fill="#dbcfaa"/><path d="M405 219Q451 139 500 71" fill="none" stroke="#64664a" stroke-width="2"/>';
    for(let i=0;i<21;i++) {
      const f=i/20, x=411+87*f, y=210-137*f, w=22*Math.sin(Math.PI*(.15+f*.85))+5;
      art+='<path d="M'+x+' '+y+'q-'+w+' -6 -'+(w*1.36)+' -23 8 3 '+(w*1.36)+' 23m0 0q'+(w*.9)+' 1 '+(w*1.46)+' -11 -11 -2 -'+(w*1.46)+' 11" fill="#67704e" opacity=".84"/>';
    }
    return art+'<text x="461" y="230" fill="#756a51" font-size="13">西翼沙盘</text></g>';
  }
  function fixtureArt(scene,locked) {
    const floor='<rect width="650" height="330" fill="#736c53"/><path d="M0 193h650V330H0z" fill="#a4997e"/><path d="M0 210h650m-650 45h650m-650 45h650" stroke="#706952" opacity=".41"/>';
    if(scene==='gate')return floor+'<path d="M245 242v-94a16 16 0 0 0-16-17h-26a16 16 0 0 0-16 17v94zM463 242v-94a16 16 0 0 0-16-17h-26a16 16 0 0 0-16 17v94z" fill="#474f46" stroke="#bbc3a9" stroke-width="3"/><path d="M240 177h168" stroke="#5b6255" stroke-dasharray="5 7"/><rect x="267" y="81" width="122" height="25" fill="#e4d8b9" stroke="#b6a68d"/><text x="328" y="98" text-anchor="middle" fill="#4d5849" font-size="12">出口磁门</text>';
    return floor+'<rect x="168" y="162" width="313" height="99" rx="9" fill="#bdaa87" stroke="#61553d" stroke-width="4"/>'+
      '<circle cx="322" cy="129" r="23" fill="#475146"/><path d="M279 174v-17q0-20 43-20t43 20v17z" fill="#555d4e"/>'+
      '<path d="M291 191h25l7 4 7-4h26v33h-65z" fill="#e0d8bc" stroke="#827759"/>'+
      '<text x="324" y="212" text-anchor="middle" fill="#595742" font-family="monospace" font-size="11">'+(locked?'00':'47')+'</text>'+
      '<path d="M280 259h82v30h-82z" fill="#5d5c4c" stroke="#504737"/><ellipse cx="321" cy="270" rx="23" ry="17" fill="#76755d"/>';
  }
  window.CMStations.library = function(ui) {
    const {root,hired} = ui;
    let row='03', view='aisle', selected=0, blank=false, closed=false;
    let scene='', carrying=false, inShelves=false, note=false, deskLocked=false, exitMessage='', searchKey='', pendingClosing='';
    let sequence=0;
    const shift=()=>window.CMClock.shift(ui.date);
    const isArchive=()=>hired&&shift().libraryClosed&&!inShelves;
    let archive=isArchive(), clearing=hired&&shift().libraryClearing;
    root.innerHTML='<div class="lib-instrument'+(ui.night?' lib-night':'')+'"><div class="lib-strip"><span>CHENGMING TECHNICAL LIBRARY</span><span>20F &nbsp; / &nbsp; OPAC</span></div><div class="lib-body"><div class="lib-plate"><div class="lib-visual"></div><div class="lib-caption"><span></span><div></div></div></div><div class="lib-console"><div class="lib-catalog"></div></div></div></div>';
    const visual=root.querySelector('.lib-visual'), caption=root.querySelector('.lib-caption'), catalog=root.querySelector('.lib-catalog');
    const labels={aisle:'馆藏阅览区',shelf:'第七排 · 归还架',book:'建筑剖面插图',leaf:'夹页 · 西翼沙盘',tag:'背板 · B2 / R-07'};
    const labelsForUser=hired?Object.values(labels):[labels.aisle];
    const archivePrefix='归档影像　/　';
    const captionLabel=ui.textSlot(caption.firstElementChild,[...labelsForUser,...(hired?labelsForUser.map(label=>archivePrefix+label):[])]);
    const captionEnd=caption.lastElementChild;
    const button=(action,label,cls='')=>'<button type="button" class="'+cls+'" data-lib="'+action+'" data-cm-case-focus="library:'+action+'">'+label+'</button>';
    const receipt=(id,choice,host,trigger,extra={})=>window.CMIncident?.resolve(id,choice,{host,trigger,date:ui.date,...extra});
    function draw(){
      ui.setAudioTrack(scene?0:view==='leaf'?5:view==='tag'?6:0);
      const special=view!=='aisle', shelf=view==='shelf';
      const main=scene?fixtureArt(scene,deskLocked):view==='aisle'?aisle(row):shelf?stack():documentArt(view);
      let hotspots='';
      if (hired&&row==='07'&&!closed&&!blank&&!scene) {
        if (!special) hotspots='<button type="button" data-lib="shelf" class="lib-object lib-rowspot" aria-label="查看第七排归还架"></button>';
        if (shelf) hotspots='<button type="button" data-lib="book" class="lib-object lib-bookspot" aria-label="翻阅底层建筑图集"></button><button type="button" data-lib="tag" class="lib-object lib-tagspot" aria-label="检视背板上的旧铝牌"></button>';
        if(view==='book') hotspots=button('leaf','翻页　→','lib-turn');
      }
      visual.innerHTML='<div class="lib-frame">'+ui.svg(main,'0 0 650 330')+hotspots+'</div>';
      captionLabel.textContent=scene==='desk'?'静区 · 双人阅览桌':scene==='gate'?'流通台 · 防盗磁门':(archive?archivePrefix:'')+labels[view];
      if(scene){captionEnd.replaceChildren();return;}
      const bookOpen=view==='leaf'||view==='book';
      const bookControls=hired&&bookOpen
        ?button('put-back','合册放回底层')+(!archive&&!carrying?button('take','带往出口磁门'):''):'';
      const clearingExit=inShelves&&shift().libraryClearing?button('leave','闭馆铃已响 · 离馆'):'';
      captionEnd.innerHTML=bookControls+clearingExit+(special?button(view==='shelf'?'back':'shelf','返回　↶'): '<span>STACK &nbsp; '+row+' / 20F</span>');
    }
    function paintCatalog(){
      if(blank||closed) {
        catalog.innerHTML=blank?'<div class="lib-blank" aria-label="空白文档"></div><p role="alert">屏幕自动弹出异常空白文档。请立刻关闭终端并离开二十楼，切勿反复检索已注销词条。</p>'+button('off','关闭终端并离场　↗')+button('repeat','强行重复检索本词条'):'<div class="lib-off">'+(exitMessage||'终端已退出')+'</div>'+button('restart','返回馆藏目录');return;
      }
      if(scene==='desk'){
        catalog.innerHTML='<span class="lib-small">READING TABLE &nbsp; / &nbsp; 02</span><h2>静区阅览桌</h2><p role="status">'+(deskLocked?'对方的页码归零。该桌已锁定停用。':note?'纸条已递出。对面仍停在第 47 页。':'两席已满。对面超过半小时没有移动，仍停在第 47 页。')+'</p>'+button('seat','静默换座')+button('exit-desk','离馆')+(deskLocked?'':button('write','递出纸条')+button('speak','开口询问同桌读者'));
        return;
      }
      if(scene==='gate'){
        const now=shift();
        const gateStatus=carrying?'旧建筑图集无条码，借阅联显示「未登记」。':now.libraryClearing?'21:00 闭馆铃已响。请在 21:05 前离场。':now.libraryClosed?'闭馆通道已锁。前台可查背板门磁归档。':'正常借阅请先刷工牌登记。';
        catalog.innerHTML='<span class="lib-small">SECURITY GATE &nbsp; / &nbsp; 20F</span><h2>防盗磁门</h2><p>'+gateStatus+'</p>'+
          (carrying?button('carry','携无号旧图集穿过磁门')+button('return-book','返回书架放回图集'):'')+
          (now.libraryClearing?button('leave','在 21:05 前离馆'):'')+
          (now.libraryClosed?button('archive-log','查阅 21:14 门磁归档'):'')+
          (now.libraryClosed&&!now.libraryClearing?button('stay','进入闭馆书架区逗留'):'')+
          (carrying?'':button('gate-back','返回馆藏目录'));
        return;
      }
      catalog.innerHTML='<span class="lib-small">'+(archive?'ARCHIVE':'CATALOGUE')+' &nbsp; / &nbsp; 20</span><h2>'+(archive?'馆藏检索存档':'馆藏检索')+'</h2><form><label for="lib-q">索书号或书名</label><div><input id="lib-q" name="q" type="search" placeholder="例如 TU311" autocomplete="off"><button type="submit">检索</button></div></form><div class="lib-results" aria-live="polite"></div>';
      showResults(volumes);
      if(hired){
        if(!shift().libraryClosed)catalog.insertAdjacentHTML('beforeend',button('desk','查看静区阅览桌'));
        catalog.insertAdjacentHTML('beforeend',button('gate','查看防盗磁门'));
      }
    }
    function showResults(items){
      const results=catalog.querySelector('.lib-results');
      results.innerHTML=items.length?items.map(item=>'<button type="button" data-lib="pick" data-id="'+volumes.indexOf(item)+'" aria-pressed="'+(selected===volumes.indexOf(item))+'"><span>'+item[1]+'<small>'+item[0]+'</small></span><b>'+item[2]+' 排</b></button>').join(''):'<p>未查询到在编书目。</p>';
    }
    function click(e){
      const btn=e.target.closest('[data-lib]'); if(!btn)return;
      const action=btn.dataset.lib;
      if(action==='pick'){
        selected=Number(btn.dataset.id);row=volumes[selected][2];view='aisle';
        if(row!=='07')inShelves=false;
        catalog.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      }
      if(action==='back')view='aisle';
      if(hired&&!closed&&!blank&&['shelf','book','leaf','tag'].includes(action)){
        if(!shift().libraryClosed)inShelves=true;
        view=action;
        if(action==='leaf'){ui.mark('leaf');receipt('LIB-02',0,visual,btn);}
        if(action==='tag'){ui.mark('shelf');receipt('LIB-03',0,visual,btn);}
      }
      if(action==='put-back')view='shelf';
      if(action==='take'&&!archive&&(view==='leaf'||view==='book')){
        carrying=true;scene='gate';inShelves=false;paintCatalog();
      }
      if(action==='return-book'){
        carrying=false;scene='';view='shelf';inShelves=!shift().libraryClosed;paintCatalog();
      }
      if(action==='carry'&&carrying){
        receipt('LIB-02',1,catalog,btn,{eventKey:'LIB-02:gate:'+ui.date.getTime()+':'+(++sequence),carrying:true});
      }
      if(action==='desk'&&!shift().libraryClosed){inShelves=false;scene='desk';note=false;deskLocked=false;paintCatalog();}
      if(action==='seat'||action==='exit-desk'){
        scene='';note=false;deskLocked=false;
        if(action==='exit-desk')leave('已静默离馆');
        else paintCatalog();
        receipt('LIB-01',0,catalog,btn);
      }
      if(action==='write'){note=true;paintCatalog();}
      if(action==='speak'&&scene==='desk'&&!deskLocked){
        const restore=()=>{deskLocked=false;paintCatalog();draw();return catalog.querySelector('[data-lib="speak"]');};
        if(receipt('LIB-01',1,catalog,btn,{restore})){deskLocked=true;paintCatalog();}
      }
      if(action==='gate' || action==='gate-back'){inShelves=false;scene=action==='gate'?'gate':'';paintCatalog();}
      if(action==='off'){
        leave('终端已关闭 · 请沿入口侧通道离馆');
        receipt('LIB-04',0,catalog,btn);
      }
      if(action==='repeat'&&blank)receipt('LIB-04',1,catalog,btn,{eventKey:searchKey,time:CMClock.timeLabel(ui.date),blank:true});
      if(action==='leave'&&shift().libraryClearing){leave('闭馆清场 · 磁门已确认离场');receipt('LIB-05',0,catalog,btn);}
      if(action==='archive-log'&&shift().libraryClosed)receipt('LIB-05',1,catalog,btn);
      if(action==='stay'&&shift().libraryClosed&&!shift().libraryClearing)finishClosing(btn);
      if(action==='restart'){closed=false;paintCatalog();}
      archive=isArchive();
      draw();
      if(e.detail===0&&!btn.isConnected){
        const next={shelf:'[data-lib="book"]',book:'[data-lib="leaf"]',leaf:'.lib-caption button',tag:'.lib-caption button',back:'[data-lib="shelf"]',off:'[data-lib="restart"]',restart:'#lib-q'};
        if(next[action])root.querySelector(next[action])?.focus({preventScroll:true});
      }
    }
    function leave(message){
      inShelves=false;carrying=false;closed=true;blank=false;scene='';view='aisle';exitMessage=message;paintCatalog();
    }
    function finishClosing(trigger){
      const restore=()=>{
        inShelves=false;view='aisle';scene='gate';archive=isArchive();paintCatalog();draw();
        return catalog.querySelector('[data-lib="archive-log"]');
      };
      if(!shift().libraryClosed||shift().libraryClearing)return;
      if(!receipt('LIB-05',2,catalog,trigger,{eventKey:pendingClosing||'LIB-05:closed:'+ui.date.toDateString(),restore}))return;
      inShelves=false;pendingClosing='';
      catalog.innerHTML='<div class="lib-off">出口批次　/　20F · R-07</div>';
    }
    function search(e){
      if(!e.target.matches('.lib-catalog form'))return;e.preventDefault();
      const q=e.target.elements.q.value.trim().toLowerCase();
      if(hired&&/无编号|旧建筑图集|已注销|西翼沙盘|无条码/.test(q)){
        blank=true;view='aisle';inShelves=false;archive=isArchive();
        searchKey='LIB-04:terminal:'+ui.date.getTime()+':'+(++sequence);
        paintCatalog();draw();catalog.querySelector('[data-lib="off"]')?.focus();return;
      }
      const filtered=q?volumes.filter(v=>v.join(' ').toLowerCase().includes(q)):volumes;
      if(filtered.length){selected=volumes.indexOf(filtered[0]);row=filtered[0][2];view='aisle';draw();}
      showResults(filtered);
    }
    root.addEventListener('click',click);root.addEventListener('submit',search);
    const clock=()=>{
      if(!hired)return;
      const now=shift();
      if(pendingClosing&&!now.libraryClosed)pendingClosing='';
      if(inShelves&&now.libraryClosed&&!now.libraryClearing&&!pendingClosing){
        pendingClosing='LIB-05:shelves:'+ui.date.toDateString();inShelves=false;
      }
      const next=isArchive();
      if(next!==archive||clearing!==now.libraryClearing){
        archive=next;clearing=now.libraryClearing;paintCatalog();draw();
      }
      if(pendingClosing)finishClosing();
    };
    document.addEventListener('cmclockchange',clock);
    paintCatalog();draw();ui.onDispose(()=>{root.removeEventListener('click',click);root.removeEventListener('submit',search);document.removeEventListener('cmclockchange',clock);});
  };
})();

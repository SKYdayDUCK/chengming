(() => {
  'use strict';
  const banks=['A','B','C'], stops=[1,2,4,8,12,14,18,20], start=[1,12,20];
  function shaftGraph(positions,active,phase) {
    const y=n=>244-(n-1)*8.65;
    let art='<defs><linearGradient id="lift-steel"><stop stop-color="#899999"/><stop offset=".22" stop-color="#c4cfcc"/><stop offset=".52" stop-color="#a5b3ae"/><stop offset="1" stop-color="#778888"/></linearGradient><pattern id="lift-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="m0 5 5-5" stroke="#819491" stroke-width=".45"/></pattern></defs><rect width="700" height="309" fill="#263539"/><rect x="42" y="46" width="584" height="223" fill="#1b282c"/>';
    for (const n of [1,4,8,12,14,18,20]) {
      art+='<path d="M44 '+(y(n)+9)+'h615" stroke="#7c9390" stroke-opacity=".24" stroke-dasharray="2 4"/><text x="35" y="'+(y(n)+12)+'" text-anchor="end" fill="#a8b9b4" font-size="10" font-family="monospace">'+String(n).padStart(2,'0')+'</text>';
    }
    for (let i=0;i<3;i++) {
      const x=82+i*185, cy=y(positions[i]), anomaly=active===i&&['dark','closing','bright-overload'].includes(phase), doors=anomaly&&phase!=='closing', highlight=i===active;
      art+='<g><rect x="'+x+'" y="49" width="122" height="215" fill="url(#lift-hatch)" stroke="#71847f"/><rect x="'+(x+9)+'" y="49" width="104" height="215" fill="#263238"/><path d="M'+(x+22)+' 49v214m79-214v214" stroke="#82918c" fill="none"/><path d="M'+(x+45)+' 49V'+cy+'m5-'+(cy-49)+'V'+cy+'M'+(x+72)+' 49V'+cy+'" fill="none" stroke="#bbc4b9" stroke-width=".85"/><rect x="'+(x+24)+'" y="'+(cy-14)+'" width="75" height="29" rx="1" fill="'+(highlight?'#d5b681':'url(#lift-steel)')+'"/><rect x="'+(x+31)+'" y="'+(cy-10)+'" width="61" height="23" fill="'+(doors?'#101919':'#6c7a76')+'"/><path d="M'+(x+(doors?39:60))+' '+(cy-10)+'v23m'+(doors?45:2)+'-23v23" stroke="'+(doors?'#7f8982':'#334640')+'" fill="none"/><path d="M'+(x+24)+' '+(cy+17)+'h77" stroke="#dedec7" stroke-width="2"/><text x="'+(x+60)+'" y="30" text-anchor="middle" fill="'+(highlight?'#f4d09a':'#c5d1c9')+'" font-size="16" font-family="monospace" letter-spacing="2">'+banks[i]+'</text><text x="'+(x+60)+'" y="288" text-anchor="middle" fill="'+(anomaly?'#ecc293':'#bbcec4')+'" font-size="11" font-family="monospace">'+(anomaly&&phase!=='bright-overload'?'— —':String(Math.round(positions[i])).padStart(2,'0')+' F')+'</text></g>';
      if(highlight&&phase==='bright-overload'){
        art+='<rect x="'+(x+40)+'" y="'+(cy-9)+'" width="43" height="21" fill="#dbd0a5"/><path d="M'+(x+44)+' '+(cy+8)+'h35" stroke="#ffffdd" stroke-width="2"/>';
      }
    }
    return art+'<g stroke="#71847f" fill="none"><path d="M635 51v213m-4-213h8m-8 213h8"/></g><text transform="translate(661 210) rotate(-90)" font-size="9" fill="#9eafa7" font-family="monospace" letter-spacing="2">SHAFT SECTION</text>';
  }
  window.CMStations.lift=function(ui){
    const {root,hired,night}=ui;
    let positions=start.slice(), active=0, phase='idle', destination=1, feedback='';
    let timer, sequence=0, route=0, selected=false, concurrent=false;
    const visit=Date.now()+'-'+Math.round(performance.now());
    root.innerHTML='<div class="dispatch'+(night?' dispatch-night':'')+'"><div class="dispatch-mast"><span>VERTICAL TRANSPORT</span><span>客梯群控 &nbsp; / &nbsp; A–C</span></div><div class="dispatch-grid"><div class="dispatch-section"><div class="dispatch-figure"></div><div class="dispatch-foot"><span>井道运行剖面</span><span>01 — 20 F</span></div></div><div class="dispatch-panel"><div class="dispatch-lcd" aria-live="polite"></div><div class="dispatch-keys"></div><div class="dispatch-result" role="status"></div></div></div></div>';
    const graph=root.querySelector('.dispatch-figure'),lcd=root.querySelector('.dispatch-lcd'),keys=root.querySelector('.dispatch-keys');
    const darkNotice='12F ↑ 14F　/　轿门敞开，站层字段空缺。';
    const brightNotice='12F 候梯厅亮灯，轿门开启。轿厢未满载，额外载荷 +68 kg，您站在最靠门的位置。';
    const result=ui.textSlot(root.querySelector('.dispatch-result'),['B 组客梯已分配 · 目的层 14F','B 组客梯已到达 14F',...(hired?[darkNotice,brightNotice]:[])]);
    const btn=(action,label,cls='')=>'<button type="button" data-lift="'+action+'" class="'+cls+'">'+label+'</button>';
    const floor=n=>String(n).padStart(2,'0')+'F';
    const states={idle:'选择目的层',moving:'轿厢调度中',ready:'门区待登车',arrived:'客梯已平层',dark:'停靠楼层未标注',closing:'轿门闭合中', 'bright-overload':'亮灯层超载短鸣',safe:'门区载荷已归零',freight:'后勤转运厅',shake:'运行不稳',stabilizing:'轿厢正在恢复平稳',cabin:'轿厢运行中',archive:'历史平层记录'};
    function actions(...entries) { return entries.map(([key,label])=>btn(key,label,'dispatch-action')).join(''); }
    function draw(focus) {
      graph.innerHTML=ui.svg(shaftGraph(positions,active,phase),'0 0 700 309');
      const anomaly=['dark','closing','bright-overload','shake','stabilizing'].includes(phase);
      lcd.dataset.alarm=String(anomaly);
      const load=phase==='bright-overload'||(concurrent&&['dark','closing'].includes(phase));
      const code=phase==='bright-overload'?'12F':anomaly?'— —':phase==='idle'?'01':phase==='freight'?'转运':floor(destination);
      lcd.innerHTML='<span>'+states[phase]+(load?'　·　+68 kg':'')+'</span><div><strong>'+code+'</strong><b>'+banks[active]+'</b></div>';
      let controls='';
      if(['idle','moving','ready','arrived','safe'].includes(phase)) {
        controls='<div class="dispatch-floorpad">'+stops.map(n=>btn(String(n),floor(n),n===destination?'chosen':'')).join('')+'</div>';
        if(hired){
          if(phase==='ready')controls+=actions(['board','搭乘已分配客梯']);
          controls+='<div class="dispatch-log">'+btn('archive','调阅 B 组平层记录　↗')+btn('freight','查看后侧转运厅　↗')+'</div>';
        }
      }
      if(phase==='archive')controls=actions(['archive-dark','核对 12F–14F 平层缺记'],['archive-weight','查阅 00:16 空梯载荷记录'],['return','返回客梯厅']);
      if(phase==='dark'){
        controls='<div class="dispatch-floorpad">'+btn('nearest','12F',selected?'chosen':'')+btn('far','20F')+btn('close','关门')+'</div>';
        if(selected) controls+=actions(['turn','背对轿门静立']);
        controls+=actions(['look','探头向门外张望'],['cross',concurrent?'听到警报，立即跨出轿门':'跨出轿门']);
        if(!concurrent&&window.CMIncident?.nodes.has('G11'))controls+=actions(['call','应答门外的招呼']);
      }
      if(phase==='bright-overload')controls=actions(['step','主动跨出 12F 轿门'],['refuse','留在轿厢，等其他人退出']);
      if(phase==='freight')controls=actions(['freight-back','退回客梯厅'],['freight-cross','跨入后侧货梯']);
      if(phase==='shake')controls=actions(['crouch','背靠扶手蹲下，面向内壁静止'],['press','站立继续按动面板'],['look-shake','转身张望']);
      if(phase==='cabin')controls=actions(['quiet','安静乘至目的层'],['shout','高声喧哗'],['disclose','谈论未公开内部事项']);
      keys.innerHTML=controls;result.textContent=feedback;
      const doorHazard=['dark','closing','bright-overload'].includes(phase);
      ui.setAudioTrack(hired&&doorHazard?9:0);
      if(focus)(keys.querySelector('[data-lift="'+focus+'"]')||keys.querySelector('button'))?.focus({preventScroll:true});
    }
    let trigger;
    function settle(id,index,host=lcd){
      if(!hired)return;
      window.CMIncident?.resolve(id,index,{phase,concurrent,host,trigger,eventKey:[id,visit,route,index].join(':')});
    }
    function cancel(){clearTimeout(timer);sequence++;}
    function schedule(fn,ms){const ticket=sequence;timer=setTimeout(()=>{if(ticket===sequence)fn();},ms);}
    function duringMotion(fn){schedule(fn,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:900);}
    function travel(n){
      cancel();destination=n; route++; selected=false; concurrent=false;
      active=hired && [12,14].includes(n) ? 1 : positions.reduce((best,current,i)=>Math.abs(current-n)<Math.abs(positions[best]-n)?i:best,0);
      if(hired){
        phase='ready';feedback=banks[active]+' 组客梯已分配 · 目的层 '+floor(n);
        draw('board');return;
      }
      const origin=positions[active];phase='moving';feedback=banks[active]+' 组客梯已分配 · 目的层 '+floor(n);draw();
      let tick=0;
      const step=()=>{tick++;positions[active]=origin+(n-origin)*tick/5;graph.innerHTML=ui.svg(shaftGraph(positions,active,phase),'0 0 700 309');if(tick<5){schedule(step,145);return;} phase='arrived';feedback=banks[active]+' 组客梯已到达 '+floor(n);draw();};
      schedule(step,145);
    }
    function arriving(){
      positions[active]=destination;
      phase='arrived';feedback=banks[active]+' 组客梯已到达 '+floor(destination);
    }
    function board(){
      if(destination===14){
        concurrent=night;phase='dark';positions[1]=12.4;
        feedback=darkNotice+(concurrent?'　载荷警报同步响起，您站在最靠门的位置。':'　门外有人轻声打招呼。');
      }else if(destination===12){
        phase='bright-overload';positions[1]=12;feedback=brightNotice;
      }else if(destination===18){
        phase='shake';feedback='轿厢尚在运行，顶灯断续闪烁，扶手剧烈抖动。';
      }else{
        phase='cabin';feedback='顶角 MIC-02 拾音探头已投入值守，轿厢驶向 '+floor(destination)+'。';
      }
    }
    function click(e){
      const el=e.target.closest('[data-lift]');if(!el)return;
      trigger=el;
      const action=el.dataset.lift;
      if(/^\d+$/.test(action)){travel(Number(action));return;}
      if(!hired)return;
      switch(action){
        case 'archive':
          cancel();phase='archive';feedback='B 组平层档案。两段记录均为既往监控资料。';break;
        case 'archive-dark':
          feedback='日班 12F ↑ 14F，平层信号多报两秒，楼层字段为空。巡检员按 12F 后背对门静立，轿门闭合。';break;
        case 'archive-weight':
          feedback='00:16 空轿厢在暗层停靠 11 秒，载荷由 0 升至 68 kg。空梯仍驶抵 1F，载荷在开门后归零。';break;
        case 'freight':
          cancel();route++;phase='freight';feedback='货梯门前立有后勤转运标牌。重型轿门与客梯独立调度。';break;
        case 'return':
          phase='idle';feedback='已返回客梯厅。';break;
        case 'board':
          board();break;
        case 'close':
        case 'far':
          selected=false;
          settle('LF-01',action==='close'?3:4);
          feedback='门区继续敞开，面板仍无站层。12F 是最近的亮灯楼层。';break;
        case 'nearest':
          selected=true;feedback='12F 指令已登记。轿门仍开着。';break;
        case 'turn':
          if(!selected)return;
          phase='closing';feedback=concurrent?'您已背对轿门静立。门扇合拢，蜂鸣持续。':'您已背对轿门静立。门扇合拢，轿厢开始驶离。';
          duringMotion(()=>{
            destination=12;positions[1]=12;
            if(concurrent){phase='bright-overload';feedback=brightNotice;}
            else {settle('LF-01',2);phase='arrived';feedback='12F 亮灯，轿门已开启。';}
            draw(e.detail===0?'step':null);
          });
          break;
        case 'look':
          settle('LF-01',0,graph);return;
        case 'cross':
          settle(concurrent?'LF-03':'LF-01',concurrent?0:1,graph);return;
        case 'call':
          settle('G11',2,graph);return;
        case 'step':
          settle(concurrent?'LF-03':'LF-02',concurrent?1:0);
          phase='safe';feedback='门区光幕已清空。载荷读数 0 kg。';break;
        case 'refuse':
          settle(concurrent?'LF-03':'LF-02',concurrent?2:1);return;
        case 'freight-back':
          settle('LF-04',0,graph);phase='idle';feedback='已退回客梯厅。';break;
        case 'freight-cross':
          settle('LF-04',1,graph);return;
        case 'crouch':
          phase='stabilizing';feedback='您面向内壁保持低位静止，晃动开始减弱。';
          duringMotion(()=>{
            settle('LF-05',0,graph);arriving();draw(e.detail===0?String(destination):null);
          });
          break;
        case 'press':
        case 'look-shake':
          settle('LF-05',action==='press'?1:2,graph);return;
        case 'quiet':
          settle('LF-06',0);arriving();break;
        case 'shout':
        case 'disclose':
          settle('LF-06',action==='shout'?1:2);return;
        default:
          return;
      }
      draw(e.detail===0?action:null);
    }
    draw();root.addEventListener('click',click);ui.onDispose(()=>{cancel();root.removeEventListener('click',click);});
  };
})();

(function () {
  'use strict';
  window.CMStations.washroom=function(ui){
    const root=ui.root;
    function stall(i,extra){
      const x=30+i*62;
      return '<g class="'+(extra?'wr-extra':'wr-stall')+'" transform="translate('+x+' 36)"><path class="wr-partition" d="M0 78V0h60v78h-10 M0 78h10"/><path d="M10 78V44a34 34 0 0 1 34 34" stroke-width=".9" opacity=".6" fill="none"/><g class="wr-bowl" fill="none"><rect x="18" y="9" width="23" height="8" rx="2"/><path d="M19 17h21v11a10.5 12 0 1 1-21 0z"/></g>'+(extra?'':'<text x="30" y="99" text-anchor="middle">'+String(i+1).padStart(2,'0')+'</text>')+'</g>';
    }
    const map='<defs><pattern id="wr-grid" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M11 0H0V11" fill="none" stroke="currentColor" stroke-width=".5" opacity=".2"/></pattern></defs><rect width="470" height="250" fill="url(#wr-grid)"/><g fill="none" stroke="currentColor"><path class="wr-walls" d="M29 146V35h312v79 M341 145v57H77 M46 202H29v-54"/><path class="wr-extra wr-partition" d="M343 36h69v166h-72"/><path stroke-width="1" d="M46 202v-32a32 32 0 0 1 32 32"/>'+Array.from({length:6},(_,i)=>stall(i,i===5)).join('')+'<g class="wr-taps">'+[0,1,2,3,4].map((n)=>'<g transform="translate('+(125+n*40)+' 172)"><rect width="27" height="15" rx="5"/><path d="M13 0v7"/></g>').join('')+'</g><path class="wr-stream" d="M130 193h171"/></g><g font-family="monospace" font-size="10" fill="currentColor"><text x="27" y="228">走廊 / ENTRY</text><text x="234" y="228">湿区 / BASINS</text></g>';
    const incidentArt=ui.hired?'<path data-wr-water style="display:none" d="M218 174v10m-7 7h16m-19 3h21" fill="none" stroke="#142129" stroke-width="3" stroke-linecap="round"/><path data-wr-cleaning style="display:none" d="M292 125h31m-37 5h30m-34 6h21" fill="none" stroke="#9a6249" stroke-width="1.5" opacity=".85"/>':'';
    root.innerHTML='<section class="wr-desk'+(ui.hired?' wr-staff':'')+(ui.night?' wr-night':'')+'"><header><span>设施平面　/　标准办公层</span><time></time></header><div class="wr-columns"><div class="wr-blueprint"><h2>卫生间平面图</h2>'+ui.svg(map+incidentArt,'0 0 470 250')+'<div class="wr-stamp"><i></i><span></span></div></div><div class="wr-inspector"><small>物业保洁与设施中心</small><h3></h3><div class="wr-commands"></div><div class="wr-message" hidden><b>!</b> <span>合规中心　/　等待确认</span></div><p role="status"></p></div></div></section>';
    const el=s=>root.querySelector(s),box=el('.wr-desk'),controls=el('.wr-commands'),notice=el('.wr-message');
    const publicNames=['隔间与无障碍设施','感应龙头','门外清洁立牌'];
    const publicBriefs=['本层设五个隔间，无障碍通行位于入口侧。','洗手台设于独立湿区，共有五只感应龙头。','常规开放。保洁巡检时，入口放置清洁立牌。','保洁巡检作业中，请从门外绕行。'];
    const patrol='无障碍通道位于入口侧。请在门外等候本轮巡检结束。';
    const replyWarning='隔间内通讯受限。请先跨出卫生间大门，再按剩余时限回复「已收到」。';
    const title=ui.textSlot(el('h3'),ui.hired?['保洁巡检作业中','末端实墙核查','标准办公层','卫生间门外','确认已送达','隔间已反锁','停留时限已过','消息时限已过']:publicNames);
    const note=ui.textSlot(el('[role=status]'),ui.hired?[patrol,replyWarning,'已离开卫生间大门，可以回复内网消息。','五号隔间以里，原竣工图标注为承重实墙。','竣工平面图　/　固定隔间 01 至 05。']:publicBriefs);
    const time=ui.hired?ui.textSlot(el('time'),['停留 3:00　/　消息 3:00　/　静默 2:00','物业值班台']):el('time');
    const stamp=ui.textSlot(el('.wr-stamp span'),['保洁巡检作业中','常规开放']);
    const noticeText=notice.querySelector('span');
    const focus=()=>window.CMClock.shift(ui.date).focus;
    let publicView=0, lastFocus;
    function commands(options){
      controls.replaceChildren();
      for(const [label, run, key=label] of options){
        const button=document.createElement('button');
        button.type='button';
        button.textContent=label;
        button.dataset.cmCaseFocus=key;
        button.disabled=!run;
        button.addEventListener('click',()=>{
          run?.(button);
          if(!button.isConnected&&document.activeElement===document.body){
            controls.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
          }
        });
        controls.append(button);
      }
    }
    function publicDesk(){
      title.textContent=publicNames[publicView];note.textContent=publicBriefs[publicView===2&&focus()?3:publicView];
      commands(publicNames.map((name,i)=>[name,()=>{publicView=i;publicDesk();}]));
      Array.from(controls.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===publicView)));box.dataset.view=String(publicView);
      time.textContent='FACILITIES PLAN';
    }
    let zone='door', scene='', extra=false, sixthSeen=false, checked=false, locked=false;
    let stayUntil=0, stayExpired=false, stayNotice=false;
    let message=null, verified=false, replyWarned=false, replyNotice=false, finished=false;
    let cleanUntil=0, silentUntil=0, feetUp=false, badgeDown=false, cleanQuiet=false, cleanReady=false;
    let route=0, feedback='';
    const visit=Date.now()+'-'+Math.round(performance.now());
    const completion=()=>window.CMCompany?.message;
    const nowOnClock=()=>ui.date.getTime();
    const isExpired=()=>Boolean(message&&message.deadline<=nowOnClock());
    function settle(id,index,phase,trigger,options={}){
      return window.CMIncident?.resolve(id,index,{
        phase, host:id==='WR-02'?el('.wr-inspector'):el('.wr-blueprint'), trigger,
        outside:zone==='door', inStall:zone==='stall', verified, checked,
        stayExpired, replyExpired:isExpired(), cleared:cleanReady, sixthSeen,
        eventKey:[id,visit,route,index].join(':'), ...options
      });
    }
    function checkMessage(){
      if(message || finished)return;
      const inbox=completion();
      message=inbox?inbox.ensure():{id:'WR-02:'+visit+':'+route,sender:'合规中心',deadline:nowOnClock()+180000};
      if(!message)return;
      verified=replyWarned=replyNotice=false;
    }
    function verify(){
      verified=['合规中心','行政合规中心','直属上级'].includes(message?.sender);
      feedback=verified?'已核验发件人 '+message.sender+'。本条只要求回复「已收到」。':'发件人无法核验。请勿发送确认。';
      draw();
    }
    function finishMessage(result,id){
      completion()?.finish(id,result);
      message=null;finished=result==='received';replyWarned=false;
      draw();
    }
    function reply(trigger){
      if(!message||zone!=='door'||!verified||isExpired())return;
      const id=message.id;
      if(settle('WR-02',2,'message',trigger,{eventKey:id+':received'})){
        feedback='已收到　/　发送位置：卫生间大门外。';
        finishMessage('received',id);
      }
    }
    function replyTimeout(trigger){
      if(!message||!isExpired())return false;
      const id=message.id;
      return settle('WR-02',1,'message',trigger,{
        eventKey:id+':expired',
        onClose(_,info){
          if(info.reason==='signed'||info.reason==='waived'){
            feedback='红色确认时限已过，通知已处理。';
            finishMessage('expired',id);
          }
        }
      });
    }
    function clockText(end,now){
      const seconds=Math.max(0,Math.ceil((end-now)/1000));
      return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    function paintClocks(now){
      const clocks=[];
      if(stayUntil)clocks.push('停留 '+clockText(stayUntil,now));
      if(message)clocks.push('消息 '+clockText(message.deadline,nowOnClock()));
      if(cleanUntil&&now<cleanUntil)clocks.push('清扫声持续');
      else if(silentUntil)clocks.push('静默 '+clockText(silentUntil,now));
      const readout=clocks.join('　/　')||'物业值班台';
      if(time.textContent!==readout)time.textContent=readout;
    }
    function meter(){
      const now=performance.now();
      paintClocks(now);
      if(zone==='stall'&&cleanUntil&&now>=cleanUntil&&!cleanQuiet){
        cleanQuiet=true;feedback='清扫声已经停止。门外静默计时已开始。';draw();
      }
      if(zone==='stall'&&silentUntil&&now>=silentUntil&&locked&&feetUp&&badgeDown&&!cleanReady){
        cleanReady=true;feedback='清扫声消失已满两分钟，隔间门可以开启。';draw();
      }
      if(stayUntil&&now>=stayUntil&&!stayExpired){
        stayExpired=true;
        feedback='卫生间总停留已达三分钟，请立即跨出外门。';draw();
      }
      if(stayExpired&&zone!=='door'&&!stayNotice){
        stayNotice=Boolean(settle('WR-01',1,'extra',controls.querySelector('button')));
      }
      if(isExpired()&&!replyNotice){
        replyNotice=Boolean(replyTimeout(controls.querySelector('button')));
        if(replyNotice)draw();
      }
    }
    function enter(){
      if(focus())return;
      route++;zone='room';scene='';sixthSeen=extra=ui.night;checked=locked=false;
      stayUntil=extra?performance.now()+180000:0;stayExpired=stayNotice=false;
      finished=false;
      feedback=extra?'五号隔间以里，承重实墙的位置露出一扇无门牌、门底无光的门。':'竣工平面图　/　固定隔间 01 至 05。';
      draw();
    }
    function crossOuter(trigger){
      if(zone!=='room')return;
      if(stayUntil&&performance.now()>=stayUntil&&!stayNotice){
        meter();
        return;
      }
      const from=scene;
      zone='door';stayUntil=0;scene='';
      if(from==='water')settle('WR-05',0,'water',trigger);
      else if(extra&&!stayExpired)settle('WR-01',2,'extra',trigger);
      extra=false;
      feedback=message?'已跨出卫生间大门。红色确认按原时限继续计时。':'已退至走廊。';
      draw();
    }
    function enterStall(){
      zone='stall';scene='';locked=false;checked=false;feedback='五号隔间内。';
      if(focus())startCleaning();
      draw();
    }
    function lock(){
      locked=true;checkMessage();
      feedback=message&&!cleanUntil?'隔间已反锁。内网终端出现红色确认消息。':'隔间门锁已闭合。';
      draw();
    }
    function startCleaning(){
      scene='';
      cleanUntil=performance.now()+12000;
      silentUntil=cleanUntil+120000;feetUp=badgeDown=cleanQuiet=cleanReady=false;
      feedback='隔间门外响起清扫声，门底有周期性扫过的影子。';
    }
    function openStall(trigger){
      if(zone!=='stall')return;
      const relativeTime=performance.now();
      if(cleanUntil&&!cleanReady&&relativeTime>=silentUntil&&locked&&feetUp&&badgeDown)cleanReady=true;
      if(cleanUntil&&!cleanReady){
        settle('WR-03',0,'cleaning',trigger);
        return;
      }
      if(cleanUntil)settle('WR-03',3,'cleaning',trigger);
      else if(scene==='paper'&&checked)settle('WR-04',0,'paper',trigger);
      zone='room';scene='';cleanUntil=silentUntil=0;
      feedback='已回到洗手台一侧。请继续跨过卫生间外门门槛。';draw();
    }
    function inspectPaper(){
      scene='paper';checked=false;feedback='相邻隔间传来借纸声，声音紧贴隔板。';draw();
    }
    function inspectTap(){
      if(!ui.night){
        feedback='三号水嘴日班自检合格。总表另有多出四十升的用量，对不上任何水嘴。';
        scene='water-check';draw();return;
      }
      scene='water';feedback='三号感应龙头开始流出深色浊水，温度骤降。';draw();
    }
    function messageActions(){
      if(!message)return [];
      if(isExpired())return [['查阅红色确认超时记录',replyTimeout]];
      const choices=[];
      if(!verified)choices.push(['核验发件人',verify]);
      if(zone==='door')choices.push(['回复「已收到」',verified?reply:null]);
      if(zone==='room')choices.push(['回复「已收到」 · 外门未跨过',null]);
      if(zone==='stall'){
        choices.push(['立即回复',()=>{replyWarned=true;feedback=replyWarning;draw();}]);
        if(replyWarned){
          for(const [label,key] of [['强行发送「已收到」','send'],['接听内网来电','call'],['外放消息','speaker']]){
            choices.push([label,trigger=>settle('WR-02',0,'message',trigger,{actionLabel:label,eventKey:message.id+':stall:'+key})]);
          }
        }
      }
      return choices;
    }
    function draw(){
      paintClocks(performance.now());
      box.dataset.zone=zone;box.dataset.anomaly=String(extra);
      box.dataset.view=scene.startsWith('water')?'1':'0';
      el('[data-wr-water]').style.display=scene==='water'?'':'none';
      el('[data-wr-cleaning]').style.display=cleanUntil&&!cleanQuiet?'':'none';
      notice.hidden=!message;
      if(message)noticeText.textContent=(verified?message.sender:'红色确认　/　发件人待核验')+(isExpired()?'　/　时限已过':'　/　等待确认');
      let options=[];
      if(zone==='door'&&focus()){
        title.textContent='保洁巡检作业中';
        options=[
          ['在门外等候或绕行',trigger=>settle('WR-06',0,'patrol',trigger)],
          ['查看无障碍通道',()=>{feedback=patrol;draw();}],
          ['跨过立牌踩上湿滑地面',trigger=>settle('WR-06',1,'patrol',trigger)],
          ['与立牌内的保洁员交谈',trigger=>settle('WR-06',2,'patrol',trigger)],
          ['穿过立牌与保洁员对视',trigger=>settle('WR-06',3,'patrol',trigger)]
        ];
      }else if(zone==='door'){
        title.textContent=finished?'确认已送达':'卫生间门外';
        options=[['跨过卫生间外门进入',enter]];
      }else if(zone==='room'){
        title.textContent=scene==='water'?'三号洗手台':extra?'末端实墙核查':'标准办公层';
        if(scene==='water'){
          options=[['不碰水，跨出卫生间大门',crossOuter],['伸手触碰浊水冲洗',trigger=>settle('WR-05',1,'water',trigger)]];
        }else{
          options=[['走出卫生间大门',crossOuter],['进入五号隔间',enterStall],['检查三号洗手台',inspectTap]];
          if(extra)options.push(['对照竣工平面图',()=>{feedback='平面图标记承重实墙。现场共六扇门，最里面一扇无编号。';draw();}],
            ['推开最内侧无号隔间门并进入',trigger=>settle('WR-01',0,'extra',trigger)]);
        }
      }else if(cleanUntil){
        title.textContent=cleanQuiet?'隔间外静默计时':'隔间门外有清扫声';
        options=[['打开隔间门',openStall]];
        if(!locked)options.unshift(['反锁隔间',lock]);
        if(locked&&!feetUp)options.push(['将双脚抬离地面',()=>{feetUp=true;feedback='双脚已离地。';draw();}]);
        if(feetUp)options.push(['双脚落回地面',trigger=>settle('WR-03',1,'cleaning',trigger)]);
        if(feetUp&&!badgeDown)options.push(['工牌人像面朝下平放',()=>{badgeDown=true;feedback='工牌人像已朝下。请待声响消失满两分钟。';draw();}]);
        if(badgeDown)options.push(['将工牌翻回人像朝上',trigger=>settle('WR-03',2,'cleaning',trigger)]);
      }else{
        title.textContent=locked?'隔间已反锁':'五号隔间';
        if(!locked)options.push(['反锁隔间',lock]);
        if(scene==='paper'){
          if(!checked)options.push(['查看隔板底部',()=>{checked=true;feedback='隔板下方没有与借纸声对应的脚影。';draw();}]);
          options.push(['从隔板下伸手递纸',trigger=>settle('WR-04',1,'paper',trigger)],['出声应答',trigger=>settle('WR-04',2,'paper',trigger)]);
        }else if(locked)options.push(['留意隔板另一侧',inspectPaper]);
        options.push([scene==='paper'?'不递纸、不出声，打开隔间门':'打开隔间门',openStall]);
      }
      if(zone==='door')options.unshift(...messageActions());
      else options.push(...messageActions());
      commands(options);
      note.textContent=feedback||(focus()?'清洁立牌设在卫生间大门外。':'本层常规开放。');
      const stallHazard=zone==='stall'&&(cleanUntil||scene==='paper'||message);
      ui.setAudioTrack(ui.night||extra||stallHazard||scene==='water'?8:0);
    }
    function showShift(){
      const value=focus();
      stamp.textContent=value?'保洁巡检作业中':'常规开放';
      if(value===lastFocus)return;lastFocus=value;
      if(!ui.hired){publicDesk();return;}
      if(value&&zone==='stall'&&!cleanUntil)startCleaning();
      else if(zone==='door')feedback='';
      draw();
    }
    function freeze(event){
      if(!event.detail.id.startsWith('WR-'))return;
      const now=performance.now();
      if(event.detail.active){frozen=now;return;}
      const elapsed=now-frozen;
      if(!frozen)return;
      if(stayUntil)stayUntil+=elapsed;
      if(cleanUntil)cleanUntil+=elapsed;
      if(silentUntil)silentUntil+=elapsed;
      frozen=0;
    }
    let frozen=0;
    if(ui.hired){
      message=completion()?.read()||null;
      document.addEventListener('cmcasefreeze',freeze);
    }
    showShift();
    document.addEventListener('cmclockchange',showShift);
    const interval=ui.hired?setInterval(()=>{if(!frozen)meter();},250):null;
    ui.onDispose(()=>{
      document.removeEventListener('cmclockchange',showShift);
      document.removeEventListener('cmcasefreeze',freeze);
      clearInterval(interval);
    });
  };
})();

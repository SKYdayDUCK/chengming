(function () {
  'use strict';
  let continuation;
  window.CMStations.salon=function(ui){
    const root=ui.root;
    const mirror='<defs><linearGradient id="sl-silver" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#6b7370"/><stop offset=".39" stop-color="#ccd1c6"/><stop offset=".53" stop-color="#eef0e7"/><stop offset=".77" stop-color="#acb3ad"/><stop offset="1" stop-color="#6b7673"/></linearGradient><clipPath id="sl-window"><path d="M68 187V99a113 75 0 0 1 226 0v88z"/></clipPath></defs><g stroke="currentColor" fill="none"><path d="M53 194V98a128 88 0 0 1 256 0v96"/><path d="M60 191V98a121 81 0 0 1 242 0v93"/></g><path d="M68 187V99a113 75 0 0 1 226 0v88z" fill="url(#sl-silver)"/><g clip-path="url(#sl-window)"><g class="sl-reflect" opacity=".3" fill="#fff"><path d="M77 215l51-200h19L96 215z M108 215l52-200h5l-51 200z"/></g><path class="sl-chair" d="M99 192q3-26 20-24h20v-8q0-11 11-11h65q11 0 11 11v8h18q15-1 19 24" fill="#566662" opacity=".54"/><g fill="none" stroke="#36453f" stroke-linecap="round"><g class="sl-blade sl-top"><path d="M141 96q20 10 40 12l43 23-44-16" stroke-width="3"/><ellipse cx="139" cy="94" rx="12" ry="6" stroke-width="3"/></g><g class="sl-blade sl-bottom"><path d="M140 122l41-14 45-19-43 25" stroke-width="3"/><ellipse cx="136" cy="124" rx="12" ry="6" stroke-width="3"/></g><circle cx="181" cy="110" r="3" fill="#babfb7"/></g></g><g fill="none" stroke="currentColor"><path d="M28 195h300 M28 202h300 M53 202v16 M303 202v16"/><ellipse cx="284" cy="190" rx="17" ry="2.8"/></g>';
    root.innerHTML='<section class="sl-studio'+(ui.hired?' sl-staff':'')+(ui.night?' sl-evening':'')+'"><div class="sl-frame"><div class="sl-coord">7F　/　WEST</div>'+ui.svg(mirror,'0 0 360 220')+'<div class="sl-frame-label"><span>澄明理发室</span><span>镜台 02</span></div></div><div class="sl-booking"><small>HAIR STUDIO</small><h2>'+(ui.hired?'镜台交接':'员工修剪服务')+'</h2><div class="sl-line"><span></span><span></span></div><div class="sl-tools"></div><p role="status"></p></div></section>';
    const box=root.querySelector('.sl-studio'),controls=box.querySelector('.sl-tools');
    const messages=['每月一次免费修剪。内网福利页开放分时预约。','请先确认修剪长度，每次服务控制在四十分钟以内。','眼镜与随身物件可置于镜台小托盘，离座前请核对带走。'];
    const timingWarning='检测到镜面视觉较实际声响滞后 600 毫秒。请即刻终止服务并确认断发已全部封袋带离。';
    const replay='二号镜台　20:39　/　声音及镜面同轨回放。';
    const status=ui.textSlot(box.querySelector('[role=status]'),ui.hired?[timingWarning,replay,'断发已封袋。请核对随身物品后离座。','柜角旧洗护瓶　/　2021 年早期批次，已隔离。']:messages);
    const initialOptions=['核对理发员胸牌','查阅交接回放'];
    const activeOptions=['轻合剪刀','选择修剪发型','查验洗护瓶签','终止修剪'];
    const replayOptions=['播放剪刀收音与画面帧','查验空椅载荷记录','核查托盘湿发'];
    const seatOptions=['轻合剪刀','查验洗护瓶签','闭眼久睡','终止修剪'];
    const checkoutOptions=['确认封袋并带离','理发员留走一撮断发，仍然离座'];
    const panel=box.querySelector('.sl-booking');
    const receipt=(id,choice,trigger,extra={})=>window.CMIncident?.resolve(id,choice,{host:panel,trigger,date:ui.date,...extra});
    let closeTimeout,resetTimeout,unlock,disposed=false,mirrorButton;
    const owner=ui.hired&&window.CMEmployee.owner();
    const previous=owner&&continuation?.owner===owner?continuation:{};
    continuation=undefined;
    let {serviceUntil=0,pendingTimeout='',sequence=0,bottleIsolated=false,frozenAt=null}=previous;
    const timeReadout=document.createElement('time');
    timeReadout.hidden=true;timeReadout.setAttribute('aria-label','理发剩余时长');
    if(ui.hired){
      ui.reserveChoices(controls,[initialOptions,activeOptions,replayOptions,seatOptions,checkoutOptions,
        ['立即终止修剪','仍继续在镜前修剪'],['常规修剪','确认极端发型','返回镜台'],
        ['隔离旧瓶','用旧瓶洗护','返回镜台']]);
      box.querySelector('.sl-line').after(timeReadout);
      const plate=box.querySelector('.sl-frame svg'),stage=document.createElement('div');
      stage.className='sl-stage';plate.replaceWith(stage);stage.append(plate);
      mirrorButton=document.createElement('button');mirrorButton.type='button';mirrorButton.className='sl-touch';mirrorButton.hidden=true;mirrorButton.setAttribute('aria-label','在镜中轻合剪刀');
      mirrorButton.addEventListener('click',()=>controls.querySelector('[data-scissors]')?.click());stage.append(mirrorButton);
    }else{
      const ribbon=document.createElement('div');ribbon.className='sl-allowance';
      ribbon.innerHTML='<span>每月修剪额度</span><meter min="0" max="1" value="1" aria-label="每月一次"></meter><span>01 次</span>';
      box.querySelector('.sl-line').replaceWith(ribbon);
    }
    function items(list,handler){
      controls.replaceChildren();if(mirrorButton)mirrorButton.hidden=true;
      list.forEach((text,i)=>{
        const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.cmCaseFocus='salon:'+text;
        if(mirrorButton&&(text==='轻合剪刀'||text==='播放剪刀收音与画面帧')){b.dataset.scissors='true';mirrorButton.hidden=false;}
        b.addEventListener('click',()=>handler(i,b));controls.append(b);
      });
    }
    function cutSound(){
      const engine=window.ChengmingAudioEngine;
      if(!engine.getState().soundEnabled)return;
      const graph=engine.getAudioGraph();
      if(!graph)return;
      try {
        const audio=graph.context;
        const src=audio.createBufferSource(),len=Math.ceil(audio.sampleRate*.054);
        const sound=audio.createBuffer(1,len,audio.sampleRate),samples=sound.getChannelData(0);
        for(let i=0;i<len;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(len*.14))*.35;
        src.buffer=sound;const freq=audio.createBiquadFilter();freq.type='highpass';freq.frequency.value=3200;
        src.connect(freq);freq.connect(graph.output);src.start();
      } catch { /* Visual cue also marks the sound. */ }
    }
    function cut(delay,after){
      if(disposed)return;
      clearTimeout(closeTimeout);clearTimeout(resetTimeout);
      delete box.dataset.cue;
      if(delay)ui.setAudioTrack(8);
      cutSound();box.dataset.cue='sound';status.textContent='剪刀声　•';
      const close=()=>{
        box.dataset.cue='mirror';status.textContent=delay?timingWarning:'镜中剪刀随声合拢。';
        resetTimeout=setTimeout(()=>{delete box.dataset.cue;after?.();},370);
      };
      if(delay)closeTimeout=setTimeout(close,600);else close();
    }
    function tryCut(button){
      controls.querySelectorAll('button').forEach(control=>control.disabled=true);
      cut(ui.night,()=>{
        if(!button.isConnected)return;
        if(ui.night){misaligned();return;}
        controls.querySelectorAll('button').forEach(control=>control.disabled=false);
      });
    }
    function misaligned(){
      items(['立即终止修剪','仍继续在镜前修剪'],(i,button)=>{
        if(i===0){finish({mirror:true});return;}
        receipt('SL-01',1,button);
      });
    }
    function inspectBottle(back){
      if(bottleIsolated){
        status.textContent='柜角旧洗护瓶　/　2021 年早期批次，已隔离。';return;
      }
      status.textContent='柜角旧洗护瓶　/　2021 年早期批次。另一只瓶的生产日期留空。';
      const eventKey='SL-04:'+ui.date.getTime()+':'+(++sequence);
      items(['隔离旧瓶','用旧瓶洗护','返回镜台'],(i,button)=>{
        if(i===2){back();return;}
        if(i===0){
          bottleIsolated=true;
          back();status.textContent='柜角旧洗护瓶　/　2021 年早期批次，已隔离。';
        }
        receipt('SL-04',i,button,{eventKey});
      });
    }
    function tick(){
      if(frozenAt!==null)return;
      if(serviceUntil){
        const remaining=Math.max(0,Math.ceil((serviceUntil-performance.now())/1000));
        timeReadout.textContent='剩余 '+String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
        if(!remaining){
          pendingTimeout='SL-05:overrun:'+Date.now();
          finish({expired:true});
        }
      }
      if(pendingTimeout&&receipt('SL-05',3,undefined,{eventKey:pendingTimeout,expired:true}))pendingTimeout='';
    }
    function freeze(event){
      if(event.detail.active){frozenAt??=performance.now();return;}
      if(frozenAt===null)return;
      if(serviceUntil)serviceUntil+=performance.now()-frozenAt;
      frozenAt=null;
    }
    function seat(){
      status.textContent='已登记修剪。单次服务限四十分钟。';
      items(seatOptions,(i,button)=>{
        if(performance.now()>=serviceUntil){tick();return;}
        if(i===0){tryCut(button);return;}
        if(i===1){inspectBottle(seat);return;}
        if(i===2){receipt('SL-05',2,button,{seated:true});return;}
        finish();
      });
    }
    function chooseStyle(){
      status.textContent='请选择修剪样式，并核对工牌照片中的面部轮廓。';
      items(['常规修剪','确认极端发型','返回镜台'],(i,button)=>{
        if(i===2){inspect();return;}
        const eventKey='SL-03:'+Date.now()+':'+(++sequence);
        serviceUntil=performance.now()+40*60000;timeReadout.hidden=false;
        if(i===1)window.CMCaseState?.apply(eventKey+':profile',{
          flag:'salon-face-mismatch',title:'修剪工单人像差异',location:'二号镜台'
        });
        seat();tick();receipt('SL-03',i,button,{eventKey});
      });
    }
    function inspect(){
      status.textContent='理发员胸牌与本人一致。';
      items(activeOptions,(i,button)=>{
        if(i===0){tryCut(button);return;}
        if(i===1){chooseStyle();return;}
        if(i===2){inspectBottle(inspect);return;}
        finish();
      });
    }
    function finish({mirror=false,expired=false}={}){
      ui.setAudioTrack(0);
      const completed=Boolean(serviceUntil)&&!expired;
      serviceUntil=0;
      timeReadout.hidden=!expired;
      box.dataset.ended='true';
      status.textContent=(expired?'续剪已冻结。':'理发员把一撮断发留在托盘边。')+'请亲眼确认断发全部清扫封袋。';
      items(checkoutOptions,(i,button)=>{
        if(i===1){receipt('SL-02',1,button);return;}
        status.textContent='断发已封袋。请核对随身物品后离座。';
        items(['离座并返回镜台'],(_,exit)=>{
          start();
          if(completed&&!mirror)receipt('SL-05',1,exit);
        });
        receipt(mirror?'SL-01':'SL-02',0,button);
      });
    }
    function review(){
      status.textContent=replay;
      items([...replayOptions,'返回镜台'],(i,button)=>{
        if(i!==0)ui.setAudioTrack(0);
        if(i===0){
          controls.querySelectorAll('button').forEach(control=>control.disabled=true);
          cut(true,()=>{
            status.textContent='20:39 归档回放　/　镜面晚于剪刀声 600 毫秒。';
            controls.querySelectorAll('button').forEach(control=>control.disabled=false);
          });
        }else if(i===1){
          status.textContent='空椅下降八厘米，二十分钟后自行回弹。';
          receipt('SL-05',0,button);
        }else if(i===2){
          status.textContent='密封消毒袋未拆。逾二十厘米的湿发已由后勤封袋。';
          receipt('SL-02',2,button);
        }else start();
      });
    }
    function start(){
      ui.setAudioTrack(0);
      bottleIsolated=false;
      delete box.dataset.ended;
      timeReadout.hidden=true;
      status.textContent='二号镜台，请先核对胸牌。';
      items(initialOptions,i=>i===0?inspect():review());
    }
    const timer=ui.hired?setInterval(tick,500):null;
    if(ui.hired){
      document.addEventListener('cmcasefreeze',freeze);
      if(serviceUntil){timeReadout.hidden=false;seat();tick();}
      else if(pendingTimeout){finish({expired:true});tick();}
      else start();
    }else{
      status.textContent='凭实体工牌核销当月一次免费修剪额度。';
      items(['当月额度','预约时长','物品托盘'],(i,b)=>{controls.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));status.textContent=messages[i];});
    }
    ui.onDispose(()=>{
      disposed=true;clearInterval(timer);clearTimeout(closeTimeout);clearTimeout(resetTimeout);
      document.removeEventListener('cmcasefreeze',freeze);
      if(owner===window.CMEmployee.owner()&&owner&&ui.night!==CMClock.isNight()){
        continuation={owner,serviceUntil,pendingTimeout,sequence,bottleIsolated,frozenAt};
      }
    });
  };
})();

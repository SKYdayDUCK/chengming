(() => {
  'use strict';
  function section(wing,step,mode,night,hired) {
    const reverse=wing==='west', danger=mode==='repeat', escaped=mode==='out', lit=night?'#b3cc8a':'#d1d2a2';
    let art='<defs><pattern id="st-concrete" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7l7-7" stroke="#69857a" stroke-width=".7" opacity=".35"/></pattern><radialGradient id="st-doorlight"><stop stop-color="#f7e8b4" stop-opacity=".74"/><stop offset="1" stop-color="#d8dca6" stop-opacity="0"/></radialGradient></defs><rect width="680" height="340" fill="'+(night?'#263c38':'#e6eadf')+'"/>';
    const line=night?'#87a093':'#5c7a6e', ink=night?'#adc3ae':'#385d50', stair=night?'#5d7b68':'#bdcdbd';
    for(let x=32;x<680;x+=32)art+='<path d="M'+x+' 0v340" stroke="'+line+'" opacity=".1"/>';
    for(let y=20;y<340;y+=32)art+='<path d="M0 '+y+'h680" stroke="'+line+'" opacity=".1"/>';
    art+='<g transform="'+(reverse?'translate(680) scale(-1 1)':'')+'"><path d="M110 9h14v304h431V9h14v318H110z" fill="url(#st-concrete)" stroke="'+line+'"/>';
    for(let i=0;i<3;i++) {
      const y=76+i*92;
      art+='<path d="M124 '+y+'h69m264 0h98" stroke="'+line+'" stroke-width="6"/><path d="M131 '+(y-3)+'v-43h30v43m355 0v-43h30v43" stroke="'+line+'" fill="none"/><path d="M136 '+(y-35)+'h16m-17 25h5m381-25h16m-17 25h5" stroke="'+line+'" stroke-width="2"/>';
      if(i===2)continue;
      art+='<g transform="'+(i%2?'translate(650) scale(-1 1)':'')+'">';
      for(const [left,toRight] of [[true,true],[false,false]]) {
        const base=left?193:457, end=left?329:321, d=toRight?1:-1, top=y+(left?0:92), dy=left?1:-1;
        let path='M'+base+' '+top;
        for(let k=0;k<8;k++)path+='h'+(d*17)+'v'+(dy*5.75);
        path+='L'+end+' '+(top+dy*46+5)+' '+base+' '+(top+5)+'Z';
        art+='<path d="'+path+'" fill="'+stair+'" stroke="'+line+'" stroke-width=".9"/><path d="M'+base+' '+(top-17)+'l'+(136*d)+' '+(46*dy)+'m'+(-68*d)+' '+(-23*dy)+'v16" fill="none" stroke="'+line+'" stroke-width="2"/>';
      }
      art+='<path d="M319 '+(y+46)+'h15" stroke="'+line+'" stroke-width="5"/></g>';
    }
    const current=Math.min(step,2), playerY=76+current*92, px=current%2?470:177;
    const doorX=current%2?517:132;
    if(escaped||mode==='return'){
      art+='<ellipse cx="'+(doorX+12)+'" cy="'+(playerY-16)+'" rx="85" ry="70" fill="url(#st-doorlight)"/>';
      art+='<path d="M'+doorX+' '+(playerY-2)+(escaped?'v-42l20 8v34z':'v-42h3v42z')+'" fill="'+lit+'"/>';
    }
    if(mode==='wedged')art+='<path d="M'+doorX+' '+(playerY-2)+'v-42l20 9v31z" fill="#101b16"/><path d="m'+(doorX+6)+' '+(playerY-3)+' 12-3v3z" fill="#b5835b"/>';
    if(mode==='footsteps'||mode==='help'){
      const sourceX=mode==='footsteps'?333:181, sourceY=playerY+31;
      art+='<path d="M'+sourceX+' '+sourceY+'m-13 0q13-15 26 0m-32 6q19-19 38 0" fill="none" stroke="#bb8c69" stroke-width="2" opacity=".8"/>';
    }
    const route=current===0?'M174 69h19':current===1?'M193 69l136 46 128 46h29':'M193 69l136 46 128 46h25m-25 0-136 46-128 46h-20';
    art+='<path class="st-route" d="'+route+'" stroke="'+(danger?'#b67b55':'#62885c')+'" fill="none" stroke-width="3" stroke-dasharray="6 4"/><circle cx="'+px+'" cy="'+(playerY-7)+'" r="8" fill="'+(danger?'#b67b55':'#739958')+'" stroke="'+(night?'#ecedc7':'#f5f5da')+'" stroke-width="3"/></g>';
    for(let i=0;i<3;i++){const n=hired?(i===2&&['repeat','return'].includes(mode)?18:19-i):20-i;art+='<text x="'+(reverse?626:31)+'" y="'+(80+i*92)+'" text-anchor="'+(reverse?'end':'start')+'" fill="'+ink+'" font-family="monospace" font-size="15" letter-spacing="1">'+n+'F</text>';}
    const cx=reverse?167:515;
    art+='<g transform="translate('+cx+' 267)"><rect width="37" height="13" rx="1" fill="'+(night?'#9cbb7a':'#58835c')+'"/><path d="M8 7h19m-4-4 4 4-4 4" fill="none" stroke="'+(night?'#293c30':'#f2f0d5')+'" stroke-width="2"/></g>';
    return art;
  }
  window.CMStations.stairs=function(ui){
    const {root,hired,night}=ui;
    let wing='east', step=0, mode='ready', feedback='',history=[];
    let cornerSince=0, cornerLogged=false, repeatedRoute=false, route=0;
    const visit=Date.now()+'-'+Math.round(performance.now());
    root.innerHTML='<div class="st-chart'+(night?' st-night':'')+'"><div class="st-head"><span>FIRE ESCAPE SECTION</span><span>物业消防安全部</span></div><div class="st-layout"><div class="st-paper"><div class="st-tabs" role="group" aria-label="疏散楼梯间"></div><div class="st-drawing"></div><div class="st-legend"><span>━━　连续扶手</span><span>┄┄　通行方向</span><span>▣　防火门</span></div></div><div class="st-register"><div class="st-status" aria-live="polite"></div><div class="st-buttons"></div><p class="st-feedback" role="status"></p></div></div></div>';
    const tabs=root.querySelector('.st-tabs'), graphic=root.querySelector('.st-drawing'), status=root.querySelector('.st-status'), controls=root.querySelector('.st-buttons');
    const loopWarning='连续两处转角均标为 18F。严禁继续向下，请立刻逆向上行一层并推开防火门返回亮灯办公区。';
    const message=ui.textSlot(root.querySelector('.st-feedback'),['闭门器回位，防火门已落锁。','平台应急灯常亮。',...(hired?[loopWarning,'上层防火门门缝透光。','转角墙面喷号 18F。']:['十八层安全出口。','十九层安全出口。'])]);
    status.innerHTML='<span></span><strong></strong><small></small>';
    const index=status.querySelector(':scope > span');
    const currentFloor=ui.textSlot(status.querySelector('strong'),['亮灯办公区','19F']);
    const historyReadout=ui.textSlot(status.querySelector('small'),['防火门常闭','18F ↓　/　18F ↓　/　19F ↑　/　18F ↓','18F ↓　/　18F ↓　/　19F ↑　/　办公区']);
    const button=(a,label,attr='')=>'<button type="button" data-st="'+a+'" '+attr+'>'+label+'</button>';
    function floor(){return (hired ? 19-step+(repeatedRoute&&step===2?1:0) : 20-step)+'F';}
    function reset(){route++;step=0;mode='ready';feedback='';history=[];cornerSince=0;cornerLogged=false;repeatedRoute=false;}
    function settle(id,index,trigger,eventSuffix=''){
      if(!hired)return false;
      return window.CMIncident?.resolve(id,index,{
        phase:mode, elapsed:cornerSince?performance.now()-cornerSince:0,
        host:graphic, trigger, eventKey:[id,visit,route,index,eventSuffix].join(':')
      });
    }
    function draw(focus){
      const outside=!hired||step===0||mode==='out';
      tabs.innerHTML=button('east','东侧楼梯间','aria-pressed="'+(wing==='east')+'" '+(outside?'':'disabled'))+
        button('west','西侧楼梯间','aria-pressed="'+(wing==='west')+'" '+(outside?'':'disabled'));
      const site=wing==='east'?'EAST':'WEST', repeated=mode==='repeat';
      graphic.innerHTML=ui.svg(section(wing,step,mode,night,hired),'0 0 680 340');
      status.dataset.repeat=String(repeated);
      const current=mode==='out'?'亮灯办公区':floor();
      index.textContent=site+' CORE \u00a0 / \u00a0 '+(hired?'巡检记录':'疏散平面图');
      currentFloor.textContent=current;
      historyReadout.textContent=history.length?history.slice(-4).join('　/　'):'防火门常闭';
      let actions;
      if(mode==='out')actions=button('reset',hired?'返回巡检剖面　↶':'返回楼层平面　↶');
      else if(mode==='footsteps')actions=button('exit','推本层防火门撤出　↗')+button('run','加速向下狂奔　↓');
      else if(mode==='wedged')actions=button('back-door','远离被顶开的防火门')+button('peek','顺门缝向暗处窥视');
      else if(mode==='help')actions=button('exit','推开本层防火门撤离　↗')+button('lean','扒住扶手探头向下');
      else if(mode==='return')actions=button('exit','推开亮灯防火门　↗');
      else if(mode==='corner'){
        actions=button('leave-corner','继续通行')+button('put','堆物占用转角')+button('smoke','在平台转角吸烟')+button('exit','推开防火门　↗');
      } else {
        actions=button('down','向下一层　↓')+button('up','逆向上行　↑',step>0?'':'disabled')+button('exit','推开防火门　↗');
        if(hired&&step===1)actions+=button('corner','在平台转角停步');
      }
      controls.innerHTML=actions;message.textContent=feedback;
      ui.setAudioTrack(mode==='footsteps'||mode==='repeat'?9:0);
      if(focus)(root.querySelector('[data-st="'+focus+'"]:not([disabled])')||controls.querySelector('button'))?.focus({preventScroll:true});
    }
    function leave(){
      mode='out';feedback='闭门器回位，防火门已落锁。';history.push('办公区');cornerSince=0;
    }
    function descend(trigger){
      if(mode==='repeat'){settle('ST-04',0,trigger);return false;}
      step=Math.min(step+1,2);
      if(!hired){feedback=step===2?'十八层安全出口。':'十九层安全出口。';}
      else if(wing==='east'&&night&&step===1){
        mode='footsteps';feedback='您向下走了一步。下方的上行脚步同频反拍，正在逼近。';
      }else if(wing==='west'&&night&&step===1){
        mode='wedged';feedback='防火门被楔块顶住，门缝朝向没有照明的一侧。';
      }else if(wing==='east'&&step===2){
        repeatedRoute=true;mode='repeat';feedback=loopWarning;
      }else if(wing==='west'&&step===2){
        mode='help';feedback='楼道下方传来急跑与呼救。扶手下方看不到人。';
      }else{
        mode='first';feedback='转角墙面喷号 18F。';
      }
      history.push(floor()+' ↓');
      return true;
    }
    function click(e){
      const btn=e.target.closest('[data-st]');if(!btn)return;
      const action=btn.dataset.st, returnFocus=e.detail===0?action:null;
      switch(action){
        case 'east':
        case 'west':
          wing=action;reset();break;
        case 'reset':
          reset();break;
        case 'down':
          if(!descend(btn))return;
          break;
        case 'up':{
          const escaping=mode==='repeat';
          step=Math.max(0,step-1);mode=escaping?'return':'ready';history.push(floor()+' ↑');
          feedback=escaping?'上层防火门门缝透光。':'平台应急灯常亮。';
          break;
        }
        case 'exit':
          if(mode==='repeat'){feedback=loopWarning;break;}
          if(mode==='return')settle('ST-04',1,btn);
          if(mode==='footsteps')settle('ST-01',0,btn);
          if(mode==='help')settle('ST-05',0,btn);
          leave();break;
        case 'back-door':
          settle('ST-02',0,btn);mode='first';feedback='已退开。门磁复位，亮灯通道在前方。';break;
        case 'run':
          settle('ST-01',1,btn);return;
        case 'peek':
          settle('ST-02',1,btn);return;
        case 'lean':
          settle('ST-05',1,btn);return;
        case 'corner':
          mode='corner';cornerSince=performance.now();cornerLogged=false;feedback='转角仅供通行。墙面照明覆盖不到扶手外侧。';break;
        case 'leave-corner':
          settle('ST-03',0,btn);cornerSince=0;mode='first';feedback='已离开转角盲区。';break;
        case 'put':
        case 'smoke':
          settle('ST-03',action==='put'?1:2,btn);return;
        default:
          return;
      }
      draw(returnFocus);
    }
    const patrol=hired?setInterval(()=>{
      if(mode==='corner'&&!cornerLogged&&performance.now()-cornerSince>=60000){
        cornerLogged=Boolean(settle('ST-03',3,controls.querySelector('button')));
      }
    },250):null;
    draw();root.addEventListener('click',click);ui.onDispose(()=>{clearInterval(patrol);root.removeEventListener('click',click);});
  };
})();

(function () {
  'use strict';
  let continuation;
  window.CMStations.clinic = function (ui) {
    const root = ui.root;
    const stop = ui.hired ? ['候诊登记', '问诊应答', '观察床位'] : ['接待台', '候诊区', '诊疗区'];
    const routes = ['M42 183H109V125H147', 'M42 183H186V184H245', 'M42 183H195V111H289V98H389'];
    const signs = [
      ['4F 西侧 · 接待台', '领取就诊卡，登记当前不适症状及最近一次完整睡眠时刻。'],
      ['门外候诊区', '按叫号顺序入内。靠门座席优先礼让行动不便的同事。'],
      ['无障碍通行', '从走廊至诊疗区全程无台阶，转角预留轮椅及平车回转空间。']
    ];
    const plan = '<defs><pattern id="cl-grid" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="currentColor" stroke-width=".45" opacity=".20"/></pattern></defs><rect width="500" height="245" fill="url(#cl-grid)"/><g stroke="currentColor" fill="none" stroke-width="3"><path d="M36 165V42H463V201H294 M268 201H36V193 M179 42V91 M179 128V162H36 M289 42V91 M289 116V162H258 M223 162H179 M327 162H461"/><g stroke-width="1" opacity=".53"><path d="M179 91h34a34 34 0 0 1-34 34 M289 91h26a26 26 0 0 1-26 26 M223 162v35a35 35 0 0 0 35-35"/><rect x="72" y="75" width="68" height="21" rx="4"/><rect x="75" y="98" width="18" height="14" rx="3"/><rect x="338" y="63" width="80" height="35" rx="7"/><path d="M356 63v35 M337 117h62"/>' +
      [190,213,236].map(x => '<rect x="'+x+'" y="60" width="17" height="23" rx="4"/>').join('') +
      '</g></g><g fill="currentColor" font-size="10" font-family="monospace"><text x="75" y="143">01 / DESK</text><text x="195" y="143">02 / WAIT</text><text x="331" y="143">03 / CLINIC</text><text x="35" y="224">WEST CORRIDOR</text></g><path class="cl-route" fill="none"/><circle class="cl-beacon" r="6"/>'+
      (ui.hired?'<g transform="translate(432 119)"><rect width="18" height="23" rx="2" fill="#c79649" stroke="#684636"/><path d="M-1 4h20v7H-1z" fill="#993f36"/><path d="M6 13v-2a3 3 0 0 1 6 0v2m-7 0h8v6H5z" fill="none" stroke="#f4e1af"/></g>':'');
    root.innerHTML = '<section class="cl-station'+(ui.hired?' cl-internal':'')+(ui.night?' cl-late':'')+'"><header><span>MEDICAL CLINIC　/　04 W</span><span>园区医务值班中心</span></header><div class="cl-body"><div class="cl-drawing"><h2>'+ (ui.hired?'诊疗值班台':'候诊与无障碍通行')+'</h2>'+ui.svg(plan,'0 0 500 245')+'<nav aria-label="医务室区域">'+stop.map((s,i)=>'<button type="button" data-step="'+i+'"><small>0'+(i+1)+'</small>'+s+'</button>').join('')+'</nav></div><div class="cl-slip"><div class="cl-pulse" aria-hidden="true">'+ui.svg('<path d="M0 18H45l4-4 5 8 6-21 6 32 6-15h9l4-4 5 4h50"/>','0 0 140 36')+'</div><h3></h3><div class="cl-actions"></div><p class="cl-report" role="status"></p></div></div></section>';
    const find = s => root.querySelector(s);
    const strip=document.createElement('div'); strip.className='cl-strip';
    strip.innerHTML=ui.hired?'<span>无病停留　<time></time></span><span>观察床　30 分钟　/　禁止入睡</span>':'<span>候诊叫号　<strong>013</strong></span><span>常备物品　/　创口贴、无菌敷料</span>';
    find('.cl-station header').after(strip);
    if(ui.hired){
      const warning=document.createElement('button');warning.type='button';warning.className='cl-seal';warning.textContent='密封上锁　/　红黄色医疗废料箱禁触区';
      warning.addEventListener('click',()=>window.CMIncident?.open('CL-05',{
        host:warning,trigger:warning,eventKey:sessionKey('CL-05')
      }));
      find('.cl-drawing nav').before(warning);
    }
    const actions = find('.cl-actions');
    const questions=['体温多少度？','哪里不舒服？','你在哪个部门？','昨天几点下班？'];
    const unsafeAnswer='该提问与当前病情无关。依据医务室守则第一条，请保持沉默，切勿顺口作答。';
    const registration='登记项目　当前不适症状、最近一次完整睡眠时刻。';
    const report = ui.textSlot(find('.cl-report'),ui.hired?[
      {text:unsafeAnswer,className:'cl-alert'},registration,...questions,'观察剩余　00 : 00　请离场','已记录与当前病情直接相关的项目。'
    ]:signs.map(([,copy])=>copy));
    const title = ui.textSlot(find('.cl-slip h3'),ui.hired?[...stop,'问诊　04 / 04','本次问诊结束']:signs.map(([label])=>label));
    const owner=ui.hired&&window.CMEmployee.owner();
    const previous=owner&&continuation?.owner===owner?continuation:{};
    continuation=undefined;
    let {waitingUntil=0,bedUntil=0,active=0,visit=false,diverted=false,bedExpired=false,
      waitingKey='',bedKey='',sequence=0,frozenAt=null,waitingStatus='未登记'}=previous;
    let timer, examCount=0, bedOffer=false;
    const pending=previous.pending||[];
    const station=find('.cl-slip');
    const receipt=(id,choice,options={})=>window.CMIncident?.resolve(id,choice,{host:station,date:ui.date,...options});
    const sessionKey=id=>id+':'+ui.date.getTime()+':'+(++sequence);
    const timeLeft=end=>{
      const seconds=Math.max(0,Math.ceil((end-performance.now())/1000));
      return String(Math.floor(seconds/60)).padStart(2,'0')+' : '+String(seconds%60).padStart(2,'0');
    };
    const tick = () => {
      if(!ui.hired||frozenAt!==null)return;
      const now=performance.now();
      const time=strip.querySelector('time');
      time.textContent=waitingUntil?timeLeft(waitingUntil):waitingStatus;
      if(waitingUntil&&now>=waitingUntil){
        waitingUntil=0;
        time.textContent=waitingStatus='00:00　已超时';
        if(active===0)reception();
        pending.push(['CL-02',1,{host:strip,eventKey:waitingKey,expired:true}]);
      }
      if(bedUntil&&now>=bedUntil){
        bedUntil=0;bedOffer=false;
        bedExpired=true;
        if(active===2)bed();
        pending.push(['CL-04',4,{eventKey:bedKey,expired:true}]);
      }else if(bedUntil&&active===2&&!bedOffer){
        report.textContent='一号观察床　剩余 '+timeLeft(bedUntil)+'　/　保持清醒';
      }
      if(pending.length&&receipt(...pending[0]))pending.shift();
    };
    function freeze(event){
      if(event.detail.active){frozenAt??=performance.now();return;}
      if(frozenAt===null)return;
      const paused=performance.now()-frozenAt;
      if(waitingUntil)waitingUntil+=paused;
      if(bedUntil)bedUntil+=paused;
      frozenAt=null;
    }
    function buttons(labels, action) {
      actions.replaceChildren();
      labels.forEach((label,i)=>{
        const b=document.createElement('button');
        b.type='button'; b.textContent=label;b.dataset.cmCaseFocus='clinic:'+label;
        b.addEventListener('click',()=>action(i,b)); actions.append(b);
      });
    }
    function reception(){
      const labels=waitingUntil?['退回门外候诊']:['领取就诊卡','登记无病陪诊'];
      if(ui.night)labels.push('核对闭诊药品台账');
      report.textContent=waitingUntil?'陪诊联已登记。同行病患的诊疗单单独核销。':visit?'就诊卡　013 · 已登记':registration;
      buttons(labels,(i,button)=>{
        if(labels[i]==='核对闭诊药品台账'){
          const opened=window.CMIncident?.open('CL-03',{
            host:station,trigger:button,eventKey:sessionKey('CL-03'),onClose:()=>ui.setAudioTrack(0)
          });
          if(opened)ui.setAudioTrack(8);
        }else if(waitingUntil){
          if(performance.now()>=waitingUntil){tick();return;}
          waitingUntil=0;
          waitingStatus='已退出';
          reception();report.textContent='请在门外候诊。';
          tick();
          receipt('CL-02',0,{host:strip,trigger:button});
        }else if(i===1){
          waitingKey=sessionKey('CL-02');
          waitingUntil=performance.now()+15*60000;
          reception();tick();
        }else{
          visit=true;
          report.textContent='就诊卡　013 · 请在门外候诊。';
        }
      });
    }
    function bed(){
      bedOffer=false;
      if(bedExpired){
        report.textContent='一号观察床　剩余 00:00　/　请离床';
        buttons(['离开观察床'],()=>{bedExpired=false;select(0);});
      }else if(!bedUntil){
        report.textContent='一号观察床　/　空床';
        buttons(['登记短时观察','从门外查看床头自检日志'],(i,button)=>{
          if(i===1){receipt('CL-04',0,{trigger:button});return;}
          if(waitingUntil){report.textContent='当前为无病陪诊。请先到门外候诊并结清陪诊登记。';return;}
          bedKey=sessionKey('CL-04');
          bedUntil=performance.now()+30*60000;
          bed();tick();
        });
      }else{
        report.textContent='一号观察床　剩余 '+timeLeft(bedUntil)+'　/　保持清醒';
        buttons(['清醒离床','闭眼睡去','查看留院建议'],(i,button)=>{
          if(performance.now()>=bedUntil){tick();return;}
          if(i===1){receipt('CL-04',2,{trigger:button,bedOccupied:true});return;}
          if(i===2){
            bedOffer=true;
            report.textContent='留院联写着「次晨离区」。签字栏已印出员工编号。';
            buttons(['拒绝留宿并起身','签署留院过夜'],(n,sign)=>{
              if(!bedUntil||performance.now()>=bedUntil){tick();return;}
              if(n===1){receipt('CL-04',3,{trigger:sign,bedOccupied:true});return;}
              bedUntil=0;bedOffer=false;select(0);receipt('CL-04',1,{trigger:sign});
            });
            return;
          }
          bedUntil=0;select(0);receipt('CL-04',1,{trigger:button});
        });
      }
    }
    function select(i) {
      ui.setAudioTrack(0);
      active=i;
      find('.cl-route').setAttribute('d',diverted?routes[2]:routes[i]);
      const xy=[[147,125],[245,184],[389,98]][diverted?2:i], beacon=find('.cl-beacon');
      beacon.setAttribute('cx',xy[0]);beacon.setAttribute('cy',xy[1]);
      root.querySelectorAll('[data-step]').forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
      title.textContent=ui.hired?stop[i]:signs[i][0];
      report.textContent=''; actions.replaceChildren();
      if (!ui.hired) {
        report.textContent=signs[i][1];return;
      }
      if (!i) {
        reception();return;
      }
      if (i===1) {
        let question=0, unsafeReply=false;
        const examKey='CL-01:'+ui.date.getTime()+':'+(++examCount);
        function ask(){
          ui.setAudioTrack(0);
          report.classList.remove('cl-alert');title.textContent='问诊　0'+(question+1)+' / 04';
          report.textContent=questions[question];
          buttons(['回答','保持沉默'],(answer,button)=>{
            const unsafe=question>=2 && answer===0;
            report.classList.toggle('cl-alert',unsafe);
            report.textContent=unsafe?unsafeAnswer:answer?'未作答。':'已记录与当前病情直接相关的项目。';
            if(unsafe&&!unsafeReply){
              unsafeReply=true;diverted=true;
              find('.cl-route').setAttribute('d',routes[2]);
              find('.cl-beacon').setAttribute('cx','389');find('.cl-beacon').setAttribute('cy','98');
              receipt('CL-01',1,{trigger:button,eventKey:examKey,question:questions[question]});
            }
            if(unsafe)ui.setAudioTrack(8);
            buttons([question===3?'结束问诊':'下一项'],()=>{
              if(++question<4){ask();return;}
              ui.setAudioTrack(0);
              report.classList.remove('cl-alert');title.textContent='本次问诊结束';report.textContent='录音已归档。';
              buttons(['结束问诊并离开'],(_,exit)=>{
                if(!unsafeReply)diverted=false;
                select(0);
                if(!unsafeReply)receipt('CL-01',0,{trigger:exit});
              });
            });
          });
        }
        ask();return;
      }
      bed();tick();
    }
    root.querySelectorAll('[data-step]').forEach((b,i)=>b.addEventListener('click',()=>{report.classList.remove('cl-alert');select(i);}));
    if(ui.hired){
      timer=setInterval(tick,500);
      document.addEventListener('cmcasefreeze',freeze);
    }
    ui.onDispose(()=>{
      clearInterval(timer);
      document.removeEventListener('cmcasefreeze',freeze);
      if(owner===window.CMEmployee.owner()&&owner&&ui.night!==CMClock.isNight()){
        continuation={owner,waitingUntil,bedUntil,active,visit,diverted,bedExpired,
          waitingKey,bedKey,sequence,frozenAt,waitingStatus,pending};
      }
    });
    select(active);tick();
  };
})();

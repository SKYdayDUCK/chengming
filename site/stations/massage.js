(function () {
  'use strict';
  window.CMStations.massage = function (ui) {
    const root=ui.root;
    const date=ui.date;
    const dateKey=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.');
    const drawing='<defs><pattern id="ms-grain" width="13" height="19" patternUnits="userSpaceOnUse"><path d="M1 2q12 5 1 11" fill="none" stroke="currentColor" opacity=".08"/></pattern></defs><rect width="500" height="220" fill="url(#ms-grain)"/><g stroke="currentColor" fill="none" stroke-width="1.7"><path d="M38 160h420 M58 156V75q0-9 11-9h34q10 0 10 12v78 M56 126h60 M63 130l-4 28 M106 130l4 28 M133 156V75q0-9 11-9h34q10 0 10 12v78 M131 126h60 M137 130l-4 28 M182 130l4 28"/><path d="M240 139h107l9-38q2-9 12-9h41q8 0 8 8l-12 48H241q-9 0-9-6t8-3z M247 149l-5 11 M398 150l5 10 M284 138l8-7"/><path d="M242 35h137 M365 36v19l-15 23h31l-13-23 M432 146h26 M436 147v12 M454 147v12 M442 143v-9l3-3v-4h4v4l3 3v9z"/></g><g class="ms-light"><path d="M355 79l-25 46h75l-30-46" fill="currentColor" opacity=".12"/></g><g font-size="10" font-family="monospace" fill="currentColor"><text x="55" y="186">01　/　WAITING</text><text x="237" y="186">02　/　TREATMENT</text><text x="434" y="186">TRAY</text></g>';
    root.innerHTML='<section class="ms-book'+(ui.night?' ms-night':'')+'"><div class="ms-spine" aria-hidden="true"></div><div class="ms-top"><span>工间理疗</span><time>'+dateKey+'</time></div><div class="ms-spread"><div class="ms-plate"><div class="ms-cap">7F EAST　/　理疗室</div><h2>'+(ui.hired?'理疗交接联':'工间预约时段')+'</h2>'+ui.svg(drawing,'0 0 500 220')+'<div class="ms-print"><span>候诊区　2 席</span><span>每场　30 min</span></div></div><div class="ms-sheet"><div class="ms-cap">'+(ui.hired?'当班服务记录':'预约服务说明')+'</div><h3></h3><div class="ms-choices"></div><output aria-live="polite"></output></div></div></section>';
    const el=s=>root.querySelector(s), title=el('h3'),choices=el('.ms-choices');
    const record=ui.hired?window.CMEmployee.read():null;
    const cancelMessage=record?(record.name||'员工')+'，工号 000000，取消服务。制度中止口令已生效。理疗服务强制结束，请立即起身并迅速离开七楼东侧。':'';
    const out=ui.textSlot(el('output'),ui.hired?[
      cancelMessage,'预约已取消。请从东侧门厅离场。','深褐玻璃瓶　/　生产日期与成分缺失。已登记封存。','本次耗材　/　成分与生产日期已核对。','请先核对工号与在职名册。','对方遮住面部，始终没有开口。','无生产日期、无成分贴标。请勿使用。'
    ]:['场次间隙整理床单与物品托盘。','09:00 — 09:30　肩颈舒缓与肌肉拉伸。']);
    function choicesFor(list,cb) {
      choices.replaceChildren();list.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t; b.addEventListener('click',()=>cb(i,b));choices.append(b);});
    }
    if (!ui.hired) {
      title.textContent='查看分时服务';out.textContent='场次间隙整理床单与物品托盘。';
      const slots=[['09:00','09:30'],['11:30','12:00'],['14:00','14:30'],['16:30','17:00']];
      choicesFor(slots.map(s=>s[0]),(i,b)=>{
        choices.querySelectorAll('button').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
        out.textContent=slots[i].join(' — ')+'　肩颈舒缓与肌肉拉伸。';
      });
      return;
    }
    const room=el('.ms-book');
    const rosterElement=document.createElement('div');rosterElement.className='ms-roster';el('.ms-top').after(rosterElement);
    const roster=ui.textSlot(rosterElement,['理疗交接联　/　已关闭','当班工号　/　待核验','当班工号　/　未能核验','当班工号　/　已核实在职']);
    const stopLabel='高声报出姓名、工号并声明取消服务';
    const sheet=el('.ms-sheet');
    const redLamp=document.createElementNS('http://www.w3.org/2000/svg','circle');
    const lampAttrs={cx:405,cy:44,r:6,fill:'#b03c36',stroke:'#e4b49a','stroke-width':1,visibility:'hidden'};
    Object.entries(lampAttrs).forEach(([attr,value])=>redLamp.setAttribute(attr,value));
    el('.ms-plate svg').append(redLamp);
    const receipt=(id,choice,trigger,extra={})=>window.CMIncident?.resolve(id,choice,{host:sheet,trigger,date:ui.date,...extra});
    let sealed=false, sequence=0;
    const waiting=['核对技师胸牌','查看服务中红灯','核查床铃线号与旧联'];
    const verification=ui.night?['取消预约并离开','进入未核验隔间','核对托盘瓶签']:['进入预约隔间','取消预约并离开','核对托盘瓶签'];
    const treatment=['核对精油瓶签','继续腕部理疗','保持清醒完成服务','闭眼任自己睡熟',stopLabel];
    const canceled=['返回候诊区'];
    ui.reserveChoices(choices,[waiting,verification,treatment,canceled,
      ['安静等候','从东侧门厅离场','推开亮红灯的隔间门','打听他人的预约详情'],
      [stopLabel,'接受未核验技师服务'],[stopLabel,'忍住疼痛，继续接受理疗'],
      ['拒用并核对封存联','同意涂抹无签精油','返回交接联']]);
    function leave(spoken, ended=false) {
      ui.setAudioTrack(0);
      room.dataset.status='closed';redLamp.setAttribute('visibility','hidden');title.textContent='服务中止';roster.textContent='理疗交接联　/　已关闭';choicesFor(canceled,()=>start());
      if(ended){
        title.textContent='理疗服务结束';
        out.textContent='由本人确认的结束时刻　/　'+CMClock.timeLabel(ui.date)+'。请从东侧门厅离场。';
      }else out.textContent=spoken?cancelMessage:'预约已取消。请从东侧门厅离场。';
    }
    function service() {
      room.dataset.status='active';title.textContent='二号隔间';
      out.textContent='床侧呼叫铃已接通。请保持清醒。';
      choicesFor(treatment,(i,button)=>{
        if(i===0){inspectTray(service);return;}
        if(i===1){pressure();return;}
        if(i===3){receipt('MS-02',1,button);return;}
        if(i===2){leave(false,true);receipt('MS-02',0,button);return;}
        leave(true);
      });
    }
    function pressure(){
      ui.setAudioTrack(8);
      title.textContent='二号隔间 · 床侧压力表';
      out.textContent='床侧压力已越过安全阈值。右腕暂时无法抽开，床铃亮起。';
      choicesFor([stopLabel,'忍住疼痛，继续接受理疗'],(i,button)=>{
        if(i===0)leave(true);
        receipt('MS-03',i,button);
      });
    }
    function inspectTray(back){
      if(!ui.night){
        out.textContent='本次耗材　/　成分与生产日期已核对。';return;
      }
      if(sealed){
        out.textContent='深褐玻璃瓶　/　封存联在册，纸边缺口已复核。';return;
      }
      title.textContent='二号隔间 · 耗材托盘';
      out.textContent='理疗灯熄灭五分钟后自行重启。深褐精油瓶没有生产日期和成分。';
      choicesFor(['拒用并核对封存联','同意涂抹无签精油','返回交接联'],(i,button)=>{
        if(i===2){back();return;}
        if(i===0){
          sealed=true;
          back();
          out.textContent='深褐玻璃瓶　/　生产日期与成分缺失。已登记封存。';
        }
        receipt('MS-04',i,button);
      });
    }
    function unverified(){
      room.dataset.status='active';
      title.textContent='二号隔间 · 工号未核验';
      out.textContent='技师仍未开口。交接联的在职工号开始逐格变化。';
      choicesFor([stopLabel,'接受未核验技师服务'],(i,button)=>{
        if(i===0){
          leave(true);
          out.textContent=cancelMessage+' 交接联结束时刻 '+CMClock.timeLabel(ui.date)+'。';
          receipt('MS-01',2,button);
          return;
        }
        roster.textContent='当班工号　/　000000';
        receipt('MS-01',1,button);
      });
    }
    function occupied(){
      const eventKey='MS-06:'+ui.date.getTime()+':'+(++sequence);
      redLamp.setAttribute('visibility','visible');
      title.textContent='二号隔间 · 服务中';
      out.textContent='门侧红灯亮着，候诊台尚未发出你的预约联。';
      choicesFor(['安静等候','从东侧门厅离场','推开亮红灯的隔间门','打听他人的预约详情'],(i,button)=>{
        if(i===0)start();
        if(i===1){
          leave(false);
          out.textContent='已离开候诊区。其他访客的预约信息仍受保护。';
        }
        receipt('MS-06',i<2?0:i-1,button,{eventKey:eventKey+':'+(i<2?0:i-1)});
      });
    }
    function verify(){
      ui.setAudioTrack(ui.night?8:0);
      title.textContent=ui.night?'名册核验异常':'名册核验完成';
      room.dataset.status=ui.night?'unverified':'verified';
      roster.textContent=ui.night?'当班工号　/　未能核验':'当班工号　/　已核实在职';
      out.textContent=ui.night?'对方遮住面部，始终没有开口。':'在职　/　胸牌与本人一致。';
      choicesFor(verification,(i,button)=>{
        if(i===2){inspectTray(verify);return;}
        if(verification[i]==='取消预约并离开'){
          leave(false);
          if(ui.night)receipt('MS-01',0,button);
        }else if(ui.night)unverified();
        else service();
      });
    }
    function start() {
      ui.setAudioTrack(0);
      sealed=false;redLamp.setAttribute('visibility','hidden');
      room.dataset.status='waiting';title.textContent='当班技师';roster.textContent='当班工号　/　待核验';
      out.textContent='请先核对工号与在职名册。';
      choicesFor(waiting,(i,button)=>{
        if(i===0){verify();return;}
        if(i===1){occupied();return;}
        out.textContent='前台接收时刻早于按键十五秒。旧联较早的结束时刻旁批注「已口头取消服务」。';
        receipt('MS-05',0,button);
      });
    }
    start();
  };
})();

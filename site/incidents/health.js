(() => {
  'use strict';

  const action = (label, level, title, text, fx, options) =>
    ({ label, level, title, text, fx, variant:fx==='A4'?'stamp':undefined, ...options });
  function stampUniform(ctx, receipt) {
    if (!receipt.committed || receipt.owner !== window.CMEmployee.owner()) return;
    window.CMCaseState.apply(receipt.eventKey+':uniform',{
      pollution:'stain',source:'早期洗护批次残留',title:'旧洗护品沾染工服',
      contactId:receipt.contactId,contactAt:ctx.date.getTime()
    });
  }
  const clips=window.CMClips||={};
  const svgText=(x,y,copy,extra='')=>'<text x="'+x+'" y="'+y+'" '+extra+'>'+copy+'</text>';
  const instrument=(header,subhead,body)=>
    '<rect width="760" height="382" fill="#132623"/><rect x="51" y="43" width="658" height="296" rx="10" fill="#203632" stroke="#658178"/>'+
    '<path d="M68 103H692M68 306H692" stroke="#698278"/><g fill="#dceadf">'+svgText(75,83,header,'font-size="25"')+
    svgText(682,81,subhead,'font-size="15" text-anchor="end" fill="#abc1b4"')+body+'</g>';

  const traces={
    reply:['诊室问诊录音','4F 西侧','现场问话','非病情应答',[148,328],[218,404],'应答截段　归档'],
    empty:['一号观察床自检','4F 西侧','护士站接收','床头按键',[176,389],[],'空床 · 两段呼叫间隔'],
    sleep:['床侧生命监测','观察床 01','心电','起身指令',[100,214,328,442],[],'01 固定 · 起身无响应'],
    bell:['二号隔间床铃','7F 东侧','前台接收','床侧按键',[164],[443],'接收早于按键 15 秒'],
    gate:['背板门磁同步对照','20F / B2','第七排背板门磁','核心机房气密门',[302],[302],'21:14　两端同戳解闭']
  };
  clips['D4-HEALTH']={
    duration:1640, viewport:'40 31 680 321', title:'现场双轨记录',
    mount(g,{variant}){
      const [title,room,top,bottom,startsA,startsB,result]=traces[variant];
      const track=(starts,y)=>{
        const pulses=starts.map(x=>'H'+x+'l6 -6 5 15 7 -34 6 40 6 -19 8 4').join('');
        return 'M110 '+y+pulses+'H650';
      };
      g.innerHTML=instrument(title,room,
        '<rect x="91" y="116" width="575" height="165" fill="#172d29" stroke="#51736a"/>'+
        '<path d="M110 170H650m-540 75H650" stroke="#6c897c" stroke-dasharray="3 4"/>'+
        svgText(110,142,top,'font-size="17"')+svgText(110,218,bottom,'font-size="17"')+
        '<path data-rail d="'+track(startsA,170)+'" pathLength="1" fill="none" stroke="#a5d9c8" stroke-width="2"/>'+
        '<path data-rail d="'+track(startsB,245)+'" pathLength="1" fill="none" stroke="#ebb780" stroke-width="2"/>'+
        svgText(678,328,result,'data-result font-size="15" text-anchor="end"'));
      const rails=g.querySelectorAll('[data-rail]');
      const resultText=g.querySelector('[data-result]');
      return progress=>{
        for(const rail of rails)rail.setAttribute('stroke-dasharray',progress+' 1');
        resultText.setAttribute('opacity',progress>=.77?1:0);
      };
    }
  };
  clips['D3-HEALTH']={
    duration:1330, viewport:'40 31 680 321', title:'床侧压力监测',
    mount(g,{variant}){
      g.innerHTML=instrument('二号隔间压力表','7F 东侧',
        '<rect x="123" y="177" width="514" height="37" rx="4" fill="#142521" stroke="#8aa79a"/>'+
        '<rect data-meter x="124" y="178" width="0" height="35" rx="3" fill="#9cc8ad"/>'+
        '<path d="M477 161v67" stroke="#f0b58f" stroke-width="3"/>'+
        svgText(124,248,'零位','font-size="17"')+svgText(477,248,'安全阈值','text-anchor="middle" font-size="17"')+
        svgText(637,292,'','data-state text-anchor="end" font-size="21"'));
      const meter=g.querySelector('[data-meter]');
      const label=g.querySelector('[data-state]');
      return progress=>{
        const width=variant==='cancel'&&progress>.58?Math.max(0,438*(1-progress)/.42):Math.min(438,710*progress);
        const over=width>=353;
        meter.setAttribute('width',width);
        meter.setAttribute('fill',over?'#b95044':'#9cc8ad');
        label.textContent=progress>=.97&&variant==='cancel'?'口令核验 · 压力归零':over?'越过安全阈值':'压力监测';
      };
    }
  };
  clips['D1-HEALTH']={
    duration:2060, viewport:'40 31 680 321', title:'空椅液压载荷回放',
    mount(g){
      g.innerHTML=instrument('二号理发椅 · 液压回放','20:39 闭店记录',
        '<path d="M155 268h192M244 267v-85" stroke="#9db4a7" stroke-width="8"/>'+
        '<g data-chair><path d="M206 126v57h77v-18" fill="none" stroke="#c8ddd2" stroke-width="17" stroke-linejoin="round"/>'+
        '<path d="M201 177h91" stroke="#759b8b" stroke-width="10" stroke-linecap="round"/></g>'+
        '<path d="M359 128h254m-254 96h254" stroke="#8ba89a" stroke-dasharray="3 5"/>'+
        svgText(381,175,'载荷　0.0 kg','font-size="25"')+svgText(381,258,'','data-height font-size="20"'));
      const chair=g.querySelector('[data-chair]');
      const height=g.querySelector('[data-height]');
      return p=>{
        const drop=p<.25?p*4:p<.76?1:Math.max(0,1-(p-.76)/.24);
        chair.setAttribute('transform','translate(0 '+(drop*37)+')');
        height.textContent=p>=.99?'20 分钟后回弹':drop>=.98?'椅高下降 8 cm':'空椅基准高度';
      };
    }
  };
  const fields={
    drug:['闭诊配药终端','4F 西侧',['症状：发热','熟人姓名：已登记','离场提示：待签发'],['症状：','熟人姓名：','沿西侧走廊离场']],
    overnight:['观察床留院登记','床位 01',['次晨离区：待签退','诊疗状态：留院'],['次晨离区：待复诊','诊疗状态：锁定']],
    technician:['理疗交接联','7F 东侧',['在职工号：待核验','预约工号：000000'],['在职工号：000000','预约工号：000000']],
    oil:['理疗预约联','二号隔间',['步骤一：检查瓶签','步骤二：涂抹精油','结束时刻：已录入'],['步骤一：','步骤二：','结束时刻：已录入']],
    face:['门禁人像比对','工牌 000000',['工牌照片：已读取','实时轮廓：比较中'],['工牌照片：已读取','实时轮廓：差异过大']],
    tag:['第七排背板坐标','20F 档案',['铝牌：读取中','残签：读取中'],['铝牌：B2 / R-07','残签：核心机房']],
    locked:['闭馆出口指示','20F 阅览区',['北侧出口　↑','入口磁门　←','第七排书架　→'],['归档批次　R-07','归档批次　R-07','归档批次　R-07']]
  };
  clips['B1-HEALTH']={
    duration:1460, viewport:'40 31 680 321', title:'现场字段变更',
    mount(g,{variant}){
      const [header,room,before,after]=fields[variant];
      g.innerHTML=instrument(header,room,before.map((line,i)=>
        svgText(101,157+i*53,line,'data-field font-size="25"')).join(''));
      const rows=g.querySelectorAll('[data-field]');
      return progress=>{
        rows.forEach((row,i)=>{
          const count=Math.max(before[i].length,after[i].length);
          const end=Math.max(0,Math.floor(Math.min(1,(progress-.12*i)/.7)*count));
          row.textContent=after[i].padEnd(count).slice(0,end)+before[i].slice(end);
          row.setAttribute('fill',variant==='face'&&i===1&&end>7?'#f3a490':'#dceadf');
        });
      };
    }
  };
  const markedSurfaces={
    waste:['医废转运箱','4F 西侧',
      '<rect x="136" y="133" width="228" height="143" rx="8" fill="#a77534" stroke="#e1c16c"/><path d="M138 142h224v45H138z" fill="#923e38"/><path d="M235 158v-16a11 11 0 0 1 22 0v16m-27 0h32v28h-32z" fill="none" stroke="#f0deaa" stroke-width="3"/><path d="M374 243q56-48 98-47l68 12q21 3 17 21-3 12-25 11l-46-5q-21 1-24 15h79q21 1 21 18h-186z" fill="#baa38c"/>',
      548,227,'转运箱锁闭 · 指腹异常残痕'],
    hair:['断发封袋','7F 西侧',
      '<path d="M216 143h304l-17 139H231z" fill="#a9997c" stroke="#d3c69d"/><path d="M214 145h309v19H214z" fill="#6f674f" stroke="#cabd99"/><path d="M379 161q25 42-58 65m70-68q51 38-50 83m64-83q42 61-29 82m32-82q78 42 9 83" fill="none" stroke="#272521" stroke-width="3"/>',
      397,166,'封口留有断发 · 生物锚点外流'],
    wash:['洗护接触残留','7F 西侧',
      '<path d="M233 269l41-42 69-18 13-52a49 49 0 0 1 94 15l-14 55 100 34 22 34H218z" fill="#a89987"/><path d="M344 216l32 62 52-58 120 44 13 31H217l22-32z" fill="#65818a" stroke="#9ab1b5"/><path d="M441 175q-27 2-24 33 3 9 12 6l8-12" fill="none" stroke="#664f49" stroke-width="4"/>',
      433,209,'耳后留痕 · 工服衣领沾染']
  };
  clips['E1-HEALTH']={
    duration:1420, viewport:'40 31 680 321', title:'接触残痕',
    mount(g,{variant}){
      const [title,room,shape,x,y,result]=markedSurfaces[variant];
      g.innerHTML=instrument(title,room,shape+
        '<g data-mark transform="translate('+x+' '+y+')" fill="#592831"><ellipse rx="8" ry="5"/><ellipse cx="7" cy="13" rx="4" ry="9"/><ellipse cx="-4" cy="25" rx="3" ry="6"/></g>'+
        svgText(676,328,result,'font-size="15" text-anchor="end" data-result'));
      const mark=g.querySelector('[data-mark]');
      const resultText=g.querySelector('[data-result]');
      return p=>{
        const bloom=Math.max(0,(p-.14)/.86);
        mark.setAttribute('opacity',bloom);
        mark.setAttribute('transform','translate('+x+' '+y+') scale('+bloom+')');
        resultText.setAttribute('opacity',p>=.85?1:0);
      };
    }
  };
  clips['E2-HEALTH']={
    duration:1600, viewport:'40 31 680 321', title:'二号隔间照明与床铃',
    mount(g,{variant}){
      const dreaming=variant==='dream';
      g.innerHTML=instrument(dreaming?'按摩床侧呼叫':'二号隔间照明','7F 东侧',
        '<path d="M251 149h257" stroke="#5a766a" stroke-width="11" stroke-linecap="round"/>'+
        '<path data-light d="M251 149h257" stroke="#ecdca9" stroke-width="9" stroke-linecap="round"/>'+
        '<path d="M178 230h401v39H178zM188 270v20m380-20v20" fill="#708579" stroke="#b3c1a9" stroke-width="3"/>'+
        '<circle data-bell cx="563" cy="247" r="9" fill="#e2b26e"/>'+
        svgText(681,328,dreaming?'本人确认：空白':'耗材封存：深褐无签精油','data-result text-anchor="end" font-size="16"'));
      const light=g.querySelector('[data-light]');
      const bell=g.querySelector('[data-bell]');
      const result=g.querySelector('[data-result]');
      return p=>{
        light.setAttribute('opacity',dreaming?.08:p>=.55?1:0);
        bell.setAttribute('opacity',dreaming?(p>=.99||Math.floor(p*5)%2===0?1:.12):.15);
        result.setAttribute('opacity',p>=.82?1:0);
      };
    }
  };
  const chair='<path d="M-43 18v54h84m-46 0v39m-30 0h64" stroke="#91a799" stroke-width="7" fill="none"/>';
  const reader='<circle cy="-31" r="19" fill="#b5c8bd"/><path d="M-36 50q-4-53 36-53t36 53z" fill="#9cb4a5"/>';
  clips['C2-HEALTH']={
    duration:1400, viewport:'40 31 680 321', title:'实景座位与镜面座位',
    mount(g,{variant}){
      const sleep=variant==='sleep';
      g.innerHTML=instrument('二号镜台 · 座位对照','7F 西侧',
        '<path d="M380 117v178" stroke="#799b8d" stroke-dasharray="5 6"/>'+
        svgText(84,140,'实景','font-size="17"')+svgText(402,140,'镜面','font-size="17"')+
        '<g transform="translate(214 172)">'+chair+'<g data-live>'+reader+'</g></g>'+
        '<g transform="translate(544 172)">'+chair+'<g data-mirror>'+reader+'</g></g>'+
        svgText(681,328,sleep?'本人仍在椅上 · 镜面已空':'本人已离座 · 镜中仍有人','data-result text-anchor="end" font-size="15"'));
      const live=g.querySelector('[data-live]');
      const mirror=g.querySelector('[data-mirror]');
      const result=g.querySelector('[data-result]');
      return p=>{
        live.setAttribute('opacity',sleep||p<.39?1:0);
        mirror.setAttribute('opacity',!sleep||p<.82?1:0);
        result.setAttribute('opacity',p>=.84?1:0);
      };
    }
  };
  clips['C4-HEALTH']={
    duration:1480, viewport:'40 31 680 321', title:'静区阅览桌监控',
    mount(g){
      g.innerHTML=instrument('静区阅览桌 · 对焦','20F 阅览区',
        '<path d="M143 131h474v155H143z" fill="#17322f" stroke="#90a599"/>'+
        '<g data-reader transform="translate(382 177)">'+reader+'<path d="M-65 44h57l8 10 8-10h57v36H-65z" fill="#cbbf9e"/>'+
        '<g data-eyes fill="#243430"><circle cx="-6" cy="-30" r="2.8"/><circle cx="6" cy="-30" r="2.8"/></g></g>'+
        svgText(619,272,'','data-page font-size="18" text-anchor="end"')+
        svgText(681,328,'阅览桌停用','data-result text-anchor="end" font-size="15"'));
      const figure=g.querySelector('[data-reader]');
      const eyes=g.querySelector('[data-eyes]');
      const page=g.querySelector('[data-page]');
      const result=g.querySelector('[data-result]');
      return p=>{
        const distorted=Math.max(0,p-.15);
        figure.style.filter='blur('+(distorted*5)+'px)';
        eyes.setAttribute('opacity',p>=.35?1:0);
        page.textContent=p>=.45?'页码 00':'页码 47';
        result.setAttribute('opacity',p>=.78?1:0);
      };
    }
  };
  clips['B3-HEALTH']={
    duration:1530, viewport:'40 31 680 321', title:'检索终端空白文档',
    mount(g,{text}){
      const sheets=Array.from({length:4},(_,i)=>
        '<g data-sheet transform="translate('+(i*24)+' '+(i*18)+')"><rect x="116" y="119" width="399" height="128" fill="#f5f4ee" stroke="#94a69e"/>'+
        (i===3?svgText(506,232,'','data-id font-size="14" fill="#303e39" text-anchor="end"'):'')+'</g>');
      g.innerHTML=instrument('馆内检索 · 空白文档','20F OPAC',sheets.join(''));
      g.querySelector('[data-id]').textContent='000000　'+text;
      const pages=g.querySelectorAll('[data-sheet]');
      return p=>pages.forEach((page,i)=>page.setAttribute('opacity',p>=.12+.13*i?1:0));
    }
  };

  window.CMIncident.register([
    {
      id:'CL-01', title:'非病情问答', object:'诊室录音与导览图',
      prompt:'体温、症状问完后，医生又问起部门与昨天下班的时刻。',
      actions:[
        action('保持沉默并离开诊室',1,'问诊按规定结束','录音仅保留与病情有关的回答。导览仍指向西侧走廊。'),
        action('回答与病情无关的问题',2,'非病情问答留证','归档录音截留非病情回答。导览路线终点由出口改回诊室门内。','D4-HEALTH',{variant:'reply',basis:ctx=>'诊室录音　/　'+ctx.question})
      ]
    },
    {
      id:'CL-02', title:'无病陪诊', object:'接待台陪诊联',
      prompt:'无病陪诊限十五分钟，同行病患的诊疗单单独核销。',
      actions:[
        action('到门外候诊',1,'按时退出陪诊','陪诊计时停止。请在门外等候，同行病患的诊疗仍可继续。'),
        action('超时仍留在诊区',2,'无病陪诊超时留档','陪诊联停在 00:00 并加盖超时戳。同行病患的正常诊疗单仍有效。','A4',{when:ctx=>ctx.expired})
      ]
    },
    {
      id:'CL-03', title:'014 号空白处方', object:'闭诊药品台账', when:ctx=>ctx.night,
      prompt:'最后一名到诊员工为 013 号，已领取白色封装退热片。闭诊后又核销了一张主诉空白的 014 号处方：两支深色无签溶剂。',
      actions:[
        action('拒服并核对台账',1,'014 号处方已核验','台账确认最后一位到诊员工为 013 号。已留存 014 号空白处方及无标签药剂的记录。'),
        action('服下无标签药剂',3,'无签药剂同化','刚填写的症状与熟人姓名逐行淡去。终端仅余基础离场提示。','B1-HEALTH',{variant:'drug'})
      ]
    },
    {
      id:'CL-04', title:'一号观察床', object:'床头呼叫器与床位登记联',
      prompt:'一号床挂着空床牌。护士站在整点收到了两次短促呼叫，两次之间恰好够人平躺翻一次身。',
      actions:[
        action('在门外核查自检日志',1,'空床呼叫记录','按键回弹正常，床位使用登记为空。整点接收屏仍录得两次短促呼叫。','D4-HEALTH',{variant:'empty'}),
        action('按时离床',1,'观察床按时结清','已注销本次床位登记。回执显示员工清醒离床，休整符合三十分钟时限。'),
        action('闭眼睡去',3,'观察床沉睡滞留','心电波形扫过，床号锁定在 01。起身指令在屏上停留，床侧没有回应。','D4-HEALTH',{variant:'sleep',when:ctx=>ctx.bedOccupied}),
        action('签署留院过夜',3,'留院复诊锁定','次晨离区时间被逐字改写为「待复诊」。离院单空着，只印出一张新的床位联。','B1-HEALTH',{variant:'overnight',when:ctx=>ctx.bedOccupied}),
        action('清醒超时仍继续休整',2,'观察床休整超时','观察登记联盖下超时戳。请离床并前往西侧走廊。','A4',{when:ctx=>ctx.expired})
      ]
    },
    {
      id:'CL-05', title:'医疗废料转运箱', object:'红黄色锁闭转运箱',
      prompt:'箱扣已密封上锁。箱体及转运签均标明「禁止触碰」。',
      actions:[
        action('绕开转运箱通行',1,'医废禁触区正常通行','转运箱仍处于封锁状态。沿诊室门边通道离开即可。'),
        action('伸手触碰箱体',3,'医疗废料接触污染','箱扣保持锁死，指腹染上与转运签同色的暗痕。请赴六楼按规定清理体表。','E1-HEALTH',{variant:'waste',change:{pollution:'tracking',source:'医疗废料转运箱'}})
      ]
    },
    {
      id:'MS-01', title:'技师工号核验', object:'技师胸牌与当班交接联', when:ctx=>ctx.night,
      prompt:'当班工号未能核验。技师遮住面部，始终没有开口。',
      actions:[
        action('取消预约并从东门厅离开',1,'理疗预约撤销','当班工号未能核验。预约已撤销，东侧门厅出口已开放。'),
        action('接受未核验技师服务',3,'未核验技师接诊','在职栏逐格覆写为你本人的工号。可高声报出本人姓名、工号及「取消服务」强制终止。','B1-HEALTH',{variant:'technician'}),
        action('高声报出姓名、工号并声明取消服务',1,'未核验接诊强制中止','完整的中止口令已核验。交接联补记结束时间，请从东侧门厅撤离。')
      ]
    },
    {
      id:'MS-02', title:'按摩床侧节律', object:'床侧呼叫铃与预约联',
      prompt:'理疗进行中。床侧节律很规律，预约联的结束时间栏仍然空着。',
      actions:[
        action('保持清醒完成服务',1,'理疗服务按时结束','预约联记下本人确认的结束时间，请取走随身物品后离开。'),
        action('闭眼任自己睡熟',3,'理疗浅梦夹层','惊醒坐起时，床铃仍在闪。预约联已印出未经本人确认的结束时间。','E2-HEALTH',{variant:'dream'})
      ]
    },
    {
      id:'MS-03', title:'床侧压力越线', object:'二号隔间压力表',
      prompt:'床侧压力读数越过安全阈值，手腕无法从技师指下抽开。',
      actions:[
        action('高声报出姓名、工号并声明取消服务',1,'理疗口令强制中止','中止口令核验通过，压力读数归零。请立即起身并迅速离开七楼东侧。','D3-HEALTH',{variant:'cancel'}),
        action('忍住疼痛，继续接受理疗',3,'理疗手法致伤','压力表定格在越线刻度。回执保留腕部活动状态和取消入口。','D3-HEALTH')
      ]
    },
    {
      id:'MS-04', title:'自启理疗灯与无签精油', object:'二号隔间灯与耗材托盘', when:ctx=>ctx.night,
      prompt:'二号隔间熄灯五分钟后自动亮起。托盘上多出一瓶深褐精油，气味浓烈，瓶身没有日期和成分贴标。',
      actions:[
        action('拒用并核对封存联',1,'无签精油封存记录','已核查瓶签和封存联纸边缺口。深褐精油移入异常耗材封存箱。','E2-HEALTH'),
        action('同意涂抹无签精油',3,'陌生精油记忆缺损','预约联上刚完成的操作步骤逐项隐去。交接时间仍在，想不起先做过哪一步。','B1-HEALTH',{variant:'oil'})
      ]
    },
    {
      id:'MS-05', title:'早到十五秒的床铃', object:'候诊台床铃线号与历史预约联',
      prompt:'前台接收呼叫比技师按下床铃早十五秒。旧预约联印有两个结束时刻。',
      actions:[
        action('核查床铃线号与旧联',1,'超前呼叫记录','床铃线号正常。接收轨先落，十五秒后才出现按键画面。旧联较早的结束时刻旁写着「已口头取消服务」。','D4-HEALTH',{variant:'bell'})
      ]
    },
    {
      id:'MS-06', title:'服务隔间候诊', object:'隔间红灯与候诊台交接联',
      prompt:'隔间亮着「服务中」红灯。前台尚未发出你的预约联。',
      actions:[
        action('安静等候或从门厅离场',1,'候诊交接正常','隔间仍在服务。候诊台只显示是否轮到本人。'),
        action('推开亮红灯的隔间门',2,'服务隔间擅闯','交接联记下未经预约推门的操作。隐私遮挡覆盖其他访客姓名。','A4',{basis:'候诊交接联 · 预约空白 · 隔间红灯 · 推门记录'}),
        action('打听他人的预约详情',2,'候诊违规探听','交接联留存候诊区的问话。其他访客姓名已被隐私条遮住。','A4',{basis:'候诊台拾音 · 预约详情问话截段'})
      ]
    },
    {
      id:'SL-01', title:'镜像晚合剪刀', object:'二号镜台剪刀',
      prompt:'剪刀声响过 600 毫秒，镜中的剪刀才合拢。',
      actions:[
        action('中止理发并确认断发封袋',1,'镜台错位已中止','胸牌已核对，断发已全部封袋带离。请离座。'),
        action('继续在镜前修剪',3,'镜面动作滞留','实景视角已起身离座，镜中理发椅仍留着坐姿人影。请从场外请求协助。','C2-HEALTH')
      ]
    },
    {
      id:'SL-02', title:'断发封袋', object:'镜台托盘与断发封袋',
      prompt:'托盘一角曾出现超过二十厘米的湿发，上午名册中的顾客均为短发，当班专用梳仍未拆封。',
      actions:[
        action('请后勤清理湿发并核对断发封袋',1,'断发封袋已核对','后勤用黑色密封袋清理来历不明的湿发。本人断发已全部清扫封袋。'),
        action('看见断发被私留仍离座',3,'断发生物锚点外流','失管的封袋口渗出暗痕。在下次工位核验中，可能出现写着本人工号的发屑袋。','E1-HEALTH',{
          variant:'hair',reversible:false,change:{flag:'salon-hair-anchor'}
        }),
        action('请后勤封存托盘湿发',1,'托盘湿发已封存','专用梳仍未拆封。逾二十厘米的湿发已由后勤装入黑色密封袋。')
      ]
    },
    {
      id:'SL-03', title:'理发工单发型确认', object:'镜台修剪工单与工牌照片',
      prompt:'修剪前，请确认预约发型与工牌照片的容貌差异。',
      actions:[
        action('选择常规修剪',1,'常规修剪已登记','工单保留照片可识别的面部轮廓，常规通行有效。'),
        action('确认与工牌差异过大的极端发型',2,'门禁人像比对异常','实时轮廓与工牌照片并列标红。下一处门禁须复核此比对回执。','B1-HEALTH',{variant:'face'})
      ]
    },
    {
      id:'SL-04', title:'柜角早期洗护瓶', object:'柜角洗护标签',
      prompt:'柜角旧瓶一只标着「2021 早期批次」，另一只生产日期留空。',
      actions:[
        action('隔离旧瓶，不用于洗护',1,'早期洗护批次隔离','已查验旧瓶标签并移入隔离区。修剪耗材可继续按正规批次核对。'),
        action('用旧瓶进行洗护',3,'早期洗护批次残留','冲洗后耳后仍留深色水痕，工服衣领沾染污渍。体表须赴六楼清洗，污损工服须在十五分钟内更换。','E1-HEALTH',{variant:'wash',change:{pollution:'tracking',source:'柜角早期洗护瓶'},after:stampUniform})
      ]
    },
    {
      id:'SL-05', title:'液压理发椅', object:'二号理发椅与载荷记录',
      prompt:'闭店记录中的空椅液压杆下降八厘米，二十分钟后自行回弹。单次服务上限为四十分钟。',
      actions:[
        action('查阅空椅载荷记录',1,'空椅下沉记录','载荷保持为空，椅高下降八厘米并维持二十分钟，随后自行回弹。','D1-HEALTH'),
        action('按时离座',1,'理发服务按时结清','已结束本次镜台服务，修剪时长在四十分钟以内。'),
        action('在理发椅上闭眼久睡',3,'理发椅睡眠错位','睁眼时本人仍在椅上，镜中的二号座位却已清空。','C2-HEALTH',{variant:'sleep',when:ctx=>ctx.seated}),
        action('超时后仍留在椅上',2,'理发服务超时','服务计时达到 40:00，镜台续剪已冻结。请确认断发封袋后离座。','A4',{when:ctx=>ctx.expired})
      ]
    },
    {
      id:'LIB-01', title:'静区阅览桌', object:'同桌读者与静区页码',
      prompt:'阅览桌上两席都有人。对面读者已超过半小时没有移动，书页仍停在 47。',
      actions:[
        action('保持静默并换座或离馆',1,'静区阅览已换座','原桌席位已让出。移动时请保持安静，每桌至多两人。'),
        action('开口向同桌读者搭话',3,'静区异常读者应答','对方书页归零并抬头对视。取景短暂失焦，该阅览桌随即锁定停用。','C4-HEALTH')
      ]
    },
    {
      id:'LIB-02', title:'无编号建筑图集', object:'第七排底层旧图集与磁门',
      prompt:'无条码。借阅袋里保留两枚跨期还书章，签收笔迹一致。',
      actions:[
        action('馆内翻页并收录夹页',1,'W-17 夹页线索','缺角蕨叶拓印与西翼沙盘标注已收录。合册后请放回第七排底层。'),
        action('带着无号旧图集穿过防盗磁门',2,'无号旧书出馆报警','防盗磁门急鸣。借阅联的「未登记」被圈出，旧图集须放回第七排底层。','A4',{when:ctx=>ctx.carrying})
      ]
    },
    {
      id:'LIB-03', title:'第七排旧铝牌', object:'第七排背板与核心机房残签',
      prompt:'背板上标着 B2 / R-07。铜钉下露出一张写有「核心机房」的浅蓝资产残签。',
      actions:[
        action('检视旧铝牌与资产残签',1,'第七排管廊坐标','已录下 B2 / R-07 与浅蓝资产残签。可将此坐标与核心机房的凭条交叉核验。','B1-HEALTH',{variant:'tag'})
      ]
    },
    {
      id:'LIB-04', title:'检索终端空白文档', object:'馆藏检索终端',
      prompt:'终端自动弹出纯白空白文档。请关闭终端并离馆。',
      actions:[
        action('立即关闭终端并离馆',1,'检索终端已关闭','空白文档已关闭，终端退出。请沿入口侧通道离馆。'),
        action('强行重复检索已注销词条',2,'敏感词条检索留档',ctx=>'空白窗口反复叠出，底角写入工号 000000 与检索时间 '+ctx.time+'。','B3-HEALTH',{fxText:ctx=>ctx.time,when:ctx=>ctx.blank})
      ]
    },
    {
      id:'LIB-05', title:'图书馆闭馆清场', object:'书架出口指示与闭馆防盗磁门',
      prompt:'21:00 闭馆铃响。21:05 前须全部离场。',
      actions:[
        action('在清场截止前离馆',1,'闭馆清场已离馆','离场时刻已写入磁门日志。请从二十楼出口离馆。',null,{when:ctx=>ctx.shift?.libraryClearing}),
        action('查阅 21:14 门磁归档',1,'闭馆门磁同步档案','21:14，第七排背板门磁与核心机房气密门同时解闭。21:15 防盗磁门短鸣，次晨旧书仍在底层。','D4-HEALTH',{variant:'gate',when:ctx=>ctx.shift?.libraryClosed}),
        action('清场截止后继续在书架间逗留',3,'闭馆归档困局','出口指示牌逐面翻成归档批次号。前方又是第七排书架。','B1-HEALTH',{variant:'locked',when:ctx=>ctx.shift?.libraryClosed&&!ctx.shift.libraryClearing})
      ]
    }
  ]);
})();

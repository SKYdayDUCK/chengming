(() => {
  'use strict';

  const shift = ({date}) => CMClock.shift(date);
  const during = key => context => shift(context)[key];
  const afterHours = ({night}) => night;
  const accountClosed = ({state}) => state?.flags?.exitLeft;
  const action = (label, level, title, text, fx, options = {}) => ({label, level, title, text, fx, ...options});
  const node = (id, title, object, prompt, actions, when) => ({id, title, object, prompt, actions, when});
  const readyToLeave = ({state}) => window.CMPersonnel?.canExit(state) === true;
  const rotaryAvailable = context => !accountClosed(context) && (!context.night || readyToLeave(context));
  const dateKey = ({date}) => CMCaseState.dateKey(date);
  const focusRoute = room => ({
    eventKey: context => 'G07:'+room+':'+dateKey(context)+':'+context.date.getHours(),
    after: (_, receipt) => {
      if (receipt.result === 'signed' || receipt.result === 'waived') window.CMCompany?.go('rooms/'+room+'.html');
    }
  });
  const nodes = [
    node('LO-01','旋转门 A','旋转门 A',context=>readyToLeave(context)
      ? '旋转门逐格核过五签与注销孔。门翼向街面转动，玻璃外传来街上的声音。'
      : '玻璃映出旧灰白挂绳。门扇转完一圈时，通道仍指向大厅。',[
      action('顺着门扇走回大厅',1,'仍在大厅','门翼完整转了一圈。入楼计数增加一次，离楼计数仍为 00。', 'D2',{variant:'turnstile',when:context => !readyToLeave(context),after:context=>context.returned?.()}),
      action('拍打玻璃催动门扇',3,'门内清场','第三片门翼在横档前急停。安保通道的灯由外向内亮起，门磁保持闭锁。','D2',{variant:'turnstile-strike',when:context => !readyToLeave(context)}),
      action('硬挤卡住的门扇',3,'门内清场','门扇把通道夹到一格宽，安保通道的灯由外向内亮起。门磁保持闭锁。','D2',{variant:'turnstile-force',when:context => !readyToLeave(context)}),
      action('持注销工牌走出旋转门',3,'五方签字注销完成','五枚签章齐全。机械孔穿过工牌右上角，室内 5200 K 白光退去，门外是上海的自然天光。','SP-04',{
        when:readyToLeave, breach:false, variant:'departed', change:{flag:'exitLeft',protection:false}
      })
    ], rotaryAvailable),
    node('LO-02','访客证回收盘','访客证回收盘','00:11 盘点。台账签发 42 张，托盘里有 43 张。多出的卡片背面看不见条码。',[
      action('对照台账和监控翻拍',1,'第四十三张证','签发 42，回收 43。翻拍的证背印着当班值守人员的名字和工号，扫描区为空。','A3'),
      action('伸手拿起无条码访客证',2,'无主证经手','回收计数减为 42。监控记录了手从台账边缘伸入回收盘的时刻。','A4'),
      action('把多出的访客证戴到胸前',3,'照片栏不符','访客证照片栏闪过另一张面孔。工牌识别灯转灰，安防镜头继续跟踪同一位置。','E4',{change:{pollution:'tracking',source:'总部大厅·第四十三张证'}})
    ],afterHours),
    node('LO-03',context=>context.faceCheck?'门岗照片比对台':'接待台','接待台',context=>context.faceCheck
      ? '自动比对把当前发型标成外廓变动。门岗递过原工牌照片和在册档案，请本人对照后发起人工复核。'
      : '报到存根放在台沿。台灯下面还有一本朝向接待员的在册名录。',[
      action('核对台沿的报到存根',1,'报到存根公开联','接待台外侧存根上只有报到日期和业务窗口，你把纸放回原处。','B1',{when:context=>!context.faceCheck}),
      action('探身阅读内侧花名册',2,'人事请见','台灯朝你的工牌转了过来。接待屏将你的工号列入人事约谈队列。','A4',{when:context=>!context.faceCheck}),
      action('留在接待台边逗留',2,'前台滞留','接待号已经叫过两轮。你留在台前的起止时刻被前台终端记录。','A4',{when:context=>!context.faceCheck}),
      action('请门岗人工复核原工牌和在册档案',1,'门岗照片复核通过','门岗将眼距和证件档案逐项对应，确认发型影响了自动比对，清除待复核标记。','B1',{
        when:context=>context.faceCheck && context.state?.flags?.['salon-face-mismatch'],
        change:{clearFlag:'salon-face-mismatch'}
      })
    ]),
    node('LO-04','中央雕塑投影','中央雕塑投影','正午的投影中心压到地砖接缝处。阴影另一侧有人正常通行。',[
      action('沿阴影边缘直接通过',1,'短时通行','鞋尖越过光暗交界时地砖齐平，通行时间和门禁读数一致。','E2'),
      action('走到阴影中心并留下',3,'正午失位','影子盖过鞋尖。中心地砖横向错开一格，边缘的地砖仍对着原来的接缝。','E2')
    ],during('lobbyShadow')),
    node('LO-05','立柱后方','立柱监控','一个没有工牌的人在玻璃门前折返。立柱在一步之外，照明回路传来三次短促跳变。',[
      action('退到立柱后，面壁静候',1,'立柱后静候','灯恢复稳定后你才起身。门内玻璃新添了两处掌印，物业接手现场。','E2'),
      action('走近那个人搭话',3,'失控现场波及','镜头只拍到门里有人折返。你挡住其去向的那一格随后失去了人形轮廓。','E2',{variant:'speak'}),
      action('伸手阻拦那个人',3,'失控现场波及','第三片门翼将来人和你的手一并遮住，物业画面在下一帧失去焦点。','E2',{variant:'block'}),
      action('站着观察闪烁的灯',3,'灯灭前仍在跑','最后一次闪烁时你仍面向门厅，玻璃内的人影先一步转向镜头。','E2',{variant:'watch'}),
      action('趁灯还亮跑过门厅',3,'灯灭前仍在跑','第三次灭灯前摄像机抓到你跨出遮挡范围的一步。之后画面仅余门翼的位置线。','E2',{variant:'run'})
    ]),
    node('LO-06','访客等候区','访客座位牌','每张座椅对应一个等候号。座位牌可以切换为临时报到引导。',[
      action('短时等候，听到叫号就起身',1,'正常等候','叫号更新后座位立即释放，可继续沿大厅标识通行。','B1'),
      action('占着访客沙发躺下休息',2,'访客位占用','座位牌上的访客号切换成了你的工号，保安桌打印一张占用回执。','A4')
    ]),
    node('EX-01','总部动态沙盘','1:100 动态沙盘','常规楼层响应正常，12F 和 14F 中间有一处无编号暗腔。控制台可观察照度和功率。',[
      action('在控制台短看并记下异常',1,'夹层仍亮','南窗恢复照光后，无编号夹层比其他楼层提前 0.5 秒亮起。零照度记录里，底座还维持 12 W。','C1'),
      action('在亮腔前继续驻足观察',1,'夹层仍亮','驻留提示点亮。暗腔在照度表归零后仍以等间隔明灭三次。','C1',{variant:'dwell',when:context => context.gapWarned === true}),
      action('闭馆后独自穿过展厅隔离带',3,'闭馆回路','主供电已断。底座功率停在 12 W，暗腔的光从你脚边的模型轮廓接续到下一层。','E2',{when:context => !shift(context).exhibitOpen}),
      action('把手伸入沙盘触碰夹层',2,'沙盘越界','监控取景框记录到手越过展线。玻璃内的结构轮廓滑向相邻一层。','A4',{variant:'touch',when:during('exhibitOpen')}),
      action('举起相机拍模型近景',2,'沙盘越界','取景器记录模型近景的同时，现场摄像机记录了拍摄动作和机位。','A4',{variant:'photo',when:during('exhibitOpen')})
    ]),
    node('EX-02','非公开客户徽标','合作伙伴名录墙','无名徽标的边线开始重叠。红外回看里，镜头持续对焦五秒后自行失焦。',[
      action('移开视线并后退',1,'恢复对焦','焦点回到普通展签上，徽标的红蓝边缘逐层重合。','C4'),
      action('不移开视线，继续凝视',3,'跨维徽标凝视','徽标从玻璃正面脱焦，红蓝切边各自转向你的视线。相机重试三次后停止寻找焦点。','C4',{when:context => context.logoWarned === true})
    ],context => context.logoWarned === true),
    node('EX-03','CM-01 原型护罩','CM-01 原型机展柜','采样旋钮与展罩分开。2021 年日志标明封存月份为 5 月。',[
      action('旋至 2021 年核查采样',1,'历史采样','五月的封存日志仍在刷新高频采样记录。人工操作栏为空，工号为 000000。','B4',{after:context=>context.turnToLog?.()}),
      action('叩击 CM-01 的玻璃护罩',3,'玻璃回击','手指刚到护罩边缘，仪表已经向上跳了一格，玻璃回响随后才到。','C1'),
      action('掀开护罩取出 CM-01',3,'原型离罩','玻璃罩的密封指示熄灭。手离开旋钮以后，采样曲线仍以原频率刷新。','C1')
    ]),
    node('EX-04','西翼贵宾过道','西翼通道','有位未佩工牌的外客由部门高层陪同走近。展柜之间只剩一条通路。',[
      action('退至通道边缘，低头等候',1,'低头放行','脚步经过后，两道影子先后越过你面前的展签。通道随即恢复通行。','E2'),
      action('迎上去向贵宾搭话',3,'贵宾通道越界','外客的影子突然停住。脚步又响了半拍，才停在你的鞋尖之前。','E2'),
      action('藏在展柜后听随行人员交谈',2,'旁听入档','侧边展签的拾音记录多了一道呼吸。通道记录补入机位与当时的工号。','A4')
    ],during('exhibitOpen')),
    node('EX-05','沙盘透光角度','侧向透光校准台','调节玻璃的入射角，光线在玻璃与建筑模型之间反射。',[
      action('记录 42° 对齐影像',1,'透光对齐','交点落入斜顶天窗，玻璃内显出左上角破损的蕨叶。台账编号指向 20F 馆藏夹页。','C1',{when:context => context.angle === 42})
    ]),
    node('AU-01','礼堂东门','礼堂东门','门内由会务组按排程开闭场灯。黑灯时东门仍可作为最近出口。',[
      action('调试亮灯时入场，保持安静',1,'亮灯下的避难','东门内的场灯持续亮着。门外的追逐声抵达入口地毯便停住，场内秩序正常。','E2',{when:during('meetingSetup')}),
      action('在亮灯会场里追逐或高声叫喊',2,'会场礼仪留档','会务台根据场内拾音和过道镜头记下位置、时间及行为。','A4',{when:context => shift(context).meetingSetup || !context.night}),
      action('看到黑灯立刻由东门退出',1,'东门已离场','你沿发光出口标识退出。席号在门关上之后逐排熄灭。','E2',{when:context => context.night && !shift(context).meetingSetup}),
      action('场灯熄灭后仍留在席间',3,'全场无人散场','席号一排排向舞台反向亮起。你身后的东门被新一排亮起来的座号遮住。','E2',{when:context => context.night && !shift(context).meetingSetup})
    ]),
    node('AU-02','B03 传感与声场','座席 B03 与备用音轨','B03 座席、预约名册与拾音记录保留各自时刻。',[
      action('查看 B03 的黑灯预约名册',1,'B03 无预约','B03 没有预约，也没有签退。座椅仍放平，压力信号从清场前保持到现在。','D4',{when:context=>!context.panel && afterHours(context) && !shift(context).meetingSetup}),
      action('查阅一次空场折椅的拾音',1,'空场掌声','15:11，左声道只录到一次折椅回弹。右声道另录到十秒掌声，随后归零。','D4',{when:context=>!context.panel}),
      action('按提示鼓掌十秒',1,'十秒鼓掌确认','右声道计时完整走满十秒。会场礼仪校验已通过。','D4',{when:context => context.applause >= 10}),
      action('在十秒前停止鼓掌',2,'掌声先停',({applause})=>'右声道在 '+applause.toFixed(1)+' 秒停止，未达到十秒。电平记录已交会务印象登记。','A4',{when:context => context.applause >= 0 && context.applause < 10}),
      action('在领导讲话时开口说话',2,'发言席外的声音','主讲台话筒在用。备用拾音单独记录了发言席以外的声源和座号。','A4',{when:context=>context.panel==='speech'}),
      action('领导讲话期间保持静默',1,'听众席保持静默','备用拾音仅记录主讲台话筒的声源。','D4',{when:context=>context.panel==='speech'})
    ]),
    node('AU-03','大屏灰纹','主幕布与侧门','投影供电已断，幕布还有灰纹。备用音轨的信号也开始失真。',[
      action('低头看桌面，等投光稳定',1,'低头等屏幕复位','你低头盯住桌纹。幕布光线停止跳变之后，引导员确认可以抬头。','C4'),
      action('举手获得黑西装引导员同意后离席',1,'引导员已确认离席','引导员在侧门登记页补齐批准标记，从侧门领你离场。','B1'),
      action('继续抬眼看屏幕灰纹',3,'留在备用信号','电源指示已经变暗，灰纹仍在取景框内横移，最后锁定了你的目光。','C4',{variant:'screen'}),
      action('侧耳分辨失真的声音',3,'留在备用信号','新的声道在投影断电后仍持续拾音。交界处最后记录的是你转向声源的动作。','C4',{variant:'audio'}),
      action('未获同意先推开侧门',2,'侧门未签退','侧门门磁记录了推门时刻。引导员的离席批准栏保持空白。','A4')
    ]),
    node('AU-04','B03 遗失物','散场遗失物凭条','B03 的黑色签字笔已由会务组登记。领物地点是工位所在楼层的库房。',[
      action('确认登记，次日到工位楼层库房领用',1,'遗失物入库','会务组把 B03 座号、笔的外观和库房签收编号钉在同一张转交联上。','A3'),
      action('黑灯后擅自折返寻找签字笔',3,'空席取物','B03 椅面放平，席号再次点亮。身后的东门位置退入暗处。','E2',{when:context => context.night && !shift(context).meetingSetup})
    ]),
    node('AU-05','投影接线面板','投影控台','控台可检查输入线与遥控器的最近操作。灰纹事故另行处理。',[
      action('用前检查接线，结束用遥控器关机',1,'遥控关机','多余输入线已拔除。投影按遥控指令进入待机，最后操作时间已归档。','B1'),
      action('留着闲置输入线就开机',2,'闲线未拔','主输入工作正常，闲置线缆仍登记为占用。','A4'),
      action('同时接入两台终端',2,'终端并接','输入监测截到两路信号重叠的一帧，将插孔号与终端并接时刻存档。','A4'),
      action('正常结束直接拔投影电源线',2,'没有遥控关机记录','设备电源先归零。遥控器的末次关机动作栏保持空白。','A4')
    ]),
    node('WS-02','夜间静音监测','工位拾音通话','23:00 后，另一处工位的同事从内线轻声呼叫。你的话筒仍然开启。',[
      action('键入一次',2,'一声键入留痕','键盘活动探头捕获一次输入脉冲，并登记实际操作时刻。','A4',{
        when:context=>context.keyOperation === true, eventKey:context=>'G03:input:'+dateKey(context)
      }),
      action('压低声音和同事搭话',2,'夜间交谈录入','本人和回应方各占一条拾音声道。夜间交谈进入终端审计队列。','A4',{when:context=>!context.keyOperation}),
      action('保持静默，用手势示意',1,'静音时段无新增声纹','另一侧的拾音灯先熄。监测仪没记到你的声音。','D4',{when:context=>!context.keyOperation})
    ],during('quiet')),
    node('WS-03','闭目留岗','工位主照明监测','门口的主照明与近处的反光分别有各自的读数。',[
      action('在三分钟前放弃入睡',1,'闭目前退出','闭眼未达到三分钟，夜间睡眠监测约束尚未启动。','E2',{when:context => context.phase === 'early'}),
      action('主照明恢复后结束闭目',1,'合规闭目','主照明回路已经稳定亮起。闭目期间窗边的短时反光没有改变主灯读数。','E2',{when:context => context.phase === 'dawn'}),
      action('听见天亮就睁眼看向门口',3,'睡眠监测睁眼记录','细光只照在手机边沿。办公区主灯尚未亮，门口取景框捕获了瞳孔反光。','C4',{when:context => context.phase === 'guarded'})
    ]),
    node('WS-04','离席与清洁检查','工位离席检查台','离席需核对桌面、锁屏和主机供电。桌边发现的异物与衣袖污损各有记录。',[
      action('专注时段去茶水间',2,'专注出入留档','专注时段的离席记录与茶水间门磁对齐，出入方向及时间已登记。','A4',{...focusRoute('pantry'),variant:'pantry',when:context=>!context.panel && shift(context).focus}),
      action('专注时段去卫生间',2,'专注出入留档','专注时段的离席记录与卫生间门磁对齐，出入方向及时间已登记。','A4',{...focusRoute('washroom'),variant:'washroom',when:context=>!context.panel && shift(context).focus}),
      action('未清桌就确认离席',2,'桌面未清','离位前的取景帧显示桌边仍有散纸。桌面检查未通过。','A4',{when:context=>context.panel === 'departure' && shift(context).departure}),
      action('屏幕仍开时确认离席',2,'终端仍开','门禁记录到离位时刻。终端未产生对应的锁屏记录。','A4',{when:context=>context.panel === 'departure' && shift(context).departure}),
      action('切断主机电源后离席',2,'主机断电','主机供电指示先于离位信号归零，端口号及操作工号已留档。','A4',{when:context=>context.panel === 'departure' && shift(context).departure}),
      action('工服带着污痕返回座位',2,'带污回桌','衣袖标记仍在更衣账中。就座时污痕被桌前监控和压力探头同时记录。','A4',{
        when:context=>!context.panel && Boolean(context.state?.pollution?.stain),
        eventKey:({state})=>state.pollution.stain.eventKey+':return'
      }),
      action('逾时后提交更衣检查',2,'错过更衣时限','前一张污损接触记录仍未销去，换衣截止时间已经过去。','A4',{
        when:({state,date,panel}) => !panel && Boolean(state?.pollution?.stain && date.getTime() >= state.pollution.stain.deadline),
        eventKey:({state})=>'G13:expiry:'+state.pollution.stain.eventKey
      }),
      action('清桌、锁屏并保持主机供电',1,'主机仍在值守','桌面无散纸，锁屏记录已生成。机箱供电指示保持常亮。','B1',{when:context=>context.panel === 'departure' && shift(context).departure})
    ])
  ];

  window.CMIncident.register(nodes);

  function controls(host, label, photo = false) {
    const box = document.createElement('div');
    box.className = photo ? 'west-controls west-photo-tools' : 'west-controls';
    box.setAttribute('role','group');
    box.setAttribute('aria-label',label);
    host.append(box);
    return box;
  }

  function control(host, label, perform) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.cmCaseFocus = label;
    button.addEventListener('click', () => perform(button));
    host.append(button);
    return button;
  }

  function attempt(host, label, id, options, selected) {
    return control(host,label,trigger=>{
      const context = {host,trigger,...(typeof options === 'function' ? options() : options)};
      if (selected === undefined) CMIncident.open(id, context);
      else CMIncident.resolve(id, selected, context);
    });
  }

  function note(host, text) {
    const node = document.createElement('p');
    node.className = 'west-status';
    node.textContent = text;
    host.append(node);
    return node;
  }

  function photoControls(ui, label) {
    const photo = document.getElementById('roomPhoto')?.parentElement;
    if (!photo) return null;
    const box = controls(photo,label,true);
    ui.onDispose(() => box.remove());
    return box;
  }

  function listen(ui, event, handler) {
    document.addEventListener(event, handler);
    ui.onDispose(() => document.removeEventListener(event, handler));
  }

  function lobby(ui, route, routeLabel) {
    const {root} = ui;
    const plate = root.querySelector('.lb-plate');
    plate.id = 'rotary-door';
    const door = controls(plate,'旋转门通行');
    let turn;
    const returned = () => {
      route(1);
      routeLabel.textContent = '旋转门 A · 入楼计数 +1 · 离楼计数 00';
      plate.classList.remove('west-door-return');
      clearTimeout(turn);
      requestAnimationFrame(() => {
        if (!plate.isConnected) return;
        plate.classList.add('west-door-return');
        turn = setTimeout(()=>plate.classList.remove('west-door-return'), 1100);
      });
    };
    ui.onDispose(()=>clearTimeout(turn));
    const enter = attempt(door,'进入旋转门 A','LO-01', {returned});
    const incomplete = attempt(door,'持缺项联单核验','G16',{onClose:(_, receipt)=>{
      if (receipt.reason === 'resolved') returned();
    }});
    const exit = document.createElement('a');
    exit.href = '#personnel-exit';
    exit.textContent = '查看离楼联单';
    door.append(exit);
    const reader = controls(root.querySelector('.lb-manual'),'当班安防岗');
    attempt(reader,'查看访客证回收盘','LO-02').hidden = !ui.night;
    const watch = attempt(reader,'走到立柱监控旁','LO-05');
    watch.hidden = true;
    for (const button of root.querySelectorAll('[data-route]')) {
      button.addEventListener('click',()=>{ watch.hidden = button.dataset.route !== '2'; });
    }
    attempt(controls(root.querySelector('.lb-clock'),'雕塑阴影范围'),'辨认阴影边缘','LO-04');
    const points = photoControls(ui,'大厅接待区');
    if (!points) return;
    attempt(points,'接待前台','LO-03');
    attempt(points,'访客座位牌','LO-06');
    const compare = attempt(points,'工牌照片待复核','LO-03', {faceCheck:true});
    const update = () => {
      const state = CMCaseState.read();
      compare.hidden = !state.flags['salon-face-mismatch'];
      enter.hidden = !rotaryAvailable({state,night:ui.night});
      incomplete.hidden = ui.night || readyToLeave({state}) || accountClosed({state});
    };
    listen(ui,'cmcasestatechange',update);
    update();
  }

  function exhibit(ui, stage, changeYear) {
    const at = selector => stage.querySelector(selector);
    const model = controls(at('.ce-floor-console'),'模型展线');
    const available = () => {
      look.textContent = CMClock.shift(CMClock.now()).exhibitOpen ? '靠近沙盘展线' : '走近闭馆隔离带';
    };
    let gapWarned = false;
    const look = attempt(model,'靠近沙盘展线','EX-01',()=>({gapWarned}));
    listen(ui,'cmclockchange',available);
    available();
    const cover = controls(at('.ce-hardware'),'CM-01 玻璃护罩');
    control(cover,'检查原型护罩',trigger=>CMIncident.open('EX-03',{
      host:cover, trigger, turnToLog:()=>changeYear(2021)
    }));
    const photo = photoControls(ui,'展厅西翼通道');
    if (photo) {
      const aisle = attempt(photo,'查看西翼通道','EX-04');
      const refresh = () => { aisle.hidden = !CMClock.shift(CMClock.now()).exhibitOpen; };
      listen(ui,'cmclockchange',refresh);
      refresh();
    }
    return {
      warnGap() { gapWarned = true; },
      clearGap() { gapWarned = false; },
      historic(trigger) { CMIncident.resolve('EX-03',0,{host:at('.ce-chart'),trigger}); },
      aligned(trigger) { CMIncident.resolve('EX-05',0,{host:at('.ce-optic-figure'),trigger,angle:42}); },
      recover(trigger) { CMIncident.resolve('EX-02',0,{host:at('.ce-partners'),trigger,logoWarned:true}); },
      focusLogo(trigger, stop) { return CMIncident.open('EX-02',{host:at('.ce-partners'),trigger,logoWarned:true,onClose:stop}); }
    };
  }

  function auditorium(ui) {
    const {root} = ui;
    const photo = photoControls(ui,'东门与侧门');
    if (photo) {
      attempt(photo,'走到东门','AU-01');
      attempt(photo,'查看遗失物凭条','AU-04');
    }
    const speech = controls(root.querySelector('.au-meter'),'声场备用拾音');
    attempt(speech,'听空场回放','AU-02',{},1);
    attempt(speech,'主讲台话筒亮起','AU-02',{panel:'speech'});
    const projection = controls(root.querySelector('.au-comment'),'投影控台与侧门');
    attempt(projection,'查看断电后的幕布','AU-03');
    attempt(projection,'检查投影接线','AU-05');
    return {
      seat(trigger, blackout) {
        CMIncident.resolve('AU-02',blackout?0:1,{host:root.querySelector('.au-comment'),trigger});
      },
      applause(trigger, seconds) {
        CMIncident.resolve('AU-02',seconds >= 10 ? 2 : 3,{host:trigger.closest('.au-applause'),trigger,applause:seconds});
      }
    };
  }

  function terminal(host, title) {
    const compartment = document.createElement('details');
    compartment.className = 'west-terminal';
    const summary = document.createElement('summary');
    summary.textContent = title;
    compartment.append(summary);
    host.append(compartment);
    return controls(compartment,title);
  }

  function workstation(ui, bench) {
    const at = selector => bench.querySelector(selector);
    const inspector = at('.desk-inspector');
    const quiet = controls(at('.desk-input'),'夜间留岗操作');
    attempt(quiet,'打开工位拾音通话','WS-02');
    control(quiet,'在工位闭目',trigger=>window.CMCompany?.sleep({anchor:quiet,trigger}));
    const clear = terminal(inspector,'工位保洁与离席');
    const debrisNote = note(clear,'桌边有一片外来的纤维和纸屑。');
    attempt(clear,'检查桌边遗留物','G12');
    const pantry = attempt(clear,'经过茶水间门禁','WS-04',{},0);
    const washroom = attempt(clear,'经过卫生间门禁','WS-04',{},1);
    const stainNote = note(clear,'');
    const stained = attempt(clear,'带污返回座位','WS-04',{},5);
    const late = attempt(clear,'逾时提交更衣检查','WS-04',{},6);
    const changing = control(clear,'去本层库房换衣',()=> {
      const route = window.CMCompany?.uniformRoute?.();
      if (route) window.CMCompany.go(route);
      else location.href = 'store.html';
    });
    const depart = at('.desk-release');
    const checks = [...depart.querySelectorAll('input[type=checkbox]')];
    checks[2].checked = true;
    const door = controls(depart,'提交离席检查');
    control(door,'确认离席',trigger=>{
      const faults = [2,3,4].filter((_,index)=>!checks[index].checked);
      if (faults.length === 0) {
        CMIncident.resolve('WS-04',7,{host:depart,trigger,panel:'departure'});
        return;
      }
      function next() {
        const fault = faults.shift();
        if (fault === undefined) return;
        CMIncident.resolve('WS-04',fault,{host:depart,trigger,panel:'departure',onClose:(_, receipt)=>{
          if (receipt.reason === 'signed' || receipt.reason === 'waived') queueMicrotask(next);
        }});
      }
      next();
    });
    function update() {
      const date = CMClock.now();
      const shift = CMClock.shift(date);
      const state = CMCaseState.read();
      const stain = state.pollution.stain;
      const seconds = stain ? Math.max(0, Math.ceil((stain.deadline-date.getTime())/1000)) : 0;
      quiet.toggleAttribute('hidden', !shift.quiet);
      pantry.toggleAttribute('hidden', !shift.focus);
      washroom.toggleAttribute('hidden', !shift.focus);
      for (const element of [stainNote, stained, changing]) element.toggleAttribute('hidden', !stain);
      late.toggleAttribute('hidden', !stain || seconds > 0);
      if (stain) {
        const remaining = Math.floor(seconds/60)+' 分 '+(seconds%60)+' 秒';
        const copy = seconds ? '衣袖污损 · 更衣剩余 '+remaining : '衣袖污损 · 更衣时限已过';
        if (stainNote.textContent !== copy) stainNote.textContent = copy;
      }
      const debris = state.flags['salon-hair-anchor']
        ? '键槽里卡住一截剪过的短发。断口和理发室记录里那段相同。'
        : '桌边有一片外来的纤维和纸屑。';
      if (debrisNote.textContent !== debris) debrisNote.textContent = debris;
    }
    const timer = setInterval(update,1000);
    ui.onDispose(()=>clearInterval(timer));
    listen(ui,'cmclockchange',update);
    listen(ui,'cmcasestatechange',update);
    update();
    return {key(trigger) { CMIncident.resolve('WS-02',0,{host:at('.desk-input'),trigger,keyOperation:true}); }};
  }

  window.CMWest = {lobby,exhibit,auditorium,workstation};
})();

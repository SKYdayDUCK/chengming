(() => {
  'use strict';

  const clock = window.CMClock;
  const incident = window.CMIncident;
  const state = window.CMCaseState;
  const room = document.body.dataset.room || (document.body.dataset.center === 'staff' ? 'staff' : '');
  const employee = () => window.CMEmployee?.read().kind === 'employee';
  const atWork = ctx => ctx.shift.work;
  const onFriday = ctx => ctx.shift.friday && ctx.shift.work;
  const weeklyKey = ctx => `T06:${day(ctx.date)}`;
  const weeklyOpen = ctx => onFriday(ctx) && !ctx.state.events[weeklyKey(ctx)]?.applied;
  const workday = ctx => ctx.shift.weekday;
  const isNight = ctx => ctx.night;
  const day = (date = clock.now()) => state.dateKey(date);
  const time = stamp => new Date(stamp).toLocaleTimeString('zh-CN', {hour12:false});
  const tracking = source => ({pollution:'tracking',source});
  const action = (key,label,level,title,fx,text,more) => ({key,label,level,title,fx,text,...more});
  const node = (id,title,object,prompt,actions,when) => ({id,title,object,prompt,actions,when});
  const roster = {name:'周原', badge:'014726'};
  const queue = {
    retired: {ref:'Q-2261',name:'顾成',badge:'008417',subject:'紧急排障 · 回写代理',disposition:'注销历史中有同名工号 008417。'},
    homophone: {ref:'Q-2262',name:'周源',badge:'014726',subject:'紧急排障 · 夜间迁移',disposition:'在职工号 014726 的登记姓名是周原。'},
    active: {ref:'Q-2263',...roster,subject:'例行排障 · 读取流水',disposition:'姓名和工号与当前在职名册一致。'}
  };
  const invalidSender = ctx => ctx.task && (ctx.task.name !== roster.name || ctx.task.badge !== roster.badge);
  const registeredSender = ctx => Boolean(ctx.task && !invalidSender(ctx));
  const pendingSender = ctx => ctx.task && !ctx.state.flags[`research-removed-${ctx.task.ref}`] &&
    !ctx.state.flags[`research-accepted-${ctx.task.ref}`];
  const modules = {
    restricted: {label:'K-041 / 底层路由索引',date:'2021-04-17',badge:'000000',layer:'底层',links:0},
    newer: {label:'K-043 / 备用路由索引',date:'2021-05-01',badge:'000000',layer:'底层',links:0},
    attributed: {label:'K-029 / 历史缓冲索引',date:'2021-04-17',badge:'014726',layer:'底层',links:0},
    connected: {label:'K-048 / 现用队列索引',date:'2021-04-17',badge:'000000',layer:'底层',links:2}
  };
  const forbidden = ctx => {
    const entry = ctx.module;
    return entry?.date < '2021-05-01' && /^0+$/.test(entry.badge) && entry.layer === '底层' && entry.links === 0;
  };
  const outageExpired = ctx => atWork(ctx) && ctx.network?.kind === 'persistent' &&
    clock.now().getTime() - ctx.network.since > 180000;
  const outageLocked = ctx => outageExpired(ctx) && !!ctx.network.locked;
  const chairRestriction = () => paper('sticker-chair')?.truth === 'chair';
  const canReadSummary = ctx => Boolean(ctx.state.flags['research-module-metadata'] && state.hasEffect('anti-pollution-gum',ctx.date));
  const sceneGroups = {
    'WS-01':['T11'], 'WS-05':['T02','T03','T05','T07'], 'WS-06':['T09','T10','T11'],
    'WS-07':['T01','T04','T06'], 'WS-08':['S04']
  };

  incident.register([
    node('T01','每日考勤回执','EHR 考勤与门禁',ctx => ctx.discrepancy, [
      action('check','核对门禁与 EHR',1,'考勤对账回执','A4','闸机影印与 EHR 缺项已单列保存，记录交人工补核。',{when:ctx => !!ctx.discrepancy,eventKey:ctx => `T01:${ctx.attendanceDay}:check`}),
      action('ignore','按缺卡日期结束当日结算',2,'考勤缺口','A4','已有打卡影印仍在，无法配对的时点单列缺项。月历移除该日全勤福利印记。',{when:ctx => !!ctx.discrepancy,eventKey:ctx => `T01:${ctx.attendanceDay}:missing`,change:{flag:'attendance-missing-punch'}}),
      action('today','核对今日两处考勤回执',1,'下班只差一条记录','A4',ctx => ctx.attendance,{when:ctx => workday(ctx) && !!ctx.attendance}),
      action('mentor','存留导师交接联',1,'导师折页取证','A3','原联将顺利转正、员工安全与导师所获补贴挂钩。折页出处和登记章已保全。',{when:ctx => ctx.mentor})
    ]),
    node('T02','任务派发回执','研发任务队列与当前在职名册',ctx => {
      const {ref,subject,name,badge,disposition} = ctx.task;
      return `${ref} · ${subject}。派发人 ${name} ／ ${badge}。${disposition}`;
    },[
      action('report','彻底删除并上报',1,'注销账号急单拦截','B3','急单已从任务队列和回收站移除。上报联保存了任务编号、派发工号与名册匹配结果。',{when:invalidSender,eventKey:ctx => `T02:${ctx.task.ref}:report`,change:ctx => ({flag:`research-removed-${ctx.task.ref}`})}),
      action('body','打开工单正文',3,'不存在的派发者','B3','正文的缩略图边缘向外渗出字符，派发者匹配框保持空白。终端已切入隔离。',{when:invalidSender,eventKey:ctx => `T02:${ctx.task.ref}:body`,change:tracking('注销派发者工单正文')}),
      action('attachment','打开工单附件',3,'不存在的派发者','B3','附件预览只闪过一帧。空白页沿缩略图向外叠压，终端已切入隔离。',{when:invalidSender,eventKey:ctx => `T02:${ctx.task.ref}:attachment`,change:tracking('注销派发者工单附件')}),
      action('accept','接收已核验任务',1,'派发者在职校验通过','B1','姓名和工号同时匹配。任务转入本人待办。',{when:registeredSender,eventKey:ctx => `T02:${ctx.task.ref}:accept`,change:ctx => ({flag:`research-accepted-${ctx.task.ref}`})})
    ],pendingSender),
    node('T03','工位断线处置','工作台内网口与座椅走线',ctx =>
      ctx.network.kind === 'loose' ? '细线搭在椅轮上，松动点位于电脑端转接头，墙口指示灯仍亮。' : '内网连接未自动恢复，墙口的灯与终端状态分开记录。',[
      action('repair','撤出工区并提交报修',1,'断网满一百八十秒报修','B2','锁屏时间与走廊报修时间已登记。三分钟门槛已跨过，维修单等待网络值班员接收。',{when:outageLocked}),
      action('continue','继续离线作业',2,'断线超时继续作业','A4','持续断网超过 180 秒后，键盘日志仍新增一条工作记录，审计已登记。',{when:outageExpired}),
      action('wall','插拔墙面网口',3,'墙内回线','B2','插拔后端口示灯依次沿线路反向亮起。终端记录了来自墙内的污染。',{when:outageExpired,change:tracking('办公层墙面网口')}),
      action('adapter','检查电脑端转接头并移开椅轮',1,'电脑端转接头已复位','B1','椅轮已离开走线槽，电脑端转接头复位。墙面网口保持原样，连接恢复。',{when:ctx => ctx.network?.kind === 'loose'})
    ],ctx => atWork(ctx) && !!ctx.network),
    node('T04','提交差异','研发版本库提交摘要','差异只含虚构测试角色。目标文件为客户路由接口，左列是业务注释，右列是夹有私有字段的备选稿。',[
      action('clean','删除私有字段，提交业务注释',1,'提交摘要已校验','B1','版本号与业务变量已写入。差异审计未发现姓名、生日或住址。'),
      action('commit','提交夹带个人字段的差异',2,'注释认得你的名字','A4','审计圈住姓名、生日和虚构住址，提交已送留档复核。',{change:{flag:'research-personal-anchor'}}),
      action('anchor','触碰注释旁浮出的工位号',3,'提交了自己的锚点','B1','工位号覆盖了同位注释，提交视窗的定位框随你的座位移动。',{when:ctx => Boolean(ctx.state.flags['research-personal-anchor']),change:tracking('代码注释异常锚点')})
    ]),
    node('T05','历史模块目录','版本库外部索引',ctx => {
      const {label,date,badge,layer,links} = ctx.module;
      return `${label} · 提交日 ${date} · 工号 ${badge} · ${layer}模块 · 引用数 ${links}。`;
    },[
      action('leave','跳过模块，保留外部元信息',1,'五月以前的提交','B4','只抄录了库外可见的目录日期、工号与引用数。底层模块仍被封存，可在图书馆楼史目录找独立原档。',{when:forbidden,change:{flag:'research-module-metadata'}}),
      action('inspect','打开源码正文',3,'全零正文','B4','编辑区亮起后，滚动条逆退到 2021 年 5 月以前，最后一格工号只剩零。',{when:forbidden,change:tracking('全零旧模块正文')}),
      action('modify','修改历史模块',3,'全零旧模块篡改','B4','保存动作将时间轴拖回 2021 年 5 月以前，改动标记在正文打开前便沿旧行复现。',{when:forbidden,change:tracking('全零旧模块修改')}),
      action('delete','删除历史模块',3,'旧模块空位','B4','删除处留下一个持续回报全零工号的条目。索引回卷，空格仍占用原来的行号。',{when:forbidden,change:tracking('全零旧模块删除')}),
      action('summary','查阅无界面分析程序生成的脱敏摘要',3,'间接摘要回流','B4','隔离运行的分析摘要最初只显示结构，随后索引倒退并补全自己的那一行。当前摘要未能隔离旧模块信号。',{when:ctx => forbidden(ctx) && !canReadSummary(ctx),change:tracking('全零旧模块间接摘要')}),
      action('summary-safe','查阅无界面分析程序生成的脱敏摘要',1,'外部索引与脱敏摘要','B4','目录复核与防污染口香糖隔开了初次渗色。只保存了结构摘要与外部索引，两者时间戳已比对。',{when:ctx => forbidden(ctx) && canReadSummary(ctx)}),
      action('ordinary','查看常规目录项的摘要',1,'目录校验通过','B1','提交日、署名与引用数已完成目录比对，摘要保持在版本库索引层。',{when:ctx => !forbidden(ctx)})
    ],ctx => !!ctx.module),
    node('T06','周五工作周报','研发周报模板','本周交付项与验收期分列。待办栏尚有一项待跨周测量的长期优化。',[
      action('ongoing','保留长期优化任务并提交',1,'周报正常在册','A4','待办栏保留跨周测量与责任人，周报按当周模板提交。',{eventKey:weeklyKey}),
      action('done','填写本周工作已全部完成并提交',2,'周报待办栏清零','A4','待办池由 1 变为 0，个人编制转入待清退观察池。',{eventKey:weeklyKey,change:{flag:'research-review-pool'}}),
      action('empty','填写当前无待办事项并提交',2,'闲置人员','A4','在册状态切换为待清退观察，调岗队列出现待复核的工号。',{eventKey:weeklyKey,change:{flag:'research-review-pool'}})
    ],weeklyOpen),
    node('T07','加密素材流转','客户工单的附件清单',ctx => ctx.pack === 'masked' ?
      '附件名显示为 view.js。工单的清单签名标注加密影像源包，指定中继为 B2 加密机房。' :
      '附件清单列出加密非文本原始素材，指定中继为 B2 加密机房。',[
      action('forward','无界面转交 B2 加密机房',1,'附件只传到规定节点','C4','媒体窗全程关闭，仅 B2 中继灯点亮。签收记录保存了素材包校验号。',{eventKey:ctx => `T07:${ctx.pack}:forward`}),
      action('unpack','在本地解压素材',3,'未隔离的预览','C4','解包时空白预览格先出现内容，随后停在画面之外的一帧。',{eventKey:ctx => `T07:${ctx.pack}:unpack`,change:tracking('加密客户素材本地解压')}),
      action('preview','在本地打开预览',3,'未隔离的预览','C4','媒体窗未收到有效画面，原本透明的预览格已被一帧异样信号占满。',{eventKey:ctx => `T07:${ctx.pack}:preview`,change:tracking('加密客户素材预览')})
    ],ctx => !!ctx.pack),
    node('T08','桌缘反射','手机、桌面与工区通道','空调停止后，房间背后出现第二串脚步。',[
      action('leave','静候后沿常规路线离开',1,'背后的半张倒影','C2','手机边缘只映出半个人影。脚步停下后，你面向桌面等候，再从灯亮的常规通道离席。',{when:ctx => clock.now().getTime() - ctx.since >= 5000}),
      action('look','直接转身回头查看',3,'桌后回望','D4','影子与门外的脚步脱开。回头后，手机里空出的半张脸移到你身旁。')
    ],isNight),
    node('T09','跨组变更请求','直属审批链与跨组工单',ctx => `对方从陌生频道请你${ctx.request}，请求没有授权单号。`,[
      action('refuse','当场拒绝并沿直属链上报',1,'跨组私下请求拒止','A4','拒绝回执和合规受理戳已连在同一份申请单，未授权申请被保全。',{eventKey:ctx => `T09:${ctx.request}:refuse`}),
      action('accept','在私聊中承接请求',2,'无工单变更','A4','跨组请求未进入授权链，变更责任记入本人名下。',{eventKey:ctx => `T09:${ctx.request}:accept`})
    ],ctx => !!ctx.request),
    node('T10','同组席位活动','键盘、耳机与座席状态',ctx => ctx.colleague === 'interference' ?
      '邻席键盘活动已经连续一小时，手部每次都在同一束检查光下回到原位。' :
      '邻席一直专注。桌边手机屏幕向下，夹缝里有一个亮着的小红点。',[
      action('dnd','佩戴耳机并切换勿扰',1,'专注状态从未中断','C2','你的状态卡已切到勿扰。邻席检查光仍从键盘扫回手部。'),
      action('touch','拍肩或开口喊人',3,'替人接入','B1','邻席的人定格。录像时间条仍向前，原座席的状态转到你名下。',{when:ctx => ctx.colleague === 'interference',change:tracking('同组座席认知干扰')}),
      action('reporting','拍肩或开口喊人',2,'拍肩证据','A4','座席旁的录像红点熄灭。对方提交了你的动作、收音和座号。',{when:ctx => ctx.colleague === 'recording'})
    ],ctx => !!ctx.colleague),
    node('T11','设备资产报修','桌边设备与后排称重座椅',ctx => ctx.asset === 'damaged' ?
      '桌边显示器支脚开裂，断面有新鲜划痕。' : ctx.asset === 'weighted' ?
      'W-16 的空椅已归零，读数随后升回 62.4 kg。' : '断开的显示器仍亮着，边缘反光随着眼睛移动。',[
      action('back','背对设备并提交报修',1,'先转过身再报修','E2','面向地面后，脚边仅余暗淡反射。维修联登记了异常时刻、资产号与呼叫工单。'),
      action('ordinary','留在正面继续检查',2,'正面留档','A4','支脚裂纹为普通故障。未转身且未及时报修的动作已由工位检查联登记。',{when:ctx => ctx.asset === 'damaged'}),
      action('break','故意损坏公司资产',2,'资产破坏登记','A4','本次损坏动作已关联资产序列号，原维修联与新增留档分开。',{when:ctx => ctx.asset === 'damaged'}),
      action('face','正面对着设备并伸手接触',3,'正对故障源','C4','设备的反射随着视线向你聚拢，终端上报了接触污染。',{when:ctx => ctx.asset === 'live',change:tracking('受污染工位设备')}),
      action('weight','核对归零与回升读数',1,'重量未离席','D1','W-16 去掉外套后归零，十秒后回到 62.4 kg。另份未署资产号的夜班记录显示，人员离场后一秒回到 62.4 kg。两份记录分别归档。',{when:ctx => ctx.asset === 'weighted'}),
      action('weight-face','继续面向已经异常的空椅',3,'正对故障源','D1','电子秤回到 62.4 kg，压痕随目光转向朝前的一侧。',{when:ctx => ctx.asset === 'weighted',change:tracking('W-16 称重异常')})
    ],ctx => !!ctx.asset),
    node('S01','自动售卖机','落货板、扫码口和订单屏','扫码订单无记录，落货板响了一次，另一个商品滞在出货弹簧内。',[
      action('stop','核对订单并停用',1,'货到了，订单没到','D1','订单为空，脱落饮品的瓶签朝墙。售卖机已挂停用牌。'),
      action('hit','拍打机身取回卡货',2,'机身冲击留档','A4','售卖机传感条新增一笔机身冲击，订单台没有发货回执。'),
      action('pick','拾取自行掉落的饮品',2,'未扫码饮品取用','A4','落货板记录收取时刻，扫码订单仍为空。')
    ]),
    node('S02','流动零食车','零食车轮、行政离岗与格口','零食车在等候区停稳，行政人员刚经过离岗感应点。',[
      action('early','提前拿取一份',2,'行政离岗未满一分钟','A4','车轮停稳与行政人员离开分别记录。拿取早于离岗满一分钟。'),
      action('too-many','拿第三份',2,'第三份没有日期','A4','两份领取后其余格口锁定。额外取出的鼓胀袋在展开后仍找不到日期。'),
      action('spoiled','拿鼓胀或日期模糊的零食',2,'包装复核未通过','A4','样品袋封口漏气，生产日期缺字。留档联显示格口和拿取时刻。'),
      action('finish','按量领完，离开零食车',1,'第三份没有日期','D2',ctx =>
        `你拿取 ${ctx.count} 份包装完好且日期可辨的零食。车载登记关闭当前领用单。`)
    ]),
    node('S03','投屏台','投影与会议大屏控台','线盒记录接入数、闲置转接线与遥控器末次动作。',[
      action('observe','查看线盒的双输入记录',1,'两路都在投放','B1','输入日志保留了双终端各占半幅的画面。闲置端仍亮着输入标记，当前遥控与主电源状态未改变。'),
      action('idle','留闲置转接线开机',2,'闲线未拔','A4','线盒在启用时记录了一条闲置转接线，现场仍可辨它的输入标记。'),
      action('dual','同时接入两台终端',2,'终端并接','A4','两路信号各占半幅，线盒存下两个输入时刻。'),
      action('remote','使用遥控器关闭投影',1,'遥控关机','B1','启用前移除了闲置转接线，只保留一路输入。末次遥控动作登记完成，投影平顺收回。'),
      action('unplug','直接拔下电源线',2,'没有遥控关机记录','A4','正常散会时电源线先断开，遥控器末次动作栏为空，第二路输入留在缓存。')
    ]),
    node('S04','公共办公椅','办公椅的扶手、椅背与坐垫','椅背有独立刻度，椅垫的压痕在侧光里迟迟不回弹。',[
      action('safe','平移座椅并保持座椅角度',1,'座椅只转了半周','C2','扶手和椅背刻度保持原值，转角未越过半周。'),
      action('swap','察觉坐垫温湿，立即换位',1,'温湿坐垫已换位','D3','原椅仍维持空座姿势，布面压痕浮出水印；你换到相邻座位。'),
      action('arm','调扶手高度',2,'扶手高度改动','A4','扶手刻度越过原值，监测器已经存下改动时间。',{when:chairRestriction}),
      action('recline','调后仰角度',2,'椅背角度改动','A4','椅背回弹后，角度刻度与本次入座记录不一致。',{when:chairRestriction}),
      action('turn','原地旋转超过 180°',2,'越过半圈','A4','椅背已转过半周，反光迟半拍才回到刻度。',{when:chairRestriction}),
      action('arm-free','调扶手高度',1,'扶手刻度已更新','B1','扶手锁定在新高度。',{when:() => !chairRestriction()}),
      action('recline-free','调后仰角度',1,'椅背刻度已更新','B1','椅背锁定在新角度。',{when:() => !chairRestriction()}),
      action('turn-free','原地旋转超过 180°',1,'转向结束','B1','转轴回到静止，角度读数已更新。',{when:() => !chairRestriction()}),
      action('stay','坐在温热潮湿的椅垫上继续工作',3,'温湿空椅','D3','椅垫热图上，湿热斑块在离开座位后仍贴着皮肤移动。',{change:tracking('温湿办公椅')})
    ]),
    node('S05','饮水设备','喷口、托盘与面板按键','接杯与水路记录按当前机器的端口签发。',[
      action('cup','取走停滴已满五秒的杯子',1,'最后一滴之后','D2','停滴后的五格全部熄灭，杯底离开托盘时没有残滴。'),
      action('milk','接取含奶饮品',2,'含奶出杯','A4','配方签显示奶路启动，当前机身真贴禁止接取含奶饮品。'),
      action('early','提前移杯',2,'五秒未满','A4','杯子在停滴满五秒前离开了杯位，残滴落向原杯底。'),
      action('room','使用常温键',1,'红键下的热水','D2','常温水路供水，红色加热支路保持待机。'),
      action('hot','按红色热水按钮',2,'红键取水','A4','加热水路反向着色。当前真贴的红键禁令已触发。'),
      action('unused','放弃使用设备',1,'取用未启动','D2','杯位已清空。取用记录保留设备编号与未启用状态。'),
      action('normal','按所选配方完成供水',1,'供水结束','D2','供水回执登记了配方、断流与杯位状态。')
    ]),
    node('S06','机身照片联','设备编号与纸边','设备编号一致，照片日期各自独立。',[
      action('dated','保留本机的三日照片对照',1,'昨天的留样已过期','A3',ctx => ctx.history),
      action('fake','停用并留存现场编号',1,'今天只刷出一张假条','A3','侧光照出新胶和毛边，原设备近期无出厂条印。摄像留证联保存机号、日期及边缘照片。',{when:ctx => paper(ctx.paper?.id)?.style === 'fake',change:ctx => ({flag:stoppedFlag(ctx.paper.id)})})
    ]),
    node('S07','两层胶痕','饮水机贴纸边缘与红键','纸边下还有一条稍窄的阴影，表面接缝可见未干的胶。',[
      action('keep','停用设备，保全贴纸与编号',1,'双层贴纸胶痕识破','A3','双层胶痕与底层拓印已随设备编号留存。取用口保持封闭。',{change:ctx => ({flag:stoppedFlag(ctx.paper.id)}),after:ctx => window.CMPapers?.keep(ctx.paper.id,[{n:0,text:stickerRows[1]}])}),
      action('follow','按表层提示使用红键',2,'红键取水','A4','表面印着“仅允许接热水，严禁接常温水”。掀开的底层拓片写着“严禁按动红色热水键”。加热动作已留档。',{when:ctx => !ctx.liveResidue}),
      action('contaminated','按表层提示使用红键',3,'双层贴纸下的异常热水','C4','底层真条禁用红键。红键压下后，已沿按钮缝溢出的浑浊残留沾上手指。',{when:ctx => !!ctx.liveResidue,change:tracking('双层贴纸热键异常残留')})
    ],ctx => paper(ctx.paper?.id)?.style === 'layered' && ctx.paper?.kind === paper(ctx.paper.id).kind),
    node('S08','本地贴纸留样','员工服务本地缓存','本地留样可从当前员工服务终端清理。',[
      action('clear','清理本地留样',1,'本地贴纸留样清空','B1','设备贴纸标签已沿装订孔抽走，个人留档和勘查档案仍可从原入口查阅。',{after:() => window.CMPapers.clearStickers()})
    ])
  ]);

  for (const [id,members] of Object.entries(sceneGroups)) {
    const original = ctx => incident.nodes.get(ctx.workNode);
    const field = name => ctx => {
      const value = original(ctx)[name];
      return typeof value === 'function' ? value(ctx) : value;
    };
    const actions = members.flatMap(source => incident.nodes.get(source).actions.map(item => ({
      ...item,
      key:`${source}:${item.key}`,
      when:ctx => ctx.workNode === source && (item.when?.(ctx) ?? true),
      eventKey:ctx => item.eventKey?.(ctx) || ctx.eventKey || `${source}:${item.key}`
    })));
    incident.register([node(id,field('title'),field('object'),field('prompt'),actions,ctx =>
      members.includes(ctx.workNode) && (original(ctx).when?.(ctx) ?? true))]);
  }

  function scene(id,options) {
    const alias = id === 'T11' ? options.asset === 'weighted' ? 'WS-01' : 'WS-06' :
      Object.keys(sceneGroups).find(key => sceneGroups[key].includes(id));
    return alias ? {id:alias,options:{...options,workNode:id},prefix:`${id}:`} : {id,options,prefix:''};
  }

  function open(id,options) {
    const target = scene(id,options);
    return incident.open(target.id,target.options);
  }

  function element(tag, className, label) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (label !== undefined) el.textContent = label;
    return el;
  }

  function control(label, click) {
    const button = element('button','cm-incident-button cm-incident-secondary',label);
    button.type = 'button';
    button.addEventListener('click',() => { if (employee()) click(button); });
    return button;
  }

  function resolve(id, key, options) {
    const target = scene(id,options);
    const selected = incident.nodes.get(target.id)?.actions.findIndex(action => action.key === target.prefix + key);
    if (selected >= 0) return incident.resolve(target.id,selected,target.options);
    return false;
  }

  function ticket(title, parent) {
    const details = element('details',room === 'staff' ? 'ticket work-ticket' : 'device work-ticket');
    const summary = element('summary','',title);
    summary.append(element('i'));
    const body = element('div','work-operation');
    details.append(summary,body);
    parent.append(details);
    return {details,body};
  }

  function options(host, id, entries, param) {
    for (const [label,value] of entries) {
      host.append(control(label,trigger => {
        open(id,{host,trigger,[param]:value});
      }));
    }
  }

  function modal(title, build, launcher) {
    const dialog = element('dialog','paper-dialog work-dialog');
    const form = element('form');
    form.method = 'dialog';
    const finish = element('button','','×');
    finish.setAttribute('aria-label','关闭设备面板');
    form.append(finish);
    const headline = element('h2','',title);
    headline.id = 'work-device-title';
    dialog.setAttribute('aria-labelledby',headline.id);
    const body = element('div','work-operation');
    dialog.append(form,headline,body);
    document.body.append(dialog);
    const dispose = build(body);
    const closeOnIdentity = () => dialog.close();
    document.addEventListener('cmidentitychange',closeOnIdentity);
    dialog.addEventListener('close',() => {
      dispose?.();
      document.removeEventListener('cmidentitychange',closeOnIdentity);
      dialog.remove();
      if (launcher?.isConnected) launcher.focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
  }

  const dateSeed = date => Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / 86400000;
  const series = ['milk','blank','hot','fake','layered','layered-live'];
  const cycleAt = (seed, size) => (seed % size + size) % size;
  const water = {
    'sticker-coffee': {name:'自助咖啡机',number:'CM-CT-17',offset:0},
    'sticker-water': {name:'直饮水机',number:'CM-DW-19',offset:2}
  };
  const stickerRows = [
    '今日严禁接取含奶饮品。待最后一滴停止满五秒后方可移杯。',
    '今日严禁按动红色热水键。',
    '今日首杯限用红键。接水后请在托盘右侧登记。',
    '今日仅允许接热水，严禁接常温水。'
  ];
  const stoppedFlag = id => `equipment-stopped:${id}:${day()}`;
  const machineStopped = id => !!state.read().flags[stoppedFlag(id)];

  function paper(id,date = clock.now()) {
    const sheet = window.CMRulePages[id];
    if (!sheet || !id.startsWith('sticker-')) return null;
    const cycle = dateSeed(date);
    if (!water[id]) {
      if (id === 'sticker-chair' && cycleAt(cycle,3) === 1) return {id,style:'blank',title:sheet.label,rows:[]};
      return {id,style:'true',title:sheet.label,truth:id.slice(8),rows:sheet.lines.map(text => ({n:0,text}))};
    }
    const {name,number,offset} = water[id];
    const kind = series[cycleAt(cycle + offset,series.length)];
    const layered = kind.startsWith('layered');
    const style = layered ? 'layered' : ['fake','blank'].includes(kind) ? kind : 'true';
    const copy = stickerRows[{milk:0,hot:1,fake:2,layered:3,'layered-live':3}[kind]];
    return {id,style,title:name,number,kind,truth:layered ? 'hot' : style === 'true' ? kind : '',rows:style === 'blank' ? [] : [{n:0,text:copy}]};
  }

  function photoHistory(id,date) {
    const seed = dateSeed(date);
    const idx = cycleAt(seed + water[id].offset,series.length);
    const base = new Date(date);
    base.setDate(base.getDate() - idx);
    const pictures = ['含奶饮品与停滴警示','机身留白','红键禁用警示'];
    return pictures.map((text,i) => {
      const stamp = new Date(base);
      stamp.setDate(stamp.getDate() + i);
      return {stamp,text,status:series[i]};
    }).filter(({stamp}) => dateSeed(stamp) <= seed);
  }

  function drinkRule(id,action,host,trigger) {
    if (!employee() || !water[id]) return false;
    const rule = paper(id);
    const liveResidue = rule.kind === 'layered-live';
    const record = (nodeId,key,midKey = key) => {
      const options = {host,trigger,paper:rule,liveResidue,eventKey:`${nodeId}:${id}:${day()}:${key}`};
      if (room === 'pantry' && ['milk','early','hot'].includes(midKey) && window.CMMid) {
        return window.CMMid.emit('PA-07',midKey,host,{...options,overlay:rule.style === 'layered'});
      }
      return resolve(nodeId,key,options);
    };
    if (action === 'hot' && rule.truth === 'hot') {
      if (rule.style === 'layered') return liveResidue ? record('S07','contaminated') : record('S07','follow','hot');
      return record('S05','hot');
    }
    if (['milk','early','cup'].includes(action) && rule.truth === 'milk') return record('S05',action);
    if (action === 'room' && rule.truth === 'hot') return record('S05','room');
    return false;
  }

  function waterDevice(id, launcher) {
    const {name,number} = water[id];
    modal(`${name} · ${number}`, host => {
      const status = element('p','work-device-status');
      const meter = element('progress');
      meter.max = 5;
      meter.setAttribute('aria-label','停滴后的秒数');
      const controls = element('div','work-controls');
      const shots = element('div','work-controls');
      const contactSheet = element('div','work-contact-sheet');
      let cup = null;
      let edition = day();
      const context = trigger => {
        const rule = paper(id);
        return {host,trigger,paper:rule,liveResidue:rule.kind === 'layered-live'};
      };
      const record = (nodeId,key,trigger) => resolve(nodeId,key,{...context(trigger),eventKey:`${nodeId}:${id}:${day()}:${key}`});
      function fill(flavor, trigger) {
        if (cup || machineStopped(id) || drinkRule(id,flavor === 'room' ? '' : flavor,host,trigger)) return;
        cup = {flavor, lastDrop:clock.now().getTime()+3000};
        render();
      }
      const mild = control('接常温水',trigger => fill('room',trigger));
      const coffee = control('接黑咖啡',trigger => fill('coffee',trigger));
      const milk = control('接含奶饮品',trigger => fill('milk',trigger));
      const hot = control('红色热水键',trigger => fill('hot',trigger));
      hot.classList.add('work-hot-key');
      const lift = control('移走杯子',trigger => {
        if (!cup) return;
        const rule = paper(id);
        const elapsed = clock.now().getTime() - cup.lastDrop;
        const key = rule.truth === 'milk' ? (elapsed >= 5000 ? 'cup' : 'early') : cup.flavor === 'room' && rule.truth === 'hot' ? 'room' : 'normal';
        const accepted = key === 'early' ? drinkRule(id,key,host,trigger) : record('S05',key,trigger);
        if (accepted && key !== 'early') cup = null;
        render();
      });
      const stop = control('停止取用',trigger => {
        if (record('S05','unused',trigger)) cup = null;
        render();
      });
      const history = control('查看设备巡检照片',trigger => {
        const date = clock.now();
        const frames = photoHistory(id,date);
        const scene = document.querySelector('#roomPhoto');
        contactSheet.replaceChildren(...frames.map(({stamp,text,status}) => {
          const frame = element('figure',`work-contact-frame is-${status}`);
          const still = element('img');
          still.src = scene?.currentSrc || '../assets/pantry.webp';
          still.alt = `${name} ${day(stamp)} 巡检照片`;
          const label = element('figcaption','',`${day(stamp)} · ${text}`);
          frame.append(still,element('i'),label);
          return frame;
        }));
        const report = frames.map(({stamp,text}) => `${day(stamp)} ${text}`).join(' ／ ');
        resolve('S06','dated',{...context(trigger),history:`同一设备 ${number} 的三日巡检联。${report}。`,eventKey:`S06:${id}:${day(date)}:history`});
      });
      controls.append(mild);
      if (id === 'sticker-coffee') controls.append(coffee,milk);
      controls.append(hot,lift,stop);
      shots.append(history);
      host.append(status,meter,controls,shots,contactSheet);
      function render() {
        if (edition !== day()) { edition = day(); cup = null; contactSheet.replaceChildren(); }
        const remaining = cup ? clock.now().getTime() - cup.lastDrop : 0;
        const idle = paper(id).kind === 'layered-live' ? '待机 · 托盘无杯，红键缝内有浑浊残液' : '待机 · 托盘无杯';
        const stopped = machineStopped(id);
        status.textContent = stopped ? '停用 · 已保全机身留样' : cup ? remaining < 0 ? '出水中 · 滴头尚未停止' : `最后一滴已停止 ${Math.floor(remaining/1000)} 秒` : idle;
        meter.hidden = !cup || remaining < 0;
        meter.value = cup ? 5 - Math.min(5,Math.max(0,Math.floor(remaining / 1000))) : 5;
        lift.disabled = !cup;
        for (const button of [mild,coffee,milk,hot]) button.disabled = stopped || !!cup;
        history.hidden = cycleAt(dateSeed(clock.now()) + water[id].offset,series.length) < 2;
      }
      const ticker = setInterval(render,100);
      render();
      return () => clearInterval(ticker);
    },launcher);
  }

  function cartDevice(launcher) {
    modal('流动零食车',host => {
      const status = element('p','work-device-status');
      const progress = element('progress');
      progress.max = 60;
      progress.setAttribute('aria-label','行政离岗秒数');
      const controls = element('div','work-controls');
      const now = () => clock.now().getTime();
      const today = day();
      const serviceKey = `S02:${today}`;
      const beginKey = `${serviceKey}:wheel`;
      const idle = state.read().flags[beginKey];
      const stopped = idle ?? now();
      if (idle === undefined) state.apply(beginKey,{flags:{[beginKey]:stopped},title:'零食车轮停稳',location:'楼层库房'});
      const departed = stopped + 4000;
      const eligible = () => day() === today && now() >= departed + 60000;
      const collected = ['原味苏打饼','山核桃米饼'];
      const taken = snack => !!state.read().flags[`${serviceKey}:${snack}`];
      const count = () => collected.filter(taken).length;
      const report = (key,trigger) => day() === today && resolve('S02',key,{host,trigger,count:count(),eventKey:`${serviceKey}:${key}`});
      const snacks = collected.map(snack => control(`领取${snack}`,trigger => {
        if (!eligible()) report('early',trigger);
        else {
          const key = `${serviceKey}:${snack}`;
          state.apply(key,{flag:key,title:`已领取${snack}`,location:'楼层库房'});
        }
        render();
      }));
      const early = control('提前从开口格取出一份',trigger => { if (!eligible()) report('early',trigger); });
      const extra = control('强行拉开剩余取用格',trigger => { if (count() === 2) report('too-many',trigger); });
      const bad = control('取走包装鼓胀的样品',trigger => { if (eligible()) report('spoiled',trigger); });
      const end = control('结束领取',trigger => { if (eligible() && count()) report('finish',trigger); });
      controls.append(...snacks,early,extra,bad,end);
      host.append(status,progress,controls);
      function render() {
        if (day() !== today) {host.closest('dialog')?.close(); return;}
        const elapsed = Math.min(60,Math.max(0,Math.floor((now()-departed)/1000)));
        const total = count();
        status.textContent = `车轮停稳 ${time(stopped)} ／ 行政离岗 ${now() < departed ? '等候中' : time(departed)} ／ 已领 ${total} / 2`;
        progress.value = elapsed;
        for (const [index,button] of snacks.entries()) button.disabled = !eligible() || taken(collected[index]);
        early.hidden = eligible();
        extra.hidden = total < 2;
        bad.hidden = !eligible();
        end.disabled = total === 0;
      }
      const ticker = setInterval(render,100);
      render();
      return () => clearInterval(ticker);
    },launcher);
  }

  function compactEquipment(id, launcher) {
    const host = launcher.closest('.work-controls,.paper-body') || launcher.parentElement;
    const context = {host,trigger:launcher,paper:paper(id)};
    if (id === 'sticker-vending') return open('S01',context);
    if (id === 'sticker-cart') return cartDevice(launcher);
    if (id === 'sticker-chair') return open('S04',context);
    if (id === 'sticker-screen') {
      if (room === 'meeting') {
        const target = document.querySelector('.mt-projection');
        launcher.closest('dialog')?.close();
        target?.scrollIntoView({block:'center'});
        target?.querySelector('button')?.focus({preventScroll:true});
      } else return incident.open(room === 'auditorium' && incident.nodes.has('AU-05') ? 'AU-05' : 'S03',context);
    }
    if (water[id]) return waterDevice(id,launcher);
  }

  function addPaperActions(host, id) {
    const current = paper(id);
    if (!current) return;
    const controls = element('div','work-controls');
    const device = {
      'sticker-vending':'查看售卖机订单屏','sticker-cart':'查看零食车格口',
      'sticker-screen':'查看投屏控台','sticker-chair':'查看座椅刻度'
    };
    controls.append(control(device[id] || '查看设备按键',trigger => compactEquipment(id,trigger)));
    if (id === 'sticker-screen') controls.append(control('查看线盒的双输入记录',trigger => {
      resolve('S03','observe',{host,trigger});
    }));
    if (water[id] && current.style !== 'blank') controls.append(control('侧光查看纸边',trigger => {
      const rule = paper(id);
      const ctx = {host,trigger,paper:rule,liveResidue:rule.kind === 'layered-live'};
      if (rule.style === 'layered') {
        const edges = element('div','work-paper-edges');
        edges.append(element('p','','表层 · '+stickerRows[3]),element('p','','底层 · '+stickerRows[1]));
        controls.after(edges);
        const stop = control('停用设备并保全贴纸',trigger => {
          const current = paper(id);
          if (current.style !== 'layered') return;
          const eventKey = `S07:${id}:${day()}:keep`;
          if (current.kind === 'layered' && room === 'pantry' && window.CMMid) {
            return window.CMMid.emit('PA-07','peel',host,{trigger,eventKey,stopFlag:stoppedFlag(id),
              keepProof:() => window.CMPapers?.keep(id,[{n:0,text:stickerRows[1]}])});
          }
          return resolve('S07','keep',{...ctx,trigger,paper:current,eventKey});
        });
        edges.append(stop);
        trigger.disabled = true;
        return;
      }
      if (rule.style === 'fake') {
        const edge = element('p','work-device-status','侧光扫过纸角，现印纸有一圈毛边，新胶压在设备出厂印线之外。');
        controls.after(edge);
        controls.append(control('停用并留存现场编号',trigger => resolve('S06','fake',{...ctx,trigger,eventKey:`S06:${id}:${day()}:fake`})));
        trigger.disabled = true;
        return;
      }
      if (rule.style !== 'true') return;
      const note = element('p','work-device-status','未见叠边，纸面与印层贴合。');
      controls.after(note);
      trigger.disabled = true;
    }));
    host.append(controls);
  }

  function researchTools(parent) {
    const root = element('section','work-research');
    root.id = 'research-terminal';
    root.setAttribute('aria-label','研发终端');
    parent.append(root);

    const attendance = ticket('每日考勤与门禁回执',root);
    const badgeReadout = element('p','work-device-status');
    function todayReadout(entry = window.CMPersonnel?.attendance()) {
      const read = (stamp, status) => stamp ? `${time(stamp)} ${status}` : status;
      return entry ? `本地考勤日 ${entry.day}。上班 ${read(entry.inAt,entry.inStatus)} ／ 下班 ${read(entry.outAt,entry.outStatus)}。` : '未取得考勤服务响应。';
    }
    function pendingAttendance() {
      const date = clock.now();
      const today = window.CMPersonnel?.attendance(date);
      const missing = entry => entry && (entry.inStatus === '漏卡' || entry.outStatus === '漏卡' || entry.inStatus === '迟到' || entry.outStatus === '早退');
      if (missing(today)) return today;
      do { date.setDate(date.getDate()-1); } while (!clock.shift(date).weekday);
      const previous = window.CMPersonnel?.attendance(date);
      return missing(previous) ? previous : null;
    }
    const checkIn = control('上班打卡',() => { window.CMPersonnel?.clockIn(); refresh(); });
    const checkOut = control('下班打卡',() => { window.CMPersonnel?.clockOut(); refresh(); });
    const leaveLink = element('a','', '查阅请假审批与 EHR 缺勤核对 ↗');
    leaveLink.href = (room === 'staff' ? '' : '../staff.html') + '#ehr-leave-desk';
    const discrepancy = control('查看待核的考勤差异',trigger => {
      const entry = pendingAttendance();
      if (entry) open('T01',{trigger,host:attendance.body,discrepancy:todayReadout(entry),attendanceDay:entry.day});
    });
    attendance.body.append(badgeReadout,checkIn,checkOut,control('核对今日门禁和 EHR',trigger => {
      resolve('T01','today',{trigger,host:attendance.body,attendance:todayReadout(),eventKey:`T01:${day()}:today`});
    }),discrepancy,leaveLink);

    const tasks = ticket('排障任务队列',root);
    const directory = element('p','work-device-status',`当前在职名册 · ${roster.name} ／ ${roster.badge}`);
    tasks.body.append(directory);
    const cards = Object.values(queue).map(task => {
      const taskButton = control(`${task.ref} · ${task.subject}`,trigger => open('T02',{host:tasks.body,trigger,task}));
      const receipt = element('p','work-device-status');
      tasks.body.append(taskButton,receipt);
      return {task,open:taskButton,receipt};
    });
    const changes = ticket('提交差异与注释',root);
    changes.body.append(control('比对待提交差异',trigger => open('T04',{host:changes.body,trigger})));

    const history = ticket('历史模块目录',root);
    options(history.body,'T05',Object.values(modules).map(entry => [entry.label,entry]),'module');
    const original = element('a','','查看图书馆楼史目录 ↗');
    original.href = (room === 'staff' ? 'rooms/' : '') + 'library.html';
    history.body.append(original);

    const weekly = ticket('周五周报',root);
    const inOffice = element('p','work-device-status');
    const weeklyForm = control('打开当周填写模板',trigger => open('T06',{host:weekly.body,trigger}));
    weekly.body.append(inOffice,weeklyForm);

    const materials = ticket('客户附件流转',root);
    options(materials.body,'T07',[['加密原始素材包','archive'],['view.js · 附件清单','masked']],'pack');
    const requests = ticket('跨组变更请求',root);
    options(requests.body,'T09',[
      ['数据同步组 · 字段调整','修改数据库字段'],['增长分析组 · 临时数据','导出业务数据'],['交付组 · 隔离环境','开临时端口']
    ],'request');

    function refresh() {
      const shift = clock.shift(clock.now());
      const hired = employee();
      root.hidden = !hired;
      attendance.details.hidden = !shift.weekday;
      weekly.details.hidden = !shift.friday || !shift.work;
      if (!hired) {
        for (const item of root.querySelectorAll('details')) item.open = false;
        return;
      }
      const entry = window.CMPersonnel?.attendance();
      badgeReadout.textContent = todayReadout();
      checkIn.disabled = !entry?.canIn;
      checkOut.disabled = !entry?.canOut;
      discrepancy.hidden = !pendingAttendance();
      const {flags,events} = state.read();
      const submitted = events[weeklyKey({date:clock.now()})];
      weeklyForm.disabled = !!submitted?.applied;
      inOffice.textContent = `${flags['research-review-pool'] ? '在册动态 · 待清退观察' : '在册动态 · 正常'}${submitted?.applied ? ' ／ 已提交当周周报' : ''}`;
      original.hidden = !flags['research-module-metadata'];
      for (const {task,open,receipt} of cards) {
        const removed = flags[`research-removed-${task.ref}`];
        const accepted = flags[`research-accepted-${task.ref}`];
        open.hidden = !!(removed || accepted);
        receipt.hidden = !open.hidden;
        receipt.textContent = `${task.ref} · ${removed ? '已删除并上报' : '已转入待办'}`;
      }
    }
    for (const event of ['cmidentitychange','cmclockchange','cmcasestatechange']) document.addEventListener(event,refresh);
    window.addEventListener('storage',refresh);
    refresh();
  }

  function networkTicket(parent) {
    const {body,details} = ticket('内网端口与桌后走线记录',parent);
    const status = element('p','work-device-status');
    const reading = element('output','work-device-status');
    reading.setAttribute('aria-label','断网持续时长');
    body.append(status,reading);
    const memory = new Map();
    const storeKey = () => state.scope('workstation-outage');
    function getStored() {
      const key = storeKey();
      try { return JSON.parse(sessionStorage.getItem(key)) || memory.get(key); }
      catch { return memory.get(key); }
    }
    function setStored(network) {
      const key = storeKey();
      memory.set(key,network);
      try { sessionStorage.setItem(key,JSON.stringify(network)); } catch {}
    }
    function current() {
      const network = getStored();
      return network?.day === day() && clock.now().getTime() >= network.since ? network : null;
    }
    const start = kind => {
      if (!clock.shift(clock.now()).work) return;
      setStored({kind,day:day(),since:clock.now().getTime(),locked:false});
      refresh();
    };
    const persistent = control('接收持续断网记录',() => start('persistent'));
    const loose = control('查看椅轮后方的线缆',() => start('loose'));
    const lock = control('锁定工位屏幕',() => {
      const network = current();
      if (!network || !clock.shift(clock.now()).work) return;
      setStored({...network,locked:true});
      refresh();
    });
    const cancel = control('停止查看读数',() => { setStored(null); refresh(); });
    const operations = element('div','work-controls');
    function operate(key,trigger) {
      const network = current();
      const restore = () => { setStored(network); refresh(); };
      const accepted = resolve('T03',key,{host:body,trigger,network,restore,eventKey:`T03:${network?.since}:${key}`});
      if (accepted && (key === 'adapter' || key === 'repair')) { setStored(null); refresh(); }
    }
    const repair = control('撤出工区并提交报修',trigger => operate('repair',trigger));
    const keep = control('继续离线作业',trigger => operate('continue',trigger));
    const wall = control('插拔墙面网口',trigger => operate('wall',trigger));
    const adapter = control('移开椅轮并复位电脑端转接头',trigger => operate('adapter',trigger));
    operations.append(persistent,loose,lock,repair,keep,wall,adapter,cancel);
    body.append(operations);

    function refresh() {
      const active = employee() && clock.shift(clock.now()).work;
      details.hidden = !active;
      if (!active) return;
      const network = current();
      const down = network?.kind === 'persistent';
      const elapsed = down ? clock.now().getTime() - network.since : 0;
      const expired = down && elapsed > 180000;
      const seconds = Math.floor(elapsed / 1000);
      status.textContent = down ? '链路断开 · 未检测到自动重连' : network ? '墙口示灯亮 · 椅轮卡住电脑端线缆' : '链路监测待命';
      reading.hidden = !down;
      reading.textContent = down ? `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')} ／ 03:00${network.locked ? ' · 已锁屏' : ''}` : '';
      persistent.disabled = !!network;
      loose.disabled = !!network;
      cancel.hidden = !network || expired;
      lock.hidden = !expired || network.locked;
      repair.hidden = !expired || !network.locked;
      keep.hidden = !expired || network.locked;
      wall.hidden = !expired;
      adapter.hidden = !network || down;
    }
    const interval = setInterval(() => {
      if (!details.isConnected) { clearInterval(interval); return; }
      refresh();
    },250);
    refresh();
    return (trigger,host) => {
      if (!details.isConnected || !employee() || !clock.shift(clock.now()).work) return false;
      const network = current();
      if (network?.locked) return true;
      if (network?.kind !== 'persistent' || clock.now().getTime() - network.since <= 180000) return false;
      const eventKey = `T03:${network.since}:continue`;
      const decision = state.read().events[eventKey];
      if (!decision?.applied && !decision?.waived) resolve('T03','continue',{host,trigger,network,eventKey});
      return false;
    };
  }

  function nightTicket(parent) {
    const {body,details} = ticket('桌面与手机反射',parent);
    const reflection = element('p','work-device-status');
    reflection.hidden = true;
    let since = null;
    let reflected = false;
    const sound = control('听见桌后异响',() => {
      if (!clock.isNight() || since !== null) return;
      since = clock.now().getTime();
      refresh();
    });
    const phone = control('从手机屏面看反光',() => { reflected = true; refresh(); });
    const depart = control('维持当前状态后沿常规路线离开',trigger => {
      resolve('T08','leave',{host:body,trigger,since});
    });
    const turn = control('直接转身回头查看',trigger => resolve('T08','look',{host:body,trigger,since}));
    body.append(sound,reflection,phone,depart,turn);
    function refresh() {
      details.hidden = !employee() || !clock.isNight();
      if (details.hidden) {since = null; reflected = false;}
      const heard = since !== null;
      reflection.textContent = reflected ? '手机反射只收进半张人影。' : '空调已停，脚步仍在桌后。';
      reflection.hidden = !heard;
      sound.hidden = heard;
      phone.hidden = !heard || reflected;
      turn.hidden = depart.hidden = !heard;
      depart.disabled = !heard || clock.now().getTime() - since < 5000;
    }
    const interval = setInterval(() => {
      if (!details.isConnected) { clearInterval(interval); return; }
      refresh();
    },250);
    refresh();
  }

  let keyInput;

  function workstation(parent) {
    const panel = element('div','work-inspection');
    parent.append(panel);
    keyInput = networkTicket(panel);
    nightTicket(panel);
    const colleague = ticket('邻席运行状态',panel);
    options(colleague.body,'T10',[['靠窗 W-14 座席','interference'],['过道 W-15 座席','recording']],'colleague');
    const repair = ticket('设备巡检与报修',panel);
    options(repair.body,'T11',[['桌边显示器支架','damaged'],['未接电的监视器','live'],['W-16 空座载荷','weighted']],'asset');
    const chair = control('办公椅刻度',trigger => compactEquipment('sticker-chair',trigger));
    chair.classList.add('work-equipment-control');
    const files = element('a','work-terminal-link','研发终端 ↗');
    files.href = '../staff.html#research-terminal';
    panel.append(chair,files);
  }

  function equipmentPort(parent,entries) {
    const controls = element('div','work-controls work-equipment-control');
    for (const [label,id] of entries) controls.append(control(label,trigger => compactEquipment(id,trigger)));
    parent.append(controls);
  }

  function mount() {
    if (room === 'staff') {
      const target = document.querySelector('.ticket-queue');
      if (target) researchTools(target);
      const cache = document.querySelector('#clearNotebook');
      cache?.addEventListener('click',() => {
        resolve('S08','clear',{host:cache.closest('.ticket-queue'),trigger:cache,eventKey:`S08:${clock.now().getTime()}`});
      });
    }
    const station = document.querySelector('#stationConsole');
    if (!station || !['workstation','store'].includes(room)) return;
    const sync = () => {
      if (!employee()) {
        station.querySelectorAll('.work-inspection,.work-equipment-control').forEach(item => item.remove());
        return;
      }
      if (room === 'workstation') {
        const desk = station.querySelector('.desk-inspector');
        if (desk && !desk.querySelector('.work-inspection')) workstation(desk);
        return;
      }
      if (!station.firstElementChild || station.querySelector('.work-equipment-control')) return;
      const entries = [['零食车格口','sticker-cart'],['售卖机订单屏','sticker-vending']];
      equipmentPort(station,entries);
    };
    new MutationObserver(sync).observe(station,{childList:true,subtree:true});
    document.addEventListener('cmidentitychange',sync);
    sync();
  }

  window.CMEquipment = {paper,addPaperActions,drinkRule,machineStopped,keepMentor(host,trigger) {
    return resolve('T01','mentor',{host,trigger,mentor:true});
  }};
  window.CMWork = {keyInput: (trigger,bench) => keyInput?.(trigger,bench.querySelector('.desk-input'))};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();

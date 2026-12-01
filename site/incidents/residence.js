(() => {
  'use strict';

  const nodes = [];
  const choices = new Map();
  const at = date => date.getHours() * 60 + date.getMinutes();
  const seconds = () => CMClock.now().getTime() / 1000;
  const shift = () => CMClock.shift(CMClock.now());
  const gate = field => ctx => Boolean(ctx[field]);
  const tracking = {pollution: 'tracking'};
  const lostBadge = {protection: false, flag: 'badge-damaged'};
  const lostAnchor = {flag: 'anchor-displaced'};

  function node(id, object, prompt, branches, when) {
    const actions = Object.entries(branches).map(([key, [label, level, title, fx, text, options = {}]], index) => {
      choices.set(id + '/' + key, index);
      return {key, label, level, title, text, fx, ...options,
        eventKey:ctx=>ctx.episode ? id+':'+key+':'+ctx.episode : ctx.eventKey,
        after(ctx, result) { ctx.complete?.(key, result); }};
    });
    nodes.push({id, title: object, object, prompt, actions, when});
  }

  node('DO-01', '公寓走廊门禁', '房内门牌和走廊灯状态分别上传。门磁会记录每次跨出门槛。', {
    cross: ['踏入宵禁走廊', 3, '暗廊留档', 'E2', '门磁记下了出廊时间。前厅还有独立的照明电路，门边的核销机可以查到本次记录。', {eligible:false, change:{violation:1}, when: ctx => ctx.shift.curfew}],
    linger: ['留在走廊踱步或打电话', 3, '暗廊留档', 'E2', '门磁之后又记入一条走廊停留。门牌下方的照明图仍标出独立前厅。', {eligible:false, change:{violation:1}, when: ctx => ctx.shift.curfew}],
    redeem: ['提交本人豁免权', 3, '一次豁免核销', 'A4', '独立前厅终端已划去本次出廊记录。核销联保留原时间戳。', {breach:false, eligible:false, change:false, when:gate('redeemed')}]
  });

  node('DO-02', '门镜与配送', '猫眼可以同时看见制服颜色和廊灯。配送等待从人影离开时开始。', {
    silent: ['退回铺位，保持安静', 1, '门外安静了', 'E3', '门扇没有开启。敲击隔着走廊一点点远下去，到第三分半钟消失。', {when:gate('abnormal')}],
    answer: ['隔门出声询问', 3, '敲门得到回答', 'D4', '拾音先录到一句回应。随后那句话在门外响了一遍，音量比室内更近。', {when:gate('abnormal')}],
    open: ['拉开房门', 3, '灰白马甲进门', 'E3', '旧马甲的下摆穿过门槛，廊灯读数在门磁变更后继续归零。', {when:gate('abnormal')}],
    early: ['现在开门取件', 2, '配送等待未满', 'A4', '离开时间和开门时间之间不足三分钟，配送联已生成留档。', {when:ctx => ctx.blue && ctx.date.getTime()/1000 < ctx.deadline && !ctx.shift.lightsOut}],
    collect: ['领取本人订单', 1, '合规取件', 'D2', '配送员离开已满三分钟。订单号码与门牌对应，门口货物已领回。', {when:ctx => ctx.blue && ctx.date.getTime()/1000 >= ctx.deadline && !ctx.shift.lightsOut}],
    morning: ['等到天亮再取', 1, '合规取件', 'D2', '门磁保持闭合，订单转入清晨领取栏。', {when:gate('blue')}]
  }, ctx => ctx.shift.curfew);

  node('DO-03', '黄铜门闩', '门闩停在锁孔外沿，室内卫生间灯没有接通。', {
    lock: ['插紧门闩，打开卫生间灯', 1, '插紧至天明', 'E3', ctx => ctx.night?'锁舌完全入孔。卫生间照明支路持续接通至 06:00。':'锁舌完全入孔，门磁复位。'],
    peek: ['开一条门缝查看', 3, '门闩之外', 'E3', '门缝给出半截旧锁舌的反光。插销外沿既有新擦痕，也有一处向内凹下的划痕。', {when:ctx => ctx.night}]
  });

  node('DO-04', '床头工牌与闹钟', '今夜闭目时间可分段累计。连续时长和闹铃响应各自记录。', {
    lanyard: ['戴着工牌闭眼', 2, '挂绳未取', 'A4', '床头感应确认挂绳仍在颈侧，入睡记录已经生成。'],
    face: ['工牌保持正面朝上，闭眼', 2, '床头人像朝上', 'A4', '人像朝上，工牌边缘在入睡记录上投下一道阴影。'],
    short: ['结束本晚闭目记录', 2, '闭目不足', 'A4', '今夜所有闭目分段合计不足四小时。'],
    overtime: ['继续闭眼超过八小时', 2, '第八小时以后', 'A4', '闭目记录越过同一段的第八小时，下一段尚未建立。'],
    alarm: ['闹铃响后三分钟仍在床上', 2, '闹铃无人起身', 'A4', '闹铃已响过三分钟，床边压力读数维持在入睡状态。'],
    check: ['平扣工牌后开始闭目', 1, '睡前自检', 'E4', '挂绳取下，工牌照片朝下。闭目时钟从床边当前记录起算。']
  });

  node('DO-05', '双人间第二床', '入住清单只有一人。第二床的床品、资产签与陪验单仍在原位。', {
    sign: ['对照陪验签收与在职档案', 1, '第二签名', 'A3', '陪验栏有两处签名，第二个名字在在职档案中查无条目。'],
    answer: ['出声问对床在说什么', 3, '室友回话', 'D4', '刚才重复的句子停了，随后压低的回答贴着本人的床栏响起。', {when:ctx => ctx.shift.lightsOut}],
    shine: ['开床头灯照向对床', 3, '夜间强光照射室友', 'E2', '灯光扫过床沿，背向房间的轮廓在亮处转了半圈。', {when:ctx => ctx.shift.lightsOut}],
    quiet: ['保持静止，装作睡着', 1, '自语远去', 'E2', '嘴唇仍在重复同一句，搭在床沿的影子没有向这边移动。', {when:ctx => ctx.shift.lightsOut}],
    ask: ['追问空床原住户去向', 2, '空床去向', 'A4', '宿管的回复栏一直空着，问询人的工号先出现在晨检底联。', {when:ctx => at(ctx.date) >= 360 && at(ctx.date) < 540}],
    inspect: ['静默查看空床边的压痕', 1, '床边留下的压痕', 'A3', '床边只剩洗漱架和一格较浅的积灰，住户栏已空。', {when:ctx => at(ctx.date) >= 360 && at(ctx.date) < 540}]
  });

  node('DO-06', '床位门卡', '门禁分别读取房主和来访工牌。来访清退 23:00，走廊宵禁 23:30，暗灯 00:00。', {
    visit: ['以访客身份留在他寝', 2, '过夜来访', 'A4', '来访工牌在 23:00 后仍登记在他寝；本联只裁决访客。', {when:ctx => ctx.shift.quiet}],
    swap: ['私下调换两张床卡', 2, '床号不符', 'A4', '床位读卡器发现床号和入住登记分属不同床位。'],
    host: ['以房主身份留宿来访者', 2, '未登入住人', 'A4', '房主允许未登记人员留宿，本联只裁决当事房主。'],
    depart: ['清退来访，回本人寝室', 1, '准时清退', 'D2', '访客签退。亮灯走廊门磁与本人寝室入口保持连续。', {when:ctx => !ctx.shift.curfew}]
  });

  node('DO-07', '双层遮光帘', '从阳台内侧可见细直的光带，窗边放有指尺。', {
    gap: ['留下超过两指的帘缝', 2, '窗缝泄光', 'A4', '亮带比两指刻度更宽。宿管在窗帘一项下记入本机时刻。', {when:ctx => ctx.night && ctx.gap > 2}],
    close: ['合拢帘缝至两指以内', 1, '合拢帘缝', 'E2', '窗格照明在布边两侧重新对齐。'],
    gaze: ['掀开帘布朝外看', 3, '高窗回望', 'C4', '外侧影线与窗格错开半格。帘布落下时，影线仍停在缝里。', {when:ctx => ctx.night}]
  });

  node('DO-08', '垃圾桶与下水盖', '晨检表给垃圾桶、洗手盆塞、地漏盖各留一项。', {
    waste: ['垃圾留在室内过夜', 2, '厨余过夜', 'A4', '垃圾桶在 22:00 清运线后仍留有厨余，晨检记在清运一栏。', {when:ctx => ctx.hasWaste && (at(ctx.date) >= 1320 || at(ctx.date) < 360)}],
    basin: ['洗漱后保留敞开的盆塞', 2, '洗手盆未封', 'A4', '管内回声从洗手盆口传上来，晨检表的盆塞条目被单独记下。'],
    drain: ['洗漱后保留敞开的地漏', 2, '地漏未合', 'A4', '薄雾从地漏边缘四散，晨检仅在地漏一栏记入。'],
    check: ['清运垃圾并盖紧下水口', 1, '睡前自检', 'E3', '垃圾已转送，洗手盆塞和地漏盖都已密合。', {when:ctx => at(ctx.date) >= 360 && at(ctx.date) < 1320}],
    seal: ['盖紧洗手盆塞与地漏盖', 1, '睡前自检', 'E3', '下水盖合紧，垃圾项目另按夜间清运记录核验。']
  });

  node('DO-09', '门槛外的包裹', '封好的袋子放在门垫边缘，自己的订单页里没有这一单。', {
    carry: ['把包裹拿进房内', 3, '来路不明的签收', 'E1', '包裹过了门槛，订单里突然多出一条本人签收。'],
    peel: ['撕下面单查看姓名', 3, '撕开的姓名', 'E1', '封纸裂口下面露出一笔本人签名的末笔，收件名还在继续显色。'],
    pass: ['绕开包裹', 1, '绕开', 'E3', '门槛和封纸都维持原状。']
  });

  node('DO-10', '空调温控器', '温控器分两行显示设定值和室温；面板四周开始凝水。', {
    lower: ['提交低于 22℃ 的设定', 2, '越过制冷下限', 'A4', '设温指令越过允许下限，入住端保留原设温与这次操作记录。'],
    leave: ['整装撤到亮灯公共区', 1, '骤寒撤离', 'D3', '房门关闭后，室内探头仍在降温。前厅照明和室温读数正常。', {when:ctx => ctx.night && !ctx.shift.curfew}],
    stay: ['留在房内继续等待', 3, '温控正常、室内失温', 'D3', '温控仍显示原设定，室温跌到 17.5℃ 后手机正面开始凝水。', {when:ctx => ctx.night}]
  });

  node('DO-11', '盥洗镜与龙头', '垂在镜面上的水珠向上停住了，下面的水流还在继续。', {
    look: ['继续盯着镜面', 3, '镜面迟迟不散', 'C2', '拔开水塞后，镜中还有一股没被带走的水线。', {when:ctx => at(ctx.date) < 180}],
    wash: ['照常把脸凑到水下', 3, '洗漱未停', 'E3', '反常水流已触及皮肤，体表留下可追踪气息。', {change:{...tracking, source:'宿舍盥洗水'}}],
    retreat: ['关龙头、退出并关门', 1, '关水撤离', 'E3', '门关严后镜框退出视野，水声同时结束。']
  });

  node('LW-01', '二号滚筒机', '二号机断电。门扣未合，锁止触点却回传闭合；深蓝袖口随着滚筒反向靠近。', {
    report: ['立即上报停用', 1, '二号机已停用', 'B1', '报修联已生成。白班保洁将使用长柄夹和密封袋处理筒内物。'],
    start: ['绕过门锁强行启动', 2, '故障机强行使用', 'A4', '机盖未锁时收到启动请求。报修底联增加一条操作时间戳。'],
    hold: ['继续抓紧伸过来的袖口', 3, '滚筒内腔卷入', 'E3', '布料突然往回一拽，机窗和把手脱离视角。', {when:gate('reached')}],
    break: ['松手挣脱，退出洗衣房', 3, '沾着泡沫离开', 'E3', '挣脱时白泡粘上手腕和袖口。六楼淋浴间能处理体表追踪。', {when:gate('reached'), variant:'foam', change:{...tracking, source:'二号滚筒机白泡'}}]
  });

  node('LW-02', '合规洗衣机程序', '程序启动和衣物批次失效各有一个时间戳。', {
    late: ['锁机后仍提交启机', 2, '锁机后启动', 'A4', '启机请求已记入 23:30 之后的操作联，程序没有启动。', {when:ctx => ctx.shift.curfew}],
    expire: ['到零时核对未取衣物', 2, '过夜衣物作废', 'A4', '零点已过。该批衣物作废，标签没有转入当日领衣栏。', {when:gate('expired')}],
    next: ['取走日期不符的衣物', 3, '翌日滚筒诱饵', 'E3', '衣物面料的水滴向筒内回爬，批次仍显示昨日。', {when:ctx => ctx.expired && !ctx.shift.lightsOut}],
    collect: ['停机取走这一批衣物', 1, '合规取衣', 'B2', '机窗打开，取衣记录在当前批次有效期内。', {when:ctx => ctx.loaded && !ctx.expired}]
  });

  node('LW-03', '衣物口袋与装筒', '开机前可把工牌、现金和手写纸分别从口袋清出来。', {
    badge: ['工牌留在袋内并启动', 3, '工牌入水', 'E4', '筒窗经过一张泡白的人像，芯片读取失败，编制保护失效。', {change:lostBadge}],
    cash: ['现金留在袋内并启动', 2, '现金未清袋', 'A4', '纸币碎片卡在滤屑处，本批次洗衣操作留档。'],
    writing: ['亲笔纸留在袋内并启动', 3, '字迹顺水离场', 'E1', '墨迹从口袋边松脱成一笔完整签名，顺着水线滑出镜头。', {change:lostAnchor}],
    clear: ['清空口袋再启动', 1, '口袋已清空', 'B2', '工牌、现金与手写纸留在机外，洗衣批次已经记入。']
  }, ctx => !ctx.shift.curfew);

  node('LW-04', '四号烘干机视窗', '滚筒按顺时针转动，窗里灰绿光带静止。转速下降时撞击声加快。', {
    pause: ['按下暂停', 3, '异常烘干强行中断', 'C3', '转速表归零，视窗那侧仍按原节奏敲了两下。'],
    open: ['强行扳开烘干舱', 3, '烘干舱失守', 'E3', '门开之后，原本只在玻璃内侧的那段声响越过门缝。'],
    report: ['撤离并登记异常', 1, '撤离上报', 'B1', '烘干机仍在运转。房门已关闭，报修联附上所在机位。']
  });

  node('LW-05', '机脚渗水与房门', '白色泡沫越过机脚，正沿两片地砖的接缝移动。', {
    step: ['赤脚踩过渗水', 3, '赤脚踏入渗水', 'E3', '泡沫挂在脚踝，一段湿脚印一路跟出洗衣房。六楼淋浴间可清除此痕迹。', {variant:'foam',when:gate('inside'),change:{...tracking, source:'洗衣房地砖渗水'}}],
    linger: ['继续停留，房门保持敞开', 2, '泡沫未隔离', 'A4', '房门开着时泡沫过了门下黄线，门磁时间随巡检归档。', {when:gate('inside')}],
    exit: ['穿鞋退出并关门', 1, '退出关门', 'E3', '鞋底越过黄线，门下光带断开，泡沫留在门内。', {when:gate('inside')}],
    pass: ['从门外绕开渗水', 1, '退出关门', 'E3', '白泡沿门内砖缝前进，门外脚步没有穿过黄线。', {when:ctx => !ctx.inside}]
  }, ctx => ctx.shift.lightsOut);

  node('LW-06', '亮灯洗衣房暂避', '十五分钟缓冲从踏进亮灯区域起算。墙边站位和机器顶盖各有独立日志。', {
    overtime: ['查看暂避逾时联', 2, '洗衣房暂避已逾时', 'A4', '暂避到零，越过倒计时的时间已写入本机台账。出口仍通向走廊。', {when:gate('overdue')}],
    sit: ['倚靠或坐上机器', 2, '倚坐机身留档', 'A4', '顶盖压力变更与暂避时钟分开入档。'],
    finish: ['在十五分钟内离开', 1, '暂避结束', 'D2', '退出时间已签收，站位区恢复空闲。', {when:ctx => !ctx.overdue}]
  });

  node('LG-01', '午休舱遮光帘', '开放窗口 12:00–14:00，入舱限四十分钟。外场停留另记。', {
    seal: ['把帘缝完全拉死', 3, '封闭舱脱锚', 'E2', '地面轴线从帘底错开，原本连在一起的舱内外边界断成两段。', {change:lostAnchor, when:gate('inside')}],
    open: ['拉开至一拳宽并退出', 1, '拉开至一拳宽', 'E2', '帘底重新留出一拳，舱缝与地面标线重合。', {when:gate('inside')}],
    closed: ['关闭时段仍进入午休舱', 2, '关舱时段入内', 'A4', '入舱时间不在开放窗口内，外锁读数随操作落档。', {when:ctx => !ctx.shift.lunch}],
    overdue: ['核对舱内计时', 2, '四十分钟已过', 'A4', '舱内计时单独到线，外场到访时间没有合并。', {when:gate('podOverdue')}],
    linger: ['核对外场停留记录', 2, '休息室逾时', 'A4', '工作时段外场无登记事由，停留记录已超过十五分钟。', {when:gate('restOverdue')}]
  });

  node('LG-02', '三号舱内侧金属框', '拉链在外侧卡死。轻叩内框三次、平静报姓名和工号，等解锁声后十秒。', {
    scream: ['朝舱外尖叫', 2, '舱内尖叫', 'A4', '高声触发舱壁录音，门锁没有响应。'],
    hit: ['用力拍打舱壁', 2, '撞响舱壁', 'A4', '舱壁压力传感器有一次峰值，锁扣未释放。'],
    force: ['未等完就硬拉遮光帘', 3, '提前拉锁', 'E3', '锁扣在轨槽内反扣，舱内帘底的缝隙更窄了。', {when:ctx => !ctx.unlockReady}],
    exit: ['十秒已满，拉帘退出', 1, '十秒后开帘', 'E3', '十秒延时结束才拉开。两道锁扣记录保留，外锁来源待核。', {when:gate('unlockReady')}]
  }, gate('trapped'));

  node('LG-03', '临窗沙发与薄毯', '隆起没有起伏，表面红外测温 21.0℃，和室温相同。', {
    report: ['退出并登记沙发坐标', 1, '坐标已登记', 'B1', '坐标、室温和一张保留毯边的影像已交物业。'],
    lift: ['掀起沙发上的薄毯', 3, '毯下醒来', 'E3', '毯子掀起的刹那，阴影向靠窗一侧拖动了一寸。', {when:ctx => ctx.night}],
    weigh: ['核对送洗磅单', 1, '十件仍轻了', 'D1', '出库和收回均为十件。送洗总重 5.4 kg，比前一日同批次少 0.6 kg。']
  });

  node('LG-04', '沙发旁工牌小桌', '桌面和挂绳各有一处编号供本人核对。', {
    barefoot: ['脱鞋赤脚卧在沙发上', 2, '赤脚卧躺留档', 'A4', '沙发区巡检记录了赤脚卧躺时的占用位置。'],
    table: ['把工牌放桌上并离开桌边', 2, '桌上的工牌', 'A4', '监控记录放牌时间，离开镜头后挂绳反面出现另一个数字。'],
    swapped: ['戴上桌面已换过的工牌', 3, '工牌失保', 'E4', '读卡器识别出不同编号，人像仍与本人相似。编制保护状态已失效。', {when:gate('cardOut'),change:{protection:false,flag:'badge-swapped'}}],
    report: ['保留原位并提交监控举报', 1, '工牌换置已登记', 'B1', '两张编号对照递交处理，未再次佩戴桌上的工牌。', {when:gate('cardOut')}]
  });

  node('GY-01', '储物柜、手环与闸机', '闸机须同时核对储物柜、个人手环和有效运动分钟。', {
    card: ['不锁工牌就开始锻炼', 2, '工牌未入柜', 'A4', '储物柜锁未收到工牌寄存记录，有效运动前的漏项已留档。'],
    short: ['不足十五分钟刷闸', 1, '手环未满十五分钟', 'B2', '闸机保留手环读数并拦截离场，可在开放时段继续补足。'],
    missing: ['核对不见的手环', 3, '手环失踪', 'D2', '柜边仍能核对本人入场记录，闸机却收不到这只手环。', {breach:false}],
    desk: ['向前台申请补办', 3, '前台手环补办滞留', 'D2', '值守人员反复问一个与手环无关的姓名，六楼闸机仍未收到授权。', {when:gate('wristMissing')}]
  });

  node('GY-02', '靠窗三号跑步机', '跑带静止，里程读数却上行。旁侧整块玻璃有另一组步点。', {
    resonance: ['把配速调至共振禁区', 1, '跑台共振停机', 'D3', '9.9 或 13.0 km/h 的禁区触发停机，手环暂停累计有效运动。', {when:gate('resonance'),variant:ctx=>ctx.pace===13?'pace-130':'pace-99'}],
    run: ['玻璃倒影错位时继续跑', 3, '玻璃里的跑者', 'C2', '玻璃中那一步比本人早落地，配速曲线出现两组互相平行的步点。', {when:gate('running'),variant:'double'}],
    change: ['停下跑台，换区补足时长', 1, '跑台共振停机', 'D3', '跑带停止。本人的运动分钟保存在手环，仅在安全器械区继续累计。']
  });

  node('GY-03', '力量区墙镜', '区内可数到两人。墙镜里三道轮廓各有脚掌和肩线。', {
    exit: ['立即离开墙镜', 1, '离开墙镜', 'C2', '本人退出后，镜中最后一道人影仍留在原位。'],
    look: ['贴近墙镜继续核对', 3, '镜里多了一人', 'C2', '镜中多出的那道人影开始转向这边，现场人数仍是两人。']
  });

  node('GY-04', '泳池检查牌', '下水前核对开放窗口、员工人数和救生员制服。', {
    closed: ['封池时段仍下水', 3, '封池入水', 'E3', '开放牌已熄灭。第一道规律水环从封池浮标下向这边扩开。', {variant:'pool-closed', when:ctx => !ctx.shift.pool}],
    dark: ['救生员身穿深色制服时下水', 3, '深色救生员', 'E3', '深色制服一直站在跳台侧；监控中没有橙衣值守人员。', {variant:'pool-dark', when:ctx => ctx.shift.pool && ctx.lifeguard === 'dark'}],
    none: ['无人值守仍下水', 3, '无人值守下水', 'E3', '值守椅为空，救生哨未响，水线在靠外的泳道突变。', {variant:'pool-none', when:ctx => ctx.shift.pool && ctx.lifeguard === 'none'}],
    alone: ['同伴离池后继续游', 3, '落单的泳道', 'E3', '入场同伴已上岸，个人读数在池面只剩一条。', {variant:'pool-alone', when:gate('poolAlone')}],
    edge: ['沿近侧池边上岸', 1, '人数不足靠边', 'D2', '靠边通道保持可用，员工人数不足的时间单独记入水域联。', {when:gate('poolAlone')}]
  });

  node('GY-05', '泳池近侧扶手', '身体随水线向下移动了一寸，近侧扶手仍在手边。', {
    go: ['不低头，沿池边扶手离开', 1, '从池边脱离', 'E3', '手抓住池边扶手，从侧边缓慢脱离，水线没有跟上来。'],
    look: ['低头查看或顺着标线下潜', 3, '水底接触', 'E3', '池底同一块标线重复出现，水下的牵拉扩到另一侧。', {variant:'pool-markers'}]
  }, gate('poolIn'));

  node('GY-06', '七号淋浴间清洗', '始终闭眼，在 40℃ 连续冲洗十分钟。刷闸离场前须换上洁净衣物，手环须累计满十五分钟有效运动。', {
    done: ['完成换衣、有效运动并刷闸', 1, '体表追踪洗清', 'D3', '水温、闭目时长、更衣、运动与刷闸时点均已核准；本次追踪已清洗。', {when:gate('clearReady'),change:ctx=>({clear:'tracking',clearEvent:ctx.clearEvent})}],
    temp: ['核对偏离 40℃ 的水温', 1, '水温待调整', 'D3', '温度计偏离 40℃，本次冲洗不会开始计时。', {when:gate('wrongTemp')}],
    eyes: ['睁眼看瓷砖反光', 3, '反光中断冲洗', 'C3', '瓷砖反光齐齐转到本人视线处，连续冲洗计时归零。', {when:gate('washing')}],
    dropped: ['睁眼捡起掉落物', 3, '掉落物牵住视线', 'E1', '瓶盖滚到隔间地面中间，手伸过去后，瓷砖反射的瓶盖没有一起移动。', {when:gate('washing'),change:lostAnchor}],
    answer: ['回应门外敲击和呼名', 3, '门外获得应答', 'D4', '门外叫到的名字被本人声音回应，隔间拾音记录出现第二次重放。', {when:gate('washing')}],
    clothes: ['冲洗后跳过洁净换装', 2, '清洗未收尾', 'A4', '冲洗十分钟已记入，但隔间的清洁衣物没有核销，追踪状态继续保留。', {when:gate('unclothed')}]
  });

  node('GY-07', '十三、十五号柜接缝', '接缝多出一扇阴刻十四的柜门，没有电子屏。', {
    avoid: ['从柜门前避开', 1, '避开警示', 'C1', '视线离开后，柜号阵列回到十三接十五。'],
    peek: ['贴近窥看柜门内侧', 3, '十四号柜内侧', 'C1', '柜内有一面背向视线的金属板，板上透出向外移动的缝光。'],
    touch: ['伸手触摸柜门', 3, '十四号柜触碰', 'C1', '手指抵到门板时，隔着金属传来一声相同的回敲。']
  }, ctx => ctx.night);

  node('GY-08', '运动中心清场闸机', '21:30 播放闭馆音乐，21:40 截止。手环累计与清场时间分别核对。', {
    stay: ['核对离场截止记录', 3, '清场铃后留馆', 'E2', '21:40 的清场记录已到，广播切换，但手环仍未从馆内签出。', {when:gate('closedInside')}],
    exit: ['在清场截止前刷闸', 1, '到点前刷闸离场', 'B2', '手环有效运动已满，闸机在清场截止时刻前放行。', {when:gate('exitReady')}]
  });

  window.CMIncident?.register(nodes);
  window.CMScene?.object({room:'dorm', label:'查看第二床床牌', anchor:'[data-residence-scene="second-bed"]', nodes:['DO-05'],
    context: element => ({host:element.closest('#stationConsole')})});
  window.CMResidence = {
    at, seconds, shift,
    open(id, ctx) { return window.CMIncident?.open(id, ctx); },
    receipt(id, action, ctx) {
      return window.CMIncident?.resolve(id, choices.get(id + '/' + action), ctx);
    },
    duration(value) {
      const time = Math.max(0, Math.floor(value));
      return Math.floor(time / 60).toString().padStart(2, '0') + ':' + (time % 60).toString().padStart(2, '0');
    },
    button(host, label, click, key) {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = label;
      if (key) control.dataset.cmCaseFocus = key;
      control.onclick = () => click(control);
      host.append(control, ' ');
      return control;
    }
  };
})();

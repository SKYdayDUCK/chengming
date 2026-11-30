(() => {
  'use strict';

  const action = (label, level, title, text, fx, options = {}) => ({label, level, title, text, fx, ...options});
  const node = (id, title, object, prompt, actions, options = {}) => ({id, title, object, prompt, actions, ...options});
  const perform = (command, options = {}) => ({
    ...options,
    after: (ctx, receipt) => ctx?.station?.perform(command, receipt)
  });
  const at = (key, value = true) => ctx => ctx?.station?.[key] === value;
  const active = (...keys) => ctx => keys.every(key => ctx?.station?.[key]);
  const mailOpen = at('counting', false);
  const warehouseInside = at('inside');
  const wardrobeOpen = ctx => ctx?.station?.inside && !ctx.station.mirror && !ctx.station.dark &&
    !ctx.station.expired && ctx.station.hasStain;
  const serverInside = at('inside');
  const expiryKey = ctx => 'G13:expiry:' + ctx.station.stain.eventKey;
  const stainEvidence = ctx => {
    const {source, deadline} = ctx.station.stain;
    return '污渍来源：' + source + '。换衣截止：' + new Date(deadline).toLocaleTimeString('zh-CN', {hour12:false}) + '。';
  };
  const parcelPollution = {pollution: 'tracking', source: '同名无主包裹'};
  const uniformPollution = {pollution: 'tracking', source: '未妥善回收的污损工服'};
  const wardrobeStep = step => ctx => wardrobeOpen(ctx) && ctx.station.uniformStep === step && ctx.station.changeRemaining > 0;

  CMIncident.register([
    node('ML-01', '同名待核件', '柜台待核件', '寄件人、揽收源、待确认单号均为空，面单姓名与工号属于本人。', [
      action('交管理员拒收退回', 1, '同名件拒收退回', '管理员贴上退回封条并核对了原运单。承运方后台查无此件揽收源头，退回底联已保留。', 'A3', perform('returnParcel', {
        when: at('parcel', 'pending'), eventKey: 'ML-01:return'
      })),
      action('用退回联提交隐患上报', 1, '无主件来源核验', '退回联、承运方揽收查询和入库台账已交叉核实，未找到寄件源。已签发隐患上报回执。', 'A3', perform('reportParcel', {
        when: at('parcel', 'returned'), eventKey: 'ML-01:verified-return', change: {points: 1, waiver: 1}
      })),
      action('查阅已核验的退回底联', 1, '无主件来源核验', '本件已退回。承运方揽收源为空，隐患核验已完成。', 'A3', {when: at('parcel', 'reported')}),
      action('伸手碰同名包裹', 3, '无主同名件签收污染', '纸盒向前滑了一格，底联自行复写了你的姓名。再经过一处柜台时，仍能辨认这张面单。', 'A3', {when: at('parcel', 'pending'), variant: 'touch', change: parcelPollution}),
      action('签收并拆开同名包裹', 3, '无主同名件签收污染', '底联复写了姓名和次日签收时间。下一处柜台又出现这只纸盒，面单编号栏依然空白。', 'A3', {when: at('parcel', 'pending'), variant: 'sign', change: parcelPollution})
    ], {when: mailOpen}),
    node('ML-02', '取件身份核验', '取件联与实体工牌', '柜台联上的收件员工工号与本人不同，取件码只能核对到原收件人。', [
      action('退回柜台核验', 1, '取件原联退回', '原联已退回柜台，货架包裹未移交。', 'A3', perform('returnPickup')),
      action('用本人工牌代领', 2, '非本人包裹经手留档', '底联叠出两个不同工号，柜台以取件码及本人刷卡时点留档。', 'A3', {variant: 'collect'}),
      action('拆开非本人包裹', 2, '非本人包裹经手留档', '柜台封存已开包裹，并保全面单上的收件工号与经手记录。', 'A4', {variant: 'open'})
    ], {when: mailOpen}),
    node('ML-03', '外寄安检', '寄件称重台', '称重台前有三种待交验封装，可先打开外包装供管理员检查。', [
      action('将普通日用品敞口送验', 1, '外寄送验通过', '柜台核对了物品与称重联，准予封箱外寄。', 'B1', perform('approveShipment')),
      action('递交未开封的密封外寄件', 2, '外寄安检扣留留档', '称重联标记「未开验」。柜台拒收密封件，实物退还。', 'B1', {variant: 'unopened'}),
      action('送验夹带内部资料的外寄件', 2, '外寄安检扣留留档', '扣留物清单记载内部项目打印稿一份，出楼记录已撤销。', 'A4', {variant: 'documents'}),
      action('送验夹带未报备资产的外寄件', 2, '外寄安检扣留留档', '扣留物清单记载未办出楼审批的公司适配器一件，已转资产组。', 'A4', {variant: 'asset'})
    ], {when: mailOpen}),
    node('ML-04', '滞留货架封存', '取件黄线', '黄线内仅供封存管理。靠外一只纸箱的面单朝内，封存架号仍可从线外读取。', [
      action('在黄线外核对封存台账', 1, '封存架隔线查验', '21:52 记录显示，熄灯十分钟后箱带从内侧裂开三厘米。封存原件留在黄线内。', 'E3', perform('readHold')),
      action('越过黄线翻找滞留货架', 3, '黄线禁区越界封存', '卷帘门落下。柜台把黄线以内的经手人写入封存台账。', 'E3', {when: mailOpen, variant: 'cross'})
    ]),
    node('ML-05', '熄灯盘点', '盘点卷帘门', '21:30–22:00 暂停柜台服务，灯条熄灭，卷帘开始落锁。', [
      action('立即撤出收发室', 1, '盘点前撤离确认', '本人由北侧门退出，柜台卷帘落锁。', 'E2', perform('leaveMail', {when: at('mailInside')})),
      action('离场后从门外查阅盘点联', 1, '夜间盘点联', '停办窗口为 21:30–22:00。盘点记录已在门外核对。', 'B1', {when: at('mailInside', false)}),
      action('留在熄灯柜台旁继续等件', 3, '盘点时段滞留锁定', '货架灯条熄灭，取件窗覆写为「盘点锁定」。卷帘内仍登记着一名取件人。', 'E2', {when: at('mailInside'), variant: 'stay'})
    ], {when: at('counting')}),
    node('PR-01', '刷卡任务清点', '文印出纸托盘', '刷卡任务的打印页数须与托盘实物核对，确认底页去向后离场。', [
      action('清点并取走全部打印页', 1, '文印取件清点完成', '出票数据与托盘张数一致，底页随同其余纸张取走。', 'A2', perform('collectPrint', {when: at('tray', 'ready')})),
      action('留在机旁核验缺失底页', 1, '文印缺页核验', '终端保留了该刷卡任务和实取页数，文控人员已接手核验缺页。', 'A2', perform('verifyPrint', {when: at('tray', 'missing')})),
      action('取走上张，留下底页直接离开', 2, '文印托盘遗留留档', '任务登记两张，实取一张。文控按刷卡工号及托盘中确认的底页留档。', 'A4', perform('leavePrint', {
        when: at('tray', 'ready'), eventKey: ctx => 'PR-01:left-page:' + ctx.station.jobKey, variant: 'left-page'
      }))
    ], {when: ctx => ['ready', 'missing'].includes(ctx?.station?.tray) && !ctx.station.feeding && !ctx.station.jam}),
    node('PR-02', '无刷卡自动出纸', '复合机出纸口', '认证栏空白，计数固定为 286。纸张仍在自行向外滑动。', [
      action('离室并提交异常出纸报修', 1, '异常出纸撤离报修', '设备号 CM–P04，计数 286，现场人员已退出。', 'B3', perform('reportPrint')),
      action('读 23:31 值班记录', 1, '异常出纸值班联', '值班人员登记了无刷卡自动出纸，后验复核看见无碳粉压痕。', 'B3'),
      action('上前读取自动吐出的纸面', 3, '异常印件阅读污染', '空白纸角露出未经输入的反向字迹，纸纤维间拖出三道黑痕。', 'B3', {variant: 'read'}),
      action('伸手强行拉扯纸带', 3, '滚轴逆向卷手事故', '纸带边缘向托盘内部错开，逆转滚轴卡住了伸手的位置。', 'A2', {variant: 'pull'})
    ], {when: at('feeding')}),
    node('PR-03', '卡停报修', '文印机侧盖与后盖', '约两米空纸卡停，计数仍为 286，维修扳扣尚未打开。', [
      action('发出卡纸工单并离室', 1, '卡纸工单已登记', '设备号 CM–P04。卡纸原状交由维修处理。', 'B3', perform('reportPrint')),
      action('掀开侧盖伸手掏纸', 3, '文印机腔夹层接触', '翻开的维修图上，滚轴后方纵深超过了机身外壳。', 'C4', {variant: 'side'}),
      action('掀开后盖伸手掏纸', 3, '文印机腔夹层接触', '后盖铰链已经翻到底，机腔尽头仍无法对焦。', 'C4', {variant: 'rear'})
    ], {when: at('jam')}),
    node('PR-04', '保密碎纸', '碎纸机入纸口', '纸张正在送入保密碎纸机，销毁状态以运转声与停转指示为准。', [
      action('留在机旁等待完全停转', 1, '保密销毁停转确认', '运转声已停止，状态灯确认销毁完毕。', 'A4', perform('finishShredding')),
      action('碎纸机运转中直接离室', 2, '残页未碎泄密留档', '半张稿纸仍卡在入纸口。销毁联记录了离场时的未停转状态。', 'A4', perform('leavePrint', {
        when: at('shred', 'running'), eventKey: ctx => 'PR-04:unfinished:' + ctx.station.jobKey
      })),
      action('低头窥视碎纸机入纸口', 3, '碎纸刀口凝视', '狭缝失焦，旋转刀口的读数冻结在入纸位置。', 'C4', {when: at('shred', 'running')})
    ], {when: ctx => ['running', 'stopped'].includes(ctx?.station?.shred)}),
    node('PR-05', '室内管控器材', '重型裁切与装订台', '重型裁纸刀登记为 P04-C，装订器登记为 P04-B，归位格均位于门槛以内。', [
      action('在室内使用后归位', 1, '管控器材已归位', '器材编号与室内资产联核销完成。', 'A4', perform('returnTools')),
      action('携裁纸刀跨出文印室', 2, '管控器材违规携出', '资产联标记 P04-C 缺位，门禁记录显示器材随持用人跨过门槛。', 'A4', {variant: 'cutter'}),
      action('携装订器跨出文印室', 2, '管控器材违规携出', '资产联标记 P04-B 缺位，门禁记录显示器材随持用人跨过门槛。', 'A4', {variant: 'binder'})
    ]),
    node('PR-06', 'A-04 考勤归档联', '归档架上的 A-04 扫描副本', '褪色的考勤章位于正面右上角，相邻缺页沿骑缝齿孔撕下。', [
      action('翻看归档副本背面批注', 1, '考勤缺页转存线索', '批注写明：缺页随同批休假审批副本留存于员工服务台。已记录 A-04 骑缝与批次。', 'A2', perform('readStamp'))
    ]),
    node('SR-01', '门口领用登记', '库房登记簿', '领用须登记本人姓名、工号、物件与当下时刻。领用簿前一页有两行相邻签名。', [
      action('翻阅订书钉领用的前一页', 1, '库房名额卡位记录', '两名同事同时为同一盒订书钉签名，七分钟后才腾出库位。下一行的污服换领人刚刚超时。', 'A3', perform('readLedger')),
      action('以本人姓名和工号如实登记领用', 1, '物资领用实录', '已登记本人的姓名、工号、所选物件与本机时刻。', 'A3', perform('registerStock', {when: at('full', false)})),
      action('拿走物件但不填写本人取用信息', 2, '库房登记失实留档', '出库扫码出现领用物件，门口登记簿未见本人条目。', 'A4', perform('leaveStore', {when: warehouseInside, variant: 'omit'})),
      action('替他人登记并代领', 2, '库房登记失实留档', '出库经手人与登记的领用员工工号不符。', 'A4', {when: at('full', false), variant: 'proxy'}),
      action('用本人的签名涂改他人领用条目', 2, '库房登记失实留档', '他人条目的字迹被覆盖，原条目的骑缝时间仍可核对。', 'A4', {variant: 'alter'})
    ]),
    node('SR-02', '污损工服换领', '备用工服、底层黑袋与红箱', '工服有擦不去的深色污渍。换下旧工服、装入底层黑袋、系紧，再投入红箱。', [
      action('登记后换下污损工服', 1, '备用工服已换领', '旧工服已换下。请在原十五分钟时限内封袋并投入红箱。', 'E3', perform('changeUniform', {when: wardrobeStep(0)})),
      action('将旧工服装入底层黑色密封袋', 1, '污损工服入袋', '旧工服已经装袋。请系紧袋口。', 'E3', perform('bagUniform', {when: wardrobeStep(1)})),
      action('系紧黑色密封袋的袋口', 1, '袋口密封确认', '密封袋已扎紧，可投入红色回收箱。', 'E3', perform('tieUniform', {when: wardrobeStep(2)})),
      action('将已密封的黑袋投入红箱', 1, '污损工服合规更换', '红箱回收登记已完成，原污渍换衣时限结清。', 'E3', perform('disposeUniform', {
        when: wardrobeStep(3),
        eventKey: ctx => 'SR-02:disposed:' + ctx.station.stain.eventKey,
        change: ctx => ({clear: 'stain', clearEvent: ctx.station.stain.eventKey})
      })),
      action('把未系紧的黑袋投入红箱', 3, '污损工服气息扩散', '黑袋口仍敞开，污迹沿回收箱边缘向外延伸。', 'E3', {
        when: at('uniformStep', 2), eventKey: ctx => 'SR-02:untied:' + ctx.station.stain.eventKey, variant: 'untied', change: uniformPollution
      }),
      action('把刚换下的工服弃置地面', 3, '污损工服气息扩散', '污损工服接触地砖，水痕从原接触点向周围扩散。', 'E3', {
        when: at('uniformStep', 1), eventKey: ctx => 'SR-02:floor:' + ctx.station.stain.eventKey, variant: 'floor', change: uniformPollution
      }),
      action('继续穿着污损工服返岗', 2, '穿污损工服返岗留档', '门禁记录显示，员工穿着带有深色水痕的工服返回工位。原换衣截止时刻继续有效。', 'A4', perform('leaveStore', {
        when: at('uniformStep', 0), eventKey: ctx => ctx.station.stain.eventKey + ':return', variant: 'return-desk'
      })),
      action('将未回收的污损工服带回工位', 3, '污损工服气息扩散', '旧工服未进入红箱，污迹随工服扩散到工位座椅与地面。', 'E3', {
        when: ctx => ctx?.station?.uniformStep > 0, eventKey: ctx => 'SR-02:carry-desk:' + ctx.station.stain.eventKey,
        variant: 'carry-desk', change: uniformPollution
      })
    ], {when: at('hasStain')}),
    node('SR-03', '感应灯与停留时限', '感应灯与入库计时器', '单次入库从登记起计八分钟。看到熄灯或闪烁时须立刻离开并关门。', [
      action('立刻退出并关好库门', 1, '库房避险出库', '出库已登记，感应灯故障留待后勤检查。', 'E2', perform('leaveStore', {when: ctx => ctx?.station?.inside && !ctx.station.expired})),
      action('打开手机手电筒继续翻找', 3, '库房暗场光源定位', '感应灯熄灭后，手机光束只照见近端货架向光源移动。', 'E2', {when: active('inside', 'dark'), variant: 'light'}),
      action('签阅八分钟超时与出库联', 2, '库房单次停留超时', '入库联计时已归零，出库时刻晚于单次八分钟上限。', 'A4', perform('leaveStore', {
        when: active('inside', 'expired'), eventKey: ctx => 'SR-03:overtime:' + ctx.station.entryKey, variant: 'overtime'
      }))
    ], {when: warehouseInside}),
    node('SR-04', '2021.04 封存旧箱', '受潮批次封存货位', '封箱胶带未拆，箱底水印横跨「原核心研究院」旧印。', [
      action('检查外箱旧印并原样放回', 1, '原核心研究院旧批次外箱', '外箱批次记为 2021.04。水印位置已记录，封条完好。', 'B4', perform('readOldStock')),
      action('撕开受潮旧箱胶带并领用', 3, '2021 旧批次物资污染', '水印沿封带洇到领用单，物料批次回卷至 2021.04。', 'E1', {when: warehouseInside})
    ]),
    node('SR-05', '库房两人定额', '库房门禁与名额读数', '库内同时限两人。未刷卡人员停在外门时，须保持静默，待其走远。', [
      action('在门外等候库位', 1, '库房名额等候', '一笔出库登记已完成，门外现可按序登记。', 'D2', perform('waitStock', {when: at('full')})),
      action('退出并转往可用库房', 1, '库位已转往邻层', '本人由门外转向下一处库房。如有换衣时限，按原截止时刻继续。', 'D2', perform('transferStock', {
        when: ctx => ctx?.station?.full && !ctx.station.mirror
      })),
      action('趁门未锁强闯已满库房', 2, '库房定额超员', '门禁尝试记录使人数瞬间显示 3 / 2。行政资产组已按入门时点留档。', 'D2', {when: at('full'), variant: 'force'}),
      action('静默待门外人员离去后再开门', 1, '库房静默等候出库', '门外脚步走远，身份未核验人员已离开，出库时间已登记。', 'D2', perform('leaveStore', {when: active('inside', 'visitorAtDoor')})),
      action('门外未刷卡者仍在，推门冲出', 3, '库房门外迎面冲撞', '门禁停在室内两人及门外身份未核验。门打开后，人员位置随门一起错开。', 'D2', {when: active('inside', 'visitorAtDoor'), variant: 'rush'})
    ], {when: ctx => ctx?.station?.full || ctx?.station?.visitorAtDoor}),
    node('SR-06', '非在册落地镜', '库房货架尽头的镜面', '清单列三组货架与四枚衣帽钩。落地镜的反光中可见挂着旧工服的第五枚钩。', [
      action('在门口记录镜面异常', 1, '库房落地镜外观取证', '22:26 档案记有对应墙面 36.5℃ 热源，持续 240 秒。已记录镜框位置。', 'C2', perform('readMirror', {when: at('mirror')})),
      action('退出本层并转往邻层库房', 1, '邻层库房转移回执', '跨层耗时 90 秒。原十五分钟换衣时限继续，邻层资产清单已核对。', 'B2', perform('transferMirror', {when: ctx => ctx?.station?.mirror && (!ctx.station.hasStain || ctx.station.changeRemaining > 90)})),
      action('退出本层并转往邻层库房', 2, '工服先于本人到库', '原换衣余时已不足以覆盖跨层耗时。袖口污渍、原截止时刻与 90 秒跨层扣减已附在换衣联。', 'A4', perform('transferMirror', {
        when: ctx => ctx?.station?.mirror && ctx.station.hasStain && ctx.station.changeRemaining <= 90 && !ctx.station.uniformExpiryFiled,
        eventKey: expiryKey, variant: 'transfer-expired', basis: stainEvidence
      })),
      action('退出本层并转往邻层库房', 1, '邻层库房转移回执', '已转往邻层。原更衣超时联已登记。', 'B2', perform('transferMirror', {
        when: ctx => ctx?.station?.mirror && ctx.station.hasStain && ctx.station.changeRemaining <= 90 && ctx.station.uniformExpiryFiled
      })),
      action('在落地镜前换衣', 3, '异常镜面更衣失位', '镜内的第五枚衣帽钩上多挂了一件旧工服。出门线只留在镜框之内。', 'C2', {when: at('mirror'), variant: 'dress'}),
      action('核对本次更衣超时登记', 2, '工服先于本人到库', '工服有深色污渍，本机时刻已超过首次接触后的十五分钟。库位与转层时间已并入回执。', 'A4', perform('ackUniformExpiry', {
        when: ctx => ctx?.station?.hasStain && ctx.station.changeRemaining <= 0 && !ctx.station.uniformExpiryFiled,
        eventKey: expiryKey, variant: 'expired', basis: stainEvidence
      }))
    ], {when: ctx => ctx?.station?.mirror || ctx?.station?.hasStain && ctx.station.changeRemaining <= 0 && !ctx.station.uniformExpiryFiled}),
    node('SV-01', '双人门禁准入', '气密门外审批终端', '工单审批、防静电鞋套与双人同行均须在过门前核验。', [
      action('从气密门外视窗观察', 1, '机房门外巡视', '本人留在门外，监控画面可继续查看。', 'B1'),
      action('刷已审批的正式工单', 1, '工单已核验', '纸面审批工单已核对，准入单的工单栏已填记。', 'B1', perform('verifyOrder', {when: ctx => !ctx?.station?.order && !ctx?.station?.inside})),
      action('穿上防静电鞋套', 1, '防静电措施已核验', '鞋套已穿戴，准入单的鞋套栏已填记。', 'B1', perform('putCovers', {when: ctx => !ctx?.station?.covers && !ctx?.station?.inside})),
      action('请当班搭档刷第二张工牌', 1, '双人同行已核验', '当班搭档已在门口刷卡，两枚工号一并留存。', 'B1', perform('pairBadge', {when: ctx => !ctx?.station?.pair && !ctx?.station?.inside})),
      action('凭正式审批、鞋套与搭档过门', 1, '核心机房双人准入', '三项门禁校验均通过，刷卡入场人数为 2。', 'B1', perform('enterServer', {when: ctx => ctx?.station?.ready && !ctx.station.inside && !ctx.station.left})),
      action('凭目前凭条强行跨过气密门', 2, '核心机房准入拦截', '准入联上的缺项与按动门把的时刻已保留，气密门维持闭锁。', 'A4', {
        when: ctx => ctx?.station && !ctx.station.ready && !ctx.station.inside && !ctx.station.left,
        basis: ctx => ['工单', '鞋套', '搭档'].filter((_, index) => ![ctx.station.order, ctx.station.covers, ctx.station.pair][index]).join('、') + '未核验'
      })
    ], {when: at('left', false)}),
    node('SV-02', '异常机柜区域', '北侧末列指示灯', 'B2 北侧冷通道末列有琥珀色常亮灯。区域编号可从门外终端读取。', [
      action('记录 B2 北侧区号，撤离并上报', 1, '异常机柜区域已上报', '区号已登记，两名巡检员已经退至气密门外。', 'B1', perform('reportRack')),
      action('靠近琥珀灯查看机柜序列号', 3, '异常机柜近距锁定', '监控丢失柜体焦点，区域追踪框只锁定巡检者站位。', 'C4', {when: serverInside, variant: 'serial'}),
      action('插拔异常机柜的跳线', 3, '高维算力节点断联', '蓝绿灯成排冻结，原断联工单覆写为清洗警报。', 'B1', {when: serverInside, variant: 'cable'})
    ], {when: at('rackReported', false)}),
    node('SV-03', '骤冷凝滴与气密门', '冷通道温控仪', '温度跌破 18℃，柜门出现凝滴。撤离时限从温控越线起计一分钟。', [
      action('终止作业，与搭档一起撤出气密门', 1, '冷通道两人撤出', '撤离记录仍在一分钟以内，两张工牌同步刷出气密门。', 'D3', perform('coldExit', {when: ctx => ctx?.station?.coldRemaining > 0})),
      action('超时后仍在冷通道继续排障', 3, '冷通道夹层破裂', '温度记录跌至零度以下，凝滴线和气密门位置逐渐错开。', 'D3', {when: ctx => ctx?.station?.coldRemaining === 0, variant: 'overtime'})
    ], {when: active('inside', 'cold')}),
    node('SV-04', '物理端口介质检查', '机柜授权接口', '连接前必须确认介质的运维授权。接口目前空闲。', [
      action('移走未连接的私人设备', 1, '未授权设备已移走', '接口未接触私人设备，机房总线状态保持隔离。', 'B1'),
      action('核验并使用运维授权的介质', 1, '运维授权介质已核验', '授权记录与端口设备号相符，已记录介质台账。', 'B1'),
      action('将私人手机插入物理端口', 3, '私人终端总线污染', '手机黑屏，端口锁死。机房留存一条重度违规的介质连接记录。', 'B1', {variant: 'phone', change: {flag: 'server-heavy-violation'}}),
      action('将私人电脑连接机柜接口', 3, '私人终端总线污染', '私人电脑锁屏，端口停止接入。连接时刻已纳入重度违规。', 'B1', {variant: 'computer', change: {flag: 'server-heavy-violation'}}),
      action('插入未授权存储介质', 3, '私人终端总线污染', '总线发现未授权介质，物理连接状态已冻结并写入重度违规。', 'B1', {variant: 'media', change: {flag: 'server-heavy-violation'}})
    ], {when: serverInside}),
    node('SV-05', '架空地板翘起', '架空地板巡检视图', '冷通道近端的防静电板边翘起。拓扑上的这一段对应实墙。', [
      action('读取日班拓扑与温度档案', 1, '机房拓扑核对', '常态温度 19℃。柜位向右错动，日班在翘板下听见水声。', 'C4'),
      action('跨步绕过翘板，离开该排过道', 1, '架空地板避险撤离', '已绕开翘板并封闭该排巡检路线。', 'C4', perform('leaveFloor', {when: active('inside', 'raisedFloor')})),
      action('低头窥视防静电板下方', 3, '架空地板暗廊凝视', '地板缝后出现向下延伸的第二段过道，对焦参照消失。', 'C4', {when: active('inside', 'raisedFloor'), variant: 'peek'})
    ]),
    node('SV-06', '同出门禁计数冲突', '双人离场门磁', '本人和搭档均在外侧。刷卡离场 2 人，屏幕仍显示室内滞留 1 人。', [
      action('锁闭外门，远离并上报', 1, '第三个刷卡信号', '刷卡离场：2 人。室内滞留：1 人。锁闭门磁短跳一次，双人凭条仍只有两枚工号。', 'SP-12', perform('lockAirlock')),
      action('回头再次打开气密门', 3, '气密门二次开启异常', '门禁追加一条第三次开启记录。门磁发生跳变，却没有对应刷卡工号。', 'D2', perform('reopenAirlock', {variant: 'reopen'}))
    ], {when: active('left', 'mismatch')}),
    node('SV-07', 'B2 / R-07 凭条附图', '门外留存的双人交接凭条', '门外终端留存原始双人凭条，附图的另一端编码由二十楼图书馆保管。', [
      action('展开双人交接凭条附图', 1, '地下管廊机房端编码', '附图确认 B2 / R-07 和 20F-07 同戳门磁。交接凭条仍保留原先两枚工号。', 'B1', perform('readAnnex'))
    ])
  ]);

  const objects = {
    mail: [
      ['取件联身份核对', '.ml-ticket', ['ML-02']],
      ['外寄开验台', '.ml-scale', ['ML-03']],
      ['黄线外封存台账', '.ml-boundary', ['ML-04'], true]
    ],
    print: [
      ['托盘实取清单', '.pr-machine', ['PR-01'], true],
      ['碎纸机销毁联', '.pr-spool', ['PR-04']],
      ['重型裁切与装订台', '.pr-legend', ['PR-05'], true]
    ],
    store: [
      ['领用登记与前页档案', '.sr-ledger', ['SR-01']],
      ['工服更换与回收', '.sr-stockline', ['SR-02'], true],
      ['感应灯巡检和库门', '.sr-desk', ['SR-03']],
      ['受潮箱处理', '.sr-old', ['SR-04']],
      ['门禁名额与出库核验', '.sr-desk', ['SR-05']],
      ['核对更衣超时回执', '.sr-desk', ['SR-06'], false, ctx =>
        ctx.station?.hasStain && ctx.station.changeRemaining <= 0 && !ctx.station.uniformExpiryFiled]
    ],
    server: [
      ['低温告警处置', '.sv-instruments', ['SV-03']],
      ['介质授权和端口', '.sv-rack-controls', ['SV-04']],
      ['翘板处置与拓扑档案', '[data-mode="floor"]', ['SV-05'], true]
    ]
  };
  for (const [room, items] of Object.entries(objects)) {
    for (const [label, anchor, nodes, after, when] of items) {
      CMScene.object({room, label, anchor, nodes, after, when,
        context: element => element.closest('#stationConsole')?.logisticsContext?.(element)
      });
    }
  }
})();

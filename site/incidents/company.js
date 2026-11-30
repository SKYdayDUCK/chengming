(() => {
  'use strict';

  const incident = window.CMIncident;
  const state = window.CMCaseState;
  if (!incident || !state) return;

  const root = new URL('../', document.currentScript.src);
  const minute = 60000;
  const day = date => state.dateKey(date);
  const now = () => CMClock.now();
  const flag = name => state.read().flags[name];
  const quiet = ({shift}) => shift?.quiet;
  const focused = ({shift}) => shift?.focus;
  const departure = ({shift}) => shift?.departure;
  const work = ({shift}) => shift?.work;
  const stain = () => state.read().pollution.stain;
  const mark = name => CM.mark(name);
  const eventOnDay = key => ctx => `${key}:${day(ctx.date)}`;
  const focusKey = room => ({date}) => `G07:${room}:${day(date)}:${date.getHours()}`;
  const buttonAction = (label, level, title, text, fx, detail = {}) =>
    ({label, level, title, text, fx, ...detail});

  function go(path) {
    const target = new URL(path, root).href;
    location.assign(state.beginInterview(target) || target);
  }

  incident.register([
    {
      id: 'G01', title: '门禁校验', object: '1F 员工门禁卡槽',
      prompt: '卡槽旁的监视画面对准胸牌。取过挂绳时，搭扣上还留着一圈旧压痕。',
      actions: [
        buttonAction('整理本人工牌后过闸', 1, '本人工牌核验通过', '卡面照片、工号和挂绳色条相符。', 'B1'),
        buttonAction('借同事的工牌刷闸', 2, '非本人持牌', '闸机拍到的脸与刷卡记录上的照片无法匹配。', 'A4'),
        buttonAction('涂改卡面的工号再刷闸', 2, '工牌涂改', '读卡记录仍写着原工号。卡面局部已被圈出。', 'A4'),
        buttonAction('遮住照片后刷闸', 2, '照片遮挡留档', '过闸截帧中的照片区无法识别。', 'A4'),
        buttonAction('佩戴旧灰白挂绳过闸', 2, '退役挂绳', '监控中的挂绳与门禁记录上的职级色条错开。', 'A4'),
        buttonAction('调阅换绳前后的监控', 1, '挂绳调换监控取证', '已保全 1F-A02 的 23:46:58 原始截帧。盲区边缘有另一只手打开挂绳搭扣。', 'B1', {
          change: {flag: 'badgeSwapFootage'}
        })
      ]
    },
    {
      id: 'G02', title: '相邻工位', object: '研发工作台隔板', when: quiet,
      prompt: ({source}) => source === 'spoken' ? '隔板后的人压着嗓子问你是不是还没走。两只拾音灯都亮着。' : '隔板缝里推过来一张纸，上面问你听不听得见。递纸的人没有出声。',
      actions: [
        buttonAction('口头应答', 2, '夜间交谈声纹判责', '两条有声轨分别写入各自工位号。本人声纹已移交审核。', 'A4', {
          when: ({source}) => source === 'spoken', key: 'spoken'
        }),
        buttonAction('开口问对方是谁', 2, '夜间交谈声纹判责', '隔板后声轨保持静默。留档签条上只出现了你的工号。', 'A4', {
          when: ({source}) => source !== 'spoken', key: 'paper'
        }),
        buttonAction('用纸写下回复', 1, '书面应答', '拾音日志保持空白。', 'D4'),
        buttonAction('安静离开工位', 1, '无声离位', '拾音回路没有新增声纹记录。', 'D4')
      ]
    },
    {
      id: 'G03', title: '键盘拾音', object: '研发工作台实体键盘', when: quiet,
      prompt: '键盘未动。空格声迟了半拍，从空着的对面工位传过来。',
      actions: [
        buttonAction('按下实体键', 2, '留档键位', '当前工位的末次按键已归到本人工号。对面声源一栏仍为空白。', 'A4', {
          eventKey: eventOnDay('G03:input')
        }),
        buttonAction('停止敲击，沿原路离位', 1, '停止键入', '本工位的声轨归零。对面的空格频谱仍在向前走。', 'D4')
      ]
    },
    {
      id: 'G04', title: '工位闭目感应', object: '研发工作台离席感应器', when: ({sleepSession}) => Boolean(sleepSession),
      actions: [
        buttonAction('结束闭目', 1, '闭目已结束', '闭目监测尚未进入锁定。', 'E2'),
        buttonAction('睁眼查看光源', 3, '睡眠监测睁眼记录', '亮起来的是手机外框。主灯仍暗，取景框已经锁定你的瞳孔。', 'C4'),
        buttonAction('主照明稳定后睁眼', 1, '闭目记录已结清', '顶灯主回路稳定，最后一枚熄灯记录已经停止。', 'E2')
      ]
    },
    {
      id: 'G05', title: '照明回路', object: '楼层主照明',
      when: ctx => ctx.source === 'corridor' || ctx.shift?.quiet,
      prompt: '墙上的指示灯短促熄灭了三次。灯亮间隙，门边影子的方向在变。',
      actions: [
        buttonAction('就近趴伏，等灯光稳定', 1, '墙面挡住了视线', '视线降到近处的木纹。回路恢复后，原位留有三枚熄灯记录。', flashEffect, {variant: 'crouch'}),
        buttonAction('面朝墙壁，静止等待', 1, '墙面挡住了视线', '视野停在一小块墙漆。回路恢复后，通道空了。', flashEffect, {variant: 'wall'}),
        buttonAction('沿走廊奔逃', 3, '灯下围猎', '门牌掠过了三次，你一次次跑回同一盏灯下。', 'E2'),
        buttonAction('站在原地继续张望', 3, '灯下围猎', '灯再次亮起时，只剩头顶的镜头仍对着你。', 'E2')
      ]
    },
    {
      id: 'G06', title: '考勤与假单结算', object: '主楼 EHR',
      actions: [
        buttonAction('接收休假审批回执', 1, '休假审批通过', ({period}) => `EHR 已登记批准区间 ${period.start} 至 ${period.end}。`, 'B1', {change: false}),
        buttonAction('提交假单', 1, '休假表单退回', '本次未生成有效审批。请检查起止日期、申请提前量与重叠记录。', 'B1', {change: false}),
        buttonAction('核对原件并提交派差申诉', 1, '派差留痕申诉成立', '正式工单上的时间戳与出勤地点一致。对应该笔无故缺勤已撤销。', 'B1', {
          change: {flag: 'dutyAppealApproved'}, when: () => flag('dutyWorkOrder') && flag('dutyApprovalRecord')
        }),
        buttonAction('提交口头派差说明', 2, '口头派差缺少凭证', 'EHR 未查到对应的原始派差与审批联签。该说明未能撤销缺勤项。', 'A4'),
        buttonAction('结算主楼未匹配缺勤', 3, '年假抵扣不足解聘', ({attendance}) => `已抵扣 ${attendance.used} 天年假。另有 ${attendance.uncovered} 天缺勤未获得覆盖，工牌的在册保护已注销。`, 'E4', {change: false}),
        buttonAction('结算主楼未匹配缺勤', 1, '考勤核销完成', ({attendance}) => `已核对 ${attendance.covered.length} 天获批休假，扣减 ${attendance.used} 天年假。该批缺勤已结清。`, 'B1', {change: false}),
        buttonAction('核对原始审批答复', 1, '派差审批原件已保全', 'EHR 审批答复列出了原工单号和正式派差起止时点。', 'B1', {
          change: {flag: 'dutyApprovalRecord'}, when: () => flag('dutyWorkOrder')
        })
      ]
    },
    {
      id: 'G07', title: '专注时段出入', object: '工区通道与设备巡视联', when: focused,
      prompt: '工作台的专注指示灯亮着。卫生间和茶水间的设施牌都跳到了巡检状态。',
      actions: [
        buttonAction('留在工作台', 1, '两次管道巡检', '在岗读数持续写入。茶水间与卫生间门禁无本人的新记录。', 'B1', {when: ({room}) => room === 'workstation'}),
        buttonAction('仍前往卫生间', 2, '专注时段离席留档', '本工位的离席读数与卫生间门磁时点相符。', 'A4', {
          when: ({room}) => room === 'workstation', eventKey: focusKey('washroom'),
          after: (_, receipt) => { if (['signed', 'waived'].includes(receipt.result)) go('rooms/washroom.html'); }
        }),
        buttonAction('仍前往茶水间', 2, '专注时段离席留档', '本工位的离席读数与茶水间门磁时点相符。', 'A4', {
          when: ({room}) => room === 'workstation', eventKey: focusKey('pantry'),
          after: (_, receipt) => { if (['signed', 'waived'].includes(receipt.result)) go('rooms/pantry.html'); }
        }),
        buttonAction('跨过门内的管道阴影', 3, '管道阴影过门', '门磁未打开，影子越过了门槛。你的出入记录同时写入两次。', 'E3', {
          when: ({room}) => room === 'pantry' || room === 'washroom'
        }),
        buttonAction('沿门外的亮线退回', 1, '已退出管道巡检区', '管道阴影停在门线里侧。', 'E3', {
          when: ({room}) => room === 'pantry' || room === 'washroom'
        })
      ]
    },
    {
      id: 'G08', title: '门槛处的判定', object: ({room}) => room === 'lift' ? '客梯门槛' : '卫生间外门',
      when: ({room, message, liftCase}) => Boolean(message || liftCase || room === 'lift'),
      actions: [
        buttonAction('越过卫生间外门，再处理消息', 1, '优先只到门槛', '场所判定在外门处结束。红色感叹号仍沿用原来的收件时间。', 'B1'),
        buttonAction('在亮层开门时主动退梯', 1, '优先只到门槛', '暗层关门前保留超载报警。亮层退梯回执另存了进出计数。', 'B1')
      ]
    },
    {
      id: 'G09', title: '当班消息与内网连接', object: '工作台内网客户端',
      actions: [
        buttonAction('提交确认', 1, '只收到三个字', '收件联止于第三个字。发送回执已写入原工单。', 'B1', messageAction('received')),
        buttonAction('提交确认', 2, '异常回复进入审计', ({reply}) => reply ? `原回复「${reply}」已录入审计栏。确认回执没有签发。` : '提交的消息为空，确认回执没有签发。', 'A4', messageAction('invalid')),
        buttonAction('查阅超时记录', 2, '第三分钟留下空白', '审计日志已锁定输入框。超时记录保留收件与关闭时点。', 'B2', messageAction('expired')),
        buttonAction('工作时主动断开内网', 2, '当班连接中断', '工作时段检测到本工位主动停止内网心跳。', 'A4', {when: ctx => ctx.connectivity && work(ctx), eventKey: eventOnDay('G09:offline')}),
        buttonAction('核对发件人并关闭消息', 1, '域外发件已隔离', '域名与内网发件清单不符。消息未建立确认工单。', 'B1', {when: ({outsider}) => outsider}),
        buttonAction('把工号回复给域外发件人', 2, '外部消息异常回应', '此信没有有效确认单号。已将实际回复写入合规留档。', 'A4', {when: ({outsider}) => outsider, key: 'outsider'}),
        buttonAction('保留内网连接', 1, '内网在线', '工作台心跳继续写入当班表。', 'B1', {when: ctx => ctx.connectivity && work(ctx)}),
        buttonAction('在隔间内提交确认', 2, '隔间违规应答', '隔间内的回复已写入场所日志。内网确认时限仍继续计算。', 'A4', {when: ({room, message}) => room === 'washroom' && Boolean(message), key: 'inside'})
      ]
    },
    {
      id: 'G10', title: '离席自检', object: '工作台锁屏与电源指示灯', when: departure,
      prompt: '离席回执等待写入屏幕状态、桌面和机箱电源读数。',
      actions: [
        buttonAction('提交离席自检回执', 1, '主机仍在值守', '桌面已经清空，屏幕锁定。机箱的状态灯继续亮着。', 'B1', {when: ({allChecked}) => allChecked}),
        buttonAction('提交离席自检回执', 2, '离席未完成自检', ({allChecked, missing}) => allChecked ? '' : `离席回执缺项：${missing}。监控保存了本人离位时的状态。`, 'A4', {when: ({allChecked}) => allChecked === false}),
        buttonAction('调阅离席前后的监控', 1, '废纸晚于离席', '离席截帧的桌面上没有废纸。随后一只手伸向了电脑背面的线槽。', 'B1', {change: {flag: 'deskAfterDeparture'}})
      ]
    },
    {
      id: 'G11', title: '未标注停靠', object: '客梯轿厢门线', when: ({room}) => room === 'lift',
      prompt: '楼层牌没有编号。轿厢门外有人打招呼，最近一个亮层键仍亮着。',
      actions: [
        buttonAction('留在轿厢，避开应答并按最近亮层', 1, '鞋尖停在线内', '鞋尖始终停在亮面门线以内。楼层键已经接收指令。', 'E2'),
        buttonAction('跨出轿厢，走进未标注层', 3, '未标注层跨入', '门已合上，召梯面板没有登记这一层。', 'E2'),
        buttonAction('应答暗处的招呼', 3, '暗层获得应答', '轿厢还没离开。门外的人用相同音调再说了一遍你的话。', 'D4')
      ]
    },
    {
      id: 'G12', title: '保洁流转', object: '工作台线槽旁',
      prompt: ({state}) => state?.flags['salon-hair-anchor']
        ? '线槽盖边有一截短发，断面和理发室留存的断面相符。旁边还压着一件找不到领用标签的物品。'
        : '线槽盖边压着几根发丝和一件无领用标签的物品。',
      actions: [
        buttonAction('绕开物品并提交保洁工单', 1, '物件无主，工单有主', ({state}) => state?.flags['salon-hair-anchor']
          ? '从旁边拍下发丝断面和物件位置，原始照片已随保洁单转交。'
          : '保洁只收录了物件位置与发现时点。', 'B1', {
          eventKey: ({state}) => state?.flags['salon-hair-anchor'] ? 'WS-04:hair-evidence' : 'G12:cleaning',
          change: {flag: 'deskCleaningOrder'}
        }),
        buttonAction('徒手翻动无主物', 3, '无主物经手', '指尖离开物品时，残留痕迹还拉在两个接触点之间。', 'E1', {
          change: {pollution: 'tracking', source: '灵境工位·无主遗留物'}
        }),
        buttonAction('徒手掸掉陌生碎屑', 3, '无主遗物污染', '碎屑落下时，袖口多了一道擦不掉的痕迹。', 'E1', {change: {pollution: 'tracking'}, key: 'debris'})
      ]
    },
    {
      id: 'G13', title: '工服更换', object: '袖口与库房领用凭条',
      prompt: ({date}) => {
        const current = stain();
        if (!current) return '袖口有一块深色潮痕。擦拭之后，边缘仍留在原处。';
        return `更衣凭条读取到原登记时点。柜台接收截止 ${CMClock.timeLabel(new Date(current.deadline))}。${date.getTime() >= current.deadline ? '截止已过。' : ''}`;
      },
      actions: [
        buttonAction('确认袖口污损', 1, '工服先于本人到库', '袖口的擦拭前后读数一致。着装异常已登记。', 'A4', {
          when: () => !stain(), eventKey: ({date}) => `G13:stain:${date.getTime()}`,
          change: {pollution: 'stain', source: '办公层袖口'}
        }),
        buttonAction('前往本层库房', 1, '更衣凭条已带往库房', '库房将读取原污损时点。', 'B2', {
          when: () => Boolean(stain()), change: false,
          after: () => go(uniformRoute())
        }),
        buttonAction('穿污损工服回到工位', 2, '污损工服返岗留档', '在工位复核时，原工服的污损记录仍未结清。', 'A4', {
          when: () => Boolean(stain()), eventKey: () => `${stain()?.eventKey}:return`
        }),
        buttonAction('登记总时限已用尽', 2, '更衣超时留档', ({date}) => `发现时间 ${CMClock.timeLabel(new Date(stain()?.at || date))}。换衣截止前未收到结清回执。`, 'A4', {
          when: ({date}) => Boolean(stain() && stain().deadline <= date.getTime()),
          eventKey: () => `G13:expiry:${stain()?.eventKey}`
        })
      ]
    },
    {
      id: 'G14', title: '员工举报与取证联', object: '员工服务台合规工单',
      prompt: ({evidence}) => evidence ? `附件指向 ${evidence.camera}，原始时码 ${evidence.time}。请选择如何提交。` : '提交页接收原始证据及可定位的监控点位。当前附件栏还是空白。',
      actions: [
        buttonAction('按点位和精确时码提交原始证据', 1, '有效证据链核实', ({evidence}) => {
          if (evidence.issued) return '本证据已结案。点位、时码与原回执一致。';
          return evidence.holdsWaiver ? '原始证据已核验。工龄与晋升加分已登记，账户保有当前可用的豁免权。' : '原始证据已核验。工龄与晋升加分已登记，官方违规豁免权到账一次。';
        }, 'A4', {
          when: ({evidence}) => Boolean(evidence),
          eventKey: ({evidence}) => `G14:${evidence.camera}:${evidence.time}`,
          change: {waiver: 1, flags: {reportSeniorityAwarded: true, reportPromotionCredit: true}}
        }),
        buttonAction('仅凭猫的反应提交举报', 2, '无效举报反向留档', '猫的反应只登记为线索。签收章盖在本次举报人栏。', 'A4', {key: 'cat'}),
        buttonAction('仅凭拾获的工牌提交举报', 2, '无效举报反向留档', '工牌可以提示调查对象。当前材料未证明举报事项。', 'A4', {key: 'badge'}),
        buttonAction('缺少附件仍然提交', 2, '无效举报反向留档', '无法根据当前附件复核事件。缺证提交已记档。', 'A4', {key: 'empty'}),
        buttonAction('保存草稿，先核对原件', 1, '证据草稿已保全', '草稿留在本地。举报登记尚未送审。', 'B1')
      ]
    },
    {
      id: 'G15', title: '组织通讯录', object: '员工服务台请示与派差工单',
      prompt: '当前账号显示 P0。请示单的默认收件人是直属导师，另有一张有编号的派差流转单。',
      actions: [
        buttonAction('向直属导师提交请示', 1, '直属链已接收', '请示已送达直属导师，工单编号未改变。', 'B1'),
        buttonAction('跳过直属链直接向总监发起联系', 2, '越级请示留档', '通讯单未附有效流转依据，发起人部门已转合规审核。', 'A4'),
        buttonAction('查询未授权的高职级业务目录', 2, '越权业务探询', '目录读取申请与本人工号的业务授权无法匹配。', 'A4'),
        buttonAction('查看已签发的正式派差工单', 1, '派差工单原件已保全', '直属导师与外派接收方签字齐全，派差工单附有原始日期和工作位置。', 'B1', {
          change: {flag: 'dutyWorkOrder'}
        }),
        buttonAction('按高管主动询问的原工单回复', 1, '原路应答', '回复跟随已有询问编号归档。', 'B1')
      ]
    },
    {
      id: 'G17', title: '资料出站', object: '员工自助资料流转单',
      prompt: '纸面有一份个人离职回执和一页受限附件。收件地址栏已切换到楼外邮箱。',
      actions: [
        buttonAction('仅分拣可交付的个人回执', 1, '资料分类已复核', '个人回执单独归档。受限附件留在内部工单。', 'B1'),
        buttonAction('用私人网络外发内部附件', 2, '非授权外发拦截', '传输路径折回内部审查，发件工号已写进违规签收栏。', 'A4'),
        buttonAction('向楼外收件人抄送内部守则', 2, '非授权外发拦截', '受限正文在外部传输前已被收回。违规回执随原单签发。', 'A4', {key: 'rules'}),
        buttonAction('转述未公开业务与客户资料', 2, '非授权外发拦截', '客户资料匹配到内部保密标签，外发联已转为合规签收。', 'A4', {key: 'clients'})
      ]
    },
    {
      id: 'G18', title: '办公空间通告', object: '内网全员信与备用工位',
      when: ({shift}) => shift?.work && shift.between(642, 1080),
      prompt: ({date}) => `发信 10:42　｜　生效 11:42。当前考勤时刻 ${CMClock.timeLabel(date)}。备用工位通行表已更新。`,
      actions: [
        buttonAction('核对发信联与生效联', 1, '从四十二分生效', ({date}) => mailEffective(date) ? '新规则已经生效。发信前后的使用记录仍保留。' : '新规则仍待生效，当前预订按发信前版本核对。', 'B1'),
        buttonAction('使用尚未上锁的 P0 备用工位', 1, '原预订允许入席', '本次入席早于生效线，仍按原版本入账。', 'B1', {when: ({date, seat}) => seat && !mailEffective(date)}),
        buttonAction('使用尚未上锁的 P0 备用工位', 2, '备用工位通告已生效', '入席时间超过生效线。本次工位没有取得预约授权。', 'A4', {when: ({date, seat}) => seat && mailEffective(date), eventKey: eventOnDay('G18:spare')}),
        buttonAction('保留原工位，提交预约', 1, '备用工位预约已提交', '预约已送达空间与研发支持部，当前位置保留。', 'B1')
      ]
    },
    {
      id: 'G19', title: '楼内黑猫', object: '大厅东翼通道',
      prompt: () => cat().sign,
      actions: [
        buttonAction('退半步，看看黑猫的反应', 1, '黑猫克劳德三态预警', () => cat().detail, 'E2', {
          after: () => {
            if (cat().kind !== 'brush') return;
            const date = now();
            if (flag('catInterviewDue') > date.getTime()) return;
            const key = `G19:calendar:${day(date)}`;
            date.setDate(date.getDate() + 3);
            state.apply(key, {flags: {catInterviewDue: date.getTime()}, title: '克劳德目击随附日程预留'});
          }
        }),
        buttonAction('追过去拍打黑猫附近的挡板', 1, '克劳德退开了', '黑猫停顿了一下，从另一侧离开。', 'E2', {
          change: {flag: 'catStartled'}
        }),
        buttonAction('前往六楼冲洗', 1, '清洗路线已标记', '运动中心的淋浴与手环仍按其现场读数结算。', 'D3', {
          when: () => Boolean(state.read().pollution.tracking), change: false,
          after: () => go('rooms/gym.html')
        })
      ]
    },
    {
      id: 'G20', title: '白色身影', object: '楼道下行平台', when: ({night}) => night,
      prompt: '门缝有一团白色轮廓。走廊灯照不到它所在的那块地砖。',
      actions: [
        buttonAction('原路绕行并上报目击位置', 1, '白猫目击与绕行上报', '白色轮廓留在下行入口。保安已经收到位置与本人撤离路线。', 'E3'),
        buttonAction('跟随白猫下楼', 3, '白影贴身', '你停下时，脚边的影子仍在向下一阶走。', 'E3'),
        buttonAction('把食物递到门缝边', 3, '白影贴身', '食物留在原地，白色的影子已经落到脚边。', 'E3', {key: 'feed'}),
        buttonAction('留在原地继续看', 3, '白影贴身', '门内的轮廓平移越过门线，贴在你的脚边。', 'E3', {key: 'stay'})
      ]
    },
    {
      id: 'G27', title: '2021 工程归档补页', object: '20F 图书馆楼体工程图集',
      prompt: '同一日期并排印在两份报告上。工程底稿的纸张薄到能看见背页图层。',
      actions: [
        buttonAction('将公开年表与工程剖面并排核验', 1, '架构升级完成', '公开页在 2021.05 的升级报告处收尾。工程底稿却把总部剖面画在外墙轮廓后的夹层。补页附有项目交接单，楼外继续接单，楼内客户及在册人员中出现了非人类条目。', 'B4', {
          after: () => mark('corporateHistory')
        })
      ]
    }
  ]);

  function mailEffective(date) {
    return date.getHours() * 60 + date.getMinutes() >= 702;
  }

  function flashEffect({source}) {
    return source === 'corridor' ? 'SP-02' : 'E2';
  }

  function cat() {
    const employeeState = state.read();
    if (employeeState.pollution.tracking) return {
      kind: 'hiss', sign: '克劳德后退半步，朝你身后的方向哈气。',
      detail: '照明边缘留有与本人不同步的踪迹。可以去六楼运动中心处理追踪气息。'
    };
    if (Object.values(employeeState.events).some(event => event.violation && !event.waived)) return {
      kind: 'attack', sign: '克劳德弓起背前肢压低，眼睛一直盯着你。',
      detail: '近期出现了尚未核销的行为记录。克劳德一直守在通道这端。'
    };
    if (employeeState.flags.catStartled) return {
      kind: 'away', sign: '克劳德从挡板底下走过，在另一侧停住了。',
      detail: '它和你保持着距离。通道上暂时平静。'
    };
    return {
      kind: 'brush', sign: '克劳德从立柱旁过来，用侧身蹭了一下你的裤脚。',
      detail: '你的本地日程在第三天出现了一格 HR 预留。预约确认仍由人事发出。'
    };
  }

  function readMessage() {
    const active = flag('companyInbox');
    return active && !active.status ? active : null;
  }

  function ensureMessage(sender = '合规中心') {
    const active = readMessage();
    if (active) return active;
    if (!['合规中心', '直属上级'].includes(sender)) return null;
    const date = now();
    const receivedAt = date.getTime();
    const id = `G09:notice:${day(date)}:${sender}`;
    const message = {id, sender, receivedAt, deadline: receivedAt + 3 * minute};
    if (!state.apply(`${id}:delivered`, {flags: {companyInbox: message}, title: '内网红色感叹号已送达', at: receivedAt})) return null;
    return message;
  }

  function finishMessage(id, status) {
    const active = readMessage();
    if (active?.id !== id || !['received', 'expired', 'invalid'].includes(status)) return false;
    return state.apply(`${id}:closed`, {flags: {companyInbox: {...active, status}}, title: '内网确认单已结算'});
  }

  function messageAction(status) {
    return {
      when: ({message, date}) => Boolean(message && readMessage()?.id === message.id &&
        (status === 'expired') === (date.getTime() >= message.deadline)),
      eventKey: ({message}) => `${message.id}:${status}`,
      after: ({message}, receipt) => {
        if (receipt.result !== 'resolved' && !['signed', 'waived'].includes(receipt.result)) return;
        finishMessage(message.id, status);
      }
    };
  }

  function uniformExpiry(context) {
    return incident.resolve('G13', 3, context);
  }

  function uniformRoute() {
    return `rooms/store.html#${/宿舍|公寓|洗衣/.test(stain()?.source || '') ? 'residence' : 'office'}`;
  }

  function attendance(dates, context) {
    if (!dates?.length) return false;
    const distinct = [...new Set(dates)].sort();
    const key = `G06:attendance:${distinct.join('/')}`;
    if (document.querySelector('.cm-incident-dialog[open]')) return false;
    const result = state.settleLeave(key, distinct, {reversible: true});
    if (!result) return false;
    if (!result.uncovered) return incident.resolve('G06', 5, {...context, eventKey: key, attendance: result});
    return incident.resolve('G06', 4, {...context, attendance: result, eventKey: `${key}:dismissal`, restore: ctx => {
      state.rewind(key);
      return context?.restore?.(ctx);
    }});
  }

  function leaveReceipt(period, approved, context) {
    return incident.resolve('G06', approved ? 0 : 1, {...context, period});
  }

  function flashing(context) {
    return incident.open('G05', context);
  }

  function keyInput(context) {
    return incident.resolve('G03', 0, context);
  }

  function create(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function control(label, action) {
    const button = create('button', label, 'cm-incident-button cm-incident-secondary');
    button.type = 'button';
    button.addEventListener('click', () => action(button));
    return button;
  }

  let sleeping;
  function sleep(context = {}) {
    if (sleeping || !quiet(incident.context()) || CMEmployee.read().kind !== 'employee') return false;
    const started = now();
    const startTick = performance.now();
    const dawn = new Date(started);
    if (dawn.getHours() >= 6) dawn.setDate(dawn.getDate() + 1);
    dawn.setHours(6, 0, 0, 0);
    const dialog = create('dialog', '', 'cm-incident-dialog cm-incident-choice');
    const panel = create('article', '', 'cm-incident-choice-content');
    const title = create('h2', '工位闭目感应', 'cm-incident-title');
    title.id = 'cm-company-sleep-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const status = create('p', '', 'cm-incident-copy');
    status.setAttribute('role', 'status');
    const elapsed = create('output');
    elapsed.setAttribute('aria-label', '已闭目时长');
    const action = control('结束闭目', choose);
    const owner = state.scope('state');
    let phase;
    let interval;
    const signs = {
      early: '桌沿指示灯只剩一条细线。身后的脚步还没有停。',
      guarded: '一束光扫过眼罩边缘。身后有人说，天亮了。顶灯回路仍无电。',
      dawn: '主照明回路已经上线，桌沿和顶灯投下了两个稳定的光斑。'
    };
    const choices = {early: '结束闭目', guarded: '睁眼查看光源', dawn: '主照明稳定后睁眼'};
    const companyAction = {early: 0, guarded: 1, dawn: 2};
    const workshopAction = {early: 0, guarded: 2, dawn: 1};
    function tick() {
      if (owner !== state.scope('state')) return close();
      const seconds = Math.floor((performance.now() - startTick) / 1000);
      const next = seconds < 180 ? 'early' : now() >= dawn ? 'dawn' : 'guarded';
      elapsed.value = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      if (phase !== next) {
        phase = next;
        status.textContent = signs[phase];
        action.textContent = choices[phase];
      }
    }
    function close() {
      clearInterval(interval);
      window.removeEventListener('storage', tick);
      document.removeEventListener('cmidentitychange', tick);
      sleeping = undefined;
      if (dialog.open) dialog.close();
      dialog.remove();
    }
    function choose(trigger) {
      tick();
      if (!dialog.open) return;
      const guarded = phase === 'guarded';
      const key = `G04:sleep:${started.getTime()}:${phase}`;
      const options = {...context, phase, sleepSession: {started, dawn}, eventKey: key};
      if (guarded) options.trigger = trigger;
      else close();
      const linked = incident.nodes.has('WS-03');
      incident.resolve(linked ? 'WS-03' : 'G04', (linked ? workshopAction : companyAction)[phase], options);
    }
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (phase === 'early' || phase === 'dawn') choose(action);
    });
    const actions = create('div', '', 'cm-incident-buttons');
    actions.append(action);
    panel.append(title, status, elapsed, actions);
    dialog.append(panel);
    document.body.append(dialog);
    sleeping = dialog;
    tick();
    dialog.showModal();
    interval = setInterval(tick, 250);
    window.addEventListener('storage', tick);
    document.addEventListener('cmidentitychange', tick);
    return true;
  }

  window.CMCompany = {attendance, flashing, go, keyInput, leaveReceipt, sleep, uniformExpiry, uniformRoute,
    message: {read: readMessage, ensure: ensureMessage, finish: finishMessage}};

  function box(id, title) {
    const host = create('section', '', 'cm-company-tool');
    host.id = id;
    host.append(create('h3', title));
    host.style.cssText = 'padding:.8rem 0;border-top:1px solid currentColor;margin-top:.7rem;';
    return host;
  }

  function addControls(host, ...controls) {
    const items = create('div', '', 'cm-incident-buttons');
    items.append(...controls);
    host.append(items);
    return items;
  }

  function from(trigger, options = {}) {
    return {trigger, anchor: trigger.closest('.cm-company-tool') || trigger, ...options};
  }

  function attach(parent, host) {
    parent.append(host);
    return host;
  }

  function launch(label, id, index, extra) {
    return control(label, trigger => {
      const context = from(trigger, extra?.());
      if (typeof index === 'number') incident.resolve(id, index, context);
      else if (typeof index === 'function') incident.resolve(id, index(context), context);
      else incident.open(id, context);
    });
  }

  const cameraProofs = [
    ['87-C', '23:47:00', () => flag('corridor87Evidence')],
    ['1F-A02', '23:46:58', () => flag('badgeSwapFootage')]
  ];

  function evidence(camera, time) {
    const current = state.read();
    return {camera, time, holdsWaiver: current.waiver > 0,
      issued: Boolean(current.events[`G14:${camera}:${time}`])};
  }

  function renderStaff() {
    const parent = document.querySelector('#staffRecords .ticket-queue');
    if (!parent) return;
    const proof = document.querySelector('#company-report-controls') || attach(parent, createReports());
    for (const [camera, , available] of cameraProofs) {
      proof.querySelector(`[data-camera="${camera}"]`).hidden = !available();
    }
    const approved = proof.querySelector('#company-duty-approval');
    approved.hidden = !flag('dutyWorkOrder');
  }

  function createReports() {
    const host = box('company-report-controls', '行政合规工单');
    const cameras = cameraProofs.map(([camera, time]) => {
      const button = launch(`附上 ${camera} ${time} 原件`, 'G14', undefined, () => ({evidence: evidence(camera, time)}));
      button.dataset.camera = camera;
      button.hidden = true;
      return button;
    });
    addControls(host, launch('新建举报', 'G14'), ...cameras, launch('部门请示与派差', 'G15'), launch('办理资料出站', 'G17'));
    const approval = launch('核对派差审批原件', 'G06', 6);
    approval.id = 'company-duty-approval';
    const duty = box('leaveRequest', '派差考勤');
    addControls(duty, approval, launch('提交派差考勤申诉', 'G06',
      () => flag('dutyWorkOrder') && flag('dutyApprovalRecord') ? 2 : 3));
    host.append(duty);
    return host;
  }

  function inboxClient(parent) {
    const host = box('company-inbox', '工作台内网客户端');
    const status = create('p');
    status.setAttribute('role', 'status');
    const countdown = create('output');
    countdown.setAttribute('role', 'timer');
    const form = create('form');
    const label = create('label', '回复内容 ');
    const input = create('input');
    input.name = 'reply';
    input.maxLength = 25;
    input.autocomplete = 'off';
    label.append(input);
    const submit = create('button', '发送', 'cm-incident-button');
    submit.type = 'submit';
    form.append(label, document.createTextNode(' '), submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const message = readMessage();
      if (!message) return;
      const reply = input.value;
      incident.resolve('G09', now().getTime() >= message.deadline ? 2 : reply === '已收到' ? 0 : 1,
        from(submit, {message, reply}));
    });
    host.append(status, countdown, form);
    const receive = control('查看红色感叹号', () => {
      if (!work(incident.context())) return;
      const stored = flag('companyInbox');
      ensureMessage(stored?.sender === '合规中心' ? '直属上级' : '合规中心');
      paint();
      if (!form.hidden && !input.disabled) input.focus();
    });
    const expired = control('查阅关闭的确认栏', trigger => {
      const message = readMessage();
      if (message?.deadline <= now().getTime()) incident.resolve('G09', 2, from(trigger, {message}));
    });
    const outside = control('检查域外抄送', trigger => incident.open('G09', from(trigger, {outsider: true})));
    const connectivity = launch('内网连接设置', 'G09', undefined, () => ({connectivity: true}));
    addControls(host, receive, expired, outside, connectivity);
    function paint() {
      const message = readMessage();
      const date = now();
      const onShift = CMClock.shift(date).work;
      host.hidden = !onShift && !message;
      receive.hidden = Boolean(message) || !onShift;
      const nextSender = flag('companyInbox')?.sender === '合规中心' ? '直属上级' : '合规中心';
      if (state.read().events[`G09:notice:${day(date)}:${nextSender}:delivered`]) receive.hidden = true;
      outside.hidden = !onShift;
      connectivity.hidden = !onShift;
      form.hidden = !message;
      countdown.hidden = !message;
      const remaining = message ? Math.max(0, Math.ceil((message.deadline - date.getTime()) / 1000)) : 0;
      input.disabled = !remaining;
      submit.disabled = !remaining;
      expired.hidden = !message || remaining > 0;
      status.textContent = message ? `！ ${message.sender} · 内网签发 ${CMClock.timeLabel(new Date(message.receivedAt))}` : '当前没有待确认的内网消息。';
      countdown.value = remaining ? `剩余 ${remaining} 秒` : '确认栏已关闭';
    }
    host.paint = paint;
    attach(parent, host);
    paint();
    return host;
  }

  function mountDesk() {
    const desk = document.querySelector('.desk-station');
    if (!desk) return;
    const input = desk.querySelector('.desk-input');
    const inspector = desk.querySelector('.desk-inspector');
    const release = desk.querySelector('.desk-release');
    if (!input || !inspector || !release) return;
    if (!input.querySelector('#company-key-source')) {
      const source = launch('比对对面拾音', 'G03');
      source.id = 'company-key-source';
      input.append(source);
    }
    if (!release.querySelector('#company-release')) {
      const source = launch('调阅离席前后监控', 'G10', 2);
      source.id = 'company-release';
      release.append(source);
    }
    let host = inspector.querySelector('#company-desk-objects');
    if (!host) {
      host = box('company-desk-objects', '工作台与离位通道');
      const spoken = launch('隔板后有人搭话', 'G02', undefined, () => ({source: 'spoken'}));
      const paper = launch('查看隔板下的纸条', 'G02', undefined, () => ({source: 'paper'}));
      const mail = launch('查看备用工位通告', 'G18');
      const spare = launch('使用备用工位', 'G18', () => mailEffective(now()) ? 2 : 1, () => ({seat: true}));
      const focus = launch('查看工位巡检联', 'G07', 0);
      const normalRoutes = ['washroom', 'pantry'].map((path, index) => {
        const link = create('a', index ? '茶水间 ↗' : '卫生间 ↗', 'cm-incident-button cm-incident-secondary');
        link.href = new URL(`rooms/${path}.html`, root).href;
        return link;
      });
      const cuff = launch('查看袖口及领用凭条', 'G13');
      const light = launch('查看跳动的主照明回路', 'G05');
      addControls(host, spoken, paper, mail, spare, focus, ...normalRoutes, cuff, light);
      host.paint = context => {
        spoken.hidden = paper.hidden = light.hidden = !quiet(context);
        input.querySelector('#company-key-source').hidden = !quiet(context);
        focus.hidden = !focused(context);
        normalRoutes.forEach(link => { link.hidden = focused(context); });
        mail.hidden = spare.hidden = !incident.nodes.get('G18').when(context);
      };
      attach(inspector, host);
    }
    host.paint(incident.context());
    const inbox = inspector.querySelector('#company-inbox') || inboxClient(inspector);
    inbox.paint();
  }

  const stairSightings = new Map();
  function whiteShadow({night}) {
    if (!night) return false;
    const owner = state.scope('state');
    if (!stairSightings.has(owner)) {
      stairSightings.set(owner, Math.random() < state.encounterChance(.18));
    }
    return stairSightings.get(owner);
  }

  const objects = [
    ['lobby', '.lb-manual', '工牌刷卡核验', 'G01'],
    ['lobby', '.lb-manual', '查看通道旁的黑猫', 'G19'],
    ['stairs', '.st-register', '查看下行门缝的白影', 'G20', whiteShadow],
    ['library', '.lib-catalog', '核对工程图集夹页', 'G27', () => CM.read().marks.includes('leaf')],
    ['dorm', '.res-ledger', '查看跳动的走廊照明', 'G05'],
    ['stairs', '.st-register', '查看跳动的楼层照明', 'G05'],
    ['washroom', '.wr-inspector', '查看门口的管道阴影', 'G07'],
    ['pantry', '.tea-door', '查看门口的管道阴影', 'G07']
  ];
  for (const [room, anchor, label, id, when] of objects) {
    CMScene.object({room, anchor, label, nodes: [id], when});
  }

  function refresh() {
    if (CMEmployee.read().kind !== 'employee') {
      document.querySelectorAll('.cm-company-tool').forEach(host => host.remove());
      document.querySelector('#company-key-source')?.remove();
      document.querySelector('#company-release')?.remove();
      return;
    }
    if (document.body.dataset.center === 'staff') renderStaff();
    if (document.body.dataset.room === 'workstation') mountDesk();
  }

  document.addEventListener('cmshift', () => queueMicrotask(refresh));
  document.addEventListener('cmclockchange', refresh);
  document.addEventListener('cmidentitychange', refresh);
  document.addEventListener('cmcasestatechange', refresh);
  document.addEventListener('cmstationmark', refresh);
  window.addEventListener('pageshow', refresh);
  if (document.body.dataset.room === 'workstation') {
    window.setInterval(() => document.querySelector('#company-inbox')?.paint(), 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, {once: true});
  else refresh();
})();

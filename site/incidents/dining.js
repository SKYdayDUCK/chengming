(() => {
  'use strict';

  const reward = { points: 1, waiver: 1 };
  const stage = target => ctx => ctx.stage === target && (!ctx.available || ctx.available());
  const branch = name => ctx => ctx.eventKey + '/' + name;
  const cases = [
    {
      id: 'CA-01', title: '核验餐区工牌', object: '餐区门禁',
      prompt: ctx => ctx.high
        ? '闸机显示 P8 或随行报备。送餐车正推开侧门，闸机没有放行你的工牌。'
        : '闸机显示 P6 及以上。送餐车正推开侧门，闸机没有放行你的工牌。',
      when: ctx => stage('access')(ctx) || stage('bonus')(ctx) || stage('badge')(ctx),
      actions: [
        { label: '退回普通餐区', level: 1, title: '权限校验', text: '闸机退回工牌。B1、1F、2F 可按当前供餐排班使用。', fx: 'B1', when: stage('access'), eventKey: branch('return') },
        {
          label: '跟随送餐车跨进餐区', level: 2, title: '高区越权',
          text: '侧门在推车后合拢。门磁记录了未刷卡的第二次越线，送餐凭条上只有一人的签收栏。',
          fx: 'A4', variant: 'canteen-access', when: stage('access'), eventKey: branch('cross'), after: ctx => ctx.enter()
        },
        {
          label: '请报备人到场，核验随行名单后刷本人卡', level: 1, title: '随行报备已核验',
          text: '带入人签字确认，你刷本人卡通过右侧闸机。随行权限在本餐次收档时失效。',
          fx: 'B1', when: ctx => stage('access')(ctx) && ctx.high, eventKey: branch('escort'), after: ctx => ctx.enter()
        },
        {
          label: '核对加餐票', level: 1, title: '食堂加餐',
          text: ctx => ctx.bonus.text, fx: 'B1', when: ctx => ctx.stage === 'bonus',
          change: ctx => ctx.bonus.change
        },
        {
          label: '刷本人有效工牌', level: 1, title: '工牌核验通过',
          text: ctx => '工牌职级符合 ' + ctx.floorLabel + ' 餐区准入，闸机已放行。',
          fx: 'B1', when: stage('badge')
        }
      ]
    },
    {
      id: 'CA-02', title: '取餐窗口', object: '档口推盘沿',
      prompt: '打餐员一勺没抖，汤汁漫过盘沿。你已经把视线移到秤屏，他仍第三次问你要不要同桌吃饭。',
      when: stage('counter'),
      actions: [
        {
          label: '弃盘离场并上报', level: 1, title: '丢盘上报',
          text: '值班员在餐区门外接收餐盘、窗口号和出餐时间，结清本次交接。',
          fx: 'A4', variant: 'received', eventKey: branch('report'), change: reward, after: ctx => ctx.leave()
        },
        {
          label: '接过餐盘，尝一口满溢的餐食', level: 3, title: '异常满溢餐食食用',
          text: '第一口还未咽下，盘沿的汤已退回舀勺。对方用一样的声调报出你此刻所在的桌号。',
          fx: 'E1', eventKey: branch('ate'), change: { pollution: 'tracking', source: '员工食堂 · 满溢餐食窗口' }
        }
      ]
    },
    {
      id: 'CA-03', title: '靠窗餐桌', object: '就餐区相邻餐桌',
      prompt: '靠窗食客把制服反穿，每次抬筷都夹向没有盘子的那面。你和那张桌之间还空着三桌。',
      when: stage('seats'),
      actions: [
        { label: '沿外侧通道，隔三张桌落座', level: 1, title: '三桌之隔', text: '你从第三张空桌外侧经过，将餐盘放在靠出口的桌上。', fx: 'D2', variant: 'dining-clear', eventKey: branch('distance') },
        { label: '留在原处盯住那个食客', level: 3, title: '同桌回看', text: '筷尖停在半空。食客的脸转向你，你面前未使用的那双筷子也同时转了过来。', fx: 'C4', variant: 'dining-stare', eventKey: branch('stare') },
        { label: '端餐盘走近，只隔一桌停下', level: 3, title: '距离不足', text: '第二张桌推不到底，第一张桌背后的椅子自动拉开。那块桌牌上只有你的工号。', fx: 'D2', variant: 'dining-distance', eventKey: branch('approach') }
      ]
    },
    {
      id: 'CA-04', title: '异常餐食检查', object: '已查验餐盘',
      when: stage('inspection'),
      actions: [
        { label: '停止食用，离场提交上报', level: 3, breach: false, title: '交接联', text: '值班台整盘接收。异常餐食已登记，合规加分 1 分，官方违规豁免权 1 次。', fx: 'A4', variant: 'received', change: reward },
        { label: '餐盘仍有异常，确认取餐', level: 3, title: '第二份签收', text: '称重票末字洇墨，秤面多出一份签收手影。', fx: 'E1' },
        { label: '丢弃所选份次', level: 1, title: '份次已丢弃', text: '本份餐食已移出餐盘，称重台按余下份数更新。', fx: 'D1', variant: 'scale' }
      ]
    },
    {
      id: 'CA-05', title: '自取水果', object: '自取水果筐',
      prompt: '最外侧的苹果表皮已经裂开，裂口附近有两个细孔，一滴透明液体沿着果蒂往下滑。',
      when: stage('fruit'),
      actions: [
        { label: '松手退开，通知值班人员封存', level: 1, title: '封存异常水果', text: '值班员将这枚苹果和同一批号的水果一起装入封存袋。', fx: 'A4', variant: 'received', eventKey: branch('seal') },
        { label: '从筐里拿起渗液苹果', level: 3, title: '拿取渗液水果', text: '液滴渗进手套内侧。回收筐里剩下的苹果，每枚都多了两个同样的孔。', fx: 'E1', eventKey: branch('take') },
        {
          label: '检查旁人滑进餐盘的苹果', level: 1, title: '外来餐食待检',
          text: '那人已从外侧通道走远。餐盘边缘又多出一份，检查后可在称重台处置。',
          fx: 'D1', variant: 'scale', eventKey: branch('inspect'), when: ctx => ctx.canReceiveFruit, after: ctx => ctx.receiveFruit()
        }
      ]
    },
    {
      id: 'CA-06', title: '核对夜宵餐牌', object: 'B1 夜宵取餐台',
      actions: [
        {
          label: '餐牌菜品不符，放弃取餐并离场', level: 1, title: '空盘离场',
          text: '本轮餐牌没有清汤细面和白粥。空盘已退回，未扣餐费。',
          fx: 'A4', variant: 'empty-tray', when: ctx => ctx.stage === 'selection' && ctx.noPermittedDish
        },
        {
          label: '确认餐牌外菜品', level: 3, title: '不存在的窗口',
          text: ctx => '窗口号空白。卷闸后念了一遍「' + ctx.dish + '」。',
          fx: 'SP-03', fxText: ctx => ctx.dish, when: stage('inspection')
        },
        {
          label: '登记餐盘', level: 1, title: '取餐已登记',
          text: '称重台按实际份次出票，餐食已登记至本人卡号。', fx: 'D1', when: stage('inspection')
        }
      ]
    },
    {
      id: 'CA-07', title: '核对收档存联', object: 'B1 打印机留存槽',
      prompt: '封存夹压着 00:15 的收档单。扫描留存槽可查看同一窗口当晚的两张出餐联。',
      when: stage('archive'),
      actions: [
        {
          label: '按打印时刻对齐两张票', level: 1, title: '收档后的两联',
          text: '两张出餐联均印于 00:18，晚于那扇卷帘落下三分钟。两联工号栏均空白。',
          fx: 'A3', variant: 'dining-pair'
        }
      ]
    },
    {
      id: 'CA-08', title: '正餐清场', object: '餐区门磁与结束铃',
      when: stage('closing'),
      actions: [
        {
          label: '把餐盘送去回收并离场', level: 1, title: '按时离席',
          text: '门磁记录了离场时刻，桌位已销号。', fx: 'D1', when: ctx => !ctx.overdue
        },
        {
          label: '核对滞留桌号', level: 2, title: '铃响后仍在席',
          text: '清场灯熄至最后一排。结束铃已响满十分钟，回收台仍在等待这一桌的餐盘。',
          fx: 'A4', variant: 'canteen-late', when: ctx => ctx.overdue
        }
      ]
    },
    {
      id: 'CA-09', title: '空台复称', object: '三号智能称重台',
      when: stage('scale'),
      actions: [
        {
          label: '空台复称并转人工', level: 1, title: '转人工核销',
          text: '台面已清空，再次执行归零后读数回到 8 g。当前餐盘走人工核销。',
          fx: 'D1', variant: 'scale'
        }
      ]
    }
  ];

  window.CMIncident.register(cases);
})();

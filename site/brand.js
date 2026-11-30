(() => {
  'use strict';
  const { key: employeeKey, read: readIdentity } = window.CMEmployee;
  const root = document.documentElement;
  root.dataset.identity = readIdentity().kind;
  const covers = {
    visitor: [
      ['center-day.webp', "上海澄明中心 / 总部外立面", "晴朗天气下的上海澄明中心银灰色幕墙外立面"],
      ['office.jpg', "研发办公层 / 开放工区", "采光均匀且排列规整的开放办公工位"],
      ['optics.webp', "光学实验室 / 桌面传感核心", "精密透明光学玻璃构成的传感核心组件"]
    ],
    day: [
      ['center-day.webp', "物业日间留档 / 主楼外立面", "日班巡检拍摄的总部大厦玻璃幕墙"],
      ['desk-day.webp', "名下设备 / A-17 工位", "行政资产组留存的工位交付实景"],
      ['meeting.webp', "日程同步 / 西翼会议室", "已关联个人日历的西翼标准会议空间"]
    ],
    night: [
      ['center-after.webp', "上海澄明中心 / 晚班时间外立面回传", "夜间仅剩局部高区楼层常亮的总部塔楼"],
      ['desk-late.webp', "实时工位复核 / A-17", "熄灯办公区的磨砂玻璃门外站立着一名佩戴工牌的人员"],
      ['building-night.jpg', "夜间巡检 / 异常亮灯楼层", "深夜未进入休眠模式的办公楼层窗户"]
    ]
  };
  const products = [
    {
      code: "CHENGMING OS / 8.7", instrument: "电子门牌状态", room: "meeting", link: "查看会议室详情",
      visitor: {
        title: "会议室预约与门牌状态同步",
        desc: "通过桌面日程提交西翼会议室预约，门外电子牌、参会人权限与室内投影电源将同步完成状态更新。",
        caption: "西翼 · 标准会议空间",
        image: "",
        initial: ["空闲", "演示时段 10:00-10:45，支持一键模拟预约与释放。", "模拟预约"],
        active: ["已预约", "门外电子牌与个人日历已同步，空间将保留至 10:45。", "释放模拟预约"]
      },
      day: {
        title: "西翼会议室预约已同步至您名下。",
        desc: "行政转发来一份门牌状态异常回执。请尝试点击结束预约，观察后台签收栏变化。",
        caption: "个人日程 · 西翼会议室",
        image: "meeting.webp",
        initial: ["占用中", "预约人：{姓名}。门外释放操作尚未完成。", "结束并释放"],
        active: ["已提交释放", "指令已下发至西翼门牌，正在等待室内确认。", "刷新门牌状态"],
        echo: ["重复签收冲突", "释放请求未通过，后台记录到两处来自{姓名}的并发占用确认。"]
      },
      night: {
        title: "夜间会议室异常延续。",
        desc: "系统日志显示昨晚有一场单人会议未正常散会，门外无刷卡记录，续时指令发自室内控制屏。",
        caption: "西翼 · 室内日志复核",
        image: "door-night.webp",
        initial: ["进行中", "会议发起人：{姓名}。封闭滞留时长已超过常规阈值。", "强制结束会议"],
        active: ["已下发结束", "室内全向麦与投屏电源已远程断开。", "重新校验"],
        echo: ["会议恢复", "室内面板已手动驳回远程结束请求，操作工号与{姓名}一致。"]
      }
    },
    {
      code: "DAYLIGHT / 5200K", instrument: "当前桌面照度", room: "exhibit", link: "查看企业展厅",
      visitor: {
        title: "阅读位自动补光",
        desc: "拖动滑杆改变窗外光线。左侧书页随天色变暗，右侧阅读灯自动调亮，将书页照度保持在 420 lx。",
        caption: "同一阅读位 · 桌面照度对照",
        image: "",
        initial: ["420 lx", "晴天，自然光已达到阅读设定值，灯具停止补光。", "模拟云层遮挡"],
        active: ["420 lx", "自然光 260 lx，阅读灯补足 160 lx。", "恢复晴天"]
      },
      day: {
        title: "名下阅读灯回路自检。",
        desc: "请在终端尝试手动切断工位照明，系统将同步返回电路与压力垫的联动读数。",
        caption: "照明回路 · A-17",
        image: "desk-day.webp",
        initial: ["420 lx", "阅读预设生效中，绑定员工为{姓名}。", "手动断电"],
        active: ["0 lx", "回路已切断，正在复核座椅负载状态。", "重置测试"],
        echo: ["420 lx", "检测到座面负载维持 62.4 kg，防误关保护触发，照明自动恢复至 420 lx。"]
      },
      night: {
        title: "夜间回路强制断电测试。",
        desc: "物业于 23:46 切断过一次本区照明总闸，灯具硬件自检正常，但压力模块判定工位仍有人值守。",
        caption: "晚班时间采样 · A-17",
        image: "desk-late.webp",
        initial: ["420 lx", "夜间自动补光开启，识别在岗员工为{姓名}。", "切断桌灯回路"],
        active: ["0 lx", "电源继电器已断开，工位进入暗灯状态。", "复测状态"],
        echo: ["420 lx", "传感器重新检测到入座压力，阅读灯已为{姓名}自动恢复。"]
      }
    },
    {
      code: "WORKSPACE / A-17", instrument: "座面压力感应", room: "workstation", link: "查看工位详情",
      visitor: {
        title: "座椅压力感应与照明联动",
        desc: "模拟员工入座体验，桌面系统将自动调用预设照度并在离席后切入节能待机。",
        caption: "灵境工位 · A-17",
        image: "",
        initial: ["空置", "桌面保持公共基础照明，设备处于待机状态。", "模拟入座"],
        active: ["在座", "个人阅读预设已激活，手写区照度稳定于 420 lx。", "模拟离座"]
      },
      day: {
        title: "资产签收与重复校验。",
        desc: "资产台账已完成实物照片留档，请点击下方按钮确认领用工位 A-17。",
        caption: "资产移交 · A-17",
        image: "desk-day.webp",
        initial: ["待签收", "预设使用人：{姓名}。纸质与电子台账均已就绪。", "确认本人签收"],
        active: ["签收已提交", "资产共享中心已受理，正在写入名册。", "查看回执"],
        echo: ["签收重复", "系统提示{姓名}已于昨日完成同编号工位签收，无需重复提交。"]
      },
      night: {
        title: "门禁与压力读数冲突核查。",
        desc: "A-17 座椅负载读数与昨晚 23:47 完全一致，请核销您当前的离席状态。",
        caption: "晚班留档 · A-17",
        image: "desk-late.webp",
        initial: ["在座冲突", "绑定人：{姓名}。门禁端已上报离楼，传感端仍显示在岗。", "人工登记离席"],
        active: ["已提交离席", "考勤终端已接收离席申报，正在平账。", "再次核对"],
        echo: ["124.8 kg", "坐垫压力值增至双倍区间，系统判定同工位存在两名同名在岗人员。"]
      }
    }
  ];
  const news = {
    open: {
      room: "exhibit", link: "查看企业展厅",
      visitor: ["公众开放日", "本月预约参访路线公布，西翼展厅新增早期元件展区", "本期开放日将于一楼西翼企业展厅启程，讲解员将现场展示 2021 年架构升级前留存的第一代桌面光感原型机。该设备最初仅提供两档手动刻度，研发人员需逐桌记录原始采光数据。", "展厅目前完整保留了历代硬件演进档案与总部建筑动态沙盘。参观结束后，预约来宾可沿东侧连廊步入大礼堂，参加下午的空间计算主题分享。"],
      employee: ["前台异常核对", "一楼接待簿出现同名来访记录", "行政前台发来核对通知，今日纸质访客登记簿的来访人与内部担保人两栏均填写着{姓名}，到访事由为空。", "截至晚间闭馆，该编号访客证尚未归还。请核实您今日是否曾于一楼大厅接待过同名外部人员，以免产生违规留档。"]
    },
    lunch: {
      room: "canteen", link: "查看员工食堂",
      visitor: ["园区餐饮", "B1 夜宵档口冬季菜单上线，持续服务夜间留岗研发", "为保障夜间值守与项目攻坚同事的饮食需求，园区餐饮部自本月起升级地下一层夜宵服务。每晚 23:00 至次日 01:00，窗口仅供应清汤细面和白粥。", "员工凭本人实体工牌刷卡即可取餐，无须额外审批。餐饮部同时提醒，夜宵档口仅按公示菜单出餐，正餐结束铃响后请在十分钟内有序离场。"],
      employee: ["餐饮账单通知", "B1 夜宵档口产生重复扣费记录", "餐饮结算系统显示，昨晚您的工号在十四秒内连续核销了两份清汤细面。经调阅窗口取餐记录，两份餐食均端往了您落座的双人餐桌。", "依据园区餐饮管理办法，同桌复数消费不予退费。餐盘回收称重记录显示，两只餐碗均已清空，仅多出一双未拆封筷子放回了回收桶。"]
    },
    desk: {
      room: "workstation", link: "查看工位详情",
      visitor: ["研发日志", "灵境工位调光旋钮的人机工程迭代记录", "在近期内部试用中，实习生许栩反馈调整显示器间距后，桌面纸质笔记本容易落入屏幕阴影区。空间硬件组随即对整排标准工位重新进行了多角度照度测绘。", "升级后的桌边旋钮在 420 lx 刻度处增加了细微阻尼凹槽，员工无需转移视线即可盲操切回阅读档位，该设计目前已覆盖全部标准研发楼层。"],
      employee: ["资产交付附件", "工位 A-17 交付留档照片核验", "资产编号 A-17，当前领用人{姓名}。交付照片拍摄于您办理入职前一天，画面中办公椅坐垫留有明显久坐凹陷。", "照片元数据附带一条拍摄人员的内部流转备注：麻烦行政协调一下，验收拍照时需要空位，请坐着的那位同事先让开两分钟。"]
    }
  };
  const film = [
    {
      time: "17:59:58", camera: "桌沿固定测试机位",
      line: "日间验收拍摄收尾。", aside: "品牌部完成标准工位素材采集，测试机位暂留桌沿等待物业回收。",
      employee: "本次验收对象为您名下工位。", employeeAside: "交付台账附件已标注您的工号，拍摄日期早于您正式报到前一天。"
    },
    {
      time: "23:46:59", camera: "桌沿固定测试机位",
      line: "玻璃门闭合，办公椅发生位移。", aside: "门禁日志确认最后一名研发人员已在门外完成刷卡离场。",
      employee: "门禁确认您已刷卡离开本层。", employeeAside: "搭在椅背上的深色外套在无风状态下向下滑落了一截。"
    },
    {
      time: "23:47:00", camera: "玻璃门内侧视角",
      line: "门外人员尚未触碰读卡器。", aside: "内侧门把手在无触发信号状态下缓慢下压。",
      employee: "门外人员佩戴着同色系工牌挂绳。", employeeAside: "监控画面清晰拍到工牌卡套边缘的细微折痕，与您今日领取的原件位置相同。"
    },
    {
      time: "23:47:00", camera: "桌沿固定测试机位",
      line: "主屏锁屏，工位内仍存在轮廓。", aside: "门磁传感器维持闭合读数，画面前景出现一只搭在桌沿的手臂。",
      employee: "画面前景出现佩戴工牌的身影。", employeeAside: "工牌照片按规程朝外，正面清晰印着{姓名}与工号 000000。"
    }
  ];

  document.addEventListener('DOMContentLoaded', () => {
    const byId = id => document.getElementById(id);
    const slots = new Map();
    const set = (id, text) => { (slots.get(id) || byId(id)).textContent = text; };
    const reserve = (id, variants, inline) => slots.set(id, CM.reserveText(byId(id), variants, inline));
    const filmSection = byId('afterFilm');
    const filmStills = [...filmSection.querySelectorAll('[data-frame]')];
    const instrument = document.querySelector('.product-layout');
    const productHost = instrument.querySelector('.instrument');
    const tryButton = byId('tryDevice');
    const storyDialog = byId('storyDialog');
    const evidence = byId('productImage');
    const evidenceToggle = byId('viewEvidence');
    const drawing = byId('instrumentDrawing');
    const lightSlider = byId('ambientLight');
    const moduleButtons = [...document.querySelectorAll('[data-product]')];
    const drawings = ['meetingDrawing', 'lightingDrawing', 'deskDrawing'];
    const moduleNames = ['会议室门禁模拟', '自然光与补光回路', 'A-17 工位压力传感模拟'];
    const requestedProduct = new URLSearchParams(location.search).get('product');
    const requestedIndex = ['meeting', 'light', 'desk'].indexOf(requestedProduct);
    let identity, night, slide = 0, product = 0, active = false, timer = 0, frame = 0;
    const productProof = document.createElement('dl');
    productProof.className = 'cm-portal-ledger';
    productProof.hidden = true;
    productHost.after(productProof);
    const storyEvidence = document.createElement('div');
    storyEvidence.className = 'cm-mail-evidence';
    byId('storyP2').after(storyEvidence);
    const caseReceipt = (id, index, host, trigger, extra) => window.CMPortal?.resolve(id, index, host, trigger, extra);
    let openedStory = '', scrollPending = false;
    const employee = () => identity.kind === 'employee';
    const signed = value => value.replaceAll('{姓名}', () => identity.name || "新员工");
    const mode = () => !employee() ? 'visitor' : night ? 'night' : 'day';
    const currentDemo = () => products[product][mode()];
    const offerTitle = "您的报到工位已完成预配。";
    const offerDesc = "行政资产组已将标准工位 A-17 预留给{姓名}，正式入职前可在此预览桌面照明参数。";
    const lightNote = ambient => '自然光 ' + ambient + ' lx，阅读灯补足 ' + (420 - ambient) + ' lx。';
    const filmLine = shot => signed(employee() ? shot.employee : shot.line);
    const filmAside = shot => signed(employee() ? shot.employeeAside : shot.aside);
    const filmSoundLabels = ["现场收音 · 关", "现场收音 · 开", "当前环境无法播放收音"];
    const campusTitles = ["十五层以上双人公寓已完成配房。", "公寓楼层已切入夜间暗灯模式。"];
    const campusDescriptions = [
      "入住确认联仅登记您一人。两张床已铺齐，两把备用钥匙已经下发，相邻床位仍留有个人物品。",
      "宿管巡检台账显示您名下双人间仅登记一人，但两张床头阅读灯均在 23:30 后有过开启记录。"
    ];

    function ledger(rows, className = 'cm-portal-ledger') {
      const list = document.createElement('dl');
      list.className = className;
      for (const [label, value] of rows) {
        const line = document.createElement('div');
        const key = document.createElement('dt');
        const detail = document.createElement('dd');
        key.textContent = label;
        detail.textContent = signed(value);
        line.append(key, detail);
        list.append(line);
      }
      return list;
    }

    function reserveReadouts() {
      const modes = employee() ? ['day','night'] : ['visitor'];
      const demos = products.flatMap(product => modes.map(key => product[key]));
      const offer = identity.kind === 'offer';
      reserve('photoCaption', modes.flatMap(key => covers[key].map(shot => shot[1])));
      reserve('productTitle', [...demos.map(demo => demo.title), ...(offer ? [offerTitle] : [])]);
      reserve('productDesc', [...demos.map(demo => demo.desc), ...(offer ? [signed(offerDesc)] : [])]);
      reserve('productCode', products.map(product => product.code));
      reserve('productCaption', demos.map(demo => demo.caption));
      reserve('instrumentLabel', [...products.map(product => product.instrument), '补光后桌面照度'], true);
      reserve('instrumentValue', demos.flatMap(demo => [demo.initial[0],demo.active[0],demo.echo?.[0]].filter(Boolean)), true);
      const notes = demos.flatMap(demo => [demo.initial[1],demo.active[1],demo.echo?.[1]].filter(Boolean).map(signed));
      reserve('deviceNote', employee() ? notes : [...notes,lightNote(100),lightNote(410)]);
      reserve('tryDevice', [...demos.flatMap(demo => [demo.initial[2],demo.active[2]]), ...(employee() ? ['核对恢复回执','重置测试'] : [])], true);
      reserve('productDeep', products.map(product => product.link), true);
      reserve('filmLine', film.map(filmLine));
      reserve('filmAside', film.map(filmAside));
      reserve('cameraLabel', film.map(shot => shot.camera), true);
      reserve('filmSound', filmSoundLabels, true);
      reserve('campusTitle', employee() ? campusTitles : []);
      reserve('campusDeck', employee() ? campusDescriptions : []);
    }

    function link(id, text, href) { set(id, text); byId(id).href = href; }
    function photo(image, file, alt) {
      const url = 'assets/' + file;
      if (image.getAttribute('src') !== url) image.src = url;
      image.alt = alt;
    }
    function cover() {
      const [file, caption, alt] = covers[mode()][slide];
      photo(byId('coverImage'), file, alt);
      set('photoCaption', caption);
      set('slideIndex', String(slide + 1).padStart(2,'0'));
      set('coverEdition', employee() ? "员工资产留存联 · INTERNAL ASSET" : "关于澄明 · CORPORATE PROFILE");
      set('titleFirst', employee() ? "固定资产领用确认：" : "楼宇管理软件与");
      set('titleSecond', employee() ? (night ? "标准工位 A-17" : "工位 A-17 资产领用单") : "空间传感硬件");
      set('coverDeck', employee() ? (night ? "工号 000000，归属工位 A-17。\n门禁系统已记录您的上一次离场刷卡，但桌面传感模块持续上报在座读数。" : "工号 000000，名下设备已转入个人资产台账。\n请核对以下回执与夜间巡检留档。") : "澄明科技开发企业级楼宇控制系统、照明硬件与办公终端。\n上海澄明中心大厦为公司总部及全套系统的日常运行现场。");
      link('coverLink', employee() ? "核对个人档案" : "企业概况", '#overview');
    }

    function readout(values) {
      set('instrumentValue', signed(values[0]));
      set('deviceNote', signed(values[1]));
      set('tryDevice', values[2]);
    }
    function drawDesk(pressure) {
      const path = pressure === 0 ? 'M50 238h255' : pressure === 2
        ? 'M50 238h52l5-22 4 40 6-50 7 32h50l5-22 4 40 6-50 7 32h109'
        : 'M50 238h64l6-8 5 10 8-32 7 42 7-20 6 8h152';
      byId('pressureTrace').setAttribute('d', path);
    }
    function drawLight(ambient, power = true) {
      const compensation = power ? 420 - ambient : 0;
      byId('ambientReading').value = ambient + ' lx';
      byId('lampReading').value = compensation + ' lx';
      byId('unlitLux').textContent = ambient;
      byId('lightingDialValue').textContent = (ambient + compensation) + ' lx';
      lightSlider.setAttribute('aria-valuetext', ambient + ' 勒克斯');
      byId('dialPointer').style.transform = 'rotate(' + (-130 + 260 * ambient / 420) + 'deg)';
      instrument.style.setProperty('--compensation', (compensation / 420) * 100 + '%');
      instrument.style.setProperty('--ambient-brightness', .23 + .77 * Math.max(0, ambient - 100) / 320);
      instrument.style.setProperty('--lamp-glow', compensation / 320);
    }
    function setOutdoorLight(ambient) {
      const demo = currentDemo();
      lightSlider.value = ambient;
      active = ambient < 420;
      instrument.dataset.active = String(active);
      readout(active ? demo.active : demo.initial);
      if (active) set('deviceNote',lightNote(ambient));
      drawLight(ambient);
    }
    function closePhoto() {
      evidence.hidden = true;
      evidence.removeAttribute('src');
      evidence.alt = '';
      drawing.style.visibility = '';
      evidenceToggle.setAttribute('aria-pressed','false');
      evidenceToggle.textContent = '留档照片';
    }
    evidenceToggle.addEventListener('click', () => {
      if (!employee()) return;
      if (!evidence.hidden) { closePhoto(); return; }
      const demo = currentDemo();
      photo(evidence, demo.image, product === 0 && !night ? "西翼标准会议空间实景" : demo.caption);
      evidence.hidden = false;
      drawing.style.visibility = 'hidden';
      evidenceToggle.setAttribute('aria-pressed','true');
      evidenceToggle.textContent = '设备示意';
    });
    function renderProduct() {
      clearTimeout(timer);
      active = false;
      productProof.hidden = true;
      productProof.replaceChildren();
      delete instrument.dataset.verified;
      const spec = products[product];
      const demo = currentDemo();
      const compare = product === 1 && !employee();
      const reserved = identity.kind === 'offer' && product === 2;
      set('productCode', spec.code);
      set('productTitle', reserved ? offerTitle : demo.title);
      set('productDesc', reserved ? signed(offerDesc) : demo.desc);
      set('instrumentLabel', compare ? '补光后桌面照度' : spec.instrument);
      set('instrumentCaption', moduleNames[product]);
      set('productCaption', demo.caption);
      link('productDeep', spec.link, 'rooms/' + spec.room + '.html');
      instrument.dataset.active = 'false';
      instrument.dataset.echo = 'false';
      byId('labBench').dataset.module = product;
      drawings.forEach((id, i) => { byId(id).style.display = i === product ? '' : 'none'; });
      moduleButtons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === product)));
      const calibration = byId('lightCalibration');
      byId('readingComparison').hidden = !compare;
      drawing.toggleAttribute('hidden', compare);
      calibration.hidden = employee();
      calibration.inert = employee() || product !== 1;
      lightSlider.value = '420';
      drawLight(420);
      drawDesk(employee() ? 1 : 0);
      closePhoto();
      evidenceToggle.hidden = !employee();
      if (compare) setOutdoorLight(260);
      else readout(demo.initial);
    }
    lightSlider.addEventListener('input', () => {
      if (product !== 1 || employee()) return;
      setOutdoorLight(Number(lightSlider.value));
    });
    tryButton.addEventListener('click', () => {
      if (product === 1 && !employee()) {
        setOutdoorLight(active ? 420 : 260);
        return;
      }
      if (active) {
        const followup = product === 0 && night ? 'P08' : product === 2 && !night ? 'P11' : '';
        if (employee() && followup && instrument.dataset.echo === 'true' && !instrument.dataset.verified) {
          instrument.dataset.verified = 'true';
          caseReceipt(followup, 1, productHost, tryButton);
          set('tryDevice', '重置测试');
        } else {
          renderProduct();
        }
        return;
      }
      const demo = currentDemo();
      active = true;
      instrument.dataset.active = 'true';
      readout(demo.active);
      if (product === 1) {
        drawLight(0, false);
      } else if (product === 2) {
        drawDesk(employee() && night ? 0 : 1);
      }
      if (employee()) {
        timer = setTimeout(() => {
          instrument.dataset.echo = 'true';
          set('instrumentValue', demo.echo[0]);
          set('deviceNote', signed(demo.echo[1]));
          if (product === 1) drawLight(420);
          if (product === 2 && night) drawDesk(2);
          const pair = [
            night ? [['室外终端', '麦克风／投屏 已断开'], ['室内面板', '{姓名} · 000000 · 驳回，恢复续时']]
              : [['门牌确认', '{姓名} · 占用'], ['个人日历', '{姓名} · 占用']],
            night ? [['23:46 总闸旧联', '已断开'], ['桌灯回路新联', '0 → 420 lx']]
              : [['座面压力', '62.4 kg → 62.4 kg'], ['桌灯照度', '420 lx → 0 lx → 420 lx']],
            night ? [['门禁联 · 000000', '离楼 · 有效'], ['桌沿联 · 000000', '在岗 · 有效']]
              : [['昨日落款', '{姓名}'], ['今日落款', '{姓名}']]
          ][product];
          productProof.replaceChildren(...ledger(pair).children);
          productProof.hidden = false;
          set('tryDevice', product === 0 && night ? '核对恢复回执' : demo.active[2]);
          caseReceipt('P' + String(7 + product * 2 + Number(night)).padStart(2, '0'), 0, productHost, tryButton);
        },1450);
      }
    });
    moduleButtons.forEach((button,i) => {
      button.onclick = () => { product = i; renderProduct(); };
    });
    byId('prevSlide').onclick = () => {slide = (slide+2)%3;cover();};
    byId('nextSlide').onclick = () => {slide = (slide+1)%3;cover();};
    function articleCopy(key) { return news[key][employee()?'employee':'visitor']; }
    function fillStory(key) {
      const [type,title,p1,p2] = articleCopy(key);
      set('storyType',type);set('storyTitle',title);set('storyP1',signed(p1));set('storyP2',signed(p2));
      const frontDesk = employee() && key === 'open';
      link('storyLink',frontDesk ? '前往一楼大厅核对' : news[key].link,'rooms/'+(frontDesk ? 'lobby' : news[key].room)+'.html');
      storyEvidence.replaceChildren();
      if (!employee()) return;
      if (key === 'open') {
        storyEvidence.append(ledger([['来访人', '{姓名}'], ['内部担保人', '{姓名}'], ['来访事由', '未填'], ['访客证归还夹', '空卡槽']]));
      } else if (key === 'lunch') {
        storyEvidence.append(ledger([['首笔核销 · 000000', '清汤细面 1 份'], ['14 秒后 · 000000', '清汤细面 1 份'], ['同桌回收称重', '0 g ／ 0 g'], ['回收筒', '未拆筷子 1 双']], 'cm-portal-ledger cm-thermal-ledger'));
      } else {
        const figure = document.createElement('figure');
        figure.className = 'cm-mail-still';
        const image = document.createElement('img');
        image.src = 'assets/desk-day.webp';
        image.alt = '入职前一天留档的 A-17 工位椅面';
        const caption = document.createElement('figcaption');
        caption.textContent = 'A-17 / 归档时间：报到前一日 17:59:58';
        figure.append(image, caption);
        storyEvidence.append(figure);
      }
    }
    document.querySelectorAll('[data-story]').forEach(button => button.onclick = () => {
      openedStory=button.dataset.story;fillStory(openedStory);storyDialog.showModal();
      const id = {open:'P13',lunch:'P14',desk:'P15'}[openedStory];
      if (employee()) caseReceipt(id, 0, storyEvidence, button);
    });
    storyDialog.querySelector('.dialog-close').onclick=()=>storyDialog.close();
    storyDialog.addEventListener('close',()=>{openedStory='';});
    storyDialog.addEventListener('click',event=>{
      if(event.target!==storyDialog)return;
      const r=storyDialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)storyDialog.close();
    });

    // The track is silent until requested. Knocks belong to the cut, so scrolling
    // away or switching off the track cannot leave a scheduled sound behind.
    let audioContext, soundBus, hum, filmSoundRequest=0;
    function silence() {
      filmSoundRequest++;
      if(hum){hum.stop();hum.disconnect();}
      soundBus?.disconnect();audioContext=null;
      soundBus=null;hum=null;set('filmSound',filmSoundLabels[0]);byId('filmSound').setAttribute('aria-pressed','false');
    }
    byId('filmSound').onclick=async()=>{
      if(audioContext){silence();return;}
      const engine=window.ChengmingAudioEngine;
      engine.setEnabled(true);
      const graph=engine.getAudioGraph();
      if(!graph){set('filmSound',filmSoundLabels[2]);return;}
      try {
        const request=++filmSoundRequest;
        const context = audioContext = graph.context;await context.resume();
        if(request!==filmSoundRequest)return;
        soundBus=context.createGain();soundBus.gain.value=.12;soundBus.connect(graph.output);
        hum=context.createOscillator();hum.type='sine';hum.frequency.value=54;hum.connect(soundBus);hum.start();
        set('filmSound',filmSoundLabels[1]);byId('filmSound').setAttribute('aria-pressed','true');
      } catch { silence(); }
    };
    function knock() {
      if(!audioContext||!soundBus)return;
      const ctx=audioContext, t=ctx.currentTime;
      const gain=ctx.createGain(),tap=ctx.createOscillator();
      tap.type='triangle';tap.frequency.setValueAtTime(155,t);tap.frequency.exponentialRampToValueAtTime(46,t+.16);
      gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.75,t+.013);
      gain.gain.exponentialRampToValueAtTime(.001,t+.24);tap.connect(gain);gain.connect(soundBus);
      tap.start(t);tap.stop(t+.25);
    }
    function drawFrame(index) {
      frame = index;
      const shot=film[index];
      set('filmLine',filmLine(shot));set('filmAside',filmAside(shot));
      set('filmTime',shot.time);set('cameraLabel',shot.camera);set('frameIndex',String(index+1).padStart(2,'0')+' / 04');
      byId('prevFrame').disabled=index===0;byId('nextFrame').disabled=index===3;
      filmStills.forEach((img, i) => img.classList.toggle('current', i === index));
      compareButton.hidden = !(employee() && index > 1);
      if (!employee() || index < 2) {
        synchronized.hidden = true;
        compareButton.setAttribute('aria-expanded', 'false');
      }
    }
    function positionFilm() {
      scrollPending=false;
      const r=filmSection.getBoundingClientRect(), h=filmSection.firstElementChild.offsetHeight;
      const p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-h)));
      const next=Math.min(3,Math.floor(p*4));
      // Stacked stills share a bounding box, so native lazy loading requests every shot at once.
      if (r.bottom > 0 && r.top < innerHeight) {
        const still = filmStills[next];
        if (!still.hasAttribute('src')) still.src = still.dataset.filmSrc;
      }
      if(next!==frame){if(next>frame && next>1 && r.bottom>0 && r.top<innerHeight)knock();drawFrame(next);}
      root.toggleAttribute('data-night',byId('shift').getBoundingClientRect().top < innerHeight*.40);
      if((r.bottom<0 || r.top>innerHeight) && audioContext)silence();
    }
    function scheduleFilm(){if(!scrollPending){scrollPending=true;requestAnimationFrame(positionFilm);}}
    function goToFrame(index){
      const r=filmSection.getBoundingClientRect();
      window.scrollTo(0,scrollY+r.top+(r.height-filmSection.firstElementChild.offsetHeight)*((index+.38)/4));
    }
    const synchronized = document.createElement('div');
    synchronized.className = 'cm-film-sync';
    synchronized.hidden = true;
    for (const [src, caption] of [['door-night.webp', '门外 · 卡套有折痕'], ['desk-reflection.webp', '门内 · 桌沿手臂 000000']]) {
      const frame = document.createElement('figure');
      const image = document.createElement('img');
      image.dataset.source = 'assets/' + src;
      image.alt = caption;
      const stamp = document.createElement('figcaption');
      stamp.textContent = '23:47:00　' + caption;
      frame.append(image, stamp);
      synchronized.append(frame);
    }
    filmSection.querySelector('.film-screen').append(synchronized);
    const compareButton = document.createElement('button');
    compareButton.type = 'button';
    compareButton.className = 'cm-film-compare';
    compareButton.textContent = '核对同秒画面';
    compareButton.setAttribute('aria-expanded', 'false');
    compareButton.hidden = true;
    compareButton.onclick = () => {
      synchronized.hidden = !synchronized.hidden;
      compareButton.setAttribute('aria-expanded', String(!synchronized.hidden));
      if (synchronized.hidden) return;
      synchronized.querySelectorAll('img:not([src])').forEach(image => {image.src = image.dataset.source;});
      caseReceipt('P16', 0, compareButton, compareButton);
    };
    filmSection.querySelector('.film-foot').prepend(compareButton);
    byId('prevFrame').onclick=()=>goToFrame(Math.max(0,frame-1));
    byId('nextFrame').onclick=()=>goToFrame(Math.min(3,frame+1));
    addEventListener('scroll',scheduleFilm,{passive:true});addEventListener('resize',scheduleFilm);
    addEventListener('pagehide',silence);


    const housingControl = document.createElement('button');
    housingControl.type = 'button';
    housingControl.className = 'cm-portal-action';
    housingControl.textContent = '核对公寓交接联';
    housingControl.hidden = true;
    housingControl.onclick = () => window.CMPortal?.housingReceipt(byId('campusDeck'), housingControl);
    byId('campusLink').after(housingControl);
    function updateCampus(nightDorm) {
      byId('campusMap').hidden = employee();
      housingControl.hidden = !employee();
      const image = byId('campusImage');
      image.hidden = !employee();
      if (employee()) photo(image, nightDorm ? 'dorm-night.webp' : 'dorm.webp', "行政资产组留存的分配宿舍实景");
      else { image.removeAttribute('src'); image.alt = ''; }
      set('campusTitle', employee() ? campusTitles[Number(nightDorm)] : "公众开放日与园区参观");
      set('campusDeck', employee() ? campusDescriptions[Number(nightDorm)] : "公众开放日路线涵盖西翼企业展厅、东翼大礼堂与开放工区样板层，全程由专职接待同事引导。");
      link('campusLink', employee() ? "进入员工宿舍页" : "查看公司参观路线", employee() ? 'rooms/dorm.html' : 'campus.html');
    }

    let dormLightsLow;
    function refresh() {
      const next = readIdentity(), now = CMClock.now(), nextNight = CMClock.isNight(now);
      const nextDorm = CMClock.shift(now).curfew;
      set('publicClock',CMClock.timeLabel(now));
      const sameIdentity = identity && next.kind === identity.kind && next.name === identity.name;
      if (sameIdentity && dormLightsLow !== nextDorm) updateCampus(nextDorm);
      dormLightsLow = nextDorm;
      if (sameIdentity && night === nextNight) return;
      const initialLoad = !identity;
      identity = next;
      night = nextNight;
      root.dataset.identity = next.kind;
      root.dataset.light = night ? 'night' : 'day';
      if (!sameIdentity) {
        reserveReadouts();
        slide = 0;
        product = initialLoad && requestedIndex >= 0 ? requestedIndex : employee() ? 2 : 0;
      }
      const hired=employee(), offer=next.kind==='offer';
      document.title=hired ? "个人资产留存联 · 工位 A-17 | 澄明内网" : offer ? "录用指引 · 产品体验馆 | 澄明科技" : "关于澄明 · 产品体验馆 | 澄明科技";
      link('portal',hired ? "打开员工守则" : offer ? "查收录用指引" : "来访预约",hired?'handbook.html':offer?'staff.html#reception':'staff.html#reception');
      cover();
      set('profileLabel', hired ? "个人在册档案 / PERSONNEL RECORD" : "企业概况 / OUR COMPANY");
      set('profileTitle', hired ? "个人编制信息与工位设备状态核对" : "研发背景与总部部署情况");
      set('profileP1', hired ? signed("EHR 系统已为{姓名}签发正式通行权限，职级 P0 见习。总部在册名册末尾已完成增补。") : "澄明科技成立于 2014 年，主要向大型办公园区提供空间管理软件与传感设备。2018 年上海澄明中心启用后，公司研发的照明、门禁与工位硬件均在本楼先行投入日常使用。");
      set('profileP2', hired ? "行政组已按规程复核工位状态：主机电源保持接通，桌面无多余杂物。前任使用人已划销签字，下方另有一处落款，笔迹与您登记表上的签名完全一致。" : "2021 年 5 月，总部完成分布式系统架构升级，将全楼四万余个照明、压力与门禁节点接入统一后台，实现跨楼层设备状态集中管理。");
      set('headCount', hired ? "12,484" : "12,483");
      set('rosterLabel', hired ? "总部在册人数 · 已含本人" : "总部在册员工");
      set('productLabel', hired ? "名下设备核验 / ASSIGNED EQUIPMENT" : "解决方案 / SOLUTIONS");
      set('productsTitle', hired ? "名下关联设备与空间状态" : "产品功能演示");
      renderProduct();
      updateCampus(dormLightsLow);
      set('caseReceipt',hired ? "A-17 资产交接单生成了两份有效回执。门禁终端与桌沿传感各自核验了同一工号，行政组已将双联一并归入您名下。" : "日班核对有效照明参数，物业于夜间清场后复核离席感应与休眠功耗，两份台账共用同一设备编码。");
      set('newsLabel',hired ? "内部待办回执 / INTERNAL MAIL" : "企业动态 / NEWSROOM");
      set('newsTitle',hired ? "您有三份行政核对邮件未读。" : "新闻与园区通知");
      document.querySelectorAll('[data-story]').forEach(button => {
        const [type,title] = articleCopy(button.dataset.story);
        button.querySelector('span').textContent=type;
        button.querySelector('b').textContent=title;
      });
      if(openedStory)fillStory(openedStory);
      set('shiftTitle',hired ? "门禁离场记录与\n工位压力传感器数据对比" : "夜间设备巡检与能耗日志");
      set('shiftCopy',hired ? "门禁系统记下离场刷卡一秒后，桌面压力模块随即触发二次在座上报。两份日志指向同一实体工牌。" : "宣传素材拍摄结束后，物业工程部按例导出样本工位 A-17 的夜间传感日志，门禁终端与桌面传感分别生成独立回执。");
      set('lastReading',hired ? "000000 在座" : offer ? "预留位触发" : "压力触发");
      set('receiptRole',hired ? "本人电子签收" : "复核工程师");
      set('signatory',hired ? next.name || "新员工" : "宋巡");
      set('feedLabel',hired ? "名下绑定工位 / A-17" : "物业工程留档 / A-17");
      drawFrame(frame);
      set('closingTitle',hired ? "资产核对流程已完成" : "工位 A-17 夜间设备状态记录");
      set('closingText',hired ? signed("交接归档无误。{姓名}，请确保每日上下班按规程打卡，并随时查阅侧边栏中的最新守则。") : "物业导出当晚设备日志，资产台账中新增一张待签收的工位交接联。");
      link('closingLink',hired ? "查阅员工守则" : offer ? "前往入职报到服务" : "查看对应岗位信息",hired?'handbook.html':offer?'staff.html#reception':'index.html#careers');
      positionFilm();
    }

    const coverNode = byId('cover');
    const pointerMotion = matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
    coverNode.addEventListener('pointermove', event => {
      if (!pointerMotion.matches) return;
      const bounds = coverNode.getBoundingClientRect();
      coverNode.style.setProperty('--offset-x', ((event.clientX-bounds.left)/bounds.width-.5)*8+'px');
      coverNode.style.setProperty('--offset-y', ((event.clientY-bounds.top)/bounds.height-.5)*6+'px');
    });
    coverNode.addEventListener('pointerleave', () => {
      coverNode.style.removeProperty('--offset-x');coverNode.style.removeProperty('--offset-y');
    });
    refresh();
    document.addEventListener('cmclockchange', refresh);
    addEventListener('storage',e=>{if(!e.key||e.key===employeeKey)refresh();});
    addEventListener('pageshow',refresh);addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();else refresh();});
    const key = new URLSearchParams(location.search).get('story');
    if(Object.hasOwn(news,key))document.querySelector('[data-story="'+key+'"]').click();
  });
})();

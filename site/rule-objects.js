// Photo-space centre and size, in percent. A board can hold several consecutive pages.
// All three dormitory pages stay on the wall above the writing desk in both photographs.
window.CMRuleObjects = {
  auditorium: [
    { sheets: ['auditorium'], object: '大礼堂管理守则', x: 28.5, y: 41, w: 8, h: 15 },
    { sheets: ['sticker-screen'], kind: 'sticker', object: '投影幕控台设备贴纸', x: 51, y: 47, w: 10, h: 6 },
    { sheets: ['performance-slip'], kind: 'slip', object: '中区椅背夹存的会务折页', x: 32.5, y: 72, w: 9, h: 9 }
  ],
  booth: [
    { sheets: ['booth'], object: '静音舱管理守则', x: 32, y: 40, w: 13, h: 19 }
  ],
  canteen: [
    { sheets: ['canteen'], object: '食堂管理守则', x: 30, y: 33.5, w: 7.5, h: 15 }
  ],
  clinic: [
    { sheets: ['clinic'], object: '医务室管理守则', x: 47.5, y: 31, w: 7, h: 16 }
  ],
  dorm: [
    { sheets: ['dorm-1', 'dorm-2', 'dorm-3'], object: '澄明人才公寓入住管理条例', x: 42.5, y: 25, w: 9, h: 13 },
    { sheets: ['income-slip'], kind: 'slip', object: '写字桌抽屉缝隙内的薪酬明细联', x: 38, y: 60, w: 10, h: 7 }
  ],
  exhibit: [
    { sheets: ['exhibit'], object: '企业展厅管理守则', x: 20, y: 28, w: 14, h: 12 }
  ],
  gym: [
    { sheets: ['gym'], object: '健身房管理守则', x: 32, y: 31, w: 8, h: 14 }
  ],
  laundry: [
    { sheets: ['laundry'], object: '宿舍洗衣房管理守则', x: 32, y: 31, w: 15, h: 18 }
  ],
  library: [
    { sheets: ['library'], object: '图书馆管理守则', x: 35.5, y: 38, w: 5.5, h: 14 }
  ],
  lift: [
    { sheets: ['lift'], object: '电梯乘用管理守则', x: 58, y: 42, w: 11, h: 15 }
  ],
  lobby: [
    { sheets: ['lobby'], object: '大厅管理守则', x: 38, y: 44, w: 17, h: 22 },
    { sheets: ['company-1'], kind: 'slip', object: '前台桌面外侧的报到存根', x: 36, y: 68.5, w: 11, h: 6 }
  ],
  lounge: [
    { sheets: ['lounge'], object: '休息室管理守则', x: 83, y: 22, w: 11, h: 12 }
  ],
  mail: [
    { sheets: ['mail'], object: '快递收发室管理守则', x: 68, y: 35, w: 13, h: 19 }
  ],
  massage: [
    { sheets: ['massage'], object: '按摩室管理守则', x: 68, y: 34, w: 15, h: 18 }
  ],
  meeting: [
    { sheets: ['meeting'], object: '会议室管理守则', x: 72, y: 37, w: 9, h: 15 },
    { sheets: ['sticker-screen'], kind: 'sticker', object: '会议大屏线盒贴纸', x: 62, y: 56, w: 6.5, h: 5 },
    { sheets: ['manager-slip'], kind: 'slip', object: '会议桌线盒旁夹存的签字联', x: 50, y: 63, w: 11, h: 7 }
  ],
  pantry: [
    { sheets: ['pantry'], object: '茶水间管理守则', x: 39, y: 47, w: 10, h: 11 },
    { sheets: ['sticker-coffee'], kind: 'sticker', object: '咖啡机机身动态贴纸', x: 51, y: 52, w: 7, h: 10 },
    { sheets: ['sticker-water'], kind: 'sticker', object: '直饮水机机身动态贴纸', x: 67, y: 49, w: 6.5, h: 7 },
    { sheets: ['points-slip'], kind: 'slip', object: '岛台托盘底部的行政存根', x: 59, y: 66, w: 10, h: 7 }
  ],
  print: [
    { sheets: ['print'], object: '文印室管理守则', x: 43, y: 17.5, w: 14, h: 17 },
    { sheets: ['company-2'], kind: 'slip', object: '文件托盘最底层的留存副本', x: 68, y: 58, w: 11, h: 7 }
  ],
  salon: [
    { sheets: ['salon'], object: '理发室管理守则', x: 71, y: 31, w: 8, h: 17 }
  ],
  server: [
    { sheets: ['server'], object: '机房运维管理守则', x: 49.5, y: 44.5, w: 8, h: 12 }
  ],
  stairs: [
    { sheets: ['stairs'], object: '安全楼道管理守则', x: 84, y: 13, w: 10, h: 14 }
  ],
  store: [
    { sheets: ['store'], object: '库房管理守则', x: 89, y: 24, w: 12, h: 16 },
    { sheets: ['sticker-cart'], kind: 'sticker', object: '设备贴纸留样 · 流动零食车', x: 79, y: 82, w: 12, h: 7 },
    { sheets: ['sticker-vending'], kind: 'sticker', object: '设备贴纸留样 · 自动售卖机', x: 87, y: 42, w: 9, h: 10 },
    { sheets: ['company-3'], kind: 'slip', object: '中层周转盒夹存的领用联', x: 47.5, y: 61, w: 10, h: 7 }
  ],
  washroom: [
    { sheets: ['washroom'], object: '卫生间管理守则', x: 17, y: 42, w: 11, h: 17 }
  ],
  workstation: [
    { sheets: ['mentor-slip'], kind: 'slip', object: '靠窗工位手写本内的交接联', x: 23.5, y: 68.5, w: 8, h: 6 },
    { sheets: ['sticker-chair'], kind: 'sticker', object: '公共办公椅动态贴纸', x: 75.5, y: 73, w: 7, h: 10 }
  ],
  'w-17': [
    { sheets: ['hidden-glass'], object: '花房准入白牌', x: 65.8, y: 46.5, w: 11, h: 13 }
  ],
  'r-03': [
    { sheets: ['hidden-tea'], object: '茶歇厅休整须知', x: 70, y: 28, w: 16, h: 15 }
  ],
  'b-07': [
    { sheets: ['hidden-pipe'], kind: 'slip', object: '左侧管箍内夹存的离线巡检联', x: 36, y: 50, w: 10, h: 9 }
  ],
  'a-04': [
    { sheets: ['hidden-time'], kind: 'slip', object: '敞开抽屉内露出的泛黄档案页', x: 29, y: 61, w: 12, h: 10 }
  ]
};

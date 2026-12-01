(() => {
  'use strict';

  const endings = new Map([
    ['meal-unreported', {
      title: '第二份签收',
      state: '异常未上报',
      ticket: '称重小票',
      fx: 'E1',
      variant: 'meal',
      story: [
        '你看见了盘里的异常。称重台等你挪开手，才吐出小票。末行的“收”字还没印全，就沿着纸纹往下洇，在撕口积了一滴。',
        '秤台上方只亮着一盏灯。你伸手取票，秤面上却落下两道手影。你把手收回，第二道影子还压着小票，慢慢签完了自己的那一栏。'
      ]
    }],
    ['meal-off-menu', {
      title: '不存在的窗口',
      state: '出餐口待核',
      ticket: '夜宵出餐联',
      fx: 'SP-03',
      variant: 'meal',
      story: [
        '点单明细上只剩下你刚点的那道菜。出票口吐出两截热敏纸。上一截印着楼层，下一截补上末位。你把两道撕口对齐，B1 的末位还是低了一行。窗口号空着。',
        '有个出餐口亮起灯，卷闸门只抬起一只碗的高度。挂单轨上，两枚空号夹轻轻碰了一下。有人从那道窄缝里，念了一遍你刚点的菜名。'
      ]
    }],
    ['meal-reported', {
      title: '交接联',
      state: '上报已接收',
      ticket: '餐食异常交接联',
      fx: 'A4',
      variant: 'received',
      story: [
        '你把整盘餐食交给值班人员，离开就餐区后，在系统里提交了异常。值班台留存一联，另一联交给你。',
        '食堂的门在你身后合上。交接联还带着打印机的温度。纸上的“已接收”三个字干得很快。'
      ]
    }]
  ]);

  const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function dateElement(timestamp) {
    if (!Number.isFinite(timestamp)) return null;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return null;
    const time = element('time', dateFormat.format(date));
    time.dateTime = date.toISOString();
    return time;
  }

  function dishNames(dishes) {
    if (!Array.isArray(dishes)) return '';
    return dishes.filter(dish => typeof dish === 'string' && dish.trim()).join('、');
  }

  function summaryFields(field, summary, id) {
    field('供餐时段', typeof summary?.mealLabel === 'string' ? summary.mealLabel : '');
    if (id === 'meal-off-menu') {
      const selected = typeof summary?.selected === 'string' ? summary.selected : '';
      field('点单明细', selected || '未登记菜品');
      field('出餐口', '空白');
      return;
    }

    field('餐单', dishNames(summary?.dishes));
    if (Number.isSafeInteger(summary?.problemCount) && summary.problemCount > 0) {
      field('已发现异常', `${summary.problemCount} 项`);
    }
    field('异常餐食', dishNames(summary?.problemDishes));
  }

  function renderTicket({data, imprint}, receipt) {
    function field(label, value) {
      if (!value) return;
      const detail = element('dd');
      detail.append(value);
      const row = element('div');
      row.append(element('dt', label), detail);
      data.append(row);
    }

    field('单据编号', typeof receipt.stamp === 'string' ? receipt.stamp : '');
    field('记录时间', dateElement(receipt.date));
    if (receipt.id === 'meal-unreported') field('称重设备', '三号智能称重台');
    summaryFields(field, receipt.snapshot?.summary, receipt.id);

    if (receipt.id === 'meal-off-menu') {
      const floor = element('div', '', 'ticket-floor');
      floor.setAttribute('aria-label', 'B1 的末位偏下一行');
      floor.setAttribute('role', 'img');
      floor.append(element('span', 'B'), element('span', '1'));
      imprint.append(element('p', '票面楼层'), floor);
    } else if (receipt.id === 'meal-unreported') {
      const signature = element('div', '', 'ticket-signature');
      signature.append('签', element('span', '收', 'ticket-drip'));
      const shadow = element('span', '签收', 'ticket-shadow');
      shadow.setAttribute('aria-hidden', 'true');
      signature.append(shadow);
      imprint.append(element('p', '领取人签章'), signature);
    } else {
      field('餐盘交接', '整盘接收');
      field('员工离场', '已离开就餐区');
      field('合规奖励', receipt.snapshot?.summary?.reward);
      imprint.append(element('p', '系统上报'), element('b', '已接收', 'ticket-stamp'));
    }
  }

  function receiptView(root, empty = {}) {
    const title = root.querySelector('.archive-title');
    const state = root.querySelector('.archive-state');
    const story = root.querySelector('.archive-story');
    const copy = root.querySelector('.copy-bed');
    const ticketTitle = root.querySelector('.ticket-title');
    const data = root.querySelector('.ticket-data');
    const imprint = root.querySelector('.ticket-imprint');

    return receipt => {
      const ending = endings.get(receipt?.id);
      title.textContent = ending?.title ?? empty.title ?? '';
      state.textContent = ending?.state ?? empty.state ?? '';
      story.replaceChildren(...(ending?.story ?? empty.story ?? []).map(line => element('p', line)));
      copy.hidden = !ending;
      ticketTitle.textContent = ending?.ticket ?? '';
      data.replaceChildren();
      imprint.replaceChildren();

      if (ending) {
        root.dataset.disposition = receipt.id;
        renderTicket({data, imprint}, receipt);
      } else {
        delete root.dataset.disposition;
      }
      return ending;
    };
  }

  function receiptEffect(root) {
    const host = element('div', '', 'meal-receipt-effect');
    host.hidden = true;
    host.setAttribute('aria-hidden', 'true');
    root.querySelector('.archive-rail').after(host);
    let animation;

    function clear() {
      animation?.dispose();
      animation = null;
      host.hidden = true;
    }

    function play(ending, selected) {
      clear();
      if (!window.CMCaseFX || !ending?.fx) return;
      const text = typeof selected === 'string' ? selected.trim() : '';
      host.classList.toggle('meal-receipt-cinema', ending.variant === 'meal');
      host.hidden = false;
      animation = window.CMCaseFX.play(host, ending.fx, {
        text, variant: ending.variant, decorative: true,
        audio: ending.fx === 'SP-03' && Boolean(text),
        onError: clear
      });
    }

    return {play, clear};
  }

  function installPage() {
    const pageTitle = document.title;
    const back = document.getElementById('ending-back');
    const fallback = document.getElementById('ending-fallback');
    const renderView = receiptView(document.body, {
      title: '未调取单据', state: '未调单', story: ['当前会话暂无可查看的食堂单据。']
    });
    const effect = receiptEffect(document.body);
    let effectRef;

    function render() {
      const receipt = window.CMEnding?.current();
      const ending = renderView(receipt);
      const ref = ending?.variant === 'meal' ? receipt.ref : undefined;
      if (ref !== effectRef) {
        effectRef = ref;
        if (ref) effect.play(ending, receipt.snapshot?.summary?.selected);
        else effect.clear();
      }
      const restoreFocus = !ending && document.activeElement === back;
      document.title = ending ? `${ending.title} | 澄明科技` : pageTitle;
      back.hidden = !ending;
      fallback.hidden = Boolean(ending);
      if (restoreFocus) fallback.focus();
      document.dispatchEvent(new Event('cm:mealreceipt'));
    }

    back.addEventListener('click', () => window.CMEnding.back());
    document.addEventListener('cmidentitychange', render);
    window.addEventListener('pageshow', event => {
      if (event.persisted) render();
    });
    window.addEventListener('pagehide', () => {
      effect.clear();
      effectRef = undefined;
    });
    window.addEventListener('storage', event => {
      if (event.key === null || event.key === window.CMEmployee?.key) render();
    });
    render();
  }

  function installDialog(dialog) {
    const renderView = receiptView(dialog);
    const root = document.documentElement;
    const station = document.getElementById('stationConsole');
    const effect = receiptEffect(dialog);
    let opened = null;
    let closing = false;
    let backdropDown = null;
    let backdropUp = false;

    function canFocus(button) {
      return button instanceof HTMLElement && button.isConnected && button.getClientRects().length &&
        !button.matches(':disabled') && !button.closest('[inert], [hidden]') &&
        getComputedStyle(button).visibility === 'visible';
    }

    function finish(restoreFocus = true) {
      if (!opened) return;
      const {trigger, focusKey, owner, x, y} = opened;
      opened = null;
      closing = false;
      backdropDown = null;
      backdropUp = false;
      if (dialog.open) dialog.close();
      effect.clear();
      renderView(null);
      root.classList.remove('meal-receipt-open');
      document.dispatchEvent(new Event('cm:mealreceipt'));
      if (!restoreFocus || document.querySelector('dialog[open]')) return;

      let destination = station;
      if (window.CMEmployee?.owner() === owner) {
        const matching = canFocus(trigger) && trigger.dataset.receiptFocus === focusKey ? trigger :
          focusKey && station?.querySelector(`[data-receipt-focus="${CSS.escape(focusKey)}"]`);
        if (canFocus(matching)) destination = matching;
      }
      destination?.focus({preventScroll: true});
      if (window.scrollX !== x || window.scrollY !== y) {
        window.scrollTo({left: x, top: y, behavior: 'instant'});
      }
    }

    function show(id, summary, trigger) {
      const owner = window.CMEmployee?.owner();
      if (!owner || !endings.has(id) || opened || document.querySelector('dialog[open]')) return false;

      const bytes = crypto.getRandomValues(new Uint8Array(4));
      const stamp = '03-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
      const ending = renderView({id, stamp, date: Number(window.CMClock?.now() || new Date()), snapshot: {summary}});
      const returnTo = trigger ?? document.activeElement;
      opened = {
        owner, trigger: returnTo, focusKey: returnTo?.dataset?.receiptFocus,
        x: window.scrollX, y: window.scrollY
      };
      root.classList.add('meal-receipt-open');
      try {
        dialog.showModal();
      } catch {
        finish(false);
        return false;
      }
      dialog.scrollTop = 0;
      document.dispatchEvent(new Event('cm:mealreceipt'));
      effect.play(ending, summary?.selected);
      return true;
    }

    function dismiss() {
      if (!dialog.open || closing) return;
      const active = dialog.getAnimations({subtree: true}).filter(animation =>
        ['meal-receipt-rise', 'meal-receipt-shade'].includes(animation.animationName) && animation.currentTime > 0
      );
      if (!active.length) {
        finish();
        return;
      }

      closing = true;
      const current = opened;
      active.forEach(animation => animation.reverse());
      Promise.allSettled(active.map(animation => animation.ready.then(() => animation.finished))).then(() => {
        if (opened === current) finish();
      });
    }

    function onBackdrop(event) {
      if (event.target !== dialog) return false;
      const bounds = dialog.getBoundingClientRect();
      return event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom;
    }

    function verifyOwner() {
      if (!opened) return;
      if (window.CMEmployee?.owner() !== opened.owner) finish();
    }

    dialog.querySelector('.meal-receipt-close').addEventListener('click', event => {
      event.stopPropagation();
      dismiss();
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      dismiss();
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open) finish();
    });
    dialog.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      backdropDown = event.button === 0 && onBackdrop(event) ? event.pointerId : null;
      backdropUp = false;
    });
    dialog.addEventListener('pointerup', event => {
      if (event.isPrimary) backdropUp = event.pointerId === backdropDown && onBackdrop(event);
    });
    dialog.addEventListener('pointercancel', () => {
      backdropDown = null;
      backdropUp = false;
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      event.stopPropagation();
      if (backdropUp && onBackdrop(event)) dismiss();
      backdropDown = null;
      backdropUp = false;
    });
    dialog.addEventListener('keydown', event => {
      if (event.altKey && event.code === 'KeyM') {
        event.preventDefault();
        event.stopPropagation();
      }
      if (event.key === 'Escape') event.stopPropagation();
    });
    document.addEventListener('cmidentitychange', verifyOwner);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) verifyOwner();
    });
    window.addEventListener('focus', verifyOwner);
    window.addEventListener('storage', event => {
      if (event.key === null || event.key === window.CMEmployee?.key) verifyOwner();
    });
    window.addEventListener('pagehide', () => finish(false));
    window.addEventListener('popstate', () => finish(false));

    window.CMMealReceipt = {show, close: () => finish()};
  }

  const dialog = document.getElementById('meal-receipt');
  if (dialog) installDialog(dialog);
  else if (document.body.classList.contains('ending-page')) installPage();
})();

(() => {
  'use strict';
  const reel = CMReels.reels.find(item => item.slug === document.body.dataset.record);
  if (!reel) return;
  const frame = document.querySelector('.record-main');
  const panel = document.querySelector('#playback');
  const code = document.querySelector('#reelCode');
  const back = document.querySelector('#returnRecord');
  const origin = new URLSearchParams(location.search).get('from');
  const initial = { title:document.title, code:code.textContent, href:back.getAttribute('href') };
  let viewKey;
  let instruments;
  let unmountScenes;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function access() {
    const owner = window.CMEmployee?.owner();
    const notes = CM.read();
    const paired = reel.marks.map(mark => Boolean(owner) && notes.marks.includes(mark));
    const state = paired.every(Boolean) ? notes.visits.includes(reel.slug) ? 'film' : 'question' : 'locked';
    return {state, paired, key:[owner, state, ...paired].join('|')};
  }
  function slots(paired) {
    const list = element('ol', '', 'reel-slots');
    list.setAttribute('aria-label','关联记录核验槽');
    paired.forEach((ready,i) => {
      const item = element('li');
      item.toggleAttribute('data-matched',ready);
      item.append(element('small','关联记录 0'+(i+1)),element('b',ready ? reel.sources[i] : '尚未核验'));
      list.append(item);
    });
    return list;
  }
  function clearFrame() {
    if (unmountScenes) {
      unmountScenes();
      unmountScenes = null;
    }
    window.CMIncident?.dismissLocal?.();
    const ids = { 'w-17': ['H04', 'H20'], 'r-03': ['H07', 'H17', 'H21'], 'b-07': ['H10', 'H16', 'H19'], 'a-04': ['H13'] };
    for (const id of ids[reel.slug]) window.CMIncident?.close(id);
    instruments?.destroy();
    instruments = null;
    const dialog = document.querySelector('.paper-dialog');
    if (dialog?.open) dialog.close();
    for (const el of dialog?.querySelectorAll('.paper-body,#paperTitle,.paper-origin') || []) el.replaceChildren();
    const file = dialog?.querySelector('.paper-return');
    if (file) { file.hidden=true; file.removeAttribute('href'); }
    frame.querySelector(':scope > img')?.remove();
    frame.querySelector('.fixture-layer')?.remove();
    panel.replaceChildren();
  }

  function mountSceneControls() {
    if (access().state === 'film' && window.CMHidden && !unmountScenes) {
      unmountScenes = CMHidden.mountScenes(panel);
    }
  }

  function sync() {
    const {state,paired,key} = access();
    if (key === viewKey) { mountSceneControls(); return; }
    viewKey = key;
    clearFrame();
    document.body.dataset.reelState = state;
    document.title = initial.title;
    code.textContent = initial.code;
    back.setAttribute('href', initial.href);
    if (state !== 'locked' && origin !== 'staff' && reel.places.includes(origin)) back.href = '../rooms/'+origin+'.html';

    function button(label,run) {
      const control = element('button',label);
      control.type = 'button';
      control.addEventListener('click', () => {
        if (access().key !== viewKey) { sync(); return; }
        run();
      });
      return control;
    }
    const response = element('p','','readback');
    response.setAttribute('role','status');
    if (state === 'locked') {
      panel.append(element('p','交叉核验','kicker'),element('h1','离线档案处于封存状态。'),
        element('p','当前查阅权限未包含随附视频流。','reel-synopsis'),slots(paired));
      if (window.CMEmployee?.owner() && window.CMHidden) {
        const controls = element('div', '', 'record-actions');
        const inspect = button('核对封存凭据', () => CMHidden.verification(inspect, reel.slug, 'sealed'));
        controls.append(inspect);
        panel.append(controls);
      }
    } else if (state === 'question') {
      const output = CM.reserveText(response,[reel.miss]);
      panel.append(element('p','加密档案 / 核验通过','kicker'),element('h1','提交交叉核验'),
        element('p',reel.gate,'reel-synopsis'),slots(paired));
      const form = element('form','','reel-verify');
      const group = element('fieldset');
      group.append(element('legend',reel.question));
      reel.options.forEach((option,i) => {
        const label = element('label');
        const radio = document.createElement('input');
        radio.type='radio'; radio.name='source'; radio.value=i; radio.required=true;
        label.append(radio,element('span',option)); group.append(label);
      });
      const submit = element('button','提交交叉核验');
      submit.type='submit';
      form.append(group,submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (access().key !== viewKey) { sync(); return; }
        const answer = new FormData(form).get('source');
        if (answer === null || Number(answer) !== reel.correct) {
          output.textContent = reel.miss;
          response.classList.add('has-response');
          window.CMHidden?.verification(submit, reel.slug, 'rejected');
          return;
        }
        CM.visit(reel.slug);
        sync();
        const title = panel.querySelector('h1');
        title?.focus({preventScroll:true});
        window.CMHidden?.verification(title, reel.slug, 'accepted');
      });
      panel.append(form,response);
    } else {
      const output = CM.reserveText(response,reel.outcomes);
      document.title = reel.title+' | 勘查档案';
      code.textContent = reel.code;
      const image = new Image();
      image.alt = reel.title+'的现场留档截帧';
      image.src = '../assets/'+reel.img;
      frame.prepend(image);
      const title = element('h1',reel.title);
      title.tabIndex = -1;
      const actions = element('div','','record-actions');
      panel.append(element('p','离线审计 / 勘查记录回放','kicker'),title,
        element('p',reel.scene,'reel-synopsis'),actions,response);
      instruments = CMReelInstruments.mount(reel,frame,panel);
      const rewind = button('重置回放进度',() => {
        window.CMIncident?.dismissLocal?.();
        image.src = '../assets/'+reel.img;
        image.alt = reel.title+'的现场留档截帧';
        response.classList.remove('has-response');
        output.textContent = '';
        rewind.inert = true;
        instruments.reset();
        actions.firstElementChild.focus({preventScroll:true});
      });
      rewind.inert = true;
      reel.actions.forEach((action,i) => actions.append(button(action,() => {
        image.src = '../assets/'+reel.img.replace('.webp','-return.webp');
        image.alt = reel.title+'的后续复核截帧';
        output.textContent = reel.outcomes[i];
        response.classList.add('has-response');
        rewind.inert = false;
        instruments.select(i);
        CM.mark(reel.slug + '-replay-' + (i + 1));
        window.CMHidden?.review(actions.children[i], reel.slug, i);
      })));
      actions.append(rewind);
      mountSceneControls();
    }
    document.dispatchEvent(new CustomEvent('cmreelchange', {detail:{state}}));
  }
  window.addEventListener('storage',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',sync);
  document.addEventListener('cmidentitychange',sync);
  document.addEventListener('cmhiddenready',sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
})();

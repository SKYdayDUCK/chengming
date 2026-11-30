(() => {
  'use strict';
  const room=document.body.dataset.room || document.body.dataset.record;
  const items=window.CMRuleObjects[room];
  if(!items)return;

  const shelf=window.CMPapers;
  const dialog=document.createElement('dialog');
  dialog.className='paper-dialog';
  dialog.setAttribute('aria-labelledby','paperTitle');
  dialog.innerHTML='<form method="dialog"><button aria-label="关闭守则弹窗">×</button></form><p class="paper-origin"></p><h2 id="paperTitle"></h2><div class="paper-body"></div><a class="paper-return" hidden href="../handbook.html">在侧边栏打开完整守则</a>';
  document.body.append(dialog);
  const body=dialog.querySelector('.paper-body'), link=dialog.querySelector('.paper-return');
  const fixtures=[];
  let openItem=null, dialogKey='', releasePhoto, closing;
  const plain=text=>[{n:0,text}];
  const surveyLabels={
    'hidden-glass':['高空温室夹层','玻璃温室内设有植物养护架与木质长椅，严禁采摘折断任何植物。'],
    'hidden-tea':['13F 复古茶歇区','层内提供洁净热食与休整床铺，离场可刷本人有效工牌呼叫电梯。']
  };
  function getCopy(item,date) {
    const isSlip=item.kind==='slip',isSticker=item.kind==='sticker';
    const id=item.sheets[0];
    const employee=shelf.isEmployee();
    if(employee){
      const equipment=isSticker && window.CMEquipment?.paper(id,date);
      if(equipment){
        if(equipment.style==='blank')return null;
        return {title:equipment.title,origin:item.object,asset:equipment.number||'行政资产 / 设备警示',
          parts:[{id,ordered:false,rows:equipment.rows}],file:equipment.style==='true'?[id]:[],equipment};
      }
      const parts=item.sheets.map(key=>({
        id:key, ordered:shelf.numbered(key), rows:shelf.active(key,date)
      })).filter(part=>part.rows.length);
      if(parts.length){
        const sheet=CMRulePages[parts[0].id];
        const survey=surveyLabels[id];
        const title=isSticker || survey ? sheet.label : sheet.book;
        return {title, origin:isSlip?item.object:isSticker?'动态贴纸留样':'澄明中心 / 场所最高优先级守则', asset:isSticker?'行政资产 / 随机设备警示贴纸':'', survey, parts, file:item.sheets};
      }
    }
    if(isSlip){
      const [title,front]=shelf.envelope(id);
      return {title,origin:'个人留存 / 行政收件联',parts:[{rows:plain(front)}],file:item.sheets};
    }
    if(!employee)return null;
    const sheet=CMRulePages[id];
    const service=CMClock.service(room,date)?.title || '当前时段无特殊限行事项';
    return {title:sheet.book, origin:'澄明中心 / 场所最高优先级守则',parts:[{rows:plain(service)}],file:[],inactive:true};
  }
  function fillDialog(view,reset=false){
    const key=JSON.stringify(view);
    if(key!==dialogKey||reset){
      dialogKey=key;
      dialog.querySelector('#paperTitle').textContent=view.title;
      dialog.querySelector('.paper-origin').textContent=view.origin;
      body.replaceChildren(...view.parts.map(part=>{
        if(part.id)return shelf.list(part.rows,part.ordered);
        const paragraph=document.createElement('p');
        paragraph.className='paper-service';
        paragraph.textContent=part.rows[0].text;
        return paragraph;
      }));
      if(view.asset){
        const credit=document.createElement('p');
        credit.className='paper-asset-credit';credit.textContent=view.asset;
        body.append(credit);
      }
      if(view.survey){
        const record=document.createElement('details');
        record.className='paper-survey';
        const label=document.createElement('summary'), note=document.createElement('p');
        label.textContent='空间勘查留档 · '+view.survey[0];
        note.textContent=view.survey[1];
        record.append(label,note);body.append(record);
      }
      if(view.equipment)window.CMEquipment.addPaperActions(body,view.equipment.id);
      link.hidden=!view.file.length;
      if(view.file.length)link.href='../handbook.html#'+view.file[0];
      else link.removeAttribute('href');
    }
    if(reset)dialog.scrollTop=0;
  }
  function readItem(item) {
    const view=getCopy(item,window.CMClock?.now());
    if(!view || view.inactive)return;
    openItem=item;
    const newlyReadMentor=view.file[0]==='mentor-slip' && !shelf.owns('mentor-slip');
    for(const id of view.file)shelf.keep(id,view.equipment?.rows);
    fillDialog(view,true);
    if(closing){
      closing=null;
      motion().forEach(animation=>animation.reverse());
    }
    if(!dialog.open)dialog.showModal();
    if(newlyReadMentor && shelf.isEmployee())window.CMEquipment?.keepMentor(body,dialog.querySelector('form button'));
  }
  function clearDialog(){
    openItem=null;dialogKey='';body.replaceChildren();
    dialog.querySelector('#paperTitle').textContent='';
    dialog.querySelector('.paper-origin').textContent='';
    link.hidden=true;link.removeAttribute('href');
  }
  function dismissDialog(){
    closing=null;
    if(dialog.open)dialog.close();
    clearDialog();
  }
  function motion(){
    return dialog.getAnimations({subtree:true}).filter(({animationName})=>
      animationName==='paper-rise'||animationName==='paper-shade');
  }
  function closeDialog(e){
    e.preventDefault();
    if(!dialog.open||closing)return;
    const active=motion().filter(animation=>animation.currentTime>0);
    if(!active.length){dismissDialog();return;}
    active.forEach(animation=>animation.reverse());
    const exit=Promise.allSettled(active.map(animation=>animation.ready.then(()=>animation.finished)));
    closing=exit;
    exit.then(()=>{if(closing===exit)dismissDialog();});
  }
  dialog.querySelector('form').addEventListener('submit',closeDialog);
  dialog.addEventListener('cancel',closeDialog);
  dialog.addEventListener('close',()=>{
    if(!dialog.open){closing=null;clearDialog();}
  });
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(e);
  });

  // Use the rendered close-up as the source of the miniature printing. Both
  // faces of the notice therefore change at the same minute boundary.
  function printSign(button,view) {
    const svgNS='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('preserveAspectRatio','none');
    const lines=[];
    for(const part of view.parts){
      for(const row of part.rows){
        const line=(part.ordered?row.n+'. ':'')+row.text;
        for(let p=0;p<line.length;p+=24)lines.push(line.slice(p,p+24));
      }
    }
    const lineSpacing=lines.length<5?13:9;
    svg.setAttribute('viewBox','0 0 200 '+Math.max(88,37+lines.length*lineSpacing));
    function add(text,x,y,size,weight) {
      const t=document.createElementNS(svgNS,'text');
      t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('font-size',size);
      if(weight)t.setAttribute('font-weight',weight);
      t.textContent=text;svg.append(t);
    }
    add(view.title,9,17,13,'700');
    lines.forEach((text,i)=>add(text,9,34+i*lineSpacing,7.6));
    button.firstElementChild.replaceChildren(svg);
  }
  function refresh() {
    const date=window.CMClock?.now();
    for(const fixture of fixtures){
      const {item,button}=fixture;
      const view=getCopy(item,date),key=JSON.stringify(view);
      if(fixture.key!==key){
        fixture.key=key;
        button.hidden=!view;
        button.disabled=!view || !!view.inactive;
        if(view){
          button.setAttribute('aria-label',item.kind==='slip'?item.object:view.asset?view.asset+' · '+view.title:view.title);
          if(view.equipment)button.dataset.sticker=view.equipment.id;
          if(item.kind!=='slip')printSign(button,view);
        }else{
          button.removeAttribute('aria-label');
          button.firstElementChild.replaceChildren();
        }
      }
      if(dialog.open&&item===openItem){
        if(view)fillDialog(view);
        else dismissDialog();
      }
    }
  }
  shelf.onChange(refresh);
  function install(photo,host) {
    if(host.querySelector('.fixture-layer'))return;
    const layer=document.createElement('div');layer.className='fixture-layer';
    const isRecord=!!document.body.dataset.record;
    items.forEach(item=>{
      const button=document.createElement('button');
      button.type='button';button.className='fixture '+(item.kind||'board');
      button.setAttribute('aria-haspopup','dialog');
      button.style.left=item.x+'%';button.style.top=item.y+'%';button.style.width=item.w+'%';button.style.height=item.h+'%';
      const face=document.createElement('span');face.className='fixture-face';button.append(face);
      button.onclick=()=>readItem(item);
      layer.append(button);fixtures.push({item,button,key:''});
    });
    host.append(layer);refresh();
    if(!isRecord)return;
    const anchor=items[0];
    photo.style.objectPosition=anchor.x+'% '+anchor.y+'%';
    const fit=()=>{
      if(!photo.naturalWidth||!photo.clientHeight)return;
      const scale=Math.max(photo.clientWidth/photo.naturalWidth,photo.clientHeight/photo.naturalHeight);
      const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;
      layer.style.width=w+'px';layer.style.height=h+'px';
      layer.style.left=photo.offsetLeft+(photo.clientWidth-w)*anchor.x/100+'px';
      layer.style.top=photo.offsetTop+(photo.clientHeight-h)*anchor.y/100+'px';
    };
    const observer=new ResizeObserver(fit);
    observer.observe(photo);photo.addEventListener('load',fit);fit();
    releasePhoto=()=>{observer.disconnect();photo.removeEventListener('load',fit);layer.remove();};
  }
  if(document.body.dataset.room){
    const img=document.querySelector('#roomPhoto');
    install(img,img.parentElement);
  } else {
    const host=document.querySelector('.record-main');
    function releaseRecord(){
      releasePhoto?.();releasePhoto=null;fixtures.length=0;
      dismissDialog();
    }
    function attachRecord(){
      const img=host.querySelector(':scope > img');
      if(img)install(img,host);
    }
    document.addEventListener('cmreelchange',e=>{
      if(e.detail.state==='film')attachRecord();
      else releaseRecord();
    });
    attachRecord();
  }
})();

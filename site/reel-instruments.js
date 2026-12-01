(() => {
  'use strict';
  function el(tag,className,text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  }

  function canUse(slug) {
    const reel = CMReels.reels.find(item => item.slug === slug);
    return CMReels.matches(reel) && CM.read().visits.includes(slug);
  }

  function timeStudy(plate) {
    const strip=el('div','time-study');
    const clock=el('div','archive-clock');
    clock.setAttribute('role','img');
    clock.setAttribute('aria-label','卷内墙钟停在九点十七分');
    clock.append(el('i'),el('i'));
    const left=el('div','time-source');
    left.append(clock,el('small','','卷内墙钟'),el('b','','09:17'));
    const right=el('div','time-source ehr');
    const counter=el('time');
    const mark=el('small','','主楼 EHR / 卷内推演');
    const toggle=el('button','','暂停推演');
    toggle.type='button';
    const days=el('span');
    right.append(mark,counter,days,toggle);
    strip.append(left,right); plate.append(strip);
    const epoch=Date.UTC(2021,0,4);
    let accumulated=0, start, tick, paused=true, lastDay=-1;
    const step=850;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function paint() {
      const delta=accumulated+(start===undefined?0:performance.now()-start);
      const day=Math.min(3,Math.floor(delta/step));
      if(day!==lastDay) {
        lastDay=day;
        const value=new Date(epoch+day*86400000).toISOString().slice(0,10);
        counter.dateTime=value;
        counter.textContent=value.replaceAll('-','.');
        days.textContent='主楼工作日 +'+day;
      }
      if(day===3){stop();paused=true;}
      const manual=reduced.matches;
      if (day === 3) toggle.textContent = '重放三日';
      else if (manual) toggle.textContent = '查看下一工作日';
      else if (!paused) toggle.textContent = '暂停推演';
      else toggle.textContent = accumulated ? '继续推演' : '播放三日';
      if(manual || day===3)toggle.removeAttribute('aria-pressed');
      else toggle.setAttribute('aria-pressed',String(!paused));
    }
    function stop() {
      if(start!==undefined)accumulated+=performance.now()-start;
      start=undefined; clearInterval(tick);
    }
    function run() {
      stop();
      if(!reduced.matches&&!document.hidden&&!paused&&canUse('a-04')&&lastDay<3) {
        start=performance.now();
        tick=setInterval(paint,200);
      }
      paint();
    }
    function reset() {
      stop(); accumulated=0; lastDay=-1; paused=true;
      paint();
    }
    function select(index) {
      if (index !== 0 || !canUse('a-04')) return;
      reset();
      if(reduced.matches){accumulated=3*step;paint();return;}
      paused=false; run();
    }
    toggle.addEventListener('click',()=>{
      if(!canUse('a-04'))return;
      if(reduced.matches) {
        accumulated=(lastDay+1)%4*step;
        paint();
        return;
      }
      if(lastDay===3){select(0);return;}
      paused=!paused;run();
    });
    function motionChanged() {stop();paused=true;paint();}
    reduced.addEventListener('change',motionChanged);
    document.addEventListener('visibilitychange',run);
    reset();
    return {select,reset,destroy(){stop();document.removeEventListener('visibilitychange',run);reduced.removeEventListener('change',motionChanged);}};
  }

  function teaStudy() {
    // The annotation is a sibling of the signed paper, never part of the source.
    let note,body,dialog;
    function audit(event) {
      const target=event.target;
      if(!canUse('r-03'))return;
      if(!target.closest('.paper-dialog .paper-body,.record-main .fixture.board'))return;
      dialog=document.querySelector('.paper-dialog');
      if(!dialog)return;
      if(!note?.isConnected) {
        body=dialog.querySelector('.paper-body');body.tabIndex=0;
        note=el('details','tea-audit');
        note.append(el('summary','','审计对读 / 入口条款'),
          el('p','','全文未写明允许进入，亦未覆盖总则第十条禁入令。员工进入该层即已构成违规，仅在层内暂不触发处罚。'));
        body.after(note);
      }
      if(target.closest('.paper-dialog .paper-body'))note.open=true;
    }
    const triggers=['pointerover','focusin','click'];
    triggers.forEach(type=>document.addEventListener(type,audit,true));
    return {destroy(){
      triggers.forEach(type=>document.removeEventListener(type,audit,true));
      note?.remove();body?.removeAttribute('tabindex');
    }};
  }

  // Forty peak readings per second from the isolated ten-second recorder track.
  const waveform='AAAAAAAAAAAAAAAAAAAAAAAAAAATQ0xFVVFHUDorJSEkKRsgFQ8QGA8JCggGBAMDAwIDAkhhemxeV1tVMDInLh0cGBEPDw0JBgoMCwQDAwICAgEBF0xscFyCbl9POzpQOTcuJScZFxgWEBEMDQkGBgQEAwJsbn+HeY5pVkg9NzQxIR0eFxQQDAoIDQsHBQQDAgMCAQFwaqapprSMc1pgVFNMQ0QoJSAaGhYPDg0NCQgHBAMEd5WjhsHLlX50VkxBQC0lIhwdIRgRDw8KCAUEBAQDAwIBAnbPsbfQx6CdemJhWFRKVUQ0NSkcKhoWGBENCwcHBgQDcrLTz73ds5Z1bmdNPDcxKCcdFxoWFwsKBwYHBQQDAgIBASOr5dTZ/7/Oxm9xWGBiXkpYOD4oIhscFRkUCwoJBgUEA0R5wvj6++WosolnXVg6OkIsIiEYFR8fDgwNBgYFBQMDAgMCAQEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
  function pipeStudy(plate, panel) {
    const scope=el('div','reel-scope');
    const legend=el('header');
    const status=el('small','','三轨对齐');
    const trackStatus=CM.reserveText(status,['三轨对齐','CH 03 / 独奏','CH 03 / 待播放'],true);
    legend.append(el('b','','执法仪 / 声纹监看'),status);
    const graph=el('div','scope-graph');
    const keys=el('div','scope-keys');
    ['01','02','03'].forEach(k=>keys.append(el('span','','CH '+k)));
    const canvas=el('canvas');
    canvas.setAttribute('aria-label','三条涉水脚步声轨');
    const audio=el('audio','pipe-audio');
    audio.controls=true;audio.preload='none';audio.inert=true;
    audio.setAttribute('aria-label','第三组涉水脚步单轨回放');
    const interlock=el('ol','reel-slots');
    interlock.hidden=true;
    interlock.setAttribute('aria-label','双端互锁的通电顺序');
    for (const [zone, state] of [['B2 / R-07','核心机房气密门落栓'],['20F / 第七排','书架背板随后通电']]) {
      const step=el('li');
      step.toggleAttribute('data-matched', true);
      step.append(el('small','',zone),el('b','',state));
      interlock.append(step);
    }
    graph.append(keys,canvas);scope.append(legend,graph,audio,interlock);
    panel.append(scope);
    const lamps=el('div','pipe-lamps');lamps.append(el('i'),el('i'));plate.append(lamps);
    const data=Uint8Array.from(atob(waveform),c=>c.charCodeAt(0));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const ctx=canvas.getContext('2d');
    let isolated=false, closed=false, job, last=0;
    function draw(now=0) {
      if(!ctx)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const t=isolated?audio.currentTime:reduced.matches?3:now/1000;
      for(let ch=0;ch<3;ch++){
        const y=h*(ch+.5)/3;
        ctx.strokeStyle=ch===2?'#ccb67d':'#75958e';
        ctx.globalAlpha=isolated&&ch<2?.22:.9;
        ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
        if(isolated&&ch<2)continue;
        ctx.beginPath();
        for(let x=0;x<w;x+=2) {
          const sec=t-(1-x/w)*5+(ch===0?1.51:ch===1?.92:0);
          const i=Math.floor(sec*40);
          const peak=isolated&&(i<0||i>=data.length)?0:data[((i%data.length)+data.length)%data.length];
          const a=(peak/255)*(h/6-1)*(.48+.52*Math.abs(Math.sin((i+x)*7.32)));
          ctx.moveTo(x,y-a);ctx.lineTo(x,y+a);
        }
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    function loop(now){
      if(now-last>=48){draw(now);last=now;}
      job=requestAnimationFrame(loop);
    }
    function refresh(){
      if(closed)return;
      cancelAnimationFrame(job);draw(performance.now());
      if(!document.hidden&&!reduced.matches&&(!isolated||!audio.paused))job=requestAnimationFrame(loop);
    }
    let trackSource;
    function syncSoloVolume(){
      if(trackSource)return;
      const settings=window.ChengmingAudioEngine.getState();
      audio.muted=!settings.soundEnabled;
      audio.volume=settings.volume;
    }
    function connectSolo(){
      const engine=window.ChengmingAudioEngine;
      if(!trackSource && location.protocol!=='file:'){
        const graph=engine.getAudioGraph();
        if(graph){
          trackSource=graph.context.createMediaElementSource(audio);
          trackSource.connect(graph.output);
          audio.muted=false;audio.volume=1;
        }
      }
      syncSoloVolume();
    }
    function visibility(){if(document.hidden)audio.pause();refresh();}
    function stopAudio(){
      audio.pause();if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load();}
      audio.inert=true;
    }
    function reset(){
      stopAudio();isolated=false;interlock.hidden=true;trackStatus.textContent='三轨对齐';refresh();
    }
    function select(i){
      if(!canUse('b-07')){reset();return;}
      if(i===0){reset();interlock.hidden=false;return;}
      interlock.hidden=true;
      isolated=true;trackStatus.textContent='CH 03 / 独奏';audio.inert=false;
      if(!audio.hasAttribute('src'))audio.src='../assets/b07-track03.ogg';
      connectSolo();
      audio.currentTime=0;
      audio.play().catch(()=>{if(isolated)trackStatus.textContent='CH 03 / 待播放';});
      refresh();
    }
    const resize=new ResizeObserver(refresh);resize.observe(canvas);
    audio.addEventListener('play',refresh);audio.addEventListener('pause',refresh);
    audio.addEventListener('seeked',refresh);audio.addEventListener('timeupdate',()=>{if(reduced.matches)draw();});
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('cm:audiochange',syncSoloVolume);
    window.addEventListener('pagehide',stopAudio);
    reduced.addEventListener('change',refresh);refresh();
    return {select,reset,destroy(){
      closed=true;isolated=false;stopAudio();cancelAnimationFrame(job);resize.disconnect();
      audio.removeEventListener('play',refresh);audio.removeEventListener('pause',refresh);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('cm:audiochange',syncSoloVolume);
      trackSource?.disconnect();
      window.removeEventListener('pagehide',stopAudio);
      reduced.removeEventListener('change',refresh);scope.remove();
    }};
  }
  function mount(reel,frame,panel){
    if (!canUse(reel.slug)) return { select(){}, reset(){}, destroy(){} };
    const plate=el('div','reel-aperture');
    frame.insertBefore(plate,panel);
    const signal=el('div','reel-signal');
    const serial=reel.slug.toUpperCase();
    signal.append(el('span','','CM / '+serial),el('span','','FRAME 01 / 02'));
    plate.append(signal,el('i','reel-corner tl'),el('i','reel-corner tr'),el('i','reel-corner bl'),el('i','reel-corner br'));
    let tool;
    if(reel.slug==='w-17')plate.append(el('div','roof-shadow'));
    if(reel.slug==='r-03'){plate.append(el('div','tea-light'));tool=teaStudy();}
    if(reel.slug==='b-07')tool=pipeStudy(plate,panel);
    if(reel.slug==='a-04')tool=timeStudy(plate);
    return {
      select(i){signal.lastChild.textContent='FRAME 02 / 02';tool?.select?.(i);},
      reset(){signal.lastChild.textContent='FRAME 01 / 02';tool?.reset?.();},
      destroy(){tool?.destroy?.();plate.remove();}
    };
  }
  window.CMReelInstruments={mount};
})();

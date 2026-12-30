(async function (M) {
  'use strict';
  const $ = id => document.getElementById(id);
  // The title, guide and route picker use the live 3D scene. Only the
  // descent into the running game needs the painted textures.
  const loading=$('loading');
  let loadError=false;
  const textures=M.art.load((finished,total)=>{
    if(loadError)return;
    $('loadingArc').style.strokeDashoffset=String(1-finished/total);
    $('loadingText').textContent='Loading city  ·  '+finished+' / '+total;
  });
  const store = 'muchineko.save.v2';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(store)) || {}; }
    catch (_) { return {}; }
  };
  const previous=read();
  const native=/MuchinekoApp/.test(navigator.userAgent);
  const sizeControl=$('screenSize');
  const defaultSize=native?85:100;
  const savedScore=n=>Number.isSafeInteger(n)?Math.max(0,n):0;
  const scores=values=>M.courses.map((_,i)=>savedScore(values?.[i]));
  const params=new URLSearchParams(location.search);
  // Pre-layout saves were made on the original rolling routes.
  const prefs={
    sound:previous.sound!==false,
    screenSize:Number.isFinite(previous.screenSize)?
      M.clamp(Math.round(previous.screenSize),+sizeControl.min,+sizeControl.max):defaultSize,
    layout:(params.get('layout')||previous.layout)==='linear'?'linear':'layered',
    linear:scores(previous.linear||previous.best),layered:scores(previous.layered),
    endlessSnacks:{linear:savedScore(previous.endlessSnacks?.linear),
      layered:savedScore(previous.endlessSnacks?.layered)}
  };
  function save() {
    try { localStorage.setItem(store,JSON.stringify(prefs)); } catch (_) {}
  }

  const switches=[$('mapStyle'),$('pausedStyle')];
  function syncLayout(layout){
    for(const group of switches){
      group.classList.toggle('linear',layout==='linear');
      for(const option of group.children)option.setAttribute('aria-pressed',String(option.dataset.layout===layout));
    }
  }
  for(const group of switches){
    for(const [mode,label,path] of [['layered','Layered','M2 3h8m4 0h6M5 8h12M2 13h5m4 0h9'],
      ['linear','Linear','M1 8C4 8 4 2 7 2S10 14 14 14S17 8 21 8']]){
      const button=document.createElement('button');
      button.dataset.layout=mode;
      button.innerHTML='<svg viewBox="0 0 22 16" aria-hidden="true"><path d="'+path+'"/></svg>'+label;
      button.onclick=()=>chooseLayout(mode);
      group.append(button);
    }
  }
  syncLayout(prefs.layout);
  const scene=new M.Scene(prefs.screenSize/100);
  const sfx=new M.Effects(prefs.sound,previous.volume);
  prefs.volume=sfx.levels;
  // Browser autoplay is unlocked by a deliberate activation, even when the
  // first gesture is a tap on the cat or a keyboard shortcut.
  for(const input of ['keydown','pointerdown','touchstart'])document.addEventListener(input,()=>{
    if(sfx.enabled&&(!sfx.ctx||sfx.fading||sfx.ctx.state!=='running'))sfx.unlock();
  },{capture:true,passive:true});
  const overlay=$('overlay'), tap=$('tap'), pause=$('pause');
  const coarse=scene.pointer;
  const canFullscreen=document.fullscreenEnabled && !native;
  const camera=new M.Passage(scene);
  const leaves=new M.Leaves(scene.glass);
  const course=Number(params.get('route'));
  const seed=params.get('seed');
  const fixed=/^\d{1,10}$/.test(seed)&&Number(seed)<4294967296?Number(seed):undefined;
  let run, last=null, accumulator=0, endTimer=0, menu=false;
  let pointer=null, keyHeld=false, record=false, gesture=null;
  const effect=name=>{sfx.unlock();sfx.play(name);};
  const foyer=new M.Foyer(scene,{
    get best(){return prefs[prefs.layout];},effect,
    get ready(){return loading.hidden;},
    waiting(on){if(!loadError)loading.classList.toggle('waiting',on);},
    toggleLayout(){chooseLayout(prefs.layout==='linear'?'layered':'linear');},
    play(index){
      scene.t=foyer.t;
      foyer.close();
      arrive({index,seed:fixed});
    }
  });
  const mixer=new M.Settings(scene,foyer,sfx,prefs,save,()=>{
    scene.zoom=prefs.screenSize/100;
    scene.reframe();
    if(!foyer.visible){
      viewport();
      if(menu)leaves.layout();
      redraw();
    }
  });
  $('loadingBack').onclick=()=>{effect('back');foyer.back();};
  function chooseLayout(mode){
    if(foyer.visible&&foyer.travel!==null||prefs.layout===mode)return;
    prefs.layout=mode;save();syncLayout(mode);
    effect('select');
    if(foyer.visible){foyer.hopAt=foyer.t;foyer.sync();}
    else if(menu&&leaves.page)renderCourses();
    scene.glass.invalidate();
  }
  function viewport(){
    if(run&&scene.bounds)run.viewport(scene.bounds.left,scene.bounds.right);
  }
  function clearInput(){
    keyHeld=false;pointer=null;gesture=null;
    run?.cancelInput();
    foyer.up();
  }
  function hideMenu(){
    if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
    menu=false;overlay.hidden=true;tap.disabled=false;
    if(run?.state==='running')sfx.mix.set(camera.arriving?'run':camera.destination?'rise':'sky');
    pause.hidden=run&&run.state!=='running';
    endTimer=accumulator=0;
    clearInput();
  }
  function arrive(to){
    hideMenu();
    if(to.home){
      sfx.mix.set('title');
      camera.pose(true);
      foyer.open(run.index,true);
      return;
    }
    run=new M.Run(to.index,to.seed,onEvent,to.layout||prefs.layout).approach();
    record=false;pause.hidden=false;
    viewport();
    scene.reset();
    camera.descend();
    run.start();
    if(camera.arriving)sfx.mix.set('run');
    redraw();
  }
  function ascend(to){
    hideMenu();
    sfx.play('wind',run);
    camera.climb(to,run);
    if(camera.u===1&&!camera.recap)arrive(to);
    else redraw();
  }
  function retry(recap=false){
    ascend({index:run.index,seed:run.seed,layout:run.layout,recap,record});
  }
  function onEvent(type,food) {
    scene.event(type,run,food);
    sfx.play(type,run,food);
    if (type==='start') {
      $('status').textContent=run.stage.name+'. Go.';
      tap.setAttribute('aria-label','Tap or swipe up to jump. Hold to jump higher. Swipe down to slide or dive.');
    } else if (type==='won'||type==='lost') {
      endTimer=type==='won'?.72:.26;
      pointer=null; keyHeld=false;
      pause.hidden=true;
      scene.glass.invalidate();
      const value=run.stage.roofs ? (type==='won'?run.snacks:0) : run.distance;
      const best=prefs[run.layout][run.index];
      record=value>best&&best>0;
      const snackRecord=!run.stage.roofs&&run.snacks>prefs.endlessSnacks[run.layout];
      if(snackRecord)prefs.endlessSnacks[run.layout]=run.snacks;
      if(value>best)prefs[run.layout][run.index]=value;
      if(snackRecord||value>best)save();
      $('status').textContent=(type==='won'?'Home.':'You fell.')+' '+run.snacks+' snacks, '+run.distance+' metres.';
    }
  }
  function fillStats(entries) {
    const parent=$('stats'); parent.textContent='';
    for (const [label,value] of entries) {
      const box=document.createElement('span'), small=document.createElement('small');
      small.textContent=label; box.append(small,document.createTextNode(value)); parent.appendChild(box);
    }
  }
  // The portrait shares the title rig, while its clock is independent of
  // the runner, camera and ambient scene. Reuse the same WebGL context.
  const portrait=$('sitting').getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let poseTime=0,portraitAt=-1;
  function paintPortrait(dt=0){
    if(leaves.page||mixer.active||$('summary').hidden)return;
    if(!still.matches)poseTime+=dt;
    const t=poseTime+2.28;
    if(portraitAt>=0&&(still.matches||poseTime-portraitAt<1/30-1e-5))return;
    portraitAt=poseTime;
    const win=run.state==='won';
    const pose={time:t,small:true,force:still.matches,yaw:-.36,look:-.07,tilt:.052+.068*Math.sin(t),
      nod:-.061-.038*Math.cos(t*1.4),blink:win?1:Math.max(0,1-Math.abs(t%4.2-1.8)/.12),
      lean:.02*Math.sin(t*2.05),squat:0,reach:0,lift:0,
      weight:run.weight/100,tail:.087*Math.sin(.94*t)};
    M.groom(pose);
    portrait.clearRect(0,0,204,204);
    foyer.model.draw(portrait,88,192,177,pose);
  }
  function showSummary(immediate=false){
    overlay.setAttribute('aria-labelledby','title');
    const endless=!run.stage.roofs,lost=run.state==='lost',won=run.state==='won';
    const ja=document.createElement('span');
    ja.className='kana';ja.lang='ja';ja.setAttribute('aria-hidden','true');
    ja.textContent=['朝の散歩','電線の上','夕暮れの帰り道','無限'][run.index];
    $('stageName').textContent=run.stage.name+(run.linear?' · Linear':'');
    $('stageName').appendChild(ja);
    $('title').textContent=won?'Home safe':lost?'Missed a roof':'Paused';
    $('go').textContent=won?(run.index===2?'Play endless':'Next route'):lost?'Try again':'Resume';
    $('retry').hidden=lost;
    $('retry').textContent=won?'Replay':'Retry';
    const best=prefs[run.layout][run.index];
    fillStats([['Snacks',run.snacks],['Distance',run.distance+' m'],endless||won?['Best',best+(endless?' m':'')]:['Weight',Math.round(run.weight)+'%']]);
    let hint;
    if(won)hint=record?'A new snack record for this route.':run.index===2?'Home before dark. See how far you can get in Endless.':'You made it across with '+run.snacks+' snacks.';
    else if(lost)hint=record?'A new distance record.':run.weight>60?'A full belly makes jumps shorter. Hold until you clear the gap.':'Jump near the edge and hold to jump higher.';
    else hint=endless?'Food gets rarer as you gain weight. At 90%, new treats stop appearing.':
      (coarse?'Swipe down':'Press ↓ or S')+' to slide or dive. Hold a jump at a red flag to climb higher.';
    const most=prefs.endlessSnacks[run.layout];
    if(endless&&most){
      const note=lost?(record?'New distance record.':'Follow the trail to score more.'):'New treats stop at 90% weight.';
      hint='Best snack score · '+most+'　'+note;
    }
    $('message').textContent=hint;
    leaves.choose(0,immediate);
    if(immediate)poseTime=0;
    portraitAt=-1;paintPortrait();
    if(!coarse)$(immediate?'go':'routes').focus({preventScroll:true});
  }
  function showMenu(){
    if(menu||!run||foyer.visible)return;
    clearInput();
    menu=true;endTimer=0;
    sfx.mix.set(run.state==='won'?'won':'pause');
    pause.hidden=true;tap.disabled=true;
    overlay.hidden=false;
    showSummary(true);
    redraw();
  }
  function select(){
    effect('flip');
    overlay.setAttribute('aria-labelledby','routeTitle');
    renderCourses();
    leaves.choose(1);
    if(!coarse)$('routeList').children[run.index].focus({preventScroll:true});
  }
  function renderCourses(){
    const list=$('routeList');
    M.courses.forEach((course,i)=>{
      const button=list.children[i]||document.createElement('button');
      button.className='route';
      const rank=document.createElement('small'); rank.textContent=i===3?'∞':'0'+(i+1);
      const stat=document.createElement('span'), best=prefs[prefs.layout][i];
      stat.textContent=best?best+(course.roofs?' snacks':' m'):i===run.index?(run.layout===prefs.layout?'New seed':'Play'):'';
      button.replaceChildren(rank,document.createTextNode(course.name),stat);
      button.onclick=()=>{effect('select');ascend({index:i,seed:fixed,layout:prefs.layout});};
      if(!button.parentElement)list.appendChild(button);
    });
  }
  function go(){
    effect('back');
    if(run.state==='won')ascend({index:run.index+1,layout:run.layout});
    else if(run.state==='lost')retry();
    else{hideMenu();redraw();}
  }
  function togglePause(){
    if(foyer.visible||!run)return;
    if(!menu)showMenu();
    else if(leaves.page)showSummary();
    else if(run.state==='running'){hideMenu();redraw();}
    else if(run.state==='lost')retry();
    else ascend({home:true});
  }
  window.muchinekoBack=()=>{
    if(mixer.active){mixer.show(false);return true;}
    if(foyer.visible)return foyer.back();
    togglePause();
    return true;
  };
  function background(){
    clearInput();
    if(!foyer.visible&&run&&!menu&&(run.state==='running'||camera.recap))showMenu();
    sfx.suspend();last=null;accumulator=0;
  }
  window.muchinekoSuspend=background;

  function slide(){
    if(foyer.visible||menu||!run||!camera.arriving||run.state!=='running')return;
    sfx.unlock();run.slide();
  }
  function move(id,x,y){
    if(!gesture||pointer!==id||foyer.visible||menu)return;
    const dy=y-gesture.y;
    const dx=Math.abs(x-gesture.x),span=Math.min(innerWidth,innerHeight);
    if(dy>2&&dy>dx)run.aimSlide();
    const threshold=run.preparing?M.clamp(span*.028,10,18):M.clamp(span*.052,21,34);
    if(Math.abs(dy)<=Math.max(dx*.78,threshold))return;
    gesture=null;
    if(dy<0)run.swipeUp();
    else slide();
  }
  function down(id,x,y){
    if(pointer!==null||menu||endTimer>0)return;
    if(foyer.visible){pointer=id;foyer.down();return;}
    if(!run||!camera.arriving||run.state!=='running')return;
    pointer=id;gesture=x===undefined?null:{x,y};sfx.unlock();
    if(gesture)run.touch();else run.press();
  }
  function up(id,cancelled=false){
    if(pointer!==id)return;
    pointer=null;gesture=null;
    if(foyer.visible)foyer.up();
    else if(run){if(cancelled)run.cancelInput();else run.release();}
  }
  if ('PointerEvent' in window) {
    tap.addEventListener('pointerdown',e=>{
      if (e.button!==0 || !e.isPrimary) return;
      e.preventDefault();
      try { tap.setPointerCapture(e.pointerId); } catch (_) {}
      down(e.pointerId,e.clientX,e.clientY);
    });
    tap.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY));
    // A short flick can reach pointerup before the first move event.
    tap.addEventListener('pointerup',e=>{
      move(e.pointerId,e.clientX,e.clientY);up(e.pointerId);
    });
    for(const event of ['pointercancel','lostpointercapture'])
      tap.addEventListener(event,e=>up(e.pointerId,true));
    tap.addEventListener('click',e=>{ if (e.detail===0) { down(-2); up(-2); } });
  } else {
    tap.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];down(t.identifier,t.clientX,t.clientY);},{passive:false});
    tap.addEventListener('touchmove',e=>{const t=e.changedTouches[0];move(t.identifier,t.clientX,t.clientY);},{passive:true});
    tap.addEventListener('touchend',e=>{
      const t=e.changedTouches[0];move(t.identifier,t.clientX,t.clientY);up(t.identifier);
    });
    tap.addEventListener('touchcancel',e=>up(e.changedTouches[0].identifier,true));
    tap.addEventListener('mousemove',e=>move(-1,e.clientX,e.clientY));
    tap.addEventListener('mousedown',e=>down(-1,e.clientX,e.clientY)); window.addEventListener('mouseup',()=>up(-1));
  }
  tap.addEventListener('contextmenu',e=>e.preventDefault());
  pause.onclick=$('flightNote').onclick=()=>{effect('pause');togglePause();};
  $('go').onclick=go;
  $('routes').onclick=select;
  $('back').onclick=()=>{effect('back');showSummary();};
  $('retry').onclick=()=>{effect('button');retry();};
  $('home').onclick=()=>{effect('button');ascend({home:true});};
  $('full').hidden=!canFullscreen;
  $('full').onclick=async ()=>{
    effect('select');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (_) { $('full').hidden=true; }
  };
  document.addEventListener('fullscreenchange',()=>{
    $('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');
  });
  const jumpKeys=['Space','ArrowUp','KeyW','Enter'];
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||mixer.key(e))return;
    if(foyer.visible){
      if(!e.repeat&&foyer.key(e))e.preventDefault();
      return;
    }
    if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();if(!e.repeat){effect(menu?'back':'pause');togglePause();}
    }else if(e.code==='KeyR'&&(!menu||!leaves.page)){
      e.preventDefault();if(!e.repeat){effect('button');retry();}
    }else if(!menu&&(e.code==='ArrowDown'||e.code==='KeyS')){
      e.preventDefault();if(!e.repeat)slide();
    }else if(jumpKeys.includes(e.code)){
      if(menu||((e.target===pause||e.target===$('flightNote'))&&(e.code==='Space'||e.code==='Enter')))return;
      e.preventDefault();
      if(!e.repeat&&!keyHeld){keyHeld=true;down('key');}
    }
  });
  document.addEventListener('keyup',e=>{
    if(jumpKeys.includes(e.code)){keyHeld=false;up('key');if(foyer.visible)foyer.up();}
  });
  window.addEventListener('blur',background);
  window.addEventListener('focus',()=>{if(!document.hidden&&sfx.ctx&&sfx.fading)sfx.unlock();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)background();});
  window.addEventListener('pagehide',background);
  function redraw(dt=0){
    if(!scene.bounds)return;
    if(foyer.visible){foyer.frame(dt);return;}
    if(!run)return;
    camera.pose(menu);
    scene.render(run,dt,menu,camera.lift);
  }
  function rescale(){
    const portrait=scene.portrait;
    scene.resize();
    if(scene.portrait!==portrait)clearInput();
    if(foyer.visible)foyer.resize();
    else viewport();
    if(menu)leaves.layout();
    redraw();
  }
  window.addEventListener('resize',rescale);
  if(window.visualViewport)window.visualViewport.addEventListener('resize',rescale);
  function tick(now){
    if(loadError)return;
    requestAnimationFrame(tick);
    if(document.hidden)return;
    const frame=last===null?0:M.clamp((now-last)/1000,0,.075);
    last=now;
    mixer.tick(frame);
    if(foyer.visible){
      if(!mixer.open&&(foyer.returning||foyer.travel===null))sfx.mix.set('title');
      foyer.frame(frame);return;
    }
    if(menu){leaves.tick(frame);paintPortrait(frame);scene.glass.refresh();return;}
    if(endTimer>0){
      endTimer=Math.max(0,endTimer-frame);
      if(endTimer<=0){
        if(run.state==='lost')retry(true);else showMenu();
        return;
      }
    }
    if(camera.moving){
      const wasArriving=camera.arriving;
      const destination=camera.advance(frame);
      if(!wasArriving&&camera.arriving&&!destination)sfx.play('touchdown',run);
      if(destination){arrive(destination);return;}
    }
    if(camera.arriving&&run.state==='running'){
      sfx.mix.altitude(run.viewY);
      accumulator+=frame;
      while(accumulator+1e-10>=M.STEP){
        run.step();scene.fx.trace(run);accumulator-=M.STEP;
      }
    }
    redraw(frame);
  }
  foyer.open(Number.isInteger(course)&&M.courses[course]?course:0);
  loading.classList.add('preparing');
  if(document.fonts){
    Promise.all([document.fonts.load('500 14px Zen','むちねこ'),document.fonts.load('500 14px Space'),document.fonts.load('400 16px Space')])
      .then(()=>{scene.glass.invalidate();if(menu)leaves.layout();redraw();}).catch(()=>{});
  }
  requestAnimationFrame(tick);
  try {
    await textures;
    scene.prepareBackdrop();
    loading.hidden=true;
  } catch(error) {
    loadError=true;
    console.error(error);
    loading.className='failed';
    $('loadingText').textContent='Tap to reload';
    loading.onclick=()=>location.reload();
    loading.setAttribute('role','button');
    loading.tabIndex=0;
    loading.focus({preventScroll:true});
    loading.onkeydown=event=>{
      event.stopPropagation();
      if(['Space','Enter'].includes(event.code))location.reload();
    };
    return;
  }
  if (!native && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
})(window.Muchi);

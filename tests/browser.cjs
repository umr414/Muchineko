/* Smoke-test the packaged/offline web game and touch controls in a fresh profile.
 * Only the display clock is stepped manually. All inputs pass through the page. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const makeServer=require('../tools/serve.cjs');
const root=path.resolve(__dirname,'..'),capture=path.join(root,'.work','browser');
fs.mkdirSync(capture,{recursive:true});
const errors=[];
async function surface(browser,options={}) {
  const c=await browser.newContext({viewport:{width:900,height:405},deviceScaleFactor:1,hasTouch:true,isMobile:true,...options});
  const page=await c.newPage();
  page.on('pageerror',err=>errors.push(err.toString()));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await page.addInitScript(()=>{
    let q=[],t=1000;
    Object.defineProperty(performance,'now',{value:()=>t});
    window.requestAnimationFrame=fn=>q.push(fn);
    window.framesForTest=(n,dt=1000/60)=>{
      for(let i=0;i<n;i++) {
        const group=q;q=[];t+=dt;group.forEach(fn=>fn(t));
      }
    };
  });
  return page;
}
async function load(page,url) {
  await page.goto(url,{timeout:90000});
  await page.locator('#loading').waitFor({state:'hidden',timeout:90000});
  const r=await page.evaluate(async()=>{
    await document.fonts.ready;
    const scene=Muchi.Scene.prototype, render=scene.render;
    const audio=Muchi.Effects.prototype,play=audio.play;
    audio.play=function(...args){window.audio=this;return play.apply(this,args);};
    scene.render=function(g,dt,menu,lift){
      if(window.activeRun!==g){
        window.attempt=(window.attempt||0)+1;
        window.startAt=null;
      }
      window.activeRun=g;
      window.lift=lift;
      if(!lift&&window.startAt===null)window.startAt=g.time;
      const [x,y]=Muchi.sky.sunAt(g,this.bounds);
      if(Math.abs(x-(this.bounds.left+this.bounds.right)/2)>.001||
         Math.abs(y-(this.bounds.top+this.bounds.bottom)/2)>.001)throw Error('Sun moved.');
      return render.call(this,g,dt,menu,lift);
    };
    const foyer=Muchi.Foyer.prototype,draw=foyer.frame;
    foyer.frame=function(dt){window.front=this;return draw.call(this,dt);};
    framesForTest(31,1000/15);
    const ctx=document.querySelector('#scene').getContext('2d');
    const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
    let whites=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===255&&pixels[i+2]===255)whites++;
    return {whites,art:Object.keys(Muchi.art.textures).length,gpu:front.model.gpu,
      title:front.visible&&front.intro===1&&document.querySelector('#begin').style.opacity==='1',
      weight:document.querySelector('#meterText [lang=ja]').textContent,
      fonts:document.fonts.check('500 14px Zen','むちねこ体重')&&document.fonts.check('400 16px Space')};
  });
  assert.equal(r.art,12);assert(r.fonts);assert(r.whites>120,'true white fur');
  assert.equal(r.weight,'体重');assert(r.title);
  return r;
}
const advance=(p,n,ms=1000/60)=>p.evaluate(([a,b])=>framesForTest(a,b),[n,ms]);
const time=(p,ms)=>advance(p,Math.ceil(ms/70),ms/Math.ceil(ms/70));
const state=p=>p.evaluate(()=>{const g=window.activeRun;return {
  x:g.x,y:g.y,time:g.time,roof:g.lastRoof,seed:g.seed,status:g.state,index:g.index,
  weight:g.weight,snacks:g.snacks,lane:g.platform.lane,tier:g.platform.tier,layout:g.layout,
  skid:g.skid,held:g.held,view:g.viewY,
  lift:window.lift,attempt:window.attempt,flat:g.time-window.startAt,ground:!!g.roof
};});
const until=(p,t)=>p.evaluate(target=>{
  for(let i=0;i<300&&activeRun.time+1e-5<target;i++){
    framesForTest(1,Math.min(66.666667,1000*(target-activeRun.time)));
  }
  if(Math.abs(activeRun.time-target)>.01)throw Error('Run clock is '+activeRun.time+' at target '+target);
},t);
const use=async(p,selector)=>{
  const r=await p.locator(selector).boundingBox();
  assert(r&&r.width&&r.height,'Missing '+selector);
  await p.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.5);
};
const shot=(p,name)=>p.screenshot({path:path.join(capture,name+'.png')});
const click=(p,id)=>p.evaluate(sel=>document.querySelector(sel).click(),id);
async function menuLayout(p){
  await time(p,540);
  const r=await p.evaluate(()=>{
    const rect=id=>document.querySelector(id).getBoundingClientRect();
    const actions=[...document.querySelectorAll('.actions button:not([hidden])')].map(b=>b.getBoundingClientRect());
    const panel=rect('#panel'),content=document.querySelector('#panel');
    return {fits:panel.left>=0&&panel.right<=innerWidth+.5&&panel.top>=0&&panel.bottom<=innerHeight+.5,
      noOverflow:content.scrollWidth<=content.clientWidth+1,scroll:content.scrollHeight-content.clientHeight,
      space:actions.every((v,i)=>i===0||v.left>=actions[i-1].right+7)};
  });
  assert(r.fits&&r.space&&r.noOverflow,JSON.stringify(r));
  return r;
}
async function checkButtons(p,selector){
  const result=await p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(el=>el.offsetWidth>0&&el.style.opacity!=='0').map(el=>{
    const r=el.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    const txt=el.querySelector('span:not(.stop)');
    return {name:el.id||el.textContent,inside:r.left>=-.5&&r.right<=innerWidth+.5&&r.top>=-.5&&r.bottom<=innerHeight+.5,
      hit:el.contains(hit),room:!txt||txt.scrollWidth<=txt.clientWidth+2||txt.clientWidth===0};
  }),selector);
  for(const b of result)assert(b.inside&&b.hit&&b.room,JSON.stringify(b));
}
async function widescreen(browser,url){
  const p=await surface(browser,{viewport:{width:960,height:432},deviceScaleFactor:2.5});
  await load(p,url);
  const result=await p.evaluate(()=>{
    const get=id=>document.getElementById(id);
    get('game').style.paddingLeft='46px';
    window.dispatchEvent(new Event('resize'));framesForTest(3);
    return {bounds:[get('scene').width,get('scene').height],left:get('begin').getBoundingClientRect().left};
  });
  assert.deepEqual(result.bounds,[2400,1080]);assert(result.left>46);
  await use(p,'#begin');await time(p,2870);
  assert.equal((await state(p)).status,'running');
  const hud=await p.evaluate(()=>{const label=document.querySelector('#meterText');
    return {left:document.querySelector('#weightLens').getBoundingClientRect().left,
      clipped:label.scrollWidth>label.clientWidth,band:Muchi.glass().h};
  });
  assert(hud.left>46&&!hud.clipped&&hud.band<150);
  await use(p,'#pause');await menuLayout(p);
  assert.equal(await p.locator('#title').textContent(),'Paused');
  await use(p,'#routes');await time(p,510);await use(p,'.route:nth-child(3)');await time(p,3200);
  await use(p,'#pause');
  assert.equal(await p.locator('#stageName').textContent(),'Home by dusk夕暮れの帰り道');
  await p.context().close();
  console.log('2400 × 1080 display, camera cutout, touch targets and Japanese captions passed.');
}
async function title(p){
  await shot(p,'title');
  await use(p,'#mapBtn');await time(p,185);
  await p.keyboard.press('h');await time(p,144);
  await p.keyboard.press('r');await time(p,810);
  assert.equal(await p.evaluate(()=>front.page),1);
  await use(p,'#coursePicker button:nth-child(2)');await time(p,810);await shot(p,'routes');
  await use(p,'#mapStyle button:nth-child(2)');await time(p,230);
  assert(await p.evaluate(()=>document.querySelector('#mapStyle').classList.contains('linear')));
  await p.keyboard.press('l');await time(p,260);
  assert.equal(await p.locator('#mapStyle button:first-child').getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>front.index),1);
  await p.keyboard.press('ArrowUp');await time(p,805);
  assert.equal(await p.evaluate(()=>front.index),0);
  await use(p,'#helpBtn');await time(p,771);
  await p.mouse.move(598,100);await p.mouse.down();await time(p,194);
  assert(await p.evaluate(()=>front.pressed&&front.practice>42));
  await p.mouse.up();await time(p,800);
  assert(await p.evaluate(()=>!front.pressed&&!front.practice));
  await use(p,'#guidePicker button:nth-child(2)');await time(p,550);await shot(p,'snacks');
  await use(p,'#guidePicker button:nth-child(3)');await time(p,550);
  assert.match(await p.locator('#guideText').textContent(),/barriers/);
  await p.keyboard.press('Escape');await time(p,800);
  await use(p,'#begin');await time(p,505);
  assert(await p.evaluate(()=>front.visible&&front.travel>.4));
  assert(await p.evaluate(()=>muchinekoBack()));await time(p,637);
  assert(await p.evaluate(()=>front.visible&&front.travel===null&&front.page===0));
  assert(!await p.evaluate(()=>muchinekoBack()));
  await p.waitForFunction(()=>audio.mix.mode==='title'&&audio.mix.tracks.every(t=>t.ready)&&
    audio.mix.tracks[0].volume.value>.60&&audio.mix.tracks[1].volume.value>.14,null,{polling:60,timeout:9000});
  await p.evaluate(()=>{window.loopSources=audio.mix.tracks.map(t=>t.source);});
}
async function play(p){
  await use(p,'#begin');await time(p,1370);
  assert((await state(p)).lift>.9);
  await shot(p,'sky');
  assert.equal(await p.evaluate(()=>audio.mix.mode),'sky');
  await time(p,1040);
  assert((await state(p)).lift>0);
  assert.equal(await p.evaluate(()=>audio.mix.mode),'run');
  await p.keyboard.press('p');await p.keyboard.press('p');
  assert.equal(await p.evaluate(()=>audio.mix.mode),'run','resume during the last part of descent');
  await time(p,640);
  const a=await state(p);
  assert.equal(a.status,'running');assert.equal(a.seed,42);assert.equal(a.roof,0);assert(a.ground&&!a.lift);
  await p.waitForFunction(()=>window.audio?.mix.tracks.every(t=>t.ready),null,{polling:100,timeout:12000});
  const mix=await p.evaluate(()=>({mode:audio.mix.mode,sources:audio.mix.tracks.map(t=>[t.source.loop,t.source.buffer.duration])}));
  assert.equal(mix.mode,'run');
  assert(mix.sources.every(([loop,duration],i)=>loop&&Math.abs(duration-[84,33.75][i])<.09));
  await until(p,1.85);await shot(p,'first-roof');
  await p.touchscreen.tap(452,226);await advance(p,13);
  const short=await state(p);assert(!short.held&&!short.ground);
  await use(p,'#pause');assert.equal(await p.locator('#title').textContent(),'Paused');
  await menuLayout(p);await shot(p,'pause');
  await advance(p,12);assert.equal((await state(p)).x,short.x);
  assert.equal(await p.evaluate(()=>audio.mix.mode),'pause');
  await p.waitForFunction(()=>audio.mix.filter.frequency.value<1600&&audio.mix.tracks[0].volume.value<.24,null,{polling:40});
  await use(p,'#sound');assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Enable sound');
  await p.waitForFunction(()=>audio.ctx.state==='suspended'&&audio.master.gain.value<.02,null,{polling:40,timeout:3500});
  await use(p,'#sound');
  await p.waitForFunction(()=>audio.ctx.state==='running'&&audio.master.gain.value>.60,null,{polling:40,timeout:3500});
  assert(await p.evaluate(()=>audio.mix.tracks.every((t,i)=>t.source===loopSources[i])),'loop continuity');
  await use(p,'#sound');
  console.log('Music and city fades, interrupted descent, pause filter, master mute and loop continuity passed.');
  await use(p,'#routes');await time(p,155);await p.keyboard.press('Escape');await time(p,141);
  await click(p,'#routes');await time(p,520);assert.equal(await p.locator('.route').count(),4);
  await use(p,'#back');await time(p,526);
  await use(p,'#retry');await time(p,3100);
  assert.equal((await state(p)).seed,a.seed);
  await until(p,1.85);await p.mouse.move(343,281);await p.mouse.down();await advance(p,13);
  const held=await state(p);assert(held.held&&held.y<short.y-17,'longer hold rises higher');
  await p.mouse.up();await advance(p,1);assert(!(await state(p)).held);
  await p.keyboard.press('r');await time(p,3200);
  await until(p,1.48);await p.keyboard.press('s');await time(p,146);
  assert((await state(p)).skid>.29);await shot(p,'slide');
  await until(p,2.9);
  await p.mouse.move(251,221);await p.mouse.down();await time(p,58);
  await p.mouse.move(258,302);await p.mouse.up();await time(p,123);
  const swipe=await state(p);assert(swipe.ground&&!swipe.held&&swipe.skid>.18,'downward swipe');
  await until(p,5.7);
  const start=await state(p);assert(start.flat>=5&&start.ground&&!start.roof);
  await p.keyboard.down('Space');await advance(p,14);await shot(p,'crossing');
  await advance(p,13);await p.keyboard.up('Space');await until(p,7.25);
  assert.equal((await state(p)).roof,1);
  for(const at of [8.06,9.12,10.55,11.59]){
    await until(p,at);await p.keyboard.down('Space');await time(p,535);await p.keyboard.up('Space');
    if(at===8.06){await until(p,8.99);assert.equal((await state(p)).lane,'stair');await shot(p,'climb');}
    if(at===9.12){await until(p,10.14);assert.equal((await state(p)).tier,1);}
  }
  await until(p,12.65);assert.equal((await state(p)).tier,0);await shot(p,'upper');
  await until(p,13.65);assert.equal((await state(p)).tier,2);await shot(p,'catch');
  await until(p,14.34);assert.equal((await state(p)).tier,3);await shot(p,'lower');
  await p.keyboard.press('ArrowDown');await until(p,14.63);
  assert.equal(await p.evaluate(()=>activeRun.hits),0);
  await shot(p,'smash');
  await p.evaluate(()=>muchinekoSuspend());assert.equal(await p.locator('#title').textContent(),'Paused');
  assert(await p.evaluate(()=>muchinekoBack()));await advance(p,2);assert(await p.locator('#overlay').isHidden());
  await p.keyboard.press('p');await click(p,'#routes');await time(p,515);
  await use(p,'.route:nth-child(3)');await time(p,3100);
  const dusk=await state(p);assert.equal(dusk.index,2);
  const toRecap=async()=>p.evaluate(()=>{
    for(let i=0;i<240;i++){
      if(activeRun.state==='lost'&&window.lift>.999&&!document.querySelector('#flightNote').hidden)return;
      framesForTest(1,65);
    }
    throw Error('No high-cloud recap');
  });
  await toRecap();
  const missed=await state(p);
  assert.equal(missed.status,'lost');assert(missed.lift>.95);
  await shot(p,'recap');await use(p,'#flightNote');await time(p,385);
  assert.equal(await p.locator('#title').textContent(),'Missed a roof');
  await click(p,'#go');await time(p,2290);
  const next=await state(p);assert.equal(next.seed,dusk.seed);assert.equal(next.attempt,dusk.attempt+1);
  await toRecap();
  assert((await state(p)).lift>.97,'automatic camera climb');
  await time(p,3330);
  const again=await state(p);
  assert.equal(again.seed,next.seed);assert.equal(again.attempt,next.attempt+1);
  assert(again.ground&&!again.lift&&again.status==='running'&&again.roof===0);
  await use(p,'#pause');await click(p,'#home');await time(p,2520);
  assert(await p.evaluate(()=>front.visible&&front.page===0&&!front.returning));
  await use(p,'#loopBtn');await time(p,2930);assert.equal((await state(p)).index,3);
  await use(p,'#pause');await use(p,'#routes');await time(p,515);
  await use(p,'#pausedStyle button:last-child');await use(p,'.route:last-child');await time(p,3210);
  assert.equal((await state(p)).layout,'linear');assert.equal((await state(p)).index,3);
  await p.keyboard.press('r');await time(p,3200);
  assert.equal((await state(p)).layout,'linear');
  await until(p,5.69);
  await p.keyboard.down('Space');await time(p,508);await p.keyboard.up('Space');await until(p,7.5);
  await shot(p,'linear');assert.equal((await state(p)).lane,'both');
}
async function main(){
  const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
  const server=makeServer();
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const address='http://127.0.0.1:'+server.address().port+'/?seed=42';
    const p=await surface(browser);
    await load(p,address);
    await title(p);
    console.log('Intro, fast navigation, choices, practice and interrupted launch passed.');
    await play(p);
    console.log('Touch, hold, keyboard, pause, retry, routes, landing, fall and back controls passed.');
    await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{polling:100});
    await p.context().setOffline(true);
    await load(p,address);

    assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Enable sound');
    assert.equal(await p.locator('#mapStyle button:last-child').getAttribute('aria-pressed'),'true');
    console.log('Cached web build and saved preferences loaded offline.');
    await p.context().close();

    await widescreen(browser,address);
    const local=pathToFileURL(path.join(root,'dist','Muchineko.html')).href+'?seed=42';
    const standalone=await surface(browser,{reducedMotion:'reduce'});
    const requests=[];
    standalone.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    await standalone.context().setOffline(true);
    await load(standalone,local);
    for(const [width,height] of [[900,405],[740,360],[568,320],[360,800],[320,568],[446,597],[768,1024],[960,540],[1280,720],[1024,768],[390,390]]) {
      await standalone.setViewportSize({width,height});
      await standalone.evaluate(()=>window.dispatchEvent(new Event('resize')));
      await advance(standalone,3);
      const label=width+'x'+height;
      await shot(standalone,'start-'+label);
      await checkButtons(standalone,'.navBtn');
      await click(standalone,'#mapBtn');await advance(standalone,1);
      await checkButtons(standalone,'#coursePicker button,#mapStyle button,#begin,#helpBtn,#mapBtn');
      await shot(standalone,'routes-'+label);
      await click(standalone,'#helpBtn');await advance(standalone,1);
      await checkButtons(standalone,'#guidePicker button,#begin,#helpBtn,#mapBtn');
      await shot(standalone,'guide-'+label);
      await click(standalone,'#begin');await advance(standalone,3);
      await click(standalone,'#pause');
      const layout=await menuLayout(standalone);
      await shot(standalone,'menu-'+label);
      console.log(label,'menu overflow',layout.scroll);
      await click(standalone,'#home');await advance(standalone,3);
    }
    await standalone.setViewportSize({width:900,height:405});
    await standalone.touchscreen.tap(450,240);await time(standalone,1200);
    assert.equal((await state(standalone)).roof,0);assert((await state(standalone)).ground);
    await standalone.waitForFunction(()=>window.audio?.mix.tracks.every(t=>t.ready),null,{polling:100,timeout:12000});
    assert.deepEqual(requests,[]);await standalone.context().close();
    console.log('Single HTML file worked offline. No outgoing web requests.');
    const desktop=await surface(browser,{viewport:{width:1440,height:810},hasTouch:false,isMobile:false});
    const desk=await load(desktop,local+'&softcat=1&lite=1');
    assert(!desk.gpu);await desktop.keyboard.press('Space');await time(desktop,3100);
    assert.equal((await state(desktop)).status,'running');
    await desktop.context().close();
    assert.deepEqual(errors,[]);
    console.log('Desktop software fallback passed. No JavaScript or resource errors.');
  }finally{server.close();await browser.close();}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1;});

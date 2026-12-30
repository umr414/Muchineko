'use strict';
// The mixer uses real touch targets and the real audio clock. Only the scene clock is stepped.
const assert=require('node:assert/strict');
const suite=require('./surface.cjs');
suite(async({page:p,move,size,load,tap,shot})=>{
 const val=sel=>p.locator(sel).inputValue();
 const shown=()=>p.locator('#mixPanel').isVisible();
 const check=async()=>{
   const geometry=await p.evaluate(()=>{
     const box=document.querySelector('#mixPanel'),r=box.getBoundingClientRect();
     const inside=[...box.querySelectorAll('button,input')].every(el=>{
       const b=el.getBoundingClientRect();
       const hit=document.elementFromPoint(b.left+b.width*.5,b.top+b.height*.5);
       return el.contains(hit)&&b.left>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5;
     });
     return {inside,overflow:box.scrollWidth-box.clientWidth,bottom:r.bottom<=innerHeight+.5,
       lens:Muchi.glass().lenses.some(l=>l.node.id==='mixPanel'),paused:window.run?.time};
   });
   assert(geometry.inside&&geometry.overflow<=1&&geometry.bottom&&geometry.lens,JSON.stringify(geometry));
 };
 await shot('controls-title');await tap('#settings');await move(440);await check();await shot('mix-title');
 assert.equal(await val('#screenSize'),'100');
 assert.equal(await val('#musicLevel'),'85');assert.equal(await val('#effectsLevel'),'60');
 const wait=fn=>p.waitForFunction(fn,null,{polling:65,timeout:15000});
 await wait(()=>fx.mix.tracks.every(t=>t.ready)&&fx.ctx.state==='running');
 assert.equal(await p.evaluate(()=>fx.mix.mode),'run');
 await p.evaluate(()=>{window.loops=fx.mix.tracks.map(t=>t.source)});
 await p.locator('#musicLevel').focus();await p.keyboard.press('Home');
 await wait(()=>fx.channels.music.gain.value<.00001&&Math.abs(fx.channels.effects.gain.value-.36)<.00001);
 await p.keyboard.press('End');await p.keyboard.press('ArrowLeft');
 assert.equal(await val('#musicLevel'),'99');
 const r=await p.locator('#effectsLevel').boundingBox();
 await p.touchscreen.tap(r.x+r.width*.33,r.y+r.height*.5);
 assert(Math.abs(Number(await val('#effectsLevel'))-32)<=2);
 await p.locator('#effectsLevel').focus();await p.keyboard.press('Home');
 await wait(()=>fx.channels.effects.gain.value<.00001&&fx.channels.music.gain.value>1.95);
 assert.equal(await p.evaluate(()=>window.run),undefined);
 await tap('#mixMute');await wait(()=>fx.ctx.state==='suspended');
 await tap('#mixMute');await wait(()=>fx.ctx.state==='running');
 assert(await p.evaluate(()=>fx.mix.tracks.every((t,i)=>t.source===loops[i])));
 for(const [w,h] of [[568,320],[384,854],[320,568],[390,390],[760,360],[960,432]]){
   await size(w,h);await check();if(w===384)await shot('mix-portrait');
 }
 await p.keyboard.press('Escape');await move(400);assert(!await shown());
 await load();await tap('#settings');await move(400);
 assert.equal(await val('#musicLevel'),'99');assert.equal(await val('#effectsLevel'),'0');
 assert.equal(await p.evaluate(()=>fx.channels.effects.gain.value),0);
 await tap('#mixClose');await move(400);await tap('#begin');await move(3100);await tap('#pause');await move(480);
 await shot('controls-pause');const time=await p.evaluate(()=>run.time);
 assert.equal(await p.evaluate(()=>fx.mix.mode),'pause');
 await tap('#settings');await move(400);await check();await shot('mix-pause');
 assert.equal(await p.evaluate(()=>fx.mix.mode),'run');
 await p.locator('#effectsLevel').focus();await p.keyboard.press('End');await p.keyboard.press('ArrowDown');
 assert.equal(await val('#effectsLevel'),'99');
 assert.equal(await p.evaluate(()=>run.time),time);
 await p.evaluate(()=>muchinekoBack());await move(450);
 assert.equal(await p.evaluate(()=>fx.mix.mode),'pause');assert.equal(await p.evaluate(()=>run.time),time);
 assert(!await shown());
 await tap('#settings');await move(115);await p.keyboard.press('Escape');await move(420);assert(!await shown());
 await tap('#go');await move(310);assert((await p.evaluate(()=>run.time))>time);
 console.log('Sound settings passed. Two isolated faders, live preview, master mute, mobile layouts, keyboard, saved levels and uninterrupted pause.');
}).catch(e=>{console.error(e);process.exitCode=1});

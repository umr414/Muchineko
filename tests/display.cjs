'use strict';
const assert=require('node:assert/strict');
const suite=require('./surface.cjs');

suite(async({page:p,load,tap,move,size,shot})=>{
  const state=()=>p.evaluate(()=>{
    const s=foyer.scene;
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    return {width:s.bounds.right-s.bounds.left,zoom:s.zoom,scale:s.scale,
      hud:rect('weightLens').width,gap:rect('scoreLens').left-rect('weightLens').right,
      time:window.run?.time,paused:!document.getElementById('overlay').hidden,
      portrait:s.portrait};
  });
  const slider=p.locator('#screenSize');
  const settings=async()=>{await tap('#settings');await move(500)};
  const close=async()=>{await tap('#mixClose');await move(500)};
  const change=async key=>{await slider.focus();await p.keyboard.press(key);await move(100)};
  const gesture=async(dy,wait=16)=>{
    await p.mouse.move(458,212);await p.mouse.down();
    await move(wait);await p.mouse.move(459,212+dy);await p.mouse.up();await move(88);
  };

  assert.equal((await state()).zoom,.85);
  const title=await p.locator('#begin').boundingBox();
  await settings();
  assert.equal(await slider.inputValue(),'85');
  await change('Home');assert.equal((await state()).zoom,.65);
  await close();assert.deepEqual(await p.locator('#begin').boundingBox(),title);
  await load();assert.equal((await state()).zoom,.65);
  await tap('#begin');await move(3100);
  await p.evaluate(()=>{
    window.actions=[];
    const on=run.onEvent;
    run.onEvent=(name,...args)=>{if(['jump','slide','dive'].includes(name))actions.push(name);on(name,...args)};
  });
  await gesture(-68);assert.deepEqual(await p.evaluate(()=>[actions,run.cut]),[['jump'],false]);
  await move(1050);
  await gesture(69);assert.deepEqual(await p.evaluate(()=>actions),['jump','slide']);
  await move(780);
  const small=await state();
  assert(!small.paused&&small.gap>0);
  await tap('#pause');await move(410);
  const time=(await state()).time;
  await settings();await change('End');
  assert.equal((await state()).zoom,1.15);
  await size(360,800);await move(120);
  assert.equal((await state()).time,time);
  assert.equal(await slider.inputValue(),'115');
  await close();await tap('#go');await move(250);
  const tall=await state();
  assert(tall.portrait&&tall.time>time&&tall.gap>0);
  await shot('vertical-run');
  await size(800,360);
  const large=await state();
  assert(!large.portrait&&large.time>tall.time&&!large.paused);
  assert(large.width<small.width&&large.hud>small.hud);
  assert(Math.abs(large.scale/small.scale-115/65)<.001);
  await p.touchscreen.tap(411,190);await move(86);
  assert.deepEqual(await p.evaluate(()=>[actions,run.cut]),[['jump','slide','jump'],true]);
  await load();assert.equal((await state()).zoom,1.15);
  console.log('Zoom, HUD, settings persistence, in-run rotations, tap and both swipes passed.');
},{viewport:{width:800,height:360},userAgent:'Mozilla/5.0 (Linux; Android 14) Mobile MuchinekoApp/1'})
  .catch(e=>{console.error(e);process.exitCode=1});

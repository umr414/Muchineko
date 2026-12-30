'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const M={...require('../web/game.js'),palette:require('../web/palette.js'),ink:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../web/flair.js'),'utf8'),{window:{Muchi:M}});

function start(reduced=false){
  const fx=new M.Flair({matches:reduced});
  const g=new M.Run(0,42,(name,value)=>fx.event(name,g,value)).approach();
  g.start();
  let elapsed=0;
  function steps(n,frame=1){
    for(let i=1;i<=n;i++){
      g.step();fx.trace(g);
      if(++elapsed%frame===0)fx.tick(M.STEP*frame,g);
    }
  }
  return {g,fx,steps};
}

test('A walk-off releases grit at the lip. A late jump stays anchored to that roof.',()=>{
  const {g,fx,steps}=start();
  const roof=g.platform;
  steps(713);
  const ledge=fx.events.filter(e=>e.name==='edge');
  assert.equal(ledge.length,1);
  assert.equal(ledge[0].x,roof.right);
  assert.equal(ledge[0].y,roof.y);
  const late=start();
  late.steps(702);assert(late.g.grace>0&&!late.g.roof);
  late.g.press();late.steps(15);
  const kick=late.fx.events.find(e=>e.name==='jump');
  assert(kick&&kick.x<=roof.right&&kick.y===roof.y);
  assert.equal(late.fx.events.some(e=>e.name==='edge'),false);
});

test('The same jump leaves the same flight path at 20, 30, 60 and 120 fps',()=>{
  function jump(frame){
    const {fx,g,steps}=start();
    steps(144,frame);g.press();steps(18,frame);
    const initial=fx.air.marks.filter(p=>p.age<p.life);
    assert(initial.length>1);
    const mark=initial[0],x=mark.x,y=mark.y,dy=mark.dy;
    g.slide();steps(6,frame);
    assert.equal(mark.x,x);assert.equal(mark.y,y);assert.equal(mark.dy,dy);
    assert(dy<0&&fx.air.marks.some(p=>p.dy>0&&p.age<p.life));
    return [fx.air.marks,fx.events.find(e=>e.name==='jump')];
  }
  const reference=jump(1);
  for(const n of [2,4,6])assert.deepEqual(jump(n),reference);
});

test('A heavier landing has a wider, longer burst and stronger shake',()=>{
  const land=weight=>{
    const {fx,g}=start();
    g.weight=weight;g.vy=539;g.land(g.platform);
    const hit=fx.events.find(e=>e.name==='land');
    assert(hit.bits.some(b=>b.side>0)&&hit.bits.some(b=>b.side<0));
    return {power:hit.power,count:hit.bits.length,life:hit.duration,shake:fx.impact};
  };
  const soft=land(0),hard=land(95);
  for(const k of Object.keys(soft))assert(hard[k]>soft[k],k);
});

test('Crashes and smash-throughs use the obstacle contact point and preserve loss counts',()=>{
  const {g,fx,steps}=start();
  steps(10);
  for(const name of ['smash','bump']){
    fx.event(name,g,{x:78,y:100,h:25,loss:name==='bump'?3:0});
    const e=fx.events.at(-1);
    assert(e.hit&&e.bits.length);
    assert.equal(e.x,78);assert.equal(e.y+e.base,100);
    assert.equal(e.birth,g.time);assert.equal(e.value,name==='bump'?3:0);
  }
});

test('Particles expire, reset on retry and respect reduced motion',()=>{
  for(const quiet of [false,true]){
    const {g,fx,steps}=start(quiet);
    steps(120);g.press();steps(16);
    if(quiet){
      assert.equal(fx.events.length,0);
      assert(fx.air.marks.every(p=>p.life===0));
    }else assert(fx.events.length>0);
    steps(228);
    assert(fx.air.marks.every(p=>p.age>=p.life));
    assert(!fx.events.some(e=>e.name==='land'||e.name==='jump'));
    g.press();steps(10);fx.reset();assert.equal(fx.events.length,0);
    assert(fx.air.marks.every(p=>p.life===0));
    assert.equal(fx.shift,0);
  }
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Run,courses,STEP,range,speedLimit,fallGravity,foodChance,treats,HEIGHTS}=require('../web/game.js');
const plan=require('../tools/inputs.cjs');

function advance(g,seconds) {
  for(let i=0;i<Math.round(seconds/STEP);i++)g.step();
}
function firstRoof(seed=42) {
  const g=new Run(0,seed);
  g.start();advance(g,1.1);
  assert.equal(g.lastRoof,1);
  return g;
}
test('The cover stays still until input and the opening trail and tin score only once',()=>{
  for(let i=0;i<courses.length;i++) {
    const g=new Run(i,72);
    advance(g,4);
    assert.equal(g.time,0);assert.equal(g.snacks,0);assert.equal(g.camera,0);
    g.press();g.release();advance(g,1);
    assert.equal(g.snacks,4);assert.equal(g.lastRoof,1);
    assert.equal(g.roof.y,g.y);
    assert.equal(g.map.food.filter(item=>item.eaten).length,4);
    advance(g,.72);assert.equal(g.snacks,9);
  }
});

test('Holding longer gives a continuous rise and a full belly lowers the apex',()=>{
  function rise(w,hold) {
    const g=firstRoof();
    g.weight=w;g.press();
    let apex=g.y,frames=0;
    do{
      if(frames*STEP>=hold)g.release();
      g.step();apex=Math.min(apex,g.y);frames++;
    }while(g.vy<0);
    return 224-apex;
  }
  for(const w of [0,55,100]) {
    const heights=[0,.06,.12,.19,.26,.34,.55].map(h=>rise(w,h));
    for(let n=1;n<heights.length;n++)assert(heights[n]>heights[n-1]);
    assert(heights.at(-1)-heights[0]>36);
  }
  assert(rise(0,.5)>rise(100,.5)+30);
  const a=firstRoof(),b=firstRoof();
  b.foodAt=0;b.map.food.unshift({x:b.x+25,y:b.y-50,eaten:false,can:true});
  a.press();b.press();advance(a,.4);advance(b,.4);
  assert(a.weight<b.weight);
  assert.equal(a.y,b.y);assert.equal(a.vy,b.vy);
});

test('Edge forgiveness, jump buffering and release all respect a single jump',()=>{
  const g=firstRoof();while(g.roof)g.step();
  advance(g,.067);g.press();assert(g.vy<0);
  g.release();advance(g,.033);
  const vy=g.vy;
  g.press();assert.equal(g.vy,vy);assert(g.cut,'retapping in the air cannot restart a released jump');
  const late=firstRoof();while(late.roof)late.step();
  advance(late,.15);late.press();assert(late.vy>0);
  const early=new Run(0,7);early.start();advance(early,.66);
  early.press();early.release();advance(early,.13);
  assert.equal(early.lastRoof,1);assert(early.vy<0&&early.launched&&early.cut);
});

const layouts=['layered','linear'];
function start(course=0,seed=42,layout='layered'){
  const g=new Run(course,seed,undefined,layout).approach();
  g.viewport(0,620);g.start();return g;
}

test('Landing momentum, speed and airtime vary with weight',()=>{
  assert(fallGravity(0)<890&&fallGravity(100)>1420);
  function flight(mass){
    const g=start();
    let result;g.map.food.length=0;g.weight=mass;
    g.onEvent=(type,speed)=>{if(type==='land')result={speed,time:g.time,impact:g.impact};};
    g.press();advance(g,1.22);
    return result;
  }
  const light=flight(0),heavy=flight(100);
  assert(light.time>heavy.time+.19);assert(light.speed<heavy.speed);
  assert(heavy.impact>light.impact*2);
});

test('Every route and retry starts with five full seconds of playable flat ground',()=>{
  for(const layout of layouts)for(let i=0;i<4;i++){
    const a=start(i,42,layout),b=start(i,42,layout);
    for(const g of [a,b]){
      const y=g.y;
      for(let j=0;j<Math.round(5.67/STEP);j++){
        g.step();assert.equal(g.y,y);assert.equal(g.roof.i,0);
      }
      assert.equal(g.state,'running');assert(g.distance>30&&g.snacks>0);
    }
    a.press();advance(a,.51);a.release();advance(a,.66);
    assert.equal(a.lastRoof,1,'holding at the edge reaches the plaza');
    advance(b,1);
    if(layout==='linear')assert.equal(b.state,'lost');
    else{assert.equal(b.roof.tier,3);advance(b,1.92);assert.equal(b.roof.tier,4);}
    assert.deepEqual(b.map.roofs,a.map.roofs);
  }
});

test('The layered course allows real multiple-tier drops and a climb back to the sky',()=>{
  const {places,route}=plan({seed:42,approach:true});
  const landed=places.filter(p=>p.type==='land');
  assert.deepEqual(landed.slice(0,7).map(p=>p.tier),[2,2,1,1,0,2,3]);
  assert.equal(landed[1].lane,'stair');assert.equal(landed[3].lane,'stair');
  assert(landed[5].y-landed[4].y>210);
  assert(landed.slice(7).some(p=>p.tier===0));
  assert(places.some(p=>p.weight>=69));
  assert.equal(route.state,'won');assert.equal(route.hits,0);
});

test('Sliding knocks over a cone, avoids a hanging sign and is interrupted by a jump',()=>{
  const g=start(),tags=[];
  g.onEvent=t=>tags.push(t);
  advance(g,6.94);g.slide();advance(g,.32);
  assert(g.skid>0&&g.slideBlend>.9);assert(tags.includes('smash'));assert.equal(g.hits,0);
  g.press();assert(g.vy<0);assert.equal(g.skid,0);
  advance(g,.29);g.slide();assert(g.diving&&g.vy>420);
  advance(g,.32);assert(tags.includes('dive')&&tags.includes('land'));
  const duck=start();
  duck.map.hazards.unshift({x:duck.x+56,y:duck.y,kind:'sign',h:36,w:23,roof:0});
  duck.slide();advance(duck,.41);
  assert(duck.map.hazards[0].cleared&&!duck.hits);
});

test('A collision subtracts once, allows movement, and a real miss ends the run',()=>{
  const g=start();let collisions=0,cost=0;
  g.onEvent=(event,item)=>{if(event==='bump'){collisions++;cost+=item.loss;}};
  while(!collisions&&g.state==='running'&&g.time<9)g.step();
  assert.equal(g.state,'running');assert.equal(collisions,1);assert.equal(cost,3);
  assert.equal(g.roof.lane,'low');
  g.press();g.step();assert(g.vy<0);advance(g,.3);
  assert.equal(collisions,1);
  assert.equal(g.snacks,g.map.food.filter(f=>f.eaten).reduce((s,f)=>s+f.points,0)-3);
  const lost=start();advance(lost,22);assert.equal(lost.state,'lost');
  const x=lost.x;lost.press();advance(lost,1);assert.equal(lost.x,x);
});

test('All café treats award their own points and weight exactly once',()=>{
  for(const layout of layouts){
    const a=start(0,732,layout),b=start(0,732,layout);
    assert.deepEqual(a.map.food,b.map.food);
    assert.deepEqual(new Set(a.map.food.map(f=>f.kind)),new Set(Object.keys(treats)));
  }
  for(const [kind,value] of Object.entries(treats)){
    const g=start(),sample={kind,...value,x:g.x+35,y:g.y-20,eaten:false};
    g.map.food.splice(0,g.map.food.length,sample);
    g.step();assert.equal(g.snacks,value.points);assert.equal(g.weight,value.mass);
    advance(g,.42);assert(sample.eaten);assert.equal(g.snacks,value.points);
  }
});

for(const layout of layouts)test(layout+' geometry is seeded, varied and reachable over 1,000 layouts',()=>{
  for(let index=0;index<4;index++){
    assert.deepEqual(start(index,330,layout).map.roofs,start(index,330,layout).map.roofs);
    const variants=new Set();
    for(let n=0;n<250;n++){
      const g=start(index,n*49139,layout),{roofs,food,hazards,get}=g.map;
      assert(hazards.length>=6);assert(hazards.every(h=>get(h.roof).lane==='low'));
      assert(food.every((f,k)=>!k||f.x>=food[k-1].x));
      assert(roofs.every((r,k)=>!k||r.x>=roofs[k-1].x));
      variants.add(roofs.map(r=>r.y+'/'+r.x).join(','));
      if(!g.linear){
        assert.equal(roofs.filter(r=>r.finish).length,index===3?0:5);
        for(let i=0;i<5;i++)assert(roofs.some(r=>r.tier===i&&!r.step&&r.x<2600&&r.right>1860));
        assert(roofs.filter(r=>r.step).length>=3);
      }else{
        assert(roofs.filter(r=>r.lane==='low'&&r.link>=0).length>=4);
        assert(roofs.some(r=>r.y<0)&&roofs.some(r=>r.y>350));
        for(let x=500;x<g.map.extent;x+=842)
          assert(roofs.filter(r=>r.x<=x&&r.right>=x).length<=2);
      }
      const widths={low:0,high:0},counts={low:0,high:0},fast=speedLimit(g.stage);
      for(const r of roofs){
        for(const target of [r.next,r.link]){
          if(target<0)continue;
          const b=get(target),dy=b.y-r.y;
          const edge=!g.linear&&target===r.link?r.takeoff:r.right;
          const gap=b.x-edge;
          if(g.linear&&b.lane==='low'&&r.lane!=='low'){
            assert(g.speed*Math.sqrt(2*dy/fallGravity(100))+4>=gap-12);
            assert(fast*Math.sqrt(2*dy/fallGravity(0))+4<b.right-edge&&dy<190);
          }else{
            const reach=range(g.speed,dy,100);
            assert(reach>0&&reach>=gap+5,'heavy takeoff from '+r.i+' to '+b.i);
            assert(range(fast,dy,0)<b.right-edge+4,'light landing on '+b.i);
            if(r.lane===b.lane&&r.lane in widths){widths[r.lane]+=reach-gap;counts[r.lane]++;}
          }
        }
      }
      assert(widths.low/counts.low>widths.high/counts.high,'easier lower gaps');
    }
    assert.equal(variants.size,250);
  }
});

for(const layout of layouts)for(let course=0;course<3;course++){
  test(courses[course].name+' / '+layout+' can finish on high, low and crossing paths',()=>{
    for(const seed of [1,42,1729,91823]){
      for(const [mode,weight,early] of [['high',0,6],['high',100,13],['high',null,16],['low',100,13],['low',null,16],['cross',null,13]]){
        const {route:g,places,events}=plan({layout,course,seed,mode,weight,early,approach:true});
        const info=mode+' at '+g.lastRoof+', seed '+seed+', weight '+weight;
        assert.equal(g.state,'won',info);assert.equal(g.progress,1);
        assert(g.distance>380&&events.length>28);
        assert(!events.length||events[0][0]/60>5.49);
        if(mode!=='cross'){
          assert(places.filter(p=>p.lane===mode&&p.type==='land').length>24,info);
          assert(!places.some(p=>p.lane===(mode==='low'?'high':'low')),info);
          assert.equal(g.hits,0,info);
        }
        assert(g.map.food.some(f=>f.eaten));
        assert.equal(g.snacks,g.map.food.reduce((n,f)=>n+(f.eaten?f.points:0),0)-g.hits*3);
        const time=g.time;advance(g,.21);assert.equal(g.time,time);
      }
    }
  });
}

for(const layout of layouts)test(layout+' Endless only weights new spawns. A full cat never erases visible snacks',()=>{
  const create=weight=>{
    const run=new Run(3,911,undefined,layout);
    run.weight=weight;run.viewport(-70,620);
    const early=run.map.food.slice();
    run.viewport(0,8000);
    assert.deepEqual(run.map.food.slice(0,early.length),early);
    return run;
  };
  assert.equal(foodChance(90),0);assert.equal(foodChance(45),.5);assert.equal(foodChance(0),1);
  const runs=[0,30,60,80,90,100].map(create);
  for(let i=1;i<5;i++){
    const prev=runs[i-1].map.food;
    const next=runs[i].map.food;
    assert(next.length<prev.length);
    assert(next.every(n=>prev.some(o=>o.x===n.x&&o.y===n.y)));
    assert.deepEqual(runs[i].map.roofs,runs[0].map.roofs);
  }
  assert.equal(runs[4].map.food.length,0);
  assert.equal(runs[5].map.food.length,0);
  const g=new Run(3,51,undefined,layout);g.start();
  const shown=g.map.food.slice();assert(shown.some(v=>v.can)&&shown.some(v=>!v.can));
  g.weight=90;g.viewport(-200,5000);
  assert.deepEqual(g.map.food,shown);
  g.weight=0;g.viewport(-100,5000);
  assert.deepEqual(g.map.food,shown,'skipped spots cannot pop into view after weight loss');
  g.viewport(-100,7200);
  assert(g.map.food.length>shown.length&&g.map.food.slice(shown.length).every(n=>n.x>5022));
});


test('Endless streams and retires districts as the speed rises',()=>{
  for(const layout of layouts)for(const seed of [7,42,2026])for(const mode of ['high','low']){
    const {route:g,places}=plan({course:3,layout,seed,mode,duration:220,approach:true});
    assert.equal(g.state,'running',layout+' '+seed+' '+g.lastRoof);
    assert(g.speed>253);
    assert(g.map.roofs[0].i>160);
    assert(g.map.roofs.length<155&&g.map.food.length<725&&g.map.hazards.length<35);
    assert(places.filter(p=>p.lane===mode&&p.type==='land').length>85);
    assert.equal(g.map.get(0),undefined);assert(g.map.get(g.lastRoof));
    assert.equal(g.hits,0,layout+' seed '+seed+' '+mode);
  }
});

test('A swipe up commits a single full jump before or after the touch crouch',()=>{
  function jump(flickAt){
    let count=0;
    const g=new Run(0,42,name=>{if(name==='jump')count++;}).approach();
    g.start();
    const floor=g.y;
    g.touch();
    if(flickAt!==null){
      if(flickAt>=0){advance(g,flickAt);g.swipeUp();}
      g.release();
    }
    let highest=g.y;
    for(let i=0;i<150;i++){g.step();highest=Math.min(highest,g.y);}
    assert.equal(count,1);
    return floor-highest;
  }
  const held=jump(null);
  assert(jump(-1)<held*.65);
  for(const delay of [0,.016,.064,.105])assert(Math.abs(jump(delay)-held)<.01);
});

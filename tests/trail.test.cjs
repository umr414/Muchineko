'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,STEP,courses,paceAt,speedLimit}=require('../web/game.js');
const plan=require('../tools/inputs.cjs');
const layouts=['layered','linear'];

test('One clock drives the cat and scrolling, with an easy start and a gentle cap',()=>{
  for(const [index,stage] of courses.entries()){
    assert.equal(paceAt(stage,6),stage.speed);
    let prior=stage.speed;
    for(let t=7;t<600;t++){
      const v=paceAt(stage,t);
      assert(v>prior&&v-prior<.58&&v<=speedLimit(stage));
      prior=v;
    }
    const g=new Run(index,1).approach();g.start();
    const start=g.camera;
    for(let k=0;k<120*5;k++)g.step();
    assert(Math.abs(g.camera-start-5*stage.speed)<1e-6);
    assert.equal(g.speed,stage.speed);
    g.time=90;
    const x=g.x,c=g.camera;
    g.step();
    assert(g.speed>stage.speed+22);
    assert(Math.abs(g.x-x-g.speed*STEP)<1e-6);
    assert(Math.abs(g.camera-c-g.speed*STEP)<1e-6);
  }
});

test('Sliding eases into a coast without braking or locking out a jump',()=>{
  for(const mass of [0,45,100]){
    const g=new Run(0,711).approach();g.start();
    g.weight=mass;g.slide();
    let last=0,fastest=0;
    for(let i=0;i<145;i++){
      const x=g.x;g.step();
      const extra=(g.x-x)/(g.speed*STEP)-1;
      assert(extra>=-1e-6&&extra<.075);
      assert(Math.abs(extra-last)<.0061);
      if(i===45)assert(g.slideBlend>.99&&g.skid>.33);
      fastest=Math.max(fastest,extra);
      last=extra;
    }
    assert(fastest>.073&&last<.001&&g.slideBlend<.001);
    g.slide();g.step();g.press();
    assert(!g.roof&&!g.skid&&g.vy<0);
  }
});

test('A ground swipe plays only slide, while equal touch and keyboard holds reach the same height',()=>{
  for(const heldTicks of [0,1,3,7,8,9,14,18,26,33,49,64]){
    function apex(touch){
      const g=new Run(0,3).approach();g.start();
      g.map.food.length=0;
      if(touch)g.touch();else g.press();
      let top=g.y;
      for(let i=0;i<161;i++){
        if(i===heldTicks)g.release();
        g.step();top=Math.min(top,g.y);
      }
      return top;
    }
    assert.equal(apex(true),apex(false));
  }
  const events=[],g=new Run(0,42,t=>events.push(t)).approach();
  g.start();g.touch();
  g.step();g.step();g.aimSlide();
  for(let i=0;i<7;i++)g.step();
  g.slide();g.release();g.step();
  assert(g.roof&&g.skid>.67&&!g.held);
  assert.deepEqual(events.filter(t=>['jump','dive','slide'].includes(t)),['slide']);
  for(let i=0;i<101;i++)g.step();
  g.touch();g.cancelInput();for(let i=0;i<18;i++)g.step();
  assert(g.roof&&!g.preparing&&!g.held);
  while(g.roof.right-g.x>11)g.step();
  g.touch();assert(g.launched&&!g.roof);
});

test('Each weight traverses the twelve poses on a tap or hold, never going backwards',()=>{
  for(const mass of [0,45,100])for(const held of [0,.12,.6]){
    const g=new Run(0,2).approach();g.start();
    g.weight=mass;g.formDelay=1.5;
    g.press();
    let last=0;
    const seen=new Set();
    while(!g.roof&&g.time<1.4){
      if(g.time>=held)g.release();
      assert(g.airPose>=last);
      last=g.airPose;seen.add(Math.floor(last));g.step();
    }
    assert(g.roof);
    assert.deepEqual([...seen],Array.from({length:12},(_,i)=>i));
  }
  const g=new Run(0,2).approach();g.start();
  while(g.roof)g.step();
  assert.equal(Math.floor(g.airPose),6);
  while(!g.roof&&g.time<7)g.step();
  assert(g.roof&&g.roof.tier===3&&g.airPose>=11);
});

for(const layout of layouts){
  test(layout+' has one continuous, repeatable trail with no parallel snacks',()=>{
    const choices=new Set();
    for(let i=0;i<36;i++)for(let course=0;course<4;course++){
      const make=()=>{
        const g=new Run(course,i*4529,undefined,layout).approach();
        if(course===3)g.viewport(0,16100);
        return g.map;
      };
      const {paths,food,get}=make(),again=make();
      assert.deepEqual(paths,again.paths);
      assert.deepEqual(food,again.food);
      const allowed=new Map([[0,0],[1,1]]);
      let from=1,end=535;
      for(const leg of paths){
        assert.equal(leg.from,from);
        assert(leg.x>end&&leg.land>leg.x);
        assert(!allowed.has(leg.to));
        assert(leg.land>=get(leg.to).x-12&&leg.land<=get(leg.to).right+4);
        allowed.set(leg.to,allowed.size);
        from=leg.to;end=leg.land;
      }
      if(course!==3)assert(get(from).finish);
      assert(paths.length>22);
      let segment=0;
      for(const bite of food){
        assert(allowed.has(bite.segment),'Unmarked branch received food');
        const next=allowed.get(bite.segment);
        assert(next>=segment,'Trail split or reversed');
        segment=next;
      }
      choices.add(paths.slice(0,4).map(p=>get(p.to).tier).join(''));
    }
    assert(choices.size>1);
  });

  test(layout+' rewards following the trail using only normal controls',()=>{
    for(const course of [0,1,2,3])for(const seed of [42,346,187692]){
      const attempt=mode=>plan({mode,course,layout,seed,approach:true,duration:140}).route;
      const g=attempt('trail'),msg=layout+' '+course+' seed '+seed;
      assert.equal(g.state,course===3?'running':'won',msg);
      assert.equal(g.hits,0,msg);
      if(course!==3){
        const total=g.map.food.reduce((sum,f)=>sum+f.points,0);
        assert(g.snacks>=total*.97,msg+' '+g.snacks+'/'+total);
      }else{
        assert(g.map.paths.length<80&&g.map.paths[0].x>g.x-1400);
        assert(g.map.paths.at(-1).x>g.x+1000);
      }
      for(const mode of ['high','low'])assert(g.snacks>attempt(mode).snacks,msg+' '+mode);
    }
  });
}

test('Upcoming stairs and obstacles leave the Endless trail playable as each district opens',()=>{
  for(const seed of [1256346993,3685252947,1366790378,3636027898,3334391983]){
    const {route:g,places}=plan({mode:'trail',layout:'layered',seed,approach:true,course:3,duration:250});
    const map=new Run(3,seed).map;
    while(map.extent<g.x+400)map.more();
    let last=0,i=0;
    for(const landing of places){
      if(landing.type!=='land'||landing.roof===last)continue;
      if(last)assert.equal(landing.roof,map.paths[i++].to,'Seed '+seed+' near '+landing.x);
      last=landing.roof;
    }
    assert.equal(g.hits,0);
    assert.equal(g.state,'running');
    assert(g.snacks>325);
  }
});

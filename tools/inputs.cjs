// Generate ordinary button timings. All positions come from the same fixed
// step simulation that the web build runs. No teleports or injected landings.
'use strict';
const M=require('../web/game.js');

function plan({fps=60,seed=2026,course=0,mode='cross',duration=130,approach=false,layout='layered',
  weight=null,early=13}={}){
  const steps=1/(M.STEP*fps);
  if(!Number.isInteger(steps))throw Error('FPS must divide 120.');
  const route=new M.Run(course,seed,undefined,layout);
  const events=[],places=[];
  let releaseAt=0,frame=0,previous=-1,avoided=null;
  const press=seconds=>{
    events.push([frame,'pointerdown']);
    route.press();
    releaseAt=frame+Math.max(1,Math.round(seconds*fps));
  };
  route.onEvent=(type,data)=>{
    if(['land','bump','change','lost','won','smash','slide'].includes(type)){
      const r=route.platform;
      places.push({type,sec:frame/fps,roof:r.i,lane:r.lane,fork:r.fork,tier:r.tier,x:Math.round(route.x),y:route.y,weight:Math.round(route.weight)});
    }
  };
  function walk(r){
    const g=route;
    if(mode==='trail'){
      if(!r.i){
        if(g.runway){
          const t=(g.x-g.origin)/g.stage.speed;
          if(t>=2&&t<2.12){press(.11);return;}
          if(t>=4.05&&t<4.17){press(.24);return;}
        }
        if(g.x>=210)press(.53);
        return;
      }
      const leg=g.map.paths.find(p=>p.from===r.i);
      if(leg){
        const h=g.map.hazards.find(o=>o.roof===r.i&&o.x>g.x&&o.x<leg.x&&o.x-g.x<=g.speed*.27&&!o.hit&&o!==avoided);
        if(h){
          avoided=h;
          if(['sign','cone','drum','crate'].includes(h.kind)){
            g.slide();events.push([frame,'slide']);
          }else press(.105);
        }else if(g.x>=leg.x&&leg.kind!=='drop'&&previous!==r.i){
          previous=r.i;press(leg.hold);
        }
        return;
      }
    }
    // A tour of the vertical routes, with a long fall after the
    // first cloud crossing. A regular run can stay in either district.
    const goal=mode==='high'?0:mode==='low'?4:mode==='mid'?2:g.time<12.4?0:g.time<21?3:g.time<36?0:g.time<42?2:0;
    if(!g.linear&&r.step&&r.tier<=goal)return;
    if(!g.linear&&r.tier>goal&&r.link>=0){
      if(g.x>=r.takeoff-3&&g.x<r.takeoff+21){
        previous=r.i;press(.53);return;
      }
    }
    const h=g.map.hazards.find(o=>o.roof===r.i&&o.x>g.x&&o.x-g.x<=g.speed*.27&&!o.hit&&o!==avoided);
    if(h&&(g.linear||r.tier>=goal||h.kind==='cone'||h.kind==='sign'||h.kind==='drum'||h.kind==='crate')){
      avoided=h;
      if(h.kind==='sign'||h.kind==='cone'||h.kind==='drum'||h.kind==='crate'){
        g.slide();events.push([frame,'slide']);
      }else press(.074);
      return;
    }
    if(!g.linear&&r.tier<goal&&!r.step)return;
    if(r.right-g.x>early||r.i===previous)return;
    previous=r.i;
    const next=g.map.get(r.next);
    if(g.linear){
      if(r.i===0){press(.53);return;}
      const high=mode==='high'||mode==='cross'&&(r.fork%4!==2&&r.i!==2);
      if(!high&&r.link>=0&&r.lane!=='low')return;
      if(r.lane==='low'&&(!high||r.link<0)&&next.y>r.y-17)press(.06);
      else if(r.lane==='high'&&next.lane==='both')press(.122);
      else press(.54);
    }else{
      const gap=next.x-r.right;
      if(!r.step&&r.tier>1&&gap<=86)press(g.weight>=68?.19:g.weight>=38?.092:.017);
      else press(.53);
    }
  }
  if(approach){route.approach();route.viewport(0,620);route.start();releaseAt=-1;}
  else press(.09);
  while(route.state==='running'&&frame<duration*fps){
    if(frame===releaseAt){events.push([frame,'pointerup']);route.release();}
    if(weight!==null)route.weight=weight;
    if(route.roof&&!route.roof.finish&&frame>=releaseAt)walk(route.roof);
    for(let step=0;step<steps;step++)route.step();
    frame++;
  }
  return {events,places,frames:frame,route};
}
module.exports=plan;
if(require.main===module){
  const {places,route}=plan({mode:process.argv[2],seed:Number(process.env.SEED||2026),approach:true,layout:process.argv[3]});
  console.table(places.filter(p=>p.type!=='land'||p.roof<=11).map(p=>({...p,sec:p.sec.toFixed(2)})));
  console.log(route.state,Math.round(route.time),route.hits,route.snacks,route.distance);
}

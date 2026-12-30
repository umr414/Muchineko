'use strict';
const assert=require('node:assert/strict');
const suite=require('./surface.cjs');
suite(async({page,load,tap,move,shot})=>{
  // Paint the movement effects in isolation. The roof, cat and pickups
  // have black outlines and would mask a stray ink-colored dust particle.
  const dust=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=360;canvas.height=190;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    return [0,1,2].map(form=>{
      const fx=new Muchi.Flair({matches:false});
      const g=new Muchi.Run(0,42).approach();
      g.start();g.form=form;g.weight=12+form*37;g.impact=1.26;
      let darkest=255,visible=0;
      function sample(){
        c.clearRect(0,0,360,190);
        c.save();c.translate(180-g.playerX,145-g.y);
        fx.paint(c,g,false);c.restore();
        const pixels=c.getImageData(0,0,360,190).data;
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]<32)continue;
          darkest=Math.min(darkest,pixels[i],pixels[i+1],pixels[i+2]);
          visible++;
        }
      }
      for(const kind of ['jump','land','slide','paw']){
        fx.reset();fx.event(kind,g,kind==='land'?560:2);
        g.slideBlend=kind==='slide'?1:0;
        g.time+=.065;fx.tick(.065,g);sample();
        g.time+=.083;fx.tick(.083,g);sample();
      }
      fx.reset();g.slideBlend=0;g.press();
      for(let i=0;i<36;i++){
        if(i===22)g.slide();
        g.step();fx.trace(g);fx.tick(Muchi.STEP,g);
        if(i%6===5)sample();
      }
      return {darkest,visible};
    });
  });
  for(const frame of dust)assert(frame.visible>0&&frame.darkest>=155,JSON.stringify(frame));
  console.log('Light dust across all three forms',dust);

  const snapshot=()=>page.evaluate(()=>{
    const c=document.querySelector('#sitting');
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let tongue=0,coat=0,edge=0;
    for(let j=0;j<pixels.length;j+=4){
      if(pixels[j+3]<120)continue;
      if(pixels[j]>170&&pixels[j+1]<100)tongue++;
      if(pixels[j]>225&&pixels[j+1]>225)coat++;
      const x=j/4%c.width,y=j/4/c.width|0;
      if(x===0||x===c.width-1||y===0||y===c.height-1)edge++;
    }
    const {time,x,y,weight,snacks}=run;
    return {state:[time,x,y,weight,snacks],tongue,coat,edge};
  });
  async function check(name){
    await page.evaluate(()=>{
      window.poses=[];
      const draw=foyer.model.draw;
      foyer.model.draw=function(c,x,y,h,p){
        poses.push({paw:p.groom||0,ear:p.wash||0,lick:p.lick||0,small:p.small||false});
        draw.call(this,c,x,y,h,p);
      };
    });
    await move(1810);await shot(name+'-title-lick');
    await move(1460);await shot(name+'-title-ear');
    const hero=await page.evaluate(()=>poses);
    assert(hero.some(p=>p.paw>.95&&p.ear>.92)&&hero.some(p=>p.lick>.95));
    await tap('#begin');await move(3660);await tap('#pause');await move(250);
    const before=await snapshot();
    assert(before.coat>1800&&before.edge===0);
    await move(1250);const licking=await snapshot();await shot(name+'-pause-lick');
    assert(licking.tongue>16&&licking.coat>1800,JSON.stringify(licking));
    await move(1560);const washing=await snapshot();await shot(name+'-pause-ear');
    assert(washing.tongue===0&&washing.coat>1800&&washing.edge===0);
    assert(await page.evaluate(()=>poses.some(p=>p.small&&p.ear>.95)));
    assert.deepEqual(before.state,licking.state);
    assert.deepEqual(before.state,washing.state);
    await tap('#go');await move(380);
    assert((await snapshot()).state[0]>before.state[0]);
    await page.evaluate(()=>{
      const send=run.onEvent;window.gestures=[];
      run.onEvent=(t,...a)=>{gestures.push(t);send(t,...a)};
    });
    await page.mouse.move(306,135);await page.mouse.down();await move(16);
    await page.mouse.move(307,140);await move(40);
    await page.mouse.move(309,189);await page.mouse.up();await move(175);
    assert.deepEqual(await page.evaluate(()=>gestures.filter(t=>['jump','dive','slide'].includes(t))),['slide']);
    assert(await page.evaluate(()=>run.roof&&run.slideBlend>.9));
    console.log(name+' grooming passed on title and pause. The paused runner stayed frozen.');
  }
  const query=process.env.GAME_SEARCH;
  await check('standard');
  process.env.GAME_SEARCH='?seed=42&softcat=1';await load();
  assert(!(await page.evaluate(()=>foyer.model.gpu)));
  await check('software');
  process.env.GAME_SEARCH=query||'?seed=42';
  await load();await tap('#loopBtn');await move(3000);
  await page.evaluate(()=>{
    for(let i=0;i<120*45&&run.state==='running';i++)run.step();
  });
  const result=await page.evaluate(()=>{
    const prefs=JSON.parse(localStorage.getItem('muchineko.save.v2'));
    return [run.state,run.snacks,run.distance,prefs.endlessSnacks.layered,prefs.layered[3]];
  });
  assert(result[0]==='lost'&&result[1]>0&&result[1]===result[3]&&result[2]===result[4],JSON.stringify(result));
  await load();await tap('#loopBtn');await move(3140);await tap('#pause');await move(450);
  assert.match(await page.locator('#message').textContent(),new RegExp('Best snack score · '+result[1]));
  console.log('Endless snack and distance records survived reload.');

  await page.emulateMedia({reducedMotion:'reduce'});await load();
  await tap('#begin');await move(1450);await tap('#pause');await move(340);
  const pose=()=>page.evaluate(()=>document.querySelector('#sitting').toDataURL());
  const first=await pose();
  await move(2600);
  assert.equal(first,await pose());
  console.log('Reduced motion keeps the pause portrait still.');
}).catch(e=>{console.error(e);process.exitCode=1});

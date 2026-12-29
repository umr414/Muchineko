// Complete a seeded run of both layouts through the live DOM. Only the
// frame clock is controlled. Gameplay and saved scores are never written here.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const makeServer=require('../tools/serve.cjs');
const plan=require('../tools/inputs.cjs');
const offline=process.argv.includes('--offline');
const mode=process.argv.includes('--trail')?'trail':'cross';
const folder=path.resolve(__dirname,'..','.work',offline?'offline-runs':'browser');
const fps=20;
const seed=42;
fs.mkdirSync(folder,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
  const server=makeServer();
  try{
    if(!offline)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const address=offline?require('node:url').pathToFileURL(path.resolve(__dirname,'..','dist','Muchineko.html')).href:
      'http://127.0.0.1:'+server.address().port+'/';
    const p=await browser.newPage({viewport:{width:960,height:432}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    if(offline){
      await p.context().setOffline(true);
      p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Online request: '+req.url());});
    }
    await p.addInitScript(frame=>{
      let q=[],now=500;
      Object.defineProperty(performance,'now',{value:()=>now});
      window.requestAnimationFrame=fn=>q.push(fn);
      window.stepFrames=(count=1)=>{
        for(let i=0;i<count;i++){
          const group=q;q=[];now+=1000/frame;
          group.forEach(fn=>fn(now));
        }
      };
    },fps);
    const scores={};
    for(const layout of ['layered','linear']){
      const {events,route,frames}=plan({seed,layout,approach:true,fps,mode});
      assert.equal(route.state,'won');
      await p.goto(address+'?seed='+seed);
      await p.locator('#loading').waitFor({state:'hidden'});
      await p.evaluate(async()=>{
        await document.fonts.ready;
        const start=Muchi.Run.prototype.start;
        Muchi.Run.prototype.start=function(){window.run=this;return start.call(this);};
        const play=Muchi.Effects.prototype.play;
        Muchi.Effects.prototype.play=function(...args){window.fx=this;return play.apply(this,args);};
        stepFrames(44);
      });
      if(layout==='linear'){
        await p.keyboard.press('r');await p.evaluate(()=>stepFrames(21));
        await p.keyboard.press('l');await p.evaluate(()=>stepFrames(9));
      }
      await p.keyboard.press('Enter');
      await p.evaluate(({fps,events})=>{
        let cursor=0;
        window.advanceTo=target=>{
          for(let i=0;i<fps*(target+6);i++){
            if(window.run){
              const tick=Math.round(run.time*fps);
              if(tick>=target*fps||run.state!=='running')return;
              while(cursor<events.length&&events[cursor][0]<=tick){
                const name=events[cursor++][1];
                const send=(type,code)=>document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));
                if(name==='slide'){send('keydown','ArrowDown');send('keyup','ArrowDown');}
                else send(name==='pointerdown'?'keydown':'keyup','Space');
              }
            }
            stepFrames();
          }
          throw Error('Clock stalled before '+target);
        };
      },{fps,events});
      for(const at of [16,29,45,64,76,Math.ceil(frames/fps)+1]){
        const res=await p.evaluate(t=>{
          advanceTo(t);
          return [run.state,run.layout,run.distance,run.snacks,Math.round(run.weight),run.form,fx.mix.mode];
        },at);
        assert.equal(res[1],layout);
        assert.notEqual(res[0],'lost','Fall before '+at+' at '+res);
        await p.screenshot({path:path.join(folder,layout+'-'+at+'.png')});
        console.log(layout,at,res.join(' '));
      }
      assert.equal(await p.evaluate(()=>fx.mix.mode),'won');
      assert(!await p.evaluate(()=>Muchi.glass().lenses.some(lens=>lens.node.id==='pause')));
      await p.evaluate(()=>stepFrames(21));
      assert.equal(await p.locator('#title').textContent(),'Home safe');
      const stats=await p.locator('#stats span').allTextContents();
      assert.deepEqual(stats.slice(0,2),['Snacks'+route.snacks,'Distance'+route.distance+' m']);
      await p.screenshot({path:path.join(folder,layout+'-finish.png')});
      scores[layout]=route.snacks;
      const prefs=await p.evaluate(()=>JSON.parse(localStorage.getItem('muchineko.save.v2')));
      for(const [name,value] of Object.entries(scores))assert.equal(prefs[name][0],value);
      await p.keyboard.press('Enter');await p.evaluate(()=>stepFrames(70));
      assert.deepEqual(await p.evaluate(()=>[run.index,run.layout,fx.mix.mode]),[1,layout,'run']);
    }
    assert.deepEqual(errors,[]);
    console.log('Completed both layouts. Score saves and the next route passed.');
  }finally{await browser.close();if(server.listening)server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

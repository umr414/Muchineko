'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const server=require('../tools/serve.cjs')();
const out=path.resolve(__dirname,'../.work/playtest');
fs.mkdirSync(out,{recursive:true});
async function suite(test,opts={}){
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
 try{
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   const url=process.env.GAME_URL||('http://127.0.0.1:'+server.address().port+'/');
   const page=await browser.newPage({viewport:{width:900,height:405},isMobile:true,hasTouch:true,...opts});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
   await page.addInitScript(()=>{
     let t=1000,q=[];
     Object.defineProperty(performance,'now',{value:()=>t});
     window.requestAnimationFrame=f=>q.push(f);
     window.advance=(ms=70)=>{
       const n=Math.max(1,Math.ceil(ms/70));
       for(let i=0;i<n;i++){const frames=q;q=[];t+=ms/n;for(const f of frames)f(t)}
     };
   });
   const load=async()=>{
     await page.goto(url+ (process.env.GAME_SEARCH||'?seed=42'),{timeout:100000});
     await page.locator('#loading').waitFor({state:'hidden',timeout:100000});
     await page.evaluate(async()=>{
       await document.fonts.ready;
       const effect=Muchi.Effects.prototype.play,frame=Muchi.Foyer.prototype.frame,start=Muchi.Run.prototype.start;
       Muchi.Effects.prototype.play=function(...args){window.fx=this;return effect.apply(this,args)};
       Muchi.Foyer.prototype.frame=function(...args){window.foyer=this;return frame.apply(this,args)};
       Muchi.Run.prototype.start=function(...args){window.run=this;return start.apply(this,args)};
       advance(2050);
     });
   };
   const tap=async sel=>{const box=await page.locator(sel).boundingBox();
     assert(box&&box.width&&box.height,'Missing '+sel);
     await page.touchscreen.tap(box.x+box.width*.5,box.y+box.height*.5)};
   const shot=async name=>page.screenshot({path:path.join(out,name+'.png')});
   const move=async ms=>page.evaluate(n=>advance(n),ms);
   const size=async(width,height)=>{await page.setViewportSize({width,height});await page.evaluate(()=>{dispatchEvent(new Event('resize'));advance(100);})};
   await load();
   await test({page,load,tap,shot,move,size});
   assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
}
module.exports=suite;

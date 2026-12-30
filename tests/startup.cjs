'use strict';
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const server=require("../tools/serve.cjs")();
const path=require('node:path'),fs=require('node:fs');
const dest=path.join(__dirname,'..','.work','boarding');
fs.mkdirSync(dest,{recursive:true});
async function inspect(browser,url,mode){
 const reduced=mode==='quiet';
 const context=await browser.newContext({viewport:reduced?{width:384,height:854}:{width:900,height:405},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'});
 const p=await context.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 let resume;
 const hold=new Promise(resolve=>{resume=resolve});
 try{
   // Verify the actual images bound to the sky renderer. A count of
   // downloaded assets alone missed the early placeholder uploads in 1.5.0.
   await p.addInitScript(()=>{
     window.sceneryUploads=[];
     if(!window.WebGL2RenderingContext)return;
     const proto=WebGL2RenderingContext.prototype,upload=proto.texImage2D;
     proto.texImage2D=function(...args){
       if(this.canvas.id==='sky'){
         const image=args.at(-1);
         const key=Object.keys(Muchi.art.textures).find(k=>Muchi.art.textures[k]===image);
         if(key)window.sceneryUploads.push(key);
       }
       return upload.apply(this,args);
     };
   });
   const verifyScenery=async()=>{
     const info=await p.evaluate(()=>({webgl:Muchi.backdrop().active,images:window.sceneryUploads}));
     if(info.webgl)assert.deepEqual(info.images,['skyline','apartments','shops','clouds']);
     else assert.deepEqual(info.images,[]);
   };
   const delay=mode==='normal'?'clouds':'shops';
   await p.route('**/art/'+delay+'.webp',async r=>{await hold;if(mode==='failure')await r.abort();else await r.continue();},{times:1});
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>document.getElementById('begin').style.opacity==='1'&&Object.keys(Muchi.art.textures).length===11,{},{timeout:45000});
   const state=()=>p.evaluate(()=>({travel:document.getElementById('loading').className,exited:document.getElementById('foyer').hidden,ready:document.getElementById('loading').hidden}));
   const tap=async selector=>{const a=await p.locator(selector).boundingBox();assert(a,selector);await p.touchscreen.tap(a.x+a.width*.5,a.y+a.height*.5)};
   const shot=name=>p.screenshot({path:path.join(dest,mode+'-'+name+'.png')});
   await tap('#begin');await p.locator('#loading.waiting').waitFor({timeout:30000});
   assert.deepEqual(await p.evaluate(()=>window.sceneryUploads),[]);
   if(mode==='failure'){
     resume();
     await p.locator('#loading.failed').waitFor({timeout:12000});
     assert.equal(await p.locator('#loadingText').textContent(),'Tap to reload');
     assert(!(await p.locator('#loadingBack').isVisible()));
     await Promise.all([p.waitForEvent('domcontentloaded'),tap('#loading')]);
     await p.locator('#loading').waitFor({state:'hidden'});
     assert.equal(await p.evaluate(()=>Object.keys(Muchi.art.textures).length),12);
     await verifyScenery();
     assert.deepEqual(errors,[]);
     console.log('An interrupted download can be retried without a broken scene.');
     return;
   }
   await shot('sun');
   assert.equal((await state()).exited,false);assert.equal((await state()).ready,false);
   assert.equal(await p.locator('#loadingText').textContent(),'Loading city  ·  11 / 12');
   await tap('#loadingBack');await p.waitForFunction(()=>document.getElementById('begin').style.opacity==='1' && !document.getElementById('begin').disabled);
   await tap('#mapBtn');await p.waitForFunction(()=>document.getElementById('coursePicker').style.opacity==='1');
   await tap('#mapStyle button:last-child');
   assert.equal(await p.locator('#mapStyle button:last-child').getAttribute('aria-pressed'),'true');
   await tap('#begin');
   await p.locator('#loading.waiting').waitFor({timeout:30000});
   await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('begin').style.opacity==='1'&&!document.getElementById('begin').disabled);
   await p.keyboard.press('e');await p.locator('#loading.waiting').waitFor({timeout:30000});
   resume();
   await p.locator('#loading').waitFor({state:'hidden'});await p.locator('#pause').waitFor({state:'visible'});
   assert.equal(await p.locator('#foyer').isVisible(),false);
   assert.equal((await state()).ready,true);assert.deepEqual(errors,[]);
   await verifyScenery();
   console.log(mode,'Early Play, Back, Routes, layout switch, Escape, queued Endless and first descent passed.');
 } finally{resume();await context.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
 try{for(const mode of ['normal','quiet','failure'])await inspect(browser,url,mode)}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

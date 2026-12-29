// Drive the actual page at a fixed frame rate with recorded tap/hold timings.
// No game state, collision, score, artwork or animation changes are made.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const makeServer=require('./serve.cjs');
const plan=require('./inputs.cjs');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const root=path.resolve(__dirname,'..');
const ui=process.env.SHOW_UI==='1'||process.argv.includes('--ui');
const name=process.argv[2]||(ui?'Muchineko-glass':'Muchineko-mono');
const fps=Number(process.env.FPS||60), w=Number(process.env.WIDTH||(ui?960:1280)), h=2*Math.round(w*.225);
const ff=process.env.FFMPEG||'ffmpeg';
const temp=path.join(root,'.work',name);
const target=path.join(root,'dist',name+'.mp4');
const seed=Number(process.env.SEED||42),course=Number(process.env.COURSE||0);
const mode=process.env.PATH_CHOICE||'cross';
const layout=process.env.LAYOUT==='linear'?'linear':'layered';
const replay=plan({seed,course,mode,fps,layout,approach:true});
if(replay.route.state!=='won')throw Error('Choose a playable demo sequence.');
const startFrame=Math.round(2.38*fps);
const stopAt=Math.round(8.3*fps);
const breakTime=Math.round(4.12*fps);
const frames=ui?Math.round(fps*20.4):startFrame+replay.frames+Math.round(fps*4.75);
const check=process.env.CHECK_RECORDING==='1';
if(!check){
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.mkdirSync(temp,{recursive:true});
}
async function main(){
  const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
  const server=makeServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,
    hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    let q=[];
    // Keep glass entry and pointer glints on the same clock as the frame captures.
    window.videoTime=500;
    Object.defineProperty(performance,'now',{value:()=>window.videoTime});
    window.requestAnimationFrame=fn=>q.push(fn);
    window.drawFrame=t=>{const list=q; q=[];for(const fn of list)fn(t);};
  });
  const clip=path.join(temp,'screen.mp4'),audio=path.join(temp,'effects.f32');
  const encoder=check?null:spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-an',
    '-vf','scale='+w+':'+h+':out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','2','-crf','17',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',clip],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const encoderExit=encoder&&once(encoder,'exit');
  try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?seed='+seed+'&route='+course+'&layout='+layout);
    await page.locator('#loading').waitFor({state:'hidden',timeout:60000});
    await page.evaluate(async ({fps,frames,taps,check})=>{
      await document.fonts.ready;
      // Observe simulation time so the title and camera can change speed
      // without shifting any jump inputs. All taps still go through the DOM.
      let run,cursor=0,offset=0;
      const start=Muchi.Run.prototype.start;
      Muchi.Run.prototype.start=function(){run=this;return start.call(this);};
      if(!check){
        const audio=new OfflineAudioContext(1,Math.ceil(frames*44100/fps),44100);
        const sound=Muchi.Effects.prototype;
        const unlock=sound.unlock;
        sound.unlock=function(){
          if (this.ctx) return;
          const real=window.AudioContext;
          window.AudioContext=function(){return new Proxy(audio,{
            get(o,k){
              if(k==='currentTime')return offset;
              if(k==='state')return 'running';
              const v=o[k];return typeof v==='function'?v.bind(o):v;
            }
          });};
          unlock.call(this);
          window.AudioContext=real;
        };
        window.renderEffects=async()=>{
          const data=(await audio.startRendering()).getChannelData(0);
          const bytes=new Uint8Array(data.buffer);
          let s='';
          for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
          return btoa(s);
        };
      }
      window.playFrame=(i,events)=>{
        offset=i/fps;
        window.videoTime=offset*1000+500;
        if(run&&run.state==='running'&&document.getElementById('overlay').hidden){
          const tick=Math.round(run.time*fps);
          while(cursor<taps.length&&taps[cursor][0]<=tick)events.push(['tap',taps[cursor++][1]]);
        }
        for(const [id,k] of events){
          if(k==='slide'){
            for(const phase of ['keydown','keyup'])
              document.dispatchEvent(new KeyboardEvent(phase,{code:'ArrowDown',bubbles:true}));
            continue;
          }
          const node=document.getElementById(id);
          if(!node||node.offsetWidth===0)throw Error('Control is not visible. '+id);
          const b=node.getBoundingClientRect();
          node.dispatchEvent(new PointerEvent(k,{
            clientX:b.left+b.width*.64,clientY:b.top+b.height*.57,
            pointerId:1,pointerType:'touch',isPrimary:true,button:0,bubbles:true,cancelable:true
          }));
          if(k==='pointerup'&&id!=='tap')node.click();
        }
        window.drawFrame(window.videoTime);
      };
    },{fps,frames,taps:replay.events,check});
    const client=check?null:await page.context().newCDPSession(page);
    const events=new Map();
    const input=(when,id,kind)=>events.set(when,[...(events.get(when)||[]),[id,kind]]);
    input(startFrame-Math.max(1,Math.round(fps*.13)),'begin','pointerdown');
    input(startFrame,'begin','pointerup');
    if(ui)for(const [id,at] of [['pause',0],['routes',1.62],['back',2.96],['go',breakTime/fps]]){
      const when=stopAt+Math.round(at*fps);
      input(when-Math.round(fps*.15),id,'pointerdown');
      input(when,id,'pointerup');
    }
    const sample=new Set([0,1.7,2.59,3.6,4.02,4.31,5.13,5.48,6.13,7.4,13.5,22,31,37,40,52,60,62,64,71,frames/fps-1].map(t=>Math.round(t*fps)));
    for(let i=0;i<frames;i++){
      await page.evaluate(([n,ev])=>playFrame(n,ev),[i,events.get(i)||[]]);
      if(check)continue;
      const {data}=await client.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true});
      const bytes=Buffer.from(data,'base64');
      if(i===0) {
        const size=await require('sharp')(bytes).metadata();
        console.log(size.width+' × '+size.height+' · '+fps+' FPS · '+frames+' frames');
        if(size.width!==w||size.height!==h)throw Error('Unexpected browser capture dimensions');
      }
      if(encoder&&!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
      if(sample.has(i))fs.writeFileSync(path.join(temp,'frame-'+i+'.jpg'),bytes);
      if(i%fps===0){
        fs.writeFileSync(path.join(temp,Math.floor(i/fps)+'.jpg'),bytes);
        if(i%(5*fps)===0)console.log(i/fps+' s recorded');
      }
    }
    if(!check)fs.writeFileSync(audio,Buffer.from(await page.evaluate(()=>renderEffects()),'base64'));
    const title=await page.locator('#title').textContent();
    const stats=await page.locator('#stats span').allTextContents();
    console.log(title,stats);
    if(ui){
      const running=await page.evaluate(()=>document.getElementById('overlay').hidden&&
        document.getElementById('tap').getAttribute('aria-label').startsWith('Jump'));
      if(!running||title!=='Paused'||errors.length)throw Error('Control recording failed. '+title+' '+errors.join(' '));
    }else if(stats[0]!=='Snacks'+replay.route.snacks || stats[1]!=='Distance'+replay.route.distance+' m') {
      throw Error('Recording did not match the planned run. Expected '+replay.route.snacks+' snacks, '+replay.route.distance+' m.');
    }
    if(!ui&&(title!=='Home safe'||errors.length))throw Error('Recording failed: '+title+' '+errors.join(' '));
  } finally {
    if(encoder)encoder.stdin.end();
    server.close();
    await browser.close();
  }
  if(check)return;
  const [rc]=await encoderExit;
  if(rc)throw Error('Screen encoder exited with '+rc);
  execFileSync(ff,['-y','-loglevel','error','-i',clip,'-f','f32le','-ar','44100','-ac','1','-i',audio,'-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',target],{windowsHide:true,stdio:'inherit'});
  console.log(target);
}
main().catch(error=>{console.error(error);process.exitCode=1;});

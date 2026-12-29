/* Exercise the lens optics on a known target. A dark horizontal stripe
   well below the sampled edge must show up in that edge, but never outside
   the lens. A flat transparent overlay would fail this test. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const makeServer=require('../tools/serve.cjs');

async function inspect(browser,address,lite) {
  const page=await browser.newPage({viewport:{width:900,height:405},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const messages=[];
  page.on('pageerror',e=>messages.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')messages.push(m.text());});
  try{
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
    await page.goto(address+'?seed=42'+(lite?'&lite=1':''));
    await page.locator('#loading').waitFor({state:'hidden'});
    const result=await page.evaluate(async()=>{
      await document.fonts.ready;
      const layer=Muchi.glass(),c=document.getElementById('scene').getContext('2d');
      document.getElementById('foyer').hidden=true;
      document.getElementById('game').classList.remove('entering');
      document.getElementById('meters').hidden=false;
      layer.invalidate();
      const main=document.getElementById('weightLens').getBoundingClientRect();
      document.getElementById('tip').hidden=true;
      const scale=c.canvas.width/innerWidth;
      const box=document.createElement('canvas');box.width=100;box.height=200;
      const probe=box.getContext('2d',{willReadFrequently:true});
      const values=striped=>{
        c.save();c.setTransform(scale,0,0,scale,0,0);
        c.fillStyle=Muchi.palette.paper;c.fillRect(0,0,innerWidth,innerHeight);
        if(striped){
          c.fillStyle=Muchi.palette.ink;
          c.fillRect(0,main.top+7,innerWidth,17);
        }
        c.restore();
        layer.draw(false,false,false);
        probe.clearRect(0,0,100,200);
        const x=Math.round((main.left+main.width*.5)*2),y=Math.round(main.top*2);
        probe.drawImage(layer.canvas,x-50,y-10,100,170,0,0,100,170);
        const pixels=probe.getImageData(0,0,100,170).data;
        const read=(dy,ch=0)=>pixels[((10+dy)*100+50)*4+ch];
        return {rim:[3,4,5,6,7,8,9].map(v=>read(v)),body:read(34),alpha:read(114,3),outside:read(142,3)};
      };
      const plain=values(false),target=values(true);
      const gl=layer.renderer.gl;
      const supported=!!document.createElement('canvas').getContext('webgl2');
      return {plain,target,caption:document.querySelector('#meterText [lang=ja]').textContent,
        gpu:layer.active,sky:Muchi.backdrop().active,band:layer.h,glError:gl?gl.getError():0,supported};
    });
    const {plain,target}=result;
    const change=Math.max(...plain.rim.map((a,i)=>a-target.rim[i]));
    assert.equal(result.caption,'体重');
    assert.equal(result.glError,0);
    assert(result.band<160,'HUD must use a cropped texture.');
    assert(change>14,'A dark bar must refract into the otherwise plain upper edge. '+JSON.stringify(result));
    assert(target.body<plain.body-20,'The lens centre should transmit the moving background.');
    assert(target.outside<4,'The lens should stop before the play field.');
    if(lite){assert(!result.gpu&&!result.sky);}
    else if(result.supported){assert(result.gpu&&result.sky,'Both shaders must link when WebGL 2 is available.');}
    assert.deepEqual(messages,[]);
    console.log((result.gpu?'WebGL 2':'Canvas')+' passed. Edge sample changed by '+change+' levels, HUD height '+result.band+' px.');
    if(result.gpu){
      const lost=await page.evaluate(()=>{
        const layer=Muchi.glass(),ext=layer.renderer.gl.getExtension('WEBGL_lose_context');
        if(!ext)return false;
        ext.loseContext();return true;
      });
      if(lost){
        await page.waitForFunction(()=>!Muchi.glass().active,null,{polling:50,timeout:5000});
        assert(await page.evaluate(()=>!!document.getElementById('glass').getContext('2d')));
        console.log('The lens layer switched to Canvas on GPU context loss.');
      }
    }
  }finally{await page.close();}
}
async function main(){
  const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
  const server=makeServer();
  try {
    await new Promise(res=>server.listen(0,'127.0.0.1',res));
    const url='http://127.0.0.1:'+server.address().port+'/';
    await inspect(browser,url,false);
    await inspect(browser,url,true);
  }finally{server.close();await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
// A Web Audio level check. No playback, capture, or audio export is involved.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const cues=['button','flip','back','select','pause','takeoff','wind','start','touchdown','paw','jump','fall','dive',
  'slide','land','eat','can','change','smash','clear','bump','won','lost'];
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
  try{
    const page=await browser.newPage();
    for(const name of ['game','sound'])await page.addScriptTag({path:path.join(__dirname,'../web/'+name+'.js')});
    const values=await page.evaluate(async list=>{
      async function probe(types,heavy=true,enabled=true,kind='sign',serial=0){
        const rate=44100,a=new OfflineAudioContext(2,rate*1.48,rate);
        const fx=new Muchi.Effects(enabled);
        fx.connect(a);fx.serial=serial;
        const run={weight:heavy?97:3,impact:heavy?1.65:.41,snacks:13,roof:{tier:1}};
        for(const name of types)fx.play(name,run,name==='land'?(heavy?758:344):name==='paw'?1:{kind,points:Muchi.treats[kind]?.points});
        const data=(await a.startRendering()).getChannelData(0);
        let sum=0,peak=0,end=0,mx=0,rolling=0,lo=0,med=0,chunk=Array(4410).fill(0);
        function meter(v,i){
          lo+=.0132*(v-lo);
          med+=.245*(v-med);
          const z=(v-lo+(v-med)*.59)**2;
          rolling+=z-chunk[i%4410];chunk[i%4410]=z;mx=Math.max(mx,rolling);
        }
        for(let i=0;i<data.length;i++){
          const v=data[i];meter(v,i);peak=Math.max(peak,Math.abs(v));sum+=v*v;
          if(Math.abs(v)>.001)end=i;
        }
        return {peak,energy:sum,duration:end/rate,loudness:Math.round(10*Math.log10(mx/4410)*10)/10};
      }
      const stats={};
      for(const event of list)stats[event]=await probe([event]);
      stats.light=await probe(['land'],false);
      stats.combo=await probe(['land','slide','can','smash','eat','eat','eat','change']);
      stats.mute=await probe(list,true,false);
      for(const kind of Object.keys(Muchi.treats)){
        const type=Muchi.treats[kind].points===5?'can':'eat';
        stats['food-'+kind]=await probe([type],true,true,kind);
      }
      stats.over=await probe(['clear'],true,true,'crate');
      for(const cue of ['jump','dive','land','change','eat','slide','bump','paw','smash'])
        stats[cue+'Light']=await probe([cue],false,true,'fish',14);
      return stats;
    },cues);
    if(process.env.VERBOSE)console.table(values);
    const levels=Object.entries(values).filter(([k])=>!['paw','pawLight','combo','mute'].includes(k)).map(([,v])=>v.loudness);
    const range=Math.max(...levels)-Math.min(...levels);
    console.log('100 ms weighted foreground level spread (including all treats): '+range.toFixed(1)+' dB');
    assert(range<3,'Foreground cues should be within 3 dB');
    assert(values.paw.loudness<Math.min(...levels)-3,'Paw taps under the foreground');
    for(const key of [...cues,'light','combo']){
      const value=values[key];
      assert(value.duration>.025&&value.duration<1.44,key+' duration');
      assert(value.peak>.01&&value.peak<.99,key+' peak '+value.peak);
    }
    assert.equal(values.mute.peak,0);
    assert(values.land.energy>values.light.energy*2);
    console.log(cues.length+' distinct cues checked. Heavy/light landing energy ratio '+
      (values.land.energy/values.light.energy).toFixed(2)+', simultaneous peak '+values.combo.peak.toFixed(3)+', mute silent.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

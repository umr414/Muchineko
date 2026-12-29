/* Two independent loops, one continuous clock. The camera changes distance
   and tone, never the playhead. Both tracks have their seam crossfaded in PCM. */
(function(M){
  'use strict';
  // Track trims are linear amplitudes, in front of the effects bus limiter.
  // Order is music, city, music low-pass cutoff and transition time.
  const mixes={
    title:[.665,.16,6900,.98],rise:[.218,.061,1480,.59],sky:[.261,.031,2100,.43],
    run:[.477,.133,11400,.91],pause:[.192,.079,1190,.27],
    lost:[.178,.064,1630,.36],won:[.36,.116,4980,.46]
  };
  function ease(p,value,a,time){
    const now=a.currentTime;
    if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
    else{const current=p.value;p.cancelScheduledValues(now);p.setValueAtTime(current,now);}
    p.setTargetAtTime(value,now,Math.max(.009,time*.279));
  }
  class Soundscape{
    constructor(){
      this.mode='title';this.height=0;
      this.tracks=[{name:'Last-Light',duration:84},{name:'Distant-City',duration:33.75}];
    }
    connect(a,music,effects){
      this.ctx=a;
      const cutoff=this.filter=a.createBiquadFilter();
      cutoff.type='lowpass';cutoff.frequency.value=mixes[this.mode][2];cutoff.Q.value=-2;
      cutoff.connect(music);
      for(const [i,part] of this.tracks.entries()){
        const gain=a.createGain();gain.gain.value=0;
        part.volume=gain.gain;
        gain.connect(i?effects:this.filter);
        part.ready=false;
        this.load(a,part,gain,i).catch(e=>{
          if(this.ctx===a)console.warn('Could not load '+part.name+'.',e.message);
        });
      }
    }
    async load(a,part,gain,i){
      const file=part.name+'.mp3';
      const res=await fetch(window.muchiAudio?.[file]||'audio/'+file);
      if(!res.ok)throw Error('Audio request failed ('+res.status+')');
      const buffer=await a.decodeAudioData(await res.arrayBuffer());
      if(this.ctx!==a||a.state==='closed')return;
      const source=a.createBufferSource();
      source.buffer=buffer;source.loop=true;
      source.loopEnd=Math.min(buffer.duration,part.duration);
      source.connect(gain);
      part.source=source;part.ready=true;
      source.start();
      ease(part.volume,this.level(i),a,this.mode==='title'?1.33:.86);
    }
    level(i){
      const v=mixes[this.mode][i];
      return i===1&&this.mode==='run'?v*(1+this.height*.52):v;
    }
    set(mode){
      if(this.mode===mode)return;
      this.mode=mode;
      if(!this.ctx)return;
      const a=this.ctx,values=mixes[mode];
      this.tracks.forEach((part,i)=>{if(part.ready)ease(part.volume,this.level(i),a,values[3]);});
      ease(this.filter.frequency,values[2],a,values[3]*1.28);
    }
    altitude(view){
      if(this.mode!=='run')return;
      const next=M.clamp(view/224,-1,1);
      if(Math.abs(next-this.height)<.08)return;
      this.height=next;
      const city=this.tracks[1];
      if(city.ready)ease(city.volume,this.level(1),this.ctx,.77);
    }
  }
  M.Soundscape=Soundscape;
})(window.Muchi);

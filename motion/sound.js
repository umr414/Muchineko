/* Synthesized foley. All timing is on the audio clock, including the tiny
   gaps between contacts. The music and ambience live separately in mix.js. */
(function(M){
  'use strict';
  const clamp=M.clamp;
  // Calibrated against the highest 100 ms of each effect with a bass rolloff
  // and treble shelf. Running contacts sit under the interactive cues.
  const trim={button:2.2,flip:1,back:1.62,select:1.75,pause:2.05,takeoff:.78,
    wind:1,start:1.86,touchdown:1.05,paw:3.88,jump:.88,fall:2.04,dive:1.21,
    slide:.66,eat:1.91,can:.51,change:1,smash:.55,clear:1.8,bump:.53,won:.42,lost:.56};
  const defaults=Object.freeze({music:85,effects:60});
  const setting=(value,key)=>Number.isFinite(value)?clamp(Math.round(value),0,100):defaults[key];
  // A squared taper gives finer control near silence. The music has 6 dB of
  // headroom above the old mix. 100% effects restores the original gain.
  const amplitude=(key,value)=>(value/100)**2*(key==='music'?2:1);
  class Effects{
    constructor(enabled,levels={}){
      this.enabled=enabled;this.active=new Set();this.last={};this.serial=0;this.fade=0;
      this.mix=M.Soundscape?new M.Soundscape():null;
      this.levels={music:setting(levels?.music,'music'),effects:setting(levels?.effects,'effects')};
    }
    volume(key,value){
      if(key!=='music'&&key!=='effects')return;
      const amount=this.levels[key]=setting(value,key);
      const a=this.ctx;
      if(!a||a.state==='closed')return;
      const p=this.channels[key].gain,now=a.currentTime;
      const target=amplitude(key,amount);
      if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
      else {const last=p.value;p.cancelScheduledValues(now);p.setValueAtTime(last,now);}
      // A short ramp reaches actual zero and follows quick drags without clicks.
      p.linearRampToValueAtTime(target,now+.025);
    }
    connect(a){
      this.ctx=a;
      this.master=a.createGain();
      this.master.gain.value=.68;
      const limiter=a.createDynamicsCompressor();
      limiter.threshold.value=-11;limiter.knee.value=10;limiter.ratio.value=4.6;
      limiter.attack.value=.002;limiter.release.value=.107;
      limiter.connect(this.master);this.master.connect(a.destination);
      this.channels={music:a.createGain(),effects:a.createGain()};
      for(const [key,node] of Object.entries(this.channels)){
        node.gain.value=amplitude(key,this.levels[key]);
        node.connect(limiter);
      }
      // Both dry effects and their delayed tails follow the same fader.
      const bus=this.out=this.channels.effects;
      // A quiet, very short stereo room for metallic and wooden transients.
      // Keep all low impacts dry so they don't smear the next landing.
      this.room=a.createGain();this.room.gain.value=.17;
      const damp=a.createBiquadFilter();damp.type='lowpass';damp.frequency.value=2580;
      this.room.connect(damp);
      for(const [delay,pan,level] of [[.036,-.55,.9],[.063,.65,.52]]){
        const tap=a.createDelay(.1),gain=a.createGain();
        tap.delayTime.value=delay;gain.gain.value=level;
        damp.connect(tap);tap.connect(gain);
        if(a.createStereoPanner){
          const side=a.createStereoPanner();side.pan.value=pan;gain.connect(side);side.connect(bus);
        }else gain.connect(bus);
      }
      this.noise=a.createBuffer(1,Math.round(a.sampleRate*1.51),a.sampleRate);
      const samples=this.noise.getChannelData(0),rnd=M.random(23192);
      for(let i=0;i<samples.length;i++)samples[i]=rnd()*2-1;
    }
    unlock(){
      if(!this.enabled)return;
      try{
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        if(!this.ctx||this.ctx.state==='closed'){
          this.connect(new Context({latencyHint:'interactive'}));
          this.mix?.connect(this.ctx,this.channels.music,this.channels.effects);
        }
        if(this.fading){
          clearTimeout(this.fade);this.fading=false;
          const param=this.master.gain,t=this.ctx.currentTime;
          param.cancelScheduledValues(t);
          param.setTargetAtTime(.68,t,.034);
        }
        if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
      }catch(_){this.ctx=null;}
    }
    stop(){
      if(!this.ctx)return;
      for(const source of this.active)try{source.stop();}catch(_){}
      this.active.clear();this.last={};
    }
    suspend(){
      const a=this.ctx;
      if(!a||a.state==='closed'||this.fading)return;
      this.fading=true;
      this.master.gain.cancelScheduledValues(a.currentTime);
      this.master.gain.setTargetAtTime(0,a.currentTime,.014);
      this.fade=setTimeout(()=>{
        this.stop();
        if(a.state==='running')a.suspend().catch(()=>{});
      },88);
    }
    play(type,g,detail){
      const a=this.ctx;
      // Keep the mix in step with the camera even when starting muted.
      if(type==='takeoff'||type==='wind')this.mix?.set('rise');
      if(type==='start')this.mix?.set('sky');
      if(type==='touchdown')this.mix?.set('run');
      if(type==='won'||type==='lost')this.mix?.set(type);
      if(type==='back'&&this.mix?.mode==='rise')this.mix.set('title');
      if(!a||!this.enabled||a.state==='closed'||this.fading)return;
      const now=a.currentTime+.002;
      // Multiple ticks can be delivered together after a slow frame. Keep
      // separate bites audible without stacking them into a single loud spike.
      const at=type==='eat'?Math.min(now+.107,Math.max(now,(this.last.eat??-1)+.052)):now;
      if(type==='paw'&&at-(this.last.paw??-1)<.075)return;
      this.last[type]=at;
      const mass=(g?.weight||0)*.01,weight=1-mass*.31;
      const n=++this.serial,variation=1+Math.sin(n*2.57)*.055;
      let level=type==='land'?1.105/(1+.9*(g?.impact||.44)):trim[type]||1;
      if(type==='eat'&&detail?.points>1)level*=detail.kind==='milk'?.56:detail.kind==='dango'?.735:.67;
      if(type==='can'&&detail?.kind==='bento')level*=1.53;
      const record=(source,env,start,duration,offset=0,room=false)=>{
        if(offset)source.start(start,offset);else source.start(start);
        source.stop(start+duration+.008);
        this.active.add(source);
        if(room)env.connect(this.room);
        source.onended=()=>{this.active.delete(source);source.disconnect();env.disconnect();};
      };
      const env=(time,volume,len,rise,tail)=>{
        volume*=level;
        const e=a.createGain(),p=e.gain;
        p.setValueAtTime(0,time);
        p.linearRampToValueAtTime(volume,time+rise);
        p.exponentialRampToValueAtTime(Math.max(.0001,volume*tail),time+rise+(len-rise)*.54);
        p.exponentialRampToValueAtTime(.00008,time+len);
        e.connect(this.out);
        return e;
      };
      // Three breakpoints form bent pitches instead of uniform beeps.
      const tone=(hz,body,end,len,volume,delay=0,bend=.24,tri=false,room=false)=>{
        const t=at+delay,src=a.createOscillator();
        src.type=tri?'triangle':'sine';
        const pitch=src.frequency;
        pitch.setValueAtTime(hz,t);
        pitch.exponentialRampToValueAtTime(body,t+len*bend);
        pitch.exponentialRampToValueAtTime(end,t+len);
        const e=env(t,volume,len,Math.min(.003,len*.16),.145);
        src.connect(e);record(src,e,t,len,0,room);
      };
      // Filtered air, paper, grit and short resonant rubber chirps.
      const brush=(start,peak,end,len,volume,delay=0,rise=.06,q=.91,room=false)=>{
        const t=at+delay,src=a.createBufferSource(),filter=a.createBiquadFilter();
        src.buffer=this.noise;filter.type='bandpass';filter.Q.value=q;
        filter.frequency.setValueAtTime(start,t);
        filter.frequency.exponentialRampToValueAtTime(peak,t+len*Math.max(.18,rise));
        filter.frequency.exponentialRampToValueAtTime(end,t+len);
        const e=env(t,volume,len,rise*len,rise>.2?.35:.184);
        src.connect(filter);filter.connect(e);
        record(src,e,t,len,(n*.137+delay*3.92)%.37,room);
      };
      const wood=(pitch,level,delay=0)=>{
        tone(1.54*pitch,pitch,pitch*.87,.094,level,delay,.082,true,true);
        tone(pitch*3.05,pitch*2.54,pitch*2.44,.039,level*.325,delay,.07);
        brush(2520,3610,722,.044,level*1.48,delay,.024,.68);
      };
      const kick=(base,amp,len,delay=0)=>{
        tone(base*3.6,base*1.22,base*.72,len,amp,delay,.155);
        tone(base*5.5,base*2.61,base*1.72,len*.63,amp*.43,delay,.19,true);
      };
      const squish=(pitch,amp,delay=0)=>{
        // Press, wet squeak, then a second springy release.
        tone(pitch*1.56,pitch*.69,pitch*1.72,.145,amp,delay,.32);
        brush(pitch*4.2,pitch*2.23,pitch*6.8,.154,amp*2.22,delay,.126,3.19);
        tone(pitch*1.28,pitch*2.4,pitch*2.03,.11,amp*.51,delay+.056,.41);
        brush(1310,2206,640,.059,amp*.69,delay+.061,.034,1.32);
      };
      const swish=(low,high,len,level,delay=0)=>{
        brush(low,high,high*.58,len,level,delay,.405,1.08);
        brush(low*.54,high*.36,low*.72,len*.86,level*.76,delay+.021,.47,.68);
      };
      switch(type){
        case 'paw':{
          const rear=(detail||0)%2;
          const roof=g?.roof,steel=roof?.tier<=1,road=roof?.tier===4;
          const base=(steel?406:road?176:256)*(rear?.83:1.07)*variation*weight;
          const level=(rear?.058:.078)*(1+mass*.57);
          tone(base*1.7,base,base*.73,.066,level,0,.12,true,steel);
          brush(1160,steel?3250:1780,370,.06,level*1.23,0,.06,.83);
          if(!rear)tone(base*1.43,base*.76,base*.55,.046,level*.46,.032,.23);
          break;
        }
        case 'jump':
          squish(308*variation*weight,.208);
          kick(132*weight,.168,.089);
          swish(390,2500*weight,.24,.202,.012);
          tone(375*weight,629*weight,903*weight,.18,.086,.018,.43);
          break;
        case 'fall':
          swish(2507,386,.395,.219);break;
        case 'dive':
          swish(3670,498,.208,.358);
          tone(648*weight,267*weight,78,.204,.134,0,.48,true);break;
        case 'land':{
          const impact=clamp(g?.impact||.5,.18,1.84);
          const speed=clamp((detail||300)/767,0,1);
          kick(98*weight,.205+.204*impact,.137+.095*impact);
          squish(261*weight*variation,.109+.065*impact,.012);
          brush(1340,1876,212,.16+.08*speed,.138+.185*speed,.002,.025,.61);
          if(impact>.82)wood(221*weight,.095*impact,.036);
          if(impact>1.14)kick(101,.098*impact,.147,.119);
          break;
        }
        case 'slide':
          brush(2440,3714,384,.472,.336,0,.076,.84);
          brush(516,984,164,.42,.247,.021,.24,1.85);
          for(let i=0;i<5;i++)brush(2790,3800,760,.064,.116-.013*i,.049+i*.061,.03,.72);
          tone(405,223,175,.23,.075,.007,.37,true);
          break;
        case 'eat':{
          const kind=detail?.kind;
          const freq=(kind==='fish'?772:kind==='paw'?513:kind==='dango'?703:574)*variation;
          if(kind==='milk'){
            tone(440,684,554,.166,.14,0,.48,false,true);
            squish(412,.121,.035);break;
          }
          if(kind==='nigiri'||kind==='onigiri')squish(354,.117,.014);
          if(kind==='dango')wood(614,.11,.045);
          tone(freq*.72,freq*1.43,freq*1.18,.103,.166,0,.36);
          brush(1890,3560,740,.065,.241,.001,.023,.72);
          brush(2880,1770,770,.049,.166,.036,.019,1.1);
          tone(211,139,126,.061,.115,.025,.27,true);
          break;
        }
        case 'can':
          squish(306,.16);
          if(detail?.kind==='bento'){
            wood(591,.163);wood(764,.123,.061);
            brush(2281,3706,746,.2,.212,.03,.172,.85);break;
          }
          wood(761,.151);
          tone(1440,1478,1430,.35,.139,.013,.09,false,true);
          tone(2280,2260,2213,.237,.061,.013,.11,false,true);
          brush(3900,5170,1070,.156,.24,.064,.05,.75);
          tone(480,977,1260,.17,.14,.081,.47);
          break;
        case 'change':
          squish(192*weight,.19);
          tone(631,348,303,.23,.156,.015,.34,true,true);break;
        case 'bump':
          kick(94,.38,.235);
          wood(273,.25,.009);
          brush(3680,1160,234,.256,.312,0,.02,.6);
          tone(468,271,92,.241,.15,.039,.28,true);break;
        case 'smash':
          wood(360,.26);kick(118,.31,.155);
          brush(960,3670,810,.196,.51,.006,.062,.52);
          for(let i=0;i<3;i++)wood(510+i*131,.105-i*.022,.074+i*.055);
          break;
        case 'clear':
          if(detail?.kind==='sign')swish(613,2630,.143,.179);
          else wood(669*variation,.265);
          break;
        case 'lost':
          tone(338,178,85,.487,.28,.01,.53,true,true);
          swish(2750,317,.392,.227);break;
        case 'won':
          kick(124,.289,.183);wood(517,.165,.047);
          brush(1270,3770,2250,.393,.257,.039,.24,.74,true);
          tone(671,1207,1213,.465,.178,.042,.174,false,true);break;
        case 'takeoff':
          wood(390,.176);squish(269,.112);
          swish(174,1290,.953,.321,.083);
          brush(317,759,368,.851,.14,.354,.46,2.24);
          break;
        case 'wind':swish(239,1450,.905,.241,.042);break;
        case 'start':swish(1670,390,1.055,.226,.028);break;
        case 'touchdown':brush(269,1540,228,.367,.234,0,.27,.88);wood(229,.1,.11);break;
        case 'flip':case 'back':
          wood(type==='flip'?426:354,.122);
          swish(type==='flip'?390:2104,type==='flip'?2300:427,.371,.216,.025);
          brush(2680,4410,1580,.133,.094,.132,.51,1.04,true);break;
        case 'select':
          wood(590*variation,.147);squish(403,.09,.021);break;
        case 'pause':case 'button':
          wood(type==='pause'?352:456,.17);
          tone(412,528,463,.097,.099,.024,.19);
          break;
      }
    }
  }
  M.Effects=Effects;
})(window.Muchi);

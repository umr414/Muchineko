/* Shared settings for the title, pause screen and results. The glass
   renderer samples the same animated bounds as the browser's hit targets. */
(function(M){
  'use strict';
  const $=id=>document.getElementById(id);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  class Settings{
    constructor(scene,foyer,fx,prefs,save,reframe){
      this.root=$('mixOverlay');
      this.card=$('mixPanel');
      this.foyer=foyer;
      this.glass=scene.glass;
      this.fx=fx;
      this.open=false;
      this.u=0;
      const labels=()=>{
        for(const el of [$('sound'),$('mixMute')]){
          el.setAttribute('aria-pressed',String(!prefs.sound));
          el.setAttribute('aria-label',prefs.sound?'Mute sound':'Enable sound');
        }
      };
      const toggle=()=>{
        fx.enabled=prefs.sound=!prefs.sound;
        if(prefs.sound){fx.unlock();fx.play('button');}else fx.suspend();
        save();labels();
      };
      $('mixMute').onclick=$('sound').onclick=toggle;
      labels();
      $('settings').onclick=()=>this.show(true);
      $('mixClose').onclick=()=>this.show(false);
      this.root.onclick=e=>{if(e.target===this.root)this.show(false);};
      this.card.addEventListener('scroll',()=>this.glass.invalidate(),{passive:true});
      this.fields=[];
      for(const key of ['music','effects']){
        const slider=$(key+'Level'),label=$(key+'Value');
        this.fields.push(slider);
        const render=()=>{
          const v=fx.levels[key];
          slider.value=String(v);
          slider.style.setProperty('--level',v+'%');
          slider.setAttribute('aria-valuetext',v+'%');
          label.value=v+'%';
        };
        render();
        slider.oninput=()=>{
          fx.volume(key,slider.valueAsNumber);
          render();
          save();
        };
        // Give a single sound sample on release, never a stream of ticks.
        if(key==='effects')slider.onchange=()=>{
          clearTimeout(this.sample);
          this.sample=setTimeout(()=>{if(this.open&&fx.enabled&&fx.levels.effects)fx.play('select');},45);
        };
      }
      const scale=$('screenSize');
      const renderSize=()=>{
        scale.value=String(prefs.screenSize);
        const value=scale.value+'%';
        $('sizeValue').value=value;
        scale.setAttribute('aria-valuetext',value);
        scale.style.setProperty('--level',((scale.valueAsNumber-scale.min)*100/(scale.max-scale.min))+'%');
      };
      renderSize();
      this.fields.push(scale);
      scale.oninput=()=>{
        prefs.screenSize=scale.valueAsNumber;
        renderSize();save();reframe();
      };
    }
    get active(){return this.open||this.u>0;}
    show(open){
      if(open===this.open||open&&this.foyer.visible&&this.foyer.travel!==null)return;
      const fx=this.fx;
      this.open=open;
      $('settings').setAttribute('aria-expanded',String(open));
      if(open){
        this.previous=fx.mix.mode;
        this.root.hidden=false;
        this.host=this.foyer.visible?$('foyer'):$('panel');
        for(const el of [$('foyer'),$('overlay'),$('tap')])el.inert=true;
        this.card.scrollTop=0;
        fx.unlock();fx.play('flip');
        // Preview the running mix without restarting either loop.
        fx.mix.set('run');
        this.fields[0].focus({preventScroll:true});
      }else{
        clearTimeout(this.sample);
        fx.play('back');fx.mix.set(this.previous);
      }
      this.paint(reduced.matches?Number(open):this.u);
    }
    key(e){
      if(!this.active)return false;
      if(e.code==='Escape'||e.code==='KeyP'){
        e.preventDefault();this.show(false);
      }else if(e.key==='Tab'){
        const order=[$('mixMute'),$('mixClose'),...this.fields];
        const at=order.indexOf(document.activeElement);
        const next=(at+(e.shiftKey?-1:1)+order.length)%order.length;
        e.preventDefault();order[next].focus({preventScroll:true});
      }
      // Leave normal range input keys to the browser.
      return true;
    }
    tick(dt){
      const to=Number(this.open);
      if(this.u!==to)this.paint(reduced.matches?to:M.clamp(this.u+(to?1:-1)*dt/.34,0,1));
    }
    paint(u){
      this.u=u;
      const a=M.smooth(u);
      this.foyer.audio=M.smooth(u/.84);
      this.foyer.dirty=true;
      this.host.style.opacity=u?String(1-M.smooth(u/.64)):'';
      this.root.style.opacity=String(M.smooth((u-.18)/.82));
      this.card.style.transform='translateY('+(-18*(1-a))+'px) scale('+(.86+.14*a)+')';
      this.glass.invalidate();
      if(!this.open&&u===0){
        this.root.hidden=true;
        for(const el of [$('foyer'),$('overlay'),$('tap')])el.inert=false;
        $('settings').focus({preventScroll:true});
      }
    }
  }
  M.Settings=Settings;
})(window.Muchi);

// A single reversible vertical camera track. Both ends are at rest.
// The simulation advances only during the last part of the descent.
(function(M){
  'use strict';
  const $=id=>document.getElementById(id);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const {clamp,smooth,mix}=M;
  class Passage {
    constructor(scene){
      this.scene=scene;
      this.u=0;
      this.destination=null;
      this.recap=0;
      this.lastAlpha=-1;
      this.lastNote=-1;
      this.note=$('flightNote');
      this.hud=[$('meters'),$('pause')];
    }
    get lift(){return smooth(this.u)**1.52;}
    get arriving(){return !this.destination&&this.lift<.19;}
    get moving(){return this.u>0||!!this.destination;}
    climb(to,run){
      this.destination=to;
      this.recap=to.recap?1.12:0;
      if(to.recap){
        const s=run.snacks;
        $('result').textContent=(to.record?'New best   ·   ':'')+run.distance+' m   ·   '+s+(s===1?' snack':' snacks');
      }
    }
    descend(){
      this.destination=null;
      this.u=reduced.matches?0:1;
    }
    advance(dt){
      if(this.destination){
        if(this.u<1)this.u=reduced.matches?1:Math.min(1,this.u+dt/1.24);
        else this.recap=Math.max(0,this.recap-dt);
        if(this.u===1&&this.recap<=0){
          const to=this.destination;
          this.destination=null;
          return to;
        }
      }else if(this.u>0)this.u=reduced.matches?0:Math.max(0,this.u-dt/1.54);
      return null;
    }
    pose(blocked){
      const alpha=smooth(1-this.u/.28);
      if(alpha!==this.lastAlpha){
        this.lastAlpha=alpha;
        for(const node of this.hud){
          node.style.opacity=alpha===1?'':String(alpha);
          node.style.transform=alpha===1?'':'translateY('+(-32*(1-alpha))+'px)';
          node.style.visibility=alpha===0?'hidden':'';
        }
        $('pause').disabled=alpha<.36;
        this.scene.glass.invalidate();
      }
      const show=blocked||!this.recap?0:smooth((this.u-.61)/.31)*smooth(this.recap/.29);
      if(show!==this.lastNote){
        this.lastNote=show;
        this.note.hidden=show===0;
        this.note.disabled=show<.15;
        this.note.style.opacity=String(show);
        this.note.style.transform='translate(-50%,-50%) translateY('+(17*(1-show))+'px)';
        this.scene.glass.invalidate();
      }
    }
  }

  // One measured height and two staggered sets of rows. A rapid reversal
  // walks the same track backwards, including the moving glass controls.
  class Leaves {
    constructor(glass){
      this.glass=glass;
      this.root=$('leaves');
      this.nodes=[$('summary'),$('selection')];
      this.u=this.page=0;
    }
    choose(page,immediate=false){
      this.page=page;
      if(immediate||reduced.matches)this.u=page;
      this.nodes.forEach((el,i)=>{
        el.hidden=false;
        el.setAttribute('aria-hidden',String(i!==page));
        for(const b of el.querySelectorAll('button'))b.disabled=i!==page;
      });
      $('panel').scrollTop=0;
      this.rows=[[...this.nodes[0].children],[$('routeHeader'),...$('routeList').children,$('back')]];
      this.layout();
    }
    tick(dt){
      if(this.page===this.u)return;
      this.u=reduced.matches?this.page:clamp(this.u+(this.page?1:-1)*dt/.468,0,1);
      this.layout();
    }
    layout(){
      if(!this.rows)return;
      const done=this.page===this.u;
      this.root.classList.toggle('turning',!done);
      this.nodes.forEach((el,i)=>{el.hidden=done&&i!==this.page;});
      this.root.style.height=done?'':mix(this.nodes[0].offsetHeight,this.nodes[1].offsetHeight,smooth(this.u))+'px';
      this.rows.forEach((nodes,i)=>{
        for(let n=0;n<nodes.length;n++){
          const a=smooth(((i?this.u:1-this.u)-.38-n*.036)/.416);
          const el=nodes[n];
          el.style.opacity=done?'':String(a);
          el.style.transform=done?'':'translateY('+((i?1:-1)*19*(1-a))+'px)';
        }
      });
      this.glass.invalidate();
    }
  }
  M.Passage=Passage;
  M.Leaves=Leaves;
})(window.Muchi);

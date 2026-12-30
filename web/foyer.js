/* One continuous camera for the poster, station list and jumping lesson.
   Navigation always starts from the currently displayed mixture. */
(function(M){
  'use strict';
  const $=id=>document.getElementById(id);
  const P=M.palette, K=P.ink,F=P.paper,R=P.red;
  const {smooth,mix,clamp}=M,{shape,line,ellipse}=M.ink;
  const {PI,sin,cos,exp,min,max,abs}=Math;
  const phase=(v,lo,hi)=>smooth((v-lo)/(hi-lo));
  const ease=x=>x*x*x*(x*(x*6-15)+10);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const one=(i,n=4)=>Array.from({length:n},(_,k)=>Number(k===i));
  const names=['朝の散歩','電線の上','夕暮れの帰り道','無限'];
  const tips=[
    ['Hold to jump higher.','Tap for a short jump. Hold or swipe up to jump higher. You can also hold Space.'],
    ['Each bite adds weight.','Follow the snack trail for the best score. Run to get lighter. In Endless, new snacks stop at 90% weight.'],
    ['Pick a path.','Jump at red flags to climb. Lower roofs can catch you. Swipe down or press S to slide under signs. Jump over barriers.']
  ];
  class Blend {
    constructor(values){this.set(values,0);}
    set(values,seconds){
      this.start=this.value||values;this.target=values;this.duration=seconds;
      this.elapsed=0;this.u=seconds?0:1;if(!seconds)this.value=values;
    }
    tick(dt){
      if(this.u===1)return this.value;
      this.elapsed+=dt;this.u=reduced.matches?1:min(1,this.elapsed/this.duration);
      const s=ease(this.u);
      this.value=this.target.map((v,i)=>mix(this.start[i],v,s));
      return this.value;
    }
  }

  // Folded wings, crease and underside share a nose. Only the paper plane
  // moves to the chosen station when the camera glides toward the route map.
  function plane(c,x,y,k,angle,t){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
    const roll=.84+.13*sin(t*3.23);
    c.scale(1,roll);
    shape(c,'M-26 -14L23 0 -9 4Z',R);
    shape(c,'M-9 4L23 0 -16 13Z','#a22219');
    shape(c,'M-9 4L23 0 -2 17 -7 8Z',R);
    shape(c,'M-26 -14L23 0 -19 -3Z','#e05240');
    line(c,-21,-11,20,-.8,P.alpha(1,.51),.69);
    c.restore();
  }
  function stamp(c,x,y,k,tilt) {
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(k,k);
    shape(c,'M-12 -15H12Q15 -15 15 -12V12Q15 15 12 15H-12Q-15 15 -15 12V-12Q-15 -15 -12 -15Z',R);
    shape(c,'M-10 -12H10Q12 -12 12 -10V10Q12 12 10 12H-10Q-12 12 -12 10V-10Q-12 -12 -10 -12Z',null,F,.77);
    c.fillStyle=F;c.textAlign='center';c.textBaseline='middle';c.font='500 19px Zen';c.fillText('猫',.04,.47);
    c.restore();
  }
  function letters(c,str,x,y,width,weight,tracking,show,reverse=0){
    if(show<=.001)return;
    const text=Array.from(str);
    c.save();c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=K;
    c.font=weight+' 100px Space,sans-serif';
    const steps=text.map(ch=>c.measureText(ch).width+tracking);
    const length=steps.reduce((s,n)=>s+n,0)-tracking;
    const ratio=width/length;
    c.translate(x,y);c.scale(ratio,ratio);
    let walk=0;
    for(let i=0;i<text.length;i++){
      const stagger=(reverse?text.length-1-i:i)*.041;
      const amt=phase(show,stagger,.598+stagger),off=1-amt;
      if(amt>.001){
        c.save();
        if(off>.001){
          c.beginPath();c.rect(walk-19,-100,steps[i]+48,110);c.clip();
          c.translate(walk,92*off);
          c.rotate(-off*.158);
          c.globalAlpha*=min(1,amt*2.6);
        }else c.translate(walk,0);
        c.fillText(text[i],0,0);c.restore();
      }
      walk+=steps[i]*(1+off*.12);
    }
    c.restore();
  }

  function skyPlane(c,p) {
    const {w,h,t,menu,route,guide,enter,port,exit,chosen}=p;
    const k=phase(enter,.12,.81);
    const homeX=w*(port?.172:.612)+sin(.74*t)*w*.025;
    const homeY=h*(port?.382:.218)+cos(1.15*t)*8;
    const bend=sin(menu*PI);
    const x=mix(-41,homeX,k)+route*(w*.112+chosen*29)+guide*w*.194+bend*w*.106;
    const y=mix(h*.65,homeY,k)-sin(k*PI)*h*.254+menu*h*.024-bend*h*.144+exit*h*.58;
    const angle=-.27+.173*sin(1.42*t)+.88*bend+exit*2.55;
    const s=(port?.59:.73)*(1+sin(k*PI)*1.1);
    c.save();c.globalAlpha=(1-exit)*phase(enter,.12,.3);
    c.translate(x,y);
    // A short interrupted trail follows the paper rather than marking its whole flight.
    c.save();c.rotate(angle);c.scale(s,s);
    c.lineWidth=1.37;c.strokeStyle=P.alpha(0,.41);c.setLineDash([4.4,6.4]);
    c.lineDashOffset=-t*13;
    c.beginPath();c.moveTo(-30,1);c.bezierCurveTo(-60,9,-77,-16,-112,-3);c.stroke();c.restore();
    plane(c,0,0,s,angle,t);c.restore();
  }
  function wordmark(c,p) {
    const {x,w,h,port,enter,menu,guide,route,exit,backY,barH,panelWidth}=p;
    const life=1-phase(exit,0,.55);
    if(life<=.001||p.audio===1)return;
    c.save();c.globalAlpha=life;
    c.translate(-p.audio*32,exit*h*1.72);
    c.globalAlpha*=1-p.audio;
    // On tablets lift the whole mark into the clear air above the
    // solar limb. Measure the chord at the actual tagline baseline.
    const tall=1-phase(w/h,1.18,2.15),compact=port?phase(w/h,.73,1):0;
    const top=h*(port?.098-.012*compact:.218-.099*tall);
    const base=h*(port?.217-.026*compact:.451-.199*tall);
    const caption=base+(port?34-6*compact:34);
    const limb=Math.sqrt(max(0,M.sun.radius(w,h)**2-(h*.5-caption-10)**2));
    const width=port?min(panelWidth*1.014,406):min(w*.37,w*.5-x-limb-14);
    const nameX=mix(x-4,x+barH+15,menu);
    const nameY=mix(base,backY+barH*.664,menu);
    const size=mix(width,port?166:155,menu);
    const glyph=phase(enter,.327,.928);
    letters(c,'Muchineko',nameX,nameY,size,Math.round(mix(570,525,menu)),-6.4,glyph);
    const tag=phase(enter,.334,.764)*(1-phase(menu,0,.715));
    if(tag>.002){
      c.save();c.globalAlpha*=tag;
      const yy=top+20*(1-tag);
      stamp(c,x+14,yy,.97*tag,-.07+(1-tag)*.38);
      c.textAlign='left';c.textBaseline='middle';c.fillStyle=K;c.font='500 22px Zen';
      for(let i=0;i<4;i++)c.fillText('むちねこ'[i],x+44+i*29.4,yy+(1-tag)*(i+1)*4);
      c.restore();
    }
    const tagline=phase(enter,.53,.92)*(1-phase(menu,0,.45));
    if(tagline>.001){
      c.save();c.globalAlpha*=tagline;
      c.textBaseline='middle';c.fillStyle=P.tone(.108);c.font='415 '+(port?17.6:18.4)+'px Space';
      c.fillText('The more you eat, the shorter you jump.',x+1,caption+(1-tagline)*19,width);
      c.restore();
    }
    const options=[['Routes',route],['How to play',guide]];
    for(const [title,a] of options){
      const appear=phase(a,.19,.94)*phase(enter,.43,.92);
      if(appear<=.001)continue;
      c.save();c.globalAlpha*=appear;
      const hdr=p.contentY-21;
      letters(c,title,x-2,hdr,title==='Routes'?124:217,480,-4.2,appear);

      c.restore();
    }
    c.restore();
  }

  function drawCat(c,p,model) {
    const {t,w,h,enter,menu,port,exit,route,guide,chosen,parX,parY,roofY,practice,topic}=p;
    const arrives=phase(enter,.328,.836);
    if(arrives<.01||exit>.61)return;
    const landing=phase(enter,.698,.846);
    const step=sin(PI*menu);
    const turn=sin(PI*p.switching);
    const bounce=sin(PI*phase(enter,.784,.93));
    const walk=sin(t*1.72);
    const x=w*(port?.565:.758)+p.audio*w*(port?.048:.017)+parX*8+route*(-w*.053+chosen*18)+guide*w*(port?.024:.012)+
      (1-arrives)*w*.327+step*w*.052;
    const size=(port?min(w*.482,h*.274):min(w*.255,h*.524))*(1-(port?.237:.088)*route-.186*guide+.107*step+.056*turn);
    const floor=roofY-1;
    const jump=(1-arrives)*h*.188+sin(arrives*PI)*h*.186+step*42+turn*18+p.hop*33+practice;
    const y=floor-jump;
    const closed=max(0,1-abs((t+2.21)%4.17-2.09)/.105);
    const blink=max(closed,p.hop*.89,bounce*.9);
    const lean=parX*.06+.036*walk+.048*turn;
    const gaze=-.08+.087*sin(t*1.16)+.09*parX+.17*guide;
    const yaw=-.568+route*(.32-.21*chosen)+guide*.46+step*.59+turn*.422-.37*(1-arrives)+p.hop*.55+1.6*exit;
    const tint=guide*topic[1];
    const pose={time:t,yaw,look:gaze,force:reduced.matches,tilt:.067+.086*sin(t*.97)+parX*.078+turn*.16+step*.22+p.hop*.12,
      nod:-.079-.053*cos(t*1.19)+parY*.123-bounce*.3+.12*route,blink,lean,
      squat:bounce+max(0,1-arrives)*.31+sin(PI*exit)*.53,
      reach:clamp(.93*p.hop+.73*step+.75*tint*max(0,cos(t*3.3)),0,1),lift:practice*.01,
      tail:.142*sin(t*.84)+.19*step,weight:.29+tint*(.39+.30*sin(t*2.4))};
    c.save();
    M.groom(pose,arrives*(1-phase(guide+step+turn,0,.8))*(1-phase(exit,0,.22))*(1-p.hop));
    model.draw(c,x,y,size,pose);
    if(tint>.01){
      c.save();c.globalAlpha*=tint;
      const foodX=x-size*.573,foodY=y-size*.51+sin(t*2)*9;
      M.ink.tin(c,foodX,foodY,t,1.25);M.glow(c,foodX-9,foodY-14,14,F,.75);
      for(const [j,kind] of ['fish','onigiri','milk'].entries())
        M.ink.treat(c,kind,foodX+33*j-37,foodY+45+sin(t*2+j)*4,t+j,1.16);
      c.restore();
    }
    if(guide*topic[2]>.01){
      c.save();c.globalAlpha*=guide*topic[2];c.translate(x-size*.60,floor-33);
      shape(c,'M-10 0H10V26L0 20L-10 26Z',R);
      shape(c,'M-5 8L0 3L5 8M-5 15L0 10L5 15',null,F,2);
      c.restore();
    }
    c.restore();
  }
  const setStyle=(el,key,value)=>{if(el.style[key]!==value)el.style[key]=value;};
  const px=x=>Math.round(x*100)/100+'px';
  // Each moving lens follows its DOM hit target. Coordinates are measured
  // in the same poster units as the illustrated world, even across rotation.
  function place(el,x,y,w,h,opacity,p,press=0,rotation=0) {
    const a=clamp(opacity,0,1),d=p.d;
    setStyle(el,'width',px(w*d));setStyle(el,'height',px(h*d));
    setStyle(el,'opacity',String(Math.round(a*1000)/1000));
    const grow=1+press*.03;
    const trans='translate3d('+px((x-(grow-1)*w*.5)*d)+','+px((y-(grow-1)*h*.5)*d)+',0) scale('+grow+')'+(rotation?' rotate('+rotation+'rad)':'');
    setStyle(el,'transform',trans);
    if(el.tagName==='BUTTON'){
      const able=a>.31&&!p.exit;
      setStyle(el,'pointerEvents',able?'auto':'none');
      if(el.disabled===able)el.disabled=!able;
    }
  }
  class Foyer{
    constructor(scene,actions){
      this.scene=scene;this.actions=actions;
      this.model=new M.Mascot();this.cache={};
      this.visible=false;this.root=$('foyer');this.artist=$('scene');
      this.settings=$('preferences');this.holder=this.settings.parentElement;
      this.sections=new Blend(one(0,3));this.stages=new Blend(one(0));this.topics=new Blend(one(0,3));
      this.t=0;this.parX=0;this.parY=0;this.mouseX=0;this.mouseY=0;
      this.touches=new Map();this.courseNodes=[];
      const list=$('coursePicker');
      M.courses.forEach(({name},i)=>{
        const button=document.createElement('button');button.setAttribute('aria-label',name);
        const dot=document.createElement('span'),number=document.createElement('span');
        const word=document.createElement('strong'),label=document.createElement('small');
        dot.className='stop';number.className='number';number.textContent=i===3?'∞':'0'+(i+1);
        word.textContent=i===3?'Endless':name;label.lang='ja';
        button.append(dot,number,word,label);
        button.onclick=()=>this.choose(i);
        list.appendChild(button);this.courseNodes.push(button);
      });
      this.lessonNodes=[...$('guidePicker').children];
      this.lessonNodes.forEach((node,i)=>node.onclick=()=>this.teach(i));
      this.controls=['begin','loopBtn','mapBtn','helpBtn'].map($);
      $('begin').onclick=()=>this.depart();
      $('loopBtn').onclick=()=>this.depart(3);
      $('mapBtn').onclick=()=>this.navigate(this.page===1?0:1);
      $('helpBtn').onclick=()=>this.navigate(this.page===2?0:2);
      for(const el of [...this.controls,...this.settings.querySelectorAll('button')]){
        const motion={hover:0,down:0,k:0};this.touches.set(el,motion);
        el.addEventListener('pointerenter',e=>{motion.hover=e.pointerType==='mouse'?1:0;});
        el.addEventListener('pointerleave',()=>{motion.hover=0;motion.down=0;});
        const press=()=>{motion.down=1;if(!reduced.matches){motion.k=-2.8;motion.kick=this.t;}this.dirty=true;};
        el.addEventListener('pointerdown',press);
        el.addEventListener('keydown',e=>{if(!e.repeat&&['Enter','Space'].includes(e.code))press();});
        el.addEventListener('keyup',()=>motion.down=0);
        el.addEventListener('pointerup',()=>motion.down=0);
        el.addEventListener('pointercancel',()=>motion.down=0);
        el.addEventListener('blur',()=>motion.down=0);
      }
      window.addEventListener('pointermove',e=>{
        if(this.visible&&!reduced.matches){
          this.mouseX=clamp(2*(e.clientX/this.w)-1,-1,1);
          this.mouseY=clamp(2*(e.clientY/this.h)-1,-1,1);
        }
      },{passive:true});
      this.resize();
    }
    resize(){
      this.w=this.artist.clientWidth;this.h=this.artist.clientHeight;
      const css=getComputedStyle($('game'));
      this.pad=[css.paddingLeft,css.paddingTop,css.paddingRight,css.paddingBottom].map(n=>parseFloat(n)||0);
      this.dirty=true;
      this.scene.glass.invalidate();
    }
    open(index=0,again=false){
      this.visible=true;this.root.hidden=false;
      $('game').classList.add('entering');$('titleSettings').append(this.settings);
      this.page=0;this.sections.set(one(0,3),0);
      this.index=index;this.stages.set(one(index),0);this.topics.set(one(0,3),0);this.topic=0;
      this.hopAt=-5;this.practice=0;this.speed=0;this.pressed=false;
      this.intro=again?1:0;
      this.t=again?this.scene.t:0;
      this.returning=again&&!reduced.matches;
      this.travel=this.returning?1:null;
      this.sync();this.resize();
      $('scrim').hidden=true;$('meters').hidden=true;
      $('game').classList.remove('inMenu','inFlight');
      this.scene.soaring=false;
      $('tap').setAttribute('aria-label','Start game. Space or tap to start.');
      this.frame(0);
    }
    close(){
      this.visible=false;this.root.hidden=true;
      this.cache.layer=null;
      this.holder.appendChild(this.settings);
      for(const button of this.settings.children)button.disabled=false;
      $('game').classList.remove('entering');
      this.scene.glass.invalidate();
    }
    sync(){
      this.dirty=true;
      const route=this.page===1,how=this.page===2;
      $('mapBtn').setAttribute('aria-label',route?'Back to title':'Routes');
      $('helpBtn').setAttribute('aria-label',how?'Back to title':'How to play');
      $('begin').setAttribute('aria-label','Play '+M.courses[this.index].name);
      $('tap').setAttribute('aria-label',how?'Practice a jump':route?'Play selected route':'Start game');
      const show=(id,active)=>{
        const el=$(id);
        if(active)el.hidden=false;
        el.setAttribute('aria-hidden',String(!active));
        for(const b of el.querySelectorAll('button'))b.disabled=!active;
      };
      show('mapStyle',route);show('coursePicker',route);show('guidePicker',how);
      this.courseNodes.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(this.index===i));
        const best=this.actions.best[i],last=button.lastElementChild;
        last.lang=best?'en':'ja';last.className=best?'best':'';
        last.textContent=best?'Best '+best+(i===3?' m':''):names[i];
      });
      this.lessonNodes.forEach((b,i)=>b.setAttribute('aria-pressed',String(this.topic===i)));
      this.scene.glass.invalidate();
    }
    navigate(page){
      if(!this.visible||this.travel!==null)return;
      this.actions.effect(page?'flip':'back');
      this.page=page;
      this.sections.set(one(page,3),.705);
      this.intro=max(this.intro,.673);
      this.practice=0;this.pressed=false;
      this.sync();
    }
    choose(i){
      if(this.travel!==null)return;
      this.index=i;this.hopAt=this.t;
      this.stages.set(one(i),.736);
      this.actions.effect('select');this.sync();
    }
    teach(i) {
      if(this.travel!==null)return;
      this.topic=i;this.hopAt=this.t;
      this.topics.set(one(i,3),.464);
      this.actions.effect('select');this.sync();
    }
    down(){
      if(this.travel!==null)return;
      if(this.page===2){
        this.pressed=true;
        if(this.practice<=.01){this.speed=405;this.actions.effect('jump');}
      }else if(this.page===0)this.depart();
      else if(this.page===1)this.depart();
    }
    up(){this.pressed=false;}
    depart(index=this.index){
      if(this.travel!==null)return;
      this.chosenIndex=index;this.travel=0;this.actions.effect('takeoff');
      this.sync();
      // No action waits on a CSS transition callback. Input remains reversible.
      if(reduced.matches&&this.actions.ready)this.actions.play(index);
    }
    back(){
      if(this.travel!==null){this.actions.waiting(false);this.returning=true;return true;}
      if(this.page===0)return false;
      this.navigate(0);return true;
    }
    key(e){
      if(['Escape','KeyP'].includes(e.code)){
        if(!this.back()&&e.code==='KeyP')this.navigate(2);
      }else if(e.code==='KeyH')this.navigate(this.page===2?0:2);
      else if(e.code==='KeyR')this.navigate(this.page===1?0:1);
      else if(e.code==='KeyE')this.depart(3);
      else if(this.page===1&&e.code==='KeyL')this.actions.toggleLayout();
      else if(this.page===1&&e.target.closest('#mapStyle')&&['ArrowLeft','ArrowRight'].includes(e.code)){
        const button=$('mapStyle').children[Number(e.code==='ArrowRight')];button.click();button.focus({preventScroll:true});
      }
      else if(this.page&&['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.code)){
        const d=(e.code==='ArrowRight'||e.code==='ArrowDown')?1:-1;
        if(this.page===1)this.choose((this.index+d+4)%4);else this.teach((this.topic+d+3)%3);
      }else if(e.code==='Enter'&&e.target.tagName!=='BUTTON')this.depart();
      else if((e.target.tagName!=='BUTTON'||e.target===$('tap'))&&['Space','ArrowUp','KeyW'].includes(e.code))this.down();
      else return false;
      return true;
    }

    frame(dt){
      if(!this.visible||!this.w||!this.h)return;
      const still=reduced.matches;
      let layout=this.dirty||this.intro<1||this.travel!==null||
        this.sections.u<1||this.stages.u<1||this.topics.u<1;
      if(still&&!layout&&dt&&!this.practice&&!this.speed){
        this.scene.glass.refresh();
        return;
      }
      if(!still)this.t+=dt;
      const t=this.t;
      this.intro=still?1:min(1,this.intro+dt/1.92);
      if(this.travel!==null){
        this.travel+=(this.returning?-dt:dt)/1.26;
        if(this.returning){
          if(this.travel<=0||still){this.returning=false;this.travel=null;this.sync();}
        }else if(this.travel>=1||still){
          if(this.actions.ready){this.actions.play(this.chosenIndex);return;}
          // A very early Play tap rides the same camera to the sun, with
          // a reversible pause at the apex. No game time elapses here.
          this.actions.waiting(true);
          this.travel=1;
        }
      }
      const enter=this.intro,exit=this.travel==null?0:ease(this.travel);
      // At the apex the opaque sky covers the entire waterfront.
      // Draw the live clouds alone until the last image is in memory.
      if(exit===1&&!this.returning&&!this.dirty&&this.atApex){
        if(!still){
          const c=this.scene.c;
          c.save();c.setTransform(this.scene.sx,0,0,this.scene.sy,0,0);
          M.zenith(c,this.w,this.h,t,1);
          c.restore();
        }
        return;
      }
      this.atApex=exit===1;
      const [home,route,guide]=this.sections.tick(dt),menu=route+guide;
      const stages=this.stages.tick(dt),chosen=stages[1]+2*stages[2]+3*stages[3];
      const topic=this.topics.tick(dt);
      const switching=this.stages.u;
      const hop=still?0:sin(PI*clamp((t-this.hopAt)/.633,0,1));
      const follow=1-exp(-dt*5.8);
      this.parX+=follow*(this.mouseX-this.parX);
      this.parY+=follow*(this.mouseY-this.parY);
      for(const m of this.touches.values()){
        const age=t-(m.kick??-1);
        const target=still?0:m.down||age<.048?-2.8:age<.492?
          m.hover-(2.8+m.hover)*exp(-8.98*(age-.048))*cos(13.93*(age-.048)):m.hover;
        if(m.k===target)continue;
        layout=true;
        m.k+=(target-m.k)*(1-exp(-dt*21));
        if(still||abs(m.k-target)<.002)m.k=target;
      }
      if((this.speed||this.practice>0)&&guide>.1){
        this.speed-=dt*954*(this.pressed||this.speed<=0?1:2.28);
        this.practice=max(0,this.practice+this.speed*dt);
        if(!this.practice)this.speed=0;
      }
      const port=this.w/this.h<1.086;
      const d=port?min(this.w/458,this.h/747):min(this.w/980,this.h/412);
      const w=this.w/d,h=this.h/d;
      const [l,top,r,bottom]=this.pad.map(n=>n/d);
      const sheet=clamp(w*.736,393,468);
      const x=port?(w-sheet)*.5:max(l+21,.064*w);
      const barH=port?min(74,max(53,39/d)):min(67,max(50,39/d));
      const panelWidth=port?sheet:mix(min(464,w*.474,w*.548-x),min(426,w*.443,w*.502-x),menu);
      const backY=port?max(top+11,24):max(top+9,(h-441)*.26+19);
      const contentY=port?max(backY+117,h*.197):max(backY+barH+66,h*.303);
      const shelf=port?h*.715:h*.811;
      const audio=this.audio||0;
      const roofY=shelf+audio*(port?h*.108:0)+(1-phase(enter,.247,.753))*h*.55+exit*h*1.47+this.parY*8+
        route*(port?-4:12)+guide*(port?7:-9)+stages[2]*-19+stages[1]*5;
      const roofX=w*(port?.261:.565)+this.parX*14+route*(-31+14*chosen)+guide*29+(1-phase(enter,.132,.772))*w*.32;
      const pan=audio*61+(1-phase(enter,.28,.956))*242+route*(251+chosen*246)+guide*(-379+topic[1]*44+topic[2]*177);
      const p={d,w,h,t,port,x,enter,exit,menu,home,route,guide,audio,topic,stages,chosen,switching,hop,index:this.index,panelWidth,
        roofX,roofY,pan,depth:(1-enter)*215,parX:this.parX,parY:this.parY,practice:this.practice,backY,barH,contentY,
        grain:this.scene.paper,cache:this.cache,bottom};
      const c=this.scene.c;
      c.save();c.setTransform(this.scene.sx*d,0,0,this.scene.sy*d,0,0);
      M.ink.pen(c);M.Town.render(c,p);skyPlane(c,p);
      drawCat(c,p,this.model);wordmark(c,p);
      M.zenith(c,w,h,t,phase(exit,.67,.991));
      c.restore();
      // Keep the live scene in the lenses, but leave DOM geometry alone
      // between transitions and pointer interactions.
      if(layout){
        this.layout(p);
        this.scene.glass.invalidate();
        this.dirty=false;
      }
      this.scene.glass.draw(false,false,true);
    }
    layout(p){
      const {w,h,d,x,port,barH:b,backY,contentY:y,exit,enter,menu,home,route,guide,chosen,topic,panelWidth:L}=p;
      const rise=h*exit*1.63,vis=1-phase(exit,.14,.69);
      const show=phase(enter,.51,.918);
      const barTop=port?min(h-b-18-p.bottom,h*.854):h*.687;
      const barInside=port?min(h-b-18-p.bottom,h*.856):min(h-b-15-p.bottom,h*.791);
      const bar=mix(barTop,barInside,menu);
      const gap=port?9:12;
      const normal=(L-b-gap*3);
      const unit=port?clamp(12/d,17.1,20.5):max(16,min(19,12.65/d));
      const startW=normal*.349,mapW=normal*.313,loopW=normal*.338;
      const playW=mix(startW,L*.48,menu);
      const scale=port?.932:1;
      const motion=(id)=>this.touches.get($(id)).k;
      const delay=n=>phase(enter,.524+n*.044,.828+n*.046);
      const nav=(id,xx,yy,width,k,n)=>{
        const el=$(id),v=delay(n);
        place(el,xx,yy+rise+26*(1-v)+exit*n*15,width,b,k*vis*v,p,motion(id));
        setStyle(el,'fontSize',px(unit*scale*d));
        if(el.disabled&&enter>.17&&exit===0&&k>.5){el.disabled=false;el.style.pointerEvents='auto';}
      };
      nav('begin',x,bar,playW,1,0);
      setStyle($('begin').lastElementChild,'transform','translateX('+px(motion('begin')*3*d)+')');
      const loopX=x+startW+mapW+2*gap;
      nav('loopBtn',loopX+78*menu,barTop+54*menu,loopW,1-phase(menu,.03,.504),2);
      const mapX=x+playW+gap;
      const mapS=L-playW-gap;
      const build=(id,baseX,baseW,k,other,normalLabel,order)=>{
        const el=$(id),label=el.querySelector('span'),arrow=el.querySelector('.navReturn'),mark=el.querySelector('.navMark');
        const bx=baseX*home+x*k+mapX*other-69*sin(k*PI);
        const by=barTop*home+backY*k+barInside*other;
        const size=baseW*home+b*k+mapS*other;
        const text=clamp(other+home*normalLabel,0,1);
        nav(id,bx,by,size,1,order);
        setStyle(mark,'opacity',String(1-phase(k,.258,.841)));
        setStyle(mark,'transform','rotate('+(-92*k+motion(id)*4)+'deg)');
        setStyle(label,'width',px(d*unit*(id==='mapBtn'?3.26:5.91)*text));
        setStyle(label,'opacity',String(phase(text,.63,1)));
        setStyle(label,'marginLeft',px(6*d*text));
        setStyle(arrow,'opacity',String(phase(k,.45,1)));
        setStyle(arrow,'transform','translate(-50%,-50%) rotate('+((1-k)*-78)+'deg)');
      };
      build('mapBtn',x+startW+gap,mapW,route,guide,1,1);
      build('helpBtn',x+L-b,b,guide,route,0,3);
      // The station lens changes width and rotates its destination from the
      // vertical line of routes to the horizontal guide tabs.
      const room=max(124,barInside-y-17);
      const row=port?min(58,room/4):min(61,room/4);
      const tabH=min(56,row);
      const j=topic[1]+2*topic[2];
      const group=$('coursePicker'),lessons=$('guidePicker'),hint=$('guideText');
      const active=phase(menu,.32,.904)*show*vis;
      const target=guide/max(menu,.00001);
      const tx=x+target*(j*L/3),ty=y+chosen*row*(1-target);
      $('station').hidden=active<.01;
      place($('station'),tx,ty+rise+17*(1-active),mix(L,L/3,target),mix(row,tabH,target),active,p);
      const idx=this.page;
      const left=x+5;
      const menuAlpha=phase(route,.17,.697)*show;
      const style=$('mapStyle'),styleAlpha=phase(route,.22,.79)*show;
      style.hidden=styleAlpha<.001&&idx!==1;
      const controlWidth=min(265,L-144),controlHeight=min(51,max(40,35/d));
      place(style,x+L-controlWidth,y-36-controlHeight/2+rise+12*(1-styleAlpha),controlWidth,controlHeight,styleAlpha*vis,p);
      setStyle(style,'fontSize',px(d*min(15.9,controlWidth*.063)));
      for(const button of style.children)setStyle(button,'pointerEvents',idx===1&&styleAlpha>.22&&!exit?'auto':'none');
      if(menuAlpha>.001||idx===1)group.hidden=false;else group.hidden=true;
      place(group,x,y+rise,L,row*4,menuAlpha*vis,p);
      setStyle(group,'fontSize',px((port?clamp(12.6/d,17.8,20.5):18.7)*d));
      this.courseNodes.forEach((node,i)=>{
        const s=phase(route,.18+.072*i,.77+.069*i);
        setStyle(node,'opacity',String(s));
        setStyle(node,'transform','translate3d('+px(d*28*(1-s))+',0,0)');
        setStyle(node,'pointerEvents',idx===1&&s>.29&&!exit?'auto':'none');
      });
      const guideAlpha=phase(guide,.2,.87)*show;
      lessons.hidden=hint.hidden=guideAlpha<.001&&idx!==2;
      setStyle(lessons,'fontSize',px(17.25*d));
      place(lessons,x,y+rise+17*(1-guideAlpha),L,tabH,guideAlpha*vis,p);
      this.lessonNodes.forEach(el=>setStyle(el,'pointerEvents',idx===2&&guideAlpha>.15&&!exit?'auto':'none'));
      const activeTip=topic.indexOf(max(...topic)),shift=phase(topic[activeTip],.48,.935);
      const [title,desc]=tips[activeTip];
      if(hint.firstElementChild.textContent!==title){
        hint.firstElementChild.textContent=title;
        hint.lastElementChild.textContent=desc;
      }
      setStyle(hint,'fontSize',px((port?17:clamp((room-tabH)/7.425,14.5,18.3))*d));
      place(hint,left,y+tabH+20+rise+15*(1-shift)+27*(1-guideAlpha),L-12,room-tabH,guideAlpha*vis*shift,p);
      const settings=$('titleSettings');
      const s=phase(enter,.514,.856)*vis;
      for(const button of this.settings.children)button.disabled=s<.18;
      setStyle(settings,'opacity',String(s));setStyle(settings,'transform','translateY('+px(d*(rise-25*(1-s)))+')');
    }
  }
  M.Foyer=Foyer;
})(window.Muchi);

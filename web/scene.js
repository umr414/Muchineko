(function (M) {
  'use strict';
  const P=M.palette;
  const $ = id => document.getElementById(id);
  const { clamp, ink } = M;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function grain() {
    const layer=document.createElement('canvas');
    layer.width=layer.height=192;
    const c=layer.getContext('2d'), data=c.createImageData(192,192);
    const rng=M.random(640);
    for (let i=0;i<data.data.length;i+=4) {
      const value=17;
      data.data[i]=data.data[i+1]=data.data[i+2]=value;
      data.data[i+3]=Math.floor(rng()*121);
    }
    c.putImageData(data,0,0);
    return layer;
  }
  function snackIcon(){
    const c=$('snackGlyph').getContext('2d');
    c.setTransform(4.36,0,0,4.36,50,44);
    c.clearRect(-12,-10.1,24,20.2);
    ink.pen(c);ink.pile(c,0,0);
  }
  function drawHud(g,weight,fx,menu){
    if($('meters').hidden!==menu){
      $('game').classList.toggle('inMenu',menu);
      $('meters').hidden=menu;
      $('scrim').hidden=!menu;
    }
    if(menu)return;
    const snacks=String(g.state==='ready'?18:g.snacks);
    const value=Math.round(weight)+'%';
    if($('weightReadout').textContent!==value)$('weightReadout').textContent=value;
    $('fill').style.width=clamp(weight,0,100).toFixed(2)+'%';
    $('fill').style.setProperty('--glint',fx.glint);
    if($('snackCount').textContent!==snacks){
      $('snackCount').textContent=snacks;
      $('scoreLens').classList.toggle('long',snacks.length>3);
    }
    $('snackGlyph').style.transform='scale('+(1+fx.pulse*.22)+')';
    $('snackCount').style.setProperty('--loss',fx.red);
  }
  class Scene {
    constructor(zoom=1) {
      this.zoom=zoom;
      this.el=$('scene');
      this.c=this.el.getContext('2d',{alpha:true});
      this.backdrop=null;
      this.glass=M.glass();
      snackIcon();
      this.city=new M.City();
      this.fx=new M.Flair(prefersReduced);
      this.displayed=42;
      this.t=0;
      this.hint='';
      this.pointer=/MuchinekoApp|Android/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;
      this.ready=true;
      this.resize();
      this.paper=this.c.createPattern(grain(),'repeat');
    }
    // The title can run before the city images decode. The GPU uploads
    // these images once, so create it only after the scenery is ready.
    prepareBackdrop(){
      this.backdrop=M.backdrop();
      this.backdrop.resize(this.el.width,this.el.height);
    }
    resize() {
      const canvas=this.el, w=canvas.clientWidth, h=canvas.clientHeight;
      if (!w || !h) return;
      const dpr=Math.min(3,window.devicePixelRatio||1,Math.sqrt(3000000/(w*h)));
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
      this.backdrop?.resize(canvas.width,canvas.height);
      this.glass.resize(w,h);
      this.reframe();
    }
    // Change the game projection without reallocating the canvases or
    // scaling the title artwork. Keep the runner at the same screen x.
    reframe(){
      const canvas=this.el,w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const ratio=w/h;
      const portrait=ratio<1.06;
      const baseWidth=ratio>620/274 ? ratio*274 : Math.min(620,Math.max(480,ratio*305+130));
      const worldWidth=baseWidth/this.zoom;
      const scale=w/worldWidth;
      const worldHeight=h/scale;
      const edge=(620-baseWidth)*(baseWidth<620?.51:.34);
      const left=M.START-(M.START-edge)/this.zoom;
      // A higher portrait framing keeps the street near the lower edge.
      const top=-(worldHeight-274)*(portrait?.62:.585);
      this.bounds={left,top,right:left+worldWidth,bottom:top+worldHeight};
      this.viewTop=top;this.viewHeight=worldHeight;
      this.scale=scale; this.portrait=portrait;
      this.density=canvas.width/worldWidth;
      this.sx=canvas.width/w; this.sy=canvas.height/h;
      const css=getComputedStyle($('game'));
      const baseUnit=Math.max(10.15,Math.min(19,w/baseWidth*9.85,w/29));
      const metrics=(node,unit,minLens)=>{
        const lens=Math.max(minLens,unit*3.67);
        const head=Math.max(9,unit*1.15,parseFloat(css.paddingTop)+6);
        const pad=side=>Math.max(12,unit*1.69,parseFloat(side)+7);
        const values={unit,lens,head,left:pad(css.paddingLeft),right:pad(css.paddingRight)};
        for(const [key,value] of Object.entries(values))
          node.style.setProperty('--'+key,value+'px');
        return values;
      };
      metrics($('titleSettings'),baseUnit,39);
      const safeWidth=w-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
      // Reserve both margins, the long snack counter and a touchable pause.
      const hud=clamp(baseUnit*this.zoom,9.25,Math.max(9.25,(safeWidth-51)/26.5));
      const {unit,lens,head,left:l,right:r}=metrics($('game'),hud,Math.max(35,39*this.zoom));
      $('overlay').style.zoom=clamp(this.zoom,.85,1.08);
      $('portraitTip').style.fontSize=clamp(w*.033*this.zoom,11,18)+'px';
      this.glass.invalidate();
      this.note={x:(w+l-r+6.13*unit-lens)/2,y:head+lens*.235,width:w-l-r-24.3*unit-lens,size:unit*1.05};
      const mark=$('portraitBrand');
      mark.hidden=true;
      mark.style.top=Math.max(126,(-top+65)*scale*.56)+'px';
      $('portraitTip').hidden=true;
      const tip=$('tip');
      tip.style.fontSize=Math.max(11,10.3*scale)+'px';
      tip.style.left=(Math.min(w-80,(494-left)*scale))+'px';
      tip.style.top=Math.min(h-19,(247-top)*scale)+'px';
      if(portrait) {
        tip.style.left='50%'; tip.style.top='81%';
        tip.style.fontSize='15px';
      }
    }
    reset() {
      this.displayed=42;this.fx.reset();this.hint='';
    }
    event(name,run,f) {
      if(name==='start')this.displayed=0;
      this.fx.event(name,run,f);
    }
    showHint(g, blocked) {
      const ready=g.state==='ready';
      let txt=ready?(this.pointer?'Tap to start':'Click to start'):'';
      if (blocked) txt='';
      if (txt!==this.hint || $('tip').textContent!==txt || $('tip').hidden===!!txt) {
        $('tip').textContent=txt;
        $('tip').hidden=!txt;
        this.hint=txt;
      }
      if (this.portrait) {
        const message=ready?'The more you eat, the shorter you jump.':g.time<2.91?'Tap or swipe up. Hold to jump higher.':'Swipe down to slide or dive.';
        if(!ready&&g.time<4.93)$('portraitTip').style.opacity=String(M.smooth((g.time-.68)/.18)*M.smooth((4.83-g.time)/.25)*M.smooth(Math.abs(g.time-2.91)/.18));
        if ($('portraitTip').textContent!==message) $('portraitTip').textContent=message;
      }
    }
    render(run, dt, blocked=false, lift=0) {
      // The camera climbs above the cloud layer without changing simulation
      // coordinates. The sun is evaluated in screen space in both renderers.
      let g=run;
      const soaring=lift>0;
      if(soaring){
        g=Object.create(run);
        g.lift=lift;
        g.viewY=run.viewY-Math.max(1360,(this.bounds.bottom-this.bounds.top)*3.4)*lift;
      }
      if(this.soaring!==soaring){
        this.soaring=soaring;
        $('game').classList.toggle('inFlight',soaring);
        this.glass.invalidate();
      }
      // At high zoom a full jump can touch the top edge. Give the ears
      // headroom without changing the simulated jump or moving the sun.
      if(this.zoom>1){
        const top=Math.min(this.viewTop,g.y-g.viewY-83);
        this.bounds.top=top;this.bounds.bottom=top+this.viewHeight;
      }
      const c=this.c, {left,top}=this.bounds;
      const ready=g.state==='ready';
      if (!this.backdrop) return;
      if (blocked) dt=0;
      if (!prefersReduced.matches || !ready) this.t+=dt;
      this.fx.tick(dt,run);
      const target=ready?42:g.weight;
      this.displayed+= (target-this.displayed)*(1-Math.exp(-dt*17));
      if (Math.abs(this.displayed-target)<.25 || prefersReduced.matches) this.displayed=target;
      c.setTransform(this.sx*this.scale,0,0,this.sy*this.scale,-this.sx*this.scale*left,-this.sy*this.scale*top);
      ink.pen(c);
      c.translate(this.fx.shiftX,this.fx.shift);
      this.bounds.grain=this.paper;
      const gpu=this.backdrop.draw(g,this.bounds,this.t,this.fx.shift);
      if(gpu) {
        c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.el.width,this.el.height);c.restore();
      }
      this.city.draw(c,g,this.bounds,this.t,gpu);
      c.translate(0,-g.viewY);
      this.fx.paint(c,g,false);
      const hover=ready?Math.sin(this.t*2.42)*1.36:0;
      if(g.state==='won') ink.sit(c,g.playerX,g.y,g.weight,this.t,true);
      else ink.cat(c,g,this.t,g.playerX,g.y+hover);
      this.fx.paint(c,g,true);
      c.setTransform(this.sx,0,0,this.sy,0,0);
      drawHud(g,this.displayed,this.fx,blocked);
      if(soaring)M.zenith(c,this.el.width/this.sx,this.el.height/this.sy,this.t,M.smooth((lift-.655)/.331));
      const showLesson=!soaring&&!blocked&&g.runway&&g.state==='running'&&g.lastRoof===0&&g.time<4.83;
      if(!this.portrait && this.note.width>this.note.size*14 && showLesson){
        const {x,y,size,width}=this.note;
        c.save();
        c.globalAlpha=clamp((g.time-.68)*6,0,1)*clamp((4.83-g.time)*4,0,1)*M.smooth(Math.abs(g.time-2.91)/.22);
        const note=g.time>=2.91?(this.pointer?'Swipe down to slide or dive.':'Press ↓ or S to slide or dive.'):
          this.pointer?'Tap or swipe up. Hold to jump higher.':'Space to jump. Hold to go higher.';
        c.textBaseline='middle'; c.textAlign='center'; c.font='450 '+size+'px Space, sans-serif';
        // Cables briefly cross the sky behind this hint on the first roof.
        // A paper keyline keeps the letters readable across every camera height.
        c.lineJoin='round';c.lineWidth=Math.max(2.5,size*.205);
        c.strokeStyle=P.paper;c.strokeText(note,x,y,width);
        c.fillStyle=P.ink;c.fillText(note,x,y,width);
        c.restore();
      }
      this.showHint(g,blocked);
      $('portraitTip').hidden=!this.portrait||!showLesson;
      this.glass.draw(gpu,blocked,ready);
    }
  }
  M.Scene=Scene;
})(window.Muchi);

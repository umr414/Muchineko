/* Parallax scenery for the title, route atlas and play guide. All artwork
   uses the game's ink ramp. The roof, train and wires have separate depths. */
(function(M){
  'use strict';
  const P=M.palette,K=P.ink,F=P.paper,R=P.red;
  const {shape,ellipse,line}=M.ink;
  const {mix,smooth}=M,{PI,sin,cos,min,max}=Math;
  const fade=(x,a,b)=>smooth((x-a)/(b-a));
  const fill=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function gradient(c,y1,y2,stops){
    const g=c.createLinearGradient(0,y1,0,y2);
    for(const [n,col] of stops)g.addColorStop(n,col);
    return g;
  }
  function light(c,x,y,r,color,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'d4');g.addColorStop(.17,color+'64');
    g.addColorStop(.48,color+'29');g.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=opacity;
    fill(c,x-r,y-r,r*2,r*2,g);c.restore();
  }
  M.glow=light;
  // The moving silhouettes are opaque cutouts. A bridge over open water
  // gives the reflections a surface and keeps the controls against clear sky.
  function carriage(c,front) {
    const side=P.tone(.844);
    fill(c,-140,-21,15,14,P.tone(.146));
    fill(c,-119,-29,97,3,P.tone(.24));
    shape(c,front?'M-132 -2V-26Q-132 -31 -127 -31H-11Q-6 -31 -5 -26L-1 -11V-2Z':
      'M-132 -2V-27Q-132 -31 -127 -31H-6Q-3 -31 -3 -27V-2Z',side,P.tone(.188),1.11);
    fill(c,-131,-14,128,3.23,R);
    fill(c,-131,-7.2,129,4.42,P.tone(.41));
    for(let i=0;i<8;i++){
      const door=i===1||i===6,x=-126+15.2*i;
      if(door){
        fill(c,x,-27,12,23,P.tone(.338));fill(c,x+.76,-26,10.5,21,P.tone(.85));
        fill(c,x,-14,12,3.23,R);
      }
      fill(c,x+(door?1:0),-25,door?10:11.8,9.3,P.tone(.128));
      shapeWindow(c,x,door);
      if(door)fill(c,x+5.5,-26,.9,22,P.tone(.414));
    }
    fill(c,-128,-30,119,.95,F);
    for(const x of [-115,-23])fill(c,x,-4,14,4,K);
    if(front) {
      shape(c,'M-15 -28H-7L-3 -14H-15Z',K);
      fill(c,-11,-10,7,2.4,F);
    }
  }
  function shapeWindow(c,x,door){
    const q=door?1:0;
    c.beginPath();c.moveTo(x+q+4,-25);c.lineTo(x+q+8,-25);
    c.lineTo(x+q+4,-16);c.lineTo(x+q,-16);c.closePath();
    c.fillStyle=P.tone(.293);c.fill();
  }
  function train(c,p,y,size,travel){
    const {w,h,t,cache,port,parX}=p;
    c.save();c.translate(0,y);c.scale(size,size);
    const span=w/size;
    if(!cache.train){
      const el=cache.train=document.createElement('canvas');el.width=2816;el.height=116;
      const ctx=el.getContext('2d');
      ctx.scale(2,2);
      for(let i=0;i<10;i++){
        ctx.save();ctx.translate(1404-i*136,56);
        if(i%2){
          shape(ctx,'M-41 -32L-28 -41L-46 -48H-63M-29 -41L-53 -41L-44 -32',null,P.tone(.17),1.25);
          line(ctx,-56,-49,-33,-49,K,1.07);
        }else fill(ctx,-84,-35,46,5,P.tone(.34));
        carriage(ctx,i===0);ctx.restore();
      }
    }
    const pan=travel+parX*26;
    const period=1354+span*.32;
    const ahead=((t*99+span*.83-pan)%period+period)%period;
    const over=port?3:6;
    // Sparse catenary posts sit in a separate moving plane from the cars.
    for(let k=-1;k<over+2;k++){
      const x=(k+.53)*span/over-pan*.46%(span/over);
      fill(c,x,-56,1.7,59,P.tone(.383));
      line(c,x,-54,x+23,-49,P.tone(.26),1.13);
      line(c,x,-43,x+18,-50,P.tone(.307),1.07);
    }
    line(c,0,-49,span,-49,P.tone(.302),.8);
    for(let lead=ahead;lead<span+1372;lead+=period){
      c.drawImage(cache.train,lead-1404,-56,1408,58);
      if(lead>0&&lead<span+12){
        light(c,lead-7,-9,27,F,.94);
        light(c,lead-7,-9,11,F,.87);
        line(c,lead-15,-9,lead+12,-9,P.alpha(1,.89),1.2);
      }
    }
    const off=pan%183;
    // In portrait, the bridge meets the lake just behind the dock.
    // In landscape its foundations stay beyond the bottom of the frame.
    const pierDepth=port?h*.052/size:max(81,(h-y)/size+1);
    for(let i=-1;i<span/183+1;i++) {
      const x=i*183-off;
      fill(c,x,6,15,pierDepth-6,P.tone(.16));fill(c,x,6,3,pierDepth-6,P.tone(.354));
      if(port)footing(c,x+7.5,pierDepth,13,t);
      shapePier(c,x);
    }
    fill(c,0,-2,span,5,K);fill(c,0,3,span,7,P.tone(.255));fill(c,0,10,span,3,P.tone(.109));
    c.restore();
  }
  function footing(c,x,y,r,t){
    // The base stays fixed to the piling. Only the ripples move.
    const drift=sin(t*1.61+x*.037);
    ellipse(c,x,y+.2,r*2.12+drift,2.41,P.alpha(.05,.37));
    fill(c,x-r,y-9,2*r,9,P.tone(.104));
    fill(c,x-r,y-9,2*r,1.85,P.tone(.326));
    fill(c,x-r,y-7,min(4,r*.34),5.2,P.tone(.23));
    fill(c,x-r*1.62+drift*2,y-.4,r*.82,1.2,P.alpha(1,.63));
    fill(c,x-r*.62+drift*3,y+3.15,r*1.54,1.23,P.alpha(.102,.47));
    fill(c,x-r*.9-drift*3,y+6,r*1.24,1.37,P.alpha(.12,.26));
    fill(c,x-r*2.25+drift*4,y+3.71,r*.85,1.22,P.alpha(1,.44));
    fill(c,x+r*.61-drift,y+2.6,r*.85,1.23,P.alpha(1,.62));
  }
  function shapePier(c,x){
    c.beginPath();c.moveTo(x-19,12);c.lineTo(x+36,12);c.lineTo(x+15,27);c.lineTo(x,27);c.closePath();
    c.fillStyle=P.tone(.148);c.fill();
  }
  function wires(c,x,y,s,alpha,scroll=0,screen=null){
    c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha*=alpha;
    const K1=P.tone(.17),K2=P.tone(.30);
    for(const [base,fall,end] of [[-9,28,-96],[1,28,-91],[13,63,-42],[52,38,-57],[61,37,-52],[80,77,-73]]){
      c.beginPath();c.moveTo(0,base);
      if(screen&&!screen.port){
        c.quadraticCurveTo(-.233*screen.w/s,base+fall*.38+scroll,-.493*screen.w/s,-1.34*screen.h/s+end);
      }else c.quadraticCurveTo(-360,base+fall+scroll,-1070,end-303);
      c.moveTo(0,base);c.quadraticCurveTo(205,base+56,305,end-44);
      c.lineWidth=base===52?1.52:base===80?.72:.94;c.strokeStyle=K1;c.stroke();
    }
    shape(c,'M-3 -24H3L7 706H-7Z',K1);
    shape(c,'M-3 -23H-1L-3 540H-6Z',K2);
    for(const b of [1,61]){
      fill(c,-37,b,74,3.35,K1);
      line(c,-28,b+2,0,b+27,K2,1.87);line(c,29,b+2,0,b+26,K1,2);
      for(const off of [-30,-20,19,30]){
        fill(c,off-1.8,b-10,3.6,10,K1);
        for(const dy of [4,7,10])fill(c,off-3,b-dy,6,1.15,K1);
      }
    }
    fill(c,-11,21,23,3.9,K1);fill(c,-9,31,19,3.6,K1);
    for(const [offset,dy] of [[-24,34],[10,91]]){
      c.save();c.translate(offset,dy);
      shape(c,'M4 11Q1 -16 8 -16Q21 -16 22 5M13 27Q17 53 1 57M7 32Q7 44 17 51',null,K1,1.34);
      fill(c,-2,1,19,32,K1);fill(c,1,2,4,28,K2);
      for(let i=0;i<4;i++){fill(c,-4,3+i*8,23,2,K1);}
      c.restore();
    }
    c.restore();
  }
  function ledge(c,x,y,width,h,s,dusk) {
    c.save();c.translate(x,y);c.scale(s,s);
    const w=width/s+36,H=max(0,h/s);
    const wall=gradient(c,4,H+16,[[0,P.tone(.14)],[.17,P.tone(.081)],[1,P.tone(.208)]]);
    fill(c,11,4,w,H+21,wall);
    fill(c,13,5,12,H,P.tone(.092));fill(c,13,4,2.6,H,P.tone(.32));
    for(let i=0;i<w/95;i++){
      const xx=i*95+35;
      fill(c,xx,29,72,92,P.ink);fill(c,xx+3,31,66,80,P.tone(.172));
      for(let j=0;j<4;j++){
        fill(c,xx+4+16*j,30,2,80,P.ink);
        if((j+i)%5===1){fill(c,xx+6+16*j,33,13,14,P.alpha(1,.028+.63*dusk));}
      }
      fill(c,xx,47,69,3.3,K);fill(c,xx,72,69,4.5,K);
    }
    fill(c,0,-1.5,w,12,K);fill(c,5,8,w,12,P.tone(.116));
    fill(c,9,12,w,3,P.ink);fill(c,5,17,w,1.8,P.tone(.28));
    fill(c,1,0,w,2.45,P.tone(.45));fill(c,4,1,w,1.52,P.tone(.67));
    for(let j=0;j<w/41;j++){fill(c,5+41*j,1,2,5,K);fill(c,6+41*j,6,2,2,P.tone(.31));}
    fill(c,17,20,w,12,gradient(c,20,32,[[0,P.ink],[1,P.alpha(0,0)]]));
    c.restore();
  }
  function shore(c,p,y,r) {
    if(y>p.h+2)return;
    const {w,h,t,port,parX,stages}=p;
    const x=w*.5;
    const ink=stages[2]*.032+stages[3]*.02;
    const water=gradient(c,y,h+1,[[0,P.tone(.554-ink)],[.24,P.mid],[.82,P.tone(.473-ink)],[1,P.tone(.415-ink)]]);
    fill(c,0,y,w,h-y+2,water);
    if(p.cache.lake.active){
      // Submerged supports and light falloff provide the refracted image.
      for(let i=-1;i<w/172+1;i++){
        const xx=172*i-p.pan*.36%172;
        fill(c,xx,y+19,12,h-y,P.alpha(.23,.13));
      }
      return;
    }
    // Reflect the actual filtered disc, compressing it across the lake. Each
    // scanline drifts independently, with a wider spread toward the viewer.
    const sy=h*.5;
    const height=min(r*1.2,h-y);
    if(height>2&&r>1){
      c.save();c.beginPath();c.rect(0,y,w,height);c.clip();
      c.translate(x,y);
      if(!p.cache.shine){
        const sheet=p.cache.shine=document.createElement('canvas');
        sheet.width=sheet.height=M.sun.lamp.width;
        const ctx=sheet.getContext('2d');
        ctx.drawImage(M.sun.lamp,0,0);
        ctx.globalCompositeOperation='source-in';ctx.fillStyle=F;
        ctx.fillRect(0,0,sheet.width,sheet.height);
      }
      const src=p.cache.shine,step=height/31,scale=(y-sy)/r;
      for(let i=0;i<31;i++){
        const v=i/31,d=i*step;
        const delta=(sin(i*23+t*1.44)+sin(t*.87+i*7.72)+sin(i*.4-t))*r*.068*(.42+v);
        const row=512+256*(scale-2.25*v);
        if(row<4||row>1020)continue;
        c.globalAlpha=(1-v)*(.63+.22*sin(i*6.72+t*1.34));
        c.drawImage(src,0,row-3,1024,6,-2*r+delta,d,4*r,step+.37);
      }
      c.restore();
      light(c,x,y+6,r*.814,F,.253);
    }
    fill(c,0,y,w,1.26,P.tone(.693));
    for(let i=0;i<(port?19:37);i++){
      const a=((i*17)%41)/41;
      const b=(i*29)%101/101;
      const xx=w*b+11*sin(t*.46+i)+parX*13;
      const yy=y+4+a*a*h*.319;
      const lit=Math.abs(xx-x)<r*.7;
      const l=(5+27*a)*(.91+.54*sin(i*14.6+t));
      fill(c,xx-l/2,yy,l,lit?1.34:.84,P.alpha(lit?1:(i%2?.56:1),lit?.95:.47));
    }
  }

  // The skyline is a single opaque profile. The pale gradient at the base
  // is fog coming off the lake, with a clear opening in front of the sun.
  function bank(c,p,y,dusk){
    if(y>p.h+155)return;
    const {w,h,parX,pan,port}=p;
    const s=min(h/435,w/945)*(port?1.22:1);
    const scroll=pan*.106-parX*11;
    c.save();c.translate(-scroll,y);c.scale(s,s);
    const W=w/s;
    const rng=M.random(3171);
    const cols=[];
    for(let x=-260;x<W+295;){
      const u=(x+9)/W;
      const cluster=(a,s)=>Math.exp(-((u-a)**2)/(2*s*s));
      const high=14*cluster(.05,.091)+8*cluster(.24,.067)+81*cluster(.73,.091)+33*cluster(1,.07);
      const height=Math.floor((.36+.64*rng())*high+3+6*rng());
      const width=8+Math.floor(17*rng());
      cols.push([x,width,height,rng()]);
      x+=width-.2;
    }
    c.beginPath();c.moveTo(-260,1);
    for(const [x,width,height,r] of cols){
      c.lineTo(x,-height);
      if(r<.33&&height>18){
        c.lineTo(x+3,-height);c.lineTo(x+3,-height-5);c.lineTo(x+width*.66,-height-5);c.lineTo(x+width*.66,-height);
      }
      c.lineTo(x+width,-height);
    }
    c.lineTo(W+325,1);c.closePath();
    c.fillStyle=gradient(c,-81,0,[[0,P.tone(.445-dusk)],[.5,P.tone(.596-dusk)],[.8,P.tone(.708-dusk)],[1,P.tone(.878-dusk)]]);
    c.fill();
    const towerX=W*.621;
    c.save();c.translate(towerX,0);
    const mast=gradient(c,-118,0,[[0,P.tone(.414-dusk)],[.7,P.tone(.673-dusk)],[1,P.tone(.834-dusk)]]);
    shape(c,'M-7 0L-3 -58L-5 -64H-2.5L-1.5 -78H1.5L2.5 -64H5L3 -58L7 0Z',mast);
    fill(c,-3.3,-80,6.6,4,mast);fill(c,-1,-91,2,14,mast);
    fill(c,-.38,-111,.76,21,mast);
    light(c,0,-111,6,R,.35);ellipse(c,0,-111,1.2,1.2,R);
    c.restore();
    for(const [x,width,height,r] of cols){
      if(height>33&&r>.61){
        fill(c,x+width*.5,-height-8,1,8,P.tone(.55));
        for(let i=0;i<3;i++)fill(c,x+2,-height+5+i*4,width*.35,1.05,P.tone(.799));
      }
    }
    fill(c,-270,-42,W+620,43,gradient(c,-42,1,[[0,P.alpha(1,0)],[.62,P.alpha(1,.2)],[1,P.alpha(.959,.59)]]));
    fill(c,-270,-1,W+610,1.35,P.tone(.638));
    c.restore();
  }
  function lineside(c,p,near){
    const {w,h,port,pan,exit,parX,parY}=p;
    if(near<.04||exit>.75)return;
    const s=port?.69:min(1.08,h/465);
    const x=w*(port?.965:.956)-pan*.039+parX*29+(1-near)*97;
    const y=h*(port?.466+.126*p.menu:.425)+parY*16+exit*h*1.25;
    const leftX=port?-w*.471:w*.651;
    c.save();c.globalAlpha=near;
    // Connect to the offscreen pole with shallow catenaries.
    for(const [dy,sag,weight] of [[-7,30,1.12],[3,34,.81],[28,48,1.14]]){
      c.beginPath();c.moveTo(x,y+s*dy);
      if(port)c.quadraticCurveTo(w*.41,y+s*(dy+sag+48),leftX,y+s*(dy-132));
      else c.quadraticCurveTo(x-w*.152,y+s*(dy+sag*.19),leftX,-h*.37+s*dy);
      c.moveTo(x,y+s*dy);c.quadraticCurveTo(x+112,y+s*(dy+sag*.6),w+207,y-130);
      c.strokeStyle=P.tone(port?.298:.213);c.lineWidth=weight*s;c.stroke();
    }
    c.translate(x,y);c.scale(s,s);
    const post=P.tone(.163),rim=P.tone(.315);
    if(port){
      // Stop the pole inside the deck, even on a tall phone or in a tab transition.
      const deck=(p.roofY-y+4)/s;
      c.beginPath();c.rect(-65,-35,130,max(0,deck+35));c.clip();
      if(deck>400)fill(c,-5,399,10,deck-399,post);
    }
    shape(c,'M-2 -17H2L5 400H-5Z',post);
    fill(c,-2,-17,1.4,335,rim);
    for(const dy of [-7,3,28]){
      fill(c,-21,dy,42,2.65,post);
      for(const dx of [-16,-10,10,16]){fill(c,dx-1.25,dy-5,2.5,5,post);fill(c,dx-2.35,dy-4,4.7,1,post);}
    }
    line(c,-18,5,0,21,post,1.6);line(c,16,5,0,20,post,1.67);
    fill(c,3,44,14,27,post);fill(c,4,45,3.5,25,rim);
    for(let i=0;i<3;i++)fill(c,1,48+i*8,18,1.35,post);
    for(let i=0;i<5;i++)fill(c,-4,79+29*i,8,2,post);
    line(c,0,61,-9,49,post,1.7);line(c,-9,49,-27,49,post,1.7);
    ellipse(c,-24,50,7,2.23,post);
    light(c,-24,54,23,F,.82);ellipse(c,-24,51,5.2,1.32,F);
    c.restore();
  }
  function distance(c,p){
    const {w,h,t,port,enter,exit,parX,parY,pan,menu,stages}=p;
    const gain=fade(enter,.055,.49);
    const near=fade(enter,.19,.81);
    const dusk=stages[2]*.107+stages[3]*.054;
    const sx=w*.5,sy=h*.5;
    const sr=mix(8,M.sun.radius(w,h),gain)+min(w,h)*.266*sin(gain*PI);
    const y=h*(port?.579:.629)+(1-near)*h*.36+exit*h*.708+parY*4+stages[1]*6;
    const blue=dusk+stages[1]*.04;
    const g=gradient(c,0,h,[[0,P.tone(.923-blue-exit*.192)],[.48,P.tone(.996-blue*.22)],[1,P.paper]]);
    fill(c,0,0,w,h,g);
    M.sun.draw(c,sx,sy,sr);
    bank(c,p,y,dusk);
    shore(c,p,y,sr);
    return {near,sx,sy,sr,dusk,y};
  }
  function render(c,p) {
    const {w,h,t,enter,pan,depth,menu,guide,port,exit,roofY,roofX,parX,parY}=p;
    // The distant scenery is behind the atmospheric veil. Keep it in its own
    // softer pass on high-DPI displays, while the train, wires and ink stay sharp.
    const {cache}=p;
    if(!cache.lake)cache.lake=new M.Lake();
    const pixels=c.canvas.width*c.canvas.height;
    const el=cache.layer||(cache.layer=document.createElement('canvas'));
    const ratio=min(1,Math.sqrt(1470000/pixels));
    const bw=Math.ceil(c.canvas.width*ratio),bh=Math.ceil(c.canvas.height*ratio);
    const key=[w,h,bw,bh,Math.round(1000*enter),Math.round(1000*exit),Math.round(100*parX),
      Math.round(100*parY),Math.round(10*pan),...p.stages.map(x=>Math.round(x*1000))].join('/');
    p.upload=cache.key!==key||!cache.lake.active||el.width!==bw||el.height!==bh;
    if(p.upload){
      if(bw!==el.width||bh!==el.height){el.width=bw;el.height=bh;}
      const backdrop=el.getContext('2d',{alpha:false});
      backdrop.setTransform(bw/w,0,0,bh/h,0,0);
      cache.info=distance(backdrop,p);
      cache.key=key;
    }
    const {near,sx,sy,sr,dusk}=cache.info;
    c.drawImage(el,0,0,w,h);
    cache.lake.draw(c,p,cache.info.y,p.upload);
    const trainY=h*(port?.791:.919)+exit*h*1.08+(1-near)*h*.417+parY*9+menu*3;
    if(trainY<h+76)train(c,p,trainY,port?.70:.94,pan*.703+depth);
    lineside(c,p,near);
    if(enter>.11&&enter<.53){
      const sweep=fade(enter,.11,.53);
      wires(c,mix(w+282,-246,sweep),h*.078-225,3.56,.68*sin(sweep*PI));
    }
    if(p.grain){
      c.save();c.globalAlpha=.029*(1-exit);c.fillStyle=p.grain;c.fillRect(0,0,w,h);c.restore();
    }
    if(port){
      // Keep the nearer posts attached to the moving platform.
      const foot=roofY+h*.244;
      fill(c,roofX,roofY,w-roofX+1,6.7,K);
      fill(c,roofX+7,roofY+6.2,w-roofX,6,P.tone(.153));
      fill(c,roofX,roofY,w-roofX,1.24,P.tone(.586));
      for(let x=roofX+21;x<w;x+=148){
        fill(c,x,roofY+10,5.6,foot-roofY-10,P.tone(.18));
        footing(c,x+2.8,foot,9,t);
      }
    }else if(roofY<h+4)ledge(c,roofX,roofY,w-roofX,h-roofY,1+guide*.13,dusk);
    if(enter<.295){
      const a=1-fade(enter,.01,.295);
      c.save();c.globalAlpha=a;fill(c,0,0,w,h,F);ellipse(c,sx,sy,sr,sr,R);c.restore();
    }
  }
  M.Town={render,light,wires,ledge,gradient};
})(window.Muchi);
